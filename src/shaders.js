/**
 * GLSL shader sources for Aurora Noël.
 * All particle systems are additive and operate in linear HDR space;
 * the OutputPass at the end of the post chain handles ACES tone mapping.
 */

/* ------------------------------------------------------------------ */
/*  Shared particle vertex shader (tree, garlands, star, rings, etc.)  */
/* ------------------------------------------------------------------ */

export const PARTICLE_VERT = /* glsl */ `
uniform float uTime;
uniform float uBuild;
uniform float uPulse;
uniform float uScale;
uniform float uReflect;
uniform float uTravel;
uniform float uTwinkleSpeed;
uniform float uBaseGlow;

attribute vec3 aColor;
attribute float aSize;
attribute vec4 aSeed;
attribute vec3 aScatter;

varying vec3 vColor;
varying float vSeed;

void main() {
  vec3 p = position;
  float h01 = clamp(p.y / 9.0, 0.0, 1.0);

  // Slow breathing of the whole canopy around the trunk axis.
  float breath = sin(uTime * 0.62 + h01 * 4.5 + aSeed.x * 6.2831) * 0.028;
  p.xz *= 1.0 + breath * (1.0 - 0.45 * h01);

  // The tip sways a little more than the base, like a fir in night wind.
  float wind = h01 * h01;
  p.x += sin(uTime * 0.66 + p.y * 0.42) * 0.055 * wind;
  p.z += cos(uTime * 0.53 + p.y * 0.36) * 0.045 * wind;

  // Energy pulse gently expands the canopy.
  p.xz *= 1.0 + uPulse * 0.08 * smoothstep(0.0, 3.5, position.y);

  // Mirror-world ripple for the reflected copies below the ice.
  if (uReflect > 0.5) {
    float depth = clamp(-position.y / 9.0, 0.0, 1.0) + 0.3;
    p.x += sin(uTime * 1.45 + position.z * 1.9 + position.y * 2.1) * 0.15 * depth;
    p.z += cos(uTime * 1.15 + position.x * 1.6 + position.y * 1.7) * 0.10 * depth;
  }

  // Galaxy -> tree assembly. Each particle has its own launch delay and duration.
  float delay = aSeed.z * 0.42;
  float b = smoothstep(delay, delay + 0.58, uBuild);
  b = b * b * (3.0 - 2.0 * b);
  float orbAng = (1.0 - b) * (1.2 + aSeed.w * 3.2);
  float oc = cos(orbAng);
  float os = sin(orbAng);
  vec3 sc = aScatter;
  sc.xz = mat2(oc, -os, os, oc) * sc.xz;
  p = mix(sc, p, b);

  // Twinkle.
  float tw = 0.5 + 0.5 * sin(uTime * (0.8 + aSeed.y * 2.2) * uTwinkleSpeed + aSeed.x * 6.2831);
  float glow = uBaseGlow + (1.0 - uBaseGlow) * tw;

  // A travelling ribbon of light (gold garlands, orbit rings, magic circle).
  if (uTravel > 0.001) {
    float ang = atan(p.z, p.x);
    float wave = 0.5 + 0.5 * sin(uTime * 2.0 - position.y * 2.6 + ang * 2.0 + aSeed.w);
    glow += uTravel * pow(wave, 5.0) * 1.5;
  }

  // Interactive pulse shimmer.
  float sh = 0.5 + 0.5 * sin(uTime * 8.0 + aSeed.x * 31.0 + position.y * 2.0);
  glow += uPulse * (0.55 + 1.35 * sh);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float size = aSize * uScale / max(-mv.z, 0.1);
  size *= (0.78 + 0.34 * tw) * (1.0 + uPulse * 0.28);
  gl_PointSize = clamp(size, 1.0, 240.0);

  vec3 col = aColor * glow;
  col *= 1.0 + uPulse * 0.9;
  col *= 0.3 + 0.7 * b;

  if (uReflect > 0.5) {
    float fade = mix(1.0, 0.26, clamp(-position.y / 9.0, 0.0, 1.0));
    col *= 0.52 * fade;
  }

  vColor = col;
  vSeed = aSeed.w;
  gl_Position = projectionMatrix * mv;
}
`;

