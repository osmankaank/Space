// Bir yıldız sistemi: sürü, elitler, enkazlar, boss, taşıma gemisi (§4, §6).
// Sunucu 20 Hz koşturur; istemci yalnızca kendi gemisini tahmin eder
// (gemiHareket burada, ikisi de aynı fonksiyonu çağırır). Three.js YOK.

import { D, seviyeCan, seviyeHasar, seviyeKredi, suruHedefi } from './denge';
import { parcaZarla, type ParcaZari } from './ganimet';
import { zarci, type DugumTur } from './harita';
import type { SilahYapi, TurId, Yapi } from './parca';

export type Faz = 'hangar' | 'savas' | 'boss' | 'sandik' | 'bitti' | 'istasyon' | 'tahliye';
export type DusmanTur = 'suru' | 'elit' | 'boss';

export interface Gemi {
    id: string;
    ad: string;
    x: number;
    z: number;
    yon: number;
    hedef: { x: number; z: number } | null;
    can: number;
    kalkan: number;
    kalkanBekle: number;
    yapi: Yapi;
    /** Seçili düşman (sol tık). Seçmek ateş etmek değildir (DarkOrbit). */
    kilit: number | null;
    /** Boşluk saldırıyı açar; yalnızca Ctrl+tık kapatır. */
    saldiri: boolean;
    /** Silah parça id → kalan bekleme. */
    cd: Record<string, number>;
    olu: boolean;
    /** Doğuşa kalan sn; -1: yedek yok, sıradaki sistemi bekler. */
    dogus: number;
    olumsuz: boolean;
    hizCarpani: number;
}

export interface Dusman {
    id: number;
    tur: DusmanTur;
    x: number;
    z: number;
    yon: number;
    can: number;
    maxCan: number;
    hiz: number;
    hasar: number;
    yaricap: number;
    cd: number;
    yavas: number;
    yavasOran: number;
    /** Savunduğu enkaz. */
    enkaz: string | null;
    /** Boss saldırı sayacı ve sırası. */
    saldiriT: number;
    sira: number;
    final: boolean;
    olu: boolean;
}

export interface Enkaz {
    id: string;
    x: number;
    z: number;
    /** 0 kapalı, 1 savunuluyor, 2 açık. */
    durum: 0 | 1 | 2;
    kalan: number;
}

export interface KrediParca { id: number; x: number; z: number; deger: number }
export interface DusenParca { id: number; x: number; z: number; parca: ParcaZari; sahip: string }
export interface Mayin {
    id: number; sahip: string; x: number; z: number;
    kurulma: number; omur: number; silah: SilahYapi;
}

/** Boss saldırısının kırmızı alanı (§4): önce görünür, sonra vurur. */
export interface KirmiziAlan {
    id: number;
    /** 0 daire, 1 halka, 2 şerit. */
    sekil: 0 | 1 | 2;
    x: number; z: number;
    /** Daire: yarıçap; halka: iç; şerit: yarım en. */
    r: number;
    /** Halka: dış yarıçap. */
    r2: number;
    /** Şerit ucu. */
    x2: number; z2: number;
    kalan: number;
    toplam: number;
    hasar: number;
}

/** Yolda olan vuruş: varınca işler (lazer ve roket güdümlü, ıskalamaz). */
interface Ucan {
    kaynak: string | number;
    hedef: number | string;
    kalan: number;
    hasar: number;
    silah: SilahYapi | null;
    tur: 'lazer' | 'roket' | 'dron' | 'dusman';
    zincir: number;
    vurulan: number[];
    ox: number; oz: number;
}

export interface Tasima {
    x: number; z: number; yon: number;
    can: number; maxCan: number;
    kalan: number;
}

/** Silah kodları ('a' olayı): istemci mermiyi buna göre çizer. */
export const SILAH_KODU = { lazer: 0, roket: 1, dron: 2, dusman: 3, boss: 4 } as const;
/** Alan kodları ('b' olayı). */
export const ALAN_KODU = { patlama: 0, roket: 1, mayin: 2, sok: 3, boss: 4, enkaz: 5 } as const;
/** Ölüm kodları ('o' olayı). */
export const OLUM_KODU = { suru: 0, elit: 1, boss: 2, gemi: 3, tasima: 4 } as const;

export type Olay =
    | ['a', string | number, string | number, number, number, number]
    | ['v', string | number, number, number, number, string | number]
    | ['o', number, number, number, number]
    | ['b', number, number, number, number]
    | ['y', number[]]
    | ['k', number, number, number, number]
    | ['K', number, string]
    | ['p', number, number, number, string, number, string]
    | ['P', number]
    | ['m', number, number, number, string]
    | ['M', number]
    | ['s', string];

export interface Dunya {
    t: number;
    tohum: number;
    seviye: number;
    dugumTur: DugumTur | 'hangar';
    faz: Faz;
    /** Mevcut fazda geçen süre. */
    fazT: number;
    /** Boss çubuğu 0-1. */
    bar: number;
    /** Boss'a kalan sn; -1 = uyarı yok. */
    bossUyari: number;
    gemiler: Record<string, Gemi>;
    dusmanlar: Dusman[];
    enkazlar: Enkaz[];
    krediler: KrediParca[];
    dusenler: DusenParca[];
    mayinlar: Mayin[];
    alanlar: KirmiziAlan[];
    ucanlar: Ucan[];
    soklar: { sahip: string; silah: SilahYapi; kalan: number }[];
    tasima: Tasima | null;
    /** Ekibin ortak yedek gemisi (§7). */
    yedek: number;
    istasyon: { x: number; z: number } | null;
    olaylar: Olay[];
    /** Bu tick'in kazancı — sefer okuyup kalıcı kayda işler, sonra boşaltır. */
    kazanc: { kredi: number; parcalar: { oyuncu: string; parca: ParcaZari }[]; kesilen: Record<string, number> };
    kaybedildi: boolean;
    sicradi: boolean;
    sonrakiId: number;
    dogusBirikim: number;
    elitSayac: number;
    /** Öğretici: sıradaki parça düşüşü bu tür olur (§8: ilk destek Çoklu). */
    ilkDusus: TurId | null;
    /** Tohumlu zar — JSON'a girmez. */
    zar: () => number;
}

// ---------------------------------------------------------------- yardımcılar

const hipot = Math.hypot;
const PI2 = Math.PI * 2;

function dondurAci(from: number, to: number, adim: number): number {
    let d = to - from;
    while (d > Math.PI) d -= PI2;
    while (d < -Math.PI) d += PI2;
    if (Math.abs(d) <= adim) return to;
    return from + Math.sign(d) * adim;
}

/** Tıklanan nokta oyun alanının dışındaysa kıyıya çekilir. */
export function alanaKis(x: number, z: number): { x: number; z: number } {
    const d = hipot(x, z);
    if (d <= D.ALAN) return { x, z };
    return { x: x / d * D.ALAN, z: z / d * D.ALAN };
}

