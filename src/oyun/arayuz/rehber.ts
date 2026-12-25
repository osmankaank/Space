// PoE 2 tarzı sakin, tekrar etmeyen başlangıç rehberi:
// - Gösterilen/uygulanan temel bir tuş bir daha ASLA tekrar gösterilmez (Sol Tık / Boşluk titremesi yok!).
// - Eğitim tamamlama / yeni kart sesi yoktur.
// - Ekipman yerleştirme hedefleri tek kare yerine GemiPenceresi SVG'sinde tam şekil olarak sarı parlar.
// - Hesap (`rehberSec`, `rehberHedefKareler`) saftır ve DOM'a dokunmaz.

import { EG_BAYRAK } from '../../../shared/oyun/egitim';
import type { Hucre } from '../../../shared/oyun/parca';
import type { Sema } from '../kontroller';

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
    /** En yakın düşman (br); yoksa 0. */
    dusmanUzak: number;
    /** Açılıştan sonraki gemi dersi: gövde alınmadı ya da kanatların bedeli tamam. */
    govde?: 'yok' | 'kanat';
    istasyon?: 'yanasik' | 'acik';
    /** Bu pilotun daha önce uyguladığı temel kontroller: tekrar gösterilmez. */
    ogrenilen?: ReadonlySet<string>;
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
    isaret: 'yer' | 'dusman' | null;
    isik: RehberIsik;
    sira: number;
}

const HAREKET = (s: Sema): string[] => (s === 'wasd' ? ['W', 'A', 'S', 'D'] : ['Sol tık']);
const varMi = (b: number, m: number) => (b & m) !== 0;
const ogrendi = (d: RehberDurum, anahtar: string) => d.ogrenilen?.has(anahtar) ?? false;

/** Pilota özel öğrenilen temel kontrolleri okur (sayfa yenilenince tekrar öğretmez). */
export function ogrenilenOku(depo: Pick<Storage, 'getItem'>, ad: string): Set<string> {
    if (!ad) return new Set();
    try {
        const ham = JSON.parse(depo.getItem(`oyun.egitim.ogrenilen.${ad.toLocaleLowerCase('tr')}`) ?? '[]');
        return new Set(Array.isArray(ham) ? ham.filter((x): x is string => typeof x === 'string') : []);
    } catch {
        return new Set();
    }
}

export function ogrenilenYaz(depo: Pick<Storage, 'setItem'>, ad: string, kume: ReadonlySet<string>): void {
    if (!ad) return;
    depo.setItem(`oyun.egitim.ogrenilen.${ad.toLocaleLowerCase('tr')}`, JSON.stringify([...kume]));
}

/**
 * Ekipman veya yeni skill yerleştirme adımlarında gemi ızgarasında sarı parlayacak
 * tam şekil hücreleri (ör. 2 karelik Kalkan/Motor, 1 karelik Çoğaltıcı, 4 karelik S-şekilli Yıldırım).
 */
export function rehberHedefKareler(isik: RehberIsik): readonly Hucre[] | null {
    if (isik === 'kalkanParca' || isik === 'yuvaKare') return [[6, 2], [6, 3]];
    if (isik === 'motorParca' || isik === 'motorKare') return [[3, 5], [4, 5]];
    if (isik === 'cokluParca' || isik === 'bagKare') return [[5, 1]];
    if (isik === 'silahParca' || isik === 'silahKare') return [[3, 2], [3, 3], [4, 3], [4, 4]];
    return null;
}

