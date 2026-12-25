# ÇÖKÜŞ: buradan bitişe plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Faz 1'i biten ÇÖKÜŞ'ü beş perdelik, kendi gemisi ve kendi görünüşü olan bitmiş bir oyuna getirmek.

**Architecture:** Beş bölüm (A–E). Her bölüm tek başına oynanır ve bir soruyla biter; cevap "hayır"sa sonrakine geçilmez. Kural `shared/oyun/`'da yaşar ve orada denetlenir, istemci yalnız çizer.

**Tech Stack:** TypeScript, Three.js, ws, tsx, Vite; modeller Blender 5.3 (`tools/*.py`) ve Meshy.

**Spec:** `docs/TASARIM.md` (bugünkü oyun ve kararlar), `docs/PERDE1_METIN.md` (1. perde metni), `docs/taslak/gemi-2.png` (onaylanan gemi ve beş parçası), `docs/GEMI_PROMPTLARI.md` (parça görsellerinin promptları). Bu planla TASARIM çelişirse bu plan geçerlidir; her bölümün sonunda TASARIM ona göre düzeltilir.

---

## Kısaca

| Bölüm | Ne oynayacaksın | Biterken soracağım |
|---|---|---|
| **A** Ufak düzeltmeler | Gerçek maden ve Kredi parçaları, dengeli Çoğaltıcı | Yerdekiler artık eşya gibi duruyor mu? |
| **B** Gemi, seviye, hanedan | Küçük bir kokpitle başlar, onu büyütürsün | "Bu benim gemim" diyor musun? |
| **C** Açılış, muhafızlar, 1. perde | Film gibi başlayan, takılmayan ilk saat | Açılışı bir arkadaşına göstermek ister misin? |
| **D** İstasyonlar ve modeller | Her yıldızda başka duran istasyonlar; DarkOrbit'ten iz yok | Ekran görüntüsü kendi oyununa mı benziyor? |
| **E** 2–5. perdeler ve final | Hanedan savaşından merkezin patlamasına | Sonu akılda kalıyor mu? |

**Önceki plandan dört fark, nedeniyle:**
1. **Gemi, açılıştan önce geliyor.** Açılışta kamera geminin üstüne iniyor, eğitim de ızgarayı öğretiyor. Gemi sonra değişirse ikisini de iki kez yapardım.
2. **Çekirdek 18 değil 20 kare, sonu 47 değil 49.** Ölçtüm: 18 kareye Lazer, Roket, iki Motor, Kalkan ve Çoğaltıcı ilk yeni silahla birlikte sığmıyor. 20 karede yedi ayrı dizilim var.
3. **"10, 20, 30. seviyede evre" kalktı.** Tek kural var: açık kareye değen kareyi açarsın. Bir parçanın ilk karesini açınca o parça gemiye kenetlenir.
4. **Gövdeni 2. perdede değil Otrar'a ilk yanaştığında seçersin.** Küçük kokpitle bir perde boyu uçmak yerine ilk çeyrek saatte gemin büyür. Hangi hanedanın motorunu taşıdığın ise 2. perdede başına iş açar.

**Görseller ve kredi:** Görselleri sen Gemini'de üretirsin, promptu ben yazarım. Meshy yalnız üç boyutlu model için harcanır (bugün 1.357 kredi var): B için en çok 360, D için en çok 200. Her harcamadan önce tutarı söyleyip onay isterim.

---

## Global Constraints

