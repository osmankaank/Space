// Hikâye (docs/KITAP.md, TASARIM §11): pilot başına tek sıralı adım (kayıtta `hikaye`).
// İlk 15 adım pilota özel `YL-28-6` 5 bölgeli PoE 2 Riverbank açılışıdır (egitim.ts, sahneler.ts; her an atlanabilir);
// sonrakiler ortak dünyada bir hana yanaşınca ya da hikâye yerinin boss'u yenilince geçilir.
// Bütün anlatım oynarken telsizden akar (TELSIZ).

import type { ObjTur } from './objektif';
import type { Nadirlik, TurId } from './parca';

export interface HikayeYeri {
    /** Bulunduğu sistemin kodu (han adı ya da adres). */
    sistem: string;
    ad: string;
    /** Boss'un adı; parçası kesin düşer. */
    boss?: string;
}

/** Hikâye yerleri: kod `SİSTEM/ad`. Yıldız haritasında yalnız sırası gelince görünür. */
export const HIKAYE_YERLERI: Record<string, HikayeYeri> = {
    'Sultanhanı/yagma': { sistem: 'Sultanhanı', ad: 'Vurulan konvoy', boss: 'Namtar' },
    // Ağzıkara ile Alay arasında, yoldan ~2.000 ışık yılı (tehlike 1,7, seviye 5, ganimet ●●).
    'VN-83-2/kervan': { sistem: 'VN-83-2', ad: 'Karanlık konvoy', boss: 'Nergal' },
    'TS-61-7/kapi': { sistem: 'TS-61-7', ad: 'Ölü Kapı' },
    'RS-99-8/rakip': { sistem: 'RS-99-8', ad: 'Adapa\'nın saklandığı yer', boss: 'Adapa' },
    'PT-25-1/olcum': { sistem: 'PT-25-1', ad: 'Ölçüm sondaları' },
    'NU-40-1/anzu': { sistem: 'NU-40-1', ad: 'Anzu\'nun yuvası', boss: 'Anzu' },
    'JS-28-6/muvatal': { sistem: 'JS-28-6', ad: 'Muvatal\'ın gemisi' },
    'Alara Han/arsiv': { sistem: 'Alara Han', ad: 'Eridu Kapısı' },
    'KL-90-5/labarna': { sistem: 'KL-90-5', ad: 'Kalp', boss: 'Labarna' },
};

/** Çöküş'e düşmüş altı istasyon, dıştan içe (galaksi.ts HANLAR'ın sonu). */
export const DUSMUS_ISTASYON = ['Tuzhisar Han', 'Kesikköprü Han', 'Hekim Han', 'Ezinepazar Han', 'Cemel Han', 'Alara Han'] as const;
/** 5. perdede yeniden yakılması gereken istasyon sayısı. */
export const ISIK_GEREK = 3;

/** Telsizde tek satır. */
export interface Satir {
    kim: string;
    soz: string;
    /** Konuşanın küçük resmi: `public/assets/hikaye/<yuz>.webp`. */
    yuz?: string;
}

/** Adımı bitiren olay. */
export type Tetik = 'uzaklas' | 'ders' | 'yaklas' | 'bagla' | 'temizle' | 'varis' | 'yanas' | 'yen' | 'son'
    /** Karar ver · karşılaşmayı ya da zinciri bitir · süre dolana dek kal · süre dolmadan uzaklaş · hepsini topla · düşmüş istasyonları yak. */
    | 'sec' | 'obj' | 'dayan' | 'kac' | 'topla' | 'yak';

/** Bir kararın seçeneği: `soz` ne olacağını söyler. */
export interface Secenek { kod: string; ad: string; soz: string }

export interface Adim {
    /** Kalıcı ad: araya adım girse de değişmez. */
    kod: string;
    perde: number;
    /** Anın başlığı (2-4 kelime). */
    baslik: string;
    /** Görev satırı. */
    hedef: string;
    t: Tetik;
    yer: string;
    /** Adım başlarken telsizden akan satırlar (TELSIZ). */
    telsiz?: string;
    /** Adım geçilince verilen parçalar: [tür, nadirlik] listesi. */
    oduller?: readonly (readonly [TurId, Nadirlik])[];
    secenek?: readonly Secenek[];
    /** 'obj': bitirilecek karşılaşma ya da kırılacak zincirin boyu. */
    obj?: ObjTur;
    /** Zincirin boyu; kuşağı bitirmek de yeter. */
    zincir?: number;
    /** Daha önceki bir kararın (adım kodu) değiştirdikleri: telsiz `<telsiz>_<seçim>` olur, görev ve karşılaşma buradan gelir. */
    karar?: string;
    kararla?: Record<string, { hedef: string; obj: ObjTur }>;
}

/** Perdenin adı ve başlarken okunan kayıt. */
export const PERDELER: Record<number, { ad: string; soz: string; kaynak: string }> = {
    1: { ad: 'Son Konvoy', soz: 'Öz bitince düzen bir günde çökmez. Önce ışıklar söner, sonra kapılar kapanır, en son insanlar susar.', kaynak: 'Otrar kayıtları' },
    2: { ad: 'Üç Hanedan', soz: 'Borç defteri üç kopyaydı. Üçünde de alacaklının adı farklıydı.', kaynak: 'Balasagun kayıtları' },
    3: { ad: 'Sönen Yıldız', soz: 'O yıl gökten bir yıldız eksildi. Haritayı düzelttik, nedenini yazmadık.', kaynak: 'Zalpa rasathanesi' },
    4: { ad: 'Kıtlık', soz: 'Karne günü kimse kavga etmedi. Herkes payını evine taşıdı ve kapısını kilitledi.', kaynak: 'Samosat kayıtları' },
    5: { ad: 'Abzu', soz: 'Işığı yakan bizdik. Yakıtın nereden geldiğini sormadık.', kaynak: 'Labarna\'nın kaydı' },
};


