// Oynanan hikâye sahneleri: dekor gemileri, PoE 2 tarzı açılış karşılaşmaları ve telsiz.
// Yerler balonun merkezine ve yönüne göre sabittir. Açılışta tüm adımlar `EgitimDurum` beklemesi
// (`durum === 'bekle'`) bitmeden yeni düşman doğurmaz ve sıradaki adımı tetiklemez.

import { D, seviyeHasar } from './denge';
import { ALAN_KODU, SILAH_KODU, bossuCagir, gemiOldu, objDusmanDogur, objGanimetBirak, type Dunya, type Gemi } from './dunya';
import { EG_BAYRAK, bolge1Noktasi, cekirdekNoktasi, kusakNoktasi, type EgitimDurum } from './egitim';
import { TELSIZ, type Tetik } from './hikaye';
import { SC } from './supercruise';

export { bolge1Noktasi as acilisNoktasi, kusakNoktasi as damarNoktasi, cekirdekNoktasi as bekciNoktasi };

export type DekorTur = 'kervan' | 'kargo' | 'parca' | 'kapi' | 'sonda';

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
    t: number;
    dekor: Dekor[];
    soylenen: string[];
    /** Bölge içi tek seferlik doğuş ve ganimet izleri. */
    ilkDogdu?: boolean;
    ilkIds?: number[];
    taktikDogdu?: boolean;
    taktikIds?: number[];
    hedefDogdu?: boolean;
    hedefIds?: number[];
    faz2?: boolean;
    bekciIds?: number[];
    ganimetDustu?: boolean;
    ganimetT?: number;
    sonBossX?: number;
    sonBossZ?: number;
    /** Ortak hikâye yerinin o anki işi (yerAdim). */
    is?: { kod: string; dalga: number; sayac: Record<string, number> };
    /** Ekrandaki iş satırı: [iş, kalan sn, biten, gereken]. */
    hk?: YerIsPaketi;
    /** Arkadan vuruş izi (isteğe bağlı bayrak; ilerlemeyi kilitlemez). */
    sonYon?: Record<number, { x: number; z: number; yon: number; tur: string }>;
}

export type YerIsPaketi = [Tetik, number, number, number];

const aciFark = (a: number, b: number): number => {
    let f = b - a;
    while (f > Math.PI) f -= Math.PI * 2;
    while (f < -Math.PI) f += Math.PI * 2;
    return f;
};

const hipot = Math.hypot;

/** Bölge 2 Sessiz Kervan enkazı Bölge 1'den 1.800 br ileridedir. */
const KERVAN_UZAK = 1_800, PUSU_UZAK = 280;
/** Topçu silah menzilinin dışından gelir: ilk tehlike alanını atmadan vurulamasın. */
const TOPCU_UZAK = 620;
/** Ölü geminin kaydı bu kadar yakından okunur. */
const OKUMA_R = 260;

