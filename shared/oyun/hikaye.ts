// Hikâye (docs/KITAP.md, TASARIM §11, CLAUDE_DUZELTME_PLANI.md): pilot başına tek sıralı adım (kayıtta `hikaye`).
// İlk 15 adım pilota özel `YL-28-6` 5 bölgeli PoE 2 Riverbank açılışıdır (egitim.ts, sahneler.ts; her an atlanabilir);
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
    /** Adım geçilince verilen parçalar: [tür, nadirlik] listesi. */
    oduller?: readonly (readonly [TurId, Nadirlik])[];
    /** Adım geçilince verilen Gövde Plakası. */
    plaka?: number;
}

export const PERDE_ADI: Record<number, string> = { 1: 'Son Kervan', 2: 'Kararan Yol' };

/** surum 5-6 adım sırası. */
export const ESKI_ADIMLAR: readonly string[] = ['uyanis', 'enkaz', 'bagla', 'temas', 'isik', 'yagma', 'sonmus', 'muhur', 'iz', 'yuk', 'sir'];
/** surum 7 adım sırası. */
export const ESKI_ADIMLAR_7: readonly string[] = ['uyanis', 'kamera', 'enkaz', 'bagla', 'temas', 'hizli', 'bekci', 'sicrama', 'isik', 'yagma', 'sonmus', 'muhur', 'iz', 'yuk', 'sir'];
/** surum 8 adım sırası. */
export const ESKI_ADIMLAR_8: readonly string[] = ['uyanis', 'kamera', 'enkaz', 'yuva', 'bagla', 'temas', 'hizbari', 'damar_uc', 'damar', 'ekli', 'hizli', 'bekci', 'sicrama', 'isik', 'yagma', 'sonmus', 'muhur', 'iz', 'yuk', 'sir'];
/** Açılışın son adımı: Sultanhanı'na yanaşınca biter. */
export const ACILIS_SON = 'isik';

