// Oynanan hikâye sahneleri: bir balonun dekor gemileri, sıralı olayları ve telsizi.
// Yerler balonun merkezine ve yönüne göre sabittir (rastgele yok). Sahne durumu balonla yaşar:
// balon silinip yeniden kurulursa sahne pilotun hikâye adımından sürer.

import { ALAN_KODU, objDusmanDogur, type Dunya } from './dunya';
import type { Tetik } from './hikaye';
import type { StarSystem } from './sistem';

export type DekorTur = 'kervan' | 'kargo' | 'parca';

export interface Dekor {
    id: number;
    tur: DekorTur;
    x: number;
    z: number;
    yon: number;
    /** 1: ışığı titriyor, 0: ölü. */
    isik: 0 | 1;
}

export interface SahneDurum {
    ad: string;
    asama: number;
    /** Aşamada geçen süre (sn). */
    t: number;
    dekor: Dekor[];
    /** Bir kez söylenen telsiz kodları. */
    soylenen: string[];
}

const hipot = Math.hypot;

/** Açılışta enkaz bu kadar önde; düşmanlar onun arkasından çıkar. */
const ENKAZ_UZAK = 900, PUSU_UZAK = 260;

/** Uyanış yeri: en dış gezegenin açısında, sistemin ucunda; burun hana dönük.
 *  Aynı anda açılışta olanların balonları birbirine değmez (aralık > SC.SLEEP_R). */
export function acilisNoktasi(sys: StarSystem, sira: number): { x: number; z: number; yon: number } {
    const dis = sys.planets[sys.planets.length - 1].pos, han = sys.hanPos ?? dis;
    const r = 284_000 - 13_000 * (sira % 3), a = Math.atan2(dis.z, dis.x) + 0.05 * Math.floor(sira / 3);
    const x = Math.round(Math.cos(a) * r), z = Math.round(Math.sin(a) * r);
    return { x, z, yon: Math.atan2(han.x - x, han.z - z) };
}

/** Balonun merkezinden `yon` doğrultusunda `ileri`, sağa `yan` br. */
const yer = (w: Dunya, yon: number, ileri: number, yan = 0) => ({
    x: Math.round(w.merkezX + Math.sin(yon) * ileri + Math.cos(yon) * yan),
    z: Math.round(w.merkezZ + Math.cos(yon) * ileri - Math.sin(yon) * yan),
});

export function sahneKur(ad: string, w: Dunya, yon: number): SahneDurum | null {
    if (ad !== 'acilis') return null;
    const dekor: Dekor[] = ([
        ['kervan', ENKAZ_UZAK, 0, 2.3], ['kargo', 770, 150, 0.6], ['kargo', 1020, -190, 4.1],
        ['parca', 850, -120, 1.2], ['parca', 965, 130, 3.3], ['parca', 1060, 40, 5.2],
    ] as const).map(([tur, ileri, yan, don], i) => ({ id: i + 1, tur, ...yer(w, yon, ileri, yan), yon: yon + don, isik: i ? 0 : 1 }));
    return { ad, asama: 0, t: 0, dekor, soylenen: [] };
}

/** Sahneyi ilerletir; pilotun bulunduğu adım (`adimKod`) bittiyse tetiğini döner. */
export function sahneAdim(s: SahneDurum, w: Dunya, adimKod: string, dt: number): Tetik | null {
    const g = Object.values(w.gemiler).find(q => !q.olu);
    if (!g) return null;
    const enkaz = s.dekor[0];
    s.t += dt;
    if (adimKod === 'uyanis') return hipot(g.x - w.merkezX, g.z - w.merkezZ) >= 400 ? 'uzaklas' : null;
    if (adimKod === 'enkaz') return hipot(g.x - enkaz.x, g.z - enkaz.z) < 260 ? 'yaklas' : null;
    if (adimKod !== 'temas') return null;

    const yon = Math.atan2(enkaz.x - w.merkezX, enkaz.z - w.merkezZ);
    const pusu = (tur: 'suru' | 'topcu', yan: number) => {
        const p = yer(w, yon, ENKAZ_UZAK + PUSU_UZAK, yan);
        objDusmanDogur(w, tur, p.x, p.z, g.id);
    };
    const temiz = w.dusmanlar.every(d => d.olu);
    if (s.asama === 0) {
        enkaz.isik = 0;
        pusu('suru', 0);
        s.asama = 1;
    } else if (s.asama === 1) {
        if (!temiz) s.t = 0;
        else if (s.t > 1.2) {
            pusu('topcu', 140);
            pusu('suru', -140);
            s.asama = 2;
        }
    } else if (temiz) return 'temizle';

    const vuruldu = w.olaylar.some(o => o[0] === 'b' && o[4] === ALAN_KODU.boss && hipot(g.x - o[1], g.z - o[2]) <= o[3]);
    if (vuruldu && !s.soylenen.includes('temas_vuruldu')) {
        s.soylenen.push('temas_vuruldu');
        w.olaylar.push(['t', 'temas_vuruldu']);
    }
    return null;
}
