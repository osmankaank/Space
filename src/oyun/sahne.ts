// Sahne (§13): sunucunun dünyasını çizer, hiçbir şeyi değiştirmez.
// Gök (yıldız, gezegenler) ayrı geçişte, oyun düzlemi üstte (cokus/gok.ts).
// Sürü ve Kredi InstancedMesh: 500 düşman birkaç çizim çağrısı. Mermi,
// patlama, şimşek ve halka efektleri havuzdan gelir — kare başına yeni
// malzeme/doku yok.

import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { modelLibrary } from '../rendering/ModelLibrary';
import type { EffectsManager } from '../rendering/EffectsManager';
import { ShipFactory } from '../rendering/ShipFactory';
import { MODEL_PATHS } from '../constants/models';
import { GokKatmani } from '../cokus/gok';
import { DOKU, DO_GEMI, DoEfektler, doModel, npcModeli } from '../cokus/do';
import { box, engineFlame, fitTo, isinDokusu, ring, tint } from '../cokus/render';
import { generateSystem } from '../../shared/sim/system';
import type { World } from '../../shared/sim/types';
import { D } from '../../shared/oyun/denge';
import { ALAN_KODU, OLUM_KODU, SILAH_KODU, dronKonumu, type Olay } from '../../shared/oyun/dunya';
import { DUSMAN_BAYRAK, type AlanSatiri, type DurumPaketi, type OyuncuSatiri } from '../../shared/oyun/ag';
import { SICRAMA_HAZIRLIK } from '../../shared/oyun/evren';
import { sistemBul } from '../../shared/oyun/galaksi';
import type { Istemci, SuruG } from './istemci';

const HDRI = '/assets/hdri/pvp_sector.hdr';
const Y = 14;                       // gemilerin düzlemden yüksekliği
/** Sürü gemilerin altında uçar: kalabalık gemini örtmesin. */
const Y_SURU = 3;
const SURU_BOY = 30;
const ELIT_BOY = 120;
const BOSS_BOY = 270;
const SURU_KAP = D.DUSMAN_TAVAN + 40;
const KREDI_KAP = 900;
/** Nadirlik renkleri (oyun.css --n0..--n4 ile aynı sıra). */
export const N_RENK = [0xc4ccd8, 0x5fd068, 0x4aa8ff, 0xb86bff, 0xff9a2e];
const BEN_RENK = 0x35d6a0, DOST_RENK = 0x4fc3f7, TEHLIKE = 0xff2a3a;

/** Yönlü ışın kartı: başı +Z'de, kuyruğu orijinde değil — ortada; boy z ekseninde. */
const kartGeo = new Map<string, THREE.BufferGeometry>();
function isinGeo(en: number, boy: number, doku: THREE.Texture | null, doSprite: boolean): THREE.BufferGeometry {
    const img = doku?.image as { width: number; height: number } | undefined;
    const anahtar = `${en}|${boy}|${doSprite && img ? `${img.width}x${img.height}` : 'p'}`;
    let g = kartGeo.get(anahtar);
    if (g) return g;
    if (doSprite && img) {
        // DarkOrbit sprite'ı yatık (U boyunca), başı solda: U'yu +Z'ye çevir.
        g = new THREE.PlaneGeometry(boy, boy * img.height / img.width);
        g.rotateX(-Math.PI / 2);
        g.rotateY(Math.PI / 2);
    } else {
        g = new THREE.PlaneGeometry(en, boy);
        g.rotateX(Math.PI / 2);
    }
    kartGeo.set(anahtar, g);
    return g;
}

/** Ortası parlak yumuşak şerit (şimşek): enine gauss, boyuna düz. */
let seritDoku: THREE.Texture | null = null;
function serit(): THREE.Texture {
    if (seritDoku) return seritDoku;
    const cv = document.createElement('canvas');
    cv.width = 32; cv.height = 4;
    const g = cv.getContext('2d')!;
    const img = g.createImageData(32, 4);
    for (let x = 0; x < 32; x++) {
        const u = (x + 0.5) / 32 * 2 - 1;
        const a = Math.min(1, Math.exp(-(u * u) / 0.02) + Math.exp(-(u * u) / 0.2) * 0.6);
        const beyaz = Math.exp(-(u * u) / 0.02);
        for (let y = 0; y < 4; y++) {
            const i = (y * 32 + x) * 4;
            img.data[i] = 160 + 95 * beyaz; img.data[i + 1] = 200 + 55 * beyaz; img.data[i + 2] = 255;
            img.data[i + 3] = Math.round(255 * a);
        }
    }
    g.putImageData(img, 0, 0);
    seritDoku = new THREE.CanvasTexture(cv);
    seritDoku.colorSpace = THREE.SRGBColorSpace;
    return seritDoku;
}

/** Yumuşak yuvarlak parıltı (patlama dokusu yoksa). */
let parilti: THREE.Texture | null = null;
function parildak(): THREE.Texture {
    if (parilti) return parilti;
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const g = cv.getContext('2d')!;
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,250,230,1)');
    r.addColorStop(0.25, 'rgba(255,190,90,0.9)');
    r.addColorStop(0.6, 'rgba(255,90,30,0.35)');
    r.addColorStop(1, 'rgba(255,60,20,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
    parilti = new THREE.CanvasTexture(cv);
    parilti.colorSpace = THREE.SRGBColorSpace;
    return parilti;
}

const toplamali = (map: THREE.Texture | null, renk = 0xffffff, opacity = 1) => ({
    map, color: renk, opacity, transparent: true, depthWrite: false, toneMapped: false,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
});

// ---------------------------------------------------------------- sürü

/** Küçük düşman yarıçapı: Avcı biraz iri. */
const kucukYaricap = (s: SuruG) => (s.bayrak & DUSMAN_BAYRAK.avci ? D.AVCI.yaricap : D.GEZGIN.yaricap);

/** Küçük düşmanlar (Gezgin, Avcı): Lordakia'nın her alt parçası bir InstancedMesh. Model yoksa sivri koni. Avcı kızıl ve iri. */
class SuruCizim {
    private parcalar: THREE.InstancedMesh[] = [];
    private m = new THREE.Matrix4();
    private q = new THREE.Quaternion();
    private p = new THREE.Vector3();
    private bir = new THREE.Vector3(1, 1, 1);
    private iri = new THREE.Vector3(1.25, 1.25, 1.25);
    private eksen = new THREE.Vector3(0, 1, 0);
    private beyaz = new THREE.Color(1, 1, 1);
    private mavi = new THREE.Color(0.55, 0.85, 1.6);
    private kizil = new THREE.Color(1.7, 0.55, 0.5);

