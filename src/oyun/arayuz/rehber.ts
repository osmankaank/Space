// PoE 2 Riverbank başlangıç eğitimi arayüzü: yalnız yeni mekanik öğretilirken kısa süreliğine
// açılan fısıltı kartı; zorunlu sessiz beklemelerde (bekle=true) tamamen kaybolur.
// Ekran karartması (siyah perde) YOKTUR; yalnız ilgili UI öğesinde ince altın çerçeve yanar.
// Köşedeki ince "Eğitimi Atla" düğmesi karttan bağımsızdır (beklemede bile atlanabilir).
// Hesap (`rehberSec`) saftır ve DOM'a dokunmaz (Node denetimleri içe alır).

import { EG_BAYRAK } from '../../../shared/oyun/egitim';
import type { Sema } from '../kontroller';
import { ses } from '../ses';

export interface RehberDurum {
    adim: string;
    /** Sunucu zorunlu sessiz beklemede mi (true iken kart kesinlikle görünmez). */
    bekle: boolean;
    /** EG_BAYRAK bit maskesi. */
    bayrak: number;
    sema: Sema;
    kilit: boolean;
    menzilde: boolean;
    alanda: boolean;
    gemiAcik: boolean;
    dondurdu: boolean;
    tutuyor: boolean;
    hedefSecili: boolean;
    ikinciTus: string;
    uzak: number;
}

export type RehberIsik =
    | 'gemiSimge'
    | 'kalkanParca' | 'yuvaKare'
    | 'motorParca' | 'motorKare'
    | 'cokluParca' | 'bagKare'
    | 'silahParca' | 'silahKare'
    | 'hizBari'
    | null;

export interface RehberKarti {
    tuslar: string[];
    is: string;
    /** Tek kısa ipucu satırı. */
    alt?: string;
    /** Hız barı gibi çok maddeli açıklama (en çok 3 kısa madde). */
    maddeler?: readonly string[];
    isaret: 'yer' | 'dusman' | null;
    isik: RehberIsik;
    sira: number;
}

const HAREKET = (s: Sema): string[] => (s === 'wasd' ? ['W', 'A', 'S', 'D'] : ['Sol tık']);
const varMi = (b: number, m: number) => (b & m) !== 0;

