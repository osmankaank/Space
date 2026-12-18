// Uzayın arkası: karanlık bulutsu, üç katman yıldız, oyun düzleminde hareket tozu.
// Bulutsu sistem başına bir kez dokuya pişer, karede yalnız örneklenir. Bulutsu ve yıldızlar ekran
// uzayında durur (kamera yakınlığı onları büyütmez); hepsi geminin dünya konumuyla kayar.

import * as THREE from 'three';
import type { Bolge } from '../../shared/oyun/galaksi';
import { SISTEM_YARICAPI, YILDIZLAR, type StarType } from '../../shared/oyun/sistem';

type Uclu = [number, number, number];
/** Doğrusal renkler: en karanlık yer, iki bulut rengi, sıcak toz. */
export interface UzayPalet { taban: Uclu; ana: Uclu; ikinci: Uclu; toz: Uclu; yogunluk: number }

const BULUT: Record<Bolge, [Uclu, Uclu]> = {
    yol: [[0.010, 0.026, 0.058], [0.026, 0.020, 0.052]],
    yabani: [[0.008, 0.030, 0.034], [0.010, 0.022, 0.046]],
    kol: [[0.024, 0.020, 0.056], [0.010, 0.028, 0.050]],
    cekirdek: [[0.040, 0.022, 0.034], [0.042, 0.028, 0.016]],
    bosluk: [[0.005, 0.013, 0.029], [0.013, 0.010, 0.026]],
};
const YILDIZ_PAYI = 0.12;

const parlaklik = (c: Uclu): number => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;

export function uzayPaleti(yildiz: StarType, bolge: Bolge): UzayPalet {
    const isik = new THREE.Color((YILDIZLAR.find(y => y.kind === yildiz) ?? YILDIZLAR[0]).isik).toArray() as Uclu;
    // Yıldızın rengi karışır, parlaklığı değil: bulutsu hiçbir yıldızda aydınlanmaz.
    const boya = (c: Uclu): Uclu => {
        const k = parlaklik(c) / Math.max(1e-4, parlaklik(isik));
        return c.map((v, i) => v + (isik[i] * k - v) * YILDIZ_PAYI) as Uclu;
    };
    const [ana, ikinci] = BULUT[bolge];
    return { taban: [0.0016, 0.0021, 0.0036], ana: boya(ana), ikinci: boya(ikinci), toz: boya([0.040, 0.022, 0.020]), yogunluk: 0.9 };
}

// ---------------------------------------------------------------- bulutsu

const BULUT_BOY = 1536;
/** Dokunun gürültü uzayındaki kenarı ve ekran yüksekliğine düşen parçası. */
const BULUT_EN = 4.4, GORUNEN = 1.7;
/** Arka planın payı (doğrusal): ekrandaki parlaklığı yarıya indirir. Gemileri aydınlatan uzay ışığı (isik.ts) değişmez. */
const SONUK = 0.50;

const DORTGEN_VS = /* glsl */ `
varying vec2 v;
void main() { v = position.xy; gl_Position = vec4(position.xy, 1.0, 1.0); }`;

const PISIR_FS = /* glsl */ `
varying vec2 v;
uniform vec2 uYer;
uniform vec3 uTaban, uAna, uIkinci, uToz;
uniform float uYog;
float h21(vec2 p) { p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
float gn(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
    float s = 0.0, a = 0.5;
    mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
    for (int i = 0; i < 6; i++) { s += a * gn(p); p = m * p; a *= 0.5; }
    return s;
}
void main() {
    vec2 p = v * ${(BULUT_EN / 2).toFixed(2)} + uYer;
    vec2 w = vec2(fbm(p * 1.1 + 3.0), fbm(p * 1.1 + 9.7));
    float buyuk = fbm(p * 1.3 + w * 1.6);
    float ince = fbm(p * 2.7 - w * 1.1 + 17.0);
    float serit = smoothstep(0.38, 0.72, fbm(p * 1.9 + w * 2.2 + 31.0));   // koyu toz şeritleri
    vec3 c = uTaban;
    c += uAna * smoothstep(0.42, 0.82, buyuk) * (0.45 + 0.8 * ince) * uYog;
    c += uIkinci * smoothstep(0.5, 0.85, ince) * 0.42 * uYog;
    c += uToz * smoothstep(0.55, 0.9, fbm(p * 1.6 + w + 51.0)) * 0.36 * uYog;
    gl_FragColor = vec4(c * (1.0 - serit * 0.62), 1.0);
}`;

const BULUT_FS = /* glsl */ `
varying vec2 v;
uniform sampler2D tBulut;
uniform vec2 uKay;
uniform float uEn;
void main() { gl_FragColor = vec4(texture2D(tBulut, 0.5 + uKay + v * vec2(uEn, 1.0) * ${(GORUNEN / BULUT_EN / 2).toFixed(4)}).rgb * ${SONUK.toFixed(2)}, 1.0); }`;

