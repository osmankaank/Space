// İstasyonun Borsa'sı (madenin fiyatı, çizgisi, alış satış) ve Pazar'ı (kaptanların ve pilotun ilanları). Fiyatları sunucu söyler;
// burada yalnız gösterilir ve niyet yollanır.

import type { Niyet } from '../../../shared/oyun/evren';
import type { Kayit } from '../../../shared/oyun/kayit';
import { MADENLER, MADEN_TURLERI, type MadenTur } from '../../../shared/oyun/maden';
import { parcaAdi, type Parca } from '../../../shared/oyun/parca';
import type { PiyasaPaketi } from '../../../shared/oyun/pazar';
import { ILAN_TAVAN, PAY, parcaDegeri, satilmaSansi } from '../../../shared/oyun/piyasa';
import { tas } from '../harita/panel';
import { centik, parcaKarti, parcaSirala, sayi } from './gemi';
import { ikon } from './ikonlar';

const ondalik = (v: number) => v.toLocaleString('tr-TR', { maximumFractionDigits: v < 20 ? 1 : 0 });

/** Son yarım saatin fiyat çizgisi. */
export function cizgiSvg(g: readonly number[], renk: string, en = 96, boy = 26): string {
    if (g.length < 2) return `<svg width="${en}" height="${boy}"></svg>`;
    const mn = Math.min(...g), mx = Math.max(...g), f = Math.max(mx - mn, mx * 0.06), y = (v: number) => boy - 3 - (v - mn) / f * (boy - 6);
    const d = g.map((v, i) => `${i ? 'L' : 'M'}${(i / (g.length - 1) * (en - 4) + 2).toFixed(1)} ${y(v).toFixed(1)}`).join('');
    return `<svg width="${en}" height="${boy}" aria-hidden="true"><path d="${d}L${en - 2} ${boy}L2 ${boy}Z" fill="${renk}" fill-opacity=".1"/><path d="${d}" fill="none" stroke="${renk}" stroke-width="1.6" stroke-linejoin="round"/><circle cx="${en - 2}" cy="${y(g[g.length - 1]).toFixed(1)}" r="2.2" fill="${renk}"/></svg>`;
}

export function borsaHtml(p: PiyasaPaketi, k: Kayit, kredi: number): string {
    return `${p.haber.length ? `<div class="bs-haber">${p.haber.slice(0, 3).map(h => `<span class="${h.burasi ? 'burasi' : ''}">${h.metin}</span>`).join('')}</div>` : ''}
        <div class="bs-liste">${MADEN_TURLERI.map(m => {
            const { f, o, g } = p.m[m], var_ = k.maden[m], ilk = g[0] ?? f, fark = (f / ilk - 1) * 100, ad = MADENLER[m].ad;
            const dugme = (adet: number, yazi: string) => {
                const n = Math.abs(adet), tutar = f * n * (adet > 0 ? 1 + PAY : 1 - PAY), kapali = adet > 0 ? kredi < tutar : var_ < n;
                return `<button class="bs-d" data-borsa="${m}|${adet}" ${kapali || !n ? 'disabled' : ''} title="${adet > 0 ? 'Al' : 'Sat'}: ${n} ${ad}, yaklaşık ${sayi(tutar)} Kredi">${yazi}</button>`;
            };
            return `<div class="bs-satir">${tas(m, 24)}<div class="bs-ad"><b>${ad}</b><small>${var_ ? `sende ${sayi(var_)}` : MADENLER[m].is}</small></div>
                ${cizgiSvg(g, MADENLER[m].renk)}
                <div class="bs-fiyat"><b>${ondalik(f)}</b><small class="${fark > 3 ? 'artti' : fark < -3 ? 'dustu' : ''}">${fark > 3 ? '▲' : fark < -3 ? '▼' : ''} %${Math.abs(fark).toFixed(0)}</small></div>
                <span class="bs-stok" title="${o < 0.6 ? 'Az kaldı' : o > 1.4 ? 'Bol' : 'Olağan'}"><i style="height:${Math.round(Math.min(1, o / 2) * 100)}%"></i></span>
                <div class="bs-tus"><span>Sat</span>${dugme(-1, '1')}${dugme(-10, '10')}${dugme(-Math.min(var_, 500), 'Hepsi')}</div><div class="bs-tus al"><span>Al</span>${dugme(1, '1')}${dugme(10, '10')}</div></div>`;
        }).join('')}</div>`;
}

/** Satılma hızının sözü. */
const hiz = (istenen: number, deger: number): string => { const s = satilmaSansi(istenen, deger); return s >= 0.2 ? 'Birkaç dakikada gider' : s >= 0.05 ? 'Bir süre bekler' : s > 0.004 ? 'Zor satılır' : 'Kimse bu fiyata almaz'; };

export class Pazar {
    private secili: string | null = null;
    private maden: MadenTur | null = null;
    private adet = 0;

    constructor(private b: { niyet: (n: Niyet) => void; yenile: () => void }) {}

