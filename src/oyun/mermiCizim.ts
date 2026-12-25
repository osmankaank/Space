// Mermiler, şimşek ve isabet zinciri. Bütün ışınlar tek çizim çağrısında; biçim kimin ateşi olduğunu söyler:
// oyuncununki düz ışık çizgisi, düşmanınki kırık kıymık. Hareket görseldir; hasarı sunucu verir.

import * as THREE from 'three';
import { D } from '../../shared/oyun/denge';
import { SILAH_KODU } from '../../shared/oyun/dunya';
import type { KivilcimHavuzu } from '../vfx/KivilcimHavuzu';

/** Nadirlik renkleri (oyun.css --n0..--n4 ile aynı sıra). */
export const N_RENK = [0xc4ccd8, 0x5fd068, 0x4aa8ff, 0xb86bff, 0xff9a2e];
/** Düşman ateşi: Çöküş moru; boss zümrüt. */
const DUSMAN_RENK = 0xb060ff, BOSS_RENK = 0x38e8a8;

export interface Gudumlu { x: number; z: number; hedef: string | number; tx: number; tz: number; kod: number; n: number }
interface Duz { x: number; z: number; vx: number; vz: number; omur: number; tur: 0 | 1 | 2; siyirdi: boolean }
/** Sunucu mermiyi doğurduğu adımda bir adım ilerletir: çizim aynı yerden başlasın. */
const ILK_ADIM = 1 / D.TICK_HZ;
/** Bu kadar yakından geçen düşman mermisi sıyırmış sayılır (br). */
const SIYIRMA = 40;

/** Vurulan gövde 80 ms beyaz-sıcak parlar. */
export class VurusParlamasi {
    private son = new Map<string | number, number>();

    vur(id: string | number, simdi: number): void {
        this.son.set(id, simdi);
    }

    deger(id: string | number, simdi: number): number {
        const t = this.son.get(id);
        if (t === undefined) return 0;
        const k = 1 - (simdi - t) / 80;
        if (k <= 0) this.son.delete(id);
        return Math.max(0, Math.min(1, k));
    }
}

/**
 * Gövdedeki turuncu boya hanedanın rengine döner: doygun turuncu nokta bulunur, parlaklığı kalır.
 * SAC 1 (Zemheri): plakalar beyaz seramik, aralıklar lacivert. SAC 2 (Sürgün): her plaka başka gemiden, dikişleri paslı.
 */
const BOYA_FS = /* glsl */ `#include <map_fragment>
{
    vec3 c = diffuseColor.rgb;
    float ust = max(c.r, max(c.g, c.b)), fark = ust - min(c.r, min(c.g, c.b)), ton = (c.g - c.b) / max(fark, 1e-4);
    float turuncu = smoothstep(0.5, 0.72, fark / max(ust, 1e-4)) * step(ust, c.r + 1e-5) * (1.0 - smoothstep(0.42, 0.6, ton)) * smoothstep(0.03, 0.08, ust);
    float lum = dot(c, vec3(0.3, 0.59, 0.11)), plaka = smoothstep(0.05, 0.16, lum);
#if SAC == 1
    c = mix(c * vec3(0.55, 0.8, 1.45), min(vec3(lum * 2.05) * vec3(0.98, 1.0, 1.03), vec3(0.86)), plaka);
#elif SAC == 2
    vec3 h = floor(vYer * vec3(13.0, 7.0, 11.0) + sin(vYer.zxy * 17.0) * 0.35), k = fract(h * vec3(0.1031, 0.1130, 0.0973) + 0.37);
    k += dot(k, k.yzx + 33.33);
    float s = fract((k.x + k.y) * k.z), pas = smoothstep(0.55, 0.9, fract(sin(dot(floor(vYer * 90.0), vec3(12.9, 78.2, 37.7))) * 43758.5));
    vec3 sac = s < 0.36 ? vec3(0.62, 0.64, 0.66) : s < 0.62 ? vec3(1.75, 1.62, 1.38) : s < 0.84 ? vec3(0.34, 0.35, 0.37) : vec3(0.95, 0.62, 0.42);
    c = mix(c, c * sac * mix(1.0, 0.82, pas), plaka);
#endif
    diffuseColor.rgb = mix(c, uBoya * ust * 1.15, turuncu);
}`;

