// Takas penceresi: solda verdiklerin, sağda onun verdikleri, altta ambarın. Karşı taraf bir şeyi değiştirince o satır
// iki saniye altın yanar ve Onayla o sürede basılmaz: son anda değişeni görmeden onay verilemez.

import type { Niyet } from '../../../shared/oyun/evren';
import { HALKALAR, type HalkaParca } from '../../../shared/oyun/halka';
import type { Kayit } from '../../../shared/oyun/kayit';
import { MADENLER, MADEN_TURLERI, type MadenTur } from '../../../shared/oyun/maden';
import { TURLER, parcaAdi, type Parca } from '../../../shared/oyun/parca';
import { TAKAS_PARCA, type TakasPaketi, type TakasYani, type Teklif } from '../../../shared/oyun/takas';
import { tas } from '../harita/panel';
import { centik, parcaKarti, parcaSirala, sayi } from './gemi';
import { ikon } from './ikonlar';

/** Değişen satırların anahtarları: `p:` parça, `h:` Halka, `m:` maden, `kredi`. */
export function teklifFarki(once: TakasYani, simdi: TakasYani): string[] {
    const ayri = (a: readonly { id: string }[], b: readonly { id: string }[], on: string) => [...a, ...b].filter(x => a.some(q => q.id === x.id) !== b.some(q => q.id === x.id)).map(x => on + x.id);
    return [
        ...ayri(once.parcalar, simdi.parcalar, 'p:'), ...ayri(once.halkalar, simdi.halkalar, 'h:'),
        ...MADEN_TURLERI.filter(m => (once.maden[m] ?? 0) !== (simdi.maden[m] ?? 0)).map(m => `m:${m}`),
        ...(once.kredi !== simdi.kredi ? ['kredi'] : []),
    ];
}

const esc = (s: string) => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const teklifi = (y: TakasYani): Teklif => ({ parcalar: y.parcalar.map(p => p.id), halkalar: y.halkalar.map(h => h.id), maden: { ...y.maden }, kredi: y.kredi });

export class TakasPenceresi {
    private el: HTMLElement | null = null;
    private p: TakasPaketi | null = null;
    private kilitBitis = 0;
    /** Karşı tarafın son değiştirdikleri; çıkardığı satır iki saniye üstü çizili durur. */
    private fark = new Set<string>();
    private onceki: TakasYani | null = null;
    /** Yeniden çizilirken odaktaki kutu kaybolur: bu bir yazma bitişi değildir. */
    private ciziyor = false;

    private cikar: (() => void) | null = null;

    constructor(private b: { kok(): HTMLElement; kayit(): Kayit | null; niyet(n: Niyet): void; katman(kapat: () => void): () => void }) {}

    get acik(): boolean { return !!this.el; }

    paket(p: TakasPaketi): void {
        if (!p.k) { this.kapat(); return; }
        const eski = this.p?.k?.[1] ?? null;
        this.p = p;
        this.kilitBitis = performance.now() + p.kilit * 1000;
        const fark = eski ? teklifFarki(eski, p.k[1]) : [];
        if (fark.length) { this.fark = new Set(fark); this.onceki = eski; }
        if (p.kilit > 0) setTimeout(() => this.ciz(), p.kilit * 1000 + 30);
        this.ciz();
    }

    private kapat(): void { this.el?.remove(); this.el = null; this.p = null; this.cikar?.(); this.cikar = null; }

    /** Ambar değişti (ben paketi). */
    tazele(): void { if (this.el) this.ciz(); }

    private yolla(degis: (t: Teklif) => void): void {
        const t = teklifi(this.p!.k![0]);
        degis(t);
        this.b.niyet({ t: 'takas', is: 'teklif', teklif: t });
    }