// ---------------------------------------------------------------- yıldızlar

const YILDIZ_VS = /* glsl */ `
attribute vec4 renk;
uniform vec2 uKay;
uniform float uEn, uBoy, uUza;
varying vec4 vR;
void main() {
    // Karo ekrandan biraz büyük: sarma kenarın dışında olur.
    vec2 karo = vec2(max(uEn, 1.0), 1.0) * 1.08;
    vec2 p = mod(position.xy * karo - uKay, karo) - karo * 0.5;
    gl_Position = vec4(p.x * 2.0 / uEn, p.y * 2.0, 1.0, 1.0);
    vR = vec4(renk.rgb, renk.a / sqrt(uUza));
    gl_PointSize = uBoy * (1.0 + min(renk.a, 2.0) * 0.9) * uUza;
}`;

const YILDIZ_FS = /* glsl */ `
varying vec4 vR;
uniform vec2 uYon;
uniform float uUza;
void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    vec2 q = vec2(dot(p, uYon), dot(p, vec2(-uYon.y, uYon.x)) * uUza);
    gl_FragColor = vec4(vR.rgb * vR.a * exp(-dot(q, q) * 4.5), 1.0);
}`;

/** [adet, boy px, parlaklık, paralaks (oyun düzlemine göre), hızlı uçuşta uzama] */
const KATMANLAR = [
    [1700, 1.15, 0.50, 0.012, 6],
    [380, 1.5, 0.85, 0.035, 9],
    [34, 2.1, 1.5, 0.08, 12],
] as const;
/** Olağan yakınlıkta ekran yüksekliğine düşen dünya birimi (paralaksın ölçüsü). */
const EKRAN_BR = 560;

// ---------------------------------------------------------------- hareket tozu

const TOZ_ADET = 760, TOZ_KARO = 2600;
const TOZ_VS = /* glsl */ `
attribute float kuyruk;
uniform vec2 uYer;
uniform vec2 uIz;
varying float vA;
void main() {
    vec3 p = position;
    p.xz = mod(p.xz - uYer, ${TOZ_KARO.toFixed(1)}) - ${(TOZ_KARO / 2).toFixed(1)};
    vA = (1.0 - kuyruk) * (1.0 - smoothstep(${(TOZ_KARO * 0.34).toFixed(1)}, ${(TOZ_KARO * 0.5).toFixed(1)}, length(p.xz)));
    p.xz -= uIz * kuyruk;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const TOZ_FS = /* glsl */ `