    constructor(sahne: THREE.Scene) {
        const yol = doModel(npcModeli(2));
        const kaynak: { geo: THREE.BufferGeometry; mat: THREE.Material }[] = [];
        if (yol) {
            const g = fitTo(modelLibrary.createModelContainer({ path: yol }, () => new THREE.Group()), SURU_BOY);
            g.updateMatrixWorld(true);
            g.traverse(o => {
                const mesh = o as THREE.Mesh;
                if (!mesh.isMesh) return;
                const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
                kaynak.push({ geo: mesh.geometry.clone().applyMatrix4(mesh.matrixWorld), mat });
            });
        }
        if (!kaynak.length) {
            const geo = new THREE.ConeGeometry(13, 40, 5);
            geo.rotateX(Math.PI / 2);
            kaynak.push({ geo, mat: new THREE.MeshStandardMaterial({ color: 0xc23a48, emissive: 0x5a0d16, metalness: 0.4, roughness: 0.5 }) });
        }
        for (const { geo, mat } of kaynak) {
            const im = new THREE.InstancedMesh(geo, mat, SURU_KAP);
            im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
            im.setColorAt(0, this.beyaz);
            im.count = 0;
            im.frustumCulled = false;
            sahne.add(im);
            this.parcalar.push(im);
        }
    }

    guncelle(ist: Istemci): void {
        let i = 0;
        for (const s of ist.suru.values()) {
            if (i >= SURU_KAP) break;
            this.p.set(s.x, Y_SURU, s.z);
            this.q.setFromAxisAngle(this.eksen, s.yon);
            const avci = (s.bayrak & DUSMAN_BAYRAK.avci) !== 0;
            this.m.compose(this.p, this.q, avci ? this.iri : this.bir);
            for (const im of this.parcalar) {
                im.setMatrixAt(i, this.m);
                im.setColorAt(i, s.yavas ? this.mavi : avci ? this.kizil : this.beyaz);
            }
            i++;
        }
        for (const im of this.parcalar) {
            im.count = i;
            im.instanceMatrix.needsUpdate = true;
            if (im.instanceColor) im.instanceColor.needsUpdate = true;
        }
    }

    temizle(): void {
        for (const im of this.parcalar) im.count = 0;
    }
}

// ---------------------------------------------------------------- mermiler

interface Mermi {
    m: THREE.Mesh;
    x: number; z: number;
    hedef: string | number;
    tx: number; tz: number;
    hiz: number;
    kod: number;
    aktif: boolean;
}

/** Silah koduna ve nadirliğe göre görsel: [doku, en, boy, DO sprite mı]. */
function mermiGorseli(kod: number, n: number): [THREE.Texture, number, number, boolean] {
    const prosedur = (renk: number, en: number, boy: number): [THREE.Texture, number, number, boolean] => [isinDokusu(renk), en, boy, false];
    const doSprite = (ad: string, en: number, boy: number, yedek: number): [THREE.Texture, number, number, boolean] => {
        const t = DOKU[ad];
        return t ? [t, en, boy, true] : prosedur(yedek, en, boy);
    };
    if (kod === SILAH_KODU.roket) return doSprite('sprite/rocket1', 16, 40, 0xffe0a0);
    if (kod === SILAH_KODU.dusman) return doSprite('sprite/laser0', 10, 54, 0xff3b3b);
    if (kod === SILAH_KODU.boss) return doSprite('sprite/laser6', 26, 76, 0xff6a3a);
    const boy = kod === SILAH_KODU.dron ? 40 : 62;
    const en = kod === SILAH_KODU.dron ? 7 : 10;
    // Gri prosedürel; Yeşil/Mavi/Mor/Turuncu DarkOrbit'in x1/x2/x3/x4 lazerleri.
    const ad = [null, 'sprite/laser2', 'sprite/laser1', 'sprite/laser_mor', 'sprite/laser5'][Math.max(0, Math.min(4, n))];
    return ad ? doSprite(ad, en, boy, N_RENK[n]) : prosedur(N_RENK[0], en, boy);
}

// ---------------------------------------------------------------- patlamalar

interface PatlamaYeri { a: THREE.Sprite; d: THREE.Sprite | null; t: number; omur: number; boy: number; aktif: boolean }

/**
 * DarkOrbit patlama atlası (4×2: üst sıra ateş, alt sıra duman). Kareler bir
 * kez kopyalanır; her yuva kendi malzemesinde kareyi değiştirir. Atlas yoksa
 * yumuşak bir parıltı. Havuz dolarsa en eski yuva yeniden kullanılır.
 */
class Patlamalar {
    private kareler: THREE.Texture[] = [];
    private yuvalar: PatlamaYeri[] = [];
    private sira = 0;

    constructor(private sahne: THREE.Scene, private kap = 90) {
        const atlas = DOKU['efekt/explosion_atlas'];
        if (atlas) {
            for (let i = 0; i < 8; i++) {
                const t = atlas.clone();
                t.repeat.set(0.25, 0.5);
                t.offset.set((i % 4) * 0.25, i < 4 ? 0.5 : 0);
                t.needsUpdate = true;
                this.kareler.push(t);
            }
        }
    }

    ekle(x: number, z: number, boy: number): void {
        let y = this.yuvalar.find(v => !v.aktif);
        if (!y && this.yuvalar.length < this.kap) {
            const atlasli = this.kareler.length > 0;
            const a = new THREE.Sprite(new THREE.SpriteMaterial(toplamali(atlasli ? this.kareler[0] : parildak())));
            const d = atlasli ? new THREE.Sprite(new THREE.SpriteMaterial({ map: this.kareler[4], transparent: true, depthWrite: false })) : null;
            a.renderOrder = 9;
            if (d) { d.renderOrder = 8; this.sahne.add(d); }
            this.sahne.add(a);
            y = { a, d, t: 0, omur: 1, boy: 1, aktif: false };
            this.yuvalar.push(y);
        }
        if (!y) y = this.yuvalar[this.sira++ % this.yuvalar.length];
        y.aktif = true;
        y.t = 0;
        y.boy = boy;
        y.omur = this.kareler.length ? 1.3 : 0.5;
        const aci = Math.random() * Math.PI * 2;
        y.a.position.set(x, 20, z);
        y.a.material.rotation = aci;
        y.a.visible = true;
        if (y.d) { y.d.position.set(x, 19, z); y.d.material.rotation = aci; y.d.visible = true; }
    }

    guncelle(dt: number): void {
        for (const y of this.yuvalar) {
            if (!y.aktif) continue;
            y.t += dt;
            const k = Math.min(1, y.t / y.omur);
            if (y.d) {
                y.a.material.map = this.kareler[Math.min(3, Math.floor(k / 0.3 * 4))];
                y.d.material.map = this.kareler[4 + Math.min(3, Math.floor(k * 4))];
                y.a.material.opacity = k < 0.3 ? 1 : Math.max(0, 1 - (k - 0.3) / 0.25);
                y.d.material.opacity = k < 0.15 ? k / 0.15 * 0.8 : 0.8 * (1 - (k - 0.15) / 0.85);
                y.a.scale.setScalar(y.boy * (0.6 + Math.min(1, k / 0.3) * 0.7));
                y.d.scale.setScalar(y.boy * (0.9 + k * 0.8));
            } else {
                y.a.material.opacity = 1 - k;
                y.a.scale.setScalar(y.boy * (0.5 + k));
            }
            if (k >= 1) {
                y.aktif = false;
                y.a.visible = false;
                if (y.d) y.d.visible = false;
            }
        }
    }
}

