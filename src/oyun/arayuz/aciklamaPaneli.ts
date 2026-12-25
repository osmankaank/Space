// Sağ tarafta sabit, titremeyen Açıklama Paneli (PoE 2 tarzı sakin eğitim).
// Tıklamada ya da hareket ederken asla değişmez; yalnız eğitim adımı değiştiğinde güncellenir.
// Tüm oyun terimleri burada sade ve anlaşılır Türkçeyle (ve Hız Barı için görsel şemayla) açıklanır.

export interface AciklamaMaddesi {
    baslik?: string;
    metin: string;
}

export interface AciklamaKarti {
    adim: string;
    ustBaslik: string;
    baslik: string;
    ozet: string;
    maddeler: readonly AciklamaMaddesi[];
    /** true iken Hız Barı görsel şeması (gökcismi solda vs sağda) gösterilir. */
    hizSemasi?: boolean;
}

/** Hız Barı görsel şeması: gökcismi çizginin solunda (ışık hızı kapalı) vs sağında (ışık hızı açık). */
export function hizBariSemasiHtml(): string {
    return `<div class="ap-sema" aria-label="Hız göstergesi açıklaması">
        <div class="ap-sema-satir kapali">
            <div class="ap-sema-etiket"><span class="ap-rozet kirmizi">SOLDA · KAPALI</span><span>Gezegene yakınsın</span></div>
            <svg viewBox="0 0 264 34" width="264" height="34" aria-hidden="true">
                <defs>
                    <linearGradient id="ap-mavi-1" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#2f9ee0"/><stop offset="100%" stop-color="#7fe0ff"/></linearGradient>
                </defs>
                <rect x="4" y="13" width="256" height="8" rx="4" fill="rgba(255,255,255,0.09)"/>
                <rect x="4" y="13" width="76" height="8" rx="4" fill="url(#ap-mavi-1)"/>
                <rect x="92" y="13" width="168" height="8" rx="3" fill="rgba(255,146,68,0.28)" stroke="rgba(255,156,78,0.55)" stroke-width="0.8" stroke-dasharray="4 3"/>
                <line x1="154" y1="6" x2="154" y2="28" stroke="#ffd86b" stroke-width="2"/>
                <text x="154" y="5" text-anchor="middle" fill="#ffd86b" font-size="7.5" font-weight="700">IŞIK HIZI</text>
                <circle cx="92" cy="17" r="7" fill="#c97942" stroke="#ffb87a" stroke-width="1.6"/>
                <circle cx="90" cy="15" r="2.2" fill="rgba(255,255,255,0.55)"/>
                <text x="92" y="33" text-anchor="middle" fill="#ffb87a" font-size="7.5">Gökcismi</text>
            </svg>
            <div class="ap-sema-not">Gökcismi çizginin solunda: ışık hızı kapalı.</div>
        </div>
        <div class="ap-sema-satir acik">
            <div class="ap-sema-etiket"><span class="ap-rozet yesil">SAĞDA · AÇIK</span><span>Yeterince uzaksın</span></div>
            <svg viewBox="0 0 264 34" width="264" height="34" aria-hidden="true">
                <defs>
                    <linearGradient id="ap-isik-2" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#2f9ee0"/><stop offset="60%" stop-color="#7fe0ff"/><stop offset="100%" stop-color="#ffe89e"/></linearGradient>
                </defs>
                <rect x="4" y="13" width="256" height="8" rx="4" fill="rgba(255,255,255,0.09)"/>
                <rect x="4" y="13" width="192" height="8" rx="4" fill="url(#ap-isik-2)"/>
                <line x1="154" y1="6" x2="154" y2="28" stroke="#ffd86b" stroke-width="2"/>
                <text x="154" y="5" text-anchor="middle" fill="#ffd86b" font-size="7.5" font-weight="700">IŞIK HIZI</text>
                <circle cx="222" cy="17" r="7" fill="#c97942" stroke="#ffb87a" stroke-width="1.6"/>
                <circle cx="220" cy="15" r="2.2" fill="rgba(255,255,255,0.55)"/>
                <text x="222" y="33" text-anchor="middle" fill="#9cf2b6" font-size="7.5">Gökcismi</text>
            </svg>
            <div class="ap-sema-not"><b>Shift</b>'e basılı tut, sarı çizgiyi geç.</div>
        </div>
        <div class="ap-sema-anahtar">
            <span><i class="sw mavi"></i>Anlık hız</span>
            <span><i class="sw sari"></i>Işık hızı</span>
            <span><i class="sw top"></i>Gökcismi</span>
        </div>
    </div>`;
}