/** surum 5-6 adım sırası. */
export const ESKI_ADIMLAR: readonly string[] = ['uyanis', 'enkaz', 'bagla', 'temas', 'isik', 'yagma', 'sonmus', 'muhur', 'iz', 'yuk', 'sir'];
/** surum 7 adım sırası. */
export const ESKI_ADIMLAR_7: readonly string[] = ['uyanis', 'kamera', 'enkaz', 'bagla', 'temas', 'hizli', 'bekci', 'sicrama', 'isik', 'yagma', 'sonmus', 'muhur', 'iz', 'yuk', 'sir'];
/** surum 8 adım sırası. */
export const ESKI_ADIMLAR_8: readonly string[] = ['uyanis', 'kamera', 'enkaz', 'yuva', 'bagla', 'temas', 'hizbari', 'damar_uc', 'damar', 'ekli', 'hizli', 'bekci', 'sicrama', 'isik', 'yagma', 'sonmus', 'muhur', 'iz', 'yuk', 'sir'];
/** surum 9 adım sırası (ekli adımı kaldırılmadan önce). */
export const ESKI_ADIMLAR_9: readonly string[] = ['uyanis', 'kamera', 'ilk_temas', 'enkaz', 'izgara', 'taktik', 'hiz_bari', 'harita', 'damar', 'ekli', 'ikinci_silah', 'cekirdek', 'bekci', 'sicrama', 'isik', 'yagma', 'sonmus', 'muhur', 'iz', 'yuk', 'sir'];
/** surum 10-12 adım sırası (2. ve 3. perdeye üç adım girmeden önce). */
export const ESKI_ADIMLAR_12: readonly string[] = ['uyanis', 'kamera', 'ilk_temas', 'enkaz', 'izgara', 'taktik', 'hiz_bari', 'harita', 'damar', 'cekirdek', 'bekci', 'ikinci_silah', 'sicrama', 'isik', 'yagma', 'sonmus', 'muhur', 'iz', 'yuk', 'sir', 'taraf', 'emir', 'kapi', 'rakip', 'kararan', 'olcum', 'noktalar', 'cokus', 'kurtulan', 'anzu', 'rapor', 'karne', 'kendi', 'multeci', 'muvatal', 'yuk_kimin', 'ekbatan', 'hatra', 'isiklar', 'arsiv', 'abzu', 'labarna', 'kopus', 'son'];
/** Açılışın son adımı: Sultanhanı'na yanaşınca biter. */
export const ACILIS_SON = 'isik';

