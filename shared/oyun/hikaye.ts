// Hikâye (docs/KITAP.md, TASARIM §11): pilot başına tek sıralı adım (kayıtta `hikaye`).
// Adım, bir hana yanaşınca ya da bir hikâye yerinin boss'u yenilince geçilir. Hikâye yerleri
// tayfaya özel dünyalardır (evren.ts: yer anahtarı `KOD/ad@tayfa`); sırası gelmeden girilmez.
// Bu dosya yalnız veri: yeni perde çoğunlukla buraya satır ekler. Metinler kitabın kısaltılmışı:
// her an tam ekran (istemci: arayuz/hikayeAni.ts), az okuma, tek cümle.

export interface HikayeYeri {
    /** Bulunduğu sistemin kodu (han adı ya da adres). */
    sistem: string;
    ad: string;
    /** Boss'un adı; parçası kesin düşer. */
    boss: string;
}

/** Hikâye yerleri: kod `SİSTEM/ad`. Yıldız haritasında yalnız sırası gelince görünür. */
export const HIKAYE_YERLERI: Record<string, HikayeYeri> = {
    'Sultanhanı/yagma': { sistem: 'Sultanhanı', ad: 'Yağmalanmış kervan', boss: 'Yağmacı' },
    // Ağzıkara ile Alay arasında, yoldan ~2.000 ışık yılı (tehlike 1,7, seviye 5, ganimet ●●).
    'VN-83-2/kervan': { sistem: 'VN-83-2', ad: 'Sessiz Kervan', boss: 'Özyiyen' },
};

/** Hikâye anının bir karesi: tam ekran görsel ve tek cümle (az okuma). */
export interface Kare {
    /** Görsel: dosya (`public/assets/hikaye/<dosya>.webp`, 16:9) ve ne olduğu (yoksa yer tutucu yazısı). */
    gorsel: [string, string];
    /** Konuşan; yoksa anlatıcı. */
    kim?: string;
    /** Tek kısa cümle (en çok ~20 kelime). */
    soz: string;
    /** Yazının yanı: görselin boş tarafı. Varsayılan sol. */
    yan?: 'sol' | 'sag';
}

export interface Adim {
    perde: number;
    /** Anın başlığı (2-4 kelime). */
    baslik: string;
    /** Kareler sırayla gösterilir; görev satırı ve düğmeler sonuncuda. */
    kareler: Kare[];
    /** Görev satırı. */
    hedef: string;
    /** Tetik: `yer` hanına yanaş ya da `yer` hikâye yerinin boss'unu yen. 'son': devamı yazılıyor. */
    t: 'yanas' | 'yen' | 'son';
    yer: string;
    /** Adım geçilince verilen Gövde Plakası. */
    plaka?: number;
}

export const PERDE_ADI: Record<number, string> = { 1: 'Son Kervan', 2: 'Kararan Yol' };

export const ADIMLAR: Adim[] = [
    {
        perde: 1, baslik: 'Yolun Dış Ucu',
        kareler: [
            { gorsel: ['sultanhani', 'Sultanhanı; arkasında sönük 1. Kadim Kapı'], soz: 'Sultanhanı. Sarmal Yol\'un dış ucu; ardında sönük 1. Kadim Kapı.' },
            { gorsel: ['pervin', 'Pervin, Sultanhanı hancısı'], kim: 'Pervin', soz: 'Üç aydır içeriden kervan gelmiyor. Dün gece kendi göğümüzde bir kervan pusuya düşürüldü. Git bak.' },
        ],
        hedef: 'Yağmalanmış kervana git, Yağmacı\'yı yen · Yıldız haritası (M)', t: 'yen', yer: 'Sultanhanı/yagma',
    },
    {
        perde: 1, baslik: 'Sönmüş Devreler',
        kareler: [{ gorsel: ['yagma', 'Yağmalanmış kervan: altın devreleri sönmüş gemiler'], soz: 'Altın devreleri sönmüş, ambarı boş. Sandıklarda Ağzıkara\'nın mührü var.', yan: 'sag' }],
        hedef: 'Sultanhanı\'na yanaş · bulduğun yanaşana kadar riskte', t: 'yanas', yer: 'Sultanhanı',
    },
    {
        perde: 1, baslik: 'Ağzıkara Mührü',
        kareler: [{ gorsel: ['pervin', 'Pervin, Sultanhanı hancısı'], kim: 'Pervin', soz: 'Mühür Ağzıkara\'nın; Doğan bilir. Yol altı sıçrama. Yakıtını hesapla: öz bedava değil.' }],
        hedef: 'Ağzıkara Han\'a yanaş · Galaksi haritası (H)', t: 'yanas', yer: 'Ağzıkara Han',
    },
    {
        perde: 1, baslik: 'Kervanbaşının İzi',
        kareler: [{ gorsel: ['dogan', 'Doğan, Ağzıkara hancısı'], kim: 'Doğan', soz: 'Son kervan Ilgaz\'ındı. Yoldan saptı, sinyali VN-83-2\'de kesildi. Oraya bir depo yetmez.' }],
        hedef: 'Sessiz Kervan\'ı bul (VN-83-2), Özyiyen\'i yen', t: 'yen', yer: 'VN-83-2/kervan',
    },
    {
        perde: 1, baslik: 'Mühürlü Yük',
        kareler: [
            { gorsel: ['kervan', 'Sessiz Kervan: turuncu yıldızın önünde ışıksız üç gemi'], soz: 'Üç gemi de hasarsız, ama karanlık. Yakıtları sonuna dek çekilmiş.', yan: 'sag' },
            { gorsel: ['defter', 'Kervanbaşı Ilgaz\'ın astral kayıt levhası'], soz: 'Ilgaz\'ın kayıt levhası: «Yük: saf Öz. Ulu Han\'dan. Mühürlü.»' },
        ],
        hedef: 'Levhayı Alay Han\'a götür', t: 'yanas', yer: 'Alay Han', plaka: 1,
    },
    {
        perde: 1, baslik: 'Ulu Han\'ın Sırrı',
        kareler: [{ gorsel: ['selime', 'Selime, Alay hancısı'], kim: 'Selime', soz: 'Hanların özü Ulu Han\'dan gelirmiş; kimse bilmezdi. Ilgaz içeri, Çöküş\'e doğru gitti.', yan: 'sag' }],
        hedef: 'Gövde Plakası senin: Gemi (G) penceresinde kilitli bir kareye bırak · 2. perde yazılıyor', t: 'son', yer: '',
    },
];

export const hikayeYeri = (kod: string): HikayeYeri | null =>
    (Object.prototype.hasOwnProperty.call(HIKAYE_YERLERI, kod) ? HIKAYE_YERLERI[kod] : null);

/** Kayıttaki sayının adımı (tablonun dışındaysa en yakın uç). */
export const adimBul = (i: number): Adim => ADIMLAR[Math.max(0, Math.min(ADIMLAR.length - 1, Math.floor(i) || 0))];
