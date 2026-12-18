// Başlangıç rehberi: üst ortadaki öğretici kart (taslak-3-rehber.jpg), 14 adımlık ilerleme,
// 2 tık onaylı "Öğreticiyi atla" düğmesi ve hedef öğeyi vurgulayan ışık çerçevesi.
// Hesap (`rehberSec`) saftır ve DOM'a dokunmaz (Node denetimleri içe alır).

import type { Sema } from '../kontroller';
import { ses } from '../ses';

export const ACILIS_ADIM_SAYI = 14;

export interface RehberDurum {
    adim: string;
    sema: Sema;
    kilit: boolean;
    menzilde: boolean;
    asama: number;
    roket: boolean;
    vKullan: boolean;
    alanda: boolean;
    gemiAcik: boolean;
    dondurdu: boolean;
    tutuyor: boolean;
    uzak: number;
}

export type RehberIsik = 'gemiSimge' | 'yuvaParca' | 'yuvaKare' | 'parca' | 'bagKare' | 'hizBari' | null;

export interface RehberKarti {
    tuslar: string[];
    is: string;
    /** Tek kısa ipucu satırı (en çok ~6 kelime). */
    alt?: string;
    isaret: 'yer' | 'dusman' | null;
    isik: RehberIsik;
    sira: number;
}

const HAREKET = (s: Sema): string[] => (s === 'wasd' ? ['W', 'A', 'S', 'D'] : ['Sol tık']);

