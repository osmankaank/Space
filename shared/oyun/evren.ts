// Evren (Seçenek A · Tek Kesintisiz Yıldız Sistemi):
//   - Her aktif yıldız sistemi TEK bir `SistemOdasi` olarak yaşar (`SISTEM_YARICAPI = 260_000 br`).
//   - Ayrı "Supercruise haritası" ve `F` geçişi YOKTUR. Tüm pilotlar aynı sistem koordinatında uçar.
//   - Gezegenler, aylar, kuşaklar, yıldız korona, han ve hikâye noktaları tembel yakınlık balonları
//     (`Bolge` = `Dunya`) olarak yalnızca yakınında pilot varken (`WAKE_R = 9_500`, `SLEEP_R = 12_500`)
//     20 Hz simüle edilir; boş uzay 0 CPU harcar.
//   - Yıldızlar arası Witchspace Hyperspace (`J`, `SICRAMA_YOLU = 5.8` sn) sistemin her yerinden açılır.

import type { Gx, IncelePaketi, PartiSatiri, PilotSatiri } from './ag';
import { biyomSec } from './biyom';
import { DAMAR_BITTI, damarKur, damarMaskesi } from './damar';
import { D, kalabalik, seviyeKredi } from './denge';
import {
    ALAN_KODU, adim, beceri, bossuCagir, dunyaKaydir, ekliDogur, elitDogur, gemiOlustur, gemiOldu, gemiYapisi,
    enCokYara, gemiyeHasar, git, hepsiniOldur, kilitle, dusmanTuruMu, objDusmanDogur, objGanimetBirak, saldir, sezenGrup,
    sistemKur, suruYagdir,
    type Dunya, type Gemi, type Olay,
  type DusmanTur,
} from './dunya';
import {
    BASLANGIC, GK, HANLAR, acikHan, hikayeKonumu, karis, sistemBul, sistemKodu, sistemUret, tehlikeSeviyesi, uzaklik, yakitBedeli, yerCoz, yildizKodu, zenginlik,
    type Sistem, type YerTanim,
} from './galaksi';
import { parcaZarla } from './ganimet';
import { acikBolge, duelloAdim, duelloBitir, duelloKur, golgeEsitle, type Duello } from './duello';
import { EK_SIRA, liderYap } from './ekler';
import { HALKALAR, aktifHalka, halkaOzellikleri, halkaTurVarMi, type HalkaTur } from './halka';
import { ACILIS_SON, ADIMLAR, ISIK_GEREK, acilista, adimBak, adimNo, hikayeYeri, isiklar, type Tetik } from './hikaye';
import {
    acikKareler, birlestir, cubukDegistir, dahiliYenile, donustur, halkaAktar, halkaEkle, halkaTak, hanedanSec, hepsiniBirlestir,
    kaldir, kalibreEt, kapsulAc, kopya, lazerSec, muhurle, parcaEkle, sat, sekilTasi, sok, yakitAyarla, yakitDegistir, yakitEsitle,
    verimle, yeniKayit, yerlestir, yukselt, type IstasyonKaydi, type Kayit, type MuhurSonuc,
} from './kayit';
import { GOREVLER, ATLAS_MADEN, atlasEkle, gorevAc, gorevBitir, type Gorev } from './gorev';
import { MAX_AKTIF_KONTRAT, istasyonPanosu, sistemBossAdi, type Kontrat, type KontratHedefTur } from './kontrat';
import {
    hareketliObjAdimi, olayTuru, sistemObjektifleriKur,
    type ObjektifDurum, type ObjTur,
    DUGUM_KORUMA, DUGUM_YAKIN, type ObjDugum,
} from './objektif';
import {
    CUBUK_BOYU, ESSIZLER, GEMILER, TURLER, essizVarMi, gemiTanim, parcaAdi, parcaFiyati, satisFiyati, turVarMi, yapiHesapla,
    type Nadirlik, type Parca, type TurId, type Yapi,
} from './parca';
import { ASIRI_ONIKS, MADENLER, MADEN_TURLERI, type MadenKesesi, type MadenTur } from './maden';
import { PARTI_EN_COK, partiBul, partiCikar, partiDonus, partiKat, partiKopma, partiLider, partiSaniye, type Parti } from './parti';
import {
    EG_BAYRAK, EGITIM_BEKLE, egitimAdim, egitimBitir, egitimKur,
    cekirdekNoktasi, kervanNoktasi, kusakNoktasi, yorungeNoktasi, type EgitimDurum,
} from './egitim';
import { acilisNoktasi, sahneAdim, sahneKur, yerAdim, type SahneDurum } from './sahneler';
import { SINYALLER, sistemDilimi, sistemSinyali, type SinyalTur } from './sinyal';
import { sistemKonumlari, zarci, type StarSystem, type StarType } from './sistem';
import { HANEDANLAR, hanHanedani, hanedanVarMi, type HanedanId } from './hanedan';
import type { KaptanBeyni } from './kaptan';
import { KUYU, kuyuAdim, kuyuDog, kuyuDusun, kuyuGir, kuyuOldu, kuyuPoi, kuyudanCik, sahayiKur, type KuyuDurum } from './kuyu';
import { borsaVar, ilanlariTazele, piyasaAdim, piyasaKur, type Piyasa } from './piyasa';
import { borsaIslemi, ilanAl, ilanGeri, ilanVer, ilanlarSatilir } from './pazar';
import { eslikIste, kaptanAdim, kaptanDurumuKur, kaptanOldu, kaptanlarSaniye, type KaptanDurumu } from './kaptanYonetim';
import { BOLUMLER, BOLUM_SIRA, bolumVarMi, bolumYap, type Bolum } from './bolum';
import { avPuani, hikayePuani, ihtiyac, karsilasmaPuani, tecrubeEkle, SERI_SN, seriKati } from './seviye';
import { TAKAS_KILIT, bosTeklif, takasUygula, teklifGecerli, type Takas, type TakasPaketi, type TakasYani, type Teklif } from './takas';
import { YAPI_ADI, YAPI_MADEN, sistemYapisi, yapiKaydi } from './yapi';
import { KIMLIK, dusmanAcik, sistemKarsilasmalari, sistemMadeni } from './yildiz';
import { SC, sistemPoiListesi, type ScPoi } from './supercruise';
import { UC, kuyular, ucusAdimi, ucusCarpani, varisR } from './ucus';

/** Hyperspace sıçrama hazırlığı (sn). */
export const SICRAMA_HAZIRLIK = 5;
/** Hyperspace Witchspace yolculuğu (sn): kolay değişebilir tek sabit (~5.5–6 sn). */
export const SICRAMA_YOLU = 5.8;
/** Boşalan sistem veya uyuyan balon bu kadar sn sonra bellekten silinir. */
export const YER_OMRU = 60;

export interface TuccarSatiri { tur: TurId; n: Nadirlik; fiyat: number; alindi: boolean }

export type LabIs = 'kalibre' | 'donustur' | 'yukselt' | 'verim' | 'dahili' | 'sekil' | 'asiri';

export type Niyet =
    | { t: 'git'; x: number; z: number }
    /** Tuşlarla verilen yön (birim vektöre iner); sıfır vektör bırakmaktır. */
    | { t: 'yon'; x: number; z: number }
    | { t: 'kilit'; id: number | null }
    | { t: 'saldir'; ac: boolean }
    /** Yerdeki parçayı al: yanındaysa hemen, değilse gemi varınca. Yeni bir yön vermek vazgeçirir. */
    | { t: 'topla'; id: number }
    | { t: 'beceri'; i: number }
    | { t: 'lazer'; p: string }
    | { t: 'yerlestir'; p: string; x: number; y: number; r: number }
    | { t: 'kaldir'; p: string }
    /** Yanaşıkken Tersane'de bölüm yaptırır. */
    | { t: 'bolumYap'; b: Bolum }
    /** Bekleyen ilk ikmal kapsülünden seçim (0-2). */
    | { t: 'kapsul'; i: number }
    | { t: 'cubuk'; i: number; j: number }
    | { t: 'birlestir'; p: string; p2?: string; p3?: string }
    /** Takılı olmayan bütün gri ve yeşil üçlüler. */
    | { t: 'birlestirHepsi' }
    | { t: 'sat'; p: string }
    | { t: 'geriAl'; id: string }
    /** Han Ocağı: Sök (parça → Öz), Bile (kalite +2), Döv (zar ve taşlar yeniden), Mühürle (4 sonuçlu kumar). */
    | { t: 'sok'; p: string }
    /** Haritada arkadaşlara gösterilen sistem (null: kaldır); uzayda gösterilen nokta. */
    | { t: 'isaret'; kod: string | null }
    | { t: 'dikkat'; x: number; z: number }
    /** Düşen, kurtarılmayı beklemeden hana döner. */
    | { t: 'vazgec' }
    | { t: 'takas'; is: 'iste'; id: string }
    | { t: 'takas'; is: 'teklif'; teklif: Teklif }
    | { t: 'takas'; is: 'onay'; surum: number }
    | { t: 'takas'; is: 'iptal' }
    /** Düello isteği; karşı taraf da isterse başlar. */
    | { t: 'duello'; id: string }
    /** Açık uçuş: kara delikte, yine açık uçanlarla vuruşulur. Yalnız istasyonda değişir. */
    | { t: 'acikUcus'; ac: boolean }
    /** Laboratuvar işi; `al`/`koy` yalnız şekil değiştirmede (döndürülmemiş şekil karesi). */
    | { t: 'lab'; is: LabIs; p?: string; al?: [number, number]; koy?: [number, number] }
    /** Kahya Kontrat Panosu (al / teslim). */
    | { t: 'kontratAl'; kod: string }
    | { t: 'kontratTeslim'; kod: string }
    /** Co-op ekip arkadaşının gemi yapısını salt-okunur incele. */
    | { t: 'incele'; hedefId: string }
    | { t: 'al'; i: number }
    | { t: 'god'; k: string; a?: string[] }
    /** Yıldızlar arası Hyperspace sıçrama (sistem kodu); null hazırlığı keser. */
    | { t: 'sicra'; kod: string | null; yol?: string[] }
    /** Borsa: `adet` > 0 alış, < 0 satış. Pazar: ilan al, ver, geri çek. Yalnız istasyondayken. */
    | { t: 'borsa'; m: MadenTur; adet: number }
    | { t: 'ilanAl'; id: number }
    | { t: 'ilanVer'; p: string; m: MadenTur; adet: number }
    | { t: 'ilanGeri'; i: number }
    /** Kör Kuyu'ya girer (yanaşıkken) ya da maçtan ayrılır. */
    | { t: 'kuyu'; is: 'gir' | 'cik' }
    /** Hikâye kararı (Adim.secenek). */
    | { t: 'sec'; kod: string }
    /** Yakındaki kaptanı yirmi dakikalığına tutar. */
    | { t: 'eslik'; id: string }
    /** Yanaşılmış istasyonlar arasında Krediyle yolculuk; yalnız istasyondayken. */
    | { t: 'sefer'; kod: string }
    /** Başlangıç eğitimi niyeti (istemci bildirir; 'atla' her an açılışı bitirir). */
    | { t: 'ders'; ne: 'kamera' | 'dondur' | 'gemiKapat' | 'tabAc' | 'tabZoom' | 'atla' }
    /** İtki (basılı tutulur), seyir (kendiliğinden sürer, seçili yere döner) ve uçuş hedefi. */
    | { t: 'gaz'; itki?: boolean; seyir?: boolean; hedef?: string | null }
    /** Acil kendini imha (Öz 0 kilitlenmesini önler; son handa doğuş). */
    | { t: 'imha' }
    /** Aranan cezasını handa Krediyle öde (Kefaret). */
    | { t: 'kefaret' }
    /** Gizli Kara Borsa alışverişi (lanetli destek / kaçak halka). */
    | { t: 'karaborsaAl'; objId: string; i: number }
    /** Objektif düğümü etkileşimi (rezonatör tetikle, kervan koru/bas, kruvazör jeneratörü/çekirdek). */
    | { t: 'objEtkilesim'; objId: string; dugumId?: string }
    /** Halka Arenası tur sonu seçimi (Çık & Ganimeti Al vs Sonraki Tur ×2). */
    | { t: 'arenaSec'; objId: string; devam: boolean }
    /** Faz 3: Gemi çekirdek aktif yeteneği (V tuşu). */
    | { t: 'gemiV' }
    /** Yanaşıkken Tersane'den gövde alır ya da değiştirir. */
    | { t: 'hanedanSec'; h: HanedanId }
    /** Faz 3: Halka tak / değiştir, handa takas et veya co-op arkadaşına aktar. */
    | { t: 'halkaTak'; id: string }
    | { t: 'halkaTakas'; tur: HalkaTur }
    | { t: 'halkaAktar'; hedefId: string; halkaId: string }
    | { t: 'parti'; is: 'davet' | 'red' | 'at' | 'lider'; id: string }
    | { t: 'parti'; is: 'ayril' };

export interface Pilot {
    id: string;
    ad: string;
    kayit: Kayit;
    /** Açık bölgede gemisini düşüren pilot: çekme ücretinin Kredi kısmı ona geçer. */
    vuran: string | null;
    cevrimici: boolean;
    tuccar: TuccarSatiri[] | null;
    /** Çevrimdışıyken saklanan gemi. */
    gemi: Gemi | null;
    gemiSistem: number;
    yapi: Yapi;
    degisti: boolean;
    kaydet: boolean;
    /** Bulunduğu yıldız sistemi kodu (yoldaysa varılacak sistem kodu). */
    sistem: string;
    /** Odasının anahtarı: ortak odada sistem kodu, başlangıçta `KOD@pilot`. */
    oda: string;
    /** Yakınındaki yer/bölge kodu (pilot listesi ve HUD için). */
    yer: string;
    /** Açık hanın güvenli yanaşma alanında mı. */
    hanIcinde: boolean;
    /** Hazırlanılan yıldızlar arası Hyperspace hedefi (sistem kodu). */
    sicrama: string | null;
    /** Yolculuğa kalan sn; 0: yolda değil. */
    yolda: number;
    /** Hazırlanan rotanın durakları (son durak `sicrama`): hepsi tek yolculukta geçilir. */
    yol?: string[];
    /** Bu yolculuk pusuda bitiyor / istasyon seferi (doğrudan yanaşır). */
    varis?: 'pusu' | 'sefer';
    /** Handa doğuşa kalan sn; -1: ölü değil. */
    olum: number;
    /** Bulunduğu partinin kimliği (yoksa null). */
    parti: number | null;
    /** Parti lideri mi. */
    lider: boolean;
    /** Korsanlık Aranan kalan süresi (sn; 0 = temiz). */
    aranan: number;
    /** Nötron jetiyle aşırı yüklendi mi (1× 2× Hyperspace menzili). */
    superSarj: 0 | 1;
    /** Handayken Kahya'nın sunduğu 3 canlı kontrat. */
    pano: Kontrat[] | null;
    /** Tek seferlik Co-op yapı inceleme cevabı (sunucu gönderip temizler). */
    incele: IncelePaketi | null;
    /** Haritada işaretlediği sistem. */
    isaret: string | null;
    /** Son iki dikkat işaretinin anı (sunucu saati). */
    dikkatler: [number, number];
    /** Düşmüşken kurtarılma ilerlemesi (0-1). */
    kurtar: number;
    /** Açık isteği: karşı taraf da aynısını isterse başlar. `sure`: geçerliliği (sn). */
    istek: { tur: IstekTur; id: string; sure: number } | null;
    /** Gönderilmeyi bekleyen takas paketi. */
    takasPaketi: TakasPaketi | null;
    acikUcus: boolean;
    /** Varıştan sonra vurulmadığı süre (sn). */
    koruma: number;
    /** Açık uçuşun 1,5 katından artan kesir. */
    madenPay: number;
    /** PoE 2 başlangıç eğitimi durum makinesi (açılışta aktif, bitince undefined). */
    egitim?: EgitimDurum;
    /** Süren kesim serisi: adet ve kalan sn. */
    seri?: { n: number; t: number };
    /** GOD: sıçrama Öz yakmaz. */
    sonsuzOz?: boolean;
    /** Yapay kaptan (kaptan.ts): kaydı yazılmaz, listede görünmez, hikâyeyi ve yükü etkilemez. */
    bot?: KaptanBeyni;
}
export type IstekTur = 'takas' | 'duello' | 'parti';

/** Sistem içindeki tembel yakınlık balonu (gezegen, ay, kuşak, yıldız korona, han, hikâye). */
export interface Bolge {
    kod: string;
    tanim: YerTanim;
    dunya: Dunya;
    han: boolean;
    sonX: number;
    sonZ: number;
    sezme: number;
    bos: number;
    /** Bir pilota özel balon (ScPoi.sahip). */
    sahip?: string;
    /** Oynanan hikâye sahnesi (sahneler.ts). */
    sahne?: SahneDurum;
    /** Hikâye boss'u ölürken orada olan pilotlar → ganimeti toplamak için kalan sn. */
    yenen?: Map<string, number>;
}

/** Tek kesintisiz yıldız sistemi odası (260.000 br yarıçap). */
export interface SistemOdasi {
    kod: string;
    /** `Evren.sistemler` anahtarı. */
    oda: string;
    sistem: Sistem;
    sistemNo: number;
    t: number;
    bos: number;
    zar: () => number;
    sys: StarSystem;
    katilimcilar: Record<string, Pilot>;
    gemiler: Record<string, Gemi>;
    bolgeler: Map<string, Bolge>;
    /** 6 yaratıcı sistem içi objektif (kasa, kervan, kruvazör, yarık, ödül avı, maden, kara borsa). */
    objektifler: ObjektifDurum[];
    /** Sistem açılırken yanan sinyal; bitene ya da sistem kapanana dek sürer. `kesim`: Göç'te kesilen. */
    sinyal: { tur: SinyalTur; dilim: number; kesim: number } | null;
    /** Geri sayan (`d` null) ve süren düellolar; `yer`: balonun kodu. */
    duello: { a: string; b: string; yer: string; geri: number; d: Duello | null }[];
    olaylar: Olay[];
    /** Kör Kuyu maçı (kuyu.ts); yoksa sıradan sistem. */
    kuyu?: KuyuDurum;
}

export interface Evren {
    /** Aktif yıldız sistemleri (sistem kodu → oda). */
    sistemler: Record<string, SistemOdasi>;
    pilotlar: Record<string, Pilot>;
    sonrakiSistem: number;
    tohum: number;
    god: boolean;
    zar: () => number;
    cikanlar: Pilot[];
    /** Sunucu saati (sn): yarım saatlik dilimler bundan. */
    zaman: number;
    /** Bu yarım saatte bitenler: `KOD|ne` → [dilim, maske]. Sunucu kapanınca unutulur. */
    biten: Map<string, [number, number]>;
    /** Sistem → onu tarayan pilotların adları; ilki ilk gören. Sunucu diske yazar. */
    kesif: Map<string, string[]>;
    /** Henüz duyurulmamış taramalar: [sistem, pilot]. */
    yeniKesif: [string, string][];
    takaslar: Takas[];
    partiler: Parti[];
    /** Takası ya da Halka aktarımı biten pilotlar: sunucu kayıtlarını aynı adımda diske yazar. */
    hemenYaz: Pilot[];
    kaptan: KaptanDurumu;
    piyasa: Piyasa;
    kuyuNo: number;
}

// ---------------------------------------------------------------- yardımcılar

const yapiOf = (k: Kayit) => yapiHesapla(k.gemi, k.parcalar, k.izgara, acikKareler(k), k.cubuk);
export { tehlikeSeviyesi };
export const mesajSistem = (su: SistemOdasi, m: string) => su.olaylar.push(['s', m]);

export function aktifHikayeKodu(p: Pilot): string | null {
    const a = ADIMLAR[p.kayit.hikaye];
    return a && !p.bot && hikayeYeri(a.yer) ? a.yer : null;
}

export function evrenKur(tohum = Date.now() >>> 0, god = true, zaman = 0): Evren {
    const zar = zarci(tohum ^ 0x41c64e6d);
    return { kuyuNo: 1, piyasa: piyasaKur(zar), sistemler: {}, pilotlar: {}, sonrakiSistem: 1, tohum, god, zar, cikanlar: [], zaman, biten: new Map(), kesif: new Map(), yeniKesif: [], takaslar: [], partiler: [], kaptan: kaptanDurumuKur(), hemenYaz: [] };
}

/** Bu yarım saatte bitti mi (0: hayır; damarda kırılan kristallerin maskesi). */
export function bitenMi(e: Evren, s: Sistem, ne: string): number {
    const b = e.biten.get(`${s.kod}|${ne}`);
    return b && b[0] === sistemDilimi(s, e.zaman) ? b[1] : 0;
}
export function bitenYaz(e: Evren, s: Sistem, ne: string, maske = 1): void {
    e.biten.set(`${s.kod}|${ne}`, [sistemDilimi(s, e.zaman), maske]);
}
/** Bu yarım saatte bitenlerin hepsi (`KOD|ne`), haritada görünsün diye; eskileri unutur. */
export function bitenler(e: Evren): string[] {
    const out: string[] = [];
    for (const [k, [dilim, maske]] of e.biten) {
        const s = sistemBul(k.split('|')[0]);
        if (!s || sistemDilimi(s, e.zaman) !== dilim) e.biten.delete(k);
        else if (!k.includes('|kurdu/') && (!k.includes('|damar/') || maske === DAMAR_BITTI)) out.push(k);
    }
    return out;
}

export function gemiHalkaSenkron(p: Pilot, g: Gemi): void {
    yakitEsitle(p.kayit);
    const ho = halkaOzellikleri(p.kayit.halkalar, p.kayit.takiliHalkalar);
    g.gemiId = p.kayit.gemi;
    g.halkaTur = ho.tur;
    g.ozOran = ho.kap > 0 ? Math.max(0, Math.min(1, ho.dolu / ho.kap)) : 0;
    if (ho.superSarj) { g.superSarj = 1; p.superSarj = 1; }
}

export function yeniPilot(id: string, ad: string, kayit: Kayit): Pilot {
    yakitEsitle(kayit);
    return {
        id, ad, kayit, vuran: null, cevrimici: true, tuccar: null,
        gemi: null, gemiSistem: -1, yapi: yapiOf(kayit), degisti: true, kaydet: false,
        sistem: kayit.han, oda: kayit.han, yer: kayit.han, hanIcinde: false,
        sicrama: null, yolda: 0, olum: -1, parti: null, lider: false,
        aranan: kayit.aranan ?? 0, superSarj: aktifHalka(kayit.halkalar, kayit.takiliHalkalar)?.superSarj ? 1 : 0,
        pano: null, incele: null,
        isaret: null, dikkatler: [0, 0], kurtar: 0, istek: null, takasPaketi: null,
        acikUcus: false, koruma: 0, madenPay: 0,
    };
}

/** Yalnız tek pilota ait başlangıç odası mı. */
export const ozelMi = (su: SistemOdasi): boolean => su.oda !== su.kod;

export function sistemAc(e: Evren, sis: Sistem, oda = sis.kod): SistemOdasi {
    const mevcut = e.sistemler[oda];
    if (mevcut) return mevcut;
    const no = e.sonrakiSistem++;
    const sys = sistemUret(sis);
    sistemKonumlari(sys, 0);
    const odaZar = zarci((e.tohum ^ karis(sis.tohum, no, 77)) >>> 0);
    const su: SistemOdasi = {
        kod: sis.kod, oda, sistem: sis, sistemNo: no, t: 0, bos: 0,
        zar: odaZar,
        sys, katilimcilar: {}, gemiler: {}, bolgeler: new Map(),
        objektifler: [], sinyal: null, duello: [],
        olaylar: [],
    };
    if (oda === sis.kod) {
        const q = bitenMi(e, sis, 'sinyal') ? null : sistemSinyali(sis, e.zaman), sinyalObj = q?.tur === 'yarik' ? 'yarik' : q?.tur === 'yardim' ? 'kervan' : null;
        const turler = sistemKarsilasmalari(sis).filter(t => t !== sinyalObj && (t === 'yapi' || !bitenMi(e, sis, t)));
        su.objektifler = sistemObjektifleriKur(sys, sis, sinyalObj ? [...turler, sinyalObj] : turler);
        for (const x of su.objektifler) if (x.tur === 'yapi' && bitenMi(e, sis, 'yapi')) { x.durum = 'tamam'; x.yazildi = true; }   // kaydı okunan yapı yerinde durur
        const o = su.objektifler.find(x => x.tur === sinyalObj);
        if (o) { o.sinyal = true; o.gizli = false; }
        if (q && (o || !sinyalObj)) su.sinyal = { tur: q.tur, dilim: sistemDilimi(sis, e.zaman), kesim: 0 };
    }
    e.sistemler[oda] = su;
    return su;
}