/**
 * Saf hareket — sunucu ve istemci tahmini aynı fonksiyonu çağırır. Saldırı
 * açıkken burun hedefe kilitlidir (DarkOrbit), yalnızca gövde kayar.
 */
export function gemiHareket(g: Gemi, dt: number, bak: { x: number; z: number } | null = null): void {
    if (g.olu) return;
    if (g.hedef) {
        const dx = g.hedef.x - g.x, dz = g.hedef.z - g.z;
        const d = hipot(dx, dz);
        if (d <= D.VARIS) g.hedef = null;
        else {
            if (!bak) g.yon = dondurAci(g.yon, Math.atan2(dx, dz), D.GEMI_DONUS * dt);
            const adim = Math.min(d, g.yapi.hiz * g.hizCarpani * dt);
            g.x += dx / d * adim;
            g.z += dz / d * adim;
        }
    }
    if (bak) g.yon = dondurAci(g.yon, Math.atan2(bak.x - g.x, bak.z - g.z), D.GEMI_DONUS * dt);
}

// ---------------------------------------------------------------- uzaysal ızgara

const HUCRE = 90;
class Izgara {
    private h = new Map<number, Dusman[]>();
    private anahtar = (cx: number, cz: number) => (cx + 1024) * 2048 + (cz + 1024);
    kur(liste: Dusman[]): void {
        for (const a of this.h.values()) a.length = 0;
        for (const d of liste) {
            if (d.olu) continue;
            const k = this.anahtar(Math.floor(d.x / HUCRE), Math.floor(d.z / HUCRE));
            let a = this.h.get(k);
            if (!a) { a = []; this.h.set(k, a); }
            a.push(d);
        }
    }
    /** r içindeki canlı düşmanlar. */
    yakin(x: number, z: number, r: number, cikti: Dusman[] = []): Dusman[] {
        cikti.length = 0;
        const x0 = Math.floor((x - r) / HUCRE), x1 = Math.floor((x + r) / HUCRE);
        const z0 = Math.floor((z - r) / HUCRE), z1 = Math.floor((z + r) / HUCRE);
        for (let cx = x0; cx <= x1; cx++) {
            for (let cz = z0; cz <= z1; cz++) {
                const a = this.h.get(this.anahtar(cx, cz));
                if (!a) continue;
                for (const d of a) if (!d.olu && hipot(d.x - x, d.z - z) <= r + d.yaricap) cikti.push(d);
            }
        }
        return cikti;
    }
    /** En yakın canlı düşman (r içinde), `haric` dışında. */
    enYakin(x: number, z: number, r: number, haric?: (d: Dusman) => boolean): Dusman | null {
        let en: Dusman | null = null, enD = Infinity;
        for (const d of this.yakin(x, z, r, [])) {
            if (haric?.(d)) continue;
            const dd = hipot(d.x - x, d.z - z);
            if (dd < enD) { enD = dd; en = d; }
        }
        return en;
    }
}
const izgaralar = new WeakMap<Dunya, Izgara>();
const izgara = (w: Dunya) => {
    let i = izgaralar.get(w);
    if (!i) { i = new Izgara(); izgaralar.set(w, i); i.kur(w.dusmanlar); }
    return i;
};
const tampon: Dusman[] = [];

// ---------------------------------------------------------------- kurulum

export interface SistemAyari {
    tohum: number;
    seviye: number;
    tur: DugumTur | 'hangar';
    yedek: number;
}

export function sistemKur(a: SistemAyari): Dunya {
    const zar = zarci(a.tohum ^ 0x5bd1e995);
    const w: Dunya = {
        t: 0, tohum: a.tohum, seviye: a.seviye, dugumTur: a.tur,
        faz: a.tur === 'hangar' ? 'hangar' : a.tur === 'istasyon' ? 'istasyon' : 'savas',
        fazT: 0, bar: 0, bossUyari: -1,
        gemiler: {}, dusmanlar: [], enkazlar: [], krediler: [], dusenler: [], mayinlar: [],
        alanlar: [], ucanlar: [], soklar: [], tasima: null, yedek: a.yedek,
        istasyon: a.tur === 'istasyon' ? { x: D.GIRIS.x, z: D.GIRIS.z - 520 } : null,
        olaylar: [], kazanc: { kredi: 0, parcalar: [], kesilen: {} },
        kaybedildi: false, sicradi: false,
        sonrakiId: 1, dogusBirikim: 0,
        elitSayac: a.tur === 'elit' ? 8 : D.ELIT_ARA * 0.6,
        ilkDusus: null,
        zar,
    };
    if (a.tur !== 'hangar' && a.tur !== 'istasyon') {
        // Enkazlar girişten 1400-3000 br uzakta, birbirinden ayrık açılarda.
        const taban = zar() * PI2;
        for (let i = 0; i < D.ENKAZ_SAYI; i++) {
            const aci = taban + (i / D.ENKAZ_SAYI) * PI2 + (zar() - 0.5) * 0.8;
            const r = 1400 + zar() * 1600;
            const p = alanaKis(D.GIRIS.x + Math.sin(aci) * r, D.GIRIS.z + Math.cos(aci) * r);
            w.enkazlar.push({ id: `e${i + 1}`, x: Math.round(p.x), z: Math.round(p.z), durum: 0, kalan: 0 });
        }
    }
    return w;
}

export function gemiEkle(w: Dunya, id: string, ad: string, yapi: Yapi): Gemi {
    const i = Object.keys(w.gemiler).length;
    const g: Gemi = {
        id, ad,
        x: D.GIRIS.x + ((i % 4) - 1.5) * 60, z: D.GIRIS.z,
        yon: Math.PI, hedef: null,
        can: yapi.maxCan, kalkan: yapi.maxKalkan, kalkanBekle: 0,
        yapi, kilit: null, saldiri: false, cd: {},
        olu: false, dogus: 0, olumsuz: false, hizCarpani: 1,
    };
    w.gemiler[id] = g;
    return g;
}

/** Izgara değişti: can ve kalkan ORANLA korunur (parça değiştirmek bedava can vermesin). */
export function gemiYapisi(g: Gemi, y: Yapi): void {
    const co = g.yapi.maxCan > 0 ? g.can / g.yapi.maxCan : 1;
    const ko = g.yapi.maxKalkan > 0 ? g.kalkan / g.yapi.maxKalkan : 1;
    g.yapi = y;
    if (!g.olu) {
        g.can = Math.max(1, y.maxCan * co);
        g.kalkan = y.maxKalkan * ko;
    }
}

// ---------------------------------------------------------------- düşman doğurma

function dusmanYap(w: Dunya, tur: DusmanTur, x: number, z: number, enkaz: string | null = null): Dusman {
    const L = w.seviye;
    const s = tur === 'suru' ? D.SURU : tur === 'elit' ? D.ELIT : D.BOSS;
    const oyuncu = Math.max(1, Object.keys(w.gemiler).length);
    const final = tur === 'boss' && w.dugumTur === 'final';
    const can = s.can * seviyeCan(L) * (1 + D.OYUNCU_CAN * (oyuncu - 1)) * (final ? 1.8 : 1);
    const d: Dusman = {
        id: w.sonrakiId++, tur, x, z, yon: 0,
        can, maxCan: can,
        hiz: s.hiz * (0.9 + w.zar() * 0.2),
        hasar: s.hasar * seviyeHasar(L),
        yaricap: s.yaricap,
        cd: w.zar() * s.bekleme,
        yavas: 0, yavasOran: 0,
        enkaz, saldiriT: 2, sira: 0, final, olu: false,
    };
    w.dusmanlar.push(d);
    return d;
}