// ---------------------------------------------------------------- kısa ömürlü düz efektler

interface Iz { m: THREE.Mesh; t: number; omur: number; aktif: boolean; tur: 'halka' | 'serit'; r: number; op: number }

/** Alan halkaları (patlama, şok, mayın) ve şimşek şeritleri. */
class Izler {
    private liste: Iz[] = [];
    private halkaGeo = new THREE.RingGeometry(0.8, 1, 64).rotateX(-Math.PI / 2);
    private seritGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5);

    constructor(private sahne: THREE.Scene) {}

    private al(tur: Iz['tur']): Iz {
        let iz = this.liste.find(v => !v.aktif && v.tur === tur);
        if (!iz) {
            const m = new THREE.Mesh(tur === 'halka' ? this.halkaGeo : this.seritGeo,
                new THREE.MeshBasicMaterial(toplamali(tur === 'serit' ? serit() : null)));
            m.renderOrder = 7;
            this.sahne.add(m);
            iz = { m, t: 0, omur: 1, aktif: false, tur, r: 1, op: 1 };
            this.liste.push(iz);
        }
        iz.aktif = true;
        iz.t = 0;
        iz.m.visible = true;
        return iz;
    }

    halka(x: number, z: number, r: number, renk: number, omur = 0.35): void {
        if (this.liste.length > 160 && !this.liste.some(v => !v.aktif && v.tur === 'halka')) return;
        const iz = this.al('halka');
        iz.r = r; iz.omur = omur; iz.op = 0.85;
        iz.m.position.set(x, 4, z);
        (iz.m.material as THREE.MeshBasicMaterial).color.setHex(renk);
    }

    /** Kırık çizgi: her parça birkaç yan sapmalı alt parçaya bölünür. */
    simsek(noktalar: number[]): void {
        for (let i = 0; i + 3 < noktalar.length; i += 2) {
            const xA = noktalar[i], zA = noktalar[i + 1];
            const dx = noktalar[i + 2] - xA, dz = noktalar[i + 3] - zA, d = Math.hypot(dx, dz) || 1;
            const nx = -dz / d, nz = dx / d;
            let x0 = xA, z0 = zA;
            for (let b = 1; b <= 3; b++) {
                const sap = b === 3 ? 0 : (Math.random() - 0.5) * Math.min(60, d * 0.35);
                const x1 = xA + dx * b / 3 + nx * sap, z1 = zA + dz * b / 3 + nz * sap;
                this.parca(x0, z0, x1, z1);
                x0 = x1; z0 = z1;
            }
        }
    }

    private parca(x0: number, z0: number, x1: number, z1: number): void {
        if (this.liste.length > 160 && !this.liste.some(v => !v.aktif && v.tur === 'serit')) return;
        const iz = this.al('serit');
        iz.omur = 0.28; iz.op = 1;
        const dx = x1 - x0, dz = z1 - z0;
        iz.m.position.set(x0, 22, z0);
        iz.m.rotation.y = Math.atan2(dx, dz);
        iz.m.scale.set(14, 1, Math.hypot(dx, dz));
        (iz.m.material as THREE.MeshBasicMaterial).color.setHex(0xbfe4ff);
    }

    guncelle(dt: number): void {
        for (const iz of this.liste) {
            if (!iz.aktif) continue;
            iz.t += dt;
            const k = Math.min(1, iz.t / iz.omur);
            const mat = iz.m.material as THREE.MeshBasicMaterial;
            mat.opacity = iz.op * (1 - k);
            if (iz.tur === 'halka') iz.m.scale.setScalar(iz.r * (0.35 + 0.65 * Math.sqrt(k)));
            if (k >= 1) { iz.aktif = false; iz.m.visible = false; }
        }
    }
}

// ---------------------------------------------------------------- kırmızı alanlar

interface AlanCizim { g: THREE.Group; dolum: THREE.Mesh; taban: THREE.Mesh; sekil: number; boy: number }

const alanMat = (op: number) => new THREE.MeshBasicMaterial({
    color: TEHLIKE, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
});
const daireGeo = new THREE.CircleGeometry(1, 56).rotateX(-Math.PI / 2);
const seritAlanGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5);

function alanKur(a: AlanSatiri): AlanCizim {
    const [, sekil, x, z, r, r2, x2, z2] = a;
    const g = new THREE.Group();
    g.position.set(x, 3, z);
    let taban: THREE.Mesh, dolum: THREE.Mesh, boy = r;
    if (sekil === 0) {
        taban = new THREE.Mesh(daireGeo, alanMat(0.16));
        taban.scale.setScalar(r);
        dolum = new THREE.Mesh(daireGeo, alanMat(0.32));
        g.add(ring(r, 5, TEHLIKE, 0.85));
    } else if (sekil === 1) {
        const geo = new THREE.RingGeometry(r, r2, 80).rotateX(-Math.PI / 2);
        taban = new THREE.Mesh(geo, alanMat(0.14));
        dolum = new THREE.Mesh(geo, alanMat(0));
        g.add(ring(r + 5, 5, TEHLIKE, 0.85), ring(r2, 5, TEHLIKE, 0.85));
    } else {
        const dx = x2 - x, dz = z2 - z;
        boy = Math.hypot(dx, dz);
        g.rotation.y = Math.atan2(dx, dz);
        taban = new THREE.Mesh(seritAlanGeo, alanMat(0.16));
        taban.scale.set(r * 2, 1, boy);
        dolum = new THREE.Mesh(seritAlanGeo, alanMat(0.32));
        dolum.scale.set(r * 2, 1, 0.001);
    }
    taban.renderOrder = dolum.renderOrder = 2;
    g.add(taban, dolum);
    return { g, dolum, taban, sekil, boy };
}

// ---------------------------------------------------------------- oyuncu gemisi

interface GemiCizim {
    g: THREE.Group;
    model: THREE.Object3D;
    alevler: THREE.Object3D[];
    dronlar: THREE.Mesh[];
    /** Sıçrama hazırlığında daralan halka (ilk hazırlıkta kurulur). */
    sarj?: THREE.Mesh;
    yon: number;
    x: number; z: number;
}

const shipFactory = ShipFactory.getInstance();
const dronGeo = new THREE.OctahedronGeometry(6, 0).scale(1, 0.5, 1.3);
const dronMat = new THREE.MeshStandardMaterial({ color: 0x9fb8d8, emissive: 0x2f6ad0, emissiveIntensity: 0.7, metalness: 0.6, roughness: 0.35 });