export const ADIMLAR: Adim[] = [
    // --- Bölge 1 · Dış Enkaz (YL-28-6) ---
    { kod: 'uyanis', perde: 1, baslik: 'Uyanış', hedef: 'Gemiyi hareket ettir', t: 'uzaklas', yer: '', telsiz: 'uyanis' },
    { kod: 'kamera', perde: 1, baslik: 'Görüş', hedef: 'Kamerayı yakınlaştır ve uzaklaştır', t: 'ders', yer: 'kamera' },
    { kod: 'ilk_temas', perde: 1, baslik: 'İlk Temas', hedef: 'Öndeki iki düşmanı yen', t: 'temizle', yer: '', telsiz: 'ilk_temas' },
    // --- Bölge 2 · Enkaz (~1.800 br) ---
    { kod: 'enkaz', perde: 1, baslik: 'Enkaz', hedef: 'İlerideki yük gemisi enkazına yaklaş', t: 'yaklas', yer: 'kervan', telsiz: 'enkaz', oduller: [['kalkan', 0], ['motor', 1], ['coklu', 1]] },
    { kod: 'izgara', perde: 1, baslik: 'Gemi ve Parçalar', hedef: 'Yeni parçaları gemi ızgarasına yerleştir', t: 'ders', yer: 'izgara', telsiz: 'izgara' },
    { kod: 'taktik', perde: 1, baslik: 'Çatışma', hedef: 'Gelen iki düşman dalgasını yen', t: 'temizle', yer: 'kervan', telsiz: 'taktik', oduller: [['zirh', 0]] },
    // --- Bölge 3 · Gezegen Yörüngesi (~32.000 br) ---
    { kod: 'hiz_bari', perde: 1, baslik: 'Hız ve Işık Hızı', hedef: 'Shift ile ışık hızı çizgisini geç ve yavaşla', t: 'ders', yer: 'hiz_bari', telsiz: 'hiz_bari' },
    { kod: 'harita', perde: 1, baslik: 'Harita ve Otomatik Uçuş', hedef: 'Haritadan Kızıl Kuşak\'ı seç ve Shift ile uç', t: 'yaklas', yer: 'kusak', telsiz: 'harita' },
    // --- Bölge 4 · Kızıl Asteroit Kuşağı (~55.000 br) ---
    { kod: 'damar', perde: 1, baslik: 'Maden Damarı', hedef: 'Parlayan yakut kayalarını kır', t: 'ders', yer: 'damar', telsiz: 'damar' },
    // --- Bölge 5 · Kırık Çekirdek (~60.000 br) ---
    { kod: 'cekirdek', perde: 1, baslik: 'Kırık Çekirdek', hedef: 'Haritadan Kırık Çekirdek\'i seç ve uç', t: 'yaklas', yer: 'cekirdek', telsiz: 'cekirdek', oduller: [['zirh', 0]] },
    { kod: 'bekci', perde: 1, baslik: 'Sistem Bekçisi', hedef: 'Sistem Bekçisi\'ni yen ve Yıldırım silahını topla', t: 'temizle', yer: 'cekirdek', telsiz: 'bekci' },
    { kod: 'ikinci_silah', perde: 1, baslik: 'Yeni Silah', hedef: 'Yıldırım silahını gemiye tak ve dene', t: 'ders', yer: 'ikinci_silah', telsiz: 'ikinci_silah' },
    { kod: 'sicrama', perde: 1, baslik: 'İlk Sıçrama', hedef: 'Otrar sistemine sıçra · J', t: 'varis', yer: 'Sultanhanı', telsiz: 'sicrama' },
    { kod: 'isik', perde: 1, baslik: 'Otrar', hedef: 'İstasyona uç ve yanaş', t: 'yanas', yer: 'Sultanhanı', telsiz: 'isik' },
    // --- Ortak dünya: 1. Perde "Son Konvoy" ---
    { kod: 'yagma', perde: 1, baslik: 'Vurulan Konvoy', hedef: 'Vurulan konvoya git, Namtar\'ı yen · Harita (M)', t: 'yen', yer: 'Sultanhanı/yagma', telsiz: 'yagma' },
    { kod: 'sonmus', perde: 1, baslik: 'Boş Reaktörler', hedef: 'Otrar\'a dön ve yanaş', t: 'yanas', yer: 'Sultanhanı', telsiz: 'sonmus', oduller: [['kalkan', 0]] },
    { kod: 'muhur', perde: 1, baslik: 'Sevkiyat Kaydı', hedef: 'Suyab\'a yanaş · Harita (H)', t: 'yanas', yer: 'Ağzıkara Han', telsiz: 'muhur' },
    { kod: 'iz', perde: 1, baslik: 'Muvatal\'ın Rotası', hedef: 'VN-83-2\'deki konvoyu bul, sızıntıyı kapat, Nergal\'i yen', t: 'yen', yer: 'VN-83-2/kervan', telsiz: 'iz' },
    { kod: 'yuk', perde: 1, baslik: 'Kayıt Dışı Yük', hedef: 'Seyir kaydını Sarkel\'e götür', t: 'yanas', yer: 'Alay Han', telsiz: 'yuk' },
    // --- 2. Perde "Üç Hanedan" ---
    { kod: 'sir', perde: 2, baslik: 'Üç Elçi', hedef: 'Balasagun\'a yanaş · Harita (H)', t: 'yanas', yer: 'Sarı Han', telsiz: 'sir' },
    {
        kod: 'taraf', perde: 2, baslik: 'Taraf', hedef: 'Balasagun\'da bir hanedan seç', t: 'sec', yer: 'Sarı Han', telsiz: 'taraf',
        secenek: [
            { kod: 'demirkor', ad: 'Karkas', soz: 'Karkas gövdesi bedava takılır. İstasyonlarında yakıt %10 ucuz, Zemheri\'ninkilerde %10 pahalı' },
            { kod: 'ayaz', ad: 'Zemheri', soz: 'Zemheri gövdesi bedava takılır. İstasyonlarında yakıt %10 ucuz, Karkas\'ınkilerde %10 pahalı' },
            { kod: 'surgun', ad: 'Sürgün', soz: 'Sürgün gövdesi bedava takılır. İstasyonları yok, yakıt her yerde aynı' },
        ],
    },
    {
        kod: 'emir', perde: 2, baslik: 'İlk Emir', hedef: 'TS-32-9\'daki işi bitir', t: 'obj', yer: 'TS-32-9', telsiz: 'emir', karar: 'taraf',
        kararla: {
            demirkor: { hedef: 'TS-32-9\'daki konvoyu koru', obj: 'kervan' },
            ayaz: { hedef: 'TS-32-9\'daki sinyal kulesini ayakta tut', obj: 'kule' },
            surgun: { hedef: 'TS-32-9\'daki kruvazörün çekirdeğini patlat', obj: 'kruvazor' },
        },
    },
    {
        kod: 'emir2', perde: 2, baslik: 'İkinci Emir', hedef: 'TS-52-7\'deki işi bitir', t: 'obj', yer: 'TS-52-7', telsiz: 'emir2', karar: 'taraf',
        kararla: {
            demirkor: { hedef: 'TS-52-7\'de konvoyu satan kaptanı indir', obj: 'iz_surme' },
            ayaz: { hedef: 'TS-52-7\'deki kruvazörün çekirdeğini patlat', obj: 'kruvazor' },
            surgun: { hedef: 'TS-52-7\'deki Karkas konvoyunu koru ya da soy', obj: 'kervan' },
        },
    },
    { kod: 'kapi', perde: 2, baslik: 'Ölü Kapı', hedef: 'TS-61-7\'deki Kapı\'yı tara, 60 sn yanında kal', t: 'dayan', yer: 'TS-61-7/kapi', telsiz: 'kapi' },
    { kod: 'rakip', perde: 2, baslik: 'Adapa', hedef: 'RS-99-8\'de Adapa\'yı yen', t: 'yen', yer: 'RS-99-8/rakip', telsiz: 'rakip' },
    { kod: 'kararan', perde: 2, baslik: 'Kesilen Hat', hedef: 'Kaneş\'e yanaş', t: 'yanas', yer: 'Zazadin Han', telsiz: 'kararan' },
    // --- 3. Perde "Sönen Yıldız" ---
    { kod: 'olcum', perde: 3, baslik: 'Rasathane', hedef: 'Zalpa\'ya yanaş', t: 'yanas', yer: 'Obruk Han', telsiz: 'olcum' },
    { kod: 'gozlemevi', perde: 3, baslik: 'Susan Gözlemevi', hedef: 'PT-15-4\'teki boş gözlemevinin kaydını dinle', t: 'obj', yer: 'PT-15-4', telsiz: 'gozlemevi', obj: 'yapi' },
    { kod: 'noktalar', perde: 3, baslik: 'Üç Sonda', hedef: 'PT-25-1\'deki üç sondanın verisini al', t: 'topla', yer: 'PT-25-1/olcum', telsiz: 'noktalar' },
    { kod: 'cokus', perde: 3, baslik: 'Çöken Yıldız', hedef: 'Süre dolmadan merkezden uzaklaş', t: 'kac', yer: 'PT-25-1/olcum', telsiz: 'cokus' },
    { kod: 'kurtulan', perde: 3, baslik: 'Kurtulanlar', hedef: 'Arpad\'a yanaş', t: 'yanas', yer: 'Kadın Han', telsiz: 'kurtulan' },
    { kod: 'yarik', perde: 3, baslik: 'Açık Yarık', hedef: 'NU-31-2\'deki yarıktan çıkanları kes, kapansın', t: 'obj', yer: 'NU-31-2', telsiz: 'yarik', obj: 'yarik' },
    { kod: 'anzu', perde: 3, baslik: 'Anzu', hedef: 'NU-40-1\'de Anzu\'yu yen', t: 'yen', yer: 'NU-40-1/anzu', telsiz: 'anzu' },
    { kod: 'rapor', perde: 3, baslik: 'Rapor', hedef: 'Bulduklarını Terka\'ya götür', t: 'yanas', yer: 'Evdir Han', telsiz: 'rapor' },
    // --- 4. Perde "Kıtlık" ---
    { kod: 'karne', perde: 4, baslik: 'Karne', hedef: 'Samosat\'a yanaş', t: 'yanas', yer: 'Kırkgöz Han', telsiz: 'karne' },
    { kod: 'kendi', perde: 4, baslik: 'Kendi Öz\'ün', hedef: 'KT-41-1 kuşağındaki kayaları kır', t: 'obj', yer: 'KT-41-1', telsiz: 'kendi', zincir: 5 },
    {
        kod: 'multeci', perde: 4, baslik: 'Mülteci Konvoyu', hedef: 'Amida\'ya yanaş ve karar ver', t: 'sec', yer: 'Susuz Han', telsiz: 'multeci',
        secenek: [
            { kod: 'ver', ad: 'Öz ver', soz: 'Deponun yarısını onlara verirsin, konvoy yola çıkar' },
            { kod: 'al', ad: 'Yüklerini satın al', soz: 'Yükü ucuza alıp satarsın, Kredi kazanırsın; konvoy Amida\'da kalır' },
        ],
    },
    { kod: 'muvatal', perde: 4, baslik: 'Muvatal', hedef: 'JS-28-6\'da Muvatal\'ın gemisini bul', t: 'yaklas', yer: 'JS-28-6/muvatal', telsiz: 'muvatal', karar: 'multeci' },
    {
        kod: 'yuk_kimin', perde: 4, baslik: 'Yük Kimin', hedef: 'Muvatal\'ın yüküne karar ver', t: 'sec', yer: 'JS-28-6/muvatal', telsiz: 'yuk_kimin',
        secenek: [
            { kod: 'muvatal', ad: 'Muvatal\'a bırak', soz: 'Yükü merkeze götürür' },
            { kod: 'hanedan', ad: 'Hanedanına ver', soz: 'Hanedanın Kredi öder, yük dış kola gider' },
        ],
    },
    { kod: 'kuyruk', perde: 4, baslik: 'Karne Kuyruğu', hedef: 'Karkamış\'a yanaş', t: 'yanas', yer: 'Çardak Han', telsiz: 'kuyruk', karar: 'yuk_kimin' },
    { kod: 'depo', perde: 4, baslik: 'Çalınan Depo', hedef: 'FP-97-3\'te Öz\'ü çalan kaptanı indir', t: 'obj', yer: 'FP-97-3', telsiz: 'depo', obj: 'iz_surme' },
    { kod: 'ekbatan', perde: 4, baslik: 'Son Işık', hedef: 'Ekbatan\'a yanaş', t: 'yanas', yer: 'Ertokuş Han', telsiz: 'ekbatan' },
    // --- 5. Perde "Abzu" ---
    { kod: 'hatra', perde: 5, baslik: 'Son Açık İstasyon', hedef: 'Hatra\'ya yanaş', t: 'yanas', yer: 'Hatun Han', telsiz: 'hatra' },
    { kod: 'isiklar', perde: 5, baslik: 'Üç Işık', hedef: 'Düşmüş üç istasyonun muhafızını yen', t: 'yak', yer: DUSMUS_ISTASYON[0], telsiz: 'isiklar' },
    { kod: 'arsiv', perde: 5, baslik: 'Eridu Kapısı', hedef: 'Eridu\'daki Kapı\'ya yaklaş', t: 'yaklas', yer: 'Alara Han/arsiv', telsiz: 'arsiv' },
    {
        kod: 'abzu', perde: 5, baslik: 'Kapıdan Geçiş', hedef: 'Hazır olunca Kapı\'dan geç', t: 'sec', yer: 'Alara Han/arsiv', telsiz: 'abzu',
        secenek: [{ kod: 'gec', ad: 'Kapı\'dan geç', soz: 'Abzu\'ya varırsın. Yenilirsen son istasyonunda uyanırsın, Kapı açık kalır' }],
    },
    { kod: 'labarna', perde: 5, baslik: 'Labarna', hedef: 'Labarna\'yı yen', t: 'yen', yer: 'KL-90-5/labarna', telsiz: 'labarna' },
    { kod: 'kopus', perde: 5, baslik: 'Kopuş', hedef: 'Merkez çöküyor, uzaklaş', t: 'kac', yer: 'KL-90-5/labarna', telsiz: 'kopus', karar: 'yuk_kimin' },
    { kod: 'son', perde: 5, baslik: 'Son', hedef: 'Hikâye bitti. Galaksi açık', t: 'son', yer: '', telsiz: 'son' },
];

