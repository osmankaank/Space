// Laboratuvar: seçili parçanın kartı ve yedi işlem, her maden kartın tek satırını değiştirir.
// Yetmeyen madenin düğmesi "Haritada bul"dur. Kuralları yazmaz: neyin olmadığını çekirdeğin kendisine sorar.

import type { LabIs, Niyet } from '../../../shared/oyun/evren';
import { acikKareler, dahiliYenile, donustur, kalibreEt, muhurle, verimle, yukselt, type Kayit } from '../../../shared/oyun/kayit';
import { ASIRI_ONIKS, BEDEL, MADENLER, MADEN_TURLERI, PLAKA_MADEN, kalibreBedeli, type MadenKesesi, type MadenTur } from '../../../shared/oyun/maden';
import { BILE_KREDI, BIRLESTIRME_BEDELI, SOK_OZ, TURLER, parcaAdi, parcaSekli, sekilTasinmis, sigarMi, yapiHesapla, type Hucre, type Parca } from '../../../shared/oyun/parca';
import { tas } from '../harita/panel';
import { centik, izgaraOnizlemeSvg, parcaKarti, parcaSirala, sayi } from './gemi';
import { ikon } from './ikonlar';

export interface LabSatir { is: LabIs; maden: MadenTur; bedel: number; var_: number; uygun: boolean; neden: string }

const ISLER: readonly { is: LabIs; maden: MadenTur; ad: string }[] = [
    { is: 'kalibre', maden: 'kukurt', ad: 'Kalibre et' },
    { is: 'donustur', maden: 'bakir', ad: 'Türünü değiştir' },
    { is: 'yukselt', maden: 'yakut', ad: 'Rengini yükselt' },
    { is: 'verim', maden: 'elmas', ad: 'Verimi yenile' },
    { is: 'dahili', maden: 'kobalt', ad: 'Dahilileri yenile' },
    { is: 'sekil', maden: 'iridyum', ad: 'Şeklini değiştir' },
    { is: 'asiri', maden: 'oniks', ad: 'Aşırı yükle' },
];
const bol = Object.fromEntries(MADEN_TURLERI.map(t => [t, 1e6])) as MadenKesesi;

/** Maden dışında bir engel varsa nedeni: iş, madeni bol bir kopyada denenir. */
function engel(is: LabIs, p: Parca, k: Kayit): string {
    const q = { ...p }, d: Kayit = { ...k, parcalar: [q], izgara: [], cubuk: [], izgaralar: {}, cubuklar: {}, maden: { ...bol } }, zar = () => 0;
    if (is === 'sekil') return p.muhurlu ? 'Bu modül işlenmez' : sekilYerleri(parcaSekli(p)).length ? '' : 'Tek karelik modül';
    const r = is === 'kalibre' ? kalibreEt(d, p.id) : is === 'donustur' ? donustur(d, p.id, 1, zar) : is === 'yukselt' ? yukselt(d, p.id, zar)
        : is === 'verim' ? verimle(d, p.id, zar) : is === 'dahili' ? dahiliYenile(d, p.id, zar) : muhurle(d, p.id, zar);
    return r.tamam ? '' : r.neden ?? '';
}

export function labSatirlari(p: Parca, k: Kayit): LabSatir[] {
    return ISLER.map(({ is, maden }) => {
        const bedel = is === 'kalibre' ? kalibreBedeli(p.kalite ?? 0) : is === 'asiri' ? ASIRI_ONIKS : BEDEL[is as keyof typeof BEDEL][p.n];
        const neden = engel(is, p, k), var_ = k.maden[maden];
        return { is, maden, bedel, var_, uygun: !neden && var_ >= bedel, neden };
    });
}

/** Parçaya yapılabilecek işlerden madeni yetmeyenlerinki. */
export const eksikMadenler = (p: Parca | null, k: Kayit): MadenTur[] => (p ? labSatirlari(p, k).filter(s => !s.neden && !s.uygun).map(s => s.maden) : []);

