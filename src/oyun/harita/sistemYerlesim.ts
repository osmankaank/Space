// Sistem haritasında yer hesabı: sistemin içindeki konum → haritadaki konum. Saf.

import type { ScPoi } from '../../../shared/oyun/supercruise';

export interface HaritaYeri { x: number; z: number }

/** Yarıçaplar logaritmik aralanır: iç gezegenler üst üste binmez, dış boşluk ekranı yemez. */
export const yaricapHarita = (br: number): number => 20 + Math.pow(br / 235_000, 0.72) * 100;

export function haritaYeri(x: number, z: number): HaritaYeri {
    const r = Math.hypot(x, z), R = r > 1 ? yaricapHarita(r) / r : 0;
    return { x: x * R, z: z * R };
}

/** Gök cisminin dibindeki şey onun içinde kaybolmasın: en yakın gövdenin kıyısında durur. `govde`: haritada duran gövde. */
export function kiyisinda(x: number, z: number, poi: readonly ScPoi[], govde: (kod: string) => (HaritaYeri & { r: number }) | undefined): HaritaYeri {
    let en = Infinity, yer = haritaYeri(x, z);
    for (const p of poi) {
        const uzak = Math.hypot(p.x - x, p.z - z), g = p.tur === 'kusak' || uzak > Math.max(p.localR, 4_800) || uzak >= en ? undefined : govde(p.kod);
        if (!g) continue;
        en = uzak;
        const a = Math.atan2(z - p.z, x - p.x);
        yer = { x: g.x + Math.cos(a) * (g.r + 2.2), z: g.z + Math.sin(a) * (g.r + 2.2) };
    }
    return yer;
}
