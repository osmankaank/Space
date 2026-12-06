# ÇÖKÜŞ — Oyun Tasarım Belgesi

> **Çalışma adı:** ÇÖKÜŞ *(alternatifler: Hurdacı, Kovan, Son Kapı)*
> **Tür:** Kooperatif uzay yağma-ve-kaçış oyunu / 1-6 oyuncu / ~22 dakikalık seferler
> **Temel:** Orbital Command kod tabanı (Three.js + TypeScript + WebSocket), hibrit yeniden yazım
> **Belge tarihi:** 24.09.2026 — Sürüm 0.2 *(Faz 1 tamamlandı; DarkOrbit paritesi işlendi — §7, §15, §17, §21)*

---

## 0. Tek Cümlelik Vaat

**Bir mürettebatsınız; ortak bir ana geminiz var, herkes kendi avcı gemisini uçuruyor; çöken bir yıldız sisteminin içinde 4-5 rakip mürettebatla yarışarak gezegenleri yağmalıyor ve sistem üstünüze kapanmadan önce merkezdeki Kapı'dan ganimetle kaçıyorsunuz — ve o gemi bir sonraki akşam da sizinle, yaralarıyla birlikte.**

Blazing Sails'in döngüsü, DarkOrbit'in kontrolleri ve görünüşü, kalıcı bir gemi.

---

## 1. Neden Bu Oyun Sizi Tutar

Verdiğiniz oyun listesinin ortak paydasını mekaniklere çevirdim. Bu tablo belgenin geri kalanının **neden** öyle tasarlandığının cevabı:

| Sevdiğiniz şey | Nereden geliyor | ÇÖKÜŞ'te karşılığı |
|---|---|---|
| Öğrenmesi eğlenceli, uzmanlaşınca muhabbeti engellemeyen | Blazing Sails, AoE | Kararlar 5-30 saniyelik ölçekte. Tuş kombinasyonu, APM, refleks kontrolü **yok**. |
| İlerleme ve derece hissi | FIFA Clubs, TFT, LoL | Kalıcı Kovan + **Derinlik** kademesi (I-X). Her akşam gemi ölçülebilir şekilde değişiyor. |
| Aynı şeyi yıllarca oynayıp sıkılmama | FIFA Clubs, TFT | Sabit döngü + yüksek varyans: prosedürel sistem, 5 kişilikli rakip mürettebat, sözleşmeler, karşılıklı dışlayan yapı seçimleri. |
| Rol dağılımının doğal olması, kimsenin görevlendirilmemesi | Blazing Sails, Squad | **Post** sistemi: dümen/taret/reaktör/tarayıcı fiziksel yerler. İstediğin an bırakır, başkasına geçersin. |
| Yağma → geliştirme → geri dön döngüsü | Blazing Sails | Dalış → kargo → ambar → rafineri, sefer içinde canlı geliştirme. |
| Sürekli tetikte olma | Blazing Sails | Yağmaladığın her yatak **tehlike üretir**; rakip avcılar sesin geldiği yere gelir. |
| Basit savaştan doğan taktik derinlik | Blazing Sails, CS2 | Kovan savaşı = yavaş, mermi yolculuk süreli topçu düellosu. Avcı savaşı = pozisyon ve konfig. |
| Sürekli optimizasyon düşüncesi | AoE, TFT | Tonaj + Güç bütçesi. Her modül bir şeyi alır, bir şeyi verir. "Bu çekirdeği şimdi mi yakalım, eve mi götürelim?" |
| Yavaş tempo ve nefes araları | Squad, AoE | Halka aşamaları arasında **60-90 saniyelik geçiş pencereleri** tasarımın parçası, boşluk değil. |
| Session bitince her şeyin bitmemesi | Blazing Sails eleştiriniz | Kovan kalıcı. **Yara izi modeli** (§11). |

---

## 2. Tasarım Anayasası

Bu 8 kural tartışmaya kapalı. Bir özellik bunlardan birini ihlal ediyorsa özellik yanlıştır.

1. **Refleks sınamayacağız.** Hiçbir kritik karar 0.5 saniyeden kısa bir pencereye sıkıştırılamaz. Nişan alma yardımlıdır (lock-on). Beceri = konumlanma, zamanlama, kaynak kararı.
2. **Muhabbet birinci sınıf vatandaştır.** Ekrandaki her kritik bilgi **sesli okunabilir** olmalı ("Kancalar üç numaradan geliyor, 40 saniyemiz var"). İsimsiz, sayısız, okunamaz bilgi tasarım hatasıdır.
3. **Kimseye görev verilmez.** Roller sokete girip çıkmakla oluşur. Oyun hiçbir zaman "sen tamircisin" demez.
4. **Kovan asla kalıcı olarak kaybedilmez.** Kaybedilen şey ganimet, zaman ve sağlamlıktır.
5. **Güç yukarı değil yana büyür.** Kalıcı ilerleme = daha fazla seçenek ve daha iyi oran; ham sayı şişmesi değil. Aksi halde yağma yarışı 3 hafta sonra ölür.
6. **Her sefer tek oturuşta biter.** 20-25 dakika. Uzatma yok, "yarın devam" yok.
7. **1 kişi de 6 kişi de oynayabilir.** Az kişi oyunu bozmaz, çok kişi oyunu daha iyi yapar.
8. **Hiçbir sistem oyuncuya menü açtırıp oyunu durdurmaz.** Geliştirme, onarım, rafineri — hepsi uçarken, dünyanın içinde yapılır.

---

## 3. Kurgu

Sistemler ölüyor. Sebebi kimsenin umurunda değil — **Çöküş** dediğimiz şey bir yıldız sisteminin dış halkasından içeri doğru kapanan, geçilemez bir cephe. Bir sistem Çöküş'e girdiğinde geriye tek çıkış kalır: merkezdeki eski sıçrama **Kapı**sı. Ve Kapı sadece Çöküş yeterince yaklaştığında, çöküşün enerjisiyle ateşlenir.

Yani ölmekte olan bir sistemde ne varsa — terk edilmiş madenler, batık gemiler, boşaltılmış istasyonlar — birkaç saatliğine sahipsizdir.

Siz bir **hurdacı mürettebatısınız**. Kovanınız var, avcı gemileriniz var, ve aynı sisteme atılmış 4-5 rakip mürettebat var. Hepsi sizinle aynı şeyi yapıyor.

Kimse bu işi "kazanmıyor". Sadece bir sonraki sisteme daha iyi bir gemiyle giriyor.

---

## 4. Oyun Anatomisi — Beş İç İçe Döngü

Bağımlılık tek bir döngüden değil, **iç içe geçmiş beş döngünün** birbirini beslemesinden çıkar. Her katmanın kendi ödülü var, ve her katman bir üsttekini besliyor.

```
KATMAN 5 — GEMİ           haftalar    Kovan'ın kalıcı kimliği, Derinlik kademesi
   └ KATMAN 4 — SEFER      ~22 dk     Sisteme gir → yağmala → Kapı'dan kaç
       └ KATMAN 3 — AŞAMA  5-8 dk     Halka kapanır, mevzi değiştir, geliştir
           └ KATMAN 2 — DALIŞ 1-3 dk  Kovan'dan çık → yatağı yağmala → kargoyu getir
               └ KATMAN 1 — AN  saniyeler  Uç, kilitle, ateş et, kaç
```

**Katman 1 — An (saniyeler).** Avcı gemini uçuruyorsun. DarkOrbit kontrolleri: tık-hareket, hedef seç, BOŞLUK ile saldır, cephane tipi değiştir (x1/x2/x3/x4), roket, konfig değiştir (Hız ↔ Zırh). Ödül: anlık hayatta kalma.