/** İstasyon çalışıyor mu: hiç düşmemiş ya da odadaki bir pilot ışığını yakmış. Muhafızıyla savaş sürüyorsa kapalıdır. */
function istasyonAcik(su: SistemOdasi): boolean {
    return su.bolgeler.get(su.sistem.kod)?.han ?? acikHan(su.sistem, Object.values(su.katilimcilar).flatMap(p => isiklar(p.kayit)));
}

function bolgeAc(e: Evren, su: SistemOdasi, poi: ScPoi, oyuncu = 1, bos = false): Bolge {
    const mevcut = su.bolgeler.get(poi.kod);
    if (mevcut) return mevcut;
    const h = hikayeYeri(poi.kod);
    const han = poi.tur === 'han' && istasyonAcik(su);
    const seviye = tehlikeSeviyesi(su.sistem.tehlike);
    const tur = han ? 'istasyon' : 'savas';
    const tanim: YerTanim = {
        kod: poi.kod,
        sira: poi.tur === 'han' ? 0 : poi.tur === 'yildiz' ? 80 : poi.tur === 'hikaye' ? 90 : 1,
        ad: poi.ad,
        tur: poi.tur,
    };
    const gezegen = poi.tur === 'gezegen' ? su.sys.planets.find((_, i) => `${su.kod}/${i + 1}` === poi.kod) : undefined;
    const ay = poi.tur === 'ay' ? su.sys.moons.find(q => `${su.kod}/${q.id}` === poi.kod) : undefined;
    const ozelGok = ozelMi(su) && !poi.sahip && !su.kuyu;
    const biyom = han || bos || h || ozelGok || su.kuyu ? 'yok' : biyomSec(poi.tur, gezegen?.kind, ay?.kind, su.sys.star.kind, su.sistem.tohum ^ (poi.kod.charCodeAt(poi.kod.length - 1) || 0));
    const dunya = sistemKur({
        tohum: su.sistem.tohum,
        seviye,
        tur,
        oyuncu,
        zar: (e.tohum ^ karis(su.sistem.tohum, su.sistemNo, poi.kod.length * 131 + Math.round(poi.x))) >>> 0,
        zengin: h || ozelGok ? 0 : zenginlik(su.sistem),
        boss: h?.boss ?? (!han && !bos && !ozelGok && !su.kuyu ? sistemBossAdi(su.sistem.tohum) : undefined),
        yildiz: poi.tur === 'yildiz',
        goc: poi.tur === 'yildiz' && su.sinyal?.tur === 'goc',
        sinif: su.sistem.yildiz,
        merkezX: poi.x,
        merkezZ: poi.z,
        yariCap: Math.max(3200, poi.localR),
        biyom,
        muhafiz: !ozelGok && (poi.tur === 'han' || !bitenMi(e, su.sistem, `muhafiz/${poi.kod}`)),   // düşmüş istasyonunki, ışığı yakmamış pilotu hep bekler
        bos: bos || !!h || ozelGok || !!su.kuyu,   // hikâye yeri veya özel açılış gezegeni: kendi basit düşmanları eklenir
    });
    if (ozelGok) {
        // İlk galakside/başlangıç sisteminde gezegen ve ayların etrafına seyrek, basit pasif düşmanlar yerleştir (T2)
        const z = zarci((su.sistem.tohum ^ karis(su.sistem.tohum, poi.kod.length * 73 + Math.round(poi.x), 0x5e7)) >>> 0);
        const adet = 3 + Math.floor(z() * 2);
        for (let k = 0; k < adet; k++) {
            const aci = (k / adet) * Math.PI * 2 + z() * 0.7;
            const r = 900 + z() * 1_400;
            const d = objDusmanDogur(dunya, 'suru', Math.round(poi.x + Math.cos(aci) * r), Math.round(poi.z + Math.sin(aci) * r));
            d.saldirgan = false;
            d.ofke = null;
            d.inatci = false;
            d.tekrar = true;
            d.can = d.maxCan = D.GEZGIN.can;
        }
    }
    if (poi.tur === 'kusak' && !bos) {
        const m = sistemMadeni(su.sistem);
        const bol = su.sinyal?.tur === 'damar', zengin = bol ? Math.min(3, m.zengin + 1) as 2 | 3 : m.zengin;
        damarKur(dunya, (su.sistem.tohum ^ karis(su.sistem.tohum, poi.kod.charCodeAt(poi.kod.length - 1), 0xda3a)) >>> 0, m.tur, zengin, KIMLIK[su.sistem.yildiz].dusman.filter(t => dusmanAcik(t, dunya.seviye)), bitenMi(e, su.sistem, `damar/${poi.kod}`)).bol = bol;
    }
    if (poi.kod === `${su.kod}/han_av` && su.sys.hanPos) hanKiyisiDiz(dunya, su.sys.hanPos.x, su.sys.hanPos.z);
    const bak = su.sys.hanPos ?? su.sys.star.pos;
    const sahneAd = poi.kod.endsWith('/cekirdek') ? 'cekirdek' : poi.kod.endsWith('/kusak') ? 'kusak' : poi.sahip ? 'acilis' : poi.kod;
    if (sahneAd === 'kusak') damarKur(dunya, (su.sistem.tohum ^ 0xda3a1) >>> 0, 'yakut', 2, ['suru', 'avci'], 0);
    const sahneYon = sahneAd === 'acilis' ? acilisNoktasi(su.sys).yon : Math.atan2(bak.x - poi.x, bak.z - poi.z);
    const b: Bolge = {
        kod: poi.kod, tanim, dunya, han,
        sonX: poi.x, sonZ: poi.z, sezme: 0, bos: 0, sahip: poi.sahip,
        sahne: sahneKur(sahneAd, dunya, sahneYon) ?? undefined,
    };
    if (su.kuyu) sahayiKur(su.kuyu, dunya);
    su.bolgeler.set(poi.kod, b);
    return b;
}

/** Han Kıyısı av sahası yarıçapı (br). */
const HAN_AV_R = 4_200;

/**
 * Han Kıyısı Av Sahası: açık hanın güvenli alanının hemen dışında, hanla birlikte kayan savaş balonu (kütle kilidi yok).
 * Balon dairesi hanın çıkış çemberine (HAN_CIKIS_R) değmez: düşmanlar balona hapsolduğundan güvenli alana giremez.
 */
export function hanAvPoi(su: SistemOdasi): ScPoi | null {
    const h = su.sys.hanPos;
    if (!h || !istasyonAcik(su)) return null;
    // Hanın bağlı olduğu gezegenden dışa doğru: av sahası gezegenin üstüne binmesin
    const ana = su.sys.planets.find(q => q.id === su.sys.hanOrbit?.parent)?.pos ?? su.sys.star.pos;
    const dx = h.x - ana.x, dz = h.z - ana.z, d = Math.hypot(dx, dz) || 1;
    const uzak = SC.HAN_CIKIS_R + HAN_AV_R + 200;
    return {
        kod: `${su.kod}/han_av`, ad: 'Han Kıyısı', tur: 'hikaye',
        x: Math.round(h.x + (dx / d) * uzak), z: Math.round(h.z + (dz / d) * uzak),
        localR: HAN_AV_R, exR: 0, kutleR: 0, r: 600,
    };
}

/** Han Kıyısı açılınca 1 yaratık istasyonu ve ilk 2 grup balonun hana bakan kenarına (handan ~4.000 br) dizilir. */
function hanKiyisiDiz(w: Dunya, hx: number, hz: number): void {
    const dx = hx - w.merkezX, dz = hz - w.merkezZ, d = Math.hypot(dx, dz) || 1;
    const ux = dx / d, uz = dz / d;
    const kx = w.merkezX + ux * (w.yariCap - 600), kz = w.merkezZ + uz * (w.yariCap - 600);
    const e0 = w.enkazlar[0];
    if (e0) { e0.x = Math.round(kx); e0.z = Math.round(kz); }
    const gruplar = [...new Set(w.dusmanlar.map(q => q.grup))].slice(0, 2);
    gruplar.forEach((gr, i) => {
        const yan = i === 0 ? 900 : -900;
        const uyeler = w.dusmanlar.filter(q => q.grup === gr);
        const mx = kx - uz * yan - uyeler[0].evX, mz = kz + ux * yan - uyeler[0].evZ;
        for (const q of uyeler) {
            q.x += mx; q.z += mz;
            q.evX += mx; q.evZ += mz;
            q.gezX += mx; q.gezZ += mz;
        }
    });
}

function yapiYenile(e: Evren, p: Pilot): void {
    p.yapi = yapiOf(p.kayit);
    p.degisti = true;
    p.kaydet = true;
    egitimIzgaraKontrol(p);
    const g = e.sistemler[p.oda]?.gemiler[p.id];
    if (g) { gemiYapisi(g, p.yapi); gemiHalkaSenkron(p, g); }
}

/** Bölge 2 (ızgara: Kalkan R+K, Yeşil Motor M, Çoğaltıcı çift bağ) ve Bölge 4 (2. silah takma) alt hedeflerini günceller. */
function egitimIzgaraKontrol(p: Pilot, yukleme = false): void {
    const eg = p.egitim;
    if (!eg || !acilista(p.kayit.hikaye)) return;
    const kod = ADIMLAR[p.kayit.hikaye]?.kod;
    if (kod === 'izgara') {
        const byId = new Map(p.kayit.parcalar.map(q => [q.id, q]));
        for (const z of p.kayit.izgara) {
            const pr = byId.get(z.p);
            if (!pr) continue;
            const yuv = p.yapi.yuva[z.p] ?? 1;
            if (pr.tur === 'kalkan' && yuv > 1) eg.bayrak |= EG_BAYRAK.kalkan;
            if (pr.tur === 'motor' && pr.n >= 1 && yuv > 1) eg.bayrak |= EG_BAYRAK.motor;
            if (pr.tur === 'coklu') {
                const bagSayi = p.yapi.baglar.filter(([d]) => d === z.p).length;
                if (bagSayi >= 2 || (bagSayi >= 1 && p.yapi.silahlar.length <= 1)) eg.bayrak |= EG_BAYRAK.bagla;
            }
        }
    } else if (kod === 'ikinci_silah') {
        const takili = new Set(p.kayit.izgara.map(z => z.p));
        if (p.kayit.parcalar.some(q => q.tur === 'yildirim' && takili.has(q.id))) eg.bayrak |= EG_BAYRAK.silahTakti;
    }
}

function kontratIlerleSistem(su: SistemOdasi, tur: KontratHedefTur, hedefId: string | undefined, adet = 1): void {
    for (const p of Object.values(su.katilimcilar)) {
        if (!p.cevrimici || !p.kayit.kontratlar?.length) continue;
        let deg = false;
        for (const c of p.kayit.kontratlar) {
            if (c.durum !== 'aktif' || c.hedefTur !== tur) continue;
            if (c.sistem !== su.kod) continue;
            if (hedefId && c.hedefId && c.hedefId !== hedefId) continue;
            c.ilerleme = Math.min(c.gerek, c.ilerleme + adet);
            deg = true;
            if (c.ilerleme >= c.gerek) {
                c.durum = 'tamam';
                mesajSistem(su, `${p.ad}: ${c.baslik} tamam, istasyonda teslim et`);
            }
        }
        if (deg) p.degisti = true;
    }
    if (tur === 'obj' || tur === 'boss') gorevIlerle(su, tur === 'obj' ? 'obj' : 'muhafiz', hedefId ?? '');
}

/** Sistemdeki herkesin açık görevine sayılır; biten görevin ödülü riskteki ganimettir. */
function gorevIlerle(su: SistemOdasi, is: Gorev['is']['tur'], ne: string | number): void {
    for (const p of Object.values(su.katilimcilar)) {
        const q = p.cevrimici ? gorevBitir(p.kayit, su.kod, is, ne) : null;
        if (!q) continue;
        p.degisti = true;
        p.kaydet = true;
        su.olaylar.push(['t', `g_${q.kod}_son`, p.id]);
        mesajSistem(su, `${p.ad}: ${q.ad} tamam`);
    }
}

function gorevleriAc(su: SistemOdasi, p: Pilot): void {
    for (const kod of gorevAc(p.kayit)) { su.olaylar.push(['t', kod, p.id]); p.degisti = true; p.kaydet = true; }
}

/** Pilotun bu yıldızdaki açık işleri: ara görevler ve hikâyenin istediği karşılaşma. */
function buradakiIsler(su: SistemOdasi, p: Pilot): Gorev['is'][] {
    const a = adimBak(p.kayit), l = GOREVLER.filter(q => q.sistem === su.kod && p.kayit.gorev[q.kod] === 1).map(q => q.is);
    return a.t === 'obj' && a.obj && a.yer === su.kod ? [...l, { tur: 'obj', obj: a.obj }] : l;
}

/** Açık görevi ya da hikâye adımı olan pilot gelince işi bitmiş sayılmaz: arkadaşı az önce yapmış ya da kendisi başaramamış olsa da yeniden kurulur. */
function gorevKur(e: Evren, su: SistemOdasi, p: Pilot): void {
    for (const is of buradakiIsler(su, p)) {
        const sil = (on: string) => {
            for (const a of e.biten.keys()) if (a.startsWith(`${su.kod}|${on}`)) e.biten.delete(a);
        };
        if (is.tur === 'obj') {
            const i = su.objektifler.findIndex(o => o.tur === is.obj), o = su.objektifler[i];
            if (o && o.durum !== 'tamam' && o.durum !== 'basarisiz') { o.gizli = false; continue; }
            sil(is.obj);
            const yeni = sistemObjektifleriKur(su.sys, su.sistem, [is.obj])[0];
            yeni.gizli = false;
            if (o) { su.objektifler[i] = yeni; su.bolgeler.delete(o.id); } else su.objektifler.push(yeni);
        } else {
            // Damar yarım saatte bir kez yenilenir: zinciri bilerek 5'e çıkarmayan her gidişte maden toplardı
            const iz = `kurdu/${p.id}`;
            if (is.tur === 'damar' && bitenMi(e, su.sistem, iz)) continue;
            if (is.tur === 'damar' && [...e.biten.keys()].some(a => a.startsWith(`${su.kod}|damar/`))) bitenYaz(e, su.sistem, iz);
            sil(is.tur);
            // İçinde kimse yoksa balon yeniden açılır; biri savaşıyorsa onunki bozulmaz
            for (const [kod, b] of su.bolgeler) if ((is.tur === 'damar' ? b.tanim.tur === 'kusak' : !b.han) && !Object.keys(b.dunya.gemiler).length) su.bolgeler.delete(kod);
        }
    }
}

/** Saniyede bir: adımı gelen görev açılır, sinyali sönen kayıt düşer (o sistemde sürüyorsa beklenir). */
function saniyede(e: Evren, p: Pilot): void {
    p.kayit.istatistik.sure = (p.kayit.istatistik.sure ?? 0) + 1;
    const su = e.sistemler[p.oda];
    if (su && !acilista(p.kayit.hikaye)) gorevleriAc(su, p);
    const k = p.kayit, dakika = Math.min(720, Math.floor((e.zaman - (k.ilanT ?? e.zaman)) / 60));
    k.ilanT ??= e.zaman;
    if (dakika > 0) {
        for (const s of ilanlarSatilir(e.piyasa, k, dakika, e.zar)) { if (su) mesajSistem(su, `${p.ad}: ${s}`); p.degisti = p.kaydet = true; }
        k.ilanT = e.zaman;
    }
    // Yanaşmışken fiyatlar canlı akar
    if (su && p.hanIcinde && borsaVar(su.kod) && Math.floor(e.zaman) % 10 === 0) { ilanlariTazele(e.piyasa, su.kod, tehlikeSeviyesi(su.sistem.tehlike), e.zaman, e.zar); p.degisti = true; }
    const l = p.kayit.kontratlar;
    if (!l?.some(c => c.bitis && c.bitis < e.zaman)) return;
    p.kayit.kontratlar = l.filter(c => {
        if (c.durum === 'tamam' || !c.bitis || c.bitis >= e.zaman || e.sistemler[c.sistem]?.sinyal) return true;
        if (su) mesajSistem(su, `${p.ad}: Sinyal söndü · ${c.baslik}`);
        return false;
    });
    if (p.kayit.kontratlar.length !== l.length) { p.degisti = true; p.kaydet = true; }
}

function sinyalBitir(e: Evren, su: SistemOdasi): void {
    const q = su.sinyal;
    if (!q) return;
    su.sinyal = null;
    if (q.dilim === sistemDilimi(su.sistem, e.zaman)) bitenYaz(e, su.sistem, 'sinyal');
    kontratIlerleSistem(su, 'sinyal', undefined);
    mesajSistem(su, `${SINYALLER[q.tur].ad} tamamlandı`);
}

export function madenVer(p: Pilot, m: MadenTur, n: number): void {
    p.kayit.maden[m] += n;
    p.degisti = true;
    p.kaydet = true;
}

/** Muhafızın ve İz Sürme'nin düşürdüğü kayıt: çevredeki gerçek fırsatlardan biri. */
function sinyalKaydiDusur(e: Evren, su: SistemOdasi): Kontrat | null {
    const l = istasyonPanosu(su.sistem, e.zaman, (s, ne) => bitenMi(e, s, ne));
    return l.length ? { ...l[Math.floor(su.zar() * l.length) % l.length], durum: 'aktif' } : null;
}

function kazancIsle(e: Evren, su: SistemOdasi, b: Bolge): void {
    const w = b.dunya;
    if (w.kazanc.kredi > 0) {
        for (const id of Object.keys(w.gemiler)) {
            const p = su.katilimcilar[id];
            if (!p || p.bot) continue;
            p.kayit.kredi += w.kazanc.kredi;
            p.kaydet = true;
        }
        w.kazanc.kredi = 0;
    }
    for (const { oyuncu, parca } of w.kazanc.parcalar) {
        const p = su.katilimcilar[oyuncu];
        if (!p) continue;
        parcaEkle(p.kayit, parca.tur, parca.n, { zar: su.zar, essiz: parca.essiz, taslar: parca.taslar });
        p.degisti = true;
        p.kaydet = true;
    }
    w.kazanc.parcalar = [];
    let toplamKesim = 0;
    for (const [id, n] of Object.entries(w.kazanc.kesilen)) {
        const p = su.katilimcilar[id];
        if (p) { p.kayit.istatistik.kesilen += n; p.seri = { n: (p.seri?.n ?? 0) + n, t: SERI_SN }; }
        toplamKesim += n;
    }
    w.kazanc.kesilen = {};
    for (const [id, n] of Object.entries(w.kazanc.tecrube)) {
        const p = su.katilimcilar[id];
        if (p && !p.bot) tecrubeVer(p, avPuani(n, w.seviye, p.kayit.seviye) * seriKati(p.seri?.n ?? 0));
    }
    w.kazanc.tecrube = {};
    if (toplamKesim > 0) kontratIlerleSistem(su, 'kesim', undefined, toplamKesim);
    if (w.goc && su.sinyal?.tur === 'goc' && (su.sinyal.kesim += toplamKesim) >= 20) {
        for (const id of Object.keys(w.gemiler)) {
            const p = su.katilimcilar[id];
            if (p) { yakitDegistir(p.kayit, 12); madenVer(p, sistemMadeni(su.sistem).tur, 8); }
        }
        sinyalBitir(e, su);
    }
    for (const [id, m] of Object.entries(w.kazanc.oz)) {
        const p = su.katilimcilar[id];
        if (p && m > 0) yakitDegistir(p.kayit, m);
    }
    w.kazanc.oz = {};
    for (const [m, n] of Object.entries(w.kazanc.maden) as [MadenTur, number][]) {
        for (const id of Object.keys(w.gemiler)) {
            const p = su.katilimcilar[id];
            if (!p || p.bot) continue;
            if (!p.acikUcus || !acikBolge(su.sistem)) { madenVer(p, m, n); continue; }
            p.madenPay += n * 1.5;
            madenVer(p, m, Math.floor(p.madenPay));
            p.madenPay %= 1;
        }
    }
    w.kazanc.maden = {};
    if (w.kazanc.bossYenildi) {
        if (!hikayeYeri(b.kod)) { bitenYaz(e, su.sistem, `muhafiz/${b.kod}`); bitenYaz(e, su.sistem, 'muhafiz'); }
        if (su.sistem.han?.dusmus && b.tanim.tur === 'han') { b.han = true; isikYak(su, w); }
        kontratIlerleSistem(su, 'boss', w.kazanc.bossYenildi, 1);
        if (su.zar() < 0.25) {
            for (const id of Object.keys(w.gemiler)) {
                const pp = su.katilimcilar[id];
                if (!pp || !pp.cevrimici || pp.bot) continue;
                const liste = pp.kayit.kontratlar ?? (pp.kayit.kontratlar = []);
                if (liste.length >= MAX_AKTIF_KONTRAT) continue;
                const yeni = sinyalKaydiDusur(e, su);
                if (!yeni) break;
                liste.push(yeni);
                pp.degisti = true;
                mesajSistem(su, `${pp.ad}: yeni sinyal kaydı, ${yeni.baslik}`);
            }
        }
        w.kazanc.bossYenildi = null;
    }
}

/** Deterministik kalıcı istasyon stoğu: her dönem değişiminde 3 rafın yalnızca 1/3'ü (1 raf) yenilenir. */
export function istasyonStogu(sisTohum: number, sv: number, durum: IstasyonKaydi): TuccarSatiri[] {
    return [0, 1, 2].map((slot) => {
        const rafDonem = Math.floor((durum.donem + slot) / 3);
        const z = zarci((sisTohum ^ Math.imul(slot + 1, 2654435761) ^ Math.imul(rafDonem + 1, 1597334677)) >>> 0);
        const q = parcaZarla(z, sv, 1, sv >= 3);
        return { ...q, fiyat: parcaFiyati(q), alindi: durum.alinan.includes(slot) };
    });
}

function istasyonKaydiAl(k: Kayit, sisKod: string): IstasyonKaydi {
    const map = k.istasyonlar ?? (k.istasyonlar = {});
    let st = map[sisKod];
    if (!st) {
        st = { donem: 0, alinan: [], satilan: [], sicrama: k.sicramaSayaci ?? 0 };
        map[sisKod] = st;
    }
    return st;
}

/** Açılıştaki hediye parçaları (enkazı veya eğitimi atlayan da eksik kalmasın). */
function acilisOdulleriTamamla(k: Kayit): void {
    if (k.parcalar.filter(q => q.tur === 'kalkan').length < 3) parcaEkle(k, 'kalkan', 0);
    if (!k.parcalar.some(q => q.tur === 'motor' && q.n >= 1)) parcaEkle(k, 'motor', 1);
    if (!k.parcalar.some(q => q.tur === 'coklu')) parcaEkle(k, 'coklu', 1);
    if (!k.parcalar.some(q => q.tur === 'yildirim')) parcaEkle(k, 'yildirim', 1, { taslar: ['zincir'] });
}

/** Açık istasyona yanaşma: ambar güvende, kayıt yazılır, doğuş yeri olur, Öz Krediyle dolar, kalıcı stok açılır. */
/** Karne: ilk istasyonun sırası (Terka) ve bir seferde verilen Öz. */
export const KARNE_ILK = 9, KARNE_OZ = 60;

/** 2. perdedeki yemin: kendi hanedanının istasyonunda yakıt %10 ucuz, rakibinkinde %10 pahalı. */
export function tarafKati(p: Pick<Pilot, 'kayit'>, s: Sistem): number {
    const t = p.kayit.karar.taraf;
    return !s.han || !t || t === 'surgun' ? 1 : hanHanedani(s.han.sira) === t ? 0.9 : 1.1;
}