export const PARTICLE_FRAG_SOFT = /* glsl */ `
varying vec3 vColor;
varying float vSeed;

void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv) * 2.0;
  if (d > 1.0) discard;

  float core = exp(-d * d * 6.5);
  float halo = pow(max(0.0, 1.0 - d), 2.8) * 0.46;

  // A small fraction of particles carry a tiny four-point glint.
  float sel = step(0.88, fract(vSeed * 13.73));
  vec2 q = abs(uv);
  float glint = (exp(-q.x * 92.0) * exp(-q.y * 10.0) + exp(-q.y * 92.0) * exp(-q.x * 10.0)) * 0.5 * sel;

  vec3 col = vColor * (core + halo + glint);
  gl_FragColor = vec4(col, 1.0);
}
`;

export const PARTICLE_FRAG_ORNAMENT = /* glsl */ `
varying vec3 vColor;
varying float vSeed;

void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv) * 2.0;
  if (d > 1.0) discard;

  float core = smoothstep(0.42, 0.04, d);
  float halo = exp(-d * d * 2.4) * 0.38;
  float rim = smoothstep(0.50, 0.42, d) * smoothstep(0.24, 0.36, d) * 0.20;

  vec2 q = abs(uv);
  float cross = exp(-q.x * 58.0) * exp(-q.y * 5.0) + exp(-q.y * 58.0) * exp(-q.x * 5.0);
  float fadeEdge = pow(max(0.0, 1.0 - d), 1.6);

  vec3 c = vColor * (core * 1.15 + halo * 0.6 + rim);
  c += mix(vColor, vec3(1.0, 0.94, 0.84), 0.5) * cross * 0.5 * fadeEdge;
  gl_FragColor = vec4(c, 1.0);
}
`;

/* ------------------------------------------------------------------ */
/*  Night sky dome with nebula + aurora curtains                       */
/* ------------------------------------------------------------------ */

