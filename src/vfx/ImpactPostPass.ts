// Unified Optical VFX Post-Processing Pass (placed AFTER OutputPass).
// Early-out dormant fast-path: single texture fetch when idle.

import * as THREE from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export const ImpactPostShader = {
    uniforms: {
        tDiffuse: { value: null as THREE.Texture | null },
        uTime: { value: 0 },
        uAspect: { value: 16 / 9 },
        uTargetUV: { value: new THREE.Vector2(0.5, 0.5) },
        uColorWash: { value: 0 },
        uWashColorA: { value: new THREE.Color('#1fd898') },
        uWashColorB: { value: new THREE.Color('#ffe296') },
        uChroma: { value: 0 },
        uFlash: { value: 0 },
        uShockwaveProgress: { value: 0 },
        uShockwaveStrength: { value: 0 },
        uVignette: { value: 0 },
        uDarkVignette: { value: 0 },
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
        uniform float uAspect;
        uniform vec2 uTargetUV;
        uniform float uColorWash;
        uniform vec3 uWashColorA;
        uniform vec3 uWashColorB;
        uniform float uChroma;
        uniform float uFlash;
        uniform float uShockwaveProgress;
        uniform float uShockwaveStrength;
        uniform float uVignette;
        uniform float uDarkVignette;
        varying vec2 vUv;

        void main() {
            float activeSum = uColorWash + uChroma + uFlash + uShockwaveStrength + uVignette + uDarkVignette;
            if (activeSum <= 0.001) {
                gl_FragColor = texture2D(tDiffuse, vUv);
                return;
            }

            vec2 uv = vUv;
            vec2 toTarget = uv - uTargetUV;
            vec2 toAspect = vec2(toTarget.x * uAspect, toTarget.y);
            float r = length(toAspect);
            vec2 radDir = (r > 1e-4) ? (toTarget / max(length(toTarget), 1e-4)) : vec2(0.0);

            float shockCa = 0.0;
            if (uShockwaveStrength > 0.001 && uShockwaveProgress > 0.001 && uShockwaveProgress < 0.999) {
                float waveR = uShockwaveProgress * 1.15;
                float distWave = r - waveR;
                float bandArg = distWave / 0.065;
                float waveBand = exp(-(bandArg * bandArg));
                float fadeWave = (1.0 - uShockwaveProgress) * uShockwaveStrength;
                uv += radDir * sin(distWave * 42.0) * waveBand * 0.022 * fadeWave;
                shockCa = waveBand * fadeWave * 0.014;
            }

            float totalCa = uChroma + shockCa;
            vec3 col;
            if (totalCa > 0.0005) {
                vec2 caOff = radDir * totalCa;
                col.r = texture2D(tDiffuse, clamp(uv + caOff, 0.001, 0.999)).r;
                col.g = texture2D(tDiffuse, clamp(uv, 0.001, 0.999)).g;
                col.b = texture2D(tDiffuse, clamp(uv - caOff, 0.001, 0.999)).b;
            } else {
                col = texture2D(tDiffuse, clamp(uv, 0.001, 0.999)).rgb;
            }

            if (uColorWash > 0.001) {
                vec3 wash = mix(uWashColorA, uWashColorB, smoothstep(0.1, 0.9, vUv.x + vUv.y * 0.35));
                col = mix(col, col * wash * 1.25 + wash * 0.12, clamp(uColorWash, 0.0, 0.75));
            }
            if (uFlash > 0.001) {
                float radialFlash = exp(-r * r * 1.9) * uFlash;
                col += mix(uWashColorB, vec3(1.0), 0.55) * radialFlash * 0.95;
            }
            if (uVignette > 0.001) {
                vec2 c = vUv - vec2(0.5);
                float edge = smoothstep(0.32, 0.72, length(vec2(c.x * uAspect * 0.65, c.y)));
                vec3 rimCol = mix(uWashColorA, uWashColorB, 0.45 + 0.35 * sin(uTime * 1.8));
                col += rimCol * edge * uVignette * 0.24;
            }
            if (uDarkVignette > 0.001) {
                vec2 c = vUv - vec2(0.5);
                float edge = smoothstep(0.28, 0.85, length(vec2(c.x * uAspect * 0.62, c.y)));
                col *= 1.0 - edge * clamp(uDarkVignette, 0.0, 1.0) * 0.72;
            }

            gl_FragColor = vec4(col, 1.0);
        }
    `,
};

export function createImpactPostPass(aspect = 16 / 9): ShaderPass {
    const pass = new ShaderPass(ImpactPostShader);
    pass.uniforms.uAspect.value = aspect;
    return pass;
}

export function resetImpactPostUniforms(pass: ShaderPass): void {
    const u = pass.uniforms;
    u.uColorWash.value = 0;
    u.uChroma.value = 0;
    u.uFlash.value = 0;
    u.uShockwaveProgress.value = 0;
    u.uShockwaveStrength.value = 0;
    u.uVignette.value = 0;
    u.uDarkVignette.value = 0;
}
