// Takas: iki pilot aynı açık istasyonda, ikisi de güvende. Kayıtlara ya hepsi işler ya hiçbiri.

import type { HalkaParca } from './halka';
import { takiliMi, type Kayit } from './kayit';
import { MADEN_TURLERI, type MadenKesesi } from './maden';
import type { Parca } from './parca';

export interface Teklif { parcalar: string[]; halkalar: string[]; maden: Partial<MadenKesesi>; kredi: number }
/** Süren takas. `surum`: teklif her değişince artar, onay gördüğü teklifin numarasını taşır. `kilit`: onay alınmayan sn. */
export interface Takas { a: string; b: string; teklif: [Teklif, Teklif]; onay: [boolean, boolean]; surum: number; kilit: number }
/** Bir yanın ağdaki hâli: verdikleri, tam parça bilgisiyle. */
export interface TakasYani { id: string; ad: string; parcalar: Parca[]; halkalar: HalkaParca[]; maden: Partial<MadenKesesi>; kredi: number; onay: boolean }
/** `k`: önce alıcının kendisi; null: takas kapandı. */
export interface TakasPaketi { t: 'takas'; k: [TakasYani, TakasYani] | null; surum: number; kilit: number }

export const TAKAS_PARCA = 12;
/** Teklif değişince onay bu kadar sn alınmaz: son anda değişeni gören olsun. */
export const TAKAS_KILIT = 2;
export const bosTeklif = (): Teklif => ({ parcalar: [], halkalar: [], maden: {}, kredi: 0 });

const tam = (v: unknown, ust: number) => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= ust;
const tekrarsiz = (l: readonly string[]) => new Set(l).size === l.length;

/** Ağdan gelen teklif biçimce doğru mu ve bu pilot bunları gerçekten verebilir mi? */
export function teklifGecerli(k: Kayit, t: Teklif): boolean {
    if (!t || !Array.isArray(t.parcalar) || !Array.isArray(t.halkalar) || !t.maden || typeof t.maden !== 'object' || !tam(t.kredi, k.kredi)) return false;
    if (t.parcalar.length > TAKAS_PARCA || !tekrarsiz(t.parcalar) || !tekrarsiz(t.halkalar)) return false;
    if (Object.keys(t.maden).some(m => !(MADEN_TURLERI as string[]).includes(m))) return false;
    if (!MADEN_TURLERI.every(m => t.maden[m] === undefined || tam(t.maden[m], k.maden[m]))) return false;
    if (!t.parcalar.every(id => k.parcalar.some(p => p.id === id) && !takiliMi(k, id))) return false;
    return t.halkalar.length < k.halkalar.length && t.halkalar.every(id => k.halkalar.some(h => h.id === id) && !k.takiliHalkalar.includes(id));
}

/** İki teklifi birden işler. Biri geçersizse hiçbir şeye dokunmaz ve false döner. */
export function takasUygula(a: Kayit, b: Kayit, ta: Teklif, tb: Teklif): boolean {
    if (a === b || !teklifGecerli(a, ta) || !teklifGecerli(b, tb)) return false;
    const ver = (k: Kayit, t: Teklif) => {
        const p = new Set(t.parcalar), h = new Set(t.halkalar), o = { p: k.parcalar.filter(x => p.has(x.id)), h: k.halkalar.filter(x => h.has(x.id)) };
        k.parcalar = k.parcalar.filter(x => !p.has(x.id));
        k.halkalar = k.halkalar.filter(x => !h.has(x.id));
        for (const g of Object.keys(k.izgaralar)) k.izgaralar[g] = k.izgaralar[g].filter(z => !p.has(z.p));   // başka geminin ızgarasında da kalmasın
        for (const g of Object.keys(k.cubuklar)) k.cubuklar[g] = k.cubuklar[g].map(id => (id && p.has(id) ? null : id));
        k.kredi -= t.kredi;
        for (const m of MADEN_TURLERI) k.maden[m] -= t.maden[m] ?? 0;
        return o;
    };
    const al = (k: Kayit, o: ReturnType<typeof ver>, t: Teklif) => {
        for (const x of o.p) k.parcalar.push({ ...x, id: `p${k.sonrakiId++}` });
        for (const x of o.h) k.halkalar.push({ ...x, id: `h${k.sonrakiId++}` });
        k.kredi += t.kredi;
        for (const m of MADEN_TURLERI) k.maden[m] += t.maden[m] ?? 0;
    };
    const oa = ver(a, ta), ob = ver(b, tb);
    al(b, oa, ta);
    al(a, ob, tb);
    return true;
}