/** Açılış rehberi: adım bitene kadar ne yapılacağı hep yazar, öğrenilen tuş yeniden öğretilmez. Arada ve açılıştan sonra null. */
export function rehberSec(d: RehberDurum): RehberKarti | null {
    if (d.bekle) return null;
    const b = d.bayrak;
    switch (d.adim) {
        // --- Bölge 1 · Dış Enkaz ---
        case 'uyanis':
            return { tuslar: HAREKET(d.sema), is: d.sema === 'fare' ? 'Gitmek istediğin yere tıkla' : 'Gemiyi hareket ettir', isaret: null, isik: null, sira: 0 };
        case 'kamera':
            return { tuslar: ['Fare Tekeri'], is: 'Yakınlaş ve uzaklaş', isaret: null, isik: null, sira: 1 };
        case 'ilk_temas':
            if (!d.kilit && d.dusmanUzak > 430) return { tuslar: HAREKET(d.sema), is: 'Sarı oku izle, düşmana yaklaş', isaret: 'dusman', isik: null, sira: 2 };
            // Bir kez hedef seçmeyi, bir kez ateş etmeyi öğret — sonra ASLA Sol Tık ↔ Boşluk titremesi yapma!
            if (!ogrendi(d, 'hedef_sec') && !d.kilit) {
                return { tuslar: ['Sol Tık'], is: 'Öndeki düşmana tıkla', isaret: 'dusman', isik: null, sira: 2 };
            }
            if (!ogrendi(d, 'ates')) {
                return { tuslar: ['Boşluk'], is: 'Ateş et', isaret: 'dusman', isik: null, sira: 2 };
            }
            return { tuslar: [], is: 'Öndeki iki düşmanı yen', isaret: 'dusman', isik: null, sira: 2 };

        // --- Bölge 2 · Sessiz Kervan ---
        case 'enkaz':
            return { tuslar: [], is: 'İlerideki gemi enkazına yaklaş', isaret: 'yer', isik: null, sira: 3 };
        case 'izgara': {
            if (!d.gemiAcik) return { tuslar: ['G'], is: 'Gemi penceresini aç', alt: 'Ambarında 3 yeni parça var', isaret: null, isik: 'gemiSimge', sira: 4 };
            if (!varMi(b, EG_BAYRAK.kalkan)) {
                return { tuslar: [], is: 'Kalkanı sarı kareye sürükle', alt: 'R döndürür', isaret: null, isik: 'kalkanParca', sira: 4 };
            }
            if (!varMi(b, EG_BAYRAK.motor)) {
                return { tuslar: [], is: 'Yeşil Motoru sarı kareye sürükle', isaret: null, isik: 'motorParca', sira: 4 };
            }
            if (!varMi(b, EG_BAYRAK.bagla)) {
                return { tuslar: [], is: "Çoğaltıcı'yı sarı kareye sürükle", alt: 'Hem Lazere hem Rokete dokunur', isaret: null, isik: 'cokluParca', sira: 4 };
            }
            return { tuslar: ['G'], is: 'Gemi penceresini kapat', isaret: null, isik: null, sira: 4 };
        }
        case 'taktik':
            // Roket (Q) bir kez gösterilir; V / arkadan zorunlu değil, sağ panelde sabit anlatılır
            if (!ogrendi(d, 'roket') && !varMi(b, EG_BAYRAK.roket)) {
                return { tuslar: ['Q'], is: 'Seçili düşmana roket at', isaret: 'dusman', isik: null, sira: 5 };
            }
            return { tuslar: [], is: varMi(b, EG_BAYRAK.dalga2) ? 'İkinci dalgayı yen' : 'Gelen iki dalgayı yen', isaret: 'dusman', isik: null, sira: 5 };

        // --- Bölge 3 · Gezegen Yörüngesi ---
        case 'hiz_bari':
            return {
                tuslar: ['Shift'],
                is: varMi(b, EG_BAYRAK.ftlGecti) ? 'Shift\'i bırak ve yavaşla' : 'Basılı tut, sarı çizgiyi geç',
                isaret: null,
                isik: 'hizBari',
                sira: 6,
            };
        case 'harita':
            if (d.hedefSecili) return { tuslar: ['Shift'], is: 'Basılı tut, gemi Kızıl Kuşak\'a kendi uçar', isaret: 'yer', isik: null, sira: 7 };
            return {
                tuslar: ogrendi(d, 'harita') ? [] : ['Tab'],
                is: 'Haritadan Kızıl Kuşak\'ı seç',
                isaret: null,
                isik: null,
                sira: 7,
            };

        // --- Bölge 4 · Kızıl Asteroit Kuşağı ---
        case 'damar':
            return { tuslar: ['Boşluk'], is: 'Yakut kayasını kır, sonra parlayanı', isaret: 'dusman', isik: null, sira: 8 };

        // --- Bölge 5 · Kırık Çekirdek & Sistem Bekçisi & Yeni Silah ---
        case 'cekirdek':
            return d.hedefSecili
                ? { tuslar: [], is: 'Shift ile Kırık Çekirdek\'e uç', isaret: 'yer', isik: null, sira: 9 }
                : { tuslar: [], is: 'Haritadan Kırık Çekirdek\'i seç', isaret: 'yer', isik: null, sira: 9 };
        case 'bekci':
            if (varMi(b, EG_BAYRAK.bekciGanimet)) {
                return { tuslar: [], is: 'Yerdeki Yıldırım\'ın adına tıkla', isaret: null, isik: null, sira: 10 };
            }
            return { tuslar: [], is: 'Durma: Bekçi\'nin çevresinde dönerek vur', alt: 'Gemi uçarken de ateş eder', isaret: 'dusman', isik: null, sira: 10 };
        case 'ikinci_silah':
            if (!varMi(b, EG_BAYRAK.silahTakti)) {
                if (!d.gemiAcik) return { tuslar: ogrendi(d, 'gemi') ? [] : ['G'], is: 'Gemi penceresinde Yıldırım\'ı tak', isaret: null, isik: 'gemiSimge', sira: 11 };
                return { tuslar: [], is: 'Yıldırım\'ı sarı şekle sürükle', alt: 'Yer dar, şimdilik zayıf vurur. Gövden olunca taşırsın', isaret: null, isik: 'silahParca', sira: 11 };
            }
            return { tuslar: [d.ikinciTus], is: 'Yeni Yıldırım silahını dene', isaret: 'dusman', isik: null, sira: 11 };
        case 'sicrama':
            return { tuslar: ['J'], is: "Otrar'a sıçra", isaret: null, isik: 'hizBari', sira: 12 };
        case 'isik':
            return { tuslar: [], is: 'İstasyona yanaş', isaret: 'yer', isik: null, sira: 13 };
        // --- Açılış bitti: gövde ve kanatlar ---
        default:
            if (d.govde === 'yok' && d.istasyon) {
                return d.istasyon === 'acik'
                    ? { tuslar: [], is: 'Tersane sekmesinden bir gövde seç', alt: 'İlki bedava. Izgara kuralın ve V yeteneğin ondan gelir', isaret: null, isik: null, sira: 14 }
                    : { tuslar: ['F'], is: 'İstasyonu aç, Tersaneden bir gövde al', isaret: null, isik: null, sira: 14 };
            }
            if (d.govde === 'kanat' && d.istasyon) {
                return d.istasyon === 'acik'
                    ? { tuslar: [], is: 'Tersanede kanatları yaptır', alt: 'Sekiz yuva birden gelir', isaret: null, isik: null, sira: 15 }
                    : { tuslar: ['F'], is: 'Kanatların bedeli hazır: istasyonu aç', isaret: null, isik: null, sira: 15 };
            }
            return null;
    }
}