function yanas(e: Evren, su: SistemOdasi, p: Pilot): void {
    p.kayit.han = su.kod;
    p.hanIcinde = true;
    if (su.sistem.han?.dusmus) isikYaz(p, su.kod);   // yakan arkadaşıyla gelen
    // Açılış ilk yanaşmada biter; atlayıp doğrudan uçan da takılmaz
    if (acilista(p.kayit.hikaye)) {
        acilisOdulleriTamamla(p.kayit);
        p.kayit.hikaye = adimNo(ACILIS_SON) + 1;
        p.egitim = undefined;
    }
    const sv = tehlikeSeviyesi(su.sistem.tehlike);
    if (p.aranan > 0) {
        p.kaydet = true;
        p.degisti = true;
        p.tuccar = null;
        hikayeIlerle(p, 'yanas', su.kod);
        mesajSistem(su, `${p.ad} yanaştı (ARANAN: ikmal ve yakıt ceza bedeli ödenene kadar kilitli)`);
        return;
    }
    const ho = halkaOzellikleri(p.kayit.halkalar, p.kayit.takiliHalkalar);
    const fiyat = GK.YAKIT_FIYAT * seviyeKredi(sv) * tarafKati(p, su.sistem);
    // 4. perdeden sonra Terka'dan içerisi karneli: yarım saatte bir 60 Öz
    const karneli = p.kayit.hikaye > adimNo('karne') && (su.sistem.han?.sira ?? 0) >= KARNE_ILK, karne = `karne/${p.ad}`;
    const eksik = Math.min(ho.kap - ho.dolu, !karneli ? Infinity : bitenMi(e, su.sistem, karne) ? 0 : KARNE_OZ);
    const al = Math.min(eksik, Math.floor(p.kayit.kredi / fiyat));
    if (karneli && al > 0) bitenYaz(e, su.sistem, karne);
    if (al > 0) {
        const bedel = Math.ceil(al * fiyat);
        p.kayit.kredi -= bedel;
        yakitDegistir(p.kayit, al);
        mesajSistem(su, `${p.ad}: depo ${p.kayit.yakit.toFixed(1)}/${ho.kap} (−${bedel} Kredi)`);
    } else if (eksik >= 1) {
        mesajSistem(su, `${p.ad}: yakıta Kredi yetmiyor, depo ${p.kayit.yakit.toFixed(1)}/${ho.kap}`);
    }
    p.kaydet = true;
    p.degisti = true;
    hikayeIlerle(p, 'yanas', su.kod);
    gorevleriAc(su, p);
    // Kalıcı istasyon stoğu: yalnızca 3 yıldızlar arası sıçramadan sonra 1/3'ü (1 raf) yenilenir!
    const st = istasyonKaydiAl(p.kayit, su.kod);
    const simdiSic = p.kayit.sicramaSayaci ?? 0;
    if (simdiSic - st.sicrama >= 3) {
        const donus = Math.floor((simdiSic - st.sicrama) / 3);
        for (let k = 0; k < donus; k++) {
            st.donem++;
            const yenilenenRaf = (3 - (st.donem % 3)) % 3;
            st.alinan = st.alinan.filter(idx => idx !== yenilenenRaf);
        }
        st.sicrama = simdiSic;
        st.satilan = [];
    }
    p.tuccar = istasyonStogu(su.sistem.tohum, sv, st);
    if (borsaVar(su.kod)) ilanlariTazele(e.piyasa, su.kod, sv, e.zaman, e.zar);
    // Karşılaşmalar kapalıyken (ilk görev) pano da boş
    p.pano = karsilasmaAcik(p, su) ? istasyonPanosu(su.sistem, e.zaman, (s, ne) => bitenMi(e, s, ne)) : [];
}

export function sistemdenCik(e: Evren, su: SistemOdasi, p: Pilot): void {
    yenenBitir(su, p);
    for (const b of su.bolgeler.values()) {
        if (!b.dunya.gemiler[p.id]) continue;
        for (const q of b.dunya.dusenler) if (q.sahip === p.id) b.dunya.kazanc.parcalar.push({ oyuncu: p.id, parca: q.parca });
        b.dunya.dusenler = b.dunya.dusenler.filter(q => q.sahip !== p.id);
        kazancIsle(e, su, b);
        delete b.dunya.gemiler[p.id];
    }
    delete su.gemiler[p.id];
    delete su.katilimcilar[p.id];
    if (p.tuccar) p.degisti = true;
    p.tuccar = null;
    p.hanIcinde = false;
    p.sicrama = null;
}

/** Pilotu bir yıldız sistemine koy (han varsa hanında, yoksa yıldızın önünde; açılıştaysa özel başlangıç odasında). */
export function sistemeKoy(e: Evren, p: Pilot, sisKod: string, x?: number, z?: number, yon?: number): void {
    // Abzu'ya yalnız Eridu'daki Kapı'dan girilir: oradan düşen ya da ayrılan yeniden Kapı'ya gider
    const abzudan = sisKod !== 'KL-90-5' && ['labarna', 'kopus'].includes(ADIMLAR[p.kayit.hikaye].kod);
    if (abzudan) p.kayit.hikaye = adimNo('abzu');
    const adim = ADIMLAR[p.kayit.hikaye].kod;
    const ozel = acilista(p.kayit.hikaye) && adim !== ACILIS_SON;
    const isik = acilista(p.kayit.hikaye) && adim === ACILIS_SON;
    const sis = ozel ? sistemBul(BASLANGIC)! : isik ? sistemBul(HANLAR[0].kod)! : (sistemBul(sisKod) ?? sistemBul('Sultanhanı')!);
    const su = sistemAc(e, sis, ozel ? `${sis.kod}@${p.id}` : sis.kod);
    if (abzudan) su.olaylar.push(['t', 'labarna_dustu', p.id]);
    su.katilimcilar[p.id] = p;
    p.sistem = sis.kod;
    p.oda = su.oda;
    p.yer = sis.kod;
    p.yolda = 0;
    if (!p.cevrimici) return;
    if (!p.bot) gorevKur(e, su, p);

    const i = Object.keys(su.gemiler).length;
    let gx = x, gz = z, gyon = yon;
    let hanaDogdu = false;
    if (gx === undefined || gz === undefined) {
        if (ozel) {
            if (adim === 'bekci' || adim === 'ikinci_silah' || adim === 'sicrama') {
                const bk = cekirdekNoktasi(su.sys);
                gx = bk.x - 650; gz = bk.z; gyon = Math.PI / 2;
            } else if (adim === 'damar' || adim === 'cekirdek') {
                const dm = kusakNoktasi(su.sys);
                gx = dm.x - 650; gz = dm.z; gyon = Math.PI / 2;
            } else if (adim === 'hiz_bari' || adim === 'harita') {
                const yr = yorungeNoktasi(su.sys);
                gx = yr.x; gz = yr.z; gyon = acilisNoktasi(su.sys).yon;
            } else if (adim === 'izgara' || adim === 'taktik') {
                const kv = kervanNoktasi(su.sys);
                gx = kv.x - Math.sin(kv.yon) * 180; gz = kv.z - Math.cos(kv.yon) * 180; gyon = kv.yon;
            } else {
                ({ x: gx, z: gz, yon: gyon } = acilisNoktasi(su.sys));
            }
        } else if (isik) {
            ({ x: gx, z: gz, yon: gyon } = varisNoktasi(su.sys, i));
        } else if (istasyonAcik(su) && su.sys.hanPos) {
            gx = su.sys.hanPos.x + [0, -200, 200, -400][Object.values(su.katilimcilar).filter(q => !q.bot && q !== p && q.hanIcinde).length % 4];   // ilk gelen kelepçeye
            gz = su.sys.hanPos.z + 520;
            gyon = Math.PI;
            hanaDogdu = true;
        } else {
            const aci = (i * 0.7) % (Math.PI * 2);
            const r = Math.max(su.sys.star.koronaR + 500, su.sys.star.exR + 2200);
            gx = Math.cos(aci) * r;
            gz = Math.sin(aci) * r;
            gyon = Math.atan2(-gx, -gz);
        }
    }

    const g = gemiOlustur(p.id, p.ad, p.yapi, gx, gz, gyon ?? Math.PI);
    if (p.bot) g.bot = true;
    gemiHalkaSenkron(p, g);
    if (acilista(p.kayit.hikaye)) {
        p.egitim = egitimKur(gx, gz);
        egitimIzgaraKontrol(p, true);
    } else p.egitim = undefined;
    if (isik) g.hedefPoi = HANLAR[0].kod;
    su.gemiler[p.id] = g;
    if (hanaDogdu) {
        // Han balonu hemen açılır ki istasyon 3B modeli anında görünsün
        const hPoi = sistemPoiListesi(su.sys, su.sistem, null).find(q => q.tur === 'han');
        if (hPoi) {
            const b = bolgeAc(e, su, hPoi, 1);
            b.dunya.gemiler[p.id] = g;
            g.icBolge = hPoi.kod;
        }
        yanas(e, su, p);
    } else {
        p.hanIcinde = false;
        p.tuccar = null;
    }
}

/** Yakında peşinde düşman ya da son 10 sn'de vuruştuğu pilot var: itki kaçış değil, konum almadır. */
const kavgada = (b: Bolge | null, g: Gemi): boolean => !!g.rakip || (g.pvpT ?? 0) > 0
    || !!b?.dunya.dusmanlar.some(d => !d.olu && !d.donus && d.ofke === g.id && Math.hypot(d.x - g.x, d.z - g.z) < D.VAZGEC_UZAK);

/** Pilotun mevcut aktif savaş/etkileşim balonunu döndürür. */
export function aktifBolge(su: SistemOdasi, p: Pilot): Bolge | null {
    const g = su.gemiler[p.id];
    if (!g) return null;
    if (g.icBolge) {
        const b = su.bolgeler.get(g.icBolge);
        if (b && b.dunya.gemiler[p.id]) return b;
    }
    let en: Bolge | null = null, enD = Infinity;
    for (const b of su.bolgeler.values()) {
        if (!b.dunya.gemiler[p.id]) continue;
        const d = Math.hypot(g.x - b.sonX, g.z - b.sonZ);
        if (d < enD) { enD = d; en = b; }
    }
    return en;
}

/** Sistemdeki görünür tüm POI'ler (yıldız, han, gezegen, ay, kuşak + keşfedilen objektifler + hikâye). */
export function odaPoiListesi(su: SistemOdasi, hikayeKod: string | null = null, karsilasma = true): ScPoi[] {
    const liste = sistemPoiListesi(su.sys, su.sistem, hikayeKod);
    if (karsilasma) for (const o of su.objektifler) {
        if (o.gizli || o.durum === 'tamam' || o.durum === 'basarisiz') continue;
        liste.push({
            kod: o.id,
            ad: o.ad,
            tur: 'hikaye',
            x: Math.round(o.x),
            z: Math.round(o.z),
            localR: 2800,
            exR: 0,
            kutleR: 0,
            r: 420,
        });
    }
    return liste;
}

/** Bu odadaki çevrimiçi parti üyeleri (lider önce, ben dahil). */
export function partiOdada(su: SistemOdasi, p: Pilot): Pilot[] {
    if (p.parti === null) return [p];
    const l = Object.values(su.katilimcilar).filter(q => q.cevrimici && q.yolda <= 0 && q.parti === p.parti);
    if (!l.includes(p)) l.push(p);
    l.sort((a, b) => (b.lider ? 1 : 0) - (a.lider ? 1 : 0));
    return l;
}

/** Sultanhanı'nda ilk görev (yağma) bitene kadar karşılaşma yok; parti üyesinde açıksa herkese açılır. */
export const karsilasmaAcik = (p: Pilot, su: SistemOdasi): boolean =>
    su.kod !== HANLAR[0].kod || partiOdada(su, p).some(q => q.kayit.hikaye > adimNo('yagma'));

/** Pilotun görebildiği yerler (partideki diğer üyelerin hikâye yerleri dahil). */
export function pilotPoiListesi(su: SistemOdasi, p: Pilot): ScPoi[] {
    if (su.kuyu) return [kuyuPoi(su)];
    const uyeler = partiOdada(su, p);
    const hkler = [...new Set(uyeler.map(aktifHikayeKodu).filter((x): x is string => !!x))];
    const liste = odaPoiListesi(su, hkler[0] ?? null, karsilasmaAcik(p, su));
    for (let i = 1; i < hkler.length; i++) {
        const hk = hkler[i], hy = hikayeYeri(hk);
        if (!hy || hy.sistem !== su.kod || liste.some(q => q.kod === hk)) continue;
        const pos = hikayeKonumu(su.sys, hk);
        liste.push({ kod: hk, ad: hy.ad, tur: 'hikaye', x: pos.x, z: pos.z, localR: 4200, exR: 0, kutleR: 6500, r: 600 });
    }
    const h = p.kayit.hikaye;
    if (ozelMi(su) && h >= adimNo('harita') && h <= adimNo('damar')) {
        const ks = kusakNoktasi(su.sys);
        liste.push({ kod: `${su.kod}/kusak`, ad: 'Kızıl Asteroit Kuşağı', tur: 'kusak', x: ks.x, z: ks.z, localR: 4_800, exR: 0, kutleR: 0, r: 550, sahip: p.id });
    }
    if (ozelMi(su) && h >= adimNo('cekirdek') && h <= adimNo('ikinci_silah')) {
        const ck = cekirdekNoktasi(su.sys);
        liste.push({ kod: `${su.kod}/cekirdek`, ad: 'Kırık Çekirdek', tur: 'hikaye', x: ck.x, z: ck.z, localR: 3_400, exR: 0, kutleR: 0, r: 600, sahip: p.id });
    }
    return liste;
}

// ---------------------------------------------------------------- Hyperspace & Hikâye

function partiEsitle(e: Evren): void {
    for (const p of Object.values(e.pilotlar)) {
        const pr = partiBul(e.partiler, p.id);
        p.parti = pr ? pr.id : null;
        p.lider = !!pr && pr.uye[0] === p.id;
    }
}

/** Tecrübe yazar; seviye atlarsa kayıt hemen saklanır. Haberini istemci verir. */
export function tecrubeVer(p: Pilot, n: number): void {
    const atlanan = tecrubeEkle(p.kayit, n);
    p.degisti = true;
    if (atlanan) p.kaydet = true;
}

/** Karşılaşma bitti: yakınındaki pilotlara tecrübe, bekleyen kayıt ve görevlere sayım. */
export function karsilasmaBitti(su: SistemOdasi, o: { tur: ObjTur; x: number; z: number }): void {
    const puan = karsilasmaPuani(tehlikeSeviyesi(su.sistem.tehlike));
    for (const p of Object.values(su.katilimcilar)) {
        const g = su.gemiler[p.id];
        if (!p.cevrimici || !g || g.olu || Math.hypot(g.x - o.x, g.z - o.z) >= 5_000) continue;
        tecrubeVer(p, puan);
        if (adimBak(p.kayit).obj === o.tur) hikayeIlerle(p, 'obj', su.kod);
    }
    kontratIlerleSistem(su, 'obj', o.tur, 1);
}

function hikayeIlerle(p: Pilot, t: Tetik, yer: string): void {
    const a = ADIMLAR[p.kayit.hikaye];
    if (!a || p.bot || a.t !== t || a.yer !== yer) return;
    p.kayit.hikaye++;
    for (const [tur, n] of a.oduller ?? []) parcaEkle(p.kayit, tur, n);
    // Labarna'ya yenilen Kapı'dan yeniden geçer: o adım tecrübe verseydi ölerek seviye atlanırdı
    if (a.kod !== 'abzu') tecrubeVer(p, hikayePuani(a.kod === ACILIS_SON || acilista(p.kayit.hikaye), p.kayit.seviye));
    if (a.kod === 'depo') yakitDegistir(p.kayit, 1_000);   // kaptanın çaldığı Öz
    if (a.kod === 'bekci') {
        if (!p.kayit.parcalar.some(q => q.tur === 'yildirim')) parcaEkle(p.kayit, 'yildirim', 1, { taslar: ['zincir'] });
        const ho = halkaOzellikleri(p.kayit.halkalar, p.kayit.takiliHalkalar);
        yakitAyarla(p.kayit, ho.kap);
    } else if (a.kod === 'ikinci_silah') {
        const ho = halkaOzellikleri(p.kayit.halkalar, p.kayit.takiliHalkalar);
        yakitAyarla(p.kayit, ho.kap);
    }
    if (p.egitim && acilista(p.kayit.hikaye)) {
        egitimBitir(p.egitim, EGITIM_BEKLE[a.kod] ?? 0);
        egitimIzgaraKontrol(p);
    } else if (!acilista(p.kayit.hikaye)) {
        p.egitim = undefined;
    }
    p.degisti = true;
    p.kaydet = true;
}

/** Rotanın Öz bedeli: her durak ayrı ödenir, toplam yola bağlıdır. */
function yolBedeli(bas: Sistem, yol: readonly Sistem[]): number {
    let once = bas, n = 0;
    for (const s of yol) { n += yakitBedeli(uzaklik(once, s)); once = s; }
    return n;
}
const yolSistemleri = (p: Pilot): Sistem[] => (p.yol ?? (p.sicrama ? [p.sicrama] : [])).map(k => sistemBul(k)).filter((s): s is Sistem => !!s);

/** Yolun kesilme olasılığı, geçilen her durakta: tehlike 1,2'nin altında yok, sonra her tehlike için bu kadar. */
const PUSU_SANS = 0.05, PUSU_ALT = 1.2;
/** Durakta pusu var mı. Zaman dilimi ve yıldızdan hesaplanır: birlikte sıçrayan parti aynı yerde durur. */
export const pusuVar = (s: Sistem, zaman: number): boolean =>
    !s.han && karis(s.tohum, Math.floor(zaman / 60), 0x9a5) / 4294967296 < PUSU_SANS * Math.max(0, s.tehlike - PUSU_ALT);
const pusuKodu = (s: Sistem) => `${s.kod}/pusu`;

/** Yolu kesenler: varış yerinde kendi balonunda bekleyen saldırgan grup. Partide ilk varan kurar. */
function pusuKur(e: Evren, su: SistemOdasi, p: Pilot, g: Gemi): void {
    const kod = pusuKodu(su.sistem);
    let b = su.bolgeler.get(kod);
    if (!b) {
        b = bolgeAc(e, su, { kod, ad: 'Pusu', tur: 'hikaye', x: Math.round(g.x), z: Math.round(g.z), localR: 3200, exR: 0, kutleR: 0, r: 420 }, 1, true);
        const sv = tehlikeSeviyesi(su.sistem.tehlike), n = kalabalik(sv).boy[1] + 1;
        for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2 + su.zar() * 0.4, r = 620 + su.zar() * 160;
            objDusmanDogur(b.dunya, i === 0 && sv >= 4 ? 'elit' : i % 3 === 0 ? 'avci' : 'suru', g.x + Math.cos(a) * r, g.z + Math.sin(a) * r, p.id);
        }
    }
    b.dunya.gemiler[p.id] = g;
    g.icBolge = kod;
    mesajSistem(su, `Yol kesildi: ${su.sistem.ad}. Saldırganları temizle ya da uzaklaş, sonra yola devam et.`);
}

function hazirlan(e: Evren, p: Pilot, hedef: string | null, gorulen = new Set<string>(), yol?: string[]): void {
    gorulen.add(p.id);
    if (p.yolda > 0 || p.olum >= 0) return;
    const su = e.sistemler[p.oda];
    const g = su?.gemiler[p.id];
    if (!su || !g || g.olu) return;

    if (hedef) {
        const hs = sistemBul(hedef);
        if (!hs || hs.kod === su.kod || g.rakip) return;
        if (aktifBolge(su, p)?.kod === pusuKodu(su.sistem) && kavgada(aktifBolge(su, p), g)) { mesajSistem(su, `${p.ad}: peşinde düşman varken sıçranmaz`); return; }
        const bedel = yolBedeli(su.sistem, (yol ?? [hedef]).map(k => sistemBul(k)!));
        if (p.kayit.yakit < bedel && !p.sonsuzOz) { mesajSistem(su, `${p.ad}: Öz yetmiyor (${bedel} gerek)`); return; }
    }
    p.yol = hedef ? yol : undefined;
    const onceki = p.sicrama;
    p.sicrama = hedef;
    g.sarj = hedef ? SICRAMA_HAZIRLIK : 0;
    if (hedef) g.saldiri = false;

    if (p.lider && p.parti !== null) {
        for (const f of Object.values(e.pilotlar)) {
            if (f.parti !== p.parti || gorulen.has(f.id) || !f.cevrimici || f.oda !== su.oda) continue;
            if (hedef ? f.sicrama !== hedef : f.sicrama === onceki) hazirlan(e, f, hedef, gorulen, yol);
        }
    }
}

function kalkis(e: Evren, p: Pilot, hedefSisKod: string): void {
    const su = e.sistemler[p.oda];
    let hs = sistemBul(hedefSisKod);
    if (!su || !hs || hs.kod === su.kod) { p.sicrama = null; return; }
    let yol = yolSistemleri(p);
    const kesen = yol.slice(0, -1).findIndex(s => pusuVar(s, e.zaman));
    if (kesen >= 0) { yol = yol.slice(0, kesen + 1); hs = yol[kesen]; }
    p.varis = kesen >= 0 ? 'pusu' : undefined;
    const bedel = p.sonsuzOz ? 0 : yolBedeli(su.sistem, yol);
    if (p.kayit.yakit < bedel) { p.sicrama = null; mesajSistem(su, `${p.ad}: Öz yetmiyor`); return; }

    yakitDegistir(p.kayit, -bedel);
    p.kayit.sicramaSayaci = (p.kayit.sicramaSayaci ?? 0) + yol.length;
    const ah = aktifHalka(p.kayit.halkalar, p.kayit.takiliHalkalar);
    if (ah) ah.superSarj = 0;
    p.superSarj = 0;
    const eskiG = su.gemiler[p.id];
    if (eskiG) { eskiG.hedef = null; eskiG.scGaz = 0; eskiG.hiz = 0; }
    mesajSistem(su, `${p.ad} ${hs.ad} sistemine sıçradı`);
    sistemdenCik(e, su, p);
    p.sistem = p.oda = hs.kod;
    p.yer = hs.kod;
    p.sicrama = null;
    p.yol = undefined;
    p.yolda = SICRAMA_YOLU;   // durak sayısı ne olursa olsun tek tünel
}

/** İstasyondan istasyona yolculuğun Kredi bedeli: yolun Öz'ü, kalkılan istasyonun yakıt fiyatıyla. */
export const seferBedeli = (a: Sistem, b: Sistem): number =>
    Math.ceil(uzaklik(a, b) / 100 * 1.5 * GK.YAKIT_FIYAT * seviyeKredi(tehlikeSeviyesi(a.tehlike)));

/** Sefer: yalnız yanaşılmış, çalışan istasyonlar arasında; Öz yakmaz, ganimet ve pusu yok. */
function seferYap(e: Evren, p: Pilot, kod: string): void {
    const su = e.sistemler[p.oda], hs = sistemBul(kod);
    if (!su || !p.hanIcinde || !hs || !acikHan(hs, isiklar(p.kayit)) || hs.kod === su.kod || p.sicrama) return;
    if (!Object.prototype.hasOwnProperty.call(p.kayit.istasyonlar ?? {}, hs.kod)) { mesajSistem(su, `${p.ad}: ${hs.ad} istasyonuna daha önce yanaşmadın`); return; }
    if (p.aranan > 0) { mesajSistem(su, `${p.ad}: aranırken sefere alınmazsın`); return; }
    const bedel = seferBedeli(su.sistem, hs);
    if (p.kayit.kredi < bedel) { mesajSistem(su, `${p.ad}: sefer ${bedel} Kredi`); return; }
    p.kayit.kredi -= bedel;
    p.degisti = p.kaydet = true;
    mesajSistem(su, `${p.ad} ${hs.ad} seferine bindi`);
    sistemdenCik(e, su, p);
    p.sistem = p.oda = p.yer = hs.kod;
    p.varis = 'sefer';
    p.yolda = SICRAMA_YOLU;
}

/** Sistemin dış sınırı: en dış gezegenin (ve aylarının) çekiminin ötesi, burun içeri. `sira`: birlikte gelenler yan yana. */
export function varisNoktasi(sys: StarSystem, sira = 0): { x: number; z: number; yon: number } {
    const p = sys.planets[sys.planets.length - 1], a = Math.atan2(p.pos.z, p.pos.x);
    const dis = p.orbit.radius + Math.max(p.kutleR, ...p.moons.map(m => m.orbit.radius + 3_000)) + 1_500, yan = (sira % 2 ? 1 : -1) * Math.ceil(sira / 2) * 180;
    const x = Math.round(Math.cos(a) * dis - Math.sin(a) * yan), z = Math.round(Math.sin(a) * dis + Math.cos(a) * yan);
    return { x, z, yon: Math.atan2(-x, -z) };
}

