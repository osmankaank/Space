# ÇÖKÜŞ — Yeni Tasarım (v3)

> **Durum:** kullanıcıyla konuşularak netleşti (2026-12-06).
> Bu belge yeni oyunu anlatır. `COKUS_GDD.md` eski oyunu anlatır; o oyun artık uyuyan
> **Çöküş modu**.
>
> **v3'te değişenler:**
> - Kartlar kalktı. Yerine Path of Exile'ın yetenek + destek taşı mantığı ızgaraya taşındı.
> - Güç birikimi, yani düşmanları "biçme" hissi oyunun merkezine alındı.
> - Performans planı eklendi.

## Tek cümle

**Yıldız haritasında sistem sistem ilerle. Silahlarını destek taşlarıyla bağlayıp düşman
sürülerini biç, ganimetini taşıma gemisiyle eve götür.** Güçlendikçe bir zamanlar tek tek
uğraştığın düşmanları sürü sürü biçersin, sonra daha derine inersin.

## Sefer akışı

```
HANGAR → YILDIZ HARİTASI → SİSTEM → BOSS → BOSS SANDIĞI → OYLAMA ─┬─ sıradaki sistem → SİSTEM …
                                                                  └─ eve dön → TAŞIMA GEMİSİNİ KORU → HANGAR
```

- **Sağ dönersen** bulduğun her şey senin.
- **Batarsan** sefere başladığın gemiyle dönersin. Kazandığın Kredi'nin yarısı kalır.

## Değişmeyen çekirdek

Uçuş + DarkOrbit savaşı:
- Tıkla, uç.
- Düşmana tıkla, seç.
- **Boşluk** Lazer'i ateşler; basılı tutulabilir.
- **Ctrl+tık** saldırıyı bırakır.
- **Q** Roket'i atar.
- Diğer silahlar kendiliğinden ateşler.
- Teker zoom yapar.

DarkOrbit görselleri ve efektleri kalıyor.

---

## 1. Eğlence nereden gelecek?

**Ana zevk biçmek.** Başta tek tek uğraştığın düşmanları, güçlendikçe sürü sürü biçersin.
Vampire Survivors'ı ve Path of Exile'ı tutan şey bu.

Bu his iki zaman ölçeğinde yaşanır:
- **Sefer içinde (Vampire Survivors):** sistemler ilerledikçe düşman sayısı artar. İlk
  sistemde küçük gruplar vardır, son sistemlerde yüzlerce düşman. Bulduğun yeni silah ve
  desteklerle sürüyü biçmeye başlarsın.
- **Zaman içinde (Path of Exile, DarkOrbit):** güç kalıcı olarak birikir. Geçen hafta
  zorlandığın Bölge'yi bugün biçersin, sonra bir üst Bölge'de yeniden zorlanırsın.

Diğer kaynaklar:
1. **Yapı kurmak:** "Bu desteği şu silaha bağlarsam ne olur?" merakı (Path of Exile).
2. **Risk:** eve dönene kadar ganimet senin değil. Her "devam" oyu bir kumar (Arc Raiders).
3. **Ganimet anı:** renkli ışık parlar, turuncu düşünce ekip bağırır.
4. **Beceri:** boss saldırıları önce yerde kırmızı alan olarak görünür. Çıkmazsan yersin.
5. **Muhabbet:** oylama ve "eve dönelim mi" tartışması.

**Güç birikiminin bilinen sorunları ve cevaplarımız**

