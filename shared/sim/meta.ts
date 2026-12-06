// Kalıcılık: Kovan'ın seferler arası kaydı (GDD §11) — kaynaklar, yaralar,
// modüller, Derinlik. Saf fonksiyonlar; dosyaya yazmak sunucunun işi.
//
// Anayasa §2.4: Kovan asla kaybolmaz — kötü sefer yara bırakır, hepsi bu.
// Anayasa §2.5: güç yana büyür — her modül tonaj ve güç bütçesinden yer,
// "her şeyi tak" imkânsız (§6.3).

import { emptyHold } from './archetypes';
import { B } from './balance';
import type { Hold, SozlesmeTur } from './types';

// ---------------------------------------------------------------- yaralar

export type YaraTur = 'taret' | 'govde' | 'reaktor' | 'ambar' | 'surucu';

/** §11.1. Aynı yara iki kez olmaz; altıncısı en eskisini kalıcı ize çevirir. */
export const YARALAR: Record<YaraTur, { ad: string; etki: string; maliyet: Partial<Hold> }> = {
    taret: { ad: 'Kırık Taret', etki: 'İskele tareti devre dışı', maliyet: { alasim: 40 } },
    govde: { ad: 'Çatlak Gövde', etki: 'Maks. gövde −%15', maliyet: { alasim: 60 } },
    reaktor: { ad: 'Ölü Reaktör Hattı', etki: 'Reaktör −2 pip', maliyet: { alasim: 30, cekirdek: 10 } },
    ambar: { ad: 'Sızdıran Ambar', etki: 'Çıkışta kargonun %10’u kaybolur', maliyet: { alasim: 25 } },
    surucu: { ad: 'Bozuk Sürücü', etki: 'Kapı şarjı +25 sn', maliyet: { cekirdek: 20 } },
};

// ---------------------------------------------------------------- modüller

export interface ModulTanim {
    id: string;
    ad: string;
    tonaj: number;
    guc: number;
    maliyet: Partial<Hold>;
    etki: string;
}

/** §6.3'ün 10 modülü + Faz 2'nin iki eki (Kalkan Jeneratörü, Otomat Çekirdeği). */
export const MODULLER: ModulTanim[] = [
    { id: 'zirh', ad: 'Ağır Zırh Plakası', tonaj: 3, guc: 0, maliyet: { alasim: 60 }, etki: 'Gövde +%25' },
    { id: 'salvo', ad: 'Salvo Bataryası', tonaj: 2, guc: 2, maliyet: { alasim: 30, cekirdek: 20 }, etki: 'Taret hasarı +%30, atış hızı −%15' },
    { id: 'kargo', ad: 'Kargo Genişletme', tonaj: 2, guc: 0, maliyet: { alasim: 40 }, etki: 'Avcı kargosu +2' },
    { id: 'suru', ad: 'Sürü Hangarı', tonaj: 1, guc: 1, maliyet: { cekirdek: 25, veri: 10 }, etki: 'Yeniden doğma 15 → 8 sn' },
    { id: 'tarayici', ad: 'Uzun Menzil Tarayıcı', tonaj: 0, guc: 2, maliyet: { veri: 30 }, etki: 'Tarayıcı menzili ×2' },
    { id: 'kondansator', ad: 'Sıçrama Kondansatörü', tonaj: 1, guc: 3, maliyet: { cekirdek: 30, veri: 20 }, etki: 'Kapı şarjı −25 sn' },
    { id: 'cekim', ad: 'Çekim Işını', tonaj: 2, guc: 1, maliyet: { alasim: 25, cekirdek: 15 }, etki: 'Kovan 700 br içindeki konteynerleri çeker' },
    { id: 'nanit', ad: 'Onarım Nanitleri', tonaj: 1, guc: 2, maliyet: { alasim: 30, veri: 15 }, etki: 'Yarıklar kendiliğinden kapanır' },
    { id: 'hayalet', ad: 'Hayalet Kaplama', tonaj: 3, guc: 2, maliyet: { cekirdek: 40, veri: 30 }, etki: 'Kancalar avcılarını %40 daha yakından fark eder' },
    { id: 'rafineri', ad: 'Rafineri Yükseltmesi', tonaj: 2, guc: 1, maliyet: { alasim: 20, cekirdek: 20 }, etki: 'Üretim süreleri −%40' },
    { id: 'kalkan', ad: 'Kalkan Jeneratörü', tonaj: 2, guc: 2, maliyet: { alasim: 40, cekirdek: 20 }, etki: 'Kovan’a gelen hasar −%15' },
    { id: 'otomat', ad: 'Otomat Çekirdeği', tonaj: 1, guc: 2, maliyet: { cekirdek: 25, veri: 25 }, etki: 'Otomat verimi %55 → %75' },
];

