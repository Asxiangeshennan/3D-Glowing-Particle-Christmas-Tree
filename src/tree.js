import * as THREE from 'three';
import {
  CloudBuilder,
  TAU,
  mulberry32,
  gauss,
  hdr,
  mixColors,
  scaleColor,
  sampleGradient,
  smoothstep,
} from './utils.js';
import { createParticleMaterial, PARTICLE_FRAG_ORNAMENT } from './materials.js';
import { FLARE_VERT, FLARE_FRAG } from './shaders.js';

export const TREE = {
  height: 9.0,
  radius: 3.25,
  starY: 9.5,
};

const TREE_H = TREE.height;
const TREE_R = TREE.radius;

/** Cone envelope with seven soft branch tiers for an organic fir silhouette. */
function coneRadius(t) {
  const base = TREE_R * Math.pow(Math.max(0, 1 - t), 0.95);
  const tiers = 7.0;
  const tri = (t * tiers) % 1;
  return base * (1.0 - 0.085 * tri);
}

/** Scatter cloud in a wide spiral galaxy around the tree. */
function treeScatter(rng) {
  const r = 7.5 + Math.pow(rng(), 0.72) * 14.5;
  const a = rng() * TAU;
  return [Math.cos(a) * r, 1.5 + rng() * 10.5, Math.sin(a) * r];
}

function orbitScatter(rng) {
  const r = 3.0 + rng() * 8.0;
  const a = rng() * TAU;
  return [Math.cos(a) * r, (rng() - 0.5) * 7.0, Math.sin(a) * r];
}

function starScatter(rng) {
  const r = 1.5 + rng() * 6.5;
  const a = rng() * TAU;
  return [Math.cos(a) * r, 0.5 + rng() * 5.5, Math.sin(a) * r];
}

const FOLIAGE_STOPS = [
  [0.0, hdr('#0aa05a', 0.42)],
  [0.3, hdr('#10c874', 0.46)],
  [0.58, hdr('#25e094', 0.49)],
  [0.82, hdr('#3fe6c8', 0.52)],
  [1.0, hdr('#6ecbff', 0.56)],
];
const GOLD_FLECK = hdr('#ffd27a', 1.05);
const ICE_FLECK = hdr('#d9fbff', 0.92);
const BERRY = hdr('#ff5272', 0.95);

const GARLAND_COLORS = [
  hdr('#ffcf6b', 0.86),
  hdr('#ffb347', 0.8),
  hdr('#ffe6a8', 0.96),
  hdr('#ffc857', 0.84),
];

const ORNAMENT_CHOICES = [
  ['#ff3856', 0.28],
  ['#ffb627', 0.25],
  ['#5fe1ff', 0.22],
  ['#ff6a9e', 0.13],
  ['#fff2d2', 0.06],
  ['#9cffd6', 0.06],
];

/* ------------------------------------------------------------------ */
/*  Canopy: 6 helical particle ribbons + volumetric filler             */
/* ------------------------------------------------------------------ */

