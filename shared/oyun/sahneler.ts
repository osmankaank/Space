// Oynanan hikâye sahneleri: bir balonun dekor gemileri, sıralı olayları ve telsizi.
// Yerler balonun merkezine ve yönüne göre sabittir (rastgele yok). Sahne durumu balonla yaşar:
// balon silinip yeniden kurulursa sahne pilotun hikâye adımından sürer.

import { D } from './denge';
import { ALAN_KODU, SILAH_KODU, bossuCagir, objDusmanDogur, type Dunya } from './dunya';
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
    /** Açılış savaş dersleri: 2. dalgada roket atıldı, 3. dalgada alandan kaçıldı. */
    ders: { roket: boolean; kacti: boolean };
    /** 1. dalga doğdu mu. */
    dogdu?: boolean;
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
    bekci: {
        gemiler: [['kargo', 0, 0, 0.8]],
        cevre: [['parca', 160, 110, 1.4], ['parca', -140, -130, 3.8]],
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

/** Uyanış yeri: en dış gezegenin dış yanında, merkezinden 1.500 br; burun yıldıza bakan yönden 0,9 rad yana (enkaz gezegenin önüne binmez). */
export function acilisNoktasi(sys: StarSystem): { x: number; z: number; yon: number } {
    const p = sys.planets[sys.planets.length - 1], a = Math.atan2(p.pos.z, p.pos.x);
    const x = Math.round(p.pos.x + Math.cos(a) * 1_500), z = Math.round(p.pos.z + Math.sin(a) * 1_500);
    return { x, z, yon: Math.atan2(-x, -z) + 0.9 };
}

/** Çekirdek ve Kadim Bekçi yeri: en dış gezegenden içeri 45.000, yana 15.750 br (~15 sn hızlı uçuş). */
export function bekciNoktasi(sys: StarSystem): { x: number; z: number } {
    const p = sys.planets[sys.planets.length - 1], L = hipot(p.pos.x, p.pos.z) || 1;
    const ix = -p.pos.x / L, iz = -p.pos.z / L;
    return { x: Math.round(p.pos.x + ix * 45_000 - iz * 15_750), z: Math.round(p.pos.z + iz * 45_000 + ix * 15_750) };
}

/** Balonun merkezinden `yon` doğrultusunda `ileri`, sağa `yan` br. */
const yer = (w: Dunya, yon: number, ileri: number, yan = 0) => ({
    x: Math.round(w.merkezX + Math.sin(yon) * ileri + Math.cos(yon) * yan),
    z: Math.round(w.merkezZ + Math.cos(yon) * ileri - Math.sin(yon) * yan),
});

export function sahneKur(ad: string, w: Dunya, yon: number): SahneDurum | null {
    const s = DEKOR[ad];
    if (!s) return null;
    const dekor: Dekor[] = [...s.gemiler, ...s.cevre].map(([tur, ileri, yan, don], i) => ({
        id: i + 1, tur, ...yer(w, yon, ileri, yan), yon: yon + don, isik: (ad === 'acilis' || ad === 'bekci') && !i ? 1 : 0,
    }));
    if (ad === 'bekci') {
        const b = Object.assign(objDusmanDogur(w, 'bekci', w.merkezX + 180, w.merkezZ), { uyuyor: true, saldirgan: false });
        b.can = b.maxCan = D.BEKCI.can * 4;
    }
    if (ad === 'Sultanhanı/yagma') {
        const p = yer(w, yon, -1200, -120);
        const boss = Object.assign(objDusmanDogur(w, 'boss', p.x, p.z), { uyuyor: true, saldirgan: false });
        boss.can = boss.maxCan *= 2;   // açılışta verilen Çoğaltıcı ateş gücünü ikiye katlar
    }
    if (ad === 'VN-83-2/kervan') w.bossKat = 2;   // Özyiyen: aynı nedenle
    return { ad, asama: 0, t: 0, dekor, soylenen: [], ders: { roket: false, kacti: false } };
}

/** Sahneyi ilerletir; açılışta pilotun bulunduğu adım (`adimKod`) bittiyse tetiğini döner. */
export function sahneAdim(s: SahneDurum, w: Dunya, adimKod: string, dt: number): Tetik | null {
    const g = Object.values(w.gemiler).find(q => !q.olu);
    if (!g) return null;
    if (s.ad === 'bekci') {
        const bekci = w.dusmanlar.find(d => !d.olu && d.tur === 'bekci');
        if (bekci?.uyuyor && (hipot(g.x - bekci.x, g.z - bekci.z) <= 700 || bekci.can < bekci.maxCan)) {
            Object.assign(bekci, { uyuyor: false, saldirgan: true, ofke: g.id, inatci: true });
        }
        if (adimKod === 'hizli') return hipot(g.x - w.merkezX, g.z - w.merkezZ) <= 1_400 ? 'yaklas' : null;
        if (adimKod === 'bekci') return w.dusmanlar.every(d => d.olu || d.gemi) ? 'temizle' : null;
        return null;
    }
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
    if (w.olaylar.some(o => o[0] === 'a' && o[1] === g.id && o[3] === SILAH_KODU.roket)) s.ders.roket = true;
    for (const o of w.olaylar) {
        if (o[0] !== 'b' || o[4] !== ALAN_KODU.boss) continue;
        const d = hipot(g.x - o[1], g.z - o[2]);
        if (d <= o[3]) {
            if (!s.soylenen.includes('temas_vuruldu')) { s.soylenen.push('temas_vuruldu'); w.olaylar.push(['t', 'temas_vuruldu']); }
        } else if (s.asama === 2 && d <= Math.max(600, o[3] + 450)) s.ders.kacti = true;
    }

    const temiz = w.dusmanlar.every(d => d.olu || d.gemi);
    if (!s.dogdu) {
        enkaz.isik = 0;
        pusu('suru', 0);
        s.dogdu = true;
        s.t = 0;
    } else if (!temiz) {
        s.t = 0;
    } else if (s.t > 1.2) {
        if (s.asama === 0) {
            pusu('suru', -110); pusu('suru', 110);
            s.asama = 1; s.t = 0;
        } else if (s.asama === 1) {
            if (!s.ders.roket) { pusu('suru', -110); pusu('suru', 110); s.t = 0; }
            else { pusu('topcu', 140, TOPCU_UZAK).cd = 0; pusu('suru', -140); s.asama = 2; s.t = 0; }
        } else {
            if (!s.ders.kacti) { pusu('topcu', 140, TOPCU_UZAK).cd = 0; pusu('suru', -140); s.t = 0; }
            else return 'temizle';
        }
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