/** Taşınabilecek bütün kareler: [alınan, konan]. */
function sekilYerleri(sekil: readonly Hucre[], yalniz?: Hucre): [Hucre, Hucre][] {
    const out: [Hucre, Hucre][] = [];
    for (const al of yalniz ? [yalniz] : sekil) {
        for (let y = -1; y <= 6; y++) for (let x = -1; x <= 6; x++) if (sekilTasinmis(sekil, al, [x, y])) out.push([al, [x, y]]);
    }
    return out;
}

export class Laboratuvar {
    private secili: string | null = null;
    /** Açık şekil ızgarası: kaldırılan ve konan kare. */
    private sekil: { al: Hucre | null; koy: Hucre | null } | null = null;
    private asiriT = 0;
    private kayit: Kayit | null = null;

    constructor(private b: { niyet(n: Niyet): void; bul(m: MadenTur): void; yenile(): void }) {}

    /** Son seçilen parçanın eksik madenleri: harita ve varış kartı bunları öne çıkarır. */
    eksik(): MadenTur[] {
        const k = this.kayit;
        return k ? eksikMadenler(k.parcalar.find(p => p.id === this.secili) ?? null, k) : [];
    }

    /** Yeni kayıt geldi: seçim hâlâ duruyor mu. */
    guncelle(k: Kayit): void {
        this.kayit = k;
        if (this.secili && !k.parcalar.some(p => p.id === this.secili)) { this.secili = null; this.sekil = null; }
    }

    html(k: Kayit, kredi: number): string {
        this.guncelle(k);
        const takili = new Set(k.izgara.map(z => z.p)), l = k.parcalar.filter(p => TURLER[p.tur].sinif !== 'plaka').sort(parcaSirala);
        const gemide = l.filter(p => takili.has(p.id)), ambar = l.filter(p => !takili.has(p.id));
        this.secili ??= (gemide[0] ?? ambar[0])?.id ?? null;
        const sec = l.find(p => p.id === this.secili) ?? null;
        const oge = (p: Parca, gemideMi: boolean) => {
            const zarSnf = p.zar ? (p.zar >= 115 ? ' verim-iyi' : p.zar < 95 ? ' verim-dusuk' : '') : '';
            return `<button class="ocak-oge n${p.n}${sec?.id === p.id ? ' secili' : ''}${p.essiz ? ' essiz' : ''}${p.muhurlu ? ' muhurlu' : ''}${gemideMi ? ' takili' : ''}" data-lab-sec="${p.id}">
                ${ikon(p.tur, 16)}<span class="ad">${parcaAdi(p)}${p.kalite ? ` +${p.kalite}` : ''}</span>${gemideMi ? '<span class="takili-rozet">TAKILI</span>' : ''}${centik(p.n)}<span class="ara"></span>
                ${p.taslar?.length ? `<span class="kucuk vurgu">✦${p.taslar.length}</span>` : ''}${p.zar ? `<span class="kucuk soluk${zarSnf}">%${p.zar}</span>` : ''}</button>`;
        };
        const grup = (ad: string, liste: Parca[], g: boolean) => liste.length ? `<div class="ocak-grup-baslik">${ad} (${liste.length})</div>${liste.map(p => oge(p, g)).join('')}` : '';
        const plaka = MADEN_TURLERI.filter(t => t !== 'oniks'), plakaEksik = plaka.find(t => k.maden[t] < PLAKA_MADEN);
        return `<div class="lab-kese">${MADEN_TURLERI.map(t => `<span class="${k.maden[t] ? '' : 'soluk'}" title="${MADENLER[t].ad}">${tas(t, 15)}${sayi(k.maden[t])}</span>`).join('')}</div>
            <div class="ocak-kutu"><div class="ocak-liste">${l.length ? grup('Gemide', gemide, true) + grup('Ambar', ambar, false) : '<div class="kucuk soluk">İşlenecek modül yok.</div>'}</div>
            ${sec ? this.sagHtml(sec, k, kredi, takili.has(sec.id)) : ''}</div>
            <div class="lab-satir lab-plaka">${ikon('plaka', 16)}<span class="ad">Gövde Plakası üret</span><span class="kucuk soluk">${plaka.map(t => tas(t, 11)).join('')} ${PLAKA_MADEN}'er</span><span class="ara"></span>
                <button class="dugme kucuk-d${plakaEksik ? ' ikincil' : ''}" ${plakaEksik ? `data-lab-bul="${plakaEksik}"` : 'data-lab-is="plaka"'}>${plakaEksik ? 'Haritada bul' : 'Üret'}</button></div>`;
    }

