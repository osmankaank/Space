// Düşmanların gövdeleri: Çöküş ailesi, rol başına ayrı siluet (modeller.ts). Kadim Bekçi başka bir uygarlıktan.
// Çatlaklardaki ışık ruh hâlini söyler: uyuyan sönük, öfkeli parlak, canı azalan düzensiz titrer.

import { buildGemi3D } from './gemiler3d';
import * as THREE from 'three';
import { DUSMAN_BAYRAK } from '../../shared/oyun/ag';
import { D } from '../../shared/oyun/denge';
import { parlamaAz } from '../vfx/sarsinti';
import { titrek } from './dekorCizim';
import type { Istemci } from './istemci';
import { VurusParlamasi, vurusEkle } from './mermiCizim';
import { MODEL, modelKur, type ModelAd } from './modeller';

interface BuyukTanim {
    model: ModelAd;
    /** Uzunluk (br). */
    boy: number;
    /** Önden vuruşu kesen yay (rad). */
    onAci?: number;
    /** Aynı gövdeyi kullanan iki rolü ayırır: çatlak ışığının ve gövdenin çarpanı. */
    ton?: [number, number, number];
    ayna?: boolean;
}

/** ag.ts BUYUK_TUR_KOD → gövde. */
export const BUYUK: Record<number, BuyukTanim> = {
    1: { model: 'cokus', boy: 122 },                                    // Elit
    2: { model: 'dev', boy: 300 },                                      // Boss
    3: { model: 'kalkanli', boy: 82, onAci: Math.PI * 0.36 },
    4: { model: 'topcu', boy: 100 },
    5: { model: 'yuva', boy: 104 },
    6: { model: 'kapan', boy: 70 },                                     // Mayıncı
    7: { model: 'baglayici', boy: 92 },
    8: { model: 'bekci', boy: 150 },
    9: { model: 'kapan', boy: 64, ton: [3.2, 1.2, 0.18] },              // Kapan: kızıl
    10: { model: 'yuva', boy: 92, ton: [1.2, 0.6, 9] },                 // Taşıyıcı: mavi keseler
    11: { model: 'kalkanli', boy: 84, onAci: D.AYNA_ACI, ayna: true },   // Yansıtıcı: ayna gibi
    12: { model: 'kristal', boy: 130 },                                 // maden damarı
    13: { model: 'gezgin', boy: 50 },                                   // ekli Gezgin
    14: { model: 'cokus', boy: 60 },                                    // ekli Avcı
};

export interface BuyukGovde { g: THREE.Group; malzeme: THREE.MeshStandardMaterial[]; isik: number; vurus: { value: number }; tanim: BuyukTanim }

/** `n`: lider rengi; mavi ×1,1, mor ×1,25 boyunda. */
export function buyukKur(tur: number, n = 0): BuyukGovde {
    const temel = BUYUK[tur] ?? BUYUK[1], tanim = { ...temel, boy: temel.boy * [1, 1.1, 1.25][n] }, { g } = modelKur(tanim.model, tanim.boy), vurus = vurusEkle(g), malzeme: THREE.MeshStandardMaterial[] = [];
    g.traverse(o => {
        const k = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
        if (!k) return;
        if (tanim.ton) k.emissive.setRGB(...tanim.ton);
        if (tanim.ayna) { k.metalness = 1; k.roughness = 0.3; k.color.setRGB(3.2, 2.9, 2.4); k.emissive.setRGB(1.6, 1.3, 0.8); }
        malzeme.push(k);
    });
    return { g, malzeme, isik: MODEL[tanim.model].isik, vurus, tanim };
}

/** Çatlak ışığı: sakin 0,45 · öfkeli 1,25; canın yarısından sonra giderek daha çok söner yanar. */
export function catlakGucu(ofkeli: boolean, can: number, t: number, id: number, sakin: boolean): number {
    const guc = ofkeli ? 1.25 : 0.45, yara = Math.max(0, 1 - can * 2);
    return guc * (1 - yara * 0.8 * (1 - titrek(t * 1.6, id * 2.1, sakin)));
}

export function buyukIsik(b: BuyukGovde, bayrak: number, can: number, t: number, id: number): void {
    const guc = b.isik * catlakGucu((bayrak & DUSMAN_BAYRAK.ofkeli) !== 0, can, t, id, parlamaAz());
    for (const m of b.malzeme) m.emissiveIntensity = guc;
}

/** Parlayan kristalin ışığı, 0..1: süre azaldıkça söner, son 1,5 sn'de (saniyede üçten az) çakar. */
export function parlama(kalan: number, sure: number, sakin: boolean): number {
    if (kalan <= 0) return 0;
    const g = 0.35 + 0.65 * Math.min(1, kalan / sure);
    return kalan < 1.5 && !sakin ? g + 0.45 * Math.sin((1.5 - kalan) * 18) ** 2 : g;
}