export const ADIMLAR: Adim[] = [
    // --- Bölge 1 · Dış Enkaz (YL-28-6) ---
    { kod: 'uyanis', perde: 1, baslik: 'Uyanış', hedef: 'Gemiyi hareket ettir', t: 'uzaklas', yer: '', telsiz: 'uyanis' },
    { kod: 'kamera', perde: 1, baslik: 'Görüş', hedef: 'Yakınlaş ve uzaklaş', t: 'ders', yer: 'kamera' },
    { kod: 'ilk_temas', perde: 1, baslik: 'İlk Temas', hedef: 'İki pasif Gezgin\'i temizle', t: 'temizle', yer: '', telsiz: 'ilk_temas' },
    // --- Bölge 2 · Sessiz Kervan (~1.800 br) ---
    { kod: 'enkaz', perde: 1, baslik: 'Sessiz Kervan', hedef: 'Kervan enkazına yaklaş', t: 'yaklas', yer: 'kervan', telsiz: 'enkaz', oduller: [['kalkan', 0], ['motor', 1], ['coklu', 1]] },
    { kod: 'izgara', perde: 1, baslik: 'Gemi ve Yuvalar', hedef: 'Kalkan (R), Motor ve Çoğaltıcı\'yı tak · Gemi (G)', t: 'ders', yer: 'izgara', telsiz: 'izgara' },
    { kod: 'taktik', perde: 1, baslik: 'Taktik Savaş', hedef: 'İki dalgayı temizle (Q, V, arkadan vuruş)', t: 'temizle', yer: 'kervan', telsiz: 'taktik' },
    // --- Bölge 3 · Gezegen Yörüngesi (~32.000 br) ---
    { kod: 'hiz_bari', perde: 1, baslik: 'Hız ve 1c', hedef: 'Shift ile 1c\'yi geç, bırakıp yavaşla', t: 'ders', yer: 'hiz_bari', telsiz: 'hiz_bari' },
    { kod: 'harita', perde: 1, baslik: 'Rota ve Otopilot', hedef: 'Tab haritasından Kızıl Kuşak\'ı seç, Shift\'le uç', t: 'yaklas', yer: 'kusak', telsiz: 'harita' },
    // --- Bölge 4 · Kızıl Asteroit Kuşağı (~55.000 br) ---
    { kod: 'damar', perde: 1, baslik: 'Maden Damarı', hedef: 'Parlayan kristallerle 3\'lü zincir kur', t: 'ders', yer: 'damar', telsiz: 'damar' },
    { kod: 'ekli', perde: 1, baslik: 'Ekli Muhafızlar', hedef: 'Mavi ve Mor ekli grupları yen', t: 'temizle', yer: 'kusak', telsiz: 'ekli' },
    { kod: 'ikinci_silah', perde: 1, baslik: 'İkinci Silah', hedef: 'Yıldırım\'ı tak ve yeni tuşuyla ateş et', t: 'ders', yer: 'ikinci_silah', telsiz: 'ikinci_silah' },
    // --- Bölge 5 · Kırık Çekirdek (~60.000 br) ---
    { kod: 'cekirdek', perde: 1, baslik: 'Kırık Çekirdek', hedef: 'Haritadan Kırık Çekirdek\'i seç, Shift\'le uç', t: 'yaklas', yer: 'cekirdek', telsiz: 'cekirdek' },
    { kod: 'bekci', perde: 1, baslik: 'Sistem Bekçisi', hedef: 'Kadim Bekçi\'yi yen ve ganimeti topla', t: 'temizle', yer: 'cekirdek', telsiz: 'bekci' },
    { kod: 'sicrama', perde: 1, baslik: 'İlk Sıçrama', hedef: 'Sultanhanı\'na sıçra · Sıçra (J)', t: 'varis', yer: 'Sultanhanı', telsiz: 'sicrama' },
    { kod: 'isik', perde: 1, baslik: 'Sultanhanı', hedef: 'İstasyona uç ve yanaş · Shift', t: 'yanas', yer: 'Sultanhanı', telsiz: 'isik' },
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
    ilk_temas: [{ kim: 'Saka', soz: 'Önde iki sürüklenen gölge. Henüz seni görmediler.' }],
    enkaz: [{ kim: 'Saka', soz: 'İleride bir kervan enkazı. Kayıt hâlâ atıyor.' }],
    izgara: [
        { kim: 'Kayıt 114', soz: 'Işıkları kapatın. Işığa geliyorlar. Hepsini kap—', yuz: 'yagma' },
        { kim: 'Saka', soz: 'Üç parça kurtarıldı: Kalkan, yeşil Motor ve Çoğaltıcı. Gemi penceresinde yerlerine tak.' },
    ],
    taktik: [{ kim: 'Saka', soz: 'Enkaz yankısı onları çekti. Roket, savuşturma ve arkadan vuruş zamanı.' }],
    temas_vuruldu: [{ kim: 'Saka', soz: 'Kızıl ışık toplanınca altından çık ya da V ile savuştur.' }],
    hiz_bari: [{ kim: 'Saka', soz: 'Hız barı açık. Gezegen çekiminden çıkıp 1c\'yi aş.' }],
    harita: [{ kim: 'Saka', soz: 'Kızıl Asteroit Kuşağı haritada. Seç ve Shift\'le bırak gemi götürsün.' }],
    damar: [{ kim: 'Saka', soz: 'Yedi kristallik yakut damarı. Parlayan komşuyu kırdıkça zincir katlanır.' }],
    ekli: [{ kim: 'Saka', soz: 'Kuşağın öbür ucunda ekli muhafızlar uyandı. Hedef kartından özelliklerini oku.' }],
    ikinci_silah: [{ kim: 'Saka', soz: 'Yıldırım ambarında. Izgaraya tak ve yeni tuşuyla dene.' }],
    cekirdek: [{ kim: 'Saka', soz: 'Karanlıkta Kırık Çekirdek atıyor. Halkayı o yakacak.' }],
    bekci: [{ kim: 'Saka', soz: 'Sistem Bekçisi uyandı. Yarı canda destek çağırır.' }],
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