    private sagHtml(p: Parca, k: Kayit, kredi: number, takili: boolean): string {
        if (this.sekil) return `<div class="ocak-sag">${this.sekilHtml(p, k, this.sekil)}</div>`;
        const onay = performance.now() - this.asiriT < 4000;
        const krediBedeli = (is: LabIs) => is === 'kalibre' ? BILE_KREDI : is === 'yukselt' ? BIRLESTIRME_BEDELI[p.n] : 0;
        const satir = ({ is, maden, bedel, var_, uygun, neden }: LabSatir) => {
            const kr = krediBedeli(is), ad = ISLER.find(q => q.is === is)!.ad;
            const dugme = neden ? `<span class="kucuk soluk lab-neden">${neden}</span>`
                : uygun ? `<button class="dugme kucuk-d${is === 'asiri' ? ' muhur-btn' : ''}" data-lab-is="${is}">${is === 'asiri' && onay ? 'Emin misin?' : is === 'sekil' ? 'Aç' : 'Yap'}</button>`
                : `<button class="dugme ikincil kucuk-d" data-lab-bul="${maden}">Haritada bul</button>`;
            return `<div class="lab-satir" data-satir="${is}" title="${MADENLER[maden].is}">${tas(maden, 17)}<span class="ad">${ad}${kr && !neden ? `<small class="${kredi < kr ? 'kotu' : 'soluk'}">${sayi(kr)} Kredi</small>` : ''}</span>
                ${neden ? '' : `<b class="lab-bedel${var_ < bedel ? ' kotu' : ''}">${sayi(var_)} / ${bedel}</b>`}${dugme}</div>`;
        };
        return `<div class="ocak-sag"><div class="ocak-kart">${parcaKarti(p, null)}</div>
            <div class="lab-isler">${labSatirlari(p, k).map(satir).join('')}</div>
            <button class="dugme ikincil kucuk-d" data-lab-sok="${p.id}" ${takili ? 'disabled' : ''}>${takili ? 'Ayrıştırmak için gemiden çıkar' : `Ayrıştır (+${SOK_OZ[p.n]} Öz)`}</button></div>`;
    }