const canliGemiler = (w: Dunya) => Object.values(w.gemiler).filter(g => !g.olu);

/** Bir merkezin çevresinde, ekran dışında bir grup Sürü. */
function suruGrubu(w: Dunya, merkez: { x: number; z: number }, adet: number, mesafe = D.SURU_MESAFE, enkaz: string | null = null): number {
    const aci = w.zar() * PI2;
    let n = 0;
    for (let i = 0; i < adet; i++) {
        if (w.dusmanlar.length >= D.DUSMAN_TAVAN) break;
        const a = aci + (w.zar() - 0.5) * 0.9;
        const r = mesafe[0] + w.zar() * (mesafe[1] - mesafe[0]);
        const p = alanaKis(merkez.x + Math.sin(a) * r, merkez.z + Math.cos(a) * r);
        dusmanYap(w, 'suru', p.x, p.z, enkaz);
        n++;
    }
    return n;
}

/** GOD / performans denemesi: oyuncunun çevresine halka hâlinde n Sürü. */
export function suruYagdir(w: Dunya, merkez: { x: number; z: number }, n: number): void {
    for (let i = 0; i < n && w.dusmanlar.length < D.DUSMAN_TAVAN; i++) {
        const a = (i / n) * PI2 * 7.3;
        const r = 260 + (i % 9) * 55 + w.zar() * 30;
        const p = alanaKis(merkez.x + Math.sin(a) * r, merkez.z + Math.cos(a) * r);
        dusmanYap(w, 'suru', p.x, p.z);
    }
}

export function elitDogur(w: Dunya, merkez: { x: number; z: number }): Dusman {
    const a = w.zar() * PI2;
    const p = alanaKis(merkez.x + Math.sin(a) * 820, merkez.z + Math.cos(a) * 820);
    return dusmanYap(w, 'elit', p.x, p.z);
}

function bossDogur(w: Dunya): void {
    const gs = canliGemiler(w);
    const m = gs.length ? { x: gs[0].x, z: gs[0].z } : D.GIRIS;
    const a = w.zar() * PI2;
    const p = alanaKis(m.x + Math.sin(a) * 650, m.z + Math.cos(a) * 650);
    dusmanYap(w, 'boss', p.x, p.z);
    w.faz = 'boss';
    w.fazT = 0;
    w.olaylar.push(['s', w.dugumTur === 'final' ? 'FİNAL BOSS geldi!' : 'Boss geldi!']);
}

// ---------------------------------------------------------------- ganimet

function krediBirak(w: Dunya, x: number, z: number, toplam: number, adet = 1): void {
    const deger = Math.max(1, Math.round(toplam / adet));
    for (let i = 0; i < adet; i++) {
        const a = w.zar() * PI2, r = adet > 1 ? 20 + w.zar() * 70 : 0;
        const px = Math.round(x + Math.sin(a) * r), pz = Math.round(z + Math.cos(a) * r);
        // Yerde çok parçacık varsa yakındakine eklenir: hem ağ hem çizim rahatlar.
        if (w.krediler.length > 240) {
            const yakin = w.krediler.find(k => Math.abs(k.x - px) < 90 && Math.abs(k.z - pz) < 90);
            if (yakin) { yakin.deger += deger; continue; }
        }
        const k: KrediParca = { id: w.sonrakiId++, x: px, z: pz, deger };
        w.krediler.push(k);
        w.olaylar.push(['k', k.id, k.x, k.z, k.deger]);
    }
}

/** Ganimet herkese ayrı düşer (§9): her oyuncu için kendi parçası. */
function parcaBirak(w: Dunya, x: number, z: number, kayma: number, evrensel = false): void {
    let i = 0;
    for (const g of Object.values(w.gemiler)) {
        const a = (i++ / 4) * PI2 + w.zar();
        const parca = w.ilkDusus ? { tur: w.ilkDusus, n: 0 as const } : parcaZarla(w.zar, w.seviye, kayma, evrensel);
        const p: DusenParca = {
            id: w.sonrakiId++, x: Math.round(x + Math.sin(a) * 40), z: Math.round(z + Math.cos(a) * 40), parca, sahip: g.id,
        };
        w.dusenler.push(p);
        w.olaylar.push(['p', p.id, p.x, p.z, parca.tur, parca.n, g.id]);
    }
    w.ilkDusus = null;
}

const elitKaymasi = (w: Dunya) => (w.dugumTur === 'elit' ? 1 : 0);

// ---------------------------------------------------------------- hasar

function dusmanaHasar(w: Dunya, d: Dusman, miktar: number, g: Gemi | null, s: SilahYapi | null): void {
    if (d.olu || miktar <= 0) return;
    d.can -= miktar;
    w.olaylar.push(['v', d.id, Math.round(miktar), Math.round(d.x), Math.round(d.z), g?.id ?? '']);
    if (s && s.yavaslatan > 0) {
        if (d.yavas <= 0) d.yavasOran = 0;
        d.yavas = D.YAVAS_SURE;
        d.yavasOran = Math.max(d.yavasOran, s.yavaslatan);
    }
    if (s && g && s.canEmici > 0 && !g.olu) g.can = Math.min(g.yapi.maxCan, g.can + miktar * s.canEmici);
    if (d.can <= 0) dusmanOldu(w, d, g);
}

function dusmanOldu(w: Dunya, d: Dusman, g: Gemi | null): void {
    d.olu = true;
    w.olaylar.push(['o', d.id, Math.round(d.x), Math.round(d.z), OLUM_KODU[d.tur]]);
    if (g) w.kazanc.kesilen[g.id] = (w.kazanc.kesilen[g.id] ?? 0) + 1;
    for (const x of Object.values(w.gemiler)) if (x.kilit === d.id) x.kilit = null;
    const sk = seviyeKredi(w.seviye);
    const savasta = w.faz === 'savas';
    if (d.tur === 'suru') {
        if (savasta) w.bar += D.BAR_SURU;
        if (w.zar() < D.SURU.krediSans) krediBirak(w, d.x, d.z, D.SURU.kredi * sk);
    } else if (d.tur === 'elit') {
        if (savasta) w.bar += D.BAR_ELIT;
        krediBirak(w, d.x, d.z, D.ELIT.kredi * sk, 6);
        parcaBirak(w, d.x, d.z, elitKaymasi(w), w.seviye >= 3 && w.zar() < 0.08);
    } else {
        krediBirak(w, d.x, d.z, 650 * sk * (d.final ? 2 : 1), 24);
        // Boss öldü: alanlar söner, sürü çekilir, sandık açılır.
        w.alanlar.length = 0;
        for (const x of w.dusmanlar) if (!x.olu) { x.olu = true; w.olaylar.push(['o', x.id, Math.round(x.x), Math.round(x.z), OLUM_KODU[x.tur]]); }
        w.faz = 'sandik';
        w.fazT = 0;
        w.olaylar.push(['s', d.final ? 'Final boss yenildi!' : 'Boss yenildi! Sandık açıldı.']);
    }
    if (d.enkaz) {
        const e = w.enkazlar.find(x => x.id === d.enkaz);
        if (e && e.durum === 1 && --e.kalan <= 0) enkazAc(w, e);
    }
}

