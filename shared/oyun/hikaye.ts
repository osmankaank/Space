// Hikâye (docs/KITAP.md, TASARIM §11): pilot başına tek sıralı adım (kayıtta `hikaye`).
// İlk 15 adım pilota özel `YL-28-6` 5 bölgeli PoE 2 Riverbank açılışıdır (egitim.ts, sahneler.ts; her an atlanabilir);
// sonrakiler ortak dünyada bir hana yanaşınca ya da hikâye yerinin boss'u yenilince geçilir.
// Bütün anlatım oynarken telsizden akar (TELSIZ).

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
    'Sultanhanı/yagma': { sistem: 'Sultanhanı', ad: 'Vurulan konvoy', boss: 'Namtar' },
    // Ağzıkara ile Alay arasında, yoldan ~2.000 ışık yılı (tehlike 1,7, seviye 5, ganimet ●●).
    'VN-83-2/kervan': { sistem: 'VN-83-2', ad: 'Karanlık konvoy', boss: 'Nergal' },
};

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
    /** Adım başlarken telsizden akan satırlar (TELSIZ). */
    telsiz?: string;
    /** Adım geçilince verilen parçalar: [tür, nadirlik] listesi. */
    oduller?: readonly (readonly [TurId, Nadirlik])[];
}


/** surum 5-6 adım sırası. */
export const ESKI_ADIMLAR: readonly string[] = ['uyanis', 'enkaz', 'bagla', 'temas', 'isik', 'yagma', 'sonmus', 'muhur', 'iz', 'yuk', 'sir'];
/** surum 7 adım sırası. */
export const ESKI_ADIMLAR_7: readonly string[] = ['uyanis', 'kamera', 'enkaz', 'bagla', 'temas', 'hizli', 'bekci', 'sicrama', 'isik', 'yagma', 'sonmus', 'muhur', 'iz', 'yuk', 'sir'];
/** surum 8 adım sırası. */
export const ESKI_ADIMLAR_8: readonly string[] = ['uyanis', 'kamera', 'enkaz', 'yuva', 'bagla', 'temas', 'hizbari', 'damar_uc', 'damar', 'ekli', 'hizli', 'bekci', 'sicrama', 'isik', 'yagma', 'sonmus', 'muhur', 'iz', 'yuk', 'sir'];
/** surum 9 adım sırası (ekli adımı kaldırılmadan önce). */
export const ESKI_ADIMLAR_9: readonly string[] = ['uyanis', 'kamera', 'ilk_temas', 'enkaz', 'izgara', 'taktik', 'hiz_bari', 'harita', 'damar', 'ekli', 'ikinci_silah', 'cekirdek', 'bekci', 'sicrama', 'isik', 'yagma', 'sonmus', 'muhur', 'iz', 'yuk', 'sir'];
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
    { kod: 'iz', perde: 1, baslik: 'Muvatal\'ın Rotası', hedef: 'VN-83-2\'deki konvoyu bul, Nergal\'i yen', t: 'yen', yer: 'VN-83-2/kervan', telsiz: 'iz' },
    { kod: 'yuk', perde: 1, baslik: 'Kayıt Dışı Yük', hedef: 'Seyir kaydını Sarkel\'e götür', t: 'yanas', yer: 'Alay Han', telsiz: 'yuk' },
    { kod: 'sir', perde: 1, baslik: 'Yükün Kaynağı', hedef: '1. perde bitti. Muvatal\'ın izi içeriye, merkeze gidiyor · 2. perde yazılıyor', t: 'son', yer: '', telsiz: 'sir' },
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
    kervan_1: [{ kim: 'Muvatal\'ın kaydı', soz: 'Yükü merkeze teslim etmiyorum. Emri ben verdim, sorumlusu benim.', yuz: 'defter' }],
    kervan_2: [{ kim: 'Muvatal\'ın kaydı', soz: 'Bizi değil, yükü izliyorlar. Öz\'ün kokusunu alıyorlar.', yuz: 'defter' }],
    yuk: [
        { kim: 'Kavis', soz: 'Üç gemi de hasarsız. Depolarındaki Öz sonuna kadar çekilmiş.' },
        { kim: 'Kavis', soz: 'Seyir kaydına göre yük saf Öz, çıkış yeri Abzu. Kaydın tamamını Sarkel çözebilir.' },
    ],
    sir: [
        { kim: 'Argiş', soz: 'Bütün istasyonların Öz\'ü tek yerden geliyormuş: Abzu\'dan. Bize yıllarca başka şey söylediler.', yuz: 'selime' },
        { kim: 'Argiş', soz: 'Muvatal yükü geri götürüyor. Merkeze, Çöküş\'ün içine.', yuz: 'selime' },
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