function hyperspaceVaris(e: Evren, p: Pilot): void {
    p.yolda = 0;
    const hs = sistemBul(p.sistem);
    if (!hs) { handaDog(e, p, false); return; }
    hikayeIlerle(p, 'varis', hs.kod);
    const varis = p.varis;
    p.varis = undefined;
    if (varis === 'sefer') { sistemeKoy(e, p, hs.kod); return; }
    const su = sistemAc(e, hs);
    const v = varisNoktasi(su.sys, Object.keys(su.gemiler).length);
    sistemeKoy(e, p, hs.kod, v.x, v.z, v.yon);
    const g = su.gemiler[p.id];
    if (g) {
        g.hiz = 0;
        g.hedef = null;
        g.scGaz = 0;
        g.scYon = g.yon;
        g.ftlGordu = false;
        if (ADIMLAR[p.kayit.hikaye].kod === 'isik') g.hedefPoi = HANLAR[0].kod;
    }
    mesajSistem(su, `${p.ad} ${hs.ad} sistemine vardı`);
    darbe(e, su, p);
    if (g && varis === 'pusu') pusuKur(e, su, p, g);
}

const DARBE_BEKLE = 10;

/** Halka darbesi: varışta ve hızlı uçuştan çıkışta kendiliğinden atar; keşfi, atlası ve yakındaki gizli yerleri açar. */
export function darbe(e: Evren, su: SistemOdasi, p: Pilot): boolean {
    const g = su.gemiler[p.id];
    if (!g || g.olu || g.darbeT > 0 || ozelMi(su)) return false;
    g.darbeT = DARBE_BEKLE;
    if (p.bot) { su.olaylar.push(['tarama', p.id, Math.round(g.x), Math.round(g.z)]); return true; }
    const goren = e.kesif.get(su.kod) ?? [];
    if (!goren.includes(p.ad)) { e.kesif.set(su.kod, [...goren, p.ad]); e.yeniKesif.push([su.kod, p.ad]); }
    if (atlasEkle(p.kayit, su.sistem.yildiz)) {
        p.degisti = true;
        p.kaydet = true;
        mesajSistem(su, `${p.ad}: yeni yıldız sınıfı (+${ATLAS_MADEN} ${MADENLER[KIMLIK[su.sistem.yildiz].maden].ad})`);
    }
    su.olaylar.push(['tarama', p.id, Math.round(g.x), Math.round(g.z)]);
    const taramaR = g.gemiId === 2 ? 180_000 : 90_000;
    let acilan = 0;
    if (karsilasmaAcik(p, su)) for (const o of su.objektifler) {
        const d = Math.hypot(o.x - g.x, o.z - g.z);
        if (o.gizli && d <= taramaR) { o.gizli = false; acilan++; }
        if (o.tur === 'iz_surme' && o.durum === 'bekliyor' && d <= 2_800) {
            o.gizli = false;
            mesajSistem(su, `${p.ad}: ${o.ad} yakında, yaklaşınca savaş başlar`);
        }
    }
    if (acilan > 0) mesajSistem(su, `Tarama ${acilan} gizli sinyal buldu`);
    return true;
}

/** Çekme ücreti: Kredi ve o istasyonda bir Öz'ün fiyatı (yetmeyen Kredi Öz'den tamamlanır). */
export interface Cekme { kredi: number; /** Bir Öz'ün oradaki fiyatı. */ fiyat: number }

/** (10 + 2 × dönüş yakıtı) Öz × istasyonun yakıt fiyatı × ölünen yerin seviye çarpanı: her uzaklıkta uçarak dönmekten pahalı. */
export function cekmeBedeli(olulen: Sistem, han: Sistem): Cekme {
    const fiyat = GK.YAKIT_FIYAT * seviyeKredi(tehlikeSeviyesi(han.tehlike));
    const oz = 10 + 2 * yakitBedeli(uzaklik(olulen, han));
    return { kredi: Math.ceil(oz * fiyat * seviyeKredi(tehlikeSeviyesi(olulen.tehlike))), fiyat };
}

/** Ücreti Krediden, yetmezse Öz'den alır; ikisi de yoksa çekici yine getirir. Alınanı döner. */
export function bedelAl(k: Kayit, c: Cekme): { kredi: number; oz: number } {
    const kredi = Math.min(k.kredi, c.kredi), oz = Math.min(Math.floor(k.yakit), Math.ceil((c.kredi - kredi) / c.fiyat));
    k.kredi -= kredi;
    if (oz > 0) yakitDegistir(k, -oz);
    return { kredi, oz: Math.max(0, oz) };
}

/** Şimdi ölürse ödeyeceği ücret (Kredi); başlangıçta yok. Açık uçan iki kat öder. */
function olumBedeli(p: Pilot, olulen: Sistem): Cekme | null {
    if (acilista(p.kayit.hikaye)) return null;
    const c = cekmeBedeli(olulen, sistemBul(p.kayit.han) ?? olulen);
    if (p.acikUcus && acikBolge(olulen)) c.kredi *= 2;
    return c;
}

/** Çekici ölen pilotu son istasyonuna getirir; hiçbir şey kaybolmaz, ücret alınır. `ucretli` değilse (yolda kaybolan) ücretsiz. */
/** Açılışta Bekçi'ye düşen pilot baştan başlamaz: Bekçi yerine döner ama yarası kalır, çağırdıkları dağılır. */
function bekciDinlensin(w: Dunya | undefined): void {
    const b = w?.dusmanlar.find(d => d.tur === 'bekci' && !d.olu);
    if (!w || !b) return;
    Object.assign(b, { uyuyor: true, saldirgan: false, ofke: null, x: b.evX, z: b.evZ });
    w.dusmanlar = [b];
    w.alanlar = []; w.mermiler = [];
}

function handaDog(e: Evren, p: Pilot, ucretli = true): void {
    const su = e.sistemler[p.oda];
    if (su) {
        sistemdenCik(e, su, p);
        const adim = ADIMLAR[p.kayit.hikaye].kod;
        if (ozelMi(su) && adim === 'taktik') su.bolgeler.delete(`${su.kod}/acilis`);
        // Muhafız onunla savaşan kalmayınca toparlanır: yarası, düşüp dönene kalmaz
        if (!ozelMi(su)) for (const [kod, b] of su.bolgeler) if (!Object.keys(b.dunya.gemiler).length && b.dunya.dusmanlar.some(d => d.tur === 'boss' && !d.olu && d.can < d.maxCan)) su.bolgeler.delete(kod);
        if (ozelMi(su) && adim === 'bekci') bekciDinlensin(su.bolgeler.get(`${su.kod}/cekirdek`)?.dunya);
        if (ozelMi(su) && (adim === 'damar' || adim === 'ekli' || adim === 'ikinci_silah')) su.bolgeler.delete(`${su.kod}/kusak`);
    }
    const acilis = acilista(p.kayit.hikaye);   // açılışta ölen aynı yerde uyanır; hediyesi, bağı ve adımı kalır
    const c = ucretli && su ? olumBedeli(p, su.sistem) : null, a = c ? bedelAl(p.kayit, c) : { kredi: 0, oz: 0 };
    const vuran = c && p.vuran && su && p.acikUcus && acikBolge(su.sistem) ? e.pilotlar[p.vuran] : undefined;
    if (vuran && a.kredi) { vuran.kayit.kredi += a.kredi; vuran.degisti = vuran.kaydet = true; }
    p.vuran = null;
    p.aranan = 0;
    p.kayit.aranan = 0;
    p.superSarj = 0;
    p.olum = -1;
    p.gemi = null;
    p.yapi = yapiOf(p.kayit);
    p.degisti = true;
    p.kaydet = true;
    sistemeKoy(e, p, p.kayit.han);
    const hanSu = e.sistemler[p.oda];
    const odenen = [a.kredi && `−${a.kredi} Kredi`, a.oz && `−${a.oz} Öz`].filter(Boolean).join(', ');
    if (hanSu && !acilis) mesajSistem(hanSu, `${p.ad} istasyona çekildi${odenen && ` (${odenen})`}`);
}

// ---------------------------------------------------------------- bağlantı

export function giris(e: Evren, id: string, ad: string, oku: () => Kayit): Pilot {
    let p = e.pilotlar[id];
    if (!p) {
        p = e.pilotlar[id] = yeniPilot(id, ad, oku());
        partiDonus(e.partiler, id);
        partiEsitle(e);
        sistemeKoy(e, p, p.kayit.han);
        return p;
    }
    takaslariKapat(e, id);   // ikinci sekme: pencere öbür sekmedeydi
    p.degisti = true;
    partiDonus(e.partiler, id);
    partiEsitle(e);
    if (p.cevrimici && e.sistemler[p.oda]?.gemiler[id]) return p;   // gemisi uzayda: olduğu gibi sürer
    p.cevrimici = true;
    if (p.yolda > 0) return p;
    const sis = sistemBul(p.sistem) ?? sistemBul(p.kayit.han)!;
    const su = sistemAc(e, sis, p.oda);
    su.katilimcilar[id] = p;
    if (p.gemi && p.gemiSistem === su.sistemNo && !p.gemi.olu) {
        gemiYapisi(p.gemi, p.yapi);
        su.gemiler[id] = p.gemi;
        p.gemi = null;
    } else {
        sistemeKoy(e, p, sis.kod);
    }
    return p;
}

const takaslariKapat = (e: Evren, id: string): void => { for (const t of e.takaslar) if (t.a === id || t.b === id) takasKapat(e, t); };

export function cikis(e: Evren, id: string): void {
    const p = e.pilotlar[id];
    if (!p) return;
    if (p.yolda > 0) hyperspaceVaris(e, p);
    kuyudanCik(e, p);   // maçtayken kopan istasyonunda uyanır
    const su = e.sistemler[p.oda];
    if (su?.gemiler[id]?.olu || p.olum >= 0) handaDog(e, p);

    p.cevrimici = false;
    p.sicrama = null;
    p.isaret = null;
    p.istek = null;
    if (p.hanIcinde) p.acikUcus = false;   // uzaydayken sayfayı yenilemek vurulmaktan kurtarmaz
    takaslariKapat(e, id);
    if (e.sistemler[p.oda]) yenenBitir(e.sistemler[p.oda], p);
    partiKopma(e.partiler, id, e.zaman);
    partiEsitle(e);

    const curSu = e.sistemler[p.oda];
    const g = curSu?.gemiler[id];
    if (curSu && g) {
        g.sarj = 0;
        g.scGaz = 0;
        p.gemi = g;
        p.gemiSistem = curSu.sistemNo;
        for (const b of curSu.bolgeler.values()) delete b.dunya.gemiler[id];
        delete curSu.gemiler[id];
    }
    if (p.hanIcinde) {   // uzaydaki pilot gemisiyle bellekte kalır; kaydı yine yazılır
        if (curSu) delete curSu.katilimcilar[id];
        delete e.pilotlar[id];
        e.cikanlar.push(p);
    }
}

// ---------------------------------------------------------------- adım (20 Hz)

// ---------------------------------------------------------------- kurtarma

/** Aynı yerde ayakta olan bir arkadaş var mı. */
const kurtaranVar = (su: SistemOdasi, p: Pilot): boolean =>
    Object.values(su.katilimcilar).some(q => q !== p && (!q.bot || q.bot.hal === 'kurtar') && q.cevrimici && q.yolda <= 0 && q.yer === p.yer && !!su.gemiler[q.id] && !su.gemiler[q.id].olu);

/** Düşen pilot: yanında biri durdukça sayaç dolar, dolunca aynı yerde kalkar. */
function kurtarmaAdimi(e: Evren, p: Pilot, dt: number): void {
    const su = e.sistemler[p.oda], g = su?.gemiler[p.id];
    if (!su || !g?.olu) return;
    const yakin = Object.values(su.katilimcilar).some(q => {
        const x = su.gemiler[q.id];
        return q !== p && q.cevrimici && x && !x.olu && x.hiz < 60 && Math.hypot(x.x - g.x, x.z - g.z) <= D.KURTARMA_R;
    });
    p.kurtar = Math.max(0, Math.min(1, p.kurtar + (yakin ? dt : -dt / 2) / D.KURTARMA_SURE));
    if (p.kurtar >= 1) {
        Object.assign(g, { olu: false, can: g.yapi.maxCan * D.KURTARMA_CAN, kalkan: 0, hiz: 0, hedef: null, scGaz: 0, kilit: null, saldiri: false, yara: undefined });
        p.olum = -1;
        p.kurtar = 0;
        mesajSistem(su, `${p.ad} yeniden ayakta`);
    } else if (p.olum > D.DOGUS_SURESI && !kurtaranVar(su, p)) p.olum = D.DOGUS_SURESI;   // kurtaracak kimse kalmadı
}

// ---------------------------------------------------------------- pilotlar arası

/** Varan pilot bu kadar sn vurulmaz ve vuramaz. */
const KORUMA_SN = 20;

/** Düşüren pilot saklanır: açık bölgede çekme ücretinin Kredi kısmı ona geçer. */
function dusuren(su: SistemOdasi, p: Pilot, g: Gemi): void {
    const vuran = g.sonVuran ? su.katilimcilar[g.sonVuran] : undefined;
    g.sonVuran = undefined;
    p.vuran = vuran?.id ?? null;
    if (vuran) mesajSistem(su, `${vuran.ad}, ${p.ad} gemisini düşürdü`);
}

/** Düelloya girebilir mi: uzayda, savaş hızında, bir gök cisminin yanında ve boşta. */
function duelloyaUygun(su: SistemOdasi, p: Pilot | undefined): p is Pilot {
    const g = p && su.gemiler[p.id], b = p && aktifBolge(su, p);
    return !!p && p.cevrimici && !!g && !g.olu && !g.rakip && !p.hanIcinde && !p.sicrama && p.yolda <= 0 && g.hiz <= SC.FTL_ESIK && g.scGaz <= 0.05 && !!b && !b.sahne
        && !b.dunya.dusmanlar.some(d => !d.olu && !d.gemi && !d.donus && d.ofke === p.id);   // peşinde düşman varken kaçış olmasın
}

function duelloIste(e: Evren, p: Pilot, id: string): void {
    const su = e.sistemler[p.oda], q = su?.katilimcilar[id], mesgul = (x: string) => su.duello.some(k => k.a === x || k.b === x);
    if (!su || q === p || !duelloyaUygun(su, p) || !duelloyaUygun(su, q) || q.yer !== p.yer || mesgul(p.id) || mesgul(q.id)) return;
    if (q.istek?.tur !== 'duello' || q.istek.id !== p.id) { p.istek = { tur: 'duello', id, sure: ISTEK_SN }; return; }
    p.istek = q.istek = null;
    su.duello.push({ a: q.id, b: p.id, yer: p.yer, geri: 3, d: null });
    mesajSistem(su, `${q.ad} ile ${p.ad} düello ediyor`);
}

function duelloAdimi(e: Evren, su: SistemOdasi, dt: number): void {
    su.duello = su.duello.filter(k => {
        const w = su.bolgeler.get(k.yer)?.dunya, a = su.katilimcilar[k.a], b = su.katilimcilar[k.b];
        if (!k.d) {
            if (!w || !duelloyaUygun(su, a) || !duelloyaUygun(su, b) || a.yer !== k.yer || b.yer !== k.yer) return false;
            if ((k.geri -= dt) <= 0) k.d = duelloKur(w, su.gemiler[k.a], su.gemiler[k.b]);
            return true;
        }
        if (!w) { duelloBitir(null, k.d); return false; }
        const son = duelloAdim(w, k.d, dt);
        if (!son) return true;
        mesajSistem(su, son === 'berabere' ? 'Düello berabere' : `${e.pilotlar[son]?.ad ?? ''} kazandı`);
        const g = son === 'berabere' ? null : su.gemiler[son];
        if (g) su.olaylar.push(['b', Math.round(g.x), Math.round(g.z), 120, ALAN_KODU.savusturma]);
        return false;
    });
}

// ---------------------------------------------------------------- takas

/** Takas yapabilir mi: açık handa yanaşık, buldukları güvende, Aranan değil. */
const takasaUygun = (p: Pilot | undefined): p is Pilot =>
    !!p && p.cevrimici && p.hanIcinde && p.yolda <= 0 && p.olum < 0 && !p.sicrama && p.aranan <= 0;

function takasGonder(e: Evren, t: Takas): void {
    const yan = (i: 0 | 1): TakasYani => {
        const p = e.pilotlar[i ? t.b : t.a], q = t.teklif[i];
        return { id: p.id, ad: p.ad, parcalar: p.kayit.parcalar.filter(x => q.parcalar.includes(x.id)), halkalar: p.kayit.halkalar.filter(x => q.halkalar.includes(x.id)), maden: q.maden, kredi: q.kredi, onay: t.onay[i] };
    };
    for (const i of [0, 1] as const) e.pilotlar[i ? t.b : t.a].takasPaketi = { t: 'takas', k: [yan(i), yan(i ? 0 : 1)], surum: t.surum, kilit: t.kilit };
}

function takasKapat(e: Evren, t: Takas): void {
    e.takaslar = e.takaslar.filter(q => q !== t);
    for (const id of [t.a, t.b]) if (e.pilotlar[id]) e.pilotlar[id].takasPaketi = { t: 'takas', k: null, surum: t.surum, kilit: 0 };
}

function takasAdimi(e: Evren, dt: number): void {
    for (const t of e.takaslar) {
        t.kilit = Math.max(0, t.kilit - dt);
        const a = e.pilotlar[t.a], b = e.pilotlar[t.b];
        if (!takasaUygun(a) || !takasaUygun(b) || a.oda !== b.oda) takasKapat(e, t);
    }
}

function takasNiyeti(e: Evren, p: Pilot, n: Extract<Niyet, { t: 'takas' }>): void {
    const t = e.takaslar.find(q => q.a === p.id || q.b === p.id), i = t?.a === p.id ? 0 : 1;
    if (n.is === 'iste') {
        const q = metin(n.id) ? e.pilotlar[n.id] : undefined;
        if (t || q === p || !takasaUygun(p) || !takasaUygun(q) || q.oda !== p.oda || e.takaslar.some(x => x.a === q.id || x.b === q.id)) return;
        if (q.istek?.tur !== 'takas' || q.istek.id !== p.id) { p.istek = { tur: 'takas', id: q.id, sure: ISTEK_SN }; return; }
        p.istek = q.istek = null;
        const yeni: Takas = { a: q.id, b: p.id, teklif: [bosTeklif(), bosTeklif()], onay: [false, false], surum: 1, kilit: 0 };
        e.takaslar.push(yeni);
        takasGonder(e, yeni);
        return;
    }
    if (!t) return;
    if (n.is === 'iptal') { takasKapat(e, t); return; }
    if (n.is === 'teklif') {
        if (!teklifGecerli(p.kayit, n.teklif)) return;
        const { parcalar, halkalar, maden, kredi } = n.teklif;
        t.teklif[i] = { parcalar: [...parcalar], halkalar: [...halkalar], maden: { ...maden }, kredi };
        t.onay = [false, false];
        t.surum++;
        t.kilit = TAKAS_KILIT;
        takasGonder(e, t);
        return;
    }
    if (n.is !== 'onay' || n.surum !== t.surum || t.kilit > 0) return;
    t.onay[i] = true;
    if (!t.onay[0] || !t.onay[1]) { takasGonder(e, t); return; }
    const a = e.pilotlar[t.a], b = e.pilotlar[t.b];
    if (takasaUygun(a) && takasaUygun(b) && takasUygula(a.kayit, b.kayit, t.teklif[0], t.teklif[1])) {
        for (const q of [a, b]) { q.degisti = true; q.kaydet = true; e.hemenYaz.push(q); }
        mesajSistem(e.sistemler[a.oda], `${a.ad} ile ${b.ad} takas yaptı`);
    }
    takasKapat(e, t);
}

