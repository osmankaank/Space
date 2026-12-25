// Bir yer (galakside bir sistem ya da gezegen): düşman grupları, elitler, yaratık istasyonları, boss.
// Sunucu 20 Hz koşturur; istemci yalnızca kendi gemisini tahmin eder
// (gemiHareket burada, ikisi de aynı fonksiyonu çağırır). Three.js YOK.
//
// v5 (§4): düşmanlar sistemde yaşar, gemilerin etrafında doğmaz. Pasifler
// vurulunca, saldırganlar yaklaşınca saldırır; vurulanın çevresindekiler de
// gelir. Uzaklaşırsan vazgeçip yerine döner. Silahlar tuşla ateşlenir (§3):
// Boşluk seçili hedefe saldırıyı açar, Q/W/E/R birer atış; kendiliğinden ateş
// yalnızca tetikleyicilerle olur ve pasif düşmana hiç olmaz.

import {
    biyomKaydir, biyomKur, biyomZamanAdimi, gazIcindeMi, golgedeMi, isikKesildiMi, iyonIcindeMi, jetAciFarki,
    type BiyomDurum, type BiyomTur,
} from './biyom';
import { damarAdim, kristalKirildi, type Damar } from './damar';
import { D, kalabalik, seviyeCan, seviyeHasar, seviyeKredi } from './denge';
import { bosa, pvpHasari, pvpTavan, vurabilir } from './duello';
import { coskunHasar, coskunHiz, ekAdim, ekHasar, ekMermiBitti, ekOlum, ekTak, ekVurus, dengeVur, ekZaman, liderYap, muhafizEkleri, nadirYap, type EkId } from './ekler';
import { parcaZarla, renkZarla, type ParcaZari } from './ganimet';
import type { HalkaTur } from './halka';
import { ASIRI_ONIKS, MADEN_TURLERI, type MadenKesesi, type MadenTur } from './maden';
import { adliBossBul } from './kontrat';
import { ESSIZLER, KRITIK_CARPAN, type SilahYapi, type TurId, type Yapi } from './parca';
import { zarci, type StarType } from './sistem';
import { KIMLIK, dusmanAcik } from './yildiz';

export type Faz = 'savas' | 'boss' | 'sandik' | 'bitti' | 'istasyon';
/** Yerin türü: açık han (istasyon, yaratık yok) ya da yaratıklı yer. */
export type YerTur = 'savas' | 'istasyon';
/** 'suru' ekranda Gezgin'dir (kod adı eski). Faz 3: 6 bölgesel arketip eklendi. */
export type DusmanTur =
    | 'suru' | 'avci' | 'elit' | 'boss'
    | 'kalkanli' | 'topcu' | 'yuva' | 'mayinci' | 'baglayici' | 'bekci'
    | 'kapan' | 'tasiyici' | 'yansitici' | 'kristal' | 'pilot';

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
    olumsuz: boolean;
    hizCarpani: number;
    /** Geçici çarpanlarla (V, çekici, bağ) bu adımdaki tavan hız; istemci tahmini bunu kullanır. */
    anlikHiz: number;
    /** Hız vektörü (br/sn). */
    vx: number;
    vz: number;
    /** Sıçrama hazırlığına kalan sn (G2); hazırlanırken ateş edilmez. */
    sarj: number;
    /** Yıldız korona ısısı (0..100). */
    isi: number;
    /** Uçuş (ucus.ts): anlık hız (br/sn), itki (0 ya da 1), seyir, tuşlarla verilen yön, gidiş yönü, gök cisminin tutuşu (0..1), Öz imzası (0..100). */
    hiz: number;
    scGaz: number;
    seyir: 0 | 1;
    surus: { x: number; z: number } | null;
    /** 1: peşinde düşman var ya da vuruşuyor; itki sınırlı. */
    kavga: 0 | 1;
    scYon: number;
    cekim: number;
    imza: number;
    /** Halka darbesi bekleme süresi (sn; 0 = hazır). */
    darbeT: number;
    /** 1c üstünü gördü: hızlı uçuştan çıkınca Halka darbesi atar. */
    ftlGordu: boolean;
    hedefPoi: string | null;
    /** Yakınında bulunduğu yerel bölge kodu (ör. `Sultanhanı/1`) ya da açık uzayda null. */
    icBolge: string | null;
    /** İyon bulutu içinde gizli mi. */
    gizli: boolean;
    /** Nötron jeti kenarında biriken aşırı yükleme süresi (2.5 sn → 2× sıçrama menzili). */
    jetSure: number;
    /** 1: Halka nötron jetiyle 1 kez 2× Hyperspace menziline aşırı yüklendi. */
    superSarj: 0 | 1;
    /** Faz 3: Gemi kimliği (1..5), takılı Halkalar, Öz oranı (0..1) ve V çekirdek yeteneği durumu. */
    gemiId: number;
    halkaTur: HalkaTur;
    ozOran: number;
    vCd: number;
    vAktif: boolean;
    vSure: number;
    /** Saka: açık savuşturma penceresi (sn). */
    vPencere: number;
    /** Gemi 5 Kervansaray dron duruşu: 0 Saldırı, 1 Onarım, 2 Toplama. */
    vDurus: 0 | 1 | 2;
    /** Gemi 4 Burç kubbesinin biriktirdiği hasar (her 2.000'de itici şok dalgası). */
    kalkanEmilen: number;
    /** Gemi 2 Gölge sahte Öz izi (düşman öfkesini çeker). */
    sahteIz: { x: number; z: number; kalan: number } | null;
    /** Uzayda standart Halka değişimi montaj kilidi (10 sn). */
    halkaMontajT: number;
    /** Kervansaray kalıcı dron atış sayacı. */
    kaliciDronT: number;
    /** Bağlayıcı düşman çekim/yavaşlatma süresi (sn). */
    bagliT?: number;
    /** Düellodaki rakibin id'si; o sürerken başka hiçbir şey hasar vermez. */
    rakip?: string;
    /** Düelloda canı bitti. */
    yenildi?: boolean;
    /** Açık uçuyor (kara delikte, koruması bitmiş); aynı tayfadakiler birbirini vuramaz. */
    acik?: boolean;
    tayfa?: string;
    /** Kaptan gemisi (kaptan.ts): ganimet toplamaz. Korsan herkesle, devriye aranan pilotla vuruşur. */
    bot?: true;
    taraf?: 'korsan' | 'devriye';
    /** Aranan pilot: devriye vurabilir. */
    suclu?: boolean;
    /** Kör Kuyu: taşıdığı külçe (yavaşlatır) ve hasar tavanının katı. */
    yuk?: number;
    pvpKat?: number;
    /** Pilotlardan alabileceği hasarın o anki payı. */
    pvpPay?: number;
    /** Son vuran pilot ve bunun sayılacağı süre (sn). */
    sonVuran?: string;
    sonVuranT?: number;
    /** Bu kavgada kimden ne kadar yedi: "tür|neden" → hasar. Kalkan dolmaya başlayınca silinir. */
    yara?: Record<string, number>;
    /** Tıklanan yerdeki parça: gemi yanına varınca alınır. */
    topla?: number | null;
    /** Son pilot vuruşundan sonra tayfanın donduğu süre (sn): takip etmek vuruşmayı kesmez. */
    pvpT?: number;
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
    olu: boolean;
    /** Saldırgan: yaklaşınca saldırır. Pasif: yalnızca vurulunca (§4). */
    saldirgan: boolean;
    /** Kime saldırıyor (gemi id); null: sakin. */
    ofke: string | null;
    /** Vazgeçmez (boss ve çağırdıkları). */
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
    /** Uyuyan anıt düşman / Landmark Boss (yaklaşınca veya hasar alınca uyanır). */
    uyuyor?: boolean;
    /** Bağlayıcı düşmanın aktif bağ hedefi (gemi id). */
    bagHedef?: string | null;
    /** Taşıyıcı kalkan bağı kalan süre (sn) — aktifken -%70 hasar alır. */
    kalkanBagli?: number;
    /** Taşıyıcı kalkan bağı kesilme bekleme süresi (sn). */
    bagKesikT?: number;
    /** Gölge (`pilot`): hasarın gerçek sahibi olan gemi. */
    gemi?: string;
    /** Damar kristali: parlarken kıran zinciri sürdürür. */
    parlak?: boolean;
    /** Kapan pusu gizliliği (yaklaşınca veya vurulunca bozulur). */
    gizli?: boolean;
    /** Lider: 1 mavi, 2 mor. Muhafızda yazılmaz. */
    n?: 1 | 2;
    ek?: EkId[];
    /** Atılgan'ın sıradaki atılışına kalan ve hazırladığı şerit. */
    ekT?: number;
    atilma?: { alan: number; kalan: number; x2: number; z2: number };
    /** Korlu'nun yeniden yakabilmesine kalan. */
    korT?: number;
    /** Sersemliğe kalan: kıpırdamaz, %50 fazla hasar alır. */
    sersem?: number;
    /** Denge çubuğu 0-1: Roket ve Şok doldurur, dolunca sersemler. `dengeT` son ağır vuruştan bu yana (eksi: henüz dolmaz). */
    denge?: number;
    dengeT?: number;
    dengeKat?: number;
    /** Kim en son ne zaman vurdu (dünya saniyesi): tecrübe yalnız bunlara gider. */
    vuranlar?: Record<string, number>;
    /** Önder'in coşkusuna kalan. */
    coskun?: number;
    kabuk?: number;
    /** Son vuruştan bu yana (Kabuklu, Onaran). */
    vurulmaT?: number;
}

export interface Enkaz {
    id: string;
    x: number;
    z: number;
    /** 0 kapalı, 1 savunuluyor, 2 açık. */
    durum: 0 | 1 | 2;
    kalan: number;
}

/** `m` varsa Kredi değil o madendir; `deger` adedi. */
export interface KrediParca { id: number; x: number; z: number; deger: number; m?: MadenTur }
/** `bayrak`: 0 normal, 1 eşsiz, 2 mühür (istemci ışık sütunu için). */
export interface DusenParca { id: number; x: number; z: number; parca: ParcaZari; sahip: string; bayrak: 0 | 1 | 2 }
export interface Mayin {
    id: number; sahip: string; x: number; z: number;
    kurulma: number; omur: number; silah: SilahYapi; kritik: boolean;
    /** Hasar payı: Çoğaltıcı'nın ek mayınları zayıftır. */
    pay: number;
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
    /** Hazırlayan düşman: Roket ya da Şok ona isabet ederse alan söner. Boss'unki bozulmaz, yazılmaz. */
    sahip?: number;
    /** Patlayan: düşmanlara da bu kadar işler. */
    herkese?: number;
}

/** Düz giden düşman mermisi: yolundaki ilk gemiyi vurur, kayada söner. */
export interface DusmanMermisi {
    id: number; sahip: number;
    x: number; z: number; vx: number; vz: number;
    omur: number; hasar: number; r: number;
}

/** Yolda olan vuruş: varınca işler (oyuncunun lazeri ve roketi güdümlü, ıskalamaz). */
interface Ucan {
    kaynak: string | number;
    hedef: number | string;
    kalan: number;
    hasar: number;
    silah: SilahYapi | null;
    tur: 'lazer' | 'roket' | 'dron';
    zincir: number;
    vurulan: number[];
    ox: number; oz: number;
    kritik: boolean;
}

/** Silah kodları ('a' olayı): istemci mermiyi buna göre çizer. */
export const SILAH_KODU = { lazer: 0, roket: 1, dron: 2, dusman: 3, boss: 4 } as const;
/** Alan kodları ('b' olayı). */
export const ALAN_KODU = { patlama: 0, roket: 1, mayin: 2, sok: 3, boss: 4, enkaz: 5, sicrama: 6, iptal: 7, savusturma: 8, kristal: 9, sersem: 10 } as const;
/** Ölüm kodları ('o' olayı). */
export const OLUM_KODU: Record<DusmanTur | 'gemi', number> = {
    suru: 0, elit: 1, boss: 2, gemi: 3, avci: 5,
    kalkanli: 6, topcu: 7, yuva: 8, mayinci: 9, baglayici: 10, bekci: 11,
    kapan: 12, tasiyici: 13, yansitici: 14, kristal: 15, pilot: 3,
};

export type Olay =
    | ['a', string | number, string | number, number, number, number]
    /** Vuruş: hedef, miktar, x, z, kaynak, 1 kritik / 2 arkadan. */
    | ['v', string | number, number, number, number, string | number, 0 | 1 | 2]
    | ['o', number, number, number, number]
    | ['b', number, number, number, number]
    /** Düşman mermisi doğdu: id, x, z, vx, vz, ömür, tür (0 hafif, 1 ağır, 2 boss). */
    | ['z', number, number, number, number, number, number, 0 | 1 | 2]
    /** Mermi bitti: id, 1 gemiye çarptı / 0 kayada söndü. Ömrü dolan bildirilmez. */
    | ['Z', number, 0 | 1]
    | ['y', number[]]
    | ['k', number, number, number, number, number?]
    | ['K', number, string]
    | ['p', number, number, number, string, number, string, (0 | 1 | 2)?, string?]
    | ['P', number]
    | ['m', number, number, number, string]
    | ['M', number]
    | ['s', string]
    /** Telsiz: hikaye.ts TELSIZ kodu. */
    | ['t', string, string?]
    /** Dikkat işareti: pilot, x, z. */
    | ['i', string, number, number]
    | ['tarama', string, number, number]
    /** Kaptanın sözü: gemisinin üstünde yazar. */
    | ['w', string, string];