/** 5 bölgeli PoE 2 açılış rehber kartı; beklemede ve açılıştan sonra null. */
export function rehberSec(d: RehberDurum): RehberKarti | null {
    if (d.bekle) return null;
    const b = d.bayrak;
    switch (d.adim) {
        // --- Bölge 1 · Dış Enkaz ---
        case 'uyanis':
            return { tuslar: HAREKET(d.sema), is: 'Gemiyi hareket ettir', isaret: null, isik: null, sira: 0 };
        case 'kamera':
            return { tuslar: ['Fare Tekeri'], is: 'Yakınlaş ve uzaklaş', alt: 'İki yöne de çevir', isaret: null, isik: null, sira: 1 };
        case 'ilk_temas':
            if (!d.kilit) return { tuslar: ['Sol Tık'], is: 'Düşmanı seç', isaret: 'dusman', isik: null, sira: 2 };
            if (!d.menzilde) return { tuslar: HAREKET(d.sema), is: 'Yaklaş', isaret: 'dusman', isik: null, sira: 2 };
            return { tuslar: ['Boşluk'], is: 'Ateş et · Mermilerden yana kaç', isaret: 'dusman', isik: null, sira: 2 };

        // --- Bölge 2 · Sessiz Kervan ---
        case 'enkaz':
            return { tuslar: HAREKET(d.sema), is: 'Kervan enkazına yaklaş', alt: 'Temiz simge ve kenar okunu izle', isaret: 'yer', isik: null, sira: 3 };
        case 'izgara': {
            if (!d.gemiAcik) return { tuslar: ['G'], is: 'Gemi penceresini aç', alt: 'Ambarında 3 yeni parça var', isaret: null, isik: 'gemiSimge', sira: 4 };
            if (!varMi(b, EG_BAYRAK.kalkan)) {
                if (!d.tutuyor) return { tuslar: ['Sürükle'], is: 'Kalkanı ambardan al', alt: 'Doğru yuva +%20, yanlış yuva −%20', isaret: null, isik: 'kalkanParca', sira: 4 };
                if (!d.dondurdu) return { tuslar: ['R'], is: 'Kalkanı döndür', alt: 'Sağ tık da döndürür · Mavi K yuvasına bırak', isaret: null, isik: 'yuvaKare', sira: 4 };
                return { tuslar: ['Bırak'], is: 'Mavi K yuvasına bırak', alt: 'Doğru yuva +%20, yanlış yuva −%20', isaret: null, isik: 'yuvaKare', sira: 4 };
            }
            if (!varMi(b, EG_BAYRAK.motor)) {
                return d.tutuyor
                    ? { tuslar: ['Bırak'], is: 'Yeşil M yuvasına bırak', alt: 'Yeşil Motor hızı artırır', isaret: null, isik: 'motorKare', sira: 4 }
                    : { tuslar: ['Sürükle'], is: 'Yeşil Motoru M yuvasına tak', alt: 'Doğru yuva +%20 hız bonusu', isaret: null, isik: 'motorParca', sira: 4 };
            }
            if (!varMi(b, EG_BAYRAK.bagla)) {
                return d.tutuyor
                    ? { tuslar: ['Bırak'], is: 'Lazer ile Roket arasına koy', alt: 'İki silah kenarı birlikte parlar', isaret: null, isik: 'bagKare', sira: 4 }
                    : { tuslar: ['Sürükle'], is: "Çoğaltıcı'yı al", alt: 'Lazer ile Roket arasına bırak', isaret: null, isik: 'cokluParca', sira: 4 };
            }
            return { tuslar: ['G'], is: 'Gemi penceresini kapat', alt: 'Hazırsın — uzaya dön', isaret: null, isik: null, sira: 4 };
        }
        case 'taktik': {
            if (d.alanda) return { tuslar: ['V'], is: 'Plazma alanından çık', alt: 'Yana kay veya V ile savuştur', isaret: 'dusman', isik: null, sira: 5 };
            if (!d.kilit) return { tuslar: ['Sol Tık'], is: 'Düşmanı seç', isaret: 'dusman', isik: null, sira: 5 };
            if (!d.menzilde) return { tuslar: HAREKET(d.sema), is: 'Yaklaş', isaret: 'dusman', isik: null, sira: 5 };
            if (!varMi(b, EG_BAYRAK.dalga2)) {
                if (!varMi(b, EG_BAYRAK.roket)) return { tuslar: ['Q'], is: 'Roket kullan', alt: 'Alan hasarı · Plazma alanından çık', isaret: 'dusman', isik: null, sira: 5 };
                return { tuslar: ['Boşluk'], is: 'İlk dalgayı temizle', alt: 'Plazma alanlarından yana kaç', isaret: 'dusman', isik: null, sira: 5 };
            }
            if (!varMi(b, EG_BAYRAK.vKullan)) return { tuslar: ['V'], is: 'V yeteneğini kullan', alt: 'Kalkanı tazeler ve hızlandırır', isaret: 'dusman', isik: null, sira: 5 };
            if (!varMi(b, EG_BAYRAK.arkadan)) return { tuslar: HAREKET(d.sema), is: 'Arkadan vur (×1,35)', alt: 'Ağır düşmanın arkasına geç ve ateş et', isaret: 'dusman', isik: null, sira: 5 };
            return { tuslar: ['Boşluk'], is: 'İkinci dalgayı bitir', isaret: 'dusman', isik: null, sira: 5 };
        }

        // --- Bölge 3 · Gezegen Yörüngesi ---
        case 'hiz_bari':
            return {
                tuslar: ['Shift'],
                is: varMi(b, EG_BAYRAK.ftlGecti) ? 'Shift\'i bırak ve yavaşla' : 'Shift basılı tut, 1c\'yi geç',
                maddeler: [
                    'Dolu bar: canlı hızın (km/sn).',
                    'Bar üstündeki top ve taralı alan: gezegen çekimi tavanı; uzaklaştıkça açılır.',
                    '1c çizgisi: Shift basılı tut → 1c\'yi geç (hilal açılır) → bırakınca yavaşlar.',
                ],
                isaret: null,
                isik: 'hizBari',
                sira: 6,
            };
        case 'harita':
            if (d.hedefSecili) return { tuslar: ['Shift'], is: 'Basılı tut — otopilot uçuşu', alt: 'Yön tuşuna basma; varınca kendisi yavaşlar', isaret: 'yer', isik: null, sira: 7 };
            return { tuslar: ['Tab'], is: 'Haritadan Kızıl Kuşak\'ı seç', alt: 'Tab ile aç, tekerle zoom yap, kuşağa tıkla', isaret: null, isik: null, sira: 7 };

        // --- Bölge 4 · Kızıl Asteroit Kuşağı ---
        case 'damar':
            return d.kilit
                ? { tuslar: ['Boşluk'], is: 'Parlayan komşuyu kır (3\'lü zincir)', alt: 'Kristali kır → parlayan komşusunu kır', isaret: 'dusman', isik: null, sira: 8 }
                : { tuslar: ['Sol Tık'], is: 'Kristali seç', alt: '3\'lü zincir kur, yakut topla', isaret: 'dusman', isik: null, sira: 8 };
        case 'ekli': {
            const mor = varMi(b, EG_BAYRAK.morGrup);
            if (!d.kilit) return { tuslar: ['Sol Tık'], is: mor ? 'Mor (2 ek) lideri seç' : 'Kuşağın ucundaki Mavi lideri seç', alt: 'Hedef kartındaki ek rozetini oku', isaret: 'dusman', isik: null, sira: 9 };
            return { tuslar: ['Q'], is: mor ? 'Mor lideri yen' : 'Mavi lideri yen', alt: mor ? 'Ölünce ikinci silah düşecek' : 'Kabuğu Roket (Q) ile çabuk soy', isaret: 'dusman', isik: null, sira: 9 };
        }
        case 'ikinci_silah':
            if (!varMi(b, EG_BAYRAK.silahTakti)) {
                if (!d.gemiAcik) return { tuslar: ['G'], is: 'İkinci silahı tak', alt: 'Yıldırım ambarında — G ile aç', isaret: null, isik: 'gemiSimge', sira: 10 };
                return d.tutuyor
                    ? { tuslar: ['Bırak'], is: 'Yıldırım\'ı ızgaraya bırak', isaret: null, isik: 'silahKare', sira: 10 }
                    : { tuslar: ['Sürükle'], is: 'Yıldırım\'ı ızgaraya tak', alt: 'Çubukta yeni tuşa yerleşir', isaret: null, isik: 'silahParca', sira: 10 };
            }
            return d.kilit
                ? { tuslar: [d.ikinciTus], is: 'Yeni silahla ateş et', alt: 'Yıldırım düşmandan düşmana seker', isaret: 'dusman', isik: null, sira: 10 }
                : { tuslar: ['Sol Tık'], is: 'Hedef seç ve yeni silahı dene', isaret: 'dusman', isik: null, sira: 10 };

        // --- Bölge 5 · Kırık Çekirdek & Sistem Bekçisi ---
        case 'cekirdek':
            return d.hedefSecili
                ? { tuslar: ['Shift'], is: 'Kırık Çekirdek\'e uç', alt: 'Otopilotla varınca yavaşlar', isaret: 'yer', isik: null, sira: 11 }
                : { tuslar: ['Tab'], is: 'Haritadan Kırık Çekirdek\'i seç', alt: 'Seç ve Shift\'le uç', isaret: 'yer', isik: null, sira: 11 };
        case 'bekci':
            if (varMi(b, EG_BAYRAK.bekciGanimet)) return { tuslar: HAREKET(d.sema), is: 'Yerdeki ganimeti topla', alt: 'Üstünden geç, parçaları al', isaret: null, isik: null, sira: 12 };
            return d.kilit
                ? { tuslar: ['Boşluk'], is: 'Sistem Bekçisi\'ni yen', alt: 'Yarı canda destek gelir · V savuşturur', isaret: 'dusman', isik: null, sira: 12 }
                : { tuslar: ['Sol Tık'], is: 'Sistem Bekçisi\'ni seç', isaret: 'dusman', isik: null, sira: 12 };
        case 'sicrama':
            return { tuslar: ['J'], is: "Sultanhanı'na sıçra", alt: 'Halka ve Öz dolu — ilk yıldızlar arası sıçrama', isaret: null, isik: null, sira: 13 };
        case 'isik':
            return { tuslar: ['Shift'], is: 'Sultanhanı\'na uç ve yanaş', alt: 'Yaklaşınca kendiliğinden yanaşır', isaret: 'yer', isik: null, sira: 14 };
        default:
            return null;
    }
}