export type Vurus = { value: number };
/** Gövdeye vuruş parlaması ekler: malzemeler kopyalanır, hepsi dönen uniform'u okur. `sac`: hanedanın kaplaması (BOYA_FS). */
export function vurusEkle(kok: THREE.Object3D, boya?: THREE.Color, sac: 0 | 1 | 2 = 0, u: Vurus = { value: 0 }): Vurus {
    const yap = (m: THREE.Material): THREE.Material => {
        if (!(m as THREE.MeshStandardMaterial).isMeshStandardMaterial) return m;
        const c = m.clone();
        c.onBeforeCompile = s => {
            s.uniforms.uVurus = u;
            if (boya) {
                s.uniforms.uBoya = { value: boya };
                s.vertexShader = 'varying vec3 vYer;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvYer = position;');
                s.fragmentShader = `#define SAC ${sac}\nuniform vec3 uBoya;\nvarying vec3 vYer;\n` + s.fragmentShader.replace('#include <map_fragment>', BOYA_FS);
            }
            s.fragmentShader = 'uniform float uVurus;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>',
                '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.80, 0.52) * uVurus * 1.5;');
        };
        c.customProgramCacheKey = () => (boya ? `vurus-boya${sac}` : 'vurus');
        return c;
    };
    kok.traverse(o => {
        const m = o as THREE.Mesh;
        if (m.isMesh) m.material = Array.isArray(m.material) ? m.material.map(yap) : yap(m.material);
    });
    return u;
}

// ---------------------------------------------------------------- çizim

const TUR = { lazer: 0, kiymik: 1, roket: 2, simsek: 3 } as const;
const KAP = 900, Y = 18, SIMSEK_OMUR = 0.26;

const VS = /* glsl */ `
attribute vec4 iUc;     // kuyruk x, z; baş x, z
attribute vec4 iGor;    // en, tür, ilerleme, güç
attribute vec3 iRenk;
varying vec2 vP;
varying vec4 vG;
varying vec3 vR;
varying float vOran, vTohum;
void main() {
    vec4 a = modelViewMatrix * vec4(iUc.x, ${Y.toFixed(1)}, iUc.y, 1.0), b = modelViewMatrix * vec4(iUc.z, ${Y.toFixed(1)}, iUc.w, 1.0);
    vec3 eks = b.xyz - a.xyz;
    float boy = max(length(eks), 1e-3), en = iGor.x;
    eks /= boy;
    vec3 yan = normalize(cross(eks, normalize(a.xyz)) + vec3(1e-5));
    float y = position.y * 0.5 + 0.5;
    gl_Position = projectionMatrix * vec4(a.xyz + eks * mix(-en, boy + en, y) + yan * position.x * en, 1.0);
    vOran = boy / en;
    vP = vec2(position.x, y * (vOran + 2.0) - 1.0);      // y: yarı en biriminde, 0 kuyruk, vOran baş
    vG = iGor; vR = iRenk;
    vTohum = fract(dot(iUc, vec4(0.013, 0.027, 0.041, 0.019)));
}`;