- **Yerel commit, push yok.** Her görev ayrı commit. Commit sonu: `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.
- **Kolaylaştırma yok:** düşme oranı ve Öz bedeli gevşetilmez. Oyuncuyu güçlendiren iş ölçülür, karşılığı düşmana verilir.
- **1.0'a kadar yok:** yeni maden, para, Halka, PvP, mod.
- **Kod kimlikleri değişmez** (`demirkor`, `ayaz`, `Sultanhanı`…); yalnız görünen ad değişir. Eski kayıtta parça kaybolmaz.
- **Yazı kuralı:** bugünün Türkçesi; her replik kim, ne ya da nerede sorusunu cevaplar; bilmece, şiir, ünlem, BÜYÜK HARF yok. Nadirliğin adı yazmaz.
- **Görünüş:** yeni bir görünüşte önce tek görsel gösterilir. Düz küp, küre, ikosfer model olarak girmez. Halka gemiyi çember gibi sarmaz; sekizgen altın süs yok.
- **Görsel üretimi kullanıcıda** (Gemini); prompt burada yazılır. **Kredi** (Meshy, Magnific) sormadan harcanmaz. DarkOrbit varlığı git'e girmez. Yankılı ses yok.
- **Test sunucusu 4003/4000.** 3000/3003, `osman.json`'un aslı ve ana klasör kullanıcının.
- **"Denetim"** her görevde şudur: `python tools/denetim.py` → son satır `HEPSI GECTI` (A1 ekler). Kural değişikliği `shared/oyun/kontrol.ts`'e, ekran hesabı `src/oyun/kontrol.ts`'e denetim yazar; önce yazılır, kaldığı görülür. Örneklerdeki `yakin(a, b)` ±%1'dir; öbür yardımcı adlar denetimin içinde yazılır.
- **"Canlı bakış"**: 4003'te test pilotuyla önce ve sonra ekran görüntüsü. Sonunda sunucu kapanır, `.claude/launch.json` geri alınır, test pilotu silinir.

## Review Focus

1. **Eski kayıtla giren pilot** (34 kare, beş gemi, plakalar, iki Halka): hiçbir parça, Halka ya da Kredi kaybolmaz. → B3
2. **Dolu ızgarada hanedan değiştiren pilot:** kanattaki parçalar ambara iner, açtığı kareler puan olarak geri gelir. → B5
3. **Parti içinde karışık seviye:** 1. seviye arkadaş 25. seviyenin yerinde taşınarak bedava seviye alamaz, ama kendi vurduğu kadarını alır. → B2
4. **Kamera sahnesi oynarken saldırı, ölüm, bağlantı kopması ya da tuş:** kontrol en geç bir tuşla geri gelir, sahne ikinci kez oynamaz. → C1
5. **Hikâye odasında bağlantısı kopan pilot:** geri gelince aynı adımdan, aynı yerden sürer. → E1

---

# Bölüm A: ufak düzeltmeler

### Task A1: Yerdeki Kredi ve maden gerçek parça olur

**Files:**
- Create: `tools/yerdeki_pisir.py`, `public/assets/model/kredi.glb`, `public/assets/model/maden.glb`, `src/oyun/yerdekiCizim.ts`, `tools/denetim.py`
- Modify: `src/oyun/modeller.ts` (`MODEL`), `src/oyun/sahne.ts:702-720` (`zerre`), `tools/model_denetle.mjs` (iki yeni satır)

**Interfaces:**
- Produces: `class YerdekiCizim { constructor(sahne: THREE.Scene); basla(): void; ekle(x: number, y: number, z: number, id: number, t: number, m?: MadenTur, olcek?: number): void; bitir(): void }`

**Görünüş kararı** (ikisi de `esya_pisir.py`'nin yöntemiyle, yüksekten düşüğe pişirilerek):
- **Kredi:** avuç içi kalınlığında, pahlı kenarlı, iki ucu kertikli metal külçe; yüzünde tek derin çizgi. Fırçalanmış koyu bronz. Işık saçmaz, yalnız yıldız ışığını yansıtır. En çok 700 üçgen.
- **Maden:** kırık kaya parçasının içinden çıkan üç kısa kristal. Kaya koyu gri, kristal madenin renginde. Işığı yıldız gibi parlamayacak kadar zayıf (`isik` 0,6). En çok 900 üçgen, iki ayrı mesh: `kaya` ve `kristal`; renk yalnız `kristal`'e verilir.
- **Boy:** Kredi 12 br, maden 20 br (bugünkü ışık 9 ve 17; gemi 72). Ağır ağır döner (0,6 rad/sn), gemiye uçarken küçülür.

- [x] **Step 1:** `tools/denetim.py` yaz: `kontrol.ts`'i bağımsız bloklarına bölüp dört parçada, istemci ve sunucu denetimi, iki tip denetimi, derleme ve `model_denetle.mjs` ile aynı anda, düşük öncelikle koşar. Projeye geçici dosya yazmaz. Biri kalırsa adını ve hatasını yazar, çıkış kodu 1. (Bugün aynı iş dağınık betiklerle 30 sn sürüyor.)
- [x] **Step 2:** `model_denetle.mjs`'ye `kredi` (700 üçgen, boy 12) ve `maden` (900, boy 20) satırlarını ekle. Run: `node tools/model_denetle.mjs` → Expected: `kredi: dosya yok` ile kalır.
- [x] **Step 3:** İki modeli pişir: `blender -b -P tools/yerdeki_pisir.py`. Denetim: sıfır uzunlukta normal 0, sınırlar içinde → geçer.
- [x] **Step 4:** Blender önizlemesini kullanıcıya göster (tek kare, ikisi yan yana, geminin yanında ölçekli). **Beğenilmeden Step 5'e geçilmez.**
- [x] **Step 5:** `YerdekiCizim`: üç `InstancedMesh` (kredi, kaya, kristal), kapasite `KREDI_KAP` (900); taşan parça çizilmez, hata vermez. `sahne.ts`'teki Kredi ve maden `zerre` çağrıları buna geçer. Parça ışıkları (`dusenler`) olduğu gibi kalır.
- [x] **Step 6:** Denetim; canlı bakış (30 Kredi, 7 maden türü yan yana; 60 ve 500 zoom). Commit: `feat(ganimet): Kredi ve maden fiziksel parca`

### Task A2: Çoğaltıcının ek atışları daha zayıf vurur

**Files:** Modify `shared/oyun/parca.ts` (`yapiHesapla`, `SilahYapi`, `saniyelikHasar`, `TURLER.coklu`), `shared/oyun/dunya.ts` (`firlat`, `ates`, `mayinBirak`, `yildirimCak`, `dronlarAtes`, `soklar`), `shared/oyun/sahneler.ts` (iki boss katı), `src/oyun/arayuz/gemi.ts:90`

**Interfaces:**
- Produces: `COKLU_PAY: readonly number[]` = `[0.35, 0.5, 0.35, 0.35, 0.35]`; `SilahYapi.cokluPay: number` (destek yokken 0,35)

**Karar ve ölçümü** (başlangıç gemisi, tek hedefe toplam hasar katı):

| Destek | Gri | Yeşil | Mavi | Mor | Turuncu |
|---|---|---|---|---|---|
| Çoğaltıcı, bugün | ×2,00 | ×2,00 | ×3,00 | ×4,00 | ×5,00 |
| **Çoğaltıcı, yeni** | ×1,35 | ×1,50 | ×1,70 | ×2,05 | ×2,40 |
| Güçlendirici | ×1,20 | ×1,30 | ×1,40 | ×1,60 | ×1,80 |

Ana hedefe giden **ilk** atış tam vurur, bütün ek atışlar %35. Yeşil'de ek atış sayısı griyle aynı olduğu için bugün üç gri birleştirmek hiçbir şey kazandırmıyor; bu yüzden yeşilin payı %50.

- [x] **Step 1: Denetimler**

```ts
// aynı hedefe +2 ek roket: 1 tam + 2 × 0,35
ok(yakin(hasarToplami('roket', { coklu: 2 }), 1500 * 1.7), 'ek roketler %35 vurur');
ok(yakin(ikinciHedefinHasari('yildirim', { coklu: 1 }), 450 * 0.35), 'yandaki düşmana giden atış zayıftır');
ok(yakin(ilkMayin, 1050) && yakin(ikinciMayin, 1050 * 0.35), 'ilk mayın tam, sonraki %35');
ok(dronHasarlari.slice(0, 2).every(h => h === 180) && dronHasarlari[2] === 63, 'iki ana dron tam vurur');
ok(yapi('coklu', 1).silahlar[0].cokluPay === 0.5, 'yeşil Çoğaltıcı griden iyidir');
ok(yakin(saniyelikHasar(yapi('coklu', 2)) / saniyelikHasar(yapi(null)), 1.7), 'ızgaradaki sayı da aynı hesabı yazar');
ok(yakin(eliteDengesi(ekRoket), 0.35 / 2), 'zayıf atış denge çubuğunu da az doldurur');
```
- [x] **Step 2:** Çalıştır, kaldığını gör.
- [x] **Step 3:** `firlat(..., pay = 1)`: atışın hasarı `pay` ile çarpılır, `silah` alanı **olduğu gibi** kalır (denge payı `miktar / s.hasar` bundan doğru çıkar). Mayın ve Şok kayıtlarına `pay` alanı eklenir. İkiz Mızrak'ın +1 roketi de %35'tir.
- [x] **Step 4:** Açılışta verilen Çoğaltıcı zayıfladığı için Namtar'ın `*= 2` ve Nergal'in `bossKat = 2` değerini ölçerek düşür: aynı bot iki muhafızı bugünkü süresinin ±%10'unda yener. Bulunan değer yorumda ölçümüyle yazılır.
- [x] **Step 5:** Metinler: destek ipucu `Fazladan atış ekler. Ek atışlar zayıf vurur`, silah satırı `+2 roket (%35)`. TASARIM §3'e tek satır.
- [x] **Step 6:** Denetim; commit: `feat(savas): Cogalticinin ek atislari zayif vurur`

### Task A3: Bakılmayanları oyna

**Files:** Modify `docs/HATALAR.md`; çıkan **A** önemli hatanın dosyaları

- [x] **Step 1:** Canlıda, ekran görüntüsüyle: Dev Kruvazör'ün yeni kavgası baştan sona · yolda pusu (tehlikeli durakta, `PUSU_SANS` testte 1) · eğitimin 5–15. adımları · Arena ve Kara Borsa ekranı · iki test pilotuyla parti, takas, düello.
- [x] **Step 2:** Bulunanlar `HATALAR.md`'ye önemiyle yazılır. **A** önemliler burada düzelir, her birine denetim eklenir; ötekiler ilgili bölüme bağlanır.
- [x] **Step 3:** Denetim; commit: `fix(tur): canli turda cikan agir hatalar`

**Soru A:** Yerdekiler artık eşya gibi duruyor mu?

---

# Bölüm B: gemi, seviye, hanedan

**Fikir:** Gemi beş parçadan oluşur (kullanıcının `gemi-2.png` üstündeki numaraları). Küçük bir çekirdekle başlarsın, her seviyede bir kare açarsın; bir parçanın ilk karesi açılınca o parça gemiye kenetlenir.

| No | Parça | Kare | İşi (ekranda bu cümle) | Ne zaman |
|---|---|---|---|---|
| 1 | **Çekirdek** | 20, hepsi açık | Senin gemin | başlangıç |
| 2 | **Gövde** | 10 | Üç motorlu arka. Hangi hanedandan aldığın geminin kuralını ve V'sini belirler | Otrar'da seçilir |
| 3 | **Kanatlar** | 4 + 4 | Birbirinin aynası; Roket ya da Mayın'la dolar | Gövde'ye kenetlenir |
| 4 | **Bıçak** | 6 | Kalkan yuvası: üç Kalkan burada tam güçle çalışır | Çekirdeğe kenetlenir |
| 5 | **Top** | 6 | Buraya takılan **tek** silah %40 sert vurur ve gemide dev hâliyle durur | Çekirdeğe kenetlenir |

İlk karende Bıçak mı, Top mu, Gövde mi: ilk gerçek yapı kararı budur ve pilotundur.

**Üretilecek model yedi tane:** çekirdek, kanat (aynası kodla), bıçak, top ve üç hanedan gövdesi. 1, 3, 4, 5 herkeste ortaktır; hanedanın rengiyle boyanır.

**Görünüş kuralı:** üst üste binen keskin plakalar, aralarından görünen koyu iskelet, asimetrik ama dengeli siluet, plakalarda yuvarlak silah yuvaları. Uçak kabini, geniş boş yüzey, düz kutu yok.

### Task B1: Beş parçalı gemi ve kenetler

**Files:** Modify `shared/oyun/parca.ts` (`GEMILER`, `GemiTanim`, `yapiHesapla` `dogrudan`), `shared/oyun/kayit.ts` (`BASLANGIC`), `src/oyun/arayuz/rehber.ts:74`, `tools/denge.mts`, `shared/oyun/kontrol.ts` (eski kareye bağlı ~50 satır)

**Interfaces:**
- Produces:
  - `GEMILER` kimlikleri: **1 çekirdek, 4 Karkas, 2 Zemheri, 5 Sürgün** (3 silinir). Kimlikler korunur ki V yeteneklerinin `gemiId === n` kodu olduğu gibi çalışsın.
  - `KENET: Record<number, readonly [Hucre, Hucre][]>`: uçları birbirine dokunuyor sayılır
  - `acilabilirKareler(gemi: number, acilan: readonly string[]): string[]`: açık bir kareye kenardan ya da kenetle değen kilitli kareler
  - `adaOf(gemi: number, x: number, y: number): 'cekirdek' | 'govde' | 'solKanat' | 'sagKanat' | 'bicak' | 'top'`

12 sütun; üst yarı herkeste aynı, hanedan yalnız Gövde'nin yuvalarını değiştirir (büyük harf açık, küçük harf kilitli). Gövde seçilmeden önceki gemi (1) yalnız üst altı satırdır.

```
üst yarı (hepsi)   Karkas (4)     Zemheri (2)    Sürgün (5)
.....XX.....       ............   ............   ............
.kk..XX..xx.       ..x.kkkk.x..   ..x.xxxx.x..   ..x.xhhx.x..
.kk.KXXK.xx.       .xx.mmmm.xx.   .xx.mmmm.xx.   .xx.mhhm.xx.
.kk.KXXK.xx.       ..x..mm..x..   ..x..mm..x..   ..x..mm..x..
....XXXX....
....MMMM....
```

- 20 açık + 30 kilitli (Bıçak 6, Top 6, Gövde 10, kanatlar 8). Kodla doğrulandı: her kareye ulaşılır, kanatlar `x → 11 − x` ile birebir aynadır, Top'a Şok dışındaki beş silah da sığar.
- **Kenet:** `(2,3)-(4,3)` Bıçak · `(7,3)-(9,3)` Top · `(5,5)-(5,7)` ve `(6,5)-(6,7)` Gövde · `(2,7)-(4,7)` ve `(7,7)-(9,7)` kanatlar.
- **Başlangıç:** Lazer `(5,2,r0)`, Roket `(7,2,r1)`, Motor `(4,5)` ve `(6,5)`. Açılış şunları verir: gri Kalkan `(4,2,r1)`, yeşil Motor (birini değiştirir), yeşil Çoğaltıcı `(6,3)`; Çoğaltıcı ikisine de dokunur. Bekçi'nin Yıldırım'ı `(5,0,r1)`'e sığar.
- **Top kuralı:** parçada tam bir silah varsa `hasar × 1,4`; iki silah varsa hiçbiri almaz. `SilahYapi.dev: boolean` istemciye büyük modeli çizdirir.

- [x] **Step 1: Denetimler**

```ts
for (const g of GEMILER) ok(acikSayisi(g.id) === 20 && hepsineUlasilir(g.id), `${g.ad}: 20 açık kare, kilitlilerin hepsine ulaşılır`);
ok(ayniYerde([1, 2, 4, 5]), 'çekirdek her gövdede aynı karelerdedir');
ok(ayniKume(acilabilirKareler(4, []), ['2,3', '9,3', '5,7', '6,7']), 'başta yalnız Bıçak, Top ve Gövde kenetleri açılır');
ok(!acilabilirKareler(4, []).includes('2,7') && acilabilirKareler(4, ['5,7', '4,7']).includes('2,7'), 'kanat Gövde\'ye kenetlenir');
ok(bagVar(4, TOP_KARELERI, 'guclu@7,3', 'lazer@9,1'), 'çekirdekteki destek kenetin öbür yanındaki silahı besler');
ok(hasar('lazer topta') === 390 * 1.4 && hasar('topta iki silah') === 390, 'Top yalnız tek silahı güçlendirir');
ok(acilisDizilimiSigar(), 'başlangıç, açılış parçaları ve ilk Yıldırım aynı anda takılır');
```
- [x] **Step 2:** Kaldığını gör. **Step 3:** Uygula; `rol`, `fiyat`, `sema`, `halkaYuvasi` alanları silinir (Halka yuvası herkeste bir). `kontrol.ts`, `rehber.ts` ve `denge.mts`'teki kareler yeni yerlere taşınır; bir denetimin **anlamı** değişmez.
- [x] **Step 4:** Denetim; commit: `feat(gemi): bes parcali gemi ve kenetler`

### Task B2: Tecrübe ve seviye

**Files:** Create `shared/oyun/seviye.ts`; Modify `shared/oyun/dunya.ts` (`kazanc`, `dusmanOldu`), `shared/oyun/evren.ts` (`kazancIsle`, hikâye adımı, karşılaşma sonu, `Niyet`), `shared/oyun/ag.ts`, `src/oyun/arayuz/pencereler.ts` (Durum)

**Interfaces:**
- Consumes: `acilabilirKareler` (B1)
- Produces:
  - `SEVIYE_TAVAN = 30`, `ihtiyac(s: number): number` = `Math.round(70 * 1.14 ** (s - 1))`
  - `avPuani(puan: number, dusmanSv: number, pilotSv: number): number`
  - `tecrubeEkle(k: Kayit, n: number): number` (atlanan seviye sayısı)
  - `bosKare(k: Kayit): number` = `seviye − 1 − açılmış kare`; `kareAc(k: Kayit, x: number, y: number): boolean`
  - `Kayit.seviye: number`, `Kayit.tecrube: number`; Niyet `{ t: 'kareAc'; x: number; y: number }`

**Kararlar:** Seviye **yalnız bir kare** verir; kapı ve gizli güç yok. 30. seviyede 29 kare açılmış olur, yani bir kare hep kapalı kalır ve hangisi olacağını pilot seçer. Kaynaklar: av (`D.*.puan`; muhafız 30; ekli lider iki katı), karşılaşma `25 + 5 × yerin seviyesi`, açılış adımı 12, sonraki hikâye adımı o anki ihtiyacın %40'ı. Yerin beklenen düşmanı `1 + (sv − 1) × 13 / 29`; ondan bir seviyeden fazla zayıf olan her seviye için %30 az verir.

- [x] **Step 1: Denetimler**

```ts
ok([1, 10, 20, 29].map(ihtiyac).join() === '70,228,844,2744', 'seviye bedelleri');
ok(avPuani(10, 1, 1) === 10 && yakin(avPuani(10, 1, 5), 7.62) && avPuani(10, 1, 30) === 0 && avPuani(10, 14, 30) === 10, 'zayıf düşman az, denk düşman tam verir');
ok(tecrubeEkle(k, 70 + 80) === 2 && k.seviye === 3 && bosKare(k) === 2, 'iki seviye, iki kare');
ok(!kareAc(k, 9, 1) && kareAc(k, 9, 3) && bosKare(k) === 1, 'yalnız değen kare açılır, puanı harcanır');
ok(tasinan.tecrube < vuran.tecrube * 0.25, 'uzakta bekleyen 1. seviye arkadaş taşınarak büyümez');
ok(tavandaki.tecrube === 0 && tecrubeEkle(tavandaki, 1e6) === 0, '30. seviyede birikmez, taşmaz');
```
Partide pilot payını **vurduğu düşmandan** alır (son 10 sn içinde hasar vermiş olmak yeter), herkes tam alır.
- [x] **Step 2:** Kaldığını gör, uygula, geçir.
- [x] **Step 3:** Ekran: Durum'da Kredi'nin yanında `Sv 7` ve ince dolum çizgisi. Seviye atlayınca Gemi simgesi parlar, tek satır yazar: `7. seviye. Gemide bir kare açabilirsin.`
- [x] **Step 4: Ölçüm.** Avlanan bot 1. seviyede dakikada 18, 5'te 35, 11'de 37 puan topluyor (ölçüldü). Kabul: 2. seviye 3–6 dk, 10. seviyeden 11'e 6–12 dk, 30. seviye toplam 10–14 saat saf av. Tutmazsa yalnız `70` ve `1.14` oynar.
- [x] **Step 5:** Denetim, canlı bakış, commit: `feat(seviye): her seviye bir kare`

### Task B3: Eski kayıtlar yeni gemiye taşınır

**Files:** Modify `shared/oyun/kayit.ts` (`surum: 11`, `kayitDuzelt`), `shared/oyun/evren.ts` (şema ve plaka ödülleri), `shared/oyun/gorev.ts`, `shared/oyun/hikaye.ts`, `src/oyun/arayuz/laboratuvar.ts`

**Interfaces:** Produces `Kayit.surum: 11`, `yenidenDiz(k: Kayit): number` (takılan parça sayısı)

| Eskide | Yenide |
|---|---|
| 34 açık kare + açtıkların + eldeki plakalar | `seviye = min(30, 1 + (açık − 20) + plaka)`; kareler puan olarak gelir, pilot kendisi açar |
| Kavis · Atmaca ve Gölge · Burç · Turna | Gövdesiz çekirdek (Tersane'de bedava seçer) · Zemheri · Karkas · Sürgün |
| Satın alınan gemiler, şemalar | Kredi: 3.500, 5.500, 7.500, 10.000 geri; şema başına 500 |
| Takılı parçalar | `yenidenDiz`: silah, motor, kalkan, zırh, destek sırasıyla yerleşir, sığmayan ambara |
| İkinci Halka | ambara |

Gövde Plakası ve gemi şeması oyundan kalkar. Yerlerine: ara görev ve perde ödülünde tecrübe, Kruvazör'de ve Av'da 6 maden, Laboratuvar'ın plaka satırı silinir.

- [x] **Step 1: Denetimler** (`osman.json`'un kopyasından çıkarılmış küçük örnek kayıtla)

```ts
ok(yeni.parcalar.length === eski.parcalar.filter(p => p.tur !== 'plaka').length, 'hiçbir parça kaybolmaz');
ok(yeni.seviye === 15 && bosKare(yeni) === 14, '34 açık kareli eski gemi 15. seviye olur');
ok(yeni.kredi === eski.kredi + 3500 + 2 * 500, 'gemi ve şema bedeli geri verilir');
ok(yeni.halkalar.length === eski.halkalar.length, 'ikinci Halka ambarda');
ok(JSON.stringify(kayitDuzelt(yeni)) === JSON.stringify(yeni), 'ikinci açılış hiçbir şeyi değiştirmez');
```
- [x] **Step 2:** Uygula, geçir; `osman.json`'un **kopyasını** aç, parça, Kredi ve hikâye adımını karşılaştır.
- [x] **Step 3:** İlk girişte tek satır: `Gemin yeni gövdeye taşındı. Sığmayan parçalar ambarda, 14 kare açabilirsin.`
- [x] **Step 4:** Denetim; commit: `feat(kayit): surum 11, eski gemiler cekirdege tasinir`

### Task B4: Hanedan kuralları

**Files:** Rename `shared/oyun/uretici.ts` → `shared/oyun/hanedan.ts`; Modify `shared/oyun/parca.ts` (`yapiHesapla`), `shared/oyun/evren.ts` (`gemiV`)

**Interfaces:** Produces `HanedanId = 'demirkor' | 'ayaz' | 'surgun'`; `HANEDANLAR: Record<HanedanId, { ad: string; soz: string; kural: string; gemi: 4 | 2 | 5; yuvaAdim: number }>`; `Kayit.hanedan: HanedanId | null`

| Hanedan | Kural (ekranda bu cümle) | Sayı | V |
|---|---|---|---|
| Karkas | Birbirine değen Zırh ve Kalkan tek blok olur, blok büyüdükçe güçlenir | bloktaki her öbür parça +%8, en çok +%40 | Çapa: durur, kubbe açar |
| Zemheri | İki kanadın aynı karesinde aynı destek varsa ikisi de yarı kat güçlenir | +%50 | Atılma, ilk 0,35 sn'de gelen vuruşu yutar |
| Sürgün | Bedelli destekler yarı bedelle çalışır | Kararsız Güç, Aşırı İvme, Çöküş Kırığı bedeli ×0,5; hangar kareleri Dron'a +%30 | Filo Emri |
| (yok) | Kokpit: küçük ve çevik | — | Hız Atağı |

- [x] **Step 1: Denetimler:** `3 Kalkanlık blok her birine +%16 verir` · `ayrı duran Kalkan bir şey almaz` · `aynadaki iki Hızlandırıcı 1,5 kat, tek kalan 1 kat` · `aynı destek bir silaha yine bir kez sayılır` · `Sürgün'de Kararsız Güç kalkanın %2'sini yer` · `Zemheri atılması savuşturur`.
- [x] **Step 2:** Uygula, geçir. **Step 3: Ölçüm** (`tools/denge.mts`): 10. seviye, aynı parça bütçesiyle üç hanedan aynı muhafızı birbirinin ±%15'i sürede yener; aldıkları hasar farkı %25'i geçmez. Geçerse sayı sütunu oynar.
- [x] **Step 4:** Denetim; commit: `feat(hanedan): uc hanedanin izgara kurali`

### Task B5: Hanedan seçimi ve Gemi penceresi

**Files:** Modify `shared/oyun/evren.ts` (`hanedanSec`; `gemiSec`, `gemiInsa` silinir), `src/oyun/arayuz/gemi.ts`, `src/oyun/arayuz/pencereler.ts` (Tersane), `src/oyun/oyun.css`

**Interfaces:** Consumes B1–B4. Produces Niyet `{ t: 'hanedanSec'; h: HanedanId }`; `hanedanSec(k: Kayit, h: HanedanId): { tamam: boolean; neden?: string; inen: number }`

**Kararlar:** Otrar'a ilk yanaşınca (`isik` adımı bitince) Tersane'de üç Gövde kartı açılır: görünüşü, kural cümlesi, V, tek düğme. Sencar söyler: `Kokpitle yola çıkılmaz. Tersanede üç gövde var, birini al.` İlk seçim ve 2. perdedeki bir değişim bedava, sonrası 20.000 Kredi. Gemi penceresi beş parçayı ayrı ada olarak çizer (hanedan renginde ince kenar), kenetler ışıklı çizgidir; açılabilecek kareler yavaşça parlar, tıklayınca açılır. Kilitli parçanın üstüne gelince işi tek cümleyle yazar.

- [x] **Step 1: Denetimler:** `Otrar'a ilk yanaşmadan önce seçilemez` · `çekirdekteki parçalar yerinde kalır` · `değiştirince kanattaki parça ambara iner, kareleri puan olarak döner, seviye değişmez` · `Kredi yetmezse hiçbir şey değişmez`.
- [x] **Step 2:** Uygula, geçir. **Step 3:** Canlı bakış: dolu ızgarayla üç hanedan, 1280×720'de pencere taşmaz.
- [x] **Step 4:** Commit: `feat(hanedan): secim ekrani ve adali izgara`