const BEYAZ = new THREE.Color(0xffffff);
/** Damarın ışığı madenin renginde: sönükte kısık, parlayanda güçlü. Kayanın kendisi (`govde`) boyanmaz, yalnız oyuğun yansıması. */
export function kristalIsik(b: BuyukGovde, renk: THREE.Color, parlak: number): void {
    for (const m of b.malzeme) {
        const kristal = m.name === 'isik';
        if (kristal) m.color.copy(renk).lerp(BEYAZ, 0.12);
        m.emissive.copy(renk);
        m.emissiveIntensity = (parlak ? parlak * 2.4 : 0.5) * (kristal ? 1 : 0.8);
    }
}

// ---------------------------------------------------------------- sürü

/** Sürü gemilerin altında uçar: kalabalık gemini örtmesin. */
export const Y_SURU = 8;
const SURU_KAP = D.DUSMAN_TAVAN + 40;

/** Küçük düşmanlar: Gezgin ve Avcı ayrı gövde, birer InstancedMesh. */
export class SuruCizim {
    private turler: { im: THREE.InstancedMesh; adet: number }[] = [];
    private m = new THREE.Matrix4();
    private q = new THREE.Quaternion();
    private p = new THREE.Vector3();
    private bir = new THREE.Vector3(1, 1, 1);
    private eksen = new THREE.Vector3(0, 1, 0);
    private beyaz = new THREE.Color(1, 1, 1);
    private mavi = new THREE.Color(0.55, 0.85, 1.6);
    private sicak = new THREE.Color(9, 7, 4.6);
    private renk = new THREE.Color();

    constructor(sahne: THREE.Scene) {
        for (const [ad, boy] of [['gezgin', 44], ['cokus_uzak', 52]] as const) {
            const { g } = modelKur(ad, boy);
            g.updateMatrixWorld(true);
            let im: THREE.InstancedMesh | null = null;
            g.traverse(o => {
                const mesh = o as THREE.Mesh;
                if (mesh.isMesh && !im) im = new THREE.InstancedMesh(mesh.geometry.clone().applyMatrix4(mesh.matrixWorld), mesh.material, SURU_KAP);
            });
            im ??= new THREE.InstancedMesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial(), 1);   // dosya yok: görünmez, oyun sürer
            const n = im as THREE.InstancedMesh;
            n.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
            n.setColorAt(0, this.beyaz);
            n.receiveShadow = true;   // gölgesi düşecek yer yok, üçgeni ikiye katlardı
            n.count = 0;
            n.frustumCulled = false;
            sahne.add(n);
            this.turler.push({ im: n, adet: 0 });
        }
    }

    guncelle(ist: Istemci, ox: number, oz: number, vurus: VurusParlamasi): void {
        const simdi = performance.now();
        for (const t of this.turler) t.adet = 0;
        for (const s of ist.suru.values()) {
            const t = this.turler[s.bayrak & DUSMAN_BAYRAK.avci ? 1 : 0];
            if (t.adet >= SURU_KAP) continue;
            this.p.set(s.x - ox, Y_SURU, s.z - oz);
            this.q.setFromAxisAngle(this.eksen, s.yon);
            t.im.setMatrixAt(t.adet, this.m.compose(this.p, this.q, this.bir));
            t.im.setColorAt(t.adet, this.renk.copy(s.yavas ? this.mavi : this.beyaz).lerp(this.sicak, vurus.deger(s.id, simdi)));
            t.adet++;
        }
        for (const { im, adet } of this.turler) {
            im.count = adet;
            im.instanceMatrix.needsUpdate = true;
            if (im.instanceColor) im.instanceColor.needsUpdate = true;
        }
    }

    temizle(): void {
        for (const { im } of this.turler) im.count = 0;
    }
}

/** Gemiyle dövüşen muhafızların gövdesi (gemi kimliği); yaratıklarda 0. Labarna canı azaldıkça üç hanedanın gövdesinden geçer. */
export const muhafizGovdesi = (ad: string | null, oran: number): number =>
    (ad === 'Adapa' ? 5 : ad === 'Labarna' ? (oran > 0.66 ? 4 : oran > 0.33 ? 2 : 5) : 0);

const HASIM = new THREE.Color(0x7a1420);
/** Hasım gemi: bütün bölümleri takılı, kan kırmızısı boyalı, pilot gemisinden iki kat büyük. */
export function gemiGovdesi(gemiId: number): BuyukGovde {
    const k = buildGemi3D(gemiId, 'kervan', 0xff, HASIM), malzeme: THREE.MeshStandardMaterial[] = [], g = new THREE.Group();
    k.g.scale.setScalar(2);
    g.add(k.g);
    g.traverse(o => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
        if (!m?.color) return;
        if (m.name === 'isik') { m.emissive.setHex(0xff3a2a); malzeme.push(m); } else m.color.setRGB(0.42, 0.16, 0.15);   // koyu kızıl: pilotların gemisinden bir bakışta ayrılır
    });
    return { g, malzeme, isik: 3, vurus: k.vurus, tanim: { ...BUYUK[2], boy: 260 } };
}
