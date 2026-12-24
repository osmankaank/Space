// Oyuncu gemileri: beş parçalı model gelene kadar eski gövdeler (modeller.ts); halka gövdeyle birdir, dönmez.
// Halkanın ışık şeridi takılı Halka türünün renginde: durgunken sönük, Öz akarken (hızlı uçuş, sıçrama
// şarjı, Öz Yakımı) parlar; Öz azaldıkça söner.

import * as THREE from 'three';
import type { HalkaTur } from '../../shared/oyun/halka';
import { gemiTanim } from '../../shared/oyun/parca';
import { HANEDANLAR, type HanedanId } from '../../shared/oyun/hanedan';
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
}

/**
 * Beş parçalı model gelene kadar (PLAN B6) eski gövdeler: boy (br) ve en, yükseklik, boy oranı.
 * Çekirdek küçük, gövde takılınca gemi büyür.
 */
const GOVDE: Record<number, { model: 'demirkor' | 'ayaz'; boy: number; oran: [number, number, number] }> = {
    1: { model: 'ayaz', boy: 54, oran: [0.72, 0.9, 1] },
    4: { model: 'demirkor', boy: 84, oran: [1.25, 1.1, 1] },
    2: { model: 'ayaz', boy: 76, oran: [1, 1, 1] },
    5: { model: 'demirkor', boy: 80, oran: [0.96, 1, 1] },
};
/** Alevin rengi hanedanınki, çekirdekte beyaz. */
const alevRengi = (h: HanedanId | null) => (h ? HANEDANLAR[h].renk : 0xdfe9ff);

const HALKA_RENK: Record<HalkaTur, number> = { kervan: 0xffb03a, sessiz: 0x38e8a8, derin: 0x4fb4ff, asiri: 0xff5e18 };

export function buildGemi3D(gemiId: number, halkaTur: HalkaTur): Gemi3DKaydi {
    const g = new THREE.Group(), model = new THREE.Group();
    const { model: ad, boy, oran } = GOVDE[gemiId] ?? GOVDE[1], renkAlev = alevRengi(gemiTanim(gemiId).hanedan);
    const { g: govde, soket } = modelKur(ad, boy);
    govde.scale.set(...oran);
    for (const p of [...soket.motor, ...soket.namlu]) p.multiply(govde.scale);
    const vurus = vurusEkle(govde);
    let serit: THREE.MeshStandardMaterial | null = null;
    govde.traverse(o => {
        const k = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
        if (k?.name === 'isik') serit = k;
    });
    if (serit) {
        (serit as THREE.MeshStandardMaterial).emissive.setHex(HALKA_RENK[halkaTur] ?? HALKA_RENK.kervan);
    }
    const alev = new MotorAlevi(soket.motor, (ad === 'ayaz' ? 2.4 : 3.6) * boy / 72, renkAlev);
    model.add(govde, alev.mesh);
    g.add(model);
    return { g, model, serit, halkaAktif: 0, alev, alevRenk: renkAlev, soket, vurus, gemiId, halkaTur };
}

/** Şeridin parlaklığı: Öz akışı yalnız hızlı uçuş, sıçrama şarjı ve Öz Yakımı'nda. */
export function gemi3DGuncelle(rec: Gemi3DKaydi, dt: number, t: number, ozOran: number, ftlOran: number, sarjAktif: boolean, vAktif: boolean): void {
    const hedef = sarjAktif ? 1 : Math.min(1, Math.max(0, ftlOran * 1.6));
    rec.halkaAktif += (hedef - rec.halkaAktif) * Math.min(1, dt * 3);
    if (!rec.serit) return;
    const oz = THREE.MathUtils.clamp(ozOran, 0, 1);
    rec.serit.emissiveIntensity = (0.35 + 0.65 * oz) * (0.55 + rec.halkaAktif * (6 + Math.sin(t * 9) * 0.8));
}
