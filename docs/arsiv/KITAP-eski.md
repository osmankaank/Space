# ÇÖKÜŞ — Kitap

> **Durum (2026-12-16):** 1. perdenin başına oynanan açılış eklendi (Bölüm 4); anlatımın çoğu telsize geçti. Önceki durum (2026-12-11): H2/Sanat Yönetimi revizyonu; 1. perde görselleri oyunda, hikâye anları tam ekran. Kadim astral medeniyet estetiği, Sarmal Yol (24 bölgesel han) ile İpek Yolu (9 kadim sekizgen kapı) ayrımı, hikâyenin bütün yolu, 1. perdenin ayrıntısı ve gelecek sistemler. 1. perde kodda (`shared/oyun/hikaye.ts`). Tasarım ve sayılar: `TASARIM.md`.

"Önce kitabı yazmalıyız, sonra filmi çekeriz." Bu belge kitap. Görsel konunca oyunda görünür; olmayanın yerinde tek satır durur (Bölüm 8).

---

## 0. Üç kural

1. **Hikâye yan planda.** Oyunu avlanmak, yapı kurmak ve yol bulmak taşır. Hikâye kısa konuşur, sık kesmez. Yalnız kilit anlar (merkezdeki kopuş, İpek Yolu ekseninde öbür uca fırlatılma) çarpıcıdır.
2. **Hikâye mekanik icat etmez.** Var olan sistemleri kullanır: yakıt, tehlike, han, yaratık istasyonu, boss. Hikâye adımı "şuraya git, şunu yen, şuraya yanaş" der. Zorluğu yolun kendisi verir.
3. **Hikâye kolaylaştırmaz.** Hiçbir hikâye adımı tehlikeyi düşürmez, yakıt bağışlamaz, düşmanı zayıflatmaz. Ödüller büyümedir (parça, Gövde Plakası), kestirme değildir.

---

## 1. Dünya: dört gerçek ve kadim uygarlık

Oyuncu bunları baştan bilmez; perdeler ilerledikçe öğrenir.

### Medeniyetin tonu: Alacakaranlıktaki Kadim Astral Uygarlık
Evrenin sakinleri paslı hurdalarla uçan ortaçağ tüccarları değil; binlerce yıl önce ışık hızını aşmış kadim bir uygarlığın mirasçılarıdır. Bu uygarlık, **Öz** enerjisinin yalnızca kusursuz matematiksel ve geometrik oranlarla (sekizgen Selçuklu yıldızı / *kündekâri*, harmonik halkalar) dizginlenebildiğini keşfetmişti. Gemilerin obsidyen-titanyum gövdelerindeki ince altın devreler ve gövdeyi saran **altın sıçrama halkaları** birer süs değil, çalışan enerji kanallarıdır. Ancak günümüz insanları atalarının bu muazzam altyapısını yalnızca işletiyor, ardındaki bilimi ise unutmuş durumdalar.

1. **Öz.** Galaksinin kalbindeki kara delikten damıtılan altın-kehribar enerji. Gemilerin gövdesindeki geometrik kanallarda akar ve sıçrama halkalarını ateşler (oyunda **Yakıt**). Depo doluyken geminin altın hatları parlar; yakıt bittiğinde gemi karanlık bir obsidyen kütlesine dönüşür. Yıldızlar da ham öz verir ama yavaş ve kirli; öz çeken gemiyi yaratıklar sezer.
2. **Sarmal Yol (24 Bölgesel Han).** Yıldız yoğunluğunun yüksek olduğu ana sarmal kol boyunca, standart 1.000 ışık yıllık sıçramalarla ilerlenen yerel ticaret yayı. Üzerindeki 24 han sonradan kurulmuş ikmal noktalarıdır; galaksiyi bir uçtan diğerine aşmaya yetmez.
3. **İpek Yolu (9 Kadim Kervansaray).** Galaksiyi merkezden düz bir eksenle kesen, kadim uygarlığın inşa ettiği 9 devasa sekizgen yıldız kapısı (4 dış kapı + merkezdeki **Ulu Han [5. Kapı]** + Yabani kol tarafındaki 4 kapı). Merkezdeki Ulu Han, kalpten çektiği saf Öz'ü bu düz hatta pompalayarak galaksinin iki ucu arasında anında ışınlanma sağlardı. Çöküş merkezi vurunca 5. Kapı kilitlendi ve hattaki diğer 8 kapının altın geometrik ağları söndü.
4. **Çöküş.** Kalbin yarası. Öz çekildikçe merkez çöküyor ve karanlık dışa yayılıyor. Yaratıklar öze açtır: özün aktığı yere, öz toplayan gemiye gelirler. İçteki altı bölgesel han Çöküş'e düştü; 9 kadim kapı ise uzayda sönük birer kara anıt olarak bekliyor.

