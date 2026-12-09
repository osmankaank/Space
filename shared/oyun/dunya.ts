// Bir yıldız sistemi: düşman grupları, elitler, enkazlar, boss, taşıma gemisi (§4, §6).
// Sunucu 20 Hz koşturur; istemci yalnızca kendi gemisini tahmin eder
// (gemiHareket burada, ikisi de aynı fonksiyonu çağırır). Three.js YOK.
//
// v5 (§4): düşmanlar sistemde yaşar, gemilerin etrafında doğmaz. Pasifler
// vurulunca, saldırganlar yaklaşınca saldırır; vurulanın çevresindekiler de
// gelir. Uzaklaşırsan vazgeçip yerine döner. Silahlar tuşla ateşlenir (§3):
// Boşluk seçili hedefe saldırıyı açar, Q/W/E/R birer atış; kendiliğinden ateş
// yalnızca tetikleyicilerle olur ve pasif düşmana hiç olmaz.

import { D, kalabalik, seviyeCan, seviyeHasar, seviyeKredi } from './denge';
import { parcaZarla, renkZarla, type ParcaZari } from './ganimet';
import { zarci, type DugumTur } from './harita';
import { KRITIK_CARPAN, type SilahYapi, type TurId, type Yapi } from './parca';

export type Faz = 'hangar' | 'savas' | 'boss' | 'sandik' | 'bitti' | 'istasyon' | 'tahliye';
/** 'suru' ekranda Gezgin'dir (kod adı eski). */
export type DusmanTur = 'suru' | 'avci' | 'elit' | 'boss';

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
    /** Boşluk: seçili hedefe saldırı açık. Tekrar Boşluk, Ctrl+tık ya da hedefin ölümü kapatır. */
    saldiri: boolean;
    /** Silah parça id → kalan bekleme. */
    cd: Record<string, number>;
    /** Açık dronlar: silah parça id → durum. */
    dron: Record<string, { kalan: number; ates: number; oran: number }>;
    /** Hasar Tetikleyici birikimi. */
    alinan: number;
    olu: boolean;
    /** Doğuşa kalan sn; -1: yedek yok, sıradaki sistemi bekler. */
    dogus: number;
    olumsuz: boolean;
    hizCarpani: number;
    /** Sıçrama hazırlığına kalan sn (G2); hazırlanırken ateş edilmez. */
    sarj: number;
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
    /** Saldırgan: yaklaşınca saldırır. Pasif: yalnızca vurulunca (§4). */
    saldirgan: boolean;
    /** Kime saldırıyor: gemi id ya da 'T' (taşıma gemisi); null: sakin. */
    ofke: string | null;
    /** Vazgeçmez (boss, çağrılanlar, tahliye dalgası). */
    inatci: boolean;
    /** Yeri: dolaşma merkezi; vazgeçince buraya döner. */
    evX: number; evZ: number;
    gezX: number; gezZ: number;
    /** Hedef uzakta geçen süre (vazgeçme). */
    uzak: number;
    /** Eve dönüyor: saldırmaz, canı dolar. */
    donus: boolean;
    /** Grup kimliği; 0: grupsuz. */
    grup: number;
    /** Grubu tamamen ölünce başka yerde yeni grup doğar. */
    tekrar: boolean;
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
    kurulma: number; omur: number; silah: SilahYapi; kritik: boolean;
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
    kritik: boolean;
}

export interface Tasima {
    x: number; z: number; yon: number;
    can: number; maxCan: number;
    kalan: number;
}

/** Silah kodları ('a' olayı): istemci mermiyi buna göre çizer. */
export const SILAH_KODU = { lazer: 0, roket: 1, dron: 2, dusman: 3, boss: 4 } as const;
/** Alan kodları ('b' olayı). */
export const ALAN_KODU = { patlama: 0, roket: 1, mayin: 2, sok: 3, boss: 4, enkaz: 5, sicrama: 6 } as const;
/** Ölüm kodları ('o' olayı). */
export const OLUM_KODU = { suru: 0, elit: 1, boss: 2, gemi: 3, tasima: 4, avci: 5 } as const;