export function evrenAdim(e: Evren, dt: number): void {
    const saniye = Math.floor(e.zaman);
    e.zaman += dt;
    piyasaAdim(e.piyasa, dt, e.zaman, e.zar);
    if (Math.floor(e.zaman) !== saniye) {
        partiSaniye(e.partiler, e.zaman);
        partiEsitle(e);
        for (const p of Object.values(e.pilotlar)) if (p.cevrimici && !p.bot) saniyede(e, p);
        kaptanlarSaniye(e);
    }
    // 1) Pilot sıçrama yolculuğu & ölüm sayaçları
    for (const p of Object.values(e.pilotlar)) {
        if (!p.cevrimici) continue;
        if (p.yolda > 0) {
            p.yolda -= dt;
            if (p.yolda <= 0) { hyperspaceVaris(e, p); p.koruma = KORUMA_SN; }
        } else if (p.olum >= 0) {
            p.olum = Math.max(0, p.olum - dt);
            if (!e.sistemler[p.oda]?.kuyu) kurtarmaAdimi(e, p, dt);
            if (p.olum === 0) { if (e.sistemler[p.oda]?.kuyu) kuyuDog(e, p); else handaDog(e, p); }
        }
        if (p.istek && (p.istek.sure -= dt) <= 0) p.istek = null;
        if (p.koruma > 0) p.koruma -= dt;
        if (p.seri && (p.seri.t -= dt) <= 0) p.seri = undefined;
    }
    takasAdimi(e, dt);

    // 2) Her aktif yıldız sistemi (tek kesintisiz harita + tembel balonlar)
    for (const su of Object.values(e.sistemler)) {
        const aktifPilotlar = Object.values(su.katilimcilar).filter(p => p.cevrimici && p.yolda <= 0 && p.olum < 0);
        aktifPilotlar.sort((a, b) => (b.lider ? 1 : 0) - (a.lider ? 1 : 0));
        const insanlar = aktifPilotlar.filter(p => !p.bot);
        const yoldaGelen = Object.values(e.pilotlar).some(p => p.cevrimici && p.yolda > 0 && p.oda === su.oda);
        if (!insanlar.length && !yoldaGelen) {
            su.bos += dt;
            if (su.bos >= YER_OMRU) delete e.sistemler[su.oda];
            continue;
        }
        su.bos = 0;
        su.t += dt;
        sistemKonumlari(su.sys, su.t);

        // Sistemdeki POI listesi (+ aktif pilotların bu sistemdeki hikâye hedefleri); özel odada sahne yerleri + uzaktaki gök cisimleri (seyrek basit düşmanlar)
        const poiList: ScPoi[] = su.kuyu ? [kuyuPoi(su)] : ozelMi(su)
            ? (() => {
                const ac = acilisNoktasi(su.sys), kv = kervanNoktasi(su.sys);
                return sistemPoiListesi(su.sys, su.sistem, null).filter(q =>
                    (q.tur === 'gezegen' || q.tur === 'ay')
                    && Math.hypot(q.x - ac.x, q.z - ac.z) > 6_000
                    && Math.hypot(q.x - kv.x, q.z - kv.z) > 6_000
                );
            })()
            : sistemPoiListesi(su.sys, su.sistem, null);
        if (!ozelMi(su)) {
            const eklenenHikaye = new Set<string>();
            for (const p of insanlar) {
                const hk = aktifHikayeKodu(p);
                if (!hk || eklenenHikaye.has(hk)) continue;
                const hy = hikayeYeri(hk);
                if (hy && hy.sistem === su.kod) {
                    eklenenHikaye.add(hk);
                    const pos = hikayeKonumu(su.sys, hk);
                    poiList.push({ kod: hk, ad: hy.ad, tur: 'hikaye', x: pos.x, z: pos.z, localR: 4200, exR: 0, kutleR: 6500, r: 600 });
                }
            }
            const avPoi = hanAvPoi(su);
            if (avPoi) poiList.push(avPoi);
        } else if (!su.kuyu) for (const p of aktifPilotlar) {
            const ac = acilisNoktasi(su.sys);
            poiList.push({ kod: `${su.kod}/acilis`, ad: 'Dış Enkaz', tur: 'hikaye', x: ac.x, z: ac.z, localR: 4_200, exR: 0, kutleR: 0, r: 600, sahip: p.id });
            if (p.kayit.hikaye >= adimNo('harita') && p.kayit.hikaye <= adimNo('damar')) {
                const ks = kusakNoktasi(su.sys);
                poiList.push({ kod: `${su.kod}/kusak`, ad: 'Kızıl Asteroit Kuşağı', tur: 'kusak', x: ks.x, z: ks.z, localR: 4_800, exR: 0, kutleR: 0, r: 550, sahip: p.id });
            }
            if (p.kayit.hikaye >= adimNo('cekirdek') && p.kayit.hikaye <= adimNo('ikinci_silah')) {
                const ck = cekirdekNoktasi(su.sys);
                poiList.push({ kod: `${su.kod}/cekirdek`, ad: 'Kırık Çekirdek', tur: 'hikaye', x: ck.x, z: ck.z, localR: 3_400, exR: 0, kutleR: 0, r: 600, sahip: p.id });
            }
        }
        const poiByKod = new Map(poiList.map(q => [q.kod, q])), kuyu = kuyular(su.sys, su.sistem);

        // Mevcut balonları gök cisimlerinin çok yavaş yörünge kaymasıyla birlikte kaydır
        for (const b of su.bolgeler.values()) {
            const poi = poiByKod.get(b.kod);
            if (poi) {
                const dx = poi.x - b.sonX, dz = poi.z - b.sonZ;
                if (dx !== 0 || dz !== 0) {
                    dunyaKaydir(b.dunya, dx, dz);
                    for (const q of b.sahne?.dekor ?? []) { q.x += dx; q.z += dz; }
                    b.sonX = poi.x; b.sonZ = poi.z;
                }
            }
        }

        // Her pilotun kesintisiz uçuş, Öz, han yanaşma, korona ve balon bağlamasını güncelle
        const hanAcik = istasyonAcik(su) && !!su.sys.hanPos;
        for (const p of aktifPilotlar) {
            const g = su.gemiler[p.id];
            if (!g) continue;
            if (g.olu && su.kuyu) { kuyuOldu(e, su, p, g); continue; }
            if (g.olu && p.bot) { kaptanOldu(e, su, p, g); continue; }
            if (g.olu) {
                if (!p.bot) p.kayit.istatistik.dusme = (p.kayit.istatistik.dusme ?? 0) + 1;
                p.olum = kurtaranVar(su, p) ? D.KURTARMA_SN : D.DOGUS_SURESI;
                dusuren(su, p, g);
                p.kurtar = 0;
                p.sicrama = null;
                continue;
            }


            if (su.kuyu) {
                if (p.bot) kuyuDusun(e, su, p, g, dt);
                g.acik = su.kuyu.faz === 'mac' && p.koruma <= 0;
            }
            const sahnede = !p.bot || !!su.kuyu || kaptanAdim(e, su, p, g, poiList, dt);
            if (p.bot && su.gemiler[p.id] !== g) continue;   // ayrıldı
            g.suclu = !p.bot && p.aranan > 0;

            // Saldırı hedefi (burun kilidi için)
            const curBolge = aktifBolge(su, p);
            const bak = g.saldiri && g.kilit !== null && curBolge
                ? (curBolge.dunya.dusmanlar.find(d => d.id === g.kilit && !d.olu) ?? null)
                : null;

            // Faz 3: Halka & Gemi V yeteneği sayaçları + hız/kütleçekim çarpanları
            const ho = halkaOzellikleri(p.kayit.halkalar, p.kayit.takiliHalkalar);
            gemiHalkaSenkron(p, g);
            if (g.vCd > 0) g.vCd = Math.max(0, g.vCd - dt);
            if (g.vPencere > 0) g.vPencere = g.vPencere > dt + 1e-9 ? g.vPencere - dt : 0;
            if (g.vSure > 0) {
                g.vSure = Math.max(0, g.vSure - dt);
                if (g.vSure <= 0 && g.gemiId === 1) g.vAktif = false;
            }
            if (g.sahteIz) {
                g.sahteIz.kalan -= dt;
                if (g.sahteIz.kalan <= 0) g.sahteIz = null;
            }
            if (g.halkaMontajT > 0) {
                g.halkaMontajT = Math.max(0, g.halkaMontajT - dt);
                g.hedef = g.surus = null; g.scGaz = g.seyir = 0; g.hiz = 0; g.saldiri = false;
            }
            // Burç Siper Çapası (Bastion): gemi sabitlenir (hiz = 0)
            const sabit = (g.gemiId === 4 && g.vAktif) || g.halkaMontajT > 0 || su.kuyu?.faz === 'geri' || su.kuyu?.faz === 'bitti';
            const sakaHiz = (g.gemiId === 1 && g.vSure > 0 ? 1.2 : 1) * (1 - KUYU.YAVAS * (g.yuk ?? 0));
            const oncekiHizC = g.hizCarpani;
            if (sabit) { g.hedef = null; g.scGaz = g.seyir = 0; g.hiz = 0; }
            else g.hizCarpani = oncekiHizC * sakaHiz * ((g.bagliT ?? 0) > 0 ? 0.55 : 1);
            g.anlikHiz = g.yapi.hiz * g.hizCarpani;

            g.kavga = su.kuyu || (g.hiz <= SC.FTL_ESIK && kavgada(curBolge, g)) ? 1 : 0;   // hızlanmış gemi geri çekilmez
            if (g.kavga) g.scGaz = g.seyir = 0;   // kavgada Shift ve seyir işlemez
            if (!sabit) {
                const hk = aktifHikayeKodu(p), hy = hk ? poiByKod.get(hk) : undefined;
                const hp = g.hedefPoi ? poiByKod.get(g.hedefPoi) ?? pilotPoiListesi(su, p).find(q => q.kod === g.hedefPoi) : undefined;
                ucusAdimi(hy ? kuyular(su.sys, su.sistem, hy) : kuyu, g, dt, { ...ucusCarpani(p.kayit), kavga: !!g.kavga, hedef: hp ? { x: hp.x, z: hp.z, r: varisR(hp) } : null, bak });
            }
            g.hizCarpani = oncekiHizC;

            // Sistem içi Hızlı Uçuş Öz yakmaz ve Öz bitince durmaz; Aşırı Yük Halkası tam gazda yine ısınır.
            // Halka darbesi: 1c üstüne çıkıp hızlı uçuştan inince (en çok 10 sn'de bir) kendiliğinden atar.
            if (g.darbeT > 0) g.darbeT = Math.max(0, g.darbeT - dt);
            if (g.hiz >= UC.ISIK) g.ftlGordu = true;
            else if (g.ftlGordu && g.hiz <= SC.FTL_ESIK) { g.ftlGordu = false; darbe(e, su, p); }
            if (ho.isiUretir && g.hiz > UC.ISIK) g.isi = Math.min(100, g.isi + 10 * dt);
            const hizOran = Math.max(0, Math.min(1, (g.hiz - SC.FTL_ESIK) / Math.max(1, UC.V_MAX * ho.scHiz - SC.FTL_ESIK)));
            const hamImza = ho.imza + g.scGaz * 42 + hizOran * 28;
            g.imza = Math.min(100, Math.round(g.gemiId === 2 ? hamImza * 0.5 : hamImza));
            gemiHalkaSenkron(p, g);

            // Hızlı uçuşta hedef bırakılır; itki sürerken yalnız ateş susar (dunya.ts)
            if (g.hiz > SC.FTL_ESIK) {
                g.saldiri = false;
                g.kilit = null;
            }

            // Han otomatik yanaşma & güvenli alan çıkışı
            if (hanAcik && su.sys.hanPos) {
                const dh = Math.hypot(g.x - su.sys.hanPos.x, g.z - su.sys.hanPos.z);
                if (dh <= SC.HAN_YANAS_R && g.hiz <= SC.FTL_ESIK) {
                    if (p.bot) { p.hanIcinde = true; g.can = g.yapi.maxCan; g.kalkan = g.yapi.maxKalkan; }
                    else if (!p.hanIcinde) {
                        yanas(e, su, p);
                        // Hızlı uçuştan gelen çemberin kenarında kalmaz: istasyona süzülür
                        if (!g.hedef && dh > 900) {
                            const h = su.sys.hanPos;
                            g.hedef = { x: h.x + (g.x - h.x) / dh * 560, z: h.z + (g.z - h.z) / dh * 560 };
                        }
                    }
                    g.saldiri = false;
                    g.kilit = null;
                } else if (dh > SC.HAN_CIKIS_R) {
                    if (p.hanIcinde) {
                        p.hanIcinde = false;
                        p.tuccar = null;
                        p.degisti = true;
                    }
                }
            }

            // Yıldız koronası: aşırı yavaş Öz dolumu (0,06/sn) + korona ısısı + 20 sn avcılar
            const ds = Math.hypot(g.x - su.sys.star.pos.x, g.z - su.sys.star.pos.z);
            const korHo = halkaOzellikleri(p.kayit.halkalar, p.kayit.takiliHalkalar);
            if (ds <= su.sys.star.koronaR && g.hiz <= SC.FTL_ESIK) {
                if (korHo.dolu < korHo.kap) {
                    yakitDegistir(p.kayit, GK.YAKIT_DOLUM * dt);
                }
                g.isi = Math.min(100, g.isi + D.KORONA_ISI_HIZ * dt);
                if (g.isi >= 100 && !g.olumsuz && !g.rakip) {
                    const sb = su.bolgeler.get(yildizKodu(su.sistem));
                    if (sb) {
                        g.can -= D.KORONA_ISI_HASAR * dt;
                        if (g.can <= 0) gemiOldu(sb.dunya, g);
                    } else {
                        g.can -= D.KORONA_ISI_HASAR * dt;
                        if (g.can <= 0) { g.olu = true; g.can = 0; }
                    }
                }
                const sb = su.bolgeler.get(yildizKodu(su.sistem));
                if (sb && korHo.dolu < korHo.kap) {
                    sb.sezme += dt;
                    if (sb.sezme >= GK.YAKIT_SEZME) { sb.sezme -= GK.YAKIT_SEZME; sezenGrup(sb.dunya, g); }
                }
            } else if (g.isi > 0) {
                g.isi = Math.max(0, g.isi - D.KORONA_ISI_SOGUMA * dt);
            }

            // Yakınında oyuncu olmayan kaptan balona girmez: yalnız uçar, çevresinde hiçbir şey hesaplanmaz
            if (!sahnede) {
                if (g.icBolge) { for (const b of su.bolgeler.values()) delete b.dunya.gemiler[p.id]; g.icBolge = null; }
                g.can = Math.min(g.yapi.maxCan, g.can + g.yapi.maxCan * 0.04 * dt);
                g.kalkan = Math.min(g.yapi.maxKalkan, g.kalkan + g.yapi.maxKalkan * 0.08 * dt);
                p.yer = su.kod;
                continue;
            }

            // Tembel yakınlık balonlarına kesintisiz bağla / ayır (tek aktif balon kuralı: çift tik ve hedef silinmesi yok)
            let enYakinKod: string | null = null;
            let enYakinD = Infinity;
            let enYakinSahip = false;
            for (const poi of poiList) {
                if (poi.sahip && poi.sahip !== p.id) continue;
                const d = Math.hypot(g.x - poi.x, g.z - poi.z);
                if (d <= SC.WAKE_R) bolgeAc(e, su, poi, poi.sahip ? 1 : Math.max(1, insanlar.length), !!poi.sahip);
                // Açık hanın çıkış çemberinin dışı av sahasıdır: han orada artık "bulunulan yer" sayılmaz
                if (hanAcik && poi.tur === 'han' && d > SC.HAN_CIKIS_R) continue;
                const ic = d < Math.max(poi.localR * 1.35, SC.WAKE_R);
                const sahipMi = poi.sahip === p.id;
                if (ic && ((sahipMi && !enYakinSahip) || (sahipMi === enYakinSahip && d < enYakinD))) {
                    enYakinD = d;
                    enYakinKod = poi.kod;
                    enYakinSahip = sahipMi;
                }
            }
            for (const b of su.bolgeler.values()) {
                if (poiByKod.has(b.kod) || (b.sahip && b.sahip !== p.id)) continue;
                const d = Math.hypot(g.x - b.sonX, g.z - b.sonZ);
                if (d <= 3200 && d < enYakinD) {
                    enYakinD = d;
                    enYakinKod = b.kod;
                }
            }
            if (p.parti !== null) {
                for (const u of partiOdada(su, p)) {
                    if (u === p) break;
                    const ub = su.gemiler[u.id]?.icBolge, b = ub ? su.bolgeler.get(ub) : undefined;
                    const upoi = ub ? poiByKod.get(ub) : undefined;
                    if (b && Math.hypot(g.x - b.sonX, g.z - b.sonZ) <= (upoi ? Math.max(upoi.localR * 1.35, SC.WAKE_R) : 3200)) { enYakinKod = ub!; break; }
                }
            }
            if (enYakinKod && !su.bolgeler.has(enYakinKod) && poiByKod.has(enYakinKod)) {
                bolgeAc(e, su, poiByKod.get(enYakinKod)!, Math.max(1, insanlar.length));
            }
            for (const b of su.bolgeler.values()) {
                if (b.kod === enYakinKod) b.dunya.gemiler[p.id] = g;
                else if (b.dunya.gemiler[p.id]) delete b.dunya.gemiler[p.id];
            }
            g.icBolge = enYakinKod;
            // Varılan hedef rotadan kalkar (yavaşlamış ve yerin/boş uzay hedefinin içinde)
            const varisPoi = g.hedefPoi && g.hiz <= SC.FTL_ESIK && !g.scGaz ? poiByKod.get(g.hedefPoi) ?? pilotPoiListesi(su, p).find(q => q.kod === g.hedefPoi) : undefined;
            if (varisPoi && Math.hypot(g.x - varisPoi.x, g.z - varisPoi.z) <= Math.max(varisR(varisPoi) + 120, Math.min(2_400, varisPoi.localR * 0.6))) g.hedefPoi = null;
            p.yer = enYakinKod ?? su.kod;

            // Hiçbir balonda değilken (açık uzay) kalkan/can yenilenmesi yine işlesin
            if (!aktifBolge(su, p)) {
                if (g.kalkanBekle > 0) g.kalkanBekle -= dt;
                else {
                    if (g.kalkan < g.yapi.maxKalkan) g.kalkan = Math.min(g.yapi.maxKalkan, g.kalkan + g.yapi.maxKalkan * D.KALKAN_DOLUM * dt);
                    if (g.can < g.yapi.maxCan) g.can = Math.min(g.yapi.maxCan, g.can + g.yapi.yenileme * dt);
                }
                for (const s of g.yapi.silahlar) g.cd[s.pid] = Math.max(0, (g.cd[s.pid] ?? 0) - dt);
            }

            // PoE 2 eğitim saati: bekleme bitince aktif olur; Bölge 3 hız barı (1c geç + yavaşla) burada izlenir
            if (p.egitim) {
                egitimAdim(p.egitim, dt);
                if (p.egitim.durum === 'aktif' && ADIMLAR[p.kayit.hikaye]?.kod === 'hiz_bari') {
                    if (g.hiz >= UC.ISIK) p.egitim.bayrak |= EG_BAYRAK.ftlGecti;
                    if ((p.egitim.bayrak & EG_BAYRAK.ftlGecti) && g.hiz <= SC.FTL_ESIK) hikayeIlerle(p, 'ders', 'hiz_bari');
                }
            }

            // Yıldızlar arası Hyperspace şarjı
            if (p.sicrama) {
                g.sarj = Math.max(0, g.sarj - dt);
                if (g.sarj <= 0) kalkis(e, p, p.sicrama);
            }
            if (p.aranan > 0) {
                p.aranan = Math.max(0, p.aranan - dt);
                p.kayit.aranan = Math.ceil(p.aranan);
            }
            if (g.superSarj === 1) {
                p.superSarj = 1;
                const ah = aktifHalka(p.kayit.halkalar, p.kayit.takiliHalkalar);
                if (ah) ah.superSarj = 1;
            }
        }

        // 6 Yaratıcı Sistem İçi Objektif adımı (hareketli kervan/ödül avı + etkileşimler + dalgalar)
        if (su.kuyu) { kuyuAdim(e, su, dt); if (e.sistemler[su.oda] !== su) continue; }
        else objektiflerAdim(e, su, insanlar.filter(p => karsilasmaAcik(p, su)), dt);

        duelloAdimi(e, su, dt);
        const acik = acikBolge(su.sistem) || !!su.kuyu;
        if (acik && !su.kuyu) for (const p of aktifPilotlar) {
            const g = su.gemiler[p.id];
            if (g && !p.bot) { g.acik = p.acikUcus && p.koruma <= 0; if (!g.pvpT) g.tayfa = p.parti !== null ? `parti:${p.parti}` : p.id; }
        }
        // YALNIZCA içinde pilot bulunan balonları simüle et (uyuyan balonlar 0 CPU!)
        for (const [kod, b] of su.bolgeler) {
            yenenAdim(su, b, dt);
            if (Object.keys(b.dunya.gemiler).length === 0) {
                b.bos += dt;
                if (b.bos >= YER_OMRU) su.bolgeler.delete(kod);
                continue;
            }
            b.bos = 0;
            if (acik || Object.values(b.dunya.gemiler).some(g => g.bot)) golgeEsitle(b.dunya);
            adim(b.dunya, dt, true);
            kazancIsle(e, su, b);
            for (const d of b.dunya.damarlar) {
                const maske = damarMaskesi(d), yeni = maske & ~d.yazilan, ne = `damar/${kod}`;
                if (yeni && !ozelMi(su)) { bitenYaz(e, su.sistem, ne, bitenMi(e, su.sistem, ne) | yeni); d.yazilan = maske; }
                if (d.zincir > d.sayilan) {
                    if (d.zincir >= 5 && d.sayilan < 5) kontratIlerleSistem(su, 'damar', undefined);
                    d.sayilan = d.zincir;
                    gorevIlerle(su, 'damar', d.zincir);
                }
                // Hikâye: zinciri kuran ya da kuşağı bitiren geçer; boş kuşak yarım saat dolmadığı için kimse beklemez
                for (const id of Object.keys(b.dunya.gemiler)) {
                    const p = su.katilimcilar[id], z = p && !p.bot ? ADIMLAR[p.kayit.hikaye].zincir : undefined;
                    if (z && (d.zincir >= z || maske === DAMAR_BITTI)) { hikayeIlerle(p, 'obj', su.kod); yakitDegistir(p.kayit, 20); }
                }
                if (d.bol && su.sinyal?.tur === 'damar' && (d.zincir >= 7 || maske === DAMAR_BITTI)) {
                    if (d.zincir >= 7) for (const id of Object.keys(b.dunya.gemiler)) if (su.katilimcilar[id]) yakitDegistir(su.katilimcilar[id].kayit, 10);
                    sinyalBitir(e, su);
                }
            }
            const sahip = b.sahip ? su.katilimcilar[b.sahip] : undefined;
            const sahipAdim = sahip ? ADIMLAR[sahip.kayit.hikaye] : undefined;
            const tetik = b.sahne ? sahneAdim(b.sahne, b.dunya, sahipAdim?.kod ?? '', dt, sahip?.egitim) : null;
            if (tetik && sahip && sahipAdim) {
                hikayeIlerle(sahip, tetik, sahipAdim.yer);
                if (b.sahne!.ad === 'cekirdek' && tetik === 'temizle') su.gemiler[sahip.id].hedefPoi = null;
            }
            if (b.sahne && !b.sahip) yerIsi(e, su, b, dt);
            if (b.sahne && b.dunya.faz === 'sandik') b.yenen ??= new Map(Object.keys(b.dunya.gemiler).map(id => [id, GANIMET_SURESI]));
            // Boss öldükten sonra gelen arkadaş takılmaz: yerde ganimet kalmayınca sahne boss'uyla yeniden kurulur
            if (b.sahne && b.dunya.faz === 'bitti' && !b.yenen?.size && !b.dunya.dusenler.length && Object.keys(b.dunya.gemiler).some(id => {
                const a = ADIMLAR[su.katilimcilar[id]?.kayit.hikaye ?? 0];
                return a.t === 'yen' && a.yer === kod;
            })) su.bolgeler.delete(kod);
        }
    }
}

/** Ortak hikâye yeri: en geride kalan pilotun adımı oynanır, biten adım onu bitiren herkeste geçer. */
function yerIsi(e: Evren, su: SistemOdasi, b: Bolge, dt: number): void {
    const l = Object.keys(b.dunya.gemiler).map(id => su.katilimcilar[id]).filter(p => p && !p.bot && ADIMLAR[p.kayit.hikaye].yer === b.kod);
    if (!l.length) { b.sahne!.hk = undefined; return; }
    const a = ADIMLAR[Math.min(...l.map(p => p.kayit.hikaye))];
    const biten = yerAdim(b.sahne!, b.dunya, a.kod, a.t, dt, l.map(p => p.id));
    for (const p of l) if (biten.includes(p.id)) {
        hikayeIlerle(p, a.t, b.kod);
        if (a.kod === 'kopus') firlat(e, su, p);
    }
}

/** Tünelle bir sisteme götürür; `sefer` istasyona yanaşık bırakır. */
function tasi(e: Evren, su: SistemOdasi, p: Pilot, kod: string, varis?: 'sefer'): void {
    sistemdenCik(e, su, p);
    p.sistem = p.oda = p.yer = kod;
    p.varis = varis;
    p.yolda = SICRAMA_YOLU;
    p.olum = -1;
    p.degisti = p.kaydet = true;
}

/** Final: merkez patlar, içindeki herkes Hatra'ya savrulur. */
function firlat(e: Evren, su: SistemOdasi, p: Pilot): void {
    p.kayit.han = 'Hatun Han';
    tasi(e, su, p, p.kayit.han, 'sefer');
}

/** Karar verildi: sonucu o an olur. */
function kararVer(e: Evren, su: SistemOdasi, p: Pilot, kod: string): void {
    const a = ADIMLAR[p.kayit.hikaye], g = su.gemiler[p.id], k = p.kayit;
    if (a.t !== 'sec' || !g || g.olu || !a.secenek!.some(s => s.kod === kod)) return;
    if (a.yer.includes('/') ? !su.bolgeler.get(a.yer)?.dunya.gemiler[p.id] : !(p.hanIcinde && su.kod === a.yer)) return;
    k.karar[a.kod] = kod;
    const odul = seviyeKredi(tehlikeSeviyesi(su.sistem.tehlike));
    if (a.kod === 'taraf' && hanedanVarMi(kod) && k.gemi !== HANEDANLAR[kod].gemi) {
        k.gemi = HANEDANLAR[kod].gemi;
        g.vAktif = false; g.vCd = 0; g.vDurus = 0;
        yapiYenile(e, p);
    } else if (a.kod === 'multeci') { if (kod === 'ver') yakitDegistir(k, -k.yakit / 2); else k.kredi += Math.round(250 * odul); }
    else if (a.kod === 'yuk_kimin' && kod === 'hanedan') k.kredi += Math.round(400 * odul);
    hikayeIlerle(p, 'sec', a.yer);
    if (a.kod === 'abzu') tasi(e, su, p, 'KL-90-5');
}

/** İstasyon bu pilota açıldı: yanaşılır, düşen orada uyanır, sefer uğrar. Üçüncüde Eridu da uyanır; oraya bir depo yetmez, seferle gidilir. */
function isikYaz(p: Pilot, kod: string): void {
    const l = [...new Set([...isiklar(p.kayit), kod])];
    if (l.length >= ISIK_GEREK && !l.includes('Alara Han')) l.push('Alara Han');
    p.kayit.karar.isiklar = l.join(',');
    for (const q of l) istasyonKaydiAl(p.kayit, q);
    const a = ADIMLAR[p.kayit.hikaye];
    if (a.t === 'yak' && l.length >= ISIK_GEREK) hikayeIlerle(p, 'yak', a.yer);
}

/** Düşmüş istasyonun muhafızı yenildi: ışıklar yanar, oradaki herkesin deposu dolar. */
function isikYak(su: SistemOdasi, w: Dunya): void {
    for (const id of Object.keys(w.gemiler)) {
        const p = su.katilimcilar[id];
        if (!p || p.bot) continue;
        yakitDegistir(p.kayit, 1_000);
        isikYaz(p, su.kod);
        p.degisti = p.kaydet = true;
    }
    w.olaylar.push(['t', 'isik_yandi']);
}

/** Hikâye boss'u yenildi: adım, pilot yerdeki parçalarını toplayınca geçer. Giden, ölen ya da oyalanan da takılmaz. */
const GANIMET_SURESI = 30;
function yenenAdim(su: SistemOdasi, b: Bolge, dt: number): void {
    for (const [id, kalan] of b.yenen ?? []) {
        const p = su.katilimcilar[id];
        if (p && kalan > dt && b.dunya.gemiler[id] && b.dunya.dusenler.some(q => q.sahip === id)) { b.yenen!.set(id, kalan - dt); continue; }
        b.yenen!.delete(id);
        if (p) hikayeIlerle(p, 'yen', b.kod);
    }
}
/** Sistemden ayrılan pilot beklemez: adımı hemen geçer. */
function yenenBitir(su: SistemOdasi, p: Pilot): void {
    for (const b of su.bolgeler.values()) if (b.yenen?.delete(p.id)) hikayeIlerle(p, 'yen', b.kod);
}