export const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const SKY_FRAG = /* glsl */ `
uniform float uTime;
varying vec3 vDir;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 4; i++) {
    v += a * vnoise(p);
    p = m * p + vec2(11.7, 3.1);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec3 d = normalize(vDir);
  float h = d.y;

  // Seam-free sky coordinates: stereographic-style projection from the bottom pole.
  vec2 q = d.xz / (d.y + 1.25);
  vec2 w = q * 1.55;
  float t = uTime;

  vec3 col = mix(vec3(0.0038, 0.0085, 0.0185), vec3(0.0022, 0.0055, 0.0145), smoothstep(-0.15, 0.65, h));
  col = mix(col, vec3(0.0012, 0.0028, 0.0085), smoothstep(0.25, 0.95, h));

  float cloud = fbm(w * 1.2 + vec2(t * 0.01, 0.0));
  col *= 0.78 + 0.44 * cloud;

  // Low horizon haze.
  float haze = exp(-abs(h - 0.005) * 16.0);
  col += vec3(0.006, 0.028, 0.042) * haze * (0.45 + 0.55 * fbm(w * 2.2 + 5.0));

  // Deep nebula clouds, kept quiet so the tree stays the hero.
  float n1 = fbm(w * 1.1 + vec2(2.3, 1.7) + vec2(fbm(w * 0.7) * 0.55));
  float n2 = fbm(w * 1.7 + vec2(-1.4, 2.2) + vec2(t * 0.008, 0.0));
  float above = smoothstep(-0.05, 0.2, h);
  col += vec3(0.008, 0.040, 0.060) * smoothstep(0.52, 0.95, n1) * above;
  col += vec3(0.034, 0.012, 0.060) * smoothstep(0.58, 0.96, n2) * smoothstep(0.03, 0.3, h) * 0.8;
  col += vec3(0.030, 0.016, 0.004) * smoothstep(0.68, 0.96, fbm(w * 1.4 + 8.0)) * above * 0.6;

  // Aurora curtain A — emerald -> teal -> violet, rippling right of centre.
  float cx1 = 0.12;
  float qx1 = q.x + 0.025 * sin(q.y * 1.5 + 0.7);
  float b1 = 0.102 + 0.026 * sin(qx1 * 15.0 + 0.4) + 0.013 * sin(qx1 * 30.0 - 1.2)
           + 0.020 * (fbm(vec2(qx1 * 5.0 + 5.0, t * 0.03 + 1.2)) - 0.5);
  float width1 = 0.17 + 0.035 * sin(t * 0.07 + q.x * 6.0);
  float env1 = exp(-pow((qx1 - cx1) / width1, 2.0));
  float dy1 = h - (b1 + 0.25 * (qx1 - cx1) * (qx1 - cx1) * sin(t * 0.09 + 0.5));
  float edge1 = smoothstep(-0.016, 0.02, dy1);
  float tail1 = exp(-max(dy1, 0.0) * 8.6);
  float rc1 = qx1 * 44.0 + 2.4 * fbm(vec2(qx1 * 8.0 + 2.0, 7.3)) + t * 0.045;
  float rays1 = 0.04 + 0.96 * pow(vnoise(vec2(rc1, 1.3 + dy1 * 0.9)), 2.0);
  float folds1 = 0.30 + 0.70 * smoothstep(0.22, 0.72, vnoise(vec2(qx1 * 11.0 + 4.0 + t * 0.02, 2.0)));
  float a1 = env1 * edge1 * tail1 * rays1 * folds1 * (0.82 + 0.18 * sin(t * 0.28 + qx1 * 20.0));
  vec3 aur1 = mix(vec3(0.02, 0.90, 0.46), vec3(0.02, 0.52, 0.74), smoothstep(0.0, 0.06, dy1));
  aur1 = mix(aur1, vec3(0.08, 0.25, 0.90), smoothstep(0.045, 0.11, dy1));
  aur1 = mix(aur1, vec3(0.45, 0.16, 0.88), smoothstep(0.085, 0.17, dy1) * 0.9);
  col += aur1 * a1 * 0.88;

  // Aurora curtain B — a cooler teal-blue ribbon drifting low on the left.
  float cx2 = -0.24;
  float width2 = 0.15 + 0.03 * sin(t * 0.06 + 2.0);
  float env2 = exp(-pow((q.x - cx2) / width2, 2.0));
  float b2 = 0.072 + 0.024 * sin(q.x * 18.0 - 0.8) + 0.012 * sin(q.x * 34.0 + 1.7)
           + 0.016 * (fbm(vec2(q.x * 5.5 - 2.0, t * 0.028 + 4.0)) - 0.5);
  float dy2 = h - b2;
  float edge2 = smoothstep(-0.014, 0.018, dy2);
  float tail2 = exp(-max(dy2, 0.0) * 11.5);
  float rc2 = q.x * 46.0 + 2.2 * fbm(vec2(q.x * 8.0 + 8.0, 2.1)) - t * 0.04;
  float rays2 = 0.04 + 0.96 * pow(vnoise(vec2(rc2, 4.3 + dy2 * 0.9)), 2.0);
  float folds2 = 0.28 + 0.72 * smoothstep(0.24, 0.72, vnoise(vec2(q.x * 12.0 - 3.0, 5.0 + t * 0.015)));
  float a2 = env2 * edge2 * tail2 * rays2 * folds2;
  vec3 aur2 = mix(vec3(0.02, 0.66, 0.62), vec3(0.03, 0.38, 0.88), smoothstep(0.015, 0.075, dy2));
  aur2 = mix(aur2, vec3(0.30, 0.20, 0.88), smoothstep(0.06, 0.14, dy2) * 0.8);
  col += aur2 * a2 * 0.72;

  // A faint high wisp above the main curtain.
  float b3 = 0.178 + 0.014 * sin(qx1 * 21.0 + 1.0);
  float dy3 = h - b3;
  float a3 = env1 * smoothstep(-0.012, 0.018, dy3) * exp(-max(dy3, 0.0) * 26.0)
           * (0.2 + 0.8 * pow(vnoise(vec2(qx1 * 34.0 + t * 0.03, 6.0)), 1.8));
  col += vec3(0.10, 0.42, 0.72) * a3 * 0.28;

  // Keep the mirror lake below the horizon dark.
  col *= 1.0 - 0.8 * (1.0 - smoothstep(-0.3, 0.0, h));

  gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
}
`;