function enkazAc(w: Dunya, e: Enkaz): void {
    e.durum = 2;
    w.olaylar.push(['b', e.x, e.z, 260, ALAN_KODU.enkaz]);
    krediBirak(w, e.x, e.z, D.ENKAZ_KREDI * seviyeKredi(w.seviye), 10);
    parcaBirak(w, e.x, e.z, elitKaymasi(w), w.seviye >= 3 && w.zar() < 0.12);
    if (w.faz === 'savas') w.bar += D.BAR_ENKAZ;
    w.olaylar.push(['s', 'Enkaz açıldı!']);
}

/** Oyuncuya ya da taşıma gemisine hasar. `kaynak`: düşman id. */
function gemiyeHasar(w: Dunya, hedef: string, miktar: number, kaynak: number): void {
    if (hedef === 'T') {
        const t = w.tasima;
        if (!t || t.can <= 0) return;
        miktar *= D.TASIMA_ZIRH;
        t.can -= miktar;
        w.olaylar.push(['v', 'T', Math.round(miktar), Math.round(t.x), Math.round(t.z), kaynak]);
        if (t.can <= 0) {
            t.can = 0;
            w.kaybedildi = true;
            w.olaylar.push(['o', -1, Math.round(t.x), Math.round(t.z), OLUM_KODU.tasima]);
            w.olaylar.push(['s', 'Taşıma gemisi düştü!']);
        }
        return;
    }
    const g = w.gemiler[hedef];
    if (!g || g.olu || g.olumsuz) return;
    g.kalkanBekle = D.KALKAN_BEKLEME;
    if (g.kalkan > 0) {
        const emilen = Math.min(g.kalkan, miktar * D.KALKAN_EMILIM);
        g.kalkan -= emilen;
        g.can -= miktar - emilen;
    } else g.can -= miktar;
    w.olaylar.push(['v', g.id, Math.round(miktar), Math.round(g.x), Math.round(g.z), kaynak]);
    if (g.can <= 0) gemiOldu(w, g);
}

function gemiOldu(w: Dunya, g: Gemi): void {
    g.olu = true;
    g.can = 0;
    g.kalkan = 0;
    g.hedef = null;
    g.kilit = null;
    g.saldiri = false;
    w.olaylar.push(['o', -1, Math.round(g.x), Math.round(g.z), OLUM_KODU.gemi]);
    if (w.yedek > 0) {
        w.yedek--;
        g.dogus = D.DOGUS_SURESI;
        w.olaylar.push(['s', `${g.ad} düştü — yedek gemi geliyor (${w.yedek} kaldı)`]);
    } else {
        g.dogus = -1;
        w.olaylar.push(['s', `${g.ad} düştü — yedek gemi kalmadı`]);
    }
    const hepsi = Object.values(w.gemiler);
    if (hepsi.length && hepsi.every(x => x.olu && x.dogus < 0)) w.kaybedildi = true;
}

// ---------------------------------------------------------------- silahlar

const kilitli = (w: Dunya, g: Gemi): Dusman | null => {
    if (g.kilit === null) return null;
    const d = w.dusmanlar.find(x => x.id === g.kilit);
    return d && !d.olu ? d : null;
};

/** Ana hedef + Çoklu kadar yakındaki başka düşman. */
function hedefler(w: Dunya, ana: Dusman, ek: number): Dusman[] {
    const liste = [ana];
    if (ek <= 0) return liste;
    const yakin = izgara(w).yakin(ana.x, ana.z, D.COKLU_YARICAP, tampon)
        .filter(d => d !== ana)
        .sort((a, b) => hipot(a.x - ana.x, a.z - ana.z) - hipot(b.x - ana.x, b.z - ana.z));
    for (let i = 0; i < ek && i < yakin.length; i++) liste.push(yakin[i]);
    // Yeterli düşman yoksa fazlası ana hedefe gider: Çoklu hiç boşa gitmez.
    while (liste.length < ek + 1) liste.push(ana);
    return liste;
}

function firlat(w: Dunya, g: Gemi, s: SilahYapi, d: Dusman, tur: 'lazer' | 'roket' | 'dron', ox: number, oz: number, ek = 0): void {
    const hiz = tur === 'roket' ? D.ROKET_HIZI : tur === 'dron' ? D.DRON_HIZI : D.LAZER_HIZI;
    w.ucanlar.push({
        kaynak: g.id, hedef: d.id, kalan: hipot(d.x - ox, d.z - oz) / hiz,
        hasar: s.hasar, silah: s, tur, zincir: s.zincir, vurulan: [d.id], ox, oz,
    });
    w.olaylar.push(['a', g.id, d.id, SILAH_KODU[tur], s.n, ek]);
}

function lazerAt(w: Dunya, g: Gemi, s: SilahYapi, ana: Dusman): void {
    for (const d of hedefler(w, ana, s.coklu)) firlat(w, g, s, d, 'lazer', g.x, g.z);
}

/** Q: her Roket parçası kendi beklemesiyle; hedef yoksa en yakını seçer. */
export function roketAt(w: Dunya, g: Gemi): boolean {
    if (g.olu) return false;
    let atti = false;
    for (const s of g.yapi.silahlar) {
        if (s.tur !== 'roket' || (g.cd[s.pid] ?? 0) > 0) continue;
        let ana = kilitli(w, g);
        if (!ana || hipot(ana.x - g.x, ana.z - g.z) > s.menzil + ana.yaricap) {
            ana = izgara(w).enYakin(g.x, g.z, s.menzil);
            if (ana && g.kilit === null) g.kilit = ana.id;
        }
        if (!ana) continue;
        for (const d of hedefler(w, ana, s.coklu)) firlat(w, g, s, d, 'roket', g.x, g.z);
        g.cd[s.pid] = s.sarj;
        atti = true;
    }
    return atti;
}

function mayinBirak(w: Dunya, g: Gemi, s: SilahYapi): void {
    const geri = { x: g.x - Math.sin(g.yon) * 34, z: g.z - Math.cos(g.yon) * 34 };
    for (let i = 0; i <= s.coklu; i++) {
        const a = w.zar() * PI2, r = i === 0 ? 0 : 50 + w.zar() * 60;
        const m: Mayin = {
            id: w.sonrakiId++, sahip: g.id,
            x: Math.round(geri.x + Math.sin(a) * r), z: Math.round(geri.z + Math.cos(a) * r),
            kurulma: D.MAYIN_KURULMA, omur: D.MAYIN_OMUR, silah: s,
        };
        w.mayinlar.push(m);
        w.olaylar.push(['m', m.id, m.x, m.z, g.id]);
    }
    // Tavan: en eskiler söner.
    const benim = w.mayinlar.filter(m => m.sahip === g.id);
    for (let i = 0; i < benim.length - D.MAYIN_TAVAN; i++) {
        benim[i].omur = 0;
    }
}