function gemiKur(benim: boolean): GemiCizim {
    const g = new THREE.Group();
    const doYol = doModel(DO_GEMI.avci);
    const model = doYol
        ? fitTo(modelLibrary.createModelContainer({ path: doYol }, () => box(20, 8, 40, 0x8a94a8)), 50)
        : tint(shipFactory.createShip('earth', 'phoenix'), benim ? BEN_RENK : DOST_RENK, benim ? 0.45 : 0.28);
    g.add(model);
    const halka = ring(31, 2.5, benim ? BEN_RENK : DOST_RENK, benim ? 0.5 : 0.3);
    halka.position.y = -4;
    g.add(halka);
    // Alev modelin motor işaretlerinden; işaret yoksa kıçta tek alev.
    g.updateMatrixWorld(true);
    const motorlar: THREE.Vector3[] = [];
    model.traverse(o => { if (/^engine_/.test(o.name)) motorlar.push(g.worldToLocal(o.getWorldPosition(new THREE.Vector3()))); });
    const renk = benim ? BEN_RENK : DOST_RENK;
    const alevler: THREE.Object3D[] = [];
    for (const m of motorlar.length ? motorlar : [new THREE.Vector3(0, 0, -17)]) {
        const alev = motorlar.length ? engineFlame(14, 3.6, renk, 0xeafff6) : engineFlame(22, 5.5, renk, 0xeafff6);
        alev.position.copy(m);
        g.add(alev);
        alevler.push(alev);
    }
    return { g, model, alevler, dronlar: [], yon: 0, x: 0, z: 0 };
}

const fark = (a: number, b: number) => {
    let d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
};

// ---------------------------------------------------------------- sahne

export interface BenimGemi { x: number; z: number; yon: number; hareket: boolean }

export class Sahne {
    readonly gok = new GokKatmani();
    private doFx: DoEfektler;
    private suru!: SuruCizim;
    private patlama!: Patlamalar;
    private izler!: Izler;
    private gemiler = new Map<string, GemiCizim>();
    private buyukler = new Map<number, { g: THREE.Group; x: number; z: number; yon: number; boss: boolean }>();
    private enkazlar = new Map<string, { g: THREE.Group; halka: THREE.Mesh; durum: number }>();
    private alanlar = new Map<number, AlanCizim>();
    private parcalar = new Map<number, THREE.Group>();
    private mayinlar = new Map<number, THREE.Mesh>();
    private kredi!: THREE.InstancedMesh;
    private ucanKredi: { x: number; z: number; kim: string; t: number }[] = [];
    private mermiler: Mermi[] = [];
    private mermiMat = new Map<THREE.Texture, THREE.MeshBasicMaterial>();
    private tasima: { g: THREE.Group; x: number; z: number; yon: number } | null = null;
    private istasyon: THREE.Group | null = null;
    private istasyonYer = '';
    private kilit1!: THREE.Mesh;
    private kilit2!: THREE.Mesh;
    private yildizIsigi!: THREE.HemisphereLight;
    private kurulanTohum = -1;
    private gokDunya: World | null = null;
    private kivilcim = 0;
    /** Paket başına sürü patlaması: boss düşünce tüm sürü aynı anda ölür, ekran patlamayla dolmasın. */
    private suruPatlama = 0;
    private gorunenBen = new THREE.Vector3();
    private m4 = new THREE.Matrix4();
    private q = new THREE.Quaternion();
    private v = new THREE.Vector3();
    private bir = new THREE.Vector3(1, 1, 1);
    private yukari = new THREE.Vector3(0, 1, 0);

    constructor(private sahne: THREE.Scene, private fx: EffectsManager, private ist: Istemci) {
        this.doFx = new DoEfektler(sahne);
    }

    /** Modeller önceden yüklenmiş olmalı (fitTo yedek kutuyu ölçmesin). */
    init(): void {
        this.sahne.background = null;
        this.suru = new SuruCizim(this.sahne);
        this.patlama = new Patlamalar(this.sahne);
        this.izler = new Izler(this.sahne);

        const kg = new THREE.OctahedronGeometry(6, 0);
        this.kredi = new THREE.InstancedMesh(kg, new THREE.MeshBasicMaterial({ color: 0xffd24a, toneMapped: false }), KREDI_KAP);
        this.kredi.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.kredi.count = 0;
        this.kredi.frustumCulled = false;
        this.sahne.add(this.kredi);

        this.kilit1 = ring(1, 0.07, 0xffffff, 0.9);
        this.kilit2 = ring(1.18, 0.05, 0xffffff, 0.6);
        for (const r of [this.kilit1, this.kilit2]) { r.visible = false; r.renderOrder = 6; this.sahne.add(r); }

        // Işık: okunabilirlik tabanı + yukarıdan anahtar ışık (cokus/render.ts
        // takımının sadeleşmiş hâli). Yarıküre rengi sistemin yıldızından.
        this.sahne.add(new THREE.AmbientLight(0xffffff, 1.4));
        this.yildizIsigi = new THREE.HemisphereLight(0xfff0d4, 0x2a3346, 1.6);
        this.yildizIsigi.position.set(0, 1000, 0);
        this.sahne.add(this.yildizIsigi);
        for (const [renk, guc, x, y, z] of [
            [0xfff2dc, 2.0, 0.8, 1.4, 0.5],
            [0x9fb4dc, 1.1, -1, 1.2, -0.7],
            [0xffffff, 0.8, 0, 0.6, -1.2],
            [0x8899bb, 0.5, 0, -0.8, 0.3],
        ] as const) {
            const l = new THREE.DirectionalLight(renk, guc);
            l.position.set(x, y, z);
            this.sahne.add(l);
        }

        new RGBELoader().load(HDRI, (tex) => {
            tex.mapping = THREE.EquirectangularReflectionMapping;
            this.sahne.environment = tex;
            this.gok.arkaPlan(tex);
        }, undefined, () => { /* yıldız tozu yeter */ });
    }

