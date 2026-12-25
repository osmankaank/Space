# Hata turu

24 Aralık 2026, `42d8774` üstünde, ayrı test sunucusunda yeni pilotla. Ekranda gördüklerim ve kodda doğruladıklarım.
Önem: **A** oyunu bozar · **B** oyuncuyu yanıltır ya da sıkar · **C** pürüz. Durum: açık / düzeldi (commit).

## Bulunanlar

| # | Önem | Yer | Ne oluyor | Neden | Durum |
|---|---|---|---|---|---|
| 1 | A | Çöküş Yarığı | Ekranın yarısı düz kenarlı simsiyah blok, gemi görünmüyor | Kapı modelinde (`galaxygate-hades`) uzunluğu sıfır 16 yüzey normali var. NaN piksel üretiyor, ışıma onu bloklar hâlinde yayıyor. Öteki DarkOrbit modellerinde yok | düzeldi |
| 2 | A | Dev Kruvazör | Üç kez 1'e basınca biter: jeneratörler ve çekirdek tek ateş edilmeden yok olur, iki parça, Halka ve şema verir | `objEtkilesim` jeneratörü 1.600 br uzaktan siliyor (`evren.ts`) | düzeldi |
| 3 | A | Bütün boss'lar | Hepsi aynı dört saldırıyı aynı sırayla yapıyor | `dunya.ts` `bossSaldirisi` tek `switch` | düzeldi |
| 4 | A | Izgara | 6 Çoğaltıcı 3.038 hasar/sn, 6 farklı destek 1.481 | Aynı destek üst üste sayılıyor (`parca.ts`) | düzeldi |
| 5 | B | Eğitim | Sessiz bekleme sırasında üstteki kart kapanıyor ama sağdaki panel sıradaki dersi hemen gösteriyor | `main.ts`, `aciklamaIcerigi` beklemeye bakmıyor | düzeldi |
| 6 | B | Eğitim, ilk adım | Aynı ders iki kutuda birden yazıyor ("Gemiyi hareket ettir" ve "Gemiyi Yönetme") | Kart ve açıklama paneli ayrı ayrı kuruluyor | düzeldi |
| 7 | B | Hedef penceresi | Hedef seçince Durum penceresinin üstüne biniyor, can çubuğunun başlığı görünmüyor | Durum maden satırıyla uzadı, Hedef'in yeri sabit | düzeldi |
| 8 | B | Ganimet penceresi | Beş görev açıkken Görevler listesinin üstüne biniyor | Aynı neden | düzeldi |
| 9 | B | Pencereler | Üst üste gelen saydam pencerelerde alttaki yazı üsttekine karışıyor | Panel zemini yarı saydam | düzeldi |
| 10 | B | Konvoy, Kruvazör | Yakındaki bölge muhafızı uyanıp karşılaşmaya karışıyor, konvoya yaklaşılamıyor | Muhafız balonu karşılaşma yerini kapsıyor | düzeldi |
| 11 | B | Seviye 1 | Beş uzman düşman türü birden çıkıyor | `biyomArketipiSec` seviyeye bakmıyor | düzeldi |
| 12 | B | Adlar | Aynı nesne etikette "Eski Kapsül", mesajda "Kadim Kasa" | İki ayrı metin | düzeldi |
| 13 | B | Sarı noktalar | Her parça alışında ve dokuz sistemde yanıyor | `pencereler.ts` `noktalariSenkronla` | düzeldi |
| 14 | B | Hikâye | Yağma ve Sessiz Kervan aynı "üç ölü gemi, sonra boss" kalıbı | `sahneler.ts` | düzeldi: VN-83-2'de sızıntı kapatılır |
| 15 | C | Mesajlar | "KRUVAZÖR ÇEKİRDEĞİ KIRILDI! 20 sn içinde 950 br dışına kaç" gibi büyük harfli, birimli metinler | — | düzeldi |
| 16 | C | Tasarım belgesi | Düşme oranları koddakinden dört kat yüksek yazıyor | Belge eskidi | düzeldi |
| 17 | B | Dev Kruvazör | Tek enkaz seviye 5'te yaklaşık 2.600 Kredi bırakıyor, bir yer ortalaması 250 | `krediBaz × 2,4`, iki parça ve ara görev ödülü üst üste | ölçüldü, değişmedi: aynı seviyede Av 2.180, Kruvazör 2.380, Arena'nın ikinci turu 3.960 Kredi. Karşılaşmaların hepsi bu basamakta |
| 18 | C | Çekilme mesajı | "−0 Kredi, −59 Öz" yazıyor | Sıfır kalem de yazılıyor | düzeldi |
| 19 | C | Kuşak | Yeşil lekeli plazma kayaları yeni maden kayalarının yanında sırıtıyor | DarkOrbit modeli | düzeldi |
| 20 | B | Parti penceresi | Gelen takas ve düello isteği, üyenin satırına tıklanmadan görünmüyor | Kabul düğmesi kapalı menünün içinde | düzeldi |
| 21 | B | Uçuş | Fare hareketi gelmeden basılan tık (dokunmatik, pencereye dönüş) gemiyi başka yere yolluyor | Basış konumu son hareketten okunuyordu | düzeldi |
| 22 | B | Muhafızlar | Baştan sona mavi, en iyi dizilimli 10. seviye gemi dengi muhafızı 2–3 sn'de bitiriyor | Muhafız canı donanımla büyümüyor; eski gemide de böyleydi | düzeldi: 17–38 sn |
| 23 | A | Son perde | İkinci ışığa giderken düşen Hatra'da uyanıyor, yol 210 Öz, en büyük depo 170: oyun kilitleniyor | Yakılan istasyon yalnız o an depo dolduruyordu | düzeldi: yakılan istasyon açılır |
| 24 | A | Eridu | "Üçünü yakarsan Eridu'ya varırsın" deniyor, yol 276 Öz; Labarna'ya her yenilişte 468 Öz | Sefer düşmüş istasyona gitmiyordu | düzeldi: üçüncü ışıkta Eridu uyanır |
| 25 | A | Tecrübe | Labarna'ya yenilip Kapı'dan her geçişte seviyenin %40'ı geliyor; bot ölerek 549. seviyeye çıktı | Geri alınan adım yeniden ödüyordu | düzeldi |
| 26 | B | Yapılar | Kaydı okunan gözlemevi ekrandan siliniyor | Biten karşılaşma çizilmiyordu | düzeldi |
| 27 | B | Kendi Öz'ün | Kuşağın kayaları bitince adım yarım saat bekletiyor | Yalnız zincir sayılıyordu | düzeldi |
| 28 | B | Bekçi | Açılışta düşenin karşısına canı dolu çıkıyor; yerinde duran yeni oyuncu geçemiyor | Yara silinmiyordu, kart dönmeyi söylemiyordu | düzeldi |
| 29 | C | Görevler | On beş ara görev açıkken pencere mini haritanın üstüne biniyor | Liste sınırsızdı | düzeldi |
| 30 | A | Hız | Dört iyi Motor takan gemi 520'yi geçiyor, ışık hızında sayılıyor: ateş edemiyor, yanaşamıyor | Motorun tavanı yoktu | düzeldi: en çok 500 |
| 31 | B | Hikâye | Emirdeki konvoy ölürse iş yarım saate kadar yeniden kurulmuyor | Kural yalnız ara görevlerdeydi | düzeldi |
| 32 | B | Labarna | Dengi pilot hiçbir gemiyle yenemiyor, Karkas bütün muhafızlarda geride | Ölçüm gemiyi ataletsiz uçuruyordu, "kaçan yener" sonucu yanlıştı | düzeldi: ölçüm oyunun fiziğiyle; Labarna'nın vuruşu −%20, Karkas'a yaratık hasarı −%25 |
| 33 | B | Yol oku | Karşılaşma isteyen hikâye adımında ok karşılaşmayı değil yıldızı gösteriyor | Adımın yeri yalnız yıldız koduydu | düzeldi |
| 34 | B | Son perde | Üç Işık ile Labarna bota 2–5 saat sürüyor; süre sınırındaki üç koşunun ikisi Üç Işık'ta, biri Labarna'da kaldı | Botun donanımı dengi gemiden zayıf; tempo mu bot mu ayrılmadı | açık |

