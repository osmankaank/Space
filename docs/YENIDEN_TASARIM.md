# ÇÖKÜŞ — Yeni Tasarım (v6, v7 yolda)

> **Durum:** kullanıcıyla konuşularak netleşti (2026-12-06). v5, Dilim 1-5'in ilk oyun testinden;
> v6, Dilim 6-9'un testinden sonra yazıldı.
> Bu belge yeni oyunu anlatır. `COKUS_GDD.md` eski oyunu anlatır; o oyun artık uyuyan
> **Çöküş modu**.
>
> **v7 (yolda, 2026-12-08): harita kurgusu değişiyor → Bölüm 17 Galaksi.** Sefer, yıldız haritası,
> taşıma gemisi ve yedek gemi kuralları (Bölüm 5-8) Bölüm 17'ye göre yeniden yazılacak; o zamana kadar oyun bugünkü gibi çalışır.
>
> **v6'da değişenler** (ikinci testten sonra; ayrıntısı aşağıdaki ikinci tabloda):
> - Yuva etkisi kare başına: kendi yuvasındaki her kare +%20, başka yuvadaki her kare −%20.
> - Kalkan 2 kare. Motor yoksa gemi gidemez, Kalkan yoksa kalkan 0. Zırh can yenilemesi de verir.
> - Lazer hep tek hedefe vurur; Çoğaltıcı aynı hedefe ışın ekler. Birden çok Lazer varsa çubukta tıkladığın ateş eder.
> - Q, W, E, R kutuları sürüklenerek yer değiştirir.
> - Boss çubuğu zamanla dolmaz: yaratık istasyonları ve kesilen düşmanlar doldurur.
> - Boss'ta kart seçimi yok, ne düşerse o. Kutu daha seyrek düşer; bazen eli boş dönülür.
> - Ambar, Gemi penceresinin sağında yana açılan bir çekmece. Parça bilgisi üstüne gelince küçük bir kutuda.
> - Beceri efektlerinin görünmemesi düzeldi.
>
> **v5'te değişenler** (ilk testten sonra; ayrıntısı hemen aşağıdaki tabloda):
> - Oyun **yavaş ve anlaşılır.** Düşman sayısı 1'den başlar; zorlukla birlikte yavaş yavaş artar.
> - Düşmanları **ararsın.** DarkOrbit gibi pasif ve saldırgan düşmanlar var. Birine vurursan
>   çevresindekiler de gelir. Radar sadece yakını gösterir.
> - Bütün can, hız ve hasar değerleri baştan hesaplandı. Herkes daha yavaş, sen de.
> - Gemi büyüdü. **Yuvalar** geldi (Kalkan ve Motor; silahların yuvası yok). **Kilitli kareler** Gövde Plakası ile açılır.
> - **Bütün saldırılar beceri.** Her silah bir tuşta. Kendiliğinden ateş sadece çok nadir bir
>   destekle olur. Path of Exile gibi tetikleyiciler ve kritik vuruş geldi.
> - Gemi penceresi taslaktaki gibi yeniden yapıldı; sürükle-bırak hataları düzeldi.
> - Ekranda nadirlik adı yok. Destek adları gerçek alet adları: Hızlandırıcı, Çoğaltıcı…
> - Pencerelerin dört köşesi yuvarlak. Küçültmek için başlıktaki yuvarlak simgeye tıklanır.
>
> **v4'te değişenler:** destekler üç türe ayrıldı; Cihaz ve Eylem çubuğu geldi; arayüz yüzen
> pencerelerle baştan yapıldı. Git yedeği alındı: `main` dalı, `cokus-faz3` etiketi. Yeni iş
> `yeni-tasarim` dalında.
>
> **v3'te değişenler:** kartlar kalktı, yerine Path of Exile'ın taş mantığı ızgaraya geldi;
> performans planı eklendi.

### İlk testten notlar ve cevapları (2026-12-06)

Oyuncunun yorumu: "Oyun çok daha oyun gibi artık, eğlendim, devam etmek istedim. Ama değişecek tonla şey var."

| # | Not | Cevap | Nerede |
|---|---|---|---|
| 1 | Düşman hep çok fazla. Öğreticideki kalabalık oyunun sonunda olmalı. | Kalabalık eğrisi baştan: öğreticide tek tek 4 düşman, Bölge 1'de 1-4'lü gruplar, Bölge 5'te 7-14'lük gruplar. | §1, §4, Dilim 7 |
| 2 | Düşmanlar hep üstümüze koşmasın. Düşmanı aramalıyız; radarda yaklaşınca görünsün; birine saldırınca çevresindekiler de gelsin. | Pasif ve saldırgan huylar. Düşman sistemde yaşar, gemilerin etrafında doğmaz. Radar 1.400 br. 500 br içindekiler yardıma gelir. Uzaklaşırsan vazgeçip yerine döner. | §4, Dilim 7 |
| 3 | En basit düşmanın canı az. Bütün can ve hız değerleri yeniden hesaplansın; büyüklerin canı iyi. | Bütün sayılar yeniden (§16). Gezgin ~3 lazer atışında ölür. Elit ve boss canı aynı kalır. | §16, Dilim 7 |
| 4 | Envanter alanı çok küçük. Arayüz, söz verilen taslak gibi değil (simgeler iyi). | Gemi 1: 20 kare → 34 açık + 8 kilitli kare. Gemi penceresi taslaktaki gibi; simgeler kalır. | §3, §12, Dilim 8 |
| 5 | Sürükleyince parça çıkmıyor, yer değişmiyor. Kareler sağa kayık: sağa kaydırıp bırakınca oturuyor, boş yer tıklanıyor. | Kök neden: ızgaranın altındaki uzun ipucu satırı kutuyu genişletiyor, kare hesabı bu geniş kutuya göre yapılıyor. Düzelir. Dışarı bırakınca ambara gider. Başka parçanın üstüne bırakınca yer değiştirir. | §12, Dilim 6 |
| 6 | Parçalar anlaşılmıyor. Çerçeve ekle, kareleri birleştir. | Her parça tek çerçeve: kareleri birleşik, adı ve simgesi üstünde. Destek yuvarlak taş, bağlantı ortak kenarda ışık. Sağda "ne yapıyor" paneli. | §12, Dilim 8 |
| 7 | Bir süre sonra Zırh, Kalkan ve hasar dışında her şeyi çıkarıyorum. Kalkan yuvasına Kalkan konunca güçlensin, silah konunca zayıflasın; tek kare değmesi yetsin. Kareler artsın, parçalar zayıflasın. | Kalkan ve Motor yuvaları: kendi yuvasına tek karesi değen parça +%50 (▲), başka yuvaya değen −%50 (▼); silah ya da Zırh bir yuvaya değerse zayıflar. Silahların yuvası yok (oyuncu kararı). Parça değerleri düşürüldü. Hız artık işe yarıyor. | §3, Dilim 8 |
| 8 | Bütün saldırılar beceri olsun, otomatik olmasın, biraz daha seyrek olsun. Otomatik saldırı çok nadir olsun. PoE'deki gibi hasar alınca, kritik vurunca ateşleyen destekler. | Her silah bir tuşta (Boşluk, Q, W, E, R). Beklemeler uzar. Silah düşme oranı şimdilik aynı; oyuncu yeni hâline bakıp karar verecek. Otomatik Ateşleyici çok nadir. Hasar Tetikleyici ve Kritik Tetikleyici geldi. | §3, Dilim 9 |
| 9 | Parçalarda ve desteklerde "nadir, iyi, destansı" yazmasın. | Nadirlik sadece renk ve köşedeki çentik. | §3, Dilim 6 |
| 10 | Türkçe adlar gerçekçi olsun (hızlı → hızlandırıcı, çoklu → çoğaltıcı, geniş → genişletici). | Hızlandırıcı, Çoğaltıcı, Genişletici, Sektirici, Patlatıcı, Güçlendirici, Yavaşlatıcı, Ayarlayıcı, Bağlayıcı. | §3, Dilim 6 |
| 11 | Nadir de olsa envanter genişlemeli, ama geminin en büyük hâli sabit olsun. | Gövde Plakası kilitli bir kareyi açar. Hangi karelerin açılacağı gemiye göre sabit. | §3, Dilim 8 |
| 12 | Oyun başta çok hızlı. Herkes yavaşlasın, biz de. | Başlangıç gemisi 240 → 170 br/sn, düşmanlar ~%30 yavaş, Lazer saniyede bir. | §16, Dilim 7 |
| 13 | Pencerelerin dört köşesi yuvarlak olsun; iki köşe kesik olmasın. | Kesik köşe her yerden kalkar. | §12, Dilim 6 |
| 14 | Küçültme düğmesi olmasın. Sol üstteki simgenin etrafına yuvarlak çerçeve; tek tık küçültsün, basılı tutup sürükleyince taşısın. | Öyle. | §12, Dilim 6 |

**Oyuncunun çizdiği eğri**
- Şu an (Vampire Survivors gibi): düşman 100'den başlıyor ve hızla artıyor. Zorluk "kesin ölüm"den başlayıp düşüyor. **Yanlış.**
- İstenen (yavaş, anlaşılır oyun): düşman 1'den başlayıp düz bir çizgiyle artıyor. Zorluk düşük başlıyor, yavaşça artıyor. **Doğru.**

### İkinci testten notlar ve cevapları (2026-12-06, v6)

