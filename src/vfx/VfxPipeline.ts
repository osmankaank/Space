// HDR Selective Bloom + Optical Impact VFX Pipeline (Three.js modern WebGL2).
// Preserves ÇÖKÜŞ's multi-layer sky-parallax clearDepth() composition inside a
// HalfFloatType MSAA EffectComposer so stars, lasers, Öz plasma, and rings bloom
// crisply without clipping or washing out lit surfaces.

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import type { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { createImpactPostPass, resetImpactPostUniforms } from './ImpactPostPass';

class MultiLayerRenderPass extends Pass {
    drawFn: ((r: THREE.WebGLRenderer) => void) | null = null;
    constructor() {
        super();
        this.needsSwap = false;
    }
    override render(
        renderer: THREE.WebGLRenderer,
        _writeBuffer: THREE.WebGLRenderTarget,
        readBuffer: THREE.WebGLRenderTarget,
    ): void {
        if (!this.drawFn) return;
        const prevAuto = renderer.autoClear;
        renderer.setRenderTarget(this.renderToScreen ? null : readBuffer);
        this.drawFn(renderer);
        renderer.autoClear = prevAuto;
    }
}

// Keep FullScreenQuad imported-clean check suppressed if unused
void FullScreenQuad;

export class VfxPipeline {
    private composer: EffectComposer;
    private layerPass: MultiLayerRenderPass;
    private bloomPass: UnrealBloomPass;
    private outputPass: OutputPass;
    private impactPass: ShaderPass;
    private shockT = 1;
    private shockDur = 0.55;
    private shockStr = 0;

    constructor(private renderer: THREE.WebGLRenderer) {
        const w = Math.max(1, window.innerWidth);
        const h = Math.max(1, window.innerHeight);
        const dpr = renderer.getPixelRatio();

        const hdrTarget = new THREE.WebGLRenderTarget(Math.round(w * dpr), Math.round(h * dpr), {
            type: THREE.HalfFloatType,
            samples: renderer.capabilities.isWebGL2 ? 2 : 0,
        });
        this.composer = new EffectComposer(renderer, hdrTarget);
        this.composer.setPixelRatio(dpr);
        this.composer.setSize(w, h);

        this.layerPass = new MultiLayerRenderPass();
        this.composer.addPass(this.layerPass);

        // Selective HDR bloom at half resolution: 75% less fill-rate with identical soft bloom.
        const bw = Math.max(1, Math.floor(w * dpr * 0.5));
        const bh = Math.max(1, Math.floor(h * dpr * 0.5));
        this.bloomPass = new UnrealBloomPass(new THREE.Vector2(bw, bh), 0.34, 0.28, 1.08);
        this.composer.addPass(this.bloomPass);

        this.outputPass = new OutputPass();
        this.composer.addPass(this.outputPass);

        this.impactPass = createImpactPostPass(w / h);
        this.impactPass.enabled = false;
        this.composer.addPass(this.impactPass);
    }

    resize(w: number, h: number, dpr: number): void {
        const ww = Math.max(1, w), hh = Math.max(1, h);
        this.composer.setPixelRatio(dpr);
        this.composer.setSize(ww, hh);
        const bw = Math.max(1, Math.floor(ww * dpr * 0.5));
        const bh = Math.max(1, Math.floor(hh * dpr * 0.5));
        this.bloomPass.setSize(bw, bh);
        this.impactPass.uniforms.uAspect.value = ww / hh;
    }

    update(dt: number): void {
        const u = this.impactPass.uniforms;
        u.uTime.value += dt;
        if (this.shockT < 1) {
            this.shockT = Math.min(1, this.shockT + dt / this.shockDur);
            u.uShockwaveProgress.value = this.shockT;
            u.uShockwaveStrength.value = this.shockT < 1 ? this.shockStr : 0;
        }
    }

    /** Hyperspace breach / charge optical distortion. */
    setBreachWarp(chroma: number, flash: number, bloomBoost = 0): void {
        this.impactPass.uniforms.uChroma.value = chroma;
        this.impactPass.uniforms.uFlash.value = flash;
        this.bloomPass.strength = 0.34 + bloomBoost;
    }

    /** Supercruise kinetic edge vignette (0 when normal space). */
    setSupercruiseVignette(v: number): void {
        this.impactPass.uniforms.uVignette.value = v;
    }

    /** Witchspace dark atmospheric vignette (darkens outer edges cleanly). */
    setDarkVignette(v: number): void {
        this.impactPass.uniforms.uDarkVignette.value = v;
    }

    /** Expanding radial shockwave (Supercruise drop / Hyperspace arrival). */
    triggerShockwave(uvX = 0.5, uvY = 0.5, strength = 0.9, dur = 0.55): void {
        (this.impactPass.uniforms.uTargetUV.value as THREE.Vector2).set(uvX, uvY);
        this.shockT = 0.01;
        this.shockDur = Math.max(0.15, dur);
        this.shockStr = strength;
        this.impactPass.uniforms.uShockwaveProgress.value = 0.01;
        this.impactPass.uniforms.uShockwaveStrength.value = strength;
    }

    render(drawLayers: (r: THREE.WebGLRenderer) => void): void {
        const u = this.impactPass.uniforms;
        const active = (
            (u.uColorWash.value as number) +
            (u.uChroma.value as number) +
            (u.uFlash.value as number) +
            (u.uShockwaveStrength.value as number) +
            (u.uVignette.value as number) +
            (u.uDarkVignette.value as number)
        ) > 0.001;
        this.impactPass.enabled = active;
        this.layerPass.drawFn = drawLayers;
        this.composer.render();
    }

    reset(): void {
        resetImpactPostUniforms(this.impactPass);
        this.shockT = 1;
        this.bloomPass.strength = 0.34;
    }

    dispose(): void {
        this.bloomPass.dispose();
        this.outputPass.dispose();
        this.impactPass.dispose();
        this.composer.dispose();
    }
}
