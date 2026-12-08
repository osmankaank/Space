// Galaksi haritası penceresi (H, §17): Samanyolu'nun bütün sistemleri, Kervan Yolu ve hanlar.
// Sistemler ortak üreticiden gelir (shared/oyun/galaksi); bu pencere yalnızca gösterir.
// Kendi WebGL tuvali var: ilk açılışta kurulur, pencere kapalıyken çizmez.

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Line2 } from 'three/examples/jsm/lines/Line2.js';
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { BOLGE_ADI, DUSMUS_SINIR, GK, HANLAR, galaksi, yogunluk, yolNoktalari, type Sistem } from '../../../shared/oyun/galaksi';
import { YILDIZLAR } from '../../../shared/sim/system';
import type { Pencere } from './pencere';

/** 1 birim = 1000 ışık yılı. */
const OLCEK = 1 / 1000;
const EN = 800, BOY = 500;
const YOL_RENK = '#ffe2a8', DUSMUS_RENK = '#b86bff';
const TEHLIKE_HEX = ['#4fdc7a', '#b8e04a', '#ffd24a', '#ff9a2e', '#ff4d5e'];
const YILDIZ = new Map(YILDIZLAR.map(y => [y.kind, y]));
const sayi = (v: number) => Math.round(v).toLocaleString('tr-TR');

/** Renkler sRGB olarak gider (gölgelendirici dönüştürmez): yazılan renk ekranda aynen görünür. */
function rgb(hex: number | string, a: Float32Array, o: number): void {
    const h = typeof hex === 'string' ? parseInt(hex.slice(1), 16) : hex;
    a[o] = (h >> 16 & 255) / 255; a[o + 1] = (h >> 8 & 255) / 255; a[o + 2] = (h & 255) / 255;
}
const TEHLIKE_RGB = TEHLIKE_HEX.map(h => { const a = new Float32Array(3); rgb(h, a, 0); return a; });
function tehlikeRengi(t: number, a: Float32Array, o: number): void {
    const i = Math.min(3, Math.floor(t - 1)), f = Math.min(1, t - 1 - i);
    for (let k = 0; k < 3; k++) a[o + k] = TEHLIKE_RGB[i][k] + (TEHLIKE_RGB[i + 1][k] - TEHLIKE_RGB[i][k]) * f;
}

const NOKTA_VS = /* glsl */ `
attribute vec3 renk;
attribute vec3 trenk;
attribute float boy;
uniform float uTehlike;
uniform float uPiksel;
varying vec3 vRenk;
void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(boy * uPiksel / -mv.z, 1.5, 14.0);
    vRenk = mix(renk, trenk, uTehlike);
}`;
const NOKTA_FS = /* glsl */ `
varying vec3 vRenk;
void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float d = dot(p, p);
    if (d > 1.0) discard;
    gl_FragColor = vec4(vRenk, exp(-d * 3.5) * 0.6);
}`;