uniform float uOp;
varying float vA;
void main() { gl_FragColor = vec4(vec3(0.42, 0.54, 0.72) * vA * uOp, 1.0); }`;

const PARILTI = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const;

export class UzayArka {
    /** Oyun sahnesine eklenir: geminin çevresinde asılı ince toz, hızla çizgiye döner. */
    readonly toz: THREE.LineSegments<THREE.BufferGeometry, THREE.ShaderMaterial>;
    private sahne = new THREE.Scene();
    private bulutMat: THREE.ShaderMaterial;
    private yildizMat: THREE.ShaderMaterial[] = [];
    private hedef = new THREE.WebGLRenderTarget(BULUT_BOY, BULUT_BOY, {
        type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.MirroredRepeatWrapping, wrapT: THREE.MirroredRepeatWrapping,
    });
    private pisirme = new THREE.Scene();
    private pisirMat: THREE.ShaderMaterial;
    private pisecek = false;
    private boy = new THREE.Vector2();

    constructor() {
        const dortgen = (vs: string, fs: string, uniforms: Record<string, THREE.IUniform>, s: THREE.Scene): THREE.ShaderMaterial => {
            const m = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false });
            const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
            q.frustumCulled = false;
            s.add(q);
            return m;
        };
        this.pisirMat = dortgen(DORTGEN_VS, PISIR_FS, {
            uYer: { value: new THREE.Vector2() }, uYog: { value: 0 },
            uTaban: { value: new THREE.Vector3() }, uAna: { value: new THREE.Vector3() },
            uIkinci: { value: new THREE.Vector3() }, uToz: { value: new THREE.Vector3() },
        }, this.pisirme);
        this.bulutMat = dortgen(DORTGEN_VS, BULUT_FS, {
            tBulut: { value: this.hedef.texture }, uKay: { value: new THREE.Vector2() }, uEn: { value: 1 },
        }, this.sahne);

        for (const [adet, , parlak] of KATMANLAR) {
            const yer = new Float32Array(adet * 3), renk = new Float32Array(adet * 4);
            for (let i = 0; i < adet; i++) {
                yer.set([Math.random(), Math.random(), 0], i * 3);
                const mavi = Math.random() < 0.7;
                renk.set([mavi ? 0.82 : 1, mavi ? 0.9 : 0.86, mavi ? 1 : 0.68, (0.1 + Math.random() ** 7 * 2.6) * parlak], i * 4);
            }
            const g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.BufferAttribute(yer, 3));
            g.setAttribute('renk', new THREE.BufferAttribute(renk, 4));
            const m = new THREE.ShaderMaterial({
                ...PARILTI, depthTest: false, vertexShader: YILDIZ_VS, fragmentShader: YILDIZ_FS,
                uniforms: {
                    uKay: { value: new THREE.Vector2() }, uEn: { value: 1 }, uBoy: { value: 1 },
                    uUza: { value: 1 }, uYon: { value: new THREE.Vector2(1, 0) },
                },
            });
            const p = new THREE.Points(g, m);
            p.frustumCulled = false;
            this.sahne.add(p);
            this.yildizMat.push(m);
        }

        const yer = new Float32Array(TOZ_ADET * 6), kuyruk = new Float32Array(TOZ_ADET * 2);
        for (let i = 0; i < TOZ_ADET; i++) {
            const n = [Math.random() * TOZ_KARO, -220 + Math.random() * 340, Math.random() * TOZ_KARO];
            yer.set([...n, ...n], i * 6);
            kuyruk[i * 2 + 1] = 1;
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(yer, 3));
        g.setAttribute('kuyruk', new THREE.BufferAttribute(kuyruk, 1));
        this.toz = new THREE.LineSegments(g, new THREE.ShaderMaterial({
            ...PARILTI, vertexShader: TOZ_VS, fragmentShader: TOZ_FS,
            uniforms: { uYer: { value: new THREE.Vector2() }, uIz: { value: new THREE.Vector2() }, uOp: { value: 0 } },
        }));
        this.toz.frustumCulled = false;
    }

    /** Sistem değişti: bulutsu yeni tohum ve paletle, sıradaki çizimde bir kez pişer. */
    kur(tohum: number, p: UzayPalet): void {
        const u = this.pisirMat.uniforms;
        u.uYer.value.set((tohum % 997) * 0.37, (tohum % 1013) * 0.29);
        u.uTaban.value.fromArray(p.taban);
        u.uAna.value.fromArray(p.ana);
        u.uIkinci.value.fromArray(p.ikinci);
        u.uToz.value.fromArray(p.toz);
        u.uYog.value = p.yogunluk;
        this.pisecek = true;
    }

    guncelle(ox: number, oz: number, vx: number, vz: number, ftl: number): void {
        // Bulutsu bütün sistem boyunca bir pencere kadar kayar, dokunun dışına çıkmaz.
        const yol = 0.5 - GORUNEN / BULUT_EN / 2;
        (this.bulutMat.uniforms.uKay.value as THREE.Vector2).set(
            THREE.MathUtils.clamp(ox / SISTEM_YARICAPI, -1, 1) * yol * 0.4,
            -THREE.MathUtils.clamp(oz / SISTEM_YARICAPI, -1, 1) * yol,
        );

        const hiz = Math.hypot(vx, vz);
        this.yildizMat.forEach((m, i) => {
            const [, , , paralaks, uzama] = KATMANLAR[i];
            const u = m.uniforms, k = paralaks / EKRAN_BR, en = Math.max(u.uEn.value, 1) * 1.08;
            // Sarma burada, çift duyarlıkta: 260.000 br uzakta da yıldız titremez.
            (u.uKay.value as THREE.Vector2).set((ox * k) % en, (-oz * k) % 1.08);
            u.uUza.value = 1 + ftl * uzama;
            if (hiz > 1) (u.uYon.value as THREE.Vector2).set(vx / hiz, vz / hiz);
        });

        const t = this.toz.material.uniforms;
        (t.uYer.value as THREE.Vector2).set(ox % TOZ_KARO, oz % TOZ_KARO);
        const boy = THREE.MathUtils.clamp(hiz * 0.05, 1.5, 70) / Math.max(1, hiz);
        (t.uIz.value as THREE.Vector2).set(hiz > 1 ? vx * boy : 1.5, vz * boy);
        // Hızlı uçuşta kamera uzaklaşır, tozun yerini yıldız çizgileri alır.
        t.uOp.value = (0.03 + 0.045 * Math.min(1, hiz / 350)) * Math.max(0, 1 - ftl * 2.5);
        this.toz.visible = t.uOp.value > 0;
    }

    ciz(r: THREE.WebGLRenderer, kamera: THREE.PerspectiveCamera): void {
        if (this.pisecek) {
            this.pisecek = false;
            const eski = r.getRenderTarget();
            r.setRenderTarget(this.hedef);
            r.render(this.pisirme, kamera);
            r.setRenderTarget(eski);
        }
        const olcek = r.getDrawingBufferSize(this.boy).y / 900;
        this.bulutMat.uniforms.uEn.value = kamera.aspect;
        this.yildizMat.forEach((m, i) => { m.uniforms.uEn.value = kamera.aspect; m.uniforms.uBoy.value = KATMANLAR[i][1] * olcek; });
        r.render(this.sahne, kamera);
    }
}
