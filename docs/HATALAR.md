# Hata turu

24 Aralık 2026, `42d8774` üstünde, ayrı test sunucusunda yeni pilotla. Ekranda gördüklerim ve kodda doğruladıklarım.
Önem: **A** oyunu bozar · **B** oyuncuyu yanıltır ya da sıkar · **C** pürüz. Durum: açık / düzeldi (commit).

## Bulunanlar

| # | Önem | Yer | Ne oluyor | Neden | Durum |
|---|---|---|---|---|---|
| 1 | A | Çöküş Yarığı | Ekranın yarısı düz kenarlı simsiyah blok, gemi görünmüyor | Kapı modelinde (`galaxygate-hades`) uzunluğu sıfır 16 yüzey normali var. NaN piksel üretiyor, ışıma onu bloklar hâlinde yayıyor. Öteki DarkOrbit modellerinde yok | düzeldi |
| 2 | A | Dev Kruvazör | Üç kez 1'e basınca biter: jeneratörler ve çekirdek tek ateş edilmeden yok olur, iki parça, Halka ve şema verir | `objEtkilesim` jeneratörü 1.600 br uzaktan siliyor (`evren.ts`) | düzeldi |
| 3 | A | Bütün boss'lar | Hepsi aynı dört saldırıyı aynı sırayla yapıyor | `dunya.ts` `bossSaldirisi` tek `switch` | açık, Faz 2 |
| 4 | A | Izgara | 6 Çoğaltıcı 3.038 hasar/sn, 6 farklı destek 1.481 | Aynı destek üst üste sayılıyor (`parca.ts`) | düzeldi |
| 5 | B | Eğitim | Sessiz bekleme sırasında üstteki kart kapanıyor ama sağdaki panel sıradaki dersi hemen gösteriyor | `main.ts`, `aciklamaIcerigi` beklemeye bakmıyor | düzeldi |
| 6 | B | Eğitim, ilk adım | Aynı ders iki kutuda birden yazıyor ("Gemiyi hareket ettir" ve "Gemiyi Yönetme") | Kart ve açıklama paneli ayrı ayrı kuruluyor | açık, Faz 2 |
| 7 | B | Hedef penceresi | Hedef seçince Durum penceresinin üstüne biniyor, can çubuğunun başlığı görünmüyor | Durum maden satırıyla uzadı, Hedef'in yeri sabit | düzeldi |
| 8 | B | Ganimet penceresi | Beş görev açıkken Görevler listesinin üstüne biniyor | Aynı neden | düzeldi |
| 9 | B | Pencereler | Üst üste gelen saydam pencerelerde alttaki yazı üsttekine karışıyor | Panel zemini yarı saydam | düzeldi |
| 10 | B | Konvoy, Kruvazör | Yakındaki bölge muhafızı uyanıp karşılaşmaya karışıyor, konvoya yaklaşılamıyor | Muhafız balonu karşılaşma yerini kapsıyor | düzeldi |
| 11 | B | Seviye 1 | Beş uzman düşman türü birden çıkıyor | `biyomArketipiSec` seviyeye bakmıyor | düzeldi |
| 12 | B | Adlar | Aynı nesne etikette "Eski Kapsül", mesajda "Kadim Kasa" | İki ayrı metin | düzeldi |
| 13 | B | Sarı noktalar | Her parça alışında ve dokuz sistemde yanıyor | `pencereler.ts` `noktalariSenkronla` | düzeldi |
| 14 | B | Hikâye | Yağma ve Sessiz Kervan aynı "üç ölü gemi, sonra boss" kalıbı | `sahneler.ts` | açık, Faz 2 |
| 15 | C | Mesajlar | "KRUVAZÖR ÇEKİRDEĞİ KIRILDI! 20 sn içinde 950 br dışına kaç" gibi büyük harfli, birimli metinler | — | açık, Faz 2 |
| 16 | C | Tasarım belgesi | Düşme oranları koddakinden dört kat yüksek yazıyor | Belge eskidi | düzeldi |
| 17 | B | Dev Kruvazör | Tek enkaz seviye 5'te yaklaşık 2.600 Kredi bırakıyor, bir yer ortalaması 250 | `krediBaz × 2,4`, iki parça ve ara görev ödülü üst üste | ölçüldü, değişmedi: aynı seviyede Av 2.180, Kruvazör 2.380, Arena'nın ikinci turu 3.960 Kredi. Karşılaşmaların hepsi bu basamakta |
| 18 | C | Çekilme mesajı | "−0 Kredi, −59 Öz" yazıyor | Sıfır kalem de yazılıyor | düzeldi |
| 19 | C | Kuşak | Yeşil lekeli plazma kayaları yeni maden kayalarının yanında sırıtıyor | DarkOrbit modeli | açık, D3 |

## Bakılan yerler

Sorunsuz: pilot oluşturma, kontrol seçimi, ilk dört eğitim adımı, eğitimi atlama, istasyon penceresinin beş sekmesi, Gemi
penceresi, galaksi haritası (yakın ve uzak), Tab haritası, sıçrama ve varış, Sinyal Kulesi, ölüm ve çekilme ücreti, sayfayı
yenileyip kaldığı yerden sürme.

Yalnız otomatik denetimle bakılan: parti, takas, düello, kayıt göçü, damar, ekli düşmanlar, laboratuvar işleri.

25 Aralık'ta canlıda: Arena (yaklaşınca başlıyor, tur ve kat yazıyor), dört duraklık tek yolculuk (170'ten 59 Öz'e), Dev Kruvazör baştan
sona (muhafızlar, iki jeneratör, çekirdek, geri sayım, kaçış; başlangıç gemisi tek başına yenemiyor), maden kayası ve zincir.

## Bakılmadı

Eğitimin 5–15. adımları ekranda (yeni gemi eğitimiyle birlikte bakılacak) · yağma ve Sessiz Kervan sahneleri · Kara Borsa'nın ekranı · yolda
pusu (yalnız denetimde) · fareyle uçuş · iki
gerçek pilotla parti, takas ve düello · uzun oturumda bellek · silinecek dört objektif (Eski Kapsül, Kopan Kargo, Sessiz
Geçiş, Tutulma).
