// Hız barı: eylem panelinin üst satırı. Solda hız, sağda hedef; altında ince bar. Seni tutan yer, hız tavanının
// durduğu noktada küçük bir toptur; uzaklaştıkça sağa kayar. Yıldızlar arası sıçrama şarjı da aynı barda
// altın-enerji aşırı hızlanması olarak akar. Kutular bir kez kurulur, sonra yalnız değişen yazılır.

import { mesafeYaz } from '../../../shared/oyun/supercruise';
import { UC, hizOrani, hizYaz, type Tavan } from '../../../shared/oyun/ucus';
import { ikonSvg, type YerIkon } from './yerIkon';

export interface BarGirdi {
    hiz: number;
    tavan: Tavan;
    /** Hızı tutan gök cisminin rengi. */
    renk: string | null;
    hedef: { ikon: YerIkon; ad: string; uzak: number } | null;
    /** Rotadaki sıradaki yıldız ve kalan sıçrama. */
    sicrama: { ad: string; kalan: number } | null;
    /** Yıldızlar arası sıçrama hazırlık şarjı (null: yok). */
    sicramaSarj?: { oran: number; kalan: number; hedefAd: string } | null;
}

/** `dolgu` ve `tavan` barda 0..1; tavanı tutan yoksa null. */
export function barDurumu(d: BarGirdi): { dolgu: number; tavan: number | null; hiz: string; sag: string; sicrama: boolean } {
    if (d.sicramaSarj) {
        const oran = Math.max(0, Math.min(1, d.sicramaSarj.oran));
        return {
            dolgu: Math.pow(oran, 0.85),
            tavan: null,
            hiz: d.sicramaSarj.kalan > 0 ? `Sıçrama · ${Math.ceil(d.sicramaSarj.kalan)} sn` : 'Sıçrama',
            sag: `→ ${d.sicramaSarj.hedefAd}`,
            sicrama: true,
        };
    }
    const h = d.hedef, s = d.sicrama;
    return {
        dolgu: hizOrani(d.hiz),
        tavan: d.tavan.neden ? hizOrani(d.tavan.v) : null,
        hiz: hizYaz(d.hiz),
        sag: h ? `${h.ad} · ${mesafeYaz(h.uzak)}${d.hiz >= UC.ISIK ? ` · ${Math.round(h.uzak / d.hiz)} sn` : ''}`
            : s ? `J ${s.ad} · ${s.kalan} sıçrama` : '',
        sicrama: false,
    };
}

export class HizBari {
    readonly el = document.createElement('div');
    private hiz: HTMLElement;
    private sag: HTMLElement;
    private dolgu: HTMLElement;
    private tarali: HTMLElement;
    private top: HTMLElement;
    private topHtml = '';

    constructor() {
        this.el.className = 'hizbar';
        this.el.innerHTML = `<div class="hb-ust"><span class="hb-hiz"></span><span class="hb-sag"></span></div>
            <div class="hb-ray"><div class="hb-dolgu"></div><div class="hb-tavan"></div><div class="hb-top"></div><div class="hb-cizgi" style="left:${hizOrani(UC.ISIK) * 100}%"></div></div>`;
        const bul = (s: string) => this.el.querySelector<HTMLElement>(s)!;
        this.hiz = bul('.hb-hiz'); this.sag = bul('.hb-sag'); this.dolgu = bul('.hb-dolgu'); this.tarali = bul('.hb-tavan'); this.top = bul('.hb-top');
    }

    guncelle(d: BarGirdi): void {
        const b = barDurumu(d), neden = d.tavan.neden;
        if (this.hiz.textContent !== b.hiz) this.hiz.textContent = b.hiz;
        if (this.sag.textContent !== b.sag) this.sag.textContent = b.sag;
        this.el.classList.toggle('sicrama', b.sicrama);
        this.el.classList.toggle('isik', !b.sicrama && d.hiz >= UC.ISIK);
        this.dolgu.style.width = `${b.dolgu * 100}%`;
        this.tarali.hidden = this.top.hidden = b.tavan === null;
        if (b.tavan === null) return;
        this.tarali.style.left = this.top.style.left = `${b.tavan * 100}%`;
        this.top.className = `hb-top ${neden}`;
        this.top.style.setProperty('--govde', d.renk ?? '#a86a43');
        const html = neden === 'hedef' && d.hedef ? ikonSvg(d.hedef.ikon, 15) : '';
        if (html !== this.topHtml) this.top.innerHTML = this.topHtml = html;
    }
}
