# ÇÖKÜŞ — Tasarım ve Plan

> **Durum (2026-12-09):** Galaksi G1-G3 yapıldı ve oynandı ("oldukça keyifliydi; düzeltilecek ve
> dengelenecek mekanikler var"). Sonra temizlik yapıldı: eski oyunlar, eski Çöküş modu ve hiç
> çalışmayan sefer akışı (hangar, düğüm haritası, oylama, taşıma gemisi, yedek gemi, Bölge, öğretici)
> silindi. Silinmeden önceki hâl `temizlik-oncesi` git etiketinde duruyor.
>
> Bu belge eski `YENIDEN_TASARIM.md`'nin yerine geçer: bugünkü oyunu, ilkeleri, hikâye yolunu
> ve yapım sırasını anlatır. Koddaki `§` atıfları bu belgenin bölümleridir.

**Çalıştırma**
- `npm --prefix server run dev` (oyun sunucusu, ws :3003) ve `npm run dev` → `http://localhost:3000/cokus.html`.
- Açık oyunu bozmadan ayrı bir sunucuyla denemek için: `?oyunport=4003`. GOD penceresi: F2.
- Kod: simülasyon `shared/oyun/` (sunucu otoriteli, 20 Hz), sunucu `server/src/OyunServer.ts`, istemci `src/oyun/`.
  Kayıtlar `data/oyun/<ad>.json` (git dışı).
- Öz denetim: `cd server && npx tsx ../shared/oyun/kontrol.ts`.

---

## 1. İlkeler

Kullanıcının sözleriyle konuşularak konuldu (2026-12-09). Her tasarım kararı bunlara bakar.

1. **Zorluk doğal ve sert sınırlardan gelir:** yakıt deposu, tehlike, mesafe, ölünce bulunanın
   gitmesi. "Seviye 10 gerekir" gibi yapay kapı yok. Bu sınırlar gevşetilmez: oyuncu istediği
   yere durmadan ilerleyememeli.
2. **"Oyunu kolaylaştırıp kolay hikâyede ilerlesinler" mantığı yok.** Bir yer çok zor geliyorsa
   önce daha iyi bir ödül ya da daha açık bir işaret aranır, zorluk düşürülmez.
3. **Path of Exile gibi, Witcher 3 gibi değil:** hayatta kalma, yavaş ama keyifli büyüme, bol
   içerik, bol oynanış. Hikâye arka planda durur; çoğu oyuncu ayrıntısını okumaz. Yalnız kilit
   anlar (merkezdeki kopuş, öbür uca fırlatılma) çarpıcı ve akılda kalıcı olur.
4. **Yavaş ve anlaşılır tempo:** düşman 1'den başlar, düz bir çizgiyle artar. Zorluk düşük başlar,
   yavaşça artar. Kalabalığı biçme hissi geç gelen bir ödüldür, baştan verilmez.
5. **DarkOrbit savaşı ve arayüzü:** tıkla-uç, seç-saldır, yüzen pencereler. Yakınlaştırma 50-350, değişmez.
6. **Sade dil:** jargon ve metinli perk kartı yok. Nadirlik adı yok (renk ve çentik yeter). Parça
   adları gerçek alet adları. Pencerelerin dört köşesi yuvarlak.
7. **Önce kitap, sonra film:** görselleri, arka planları ve animasyonları kullanıcı yapacak
   (yüzlerce, binlerce). Kod, görsel konabilecek her yere bir yer tutucu bırakır (Bölüm 12).
   Karakterler kodla ya da vektörle çizilmez.
8. **Hedef:** DarkOrbit + Elite Dangerous + Path of Exile + Breath of the Wild karması.

## 2. Oyun: tek cümle ve döngü

**Kervan Yolu'nun dış ucundaki Sultanhanı'ndan yola çık. Yakıtını hesaplayarak sistem sistem
sıçra, radarda düşman ara, bulduğunu bir hana yanaşana kadar koru. Güçlendikçe yoldan uzaklaş,
merkeze in.**

```
HAN (güvende) ─ sıçra / sistemin içinde git ─→ YER: av · yaratık istasyonu · boss ─→ … ─→ bir HANA yanaş: bulduğun senin
                                                  └─ ölürsen: son yanaştığın handa doğarsın
```

- **Handan ayrılınca risk başlar.** Bir hana yanaşınca bulduğun her şey senin, depo dolar.
- **Ölürsen** 5 sn sonra son yanaştığın handa doğarsın. Yanaşmadan bulduğun parçalar gider,
  o arada kazandığın Kredi'nin yarısı kalır.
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
- Teker yakınlaştırır (50-350). DarkOrbit görselleri ve efektleri kalır (yalnız yerelde; yoksa yedek çizim).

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
   %20 zayıflatır (▼). Silahların ve Zırh'ın yuvası yok; desteklerin yuvası yok, yuvadan etkilenmez.

Asıl soru Path of Exile'ın "6 bağlantı" kovalamacasının karşılığı: **ana silahının etrafına kaç
destek sığdırabiliyorsun, hem de Kalkan ve Motor yuvalarını boş bırakmadan?**

**Gemiler ve kilitli kareler**
- Her geminin bir şekli, yuvaları ve **kilitli kareleri** var (kesik çizgi). **Gövde Plakası**
  (nadir düşer) kilitli bir kareyi o gemi için kalıcı açar; plaka harcanır.
- Hangi karelerin açılabileceği gemiye göre sabit. Her gemi en çok kendi en büyük hâline büyür.

**Gemi 1** (burun yukarıda): 34 açık, 8 kilitli kare; en büyük hâli 42.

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
- Diğer silahlar **Q, W, E, R**'de ilk boş tuşa oturur; kutular sürüklenerek yer değiştirir.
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

**Nerede ne yapılır**
- Her yerde (savaşta da; oyun durmaz): parça tak, çıkar, taşı, döndür; Gövde Plakası ile kare aç.
- **Yalnız handa:** parça sat, **birleştir** (aynı ad ve renkten 3 parça + Kredi → bir renk üstü), tüccardan al.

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
- Düşmanlar DarkOrbit gibi **ateş eder:** dolanır, menzilden vurur.

| Düşman | Huy | Ne zaman | Not |
|---|---|---|---|
| Gezgin | pasif | ilk | küçük; 1-3'lü gruplar |
| Avcı | saldırgan | seviye 2'den | küçük ama sert; gruplara karışır |
| Elit | pasif; yanında 2 Gezgin | seviye 2'den (yerde 1; seviye 4'ten 2) | büyük, çok canlı, parça düşürür |
| Boss | saldırgan | çubuk dolunca | kırmızı alanlar, yanına grup çağırır |

