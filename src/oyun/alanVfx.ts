// Yere serilen her şey tek çizim çağrısında: tehlike alanları (plazma), sınırlar, dalgalar, bulutlar.
// Anlık kip: her kare basla → ekle… → bitir. Ömür, harita ve dispose takibi yok.
// Tehlikenin dili: kenarı gürültülü ışık ipi, içi zemini karartan perde; ilerleyen sıcak cephe ne zaman patlayacağını söyler.

import * as THREE from 'three';
import type { AlanSatiri } from '../../shared/oyun/ag';

export const ALAN = { daire: 0, halka: 1, serit: 2, sinir: 3, yarik: 4, dalga: 5, bulut: 6, akis: 7 } as const;
/** Alanların ortak renkleri. */
export const ALAN_RENK = { tehlike: 0xff4a30, sinir: 0xffc060, sensor: 0x58d8ff } as const;

export interface AlanIstek {
    tur: (typeof ALAN)[keyof typeof ALAN];
    x: number; z: number;
    /** Yarıçap; halkada iç yarıçap, şeritte ve akışta yarım en. */
    r: number;
    /** Halkada dış yarıçap. */
    r2?: number;
    /** Şeridin ve akışın boyu. */
    boy?: number;
    aci?: number;
    /** Dolum (tehlike) ya da ilerleme (dalga), 0..1. */
    k?: number;
    renk: number;
    guc?: number;
}

export function alanIstegi(a: AlanSatiri): AlanIstek {
    const [, sekil, x, z, r, r2, x2, z2, kalan, toplam] = a;
    const ortak = { x, z, r, k: 1 - Math.max(0, kalan) / Math.max(0.01, toplam), renk: ALAN_RENK.tehlike };
    if (sekil === 0) return { tur: ALAN.daire, ...ortak };
    if (sekil === 1) return { tur: ALAN.halka, r2, ...ortak };
    return { tur: ALAN.serit, boy: Math.hypot(x2 - x, z2 - z), aci: Math.atan2(x2 - x, z2 - z), ...ortak };
}

const KAP = 160;

const VS = /* glsl */ `
attribute vec4 iYer;    // x, z, açı, tür
attribute vec4 iOlcu;   // r, r2, boy, k
attribute vec4 iRenk;   // rgb, güç
varying vec2 vL;
varying vec4 vO, vR;
varying float vTur;
void main() {
    float tur = iYer.w;
    vec2 p = position.xz, l;
    if ((tur > 1.5 && tur < 2.5) || tur > 6.5) l = vec2(p.x * iOlcu.x * 1.35, (p.y * 0.5 + 0.5) * iOlcu.z * 1.06 - iOlcu.z * 0.03);
    else l = p * (tur > 0.5 && tur < 1.5 ? iOlcu.y : iOlcu.x) * 1.16;
    float s = sin(iYer.z), c = cos(iYer.z);
    vL = l; vO = iOlcu; vR = iRenk; vTur = tur;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(iYer.x + l.x * c + l.y * s, 0.0, iYer.y - l.x * s + l.y * c, 1.0);
}`;