/* ------------------------------------------------------------------ */
/*  Distant starfield                                                  */
/* ------------------------------------------------------------------ */

export const STARFIELD_VERT = /* glsl */ `
uniform float uTime;
uniform float uScale;

attribute float aSize;
attribute vec3 aColor;
attribute vec4 aSeed;

varying vec3 vColor;
varying float vSeed;

void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = clamp(aSize * uScale / max(-mv.z, 1.0), 1.0, 64.0);
  float tw = 0.5 + 0.5 * sin(uTime * (0.45 + aSeed.x * 1.7) + aSeed.y * 25.0);
  vColor = aColor * (0.5 + 0.75 * tw);
  vSeed = aSeed.z;
  gl_Position = projectionMatrix * mv;
}
`;

export const STARFIELD_FRAG = /* glsl */ `
varying vec3 vColor;
varying float vSeed;

void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv) * 2.0;
  if (d > 1.0) discard;
  float core = exp(-d * d * 7.5);
  float halo = pow(max(0.0, 1.0 - d), 3.0) * 0.35;
  float sel = step(0.80, fract(vSeed * 9.17));
  vec2 q = abs(uv);
  float cross = (exp(-q.x * 70.0) * exp(-q.y * 8.0) + exp(-q.y * 70.0) * exp(-q.x * 8.0)) * 0.4 * sel;
  gl_FragColor = vec4(vColor * (core + halo + cross), 1.0);
}
`;

/* ------------------------------------------------------------------ */
/*  Snowfall                                                           */
/* ------------------------------------------------------------------ */

export const SNOW_VERT = /* glsl */ `
uniform float uTime;
uniform float uScale;

attribute float aSize;
attribute vec4 aSeed;

varying float vAlpha;

void main() {
  vec3 p = position;
  float speed = 0.55 + aSeed.y * 1.25;
  float fall = mod(p.y - uTime * speed, 17.0);
  p.y = fall - 1.0;

  float sway = 0.35 + aSeed.w * 0.95;
  p.x += sin(uTime * (0.32 + aSeed.w * 0.42) + aSeed.x * 12.0) * sway
       + sin(uTime * 0.13 + p.y * 0.22) * 0.8;
  p.z += cos(uTime * (0.28 + aSeed.w * 0.36) + aSeed.x * 9.0) * (0.25 + aSeed.w * 0.7);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = clamp(aSize * uScale / max(-mv.z, 0.45), 1.0, 96.0);

  float tw = 0.62 + 0.38 * sin(uTime * (0.9 + aSeed.y * 2.0) + aSeed.x * 20.0);
  float fadeLow = smoothstep(0.0, 1.2, fall);
  float fadeHigh = 1.0 - smoothstep(15.2, 17.0, fall);
  float nearFade = smoothstep(1.2, 3.2, -mv.z);
  vAlpha = fadeLow * fadeHigh * nearFade * tw;

  gl_Position = projectionMatrix * mv;
}
`;

