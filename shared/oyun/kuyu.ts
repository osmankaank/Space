// Kör Kuyu: pilotların birbiriyle vuruştuğu yer. Kara deliğin önünde üç hanedan, ortadaki kuyunun fırlattığı Öz külçelerini kendi
// kapısına taşır. Dörder kişilik takımların boş yerini kaptanlar doldurur. Düşen yalnız taşıdığı külçeyi bırakır; dışarıda hiçbir
// şey kaybedilmez.

import { biyomKur } from './biyom';
import { golgeSil } from './duello';
import { gemiOlustur, type Dunya, type Gemi } from './dunya';
import { evrenNiyet, gemiHalkaSenkron, madenVer, mesajSistem, sistemAc, sistemdenCik, sistemeKoy, tecrubeVer, yeniPilot, type Evren, type Pilot, type SistemOdasi } from './evren';
import { HANLAR, galaksi, uzaklik, type Sistem } from './galaksi';
import { HANEDANLAR, HANEDAN_SIRA, type HanedanId } from './hanedan';
import { KAPTANLAR, beyinKur, dovus, kaptanId, kaptanKaydi, kalanOran, tehlikede, type KaptanCevre } from './kaptan';
import { gemiTanim } from './parca';
import type { ScPoi } from './supercruise';

export const KUYU = {
    /** Sahanın yarıçapı, kapıların merkeze uzaklığı, teslim yarıçapı, kuyunun ağzı (br). */
    R: 2_700, KAPI: 2_200, TESLIM: 280, AGIZ: 330,
    /** Kazandıran külçe, süre, geri sayım, yeniden doğuş, bitişten sonra bekleme (sn). */
    HEDEF: 24, SURE: 420, GERI: 8, DOGUS: 6, SON: 14,
    TAKIM: 4, TASI: 3, SAHADA: 7, ARA: 5, TOPLA: 95,
    /** Külçe başına yavaşlama; hasar tavanı dışarıdakinin bu katı. */
    YAVAS: 0.09, HASAR: 1.8,
} as const;

export interface KuyuOyuncu { takim: HanedanId; tasi: number; teslim: number; dusurme: number; olum: number; sira: number }
export interface KuyuDurum {
    faz: 'geri' | 'mac' | 'bitti';
    kalan: number;
    x: number;
    z: number;
    puan: Record<HanedanId, number>;
    kulce: { id: number; x: number; z: number; vx: number; vz: number; kim: string | null }[];
    sonrakiId: number;
    dogT: number;
    darbeT: number;
    oyuncu: Record<string, KuyuOyuncu>;
    kazanan: HanedanId | null;
}

/** Yola en yakın kara delik: herkes aynı kuyuya iner. */
let kuyuSistemi: Sistem | null = null;
const sistemi = (): Sistem => kuyuSistemi ??= galaksi().filter(s => s.yildiz === 'karadelik').reduce((a, b) => (uzaklik(b, HANLAR[0]) < uzaklik(a, HANLAR[0]) ? b : a));

const sira = (h: HanedanId): number => HANEDAN_SIRA.indexOf(h);
export function kapi(k: Pick<KuyuDurum, 'x' | 'z'>, h: HanedanId): { x: number; z: number } {
    const a = sira(h) * Math.PI * 2 / 3 + Math.PI / 6;
    return { x: k.x + Math.sin(a) * KUYU.KAPI, z: k.z + Math.cos(a) * KUYU.KAPI };
}
const uz = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
export const kuyuPoi = (su: SistemOdasi): ScPoi => ({ kod: `${su.oda}/saha`, ad: 'Kör Kuyu', tur: 'hikaye', x: su.kuyu!.x, z: su.kuyu!.z, localR: 4_200, exR: 0, kutleR: 0, r: 600 });
const saha = (su: SistemOdasi): Dunya | undefined => su.bolgeler.get(`${su.oda}/saha`)?.dunya;
const insan = (e: Evren, k: KuyuDurum, h: HanedanId): number => Object.entries(k.oyuncu).filter(([id, o]) => o.takim === h && !e.pilotlar[id]?.bot).length;

