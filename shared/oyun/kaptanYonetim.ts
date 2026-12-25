// Kaptanların evrendeki yeri: hangi sistemde kim var, ne zaman gelir gider, düşünce ne olur, kime eşlik eder.
// Oyuncusu olmayan sistemde kaptan yoktur; oyuncunun olduğu yere en yakın istasyonların kaptanları gelir.

import type { Gemi } from './dunya';
import {
    aktifBolge, evrenNiyet, madenVer, mesajSistem, ozelMi, sistemdenCik, sistemeKoy, tecrubeVer, varisNoktasi, yeniPilot, type Evren, type Pilot, type SistemOdasi,
} from './evren';
import { HANLAR, acikHan, uzaklik } from './galaksi';
import { adimNo } from './hikaye';
import { tuccarTakasi } from './pazar';
import { borsaVar } from './piyasa';
import { SC, sistemPoiListesi } from './supercruise';
import { KAPTANLAR, IS_ADI, beyinKur, eslikBedeli, kaptanDusun, kaptanId, kaptanKaydi, kaptanSeviyesi, sozSec, type KaptanIsi, type KaptanTanim } from './kaptan';
import { sistemMadeni } from './yildiz';

/** Kaptan bir balona ancak bu kadar yakınında oyuncu varken girer; ötesinde yalnız uçar. */
const GORUS = 12_000;
/** Bir korsanın aynı pilota yeniden sataşması için geçecek süre, düşen kaptanın dönüşü (sn). */
const KORSAN_ARA = 480, DONUS = 420;
/** Eşlik: süre (sn) ve bedel. */
export const ESLIK_SURE = 1_200;

export interface KaptanDurumu {
    /** Düşen ya da yeni ayrılan kaptan bu ana kadar dönmez (sunucu saati). */
    bekle: Map<string, number>;
    /** Pilotun yeniden avlanabileceği an. */
    korsan: Map<string, number>;
    /** Kaptanı düşürmüş pilotlar: kaptan hatırlar. */
    kin: Map<string, Set<string>>;
}
export const kaptanDurumuKur = (): KaptanDurumu => ({ bekle: new Map(), korsan: new Map(), kin: new Map() });

const insanlar = (su: SistemOdasi): Pilot[] => Object.values(su.katilimcilar).filter(p => !p.bot && p.cevrimici && p.yolda <= 0);
const uz = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

/** İstasyonda iki tüccar, iki avcı, bir devriye; dışarıda birer avcı ve tüccar, bir de korsan. */
const kadro = (su: SistemOdasi): Record<KaptanIsi, number> => (acikHan(su.sistem) ? { devriye: 1, tuccar: 2, avci: 2, korsan: 0 } : { devriye: 0, tuccar: 1, avci: 1, korsan: 1 });

function getir(e: Evren, su: SistemOdasi, t: KaptanTanim, ilk: boolean): Pilot {
    const id = kaptanId(t), p = yeniPilot(id, t.ad, kaptanKaydi(t)), z = e.zar;
    p.bot = beyinKur(t, z);
    e.pilotlar[id] = p;
    const v = varisNoktasi(su.sys, Object.keys(su.gemiler).length), han = acikHan(su.sistem) ? su.sys.hanPos : null;
    let { x, z: zz } = v;
    if (ilk && han && t.is !== 'avci') { const a = z() * Math.PI * 2, r = t.is === 'tuccar' ? 560 : 1_900; x = han.x + Math.sin(a) * r; zz = han.z + Math.cos(a) * r; }
    else if (ilk) { const l = sistemPoiListesi(su.sys, su.sistem, null).filter(q => q.tur === 'kusak' || q.tur === 'gezegen'), q = l[Math.floor(z() * l.length)]; if (q) { x = q.x + (z() - 0.5) * 1_500; zz = q.z + (z() - 0.5) * 1_500; } }
    sistemeKoy(e, p, su.kod, x, zz, v.yon);
    if (!ilk) su.olaylar.push(['tarama', id, Math.round(x), Math.round(zz)]);
    return p;
}

function gonder(e: Evren, su: SistemOdasi, p: Pilot, sn: number): void {
    const g = su.gemiler[p.id];
    if (g && !g.olu) su.olaylar.push(['tarama', p.id, Math.round(g.x), Math.round(g.z)]);
    sistemdenCik(e, su, p);
    delete e.pilotlar[p.id];
    e.kaptan.bekle.set(p.id, e.zaman + sn);
}

