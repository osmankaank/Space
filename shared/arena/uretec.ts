// Rakip gemileri: tema seçer, iskeleti kurar, parçaları dizer. Silahlar kirişlerin ucuna konur: koparılacak yer görünsün.

import { KODLAR, PARCA, tanim, type Esya, type GemiPlani, type ParcaKod, type Yer } from './tanim';
import { enIyiYer } from './izgara';
import { rastgele, type Kaya } from './savas';
import type { Huy } from './pilot';

export interface Tema { ad: string; silah: ParcaKod[]; destek: ParcaKod[]; ek: ParcaKod[]; zirh: number; motor: number; huy: Partial<Huy>; ilk: number }

export const TEMA: Record<string, Tema> = {
    acemi: { ad: 'Acemi', silah: ['lazer'], destek: ['hizlandirici'], ek: [], zirh: 0.6, motor: 1, huy: {}, ilk: 1 },
    avci: { ad: 'Avcı', silah: ['lazer', 'lazer', 'isin'], destek: ['hizlandirici', 'cogaltici', 'delici'], ek: ['atilma', 'miknatis'], zirh: 0.5, motor: 1.4, huy: { mesafe: 0.95 }, ilk: 1 },
    pompaci: { ad: 'Pompacı', silah: ['sacma', 'sacma', 'lazer'], destek: ['agirlastirici', 'cogaltici', 'atesleyici'], ek: ['atilma', 'kanca'], zirh: 1.2, motor: 1.2, huy: { mesafe: 0.8 }, ilk: 1 },
    roketci: { ad: 'Roketçi', silah: ['roket', 'roket', 'lazer'], destek: ['genisletici', 'cogaltici', 'atesleyici'], ek: ['mayin', 'sok'], zirh: 0.8, motor: 1, huy: { mesafe: 1.15 }, ilk: 2 },
    mayinci: { ad: 'Mayıncı', silah: ['lazer', 'roket'], destek: ['dondurucu', 'hizlandirici'], ek: ['mayin', 'mayin', 'sok'], zirh: 1, motor: 1.1, huy: { mesafe: 1 }, ilk: 2 },
    bicici: { ad: 'Biçici', silah: ['testere', 'testere', 'sacma'], destek: ['genisletici', 'emici', 'atesleyici'], ek: ['atilma', 'kanca'], zirh: 1.3, motor: 1.6, huy: { mesafe: 0.6, kokpit: 0.2 }, ilk: 3 },
    plazmaci: { ad: 'Plazmacı', silah: ['plazma', 'plazma', 'lazer'], destek: ['genisletici', 'agirlastirici', 'atesleyici', 'gudumleyici'], ek: ['kalkan', 'sok'], zirh: 1, motor: 0.9, huy: { mesafe: 1 }, ilk: 3 },
    isinci: { ad: 'Işıncı', silah: ['isin', 'isin', 'lazer'], destek: ['delici', 'iletken', 'dondurucu', 'emici'], ek: ['kalkan', 'atilma'], zirh: 0.9, motor: 1.2, huy: { mesafe: 0.85 }, ilk: 3 },
    keskin: { ad: 'Keskin', silah: ['ray', 'ray', 'lazer'], destek: ['agirlastirici', 'delici', 'hizlandirici', 'iletken'], ek: ['atilma', 'mayin'], zirh: 0.5, motor: 1.2, huy: { mesafe: 1.25, kokpit: 0.7 }, ilk: 4 },
    droncu: { ad: 'Droncu', silah: ['dron', 'dron', 'roket'], destek: ['iletken', 'hizlandirici', 'sektirici'], ek: ['kalkan', 'onarim'], zirh: 1, motor: 1, huy: { mesafe: 1.2 }, ilk: 5 },
    kale: { ad: 'Kale', silah: ['lazer', 'plazma', 'roket'], destek: ['sektirici', 'cogaltici', 'gudumleyici'], ek: ['kalkan', 'onarim', 'sok'], zirh: 2.4, motor: 0.9, huy: { mesafe: 0.9 }, ilk: 5 },
};
export type TemaAd = keyof typeof TEMA;

const ADLAR = ['Poyraz', 'Karga', 'Kuzgun', 'Çakal', 'Barut', 'Bozkurt', 'Yılan', 'Kıvılcım', 'Fırtına', 'Gölge', 'Taş', 'Atmaca', 'Doru', 'Demir', 'Kül', 'Sis', 'Akrep', 'Tilki', 'Şahin', 'Buz', 'Diken', 'Kara', 'Rüzgâr', 'Kor', 'Yaban', 'Şimşek', 'Kaya', 'Ayaz', 'Deli', 'Toz'];

export interface Rakip { ad: string; tema: TemaAd; plan: GemiPlani; huy: Huy; tohum: number; seviye: number; zor: number; /** Yanındaki gemiler. */ ekip?: GemiPlani[]; /** Dev av: taşıdığı özel parça. */ dev?: ParcaKod; /** Bir oyuncunun gemisi. */ konuk?: boolean }

