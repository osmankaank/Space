# ÇÖKÜŞ: Tasarım

> 25 Aralık 2026'da kodla karşılaştırılıp güncellendi. Oyunun bugünkü hâlini ve alınmış kararları anlatır.
> Sayıların sahibi koddur; burada yalnız bir kararı anlatan sayılar durur. Koddaki `§` atıfları bu belgenin
> bölümleridir, numaralar değişmez.
>
> Yaşayan öbür belgeler: `KITAP.md` (hikâye) · `HATALAR.md` (hata turu) · `GECE.md` (25 Aralık gecesinin kararları) · `SONRA.md`
> (1.0'a kadar yapılmayacaklar).

**Çalıştırma**
- `npm --prefix server run dev` (oyun sunucusu, :3003) ve `npm run dev`, sonra `http://localhost:3000/cokus.html`.
- Açık oyunu bozmadan başka bir sunucuyla denemek için `?oyunport=4003`. GOD penceresi: F2.
- Simülasyon `shared/oyun/` (sunucu yönetir, saniyede 20 adım), sunucu `server/src/OyunServer.ts`, istemci `src/oyun/`.
  Kayıtlar `data/oyun/<ad>.json` (git dışı).
- Denetim: `shared/oyun/kontrol.ts`, `src/oyun/kontrol.ts`, `server/src/kontrol.ts` (`tsx` ile) ve `npm run build`.
  Makine başka işle doluyken `MESGUL=1` süre sınırlarını beş kat gevşetir ve bunu sonda yazar.

---

## 1. İlkeler

1. **Zorluk doğal sınırlardan gelir:** yakıt, tehlike, mesafe, ölünce çekme ücreti. "10. seviye gerekir" kapısı yok.
2. **Kolaylaştırma yok.** Bir yer çok zorsa önce daha iyi ödül ya da daha açık işaret aranır. Bir özellik oyuncuyu
   güçlendiriyorsa ölçülür ve karşılığı düşmana verilir.
3. **Path of Exile, Witcher 3 değil:** yavaş ve keyifli büyüme, bol oynanış. Hikâye arkada durur, birkaç an öne çıkar.
4. **Yavaş ve anlaşılır tempo:** az düşmanla başlar, düz bir çizgiyle artar.
5. **DarkOrbit savaşı ve arayüzü:** seç, saldır, yüzen pencereler. Teker yakınlaştırması 60–500, başlangıç 500.
6. **Sade dil.** Terim yok, nadirliğin adı yazmaz (renk ve çentik yeter). Kurallar az, görünür ve tek cümlelik.
7. **Yetişkin bir oyun.** Kullanıcının yetişkin arkadaşına göstermekten utanacağı ad, replik ya da görsel girmez.
8. **Görseller:** karakter ve sahne kodla çizilmez. Yeni bir görünüş için önce tek görsel gösterilir.

## 2. Oyun: tek cümle ve döngü

**Öz'e sahip olan yola hükmeder; sen Sarmal'ın dış ucunda, kimliği olmayan bir pilotsun.** Yakıtını hesapla, sistem sistem
ilerle, av bul, gemini kur, yoldan uzaklaştıkça zenginleş, merkeze in.

```
İSTASYON (güvende) ─ rota ya da sefer ─→ SİSTEM: av · karşılaşma · damar · muhafız ─→ … ─→ yanaş: burası doğuş yerin
                                             └─ ölürsen son yanaştığın istasyonda uyanırsın
```

- **Ölünce parça, Halka, maden ve Kredi kalır.** Çekici ücretini alır: dönüş yakıtı × istasyonun fiyatı × yerin seviyesi.
  Kredi yetmezse kalanı Öz'den, o da yoksa bedava. Ölüm satırı kavgada en çok kimden ve neden hasar aldığını yazar:
  "Topçu, 1.240 hasar, kırmızı alandan çıkmadın."
- Galaksi tek ve ortaktır; aynı yerdeki herkes aynı dünyadadır.

**Savaşın değişmeyen çekirdeği:** tıkla ve seç; **Boşluk** lazerle saldırır, tekrar Boşluk ateşi keser; hedef ölünce ateş durur,
başka düşmana kendiliğinden kilitlenmez. Hedef seçili değilken Boşluk en yakın düşmanı seçer; seçili düşmana ikinci tık da saldırır.
**Saldırı emri verince gemi menzile kendi girer,** sen yön verdiğin an kontrol sende kalır. Kendiliğinden ateşleyen silah yok (tetikleyiciler hariç).

**Kesim serisi** (`seviye.ts` `SERI_KADEME`): 5 sn içinde gelen her kesim seriyi büyütür; 10, 25, 50 ve 100'de tecrübe %10, 20, 30 ve 50 artar.
Ganimet oranı değişmez.

**Zevkler:** avını seçmek · yapı kurmak · yol ve yakıt hesabı · güç birikimi · "bir yer daha" kumarı · kırmızı alandan çıkmak.

## 3. Gemi: ızgara, silahlar, destekler

**Kurallar**
1. **Silah bir beceridir:** çubukta bir tuşa bağlıdır, basınca ateşler.
2. **Destek kenarıyla dokunduğu silahı değiştirir.** Bağ gerçekten işliyorsa ortak kenarda ışık yanar.
3. **Aynı destek bir parçaya bir kez sayılır,** en güçlüsü geçer. Sayılmayanın ışığı yanmaz. Çoğaltıcı'da ana hedefe giden ilk atış
   tam vurur, ek atışlar %35 (yeşilde %50).
4. **Gövde parçası sayı ekler.** Motor yoksa gemi gitmez, varsa geminin kendi 48 hızı da eklenir, hız en çok 500'dür (520'den sonrası ışık hızı sayılır, orada ateş edilmez); Kalkan yoksa kalkan sıfırdır.
5. **Yuva:** Kalkan ve Motor kendi yuvasındaki her karede güçlenir, başka yuvada zayıflar (Karkas %20, Zemheri %30). Çekirdekte yuva yoktur,
   bütün kareleri düzdür; yuva yalnız sonradan takılan Gövde ve Bıçak'tadır.