| Sorun | Cevap |
|---|---|
| Güçlendikçe içerik kolaylaşır ve sıkar | Hep bir sınır var: Bölge 1-5, sonra Tehlike basamakları (Path of Exile'ın harita kademeleri gibi). Altında biçersin, sınırda zorlanırsın. |
| Yeni oyuncu yetişemez | PvE'de herkes gücüne uygun Bölge'yi seçer. Arkadaşınla aynı Bölge'ye girersin. |
| PvP adaletsizleşir | PvP (Çöküş modu) uyanınca güç bandına göre eşleştiririz. |
| Ekonomi şişer (uzun vadede) | Gerekirse sezonlar, Path of Exile'ın lig sıfırlaması gibi. Şimdi değil. |

## 2. Güç ve risk

- Bütün parçalar (silah, destek, gövde parçası) **kalıcıdır**.
- Seferde bulduğun parçaları hemen takabilirsin. Ama **eve dönene kadar risk altındadırlar**.
- Tek cümlelik kural: **Sağ dönersen bulduğun her şey senin. Batarsan sefere başladığın gemiyle dönersin.**

## 3. Silahlar, destekler, bağlantılar (ızgara envanter)

Path of Exile'ın yetenek taşı + destek taşı mantığını uzay gemisine ve Tetris ızgarasına taşıdık.
Ayrı soketler yok: **ızgaranın kendisi soket tahtası.**

**Üç kural**
1. **Silah** ateş eder. Lazer Boşluk ile, Roket Q ile ateşlenir; diğer silahlar kendiliğinden.
2. **Destek** yuvarlak, tek karelik bir taştır ve **kenarıyla dokunduğu her silahı değiştirir.**
   - Dokunmak bağlantı demektir; gemide ışıkla görünür.
   - İki silaha dokunan destek ikisini de değiştirir.
3. **Gövde parçası** (Kalkan, Motor, Zırh) sadece sayı ekler. Destekler gövde parçalarına etki etmez.

Yani parçaların yeri artık önemli. Path of Exile'daki "6 bağlantılı eşya" kovalamacası burada
şu soruya dönüşüyor: **ana silahının etrafına kaç destek sığdırabiliyorsun?** Bunu geminin
şekli ve büyüklüğü belirler.

**Silahlar**

| Silah | Şekil | Nasıl ateşler | Ne zaman gelir |
|---|---|---|---|
| Lazer | L (4 kare) | Boşluk: seçili hedefe sürekli | ilk |
| Roket | Çubuk (3) | Q: seçili hedefe, vurunca patlar | ilk |
| Mayın | T (4) | kendiliğinden, arkana bırakır | ilk |
| Yıldırım | S (4) | kendiliğinden, en yakın düşmana | sonra |
| Şok Dalgası | Artı (5) | kendiliğinden, etrafında halka | sonra |
| Dron | Kare (4) | etrafında döner, ateş eder | sonra |

**Destekler** (hepsi tek kare ve yuvarlak)

| Destek | Bağlandığı silaha ne yapar | Gri → Turuncu |
|---|---|---|
| Çoklu | daha çok ışın / roket / mayın | +1 → +4 |
| Zincir | vuruş başka düşmanlara seker | 1 → 4 sekme |
| Patlama | vuruş patlar, çevreye hasar verir | küçük → büyük alan |
| Hızlı | daha sık ateş | +%20 → +%80 |
| Güçlü | daha çok hasar | +%25 → +%100 |
| Geniş | alan büyür | +%25 → +%100 |
| Delici | vuruş düşmanları delip geçer | 1 → 4 düşman |
| Can Emici | hasarın bir kısmı can olur | %1 → %4 |
| Yavaşlatan | vurulan düşman yavaşlar | %15 → %60 |

İlk dilimde 4 destek olacak: Çoklu, Zincir, Patlama, Hızlı.

**Gövde parçaları**

| Parça | Şekil | Ne ekler | Gri değeri |
|---|---|---|---|
| Kalkan | Uzun çubuk (4) | Kalkan | +500 |
| Motor | Çubuk (2) | Hız | +20 |
| Zırh | Tek kare (köşeli) | Can | +200 |

**Örnek yapılar**

| Bağlantı | Sonuç |
|---|---|
| Lazer + Çoklu + Zincir | seçtiğin hedefe ve yanındaki iki düşmana ışın; her vuruş sekerek yayılır |
| Mayın + Çoklu + Patlama + Geniş | arkanda mayın halısı; peşinden gelen sürü buharlaşır |
| Roket + Çoklu + Hızlı | Q ile üç roket, daha kısa bekleme |
| Lazer ile Roket'in arasında tek Hızlı | tek taş iki silahı birden hızlandırır |

**Nadirlik:** bütün parçalar renk alır.

| Renk | Ad | Silah hasarı / destek etkisi / gövde değeri |
|---|---|---|
| Gri | Sıradan | ×1 |
| Yeşil | İyi | ×1.5 |
| Mavi | Nadir | ×2 |
| Mor | Destansı | ×3 |
| Turuncu | Efsanevi | ×4 |

- Şekil renkle değişmez.
- Parçanın adı renk + addan oluşur: "Nadir Lazer", "Destansı Zincir". Başka isim yok.

**Path of Exile'dan aldıklarımız ve almadıklarımız**
- **Aldık:** yetenek + destek, bağlantı, "bunu buna bağlarsam ne olur" merakı, büyük bağlantı kovalamacası.
- **Almadık:** soket renkleri, mana, etiket kısıtları, yüzlerce taş, taş seviyesi. Taş seviyesinin yerine renk ve birleştirme var.

**Başlangıç gemisi:** Gemi 1, 20 kare.
- Gri Lazer, Gri Roket, Gri Kalkan, 2 Gri Motor, 2 Gri Zırh.
- 3 kare boş: ilk desteklerin yeri.

**Hangarda** (seferler arasında):
- parça tak, çıkar, döndür (R)
- parça sat (Kredi)
- **birleştir:** aynı ad ve renkten 3 parça + Kredi → bir renk üstü
- gemi al

## 4. Bir sistemde ne olur

- Sistem prosedürel: yıldız, gezegenler, yörüngeler. **Çökmez.**
- **Düşmanlar:**
  - **Sürü:** zayıf, hızlı, kalabalık; biçilmek için var. Kredi parçacığı düşürür, üstünden geçince çekilir.
  - **Elit:** büyük, parlak, çok canlı. Parça düşürür.
  - Her Bölge yeni bir özel düşman ekler (Bölüm 8).
- **Yoğunluk artar:** seferin ilk sistemlerinde küçük gruplar vardır, son sistemlerinde yüzlerce Sürü ve Elit'ler.
- **Enkazlar** (eski yataklar): yaklaşırsın, savunucular çıkar; hepsini kesince büyük bir kutu açılır.
- **Boss çubuğu:** ekranın üstündeki tek çubuk, **"Boss geliyor %60"**. Düşman kesmek ve enkaz açmak onu doldurur.
- **Boss:** çubuk dolunca 10 saniye uyarı verilir, sonra boss gelir.
  - Saldırıları önce yerde kırmızı alan olarak görünür (1-1.5 sn), sonra vurur.
  - Yanına düşman çağırır.
- **Boss sandığı:** boss ölünce açılır, **3 parçadan birini seçersin.** Sonra 20 saniye kalan
  ganimeti toplarsın ve yıldız haritası açılır.
- Bir sistem 4-6 dakika sürer.

## 5. Yıldız haritası

- Sefer başında bütün harita görünür (Slay the Spire gibi). 3-6 sütun var, her düğüm bir sistem; sonda **Final** var.
- Her sistemin üstünde **seviyesi** yazar ve gücüne göre renklenir:
  - **yeşil:** kolay, biçersin
  - **sarı:** denk
  - **kırmızı:** zor
- İlerledikçe seviye artar, ganimet iyileşir.

| Düğüm | Ne |
|---|---|
| Savaş | normal sistem |
| Elit | daha çok Elit düşman; ganimet bir renk yukarı kayar |
| İstasyon | savaş yok; tüccar 3 parça satar, birleştirme yapılır |
| Final | büyük boss; ardından taşıma gemisi kendiliğinden gelir |

Bazı sistemlerin bir **özelliği** olur (eski değiştiriciler). Düğümün üstünde simge ve tek satır görünür:
- Nebula: radar kısa.
- Ölü Yıldız: karanlık.
- Enkaz Tarlası: kayalar.
- İyon Fırtınası: kalkanlar düşer.
- Sıcak Çekirdek: ganimet +%40, düşman çok.

**Oylama** her boss'tan sonra yapılır:
- Seçenekler: bağlı sıradaki sistemler ve **Eve dön**.
- Süre ilk oy verilince başlar ve 15 saniye sürer. O ana kadar acele yok, parça takabilirsin.
- En çok oy alan kazanır. **Eşitlikte, eşit olanlar arasından rastgele** seçilir.
- Oy vermeyen sayılmaz. Tek başınaysan oylama olmaz, sen seçersin.

## 6. Eve dönüş: taşıma gemisi

Eski Kovan'ın tek görevi var: **ganimeti eve taşımak.** Post, pip ya da dümen yok.
- "Eve dön" kazanınca, ya da Final boss'undan sonra, taşıma gemisi sisteme sıçrar.
- Sıçrama motoru **60 saniyede** dolar. Bu sürede düşman dalgaları gemiye saldırır, siz korursunuz.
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

| Bölge | Sistem seviyesi | Yeni özel düşman | Çoğunlukla düşen | Alınabilen gemi |
|---|---|---|---|---|
| 1 | 1-5 | Avcı (Sürü her yerde) | Gri | Gemi 1 (20 kare, başlangıç) |
| 2 | 6-10 | Kalkanlı | Yeşil | Gemi 2 (30 kare) |
| 3 | 11-15 | Topçu (uzaktan vurur) | Mavi | Gemi 3 (40 kare) |
| 4 | 16-20 | Bombacı (koşup patlar) | Mor | Gemi 4 (50 kare) |
| 5 | 21-25 | Elit pilot (oyuncu gibi savaşır) | Turuncu | Gemi 5 (60 kare) |

- Her özel düşman bir yapı sorusu sorar:
  - Kalkanlı → Güçlü desteği.
  - Topçu → Motor ve Roket.
  - Bombacı → Mayın ve Yavaşlatan.
  - Elit pilot → dengeli bir gemi.
- Gemilerin şekli farklı:
  - Büyük ve düzgün gövdeye daha çok bağlantı sığar.
  - Uzun ince gövdeye çok Motor sığar.
- Bölge 5'ten sonra **Tehlike** basamakları gelir. Her basamak düşmanı güçlendirir ve ganimeti artırır.

**İlk sefer öğreticidir.** Bölge 1'in ilk seferi kısa ve düz, 3 sistem:

| Sistem | Öğretir |
|---|---|
| 1 | Tıkla-uç, seç, Boşluk ile ateş, Q ile roket, ganimeti topla. Küçük bir boss. |
| 2 | İlk destek düşer (Çoklu). Lazer'e dokundurunca iki ışın olur. Enkaz açmak, boss sandığı. |
| 3 | Final boss ve taşıma gemisini korumak |

## 9. Co-op

- 1-4 kişi oynar, herkesin kendi gemisi var.
- Ganimet herkese ayrı düşer. Boss sandığından herkes kendisi seçer.
- Yedek gemi ve oylama ortaktır.
- Düşman canı oyuncu sayısıyla artar. Tek başına da tam oynanır.

## 10. Performans: web'de yüzlerce düşman

Kısa cevap: **mümkün, ama kendiliğinden olmaz.** Vampire Survivors'ın ilk sürümü de web
teknolojisiyle (Phaser) yazılmıştı. Bizim için iş üç yerde:

| Yer | Bugün | Sürüyle sorun | Çözüm |
|---|---|---|---|
| Çizim (istemci) | her gemi ayrı nesne | yüzlerce çizim çağrısı | aynı türden düşmanlar tek `InstancedMesh` ile çizilir; uzaktakiler sade model; mermi ve patlamalar havuzdan gelir; hasar sayıları tek dokudan |
| Simülasyon (sunucu) | az sayıda düşman | herkes herkese bakarsa iş karesiyle büyür | uzaysal ızgara: yakınlık, çarpışma ve zincir hedefi komşu hücrelerden bulunur; sürü hareketi basit (hedefe git, birbirinden uzak dur) |
| Ağ | her 50 ms'de bütün dünya JSON olarak gider | 500 düşmanla saniyede megabaytlar | ikili paket, 16 bit konum, sadece değişenler, sadece ekranın çevresi; Sürü 10 Hz gider, istemci yumuşatır |

- **Sınırlar:** aynı anda en fazla belirli sayıda düşman ve efekt olur. Yerdeki Kredi parçacıkları birleşir.
- **Yedek plan:** ağ yetmezse Sürü'nün hareketi istemcilerde tohumdan hesaplanır, sunucu sadece ölümleri onaylar.
- **Hedef** (ilk dilimde ölçülür): orta bir dizüstünde 500 düşman ve 1.000 mermi/efektle 60 FPS. Oyuncu başına 100 KB/sn'nin altında ağ.

## 11. Ekranlar ve sözlük

**Ekranlar**
- **Hangar:** ızgara, envanter, gemiler, Bölge seçimi, "Sefere çık".
- **Yıldız haritası:** harita, oylama, ambar, ızgara.
- **Sistem:** Can ve Kalkan çubukları, yedek gemi simgeleri, tek hedef satırı, mini harita,
  boss ya da taşıma gemisinin can çubuğu, ganimet bildirimi. Başka yazı yok.
- **Sonuç:** kazandın mı kaybettin mi, eve ne geldi.

**Sözlük:** ekrana çıkabilecek oyun kelimeleri bunlar.

Gemi · Silah · Destek · Bağlantı · Kalkan · Motor · Zırh · Can · Hasar · Hız · Kredi · Hangar ·
Sefer · Bölge · Sistem · Enkaz · Sürü · Elit · Boss · Sandık · Ambar · Yedek gemi · Taşıma gemisi

Parça adları (Lazer, Roket, Çoklu, Zincir…) ne yaptıklarını söyler. Bu listede olmayan kelime ekrana çıkmaz.

## 12. Eski sistemler: kalır, dönüşür, uyur

| Durum | Ne |
|---|---|
| **Kalır** | yıldız sistemi üretimi · avcı uçuşu ve DarkOrbit savaşı · düşman yapay zekâsı · çarpışma · DO görselleri ve efektleri · gök katmanı · GOD paneli · sunucu, ağ, tahmin |
| **Dönüşür** | Kovan → taşıma gemisi · Kapı şarjı → taşıma gemisinin 60 saniyesi · yataklar → enkazlar · değiştiriciler → sistem özellikleri · Derinlik → Bölge · dron formasyonları → Dron silahı · Kancalar → Bölge 5'in Elit pilotu · kayıt → oyuncu başına |
| **Uyur** (Çöküş modu; PvP için sonra uyanır) | Çöküş halkası · postlar ve pipler · yaralar · otomatlar · sözleşmeler · Enkaz Modu · cephane 1-4 · konfig (C) |
| **Gider** (yerine yenisi geliyor; git yedeğinde durur) | 4 kaynak (alaşım, çekirdek, veri, yakıt) · tonaj/güç bütçeli 12 modül |

"Uyur" demek: kod yerinde durur ve Çöküş modunda çalışır, ama yeni mod onu çağırmaz.

## 13. Yapım sırası ve testler

Her dilimin sonunda bir soru var. Cevap "hayır"sa sonraki dilime geçmeyiz.

| Dilim | Ne | Test |
|---|---|---|
| 0 | git yedeği; mod anahtarı (Çöküş uyur, yeni mod başlar) | — |
| 1 | **Performans denemesi:** 500 Sürü, ikili paket, `InstancedMesh`, uzaysal ızgara | 60 FPS ve ağ hedefi tutuyor mu? |
| 2 | **Tek sistem:** Sürü ve Elit, enkaz, boss çubuğu, kırmızı alanlı boss, boss sandığı. Lazer, Roket, Mayın ile Çoklu, Zincir, Patlama, Hızlı. Bağlantılı ızgara, kayıt. | Bir sistem daha oynamak istiyor muyum? Sürüyü biçmek keyifli mi? |
| 3 | **Sefer:** düz harita (3 sistem), ambar, yedek gemi, taşıma gemisiyle eve dönüş | "Eve mi dönelim, devam mı?" diye düşünüyor muyum? |
| 4 | Dallanan harita, Elit / İstasyon / Final düğümleri, oylama, birleştirme | Her seferin kendine özgü bir hikâyesi var mı? |
| 5 | Bölge 2-5, özel düşmanlar, gemiler, yeni silah ve destekler, sistem özellikleri | Bir hafta sonra hâlâ açıyor muyum? |
| Sonra | Tehlike basamakları, Çöküş modu (PvP) ve güç bandı eşleştirmesi, sezonlar | |

## 14. Eğlenceli olmazsa: ucuzdan pahalıya kollar

1. **Savaş hissi:** vuruş sesi, patlama, ekran sarsıntısı, hasar sayıları, düşman davranışları.
2. **Biçme hissi:** Sürü'nün sayısı ve canı, silahların alanı (Vampire Survivors yolu).
3. **Ödül temposu:** parça sıklığı, renk dağılımı, turuncunun ne kadar nadir olduğu.
4. **Destek gücü:** daha çılgın kombinasyonlar.
5. **Güç kuralı:** "her şey kalıcı" ↔ "her şey sıfırlanır". Sadece bir kural değişikliği.
6. **Oynanış:** atılma (dash) gibi beceri isteyen bir hareket. En pahalısı, en sona kalır.

## Açık konular

- Bütün sayılar başlangıç tahmini, oynayarak ayarlanacak.
- Silah ve desteklerin tam listesi Dilim 2'den sonra genişler.
- Taşıma gemisinin 60 saniyesi ve yedek gemi sayısı Dilim 3'te denenecek.