| # | Not | Cevap | Nerede |
|---|---|---|---|
| 1 | Parçanın üstüne gelince ambar aşağı yukarı oynuyor, pencere büyüyüp küçülüyor. "Destekleri silahlara dokunur…" yazan alan kalksın; özellikler küçük bir pencerede görünsün. | Alttaki not alanı kalktı. Parça bilgisi imlecin yanında küçük bir ipucu kutusunda. Pencere ve ambar artık hiç oynamıyor. | §12 |
| 2 | Ambar sağda, Gemi paneline bağlı, yana açılıp kapanan, kaydırılabilen, liste ya da ızgara görünümlü, kompakt olsun. | Ambar, Gemi penceresinin sağında bir çekmece. Dikey sekmesine tıklayınca açılır, kapanır. Izgara ya da liste; uzun olunca kaydırılır; Birleştir ve Sat altta sabit. Açık/kapalı ve görünüm hatırlanır. | §12 |
| 3 | Kalkan 2 kare olsun. | Kalkan artık 2 kare. Eski kayıtta 4 karelik Kalkan, yuvaya en çok değen 2 karesine küçülür. Başlangıç gemisine ikinci bir Gri Kalkan verilir. | §3 |
| 4 | Motor yoksa gemi gitmesin; Kalkan yoksa kalkan 0 olsun. | Geminin kendi hızı ve kalkanı yok: hız sadece Motor'dan, kalkan sadece Kalkan'dan. Motorsuz gemiyle tıklayınca "Motor takılı değil" yazar. | §3, §16 |
| 5 | Yuva etkisi her kare için ayrı olsun: tek %50 yerine her kare +%20, aynı şekilde azaltsın. | Kendi yuvasındaki her kare +%20, başka yuvadaki her kare −%20. İki karesiyle Kalkan yuvasındaki Kalkan +%40. | §3 |
| 6 | Can yenileme gelsin, Zırh'la gelsin; Zırh yoksa yenileme 0. | Her Gri Zırh +180 can ve +15 can/sn. Kalkan gibi, 4 sn hasar almayınca işler. Gemi penceresinde "Can yenileme" kartı. | §3, §16 |
| 7 | Lazer hep tek hedefe saldırsın (DarkOrbit gibi). Çoğaltıcı varsa ışın sayısı ve gücü artsın. | Lazer'in bütün ışınları seçili hedefe gider. Çoğaltıcı her +1'de aynı hedefe bir ışın daha ekler; ışınlar yan yana çizilir. Roket ve Yıldırım'da fazlası yine yandaki düşmanlara gider. | §3 |
| 8 | Becerilerin efektleri görünmüyor. | Kök neden: tuşla ateşlenen beceriler iki sunucu adımının arasında işleniyordu; olayları bir sonraki adım gönderilmeden siliyordu. Olaylar artık gönderildikten sonra siliniyor: roket, şimşek, şok halkası ve sunucu mesajları görünüyor. | §12 |
| 9 | Becerilerin yerini taşıyabileyim. | Q, W, E, R kutuları sürükle-bırak ile yer değiştirir; düzen kaydedilir. | §3, §12 |
| 10 | Birden çok lazer varsa tıkladığım lazer ateş etsin; ayrı beceri olmasın. | Lazerler Q-R'ye girmez, çubuğun başında yan yana durur. Tıkladığın lazer Boşluk'un lazeri olur ve seçili hedefe hemen saldırır. | §3, §12 |
| 11 | Boss çubuğu zamanla dolmasın. Yaratık istasyonlarını temizleyince ya da düşman keserek dolsun: 3 istasyon varsa her biri %33, diğer yaratıklar %1. | Zaman payı kalktı. Her yaratık istasyonu (eski adı enkaz) %100 ÷ istasyon sayısı. Gezgin %1, Avcı %2, Elit %5. Öğreticinin ilk sistemi kısa kalsın diye 4 puanla dolar. | §4, §16 |
| 12 | Kart seçimi olmasın; boss'tan ne düşerse o. Kutu daha seyrek düşsün; bazen eli boş dönebileyim. | Boss sandığı ve 3'ten 1 seçim kalktı. Boss ölünce düşenler yere saçılır; 8 sn toplarsın, sonra yıldız haritası. Kutu şansları düştü (§16); boss bile yarı yarıya parça bırakır. | §4, §16 |

## Tek cümle

**Yıldız haritasında sistem sistem ilerle. Radarda düşman ara, kime saldıracağını sen seç;
silahlarını destek taşlarıyla bağla, ganimetini taşıma gemisiyle eve götür.** Başta tek tek
avladığın düşmanları, güçlendikçe ve derine indikçe kalabalık gruplar hâlinde yenersin.

## Sefer akışı

```
HANGAR → YILDIZ HARİTASI → SİSTEM → BOSS → BOSS SANDIĞI → OYLAMA ─┬─ sıradaki sistem → SİSTEM …
                                                                  └─ eve dön → TAŞIMA GEMİSİNİ KORU → HANGAR
```

- **Sağ dönersen** bulduğun her şey senin.
- **Batarsan** sefere başladığın gemiyle dönersin. Kazandığın Kredi'nin yarısı kalır.

## Değişmeyen çekirdek

Uçuş + DarkOrbit savaşı:
- Tıkla, uç. Basılı tutup sürükleyerek de uçarsın.
- Düşmana tıkla, seç. Seçmek saldırmak değildir.
- **Boşluk** ana silahla saldırır. Bir kez basınca saldırı hedef ölene kadar sürer.
- **Tekrar Boşluk** (ya da Ctrl+tık) ateşi keser; hedef seçili kalır.
- Hedef ölünce saldırı durur; başka düşmana kilitlenmez, ateş etmez. Sıradakini sen seçersin.
  Eskiden en yakın düşmana kendiliğinden geçiyordu. Artık geçmez, yoksa pasif bir grubu istemeden kızdırırsın.
- **Q, W, E, R** diğer silahları ateşler. Her basış bir atıştır; basılı tutarsan hazır oldukça tekrarlar.
- Kendiliğinden ateşleyen silah yok (tetikleyiciler hariç, Bölüm 3).
- Teker zoom yapar (50-350, değişmez).

DarkOrbit görselleri ve efektleri kalıyor.

---

## 1. Eğlence nereden gelecek?

**Yavaş ve anlaşılır bir oyun.** İlk testte düşman hep çok fazlaydı, oyun çok hızlıydı.
Vampire Survivors eğrisi (başta yüzlerce düşman, kesin ölüm) bize göre değil.

| | Başta | Oyun ilerledikçe |
|---|---|---|
| Aynı anda karşına çıkan düşman | 1-2 | yavaş ve düz artar; Bölge 5'te 7-14'lük gruplar |
| Zorluk | düşük | yavaş ve düz artar |

**Ana zevkler**
1. **Avlanmak (DarkOrbit):** radarda düşman ararsın. Kime, ne zaman saldıracağını sen seçersin.
   Kalabalığa dalarsan çevredekiler de gelir.
2. **Yapı kurmak (Path of Exile):** "Bu desteği şu silaha bağlarsam ne olur? Bu parça hangi yuvaya?"
3. **Güç birikimi:** geçen hafta zorlandığın Bölge'yi bugün rahat geçersin. **Biçme hissi bir
   ödüldür:** güçlendikçe ve derine indikçe gelir, baştan verilmez.
4. **Risk:** eve dönene kadar ganimet senin değil. Her "devam" oyu bir kumar (Arc Raiders).
5. **Ganimet anı:** renkli ışık parlar, turuncu düşünce ekip bağırır.
6. **Beceri:** boss saldırıları önce yerde kırmızı alan olarak görünür. Çıkmazsan yersin.
7. **Muhabbet:** oylama ve "eve dönelim mi" tartışması.

**Güç birikiminin bilinen sorunları ve cevaplarımız**