const kademe = (sev: number, r: number): number => {
    const o = (sev - 1) * 0.38 + r * 1.3 - 0.6;   // 1. dövüş hep gri, 10.'da mavi-mor
    return Math.max(0, Math.min(4, Math.floor(o)));
};

/** Dövüş başına denk rakibin parça sayısı (kokpit hariç): oyuncunun ulaştığı büyüklüğe göre ölçüldü (tools/arena/turbot.ts). */
const BUYUKLUK = [3, 5, 7, 9, 11, 15, 20, 27, 34, 40];
const buyukluk = (sev: number): number => BUYUKLUK[Math.max(0, Math.min(9, sev - 1))];

let no = 1;
export const yeniEsya = (kod: ParcaKod, renk = 0): Esya => ({ id: no++, kod, renk });
/** Kayıttan dönünce kimlikler çakışmasın. */
export const kimlikIlerlet = (en: number): void => { no = Math.max(no, en + 1); };

export function gemiUret(sev: number, parca: number, temaAd: TemaAd, r: () => number, ozel?: ParcaKod): GemiPlani {
    const T = TEMA[temaAd], plan: GemiPlani = { ad: '', yerler: [{ esya: yeniEsya('kokpit'), x: 0, z: 0, d: 0 }] };
    const uygun = (l: ParcaKod[]): ParcaKod[] => { const u = l.filter(k => tanim(k).ilk <= sev + 1); return u.length ? u : l.slice(0, 1); };
    const sec = (l: ParcaKod[]): ParcaKod => l[Math.floor(r() * l.length)];
    const koy = (kod: ParcaKod, yan = 0, deg?: Yer): Yer | null => {
        const y = enIyiYer(plan, yeniEsya(kod, tanim(kod).tur === 'govde' ? Math.min(2, kademe(sev, r())) : kademe(sev, r())), r, yan, deg);
        if (y) plan.yerler.push(y);
        return y;
    };
    let n = 0;
    const ekle = (kod: ParcaKod, yan = 0, deg?: Yer): Yer | null => { const y = koy(kod, yan, deg); if (y) n++; return y; };
    ekle(sec(uygun(T.silah)), 0);
    ekle('motor', 0);
    // Devin özel parçası gövde dolmadan, bir kirişin ucuna
    if (ozel && tanim(ozel).tur !== 'destek') { const k = koy('uzunkiris', 1), y = k && enIyiYer(plan, yeniEsya(ozel, 2), r, 1, k); if (y) plan.yerler.push(y); }
    let adim = 0;
    while (n < parca && adim++ < 60) {
        const q = adim % 6;
        if (q === 1 || q === 4) {
            // Kanat: kiriş ve ucunda silah
            const k = ekle(r() < 0.35 && sev > 2 ? 'uzunkiris' : 'kiris', 1);
            if (k) { const s = ekle(sec(uygun(T.silah)), 1, k); if (s && r() < 0.75) ekle(sec(uygun(T.destek)), 1, s); }
        } else if (q === 2) { if (r() < 0.9 * T.motor) ekle(r() < 0.7 || sev < 3 ? 'motor' : 'yanitici', r() < 0.6 ? 1 : 0); }
        else if (q === 3) { if (r() < 0.75 * T.zirh) ekle(sev >= 5 && T.zirh > 1 && r() < 0.5 ? 'agirzirh' : sev >= 5 && r() < 0.15 ? 'ayna' : 'zirh', 1); }
        else if (q === 5) { const u = T.ek.filter(k => tanim(k).ilk <= sev + 1); if (u.length) ekle(sec(u), tanim(u[0]).tur === 'pasif' ? 1 : 0); }
        else { ekle(sec(uygun(T.destek)), r() < 0.5 ? 1 : 0); }
    }
    return plan;
}

/** `sev` 1..10. `zor` −1 kolay, 0 denk, 1 zor: parça sayısı ve pilotun ustalığı. */
/** Gerçek bir oyuncunun yaptığı gemi, yapay pilotla. */
export function konukRakip(plan: GemiPlani, sev: number, tohum: number): Rakip {
    return { ad: plan.ad, tema: 'avci', plan, huy: { beceri: Math.min(0.92, 0.2 + sev * 0.07), toplar: true, mesafe: 0.9, kokpit: 0.35 }, tohum, seviye: sev, zor: 1, konuk: true };
}
export const buyuklukFarki = (plan: GemiPlani, sev: number): number => (plan.yerler.length - 1) / buyukluk(sev);

export function rakipUret(sev: number, zor: number, tohum: number, haric: TemaAd[] = []): Rakip {
    const r = rastgele(tohum), aday = Object.keys(TEMA).filter(t => TEMA[t].ilk <= sev && !haric.includes(t) && (sev === 1 || t !== 'acemi'));
    const tema = aday[Math.floor(r() * aday.length)] ?? 'avci', T = TEMA[tema];
    const parca = Math.max(2, Math.round(buyukluk(sev) * (1 + zor * 0.17)));
    const plan = gemiUret(sev, parca, tema, r), ad = ADLAR[Math.floor(r() * ADLAR.length)];
    plan.ad = ad;
    const huy: Huy = { beceri: Math.min(0.95, 0.12 + sev * 0.058 + zor * 0.08), toplar: zor > 0 && sev >= 5, mesafe: 1, kokpit: 0.3 + r() * 0.3, ...T.huy };
    return { ad, tema, plan, huy, tohum, seviye: sev, zor };
}