### Task B6: Gemi modelleri (ertelendi: D bölümünün başında yapılacak)

> **Gemi bitti (25 Aralık).** Gemini'den istenen çıkmayınca kullanıcı Meshy'yi seçti: "soldaki gemiyi ve bu parçaları istiyorum". Beş parça onun kırmızı
> çizgileriyle kesildi, 283 kredi harcandı. Üç hanedan aynı gemiyi kullanır; boya, alev ve ışık hanedanın renginde. Parça, ilk karesi açılınca gemide görünür.
> Kalan: Zemheri ve Sürgün'ün kendi gövdeleri, altı silahın kareye oturan modelleri (Step 3).

**Files:** Create `public/assets/model/{cekirdek,kanat,bicak,top,govde_karkas,govde_zemheri,govde_surgun}.glb`, `silah_{lazer,roket,mayin,yildirim,sok,dron}.glb`; Modify `tools/model_hazirla.py` (kenet yüzünü hizalama), `src/oyun/modeller.ts`, `src/oyun/gemiler3d.ts`, `src/oyun/sahne.ts`, `shared/oyun/ag.ts` (`OyuncuSatiri`)

**Interfaces:**
- Produces: `buildGemi3D(gemiId: number, adalar: number, silahlar: readonly [SilahTur, number, number][], halkaTur: HalkaTur): Gemi3DKaydi`; `kareYeri(gemiId: number, x: number, y: number): THREE.Vector3`; ağda `ada: number` (bit: 1 gövde, 2 sol kanat, 4 sağ kanat, 8 bıçak, 16 top) ve `sl: string`

