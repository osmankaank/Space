// Geminin bağlantıya sığan hâli. Dışarıdan gelen her şey burada denetlenir: geçersiz parça ve çakışan yer atılır.

import { KODLAR, type GemiPlani, type Yer } from './tanim';
import { bagliYerler, donebilir, sigar } from './izgara';
import { yeniEsya } from './uretec';

export const EN_COK_PARCA = 70;

export function gemiYaz(p: GemiPlani): string {
    const ham = JSON.stringify([1, p.ad.slice(0, 16), p.yerler.map(y => [KODLAR.indexOf(y.esya.kod), y.esya.renk, y.x, y.z, y.d, ...(y.esya.sahip ? [y.esya.sahip.slice(0, 16)] : [])])]);
    return btoa(String.fromCharCode(...new TextEncoder().encode(ham))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function gemiOku(s: string): GemiPlani | null {
    try {
        const ham = new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
        const [v, ad, l] = JSON.parse(ham) as [number, string, [number, number, number, number, number, string?][]];
        if (v !== 1 || typeof ad !== 'string' || !Array.isArray(l)) return null;
        return planDenetle(ad, l.map(([k, renk, x, z, d, sahip]) => ({ kod: KODLAR[k], renk, x, z, d, sahip })));
    } catch { return null; }
}

const temizAd = (s: string): string => s.replace(/[<>&"'`]/g, '').trim().slice(0, 16);

/** Tel üstünden ya da bağlantıdan gelen plan: yalnız bilinen parçalar, ızgaraya sığan yerler, kokpite bağlı olanlar. */
export function planDenetle(ad: string, l: { kod: unknown; renk: unknown; x: unknown; z: unknown; d: unknown; sahip?: unknown }[]): GemiPlani | null {
    const tam = (n: unknown, a: number, b: number): n is number => Number.isInteger(n) && (n as number) >= a && (n as number) <= b;
    const plan: GemiPlani = { ad: temizAd(ad) || 'Adsız', yerler: [] };
    for (const q of l.slice(0, EN_COK_PARCA)) {
        const kod = KODLAR.find(k => k === q.kod);
        if (!kod || !tam(q.renk, 0, 4) || !tam(q.x, 0, 12) || !tam(q.z, -12, 12)) continue;
        if (kod === 'kokpit' && (plan.yerler.some(y => y.esya.kod === 'kokpit') || q.x !== 0)) continue;
        const y: Yer = { esya: yeniEsya(kod, q.renk, typeof q.sahip === 'string' ? temizAd(q.sahip) || undefined : undefined), x: q.x, z: q.z, d: q.d === 1 && donebilir(kod) ? 1 : 0 };
        if (sigar(plan, y)) plan.yerler.push(y);
    }
    if (!plan.yerler.some(y => y.esya.kod === 'kokpit')) return null;
    const b = bagliYerler(plan);
    plan.yerler = plan.yerler.filter(y => b.has(y));
    return plan;
}
export const planOku = (h: unknown): GemiPlani | null => { const p = h as GemiPlani | null; return p && Array.isArray(p.yerler) ? planDenetle(String(p.ad ?? ''), p.yerler.map(y => ({ kod: y?.esya?.kod, renk: y?.esya?.renk, x: y?.x, z: y?.z, d: y?.d, sahip: y?.esya?.sahip }))) : null; };

/** "Ali'den": kesme işareti ve ünlü uyumu. */
export function adDan(ad: string): string {
    const k = ad.toLocaleLowerCase('tr'), u = [...k].reverse().find(c => 'aeıioöuü'.includes(c)) ?? 'e', s = k[k.length - 1];
    return `${ad}'${'fstkçşhp'.includes(s) ? 't' : 'd'}${'aıou'.includes(u) ? 'a' : 'e'}n`;
}