const DEV_AD = ['Kıyamet', 'Yutan', 'Demirbaş', 'Karabasan', 'Son Nefes', 'Kördüğüm', 'Taşkın', 'Zelzele'];
/** Dev av: büyük, ağır zırhlı; özel parçası bir kirişin ucunda durur, koparılsın diye. */
export function devUret(sev: number, ozel: ParcaKod, tohum: number): Rakip {
    const r = rastgele(tohum), tema = (Object.keys(TEMA) as TemaAd[]).filter(t => TEMA[t].ilk <= sev && t !== 'acemi' && t !== 'bicici');
    const t = ozel === 'kiskac' ? 'pompaci' : tema[Math.floor(r() * tema.length)], T = TEMA[t];
    const plan = gemiUret(sev, Math.round(buyukluk(sev) * (sev > 6 ? 0.76 : 0.6)), t, r, ozel);
    if (tanim(ozel).tur === 'destek') { const s = plan.yerler.filter(y => tanim(y.esya.kod).tur === 'silah').sort((a, b) => b.x - a.x); for (const q of s) { const y = enIyiYer(plan, yeniEsya(ozel, 2), r, 1, q); if (y) { plan.yerler.push(y); break; } } }
    if (!plan.yerler.some(y => y.esya.kod === ozel)) { const y = enIyiYer(plan, yeniEsya(ozel, 2), r, 1); if (y) plan.yerler.push(y); }
    for (let i = 0; i < sev / 4; i++) { const y = enIyiYer(plan, yeniEsya(sev > 6 ? 'agirzirh' : 'zirh', 1), r, 1); if (y) plan.yerler.push(y); }
    const ad = DEV_AD[Math.floor(r() * DEV_AD.length)];
    plan.ad = ad;
    return { ad, tema: t, plan, huy: { beceri: Math.min(0.9, sev * 0.08), toplar: true, mesafe: 0.9, kokpit: 0.35, ...T.huy }, tohum, seviye: sev, zor: 1, dev: ozel };
}

/** İkili ya da sürü: gemiler küçük ama çok; koparılacak şey de çok. */
export function ekipUret(sev: number, tohum: number): Rakip {
    const r = rastgele(tohum ^ 0x77), suru = sev >= 6 && r() < 0.5, n = suru ? 5 + Math.floor(sev / 3) : 2, a = rakipUret(sev, 0, tohum), top = buyukluk(sev);
    const T = Object.keys(TEMA).filter(t => TEMA[t].ilk <= sev && t !== 'acemi');
    const yap = (): GemiPlani => { const p = gemiUret(sev, Math.max(2, Math.round(top * (suru ? 0.17 : 0.62))), T[Math.floor(r() * T.length)], r); p.ad = ADLAR[Math.floor(r() * ADLAR.length)]; return p; };
    const plan = yap(), ekip = Array.from({ length: n - 1 }, yap);
    if (suru) plan.ad = 'Sürü';
    return { ...a, ad: suru ? 'Sürü' : `${plan.ad} ve ${ekip[0].ad}`, plan, ekip, zor: 0, huy: { ...a.huy, beceri: a.huy.beceri * 0.85, toplar: false } };
}

/** Dövüş yeri: ilk iki dövüş boş, sonra kaya düzenleri. */
export function yerUret(sev: number, tohum: number): Kaya[] {
    const r = rastgele(tohum ^ 0x5bd1), n = sev < 3 ? 0 : Math.floor(r() * 6), out: Kaya[] = [];
    for (let i = 0; i < n * 8 && out.length < n; i++) {
        const a = r() * 6.283, d = 60 + r() * 230, k = { x: Math.sin(a) * d, z: Math.cos(a) * d, r: 18 + r() * 26, tohum: Math.floor(r() * 1e6) };
        if (Math.abs(Math.hypot(k.x, k.z) - 190) < k.r + 50 && Math.abs(k.x) < 90) continue;   // doğuş yerleri açık kalsın
        if (out.every(o => Math.hypot(o.x - k.x, o.z - k.z) > o.r + k.r + 60)) out.push(k);
    }
    return out;
}
export const PARCA_SAYISI = KODLAR.length;
export const oduller = (sev: number, r: () => number, adet: number, ek = 0): Esya[] => {
    const h = KODLAR.filter(k => PARCA[k].sans > 0 && PARCA[k].ilk <= sev + 1), out: Esya[] = [];
    while (out.length < adet && h.length) {
        const top = h.reduce((a, k) => a + PARCA[k].sans, 0);
        let q = r() * top, i = 0;
        while (q > PARCA[h[i]].sans && i < h.length - 1) q -= PARCA[h[i++]].sans;
        out.push(yeniEsya(h.splice(i, 1)[0], Math.min(4, kademe(sev, r()) + ek)));
    }
    return out;
};