function kur(e: Evren): SistemOdasi {
    const s = sistemi(), su = sistemAc(e, s, `kuyu#${e.kuyuNo++}`), a = (s.tohum % 628) / 100, r = Math.max(26_000, su.sys.star.exR + 14_000);
    su.objektifler = [];
    su.kuyu = {
        faz: 'geri', kalan: KUYU.GERI, x: Math.round(Math.cos(a) * r), z: Math.round(Math.sin(a) * r), puan: { demirkor: 0, ayaz: 0, surgun: 0 },
        kulce: [], sonrakiId: 1, dogT: 1, darbeT: 25, oyuncu: {}, kazanan: null,
    };
    return su;
}

/** Sahanın siperleri: üç takıma da eşit uzaklıkta kayalar. Balon açılınca bir kez. */
export function sahayiKur(k: KuyuDurum, w: Dunya): void {
    const b = biyomKur('yok', k.x, k.z, KUYU.R, () => 0.5);
    b.tur = 'kayalik';
    for (let i = 0; i < 9; i++) {
        const ic = i < 6, a = ic ? i * Math.PI / 3 : (i - 6) * Math.PI * 2 / 3 + Math.PI / 6 + Math.PI / 3, r = ic ? 980 : 1_750;
        b.kayalar.push({ id: i + 1, x: Math.round(k.x + Math.sin(a) * r), z: Math.round(k.z + Math.cos(a) * r), r: ic ? 96 : 130, plazma: false, can: 1e9, maxCan: 1e9, olu: false });
    }
    w.biyom = b;
}

function yerlestir(e: Evren, su: SistemOdasi, p: Pilot, h: HanedanId): void {
    const k = su.kuyu!, y = kapi(k, h), n = Object.values(k.oyuncu).filter(o => o.takim === h).length, yan = (n % 4 - 1.5) * 190, a = Math.atan2(k.x - y.x, k.z - y.z);
    k.oyuncu[p.id] ??= { takim: h, tasi: 0, teslim: 0, dusurme: 0, olum: 0, sira: n };
    su.katilimcilar[p.id] = p;
    Object.assign(p, { sistem: su.sistem.kod, oda: su.oda, yer: `${su.oda}/saha`, yolda: 0, olum: -1, koruma: 3, hanIcinde: false, tuccar: null, sicrama: null });
    const g = gemiOlustur(p.id, p.ad, p.yapi, y.x + Math.cos(a) * yan, y.z - Math.sin(a) * yan, a);
    if (p.bot) g.bot = true;
    gemiHalkaSenkron(p, g);
    Object.assign(g, { tayfa: `kuyu:${h}`, pvpKat: KUYU.HASAR });
    su.gemiler[p.id] = g;
    p.degisti = true;
}

/** Boş yerleri kaptanlar doldurur; oyuncuların ortalama seviyesinde. */
function doldur(e: Evren, su: SistemOdasi): void {
    const k = su.kuyu!, l = Object.keys(k.oyuncu).map(id => e.pilotlar[id]).filter(p => p && !p.bot), sv = Math.max(4, Math.round(l.reduce((n, p) => n + p.kayit.seviye, 0) / Math.max(1, l.length)));
    for (const h of HANEDAN_SIRA) {
        while (Object.values(k.oyuncu).filter(o => o.takim === h).length < KUYU.TAKIM) {
            const t = KAPTANLAR.filter(q => !e.pilotlar[kaptanId(q)] && !k.oyuncu[kaptanId(q)]).sort((a, b) => Number(b.hanedan === h) - Number(a.hanedan === h) || Math.abs(a.ev * 1.6 + 4 - sv) - Math.abs(b.ev * 1.6 + 4 - sv))[0];
            if (!t) return;
            const id = kaptanId(t), p = yeniPilot(id, t.ad, kaptanKaydi({ ...t, hanedan: h }, Math.min(30, sv)));
            p.bot = beyinKur(t, e.zar);
            e.pilotlar[id] = p;
            yerlestir(e, su, p, h);
        }
    }
}

