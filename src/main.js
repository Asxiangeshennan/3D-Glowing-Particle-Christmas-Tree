import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createTree } from './tree.js';
import { createEnvironment } from './environment.js';
import { FireworkSystem, FIREWORK_NAMES, FIREWORK_TYPES } from './fireworks.js';
import { MusicEngine } from './music.js';
import { createPost } from './post.js';
import {
  mulberry32,
  clamp,
  easeInOutCubic,
  easeOutCubic,
} from './utils.js';

/* ------------------------------------------------------------------ */
/*  DOM handles                                                        */
/* ------------------------------------------------------------------ */

const $ = (sel) => document.querySelector(sel);
const body = document.body;
const canvas = $('#scene');
const loader = $('#loader');
const loaderBar = $('#loaderBar');
const loaderNote = $('#loaderNote');
const intro = $('#intro');
const fallback = $('#fallback');
const fallbackText = $('#fallbackText');
const cursorGlow = $('#cursorGlow');
const statParticles = $('#statParticles');
const statFps = $('#statFps');
const clockEl = $('#clock');
const btnFireworks = $('#btnFireworks');
const btnMusic = $('#btnMusic');
const btnRotate = $('#btnRotate');
const btnReset = $('#btnReset');
const btnFullscreen = $('#btnFullscreen');

/* ------------------------------------------------------------------ */
/*  Motion preference                                                  */
/* ------------------------------------------------------------------ */

const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
let reducedMotion = motionQuery.matches;

/* ------------------------------------------------------------------ */
/*  Runtime state                                                      */
/* ------------------------------------------------------------------ */

let quality = null;
let renderer = null;
let scene = null;
let camera = null;
let controls = null;
let composer = null;
let bloom = null;
let grade = null;
let post = null;
let tree = null;
let environment = null;
let fireworks = null;
let music = null;
let uniforms = null;
let currentDpr = 1;

let cameraTween = null;
let musicBusy = false;
let introTimer = 0;
let loopStarted = false;
let resizeQueued = false;
let lastNow = 0;

let fpsAccum = 0;
let fpsFrames = 0;
let fpsDisplay = 60;
let fpsLowStreak = 0;
let degradeSteps = 0;

const launchRng = mulberry32(0xbe11a5);
const fxRng = mulberry32(0x5f0a);

const state = {
  ready: false,
  time: 0,
  buildStart: 0,
  pulse: 0,
  autoRotate: !reducedMotion,
  userMovedCamera: false,
  uiHidden: false,
  finaleAt: 0,
  finaleDone: false,
  nextAutoFirework: 0,
  activePointers: new Map(),
  multiTouch: false,
  pointer: { active: false, x: 0, y: 0, tx: 0, ty: 0 },
  clockTimer: 0,
};

/* ------------------------------------------------------------------ */
/*  Quality + camera helpers                                           */
/* ------------------------------------------------------------------ */

function detectQuality() {
  const minDim = Math.min(window.innerWidth, window.innerHeight);
  const cores = navigator.hardwareConcurrency || 8;
  const memory = navigator.deviceMemory || 8;
  const low = minDim < 700 || cores <= 4 || memory <= 4;
  return {
    low,
    scale: low ? 0.58 : 1.0,
    fireworkMax: low ? 3600 : 6000,
    dprCap: low ? 1.5 : 1.75,
    maxPixels: low ? 2.2e6 : 3.9e6,
  };
}

function computeDpr() {
  const w = Math.max(1, window.innerWidth);
  const h = Math.max(1, window.innerHeight);
  let dpr = Math.min(window.devicePixelRatio || 1, quality.dprCap);
  const area = w * h;
  if (area * dpr * dpr > quality.maxPixels) {
    dpr = Math.max(1, Math.sqrt(quality.maxPixels / area));
  }
  return Math.max(1, dpr);
}

/**
 * Hero framing for a given aspect ratio.
 * Landscape: stately full-tree portrait. Narrow portrait: move closer so the
 * tree stays generous while the orbit rings bleed naturally off the sides.
 */
