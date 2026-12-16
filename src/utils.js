import * as THREE from 'three';

export const TAU = Math.PI * 2;

/** Deterministic PRNG so the composition looks the same on every visit. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function gauss(rng) {
  let u = 0;
  let v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(TAU * v);
}

export function clamp(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

export function smoothstep(a, b, x) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

export function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

/** sRGB hex -> linear HDR triple. */
export function hdr(hex, intensity = 1) {
  const c = new THREE.Color(hex);
  return [c.r * intensity, c.g * intensity, c.b * intensity];
}

export function mixColors(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

export function scaleColor(c, k) {
  return [c[0] * k, c[1] * k, c[2] * k];
}

/** Piecewise-linear gradient. stops = [[t, [r,g,b]], ...] sorted by t. */
export function sampleGradient(stops, t) {
  const x = clamp(t, 0, 1);
  if (x <= stops[0][0]) return stops[0][1].slice();
  for (let i = 1; i < stops.length; i++) {
    if (x <= stops[i][0]) {
      const [t0, c0] = stops[i - 1];
      const [t1, c1] = stops[i];
      return mixColors(c0, c1, (x - t0) / Math.max(1e-6, t1 - t0));
    }
  }
  return stops[stops.length - 1][1].slice();
}

export function pickWeighted(rng, items) {
  // items: [[value, weight], ...]
  let total = 0;
  for (const it of items) total += it[1];
  let r = rng() * total;
  for (const it of items) {
    r -= it[1];
    if (r <= 0) return it[0];
  }
  return items[items.length - 1][0];
}

/**
 * Builder for geometry consumed by the shared particle shader.
 * Every particle receives a scatter (galaxy) origin used by the build animation.
 */
export class CloudBuilder {
  constructor() {
    this.positions = [];
    this.colors = [];
    this.sizes = [];
    this.seeds = [];
    this.scatters = [];
    this.count = 0;
  }

  add(x, y, z, color, size, rng, opts = {}) {
    this.positions.push(x, y, z);
    this.colors.push(color[0], color[1], color[2]);
    this.sizes.push(size);
    const delay = opts.delay !== undefined ? opts.delay : rng();
    this.seeds.push(rng(), rng(), delay, rng());

    if (opts.scatter) {
      const s = opts.scatter(rng);
      this.scatters.push(s[0], s[1], s[2]);
    } else {
      const sr = 7.5 + Math.pow(rng(), 0.72) * 14.5;
      const sa = rng() * TAU;
      this.scatters.push(Math.cos(sa) * sr, 1.5 + rng() * 10.5, Math.sin(sa) * sr);
    }
    this.count++;
  }

  build() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('aColor', new THREE.Float32BufferAttribute(this.colors, 3));
    geometry.setAttribute('aSize', new THREE.Float32BufferAttribute(this.sizes, 1));
    geometry.setAttribute('aSeed', new THREE.Float32BufferAttribute(this.seeds, 4));
    geometry.setAttribute('aScatter', new THREE.Float32BufferAttribute(this.scatters, 3));
    return geometry;
  }
}