export function pilotListesi(e: Evren): PilotSatiri[] {
    return Object.values(e.pilotlar).filter(p => p.cevrimici && !p.bot).map(p => [
        p.id, p.ad, p.yer, p.yolda > 0 ? 1 : 0, p.parti, p.isaret,
    ]);
}

function duelloDurumu(e: Evren, p: Pilot): Gx['du'] {
    const su = e.sistemler[p.oda], k = su?.duello.find(q => q.a === p.id || q.b === p.id), g = su?.gemiler[p.id];
    if (!k || !g) return undefined;
    return { r: k.a === p.id ? k.b : k.a, s: Math.ceil(k.d?.kalan ?? D.DUELLO_SURE), g: k.d ? 0 : Math.max(1, Math.ceil(k.geri)), x: Math.round(k.d?.x ?? g.x), z: Math.round(k.d?.z ?? g.z) };
}

/** Bu pilottan istekte bulunanlar, türüne göre. */
function istekler(e: Evren, p: Pilot): Gx['ist'] {
    const l = Object.values(e.pilotlar).filter(q => q.cevrimici && q.istek?.id === p.id);
    if (!l.length) return undefined;
    const out: Partial<Record<IstekTur, string[]>> = {};
    for (const q of l) (out[q.istek!.tur] ??= []).push(q.id);
    return out;
}

function partiSatirlari(e: Evren, p: Pilot): PartiSatiri[] | undefined {
    if (p.parti === null) return undefined;
    const pr = partiBul(e.partiler, p.id);
    if (!pr) return undefined;
    return pr.uye.map((uid): PartiSatiri => {
        const u = e.pilotlar[uid];
        if (!u || !u.cevrimici) return [uid, u?.ad ?? uid, 0, 0, 0, u?.sistem ?? '', u?.yer ?? '', 0, 0];
        const ug = e.sistemler[u.oda]?.gemiler[uid];
        const dur: 0 | 1 | 2 | 3 = u.yolda > 0 ? 3 : (u.olum >= 0 || ug?.olu) ? 2 : 1;
        const can = ug && ug.yapi.maxCan > 0 ? Math.round(ug.can / ug.yapi.maxCan * 100) : 0;
        const kal = ug && ug.yapi.maxKalkan > 0 ? Math.round(ug.kalkan / ug.yapi.maxKalkan * 100) : 0;
        return [uid, u.ad, dur, dur === 1 ? can : 0, dur === 1 ? kal : 0, u.sistem, u.yer, Math.round(ug?.x ?? 0), Math.round(ug?.z ?? 0)];
    });
}

export function galaksiDurumu(e: Evren, p: Pilot): Gx {
    const g = e.sistemler[p.oda]?.gemiler[p.id];
    const ho = halkaOzellikleri(p.kayit.halkalar, p.kayit.takiliHalkalar);
    const ss: 0 | 1 = p.superSarj || ho.superSarj ? 1 : 0;
    return {
        hd: p.sicrama,
        // p.yolda > 0 iken asla 0'a yuvarlanmasın: istemci gemi doğmadan 1 tick erken çıkış yapmasın!
        yd: p.yolda > 0 ? Math.max(0.1, Math.round(p.yolda * 10) / 10) : 0,
        dg: Math.round(p.olum * 10) / 10,
        ol: g?.olu ? enCokYara(g) : undefined,
        bd: e.sistemler[p.oda]?.kuyu ? 0 : olumBedeli(p, e.sistemler[p.oda]?.sistem ?? sistemBul(p.sistem) ?? HANLAR[0])?.kredi,
        pt: partiSatirlari(e, p),
        yk: Math.round(ho.dolu * 10) / 10,
        sr: p.seri && p.seri.n >= 3 ? [p.seri.n, Math.round(p.seri.t / SERI_SN * 100) / 100] : undefined,
        gd: (g?.olumsuz ? 1 : 0) | ((g?.hizCarpani ?? 1) > 1 ? 2 : 0) | (p.sonsuzOz ? 4 : 0) || undefined,
        hkap: ho.kap,
        hmz: ho.menzil * (ss ? 2 : 1),
        imza: g ? g.imza : ho.imza,
        hn: p.hanIcinde ? 1 : 0,
        ar: Math.ceil(p.aranan),
        ss,
        ist: istekler(e, p),
        du: duelloDurumu(e, p),
    };
}

/** Koru (Eskort): yağmacı baskınını başlatır, temizleyince ödül. `lider`: baskıncıların liderinin en az rengi. */
function kervanKoru(su: SistemOdasi, b: Bolge, o: ObjektifDurum, p: Pilot, lider: 0 | 2 = 0): void {
    o.korsan = false;
    o.durum = 'aktif';
    o.sure = 35;
    const l = [0, 1, 2].map(k => objDusmanDogur(b.dunya, k === 0 ? 'kalkanli' : 'avci', o.x + (k - 1) * 260, o.z + 280, p.id));
    if (lider) liderYap(b.dunya, l, lider);
    mesajSistem(su, lider ? 'Konvoy kuşatma altında. Saldıranları temizle.' : `${p.ad} konvoyu koruyor. Saldıranları temizle.`);
}

/** Objektiflerin sunucu tarafı 20 Hz mantığı (tek kesintisiz haritada). */
function objektiflerAdim(e: Evren, su: SistemOdasi, pilotlar: Pilot[], dt: number): void {
    const sv = tehlikeSeviyesi(su.sistem.tehlike);
    const krediBaz = 450 * seviyeKredi(sv);
    const bolgeGetir = (o: ObjektifDurum): Bolge => {
        const mevcut = su.bolgeler.get(o.id);
        if (mevcut) return mevcut;
        const poi: ScPoi = {
            kod: o.id, ad: o.ad, tur: 'hikaye',
            x: Math.round(o.x), z: Math.round(o.z), localR: 3200, exR: 0, kutleR: 0, r: 420,
        };
        return bolgeAc(e, su, poi, Math.max(1, pilotlar.length), true);
    };

    const objPilotaBagla = (b: Bolge, p: Pilot, g: Gemi): void => {
        for (const x of su.bolgeler.values()) {
            if (x !== b && x.dunya.gemiler[p.id]) delete x.dunya.gemiler[p.id];
        }
        b.dunya.gemiler[p.id] = g;
        g.icBolge = b.kod;
        p.yer = b.kod;
    };

    const sakin = su.sistem.tehlike <= 2;
    for (const o of su.objektifler) {
        if (o.durum === 'tamam' || o.durum === 'basarisiz') {
            if (!o.yazildi) {
                o.yazildi = true;
                bitenYaz(e, su.sistem, o.tur);
                if (o.sinyal) {
                    // Kurtarılan kervan başka bir yıldızın madeninden verir (Oniks taşımaz)
                    const l = MADEN_TURLERI.filter(m => m !== 'oniks' && m !== sistemMadeni(su.sistem).tur), m = l[karis(su.sistem.tohum, su.sinyal?.dilim ?? 0, 0x6a1) % l.length];
                    if (o.tur === 'kervan' && o.durum === 'tamam' && !o.korsan) for (const id of Object.keys(su.bolgeler.get(o.id)?.dunya.gemiler ?? {})) if (su.katilimcilar[id]) madenVer(su.katilimcilar[id], m, 15);
                    sinyalBitir(e, su);
                }
            }
            // İşi bu olan pilot başaramadıysa, yerinden uzaklaşınca yeniden kurulur
            if (o.durum === 'basarisiz' && !Object.keys(su.bolgeler.get(o.id)?.dunya.gemiler ?? {}).length) for (const p of pilotlar) if (!p.bot && buradakiIsler(su, p).some(is => is.tur === 'obj' && is.obj === o.tur)) { gorevKur(e, su, p); break; }
            continue;
        }
        hareketliObjAdimi(o, su.sys, dt, sakin);

        // Yaklaşan pilotlar gizli sinyali doğal olarak keşfeder (12.000 br)
        let yakinPilot: { p: Pilot; g: Gemi; d: number } | null = null;
        for (const p of pilotlar) {
            const g = su.gemiler[p.id];
            if (!g || g.olu) continue;
            const d = Math.hypot(g.x - o.x, g.z - o.z);
            if (o.gizli && d < 12_000) {
                o.gizli = false;
                mesajSistem(su, `Yeni sinyal tespit edildi: ${o.ad}`);
            }
            if (!yakinPilot || d < yakinPilot.d) yakinPilot = { p, g, d };
        }
        if (!yakinPilot) continue;

        // 2. Kervan Baskını: Koru (Eskort) vs Bas (Korsanlık) — düğme ile seçilir; Yardım Çağrısı'nda yaklaşınca başlar
        if (o.tur === 'kervan' && o.sinyal && o.durum === 'bekliyor' && yakinPilot.d < 1600 && yakinPilot.g.hiz <= SC.FTL_ESIK) kervanKoru(su, bolgeGetir(o), o, yakinPilot.p, 2);
        if (o.tur === 'kervan' && o.durum === 'aktif' && !o.korsan) {
            const b = bolgeGetir(o);
            objPilotaBagla(b, yakinPilot.p, yakinPilot.g);
            o.sure = Math.max(0, o.sure - dt);
            o.ilerleme = Math.min(1, 1 - o.sure / 35);
            const yagmaciVar = b.dunya.dusmanlar.some(d => !d.olu && !d.gemi && Math.hypot(d.x - o.x, d.z - o.z) < 1600);
            if (!yagmaciVar || o.sure <= 0) {
                o.durum = 'tamam';
                const oz = 1.6 + su.zar();
                objGanimetBirak(b.dunya, o.x, o.z, krediBaz * 1.5, 1, false, false, oz);
                karsilasmaBitti(su, o);
                mesajSistem(su, `Konvoy güvende. Koruma ödülü (+${oz.toFixed(1)} Öz)`);
            }
        }

        // 3. Dev Kruvazör Enkazı: yaklaşınca jeneratörlerin muhafızları uyanır; muhafızı ayaktayken düğüm patlatılamaz
        if (o.tur === 'kruvazor' && o.sure <= 0) {
            if (o.durum === 'bekliyor' && yakinPilot.d < 1_100 && yakinPilot.g.hiz <= SC.FTL_ESIK) {
                o.durum = 'aktif';
                const b = bolgeGetir(o);
                objPilotaBagla(b, yakinPilot.p, yakinPilot.g);
                for (const j of o.dugumler) {
                    if (j.tur !== 'jenerator') continue;
                    objDusmanDogur(b.dunya, 'kalkanli', j.x + 120, j.z + 60, yakinPilot.p.id);
                    objDusmanDogur(b.dunya, 'avci', j.x - 110, j.z + 90, yakinPilot.p.id);
                }
                mesajSistem(su, 'Enkazın muhafızları uyandı. Jeneratörlere giden yolu aç.');
            }
            const w = su.bolgeler.get(o.id)?.dunya;
            for (const j of o.dugumler) j.etiket = w?.dusmanlar.some(q => !q.olu && !q.gemi && Math.hypot(q.x - j.x, q.z - j.z) < DUGUM_KORUMA) ? 'koru' : undefined;
        }
        // Çekirdek kırılınca 20 sn erime geri sayımı + 950 br ölümcül şok dalgası
        if (o.tur === 'kruvazor' && o.durum === 'aktif' && o.sure > 0) {
            o.sure -= dt;
            o.ilerleme = Math.max(0, Math.min(1, 1 - o.sure / 20));
            if (o.sure <= 0) {
                o.durum = 'tamam';
                o.sure = 0;
                const b = bolgeGetir(o);
                su.olaylar.push(['b', Math.round(o.x), Math.round(o.z), 950, ALAN_KODU.boss]);
                for (const p of pilotlar) {
                    const g = su.gemiler[p.id];
                    if (!g || g.olu) continue;
                    if (Math.hypot(g.x - o.x, g.z - o.z) <= 950) {
                        gemiyeHasar(b.dunya, g.id, Math.round(g.yapi.maxCan * 0.85), -1, undefined, 'patlama');
                        mesajSistem(su, `${p.ad} kruvazörün patlamasına yakalandı`);
                    }
                }
                mesajSistem(su, 'Kruvazörün çekirdeği patladı');
            }
        }

        // 4. Çöküş Yarığı (PoE Breach): 280 br başlar, her kesim +38 br genişletir & çarpanı büyütür; yoksa -18 br/sn daralır
        if (o.tur === 'yarik') {
            if (o.durum === 'bekliyor' && yakinPilot.d < 240 && yakinPilot.g.hiz <= SC.FTL_ESIK) {
                o.durum = 'aktif';
                o.sure = o.sinyal ? 60 : 45;
                o.yarikR = 280;
                o.carpan = o.sinyal ? 2 : 1;
                o.icT = 0;
                const b = bolgeGetir(o);
                o.sonKesilen = b.dunya.toplamKesilen;
                objPilotaBagla(b, yakinPilot.p, yakinPilot.g);
                for (let k = 0; k < 3; k++) {
                    const a = (k / 3) * Math.PI * 2;
                    objDusmanDogur(b.dunya, k === 0 ? 'avci' : 'suru', o.x + Math.cos(a) * 190, o.z + Math.sin(a) * 190, yakinPilot.p.id);
                }
                mesajSistem(su, 'Yarık açıldı. İçinde kestiğin her düşman yarığı ve ödülü büyütür');
            } else if (o.durum === 'aktif') {
                const b = bolgeGetir(o);
                objPilotaBagla(b, yakinPilot.p, yakinPilot.g);
                o.sure -= dt;
                // Yarık balonunda kesilen düşmanlar (tick sırasından bağımsız toplamKesilen farkı) yarığı genişletir!
                const kesim = Math.max(0, b.dunya.toplamKesilen - (o.sonKesilen ?? 0));
                o.sonKesilen = b.dunya.toplamKesilen;
                if (kesim > 0) {
                    o.yarikR = Math.min(1150, o.yarikR + kesim * 38);
                    o.carpan = Math.min(4.0, Math.round((o.carpan + kesim * 0.25) * 100) / 100);
                } else {
                    o.yarikR = Math.max(0, o.yarikR - 18 * dt);
                }
                o.ilerleme = Math.min(1, 1 - Math.max(0, o.sure) / (o.sinyal ? 60 : 45));
                o.icT += dt;
                if (o.icT >= 4.5) {
                    o.icT = 0;
                    const a = su.zar() * Math.PI * 2;
                    const tur = o.carpan >= 2.5 ? 'elit' : o.carpan >= 1.6 ? 'kalkanli' : 'avci';
                    const r = Math.max(120, o.yarikR * 0.65);
                    objDusmanDogur(b.dunya, tur, o.x + Math.cos(a) * r, o.z + Math.sin(a) * r, yakinPilot.p.id);
                    objDusmanDogur(b.dunya, 'suru', o.x - Math.cos(a) * r, o.z - Math.sin(a) * r, yakinPilot.p.id);
                }
                const icerde = pilotlar.some(p => {
                    const g = su.gemiler[p.id];
                    return g && !g.olu && Math.hypot(g.x - o.x, g.z - o.z) <= o.yarikR + 180;
                });
                if (o.yarikR < 120 || (!icerde && o.ilerleme > 0.12)) {
                    o.durum = 'tamam';
                    const oz = Math.min(5, o.carpan * 1.1);
                    objGanimetBirak(b.dunya, o.x, o.z, Math.round(krediBaz * o.carpan), Math.max(1, Math.floor(o.carpan)), o.carpan >= 2.5, o.carpan >= 3, oz);
                    karsilasmaBitti(su, o);
                    mesajSistem(su, `Çöküş Yarığı ×${o.carpan.toFixed(1)} çarpanla kapandı (+${oz.toFixed(1)} Öz)`);
                } else if (o.sure <= 0) {
                    o.durum = 'tamam';
                    o.carpan = 4.0;
                    objDusmanDogur(b.dunya, 'elit', o.x + 180, o.z, yakinPilot.p.id);
                    const oz = 4.5 + su.zar() * 1.5;
                    objGanimetBirak(b.dunya, o.x, o.z, Math.round(krediBaz * 4), 3, true, true, oz);
                    for (const pp of pilotlar) madenVer(pp, 'oniks', ASIRI_ONIKS);
                    karsilasmaBitti(su, o);
                    mesajSistem(su, `Çöküş Yarığı zirvesi (×4.0)! Yarık ganimeti, +${ASIRI_ONIKS} Oniks, +${oz.toFixed(1)} Öz`);
                }
            }
        }

        // 5. Halka Arenası (PoE Ultimatum): 1..5 tur · Tur sonu güvenli durak: Çık & Al vs Sonraki Tur (×2)
        if (o.tur === 'arena') {
            if (o.durum === 'bekliyor' && yakinPilot.d < 520 && yakinPilot.g.hiz <= SC.FTL_ESIK) {
                o.durum = 'aktif';
                o.turNo = 1;
                o.carpan = 1;
                o.havuzKredi = Math.round(krediBaz * 0.9);
                o.havuzParca = 1;
                o.ilerleme = 0.2;
                const b = bolgeGetir(o);
                objPilotaBagla(b, yakinPilot.p, yakinPilot.g);
                for (let k = 0; k < 3; k++) {
                    const a = (k / 3) * Math.PI * 2;
                    objDusmanDogur(b.dunya, k === 0 ? 'avci' : 'suru', o.x + Math.cos(a) * 340, o.z + Math.sin(a) * 340, yakinPilot.p.id);
                }
                mesajSistem(su, 'Arena 1. tur. Halkanın içinde kal, dalgayı temizle');
            } else if (o.durum === 'aktif') {
                const b = bolgeGetir(o);
                objPilotaBagla(b, yakinPilot.p, yakinPilot.g);
                const icerde = pilotlar.some(p => {
                    const g = su.gemiler[p.id];
                    return g && !g.olu && Math.hypot(g.x - o.x, g.z - o.z) <= o.yarikR + 200;
                });
                if (!icerde) {
                    o.durum = 'basarisiz';
                    mesajSistem(su, 'Arenadan çıktın, biriken ödül gitti');
                } else {
                    const kalanDusman = b.dunya.dusmanlar.some(d => !d.olu && !d.gemi && Math.hypot(d.x - o.x, d.z - o.z) <= o.yarikR + 400);
                    if (!kalanDusman) {
                        const tur = o.turNo ?? 1;
                        if (tur >= 5) {
                            o.durum = 'tamam';
                            const oz = 5.0;
                            objGanimetBirak(b.dunya, o.x, o.z, o.havuzKredi ?? Math.round(krediBaz * 5), o.havuzParca ?? 5, true, true, oz);
                            for (const pp of pilotlar) madenVer(pp, 'oniks', ASIRI_ONIKS);
                            karsilasmaBitti(su, o);
                            mesajSistem(su, `Arena bitti. Büyük ödül ve +${ASIRI_ONIKS} Oniks`);
                        } else {
                            o.durum = 'durak';
                            mesajSistem(su, `Arena ${tur}. tur temiz. Ganimeti al ya da iki katına oyna`);
                        }
                    }
                }
            }
        }

        // Terk edilmiş yapı: sürüsü ölür, yanında üç saniye durulur, kaydı çalar ve yıldızın madeni alınır
        if (o.tur === 'yapi' && yakinPilot.g.hiz <= SC.FTL_ESIK) {
            if (o.durum === 'bekliyor' && yakinPilot.d < 1_100) {
                o.durum = 'aktif';
                const b = bolgeGetir(o), ozel = KIMLIK[su.sistem.yildiz].dusman.filter(t => dusmanAcik(t, sv));
                objPilotaBagla(b, yakinPilot.p, yakinPilot.g);
                for (let i = 0, n = 4 + Math.floor(sv / 2); i < n; i++) {
                    const a = (i / n) * Math.PI * 2 + su.zar();
                    objDusmanDogur(b.dunya, i === 0 && ozel.length ? ozel[Math.floor(su.zar() * ozel.length)] : i % 3 === 1 ? 'avci' : 'suru', o.x + Math.cos(a) * 330, o.z + Math.sin(a) * 330, yakinPilot.p.id);
                }
            } else if (o.durum === 'aktif') {
                const b = bolgeGetir(o);
                objPilotaBagla(b, yakinPilot.p, yakinPilot.g);
                const surude = b.dunya.dusmanlar.some(d => !d.olu && !d.gemi && !d.uyuyor && Math.hypot(d.x - o.x, d.z - o.z) < 1_300);
                o.ilerleme = surude ? 0 : 1;
                o.sure = surude || yakinPilot.d > 360 ? 0 : o.sure + dt;
                if (o.sure >= 3) {
                    o.durum = 'tamam';
                    const tur = sistemYapisi(su.sistem)!, m = sistemMadeni(su.sistem).tur;
                    for (const p of pilotlar) if (Math.hypot(su.gemiler[p.id].x - o.x, su.gemiler[p.id].z - o.z) < 1_600) { madenVer(p, m, YAPI_MADEN); su.olaylar.push(['kayit', p.id, YAPI_ADI[tur], yapiKaydi(su.sistem, tur)]); }
                    karsilasmaBitti(su, o);
                }
            }
        }

        // 6a. Sinyal Kulesi Kuşatması: 60 sn 3 yönlü kuşatma · kule canını koru!
        if (o.tur === 'kule' && yakinPilot.d < 1200) {
            const b = bolgeGetir(o);
            objPilotaBagla(b, yakinPilot.p, yakinPilot.g);
            const kule = o.dugumler[0];
            if (o.durum === 'bekliyor' && yakinPilot.d < 300 && yakinPilot.g.hiz <= SC.FTL_ESIK) {
                o.durum = 'aktif';
                o.sure = 60;
                o.icT = 0;
                for (let k = 0; k < 3; k++) {
                    const a = (k / 3) * Math.PI * 2;
                    objDusmanDogur(b.dunya, k === 0 ? 'kalkanli' : 'avci', o.x + Math.cos(a) * 520, o.z + Math.sin(a) * 520, yakinPilot.p.id);
                }
                mesajSistem(su, 'Kule saldırı altında. 60 saniye ayakta tut');
            } else if (o.durum === 'aktif' && kule) {
                o.sure -= dt;
                o.ilerleme = Math.min(1, 1 - Math.max(0, o.sure) / 60);
                // Kuleye yaklaşan düşmanlar kule gövdesine hasar verir
                for (const d of b.dunya.dusmanlar) {
                    if (d.olu || d.gemi || Math.hypot(d.x - o.x, d.z - o.z) > 280) continue;
                    kule.can = Math.max(0, kule.can - d.hasar * 0.45 * dt);
                }
                o.icT += dt;
                if (o.icT >= 11 && o.sure > 5) {
                    o.icT = 0;
                    for (let k = 0; k < 3; k++) {
                        const a = (k / 3) * Math.PI * 2 + su.zar() * 0.4;
                        const tur = k === 0 ? 'topcu' : k === 1 && dusmanAcik('mayinci', b.dunya.seviye) ? 'mayinci' : 'avci';
                        objDusmanDogur(b.dunya, tur, o.x + Math.cos(a) * 540, o.z + Math.sin(a) * 540, yakinPilot.p.id);
                    }
                }
                if (kule.can <= 0) {
                    o.durum = 'basarisiz';
                    kule.aktif = false;
                    mesajSistem(su, 'Sinyal Kulesi yıkıldı');
                } else if (o.sure <= 0) {
                    o.durum = 'tamam';
                    objGanimetBirak(b.dunya, o.x, o.z, krediBaz * 2.1, 2, true, false, 2.5);
                    karsilasmaBitti(su, o);
                    mesajSistem(su, 'Sinyal Kulesi ayakta kaldı. +2,5 Öz ve parça');
                }
            }
        }

        // 6b. İz Sürme: Adlı Elit avı (yaklaşınca veya Tab taramasıyla ortaya çıkar)
        if (o.tur === 'iz_surme') {
            if (o.durum === 'bekliyor' && yakinPilot.d < 700 && yakinPilot.g.hiz <= SC.FTL_ESIK) {
                o.durum = 'aktif';
                const b = bolgeGetir(o);
                objPilotaBagla(b, yakinPilot.p, yakinPilot.g);
                const hedef = objDusmanDogur(b.dunya, 'elit', o.x + 140, o.z, yakinPilot.p.id);
                hedef.maxCan *= 1.8; hedef.can = hedef.maxCan;
                objDusmanDogur(b.dunya, 'kalkanli', o.x - 160, o.z + 120, yakinPilot.p.id);
                objDusmanDogur(b.dunya, dusmanAcik('baglayici', b.dunya.seviye) ? 'baglayici' : 'avci', o.x - 160, o.z - 120, yakinPilot.p.id);
                o.hedefDusmanId = hedef.id;
                mesajSistem(su, `${o.ad} seni gördü, muhafızlarıyla saldırıyor`);
            } else if (o.durum === 'aktif' && o.hedefDusmanId !== undefined) {
                const b = su.bolgeler.get(o.id);
                const yasiyor = b?.dunya.dusmanlar.some(d => d.id === o.hedefDusmanId && !d.olu);
                if (!yasiyor && b) {
                    o.durum = 'tamam';
                    const oz = 2.6 + su.zar() * 1.4;
                    objGanimetBirak(b.dunya, o.x, o.z, krediBaz * 2.2, 2, true, true, oz);
                    madenVer(yakinPilot.p, sistemMadeni(su.sistem).tur, 6);
                    // Garantili yeni Sinyal Kaydı düşür (yer varsa)
                    const kayitlar = yakinPilot.p.kayit.kontratlar ?? (yakinPilot.p.kayit.kontratlar = []);
                    if (kayitlar.length < MAX_AKTIF_KONTRAT) {
                        const yeni = sinyalKaydiDusur(e, su);
                        if (yeni) {
                            kayitlar.push(yeni);
                            mesajSistem(su, `Yeni sinyal kaydı: ${yeni.baslik}`);
                        }
                    }
                    yakinPilot.p.degisti = true;
                    karsilasmaBitti(su, o);
                    mesajSistem(su, `${o.ad} etkisizleştirildi! (+${oz.toFixed(1)} Öz, 6 ${MADENLER[sistemMadeni(su.sistem).tur].ad})`);
                }
            }
        }
    }
}

