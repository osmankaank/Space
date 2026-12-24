// Oynanan hikâye sahneleri: dekor gemileri, PoE 2 tarzı açılış karşılaşmaları ve telsiz.
// Yerler balonun merkezine ve yönüne göre sabittir. Açılışta tüm adımlar `EgitimDurum` beklemesi
// (`durum === 'bekle'`) bitmeden yeni düşman doğurmaz ve sıradaki adımı tetiklemez.

import { D } from './denge';
import { ALAN_KODU, SILAH_KODU, bossuCagir, objDusmanDogur, objGanimetBirak, type Dunya } from './dunya';
import { EG_BAYRAK, bolge1Noktasi, cekirdekNoktasi, kusakNoktasi, type EgitimDurum } from './egitim';
import { TELSIZ, type Tetik } from './hikaye';
import { SC } from './supercruise';

export { bolge1Noktasi as acilisNoktasi, kusakNoktasi as damarNoktasi, cekirdekNoktasi as bekciNoktasi };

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
    /** Arkadan vuruş izi (isteğe bağlı bayrak; ilerlemeyi kilitlemez). */
    sonYon?: Record<number, { x: number; z: number; yon: number; tur: string }>;
}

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
    'VN-83-2/kervan': { gemiler: [['kervan', 560, -110, 2.5], ['kervan', 0, 0, 2.5], ['kervan', -560, 110, 2.5]], cevre: [] },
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
    if (ad === 'VN-83-2/kervan') w.bossKat = HIKAYE_BOSS_KAT;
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

    if (s.ad !== 'acilis') { kervanOku(s, w); return null; }

    // --- Bölge 1 (Dış Enkaz) & Bölge 2 (Sessiz Kervan) ---
    const enkaz = s.dekor[0];
    const yon = Math.atan2(enkaz.x - w.merkezX, enkaz.z - w.merkezZ);
    if (adimKod === 'uyanis') {
        const bx = eg?.basX ?? w.merkezX, bz = eg?.basZ ?? w.merkezZ;
        return hipot(g.x - bx, g.z - bz) >= 450 ? 'uzaklas' : null;
    }
    if (!aktif) return null;
    if (adimKod === 'ilk_temas') {
        if (!s.ilkDogdu) {
            const p1 = { x: Math.round(g.x + Math.sin(yon) * 700 + Math.cos(yon) * 85), z: Math.round(g.z + Math.cos(yon) * 700 - Math.sin(yon) * 85) };
            const p2 = { x: Math.round(g.x + Math.sin(yon) * 700 - Math.cos(yon) * 85), z: Math.round(g.z + Math.cos(yon) * 700 + Math.sin(yon) * 85) };
            s.ilkIds = [];
            for (const q of [p1, p2]) {
                const d = objDusmanDogur(w, 'suru', q.x, q.z);
                d.saldirgan = false; d.ofke = null;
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
