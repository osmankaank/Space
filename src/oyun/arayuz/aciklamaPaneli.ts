// Sağ tarafta sabit, titremeyen Açıklama Paneli (PoE 2 tarzı sakin eğitim).
// Tıklamada ya da hareket ederken asla değişmez; yalnız eğitim adımı değiştiğinde güncellenir.
// Tüm oyun terimleri burada sade ve anlaşılır Türkçeyle (ve Hız Barı için görsel şemayla) açıklanır.

import type { Sema } from '../kontroller';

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
            <div class="ap-sema-etiket"><span class="ap-rozet kirmizi">SOLDA · KAPALI</span><span>Gökcismi çizginin solunda</span></div>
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
            <div class="ap-sema-not">Gezegene yakınsın. Çizgili alan hızını kısıtlar, ışık hızına çıkamazsın — önce biraz uzaklaş.</div>
        </div>
        <div class="ap-sema-satir acik">
            <div class="ap-sema-etiket"><span class="ap-rozet yesil">SAĞDA · AÇIK</span><span>Gökcismi çizginin sağında</span></div>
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
            <div class="ap-sema-not">Yeterince uzaksın! <b>Shift</b>'e basılı tut, sarı çizgiyi geçince ışık hızı yolculuğu başlar.</div>
        </div>
        <div class="ap-sema-anahtar">
            <span><i class="sw mavi"></i>Anlık hız</span>
            <span><i class="sw sari"></i>Işık hızı çizgisi (1c)</span>
            <span><i class="sw top"></i>Gökcismi</span>
        </div>
    </div>`;
}

/** Her eğitim adımı için sakin, sade Türkçe açıklama içeriği (saf, DOM'suz). */
export function aciklamaIcerigi(adim: string, sema: Sema): AciklamaKarti | null {
    const hareket = sema === 'wasd' ? 'W, A, S, D tuşlarıyla' : 'Sol tıkla';
    switch (adim) {
        case 'uyanis':
            return {
                adim, ustBaslik: 'BÖLGE 1 · UÇUŞ', baslik: 'Gemiyi Yönetme',
                ozet: `${hareket} gemiyi hareket ettir ve çevreyi tanı.`,
                maddeler: [
                    { baslik: 'Hareket', metin: sema === 'wasd' ? 'W, A, S, D ile istediğin yöne uçabilirsin.' : 'Gitmek istediğin yere sol tıkla veya basılı tut.' },
                    { baslik: 'Sakin Uzay', metin: 'Çevredeki başıboş gemiler sen vurmadıkça saldırmaz.' },
                ],
            };
        case 'kamera':
            return {
                adim, ustBaslik: 'BÖLGE 1 · GÖRÜŞ', baslik: 'Kamera Mesafesi',
                ozet: 'Fare tekerleğini ileri-geri çevirerek görüş açını ayarla.',
                maddeler: [
                    { baslik: 'Yakın / Uzak', metin: 'Çatışmada çevreyi görmek için uzaklaşabilir, gemiyi yakından inceleyebilirsin.' },
                ],
            };
        case 'ilk_temas':
            return {
                adim, ustBaslik: 'BÖLGE 1 · SAVAŞ', baslik: 'Hedef Seçme ve Ateş',
                ozet: 'Öndeki iki düşmanı yenerek ilerle.',
                maddeler: [
                    { baslik: 'Hedef Seç', metin: 'Bir düşmanın üstüne Sol Tık yap.' },
                    { baslik: 'Ateş Et', metin: 'Boşluk tuşuna basınca lazerlerin sürekli ateş eder.' },
                    { baslik: 'Kaçınma', metin: 'Düşman mermilerinden yana kayarak hasar almadan kurtulabilirsin.' },
                ],
            };
        case 'enkaz':
            return {
                adim, ustBaslik: 'BÖLGE 2 · KEŞİF', baslik: 'Kervan Enkazı',
                ozet: 'Ekrandaki yön işaretini izleyip ilerideki gemi enkazına yaklaş.',
                maddeler: [
                    { baslik: 'Kurtarma', metin: 'Enkazın yanına varınca gemine takabileceğin 3 yeni parça alacaksın.' },
                ],
            };
        case 'izgara':
            return {
                adim, ustBaslik: 'BÖLGE 2 · EKİPMAN', baslik: 'Gemi Izgarası ve Yuvalar',
                ozet: 'G tuşuyla Gemi penceresini aç ve sarı ile parlayan yerlere yeni parçaları sürükle.',
                maddeler: [
                    { baslik: 'Renkli Yuvalar', metin: 'Mavi K kareleri Kalkan, yeşil M kareleri Motor içindir. Doğru yuvaya konulan parça +%20 daha güçlü olur; yanlış yuvada −%20 zayıflar.' },
                    { baslik: 'Destek Parçası', metin: 'Çoğaltıcı gibi tek karelik destekler, kenarıyla dokunduğu silahlara ekstra atış veya güç ekler.' },
                    { baslik: 'Döndürme', metin: 'Bir parçayı sürüklerken R tuşu veya Sağ Tık ile döndürebilirsin.' },
                ],
            };
        case 'taktik':
            return {
                adim, ustBaslik: 'BÖLGE 2 · ÇATIŞMA', baslik: 'Savaş İpuçları',
                ozet: 'İki düşman dalgasını istediğin gibi yen. Aşağıdaki teknikler işini çok kolaylaştırır:',
                maddeler: [
                    { baslik: 'Roket (Q)', metin: 'Seçili düşmana güçlü ve alan hasarlı roket fırlatır.' },
                    { baslik: 'Kırmızı Alanlar', metin: 'Yerde beliren kırmızı daire patlamadan dışına çık.' },
                    { baslik: 'Savunma Yeteneği (V)', metin: 'Kısa süreli hız verir; tam darbe alırken basarsan saldırıyı karşılar ve kalkan yeniler.' },
                    { baslik: 'Arkadan Vuruş', metin: 'Büyük ve ağır düşmanların arkasına geçip vurursan %35 ek hasar verirsin.' },
                ],
            };
        case 'hiz_bari':
            return {
                adim, ustBaslik: 'BÖLGE 3 · YOLCULUK', baslik: 'Hız Göstergesi ve Işık Hızı',
                ozet: 'Alttaki Hız Göstergesi ne kadar hızlı gidebileceğini ve ışık hızına çıkıp çıkamayacağını gösterir.',
                maddeler: [],
                hizSemasi: true,
            };
        case 'harita':
            return {
                adim, ustBaslik: 'BÖLGE 3 · HARİTA', baslik: 'Sistem Haritası ve Otomatik Uçuş',
                ozet: 'Uzak noktalara tek tek yön vermeden otomatik uçabilirsin.',
                maddeler: [
                    { baslik: 'Haritayı Aç (Tab)', metin: 'Tab ile sistem haritasını aç, fare tekerleğiyle yakınlaş ve Kızıl Asteroit Kuşağı\'na tıkla.' },
                    { baslik: 'Otomatik Uçuş (Shift)', metin: 'Hedef seçiliyken yön tuşuna basmadan Shift\'e basılı tut: gemin hedefe uçar ve yaklaşınca kendiliğinden yavaşlar.' },
                ],
            };
        case 'damar':
            return {
                adim, ustBaslik: 'BÖLGE 4 · MADENCİLİK', baslik: 'Maden Damarı ve Zincir',
                ozet: 'Asteroit kuşağındaki yakut kristallerini kırarak maden topla.',
                maddeler: [
                    { baslik: 'Parlayan Komşu', metin: 'Bir kristali kırdığında yakındaki komşu kristal parlar.' },
                    { baslik: 'Zincir Bonusu', metin: 'Parlayan kristalleri sönmeden art arda kırarsan zincir büyür ve daha fazla Yakut düşer.' },
                ],
            };
        case 'cekirdek':
            return {
                adim, ustBaslik: 'BÖLGE 5 · FİNAL', baslik: 'Kırık Çekirdek\'e Yolculuk',
                ozet: 'Sistemin çıkış kapısını açacak enerji çekirdeğine doğru uç.',
                maddeler: [
                    { baslik: 'Rota', metin: 'Tab ile haritayı açıp Kırık Çekirdek\'i seç, sonra Shift\'e basılı tutarak oraya uç.' },
                ],
            };
        case 'bekci':
            return {
                adim, ustBaslik: 'BÖLGE 5 · BAŞ DÜŞMAN', baslik: 'Sistem Bekçisi',
                ozet: 'Sistem Bekçisi\'ni yen ve düşürdüğü yeni silahı topla.',
                maddeler: [
                    { baslik: 'İkinci Aşama', metin: 'Canı yarıya indiğinde yardımcı gemiler çağırır.' },
                    { baslik: 'Garantili Ödül', metin: 'Yenildiğinde yere Sektirici özellikli Yıldırım silahı düşer; üstünden geçerek al.' },
                ],
            };
        case 'ikinci_silah':
            return {
                adim, ustBaslik: 'BÖLGE 5 · YENİ SİLAH', baslik: 'Yıldırım ve Sektirici',
                ozet: 'Kazandığın Yıldırım silahını gemiye tak ve hedef üzerinde dene.',
                maddeler: [
                    { baslik: 'Gömülü Sektirici', metin: 'Bu silahın içinde Sektirici yerleşik gelir: şimşek vurduğu düşmandan yakındakilere seker.' },
                    { baslik: 'Yerleştirme', metin: 'G ile Gemi penceresini açıp Yıldırım\'ı sarı ile işaretli 4 karelik şekle bırak.' },
                ],
            };
        case 'sicrama':
            return {
                adim, ustBaslik: 'YILDIZLAR ARASI', baslik: 'İlk Yıldız Sıçraması',
                ozet: 'Gemindeki Sıçrama Halkası doldu — artık başka bir yıldız sistemine geçebilirsin.',
                maddeler: [
                    { baslik: 'Öz Yakıtı', metin: 'Yıldızlar arası sıçrama Öz yakıtı harcar; sistem içi ışık hızı ise ücretsizdir.' },
                    { baslik: 'Sıçrama (J)', metin: 'J tuşuna basınca alttaki Hız Göstergesi dolar ve Sultanhanı sistemine sıçrarsın.' },
                ],
            };
        case 'isik':
            return {
                adim, ustBaslik: 'SON ADIM · İSTASYON', baslik: 'Sultanhanı İstasyonu',
                ozet: 'İstasyona doğru uç; yaklaşınca gemin kendiliğinden yanaşır.',
                maddeler: [
                    { baslik: 'İstasyonda Neler Var?', metin: 'Yakıt doldurma, parça alma-satma, görevler ve yeni gemi sistemleri burada açılır.' },
                ],
            };
        default:
            return null;
    }
}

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
