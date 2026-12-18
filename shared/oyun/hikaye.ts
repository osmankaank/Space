// Hikâye (docs/KITAP.md, TASARIM §11): pilot başına tek sıralı adım (kayıtta `hikaye`).
// İlk 14 adım pilota özel `YL-28-6` başlangıç sistemidir (sahneler.ts, ~10-15 dk, her an atlanabilir);
// sonrakiler ortak dünyada bir hana yanaşınca ya da hikâye yerinin boss'u yenilince geçilir.
// Üç büyük an tam ekrandır (istemci: arayuz/hikayeAni.ts); gerisi oynarken telsizden akar (TELSIZ).

import type { Nadirlik, TurId } from './parca';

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

/** Telsizde tek satır. */
export interface Satir {
    kim: string;
    soz: string;
    /** Konuşanın küçük resmi: `public/assets/hikaye/<yuz>.webp`. */
    yuz?: string;
}

/** Adımı bitiren olay. */
export type Tetik = 'uzaklas' | 'ders' | 'yaklas' | 'bagla' | 'temizle' | 'varis' | 'yanas' | 'yen' | 'son';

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
    /** Tam ekran an: yalnız büyük anlarda. Sırayla gösterilir; görev satırı ve düğmeler sonuncuda. */
    kareler?: Kare[];
    /** Adım başlarken telsizden akan satırlar (TELSIZ). */
    telsiz?: string;
    /** Adım geçilince verilen parça: tür ve nadirlik. */
    odul?: [TurId, Nadirlik];
    /** Adım geçilince verilen ek parça (ör. açılış enkazında kalkan + destek). */
    ekOdul?: [TurId, Nadirlik];
    /** Adım geçilince verilen Gövde Plakası. */
    plaka?: number;
}

export const PERDE_ADI: Record<number, string> = { 1: 'Son Kervan', 2: 'Kararan Yol' };

/** surum 5-6 adım sırası. */
export const ESKI_ADIMLAR: readonly string[] = ['uyanis', 'enkaz', 'bagla', 'temas', 'isik', 'yagma', 'sonmus', 'muhur', 'iz', 'yuk', 'sir'];
/** surum 7 adım sırası. */
export const ESKI_ADIMLAR_7: readonly string[] = ['uyanis', 'kamera', 'enkaz', 'bagla', 'temas', 'hizli', 'bekci', 'sicrama', 'isik', 'yagma', 'sonmus', 'muhur', 'iz', 'yuk', 'sir'];
/** Açılışın son adımı: Sultanhanı'na yanaşınca biter. */
export const ACILIS_SON = 'isik';

