// Oyuncu gemileri: modeli üreticisinden gelir (uretici.ts, modeller.ts); halka gövdeyle birdir, dönmez.
// Halkanın ışık şeridi takılı Halka türünün renginde: durgunken sönük, Öz akarken (hızlı uçuş, sıçrama
// şarjı, Öz Yakımı) parlar; Öz azaldıkça söner.

import * as THREE from 'three';
import type { HalkaTur } from '../../shared/oyun/halka';
import { gemiTanim } from '../../shared/oyun/parca';
import type { UreticiId } from '../../shared/oyun/uretici';
import { MotorAlevi, type Soket } from './gemiTepki';
import { vurusEkle } from './mermiCizim';
import { modelKur } from './modeller';

export interface Gemi3DKaydi {
    g: THREE.Group;
    model: THREE.Group;
    /** Halkanın ışık şeridi; model yoksa null. */
    serit: THREE.MeshStandardMaterial | null;
    halkaAktif: number;
    alev: MotorAlevi;
    /** Motor izi ve alev rengi: üreticinin imzası. */
    alevRenk: number;
    soket: Soket;
    /** Vuruş parlaması, 0..1. */
    vurus: { value: number };
    gemiId: number;
    halkaTur: HalkaTur;
    halka2Tur: HalkaTur | null;
}

/** Boy (br) ve gövdenin eni, yüksekliği, boyu: aynı üreticinin gemileri oranından ayrılır. */
const GOVDE: Record<number, { boy: number; oran: [number, number, number] }> = {
    1: { boy: 72, oran: [1, 1, 1] },            // Saka
    2: { boy: 68, oran: [0.88, 0.92, 1] },      // Gölge: ince
    3: { boy: 76, oran: [1.12, 1, 1] },         // Atmaca: geniş kanat
    4: { boy: 88, oran: [1.36, 1.22, 1] },      // Burç: kalın kale
    5: { boy: 108, oran: [0.98, 1.06, 1] },     // Turna: uzun anagemi
};

const ALEV: Record<UreticiId, { renk: number; en: number }> = {
    demirkor: { renk: 0xff8a3a, en: 3.6 },
    ayaz: { renk: 0x8fd6ff, en: 2.4 },
};

const HALKA_RENK: Record<HalkaTur, number> = { kervan: 0xffb03a, sessiz: 0x38e8a8, derin: 0x4fb4ff, asiri: 0xff5e18 };

export function buildGemi3D(gemiId: number, halkaTur: HalkaTur, halka2Tur: HalkaTur | null): Gemi3DKaydi {
    const g = new THREE.Group(), model = new THREE.Group();
    const { uretici } = gemiTanim(gemiId), { boy, oran } = GOVDE[gemiId] ?? GOVDE[1], alevAyar = ALEV[uretici];
    const { g: govde, soket } = modelKur(uretici, boy);
    govde.scale.set(...oran);
    for (const p of [...soket.motor, ...soket.namlu]) p.multiply(govde.scale);
    const vurus = vurusEkle(govde);
    let serit: THREE.MeshStandardMaterial | null = null;
    govde.traverse(o => {
        const k = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
        if (k?.name === 'isik') serit = k;
    });
    if (serit) {
        const renk = (serit as THREE.MeshStandardMaterial).emissive.setHex(HALKA_RENK[halkaTur] ?? HALKA_RENK.kervan);
        if (halka2Tur) renk.lerp(new THREE.Color(HALKA_RENK[halka2Tur]), 0.5);   // iki Halka taşıyan gemi: iki rengin karışımı
    }
    const alev = new MotorAlevi(soket.motor, alevAyar.en * boy / 72, alevAyar.renk);
    model.add(govde, alev.mesh);
    g.add(model);
    return { g, model, serit, halkaAktif: 0, alev, alevRenk: alevAyar.renk, soket, vurus, gemiId, halkaTur, halka2Tur };
}

/** Şeridin parlaklığı: Öz akışı yalnız hızlı uçuş, sıçrama şarjı ve Öz Yakımı'nda. */
export function gemi3DGuncelle(rec: Gemi3DKaydi, dt: number, t: number, ozOran: number, ftlOran: number, sarjAktif: boolean, vAktif: boolean): void {
    const hedef = sarjAktif ? 1 : Math.min(1, Math.max(0, ftlOran * 1.6, rec.gemiId === 3 && vAktif ? 0.85 : 0));
    rec.halkaAktif += (hedef - rec.halkaAktif) * Math.min(1, dt * 3);
    if (!rec.serit) return;
    const oz = THREE.MathUtils.clamp(ozOran, 0, 1);
    rec.serit.emissiveIntensity = (0.35 + 0.65 * oz) * (0.55 + rec.halkaAktif * (6 + Math.sin(t * 9) * 0.8));
}