function getBaseView(aspect) {
  const target = new THREE.Vector3(0, 4.72, 0);
  let dist;
  if (aspect >= 1.25) {
    dist = 25.2;
  } else if (aspect >= 1.0) {
    dist = 25.2 + (1.25 - aspect) * 6.4;
  } else {
    const t = clamp((1.0 - aspect) / 0.54, 0, 1.15);
    dist = 26.8 + t * 4.3;
  }

  const az = 0.2;
  const cp = 0.11;
  const sp = Math.sqrt(1 - cp * cp);
  const position = new THREE.Vector3(
    target.x + Math.sin(az) * sp * dist,
    target.y + cp * dist,
    target.z + Math.cos(az) * sp * dist,
  );
  return { position, target, dist };
}

function updateScaleUniform() {
  if (!renderer || !uniforms || !camera) return;
  const hPx = renderer.domElement.height;
  const halfFov = THREE.MathUtils.degToRad(camera.fov) * 0.5;
  uniforms.uScale.value = hPx / (2 * Math.tan(halfFov));
}

function applyDpr(dpr) {
  if (!renderer) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  currentDpr = dpr;
  renderer.setPixelRatio(dpr);
  if (composer) composer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  if (composer) composer.setSize(w, h);
  updateScaleUniform();
}

function resize() {
  if (!renderer || !camera) return;
  const w = Math.max(1, window.innerWidth);
  const h = Math.max(1, window.innerHeight);
  const dpr = computeDpr();

  if (Math.abs(dpr - currentDpr) > 0.01) {
    currentDpr = dpr;
    renderer.setPixelRatio(dpr);
    composer.setPixelRatio(dpr);
  }
  renderer.setSize(w, h, false);
  composer.setSize(w, h);

  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  updateScaleUniform();

  if (!state.userMovedCamera) {
    cameraTween = null;
    const base = getBaseView(camera.aspect);
    camera.position.copy(base.position);
    controls.target.copy(base.target);
    controls.update(0);
  }
}

/* ------------------------------------------------------------------ */
/*  Backdrop (plane behind the tree) helpers for fireworks             */
/* ------------------------------------------------------------------ */

function getBackdrop(depth = 15) {
  const camDistToTarget = camera.position.distanceTo(controls.target);
  const viewDir = new THREE.Vector3().subVectors(controls.target, camera.position).normalize();
  const center = new THREE.Vector3()
    .copy(camera.position)
    .addScaledVector(viewDir, camDistToTarget + depth);
  const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
  const camUp = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov) * 0.5) * (camDistToTarget + depth);
  const halfW = halfH * camera.aspect;
  return { center, camRight, camUp, halfH, halfW, camDist: camDistToTarget + depth };
}

function backdropPoint(ndcX, ndcY, depth = 15) {
  const b = getBackdrop(depth);
  return b.center
    .clone()
    .addScaledVector(b.camRight, ndcX * b.halfW)
    .addScaledVector(b.camUp, ndcY * b.halfH);
}

/* ------------------------------------------------------------------ */
/*  Scene bootstrap                                                    */
/* ------------------------------------------------------------------ */