**Gizli gerçek (5. perdede açılır):** Kalbi kurutan İpek Yolu'nun kendisiydi. Yüzyıllar boyunca 9 kadim kapıyı ve milyonlarca sıçrama halkasını beslemek için çekilen Öz, galaktik çekirdeği tüketti.

### Hikâyenin oyundaki karşılığı

| Hikâyede | Oyunda |
|---|---|
| Öz | Yakıt |
| Bölgesel han özü saklar ve satar | Hana yanaşınca depo dolar, yakıt Kredi'yle (H2) |
| Yıldızdan ham öz | Yıldız yakınında yakıt yavaş dolar; dolarken yaratıklar sezer ve gelir (H2) |
| Çöküş merkezden yayılır | Tehlike merkeze yaklaştıkça artar |
| Yolun ışığı korur | Tehlike ve ganimet sarmal yoldan uzaklaştıkça artar |
| Düşmüş han | Yanaşılmaz, doğuş yeri olmaz |
| Ölü kadim kapılar (öbür kol) | Hikâyede yeniden ateşlenince doğuş yeri olur (H7); 10. perdede İpek Yolu ağı açılır |

---

## 2. Yol: on perde (9 kapı simetrisi)

İpek Yolu'nun 9 kadim kapısı kapalı olduğu için pilot dış uçtaki Sultanhanı'ndan başlar, **Sarmal Yol** boyunca merkeze iner (1–5. perde). Merkezdeki 5. Kapı'da (Ulu Han) yaşanan kopuşla birlikte İpek Yolu ekseni boyunca galaksinin öbür ucundaki 9. Kapı'ya fırlatılır ve **Yabani kol** boyunca sönmüş kadim kapıları tek tek yeniden yakarak merkeze döner (6–10. perde).