/** 14 açılış adımının rehber kartı; açılıştan sonra null. Başlık en çok dört kelime. */
export function rehberSec(d: RehberDurum): RehberKarti | null {
    switch (d.adim) {
        case 'uyanis': return { tuslar: HAREKET(d.sema), is: 'Işığa uç', isaret: 'yer', isik: null, sira: 0 };
        case 'kamera': return { tuslar: ['Teker'], is: 'Yakınlaş, uzaklaş', isaret: null, isik: null, sira: 1 };
        case 'enkaz': return { tuslar: HAREKET(d.sema), is: 'Ölü gemiye yaklaş', alt: 'Parçalar yaklaşınca ambara geçer', isaret: 'yer', isik: null, sira: 2 };
        case 'yuva':
            if (!d.gemiAcik) return { tuslar: ['G'], is: "Gemi'yi aç", alt: 'Ambarında yeni Kalkan ve Çoğaltıcı var', isaret: null, isik: 'gemiSimge', sira: 3 };
            if (!d.tutuyor) return { tuslar: ['Sürükle'], is: 'Kalkanı ambardan al', alt: 'Mavi K yuvası +%20 kalkan verir', isaret: null, isik: 'yuvaParca', sira: 3 };
            if (!d.dondurdu) return { tuslar: ['R'], is: 'Kalkanı döndür', alt: 'Sonra mavi K yuvasına bırak', isaret: null, isik: 'yuvaKare', sira: 3 };
            return { tuslar: ['Bırak'], is: 'Mavi yuvaya tak', alt: 'Kendi yuvası parçayı güçlendirir', isaret: null, isik: 'yuvaKare', sira: 3 };
        case 'bagla':
            if (!d.gemiAcik) return { tuslar: ['G'], is: "Gemi'yi aç", isaret: null, isik: 'gemiSimge', sira: 4 };
            if (!d.tutuyor) return { tuslar: ['Sürükle'], is: "Çoğaltıcı'yı al", alt: 'Lazerin yanına koy, bağ yansın', isaret: null, isik: 'parca', sira: 4 };
            return { tuslar: ['Bırak'], is: 'Lazerin yanına koy', alt: 'Bağlanınca çift ışın atar', isaret: null, isik: 'bagKare', sira: 4 };
        case 'temas':
            if (d.asama === 2 && d.alanda) return { tuslar: ['V'], is: 'Işıktan çık', alt: 'V ile savuştur, kalkan yenile', isaret: 'dusman', isik: null, sira: 5 };
            if (d.asama === 2 && !d.vKullan) return { tuslar: ['V'], is: 'V ile savuştur', alt: 'Kızıl ışıktan kaç, kalkan tazele', isaret: 'dusman', isik: null, sira: 5 };
            if (!d.kilit) return { tuslar: ['Sol tık'], is: 'Düşmanı seç', isaret: 'dusman', isik: null, sira: 5 };
            if (!d.menzilde) return { tuslar: HAREKET(d.sema), is: 'Yaklaş', isaret: 'dusman', isik: null, sira: 5 };
            if (d.asama === 1 && !d.roket) return { tuslar: ['Q'], is: 'Roket at', alt: 'Q alan hasarı verir', isaret: 'dusman', isik: null, sira: 5 };
            return { tuslar: ['Boşluk'], is: d.asama >= 3 ? 'Son dalgayı temizle' : 'Ateş et', isaret: 'dusman', isik: null, sira: 5 };
        case 'hizbari': return { tuslar: ['Tab'], is: "Yakut Damarı'nı seç", alt: 'Hız barı: tavan ve 1c · Haritadan tıkla', isaret: null, isik: 'hizBari', sira: 6 };
        case 'damar_uc': return { tuslar: ['Shift'], is: 'Basılı tut, damara uç', alt: 'Gemi hedefe döner, varınca durur', isaret: 'yer', isik: null, sira: 7 };
        case 'damar': return d.kilit
            ? { tuslar: ['Boşluk'], is: 'Parlayan kristali kır', alt: '3 kristal kır, zincir maden katlar', isaret: 'dusman', isik: null, sira: 8 }
            : { tuslar: ['Sol tık'], is: 'Kristali seç', alt: 'Parlayan kristaller zincir kurar', isaret: 'dusman', isik: null, sira: 8 };
        case 'ekli': return d.kilit
            ? { tuslar: ['Q'], is: 'Kabuğu kır, yen', alt: 'Hedef kartından ekini oku · Q soyar', isaret: 'dusman', isik: null, sira: 9 }
            : { tuslar: ['Sol tık'], is: 'Nadir muhafızı seç', alt: 'Mavi ekli düşman — ekini oku', isaret: 'dusman', isik: null, sira: 9 };
        case 'hizli': return { tuslar: ['Shift'], is: 'Basılı tut, çekirdeğe uç', alt: 'Kadim Çekirdek hedef seçili', isaret: 'yer', isik: null, sira: 10 };
        case 'bekci': return d.kilit
            ? { tuslar: ['Boşluk'], is: 'Bekçiyi yok et', alt: 'Yarı canda destek gelir · V savuşturur', isaret: 'dusman', isik: null, sira: 11 }
            : { tuslar: ['Sol tık'], is: 'Bekçiyi seç', alt: 'Kadim Bekçi uyanıyor', isaret: 'dusman', isik: null, sira: 11 };
        case 'sicrama': return { tuslar: ['J'], is: "Sultanhanı'na sıçra", alt: 'Halka yandı · J ile sıçra', isaret: null, isik: null, sira: 12 };
        case 'isik': return { tuslar: ['Shift'], is: 'İstasyona uç', alt: 'Yaklaşınca kendiliğinden yanaşır', isaret: 'yer', isik: null, sira: 13 };
        default: return null;
    }
}

