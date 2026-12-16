// Sahne: sunucunun dünyasını çizer, hiçbir şeyi değiştirmez.
// Gök (yıldız, gezegenler) ayrı geçişte, oyun düzlemi üstte (gok.ts).
// Sürü ve Kredi InstancedMesh: 500 düşman birkaç çizim çağrısı. Mermi,
// patlama, şimşek ve halka efektleri havuzdan gelir — kare başına yeni
// malzeme/doku yok.

import * as THREE from 'three';
import { modelLibrary } from '../rendering/ModelLibrary';
import type { EffectsManager } from '../rendering/EffectsManager';
import type { FlareKaynak } from './flareKaynak';
import { GokKatmani, type GokDunya } from './gok';
import { ALAN, ALAN_RENK, AlanVfx, alanIstegi } from './alanVfx';
import { YildizIsigi } from './isik';
import { uzayPaleti } from './uzayArka';
import { DOKU, DO_GEMI, DoEfektler, doModel, npcModeli } from './do';
import { fitTo, isinDokusu } from './cizim';
import { GOK_ILERI } from './cisimler';
import { IsaretVfx } from './isaretVfx';
import { KalkanVfx } from './kalkanVfx';
import { generateSystem, sistemKonumlari, type Planet, type StarSystem } from '../../shared/oyun/sistem';
import { D } from '../../shared/oyun/denge';
import { ALAN_KODU, OLUM_KODU, SILAH_KODU, dronKonumu, type Olay } from '../../shared/oyun/dunya';
import { DUSMAN_BAYRAK, type DurumPaketi, type OyuncuSatiri } from '../../shared/oyun/ag';
import { sistemBul } from '../../shared/oyun/galaksi';
import { SC } from '../../shared/oyun/supercruise';
import { KivilcimHavuzu } from '../vfx/KivilcimHavuzu';
import type { VfxTextureAtlas } from '../vfx/ProceduralVfxTextures';
import { GemiTepki } from './gemiTepki';
import { SupercruiseVfx } from './supercruiseVfx';
import { PatlamaVfx } from './patlamaVfx';
import { ses } from './ses';
import { ObjektifCizim } from './objektifCizim';
import { buildGemi3D, gemi3DGuncelle, type Gemi3DKaydi } from './gemiler3d';
import type { HalkaTur } from '../../shared/oyun/halka';
import type { Istemci, SuruG } from './istemci';
import type { TahminDurum } from './tahmin';

