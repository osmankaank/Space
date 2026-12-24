// Oyuncunun gemisi: beş parça (modeller.ts gemi_*). Çekirdek hep var; gövde hanedandan alınınca, kanat, bıçak ve top ilk karesi
// açılınca eklenir. Turuncu boya hanedanın rengidir. Sırttaki yuvada takılı Halka'nın ışığı durur: durgunken sönük, Öz akarken
// (hızlı uçuş, sıçrama şarjı) parlar; Öz azaldıkça söner.

import * as THREE from 'three';
import type { HalkaTur } from '../../shared/oyun/halka';
import { ADA_BIT, gemiTanim } from '../../shared/oyun/parca';
import { HANEDANLAR, type HanedanId } from '../../shared/oyun/hanedan';
import { MotorAlevi, type Soket } from './gemiTepki';
import { vurusEkle } from './mermiCizim';
import { MODEL, modelKur, type ModelAd } from './modeller';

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
    adalar: number;
    halkaTur: HalkaTur;
}

export type GemiParca = 'cekirdek' | 'govde' | 'kanat_sag' | 'kanat_sol' | 'bicak' | 'top';
/** Gemide görünen parçalar. */
export const gemiParcalari = (gemiId: number, adalar: number): GemiParca[] => {
    const l: GemiParca[] = ['cekirdek'];
    if (gemiTanim(gemiId).hanedan) l.push('govde');
    if (adalar & ADA_BIT.sagKanat) l.push('kanat_sag');
    if (adalar & ADA_BIT.solKanat) l.push('kanat_sol');
    if (adalar & ADA_BIT.bicak) l.push('bicak');
    if (adalar & ADA_BIT.top) l.push('top');
    return l;
};
/** Alevin rengi hanedanınki, çekirdekte beyaz. */
const alevRengi = (h: HanedanId | null) => (h ? HANEDANLAR[h].renk : 0xdfe9ff);

const HALKA_RENK: Record<HalkaTur, number> = { kervan: 0xffb03a, sessiz: 0x38e8a8, derin: 0x4fb4ff, asiri: 0xff5e18 };

/** Gövdenin sırtındaki yuva (boy 1): Halka'nın ışığı burada yanar. */
const YUVA = new THREE.Vector3(0, 0.0735, -0.180), YUVA_R = 0.030;

/** Geminin yarıçapı (br), hangi yöne dönerse dönsün: adı ve can çubuğu bunun altında durur. */
export const gemiYaricap = (gemiId: number, adalar: number): number => (adalar & (ADA_BIT.bicak | ADA_BIT.top) ? 80 : gemiTanim(gemiId).hanedan ? 66 : 28);

export function buildGemi3D(gemiId: number, halkaTur: HalkaTur, adalar = 0): Gemi3DKaydi {
    const g = new THREE.Group(), model = new THREE.Group(), govde = new THREE.Group(), h = gemiTanim(gemiId).hanedan, boy = MODEL.gemi_govde.boy;
    const soket: Soket = { motor: [], namlu: [] }, renkAlev = alevRengi(h);
    for (const ad of gemiParcalari(gemiId, adalar)) {
        const { g: p, soket: s } = modelKur(`gemi_${ad.replace(/_s..$/, '')}` as ModelAd, boy);
        if (ad === 'kanat_sol') { p.scale.x = -1; for (const v of s.namlu) v.x *= -1; }
        if (ad === 'cekirdek' || ad === 'govde') soket.motor = s.motor;   // gövde takılıysa onunkiler: çekirdeğin motoru içeride kalır
        soket.namlu.push(...s.namlu);
        govde.add(p);
    }
    const vurus = vurusEkle(govde, h && h !== 'demirkor' ? new THREE.Color(HANEDANLAR[h].renk) : undefined);
    let serit: THREE.MeshStandardMaterial | null = null;
    if (h) {
        serit = new THREE.MeshStandardMaterial({ color: 0x050505, emissive: HALKA_RENK[halkaTur] ?? HALKA_RENK.kervan });
        const halka = new THREE.Mesh(new THREE.TorusGeometry(YUVA_R * boy, 0.003 * boy, 6, 28), serit);
        halka.rotation.x = Math.PI / 2;
        halka.position.copy(YUVA).multiplyScalar(boy);
        govde.add(halka);
    }
    const alev = new MotorAlevi(soket.motor, h ? 4.6 : 6, renkAlev);
    model.add(govde, alev.mesh);
    g.add(model);
    return { g, model, serit, halkaAktif: 0, alev, alevRenk: renkAlev, soket, vurus, gemiId, adalar, halkaTur };
}

/** Şeridin parlaklığı: Öz akışı yalnız hızlı uçuş, sıçrama şarjı ve Öz Yakımı'nda. */
export function gemi3DGuncelle(rec: Gemi3DKaydi, dt: number, t: number, ozOran: number, ftlOran: number, sarjAktif: boolean, vAktif: boolean): void {
    const hedef = sarjAktif ? 1 : Math.min(1, Math.max(0, ftlOran * 1.6));
    rec.halkaAktif += (hedef - rec.halkaAktif) * Math.min(1, dt * 3);
    if (!rec.serit) return;
    const oz = THREE.MathUtils.clamp(ozOran, 0, 1);
    rec.serit.emissiveIntensity = (0.35 + 0.65 * oz) * (0.55 + rec.halkaAktif * (6 + Math.sin(t * 9) * 0.8));
}