/** Saniyede bir: oyuncusu olan sistemin kadrosu tamamlanır, boşalan sistemin kaptanları gider, eşlik eden sahibinin peşinden gelir. */
export function kaptanlarSaniye(e: Evren): void {
    for (const p of Object.values(e.pilotlar)) {
        if (!p.bot) continue;
        const su = e.sistemler[p.oda], sahip = p.bot.sahip ? e.pilotlar[p.bot.sahip] : undefined;
        if (sahip?.cevrimici && sahip.oda !== p.oda) {
            const y = e.sistemler[sahip.oda], h = y?.gemiler[sahip.id];
            if (sahip.yolda > 0 || !y || !h || ozelMi(y)) { if (su && !insanlar(su).length) p.bot.kal = 60; continue; }
            if (su) sistemdenCik(e, su, p);
            sistemeKoy(e, p, y.kod, h.x - Math.sin(h.yon) * 420, h.z - Math.cos(h.yon) * 420, h.yon);
            y.olaylar.push(['tarama', p.id, Math.round(h.x), Math.round(h.z)]);
            continue;
        }
        if (!su || !insanlar(su).length) { if (su) sistemdenCik(e, su, p); delete e.pilotlar[p.id]; }
    }
    for (const su of Object.values(e.sistemler)) {
        const l = insanlar(su);
        if (ozelMi(su) || !l.length || l.every(p => p.kayit.hikaye < adimNo('yagma'))) continue;
        const var_ = Object.values(su.katilimcilar).filter(p => p.bot), ilk = su.t < 4;
        for (const [is, n] of Object.entries(kadro(su)) as [KaptanIsi, number][]) {
            if (is === 'korsan' && !l.some(p => avlanir(e, su, p))) continue;
            if (var_.filter(p => p.bot!.t.is === is && !p.bot!.sahip).length >= n || (!ilk && e.zar() > 0.06)) continue;
            const aday = KAPTANLAR.filter(t => t.is === is && !e.pilotlar[kaptanId(t)] && (e.kaptan.bekle.get(kaptanId(t)) ?? 0) <= e.zaman)
                .sort((a, b) => uzaklik(HANLAR[a.ev], su.sistem) - uzaklik(HANLAR[b.ev], su.sistem))[0];
            if (aday) getir(e, su, aday, ilk);
        }
    }
}

/** Korsanın sataşabileceği pilot: açılışı ve ilk görevleri geride, uzayda, sataşılmasının üstünden zaman geçmiş. */
function avlanir(e: Evren, su: SistemOdasi, p: Pilot): boolean {
    const b = aktifBolge(su, p);
    return p.kayit.hikaye >= adimNo('muhur') && p.kayit.seviye >= 5 && !p.hanIcinde && p.koruma <= 0 && !b?.sahne && (e.kaptan.korsan.get(p.id) ?? 0) <= e.zaman;
}

/** Kaptanın adımı (evrenAdim'den, uçuştan önce). Yakında oyuncu yoksa balona girmez: `false`. */
export function kaptanAdim(e: Evren, su: SistemOdasi, p: Pilot, g: Gemi, yerler: readonly { kod: string; tur: string; x: number; z: number; r: number }[], dt: number): boolean {
    const b = p.bot!, l = insanlar(su), yakin = l.some(q => su.gemiler[q.id] && uz(su.gemiler[q.id], g) < GORUS);
    g.taraf = b.t.is === 'korsan' ? 'korsan' : b.t.is === 'devriye' ? 'devriye' : undefined;
    if ((b.dusun -= dt) > 0) return yakin;
    const adim = 0.2;
    b.dusun += adim;
    const han = acikHan(su.sistem) ? su.sys.hanPos : null, kin = e.kaptan.kin.get(p.id), av = b.av;
    const hal = b.hal, kalir = kaptanDusun(b, {
        g, w: yakin ? aktifBolge(su, p)?.dunya ?? null : null, han, yerler, zar: e.zar,
        oyuncular: l.filter(q => su.gemiler[q.id]).map(q => ({ g: su.gemiler[q.id], uygun: avlanir(e, su, q) && su.gemiler[q.id].hiz <= SC.FTL_ESIK && !su.gemiler[q.id].olu, aranan: q.aranan > 0, kin: !!kin?.has(q.id), yanasik: q.hanIcinde })),
        kaptanlar: Object.values(su.katilimcilar).filter(q => q.bot && q !== p && su.gemiler[q.id]).map(q => ({ g: su.gemiler[q.id], is: q.bot!.t.is })),
        niyet: n => evrenNiyet(e, p.id, n), soyle: tur => { su.olaylar.push(['w', p.id, sozSec(tur, e.zar)]); },
    }, adim);
    if (b.av && b.av !== av && b.t.is === 'korsan') e.kaptan.korsan.set(b.av, e.zaman + KORSAN_ARA);
    if (b.t.is === 'tuccar' && b.hal === 'dur' && hal !== 'dur' && borsaVar(su.kod)) {
        su.olaylar.push(['w', p.id, tuccarTakasi(e, su, p)]);
        for (const q of l) if (q.hanIcinde) q.degisti = true;
    }
    // Eşlik ettiği pilot hızlı uçuşla uzaklaştıysa Halkasıyla yetişir
    const s = b.sahip ? su.gemiler[b.sahip] : undefined;
    if (s && !s.olu && s.hiz <= SC.FTL_ESIK && uz(s, g) > 5_000) {
        Object.assign(g, { x: s.x - Math.sin(s.yon) * 420, z: s.z - Math.cos(s.yon) * 420, hiz: 0, scGaz: 0, seyir: 0, hedef: null, icBolge: null });
        su.olaylar.push(['tarama', p.id, Math.round(g.x), Math.round(g.z)]);
    }
    if (!kalir) gonder(e, su, p, 90 + e.zar() * 120);
    return yakin;
}