## Bakılan yerler

Sorunsuz: pilot oluşturma, kontrol seçimi, ilk dört eğitim adımı, eğitimi atlama, istasyon penceresinin beş sekmesi, Gemi
penceresi, galaksi haritası (yakın ve uzak), Tab haritası, sıçrama ve varış, Sinyal Kulesi, ölüm ve çekilme ücreti, sayfayı
yenileyip kaldığı yerden sürme.

Yalnız otomatik denetimle bakılan: kayıt göçünün eski sürümleri, ekli düşmanlar, laboratuvar işleri.

25 Aralık'ta canlıda: Arena (yaklaşınca başlıyor, tur ve kat yazıyor), dört duraklık tek yolculuk (170'ten 59 Öz'e), Dev Kruvazör baştan
sona (muhafızlar, iki jeneratör, çekirdek, geri sayım, kaçış; başlangıç gemisi tek başına yenemiyor), maden kayası ve zincir.

Aynı gün yeni gemiyle: eğitim baştan sona (Uyanış'tan Otrar'a, gövde ve ilk kare dersi dahil), vurulan konvoy ve Namtar, sayfayı
yenileyip aynı adımda sürme, iki pilotla parti, gemi inceleme, takas (iki kayıtta da doğrulandı) ve düello.

Botun bulduklarından sonra: üç ışık, Eridu seferi, iki pilotla ortak ışık, üç yapı türü, Kayıp Elçi görevi, takılı silahların gemideki yeri.

## Bakılmadı

Kara Borsa'nın ekranı · yolda pusu (yalnız denetimde) · iki ayrı bilgisayardan
bağlantı · uzun oturumda bellek.