    private ciz(): void {
        const k = this.b.kayit(), p = this.p;
        if (!p?.k || !k) return;
        if (!this.el) {
            this.el = document.createElement('div');
            this.el.className = 'incele-ortu';
            this.b.kok().appendChild(this.el);
            this.cikar = this.b.katman(() => { this.cikar = null; this.b.niyet({ t: 'takas', is: 'iptal' }); this.kapat(); });
        }
        const [ben, o] = p.k, kilitli = performance.now() < this.kilitBitis - 5;
        if (!kilitli) { this.fark.clear(); this.onceki = null; }
        const parca = (x: Parca, veri: string, sinif = '') => `<button class="ocak-oge n${x.n}${x.essiz ? ' essiz' : ''} ${sinif}" ${veri} data-kart="${x.id}">${ikon(x.tur, 16)}<span class="ad">${parcaAdi(x)}${x.kalite ? ` +${x.kalite}` : ''}</span>${centik(x.n)}<span class="ara"></span>${x.zar ? `<span class="kucuk soluk">%${x.zar}</span>` : ''}</button>`;
        const halka = (x: HalkaParca, veri: string, sinif = '') => `<button class="ocak-oge ${sinif}" ${veri}>${ikon('halka', 16)}<span class="ad">${HALKALAR[x.tur].ad}</span><span class="ara"></span><span class="kucuk soluk">${x.dolu.toFixed(0)} Öz</span></button>`;
        const yandi = (a: string) => (this.fark.has(a) ? 'degisti' : '');
        const satirlar = (y: TakasYani, benim: boolean) => {
            const l = [
                ...y.parcalar.map(x => parca(x, benim ? `data-cikar="${x.id}"` : 'disabled', benim ? '' : yandi(`p:${x.id}`))),
                ...y.halkalar.map(x => halka(x, benim ? `data-hcikar="${x.id}"` : 'disabled', benim ? '' : yandi(`h:${x.id}`))),
                ...(benim ? [] : [
                    ...(this.onceki?.parcalar ?? []).filter(x => !y.parcalar.some(q => q.id === x.id)).map(x => parca(x, 'disabled', 'degisti gitti')),
                    ...(this.onceki?.halkalar ?? []).filter(x => !y.halkalar.some(q => q.id === x.id)).map(x => halka(x, 'disabled', 'degisti gitti')),
                    ...MADEN_TURLERI.filter(m => y.maden[m] || this.fark.has(`m:${m}`)).map(m => `<div class="takas-sayi ${yandi(`m:${m}`)}">${tas(m, 16)}<span>${MADENLER[m].ad}</span><b>${sayi(y.maden[m] ?? 0)}</b></div>`),
                    ...(y.kredi || this.fark.has('kredi') ? [`<div class="takas-sayi ${yandi('kredi')}">${ikon('kredi', 16)}<span>Kredi</span><b>${sayi(y.kredi)}</b></div>`] : []),
                ]),
            ];
            return l.join('') || (benim ? '' : '<div class="kucuk soluk">Henüz bir şey koymadı.</div>');
        };
        const girdi = (g: string, ic: string, ad: string, deger: number, ust: number) => `<label class="takas-sayi${ust ? '' : ' soluk'}">${ic}<span>${ad} <small class="soluk">/ ${sayi(ust)}</small></span><input type="number" min="0" max="${ust}" step="1" value="${deger}" data-say="${g}" ${ust ? '' : 'disabled'}></label>`;
        const takili = new Set(k.izgara.map(z => z.p)), koydu = new Set([...ben.parcalar, ...ben.halkalar].map(x => x.id));
        const ambar = k.parcalar.filter(x => !takili.has(x.id) && !koydu.has(x.id)).sort(parcaSirala), halkalar = k.halkalar.filter(h => !k.takiliHalkalar.includes(h.id) && !koydu.has(h.id)), dolu = ben.parcalar.length >= TAKAS_PARCA;
        const html = `<div class="incele-kutu takas-kutu">
            <div class="satir" style="margin-bottom:8px"><b>${esc(o.ad)} ile takas</b><span class="ara"></span><button class="dugme ikincil kucuk-d" data-iptal aria-label="Takası kapat">×</button></div>
            <div class="takas-iki">
                <section><h4>Sen veriyorsun ${ben.onay ? '<span class="iyi">✓</span>' : ''}</h4><div class="takas-liste">${satirlar(ben, true)}</div>
                    <div class="takas-sayilar">${MADEN_TURLERI.filter(m => k.maden[m]).map(m => girdi(m, tas(m, 16), MADENLER[m].ad, ben.maden[m] ?? 0, k.maden[m])).join('')}${girdi('kredi', ikon('kredi', 16), 'Kredi', ben.kredi, k.kredi)}</div></section>
                <section><h4>${esc(o.ad)} veriyor ${o.onay ? '<span class="iyi">✓ onayladı</span>' : ''}</h4><div class="takas-liste">${satirlar(o, false)}</div></section>
            </div>
            <div class="ocak-grup-baslik">Ambarın${dolu ? ` · en çok ${TAKAS_PARCA} parça` : ''}</div>
            <div class="takas-ambar">${halkalar.map(h => halka(h, `data-hekle="${h.id}"`)).join('')}${ambar.map(x => parca(x, `data-ekle="${x.id}"${dolu ? ' disabled' : ''}`)).join('') || (halkalar.length ? '' : '<span class="kucuk soluk">Takılı olmayan parçan yok.</span>')}</div>
            <div class="satir" style="margin-top:10px"><span class="kucuk soluk">${kilitli ? 'Teklif değişti, bak.' : ''}</span><span class="ara"></span>
                <button class="dugme" data-onay ${ben.onay || kilitli ? 'disabled' : ''}>${ben.onay ? `Bekleniyor: ${esc(o.ad)}` : 'Onayla'}</button></div>
            <div class="takas-ipucu" hidden></div></div>`;
        // Yazılmakta olan sayı, karşı taraf değiştirince silinmesin
        const odak = document.activeElement as HTMLInputElement | null, yazilan = odak && this.el.contains(odak) && odak.dataset.say ? [odak.dataset.say, odak.value] : null;
        const kay = this.el.querySelector('.takas-ambar')?.scrollTop ?? 0;
        this.ciziyor = true;
        this.el.innerHTML = html;
        this.ciziyor = false;
        this.el.querySelector('.takas-ambar')!.scrollTop = kay;
        this.bagla([...k.parcalar, ...o.parcalar, ...(this.onceki?.parcalar ?? [])]);
        if (yazilan) { const i = this.el.querySelector<HTMLInputElement>(`[data-say="${yazilan[0]}"]`); if (i) { i.value = yazilan[1]; i.focus(); } }
    }

