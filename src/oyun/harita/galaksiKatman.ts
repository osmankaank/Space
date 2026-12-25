// Galaksi haritasının duran katmanları: sistemlerin noktaları, uzak gökyüzü, toz şeritleri, ızgara.

import * as THREE from 'three';
import { Line2 } from 'three/examples/jsm/lines/Line2.js';
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { GK, HANLAR, bukulme, galaksi, karis, kolEni, kolNoktasi, obek, sonukYildizlar, type Sistem } from '../../../shared/oyun/galaksi';
import { YILDIZLAR, zarci, type StarType } from '../../../shared/oyun/sistem';
import { CIZGI_FS, CIZGI_VS, GOK_FS, GOK_VS, ISIMA_FS, ISIMA_VS, IZGARA_FS, IZGARA_VS, TOZ_FS, TOZ_VS, YILDIZ_FS, YILDIZ_VS } from './golge';

/** 1 birim = 1000 ışık yılı. */
export const OLCEK = 1 / 1000;
export const TEHLIKE_HEX = ['#4fdc7a', '#b8e04a', '#ffd24a', '#ff9a2e', '#ff4d5e'];
export const YOL_RENK = '#ffe2a8', DUSMUS_RENK = '#b86bff';
const YILDIZ = new Map(YILDIZLAR.map(y => [y.kind, y]));
const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
/** Yıldızın haritadaki ve paneldeki rengi; kara delik kendi karanlığıyla görünmezdi. */
export const yildizRengi = (k: StarType): string => (k === 'karadelik' ? '#b48cff' : hex(YILDIZ.get(k)!.renk));

const UST = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending } as const;
const yumusak = (a: number, b: number, v: number) => THREE.MathUtils.smoothstep(v, a, b);

/** Renkler sRGB olarak gider (gölgelendiriciler dönüştürmez): yazılan renk ekranda aynen görünür. */
function rgb(h: number, a: Float32Array, o: number, k = 1): void {
    a[o] = (h >> 16 & 255) / 255 * k; a[o + 1] = (h >> 8 & 255) / 255 * k; a[o + 2] = (h & 255) / 255 * k;
}
const TEHLIKE_RGB = TEHLIKE_HEX.map(h => { const a = new Float32Array(3); rgb(parseInt(h.slice(1), 16), a, 0); return a; });
function tehlikeRengi(t: number, a: Float32Array, o: number): void {
    const i = Math.min(3, Math.floor(t - 1)), f = Math.min(1, t - 1 - i);
    for (let k = 0; k < 3; k++) a[o + k] = TEHLIKE_RGB[i][k] + (TEHLIKE_RGB[i + 1][k] - TEHLIKE_RGB[i][k]) * f;
}

/** Bölge rengi (uzaktan bakınca yıldızın ve ışımanın rengi): çekirdek sıcak beyaz, iç disk turuncu-kahve ile Çöküş moru,
 *  kollar soluk mavi, öbeklerde pembe doğum bulutları, dış kenar mavi-mor, kollar arası sönük. */
function ton(s: Pick<Sistem, 'x' | 'z' | 'tohum' | 'bolge'>, a: Float32Array, o: number): void {
    const r = Math.hypot(s.x, s.z) / GK.R, u = (s.tohum & 1023) / 1023;
    rgb(r < 0.14 ? (u < 0.6 ? 0xffd9a8 : u < 0.85 ? 0xffeccc : 0xb7a4ff)
        : r < 0.34 ? (u < 0.45 ? 0xffc48a : u < 0.75 ? 0xb7a4ff : 0xe8d4ff)
        : s.bolge === 'bosluk' ? (u < 0.5 ? 0x8a7a8a : 0x6d7898)
        : u < 0.08 && obek(s.x, s.z) > 0.55 ? 0xff9ec4
        : r > 0.82 ? (u < 0.5 ? 0x9db6ff : 0xa99cff)
        : u < 0.5 ? 0xd6e2ff : u < 0.9 ? 0x9db6ff : 0xffe0b8, a, o);
}