/** Yanaşmış pilotu süren ya da yeni bir maça alır. Partidekiler aynı takıma düşer; değilse kendi hanedanı, doluysa en boşu. */
export function kuyuGir(e: Evren, p: Pilot): void {
    const once = e.sistemler[p.oda], uygun = (su: SistemOdasi) => su.kuyu && su.kuyu.faz !== 'bitti' && (su.kuyu.faz === 'geri' || su.kuyu.kalan > 120) && HANEDAN_SIRA.some(h => insan(e, su.kuyu!, h) < KUYU.TAKIM);
    const parti = p.parti === null ? undefined : Object.values(e.sistemler).find(su => uygun(su) && Object.keys(su.kuyu!.oyuncu).some(id => e.pilotlar[id]?.parti === p.parti));
    const su = parti ?? Object.values(e.sistemler).find(uygun) ?? kur(e), k = su.kuyu!, bos = (h: HanedanId) => insan(e, k, h) < KUYU.TAKIM;
    const partici = p.parti === null ? undefined : Object.entries(k.oyuncu).find(([id]) => e.pilotlar[id]?.parti === p.parti)?.[1].takim, benim = gemiTanim(p.kayit.gemi).hanedan;
    const h = partici && bos(partici) ? partici : benim && bos(benim) ? benim : [...HANEDAN_SIRA].sort((a, b) => insan(e, k, a) - insan(e, k, b))[0];
    if (once) sistemdenCik(e, once, p);
    // Kaptan yerini oyuncuya bırakır
    const dolu = Object.entries(k.oyuncu).filter(([, o]) => o.takim === h);
    if (dolu.length >= KUYU.TAKIM) { const b = dolu.find(([id]) => e.pilotlar[id]?.bot); if (b) cikar(e, su, e.pilotlar[b[0]]); }
    p.parti === null || (p.acikUcus = false);
    yerlestir(e, su, p, h);
    doldur(e, su);
    mesajSistem(su, `${p.ad} ${HANEDANLAR[h].ad} için uçuyor`);
}

function birak(k: KuyuDurum, id: string, g: Gemi | undefined, zar: () => number): void {
    for (const q of k.kulce) if (q.kim === id) { const a = zar() * Math.PI * 2; Object.assign(q, { kim: null, x: g?.x ?? q.x, z: g?.z ?? q.z, vx: Math.sin(a) * 90, vz: Math.cos(a) * 90 }); }
    if (k.oyuncu[id]) k.oyuncu[id].tasi = 0;
}

function cikar(e: Evren, su: SistemOdasi, p: Pilot): void {
    birak(su.kuyu!, p.id, su.gemiler[p.id], e.zar);
    delete su.kuyu!.oyuncu[p.id];
    sistemdenCik(e, su, p);
    if (p.bot) delete e.pilotlar[p.id];
}
/** Maçtan ayrılır ve istasyonuna döner. */
export function kuyudanCik(e: Evren, p: Pilot): void {
    const su = e.sistemler[p.oda];
    if (!su?.kuyu) return;
    cikar(e, su, p);
    Object.assign(p, { olum: -1, koruma: 0, gemi: null });
    sistemeKoy(e, p, p.kayit.han);
    if (Object.values(su.katilimcilar).every(q => q.bot)) kapat(e, su); else doldur(e, su);
}
function kapat(e: Evren, su: SistemOdasi): void {
    for (const q of Object.values(su.katilimcilar)) if (q.bot) { sistemdenCik(e, su, q); delete e.pilotlar[q.id]; }
    delete e.sistemler[su.oda];
}