export const ADIMLAR: Adim[] = [
    // --- Pilota özel 10-15 dakikalık başlangıç sistemi (YL-28-6) ---
    { kod: 'uyanis', perde: 1, baslik: 'Uyanış', hedef: 'Işığa uç', t: 'uzaklas', yer: '', telsiz: 'uyanis' },
    { kod: 'kamera', perde: 1, baslik: 'Görüş', hedef: 'Yakınlaş, uzaklaş', t: 'ders', yer: 'kamera' },
    { kod: 'enkaz', perde: 1, baslik: 'Ölü Yankı', hedef: 'Ölü gemiye yaklaş', t: 'yaklas', yer: '', telsiz: 'enkaz', odul: ['coklu', 0], ekOdul: ['kalkan', 0] },
    { kod: 'yuva', perde: 1, baslik: 'Yuva ve Döndürme', hedef: 'Kalkanı döndür (R) ve mavi yuvaya tak · Gemi (G)', t: 'ders', yer: 'yuva', telsiz: 'yuva' },
    { kod: 'bagla', perde: 1, baslik: 'İlk Bağ', hedef: 'Çoğaltıcı\'yı lazerin yanına bağla · Gemi (G)', t: 'bagla', yer: '', telsiz: 'bagla' },
    { kod: 'temas', perde: 1, baslik: 'Temas', hedef: 'Dört dalgayı temizle', t: 'temizle', yer: '', telsiz: 'temas' },
    { kod: 'hizbari', perde: 1, baslik: 'Rota ve Hız', hedef: 'Tab veya mini haritadan Yakut Damarı\'nı seç', t: 'ders', yer: 'hedefSec', telsiz: 'hizbari' },
    { kod: 'damar_uc', perde: 1, baslik: 'Hızlı Uçuş', hedef: 'Shift\'e basılı tut, damara uç', t: 'yaklas', yer: 'damar', telsiz: 'damar_uc' },
    { kod: 'damar', perde: 1, baslik: 'İlk Damar', hedef: 'Parlayan kristalleri kır, maden topla', t: 'ders', yer: 'damar', telsiz: 'damar' },
    { kod: 'ekli', perde: 1, baslik: 'Nadir Muhafız', hedef: 'Ekli düşmanı yen', t: 'temizle', yer: 'damar', telsiz: 'ekli' },
    { kod: 'hizli', perde: 1, baslik: 'Çekirdek', hedef: 'Shift\'le Kadim Çekirdek\'e uç', t: 'yaklas', yer: 'bekci', telsiz: 'hizli' },
    { kod: 'bekci', perde: 1, baslik: 'Sistem Bekçisi', hedef: 'Kadim Bekçi\'yi yok et', t: 'temizle', yer: 'bekci', telsiz: 'bekci' },
    { kod: 'sicrama', perde: 1, baslik: 'İlk Sıçrama', hedef: 'Sultanhanı\'na sıçra · Sıçra (J)', t: 'varis', yer: 'Sultanhanı', telsiz: 'sicrama' },
    { kod: 'isik', perde: 1, baslik: 'Tek Işık', hedef: 'Sultanhanı\'na uç ve yanaş · Hızlı uçuş (Shift)', t: 'yanas', yer: 'Sultanhanı', telsiz: 'isik' },
    // --- Ortak dünya: 1. Perde "Son Kervan" ---
    {
        kod: 'yagma', perde: 1, baslik: 'Yolun Dış Ucu',
        kareler: [
            { gorsel: ['sultanhani', 'Sultanhanı; arkasında sönük 1. Kadim Kapı'], soz: 'Sultanhanı. Sarmal Yol\'un dış ucu; ardında sönük 1. Kadim Kapı.' },
            { gorsel: ['pervin', 'Pervin, Sultanhanı hancısı'], kim: 'Pervin', soz: 'Üç aydır içeriden kervan gelmiyor. Dün gece kendi göğümüzde bir kervan pusuya düşürüldü. Git bak.' },
        ],
        hedef: 'Yağmalanmış kervana git, Yağmacı\'yı yen · Harita (M)', t: 'yen', yer: 'Sultanhanı/yagma',
    },
    { kod: 'sonmus', perde: 1, baslik: 'Sönmüş Devreler', hedef: 'Sultanhanı\'na yanaş', t: 'yanas', yer: 'Sultanhanı', telsiz: 'sonmus' },
    { kod: 'muhur', perde: 1, baslik: 'Ağzıkara Mührü', hedef: 'Ağzıkara Han\'a yanaş · Harita (H)', t: 'yanas', yer: 'Ağzıkara Han', telsiz: 'muhur' },
    { kod: 'iz', perde: 1, baslik: 'Kervanbaşının İzi', hedef: 'Sessiz Kervan\'ı bul (VN-83-2), Özyiyen\'i yen', t: 'yen', yer: 'VN-83-2/kervan', telsiz: 'iz' },
    {
        kod: 'yuk', perde: 1, baslik: 'Mühürlü Yük',
        kareler: [
            { gorsel: ['kervan', 'Sessiz Kervan: turuncu yıldızın önünde ışıksız üç gemi'], soz: 'Üç gemi de hasarsız, ama karanlık. Yakıtları sonuna dek çekilmiş.', yan: 'sag' },
            { gorsel: ['defter', 'Kervanbaşı Ilgaz\'ın astral kayıt levhası'], soz: 'Ilgaz\'ın kayıt levhası: «Yük: saf Öz. Ulu Han\'dan. Mühürlü.»' },
        ],
        hedef: 'Levhayı Alay Han\'a götür', t: 'yanas', yer: 'Alay Han', plaka: 1,
    },
    {
        kod: 'sir', perde: 1, baslik: 'Ulu Han\'ın Sırrı',
        kareler: [{ gorsel: ['selime', 'Selime, Alay hancısı'], kim: 'Selime', soz: 'Hanların özü Ulu Han\'dan gelirmiş; kimse bilmezdi. Ilgaz içeri, Çöküş\'e doğru gitti.', yan: 'sag' }],
        hedef: 'Gövde Plakası senin: Gemi (G) penceresinde kilitli bir kareye bırak · 2. perde yazılıyor', t: 'son', yer: '',
    },
];