Yeni özel düşmanlar sonra gelir; her biri bir yapı sorusu sorar (Bölüm 13).

**Kalabalık eğrisi** (aynı anda haritada, tek oyuncu; seviye tehlikeden gelir, Bölüm 5)

| Seviye | Grup sayısı | Grup büyüklüğü | Toplam (yaklaşık) |
|---|---|---|---|
| 1 | 6 | 1-2 | 9 |
| 5 | 8 | 2-4 | 24 |
| 10 | 11 | 3-6 | 50 |
| 15 | 13 | 4-8 | 80 |
| 20 | 16 | 5-10 | 120 |
| 25 | 18 | 7-14 | 180 |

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
- **Kervan Yolu (galaksinin İpek Yolu):** bir ana kol boyunca, dış uçtan çubuğun ucuna sarmal çizen
  tek yol. 24 han bu yolun üstünde, aşağı yukarı bir depoluk arayla. En içteki 6 han (Tuzhisar
  Han'dan içeri) Çöküş'e düşmüş: yanaşılmaz. Açık son han Hatun Han.
- **Yabani kol:** öbür ana kol. Daha güçlü yaratıklar, daha zengin ganimet; çalışan han yok.
- **Küçük kollar:** kesik kesik, hansız. **Kollar arası:** boş değil, seyrek; sıçramalar uzar.
- **Tehlike (1-5) = merkeze yakınlık + yoldan uzaklık.** Yolun dış ucu en kolay. Han dışında
  düşman seviyesi tehlikeden gelir: tehlike 1 → seviye 1 … tehlike 5 → seviye 21.
- **Ganimet yoldan uzaklaştıkça zenginleşir:** zenginlik = yoldan uzaklık / 6.000 ışık yılı (en çok 1,
  hanlarda 0). Kredi × (1 + zenginlik); parçalar 5 × zenginlik seviye yukarıdan zarlanır (en uzakta
  ~bir renk iyi). Haritada ve Görev'de "ganimet ●●●".

**Yerler:** her sistemin bir **varış yeri** var (hansa han, değilse "Kızıl Dev yakını" gibi yıldız
yakını) ve her **gezegeni** bir yer (`YL-28-2/2`). Her yer kendi dünyası; tehlike sistemin tehlikesi.
Sistemin içinde **Yıldız haritası (M):** yere tıkla, **Git (J)**: 5 sn hazırlık, 2 sn yolculuk.

**Sıçrama**
- **Galaksi haritası (H):** sisteme ya da hana tıkla, rota çizilir. Bir sıçrama en çok 1.000 ışık yılı;
  uzak hedefe birkaç sıçramalık rota. Galaksiden sıçrayınca hep varış yerine gelinir.
- **Sıçra ya da J:** 5 sn hazırlık (ateş edilmez, ekip mavi halkayı görür), tekrar J keser. Her J rotada sıradakine sıçrar.
- **Işık hızı:** hazırlığın sonunda yıldızlar çizgiye döner, 3,5 sn tünel, varışta parlama. Yolculukta gemi vurulamaz.
- **Hanlar barışçıl:** düşman yok, ateş edilmez. Açık bir hana varmak yanaşmaktır: kayıt yazılır,
  depo dolar, tüccar açılır, burası doğuş yerin olur.
- **Bağlantı koparsa:** handaysan çıkarsın; dışarıdaysan gemin yerinde kalır, dönünce oradasın; yolculuktaysan varırsın.

**Yakıt** (bugün; İlke 1'e göre sertleşecek, Bölüm 13 H2)
- Depo 100. Sıçrama her 100 ışık yılı için 1 yakıt (1-10). Sistemin içinde yakıt harcanmaz.
- Açık bir hana yanaşınca depo dolar. Han olmayan sistemin yıldız yakınında saniyede 1 dolar.
- Yakıtı yetmeyen hazırlanamaz. Rota deponun yettiği yere kadar yeşil, ötesi turuncu.
- Ölçüm: yolda ortalama sıçrama 853 ışık yılı (9 yakıt); iki han arası ~8 sıçrama, bir depo yeter.
  Kollar arası sistemler en yakın handan ~21, yabani kol ~44 sıçrama.
- **Sorun (oyuncu, 2026-12-09):** "yakıt sistemi yok gibi, istediğim yere sürekli ışınlanabiliyorum."

**Pilotlar ve Takip et:** galaksi haritasında pilot işaretleri; Ekip penceresinde başka yerdekiler.
**Takip et:** lider hazırlanınca aynı yerdeki takipçiler (zincir de) birlikte hazırlanır; yakıtı
yetmeyen geride kalır ve herkes "ad: yakıt yetmiyor" görür.

**Ölçek:** galaksi yarıçapı 50.000 ışık yılı, 500 ışık yıllık hücreler, 64.407 sistem (~0,3 sn'de
hesaplanır). Kervan Yolu dıştan içe 183 sıçrama.

**Galaksi haritası görünüşü** (Elite'in haritası örnek): uzaktan renkli ışıma ve toz şeritleri,
yaklaştıkça yıldızlar kendi renginde; düzlemde sektör ızgarası, yıldızlardan düzleme inen çizgiler.

## 6. Co-op

- Aynı yerdeki herkes aynı dünyadadır; birlikte sıçramak için Takip et.
- **Kredi ortak:** yerdeki her çevrimiçi pilot düşen Kredi'nin tamamını alır.
- **Parça herkese ayrı düşer:** boss'tan parça düşerse her oyuncuya kendi parçası.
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

**Ekranlar:** han (tüccar açık), yer (av), yolculuk (ışık hızı). Hepsi aynı pencerelerle kurulur (Bölüm 9).

**Sözlük:** ekrana çıkabilecek oyun kelimeleri bunlar; listede olmayan kelime ekrana çıkmaz.

Gemi · Silah · Cihaz · Destek · Tetikleyici · Bağlantı · Yuva · Kalkan · Motor · Zırh · Gövde Plakası ·
Can · Hasar · Kritik · Hız · Radar · Kredi · Yakıt · Ambar · Tüccar · Han · Kervan Yolu · Sistem · Yer ·
Sıçrama · Rota · Tehlike · Ganimet · Takip et · Yaratık istasyonu · Gezgin · Avcı · Elit · Boss · Çöküş

- Parça adları (Lazer, Çoğaltıcı, Hızlandırıcı…) ne yaptıklarını söyler. Nadirlik adı çıkmaz.
- "Sürü" ekrana çıkmaz; kodda tür adı olarak kalır.

## 9. Arayüz: yüzen pencereler

Hedef: **her şey bir tık uzakta, ekranda ise sadece gerekenler.** DarkOrbit'teki gibi her panel
yüzen bir penceredir: taşınır, simgeye küçülür, sabitlenir.

**Pencere kuralları**
- Başlığından sürüklenir; ekran kenarlarına ve diğer pencerelere yapışır.
- Başlığın solundaki **yuvarlak simge**: tek tık rıhtıma küçültür, basılı tutup sürükleyince taşır.
- **Raptiye** pencereyi yerine kilitler. Yerleşim kaydedilir; Ayarlar'da "Yerleşimi sıfırla".
- Arayüz büyüklüğü %80-%150. Kısayollar: G Gemi, M Yıldız haritası, H Galaksi haritası, P Ekip, O Ayarlar, F2 GOD.
- **Rıhtım:** üst kenarda ince şerit; açık pencerenin simgesi parlak. Yeni bir şey olunca simgede nokta yanar.

| Pencere | İçinde | Başlangıçta |
|---|---|---|
| Durum | Can, Kalkan, Yakıt, Kredi | açık · sol alt |
| Eylem çubuğu | lazerler, Q-R silahları, bekleme halkaları | açık · alt orta |
| Görev | yer · tehlike · ganimet; tek görev satırı ("Boss geliyor %60", hazırlık, ölüm); rota | açık · üst orta |
| Hedef | seçili düşmanın adı ve canı | açık |
| Mini harita | radar: düşmanlar, ekip, yaratık istasyonları, boss, han | açık · sağ üst |
| Ganimet | düşenler ve Kredi; birkaç saniyede solar | açık · sağ |
| Ekip | ekip arkadaşları, başka yerdekiler, Takip et | biri gelince açılır |
| Gemi | ızgara, bağlantılar, ambar çekmecesi | kapalı |
| Yıldız haritası | bulunduğun sistem: yıldız, han, gezegenler, kim nerede; Git (J) | kapalı |
| Galaksi haritası | galaksi, rota, pilotlar; Sıçra (J) | kapalı |
| Tüccar | handa 3 parça | handa açılır |
| Ayarlar | arayüz büyüklüğü, pilot adı, tuşlar | kapalı |
| GOD | geliştirici test paneli | sadece geliştirmede |

**Gemi penceresi**
- **Sol: ızgara.** Yuva kareleri renkli zeminde; kilitli kareler kesik çizgili. Her parça tek çerçeve
  (kareleri birleşik, simgesi ve adı içinde); yuva etkisi ▲/▼. Destek yuvarlak taş (evrensel altıgen,
  tetikleyici çift çember); bağlantı ortak kenarda desteğin renginde ışık.
- **Sağ: Bağlantılar paneli.** Her silah için: adı, tuşu, bağlı destekleri, sonucu tek satır ("585 hasar · her 1 sn · +1 ışın").
- **İpucu:** parçanın üstüne gelince imlecin yanında küçük kutu. Pencere ve ambar hiç büyüyüp küçülmez.
- **Altta büyük sayılar:** Can, Kalkan, Hız, Can yenileme.
- **Ambar çekmecesi:** sağda, yana açılır; ızgara ya da liste; ×N gruplar. Handa parçaya tıklayınca Birleştir ve Sat.
- **Sürükle-bırak:** başka parçanın üstüne bırakırsan yer değiştirir; dışarı bırakınca ambara gider;
  sürüklerken R ya da sağ tık döndürür; Gövde Plakası'nı kilitli kareye bırakınca kare açılır.

**Stil**
- Koyu cam paneller, ince parlak kenar, **dört köşesi yuvarlak**. Tek vurgu rengi; nadirlik renkleri
  sadece nadirlik için, kırmızı sadece tehlike için. Can yeşil, kalkan mavi.
- Yazı tipi: Türkçe harflerin hepsi eksiksiz, rakamlar eşit genişlikte. Şimdilik sistem yazı tipi;
  açık lisanslı bir yazı tipi projeye konunca (`@font-face`) değişir.
- Simgeler tek çizgi kalınlığında; bir parçanın simgesi her yerde aynı. Nadirlik ayrıca çentikle görünür.
- Hareketler kısa (~150 ms). Savaşta yanıp sönen tek şey tehlikedir.

**Teknik:** çerçeve (framework) yok; düz TypeScript + DOM. Tek pencere sınıfı sürüklemeyi, yapışmayı,
küçültmeyi, sabitlemeyi ve kaydetmeyi yapar. Yerleşim localStorage'da. Göstergeler saniyede en çok ~15 kez yenilenir.

## 10. Sayılar

Hepsi `shared/oyun/denge.ts`, `parca.ts` ve `galaksi.ts` (GK) içinde; oynayarak ayarlanır.

**Hız** (br/sn): başlangıç gemisi 168 (2 Motor yuvasında; geminin kendi hızı 0) · Gezgin 100 ·
Avcı 115 · Elit 90 · Boss 75 · Lazer ışını 1.200 · Roket 500 · düşman ateşi 850.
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
| Yuva etkisi | kare başına +%20 / −%20 |
| Kritik | %5 şans, 2 kat hasar |

**Düşmanlar** (seviye 1, tek oyuncu)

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
- **Galaksi:** sıçrama 1.000 ışık yılı · depo 100 · yakıt her 100 ışık yılı için 1 · yıldız yakınında 1/sn ·
  hazırlık 5 sn · yolculuk 3,5 sn (sistem içi 2 sn) · ölünce doğuş 5 sn · boş yer 60 sn'de kapanır.

## 11. Hikâye: yol (taslak)

Kullanıcı galaksi haritasına yolu çizdi (2026-12-09). Taslak; düzeltmeler H1'de (Bölüm 13).

**Yol**
1. **Dış uç:** yeni pilot Sultanhanı'nda başlar, Çöküş'ten habersiz. Giriş hafif.
2. **İçe doğru:** hikâye Kervan Yolu boyunca sarmal çizerek merkeze iner. Düşmüş hanlar, kararan yol.
3. **Merkez — doruk:** asıl oyunun vurucu anı, **her şeyin koptuğu yer.** Oyuncu galaksinin
   **öbür ucuna fırlatılır.** (Kullanıcının beğendiği an.)
4. **Öbür kol:** hikâye yeni bir yöne evrilir ve öbür ana kol (Yabani kol) boyunca dışa doğru ilerler.

**Kervan Yolu = galaksinin İpek Yolu.** Yol bir zamanlar merkezden geçip bütün galaksiyi kat
ediyordu (haritadaki yeşil kesik çizgi). (Kullanıcının beğendiği fikir.)

**Kurgu taslağı** (değişebilir): Çöküş merkezden yayılıyor; içteki hanlar düşmüş. Merkezde
(Ulu Han) kervanların Çöküş'ü beslediği ortaya çıkar. Öbür kolda yolun ölü ikiz hanlarını yeniden yakarsın.

**Kurallar**
- **Breath of the Wild özgürlüğü:** hikâyeden bağımsız her yere gidilebilir. Ama yol **doğal
  sınırlarla** zordur (yakıt, tehlike, mesafe; İlke 1), "seviye gerekir" kapısıyla değil.
- **Hikâye anları sırayla olur:** merkeze erken varmak hikâyeyi atlatmaz; olaylar hikâye noktaları
  arasında, sırayla yaşanır.
- **Path of Exile yapısı:** 1-5. perdeler merkeze kadar, doruk, 6-10. perdeler öbür kolda. PoE'nin
  6-10. perdeleri gibi tanıdık şeylerin dönüşmüş hâlini görme hissi, ama **geri dönüyormuşuz gibi değil:**
  yeni kol, yeni yerler.
- **Hikâye arka planda** (İlke 3): kısa, sık kesmeyen; kilit anlar çarpıcı.
- Hikâye adımı pilot başınadır; hikâye yerleri tayfaya özel dünyalardır. Haritadaki Çöküş katmanı
  hikâye ilerledikçe açılır. Ortak Çöküş cephesi (herkesin birlikte geri aldığı hanlar) oyun sonuna kalır.
- Sonra: yan görevler, kişiler, gelişim sistemleri.

## 12. Görseller: yer tutucular

"Önce kitabı yazmalıyız, sonra filmi çekeriz." Görselleri kullanıcı yapar; kod yalnız yer açar.

- **Kural:** görsel konabilecek her yerde bir yer tutucu durur: sade bir çerçeve ve ne olacağını
  söyleyen tek satır (ör. "görsel: Sultanhanı dış görünüş"). Dosya klasöre konunca yer tutucunun yerine geçer.
- **Dosya yoksa oyun bozulmaz:** yer tutucu ya da yedek çizim görünür. Yeni bir görsel için kod değişmez, dosya eklenir.
- Karakter, portre ya da sahne kodla ya da vektörle çizilmez.
- **Bugün var olanlar:**
  - Gök cisimleri: `public/assets/models/celestial/` (`star_<tür>.glb`, `planet_<tür>.glb`; klasördeki README).
  - DarkOrbit varlıkları: yalnız yerelde (`public/assets/do/`, git dışı, `tools/do_varlik.py`); her birinin yedeği var.
- **Hikâyeyle gelecek yerler** (H1'de liste çıkar): kişi portreleri, han görünümleri, perde kartları,
  kilit an görüntüleri, arka planlar, arayüz süsleri, animasyonlar.

## 13. Yapım sırası

Her adımın sonunda bir soru var. Cevap "hayır"sa sonrakine geçilmez.

| Adım | Ne | Soru |
|---|---|---|
| G1-G3 ✓ | Galaksi, sıçrama ve hanlar, pilotlar ve Takip et, sistemin içi, yakıt, yoldan uzakta zengin ganimet | Oyuncu: "oldukça keyifliydi" |
| H0 ✓ | **Temizlik:** eski oyunlar, eski mod, uyuyan sefer akışı, kullanılmayan varlıklar silindi | Oyun bozulmadı mı? |
| H1 | **Kitap (kod yok):** hikâye belgesi. Perdeler, kilit anlar, hikâye yerleri, kişiler; görsel yer tutucu listesi | Kilit anlar seni heyecanlandırıyor mu? |
| H2 | **Sert sınırlar ve denge:** yakıt gerçek bir sınır olur; oyuncunun G2-G3 notları | Yakıtı hesaplamadan uzağa gidebiliyor musun? (cevap "hayır" olmalı) |
| H3 | **Küçük hikâye motoru:** pilot başına hikâye adımı, tetikler (bir yere var, birini yen), hikâye penceresi (yer tutuculu), tayfaya özel hikâye yerleri | — |
| H4 | **1. perde dikey dilimi:** Sultanhanı'ndan ilk hanlara; görseller yer tutucu | Sıradaki hikâye anına gitmek istiyor musun? |
| H5 | **Açık dünya katmanı:** yer türleri (asteroit kuşağı, gaz devi, kara delik…), keşif ve ilk keşfeden, özel düşmanlar, gemiler 2-5, cihazlar, yeni destekler | Yoldan çıkıp gezmek ödüllendiriyor mu? |
| H6 | **2-5. perdeler ve merkezdeki doruk** | Doruk akılda kalıyor mu? |
| H7 | **6-10. perdeler: öbür kol** | — |
| Sonra | Ortak Çöküş cephesi, tehlike basamakları, ~100 destek, PvP, sezonlar, sohbet penceresi | |

H1 (yazı) ile H2 (kod) aynı anda yürüyebilir.

**H2 için seçenekler** (karar oyuncuyla; hepsi sıkılaştırır, hiçbiri gevşetmez):
- Depo küçülür ya da sıçrama daha çok yakıt yer; uzun sıçrama orantısız pahalı olur.
- Yıldız yakınında dolmak yavaş ve tehlikeli olur: dolarken yaratık gelir.
- Sistemin içinde yolculuk da yakıt yer. Handa yakıt Kredi'yle alınır.
- Yakıt biterse kalırsın: kurtarma yok, ölüp handa doğmak dışında.
- Gemiye ve parçaya göre depo (ileride bir "Yakıt Tankı" gövde parçası).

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
- Yakıt nasıl sertleşecek (H2 seçenekleri)?
- Hikâye taslağındaki düzeltmeler (H1).
- Kalabalık bir yerde Gezgin %1 ile çubuk çok yavaş dolar mı?
- Gemi 2-5'in şekilleri, yuvaları ve kilitli kareleri.
- Evrensel desteklerin gücü: bir gemide kaç tane olabilir?
- Savaş ortasında cephane değiştirmek (DarkOrbit gibi) istenir mi? İstenirse silaha özel destekler çubuktan seçilir.
- Yazı tipi, renkler ve simgeler stil panosuyla seçilecek. Sesler yok.