const FS = /* glsl */ `
precision highp float;
uniform float uT;
varying vec2 vL;
varying vec4 vO, vR;
varying float vTur;
float h21(vec2 p) { p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
float gn(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { return 0.5 * gn(p) + 0.28 * gn(p * 2.1 + 7.3) + 0.16 * gn(p * 4.3 + 1.9) + 0.06 * gn(p * 8.7); }
/** Hücre kenarına uzaklık: plazmanın damarları. */
float damarUzak(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    float a = 9.0, b = 9.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec2 g = vec2(x, y);
        vec2 o = 0.5 + 0.42 * sin(uT * 0.7 + 6.28 * vec2(h21(i + g), h21(i + g + 31.7)));
        float d = length(g + o - f);
        if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    return b - a;
}
float ip(float d, float w) { return exp(-(d * d) / (w * w)); }   // ince ışık ipi

void main() {
    float r = vO.x, r2 = vO.y, boy = vO.z, k = vO.w;
    vec3 c = vR.rgb, sicak = vec3(1.0, 0.86, 0.66);
    vec2 q = vL / 46.0;
    float dal = fbm(q * 1.7 + vec2(uT * 0.35, -uT * 0.22)) - 0.5;
    float tel = 0.0, hale = 0.0, cephe = 0.0, ic = 0.0, dolu = 0.0, pus = 0.0, sade = 1.0;

    if (vTur < 1.5) {                                                   // daire, halka
        float ro = length(vL), dis = vTur < 0.5 ? r : r2, icr = vTur < 0.5 ? 0.0 : r;
        float e = ro - dis + dal * 7.0;
        tel = ip(e, 1.1); hale = ip(e, 6.0) * 0.26;
        if (icr > 0.0) { float e2 = ro - icr + dal * 7.0; tel += ip(e2, 1.1); hale += ip(e2, 6.0) * 0.22; }
        ic = smoothstep(dis + 2.0, dis - 4.0, ro) * (icr > 0.0 ? smoothstep(icr - 2.0, icr + 4.0, ro) : 1.0);
        float f = mix(icr, dis, k) + dal * 11.0;
        dolu = step(ro, f);
        sade = mix(1.0, 0.10 + 0.9 * exp(-max(0.0, f - ro) / 70.0), smoothstep(260.0, 700.0, dis));   // ekranı aşan alanda çatlak yalnız cephede: gemi görünsün
        cephe = (ip(ro - f, 2.4) * 0.8 + dolu * exp(-(f - ro) / 20.0) * 0.15) * ic * smoothstep(0.0, 0.03, k);
    } else if (vTur < 2.5) {                                            // şerit
        float u = abs(vL.x), e = u - r + dal * 6.0;
        float uc = smoothstep(-2.0, 14.0, vL.y) * smoothstep(boy + 2.0, boy - 40.0, vL.y);
        tel = ip(e, 1.1) * uc; hale = ip(e, 6.0) * 0.26 * uc;
        ic = smoothstep(r + 2.0, r - 4.0, u) * uc;
        float f = boy * k + dal * 26.0;
        dolu = step(vL.y, f);
        cephe = (ip(vL.y - f, 5.0) * 0.8 + dolu * exp(-(f - vL.y) / 70.0) * 0.14) * ic * smoothstep(0.0, 0.03, k);
        cephe += smoothstep(0.58, 0.82, fbm(vec2(vL.x * 0.12, vL.y * 0.016 - uT * 2.6))) * ic * dolu * 0.16;
    } else if (vTur < 3.5) {                                            // sınır: dolaşan kıvılcımlar
        float ro = length(vL), n = max(8.0, floor(r * 0.30)), a = (atan(vL.y, vL.x + 1e-5) / 6.2832 + 0.5) * n;
        float pr = h21(vec2(floor(a), 3.0)), kay = sin(uT * (0.6 + pr) + pr * 40.0) * 5.0;
        tel = ip(length(vec2((fract(a) - 0.5) * 6.2832 * r / n, ro - r + kay)), 1.2 + pr * 1.2) * (0.45 + 0.55 * sin(uT * (1.5 + pr * 2.0) + pr * 60.0));
        hale = ip(ro - r + dal * 8.0, 5.0) * 0.05 + ip(ro - r, 3.5) * exp(-mod(a / n * 6.2832 - uT * 0.5, 6.2832) * 2.6) * 0.30;
    } else if (vTur < 4.5) {                                            // yarık: ortada üç kollu yırtık, kenarda yalayan alev
        float ro = length(vL) / r, b1 = fbm(vL / 90.0 + uT * 0.06), b2 = fbm(vL / 28.0 - uT * 0.13 + b1 * 2.0);
        float a = atan(vL.y, vL.x + 1e-5) + (b1 - 0.45) * 2.6 + uT * 0.05;
        float kol = abs(sin(a * 1.5)) * ro, en = 0.115 * max(0.0, 1.0 - ro / 0.72);
        float yirtik = smoothstep(en, en * 0.25, kol) * step(ro, 0.72), kenar = smoothstep(en + 0.10, en, kol) * smoothstep(0.80, 0.30, ro);
        tel = kenar * (0.10 + 0.34 * b2);
        hale = yirtik * (0.16 + 0.50 * b2) + pow(b2, 3.0) * smoothstep(1.0, 0.15, ro) * 0.4 + ip((ro - 1.0) * r + dal * 26.0, 9.0) * (0.12 + 0.55 * b2);
        c = mix(c, vec3(0.16, 0.95, 0.62), yirtik * 0.9);
    } else if (vTur < 5.5) {                                            // dalga: genişleyip sönen ince cephe
        float ro = length(vL), g = 1.0 - k, f = r * (1.0 - 0.86 * g * g * g) + dal * min(r * 0.08, 60.0);
        float en = 1.6 + r * 0.010;
        tel = ip(ro - f, en * 0.5) * g * 0.8;
        hale = (ip(ro - f, en * 3.0) * 0.30 + step(ro, f) * exp(-(f - ro) / (r * 0.14)) * 0.10 * min(1.0, 160.0 / r)) * g + exp(-k * 9.0 - ro * ro / (r * r) * 14.0) * 1.2;
    } else if (vTur < 6.5) {                                            // bulut: kenarı yenmiş pus, ara ara içten aydınlanır
        vec2 p = vL / 230.0;
        float b1 = fbm(p + uT * 0.03), b2 = fbm(p * 2.4 - uT * 0.04 + b1 * 1.6);
        float ro = length(vL) / r, yog = smoothstep(0.0, 0.5, 1.0 - ro - (b1 - 0.42) * 1.3) * (0.25 + 1.1 * b2) * smoothstep(1.15, 0.92, ro);
        // r ara değerle gelir: yuvarlanmazsa rastgele sayı pikselden piksele değişip çizgi çizgi olur
        float sn = floor(uT * 0.7), cak = step(0.45, h21(vec2(sn, floor(r + 0.5)))) * exp(-fract(uT * 0.7) * 7.0) * (0.6 + 0.4 * sin(uT * 60.0));
        vec2 yer = (vec2(h21(vec2(sn, 1.0)), h21(vec2(sn, 2.0))) - 0.5) * r * 1.1;
        hale = yog * (0.05 + 0.22 * b2 * b2 + cak * 0.7 * exp(-dot(vL - yer, vL - yer) / (r * r * 0.05)));
        pus = clamp(yog * 0.5, 0.0, 0.55);
    } else {                                                            // akış: yıldızdan esen ışık, cephesi k ile ilerler
        float f = boy * k + dal * 160.0, yan = smoothstep(r, r * 0.6, abs(vL.x));
        float esen = smoothstep(0.50, 0.85, fbm(vec2(vL.x * 0.045, vL.y * 0.0030 - uT * 2.4))) + 0.6 * smoothstep(0.55, 0.9, fbm(vec2(vL.x * 0.13 + 9.0, vL.y * 0.0065 - uT * 4.1)));
        float vurdu = smoothstep(f + 30.0, f - 50.0, vL.y);
        hale = (esen * (0.035 + 0.17 * vurdu) + 0.035 * vurdu + ip(vL.y - f, 26.0) * 0.30 * (0.4 + esen)) * yan;
    }

    float damar = dolu * ic > 0.004 ? smoothstep(0.16, 0.0, damarUzak(q * 1.35 + dal)) * dolu * ic : 0.0;
    float son = smoothstep(0.80, 1.0, k) * step(vTur, 2.5);
    vec3 isik = mix(c, sicak, 0.55) * tel * 2.4 + c * hale * 1.5 + mix(c, sicak, 0.7) * cephe * 1.35
              + mix(c, vec3(0.43, 0.11, 1.0), 0.45) * damar * sade * (0.35 + 0.9 * son) + mix(c, sicak, 0.8) * ic * son * son * 0.9 * max(sade, 0.35);
    float perde = clamp(ic * (0.42 + 0.20 * k) * (0.7 + 0.6 * fbm(q * 2.2 - uT * 0.1)), 0.0, 0.62) * (vTur < 2.5 ? 1.0 : 0.35);
    gl_FragColor = vec4(isik * vR.a, max(perde, pus) * vR.a);
}`;