/** Hedef UI öğesinin CSS seçicisi (ince altın çerçeve için, saf). */
export function rehberIsikSecici(isik: RehberIsik, parcaId?: string | null): string | null {
    if (isik === 'gemiSimge') return '.r-simge[data-id="gemi"]';
    if (isik === 'kalkanParca' || isik === 'motorParca' || isik === 'cokluParca' || isik === 'silahParca') {
        return parcaId ? `.gp-tas[data-p="${parcaId}"]` : '.gp-a-sekme';
    }
    if (isik === 'yuvaKare') return '[data-kare="1,4"]';
    if (isik === 'motorKare') return '[data-kare="4,5"]';
    if (isik === 'bagKare') return '[data-kare="3,1"]';
    if (isik === 'silahKare') return '[data-kare="5,1"]';
    if (isik === 'hizBari') return '.hizbar';
    return null;
}

export class Rehber {
    readonly el: HTMLElement;
    private readonly icEl: HTMLElement;
    private readonly isikEl: HTMLElement;
    private readonly atlaKutu: HTMLElement;
    private readonly atlaBtn: HTMLButtonElement;
    private readonly onaySatir: HTMLElement;
    private sonSira = -1;
    private onayBitis = 0;
    private sonHtml = '';
    private atlaOnayBitis = 0;