type DekorSatiri = readonly [DekorTur, number, number, number];
const DEKOR: Record<string, { gemiler: readonly DekorSatiri[]; cevre: readonly DekorSatiri[] }> = {
    acilis: {
        gemiler: [['kervan', KERVAN_UZAK, 0, 2.3]],
        cevre: [
            // Uyandığın yer: aynı konvoydan kopanlar geminin çevresinde
            ['parca', 210, -330, 2.2], ['parca', -340, 160, 0.8], ['kargo', -180, -420, 1.7], ['parca', 430, 260, 4.9],
            ['kargo', KERVAN_UZAK - 140, 150, 0.6], ['kargo', KERVAN_UZAK + 120, -190, 4.1],
            ['parca', KERVAN_UZAK - 60, -120, 1.2], ['parca', KERVAN_UZAK + 70, 130, 3.3], ['parca', KERVAN_UZAK + 170, 40, 5.2],
        ],
    },
    kusak: {
        gemiler: [['kargo', 260, -180, 1.2]],
        cevre: [['parca', -220, 140, 2.7], ['parca', 190, 220, 4.4]],
    },
    cekirdek: {
        gemiler: [['kargo', 0, 0, 0.8]],
        cevre: [['parca', 160, 110, 1.4], ['parca', -140, -130, 3.8]],
    },
    'Sultanhanı/yagma': {
        gemiler: [['kervan', 760, -260, 0.9], ['kervan', 40, 250, 3.9], ['kervan', -800, -120, 2.2]],
        cevre: [
            ['kargo', 610, -90, 0.4], ['kargo', 880, -420, 2.0], ['kargo', 180, 90, 1.1], ['kargo', -160, 330, 5.0], ['kargo', -640, 60, 3.2],
            ['parca', 690, -400, 0.7], ['parca', 560, -220, 4.4], ['parca', 130, 400, 2.9], ['parca', -70, 120, 1.8], ['parca', -690, -280, 5.6], ['parca', -930, 30, 0.2],
        ],
    },
    'VN-83-2/kervan': { gemiler: [['kervan', 760, -140, 2.5], ['kervan', 80, 60, 2.2], ['kervan', -980, 190, 2.8]], cevre: [['kargo', 420, 40, 1.3], ['kargo', -420, 180, 3.6]] },
    'TS-61-7/kapi': { gemiler: [['kapi', 0, 0, 0]], cevre: [['parca', 620, 300, 1.2], ['parca', -540, 420, 3.3], ['kargo', 480, -460, 0.6]] },
    'RS-99-8/rakip': { gemiler: [['kervan', -300, 240, 1.1]], cevre: [['kargo', -180, 330, 2.0], ['parca', -420, 120, 4.4]] },
    'PT-25-1/olcum': { gemiler: [['sonda', 1_100, 0, 0], ['sonda', -550, 950, 0], ['sonda', -550, -950, 0]], cevre: [] },
    'NU-40-1/anzu': { gemiler: [['kervan', 520, 420, 0.7]], cevre: [['parca', 300, -380, 1.9], ['parca', -460, 260, 3.1], ['parca', -280, -420, 5.2], ['kargo', 610, 300, 2.2]] },
    'JS-28-6/muvatal': { gemiler: [['kervan', 0, 0, 0.8]], cevre: [['kargo', 190, 120, 0.4], ['kargo', -160, 170, 2.6]] },
    'Alara Han/arsiv': { gemiler: [['kapi', 0, 0, 0]], cevre: [['parca', 520, 330, 2.1]] },
    'KL-90-5/labarna': { gemiler: [], cevre: [['parca', 760, 520, 0.9], ['parca', -820, 420, 2.7], ['parca', -640, -700, 4.2], ['parca', 700, -640, 5.4]] },
};

/** Balonun merkezinden `yon` doğrultusunda `ileri`, sağa `yan` br. */
const yer = (w: Dunya, yon: number, ileri: number, yan = 0) => ({
    x: Math.round(w.merkezX + Math.sin(yon) * ileri + Math.cos(yon) * yan),
    z: Math.round(w.merkezZ + Math.cos(yon) * ileri - Math.sin(yon) * yan),
});

/** Başlangıç sisteminin dış çeperine birkaç seyrek, pasif basit düşman bırakır (eğitim adımlarını kilitlemez). */
function seyrekSuruYerlestir(w: Dunya, noktalar: readonly (readonly [number, number])[]): void {
    for (const [x, z] of noktalar) {
        const d = objDusmanDogur(w, 'suru', Math.round(x), Math.round(z));
        d.saldirgan = false;
        d.ofke = null;
        d.inatci = false;
        d.can = d.maxCan = D.GEZGIN.can;
    }
}

/** Açılıştan çıkan geminin (4. seviye, Roket Top'ta) gücüne göre: kaçan bot Namtar'ı 14 sn'de yener, Nergal'i 40 denemede 0-17 kez. Eski gemide 13 sn ve 4 kezdi. */
const HIKAYE_BOSS_KAT = 1.2;

/** Labarna'nın vuruşu, yerinin 21. seviyesine göre: dengi pilot kabaca iki denemede bir yener. */
export const LABARNA_VURUS = 0.8;
/** Yuvasında uyuyan hikâye muhafızları ve can katları (tools/muhafiz.mts ile ölçülü). */
const YUVA_CAN: Record<string, number> = { 'RS-99-8/rakip': 2.6, 'NU-40-1/anzu': 5, 'KL-90-5/labarna': 9 };

