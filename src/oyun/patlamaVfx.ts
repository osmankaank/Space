// Patlamalar: ateş topu, yıldız ışığıyla aydınlanan enkaz, kıvılcım, duman, dalga cephesi ve kısa ışık.
// Ağır düşman bir an donup patlar; boss önce içine çekilir. Dalga cephesi alanVfx'te, kıvılcım ve duman havuzda çizilir.

import * as THREE from 'three';
import type { Kivilcim, KivilcimHavuzu } from '../vfx/KivilcimHavuzu';
import { parlamaAz } from '../vfx/sarsinti';
import { ALAN, type AlanVfx } from './alanVfx';

const DALGA_KAP = 96, ATES_KAP = 48, KIYMIK_KAP = 90, ISIK_ADET = 3, Y = 14;
const AYAR_ANAHTAR = 'oyun.efekt';
/** Ağır düşmanın donma, boss'un içe çekilme süresi (sn). Sahne gövdeyi bu kadar tutar. */
export const OLUM_BEKLE = { agir: 0.06, boss: 0.35 } as const;

let _efektYogunluk = (() => {
    try {
        const v = Number(localStorage.getItem(AYAR_ANAHTAR));
        return Number.isFinite(v) && v >= 0.2 && v <= 1 ? v : 1;
    } catch {
        return 1;
    }
})();

export function efektYogunlukGetir(): number {
    return _efektYogunluk;
}

export function efektYogunlukAyarla(v: number): void {
    _efektYogunluk = Math.max(0.2, Math.min(1, v));
    try { localStorage.setItem(AYAR_ANAHTAR, String(_efektYogunluk)); } catch { /* sessiz */ }
}

const rast = (a: number, b: number): number => a + Math.random() * (b - a);

// ---------------------------------------------------------------- ateş topu

const ATES_VS = /* glsl */ `
attribute vec4 iYer;    // x, y, z, yarıçap
attribute vec3 iDurum;  // ilerleme, tohum, güç
varying vec2 vP;
varying vec3 vD;
void main() {
    vP = position.xy; vD = iDurum;
    vec4 mv = viewMatrix * vec4(iYer.xyz, 1.0);
    mv.xy += position.xy * iYer.w;
    gl_Position = projectionMatrix * mv;
}`;

/** Gürültülü kabuk: sıcak beyazdan koyu kora soğur, ardında is bırakır. */
const ATES_FS = /* glsl */ `
precision highp float;
varying vec2 vP;
varying vec3 vD;
float h21(vec2 p) { p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
float gn(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { return 0.55 * gn(p) + 0.29 * gn(p * 2.2 + 5.1) + 0.16 * gn(p * 4.7 + 1.3); }
void main() {
    float k = vD.x, g = 1.0 - k, d = length(vP);
    if (d > 1.0) discard;
    vec2 s = vec2(vD.y * 17.0, vD.y * 9.0);
    float n = fbm(vP * 2.1 + s - normalize(vP + 1e-4) * k * 0.9), n2 = fbm(vP * 4.6 - s + n * 2.2);
    float on = mix(0.22, 0.82, 1.0 - g * g * g);
    float kabuk = smoothstep(on, on - 0.34, d + (n - 0.5) * 0.62);
    float isi = kabuk * (1.45 - k * 1.75) + (n2 - 0.5) * 1.15 - d * 0.35;
    vec3 c = vec3(0.55, 0.07, 0.01) * smoothstep(0.02, 0.40, isi)
           + vec3(1.0, 0.36, 0.06) * smoothstep(0.30, 0.75, isi) * 1.6
           + vec3(1.0, 0.82, 0.50) * smoothstep(0.70, 1.15, isi) * 3.2;
    c += vec3(1.0, 0.80, 0.55) * exp(-k * 16.0) * exp(-d * d * 5.0) * 5.0 * vD.z;      // ilk kareler: parlama
    float is = kabuk * smoothstep(0.0, 0.2, k) * g * 0.62;
    gl_FragColor = vec4(c * kabuk * smoothstep(1.0, 0.75, k) + c * exp(-k * 16.0) * 0.4, is);
}`;

interface Ates { x: number; z: number; y: number; r: number; t: number; omur: number; tohum: number }
interface Dalga { x: number; z: number; r: number; renk: number; guc: number; t: number; omur: number; ice: boolean }
interface Kiymik { x: number; y: number; z: number; vx: number; vy: number; vz: number; rx: number; ry: number; wx: number; wy: number; boy: number; t: number; omur: number }