| Perde | Ad | Nerede | Tehlike (seviye) | Kilit an | Ne öğretir ya da sınar · ne gelir |
|---|---|---|---|---|---|
| 1 | **Son Kervan** | Sultanhanı (1. Kapı gölgesi) → Ağzıkara → Alay (1–3. han) | 1–1,7 (1–5) | Ilgaz'ın astral kayıt defteri: "Yük: saf Öz. Ulu Han'dan." | Av, yanaşma, sıçrama, yakıt hesabı, yoldan çıkmak |
| 2 | **Kararan Yol** | Sarı Han → Horozlu Han (4–7. han · 2. Kapı kesişimi) | ~1,5–2 (3–6) | Bir hanın feneri söner; 2. Kadim Kapı'nın sönük iskeleti görülür | Kalkanlı düşman · Gemi 2 (tersane) |
| 3 | **Obruk** | Obruk Han → Kırkgöz Han (8–11. han · 3. Kapı kesişimi) | ~2–2,5 (6–8) | Bir yıldız içine çöker, yerinde kara delik kalır | Yer türleri (kara delik, asteroit kuşağı) · Topçu · Haritada Çöküş katmanı |
| 4 | **Susuz** | Susuz Han → Eğirdir Han (12–17. han · 4. Kapı kesişimi) | ~2,5–3,3 (8–13) | Kervanbaşı Ilgaz bulunur: "Özü Ulu Han'a geri götürüyorum." | Kıtlık: yakıt pahalı, uzun yıldız durakları · Bombacı · Gemi 3 ve 4 |
| 5 | **Düşmüş Hanlar** | Hatun Han (18) → 6 düşmüş han → **Ulu Han (5. Kapı, merkez)** | 3,5–5 (13–21) | **Kopuş** ve **fırlatılma** (Bölüm 3) | Hansız yol: yalnız yıldız yakıtı · Elit pilot |
| 6 | **Sönmüş Uç** | Yabani kolun dış ucu (**9. Kadim Kapı**) | ~3 (11) | Bekçi ile 9. Kapı'nın altın geometrik ağını yeniden ateşlemek | Hansız başlangıç; yaktığın kadim kapı doğuş yerin olur |
| 7 | **İkiz Kapılar** | Yabani kol, dıştan içe (**8. Kadim Kapı**) | 3–3,5 | Haritadaki yeşil İpek Yolu hattında kapılar tek tek yanar | Gemi 5 · Yabani kol yaratıkları |
| 8 | **Kanunsuz Kol** | Yabani kolun ortası (**7. Kadim Kapı**) | 3,5–4 | Yüzyıllar sonra İpek Yolu'nu yeniden bağlayan ilk öncü sensin | Ganimet tavanda; isteğe bağlı PvP bölgeleri (belki) |
| 9 | **Kalbin Öbür Yüzü** | Yabani kolun iç ucu (**6. Kadim Kapı**) | 4–4,5 | Merkezin öbür yakasındaki son kadim kapı uyanır | Çöküş'ün ağır türleri |
| 10 | **Yolun Birleşmesi** | Merkez (**5. Kapı / Ulu Han**, öbür yandan) | 5 (21) | 1'den 9'a tüm kapılar bağlanır; kalbe Öz dengesi verilir | **Oyun sonu:** 9 kapılı İpek Yolu ışınlanma ağı açılır + ortak Çöküş cephesi |

**Neden 6–10. perdeler dıştan içe doğru?** Tehlike merkeze yakınlıktan ve Sarmal Yol'dan uzaklıktan gelir. Yabani kol yoldan uzak: dış ucu ~3, iç ucu 5. Hikâye merkezden dışa gitseydi her perde bir öncekinden kolay olurdu. Dış uçtaki 9. Kapı'dan başlayıp içe doğru 8., 7. ve 6. kapıları uyandırarak ilerlemek zorluğu sürekli tırmandırır ve 10. perdede iki yarının merkezde birleşmesini sağlar.

---

## 3. Kilit anlar

Hikâyenin akılda kalması gereken iki kırılma anı. Bunlar için sinematik `16:9` görseller ve video geçişleri gelecek; kod şimdilik yer tutucu gösterir.

**Kopuş (5. perde sonu).** Galaksinin tam merkezindeki **5. Kadim Kapı'nın (Ulu Han)** iç avlusundasın. Kervanbaşı Ilgaz topladığı saf Öz'ü çekirdeğe geri akıtmaya çalışıyor. Çekirdek enerjiyi reddediyor: yüzyıllarca çekilen Öz bir anda geri tepiyor ve dev sekizgen kapının enerji halkaları kontrolsüzce ateşleniyor.
- **Ekran:** Merkez beyaza döner, galaksi haritası bir an tamamen görünür, İpek Yolu'nun yeşil kesik çizgisi (9 kapı hattı) boydan boya yanar.
- **Oyunda:** Son boss (Ulu Hancı ya da çekirdek muhafızı) yenilir, ardından 10 sn kaçış: kırmızı alanlar her yerde, harmonik kafes parçalanır. Kaçamazsan da fırlatılırsın (ölüm burada ceza değil, hikâyenin parçasıdır).

