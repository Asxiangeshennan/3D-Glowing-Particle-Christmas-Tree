import * as THREE from 'three';
import { PARTICLE_VERT, PARTICLE_FRAG_SOFT, PARTICLE_FRAG_ORNAMENT } from './shaders.js';

/**
 * Factory for the shared additive particle material.
 * `uniforms` are the shared time/build/pulse/scale uniforms owned by main.js.
 */
export function createParticleMaterial(uniforms, { fragment = PARTICLE_FRAG_SOFT, ...opts } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: uniforms.uTime,
      uBuild: uniforms.uBuild,
      uPulse: uniforms.uPulse,
      uScale: uniforms.uScale,
      uReflect: { value: opts.reflect ? 1 : 0 },
      uTravel: { value: opts.travel ?? 0 },
      uTwinkleSpeed: { value: opts.twinkleSpeed ?? 1 },
      uBaseGlow: { value: opts.baseGlow ?? 0.48 },
    },
    vertexShader: PARTICLE_VERT,
    fragmentShader: fragment,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
  });
}

export { PARTICLE_FRAG_ORNAMENT };
