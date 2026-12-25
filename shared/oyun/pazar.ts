// Pilotun Borsa ve Pazar işleri: alış satış, ilan alma, ilan verme, ilanın satılması. Yalnız istasyondayken (evren.ts denetler).

import type { Evren, Pilot, SistemOdasi } from './evren';
import type { Kayit } from './kayit';
import { KAPTANLAR } from './kaptan';
import { MADENLER, MADEN_TURLERI, type MadenTur } from './maden';
import { parcaAdi, type Parca } from './parca';
import { ILAN_TAVAN, bedel, borsaVar, fiyat, hedefStok, islem, parcaDegeri, satilmaSansi, type Ilan, type Piyasa } from './piyasa';

export interface PilotIlani { parca: Parca; maden: MadenTur; adet: number; han: string }
export interface PiyasaPaketi {
    /** Maden sırasıyla: orta fiyat, stoğun olağana oranı, fiyat geçmişi. */
    m: Record<MadenTur, { f: number; o: number; g: number[] }>;
    /** Yanaştığı istasyonlardan haberler; ilki buranın. */
    haber: { metin: string; burasi: boolean }[];
    ilan: Ilan[];
}
const madenVarMi = (m: unknown): m is MadenTur => typeof m === 'string' && (MADEN_TURLERI as readonly string[]).includes(m);
const kr = (v: number) => v.toLocaleString('tr-TR');

export function piyasaPaketi(p: Piyasa, kod: string, k: Kayit): PiyasaPaketi {
    const q = p.ist[kod], bildigi = [kod, ...Object.keys(k.istasyonlar ?? {}).filter(h => h !== kod && borsaVar(h))];
    return {
        m: Object.fromEntries(MADEN_TURLERI.map(m => [m, { f: Math.round(fiyat(p, kod, m) * 100) / 100, o: Math.round(q.stok[m] / hedefStok(kod, m) * 100) / 100, g: q.gecmis[m] }])) as PiyasaPaketi['m'],
        haber: bildigi.map(h => ({ metin: p.ist[h].haber?.metin ?? '', burasi: h === kod })).filter(h => h.metin),
        ilan: q.ilan,
    };
}

/** `adet` > 0 alış, < 0 satış. Dönen: söylenecek satır. */
export function borsaIslemi(e: Evren, kod: string, k: Kayit, m: unknown, adet: unknown): string {
    if (!madenVarMi(m) || typeof adet !== 'number' || !Number.isInteger(adet) || !adet || Math.abs(adet) > 500) return '';
    if (adet < 0 && k.maden[m] < -adet) return `${MADENLER[m].ad} yetmiyor`;
    const b = bedel(e.piyasa, kod, m, adet);
    if (b === null) return `İstasyonda bu kadar ${MADENLER[m].ad} yok`;
    if (adet > 0 && k.kredi < b) return `${kr(b)} Kredi gerekli`;
    k.kredi += adet > 0 ? -b : b;
    k.maden[m] += adet;
    islem(e.piyasa, kod, m, adet);
    return adet > 0 ? `${adet} ${MADENLER[m].ad} alındı (−${kr(b)} Kredi)` : `${-adet} ${MADENLER[m].ad} satıldı (+${kr(b)} Kredi)`;
}

export function ilanAl(e: Evren, kod: string, k: Kayit, id: unknown): string {
    const l = e.piyasa.ist[kod].ilan, i = l.find(q => q.id === id);
    if (!i) return 'İlan kalkmış';
    if (k.maden[i.maden] < i.adet) return `${MADENLER[i.maden].ad} yetmiyor`;
    k.maden[i.maden] -= i.adet;
    k.parcalar.push({ ...i.parca, id: `p${k.sonrakiId++}` });
    l.splice(l.indexOf(i), 1);
    return `${i.satici} ${parcaAdi(i.parca)} parçasını sattı (−${i.adet} ${MADENLER[i.maden].ad})`;
}

export function ilanVer(kod: string, k: Kayit, pid: unknown, m: unknown, adet: unknown): string {
    const p = k.parcalar.find(q => q.id === pid);
    if (!p || !madenVarMi(m) || typeof adet !== 'number' || !Number.isInteger(adet) || adet < 1 || adet > 9_999) return '';
    if (k.izgara.some(z => z.p === p.id)) return 'Takılı parça ilana konmaz';
    if ((k.ilanlar?.length ?? 0) >= ILAN_TAVAN) return `En çok ${ILAN_TAVAN} ilan durur`;
    k.parcalar.splice(k.parcalar.indexOf(p), 1);
    (k.ilanlar ??= []).push({ parca: p, maden: m, adet, han: kod });
    return `${parcaAdi(p)} ilana kondu: ${adet} ${MADENLER[m].ad}`;
}

export function ilanGeri(k: Kayit, i: unknown): string {
    const l = k.ilanlar ?? [], q = typeof i === 'number' ? l[i] : undefined;
    if (!q) return '';
    l.splice(l.indexOf(q), 1);
    k.parcalar.push(q.parca);
    return `${parcaAdi(q.parca)} ambara döndü`;
}

/** Bir dakikada: ilanlardan satılanlar madenini getirir. Çevrimdışı geçen dakikalar girişte birden sayılır. */
export function ilanlarSatilir(p: Piyasa, k: Kayit, dakika: number, zar: () => number): string[] {
    const out: string[] = [];
    for (const q of [...(k.ilanlar ?? [])]) {
        if (!borsaVar(q.han)) continue;
        const s = satilmaSansi(q.adet * fiyat(p, q.han, q.maden), parcaDegeri(q.parca));
        if (zar() >= 1 - (1 - s) ** dakika) continue;
        k.ilanlar!.splice(k.ilanlar!.indexOf(q), 1);
        k.maden[q.maden] += q.adet;
        out.push(`${KAPTANLAR[Math.floor(zar() * KAPTANLAR.length)].ad} ${parcaAdi(q.parca)} ilanını aldı (+${q.adet} ${MADENLER[q.maden].ad})`);
    }
    return out;
}

/** Yanaşan tüccar: burada pahalı olanı boşaltır, ucuz olanı yükler; fiyat gözünün önünde oynar. Söyleyeceği söz. */
export function tuccarTakasi(e: Evren, su: SistemOdasi, _p: Pilot): string {
    const oran = (m: MadenTur) => e.piyasa.ist[su.kod].stok[m] / hedefStok(su.kod, m), l = [...MADEN_TURLERI].sort((a, b) => oran(a) - oran(b)), sat = l[0], al = l[l.length - 1];
    const n = Math.max(2, Math.round(hedefStok(su.kod, sat) * (0.08 + e.zar() * 0.1))), a = Math.max(2, Math.round(hedefStok(su.kod, al) * (0.06 + e.zar() * 0.08)));
    islem(e.piyasa, su.kod, sat, -n);
    islem(e.piyasa, su.kod, al, a);
    return `${n} ${MADENLER[sat].ad} boşalttım, ${a} ${MADENLER[al].ad} yükledim.`;
}
