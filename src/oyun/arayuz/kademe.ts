// Aşamalı ekran: açılış boş ekranla başlar, pencereler ihtiyaç doğdukça gelir. Uzaydaki yer yazıları da burada seçilir.

import type { ScPoi } from '../../../shared/oyun/supercruise';

const KADEME = new Map<string, ReadonlySet<string>>(Object.entries({
    uyanis: [],
    enkaz: [],
    bagla: ['durum', 'gemi'],
    temas: ['durum', 'gemi', 'eylem', 'hedef'],
    isik: ['durum', 'gemi', 'eylem', 'hedef', 'gorev', 'mini', 'harita'],
}).map(([kod, liste]) => [kod, new Set(liste)]));

/** Adımda görünen pencereler; null: kısıt yok (açılış bitti). */
export const gorunurPencereler = (adimKod: string): ReadonlySet<string> | null => KADEME.get(adimKod) ?? null;

/** Bundan uzaktaki yerin adı yazılmaz (hedef dışında). */
const YAZI_UZAK = 12_000;

/** Adı yazılacak yerler: hedef ve en yakın 2 (hızlı uçuşta 3); savaşta yalnız hedef. `damar`: kristali kalan kuşaklar. */
export function etiketSec(poi: readonly ScPoi[], d: { x: number; z: number; hedef: string | null; ftl: boolean; savasta: boolean; damar: ReadonlySet<string> }): string[] {
    const uzak = (p: ScPoi) => Math.hypot(p.x - d.x, p.z - d.z);
    const hedef = poi.filter(p => p.kod === d.hedef);
    const yakin = d.savasta ? [] : poi
        .filter(p => (p.tur !== 'kusak' || d.damar.has(p.kod)) && p.kod !== d.hedef && uzak(p) <= YAZI_UZAK)
        .sort((a, b) => uzak(a) - uzak(b))
        .slice(0, d.ftl ? 3 : 2);
    return [...hedef, ...yakin].map(p => p.kod);
}