export const modul = (id: string) => MODULLER.find(m => m.id === id);

// ---------------------------------------------------------------- kayıt

export interface KovanKaydi {
    surum: 1;
    /** Kalıcı kaynaklar (§11.2) — yalnızca Kapı'dan çıkan kargo buraya girer. */
    kaynak: Hold;
    /** I-X (§11.3). Faz 2'de V'e kadar. */
    derinlik: number;
    /** En eski başta. */
    yaralar: YaraTur[];
    /** Kalıcı izler: her biri maks. gövde −%3 (§11.1). */
    izler: number;
    /** Üretilmiş ama takılmamış modüller. */
    depo: string[];
    /** Yuvalardaki modüller. */
    takili: string[];
    sefer: number;
    cikis: number;
}

export const yeniKayit = (): KovanKaydi => ({
    surum: 1,
    kaynak: { alasim: 40, cekirdek: 10, veri: 0, yakit: 80 },
    derinlik: 1, yaralar: [], izler: 0, depo: [], takili: [], sefer: 0, cikis: 0,
});

/** Dosyadan gelen kaydı güvene al: eksik alan varsayılanla, bilinmeyen öğe dışarı. */
export function kayitDuzelt(x: unknown): KovanKaydi {
    const k = yeniKayit();
    if (!x || typeof x !== 'object') return k;
    const o = x as Partial<KovanKaydi>;
    const sayi = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
    for (const r of Object.keys(k.kaynak) as (keyof Hold)[]) k.kaynak[r] = Math.max(0, sayi(o.kaynak?.[r], k.kaynak[r]));
    k.derinlik = Math.max(1, Math.min(B.DERINLIK_MAKS, Math.round(sayi(o.derinlik, 1))));
    k.yaralar = (Array.isArray(o.yaralar) ? o.yaralar : []).filter((y): y is YaraTur => y in YARALAR).slice(0, B.YARA_MAKS);
    k.izler = Math.max(0, Math.round(sayi(o.izler, 0)));
    k.depo = (Array.isArray(o.depo) ? o.depo : []).filter(id => !!modul(id));
    k.takili = (Array.isArray(o.takili) ? o.takili : []).filter(id => !!modul(id)).slice(0, yuvaSayisi(k));
    k.sefer = Math.max(0, Math.round(sayi(o.sefer, 0)));
    k.cikis = Math.max(0, Math.round(sayi(o.cikis, 0)));
    return k;
}

/** §6.3: 8 yuva, Derinlik V'te 10. */
export const yuvaSayisi = (k: KovanKaydi) => B.MODUL_YUVASI + (k.derinlik >= 5 ? 2 : 0);

// ---------------------------------------------------------------- etkiler

/** Yara ve modüllerin sefer boyunca Kovan'a etkisi. Rakip Kovan ETKISIZ kullanır. */
export interface ModEtki {
    /** Maks. gövde çarpanı. */
    govde: number;
    tonaj: number;
    /** Reaktörün kaybettiği pip (modül gücü + ölü hat). */
    pipKaybi: number;
    taretHasar: number;
    /** Taret şarj süresi çarpanı. */
    taretSarj: number;
    /** Avcı yeniden doğma süresi (sn). */
    dogus: number;
    tarayici: number;
    /** Kapı şarjından düşen saniye (eksi = uzar). */
    kapiBonus: number;
    /** Konteyner çekim yarıçapı; 0 = yok. */
    cekim: number;
    /** Yarık kendiliğinden kapanma hızı (1/sn). */
    nanit: number;
    hayalet: boolean;
    /** Rafineri hız çarpanı. */
    rafineri: number;
    /** Kovan'a gelen hasar çarpanı. */
    kalkan: number;
    otomat: number;
    /** Avcı kargosuna eklenen birim. */
    kargo: number;
    /** Çıkışta kaybolan kargo oranı. */
    sizinti: number;
    kirikTaret: boolean;
}