- [ ] **Step 1:** Beş parçanın görselleri kullanıcıdan gelir (`GEMI_PROMPTLARI.md`, çapraz ve tam üstten). Eksiği olan parça için düzeltme promptu yazılır; üç boyuta ancak temiz görselle geçilir.
- [ ] **Step 2:** Çekirdek, kanat, bıçak, top ve Karkas gövdesi iki görselden üretilir (`meshy_multi_image_to_3d`, tanesi 30 kredi, onayla). Blender'da ölçüsü ızgaraya oturtulur, kenet yüzleri hizalanır; sol kanat sağın aynasıdır. Turuncu plakalar ayrı malzeme olur, oyunda hanedanın rengini alır (Karkas turuncu, Zemheri soluk mavi, Sürgün yeşil). **Birleşik gemi kullanıcıya gösterilir;** beğenilirse Zemheri ve Sürgün gövdeleri.
- [ ] **Step 3:** Altı silah modeli (15'er kredi, görseli yine kullanıcıdan). Silah, ızgaradaki karesinin üstündeki yuvada durur, ışını kendi namlusundan çıkar. Top'taki silah 2,2 kat büyük çizilir.
- [ ] **Step 4:** Denetimler: `açılmamış parça çizilmez` · `sol kanat sağın aynası` · `ağdaki satır 5 silahla 40 baytı geçmez` · `model yoksa oyun sürer` · `model_denetle` hepsinde sıfır normal 0.
- [ ] **Step 5:** Canlı bakış (60, 200, 500 zoom; dört arkadaş yan yana). Commit: `feat(gemi): buyuyen govde ve gorunen silahlar`

### Task B7: Eğitim ve denge yeni gemiye oturur

**Files:** Modify `src/oyun/arayuz/rehber.ts`, `src/oyun/arayuz/aciklamaPaneli.ts`, `shared/oyun/hikaye.ts` (`oduller`), `shared/oyun/parca.ts` (`GEMI_TEMEL.can`), `docs/TASARIM.md`

- [x] **Step 1:** Ödüller: `taktik` ve `cekirdek` birer gri Zırh, `sonmus` bir gri Kalkan. Açılış bitince pilot 3. seviyededir; ilk seviye atlayışında kare açma dersi bir kez gösterilir.
- [x] **Step 2: Ölçüm.** Aynı bot açılış Bekçi'sini, Namtar'ı ve Nergal'i B öncesi süresinin ve aldığı hasarın ±%15'inde bitirir. Tek kol: `GEMI_TEMEL.can` (bugün 2.500).
- [x] **Step 3:** Yeni pilotla açılıştan 1. perdenin sonuna kadar canlı oyna, süreyi not et. TASARIM §3, §10, §13 düzeltilir. Commit: `feat(egitim): yeni gemi dersi ve denge`

**Soru B:** "Bu benim gemim" diyor musun?

---

# Bölüm C: açılış, muhafızlar, 1. perde

### Task C1: Kamera sahnesi

**Files:** Create `src/oyun/kameraSahnesi.ts`; Modify `src/rendering/SceneManager.ts`, `src/oyun/main.ts`; Delete `src/oyun/acilisSinema.ts` (C2 bitince)

**Interfaces:** Produces
```ts
interface Kare { sn: number; x: number; z: number; zoom: number; aci?: number; yazi?: { metin: string; alt?: string } }
class KameraSahnesi { oynat(kod: string, kareler: readonly Kare[]): void; gec(): void; adim(dt: number, durum: { olu: boolean; vuruldu: boolean }): void; readonly suruyor: boolean }
```
**Kurallar:** Sahne dünyayı durdurmaz. Her tuş ve tık geçer. Vurulunca ya da ölünce kendiliğinden biter. Aynı `kod` aynı pilotta bir kez oynar (tarayıcıda saklanır). En uzun süreler: açılış 25, istasyon 6, muhafız 3, perde sonu 12 sn. Başka oyuncu yalnız kendi sahnesini görür.

- [ ] **Step 1: Denetimler** (`src/oyun/kontrol.ts`): `tuş sahneyi o an bitirir` · `vurulunca biter` · `aynı sahne ikinci kez oynamaz` · `kopup dönünce kamera oyuncudadır` · `iki kare arası yumuşak geçer, zoom 60–900 dışına çıkmaz`.
- [ ] **Step 2:** Uygula, geçir. **Step 3:** İki kullanım: istasyona ilk varış (6 sn, istasyonun etrafında yay; adı ve hanedanı yazar) ve muhafız girişi (3 sn, adı yazar). Commit: `feat(sinema): kamera sahnesi`

### Task C2: Açılış

**Files:** Modify `src/oyun/main.ts`, `shared/oyun/sahneler.ts` (açılış dekoru), `src/ses/tablo.ts`

- [ ] **Step 1:** 25 saniye: 0–4 karanlıkta alıntı (`PERDE1_METIN.md`'deki metin) → 4–10 yıldız doğar, ışıksız konvoy belirir → 10–20 kamera ölü gemilerin arasından beyaz kokpite iner → 20–25 panel ışıkları tek tek yanar, motor alçaktan uyanır, kontrol gelir. Tek ses hattı, yankısız.
- [ ] **Step 2:** Kare kare görüntüyü (her 2 sn'de bir) kullanıcıya göster, sonra bağla. Commit: `feat(acilis): yirmi bes saniyelik giris`

### Task C3: Eğitim olaya bağlanır

**Files:** Modify `shared/oyun/egitim.ts` (`EGITIM_BEKLE` silinir), `shared/oyun/evren.ts`, `shared/oyun/hikaye.ts` (`satirSuresi` buraya taşınır), `src/oyun/arayuz/telsiz.ts`

**Interfaces:** Produces `nefesBitti(q: { t: number; telsiz: number; yerde: number }): boolean` = `t ≥ 1.5 && t ≥ telsiz && (yerde === 0 || t ≥ 8)`; `telsizSuresi(kod: string): number`

- [ ] **Step 1: Denetimler:** `telsiz susmadan ders açılmaz` · `yerde ganimet varken en çok 8 sn beklenir` · `boşta kalan süre 1,5 sn'yi geçmez` · `on iki beklemenin toplamı 30 sn'nin altında` (bugün sabit 86).
- [ ] **Step 2:** Uygula, geçir. **Step 3:** HATALAR 6: aynı ders iki kutuda yazmaz; kart ne yapılacağını, sağ panel yalnız "neden"i söyler ya da hiç açılmaz. Commit: `feat(egitim): beklemeler olaya bagli`

### Task C4: Muhafızlar ayrışır

**Files:** Create `shared/oyun/muhafiz.ts`; Modify `shared/oyun/dunya.ts` (`bossSaldirisi` taşınır, `Dusman.muhafiz`), `src/oyun/alanVfx.ts`, `src/oyun/sahne.ts`

**Interfaces:** Produces `MuhafizKod = 'ninurta' | 'erra' | 'tesup' | 'enkidu' | 'namtar' | 'nergal'`; `muhafizAdim(w: Dunya, d: Dusman, dt: number): void`; `muhafizHasar(d: Dusman, miktar: number, g: Gemi | null, s: SilahYapi | null): number`

| Muhafız | Ne yapar | Nasıl yenilir |
|---|---|---|
| **Ninurta** | Önünde ağır ağır dönen geniş kalkan; daire ve halka atar | Kalkanın arkasına dolan; sersemletince kalkan 4 sn düşer |
| **Erra** | Çizdiği şeritten atılır, geçtiği yere beş mayın bırakır; canı yarıya inince iki kez üst üste | Atılışı yana çekil, mayınları ona doğru patlat |
| **Teşup** | Olduğu yerde durur; peşine üç yıldırım dairesi düşer, sonra bütün alanı yakar, yalnız dibi güvenli | Sürekli hareket et, son vuruşta dibine gir |
| **Enkidu** | Üç Avcı çağırır ve görünmez olur; Avcılar yaşarken %70 az hasar alır | Önce sürüyü kır |
| **Namtar** (1. perde) | Yalnız daire ve şerit, yavaş | Kırmızı alanı öğretir |
| **Nergal** (1. perde) | Kendine çeker, sonra halka patlatır; çektiği gemiden Öz emer | Çekime karşı uç ya da çek ve dibinde kal |

- [ ] **Step 1: Denetimler:** her muhafız için `kaçan bot 60 denemede en az 50 kazanır, duran bot en çok 25`; `saldırılar yalnız kendi tablosundan gelir`; `Ninurta'ya önden vuran hasarın %85'ini kaybeder, sersemken kaybetmez`; `Enkidu'nun sürüsü ölünce görünür olur`; `Teşup'un güvenli yeri gerçekten güvenli`.
- [ ] **Step 2:** Uygula, geçir (Namtar ve Nergal'in süresi bugünkünün ±%15'i). **Step 3:** Her birine canlı bakış. Commit: `feat(muhafiz): alti ayri dovus`

### Task C5: 1. perde ve kitap

**Files:** Rewrite `docs/KITAP.md`; Modify `shared/oyun/hikaye.ts`, `shared/oyun/sahneler.ts`, `shared/oyun/evren.ts` (mesajlar), `tools/denetim.py`

- [ ] **Step 1:** `KITAP.md` yeni adlar ve hanedanlarla baştan yazılır: dünya, taraflar, kişiler, beş perdenin adım tablosu (Bölüm E'dekiler), yazım kuralı. En çok 150 satır. Kullanıcı okur.
- [ ] **Step 2:** VN-83-2 değişir (HATALAR 14): üç ışık yakma yok. Öndeki gemi Öz sızdırıyor; damlayan ize uçup üç sızıntıyı kapatırsın, her kapanışta bir sürü gelir. Son gemide Nergal beslenirken bulunur.
- [ ] **Step 3:** Perde sonu sahnesi (C1 ile, metni `PERDE1_METIN.md`'de).
- [ ] **Step 4:** Mesaj dili (HATALAR 15): `denetim.py` ekrana çıkan metinlerde ünlem, altı harften uzun büyük harfli kelime ve `br` birimi ararsa kalır; hepsi yeniden yazılır. Commit: `feat(perde1): yeni sahne, kitap ve mesaj dili`

**Soru C:** Açılışı bir arkadaşına göstermek ister misin?

---

# Bölüm D: istasyonlar ve modeller

### Task D1: Dizilen istasyon

**Files:** Create `shared/oyun/istasyon.ts`, `src/oyun/istasyonCizim.ts`, `tools/istasyon_pisir.py`, `public/assets/model/istasyon.glb` (14 düğüm); Modify `src/oyun/sahne.ts:765`

**Interfaces:** Produces `istasyonDizilimi(tohum: number, hanedan: HanedanId, boy: 1 | 2 | 3): Modul[]`; `interface Modul { tur: ModulTur; x: number; y: number; z: number; don: 0 | 1 | 2 | 3 }`

- [ ] **Step 1:** Otrar'ın promptu yazılır, görseli kullanıcı üretir. Beğenilmeden modele geçilmez.
- [ ] **Step 2:** 14 modül: omurga, dirsek, dört yol, rıhtım kolu, büyük rıhtım, yaşam bloğu, depo rafı, Öz tankı, kule, anten, radyatör kanadı, hangar ağzı, kaptan köşkü, kırık uç. Aynı ölçü ağı, aynı bağlantı ağzı; malzeme hanedandan (Karkas kara ve paslı kenar, Zemheri beyaz ve dar ışık, Sürgün yamalı). Toplam en çok 60 bin üçgen, tek doku takımı.
- [ ] **Step 3: Denetimler:** `aynı tohum aynı istasyon` · `modüller iç içe girmez, hepsi omurgaya bağlı` · `yanaşma ağzının önü 400 br boş` · `24 istasyonun 24'ü farklı dizilir`.
- [ ] **Step 4:** Uygula; canlıda dört istasyon yan yana görüntü. Commit: `feat(istasyon): tohumdan dizilen istasyon`

### Task D2: Terk edilmiş yapılar

**Files:** Modify `shared/oyun/supercruise.ts` (yer listesi), `shared/oyun/evren.ts`, `shared/oyun/istasyon.ts`, `src/oyun/arayuz/yerIkon.ts`

**Interfaces:** Produces `sistemYapisi(s: Sistem): 'istasyon' | 'rafineri' | 'gozlemevi' | null` (yıldızların dörtte biri; istasyonlu sistemde null)

**Karar:** Yapı, `kırık uç` modüllü küçük bir dizilimdir (boy 1). İşi bir tane: sürüsünü temizle, enkazın kaydını al. Kayıt tek cümledir (40 cümlelik havuz, dünya hakkında), yanında o yıldızın madeninden 4 verir. Yarım saat geri gelmez.

- [ ] **Step 1: Denetimler:** `yıldızların %23–27'sinde yapı var` · `aynı yıldızda hep aynı` · `kayıt bir kez alınır` · `maden geliri damarın yarısını geçmez`.
- [x] **Step 2:** Uygula, canlı bakış, commit: `feat(kesif): terk edilmis yapilar`

### Task D3: DarkOrbit'ten kalan 14 model

**Files:** Delete `src/oyun/do.ts`, `tools/do_varlik.py`; Modify `cisimler.ts`, `dekorCizim.ts`, `objektifCizim.ts`, `sahne.ts`

| Bugün | Yerine | Kim |
|---|---|---|
| `batik` (yaratık istasyonu) | Çöküş yuvası, organik | sen bulursun |
| `kruvazor` | ikiye kırılmış dev kruvazör | sen bulursun |
| `karaborsa` | yamalı Sürgün gemisi | sen bulursun |
| `arena` | hanedan meydanı | sen bulursun |
| konvoy gemisi (bugün geminin kendi modeli) | yük gemisi | sen bulursun |
| `istasyon` | D1 | ben |
| `asteroit`, `asteroitKucuk`, `plazma` | dört kaya, pişmiş ayrıntıyla | ben, Blender |
| `role` | Sinyal Kulesi (istasyonun kule ve anten modülleri) | ben |
| `enkazParca`, `ganimet`, `kasa` | kırık uç ve depo modülleri | ben |
| `mayin`, `cekirdek` | mayın modeli; çekirdek kod efekti | ben |

Senin beşin: GLB, en çok 15 bin üçgen, tek 2K doku takımı, burun +Z, lisans CC0 ya da CC-BY (bağlantısını sakla). Bulamadığının promptunu yazarım; görselini üretirsen 30 krediye modele çeviririm.

- [ ] **Step 1:** Benimkiler; her birinin görüntüsü tek karede. **Step 2:** Seninkiler geldikçe `model_hazirla.py`'den geçer. **Step 3:** `do.ts` silinir. Denetim: `src/` içinde `assets/do` geçmez; `public/assets/do` olmadan oyun eksiksiz çizilir. Commit: `feat(model): DarkOrbit varliklari kalkti`

**Soru D:** Ekran görüntüsü kendi oyununa mı benziyor?

---

# Bölüm E: 2–5. perdeler ve final

Her perdede önce **metin** gösterilir, onaydan sonra koda girer. Yerlerin hepsi bugünkü galakside var; seviyeler ölçülü.

### Task E1: Hikâye motorunun yeni işleri

**Files:** Modify `shared/oyun/hikaye.ts` (`Tetik`, `Adim`), `shared/oyun/evren.ts`, `shared/oyun/galaksi.ts` (`SABIT`), `src/oyun/arayuz/baglam.ts`

**Interfaces:** Produces `Tetik` ekleri: `'sec'` (bir seçenek), `'obj'` (belli karşılaşma), `'dayan'` (süre dolana dek ayakta), `'kac'` (süre bitmeden uzaklaş), `'topla'` (n nokta); `Adim.secenek?: readonly { kod: string; soz: string }[]`; `Kayit.karar: Record<string, string>`

- [ ] **Step 1: Denetimler:** her tetik için `biter`, `yarıda ölünce adım kalır, yer yeniden kurulur`, `kopan pilot aynı adımda döner`, `partide herkes kendi adımını geçer`; `karar bir kez verilir ve kayıtta durur`.
- [ ] **Step 2:** Uygula. `SABIT`'e perdelerin yıldızları eklenir. Commit: `feat(hikaye): bes yeni adim turu`

### Task E2: 2. perde, Üç Hanedan (seviye 2–5)

Sarkel'in çözdüğü kaydı üç hanedan da istiyor.

| Adım | Yer | Ne olur | Tetik |
|---|---|---|---|
| Çağrı | Balasagun | Üç elçi, üç teklif | `yanas` |
| Taraf | Balasagun tersanesi | Motorunu taşıdığın hanedan seni kendi adamı sayıyor: yemin et ya da bedava gövde değiştir | `sec` |
| İlk emir | TS-32-9 | Karkas: konvoyu koru · Zemheri: kuleyi ayakta tut · Sürgün: kruvazörü soy | `obj` |
| İkinci Kapı | TS-61-7 | Ölü kapının iskeletini tara, 60 sn dayan. Kapı bir an yanar | `dayan` |
| Rakip kaptan | RS-99-8 | Öbür hanedanın kaptanı (İdrimi, Zimri ya da Puzur) aynı kaydın peşinde | `yen` |
| Kararan istasyon | Kaneş | Yanaşınca ışıklar söner, hat kesilir | `yanas` + sahne |

Hanedanın etkisi: kendi istasyonunda fiyat %10 ucuz, rakibinkinde %10 pahalı; Sinyal panosunda her zaman bir hanedan işi durur; rakip kaptanlar yolda pusu kurar.

TS-32-9'da üç karşılaşma da sabitlenir (`GOREV_KARSILASMA`).

- [ ] Metin → onay → denetim (`üç hanedanla da perde biter`, `bir depo ve en çok bir dolumla geçilir`) → uygula → canlı oyna → commit: `feat(perde2): uc hanedan`

### Task E3: 3. perde, Sönen Yıldız (seviye 5–7)

| Adım | Yer | Ne olur | Tetik |
|---|---|---|---|
| Ölçüm | Zalpa | Zemheri'nin gözlemcisi Puduhepa bir yıldızın hızla söndüğünü söyler | `yanas` |
| Üç nokta | PT-25-1 (kızıl dev, hikâye odası) | Yıldızın çevresinde üç sıcak noktada ölçüm al | `topla` |
| Çöküş | aynı oda | Yıldız içine çöker; 45 sn içinde çekimden çık | `kac` + sahne |
| Kurtulanlar | Arpad | Kaçanlar istasyona dolmuş; Öz karneye bağlanır | `yanas` |
| Anzu | NU-40-1 (kara delik) | Çöküşten doğan muhafız | `yen` |
| Rapor | Terka | Haritada Çöküş katmanı açılır: karanlık her yıl yolu yutuyor | `yanas` + sahne |

O yıldız haritada "Çöktü" yazar, bir daha gidilmez. Kaçamayan ölmüş sayılmaz: son istasyonunda uyanır ve hikâye yine ilerler.

- [ ] Aynı sıra; ek denetim: `45 sn başlangıç motoruyla yeter, duran gemiye yetmez`. Commit: `feat(perde3): sonen yildiz`

### Task E4: 4. perde, Kıtlık (seviye 7–9)

Bu perdeden sonra Terka'dan içeride istasyonlar bir yanaşmada **en çok 60 Öz** satar (bugün depo dolusu). Kural kalıcıdır.

| Adım | Yer | Ne olur | Tetik |
|---|---|---|---|
| Boş tank | Samosat | Öz karnesi | `yanas` |
| Kendi Öz'ün | KT-41-1 (nötron) | Yedi kristallik zinciri tamamla | `obj` |
| Mülteci konvoyu | Amida | Koru ya da Öz'ünü al; karar kayıtta kalır | `sec` |
| Muvatal | JS-28-6 | Kayıp konvoyun başı bulunur; yükünü merkeze götürüyor | `yaklas` |
| Yük kimin | aynı yer | Muvatal'a bırak ya da hanedanına ver | `sec` |
| Son ışık | Ekbatan | Seçimin haberi senden önce varmış | `yanas` + sahne |

- [ ] Aynı sıra; ek denetim: `iki kararın dört birleşimiyle de perde biter`, `karneyle Samosat–Ekbatan yolu avlanmadan geçilemez, avlanarak geçilir`. Commit: `feat(perde4): kitlik`

### Task E5: 5. perde, Abzu (seviye 11–21)

Hatra'dan merkeze 335 Öz gerekir, depo 100. Yıldızdan doldurmak bir saat sürer; bu yüzden yol **düşmüş istasyonlardan** geçer: temizlenen istasyon yarım saat yanar ve depoyu bir kez doldurur. Yakıtı savaşarak kazanırsın.

| Adım | Yer | Ne olur | Tetik |
|---|---|---|---|
| Son açık kapı | Hatra | Muvatal'ın ya da hanedanın gemisi yanında (4. perdedeki karar) | `yanas` |
| Üç ışık | Sippar–Eridu arası altı istasyondan üçü | Yaratık yuvasını temizle, istasyonu yak | `topla` |
| Labarna'nın kaydı | Eridu | Merkezin bekçisi kalbin kuruduğunu yıllardır biliyormuş | `yaklas` |
| Abzu | KL-90-5 | Merkez | `varis` |
| Labarna | aynı yer | Üç evreli son dövüş; her evre bir hanedanın gövdesiyle | `yen` |
| Kopuş | aynı yer | 30 sn her yer kırmızı; kaçsan da kaçamasan da fırlatılırsın | `kac` + sahne |

**Fırlatılma** (12 sn kamera sahnesi): merkez beyaza döner, harita bir an tamamen görünür, tünel yırtılır, öbür uçta karanlıkta tek ışık. **Kapanış ekranı:** alıntı, geminin son hâli, hanedanın, seviyen, süren, en çok kimin öldürdüğü; altında adınız. Sonra Hatra'da uyanırsın, galaksi açık kalır.

- [ ] Aynı sıra; ek denetim: `üç istasyon yakmadan merkeze Öz yetmez, yakınca yeter`, `Labarna'yı kaçan bot 60'ta 40–52 yener`, `partide herkes aynı sonu görür`. Commit: `feat(perde5): Abzu ve kapanis`

### Task E6: Sürüm

- [ ] **Step 1:** Baştan sona iki tam oyun (tek ve iki pilotla), süre ve ölüm sayısı not edilir. Hedef: 1. perde 1–1,5 saat, tamamı 12–18 saat.
- [ ] **Step 2:** Hata turu (HATALAR.md yeniden), uzun oturumda bellek (3 saat), 144 Hz'de kare süresi.
- [ ] **Step 3:** `npm run arkadas` temiz bir klasörde çalışır; davet adresiyle ikinci bilgisayar bağlanır. TASARIM ve KITAP son hâle gelir. Commit: `chore: 1.0`

**Soru E:** Sonu akılda kalıyor mu?

---

## Sıra ve durma noktaları

A1 → A2 → A3 → B1 … B5, B7 → **sen oynarsın** → C1 … C5 → **sen oynarsın** → B6 → D1 … D3 → **sen oynarsın** → E1 … E6.

Senin onayını bekleyen yerler: A1'de iki eşyanın görüntüsü · B6'dan önce parça görselleri (senden), sonra birleşik gemi ve kredi · C2'de açılışın kareleri · C5'te kitap · D1'de istasyon görseli (senden) · E2–E5'te her perdenin metni.

**En büyük risk B bölümü:** eski kayıtlar, ızgara ve eğitim birlikte değişiyor. Bu yüzden önce kurallar ve kayıt göçü biter (B1–B3). Gemi modeli (B6) D bölümünün başına kaldı; o güne kadar oyun eski gövdelerle oynanır.