| Sorun | Cevap |
|---|---|
| Güçlendikçe içerik kolaylaşır ve sıkar | Hep bir sınır var: Bölge 1-5, sonra Tehlike basamakları (Path of Exile'ın harita kademeleri gibi). Altında rahat geçersin, sınırda zorlanırsın. |
| Yeni oyuncu yetişemez | PvE'de herkes gücüne uygun Bölge'yi seçer. Arkadaşınla aynı Bölge'ye girersin. |
| PvP adaletsizleşir | PvP (Çöküş modu) uyanınca güç bandına göre eşleştiririz. |
| Ekonomi şişer (uzun vadede) | Gerekirse sezonlar, Path of Exile'ın lig sıfırlaması gibi. Şimdi değil. |

## 2. Güç ve risk

- Bütün parçalar (silah, destek, gövde parçası) **kalıcıdır**.
- Seferde bulduğun parçaları hemen takabilirsin. Ama **eve dönene kadar risk altındadırlar**.
- Tek cümlelik kural: **Sağ dönersen bulduğun her şey senin. Batarsan sefere başladığın gemiyle dönersin.**

## 3. Gemi: ızgara, yuvalar, silahlar ve destekler

Path of Exile'ın yetenek taşı + destek taşı mantığını uzay gemisine ve Tetris ızgarasına taşıdık.
Ayrı soketler yok: **ızgaranın kendisi soket tahtası.**

**Beş kural**
1. **Silah bir beceridir.** Eylem çubuğunda bir tuşa bağlıdır; sen basınca ateşler.
2. **Cihaz** da tuşla çalışır, sonra bir süre bekler. EMP ve Anlık Kalkan gibi; sonra gelir.
3. **Destek** tek karelik bir taştır ve **kenarıyla dokunduğu parçaları değiştirir.**
   - Dokunmak bağlantı demektir. İki parçanın ortak kenarında ışık yanar.
   - Işık sadece destek o parçaya gerçekten bir şey yapıyorsa yanar. Yazı okumadan anlaşılır.
   - İki silaha dokunan destek ikisini de değiştirir.
4. **Gövde parçası** (Kalkan, Motor, Zırh) sayı ekler. Silah destekleri ona etki etmez, evrensel destekler eder.
   Geminin kendi hızı ve kalkanı yok: **Motor yoksa gemi gidemez, Kalkan yoksa kalkan 0.** Zırh can
   ve can yenilemesi verir; Zırh yoksa can yenilenmez.
5. **Yuvalar.** Geminin bazı kareleri Kalkan ya da Motor yuvasıdır. Zemin rengi ve boş karedeki
   silik simge gösterir. **Silahların yuvası yok** (oyuncu kararı); silahlar düz karelere konur.
   - Parçanın **kendi yuvasındaki her karesi** onu **%20 güçlendirir** (▲). İki karesiyle Kalkan yuvasındaki Kalkan +%40.
   - **Başka bir yuvadaki her karesi** onu %20 zayıflatır (▼). İkisi birden olabilir; toplanır.
   - Düz kareler bir şey yapmaz. Desteklerin yuvası yoktur: her yere konur, yuvadan etkilenmez.

| Parça | Kendi yuvası |
|---|---|
| Kalkan | Kalkan yuvası |
| Motor | Motor yuvası |
| Silahlar (sonra cihazlar da), Zırh | yok: düz karede tam değer, yuvadaki her karesi ▼ |
| Destekler | yuvadan etkilenmez |

Neden? İlk testte bir süre sonra Zırh, Kalkan ve hasar dışında her şey çıkarılıyordu. Yuvalar
her gemiye bir karakter verir ve Motor gibi parçalara yer açar. Özgürlük kalır, ama doğru yere
koymak ödüllenir. Hız da artık işe yarıyor: düşmanı yakalamak, kaçmak, kırmızı alandan çıkmak.

Tuşla çalışan her parça **Eylem çubuğunda** görünür (aşağıda ve Bölüm 12).

Yani parçaların yeri artık önemli. Path of Exile'daki "6 bağlantılı eşya" kovalamacası burada
şu soruya dönüşüyor: **ana silahının etrafına kaç destek sığdırabiliyorsun, hem de Kalkan ve
Motor yuvalarını boş bırakmadan?** Bunu geminin şekli, yuvaları ve açtığın kilitli kareler belirler.

**Gemiler ve kilitli kareler**
- Her geminin bir şekli, yuvaları ve **kilitli kareleri** var. Kilitli kare kesik çizgiyle görünür.
- **Gövde Plakası** (nadir düşer) kilitli bir kareyi o gemi için kalıcı olarak açar. Gemi
  penceresinde plakayı kilitli kareye sürüklersin; kare açılır, plaka harcanır.
- Hangi karelerin açılabileceği gemiye göre sabittir. Her gemi en çok kendi en büyük hâline kadar büyür; sonsuz büyüme yok.

**Gemi 1** (burun yukarıda: silahlar önde, motorlar arkada). Başta 34 açık kare, 8 kilitli kare.
En büyük hâli 42 kare. Kesin şekil Dilim 8'de oynanarak oturur.

```
. x · · · · x .      K Kalkan yuvası · M Motor yuvası
. · · · · · · .      · düz kare · . gemi dışı
x · · · · · · x      küçük harf: kilitli (k: kilitli Kalkan yuvası · x: kilitli düz kare)
K K · · · · K K
k K · · · · K k
. x M M M M x .
```

**Eylem çubuğu ve tuşlar**
- **Lazerler** çubuğun başında yan yana durur. Seçili olan **Boşluk**'un lazeridir. Başka bir lazere
  tıklarsan Boşluk'un lazeri o olur ve seçili hedefe hemen saldırır; ayrı bir beceri değildir.
- Diğer silahlar **Q, W, E, R**'de ilk boş tuşa oturur. Kutuları sürükleyerek yerlerini
  değiştirirsin; düzen kaydedilir.
- **Boşluk** ana saldırıdır. Bir basış: seçili hedefe, hedef ölene kadar ateş (DarkOrbit). İkinci basış
  ya da Ctrl+tık ateşi keser, hedef seçili kalır. Hedef ölünce başkasına geçmez.
- **Q, W, E, R:** her basış bir atış. Basılı tutarsan hazır oldukça tekrarlar. Ateşlemezse nedeni
  yazar: hedef yok, menzil dışı ya da hangardasın.
- Hedef isteyen bir silah, hedef seçili değilse **sana saldıran** en yakın düşmanı vurur. Pasif
  bir düşmana kendiliğinden ateş edilmez.
- Lazer dışında 4'ten fazla silah takılırsa fazlası tuşsuz kalır ve soluk görünür. Sadece tetikleyiciyle ateşler.
- Cihazlar sonra **1-4** tuşlarına gelir.
- R tuşu Gemi penceresinde parça sürüklerken döndürür. Başka zaman R kutusundaki silahı ateşler.

**Silahlar** (hepsi tuşla; sayılar Bölüm 16)

| Silah | Şekil | Tuşa basınca | Bekleme | Ne zaman gelir |
|---|---|---|---|---|
| Lazer | L (4 kare) | seçili hedefe ışın (hep tek hedef) | 1 sn | ilk |
| Roket | Çubuk (3) | seçili hedefe roket, vurunca patlar | 5 sn | ilk |
| Mayın | T (4) | arkana mayın bırakır | 6 sn | ilk |
| Yıldırım | S (4) | hedefe şimşek, düşmandan düşmana sıçrar | 4 sn | sonra |
| Şok Dalgası | Artı (5) | etrafında halka, düşmanları iter | 7 sn | sonra |
| Dron | Kare (4) | 10 sn boyunca etrafında dönen dronlar ateş eder | 20 sn | sonra |

**Kritik vuruş:** her silahın %5 kritik şansı var. Kritik vuruş 2 kat hasar verir; sayısı sarı ve
büyük çıkar. Nişangâh desteği bu şansı artırır.

**Cihazlar** (sonra gelir): DarkOrbit'in eylem çubuğundaki ekstralar gibi. Izgarada şekilli
parçadır (şekiller sonra). **1-4** tuşlarıyla çalışır, sonra bir süre bekler.

| Cihaz | Tuşa basınca |
|---|---|
| EMP | yakındaki düşmanlar seni bırakır, mermileri silinir |
| Anlık Kalkan | 3 saniye hasar almazsın |
| Akıllı Bomba | çevrendeki her düşman canının %20'sini kaybeder |
| Hız Patlaması | 4 saniye çok hızlı uçarsın |

**Destekler: dört tür.** Türü şeklinden belli olur. Ekranda tür adı yazmaz; şekil ve tek satır yeter.

**1. Silah destekleri** (yuvarlak): dokunduğu her silahı değiştirir. Anlamı varsa cihaza da
etki eder; örneğin Hızlandırıcı cihazın beklemesini kısaltır.

| Destek | Eski adı | Bağlandığı silaha ne yapar | Gri → Turuncu |
|---|---|---|---|
| Çoğaltıcı | Çoklu | Lazer: aynı hedefe ek ışın (daha çok hasar). Roket ve Yıldırım: fazlası hedefin yanındaki **başka** düşmanlara gider (yanında kimse yoksa boşa gider). Mayın: daha çok mayın | +1 → +4 |
| Sektirici | Zincir | vuruş başka düşmanlara seker | 1 → 4 sekme |
| Patlatıcı | Patlama | vuruş patlar, çevreye yarım hasar verir | 50 → 200 br alan |
| Hızlandırıcı | Hızlı | bekleme kısalır | +%15 → +%60 |
| Güçlendirici | Güçlü | daha çok hasar | +%20 → +%80 |
| Genişletici | Geniş | alan büyür | +%20 → +%80 |
| Delici | Delici | ışın düşmanı delip arkasındakine geçer | 1 → 4 düşman |
| Can Emici | Can Emici | hasarın bir kısmı can olur | %1 → %4 |
| Yavaşlatıcı | Yavaşlatan | vurulan düşman yavaşlar | %15 → %60 |
| Nişangâh | yeni | kritik şansı artar | +%5 → +%20 |

**2. Tetikleyiciler** (yuvarlak, çift çember): Path of Exile'ın "hasar alınca at", "kritikte at"
destekleri. Bağlı silahı senin yerine ateşler. Silahın beklemesi yine işler: silah hazır değilse
tetik boşa gider. Tetikle çıkan atış daha zayıftır: Gri %50 → Turuncu %100 hasar.

| Tetikleyici | Bağlı silahı ne zaman ateşler | Ne zaman düşer |
|---|---|---|
| Hasar Tetikleyici | toplam Can + Kalkan'ının %10'u kadar hasar aldıkça, sana vurana | seviye 3'ten |
| Kritik Tetikleyici | herhangi bir silahın kritik vurunca, o düşmana | seviye 3'ten |
| Otomatik Ateşleyici | hazır oldukça kendiliğinden: seçili hedefe ya da sana saldıran en yakın düşmana | **çok nadir:** seviye 4'ten, sadece Elit (~%0,25) ve boss (~%1,5) |

Sonra eklenebilir: Kalkan Tetikleyici (kalkan bitince), düşman öldürünce ateşleyen bir tetikleyici.

**3. Silaha özel destekler** (yuvarlak, içinde silahın işareti; sonra gelir): sadece kendi
silahına bağlanır ve onun davranışını değiştirir. DarkOrbit'teki cephane çeşitleri buraya geliyor.

| Destek | Sadece | Ne yapar | DarkOrbit'teki karşılığı |
|---|---|---|---|
| Kalkan Emici | Lazer | vurduğun kalkanın bir kısmı senin kalkanına geçer | SAB cephanesi |
| Seri Atış | Lazer | birkaç saniyede bir üç kat hasarlı atış | RSB cephanesi |
| Roket Yağmuru | Roket | tek roket yerine bir alana roket yağdırır | roket atar |
| Yüzde Hasar | Mayın | düşmanın canının bir yüzdesi kadar vurur; boss'a karşı iyi | DDM mayını |
| Formasyonlar | Dron | dronlar şekil alır: kalkan, ok, çember… | dron formasyonları |

**4. Evrensel destekler** (altıgen): dokunduğu **her** parçayı etkiler: silahı, cihazı, gövdeyi,
diğer desteği. Nadir düşer (Elit, boss).

| Destek | Eski adı | Ne yapar |
|---|---|---|
| Yükseltici | Yükseltici | dokunduğu her parça bir renk yukarı sayılır (Turuncu'nun üstü yok) |
| Ayarlayıcı | Kalite | dokunduğu her parçanın değeri +%10 (Gri) → +%40 (Turuncu) |
| Bağlayıcı | Köprü | iki yanındaki parçalar birbirine dokunuyor sayılır; uzaktaki desteği silaha ulaştırır |

- Evrensel destekler birbirine etki etmez. Böylece zincirleme, sonsuz güçlenme olmaz.
- Koddaki kimlikler (`coklu`, `zincir`…) değişmez, sadece ekrandaki adlar değişir. Kayıtlar bozulmaz.

**Çok destek, sade oyun.** Hedef zamanla ~100 destek (Path of Exile gibi). Kafa karıştırmaması için:
- Destekler Bölge Bölge açılır. Bölge 1'de: Çoğaltıcı, Sektirici, Patlatıcı, Hızlandırıcı;
  seviye 2'den Güçlendirici ve Genişletici; seviye 3'ten Nişangâh, Hasar Tetikleyici ve Kritik Tetikleyici.
  Sonra her Bölge'de 5-10 yeni destek. Yeni oyuncu hepsini birden görmez.
- Her desteğin etkisi ekranda görünür: ışın çoğalır, mermi seker, alan büyür. Görünmeyen küçük yüzdeler az olur.
- Her destek bir veri tablosunda tek satırdır: ad, tür, ne yaptığı, renklere göre değeri.
  Yeni desteklerin çoğu kod değil, satır ekler.

**Gövde parçaları** (Gri; kendi yuvasındaki her kare +%20)

| Parça | Şekil | Ne ekler | Gri değeri |
|---|---|---|---|
| Kalkan | Çubuk (2) | Kalkan | +500 |
| Motor | Çubuk (2) | Hız | +60 |
| Zırh | Tek kare | Can ve can yenileme | +180 can, +15 can/sn |
| Gövde Plakası | ızgaraya takılmaz | kilitli bir kareyi açar | — |

**Örnek yapılar**

| Bağlantı | Sonuç |
|---|---|
| Lazer + Çoğaltıcı + Sektirici | seçtiğin hedefe iki ışın; her vuruş sekerek yanındakilere yayılır |
| Mayın + Çoğaltıcı + Patlatıcı + Genişletici | arkanda mayın halısı; peşinden gelen grup buharlaşır |
| Lazer ile Roket'in arasında tek Hızlandırıcı | tek taş iki silahı birden hızlandırır |
| Roket + Hasar Tetikleyici | vuruldukça Roket kendiliğinden karşılık verir |
| Lazer'in yanında Nişangâh, Roket'in yanında Kritik Tetikleyici | Lazer kritik vurdukça Roket kendiliğinden fırlar |
| Kalkan ile Lazer'in arasında Yükseltici | ikisi de bir renk yukarı |
| Çoğaltıcı, Bağlayıcı, Lazer yan yana | Çoğaltıcı Lazer'e uzaktan bağlanır; Lazer'in yanında yer açılır |

**Nadirlik:** bütün parçalar renk alır.

| Renk | Silah hasarı, destek etkisi, gövde değeri |
|---|---|
| Gri | ×1 |
| Yeşil | ×1,5 |
| Mavi | ×2 |
| Mor | ×3 |
| Turuncu | ×4 |

- **Ekranda nadirlik adı yazmaz.** "Sıradan, İyi, Nadir, Destansı, Efsanevi" yok. Rengi ve
  köşedeki çentik sayısı (renk körleri için: Gri 0 … Turuncu 4) yeter.
- Parçanın adı sadece adıdır, rengiyle yazılır: "Lazer", "Çoğaltıcı".
- Şekil renkle değişmez.

**Ne sıklıkla düşer**
- Sınıf payları: silah ~%10, destek ~%55, gövde ~%35 (oyuncu kararı: silahlar seyrek; eskiden 28/46/26).
- Kutu çok seyrek düşer; eli boş dönmek olağan: Elit ~%10, yaratık istasyonu ~%6, boss ~%25, Gezgin ve Avcı ~%0,3.
- Gövde Plakası: Elit'ten ~%1,5, yaratık istasyonundan ~%2, boss'tan ~%4.
- Otomatik Ateşleyici çok nadir (yukarıda).

**Path of Exile'dan aldıklarımız ve almadıklarımız**
- **Aldık:** yetenek + destek, bağlantı, tetikleyiciler, kritik vuruş, "bunu buna bağlarsam ne olur"
  merakı, büyük bağlantı kovalamacası, zamanla çok sayıda destek.
- **Almadık:** soket renkleri, mana, etiket yazıları (bağlanıp bağlanmadığını ışık gösterir), taş
  seviyesi. Taş seviyesinin yerine renk ve birleştirme var.

**Başlangıç gemisi:** Gemi 1. Gri Lazer (Boşluk), Gri Roket (Q), 2 Gri Kalkan, 2 Gri Motor, 2 Gri Zırh.
Kalkan ve Motorlar kendi yuvasında; silahlar ve Zırhlar düz karelerde. Lazer ile Roket'in yanındaki
boş kareler ilk desteklerin yeri.

**Hangarda** (seferler arasında):
- parça tak, çıkar, taşı, yer değiştir, döndür (R)
- parça sat (Kredi)
- **birleştir:** aynı ad ve renkten 3 parça + Kredi → bir renk üstü
- Gövde Plakası ile kilitli kare aç
- gemi al

## 4. Bir sistemde ne olur: av

- Sistem prosedürel: yıldız, gezegenler, yörüngeler. **Çökmez.**
- **Düşmanlar sistemde yaşar.** Sistem açılınca gruplar haritaya dağılır ve kendi yerlerinin
  çevresinde yavaşça dolaşır. Gemilerin etrafında doğmazlar.
- **Radar:** düşmanlar sadece radar menzilinde (1.400 br) görünür, hem ekranda hem mini haritada.
  Ekibin radarı ortaktır. Yaratık istasyonları, istasyon, boss ve taşıma gemisi hep görünür. Düşman bulmak için uçarsın.
- **Huylar** (DarkOrbit gibi):

| Huy | Ne zaman saldırır | Görünüş |
|---|---|---|
| Pasif | sadece vurulunca | adı beyaz · mini haritada sarı nokta |
| Saldırgan | 350 br'ye yaklaşınca (ekranda görünürken) | adı kırmızı · mini haritada kırmızı nokta |

- **Çevredekiler:** bir düşmana vurursan 500 br içindeki bütün düşmanlar da sana saldırır.
  Saldırmadan önce grubun büyüklüğüne bak.
- **Vazgeçmek:** düşmanlar senden yavaştır (hızının ~2/3'ü). Uzaklaşırsan bir süre kovalar, sonra
  yerine döner ve canı dolar. Boss hariç her kavgadan kaçılabilir.
- **Yeniden doğma:** bir grup tamamen ölünce 25-40 sn sonra haritanın başka bir yerinde, hiçbir
  geminin radarında olmayan bir noktada yeni bir grup belirir. Harita boşalmaz, kalabalıklaşmaz da.
- Düşmanlar DarkOrbit gibi **ateş eder:** dolanır, menzilden vurur. Koşup çarpan düşman (Bombacı) Bölge 4'te gelir.

**Düşmanlar (Bölge 1)**

| Düşman | Huy | Ne zaman | Not |
|---|---|---|---|
| Gezgin | pasif | ilk | küçük; 1-3'lü gruplar |
| Avcı | saldırgan | seviye 2'den | küçük ama sert; gruplara karışır |
| Elit | pasif; yanında 2 Gezgin | seviye 2'den (sistemde 1; seviye 4'ten 2) | büyük, çok canlı, parça düşürür |
| Boss | saldırgan | çubuk dolunca | kırmızı alanlar, yanına grup çağırır |

Her Bölge yeni bir özel düşman ekler (Bölüm 8).

**Kalabalık eğrisi** (aynı anda haritada, tek oyuncu)

| Seviye | Grup sayısı | Grup büyüklüğü | Toplam (yaklaşık) |
|---|---|---|---|
| 1 | 6 | 1-2 | 9 |
| 5 (Bölge 1 sonu) | 8 | 2-4 | 24 |
| 10 (Bölge 2 sonu) | 11 | 3-6 | 50 |
| 15 | 13 | 4-8 | 80 |
| 20 | 16 | 5-10 | 120 |
| 25 (Bölge 5 sonu) | 18 | 7-14 | 180 |

Eski hâli: seviye 1'de 30-60, seviye 5'te 250-500 Sürü, hepsi gemilerin etrafında doğuyordu.

- **Yaratık istasyonları** (kodda `enkaz`, eski yataklar): yaklaşınca savunucular uyanır ve saldırır.
  Seviye 1'de 2 savunucu, her seviyede +1 (en çok 8); seviye 3'ten bir de Elit. Hepsini kesince
  istasyon temizlenir: Kredi düşer, bazen bir kutu.
- **Boss çubuğu:** ekranın üstündeki tek çubuk, **"Boss geliyor %60"**. **Zamanla dolmaz.** Her
  temizlenen yaratık istasyonu %100 ÷ istasyon sayısı doldurur (3 istasyon: her biri %33). Kesilen
  düşmanlar da az doldurur: Gezgin %1, Avcı %2, Elit %5. Öğreticinin ilk sistemi 4 puanla dolar.
- **Boss:** çubuk dolunca 10 saniye uyarı verilir, sonra boss gelir.
  - Saldırıları önce yerde kırmızı alan olarak görünür (1,5 sn), sonra vurur.
  - Yanına küçük bir grup çağırır (seviye 1'de 2 Gezgin).
- **Boss ganimeti:** kart seçimi yok, **ne düşerse o.** Boss ölünce Kredi ve (yarı yarıya) bir
  parça yere saçılır. 8 saniye toplarsın, sonra yıldız haritası açılır. Bazen eli boş dönersin.
- Bir sistem 4-6 dakika sürer.

## 5. Yıldız haritası

- Sefer başında bütün harita görünür (Slay the Spire gibi). 3-6 sütun var, her düğüm bir sistem; sonda **Final** var.
- Her sistemin üstünde **seviyesi** yazar ve gücüne göre renklenir:
  - **yeşil:** kolay
  - **sarı:** denk
  - **kırmızı:** zor
- İlerledikçe seviye artar, ganimet iyileşir.

| Düğüm | Ne |
|---|---|
| Savaş | normal sistem |
| Elit | 3-4 Elit; ganimet bir renk yukarı kayar |
| İstasyon | savaş yok; tüccar 3 parça satar, birleştirme yapılır |
| Final | büyük boss; ardından taşıma gemisi kendiliğinden gelir |

Bazı sistemlerin bir **özelliği** olur (eski değiştiriciler). Düğümün üstünde simge ve tek satır görünür:
- Nebula: radar kısa (900 br).
- Ölü Yıldız: karanlık.
- Enkaz Tarlası: kayalar.
- İyon Fırtınası: kalkanlar düşer.
- Sıcak Çekirdek: ganimet +%40, grup sayısı +%50.

**Oylama** her boss'tan sonra yapılır:
- Seçenekler: bağlı sıradaki sistemler ve **Eve dön**.
- Süre ilk oy verilince başlar ve 15 saniye sürer. O ana kadar acele yok, parça takabilirsin.
- En çok oy alan kazanır. **Eşitlikte, eşit olanlar arasından rastgele** seçilir.
- Oy vermeyen sayılmaz. Tek başınaysan oylama olmaz, sen seçersin.

## 6. Eve dönüş: taşıma gemisi

Eski Kovan'ın tek görevi var: **ganimeti eve taşımak.** Post, pip ya da dümen yok.
- "Eve dön" kazanınca, ya da Final boss'undan sonra, taşıma gemisi sisteme sıçrar.
- Sıçrama motoru **60 saniyede** dolar. Bu sürede her 12 saniyede bir, iki yönden saldırgan bir
  dalga gelir: seviye 1'de 2-3, seviye 5'te 4-6 düşman. Siz korursunuz.
- Gemi sıçrarsa sefer **kazanılır**. Gemi patlarsa sefer **kaybedilir**.
- Taşıma gemisinin büyük can çubuğu ekranın üstünde görünür.

## 7. Ölüm: yedek gemiler

- Ekibin ortak **yedek gemi** sayısı 3, her ek oyuncu için +1. Ekranda gemi simgeleriyle görünür.
- Gemin patlarsa 5 saniye sonra sistem girişinde yedek gemiyle doğarsın. Parçaların aynen durur.
- Yedek kalmadıysa sıradaki sisteme kadar izlersin.
- Herkes ölüyse ve yedek kalmadıysa sefer kaybedilir.
- Can ve kalkan her sistemin başında dolar.

## 8. Bölgeler ve uzun vadeli gelişim

- Sefere çıkmadan **Bölge** seçilir, açtıkların arasından. Bölge, haritanın seviye aralığıdır.
- Bir Bölge'nin Final'ini yenip eve dönünce sıradaki açılır.

| Bölge | Sistem seviyesi | Grup büyüklüğü | Yeni düşman | Çoğunlukla düşen | Alınabilen gemi |
|---|---|---|---|---|---|
| 1 | 1-5 | 1-4 | Gezgin, Avcı | Gri | Gemi 1 (34 + 8 kare, başlangıç) |
| 2 | 6-10 | 3-6 | Kalkanlı | Yeşil | Gemi 2 |
| 3 | 11-15 | 4-8 | Topçu (uzaktan vurur) | Mavi | Gemi 3 |
| 4 | 16-20 | 5-10 | Bombacı (koşup patlar) | Mor | Gemi 4 |
| 5 | 21-25 | 7-14 | Elit pilot (oyuncu gibi savaşır) | Turuncu | Gemi 5 |

- Her özel düşman bir yapı sorusu sorar:
  - Kalkanlı → Güçlendirici.
  - Topçu → Motor ve Roket.
  - Bombacı → Mayın ve Yavaşlatıcı.
  - Elit pilot → dengeli bir gemi.
- Gemilerin şekli ve yuvaları farklı: geniş düz alanlı bir avcı (çok silah ve destek), büyük Kalkan
  yuvalı bir kale, çok Motor yuvalı uzun ince bir gemi. Gemi 2-5'in kare sayıları Dilim 10'da kesinleşir.
- Bölge 5'ten sonra **Tehlike** basamakları gelir. Her basamak düşmanı güçlendirir ve ganimeti artırır.

**İlk sefer öğreticidir.** Bölge 1'in ilk seferi kısa ve düz, 3 sistem:

| Sistem | Öğretir |
|---|---|
| 1 | Tıkla-uç, radarda düşman bul, seç, Boşluk ile saldır, Q ile roket, ganimeti topla. Girişin çevresinde 4 tek Gezgin (pasif). 4 puanla küçük bir boss gelir. |
| 2 | 1-2'li gruplar ve ilk Avcı: "Birine vurursan çevresindekiler de gelir." İlk destek düşer (Çoğaltıcı): Lazer'e dokundurunca aynı hedefe ikinci ışın gider. Yaratık istasyonu, boss ganimeti. |
| 3 | Final boss ve taşıma gemisini korumak (2'şer düşmanlık dalgalar). |

## 9. Co-op

- 1-4 kişi oynar, herkesin kendi gemisi var.
- Ganimet herkese ayrı düşer: boss'tan parça düşerse her oyuncuya kendi parçası.
- Yedek gemi, oylama ve radar ortaktır.
- Her ek oyuncu: düşman canı +%40, haritada +1 grup. Tek başına da tam oynanır.

## 10. Performans: web'de yüzlerce düşman

v5'te düşman sayısı çok düştü (seviye 1'de ~9). Bu bölümdeki altyapı yine kalır: Bölge 4-5'te ve
Tehlike basamaklarında sayı yine yüzlere çıkar. GOD penceresindeki "Sürü yağdır" denemesi de sürer.

Kısa cevap: **mümkün, ama kendiliğinden olmaz.** Vampire Survivors'ın ilk sürümü de web
teknolojisiyle (Phaser) yazılmıştı. Bizim için iş üç yerde:

| Yer | Bugün | Kalabalıkla sorun | Çözüm |
|---|---|---|---|
| Çizim (istemci) | her gemi ayrı nesne | yüzlerce çizim çağrısı | aynı türden düşmanlar tek `InstancedMesh` ile çizilir; uzaktakiler sade model; mermi ve patlamalar havuzdan gelir; hasar sayıları tek dokudan |
| Simülasyon (sunucu) | az sayıda düşman | herkes herkese bakarsa iş karesiyle büyür | uzaysal ızgara: yakınlık, çarpışma ve zincir hedefi komşu hücrelerden bulunur; hareket basit |
| Ağ | her 50 ms'de bütün dünya JSON olarak gider | 500 düşmanla saniyede megabaytlar | ikili paket, 16 bit konum, sadece değişenler, **sadece radardakiler**; küçük düşmanlar 10 Hz gider, istemci yumuşatır |

- **Sınırlar:** aynı anda en fazla belirli sayıda düşman ve efekt olur. Yerdeki Kredi parçacıkları birleşir.
- **Yedek plan:** ağ yetmezse küçük düşmanların hareketi istemcilerde tohumdan hesaplanır, sunucu sadece ölümleri onaylar.
- **Hedef** (Dilim 1'de ölçüldü): orta bir dizüstünde 500 düşman ve 1.000 mermi/efektle 60 FPS. Oyuncu başına 100 KB/sn'nin altında ağ.

## 11. Ekranlar ve sözlük

**Ekranlar** (hepsi aynı pencerelerle kurulur, Bölüm 12)
- **Hangar:** Gemi penceresi büyük açık: ızgara, ambar, gemiler. Bölge seçimi, "Sefere çık".
- **Yıldız haritası:** harita ve oylama. Gemi penceresi her an açılır.
- **Sistem:** başlangıçta sadece Durum, Eylem çubuğu, Görev, Hedef, Mini harita ve Ganimet açık.
  Gerisi rıhtımda, bir tık uzakta.
- **Sonuç:** kazandın mı kaybettin mi, eve ne geldi.

**Sözlük:** ekrana çıkabilecek oyun kelimeleri bunlar.

Gemi · Silah · Cihaz · Destek · Tetikleyici · Bağlantı · Yuva · Kalkan · Motor · Zırh · Gövde Plakası ·
Can · Hasar · Kritik · Hız · Radar · Kredi · Hangar · Sefer · Bölge · Sistem · Yaratık istasyonu · Gezgin · Avcı ·
Elit · Boss · Ambar · Yedek gemi · Taşıma gemisi

- Parça adları (Lazer, Roket, Çoğaltıcı, Hızlandırıcı…) ne yaptıklarını söyler.
- Nadirlik adı (Sıradan, İyi, Nadir, Destansı, Efsanevi) ekrana çıkmaz.
- "Sürü" ekrandan kalkar; kodda tür adı olarak kalabilir.
- Pencere adları da sade: Durum, Görev, Hedef, Ekip, Ganimet, Ayarlar.
- Bu listede olmayan kelime ekrana çıkmaz.

## 12. Arayüz: yüzen pencereler

Hedef: **oyunun her anında her şey bir tık uzakta, ekranda ise sadece gerekenler.**
DarkOrbit'teki gibi her panel yüzen bir penceredir: taşınır, simgeye küçülür, istediğin yere
sabitlenir.

**Pencere kuralları**
- Her pencere başlığından tutulup sürüklenir. Ekran kenarlarına ve diğer pencerelere mıknatıs gibi yapışır.
- **Küçültme:** başlığın solundaki **yuvarlak simge** küçültme düğmesidir. Tek tık pencereyi
  rıhtımdaki simgesine indirir. Basılı tutup sürüklersen pencere taşınır, küçülmez. Ayrı küçült düğmesi yok.
- Rıhtımdaki simgeye tıklayınca pencere aynı yerde geri açılır.
- **Raptiye** pencereyi yerine kilitler, yanlışlıkla kaymaz. Sabit pencere de simgeye tıklayınca küçülür.
- Yerleşim kaydedilir; oyuna dönünce her şey bıraktığın yerdedir. Ayarlar'da "Yerleşimi sıfırla" var.
- Arayüz büyüklüğü ayarlanır (%80-%150).
- Her pencerenin bir kısayol tuşu var (G Gemi, M Yıldız haritası, P Ekip, O Ayarlar).
- Pencereler hangarda, yıldız haritasında ve sistemde aynıdır. Bir yerde öğrendiğin her yerde geçerli.

**Rıhtım:** ekranın üst kenarında hep görünen ince şerit. Her pencerenin simgesi oradadır.
- Açık pencerenin simgesi parlak, küçültülmüş olanınki soluk.
- Yeni bir şey olunca simgede nokta yanar. Örneğin yeni parça düşünce Gemi simgesinde.

**Pencereler**

| Pencere | İçinde | Başlangıçta |
|---|---|---|
| Durum | Can, Kalkan, yedek gemiler, Kredi | açık · sol alt |
| Eylem çubuğu | tuşlu silahlar ve cihazlar | açık · alt orta |
| Görev | tek görev satırı ("Boss geliyor %60"); gerekince boss ya da taşıma gemisinin can çubuğu | açık · üst orta |
| Hedef | seçili düşmanın adı, canı ve kalkanı | açık · Görev'in altında |
| Mini harita | radar: menzildeki düşmanlar, ekip, yaratık istasyonları, boss | açık · sağ üst |
| Ganimet | düşen parçalar, renkli satırlar; birkaç saniyede solar | açık · sağ |
| Ekip | ekip arkadaşlarının can ve kalkanı | ekipteysen açık · sol üst |
| Gemi | ızgara, bağlantılar ve ambar; her an açılır, değişiklik hemen geçerli | kapalı |
| Yıldız haritası | sefer haritası ve oylama | kapalı; oylamada kendiliğinden açılır |
| Ayarlar | ses, arayüz büyüklüğü, tuşlar, yerleşimi sıfırla | kapalı |
| GOD | geliştirici test paneli | sadece geliştirmede |

Gemi penceresi savaşta da açılır ama oyun durmaz. Savaşın ortasında ızgarayla uğraşmanın riski sende.

**Gemi penceresi** (onaylanan taslaktaki gibi; simgeler bugünkü gibi kalır)
- **Sol: ızgara.**
  - Yuva kareleri renkli zemindedir: Kalkan mavi, Motor yeşilimsi. Boş yuva karesinde yuvanın
    silik simgesi görünür.
  - Kilitli kareler kesik çizgili, içinde kilit.
  - Her parça **tek çerçevedir:** kareleri birleşik, kenarı renginde çizgi, iç kare çizgileri
    görünmez. İçinde simgesi ve adı yazar; tek karelik parçada sadece simge.
  - Yuva etkisi adın yanında görünür: ▲ güçlendi, ▼ zayıfladı.
  - Destek yuvarlak bir taştır (evrensel altıgen, tetikleyici çift çember). Bağlantı, iki
    parçanın ortak kenarında desteğin renginde kısa bir ışıktır.
- **Sağ: Bağlantılar paneli.** Her silah için tek blok:
  - renkli adı, tuşu, ▲/▼
  - bağlı destekleri
  - sonucu tek satır: "585 hasar · her 1 sn · +1 ışın"
- **İpucu:** bir parçanın üstüne gelince imlecin yanında küçük bir kutu çıkar: adı, ne yaptığı,
  sayıları, yuva etkisi. Pencere ve ambar hiç büyüyüp küçülmez (v6).
- **Altında büyük sayılar:** Can, Kalkan, Hız, Can yenileme.
- **Sağda Ambar çekmecesi** (v6): Gemi penceresine bağlı; dikey sekmesine tıklayınca yana açılır,
  kapanır. Izgara (simgeli karolar) ya da liste görünümü. Aynı ad ve renkten parçalar ×N olarak
  toplanır; uzun olunca kaydırılır. Hangarda ve istasyonda parçaya tıklayınca altta Birleştir ve Sat
  çıkar. Açık/kapalı ve görünüm hatırlanır.
- **Sürükle-bırak:**
  - Ambardan ızgaraya: tak. Izgarada: taşı.
  - Başka bir parçanın üstüne bırakırsan **yer değiştirir:** alttaki parça eline geçer (Path of
    Exile ve Diablo gibi), istediğin yere koyarsın. İki parçanın birden üstüne bırakılamaz.
  - Izgaranın dışına bırakırsan parça ambara gider. Sağ tık da ambara alır.
  - Sürüklerken R ya da sağ tık döndürür. Sürüklerken kareler yeşil/kırmızı yanar, ▲/▼ önizlenir.
  - Gövde Plakası'nı kilitli kareye bırakınca o kare açılır.
- **Hata düzeltmesi (Dilim 6):** imlecin altındaki kare, karelerin gerçek boyutundan hesaplanır;
  ızgara kutusu artık içeriğinden geniş olamaz.

**Eylem çubuğu:** Path of Exile'ın yetenek çubuğu ile DarkOrbit'in eylem çubuğunun birleşimi.
Görünüşü onlara benzer, arkada farklı çalışır: DarkOrbit'te cephane alıp çubuğa koyarsın,
burada çubuk ızgaradan kendiliğinden dolar.
- Izgaradaki her silah ve cihaz çubukta bir kutu olur. Lazerler başta yan yana: seçili olanda
  **Boşluk** yazar, diğerleri soluktur ve tıklayınca seçilir. Diğer silahlar **Q, W, E, R**; cihazlar **1-4**.
- Her kutuda parçanın renginde simgesi, tuşu ve bekleme halkası var. Altında bağlı destek sayısı
  kadar nokta yanar. Tetikleyiciye bağlı silahta küçük şimşek işareti var.
- Q, W, E, R kutuları sürükleyerek yer değiştirir: kutunun hayali imleci izler, bırakılacak kutu parlar.

**Başlangıç yerleşimi** (sistemde)

```
┌─ rıhtım: [Gemi] [Harita] [Ekip] [Ganimet] … [Ayarlar] ────────────────────┐
│ [Ekip]                 [ Görev: Boss geliyor %60 ]          [Mini harita] │
│                          [ Hedef: Gezgin ▓▓▓▓░░ ]                         │
│                                                                           │
│                               (oyun alanı)                      [Ganimet] │
│                                                                           │
│ [Durum: Can · Kalkan · Yedek 3]  [ Boşluk Lazer · Q Roket · W … ]         │
└───────────────────────────────────────────────────────────────────────────┘
```

**Stil yönü**
- **Koyu cam paneller:** koyu lacivert, hafif saydam, ince parlak kenar, **dört köşesi yuvarlak**
  (kesik köşe yok). Düğmeler, çubuk kutuları ve ipucu kartları da yuvarlak köşeli.
- **Renk = anlam:** arayüzün tek bir vurgu rengi var. Nadirlik renkleri sadece nadirlik için,
  kırmızı sadece tehlike için. Can yeşil, kalkan mavi (DarkOrbit gibi). Yuva zeminleri soluk
  tonlardır; parça çerçevesindeki nadirlik rengiyle karışmaz.
- **Yazı tipi:** Türkçe harflerin hepsi (ç ğ ı İ ö ş ü) eksiksiz olmalı. Rakamlar eşit genişlikte
  olmalı ki sayılar titremesin. Başlıklarda köşeli bir bilim kurgu yazı tipi, metin ve sayılarda
  okunaklı bir yazı tipi. Açık lisanslı adaylar: Chakra Petch, Oxanium, Exo 2 (başlık); Inter, Barlow (metin).
- **Simgeler:** tek çizgi kalınlığında, tek stil. Bir parçanın simgesi her yerde aynı: ızgarada, çubukta, ganimette.
- **Renk körlüğü:** nadirlik ayrıca köşedeki çentik sayısıyla görünür (Gri 0 … Turuncu 4).
- **İpucu:** bir parçanın üstüne gelince küçük bir kart çıkar: renkli ad, tek satır etki, sayılar, yuva etkisi. Kart pencereyi itmez.
- **Hareket:** açılma, kapanma ve rıhtıma inme kısa sürer (~150 ms). Savaşta yanıp sönen tek şey tehlikedir.

**Teknik**
- Çerçeve (framework) yok; düz TypeScript + DOM. Tek bir pencere sınıfı sürüklemeyi, yapışmayı,
  küçültmeyi, sabitlemeyi ve kaydetmeyi yapar.
- Yerleşim tarayıcıda saklanır (localStorage). Ekran küçülürse pencereler ekranın içine çekilir.
- Pencereler her karede değil, değer değişince güncellenir. Savaş göstergeleri saniyede en çok ~15 kez yenilenir.
- Arka plan bulanıklığı (blur) WebGL'in üstünde pahalı olabilir; sadece FPS'i düşürmüyorsa kullanılır.
- Yazı tipleri projenin içindedir (`public/fonts`), dışarıdan (CDN) yüklenmez.
- Eski HUD (`hud.ts`, `cokus.css`) Çöküş moduyla birlikte uyur.

## 13. Eski sistemler: kalır, dönüşür, uyur

| Durum | Ne |
|---|---|
| **Kalır** | yıldız sistemi üretimi · avcı uçuşu ve DarkOrbit savaşı · düşman yapay zekâsı · çarpışma · DO görselleri ve efektleri · gök katmanı · sunucu, ağ, tahmin |
| **Dönüşür** | Kovan → taşıma gemisi · Kapı şarjı → taşıma gemisinin 60 saniyesi · yataklar → enkazlar · değiştiriciler → sistem özellikleri · Derinlik → Bölge · dron formasyonları → Dron'a özel destekler · DO cephane çeşitleri → silaha özel destekler · Kancalar → Bölge 5'in Elit pilotu · kayıt → oyuncu başına · GOD paneli → GOD penceresi |
| **Uyur** (Çöküş modu; PvP için sonra uyanır) | Çöküş halkası · postlar ve pipler · yaralar · otomatlar · sözleşmeler · Enkaz Modu · cephane 1-4 · konfig (C) · eski HUD ve paneller |
| **Gider** (yerine yenisi geliyor; `cokus-faz3` git etiketinde durur) | 4 kaynak (alaşım, çekirdek, veri, yakıt) · tonaj/güç bütçeli 12 modül |

"Uyur" demek: kod yerinde durur ve Çöküş modunda çalışır, ama yeni mod onu çağırmaz.

## 14. Yapım sırası ve testler

Her dilimin sonunda bir soru var. Cevap "hayır"sa sonraki dilime geçmeyiz.

| Dilim | Ne | Test |
|---|---|---|
| 0 | git yedeği ✅ · mod anahtarı (Çöküş uyur, yeni mod başlar) | — |
| 1 ✅ | **Performans denemesi:** 500 Sürü, ikili paket, `InstancedMesh`, uzaysal ızgara | 60 FPS ve ağ hedefi tutuyor mu? |
| 2 ✅ | **Arayüz temeli:** stil → pencere sistemi (sürükle, yapıştır, küçült, sabitle, kaydet) → rıhtım → Durum, Görev, Hedef, Mini harita, Eylem çubuğu | İlk kez gören biri pencereleri bulup açıyor, taşıyor, küçültüyor mu? |
| 3 ✅ | **Tek sistem:** Sürü ve Elit, enkaz, boss çubuğu, kırmızı alanlı boss, boss sandığı. Lazer, Roket, Mayın ile Çoklu, Zincir, Patlama, Hızlı. Gemi penceresinde bağlantılı ızgara, kayıt. | Bir sistem daha oynamak istiyor muyum? → **Evet, ama çok kalabalık ve hızlı.** |
| 4 ✅ | **Sefer:** düz harita (3 sistem), ambar, yedek gemi, taşıma gemisiyle eve dönüş | "Eve mi dönelim, devam mı?" diye düşünüyor muyum? |
| 5 ✅ | Dallanan harita, Elit / İstasyon / Final düğümleri, oylama, birleştirme | Her seferin kendine özgü bir hikâyesi var mı? |
| 6 ✅ | **Hızlı düzeltmeler:** ızgarada tıklama kayması, dışarı sürükleyip çıkarma, parçanın üstüne bırakınca yer değiştirme; dört köşe yuvarlak; simgeyle küçültme; nadirlik adları kalkar; yeni Türkçe adlar | Parça takıp çıkarmak rahat mı? |
| 7 ✅ | **Av:** düşman sistemde yaşar, kalabalık eğrisi, pasif ve saldırgan huylar, çevredekiler, vazgeçme, radar (ağ süzgeci ve mini harita), Gezgin ve Avcı ateş eder, bütün can-hız-hasar sayıları (Bölüm 16), puanlı boss çubuğu, yeni öğretici, tahliye dalgaları | Düşman arıyor musun? Kime saldıracağını seçmek keyifli mi? Hız iyi mi? |
| 8 ✅ | **Gemi:** büyük Gemi 1, yuvalar, kilitli kareler ve Gövde Plakası, yeni parça değerleri. Gemi penceresi taslaktaki gibi: çerçeveli parçalar, kenar ışıkları, Bağlantılar paneli, karo ambar | Bir parçaya bakınca ne yaptığını anlıyor musun? Motoru da takmaya değer buluyor musun? |
| 9 ✅ | **Beceriler:** her silah bir tuşta (Boşluk, Q, W, E, R), kendiliğinden ateş yok, kritik vuruş, Nişangâh, Hasar ve Kritik Tetikleyici, Otomatik Ateşleyici | Silahları kendin kullanmak keyifli mi? Tetikleyici kurmak istiyor musun? |
| v6 ✅ | **İkinci test notları** (12 not, en üstteki ikinci tablo): ipucu kutusu, ambar çekmecesi, 2 karelik Kalkan, gövdesiz gemi, kare başına yuva, can yenileme, tek hedefli Lazer, beceri efektleri, sürüklenen Q-R, lazer seçimi, istasyonla dolan boss çubuğu, kartsız boss ganimeti | Gemi penceresi artık rahat mı? Boss çubuğunu doldurmak için istasyon temizlemek keyifli mi? |
| 10 | Bölge 2-5, özel düşmanlar, gemiler, yeni silahlar, silaha özel ve evrensel destekler, cihazlar, sistem özellikleri (eski Dilim 6) | Bir hafta sonra hâlâ açıyor muyum? |
| v7 | **Galaksi** (Bölüm 17): G1 üretici + galaksi haritası → G2 çok dünyalı sunucu, sıçrama, han döngüsü → G3-G5 | Bölüm 17'deki sorular |
| Sonra | Tehlike basamakları, ~100 destek, Çöküş modu (PvP) ve güç bandı eşleştirmesi, sezonlar, sohbet penceresi | |

**Dilim 6-9 için notlar**
- Dilim 6-9 tek seferde yapılabilir; oyuncu sonunda test eder.
- Her dilimde öz denetim (`kontrol.ts`) genişler:
  - pasif düşman vurulmadan saldırmaz; saldırgan 350 br'de fark eder
  - vurulan düşmanın 500 br çevresindekiler katılır
  - vazgeçen düşman yerine dönüp canını doldurur
  - radar dışındaki düşman pakete girmez
  - seviye 1'de haritada en çok ~12 düşman
  - yuva ▲/▼ değerleri, yer değiştirme, Gövde Plakası
  - tetikleyiciler beklemeye uyar; Otomatik Ateşleyici pasif düşmana ateş etmez
- Kayıtlar: yeni gemi şekli eski yerleşimleri bozar; sığmayan parçalar ambara düşer (kayıt onarımı
  bunu zaten yapıyor). Test kayıtları silinir.

### Yapılanlar (2026-12-06)

Dilim 1-5 tek seferde yapıldı ve oyuncu test etti (notlar en üstte).
Dilim 6-9 tek seferde yapıldı; oyuncu testi bekliyor. Tarayıcıda hangarda denendi: Gemi penceresi
(sürükle, yer değiştir, dışarı at, Gövde Plakası, yuva ▲/▼), Eylem çubuğu (sıra değiştirme,
tetik rozetleri), Boşluk aç/kapa, Q roketi, kritik sayı, pasif/kızgın etiketler, mini harita radarı.
Eski kayıtlar yeni gemiye taşınır: parçalar ve Kredi kalır, başlangıç yerleşimi en iyi parçalardan kurulur.

- **Çalıştırma:** `npm --prefix server run dev` (yeni mod ws :3003, Orbital ve eski Çöküş ile aynı süreç)
  ve `npm run dev` → `http://localhost:3000/cokus.html`. Eski mod: `?mod=cokus`. GOD penceresi: F2.
  Ayrı bir oyun sunucusuna bağlanmak için `?oyunport=4003` (açık oyunu bozmadan test).
- **Kod:** sim `shared/oyun/` (sunucu otoriteli, 20 Hz), sunucu `server/src/OyunServer.ts`,
  istemci `src/oyun/` (sahne, tahmin, yazılar, pencereler). Kayıtlar `data/oyun/<id>.json` (git dışı).
- **Öz denetim:** `cd server && npx tsx ../shared/oyun/kontrol.ts` (6485 denetim; 500 düşman
  tick ort. ~2 ms / 50 ms bütçe; ağ ~46 KB/s küçük düşman + ~24 KB/s durum).
- **İstemci ölçümü:** 500 Sürü'de ~51 çizim çağrısı, kare başına CPU < 1 ms.
- **Bilinen eksikler:** GOD "Ölümsüz" sonraki sisteme taşınmıyor (her sistemde yeni gemi);
  öğretici sefer kazanılana kadar tekrarlanır (bilerek); sesler yok; DarkOrbit görselleri
  yalnızca yerelde, yoksa basit yedek çizimler görünür.
- **v6 (ikinci test notları):** tarayıcıda ayrı bir test sunucusunda (`?oyunport=`) denendi: ipucu
  kutusu (pencere oynamıyor), ambar çekmecesi ve liste görünümü, 2 karelik Kalkan, Motorsuz gemi ve
  Kalkansız 0 kalkan, iki lazer arasında tıklayarak seçim, Q → E sürükleme, zamanla dolmayan çubuk,
  boss'a lazer + roket, kartsız boss ganimeti. Öz denetim 6485.
- **Dilim 6-9 eksikleri:** tam sefer tarayıcıda oynanmadı (yalnızca hangar + öz denetim);
  parça kartı Ayarlayıcı payını göstermiyor; Hedef penceresinde küçük düşman canı tahmini;
  kamera yakınlığı 200'de küçük pencerede silah menzilinden az alan görünüyor (yakınlık kuralı gereği
  dokunulmadı).

## 15. Eğlenceli olmazsa: ucuzdan pahalıya kollar

1. **Savaş hissi:** vuruş sesi, patlama, ekran sarsıntısı, hasar sayıları, düşman davranışları.
2. **Kalabalık ve tempo:** grup sayısı ve büyüklüğü (Bölüm 4 eğrisi), hızlar, beklemeler.
3. **Ödül temposu:** parça sıklığı, renk dağılımı, turuncunun ne kadar nadir olduğu.
4. **Destek gücü:** daha çılgın kombinasyonlar; yuva etkisinin büyüklüğü.
5. **Güç kuralı:** "her şey kalıcı" ↔ "her şey sıfırlanır". Sadece bir kural değişikliği.
6. **Oynanış:** atılma (dash) gibi beceri isteyen bir hareket. En pahalısı, en sona kalır.

## 16. Sayılar (v5 başlangıç tahmini, v6 düzeltmeleriyle)

Hepsi `shared/oyun/denge.ts` ve `parca.ts` içinde; oynayarak ayarlanır.

**Hız** (br/sn)

| | Eski | Yeni |
|---|---|---|
| Gemi 1 temel hız | 200 | 140 → v6: 0 (hız sadece Motor'dan) |
| Başlangıç gemisi (2 Motor, yuvasında) | 240 | 170 → v6: 168 |
| Gezgin (eski Sürü) | 150 | 100 |
| Avcı | — | 115 |
| Elit | 125 | 90 |
| Boss | 95 | 75 |
| Lazer ışını | 1.500 | 1.200 |
| Roket | 680 | 500 |
| Düşman ateşi | 1.100 | 850 |

Kural: düşman en çok oyuncunun ~2/3'ü hızındadır; kaçmak hep mümkün (boss hariç).

**Oyuncu** (Gri parçalar, seviye 1)

| | Eski | Yeni |
|---|---|---|
| Gemi temel Can / Kalkan | 3.000 / 1.000 | 2.500 / 800 → v6: 2.500 / 0 |
| Başlangıç gemisi Can / Kalkan | 3.640 / 1.650 | 2.860 / 1.400 (v6: 2 Kalkan ile) |
| Can yenileme | yok | v6: Zırh başına 15 can/sn (başlangıç 30), 4 sn hasar almayınca |
| Lazer | 220 hasar, 0,55 sn | 390 hasar, 1 sn |
| Roket | 1.300 hasar, 4 sn | 1.500 hasar, 5 sn |
| Mayın | 650, 2,2 sn, kendiliğinden | 1.050, 6 sn, tuşla |
| Yıldırım | 320, 1,3 sn, kendiliğinden | 450, 4 sn, tuşla |
| Şok Dalgası | 420, 2,8 sn, kendiliğinden | 680, 7 sn, tuşla |
| Dron | 110 / 0,7 sn, sürekli | 180 / sn, 10 sn açık, 20 sn bekleme |
| Kalkan / Motor / Zırh parçası | 650 / 20 / 320 | 400 / 10 / 180 → v6: 500 / 60 / 180 (+15 can/sn) |
| Yuva etkisi | — | +%50 / −%50 → v6: kare başına +%20 / −%20 |
| Kritik | yok | %5 şans, 2 kat hasar |

Silahların yuvası olmadığı için silah değerleri, eski plandaki "yuvasında" değerleridir (×1,5).

**Düşmanlar** (seviye 1, tek oyuncu)

| Düşman | Can | Hasar / bekleme | Menzil / dolanma | Kredi | Boss puanı |
|---|---|---|---|---|---|
| Gezgin | 1.100 (eski Sürü 200) | 60 / 1,6 sn | 235 / 160 | 2,5 | 1 |
| Avcı | 2.000 | 90 / 1,4 sn | 270 / 180 | 4 | 2 |
| Elit | 3.000 (eskiden 9.000) | 180 / 1,5 sn | 325 / 205 | 15 + bazen parça | 5 |
| Boss | 15.000 (eskiden 45.000) | 200 / 1,6 sn + kırmızı alanlar | 380 / 235 | 65 (Final ×2) | — |

- Başlangıç gemisiyle: Gezgin ~3 lazer atışında (~3 sn) ölür; Elit ~5-8 sn; boss ~20-40 sn.
- Menzil ve dolanma mesafesi (son ayar): herkes ~%10 daha yakından vurur.
- Tek bir Gezgin seni ~2 dakikada indirir, 3'lü bir grup ~40 saniyede. Başlangıç kolay, zorluk yavaş artar.
- **Seviye büyümesi:** düşman canı ×1,15, hasarı ×1,07 her seviyede (eskiden ×1,24 ve ×1,12).
- **Ekip:** her ek oyuncu düşman canını +%40 artırır, haritaya +1 grup ekler.

**Kredi ve ganimet** (seviye 1; her seviye +%30 Kredi)
- Gezgin 2,5, Avcı 4, Elit 15, yaratık istasyonu 32, boss 65 (oyuncu: Kredi kazancı 10 kat az).
  Bir sistem ~250 Kredi getirir. Fiyatlar aynı kaldı (alış, satış, birleştirme): Kredi artık değerli.
- Parça (herkese ayrı): Elit %10, yaratık istasyonu %6, boss %25, Gezgin ve Avcı %0,3
  (v5'te Elit ve istasyon her zaman, boss 3'ten 1, küçükler %3; v6'da bunun yarısından fazlası).
- Sınıf payları: silah %10, destek %55, gövde %35. Gövde Plakası ayrı zar (Elit %1,5, yaratık istasyonu %2, boss %4).

**Radar ve davranış**
- Radar 1.400 br (Nebula 900). Saldırgan fark etme 350 br. Çevredekiler 500 br.
- Vazgeçme: hedef 1.000 br'den uzakta 4 sn kalırsa ya da düşman yerinden 1.800 br uzaklaşırsa.
- Dolaşma: yerinin 250 br çevresinde, hızının %30'uyla.
- Yeniden doğma: 25-40 sn sonra, bütün gemilerden en az 1.500 br uzakta.

**Boss çubuğu ve tahliye**
- v6: zamanla dolmaz. Yaratık istasyonu %100 ÷ istasyon sayısı (3 istasyon: %33); Gezgin %1, Avcı %2, Elit %5.
  Öğreticinin ilk sistemi 4 puan. (Eskiden: 10 + 2 × (seviye − 1) puan, zaman 6 dakikada doldururdu.)
- Boss ölünce düşenleri toplamak için 8 sn (eskiden sandık + 20 sn).
- Tahliye: 12 sn'de bir, iki yönden dalga; seviye 1'de 2-3, seviye 5'te 4-6 düşman.

## 17. Galaksi (v7)

Kullanıcıyla konuşularak netleşti (2026-12-07/08). Zindan hissi yok: düğüm sırası kalkar, galaksi serbestçe gezilir.

**Temel**
- **Tek, ortak bir galaksi:** herkes aynı haritada. Biçimi Samanyolu: ortada bir çubuk, iki ana kol, aralarda kesik kesik küçük kollar.
- **Sistemler saklanmaz, hesaplanır.** Her sistemin bir adresi var (ör. `DK-37-12`: sektör, hücre, sıra). Yıldızı ve gezegenleri bu adresten çıkar; her bilgisayarda aynıdır. Yaratıklar ve ganimet her girişte yeniden zarlanır.
- **Elle yapılan sistemler** bir listede durur: şimdilik kervansaraylar (hanlar), ileride hikâye sistemleri. İstasyon yalnızca bunlarda olur; üretici kodu değişse bile kayıtlar bozulmaz.
- **Boşalan yer kapanır:** sunucu yalnız içinde oyuncu olan yerleri çalıştırır. Son oyuncu çıkınca (~1 dk bekleyip) her şey sıfırlanır. Kalıcı olanlar: oyuncu kayıtları ve galaksi düzeyindeki küçük bilgiler (Çöküş'ün ilerleyişi, ilk keşfeden).

**Yerleşim** (kullanıcının Samanyolu çizimi)
- **Kervan Yolu (beyaz):** bir ana kol boyunca, galaksinin dış ucundan çubuğun ucuna kadar sarmal çizen tek yol. Hanlar bu yolun üstünde, yaklaşık bir depoluk yol arayla; dizi gibi durmasınlar diye aralıkları ve yana kaymaları rastgele (yol hanların içinden kıvrılarak geçer).
- **Galaksi düz bir tabak değil:** yıldızlar öbek öbek, kollar kopuk kopuk, disk kalınca ve dış kenarı hafif bükük.
- **Yabani kol (yeşil):** öbür ana kol. Daha güçlü yaratıklar, daha zengin ganimet, özel sistemler; çalışan han yok.
- **Küçük kollar (mavi):** kesik kesik, hansız.
- **Tehlike = merkeze yakınlık + yoldan uzaklık.** Yolun dış ucu en kolay; içe doğru zorlaşır; yoldan uzaklaştıkça da zorlaşır. Bu, konumdan hesaplanır, saklanmaz.
- **Ganimet de yoldan uzaklaştıkça zenginleşir;** yoksa herkes yolda kalır ve oyun koridora döner.
- **Kollar arası boşluklar boş değil, seyrek:** sıçramalar uzar, yakıt hesabı önem kazanır. İki kıvrım arasından geçmek kısa ama tehlikeli bir kestirmedir.

**Hikâye (a):** Çöküş galaksinin merkezinden yayılıyor. İçteki hanlar düşmüş. Düşen hanları birer birer geri almak hem hikâyenin hem online'daki ortak amacın omurgası.

**Döngü** (sefer kalkar)
- Handan ayrılırsın, istediğin yere gidersin. Herhangi bir hana yanaşınca ambarın güvende.
- Ölürsen son yanaştığın handa doğarsın; ambardakiler gider.
- Herkes serbest sıçrar; tayfadan biri "takip et" derse liderle birlikte sıçrar. Aynı yerdeki herkes aynı dünyadadır.

**Ölçek** (ilk ayar; hepsi tek sayı)
- Galaksi yarıçapı 50.000 ışık yılı; 500 ışık yıllık hücreler; 64.407 sistem (~0,3 sn'de hesaplanır).
- Sıçrama menzili 1.000 ışık yılı. Kervan Yolu dıştan içe 183 sıçrama, iki han arası ortalama 8 sıçrama (öz denetim her seferinde yürüyüp ölçer).

**Galaksi haritası (H)** — Elite'in haritası ve ilk taslak örnek alındı (kullanıcı, 2026-12-09)
- Uzaktan resim gibi: renkli ışıma (sıcak çekirdek, mor Çöküş, mavi kollar, pembe doğum bulutları), kolların iç kenarında toz şeritleri, seyrek keskin yıldızlar, ortada "Çöküş" yazısı.
- Yaklaştıkça ışıma ve toz söner; bütün yıldızlar kendi renginde belirir, parlaklar ışın saçar. Yıldızlardan galaksi düzlemine ince çizgiler iner (yukarıda mı aşağıda mı), düzlemde sektör ve hücre ızgarası.
- Arkada uzak galaksiler ve yıldızlar. Harita yalnızca görüntü değişince çizilir; ilk açılış ~0,4 sn.

**Sıçrama ve hanlar** (G2, 2026-12-09; kullanıcı "a" yolunu seçti: haritadan seç, Sıçra, 5 sn hazırlan)
- Galaksi haritasında (H) bir sisteme ya da hana tıkla: yeşil rota çizilir. Bir sıçrama en çok 1.000 ışık yılı; uzak hedefe birkaç sıçramalık rota çıkar (en kısaya yakın, ~60 ms'de bulunur). Çevresinde 1.000 ışık yılı içinde yıldız olmayan 871 sisteme yol yoktur.
- **Sıçra** ya da **J:** gemi 5 sn hazırlanır; bu sırada ateş edilmez, çevresinde daralan mavi halkayı ekip de görür. Tekrar J: hazırlık kesilir. Her J rotada sıradaki sisteme sıçrar.
- **Işık hızı:** hazırlığın son 1,6 sn'sinde yıldızlar çizgiye döner, kalkışta beyaz parlama, 3,5 sn tünel (ucunda varılacak sistemin yıldızı, kendi renginde), varışta parlama ve halka. Elite'in hiperuzayı üstten kameraya uyarlandı: gemi ekrana doğru dalar. Tek tam ekran çizim; 120 FPS'te fark edilmedi.
- Yolculukta gemi hiçbir yerde değildir, vurulamaz. Varılan sistemin yıldızı haritadakiyle aynı türdendir.
- **Hanlar barışçıl:** düşman yok, ateş edilmez. Açık bir hana varmak yanaşmak sayılır: ambar kaydedilir, tüccar açılır.
- **Risk:** handan ayrılınca kayıt yedeklenir. Ölürsen 5 sn sonra son yanaştığın handa doğarsın; yedeğe dönülür (o arada bulunan parçalar gider), o arada kazanılan Kredinin yarısı kalır.
- Han dışında düşman seviyesi tehlikeden gelir: tehlike 1 → seviye 1, tehlike 5 → seviye 21. Boss ve yaratık istasyonları aynen.
- **Bağlantı koparsa:** handaysan çıkarsın; dışarıdaysan gemin olduğu yerde kalır ve geri gelince oradasın (yer 1 dk boş kalırsa kapanır, dönünce yeni bir dünya açılır); yolculuktaysan varırsın.
- Yeni oyuncular ve eski kayıtlar Sultanhanı'nda başlar; gemi ve parçalar kalır. Sefer akışı (hangar, oylama, taşıma gemisi, yedek gemiler) uyuyor, silinmedi.
- Rota yalnız oyuncunun ekranında tutulur; sayfa yenilenirse yeniden seçilir.

**Pilotlar ve Takip et** (G2-3, 2026-12-09)
- Sunucu saniyede bir çevrimiçi pilotları (kim, nerede, kimi takip ediyor) herkese yollar. Galaksi haritasında pilot işaretleri; Ekip penceresinde başka yerdekiler ve yerleri (tıkla: rota ya da sistem haritası).
- **Takip et:** lider hazırlanınca aynı yerdeki takipçiler (zincir de: A → B → C) birlikte hazırlanır, keserse keser. Takip edilen başka sistemdeyse rota oraya çizilir; aynı sistemde başka yerdeyse orası seçilir. Lider çıkınca takip biter.

**Sistemin içi, yakıt, ganimet** (G3, 2026-12-09; kullanıcı "rapor vermeden G3'e geç" dedi, kararlar aşağıda)
- **Yerler:** her sistemin bir varış yeri var (hansa han, değilse "Kızıl Dev yakını" gibi yıldız yakını) ve her gezegeni bir yer (`YL-28-2/2` gibi; adları sistem üreticisinden). Her yer kendi dünyası: yaratıklar ve ganimet ayrı zarlanır, tehlike sistemin tehlikesi.
- Galaksiden sıçrayınca hep varış yerine gelinir; başka sistemin gezegenine doğrudan gidilmez. Sistemin içinde **Yıldız haritası (M)**: solda yıldız, sağa doğru gezegenler, kim nerede; bir yere tıkla, **Git (J)**. Hazırlık yine 5 sn, yolculuk 2 sn, yakıt harcanmaz.
- Bulunduğun yerin gövdesi (yıldız ya da gezegen) varışta ekranın kenarında büyük görünür; ortadaki savaşı kapatmaz.
- **Yakıt:** depo 100. Sıçrama her 100 ışık yılı için 1 yakıt (1-10). Açık bir hana yanaşınca depo dolar. Han olmayan sistemin yıldız yakınında saniyede 1 dolar (hazırlanırken dolmaz). Yakıtı yetmeyen hazırlanamaz; takipçinin yetmezse geride kalır ve yerdeki herkes "ad: yakıt yetmiyor" görür.
- Durum penceresinde Yakıt çubuğu. Galaksi haritasında rota deponun yettiği yere kadar yeşil, ötesi turuncu (yoldaki açık hanlarda depo dolmuş sayılır); alt yazı "deponda 100: 10 sıçramaya yeter, turuncu yerde yıldız yakınında dol".
- **Ganimet:** zenginlik = yoldan uzaklık / 6.000 ışık yılı (en çok 1, hanlarda 0). Kredi × (1 + zenginlik); parçalar 5 × zenginlik seviye yukarıdan zarlanır (en uzakta yaklaşık bir renk iyi). Haritada, sistem haritasında ve Görev'de "ganimet ●●●" (1-3 nokta).
- **Ölçüm:** yolda sıçrama ortalama 853 ışık yılı (9 yakıt); iki han arası 8 sıçrama, bir depo yeter. Kollar arası sistemler en yakın handan ~21 sıçrama, yabani kol ~44: oraya bir depoyla gidilmez, yolda yıldız yakınında dolmak gerekir.
- **Yoldan çıkmaya değiyor mu?** Yolda: Kredi ×1, depo handa dolar, tehlike düşük. Uzakta: Kredi ×2, parçalar bir renk iyi; ama tehlike yüksek, han yok (ölürsen son handa doğarsın, bulduğun gider) ve yakıt için yıldız yakınında beklemek gerekir. Öz denetim (aynı boss): Kredi 2.600 → 5.200, parça rengi ortalaması 1,22 → 2,11. Asıl cevap oynayınca.

**Yük ölçümü** (2026-12-08, gerçek oyun koduyla): 8 ayrı sistem, her birinde ~22 yaratık → tick başına 0,35 ms (bütçe 50 ms), oyuncu başına ~6,6 KB/s. 1.000.000 sistemin adı ve konumu 33 ms'de hesaplanır.

**Dilimler**

| Dilim | Ne | Soru |
|---|---|---|
| G1 ✓ | Galaksi üreticisi (`shared/oyun/galaksi.ts`): Samanyolu biçimi, adres kodları, Kervan Yolu, 24 han, tehlike kuralı. Oyunda Galaksi haritası penceresi (H): döndür, yakınlaş, sisteme bak. | Galaksinin biçimi istediğin gibi mi? |
| G2 ✓ | Her yer için ayrı dünya tutan sunucu; handan ayrıl, sıçra, yanaş; ölünce handa doğ; haritada öbür pilotlar ve "Takip et". Sefer akışı uyur. | 8 kişi istediği yere gidip birbirini bulabiliyor mu? |
| G3 ✓ | Sistemin içi: yerler (varış yeri ve gezegenler, Yıldız haritası M), yakıt, yoldan uzaklaştıkça zenginleşen ganimet | Yoldan çıkmaya değiyor mu? |
| G4 | Çöküş cephesi (bölge bölge), keşif ve ilk keşfeden | Ortak bir amaç hissediliyor mu? |
| G5 | Yer türleri tek tek (asteroit kuşağı, yıldız yakını, gaz devi, kara delik…), hikâye sistemleri | |

## Açık konular

- Bütün sayılar başlangıç tahmini, oynayarak ayarlanacak.
- **Karar — Boşluk:** bir bas, hedef ölene kadar ateş. Tekrar bas, ateş durur ama hedef seçili kalır.
  Hedef ölünce başkasına kilitlenmez, ateş etmez.
- **Karar — beceri tuşları:** Q, W, E, R. Cihazlar 1-4'e gelir.
- **Karar — yuvalar:** silahların yuvası yok; yuvalar sadece Kalkan ve Motor için.
- **Karar — silah düşme oranı:** silahlar seyrek (silah 10, destek 55, gövde 35).
- **Adlar:** Sektirici (eski Zincir), Ayarlayıcı (eski Kalite), Bağlayıcı (eski Köprü), Gövde Plakası,
  Gezgin, Avcı; oyuncu beğenmezse değişir.
- Yuva etkisi kare başına %20 mi? Oynayarak.
- Kalabalık bir sistemde Gezgin %1 ile istasyonlar dışında çubuk çok yavaş dolar mı? Oynayarak.
- Gemi 2-5'in şekilleri, yuvaları ve kilitli kareleri Dilim 10'da.
- Silah, cihaz ve desteklerin tam listesi zamanla genişler. Hedef ~100 destek.
- Evrensel desteklerin gücü: bir gemide kaç tane olabilir? Oynayarak bakılacak.
- DarkOrbit'teki gibi savaş ortasında cephane değiştirmek ister miyiz? İstersek silaha özel
  desteklerden biri Eylem çubuğundan seçilebilir olur.
- Yazı tipi, renkler ve simgeler stil panosuyla seçilecek.
- Taşıma gemisinin 60 saniyesi ve yedek gemi sayısı oynayarak ayarlanacak.