const FS = /* glsl */ `
precision highp float;
uniform float uT;
varying vec2 vP;
varying vec4 vG;
varying vec3 vR;
varying float vOran, vTohum;
float h21(vec2 p) { p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
float gn(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}
void main() {
    float y = vP.y / vOran, dis = max(0.0, max(-vP.y, vP.y - vOran)), x = length(vec2(vP.x, dis));
    vec3 c;
    if (vG.y < 0.5) {                        // lazer: beyaz tel, renkli hale; kuyruğu söner
        float boy = pow(clamp(y, 0.0, 1.0), 1.3);
        c = (vec3(1.0) * exp(-x * x * 130.0) * 2.6 + vR * (exp(-x * x * 18.0) * 1.5 + exp(-x * x * 3.6) * 0.30)) * boy;
        c += (vR + 0.5) * exp(-(vP.x * vP.x + (vP.y - vOran) * (vP.y - vOran)) * 9.0) * 1.2;
    } else if (vG.y < 1.5) {                 // kıymık: kırık kenarlı, içi yanan parça
        float u = abs(vP.x), en = mix(0.10, 0.62, smoothstep(0.0, 0.62, y)) * smoothstep(1.02, 0.62, y);
        float kirik = (gn(vec2(y * 9.0 + vTohum * 50.0, vP.x * 2.0)) - 0.5) * 0.34;
        float ic = smoothstep(en + kirik + 0.05, en + kirik - 0.05, u);
        float kenar = exp(-abs(u - en - kirik) * 13.0) * smoothstep(-0.02, 0.1, y) * smoothstep(1.04, 0.9, y);
        c = vR * (ic * 0.55 + kenar * 1.9) + vec3(1.0, 0.92, 1.0) * ic * exp(-u * u * 60.0) * 1.8 + vR * exp(-x * x * 3.0) * 0.28;
        c *= 0.85 + 0.3 * step(0.5, fract(uT * 19.0 + vTohum * 9.0));
    } else if (vG.y < 2.5) {                 // roket: koyu gövdenin ucu kor, ardı alev
        c = vec3(1.0, 0.72, 0.38) * exp(-vP.x * vP.x * 10.0) * exp(-max(0.0, vP.y) * 0.9) * 2.4 * smoothstep(-1.0, 0.0, vP.y);
        c += vec3(0.75, 0.80, 0.88) * smoothstep(0.34, 0.22, abs(vP.x)) * smoothstep(0.25, 0.4, y) * smoothstep(1.0, 0.93, y) * 0.55;
        c += vR * exp(-(vP.x * vP.x + (vP.y - vOran) * (vP.y - vOran)) * 14.0) * 1.6;
    } else {                                 // şimşek: titreyen kırık tel ve dalı
        float son = 1.0 - vG.z, uc = smoothstep(0.0, 0.12, y) * smoothstep(1.0, 0.88, y);
        float k = floor(uT * 34.0) + vTohum * 91.0;
        float sap = (gn(vec2(vP.y * 0.55, k)) - 0.5) * 1.25 + (gn(vec2(vP.y * 1.9, k + 7.0)) - 0.5) * 0.45;
        float dal = (gn(vec2(vP.y * 0.8 + 40.0, k)) - 0.5) * 1.9;
        float d1 = vP.x - sap * uc, d2 = vP.x - dal * uc;
        c = (vec3(0.92, 0.97, 1.0) * exp(-d1 * d1 * 520.0) * 3.0 + vR * exp(-d1 * d1 * 34.0) * 1.1 + vR * exp(-d2 * d2 * 420.0) * 0.9) * son * step(0.12, h21(vec2(floor(uT * 34.0), 3.0)));
    }
    gl_FragColor = vec4(c * vG.w, 1.0);
}`;

export class MermiCizim {
    /** Güdümlü mermi hedefine vardığında. */
    onIsabet: (m: Gudumlu) => void = () => { /* sahne bağlar */ };
    /** Düşman mermisi gemimin dibinden geçti. */
    onSiyirma: (x: number, z: number) => void = () => { /* sahne bağlar */ };
    private gudumluler: Gudumlu[] = [];
    private duzler = new Map<number, Duz>();
    private simsekler: { x0: number; z0: number; x1: number; z1: number; t: number }[] = [];
    private nitelik: THREE.InstancedBufferAttribute[];
    private mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
    private c = new THREE.Color();
    private n = 0;