    /**
     * Sistem değişti: gök yeniden kurulur, eski sistemin her şeyi sökülür.
     *
     * shortcut: gök için eski modun sistem üreticisi kullanılıyor ama yerler
     * sabit: yıldız uzakta, bir gezegen oyun alanının kıyısında (savaşın
     * arkasını doldurup okunmaz yapmasın), öbürleri ufukta. Bölgeye özel gök
     * istenirse burası değişir.
     */
    private sistemKur(d: DurumPaketi): void {
        const tohum = d.w.tohum;
        this.kurulanTohum = tohum;
        // Galakside gök sistemin tohumundan (her yer aynı yıldız ve gezegenler), haritadakiyle aynı yıldız türü.
        const sis = d.gx ? sistemBul(d.sf.dg ?? '') : null;
        const sira = sis ? Number((d.sf.dg ?? '').split('/')[1] ?? 0) : 0;
        const s = generateSystem(sis?.tohum ?? tohum, sis?.yildiz);
        const ters = tohum % 2 ? 1 : -1;
        s.star.pos = { x: -7200 * ters, z: -5600 };
        // G3: bulunduğun yerin gezegeni listenin başına (kıyı yeri onun).
        if (sira > 0 && s.planets[sira - 1]) s.planets.unshift(...s.planets.splice(sira - 1, 1));
        const yerler = [{ x: 3300 * ters, z: -2500 }, { x: -9800 * ters, z: 5200 }, { x: 9400 * ters, z: 8200 }];
        s.planets = s.planets.slice(0, yerler.length);
        s.planets.forEach((p, i) => { p.pos = { ...yerler[i] }; });
        // G3: yerin gövdesi varışta ekranın kıyısında görünür (Elite'te yıldızın yanına düşmek gibi);
        // gök ×0,3 kaydığı için ortadaki savaşın arkasına gelmez. Yıldız ekranı kaplamasın diye küçülür.
        const kiyi = (r: number, yon: number) => ({ x: D.GIRIS.x + yon * (480 + r), z: D.GIRIS.z - 450 });
        if (sis && !sis.han && !sira) { s.star.radius = Math.min(s.star.radius, 1000); s.star.pos = kiyi(s.star.radius, -ters); }
        if (sira > 0 && s.planets[0]) s.planets[0].pos = kiyi(s.planets[0].radius, ters);
        for (const p of s.planets) p.orbit.radius = Math.hypot(p.pos.x - s.star.pos.x, p.pos.z - s.star.pos.z);
        this.gokDunya = { seed: tohum, star: s.star, planets: s.planets, t: 0, degistirici: [] } as unknown as World;
        this.yildizIsigi.color.setHex(s.star.isik);

        for (const g of this.buyukler.values()) this.sahne.remove(g.g);
        this.buyukler.clear();
        for (const e of this.enkazlar.values()) this.sahne.remove(e.g);
        this.enkazlar.clear();
        for (const a of this.alanlar.values()) this.sahne.remove(a.g);
        this.alanlar.clear();
        for (const m of this.mermiler) { m.aktif = false; m.m.visible = false; }
        this.ucanKredi.length = 0;
        if (this.tasima) { this.sahne.remove(this.tasima.g); this.tasima = null; }
        this.suru.temizle();
    }

    // ---------------------------------------------------------------- olaylar

    /** Paket geldiğinde, istemci kopyası olayları işlemeden ÖNCE çağrılır ('K' konumu için). */
    olaylar(d: DurumPaketi, benId: string | null): void {
        if (d.w.tohum !== this.kurulanTohum) this.sistemKur(d);
        this.kivilcim = Math.min(this.kivilcim + 2, 14);
        this.suruPatlama = 30;
        for (const o of d.ol) this.olay(o, d, benId);
    }

    private olay(o: Olay, d: DurumPaketi, benId: string | null): void {
        switch (o[0]) {
            case 'a': {
                const [, kaynak, hedef, kod, n, ek] = o;
                let k: { x: number; z: number } | null;
                if (kod === SILAH_KODU.dron && typeof kaynak === 'string') {
                    const g = this.gemiler.get(kaynak);
                    const sat = d.g.find(x => x.id === kaynak);
                    k = g && sat ? dronKonumu(g, d.w.t, ek, Math.max(1, sat.dr)) : null;
                } else k = this.konum(kaynak, d, benId);
                const h = this.konum(hedef, d, benId);
                if (!k || !h) break;
                // Çoğaltıcı'nın ek lazer ışınları (ek > 0) yan yana çıkar, aynı hedefe gider (v6).
                let ox = k.x, oz = k.z;
                if (kod === SILAH_KODU.lazer && ek > 0) {
                    const dx = h.x - k.x, dz = h.z - k.z, l = Math.hypot(dx, dz) || 1;
                    const kay = (ek % 2 ? 1 : -1) * Math.ceil(ek / 2) * 11;
                    ox += -dz / l * kay;
                    oz += dx / l * kay;
                }
                this.mermi(ox, oz, hedef, h.x, h.z, kod, n);
                break;
            }
            case 'b': {
                const [, x, z, r, kod] = o;
                const sicrama = kod === ALAN_KODU.sicrama;
                const renk = kod === ALAN_KODU.sok ? 0x6fe8ff : kod === ALAN_KODU.enkaz ? 0xffd24a
                    : kod === ALAN_KODU.boss ? TEHLIKE : sicrama ? 0x8fd8ff : 0xffa040;
                this.izler.halka(x, z, r, renk, kod === ALAN_KODU.sok ? 0.45 : sicrama ? 0.6 : 0.35);
                // Sıçrama (kalkış ve varış): mavi halkanın içinde beyaz bir çakış.
                if (sicrama) this.izler.halka(x, z, r * 0.45, 0xffffff, 0.3);
                if (kod === ALAN_KODU.patlama || kod === ALAN_KODU.roket || kod === ALAN_KODU.mayin) this.patlama.ekle(x, z, Math.max(50, r * 0.9));
                break;
            }
            case 'y': this.izler.simsek(o[1]); break;
            case 'o': {
                const [, , x, z, kod] = o;
                const kucuk = kod === OLUM_KODU.suru || kod === OLUM_KODU.avci;
                if (kucuk && this.suruPatlama-- <= 0) break;
                const boy = kucuk ? (kod === OLUM_KODU.avci ? 50 : 40) : kod === OLUM_KODU.elit ? 150 : kod === OLUM_KODU.boss ? 380
                    : kod === OLUM_KODU.tasima ? 440 : 120;
                this.patlama.ekle(x, z, boy);
                if (kod === OLUM_KODU.boss || kod === OLUM_KODU.tasima) {
                    for (let i = 0; i < 5; i++) this.patlama.ekle(x + (Math.random() - 0.5) * boy, z + (Math.random() - 0.5) * boy, boy * 0.5);
                }
                break;
            }
            case 'K': {
                const k = this.ist.krediler.get(o[1]);
                if (k && this.ucanKredi.length < 200) this.ucanKredi.push({ x: k.x, z: k.z, kim: o[2], t: 0 });
                break;
            }
        }
    }

    private mermi(x: number, z: number, hedef: string | number, tx: number, tz: number, kod: number, n: number): void {
        let m = this.mermiler.find(v => !v.aktif);
        if (!m) {
            if (this.mermiler.length >= 400) return;
            const mesh = new THREE.Mesh();
            mesh.renderOrder = 8;
            this.sahne.add(mesh);
            m = { m: mesh, x: 0, z: 0, hedef: 0, tx: 0, tz: 0, hiz: 1, kod: 0, aktif: false };
            this.mermiler.push(m);
        }
        const [doku, en, boy, doSprite] = mermiGorseli(kod, n);
        let mat = this.mermiMat.get(doku);
        if (!mat) { mat = new THREE.MeshBasicMaterial(toplamali(doku)); this.mermiMat.set(doku, mat); }
        m.m.geometry = isinGeo(en, boy, doku, doSprite);
        m.m.material = mat;
        m.m.visible = true;
        m.aktif = true;
        m.x = x; m.z = z; m.tx = tx; m.tz = tz; m.hedef = hedef; m.kod = kod;
        m.hiz = kod === SILAH_KODU.roket ? D.ROKET_HIZI : kod === SILAH_KODU.dron ? D.DRON_HIZI
            : kod === SILAH_KODU.lazer ? D.LAZER_HIZI : D.DUSMAN_LAZER_HIZI;
        m.m.position.set(x, 18, z);
        m.m.rotation.y = Math.atan2(tx - x, tz - z);
    }

