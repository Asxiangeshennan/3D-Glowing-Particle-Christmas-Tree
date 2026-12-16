import * as THREE from 'three';
import {
  TAU,
  mulberry32,
  gauss,
  hdr,
  clamp,
} from './utils.js';
import {
  FIREWORK_VERT,
  FIREWORK_FRAG,
  TRAIL_VERT,
  TRAIL_FRAG,
} from './shaders.js';

const PALETTES = {
  gold: [hdr('#ffd27a', 4.45), hdr('#ffb347', 4.2), hdr('#fff0c8', 4.6), hdr('#ff9b3d', 4.05)],
  crimson: [hdr('#ff3d5e', 4.45), hdr('#ff7b7b', 4.2), hdr('#ffd27a', 4.4), hdr('#ff9ab0', 4.0)],
  emerald: [hdr('#4dffb0', 4.1), hdr('#b6ffd9', 4.45), hdr('#4be8ff', 4.2), hdr('#ffd27a', 4.25)],
  ice: [hdr('#63dcff', 4.2), hdr('#c6f4ff', 4.45), hdr('#8aa8ff', 4.0), hdr('#fff0d0', 4.25)],
  rose: [hdr('#ff6aa8', 4.25), hdr('#ffd0e0', 4.45), hdr('#ffb347', 4.2), hdr('#b388ff', 4.0)],
  violet: [hdr('#b388ff', 4.2), hdr('#ff8ae0', 4.1), hdr('#8ab4ff', 4.0), hdr('#fff0c8', 4.3)],
  white: [hdr('#fff4dc', 4.6), hdr('#ffd27a', 4.25), hdr('#c6f4ff', 4.2), hdr('#ffe6c0', 4.1)],
};

export const FIREWORK_NAMES = Object.keys(PALETTES);
export const FIREWORK_TYPES = ['peony', 'peony', 'willow', 'ring', 'crackle'];

const CORE_COLOR = [3.8, 3.1, 2.15];