/** Kaptan düştü: düşüren pilot ödülünü alır, kaptan bir süre sonra döner ve unutmaz. */
export function kaptanOldu(e: Evren, su: SistemOdasi, p: Pilot, g: Gemi): void {
    const vuran = g.sonVuran ? su.katilimcilar[g.sonVuran] : undefined, sv = p.kayit.seviye, b = p.bot!, w = aktifBolge(su, p)?.dunya;
    if (vuran && !vuran.bot) {
        const kredi = 200 + 45 * sv, m = sistemMadeni(su.sistem).tur, n = 3 + Math.round(sv / 4);
        vuran.kayit.kredi += kredi;
        vuran.degisti = vuran.kaydet = true;
        madenVer(vuran, m, n);
        tecrubeVer(vuran, 18 + 3 * sv);
        // Yarı yarıya, gemisinde takılı gördüğün bir parça kalır
        const takili = p.kayit.parcalar.filter(q => p.kayit.izgara.some(z => z.p === q.id) && q.n > 0);
        if (w && takili.length && e.zar() < 0.5) {
            const q = takili[Math.floor(e.zar() * takili.length)], id = w.sonrakiId++;
            w.dusenler.push({ id, x: Math.round(g.x), z: Math.round(g.z), parca: { tur: q.tur, n: q.n }, sahip: vuran.id, bayrak: 0 });
            w.olaylar.push(['p', id, Math.round(g.x), Math.round(g.z), q.tur, q.n, vuran.id, 0]);
        }
        mesajSistem(su, `${vuran.ad}, ${IS_ADI[b.t.is].toLocaleLowerCase('tr')} ${p.ad} gemisini düşürdü (+${kredi} Kredi)`);
        const k = e.kaptan.kin.get(p.id) ?? new Set<string>();
        e.kaptan.kin.set(p.id, k.add(vuran.id));
    }
    su.olaylar.push(['w', p.id, sozSec('dustu', e.zar)]);
    sistemdenCik(e, su, p);
    delete e.pilotlar[p.id];
    e.kaptan.bekle.set(p.id, e.zaman + DONUS + e.zar() * 240);
}

/** Yakındaki avcıyı ya da devriyeyi yirmi dakikalığına tutar. Olmazsa nedeni. */
export function eslikIste(e: Evren, su: SistemOdasi, p: Pilot, id: string): string | null {
    const k = su.katilimcilar[id], g = su.gemiler[p.id], h = su.gemiler[id];
    if (!k?.bot || !g || !h || h.olu || k.bot.t.is === 'korsan' || k.bot.t.is === 'tuccar') return 'Bu kaptan eşlik etmez';
    if (uz(g, h) > 2_600) return `${k.ad} uzakta`;
    if (k.bot.sahip) return `${k.ad} başkasıyla uçuyor`;
    if (Object.values(e.pilotlar).some(q => q.bot?.sahip === p.id)) return 'Yanında zaten bir kaptan var';
    const bedel = eslikBedeli(kaptanSeviyesi(k.bot.t));
    if (p.kayit.kredi < bedel) return `${bedel.toLocaleString('tr-TR')} Kredi gerekli`;
    p.kayit.kredi -= bedel;
    p.degisti = p.kaydet = true;
    Object.assign(k.bot, { sahip: p.id, eslikT: ESLIK_SURE, av: null, hal: 'eslik', kal: ESLIK_SURE + 60 });
    su.olaylar.push(['w', id, sozSec('eslik', e.zar)]);
    return null;
}