export class AlanVfx {
    private istekler: AlanIstek[] = [];
    private nitelik: THREE.InstancedBufferAttribute[];
    private mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
    private renk = new THREE.Color();

    constructor(sahne: THREE.Scene) {
        const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
        g.index = b.index;
        g.setAttribute('position', b.attributes.position);
        this.nitelik = ['iYer', 'iOlcu', 'iRenk'].map(ad => {
            const a = new THREE.InstancedBufferAttribute(new Float32Array(KAP * 4), 4).setUsage(THREE.DynamicDrawUsage);
            g.setAttribute(ad, a);
            return a;
        });
        // Önceden çarpılmış alfa: aynı geçiş hem ışık ekler hem zemini karartır.
        this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
            vertexShader: VS, fragmentShader: FS, uniforms: { uT: { value: 0 } },
            transparent: true, depthWrite: false, side: THREE.DoubleSide,
            blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
        }));
        this.mesh.frustumCulled = false;
        this.mesh.position.y = 3;
        this.mesh.renderOrder = 2;
        sahne.add(this.mesh);
    }

    basla(): void {
        this.istekler.length = 0;
    }

    /** Dünya konumuyla eklenir; yer kalmadıysa sonraki istekler çizilmez (tehlikeler önce eklenir). */
    ekle(a: AlanIstek): void {
        if (this.istekler.length < KAP) this.istekler.push(a);
    }

    bitir(ox: number, oz: number, t: number): void {
        this.istekler.sort((a, b) => +(b.tur === ALAN.bulut) - +(a.tur === ALAN.bulut));   // bulut en altta
        const [yer, olcu, renk] = this.nitelik;
        this.istekler.forEach((a, i) => {
            this.renk.setHex(a.renk);
            yer.setXYZW(i, a.x - ox, a.z - oz, a.aci ?? 0, a.tur);
            olcu.setXYZW(i, a.r, a.r2 ?? 0, a.boy ?? 0, a.k ?? 0);
            renk.setXYZW(i, this.renk.r, this.renk.g, this.renk.b, a.guc ?? 1);
        });
        for (const a of this.nitelik) a.needsUpdate = true;
        this.mesh.geometry.instanceCount = this.istekler.length;
        this.mesh.visible = this.istekler.length > 0;
        this.mesh.material.uniforms.uT.value = t % 3600;
    }
}