export class FireworkSystem {
  constructor({ max = 6000, uScale }) {
    this.max = max;
    this.rng = mulberry32(0xf1ae57);
    this.palettes = PALETTES;

    this.pos = new Float32Array(max * 3);
    this.vel = new Float32Array(max * 3);
    this.baseCol = new Float32Array(max * 3);
    this.life = new Float32Array(max);
    this.maxLife = new Float32Array(max);
    this.size = new Float32Array(max);
    this.drag = new Float32Array(max);
    this.gravity = new Float32Array(max);
    this.flickerAmt = new Float32Array(max);
    this.phase = new Float32Array(max);
    this.active = [];
    this.free = [];
    for (let i = max - 1; i >= 0; i--) this.free.push(i);
    this._dirty = false;

    // Spark heads.
    this.pointsGeo = new THREE.BufferGeometry();
    this._posAttr = new THREE.BufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this._colAttr = new THREE.BufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this._sizeAttr = new THREE.BufferAttribute(new Float32Array(max), 1).setUsage(THREE.DynamicDrawUsage);
    this.pointsGeo.setAttribute('position', this._posAttr);
    this.pointsGeo.setAttribute('aColor', this._colAttr);
    this.pointsGeo.setAttribute('aSize', this._sizeAttr);
    this.pointsGeo.setDrawRange(0, 0);

    const pointMat = new THREE.ShaderMaterial({
      uniforms: { uScale },
      vertexShader: FIREWORK_VERT,
      fragmentShader: FIREWORK_FRAG,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(this.pointsGeo, pointMat);
    this.points.frustumCulled = false;

    // Spark tails (line segments).
    this.linesGeo = new THREE.BufferGeometry();
    this._linePosAttr = new THREE.BufferAttribute(new Float32Array(max * 6), 3).setUsage(THREE.DynamicDrawUsage);
    this._lineColAttr = new THREE.BufferAttribute(new Float32Array(max * 6), 3).setUsage(THREE.DynamicDrawUsage);
    this.linesGeo.setAttribute('position', this._linePosAttr);
    this.linesGeo.setAttribute('aColor', this._lineColAttr);
    this.linesGeo.setDrawRange(0, 0);

    const lineMat = new THREE.ShaderMaterial({
      vertexShader: TRAIL_VERT,
      fragmentShader: TRAIL_FRAG,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: THREE.AdditiveBlending,
    });
    this.lines = new THREE.LineSegments(this.linesGeo, lineMat);
    this.lines.frustumCulled = false;
  }

  _alloc(x, y, z, vx, vy, vz, color, size, life, drag, gravity, flickerAmt) {
    if (this.free.length === 0) return false;
    const i = this.free.pop();
    const i3 = i * 3;
    this.pos[i3] = x;
    this.pos[i3 + 1] = y;
    this.pos[i3 + 2] = z;
    this.vel[i3] = vx;
    this.vel[i3 + 1] = vy;
    this.vel[i3 + 2] = vz;
    this.baseCol[i3] = color[0];
    this.baseCol[i3 + 1] = color[1];
    this.baseCol[i3 + 2] = color[2];
    this.size[i] = size;
    this.life[i] = life;
    this.maxLife[i] = life;
    this.drag[i] = drag;
    this.gravity[i] = gravity;
    this.flickerAmt[i] = flickerAmt;
    this.phase[i] = this.rng();
    this.active.push(i);
    return true;
  }

  /**
   * Launch a firework burst.
   * @param {{x:number,y:number,z:number}|THREE.Vector3} origin
   * @param {'peony'|'willow'|'ring'|'crackle'} type
   * @param {string} paletteName
   * @param {{countScale?:number, speed?:number, power?:number}} opts
   */
  spawn(origin, type = 'peony', paletteName = 'gold', opts = {}) {
    const rng = this.rng;
    const pal = PALETTES[paletteName] || PALETTES.gold;
    const cs = opts.countScale ?? 1;
    const ox = origin.x;
    const oy = origin.y;
    const oz = origin.z;
    const power = opts.power ?? 1;

    // A short-lived white-hot flash at the centre.
    this._alloc(ox, oy + 0.02, oz, 0, 0, 0, CORE_COLOR, 1.1 * power, 0.34, 0.01, 0, 0);

    if (type === 'ring') {
      const count = Math.max(40, Math.round(160 * cs));
      const rot = rng() * TAU;
      const tilt = 0.45 + rng() * 0.85;
      const nx = Math.sin(tilt) * Math.cos(rot);
      const ny = Math.cos(tilt);
      const nz = Math.sin(tilt) * Math.sin(rot);
      // Build an orthonormal basis around the ring normal.
      let hx = 0;
      let hy = 1;
      let hz = 0;
      if (Math.abs(ny) > 0.9) {
        hx = 1;
        hy = 0;
      }
      let ux = hy * nz - hz * ny;
      let uy = hz * nx - hx * nz;
      let uz = hx * ny - hy * nx;
      const ul = Math.hypot(ux, uy, uz) || 1;
      ux /= ul;
      uy /= ul;
      uz /= ul;
      const vx = ny * uz - nz * uy;
      const vy = nz * ux - nx * uz;
      const vz = nx * uy - ny * ux;
      const baseSpeed = (opts.speed ?? 8.8) * power;

      for (let i = 0; i < count; i++) {
        const a = (i / count) * TAU + (rng() - 0.5) * 0.03;
        const jitter = gauss(rng) * 0.03;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const dx = ca * ux + sa * vx + jitter * nx;
        const dy = ca * uy + sa * vy + jitter * ny;
        const dz = ca * uz + sa * vz + jitter * nz;
        const sp = baseSpeed * (0.95 + rng() * 0.1);
        const col = i % 3 === 0 ? pal[1] : i % 5 === 0 ? pal[2] : pal[0];
        this._alloc(
          ox, oy, oz,
          dx * sp, dy * sp + 0.35, dz * sp,
          col,
          0.09 + rng() * 0.065,
          2.3 + rng() * 0.75,
          0.98,
          0.6,
          0.22,
        );
      }
      return;
    }

    if (type === 'willow') {
      const count = Math.max(40, Math.round(185 * cs));
      const baseSpeed = (opts.speed ?? 6.2) * power;
      for (let i = 0; i < count; i++) {
        const u = rng() * 2 - 1;
        const a = rng() * TAU;
        const s = Math.sqrt(Math.max(0, 1 - u * u));
        const f = 0.6 + 0.4 * Math.sqrt(rng());
        const sp = baseSpeed * f * (0.88 + rng() * 0.24);
        const col = rng() < 0.55 ? pal[0] : rng() < 0.75 ? pal[1] : pal[2];
        this._alloc(
          ox, oy, oz,
          s * Math.cos(a) * sp,
          u * sp + 1.8,
          s * Math.sin(a) * sp,
          col,
          0.075 + rng() * 0.065,
          2.9 + rng() * 1.05,
          0.968,
          2.0,
          0.18,
        );
      }
      return;
    }

    if (type === 'crackle') {
      const count = Math.max(60, Math.round(280 * cs));
      const baseSpeed = (opts.speed ?? 6.8) * power;
      for (let i = 0; i < count; i++) {
        const u = rng() * 2 - 1;
        const a = rng() * TAU;
        const s = Math.sqrt(Math.max(0, 1 - u * u));
        const f = 0.22 + Math.pow(rng(), 0.6) * 0.78;
        const sp = baseSpeed * f;
        const col = rng() < 0.5 ? pal[2] : rng() < 0.75 ? pal[0] : pal[1];
        this._alloc(
          ox, oy, oz,
          s * Math.cos(a) * sp,
          u * sp + 0.25,
          s * Math.sin(a) * sp,
          col,
          0.074 + rng() * 0.066,
          1.7 + rng() * 0.9,
          0.977,
          1.0,
          0.72,
        );
      }
      return;
    }

    // Peony — the classic layered sphere burst.
    const count = Math.max(60, Math.round((opts.count ?? 235) * cs));
    const baseSpeed = (opts.speed ?? 10.6) * power;
    for (let i = 0; i < count; i++) {
      const u = rng() * 2 - 1;
      const a = rng() * TAU;
      const s = Math.sqrt(Math.max(0, 1 - u * u));
      let f = 0.68 + 0.32 * Math.sqrt(rng());
      if (rng() < 0.14) f = 0.24 + 0.4 * rng();
      const sp = baseSpeed * f * (0.93 + rng() * 0.14);
      const col = f > 0.62 && rng() < 0.72 ? pal[0] : rng() < 0.6 ? pal[2] : rng() < 0.8 ? pal[1] : pal[3];
      this._alloc(
        ox, oy, oz,
        s * Math.cos(a) * sp,
        u * sp + 0.3,
        s * Math.sin(a) * sp,
        col,
        0.085 + rng() * 0.075,
        2.25 + rng() * 0.95,
        0.98,
        1.35,
        0.22,
      );
    }
  }

  /** Pick a random type / palette for ambient fireworks. */
  spawnAmbient(origin, opts = {}) {
    const rng = this.rng;
    const types = ['peony', 'peony', 'willow', 'ring', 'crackle'];
    const type = types[Math.floor(rng() * types.length)];
    const names = FIREWORK_NAMES;
    let palette = names[Math.floor(rng() * names.length)];
    if (type === 'willow' && rng() < 0.75) palette = rng() < 0.5 ? 'gold' : 'crimson';
    if (type === 'ring') palette = rng() < 0.5 ? 'ice' : rng() < 0.5 ? 'emerald' : 'rose';
    if (type === 'peony') palette = ['gold', 'crimson', 'emerald', 'ice', 'rose', 'violet', 'white'][Math.floor(rng() * 7)];
    return this.spawn(origin, type, palette, opts);
  }

  update(dt, time) {
    const active = this.active;
    if (active.length === 0) {
      if (this._dirty) {
        this.pointsGeo.setDrawRange(0, 0);
        this.linesGeo.setDrawRange(0, 0);
        this._dirty = false;
      }
      return;
    }

    const pos = this.pos;
    const vel = this.vel;
    const life = this.life;
    const drag = this.drag;
    const gravity = this.gravity;

    for (let k = active.length - 1; k >= 0; k--) {
      const i = active[k];
      life[i] -= dt;
      if (life[i] <= 0) {
        this.free.push(i);
        active[k] = active[active.length - 1];
        active.pop();
        continue;
      }
      const i3 = i * 3;
      const d = Math.pow(drag[i], dt * 60);
      vel[i3] *= d;
      vel[i3 + 1] = vel[i3 + 1] * d - gravity[i] * dt;
      vel[i3 + 2] *= d;
      pos[i3] += vel[i3] * dt;
      pos[i3 + 1] += vel[i3 + 1] * dt;
      pos[i3 + 2] += vel[i3 + 2] * dt;
    }

    const n = active.length;
    if (n === 0) {
      this._dirty = true;
      return;
    }

    const pArr = this._posAttr.array;
    const cArr = this._colAttr.array;
    const sArr = this._sizeAttr.array;
    const tPos = this._linePosAttr.array;
    const tCol = this._lineColAttr.array;

    for (let k = 0; k < n; k++) {
      const i = active[k];
      const i3 = i * 3;
      const t = clamp(life[i] / this.maxLife[i], 0, 1);
      const fade = Math.pow(t, 0.92);
      const hot = 1.0 + 1.35 * Math.exp(-(1.0 - t) * 13.0);
      const fl = 1.0 - this.flickerAmt[i] * 0.5 * (1.0 - Math.sin(time * (26 + this.phase[i] * 22) + this.phase[i] * TAU * 9));
      const boost = fade * hot * fl;

      const px = pos[i3];
      const py = pos[i3 + 1];
      const pz = pos[i3 + 2];
      const vx = vel[i3];
      const vy = vel[i3 + 1];
      const vz = vel[i3 + 2];
      const r = this.baseCol[i3];
      const g = this.baseCol[i3 + 1];
      const b = this.baseCol[i3 + 2];

      const k3 = k * 3;
      pArr[k3] = px;
      pArr[k3 + 1] = py;
      pArr[k3 + 2] = pz;
      cArr[k3] = r * boost;
      cArr[k3 + 1] = g * boost;
      cArr[k3 + 2] = b * boost;
      sArr[k] = this.size[i];

      // Trail: a short streak behind the spark, fading toward its tail.
      const k6 = k * 6;
      const tf = 0.072;
      tPos[k6] = px;
      tPos[k6 + 1] = py;
      tPos[k6 + 2] = pz;
      tPos[k6 + 3] = px - vx * tf;
      tPos[k6 + 4] = py - vy * tf;
      tPos[k6 + 5] = pz - vz * tf;

      const head = fade * hot * fl * 0.52;
      const tail = fade * 0.035;
      tCol[k6] = r * head;
      tCol[k6 + 1] = g * head;
      tCol[k6 + 2] = b * head;
      tCol[k6 + 3] = r * tail;
      tCol[k6 + 4] = g * tail;
      tCol[k6 + 5] = b * tail;
    }

    this.pointsGeo.setDrawRange(0, n);
    this.linesGeo.setDrawRange(0, n * 2);
    this._posAttr.needsUpdate = true;
    this._colAttr.needsUpdate = true;
    this._sizeAttr.needsUpdate = true;
    this._linePosAttr.needsUpdate = true;
    this._lineColAttr.needsUpdate = true;
    this._dirty = true;
  }
}
