// Galaksi haritası penceresi (H, §5): Samanyolu'nun bütün sistemleri, Kervan Yolu ve hanlar.
// Sistemler ortak üreticiden gelir (shared/oyun/galaksi); bu pencere yalnızca gösterir.
//
// Arkadan öne: uzak gökyüzü (yıldızlar, başka galaksiler) → galaksi düzlemindeki ızgara → ışıma
// (sistemlerin yumuşak, renkli parıltısı) → yıldızlardan düzleme inen ince çizgiler → keskin yıldızlar
// → toz şeritleri → Kervan Yolu ve hanlar. Uzaktan galaksi resim gibi görünür; yaklaştıkça ışıma ve toz
// söner, tek tek yıldızlar, çizgiler ve ince ızgara öne çıkar (Elite'in galaksi haritası gibi).
// Kendi WebGL tuvali var: ilk açılışta kurulur, yalnızca görüntü değişince çizer.
// G2: bir sisteme tıklanınca rota çizilir; "Sıçra" (ya da oyunda J) rotadaki sıradaki sisteme sıçrar.

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Line2 } from 'three/examples/jsm/lines/Line2.js';
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { BOLGE_ADI, GK, HANLAR, YOL, YOL_DUSMUS, bukulme, galaksi, kolEni, kolNoktasi, obek, rota, rotaYakiti, sistemBul, sistemKodu, uzaklik, zenginlik, type Sistem } from '../../../shared/oyun/galaksi';
import { zarci } from '../../../shared/oyun/sistem';
import { YILDIZLAR } from '../../../shared/oyun/sistem';
import type { PilotSatiri } from '../../../shared/oyun/ag';
import type { Pencere } from './pencere';

/** 1 birim = 1000 ışık yılı. */
const OLCEK = 1 / 1000;
const EN = 800, BOY = 500;
const YOL_RENK = '#ffe2a8', DUSMUS_RENK = '#b86bff', ROTA_RENK = '#7dffb0', YAKITSIZ_RENK = '#ffa23a';
const TEHLIKE_HEX = ['#4fdc7a', '#b8e04a', '#ffd24a', '#ff9a2e', '#ff4d5e'];
const YILDIZ = new Map(YILDIZLAR.map(y => [y.kind, y]));
const sayi = (v: number) => Math.round(v).toLocaleString('tr-TR');
const yumusak = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Renkler sRGB olarak gider (gölgelendiriciler dönüştürmez): yazılan renk ekranda aynen görünür. */
function rgb(hex: number | string, a: Float32Array, o: number, k = 1): void {
    const h = typeof hex === 'string' ? parseInt(hex.slice(1), 16) : hex;
    a[o] = (h >> 16 & 255) / 255 * k; a[o + 1] = (h >> 8 & 255) / 255 * k; a[o + 2] = (h & 255) / 255 * k;
}
const TEHLIKE_RGB = TEHLIKE_HEX.map(h => { const a = new Float32Array(3); rgb(h, a, 0); return a; });
function tehlikeRengi(t: number, a: Float32Array, o: number): void {
    const i = Math.min(3, Math.floor(t - 1)), f = Math.min(1, t - 1 - i);
    for (let k = 0; k < 3; k++) a[o + k] = TEHLIKE_RGB[i][k] + (TEHLIKE_RGB[i + 1][k] - TEHLIKE_RGB[i][k]) * f;
}

// ---------------------------------------------------------------- gölgelendiriciler

/** Uzaktan yıldızların yalnızca %20'si görünür (taslaktaki gibi seyrek); yaklaştıkça sira'sı küçükten büyüğe hepsi belirir. */
const GORUNUR = /* glsl */ `
    float yak = 1.0 - smoothstep(12.0, 95.0, uMesafe);
    float kesir = mix(0.2, 1.0, yak);
    float a = 1.0 - smoothstep(kesir * 0.7, kesir, sira);`;

/** Keskin yıldız: uzaktan tek piksel ve bölge renginde; yaklaştıkça kendi rengine döner, parlaklar hale ve dört ışın kazanır.
 *  sira: yıldızın rastgele sırası (kaçıncı belireceği). */
const YILDIZ_VS = /* glsl */ `
attribute vec3 renk;
attribute vec3 tonu;
attribute vec3 trenk;
attribute float boy;
attribute float parlak;
attribute float sira;
uniform float uTehlike;
uniform float uPiksel;
uniform float uMesafe;
varying vec3 vRenk;
varying float vBoy;
varying float vParlak;
void main() {${GORUNUR}
    if (a <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float px = boy * uPiksel / -mv.z;
    gl_PointSize = clamp(px, 1.0, 30.0);
    vBoy = gl_PointSize;
    vRenk = mix(mix(tonu, renk, yak), trenk, uTehlike);
    vParlak = parlak * a * clamp(px * 2.5, 0.4, 1.0) * mix(0.9, 1.25, yak);
}`;
const YILDIZ_FS = /* glsl */ `
varying vec3 vRenk;
varying float vBoy;
varying float vParlak;
void main() {
    vec2 p = (gl_PointCoord - 0.5) * vBoy;
    float r = length(p);
    float kenar = 1.0 - smoothstep(0.3, 0.5, max(abs(p.x), abs(p.y)) / vBoy);   // karenin kenarında iz kalmasın
    float cekirdek = 1.0 - smoothstep(0.4, 1.3, r);
    float hale = exp(-r * 6.0 / vBoy) * 0.35 * smoothstep(3.0, 9.0, vBoy);
    float isin = (exp(-abs(p.x) * 1.3) * exp(-abs(p.y) * 6.0 / vBoy) + exp(-abs(p.y) * 1.3) * exp(-abs(p.x) * 6.0 / vBoy))
        * 0.5 * smoothstep(12.0, 24.0, vBoy);
    float a = (cekirdek + (hale + isin) * kenar) * vParlak;
    if (a < 0.004) discard;
    gl_FragColor = vec4(mix(vRenk, vec3(1.0), cekirdek * 0.45 * smoothstep(2.0, 6.0, vBoy)) * a, 1.0);
}`;