/** Dersin nedeni; ne yapılacağını üstteki kart söyler. Nedeni kendiliğinden anlaşılan adımda panel açılmaz. */
const NEDEN: Record<string, Omit<AciklamaKarti, 'adim'>> = {
    izgara: {
        ustBaslik: 'NEDEN', baslik: 'Destekler dokununca çalışır', ozet: 'Kalkan ve Motor boş olan her kareye takılır. Destek parçası yalnız dokunduğu silahı güçlendirir.',
        maddeler: [{ baslik: 'Çoğaltıcı', metin: 'Dokunduğu silaha bir atış daha ekler.' }],
    },
    taktik: {
        ustBaslik: 'NEDEN', baslik: 'Ayakta kalmak', ozet: 'Kırmızı daire, patlayacak yeri gösterir. Dışına çık.',
        maddeler: [
            { baslik: 'V', metin: 'Seni kısa süre hızlandırır. Tam vurulurken basarsan darbeyi karşılar.' },
            { baslik: 'Arkadan vur', metin: 'Ağır düşman arkasından %35 fazla hasar alır.' },
        ],
    },
    hiz_bari: { ustBaslik: 'NEDEN', baslik: 'Işık hızı', ozet: 'Gezegenin yanında ışık hızına çıkılmaz. Önce uzaklaş.', maddeler: [], hizSemasi: true },
    damar: {
        ustBaslik: 'NEDEN', baslik: 'Zincir', ozet: 'Kırdığın kayanın komşusu parlar. Sönmeden onu kırarsan daha çok maden düşer.',
        maddeler: [{ baslik: 'Toplamak', metin: 'Düşen madenin yanından geç, kendiliğinden gelir.' }],
    },
    sicrama: {
        ustBaslik: 'NEDEN', baslik: 'Öz ne işe yarar', ozet: 'Yıldızdan yıldıza geçmek Öz harcar. Depon şu an dolu. Sistemin içinde uçmak bedava.', maddeler: [],
    },
};

/** Adımın "neden" kartı (saf, DOM'suz); yoksa null. */
export const aciklamaIcerigi = (adim: string): AciklamaKarti | null => (Object.prototype.hasOwnProperty.call(NEDEN, adim) ? { adim, ...NEDEN[adim] } : null);

export class AciklamaPaneli {
    readonly el: HTMLElement;
    private readonly baslikEl: HTMLElement;
    private readonly ustEl: HTMLElement;
    private readonly icerikEl: HTMLElement;
    private readonly gizleBtn: HTMLButtonElement;
    private daraltildi = false;
    private sonImza = '';

    constructor() {
        this.el = document.createElement('aside');
        this.el.className = 'aciklama-paneli';
        this.el.hidden = true;
        this.el.innerHTML = `<div class="ap-bas">
                <div class="ap-bas-yazi"><span class="ap-ust"></span><b class="ap-ad"></b></div>
                <button type="button" class="ap-gizle" title="Küçült / Aç">−</button>
            </div>
            <div class="ap-govde"></div>`;
        this.ustEl = this.el.querySelector('.ap-ust')!;
        this.baslikEl = this.el.querySelector('.ap-ad')!;
        this.icerikEl = this.el.querySelector('.ap-govde')!;
        this.gizleBtn = this.el.querySelector('.ap-gizle')!;
        this.gizleBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.daraltildi = !this.daraltildi;
            this.el.classList.toggle('dar', this.daraltildi);
            this.gizleBtn.textContent = this.daraltildi ? '+' : '−';
        });
        document.body.appendChild(this.el);
    }

    /** Yalnız adım veya şema değiştiğinde içeriği günceller (tıklamada/harekette asla titremez). */
    guncelle(kart: AciklamaKarti | null, gorunur: boolean): void {
        if (!kart || !gorunur) {
            this.el.hidden = true;
            return;
        }
        this.el.hidden = false;
        const imza = `${kart.adim}|${kart.ozet}`;
        if (imza === this.sonImza) return;
        this.sonImza = imza;
        this.ustEl.textContent = kart.ustBaslik;
        this.baslikEl.textContent = kart.baslik;
        const maddelerHtml = kart.maddeler.length
            ? `<ul class="ap-maddeler">${kart.maddeler.map(m =>
                `<li>${m.baslik ? `<b>${m.baslik}:</b> ` : ''}${m.metin}</li>`
            ).join('')}</ul>`
            : '';
        const semaHtml = kart.hizSemasi ? hizBariSemasiHtml() : '';
        this.icerikEl.innerHTML = `<p class="ap-ozet">${kart.ozet}</p>${semaHtml}${maddelerHtml}`;
    }
}