export const SNOW_FRAG = /* glsl */ `
varying float vAlpha;

void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv) * 2.0;
  if (d > 1.0) discard;
  float a = pow(max(0.0, 1.0 - d), 1.8) * (0.55 + 0.45 * exp(-d * d * 5.0));
  gl_FragColor = vec4(vec3(0.72, 0.86, 1.0) * a * vAlpha * 0.55, 1.0);
}
`;

/* ------------------------------------------------------------------ */
/*  Ground glow + ripples                                              */
/* ------------------------------------------------------------------ */

export const GROUND_VERT = /* glsl */ `
varying vec2 vXZ;
void main() {
  vXZ = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const GROUND_FRAG = /* glsl */ `
uniform float uTime;
uniform float uPulse;
varying vec2 vXZ;

void main() {
  float r = length(vXZ);
  float fall = exp(-r * 0.42);

  vec3 inner = vec3(0.018, 0.20, 0.15);
  vec3 outer = vec3(0.018, 0.07, 0.15);
  vec3 col = mix(inner, outer, smoothstep(0.5, 7.0, r)) * fall * 0.78;

  // Slow concentric ripples across the frozen lake.
  float ripple = sin(r * 4.2 - uTime * 1.25 + sin(vXZ.x * 0.5) * 0.6);
  ripple = pow(0.5 + 0.5 * ripple, 10.0) * exp(-r * 0.45) * 0.15;
  col += vec3(0.22, 0.82, 0.78) * ripple;

  // Warm reflected glow from the golden star.
  col += vec3(0.45, 0.28, 0.10) * exp(-r * 1.25) * 0.22;

  col *= 1.0 + uPulse * 1.4;
  float edge = 1.0 - smoothstep(9.5, 16.0, r);
  gl_FragColor = vec4(col * edge, 1.0);
}
`;

/* ------------------------------------------------------------------ */
/*  Star topper diffraction flare (camera-facing quad)                  */
/* ------------------------------------------------------------------ */

export const FLARE_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const FLARE_FRAG = /* glsl */ `
uniform float uTime;
uniform float uBuild;
uniform float uPulse;

varying vec2 vUv;

void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);

  float core = exp(-r * r * 56.0) * 0.72;
  float halo = exp(-r * 4.2) * 0.11 / (1.0 + r * 3.0);

  float rayH = exp(-abs(p.y) * 80.0) * exp(-abs(p.x) * 2.9) * 0.76;
  float rayV = exp(-abs(p.x) * 80.0) * exp(-abs(p.y) * 3.0) * 0.58;

  vec2 q = vec2(p.x + p.y, p.x - p.y) * 0.7071;
  float rayD = exp(-abs(q.y) * 98.0) * exp(-abs(q.x) * 5.2) * 0.18;
  vec2 q2 = vec2(p.x - p.y, p.x + p.y) * 0.7071;
  rayD += exp(-abs(q2.y) * 98.0) * exp(-abs(q2.x) * 5.2) * 0.18;

  float edge = 1.0 - smoothstep(0.68, 1.0, r);
  float pulse = 0.9 + 0.1 * sin(uTime * 2.0);
  float power = smoothstep(0.32, 0.94, uBuild) * (1.0 + uPulse * 1.0);

  vec3 gold = mix(vec3(1.0, 0.66, 0.3), vec3(1.0, 0.9, 0.7), 0.45);
  vec3 col = gold * (core + halo + rayH + rayV + rayD) * edge * pulse * power * 1.12;

  gl_FragColor = vec4(col, 1.0);
}
`;

/* ------------------------------------------------------------------ */
/*  Fireflies drifting around the tree                                 */
/* ------------------------------------------------------------------ */

export const FIREFLY_VERT = /* glsl */ `
uniform float uTime;
uniform float uBuild;
uniform float uScale;

attribute vec3 aColor;
attribute float aSize;
attribute vec4 aSeed;

varying vec3 vColor;
varying float vSeed;

