// Terk edilmiş yapılar: istasyonu olmayan yıldızların dörtte birinde kırık bir istasyon, rafineri ya da gözlemevi durur.
// Sürüsü temizlenir, yanında durulunca kaydı dinlenir. Kayıtlar dünyayı anlatır: her biri kim, ne ya da nerede sorusunu cevaplar.

import { karis, type Sistem } from './galaksi';

export type YapiTuru = 'istasyon' | 'rafineri' | 'gozlemevi';
export const YAPI_ADI: Record<YapiTuru, string> = { istasyon: 'Terk Edilmiş İstasyon', rafineri: 'Sönmüş Rafineri', gozlemevi: 'Boş Gözlemevi' };

/** Bu yıldızdaki yapı; yoksa null. Aynı yıldızda hep aynıdır. */
export function sistemYapisi(s: Sistem): YapiTuru | null {
    if (s.han) return null;
    const z = karis(s.tohum, 17, 0x7a91) / 4294967296;
    return z >= 0.25 ? null : z < 0.1 ? 'istasyon' : z < 0.175 ? 'rafineri' : 'gozlemevi';
}

export const YAPI_KAYIT: Record<YapiTuru, readonly string[]> = {
    istasyon: [
        'Son mürettebat değişimi iptal. Gelen gemi yok, giden gemi de yok.',
        'Otrar\'a dört kez Öz sorduk. Üçünde sıradasınız dediler, dördüncüde cevap gelmedi.',
        'Alt güverteyi kapattık. Altmış kişi tek koridorda uyuyor, kimse şikâyet etmiyor.',
        'Karkas\'ın tahsildarı geldi. Borcu sordu, ışıkları görünce bir şey demeden gitti.',
        'Çocukları ilk gemiye bindirdik. İkinci gemi gelirse biz de bineceğiz.',
        'Doktor gitti. Dolabın anahtarını kapıya asmış, altına kimin neye ihtiyacı olduğunu yazmış.',
        'Bugün yanaşan gemi bizi soymaya gelmişti. Bakacak bir şey bulamayınca suyunu bizimle paylaştı.',
        'Işıkları gece on ikide kapatıyoruz. Yaratıklar ışığa geliyor, karanlıkta geçip gidiyorlar.',
        'Zemheri bir harita bıraktı. Üstünde bizim istasyonumuz çizili değildi.',
        'Son yanaşan pilot adını söylemedi. Yakıtın yarısını bıraktı, kaydı silin dedi.',
        'Beş yıl burada yaşadım. Pencereden görünen yıldızın adını dün öğrendim.',
        'Nöbeti devrediyorum. Devralan yok, yine de yazıyorum.',
        'Ambarda bir yıllık un var. Onu pişirecek Öz yok.',
        'Geri dönen olursa: kapı şifresi değişmedi, çay ikinci dolapta.',
    ],
    rafineri: [
        'Üretim yarıya indi. Merkez aynı miktarı istiyor, farkı bizim maaştan kesiyorlar.',
        'Üçüncü tank çatladı. Onarım parçası Sarkel\'de, yol 159 Öz, elimizde kırk var.',
        'Karkas müfettişi defteri imzaladı. Sayılar yanlıştı, o da biliyordu.',
        'Damar bitti. On bir yıl kazdık, elimizde kalan bir tünel ve kötü bir sırt.',
        'Gece vardiyası dönmedi. Kuşakta bir şey kayaların arasında bekliyor.',
        'Yakut fiyatı dörtte bire indi. Artık çıkarmak satmaktan pahalı.',
        'Reaktörü elle kapattık. Otomatik sistem Öz bitmeden kapanmaya izin vermiyordu.',
        'Sürgün gemileri hurdayı almaya geldi. Pazarlık yaptık, sonra beraber yemek yedik.',
        'Patlamada ölen yok. Dört kişi yaralı, ikisi yarın yine çalışacak çünkü yerlerine kimse yok.',
        'Yeni işçi sordu: Bu Öz nereye gidiyor? Kimse cevap veremedi.',
        'Boruları söktük, iskeleti bıraktık. Belki bir gün biri bir çatı arar.',
        'Son yükü biz götürmedik, onlar da gelip almadı. Sandıklar hâlâ rıhtımda.',
        'Sireni kapattım. Üç gündür çalıyordu, duyan kalmamıştı.',
    ],
    gozlemevi: [
        'Komşu yıldızın parlaklığı bir yılda yüzde dokuz düştü. Aleti değiştirdik, sonuç aynı.',
        'Zalpa ölçümlerimizi yanlış buldu. İki ay sonra aynı sayıları kendi adlarıyla yayımladılar.',
        'Merkeze bakan teleskobu kapatmamız emredildi. Sebep yazılmamış.',
        'Karanlık bizden 400 ışık yılı uzakta. Geçen yıl 430\'du.',
        'Kuyruklu yıldız geçti. Altı kişi pencereye dizildik, kimse konuşmadı.',
        'Labarna adıyla bir yayın yakaladık. Kırk yıllık, sürekli tekrar ediyor. Üstlerimiz dinlemeyin dedi.',
        'Bu gece üç yıldız saydık. Haritada dört yazıyor.',
        'Yaratıklar rastgele uçmuyor. Hepsi sönen yıldızdan çıkıp en yakın parlağa gidiyor.',
        'Çırak ilk yıldızını buldu. Katalogda varmış, yine de adını ona verdik.',
        'Mercek kırıldı. Yenisi Suyab\'dan gelecekti, Suyab artık cam kesmiyor.',
        'Otuz yıldır aynı noktaya bakıyorum. Oradaki ışık bu sabah yoktu.',
        'Verileri üç kopya yaptım: biri burada, biri Terka\'da, biri kızımda.',
        'Hesap doğruysa Sarmal\'ın dışı elli yıl daha aydınlık kalır. Hesabı iki kez yaptım.',
    ],
};

/** Yıldızın yapısında çalan kayıt. */
export const yapiKaydi = (s: Sistem, tur: YapiTuru): string => YAPI_KAYIT[tur][karis(s.tohum, 23, 0x7a91) % YAPI_KAYIT[tur].length];
/** Kaydın yanında çıkan maden. */
export const YAPI_MADEN = 4;