/**
 * Telsiz metinleri, tek yerde. Kavis geminin sesidir, Sencar Otrar'ın komutanı, Menua Suyab'ın kayıt subayı, Argiş Sarkel'in arşivcisi,
 * Muvatal kayıp konvoyun başı. Yazım kuralı: her söz kim, ne ya da nerede sorusunu cevaplar; bilmece ve ünlem yok.
 */
export const TELSIZ: Record<string, Satir[]> = {
    uyanis: [{ kim: 'Kavis', soz: 'Ana güç kapalı. Yedek motor çalışıyor, kontrol sende.' }],
    ilk_temas: [{ kim: 'Kavis', soz: 'Önde iki Leşçi var. Seni henüz görmediler.' }],
    enkaz: [{ kim: 'Kavis', soz: 'İleride bir yük gemisi enkazı var. Kayıt cihazı hâlâ yayında.' }],
    izgara: [
        { kim: 'Kayıt 114', soz: 'Işıkları kapatın. Işığa geliyorlar. Bütün güverteleri kapa—', yuz: 'yagma' },
        { kim: 'Kavis', soz: 'Enkazdan üç parça çıktı: Kalkan, yeşil Motor ve Çoğaltıcı.' },
    ],
    taktik: [{ kim: 'Kavis', soz: 'Yayın onları buraya çekti. İki dalga geliyor.' }],
    temas_vuruldu: [{ kim: 'Kavis', soz: 'Yerde kırmızı alan görünce patlamadan çık.' }],
    hiz_bari: [{ kim: 'Kavis', soz: 'Ana motor açıldı. Gezegenden uzaklaştıkça hızın artar.' }],
    harita: [{ kim: 'Kavis', soz: 'Kızıl Asteroit Kuşağı haritada işaretli.' }],
    damar: [{ kim: 'Kavis', soz: 'Yakut damarlı kayalar önünde. Parlayan komşuyu kırdıkça daha çok maden çıkar.' }],
    cekirdek: [{ kim: 'Kavis', soz: 'Kırık Çekirdek\'te kullanılabilir Öz var. Halkayı orada doldurabiliriz.' }],
    bekci: [{ kim: 'Kavis', soz: 'Bekçi uyandı. Canı yarıya inince destek çağırır.' }],
    ikinci_silah: [{ kim: 'Kavis', soz: 'Bekçiden bir Yıldırım silahı çıktı. Tak ve dene.' }],
    sicrama: [
        { kim: 'Sencar', soz: 'Burası Otrar. Sistem sınırında kimliksiz bir gemi görüyorum.', yuz: 'pervin' },
        { kim: 'Sencar', soz: 'Kimliğin kayıtlarda yok. Yanaş. Silahların kapalı olsun.', yuz: 'pervin' },
    ],
    isik: [{ kim: 'Sencar', soz: 'Seni izliyorum. İstasyon içeride, yavaş gel.', yuz: 'pervin' }],
    yagma: [
        { kim: 'Sencar', soz: 'Üç aydır merkezden konvoy gelmiyor. Dün gece biri bu sistemde vuruldu.', yuz: 'pervin' },
        { kim: 'Sencar', soz: 'Sen de o yönden geldin. Enkaza git, ne bulursan bana getir.', yuz: 'pervin' },
        { kim: 'Sencar', soz: 'Kokpitle yola çıkılmaz. Tersanede üç gövde var, birini al.', yuz: 'pervin' },
    ],
    yagma_1: [{ kim: 'Kavis', soz: 'İlk gemi boş. Gövdesi sağlam, reaktörü çalışmıyor.' }],
    yagma_2: [{ kim: 'Kayıt 9', soz: 'Yüke dokunmadılar. Reaktördeki Öz\'ü çekip gittiler.', yuz: 'yagma' }],
    yagma_3: [{ kim: 'Kayıt 9', soz: 'Sandıklar Suyab\'dan yüklendi. Ne taşıdığımızı bize söylemediler.', yuz: 'yagma' }],
    sonmus: [{ kim: 'Kavis', soz: 'Üç geminin de Öz\'ü çekilmiş. Yükleme kaydında Suyab yazıyor.' }],
    muhur: [
        { kim: 'Sencar', soz: 'Sandıklar Suyab\'dan çıkmış. Sevkiyat kaydı Menua\'da, ona sor.', yuz: 'pervin' },
        { kim: 'Sencar', soz: 'Yol uzun. Öz\'ünü hesapla, yolda kimse sana bedava vermez.', yuz: 'pervin' },
    ],
    iz: [
        { kim: 'Menua', soz: 'O konvoyun başında Muvatal vardı. Rotadan çıktı, sinyali VN-83-2\'de kesildi.', yuz: 'dogan' },
        { kim: 'Menua', soz: 'Dönüş için Öz\'ün kalmaz. Yolda doldurmayı planla.', yuz: 'dogan' },
    ],
    kervan_0: [{ kim: 'Kavis', soz: 'Gemiler Öz sızdırıyor. Yanlarında dur, sızıntıyı kapatayım.' }],
    kervan_1: [{ kim: 'Muvatal\'ın kaydı', soz: 'Yükü merkeze teslim etmiyorum. Emri ben verdim, sorumlusu benim.', yuz: 'defter' }],
    kervan_2: [{ kim: 'Muvatal\'ın kaydı', soz: 'Bizi değil, yükü izliyorlar. Öz\'ün kokusunu alıyorlar.', yuz: 'defter' }],
    yuk: [
        { kim: 'Kavis', soz: 'Üç gemi de hasarsız. Depolarındaki Öz sonuna kadar çekilmiş.' },
        { kim: 'Kavis', soz: 'Seyir kaydına göre yük saf Öz, çıkış yeri Abzu. Kaydın tamamını Sarkel çözebilir.' },
        { kim: 'Kavis', soz: 'Suyab\'dan Sarkel\'e 159 Öz gerek, Halkamız 100 taşıyor. İstasyondan Derin Keşif Halkası al, 170 taşır.' },
    ],
    sir: [
        { kim: 'Argiş', soz: 'Bütün istasyonların Öz\'ü tek yerden geliyormuş: Abzu\'dan. Bize yıllarca başka şey söylediler.', yuz: 'selime' },
        { kim: 'Argiş', soz: 'Muvatal yükü geri götürüyor. Merkeze, Çöküş\'ün içine.', yuz: 'selime' },
        { kim: 'Argiş', soz: 'Üç hanedan da bu kaydı istiyor. Elçileri Balasagun\'da, önce onlarla konuş.', yuz: 'selime' },
    ],
    taraf: [
        { kim: 'İdrimi, Karkas elçisi', soz: 'Dış istasyonların Öz borcunu biz tutuyoruz. Yanımızda dur, ağır gövdemizle uç.' },
        { kim: 'Puduhepa, Zemheri elçisi', soz: 'Haritaları ve kapıları biz biliriz. Kaydı bize getir, hızlı gövdemizle uç.' },
        { kim: 'Zimri, Sürgün sözcüsü', soz: 'Bizim istasyonumuz yok, herkesin enkazı bizim. Bizimle gelirsen dronların olur.' },
    ],
    emir_demirkor: [{ kim: 'İdrimi', soz: 'TS-32-9\'da bir konvoyumuz yolda kaldı. Yanına git, varana kadar koru.' }],
    emir_ayaz: [{ kim: 'Puduhepa', soz: 'TS-32-9\'daki sinyal kulemize saldırıyorlar. Bir dakika ayakta tutman yeter.' }],
    emir_surgun: [{ kim: 'Zimri', soz: 'TS-32-9\'da terk edilmiş bir Karkas kruvazörü var. Çekirdeğini patlat, enkazı bize kalsın.' }],
    emir2_demirkor: [{ kim: 'İdrimi', soz: 'Konvoyun yerini bir kaptan satmış, borcunu sildirmek için. TS-52-7\'de saklanıyor. Onu indir.' }],
    emir2_ayaz: [{ kim: 'Puduhepa', soz: 'Kulemize yaratıkları bir Karkas kruvazörünün vericisi çağırıyormuş. Enkazı TS-52-7\'de. Çekirdeğini patlat.' }],
    emir2_surgun: [{ kim: 'Zimri', soz: 'TS-52-7\'den bir Karkas konvoyu geçiyor. Koru, parasını al. Ya da soy, yükünü al. İkisi de bizim işimize yarar.' }],
    kapi: [
        { kim: 'Argiş', soz: 'Kayıtta ikinci bir adres var: TS-61-7. Orada yüz yıldır kapalı duran bir Kapı olmalı.', yuz: 'selime' },
        { kim: 'Kavis', soz: 'Kapı, gemileri merkeze tek adımda taşıyan bir halkaymış. Taraması bir dakika sürer, yanından ayrılma.' },
    ],
    kapi_basladi: [{ kim: 'Kavis', soz: 'Tarama başladı. Yayını duyan geliyor.' }],
    kapi_yandi: [{ kim: 'Kavis', soz: 'Kapı bir an yandı. Öbür ucu Eridu\'yu gösterdi, sonra kapandı.' }],
    rakip: [
        { kim: 'Kavis', soz: 'Kapı yanınca bir gemi daha geldi: Adapa. Aynı kaydın peşinde, RS-99-8\'e çekildi.' },
        { kim: 'Adapa', soz: 'Kaydı bana bırak ve dön. Üç avcım seni çoktan gördü.' },
    ],
    kararan: [
        { kim: 'Kavis', soz: 'Adapa\'nın günlüğünde son satır şu: Kaneş\'in Öz hattı bu gece kesiliyor.' },
        { kim: 'Kavis', soz: 'Kaneş yakın. Hat kesilmeden varabiliriz.' },
    ],
    olcum: [
        { kim: 'Kaneş komutanı', soz: 'Hat kesildi, ışıkları kapattık. Yedekle üç gün dayanırız.' },
        { kim: 'Puduhepa', soz: 'Bu yalnız Kaneş\'in derdi değil. Zalpa\'ya gel, sana bir yıldızın ölçümünü göstereceğim.' },
    ],
    gozlemevi: [
        { kim: 'Puduhepa', soz: 'Ölçümü PT-15-4\'teki gözlemevi yapıyordu. Üç haftadır sesi çıkmıyor.' },
        { kim: 'Puduhepa', soz: 'Git, son kaydını dinle. Neyle karşılaşacağımızı bilelim.' },
    ],
    noktalar: [
        { kim: 'Kavis', soz: 'Gözlemevinde kimse kalmamış, ama aletler ölçmeye devam etmiş. Son sayfa PT-25-1\'i gösteriyor.' },
        { kim: 'Puduhepa', soz: 'PT-25-1 bir yılda yarı yarıya söndü. Yaşlı değil, Öz\'ü çekiliyor.' },
        { kim: 'Puduhepa', soz: 'Çevresinde üç sondamız var. Verileri yalnız yanına gelen gemiye verirler.' },
    ],
    sonda_1: [{ kim: 'Kavis', soz: 'İlk sonda: çekirdek sıcaklığı düşüyor.' }],
    sonda_2: [{ kim: 'Kavis', soz: 'İkinci sonda: düşüş her saat hızlanıyor.' }],
    cokus: [{ kim: 'Kavis', soz: 'Son sonda: yıldız içine çöküyor. Kırk beş saniyemiz var, merkezden uzaklaş.' }],
    kurtulan: [
        { kim: 'Kavis', soz: 'PT-25-1 artık haritada yok.' },
        { kim: 'Puduhepa', soz: 'Çevredeki yerleşimler Arpad\'a kaçtı. Oraya geç, ne gördüklerini öğren.' },
    ],
    yarik: [
        { kim: 'Arpad komutanı', soz: 'Bir gecede iki bin kişi geldi. Çoğu aynı şeyi anlattı: çöküşün içinden bir yaratık çıkmış.' },
        { kim: 'Arpad komutanı', soz: 'Arkalarında bir yarık açık kaldı, NU-31-2\'de. İçinden çıkanları kesersen kapanır.' },
    ],
    anzu: [
        { kim: 'Kavis', soz: 'Yarık kapandı. İçinden çıkanların hepsi aynı yere dönüyordu: NU-40-1\'deki kara deliğe.' },
        { kim: 'Zimri', soz: 'Orada yaşayana Anzu diyoruz. Sönen yıldızların Öz\'üyle besleniyor.' },
    ],
    rapor: [
        { kim: 'Kavis', soz: 'Anzu\'nun içinden altı ayrı yıldızın Öz\'ü çıktı.' },
        { kim: 'Puduhepa', soz: 'Altısının da yerini biliyorum. Terka\'ya gel, haritayı birlikte çizelim.' },
    ],
    karne: [
        { kim: 'Puduhepa', soz: 'Sönen yıldızlar tek bir çizgi üzerinde. Çizgi Abzu\'dan başlıyor, dışarı ilerliyor.' },
        { kim: 'Puduhepa', soz: 'Merkez kuruyor ve yıldızlardan çekiyor. Samosat\'a haber ver, Öz\'ü sınırlasınlar.' },
    ],
    kendi: [
        { kim: 'Samosat komutanı', soz: 'Bugünden sonra içerideki istasyonlar gemi başına altmış Öz verir. Fazlası yok.' },
        { kim: 'Samosat komutanı', soz: 'Kalanını kendin çıkaracaksın. KT-41-1\'in kuşağında temiz damar var.' },
    ],
    multeci: [{ kim: 'Mülteci kaptanı', soz: 'Amida\'dayız, on dört gemi. Depolarımız boş, kimse Öz vermiyor.' }],
    muvatal_ver: [
        { kim: 'Mülteci kaptanı', soz: 'Yola çıkıyoruz. Aradığın adamı gördük: Muvatal, JS-28-6\'da motorunu onarıyor.' },
    ],
    muvatal_al: [
        { kim: 'Kavis', soz: 'Konvoy Amida\'da kaldı. Yük listesinde bir ad geçiyor: Muvatal, son görüldüğü yer JS-28-6.' },
    ],
    yuk_kimin: [
        { kim: 'Muvatal', soz: 'Beni bulduysan kaydı okudun. Bu Öz Abzu\'dan çekildi, geri götürüyorum.', yuz: 'defter' },
        { kim: 'Muvatal', soz: 'Kalp onsuz kuruyor. Hanedanın isterse dış kol bir yıl ışık görür, sonra herkes söner.', yuz: 'defter' },
    ],
    kuyruk_muvatal: [
        { kim: 'Muvatal', soz: 'Önden gidiyorum. Ekbatan\'a uğra, yaptığını duymuşlardır.', yuz: 'defter' },
        { kim: 'Kavis', soz: 'Ekbatan bir depoya uzak, yol istasyonlardan geçiyor. Önce Karkamış\'ta duralım.' },
    ],
    kuyruk_hanedan: [
        { kim: 'Kavis', soz: 'Yük dış kola gidiyor. Muvatal karşı koymadı, boş gemiyle merkeze döndü.' },
        { kim: 'Kavis', soz: 'Onun yolundan gidiyoruz: Ekbatan. Bir depoya uzak, önce Karkamış\'ta duralım.' },
    ],
    depo: [
        { kim: 'Karkamış komutanı', soz: 'Karne kuyruğunda silah çekildi. Bir kaptan istasyonun Öz deposunu boşaltıp kaçtı.' },
        { kim: 'Karkamış komutanı', soz: 'FP-97-3\'te görüldü. Onu indir, deponu çaldığı Öz\'le doldur, gerisi buraya döner.' },
    ],
    ekbatan: [
        { kim: 'Karkamış komutanı', soz: 'Hat yeniden açıldı. Kuyruk bu gece ilk kez sessiz.' },
        { kim: 'Kavis', soz: 'Deponun tamamı dolu. Ekbatan\'a Ugarit üzerinden varırız.' },
    ],
    hatra: [
        { kim: 'Ekbatan komutanı', soz: 'Yükün haberi senden önce geldi. Burada kimse sana kızmıyor, herkes yolunu soruyor.' },
        { kim: 'Ekbatan komutanı', soz: 'Merkeze giden yolda açık tek istasyon kaldı: Hatra.' },
    ],
    isiklar: [
        { kim: 'Hatra komutanı', soz: 'Bundan sonrası karanlık. İçerideki altı istasyonu yaratıklar tutuyor.' },
        { kim: 'Hatra komutanı', soz: 'Muhafızını yendiğin istasyon yeniden açılır: yanaş, depoyu doldur, düşersen orada uyan. Üçü yanarsa Eridu\'ya sefer kalkar.' },
        { kim: 'Hatra komutanı', soz: 'Araları uzun, yüz Öz\'lük depo yetmez. Yola çıkmadan Derin Keşif Halkası tak.' },
    ],
    isik_yandi: [{ kim: 'Kavis', soz: 'Işıklar yandı, depo doldu. Yanaş ki düşersen burada uyanasın.' }],
    arsiv: [{ kim: 'Kavis', soz: 'Üç istasyon yanıyor. Eridu\'daki Kapı da uyandı, içinden bir yayın geliyor.' }, { kim: 'Kavis', soz: 'Eridu\'ya depo yetmez. Işığını yaktığın bir istasyona yanaş, haritadan sefere bin.' }],
    abzu: [
        { kim: 'Labarna\'nın kaydı', soz: 'Ben Labarna, Abzu\'nun bekçisiyim. Kalp kırk yıldır kuruyor. Size söylemedim, çünkü çaresi yoktu.' },
        { kim: 'Kavis', soz: 'Kapı açık. Öbür ucu Abzu. Hazır olunca geç.' },
    ],
    labarna: [
        { kim: 'Labarna', soz: 'Üç hanedanın gövdesini de ben çizdim. Kalbe hiçbirini yaklaştırmam.' },
        { kim: 'Kavis', soz: 'Canı azaldıkça gövde değiştirecek. Önce Karkas, sonra Zemheri, sonra Sürgün.' },
    ],
    labarna_dustu: [{ kim: 'Kavis', soz: 'Kalkanımız ona yetmiyor. Hatra\'ya sefer var: Kredi\'yi parçaya çevir, sonra Kapı\'dan yeniden geç.' }],
    kopus_muvatal: [
        { kim: 'Muvatal', soz: 'Yükü kalbe bıraktım. Yetmedi, ama size zaman kazandırdı. Uzaklaş.', yuz: 'defter' },
    ],
    kopus_hanedan: [{ kim: 'Kavis', soz: 'Kalpte Öz kalmamış. Merkez kendini taşıyamıyor. Uzaklaş.' }],
    son: [
        { kim: 'Kavis', soz: 'Hatra\'dayız. Merkez yok. Dış koldaki yıldızlar sönmeyi bıraktı.' },
        { kim: 'Sencar', soz: 'Otrar\'ın ışıkları yanıyor. Kimliğini kayda geçirdim, artık bir adın var.', yuz: 'pervin' },
    ],
    g_fener: [{ kim: 'Sencar', soz: 'VM-91-4\'teki sinyal kulemiz üç aydır yayın yapmıyor. Yolunun üstünde, bir bak.', yuz: 'pervin' }],
    g_fener_son: [{ kim: 'Sencar', soz: 'Kule yeniden yayında. O hattı artık görebiliyorum.', yuz: 'pervin' }],
    g_kor: [{ kim: 'Sencar', soz: 'YL-39-6\'da zengin bir yakut damarı var. Oraya giden madenciden haber yok.', yuz: 'pervin' }],
    g_kor_son: [{ kim: 'Kavis', soz: 'Madencinin gemisi burada değil. Sağ çıkmış, geri dönmemiş.' }],
    g_golge: [{ kim: 'Menua', soz: 'VN-81-5\'te bir kruvazör enkazı var. Muvatal\'ın yakıt gemisiydi.', yuz: 'dogan' }],
    g_golge_son: [{ kim: 'Menua', soz: 'Depoları boşmuş. Muvatal Öz\'ü yola çıkmadan aktarmış.', yuz: 'dogan' }],
    g_kanca: [{ kim: 'Menua', soz: 'VM-78-3\'ü Erra tutuyor. Geçen her geminin Halkasını söküyor.', yuz: 'dogan' }],
    g_kanca_son: [{ kim: 'Menua', soz: 'Erra düştü. Bu gece iki konvoy yola çıkabilir.', yuz: 'dogan' }],
    g_kapsul: [{ kim: 'Muvatal\'ın kaydı', soz: 'Kaydın ikinci yarısını VP-24-5\'te bir kaptana bıraktım. Onu benden önce bulmayın.' }],
    g_kapsul_son: [{ kim: 'Muvatal\'ın kaydı', soz: 'Öz\'ü geri götürüyorum. Bunu benden önce kimse denemedi.' }],
    g_borc: [{ kim: 'Balasagun komutanı', soz: 'UR-52-2\'deki kruvazör enkazında Karkas\'ın borç defteri duruyor. Çekirdeği patlat, defter de yansın.' }],
    g_borc_son: [{ kim: 'Balasagun komutanı', soz: 'Defter yandı. Bu ay yedi istasyon borç ödemeyecek. Kimin yaptığını kimse sormuyor.' }],
    g_elci: [{ kim: 'Puduhepa', soz: 'İkinci elçimiz RS-99-1\'de kayboldu. Gemisi hâlâ uçuyor, ama çağrılara başkası cevap veriyor.' }],
    g_elci_son: [{ kim: 'Puduhepa', soz: 'Gemiyi Adapa\'nın adamları almış. Elçimiz kaçış kapsülünde, yaşıyor.' }],
    g_gozcu: [{ kim: 'Puduhepa', soz: 'NT-97-2\'deki kule sönen yıldızı ilk gören yerdi. Yaratıklar üstünde, bir dakika ayakta tut.' }],
    g_gozcu_son: [{ kim: 'Puduhepa', soz: 'Kayıtlar geldi. Sönme on bir yıl önce başlamış, bize üç yıl önce söylendi.' }],
    g_gecit: [{ kim: 'Arpad komutanı', soz: 'NT-29-2\'de bir muhafız kaçanların yolunu kesti. Yenersen dört yüz kişi daha buraya varır.' }],
    g_gecit_son: [{ kim: 'Arpad komutanı', soz: 'Yol açık. İlk gemiler yanaştı, içlerinde on bir çocuk var.' }],
    g_suzgec: [{ kim: 'Terka komutanı', soz: 'Hastanemizin hava süzgeçleri elmasla çalışıyor. LT-56-1\'in kuşağında temiz damar var.' }],
    g_suzgec_son: [{ kim: 'Terka komutanı', soz: 'Süzgeçler takıldı. Bir ay kimse maskeyle uyumayacak.' }],
    g_karaborsaci: [{ kim: 'Zimri', soz: 'Biri karne Öz\'ünü çalıp üç katına satıyor. KT-32-5\'te saklanıyor. Bizden değil, onu indir.' }],
    g_karaborsaci_son: [{ kim: 'Zimri', soz: 'Çaldığı Öz\'ü Samosat\'a bıraktık. Bizden geldiğini söylemedik, inanmazlardı.' }],
    g_son_konvoy: [{ kim: 'Mülteci kaptanı', soz: 'JS-26-8\'de bir konvoyumuz daha var, motorları yavaş. Peşlerinde avcılar var, varana kadar koru.' }],
    g_son_konvoy_son: [{ kim: 'Mülteci kaptanı', soz: 'Hepsi vardı. Bu yıl ilk kez kimseyi yolda bırakmadık.' }],
    g_yirtik: [{ kim: 'Ekbatan komutanı', soz: 'FM-28-1\'de bir yarık büyüyor, istasyona doğru. İçindekiler kesilince kapanıyor.' }],
    g_yirtik_son: [{ kim: 'Ekbatan komutanı', soz: 'Yarık kapandı. Yenisi açılana kadar birkaç ayımız var.' }],
    g_filo: [{ kim: 'Hatra komutanı', soz: 'Üç hanedan bir kez birlikte uçtu, merkezi kurtarmaya. Amiral gemileri FK-60-7\'de, yaratıklar içinde yuva yapmış.' }],
    g_filo_son: [{ kim: 'Hatra komutanı', soz: 'O filodan kimse dönmemişti. Artık yuva da değil.' }],
    g_son_yayin: [{ kim: 'Hatra komutanı', soz: 'FJ-89-5\'teki kule merkezin son yayınını tutuyor. Ayakta kalırsa ne dediğini dinleriz.' }],
    g_son_yayin_son: [{ kim: 'Hatra komutanı', soz: 'Yayın kırk yıllık. Labarna hep aynı şeyi söylüyor: Kalp kuruyor, buraya gelmeyin.' }],
};