void main() {
  vec3 p = position;
  float t = uTime * (0.25 + aSeed.w * 0.35) + aSeed.x * 6.2831;

  p.x += sin(t) * (0.5 + aSeed.y * 0.8) + sin(t * 2.3 + aSeed.y * 5.0) * 0.25;
  p.z += cos(t * 0.8) * (0.5 + aSeed.y * 0.9);
  p.y += sin(t * 1.3 + aSeed.y * 3.0) * 0.7 + 0.25 * sin(uTime * 0.5 + aSeed.x * 10.0);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float tw = 0.5 + 0.5 * sin(uTime * (1.2 + aSeed.w * 2.0) + aSeed.x * 30.0);
  float glow = 0.22 + 0.78 * pow(tw, 2.2);
  float appear = smoothstep(0.35, 0.95, uBuild);

  gl_PointSize = clamp(aSize * uScale / max(-mv.z, 0.5) * (0.7 + 0.5 * tw), 1.0, 80.0);
  vColor = aColor * glow * appear;
  vSeed = aSeed.w;
  gl_Position = projectionMatrix * mv;
}
`;

/* ------------------------------------------------------------------ */
/*  Fireworks spark + trail                                            */
/* ------------------------------------------------------------------ */

export const FIREWORK_VERT = /* glsl */ `
uniform float uScale;

attribute vec3 aColor;
attribute float aSize;

varying vec3 vColor;

void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = clamp(aSize * uScale / max(-mv.z, 0.5), 1.0, 128.0);
  vColor = aColor;
  gl_Position = projectionMatrix * mv;
}
`;

export const FIREWORK_FRAG = /* glsl */ `
varying vec3 vColor;

void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv) * 2.0;
  if (d > 1.0) discard;

  float core = exp(-d * d * 9.0);
  float halo = pow(max(0.0, 1.0 - d), 3.0) * 0.45;
  vec2 q = abs(uv);
  float glint = (exp(-q.x * 70.0) * exp(-q.y * 10.0) + exp(-q.y * 70.0) * exp(-q.x * 10.0)) * 0.35;

  gl_FragColor = vec4(vColor * (core + halo + glint), 1.0);
}
`;

export const TRAIL_VERT = /* glsl */ `
attribute vec3 aColor;
varying vec3 vColor;
void main() {
  vColor = aColor;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const TRAIL_FRAG = /* glsl */ `
varying vec3 vColor;
void main() {
  gl_FragColor = vec4(vColor, 1.0);
}
`;

/* ------------------------------------------------------------------ */
/*  Final grade pass (before OutputPass): chromatic aberration,        */
/*  vignette and a whisper of film grain.                              */
/* ------------------------------------------------------------------ */

export const GRADE_SHADER = {
  name: 'AuroraGradeShader',
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uCA: { value: 0.0024 },
    uVignette: { value: 0.42 },
    uGrain: { value: 0.02 },
    uPulse: { value: 0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uCA;
    uniform float uVignette;
    uniform float uGrain;
    uniform float uPulse;
    varying vec2 vUv;

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec2 uv = vUv;
      vec2 c = uv - 0.5;
      float r2 = dot(c, c);

      // Lens chromatic aberration, strongest in the corners and on pulses.
      float ca = uCA * (1.0 + uPulse * 0.8);
      vec2 dir = c * r2 * ca * 2.0;
      vec3 col;
      col.r = texture2D(tDiffuse, uv - dir).r;
      col.g = texture2D(tDiffuse, uv).g;
      col.b = texture2D(tDiffuse, uv + dir).b;

      // Vignette.
      float vig = smoothstep(1.05, 0.28, sqrt(r2) * 1.32);
      col *= mix(1.0 - uVignette, 1.0, vig);

      // Fine animated grain.
      float n = hash12(gl_FragCoord.xy + fract(uTime) * 73.0) - 0.5;
      col += n * uGrain * (0.35 + 0.65 * (1.0 - clamp(dot(col, vec3(0.333)), 0.0, 1.0)));

      gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
    }
  `,
};