function buildFoliage(scale, sizeMul) {
  const rng = mulberry32(0x1a2b3c);
  const cloud = new CloudBuilder();
  const strands = 6;
  const perStrand = Math.max(320, Math.round(3600 * scale));
  const H = TREE_H;

  for (let s = 0; s < strands; s++) {
    const phase = (s * TAU) / strands + 0.35 + (s % 2) * 0.18;
    const turns = 6.6 + (s % 3) * 0.35;

    for (let i = 0; i < perStrand; i++) {
      const u = (i + rng()) / perStrand;
      const t = 0.015 + 0.935 * u;
      const y = 0.06 + t * (H - 0.12);
      const theta = phase + t * TAU * turns;
      const baseR = coneRadius(t);

      const ang = theta + (rng() - 0.5) * 0.11 + (rng() < 0.08 ? (rng() - 0.5) * 0.45 : 0);
      const rad = baseR * (0.93 + 0.13 * rng()) + (rng() - 0.5) * 0.05;
      const yy = y + (rng() - 0.5) * 0.11;
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad;

      const rnd = rng();
      let col;
      let size;
      if (rnd < 0.038) {
        col = scaleColor(GOLD_FLECK, 0.85 + rng() * 0.35);
        size = 0.08 + rng() * 0.06;
      } else if (rnd < 0.075) {
        col = scaleColor(ICE_FLECK, 0.82 + rng() * 0.32);
        size = 0.07 + rng() * 0.055;
      } else if (rnd < 0.088) {
        col = BERRY;
        size = 0.066 + rng() * 0.038;
      } else {
        const g = sampleGradient(FOLIAGE_STOPS, t + (rng() - 0.5) * 0.08);
        col = scaleColor(g, 0.85 + rng() * 0.45);
        size = 0.036 + Math.pow(rng(), 1.5) * 0.054;
      }

      // The canopy apex packs many strands into a tiny area — dim it strongly
      // so it stays jewel-toned instead of stacking up to white.
      const taper = 1.0 - 0.9 * smoothstep(0.55, 0.96, t);
      col = scaleColor(col, taper);

      cloud.add(x, yy, z, col, size * sizeMul, rng, { scatter: treeScatter });
    }
  }

  // Volumetric filler biased toward the outer surface and lower branches.
  const fillN = Math.max(900, Math.round(7400 * scale));
  for (let i = 0; i < fillN; i++) {
    const t = 1 - Math.sqrt(1 - rng());
    const tt = 0.004 + 0.93 * t;
    const theta = rng() * TAU;
    const baseR = coneRadius(tt);
    const rad = baseR * (0.66 + 0.35 * Math.pow(rng(), 0.62));
    const y = 0.04 + tt * (H - 0.06) + (rng() - 0.5) * 0.09;
    const x = Math.cos(theta) * rad;
    const z = Math.sin(theta) * rad;

    const g = sampleGradient(FOLIAGE_STOPS, tt);
    let col = scaleColor(g, 0.46 + rng() * 0.34);
    let size = 0.029 + Math.pow(rng(), 1.7) * 0.044;

    const rnd = rng();
    if (rnd < 0.013) {
      col = scaleColor(GOLD_FLECK, 0.8 + rng() * 0.3);
      size = 0.072 + rng() * 0.048;
    } else if (rnd < 0.03) {
      col = scaleColor(ICE_FLECK, 0.8 + rng() * 0.3);
      size = 0.062 + rng() * 0.046;
    }

    const taperFill = 1.0 - 0.9 * smoothstep(0.55, 0.96, tt);
    cloud.add(x, y, z, scaleColor(col, taperFill), size * sizeMul, rng, { scatter: treeScatter });
  }

  return cloud;
}

/* ------------------------------------------------------------------ */
/*  Gold garlands                                                      */
/* ------------------------------------------------------------------ */

function buildGarland(scale, sizeMul) {
  const rng = mulberry32(0x77aa11);
  const cloud = new CloudBuilder();
  const strands = 3;
  const perStrand = Math.max(300, Math.round(1700 * scale));

  for (let s = 0; s < strands; s++) {
    const phase = (s * TAU) / strands + 0.82;
    const turns = 5.8 + s * 0.25;

    for (let i = 0; i < perStrand; i++) {
      const u = (i + rng()) / perStrand;
      const t = 0.025 + u * 0.93;
      const theta = phase + t * TAU * turns + 0.07 * Math.sin(t * 22 + s * 1.7);
      const baseR = coneRadius(t);
      const rad = baseR * 1.04 + 0.085 + (rng() - 0.5) * 0.055;
      const y = 0.1 + t * (TREE_H - 0.3) + 0.065 * Math.sin(theta * 2.0 + t * 16.0);
      const x = Math.cos(theta) * rad;
      const z = Math.sin(theta) * rad;

      let col = GARLAND_COLORS[Math.floor(rng() * GARLAND_COLORS.length)];
      col = scaleColor(col, 0.86 + rng() * 0.32);
      let size = 0.052 + rng() * 0.03;
      if (rng() < 0.04) {
        col = hdr('#fff5dc', 1.08);
        size = 0.11 + rng() * 0.048;
      }

      const taper = 1.0 - 0.86 * smoothstep(0.58, 0.96, t);
      col = scaleColor(col, taper);

      cloud.add(x, y, z, col, size * sizeMul, rng, { scatter: treeScatter });
    }
  }
  return cloud;
}