/** Telsiz metinleri, tek yerde. "Saka" geminin kendi sesidir. */
export const TELSIZ: Record<string, Satir[]> = {
    uyanis: [{ kim: 'Saka', soz: 'Ana güç yok. Halka soğuk.' }, { kim: 'Saka', soz: 'Yedek devre tuttu. Motor senin.' }],
    enkaz: [{ kim: 'Saka', soz: 'Önde bir yankı. Kervan kodu. Cevap yok.' }],
    yuva: [
        { kim: 'Kayıt 114', soz: 'Işıkları kapatın. Işığa geliyorlar. Hepsini kap—', yuz: 'yagma' },
        { kim: 'Saka', soz: 'Ambarında sağlam bir Kalkan ve Çoğaltıcı var. Kalkan kendi mavi yuvasında güçlenir.' },
    ],
    bagla: [{ kim: 'Saka', soz: 'Şimdi Çoğaltıcı\'yı lazerin yanına bağla; tek taşla iki ışın atar.' }],
    temas: [{ kim: 'Saka', soz: 'Yankı kıpırdadı. Dört dalga geliyor.' }],
    temas_vuruldu: [{ kim: 'Saka', soz: 'Kızıl ışık toplanınca altından çık ya da V ile savuştur.' }],
    hizbari: [{ kim: 'Saka', soz: 'Hız barı açık: normal hız, gök cismi tavanı ve 1c sınırı orada görünür.' }],
    damar_uc: [{ kim: 'Saka', soz: 'Shift\'e basılı tut; gemi seçili hedefe kendisi döner ve varınca yavaşlar.' }],
    damar: [{ kim: 'Saka', soz: 'Parlayan kristale vur; zincir uzadıkça maden çoğalır.' }],
    ekli: [{ kim: 'Saka', soz: 'Dikkat — ekli bir muhafız uyandı. Hedef panelindeki özelliğini oku.' }],
    hizli: [{ kim: 'Saka', soz: 'Karanlıkta Kadim Çekirdek atıyor. Halkayı o yakar.' }],
    bekci: [{ kim: 'Saka', soz: 'Yalnız değil. Yarı canda destek çağırır.' }],
    sicrama: [
        { kim: 'Pervin', soz: 'Sultanhanı bandı. Dışarıda tek bir ışık görüyorum.', yuz: 'pervin' },
        { kim: 'Pervin', soz: 'Sensen Halkayı yak, gel.', yuz: 'pervin' },
    ],
    isik: [{ kim: 'Pervin', soz: 'Gördüm seni. İstasyon içeride, yanaş.', yuz: 'pervin' }],
    yagma_1: [{ kim: 'Saka', soz: 'İlk gemi sustu. Gövdesi sağlam, devreleri ölü.' }],
    yagma_2: [{ kim: 'Kayıt 9', soz: 'Bizi soymadılar. Işığımızı içtiler.', yuz: 'yagma' }],
    yagma_3: [{ kim: 'Kayıt 9', soz: 'Sandıkları Ağzıkara mühürledi. Bilen biri bulsun.', yuz: 'yagma' }],
    g_fener: [{ kim: 'Pervin', soz: 'VM-91-4\'te bir fenerimiz vardı. Üç aydır konuşmuyor. Yolunun üstü.', yuz: 'pervin' }],
    g_fener_son: [{ kim: 'Pervin', soz: 'Fener yandı. Arkanda bir ışık bıraktın.', yuz: 'pervin' }],
    g_kor: [{ kim: 'Pervin', soz: 'YL-39-6 kızıl bir dev. Madencisi dönmedi, ocağı hâlâ parlıyormuş.', yuz: 'pervin' }],
    g_kor_son: [{ kim: 'Saka', soz: 'Kristaller sustu. Burada çalışan kaçmış, ölmemiş.' }],
    g_golge: [{ kim: 'Doğan', soz: 'Ilgaz\'ın bir yük gemisi VN-81-5\'in gölgesinde kaldı. Kasaları ağırdır.', yuz: 'dogan' }],
    g_golge_son: [{ kim: 'Doğan', soz: 'Kasalarda yük yok, defter var. Ilgaz bizi oyalamış.', yuz: 'dogan' }],
    g_kanca: [{ kim: 'Doğan', soz: 'Kızıl Kanca VM-78-3\'te bekliyor. Yolcuyu değil, Halkasını ister.', yuz: 'dogan' }],
    g_kanca_son: [{ kim: 'Doğan', soz: 'Kanca düştü demek. Bu gece iki kervan çıkar.', yuz: 'dogan' }],
    g_kapsul: [{ kim: 'Ilgaz\'ın kaydı', soz: 'Kapsülü soğuk bir yıldıza bıraktım. VP-24-5. Arayan bulsun.' }],
    g_kapsul_son: [{ kim: 'Ilgaz\'ın kaydı', soz: 'Öz\'ü geri götürüyorum. Beni durdurma.' }],
    sonmus: [{ kim: 'Saka', soz: 'Üçünün de devreleri aynı yerden sönmüş. Mühür Ağzıkara\'nın.' }],
    muhur: [
        { kim: 'Pervin', soz: 'Mühür Ağzıkara\'nın; Doğan bilir.', yuz: 'pervin' },
        { kim: 'Pervin', soz: 'Yol altı sıçrama. Yakıtını hesapla: öz bedava değil.', yuz: 'pervin' },
    ],
    iz: [
        { kim: 'Doğan', soz: 'Son kervan Ilgaz\'ındı. Yoldan saptı, sinyali VN-83-2\'de kesildi.', yuz: 'dogan' },
        { kim: 'Doğan', soz: 'Oraya bir depo yetmez.', yuz: 'dogan' },
    ],
    kervan_1: [{ kim: 'Ilgaz\'ın kaydı', soz: 'Yükü içeri götürmüyorum artık.', yuz: 'defter' }],
    kervan_2: [{ kim: 'Ilgaz\'ın kaydı', soz: 'Bizi izlemiyorlar. Yükü izliyorlar.', yuz: 'defter' }],
};

export const hikayeYeri = (kod: string): HikayeYeri | null =>
    (Object.prototype.hasOwnProperty.call(HIKAYE_YERLERI, kod) ? HIKAYE_YERLERI[kod] : null);

/** Kayıttaki sayının adımı (tablonun dışındaysa en yakın uç). */
export const adimBul = (i: number): Adim => ADIMLAR[Math.max(0, Math.min(ADIMLAR.length - 1, Math.floor(i) || 0))];

/** Adımın sırası; bilinmeyen kod yazım hatasıdır. */
export function adimNo(kod: string): number {
    const i = ADIMLAR.findIndex(a => a.kod === kod);
    if (i < 0) throw new Error(`hikâye adımı yok: ${kod}`);
    return i;
}

/** Açılış sürüyor mu (Sultanhanı'na ilk yanaşmadan önce)? */
export const acilista = (i: number): boolean => i <= adimNo(ACILIS_SON);