    // ---------------------------------------------------------------- konumlar

    /** Çizilen (yumuşatılmış) konum: oyuncu, 'T', Sürü ya da Elit/Boss. */
    konum(id: string | number, d: DurumPaketi | null, benId: string | null): { x: number; z: number } | null {
        if (typeof id === 'string') {
            if (id === benId) return this.gorunenBen;
            if (id === 'T') return this.tasima ?? (d?.T ? { x: d.T[0], z: d.T[1] } : null);
            return this.gemiler.get(id) ?? this.ist.konum(d, id);
        }
        return this.buyukler.get(id) ?? this.ist.konum(d, id);
    }

    // ---------------------------------------------------------------- her kare

    guncelle(d: DurumPaketi, benId: string | null, ben: BenimGemi | null, dt: number, tSunucu: number): void {
        if (d.w.tohum !== this.kurulanTohum) this.sistemKur(d);
        if (this.gokDunya) {
            (this.gokDunya as { t: number }).t = tSunucu;
            this.gok.guncelle(this.gokDunya, dt);
        }
        const k = 1 - Math.exp(-12 * dt);

        this.gemilerCiz(d, benId, ben, dt, k, tSunucu);
        this.suru.guncelle(this.ist);
        this.buyuklerCiz(d, k);
        this.enkazlarCiz(d);
        this.alanlarCiz(d);
        this.yerdekiler(dt, tSunucu);
        this.tasimaCiz(d, k);
        this.istasyonCiz(d);
        this.mermilerCiz(dt, d, benId);
        this.kilitCiz(d, benId, tSunucu);
        this.patlama.guncelle(dt);
        this.izler.guncelle(dt);
        this.doFx.update(dt);
    }

    private gemilerCiz(d: DurumPaketi, benId: string | null, ben: BenimGemi | null, dt: number, k: number, t: number): void {
        const gorulen = new Set<string>();
        for (const s of d.g) {
            gorulen.add(s.id);
            const benim = s.id === benId;
            let c = this.gemiler.get(s.id);
            if (!c) {
                c = gemiKur(benim);
                c.x = s.x; c.z = s.z; c.yon = s.yon;
                this.sahne.add(c.g);
                this.gemiler.set(s.id, c);
            }
            c.g.visible = !s.olu;
            if (s.olu) continue;
            let yon = s.yon;
            if (benim && ben) { c.x = ben.x; c.z = ben.z; yon = ben.yon; }
            else {
                c.x += (s.x - c.x) * k;
                c.z += (s.z - c.z) * k;
                yon = c.yon + fark(c.yon, s.yon) * k;
            }
            // Dönüşte yatış (eski moddaki gibi), alev yalnızca hareket varken uzar.
            const donus = fark(c.yon, yon);
            c.yon = yon;
            c.g.position.set(c.x, Y, c.z);
            c.g.rotation.y = yon;
            const yatis = THREE.MathUtils.clamp(-donus / Math.max(dt, 1e-3) * 0.5, -0.6, 0.6);
            c.model.rotation.z += (yatis - c.model.rotation.z) * Math.min(1, dt * 5);
            const hareket = benim && ben ? ben.hareket : s.h !== null;
            for (const a of c.alevler) {
                a.scale.z += ((hareket ? 1 : 0.22) - a.scale.z) * Math.min(1, dt * 8);
                a.scale.x = a.scale.y = 0.75 + a.scale.z * 0.25;
            }
            if (benim) this.gorunenBen.set(c.x, 0, c.z);
            this.dronlar(c, s, t);
            // Sıçrama hazırlığı: halka 5 sn'de gemiye doğru daralır ve parlar (ekip de görür).
            if (s.sj > 0 && !c.sarj) { c.sarj = ring(1, 0.05, 0x8fd8ff, 0); c.sarj.position.y = -3; c.g.add(c.sarj); }
            if (c.sarj) {
                const h = THREE.MathUtils.clamp(1 - s.sj / SICRAMA_HAZIRLIK, 0, 1);
                c.sarj.visible = s.sj > 0;
                c.sarj.scale.setScalar(95 - 60 * h);
                (c.sarj.material as THREE.MeshBasicMaterial).opacity = 0.25 + 0.7 * h;
            }
        }
        for (const [id, c] of this.gemiler) {
            if (gorulen.has(id)) continue;
            this.sahne.remove(c.g);
            for (const m of c.dronlar) this.sahne.remove(m);
            this.gemiler.delete(id);
        }
    }

    private dronlar(c: GemiCizim, s: OyuncuSatiri, t: number): void {
        while (c.dronlar.length < s.dr) {
            const m = new THREE.Mesh(dronGeo, dronMat);
            this.sahne.add(m);
            c.dronlar.push(m);
        }
        while (c.dronlar.length > s.dr) this.sahne.remove(c.dronlar.pop()!);
        c.dronlar.forEach((m, i) => {
            const p = dronKonumu(c, t, i, c.dronlar.length);
            m.position.set(p.x, Y + 6, p.z);
            m.rotation.y = Math.atan2(p.x - c.x, p.z - c.z) + Math.PI / 2;
        });
    }

    private buyuklerCiz(d: DurumPaketi, k: number): void {
        const gorulen = new Set<number>();
        for (const [id, tur, x, z, yon] of d.e) {
            gorulen.add(id);
            let b = this.buyukler.get(id);
            if (!b) {
                const boss = tur === 2;
                const yol = doModel(npcModeli(boss ? 5 : 3));
                const g = new THREE.Group();
                const model = yol
                    ? fitTo(modelLibrary.createModelContainer({ path: yol }, () => box(40, 16, 60, 0xff6a7a)), boss ? BOSS_BOY : ELIT_BOY)
                    : tint(fitTo(modelLibrary.createModelContainer({ path: boss ? MODEL_PATHS.ships.titan : MODEL_PATHS.ships.spectre },
                        () => box(40, 16, 60, 0xff6a7a)), boss ? BOSS_BOY : ELIT_BOY), 0xff3a2a, 0.5);
                g.add(model);
                const r = ring(boss ? D.BOSS.yaricap * 1.25 : D.ELIT.yaricap * 1.3, boss ? 4 : 2.5, TEHLIKE, boss ? 0.45 : 0.3);
                r.position.y = -6;
                g.add(r);
                b = { g, x, z, yon, boss };
                this.sahne.add(g);
                this.buyukler.set(id, b);
            }
            b.x += (x - b.x) * k;
            b.z += (z - b.z) * k;
            b.yon += fark(b.yon, yon) * k;
            b.g.position.set(b.x, Y, b.z);
            b.g.rotation.y = b.yon;
        }
        for (const [id, b] of this.buyukler) {
            if (gorulen.has(id)) continue;
            this.sahne.remove(b.g);
            this.buyukler.delete(id);
        }
    }