/** Dış sarı çerçeve (ekipman kareleri artık doğrudan Gemi SVG içinde tam şekil olarak parlar). */
export function rehberIsikSecici(isik: RehberIsik, parcaId?: string | null): string | null {
    if (isik === 'gemiSimge') return '.r-simge[data-id="gemi"]';
    if (isik === 'hizBari') return '.hizbar';
    if (isik === 'kalkanParca' || isik === 'motorParca' || isik === 'cokluParca' || isik === 'silahParca') {
        return parcaId ? `.gp-tas[data-p="${parcaId}"]` : '.gp-a-sekme';
    }
    return null;
}

export class Rehber {
    readonly el: HTMLElement;
    private readonly icEl: HTMLElement;
    private readonly isikEl: HTMLElement;
    private readonly atlaKutu: HTMLElement;
    private readonly atlaBtn: HTMLButtonElement;
    private readonly onaySatir: HTMLElement;
    private sonHtml = '';
    private atlaOnayBitis = 0;

    constructor(private readonly onAtla: () => void) {
        this.el = document.createElement('div');
        this.el.className = 'rehber';
        this.el.hidden = true;
        this.icEl = document.createElement('div');
        this.icEl.className = 'rehber-ic';
        this.el.append(this.icEl);

        // Köşede ince, göze batmayan "Eğitimi Atla" düğmesi ve tek satır onay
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
        this.onaySatir.innerHTML = '<span>Eğitimi bitir, Otrar\'a geç?</span><button type="button" data-evet>Evet</button><button type="button" data-hayir>Hayır</button>';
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

        if (olu || !k) {
            this.el.hidden = true;
            this.isikEl.hidden = true;
            return;
        }
        this.el.hidden = false;
        const tusHtml = !k.tuslar.length
            ? ''
            : k.tuslar.join('') === 'WASD'
                ? '<div class="rehber-wasd"><i></i><span class="tusk">W</span><i></i><span class="tusk">A</span><span class="tusk">S</span><span class="tusk">D</span></div>'
                : `<div class="rehber-tuslar">${k.tuslar.map(t => `<span class="tusk">${t}</span>`).join('')}</div>`;
        const altHtml = k.alt ? `<div class="rehber-alt">${k.alt}</div>` : '';
        const html = `${tusHtml}<div class="rehber-govde"><div class="is">${k.is}</div>${altHtml}</div>`;
        if (html !== this.sonHtml) { this.icEl.innerHTML = html; this.sonHtml = html; }

        // İnce sarı çerçeve: ızgara hedefi artık GemiPenceresi SVG'sinde tam şekil olarak parladığından
        // burada yalnız gemiSimge, hizBari ve ambar kapalıysa .gp-a-sekme hedeflenir.
        let hedef: Element | null = null;
        if (k.isik === 'gemiSimge' || k.isik === 'hizBari') {
            const sec = rehberIsikSecici(k.isik, parcaId);
            hedef = sec ? document.querySelector(sec) : null;
        } else if (k.isik && rehberHedefKareler(k.isik) && parcaId) {
            // Ambar kapalıysa Ambar sekmesini sarı çerçevele (açıksa parça doğrudan .rehber-parca ile parlar)
            if (!document.querySelector(`.gp-tas[data-p="${parcaId}"]`)) {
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