export interface Dunya {
    t: number;
    tohum: number;
    seviye: number;
    /** Tek sistem uzayında bu balonun merkezi ve yerel savaş yarıçapı (varsayılan 0, 0, D.ALAN). */
    merkezX: number;
    merkezZ: number;
    yariCap: number;
    /** Ganimet zenginliği 0-1 (SistemAyari.zengin). */
    zengin: number;
    tur: YerTur;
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
    /** Çağrılan boss'un can çarpanı (hikâye sahnesi koyar). */
    bossKat?: number;
    /** Hikâye boss'unun adı (H3); null: "Boss". Hikâye boss'u parçayı kesin düşürür. */
    bossAd: string | null;
    gemiler: Record<string, Gemi>;
    dusmanlar: Dusman[];
    enkazlar: Enkaz[];
    krediler: KrediParca[];
    dusenler: DusenParca[];
    mayinlar: Mayin[];
    alanlar: KirmiziAlan[];
    ucanlar: Ucan[];
    mermiler: DusmanMermisi[];
    damarlar: Damar[];
    soklar: { sahip: string; silah: SilahYapi; kalan: number; pay: number }[];
    istasyon: { x: number; z: number } | null;
    olaylar: Olay[];
    /** Bu tick'in kazancı — evren okuyup kalıcı kayda işler, sonra boşaltır. */
    kazanc: {
        kredi: number;
        maden: Partial<MadenKesesi>;
        parcalar: { oyuncu: string; parca: ParcaZari }[];
        kesilen: Record<string, number>;
        /** Düşmanı vuranların ham tecrübesi; pilotun seviyesi evrende hesaba katılır. */
        tecrube: Record<string, number>;
        oz: Record<string, number>;
        bossYenildi: string | null;
    };
    /** Göç sinyali: iki kat grup, her lider ekli. */
    goc: boolean;
    /** Sistemin yıldız sınıfı; galaksi dışı denemede null. */
    sinif: StarType | null;
    /** Yıldız korona arenası mı (ısı mekaniği). */
    yildiz: boolean;
    /** Acil iniş boş uzay cebi mi (seyrek yağmacı). */
    acil: boolean;
    /** 4 çevre biyomu durumu (kayalık, iyon, korona, nötron veya yok). */
    biyom: BiyomDurum;
    sonrakiId: number;
    /** Yeniden doğacak grupların kalan süreleri. */
    yeniden: number[];
    /** Bu dünyada bugüne kadar kesilen toplam düşman sayısı (Çöküş Yarığı genişlemesi için). */
    toplamKesilen: number;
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

/** İki yön arası işaretli açı (−π..π). */
const aciFark = (a: number, b: number): number => {
    const d = (b - a) % PI2;
    return d > Math.PI ? d - PI2 : d < -Math.PI ? d + PI2 : d;
};

/** Noktayı (cx, cz) merkezli rad yarıçaplı alanın içine çeker. */
export function alanaKis(x: number, z: number, pay = 0, cx = 0, cz = 0, rad = D.ALAN): { x: number; z: number } {
    const dx = x - cx, dz = z - cz;
    const d = hipot(dx, dz), r = Math.max(100, rad - pay);
    if (d <= r) return { x, z };
    return { x: cx + dx / d * r, z: cz + dz / d * r };
}

/** Ebeveyn gök cismi yörüngede yavaşça kayarken yerel balondaki nesneleri birlikte taşır (gemilere dokunmaz). */
export function dunyaKaydir(w: Dunya, dx: number, dz: number): void {
    if (Math.abs(dx) < 1e-6 && Math.abs(dz) < 1e-6) return;
    w.merkezX += dx;
    w.merkezZ += dz;
    if (w.istasyon) { w.istasyon.x += dx; w.istasyon.z += dz; }
    for (const d of w.dusmanlar) {
        d.x += dx; d.z += dz;
        d.evX += dx; d.evZ += dz;
        d.gezX += dx; d.gezZ += dz;
    }
    for (const e of w.enkazlar) { e.x += dx; e.z += dz; }
    for (const k of w.krediler) { k.x += dx; k.z += dz; }
    for (const p of w.dusenler) { p.x += dx; p.z += dz; }
    for (const m of w.mayinlar) { m.x += dx; m.z += dz; }
    for (const a of w.alanlar) {
        a.x += dx; a.z += dz;
        if (a.sekil === 2) { a.x2 += dx; a.z2 += dz; }
    }
    for (const u of w.ucanlar) { u.ox += dx; u.oz += dz; }
    for (const m of w.mermiler) { m.x += dx; m.z += dz; }
    for (const { cekim } of w.damarlar) if (cekim) { cekim.x += dx; cekim.z += dz; }
    biyomKaydir(w.biyom, dx, dz);
}

/** Yalın hareket: sistemsiz `adim` denetimlerinde. Oyundaki uçuş `supercruise.ucusAdimi`'dır. */
export function gemiHareket(g: Gemi, dt: number, bak: { x: number; z: number } | null = null): void {
    if (g.olu) return;
    if (g.hedef) {
        const dx = g.hedef.x - g.x, dz = g.hedef.z - g.z;
        const d = hipot(dx, dz);
        // Varınca tam hedefe otur: sunucu (büyük tick adımı) ile istemci (küçük kare adımı) VARIS içinde
        // farklı noktalarda durup sonra birbirine doğru kaymasın.
        if (d <= D.VARIS) { g.x = g.hedef.x; g.z = g.hedef.z; g.hedef = null; }
        else {
            if (!bak) g.yon = dondurAci(g.yon, Math.atan2(dx, dz), D.GEMI_DONUS * dt);
            const bagCarpan = g.bagliT && g.bagliT > 0 ? 0.55 : 1;
            const adim = Math.min(d, g.yapi.hiz * g.hizCarpani * bagCarpan * dt);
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
    private refCx = 0;
    private refCz = 0;
    private anahtar = (cx: number, cz: number) => ((cx - this.refCx) + 1024) * 2048 + ((cz - this.refCz) + 1024);
    kur(liste: Dusman[], merkezX = 0, merkezZ = 0): void {
        this.refCx = Math.floor(merkezX / HUCRE);
        this.refCz = Math.floor(merkezZ / HUCRE);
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
    if (!i) { i = new Izgara(); izgaralar.set(w, i); i.kur(w.dusmanlar, w.merkezX, w.merkezZ); }
    return i;
};
const tampon: Dusman[] = [];

const canliGemiler = (w: Dunya) => Object.values(w.gemiler).filter(g => !g.olu);

/** Radar (§4): ekibin herhangi bir gemisinin RADAR yakınında mı. Boss hep görünür. */
export function radarda(w: Dunya, x: number, z: number): boolean {
    for (const g of Object.values(w.gemiler)) if (!g.olu && hipot(g.x - x, g.z - z) <= D.RADAR) return true;
    return false;
}
export const gorunur = (w: Dunya, d: Dusman) => {
    if (d.tur === 'boss' || d.tur === 'bekci' || d.tur === 'kristal') return true;   // damarın dizilişi uzaktan okunur
    if (d.tur === 'kapan' && d.gizli) {
        if (d.can < d.maxCan) return true;
        for (const g of Object.values(w.gemiler)) if (!g.olu && hipot(g.x - d.x, g.z - d.z) <= 180) return true;
        return false;
    }
    return radarda(w, d.x, d.z);
};

// ---------------------------------------------------------------- kurulum

export interface SistemAyari {
    tohum: number;
    seviye: number;
    tur: YerTur;
    /** Ekip büyüklüğü; verilmezse 1. */
    oyuncu?: number;
    /** Yaratık zarı; verilmezse tohumdan (galakside gök tohumdan, yaratıklar her açılışta yeniden zarlanır). */
    zar?: number;
    /** Ganimet zenginliği 0-1 (galakside yoldan uzaklık, G3): Kredi ×(1+z), parçalar 5z seviye yukarıdan zarlanır. */
    zengin?: number;
    /** Hikâye yeri (H3): boss'un adı; parçası kesin düşer. */
    boss?: string;
    /** Yıldız korona arenası mı. */
    yildiz?: boolean;
    /** Acil iniş boş uzay cebi mi (seyrek yağmacı, enkazsız). */
    acil?: boolean;
    goc?: boolean;
    /** Tek sistem haritasında balon merkezi ve yarıçapı (varsayılan 0, 0, D.ALAN). */
    merkezX?: number;
    merkezZ?: number;
    yariCap?: number;
    /** Aktif çevre biyomu (varsayılan 'yok'). */
    biyom?: BiyomTur;
    /** true: karşılaşma balonu (başlangıçta 0 ortam düşmanı / Landmark Boss doğmaz). */
    bos?: boolean;
    /** false: bölge muhafızı bu yarım saatte yenildi, doğmaz. */
    muhafiz?: boolean;
    /** Sistemin yıldız sınıfı: uzman düşmanı ve ganimet eğilimini belirler. */
    sinif?: StarType;
}

export function sistemKur(a: SistemAyari): Dunya {
    const zar = zarci((a.zar ?? a.tohum) ^ 0x5bd1e995);
    const cx = a.merkezX ?? 0;
    const cz = a.merkezZ ?? 0;
    const yariCap = a.yariCap ?? D.ALAN;
    const girisX = cx === 0 && cz === 0 ? D.GIRIS.x : cx;
    const girisZ = cx === 0 && cz === 0 ? D.GIRIS.z : cz + Math.round(yariCap * 0.52);
    const biyomTur: BiyomTur = a.tur === 'istasyon' ? 'yok' : (a.biyom ?? (a.yildiz ? 'korona' : 'yok'));
    const w: Dunya = {
        t: 0, tohum: a.tohum, seviye: a.seviye, tur: a.tur, oyuncu: Math.max(1, a.oyuncu ?? 1),
        merkezX: cx, merkezZ: cz, yariCap,
        zengin: Math.max(0, Math.min(1, a.zengin ?? 0)),
        faz: a.tur === 'istasyon' ? 'istasyon' : 'savas',
        fazT: 0, bar: 0, gereken: D.BAR_TAM, bossUyari: -1, bossAd: a.boss ?? null,
        gemiler: {}, dusmanlar: [], enkazlar: [], krediler: [], dusenler: [], mayinlar: [],
        alanlar: [], ucanlar: [], mermiler: [], damarlar: [], soklar: [],
        istasyon: a.tur === 'istasyon' ? { x: cx, z: cx === 0 && cz === 0 ? D.GIRIS.z - 520 : cz } : null,
        olaylar: [], kazanc: { kredi: 0, maden: {}, parcalar: [], kesilen: {}, tecrube: {}, oz: {}, bossYenildi: null },
        sinif: a.sinif ?? null, yildiz: !!a.yildiz, acil: !!a.acil, goc: !!a.goc,
        biyom: biyomKur(biyomTur, cx, cz, yariCap, zar, a.seviye),
        sonrakiId: 1, yeniden: [], toplamKesilen: 0,
        zar,
    };
    if (a.tur === 'savas' && !a.bos) {
        if (a.acil) {
            for (let i = 0; i < 2; i++) {
                const yer = grupYeri(w, false);
                if (yer) grupKur(w, yer.x, yer.z, 2, { tekrar: true });
            }
        } else {
            // Faz 3: şablon 3-enkaz kaldırıldı; bölgesel ekoloji + uyuyan Landmark Boss.
            nufus(w, a.muhafiz ?? true);
        }
    }
    return w;
}

export function gemiOlustur(id: string, ad: string, yapi: Yapi, x: number, z: number, yon = Math.PI): Gemi {
    return {
        id, ad, x, z, yon, hedef: null,
        can: yapi.maxCan, kalkan: yapi.maxKalkan, kalkanBekle: 0,
        yapi, kilit: null, saldiri: false, cd: {}, dron: {}, alinan: 0,
        olu: false, olumsuz: false, hizCarpani: 1, anlikHiz: yapi.hiz, vx: 0, vz: 0, sarj: 0, isi: 0,
        hiz: 0, scGaz: 0, seyir: 0, surus: null, kavga: 0, scYon: yon, cekim: 0, imza: 20, darbeT: 0, ftlGordu: false, hedefPoi: null, icBolge: null,
        gizli: false, jetSure: 0, superSarj: 0,
        gemiId: yapi.gemiId ?? 1, halkaTur: 'kervan', ozOran: 1,
        vCd: 0, vAktif: false, vSure: 0, vPencere: 0, vDurus: 0, kalkanEmilen: 0, sahteIz: null, halkaMontajT: 0, kaliciDronT: 0,
    };
}

export function gemiEkle(w: Dunya, id: string, ad: string, yapi: Yapi): Gemi {
    const i = Object.keys(w.gemiler).length;
    const gx = (w.merkezX === 0 && w.merkezZ === 0 ? D.GIRIS.x : w.merkezX) + ((i % 4) - 1.5) * 60;
    const gz = w.merkezX === 0 && w.merkezZ === 0 ? D.GIRIS.z : w.merkezZ + 520;
    const g = gemiOlustur(id, ad, yapi, gx, gz, Math.PI);
    w.gemiler[id] = g;
    return g;
}

/** Izgara değişti: can ve kalkan ORANLA korunur (parça değiştirmek bedava can vermesin). */
export function gemiYapisi(g: Gemi, y: Yapi): void {
    const co = g.yapi.maxCan > 0 ? g.can / g.yapi.maxCan : 1;
    const ko = g.yapi.maxKalkan > 0 ? g.kalkan / g.yapi.maxKalkan : 1;
    g.yapi = y;
    g.gemiId = y.gemiId ?? g.gemiId;
    if (!g.olu) {
        g.can = Math.max(1, y.maxCan * co);
        g.kalkan = y.maxKalkan * ko;
    }
}

// ---------------------------------------------------------------- düşman doğurma

const DEGER: Record<DusmanTur, typeof D.GEZGIN> = {
    suru: D.GEZGIN, avci: D.AVCI, elit: D.ELIT, boss: D.BOSS,
    kalkanli: D.KALKANLI, topcu: D.TOPCU, yuva: D.YUVA,
    mayinci: D.MAYINCI, baglayici: D.BAGLAYICI, bekci: D.BEKCI,
    kapan: D.KAPAN, tasiyici: D.TASIYICI, yansitici: D.YANSITICI, kristal: D.KRISTAL, pilot: D.GEZGIN,
};

interface DogusAyari {
    enkaz?: string | null;
    saldirgan?: boolean;
    ofke?: string | null;
    inatci?: boolean;
    grup?: number;
    tekrar?: boolean;
    uyuyor?: boolean;
}

function dusmanYap(w: Dunya, tur: DusmanTur, x: number, z: number, o: DogusAyari = {}): Dusman {
    const L = w.seviye;
    const s = DEGER[tur];
    const oyuncu = Math.max(w.oyuncu, Object.keys(w.gemiler).length, 1);
    const can = s.can * seviyeCan(L) * (1 + D.OYUNCU_CAN * (oyuncu - 1));
    const p = alanaKis(x, z, 60, w.merkezX, w.merkezZ, w.yariCap);
    const varsSaldirgan = tur === 'avci' || tur === 'topcu' || tur === 'mayinci' || tur === 'baglayici' || tur === 'kapan';
    const d: Dusman = {
        id: w.sonrakiId++, tur, x: p.x, z: p.z, yon: w.zar() * PI2,
        can, maxCan: can,
        hiz: s.hiz * (0.92 + w.zar() * 0.16),
        hasar: s.hasar * seviyeHasar(L),
        yaricap: s.yaricap,
        cd: 0.5 + w.zar() * s.bekleme,
        yavas: 0, yavasOran: 0,
        enkaz: o.enkaz ?? null,
        saldiriT: tur === 'yuva' ? 4.5 : tur === 'mayinci' ? 2.4 : tur === 'baglayici' ? 0.45 : tur === 'bekci' ? 3.2 : tur === 'kapan' ? 1.5 : tur === 'tasiyici' ? 0.45 : 2,
        sira: 0, olu: false,
        saldirgan: o.saldirgan ?? varsSaldirgan,
        ofke: o.ofke ?? null, inatci: o.inatci ?? (tur === 'boss' || tur === 'bekci'),
        evX: p.x, evZ: p.z, gezX: p.x, gezZ: p.z, uzak: 0, donus: false,
        grup: o.grup ?? 0, tekrar: o.tekrar ?? false,
        uyuyor: o.uyuyor ?? false,
        bagHedef: null,
        gizli: tur === 'kapan',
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
        const tur: DusmanTur = w.seviye >= 2 && w.zar() < D.AVCI_PAY ? 'avci' : 'suru';
        l.push(dusmanYap(w, tur, x + Math.sin(a) * r, z + Math.cos(a) * r, { ...o, grup }));
    }
    return l;
}

/** Grup için boş bir yer: girişten, diğer gruplardan ve (istenirse) bütün gemilerden uzak. */
function grupYeri(w: Dunya, gemilerdenUzak: boolean): { x: number; z: number } | null {
    const merkezler = w.dusmanlar.filter(d => !d.olu && d.tur !== 'boss').map(d => ({ x: d.evX, z: d.evZ }));
    const gx = w.merkezX === 0 && w.merkezZ === 0 ? D.GIRIS.x : w.merkezX;
    const gz = w.merkezX === 0 && w.merkezZ === 0 ? D.GIRIS.z : w.merkezZ;
    for (let deneme = 0; deneme < 60; deneme++) {
        const a = w.zar() * PI2, r = Math.sqrt(w.zar()) * Math.max(400, w.yariCap - 300);
        const x = w.merkezX + Math.sin(a) * r, z = w.merkezZ + Math.cos(a) * r;
        if (w.merkezX === 0 && w.merkezZ === 0 && hipot(x - gx, z - gz) < D.GIRIS_BOS) continue;
        // Son denemelerde gruplar arası mesafeden vazgeç: harita dolu olsa da yer bulunsun.
        if (deneme < 40 && merkezler.some(m => hipot(m.x - x, m.z - z) < D.GRUP_ARA)) continue;
        if (w.enkazlar.some(e => hipot(e.x - x, e.z - z) < 500)) continue;
        if (gemilerdenUzak && Object.values(w.gemiler).some(g => hipot(g.x - x, g.z - z) < D.YENIDEN_UZAK)) continue;
        return { x, z };
    }
    return null;
}

/** Biyoma özgü düşman ekolojisi (BotW / Elden Ring bölgesel kurallar). */
function biyomArketipiSec(w: Dunya): DusmanTur {
    const havuz: Record<BiyomTur, DusmanTur[]> = {
        yok: ['kalkanli', 'mayinci', 'topcu', 'tasiyici', 'yansitici'],
        kayalik: ['kalkanli', 'mayinci', 'topcu', 'kapan'],
        iyon: ['baglayici', 'avci', 'kapan', 'tasiyici'],
        korona: ['topcu', 'yansitici', 'yuva'],
        notron: ['baglayici', 'yansitici', 'tasiyici'],
        gaz: ['mayinci', 'kapan', 'yuva'],
        harabe: ['kalkanli', 'yansitici', 'tasiyici', 'kapan'],
    };
    const uzman = w.sinif ? KIMLIK[w.sinif].dusman : [], acik = (l: readonly DusmanTur[]) => l.filter(t => dusmanAcik(t, w.seviye));
    let liste = [...acik(havuz[w.biyom.tur] ?? havuz.yok), ...acik(uzman), ...acik(uzman)];
    if (!liste.length) liste = acik(havuz.yok);
    return liste[Math.floor(w.zar() * liste.length) % liste.length];
}

/** Normal bir grup: Gezgin/Avcı + biyoma özgü uzman arketip; ölünce başka yerde yenisi doğar. */
function normalGrup(w: Dunya, gemilerdenUzak: boolean): void {
    const yer = grupYeri(w, gemilerdenUzak);
    if (!yer) return;
    const { boy } = kalabalik(w.seviye);
    const n = Math.round(boy[0] + w.zar() * (boy[1] - boy[0]));
    const grup = grupNo++;
    const uyeler = grupKur(w, yer.x, yer.z, Math.max(1, n), { grup, tekrar: true });
    if (w.dusmanlar.length < D.DUSMAN_TAVAN && w.zar() < 0.65) {
        const uz = biyomArketipiSec(w);
        const a = w.zar() * PI2;
        uyeler.push(dusmanYap(w, uz, yer.x + Math.sin(a) * 95, yer.z + Math.cos(a) * 95, { grup, tekrar: true }));
    }
    liderYap(w, uyeler, w.goc ? 1 : 0);
}

/** H2: yıldızdan yakıt toplayan gemiyi yaratıklar sezer: radarın kıyısında bir grup doğar ve ona gelir. */
export function sezenGrup(w: Dunya, g: Gemi): void {
    let x = g.x, z = g.z;
    for (let i = 0; i < 8; i++) {
        const a = w.zar() * PI2;
        x = g.x + Math.sin(a) * D.SEZME_UZAK; z = g.z + Math.cos(a) * D.SEZME_UZAK;
        if (hipot(x - w.merkezX, z - w.merkezZ) < w.yariCap - 150) break;
    }
    const { boy } = kalabalik(w.seviye);
    grupKur(w, x, z, Math.max(1, Math.round(boy[0] + w.zar() * (boy[1] - boy[0]))), { saldirgan: true, ofke: g.id });
    w.olaylar.push(['s', 'Yaratıklar yakıtı sezdi!']);
}

/** Elit (pasif) ve yanında 2 Gezgin. */
function elitGrubu(w: Dunya, x: number, z: number, o: DogusAyari = {}): Dusman {
    const grup = grupNo++;
    const e = dusmanYap(w, 'elit', x, z, { ...o, grup });
    for (let i = 0; i < 2; i++) {
        const a = w.zar() * PI2;
        dusmanYap(w, 'suru', x + Math.sin(a) * 110, z + Math.cos(a) * 110, { ...o, grup, saldirgan: false });
    }
    liderYap(w, [e]);
    return e;
}

/** Sistem açılınca düşmanlar haritaya dağılır (§4 + Faz 3 bölgesel ekoloji + uyuyan Landmark Boss). */
function nufus(w: Dunya, muhafiz: boolean): void {
    const { grup } = kalabalik(w.seviye);
    const gruplar = (grup + (w.oyuncu - 1)) * (w.goc ? 2 : 1);
    for (let i = 0; i < gruplar; i++) normalGrup(w, false);
    const elit = w.seviye >= 4 ? 2 : w.seviye >= 2 ? 1 : 0;
    for (let i = 0; i < elit; i++) {
        const yer = grupYeri(w, false);
        if (yer) elitGrubu(w, yer.x, yer.z);
    }
    // Kadim Harabe veya seviye >= 2 bölgelerde 1 uyuyan Kadim Bekçi anıt düşmanı (girişten >= 900 br uzakta)
    const girisUzakYer = (r: number) => {
        let px = w.merkezX, pz = w.merkezZ;
        for (let deneme = 0; deneme < 12; deneme++) {
            const aci = w.zar() * PI2;
            px = w.merkezX + Math.sin(aci) * r;
            pz = w.merkezZ + Math.cos(aci) * r;
            if (!(w.merkezX === 0 && w.merkezZ === 0) || hipot(px - D.GIRIS.x, pz - D.GIRIS.z) >= 900) break;
        }
        return { x: px, z: pz };
    };
    if (w.biyom.tur === 'harabe' || w.seviye >= 2) {
        const bp = girisUzakYer(Math.min(w.yariCap * 0.45, 1350));
        dusmanYap(w, 'bekci', bp.x, bp.z, {
            saldirgan: false, inatci: true, uyuyor: true,
        });
    }
    if (!muhafiz) return;
    // Uyuyan Landmark Boss: merkezden ~1.800 br uzakta bekler, yaklaşınca (<620 br) veya hasar alınca uyanır.
    const lp = girisUzakYer(Math.min(w.yariCap * 0.56, 1800));
    const b = dusmanYap(w, 'boss', lp.x, lp.z, {
        saldirgan: false, inatci: true, uyuyor: true,
    }), ek = muhafizEkleri(w);
    if (ek.length) ekTak(b, ek);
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

/** GOD: yakına verilen ekleri taşıyan bir Avcı. */
export function ekliDogur(w: Dunya, g: Gemi, ek: EkId[]): void {
    nadirYap(dusmanYap(w, 'avci', g.x + 380, g.z, { saldirgan: true, ofke: g.id }), ek.length > 1 ? 2 : 1, ek.slice(0, 2));
}

/** Noktanın çevresindeki sağ düşmanlar (izgara adım başında kurulur). */
export const yakinDusmanlar = (w: Dunya, x: number, z: number, r: number): Dusman[] => izgara(w).yakin(x, z, r, []).filter(d => !d.olu);

function bossDogur(w: Dunya): void {
    const gs = canliGemiler(w);
    const m = gs.length ? gs[0] : null;
    const a = w.zar() * PI2;
    const p = m ? { x: m.x + Math.sin(a) * 650, z: m.z + Math.cos(a) * 650 } : { x: w.merkezX, z: w.merkezZ };
    const b = dusmanYap(w, 'boss', p.x, p.z, { saldirgan: true, inatci: true, ofke: m?.id ?? null });
    b.can = b.maxCan *= w.bossKat ?? 1;
    w.faz = 'boss';
    w.fazT = 0;
    w.olaylar.push(['s', `${w.bossAd ?? 'Boss'} geldi!`]);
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
            const yakin = w.krediler.find(k => !k.m && Math.abs(k.x - px) < 90 && Math.abs(k.z - pz) < 90);
            if (yakin) { yakin.deger += deger; continue; }
        }
        const k: KrediParca = { id: w.sonrakiId++, x: px, z: pz, deger };
        w.krediler.push(k);
        w.olaylar.push(['k', k.id, k.x, k.z, k.deger]);
    }
}

/** Yere maden. Kredi gibi mıknatısla gelir, balondaki herkes aynı kadar alır. */
export function madenBirak(w: Dunya, x: number, z: number, m: MadenTur, adet: number): void {
    const a = w.zar() * PI2, k: KrediParca = { id: w.sonrakiId++, x: Math.round(x + Math.sin(a) * 40), z: Math.round(z + Math.cos(a) * 40), deger: adet, m };
    w.krediler.push(k);
    w.olaylar.push(['k', k.id, k.x, k.z, k.deger, MADEN_TURLERI.indexOf(m) + 1]);
}

/** Ganimet herkese ayrı düşer (§6): her oyuncu için kendi parçası. `essiz` verilirse imza Eşsiz parça düşer (bayrak 1). */
function parcaBirak(
    w: Dunya, x: number, z: number, kayma: number, evrensel = false, tur: TurId | null = null, essiz?: string,
): void {
    let i = 0;
    const sv = w.seviye + Math.round(5 * w.zengin);   // yoldan uzakta 5 seviye yukarıdan: bir renk iyi
    const ez = essiz && ESSIZLER[essiz] ? ESSIZLER[essiz] : null;
    const bayrak: 0 | 1 | 2 = ez ? 1 : 0;
    for (const g of Object.values(w.gemiler)) {
        if (g.bot) continue;
        const a = (i++ / 4) * PI2 + w.zar();
        const parca: ParcaZari = ez
            ? { tur: ez.tur, n: 4, essiz: ez.id }
            : tur ? { tur, n: renkZarla(w.zar, sv, kayma) }
                : parcaZarla(w.zar, sv, kayma, evrensel, w.sinif ? KIMLIK[w.sinif].egilim : undefined);
        const p: DusenParca = {
            id: w.sonrakiId++, x: Math.round(x + Math.sin(a) * 40), z: Math.round(z + Math.cos(a) * 40), parca, sahip: g.id, bayrak,
        };
        w.dusenler.push(p);
        w.olaylar.push(['p', p.id, p.x, p.z, parca.tur, parca.n, g.id, bayrak, parca.essiz]);
    }
}

const barEkle = (w: Dunya, puan: number) => { if (w.faz === 'savas') w.bar = Math.min(1, w.bar + puan / w.gereken); };
/** Kutu düşer mi? */
const sans = (w: Dunya, p: number) => w.zar() < p;

// ---------------------------------------------------------------- öfke (§4)

/** Düşman bu gemiye kızar; çevresindeki sakin düşmanlar da gelir. */
function kizdir(w: Dunya, d: Dusman, kim: string): void {
    // Başka bir gemiyle kavgadaysa ona devam eder (boss gemiler arasında gidip gelmesin).
    if (d.ofke && d.ofke !== kim && !d.donus) return;
    if (w.gemiler[kim]?.rakip) return;   // düşman düelloya karışmaz
    if (d.tur !== 'kristal') { d.ofke = kim; d.donus = false; d.uzak = 0; }
    for (const o of izgara(w).yakin(d.x, d.z, D.YARDIM, [])) {
        if (o === d || o.tur === 'boss' || cansiz(o) || (o.ofke && !o.donus)) continue;
        o.ofke = kim;
        o.donus = false;
        o.uzak = 0;
    }
}

/** Kendiliğinden savaşmayan: damar kristali ya da bir pilotun gölgesi. */
const cansiz = (d: Dusman): boolean => d.tur === 'kristal' || d.tur === 'pilot';

export function vazgec(d: Dusman): void {
    d.ofke = null;
    d.donus = true;
    d.uzak = 0;
}

// ---------------------------------------------------------------- hasar

export function dusmanaHasar(w: Dunya, d: Dusman, miktar: number, g: Gemi | null, s: SilahYapi | null, kritik = false): void {
    if (d.olu || miktar <= 0) return;
    if (d.gemi) {
        const h = w.gemiler[d.gemi];
        if (!g || !h || !vurabilir(w, g, h)) return;
        const n = pvpHasari(h, miktar);
        g.pvpT = h.pvpT = 10;
        gemiyeHasar(w, h.id, n, w.dusmanlar.find(q => q.gemi === g.id)?.id ?? -1, g.id);
        if (s && s.canEmici > 0 && !g.olu) g.can = Math.min(g.yapi.maxCan, g.can + n * s.canEmici);
        return;
    }
    if (g?.rakip) return;   // düellodaki yandakine dokunmaz
    // Uyuyan anıt düşman / Landmark Boss vurulunca uyanır!
    if (d.uyuyor) {
        d.uyuyor = false;
        if (d.tur === 'boss') {
            w.faz = 'boss';
            w.olaylar.push(['s', `${w.bossAd ?? 'Bölge Muhafızı'} uyandı!`]);
        }
    }
    // Kalkanlı arketip: ön ±65° yay gelen hasarın %85'ini emer; yandan veya arkadan %100 işler!
    let gercekMiktar = miktar;
    if (d.tur === 'kalkanli' && g) {
        const gelenAci = Math.atan2(g.x - d.x, g.z - d.z);
        let fark = gelenAci - d.yon;
        while (fark > Math.PI) fark -= PI2;
        while (fark < -Math.PI) fark += PI2;
        if (Math.abs(fark) <= 1.134) gercekMiktar *= 0.15;
    }
    if (d.tur === 'kapan') d.gizli = false;
    // Taşıyıcı kalkan bağı: -%70 hasar azaltma
    if ((d.kalkanBagli ?? 0) > 0) gercekMiktar *= 0.30;
    // Yansıtıcı ayna yayı (önü yansıtır ve yalnız %20 alır; arka: %125 hasar)
    if (d.tur === 'yansitici' && g && !g.olu) {
        const gelis = Math.atan2(g.x - d.x, g.z - d.z);
        let fark = gelis - d.yon;
        while (fark > Math.PI) fark -= PI2;
        while (fark < -Math.PI) fark += PI2;
        if (Math.abs(fark) <= D.AYNA_ACI) {
            gercekMiktar *= 0.20;
            gemiyeHasar(w, g.id, miktar * D.AYNA_PAY, d.id, undefined, 'ayna');
            w.olaylar.push(['a', d.id, g.id, SILAH_KODU.dusman, 3, 0]);
        } else {
            gercekMiktar *= 1.25;
        }
    }
    // Ağır düşmana arkadan vuruş
    const arkadan = !!g && D.DONUS[d.tur] !== undefined && Math.abs(aciFark(d.yon, Math.atan2(g.x - d.x, g.z - d.z))) >= D.ARKADAN_ACI;
    if (arkadan) gercekMiktar *= D.ARKADAN;
    // Roket ve Şok, hazırlanan alanı bozar
    if (s && (s.tur === 'roket' || s.tur === 'sok')) {
        w.alanlar = w.alanlar.filter(a => {
            if (a.sahip !== d.id) return true;
            w.olaylar.push(['b', Math.round(a.x), Math.round(a.z), a.sekil === 1 ? a.r2 : a.r, ALAN_KODU.iptal]);
            return false;
        });
    }
    if (d.ek || d.sersem) gercekMiktar = ekHasar(d, gercekMiktar, s);
    d.can -= gercekMiktar;
    if (s && (s.tur === 'roket' || s.tur === 'sok') && d.can > 0 && !cansiz(d)) dengeVur(w, d, Math.min(1, miktar / s.hasar));
    w.olaylar.push(['v', d.id, Math.round(gercekMiktar), Math.round(d.x), Math.round(d.z), g?.id ?? '', kritik ? 1 : arkadan ? 2 : 0]);
    if (g) { kizdir(w, d, g.id); (d.vuranlar ??= {})[g.id] = w.t; }
    if (s && s.yavaslatan > 0) {
        if (d.yavas <= 0) d.yavasOran = 0;
        d.yavas = D.YAVAS_SURE;
        d.yavasOran = Math.max(d.yavasOran, s.yavaslatan);
    }
    if (s && g && s.canEmici > 0 && !g.olu) g.can = Math.min(g.yapi.maxCan, g.can + gercekMiktar * s.canEmici);
    if (d.can <= 0) dusmanOldu(w, d, g);
    // Kritik Tetikleyici (§3): herhangi bir silah kritik vurunca bağlı silah o düşmana ateşler.
    if (kritik && g && !g.olu) {
        for (const t of g.yapi.silahlar) if (t.tKritik > 0) ates(w, g, t, 'tetik', d.olu ? null : d, t.tKritik);
    }
}

const BOSS_TECRUBE = 30;

function dusmanOldu(w: Dunya, d: Dusman, g: Gemi | null): void {
    d.olu = true;
    if (d.tur === 'kristal') {
        w.olaylar.push(['o', d.id, Math.round(d.x), Math.round(d.z), OLUM_KODU.kristal]);
        for (const x of Object.values(w.gemiler)) if (x.kilit === d.id) { x.kilit = null; x.saldiri = false; }
        kristalKirildi(w, d, g?.id ?? null);
        return;
    }
    w.toplamKesilen++;
    w.olaylar.push(['o', d.id, Math.round(d.x), Math.round(d.z), OLUM_KODU[d.tur]]);
    if (g) w.kazanc.kesilen[g.id] = (w.kazanc.kesilen[g.id] ?? 0) + 1;
    const tecrube = (d.tur === 'boss' ? BOSS_TECRUBE : DEGER[d.tur].puan) * (d.n ? 2 : 1);
    for (const [id, t] of Object.entries(d.vuranlar ?? {})) if (w.t - t <= 10) w.kazanc.tecrube[id] = (w.kazanc.tecrube[id] ?? 0) + tecrube;
    // Kesilen düşmanlardan çok küçük Öz damlaları (yavaş dolum).
    const ozMiktar = d.tur === 'boss' ? D.OZ_BOSS
        : d.tur === 'bekci' ? 1.4
        : d.tur === 'elit' ? D.OZ_ELIT
        : d.tur === 'suru' ? D.OZ_GEZGIN
        : d.tur === 'avci' ? D.OZ_AVCI
        : 0.35;
    for (const x of Object.values(w.gemiler)) if (!x.olu) w.kazanc.oz[x.id] = (w.kazanc.oz[x.id] ?? 0) + ozMiktar;
    // Hedef ölünce saldırı biter; başkasına kendiliğinden kilitlenilmez (§3).
    for (const x of Object.values(w.gemiler)) if (x.kilit === d.id) { x.kilit = null; x.saldiri = false; }
    const sk = seviyeKredi(w.seviye) * (d.n ? d.n * 2 : 1);
    if (d.ek) ekOlum(w, d);
    if (w.sinif && (d.n || d.tur === 'boss')) madenBirak(w, d.x, d.z, KIMLIK[w.sinif].maden, d.tur === 'boss' ? 8 : d.n === 2 ? 4 : 1);
    if (d.tur === 'suru' || d.tur === 'avci') {
        const s = DEGER[d.tur];
        barEkle(w, s.puan);
        krediBirak(w, d.x, d.z, s.kredi * sk);
        if (sans(w, D.KUCUK_PARCA)) parcaBirak(w, d.x, d.z, 0);
    } else if (d.tur === 'kalkanli' || d.tur === 'topcu' || d.tur === 'yuva' || d.tur === 'mayinci' || d.tur === 'baglayici'
        || d.tur === 'kapan' || d.tur === 'tasiyici' || d.tur === 'yansitici') {
        const s = DEGER[d.tur];
        barEkle(w, s.puan);
        krediBirak(w, d.x, d.z, s.kredi * sk, 3);
        if (sans(w, 0.01)) parcaBirak(w, d.x, d.z, 0);
    } else if (d.tur === 'elit' || d.tur === 'bekci') {
        const s = DEGER[d.tur];
        barEkle(w, s.puan);
        krediBirak(w, d.x, d.z, s.kredi * sk, d.tur === 'bekci' ? 10 : 6);
        if (sans(w, d.tur === 'bekci' ? 0.04 : D.ELIT_PARCA)) parcaBirak(w, d.x, d.z, 0);
    } else {
        krediBirak(w, d.x, d.z, D.BOSS.kredi * sk, 24);
        w.kazanc.bossYenildi = w.bossAd ?? 'Bölge Muhafızı';
        // Ne düşerse o (v6: kart seçimi yok); adlı bosslar %9 imza Eşsiz, hikâye boss'u garantili, bölge muhafızı BOSS_PARCA!
        const adli = adliBossBul(w.bossAd);
        const hikayeBoss = !!w.bossAd && !adli;
        if (adli && w.zar() < 0.09) {
            const ez = adli.essizler[w.zar() < 0.5 ? 0 : 1];
            parcaBirak(w, d.x, d.z, 1, false, null, ez);
            w.olaylar.push(['s', `✦ ${adli.ad} Eşsiz parça düşürdü: ${ESSIZLER[ez].ad}!`]);
        } else if (sans(w, hikayeBoss ? 1 : D.BOSS_PARCA)) {
            parcaBirak(w, d.x, d.z, 1);
        }
        if (w.zar() < (adli ? 0.30 : 0.15)) {
            madenBirak(w, d.x, d.z, 'oniks', ASIRI_ONIKS);
        }
        // Boss öldü: kırmızı alanlar söner; hikâye boss'uysa alan temizlenir, Landmark Boss'sa bölgesel ekoloji sürer.
        w.alanlar.length = 0;
        if (w.bossAd) {
            for (const x of w.dusmanlar) if (!x.olu && !cansiz(x)) { x.olu = true; w.olaylar.push(['o', x.id, Math.round(x.x), Math.round(x.z), OLUM_KODU[x.tur]]); }
            w.yeniden.length = 0;
            w.faz = 'sandik';
            w.fazT = 0;
        } else {
            w.faz = 'savas';
        }
        w.olaylar.push(['s', `${w.bossAd ?? 'Bölge Muhafızı'} etkisizleştirildi!`]);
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
    if (sans(w, D.ENKAZ_PARCA)) parcaBirak(w, e.x, e.z, 0);
    // Her yaratık istasyonu çubuğun eşit payı: 3 istasyon → %33'er.
    barEkle(w, w.gereken / Math.max(1, w.enkazlar.length));
    w.olaylar.push(['s', `Yaratık istasyonu temizlendi! Boss çubuğu +%${Math.round(100 / Math.max(1, w.enkazlar.length))}`]);
}

/** Oyuncuya hasar. `kaynak`: düşman id (-1: kırmızı alan / biyom / patlama); `pilot`: vuran başka bir pilotsa id'si. */
/** ates: mermi · alan: kırmızı alan · ayna: Yansıtıcı'dan dönen · isi: yıldız · jet: karadelik jeti · taret · patlama: Kruvazör */
export type YaraNeden = 'ates' | 'alan' | 'ayna' | 'isi' | 'jet' | 'taret' | 'patlama';
/** Kavgada en çok hasarı veren: [düşman türü ya da '', hasar, neden]. */
export function enCokYara(g: Gemi): [DusmanTur | '', number, YaraNeden] | undefined {
    const e = Object.entries(g.yara ?? {}).sort((a, b) => b[1] - a[1])[0];
    if (!e) return undefined;
    const [tur, neden] = e[0].split('|');
    return [tur as DusmanTur | '', Math.round(e[1]), neden as YaraNeden];
}

export function gemiyeHasar(w: Dunya, hedef: string, miktar: number, kaynak: number, pilot?: string, neden: YaraNeden = 'ates', kim?: DusmanTur): void {
    const g = w.gemiler[hedef];
    if (!g || g.olu || g.olumsuz || (g.rakip && pilot !== g.rakip)) return;
    if (g.vPencere > 0 && miktar > D.SAVUSTURMA_ESIK) {
        g.vPencere = 0;
        g.vCd /= 2;
        g.kalkan = Math.min(g.yapi.maxKalkan, g.kalkan + g.yapi.maxKalkan * D.SAVUSTURMA_KALKAN);
        w.olaylar.push(['b', Math.round(g.x), Math.round(g.z), 90, ALAN_KODU.savusturma]);
        return;
    }

    // Gemi 4 Burç Siper Çapası (Bastion): 220 br içindeki kendin ve dost gemilerin hasarının %60'ını kubbe emer!
    let kalanMiktar = miktar;
    for (const burc of Object.values(w.gemiler)) {
        if (burc.olu || burc.gemiId !== 4 || !burc.vAktif) continue;
        if (hipot(burc.x - g.x, burc.z - g.z) <= 220) {
            const emilenKubbe = kalanMiktar * 0.60;
            kalanMiktar -= emilenKubbe;
            burc.kalkanEmilen += emilenKubbe;
            if (burc.kalkanEmilen >= 2000) {
                burc.kalkanEmilen -= 2000;
                w.olaylar.push(['b', Math.round(burc.x), Math.round(burc.z), 260, ALAN_KODU.sok]);
                const vurulan = [...izgara(w).yakin(burc.x, burc.z, 260, tampon)];
                for (const d of vurulan) {
                    dusmanaHasar(w, d, 520 * seviyeHasar(w.seviye), burc, null, false);
                    if (!d.olu && d.tur !== 'boss') {
                        const dx = d.x - burc.x, dz = d.z - burc.z, dd = hipot(dx, dz) || 1;
                        d.x += (dx / dd) * 180;
                        d.z += (dz / dd) * 180;
                    }
                }
            }
            break;
        }
    }

    if (g.kalkanBekle <= 0 || !g.yara) g.yara = {};
    const yk = `${pilot ? 'pilot' : kim ?? w.dusmanlar.find(d => d.id === kaynak)?.tur ?? ''}|${neden}`;
    g.yara[yk] = (g.yara[yk] ?? 0) + kalanMiktar;
    g.kalkanBekle = D.KALKAN_BEKLEME;
    if (g.kalkan > 0) {
        const emilen = Math.min(g.kalkan, kalanMiktar * D.KALKAN_EMILIM);
        g.kalkan -= emilen;
        g.can -= kalanMiktar - emilen;
    } else g.can -= kalanMiktar;
    w.olaylar.push(['v', g.id, Math.round(kalanMiktar), Math.round(g.x), Math.round(g.z), kaynak, 0]);
    if (pilot && !g.rakip) { g.sonVuran = pilot; g.sonVuranT = 10; }
    if (g.can <= 0 && g.rakip) { g.can = 1; g.yenildi = true; return; }
    if (g.can <= 0) { gemiOldu(w, g); return; }
    // Hasar Tetikleyici (§3): toplam Can + Kalkan'ın %10'u kadar hasar alındıkça, vurana.
    if (g.yapi.silahlar.some(s => s.tHasar > 0)) {
        g.alinan += kalanMiktar;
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
    g.isi = 0;
    g.hiz = 0;
    g.scGaz = 0;
    g.seyir = 0;
    g.surus = null;
    w.olaylar.push(['o', -1, Math.round(g.x), Math.round(g.z), OLUM_KODU.gemi]);
    // Yedek gemi yok: evren pilotu son yanaştığı handa doğurur.
    w.olaylar.push(['s', `${g.ad} düştü`]);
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
function hedefler(w: Dunya, g: Gemi, ana: Dusman, ek: number): Dusman[] {
    const liste = [ana];
    if (ek <= 0) return liste;
    const yakin = izgara(w).yakin(ana.x, ana.z, D.COKLU_YARICAP, tampon)
        .filter(d => d !== ana && !bosa(w, g, d))
        .sort((a, b) => hipot(a.x - ana.x, a.z - ana.z) - hipot(b.x - ana.x, b.z - ana.z));
    for (let i = 0; i < ek && i < yakin.length; i++) liste.push(yakin[i]);
    // Yeterli düşman yoksa fazlası ana hedefe gider: Çoğaltıcı hiç boşa gitmez.
    while (liste.length < ek + 1) liste.push(ana);
    return liste;
}

const kritikMi = (w: Dunya, s: SilahYapi, g?: Gemi | null) => {
    const isiBonus = g && g.isi >= 45 ? 0.35 : 0;
    return w.zar() < Math.min(0.95, s.kritik + isiBonus);
};

function plazmaKayayaVur(w: Dunya, kaya: { x: number; z: number; r: number; can: number; olu: boolean }, hasar: number, g: Gemi | null): void {
    if (kaya.olu) return;
    kaya.can -= hasar;
    if (kaya.can > 0) return;
    kaya.olu = true;
    w.olaylar.push(['b', Math.round(kaya.x), Math.round(kaya.z), 340, ALAN_KODU.roket]);
    const patHasar = 950 * seviyeHasar(w.seviye);
    for (const d of [...izgara(w).yakin(kaya.x, kaya.z, 340, tampon)]) {
        dusmanaHasar(w, d, patHasar, g, null, true);
    }
    const oz = 0.15 + w.zar() * 0.20;
    for (const x of Object.values(w.gemiler)) if (!x.olu) w.kazanc.oz[x.id] = (w.kazanc.oz[x.id] ?? 0) + oz;
    w.olaylar.push(['s', 'Plazma asteroiti zincirleme patladı!']);
}

function firlat(w: Dunya, g: Gemi, s: SilahYapi, d: Dusman, tur: 'lazer' | 'roket' | 'dron', ox: number, oz: number, ek = 0, pay = 1): void {
    // Kayalık biyom siperi: düz kaya ateşi keser, plazma kayası hasar alır ve patlar!
    const engel = isikKesildiMi(w.biyom, ox, oz, d.x, d.z);
    if (engel) {
        if (engel.plazma) plazmaKayayaVur(w, engel, s.hasar * pay, g);
        return;
    }
    const hiz = tur === 'roket' ? D.ROKET_HIZI : tur === 'dron' ? D.DRON_HIZI : D.LAZER_HIZI;
    const kritik = kritikMi(w, s, g);
    w.ucanlar.push({
        kaynak: g.id, hedef: d.id, kalan: hipot(d.x - ox, d.z - oz) / hiz,
        hasar: s.hasar * pay * (kritik ? KRITIK_CARPAN : 1), silah: s, tur, zincir: s.zincir, vurulan: [d.id], ox, oz, kritik,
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
            kurulma: D.MAYIN_KURULMA, omur: D.MAYIN_OMUR, silah: s, kritik: kritikMi(w, s), pay: i ? s.cokluPay : 1,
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
        if (d === haric || bosa(w, g, d)) continue;
        dusmanaHasar(w, d, miktar, g, s, ilk);
        ilk = false;
    }
    return vurulan;
}

function yildirimCak(w: Dunya, g: Gemi, s: SilahYapi, ana: Dusman): void {
    for (const [i, ilk] of hedefler(w, g, ana, s.coklu).entries()) {
        if (ilk.olu) continue;
        const kritik = kritikMi(w, s);
        const noktalar = [Math.round(g.x), Math.round(g.z)];
        const vurulan = new Set<number>();
        let simdiki: Dusman | null = ilk, hasar = s.hasar * (i ? s.cokluPay : 1) * (kritik ? KRITIK_CARPAN : 1);
        for (let h = 0; simdiki && h <= 2 + s.zincir; h++) {
            vurulan.add(simdiki.id);
            noktalar.push(Math.round(simdiki.x), Math.round(simdiki.z));
            const sx = simdiki.x, sz = simdiki.z;
            dusmanaHasar(w, simdiki, hasar, g, s, kritik && h === 0);
            if (s.alan > 0) alanHasari(w, g, s, sx, sz, s.alan, hasar * D.PATLAMA_ORAN, ALAN_KODU.patlama, simdiki);
            hasar *= s.sekmeArtis ? (1 + s.sekmeArtis) : D.ZINCIR_ZAYIFLAMA;
            simdiki = izgara(w).enYakin(sx, sz, D.ZINCIR_YARICAP, d => vurulan.has(d.id) || bosa(w, g, d));
        }
        w.olaylar.push(['y', noktalar]);
    }
}

function sokPatlat(w: Dunya, g: Gemi, s: SilahYapi, pay = 1): void {
    const kritik = kritikMi(w, s);
    const vurulan = alanHasari(w, g, s, g.x, g.z, s.alan, s.hasar * pay * (kritik ? KRITIK_CARPAN : 1), ALAN_KODU.sok, undefined, kritik);
    for (const d of vurulan) {
        if (d.olu || d.tur === 'boss' || cansiz(d)) continue;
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

/** Açık dron sayısı (çizim): Gemi 5 Kervansaray kalıcı otonom dronları her zaman taşır. */
export const dronSayisi = (g: Gemi) =>
    g.gemiId === 5
        ? Math.max(2, g.yapi.kaliciDron)
        : g.yapi.silahlar.reduce((n, s) => n + (g.dron[s.pid] ? 2 + s.coklu : 0), 0);

function dronlarAtes(w: Dunya, g: Gemi, s: SilahYapi): void {
    const n = 2 + s.coklu;
    const secilen: Dusman[] = [];
    for (let i = 0; i < n; i++) {
        const p = dronKonumu(g, w.t, i, n);
        const d = kendiHedefi(w, g, p.x, p.z, s.menzil) ?? secilen[0] ?? null;
        if (!d) break;
        secilen.push(d);
        firlat(w, g, s, d, 'dron', p.x, p.z, i, i < 2 ? 1 : s.cokluPay);
    }
}

type AtisKaynagi = 'bosluk' | 'tus' | 'tetik' | 'oto';

/**
 * Bir silahı ateşle (§3). `hedef` verilirse ona (Boşluk: seçili hedef;
 * tetik: vuran ya da kritik yiyen). `oran`: tetikle çıkan atışın hasar oranı.
 * Silah hazır değilse ya da hedef yoksa ateşlemez, bekleme de başlamaz.
 */
function ates(w: Dunya, g: Gemi, s: SilahYapi, kaynak: AtisKaynagi, hedef: Dusman | null = null, oran = 1): boolean {
    if (g.olu || g.sarj > 0 || g.halkaMontajT > 0 || g.hiz > D.FTL_ESIK || g.scGaz > 0.05 || (g.cd[s.pid] ?? 0) > 0) return false;
    const menzilCarpan = g.gemiId === 4 && g.vAktif ? 1.4 : 1;
    const sx = oran === 1 ? s : { ...s, hasar: s.hasar * oran };
    const kendi = kaynak === 'oto' || kaynak === 'tetik';
    const bul = (r: number) => {
        const rr = r * menzilCarpan;
        if (hedef && !hedef.olu) return menzilde(g, hedef, rr) ? hedef : null;
        if (kaynak === 'bosluk') return null;
        return kendi ? kendiHedefi(w, g, g.x, g.z, rr) : tusHedefi(w, g, rr);
    };
    switch (s.tur) {
        case 'lazer': {
            // DarkOrbit gibi hep tek hedef: Çoğaltıcı aynı hedefe ek ışın (ek güç) verir.
            const d = bul(s.menzil);
            if (!d) return false;
            for (let i = 0; i <= s.coklu; i++) firlat(w, g, sx, d, 'lazer', g.x, g.z, i, i ? s.cokluPay : 1);
            break;
        }
        case 'roket': {
            const d = bul(s.menzil);
            if (!d) return false;
            for (const [i, x] of hedefler(w, g, d, s.coklu).entries()) firlat(w, g, sx, x, 'roket', g.x, g.z, 0, i ? s.cokluPay : 1);
            break;
        }
        case 'yildirim': {
            const d = bul(s.menzil);
            if (!d) return false;
            yildirimCak(w, g, sx, d);
            break;
        }
        case 'mayin':
            if (w.faz === 'istasyon') return false;
            // Kendiliğinden atış yalnızca bize saldıran biri yakındaysa (boşa mayın halısı olmasın).
            if (kendi && !bul(500)) return false;
            mayinBirak(w, g, sx);
            break;
        case 'sok':
            if (kendi && !bul(s.alan)) return false;
            sokPatlat(w, g, sx);
            for (let i = 1; i <= s.coklu; i++) w.soklar.push({ sahip: g.id, silah: sx, kalan: i * D.SOK_ARA, pay: s.cokluPay });
            break;
        case 'dron':
            if (kendi && !bul(s.menzil + 150)) return false;
            g.dron[s.pid] = { kalan: D.DRON_SURE, ates: 0, oran };
            break;
    }
    g.cd[s.pid] = s.sarj;
    // Lanetli destek bedelleri: Kanlı Güç kalkan yer, Çöküş Kırığı silah ısısı biriktirir.
    if (s.kanliBedel > 0 && !g.olumsuz) {
        g.kalkan = Math.max(0, g.kalkan - g.yapi.maxKalkan * s.kanliBedel);
        g.kalkanBekle = Math.max(g.kalkanBekle, 2.0);
    }
    if (s.isiEk > 0) g.isi = Math.min(100, g.isi + s.isiEk);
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
    // Gemi 5 Kervansaray kalıcı otonom dron filosu (0 Saldırı · 1 Onarım · 2 Toplama)
    if (g.gemiId === 5 && g.hiz <= D.FTL_ESIK && g.scGaz <= 0.05 && g.halkaMontajT <= 0) {
        g.kaliciDronT -= dt;
        if (g.kaliciDronT <= 0) {
            g.kaliciDronT = D.DRON_ATES;
            const n = Math.max(2, g.yapi.kaliciDron);
            if (g.vDurus === 0) {
                const dronSilah = g.yapi.silahlar.find(s => s.tur === 'dron') ?? {
                    pid: '_kd', tur: 'dron' as const, n: 0 as const, hasar: 160, sarj: 20, menzil: 360, alan: 0,
                    coklu: 0, cokluPay: 1, zincir: 0, delici: 0, canEmici: 0, yavaslatan: 0, kritik: 0.05,
                    tHasar: 0, tKritik: 0, tOto: 0, kanliBedel: 0, isiEk: 0, destekler: [],
                };
                for (let i = 0; i < n; i++) {
                    const p = dronKonumu(g, w.t, i, n);
                    const d = kendiHedefi(w, g, p.x, p.z, dronSilah.menzil);
                    if (d) firlat(w, g, dronSilah, d, 'dron', p.x, p.z, i, i < 2 ? 1 : dronSilah.cokluPay);
                }
            } else if (g.vDurus === 1) {
                // Onarım duruşu: kendi ve yakındaki dostların kalkan + canını yeniler
                const iyiles = 32 * n;
                for (const dost of Object.values(w.gemiler)) {
                    if (dost.olu || hipot(dost.x - g.x, dost.z - g.z) > 420) continue;
                    dost.kalkan = Math.min(dost.yapi.maxKalkan, dost.kalkan + iyiles);
                    dost.can = Math.min(dost.yapi.maxCan, dost.can + iyiles * 0.45);
                }
            }
        }
    }
    // Açık geçici dronlar (Gemi 1-4)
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
/** Düşmanın ateşi (§4): nişan alır, yelpaze açar; mermi artık kimseyi izlemez. */
function atesEt(w: Dunya, d: Dusman, h: Hedef, hasar: number): void {
    hasar *= coskunHasar(d);
    const t0 = D.ATIS[d.tur === 'suru' || d.tur === 'avci' || d.tur === 'elit' || d.tur === 'bekci' || d.tur === 'boss' ? d.tur : 'diger'];
    const a = d.ek?.includes('catalli') ? { ...t0, yelpaze: t0.yelpaze + 2, aci: t0.aci || Math.PI / 16 } : t0;
    // Sahte iz hareket etmez: yalnız gerçek gemi önlenir
    const g = w.gemiler[h.id], gercek = g && g.x === h.x && g.z === h.z;
    const vx = gercek ? g.vx : 0, vz = gercek ? g.vz : 0, dx = h.x - d.x, dz = h.z - d.z;
    let t = hipot(dx, dz) / a.hiz;
    for (let i = 0; i < 4; i++) t = hipot(dx + vx * t * a.onde, dz + vz * t * a.onde) / a.hiz;
    const yon = Math.atan2(dx + vx * t * a.onde, dz + vz * t * a.onde);
    const agir = d.tur === 'boss' || d.tur === 'bekci', omur = DEGER[d.tur].menzil * D.ATIS_MENZIL / a.hiz;
    for (let i = 0; i < a.yelpaze; i++) {
        const y = yon + (i - (a.yelpaze - 1) / 2) * a.aci, m: DusmanMermisi = {
            id: w.sonrakiId++, sahip: d.id, x: d.x, z: d.z, vx: Math.sin(y) * a.hiz, vz: Math.cos(y) * a.hiz, omur,
            hasar: hasar * D.ATIS_HASAR * (i === (a.yelpaze - 1) / 2 ? 1 : (D.ATIS_YELPAZE - 1) / (a.yelpaze - 1)), r: d.tur === 'boss' ? 10 : D.ATIS_YARICAP,
        };
        w.mermiler.push(m);
        w.olaylar.push(['z', m.id, Math.round(m.x), Math.round(m.z), Math.round(m.vx), Math.round(m.vz), Math.round(omur * 100) / 100, agir ? 2 : d.tur === 'elit' ? 1 : 0]);
    }
}

function mermiler(w: Dunya, dt: number): void {
    w.mermiler = w.mermiler.filter(m => {
        const sure = Math.min(dt, m.omur), dx = m.vx * sure, dz = m.vz * sure, l2 = dx * dx + dz * dz || 1;
        let en: Gemi | null = null, enT = Infinity;
        for (const g of canliGemiler(w)) {
            const t = Math.max(0, Math.min(1, ((g.x - m.x) * dx + (g.z - m.z) * dz) / l2));
            if (t < enT && hipot(m.x + dx * t - g.x, m.z + dz * t - g.z) <= m.r + D.GEMI_YARICAP) { en = g; enT = t; }
        }
        const sonT = en ? enT : 1;
        const kaya = isikKesildiMi(w.biyom, m.x, m.z, m.x + dx * sonT, m.z + dz * sonT);
        m.x += dx * sonT; m.z += dz * sonT;
        if (!kaya && !en && (m.omur -= dt) > 0) return true;
        if (kaya || en) w.olaylar.push(['Z', m.id, kaya ? 0 : 1]);
        const d = w.dusmanlar.find(q => q.id === m.sahip);
        if (en && !kaya) {
            if (d?.ek && en.vPencere <= 0) ekVurus(d, en);
            gemiyeHasar(w, en.id, m.hasar, m.sahip);
        }
        if (d?.ek) ekMermiBitti(w, d, m);
        return false;
    });
}

function ucanlar(w: Dunya, dt: number): void {
    const yeni: Ucan[] = [];
    for (const u of w.ucanlar) {
        u.kalan -= dt;
        if (u.kalan > 0) { yeni.push(u); continue; }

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
                .filter(e => e !== d && !e.olu && !bosa(w, g, e))
                .map(e => ({ e, ileri: (e.x - dx) * nx + (e.z - dz) * nz, yan: Math.abs((e.x - dx) * nz - (e.z - dz) * nx) }))
                .filter(o => o.ileri > 0 && o.ileri <= D.DELICI_BOY && o.yan <= D.DELICI_EN + o.e.yaricap)
                .sort((a, b) => a.ileri - b.ileri)
                .slice(0, s.delici);
            for (const o of arka) dusmanaHasar(w, o.e, u.hasar, g, s);
            if (arka.length) w.olaylar.push(['a', d.id, arka[arka.length - 1].e.id, SILAH_KODU[u.tur], s.n, 0]);
        }
        // Sektirici: en yakın, daha önce vurulmamış düşmana seker.
        if (u.zincir > 0) {
            const sonraki = izgara(w).enYakin(dx, dz, D.ZINCIR_YARICAP, e => u.vurulan.includes(e.id) || bosa(w, g, e));
            if (sonraki) {
                const hiz = u.tur === 'roket' ? D.ROKET_HIZI : D.LAZER_HIZI;
                yeni.push({
                    kaynak: u.kaynak, hedef: sonraki.id, kalan: hipot(sonraki.x - dx, sonraki.z - dz) / hiz,
                    hasar: u.hasar * (s.sekmeArtis ? 1 + s.sekmeArtis : D.ZINCIR_ZAYIFLAMA), silah: s, tur: u.tur, zincir: u.zincir - 1,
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
        if (m.kurulma <= 0 && izgara(w).enYakin(m.x, m.z, D.MAYIN_TETIK, d => bosa(w, w.gemiler[m.sahip] ?? null, d))) {
            const hasar = m.silah.hasar * m.pay * (m.kritik ? KRITIK_CARPAN : 1);
            const sahip = w.gemiler[m.sahip] ?? null;
            alanHasari(w, sahip, m.silah, m.x, m.z, m.silah.alan, hasar, ALAN_KODU.mayin, undefined, m.kritik);
            if (m.silah.mayinCan && sahip && !sahip.olu) {
                sahip.can = Math.min(sahip.yapi.maxCan, sahip.can + Math.round(sahip.yapi.maxCan * m.silah.mayinCan));
            }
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
    const g = w.gemiler[id];
    if (!g || g.olu || g.rakip) return null;
    if (g.sahteIz && g.sahteIz.kalan > 0) return { id, x: g.sahteIz.x, z: g.sahteIz.z, r: D.GEMI_YARICAP };
    return { id, x: g.x, z: g.z, r: D.GEMI_YARICAP };
}

/** Vazgeçmeyen düşman hedefini kaybedince en yakın gemiye döner. */
function yeniHedef(w: Dunya, d: Dusman): string | null {
    let en: string | null = null, enD = Infinity;
    for (const g of canliGemiler(w)) {
        const dd = g.rakip ? Infinity : hipot(g.x - d.x, g.z - d.z);
        if (dd < enD) { enD = dd; en = g.id; }
    }
    return en;
}

function dusmanlar(w: Dunya, dt: number): void {
    const iz = izgara(w);
    const gs = canliGemiler(w);
    for (const d of w.dusmanlar) {
        if (d.olu || d.tur === 'kristal') continue;
        if (d.gemi) {
            const g = w.gemiler[d.gemi];
            if (!g || g.olu) d.olu = true;
            else Object.assign(d, { x: g.x, z: g.z, yon: g.yon, can: g.can, maxCan: g.yapi.maxCan });
            continue;
        }
        d.cd -= dt;
        if (d.yavas > 0) { d.yavas -= dt; if (d.yavas <= 0) d.yavasOran = 0; }
        if ((d.ek || d.sersem || d.coskun || d.dengeT !== undefined) && ekZaman(w, d, dt)) continue;
        const hiz = d.hiz * (1 - d.yavasOran) * coskunHiz(d);
        let vx = 0, vz = 0;

        // Uyuyan anıt düşman / Landmark Boss: yaklaşana kadar sabit bekler
        if (d.uyuyor) {
            const uyandirmaR = d.tur === 'boss' ? 620 : 550;
            for (const g of gs) {
                if (!g.rakip && hipot(g.x - d.x, g.z - d.z) <= uyandirmaR) {
                    d.uyuyor = false;
                    kizdir(w, d, g.id);
                    if (d.tur === 'boss') {
                        w.faz = 'boss';
                        w.olaylar.push(['s', `${w.bossAd ?? 'Bölge Muhafızı'} uyandı!`]);
                    }
                    break;
                }
            }
            if (d.uyuyor) continue;
        }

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
            // Saldırgan: yaklaşan gemiyi fark eder; İyon bulutunda fark etme menzili -%65!
            if (!h && !d.donus && d.saldirgan) {
                for (const g of gs) {
                    const menzil = g.gizli ? D.FARK * 0.35 : D.FARK;
                    if (g.rakip || hipot(g.x - d.x, g.z - d.z) > menzil) continue;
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
                const hg = d.ek && w.gemiler[h.id];
                if (!d.donus && !(hg && ekAdim(w, d, hg, dd, dt))) {
                    // Arketip taktik hareketi ve saldırıları
                    const s = DEGER[d.tur];
                    const mesafe = s.mesafe + h.r;
                    const yan = (d.id % 2 ? 1 : -1);
                    if (d.tur === 'mayinci') {
                        // Mayıncı: yandan kavis çizerek döner ve arkasına 2.2 sn'lik kırmızı mayın bırakır
                        if (dd > mesafe + 70) { vx = dx / dd * hiz; vz = dz / dd * hiz; }
                        else { vx = -dz / dd * hiz * 0.88 * yan; vz = dx / dd * hiz * 0.88 * yan; }
                        d.saldiriT -= dt;
                        if (d.saldiriT <= 0 && dd <= 460) {
                            d.saldiriT = 3.2;
                            w.alanlar.push({
                                id: w.sonrakiId++, sekil: 0,
                                x: d.x - Math.sin(d.yon) * 32, z: d.z - Math.cos(d.yon) * 32,
                                r: 72, r2: 0, x2: 0, z2: 0, kalan: 2.2, toplam: 2.2, hasar: d.hasar * 1.35, sahip: d.id,
                            });
                        }
                    } else if (d.tur === 'topcu') {
                        // Topçu: 380–520 br mesafede durur, 1.4 sn'lik topçu dairesi atar; 190 br içinde zayıflar
                        if (dd > 500) { vx = dx / dd * hiz; vz = dz / dd * hiz; }
                        else if (dd < 360) { vx = -dx / dd * hiz * 0.75; vz = -dz / dd * hiz * 0.75; }
                        else { vx = -dz / dd * hiz * 0.3 * yan; vz = dx / dd * hiz * 0.3 * yan; }
                        if (d.cd <= 0 && dd <= 560) {
                            if (dd >= 190) {
                                d.cd = s.bekleme;
                                w.alanlar.push({
                                    id: w.sonrakiId++, sekil: 0, x: h.x, z: h.z,
                                    r: 95, r2: 0, x2: 0, z2: 0, kalan: 1.4, toplam: 1.4, hasar: d.hasar * 1.45, sahip: d.id,
                                });
                            } else {
                                d.cd = 2.6;
                                if (!isikKesildiMi(w.biyom, d.x, d.z, h.x, h.z)) atesEt(w, d, h, d.hasar * 0.4);
                            }
                        }
                    } else {
                        if (dd > mesafe + 50) { vx = dx / dd * hiz; vz = dz / dd * hiz; }
                        else if (dd < mesafe - 80) { vx = -dx / dd * hiz * 0.7; vz = -dz / dd * hiz * 0.7; }
                        else { vx = -dz / dd * hiz * 0.5 * yan; vz = dx / dd * hiz * 0.5 * yan; }
                    }

                    // Olağan ateş (Topçu ve Taşıyıcı bunu kullanmaz)
                    if (d.tur !== 'topcu' && d.tur !== 'tasiyici' && dd <= s.menzil + h.r && d.cd <= 0) {
                        d.cd = s.bekleme;
                        if (!isikKesildiMi(w.biyom, d.x, d.z, h.x, h.z)) atesEt(w, d, h, d.hasar);
                    }

                    // Yuva taşıyıcısı: her 8 sn'de 2 Sürü doğurur (yakında en fazla 6 Sürü)
                    if (d.tur === 'yuva') {
                        d.saldiriT -= dt;
                        if (d.saldiriT <= 0) {
                            d.saldiriT = 8.0;
                            let yakinSuru = 0;
                            for (const o of w.dusmanlar) if (!o.olu && o.tur === 'suru' && hipot(o.x - d.x, o.z - d.z) <= 440) yakinSuru++;
                            for (let k = 0; k < 2 && yakinSuru < 6 && w.dusmanlar.length < D.DUSMAN_TAVAN; k++) {
                                const a = w.zar() * PI2;
                                dusmanYap(w, 'suru', d.x + Math.sin(a) * 65, d.z + Math.cos(a) * 65, { saldirgan: true, ofke: h.id });
                                yakinSuru++;
                            }
                        }
                    }

                    // Bağlayıcı: 360 br içinde açık görüşle gemiyi %45 yavaşlatır ve 42 br/sn çeker
                    if (d.tur === 'baglayici') {
                        const hedefGemi = w.gemiler[h.id];
                        if (hedefGemi && !hedefGemi.olu && dd <= 360 && !isikKesildiMi(w.biyom, d.x, d.z, hedefGemi.x, hedefGemi.z)) {
                            d.bagHedef = h.id;
                            hedefGemi.bagliT = Math.max(hedefGemi.bagliT ?? 0, 0.35);
                            if (dd > 90 && hedefGemi.hiz <= D.FTL_ESIK) {
                                hedefGemi.x -= (dx / dd) * 42 * dt;
                                hedefGemi.z -= (dz / dd) * 42 * dt;
                            }
                            d.saldiriT -= dt;
                            if (d.saldiriT <= 0) {
                                d.saldiriT = 0.45;
                                w.olaylar.push(['y', [Math.round(d.x), Math.round(d.z), Math.round(hedefGemi.x), Math.round(hedefGemi.z)]]);
                            }
                        } else {
                            d.bagHedef = null;
                        }
                    }

                    // Kadim Bekçi: 2 vuruşlu okunaklı alan saldırısı
                    if (d.tur === 'bekci') {
                        d.saldiriT -= dt;
                        if (d.saldiriT <= 0) {
                            d.saldiriT = 4.2;
                            const hasar = d.hasar * 2.2;
                            if ((d.sira++ % 2) === 0) {
                                w.alanlar.push({ id: w.sonrakiId++, sekil: 1, x: d.x, z: d.z, r: 140, r2: 360, x2: 0, z2: 0, kalan: 1.5, toplam: 1.5, hasar, sahip: d.id });
                            } else {
                                w.alanlar.push({ id: w.sonrakiId++, sekil: 0, x: h.x, z: h.z, r: 110, r2: 0, x2: 0, z2: 0, kalan: 1.4, toplam: 1.4, hasar, sahip: d.id });
                            }
                        }
                    }

                    if (d.tur === 'boss') bossSaldirisi(w, d, dt);
                    // Kapan: pusu açılınca 3 gizli mayın + kırmızı lazer ızgarası kurar
                    if (d.tur === 'kapan') {
                        d.gizli = false;
                        d.saldiriT -= dt;
                        if (d.saldiriT <= 0 && dd <= 420) {
                            d.saldiriT = 6.5;
                            const pts: number[] = [];
                            for (let k = 0; k < 3; k++) {
                                const a = d.yon + (k * PI2) / 3;
                                const mx = d.x + Math.sin(a) * 105;
                                const mz = d.z + Math.cos(a) * 105;
                                w.alanlar.push({
                                    id: w.sonrakiId++, sekil: 0, x: mx, z: mz,
                                    r: 62, r2: 0, x2: 0, z2: 0, kalan: 2.6, toplam: 2.6, hasar: d.hasar * 1.4, sahip: d.id,
                                });
                                pts.push(Math.round(mx), Math.round(mz));
                            }
                            pts.push(pts[0], pts[1]);
                            w.olaylar.push(['y', pts]);
                        }
                    }
                    // Taşıyıcı: 380 br içindeki en fazla 3 müttefike -%70 kalkan bağı kurar; oyuncu bağın üstünden uçarsa (<34 br) 5 sn kesilir!
                    if (d.tur === 'tasiyici') {
                        if ((d.bagKesikT ?? 0) <= 0) {
                            const dostlar = iz.yakin(d.x, d.z, 380, tampon)
                                .filter(a => a !== d && !a.olu && a.tur !== 'tasiyici' && !cansiz(a))
                                .sort((a, b) => hipot(a.x - d.x, a.z - d.z) - hipot(b.x - d.x, b.z - d.z))
                                .slice(0, 3);
                            let kesildi = false;
                            const gsCanli = canliGemiler(w);
                            for (const a of dostlar) {
                                // Oyuncu bağ çizgisinin içinden geçti mi?
                                const sx = a.x - d.x, sz = a.z - d.z, l2 = sx * sx + sz * sz || 1;
                                for (const gm of gsCanli) {
                                    const t = Math.max(0.08, Math.min(0.92, ((gm.x - d.x) * sx + (gm.z - d.z) * sz) / l2));
                                    if (hipot(gm.x - (d.x + sx * t), gm.z - (d.z + sz * t)) < 34) {
                                        kesildi = true;
                                        break;
                                    }
                                }
                                if (kesildi) break;
                            }
                            if (kesildi) {
                                d.bagKesikT = 5.0;
                                w.olaylar.push(['s', 'Taşıyıcı kalkan bağı kesildi!']);
                            } else {
                                d.saldiriT -= dt;
                                const ciz = d.saldiriT <= 0;
                                if (ciz) d.saldiriT = 0.45;
                                for (const a of dostlar) {
                                    a.kalkanBagli = Math.max(a.kalkanBagli ?? 0, 0.35);
                                    if (ciz) w.olaylar.push(['y', [Math.round(d.x), Math.round(d.z), Math.round(a.x), Math.round(a.z)]]);
                                }
                            }
                        }
                    }
                    // Kalkanlı ve Yansıtıcı: ön kalkan/ayna yayını hedefine doğru yavaşça çevirir
                    if (d.tur === 'kalkanli') {
                        d.yon = dondurAci(d.yon, Math.atan2(dx, dz), 1.35 * dt);
                    } else if (d.tur === 'yansitici') {
                        d.yon = dondurAci(d.yon, Math.atan2(dx, dz), 1.0 * dt);
                    } else if (D.DONUS[d.tur] !== undefined) {
                        d.yon = dondurAci(d.yon, Math.atan2(dx, dz), D.DONUS[d.tur]! * dt);
                    }
                }
            } else if (!d.donus) {
                // Sakin: yerinin çevresinde yavaşça dolaşır.
                const dx = d.gezX - d.x, dz = d.gezZ - d.z, dd = hipot(dx, dz);
                if (dd < 15) {
                    const a = w.zar() * PI2, r = w.zar() * D.GEZ_YARICAP;
                    const p = alanaKis(d.evX + Math.sin(a) * r, d.evZ + Math.cos(a) * r, 60, w.merkezX, w.merkezZ, w.yariCap);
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
        if ((d.kalkanBagli ?? 0) > 0) d.kalkanBagli = Math.max(0, (d.kalkanBagli ?? 0) - dt);
        if ((d.bagKesikT ?? 0) > 0) d.bagKesikT = Math.max(0, (d.bagKesikT ?? 0) - dt);
        const hedefeDoner = d.tur === 'kalkanli' || d.tur === 'yansitici' || D.DONUS[d.tur] !== undefined;
        if ((vx || vz) && !(hedefeDoner && d.ofke && !d.donus)) d.yon = Math.atan2(vx, vz);
        const p = alanaKis(d.x, d.z, 0, w.merkezX, w.merkezZ, w.yariCap);
        d.x = p.x; d.z = p.z;
    }
}

function bossSaldirisi(w: Dunya, b: Dusman, dt: number): void {
    b.saldiriT -= dt;
    if (b.saldiriT > 0) return;
    b.saldiriT = D.BOSS_SALDIRI;
    const gs = canliGemiler(w);
    if (!gs.length) return;
    const hasar = b.hasar * 3.2;
    const alan = (a: Omit<KirmiziAlan, 'id' | 'kalan'>) => w.alanlar.push({ ...a, id: w.sonrakiId++, kalan: a.toplam });
    switch (b.sira++ % 4) {
        case 0:   // daire: her oyuncunun altına
            for (const g of gs) alan({ sekil: 0, x: g.x, z: g.z, r: 150, r2: 0, x2: 0, z2: 0, toplam: 1.5, hasar });
            break;
        case 1:   // halka: boss'un çevresi, içi güvenli
            alan({ sekil: 1, x: b.x, z: b.z, r: 200, r2: 560, x2: 0, z2: 0, toplam: 1.6, hasar: hasar * 1.2 });
            break;
        case 2: { // çağrı (§4): yanına küçük bir grup (seviye 1'de 2 Gezgin)
            const n = 2 + Math.floor((w.seviye - 1) / 2);
            grupKur(w, b.x, b.z, n, { saldirgan: true, inatci: true, ofke: yeniHedef(w, b) }, 200);
            w.olaylar.push(['s', `${w.bossAd ?? 'Boss'} yardım çağırdı!`]);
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
        const d = a.sahip === undefined ? undefined : w.dusmanlar.find(q => q.id === a.sahip);
        for (const g of canliGemiler(w)) if (alanIcinde(a, g.x, g.z)) { if (d?.ek) ekVurus(d, g); gemiyeHasar(w, g.id, a.hasar, -1, undefined, 'alan', a.sahip === undefined ? undefined : d?.tur); }
        if (a.herkese) for (const q of w.dusmanlar) if (!cansiz(q) && alanIcinde(a, q.x, q.z)) dusmanaHasar(w, q, a.herkese, null, null);
        if (d?.ek && d.tur === 'topcu') ekMermiBitti(w, d, a);
    }
    w.alanlar = kalan;
}

// ---------------------------------------------------------------- yönetmen

function yonet(w: Dunya, dt: number): void {
    if (w.faz !== 'savas' && w.faz !== 'boss') return;

    // Yeniden doğma: harita boşalmaz, kalabalıklaşmaz da (§4).
    for (let i = w.yeniden.length - 1; i >= 0; i--) {
        w.yeniden[i] -= dt;
        if (w.yeniden[i] > 0) continue;
        w.yeniden.splice(i, 1);
        normalGrup(w, true);
    }

    // Faz 3: Boss Çubuğu otomatik boss çağırmaz (Landmark Boss haritada uyur; yalnızca GOD/hikâye bossUyari tetikler).
    if (w.faz === 'savas' && w.bossUyari >= 0) {
        w.bossUyari -= dt;
        if (w.bossUyari <= 0) { w.bossUyari = -1; bossDogur(w); }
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
    const gs = canliGemiler(w).filter(g => !g.bot);
    if (!gs.length) return;
    const cekimR = (g: Gemi) => (g.gemiId === 5 && g.vDurus === 2 ? 520 : D.MIKNATIS);
    w.krediler = w.krediler.filter(k => {
        const g = gs.find(x => hipot(x.x - k.x, x.z - k.z) <= cekimR(x));
        if (!g) return true;
        if (k.m) w.kazanc.maden[k.m] = (w.kazanc.maden[k.m] ?? 0) + k.deger;
        else w.kazanc.kredi += k.deger;
        w.olaylar.push(['K', k.id, g.id]);
        return false;
    });
    w.dusenler = w.dusenler.filter(p => {
        const g = w.gemiler[p.sahip];
        if (!g || g.olu) return true;
        const dron = g.gemiId === 5 && g.vDurus === 2;   // Toplama duruşundaki dronlar tıklamadan getirir
        if ((!dron && g.topla !== p.id) || hipot(g.x - p.x, g.z - p.z) > (dron ? 480 : D.PARCA_TOPLAMA)) return true;
        if (g.topla === p.id) g.topla = null;
        w.kazanc.parcalar.push({ oyuncu: g.id, parca: p.parca });
        w.olaylar.push(['P', p.id]);
        return false;
    });
}

function biyomUygula(w: Dunya, dt: number): void {
    const b = w.biyom;
    if (b.tur === 'yok') return;
    biyomZamanAdimi(b, w.merkezX, w.merkezZ, w.yariCap, dt);

    // 1) Kayalık: çarpışmalı siper itmesi (gemiler & düşmanlar kayanın içine giremez)
    if (b.kayalar.length > 0) {
        for (const k of b.kayalar) {
            if (k.olu) continue;
            for (const g of canliGemiler(w)) {
                const dx = g.x - k.x, dz = g.z - k.z, d = hipot(dx, dz) || 1;
                const min = k.r + D.GEMI_YARICAP;
                if (d < min) { g.x = k.x + (dx / d) * min; g.z = k.z + (dz / d) * min; }
            }
            for (const e of w.dusmanlar) {
                if (e.olu || e.gemi) continue;
                const dx = e.x - k.x, dz = e.z - k.z, d = hipot(dx, dz) || 1;
                const min = k.r + e.yaricap;
                if (d < min) { e.x = k.x + (dx / d) * min; e.z = k.z + (dz / d) * min; }
            }
        }
    }

    // 2) İyon Fırtınası ve Gaz Fırtınası: bulut içi gizlilik; İyon kalkan dolumunu durdurur, Gaz kalkanı %50 sınırlar
    if (b.tur === 'iyon' || b.tur === 'gaz') {
        for (const g of canliGemiler(w)) {
            const ic = b.tur === 'iyon' ? iyonIcindeMi(b, g.x, g.z) : gazIcindeMi(b, g.x, g.z);
            g.gizli = ic;
            if (!ic) continue;
            if (b.tur === 'iyon') {
                g.kalkanBekle = Math.max(g.kalkanBekle, 0.5);
            } else {
                const tavan = g.yapi.maxKalkan * 0.5;
                if (g.kalkan > tavan) g.kalkan = tavan;
            }
            for (const e of w.dusmanlar) {
                if (e.olu || e.tur === 'boss' || e.ofke !== g.id) continue;
                if (hipot(e.x - g.x, e.z - g.z) > 260) vazgec(e);
            }
        }
    } else {
        for (const g of canliGemiler(w)) g.gizli = false;
    }

    // 2b) Kadim Harabe: tarafsız otomatik savunma taretleri (420 m içindeki en yakın gemiye VEYA düşmana ateş eder!)
    if (b.tur === 'harabe' && b.taretler.length > 0) {
        const taretHasar = 220 * seviyeHasar(w.seviye);
        const gs = canliGemiler(w);
        for (const tr of b.taretler) {
            tr.cd -= dt;
            if (tr.cd > 0) continue;
            let enGemi: Gemi | null = null, enGD = tr.r;
            for (const g of gs) {
                if (g.hiz > D.FTL_ESIK) continue;
                const d = hipot(g.x - tr.x, g.z - tr.z);
                if (d <= enGD && !isikKesildiMi(b, tr.x, tr.z, g.x, g.z)) { enGD = d; enGemi = g; }
            }
            let enDusman: Dusman | null = null, enDD = tr.r;
            for (const e of w.dusmanlar) {
                if (e.olu || e.uyuyor || cansiz(e)) continue;
                const d = hipot(e.x - tr.x, e.z - tr.z);
                if (d <= enDD && !isikKesildiMi(b, tr.x, tr.z, e.x, e.z)) { enDD = d; enDusman = e; }
            }
            if (!enGemi && !enDusman) continue;
            tr.cd = 2.4;
            if (enDusman && (!enGemi || enDD < enGD)) {
                dusmanaHasar(w, enDusman, taretHasar, null, null, false);
                w.olaylar.push(['a', -100 - tr.id, enDusman.id, SILAH_KODU.dusman, 0, 0]);
            } else if (enGemi) {
                gemiyeHasar(w, enGemi.id, taretHasar, -1, undefined, 'taret');
                w.olaylar.push(['a', -100 - tr.id, enGemi.id, SILAH_KODU.dusman, 0, 0]);
            }
        }
    }

    // 3) Korona / Volkanik: Güneş Patlaması Dalgası — gölge konisine saklan yoksa ısı birikir
    if (b.tur === 'korona' && b.parlamaFaz === 'aktif') {
        const siperler: { x: number; z: number; r: number }[] = [
            ...b.kayalar.filter(k => !k.olu).map(k => ({ x: k.x, z: k.z, r: k.r })),
            ...w.enkazlar.map(e => ({ x: e.x, z: e.z, r: 120 })),
        ];
        for (const g of canliGemiler(w)) {
            if (golgedeMi(siperler, g.x, g.z, b.parlamaAci)) continue;
            g.isi = Math.min(100, g.isi + 26 * dt);
            if (g.isi >= 95 && !g.olumsuz) gemiyeHasar(w, g.id, D.KORONA_ISI_HASAR * dt, -1, undefined, 'isi');
        }
    }

    // 4) Nötron / Kara Delik: radyal + girdap çekimi + dönen Nötron Jet Konisi (2.5 sn kenar = 2× sıçrama!)
    if (b.tur === 'notron') {
        const cx = w.merkezX, cz = w.merkezZ;
        const cekimUygula = (p: { x: number; z: number }, guc: number) => {
            const dx = cx - p.x, dz = cz - p.z, d = hipot(dx, dz);
            if (d < 80 || d > w.yariCap) return;
            const nx = dx / d, nz = dz / d;
            const k = (1 - d / w.yariCap) * guc * dt;
            p.x += (nx * 0.72 - nz * 0.45) * k;
            p.z += (nz * 0.72 + nx * 0.45) * k;
        };
        for (const g of canliGemiler(w)) {
            if (g.hiz <= D.FTL_ESIK) cekimUygula(g, 92);
            const { dist, fark } = jetAciFarki(b.jetAci, cx, cz, g.x, g.z);
            if (dist > 220 && dist < w.yariCap * 0.85) {
                if (fark < 0.08) {
                    // Çekirdek jeti: tehlikeli hasar
                    gemiyeHasar(w, g.id, 140 * seviyeHasar(w.seviye) * dt, -1, undefined, 'jet');
                } else if (fark < 0.24 && dist > 420 && g.superSarj === 0) {
                    // Dış jet kenarı: 2.5 sn sağ çık → Halka aşırı yüklenir (2× Hyperspace menzili!)
                    g.jetSure += dt;
                    if (g.jetSure >= 2.5) {
                        g.jetSure = 0;
                        g.superSarj = 1;
                        w.olaylar.push(['s', `${g.ad}: Halka Nötron Jetiyle aşırı yüklendi (1× 2× Hyperspace menzili)!`]);
                    }
                } else {
                    g.jetSure = Math.max(0, g.jetSure - dt * 0.6);
                }
            }
        }
        for (const e of w.dusmanlar) {
            if (e.olu || cansiz(e)) continue;
            cekimUygula(e, 110);
            const { dist, fark } = jetAciFarki(b.jetAci, cx, cz, e.x, e.z);
            if (dist < 180 || (fark < 0.09 && dist < w.yariCap * 0.8)) {
                dusmanaHasar(w, e, 240 * seviyeHasar(w.seviye) * dt, null, null, false);
            }
        }
    }
}

/** Objektif motoru için balon içine düşman doğur. */
export function objDusmanDogur(w: Dunya, tur: DusmanTur, x: number, z: number, ofke: string | null = null): Dusman {
    return dusmanYap(w, tur, x, z, { saldirgan: true, ofke, inatci: tur === 'boss' || tur === 'elit' });
}

/** Objektif ödülü bırak (Kredi + Parça + Öz). */
export function objGanimetBirak(
    w: Dunya, x: number, z: number, kredi: number, parcaAdet: number,
    _evrensel = false, _plaka = false, oz = 0,
): void {
    if (kredi > 0) krediBirak(w, x, z, kredi, Math.min(16, Math.max(3, Math.round(kredi / 120))));
    for (let i = 0; i < parcaAdet; i++) parcaBirak(w, x, z, 1);
    if (oz > 0) {
        for (const g of canliGemiler(w)) w.kazanc.oz[g.id] = (w.kazanc.oz[g.id] ?? 0) + oz;
    }
}

// ---------------------------------------------------------------- adım

export function adim(w: Dunya, dt: number, hariciHareket = false): void {
    w.t += dt;
    w.fazT += dt;
    izgara(w).kur(w.dusmanlar, w.merkezX, w.merkezZ);

    for (const g of Object.values(w.gemiler)) {
        if (g.olu) continue;
        if (g.pvpPay !== undefined) g.pvpPay = Math.min(pvpTavan(g), g.pvpPay + pvpTavan(g) / 1.5 * dt);
        if (g.sonVuranT && (g.sonVuranT -= dt) <= 0) g.sonVuran = undefined;
        if (g.pvpT) g.pvpT = Math.max(0, g.pvpT - dt);
        if (g.bagliT && g.bagliT > 0) g.bagliT = Math.max(0, g.bagliT - dt);
        if (!hariciHareket) {
            const bak = g.saldiri ? kilitli(w, g) : null;
            gemiHareket(g, dt, bak);
        }
        if (g.kalkanBekle > 0) g.kalkanBekle -= dt;
        else {
            if (g.kalkan < g.yapi.maxKalkan) g.kalkan = Math.min(g.yapi.maxKalkan, g.kalkan + g.yapi.maxKalkan * D.KALKAN_DOLUM * dt);
            if (g.can < g.yapi.maxCan) g.can = Math.min(g.yapi.maxCan, g.can + g.yapi.yenileme * dt);
        }
        if (!hariciHareket) {
            if (w.yildiz && g.z < w.merkezZ - 600) {
                g.isi = Math.min(100, g.isi + D.KORONA_ISI_HIZ * dt);
                if (g.isi >= 100 && !g.olumsuz) gemiyeHasar(w, g.id, D.KORONA_ISI_HASAR * dt, -1, undefined, 'isi');
            } else if (g.isi > 0) {
                g.isi = Math.max(0, g.isi - D.KORONA_ISI_SOGUMA * dt);
            }
        }
        silahlar(w, g, dt);
    }
    biyomUygula(w, dt);
    // Şok Dalgası'nın Çoğaltıcı tekrarları (patlarken tetiklenen yeni şoklar yeni listeye girer)
    const soklar = w.soklar;
    w.soklar = [];
    for (const s of soklar) {
        s.kalan -= dt;
        if (s.kalan > 0) { w.soklar.push(s); continue; }
        const g = w.gemiler[s.sahip];
        if (g && !g.olu) sokPatlat(w, g, s.silah, s.pay);
    }

    ucanlar(w, dt);
    mermiler(w, dt);
    mayinlar(w, dt);
    dusmanlar(w, dt);
    damarAdim(w, dt);
    alanlar(w, dt);
    yonet(w, dt);
    enkazlar(w);
    ganimetler(w);

    if (w.faz === 'sandik' && w.fazT >= D.SANDIK_SURESI) { w.faz = 'bitti'; w.fazT = 0; }

    if (w.dusmanlar.some(d => d.olu)) w.dusmanlar = w.dusmanlar.filter(d => !d.olu);
}

// ---------------------------------------------------------------- niyetler (sistem içi)

export function git(w: Dunya, g: Gemi, x: number, z: number, sinirsiz = false): void {
    if (g.olu || !Number.isFinite(x) || !Number.isFinite(z)) return;
    g.hedef = sinirsiz ? { x, z } : alanaKis(x, z, 0, w.merkezX, w.merkezZ, w.yariCap);
}

/** Seç (DarkOrbit): seçmek saldırmak değildir. Başka hedef seçmek saldırıyı durdurur. */
export function kilitle(w: Dunya, g: Gemi, id: number | null): void {
    if (id === null) { g.kilit = null; g.saldiri = false; return; }
    if (g.hiz > D.FTL_ESIK) return;
    const d = w.dusmanlar.find(x => x.id === id && !x.olu);
    if (!d || d.id === g.kilit || (d.gemi && !(w.gemiler[d.gemi] && vurabilir(w, g, w.gemiler[d.gemi])))) return;
    g.kilit = d.id;
    g.saldiri = false;
}

/** Boşluk (§3): seçili hedefe saldırıyı aç ya da kapat. Kapatınca hedef seçili kalır. */
export function saldir(w: Dunya, g: Gemi, ac: boolean): void {
    if (g.olu || g.hiz > D.FTL_ESIK) { g.saldiri = false; return; }
    g.saldiri = ac && kilitli(w, g) !== null;
}

/** GOD: bütün düşmanları öldür (ganimetsiz). */
export function hepsiniOldur(w: Dunya): void {
    for (const d of w.dusmanlar) {
        if (d.olu || cansiz(d)) continue;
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
    const uyuyan = w.dusmanlar.find(d => !d.olu && d.tur === 'boss');
    if (uyuyan) {
        uyuyan.uyuyor = false;
        const m = canliGemiler(w)[0];
        if (m) kizdir(w, uyuyan, m.id);
        w.faz = 'boss';
        w.olaylar.push(['s', `${w.bossAd ?? 'Bölge Muhafızı'} uyandı!`]);
        return;
    }
    if (w.faz !== 'savas') return;
    w.bar = 1;
    w.bossUyari = Math.min(w.bossUyari >= 0 ? w.bossUyari : 3, 3);
}