export type Olay =
    | ['a', string | number, string | number, number, number, number]
    /** Vuruş: hedef, miktar, x, z, kaynak, kritik. */
    | ['v', string | number, number, number, number, string | number, 0 | 1]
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
    /** Ganimet zenginliği 0-1 (SistemAyari.zengin). */
    zengin: number;
    dugumTur: DugumTur | 'hangar';
    /** Öğretici seferin kaçıncı sistemi (1-3); 0: öğretici değil. */
    ogretici: number;
    /** Sistem kurulurken ekip büyüklüğü (düşman canı ve grup sayısı). */
    oyuncu: number;
    faz: Faz;
    /** Mevcut fazda geçen süre. */
    fazT: number;
    /** Boss çubuğu 0-1. */
    bar: number;
    /** Tam çubuk puanı (§4, v6): her istasyon gereken/sayı; Gezgin 1, Avcı 2, Elit 5. Zamanla dolmaz. */
    gereken: number;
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
    /** Tahliye: sıradaki dalgaya kalan sn. */
    dalgaT: number;
    /** Ekibin ortak yedek gemisi (§7). */
    yedek: number;
    istasyon: { x: number; z: number } | null;
    olaylar: Olay[];
    /** Bu tick'in kazancı — sefer okuyup kalıcı kayda işler, sonra boşaltır. */
    kazanc: { kredi: number; parcalar: { oyuncu: string; parca: ParcaZari }[]; kesilen: Record<string, number> };
    kaybedildi: boolean;
    sicradi: boolean;
    sonrakiId: number;
    /** Yeniden doğacak grupların kalan süreleri. */
    yeniden: number[];
    /** Öğretici: sıradaki parça düşüşü bu tür olur (§8: ilk destek Çoğaltıcı). */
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
export function alanaKis(x: number, z: number, pay = 0): { x: number; z: number } {
    const d = hipot(x, z), r = D.ALAN - pay;
    if (d <= r) return { x, z };
    return { x: x / d * r, z: z / d * r };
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

const canliGemiler = (w: Dunya) => Object.values(w.gemiler).filter(g => !g.olu);

/** Radar (§4): ekibin herhangi bir gemisinin RADAR yakınında mı. Boss hep görünür. */
export function radarda(w: Dunya, x: number, z: number): boolean {
    for (const g of Object.values(w.gemiler)) if (!g.olu && hipot(g.x - x, g.z - z) <= D.RADAR) return true;
    return false;
}
export const gorunur = (w: Dunya, d: Dusman) => d.tur === 'boss' || radarda(w, d.x, d.z);

// ---------------------------------------------------------------- kurulum

export interface SistemAyari {
    tohum: number;
    seviye: number;
    tur: DugumTur | 'hangar';
    yedek: number;
    /** Ekip büyüklüğü; verilmezse 1. */
    oyuncu?: number;
    /** Öğretici seferin kaçıncı sistemi (1-3). */
    ogretici?: number;
    /** Yaratık zarı; verilmezse tohumdan (galakside gök tohumdan, yaratıklar her açılışta yeniden zarlanır). */
    zar?: number;
    /** Ganimet zenginliği 0-1 (galakside yoldan uzaklık, G3): Kredi ×(1+z), parçalar 5z seviye yukarıdan zarlanır. */
    zengin?: number;
}

export function sistemKur(a: SistemAyari): Dunya {
    const zar = zarci((a.zar ?? a.tohum) ^ 0x5bd1e995);
    const ogretici = a.ogretici ?? 0;
    const w: Dunya = {
        t: 0, tohum: a.tohum, seviye: a.seviye, dugumTur: a.tur, ogretici, oyuncu: Math.max(1, a.oyuncu ?? 1),
        zengin: Math.max(0, Math.min(1, a.zengin ?? 0)),
        faz: a.tur === 'hangar' ? 'hangar' : a.tur === 'istasyon' ? 'istasyon' : 'savas',
        fazT: 0, bar: 0, gereken: ogretici === 1 ? 4 : D.BAR_TAM, bossUyari: -1,
        gemiler: {}, dusmanlar: [], enkazlar: [], krediler: [], dusenler: [], mayinlar: [],
        alanlar: [], ucanlar: [], soklar: [], tasima: null, dalgaT: 0, yedek: a.yedek,
        istasyon: a.tur === 'istasyon' ? { x: D.GIRIS.x, z: D.GIRIS.z - 520 } : null,
        olaylar: [], kazanc: { kredi: 0, parcalar: [], kesilen: {} },
        kaybedildi: false, sicradi: false,
        sonrakiId: 1, yeniden: [],
        ilkDusus: null,
        zar,
    };
    if (a.tur !== 'hangar' && a.tur !== 'istasyon') {
        // Enkazlar girişten 1400-3000 br uzakta, birbirinden ayrık açılarda. Öğreticinin ilk sisteminde yok.
        const sayi = ogretici === 1 ? 0 : D.ENKAZ_SAYI;
        const taban = zar() * PI2;
        for (let i = 0; i < sayi; i++) {
            const aci = taban + (i / sayi) * PI2 + (zar() - 0.5) * 0.8;
            const r = 1400 + zar() * 1600;
            const p = alanaKis(D.GIRIS.x + Math.sin(aci) * r, D.GIRIS.z + Math.cos(aci) * r, 200);
            w.enkazlar.push({ id: `e${i + 1}`, x: Math.round(p.x), z: Math.round(p.z), durum: 0, kalan: 0 });
        }
        nufus(w);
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
        yapi, kilit: null, saldiri: false, cd: {}, dron: {}, alinan: 0,
        olu: false, dogus: 0, olumsuz: false, hizCarpani: 1, sarj: 0,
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

const DEGER = { suru: D.GEZGIN, avci: D.AVCI, elit: D.ELIT, boss: D.BOSS };

interface DogusAyari {
    enkaz?: string | null;
    saldirgan?: boolean;
    ofke?: string | null;
    inatci?: boolean;
    grup?: number;
    tekrar?: boolean;
}

function dusmanYap(w: Dunya, tur: DusmanTur, x: number, z: number, o: DogusAyari = {}): Dusman {
    const L = w.seviye;
    const s = DEGER[tur];
    const oyuncu = Math.max(w.oyuncu, Object.keys(w.gemiler).length, 1);
    const final = tur === 'boss' && w.dugumTur === 'final';
    // Öğreticinin ilk boss'u küçük (§8).
    const kucuk = tur === 'boss' && w.ogretici === 1;
    const can = s.can * seviyeCan(L) * (1 + D.OYUNCU_CAN * (oyuncu - 1)) * (final ? 1.8 : 1) * (kucuk ? 0.3 : 1);
    const p = alanaKis(x, z, 60);
    const d: Dusman = {
        id: w.sonrakiId++, tur, x: p.x, z: p.z, yon: w.zar() * PI2,
        can, maxCan: can,
        hiz: s.hiz * (0.92 + w.zar() * 0.16),
        hasar: s.hasar * seviyeHasar(L) * (kucuk ? 0.6 : 1),
        yaricap: s.yaricap,
        cd: 0.5 + w.zar() * s.bekleme,
        yavas: 0, yavasOran: 0,
        enkaz: o.enkaz ?? null, saldiriT: 2, sira: 0, final, olu: false,
        saldirgan: o.saldirgan ?? tur === 'avci',
        ofke: o.ofke ?? null, inatci: o.inatci ?? false,
        evX: p.x, evZ: p.z, gezX: p.x, gezZ: p.z, uzak: 0, donus: false,
        grup: o.grup ?? 0, tekrar: o.tekrar ?? false,
    };
    w.dusmanlar.push(d);
    return d;
}

let grupNo = 1;

/** Bir merkezin çevresinde n üyeli grup. Seviye 2'den üyeler Avcı da olabilir. */
function grupKur(w: Dunya, x: number, z: number, n: number, o: DogusAyari = {}, yaricap = 120): Dusman[] {
    const grup = o.grup ?? grupNo++;
    const l: Dusman[] = [];
    for (let i = 0; i < n && w.dusmanlar.length < D.DUSMAN_TAVAN; i++) {
        const a = w.zar() * PI2, r = n === 1 ? 0 : 40 + w.zar() * yaricap;
        const tur: DusmanTur = w.seviye >= 2 && w.ogretici !== 1 && w.zar() < D.AVCI_PAY ? 'avci' : 'suru';
        l.push(dusmanYap(w, tur, x + Math.sin(a) * r, z + Math.cos(a) * r, { ...o, grup }));
    }
    return l;
}

/** Grup için boş bir yer: girişten, diğer gruplardan ve (istenirse) bütün gemilerden uzak. */
function grupYeri(w: Dunya, gemilerdenUzak: boolean): { x: number; z: number } | null {
    const merkezler = w.dusmanlar.filter(d => !d.olu && d.tur !== 'boss').map(d => ({ x: d.evX, z: d.evZ }));
    for (let deneme = 0; deneme < 60; deneme++) {
        const a = w.zar() * PI2, r = Math.sqrt(w.zar()) * (D.ALAN - 300);
        const x = Math.sin(a) * r, z = Math.cos(a) * r;
        if (hipot(x - D.GIRIS.x, z - D.GIRIS.z) < D.GIRIS_BOS) continue;
        // Son denemelerde gruplar arası mesafeden vazgeç: harita dolu olsa da yer bulunsun.
        if (deneme < 40 && merkezler.some(m => hipot(m.x - x, m.z - z) < D.GRUP_ARA)) continue;
        if (w.enkazlar.some(e => hipot(e.x - x, e.z - z) < 500)) continue;
        if (gemilerdenUzak && Object.values(w.gemiler).some(g => hipot(g.x - x, g.z - z) < D.YENIDEN_UZAK)) continue;
        return { x, z };
    }
    return null;
}

/** Normal bir grup (Gezgin, seviye 2'den Avcı karışık); ölünce başka yerde yenisi doğar. */
function normalGrup(w: Dunya, gemilerdenUzak: boolean): void {
    const yer = grupYeri(w, gemilerdenUzak);
    if (!yer) return;
    const { boy } = kalabalik(w.seviye);
    const n = Math.round(boy[0] + w.zar() * (boy[1] - boy[0]));
    grupKur(w, yer.x, yer.z, Math.max(1, n), { tekrar: true });
}

/** Elit (pasif) ve yanında 2 Gezgin. */
function elitGrubu(w: Dunya, x: number, z: number, o: DogusAyari = {}): Dusman {
    const grup = grupNo++;
    const e = dusmanYap(w, 'elit', x, z, { ...o, grup });
    for (let i = 0; i < 2; i++) {
        const a = w.zar() * PI2;
        dusmanYap(w, 'suru', x + Math.sin(a) * 110, z + Math.cos(a) * 110, { ...o, grup, saldirgan: false });
    }
    return e;
}

/** Sistem açılınca düşmanlar haritaya dağılır (§4 kalabalık eğrisi). */
function nufus(w: Dunya): void {
    if (w.ogretici === 1) {
        // Öğretici ilk sistem: girişin çevresinde 4 tek Gezgin (pasif).
        const taban = w.zar() * PI2;
        for (let i = 0; i < 4; i++) {
            const a = taban + (i / 4) * PI2 + (w.zar() - 0.5) * 0.6;
            const r = 650 + w.zar() * 450;
            grupKur(w, D.GIRIS.x + Math.sin(a) * r, D.GIRIS.z + Math.cos(a) * r, 1, { tekrar: true });
        }
        return;
    }
    const elitDugum = w.dugumTur === 'elit';
    const { grup } = kalabalik(w.seviye);
    const gruplar = Math.round((grup + (w.oyuncu - 1)) * (elitDugum ? 0.5 : 1));
    for (let i = 0; i < gruplar; i++) normalGrup(w, false);
    const elit = elitDugum ? 3 + (w.seviye >= 4 ? 1 : 0) : w.ogretici ? 0 : w.seviye >= 4 ? 2 : w.seviye >= 2 ? 1 : 0;
    for (let i = 0; i < elit; i++) {
        const yer = grupYeri(w, false);
        if (yer) elitGrubu(w, yer.x, yer.z);
    }
}

/** GOD / performans denemesi: oyuncunun çevresine halka hâlinde n saldırgan Gezgin. */
export function suruYagdir(w: Dunya, merkez: { x: number; z: number; id?: string }, n: number): void {
    for (let i = 0; i < n && w.dusmanlar.length < D.DUSMAN_TAVAN; i++) {
        const a = (i / n) * PI2 * 7.3;
        const r = 260 + (i % 9) * 55 + w.zar() * 30;
        dusmanYap(w, 'suru', merkez.x + Math.sin(a) * r, merkez.z + Math.cos(a) * r, { saldirgan: true, ofke: merkez.id ?? null, inatci: true });
    }
}

/** GOD: yakına bir Elit grubu. */
export function elitDogur(w: Dunya, merkez: { x: number; z: number }): Dusman {
    const a = w.zar() * PI2;
    return elitGrubu(w, merkez.x + Math.sin(a) * 820, merkez.z + Math.cos(a) * 820);
}

function bossDogur(w: Dunya): void {
    const gs = canliGemiler(w);
    const m = gs.length ? gs[0] : null;
    const a = w.zar() * PI2;
    const p = m ? { x: m.x + Math.sin(a) * 650, z: m.z + Math.cos(a) * 650 } : { x: D.GIRIS.x, z: D.GIRIS.z - 650 };
    dusmanYap(w, 'boss', p.x, p.z, { saldirgan: true, inatci: true, ofke: m?.id ?? null });
    w.faz = 'boss';
    w.fazT = 0;
    w.olaylar.push(['s', w.dugumTur === 'final' ? 'FİNAL BOSS geldi!' : 'Boss geldi!']);
}

// ---------------------------------------------------------------- ganimet

function krediBirak(w: Dunya, x: number, z: number, toplam: number, adet = 1): void {
    // Toplam tam korunur (küçük Kredi'de parçacık başına yuvarlama şişirmesin); her parçacık en az 1.
    const t = Math.max(1, Math.round(toplam * (1 + w.zengin)));
    adet = Math.min(adet, t);
    for (let i = 0; i < adet; i++) {
        const deger = Math.floor(t / adet) + (i < t % adet ? 1 : 0);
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

/** Ganimet herkese ayrı düşer (§9): her oyuncu için kendi parçası. `tur` verilirse o tür (renk zarla). */
function parcaBirak(w: Dunya, x: number, z: number, kayma: number, evrensel = false, tur: TurId | null = null): void {
    let i = 0;
    const sv = w.seviye + Math.round(5 * w.zengin);   // yoldan uzakta bir Bölge yukarıdan: bir renk iyi
    for (const g of Object.values(w.gemiler)) {
        const a = (i++ / 4) * PI2 + w.zar();
        const parca: ParcaZari = w.ilkDusus ? { tur: w.ilkDusus, n: 0 }
            : tur ? { tur, n: tur === 'plaka' ? 0 : renkZarla(w.zar, sv, kayma) }
                : parcaZarla(w.zar, sv, kayma, evrensel);
        const p: DusenParca = {
            id: w.sonrakiId++, x: Math.round(x + Math.sin(a) * 40), z: Math.round(z + Math.cos(a) * 40), parca, sahip: g.id,
        };
        w.dusenler.push(p);
        w.olaylar.push(['p', p.id, p.x, p.z, parca.tur, parca.n, g.id]);
    }
    w.ilkDusus = null;
}

const elitKaymasi = (w: Dunya) => (w.dugumTur === 'elit' ? 1 : 0);
const barEkle = (w: Dunya, puan: number) => { if (w.faz === 'savas') w.bar = Math.min(1, w.bar + puan / w.gereken); };
/** Kutu düşer mi? Öğreticinin zorunlu ilk düşüşü her zaman düşer. */
const sans = (w: Dunya, p: number) => !!w.ilkDusus || w.zar() < p;

// ---------------------------------------------------------------- öfke (§4)

/** Düşman bu gemiye kızar; çevresindeki sakin düşmanlar da gelir. */
function kizdir(w: Dunya, d: Dusman, kim: string): void {
    // Başka bir gemiyle kavgadaysa ona devam eder (boss gemiler arasında gidip gelmesin).
    if (d.ofke && d.ofke !== 'T' && d.ofke !== kim && !d.donus) return;
    d.ofke = kim;
    d.donus = false;
    d.uzak = 0;
    for (const o of izgara(w).yakin(d.x, d.z, D.YARDIM, [])) {
        if (o === d || o.tur === 'boss' || (o.ofke && !o.donus)) continue;
        o.ofke = kim;
        o.donus = false;
        o.uzak = 0;
    }
}

function vazgec(d: Dusman): void {
    d.ofke = null;
    d.donus = true;
    d.uzak = 0;
}

// ---------------------------------------------------------------- hasar

function dusmanaHasar(w: Dunya, d: Dusman, miktar: number, g: Gemi | null, s: SilahYapi | null, kritik = false): void {
    if (d.olu || miktar <= 0) return;
    d.can -= miktar;
    w.olaylar.push(['v', d.id, Math.round(miktar), Math.round(d.x), Math.round(d.z), g?.id ?? '', kritik ? 1 : 0]);
    if (g) kizdir(w, d, g.id);
    if (s && s.yavaslatan > 0) {
        if (d.yavas <= 0) d.yavasOran = 0;
        d.yavas = D.YAVAS_SURE;
        d.yavasOran = Math.max(d.yavasOran, s.yavaslatan);
    }
    if (s && g && s.canEmici > 0 && !g.olu) g.can = Math.min(g.yapi.maxCan, g.can + miktar * s.canEmici);
    if (d.can <= 0) dusmanOldu(w, d, g);
    // Kritik Tetikleyici (§3): herhangi bir silah kritik vurunca bağlı silah o düşmana ateşler.
    if (kritik && g && !g.olu) {
        for (const t of g.yapi.silahlar) if (t.tKritik > 0) ates(w, g, t, 'tetik', d.olu ? null : d, t.tKritik);
    }
}

function dusmanOldu(w: Dunya, d: Dusman, g: Gemi | null): void {
    d.olu = true;
    w.olaylar.push(['o', d.id, Math.round(d.x), Math.round(d.z), OLUM_KODU[d.tur]]);
    if (g) w.kazanc.kesilen[g.id] = (w.kazanc.kesilen[g.id] ?? 0) + 1;
    // Hedef ölünce saldırı biter; başkasına kendiliğinden kilitlenilmez (§3).
    for (const x of Object.values(w.gemiler)) if (x.kilit === d.id) { x.kilit = null; x.saldiri = false; }
    const sk = seviyeKredi(w.seviye);
    if (d.tur === 'suru' || d.tur === 'avci') {
        const s = DEGER[d.tur];
        barEkle(w, s.puan);
        krediBirak(w, d.x, d.z, s.kredi * sk);
        if (sans(w, D.KUCUK_PARCA)) parcaBirak(w, d.x, d.z, 0);
    } else if (d.tur === 'elit') {
        barEkle(w, D.ELIT.puan);
        krediBirak(w, d.x, d.z, D.ELIT.kredi * sk, 6);
        if (sans(w, D.ELIT_PARCA)) parcaBirak(w, d.x, d.z, elitKaymasi(w), w.seviye >= 3 && w.zar() < 0.08);
        if (w.zar() < D.PLAKA_ELIT) parcaBirak(w, d.x, d.z, 0, false, 'plaka');
        if (w.seviye >= 4 && w.zar() < D.OTO_ELIT) parcaBirak(w, d.x, d.z, elitKaymasi(w), false, 'otomatik');
    } else {
        krediBirak(w, d.x, d.z, D.BOSS.kredi * sk * (d.final ? 2 : 1), 24);
        // Ne düşerse o (v6: kart seçimi yok); bazen hiç kutu düşmez.
        if (sans(w, D.BOSS_PARCA)) parcaBirak(w, d.x, d.z, 1 + elitKaymasi(w) + (d.final ? 1 : 0), w.seviye >= 3);
        if (w.zar() < D.PLAKA_BOSS) parcaBirak(w, d.x, d.z, 0, false, 'plaka');
        if (w.seviye >= 4 && w.zar() < D.OTO_BOSS) parcaBirak(w, d.x, d.z, 1 + elitKaymasi(w), false, 'otomatik');
        // Boss öldü: alanlar söner, düşmanlar çekilir, düşenler toplanır.
        w.alanlar.length = 0;
        for (const x of w.dusmanlar) if (!x.olu) { x.olu = true; w.olaylar.push(['o', x.id, Math.round(x.x), Math.round(x.z), OLUM_KODU[x.tur]]); }
        w.yeniden.length = 0;
        w.faz = 'sandik';
        w.fazT = 0;
        w.olaylar.push(['s', d.final ? 'Final boss yenildi!' : 'Boss yenildi!']);
    }
    if (d.enkaz) {
        const e = w.enkazlar.find(x => x.id === d.enkaz);
        if (e && e.durum === 1 && --e.kalan <= 0) enkazAc(w, e);
    }
    // Grup tamamen öldüyse bir süre sonra başka yerde yenisi doğar (§4).
    if (d.tekrar && w.faz !== 'sandik' && !w.dusmanlar.some(x => !x.olu && x.grup === d.grup)) {
        w.yeniden.push(D.YENIDEN[0] + w.zar() * (D.YENIDEN[1] - D.YENIDEN[0]));
    }
}

function enkazAc(w: Dunya, e: Enkaz): void {
    e.durum = 2;
    w.olaylar.push(['b', e.x, e.z, 260, ALAN_KODU.enkaz]);
    krediBirak(w, e.x, e.z, D.ENKAZ_KREDI * seviyeKredi(w.seviye), 10);
    if (sans(w, D.ENKAZ_PARCA)) parcaBirak(w, e.x, e.z, elitKaymasi(w), w.seviye >= 3 && w.zar() < 0.12);
    if (w.zar() < D.PLAKA_ENKAZ) parcaBirak(w, e.x, e.z, 0, false, 'plaka');
    // Her yaratık istasyonu çubuğun eşit payı: 3 istasyon → %33'er.
    barEkle(w, w.gereken / Math.max(1, w.enkazlar.length));
    w.olaylar.push(['s', `Yaratık istasyonu temizlendi! Boss çubuğu +%${Math.round(100 / Math.max(1, w.enkazlar.length))}`]);
}

/** Oyuncuya ya da taşıma gemisine hasar. `kaynak`: düşman id (-1: kırmızı alan). */
function gemiyeHasar(w: Dunya, hedef: string, miktar: number, kaynak: number): void {
    if (hedef === 'T') {
        const t = w.tasima;
        if (!t || t.can <= 0) return;
        miktar *= D.TASIMA_ZIRH;
        t.can -= miktar;
        w.olaylar.push(['v', 'T', Math.round(miktar), Math.round(t.x), Math.round(t.z), kaynak, 0]);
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
    w.olaylar.push(['v', g.id, Math.round(miktar), Math.round(g.x), Math.round(g.z), kaynak, 0]);
    if (g.can <= 0) { gemiOldu(w, g); return; }
    // Hasar Tetikleyici (§3): toplam Can + Kalkan'ın %10'u kadar hasar alındıkça, vurana.
    if (g.yapi.silahlar.some(s => s.tHasar > 0)) {
        g.alinan += miktar;
        const esik = D.HASAR_TETIK * (g.yapi.maxCan + g.yapi.maxKalkan);
        if (g.alinan >= esik) {
            g.alinan %= esik;
            const vuran = w.dusmanlar.find(d => d.id === kaynak && !d.olu) ?? null;
            for (const s of g.yapi.silahlar) if (s.tHasar > 0) ates(w, g, s, 'tetik', vuran, s.tHasar);
        }
    }
}

export function gemiOldu(w: Dunya, g: Gemi): void {
    g.olu = true;
    g.can = 0;
    g.kalkan = 0;
    g.hedef = null;
    g.kilit = null;
    g.saldiri = false;
    g.dron = {};
    g.sarj = 0;
    w.olaylar.push(['o', -1, Math.round(g.x), Math.round(g.z), OLUM_KODU.gemi]);
    if (w.yedek > 0) {
        w.yedek--;
        g.dogus = D.DOGUS_SURESI;
        w.olaylar.push(['s', `${g.ad} düştü — yedek gemi geliyor (${w.yedek} kaldı)`]);
    } else {
        g.dogus = -1;
        // yedek < 0: galaksi (G2), yedek gemi yok; evren son hanında doğurur.
        w.olaylar.push(['s', w.yedek < 0 ? `${g.ad} düştü` : `${g.ad} düştü — yedek gemi kalmadı`]);
    }
    const hepsi = Object.values(w.gemiler);
    if (hepsi.length && hepsi.every(x => x.olu && x.dogus < 0)) w.kaybedildi = true;
}

// ---------------------------------------------------------------- silahlar (§3: hepsi beceri)

const kilitli = (w: Dunya, g: Gemi): Dusman | null => {
    if (g.kilit === null) return null;
    const d = w.dusmanlar.find(x => x.id === g.kilit);
    return d && !d.olu ? d : null;
};

const menzilde = (g: { x: number; z: number }, d: Dusman, r: number) => hipot(d.x - g.x, d.z - g.z) <= r + d.yaricap;

/** Bize saldıran en yakın düşman. Pasif (sakin) düşmana kendiliğinden ateş edilmez. */
const saldiran = (w: Dunya, g: Gemi, x: number, z: number, r: number) =>
    izgara(w).enYakin(x, z, r, d => d.ofke !== g.id || d.donus);

/** Tuşla atış: seçili hedef (pasif olsa da — oyuncunun seçimi) menzildeyse o; yoksa bize saldıran en yakın. */
function tusHedefi(w: Dunya, g: Gemi, r: number): Dusman | null {
    const k = kilitli(w, g);
    if (k && menzilde(g, k, r)) return k;
    return saldiran(w, g, g.x, g.z, r);
}

/** Kendiliğinden atış (tetik, dron): saldırdığımız ya da bize kızgın seçili hedef; yoksa bize saldıran en yakın. */
function kendiHedefi(w: Dunya, g: Gemi, x: number, z: number, r: number): Dusman | null {
    const k = kilitli(w, g);
    if (k && (g.saldiri || (k.ofke === g.id && !k.donus)) && menzilde({ x, z }, k, r)) return k;
    return saldiran(w, g, x, z, r);
}

/** Ana hedef + Çoğaltıcı kadar yakındaki başka düşman (Roket, Yıldırım; Lazer hep tek hedef). */
function hedefler(w: Dunya, ana: Dusman, ek: number): Dusman[] {
    const liste = [ana];
    if (ek <= 0) return liste;
    const yakin = izgara(w).yakin(ana.x, ana.z, D.COKLU_YARICAP, tampon)
        .filter(d => d !== ana)
        .sort((a, b) => hipot(a.x - ana.x, a.z - ana.z) - hipot(b.x - ana.x, b.z - ana.z));
    for (let i = 0; i < ek && i < yakin.length; i++) liste.push(yakin[i]);
    // Yeterli düşman yoksa fazlası ana hedefe gider: Çoğaltıcı hiç boşa gitmez.
    while (liste.length < ek + 1) liste.push(ana);
    return liste;
}

const kritikMi = (w: Dunya, s: SilahYapi) => w.zar() < s.kritik;

function firlat(w: Dunya, g: Gemi, s: SilahYapi, d: Dusman, tur: 'lazer' | 'roket' | 'dron', ox: number, oz: number, ek = 0): void {
    const hiz = tur === 'roket' ? D.ROKET_HIZI : tur === 'dron' ? D.DRON_HIZI : D.LAZER_HIZI;
    const kritik = kritikMi(w, s);
    w.ucanlar.push({
        kaynak: g.id, hedef: d.id, kalan: hipot(d.x - ox, d.z - oz) / hiz,
        hasar: s.hasar * (kritik ? KRITIK_CARPAN : 1), silah: s, tur, zincir: s.zincir, vurulan: [d.id], ox, oz, kritik,
    });
    w.olaylar.push(['a', g.id, d.id, SILAH_KODU[tur], s.n, ek]);
}

function mayinBirak(w: Dunya, g: Gemi, s: SilahYapi): void {
    const geri = { x: g.x - Math.sin(g.yon) * 34, z: g.z - Math.cos(g.yon) * 34 };
    for (let i = 0; i <= s.coklu; i++) {
        const a = w.zar() * PI2, r = i === 0 ? 0 : 50 + w.zar() * 60;
        const m: Mayin = {
            id: w.sonrakiId++, sahip: g.id,
            x: Math.round(geri.x + Math.sin(a) * r), z: Math.round(geri.z + Math.cos(a) * r),
            kurulma: D.MAYIN_KURULMA, omur: D.MAYIN_OMUR, silah: s, kritik: kritikMi(w, s),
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

function alanHasari(w: Dunya, g: Gemi | null, s: SilahYapi, x: number, z: number, r: number, miktar: number, kod: number, haric?: Dusman, kritik = false): Dusman[] {
    w.olaylar.push(['b', Math.round(x), Math.round(z), Math.round(r), kod]);
    const vurulan = [...izgara(w).yakin(x, z, r, tampon)];
    // Kritik tetiği bir kez işlesin: yalnızca ilk vurulan kritik sayılır.
    let ilk = kritik;
    for (const d of vurulan) {
        if (d === haric) continue;
        dusmanaHasar(w, d, miktar, g, s, ilk);
        ilk = false;
    }
    return vurulan;
}

function yildirimCak(w: Dunya, g: Gemi, s: SilahYapi, ana: Dusman): void {
    for (const ilk of hedefler(w, ana, s.coklu)) {
        if (ilk.olu) continue;
        const kritik = kritikMi(w, s);
        const noktalar = [Math.round(g.x), Math.round(g.z)];
        const vurulan = new Set<number>();
        let simdiki: Dusman | null = ilk, hasar = s.hasar * (kritik ? KRITIK_CARPAN : 1);
        for (let h = 0; simdiki && h <= 2 + s.zincir; h++) {
            vurulan.add(simdiki.id);
            noktalar.push(Math.round(simdiki.x), Math.round(simdiki.z));
            const sx = simdiki.x, sz = simdiki.z;
            dusmanaHasar(w, simdiki, hasar, g, s, kritik && h === 0);
            if (s.alan > 0) alanHasari(w, g, s, sx, sz, s.alan, hasar * D.PATLAMA_ORAN, ALAN_KODU.patlama, simdiki);
            hasar *= D.ZINCIR_ZAYIFLAMA;
            simdiki = izgara(w).enYakin(sx, sz, D.ZINCIR_YARICAP, d => vurulan.has(d.id));
        }
        w.olaylar.push(['y', noktalar]);
    }
}

function sokPatlat(w: Dunya, g: Gemi, s: SilahYapi): void {
    const kritik = kritikMi(w, s);
    const vurulan = alanHasari(w, g, s, g.x, g.z, s.alan, s.hasar * (kritik ? KRITIK_CARPAN : 1), ALAN_KODU.sok, undefined, kritik);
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

/** Açık dron sayısı (çizim). */
export const dronSayisi = (g: Gemi) =>
    g.yapi.silahlar.reduce((n, s) => n + (g.dron[s.pid] ? 2 + s.coklu : 0), 0);

function dronlarAtes(w: Dunya, g: Gemi, s: SilahYapi): void {
    const n = 2 + s.coklu;
    const secilen: Dusman[] = [];
    for (let i = 0; i < n; i++) {
        const p = dronKonumu(g, w.t, i, n);
        const d = kendiHedefi(w, g, p.x, p.z, s.menzil) ?? secilen[0] ?? null;
        if (!d) break;
        secilen.push(d);
        firlat(w, g, s, d, 'dron', p.x, p.z, i);
    }
}

type AtisKaynagi = 'bosluk' | 'tus' | 'tetik' | 'oto';

/**
 * Bir silahı ateşle (§3). `hedef` verilirse ona (Boşluk: seçili hedef;
 * tetik: vuran ya da kritik yiyen). `oran`: tetikle çıkan atışın hasar oranı.
 * Silah hazır değilse ya da hedef yoksa ateşlemez, bekleme de başlamaz.
 */
function ates(w: Dunya, g: Gemi, s: SilahYapi, kaynak: AtisKaynagi, hedef: Dusman | null = null, oran = 1): boolean {
    if (g.olu || g.sarj > 0 || (g.cd[s.pid] ?? 0) > 0) return false;
    const sx = oran === 1 ? s : { ...s, hasar: s.hasar * oran };
    const kendi = kaynak === 'oto' || kaynak === 'tetik';
    const bul = (r: number) => {
        if (hedef && !hedef.olu) return menzilde(g, hedef, r) ? hedef : null;
        if (kaynak === 'bosluk') return null;
        return kendi ? kendiHedefi(w, g, g.x, g.z, r) : tusHedefi(w, g, r);
    };
    switch (s.tur) {
        case 'lazer': {
            // DarkOrbit gibi hep tek hedef: Çoğaltıcı aynı hedefe ek ışın (ek güç) verir.
            const d = bul(s.menzil);
            if (!d) return false;
            for (let i = 0; i <= s.coklu; i++) firlat(w, g, sx, d, 'lazer', g.x, g.z, i);
            break;
        }
        case 'roket': {
            const d = bul(s.menzil);
            if (!d) return false;
            for (const x of hedefler(w, d, s.coklu)) firlat(w, g, sx, x, 'roket', g.x, g.z);
            break;
        }
        case 'yildirim': {
            const d = bul(s.menzil);
            if (!d) return false;
            yildirimCak(w, g, sx, d);
            break;
        }
        case 'mayin':
            if (w.faz === 'hangar' || w.faz === 'istasyon') return false;
            // Kendiliğinden atış yalnızca bize saldıran biri yakındaysa (boşa mayın halısı olmasın).
            if (kendi && !bul(500)) return false;
            mayinBirak(w, g, sx);
            break;
        case 'sok':
            if (kendi && !bul(s.alan)) return false;
            sokPatlat(w, g, sx);
            for (let i = 1; i <= s.coklu; i++) w.soklar.push({ sahip: g.id, silah: sx, kalan: i * D.SOK_ARA });
            break;
        case 'dron':
            if (kendi && !bul(s.menzil + 150)) return false;
            g.dron[s.pid] = { kalan: D.DRON_SURE, ates: 0, oran };
            break;
    }
    g.cd[s.pid] = s.sarj;
    return true;
}

/** Q, W, E, R (çubuk 1-4): o kutudaki silahı bir kez ateşle. */
export function beceri(w: Dunya, g: Gemi, i: number): boolean {
    const pid = g.yapi.cubuk[i];
    const s = pid ? g.yapi.silahlar.find(x => x.pid === pid) : null;
    return !!s && ates(w, g, s, 'tus');
}

function silahlar(w: Dunya, g: Gemi, dt: number): void {
    for (const s of g.yapi.silahlar) g.cd[s.pid] = Math.max(0, (g.cd[s.pid] ?? 0) - dt);
    const ana = kilitli(w, g);
    if (!ana) { g.kilit = null; g.saldiri = false; }
    // Boşluk: saldırı açıkken Boşluk kutusundaki silah seçili hedefe ateşler.
    if (g.saldiri && ana) {
        const pid = g.yapi.cubuk[0];
        const s = pid ? g.yapi.silahlar.find(x => x.pid === pid) : null;
        if (s) ates(w, g, s, 'bosluk', ana);
    }
    // Otomatik Ateşleyici: hazır oldukça, yalnızca saldırılan ya da bize saldıran düşmana.
    for (const s of g.yapi.silahlar) if (s.tOto > 0) ates(w, g, s, 'oto', null, s.tOto);
    // Açık dronlar
    for (const [pid, st] of Object.entries(g.dron)) {
        const s = g.yapi.silahlar.find(x => x.pid === pid);
        st.kalan -= dt;
        st.ates -= dt;
        if (!s || st.kalan <= 0) { delete g.dron[pid]; continue; }
        if (st.ates <= 0) {
            st.ates = D.DRON_ATES;
            dronlarAtes(w, g, st.oran === 1 ? s : { ...s, hasar: s.hasar * st.oran });
        }
    }
}

/** Yoldaki vuruşları ilerlet; varanı işle (Sektirici, Patlatıcı, Delici burada). */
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
        dusmanaHasar(w, d, u.hasar, g, s, u.kritik);

        // Roketin kendi patlaması tam alan; diğerlerinde Patlatıcı yarım hasar.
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
        // Sektirici: en yakın, daha önce vurulmamış düşmana seker.
        if (u.zincir > 0) {
            const sonraki = izgara(w).enYakin(dx, dz, D.ZINCIR_YARICAP, e => u.vurulan.includes(e.id));
            if (sonraki) {
                const hiz = u.tur === 'roket' ? D.ROKET_HIZI : D.LAZER_HIZI;
                yeni.push({
                    kaynak: u.kaynak, hedef: sonraki.id, kalan: hipot(sonraki.x - dx, sonraki.z - dz) / hiz,
                    hasar: u.hasar * D.ZINCIR_ZAYIFLAMA, silah: s, tur: u.tur, zincir: u.zincir - 1,
                    vurulan: [...u.vurulan, sonraki.id], ox: dx, oz: dz, kritik: false,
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
            const hasar = m.silah.hasar * (m.kritik ? KRITIK_CARPAN : 1);
            alanHasari(w, w.gemiler[m.sahip] ?? null, m.silah, m.x, m.z, m.silah.alan, hasar, ALAN_KODU.mayin, undefined, m.kritik);
            w.olaylar.push(['M', m.id]);
            continue;
        }
        kalan.push(m);
    }
    w.mayinlar = kalan;
}

// ---------------------------------------------------------------- düşman yapay zekâsı (§4)

interface Hedef { id: string; x: number; z: number; r: number }

function hedefBul(w: Dunya, id: string): Hedef | null {
    if (id === 'T') {
        const t = w.tasima;
        return t && t.can > 0 ? { id: 'T', x: t.x, z: t.z, r: D.TASIMA_YARICAP } : null;
    }
    const g = w.gemiler[id];
    return g && !g.olu ? { id, x: g.x, z: g.z, r: D.GEMI_YARICAP } : null;
}

/** Vazgeçmeyen düşman hedefini kaybedince en yakın gemiye (ya da taşıma gemisine) döner. */
function yeniHedef(w: Dunya, d: Dusman): string | null {
    let en: string | null = null, enD = Infinity;
    for (const g of canliGemiler(w)) {
        const dd = hipot(g.x - d.x, g.z - d.z);
        if (dd < enD) { enD = dd; en = g.id; }
    }
    if (w.tasima && w.tasima.can > 0 && hipot(w.tasima.x - d.x, w.tasima.z - d.z) < enD) en = 'T';
    return en;
}

function dusmanlar(w: Dunya, dt: number): void {
    const iz = izgara(w);
    const gs = canliGemiler(w);
    for (const d of w.dusmanlar) {
        if (d.olu) continue;
        d.cd -= dt;
        if (d.yavas > 0) { d.yavas -= dt; if (d.yavas <= 0) d.yavasOran = 0; }
        const hiz = d.hiz * (1 - d.yavasOran);
        let vx = 0, vz = 0;

        if (d.donus) {
            // Vazgeçti: yerine döner, canı dolar.
            const dx = d.evX - d.x, dz = d.evZ - d.z, dd = hipot(dx, dz);
            d.can = Math.min(d.maxCan, d.can + d.maxCan * D.DONUS_DOLUM * dt);
            if (dd < 20) { d.donus = false; d.can = d.maxCan; d.gezX = d.evX; d.gezZ = d.evZ; }
            else { vx = dx / dd * hiz; vz = dz / dd * hiz; }
        } else {
            let h = d.ofke ? hedefBul(w, d.ofke) : null;
            if (d.ofke && !h) {
                if (d.inatci) { d.ofke = yeniHedef(w, d); h = d.ofke ? hedefBul(w, d.ofke) : null; }
                else vazgec(d);
            }
            // Saldırgan: yaklaşan gemiyi fark eder; grubu da gelir.
            if (!h && !d.donus && d.saldirgan) {
                for (const g of gs) {
                    if (hipot(g.x - d.x, g.z - d.z) > D.FARK) continue;
                    kizdir(w, d, g.id);
                    h = hedefBul(w, g.id);
                    break;
                }
            }
            if (h) {
                const dx = h.x - d.x, dz = h.z - d.z, dd = hipot(dx, dz) || 1;
                if (!d.inatci) {
                    d.uzak = dd > D.VAZGEC_UZAK ? d.uzak + dt : 0;
                    if (d.uzak > D.VAZGEC_SURE || hipot(d.x - d.evX, d.z - d.evZ) > D.VAZGEC_EV) vazgec(d);
                }
                if (!d.donus) {
                    // DarkOrbit NPC'si gibi: belli mesafede dolanır, menzilden ateş eder.
                    const s = DEGER[d.tur];
                    const mesafe = s.mesafe + h.r;
                    const yan = (d.id % 2 ? 1 : -1);
                    if (dd > mesafe + 50) { vx = dx / dd * hiz; vz = dz / dd * hiz; }
                    else if (dd < mesafe - 80) { vx = -dx / dd * hiz * 0.7; vz = -dz / dd * hiz * 0.7; }
                    else { vx = -dz / dd * hiz * 0.5 * yan; vz = dx / dd * hiz * 0.5 * yan; }
                    if (dd <= s.menzil + h.r && d.cd <= 0) {
                        d.cd = s.bekleme;
                        w.ucanlar.push({
                            kaynak: d.id, hedef: h.id, kalan: dd / D.DUSMAN_LAZER_HIZI, hasar: d.hasar,
                            silah: null, tur: 'dusman', zincir: 0, vurulan: [], ox: d.x, oz: d.z, kritik: false,
                        });
                        w.olaylar.push(['a', d.id, h.id, d.tur === 'boss' ? SILAH_KODU.boss : SILAH_KODU.dusman, 0, 0]);
                    }
                    if (d.tur === 'boss') bossSaldirisi(w, d, dt);
                }
            } else if (!d.donus) {
                // Sakin: yerinin çevresinde yavaşça dolaşır.
                const dx = d.gezX - d.x, dz = d.gezZ - d.z, dd = hipot(dx, dz);
                if (dd < 15) {
                    const a = w.zar() * PI2, r = w.zar() * D.GEZ_YARICAP;
                    const p = alanaKis(d.evX + Math.sin(a) * r, d.evZ + Math.cos(a) * r, 60);
                    d.gezX = p.x; d.gezZ = p.z;
                } else { vx = dx / dd * hiz * D.GEZ_HIZ; vz = dz / dd * hiz * D.GEZ_HIZ; }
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
    const hasar = b.hasar * 3.2;
    const alan = (a: Omit<KirmiziAlan, 'id' | 'kalan'>) => w.alanlar.push({ ...a, id: w.sonrakiId++, kalan: a.toplam });
    switch (b.sira++ % 4) {
        case 0:   // daire: her oyuncunun altına (final: bir de yanına)
            for (const g of gs) {
                alan({ sekil: 0, x: g.x, z: g.z, r: 150, r2: 0, x2: 0, z2: 0, toplam: 1.5, hasar });
                if (b.final) alan({ sekil: 0, x: g.x + 220 * (w.zar() - 0.5) * 2, z: g.z + 220 * (w.zar() - 0.5) * 2, r: 130, r2: 0, x2: 0, z2: 0, toplam: 1.7, hasar });
            }
            break;
        case 1:   // halka: boss'un çevresi, içi güvenli
            alan({ sekil: 1, x: b.x, z: b.z, r: 200, r2: 560, x2: 0, z2: 0, toplam: 1.6, hasar: hasar * 1.2 });
            break;
        case 2: { // çağrı (§4): yanına küçük bir grup (seviye 1'de 2 Gezgin)
            const n = Math.round((2 + Math.floor((w.seviye - 1) / 2)) * (b.final ? 1.5 : 1));
            grupKur(w, b.x, b.z, n, { saldirgan: true, inatci: true, ofke: yeniHedef(w, b) }, 200);
            w.olaylar.push(['s', 'Boss yardım çağırdı!']);
            break;
        }
        case 3: { // şerit: boss'tan bir oyuncuya
            const g = gs[Math.floor(w.zar() * gs.length) % gs.length];
            const dx = g.x - b.x, dz = g.z - b.z, dd = hipot(dx, dz) || 1;
            alan({ sekil: 2, x: b.x, z: b.z, r: 85, r2: 0, x2: b.x + dx / dd * 1300, z2: b.z + dz / dd * 1300, toplam: 1.5, hasar: hasar * 1.3 });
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

/** Tahliye dalgası (§6): iki yönden, taşıma gemisine saldıran düşmanlar. */
function dalga(w: Dunya): void {
    const t = w.tasima;
    if (!t) return;
    const L = w.seviye;
    const [a, b] = w.ogretici ? [2, 2] : [2 + Math.floor((L - 1) / 2), 3 + Math.floor(3 * (L - 1) / 4)];
    const n = Math.round(a + w.zar() * (b - a));
    const aci = w.zar() * PI2;
    for (let yon = 0; yon < 2; yon++) {
        const k = yon === 0 ? Math.ceil(n / 2) : Math.floor(n / 2);
        const ac = aci + yon * Math.PI + (w.zar() - 0.5) * 0.8;
        const r = 950 + w.zar() * 200;
        if (k > 0) grupKur(w, t.x + Math.sin(ac) * r, t.z + Math.cos(ac) * r, k, { saldirgan: true, inatci: true, ofke: 'T' });
    }
}

function yonet(w: Dunya, dt: number): void {
    const savas = w.faz === 'savas' || w.faz === 'boss' || w.faz === 'tahliye';
    if (!savas) return;

    // Yeniden doğma: harita boşalmaz, kalabalıklaşmaz da (§4).
    for (let i = w.yeniden.length - 1; i >= 0; i--) {
        w.yeniden[i] -= dt;
        if (w.yeniden[i] > 0) continue;
        w.yeniden.splice(i, 1);
        normalGrup(w, true);
    }

    if (w.faz === 'tahliye' && w.tasima) {
        w.dalgaT -= dt;
        if (w.dalgaT <= 0) { w.dalgaT = D.DALGA_ARA; dalga(w); }
    }

    // Boss çubuğu (§4, v6): yalnızca istasyonlar ve kesilen düşmanlar doldurur (barEkle).
    if (w.faz === 'savas') {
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
        const g = canliGemiler(w).find(x => hipot(x.x - e.x, x.z - e.z) <= D.ENKAZ_UYANMA);
        if (!g) continue;
        e.durum = 1;
        // Savunucular (§4): seviye 1'de 2, her seviyede +1 (en çok 8); seviye 3'ten bir de Elit.
        const n = Math.min(D.ENKAZ_SAVUNUCU[1], D.ENKAZ_SAVUNUCU[0] + w.seviye - 1);
        e.kalan = grupKur(w, e.x, e.z, n, { enkaz: e.id, saldirgan: true, ofke: g.id }, 300).length;
        if (w.seviye >= 3 && w.dusmanlar.length < D.DUSMAN_TAVAN) {
            const a = w.zar() * PI2;
            dusmanYap(w, 'elit', e.x + Math.sin(a) * 300, e.z + Math.cos(a) * 300, { enkaz: e.id, ofke: g.id });
            e.kalan++;
        }
        w.olaylar.push(['s', 'Yaratık istasyonu savunması uyandı!']);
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
    const p = alanaKis(m.x + 260, m.z - 180, 400);
    const oyuncu = Math.max(1, Object.keys(w.gemiler).length);
    const can = D.TASIMA_CAN * (1 + 0.5 * (oyuncu - 1)) * seviyeHasar(w.seviye);
    w.tasima = { x: p.x, z: p.z, yon: Math.PI * 0.5, can, maxCan: can, kalan: D.TAHLIYE_SURESI };
    w.faz = 'tahliye';
    w.fazT = 0;
    w.dalgaT = 3;
    w.alanlar.length = 0;
    w.olaylar.push(['s', 'Taşıma gemisi geldi — 60 saniye koruyun!']);
}

// ---------------------------------------------------------------- adım

export function adim(w: Dunya, dt: number): void {
    w.t += dt;
    w.fazT += dt;
    // Olayları okuyan siler (sunucu gönderince): tick arasında gelen niyetlerin (Q-R becerileri,
    // mesajlar) olayları da böylece bir sonraki pakete girer; burada silinseydi kaybolurlardı.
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
        else {
            // 4 sn hasar almayınca kalkan dolar, Zırh'ın can yenilemesi işler.
            if (g.kalkan < g.yapi.maxKalkan) g.kalkan = Math.min(g.yapi.maxKalkan, g.kalkan + g.yapi.maxKalkan * D.KALKAN_DOLUM * dt);
            if (g.can < g.yapi.maxCan) g.can = Math.min(g.yapi.maxCan, g.can + g.yapi.yenileme * dt);
        }
        silahlar(w, g, dt);
    }
    // Şok Dalgası'nın Çoğaltıcı tekrarları (patlarken tetiklenen yeni şoklar yeni listeye girer)
    const soklar = w.soklar;
    w.soklar = [];
    for (const s of soklar) {
        s.kalan -= dt;
        if (s.kalan > 0) { w.soklar.push(s); continue; }
        const g = w.gemiler[s.sahip];
        if (g && !g.olu) sokPatlat(w, g, s.silah);
    }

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
    g.dron = {};
    g.alinan = 0;
}

// ---------------------------------------------------------------- niyetler (sistem içi)

export function git(w: Dunya, g: Gemi, x: number, z: number): void {
    if (g.olu || !Number.isFinite(x) || !Number.isFinite(z)) return;
    g.hedef = alanaKis(x, z);
}

/** Seç (DarkOrbit): seçmek saldırmak değildir. Başka hedef seçmek saldırıyı durdurur. */
export function kilitle(w: Dunya, g: Gemi, id: number | null): void {
    if (id === null) { g.kilit = null; g.saldiri = false; return; }
    const d = w.dusmanlar.find(x => x.id === id && !x.olu);
    if (!d || d.id === g.kilit) return;
    g.kilit = d.id;
    g.saldiri = false;
}

/** Boşluk (§3): seçili hedefe saldırıyı aç ya da kapat. Kapatınca hedef seçili kalır. */
export function saldir(w: Dunya, g: Gemi, ac: boolean): void {
    if (g.olu) return;
    g.saldiri = ac && kilitli(w, g) !== null;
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
    for (const g of Object.values(w.gemiler)) { g.kilit = null; g.saldiri = false; }
}

export function bossuCagir(w: Dunya): void {
    if (w.faz !== 'savas') return;
    w.bar = 1;
    w.bossUyari = Math.min(w.bossUyari >= 0 ? w.bossUyari : 3, 3);
}