6. Parça ızgaranın üstünde tutulurken bırakılırsa hasar, can, kalkan ve hızın ne kadar değişeceği yazar. Bırakılınca o karelerdeki eski
   parçaların hepsi ambara iner.
7. **Karkas ağırdır, geç kaçar:** karşılığında yaratıkların vuruşu ona %25 az işler (pilotlarınki değil).
8. **Takılı silah gemide görünür** (`silah3d.ts`): ızgarada durduğu adanın gemideki yerine oturur, ışığı parçanın renginde yanar, atış onun
   namlusundan çıkar. Top'taki tek silah büyük durur.

**Silahlar** (gri, `parca.ts` `SILAH`)

| Silah | Hasar | Bekleme | Neden takılır |
|---|---|---|---|
| Lazer | 390 | 1 sn | sürekli hasar, hep tek hedef |
| Roket | 1.500 | 5 sn | **sersemletir**, hazırlanan alanı bozar |
| Mayın | 1.050 | 6 sn | kovalayanı arkanda bırakır |
| Yıldırım | 450 | 4 sn | düşmandan düşmana sıçrar |
| Şok Dalgası | 680 | 7 sn | çevreyi iter, **sersemletir**, alanı bozar |
| Dron | 180/sn | 20 sn | 10 sn kendi başına ateş eder |

Her silahın %5 kritik şansı vardır, kritik iki kat vurur.

**Destekler:** Çoğaltıcı, Sektirici, Patlatıcı, Hızlandırıcı (baştan) · Güçlendirici, Genişletici (2. seviyeden) · Delici, Can Emici,
Yavaşlatıcı, Nişangâh, Hasar ve Kritik Tetikleyici (3) · Otomatik Ateşleyici (4, yalnız turuncu) · dokunduğu her parçayı etkileyen
Yükseltici, Ayarlayıcı, Bağlayıcı (3, mor ve üstü) · bedeli olan Kararsız Güç, Aşırı İvme, Çöküş Kırığı. Yeni destek bir satır veridir.

**Renkler:** Gri ×1, Yeşil ×1,5, Mavi ×2, Mor ×3, Turuncu ×4. Ekranda yalnız renk ve çentik.