/* ------------------------------------------------------------------ */
/*  Jewelled ornaments                                                 */
/* ------------------------------------------------------------------ */

function buildOrnaments(scale, sizeMul) {
  const rng = mulberry32(0x0c0ffee);
  const cloud = new CloudBuilder();
  const count = Math.round(210 * Math.max(scale, 0.72));

  for (let i = 0; i < count; i++) {
    const t = 0.05 + 0.83 * (1 - Math.sqrt(1 - rng()));
    const theta = rng() * TAU;
    const rad = coneRadius(t) * 1.015 + 0.11;
    const y = 0.08 + t * (TREE_H - 0.2) + (rng() - 0.5) * 0.1;
    const x = Math.cos(theta) * rad;
    const z = Math.sin(theta) * rad;

    let hex = ORNAMENT_CHOICES[0][0];
    let acc = 0;
    const r = rng();
    for (const [h, w] of ORNAMENT_CHOICES) {
      acc += w;
      if (r <= acc) {
        hex = h;
        break;
      }
    }

    const taper = 1.0 - 0.6 * smoothstep(0.68, 0.88, t);
    const col = scaleColor(hdr(hex, 1.32 + rng() * 0.32), taper);
    const big = rng() < 0.36;
    const size = (big ? 0.25 + rng() * 0.1 : 0.14 + rng() * 0.095) * (sizeMul > 1 ? 1.04 : 1);
    const delay = 0.22 + rng() * 0.65;
    cloud.add(x, y, z, col, size, rng, { delay, scatter: treeScatter });
  }
  return cloud;
}

/* ------------------------------------------------------------------ */
/*  Magic circle on the frozen lake                                    */
/* ------------------------------------------------------------------ */

function buildMagicCircle(scale, sizeMul) {
  const rng = mulberry32(0x5eed1234);
  const cloud = new CloudBuilder();
  const y = 0.045;

  const ringSpecs = [
    { r: 3.55, n: 380, w: 0.028, arcs: 12, fill: 0.86, color: hdr('#74ecff', 0.72), size: [0.034, 0.06] },
    { r: 3.86, n: 190, w: 0.016, arcs: 0, fill: 1, color: hdr('#cdfbff', 0.72), size: [0.03, 0.05] },
    { r: 4.55, n: 430, w: 0.028, arcs: 24, fill: 0.72, color: hdr('#58dcff', 0.68), size: [0.032, 0.056] },
    { r: 4.84, n: 200, w: 0.018, arcs: 0, fill: 1, color: hdr('#ffd58a', 0.7), size: [0.032, 0.052] },
    { r: 5.56, n: 330, w: 0.035, arcs: 8, fill: 0.84, color: hdr('#4fc7ea', 0.55), size: [0.03, 0.052] },
  ];

  for (const spec of ringSpecs) {
    const target = Math.max(24, Math.round(spec.n * scale));
    let placed = 0;
    let guard = 0;
    while (placed < target && guard < target * 20) {
      guard++;
      const ang = rng() * TAU;
      if (spec.arcs > 0) {
        const seg = ((ang / TAU) * spec.arcs) % 1;
        if (seg > spec.fill) continue;
      }
      const rad = spec.r + (rng() - 0.5) * 2 * spec.w;
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad;
      const col = scaleColor(spec.color, 0.68 + rng() * 0.45);
      const size = spec.size[0] + rng() * (spec.size[1] - spec.size[0]);
      const delay = rng() * 0.9;
      cloud.add(x, y, z, col, size * sizeMul, rng, { delay, scatter: treeScatter });
      placed++;
    }
  }

  // Twelve astrolabe spokes between the inner rings.
  const spokes = 12;
  const perSpoke = Math.max(16, Math.round(64 * scale));
  for (let k = 0; k < spokes; k++) {
    const ang = (k * TAU) / spokes + TAU / 24;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    for (let j = 0; j < perSpoke; j++) {
      const u = (j + rng()) / perSpoke;
      const rad = 3.94 + u * 0.55;
      const jitter = (rng() - 0.5) * 0.022;
      const x = ca * rad - sa * jitter;
      const z = sa * rad + ca * jitter;
      const col = scaleColor(hdr('#8be6ff', 0.6), 0.66 + rng() * 0.45);
      const size = 0.028 + rng() * 0.018;
      cloud.add(x, y, z, col, size * sizeMul, rng, { scatter: treeScatter });
    }
  }

  return cloud;
}