/** Düştü: külçeleri yere saçılır, altı saniye sonra kapısında doğar. */
export function kuyuOldu(e: Evren, su: SistemOdasi, p: Pilot, g: Gemi): void {
    const k = su.kuyu!, o = k.oyuncu[p.id], vuran = g.sonVuran ? k.oyuncu[g.sonVuran] : undefined;
    if (o) o.olum++;
    if (vuran && g.sonVuran !== p.id) { vuran.dusurme++; mesajSistem(su, `${e.pilotlar[g.sonVuran!]?.ad ?? ''}, ${p.ad} gemisini düşürdü`); }
    birak(k, p.id, g, e.zar);
    p.olum = KUYU.DOGUS;
}
export function kuyuDog(e: Evren, p: Pilot): void {
    const su = e.sistemler[p.oda], o = su?.kuyu?.oyuncu[p.id];
    if (!su || !o) return;
    for (const b of su.bolgeler.values()) { delete b.dunya.gemiler[p.id]; golgeSil(b.dunya, p.id); }
    yerlestir(e, su, p, o.takim);
}

function bitir(e: Evren, su: SistemOdasi): void {
    const k = su.kuyu!, s = [...HANEDAN_SIRA].sort((a, b) => k.puan[b] - k.puan[a]);
    k.faz = 'bitti'; k.kalan = KUYU.SON;
    k.kazanan = k.puan[s[0]] > k.puan[s[1]] ? s[0] : null;
    for (const [id, o] of Object.entries(k.oyuncu)) {
        const p = e.pilotlar[id];
        if (!p || p.bot) continue;
        const odul = kuyuOdulu(o, k.kazanan === o.takim, p.kayit.seviye);
        p.kayit.kredi += odul.kredi;
        if (odul.kobalt) madenVer(p, 'kobalt', odul.kobalt);
        if (odul.oniks) madenVer(p, 'oniks', odul.oniks);
        tecrubeVer(p, odul.tecrube);
        const i = p.kayit.istatistik; i.kuyu = (i.kuyu ?? 0) + 1; if (k.kazanan === o.takim) i.kuyuGalip = (i.kuyuGalip ?? 0) + 1;
        p.degisti = p.kaydet = true;
    }
}
export function kuyuOdulu(o: Pick<KuyuOyuncu, 'teslim' | 'dusurme'>, kazandi: boolean, sv: number): { kredi: number; kobalt: number; oniks: number; tecrube: number } {
    const emek = o.teslim * 2 + o.dusurme;
    return emek ? { kredi: Math.round((120 + 25 * sv) * (kazandi ? 1.6 : 1) + 40 * emek), kobalt: Math.min(12, emek), oniks: kazandi ? 1 + Math.floor(o.teslim / 3) : Math.floor(o.teslim / 4), tecrube: (kazandi ? 60 : 25) + 8 * emek }
        : { kredi: 0, kobalt: 0, oniks: 0, tecrube: 0 };   // hiç oynamayan ödül almaz
}