**Eşya derinliği:** verim (%85–115) · dahili modüller (silahın içinde bağlı gelen destekler) · kalibrasyon (0–20) · sekiz Eşsiz (dört adlı
muhafızdan ikişer, her biri bir kuralı büker) · aşırı yük (Oniks'le geri dönüşsüz kumar).

**Gemi tektir, beş parçadan oluşur** (`parca.ts` `GEMILER`, `ADALAR`, `KENET`). Izgara 10 sütundur; parçalar arasındaki kenet çizgisinin iki
ucundaki kareler birbirine dokunuyor sayılır.

| Parça | Kare | İşi |
|---|---|---|
| Çekirdek | 20 | hepsi düz kare, her parça her yere olur |
| Gövde | 10 | hanedandan alınır; ızgara kuralını ve V yeteneğini verir |
| Kanat ×2 | 4'er | birbirinin aynası: üç karelik silah ve bir destek |
| Bıçak | 6 | hepsi Kalkan yuvası |
| Top | 6 | içinde tek silah varsa o silah %40 sert vurur; iki silah varsa hiçbiri |

**Bölümler Tersane'de yaptırılır** (`bolum.ts`): gövde (ilki bedava) → Kanatlar (1.200 Kredi, 15 kükürt, 15 bakır) → Bıçak (5.000, 30 elmas, 20 kobalt)
→ Top (8.000, 40 yakut, 10 iridyum). Her biri bütün kareleriyle gelir ve gözünün önünde takılır (`montaj.ts`). Gemi motor ağırlıklı kütle
merkezinde döner, kameranın en uzağı gemiyle büyür (450–580).

**Üç hanedan** (`hanedan.ts`). Gövde Otrar'ın Tersanesi'nde seçilir, ilki bedava, değiştirmek 20.000 Kredi. Değişince hiçbir parça ve bölüm oynamaz.

| Hanedan | Kural | V |
|---|---|---|
| Karkas | Birbirine değen Zırh ve Kalkan tek blok: bloktaki her öbür parça +%8, en çok +%40 | Çapa: durur, hasar emen kubbe açar |
| Zemheri | İki kanadın aynı karesinde aynı destek varsa ikisi de yarı kat güçlenir | Ani Atılma: ileri atılır, tam o an gelen vuruşu yutar |
| Sürgün | Kararsız Güç, Aşırı İvme ve Çöküş Kırığı yarı bedelle; iki dronu hep yanında | Filo Emri: saldır, onar, topla |

**Seviye** (`seviye.ts`): tavanı yok. Her seviye bir **ikmal kapsülü** verir: üç parçadan biri seçilir. Kapı ve gizli güç yoktur. Tecrübe avdan (vuran
alır), karşılaşmadan (25 + 5 × yerin seviyesi) ve hikâye adımından gelir. Denginden bir seviyeden fazla zayıf düşman, her seviye için %30 az verir.

**Halka** Öz'ü taşır, depoyu ve sıçrama menzilini belirler (`halka.ts`):

| Halka | Öz | Menzil (ışık yılı) | Huyu |
|---|---|---|---|
| Standart | 100 | 2.000 | dengeli |
| Derin Keşif | 170 | 2.700 | ağır, uzaktan seçilir |
| Sessiz Kaçakçı | 75 | 1.700 | zor fark edilir |
| Aşırı Yük | 110 | 2.300 | çok hızlı, ısınır |

**İstasyon Merkezi** (yalnız yanaşıkken, F)

| Sekme | Ne |
|---|---|
| İkmal | parça al, sat, son satılanı geri al |
| Laboratuvar | madenle yedi iş, Ayrıştır (Öz verir) |
| Birleştir | hazır üçlüler listesi: solda üç parça, sağda çıkacak olan, tek tık. Ambar yetmezse takılı parça da girer, **TAKILI** yazar ve çıkan parça gemide aynı yere oturur. Gri ve yeşiller tek düğmeyle birleşir, takılılara dokunmaz |
| Sinyal | dört sıçrama içindeki üç gerçek fırsat, ödülüyle |
| Tersane | gövde ve bölümler. Halka, Gemi penceresinde takas edilir |
| Borsa | yedi madenin fiyatı. Stok azalınca yükselir, alınca pahalanır; kaptanlar ucuz yerden pahalıya taşır (`piyasa.ts`) |
| Pazar | parçalar madenle satılır ve alınır, kendi ilanın da burada (`pazar.ts`) |
| Kör Kuyu | üç hanedanın savaş alanı (§6) |

## 4. Bir yerde ne olur: av

- **Düşmanlar orada yaşar.** Gruplar haritaya dağılır, geminin çevresinde doğmaz. Radar 1.400 birim, ekibin radarı ortaktır.
- **Pasif** olan yalnız vurulunca saldırır; **saldırgan** 350 birimden fark eder. Bir düşmana vurunca 500 birimdekiler de gelir.
- Düşman senden yavaştır; muhafız dışında her kavgadan kaçılır. Ölen grup 25–40 sn sonra görünmeyen bir yerde yeniden doğar.
- **Ateşleri kaçılabilir:** mermi izlemez, yön değiştiren kurtulur, kaya keser. Vurunca ×1,5 acıtır.
- **Konum:** ağır düşman burnunu yavaş çevirir, arkadan vuruş ×1,35. Kalkanlı önden %85'ini emer, Yansıtıcı önden geri yollar.
- **Kırmızı alan** önce görünür, sonra vurur. Roket ya da Şok, hazırlayanı vurursa alan söner.

**Sersemletme** (`ekler.ts` `dengeVur`): dolu bir Roket ya da Şok vuruşu düşmanın denge çubuğunu doldurur. Dolunca 2 sn donar ve %50 fazla
hasar alır, sonra 3 sn dolmaz. Uzman düşman tek vuruşta, küçükler ve Elit iki, Bekçi üç, Bölge Muhafızı dört vuruşta sersemler; son ikisi
her seferinde yarı kat dayanıklılaşır. Sekiz saniye ağır vuruş yemezse çubuk boşalır. Bunun karşılığında Kalkanlı, Elit, Bekçi ve Muhafız
daha sert vurur; aynı dövüşte alınan toplam hasar eskisiyle aynıdır (ölçüldü).

**Düşman merdiveni** (`yildiz.ts` `MERDIVEN`; seviye §5'teki tehlikeden gelir)

| Seviyeden | Açılan |
|---|---|
| 1 | Leşçi, Kalkanlı, Topçu |
| 2 | Avcı, Elit, Bekçi |
| 3 | Mayıncı, Yuva |
| 5 | Bağlayıcı, Yansıtıcı |
| 8 | Taşıyıcı, Kapan |

- Uzman düşman yerin ortamından ve yıldızın sınıfından gelir.
- **Ekli lider:** grubun lideri bazen bir (mavi) ya da iki (mor) ek taşır (`ekler.ts`, on ek). Ek dövüşü değiştirir.
- **Bölge Muhafızı** haritada uyur; yaklaşınca ya da vurunca uyanır, adı ve nasıl yenildiği tek cümleyle yazar. Her birinin kendi dövüşü var
  (`muhafiz.ts`), canı yerin seviyesiyle büyür. Dengi gemiyle ölçüldü (`tools/muhafiz.mts`: oyunun kendi uçuş fiziği,
  üç hanedan, çok sayıda dizilim): kaçan yener, yerinde duran yenilir.

| Muhafız | Ne yapar | Nasıl yenilir | Süre |
|---|---|---|---|
| Ninurta | Önündeki kalkan hasarın %85'ini yutar | Arkasına dolan ya da sersemlet | 24–32 sn |
| Erra | Şeritten atılır, geçtiği yeri yakar; yarı canda iki kez | Yana çekil | 17–28 sn |
| Teşup | Üç yıldırım peşine düşer, sonra her yer yanar, yalnız dibi güvenli | Durma, sonunda dibine gir | 17–28 sn |
| Enkidu, Adapa | Üç Avcı çağırır, onlar yaşarken %70 az hasar alır | Önce sürüyü kır | 30–51 sn |
| Namtar | Yalnız daire ve şerit | Kırmızı alandan çık | 11 sn |
| Nergal, Anzu | Kendine çeker, sonra çevresini yakar | Uzağa kaç ya da dibinde kal | 14–40 sn |
| Labarna | Canı azaldıkça üç hanedanın gövdesinden geçer | Üçü birden | 90–130 sn; 30. seviyede kaçan pilot iki denemede bir yener |

- **Kalabalık** (tek oyuncu): 1. seviyede 6 grup, 1–2'şer; 10'da 11 grup, 3–6'şar; 20'de 16 grup, 5–10'ar.
- **Yerdeki eşya:** parçanın adı bir etikettir; şekli türü, rengi nadirliği söyler. **Tıklayınca** alınır, uzaktaysan gemi gider.
  Alt tuşu adları gizler. Efekt nadirlikle büyür. Kredi ve maden kendiliğinden toplanır.

**Karşılaşmalar** (`objektif.ts`; her sistemde üçü): Sinyal Kulesi (60 sn ayakta tut) · Konvoy (koru ya da soy) · Av (adı bilinen kaptan) ·
Dev Kruvazör (jeneratörleri vur, patlamadan kaç) · Çöküş Yarığı (kestikçe büyür ve daha çok öder) · Arena (al ve çık ya da ikiye katla).
Kara Borsa seyrek bir dükkândır. Savaşı durdurup bilmece oynatan karşılaşma eklenmez.

**Terk edilmiş yapılar** (`yapi.ts`): istasyonsuz yıldızların dörtte birinde istasyon, rafineri ya da gözlemevi. Yaklaşınca sürüsü uyanır; temizleyip yanında üç
saniye duran, orada yaşayanın son kaydını dinler ve yıldızın madeninden 4 alır. Kırk kayıt var. Yapı kaydı okunduktan sonra da yerinde durur.

## 5. Galaksi

- **Tek, ortak galaksi.** Sistemler saklanmaz, adresinden hesaplanır. 31.733 sistem.
- **Yıldız oranları gerçeğe göredir** (`galaksi.ts` `GERCEK_PAY`): turuncu cüce %45, sarı %32, beyaz %17, kızıl dev %3, mavi dev %2, nötron
  %0,9, kara delik %0,3. Gerçekte en kalabalık olan kırmızı cüceler çıplak gözle görülmez; haritada uçulmayan soluk tozdur, uzak
  görünümü onlar doldurur.
- **Sarmal:** bir kol boyunca 24 istasyon. On sekizi açık (Otrar'dan Hatra'ya), en içteki altısı düşmüş (Sippar, Larsa, Nippur, Lagaş, Uruk,
  Eridu). Merkez: Abzu.
- **Tehlike = merkeze yakınlık + yoldan uzaklık.** Otrar 1. seviye, Kaneş 4, Amida 8, Hatra 11, Eridu 14.
- **Ganimet yoldan uzaklaştıkça zenginleşir** (6.000 ışık yılında en çok).

**Yıldız kimliği** (`yildiz.ts` `KIMLIK`): sınıf madeni, uzman düşmanı, eğilimi ve karşılaşmaları belirler. Eğilim ne düştüğünü değiştirir, ne sıklıkla
düştüğünü değil.

| Yıldız | Maden | Madenin işi | Uzman düşman |
|---|---|---|---|
| Sarı Cüce | Kükürt | kalibrasyonu yükseltir | Kalkanlı, Avcı |
| Turuncu Cüce | Bakır | parçanın türünü değiştirir | Yuva, Taşıyıcı |
| Kızıl Dev | Yakut | rengi bir üste çıkarır | Topçu, Mayıncı |
| Beyaz Cüce | Elmas | verimi yeniden ayarlar | Kalkanlı, Yansıtıcı |
| Mavi Dev | Kobalt | dahili modülleri yeniler | Bağlayıcı, Avcı |
| Nötron | İridyum | şeklin bir karesini taşır | Kapan, Bağlayıcı |
| Kara Delik | Oniks | aşırı yükler, dönüşü yok | Kapan, Elit |

Nötron çoğu istasyona 1–2 durak, kara delik 1–3 duraktır; Urkeş, Nisibis, Karkamış ve Ugarit çevresinde kara delik yoktur. Oniks muhafızdan ve sinyallerden de gelir.

- **Damar:** kuşakta yedi oyuklu kaya; maden yalnız kayanın deliklerinin içindedir. Kırılan, komşularını 6 sn parlatır; parlayanı vurmak zinciri uzatır. Her kırık düşman çağırır.
- **Sinyal:** her an yıldızların %1,5'i yarım saatlik bir olay yaşar: Parlak Damar, Göç, Yarık Kabarması, Yardım Çağrısı.
- **Bir kerelik:** biten karşılaşma ve yenilen muhafız yarım saat geri gelmez.

**Sistemin içi** tek kesintisiz dünyadır. **Shift** basılıyken hızlanırsın, **C** seçili yere kendiliğinden gider. Sistemin içinde Öz yanmaz.
Peşinde düşman varken hızlı uçuş çalışmaz.

**Sistemler arası**

| | Rota (J) | Sefer (istasyondan) |
|---|---|---|
| Nereden | her yerden | yanaşılmış istasyonlar arasında |
| Bedel | Öz: 100 ışık yılına 1,5 | Kredi: yolun Öz'ü × istasyonun fiyatı |
| Risk | tehlikeli durakta yol kesilebilir | yok, ganimet de yok |

- **Rota kaç durak olursa olsun tek yolculuktur:** bir J, bir hazırlık (5 sn), bir tünel. Depo yetmezse yettiği durakta biter. Öz bedeli
  durak durak gitmekle aynıdır. Yol kesilirse o durakta kavgaya düşersin, kavga sürerken yeniden sıçranmaz.
- Işığını yakmadığın düşmüş istasyona sefer yok; merkeze inen yol uçularak açılır.

**Öz** şuralardan dolar: istasyon (Kredi'yle) · yıldızdan yavaş çekim (yaratıklar sezer) · Ayrıştır · maden zinciri · kesilen düşmandan küçük damla.
**Bedeli ve düşme oranları gevşetilmez.**

**Arkadaşla:** parti en çok 5 kişi, lider sıçrarken aynı sistemdekiler birlikte gider · haritada ortak işaret · düşeni 3,5 sn yanında durarak
kaldırmak · istasyonda takas · düello (kimse bir şey kaybetmez) · **Açık uçuş:** yalnız kara delikte, yalnız isteyenler arasında.

**Harita** (H galaksi, M sistem, Tab uçarken): **başta karanlıktır.** Gittiğin yıldız parlak, komşuları yarı parlaktır, gerisi sönük toz. Her yıldız
seçilir ama içeriği yalnız gidilende yazar; Sarmal bir sonraki istasyona kadar uzanır.

**Kaptanlar** (`kaptan.ts`, `kaptanYonetim.ts`): 63 yapay pilot. Adı, hanedanı, huyu ve işi (tüccar, devriye, avcı, korsan) vardır; senin geminle aynı
parçalardan kurulur, aynı kurallarla uçar. İstasyona yanaşır, maden taşır, tehlikeli alan patladığı an nerede olacağını hesaplayıp kaçar, kaybedeceği kavgadan döner. Yanında kimse yokken yalnız
yolu hesaplanır. Yakındaki avcı ya da devriye Krediyle yirmi dakika eşlik eder.

**Karne** (4. perdeden sonra): Terka'dan içerideki istasyonlar yarım saatte bir en çok 60 Öz verir. **Yemin:** 2. perdede seçilen hanedanın istasyonunda yakıt
%10 ucuz, rakibinkinde %10 pahalı. 

**Düşmüş istasyon** (`evren.ts` `istasyonAcik`, `isikYaz`): muhafızı yenilince ışıkları yanar, depo dolar ve istasyon **o pilota açılır:** yanaşılır, düşen orada
uyanır, sefer uğrar. Yakan arkadaşıyla yanaşanın da ışığı yanar; muhafızla savaş sürerken kimseye açık değildir. Borsası yoktur. Üçüncü ışıkta Eridu da uyanır.
Işıktan ışığa yol 62, 147 ve 42 Öz: Derin Halka'nın deposu (170) yeter. Üçüncü ışıktan Eridu'ya 276 Öz tutar, oraya seferle gidilir. Işıklar olmadan düşen pilot
Hatra'da uyanıp 210 Öz'lük yola çıkamıyordu; bunu oyunu oynayan bot buldu.

## 6. Co-op

- Kredi ortaktır, herkes tamamını alır. Muhafızdan parça herkese ayrı düşer.
- Her ek oyuncu düşman canını %40 artırır, haritaya bir grup ekler. Oyun tek başına da tamdır.
- `npm run arkadas` oyunu derleyip tek sunucudan verir; davet adresi Parti penceresindedir. GOD orada kapalıdır.
- Pilot, tarayıcının gizli anahtarına bağlıdır; başka tarayıcıda Ayarlar'daki kodla açılır.

**Kör Kuyu** (`kuyu.ts`): dörder kişilik üç hanedan, ortada Öz külçeleri. Al, kapına götür; en çok üç taşınır, taşıyan yavaşlar. 24 külçe kazanır.
Boş yerleri kaptanlar doldurur, düşen yalnız taşıdığını bırakır. Maç 4–5 dakika sürer (ölçüldü, `tools/gelir.mts kuyu`).

## 7. Ağ ve performans

- İstemci: aynı düşmanlar tek çizimde, mermi ve patlamalar havuzdan. Sunucu: uzaysal ızgara. Ağ: 20 Hz durum, 10 Hz küçük düşman karesi,
  yalnız radardakiler.
- Bütçeler denetimdedir (`kontrol.ts`): 500 düşmanda bir adım 50 ms'nin çok altında kalmalıdır.
- **Yeni model denetlenir** (`tools/model_denetle.mjs`): uzunluğu sıfır yüzey normali ışımayı bozar ve ekranda siyah blok çıkarır.

## 8. Ekranlar ve sözlük

**Ekrandaki ad kuralı:** günlük dilde kullanılmayan, kısa, sert adlar. Yerler kaybolmuş kentlerin, kişiler eski kralların adlarıdır; içeri
indikçe kentler eskir. Kod kimlikleri (`Sultanhanı`, `demirkor`, `ayaz`…) kayıtlar bozulmasın diye değişmez, yalnız görünen `ad` değişir.

- **Kişiler:** `KITAP.md`'de. **Muhafızlar:** §4'teki tabloda.
- **Taraflar:** Karkas (madenci hanedanı, dış kolu borçla yönetir) · Zemheri (mühendisler, bildiğini satmaz) · Sürgün (hanedanı olmayanlar).
- **Terimler:** istasyon, komutan, konvoy, Sarmal, Eksen, Kapı, Öz, Halka, Çöküş, durak, rota, sefer.

**Yazım kuralı:** bugünün temiz Türkçesi. Her replik kim, ne ya da nerede sorularından birini cevaplar. Bilmece, şiir, ünlem yok.

## 9. Arayüz: yüzen pencereler

- Başlığından taşınır, kenarlara ve komşulara yapışır, × ile üst şeride kapanır, raptiyeyle sabitlenir. Sabit pencereyi Esc kapatmaz.
- **Üst üste binmezler:** Hedef, Durum uzadıkça yukarı; Ganimet, Görevler uzadıkça aşağı kayar. Elle taşınan pencere yerinde kalır.
- Üstte açılan pencereler (Gemi, İstasyon, Ayarlar) arkasını göstermez; köşedekiler hafif saydamdır.
- **Esc her basışta tek iş yapar:** üst katman, harita, en son açılan pencere, seçili hedef.
- **Kademeli açılış** (`arayuz/kademe.ts`): yeni pilot boş ekranla başlar, sistemler hikâye adımlarıyla açılır.
- **Eğitim** (`arayuz/rehber.ts`): adım bitene kadar üstte tek cümle ne yapılacağını söyler, telsiz konuşurken yeni ders açılmaz, istenen an atlanır.
  Sağdaki panel yalnız "neden"i anlatır ve yalnız beş derste açılır. Aradaki beklemeler toplam 26 sn.
- **GOD** (F2, `arayuz/god.ts`): "Oyundaki her şeyi aç", düşman ve muhafız çağırma, yıldıza ve göreve gitme, eşya, seviye, hikâye adımı.
- Tuşların tek listesi `kontroller.ts`. Klavye ya da fare düzeni girişte seçilir.
- Stil: koyu cam, ince kenar, dört köşe yuvarlak, tek vurgu rengi. Kırmızı yalnız tehlike, nadirlik rengi yalnız nadirliktir.

## 10. Sayılar

Hepsi `denge.ts`, `parca.ts`, `halka.ts`, `galaksi.ts` (GK), `supercruise.ts` (SC) ve `maden.ts` içindedir. Kararı anlatanlar:

- **Başlangıç gemisi:** kokpit: 3.000 can, kalkansız, saniyede 725 hasar. Açılıştan çıkarken 3.360 can, 700–1.400 kalkan, 1.087 hasar, 3–4. seviye.
- **Seviye bedeli:** 70 × 1,14^(s−1): 1. seviyede 70, 10'da 228, 20'de 844, 29'da 2.744 tecrübe.
- **Büyüme:** düşman canı seviye başına ×1,15, hasarı ×1,07; Kredi +%30.
- **Düşman** (1. seviye, can / hasar): Leşçi 1.100 / 60 · Avcı 2.000 / 90 · Kalkanlı 2.800 / 135 · Elit 3.000 / 200 · Bekçi 7.800 / 210 ·
  Bölge Muhafızı 15.000 / 220.
- **Parça düşme şansı:** Leşçi ve Avcı %0,075 · uzman düşman %1 · Elit %2,5 · Bekçi %4 · Muhafız %6,25. Seyrektir ve öyle kalır; aradaki boşluğu
  seviye doldurur.
- **Birleştirme:** 120, 350, 1.000, 2.600 Kredi (griden mora).
- **Gelir** (`tools/gelir.mts gelir`): yalnız avlanan pilot 10 dakikada 3. seviyede 200, 10'da 590, 16'da 1.090 Kredi; bir karşılaşma bunun birkaç katını verir.
- **Oyunun boyu** (`tools/oyna.mts ayaz son 11`, hilesiz bot, oyun saati; beş yeni adımdan ve son denge değişikliğinden önce): 5 sa 41 dk, 41 düşme, 30. seviyede biter. Perdeler: 26 dk, 11 dk, 5 dk, 59 dk, 3 sa 59 dk.
  Bot hiç okumaz ve pencere açmaz; insan daha uzun oynar. 2. ve 3. perde kısa, 5. perde uzundur.
- **Hanedan dengesi** (`tools/denge.mts hanedan`): aynı parça yığınından en iyi dizilim, 10. ve 20. seviyede birbirinin ±%15'i sürede yener; 30'da hasarları
  %14 içinde. Karkas öbürlerinden %37 dayanıklı, yavaş döner.

## 11. Hikâye: yol

- **Omurga:** yol merkezi kuruttu; Sarmal boyunca içeri inersin, 5. perdenin sonunda merkez patlar ve galaksinin öbür ucuna fırlatılırsın.
  Oyun 1.0'da orada biter. Öbür kol sonraya kalır (`SONRA.md`).
- **Bugün oynanan:** açılış (14 sn giriş, sonra Uyanış'tan Otrar'a; atlanabilir) ve beş perde: Son Konvoy, Üç Hanedan, Sönen Yıldız, Kıtlık, Abzu.
  Yol üstünde on beş ara görev (`gorev.ts`); Görevler penceresi en yakın dördünü gösterir, gerisi haritada işaretlidir. Adım tablosu `KITAP.md`'de.
- **Adım türleri** (`hikaye.ts` `Tetik`): yanaş, yen, seç, karşılaşmayı bitir, dayan, topla, kaç, düşmüş istasyonu yak. Üç karar kayıtta durur ve kapanışta yazılır.
  Hikâyenin ya da ara görevin istediği karşılaşmayı başaramayan pilot yerinden uzaklaşınca iş yeniden kurulur.
- **Abzu'ya yalnız Eridu'daki Kapı'dan girilir**; orada düşen Kapı'ya döner, uyandığı yer Eridu'dur. Muhafız, onunla savaşan kalmayınca toparlanır;
  yarası dönene kalmaz. Kapı'dan geçmek tecrübe vermez, yoksa ölerek seviye atlanırdı.
- Metin telsizden gelir (`hikaye.ts` `TELSIZ`); perde başında adı ve bir kayıt satırı yazar. Hikâyeden bağımsız her yere gidilir. Adım pilot başınadır, yerler ortaktır.

## 12. Görünüş ve ses

- **Uzay karanlıktır, tek ışık yıldızdan gelir** (`isik.ts`). Bulutsu hafif, renk bölgeye göre (`uzayArka.ts`). Görüntü zinciri `src/vfx/VfxPipeline.ts`.
- **Zeminin dili ışıktır:** kızıl alan tehlike ve kalan süresi (`alanVfx.ts`), köşe ayracı seçili hedef, mavi kapanan halka bozulan alan, sarı
  halka sersemleyen düşman. Kalkan yalnız vurulunca görünür.
- **Çöküş Yarığı** kendi gölgelendiricisidir; hazır model değildir.
- **Kim kimdir:** hanedan gemileri düz yüzeyli ve simetrik; Çöküş yaratıkları kırık kabuk, mor çatlak, zümrüt çekirdek. Rol siluetten okunur.
- **Oyuncu gemisi:** onaylı çizimin (`docs/taslak/gemi-2.png`) beş parçası, `tools/gemi_pisir.py` yerine oturtur. Açılmamış parça çizilmez; bütün gemi 150 br.
- **Modeller:** `public/assets/model/`; gemi `tools/gemi_pisir.py`, takılan altı silah `tools/silah_pisir.py`, yapılar `tools/yapi_pisir.py`, denetim `tools/model_denetle.mjs`. DarkOrbit varlığı kalmadı.
- **Yapılar** (`yapilar.ts`): istasyon, arena ve kara borsa aynı dört modülden, yıldızın tohumundan dizilir. Düşmüş istasyon aynı modüllerin kırılmışıdır; Kapı da
  aynı kollardan bir halkadır.
- **Ses** (`src/ses/`): yankı yok, her şey kokpitin içinden duyulur. Yeni ses `tools/ses_hazirla.py` ile girer.

## 13. Yapım sırası

Her faz bir soruyla biter; cevap "hayır"sa sonrakine geçilmez.

| Bölüm (`PLAN.md`) | Ne | Durum |
|---|---|---|
| Faz 0–1, A | Kurtarma, hata turu, adlar, galaksi, savaş kuralları, fiziksel ganimet, maden kayası | bitti |
| B | Beş parçalı gemi, hanedanlar, seviye, kayıt göçü | bitti, oynanacak. Modeli (B6) D'nin başında |
| C | Açılış, kısa eğitim, ayrışan muhafızlar, 1. perde | bitti |
| D | Dizilen istasyonlar, gemi ve öbür modeller | bitti |
| E | 2–5. perdeler, final | bitti; baştan sona yalnız bot oynadı (`tools/oyna.mts`), elle oynanmadı |
| Gece | Kaptanlar, Borsa ve Pazar, Kör Kuyu, karanlık harita, GOD (`GECE.md`) | bitti |

**1.0'a kadar yok:** yeni maden, yeni para, yeni Halka, yeni mod.

## 14. Eğlenceli olmazsa: kollar

Ucuzdan pahalıya; hiçbiri zorluğu düşürmek değildir. 1) Savaş hissi: ses, sarsıntı, sayılar. 2) Kalabalık ve tempo. 3) Ödülün görünüşü. 4) Destek
kombinasyonları. 5) Yeni bir hareket.