export const ETKISIZ: ModEtki = {
    govde: 1, tonaj: 0, pipKaybi: 0, taretHasar: 1, taretSarj: 1, dogus: B.AVCI_DOGUS,
    tarayici: 1, kapiBonus: 0, cekim: 0, nanit: 0, hayalet: false, rafineri: 1, kalkan: 1,
    otomat: B.OTOMAT_VERIM, kargo: 0, sizinti: 0, kirikTaret: false,
};

export function modulEtkileri(k: KovanKaydi): ModEtki {
    const e: ModEtki = { ...ETKISIZ };
    for (const id of k.takili) {
        const m = modul(id);
        if (!m) continue;
        e.tonaj += m.tonaj;
        e.pipKaybi += m.guc;
        switch (id) {
            case 'zirh': e.govde *= 1.25; break;
            case 'salvo': e.taretHasar *= 1.3; e.taretSarj *= 1.15; break;
            case 'kargo': e.kargo += 2; break;
            case 'suru': e.dogus = 8; break;
            case 'tarayici': e.tarayici *= 2; break;
            case 'kondansator': e.kapiBonus += 25; break;
            case 'cekim': e.cekim = 700; break;
            case 'nanit': e.nanit = 1 / 40; break;
            case 'hayalet': e.hayalet = true; break;
            case 'rafineri': e.rafineri = 1 / 0.6; break;
            case 'kalkan': e.kalkan *= 0.85; break;
            case 'otomat': e.otomat = 0.75; break;
        }
    }
    for (const y of k.yaralar) {
        switch (y) {
            case 'taret': e.kirikTaret = true; break;
            case 'govde': e.govde *= 0.85; break;
            case 'reaktor': e.pipKaybi += 2; break;
            case 'ambar': e.sizinti = 0.1; break;
            case 'surucu': e.kapiBonus -= 25; break;
        }
    }
    e.govde *= Math.pow(0.97, k.izler);
    return e;
}

/** Tonaj hız ve dönüşü düşürür (§15: tonaj başına −%3); çok ağır gemi yine yürür. */
export const tonajCarpani = (tonaj: number) => Math.max(0.4, 1 - tonaj * 0.03);

// ---------------------------------------------------------------- hangar

const yeter = (k: KovanKaydi, m: Partial<Hold>) =>
    (Object.entries(m) as [keyof Hold, number][]).every(([r, n]) => k.kaynak[r] >= n);
const ode = (k: KovanKaydi, m: Partial<Hold>) => {
    for (const [r, n] of Object.entries(m) as [keyof Hold, number][]) k.kaynak[r] -= n;
};

export function yaraOnar(k: KovanKaydi, i: number): boolean {
    const y = k.yaralar[i];
    if (!y || !yeter(k, YARALAR[y].maliyet)) return false;
    ode(k, YARALAR[y].maliyet);
    k.yaralar.splice(i, 1);
    return true;
}

export function modulUret(k: KovanKaydi, id: string): boolean {
    const m = modul(id);
    if (!m || !yeter(k, m.maliyet)) return false;
    ode(k, m.maliyet);
    k.depo.push(id);
    return true;
}

/** Yuva ve güç sınırı: reaktörde en az REAKTOR_MIN pip kalmalı. */
export function modulTak(k: KovanKaydi, id: string): boolean {
    const i = k.depo.indexOf(id);
    if (i < 0 || k.takili.length >= yuvaSayisi(k)) return false;
    const deneme = { ...k, takili: [...k.takili, id] };
    if (B.REAKTOR_PIP - modulEtkileri(deneme).pipKaybi < B.REAKTOR_MIN) return false;
    k.depo.splice(i, 1);
    k.takili.push(id);
    return true;
}

export function modulSok(k: KovanKaydi, id: string): boolean {
    const i = k.takili.indexOf(id);
    if (i < 0) return false;
    k.takili.splice(i, 1);
    k.depo.push(id);
    return true;
}

