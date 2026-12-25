// Hız barı: eylem panelinin üst satırı. Solda hız, sağda hedef; altında ince bar. Seni tutan yer, hız tavanının
// durduğu noktada küçük bir toptur; uzaklaştıkça sağa kayar. Sıçramada aynı bar önce şarjı, tünelde yolu gösterir:
// süre sunucudan gelir, bar kendi saatinde her karede akar. Kutular bir kez kurulur, sonra yalnız değişen yazılır.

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
    /** Sıçrama: önce şarj, sonra tünel (null: yok). Süreler saniye. */
    yolculuk?: { kalan: number; toplam: number; nereden: string; nereye: string; tunel: boolean } | null;
}

/** `dolgu` ve `tavan` barda 0..1; tavanı tutan yoksa null. */
export function barDurumu(d: BarGirdi): { dolgu: number; tavan: number | null; hiz: string; sag: string; sicrama: boolean } {
    const y = d.yolculuk;
    if (y) {
        const sn = y.kalan > 0 ? `${Math.ceil(y.kalan)} sn` : '';
        return {
            dolgu: Math.max(0, Math.min(1, 1 - y.kalan / Math.max(0.1, y.toplam))), tavan: null, sicrama: true,
            hiz: y.tunel ? `${y.nereden} → ${y.nereye}` : 'Sıçrama hazırlanıyor', sag: y.tunel ? sn : `${y.nereye} · ${sn}`,
        };
    }
    const h = d.hedef, s = d.sicrama;
    return {
        dolgu: hizOrani(d.hiz),
        tavan: d.tavan.neden ? hizOrani(d.tavan.v) : null,
        hiz: hizYaz(d.hiz),
        sag: h ? `${h.ad} · ${mesafeYaz(h.uzak)}${d.hiz >= UC.ISIK ? ` · ${Math.round(h.uzak / d.hiz)} sn` : ''}`
            : s ? `J ${s.ad} · ${s.kalan} durak` : '',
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
    private uc: HTMLElement;
    private girdi: BarGirdi | null = null;
    private kalan = 0;
    private oran = 0;
    private en = 0;

    constructor() {
        this.el.className = 'hizbar';
        this.el.innerHTML = `<div class="hb-ust"><span class="hb-hiz"></span><span class="hb-sag"></span></div>
            <div class="hb-ray"><div class="hb-kanal"><div class="hb-dolgu"></div></div><div class="hb-uc"></div><div class="hb-tavan"></div><div class="hb-top"></div><div class="hb-cizgi" style="left:${hizOrani(UC.ISIK) * 100}%"></div></div>`;
        const bul = (s: string) => this.el.querySelector<HTMLElement>(s)!;
        this.hiz = bul('.hb-hiz'); this.sag = bul('.hb-sag'); this.dolgu = bul('.hb-dolgu'); this.tarali = bul('.hb-tavan'); this.top = bul('.hb-top'); this.uc = bul('.hb-uc');
    }

    guncelle(d: BarGirdi): void {
        const once = this.girdi?.yolculuk, y = d.yolculuk;
        // Sunucunun yuvarlanmış süresi yalnız kayınca alınır; arada bar kendi saatinde akar
        if (y && (!once || once.tunel !== y.tunel || Math.abs(this.kalan - y.kalan) > 0.4)) { this.kalan = y.kalan; if (!once || once.tunel !== y.tunel) this.oran = 0; }
        this.girdi = d;
        this.en = this.dolgu.parentElement!.offsetWidth;
        const b = barDurumu(y ? { ...d, yolculuk: { ...y, kalan: this.kalan } } : d), neden = d.tavan.neden;
        if (this.hiz.textContent !== b.hiz) this.hiz.textContent = b.hiz;
        if (this.sag.textContent !== b.sag) this.sag.textContent = b.sag;
        this.el.classList.toggle('sicrama', b.sicrama);
        this.el.classList.toggle('tunel', !!y?.tunel);
        this.el.classList.toggle('isik', !b.sicrama && d.hiz >= UC.ISIK);
        this.tarali.hidden = this.top.hidden = b.tavan === null;
        if (b.tavan === null) return;
        this.tarali.style.left = this.top.style.left = `${b.tavan * 100}%`;
        this.top.className = `hb-top ${neden}`;
        this.top.style.setProperty('--govde', d.renk ?? '#a86a43');
        const html = neden === 'hedef' && d.hedef ? ikonSvg(d.hedef.ikon, 15) : '';
        if (html !== this.topHtml) this.top.innerHTML = this.topHtml = html;
    }

    /** Her karede: dolgu ve ucu kayar, yerleşim yeniden hesaplanmaz. */
    kare(dt: number): void {
        const d = this.girdi;
        if (!d) return;
        const y = d.yolculuk;
        if (y) this.kalan = Math.max(0, this.kalan - dt);
        const hedef = y ? 1 - this.kalan / Math.max(0.1, y.toplam) : barDurumu(d).dolgu;
        this.oran += (hedef - this.oran) * (1 - Math.exp(-(y ? 20 : 12) * dt));
        this.dolgu.style.transform = `translateX(${(this.oran - 1) * 100}%)`;
        this.uc.style.transform = `translateX(${this.oran * this.en}px)`;
    }
}
