# ÇÖKÜŞ — Tasarım ve Plan

> **Act 1 dönüşümü sürüyor (2026-12-16):** görünüş, savaş hissi, ses ve açılış `docs/CLAUDE_ACT1_PLAN.md`
> brifine göre yenileniyor; brif bu belgeyle çelişirse brif geçerli. Biten: gök, ışık, görüntü zinciri; zemin
> halkaları yerine plazma alanlar ve ışık işaretleri (Bölüm 12); uçuş ağırlığı ve savaş hissi (Bölüm 4); sesler (Bölüm 12);
> oynanan açılış, telsiz ve aşamalı ekran (Bölüm 9 ve 11);
> iki gemi üreticisi ve oyunun kendi gemi ve düşman modelleri (Bölüm 3 ve 12).
>
> **Durum (2026-12-13):** Hedef **Arkadaş Sürümü**: arkadaşlarla oynanacak ilk sürüm, sıra
> Faz 0 → A → B → C → D (Bölüm 13). Konsey kararları onaylandı: tek kesintisiz yıldız sistemi,
> sistemin içinde Öz yanmaz, Halka gemide sabit mekanik parça, eşya derinliği ve Han Merkezi (Bölüm 3).
> Faz 0 bu belgedir. Kodun bu kararlardan ayrıldığı yerler Faz A'da düzelir.
>
> Bu belge tek doğru kaynaktır: bugünkü oyunu, ilkeleri, hikâye yolunu ve yapım sırasını anlatır.
> Koddaki `§` atıfları bu belgenin bölümleridir. Temizlik öncesi hâl: `temizlik-oncesi` git etiketi.

**Çalıştırma**
- `npm --prefix server run dev` (oyun sunucusu, ws :3003) ve `npm run dev` → `http://localhost:3000/cokus.html`.
- Açık oyunu bozmadan ayrı bir sunucuyla denemek için: `?oyunport=4003`. GOD penceresi: F2.
- Kod: simülasyon `shared/oyun/` (sunucu otoriteli, 20 Hz), sunucu `server/src/OyunServer.ts`, istemci `src/oyun/`.
  Kayıtlar `data/oyun/<ad>.json` (git dışı).
- Öz denetim: `cd server && npx tsx ../shared/oyun/kontrol.ts`.

---

## 1. İlkeler

Kullanıcının sözleriyle konuşularak konuldu (2026-12-09). Her tasarım kararı bunlara bakar.

1. **Zorluk doğal ve mekaniklerin sınırlarından gelir:** yakıt deposu, tehlike, mesafe, ölünce çekme
   ücreti. "Seviye 10 gerekir" gibi yapay kapı yok.
2. **"Oyunu kolaylaştırıp kolay hikâyede ilerlesinler" mantığı yok.** Bir yer çok zor geliyorsa
   önce daha iyi bir ödül ya da daha açık bir işaret aranır, zorluk düşürülmez.
3. **Path of Exile gibi, Witcher 3 gibi değil:** hayatta kalma, yavaş ama keyifli büyüme, bol
   içerik, bol oynanış. Hikâye yan planda durur. Hikayedeki kilit
   anlar önemlidir. (merkezdeki kopuş, öbür uca fırlatılma) çarpıcı ve akılda kalıcı olur.
4. **Yavaş ve anlaşılır tempo:** düşman 1'den başlar, düz bir çizgiyle artar. Zorluk düşük başlar,
   yavaşça artar. Kalabalığı biçme hissi geç gelen bir ödüldür, baştan verilmez.
5. **DarkOrbit savaşı ve arayüzü:** tıkla-uç, seç-saldır, yüzen pencereler. Yakınlaştırma 60-500 (başlangıç 500), kamera geri çekilmiş (37°). Mesafeler tek birim sisteminde: `m / km / ls`. Boss Barı ve şablon 3-enkaz döngüsü yok; bölgesel ekoloji ve PoE tarzı savaş karşılaşmaları var.
6. **Sade dil:** jargon ve metinli perk kartı yok. Nadirlik adı yok (renk ve çentik yeter). Parça
   adları gerçek alet adları. Pencerelerin dört köşesi yuvarlak.
7. **Önce kitap, sonra film:** görselleri, arka planları ve animasyonları kullanıcı yapacak. Görsel konabilecek her yere bir yer tutucu bırakılabilir. (Bölüm 12).
   Karakterler kodla ya da vektörle çizilmez.
8. **Hedef:** DarkOrbit + Elite Dangerous + Path of Exile + Breath of the Wild karması.

## 2. Oyun: tek cümle ve döngü

**Sarmal Yol'un dış ucundaki Sultanhanı'ndan yola çık. Yakıtını hesaplayarak sistem sistem
sıçra, radarda düşman ara, bulduğunu bir hana yanaşana kadar koru. Güçlendikçe yoldan uzaklaş,
merkeze in.**

```
HAN (güvende) ─ sıçra / sistemin içinde git ─→ YER: av · yaratık istasyonu · boss ─→ … ─→ bir HANA yanaş: bulduğun senin
                                                  └─ ölürsen: son yanaştığın handa doğarsın
```

- **Ölürsen hiçbir şey kaybolmaz** (`evren.ts` `handaDog`): parça, Halka, maden ve Kredi sende kalır. 5 sn sonra çekici seni
  son yanaştığın istasyona getirir ve ücretini alır: `(10 + 2 × dönüş yakıtı) Öz × istasyonun yakıt fiyatı × ölünen yerin
  seviye çarpanı` Kredi (YL-28-6'dan Sultanhanı'na 30, 3.200 ışık yılından 159). Kredi yetmezse kalanı Öz'den; ikisi de
  yoksa bedava. Başlangıçta ve arkadaşın kaldırınca ücret yok; Kendini imha ve ölüyken çıkmak da öder. Ölüm satırı ve
  imha düğmesi ücreti yazar.
- Galaksi tek ve ortak; aynı yerdeki herkes aynı dünyadadır (Bölüm 5, 6).

**Değişmeyen çekirdek: uçuş ve DarkOrbit savaşı**
- Tıkla, uç. Basılı tutup sürükleyerek de uçarsın.
- Düşmana tıkla, seç. Seçmek saldırmak değildir.
- **Boşluk** seçili lazerle saldırır; bir kez basınca hedef ölene kadar sürer. **Tekrar Boşluk**
  (ya da Ctrl+tık) ateşi keser, hedef seçili kalır.
- Hedef ölünce saldırı durur; başka düşmana kendiliğinden kilitlenmez. Sıradakini sen seçersin
  (yoksa pasif bir grubu istemeden kızdırırsın).
- **Q, W, E, R** diğer silahları ateşler. Her basış bir atış; basılı tutarsan hazır oldukça tekrarlar.
- Kendiliğinden ateşleyen silah yok (tetikleyiciler hariç, Bölüm 3).
- Teker yakınlaştırır (60-500, başlangıç 500). DarkOrbit görselleri ve efektleri kalır (yalnız yerelde; yoksa yedek çizim).

**Ana zevkler**
1. **Avlanmak (DarkOrbit):** radarda düşman ararsın; kime, ne zaman saldıracağını sen seçersin.
2. **Yapı kurmak (Path of Exile):** "Bu desteği şu silaha bağlarsam ne olur? Bu parça hangi yuvaya?"
3. **Yol bulmak (Elite):** yakıtla, tehlikeyle, mesafeyle hesap yapmak; yoldan çıkıp zengin yerlere gitmek.
4. **Güç birikimi:** dün zorlandığın yeri bugün rahat geçersin, bir sonraki sınıra yürürsün.
5. **Risk:** hana yanaşana kadar ganimet senin değil. Her "bir yer daha" bir kumar.
6. **Beceri:** boss saldırıları önce yerde kırmızı alan olarak görünür. Çıkmazsan yersin.

## 3. Gemi: ızgara, yuvalar, silahlar ve destekler

Path of Exile'ın yetenek taşı + destek taşı mantığı, uzay gemisine ve Tetris ızgarasına taşındı.
Ayrı soketler yok: **ızgaranın kendisi soket tahtası.**

**Beş kural**
1. **Silah bir beceridir.** Eylem çubuğunda bir tuşa bağlıdır; sen basınca ateşler.
2. **Cihaz** da tuşla çalışır, sonra bir süre bekler (EMP, Anlık Kalkan…; sonra gelir).
3. **Destek** tek karelik bir taştır ve **kenarıyla dokunduğu parçaları değiştirir.** Dokunmak
   bağlantı demektir: iki parçanın ortak kenarında ışık yanar, ama sadece destek o parçaya gerçekten
   bir şey yapıyorsa. İki silaha dokunan destek ikisini de değiştirir.
4. **Gövde parçası** (Kalkan, Motor, Zırh) sayı ekler. Geminin kendi hızı ve kalkanı yok:
   **Motor yoksa gemi gidemez, Kalkan yoksa kalkan 0.** Zırh can ve can yenilemesi verir.
5. **Yuvalar.** Geminin bazı kareleri Kalkan ya da Motor yuvasıdır (zemin rengi ve silik simge).
   Parçanın **kendi yuvasındaki her karesi** onu %20 güçlendirir (▲), **başka yuvadaki her karesi**
   %20 zayıflatır (▼); Ayaz gemilerinde ikisi de %30. Silahların ve Zırh'ın yuvası yok; desteklerin yuvası yok, yuvadan etkilenmez.

Asıl soru Path of Exile'ın "6 bağlantı" kovalamacasının karşılığı: **ana silahının etrafına kaç
destek sığdırabiliyorsun, hem de Kalkan ve Motor yuvalarını boş bırakmadan?**

**Gemiler ve kilitli kareler**
- Her geminin bir şekli, yuvaları ve **kilitli kareleri** var (kesik çizgi). **Gövde Plakası**
  (nadir düşer) kilitli bir kareyi o gemi için kalıcı açar; plaka harcanır.