    /** Bir kareye tıkla, kalkar; sarı yerlerden birine tıkla, oturur. Takılıysa gemideki hâli altta görünür. */
    private sekilHtml(p: Parca, k: Kayit, { al, koy }: { al: Hucre | null; koy: Hucre | null }): string {
        const s = parcaSekli(p), ayni = (a: Hucre | null, x: number, y: number) => !!a && a[0] === x && a[1] === y;
        const yerler = al ? sekilYerleri(s, al).map(([, q]) => q) : [], yeni = al && koy ? sekilTasinmis(s, al, koy) : null;
        const en = Math.max(...s.map(h => h[0])) + 1, boy = Math.max(...s.map(h => h[1])) + 1;
        let kare = '';
        for (let y = -1; y <= boy; y++) for (let x = -1; x <= en; x++) {
            const dolu = s.some(h => ayni(h, x, y)), bos = yerler.some(h => ayni(h, x, y));
            const sinif = ayni(koy, x, y) ? 'yeni' : ayni(al, x, y) ? 'kalkti' : dolu ? 'dolu' : bos ? 'olur' : '';
            kare += sinif ? `<button class="${sinif}" data-lab-kare="${x},${y}" aria-label="${dolu ? 'Kareyi kaldır' : 'Buraya koy'}"></button>` : '<i></i>';
        }
        let onizleme = '';
        const y = k.izgara.find(z => z.p === p.id);
        if (yeni && y) {
            const parcalar = k.parcalar.map(q => (q.id === p.id ? { ...q, ozelSekil: yeni } : q)), sigar = sigarMi(k.gemi, parcalar, k.izgara.filter(z => z.p !== p.id), y, acikKareler(k));
            const izgara = sigar ? k.izgara : k.izgara.filter(z => z.p !== p.id);
            onizleme = `${sigar ? '' : '<div class="kucuk kotu">Yerine sığmıyor, ambara iner.</div>'}<div class="lab-golge">${izgaraOnizlemeSvg(k.gemi, parcalar, izgara, acikKareler(k), yapiHesapla(k.gemi, parcalar, izgara, acikKareler(k), k.cubuk))}</div>`;
        }
        return `<div class="ocak-kart"><div class="baslik n${p.n}">${parcaAdi(p)}</div>
                <div class="kucuk soluk">${!al ? 'Kaldırılacak kareye tıkla.' : 'Sarı yerlerden birine tıkla.'}</div>
                <div class="lab-kareler n${p.n}" style="grid-template-columns:repeat(${en + 2},26px)">${kare}</div>${onizleme}</div>
            <div class="satir" style="gap:6px"><button class="dugme ikincil kucuk-d" data-lab-vazgec>Vazgeç</button><span class="ara"></span>
                <button class="dugme kucuk-d" data-lab-sekil ${yeni ? '' : 'disabled'}>${tas('iridyum', 13)} ${BEDEL.sekil[p.n]} · Değiştir</button></div>`;
    }

    bagla(g: HTMLElement): void {
        const her = (ad: string, fn: (v: string, el: HTMLElement) => void) => g.querySelectorAll<HTMLElement>(`[data-${ad}]`).forEach(el => { el.onclick = () => fn(el.getAttribute(`data-${ad}`)!, el); });
        her('lab-sec', id => { this.secili = id; this.sekil = null; this.asiriT = 0; this.b.yenile(); });
        her('lab-bul', m => this.b.bul(m as MadenTur));
        her('lab-sok', p => { this.b.niyet({ t: 'sok', p }); this.secili = null; });
        her('lab-is', v => {
            const is = v as LabIs, p = this.secili ?? undefined;
            if (is === 'sekil') { this.sekil = { al: null, koy: null }; this.b.yenile(); return; }
            if (is === 'asiri' && performance.now() - this.asiriT >= 4000) { this.asiriT = performance.now(); this.b.yenile(); return; }   // geri alınmaz: iki tıklama
            this.asiriT = 0;
            this.b.niyet(is === 'plaka' ? { t: 'lab', is } : { t: 'lab', is, p });
        });
        her('lab-kare', (v, el) => {
            const h = v.split(',').map(Number) as [number, number];
            this.sekil = el.classList.contains('olur') || el.classList.contains('yeni') ? { al: this.sekil!.al, koy: h } : { al: h, koy: null };
            this.b.yenile();
        });
        her('lab-vazgec', () => { this.sekil = null; this.b.yenile(); });
        her('lab-sekil', () => {
            const s = this.sekil;
            if (s?.al && s.koy && this.secili) this.b.niyet({ t: 'lab', is: 'sekil', p: this.secili, al: [...s.al], koy: [...s.koy] });
            this.sekil = null;
            this.b.yenile();
        });
        // Satırın üstüne gelince kartta değişecek yer parlar
        const kart = g.querySelector<HTMLElement>('.ocak-kart');
        g.querySelectorAll<HTMLElement>('[data-satir]').forEach(el => {
            el.onmouseenter = () => { if (kart) kart.dataset.vurgu = el.dataset.satir!; };
            el.onmouseleave = () => { if (kart) delete kart.dataset.vurgu; };
        });
    }
}
