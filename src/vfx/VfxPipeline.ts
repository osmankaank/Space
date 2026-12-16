// Görüntü zinciri (pmndrs postprocessing): katmanlı çizim → ışıma + lens flare + ton eşleme + vinyet → gerekirse bozulma.
// Oyunun üç geçişli çizimi (gök → derinlik sil → oyun) HDR ve MSAA'lı tek tampona iner.

import * as THREE from 'three';
import { BloomEffect, EffectComposer, EffectPass, Pass, ToneMappingEffect, ToneMappingMode, VignetteEffect } from 'postprocessing';
import type { FlareKaynak } from '../oyun/flareKaynak';
import { BozulmaEffect } from './BozulmaEffect';
import { FlareEffect } from './FlareEffect';

const ISIMA = 0.9, VINYET = 0.48;

class KatmanPass extends Pass {
    ciz: ((r: THREE.WebGLRenderer) => void) | null = null;

    constructor() {
        super('KatmanPass');
        this.needsSwap = false;
    }

    override render(r: THREE.WebGLRenderer, girdi: THREE.WebGLRenderTarget | null): void {
        r.setRenderTarget(girdi);
        this.ciz?.(r);
    }
}

export class VfxPipeline {
    private besteci: EffectComposer;
    private katman = new KatmanPass();
    private isima = new BloomEffect({ mipmapBlur: true, luminanceThreshold: 0.9, luminanceSmoothing: 0.25, intensity: ISIMA, radius: 0.72, levels: 7 });
    private flare = new FlareEffect();
    private vinyet = new VignetteEffect({ offset: 0.28, darkness: VINYET });
    private bozulma = new BozulmaEffect();
    private ana: EffectPass;
    private son: EffectPass;
    /** İlk karede bozulma da derlensin: ilk sıçramada takılma olmaz. */
    private isinma = true;

    constructor(renderer: THREE.WebGLRenderer) {
        this.besteci = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 4, depthBuffer: true, stencilBuffer: false });
        const kamera = new THREE.Camera();
        this.ana = new EffectPass(kamera, this.isima, this.flare, new ToneMappingEffect({ mode: ToneMappingMode.AGX }), this.vinyet);
        this.son = new EffectPass(kamera, this.bozulma);
        for (const p of [this.ana, this.son]) p.fullscreenMaterial.dithering = true;   // koyu geçişlerde bantlaşma olmasın
        for (const p of [this.katman, this.ana, this.son]) this.besteci.addPass(p);
    }

    resize(w: number, h: number, _dpr: number): void {
        this.besteci.setSize(Math.max(1, w), Math.max(1, h));
    }

    update(dt: number): void {
        this.bozulma.adim(dt);
    }

    /** Sıçrama: renk sapması, kırılma flaşı ve ek ışıma. */
    setBreachWarp(chroma: number, flash: number, bloomBoost = 0): void {
        this.bozulma.ayarla('uChroma', chroma);
        this.bozulma.ayarla('uFlash', flash);
        this.isima.intensity = ISIMA + bloomBoost;
    }

    /** Hızlı uçuşta kenarlar kararır (normal uzayda 0). Ana geçişte: ek tam ekran geçiş gerekmez. */
    setSupercruiseVignette(v: number): void {
        this.vinyet.darkness = VINYET + 0.3 * v;
    }

    /** Sıçrama tünelinde kenar karartması. */
    setDarkVignette(v: number): void {
        this.bozulma.ayarla('uKaranlik', v);
    }

    setFlare(k: readonly FlareKaynak[]): void {
        this.flare.ayarla(k);
    }

    /** Ekranda genişleyen şok dalgası. */
    triggerShockwave(uvX = 0.5, uvY = 0.5, strength = 0.9, dur = 0.55): void {
        this.bozulma.sok.ekle(uvX, uvY, strength, dur);
    }

    /** Sahnedeki bütün malzemeleri bu zincirin tamponu için derler: ilk patlamada, ilk kalkanda takılma olmaz. */
    isit(r: THREE.WebGLRenderer, sahne: THREE.Scene, kamera: THREE.Camera): void {
        r.setRenderTarget(this.besteci.inputBuffer);
        r.compile(sahne, kamera);
        r.setRenderTarget(null);
    }

    render(ciz: (r: THREE.WebGLRenderer) => void, dt: number): void {
        const etkin = this.isinma || this.bozulma.etkin;
        this.isinma = false;
        // pmndrs, `enabled` değişince son geçişi yeniden seçmez: elle taşınmazsa ekran siyah kalır.
        this.son.enabled = etkin;
        this.son.renderToScreen = etkin;
        this.ana.renderToScreen = !etkin;
        this.katman.ciz = ciz;
        this.besteci.render(dt);
    }

    dispose(): void {
        this.besteci.dispose();
    }
}