function alanHasari(w: Dunya, g: Gemi | null, s: SilahYapi, x: number, z: number, r: number, miktar: number, kod: number, haric?: Dusman): Dusman[] {
    w.olaylar.push(['b', Math.round(x), Math.round(z), Math.round(r), kod]);
    const vurulan = [...izgara(w).yakin(x, z, r, tampon)];
    for (const d of vurulan) if (d !== haric) dusmanaHasar(w, d, miktar, g, s);
    return vurulan;
}

function yildirimCak(w: Dunya, g: Gemi, s: SilahYapi): boolean {
    const ilkler: Dusman[] = [];
    for (let b = 0; b <= s.coklu; b++) {
        const ilk = izgara(w).enYakin(g.x, g.z, s.menzil, d => ilkler.includes(d));
        if (!ilk) break;
        ilkler.push(ilk);
        const noktalar = [Math.round(g.x), Math.round(g.z)];
        const vurulan = new Set<number>();
        let simdiki: Dusman | null = ilk, hasar = s.hasar;
        for (let h = 0; simdiki && h <= 2 + s.zincir; h++) {
            vurulan.add(simdiki.id);
            noktalar.push(Math.round(simdiki.x), Math.round(simdiki.z));
            const sx = simdiki.x, sz = simdiki.z;
            dusmanaHasar(w, simdiki, hasar, g, s);
            if (s.alan > 0) alanHasari(w, g, s, sx, sz, s.alan, hasar * D.PATLAMA_ORAN, ALAN_KODU.patlama, simdiki);
            hasar *= D.ZINCIR_ZAYIFLAMA;
            simdiki = izgara(w).enYakin(sx, sz, D.ZINCIR_YARICAP, d => vurulan.has(d.id));
        }
        w.olaylar.push(['y', noktalar]);
    }
    return ilkler.length > 0;
}

function sokPatlat(w: Dunya, g: Gemi, s: SilahYapi): void {
    const vurulan = alanHasari(w, g, s, g.x, g.z, s.alan, s.hasar, ALAN_KODU.sok);
    for (const d of vurulan) {
        if (d.olu || d.tur === 'boss') continue;
        const dx = d.x - g.x, dz = d.z - g.z, dd = hipot(dx, dz) || 1;
        const itme = D.SOK_ITME * (d.tur === 'elit' ? 0.3 : 1);
        d.x += dx / dd * itme;
        d.z += dz / dd * itme;
    }
}

/** Dron konumu: geminin çevresinde dönen n dronun i'incisi (istemci de aynısını çizer). */
export function dronKonumu(g: { x: number; z: number }, t: number, i: number, n: number): { x: number; z: number } {
    const a = t * 1.6 + (i / n) * PI2;
    return { x: g.x + Math.sin(a) * D.DRON_YORUNGE, z: g.z + Math.cos(a) * D.DRON_YORUNGE };
}

function dronlarAtes(w: Dunya, g: Gemi, s: SilahYapi): boolean {
    const n = 2 + s.coklu;
    const secilen: Dusman[] = [];
    for (let i = 0; i < n; i++) {
        const p = dronKonumu(g, w.t, i, n);
        const d = izgara(w).enYakin(p.x, p.z, s.menzil, x => secilen.includes(x)) ?? secilen[0] ?? null;
        if (!d) break;
        secilen.push(d);
        firlat(w, g, s, d, 'dron', p.x, p.z, i);
    }
    return secilen.length > 0;
}

function silahlar(w: Dunya, g: Gemi, dt: number): void {
    // Saldırı açıkken hedef ölünce en yakını kendiliğinden seçilir: sürüyü
    // biçerken her düşmana tek tek tıklamak gerekmesin.
    let ana = kilitli(w, g);
    if (!ana && g.kilit !== null) g.kilit = null;
    if (g.saldiri && !ana) {
        const lazerMenzil = Math.max(0, ...g.yapi.silahlar.filter(s => s.tur === 'lazer').map(s => s.menzil));
        ana = izgara(w).enYakin(g.x, g.z, (lazerMenzil || 430) + 120);
        if (ana) g.kilit = ana.id;
    }
    for (const s of g.yapi.silahlar) {
        const kalan = Math.max(0, (g.cd[s.pid] ?? 0) - dt);
        g.cd[s.pid] = kalan;
        if (kalan > 0) continue;
        switch (s.tur) {
            case 'lazer':
                if (g.saldiri && ana && hipot(ana.x - g.x, ana.z - g.z) <= s.menzil + ana.yaricap) {
                    lazerAt(w, g, s, ana);
                    g.cd[s.pid] = s.sarj;
                }
                break;
            case 'roket':
                break;   // Q ile (roketAt)
            case 'mayin':
                if (w.faz === 'hangar' || w.faz === 'istasyon') break;
                mayinBirak(w, g, s);
                g.cd[s.pid] = s.sarj;
                break;
            case 'yildirim':
                if (yildirimCak(w, g, s)) g.cd[s.pid] = s.sarj;
                break;
            case 'sok':
                if (izgara(w).enYakin(g.x, g.z, s.alan)) {
                    sokPatlat(w, g, s);
                    for (let i = 1; i <= s.coklu; i++) w.soklar.push({ sahip: g.id, silah: s, kalan: i * D.SOK_ARA });
                    g.cd[s.pid] = s.sarj;
                }
                break;
            case 'dron':
                if (dronlarAtes(w, g, s)) g.cd[s.pid] = s.sarj;
                break;
        }
    }
}

