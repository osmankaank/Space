# ÇÖKÜŞ: Tasarım

> 24 Aralık 2026'da kodla karşılaştırılıp baştan yazıldı. Oyunun bugünkü hâlini ve alınmış kararları anlatır.
> Sayıların sahibi koddur; burada yalnız bir kararı anlatan sayılar durur. Koddaki `§` atıfları bu belgenin
> bölümleridir, numaralar değişmez.
>
> Yaşayan öbür belgeler: `KITAP.md` (hikâye; C bölümünde yeniden yazılacak, bugün eski adları taşır) · `HATALAR.md` (hata
> turu) · `SONRA.md` (1.0'a kadar yapılmayacaklar).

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
başka düşmana kendiliğinden kilitlenmez. Kendiliğinden ateşleyen silah yok (tetikleyiciler hariç).

**Zevkler:** avını seçmek · yapı kurmak · yol ve yakıt hesabı · güç birikimi · "bir yer daha" kumarı · kırmızı alandan çıkmak.

## 3. Gemi: ızgara, silahlar, destekler

**Kurallar**
1. **Silah bir beceridir:** çubukta bir tuşa bağlıdır, basınca ateşler.
2. **Destek kenarıyla dokunduğu silahı değiştirir.** Bağ gerçekten işliyorsa ortak kenarda ışık yanar.
3. **Aynı destek bir parçaya bir kez sayılır,** en güçlüsü geçer. Sayılmayanın ışığı yanmaz. Çoğaltıcı'da ana hedefe giden ilk atış
   tam vurur, ek atışlar %35 (yeşilde %50).
4. **Gövde parçası sayı ekler.** Motor yoksa gemi gitmez, Kalkan yoksa kalkan sıfırdır.
5. **Yuva:** Kalkan ve Motor kendi yuvasındaki her karede güçlenir, başka yuvada zayıflar (Karkas %20, Zemheri %30).
6. Parça ızgaranın üstünde tutulurken bırakılırsa hasar, can, kalkan ve hızın ne kadar değişeceği yazar.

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
| Çekirdek | 20, baştan açık | iki Kalkan yuvası, dört karelik Motor sırası, silahlara 12 düz kare |
| Gövde | 10 | hanedandan alınır; ızgara kuralını ve V yeteneğini verir |
| Kanat ×2 | 4'er | birbirinin aynası: üç karelik silah ve bir destek |
| Bıçak | 6 | hepsi Kalkan yuvası |
| Top | 6 | içinde tek silah varsa o silah %40 sert vurur; iki silah varsa hiçbiri |

**Üç hanedan** (`hanedan.ts`). Gövde Otrar'ın Tersanesi'nde seçilir, ilki bedava, değiştirmek 20.000 Kredi. Değişince hiçbir parça ve açılmış kare oynamaz.

| Hanedan | Kural | V |
|---|---|---|
| Karkas | Birbirine değen Zırh ve Kalkan tek blok: bloktaki her öbür parça +%8, en çok +%40 | Çapa: durur, hasar emen kubbe açar |
| Zemheri | İki kanadın aynı karesinde aynı destek varsa ikisi de yarı kat güçlenir | Ani Atılma: ileri atılır, tam o an gelen vuruşu yutar |
| Sürgün | Kararsız Güç, Aşırı İvme ve Çöküş Kırığı yarı bedelle; iki dronu hep yanında | Filo Emri: saldır, onar, topla |

**Seviye** (`seviye.ts`): 1'den 30'a, her seviye bir kare açtırır, hangisi olduğunu pilot seçer. 29 hak, 30 kilitli kare: bir kare hep kapalı kalır. Kapı
ve gizli güç yoktur. Tecrübe avdan (vuran alır), karşılaşmadan (25 + 5 × yerin seviyesi) ve hikâye adımından gelir. Denginden bir seviyeden fazla
zayıf düşman, her seviye için %30 az verir.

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
| Tersane | üç hanedanın gövdesi. Halka, Gemi penceresinde takas edilir |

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
- **Bölge Muhafızı** haritada uyur; yaklaşınca ya da vurunca uyanır. Dört saldırısı var: ayağının altına daire, çevresine halka, bir
  oyuncuya şerit, yardım çağrısı. *Bugün bütün muhafızlar aynı; C bölümünde ayrışacak.*
- **Kalabalık** (tek oyuncu): 1. seviyede 6 grup, 1–2'şer; 10'da 11 grup, 3–6'şar; 20'de 16 grup, 5–10'ar.
- **Yerdeki eşya:** parçanın adı bir etikettir; şekli türü, rengi nadirliği söyler. **Tıklayınca** alınır, uzaktaysan gemi gider.
  Alt tuşu adları gizler. Efekt nadirlikle büyür. Kredi ve maden kendiliğinden toplanır.

**Karşılaşmalar** (`objektif.ts`; her sistemde üçü): Sinyal Kulesi (60 sn ayakta tut) · Konvoy (koru ya da soy) · Av (adı bilinen kaptan) ·
Dev Kruvazör (jeneratörleri vur, patlamadan kaç) · Çöküş Yarığı (kestikçe büyür ve daha çok öder) · Arena (al ve çık ya da ikiye katla).
Kara Borsa seyrek bir dükkândır. Savaşı durdurup bilmece oynatan karşılaşma eklenmez.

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
- Düşmüş istasyonlara sefer yok; merkeze inen yol hep uçularak geçilir.

**Öz** şuralardan dolar: istasyon (Kredi'yle) · yıldızdan yavaş çekim (yaratıklar sezer) · Ayrıştır · maden zinciri · kesilen düşmandan küçük damla.
**Bedeli ve düşme oranları gevşetilmez.**

**Arkadaşla:** parti en çok 5 kişi, lider sıçrarken aynı sistemdekiler birlikte gider · haritada ortak işaret · düşeni 3,5 sn yanında durarak
kaldırmak · istasyonda takas · düello (kimse bir şey kaybetmez) · **Açık uçuş:** yalnız kara delikte, yalnız isteyenler arasında.

**Harita** (H galaksi, M sistem, Tab uçarken): ilk açılışta yalnız istasyon, görev, arkadaş ve rota görünür. Madenler tek düğmenin altındadır; seçim
hatırlanır.

## 6. Co-op

- Kredi ortaktır, herkes tamamını alır. Muhafızdan parça herkese ayrı düşer.
- Her ek oyuncu düşman canını %40 artırır, haritaya bir grup ekler. Oyun tek başına da tamdır.
- `npm run arkadas` oyunu derleyip tek sunucudan verir; davet adresi Parti penceresindedir. GOD orada kapalıdır.
- Pilot, tarayıcının gizli anahtarına bağlıdır; başka tarayıcıda Ayarlar'daki kodla açılır.

## 7. Ağ ve performans

- İstemci: aynı düşmanlar tek çizimde, mermi ve patlamalar havuzdan. Sunucu: uzaysal ızgara. Ağ: 20 Hz durum, 10 Hz küçük düşman karesi,
  yalnız radardakiler.
- Bütçeler denetimdedir (`kontrol.ts`): 500 düşmanda bir adım 50 ms'nin çok altında kalmalıdır.
- **Yeni model denetlenir** (`tools/model_denetle.mjs`): uzunluğu sıfır yüzey normali ışımayı bozar ve ekranda siyah blok çıkarır.

## 8. Ekranlar ve sözlük

**Ekrandaki ad kuralı:** günlük dilde kullanılmayan, kısa, sert adlar. Yerler kaybolmuş kentlerin, kişiler eski kralların adlarıdır; içeri
indikçe kentler eskir. Kod kimlikleri (`Sultanhanı`, `demirkor`, `ayaz`…) kayıtlar bozulmasın diye değişmez, yalnız görünen `ad` değişir.

- **Kişiler:** Sencar · Menua (Suyab'ın komutanı) · Argiş · Muvatal · Labarna. **Muhafızlar:** Ninurta, Erra, Teşup, Enkidu; Nergal.
- **Taraflar:** Karkas (madenci hanedanı, dış kolu borçla yönetir) · Zemheri (mühendisler, bildiğini satmaz) · Sürgün (hanedanı olmayanlar).
- **Terimler:** istasyon, komutan, konvoy, Sarmal, Eksen, Kapı, Öz, Halka, Çöküş, durak, rota, sefer.

**Yazım kuralı:** bugünün temiz Türkçesi. Her replik kim, ne ya da nerede sorularından birini cevaplar. Bilmece, şiir, ünlem yok.

## 9. Arayüz: yüzen pencereler

- Başlığından taşınır, kenarlara ve komşulara yapışır, × ile üst şeride kapanır, raptiyeyle sabitlenir. Sabit pencereyi Esc kapatmaz.
- **Üst üste binmezler:** Hedef, Durum uzadıkça yukarı; Ganimet, Görevler uzadıkça aşağı kayar. Elle taşınan pencere yerinde kalır.
- Üstte açılan pencereler (Gemi, İstasyon, Ayarlar) arkasını göstermez; köşedekiler hafif saydamdır.
- **Esc her basışta tek iş yapar:** üst katman, harita, en son açılan pencere, seçili hedef.
- **Kademeli açılış** (`arayuz/kademe.ts`): yeni pilot boş ekranla başlar, sistemler hikâye adımlarıyla açılır.
- **Eğitim** (`arayuz/rehber.ts`): ders yalnız yeni bir şey öğretirken görünür, aradaki sessizlikte hiçbir kutu açılmaz, istenen an atlanır.
  Ekrandaki sarı nokta yalnız eğitimdedir.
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
- **Muhafız dövüşü** (ölçüldü, kaçan bot): açılışın Bekçi'si 41 sn, 4. seviyede Namtar 14 sn. Nergal'i açılış takımıyla 40 denemede 0–17 kez yener.
- **Hanedan dengesi** (`tools/denge.mts hanedan`): aynı parça yığınından en iyi dizilim, 10. ve 20. seviyede birbirinin ±%15'i sürede yener; 30'da hasarları
  %14 içinde. Karkas öbürlerinden %37 dayanıklı, yavaş döner.

## 11. Hikâye: yol

- **Omurga:** yol merkezi kuruttu; Sarmal boyunca içeri inersin, 5. perdenin sonunda merkez patlar ve galaksinin öbür ucuna fırlatılırsın.
  Oyun 1.0'da orada biter. Öbür kol sonraya kalır (`SONRA.md`).
- **Bugün oynanan:** açılış (Uyanış'tan Otrar'a, atlanabilir) ve 1. perde (Vurulan Konvoy, Boş Reaktörler, Sevkiyat Kaydı, Muvatal'ın Rotası,
  Kayıt Dışı Yük, Yükün Kaynağı), yol üstünde beş ara görev (`gorev.ts`).
- Metin telsizden gelir (`hikaye.ts` `TELSIZ`). Tam ekran görsel yok; büyük anlar C bölümünde oyun içi kamera sahnesi olacak.
- Hikâyeden bağımsız her yere gidilir; hikâye anları yine sırayla yaşanır. Adım pilot başınadır, yerler ortaktır.

## 12. Görünüş ve ses

- **Uzay karanlıktır, tek ışık yıldızdan gelir** (`isik.ts`). Bulutsu hafif, renk bölgeye göre (`uzayArka.ts`). Görüntü zinciri `src/vfx/VfxPipeline.ts`.
- **Zeminin dili ışıktır:** kızıl alan tehlike ve kalan süresi (`alanVfx.ts`), köşe ayracı seçili hedef, mavi kapanan halka bozulan alan, sarı
  halka sersemleyen düşman. Kalkan yalnız vurulunca görünür.
- **Çöküş Yarığı** kendi gölgelendiricisidir; hazır model değildir.
- **Kim kimdir:** hanedan gemileri düz yüzeyli ve simetrik; Çöküş yaratıkları kırık kabuk, mor çatlak, zümrüt çekirdek. Rol siluetten okunur.
- **Oyuncu gemisi:** onaylı çizimin (`docs/taslak/gemi-2.png`) beş parçası, `tools/gemi_pisir.py` yerine oturtur. Açılmamış parça çizilmez; bütün gemi 150 br.
- **Modeller:** `public/assets/model/`, `tools/model_hazirla.py` hazırlar, `tools/model_denetle.mjs` denetler. DarkOrbit varlıkları yalnız
  yerelde durur, git'e girmez. **Karar:** hepsi kalkacak (D bölümü); beş modeli kullanıcı bulur, gerisini Blender ve kod yapar.
- **Ses** (`src/ses/`): yankı yok, her şey kokpitin içinden duyulur. Yeni ses `tools/ses_hazirla.py` ile girer.

## 13. Yapım sırası

Her faz bir soruyla biter; cevap "hayır"sa sonrakine geçilmez.

| Bölüm (`PLAN.md`) | Ne | Durum |
|---|---|---|
| Faz 0–1, A | Kurtarma, hata turu, adlar, galaksi, savaş kuralları, fiziksel ganimet, maden kayası | bitti |
| B | Beş parçalı gemi, hanedanlar, seviye, kayıt göçü | bitti, oynanacak. Modeli (B6) D'nin başında |
| C | Kamera sahneleri, açılış, olaya bağlı eğitim, ayrışan muhafızlar, 1. perde | sırada |
| D | Dizilen istasyonlar, gemi ve öbür modeller | önce görseller |
| E | 2–5. perdeler, final, sürüm | |

**1.0'a kadar yok:** yeni maden, yeni para, yeni Halka, yeni PvP, yeni mod.

## 14. Eğlenceli olmazsa: kollar

Ucuzdan pahalıya; hiçbiri zorluğu düşürmek değildir. 1) Savaş hissi: ses, sarsıntı, sayılar. 2) Kalabalık ve tempo. 3) Ödülün görünüşü. 4) Destek
kombinasyonları. 5) Yeni bir hareket.