/** Eğri büğrü gövde parçası: düz yüzlü, uzun. */
function kiymikGeo(tohum: number, en: number, kalin: number, boy: number): THREE.BufferGeometry {
    const g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + tohum * 19.3) * 43758.5453, k = 0.55 + 0.75 * (s - Math.floor(s));
        p.setXYZ(i, x * k * en, y * k * kalin, z * k * boy);
    }
    g.computeVertexNormals();
    return g;
}

export class PatlamaVfx {
    /** Kamerayı sarsan olay: dünya konumu, travma, ekranı büken dalganın gücü. main.ts bağlar. */
    onEtki: (x: number, z: number, travma: number, sok: number) => void = () => { /* bağlanana kadar yok */ };
    private dalgalar: Dalga[] = [];
    private atesler: Ates[] = [];
    private sirada: { t: number; is: () => void }[] = [];
    private atesMesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
    private atesYer = new THREE.InstancedBufferAttribute(new Float32Array(ATES_KAP * 4), 4).setUsage(THREE.DynamicDrawUsage);
    private atesDurum = new THREE.InstancedBufferAttribute(new Float32Array(ATES_KAP * 3), 3).setUsage(THREE.DynamicDrawUsage);
    private kiymiklar: { mesh: THREE.InstancedMesh; liste: Kiymik[] }[];
    private isiklar: { l: THREE.PointLight; x: number; z: number; t: number; omur: number; guc: number }[];
    private m4 = new THREE.Matrix4();
    private p = new THREE.Vector3();
    private q = new THREE.Quaternion();
    private s = new THREE.Vector3();
    private e = new THREE.Euler();
    private c = new THREE.Color();