    private enkazlarCiz(d: DurumPaketi): void {
        for (const [id, x, z, durum] of d.en) {
            let e = this.enkazlar.get(id);
            if (!e) {
                const g = new THREE.Group();
                const yol = doModel(DO_GEMI.batik);
                const model = yol
                    ? fitTo(modelLibrary.createModelContainer({ path: yol }, () => box(90, 30, 140, 0x5a6070)), 230)
                    : tint(fitTo(modelLibrary.createModelContainer({ path: MODEL_PATHS.ships.titan }, () => box(90, 30, 140, 0x5a6070)), 230), 0x14202c, 0.25);
                model.rotation.set(0.35, (x * 0.013) % 6.28, 0.2);
                g.add(model);
                const halka = ring(D.ENKAZ_UYANMA, 4, 0x8fa3bf, 0.25);
                halka.position.y = -8;
                g.add(halka);
                g.position.set(x, 0, z);
                e = { g, halka, durum: -1 };
                this.sahne.add(g);
                this.enkazlar.set(id, e);
            }
            if (e.durum !== durum) {
                e.durum = durum;
                const mat = e.halka.material as THREE.MeshBasicMaterial;
                mat.color.setHex(durum === 1 ? TEHLIKE : durum === 2 ? 0xffd24a : 0x8fa3bf);
                mat.opacity = durum === 1 ? 0.55 : durum === 2 ? 0.12 : 0.25;
            }
            e.g.rotation.y += 0.0008;
        }
    }