export const Y = 14;                // gemilerin düzlemden yüksekliği (tıklama da bu düzleme düşer)
/** Sürü gemilerin altında uçar: kalabalık gemini örtmesin. */
const Y_SURU = 3;
const SURU_BOY = 30;
const ELIT_BOY = 120;
const BOSS_BOY = 270;
const SURU_KAP = D.DUSMAN_TAVAN + 40;
const KREDI_KAP = 900;
/** Nadirlik renkleri (oyun.css --n0..--n4 ile aynı sıra). */
export const N_RENK = [0xc4ccd8, 0x5fd068, 0x4aa8ff, 0xb86bff, 0xff9a2e];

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
            im.castShadow = im.receiveShadow = true;
            im.count = 0;
            im.frustumCulled = false;
            sahne.add(im);
            this.parcalar.push(im);
        }
    }

    guncelle(ist: Istemci, ox: number, oz: number): void {
        let i = 0;
        for (const s of ist.suru.values()) {
            if (i >= SURU_KAP) break;
            this.p.set(s.x - ox, Y_SURU, s.z - oz);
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

// ---------------------------------------------------------------- kısa ömürlü düz efektler

interface Iz { m: THREE.Mesh; wx: number; wz: number; t: number; aktif: boolean }
const SIMSEK_OMUR = 0.28;

class Izler {
    private liste: Iz[] = [];
    private seritGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5);

    constructor(private sahne: THREE.Scene) {}

    private al(): Iz {
        let iz = this.liste.find(v => !v.aktif);
        if (!iz) {
            const m = new THREE.Mesh(this.seritGeo, new THREE.MeshBasicMaterial(toplamali(serit())));
            m.renderOrder = 7;
            this.sahne.add(m);
            iz = { m, wx: 0, wz: 0, t: 0, aktif: false };
            this.liste.push(iz);
        }
        iz.aktif = true;
        iz.t = 0;
        iz.m.visible = true;
        return iz;
    }

    simsek(noktalar: number[], ox = 0, oz = 0): void {
        for (let i = 0; i + 3 < noktalar.length; i += 2) {
            const xA = noktalar[i], zA = noktalar[i + 1];
            const dx = noktalar[i + 2] - xA, dz = noktalar[i + 3] - zA, d = Math.hypot(dx, dz) || 1;
            const nx = -dz / d, nz = dx / d;
            let x0 = xA, z0 = zA;
            for (let b = 1; b <= 3; b++) {
                const sap = b === 3 ? 0 : (Math.random() - 0.5) * Math.min(60, d * 0.35);
                const x1 = xA + dx * b / 3 + nx * sap, z1 = zA + dz * b / 3 + nz * sap;
                this.parca(x0, z0, x1, z1, ox, oz);
                x0 = x1; z0 = z1;
            }
        }
    }

    private parca(x0: number, z0: number, x1: number, z1: number, ox: number, oz: number): void {
        if (this.liste.length > 160 && !this.liste.some(v => !v.aktif)) return;
        const iz = this.al();
        iz.wx = x0; iz.wz = z0;
        const dx = x1 - x0, dz = z1 - z0;
        iz.m.position.set(x0 - ox, 22, z0 - oz);
        iz.m.rotation.y = Math.atan2(dx, dz);
        iz.m.scale.set(14, 1, Math.hypot(dx, dz));
        (iz.m.material as THREE.MeshBasicMaterial).color.setHex(0xbfe4ff);
    }

    guncelle(dt: number, ox: number, oz: number): void {
        for (const iz of this.liste) {
            if (!iz.aktif) continue;
            iz.t += dt;
            iz.m.position.set(iz.wx - ox, 22, iz.wz - oz);
            const k = Math.min(1, iz.t / SIMSEK_OMUR);
            (iz.m.material as THREE.MeshBasicMaterial).opacity = 1 - k;
            if (k >= 1) { iz.aktif = false; iz.m.visible = false; }
        }
    }
}

// ---------------------------------------------------------------- oyuncu gemisi

interface GemiCizim {
    g: THREE.Group;
    model: THREE.Object3D;
    dronlar: THREE.Object3D[];
    tepki: GemiTepki;
    vx: number; vz: number;
    rec: Gemi3DKaydi;
    /** Son görülen kalkan: sıfıra düştüğü an kırılma oynar. */
    kal: number;
    yon: number;
    x: number; z: number;
}

function doKlon(yol: string, boy: number): THREE.Group {
    const g = new THREE.Group();
    const k = doModel(yol);
    if (!k) return g;
    const raw = modelLibrary.createModelContainer({ path: k }, () => new THREE.Group());
    raw.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(raw);
    const c = new THREE.Vector3();
    b.getCenter(c);
    raw.position.sub(c);
    const w = new THREE.Group();
    w.add(raw);
    g.add(fitTo(w, boy));
    return g;
}

function gemiKur(benim: boolean, gemiId = 1, halkaTur: HalkaTur = 'kervan', halka2Tur: HalkaTur | null = null): GemiCizim {
    const rec = buildGemi3D(gemiId, halkaTur, halka2Tur, benim);
    return { g: rec.g, model: rec.model, dronlar: [], tepki: new GemiTepki(), vx: 0, vz: 0, rec, kal: 0, yon: 0, x: 0, z: 0 };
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
    private patlama!: PatlamaVfx;
    private izler!: Izler;
    private gemiler = new Map<string, GemiCizim>();
    private buyukler = new Map<number, { g: THREE.Group; x: number; z: number; yon: number; boss: boolean; onAci: number }>();
    private kalkan = new KalkanVfx();
    private enkazlar = new Map<string, { g: THREE.Group; wx: number; wz: number }>();
    private alan!: AlanVfx;
    private havuz!: KivilcimHavuzu;
    /** Parçacıkların saati: sunucu saati düzeltilirken geri sıçrayabilir. */
    private saat = 0;
    private parcalar = new Map<number, THREE.Object3D>();
    private mayinlar = new Map<number, { m: THREE.Group; matlar: THREE.MeshStandardMaterial[]; wx: number; wz: number }>();
    private kredi!: THREE.InstancedMesh;
    private ucanKredi: { x: number; z: number; kim: string; t: number }[] = [];
    private mermiler: Mermi[] = [];
    private mermiMat = new Map<THREE.Texture, THREE.MeshBasicMaterial>();
    private istasyon: THREE.Group | null = null;
    private istasyonKurulu = false;
    private isaretler!: IsaretVfx;
    private ekran = new THREE.Vector2();
    private isik: YildizIsigi;
    private kurulanSis = '';
    private sys: StarSystem | null = null;
    private gokDunya: GokDunya | null = null;
    private scVfx!: SupercruiseVfx;
    private objCiz!: ObjektifCizim;
    private kivilcim = 0;
    private suruPatlama = 0;
    private gorunenBen = new THREE.Vector3();
    /** Floating Origin: her kare kendi gemimizin dünya konumu (tüm 3B çizim bundan çıkarılır). */
    ox = 0;
    oz = 0;
    private m4 = new THREE.Matrix4();
    private q = new THREE.Quaternion();
    private v = new THREE.Vector3();
    private bir = new THREE.Vector3(1, 1, 1);
    private yukari = new THREE.Vector3(0, 1, 0);
    private _seenStr = new Set<string>();
    private _seenNum = new Set<number>();

    constructor(private sahne: THREE.Scene, r: THREE.WebGLRenderer, private fx: EffectsManager, private ist: Istemci) {
        this.doFx = new DoEfektler(sahne);
        this.isik = new YildizIsigi(sahne, r);
    }

    /** Modeller önceden yüklenmiş olmalı (fitTo yedek kutuyu ölçmesin). */
    init(atlas: VfxTextureAtlas): void {
        this.sahne.background = null;
        this.suru = new SuruCizim(this.sahne);
        this.patlama = new PatlamaVfx(this.sahne);
        this.izler = new Izler(this.sahne);
        this.alan = new AlanVfx(this.sahne);
        this.havuz = new KivilcimHavuzu(this.sahne);
        this.sahne.add(this.gok.uzay.toz);
        this.scVfx = new SupercruiseVfx(this.sahne, atlas);
        this.isaretler = new IsaretVfx(this.sahne, this.gok.sahne);
        this.objCiz = new ObjektifCizim(this.sahne);

        // Kredi parçacıkları: gerçek DarkOrbit ore-prometium kristali (InstancedMesh — 1 çizim çağrısı)
        let kg: THREE.BufferGeometry | null = null;
        let km: THREE.Material | null = null;
        const krediYol = doModel(DO_GEMI.kredi);
        if (krediYol) {
            const kModel = doKlon(krediYol, 15);
            kModel.updateMatrixWorld(true);
            kModel.traverse(o => {
                const mesh = o as THREE.Mesh;
                if (kg || !mesh.isMesh) return;
                kg = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
                const src = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
                if (src && (src as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
                    const c = (src as THREE.MeshStandardMaterial).clone();
                    c.emissive = new THREE.Color(0xffc940);
                    c.emissiveIntensity = 1.15;
                    km = c;
                } else km = src;
            });
        }
        this.kredi = new THREE.InstancedMesh(
            kg ?? new THREE.BufferGeometry(),
            km ?? new THREE.MeshBasicMaterial({ color: 0xffd24a, toneMapped: false }),
            KREDI_KAP,
        );
        this.kredi.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.kredi.count = 0;
        this.kredi.frustumCulled = false;
        this.sahne.add(this.kredi);


    }

    /**
     * Sistem değişti: gök yeniden kurulur, eski sistemin her şeyi sökülür.
     *
     * shortcut: gök sistem üreticisinden gelir ama yerler sabit: yıldız uzakta,
     * bir gezegen oyun alanının kıyısında (savaşın arkasını doldurup okunmaz
     * yapmasın), öbürleri ufukta. Yer türüne özel gök istenirse burası değişir.
     */
    /** Sistem değişti: 1:1 gerçek yıldız sistemi kurulur, eski sistemin nesneleri sökülür. */
    private sistemKur(d: DurumPaketi): void {
        if (!d.w.sis) return;
        this.kurulanSis = d.w.sis;
        const sis = sistemBul(d.w.sis);
        const s = generateSystem(sis?.tohum ?? d.w.tohum, sis?.yildiz, !!sis?.han);
        sistemKonumlari(s, d.w.t);
        this.sys = s;
        this.gokDunya = {
            seed: sis?.tohum ?? d.w.tohum,
            bolge: sis?.bolge ?? 'yol',
            star: s.star,
            planets: s.planets,
            moons: s.moons,
            belts: s.belts,
            t: d.w.t,
            velX: 0,
            velZ: 0,
            ftlOran: 0,
        };
        this.isik.sistem(s.star, uzayPaleti(s.star.kind, this.gokDunya.bolge));

        for (const c of this.gemiler.values()) {
            this.sahne.remove(c.g);
            for (const m of c.dronlar) this.sahne.remove(m);
        }
        this.gemiler.clear();
        for (const g of this.buyukler.values()) this.sahne.remove(g.g);
        this.buyukler.clear();
        for (const e of this.enkazlar.values()) this.sahne.remove(e.g);
        this.enkazlar.clear();
        for (const m of this.mermiler) { m.aktif = false; m.m.visible = false; }
        if (this.istasyon) { this.sahne.remove(this.istasyon); this.istasyon = null; this.istasyonKurulu = false; }
        this.ucanKredi.length = 0;
        this.suru.temizle();
    }

    // ---------------------------------------------------------------- olaylar

    olaylar(d: DurumPaketi, benId: string | null): void {
        if (d.w.sis && d.w.sis !== this.kurulanSis && d.gx.yd <= 0) this.sistemKur(d);
        this.kivilcim = Math.min(this.kivilcim + 2, 14);
        this.suruPatlama = 30;
        for (const o of d.ol) this.olay(o, d, benId);
    }

    private olay(o: Olay, d: DurumPaketi, benId: string | null): void {
        switch (o[0]) {
            case 'tarama':
                this.patlama.dalga(o[2], o[3], 2600, ALAN_RENK.sensor, 1.3);
                if (o[1] === benId) ses.tarama();
                break;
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
                let ox = k.x, oz = k.z;
                if (kod === SILAH_KODU.lazer && ek > 0) {
                    const dx = h.x - k.x, dz = h.z - k.z, l = Math.hypot(dx, dz) || 1;
                    const kay = (ek % 2 ? 1 : -1) * Math.ceil(ek / 2) * 11;
                    ox += -dz / l * kay;
                    oz += dx / l * kay;
                }
                this.mermi(ox, oz, hedef, h.x, h.z, kod, n);
                if (kaynak === benId) {
                    if (kod === SILAH_KODU.roket) ses.roket();
                    else if (kod === SILAH_KODU.lazer && ek === 0) ses.lazer();
                }
                break;
            }
            case 'b': {
                const [, x, z, r, kod] = o;
                const sicrama = kod === ALAN_KODU.sicrama;
                if (kod === ALAN_KODU.sok) ses.sok();
                if (kod === ALAN_KODU.patlama) {
                    this.patlama.patlatici(x, z, r);
                    ses.patlama('kucuk');
                } else if (kod === ALAN_KODU.roket || kod === ALAN_KODU.mayin) {
                    this.patlama.dalga(x, z, Math.max(46, r), kod === ALAN_KODU.roket ? 0x6fe8ff : 0xffb84d);
                    ses.patlama('kucuk');
                } else {
                    this.patlama.dalga(x, z, r, kod === ALAN_KODU.sok ? 0x6fe8ff : kod === ALAN_KODU.enkaz ? 0xffd24a : sicrama ? 0x8fd8ff : ALAN_RENK.tehlike,
                        kod === ALAN_KODU.sok ? 0.45 : sicrama ? 0.6 : 0.35);
                }
                break;
            }
            case 'y': this.izler.simsek(o[1], this.ox, this.oz); ses.yildirim(); break;
            case 'o': {
                const [, , x, z, kod] = o;
                const kucuk = kod === OLUM_KODU.suru || kod === OLUM_KODU.avci;
                if (kucuk && this.suruPatlama-- <= 0) break;
                const boy = kucuk ? (kod === OLUM_KODU.avci ? 50 : 40) : kod === OLUM_KODU.elit ? 150 : kod === OLUM_KODU.boss ? 340 : 120;
                this.patlama.dusmanOlum(x, z, boy, kod === OLUM_KODU.boss);
                ses.patlama(kod === OLUM_KODU.boss ? 'boss' : kod === OLUM_KODU.elit ? 'elit' : 'kucuk');
                break;
            }
            case 'K': {
                const k = this.ist.krediler.get(o[1]);
                if (k && this.ucanKredi.length < 200) this.ucanKredi.push({ x: k.x, z: k.z, kim: o[2], t: 0 });
                if (o[2] === benId) ses.kredi();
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
        m.m.position.set(x - this.ox, 18, z - this.oz);
        m.m.rotation.y = Math.atan2(tx - x, tz - z);
    }

    // ---------------------------------------------------------------- konumlar

    konum(id: string | number, d: DurumPaketi | null, benId: string | null): { x: number; z: number } | null {
        if (typeof id === 'string') {
            if (id === benId) return this.gorunenBen;
            return this.gemiler.get(id) ?? this.ist.konum(d, id);
        }
        return this.buyukler.get(id) ?? this.ist.konum(d, id);
    }

    // ---------------------------------------------------------------- her kare (Birleşik Floating Origin)

    guncelle(d: DurumPaketi, benId: string | null, ben: TahminDurum | null, dt: number, tSunucu: number): void {
        if (d.w.sis && d.w.sis !== this.kurulanSis && d.gx.yd <= 0) this.sistemKur(d);

        // Floating Origin'i kendi gemimizin gerçek 64-bit konumuna kilitle
        const meSat = d.g.find(x => x.id === benId);
        if (ben) { this.ox = ben.x; this.oz = ben.z; }
        else if (meSat) { this.ox = meSat.x; this.oz = meSat.z; }

        if (this.sys && this.gokDunya) {
            sistemKonumlari(this.sys, tSunucu);
            this.gokDunya.t = tSunucu;
            const hiz = ben?.hiz ?? meSat?.v ?? 0;
            const yon = ben?.yon ?? meSat?.yon ?? 0;
            this.gokDunya.velX = Math.sin(yon) * hiz;
            this.gokDunya.velZ = Math.cos(yon) * hiz;
            this.gokDunya.ftlOran = Math.max(0, Math.min(1, (hiz - SC.FTL_ESIK * 0.85) / (SC.V_MAX - SC.FTL_ESIK * 0.85)));
            this.gok.guncelle(this.gokDunya, this.ox, this.oz, dt);
            this.isikGuncelle(this.sys);
        }

        this.havuz.guncelle(this.ox, this.oz, this.saat += dt);
        this.alan.basla();
        for (const a of d.al) this.alan.ekle(alanIstegi(a));   // tehlike önce: yer biterse süs düşer
        const k = 1 - Math.exp(-12 * dt);
        this.gemilerCiz(d, benId, ben, dt, k, tSunucu);
        this.suru.guncelle(this.ist, this.ox, this.oz);
        this.buyuklerCiz(d, k);
        this.enkazlarCiz(d);
        this.yerdekiler(dt, tSunucu);
        this.istasyonCiz(d);
        this.mermilerCiz(dt, d, benId);
        this.kilitCiz(d, benId, dt, tSunucu);
        this.patlama.guncelle(dt, this.ox, this.oz, this.alan);
        this.izler.guncelle(dt, this.ox, this.oz);
        this.doFx.update(dt);
        this.kalkan.guncelle(dt, tSunucu);
        this.scVfx.guncelle(ben ?? (meSat ? { x: meSat.x, z: meSat.z, yon: meSat.yon, hiz: meSat.v, cekim: meSat.ck } : null), this.ox, this.oz, tSunucu);
        this.objCiz.guncelle(d, this.ox, this.oz, dt, tSunucu, this.alan, this.isaretler, !!meSat?.s || (ben?.hiz ?? 0) > 240);
        for (const p of d.poi) {
            // Gökte gövdesi olmayan yerler (han, karşılaşma) etiketin üstünde küçük bir yıldızla durur
            if (p.tur !== 'han' && p.tur !== 'hikaye') continue;
            const x = p.x - this.ox, z = p.z - this.oz, u = Math.hypot(x, z);
            if (u > 900 && u < 95_000) this.isaretler.uzakYer(this.v.set(x, 0, z).addScaledVector(GOK_ILERI, 60_000), p.tur === 'han' ? 0x7fdcff : 0xffd88a);
        }
        this.alan.bitir(this.ox, this.oz, tSunucu);
        this.isaretler.bitir(this.ox, this.oz, dt, tSunucu, this.ekran.set(innerWidth, innerHeight));
    }

    private isikGuncelle(s: StarSystem): void {
        let yakin: Planet | null = null, enYakin = Infinity;
        for (const p of s.planets) {
            const d2 = (p.pos.x - this.ox) ** 2 + (p.pos.z - this.oz) ** 2;
            if (d2 < enYakin) { enYakin = d2; yakin = p; }
        }
        this.isik.guncelle(s.star.pos.x - this.ox, s.star.pos.z - this.oz,
            yakin && { x: yakin.pos.x - this.ox, z: yakin.pos.z - this.oz, r: yakin.radius, renk: yakin.renk });
    }

    flare(): FlareKaynak[] {
        return this.gokDunya ? this.gok.flare(this.gokDunya) : [];
    }

    get gokKamera(): THREE.OrthographicCamera {
        return this.gok.kamera;
    }

    gokKameraHazirla(ana: THREE.PerspectiveCamera): void {
        this.gok.kameraGuncelle(ana);
    }

    private gemilerCiz(d: DurumPaketi, benId: string | null, ben: TahminDurum | null, dt: number, k: number, t: number): void {
        const gorulen = this._seenStr;
        gorulen.clear();
        for (const s of d.g) {
            gorulen.add(s.id);
            const benim = s.id === benId;
            let c = this.gemiler.get(s.id);
            const h2 = s.h2t ?? null;
            if (c && (c.rec.gemiId !== s.gid || c.rec.halkaTur !== s.ht || c.rec.halka2Tur !== h2)) {
                this.sahne.remove(c.g);
                for (const m of c.dronlar) this.sahne.remove(m);
                c = undefined;
            }
            let yeniKuruldu = false;
            if (!c) {
                c = gemiKur(benim, s.gid ?? 1, s.ht ?? 'kervan', h2);
                c.x = s.x; c.z = s.z; c.yon = s.yon;
                c.g.rotation.y = s.yon;
                this.sahne.add(c.g);
                this.gemiler.set(s.id, c);
                yeniKuruldu = true;
            }
            c.g.visible = !s.olu;
            if (s.olu) continue;
            let yon = s.yon;
            if (benim && ben) { c.x = ben.x; c.z = ben.z; c.vx = ben.vx; c.vz = ben.vz; yon = ben.yon; }
            else {
                const ox = c.x, oz = c.z;
                const hata = Math.hypot(s.x - c.x, s.z - c.z);
                if (hata > 3000) { c.x = s.x; c.z = s.z; }
                else { c.x += (s.x - c.x) * k; c.z += (s.z - c.z) * k; }
                yon = yeniKuruldu ? s.yon : c.yon + fark(c.yon, s.yon) * k;
                const a = 1 - Math.exp(-10 * dt);
                if (dt > 0 && hata < 3000) { c.vx += ((c.x - ox) / dt - c.vx) * a; c.vz += ((c.z - oz) / dt - c.vz) * a; }
            }
            c.yon = yon;
            c.g.position.set(c.x - this.ox, Y, c.z - this.oz);
            c.g.rotation.y = yon;
            const hiz = benim && ben ? ben.hiz : s.v;
            const ftlO = Math.max(0, Math.min(1, (hiz - SC.FTL_ESIK * 0.8) / (SC.V_MAX - SC.FTL_ESIK)));
            gemi3DGuncelle(c.rec, dt, t, s.oz ?? 1, ftlO, s.sj > 0, s.va === 1);
            const tepki = c.tepki.adim(dt, c.vx, c.vz, yon);
            c.model.rotation.set(tepki.yunus, 0, tepki.yatis);
            c.rec.alev.guncelle(dt, t, Math.min(1, hiz / Math.max(60, s.hz)) + (benim && ben ? ben.gaz : s.gaz) * 0.6);
            if (ftlO < 0.02) this.egzoz(c, tepki.rcs, dt, hiz / Math.max(60, s.hz));
            if (s.gid === 4) this.kalkan.kubbe(c.g, 220, s.va === 1);
            if (c.kal > 0 && s.kal <= 0) this.kalkan.kirilma(c.g, 44);
            c.kal = s.kal;
            if (benim) this.gorunenBen.set(c.x, 0, c.z);
            this.dronlar(c, s, t);
        }
        for (const [id, c] of this.gemiler) {
            if (gorulen.has(id)) continue;
            this.sahne.remove(c.g);
            for (const m of c.dronlar) this.sahne.remove(m);
            this.gemiler.delete(id);
        }
    }

    /** Motorlardan kısa iz, iticilerden gaz püskürtmesi. */
    private egzoz(c: GemiCizim, rcs: readonly number[], dt: number, gaz: number): void {
        const sn = Math.sin(c.yon), cs = Math.cos(c.yon), r = () => Math.random() - 0.5;
        const dunya = (v: THREE.Vector3) => ({ x: c.x + v.x * cs + v.z * sn, y: Y + v.y, z: c.z - v.x * sn + v.z * cs });
        for (const m of c.rec.soket.motor) {
            if (gaz < 0.15 || Math.random() > dt * 34 * gaz) continue;
            this.havuz.sac(1, () => ({
                ...dunya(m), vx: -sn * 55 + c.vx * 0.35 + r() * 14, vy: r() * 10, vz: -cs * 55 + c.vz * 0.35 + r() * 14,
                omur: 0.3 + Math.random() * 0.25, boy: 1.5, uzama: 0.02, surtunme: 2, renk: 0x6ab8ff, guc: 0.7, tur: 2,
            }));
        }
        rcs.forEach((g, i) => {
            const m = c.rec.soket.rcs[i];
            if (!m || g < 0.15 || Math.random() > dt * 110) return;
            const yx = [1, -1, 0, 0][i], yz = [0, 0, 1, -1][i];   // gövdenin yerel yüzü
            this.havuz.sac(1, () => ({
                ...dunya(m), vx: (yx * cs + yz * sn) * 95 + c.vx + r() * 22, vy: r() * 16, vz: (-yx * sn + yz * cs) * 95 + c.vz + r() * 22,
                omur: 0.09 + Math.random() * 0.07, boy: 1.2, uzama: 0.035, surtunme: 5, renk: 0xbfdcff, guc: 0.42 * g, tur: 1,
            }));
        });
    }

    private dronlar(c: GemiCizim, s: OyuncuSatiri, t: number): void {
        while (c.dronlar.length < s.dr) {
            const m = doKlon(DO_GEMI.dron, 22);
            this.sahne.add(m);
            c.dronlar.push(m);
        }
        while (c.dronlar.length > s.dr) this.sahne.remove(c.dronlar.pop()!);
        c.dronlar.forEach((m, i) => {
            const p = dronKonumu(c, t, i, c.dronlar.length);
            m.position.set(p.x - this.ox, Y + 6, p.z - this.oz);
            m.rotation.y = Math.atan2(p.x - c.x, p.z - c.z) + Math.PI / 2;
        });
    }

    private buyuklerCiz(d: DurumPaketi, k: number): void {
        const gorulen = this._seenNum;
        gorulen.clear();
        for (const [id, tur, x, z, yon] of d.e) {
            gorulen.add(id);
            let b = this.buyukler.get(id);
            if (!b) {
                const boss = tur === 2;
                const yolHarita: Record<number, string> = {
                    1: DO_GEMI.elit,
                    2: DO_GEMI.boss,
                    3: DO_GEMI.kalkanli,
                    4: DO_GEMI.topcu,
                    5: DO_GEMI.yuva,
                    6: DO_GEMI.mayinci,
                    7: DO_GEMI.baglayici,
                    8: DO_GEMI.bekci,
                    9: DO_GEMI.kapan,
                    10: DO_GEMI.tasiyici,
                    11: DO_GEMI.yansitici,
                };
                const boyHarita: Record<number, number> = {
                    1: ELIT_BOY,
                    2: BOSS_BOY,
                    3: 68,
                    4: 74,
                    5: 92,
                    6: 58,
                    7: 64,
                    8: 118,
                    9: 60,
                    10: 84,
                    11: 72,
                };
                const yol = doModel(yolHarita[tur] ?? DO_GEMI.elit) ?? doModel(npcModeli(boss ? 5 : 3)) ?? DO_GEMI.elit;
                const g = new THREE.Group();
                const model = doKlon(yol, boyHarita[tur] ?? ELIT_BOY);
                g.add(model);
                // Önden vuruşu kesen kalkan: Kalkanlı ±65°, Yansıtıcı ±85°
                if (tur === 3) this.kalkan.yay(g, Math.PI * 0.36, 52, 0x4de8ff);
                if (tur === 11) this.kalkan.yay(g, Math.PI * 0.47, 52, 0xfff0c4);
                b = { g, x, z, yon, boss, onAci: tur === 3 ? Math.PI * 0.36 : tur === 11 ? Math.PI * 0.47 : 0 };
                this.sahne.add(g);
                this.buyukler.set(id, b);
            }
            b.x += (x - b.x) * k;
            b.z += (z - b.z) * k;
            b.yon += fark(b.yon, yon) * k;
            b.g.position.set(b.x - this.ox, Y, b.z - this.oz);
            b.g.rotation.y = b.yon;
        }
        for (const [id, b] of this.buyukler) {
            if (gorulen.has(id)) continue;
            this.sahne.remove(b.g);
            this.buyukler.delete(id);
        }
    }

    private enkazlarCiz(d: DurumPaketi): void {
        const gorulen = this._seenStr;
        gorulen.clear();
        for (const [id, x, z, durum] of d.en) {
            const key = `${d.w.yer}:${id}`;
            gorulen.add(key);
            let e = this.enkazlar.get(key);
            if (!e) {
                const g = new THREE.Group();
                const model = doKlon(DO_GEMI.batik, 235);
                model.rotation.set(0.35, (x * 0.013) % 6.28, 0.2);
                g.add(model);
                e = { g, wx: x, wz: z };
                this.sahne.add(g);
                this.enkazlar.set(key, e);
            }
            e.wx = x; e.wz = z;
            e.g.position.set(x - this.ox, 0, z - this.oz);
            // Yuvanın uyanma sınırı: uyurken soluk, uyanınca kızıl, bitince yok
            if (durum !== 2) this.alan.ekle({ tur: ALAN.sinir, x, z, r: D.ENKAZ_UYANMA, renk: durum === 1 ? ALAN_RENK.tehlike : 0x8fa3bf, guc: durum === 1 ? 1 : 0.5 });
            e.g.rotation.y += 0.0008;
        }
        for (const [key, e] of this.enkazlar) {
            if (gorulen.has(key)) continue;
            this.sahne.remove(e.g);
            this.enkazlar.delete(key);
        }
    }

    private yerdekiler(dt: number, t: number): void {
        let i = 0;
        const sallan = (x: number, z: number, faz: number, olcek = 1) => {
            this.v.set(x - this.ox, 6 + Math.sin(t * 3 + faz) * 2, z - this.oz);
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

        for (const [id, p] of this.ist.dusenler) {
            let rec = this.parcalar.get(id);
            const ozel = (p.bayrak ?? 0) > 0, nadir = p.n >= 3 || ozel;
            if (!rec) {
                rec = doKlon(DO_GEMI.ganimet, nadir ? 28 : 24);
                this.sahne.add(rec);
                this.parcalar.set(id, rec);
                if (nadir) ses.ganimet(p.n, p.bayrak ?? 0);
            }
            rec.position.set(p.x - this.ox, 12, p.z - this.oz);
            rec.rotation.y = t * 1.5;
            this.isaretler.ganimet(p.x - this.ox, p.z - this.oz, ozel ? 340 : p.n >= 4 ? 300 : p.n === 3 ? 240 : 95, nadir ? 26 : 15,
                (nadir ? 1.5 : 0.8) + Math.sin(t * 3 + id) * 0.12, p.bayrak === 1 ? 0xff5a6e : p.bayrak === 2 ? 0xff3b78 : N_RENK[p.n]);
        }
        for (const [id, rec] of this.parcalar) {
            if (this.ist.dusenler.has(id)) continue;
            this.sahne.remove(rec);
            this.parcalar.delete(id);
        }

        for (const [id, m] of this.ist.mayinlar) {
            let rec = this.mayinlar.get(id);
            if (!rec) {
                const mesh = doKlon(DO_GEMI.mayin, 22);
                const matlar: THREE.MeshStandardMaterial[] = [];
                mesh.traverse(o => {
                    const mm = o as THREE.Mesh;
                    if (!mm.isMesh) return;
                    const src = Array.isArray(mm.material) ? mm.material[0] : mm.material;
                    if (src && (src as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
                        const c = (src as THREE.MeshStandardMaterial).clone();
                        c.emissive = new THREE.Color(0xff5a3a);
                        mm.material = c;
                        matlar.push(c);
                    }
                });
                this.sahne.add(mesh);
                rec = { m: mesh, matlar, wx: m.x, wz: m.z };
                this.mayinlar.set(id, rec);
            }
            rec.wx = m.x; rec.wz = m.z;
            rec.m.position.set(m.x - this.ox, 8, m.z - this.oz);
            const yas = (performance.now() - m.t) / 1000;
            const ei = yas < D.MAYIN_KURULMA ? 0.25 : 0.7 + 0.6 * Math.max(0, Math.sin(t * 6 + id));
            for (const mat of rec.matlar) mat.emissiveIntensity = ei;
            rec.m.rotation.y = t * 0.8 + id;
        }
        for (const [id, rec] of this.mayinlar) {
            if (this.ist.mayinlar.has(id)) continue;
            this.sahne.remove(rec.m);
            for (const mat of rec.matlar) mat.dispose();
            this.mayinlar.delete(id);
        }
    }

    private istasyonCiz(d: DurumPaketi): void {
        const yer = d.w.ist;
        if (!yer) {
            if (this.istasyon) this.istasyon.visible = false;
            return;
        }
        if (!this.istasyonKurulu) {
            this.istasyonKurulu = true;
            const g = doKlon(DO_GEMI.istasyon, 520);
            this.istasyon = g;
            this.sahne.add(g);
        }
        if (this.istasyon) {
            const dist = Math.hypot(yer.x - this.ox, yer.z - this.oz);
            this.istasyon.visible = dist < 40_000;
            if (this.istasyon.visible) this.istasyon.position.set(yer.x - this.ox, -20, yer.z - this.oz);
        }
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
            m.m.position.set(m.x - this.ox, 18, m.z - this.oz);
            m.m.rotation.y = Math.atan2(dx, dz);
        }
    }

    private isabet(m: Mermi, d: DurumPaketi): void {
        const yon = Math.atan2(m.tx - m.x, m.tz - m.z);
        if (m.kod === SILAH_KODU.roket) { this.patlama.dalga(m.tx, m.tz, 48, 0x6fe8ff); return; }
        if (this.kivilcim < 1) return;
        this.kivilcim--;
        if (typeof m.hedef === 'string') {
            const g = this.gemiler.get(m.hedef);
            const sat = d.g.find(x => x.id === m.hedef);
            if (g && sat && sat.kal > 0) { this.kalkan.darbe(g.g, yon + Math.PI, 44); return; }
        } else {
            const b = this.buyukler.get(m.hedef);
            if (b && Math.abs(fark(b.yon, yon + Math.PI)) < b.onAci) { this.kalkan.darbe(b.g, yon + Math.PI, 52); return; }
        }
        if (!this.doFx.govde(m.tx - this.ox, m.tz - this.oz, yon, m.kod === SILAH_KODU.boss ? 60 : 30)) {
            this.fx.createHitSpark({ x: m.tx - this.ox, y: 14, z: m.tz - this.oz });
        }
    }

    private kilitCiz(d: DurumPaketi, benId: string | null, dt: number, t: number): void {
        const ben = d.g.find(x => x.id === benId);
        const id = ben && !ben.olu ? ben.k : null;
        const h = id !== null ? this.konum(id, d, benId) : null;
        if (!h || id === null) { this.isaretler.kilitYok(); return; }
        const buyuk = d.e.find(x => x[0] === id);
        const kucuk = buyuk ? null : this.ist.suru.get(id as number);
        const r = buyuk ? (buyuk[1] === 2 ? D.BOSS.yaricap * 1.3 : D.ELIT.yaricap * 1.4) : (kucuk ? kucukYaricap(kucuk) : D.GEZGIN.yaricap) * 1.9;
        this.isaretler.kilit(id, h.x - this.ox, h.z - this.oz, r, !!ben!.s, dt, t);
    }

    /** Üç geçiş: arka plan + 1:1 gök (floating origin), derinlik temizlenir, oyun düzlemi. */
    ciz(r: THREE.WebGLRenderer, kamera: THREE.PerspectiveCamera): void {
        r.autoClear = false;
        r.clear();
        if (this.gokDunya) this.gok.ciz(r, kamera);
        r.clearDepth();
        r.render(this.sahne, kamera);
    }

    /** Hareket işareti (tıklanan dünya noktası → floating origin ofseti). */
    isaret(x: number, z: number): void {
        this.isaretler.hareket(x, z);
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