export function sahneKur(ad: string, w: Dunya, yon: number): SahneDurum | null {
    const s = DEKOR[ad];
    if (!s) return null;
    const dekor: Dekor[] = [...s.gemiler, ...s.cevre].map(([tur, ileri, yan, don], i) => ({
        id: i + 1, tur, ...yer(w, yon, ileri, yan), yon: yon + don, isik: (ad === 'acilis' || ad === 'cekirdek') && !i ? 1 : 0,
    }));
    if (ad === 'acilis') {
        const n1 = yer(w, yon, 550, 1_550);
        const n2 = yer(w, yon, 1_150, -1_600);
        const n3 = yer(w, yon, -1_250, 1_100);
        const n4 = yer(w, yon, 2_750, 1_450);
        seyrekSuruYerlestir(w, [[n1.x, n1.z], [n2.x, n2.z], [n3.x, n3.z], [n4.x, n4.z]]);
    }
    if (ad === 'kusak') {
        seyrekSuruYerlestir(w, [
            [w.merkezX + 1_650, w.merkezZ + 1_250],
            [w.merkezX - 1_750, w.merkezZ + 1_100],
            [w.merkezX + 1_400, w.merkezZ - 1_550],
        ]);
    }
    let bekciIds: number[] | undefined;
    if (ad === 'cekirdek') {
        const b = Object.assign(objDusmanDogur(w, 'bekci', w.merkezX + 200, w.merkezZ), { uyuyor: true, saldirgan: false });
        b.can = b.maxCan = D.BEKCI.can * 6;
        bekciIds = [b.id];
    }
    if (ad === 'Sultanhanı/yagma') {
        const p = yer(w, yon, -1200, -120);
        const boss = Object.assign(objDusmanDogur(w, 'boss', p.x, p.z), { uyuyor: true, saldirgan: false });
        boss.can = boss.maxCan *= HIKAYE_BOSS_KAT;
    }
    if (YUVA_CAN[ad]) {
        const boss = Object.assign(objDusmanDogur(w, 'boss', w.merkezX, w.merkezZ), { uyuyor: true, saldirgan: false });
        boss.can = boss.maxCan *= YUVA_CAN[ad];
        if (ad === 'KL-90-5/labarna') boss.hasar *= LABARNA_VURUS;
    }
    return { ad, asama: 0, t: 0, dekor, soylenen: [], bekciIds };
}

const grubuCanliMi = (w: Dunya, ids: readonly number[] | undefined): boolean =>
    !!ids && ids.length > 0 && w.dusmanlar.some(d => !d.olu && !d.gemi && ids.includes(d.id));