    constructor(private readonly onAtla: () => void) {
        this.el = document.createElement('div');
        this.el.className = 'rehber';
        this.el.hidden = true;
        this.icEl = document.createElement('div');
        this.icEl.className = 'rehber-ic';
        this.el.append(this.icEl);

        // Köşede ince, göze batmayan "Eğitimi Atla" düğmesi ve tek satır onay (beklemede bile kullanılabilir)
        this.atlaKutu = document.createElement('div');
        this.atlaKutu.className = 'egitim-atla-kutu';
        this.atlaKutu.hidden = true;
        this.atlaBtn = document.createElement('button');
        this.atlaBtn.type = 'button';
        this.atlaBtn.className = 'egitim-atla';
        this.atlaBtn.textContent = 'Eğitimi Atla';
        this.onaySatir = document.createElement('div');
        this.onaySatir.className = 'egitim-atla-onay';
        this.onaySatir.hidden = true;
        this.onaySatir.innerHTML = '<span>Sultanhanı\'na geç?</span><button type="button" data-evet>Evet</button><button type="button" data-hayir>Hayır</button>';
        this.atlaBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.atlaOnayBitis = performance.now() + 5000;
            this.atlaBtn.hidden = true;
            this.onaySatir.hidden = false;
        });
        this.onaySatir.querySelector('[data-evet]')!.addEventListener('click', (e) => {
            e.stopPropagation();
            this.atlaSifirla();
            this.onAtla();
        });
        this.onaySatir.querySelector('[data-hayir]')!.addEventListener('click', (e) => {
            e.stopPropagation();
            this.atlaSifirla();
        });
        this.atlaKutu.append(this.atlaBtn, this.onaySatir);

        this.isikEl = document.createElement('div');
        this.isikEl.className = 'rehber-isik cerceve';
        this.isikEl.hidden = true;
        document.body.append(this.isikEl, this.el, this.atlaKutu);
    }

    private atlaSifirla(): void {
        this.atlaOnayBitis = 0;
        this.atlaBtn.hidden = false;
        this.onaySatir.hidden = true;
    }

    guncelle(k: RehberKarti | null, egitimde: boolean, parcaId?: string | null, olu = false, yolda = false): void {
        const simdi = performance.now();
        this.atlaKutu.hidden = !egitimde || yolda;
        if (!egitimde || yolda || (this.atlaOnayBitis > 0 && simdi >= this.atlaOnayBitis)) this.atlaSifirla();

        if (!egitimde || olu) {
            this.sonSira = -1;
            this.onayBitis = 0;
        } else if (this.sonSira >= 0 && (!k || k.sira > this.sonSira)) {
            this.onayBitis = simdi + 500;
            ses.cal('parca_tak');
            this.sonSira = k ? k.sira : -1;
        } else if (k) {
            this.sonSira = k.sira;
        }

        const onayda = simdi < this.onayBitis;
        if (!k && !onayda) {
            this.el.hidden = true;
            this.isikEl.hidden = true;
            return;
        }
        this.el.hidden = false;
        this.el.classList.toggle('onay', onayda);
        const tusHtml = onayda
            ? '<span class="tusk onay-im">✓</span>'
            : k!.tuslar.join('') === 'WASD'
                ? '<div class="rehber-wasd"><i></i><span class="tusk">W</span><i></i><span class="tusk">A</span><span class="tusk">S</span><span class="tusk">D</span></div>'
                : `<div class="rehber-tuslar">${k!.tuslar.map(t => `<span class="tusk">${t}</span>`).join('')}</div>`;
        const altHtml = !onayda && k?.alt ? `<div class="rehber-alt">${k.alt}</div>` : '';
        const maddeHtml = !onayda && k?.maddeler?.length
            ? `<ul class="rehber-maddeler">${k.maddeler.map(m => `<li>${m}</li>`).join('')}</ul>`
            : '';
        const html = `${tusHtml}<div class="rehber-govde"><div class="is">${onayda ? 'Tamam' : k!.is}</div>${altHtml}${maddeHtml}</div>`;
        if (html !== this.sonHtml) { this.icEl.innerHTML = html; this.sonHtml = html; }

        // İnce altın çerçeve (ekranı karartan siyah perde ASLA yok!)
        let hedef: Element | null = null;
        if (!onayda && k?.isik) {
            const sec = rehberIsikSecici(k.isik, parcaId);
            hedef = sec ? document.querySelector(sec) : null;
            if (!hedef && parcaId && (k.isik === 'kalkanParca' || k.isik === 'motorParca' || k.isik === 'cokluParca' || k.isik === 'silahParca')) {
                hedef = document.querySelector('.gp-a-sekme');
            }
        }
        const rect = hedef?.getBoundingClientRect();
        if (rect && rect.width > 0 && rect.height > 0) {
            const p = 5;
            this.isikEl.hidden = false;
            this.isikEl.style.left = `${rect.left - p}px`;
            this.isikEl.style.top = `${rect.top - p}px`;
            this.isikEl.style.width = `${rect.width + p * 2}px`;
            this.isikEl.style.height = `${rect.height + p * 2}px`;
        } else {
            this.isikEl.hidden = true;
        }
    }
}