// ---------------------------------------------------------------- niyetler

const sayi = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
/** Takas ve düello isteği bu kadar sn geçerli. */
const ISTEK_SN = 15, PARTI_ISTEK_SN = 30;
/** Bir yolculukta en çok bu kadar durak (en dar Halkayla bir uçtan öbür uca sığar). */
const YOL_EN_COK = 120;
const metin = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length < 60;

export function evrenNiyet(e: Evren, id: string, n: Niyet): void {
    const p = e.pilotlar[id];
    const atlaMi = !!n && typeof n === 'object' && n.t === 'ders' && n.ne === 'atla';
    if (!p || !p.cevrimici || !n || typeof n !== 'object' || (p.yolda > 0 && !atlaMi)) return;

    const su = e.sistemler[p.oda];
    const g = su?.gemiler[id];

    switch (n.t) {
        case 'ders': {
            const kod = ADIMLAR[p.kayit.hikaye]?.kod;
            const aktif = !p.egitim || p.egitim.durum === 'aktif';
            if (n.ne === 'kamera' && aktif) hikayeIlerle(p, 'ders', 'kamera');
            else if (n.ne === 'dondur' && p.egitim) p.egitim.dondurdu = true;
            else if (n.ne === 'gemiKapat' && kod === 'izgara' && aktif && p.egitim) {
                const gerek = EG_BAYRAK.kalkan | EG_BAYRAK.motor | EG_BAYRAK.bagla;
                if ((p.egitim.bayrak & gerek) === gerek) hikayeIlerle(p, 'ders', 'izgara');
            } else if (n.ne === 'tabAc' && kod === 'harita' && aktif && p.egitim) p.egitim.bayrak |= EG_BAYRAK.tabAc;
            else if (n.ne === 'tabZoom' && kod === 'harita' && aktif && p.egitim) p.egitim.bayrak |= EG_BAYRAK.tabZoom;
            else if (n.ne === 'atla' && acilista(p.kayit.hikaye)) {
                acilisOdulleriTamamla(p.kayit);
                p.kayit.hikaye = adimNo(ACILIS_SON) + 1;
                p.kayit.han = HANLAR[0].kod;
                p.egitim = undefined;
                p.sicrama = null;
                p.yolda = 0;
                p.olum = -1;
                p.gemi = null;
                p.yapi = yapiOf(p.kayit);
                p.degisti = p.kaydet = true;
                if (su) sistemdenCik(e, su, p);
                sistemeKoy(e, p, HANLAR[0].kod);
            }
            return;
        }
        case 'sicra': {
            if (p.olum >= 0) return;
            if (n.kod === null) { hazirlan(e, p, null); return; }
            if (acilista(p.kayit.hikaye) && (ADIMLAR[p.kayit.hikaye].kod !== 'sicrama' || p.egitim?.durum === 'bekle' || n.kod !== HANLAR[0].kod)) return;
            const h = yerCoz(n.kod);
            if (!h || !su || h.sistem.kod === su.kod || h.yer.sira !== 0) return;
            if (n.kod === 'PT-25-1' && p.kayit.hikaye > adimNo('cokus')) { mesajSistem(su, `${p.ad}: PT-25-1 çöktü, orada artık bir yıldız yok`); return; }
            const ho = halkaOzellikleri(p.kayit.halkalar, p.kayit.takiliHalkalar);
            const menzil = ho.menzil * (p.superSarj || ho.superSarj ? 2 : 1);
            // Rota: her durak bir öncekinin menzilinde olmalı; aşırı yük yalnız ilk sıçramayı uzatır
            const kodlar = Array.isArray(n.yol) && n.yol.length ? n.yol : [h.sistem.kod];
            if (kodlar.length > YOL_EN_COK || kodlar[kodlar.length - 1] !== h.sistem.kod) return;
            let once = su.sistem;
            for (const [i, k] of kodlar.entries()) {
                const s = metin(k) ? sistemBul(k) : null;
                if (!s || s.kod === once.kod) return;
                const uzak = uzaklik(once, s), m = i ? ho.menzil : menzil;
                if (uzak > m) { mesajSistem(su, `${p.ad}: Halkanın menzili yetmiyor (${Math.round(uzak)} / ${m} ışık yılı)`); return; }
                once = s;
            }
            hazirlan(e, p, h.sistem.kod, undefined, kodlar);
            return;
        }
        case 'sefer': {
            if (metin(n.kod)) seferYap(e, p, n.kod);
            return;
        }
        case 'parti': {
            if (n.is === 'ayril') { partiCikar(e.partiler, p.id); partiEsitle(e); return; }
            if (typeof n.id !== 'string' || !Object.prototype.hasOwnProperty.call(e.pilotlar, n.id)) return;
            const q = e.pilotlar[n.id];
            if (!q || q === p) return;
            if (n.is === 'davet') {
                if (!q.cevrimici || acilista(p.kayit.hikaye) || acilista(q.kayit.hikaye)) return;
                if (q.istek?.tur === 'parti' && q.istek.id === p.id) {
                    if (p.parti !== null) return;
                    q.istek = p.istek = null;
                    partiKat(e.partiler, q.id, p.id);
                    partiEsitle(e);
                    return;
                }
                if (q.parti !== null) return;
                if (p.parti !== null) {
                    const pr = partiBul(e.partiler, p.id);
                    if (!p.lider || !pr || pr.uye.length >= PARTI_EN_COK) return;
                }
                p.istek = { tur: 'parti', id: q.id, sure: PARTI_ISTEK_SN };
            } else if (n.is === 'red') {
                if (q.istek?.tur === 'parti' && q.istek.id === p.id) q.istek = null;
            } else if (n.is === 'at') {
                if (!p.lider || p.parti === null || q.parti !== p.parti) return;
                partiCikar(e.partiler, q.id);
                partiEsitle(e);
            } else if (n.is === 'lider') {
                if (!p.lider || p.parti === null || q.parti !== p.parti || !q.cevrimici) return;
                const pr = partiBul(e.partiler, p.id);
                if (pr) { partiLider(pr, q.id); partiEsitle(e); }
            }
            return;
        }
        case 'isaret': {
            if (n.kod === null) { p.isaret = null; return; }
            if (!metin(n.kod)) return;
            const gecerli = !!sistemBul(n.kod) || !!yerCoz(n.kod) || (!!sistemBul(sistemKodu(n.kod)) && olayTuru(n.kod) !== null);
            if (gecerli) p.isaret = n.kod;
            return;
        }
        case 'dikkat':
            if (!su || !g || !sayi(n.x) || !sayi(n.z) || Math.hypot(n.x - g.x, n.z - g.z) > 4_000 || e.zaman - p.dikkatler[0] < 1) return;
            p.dikkatler = [p.dikkatler[1], e.zaman];
            su.olaylar.push(['i', p.id, Math.round(n.x), Math.round(n.z)]);
            return;
        case 'vazgec':
            if (p.olum > 0) { p.olum = 0; p.kurtar = 0; }
            return;
        case 'takas': takasNiyeti(e, p, n); return;
        case 'duello': if (metin(n.id)) duelloIste(e, p, n.id); return;
        case 'acikUcus':
            if (p.hanIcinde) { p.acikUcus = n.ac === true; p.madenPay = 0; }
            return;
        case 'imha': {
            if (p.olum >= 0 || p.hanIcinde || !su || !g || g.olu || su.kuyu) return;
            const b = aktifBolge(su, p);
            if (b) gemiOldu(b.dunya, g);
            else { g.olu = true; g.can = 0; g.kalkan = 0; g.scGaz = 0; g.hiz = 0; }
            mesajSistem(su, `${p.ad}: acil imha tetiklendi`);
            return;
        }
        case 'gaz': {
            if (!su || !g || g.olu) return;
            if (n.hedef === null) g.hedefPoi = null;
            else if (metin(n.hedef) && pilotPoiListesi(su, p).some(q => q.kod === n.hedef)) g.hedefPoi = n.hedef;
            if (typeof n.seyir === 'boolean') {
                g.seyir = n.seyir ? 1 : 0;
                g.scGaz = g.seyir;
                if (n.seyir) g.hedef = null;
            } else if (typeof n.itki === 'boolean') { g.scGaz = n.itki ? 1 : 0; g.seyir = 0; }
            return;
        }
        case 'kefaret': {
            if (!su || !p.hanIcinde || p.aranan <= 0) return;
            const bedel = Math.max(300, Math.round(p.aranan * 1.5));
            if (p.kayit.kredi < bedel) { mesajSistem(su, `Ceza bedeli yetmiyor: ${bedel} Kredi gerek`); return; }
            p.kayit.kredi -= bedel;
            p.aranan = 0;
            yanas(e, su, p);
            mesajSistem(su, `${p.ad} cezayı ödedi (−${bedel} Kredi), artık aranmıyor`);
            return;
        }
        case 'karaborsaAl': {
            if (!su || !g || g.olu || !metin(n.objId) || !sayi(n.i)) return;
            const o = su.objektifler.find(x => x.id === n.objId && x.tur === 'karaborsa');
            if (!o || !o.karaborsa || Math.hypot(g.x - o.x, g.z - o.z) > 950) return;
            const satir = o.karaborsa[Math.floor(n.i)];
            if (!satir || satir.alindi || p.kayit.kredi < satir.fiyat) return;
            p.kayit.kredi -= satir.fiyat;
            satir.alindi = true;
            if (satir.tur !== 'halka' && turVarMi(satir.tur)) {
                parcaEkle(p.kayit, satir.tur, satir.n, { zar: su.zar });
            } else if (satir.halkaTur && halkaTurVarMi(satir.halkaTur)) {
                halkaEkle(p.kayit, satir.halkaTur);
            }
            p.degisti = true;
            mesajSistem(su, `${p.ad} Kara Borsa'dan ${satir.ad} aldı`);
            return;
        }
        case 'gemiV': {
            if (!su || !g || g.olu || g.halkaMontajT > 0) return;
            if (g.gemiId === 1) {
                // Saka — Harmonik Darbe (18 sn CD: 3 sn +%20 hız + kalkan bekleme sıfırla)
                if (g.vCd > 0) return;
                g.vCd = 18; g.vSure = 3; g.vAktif = true; g.kalkanBekle = 0; g.vPencere = D.SAVUSTURMA_SN;
                mesajSistem(su, `${p.ad}: Hız Atağı`);
            } else if (g.gemiId === 2) {
                // Gölge — Faz Kayması (14 sn CD: 280 br ileri atıl, kilitleri kır, 3 sn sahte Öz izi)
                if (g.vCd > 0) return;
                g.vCd = 14; g.vPencere = D.SAVUSTURMA_SN;
                g.sahteIz = { x: g.x, z: g.z, kalan: 3.0 };
                g.x += Math.sin(g.yon) * 280;
                g.z += Math.cos(g.yon) * 280;
                const b = aktifBolge(su, p);
                if (b) {
                    for (const d of b.dunya.dusmanlar) if (!d.olu && d.ofke === g.id && d.tur !== 'boss') d.uzak = 0;
                }
                if (!p.bot) mesajSistem(su, `${p.ad}: Ani Atılma`);
            } else if (g.gemiId === 4) {
                // Burç — Siper Çapası (Aç/Kapa: sabitlen, 220 br %60 hasar emen Altın Kubbe)
                if (!g.vAktif && (g.hiz > SC.FTL_ESIK || g.scGaz > 0.05)) { mesajSistem(su, `${p.ad}: hızlı uçuşta Çapa açılamaz`); return; }
                g.vAktif = !g.vAktif;
                g.vCd = 1.5;
                if (g.vAktif) { g.hedef = null; g.scGaz = 0; g.hiz = 0; }
                if (!p.bot) mesajSistem(su, `${p.ad}: Çapa ${g.vAktif ? 'açık' : 'kapalı'}`);
            } else if (g.gemiId === 5) {
                // Kervansaray — Filo Emri (0 Saldırı → 1 Onarım → 2 Toplama)
                g.vDurus = ((g.vDurus + 1) % 3) as 0 | 1 | 2;
                g.vCd = 0.5;
                const ad = g.vDurus === 0 ? 'Saldırı' : g.vDurus === 1 ? 'Onarım' : 'Toplama';
                if (!p.bot) mesajSistem(su, `${p.ad}: Filo Emri → ${ad}`);
            }
            return;
        }
        case 'sec': if (su && metin(n.kod)) kararVer(e, su, p, n.kod); return;
        case 'hanedanSec': {
            if (!su || !p.hanIcinde || p.aranan > 0 || !hanedanVarMi(n.h) || p.kayit.hikaye < adimNo('yagma')) return;
            const r = hanedanSec(p.kayit, n.h);
            if (!r.tamam) { p.degisti = true; mesajSistem(su, `${p.ad}: ${r.neden}`); return; }
            if (g) { g.vAktif = false; g.vCd = 0; g.vDurus = 0; }
            yapiYenile(e, p);
            p.kaydet = true;
            mesajSistem(su, `${p.ad} ${HANEDANLAR[n.h].ad} gövdesi taktı`);
            return;
        }
        case 'halkaTak': {
            if (!su || !g || g.olu || !metin(n.id)) return;
            if (!p.hanIcinde) {   // açık uzayda 10 sn montaj
                if (g.hiz > SC.FTL_ESIK || g.scGaz > 0.05) { mesajSistem(su, 'Hızlı uçuşta Halka değişmez (Shift\'i bırak)'); return; }
                g.halkaMontajT = 10;
            }
            if (halkaTak(p.kayit, n.id)) {
                gemiHalkaSenkron(p, g);
                p.degisti = true;
                p.kaydet = true;
                mesajSistem(su, `${p.ad}: Halka takıldı${g.halkaMontajT > 0 ? ' (10 sn montaj kilidi)' : ''}`);
            }
            return;
        }
        case 'halkaTakas': {
            if (!su || !p.hanIcinde || p.aranan > 0 || !halkaTurVarMi(n.tur)) return;
            const t = HALKALAR[n.tur];
            if (p.kayit.kredi < t.fiyat) { mesajSistem(su, `${t.ad} için ${t.fiyat} Kredi gerek`); return; }
            p.kayit.kredi -= t.fiyat;
            const yeniH = halkaEkle(p.kayit, n.tur, t.kap);
            halkaTak(p.kayit, yeniH.id);
            if (g) gemiHalkaSenkron(p, g);
            p.degisti = true;
            p.kaydet = true;
            mesajSistem(su, `${p.ad} ${t.ad} aldı ve taktı`);
            return;
        }
        case 'halkaAktar': {
            if (!su || !g || g.olu || !metin(n.hedefId) || !metin(n.halkaId) || !Object.keys(su.katilimcilar).includes(n.hedefId)) return;
            const hedefP = su.katilimcilar[n.hedefId];
            const hedefG = su.gemiler[n.hedefId];
            if (!hedefP || !hedefG || hedefG.olu || hedefP.id === p.id) return;
            if (Math.hypot(g.x - hedefG.x, g.z - hedefG.z) > 650) { mesajSistem(su, 'Halka aktarımı için arkadaşına yaklaş (< 650 br)'); return; }
            const aktarilan = halkaAktar(p.kayit, hedefP.kayit, n.halkaId);
            if (!aktarilan) mesajSistem(su, 'Takılı Halka verilemez');
            else {
                p.degisti = true;
                hedefP.degisti = true;
                e.hemenYaz.push(p, hedefP);   // biri yazılıp öbürü yazılmazsa Halka çoğalır ya da kaybolur
                mesajSistem(su, `${p.ad} → ${hedefP.ad}: ${HALKALAR[aktarilan.tur].ad} (${aktarilan.dolu.toFixed(0)} Öz) verdi`);
            }
            return;
        }
        case 'arenaSec': {
            if (!su || !g || g.olu || !metin(n.objId)) return;
            const o = su.objektifler.find(x => x.id === n.objId && x.tur === 'arena' && x.durum === 'durak');
            if (!o) return;
            const b = su.bolgeler.get(o.id) ?? bolgeAc(e, su, {
                kod: o.id, ad: o.ad, tur: 'hikaye', x: o.x, z: o.z, localR: 3200, exR: 0, kutleR: 0, r: 420,
            }, 1, true);
            b.dunya.gemiler[p.id] = g;
            const tur = o.turNo ?? 1;
            if (!n.devam) {
                o.durum = 'tamam';
                const oz = Math.round(tur * 0.9 * 10) / 10;
                objGanimetBirak(b.dunya, o.x, o.z, o.havuzKredi ?? 450, o.havuzParca ?? 1, tur >= 3, tur >= 4, oz);
                karsilasmaBitti(su, o);
                mesajSistem(su, `${p.ad}: Arena ${tur}. tur ganimeti alındı, +${oz.toFixed(1)} Öz`);
            } else {
                const yeniTur = tur + 1;
                o.turNo = yeniTur;
                o.durum = 'aktif';
                o.carpan = Math.pow(2, yeniTur - 1);
                o.havuzKredi = Math.round((o.havuzKredi ?? 450) * 1.85);
                o.havuzParca = (o.havuzParca ?? 1) + 1;
                o.ilerleme = yeniTur / 5;
                const adet = yeniTur + 2;
                const havuz = (['avci', 'kalkanli', 'topcu', 'mayinci', 'baglayici'] as const).filter(t => dusmanAcik(t, b.dunya.seviye));
                for (let k = 0; k < adet; k++) {
                    const a = (k / adet) * Math.PI * 2;
                    const tSec = k === 0 && yeniTur >= 3 ? 'elit' : havuz[(yeniTur + k) % havuz.length];
                    objDusmanDogur(b.dunya, tSec, o.x + Math.cos(a) * 380, o.z + Math.sin(a) * 380, p.id);
                }
                mesajSistem(su, `Arena ${yeniTur}. tur · ödül ×${o.carpan}`);
            }
            return;
        }
        case 'objEtkilesim': {
            if (!su || !g || g.olu || !metin(n.objId)) return;
            const o = su.objektifler.find(x => x.id === n.objId);
            if (!o || o.durum === 'tamam' || Math.hypot(g.x - o.x, g.z - o.z) > 1600) return;
            const sv = tehlikeSeviyesi(su.sistem.tehlike);
            const krediBaz = 450 * seviyeKredi(sv);
            const b = su.bolgeler.get(o.id) ?? bolgeAc(e, su, {
                kod: o.id, ad: o.ad, tur: 'hikaye', x: o.x, z: o.z, localR: 3200, exR: 0, kutleR: 0, r: 420,
            }, 1, true);
            b.dunya.gemiler[p.id] = g;
            if (o.tur === 'kervan') {
                if (n.dugumId === 'koru' && o.durum === 'bekliyor') {
                    kervanKoru(su, b, o, p);
                } else {
                    // Bas (Korsanlık): kargo kapsülü kır → Aranan 900 sn + anlık ganimet + muhafız!
                    o.korsan = true;
                    o.durum = 'aktif';
                    p.aranan = Math.max(p.aranan, 900);
                    if (p.hanIcinde) { p.tuccar = null; p.degisti = true; }   // istasyonun dibinde basan da dükkânı kapalı bulur
                    const kargo = o.dugumler.find(d => d.tur === 'kargo' && d.aktif && (!n.dugumId || n.dugumId === 'bas' || d.id === n.dugumId));
                    if (kargo) {
                        kargo.can = 0; kargo.aktif = false;
                        objGanimetBirak(b.dunya, kargo.x, kargo.z, Math.round(krediBaz * 0.95), 1, false, false, 1.2);
                        objDusmanDogur(b.dunya, 'avci', o.x + 280, o.z - 220, p.id);
                        mesajSistem(su, `${p.ad} konvoyu bastı: 15 dakika aranıyor`);
                        if (o.dugumler.every(d => !d.aktif)) o.durum = 'tamam';
                    }
                }
            } else if (o.tur === 'kruvazor') {
                if (o.durum !== 'aktif' || o.sure > 0) return;
                const uygun = (d: ObjDugum) => d.aktif && d.etiket !== 'koru' && Math.hypot(g.x - d.x, g.z - d.z) <= DUGUM_YAKIN;
                const jen = o.dugumler.find(d => d.tur === 'jenerator' && d.id === n.dugumId && uygun(d));
                if (jen) {
                    jen.can = 0; jen.aktif = false;
                    su.olaylar.push(['b', jen.x, jen.z, 220, ALAN_KODU.roket]);
                    objDusmanDogur(b.dunya, 'avci', jen.x + 180, jen.z, p.id);
                    const kalanJen = o.dugumler.filter(d => d.tur === 'jenerator' && d.aktif).length;
                    if (kalanJen === 0) {
                        const cek = o.dugumler.find(d => d.tur === 'cekirdek');
                        if (cek) cek.aktif = true;
                        mesajSistem(su, 'Jeneratörler sustu, çekirdek açıldı');
                    }
                } else {
                    const cek = o.dugumler.find(d => d.tur === 'cekirdek' && uygun(d));
                    if (cek) {
                        cek.can = 0; cek.aktif = false;
                        o.durum = 'aktif';
                        o.sure = 20;
                        const oz = 3.0 + su.zar() * 2.0;
                        objGanimetBirak(b.dunya, o.x, o.z, krediBaz * 2.4, 2, true, true, oz);
                        // Sökülebilir yarı dolu sahipsiz Halka
                        const hTurler: HalkaTur[] = ['kervan', 'derin', 'sessiz', 'asiri'];
                        const ht = hTurler[Math.floor(su.zar() * hTurler.length) % hTurler.length];
                        halkaEkle(p.kayit, ht, Math.round(HALKALAR[ht].kap * 0.55));
                        madenVer(p, sistemMadeni(su.sistem).tur, 6);
                        p.degisti = true;
                        karsilasmaBitti(su, o);
                        mesajSistem(su, `Çekirdek kırıldı. 20 saniye içinde enkazdan uzaklaş (+${oz.toFixed(1)} Öz, yarı dolu Halka)`);
                    }
                }
            }
            return;
        }
        case 'git': {
            if (!su || !g || g.olu || !sayi(n.x) || !sayi(n.z)) return;
            g.hedef = { x: n.x, z: n.z };
            g.topla = null;
            g.seyir = 0;
            g.surus = null;
            if (g.scGaz > 0 || g.hiz > SC.FTL_ESIK) {
                const dx = n.x - g.x, dz = n.z - g.z;
                if (dx * dx + dz * dz > 16) g.scYon = Math.atan2(dx, dz);
            }
            return;
        }
        case 'yon': {
            if (!su || !g || g.olu || !sayi(n.x) || !sayi(n.z)) return;
            const l = Math.hypot(n.x, n.z);
            g.surus = l < 0.1 ? null : { x: n.x / l, z: n.z / l };   // uzunluk ne olursa olsun hız aynı
            if (g.surus) g.topla = null;
            g.hedef = null;
            g.seyir = 0;
            return;
        }
        case 'kilit': {
            if (!su || !g || p.hanIcinde) return;
            const b = aktifBolge(su, p);
            if (b && (n.id === null || sayi(n.id))) kilitle(b.dunya, g, n.id);
            return;
        }
        case 'topla': {
            if (!su || !g || g.olu || !sayi(n.id)) return;
            const p1 = aktifBolge(su, p)?.dunya.dusenler.find(q => q.id === n.id && q.sahip === p.id);
            if (!p1) return;
            g.topla = p1.id;
            if (Math.hypot(p1.x - g.x, p1.z - g.z) > D.PARCA_TOPLAMA) { g.hedef = { x: p1.x, z: p1.z }; g.surus = null; g.seyir = 0; }
            return;
        }
        case 'saldir': {
            if (!su || !g || p.hanIcinde) return;
            const b = aktifBolge(su, p);
            if (b) saldir(b.dunya, g, n.ac === true);
            return;
        }
        case 'beceri': {
            if (!su || !g || p.hanIcinde) return;
            const b = aktifBolge(su, p);
            if (b && sayi(n.i) && n.i >= 1 && n.i < CUBUK_BOYU) beceri(b.dunya, g, Math.floor(n.i));
            return;
        }
        case 'lazer': {
            if (!metin(n.p)) return;
            if (lazerSec(p.kayit, n.p)) yapiYenile(e, p);
            if (su && g && !p.hanIcinde) {
                const b = aktifBolge(su, p);
                if (b) saldir(b.dunya, g, true);
            }
            return;
        }
        case 'yerlestir':
            if (metin(n.p) && sayi(n.x) && sayi(n.y) && sayi(n.r) && yerlestir(p.kayit, { p: n.p, x: n.x, y: n.y, r: n.r })) {
                const dondu = ((n.r % 4) + 4) % 4 !== 0;
                if (dondu && p.egitim) p.egitim.dondurdu = true;
                yapiYenile(e, p);
            } else p.degisti = true;
            return;
        case 'kaldir':
            if (metin(n.p) && kaldir(p.kayit, n.p)) yapiYenile(e, p);
            return;
        case 'borsa': case 'ilanAl': case 'ilanVer': case 'ilanGeri': {
            if (!su || !p.hanIcinde || p.aranan > 0 || !borsaVar(su.kod)) return;
            const s = n.t === 'borsa' ? borsaIslemi(e, su.kod, p.kayit, n.m, n.adet) : n.t === 'ilanAl' ? ilanAl(e, su.kod, p.kayit, n.id)
                : n.t === 'ilanVer' ? ilanVer(su.kod, p.kayit, n.p, n.m, n.adet) : ilanGeri(p.kayit, n.i);
            if (s) mesajSistem(su, `${p.ad}: ${s}`);
            p.degisti = p.kaydet = true;
            return;
        }
        case 'kuyu':
            if (n.is === 'cik') kuyudanCik(e, p);
            else if (n.is === 'gir' && su && !su.kuyu && p.hanIcinde && p.aranan <= 0 && !p.sicrama) kuyuGir(e, p);
            return;
        case 'eslik': {
            if (!su || !g || g.olu || !metin(n.id)) return;
            const neden = eslikIste(e, su, p, n.id);
            if (neden) mesajSistem(su, `${p.ad}: ${neden}`);
            return;
        }
        case 'bolumYap': {
            if (!su || !p.hanIcinde || p.aranan > 0 || !bolumVarMi(n.b) || p.kayit.hikaye < adimNo('yagma')) return;
            const r = bolumYap(p.kayit, n.b);
            if (!r.tamam) { p.degisti = true; mesajSistem(su, `${p.ad}: ${r.neden}`); return; }
            yapiYenile(e, p);
            p.kaydet = true;
            mesajSistem(su, `${p.ad}: ${BOLUMLER[n.b].ad} takıldı`);
            return;
        }
        case 'kapsul':
            if (sayi(n.i) && kapsulAc(p.kayit, Math.floor(n.i))) p.kaydet = true;
            p.degisti = true;
            return;
        case 'cubuk':
            if (sayi(n.i) && sayi(n.j) && cubukDegistir(p.kayit, n.i, n.j)) yapiYenile(e, p);
            return;
        case 'birlestir': {
            if (!metin(n.p) || !p.hanIcinde || !su) return;
            const ekstra: [string, string] | undefined = metin(n.p2) && metin(n.p3) ? [n.p2, n.p3] : undefined;
            const r = birlestir(p.kayit, n.p, p.kayit.kredi, su.zar, ekstra);
            if (r.tamam) {
                p.kayit.kredi -= r.bedel;
                yapiYenile(e, p);
                mesajSistem(su, `${p.ad}: ${parcaAdi(r.yeni!)} birleştirildi`);
            }
            return;
        }
        case 'birlestirHepsi': {
            if (!p.hanIcinde || !su) return;
            const r = hepsiniBirlestir(p.kayit, su.zar);
            if (!r.kez) return;
            yapiYenile(e, p);
            mesajSistem(su, `${p.ad}: ${r.kez} birleştirme (−${r.bedel} Kredi)`);
            return;
        }
        case 'sat': {
            if (!metin(n.p) || !p.hanIcinde || !su) return;
            const kopyaP: Parca | undefined = p.kayit.parcalar.find(x => x.id === n.p);
            const kredi = sat(p.kayit, n.p);
            if (kredi > 0) {
                p.kayit.kredi += kredi;
                if (kopyaP) {
                    const st = istasyonKaydiAl(p.kayit, su.kod);
                    st.satilan.unshift(JSON.parse(JSON.stringify(kopyaP)) as Parca);
                    if (st.satilan.length > 6) st.satilan.length = 6;
                }
                yapiYenile(e, p);
            }
            return;
        }
        case 'geriAl': {
            if (!metin(n.id) || !p.hanIcinde || !su) return;
            const st = istasyonKaydiAl(p.kayit, su.kod);
            const idx = st.satilan.findIndex(x => x.id === n.id);
            if (idx < 0) return;
            const hedef = st.satilan[idx];
            const bedel = satisFiyati(hedef);
            if (p.kayit.kredi < bedel) return;
            p.kayit.kredi -= bedel;
            st.satilan.splice(idx, 1);
            p.kayit.parcalar.push({ ...hedef, id: `p${p.kayit.sonrakiId++}` });
            yapiYenile(e, p);
            mesajSistem(su, `${p.ad}: ${parcaAdi(hedef)} geri alındı (−${bedel} Kredi)`);
            return;
        }
        case 'sok': {
            if (!metin(n.p) || !p.hanIcinde || !su) return;
            const q = p.kayit.parcalar.find(x => x.id === n.p);
            const ad = q ? parcaAdi(q) : 'Parça';
            const r = sok(p.kayit, n.p);
            if (!r.tamam) { p.degisti = true; mesajSistem(su, `${p.ad}: ${r.neden}`); return; }
            yapiYenile(e, p);
            mesajSistem(su, `${p.ad}: ${ad} ayrıştırıldı (+${r.oz!.toFixed(0)} Öz${r.kredi ? `, +${r.kredi} Kredi` : ''})`);
            return;
        }
        case 'lab': {
            if (!p.hanIcinde || !su || !metin(n.p)) return;
            if (e.takaslar.some(t => t.a === p.id || t.b === p.id)) return;   // gösterilen parça onaydan sonra değişmesin
            const k = p.kayit, pid = n.p, once = k.parcalar.find(x => x.id === pid), ad = once ? parcaAdi(once) : '';
            const kare = (h: unknown): h is [number, number] => Array.isArray(h) && h.length === 2 && h.every(v => Number.isInteger(v));
            const r = n.is === 'kalibre' ? kalibreEt(k, pid)
                : n.is === 'donustur' ? donustur(k, pid, tehlikeSeviyesi(su.sistem.tehlike), su.zar)
                : n.is === 'yukselt' ? yukselt(k, pid, su.zar)
                : n.is === 'verim' ? verimle(k, pid, su.zar)
                : n.is === 'dahili' ? dahiliYenile(k, pid, su.zar)
                : n.is === 'sekil' ? (kare(n.al) && kare(n.koy) ? sekilTasi(k, pid, n.al, n.koy) : null)
                : n.is === 'asiri' ? muhurle(k, pid, su.zar) : null;
            if (!r) return;
            if (!r.tamam) { p.degisti = true; mesajSistem(su, `${p.ad}: ${r.neden}`); return; }
            yapiYenile(e, p);
            const q = r.parca!, son = n.is === 'kalibre' ? `kalibre edildi (+${q.kalite})`
                : n.is === 'donustur' ? `→ ${parcaAdi(q)}`
                : n.is === 'yukselt' ? 'bir üst renge çıktı'
                : n.is === 'verim' ? `verimi %${q.zar}`
                : n.is === 'dahili' ? 'dahili modülleri yenilendi'
                : n.is === 'sekil' ? 'şekli değişti'
                : n.is === 'asiri' ? `· ${(r as MuhurSonuc).metin}` : '';
            mesajSistem(su, `${p.ad}: ${ad} ${son}`);
            return;
        }
        case 'kontratAl': {
            if (!metin(n.kod) || !p.hanIcinde || !su || !p.pano) return;
            const aktifler = p.kayit.kontratlar ?? (p.kayit.kontratlar = []);
            if (aktifler.length >= MAX_AKTIF_KONTRAT) { mesajSistem(su, `${p.ad}: En çok ${MAX_AKTIF_KONTRAT} aktif Sinyal Kaydı açabilirsin`); return; }
            if (aktifler.some(c => c.kod === n.kod)) return;
            const k = p.pano.find(c => c.kod === n.kod && !(c.bitis && c.bitis < e.zaman));
            if (!k) return;
            aktifler.push({ ...k, durum: 'aktif', ilerleme: 0 });
            // Sinyali Aç: eşleşen karşılaşma sistemde gizliyse açığa çıkar!
            if (k.hedefTur === 'obj' && k.hedefId) {
                const eslesen = su.objektifler.find(o => o.tur === k.hedefId);
                if (eslesen) eslesen.gizli = false;
            }
            p.degisti = true;
            p.kaydet = true;
            mesajSistem(su, `${p.ad} Sinyal Kaydı açtı: ${k.baslik}`);
            return;
        }
        case 'kontratTeslim': {
            if (!metin(n.kod) || !p.hanIcinde || !su) return;
            const liste = p.kayit.kontratlar ?? [];
            const idx = liste.findIndex(c => c.kod === n.kod && c.durum === 'tamam');
            if (idx < 0) return;
            const [c] = liste.splice(idx, 1);
            p.kayit.kredi += c.odulKredi;
            if (c.odulOz > 0) yakitDegistir(p.kayit, c.odulOz);
            if (c.odulMuhur) madenVer(p, 'oniks', c.odulMuhur * ASIRI_ONIKS);
            if (c.odulKutu) {
                const sv = tehlikeSeviyesi(su.sistem.tehlike);
                const z = parcaZarla(su.zar, sv, 1, sv >= 2);
                parcaEkle(p.kayit, z.tur, z.n, { zar: su.zar });
            }
            yapiYenile(e, p);
            mesajSistem(su, `${p.ad}: sinyal kaydı teslim edildi (+${c.odulKredi} Kr, +${c.odulOz} Öz${c.odulMuhur ? `, +${c.odulMuhur * ASIRI_ONIKS} Oniks` : ''})`);
            return;
        }
        case 'incele': {
            if (!metin(n.hedefId)) return;
            const hedef = e.pilotlar[n.hedefId];
            if (!hedef || !hedef.cevrimici) return;
            p.incele = {
                t: 'incele',
                ad: hedef.ad,
                gemi: hedef.kayit.gemi,
                parcalar: hedef.kayit.parcalar,
                izgara: hedef.kayit.izgara,
                acilan: acikKareler(hedef.kayit),
                yapi: hedef.yapi,
            };
            return;
        }
        case 'al': {
            const idx = sayi(n.i) ? Math.floor(n.i) : -1;
            const t = p.tuccar?.[idx];
            if (!t || t.alindi || p.kayit.kredi < t.fiyat || !p.hanIcinde || !su) return;
            p.kayit.kredi -= t.fiyat;
            t.alindi = true;
            const st = istasyonKaydiAl(p.kayit, su.kod);
            if (!st.alinan.includes(idx)) st.alinan.push(idx);
            parcaEkle(p.kayit, t.tur, t.n, { zar: e.zar });
            p.degisti = true;
            p.kaydet = true;
            return;
        }
        case 'god':
            if (e.god && metin(n.k)) god(e, p, n.k, Array.isArray(n.a) ? n.a.map(String) : []);
            return;
    }
}

