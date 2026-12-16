// Desktop end-to-end check: fireworks, click bursts, drag/zoom/reset, music,
// toggles, keyboard shortcuts and clean-UI mode. Captures screenshots for review.
// Usage: npm run qa   (set BROWSER_PATH / QA_OUT to override browser or output dir)
import { chromium } from 'playwright-core';
import path from 'node:path';
import os from 'node:os';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const root = path.resolve(import.meta.dirname, '..');
const url = pathToFileURL(path.join(root, 'index.html')).href;
const dir = process.env.QA_OUT || path.join(os.tmpdir(), 'aurora-noel-qa');
await mkdir(dir, { recursive: true });
const candidates = [
  process.env.BROWSER_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
].filter(Boolean);
const edge = candidates.find((p) => existsSync(p));
if (!edge) {
  console.error('No Edge/Chrome found. Set BROWSER_PATH to a Chromium-based browser.');
  process.exit(1);
}

const browser = await chromium.launch({ executablePath: edge, headless: true, args: ['--ignore-gpu-blocklist'] });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await context.newPage();
const issues = [];
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') issues.push(`[${m.type()}] ${m.text()}`);
});
page.on('pageerror', (e) => issues.push(`[pageerror] ${e.message}\n${e.stack}`));
const results = {};

await page.goto(url, { waitUntil: 'load' });
await page.waitForSelector('body.is-ready', { timeout: 20000 });
await page.waitForTimeout(9200); // build + intro + finale + first ambient

results.initial = await page.evaluate(() => {
  const A = window.__AURORA__;
  return {
    fps: document.querySelector('#statFps').textContent,
    particles: document.querySelector('#statParticles').textContent,
    introGone: !document.querySelector('#intro'),
    build: A.uniforms.uBuild.value,
    activeFireworks: A.fireworks.active.length,
    autoRotate: A.controls.autoRotate,
  };
});
await page.screenshot({ path: path.join(dir, 'qa_idle.png') });

// Fireworks button volley.
await page.click('#btnFireworks');
await page.waitForTimeout(900);
await page.screenshot({ path: path.join(dir, 'qa_volley_1.png') });
await page.waitForTimeout(600);
await page.screenshot({ path: path.join(dir, 'qa_volley_2.png') });

// Click on the night sky (canvas).
await page.waitForTimeout(3600);
const beforeClick = await page.evaluate(() => window.__AURORA__.fireworks.active.length);
await page.mouse.click(1120, 240);
await page.waitForTimeout(500);
results.canvasClick = await page.evaluate((before) => {
  const A = window.__AURORA__;
  return { before, after: A.fireworks.active.length, pulse: A.state.pulse };
}, beforeClick);
await page.screenshot({ path: path.join(dir, 'qa_click.png') });

// Drag rotate.
const camBefore = await page.evaluate(() => window.__AURORA__.camera.position.toArray());
await page.mouse.move(760, 470);
await page.mouse.down();
await page.mouse.move(930, 500, { steps: 12 });
await page.mouse.up();
await page.waitForTimeout(700);
results.drag = await page.evaluate((before) => {
  const A = window.__AURORA__;
  const after = A.camera.position.toArray();
  const moved = Math.hypot(after[0] - before[0], after[1] - before[1], after[2] - before[2]);
  return { moved: +moved.toFixed(2), userMovedCamera: A.state.userMovedCamera };
}, camBefore);
await page.screenshot({ path: path.join(dir, 'qa_rotated.png') });

// Wheel zoom.
const distBefore = await page.evaluate(() => window.__AURORA__.camera.position.distanceTo(window.__AURORA__.controls.target));
await page.mouse.move(720, 450);
await page.mouse.wheel(0, -420);
await page.waitForTimeout(600);
results.zoom = await page.evaluate((before) => {
  const A = window.__AURORA__;
  return { before: +before.toFixed(2), after: +A.camera.position.distanceTo(A.controls.target).toFixed(2) };
}, distBefore);

// Reset view.
await page.click('#btnReset');
await page.waitForTimeout(1700);
results.reset = await page.evaluate(() => {
  const A = window.__AURORA__;
  return {
    userMovedCamera: A.state.userMovedCamera,
    cam: A.camera.position.toArray().map((n) => +n.toFixed(2)),
    target: A.controls.target.toArray().map((n) => +n.toFixed(2)),
  };
});

// Music toggle.
await page.click('#btnMusic');
await page.waitForTimeout(1400);
results.musicOn = await page.evaluate(() => {
  const A = window.__AURORA__;
  return {
    playing: A.music.playing,
    ctxState: A.music.ctx?.state,
    beatPulse: +A.music.getBeatPulse().toFixed(3),
    aria: document.querySelector('#btnMusic').getAttribute('aria-pressed'),
    cls: document.querySelector('#btnMusic').className,
  };
});
await page.screenshot({ path: path.join(dir, 'qa_music.png') });
await page.click('#btnMusic');
await page.waitForTimeout(400);
results.musicOff = await page.evaluate(() => {
  const A = window.__AURORA__;
  return {
    playing: A.music.playing,
    aria: document.querySelector('#btnMusic').getAttribute('aria-pressed'),
    cls: document.querySelector('#btnMusic').className,
  };
});

// Rotate toggle via keyboard A, then back.
await page.keyboard.press('a');
await page.waitForTimeout(150);
results.rotateOff = await page.evaluate(() => ({
  autoRotate: window.__AURORA__.controls.autoRotate,
  aria: document.querySelector('#btnRotate').getAttribute('aria-pressed'),
}));
await page.keyboard.press('a');
await page.waitForTimeout(150);
results.rotateOn = await page.evaluate(() => ({
  autoRotate: window.__AURORA__.controls.autoRotate,
  aria: document.querySelector('#btnRotate').getAttribute('aria-pressed'),
}));

// Clean UI mode.
await page.keyboard.press('h');
await page.waitForTimeout(900);
results.uiHidden = await page.evaluate(() => document.body.classList.contains('ui-hidden'));
await page.screenshot({ path: path.join(dir, 'qa_clean_ui.png') });
await page.keyboard.press('h');
await page.waitForTimeout(300);

// Keyboard firework (F) and Space.
await page.keyboard.press('f');
await page.keyboard.press(' ');
await page.waitForTimeout(500);
results.keyFireworks = await page.evaluate(() => window.__AURORA__.fireworks.active.length);

console.log(JSON.stringify(results, null, 2));
console.log('--- console issues ---');
console.log(issues.length ? issues.join('\n') : 'none');
await browser.close();