/** Yıldız yoğunluğundan yumuşak ışıma: kollar mavimsi beyaz, çekirdek sarı. Saydamlık yerine renk koyulaşır (toplamalı). */
function isimaDokusu(): THREE.CanvasTexture {
    const N = 256, c = document.createElement('canvas');
    c.width = c.height = N;
    const g = c.getContext('2d')!, img = g.createImageData(N, N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const x = ((i + 0.5) / N * 2 - 1) * GK.R, z = ((j + 0.5) / N * 2 - 1) * GK.R;
        const a = 1 - Math.exp(-yogunluk(x, z) * 1.2), k = Math.exp(-((Math.hypot(x, z) / GK.R / 0.2) ** 2)), o = (j * N + i) * 4;
        img.data[o] = (150 + 105 * k) * a; img.data[o + 1] = (175 + 40 * k) * a; img.data[o + 2] = (255 - 105 * k) * a; img.data[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
}

function lekeDokusu(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!, gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgb(255,236,200)'); gr.addColorStop(0.25, 'rgb(150,110,60)'); gr.addColorStop(1, 'rgb(0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
}

export class GalaksiPenceresi {
    private kurulu = false;
    private donuyor = false;
    private r!: THREE.WebGLRenderer;
    private kontrol!: OrbitControls;
    private nokta!: THREE.ShaderMaterial;
    private isima!: THREE.MeshBasicMaterial;
    private tuval!: HTMLCanvasElement;
    private ipucuEl!: HTMLElement;
    private secimEl!: HTMLElement;
    private hanEl: HTMLElement[] = [];
    private hanEkran: ([number, number] | null)[] = [];
    private liste: Sistem[] = [];
    private poz = new Float32Array(0);
    private pr = 0;
    private fare: PointerEvent | null = null;
    /** Görüntü değişti (yeniden çiz) / fare oynadı (yalnızca imleç altını yeniden bul). */
    private kirli = true;
    private fareOynadi = false;
    private readonly sahne = new THREE.Scene();
    private readonly kamera = new THREE.PerspectiveCamera(45, EN / BOY, 0.1, 1000);
    private readonly vp = new THREE.Matrix4();

    constructor(private p: Pencere, private olcek: () => number) {}

    /** Pencere açılınca: ilk seferde kurar, çizimi başlatır (kapanınca kendiliğinden durur). */
    ac(): void {
        if (!this.kurulu) this.kur();
        this.kirli = true;
        if (!this.donuyor) { this.donuyor = true; requestAnimationFrame(this.kare); }
    }

    private kur(): void {
        this.kurulu = true;
        const g = this.p.govde;
        g.innerHTML = `
            <div class="satir" style="margin-bottom:6px">
                <button class="dugme ikincil kucuk-d" data-renk="0">Yıldızlar</button>
                <button class="dugme ikincil kucuk-d" data-renk="1">Tehlike</button>
                <span class="kucuk soluk" data-lejant></span>
                <span class="ara"></span>
                <span class="kucuk soluk">Sürükle: döndür · Sağ tık: kaydır · Teker: yakınlaş</span>
                <button class="dugme ikincil kucuk-d" data-sifirla>Sıfırla</button>
            </div>
            <div class="gh-sahne"><canvas></canvas><div class="gh-katman"></div></div>`;
        const tuval = this.tuval = g.querySelector('canvas')!;
        this.r = new THREE.WebGLRenderer({ canvas: tuval, antialias: true });
        this.r.setClearColor(0x02040a);
        this.kamera.position.set(0, 105, 38);
        const k = this.kontrol = new OrbitControls(this.kamera, tuval);
        k.enableDamping = true;
        k.dampingFactor = 0.08;
        k.minDistance = 2;
        k.maxDistance = 170;
        k.maxPolarAngle = 1.45;
        k.screenSpacePanning = false;   // kaydırma galaksi düzleminde
        k.zoomToCursor = true;

        // Sistemler: tek nokta bulutu; renk düğmesi yıldız rengi ile tehlike rengi arasında geçer.
        // shortcut: ilk açılış ~0,4 sn donar (55 bin sistem + ışıma dokusu üretilir); savaşta sorun olursa Web Worker'a taşı.
        const liste = this.liste = galaksi();
        const n = liste.length, poz = this.poz = new Float32Array(n * 3);
        const renk = new Float32Array(n * 3), trenk = new Float32Array(n * 3), boy = new Float32Array(n);
        liste.forEach((s, i) => {
            poz[i * 3] = s.x * OLCEK; poz[i * 3 + 1] = s.y * OLCEK; poz[i * 3 + 2] = s.z * OLCEK;
            const y = YILDIZ.get(s.yildiz)!;
            rgb(s.yildiz === 'karadelik' ? y.isik : y.renk, renk, i * 3);
            for (let k = 0; k < 3; k++) renk[i * 3 + k] = renk[i * 3 + k] * 0.55 + 0.42;   // yarı yarıya beyaza: konfeti gibi görünmesin
            tehlikeRengi(s.tehlike, trenk, i * 3);
            boy[i] = 0.18 + y.radius / 12000;
        });
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(poz, 3));
        geo.setAttribute('renk', new THREE.BufferAttribute(renk, 3));
        geo.setAttribute('trenk', new THREE.BufferAttribute(trenk, 3));
        geo.setAttribute('boy', new THREE.BufferAttribute(boy, 1));
        const ust = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending };
        this.nokta = new THREE.ShaderMaterial({ vertexShader: NOKTA_VS, fragmentShader: NOKTA_FS, uniforms: { uTehlike: { value: 0 }, uPiksel: { value: 1 } }, ...ust });
        const noktalar = new THREE.Points(geo, this.nokta);

        const cap = 2 * GK.R * OLCEK;
        const isima = new THREE.Mesh(new THREE.PlaneGeometry(cap, cap), this.isima = new THREE.MeshBasicMaterial({ map: isimaDokusu(), opacity: 0.85, ...ust }));
        isima.rotation.x = -Math.PI / 2;
        const leke = new THREE.Sprite(new THREE.SpriteMaterial({ map: lekeDokusu(), opacity: 0.7, ...ust }));
        leke.scale.setScalar(16);

        // Kervan Yolu: dış kısmı düz, Çöküş'e düşmüş iç kısmı kesik çizgi. Hep yıldızların üstünde çizilir.
        const yol = yolNoktalari(), kes = yol.findIndex(q => q.r < DUSMUS_SINIR);
        const cizgi = (ps: typeof yol, renk: string, kesikli: boolean) => {
            const geo = new LineGeometry();
            geo.setPositions(ps.flatMap(q => [q.x * OLCEK, 0, q.z * OLCEK]));
            const mat = new LineMaterial({ color: new THREE.Color(renk).getHex(), linewidth: 2.2, transparent: true, opacity: 0.95, depthTest: false,
                dashed: kesikli, dashSize: 0.9, gapSize: 0.6 });
            mat.resolution.set(EN, BOY);
            const l = new Line2(geo, mat);
            l.computeLineDistances();
            l.renderOrder = 2;
            return l;
        };
        isima.renderOrder = 0; leke.renderOrder = 0; noktalar.renderOrder = 1;
        this.sahne.add(isima, leke, noktalar,
            cizgi(yol.slice(0, kes), YOL_RENK, false), cizgi(yol.slice(kes - 1), DUSMUS_RENK, true));

        // Hanlar HTML işaret: adları üst üste binmesin diye her karede seyreltilir.
        const katman = g.querySelector('.gh-katman')!;
        this.hanEl = HANLAR.map((h, i) => {
            const el = document.createElement('div');
            el.className = `gh-han${h.han!.dusmus ? ' dusmus' : ''}${i === 0 ? ' bas' : ''}`;
            el.innerHTML = `<i></i><span>${h.ad}</span>`;
            katman.appendChild(el);
            return el;
        });
        this.secimEl = document.createElement('div');
        this.secimEl.className = 'gh-secim';
        katman.appendChild(this.secimEl);
        this.ipucuEl = document.createElement('div');
        this.ipucuEl.className = 'gp-ipucu';
        this.p.el.parentElement!.appendChild(this.ipucuEl);

        tuval.addEventListener('pointermove', e => { this.fare = e.buttons ? null : e; this.fareOynadi = true; });
        tuval.addEventListener('pointerleave', () => { this.fare = null; this.fareOynadi = true; });
        g.querySelectorAll<HTMLElement>('[data-renk]').forEach(b => { b.onclick = () => this.renkModu(Number(b.dataset.renk)); });
        g.querySelector<HTMLElement>('[data-sifirla]')!.onclick = () => this.kontrol.reset();
        this.renkModu(0);
    }

    private renkModu(t: number): void {
        this.nokta.uniforms.uTehlike.value = t;
        this.isima.opacity = t ? 0.3 : 0.85;
        this.kirli = true;
        const g = this.p.govde;
        g.querySelectorAll<HTMLElement>('[data-renk]').forEach(b => b.classList.toggle('secili', Number(b.dataset.renk) === t));
        g.querySelector('[data-lejant]')!.innerHTML = t
            ? `Kolay ${TEHLIKE_HEX.map(h => `<b style="color:${h}">●</b>`).join('')} Zor`
            : `<b style="color:${YOL_RENK}">━</b> Kervan Yolu &nbsp;<b style="color:${DUSMUS_RENK}">┅</b> Çöküş'e düşmüş`;
    }

    private kare = (): void => {
        if (!this.p.acik) { this.donuyor = false; this.fare = null; this.ipucu(null, null); return; }
        requestAnimationFrame(this.kare);
        // Arayüz ölçeği (zoom) değişince tuval bulanıklaşmasın.
        const pr = Math.min(2, devicePixelRatio * this.olcek());
        if (pr !== this.pr) {
            this.pr = pr;
            this.r.setPixelRatio(pr);
            this.r.setSize(EN, BOY, false);
            this.nokta.uniforms.uPiksel.value = BOY * pr / (2 * Math.tan(THREE.MathUtils.degToRad(this.kamera.fov / 2)));
            this.kirli = true;
        }
        // Yalnızca bir şey değişince çiz: duran harita oyunun kare hızından yemesin.
        if (this.kontrol.update()) this.kirli = true;
        const m = this.vp.elements;
        if (this.kirli) {
            this.kamera.updateMatrixWorld();
            this.vp.multiplyMatrices(this.kamera.projectionMatrix, this.kamera.matrixWorldInverse);
            this.hanlar(m);
            this.r.render(this.sahne, this.kamera);
        }
        if (this.kirli || this.fareOynadi) this.ipucu(this.sec(m), m);
        this.kirli = this.fareOynadi = false;
    };

    /** Dünya noktasının tuvaldeki yeri (CSS px); arkada ya da dışarıdaysa null. */
    private ekran(m: number[], x: number, y: number, z: number): [number, number] | null {
        const w = m[3] * x + m[7] * y + m[11] * z + m[15];
        if (w <= 0) return null;
        const sx = (m[0] * x + m[4] * y + m[8] * z + m[12]) / w, sy = (m[1] * x + m[5] * y + m[9] * z + m[13]) / w;
        if (Math.abs(sx) > 1.05 || Math.abs(sy) > 1.05) return null;
        return [(sx + 1) / 2 * EN, (1 - sy) / 2 * BOY];
    }

    private hanlar(m: number[]): void {
        const dolu: [number, number][] = [];
        HANLAR.forEach((h, i) => {
            const el = this.hanEl[i], p = this.hanEkran[i] = this.ekran(m, h.x * OLCEK, 0, h.z * OLCEK);
            el.style.display = p ? '' : 'none';
            if (!p) return;
            el.style.transform = `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px)`;
            const yer = !dolu.some(([x, y]) => Math.abs(x - p[0]) < 95 && Math.abs(y - p[1]) < 15);
            el.classList.toggle('adsiz', !yer);
            if (yer) dolu.push(p);
        });
    }

    /** İmlecin altındaki han ya da sistem (birkaç piksel içinde en yakını). */
    private sec(m: number[]): Sistem | null {
        const e = this.fare;
        if (!e) return null;
        const r = this.tuval.getBoundingClientRect();
        const fx = (e.clientX - r.left) / r.width * EN, fy = (e.clientY - r.top) / r.height * BOY;
        let en: Sistem | null = null, enD = 10 * 10;
        for (let i = 0; i < HANLAR.length; i++) {
            const p = this.hanEkran[i];
            const d = p ? (p[0] - fx) ** 2 + (p[1] - fy) ** 2 : Infinity;
            if (d < enD) { enD = d; en = HANLAR[i]; }
        }
        if (en) return en;
        enD = 7 * 7;
        const poz = this.poz;
        for (let i = 0, n = this.liste.length; i < n; i++) {
            const x = poz[i * 3], y = poz[i * 3 + 1], z = poz[i * 3 + 2];
            const w = m[3] * x + m[7] * y + m[11] * z + m[15];
            if (w <= 0) continue;
            const dx = ((m[0] * x + m[4] * y + m[8] * z + m[12]) / w + 1) / 2 * EN - fx;
            const dy = (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w) / 2 * BOY - fy;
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
        const y = YILDIZ.get(s.yildiz)!, bas = HANLAR[0];
        const t = Math.max(1, Math.min(5, Math.round(s.tehlike))), uzak = Math.hypot(s.x - bas.x, s.y - bas.y, s.z - bas.z);
        const yer = s.han ? `Kervan Yolu · ${s.han.sira + 1}. han${s.han.dusmus ? ' · Çöküş\'e düştü' : ''}` : BOLGE_ADI[s.bolge];
        const html = `<div class="baslik">${s.ad}</div>
            <div class="soluk">${yer}</div>
            <div class="ac">${y.ad}</div>
            <div>Tehlike <b style="color:${TEHLIKE_HEX[t - 1]}">${'●'.repeat(t)}</b><span class="soluk">${'●'.repeat(5 - t)}</span></div>
            ${uzak > 1 ? `<div class="soluk">Sultanhanı'na ${sayi(uzak)} ışık yılı · en az ${Math.ceil(uzak / GK.SICRAMA)} sıçrama</div>` : '<div class="soluk">Yolun başı</div>'}`;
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