/** Maçın bir adımı (evrenAdim'den, gemiler uçtuktan sonra). */
export function kuyuAdim(e: Evren, su: SistemOdasi, dt: number): void {
    const k = su.kuyu!, w = saha(su), z = e.zar;
    k.kalan -= dt;
    if (k.faz === 'geri' && k.kalan <= 0) { k.faz = 'mac'; k.kalan = KUYU.SURE; mesajSistem(su, 'Kuyu açıldı'); }
    if (k.faz === 'bitti') {
        if (k.kalan > 0) return;
        for (const p of Object.values(su.katilimcilar)) if (!p.bot) { cikar(e, su, p); Object.assign(p, { olum: -1, koruma: 0, gemi: null }); sistemeKoy(e, p, p.kayit.han); }
        kapat(e, su);
        return;
    }
    if (k.faz !== 'mac') return;

    if ((k.dogT -= dt) <= 0 && k.kulce.length < KUYU.SAHADA) {
        const a = z() * Math.PI * 2, v = 330 + z() * 240;
        k.kulce.push({ id: k.sonrakiId++, x: k.x, z: k.z, vx: Math.sin(a) * v, vz: Math.cos(a) * v, kim: null });
        k.dogT = KUYU.ARA;
    }
    // Kuyu soluk alır: işaret, sonra ağzının çevresini yakan dalga
    if (w && (k.darbeT -= dt) <= 0) {
        k.darbeT = 22 + z() * 8;
        w.alanlar.push({ id: w.sonrakiId++, sekil: 0, x: k.x, z: k.z, r: 620, r2: 0, x2: 0, z2: 0, kalan: 2.4, toplam: 2.4, hasar: 900 });
    }
    for (const q of k.kulce) {
        const tasiyan = q.kim ? su.gemiler[q.kim] : undefined;
        if (tasiyan) { q.x = tasiyan.x; q.z = tasiyan.z; continue; }
        q.kim = null;
        const s = Math.exp(-1.5 * dt);
        q.x += q.vx * dt; q.z += q.vz * dt; q.vx *= s; q.vz *= s;
        const u = uz(q, k);
        if (u > KUYU.R - 60) { q.x = k.x + (q.x - k.x) / u * (KUYU.R - 60); q.z = k.z + (q.z - k.z) / u * (KUYU.R - 60); }
        for (const [id, o] of Object.entries(k.oyuncu)) {
            const g = su.gemiler[id];
            if (!g || g.olu || o.tasi >= KUYU.TASI || uz(g, q) > KUYU.TOPLA || Math.hypot(q.vx, q.vz) > 260) continue;
            q.kim = id; o.tasi++;
            su.olaylar.push(['s', `${g.ad} külçe aldı`]);
            break;
        }
    }
    for (const [id, o] of Object.entries(k.oyuncu)) {
        const g = su.gemiler[id];
        if (!g || g.olu) continue;
        g.yuk = o.tasi;
        const y = kapi(k, o.takim), evde = uz(g, y) < KUYU.TESLIM;
        if (evde) { g.can = Math.min(g.yapi.maxCan, g.can + g.yapi.maxCan * 0.07 * dt); g.kalkan = Math.min(g.yapi.maxKalkan, g.kalkan + g.yapi.maxKalkan * 0.1 * dt); }
        if (evde && o.tasi) {
            k.puan[o.takim] += o.tasi; o.teslim += o.tasi;
            mesajSistem(su, `${HANEDANLAR[o.takim].ad} +${o.tasi}: ${g.ad} teslim etti`);
            k.kulce = k.kulce.filter(q => q.kim !== id);
            o.tasi = g.yuk = 0;
        }
        const u = uz(g, k);
        if (u > KUYU.R) { g.x = k.x + (g.x - k.x) / u * KUYU.R; g.z = k.z + (g.z - k.z) / u * KUYU.R; }
        else if (u < KUYU.AGIZ && u > 1) { g.x -= (g.x - k.x) / u * 70 * dt; g.z -= (g.z - k.z) / u * 70 * dt; }   // ağız içine çeker
    }
    if (k.kalan <= 0 || HANEDAN_SIRA.some(h => k.puan[h] >= KUYU.HEDEF)) bitir(e, su);
}