/** Siyah zemine toplamalı çizim: saydamlık yerine renk koyulaşır. */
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
export function leke(g: CanvasRenderingContext2D, x: number, y: number, r: number, renk: string, a: number): void {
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
    const kure = (r: number) => { const u = z() * 2 - 1, t = z() * Math.PI * 2, s = Math.sqrt(1 - u * u); return [s * Math.cos(t) * r, u * r, s * Math.sin(t) * r] as const; };
    for (let i = 0; i < N; i++) {
        poz.set(kure(900), i * 3);
        const m = z();
        rgb(RENKLER[Math.floor(z() * RENKLER.length)], renk, i * 3, 0.06 + 0.6 * m ** 3);
        boy[i] = 1.2 + 2 * m ** 8;
    }
    const geo = new THREE.BufferGeometry();
    for (const [ad, a, k] of [['position', poz, 3], ['renk', renk, 3], ['boy', boy, 1]] as const) geo.setAttribute(ad, new THREE.BufferAttribute(a, k));
    grup.add(new THREE.Points(geo, new THREE.ShaderMaterial({ vertexShader: GOK_VS, fragmentShader: GOK_FS, uniforms: { uPr }, ...UST })));
    for (let i = 0; i < 24; i++) {
        const sarmal = z() < 0.65, sicak = z() < 0.5 ? '255,225,185' : '215,228,255', donus = 3 + z() * 2.5;
        const doku = tuvalDokusu(128, g => {
            leke(g, 64, 64, sarmal ? 20 : 58, sicak, 0.9);
            if (sarmal) for (let kol = 0; kol < 2; kol++) for (let k = 0; k < 70; k++) {
                const t = k / 70, a = t * donus + kol * Math.PI, r = 5 + t * 52;
                leke(g, 64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 7 - t * 4, '170,195,255', 0.28 * (1 - t));
            }
        });
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: doku, opacity: 0.35 + 0.35 * z(), rotation: z() * Math.PI * 2, ...UST })), b = 20 + 60 * z() ** 2;
        sp.position.set(...kure(850));
        sp.scale.set(b, b * (0.25 + 0.75 * z()), 1);   // eğik duran galaksiler elips görünür
        grup.add(sp);
    }
    grup.children.forEach(o => { o.renderOrder = -10; });
    return grup;
}

/**
 * Uçulamayan kırmızı cüceler (galakside yıldızların çoğu): galaksinin uzak görünümünü doldurur, yaklaşınca kaybolur.
 * Işıması öteki yıldızlarınkiyle aynı; noktası sönük ve kızıla çalar.
 */