/** Işıma: sistemlerin %40'ının ~2200 ışık yıllık yumuşak parıltısı; üst üste binince galaksinin renkli bulutu olur. */
const ISIMA_VS = /* glsl */ `
attribute vec3 tonu;
attribute vec3 trenk;
attribute float sira;
uniform float uTehlike;
uniform float uPiksel;
uniform float uIsima;
varying vec3 vRenk;
void main() {
    if (sira > 0.4) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = min(2.2 * uPiksel / -mv.z, 200.0);
    float l = dot(tonu, vec3(0.3, 0.59, 0.11));
    vRenk = mix(max(mix(vec3(l), tonu, 1.7), 0.0), trenk, uTehlike) * uIsima;   // bulut, yıldızlardan daha doygun renkte
}`;
const ISIMA_FS = /* glsl */ `
varying vec3 vRenk;
void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float d = dot(p, p);
    if (d > 1.0) discard;
    gl_FragColor = vec4(vRenk * exp(-d * 3.0), 1.0);
}`;

/** Toz: kolların iç kenarında koyu, kesik şeritler (normal karıştırma: altındaki ışımayı ve yıldızları karartır).
 *  Yandan bakınca çok bulut üst üste biner: kara şerit olmasın diye eğik bakışta incelir. */
const TOZ_VS = /* glsl */ `
attribute float koyu;
uniform float uPiksel;
uniform float uToz;
varying float vA;
void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = min(2.0 * uPiksel / -mv.z, 220.0);
    float dik = abs(normalize(position - cameraPosition).y);
    vA = koyu * uToz * mix(0.25, 1.0, dik * dik);
}`;
const TOZ_FS = /* glsl */ `
varying float vA;
void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float d = dot(p, p);
    if (d > 1.0) discard;
    gl_FragColor = vec4(0.06, 0.03, 0.015, vA * exp(-d * 3.5));
}`;

/** Yıldızdan galaksi düzlemine (y = 0) inen ince çizgi: yalnızca yakından, bakılan yerin çevresinde, görünen yıldızlarda. */
const CIZGI_VS = /* glsl */ `
attribute float uc;
attribute float sira;
uniform vec3 uOdak;
uniform float uMesafe;
varying float vA;
void main() {${GORUNUR}
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    float yaricap = 0.3 * uMesafe;
    float d = distance(position.xz, uOdak.xz);
    vA = a * (1.0 - smoothstep(0.4 * yaricap, yaricap, d)) * (1.0 - smoothstep(25.0, 50.0, uMesafe)) * mix(0.05, 0.3, uc);
}`;
const CIZGI_FS = /* glsl */ `
uniform vec3 uRenk;
varying float vA;
void main() { gl_FragColor = vec4(uRenk * vA, 1.0); }`;

/** Galaksi düzleminde ızgara: kalın çizgi bir sektör (5000 ışık yılı), yaklaşınca ince çizgi bir hücre (500). */
const IZGARA_VS = /* glsl */ `
varying vec2 vXZ;
void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vXZ = w.xz;
    gl_Position = projectionMatrix * viewMatrix * w;
}`;
const IZGARA_FS = /* glsl */ `
uniform float uMesafe;
uniform vec3 uRenk;
varying vec2 vXZ;
float cizgi(vec2 p, float s) {
    vec2 q = p / s;
    vec2 g = abs(fract(q - 0.5) - 0.5) / fwidth(q);
    return 1.0 - min(min(g.x, g.y), 1.0);
}
void main() {
    float kenar = 1.0 - smoothstep(44.0, 64.0, length(vXZ));
    float ana = cizgi(vXZ, 5.0) * 0.14;
    float ince = cizgi(vXZ, 0.5) * 0.12 * (1.0 - smoothstep(6.0, 24.0, uMesafe));
    gl_FragColor = vec4(uRenk * (ana + ince) * kenar, 1.0);
}`;

/** Uzak gökyüzünün yıldızları: kameraya göre sabit piksel boyu. */
const GOK_VS = /* glsl */ `
attribute float boy;
attribute vec3 renk;
uniform float uPr;
varying vec3 vRenk;
varying float vBoy;
void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = boy * uPr;
    vBoy = gl_PointSize;
    vRenk = renk;
}`;
const GOK_FS = /* glsl */ `
varying vec3 vRenk;
varying float vBoy;
void main() {
    float r = length((gl_PointCoord - 0.5) * vBoy);
    gl_FragColor = vec4(vRenk * (1.0 - smoothstep(0.3, 1.1, r) + exp(-r * 2.0) * 0.2), 1.0);
}`;

// ---------------------------------------------------------------- dokular ve katmanlar

/** Siyah zemine toplamalı çizim: saydamlık yerine renk koyulaşır (toplamalı karıştırmada sorunsuz). */
function tuvalDokusu(boyut: number, ciz: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = c.height = boyut;
    const g = c.getContext('2d')!;
    g.fillStyle = '#000';
    g.fillRect(0, 0, boyut, boyut);
    g.globalCompositeOperation = 'lighter';
    ciz(g);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
}