    private bagla(bilinen: readonly Parca[]): void {
        const el = this.el!, her = (ad: string, fn: (v: string) => void) => el.querySelectorAll<HTMLElement>(`[data-${ad}]`).forEach(x => { x.onclick = () => fn(x.getAttribute(`data-${ad}`)!); });
        her('ekle', id => this.yolla(t => t.parcalar.push(id)));
        her('cikar', id => this.yolla(t => { t.parcalar = t.parcalar.filter(x => x !== id); }));
        her('hekle', id => this.yolla(t => t.halkalar.push(id)));
        her('hcikar', id => this.yolla(t => { t.halkalar = t.halkalar.filter(x => x !== id); }));
        her('iptal', () => { this.b.niyet({ t: 'takas', is: 'iptal' }); this.kapat(); });
        her('onay', () => this.b.niyet({ t: 'takas', is: 'onay', surum: this.p!.surum }));
        el.querySelectorAll<HTMLInputElement>('[data-say]').forEach(i => {
            i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') i.blur(); };   // yazarken oyun tuşları çalışmasın
            i.onblur = () => {
                const ben = this.p?.k?.[0], v = Math.max(0, Math.min(Number(i.max), Math.floor(Number(i.value) || 0))), g = i.dataset.say!;
                if (this.ciziyor || !ben || v === (g === 'kredi' ? ben.kredi : ben.maden[g as MadenTur] ?? 0)) return;
                this.yolla(t => { if (g === 'kredi') t.kredi = v; else t.maden[g as MadenTur] = v; });
            };
        });
        const ipucu = el.querySelector<HTMLElement>('.takas-ipucu')!, kutu = el.querySelector<HTMLElement>('.takas-kutu')!;
        el.querySelectorAll<HTMLElement>('[data-kart]').forEach(x => {
            x.onmouseenter = () => {
                const p = bilinen.find(q => q.id === x.dataset.kart && TURLER[q.tur]);
                if (!p) return;
                ipucu.innerHTML = parcaKarti(p, null);
                ipucu.hidden = false;
                ipucu.style.top = `${Math.min(kutu.clientHeight - ipucu.offsetHeight - 8, Math.max(8, x.getBoundingClientRect().top - kutu.getBoundingClientRect().top))}px`;
            };
            x.onmouseleave = () => { ipucu.hidden = true; };
        });
    }
}
