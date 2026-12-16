// Anamorfik lens flare: ince yatay çizgi, ışınlar, renkli hale yayı ve hayaletler.
// Kaynaklar src/oyun/flareKaynak.ts'ten gelir; ışıma ile ton eşleme arasında, doğrusal ışıkta toplanır.

import * as THREE from 'three';
import { BlendFunction, Effect } from 'postprocessing';
import { FLARE_EN_COK, type FlareKaynak } from '../oyun/flareKaynak';

const FS = /* glsl */ `
uniform vec4 uK[${FLARE_EN_COK}];      // xy ekran, z güç, w tür (0 yıldız, 1 gezegen kenarı)
uniform vec3 uKR[${FLARE_EN_COK}];
vec3 tayf(float t) { return clamp(vec3(1.5 - abs(4.0 * t - 3.0), 1.5 - abs(4.0 * t - 2.0), 1.5 - abs(4.0 * t - 1.0)), 0.0, 1.0); }

void mainImage(const in vec4 g, const in vec2 uv, out vec4 c) {
    vec3 f = vec3(0.0);
    for (int i = 0; i < ${FLARE_EN_COK}; i++) {
        float guc = uK[i].z;
        if (guc < 0.002) continue;
        vec2 oran = vec2(aspect, 1.0);
        vec2 d = (uv - uK[i].xy) * oran;
        float r = length(d);
        // İnce yatay çizgi ve üstünde yumuşak, kısa ikincisi
        float cizgi = exp(-abs(d.y) * 300.0) * exp(-abs(d.x) * 1.5) + 0.22 * exp(-abs(d.y) * 60.0) * exp(-abs(d.x) * 3.0);
        f += mix(uKR[i], vec3(0.55, 0.75, 1.0), 0.45) * cizgi * guc * 0.55;
        // Yumuşak parlama ve ışınlar
        float a = atan(d.y, d.x + 1e-5);
        float isin = pow(max(1e-4, abs(sin(a * 4.0 + 0.6)) * abs(sin(a * 9.0 + 1.9))), 22.0) + 0.6 * pow(max(1e-4, abs(sin(a * 13.0 + 2.3)) * abs(sin(a * 5.0))), 30.0);
        f += uKR[i] * guc * (exp(-r * 7.0) * 0.26 + isin * exp(-r * 6.5) * 0.30);
        if (uK[i].w < 0.5) {
            // Ekran merkezinin öbür yanında renkli yay ve küçük hayaletler
            vec2 m = (vec2(0.5) - uK[i].xy) * oran;
            vec2 h = d - m * 1.15;
            float rh = length(h);
            float bant = smoothstep(0.05, 0.0, abs(rh - 0.33));
            f += tayf(clamp((rh - 0.28) / 0.10, 0.0, 1.0)) * bant * guc * 0.009
               * smoothstep(0.1, 0.5, dot(normalize(h + 1e-4), normalize(m + 1e-4)) * 0.5 + 0.5);
            for (int k = 1; k < 4; k++) {
                float b = float(k);
                f += tayf(b * 0.27) * smoothstep(0.030 * b, 0.018 * b, length(d - m * 0.55 * b)) * guc * 0.012;
            }
        }
    }
    c = vec4(g.rgb + f, g.a);
}`;

export class FlareEffect extends Effect {
    constructor() {
        super('Flare', FS, {
            blendFunction: BlendFunction.SET,
            uniforms: new Map<string, THREE.Uniform>([
                ['uK', new THREE.Uniform(Array.from({ length: FLARE_EN_COK }, () => new THREE.Vector4()))],
                ['uKR', new THREE.Uniform(Array.from({ length: FLARE_EN_COK }, () => new THREE.Vector3()))],
            ]),
        });
    }

    ayarla(kaynaklar: readonly FlareKaynak[]): void {
        const K = this.uniforms.get('uK')!.value as THREE.Vector4[], R = this.uniforms.get('uKR')!.value as THREE.Vector3[];
        for (let i = 0; i < FLARE_EN_COK; i++) {
            const k = kaynaklar[i];
            if (!k) { K[i].z = 0; continue; }
            K[i].set(k.u, k.v, k.guc, k.tur);
            R[i].fromArray(k.renk);
        }
    }
}