    constructor(sahne: THREE.Scene, private havuz: KivilcimHavuzu) {
        const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(2, 2);
        g.index = b.index;
        g.setAttribute('position', b.attributes.position);
        g.setAttribute('iYer', this.atesYer);
        g.setAttribute('iDurum', this.atesDurum);
        this.atesMesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
            vertexShader: ATES_VS, fragmentShader: ATES_FS, transparent: true, depthWrite: false,
            blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
        }));
        this.atesMesh.frustumCulled = false;
        this.atesMesh.renderOrder = 11;
        sahne.add(this.atesMesh);

        const mat = new THREE.MeshStandardMaterial({ color: 0x565a66, metalness: 0.75, roughness: 0.48 });
        // Parça rengi 1'in üstündeyse fazlası kendi ışığıdır: patlamadan kızgın çıkar, soğuyunca metal kalır.
        mat.onBeforeCompile = s => {
            s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += max(vColor.rgb - 1.0, 0.0);');
        };
        this.kiymiklar = ([[1, 0.9, 0.16, 1.2], [2, 0.4, 0.3, 1.7], [3, 0.8, 0.5, 0.8]] as const).map(([t, en, kalin, boy]) => {
            const mesh = new THREE.InstancedMesh(kiymikGeo(t, en, kalin, boy), mat, KIYMIK_KAP);
            mesh.setColorAt(0, this.c.setRGB(1, 1, 1));
            mesh.count = 0;
            mesh.frustumCulled = false;
            sahne.add(mesh);
            return { mesh, liste: [] };
        });
        // Işık sayısı değişince bütün malzemeler yeniden derlenir; bu yüzden üçü de hep sahnede, sönükken gücü 0.
        this.isiklar = Array.from({ length: ISIK_ADET }, () => {
            const l = new THREE.PointLight(0xffa860, 0, 520, 1);
            sahne.add(l);
            return { l, x: 0, z: 0, t: 1, omur: 1, guc: 0 };
        });
    }

    // ---------------------------------------------------------------- ölüm

    olum(x: number, z: number, sinif: 'kucuk' | 'agir' | 'boss', boy: number): void {
        if (sinif === 'kucuk') {
            this.patla(x, z, boy, 1, 4, 14, 1, 90);
            this.onEtki(x, z, 0.10, 0);
        } else if (sinif === 'agir') {
            this.sonra(OLUM_BEKLE.agir, () => {
                this.patla(x, z, boy, 3, 10, 40, 5, 260);
                this.onEtki(x, z, 0.45, 0.5);
            });
        } else {
            // İçe çekilme: çevredeki köz gövdeye akar
            this.havuz.sac(this.sayi(70), () => {
                const a = rast(0, 6.283), r = rast(0.7, 1.5) * boy, v = r / OLUM_BEKLE.boss;
                return { x: x + Math.sin(a) * r, y: Y + rast(-30, 60), z: z + Math.cos(a) * r, vx: -Math.sin(a) * v, vy: 0, vz: -Math.cos(a) * v, omur: OLUM_BEKLE.boss, boy: 1.5, uzama: 0.05, surtunme: 0, renk: Math.random() < 0.5 ? 0x9a5cff : 0x5affc0, guc: 1.6, tur: 0 };
            });
            this.sonra(OLUM_BEKLE.boss, () => {
                this.patla(x, z, boy, 5, 24, 120, 14, 620);
                this.dalga(x, z, boy * 1.5, 0xb47aff, 0.9);
                this.onEtki(x, z, 1, 1);
            });
            for (const g of [0.12, 0.26, 0.42]) {
                this.sonra(OLUM_BEKLE.boss + g, () => this.patla(x + rast(-0.45, 0.45) * boy, z + rast(-0.45, 0.45) * boy, boy * 0.45, 1, 3, 12, 2, 200));
            }
        }
    }

    private sonra(t: number, is: () => void): void {
        this.sirada.push({ t, is });
    }

    private sayi(n: number): number {
        return Math.max(1, Math.round(n * _efektYogunluk));
    }

    private patla(x: number, z: number, boy: number, ates: number, kiymik: number, kivilcim: number, duman: number, isik: number): void {
        for (let i = 0; i < ates; i++) {
            if (this.atesler.length >= ATES_KAP) this.atesler.shift();
            const uz = i === 0 ? 0 : 0.34 * boy;
            this.atesler.push({ x: x + rast(-uz, uz), z: z + rast(-uz, uz), y: Y + rast(-4, 10), r: boy * (i === 0 ? 0.95 : rast(0.4, 0.7)), t: -i * 0.05, omur: 0.42 + Math.min(0.5, boy * 0.0016), tohum: Math.random() * 10 });
        }
        this.dalga(x, z, Math.max(40, boy * 0.95), 0xff9a50, 0.34 + Math.min(0.4, boy * 0.0014));

        const hiz = 60 + Math.min(200, boy * 0.7);
        for (let i = 0; i < this.sayi(kiymik); i++) {
            const { liste } = this.kiymiklar[Math.floor(Math.random() * this.kiymiklar.length)], a = rast(0, 6.283), v = hiz * rast(0.4, 1.3);
            if (liste.length >= KIYMIK_KAP) liste.shift();
            liste.push({
                x, y: Y, z, vx: Math.sin(a) * v, vy: rast(-0.2, 0.5) * hiz * 0.5, vz: Math.cos(a) * v, rx: rast(0, 6), ry: rast(0, 6), wx: rast(-7, 7), wy: rast(-7, 7),
                boy: (2 + Math.min(9, boy * 0.035)) * rast(0.5, 1.3), t: 0, omur: rast(0.8, 1.5) + Math.min(1, boy * 0.003),
            });
        }
        const yay = boy * 0.2;
        this.havuz.sac(this.sayi(kivilcim), (i): Kivilcim => {
            const a = rast(0, 6.283), v = hiz * rast(0.8, 3.2);
            return { x: x + Math.sin(a) * yay, y: Y + rast(-4, 10), z: z + Math.cos(a) * yay, vx: Math.sin(a) * v, vy: rast(-0.3, 0.6) * v, vz: Math.cos(a) * v, omur: rast(0.25, 0.75), boy: rast(0.7, 1.3), uzama: 0.04, surtunme: 2.6, renk: i % 5 === 0 ? 0xb060ff : i % 3 ? 0xffa050 : 0xfff0d0, guc: 2, tur: i % 4 === 3 ? 2 : 0 };
        });
        this.havuz.sac(this.sayi(duman), (): Kivilcim => {
            const a = rast(0, 6.283), v = rast(6, 26);
            return { x: x + rast(-yay, yay), y: Y, z: z + rast(-yay, yay), vx: Math.sin(a) * v, vy: rast(0, 14), vz: Math.cos(a) * v, omur: rast(0.9, 1.9), boy: boy * rast(0.16, 0.3), uzama: 0, surtunme: 0.9, renk: 0x2c2a30, guc: 0.5, tur: 1 };
        });

        const l = this.isiklar.reduce((a, b) => (a.guc * (1 - a.t / a.omur) < b.guc * (1 - b.t / b.omur) ? a : b));
        Object.assign(l, { x, z, t: 0, omur: 0.28 + Math.min(0.5, boy * 0.0016), guc: isik * (parlamaAz() ? 0.25 : 1) });
    }

    /** Kırılan maden kayası: madenin renginde kıymık ve taş kırığı; zincir uzadıkça çoğalır. */
    kristal(x: number, z: number, renk: number, zincir: number): void {
        this.dalga(x, z, 60 + 14 * zincir, renk, 0.4);
        this.havuz.sac(this.sayi(22 + 9 * zincir), (i): Kivilcim => {
            const a = rast(0, 6.283), v = rast(60, 210 + 18 * zincir);
            return { x, y: Y + rast(0, 16), z, vx: Math.sin(a) * v, vy: rast(10, 90), vz: Math.cos(a) * v, omur: rast(0.35, 0.95), boy: rast(0.9, 2.2), uzama: 0.03, surtunme: 2.2, renk: i % 3 === 1 ? 0x8c8074 : i % 4 ? renk : 0xffffff, guc: 1.7, tur: 0 };
        });
    }

    // ---------------------------------------------------------------- dalgalar

    /** Genişleyip sönen tek cephe (`ice`: dışarıdan merkeze çöker); kalabalıkta hepsi birlikte incelir. */
    dalga(x: number, z: number, r: number, renk: number, omur = 0.36, ice = false): void {
        if (this.dalgalar.length >= DALGA_KAP) this.dalgalar.shift();
        this.dalgalar.push({ x, z, r, renk, guc: 0.9 * _efektYogunluk, t: 0, omur, ice });
    }

    /** Patlatıcı destekleyicisi: büyüdükçe rengi ve süresi değişir (90 ve 155 br eşikleri). */
    patlatici(x: number, z: number, r: number): void {
        this.dalga(x, z, Math.max(40, r), r > 155 ? 0xb47aff : r >= 90 ? 0xffb347 : 0x5ef0d5, r > 155 ? 0.52 : r >= 90 ? 0.44 : 0.36);
    }

    // ---------------------------------------------------------------- her kare

    guncelle(dt: number, ox: number, oz: number, alan: AlanVfx): void {
        const hazir = this.sirada.filter(s => (s.t -= dt) <= 0);
        this.sirada = this.sirada.filter(s => s.t > 0);
        for (const s of hazir) s.is();

        this.dalgalar = this.dalgalar.filter(h => (h.t += dt) < h.omur);
        const incelme = Math.min(1, 14 / Math.max(1, this.dalgalar.length));
        for (const h of this.dalgalar) alan.ekle({ tur: ALAN.dalga, x: h.x, z: h.z, r: h.r, k: h.ice ? 1 - h.t / h.omur : h.t / h.omur, renk: h.renk, guc: h.guc * incelme });

        this.atesler = this.atesler.filter(a => (a.t += dt) < a.omur);
        const parlak = parlamaAz() ? 0.25 : 1;
        this.atesler.forEach((a, i) => {
            this.atesYer.setXYZW(i, a.x - ox, a.y, a.z - oz, a.t < 0 ? 0 : a.r);
            this.atesDurum.setXYZ(i, Math.max(0, a.t / a.omur), a.tohum, parlak);
        });
        this.atesYer.needsUpdate = this.atesDurum.needsUpdate = true;
        this.atesMesh.geometry.instanceCount = this.atesler.length;
        this.atesMesh.visible = this.atesler.length > 0;

        for (const k of this.kiymiklar) {
            k.liste = k.liste.filter(e => (e.t += dt) < e.omur);
            const sur = Math.exp(-0.7 * dt);
            k.liste.forEach((e, i) => {
                e.vx *= sur; e.vy *= sur; e.vz *= sur;
                e.x += e.vx * dt; e.y += e.vy * dt; e.z += e.vz * dt;
                e.rx += e.wx * dt; e.ry += e.wy * dt;
                const o = e.t / e.omur, boy = e.boy * Math.min(1, (1 - o) * 4), kor = Math.exp(-e.t * 3.4);
                this.m4.compose(this.p.set(e.x - ox, e.y, e.z - oz), this.q.setFromEuler(this.e.set(e.rx, e.ry, 0)), this.s.setScalar(boy));
                k.mesh.setMatrixAt(i, this.m4);
                k.mesh.setColorAt(i, this.c.setRGB(1 + 5 * kor, 1 + 1.7 * kor, 1 + 0.3 * kor));
            });
            k.mesh.count = k.liste.length;
            k.mesh.instanceMatrix.needsUpdate = true;
            k.mesh.instanceColor!.needsUpdate = true;
        }

        for (const l of this.isiklar) {
            l.t = Math.min(l.omur, l.t + dt);
            const g = 1 - l.t / l.omur;
            l.l.intensity = l.guc * g * g;
            l.l.position.set(l.x - ox, 46, l.z - oz);
        }
    }
}