function sonukKatman(U: Ortak): THREE.Points[] {
    const n = sonukYildizlar.length / 3, poz = new Float32Array(n * 3), renk = new Float32Array(n * 3), tonu = new Float32Array(n * 3);
    const parlak = new Float32Array(n), sira = new Float32Array(n), boy = new Float32Array(n).fill(0.05);
    for (let i = 0; i < n; i++) {
        const x = sonukYildizlar[i * 3], y = sonukYildizlar[i * 3 + 1], z = sonukYildizlar[i * 3 + 2], h = karis(Math.round(x), Math.round(z), 0x5d);
        poz.set([x * OLCEK, y * OLCEK, z * OLCEK], i * 3);
        rgb(0xffa58a, renk, i * 3, 0.8);
        ton({ x, z, tohum: h, bolge: obek(x, z) < 0.35 ? 'bosluk' : 'kol' }, tonu, i * 3);
        parlak[i] = 0.35 + 0.5 * ((h >>> 10 & 1023) / 1023) ** 4;
        sira[i] = (h >>> 20 & 1023) / 1024;
    }
    const geo = new THREE.BufferGeometry();
    for (const [ad, a, k] of [['position', poz, 3], ['renk', renk, 3], ['trenk', tonu, 3], ['tonu', tonu, 3], ['boy', boy, 1], ['parlak', parlak, 1], ['sira', sira, 1],
        ['uyar', new Float32Array(n), 1], ['komsu', new Float32Array(n), 1]] as const) geo.setAttribute(ad, new THREE.BufferAttribute(a, k));
    const yildiz = new THREE.Points(geo, new THREE.ShaderMaterial({ vertexShader: YILDIZ_VS, fragmentShader: YILDIZ_FS, uniforms: U, defines: { SONUK: 1 }, ...UST }));
    const isima = new THREE.Points(geo, new THREE.ShaderMaterial({ vertexShader: ISIMA_VS, fragmentShader: ISIMA_FS, uniforms: U, ...UST }));
    yildiz.renderOrder = 2;
    isima.renderOrder = 0;
    yildiz.frustumCulled = isima.frustumCulled = false;
    return [isima, yildiz];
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

/** Sistemlerden geçen çizgi (px kalınlığında). */
export function cizgi(ps: readonly { x: number; y: number; z: number }[], renk: string, en: number, guc: number, kesik = 0): Line2 {
    const lg = new LineGeometry();
    lg.setPositions(ps.flatMap(q => [q.x * OLCEK, q.y * OLCEK, q.z * OLCEK]));
    const l = new Line2(lg, new LineMaterial({ color: new THREE.Color(renk).getHex(), linewidth: en, transparent: true, opacity: guc, depthTest: false, dashed: kesik > 0, dashSize: kesik, gapSize: kesik * 0.75 }));
    l.computeLineDistances();
    l.renderOrder = 4;
    return l;
}

export type Ortak = Record<'uTehlike' | 'uKesif' | 'uPiksel' | 'uMesafe' | 'uIsima' | 'uToz' | 'uPr' | 'uSuz' | 'uTaban', { value: number }> & { uOdak: { value: THREE.Vector3 } };
export const ortakKur = (): Ortak => ({
    uTehlike: { value: 0 }, uKesif: { value: 1 }, uPiksel: { value: 1 }, uMesafe: { value: 110 }, uOdak: { value: new THREE.Vector3() },
    uIsima: { value: 0.035 }, uToz: { value: 0.3 }, uPr: { value: 1 }, uSuz: { value: 0 }, uTaban: { value: 0 },
});

export interface Katmanlar {
    /** Noktalar bu sırayla: üretilen sistemler, sonra hanlar. */
    liste: readonly Sistem[];
    poz: Float32Array;
    sira: Float32Array;
    /** Menzildekiler 1; süzgece uyanlar 1. Değişince needsUpdate. */
    komsu: THREE.BufferAttribute;
    uyar: THREE.BufferAttribute;
    /** 1: gezdiğim, 0.5: gezdiğimin komşusu, 0: karanlık. */
    bilinen: THREE.BufferAttribute;
    isima: THREE.Points;
    toz: THREE.Points;
    leke: THREE.Sprite;
    cizgiler: THREE.LineSegments;
    gok: THREE.Group;
    izgara: THREE.Mesh;
}

export function katmanlariKur(sahne: THREE.Scene, U: Ortak): Katmanlar {
    const liste = [...galaksi(), ...HANLAR], n = liste.length;
    const f3 = () => new Float32Array(n * 3), f1 = () => new Float32Array(n);
    const poz = f3(), renk = f3(), trenk = f3(), tonu = f3(), boy = f1(), parlak = f1(), sira = f1(), uyar = f1().fill(1), komsu = f1(), bilinen = f1();
    const RENK = new Map(YILDIZLAR.map(y => [y.kind, parseInt(yildizRengi(y.kind).slice(1), 16)]));
    liste.forEach((s, i) => {
        sira[i] = s.han ? 0 : ((s.tohum >>> 20) & 1023) / 1024;
        poz[i * 3] = s.x * OLCEK; poz[i * 3 + 1] = s.y * OLCEK; poz[i * 3 + 2] = s.z * OLCEK;
        rgb(RENK.get(s.yildiz)!, renk, i * 3);
        tehlikeRengi(s.tehlike, trenk, i * 3);
        ton(s, tonu, i * 3);
        const dev = s.yildiz === 'kizil_dev' || s.yildiz === 'mavi', b = (((s.tohum >>> 10) & 1023) / 1023) ** 4;   // çoğu sönük ve küçük, azı parlak ve büyük
        parlak[i] = (0.35 + 1.2 * b) * (dev ? 1.4 : 1);
        boy[i] = 0.04 + 0.1 * Math.min(1, b + (dev ? 0.4 : 0)) + YILDIZ.get(s.yildiz)!.radius / 60000;
    });
    const geo = new THREE.BufferGeometry();
    for (const [ad, a, k] of [['position', poz, 3], ['renk', renk, 3], ['trenk', trenk, 3], ['tonu', tonu, 3], ['boy', boy, 1], ['parlak', parlak, 1], ['sira', sira, 1], ['uyar', uyar, 1], ['komsu', komsu, 1], ['bilinen', bilinen, 1]] as const) {
        geo.setAttribute(ad, new THREE.BufferAttribute(a, k));
    }
    const yildizlar = new THREE.Points(geo, new THREE.ShaderMaterial({ vertexShader: YILDIZ_VS, fragmentShader: YILDIZ_FS, uniforms: U, ...UST }));
    const isima = new THREE.Points(geo, new THREE.ShaderMaterial({ vertexShader: ISIMA_VS, fragmentShader: ISIMA_FS, uniforms: U, ...UST }));
    const toz = new THREE.Points(tozGeometrisi(), new THREE.ShaderMaterial({ vertexShader: TOZ_VS, fragmentShader: TOZ_FS, uniforms: U, ...UST, blending: THREE.NormalBlending }));
    const lekeP = new THREE.Sprite(new THREE.SpriteMaterial({ map: tuvalDokusu(128, c => leke(c, 64, 64, 64, '255,196,140', 0.95)), opacity: 0.45, ...UST }));
    lekeP.scale.set(11, 11, 1);

    // Orta uzaklıkta düzleme inen çizgiler (yakında YakinKatman'ınkiler)
    const cpoz = new Float32Array(n * 6), uc = new Float32Array(n * 2), csira = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
        cpoz.set([poz[i * 3], poz[i * 3 + 1], poz[i * 3 + 2], poz[i * 3], 0, poz[i * 3 + 2]], i * 6);
        uc[i * 2] = 1;
        csira[i * 2] = csira[i * 2 + 1] = sira[i];
    }
    const cgeo = new THREE.BufferGeometry();
    for (const [ad, a, k] of [['position', cpoz, 3], ['uc', uc, 1], ['sira', csira, 1]] as const) cgeo.setAttribute(ad, new THREE.BufferAttribute(a, k));
    const cizgiler = new THREE.LineSegments(cgeo, new THREE.ShaderMaterial({ vertexShader: CIZGI_VS, fragmentShader: CIZGI_FS, uniforms: { ...U, uRenk: { value: new THREE.Vector3(0.25, 0.75, 0.82) } }, ...UST }));

    const izgara = new THREE.Mesh(new THREE.PlaneGeometry(130, 130), new THREE.ShaderMaterial({ vertexShader: IZGARA_VS, fragmentShader: IZGARA_FS, uniforms: { ...U, uRenk: { value: new THREE.Vector3(0.2, 0.62, 0.72) } }, ...UST }));
    izgara.rotation.x = -Math.PI / 2;
    const gok = gokyuzu(U.uPr);
    izgara.renderOrder = -5; isima.renderOrder = 0; lekeP.renderOrder = 0; cizgiler.renderOrder = 1; yildizlar.renderOrder = 2; toz.renderOrder = 3;
    for (const o of [yildizlar, isima, cizgiler]) o.frustumCulled = false;
    sahne.add(...sonukKatman(U), gok, izgara, isima, lekeP, toz, cizgiler, yildizlar);
    return { liste, poz, sira, komsu: geo.getAttribute('komsu') as THREE.BufferAttribute, uyar: geo.getAttribute('uyar') as THREE.BufferAttribute, bilinen: geo.getAttribute('bilinen') as THREE.BufferAttribute, isima, toz, leke: lekeP, cizgiler, gok, izgara };
}