    constructor(sahne: THREE.Scene, private havuz: KivilcimHavuzu) {
        const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(2, 2);
        g.index = b.index;
        g.setAttribute('position', b.attributes.position);
        this.nitelik = ([['iUc', 4], ['iGor', 4], ['iRenk', 3]] as const).map(([ad, boy]) => {
            const a = new THREE.InstancedBufferAttribute(new Float32Array(KAP * boy), boy).setUsage(THREE.DynamicDrawUsage);
            g.setAttribute(ad, a);
            return a;
        });
        this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
            vertexShader: VS, fragmentShader: FS, uniforms: { uT: { value: 0 } },
            transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        }));
        this.mesh.frustumCulled = false;
        this.mesh.renderOrder = 13;
        sahne.add(this.mesh);
    }

    gudumlu(m: Gudumlu): void {
        if (this.gudumluler.length < 400) this.gudumluler.push(m);
    }

    /** Düz giden mermi; konumu doğduğu yerden hesaplanır. Tür: 0 düşman, 1 ağır düşman, 2 boss. */
    duz(id: number, x: number, z: number, vx: number, vz: number, omur: number, tur: 0 | 1 | 2): void {
        this.duzler.set(id, { x: x + vx * ILK_ADIM, z: z + vz * ILK_ADIM, vx, vz, omur: omur - ILK_ADIM, tur, siyirdi: false });
    }

    /** Mermi bitti: son görüldüğü yer ve hızı. */
    bitir(id: number): Duz | undefined {
        const m = this.duzler.get(id);
        this.duzler.delete(id);
        return m;
    }

    simsek(noktalar: readonly number[]): void {
        for (let i = 0; i + 3 < noktalar.length && this.simsekler.length < 120; i += 2) {
            this.simsekler.push({ x0: noktalar[i], z0: noktalar[i + 1], x1: noktalar[i + 2], z1: noktalar[i + 3], t: 0 });
        }
    }

    temizle(): void {
        this.gudumluler.length = this.simsekler.length = 0;
        this.duzler.clear();
    }

    private ekle(x0: number, z0: number, x1: number, z1: number, en: number, tur: number, k: number, guc: number, renk: number): void {
        if (this.n >= KAP) return;
        const [uc, gor, r] = this.nitelik, i = this.n++;
        this.c.setHex(renk);
        uc.setXYZW(i, x0, z0, x1, z1);
        gor.setXYZW(i, en, tur, k, guc);
        r.setXYZ(i, this.c.r, this.c.g, this.c.b);
    }

    guncelle(dt: number, ox: number, oz: number, konum: (h: string | number) => { x: number; z: number } | null): void {
        this.n = 0;
        this.mesh.material.uniforms.uT.value = (this.mesh.material.uniforms.uT.value + dt) % 600;
        const varan: Gudumlu[] = [];
        this.gudumluler = this.gudumluler.filter(m => {
            const h = konum(m.hedef);
            if (h) { m.tx = h.x; m.tz = h.z; }
            const dx = m.tx - m.x, dz = m.tz - m.z, uz = Math.hypot(dx, dz);
            const adim = dt * (m.kod === SILAH_KODU.roket ? D.ROKET_HIZI : m.kod === SILAH_KODU.dron ? D.DRON_HIZI : m.kod === SILAH_KODU.lazer ? D.LAZER_HIZI : D.DUSMAN_LAZER_HIZI);
            if (uz <= adim + 4) { varan.push(m); return false; }
            const yx = dx / uz, yz = dz / uz;
            m.x += yx * adim; m.z += yz * adim;
            const [boy, en, tur, renk] = m.kod === SILAH_KODU.roket ? [17, 4.2, TUR.roket, 0x6fe8ff]
                : m.kod === SILAH_KODU.dusman ? [34, 6, TUR.kiymik, DUSMAN_RENK]
                : m.kod === SILAH_KODU.boss ? [52, 11, TUR.kiymik, BOSS_RENK]
                : [m.kod === SILAH_KODU.dron ? 34 : 58, m.kod === SILAH_KODU.dron ? 2.8 : 4.2, TUR.lazer, N_RENK[Math.max(0, Math.min(4, m.n))]];
            const x = m.x - ox, z = m.z - oz;
            this.ekle(x - yx * boy, z - yz * boy, x, z, en, tur, 0, 1, renk);
            if (m.kod === SILAH_KODU.roket && Math.random() < dt * 80) {
                const r = () => Math.random() - 0.5;
                this.havuz.sac(1, () => ({
                    x: m.x - yx * 17, y: Y, z: m.z - yz * 17, vx: -yx * 30 + r() * 14, vy: r() * 10, vz: -yz * 30 + r() * 14,
                    omur: 0.5 + Math.random() * 0.4, boy: 2.6, uzama: 0, surtunme: 2.5, renk: 0x6e7683, guc: 0.4, tur: 1,
                }));
            }
            return true;
        });
        for (const m of varan) this.onIsabet(m);

        for (const [id, m] of this.duzler) {
            m.omur -= dt;
            if (m.omur <= 0) { this.duzler.delete(id); continue; }
            m.x += m.vx * dt; m.z += m.vz * dt;
            // Köken benim gemimdir: en yakın noktayı geçince bir kez sıyırma
            if (!m.siyirdi && Math.hypot(m.x - ox, m.z - oz) < SIYIRMA && (m.x - ox) * m.vx + (m.z - oz) * m.vz > 0) { m.siyirdi = true; this.onSiyirma(m.x, m.z); }
            const v = Math.hypot(m.vx, m.vz) || 1, boy = [24, 34, 42][m.tur], x = m.x - ox, z = m.z - oz;
            this.ekle(x - m.vx / v * boy, z - m.vz / v * boy, x, z, [6, 7.5, 10][m.tur], TUR.kiymik, 0, Math.min(1, m.omur * 6), m.tur === 2 ? BOSS_RENK : DUSMAN_RENK);
        }

        this.simsekler = this.simsekler.filter(s => (s.t += dt) < SIMSEK_OMUR);
        for (const s of this.simsekler) this.ekle(s.x0 - ox, s.z0 - oz, s.x1 - ox, s.z1 - oz, 15, TUR.simsek, s.t / SIMSEK_OMUR, 1, 0x7cc4ff);

        for (const a of this.nitelik) a.needsUpdate = true;
        this.mesh.geometry.instanceCount = this.n;
        this.mesh.visible = this.n > 0;
    }
}