function initScene() {
  quality = detectQuality();
  currentDpr = computeDpr();

  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    stencil: false,
    depth: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(currentDpr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.setClearColor(0x02050a, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;

  scene = new THREE.Scene();

  camera = new THREE.PerspectiveCamera(40, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 420);
  uniforms = {
    uTime: { value: 0 },
    uBuild: { value: 0 },
    uPulse: { value: 0 },
    uScale: { value: 1000 },
  };
  updateScaleUniform();

  const base = getBaseView(camera.aspect);
  camera.position.copy(base.position);

  controls = new OrbitControls(camera, canvas);
  controls.target.copy(base.target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.rotateSpeed = 0.56;
  controls.zoomSpeed = 0.7;
  controls.enablePan = false;
  controls.minDistance = 9.5;
  controls.maxDistance = 42;
  controls.minPolarAngle = 0.52;
  controls.maxPolarAngle = 1.555;
  controls.autoRotate = state.autoRotate;
  controls.autoRotateSpeed = 0.58;
  controls.update(0);

  // Hero tree + its mirror reflection.
  tree = createTree({ scale: quality.scale, uniforms });
  scene.add(tree.mirror);
  scene.add(tree.root);

  // Sky, stars, snow, lake glow, fireflies.
  environment = createEnvironment({ uniforms, scale: quality.scale });
  scene.add(environment.root);

  // Fireworks.
  fireworks = new FireworkSystem({ max: quality.fireworkMax, uScale: uniforms.uScale });
  scene.add(fireworks.lines);
  scene.add(fireworks.points);

  // Post-processing.
  post = createPost(renderer, scene, camera);
  composer = post.composer;
  bloom = post.bloom;
  grade = post.grade;

  music = new MusicEngine();

  const total = tree.particleCount + environment.particleCount;
  if (statParticles) statParticles.textContent = total.toLocaleString('en-US');

  // Small debugging / automation handle (also handy for tinkering in DevTools).
  window.__AURORA__ = {
    state,
    scene,
    camera,
    renderer,
    uniforms,
    tree,
    environment,
    fireworks,
    music,
    post,
    controls,
    quality,
  };
}

/* ------------------------------------------------------------------ */
/*  Fireworks choreography                                             */
/* ------------------------------------------------------------------ */

function triggerPulse(amount = 1) {
  state.pulse = Math.max(state.pulse, amount);
}

function launchVolley(strength = 1) {
  if (!fireworks || !state.ready) return;
  triggerPulse(0.95 * strength);

  const rng = launchRng;
  const darkPalettes = ['gold', 'crimson', 'rose', 'violet', 'white'];
  const coolPalettes = ['emerald', 'ice', 'rose', 'violet', 'gold'];
  const topPalettes = ['gold', 'white', 'emerald', 'crimson', 'ice'];

  const shards = [
    {
      nx: -0.56 + (rng() - 0.5) * 0.06,
      ny: 0.03 + rng() * 0.08,
      type: rng() < 0.48 ? 'ring' : 'peony',
      palette: darkPalettes[Math.floor(rng() * darkPalettes.length)],
      delay: 0,
    },
    {
      nx: 0.56 + (rng() - 0.5) * 0.06,
      ny: 0.06 + rng() * 0.1,
      type: rng() < 0.48 ? 'ring' : 'peony',
      palette: coolPalettes[Math.floor(rng() * coolPalettes.length)],
      delay: 170,
    },
    {
      nx: (rng() * 2 - 1) * 0.12,
      ny: 0.48 + rng() * 0.07,
      type: rng() < 0.58 ? 'willow' : 'peony',
      palette: topPalettes[Math.floor(rng() * topPalettes.length)],
      delay: 350,
    },
  ];

  for (const shard of shards) {
    const fire = () => {
      if (!state.ready || !fireworks) return;
      const origin = backdropPoint(
        shard.nx + (rng() - 0.5) * 0.06,
        shard.ny + (rng() - 0.5) * 0.05,
        15 + rng() * 3,
      );
      fireworks.spawn(origin, shard.type, shard.palette, {
        countScale: quality.low ? 0.72 : 1.0,
        power: 1.0,
      });
      triggerPulse(0.36 * strength);
    };
    if (shard.delay === 0) fire();
    else setTimeout(fire, shard.delay);
  }
}

function spawnAmbient() {
  if (!fireworks) return;
  const nx = (fxRng() * 2 - 1) * 0.58;
  const ny = 0.02 + fxRng() * 0.48;
  const origin = backdropPoint(nx, ny, 14 + fxRng() * 5);
  fireworks.spawnAmbient(origin, {
    countScale: quality.low ? 0.68 : 0.86,
    power: 0.95,
  });
  triggerPulse(0.2);
}

function burstAtPointer(clientX, clientY) {
  if (!fireworks || !state.ready) return;
  const nx = clamp(((clientX / window.innerWidth) * 2 - 1) * 0.86, -0.84, 0.84);
  const ny = clamp((1 - (clientY / window.innerHeight) * 2) * 0.86, -0.16, 0.78);
  const origin = backdropPoint(nx, ny, 14 + fxRng() * 2.5);
  const type = FIREWORK_TYPES[Math.floor(fxRng() * FIREWORK_TYPES.length)];
  let palette = FIREWORK_NAMES[Math.floor(fxRng() * FIREWORK_NAMES.length)];
  if (type === 'willow' && fxRng() < 0.6) palette = fxRng() < 0.5 ? 'gold' : 'crimson';
  if (type === 'ring' && fxRng() < 0.6) palette = fxRng() < 0.5 ? 'ice' : 'emerald';
  fireworks.spawn(origin, type, palette, {
    countScale: quality.low ? 0.72 : 0.96,
    power: 1.0,
  });
  triggerPulse(0.9);
}

/* ------------------------------------------------------------------ */
/*  Camera                                                             */
/* ------------------------------------------------------------------ */

function markUserMoved() {
  state.userMovedCamera = true;
  cameraTween = null;
}

function startOpeningTween() {
  if (reducedMotion) {
    const base = getBaseView(camera.aspect);
    camera.position.copy(base.position);
    controls.target.copy(base.target);
    controls.update(0);
    return;
  }
  const base = getBaseView(camera.aspect);
  const fromTarget = new THREE.Vector3(0, 5.3, 0);
  const fromPos = base.position
    .clone()
    .sub(base.target)
    .multiplyScalar(1.12)
    .add(base.target)
    .add(new THREE.Vector3(0, 0.9, 0));

  camera.position.copy(fromPos);
  controls.target.copy(fromTarget);
  controls.update(0);

  cameraTween = {
    fromPos,
    toPos: base.position.clone(),
    fromTarget,
    toTarget: base.target.clone(),
    start: state.time,
    duration: 4.9,
    ease: easeOutCubic,
  };
}

function resetView() {
  if (!camera || !controls) return;
  const base = getBaseView(camera.aspect);
  state.userMovedCamera = false;
  triggerPulse(0.45);

  if (reducedMotion) {
    cameraTween = null;
    camera.position.copy(base.position);
    controls.target.copy(base.target);
    controls.update(0);
    return;
  }

  cameraTween = {
    fromPos: camera.position.clone(),
    toPos: base.position.clone(),
    fromTarget: controls.target.clone(),
    toTarget: base.target.clone(),
    start: state.time,
    duration: 1.25,
    ease: easeInOutCubic,
  };
}

/* ------------------------------------------------------------------ */
/*  UI actions                                                         */
/* ------------------------------------------------------------------ */

function updateRotateUI() {
  if (!btnRotate) return;
  btnRotate.classList.toggle('is-on', state.autoRotate);
  btnRotate.setAttribute('aria-pressed', String(state.autoRotate));
}

function toggleRotate() {
  state.autoRotate = !state.autoRotate;
  if (controls) controls.autoRotate = state.autoRotate;
  updateRotateUI();
  if (state.autoRotate) triggerPulse(0.3);
}

async function toggleMusic() {
  if (!music || !music.supported || musicBusy || !btnMusic) return;
  musicBusy = true;
  try {
    const playing = await music.toggle();
    btnMusic.classList.toggle('is-playing', playing);
    btnMusic.setAttribute('aria-pressed', String(playing));
    btnMusic.title = playing ? '暂停八音盒 (M)' : '播放八音盒 (M)';
    if (playing) triggerPulse(0.5);
  } catch (err) {
    console.warn('[Aurora Noël] Music could not start:', err);
    btnMusic.title = '音频启动失败，请再点击一次';
    btnMusic.classList.add('is-error');
    setTimeout(() => btnMusic.classList.remove('is-error'), 1400);
  } finally {
    musicBusy = false;
  }
}

function toggleUi() {
  state.uiHidden = !state.uiHidden;
  body.classList.toggle('ui-hidden', state.uiHidden);
  const ui = $('#ui');
  if (ui) {
    if (state.uiHidden) {
      ui.setAttribute('aria-hidden', 'true');
      ui.inert = true;
    } else {
      ui.removeAttribute('aria-hidden');
      ui.inert = false;
    }
  }
}

function getFullscreenElement() {
  return document.fullscreenElement || document.webkitFullscreenElement || null;
}

function toggleFullscreen() {
  const el = document.documentElement;
  if (!getFullscreenElement()) {
    const request = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!request) return;
    try {
      const result = request.call(el);
      if (result && typeof result.catch === 'function') result.catch(() => {});
    } catch (err) {
      /* ignore */
    }
  } else {
    const exit = document.exitFullscreen || document.webkitExitFullscreen;
    if (!exit) return;
    try {
      const result = exit.call(document);
      if (result && typeof result.catch === 'function') result.catch(() => {});
    } catch (err) {
      /* ignore */
    }
  }
}

function updateFullscreenUI() {
  if (!btnFullscreen) return;
  const active = Boolean(getFullscreenElement());
  btnFullscreen.classList.toggle('is-on', active);
  btnFullscreen.setAttribute('aria-pressed', String(active));
  btnFullscreen.title = active ? '退出全屏 (Esc)' : '全屏';
}

/* ------------------------------------------------------------------ */
/*  Pointer, keyboard, events                                          */
/* ------------------------------------------------------------------ */

function onCanvasPointerDown(e) {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  state.activePointers.set(e.pointerId, {
    sx: e.clientX,
    sy: e.clientY,
    t: performance.now(),
    moved: false,
  });
  if (state.activePointers.size > 1) {
    state.multiTouch = true;
    for (const p of state.activePointers.values()) p.moved = true;
    markUserMoved();
  }
}

function onCanvasPointerMove(e) {
  const p = state.activePointers.get(e.pointerId);
  if (!p) return;
  if (Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 6) {
    p.moved = true;
    markUserMoved();
  }
}

function onCanvasPointerUp(e) {
  const p = state.activePointers.get(e.pointerId);
  if (!p) return;
  state.activePointers.delete(e.pointerId);
  const dist = Math.hypot(e.clientX - p.sx, e.clientY - p.sy);
  const duration = performance.now() - p.t;
  const isTap =
    !p.moved &&
    !state.multiTouch &&
    state.activePointers.size === 0 &&
    duration < 600 &&
    dist < 7 &&
    (e.pointerType !== 'mouse' || e.button === 0);
  if (state.activePointers.size === 0) state.multiTouch = false;
  if (isTap) burstAtPointer(e.clientX, e.clientY);
}

function onCanvasPointerCancel(e) {
  state.activePointers.delete(e.pointerId);
  if (state.activePointers.size === 0) state.multiTouch = false;
}

function onWindowPointerMove(e) {
  if (e.pointerType !== 'mouse') return;
  const p = state.pointer;
  p.tx = e.clientX;
  p.ty = e.clientY;
  if (!p.active) {
    p.active = true;
    p.x = e.clientX;
    p.y = e.clientY;
    if (finePointerQuery.matches) body.classList.add('has-pointer');
  }
}

function onKeyDown(e) {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
  const target = e.target;
  const tag = target && target.tagName ? target.tagName.toLowerCase() : '';
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || (target && target.isContentEditable)) return;

  const key = e.key ? e.key.toLowerCase() : '';
  const isSpace = e.code === 'Space' || key === ' ' || key === 'spacebar';

  if (isSpace) {
    if (tag === 'button' || tag === 'a') return; // keep native button activation
    e.preventDefault();
    launchVolley(1);
    return;
  }
  if (key === 'f') {
    e.preventDefault();
    launchVolley(1);
  } else if (key === 'm') {
    e.preventDefault();
    toggleMusic();
  } else if (key === 'a') {
    e.preventDefault();
    toggleRotate();
  } else if (key === 'r') {
    e.preventDefault();
    resetView();
  } else if (key === 'h') {
    e.preventDefault();
    toggleUi();
  } else if (key === 'escape' && state.uiHidden) {
    toggleUi();
  }
}

function bindEvents() {
  // Buttons.
  btnFireworks?.addEventListener('click', () => launchVolley(1));
  btnMusic?.addEventListener('click', () => toggleMusic());
  btnRotate?.addEventListener('click', () => toggleRotate());
  btnReset?.addEventListener('click', () => resetView());
  btnFullscreen?.addEventListener('click', () => toggleFullscreen());

  canvas.addEventListener('pointerdown', onCanvasPointerDown);
  canvas.addEventListener('pointermove', onCanvasPointerMove);
  canvas.addEventListener('pointerup', onCanvasPointerUp);
  canvas.addEventListener('pointercancel', onCanvasPointerCancel);
  canvas.addEventListener('wheel', markUserMoved, { passive: true });

  window.addEventListener('pointermove', onWindowPointerMove, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => {
    state.pointer.active = false;
    body.classList.remove('has-pointer');
  });
  window.addEventListener('blur', () => {
    state.pointer.active = false;
    body.classList.remove('has-pointer');
  });

  window.addEventListener('keydown', onKeyDown);

  window.addEventListener('resize', () => {
    if (resizeQueued) return;
    resizeQueued = true;
    requestAnimationFrame(() => {
      resizeQueued = false;
      resize();
    });
  });
  window.addEventListener('orientationchange', () => {
    setTimeout(resize, 260);
  });

  document.addEventListener('fullscreenchange', updateFullscreenUI);
  document.addEventListener('webkitfullscreenchange', updateFullscreenUI);

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      lastNow = performance.now();
      fpsAccum = 0;
      fpsFrames = 0;
      fpsLowStreak = 0;
    }
  });

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    showFallback(new Error('WebGL context lost'));
  });

  // Fullscreen availability.
  const fsEnabled =
    document.fullscreenEnabled ||
    document.webkitFullscreenEnabled ||
    typeof document.documentElement.webkitRequestFullscreen === 'function';
  if (!fsEnabled && btnFullscreen) {
    btnFullscreen.hidden = true;
  }

  // Music availability.
  if (music && !music.supported && btnMusic) {
    btnMusic.disabled = true;
    btnMusic.title = '当前浏览器不支持音频';
  }

  updateRotateUI();
  updateFullscreenUI();
  if (controls) controls.autoRotate = state.autoRotate;

  motionQuery.addEventListener?.('change', (event) => {
    reducedMotion = event.matches;
    if (!reducedMotion) return;
    state.autoRotate = false;
    if (controls) controls.autoRotate = false;
    updateRotateUI();
    if (cameraTween) {
      cameraTween = null;
      const base = getBaseView(camera.aspect);
      camera.position.copy(base.position);
      controls.target.copy(base.target);
      controls.update(0);
    }
  });

  finePointerQuery.addEventListener?.('change', (event) => {
    if (!event.matches) {
      state.pointer.active = false;
      body.classList.remove('has-pointer');
    }
  });
}

