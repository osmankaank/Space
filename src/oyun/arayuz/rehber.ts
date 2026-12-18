// Başlangıç rehberi: üst ortadaki öğretici kart, dokuz adımlık ilerleme ve arayüz karartması.
// Hesap (`rehberSec`) saftır ve DOM'a dokunmaz (Node denetimleri içe alır).

import type { Sema } from '../kontroller';
import { ses } from '../ses';

export interface RehberDurum {
    adim: string;
    sema: Sema;
    kilit: boolean;
    menzilde: boolean;
    asama: number;
    roket: boolean;
    alanda: boolean;
    gemiAcik: boolean;
    uzak: number;
}

export interface RehberKarti {
    tuslar: string[];
    is: string;
    isaret: 'yer' | 'dusman' | null;
    isik: 'gemiSimge' | 'parca' | null;
    sira: number;
}

const HAREKET = (s: Sema): string[] => (s === 'wasd' ? ['W', 'A', 'S', 'D'] : ['Sol tık']);

/** Dokuz açılış adımının rehber kartı; açılıştan sonra null. Başlık en çok dört kelime. */
export function rehberSec(d: RehberDurum): RehberKarti | null {
    switch (d.adim) {
        case 'uyanis': return { tuslar: HAREKET(d.sema), is: 'Işığa uç', isaret: 'yer', isik: null, sira: 0 };
        case 'kamera': return { tuslar: ['Teker'], is: 'Yakınlaş, uzaklaş', isaret: null, isik: null, sira: 1 };
        case 'enkaz': return { tuslar: HAREKET(d.sema), is: 'Ölü gemiye yaklaş', isaret: 'yer', isik: null, sira: 2 };
        case 'bagla': return d.gemiAcik
            ? { tuslar: ['Sürükle'], is: 'Parlayan kareye bırak', isaret: null, isik: 'parca', sira: 3 }
            : { tuslar: ['G'], is: "Gemi'yi aç", isaret: null, isik: 'gemiSimge', sira: 3 };
        case 'temas':
            if (d.asama === 2 && d.alanda) return { tuslar: ['V'], is: 'Işıktan çık', isaret: 'dusman', isik: null, sira: 4 };
            if (!d.kilit) return { tuslar: ['Sol tık'], is: 'Düşmanı seç', isaret: 'dusman', isik: null, sira: 4 };
            if (!d.menzilde) return { tuslar: HAREKET(d.sema), is: 'Yaklaş', isaret: 'dusman', isik: null, sira: 4 };
            if (d.asama === 1 && !d.roket) return { tuslar: ['Q'], is: 'Roket at', isaret: 'dusman', isik: null, sira: 4 };
            return { tuslar: ['Boşluk'], is: 'Ateş et', isaret: 'dusman', isik: null, sira: 4 };
        case 'hizli': return { tuslar: ['Shift'], is: 'Basılı tut, çekirdeğe uç', isaret: 'yer', isik: null, sira: 5 };
        case 'bekci': return d.kilit
            ? { tuslar: ['Boşluk'], is: 'Bekçiyi yok et', isaret: 'dusman', isik: null, sira: 6 }
            : { tuslar: ['Sol tık'], is: 'Bekçiyi seç', isaret: 'dusman', isik: null, sira: 6 };
        case 'sicrama': return { tuslar: ['J'], is: "Sultanhanı'na sıçra", isaret: null, isik: null, sira: 7 };
        case 'isik': return { tuslar: ['Shift'], is: 'İstasyona uç', isaret: 'yer', isik: null, sira: 8 };
        default: return null;
    }
}

export class Rehber {
    readonly el: HTMLElement;
    private readonly isikEl: HTMLElement;
    private sonSira = -1;
    private onayBitis = 0;
    private sonHtml = '';

    constructor() {
        this.el = document.createElement('div');
        this.el.className = 'rehber';
        this.el.hidden = true;
        this.isikEl = document.createElement('div');
        this.isikEl.className = 'rehber-isik';
        this.isikEl.hidden = true;
        document.body.append(this.isikEl, this.el);
    }

    guncelle(k: RehberKarti | null, parcaId?: string | null, tutuyor = false): void {
        const simdi = performance.now();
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
        const sira = k ? k.sira : 9;
        const tusHtml = onayda
            ? '<span class="tusk onay-im">✓</span>'
            : k!.tuslar.join('') === 'WASD'
                ? `<div class="rehber-wasd"><i></i><span class="tusk">W</span><i></i><span class="tusk">A</span><span class="tusk">S</span><span class="tusk">D</span></div>`
                : `<div class="rehber-tuslar">${k!.tuslar.map(t => `<span class="tusk">${t}</span>`).join('')}</div>`;
        const cizgiler = Array.from({ length: 9 }, (_, i) => `<i class="${i < sira ? 't' : i === sira ? 's' : ''}"></i>`).join('');
        const html = `${tusHtml}<div><div class="is">${onayda ? 'Tamam' : k!.is}</div><div class="nokta-sira">${cizgiler}</div></div>`;
        if (html !== this.sonHtml) { this.el.innerHTML = html; this.sonHtml = html; }

        // Arayüz karartması: yalnız hedef öğe aydınlık kalır, tıklar altına geçer
        let hedef: Element | null = null;
        if (k?.isik === 'gemiSimge') hedef = document.querySelector('.r-simge[data-id="gemi"]');
        else if (k?.isik === 'parca') {
            hedef = tutuyor
                ? document.querySelector('[data-kare="3,1"]')
                : (parcaId ? document.querySelector(`.gp-tas[data-p="${parcaId}"]`) : null) ?? document.querySelector('.gp-a-sekme');
        }
        const rect = hedef?.getBoundingClientRect();
        if (rect && rect.width > 0 && rect.height > 0) {
            const p = 6;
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