**Fırlatılma.** Geri tepen enerji gemiyi İpek Yolu ekseni boyunca savurur: klasik mavi ışık hızı tüneli yerine altın ve zümrüt yeşili geometrik ışık kafeslerinin yırtıldığı dev bir solucan deliği oluşur. Galaksinin öbür ucunda, Yabani kolun ucundaki sönük **9. Kadim Kapı**'nın gölgesinde, deposu boş ve gövde devreleri sönmüş hâlde uyanırsın.
- **Oyunda:** **Doğuş yerin artık yok.** Bekçi'nin rehberliğinde 9. Kapı'nın çekirdeğini ateşleyene kadar ölürsen bu ucun sönük yıldızı yakınında doğarsın, ambarındaki her şey riskte kalır. Yakıtı yıldızdan toplarsın, yaratıklar sezer.
- Böylece 6. perde hayatta kalmakla başlar; ilk kadim kapıyı uyandırmak ilk güvenli an olur.

---

## 4. 1. Perde: Son Kervan (kodda)

Yeni pilot sistemin en dış ucunda, güçsüz gemisi **Saka**'da uyanır; ilk ışık, İpek Yolu'nun sönük **1. Kadim Kapısı**'nın gölgesinde kurulu **Sultanhanı**'dır. Çöküş'ten haberi yok. Perde her mekaniği bir kez ister.

**Açılış (tek kişilik başlangıç yıldızı `YL-28-6`, 5 fiziksel bölge, PoE 2 Riverbank ritmi, ~10-15 dk, her an atlanabilir).** Sözler telsizden gelir; "Saka" geminin kendi sesidir. Her adım bitince kart kaybolur ve sonraki adım zorunlu sessiz süre (`6-12 sn`) dolmadan açılmaz.

| Bölge & Adım (`kod`) | Ne olur | Biter |
|---|---|---|
| **1. Dış Enkaz** (`uyanis` → `kamera` → `ilk_temas`) | Karanlıktan açılış, hareket (`450 br`), iki yönlü teker zoom, 700 br önde 2 pasif Gezgin (`Boşluk` ateş & Kredi). | 2 Gezgin düşünce (`10 sn` sessiz) |
| **2. Sessiz Kervan** (`enkaz` → `izgara` → `taktik`) | `1.800 br` ötedeki kervan enkazı 3 parça verir (Kalkan, Yeşil Motor, Yeşil Çoğaltıcı). `G` aç: Kalkanı `R` ile döndürüp `K` yuvasına (+%20), Yeşil Motoru `M` yuvasına, Çoğaltıcı'yı Lazer+Roket arasına tak, `G` kapat (`8 sn` sessiz). Sonra 2 dalga taktik savaş: Dalga 1 (2 Avcı + Topçu: `Q` + plazma kaçışı) → Dalga 2 (Elit + 2 Gezgin: `V` + arkadan `×1,35`). | İki dalga tamam (`12 sn` sessiz) |
| **3. Gezegen Yörüngesi** (`hiz_bari` → `harita`) | `~32.000 br` yörünge hattında alt hız barı (canlı hız, çekim tavanı, `1c` hilal): `Shift` ile `1c` geç ve yavaşla (`8 sn` sessiz). Sonra `Tab`/Mini haritadan Kızıl Asteroit Kuşağı'nı seçip `Shift` otopilotuyla uç. | Kuşağa varış (`10 sn` sessiz) |
| **4. Kızıl Asteroit Kuşağı** (`damar` → `ekli` → `ikinci_silah`) | `~55.000 br` ötede gerçek 7 kristallik Yakut damarı (`3'lü` zincir, `12 sn` sessiz). Kuşağın öbür ucunda (`~2.500 br`) Mavi (1 ek) → Mor (2 ek) liderli gruplar; Mor lider Yeşil `Yıldırım` düşürür. `G` ile tak, yeni tuşla ateşle (`10 sn` sessiz). | 2. silah ateşlenince |
| **5. Kırık Çekirdek** (`cekirdek` → `bekci` → `sicrama` → `isik`) | `~60.000 br` ötede Kırık Çekirdek'e `Shift` otopilotu. 2 fazlı Sistem Bekçisi mini-boss; ölünce anında kesilmez, yerdeki ganimet toplanır (`10 sn` sessiz). Halka/Öz dolar, Pervin ulaşır; `J` ile `Sultanhanı`'na sıçra ve dış sınırdan yanaş. | İlk yanaşma (`yagma`) |