/* ------------------------------------------------------------------ */
/*  Clock + FPS                                                        */
/* ------------------------------------------------------------------ */

function updateClock() {
  if (!clockEl) return;
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  clockEl.textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/* ------------------------------------------------------------------ */
/*  Loader / fallback                                                  */
/* ------------------------------------------------------------------ */

function setLoader(progress, note) {
  if (loaderBar) loaderBar.style.width = `${progress}%`;
  if (loaderNote && note) loaderNote.textContent = note;
}

function showFallback(err) {
  if (err) console.error('[Aurora Noël]', err);
  loader?.classList.add('is-done');
  if (fallback) fallback.hidden = false;
  body.classList.add('fallback-visible');
  if (err && err.message && fallbackText) {
    const msg = String(err.message);
    if (/context|webgl/i.test(msg) && /lost/i.test(msg)) {
      fallbackText.textContent = '图形上下文意外中断。请刷新页面重新点亮这片夜空。';
    }
  }
}

function finishBoot() {
  setLoader(100, '圣诞快乐');
  loader?.classList.add('is-done');
  if (loader) {
    setTimeout(() => {
      loader.setAttribute('aria-hidden', 'true');
    }, 1100);
  }

  body.classList.add('is-ready');

  state.ready = true;
  state.buildStart = state.time + 0.06;
  state.finaleAt = state.buildStart + (reducedMotion ? 0.9 : 6.35);
  state.nextAutoFirework = state.buildStart + 10.0;
  state.finaleDone = false;

  startOpeningTween();

  if (intro) {
    if (reducedMotion) {
      intro.remove();
    } else {
      introTimer = setTimeout(() => {
        intro?.remove();
      }, 6350);
    }
  }
}

/* ------------------------------------------------------------------ */
/*  Main loop                                                          */
/* ------------------------------------------------------------------ */

function updateFps(rawDt) {
  fpsAccum += rawDt;
  fpsFrames++;
  if (fpsAccum < 0.5) return;

  const fps = fpsFrames / fpsAccum;
  fpsAccum = 0;
  fpsFrames = 0;
  fpsDisplay = Math.round(fps);
  if (statFps) statFps.textContent = String(clamp(fpsDisplay, 0, 240));

  // Gentle adaptive resolution if the device is struggling.
  const canDegrade =
    state.ready &&
    !document.hidden &&
    currentDpr > 1.08 &&
    degradeSteps < 2 &&
    state.time > state.buildStart + 3.0;
  if (canDegrade && fps < 37) {
    fpsLowStreak++;
    if (fpsLowStreak >= 3) {
      degradeSteps++;
      fpsLowStreak = 0;
      applyDpr(Math.max(1, currentDpr - 0.3));
    }
  } else {
    fpsLowStreak = 0;
  }
}

function animate(now) {
  requestAnimationFrame(animate);
  if (document.hidden) {
    lastNow = now;
    return;
  }

  const rawDt = Math.max(0.0001, (now - lastNow) / 1000);
  lastNow = now;
  const dt = Math.min(rawDt, 0.05);

  state.time += dt;
  const t = state.time;

  // Global uniforms.
  uniforms.uTime.value = t;
  const buildDuration = reducedMotion ? 0.9 : 4.5;
  uniforms.uBuild.value = state.ready ? clamp((t - state.buildStart) / buildDuration, 0, 1) : 0;

  state.pulse *= Math.exp(-dt * 2.4);
  if (state.pulse < 0.001) state.pulse = 0;

  const beat = music ? music.getBeatPulse() : 0;
  const pulse = clamp(state.pulse + beat * 0.2, 0, 1.5);
  uniforms.uPulse.value = pulse;

  if (bloom) bloom.strength = post.baseBloom + pulse * 0.24 + beat * 0.05;
  if (grade) {
    grade.uniforms.uTime.value = t;
    grade.uniforms.uPulse.value = clamp(pulse, 0, 1.2);
    grade.uniforms.uCA.value = 0.0022 + pulse * 0.0022;
  }

  tree.update(t, camera);
  fireworks.update(dt, t);

  // Camera tween (opening dolly or reset), then orbit controls.
  if (cameraTween) {
    const k = clamp((t - cameraTween.start) / cameraTween.duration, 0, 1);
    const e = cameraTween.ease(k);
    camera.position.lerpVectors(cameraTween.fromPos, cameraTween.toPos, e);
    controls.target.lerpVectors(cameraTween.fromTarget, cameraTween.toTarget, e);
    if (k >= 1) {
      cameraTween = null;
      controls.update(0);
    }
  }
  controls.update(dt);

  // Firework choreography.
  if (state.ready) {
    if (!state.finaleDone && t > state.finaleAt) {
      state.finaleDone = true;
      if (!reducedMotion) {
        launchVolley(0.9);
        state.nextAutoFirework = t + 3.1;
      }
    }
    if (!reducedMotion && t > state.nextAutoFirework) {
      spawnAmbient();
      state.nextAutoFirework = t + 2.4 + fxRng() * 2.8;
    }
  }

  // Cursor aura.
  if (state.pointer.active) {
    const p = state.pointer;
    const k = Math.min(1, dt * 15);
    p.x += (p.tx - p.x) * k;
    p.y += (p.ty - p.y) * k;
    cursorGlow.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`;
  }

  composer.render();

  if (state.ready) updateFps(rawDt);
}

function startLoop() {
  if (loopStarted) return;
  loopStarted = true;
  lastNow = performance.now();
  requestAnimationFrame(animate);
}

/* ------------------------------------------------------------------ */
/*  Boot sequence                                                      */
/* ------------------------------------------------------------------ */

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));

async function boot() {
  const bootStart = performance.now();
  setLoader(10, '正在点亮极光…');
  await nextFrame();
  await nextFrame();

  try {
    initScene();
    setLoader(54, '正在编织星河…');
    await nextFrame();
    await wait(30);

    bindEvents();
    updateClock();
    state.clockTimer = setInterval(updateClock, 1000);

    setLoader(84, '正在唤醒星光…');
    await wait(40);
    await nextFrame();

    startLoop();
    setLoader(100, '圣诞快乐');

    // Let the first frames paint behind the loader, then reveal.
    await nextFrame();
    await nextFrame();
    const elapsed = performance.now() - bootStart;
    if (elapsed < 1150) await wait(1150 - elapsed);

    finishBoot();
  } catch (err) {
    showFallback(err);
  }
}

boot();