    private alanlarCiz(d: DurumPaketi): void {
        const gorulen = new Set<number>();
        for (const a of d.al) {
            const id = a[0];
            gorulen.add(id);
            let c = this.alanlar.get(id);
            if (!c) {
                c = alanKur(a);
                this.sahne.add(c.g);
                this.alanlar.set(id, c);
            }
            const k = 1 - Math.max(0, a[8]) / Math.max(0.01, a[9]);
            const mat = c.dolum.material as THREE.MeshBasicMaterial;
            if (c.sekil === 0) { c.dolum.scale.setScalar(Math.max(0.001, a[4] * k)); mat.opacity = 0.3; }
            else if (c.sekil === 1) mat.opacity = 0.1 + 0.35 * k;
            else c.dolum.scale.set(a[4] * 2, 1, Math.max(0.001, c.boy * k));
            (c.taban.material as THREE.MeshBasicMaterial).opacity = 0.12 + 0.12 * k;
        }
        for (const [id, c] of this.alanlar) {
            if (gorulen.has(id)) continue;
            this.sahne.remove(c.g);
            c.g.traverse(o => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; m?.dispose(); });
            this.alanlar.delete(id);
        }
    }

    /** Kredi (instanced, dönerek süzülür; toplanan oyuncuya uçar), parçalar ve mayınlar. */
    private yerdekiler(dt: number, t: number): void {
        let i = 0;
        const sallan = (x: number, z: number, faz: number, olcek = 1) => {
            this.v.set(x, 6 + Math.sin(t * 3 + faz) * 2, z);
            this.q.setFromAxisAngle(this.yukari, t * 2 + faz);
            this.m4.compose(this.v, this.q, this.bir.set(olcek, olcek, olcek));
            this.kredi.setMatrixAt(i++, this.m4);
        };
        for (const [id, k] of this.ist.krediler) {
            if (i >= KREDI_KAP) break;
            sallan(k.x, k.z, id, k.deger >= 20 ? 1.6 : 1);
        }
        for (let j = this.ucanKredi.length - 1; j >= 0; j--) {
            const u = this.ucanKredi[j];
            u.t += dt;
            const h = this.gemiler.get(u.kim);
            if (!h || u.t > 0.6) { this.ucanKredi.splice(j, 1); continue; }
            const a = Math.min(1, dt * 9 + u.t * 0.4);
            u.x += (h.x - u.x) * a;
            u.z += (h.z - u.z) * a;
            if (Math.hypot(h.x - u.x, h.z - u.z) < 12) { this.ucanKredi.splice(j, 1); continue; }
            if (i < KREDI_KAP) sallan(u.x, u.z, j, 0.8);
        }
        this.kredi.count = i;
        this.kredi.instanceMatrix.needsUpdate = true;

        // Düşen parça: nadirlik renginde kutu + nabız atan halka (yalnız sahibi görür).
        for (const [id, p] of this.ist.dusenler) {
            let g = this.parcalar.get(id);
            if (!g) {
                g = new THREE.Group();
                const renk = N_RENK[p.n];
                const kutu = new THREE.Mesh(new THREE.BoxGeometry(14, 14, 14),
                    new THREE.MeshStandardMaterial({ color: renk, emissive: renk, emissiveIntensity: 0.9, metalness: 0.3, roughness: 0.4 }));
                kutu.position.y = 10;
                kutu.name = 'kutu';
                const r = ring(26, 3, renk, 0.7);
                r.name = 'halka';
                const sutun = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 120, 8, 1, true),
                    new THREE.MeshBasicMaterial(toplamali(null, renk, 0.35)));
                sutun.position.y = 60;
                g.add(kutu, r, sutun);
                g.position.set(p.x, 0, p.z);
                this.sahne.add(g);
                this.parcalar.set(id, g);
            }
            const kutu = g.getObjectByName('kutu')!;
            kutu.rotation.y = t * 1.5;
            kutu.rotation.x = t * 0.7;
            const nabiz = 1 + Math.sin(t * 4 + id) * 0.12;
            g.getObjectByName('halka')!.scale.setScalar(nabiz);
        }
        for (const [id, g] of this.parcalar) {
            if (this.ist.dusenler.has(id)) continue;
            this.sahne.remove(g);
            this.parcalar.delete(id);
        }

        for (const [id, m] of this.ist.mayinlar) {
            let mesh = this.mayinlar.get(id);
            if (!mesh) {
                mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(8, 0),
                    new THREE.MeshStandardMaterial({ color: 0x40464f, emissive: 0xff5a3a, emissiveIntensity: 0, metalness: 0.7, roughness: 0.35 }));
                mesh.position.set(m.x, 6, m.z);
                this.sahne.add(mesh);
                this.mayinlar.set(id, mesh);
            }
            const yas = (performance.now() - m.t) / 1000;
            const mat = mesh.material as THREE.MeshStandardMaterial;
            mat.emissiveIntensity = yas < D.MAYIN_KURULMA ? 0.15 : 0.5 + 0.5 * Math.max(0, Math.sin(t * 6 + id));
            mesh.rotation.y = t * 0.8 + id;
        }
        for (const [id, mesh] of this.mayinlar) {
            if (this.ist.mayinlar.has(id)) continue;
            this.sahne.remove(mesh);
            mesh.geometry.dispose();
            (mesh.material as THREE.Material).dispose();
            this.mayinlar.delete(id);
        }
    }

    private tasimaCiz(d: DurumPaketi, k: number): void {
        if (!d.T) {
            if (this.tasima) { this.sahne.remove(this.tasima.g); this.tasima = null; }
            return;
        }
        const [x, z, yon] = d.T;
        if (!this.tasima) {
            const g = new THREE.Group();
            const model = fitTo(modelLibrary.createModelContainer({ path: MODEL_PATHS.motherships.mothership_1 },
                () => box(120, 50, 300, 0x8a94a8)), D.TASIMA_YARICAP * 2.6);
            // mothership_1: pruva -Z; sim'de +Z ileri.
            model.rotation.y = Math.PI;
            g.add(model);
            const r = ring(D.TASIMA_YARICAP + 30, 4, DOST_RENK, 0.4);
            r.position.y = -10;
            g.add(r);
            this.sahne.add(g);
            this.tasima = { g, x, z, yon };
        }
        const T = this.tasima;
        T.x += (x - T.x) * k;
        T.z += (z - T.z) * k;
        T.yon += fark(T.yon, yon) * k;
        T.g.position.set(T.x, 14, T.z);
        T.g.rotation.y = T.yon;
    }

    private istasyonCiz(d: DurumPaketi): void {
        const yer = d.w.ist ?? (d.w.f === 'hangar' ? { x: D.GIRIS.x, z: D.GIRIS.z - 520 } : null);
        const anahtar = yer ? `${yer.x},${yer.z}` : '';
        if (anahtar === this.istasyonYer) return;
        this.istasyonYer = anahtar;
        if (this.istasyon) { this.sahne.remove(this.istasyon); this.istasyon = null; }
        if (!yer) return;
        const yol = doModel(DO_GEMI.istasyon);
        const g = yol
            ? fitTo(modelLibrary.createModelContainer({ path: yol }, () => box(160, 60, 160, 0x6a7a90)), 420)
            : tint(fitTo(modelLibrary.createModelContainer({ path: MODEL_PATHS.structures.base }, () => box(160, 60, 160, 0x6a7a90)), 420), 0x1a3050, 0.25);
        g.position.set(yer.x, -20, yer.z);
        this.istasyon = g;
        this.sahne.add(g);
    }

    private mermilerCiz(dt: number, d: DurumPaketi, benId: string | null): void {
        for (const m of this.mermiler) {
            if (!m.aktif) continue;
            const h = this.konum(m.hedef, d, benId);
            if (h) { m.tx = h.x; m.tz = h.z; }
            const dx = m.tx - m.x, dz = m.tz - m.z, uz = Math.hypot(dx, dz);
            const adim = m.hiz * dt;
            if (uz <= adim + 4) {
                m.aktif = false;
                m.m.visible = false;
                this.isabet(m, d);
                continue;
            }
            m.x += dx / uz * adim;
            m.z += dz / uz * adim;
            m.m.position.set(m.x, 18, m.z);
            m.m.rotation.y = Math.atan2(dx, dz);
        }
    }

    /** Varış: gövde kıvılcımı ya da kalkan kubbesi (saniyede sınırlı). */
    private isabet(m: Mermi, d: DurumPaketi): void {
        const yon = Math.atan2(m.tx - m.x, m.tz - m.z);
        if (m.kod === SILAH_KODU.roket) { this.patlama.ekle(m.tx, m.tz, 46); return; }
        if (this.kivilcim < 1) return;
        this.kivilcim--;
        if (typeof m.hedef === 'string' && m.hedef !== 'T') {
            const g = this.gemiler.get(m.hedef);
            const sat = d.g.find(x => x.id === m.hedef);
            if (g && sat && sat.kal > 0 && this.doFx.kalkan(g.g, yon + Math.PI, 34)) return;
        }
        if (!this.doFx.govde(m.tx, m.tz, yon, m.kod === SILAH_KODU.boss ? 60 : 30)) {
            this.fx.createHitSpark({ x: m.tx, y: 14, z: m.tz });
        }
    }

    /** Kilit halkası: beyaz seçili, kırmızı saldırı açık. */
    private kilitCiz(d: DurumPaketi, benId: string | null, t: number): void {
        const ben = d.g.find(x => x.id === benId);
        const id = ben && !ben.olu ? ben.k : null;
        const h = id !== null ? this.konum(id, d, benId) : null;
        this.kilit1.visible = this.kilit2.visible = !!h;
        if (!h || id === null) return;
        const buyuk = d.e.find(x => x[0] === id);
        const kucuk = buyuk ? null : this.ist.suru.get(id as number);
        const r = buyuk ? (buyuk[1] === 2 ? D.BOSS.yaricap * 1.3 : D.ELIT.yaricap * 1.4) : (kucuk ? kucukYaricap(kucuk) : D.GEZGIN.yaricap) * 1.9;
        const renk = ben!.s ? 0xff4d4d : 0xffffff;
        const hiz = ben!.s ? 2.6 : 0.9;
        for (const [i, halka] of [this.kilit1, this.kilit2].entries()) {
            (halka.material as THREE.MeshBasicMaterial).color.setHex(renk);
            halka.position.set(h.x, 14, h.z);
            halka.scale.setScalar(r * (i ? 1 + (ben!.s ? Math.sin(t * 9) * 0.05 : 0) : 1));
            halka.rotation.z = t * hiz * (i ? -0.6 : 1);
        }
    }

    /**
     * Üç geçiş: arka plan + gök, derinlik temizlenir, oyun düzlemi. Gezegen ne
     * kadar büyük olursa olsun gemilerin önüne geçmez.
     */
    ciz(r: THREE.WebGLRenderer, kamera: THREE.PerspectiveCamera, odak: THREE.Vector3): void {
        r.autoClear = false;
        r.clear();
        if (this.gokDunya) this.gok.ciz(r, kamera, odak);
        r.clearDepth();
        r.render(this.sahne, kamera);
    }

    /** Hareket işareti (tıklanan nokta). */
    isaret(x: number, z: number): void {
        this.fx.showMoveIndicator({ x, y: 0, z });
    }

    /** İmlecin yakınındaki düşman (Gezgin, Avcı, Elit, Boss): kenarına en yakının id'si. */
    dusmanBul(x: number, z: number, tolerans: number): number | null {
        let en: number | null = null, enD = tolerans;
        for (const s of this.ist.suru.values()) {
            const d = Math.hypot(s.x - x, s.z - z) - kucukYaricap(s);
            if (d < enD) { enD = d; en = s.id; }
        }
        for (const [id, b] of this.buyukler) {
            const d = Math.hypot(b.x - x, b.z - z) - (b.boss ? D.BOSS.yaricap : D.ELIT.yaricap);
            if (d < enD) { enD = d; en = id; }
        }
        return en;
    }
}