**Katman 2 — Dalış (1-3 dakika).** Kovan'dan ayrıl, bir yatağa git, yağmala (yağma süre ister — orada durman gerekir), kargoyla dön, ambara boşalt. **Kargoluyken yavaşsın ve ölürsen kargon konteyner olarak düşer, herkes alabilir.** Ödül: somut kaynak.

**Katman 3 — Aşama (5-8 dakika).** Çöküş bir kademe kapanır. Mürettebat karar verir: derine gidip zengin yatağı mı alalım, yoksa toplanıp modül mü takalım? Aşamalar arasında **60-90 saniyelik geçiş** var — Kovan seyir halinde, kimse saldırmıyor, konuşuluyor, modül takılıyor. Ödül: gemi gözle görülür şekilde değişiyor.

**Katman 4 — Sefer (~22 dakika).** Kapı açılır, herkes merkeze akar, son kavga. Kaçtın mı kaçmadın mı. Ödül: ambardaki her şey kalıcı hale geliyor.

**Katman 5 — Gemi (haftalar).** Kovan yaralarıyla, modülleriyle, adıyla sizin. Derinlik kademesi çıkıyor, rakipler sertleşiyor. Ödül: kimlik ve derece.

---

## 5. Sefer Anatomisi — Dakika Dakika

Hedef süre: **22 dakika**. Bu, tasarımın bel kemiği. Aşağıdaki tablo doğrudan uygulanabilir bir zaman çizelgesidir.

| Dk | Aşama | Ne oluyor | Tempo |
|---|---|---|---|
| **-2 → 0** | **Kalkış** | Kovan hangarında sözleşme seçimi (3 kart), yakıt/cephane yükleme, konfig ayarı. Sistem haritası açık. | **Düşük** — plan ve muhabbet |
| **0 → 6** | **Aşama I: Açılış** | Sistem tam açık, 5-6 yatak erişilebilir. En yakın 2 yatak yağmalanır. Rakipler henüz uzakta. | Orta |
| **6 → 7.5** | **Geçiş** | Çöküş cephesi ilk kademeyi yutar. Kovan seyirde. Rafineride ilk modül üretilir. | **Düşük** |
| **7.5 → 13** | **Aşama II: Sıkışma** | 3-4 yatak kaldı. Rakip mürettebatlarla ilk temas neredeyse kesin. Çatışan yağma. | **Yüksek** |
| **13 → 14.5** | **Geçiş** | İkinci kapanma. Onarım penceresi. Yara ilk kez hissediliyor. | **Düşük** |
| **14.5 → 18** | **Aşama III: Daralma** | 2 yatak, hepsi zengin. Kovan'lar birbirini görüyor. Topçu düelloları başlıyor. | **Yüksek** |
| **18 → 18.5** | **Kapı Uyanışı** | Merkezdeki Kapı ısınır, tüm haritada görülür. Herkesin rotası artık aynı. | Gerilim |
| **18.5 → 22** | **Aşama IV: Kapı** | Kapı yarıçapında **90 saniyelik şarj**. Şarj sırasında Kovan kalkanı %40'a düşer. Çekişmeli çıkış. | **Tepe** |
| **22 →** | **Sonuç** | Ambar dökümü, yara raporu, Derinlik değişimi, rakip husumet güncellemesi. | Düşük |

**Neden bu iyi:** Yüksek-düşük-yüksek-düşük-tepe. Squad ve AoE'nin ritmi bu. Sürekli yüksek tempo 30 yaşındaki bir grubu 3 akşamda yorar; sürekli düşük tempo sıkar.

### 5.1 Kapı (Çıkış) Kuralları

Kapı, "son kalan kazanır" yerine **"ganimetle çık"** hedefi koyar. Bu, kalıcı ilerlemeyle uyumlu tek bitiş biçimidir.

- Kapı 18. dakikada açılır, merkezde, 800 birim yarıçaplı bir alan.
- Bir Kovan bu alanda **90 saniye** kesintisiz kalırsa sıçrar ve seferi ganimetiyle bitirir.
- Şarj sırasında: Kovan motorları kilitli, kalkan %40, **şarj çubuğu tüm haritada görünür**.
- Şarj kesilirse ilerleme %50 oranında geri sayar (tamamen sıfırlanmaz — ceza acıtır ama umutsuz bırakmaz).
- **Birden fazla Kovan kaçabilir.** İlk çıkan +%15 "Öncelik" primi alır. Bu, oyunu "herkesi öldür" yerine "yarış" yapar. *(Uygulandı, Faz 3: Kancalar da Kapı açılınca oraya koşar, şarj eder ve önce çıkabilir. Bizden önce çıkarsa öncelik onun. Öncelik ganimete +%15 ve +2 Derinlik verir.)*
- 22. dakikada Çöküş merkeze varır. Kaçamayan Kovan ham kargosunu kaybeder ve ağır yara alır — **ama gemi kaybolmaz.**

---

## 6. Kovan (Ana Gemi)

Kovan bir araç değil, **bir yer**. Mürettebatın evi, üssü, silahı ve zayıflığı.

### 6.1 Postlar — Rollerin Görevlendirilmeden Doğması

Kovan'ın gövdesinde fiziksel **post**lar var. Avcı gemini bir posta uçurup **E** ile kenetleniyorsun; kamera o postun görüşüne geçiyor. **E** ile ayrılıp tekrar serbest avcı oluyorsun. Bir saniyelik iş. Kimse kimseye görev vermiyor — Blazing Sails'te dümeni bırakıp topa koşmak neyse, bu o.

| Post | Adet | Ne yapar | Neden eğlenceli |
|---|---|---|---|
| **Dümen** | 1 | Kovan'ı sürer. Ağır, momentumlu, tık-hareket. | Tek bir kişinin kararı herkesin kaderini belirler. Klasik "kaptan" gerilimi. |
| **Taret** | 3-6 | Ağır top. Mermi yolculuk süreli, hedefin önüne nişan alırsın. Menzil uzun, atış hızı düşük. | Refleks değil **öngörü**. İsabet ettiğinde masadaki herkes duyar. |
| **Reaktör** | 1 | Gücü dağıtır: Motor / Kalkan / Silah / Kapı-sürücüsü. Toplam 10 pip, anlık kaydırılır. | Sürekli, küçük, sonuçlu kararlar. "Kalkana bas, kalkana bas!" |
| **Tarayıcı** | 1 | Haritayı açar: yatak zenginliği, rakip Kovan konumu, Çöküş sayacı, tehlike seviyeleri. | Bilgi rolü. Grubun "beyin" koltuğu, konuşarak oynanır. |
| **Rafineri** | 1 | Ham kargoyu modüle çevirir. Üretim kuyruğu, 20-60 sn'lik işler. | Sefer içi ilerleme hissinin motoru. |
| **Ambar ağzı** | 1 | Kargo boşaltma. Kenetlenme gerektirmez, içine uçarsın. | Sürtünmesiz, akıcı. |

**Onarım postta değil, gövdededir:** Kovan hasar aldığında gövdede **yarık**lar açılır (görsel: kıvılcım, kaçan gaz). Serbest avcı olarak yarığa uçup **E** basılı tutarak kapatırsın. Yani tamirci diye bir post yok — tamir, gemiye dokunmaktır.

### 6.2 Kovan Sağlığı ve Enkaz Modu

```
Gövde 100% ──hasar──> 40% (yarıklar açılır, hız -%20)
             ──hasar──> 0%  = ENKAZ MODU
```

**Enkaz Modu:** Kovan yok olmaz. Motorlar durur, taretler %30 güçle çalışır, avcı yeniden doğma süresi 15 sn → 40 sn çıkar. Mürettebat 3 dakika boyunca gövdeyi %25'e kadar tamir edebilirse Kovan yeniden hareket eder.