export const hikayeYeri = (kod: string): HikayeYeri | null =>
    (Object.prototype.hasOwnProperty.call(HIKAYE_YERLERI, kod) ? HIKAYE_YERLERI[kod] : null);

/** Kayıttaki sayının adımı (tablonun dışındaysa en yakın uç). */
export const adimBul = (i: number): Adim => ADIMLAR[Math.max(0, Math.min(ADIMLAR.length - 1, Math.floor(i) || 0))];

/** Pilotun adımı, verdiği kararlara göre: görev satırı, yer, karşılaşma ve telsiz. */
export function adimBak(k: { hikaye: number; karar?: Record<string, string> }): Adim {
    const a = adimBul(k.hikaye), s = a.karar ? k.karar?.[a.karar] : undefined, isik = isiklar(k);
    if (a.t === 'yak') return { ...a, hedef: `${a.hedef} · ${isik.length}/${ISIK_GEREK}`, yer: DUSMUS_ISTASYON.find(q => !isik.includes(q)) ?? a.yer };
    if (a.kod === 'abzu' && k.karar?.abzu) return { ...a, telsiz: 'labarna_dustu' };   // Kapı'dan geçmiş, Labarna'ya yenilmiş
    if (!a.karar) return a;
    const varsayilan = Object.keys(a.kararla ?? {})[0] ?? Object.keys(TELSIZ).find(q => q.startsWith(`${a.telsiz}_`))!.slice(a.telsiz!.length + 1);
    const son = s && TELSIZ[`${a.telsiz}_${s}`] ? s : varsayilan;
    return { ...a, ...a.kararla?.[son], telsiz: `${a.telsiz}_${son}` };
}

/** Adımın haritadaki yer kodu: karşılaşma isteyen adım yıldızı değil karşılaşmayı, kazı adımı kuşağı gösterir. */
export const adimYeri = (a: Pick<Adim, 't' | 'yer' | 'obj' | 'zincir'>): string => (a.t !== 'obj' ? a.yer : a.zincir ? `${a.yer}/b1` : `${a.yer}/olay_${a.obj}`);

/** Pilotun yeniden yaktığı düşmüş istasyonlar. */
export const isiklar = (k: { karar?: Record<string, string> }): string[] => (k.karar?.isiklar ?? '').split(',').filter(Boolean);

/** Adımın sırası; bilinmeyen kod yazım hatasıdır. */
export function adimNo(kod: string): number {
    const i = ADIMLAR.findIndex(a => a.kod === kod);
    if (i < 0) throw new Error(`hikâye adımı yok: ${kod}`);
    return i;
}

/** Açılış sürüyor mu (Sultanhanı'na ilk yanaşmadan önce)? */
export const acilista = (i: number): boolean => i <= adimNo(ACILIS_SON);