- Hangi karelerin açılabileceği gemiye göre sabit. Her gemi en çok kendi en büyük hâline büyür.
- Şekiller `parca.ts` `GEMILER`'de. İki özel kare: **P** (Atmaca: 8 komşusunu birbirine bağlar,
  üstüne parça konmaz) ve **H** (Turna: Hangar; Dron +%30, Kalkan/Motor −%20).

**5 Gemi** (her birinin bir pasifi ve **V** tuşunda bir yeteneği var)

| Gemi | Rol | Pasif | V | Halka yuvası | Nasıl |
|---|---|---|---|---|---|
| Saka | dengeli avcı | farklı her silah türü: +%6 doldurma, +%4 hız | 3 sn +%20 hız, kalkan beklemesi sıfırlanır (18 sn) | 1 | başlangıç |
| Gölge | gizli keşif, vur-kaç | Hızlı Uçuşta az iz, kütleçekimden az yavaşlar, 2 kat tarama | 280 br ileri atılır, kilitleri kırar (14 sn) | 1 | şema + 3.500 Kredi |
| Atmaca | topçu | P karesi | Aç/Kapa: +%45 atış hızı, +%25 kritik | 1 | şema + 5.500 Kredi |
| Burç | ağır kale, co-op tank | +%25 can, geniş Kalkan yuvası ağı | Aç/Kapa: sabitlenir, 220 br'lik kubbe ekibin hasarının %60'ını emer, +%40 menzil | 1 | şema + 7.500 Kredi |
| Turna | dron anagemisi, lojistik | 8 H karesi, hep açık dronlar | dron duruşu: Saldırı · Onarım · Toplama | 2 (anlık geçiş) | şema + 10.000 Kredi |

**İki rakip üretici** (`shared/oyun/uretici.ts`): görünüşleri ve ızgara felsefeleri ayrı. Gemi yalnız üreticisinin hanında
inşa edilir; sahip olunan gemiye her handa geçilir.

| Üretici | Görünüş | Izgara | Gemiler | Hanlar (yol sırası) |
|---|---|---|---|---|
| **Demirkor** | siyah zırh, aralıklardan sızan kehribar kor, sekizgen halka | affeder: yuva adımı %20 | Saka, Burç, Turna | 1–2, 9–14 |
| **Ayaz** | beyaz, tek parça, keskin gövde, yarım halka | kusursuz dizilim ister: yuva adımı %30 | Gölge, Atmaca | 3–8, 15–18 |

- Şemalar Kadim Kasa, Dev Kruvazör, Ödül Avı kaptanı ve han tersanelerinden düşer. Gemi Tersane'de
  (Han Merkezi) inşa edilir ve değiştirilir; yalnız açık handa.

**Halka: gemide fiziksel, sabit, mekanik parça**
- Izgaranın dışında kendi yuvasına takılır. **Öz'ü taşır**; Öz kapasitesi ve tek sıçrama menzili Halka'dan gelir.
- Görünüş: gövdeyle bir, dönmeyen sabit bir halka; büyüyüp küçülmez. Işık panelinin rengi takılı Halka'nın türünden gelir.
  Yalnız Öz akarken (dolum, Ocak) ve sıçramada ince kanalları ısınıp parlar.
- 4 tür (`halka.ts`): Kervan (100 Öz, 1.000 ışık yılı) · Derin Keşif (170, 1.350; ağır) · Sessiz Kaçakçı
  (75, 850; kütleçekimden az yavaşlar, zor fark edilir) · Aşırı Yük (110, 1.150; en hızlı Hızlı Uçuş, tam gazda ısınır).
- Tersane'de alınır ve takas edilir. Co-op: yedek Halka ekip arkadaşına aktarılabilir.

**Saka** (Gemi 1, burun yukarıda): 34 açık, 8 kilitli kare; en büyük hâli 42.

```
. x · · · · x .      K Kalkan yuvası · M Motor yuvası
. · · · · · · .      · düz kare · . gemi dışı
x · · · · · · x      küçük harf: kilitli (k: kilitli Kalkan yuvası · x: kilitli düz kare)
K K · · · · K K
k K · · · · K k
. x M M M M x .
```

**Başlangıç gemisi:** Gri Lazer (Boşluk), Gri Roket (Q), 2 Gri Kalkan, 2 Gri Motor, 2 Gri Zırh.

**Eylem çubuğu ve tuşlar**
- **Lazerler** çubuğun başında yan yana. Seçili olan Boşluk'un lazeridir; başka bir lazere
  tıklarsan Boşluk'un lazeri o olur ve seçili hedefe hemen saldırır.
- **Kontrol** girişte bir kez seçilir, Ayarlar'dan değişir (`kontroller.ts`, tek tuş tablosu):
  **Klavye:** W A S D ile uç (ekranın yukarısı), sol tık düşman seçer, boşluğa tık bir şey yapmaz; bırakınca gemi kayıp durur.
  **Fare:** tıkladığın yere uç, basılı tutunca imleci izle. Klavyede Ctrl'ün işi yok (Ctrl+W sekmeyi kapatır).
