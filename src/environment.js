import * as THREE from 'three';
import {
  TAU,
  mulberry32,
  hdr,
  pickWeighted,
  scaleColor,
} from './utils.js';
import {
  SKY_VERT,
  SKY_FRAG,
  STARFIELD_VERT,
  STARFIELD_FRAG,
  SNOW_VERT,
  SNOW_FRAG,
  GROUND_VERT,
  GROUND_FRAG,
  FIREFLY_VERT,
  PARTICLE_FRAG_SOFT,
} from './shaders.js';

export function createEnvironment({ uniforms, scale = 1 }) {
  const low = scale < 0.8;
  const root = new THREE.Group();
  root.name = 'aurora-environment';

  /* ---------------- Night sky dome ---------------- */
  const skyMat = new THREE.ShaderMaterial({
    uniforms: { uTime: uniforms.uTime },
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    side: THREE.BackSide,
    depthTest: false,
    depthWrite: false,
    transparent: false,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(130, 48, 32), skyMat);
  sky.renderOrder = -100;
  sky.frustumCulled = false;
  root.add(sky);

  /* ---------------- Distant starfield ---------------- */
  const starCount = Math.max(900, Math.round(2600 * (low ? 0.72 : 1)));
  const sfRng = mulberry32(0x57a25);
  const sfPos = new Float32Array(starCount * 3);
  const sfCol = new Float32Array(starCount * 3);
  const sfSize = new Float32Array(starCount);
  const sfSeed = new Float32Array(starCount * 4);
  const starPalette = [
    ['#dfeaff', 0.4],
    ['#fff1d6', 0.26],
    ['#b9f1ff', 0.2],
    ['#ffd9a8', 0.14],
  ];

  for (let i = 0; i < starCount; i++) {
    const rr = 46 + sfRng() * 50;
    const theta = sfRng() * TAU;
    const cosPhi = 2 * sfRng() - 1;
    const sinPhi = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));
    sfPos[i * 3] = rr * sinPhi * Math.cos(theta);
    sfPos[i * 3 + 1] = rr * cosPhi * 0.92 + 3.0;
    sfPos[i * 3 + 2] = rr * sinPhi * Math.sin(theta);

    const hex = pickWeighted(sfRng, starPalette);
    const bright = 0.8 + Math.pow(sfRng(), 1.5) * 0.85;
    const col = hdr(hex, bright);
    sfCol[i * 3] = col[0];
    sfCol[i * 3 + 1] = col[1];
    sfCol[i * 3 + 2] = col[2];

    const big = sfRng() < 0.07;
    sfSize[i] = big ? 0.14 + sfRng() * 0.08 : 0.048 + Math.pow(sfRng(), 2.3) * 0.11;
    sfSeed[i * 4] = sfRng();
    sfSeed[i * 4 + 1] = sfRng();
    sfSeed[i * 4 + 2] = sfRng();
    sfSeed[i * 4 + 3] = sfRng();
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(sfPos, 3));
  starGeo.setAttribute('aColor', new THREE.BufferAttribute(sfCol, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(sfSize, 1));
  starGeo.setAttribute('aSeed', new THREE.BufferAttribute(sfSeed, 4));
  const starMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: uniforms.uTime,
      uScale: uniforms.uScale,
    },
    vertexShader: STARFIELD_VERT,
    fragmentShader: STARFIELD_FRAG,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
  });
  const starPoints = new THREE.Points(starGeo, starMat);
  starPoints.frustumCulled = false;
  starPoints.renderOrder = -90;
  root.add(starPoints);

  /* ---------------- Snowfall ---------------- */
  const snowCount = Math.max(520, Math.round(1800 * (low ? 0.58 : 1)));
  const snowRng = mulberry32(0x5f10a);
  const snowPos = new Float32Array(snowCount * 3);
  const snowSize = new Float32Array(snowCount);
  const snowSeed = new Float32Array(snowCount * 4);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (snowRng() * 2 - 1) * 24;
    snowPos[i * 3 + 1] = snowRng() * 17;
    snowPos[i * 3 + 2] = -20 + snowRng() * 34;

    snowSize[i] = snowRng() < 0.06 ? 0.11 + snowRng() * 0.07 : 0.028 + Math.pow(snowRng(), 1.6) * 0.06;
    snowSeed[i * 4] = snowRng();
    snowSeed[i * 4 + 1] = snowRng();
    snowSeed[i * 4 + 2] = snowRng();
    snowSeed[i * 4 + 3] = snowRng();
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  snowGeo.setAttribute('aSize', new THREE.BufferAttribute(snowSize, 1));
  snowGeo.setAttribute('aSeed', new THREE.BufferAttribute(snowSeed, 4));
  const snowMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: uniforms.uTime,
      uScale: uniforms.uScale,
    },
    vertexShader: SNOW_VERT,
    fragmentShader: SNOW_FRAG,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
  });
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  snowPoints.frustumCulled = false;
  root.add(snowPoints);

  /* ---------------- Frozen lake glow ---------------- */
  const groundMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: uniforms.uTime,
      uPulse: uniforms.uPulse,
    },
    vertexShader: GROUND_VERT,
    fragmentShader: GROUND_FRAG,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
  });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(16, 96), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  root.add(ground);

  /* ---------------- Fireflies ---------------- */
  const flyCount = Math.max(80, Math.round(170 * Math.max(scale, 0.75)));
  const flyRng = mulberry32(0xf1ef11);
  const flyPos = new Float32Array(flyCount * 3);
  const flyCol = new Float32Array(flyCount * 3);
  const flySize = new Float32Array(flyCount);
  const flySeed = new Float32Array(flyCount * 4);
  const flyPalette = [
    [hdr('#ffd27a', 1.05), 0.58],
    [hdr('#7dffc8', 0.85), 0.25],
    [hdr('#8fe2ff', 0.85), 0.17],
  ];
  for (let i = 0; i < flyCount; i++) {
    const rad = 2.2 + Math.pow(flyRng(), 0.7) * 4.8;
    const ang = flyRng() * TAU;
    flyPos[i * 3] = Math.cos(ang) * rad;
    flyPos[i * 3 + 1] = 0.4 + Math.pow(flyRng(), 1.2) * 8.0;
    flyPos[i * 3 + 2] = Math.sin(ang) * rad;

    const base = pickWeighted(flyRng, flyPalette);
    const col = scaleColor(base, 0.85 + flyRng() * 0.4);
    flyCol[i * 3] = col[0];
    flyCol[i * 3 + 1] = col[1];
    flyCol[i * 3 + 2] = col[2];
    flySize[i] = flyRng() < 0.15 ? 0.135 + flyRng() * 0.045 : 0.06 + flyRng() * 0.07;
    flySeed[i * 4] = flyRng();
    flySeed[i * 4 + 1] = flyRng();
    flySeed[i * 4 + 2] = flyRng();
    flySeed[i * 4 + 3] = flyRng();
  }
  const flyGeo = new THREE.BufferGeometry();
  flyGeo.setAttribute('position', new THREE.BufferAttribute(flyPos, 3));
  flyGeo.setAttribute('aColor', new THREE.BufferAttribute(flyCol, 3));
  flyGeo.setAttribute('aSize', new THREE.BufferAttribute(flySize, 1));
  flyGeo.setAttribute('aSeed', new THREE.BufferAttribute(flySeed, 4));
  const flyMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: uniforms.uTime,
      uBuild: uniforms.uBuild,
      uScale: uniforms.uScale,
    },
    vertexShader: FIREFLY_VERT,
    fragmentShader: PARTICLE_FRAG_SOFT,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
  });
  const fireflies = new THREE.Points(flyGeo, flyMat);
  fireflies.frustumCulled = false;
  root.add(fireflies);

  return {
    root,
    counts: {
      starfield: starCount,
      snow: snowCount,
      fireflies: flyCount,
    },
    particleCount: starCount + snowCount + flyCount,
  };
}