/** Yoldaki vuruşları ilerlet; varanı işle (Zincir, Patlama, Delici burada). */
function ucanlar(w: Dunya, dt: number): void {
    const yeni: Ucan[] = [];
    for (const u of w.ucanlar) {
        u.kalan -= dt;
        if (u.kalan > 0) { yeni.push(u); continue; }

        if (u.tur === 'dusman') {
            gemiyeHasar(w, String(u.hedef), u.hasar, Number(u.kaynak));
            continue;
        }
        const g = w.gemiler[String(u.kaynak)] ?? null;
        const s = u.silah!;
        const d = w.dusmanlar.find(x => x.id === u.hedef);
        if (!d || d.olu) continue;
        const dx = d.x, dz = d.z;
        dusmanaHasar(w, d, u.hasar, g, s);

        // Roketin kendi patlaması tam alan; diğerlerinde Patlama desteği yarım hasar.
        if (s.alan > 0) {
            alanHasari(w, g, s, dx, dz, s.alan, u.hasar * D.PATLAMA_ORAN,
                u.tur === 'roket' ? ALAN_KODU.roket : ALAN_KODU.patlama, d);
        }
        // Delici: ışın hedefin içinden geçip arkadakilere de işler.
        if (s.delici > 0 && u.tur !== 'roket') {
            const yx = dx - u.ox, yz = dz - u.oz, yl = hipot(yx, yz) || 1;
            const nx = yx / yl, nz = yz / yl;
            const arka = izgara(w).yakin(dx + nx * D.DELICI_BOY / 2, dz + nz * D.DELICI_BOY / 2, D.DELICI_BOY / 2 + D.DELICI_EN, tampon)
                .filter(e => e !== d && !e.olu)
                .map(e => ({ e, ileri: (e.x - dx) * nx + (e.z - dz) * nz, yan: Math.abs((e.x - dx) * nz - (e.z - dz) * nx) }))
                .filter(o => o.ileri > 0 && o.ileri <= D.DELICI_BOY && o.yan <= D.DELICI_EN + o.e.yaricap)
                .sort((a, b) => a.ileri - b.ileri)
                .slice(0, s.delici);
            for (const o of arka) dusmanaHasar(w, o.e, u.hasar, g, s);
            if (arka.length) w.olaylar.push(['a', d.id, arka[arka.length - 1].e.id, SILAH_KODU[u.tur], s.n, 0]);
        }
        // Zincir: en yakın, daha önce vurulmamış düşmana seker.
        if (u.zincir > 0) {
            const sonraki = izgara(w).enYakin(dx, dz, D.ZINCIR_YARICAP, e => u.vurulan.includes(e.id));
            if (sonraki) {
                const hiz = u.tur === 'roket' ? D.ROKET_HIZI : D.LAZER_HIZI;
                yeni.push({
                    kaynak: u.kaynak, hedef: sonraki.id, kalan: hipot(sonraki.x - dx, sonraki.z - dz) / hiz,
                    hasar: u.hasar * D.ZINCIR_ZAYIFLAMA, silah: s, tur: u.tur, zincir: u.zincir - 1,
                    vurulan: [...u.vurulan, sonraki.id], ox: dx, oz: dz,
                });
                w.olaylar.push(['a', d.id, sonraki.id, SILAH_KODU[u.tur], s.n, 0]);
            }
        }
    }
    w.ucanlar = yeni;
}

function mayinlar(w: Dunya, dt: number): void {
    const kalan: Mayin[] = [];
    for (const m of w.mayinlar) {
        m.omur -= dt;
        m.kurulma -= dt;
        if (m.omur <= 0) { w.olaylar.push(['M', m.id]); continue; }
        if (m.kurulma <= 0 && izgara(w).enYakin(m.x, m.z, D.MAYIN_TETIK)) {
            alanHasari(w, w.gemiler[m.sahip] ?? null, m.silah, m.x, m.z, m.silah.alan, m.silah.hasar, ALAN_KODU.mayin);
            w.olaylar.push(['M', m.id]);
            continue;
        }
        kalan.push(m);
    }
    w.mayinlar = kalan;
}

// ---------------------------------------------------------------- düşman yapay zekâsı

interface Hedef { id: string; x: number; z: number; r: number; agirlik: number }

function hedefListesi(w: Dunya): Hedef[] {
    const l: Hedef[] = canliGemiler(w).map(g => ({ id: g.id, x: g.x, z: g.z, r: D.GEMI_YARICAP, agirlik: 1 }));
    // Tahliyede sürü taşıma gemisini kollar (mesafesi daha kısa sayılır).
    if (w.tasima && w.tasima.can > 0) l.push({ id: 'T', x: w.tasima.x, z: w.tasima.z, r: D.TASIMA_YARICAP, agirlik: D.TASIMA_CEKIM });
    return l;
}

function enYakinHedef(hs: Hedef[], x: number, z: number): Hedef | null {
    let en: Hedef | null = null, enD = Infinity;
    for (const h of hs) {
        const d = hipot(h.x - x, h.z - z) * h.agirlik;
        if (d < enD) { enD = d; en = h; }
    }
    return en;
}

function dusmanlar(w: Dunya, dt: number): void {
    const hs = hedefListesi(w);
    const iz = izgara(w);
    for (const d of w.dusmanlar) {
        if (d.olu) continue;
        d.cd -= dt;
        if (d.yavas > 0) { d.yavas -= dt; if (d.yavas <= 0) d.yavasOran = 0; }
        const hiz = d.hiz * (1 - d.yavasOran);
        const h = enYakinHedef(hs, d.x, d.z);
        let vx = 0, vz = 0;
        if (h) {
            const dx = h.x - d.x, dz = h.z - d.z, dd = hipot(dx, dz) || 1;
            if (d.tur === 'suru') {
                const temas = d.yaricap + h.r + 4;
                if (dd > temas) { vx = dx / dd * hiz; vz = dz / dd * hiz; }
                else if (d.cd <= 0) { gemiyeHasar(w, h.id, d.hasar, d.id); d.cd = D.SURU.bekleme; }
            } else {
                // Elit ve boss: belli mesafede dolanır, ateş eder (DarkOrbit NPC'si gibi).
                const s = d.tur === 'elit' ? D.ELIT : D.BOSS;
                const yan = (d.id % 2 ? 1 : -1);
                if (dd > s.mesafe + 50) { vx = dx / dd * hiz; vz = dz / dd * hiz; }
                else if (dd < s.mesafe - 80) { vx = -dx / dd * hiz * 0.7; vz = -dz / dd * hiz * 0.7; }
                else { vx = -dz / dd * hiz * 0.5 * yan; vz = dx / dd * hiz * 0.5 * yan; }
                if (dd <= s.menzil && d.cd <= 0) {
                    d.cd = s.bekleme;
                    w.ucanlar.push({
                        kaynak: d.id, hedef: h.id, kalan: dd / D.DUSMAN_LAZER_HIZI, hasar: d.hasar,
                        silah: null, tur: 'dusman', zincir: 0, vurulan: [], ox: d.x, oz: d.z,
                    });
                    w.olaylar.push(['a', d.id, h.id, d.tur === 'boss' ? SILAH_KODU.boss : SILAH_KODU.dusman, 0, 0]);
                }
                if (d.tur === 'boss') bossSaldirisi(w, d, dt);
            }
        }
        // Ayrışma: üst üste binmesinler (komşu hücreler).
        let px = 0, pz = 0;
        for (const o of iz.yakin(d.x, d.z, d.yaricap * 2, tampon)) {
            if (o === d) continue;
            const ox = d.x - o.x, oz = d.z - o.z, od = hipot(ox, oz);
            const min = d.yaricap + o.yaricap;
            if (od >= min) continue;
            if (od < 0.01) { px += (d.id % 7) - 3; pz += (d.id % 5) - 2; continue; }
            // Büyük olan küçük olanı iter, tersi az.
            const pay = o.yaricap / (d.yaricap + o.yaricap);
            px += ox / od * (min - od) * pay;
            pz += oz / od * (min - od) * pay;
        }
        d.x += vx * dt + px * 0.5;
        d.z += vz * dt + pz * 0.5;
        if (vx || vz) d.yon = Math.atan2(vx, vz);
        const p = alanaKis(d.x, d.z);
        d.x = p.x; d.z = p.z;
    }
}