    html(p: PiyasaPaketi, k: Kayit): string {
        const takili = new Set(k.izgara.map(z => z.p)), ambar = k.parcalar.filter(q => !takili.has(q.id)).sort(parcaSirala), benim = k.ilanlar ?? [];
        const fiyatYaz = (m: MadenTur, n: number) => `${tas(m, 17)}<b>${sayi(n)}</b>`;
        const kart = (q: Parca, alt: string, ust = '') => `<div class="pz-kart n${q.n}"><div class="pz-ust">${ikon(q.tur, 26)}<span><b>${parcaAdi(q)}</b>${centik(q.n)}</span>${ust}</div>${alt}</div>`;
        const s = ambar.find(q => q.id === this.secili);
        if (!s) this.secili = null;
        const ver = s ? (() => {
            const deger = parcaDegeri(s), m = this.maden ??= MADEN_TURLERI.reduce((a, q) => (Math.abs(deger / p.m[q].f - 12) < Math.abs(deger / p.m[a].f - 12) ? q : a)), oneri = Math.max(1, Math.round(deger / p.m[m].f));
            if (this.adet < 1) this.adet = oneri;
            return `<div class="pz-ver"><div class="pz-ver-kart">${parcaKarti(s, null)}</div><div class="pz-ver-sag">
                <div class="pz-madenler">${MADEN_TURLERI.map(q => `<button class="${q === m ? 'a' : ''}" data-pz-maden="${q}" title="${MADENLER[q].ad}">${tas(q, 20)}</button>`).join('')}</div>
                <div class="pz-adet"><button data-pz-adet="-10">−10</button><button data-pz-adet="-1">−</button><strong>${fiyatYaz(m, this.adet)}</strong><button data-pz-adet="1">+</button><button data-pz-adet="10">+10</button></div>
                <div class="kucuk soluk">${hiz(this.adet * p.m[m].f, deger)} · emsali ${sayi(oneri)}</div>
                <div class="satir"><button class="dugme kucuk-d" data-pz-koy ${benim.length >= ILAN_TAVAN ? 'disabled' : ''}>İlana koy</button><button class="dugme ikincil kucuk-d" data-pz-vazgec>Vazgeç</button></div></div></div>`;
        })() : `<div class="pz-ambar">${ambar.map(q => `<button class="gp-tas n${q.n}${q.essiz ? ' essiz' : ''}" data-pz-sec="${q.id}" title="${parcaAdi(q)}">${ikon(q.tur, 20)}</button>`).join('') || '<span class="kucuk soluk">Ambar boş</span>'}</div>`;
        return `<div class="etiket-k">Kaptanların ilanları</div>
            <div class="pz-liste">${p.ilan.map(i => kart(i.parca, `<div class="kucuk soluk">${i.satici}${i.parca.zar ? ` · verim %${i.parca.zar}` : ''}</div>`,
                `<button class="pz-al" data-pz-al="${i.id}" ${k.maden[i.maden] < i.adet ? 'disabled' : ''} title="${sayi(i.adet)} ${MADENLER[i.maden].ad}, sende ${sayi(k.maden[i.maden])}">${fiyatYaz(i.maden, i.adet)}</button>`)).join('')}</div>
            <div class="etiket-k">Senin ilanların · ${benim.length} / ${ILAN_TAVAN}</div>
            ${benim.length ? `<div class="pz-liste">${benim.map((q, i) => kart(q.parca, `<div class="kucuk soluk">${hiz(q.adet * p.m[q.maden].f, parcaDegeri(q.parca))}</div>`, `<button class="pz-al" data-pz-geri="${i}" title="İlanı geri çek">${fiyatYaz(q.maden, q.adet)} ×</button>`)).join('')}</div>` : ''}
            <div class="kucuk soluk pz-soz">${s ? '' : 'İlana koymak için ambardan bir parça seç. Sen yokken de satılır.'}</div>${ver}`;
    }

    bagla(g: HTMLElement): void {
        const her = (ad: string, f: (v: string) => void) => g.querySelectorAll<HTMLElement>(`[data-${ad}]`).forEach(x => { x.onclick = () => f(x.getAttribute(`data-${ad}`)!); });
        her('borsa', v => { const [m, n] = v.split('|'); this.b.niyet({ t: 'borsa', m: m as MadenTur, adet: Number(n) }); });
        her('pz-al', v => this.b.niyet({ t: 'ilanAl', id: Number(v) }));
        her('pz-geri', v => this.b.niyet({ t: 'ilanGeri', i: Number(v) }));
        her('pz-sec', v => { this.secili = v; this.maden = null; this.adet = 0; this.b.yenile(); });
        her('pz-maden', v => { this.maden = v as MadenTur; this.adet = 0; this.b.yenile(); });
        her('pz-adet', v => { this.adet = Math.max(1, Math.min(9_999, this.adet + Number(v))); this.b.yenile(); });
        her('pz-vazgec', () => { this.secili = null; this.b.yenile(); });
        her('pz-koy', () => { if (this.secili && this.maden) this.b.niyet({ t: 'ilanVer', p: this.secili, m: this.maden, adet: this.adet }); this.secili = null; });
    }
}
