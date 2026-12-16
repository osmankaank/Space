// Ekranı büken her şey tek geçişte: şok dalgaları, renk sapması, kırılma flaşı, kenar ışıması ve karartma.
// Yalnız biri etkinken çalışır (VfxPipeline açıp kapatır).

import * as THREE from 'three';
import { BlendFunction, Effect, EffectAttribute } from 'postprocessing';

const YUVA = 4;

export interface SokYuvasi {
    /** Merkez (ekran, 0..1). */
    u: number; v: number;
    /** İlerleme 0..1; 1: bitti. */
    k: number;
    guc: number;
}

/** Aynı anda en çok dört şok dalgası; dolunca en eskisi yerini bırakır. */
export class SokDalgalari {
    readonly yuva: SokYuvasi[] = Array.from({ length: YUVA }, () => ({ u: 0, v: 0, k: 1, guc: 0 }));
    private sure: number[] = new Array(YUVA).fill(1);
    private sira = 0;

    get etkin(): boolean {
        return this.yuva.some(y => y.guc > 0);
    }

    ekle(u: number, v: number, guc: number, sure: number): void {
        const i = this.sira++ % YUVA;
        Object.assign(this.yuva[i], { u, v, k: 0, guc });
        this.sure[i] = Math.max(0.15, sure);
    }

    adim(dt: number): void {
        this.yuva.forEach((y, i) => {
            if (y.guc <= 0) return;
            y.k = Math.min(1, y.k + dt / this.sure[i]);
            if (y.k >= 1) y.guc = 0;
        });
    }
}

const FS = /* glsl */ `
uniform vec4 uSok[${YUVA}];      // xy merkez, z ilerleme, w güç
uniform float uChroma, uFlash, uKenar, uKaranlik, uZaman;

void mainImage(const in vec4 giris, const in vec2 uv, out vec4 cikis) {
    vec2 oran = vec2(aspect, 1.0);
    vec2 kay = vec2(0.0);
    float sapma = 0.0;
    for (int i = 0; i < ${YUVA}; i++) {
        vec4 s = uSok[i];
        if (s.w <= 0.0) continue;
        vec2 d = uv - s.xy;
        float r = length(d * oran);
        float fark = r - s.z * 1.15;
        float bant = exp(-(fark * fark) / 0.0042);
        float sonum = (1.0 - s.z) * s.w;
        kay += d / max(length(d), 1e-4) * sin(fark * 42.0) * bant * 0.022 * sonum;
        sapma += bant * sonum * 0.014;
    }
    vec2 m = uv - 0.5;
    float merkez = length(m * oran);
    vec2 disa = m / max(length(m), 1e-4);
    vec2 a = uv + kay;
    vec2 ca = disa * (uChroma + sapma);
    vec3 c = vec3(
        texture2D(inputBuffer, clamp(a + ca, 0.001, 0.999)).r,
        texture2D(inputBuffer, clamp(a, 0.001, 0.999)).g,
        texture2D(inputBuffer, clamp(a - ca, 0.001, 0.999)).b);

    // Flaş merkezden doğar; doğrusal ışıkta düz bir katman griye boğar, bu yüzden kare ve dar.
    c += vec3(1.0, 0.94, 0.80) * (exp(-merkez * merkez * 34.0) * 9.0 + exp(-merkez * merkez * 5.0) * 1.1) * uFlash * uFlash;
    float kenar = smoothstep(0.32, 0.72, length(vec2(m.x * aspect * 0.65, m.y)));
    // Hızlı uçuş: kenarlar kararır, dibinde ince bir mavi kalır. Açık renk eklemek uzayı sise çeviriyor.
    c = c * (1.0 - 0.45 * kenar * uKenar) + vec3(0.002, 0.007, 0.016) * kenar * uKenar * (1.0 + 0.3 * sin(uZaman * 1.8));
    c *= 1.0 - smoothstep(0.28, 0.85, length(vec2(m.x * aspect * 0.62, m.y))) * clamp(uKaranlik, 0.0, 1.0) * 0.72;
    cikis = vec4(c, giris.a);
}`;

export class BozulmaEffect extends Effect {
    readonly sok = new SokDalgalari();

    constructor() {
        super('Bozulma', FS, {
            blendFunction: BlendFunction.SET,
            attributes: EffectAttribute.CONVOLUTION,
            uniforms: new Map<string, THREE.Uniform>([
                ['uSok', new THREE.Uniform(Array.from({ length: YUVA }, () => new THREE.Vector4()))],
                ['uChroma', new THREE.Uniform(0)],
                ['uFlash', new THREE.Uniform(0)],
                ['uKenar', new THREE.Uniform(0)],
                ['uKaranlik', new THREE.Uniform(0)],
                ['uZaman', new THREE.Uniform(0)],
            ]),
        });
    }

    ayarla(ad: 'uChroma' | 'uFlash' | 'uKenar' | 'uKaranlik', v: number): void {
        this.uniforms.get(ad)!.value = v;
    }

    get etkin(): boolean {
        const u = (ad: string) => this.uniforms.get(ad)!.value as number;
        return this.sok.etkin || u('uChroma') + u('uFlash') + u('uKenar') + u('uKaranlik') > 0.001;
    }

    adim(dt: number): void {
        this.sok.adim(dt);
        (this.uniforms.get('uZaman')!.value as number) += dt;
        const hedef = this.uniforms.get('uSok')!.value as THREE.Vector4[];
        this.sok.yuva.forEach((y, i) => hedef[i].set(y.u, y.v, y.k, y.guc));
    }
}