Enkaz modundayken tekrar sıfırlanırsa: **Sefer Kaybı.** Ham kargonun tamamı gider, gemi 2-3 ağır yara alır. **Gemi asla kaybolmaz.**

> Bu, "ana geminin ilerlemesi sadece tamamen patlayınca durur" isteğinizin drama'sını korur ama 3 haftalık emeği bir gecede silmez.

### 6.3 Modüller, Tonaj ve Güç

Kovan'ın **8 modül yuvası** var (Derinlik ile 12'ye çıkar, çok yavaş — Faz 2'de Derinlik V'te 10). Her modül iki bütçeden yer:

- **Tonaj** → hız ve dönüş oranını düşürür
- **Güç** → reaktörün 10 pip'inden sabit tüketim yapar (en az 4 pip kalmalı, yoksa modül takılmaz)

Böylece "her şeyi tak" imkânsız. Maksimum gemi diye bir şey yok, **karakter sahibi gemi** var.

| Modül | Tonaj | Güç | Etki |
|---|---|---|---|
| Ağır Zırh Plakası | 3 | 0 | Gövde +%25 |
| Salvo Bataryası | 2 | 2 | Taret hasarı +%30, atış hızı -%15 |
| Kargo Genişletme | 2 | 0 | Avcı kargosu +2 *(Faz 2: Kovan ambarı zaten sınırsız)* |
| Sürü Hangarı | 1 | 1 | Avcı yeniden doğma 15 sn → 8 sn |
| Uzun Menzil Tarayıcı | 0 | 2 | Tarayıcı menzili ×2 |
| Sıçrama Kondansatörü | 1 | 3 | Kapı şarjı −25 sn |
| Çekim Işını | 2 | 1 | Kovan'ın 700 br içindeki düşmüş konteynerleri doğrudan ambara çeker |
| Onarım Nanitleri | 1 | 2 | Yarıklar yavaşça kendiliğinden kapanır |
| Hayalet Kaplama | 3 | 2 | Kancalar avcılarını %40 daha yakından fark eder *(gecikmeli görünme Faz 4 PvP'de)* |
| Rafineri Yükseltmesi | 2 | 1 | Üretim süreleri -%40 |
| Kalkan Jeneratörü | 2 | 2 | Kovan'a gelen hasar −%15 *(Faz 2 eki)* |
| Otomat Çekirdeği | 1 | 2 | Otomat verimi %55 → %75 *(Faz 2 eki)* |

Modüller hangarda kaynakla **üretilir** (depoya girer), sonra yuvaya **takılır**; sökülen modül depoya döner, kaybolmaz. Maliyetler ve etkiler: `shared/sim/meta.ts`.

**İşin özü:** Ağır zırhlı bir Kovan yavaştır, Kapı'ya geç varır. Hızlı bir Kovan cam gibidir. **Bu gerilim oyunun kalbi.**

---

## 7. Avcı (Oyuncu Gemisi)

Uçuş modeli Orbital Command'dan, savaş DarkOrbit'ten birebir (§21).

- **Hareket:** boşluğa sol ya da sağ tık → oraya git. Sol tık basılı → sürükleyerek uç.
- **Savaş (DarkOrbit):** kilitlemek ateş etmek değildir.
  - Sol tık düşmana → **seç** (ateş etmez).
  - **BOŞLUK** → saldırı başlar ve açık kalır; hareket tıklamaları kesmez. Basılı tutulursa yeni seçilen hedefte de kendiliğinden yeniden açılır.
  - **CTRL + sol tık** → saldırıyı ve kilidi bırakır. Saldırıyı kesen tek hareket bu.
  - Ateş ederken geminin burnu hedefe kilitli, nereye uçarsa uçsun.
  - Lazer hedef güdümlü: yolda kaçırılmaz, kaçmanın yolu **menzilden çıkmak**. Menzil dışında kilit kalır, silah susar.
  - %10 ıska ("ISKA"); kalkan hasarın %80'ini yer, %20'si gövdeye sızar.
- **Cephane:** x1 / x2 / x3 / x4 (1-4 tuşları) — hasar çarpanı; ışın rengi yeşil / mavi / mor / turuncu.
- **Roket:** **Q** — lazerden uzun menzil, 5 sn şarj.
- **Konfig:** iki hazır ayar arasında **C** ile geçiş (DarkOrbit tuşu; Q roket oldu), 3 saniyelik geçiş süresi. DarkOrbit'in dron formasyonları bunun zenginleşmiş hâli olarak gelir (Faz 2, §21).
  - **Yük konfigi** — kargo +%40, hız +%15, silah -%40 → dalış için
  - **Kavga konfigi** — kalkan +%30, hasar +%25, kargo -%50 → temas için
- **Kargo:** 4-8 birim. Doluyken hız -%25, dönüş -%30 (görsel: gemi altında asılı konteynerler)
- **Ölüm:** kargo düşer, 15 saniye sonra Kovan'dan yeniden doğarsın. Ceza zaman ve kargodur, ilerleme değil.

**Neden oyuncu bir gemi, insan değil:** Tek bir kontrol şeması var (uçmak). İç mekân yükü, animasyon yükü, iki ayrı fizik yok. Blazing Sails'te "gemiye ışınlan" olan şey burada "gemiye uç" oluyor — daha akıcı ve zaten kodda var.

---

## 8. Yağma Tasarımı — "Sürekli Tetikte Olma"

Bir sistemde **5-6 yatak** bulunur. Her yatak bir arketiptir (prosedürel destede ~20 arketip hedefi):

| Arketip | Ne veriyor | Riski |
|---|---|---|
| **Maden Kabuğu** | Alaşım (onarım/zırh) | Yavaş yağma, açık alan, görünürsün |
| **Batık Gemi** | Çekirdek (güç/modül) | İçi dar, kaçış zor, otomatik savunma dronları |
| **Terkedilmiş İstasyon** | Veri (blueprint) | Yağma için 3 nokta aynı anda aktif — 2+ kişi ister |
| **Yakıt Bulutu** | Yakıt (Kovan menzili + Kapı şarjı) | Sensör körlüğü, kimin geldiğini görmezsin |
| **Derin Yatak** (haritanın kenarında) | ×2.5 değer | Kovan'dan çok uzak. Ölürsen dönüş 60 sn. Kargo kaybı ihtimali yüksek. |
| **Rakip Enkazı** | Ne varsa | Enkazın sahibi geri gelebilir |

### 8.1 Tehlike Göstergesi — Gerilimi Üreten Motor

Bir yatağı yağmalamaya başladığında yatağın **Tehlike** değeri yükselir (0 → 100, ~90 saniyede). Tehlike:

1. Rakip mürettebatların tarayıcısında o yatağı **parlatır** (yani gürültü yapıyorsun)
2. 60'ı geçince yatağın kendi savunma dronlarını uyandırır
3. Yağmayı bırakırsan yavaşça söner

**Sonuç:** "Ne kadar kalacağız?" sorusu sürekli masadadır. Bu, Blazing Sails'te adada geçirdiğiniz her fazladan saniyenin verdiği o histir.

### 8.2 Kargo Zinciri

```
Yatak ──yağma──> Avcı kargosu (4-8 birim) ──uçuş──> Ambar ağzı ──> Kovan ambarı
                        │                                              │
                     ölürsen                                      rafineriye ver
                        ↓                                              ↓
                 düşen konteyner                              sefer içi modül
                 (herkes alabilir)
```

**Ambardaki kargo, ancak Kapı'dan çıkarsan kalıcı olur.** Sefer içinde rafineride harcarsan hemen faydasını görürsün ama eve götüremezsin. **Şimdi mi güçlen, sonra mı zenginleş?** — her sefer, her yatakta sorulan soru.

---

## 9. Çöküş (Halka)

Blazing Sails'in daralan haritasının uzay karşılığı, ama sisteme özgü bir fizikle:

- Çöküş **dıştan içe** kapanan bir cephe. 4 kademede daralır (§5 tablosu).
- İçinde kalırsan gövde hasarı: saniyede %1.5, birikimli.
- Cephe **görsel olarak dev**: yıldızları silen bir perde. Uzaktan bakınca nerede olduğu belli. Tarayıcı olmadan da okunabilir.
- Kapanma **anonstur**: 20 saniye önce ışık ve ses uyarısı. Sürpriz ölüm yok — bu bir refleks oyunu değil.

> **Uygulandı:** `shared/sim/collapse.ts` (cephe, kademeler, uyarı) — Faz 1. Yıldızın merkezindeki ısı bölgesi de burada.
> Çizgi ince, dışı ölümcül renge boyanır. **L** öteki bütün çizgileri (yörünge, menzil, yağma halkası) gizler; Çöküş çizgisi hep görünür.

---

## 10. Rakip Mürettebatlar

Sistemde sizinle **birebir aynı yapıda** 4-5 rakip mürettebat var: bir Kovan + 3-5 avcı. Aynı postlar, aynı modüller, aynı yağma kuralları. Faz 4'te bunların yerine oyuncu mürettebatları geçecek — **bu yüzden NPC'ler oyuncu kurallarıyla oynar, hile yapmaz.**

### 10.1 Beş Kişilik

Her rakip mürettebatın bir **doktrini** ve **kalıcı husumeti** var. Bu, "sıkılmama"nın en ucuz ve en güçlü kaynağı: rakipler hikâye üretir.

| Mürettebat | Doktrin | Davranış |
|---|---|---|
| **Kancalar** | Saldırgan | Yağma yapmaz, sizi soyar. Kargo taşıyan avcıları avlar. |
| **Kül** | Toplayıcı | Kavgadan kaçar, en hızlı yağmalayan. Kapı'ya ilk varan genelde onlar. |
| **Nadir Sanayi** | Teknik | Sürekli modül üretir. Geç oyunda en güçlü Kovan. Erken vurulmalı. |
| **Hac** | Mevzici | Bir yatağı tutar ve bırakmaz. Etrafında mayın/dron bırakır. |
| **Sessizler** | Sinsi | Hayalet kaplamalı. Görünmez, Kapı şarjını son anda basar. |

### 10.2 Husumet

Bir mürettebatın Kovan'ını enkaz moduna soktuysanız, sonraki seferde o mürettebat **sizi öncelikli hedef** seçer ve bir kademe daha güçlü gelir. Bir mürettebattan üst üste kaçtıysanız, sizi görmezden gelmeye başlarlar.

> "Aq yine Kancalar geldi" cümlesi bu oyunun en değerli çıktısıdır. Bir sonraki akşam için sebep üretir.

### 10.3 AI Mimarisi

Rakip Kovan üç katmanlı davranır — **oyuncu mürettebatını taklit eder**, tek bir "boss AI" değildir:

1. **Filo katmanı:** Kovan nereye gidiyor, hangi yatağı hedefliyor, ne zaman Kapı'ya dönüyor
2. **Post katmanı:** Sanal mürettebat üyeleri postlar arasında geçer (dümen ↔ taret ↔ tamir), tıpkı sizin gibi
3. **Avcı katmanı:** Mevcut `BotShip` / `AIShip` kodu — yağma, kavga, kargo taşıma

**Çok önemli:** Rakip Kovan'lar birbirleriyle de savaşır. Harita sadece "siz + düşman" değil, **beş taraflı bir ekosistem**. Bu, tek başına bile oynanabilir olmasını sağlar (§12).

---

## 11. Kalıcılık — Yara İzi Modeli

Seçtiğiniz model. Kovan asla kaybolmaz; **hasar kalıcıdır ve borç birikir.**

### 11.1 Yaralar

Bir sefer kötü bittiğinde Kovan **yara** ile döner. Yaralar somut, görünür ve okunabilir olmalı:

| Yara | Etki | Onarım maliyeti |
|---|---|---|
| Kırık Taret | O taret postu devre dışı | 40 Alaşım |
| Çatlak Gövde | Maks. gövde -%15 | 60 Alaşım |
| Ölü Reaktör Hattı | Reaktör 10 pip → 8 pip | 30 Alaşım + 10 Çekirdek |
| Sızdıran Ambar | Kargonun %10'u sefer sonunda kaybolur | 25 Alaşım |
| Bozuk Sürücü | Kapı şarjı +25 sn | 20 Çekirdek |

**Hangi sefer yara bırakır (Faz 2):** kaybedilen sefer 2 yara, Enkaz Modu'ndan kurtarılamayan sefer 3 yara, gövdesi yarının altında kaçan Kovan 1 yara. Aynı yara iki kez olmaz; hangisinin geleceği sefer tohumundan belirlenir.

Aynı anda en fazla **5 yara** taşınabilir; altıncı yara geldiğinde en eskisi **kalıcı iz**e döner (küçük, kalıcı bir -%3 ceza ve gövdede kalıcı görsel bir yanık). İz sayısı gemi kimliğinin bir parçası — "beş izli gemi" bir övünç kaynağıdır.

### 11.2 Kaynaklar

| Kaynak | Nereden | Ne için |
|---|---|---|
| **Alaşım** | Maden Kabuğu | Onarım, zırh, gövde |
| **Çekirdek** | Batık Gemi | Modül üretimi, güç yükseltmeleri |
| **Veri** | İstasyon | Blueprint açma (yeni modül tipleri) |
| **Yakıt** | Yakıt Bulutu | Sefere çıkma bedeli + Kapı şarjı |

**Yakıt kritik:** Her sefer yakıt yakar (Faz 2: sefer başına 40; yeni Kovan 80 yakıtla başlar). Yakıt yetmezse sefer yine başlar ama **bir kademe sığ** Derinlikte. Kötü giden bir sefer sizi yakıtsız bırakır ve bir sonraki sefer **daha sığ bir Derinlik**te, daha az kazançla yakıt toplamaya mecbur eder. Bu, ekonominin doygunluğa ulaşmasını engelleyen tek mekanizma — TFT'deki altın ekonomisinin işlevi.

### 11.3 Derinlik (Derece Sistemi)

Sevdiğiniz oyunların ortak paydası: **ölçülebilir derece**.

```
Derinlik I ─ II ─ III ─ IV ─ V ─ VI ─ VII ─ VIII ─ IX ─ X
   sığ                                              derin
```

- Başarılı çıkış: **+1 Derinlik puanı**. Öncelik primiyle çıkış: +2 *(Faz 3'te uygulandı; Derinlik şimdilik V'te bittiği için +2 orada kırpılır)*.
- Sefer kaybı: **-1**.
- Her kademe: yatak değerleri +%12, rakip mürettebat gücü +%12.

**Yani zorluk sizinle ölçekleniyor.** Gemi güçlendikçe oyun kolaylaşmıyor, oyun **derinleşiyor**. Bu, kalıcı ilerlemenin battle royale dengesini bozmasını engelleyen ana mekanizma ve aynı zamanda LoL/TFT'nin verdiği "yükseliyorum" hissinin kaynağı.

Derinlik kademeleri ayrıca **görsel eşiklerdir**: V'te gemiye yeni gövde parçası, VIII'de yeni taret formu. İlerleme gözle görülmeli.

Faz 2'de: Derinlik DarkOrbit **rütbe ikonuyla** gösterilir (I → rütbe 2 … X → rütbe 20) ve yatak savunması Derinliğe göre **DarkOrbit NPC ailesine** döner: I Streuner, II Lordakia, III Mordon, IV Saimon, V Sibelon (§21). Ölçekleme §12.2 formülüyle: dron gövdesi/hasarı ve Kancalar ×zorluk, yatak değerleri ×ödül.

### 11.4 Neden Bu Kalıcı Kovan Battle Royale'i Bozmuyor

Bu, tasarımın en riskli noktası. Üç ayrı fren var:

1. **Tonaj/Güç bütçesi** — güç yukarı değil yana büyür (§6.3)
2. **Derinlik ölçeklemesi** — rakipler sizinle büyür (§11.3)
3. **Yara/aşınma** — kötü akşamlar sizi doğal olarak zayıflatır, iyi akşamlar güçlendirir (lastik bant)

---

## 12. 1-6 Oyuncuya Ölçeklenme

Grup her akşam tam gelmez. Bu bir kenar durum değil, **birinci sınıf tasarım gereği**.

### 12.1 Otomat Sistemi

Kovan'ın boş postları **Otomat**larla doldurulur — sınırlı, aptal, yeterli yapay mürettebat:

- Otomat bir postu insanın **%55 verimiyle** çalıştırır
- Sadece **emirle** iş yapar: tarayıcıdan veya dümenden "Otomat 2 → sancak tareti" gibi tek tıkla atanır
- Aynı anda en fazla `6 - oyuncu_sayısı` otomat aktif olabilir

| Oyuncu | Otomat | Nasıl hissettirir |
|---|---|---|
| 1 | 5 | Kaptan modu. Sen sürekli post değiştirirsin, otomatlar hattı tutar. Yavaş, sakin, tek kişilik akşam oyunu. |
| 2 | 4 | Klasik ikili: biri dümen+tarayıcı, diğeri dalış+tamir. |
| 3-4 | 3-2 | **Tatlı nokta.** Gerçek rol akışkanlığı başlar. |
| 5-6 | 1-0 | Tam kadro. Otomat yok, her post insan. Rakipler bir kademe sert gelir, ödül %20 artar. |

### 12.2 Ölçekleme Kuralı

Rakip mürettebat gücü ve yatak değerleri şu formülle ayarlanır:

```
zorluk_çarpanı = 0.55 + (0.09 × oyuncu_sayısı) + (0.12 × derinlik)
ödül_çarpanı   = 0.70 + (0.06 × oyuncu_sayısı) + (0.12 × derinlik)
```

Kalabalık oynamak **daha zor ama daha kârlı**. Az kişi oynamak **daha kolay ama daha yavaş ilerletir**. Kimse cezalandırılmaz, kimse sömüremez.

---

## 13. Sıkılmama Motoru

FIFA Clubs'ta yıllarca aynı futbolu oynuyorsunuz. Sebep içerik çeşitliliği değil, **her maçın farklı çıkması**. ÇÖKÜŞ'te bunu üreten beş kaynak:

**1. Prosedürel sistem.** Her sefer 5-6 yatak, ~20 arketipten çekilir; konumları, zenginlikleri, aralarındaki mesafe değişir. Harita ezberlenemez ama okunabilir.

**2. Sistem değiştiricileri.** Her sefer 1-2 tanesi aktif:

| Değiştirici | Etki |
|---|---|
| Nebula | Tarayıcı menzili -%60. Her şey göz ve kulakla. |
| İyon Fırtınası | Periyodik olarak tüm kalkanlar 15 sn düşer. |
| Ölü Yıldız | Ambient ışık yok. Fener ve patlama ışığıyla oynanır. |
| Enkaz Tarlası | Harita boyunca fizik engelleri; Kovan manevrası kritikleşir. |
| Sıcak Çekirdek | Yataklar %40 daha zengin, Çöküş %25 daha hızlı. |

> **Uygulandı (Faz 3, `shared/sim/sefer.ts`):** değiştiriciler sefer tohumundan çekilir, hangarda ve HUD'da görünür.
> - **Nebula:** Kovan tarayıcısı ×0.4. Radar artık her seferde yalnızca **görülen** düşmanı çizer: Kovan tarayıcı menzilinde ya da bir avcımızın göz menzilinde (nebulada o da ×0.4).
> - **İyon Fırtınası:** her 100 sn'nin son 15 sn'si. Kalkanlar sıfırlanır, dolmaz; Kovan'ın kalkan pipi ve Kalkan Jeneratörü işlemez. 10 sn önce anons.
> - **Ölü Yıldız:** sahne ışığı %4, gök perdelenir. Kameranın üstünde kısa menzilli bir fener var.
> - **Enkaz Tarlası:** ilk Çöküş halkasının içinde 6 kaya kümesi; Kapı'nın yörünge bandı boş. Kayalar **yalnızca Kovan'ları** durdurur, avcılar arasından geçer.
> - **Sıcak Çekirdek:** bütün zaman çizelgesi (Çöküş, Kapı, son) %25 hızlı akar (süre ÷1.25).
>
> GOD MODE'dan hangarda elle açılıp kapatılabilirler.

**3. Sözleşmeler.** Kalkıştan önce 3 karttan biri seçilir: "sağlam bir reaktör çekirdeği getir", "Kancalar'ın Kovan'ını enkaz moduna sok", "üç yatağı tam yağmala", "Kapı'dan ilk sen çık". Sözleşme bonusu kayda değer olmalı (+%25-40) ki gecenin gündemini belirlesin.

> **Uygulandı (Faz 3):** hangarda 3 kart, biri seçilir (seçmemek de serbest). Kartlar şunlar:
>
> | Kart | Şart | Prim |
> |---|---|---|
> | Reaktör Çekirdeği | Ambarda 12 Çekirdek | +%25 |
> | Tam Yağma | 3 yatağı sonuna kadar boşalt | +%30 |
> | Öncü | Kapı'dan Kancalar'dan önce çık | +%35 |
> | Kanca Avı | Kancalar'ın Kovan'ını enkaz moduna sok | +%40 |
>
> Sistemde yeterli Çekirdek yoksa o kart çıkmaz. Prim yalnızca Kapı'dan çıkılırsa ödenir. İlerleme seferde sol panelde görünür.

**4. Gemi kimliği.** 8 yuva, 20+ modül, karşılıklı dışlayan bütçeler. İki mürettebatın Kovan'ı asla aynı olmaz. Yeni bir yapı denemek yeni bir oyun gibi hissettirir (TFT komp mantığı).

**5. Husumet.** Rakiplerin sizi hatırlaması (§10.2), akşamlar arası anlatı üretir.

---

## 14. Muhabbet Dostu Tasarım Kuralları

Bu bölüm bir "nice to have" değil, kabul kriteridir. Arkadaş grubunun sesli sohbette rahat olması oyunun **birincil işlevi**.

- **Her yatağın, her rakip Kovan'ın, her yönün konuşulabilir bir adı vardır.** "Şurada" değil, "İkinci Maden, saat 4 yönü".
- **Kritik uyarılar sesli ve görsel, en az 15 saniye önceden.** Çöküş, Kapı, Kovan gövde eşikleri.
- **Hiçbir post 100% dikkat istemez.** Dümen ve tarayıcı kasten "yarı dikkat" tasarlanır — bu koltuklarda oturan kişi masayı yönetir.
- **Ölüm cezası konuşmayı kesmez.** 15 saniye yeniden doğma, ölüm ekranı değil, Kovan'dan çıkışı bekleme.
- **Menü yok.** Modül takma, onarım, rafineri — hepsi dünyanın içinde, oyun akarken.

---

## 15. İlk Denge Tablosu

Prototip için başlangıç sayıları. Bunlar test edilip değişecek, ama koda girecek ilk değerler bunlar.

Kodda `shared/sim/balance.ts`. Can ve hasar **×10 ölçekte** (DarkOrbit sayıları): oranlar aynı, rakamlar büyük okunur.

| Parametre | Değer |
|---|---|
| Sefer süresi | 12 dk test (hedef 22 dk) |
| Sistem yarıçapı | 18.000 birim (gezegenler gök katmanında, çarpışmasız — §21) |
| Kapı yarıçapı / şarjı | 800 birim / 90 sn |
| Çöküş kademeleri | 13.500 → 10.200 → 7.800 → 5.700 |
| Çöküş hasarı | %1.5 gövde / sn |
| Kovan gövde (temel) | 120.000 |
| Kovan hızı / dönüş | 90 birim/sn / 8°/sn (dönüş merkezi kıçta) |
| Taret | 3.500 / atış, 2.4 sn şarj, 1.400 menzil, 600 birim/sn balistik mermi |
| Avcı gövde + kalkan | 4.000 + 4.000; kalkan %80 emer, çatışmadan 4 sn sonra %5/sn dolar |
| Avcı hızı | 235 birim/sn (dolu kargoyla 170); **botlar ×2/3**, hedefin çevresinde 300 br'lik çemberde döner |
| Avcı lazeri | **saniyede bir salvo**: 4 ışın × 150, **400 menzil** (en geniş zoom'da ekranın yarısı), güdümlü, %10 ıska, ±%12 zar |
| Avcı roketi | 1.300, 5 sn şarj, 520 menzil |
| Yatak savunma dronu | 2.200 can, 160 hasar / 1.5 sn, 280 menzil, 157 birim/sn |
| Avcı yeniden doğma | 15 sn (Enkaz modunda 40 sn) |
| Avcı kargo | 6 birim (Yük konfigi 8) |
| Yatak yağma süresi | 45 sn (tam boşaltma), 8 sn'de 1 birim |
| Yatak toplam değeri | 18-30 birim (Derin Yatak 45-70) |
| Tehlike dolum | 0→100 / 90 sn |
| Rafineri modül üretimi | 20-60 sn |
| Bir seferin yakıt bedeli | 40 (ortalama sefer 55-90 yakıt getirir) |
| Modül yuvası | 8 (Derinlik V'te 10, VIII'de 12) |
| Reaktör | 10 pip |

---

## 16. Teknik Plan — Hibrit Yeniden Yazım

Karar: **render/kontrol/varlık katmanı korunur, oyun mantığı ve netcode sıfırdan yazılır.** Aşağıda mevcut 16.000 satırın kaderi dosya dosya.

### 16.1 Korunuyor (dokunulmadan veya küçük düzenlemeyle)

| Dosya / Alan | Neden |
|---|---|
| `rendering/SceneManager.ts` | Kamera, ACESFilmic pipeline, render döngüsü — çalışıyor |
| `rendering/ShipFactory.ts` | Model yükleme + takım renklendirme; renklendirme "mürettebat rengi"ne dönüşür |
| `rendering/ModelLibrary.ts`, `EffectsManager.ts`, `ProjectileRenderer.ts` | Görsel altyapı, havuzlama, patlama efektleri |
| `rendering/SpaceEnvironment.ts` | HDRI + yıldız alanı |
| `core/InputManager.ts` | **Kritik.** Tık-hareket raycast + zemin düzlemi. Oyunun kimliği bu. |
| `core/EventBus.ts` | Sağlam, sadeleştirilerek kalır |
| `ui/hud/**` | Bileşen tabanlı HUD + DOMBatcher — yeni panellerin temeli |
| `ui/screens/**` | Loading, MainMenu, Lobby, Room — sefer öncesi akışa uyarlanır |
| `public/assets/**` | 7 model + 4 HDRI. `titan.glb` Kovan adayı, `base.glb` istasyon yatağı, `bonus_box.glb` kargo konteyneri, `portal.glb` **Kapı** olur. |

### 16.2 Siliniyor

| Dosya | Neden |
|---|---|
| `systems/TicketManager.ts` | Ticket/takım savaşı kavramı yok |
| Earth/Mars takım sistemi (`constants/index.ts` TEAM_COLORS, ilgili mantık) | Mürettebat kimliğine dönüşür |
| `config/SectorConfig.ts` (3 sabit sektör) | Prosedürel sistem üreticisi gelir |
| `world/SectorManager.ts` sektör geçiş mantığı | Tek sistem, tek harita, portal geçişi yok |
| `systems/LobbySystem.ts` (mevcut hali) | Mürettebat/hangar akışına yeniden yazılır |

### 16.3 Dönüştürülüyor

| Mevcut | Yeni hali |
|---|---|
| `systems/RadiationSystem.ts` | **`CollapseSystem`** — daralan cephe, kademe zamanlaması, hasar |
| `systems/LootSystem.ts` | **`SalvageSystem`** — yatak yağma, tehlike göstergesi, kargo zinciri |
| `systems/DeathSystem.ts` | Avcı ölümü → kargo düşürme + Kovan'dan yeniden doğma; üsse dönüş yok |
| `entities/BotShip.ts`, `AIShip.ts` | Rakip mürettebatın **avcı katmanı** olur (§10.3) |
| `systems/CombatSystem.ts` | Avcı savaşı kalır; **mermi yolculuk süreli topçu** modeli eklenir |
| `world/SectorInstance.ts` | **`StarSystem`** — prosedürel yatak yerleşimi, değiştiriciler |
| `ui/StarMap.ts` | **Tarayıcı postunun** ana ekranı olur |

### 16.4 Sıfırdan Yazılıyor

| Modül | İş |
|---|---|
| `sim/` (paylaşılan) | **Deterministik oyun simülasyonu.** Three.js'e bağımlı DEĞİL. Hem sunucuda hem istemcide aynı kod çalışır. Bu, tüm mimarinin temel taşı. |
| `sim/Mothership.ts` | Kovan durumu, postlar, gövde, yarıklar, tonaj/güç bütçesi |
| `sim/DockingSystem.ts` | Post kenetlenme/ayrılma, kamera devri, ambar ağzı |
| `sim/ModuleSystem.ts` | Modül yuvaları, tonaj/güç hesabı, sefer içi kurulum |
| `sim/RefinerySystem.ts` | Üretim kuyruğu |
| `sim/GateSystem.ts` | Kapı şarjı, kesinti, çıkış |
| `sim/SystemGenerator.ts` | Prosedürel yıldız sistemi (tohumlu, sunucu tarafından üretilir) |
| `ai/RivalCrew.ts` | Filo + post + avcı katmanlı rakip mürettebat |
| `meta/` | Kalıcı veri: Kovan, yaralar, modüller, Derinlik, husumet, kaynaklar |
| `net/` | Sunucu otoriteli netcode (§17) |

### 16.5 Otorite Değişikliği — En Önemli Teknik Karar

Mevcut mimari **client-authoritative relay** (`copilot-instructions.md §4.3`). Kalıcı ilerlemeyle bu **kabul edilemez**: tek bir değiştirilmiş istemci tüm mürettebatın haftalarca biriktirdiği gemiyi çöpe çevirir. Ayrıca 5 rakip mürettebatın AI'ı istemcide koşarsa herkeste farklı sonuç çıkar.

**Yeni model: sunucu otoriteli, niyet tabanlı.**

```
İstemci                          Sunucu (Node, headless, Three.js YOK)
───────                          ──────────────────────────────────────
Niyet gönderir  ──────────────>  sim/ çalıştırır (20 Hz)
  "şuraya git"                     ├ Kovan fiziği
  "şunu kilitle"                   ├ Rakip mürettebat AI
  "posta kenetlen"                 ├ Yağma, hasar, Kapı
  "bu modülü tak"                  └ Kalıcı veriye yazma
                <──────────────  Durum anlık görüntüsü (20 Hz, delta)
Kendi avcısını tahmin eder
Diğer her şeyi enterpole eder
```

**Tık-hareket kontrolü bu mimari için ideal.** Niyetler seyrek ve küçük (saniyede birkaç paket), 100-150 ms gecikme oyun hissini bozmuyor — çünkü zaten refleks oyunu değil. WASD tabanlı bir oyunda bu netcode zor olurdu; burada kolay.

`sim/` hem sunucuda hem istemcide çalıştığı için tek kaynak, tek doğru. Sunucu Node tarafında `sim/` + `ai/` + `meta/` koşar; istemci aynı `sim/`'i tahmin için kullanır.

### 16.6 Kalıcı Veri

- **Faz 2:** sunucu tarafında mürettebat başına bir JSON dosyası (`data/crews/<id>.json`). Basit, yeterli, kolay yedeklenir. *Uygulandı:* sunucu tek mürettebat barındırdığı için tek dosya, `data/crews/kovan.json`; kayıt değişince geçici dosyaya yazılıp yeniden adlandırılır (yarım yazım eski kaydı bozmaz). `data/` `.gitignore`'da.
- **Faz 3+:** SQLite'a taşınır (sefer geçmişi, istatistik, husumet tablosu).
- İstemci **asla** kalıcı veriye doğrudan yazmaz.

### 16.7 Yeni Dizin Yapısı

```
Space/
├─ shared/sim/          # Deterministik simülasyon (istemci + sunucu)
│   ├─ Mothership.ts  ModuleSystem.ts  DockingSystem.ts
│   ├─ SalvageSystem.ts  CollapseSystem.ts  GateSystem.ts
│   ├─ RefinerySystem.ts  SystemGenerator.ts  Combat.ts
│   └─ types.ts
├─ shared/ai/           # RivalCrew (filo/post/avcı katmanları)
├─ shared/data/         # Modül, yatak, değiştirici, mürettebat tanımları
├─ client/
│   ├─ rendering/       # KORUNDU
│   ├─ input/           # KORUNDU (InputManager)
│   ├─ ui/              # KORUNDU + yeni postlar/hangar
│   ├─ net/             # Tahmin + enterpolasyon
│   └─ main.ts
├─ server/
│   ├─ GameServer.ts    # Oda + 20 Hz sim döngüsü
│   ├─ meta/            # Kalıcı mürettebat verisi
│   └─ index.ts
└─ data/crews/          # JSON kalıcılık
```

### 16.8 Güncel Durum (Faz 2 sonu)

Plandaki dizinler yerine oluşan gerçek yapı:

```
shared/sim/        deterministik sim (Three.js yok) — world, fighter, mothership,
                   posts, salvage, collapse, gate, system (yıldız sistemi),
                   sefer (değiştirici + sözleşme), combat, drones, rival, collision,
                   balance, meta (kalıcı kayıt, yara, modül, Derinlik — saf
                   fonksiyonlar), selfcheck (42 blok)
src/cokus/         istemci — main (giriş, döngü), net, predict (kendi avcını tahmin),
                   render (oyun düzlemi), gok (gök katmanı), bodies (gezegen/yıldız
                   gölgelendiricileri), do (DarkOrbit varlıkları + efektler), hud, postpanel,
                   hangar (seferler arası ekran)
server/src/        CokusServer.ts — 20 Hz otoriteli sim, niyet paketleri, tam snapshot,
                   data/crews/kovan.json kalıcılığı
tools/             do_varlik.py — DarkOrbit varlık dönüştürücü (§21)
```

Çizim üç geçiş: arka plan (nebula + yıldız tozu) → **gök katmanı** (yıldız,
gezegenler; ayrı ortografik kamera, ×0.3 paralaks) → derinlik temizlenir →
oyun düzlemi. Gezegen ne kadar büyük olursa olsun gemilerin önüne geçemez.

Akış: dünya **hangar** fazında doğar → SEFERE ÇIK (yakıt, modül etkileri, ölçekleme)
→ sefer → `seferiKapat` sonucu kayda işler → sonuç ekranı → HANGARA DÖN (yeni dünya,
aynı kayıt). Mürettebatın hepsi ayrılırsa süren sefer kayda işlenmeden sıfırlanır.

---

## 17. Yol Haritası

Her faz **oynanabilir** bir şeyle biter. "Altyapı fazı" yok — her fazın sonunda akşam açıp oynayabilmelisiniz.

### Faz 0 — Dikey Dilim *(hedef: 1-2 hafta)* ✅
**Amaç:** Döngünün eğlenceli olup olmadığını kanıtlamak. Meta yok, kalıcılık yok.

- 1 Kovan, 2 oyuncu, dümen + 2 taret postu
- 1 yatak, yağma → kargo → ambar zinciri
- Çöküş cephesi (2 kademe), merkezde Kapı, 90 sn şarj, çıkış ekranı
- Rakip yok. Sadece: uç, yağmala, getir, kaç.
- **Kabul kriteri:** Üç kişi 20 dakika oynayıp "bir daha" diyor mu?

### Faz 1 — Tam Sefer *(3-4 hafta)* ✅
- Ek: prosedürel yıldız sistemi (7 yıldız türü, 3-5 gezegen, yörüngede dönen yataklar), Kovan çarpışması, TEST paneli
  - *Sonradan:* yataklar çarpışmasız, düzlemin hemen altında. TEST paneli **GOD MODE** oldu: hız, ölümsüzlük, kaynak/Derinlik/yara/modül, ilerlemeyi sıfırla, değiştirici, sefer kısayolları; hangarda da çalışır.
- 4 kademeli Çöküş, 5-6 yatak, 6 arketip
- Tüm postlar (reaktör, tarayıcı, rafineri) + gövde yarığı onarımı
- 1 rakip mürettebat (Kancalar), tam üç katmanlı AI
- Sunucu otoriteli netcode tamamlanır
- Sonuç ekranı, otomat sistemi (1-6 kişi)
- **Kabul kriteri:** Bir akşam üst üste 3 sefer oynanabiliyor.

### Faz 1.5 — DarkOrbit Paritesi ✅
- Savaş kontrolleri, güdümlü lazer, menzil savaşı, hasar sayıları, gemi adları (§7, §21)
- DarkOrbit modelleri, lazerleri, efektleri, gezegenleri ve nebulaları (`tools/do_varlik.py`)
- Gök katmanı: gezegenler/yıldız gemilerin çok altında, dev, çarpışmasız

### Faz 2 — Meta *(3-4 hafta)* ✅
- DarkOrbit'ten: iki konfig (**C**: Yük ⇄ Kavga, 3 sn silah susar) + 7 **dron formasyonu** (**V**, yana güç), rütbe ikonlu Derinlik, NPC aileli yatak savunması (`docs/DARKORBIT_REFERANS.md` §12)
- Kalıcı Kovan (`data/crews/kovan.json`), yara izi modeli, onarım ekonomisi, Enkaz Modu (§6.2)
- Modül sistemi (12 modül), tonaj/güç bütçesi, hangar ekranı
- Derinlik kademesi I-V, kaynaklar, yakıt ekonomisi, §12.2 ölçekleme
- **Kabul kriteri:** İki hafta sonra gemi gözle görülür şekilde "sizin" mi?
- *Ertelenen:* ~~öncelik primi (+2 Derinlik)~~ (Faz 3'te geldi), Blueprint açma (Veri şimdilik doğrudan üretime gidiyor), yara/iz görselleri gövdede, Derinlik V gövde parçası.

### Faz 3 — Yaşam *(4-6 hafta)*
- 5 rakip mürettebat + husumet sistemi
- Sözleşmeler, sistem değiştiricileri, öncelik primi ✅ (§13, §5.1)
- 20+ modül, blueprint/Veri ekonomisi, Derinlik VI-X
- Gemi adı, boyama, iz görselleri
- DarkOrbit'ten: avcı gövdeleri + yetenekleri, özel cephane/roket/mayın (rafineri ürünü), tech'ler Kovan modülü olarak
- **Kabul kriteri:** 20 sefer sonra hâlâ farklı akşamlar mı çıkıyor?

### Faz 4 — PvP *(açık uçlu)*
- Rakip mürettebat yuvalarından biri oyuncu mürettebatına açılır
- Aynı sisteme iki gerçek Kovan
- **Bu faz baştan mümkün kılındı:** NPC'ler oyuncu kurallarıyla oynuyor, sim sunucuda, otorite doğru yerde. Faz 4 bir yeniden yazım değil, bir yuva değişimi.

---

## 18. Riskler ve Karşı Önlemler

| Risk | Neden gerçek | Karşı önlem |
|---|---|---|
| **Kalıcı gemi, battle royale dengesini bozar** | Klasik problem. Snowball eden mürettebat rakipleri ezer. | Üçlü fren: tonaj/güç bütçesi + Derinlik ölçeklemesi + yara lastiği (§11.4) |
| **Post sistemi tek kişiyi sıkabilir** | Dümende oturan kişi 10 dakika hiçbir şey yapmazsa oyunu bırakır. | Dümen aynı zamanda **sisteme rota çizer ve yatak önceliği belirler** — pasif değil, stratejik koltuk. Ayrıca post değiştirmek 1 saniye. |
| **Rakip mürettebat AI'ı çok iş** | Üç katmanlı filo AI'ı, projenin en büyük tek kalemi. | Faz 1'de **tek** rakip. Katmanlar bağımsız geliştirilebilir; avcı katmanı zaten kodda var. |
| **22 dakika uzun gelebilir** | Sefer ortasında kopma riski. | Aşama geçişleri doğal duraklar. Faz 0'da 12 dakikayla test edip yukarı çıkın. |
| **Sunucu otoriteli geçiş mevcut kodun çoğunu bozar** | Doğru. | Bu yüzden `shared/sim/` sıfırdan yazılıyor ve render katmanına hiç dokunmuyor. Ayrık kalırlarsa ikisi de sağ kalır. |
| **Prosedürel harita "her yer aynı" hissi verir** | Prosedürel içeriğin klasik tuzağı. | Yataklar el yapımı arketipler, sadece **yerleşimleri** prosedürel. Sistem değiştiricileri her sefere farklı bir renk verir. |
| **Kapsam patlaması** | En büyük risk. Vibe coding'in doğal sonucu. | Faz kapıları sert. Faz 0'da meta yazmak yasak. Her fazın kabul kriteri "oynanabiliyor mu", "bitti mi" değil. |

---

## 19. Faz 0 — Uygulanabilir Tanım

Bir sonraki adım net olsun diye Faz 0'ın tam kapsamı:

**Yapılacak:**
1. `shared/sim/` iskeleti: `Mothership`, `Fighter`, `Salvage`, `Collapse`, `Gate` — Three.js bağımlılığı sıfır
2. Sunucu 20 Hz sim döngüsü, niyet paketleri, delta durum yayını
3. İstemci: mevcut `SceneManager` + `InputManager` + `ShipFactory` üzerine yeni sim bağlanır
4. Kovan olarak `titan.glb`, ölçek ×6, üzerine 3 post noktası (dümen + 2 taret)
5. Kenetlenme: posta uç, **E**, kamera devri, **E** ile ayrıl
6. 1 yatak: `base.glb`, 45 sn yağma, `bonus_box.glb` kargo görseli
7. Ambar ağzı: içine uç, kargo boşalt, HUD'da ambar sayacı
8. `CollapseSystem`: 2 kademe, görsel cephe, %1.5/sn hasar
9. `GateSystem`: `portal.glb`, 800 birim yarıçap, 90 sn şarj, çıkış ekranı
10. Sonuç ekranı: kaç birim çıkarıldı

**Yapılmayacak (Faz 0'da yasak):** modüller, rafineri, rakipler, yaralar, Derinlik, otomatlar, sözleşmeler, kalıcılık, reaktör, tarayıcı.

**Kabul testi:** Üç kişi, 12 dakikalık kısaltılmış sefer, üst üste iki tur. İkinci turdan sonra "bir tur daha" deniyorsa döngü doğrudur ve Faz 1'e geçilir. Denmiyorsa **Faz 1'e geçilmez** — döngü düzeltilir.

---

## 20. İsim Önerileri

| İsim | Ton |
|---|---|
| **ÇÖKÜŞ** / COLLAPSE | Doğrudan, mekaniği anlatıyor |
| **HURDACI** / SCAVENGER | Mürettebatın kimliği |
| **KOVAN** | Ana geminin merkeziliği |
| **SON KAPI** | Çıkış anını öne çıkarır |
| **DERİN YÖRÜNGE** | Derinlik kademesiyle uyumlu |

---

## 21. DarkOrbit Paritesi

ÇÖKÜŞ, **DarkOrbit gibi görünür ve DarkOrbit gibi savaşır**; ana amacı (kooperatif yağma-ve-kaçış, kalıcı Kovan) farklıdır.

1. **Görünüş:** Gemiler, lazerler, kalkan darbesi, patlama, gezegenler ve nebulalar DarkOrbit'in kendi varlıklarıdır (`Darkorbit Files/` → `tools/do_varlik.py` → `public/assets/do/`). Yalnızca yerel kullanım, `.gitignore`'da. Her birinin prosedürel yedeği var, klasör yoksa oyun eski görsellerle çalışır. Düşük çözünürlüklü DarkOrbit gezegenleri ayıklandı. Karşılığı kalmayan türler (çorak, buzul, halkalı gaz) prosedürel çizilir.
2. **Savaş:** kurallar DarkOrbit emülatöründen okundu ve uygulandı (seç ≠ saldır, güdümlü lazer, %10 ıska, %80 kalkan emilimi, menzil savaşı). Ayrıntı ve sapmalar: `docs/DARKORBIT_REFERANS.md` §3.
3. **İlerleme — anayasa önce gelir.** DarkOrbit'in dikey gücü (ekipman seviyeleri, seviyeyle büyüyen istatistik) **alınmaz** (§2.5). Formasyonlar, konfigler, cephane türleri, gemi yetenekleri gibi **yana** güç veren mekanikler alınır. Rütbe ve seviye kozmetiktir. Eşleme tablosu: `docs/DARKORBIT_REFERANS.md` §12.
4. **Ekran ölçeği:** zoom aralığı eski oyunla aynı (50-350). DarkOrbit'teki gibi menzilin kıyısındaki hedef ekranın kenarında görünsün diye menziller buna göre ölçeklendi (lazer 400).
5. **Meta (Faz 2):** Derinlik = DarkOrbit rütbe ikonu, yatak savunması Derinliğe göre DarkOrbit NPC ailesi (Streuner → Lordakia → Mordon → Saimon → Sibelon), etiketleri `-=[ Ad ]=-`. Konfig ve formasyonlar emülatör değerleriyle (§7).

---

*Bu belge yaşayan bir belgedir. Faz 0 testinden sonra §15 denge tablosu ve §5 zaman çizelgesi kesinlikle değişecektir — değişmesi beklenen tek bölümler bunlar. §2 Tasarım Anayasası ise değişmemelidir.*