// ---------------------------------------------------------------- ölçekleme (§12.2)

/** Kalabalık oynamak daha zor ama daha kârlı; her Derinlik kademesi +%12. */
export const zorlukCarpani = (oyuncu: number, derinlik: number) =>
    0.55 + 0.09 * oyuncu + 0.12 * (derinlik - 1);
export const odulCarpani = (oyuncu: number, derinlik: number) =>
    0.70 + 0.06 * oyuncu + 0.12 * (derinlik - 1);

export const DERINLIK_ADI = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

// ---------------------------------------------------------------- sefer

export interface SeferSonucu {
    kacti: boolean;
    /** Kalıcı kaynaklara eklenen (sızıntı düşülmüş). */
    kazanilan: Hold;
    /** Sızdıran Ambar'dan giden birim. */
    sizan: number;
    derinlikOnce: number;
    derinlikSonra: number;
    yeniYaralar: YaraTur[];
    /** Bu seferde kalıcı ize dönen yara sayısı. */
    ize: number;
    /** Kapı'dan ilk çıkan: ganimet +%15, Derinlik +2 (§5.1, §11.3). */
    oncelik: boolean;
    /** Seçilen sözleşme; tamamsa bonusu ganimete eklendi (§13.3). */
    sozlesme: { tur: SozlesmeTur; tamam: boolean; bonus: number } | null;
}

/**
 * Sefer bitti: kargo kalıcı olur ya da gider, Derinlik oynar, kötü sefer yara
 * bırakır (§11). `govdeOrani` bitişteki gövde; `enkaz` Enkaz Modu'na düştü mü.
 * Yara seçimi tohumdan — aynı sefer aynı yarayı verir. `ek`: öncelik primi ve
 * sözleşme — primler toplanır, sızıntı primli ganimetten düşer.
 */
export function seferiKapat(
    k: KovanKaydi, kacti: boolean, ambar: Hold, govdeOrani: number, enkaz: boolean, tohum: number,
    ek: Pick<SeferSonucu, 'oncelik' | 'sozlesme'> = { oncelik: false, sozlesme: null },
): SeferSonucu {
    const e = modulEtkileri(k);
    const oncelik = kacti && ek.oncelik;
    const carpan = 1 + (oncelik ? B.ONCELIK_PRIMI : 0) + (kacti && ek.sozlesme?.tamam ? ek.sozlesme.bonus : 0);
    const kazanilan = emptyHold();
    let sizan = 0;
    if (kacti) {
        for (const r of Object.keys(ambar) as (keyof Hold)[]) {
            const ham = Math.round(ambar[r] * carpan);
            const giden = Math.round(ham * e.sizinti);
            kazanilan[r] = ham - giden;
            sizan += giden;
            k.kaynak[r] += kazanilan[r];
        }
    }

    const derinlikOnce = k.derinlik;
    k.derinlik = Math.max(1, Math.min(B.DERINLIK_MAKS, k.derinlik + (kacti ? (oncelik ? 2 : 1) : -1)));
    k.sefer++;
    if (kacti) k.cikis++;

    // Kötü sefer yara bırakır: kaybedilen sefer 2 (Enkaz'a düştüyse 3),
    // gövdesi yarının altında kaçan Kovan 1.
    const adet = kacti ? (govdeOrani < 0.5 ? 1 : 0) : (enkaz ? 3 : 2);
    const yeniYaralar: YaraTur[] = [];
    let ize = 0;
    let r = tohum >>> 0;
    for (let i = 0; i < adet; i++) {
        if (k.yaralar.length >= B.YARA_MAKS) { k.yaralar.shift(); k.izler++; ize++; }
        const bos = (Object.keys(YARALAR) as YaraTur[]).filter(y => !k.yaralar.includes(y));
        if (!bos.length) break;
        r = (Math.imul(r ^ (r >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
        const y = bos[r % bos.length];
        k.yaralar.push(y);
        yeniYaralar.push(y);
    }

    return { kacti, kazanilan, sizan, derinlikOnce, derinlikSonra: k.derinlik, yeniYaralar, ize,
        oncelik, sozlesme: ek.sozlesme };
}