/** Sahneyi ilerletir; açılışta bekleme sürerken yeni adım/düşman açılmaz. */
export function sahneAdim(s: SahneDurum, w: Dunya, adimKod: string, dt: number, eg?: EgitimDurum): Tetik | null {
    const g = Object.values(w.gemiler).find(q => !q.olu);
    if (!g) return null;
    const aktif = !eg || eg.durum === 'aktif';

    // --- Bölge 4 · Kızıl Asteroit Kuşağı ---
    if (s.ad === 'kusak') {
        if (adimKod === 'harita') {
            return hipot(g.x - w.merkezX, g.z - w.merkezZ) <= 1_800 && g.hiz <= SC.FTL_ESIK ? 'yaklas' : null;
        }
        if (!aktif) return null;
        if (adimKod === 'damar') {
            const dm = w.damarlar[0];
            if (!dm) return 'ders';
            const kalan = dm.kristal.filter(id => id !== 0).length;
            const kirildi = dm.kristal.length - kalan;
            return dm.zincir >= 3 || dm.sayilan >= 3 || kirildi >= 5 || kalan === 0 ? 'ders' : null;
        }
        return null;
    }

    // --- Bölge 5 · Kırık Çekirdek & Sistem Bekçisi & Yeni Silah (Sektirici'li Yıldırım) ---
    if (s.ad === 'cekirdek') {
        if (adimKod === 'cekirdek') {
            return hipot(g.x - w.merkezX, g.z - w.merkezZ) <= 1_600 && g.hiz <= SC.FTL_ESIK ? 'yaklas' : null;
        }
        if (!aktif) return null;
        if (adimKod === 'bekci') {
            const bekci = w.dusmanlar.find(d => !d.olu && d.tur === 'bekci');
            if (bekci) {
                s.sonBossX = bekci.x; s.sonBossZ = bekci.z;
                if (bekci.uyuyor && (hipot(g.x - bekci.x, g.z - bekci.z) <= 850 || bekci.can < bekci.maxCan)) {
                    Object.assign(bekci, { uyuyor: false, saldirgan: true, ofke: g.id, inatci: true });
                }
                if (!bekci.uyuyor && !s.faz2 && bekci.can <= bekci.maxCan * 0.5) {
                    s.faz2 = true;
                    const e1 = Object.assign(objDusmanDogur(w, 'suru', bekci.x + 220, bekci.z + 180, g.id), { inatci: true });
                    const e2 = Object.assign(objDusmanDogur(w, 'suru', bekci.x - 220, bekci.z - 180, g.id), { inatci: true });
                    const e3 = Object.assign(objDusmanDogur(w, 'avci', bekci.x, bekci.z - 260, g.id), { inatci: true });
                    s.bekciIds = [...(s.bekciIds ?? [bekci.id]), e1.id, e2.id, e3.id];
                }
                return null;
            }
            if (grubuCanliMi(w, s.bekciIds)) return null;
            if (!s.ganimetDustu) {
                const bx = s.sonBossX ?? w.merkezX, bz = s.sonBossZ ?? w.merkezZ;
                objGanimetBirak(w, bx, bz, 900, 1, false, false, 0);
                // Garantili ödül (T11): Sektirici gömülü Yeşil Yıldırım silahı
                const pid = w.sonrakiId++;
                const yx = Math.round(bx + 70), yz = Math.round(bz - 50);
                w.dusenler.push({ id: pid, x: yx, z: yz, parca: { tur: 'yildirim', n: 1, taslar: ['zincir'] }, sahip: g.id, bayrak: 0 });
                w.olaylar.push(['p', pid, yx, yz, 'yildirim', 1, g.id, 0]);
                s.ganimetDustu = true;
                s.ganimetT = 45;
                if (eg) eg.bayrak |= EG_BAYRAK.bekciGanimet;
                return null;
            }
            s.ganimetT = Math.max(0, (s.ganimetT ?? 0) - dt);
            const yerde = w.dusenler.some(q => q.sahip === g.id);
            return !yerde || s.ganimetT <= 0 ? 'temizle' : null;
        }
        if (adimKod === 'ikinci_silah') {
            if (w.olaylar.some(o => o[0] === 'y')) return 'ders';
            const dogur = () => {
                const yeni: number[] = [];
                for (const [dx, dz] of [[240, -110], [260, 0], [240, 110]] as const) {
                    const d = objDusmanDogur(w, 'suru', g.x + dx, g.z + dz);
                    d.saldirgan = false; d.ofke = null;
                    d.can = d.maxCan = 280;
                    yeni.push(d.id);
                }
                s.hedefIds = yeni;
                s.hedefDogdu = true;
                s.t = 0;
            };
            if (eg && (eg.bayrak & EG_BAYRAK.silahTakti)) {
                if (!s.hedefDogdu) dogur();
                else if (!grubuCanliMi(w, s.hedefIds)) {
                    s.t += dt;
                    if (s.t >= 1.2) dogur();
                } else {
                    s.t = 0;
                }
            }
            return null;
        }
        return null;
    }

    if (s.ad !== 'acilis') { if (s.ad === 'Sultanhanı/yagma') kervanOku(s, w); return null; }

    // --- Bölge 1 (Dış Enkaz) & Bölge 2 (Sessiz Kervan) ---
    const enkaz = s.dekor[0];
    const yon = Math.atan2(enkaz.x - w.merkezX, enkaz.z - w.merkezZ);
    if (adimKod === 'uyanis') {
        const bx = eg?.basX ?? w.merkezX, bz = eg?.basZ ?? w.merkezZ;
        return hipot(g.x - bx, g.z - bz) >= 220 ? 'uzaklas' : null;
    }
    if (!aktif) return null;
    if (adimKod === 'ilk_temas') {
        if (!s.ilkDogdu) {
            const p1 = { x: Math.round(g.x + Math.sin(yon) * 580 + Math.cos(yon) * 85), z: Math.round(g.z + Math.cos(yon) * 580 - Math.sin(yon) * 85) };
            const p2 = { x: Math.round(g.x + Math.sin(yon) * 580 - Math.cos(yon) * 85), z: Math.round(g.z + Math.cos(yon) * 580 + Math.sin(yon) * 85) };
            s.ilkIds = [];
            for (const q of [p1, p2]) {
                const d = objDusmanDogur(w, 'suru', q.x, q.z);
                d.saldirgan = false; d.ofke = null;
                d.can = d.maxCan = 520;   // ilk düşman birkaç salvoda düşer
                s.ilkIds.push(d.id);
            }
            s.ilkDogdu = true;
            return null;
        }
        return !grubuCanliMi(w, s.ilkIds) ? 'temizle' : null;
    }
    if (adimKod === 'enkaz') return hipot(g.x - enkaz.x, g.z - enkaz.z) < 280 ? 'yaklas' : null;
    if (adimKod !== 'taktik') return null;

    // Bölge 2 · Çatışma (Dalga 1: 2 Avcı + Topçu → Dalga 2: Kalkanlı + 2 Gezgin; V/arkadan/roket zorunlu değil!)
    const pusu = (tur: 'suru' | 'avci' | 'topcu' | 'elit', yan: number, uzak = PUSU_UZAK) => {
        const p = yer(w, yon, KERVAN_UZAK + uzak, yan);
        return Object.assign(objDusmanDogur(w, tur, p.x, p.z, g.id), { inatci: true });
    };
    if (eg) {
        if (s.asama === 1) eg.bayrak |= EG_BAYRAK.dalga2;
        if (w.olaylar.some(o => o[0] === 'a' && o[1] === g.id && o[3] === SILAH_KODU.roket)) eg.bayrak |= EG_BAYRAK.roket;
        if (g.vAktif) eg.bayrak |= EG_BAYRAK.vKullan;
        for (const o of w.olaylar) {
            if (o[0] !== 'v' || o[5] !== g.id) continue;
            if (o[6] === 2) { eg.bayrak |= EG_BAYRAK.arkadan; break; }
            if (o[6] === 1) {
                const did = Number(o[1]);
                const d = w.dusmanlar.find(q => q.id === did) ?? s.sonYon?.[did];
                if (d && D.DONUS[d.tur] !== undefined
                    && Math.abs(aciFark(d.yon, Math.atan2(g.x - d.x, g.z - d.z))) >= D.ARKADAN_ACI) {
                    eg.bayrak |= EG_BAYRAK.arkadan;
                    break;
                }
            }
        }
    }
    const yonler: Record<number, { x: number; z: number; yon: number; tur: string }> = {};
    for (const d of w.dusmanlar) if (!d.olu && D.DONUS[d.tur as keyof typeof D.DONUS] !== undefined) yonler[d.id] = { x: d.x, z: d.z, yon: d.yon, tur: d.tur };
    s.sonYon = yonler;
    for (const o of w.olaylar) {
        if (o[0] !== 'b' || o[4] !== ALAN_KODU.boss) continue;
        const d = hipot(g.x - o[1], g.z - o[2]);
        if (d <= o[3]) {
            if (!s.soylenen.includes('temas_vuruldu')) { s.soylenen.push('temas_vuruldu'); w.olaylar.push(['t', 'temas_vuruldu']); }
        } else if (s.asama === 0 && d <= Math.max(600, o[3] + 450) && eg) eg.bayrak |= EG_BAYRAK.kacti;
    }

    s.t += dt;
    const temiz = !grubuCanliMi(w, s.taktikIds);
    if (!s.taktikDogdu) {
        enkaz.isik = 0;
        const a1 = pusu('avci', -130), a2 = pusu('avci', 130), tp = pusu('topcu', 0, TOPCU_UZAK);
        tp.cd = 0;
        s.taktikIds = [a1.id, a2.id, tp.id];
        s.taktikDogdu = true; s.asama = 0; s.t = 0;
    } else if (!temiz) {
        s.t = 0;
    } else if (s.t > 1.2) {
        if (s.asama === 0) {
            const el = pusu('elit', 0, PUSU_UZAK + 40), u1 = pusu('suru', -140), u2 = pusu('suru', 140);
            s.taktikIds = [el.id, u1.id, u2.id];
            s.asama = 1; s.t = 0;
            if (eg) eg.bayrak |= EG_BAYRAK.dalga2;
        } else {
            return 'temizle';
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

// ---------------------------------------------------------------- 2-5. perdelerin ortak yerleri

export const YER_ISI = {
    /** Kapı: bu kadar yakında, bu kadar süre. */
    KAPI_R: 900, KAPI_SN: 60, DALGA_SN: 13,
    SONDA_R: 260, SONDA_SN: 3,
    /** Kaçış: merkezden bu kadar uzaklaş. Çekim sn'de bu hızdan bu hıza çıkar. */
    KAC_R: 3_300, CEKIM: [40, 125] as const, KAC_SN: { cokus: 45, kopus: 30 } as Record<string, number>,
} as const;

/** Pilota doğru bir dalga: seviyeyle kalabalıklaşır. */
function dalga(w: Dunya, g: Gemi, n: number): void {
    const a0 = w.zar() * Math.PI * 2;
    for (let i = 0; i < n; i++) {
        const a = a0 + i * 0.5, tur = i === 0 && w.seviye >= 4 ? 'topcu' : i % 2 ? 'avci' : 'suru';
        Object.assign(objDusmanDogur(w, tur, g.x + Math.sin(a) * 620, g.z + Math.cos(a) * 620, g.id), { inatci: true });
    }
}

/** Ortak hikâye yerinde adımın işi. Dönen: adımı o an biten pilotlar. İş bütünüyle bitince sıfırlanır: sonradan gelen baştan yapar. */
export function yerAdim(s: SahneDurum, w: Dunya, adimKod: string, t: Tetik, dt: number, pilotlar: readonly string[]): string[] {
    const biten = yerIsle(s, w, adimKod, t, dt, pilotlar);
    if (biten.length && biten.length >= pilotlar.length) s.is = undefined;
    return biten;
}

function yerIsle(s: SahneDurum, w: Dunya, adimKod: string, t: Tetik, dt: number, pilotlar: readonly string[]): string[] {
    const hepsi = pilotlar.map(id => w.gemiler[id]).filter(g => !!g), gs = hepsi.filter(g => !g.olu);
    if (s.is?.kod !== adimKod) {
        s.is = { kod: adimKod, dalga: 0, sayac: {} }; s.t = 0; s.hk = undefined;
        if (t === 'topla' || t === 'dayan') for (const q of s.dekor) q.isik = 0;
    }
    const is = s.is, soyle = (kod: string) => { if (TELSIZ[kod]) w.olaylar.push(['t', kod]); }, ilk = gs[0];

    /** Yanında üç saniye durulan nesne tamamlanır: ışığı yanar, sözü söylenir, sürü gelir (sonuncuda yalnız `sonda` ise). Dönen: okunanın kalan sn'si. */
    const oku = (l: Dekor[], kod: (n: number) => string, sonda: boolean): number => {
        for (const q of l) {
            if (q.isik || !gs.some(g => g.hiz <= D.FTL_ESIK && hipot(g.x - q.x, g.z - q.z) < YER_ISI.SONDA_R)) continue;
            is.sayac[q.id] = (is.sayac[q.id] ?? 0) + dt;
            if (is.sayac[q.id] < YER_ISI.SONDA_SN) continue;
            q.isik = 1;
            soyle(kod(++is.dalga));
            if (ilk && (sonda || is.dalga < l.length)) dalga(w, ilk, 3 + Math.floor(w.seviye / 3));
        }
        const o = l.find(q => !q.isik && is.sayac[q.id]);
        return o ? Math.max(0, YER_ISI.SONDA_SN - is.sayac[o.id]) : 0;
    };

    if (t === 'yen') {
        const b = w.dusmanlar.find(d => d.tur === 'boss' && d.uyuyor && !d.olu);
        if (s.ad === 'VN-83-2/kervan' && !s.asama) {
            // Öndeki iki geminin Öz sızıntısı kapanmadan Nergal'e varılmaz; her kapanış bir sürü çeker
            if (!s.soylenen.includes('kervan_0')) { s.soylenen.push('kervan_0'); soyle('kervan_0'); }
            const l = s.dekor.filter(q => q.tur === 'kervan').slice(0, 2), okunan = oku(l, n => `kervan_${n}`, true), biten = l.filter(q => q.isik).length;
            s.hk = [ 'topla', okunan, biten, l.length];
            if (biten < l.length) return [];
            // Nergal son gemiye çöreklenmiş, besleniyor
            const son = s.dekor[2], n = Object.assign(objDusmanDogur(w, 'boss', son.x + 60, son.z + 40), { uyuyor: true, saldirgan: false });
            n.can = n.maxCan *= HIKAYE_BOSS_KAT;
            s.asama = 1;
            s.hk = undefined;
        }
        if (b && YUVA_CAN[s.ad] && gs.some(g => hipot(g.x - b.x, g.z - b.z) < 950)) bossuCagir(w);
        return [];
    }
    if (t === 'yaklas') return s.dekor[0] ? gs.filter(g => g.hiz <= D.FTL_ESIK && hipot(g.x - s.dekor[0].x, g.z - s.dekor[0].z) < 420).map(g => g.id) : [];

    if (t === 'dayan') {
        const m = s.dekor[0], yakin = gs.filter(g => hipot(g.x - m.x, g.z - m.z) < YER_ISI.KAPI_R);
        if (yakin.length) {
            if (!s.t) soyle(`${s.ad.split('/')[1]}_basladi`);
            s.t += dt;
            if (s.t >= is.dalga * YER_ISI.DALGA_SN + 2 && s.t < YER_ISI.KAPI_SN - 6) { is.dalga++; dalga(w, yakin[0], 3 + Math.floor(w.seviye / 3)); }
        }
        m.isik = s.t > 0 ? 1 : 0;
        s.hk = [t, Math.max(0, YER_ISI.KAPI_SN - s.t), yakin.length ? 1 : 0, 1];
        if (s.t < YER_ISI.KAPI_SN) return [];
        soyle(`${s.ad.split('/')[1]}_yandi`);
        return hepsi.map(g => g.id);
    }

    if (t === 'topla') {
        const l = s.dekor.filter(q => q.tur === 'sonda');
        const okunan = oku(l, n => `sonda_${n}`, false), alinan = l.filter(q => q.isik).length;
        s.hk = [t, okunan, alinan, l.length];
        return alinan >= l.length ? hepsi.map(g => g.id) : [];
    }

    if (t === 'kac') {
        const sure = YER_ISI.KAC_SN[adimKod], cek = YER_ISI.CEKIM[0] + (YER_ISI.CEKIM[1] - YER_ISI.CEKIM[0]) * Math.min(1, s.t / sure), biten: string[] = [];
        s.t += dt;
        const vur = s.t >= is.dalga * 0.55;
        if (vur) is.dalga++;
        for (const g of gs) {
            const u = hipot(g.x - w.merkezX, g.z - w.merkezZ) || 1;
            // Kopuş'ta kaçış yok: süre dolunca herkes fırlatılır
            if (adimKod !== 'kopus' && u >= YER_ISI.KAC_R) { biten.push(g.id); continue; }
            g.x -= (g.x - w.merkezX) / u * cek * dt; g.z -= (g.z - w.merkezZ) / u * cek * dt;
            if (vur) w.alanlar.push({
                id: w.sonrakiId++, sekil: 0, x: Math.round(g.x + g.vx * 0.8 + (w.zar() - 0.5) * 520), z: Math.round(g.z + g.vz * 0.8 + (w.zar() - 0.5) * 520),
                r: 130, r2: 0, x2: 0, z2: 0, kalan: 1.3, toplam: 1.3, hasar: D.BOSS.hasar * seviyeHasar(w.seviye) * 1.6,
            });
        }
        s.hk = [t, Math.max(0, sure - s.t), 0, 1];
        for (const g of hepsi) if (g.olu) biten.push(g.id);
        if (s.t < sure) return biten;
        // Süre doldu: içeride kalan düşer, hikâye yine ilerler
        if (adimKod !== 'kopus') for (const g of gs) if (!biten.includes(g.id)) gemiOldu(w, g);
        return hepsi.map(g => g.id);
    }
    return [];
}