function bossSaldirisi(w: Dunya, b: Dusman, dt: number): void {
    b.saldiriT -= dt;
    if (b.saldiriT > 0) return;
    b.saldiriT = D.BOSS_SALDIRI * (b.final ? 0.75 : 1);
    const gs = canliGemiler(w);
    if (!gs.length) return;
    const hasar = D.BOSS.hasar * seviyeHasar(w.seviye) * 3.2;
    const alan = (a: Omit<KirmiziAlan, 'id' | 'kalan'>) => w.alanlar.push({ ...a, id: w.sonrakiId++, kalan: a.toplam });
    switch (b.sira++ % 4) {
        case 0:   // daire: her oyuncunun altına (final: bir de yanına)
            for (const g of gs) {
                alan({ sekil: 0, x: g.x, z: g.z, r: 150, r2: 0, x2: 0, z2: 0, toplam: 1.3, hasar });
                if (b.final) alan({ sekil: 0, x: g.x + 220 * (w.zar() - 0.5) * 2, z: g.z + 220 * (w.zar() - 0.5) * 2, r: 130, r2: 0, x2: 0, z2: 0, toplam: 1.5, hasar });
            }
            break;
        case 1:   // halka: boss'un çevresi, içi güvenli
            alan({ sekil: 1, x: b.x, z: b.z, r: 200, r2: 560, x2: 0, z2: 0, toplam: 1.6, hasar: hasar * 1.2 });
            break;
        case 2:   // çağrı
            suruGrubu(w, b, b.final ? 22 : 14, [140, 260]);
            w.olaylar.push(['s', 'Boss sürü çağırdı!']);
            break;
        case 3: { // şerit: boss'tan bir oyuncuya
            const g = gs[Math.floor(w.zar() * gs.length) % gs.length];
            const dx = g.x - b.x, dz = g.z - b.z, dd = hipot(dx, dz) || 1;
            alan({ sekil: 2, x: b.x, z: b.z, r: 85, r2: 0, x2: b.x + dx / dd * 1300, z2: b.z + dz / dd * 1300, toplam: 1.4, hasar: hasar * 1.3 });
            break;
        }
    }
}

/** Nokta kırmızı alanın içinde mi. */
export function alanIcinde(a: KirmiziAlan, x: number, z: number): boolean {
    const d = hipot(x - a.x, z - a.z);
    if (a.sekil === 0) return d <= a.r;
    if (a.sekil === 1) return d >= a.r && d <= a.r2;
    const sx = a.x2 - a.x, sz = a.z2 - a.z, l2 = sx * sx + sz * sz || 1;
    const t = Math.max(0, Math.min(1, ((x - a.x) * sx + (z - a.z) * sz) / l2));
    return hipot(x - (a.x + sx * t), z - (a.z + sz * t)) <= a.r;
}

function alanlar(w: Dunya, dt: number): void {
    const kalan: KirmiziAlan[] = [];
    for (const a of w.alanlar) {
        a.kalan -= dt;
        if (a.kalan > 0) { kalan.push(a); continue; }
        w.olaylar.push(['b', Math.round(a.x), Math.round(a.z), Math.round(a.sekil === 1 ? a.r2 : a.r), ALAN_KODU.boss]);
        for (const g of canliGemiler(w)) if (alanIcinde(a, g.x, g.z)) gemiyeHasar(w, g.id, a.hasar, -1);
    }
    w.alanlar = kalan;
}

// ---------------------------------------------------------------- yönetmen

function yonet(w: Dunya, dt: number): void {
    const gs = canliGemiler(w);
    const savas = w.faz === 'savas' || w.faz === 'boss' || w.faz === 'tahliye';
    if (!savas) return;
    const oyuncu = Math.max(1, Object.keys(w.gemiler).length);

    // Sürü: hedef sayıya yaklaştıkça doğuş durur. Zamanla kalabalıklaşır.
    // Tahliyede ise sabit hızla gelir: ekibin kesme hızı belirleyicidir.
    const ekip = 1 + 0.5 * (oyuncu - 1);
    const taban = suruHedefi(w.seviye);
    let hedef = taban * Math.min(2, 1 + w.fazT / 150) * ekip;
    let hiz = D.SURU_DOGUS_HIZI;
    if (w.faz === 'boss') hedef *= 0.45;
    if (w.faz === 'tahliye') {
        hedef = (taban * D.TAHLIYE_TAVAN[0] + D.TAHLIYE_TAVAN[1]) * ekip;
        hiz = taban / D.TAHLIYE_DOGUS * ekip;
    }
    hedef = Math.min(D.DUSMAN_TAVAN - 10, hedef);
    w.dogusBirikim = Math.min(60, w.dogusBirikim + hiz * dt);
    const suru = w.dusmanlar.reduce((n, d) => n + (d.tur === 'suru' && !d.olu ? 1 : 0), 0);
    const merkezler: { x: number; z: number }[] = gs.map(g => ({ x: g.x, z: g.z }));
    if (w.tasima) merkezler.push(w.tasima, w.tasima);
    if (merkezler.length && suru < hedef) {
        const [a, b] = D.SURU_GRUP;
        const grup = Math.round(a + w.zar() * (b - a));
        if (w.dogusBirikim >= grup) {
            w.dogusBirikim -= grup;
            suruGrubu(w, merkezler[Math.floor(w.zar() * merkezler.length) % merkezler.length], Math.min(grup, Math.ceil(hedef - suru)));
        }
    }

    // Elitler
    if (w.faz === 'savas' || w.faz === 'tahliye') {
        w.elitSayac -= dt;
        const elit = w.dusmanlar.filter(d => d.tur === 'elit' && !d.olu).length;
        const tavan = D.ELIT_TAVAN + (w.dugumTur === 'elit' ? 2 : 0);
        if (w.elitSayac <= 0 && gs.length) {
            w.elitSayac = w.dugumTur === 'elit' ? D.ELIT_ARA_ELIT_DUGUM : D.ELIT_ARA;
            if (elit < tavan) elitDogur(w, gs[Math.floor(w.zar() * gs.length) % gs.length]);
        }
    }

    // Boss çubuğu (§4): kesmek, enkaz açmak ve zaman doldurur.
    if (w.faz === 'savas') {
        w.bar = Math.min(1, w.bar + D.BAR_ZAMAN * dt);
        if (w.bar >= 1 && w.bossUyari < 0) {
            w.bossUyari = D.BOSS_UYARI;
            w.olaylar.push(['s', 'Boss geliyor!']);
        }
        if (w.bossUyari >= 0) {
            w.bossUyari -= dt;
            if (w.bossUyari <= 0) { w.bossUyari = -1; bossDogur(w); }
        }
    }
}