/** GOD "her şeyi aç": özellikler, harita, istasyonlar, gemi, eşya. Hikâyedeki yeri (açılış dışında) değişmez. */
function herSeyiAc(e: Evren, p: Pilot): void {
    const k = p.kayit, su = e.sistemler[p.oda];
    k.serbest = 1;
    k.harita = 1;
    if (k.gemi === 1) k.gemi = HANEDANLAR.demirkor.gemi;
    k.bolumler = [...BOLUM_SIRA];
    if (k.seviye < 30) { k.seviye = 30; k.tecrube = 0; }
    k.kredi = Math.max(k.kredi, 1_000_000);
    for (const m of MADEN_TURLERI) k.maden[m] = Math.max(k.maden[m], 500);
    for (const t of Object.keys(TURLER) as TurId[]) if (!k.parcalar.some(q => q.tur === t && q.n >= 3)) parcaEkle(k, t, 3, { zar: e.zar });
    for (const ez of Object.values(ESSIZLER)) if (!k.parcalar.some(q => q.essiz === ez.id)) parcaEkle(k, ez.tur, 4, { zar: e.zar, essiz: ez.id });
    for (const h of Object.keys(HALKALAR) as HalkaTur[]) if (!k.halkalar.some(q => q.tur === h)) halkaEkle(k, h);
    halkaTak(k, k.halkalar.find(h => h.tur === 'derin')!.id);
    yakitAyarla(k, halkaOzellikleri(k.halkalar, k.takiliHalkalar).kap);
    for (const h of HANLAR) if (acikHan(h)) istasyonKaydiAl(k, h.kod);
    for (const s of Object.keys(KIMLIK) as StarType[]) atlasEkle(k, s);
    if (acilista(k.hikaye)) {
        k.hikaye = adimNo('yagma');
        p.egitim = undefined;
        if (su) { sistemdenCik(e, su, p); sistemeKoy(e, p, k.han); }
    }
    yapiYenile(e, p);
    p.degisti = p.kaydet = true;
}

function god(e: Evren, p: Pilot, komut: string, a: string[]): void {
    const su = e.sistemler[p.oda] ?? null;
    const g = su?.gemiler[p.id] ?? null;
    const b = su ? aktifBolge(su, p) : null;
    const w = b?.dunya ?? null;
    const tam = (i: number, v: number, min: number, max: number) => {
        const x = Math.floor(Number(a[i]));
        return Number.isFinite(x) ? Math.max(min, Math.min(max, x)) : v;
    };
    switch (komut) {
        case 'suru': if (w && g) suruYagdir(w, g, tam(0, 100, 1, 500)); break;
        case 'hepsi': herSeyiAc(e, p); if (su) mesajSistem(su, 'GOD: her şey açıldı'); break;
        case 'harita': p.kayit.harita = p.kayit.harita ? undefined : 1; p.degisti = p.kaydet = true; break;
        case 'sonsuz': p.sonsuzOz = !p.sonsuzOz; break;
        case 'zaman': e.zaman += tam(0, 30, 1, 1_440) * 60; if (su) mesajSistem(su, `GOD: ${tam(0, 30, 1, 1_440)} dakika geçti`); break;   // zaman <dk>
        case 'kararsil': p.kayit.karar = {}; p.degisti = p.kaydet = true; break;
        case 'kapsul': p.kayit.kapsul.push(Math.max(2, p.kayit.seviye)); p.degisti = p.kaydet = true; break;
        case 'gorev': {   // hikâye adımının yerine götürür
            const yer = adimBak(p.kayit).yer, sis = yer.split('/')[0];
            if (!su || !g || !sistemBul(sis)) break;
            if (su.kod !== sis) { tasi(e, su, p, sis); break; }
            const q = yer.includes('/') ? pilotPoiListesi(su, p).find(r => r.kod === yer) : su.sys.hanPos ? { x: su.sys.hanPos.x, z: su.sys.hanPos.z + 1_200 } : undefined;
            if (q) Object.assign(g, { x: q.x + (yer.includes('/') ? 1_500 : 0), z: q.z, hiz: 0, scGaz: 0, hedef: null });
            break;
        }
        case 'kaptan': {   // en yakın kaptanı yanına getirir
            const l = su && g ? Object.values(su.katilimcilar).filter(q => q.bot && su.gemiler[q.id] && !su.gemiler[q.id].olu) : [];
            if (!su || !g) break;
            if (!l.length) { mesajSistem(su, 'GOD: bu yıldızda kaptan yok'); break; }
            Object.assign(su.gemiler[l[0].id], { x: g.x + 320, z: g.z + 120, hiz: 0, hedef: null });
            break;
        }
        case 'dusman': case 'muhafiz': {   // dusman <tür> <adet> · muhafiz <ad>
            if (!w || !g || !su) { if (su) mesajSistem(su, 'GOD: önce bir gezegenin ya da görev yerinin yanına git'); break; }
            if (komut === 'muhafiz') {
                w.bossAd = a.join(' ') || 'Ninurta';
                objDusmanDogur(w, 'boss', g.x + 520, g.z, g.id);
                w.faz = 'boss'; w.fazT = 0;
                break;
            }
            if (!dusmanTuruMu(a[0])) break;
            for (let i = 0, n = tam(1, 1, 1, 300); i < n; i++) { const y = i * 2.4, r = 420 + i * 6; objDusmanDogur(w, a[0] as DusmanTur, g.x + Math.sin(y) * r, g.z + Math.cos(y) * r, g.id); }
            break;
        }
        case 'git': if (su && sistemBul(a.join(' ')) && a.join(' ') !== su.kod) tasi(e, su, p, a.join(' ')); break;   // git <yıldız>
        case 'isinla': {
            if (!su || !g) break;
            const yer = pilotPoiListesi(su, p).find(q => q.kod === a.join(' '));
            const x = Number(a[0]), z = Number(a[1]);
            if (yer) { g.x = yer.x + Math.max(1_500, yer.r * 1.2); g.z = yer.z; }
            else if (a.length === 2 && Number.isFinite(x) && Number.isFinite(z)) { g.x = x; g.z = z; }
            else break;
            g.hiz = 0; g.scGaz = 0; g.hedef = null;
            break;
        }
        case 'elit': if (w && g) elitDogur(w, g); break;
        case 'boss': if (w) bossuCagir(w); break;
        case 'ek': { const l = EK_SIRA.filter(q => a.includes(q)); if (w && g && l.length) ekliDogur(w, g, l); break; }   // ek <ek> [ek]
        case 'olumsuz': if (g) g.olumsuz = !g.olumsuz; break;
        case 'hiz': if (g) g.hizCarpani = g.hizCarpani > 1 ? 1 : 3; break;
        case 'sarj': if (g) g.cd = {}; break;
        case 'oldur': if (w) hepsiniOldur(w); break;
        case 'kaybet':
            if (w && g && !g.olu) gemiOldu(w, g);
            else if (g && !g.olu) { g.olu = true; g.can = 0; p.olum = D.DOGUS_SURESI; }
            break;
        case 'kredi':
            p.kayit.kredi += tam(0, 10000, 1, 1e7);
            p.degisti = true;
            p.kaydet = true;
            break;
        case 'adim': {
            const i = ADIMLAR.findIndex(x => x.kod === a[0]);
            if (i < 0) break;
            p.kayit.hikaye = i;
            p.degisti = true;
            p.kaydet = true;
            if (su && (acilista(i) || ozelMi(su))) { sistemdenCik(e, su, p); sistemeKoy(e, p, p.kayit.han); }
            break;
        }
        case 'yakit': {
            const ho = halkaOzellikleri(p.kayit.halkalar, p.kayit.takiliHalkalar);
            yakitAyarla(p.kayit, tam(0, ho.kap, 0, ho.kap));
            if (g) gemiHalkaSenkron(p, g);
            p.degisti = true;
            break;
        }
        case 'gemi': {
            const gid = tam(0, 1, 1, 5);
            p.kayit.gemi = gemiTanim(gid).id;
            yapiYenile(e, p);
            if (su) mesajSistem(su, `GOD: ${gemiTanim(gid).ad}`);
            break;
        }
        case 'halka': {
            const tur = halkaTurVarMi(a[0]) ? a[0] : 'derin';
            const yeniH = halkaEkle(p.kayit, tur);
            halkaTak(p.kayit, yeniH.id);
            if (g) gemiHalkaSenkron(p, g);
            p.degisti = true;
            if (su) mesajSistem(su, `GOD: ${HALKALAR[tur].ad} takıldı`);
            break;
        }
        case 'seviye': { // seviye <n>; boşsa bir seviye atlar
            const hedef = tam(0, p.kayit.seviye + 1, 1, 200);
            if (hedef < p.kayit.seviye) p.kayit.seviye = hedef;
            else while (p.kayit.seviye < hedef) tecrubeEkle(p.kayit, 1e-6 + ihtiyac(p.kayit.seviye) - p.kayit.tecrube);
            p.kayit.tecrube = 0;
            p.degisti = p.kaydet = true;
            break;
        }
        case 'bolum': // bolum <hepsi|kanat|bicak|top>
            if (p.kayit.gemi === 1) p.kayit.gemi = 4;
            for (const b of BOLUM_SIRA) if ((a[0] === b || a[0] === 'hepsi' || !a[0]) && !p.kayit.bolumler.includes(b)) p.kayit.bolumler.push(b);
            yapiYenile(e, p);
            p.degisti = p.kaydet = true;
            break;
        case 'lanetli': {
            parcaEkle(p.kayit, 'kanliGuc', 3);
            parcaEkle(p.kayit, 'asiriIvme', 3);
            parcaEkle(p.kayit, 'cokusKirigi', 3);
            p.degisti = true;
            if (su) mesajSistem(su, 'GOD: 3 Lanetli Destek eklendi');
            break;
        }
        case 'aranan':
            p.aranan = tam(0, 0, 0, 1800);
            p.kayit.aranan = p.aranan;
            break;
        case 'essiz': {
            const kodlar = Object.keys(ESSIZLER);
            const kod = essizVarMi(a[0]) ? a[0] : kodlar[Math.floor(e.zar() * kodlar.length) % kodlar.length];
            const ez = ESSIZLER[kod];
            parcaEkle(p.kayit, ez.tur, 4, { zar: e.zar, essiz: ez.id });
            p.degisti = true;
            p.kaydet = true;
            if (su) mesajSistem(su, `GOD: Eşsiz eklendi — ${ez.ad}`);
            break;
        }
        case 'maden':   // maden <tür|hepsi> <adet>
            for (const m of MADEN_TURLERI) if (a[0] === 'hepsi' || a[0] === m) madenVer(p, m, tam(1, 10, 1, 999));
            break;
        case 'parca': {
            const rast = parcaZarla(e.zar, 5, 0, true);
            const tur = turVarMi(a[0]) ? a[0] : rast.tur;
            parcaEkle(p.kayit, tur, tam(1, rast.n, 0, 4) as Nadirlik, { zar: e.zar });
            p.degisti = true;
            p.kaydet = true;
            break;
        }
        case 'gec':
            if (w) {
                hepsiniOldur(w);
                if (w.faz === 'savas' || w.faz === 'boss') { w.faz = 'bitti'; w.fazT = 0; w.bossUyari = -1; }
            }
            break;
        case 'sifirla':
            if (su) sistemdenCik(e, su, p);
            p.kayit = yeniKayit(p.ad);
            p.olum = -1;
            p.gemi = null;
            p.yapi = yapiOf(p.kayit);
            p.degisti = true;
            p.kaydet = true;
            sistemeKoy(e, p, p.kayit.han);
            if (e.sistemler[p.oda]) mesajSistem(e.sistemler[p.oda], `${p.ad}: kayıt sıfırlandı`);
            break;
    }
}

// Geriye dönük tip takma adı (eski ithalatlar için)
export type Yer = Bolge;
export { git };