/* ------------------------------------------------------------------ */
/*  Orbital particle rings                                             */
/* ------------------------------------------------------------------ */

function buildOrbit({ seed, radius, thinRatio, dustSpread, count, colors, sparkle, scatter, sizeMul }) {
  const rng = mulberry32(seed);
  const cloud = new CloudBuilder();
  for (let i = 0; i < count; i++) {
    const ang = rng() * TAU;
    const thin = rng() < thinRatio;
    const rad = thin ? radius + gauss(rng) * 0.022 : radius + gauss(rng) * dustSpread;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    const y = gauss(rng) * 0.035;

    let col = colors[Math.floor(rng() * colors.length)];
    let size;
    let k = thin ? 0.85 + rng() * 0.35 : 0.42 + rng() * 0.35;

    if (rng() < 0.045) {
      col = sparkle;
      k = 0.9 + rng() * 0.4;
      size = 0.085 + rng() * 0.055;
    } else if (thin) {
      size = 0.032 + rng() * 0.03;
    } else {
      size = 0.025 + rng() * 0.024;
    }

    cloud.add(x, y, z, scaleColor(col, k), size * sizeMul, rng, { scatter });
  }
  return cloud;
}

/* ------------------------------------------------------------------ */
/*  Five-point star topper (particles + billboard flare)               */
/* ------------------------------------------------------------------ */