function enkazlar(w: Dunya): void {
    if (w.faz !== 'savas') return;
    for (const e of w.enkazlar) {
        if (e.durum !== 0) continue;
        if (!canliGemiler(w).some(g => hipot(g.x - e.x, g.z - e.z) <= D.ENKAZ_UYANMA)) continue;
        e.durum = 1;
        e.kalan = suruGrubu(w, e, 10 + 4 * w.seviye, [240, 420], e.id);
        if (w.seviye >= 2 && w.dusmanlar.length < D.DUSMAN_TAVAN) {
            const a = w.zar() * PI2;
            dusmanYap(w, 'elit', e.x + Math.sin(a) * 300, e.z + Math.cos(a) * 300, e.id);
            e.kalan++;
        }
        w.olaylar.push(['s', 'Enkaz savunması uyandı!']);
        if (e.kalan <= 0) enkazAc(w, e);
    }
}

function ganimetler(w: Dunya): void {
    const gs = canliGemiler(w);
    if (!gs.length) return;
    w.krediler = w.krediler.filter(k => {
        const g = gs.find(x => hipot(x.x - k.x, x.z - k.z) <= D.MIKNATIS);
        if (!g) return true;
        w.kazanc.kredi += k.deger;
        w.olaylar.push(['K', k.id, g.id]);
        return false;
    });
    w.dusenler = w.dusenler.filter(p => {
        const g = w.gemiler[p.sahip];
        if (!g || g.olu || hipot(g.x - p.x, g.z - p.z) > D.PARCA_TOPLAMA) return true;
        w.kazanc.parcalar.push({ oyuncu: g.id, parca: p.parca });
        w.olaylar.push(['P', p.id]);
        return false;
    });
}

/** Sistemden çıkarken yerde kalan parçalar sahiplerine gider (emek boşa gitmesin). */
export function kalanParcalariTopla(w: Dunya): void {
    for (const p of w.dusenler) if (w.gemiler[p.sahip]) w.kazanc.parcalar.push({ oyuncu: p.sahip, parca: p.parca });
    w.dusenler = [];
}

// ---------------------------------------------------------------- taşıma gemisi

export function tahliyeBaslat(w: Dunya): void {
    if (w.tasima) return;
    const gs = canliGemiler(w);
    const m = gs.length
        ? { x: gs.reduce((n, g) => n + g.x, 0) / gs.length, z: gs.reduce((n, g) => n + g.z, 0) / gs.length }
        : { ...D.GIRIS };
    const p = alanaKis(m.x + 260, m.z - 180);
    const oyuncu = Math.max(1, Object.keys(w.gemiler).length);
    const can = D.TASIMA_CAN * (1 + 0.5 * (oyuncu - 1)) * Math.sqrt(seviyeHasar(w.seviye));
    w.tasima = { x: p.x, z: p.z, yon: Math.PI * 0.5, can, maxCan: can, kalan: D.TAHLIYE_SURESI };
    w.faz = 'tahliye';
    w.fazT = 0;
    w.alanlar.length = 0;
    w.olaylar.push(['s', 'Taşıma gemisi geldi — 60 saniye koruyun!']);
}

// ---------------------------------------------------------------- adım

export function adim(w: Dunya, dt: number): void {
    w.t += dt;
    w.fazT += dt;
    w.olaylar.length = 0;
    izgara(w).kur(w.dusmanlar);

    for (const g of Object.values(w.gemiler)) {
        if (g.olu) {
            if (g.dogus > 0) {
                g.dogus -= dt;
                if (g.dogus <= 0) gemiDogur(w, g);
            }
            continue;
        }
        const bak = g.saldiri ? kilitli(w, g) : null;
        gemiHareket(g, dt, bak);
        if (g.kalkanBekle > 0) g.kalkanBekle -= dt;
        else if (g.kalkan < g.yapi.maxKalkan) g.kalkan = Math.min(g.yapi.maxKalkan, g.kalkan + g.yapi.maxKalkan * D.KALKAN_DOLUM * dt);
        silahlar(w, g, dt);
    }
    // Şok Dalgası'nın Çoklu tekrarları
    w.soklar = w.soklar.filter(s => {
        s.kalan -= dt;
        if (s.kalan > 0) return true;
        const g = w.gemiler[s.sahip];
        if (g && !g.olu) sokPatlat(w, g, s.silah);
        return false;
    });

    ucanlar(w, dt);
    mayinlar(w, dt);
    dusmanlar(w, dt);
    alanlar(w, dt);
    yonet(w, dt);
    enkazlar(w);
    ganimetler(w);

    if (w.faz === 'sandik' && w.fazT >= D.SANDIK_SURESI) { w.faz = 'bitti'; w.fazT = 0; }
    if (w.tasima && w.faz === 'tahliye' && !w.kaybedildi) {
        w.tasima.kalan -= dt;
        if (w.tasima.kalan <= 0) {
            w.tasima.kalan = 0;
            w.sicradi = true;
            w.olaylar.push(['s', 'Taşıma gemisi sıçradı — eve dönüyoruz!']);
        }
    }

    if (w.dusmanlar.some(d => d.olu)) w.dusmanlar = w.dusmanlar.filter(d => !d.olu);
}

export function gemiDogur(w: Dunya, g: Gemi): void {
    g.olu = false;
    g.dogus = 0;
    g.can = g.yapi.maxCan;
    g.kalkan = g.yapi.maxKalkan;
    g.x = D.GIRIS.x + (w.zar() - 0.5) * 120;
    g.z = D.GIRIS.z;
    g.hedef = null;
    g.cd = {};
}

// ---------------------------------------------------------------- niyetler (sistem içi)

export function git(w: Dunya, g: Gemi, x: number, z: number): void {
    if (g.olu || !Number.isFinite(x) || !Number.isFinite(z)) return;
    g.hedef = alanaKis(x, z);
}

export function kilitle(w: Dunya, g: Gemi, id: number | null): void {
    if (id === null) { g.kilit = null; g.saldiri = false; return; }
    const d = w.dusmanlar.find(x => x.id === id && !x.olu);
    if (d) g.kilit = d.id;
}

export function saldir(w: Dunya, g: Gemi, ac: boolean): void {
    if (g.olu) return;
    g.saldiri = ac;
}

/** GOD: bütün düşmanları öldür (ganimetsiz). */
export function hepsiniOldur(w: Dunya): void {
    for (const d of w.dusmanlar) {
        if (d.olu) continue;
        if (d.tur === 'boss') { dusmanOldu(w, d, null); continue; }
        d.olu = true;
        w.olaylar.push(['o', d.id, Math.round(d.x), Math.round(d.z), OLUM_KODU[d.tur]]);
        if (d.enkaz) {
            const e = w.enkazlar.find(x => x.id === d.enkaz);
            if (e && e.durum === 1 && --e.kalan <= 0) enkazAc(w, e);
        }
    }
}

export function bossuCagir(w: Dunya): void {
    if (w.faz !== 'savas') return;
    w.bar = 1;
    w.bossUyari = Math.min(w.bossUyari >= 0 ? w.bossUyari : 3, 3);
}