/** Kaptanın maçtaki aklı: ikisi külçe taşır, biri taşıyanı avlar, biri yoldaşını kollar. */
export function kuyuDusun(e: Evren, su: SistemOdasi, p: Pilot, g: Gemi, dt: number): void {
    const b = p.bot!, k = su.kuyu!, o = k.oyuncu[p.id], w = saha(su);
    if ((b.dusun -= dt) > 0 || !w || !o) return;
    b.dusun += 0.2;
    if ((b.donT -= 0.2) <= 0) { b.donT = 2 + e.zar() * 3; b.don = b.don === 1 ? -1 : 1; }
    if (k.faz !== 'mac') return;
    const n = (q: Parameters<KaptanCevre['niyet']>[0]) => evrenNiyet(e, p.id, q), ev = kapi(k, o.takim);
    const dusman = Object.entries(k.oyuncu).filter(([id, q]) => q.takim !== o.takim && su.gemiler[id] && !su.gemiler[id].olu).map(([id, q]) => ({ q, g: su.gemiler[id] }));
    const yakin = dusman.map(d => ({ ...d, u: uz(d.g, g) })).sort((x, y) => x.u - y.u)[0], golge = (h: Gemi) => w.dusmanlar.find(d => d.gemi === h.id && !d.olu);
    const c = { g, w, zar: e.zar, niyet: n } as unknown as KaptanCevre;
    /** Giderken menzildekine ateş eder; `dovus` yönü de belirler, burada yön başka yere. */
    const git = (h: { x: number; z: number }) => {
        const d = yakin && yakin.u < 750 ? golge(yakin.g) : undefined;
        if (d) dovus(b, c, d); else { if (g.saldiri) n({ t: 'saldir', ac: false }); }
        const a = Math.atan2(h.x - g.x, h.z - g.z), adim = { x: g.x + Math.sin(a) * 260, z: g.z + Math.cos(a) * 260 };
        n({ t: 'git', ...(tehlikede(w, adim, 40) && !tehlikede(w, g, 40) ? { x: g.x + Math.sin(a + 1.4 * b.don) * 260, z: g.z + Math.cos(a + 1.4 * b.don) * 260 } : h) });
    };
    const bosKulce = k.kulce.filter(q => !q.kim).sort((x, y) => uz(x, g) - uz(y, g))[0];
    if (o.tasi && (o.tasi >= 2 || !bosKulce || uz(bosKulce, g) > 700 || kalanOran(g) < 0.6)) { git(ev); return; }
    if (kalanOran(g) < 0.28 && yakin && yakin.u < 1_100) { git(ev); return; }
    const tasiyan = dusman.filter(d => d.q.tasi).map(d => ({ ...d, u: uz(d.g, g) })).sort((x, y) => x.u - y.u)[0];
    if (o.sira % 4 === 2 && tasiyan && tasiyan.u < 2_600) { const d = golge(tasiyan.g); if (d && tasiyan.u < 1_500) dovus(b, c, d); else git(tasiyan.g); return; }
    if (o.sira % 4 === 3) {
        const yoldas = Object.entries(k.oyuncu).find(([id, q]) => q.takim === o.takim && q.tasi && id !== p.id && su.gemiler[id] && !su.gemiler[id].olu), m = yoldas ? su.gemiler[yoldas[0]] : { x: (k.x * 2 + ev.x) / 3, z: (k.z * 2 + ev.z) / 3 };
        const d = yakin && yakin.u < 1_000 ? golge(yakin.g) : undefined;
        if (d) dovus(b, c, d); else git(m);
        return;
    }
    if (bosKulce) { git(bosKulce); return; }
    const d = yakin && yakin.u < 1_600 ? golge(yakin.g) : undefined;
    if (d) dovus(b, c, d); else git({ x: k.x + (ev.x - k.x) * 0.25, z: k.z + (ev.z - k.z) * 0.25 });
}

export interface KuyuPaketi {
    f: KuyuDurum['faz']; t: number; x: number; z: number;
    /** HANEDAN_SIRA sırasıyla puanlar ve kapılar. */
    p: number[]; kp: [number, number][];
    /** [id, x, z, taşıyan]. */
    k: [number, number, number, string?][];
    /** [id, takım, taşıdığı, teslim, düşürme]. */
    o: [string, number, number, number, number][];
    /** Kazanan takım; berabere -1. */
    w?: number;
}
export function kuyuPaketi(k: KuyuDurum): KuyuPaketi {
    return {
        f: k.faz, t: Math.max(0, Math.ceil(k.kalan)), x: k.x, z: k.z, p: HANEDAN_SIRA.map(h => k.puan[h]), kp: HANEDAN_SIRA.map(h => { const y = kapi(k, h); return [Math.round(y.x), Math.round(y.z)]; }),
        k: k.kulce.map(q => (q.kim ? [q.id, Math.round(q.x), Math.round(q.z), q.kim] : [q.id, Math.round(q.x), Math.round(q.z)])),
        o: Object.entries(k.oyuncu).map(([id, o]) => [id, sira(o.takim), o.tasi, o.teslim, o.dusurme]), w: k.faz === 'bitti' ? (k.kazanan ? sira(k.kazanan) : -1) : undefined,
    };
}