**Perde.** Tam ekran anlar 1, 5 ve sonda; ötekiler telsizden.

| Adım | Ne olur (kim konuşur) | Görev satırı | Tetik | Ödül |
|---|---|---|---|---|
| 1 | **Pervin** (Sultanhanı hancısı): kervanlar gelmiyor, yolun içi kararıyor. Sultanhanı'nın kendi göğünde bir kervan pusuya düşürüldü. Üç ölü gemi: yaklaşınca ışığı yanar, kaydı çalar ("Bizi soymadılar. Işığımızı içtiler."); üçüncüsünde Yağmacı uyanır. | Yağmalanmış kervana git (Yıldız haritası) | Yağmacı yenilir, ganimet toplanır | Yağmacı mutlaka bir parça düşürür |
| 2 | Kervan gemilerinin altın devreleri sönmüş, ambarı boş. Sandıklarda Ağzıkara'nın mührü var. Bulduğun hâlâ riskte. | Sultanhanı'na yanaş | yanaşma | — |
| 3 | **Pervin:** mühür Ağzıkara'nın; oranın hancısı bilir. Yol 6 sıçrama, yakıtını hesapla. | Ağzıkara Han'a yanaş | yanaşma | — |
| 4 | **Doğan** (Ağzıkara hancısı): son kervan Kervanbaşı Ilgaz'ındı. Yoldan sapıp kısa yoldan Alay'a gidecekti. Sinyali VN-83-2'de kesildi. Yoldan uzak: depon yetmeyebilir. Orada sırası bozulmamış üç karanlık gemi ve Ilgaz'ın iki kaydı; üçüncü ışık yanınca Özyiyen gelir. | Sessiz Kervan'ı bul (VN-83-2) | Özyiyen yenilir, ganimet toplanır | Özyiyen mutlaka bir parça düşürür |
| 5 | Üç gemi de hasarsız ama tamamen karanlık, yakıtları çekilmiş. Ilgaz'ın astral kayıt levhası: "Yük: saf Öz. Ulu Han'dan. Mühürlü." Levha Alay Han'a götürülmeli. | Alay Han'a yanaş | yanaşma | Gövde Plakası |
| son | **Selime** (Alay hancısı): hanların özü Ulu Han'dan gelirmiş, kimse bilmezdi. Ilgaz içeri, Çöküş'e doğru gitti. | — (2. perde yazılıyor) | — | — |

**Hikâye yerleri** (ortak; açılış pilota özel):
- **Yağmalanmış kervan** (`Sultanhanı/yagma`): Sultanhanı'ndan ~18.000–30.000 br, seviye 1. Boss: **Yağmacı** (açılışta verilen Çoğaltıcı'ya göre iki kat can).
- **Sessiz Kervan** (`VN-83-2/kervan`): Ağzıkara ile Alay arasında, yoldan ~2.000 ışık yılı uzakta. Turuncu cüce, tehlike 1,7 (seviye 5), ganimet ●●. Boss: **Özyiyen** (o da iki kat can).

**Yakıt hesabı (ölçüldü):** Sultanhanı → Ağzıkara 6 sıçrama, 53 yakıt (bir depo yeter). Ağzıkara → VN-83-2 6 sıçrama, 48 yakıt; VN-83-2 → Alay 8 sıçrama, 73 yakıt. Toplam 121: depo yetmez, yolda en az bir kez yıldızdan dolmak gerekir.

---

## 5. Kişiler

Az kişi, kısa söz. Her hanın bir hancısı var; çoğunun adı yok, bir satır konuşur.