export class Rehber {
    readonly el: HTMLElement;
    private readonly icEl: HTMLElement;
    private readonly atlaBtn: HTMLButtonElement;
    private readonly isikEl: HTMLElement;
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
        this.atlaBtn = document.createElement('button');
        this.atlaBtn.type = 'button';
        this.atlaBtn.className = 'rehber-atla';
        this.atlaBtn.textContent = 'Atla';
        this.atlaBtn.title = "Öğreticiyi atla ve Sultanhanı'na geç";
        this.atlaBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const simdi = performance.now();
            if (simdi < this.atlaOnayBitis) {
                this.atlaOnayBitis = 0;
                this.atlaBtn.textContent = 'Atla';
                this.atlaBtn.classList.remove('emin');
                this.onAtla();
            } else {
                this.atlaOnayBitis = simdi + 4000;
                this.atlaBtn.textContent = 'Emin misin?';
                this.atlaBtn.classList.add('emin');
            }
        });
        this.el.append(this.icEl, this.atlaBtn);
        this.isikEl = document.createElement('div');
        this.isikEl.className = 'rehber-isik';
        this.isikEl.hidden = true;
        document.body.append(this.isikEl, this.el);
    }

    guncelle(k: RehberKarti | null, parcaId?: string | null): void {
        const simdi = performance.now();
        if (this.atlaOnayBitis > 0 && simdi >= this.atlaOnayBitis) {
            this.atlaOnayBitis = 0;
            this.atlaBtn.textContent = 'Atla';
            this.atlaBtn.classList.remove('emin');
        }
        if (this.sonSira >= 0 && (!k || k.sira > this.sonSira)) {
            this.onayBitis = simdi + 600;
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
        const sira = k ? k.sira : ACILIS_ADIM_SAYI;
        const tusHtml = onayda
            ? '<span class="tusk onay-im">✓</span>'
            : k!.tuslar.join('') === 'WASD'
                ? '<div class="rehber-wasd"><i></i><span class="tusk">W</span><i></i><span class="tusk">A</span><span class="tusk">S</span><span class="tusk">D</span></div>'
                : `<div class="rehber-tuslar">${k!.tuslar.map(t => `<span class="tusk">${t}</span>`).join('')}</div>`;
        const cizgiler = Array.from({ length: ACILIS_ADIM_SAYI }, (_, i) => `<i class="${i < sira ? 't' : i === sira ? 's' : ''}"></i>`).join('');
        const altHtml = !onayda && k?.alt ? `<div class="rehber-alt">${k.alt}</div>` : '';
        const html = `${tusHtml}<div class="rehber-govde"><div class="is">${onayda ? 'Tamam' : k!.is}</div>${altHtml}<div class="nokta-sira">${cizgiler}</div></div>`;
        if (html !== this.sonHtml) { this.icEl.innerHTML = html; this.sonHtml = html; }

        // Vurgu çerçevesi: yalnız kapalı Gemi simgesinde ekranı karartır; açık panellerde yalnızca altın çerçeve parlar.
        let hedef: Element | null = null;
        if (k?.isik === 'gemiSimge') hedef = document.querySelector('.r-simge[data-id="gemi"]');
        else if (k?.isik === 'yuvaParca' || k?.isik === 'parca') {
            hedef = (parcaId ? document.querySelector(`.gp-tas[data-p="${parcaId}"]`) : null) ?? document.querySelector('.gp-a-sekme');
        } else if (k?.isik === 'yuvaKare') hedef = document.querySelector('[data-kare="1,4"]');
        else if (k?.isik === 'bagKare') hedef = document.querySelector('[data-kare="3,1"]');
        else if (k?.isik === 'hizBari') hedef = document.querySelector('.hiz-bar');

        const rect = hedef?.getBoundingClientRect();
        if (rect && rect.width > 0 && rect.height > 0) {
            const p = 6;
            const karart = k?.isik === 'gemiSimge';
            this.isikEl.hidden = false;
            this.isikEl.classList.toggle('karart', karart);
            this.isikEl.classList.toggle('cerceve', !karart);
            this.isikEl.style.left = `${rect.left - p}px`;
            this.isikEl.style.top = `${rect.top - p}px`;
            this.isikEl.style.width = `${rect.width + p * 2}px`;
            this.isikEl.style.height = `${rect.height + p * 2}px`;
        } else {
            this.isikEl.hidden = true;
        }
    }
}
