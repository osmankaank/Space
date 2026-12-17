// Eklerin işareti: her ek gövdenin çevresinde tek bir şeyle tanınır. Hepsi var olan kıvılcım havuzu ve kalkan örgüsüyle;
// zemine halka çizilmez. Savaşın içinde karta bakmadan hangisi olduğu seçilsin.

import * as THREE from 'three';
import { EKLER, type EkId } from '../../shared/oyun/ekler';
import type { Kivilcim, KivilcimHavuzu } from '../vfx/KivilcimHavuzu';
import { parlamaAz } from '../vfx/sarsinti';
import type { BuyukGovde } from './dusmanCizim';
import type { KalkanVfx } from './kalkanVfx';

export interface EkliDusman {
    id: number;
    ek: readonly EkId[];
    /** Çizilen konum, yön ve hız (br/sn). */
    x: number; z: number; yon: number; vx: number; vz: number;
    /** Gövdenin yarıçapı (br). */
    r: number;
    /** Canının oranı; kabuğunun oranı. */
    can: number; kabuk: number;
    govde: BuyukGovde;
}

const rast = (a: number, b: number) => a + Math.random() * (b - a);
const renk = new THREE.Color(), renk2 = new THREE.Color();

export class EkVfx {
    constructor(private havuz: KivilcimHavuzu, private kalkan: KalkanVfx) {}

    /** `dostlar`: Önder'in coşturdukları. */
    guncelle(d: EkliDusman, y: number, dt: number, t: number, dostlar: readonly { x: number; z: number }[]): void {
        const { x, z, r, ek } = d, adet = (sn: number) => Math.floor(sn * dt + Math.random());
        const at = (n: number, uret: (i: number) => Partial<Kivilcim> & Pick<Kivilcim, 'renk'>) => this.havuz.sac(n, i => ({ x, y, z, vx: 0, vy: 0, vz: 0, omur: 0.6, boy: 1.6, uzama: 0, surtunme: 0, guc: 1.7, tur: 2, ...uret(i) }));
        const sx = Math.sin(d.yon), sz = Math.cos(d.yon);
        for (const e of ek) {
            const c = EKLER[e].renk;
            if (e === 'korlu') at(adet(26), () => { const a = rast(0, 6.28); return { x: x + Math.sin(a) * r * 0.8, z: z + Math.cos(a) * r * 0.8, vy: rast(30, 80), vx: rast(-14, 14), vz: rast(-14, 14), omur: rast(0.5, 1), boy: rast(1.2, 2.6), renk: Math.random() < 0.3 ? 0xffd060 : c, guc: 2.2 }; });
            else if (e === 'donduran') at(adet(20), () => { const a = rast(0, 6.28), q = r * rast(0.9, 1.6); return { x: x + Math.sin(a) * q, z: z + Math.cos(a) * q, y: y + rast(4, 22), vx: Math.cos(a) * 26, vz: -Math.sin(a) * 26, vy: -9, omur: rast(0.7, 1.2), boy: rast(1.6, 3), renk: Math.random() < 0.4 ? 0xffffff : c, guc: 1.4 }; });
            else if (e === 'onaran') at(adet(16), () => { const a = rast(0, 6.28), q = r * rast(0.3, 1.1); return { x: x + Math.sin(a) * q, z: z + Math.cos(a) * q, vy: rast(55, 95), omur: rast(0.6, 1), boy: rast(1.8, 2.8), uzama: 0.05, renk: c, tur: 0 }; });
            else if (e === 'ceken') at(adet(44), () => { const a = rast(0, 6.28), q = rast(150, 260), v = q / 0.75; return { x: x + Math.sin(a) * q, z: z + Math.cos(a) * q, vx: -Math.sin(a) * v + Math.cos(a) * 60, vz: -Math.cos(a) * v - Math.sin(a) * 60, omur: 0.75, boy: rast(0.9, 1.6), uzama: 0.045, renk: c, guc: 1.5, tur: 0 }; });
            else if (e === 'atilgan') at(adet(Math.hypot(d.vx, d.vz) > 25 ? 40 : 12), () => { const yan = rast(-0.8, 0.8) * r; return { x: x - sx * r * 0.6 + sz * yan, z: z - sz * r * 0.6 - sx * yan, vx: -sx * 190, vz: -sz * 190, omur: 0.4, boy: rast(1, 1.7), uzama: 0.14, renk: c, guc: 2, tur: 0 }; });
            else if (e === 'catalli') at(3 * adet(22), i => { const a = d.yon + (i % 3 - 1) * 0.5; return { x: x + Math.sin(a) * r * 1.15, z: z + Math.cos(a) * r * 1.15, y: y + 4, omur: 0.12, boy: 5.5, renk: c, guc: 2.4 }; });
            else if (e === 'bolunen') at(2 * adet(26), i => { const a = t * 3.2 + i % 2 * Math.PI; return { x: x + Math.sin(a) * r * 0.75, z: z + Math.cos(a) * r * 0.75, y: y + 12, omur: 0.14, boy: 8, renk: c, guc: 2 }; });
            else if (e === 'patlayan') at(adet(10), () => { const a = rast(0, 6.28), v = rast(30, 70); return { vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: rast(0, 30), omur: 0.5, boy: rast(1.6, 2.6), surtunme: 1.5, renk: c, guc: 2 }; });
            else if (e === 'onder') {
                at(adet(24), () => ({ y: y + 18, omur: 0.14, boy: 9, renk: c, guc: 1.8 }));
                for (const q of dostlar) at(adet(30), () => ({ y: y + 6, vx: (q.x - x) / 0.45, vz: (q.z - z) / 0.45, omur: 0.45, boy: 2.6, uzama: 0.06, renk: c, guc: 2.4, tur: 0 }));
            }
        }
        this.kalkan.orgu(d.govde.g, r * 1.35, d.kabuk);

        // Çatlak ışığı ekin renginde; iki ekte dönüşümlü, Patlayan'da hızlanan nabız
        renk.setHex(EKLER[ek[0]].renk);
        if (ek[1]) renk.lerp(renk2.setHex(EKLER[ek[1]].renk), 0.5 + 0.5 * Math.sin(t * 1.6 + d.id));
        const nabiz = ek.includes('patlayan') ? Math.sin(t * (7 + 10 * (1 - d.can))) ** 2 * (parlamaAz() ? 0.7 : 1.4) : 0;
        for (const m of d.govde.malzeme) { m.emissive.copy(renk).multiplyScalar(2.2); m.emissiveIntensity = Math.max(m.emissiveIntensity, d.govde.isik * 0.6) * (1 + nabiz); }
    }

    /** Sersem düşmanın başında dönen üç ışık. */
    sersem(x: number, z: number, y: number, r: number, dt: number, t: number): void {
        this.havuz.sac(3 * Math.floor(24 * dt + Math.random()), (i): Kivilcim => {
            const a = t * 5 + i % 3 * 2.094;
            return { x: x + Math.sin(a) * r * 0.7, y: y + 22, z: z + Math.cos(a) * r * 0.7, vx: 0, vy: 0, vz: 0, omur: 0.13, boy: 4, uzama: 0, surtunme: 0, renk: 0xfff0b0, guc: 1.8, tur: 2 };
        });
    }
}