| Kişi | Nerede | Kim | Ne zaman |
|---|---|---|---|
| **Pervin** | Sultanhanı (1. Kapı gölgesi) | Hancı. Ağırbaşlı, keskin gözlü, koruyucu. Sarmal Yol'un dış ucunu bekler. | 1. perde; oyun sonunda yeniden |
| **Doğan** | Ağzıkara Han | Hancı. Titiz kayıt tutucu; gözündeki altın usturlab merceğiyle kervan rotalarını izler. | 1. perde |
| **Selime** | Alay Han | Hancı ve arşivci. Kadim astral levhaları ve İpek Yolu kayıtlarını okur. | 1–2. perde |
| **Kervanbaşı Ilgaz** | İz olarak, sonra kendisi | Son kervanın başı. 2–3. perdelerde seyir notları bulunur; Öz'ün kalbi kuruttuğunu anlayıp geri götürmeye karar verir. | Levhası 1. perde, notları 2–3, kendisi 4–5. perde |
| **Ulu Hancı** | Ulu Han (5. Kadim Kapı) | Merkezi yüzyıllardır işleten yorgun koruyucu. Kalbin kuruduğunu biliyordu ama kapılar kapanırsa dış uçtaki milyonların karanlıkta kalacağından korktu. | 5. perde |
| **Bekçi** | Yabani kol (9. Kadim Kapı) | Sönmüş kadim kapıların geometrik devrelerini yeniden uyandırmayı bilen münzevi. | 6–10. perde |

---

## 6. Hikâye kuralları (motor, H3)