- Diğer silahlar dört tuşta: fare **Q W E R**, klavye **Q E R T** (W uçuş olduğu için o silah T'ye geçer). İlk boş tuşa
  oturur; kutular sürüklenerek yer değiştirir.
- Q-R ateşlemezse nedeni yazar: hedef yok, menzil dışı, handasın ya da sıçramaya hazırlanıyorsun.
- Hedef isteyen silah, hedef seçili değilse **sana saldıran** en yakın düşmanı vurur; pasif düşmana kendiliğinden ateş edilmez.
- Lazer dışında 4'ten fazla silah takılırsa fazlası tuşsuz kalır, sadece tetikleyiciyle ateşler.
- Cihazlar sonra **1-4** tuşlarına gelir. R, Gemi penceresinde sürüklenen parçayı döndürür.

**Silahlar** (sayılar Bölüm 10)

| Silah | Şekil | Tuşa basınca | Bekleme | Ne zaman |
|---|---|---|---|---|
| Lazer | L (4 kare) | seçili hedefe ışın (hep tek hedef) | 1 sn | ilk |
| Roket | Çubuk (3) | seçili hedefe roket, vurunca patlar | 5 sn | ilk |
| Mayın | T (4) | arkana mayın bırakır | 6 sn | ilk |
| Yıldırım | S (4) | hedefe şimşek, düşmandan düşmana sıçrar | 4 sn | sonra |
| Şok Dalgası | Artı (5) | etrafında halka, düşmanları iter | 7 sn | sonra |
| Dron | Kare (4) | 10 sn boyunca etrafında dönen dronlar ateş eder | 20 sn | sonra |

**Kritik vuruş:** her silahın %5 şansı, 2 kat hasar; sayısı sarı ve büyük çıkar.

**Cihazlar** (sonra): EMP (yakındakiler seni bırakır) · Anlık Kalkan (3 sn hasar yok) ·
Akıllı Bomba (çevredeki her düşman canının %20'si) · Hız Patlaması (4 sn çok hızlı).

**Destekler: dört tür.** Türü şeklinden belli olur; ekranda tür adı yazmaz.

1. **Silah destekleri** (yuvarlak): dokunduğu her silahı değiştirir.

| Destek | Bağlandığı silaha ne yapar | Gri → Turuncu |
|---|---|---|
| Çoğaltıcı | Lazer: aynı hedefe ek ışın. Roket, Yıldırım: fazlası yandaki **başka** düşmanlara. Mayın: daha çok mayın | +1 → +4 |
| Sektirici | vuruş başka düşmanlara seker | 1 → 4 sekme |
| Patlatıcı | vuruş patlar, çevreye yarım hasar | 50 → 200 br alan |
| Hızlandırıcı | bekleme kısalır | +%15 → +%60 |
| Güçlendirici | daha çok hasar | +%20 → +%80 |
| Genişletici | alan büyür | +%20 → +%80 |
| Delici | ışın düşmanı delip arkasındakine geçer | 1 → 4 düşman |
| Can Emici | hasarın bir kısmı can olur | %1 → %4 |
| Yavaşlatıcı | vurulan düşman yavaşlar | %15 → %60 |
| Nişangâh | kritik şansı artar | +%5 → +%20 |

2. **Tetikleyiciler** (yuvarlak, çift çember): bağlı silahı senin yerine ateşler. Silahın beklemesi
   yine işler. Tetikle çıkan atış daha zayıf: Gri %50 → Turuncu %100 hasar.

| Tetikleyici | Bağlı silahı ne zaman ateşler | Ne zaman düşer |
|---|---|---|
| Hasar Tetikleyici | Can + Kalkan'ının %10'u kadar hasar aldıkça, sana vurana | seviye 3'ten |
| Kritik Tetikleyici | herhangi bir silahın kritik vurunca, o düşmana | seviye 3'ten |
| Otomatik Ateşleyici | hazır oldukça kendiliğinden | **çok nadir:** seviye 4'ten, sadece Elit (~%0,25) ve boss (~%1,5) |

3. **Silaha özel destekler** (sonra): sadece kendi silahına bağlanır; DarkOrbit'in cephane
   çeşitleri buraya gelir (Kalkan Emici, Seri Atış, Roket Yağmuru, Yüzde Hasar, Dron formasyonları).
4. **Evrensel destekler** (altıgen): dokunduğu **her** parçayı etkiler; nadir düşer.
   Yükseltici (bir renk yukarı sayılır) · Ayarlayıcı (değer +%10 → +%40) · Bağlayıcı (iki yanındakiler
   birbirine dokunuyor sayılır). Evrensel destekler birbirine etki etmez.

- Koddaki kimlikler (`coklu`, `zincir`…) değişmez, sadece ekrandaki adlar. Kayıtlar bozulmaz.
- **Çok destek, sade oyun:** hedef zamanla ~100 destek. Destekler tehlike arttıkça açılır
  (seviye 1: Çoğaltıcı, Sektirici, Patlatıcı, Hızlandırıcı; seviye 2'den Güçlendirici, Genişletici;
  seviye 3'ten Nişangâh ve tetikleyiciler). Her desteğin etkisi ekranda görünür. Her destek veri
  tablosunda tek satırdır; yeni desteklerin çoğu kod değil, satır ekler.

**Gövde parçaları** (Gri; kendi yuvasındaki her kare +%20)

| Parça | Şekil | Ne ekler | Gri değeri |
|---|---|---|---|
| Kalkan | Çubuk (2) | Kalkan | +500 |
| Motor | Çubuk (2) | Hız | +60 |
| Zırh | Tek kare | Can ve can yenileme | +180 can, +15 can/sn |
| Gövde Plakası | ızgaraya takılmaz | kilitli bir kareyi açar | — |

**Nadirlik:** Gri ×1 · Yeşil ×1,5 · Mavi ×2 · Mor ×3 · Turuncu ×4. Ekranda adı yazmaz: rengi ve
köşedeki çentik sayısı (Gri 0 … Turuncu 4) yeter. Şekil renkle değişmez.

**Ne sıklıkla düşer:** sınıf payları silah ~%10, destek ~%55, gövde ~%35. Kutu çok seyrek düşer,
eli boş dönmek olağan: Elit ~%10, yaratık istasyonu ~%6, boss ~%25, Gezgin ve Avcı ~%0,3.
Gövde Plakası: Elit ~%1,5, yaratık istasyonu ~%2, boss ~%4.

**Eşya derinliği** (yazı duvarı yok: hepsi sayı, renk ya da simgeyle görünür)

| Katman | Ne | Ekranda |
|---|---|---|
| **Zar** | parçanın ana değeri düşerken %85-115 arası zarlanır | ipucunda tek sayı |
| **Gömülü Taş** | silah içinde 0-2 destekle düşer; o destekler dokunmadan bağlı sayılır. Aşırı Yük ile 3 olabilir | silahın üstünde taş noktaları |
| **Kalibrasyon** | 0-20; her puan ana değeri biraz artırır (~%1). Laboratuvar'da Kükürt'le artar | köşede küçük sayı |
| **Eşsiz** | 8 tane, yalnız boss düşürür. Her biri ızgaranın ya da uzayın bir kuralını büker (ör. bağlantı çapraz da sayılır) | kendine özgü çerçeve |
| **Aşırı Yüklü** | Laboratuvar'da 10 Oniks'le: geri alınmaz kuantum kumarı, 4 eşit şanslı sonuç; aralarında 3. Gömülü Taş ve şeklin bir kare küçülmesi var. Aşırı Yüklü parça bir daha Laboratuvar'a giremez | aşırı yük simgesi |

**Nerede ne yapılır**
- Her yerde (savaşta da; oyun durmaz): parça tak, çıkar, taşı, döndür; Gövde Plakası ile kare aç.
- **Yalnız açık istasyonda: İstasyon Merkezi.** Tek pencere, dört sekme; her sekmenin başında subayın portresi bulunur.

| Sekme | Kim | Ne |
|---|---|---|
| İkmal | İkmal Subayı | parça al (istasyonda 3 parça), parça sat |
| Laboratuvar | Baş Mühendis | yedi madenle yedi iş (aşağıda), **Gövde Plakası** (altı madenden 15'er), **Ayrıştır** (Öz verir) |
| Birleştir | Baş Mühendis | aynı ad ve renkten 3 parça + Kredi → bir renk üstü |
| Sinyal Kaydı | Sinyal Subayı | dört sıçrama içindeki üç gerçek fırsat: en yakın sinyal, zengin bir damar, bir bölge muhafızı; Kredi, Öz, parça ve 10 Oniks; ekipçe ilerler, her istasyonda teslim edilir |
| Tersane | Tersane Şefi | gemiler: şemadan inşa, gemi değiştir, Halka al ve takas et |

- **Ekip İncele:** handa bir ekip arkadaşının gemisini, ızgarasını ve parçalarını salt okunur açar.

## 4. Bir yerde ne olur: av

- Her yer (Bölüm 5) kendi dünyasıdır. **Düşmanlar orada yaşar:** gruplar haritaya dağılır, kendi
  yerlerinin çevresinde yavaşça dolaşır. Gemilerin etrafında doğmazlar.
- **Radar:** düşmanlar sadece radar menzilinde (1.400 br) görünür, ekranda ve mini haritada.
  Ekibin radarı ortaktır. Yaratık istasyonları ve boss hep görünür. Düşman bulmak için uçarsın.
- **Huylar:** pasif (sadece vurulunca saldırır; adı beyaz, mini haritada sarı) ve saldırgan
  (350 br'ye yaklaşınca; adı kırmızı).
- **Çevredekiler:** bir düşmana vurursan 500 br içindeki herkes sana saldırır. Önce grubun büyüklüğüne bak.
- **Vazgeçmek:** düşmanlar senden yavaştır (~2/3). Uzaklaşırsan bir süre kovalar, sonra yerine
  döner ve canı dolar. Boss hariç her kavgadan kaçılabilir.
- **Yeniden doğma:** bir grup tamamen ölünce 25-40 sn sonra, hiçbir geminin radarında olmayan bir yerde yeni grup.
- Düşmanlar dolanır, menzilden ateş eder. **Ateşleri kaçılabilir:** mermi kimseyi izlemez; duran ve düz giden vurulur,
  yön değiştiren kaçar, kaya mermiyi keser. Karşılığında vurunca ×1,5 acıtır. Gezgin bulunduğun yere, Avcı ve Elit
  gideceğin yere nişan alır; Bekçi üçlü, boss beşli yelpaze açar. Yalnız Yansıtıcı'nın geri yolladığı ışın ve harabe
  taretleri izler.
- **Konum ödüllüdür:** Elit, Topçu, Yuva, Bekçi ve boss burnunu yavaş çevirir; arkadan vuruş ×1,35 (sayı kehribar çıkar).
- **Roket ve Şok alanı bozar:** Topçu, Mayıncı, Bekçi ya da Kapan alan hazırlarken biri isabet ederse alan söner.
  Boss'unki bozulmaz.
- **Saka'nın V'si savuşturur:** basıştan sonraki 0,35 sn'de gelen ilk gerçek vuruşu yutar, kalkanın %15'ini doldurur,
  beklemesi yarıya iner. Tutmazsa yalnız hız atağıdır.
- **Gemi ağırlıklıdır:** hıza ~0,3 sn'de çıkar, varışta yumuşak durur. Çeviklik gemiye göre değişir (Gölge en çevik, Burç en ağır).

| Düşman | Huy | Ne zaman | Not |
|---|---|---|---|
| Gezgin | pasif | ilk | küçük; 1-3'lü gruplar |
| Avcı | saldırgan | seviye 2'den | küçük ama sert; gruplara karışır |
| Elit | pasif; yanında 2 Gezgin | seviye 2'den (yerde 1; seviye 4'ten 2) | büyük, çok canlı, parça düşürür |
| Boss | saldırgan | çubuk dolunca | kırmızı alanlar, yanına grup çağırır |

Uzman düşmanlar (Topçu, Kalkanlı, Yuva…) yerin ortamından ve **yıldızın sınıfından** gelir (Bölüm 5, Yıldız kimliği).

**Kalabalık eğrisi** (aynı anda haritada, tek oyuncu; seviye tehlikeden gelir, Bölüm 5)

| Seviye | Grup sayısı | Grup büyüklüğü | Toplam (yaklaşık) |
|---|---|---|---|
| 1 | 6 | 1-2 | 9 |
| 5 | 8 | 2-4 | 24 |
| 10 | 11 | 3-6 | 50 |
| 15 | 13 | 4-8 | 80 |
| 20 | 16 | 5-10 | 120 |
| 25 | 18 | 7-14 | 190 |

- **Yaratık istasyonları** (kodda `enkaz`): yaklaşınca savunucular uyanır. Seviye 1'de 2 savunucu,
  her seviyede +1 (en çok 8); seviye 3'ten bir de Elit. Hepsini kesince istasyon temizlenir: Kredi, bazen kutu.
- **Boss çubuğu** ("Boss geliyor %60") **zamanla dolmaz.** Her temizlenen yaratık istasyonu
  %100 ÷ istasyon sayısı doldurur; kesilen düşmanlar az: Gezgin %1, Avcı %2, Elit %5.
- **Boss:** çubuk dolunca 10 sn uyarı, sonra gelir. Saldırıları önce yerde kırmızı alan (1,5 sn),
  sonra vurur. Yanına küçük bir grup çağırır.
- **Boss ganimeti:** ne düşerse o. Kredi ve (bazen) bir parça yere saçılır; 8 sn toplarsın, sonra
  yer temizlenmiş sayılır. Bazen eli boş dönersin.
- Bir yer 4-6 dakika sürer. Boşalan yer kapanır; yeniden gelince yaratıklar yeniden zarlanır.

## 5. Galaksi

**Temel**
- **Tek, ortak bir galaksi:** herkes aynı haritada. Biçimi Samanyolu: ortada çubuk, iki ana kol,
  aralarda kesik kesik küçük kollar. Düz bir tabak değil: yıldızlar öbek öbek, disk kalınca, dış kenarı bükük.
- **Sistemler saklanmaz, hesaplanır.** Her sistemin adresi var (ör. `DK-37-12`: sektör, hücre, sıra);
  yıldızı ve gezegenleri bu adresten çıkar, her bilgisayarda aynıdır.
- **Elle yapılan sistemler** bir listede durur: şimdilik 24 han, ileride hikâye sistemleri.
- **Boşalan yer kapanır:** sunucu yalnız içinde oyuncu olan yerleri çalıştırır; son oyuncu
  çıkınca ~1 dk sonra sıfırlanır. Kalıcı olan: oyuncu kayıtları (ileride galaksi düzeyindeki küçük bilgiler).

**Yerleşim**
- **Sarmal Yol:** bir ana kol boyunca, dış uçtan çubuğun ucuna sarmal çizen
  tek yol. 24 han bu yolun üstünde, aşağı yukarı bir depoluk arayla. En içteki 6 han (Tuzhisar
  Han'dan içeri) Çöküş'e düşmüş: yanaşılmaz. Açık son han Hatun Han.
- **Yabani kol:** öbür ana kol. Daha güçlü yaratıklar, daha zengin ganimet; çalışan han yok.
- **Küçük kollar:** kesik kesik, hansız. **Kollar arası:** boş değil, seyrek; sıçramalar uzar.
- **Tehlike (1-5) = merkeze yakınlık + yoldan uzaklık.** Yolun dış ucu en kolay. Han dışında
  düşman seviyesi tehlikeden gelir: tehlike 1 → seviye 1 … tehlike 5 → seviye 21.
- **Ganimet yoldan uzaklaştıkça zenginleşir:** zenginlik = yoldan uzaklık / 6.000 ışık yılı (en çok 1,
  hanlarda 0). Kredi × (1 + zenginlik); parçalar 5 × zenginlik seviye yukarıdan zarlanır (en uzakta
  ~bir renk iyi). Haritada ve Görev'de "ganimet ●●●".

**Yıldız kimliği** (`shared/oyun/yildiz.ts`, tek tablo)
- Her sınıfın kendi madeni, uzman düşmanı, ganimet eğilimi ve karşılaşma havuzu var. Eğilim **ne** düştüğünü kaydırır,
  ne sıklıkla düştüğünü değil.

| Yıldız | Maden | Uzman düşman | Ganimet eğilimi |
|---|---|---|---|
| Sarı Cüce | Kükürt | Kalkanlı, Avcı | dengeli |
| Turuncu Cüce | Bakır | Yuva, Taşıyıcı | destek ×1,4 |
| Kızıl Dev | Yakut | Topçu, Mayıncı | silah ×2 |
| Beyaz Cüce | Elmas | Kalkanlı, Yansıtıcı | Kalkan ve Zırh ×2,5 |
| Mavi Dev | Kobalt | Bağlayıcı, Avcı | Motor ×2,5, silah ×1,5 |
| Nötron | İridyum | Kapan, Bağlayıcı | Tetikleyiciler ×4 |
| Kara Delik | Oniks | Kapan, Elit | evrensel destek ×4 |

- **Damar:** her asteroit kuşağında yedi kristal durur; yıldızın madenini verir. **Parlayan kristali vur:** kırılan kristal en
  yakın iki komşusunu 6 sn parlatır, parlayanı kırmak zinciri uzatır. Kristal 1 maden, zincirin 3., 5. ve 7.'sinde +1, +2, +3;
  ikinci halkadan sonra her kristal 1 Öz. Her kırık yıldızın huyuyla tepki verir ve düşman çağırır. Sistemlerin %64'ünde ◆, %29'unda
  ◆◆ (×1,5), %6'sında ◆◆◆ (×2,5). Kırılan kristal yarım saat geri gelmez. Denge `tools/denge.mts` ile ölçülür.
- **Maden ne işe yarar:** Kükürt kalibrasyon +2 · Bakır türü değiştirir · Yakut rengi bir üste çıkarır · Elmas verimi yeniler ·
  Kobalt dahilileri yeniler · İridyum şeklin bir karesini taşır · Oniks aşırı yükler. Yerdeki madeni balondaki herkes alır. Yetmeyen maden Laboratuvar'dan **Haritada bul** ile aranır.
- **Ekli düşman:** grubun lideri bazen bir (mavi) ya da iki (mor) ek taşır; daha dayanıklıdır, ek dövüşünü değiştirir. Sıklığı seviyeyle
  düz artar (1. seviyede %11, sonra en çok %42). Ekler çoğunlukla yıldızın havuzundan gelir; bölge muhafızı 4. seviyeden bir, 11.'den
  iki ek taşır. Mavi 1, mor 4, muhafız 8 maden bırakır. On ek: Çatallı, Korlu, Donduran, Atılgan, Çeken, Kabuklu, Onaran, Önder,
  Patlayan, Bölünen (`shared/oyun/ekler.ts`); her birinin gövde çevresinde kendi ışığı var, hedef kartı tek cümleyle söyler.
- **Sinyal:** her an yıldızların %1,5'i özel bir yarım saat yaşar; haritada altın halka, adı ve kalan dakikası. **Parlak Damar** (bir
  kademe zengin, iki kat maden; tam zincirde +10 Öz) · **Göç** (yıldızın çevresinde iki kat sürü, her lider ekli; 20 kesimde +12 Öz,
  8 maden) · **Yarık Kabarması** (Çöküş Yarığı ×2 ile açılır, 60 sn) · **Yardım Çağrısı** (kuşatılmış kervan; başka bir yıldızın
  madeninden 15). Saklanmaz: sunucu saati ile sistemin tohumundan hesaplanır (`shared/oyun/sinyal.ts`).
- **Ara görevler:** 1. perdede yol üstünde beş görev (Dilsiz Fener, Kor Damarı, Gölgede Kalan, Kızıl Kanca, Soğuk Kapsül). Kabul ekranı
  yok: adımı gelince telsizden söylenir, haritada ◈ olur, yapılınca biter. Ekip birlikte bitirir; sonra gelen arkadaşın işi yeniden
  kurulur (`shared/oyun/gorev.ts`).
- **Yıldız atlası:** yedi sınıfın her birinde ilk taramada (Tab) o sınıfın madeninden 10.
- **Varış kartı:** tünelde varılacak yıldızın adı, sınıfı, tehlikesi ve orada işine yarayan en çok üç satır.
- **Sistemde üç karşılaşma** olur: sınıfın beşinden üçü; %8'inde (kara delikte %40) bir de Kara Borsa.
- **Bir kerelik:** biten karşılaşma ve yenilen bölge muhafızı yarım saat geri gelmez. Her sistemin yarım saati başka anda
  döner. Sıradan gruplar eskisi gibi yeniden doğar.

**Tek kesintisiz yıldız sistemi** (`supercruise.ts`, `evren.ts`)
- Her sistem tek, kesintisiz bir dünyadır (yarıçap 260.000 br): yıldız, gezegenler, aylar, kuşaklar, han ve
  hikâye yerleri gerçek yerlerinde. Ayrı sistem haritası ve sistem içi ışınlanma yok; herkes aynı koordinatta uçar.
- **Hızlı Uçuş (Shift, `ucus.ts`):** basılı tut, hızlan; bırak, yavaşla. Hız her 0,75 sn'de ikiye katlanır (açıkta 1c ~2 sn,
  en çok 12c), bırakınca ~2 sn'de normale iner. Hızlanırken ateş edilmez ama hedef seçili kalır, bırakınca ateş sürer.
  **Sistemin içinde Öz yanmaz (0 Öz/sn).**
- **Hız tavanı:** gök cismi hızı kilitlemez, tavanını indirir; uzaklaştıkça tavan açılır. Seçili yer de frendir: basılı tutsan
  da önünde yavaşlarsın. Peşinde düşman varken (1.000 br) Shift ve seyir işlemez; 520 br/sn'yi aşmış gemi geri çekilmez.
- **Seyir (C):** kendiliğinden hızlanır, seçili yere döner, yıldızın ve gezegenlerin kıyısından dolaşır, 1c'nin altına düşünce biter
  (varışta da), gemi süzülüp önünde durur. Shift ya da yön vermek de bitirir. Haritadaki **Uç** da seyirdir.
- **Hız barı** kompakt eylem panelinin üst satırıdır: solda hız (1c altında km/sn), sağda hedef ya da rota. Seni tutan gök
  cismi barda küçük bir toptur, uzaklaştıkça sağa kayar. Hilal, şok dalgası ve ses 1c'de gelir.
- Hana hızlı uçuşla varan gemi istasyona kendiliğinden süzülür.
- **Sultanhanı** en dış gezegenin yıldıza bakan yanındadır; öteki hanlar ilk gezegenin yanında.
- Yerler yalnız yakınında pilot varken çalışır (boş uzay sunucuya yük değil).
- **Harita, sistem düzeyi (M):** sistemi gösterir, hedef seçtirir; ışınlanma yok.

**Sıçrama (Witchspace)**
- **Harita, galaksi düzeyi (H):** yıldıza ya da hana tıkla, **Rota çiz**. Bir sıçrama takılı Halkanın menzili kadar
  (Kervan 1.000 ışık yılı); uzak hedefe birkaç sıçramalık rota. **Yol üstünde ara** durakları istediğin yıldızlarla
  değiştirir, sıçrama sayısı artmaz. Galaksiden sıçrayınca hep varış yerine gelinir.
- **Sıçra ya da J:** sistemin her yerinden; 5 sn hazırlık (ateş edilmez, ekip mavi halkayı görür), tekrar J keser. Her J rotada sıradakine sıçrar.
- **Witchspace:** hazırlığın sonunda yıldızlar çizgiye döner, 5,8 sn tünel, varışta parlama. Yolculukta gemi vurulamaz.
  Hazırlık başlayınca harita kapanır. Sisteme en dıştan girilir: en dış gezegenin ve aylarının ötesinde, burun içeri.
- **Hanlar barışçıl:** düşman yok, ateş edilmez. Açık bir hana varmak yanaşmaktır: kayıt yazılır,
  Halka dolar, Han Merkezi açılır, burası doğuş yerin olur.
- **Bağlantı koparsa:** handaysan çıkarsın; dışarıdaysan gemin yerinde kalır, dönünce oradasın; yolculuktaysan varırsın.

**Öz (yakıt; sert sınır)**
- Öz Halka'da taşınır (Kervan Halkası 100). **Yalnız sıçramada harcanır** (her 100 ışık yılı 1,5 Öz, en az 2).
  Hızlı Uçuş, sistemin içi ve Laboratuvar Öz harcamaz.
- **Dört yerden dolar:**
  - **Han:** yanaşınca Kredi'yle dolar, birimi 1,5 Kredi × hanın seviyesi. Kredi yetmezse yettiği kadar.
  - **Yıldızdan yavaş çekim:** han olmayan sistemin yıldızı yanında saniyede 0,06 (son çare). Çekerken
    yaratıklar sezer: her 20 sn'de radarın kıyısında bir grup doğar ve gelir. Sayaç yerde birikir, sıfırlanmaz.
  - **Laboratuvar'da Ayrıştır:** parça gider, Öz verir.
  - **Kristal zinciri:** ikinci kristalden sonra her biri 1 Öz.
- Öz bitince kurtarma yok: sistemin içi bedava (av, Kredi), yıldızdan çekersin ya da ölüp handa doğarsın.
- Öz'ü yetmeyen hazırlanamaz. Rota Halka'nın yettiği yere kadar yeşil, ötesi turuncu.

**Arkadaşla birlikte**
- **İşaret:** haritada (yıldız ya da sistem içi yer) **Partiye göster**, üyelerin haritasında, radarında ve Parti penceresinde görünür; **Git** rotasını oraya çizer. Uzayda orta
  tık altı saniyelik "buraya bak" ışığıdır.
- **Kurtarma:** aynı yerde ayakta bir arkadaşın varsa düşünce 20 sn beklersin; biri 160 br yakında 3,5 sn durursa %35 canla
  kalkarsın, bulduğun yerinde kalır. **Vazgeç** hemen hana döndürür. Tek başına ölüm değişmedi (5 sn).
- **Takas:** ikisi de aynı açık istasyonda yanaşıkken; parça, Halka, maden, Kredi. Teklif değişince iki onay da düşer, 2 sn onay
  alınmaz. Ya hepsi işler ya hiçbiri; kayıtlar o an diske yazılır (`shared/oyun/takas.ts`).
- **Düello:** bir gök cisminin yanında, karşılıklı istekle, 900 br'lik alanda, en çok 2 dk. Can bitince durur; ikisi de önceki
  hâline döner, kimse bir şey kaybetmez, düşmanlar karışmaz.
- **Açık bölge:** yalnız kara delik sistemleri, yalnız istasyonda **Açık uçuş** seçenler arasında; aynı partidekiler birbirini vuramaz,
  varıştan sonra 20 sn koruma var. Açık uçan orada 1,5 kat maden toplar; düşürülen iki kat çekme ücreti
  öder, Kredi kısmı vurana geçer.
- Pilota hasar ×0,4 ve saniyede en çok can + kalkanın %8'i (`shared/oyun/duello.ts`).

**Parti** (`shared/oyun/parti.ts`, `arayuz/partiPen.ts`): en çok 5 kişi. Davet 30 sn geçerli; başlangıçtaki pilot davet edilemez.
Lider devreder, atar; lider koparsa liderlik çevrimiçi sıradakine geçer, kopan üye 5 dakika içinde dönerse partidedir.
Lider sıçramaya hazırlanırken aynı sistemdeki üyeler de birlikte hazırlanır (istemeyen J ile keser); aynı odadaki üyeler
liderin balonunu paylaşır, hikâye yerleri ve karşılaşmalar partiye ortak görünür (adım yalnız o adımdakinde ilerler).
Üyeler uzayda, radarda ve haritalarda yeşil görünür; liderin seçtiği düşmanın üstünde yeşil ok durur, pencerede lidere çift tık aynı düşmanı seçer.

**Ölçek:** galaksi yarıçapı 50.000 ışık yılı, 500 ışık yıllık hücreler, 64.407 sistem (~0,3 sn'de
hesaplanır). Sarmal Yol dıştan içe 183 sıçrama.

**Harita** (`src/oyun/harita/`, Elite'in haritası örnek): tam ekran; açıkken ana sahne çizilmez ama oyun sürer, can ve
kalkan haritada da görünür; düşünce, sıçrama hazırlığı başlayınca ve tünele girince kapanır. Uzaktan renkli ışıma ve toz şeritleri; yakında sıçrama
menzili çemberi, menzildeki bağlar, düzleme inen saplar ve adlar. Sağda seçili sistemin bilgisi (maden, karşılaşma,
düşman, muhafız, gök cisimleri), solda süzgeç (maden, sinyal, görev, arkadaş, keşif, yer imi), üstte arama.
**Keşif:** sisteme varınca ve hızlı uçuştan (1c üstünden) her çıkışta (en çok 10 sn'de bir) kendiliğinden atan Halka darbesi yakındaki gizli yerleri açar, yıldızı ortak keşfe ve atlasa yazar (`data/galaksi/kesif.json`).

## 6. Co-op

- Aynı yerdeki parti üyeleri aynı balondadır; lider sıçrayınca aynı sistemdekiler birlikte hazırlanır.
- **Kredi ortak:** yerdeki her çevrimiçi pilot düşen Kredi'nin tamamını alır.
- **Parça herkese ayrı düşer:** boss'tan parça düşerse her oyuncuya kendi parçası.
- **Arkadaş gelir:** `npm run arkadas` (ya da start-game.bat → 2) oyunu derler ve sayfayı da oyun sunucusundan verir.
  Davet adresi Ekip penceresinde: Tailscale, Radmin, Hamachi ya da ev ağı. GOD bu sunucuda kapalıdır.
- **Pilot sahibinindir:** tarayıcının gizli anahtarı ilk girişte pilota yazılır, başkası giremez. Aynı pilotu başka
  tarayıcıda açmak için Ayarlar'daki pilot kodu. Sunucunun kendi bilgisayarından her pilot açılır.
- Radar ortak. Her ek oyuncu (yer açılırken): düşman canı +%40, haritada +1 grup. Tek başına da tam oynanır.

## 7. Ağ ve performans

Seviye 1'de ~9 düşman var, ama derinde ve ileride sayı yüzlere çıkar; altyapı buna göre kurulu.

| Yer | Çözüm |
|---|---|
| Çizim (istemci) | aynı türden düşmanlar tek `InstancedMesh`; mermi ve patlamalar havuzdan; hasar sayıları tek dokudan |
| Simülasyon (sunucu) | uzaysal ızgara: yakınlık, çarpışma ve zincir hedefi komşu hücrelerden |
| Ağ | 20 Hz JSON durum + 10 Hz ikili küçük düşman karesi (16 bit konum); **sadece radardakiler** |

- Ölçüm (öz denetim): 500 düşmanda tick ort. ~1,7 ms (bütçe 50 ms); ağ ~46 KB/s küçük düşman + ~18 KB/s durum.
- Galakside: 8 ayrı yer, her birinde ~22 yaratık → tick başına 0,35 ms, oyuncu başına ~6,6 KB/s.
- Yedek plan: ağ yetmezse küçük düşman hareketi istemcide tohumdan hesaplanır, sunucu sadece ölümü onaylar.

## 8. Ekranlar ve sözlük

**Ekranlar:** han (Han Merkezi açık), sistem (uçuş ve av), yolculuk (sıçrama). Hepsi aynı pencerelerle kurulur (Bölüm 9).

**Sözlük:** ekrana çıkabilecek oyun kelimeleri bunlar; listede olmayan kelime ekrana çıkmaz.

Gemi · Silah · Cihaz · Destek · Tetikleyici · Bağlantı · Yuva · Kalkan · Motor · Zırh · Gövde Plakası ·
Can · Hasar · Kritik · Hız · Radar · Kredi · Yakıt · Ambar · Tüccar · Han · Sarmal Yol · İpek Yolu · Kadim Kapı · Sistem · Yer ·
Sıçrama · Rota · Tehlike · Ganimet · Takip et · Yaratık istasyonu · Gezgin · Avcı · Elit · Boss · Çöküş ·
Hikâye · Perde · **Ocak · Sök · Bile · Döv · Mühür · Kontrat** (2026-12-13'te eklendi)

- Parça adları (Lazer, Çoğaltıcı, Hızlandırıcı…) ne yaptıklarını söyler. Nadirlik adı çıkmaz.
- "Sürü" ekrana çıkmaz; kodda tür adı olarak kalır.
- **Jargon ekrana çıkmaz**, kodda kalır: `Supercruise`, `İmza` (Öz imzası), `Harmonik` (Saka'nın yetenek
  adları), `Witchspace`/`Hyperspace` (ekranda: Sıçrama), `FTL`, `Overchannel`. Faz A'da ekrandan temizlenir.

## 9. Arayüz: yüzen pencereler

Hedef: **her şey bir tık uzakta, ekranda ise sadece gerekenler.** DarkOrbit'teki gibi her panel
yüzen bir penceredir: taşınır, simgeye küçülür, sabitlenir.

**Pencere kuralları**
- Başlığından sürüklenir; ekran kenarlarına ve diğer pencerelere yapışır.
- Başlığın sağındaki **×** rıhtıma kapatır. Soldaki **yuvarlak simge**: tık sabitler (dolu camgöbeği), sürükle taşır.
- **Sabit** pencereyi Esc kapatmaz. Sabit gelenler: Durum, Eylem, Hedef, Mini harita, Görevler, Ganimet, Ekip.
- **Esc her basışta tek iş yapar:** üst katman (inceleme, takas) → tam ekran harita → en son açılan sabit olmayan pencere →
  seçili düşmanı bırak.
- Elle taşınmamış pencere ekran ya da ölçek değişince kendi kenarına yaslanır; taşınan yerinde kalır. Ayarlar'da "Yerleşimi sıfırla".
- Arayüz büyüklüğü %80-%150. Kısayollar: G Gemi, F İstasyon, H ve M Harita, P Ekip, O Ayarlar, F2 GOD.
- **Rıhtım:** üst kenarda ince şerit; açık pencerenin simgesi parlak. Yeni bir şey olunca simgede nokta yanar.
- **Kademeli açılış** (`arayuz/kademe.ts`, `acikMi`): yeni pilot boş ekranla başlar; sistemler 5 bölge adımlarıyla açılır (`ilk_temas`: Durum, Eylem, Hedef, Ganimet · `izgara`: Gemi · `hiz_bari`: hız barı · `harita`: Mini harita, Tab · `sicrama`: Öz, J · `yagma`: Görevler, Parti, İkmal, Sistem Haritası · `sonmus`: Laboratuvar, damarlar, takas · `muhur`: Galaksi Haritası, Birleştir · `iz`: Sinyal, düello · `yuk`: Tersane, açık uçuş). Kapalı olan görünmez; yeni açılanın simgesi parlar. Eski (`serbest`) pilotta her şey açıktır; Ayarlar (O) hep açıktır.
- **Uzaydaki yazılar:** gökte parıltı ve akan çizgi ışığı yok; ortak simge diliyle hedef, istasyon, hikâye yeri, 30.000 br içindeki karşılaşmalar ve en yakın iki gök cismi (savaşta yalnız hedef). Sağlam sürü adsızdır.
- **Tab haritası:** uçuşu ve savaşı kesmeden ekranın ortasında açılan saydam sistem katman haritası; tıkla hedef seç, tekerlekle oyuncuya odaklı yakınlaş, kavgada %50 solar.
- **PoE 2 Fısıltı Rehberi** (`arayuz/rehber.ts`, `shared/oyun/egitim.ts`): ekranda sürekli asılı durmaz; yalnız yeni mekanik öğretilirken kısa süreliğine görünür, bitince kaybolur ve adımlar arası zorunlu sessiz süre (`6-12 sn`) boyunca kapalı kalır. Siyah karartma perdesi yoktur; yalnız hedef UI öğesinde ince altın çerçeve yanar. Köşedeki ince **Eğitimi Atla** düğmesi tek satır onayla her an Sultanhanı'na geçirir.

| Pencere | İçinde | Başlangıçta |
|---|---|---|
| Durum | Can, Kalkan, Yakıt, Kredi | açık · sol alt |
| Eylem çubuğu | başlıksız kompakt panel: hız barı, lazerler, Q-R silahları, bekleme halkaları; soldaki simge taşır | açık · alt orta |
| Görevler | hikâye adımı, ara görevler, Sinyal Kayıtları; satır başına en çok bir düğme (Göster ya da Rota) | açık · sağ |
| Etkileşim çubuğu | yakındaki karşılaşmanın düğmeleri, 1 2 3 tuşlarıyla (Koru, Bas, arena, kara borsa) | yalnız yakındayken · eylemin üstü |
| Olay şeridi | sıçrama hazırlığı, ölüm ve Vazgeç, kurtarılma, düello, ganimet sayacı | yalnız olay sürerken · üst orta |
| Hedef | seçili düşmanın adı ve canı | hedef varken |
| Mini harita | iki sabit çerçeveli radar (yerel / tüm sistem), ortak simgeler; başlığında yer adı, tehlike, biyom, AÇIK BÖLGE | açık · sağ üst |
| Ganimet | düşenler ve Kredi; birkaç saniyede solar | bir şey düşünce |
| Parti | üyeler (can, kalkan, uzaklık, lider), satır menüsü, davetler, ortak işaretler, açık uçuş | biri gelince açılır |
| Gemi | ızgara, bağlantılar, Halka yuvası, ambar çekmecesi | kapalı |
| Harita | tam ekran: galaksi (H) ve sistem (M); rota, Sıçra (J) | kapalı |
| İstasyon Merkezi | İkmal · Laboratuvar · Birleştir · Sinyal · Tersane, Ekip İncele | handa F ile |
| Ayarlar | arayüz büyüklüğü, pilot değiştir, tuşlar | kapalı |
| GOD | geliştirici test paneli | sadece geliştirmede |

**Gemi penceresi**
- **Sol: ızgara.** Yuva kareleri renkli zeminde; kilitli kareler kesik çizgili. Her parça tek çerçeve
  (kareleri birleşik, simgesi ve adı içinde); yuva etkisi ▲/▼. Destek yuvarlak taş (evrensel altıgen,
  tetikleyici çift çember); bağlantı ortak kenarda desteğin renginde ışık.
- **Sağ: Bağlantılar paneli.** Her silah için: adı, tuşu, bağlı destekleri, sonucu tek satır ("585 hasar · her 1 sn · +1 ışın").
- **İpucu:** parçanın üstüne gelince imlecin yanında küçük kutu. Pencere ve ambar hiç büyüyüp küçülmez.
- **Altta büyük sayılar:** Can, Kalkan, Hız, Can yenileme.
- **Ambar çekmecesi:** sağda, yana açılır; ızgara ya da liste; ×N gruplar. Satış ve Ocak işleri Han Merkezi'nde.
- **Sürükle-bırak:** başka parçanın üstüne bırakırsan yer değiştirir; dışarı bırakınca ambara gider;
  sürüklerken R ya da sağ tık döndürür; Gövde Plakası'nı kilitli kareye bırakınca kare açılır.

**Stil**
- Koyu cam paneller, ince parlak kenar, **dört köşesi yuvarlak**. Tek vurgu rengi; nadirlik renkleri
  sadece nadirlik için, kırmızı sadece tehlike için. Can yeşil, kalkan mavi.
- Yazı tipi: Türkçe harflerin hepsi eksiksiz, rakamlar eşit genişlikte. Şimdilik sistem yazı tipi;
  açık lisanslı bir yazı tipi projeye konunca (`@font-face`) değişir.
- Simgeler tek çizgi kalınlığında; bir parçanın simgesi her yerde aynı. Nadirlik ayrıca çentikle görünür.
- Hareketler kısa (~150 ms). Savaşta yanıp sönen tek şey tehlikedir.

**Pilot seçme** (`src/oyun/arayuz/pilotSec.ts`): oyun pilot listesiyle açılır; her pilotun kaydı ayrıdır. Dolu ad yeni
pilota verilmez. Sayfa yenilenince aynı pilotla sürer; başkasına Ayarlar'daki Değiştir ile geçilir. Parola yok, pilot tarayıcının anahtarına bağlıdır (Bölüm 6).

**Teknik:** çerçeve (framework) yok; düz TypeScript + DOM. Tek pencere sınıfı sürüklemeyi, yapışmayı,
küçültmeyi, sabitlemeyi ve kaydetmeyi yapar. Yerleşim localStorage'da. Göstergeler saniyede en çok ~15 kez yenilenir.

## 10. Sayılar

Hepsi `shared/oyun/denge.ts`, `parca.ts`, `galaksi.ts` (GK), `supercruise.ts` (SC) ve `halka.ts` içinde; oynayarak ayarlanır.

**Hız** (br/sn): başlangıç gemisi 168 (2 Motor yuvasında; geminin kendi hızı 0) · Gezgin 100 ·
Avcı 115 · Elit 90 · Boss 75 · Lazer ışını 1.200 · Roket 500 · düşman ateşi 430-520
(kaçılabilir; `D.ATIS`) · güdümlü düşman ışını 850.
Kural: düşman en çok oyuncunun ~2/3'ü hızındadır; kaçmak hep mümkün (boss hariç).

**Oyuncu** (Gri parçalar)

| | Değer |
|---|---|
| Başlangıç gemisi Can / Kalkan | 2.860 / 1.400 |
| Can yenileme | Zırh başına 15 can/sn (başlangıç 30), 4 sn hasar almayınca |
| Lazer | 390 hasar, 1 sn |
| Roket | 1.500 hasar, 5 sn |
| Mayın | 1.050, 6 sn |
| Yıldırım | 450, 4 sn |
| Şok Dalgası | 680, 7 sn |
| Dron | 180/sn, 10 sn açık, 20 sn bekleme |
| Kalkan / Motor / Zırh parçası | 500 / 60 / 180 (+15 can/sn) |
| Yuva etkisi | kare başına ±%20 (Demirkor), ±%30 (Ayaz) |
| Kritik | %5 şans, 2 kat hasar |

**Düşmanlar** (seviye 1, tek oyuncu)

Hasar sütunu ham değerdir; kaçılabilir mermi vurunca ×1,5, yelpazenin tamamı ×2,1 eder.

| Düşman | Can | Hasar / bekleme | Menzil / dolanma | Kredi | Boss puanı |
|---|---|---|---|---|---|
| Gezgin | 1.100 | 60 / 1,6 sn | 235 / 160 | 2,5 | 1 |
| Avcı | 2.000 | 90 / 1,4 sn | 270 / 180 | 4 | 2 |
| Elit | 3.000 | 180 / 1,5 sn | 325 / 205 | 15 + bazen parça | 5 |
| Boss | 15.000 | 200 / 1,6 sn + kırmızı alanlar | 380 / 235 | 65 | — |

- Başlangıç gemisiyle Gezgin ~3 lazer atışında ölür; Elit ~5-8 sn; boss ~20-40 sn. Tek Gezgin seni ~2 dakikada, 3'lü grup ~40 sn'de indirir.
- **Seviye büyümesi:** düşman canı ×1,15, hasarı ×1,07, Kredi +%30 her seviyede.
- **Kredi:** Gezgin 2,5, Avcı 4, Elit 15, yaratık istasyonu 32, boss 65. Bir yer ~250 Kredi getirir. Kredi değerlidir.
- **Radar ve davranış:** radar 1.400 br, saldırgan fark etme 350 br, çevredekiler 500 br. Vazgeçme:
  hedef 1.000 br'den uzakta 4 sn ya da yerinden 1.800 br. Yeniden doğma 25-40 sn, gemilerden en az 1.500 br uzakta.
- **Galaksi ve Öz:** sıçrama ve Öz Halka'dan (Kervan: 1.000 ışık yılı, 100 Öz) · sıçrama her 100 ışık yılı
  için 1,5 Öz (en az 2) · handa 1,5 Kredi × seviye · yıldızdan 0,06/sn, her 20 sn'de bir grup sezer ·
  hazırlık 5 sn · Witchspace 5,8 sn · ölünce doğuş 5 sn · boş yer 60 sn'de kapanır.
- **Hızlı Uçuş:** eşik 520 br/sn, açık uzayda azami 24.000 br/sn (12c; 1c = 2.000 br/sn) · **0 Öz/sn** · sistem yarıçapı 260.000 br.

## 11. Hikâye: yol

Kullanıcı galaksi haritasına yolu çizdi (2026-12-09). **Ayrıntılı hâli `docs/KITAP.md`'de (H1; kullanıcı 2026-12-11'de güncelledi):**
dünyanın dört gerçeği ve kadim uygarlık, on perde, kilit anlar, 1. perde, kişiler, gelecekteki gemiler, yer türleri,
düşmanlar ve görsel yer tutucu listesi. Bu bölüm özet.

**Yol**
1. **Dış uç:** yeni pilot Sultanhanı sisteminin en dış ucunda, güçsüz bir gemide uyanır; Çöküş'ten habersiz. Giriş hafif.
2. **İçe doğru:** hikâye Sarmal Yol boyunca merkeze iner. Düşmüş hanlar, kararan yol.
3. **Merkez — doruk:** asıl oyunun vurucu anı, **her şeyin koptuğu yer.** Oyuncu galaksinin
   **öbür ucuna fırlatılır.** (Kullanıcının beğendiği an.)
4. **Öbür kol:** İpek Yolu ekseninde Yabani kolun dış ucundaki 9. Kadim Kapı'ya fırlatılırsın; sönmüş
   kapıları (9 → 6) yakarak yeniden içe gelirsin (tehlike içe doğru artar). 10. perdede kapılar birleşir.

**İki yol.** **Sarmal Yol:** 24 bölgesel han, kol boyunca sıçrama sıçrama (oyunda bugün olan).
**İpek Yolu:** galaksiyi merkezden düz kesen 9 kadim sekizgen kapı (4 dış + Ulu Han 5. Kapı + Yabani kolda 4);
Çöküş'ten beri hepsi sönük (haritadaki yeşil kesik çizgi). Oyun sonunda ışınlanma ağı olur.

**Kurgu:** Çöküş merkezden yayılıyor; içteki hanlar düşmüş. 5. perdenin gizli gerçeği: kalbi kurutan
İpek Yolu'nun kendisi (kapıları ve milyonlarca sıçrama halkasını beslemek için çekilen öz).

**Kurallar**
- **Breath of the Wild özgürlüğü:** hikâyeden bağımsız her yere gidilebilir. Ama yol **doğal
  sınırlarla** zordur (yakıt, tehlike, mesafe; İlke 1), "seviye gerekir" kapısıyla değil.
- **Hikâye anları sırayla olur:** merkeze erken varmak hikâyeyi atlatmaz; olaylar hikâye noktaları
  arasında, sırayla yaşanır.
- **Path of Exile yapısı:** 1-5. perdeler merkeze kadar, doruk, 6-10. perdeler öbür kolda. PoE'nin
  6-10. perdeleri gibi tanıdık şeylerin dönüşmüş hâlini görme hissi, ama **geri dönüyormuşuz gibi değil:**
  yeni kol, yeni yerler.
- **Hikâye arka planda** (İlke 3): kısa, sık kesmeyen; kilit anlar çarpıcı.
- **Anlatım oynarken akar:** üç büyük an (Sultanhanı, Mühürlü Yük, Ulu Han'ın Sırrı) tam ekrandır, gerisi üst ortadaki
  telsiz şeridinden gelir (`arayuz/telsiz.ts`, metinler `hikaye.ts` TELSIZ). Tam ekran an telsiz susunca, kavga bitince açılır.
- **Oynanan sahneler** (`shared/oyun/sahneler.ts`, `egitim.ts`): açılış (pilota özel `YL-28-6` 5 bölgeli PoE 2 Riverbank akışı: Dış Enkaz, Sessiz Kervan, Gezegen Yörüngesi, Kızıl Asteroit Kuşağı, Kırık Çekirdek; adımlar arası zorunlu sessiz beklemeler; her an atlanabilir), yağma, Sessiz Kervan. Ölü gemiye yaklaşınca ışığı
  yanar, kaydı çalar; üçüncü ışık boss'u uyandırır. Adım, yerdeki ganimet toplanınca geçer (giden ya da oyalanan takılmaz).
- Açılışta ölen aynı adımda, aynı yerde, ücretsiz uyanır; hediyesi, bağı ve bulduğu kalır. Sıçrama `sicrama` adımından önce açılmaz. GOD: `adim uyanis` özel odada baştan oynatır, `adim yagma` Sultanhanı'na koyar.
- Sultanhanı'nda karşılaşmalar (Bölüm 4) ilk görev bitince başlar.
- Hikâye adımı pilot başınadır; hikâye yerleri ortaktır, sonradan gelen için sahne boss'uyla yeniden kurulur. Haritadaki Çöküş katmanı
  hikâye ilerledikçe açılır. Ortak Çöküş cephesi (herkesin birlikte geri aldığı hanlar) oyun sonuna kalır.
- Sonra: yan görevler, kişiler, gelişim sistemleri.

## 12. Görseller: yer tutucular

"Önce kitabı yazmalıyız, sonra filmi çekeriz." Görselleri kullanıcı yapar; kod yalnız yer açar.

- **Kural:** görsel konabilecek her yerde bir yer tutucu durur: sade bir çerçeve ve ne olacağını
  söyleyen tek satır (ör. "görsel: Sultanhanı dış görünüş"). Dosya klasöre konunca yer tutucunun yerine geçer.
- **Dosya yoksa oyun bozulmaz:** yer tutucu ya da yedek çizim görünür. Yeni bir görsel için kod değişmez, dosya eklenir.
- Karakter, portre ya da sahne kodla ya da vektörle çizilmez.
- **Görünüş:** karanlık, sinematik uzay. Tek ışık yıldızdan gelir (`src/oyun/isik.ts`): sert anahtar ışık ve gölgesi,
  zayıf soğuk dolgu, metallerin yansıttığı karanlık oda. Uzay neredeyse siyahtır; rengi bölgeye göre değişen hafif bir
  bulutsu taşır (`src/oyun/uzayArka.ts`). Görüntü zinciri `src/vfx/VfxPipeline.ts` (pmndrs postprocessing): ışıma,
  lens flare, AgX ton eşleme, vinyet; bozulma yalnız gerektiğinde. Parlaklık hedefi: açık uzayda karenin doğrusal
  ortalaması 0,004–0,05 (`window.oyun.ornekle()`).
- **Zeminin dili** (masa oyunu halkası yok; hepsi ışık):
  - Tehlike alanı (`src/oyun/alanVfx.ts`): kızıl kenarı alanın sınırı, içeriden yürüyen sıcak cephe kalan süresidir;
    cephe kenara varınca patlar.
  - Güneş patlaması şimdilik kapalı (`D.GUNES_PATLAMASI`). Açılırsa ateş cephesi gemiye yürür, kayanın arkasındaki mavi
    koridor güvenlidir.
  - Sınır (taret menzili, arena, uyuyan yuva) dolaşan kıvılcımlardır. Sensör konisi gürültü yapınca büyür, alarmda kızarır.
  - İşaretler (`src/oyun/isaretVfx.ts`): seçili hedefte köşe ayracı, tıklanan yere yakınsayan üç çizgi, ganimette ışık
    sütunu, gövdesi olmayan uzak yerde küçük yıldız, ekran dışındaki hedefte kenar oku. Yörüngeler yalnız hızlı uçuşta,
    hedef seçiliyken ya da L ile görünür.
  - Kalkan (`src/oyun/kalkanVfx.ts`): duruşta görünmez; vurulduğu yerde altıgen örgü belirir, bitince parçalanır.
- **Gemi ve düşman modelleri** oyunun kendisinin (`public/assets/model/`, kayıt `src/oyun/modeller.ts`). Ham (milyonluk)
  modeli `tools/model_hazirla.py` Blender'da oyuna hazırlar: inceltir, ayrıntıyı normal haritasına pişirir, ışıklı yerleri
  ayırır, halka şeridini ve motor/namlu düğümlerini koyar. `node tools/model_denetle.mjs` sözleşmeyi denetler.
  `cokus.html?vitrin=demirkor,ayaz,dev` modelleri oyunun ışığında döndürür. DarkOrbit modelleri yalnız yapılarda kaldı.
- **Kim kimdir:** medeniyetin gemileri halkalı, düz yüzeyli ve simetrik; Çöküş kırık, dikenli kabuk, mor çatlak, zümrüt
  çekirdek (`src/oyun/dusmanCizim.ts`). Her düşman rolü siluetinden okunur: Kalkanlı hilal kalkan, Topçu uzun boynuz
  namlu, Yuva yumurta keseli böcek, Mayıncı ve Kapan (kızıl) altı bacaklı kapan, Bağlayıcı kuyruklu çan, Boss dev vatoz.
  Kadim Bekçi Çöküş'ten değildir: sekiz köşeli taş yıldız. Çatlak ışığı ruh hâlidir: uyuyan sönük, öfkeli parlak, canı
  azalan titrer.
- **Ses** (`src/ses/`): tablo (`tablo.ts`) hangi olayın hangi katmanlardan oluştuğunu, motor (`motor.ts`) hatları ve uzaklığı
  bilir. Yankı (reverb) hiçbir seste yok; savaş ve uzay sesleri kokpitin içinden duyulur (`KOKPIT` süzgeci). Bip yok; her vuruşun tokluğu ses motorunun ürettiği derin katmandan gelir. Geminin motoru
  kesintisiz duyulur ama dururken yok denecek kadar azdır; hızlı uçuşta yolculuk sesi eklenir, sıçrama dolarken yükselir,
  tünelde en üsttedir (`motorSesi`). Uzaktaki ses
  kısılır, yana kayar ve boğulur. Ayarlarda beş sürgü var: Ana, Savaş, Arayüz, Uzay ve uçuş, Telsiz. Yeni ses: ham dosyayı
  `<ad>_<n>` adıyla koy, tabloya satır ekle, `python tools/ses_hazirla.py <klasör>` çalıştır; betik bip gibi duyulacak
  sesi kendisi reddeder.
- **Bugün var olanlar:**
  - Gezegen ve aylar: `public/assets/gezegen/` (25 takım doku). `tools/gezegen_pisir.py` bunları Blender'da, kullanıcının
    eklentisiyle pişirir; eklenti GPL olduğu için kodu oyuna girmez, yalnız ürettiği görseller girer. Atmosfer, halka ve
    ışık `src/oyun/gezegenCizim.ts`'te gerçek zamanlıdır.
  - DarkOrbit varlıkları: yalnız yerelde (`public/assets/do/`, git dışı, `tools/do_varlik.py`); her birinin yedeği var.
- **Hikâye görselleri:** `public/assets/hikaye/<ad>.webp` (16:9, 1920×1080; kaynakları `docs/*.jpg`). 1. perdenin
  hepsi ve iki kilit an (kopus, firlatilma) yerinde. Tam ekran hikâye anında gösterilir (`src/oyun/arayuz/hikayeAni.ts`):
  yavaş yaklaşma, imleçle kayma, altın öz tozu, nefes alan ışık, gren, sinema şeritleri.
- **Gelecek yerler:** Han Merkezi portreleri (Tüccar, Usta, Kahya, Tersane), han görünümleri, arka planlar,
  arayüz süsleri, animasyonlar, sesler.

## 13. Yapım sırası

Her adımın sonunda bir soru var. Cevap "hayır"sa sonrakine geçilmez.

**Şimdi: Arkadaş Sürümü (Faz 0 → D)**

Zaman payı hedefi (arkadaşların oynadığı sürenin): **Av ≥ %60** · **Kurma ≥ %20** (Gemi, Ocak, Tersane) ·
**Yol ≤ %15** (Hızlı Uçuş, sıçrama, haritalar) · kalanı han ve hikâye. Handan çıkınca **ilk kavga ≤ 20 sn**.

| Faz | Ne | Soru |
|---|---|---|
| 0 ✓ | Bu belge: konsey kararları tek doğru kaynakta | — |
| A | **Uçuş ve Öz kuralı:** Hızlı Uçuş 0 Öz/sn (kodda bugün 0,30 taban yakım var), Öz yalnız sıçrama ve Ocak'ta; Halka sabit mekanik görünüş; ekrandan jargon temizliği; handan çıkınca ≤ 20 sn'de kavga | Handan çıkınca 20 sn içinde kavgada mısın? Yol ≤ %15 mi? |
| B | **Eşya derinliği:** Zar, Gömülü Taş, Kalite (düşme, ipucu, ızgara) | Düşen her parçaya bakmak istiyor musun? |
| C | **Han Merkezi:** Tüccar · Ocak (Sök, Bile, Döv, Birleştir, Mühür) · Kontrat · Tersane, portreler, Ekip İncele | Kurma ≥ %20 mi? |
| D | **Eşsizler** (8 boss düşmesi) ve arkadaşlarla oyun testi, zaman payı ölçümü | Av ≥ %60 mı? Arkadaşlar yeniden oynamak istiyor mu? |

**Geçmiş ve sonrası**

| Adım | Ne | Soru |
|---|---|---|
| G1-G3 ✓ | Galaksi, sıçrama ve hanlar, pilotlar ve Takip et, sistemin içi, yakıt, yoldan uzakta zengin ganimet | Oyuncu: "oldukça keyifliydi" |
| H0 ✓ | **Temizlik:** eski oyunlar, eski mod, uyuyan sefer akışı, kullanılmayan varlıklar silindi | Oyun bozulmadı mı? |
| H1 ✓ | **Kitap (kod yok):** hikâye belgesi. Perdeler, kilit anlar, hikâye yerleri, kişiler; görsel yer tutucu listesi | Kilit anlar seni heyecanlandırıyor mu? |
| H2 ✓ | **Sert sınırlar ve denge:** yakıt gerçek bir sınır olur (handa Kredi'yle; yıldızda yavaş ve sezilir) | Yakıtı hesaplamadan uzağa gidebiliyor musun? (cevap "hayır" olmalı) |
| H3 ✓ | **Küçük hikâye motoru:** pilot başına hikâye adımı, tetikler (hana yanaş, hikâye boss'unu yen), tam ekran hikâye anı (K), tayfaya özel hikâye yerleri (`shared/oyun/hikaye.ts`) | — |
| H4 ✓ | **1. perde dikey dilimi "Son Kervan":** Sultanhanı → Ağzıkara → VN-83-2 (yoldan uzak) → Alay; görseller oyunda | Sıradaki hikâye anına gitmek istiyor musun? |
| Derinleşme ✓ | Tek kesintisiz sistem, Hızlı Uçuş, Kütle Kilidi, Witchspace; 5 gemi; Halka (`docs/superpowers/`) | Arkadaş Sürümü'nde ölçülür |
| H5 | **Açık dünya katmanı:** yer türleri (asteroit kuşağı, gaz devi, kara delik…), keşif ve ilk keşfeden, özel düşmanlar, cihazlar, yeni destekler | Yoldan çıkıp gezmek ödüllendiriyor mu? |
| H6 | **2-5. perdeler ve merkezdeki doruk** | Doruk akılda kalıyor mu? |
| H7 | **6-10. perdeler: öbür kol** | — |
| Sonra | Ortak Çöküş cephesi, tehlike basamakları, ~100 destek, PvP, sezonlar, sohbet penceresi | |

**H2'de seçilmeyenler** (gerekirse sonra): depo küçültmek ya da uzun sıçramayı orantısız pahalı yapmak
(kök neden bedava dolumdu, o düzeldi); sistemin içinde yakıt (yalnız sıkıcılık katar; 2026-12-13 konseyi
de böyle karar verdi). Yakıt Tankı'nın yerini Halka aldı.

**Özel düşmanlar** (H5; her biri bir yapı sorusu): Kalkanlı → Güçlendirici · Topçu (uzaktan vurur)
→ Motor ve Roket · Bombacı (koşup patlar) → Mayın ve Yavaşlatıcı · Elit pilot (oyuncu gibi savaşır) → dengeli gemi.

## 14. Eğlenceli olmazsa: kollar

Ucuzdan pahalıya. Hiçbiri zorluğu düşürmek değildir (İlke 1, 2).
1. **Savaş hissi:** ses, patlama, ekran sarsıntısı, hasar sayıları, düşman davranışları.
2. **Kalabalık ve tempo:** grup sayısı ve büyüklüğü, hızlar, beklemeler.
3. **Ödül temposu:** parça sıklığı, renk dağılımı, turuncunun nadirliği.
4. **Destek gücü:** daha çılgın kombinasyonlar; yuva etkisinin büyüklüğü.
5. **Oynanış:** atılma (dash) gibi beceri isteyen bir hareket. En pahalısı.

## Açık konular

- Bütün sayılar başlangıç tahmini, oynayarak ayarlanır.
- Öz sayıları (yıldızdan 0,06/sn, sezilme 20 sn, handa 1,5 Kredi × seviye, sıçrama 1,5/100 ışık yılı)
  oynayarak ayarlanacak; iki han arası kaç Halka dolusu sürdüğü yeniden ölçülecek.
- **Karar 2 ile çelişen kod (Faz A'da karar):** Kündekâr'ın V yeteneği 0,8 Öz/sn yakıyor; kesilen düşman
  ve objektifler küçük Öz damlası bırakıyor (`D.OZ_*`). Karar Öz'ü yalnız sıçrama ve Ocak'ta harcatıyor,
  yalnız han, yıldız ve Sök'le dolduruyor.
- Ekranda görünecek ama sözlükte olmayan kelimeler: Öz, Halka, Hızlı Uçuş, Kütle Kilidi, Zar, Gömülü Taş,
  Kalite, Eşsiz, Tersane. Sözlüğe mi girsin, yoksa simge ve sayıyla mı gösterilsin?
- Mühür'ün diğer iki sonucu; 8 Eşsiz'in listesi; Bile ve Döv'ün Öz fiyatı; Sök'ün verdiği Öz.
- 6-10. perdelerin kişileri (Bekçi dışında) ve 5. perdenin boss'u.
- Oyuncunun G2-G3 notlarından yakıt dışındakiler (bu turda bilinmiyordu).
- Kalabalık bir yerde Gezgin %1 ile çubuk çok yavaş dolar mı?
- Evrensel desteklerin gücü: bir gemide kaç tane olabilir?
- Savaş ortasında cephane değiştirmek (DarkOrbit gibi) istenir mi? İstenirse silaha özel destekler çubuktan seçilir.
- Yazı tipi, renkler ve simgeler stil panosuyla seçilecek. Sesler yok.
