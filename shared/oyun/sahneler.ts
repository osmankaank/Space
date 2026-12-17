// Oynanan hikâye sahneleri: bir balonun dekor gemileri, sıralı olayları ve telsizi.
// Yerler balonun merkezine ve yönüne göre sabittir (rastgele yok). Sahne durumu balonla yaşar:
// balon silinip yeniden kurulursa sahne pilotun hikâye adımından sürer.

import { D } from './denge';
import { ALAN_KODU, bossuCagir, objDusmanDogur, type Dunya } from './dunya';
import { TELSIZ, type Tetik } from './hikaye';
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
/** Topçu silah menzilinin dışından gelir: ilk tehlike alanını atmadan vurulamasın. */
const TOPCU_UZAK = 560;
/** Ölü geminin kaydı bu kadar yakından okunur. */
const OKUMA_R = 260;

/** [tür, hana doğru ileri, sağa yan, dönüş (rad)]. İlk gemi hana en yakın olan. */
type DekorSatiri = readonly [DekorTur, number, number, number];
const DEKOR: Record<string, { gemiler: readonly DekorSatiri[]; cevre: readonly DekorSatiri[] }> = {
    acilis: {
        gemiler: [['kervan', ENKAZ_UZAK, 0, 2.3]],
        cevre: [['kargo', 770, 150, 0.6], ['kargo', 1020, -190, 4.1], ['parca', 850, -120, 1.2], ['parca', 965, 130, 3.3], ['parca', 1060, 40, 5.2]],
    },
    // Pusuya düşmüş: dağınık, çevresi sandık ve parça dolu. Yağmacı üçüncünün arkasında uyur.
    'Sultanhanı/yagma': {
        gemiler: [['kervan', 760, -260, 0.9], ['kervan', 40, 250, 3.9], ['kervan', -800, -120, 2.2]],
        cevre: [
            ['kargo', 610, -90, 0.4], ['kargo', 880, -420, 2.0], ['kargo', 180, 90, 1.1], ['kargo', -160, 330, 5.0], ['kargo', -640, 60, 3.2],
            ['parca', 690, -400, 0.7], ['parca', 560, -220, 4.4], ['parca', 130, 400, 2.9], ['parca', -70, 120, 1.8], ['parca', -690, -280, 5.6], ['parca', -930, 30, 0.2],
        ],
    },
    // Hasarsız, sırasını bozmamış, karanlık: çevresinde hiçbir şey yok
    'VN-83-2/kervan': { gemiler: [['kervan', 560, -110, 2.5], ['kervan', 0, 0, 2.5], ['kervan', -560, 110, 2.5]], cevre: [] },
};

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
    const s = DEKOR[ad];
    if (!s) return null;
    const dekor: Dekor[] = [...s.gemiler, ...s.cevre].map(([tur, ileri, yan, don], i) => ({ id: i + 1, tur, ...yer(w, yon, ileri, yan), yon: yon + don, isik: ad === 'acilis' && !i ? 1 : 0 }));
    if (ad === 'Sultanhanı/yagma') {
        const p = yer(w, yon, -1200, -120);
        const boss = Object.assign(objDusmanDogur(w, 'boss', p.x, p.z), { uyuyor: true, saldirgan: false });
        boss.can = boss.maxCan *= 2;   // açılışta verilen Çoğaltıcı ateş gücünü ikiye katlar
    }
    if (ad === 'VN-83-2/kervan') w.bossKat = 2;   // Özyiyen: aynı nedenle
    return { ad, asama: 0, t: 0, dekor, soylenen: [] };
}

/** Sahneyi ilerletir; açılışta pilotun bulunduğu adım (`adimKod`) bittiyse tetiğini döner. */
export function sahneAdim(s: SahneDurum, w: Dunya, adimKod: string, dt: number): Tetik | null {
    const g = Object.values(w.gemiler).find(q => !q.olu);
    if (!g) return null;
    if (s.ad !== 'acilis') { kervanOku(s, w); return null; }
    const enkaz = s.dekor[0];
    s.t += dt;
    if (adimKod === 'uyanis') return hipot(g.x - w.merkezX, g.z - w.merkezZ) >= 400 ? 'uzaklas' : null;
    if (adimKod === 'enkaz') return hipot(g.x - enkaz.x, g.z - enkaz.z) < 260 ? 'yaklas' : null;
    if (adimKod !== 'temas') return null;

    const yon = Math.atan2(enkaz.x - w.merkezX, enkaz.z - w.merkezZ);
    const pusu = (tur: 'suru' | 'topcu', yan: number, uzak = PUSU_UZAK) => {
        const p = yer(w, yon, ENKAZ_UZAK + uzak, yan);
        return Object.assign(objDusmanDogur(w, tur, p.x, p.z, g.id), { inatci: true });   // uzaklaşanı bırakıp gitmez
    };
    const temiz = w.dusmanlar.every(d => d.olu || d.gemi);
    if (s.asama === 0) {
        enkaz.isik = 0;
        pusu('suru', 0);
        s.asama = 1;
    } else if (s.asama === 1) {
        if (!temiz) s.t = 0;
        else if (s.t > 1.2) {
            pusu('topcu', 140, TOPCU_UZAK).cd = 0;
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

/** Ölü gemiye yaklaşınca ışığı yanar, kaydı çalar. Işığa geliyorlar: üçüncüsü boss'u çağırır. */
function kervanOku(s: SahneDurum, w: Dunya): void {
    const gemiler = s.dekor.filter(q => q.tur === 'kervan');
    for (const q of gemiler) {
        if (q.isik || !Object.values(w.gemiler).some(g => !g.olu && g.hiz <= D.FTL_ESIK && hipot(g.x - q.x, g.z - q.z) < OKUMA_R)) continue;
        q.isik = 1;
        const kod = `${s.ad.split('/')[1]}_${++s.asama}`;
        if (TELSIZ[kod]) w.olaylar.push(['t', kod]);
        if (s.asama === gemiler.length && w.faz === 'savas') bossuCagir(w);
    }
}