- **Adım pilot başınadır.** Kayıtta tek sayı: hangi adımdasın. Adımlar sırayla geçilir; merkeze erken varmak hikâyeyi atlatmaz.
- **Her yere gidilir (Breath of the Wild).** Hikâye hiçbir yeri kapatmaz. Yolu zor yapan doğal sınırlar: yakıt, tehlike, mesafe.
- **Tetikler:** bir hana yanaş · bir hikâye yerinin boss'unu yen · açılışta: yol al, kamera dersi, yaklaş, bağla, temizle, sıçrama varışı.
- **Hikâye yerleri ortaktır.** Aynı anda orada olan herkes aynı sahnededir ve adımı birlikte geçer. Boss öldükten sonra gelen için sahne yeniden kurulur. Yalnız açılış pilota özel yıldız odasındadır (`YL-28-6@<id>`).
- **Ölünce hikâye adımı geri gitmez.** Yenilen boss yenilmiş sayılır. Ama bulunanlar yanaşana kadar risktedir.
- **Ödüller:** hikâye boss'u mutlaka bir parça düşürür (normal boss %25). Perde sonu (bir hana yanaşma adımı) bir Gövde Plakası verir.
- **Telsiz:** anlatımın çoğu oynarken üst ortadaki ince şeritten akar: konuşanın küçük resmi ve tek satır söz. Tıklamayı ve tuşu yutmaz. K son satırları yineler.
- **Hikâye anı (tam ekran, K):** yalnız üç büyük anda (Sultanhanı, Mühürlü Yük, Ulu Han'ın Sırrı). Frostpunk'ın olay ekranları gibi. Görsel bütün ekranı kaplar, yavaşça yaklaşır, imleçle hafifçe kayar; önünde altın öz tozu süzülür, ışık nefes alır, gren ve sinema şeritleri. Yazı görselin boş yanında (sol ya da sağ) sırayla belirir: perde, başlık, sekizgen süs, konuşan, **tek cümle**, görev satırı, "Devam" ve "Haritada göster". Bir an birden çok kare olabilir (ör. önce kervan, sonra levha). Yeni adımda kendiliğinden açılır; K ya da Görev penceresindeki hikâye satırı yeniden gösterir. Oyun durmaz (çok oyunculu): anlar yalnız güvenli anlarda gelir (yanaşınca, boss yenilince). Kodda metinler bu kitabın kısaltılmışıdır (`shared/oyun/hikaye.ts`).
- **Sonra:** sesler, seçenekler (düğmeler basamaklı dizildi; Frostpunk'taki gibi 2–3 seçenek sığar).

---

## 7. Gelecek: bütün parçalar ve nereye oturdukları

### 7.1 Gemiler (H5)
Her gemi mat obsidyen-titanyum gövdeli, ortasında **altın sıçrama halkası** bulunan kadim astral tasarıma sahiptir:

| Gemi | Nerede | Izgara ve rol | Depo |
|---|---|---|---|
| 1 | Başlangıç | Dengeli: 34 açık, 8 kilitli | 100 |
| 2 | Karatay Han (2. perde) | Uzun ve dar, çok Motor yuvası: **keşif**. Silaha az yer. | 150 |
| 3 | Kırkgöz Han (3. perde) | Geniş orta blok: büyük silah + destek kümeleri, **"6 bağlantı"** gemisi. Yavaş. | 90 |
| 4 | Eğirdir Han (4. perde) | Kalkan yuvası bol, çok canlı: **kale**. Çok yavaş. | 120 |
| 5 | Öbür kol (7. perde) | En büyük ızgara; tayfaya yakıt verebilen **kervan** gemisi (Takip edenlerin deposunu doldurur). | 200 |

### 7.2 Yakıt parçaları (H5)
- **Yakıt Tankı** (gövde, 2 kare): depo +30 (Gri) → +120 (Turuncu).
- **Yakıt Toplayıcı** (gövde, 1 kare): yıldızdan dolum ×1,5 (Gri) → ×4 (Turuncu). Sezilme aynı kalır.

### 7.3 Cihazlar (1–4 tuşları)
EMP, Anlık Kalkan, Akıllı Bomba, Hız Patlaması ve **Acil Sıçrayıcı** (hazırlık 1 sn, yakıtın iki katını yer, uzun bekler).

### 7.4 Yer türleri (H5)
Yıldız yakını, Mavi Dev, Kızıl Dev, Nötron Yıldızı, Kara Delik, Volkanik, Buzul, Gaz Devi/Okyanus, Kayalık/Çorak, Asteroit kuşağı, Enkaz alanı, Düşmüş han (iç yol), **Kadim Kapı (1–9. Kapı: sönmüş anıt veya yanmış ışınlanma geçidi)**, Çöküş yarığı.

### 7.5 Özel düşmanlar (H5)
Kalkanlı (Perde 2) · Topçu (Perde 3) · Bombacı (Perde 4) · Elit pilot (Perde 5) · Sürü anası (Perde 7) · Çöküş dokunmuşu (Perde 9).

### 7.6 Halka (öneri, karar bekliyor)
Görsellerdeki altın sıçrama halkası, **gemiden ayrı takılan bir parça** olur (DarkOrbit'teki dronlar gibi ızgaranın dışında, kendi yuvasında):
- **Halka özü taşır.** Sıçrama yakıtı gemide değil halkadadır; halkanın boyu depoyu ve en uzun sıçramayı belirler. 7.2'deki Yakıt Tankı'nın yerini alır.
- **Handa halka değişimi (Martı gibi, ama yalnız hanlarda):** boş halkanı bırakır, dolu birini Kredi'yle alırsın. Herhangi bir handa bırakılır; yol boyunca dolu halka hep vardır. Yolun dışında yoktur.
- **Yabani halkalar:** enkazlarda ve düşmüş hanlarda yarı dolu, sahipsiz halkalar. Bedava değil: öz taşıdıkları için yaratıklar sezer ve korur.
- **Yedek halka ambarda taşınır:** daha uzağa gidersin, ama ambar riski (ölünce gider) ve sezilme artar.
- **Tayfa:** halka verilebilir. Yolda kalan arkadaşına dolu halka götürmek co-op'un ilk nedeni (Gemi 5'in işi bu olur).
- **Hikâyede:** Ilgaz'ın mühürlü yükü saf öz dolu halkalardı; 5. perdenin gizli gerçeği (milyonlarca halka kalbi kuruttu) oyuncunun elindeki parçaya bağlanır.
- **Seçilmeyen:** yıldızlara rastgele dağıtılmış bedava halkalar. Yakıtı bedava yapar (0. kural 3, sert sınırlar).

### 7.7 Ekonomi, Co-op ve Oyun Sonu
- Tek para **Kredi**, yanında **Yakıt** ve **Gövde Plakası**.
- **İpek Yolu Ağı (10. Perde Sonrası):** 9 kadim kapı birleştiğinde oyuncular yüksek Yakıt/Kredi bedeliyle kapılar arasında anında kıtalararası sıçrama yapabilir.
- **Ortak Çöküş cephesi:** Tüm sunucu birlikte düşmüş bölgesel hanları ve sınır sistemlerini geri alır.

---

## 8. Sanat yönetimi ve görsel yer tutucular

Dosya `public/assets/hikaye/<ad>.webp` olarak konunca hikâye anında kendiliğinden görünür; yoksa ne olacağını söyleyen tek satır durur. Kaynaklar `docs/<ad>.jpg`, oyundakiler 1920×1080 webp.

### Sanat Yönetimi Kuralları
- **Malzeme ve Doku:** Kaba taş, pas veya kirli endüstriyel metal yok. Mat siyah obsidyen ve koyu titanyum yüzeyler; yüzeylere ince işlenmiş parlayan **altın geometrik telkâri devreler** (*golden geometric filigree*).
- **Mimari:** Selçuklu sekizgen yıldızı (*Rub el Hizb*) formunda anıtsal enerji kafesleri ve derin ışık tünelleri. Aktif yapılarda parlak altın ağlar, sönmüş yapılarda karanlık obsidyen kanallar.
- **Format:** hikâye anları tam ekran, bütün görseller **`16:9`**. Kişi ya da konu bir yana yaslanır, öbür yan yazıya kalır (kodda `yan`).

### 1. Perde Görsel Listesi (`16:9`, hepsi oyunda)

| Dosya | Ne |
|---|---|
| `sultanhani.webp` | Sultanhanı dış görünüş: arkada devasa sönük 1. Kadim Kapı, önde altın ışıklı istasyon ve sıçrama halkalı gemiler |
| `pervin.webp` | Pervin, Sultanhanı hancısı (altın geometrik işlemeli koyu astral kaftan içinde portre) |
| `yagma.webp` | Yağmalanmış kervan: altın devreleri sönmüş, hasarlı kadim yük gemileri ve kırık Öz kapsülleri |
| `dogan.webp` | Doğan, Ağzıkara hancısı (altın usturlab mercekli portre) |
| `kervan.webp` | Sessiz Kervan: devasa turuncu yıldızın önünde tüm ışıkları sönmüş üç kadim kervan gemisi silüeti |
| `defter.webp` | Kervanbaşı Ilgaz'ın astral kayıt levhası: obsidyen cam üzerinde altın yıldız rotası ve kırık enerji mührü |
| `selime.webp` | Selime, Alay hancısı (elinde ışıklı astral veri levhasıyla arşiv salonunda portre) |

### Kilit Anlar ve İleriki Görseller (`16:9` ve `4:3`)
- `kopus.webp` (`16:9`, hazır; 5. perdede kullanılacak): 5. Kadim Kapı'da (Ulu Han) Öz akışının geri tepmesi ve sekizgen ışık kafesinin kırılması.
- `firlatilma.webp` (`16:9`, hazır; 5. perdede kullanılacak): Altın ve zümrüt yeşili geometrik tünel boyunca Yabani kolun karanlığına fırlatılma.
- **Sonra:** 9 Kadim Kapı'nın sönmüş ve yanmış hâlleri, 24 bölgesel han, Ilgaz, Ulu Hancı, Bekçi, özel düşmanlar ve 5 ana gemi tasarımı.