function leke(g: CanvasRenderingContext2D, x: number, y: number, r: number, renk: string, a: number): void {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${renk},${a})`);
    gr.addColorStop(1, `rgba(${renk},0)`);
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Arka planda uzak galaksiler ve yıldızlar (kameraya bağlı: hep sonsuzda durur). */
function gokyuzu(uPr: { value: number }): THREE.Group {
    const grup = new THREE.Group(), z = zarci(20261209);
    const N = 4500, poz = new Float32Array(N * 3), renk = new Float32Array(N * 3), boy = new Float32Array(N);
    const RENKLER = [0xffffff, 0xcfe0ff, 0xffe7c4, 0xffd0a0, 0xbcd2ff];
    for (let i = 0; i < N; i++) {
        const u = z() * 2 - 1, t = z() * Math.PI * 2, s = Math.sqrt(1 - u * u), m = z();
        poz[i * 3] = s * Math.cos(t) * 900; poz[i * 3 + 1] = u * 900; poz[i * 3 + 2] = s * Math.sin(t) * 900;
        rgb(RENKLER[Math.floor(z() * RENKLER.length)], renk, i * 3, 0.1 + 0.9 * m ** 3);
        boy[i] = 1.2 + 2.2 * m ** 8;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(poz, 3));
    geo.setAttribute('renk', new THREE.BufferAttribute(renk, 3));
    geo.setAttribute('boy', new THREE.BufferAttribute(boy, 1));
    const yildizlar = new THREE.Points(geo, new THREE.ShaderMaterial({ vertexShader: GOK_VS, fragmentShader: GOK_FS, uniforms: { uPr },
        transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }));
    yildizlar.renderOrder = -10;
    grup.add(yildizlar);
    for (let i = 0; i < 24; i++) {
        const sarmal = z() < 0.65, sicak = z() < 0.5 ? '255,225,185' : '215,228,255', donus = 3 + z() * 2.5;
        const doku = tuvalDokusu(128, g => {
            leke(g, 64, 64, sarmal ? 20 : 58, sicak, 0.9);
            if (sarmal) for (let kol = 0; kol < 2; kol++) for (let k = 0; k < 70; k++) {
                const t = k / 70, a = t * donus + kol * Math.PI, r = 5 + t * 52;
                leke(g, 64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 7 - t * 4, '170,195,255', 0.28 * (1 - t));
            }
        });
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: doku, transparent: true, depthTest: false, depthWrite: false,
            blending: THREE.AdditiveBlending, opacity: 0.5 + 0.5 * z(), rotation: z() * Math.PI * 2 }));
        const u = z() * 2 - 1, t = z() * Math.PI * 2, s = Math.sqrt(1 - u * u), b = 20 + 60 * z() ** 2;
        sp.position.set(s * Math.cos(t) * 850, u * 850, s * Math.sin(t) * 850);
        sp.scale.set(b, b * (0.25 + 0.75 * z()), 1);   // eğik duran galaksiler elips görünür
        sp.renderOrder = -10;
        grup.add(sp);
    }
    return grup;
}

/** Toz şeritleri: iki ana kolun iç kenarı boyunca; yer yer kopuk, koyuluğu yavaşça değişen (kesik çizgi gibi durmasın). */
function tozGeometrisi(): THREE.BufferGeometry {
    const z = zarci(4242), poz: number[] = [], koyu: number[] = [];
    for (let i = 0; i < 5000; i++) {
        const rk = 0.3 + (GK.KOL_SON - 0.3) * z(), w = kolEni(rk);
        const p = kolNoktasi(i % 2, rk, -w * (0.8 + 0.4 * (z() - 0.5)));
        if (obek(p.x + 999, p.z) < 0.42) continue;
        poz.push(p.x * OLCEK, bukulme(p.x, p.z) * OLCEK + (z() - 0.5) * 0.5, p.z * OLCEK);
        koyu.push((0.15 + 0.85 * yumusak(0.3, 0.7, obek(p.x * 2.5 + 555, p.z * 2.5))) * (0.6 + 0.4 * z()));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(poz, 3));
    geo.setAttribute('koyu', new THREE.Float32BufferAttribute(koyu, 1));
    return geo;
}

/** Bölge rengi (uzaktan bakınca yıldızın ve ışımanın rengi): çekirdek sıcak beyaz, iç disk turuncu-kahve ile Çöküş moru,
 *  kollar soluk mavi, öbeklerde pembe doğum bulutları, dış kenar mavi-mor, kollar arası sönük. */
function ton(s: Sistem, a: Float32Array, o: number): void {
    const r = Math.hypot(s.x, s.z) / GK.R, u = (s.tohum & 1023) / 1023;
    const hex = r < 0.14 ? (u < 0.6 ? 0xffd9a8 : u < 0.85 ? 0xffeccc : 0xb7a4ff)
        : r < 0.34 ? (u < 0.45 ? 0xffc48a : u < 0.75 ? 0xb7a4ff : 0xe8d4ff)
        : s.bolge === 'bosluk' ? (u < 0.5 ? 0x8a7a8a : 0x6d7898)
        : u < 0.08 && obek(s.x, s.z) > 0.55 ? 0xff9ec4
        : r > 0.82 ? (u < 0.5 ? 0x9db6ff : 0xa99cff)
        : u < 0.5 ? 0xd6e2ff : u < 0.9 ? 0x9db6ff : 0xffe0b8;
    rgb(hex, a, o);
}

/** Oyunla bağ: bulunduğum yer, sıçrama niyeti, süren hazırlık. */
export interface GalaksiBag {
    burasi(): string | null;
    /** null: hazırlığı kes. */
    sicra(kod: string | null): void;
    /** Hazırlanılan sıçramanın hedefi. */
    hazirlik(): string | null;
    /** Öbür çevrimiçi pilotlar (ben hariç). */
    pilotlar(): PilotSatiri[];
    /** Takip ettiğim pilot. */
    takip(): string | null;
    /** Yakıt (G3); galakside değilsem null. */
    yakit(): number | null;
    /** Hikâye hedefinin yer kodu (H3); yoksa null. */
    hikaye(): string | null;
}

/** Ganimet noktaları 1-3: yoldan uzaklaştıkça artar (G3). */
export const ganimetNokta = (s: Sistem) => 1 + Math.round(2 * zenginlik(s));

export class GalaksiPenceresi {
    /** Seçilen hedef ve oraya rota (bulunduğum yer dahil); yol yoksa rota null. */
    hedef: Sistem | null = null;
    rota: Sistem[] | null = null;
    private burasiKod: string | null = null;
    /** Rota: deponun yettiği kısım yeşil, sonrası turuncu (yolda yıldız yakınında dolmak gerek). */
    private rotaCizgi: Line2[] = [];
    private yeterCizilen = -1;
    private ilkAcilis = true;
    private hedefEl!: HTMLElement;
    private buradaEl!: HTMLElement;
    private hikayeEl!: HTMLElement;
    /** Pilot işaretleri (sistem başına bir tane, adlar yan yana). */
    private pilotEl: HTMLElement[] = [];
    private pilotImza = '';
    /** Takip ettiğim pilotun en son görülen yeri: değişince rota oraya çizilir. */
    private liderYer: string | null = null;
    private altEl!: HTMLElement;
    private basilan: { x: number; y: number } | null = null;
    private kurulu = false;
    private donuyor = false;
    private r!: THREE.WebGLRenderer;
    private kontrol!: OrbitControls;
    private tuval!: HTMLCanvasElement;
    private ipucuEl!: HTMLElement;
    private secimEl!: HTMLElement;
    private cokusEl!: HTMLElement;
    private hanEl: HTMLElement[] = [];
    private hanEkran: ([number, number] | null)[] = [];
    private hanSon = new Float32Array(HANLAR.length * 2).fill(-9999);
    private pilotGrup = new Map<string, PilotSatiri[]>();
    private liste: Sistem[] = [];
    private poz = new Float32Array(0);
    private sira = new Float32Array(0);
    private pr = 0;
    private tuvalRect: DOMRect | null = null;
    private sonHareket = 0;
    private sonSec = 0;
    private fare: PointerEvent | null = null;
    /** Görüntü değişti (yeniden çiz) / fare oynadı (yalnızca imleç altını yeniden bul). */
    private kirli = true;
    private fareOynadi = false;
    private readonly sahne = new THREE.Scene();
    private readonly kamera = new THREE.PerspectiveCamera(45, EN / BOY, 0.1, 2000);
    private readonly vp = new THREE.Matrix4();
    /** Gölgelendiricilerin ortak ayarları (aynı nesneler paylaşılır). */
    private readonly U = {
        uTehlike: { value: 0 }, uPiksel: { value: 1 }, uMesafe: { value: 110 }, uOdak: { value: new THREE.Vector3() },
        uIsima: { value: 0.035 }, uToz: { value: 0.3 }, uPr: { value: 1 },
    };
    private katman!: { isima: THREE.Points; toz: THREE.Points; leke: THREE.Sprite; cizgiler: THREE.LineSegments; gok: THREE.Group };

    constructor(private p: Pencere, private olcek: () => number, private bag: GalaksiBag) {}

    /** Pencere açılınca: ilk seferde kurar, çizimi başlatır (kapanınca kendiliğinden durur). */
    ac(): void {
        if (!this.kurulu) this.kur();
        // Elite gibi: harita ilk açılışta bulunduğun yerde açılır (Sıfırla bütün galaksiyi gösterir).
        const b = this.ilkAcilis ? sistemBul(this.bag.burasi() ?? '') : null;
        if (b) {
            this.ilkAcilis = false;
            this.kontrol.target.set(b.x * OLCEK, b.y * OLCEK, b.z * OLCEK);
            this.kamera.position.set(b.x * OLCEK, b.y * OLCEK + 34, b.z * OLCEK + 22);
        }
        this.kirli = true;
        this.tuvalRect = this.tuval.getBoundingClientRect();
        this.altYaz();
        if (!this.donuyor) { this.donuyor = true; requestAnimationFrame(this.kare); }
    }

    /** Oyundan ~15 Hz: yer değiştiyse rota ilerler ya da yeniden hesaplanır. */
    guncelle(): void {
        const kod = this.bag.burasi();
        if (kod !== this.burasiKod) {
            this.burasiKod = kod;
            const r = this.rota;
            if (this.hedef && kod === this.hedef.kod) { this.hedef = null; this.rota = null; }
            else if (r && r[1]?.kod === kod) r.shift();
            else if (this.hedef) this.hedefSec(this.hedef);
            this.rotaCiz();
            this.kirli = true;
        }
        // Takip ettiğim pilot başka bir sistemdeyse rota onun yanına çizilir (yeri değiştikçe).
        const lider = this.bag.pilotlar().find(r => r[0] === this.bag.takip());
        const ly = lider ? sistemKodu(lider[2]) : null;
        if (ly !== this.liderYer) {
            this.liderYer = ly;
            if (ly && ly !== kod && ly !== this.hedef?.kod) this.hedefSec(sistemBul(ly));
        }
        const imza = this.bag.pilotlar().map(r => r[0] + r[2] + r[3]).join() + this.bag.takip();
        if (imza !== this.pilotImza) { this.pilotImza = imza; this.kirli = true; }
        // Yıldız yakınında yakıt doldukça rotanın yeşil kısmı uzar.
        if ((this.yakitHesabi()?.yeter ?? -1) !== this.yeterCizilen) { this.rotaCiz(); this.kirli = true; }
        if (this.p.acik) this.altYaz();
    }

    /** Hedef seç (null: bırak); rota bulunduğum yerden çizilir. */
    hedefSec(s: Sistem | null): void {
        const b = sistemBul(this.bag.burasi() ?? '');
        this.hedef = s && s.kod !== b?.kod ? s : null;
        this.rota = this.hedef && b ? rota(b, this.hedef) : null;
        this.rotaCiz();
        this.altYaz();
        this.kirli = true;
    }

    /** Rotada sıradaki sistem. */
    siradaki(): Sistem | null {
        return this.rota?.[1] ?? null;
    }

    /** Rotanın toplam yakıtı ve deponun kaç sıçramaya yettiği (G3); yoldaki açık handa depo dolar. */
    yakitHesabi(): { gerek: number; yeter: number; depo: number } | null {
        const r = this.rota, depo = this.bag.yakit();
        if (!r || r.length < 2 || depo === null) return null;
        return { ...rotaYakiti(r, depo), depo };
    }

    private rotaCiz(): void {
        const yh = this.yakitHesabi();
        this.yeterCizilen = yh?.yeter ?? -1;
        if (!this.kurulu) return;
        for (const c of this.rotaCizgi) { this.sahne.remove(c); c.geometry.dispose(); (c.material as LineMaterial).dispose(); }
        this.rotaCizgi = [];
        const r = this.rota;
        if (!r || r.length < 2) return;
        const k = yh ? yh.yeter : r.length - 1;
        const parca = (l: Sistem[], renk: string) => {
            if (l.length < 2) return;
            const lg = new LineGeometry();
            lg.setPositions(l.flatMap(q => [q.x * OLCEK, q.y * OLCEK, q.z * OLCEK]));
            const mat = new LineMaterial({ color: new THREE.Color(renk).getHex(), linewidth: 2.4, transparent: true, opacity: 0.95, depthTest: false });
            mat.resolution.set(EN, BOY);
            const c = new Line2(lg, mat);
            c.renderOrder = 5;
            this.sahne.add(c);
            this.rotaCizgi.push(c);
        };
        parca(r.slice(0, k + 1), ROTA_RENK);
        parca(r.slice(k), YAKITSIZ_RENK);
    }

    /** Alt şerit: hedef, sıçrama sayısı, Sıçra / Kes. */
    private altYaz(): void {
        if (!this.kurulu) return;
        const h = this.hedef, r = this.rota, hz = this.bag.hazirlik();
        let html: string;
        if (hz) html = `<span>Sıçramaya hazırlanıyor: <b>${sistemBul(hz)?.ad ?? hz}</b></span><span class="ara"></span><button class="dugme kucuk-d" data-kes>Kes (J)</button>`;
        else if (!h) html = `<span class="soluk">Bir sisteme ya da istasyona tıkla: rota çizilir. Bir sıçrama en çok ${sayi(GK.SICRAMA)} ışık yılı.</span>`;
        else if (!r) html = `<span><b>${h.ad}</b> <span class="soluk">· buraya yol yok: çevresinde ${sayi(GK.SICRAMA)} ışık yılı içinde yıldız yok</span></span><span class="ara"></span><button class="dugme ikincil kucuk-d" data-birak>Bırak</button>`;
        else {
            const yh = this.yakitHesabi();
            const yakit = !yh ? '' : yh.yeter >= r.length - 1 ? ` · yakıt <b>${yh.gerek}</b> <span class="soluk">${yh.gerek > yh.depo ? '· yoldaki istasyonda depo dolar' : `/ ${yh.depo}`}</span>`
                : ` · yakıt <b>${yh.gerek}</b> <span class="uyari-k">· deponda ${yh.depo}: ${yh.yeter ? `${yh.yeter} sıçramaya yeter, ` : ''}turuncu yerde yıldız yakınında dol</span>`;
            const yok = yh && yh.yeter === 0;
            html = `<span>Hedef <b style="color:${ROTA_RENK}">${h.ad}</b> · <b>${r.length - 1}</b> sıçrama${yakit}</span>
            <span class="ara"></span><button class="dugme ikincil kucuk-d" data-birak>Bırak</button><button class="dugme kucuk-d" data-sicra${yok ? ' disabled title="Yakıt yetmiyor: yıldız yakınında ya da istasyonda dolar"' : ''}>Sıçra (J)</button>`;
        }
        if (this.altEl.dataset.h === html) return;
        this.altEl.innerHTML = html;
        this.altEl.dataset.h = html;
        const b = (s: string) => this.altEl.querySelector<HTMLElement>(s);
        const sicra = b('[data-sicra]'), birak = b('[data-birak]'), kes = b('[data-kes]');
        if (sicra) sicra.onclick = () => { const s = this.siradaki(); if (s) { this.bag.sicra(s.kod); this.p.kapat(); } };
        if (birak) birak.onclick = () => this.hedefSec(null);
        if (kes) kes.onclick = () => this.bag.sicra(null);
    }

    private kur(): void {
        this.kurulu = true;
        const g = this.p.govde, U = this.U;
        g.innerHTML = `
            <div class="satir" style="margin-bottom:6px">
                <button class="dugme ikincil kucuk-d" data-renk="0">Yıldızlar</button>
                <button class="dugme ikincil kucuk-d" data-renk="1">Tehlike</button>
                <span class="kucuk soluk" data-lejant></span>
                <span class="ara"></span>
                <span class="kucuk soluk">Sürükle: döndür · Sağ tık: kaydır · Teker: yakınlaş</span>
                <button class="dugme ikincil kucuk-d" data-sifirla>Sıfırla</button>
            </div>
            <div class="gh-sahne"><canvas></canvas><div class="gh-katman"></div></div>
            <div class="satir gh-alt"></div>`;
        this.altEl = g.querySelector('.gh-alt')!;
        const tuval = this.tuval = g.querySelector('canvas')!;
        this.r = new THREE.WebGLRenderer({ canvas: tuval, antialias: true });
        this.r.setClearColor(0x010208);
        this.kamera.position.set(0, 95, 55);
        const k = this.kontrol = new OrbitControls(this.kamera, tuval);
        k.enableDamping = true;
        k.dampingFactor = 0.08;
        k.minDistance = 2;
        k.maxDistance = 170;
        k.maxPolarAngle = 1.45;
        k.screenSpacePanning = false;   // kaydırma galaksi düzleminde
        k.zoomToCursor = true;
        // OrbitControls tekerlek olayında update()'i anında çağırıp 'change' fırlatır:
        // kare() içindeki kontrol.update() false dönebileceği için 'change' ile anında yeniden çiz!
        k.addEventListener('change', () => { this.kirli = true; this.sonHareket = performance.now(); });
        k.addEventListener('start', () => { this.sonHareket = performance.now(); this.ipucu(null, null); });
        tuval.addEventListener('wheel', () => { this.kirli = true; this.sonHareket = performance.now(); this.ipucu(null, null); }, { passive: true });
        window.addEventListener('resize', () => { this.tuvalRect = null; });

        // Sistemler: aynı noktalar iki kez çizilir: önce yumuşak ışıma, sonra keskin yıldız.
        // shortcut: ilk açılış ~0,4 sn donar (64 bin sistem üretilir); savaşta sorun olursa Web Worker'a taşı.
        const liste = this.liste = galaksi();
        const n = liste.length, poz = this.poz = new Float32Array(n * 3);
        const renk = new Float32Array(n * 3), trenk = new Float32Array(n * 3), tonu = new Float32Array(n * 3);
        const boy = new Float32Array(n), parlak = new Float32Array(n), sira = this.sira = new Float32Array(n);
        liste.forEach((s, i) => {
            sira[i] = ((s.tohum >>> 20) & 1023) / 1024;
            poz[i * 3] = s.x * OLCEK; poz[i * 3 + 1] = s.y * OLCEK; poz[i * 3 + 2] = s.z * OLCEK;
            const y = YILDIZ.get(s.yildiz)!, dev = s.yildiz === 'kizil_dev' || s.yildiz === 'mavi';
            rgb(s.yildiz === 'karadelik' ? y.isik : y.renk, renk, i * 3);
            for (let k = 0; k < 3; k++) renk[i * 3 + k] = renk[i * 3 + k] * 0.8 + 0.2;
            tehlikeRengi(s.tehlike, trenk, i * 3);
            ton(s, tonu, i * 3);
            const b = (((s.tohum >>> 10) & 1023) / 1023) ** 4;   // çoğu sönük ve küçük, azı parlak ve büyük
            parlak[i] = (0.35 + 1.2 * b) * (dev ? 1.4 : 1);
            boy[i] = 0.04 + 0.1 * Math.min(1, b + (dev ? 0.4 : 0)) + y.radius / 60000;
        });
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(poz, 3));
        geo.setAttribute('renk', new THREE.BufferAttribute(renk, 3));
        geo.setAttribute('trenk', new THREE.BufferAttribute(trenk, 3));
        geo.setAttribute('tonu', new THREE.BufferAttribute(tonu, 3));
        geo.setAttribute('boy', new THREE.BufferAttribute(boy, 1));
        geo.setAttribute('parlak', new THREE.BufferAttribute(parlak, 1));
        geo.setAttribute('sira', new THREE.BufferAttribute(sira, 1));
        const ust = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending };
        const yildizlar = new THREE.Points(geo, new THREE.ShaderMaterial({ vertexShader: YILDIZ_VS, fragmentShader: YILDIZ_FS,
            uniforms: { uTehlike: U.uTehlike, uPiksel: U.uPiksel, uMesafe: U.uMesafe }, ...ust }));
        const isima = new THREE.Points(geo, new THREE.ShaderMaterial({ vertexShader: ISIMA_VS, fragmentShader: ISIMA_FS,
            uniforms: { uTehlike: U.uTehlike, uPiksel: U.uPiksel, uIsima: U.uIsima }, ...ust }));
        const toz = new THREE.Points(tozGeometrisi(), new THREE.ShaderMaterial({ vertexShader: TOZ_VS, fragmentShader: TOZ_FS,
            uniforms: { uPiksel: U.uPiksel, uToz: U.uToz }, transparent: true, depthTest: false, depthWrite: false }));
        const lekeP = new THREE.Sprite(new THREE.SpriteMaterial({ map: tuvalDokusu(128, c => leke(c, 64, 64, 64, '255,196,140', 0.95)), opacity: 0.45, ...ust }));
        lekeP.scale.set(11, 11, 1);

        // Düzleme inen çizgiler: her yıldızın tepesi ve düzlemdeki izdüşümü.
        const cpoz = new Float32Array(n * 6), uc = new Float32Array(n * 2), csira = new Float32Array(n * 2);
        for (let i = 0; i < n; i++) {
            cpoz.set([poz[i * 3], poz[i * 3 + 1], poz[i * 3 + 2], poz[i * 3], 0, poz[i * 3 + 2]], i * 6);
            uc[i * 2] = 1;
            csira[i * 2] = csira[i * 2 + 1] = sira[i];
        }
        const cgeo = new THREE.BufferGeometry();
        cgeo.setAttribute('position', new THREE.BufferAttribute(cpoz, 3));
        cgeo.setAttribute('uc', new THREE.BufferAttribute(uc, 1));
        cgeo.setAttribute('sira', new THREE.BufferAttribute(csira, 1));
        const cizgiler = new THREE.LineSegments(cgeo, new THREE.ShaderMaterial({ vertexShader: CIZGI_VS, fragmentShader: CIZGI_FS,
            uniforms: { uOdak: U.uOdak, uMesafe: U.uMesafe, uRenk: { value: new THREE.Vector3(0.25, 0.75, 0.82) } }, ...ust }));

        const izgara = new THREE.Mesh(new THREE.PlaneGeometry(130, 130), new THREE.ShaderMaterial({ vertexShader: IZGARA_VS, fragmentShader: IZGARA_FS,
            uniforms: { uMesafe: U.uMesafe, uRenk: { value: new THREE.Vector3(0.2, 0.62, 0.72) } }, ...ust }));
        izgara.rotation.x = -Math.PI / 2;

        // Kervan Yolu: hanlardan geçen ince çizgi; Çöküş'e düşmüş iç kısmı kesik mor.
        const cizgi = (ps: typeof YOL, r: string, kesikli: boolean) => {
            const lg = new LineGeometry();
            lg.setPositions(ps.flatMap(q => [q.x * OLCEK, q.y * OLCEK, q.z * OLCEK]));
            const mat = new LineMaterial({ color: new THREE.Color(r).getHex(), linewidth: 1.6, transparent: true, opacity: 0.7, depthTest: false,
                dashed: kesikli, dashSize: 0.8, gapSize: 0.6 });
            mat.resolution.set(EN, BOY);
            const l = new Line2(lg, mat);
            l.computeLineDistances();
            l.renderOrder = 4;
            return l;
        };

        const gok = gokyuzu(U.uPr);
        izgara.renderOrder = -5; isima.renderOrder = 0; lekeP.renderOrder = 0; cizgiler.renderOrder = 1; yildizlar.renderOrder = 2; toz.renderOrder = 3;
        this.sahne.add(gok, izgara, isima, lekeP, toz, cizgiler, yildizlar,
            cizgi(YOL.slice(0, YOL_DUSMUS + 1), YOL_RENK, false), cizgi(YOL.slice(YOL_DUSMUS), DUSMUS_RENK, true));
        this.katman = { isima, toz, leke: lekeP, cizgiler, gok };

        // Hanlar HTML işaret: adları üst üste binmesin diye seyreltilir.
        const katman = g.querySelector('.gh-katman')!;
        this.hanEl = HANLAR.map((h, i) => {
            const el = document.createElement('div');
            el.className = `gh-han${h.han!.dusmus ? ' dusmus' : ''}${i === 0 ? ' bas' : ''}`;
            el.innerHTML = `<i></i><span>${h.ad}</span>`;
            katman.appendChild(el);
            return el;
        });
        this.cokusEl = document.createElement('div');
        this.cokusEl.className = 'gh-cokus';
        this.cokusEl.textContent = 'Çöküş';
        katman.appendChild(this.cokusEl);
        this.secimEl = document.createElement('div');
        this.secimEl.className = 'gh-secim';
        katman.appendChild(this.secimEl);
        this.hedefEl = document.createElement('div');
        this.hedefEl.className = 'gh-isaret hedef';
        this.buradaEl = document.createElement('div');
        this.buradaEl.className = 'gh-isaret burada';
        this.buradaEl.innerHTML = '<i></i><span>Buradasın</span>';
        this.hikayeEl = document.createElement('div');
        this.hikayeEl.className = 'gh-isaret hikaye';
        this.hikayeEl.innerHTML = '<i></i><span>Hikâye</span>';
        katman.append(this.hedefEl, this.buradaEl, this.hikayeEl);
        this.ipucuEl = document.createElement('div');
        this.ipucuEl.className = 'gp-ipucu';
        this.p.el.parentElement!.appendChild(this.ipucuEl);

        tuval.addEventListener('pointermove', e => { this.fare = e.buttons ? null : e; this.fareOynadi = true; });
        // Tıklama (sürüklemeden): imlecin altındaki sistem hedef olur.
        tuval.addEventListener('pointerdown', e => { this.basilan = e.button === 0 ? { x: e.clientX, y: e.clientY } : null; });
        tuval.addEventListener('pointerup', e => {
            const b = this.basilan;
            this.basilan = null;
            if (!b || Math.hypot(e.clientX - b.x, e.clientY - b.y) > 4) return;
            this.fare = e;
            this.tuvalRect = this.tuval.getBoundingClientRect();
            const s = this.sec(this.vp.elements);
            if (s) this.hedefSec(s);
        });
        tuval.addEventListener('pointerleave', () => { this.fare = null; this.fareOynadi = true; });
        g.querySelectorAll<HTMLElement>('[data-renk]').forEach(b => { b.onclick = () => this.renkModu(Number(b.dataset.renk)); });
        g.querySelector<HTMLElement>('[data-sifirla]')!.onclick = () => this.kontrol.reset();
        this.renkModu(0);
        this.burasiKod = this.bag.burasi();
        this.rotaCiz();
    }

    private renkModu(t: number): void {
        this.U.uTehlike.value = t;
        this.kirli = true;
        const g = this.p.govde;
        g.querySelectorAll<HTMLElement>('[data-renk]').forEach(b => b.classList.toggle('secili', Number(b.dataset.renk) === t));
        g.querySelector('[data-lejant]')!.innerHTML = t
            ? `Kolay ${TEHLIKE_HEX.map(h => `<b style="color:${h}">●</b>`).join('')} Zor`
            : `<b style="color:${YOL_RENK}">━</b> Sarmal Yol &nbsp;<b style="color:${DUSMUS_RENK}">┅</b> Çöküş'e düşmüş`;
    }

    private kare = (): void => {
        if (!this.p.acik) { this.donuyor = false; this.fare = null; this.ipucu(null, null); return; }
        requestAnimationFrame(this.kare);
        const simdi = performance.now();
        // Arayüz ölçeği (zoom) değişince tuval bulanıklaşmasın.
        const pr = Math.min(2, devicePixelRatio * this.olcek());
        if (pr !== this.pr) {
            this.pr = pr;
            this.r.setPixelRatio(pr);
            this.r.setSize(EN, BOY, false);
            this.U.uPiksel.value = BOY * pr / (2 * Math.tan(THREE.MathUtils.degToRad(this.kamera.fov / 2)));
            this.U.uPr.value = pr;
            this.tuvalRect = this.tuval.getBoundingClientRect();
            this.kirli = true;
        }
        // Yalnızca bir şey değişince çiz: duran harita oyunun kare hızından yemesin.
        if (this.kontrol.update()) {
            this.kirli = true;
            this.sonHareket = simdi;
        }
        const m = this.vp.elements;
        if (this.kirli) {
            this.yaklasma();
            this.kamera.updateMatrixWorld();
            this.vp.multiplyMatrices(this.kamera.projectionMatrix, this.kamera.matrixWorldInverse);
            this.hanlar(m);
            this.r.render(this.sahne, this.kamera);
        }
        // Zoom/sürükleme sırasında 64k sistem taraması (sec) yapma; durunca en fazla 15 Hz çalıştır.
        const hareketHalinde = simdi - this.sonHareket < 120;
        if (!hareketHalinde && this.fareOynadi && simdi - this.sonSec >= 66) {
            this.sonSec = simdi;
            this.ipucu(this.sec(m), m);
            this.fareOynadi = false;
        }
        this.kirli = false;
    };

    /** Yaklaştıkça ışıma ve toz söner, çizgiler belirir; gökyüzü kamerayla gider. */
    private yaklasma(): void {
        const U = this.U, k = this.katman, d = this.kamera.position.distanceTo(this.kontrol.target);
        const f = yumusak(8, 70, d);
        U.uMesafe.value = d;
        U.uOdak.value.copy(this.kontrol.target);
        U.uIsima.value = 0.035 * f;
        U.uToz.value = 0.3 * f;
        k.leke.material.opacity = 0.45 * f;
        k.isima.visible = k.toz.visible = k.leke.visible = f > 0.005;
        k.cizgiler.visible = d < 50;
        k.gok.position.copy(this.kamera.position);
    }

    /** Dünya noktasının tuvaldeki yeri (CSS px); arkada ya da dışarıdaysa null. */
    private ekran(m: number[], x: number, y: number, z: number): [number, number] | null {
        const w = m[3] * x + m[7] * y + m[11] * z + m[15];
        if (w <= 0) return null;
        const sx = (m[0] * x + m[4] * y + m[8] * z + m[12]) / w, sy = (m[1] * x + m[5] * y + m[9] * z + m[13]) / w;
        if (Math.abs(sx) > 1.05 || Math.abs(sy) > 1.05) return null;
        return [(sx + 1) / 2 * EN, (1 - sy) / 2 * BOY];
    }

    /** Han işaretleri; adlar yalnızca yaklaşınca (Sultanhanı hep). Uzaktan çekirdekte "Çöküş" yazar. */
    private hanlar(m: number[]): void {
        const d = this.U.uMesafe.value, dolu: [number, number][] = [];
        HANLAR.forEach((h, i) => {
            const el = this.hanEl[i], p = this.hanEkran[i] = this.ekran(m, h.x * OLCEK, h.y * OLCEK, h.z * OLCEK);
            if (!p) {
                if (el.style.display !== 'none') el.style.display = 'none';
                return;
            }
            if (el.style.display === 'none') el.style.display = '';
            const px = Math.round(p[0] * 2) * 0.5, py = Math.round(p[1] * 2) * 0.5;
            if (this.hanSon[i * 2] !== px || this.hanSon[i * 2 + 1] !== py) {
                this.hanSon[i * 2] = px; this.hanSon[i * 2 + 1] = py;
                el.style.transform = `translate(${px}px, ${py}px)`;
            }
            const yer = (i === 0 || d < 80) && !dolu.some(([x, y]) => Math.abs(x - p[0]) < 95 && Math.abs(y - p[1]) < 15);
            el.classList.toggle('adsiz', !yer);
            if (yer) dolu.push(p);
        });
        const c = d > 30 ? this.ekran(m, 0, 0, 0) : null;
        this.cokusEl.style.display = c ? '' : 'none';
        if (c) this.cokusEl.style.transform = `translate(${c[0].toFixed(1)}px, ${(c[1] - 34).toFixed(1)}px)`;
        const isaret = (el: HTMLElement, s: Sistem | null) => {
            const q = s ? this.ekran(m, s.x * OLCEK, s.y * OLCEK, s.z * OLCEK) : null;
            el.style.display = q ? '' : 'none';
            if (q) el.style.transform = `translate(${q[0].toFixed(1)}px, ${q[1].toFixed(1)}px)`;
        };
        isaret(this.buradaEl, sistemBul(this.bag.burasi() ?? ''));
        isaret(this.hedefEl, this.hedef);
        isaret(this.hikayeEl, sistemBul(this.bag.hikaye() ?? ''));
        // Öbür pilotlar: aynı sistemdekiler tek işarette; takip ettiğim yeşil.
        const gruplar = this.pilotGrup;
        gruplar.clear();
        for (const r of this.bag.pilotlar()) {
            const k = sistemKodu(r[2]);
            let arr = gruplar.get(k);
            if (!arr) { arr = []; gruplar.set(k, arr); }
            arr.push(r);
        }
        const tk = this.bag.takip();
        let i = 0;
        for (const [kod, rs] of gruplar) {
            const el = this.pilotEl[i] ??= this.p.govde.querySelector('.gh-katman')!.appendChild(document.createElement('div'));
            i++;
            el.className = `gh-isaret pilot${rs.some(r => r[0] === tk) ? ' lider' : ''}`;
            const html = `<span>${rs.map(r => r[1] + (r[3] ? ' (yolda)' : '')).join(', ')}</span>`;
            if (el.innerHTML !== html) el.innerHTML = html;
            isaret(el, sistemBul(kod));
        }
        for (; i < this.pilotEl.length; i++) this.pilotEl[i].style.display = 'none';
    }

    /** İmlecin altındaki han ya da sistem (birkaç piksel içinde en yakını). */
    private sec(m: number[]): Sistem | null {
        const e = this.fare;
        if (!e) return null;
        const r = this.tuvalRect ?? (this.tuvalRect = this.tuval.getBoundingClientRect());
        if (r.width <= 0 || r.height <= 0) return null;
        const fx = (e.clientX - r.left) / r.width * EN, fy = (e.clientY - r.top) / r.height * BOY;
        let en: Sistem | null = null, enD = 10 * 10;
        for (let i = 0; i < HANLAR.length; i++) {
            const p = this.hanEkran[i];
            const d = p ? (p[0] - fx) ** 2 + (p[1] - fy) ** 2 : Infinity;
            if (d < enD) { enD = d; en = HANLAR[i]; }
        }
        if (en) return en;
        enD = 7 * 7;
        const poz = this.poz, sira = this.sira;
        const kesir = 0.85 * (0.2 + 0.8 * (1 - yumusak(12, 95, this.U.uMesafe.value)));   // gölgelendiricideki GORUNUR ile aynı
        const nx = (fx / EN) * 2 - 1, ny = 1 - (fy / BOY) * 2;
        const tolX = 16 / EN, tolY = 16 / BOY;
        const m0 = m[0], m1 = m[1], m3 = m[3], m4 = m[4], m5 = m[5], m7 = m[7], m8 = m[8], m9 = m[9], m11 = m[11], m12 = m[12], m13 = m[13], m15 = m[15];
        for (let i = 0, n = this.liste.length; i < n; i++) {
            if (sira[i] > kesir) continue;
            const i3 = i * 3;
            const x = poz[i3], y = poz[i3 + 1], z = poz[i3 + 2];
            const w = m3 * x + m7 * y + m11 * z + m15;
            if (w <= 0) continue;
            const invW = 1 / w;
            const sx = (m0 * x + m4 * y + m8 * z + m12) * invW;
            if (Math.abs(sx - nx) > tolX) continue;
            const sy = (m1 * x + m5 * y + m9 * z + m13) * invW;
            if (Math.abs(sy - ny) > tolY) continue;
            const dx = (sx + 1) * 0.5 * EN - fx;
            const dy = (1 - sy) * 0.5 * BOY - fy;
            const d = dx * dx + dy * dy;
            if (d < enD) { enD = d; en = this.liste[i]; }
        }
        return en;
    }

    private ipucu(s: Sistem | null, m: number[] | null): void {
        const el = this.ipucuEl, e = this.fare;
        const p = s && m ? this.ekran(m, s.x * OLCEK, s.y * OLCEK, s.z * OLCEK) : null;
        this.secimEl.style.display = p ? 'block' : 'none';
        if (!s || !e || !p) { el?.classList.remove('acik'); return; }
        this.secimEl.style.transform = `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px)`;
        const y = YILDIZ.get(s.yildiz)!, bas = sistemBul(this.bag.burasi() ?? '') ?? HANLAR[0];
        const t = Math.max(1, Math.min(5, Math.round(s.tehlike))), uzak = uzaklik(s, bas), z = ganimetNokta(s);
        const yer = s.han ? `Sarmal Yol · ${s.han.sira + 1}. han${s.han.dusmus ? ' · Çöküş\'e düştü' : ''}` : BOLGE_ADI[s.bolge];
        const html = `<div class="baslik">${s.ad}</div>
            <div class="soluk">${yer}</div>
            <div class="ac">${y.ad}</div>
            <div>Tehlike <b style="color:${TEHLIKE_HEX[t - 1]}">${'●'.repeat(t)}</b><span class="soluk">${'●'.repeat(5 - t)}</span></div>
            <div>Ganimet <b style="color:#ffd36b">${'●'.repeat(z)}</b><span class="soluk">${'●'.repeat(3 - z)}</span></div>
            ${uzak > 1 ? `<div class="soluk">Buradan ${sayi(uzak)} ışık yılı · en az ${Math.ceil(uzak / GK.SICRAMA)} sıçrama</div>` : '<div class="vurgu">Buradasın</div>'}
            ${this.bag.pilotlar().filter(r => sistemKodu(r[2]) === s.kod).map(r => `<div style="color:#ffd36b">${r[1]}${r[3] ? ' buraya geliyor' : ' burada'}</div>`).join('')}
            <div class="soluk">Tıkla: rota çiz</div>`;
        if (el.dataset.h !== html) { el.innerHTML = html; el.dataset.h = html; }
        el.classList.add('acik');
        // #arayuz ölçekli (zoom): konum ölçeksiz piksele çevrilir; ekrandan taşarsa imlecin soluna/üstüne.
        const k = this.olcek(), vw = window.innerWidth / k, vh = window.innerHeight / k;
        let x = e.clientX / k + 16, yy = e.clientY / k + 14;
        if (x + el.offsetWidth > vw - 4) x = e.clientX / k - el.offsetWidth - 12;
        if (yy + el.offsetHeight > vh - 4) yy = vh - el.offsetHeight - 4;
        el.style.left = `${Math.max(4, x)}px`;
        el.style.top = `${Math.max(4, yy)}px`;
    }
}