function buildStarPolygon(outer, inner) {
  const poly = [];
  for (let k = 0; k < 10; k++) {
    const a = Math.PI / 2 + (k * Math.PI) / 5;
    const r = k % 2 === 0 ? outer : inner;
    poly.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return poly;
}

function pointInPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function buildStar(scale, sizeMul) {
  const rng = mulberry32(0x57a45);
  const cloud = new CloudBuilder();
  const q = Math.max(scale, 0.65);
  const poly = buildStarPolygon(1.02, 0.44);
  const warmWhite = hdr('#ffecbe', 0.98);
  const warmGold = hdr('#ffb84f', 0.82);
  const outlineGold = hdr('#ffd276', 1.08);

  // Filled star body.
  const fillN = Math.round(1000 * q);
  let placed = 0;
  let guard = 0;
  while (placed < fillN && guard < fillN * 30) {
    guard++;
    const x = (rng() * 2 - 1) * 1.02;
    const y = (rng() * 2 - 1) * 1.02;
    if (!pointInPoly(x, y, poly)) continue;
    const d = Math.min(1, Math.hypot(x, y) / 1.02);
    const col = mixColors(warmWhite, warmGold, smoothstep(0.15, 1.0, d));
    const size = 0.03 + Math.pow(rng(), 1.3) * 0.042;
    cloud.add(x, y, (rng() - 0.5) * 0.16, col, size * sizeMul, rng, {
      delay: 0.5 + rng() * 0.42,
      scatter: starScatter,
    });
    placed++;
  }

  // Bright rim outline.
  const perEdge = Math.max(46, Math.round(70 * q));
  for (let e = 0; e < 10; e++) {
    const a = poly[e];
    const b = poly[(e + 1) % 10];
    const ex = b[0] - a[0];
    const ey = b[1] - a[1];
    const el = Math.hypot(ex, ey) || 1;
    const nx = -ey / el;
    const ny = ex / el;
    for (let j = 0; j < perEdge; j++) {
      const t = (j + rng()) / perEdge;
      const off = gauss(rng) * 0.018;
      const x = a[0] + ex * t + nx * off;
      const y = a[1] + ey * t + ny * off;
      const z = gauss(rng) * 0.04;
      const size = 0.038 + rng() * 0.036;
      cloud.add(x, y, z, scaleColor(outlineGold, 0.85 + rng() * 0.3), size * sizeMul, rng, {
        delay: 0.5 + rng() * 0.42,
        scatter: starScatter,
      });
    }
  }

  // Soft particle rays.
  const rayDefs = [
    { a: 0, len: 2.2, w: 0.02, weight: 0.8 },
    { a: Math.PI, len: 2.2, w: 0.02, weight: 0.8 },
    { a: Math.PI / 2, len: 1.35, w: 0.018, weight: 0.5 },
    { a: -Math.PI / 2, len: 1.15, w: 0.018, weight: 0.45 },
    { a: Math.PI / 4, len: 1.15, w: 0.022, weight: 0.32 },
    { a: (3 * Math.PI) / 4, len: 1.15, w: 0.022, weight: 0.32 },
    { a: -Math.PI / 4, len: 1.15, w: 0.022, weight: 0.32 },
    { a: (-3 * Math.PI) / 4, len: 1.15, w: 0.022, weight: 0.32 },
  ];
  const totalWeight = rayDefs.reduce((s, r) => s + r.weight, 0);
  const rayTotal = Math.round(540 * q);
  const rayFar = hdr('#ffbb58', 0.68);
  const rayNear = hdr('#ffe0a0', 0.96);
  for (const def of rayDefs) {
    const n = Math.max(8, Math.round((rayTotal * def.weight) / totalWeight));
    const ca = Math.cos(def.a);
    const sa = Math.sin(def.a);
    for (let j = 0; j < n; j++) {
      const u = Math.pow(rng(), 1.2);
      const r = 1.0 + u * def.len;
      const perp = gauss(rng) * def.w * (0.25 + 0.95 * u);
      const x = ca * r - sa * perp;
      const y = sa * r + ca * perp;
      const z = gauss(rng) * 0.03;
      const col = mixColors(rayNear, rayFar, u);
      const size = 0.026 + rng() * 0.034;
      cloud.add(x, y, z, col, size * sizeMul, rng, {
        delay: 0.55 + rng() * 0.42,
        scatter: starScatter,
      });
    }
  }

  // Orbiting halo of sparkles.
  const haloN = Math.round(600 * q);
  const haloGold = hdr('#ffe0a0', 0.68);
  const haloIce = hdr('#bfefff', 0.58);
  for (let i = 0; i < haloN; i++) {
    const a = rng() * TAU;
    const r = 1.34 + (rng() + rng() - 1.0) * 0.36;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = gauss(rng) * 0.06;
    const sparkle = rng() < 0.08;
    const col = mixColors(haloGold, haloIce, rng());
    const size = sparkle ? 0.085 + rng() * 0.035 : 0.028 + rng() * 0.04;
    cloud.add(x, y, z, scaleColor(col, sparkle ? 1.25 : 0.8 + rng() * 0.35), size * sizeMul, rng, {
      delay: 0.5 + rng() * 0.42,
      scatter: starScatter,
    });
  }

  return cloud;
}

/* ------------------------------------------------------------------ */
/*  Public factory                                                     */
/* ------------------------------------------------------------------ */

export function createTree({ scale = 1, uniforms }) {
  const sizeMul = scale < 0.8 ? 1.08 : 1.0;
  const root = new THREE.Group();
  root.name = 'aurora-tree';
  const mirror = new THREE.Group();
  mirror.name = 'aurora-reflection';

  const counts = {};

  // --- Canopy ------------------------------------------------------
  const foliage = buildFoliage(scale, sizeMul);
  const foliageGeo = foliage.build();
  counts.foliage = foliage.count;
  const foliageMat = createParticleMaterial(uniforms, { travel: 0, twinkleSpeed: 1.0, baseGlow: 0.46 });
  const foliagePoints = new THREE.Points(foliageGeo, foliageMat);
  foliagePoints.frustumCulled = false;
  root.add(foliagePoints);

  const mirrorFoliageMat = createParticleMaterial(uniforms, {
    reflect: true,
    travel: 0,
    twinkleSpeed: 1.0,
    baseGlow: 0.46,
  });
  const mirrorFoliage = new THREE.Points(foliageGeo, mirrorFoliageMat);
  mirrorFoliage.scale.y = -0.65;
  mirrorFoliage.frustumCulled = false;
  mirror.add(mirrorFoliage);

  // --- Garlands ----------------------------------------------------
  const garland = buildGarland(scale, sizeMul);
  const garlandGeo = garland.build();
  counts.garland = garland.count;
  const garlandMat = createParticleMaterial(uniforms, { travel: 1.0, twinkleSpeed: 1.35, baseGlow: 0.56 });
  const garlandPoints = new THREE.Points(garlandGeo, garlandMat);
  garlandPoints.frustumCulled = false;
  root.add(garlandPoints);

  const mirrorGarlandMat = createParticleMaterial(uniforms, {
    reflect: true,
    travel: 1.0,
    twinkleSpeed: 1.35,
    baseGlow: 0.56,
  });
  const mirrorGarland = new THREE.Points(garlandGeo, mirrorGarlandMat);
  mirrorGarland.scale.y = -0.65;
  mirrorGarland.frustumCulled = false;
  mirror.add(mirrorGarland);

  // --- Ornaments ---------------------------------------------------
  const ornaments = buildOrnaments(scale, sizeMul);
  const ornamentGeo = ornaments.build();
  counts.ornaments = ornaments.count;
  const ornamentMat = createParticleMaterial(uniforms, {
    fragment: PARTICLE_FRAG_ORNAMENT,
    travel: 0,
    twinkleSpeed: 0.72,
    baseGlow: 0.68,
  });
  const ornamentPoints = new THREE.Points(ornamentGeo, ornamentMat);
  ornamentPoints.frustumCulled = false;
  root.add(ornamentPoints);

  const mirrorOrnamentMat = createParticleMaterial(uniforms, {
    fragment: PARTICLE_FRAG_ORNAMENT,
    reflect: true,
    travel: 0,
    twinkleSpeed: 0.72,
    baseGlow: 0.68,
  });
  const mirrorOrnaments = new THREE.Points(ornamentGeo, mirrorOrnamentMat);
  mirrorOrnaments.scale.y = -0.65;
  mirrorOrnaments.frustumCulled = false;
  mirror.add(mirrorOrnaments);

  // --- Magic circle ------------------------------------------------
  const magic = buildMagicCircle(scale, sizeMul);
  const magicGeo = magic.build();
  counts.magicCircle = magic.count;
  const magicMat = createParticleMaterial(uniforms, { travel: 0.85, twinkleSpeed: 1.05, baseGlow: 0.56 });
  const magicPoints = new THREE.Points(magicGeo, magicMat);
  magicPoints.frustumCulled = false;
  root.add(magicPoints);

  // --- Orbit ring 1 (ice blue) -------------------------------------
  const orbitCount1 = Math.max(250, Math.round(2600 * scale));
  const orbit1 = buildOrbit({
    seed: 0x0a11ce,
    radius: 5.85,
    thinRatio: 0.68,
    dustSpread: 0.22,
    count: orbitCount1,
    colors: [hdr('#63d8ff', 0.64), hdr('#a9ecff', 0.68), hdr('#3fc4ff', 0.6), hdr('#ffe2a6', 0.68)],
    sparkle: hdr('#fff3d2', 0.92),
    scatter: orbitScatter,
    sizeMul,
  });
  const orbitGeo1 = orbit1.build();
  counts.orbit1 = orbit1.count;
  const orbitMat1 = createParticleMaterial(uniforms, { travel: 0.85, twinkleSpeed: 1.0, baseGlow: 0.52 });
  const orbitPoints1 = new THREE.Points(orbitGeo1, orbitMat1);
  orbitPoints1.frustumCulled = false;
  const orbitTilt1 = new THREE.Group();
  orbitTilt1.position.y = 5.0;
  orbitTilt1.rotation.set(0.3, 0, -0.24);
  orbitTilt1.add(orbitPoints1);
  root.add(orbitTilt1);

  // --- Orbit ring 2 (champagne gold) -------------------------------
  const orbitCount2 = Math.max(140, Math.round(1200 * scale));
  const orbit2 = buildOrbit({
    seed: 0x0b22df,
    radius: 7.65,
    thinRatio: 0.55,
    dustSpread: 0.12,
    count: orbitCount2,
    colors: [hdr('#ffd58a', 0.65), hdr('#fff0cc', 0.68), hdr('#e9b35f', 0.6), hdr('#8fe6ff', 0.62)],
    sparkle: hdr('#fff8e6', 0.92),
    scatter: orbitScatter,
    sizeMul,
  });
  const orbitGeo2 = orbit2.build();
  counts.orbit2 = orbit2.count;
  const orbitMat2 = createParticleMaterial(uniforms, { travel: 0.65, twinkleSpeed: 0.85, baseGlow: 0.52 });
  const orbitPoints2 = new THREE.Points(orbitGeo2, orbitMat2);
  orbitPoints2.frustumCulled = false;
  const orbitTilt2 = new THREE.Group();
  orbitTilt2.position.y = 4.6;
  orbitTilt2.rotation.set(-0.38, 0, 0.31);
  orbitTilt2.add(orbitPoints2);
  root.add(orbitTilt2);

  // --- Star topper -------------------------------------------------
  const star = buildStar(scale, sizeMul);
  const starGeo = star.build();
  counts.star = star.count;
  const starMat = createParticleMaterial(uniforms, { travel: 0, twinkleSpeed: 1.5, baseGlow: 0.82 });
  const starPoints = new THREE.Points(starGeo, starMat);
  starPoints.position.set(0, TREE.starY, 0);
  starPoints.frustumCulled = false;
  root.add(starPoints);

  // Camera-facing diffraction flare for the star.
  const flareMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: uniforms.uTime,
      uBuild: uniforms.uBuild,
      uPulse: uniforms.uPulse,
    },
    vertexShader: FLARE_VERT,
    fragmentShader: FLARE_FRAG,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const flare = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.4), flareMat);
  flare.position.set(0, TREE.starY, 0);
  flare.renderOrder = 10;
  flare.frustumCulled = false;
  root.add(flare);

  const particleCount =
    counts.foliage +
    counts.garland +
    counts.ornaments +
    counts.magicCircle +
    counts.orbit1 +
    counts.orbit2 +
    counts.star;

  function update(time, camera) {
    magicPoints.rotation.y = time * 0.035;
    starPoints.rotation.set(
      Math.sin(time * 0.45) * 0.13,
      Math.sin(time * 0.34) * 0.55,
      Math.sin(time * 0.25) * 0.05,
    );
    orbitPoints1.rotation.y = time * 0.16;
    orbitPoints2.rotation.y = -time * 0.11;

    if (camera) {
      flare.quaternion.copy(camera.quaternion);
      flare.rotateZ(Math.sin(time * 0.4) * 0.05);
    }
  }

  return { root, mirror, counts, particleCount, update };
}
