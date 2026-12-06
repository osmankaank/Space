# DarkOrbit Referansı

`Darkorbit Files/` klasöründen ÇÖKÜŞ'e ne alınabileceğinin haritası: görsel
varlıklar (dönüştürme hattıyla) ve oyun kuralları (sayılarıyla). Kuralların
kaynağı DarkOrbit 10.0 özel sunucu emülatörü (C#). Aşağıda **"emülatör"**
diye geçen her sayı oradan okundu; **"bilinen"** diye işaretlenenler
DarkOrbit'in genel bilgisi, emülatörde bulunmuyor.

> Bigpoint'in varlıkları. Yalnızca yerel kullanım: `Darkorbit Files/` ve
> dönüştürülmüş `public/assets/do/` `.gitignore`'da. Oyun ikisi olmadan da
> çalışır; her DarkOrbit görselinin prosedürel bir yedeği var.

---

## 1. Klasörde ne kaldı

Temizlikten sonra (502 MB → 444 MB):

| Yol | İçerik | Ne işe yarar |
|---|---|---|
| `darkorbit-cms-master/.../spacemap/3d/meshes` | 322 model (`.awd`, Away3D) | Gemiler, NPC'ler, istasyonlar, asteroitler, dronlar, portallar |
| `.../spacemap/3d/textures` | 4.592 doku (`.atf`) | Her model için diffuse / glow / normal / specular, 128-256-512 |
| `.../spacemap/3d/fx` | 346 efekt (`.awp` = düz JSON, zip içinde) + dokuları | Kalkan, patlama, iz, ışın, sıçrama... tarif olarak |
| `.../spacemap/graphics` | 2D sprite'lar (`.swf`), gezegen ve arka plan görselleri (`.atf`) | Lazerler, roketler, kalkanlar, 34 gezegen, 34 nebula |
| `.../spacemap/audio` | 10 ses paketi (`.swf`) | Lazer, patlama sesleri (henüz çıkarılmadı) |
| `.../spacemap/main.swf` | Orijinal Flash istemcisi | Gerekirse görsel ayrıntı için decompile |
| `.../do_img/global/items` | 1.715 öğe ikonu (PNG) | Cephane, lazer, gemi, dron ikonları — gelecek ekipman arayüzü |
| `.../do_img/global/ranks` | 21 rütbe ikonu | Rütbe/Derinlik rozeti |
| `.../flashinput/translationItems.php` | Tüm öğelerin adı ve açıklaması (XML) | Mekanik kataloğu |
| `.../server.sql` | Veritabanı: gemiler, haritalar (45), ekipman şeması | Gemi ve NPC istatistikleri |
| `darkorbit-emulators-master/.../DarkOrbit 10.0` | C# sunucu kaynağı | **Kurallar** — aşağıdaki tüm sayılar |
| `.../DarkOrbit 9.0` | Java sunucu kaynağı (farklı kod tabanı) | İkincil başvuru |

Silinenler: sunucu yeniden başlatma bekçisi, 7.5.3 emülatörü (10.0'ın eski
sürümü), derleme çıktıları, CMS'nin web arayüzü (css/js/img, sohbet, PHPMailer).

---

## 2. Görsel varlık hattı

Araç: `tools/do_varlik.py` (gerekli: `pip install imagecodecs pillow numpy`).

```bash
python tools/do_varlik.py                    # oyunun kullandığı her şey
python tools/do_varlik.py gemi vengeance     # tek model -> public/assets/do/gemi/vengeance.glb
python tools/do_varlik.py doku planet117_atf # tek ATF   -> public/assets/do/doku/planet117_atf.png
```

**Formatlar ve nasıl çözüldükleri:**

| Format | Ne | Çözüm |
|---|---|---|
| `.awd` | Away3D 2.1. zlib gövde; bloklar: 1 geometri, 23 örnek, 81 malzeme | Gövde = en çok köşeli örnek. `null~laserpoint_*`, `null~engine_*` adlı küçük örnekler **işaret noktası** olarak GLB düğümüne dönüşür. Sol el → sağ el: X aynalanır. |
| `.atf` | Adobe Texture Format v2, DXT1/DXT5 | ATF, DXT'yi ikiye böler: piksel indeksleri **LZMA**, blok uç renkleri **JPEG-XR** görüntüsü (üst yarı renk-0, alt yarı renk-1). İkisi birleştirilip DXT elle çözülür. |
| `.swf` | Flash sprite | `DefineBitsLossless2` (önçarpımlı ARGB) ve `DefineBitsJPEG3` (JPEG + zlib alfa) okunur. |
| `.awp` | Parçacık efekti | Düz JSON: geometri, doku, karışım modu, süre, renk eğrisi. Kod gerektirmez, okunup kopyalanır. |

**Model doku adı** her zaman model adı değildir. Önce gövdenin malzeme adı,
sonra kısaltılmış biçimleri denenir (`asset_vru_pyramid_a` → `asset-vru-pyramid`).
`_alpha` dokusu varsa renk dokusunun alfasına katılır (istasyon kafesleri).

**Yeni bir DarkOrbit modeli eklemek:**
1. `tools/do_varlik.py` içindeki `GEMILER` listesine adını ekle, betiği çalıştır.
2. `src/cokus/do.ts` → `DO_GEMI`'ye yolunu yaz.
3. Kullanacağın yerde `doModel(DO_GEMI.x) ?? eskiYol` — yoksa eski görsele düşer.

### Oyunda şu an kullanılanlar

| ÇÖKÜŞ | DarkOrbit varlığı |
|---|---|
| Mürettebat avcısı | `goliath` (lazer namlusu ve motor işaretleriyle) |
| Kancalar avcısı | `hooligan` (korsan) |
| Yatak savunma dronu | `streuner` |
| Kapı | `jumpgate-regular` |
| Yataklar | maden `asset-mmo-asteroid`, istasyon `asset-mmo-miningstation-a`, batık `eic-scrap`, enkaz `zone_scrap_pirates1`, derin `asset-vru-pyramid-a` |
| Gezegenler | 21 boyanmış gezegen, türe göre (`gezegen.json`: ışık açısı + disk oranı) |
| Arka plan | Yıldız türüne göre 7 nebula |
| Lazer | `laser2` yeşil x1, `laser1` mavi x2, türetilmiş mor x3, `laser5` RSB turuncu x4, `laser0` kırmızı düşman, `laser6` taret, `rocket1` roket |
| Efektler | `impact_shield` (kalkan kubbesi), `impact_hull_laser` (gövde sıçraması), `explosion_atlas` (patlama) |

### Katalog — ileride

- **Oyuncu gemileri:** phoenix, yamato, leonov, defcom, liberator, piranha, nostromo, bigboy, vengeance (+ avenger/lightning/pusat), goliath (+ 12 tasarım: bastion, diminisher, sentinel, solace, spectrum, venom, x...), aegis, citadel, spearhead, hammerclaw
- **Korsanlar:** hooligan, marauder, outcast, convict, vagrant, ravager, century-falcon, corsair, barracuda, interceptor, melter, saboteur
- **NPC'ler:** streuner (+ soldier/specialist/rocketeer/emperor/boss), lordakia, mordon, saimon, sibelon, sibelonit, kristallin, kristallon, cubikon, protegit, kucurbium, lordakium, devolarium, curcubitor, ice-meteoroid, plague/hitac mothership + minion
- **Yapılar:** jumpgate (regular/pirate/crushed), galaxygate-* (alfa…zeta, hades, kronos), battlestation (cbs + modüller), building-hq-*, tradeport, repair module, mining station a/b/c
- **Asteroit/enkaz:** asset-eic/mmo/vru asteroid ve satellite, zone_asteroid_*, zone_scrap_pirates1-4, ore-prometium/endurium/terbium/palladium
- **Dronlar ve P.E.T.:** drone-iris-1..6, drone-flax-1..6, havoc/hercules tasarımları, pet-1..15
- **Efektler (fx):** 10 patlama, kalkan türleri (fusion FS-01..03, deflector, infinity, instant), iz (rocket_trail, fire_trail, frost), ışınlar (heal, absorb, chain bolt), warp/jump, spawn, repair sparks

---

## 3. Savaş kuralları (emülatör)

| Kural | DarkOrbit | ÇÖKÜŞ'te şu an |
|---|---|---|
| Lazer atış hızı | **Saniyede 1 atış**, tek büyük sayı (tüm lazerlerin toplamı) | Aynı ✓ — saniyede 4 ışınlık salvo, namlulardan |
| Hasar zarı | Tablo: ×0,92 / 0,97 / 0,98 / 0,99 / 1,01 / 1,02 / 1,05 / 1,10 | ±%12 düzgün |
| Lazer ıskası | %10 (PLD-8 altındayken %50) | %10 ✓ |
| Kalkan emilimi | 0,8 (formasyonla ±); saldıranın **kalkan delmesi** düşülür | 0,8 ✓, delme yok |
| Kalkan dolumu | Çatışmadan **10 sn** sonra, saniyede %4 | 4 sn sonra %5/sn |
| Can tamiri | Tamir botu: saniyede maks. canın 1/40'ı | Yok (yarık onarımı var) |
| Menzil | Oyuncu 700, NPC 450 | 400 (ekrana göre), dron 280 |
| Roket menzili | R-310: 400, PLT-2026: 600, PLT-2021/3030: 800 | 520 |
| Roket şarjı | 3 sn (premium 1 sn) | 5 sn |
| Roket ıskası | %10 | Iskalamaz |
| RSB-75 | ×5 hasar, 3 sn'de bir | — |
| SAB-50 | ×2, hasarı kendi kalkanına çeker | — |
| Radyasyon | Harita dışında saniyede 20.000 | Çöküş: maks. gövdenin %1,5'i/sn |
| Hareket | Sabit hız, düz çizgi, zamanla aradeğerleme | Aynı ✓ |
| NPC davranışı | Her saniye hedefin çevresinde **300 br'lik çemberde** rastgele bir noktaya gider | Aynı ✓ (Kancalar 300 br, dron 182 br); kalkanı biten Kancalar menzil dışına çekilir |

Kaynak: `Game/Objects/Players/Managers/AttackManager.cs`, `Attackable.cs`,
`Player.cs`, `Npc.cs`, `AI/NpcAI.cs`, `Movements/Movement.cs`.

## 4. Cephane (emülatör, `AmmunitionManager.cs`)

**Lazer:** LCB-10 ×1 · MCB-25 ×2 · MCB-50 ×3 · CBO-100 ×3 · UCB-100 ×4 ·
RSB-75 ×5 (3 sn şarj) · SAB-50 ×2 (kalkan emer) · JOB-100 · RB-214

**Roket (hasar / menzil):** R-310 1.000 / 400 · PLT-2026 2.000 / 600 ·
PLT-2021 4.000 / 800 · PLT-3030 6.000 / 800 · BDR-1211/1212

**Özel (süre / şarj):** PLD-8 ıska %50, 5 sn / 60 sn · DCR-250 hız −%30,
5 sn / 60 sn · R-IC3 dondurma, 2 sn / 60 sn · WIZ-X 15 sn / 60 sn · EMP-01
3 sn / 40 sn, 700 br

**Roketatar:** HSTRM-01, UBR-100, SAR-02 (4.000), ECO-10, SAR-01, CBR

**Mayın (ortak şarj 25 sn):** ACM-01 · DDM-01 · EMPM-01 · SABM-01 · SLM-01
(hız −%50, 5 sn) · IM-01 · SMB-01 akıllı bomba (700 br, 30 sn) · ISH-01
anlık kalkan (3 sn, 30 sn)

## 5. Dron formasyonları (emülatör, `Player.cs` stat hesapları)

Tamamen **yana güç**: her formasyon bir şeyi alır, bir şeyi verir. Tasarım
anayasasıyla (§2.5) birebir uyumlu. Değiştirme şarjı 3 sn.

| Formasyon | Hasar | Kalkan | Can | Hız | Roket | Diğer |
|---|---|---|---|---|---|---|
| Kaplumbağa (Turtle) | −7,5% | +10% | | | −7,5% | |
| Ok (Arrow) | −3% | | | | +20% | |
| Mızrak (Lance) | | | | | | Mayın hasarı |
| Yıldız (Star) | | | | | +25% | Roketatar +%33 |
| Kıskaç (Pincer) | +3% | | | | | Kalkan delme −10, onur +%5 |
| Çift Ok | | −20% | | | +30% | Kalkan delme +10 |
| Elmas (Diamond) | | | −30% | | | Kalkan saniyede %1 dolar |
| Şerit (Chevron) | | | −20% | | +65% | |
| Güve (Moth) | | | +20% | | | Delme +13; kalkan %5/sn erir, dolmaz |
| Yengeç (Crab) | | | | −15% | | Kalkan emilimi +0,2 |
| Kalp (Heart) | −5% | −20% | +20% | | | |
| Baraj (Barrage) | | | | | | Kalkan emilimi −0,15 |
| Yarasa (Bat) | | | | −15% | | |
| Kubbe (Dome) | −50% | +30% | | −50% | | Roket şarjı −0,25 sn |
| Matkap (Drill) | +20% | −25% | | −5% | | |
| Halka (Ring) | −25% | +85% | | −5% | | Roket şarjı +0,25 sn |
| Tekerlek (Wheel) | −20% | | | +5% | | Kalkan %5/sn erir, dolmaz |
| Veteran, Dalga, X | | | | | | Emülatörde etkisi yok |

## 6. Gemi yetenekleri (emülatör, `Skills/`, `TimeManager.cs`)

| Yetenek | Gemi | Etki | Süre / Şarj |
|---|---|---|---|
| HP Repair | Aegis | Can tamiri | 7 sn / 90 sn |
| Repair Pod | Aegis | Alan tamiri | 10 sn / 120 sn |
| Shield Repair | Aegis | Kalkan tamiri | 5 sn / 30 sn |
| Draw Fire | Citadel | Ateşi üstüne çeker | 5 sn / 40 sn |
| Nano Cluster | Solace | Maks. canın %35'i tamir | — / 900 sn |
| Diminisher | Goliath tasarımı | Hedefin kalkanını zayıflatır | 60 sn / 1.200 sn |
| Sentinel | Goliath tasarımı | Savunma | 120 sn / 1.200 sn |
| Afterburner | Vengeance Lightning | Hız +%30 | 5 sn / 480 sn |
| Spectrum | Goliath tasarımı | Gelen hasar −%80, giden −%50 | 30 sn / 900 sn |
| Venom | Goliath tasarımı | Saniyede 1.500 hasar, her tik +200 | 60 sn / 1.200 sn |

## 7. Teknolojiler (emülatör, `Techs/`)

| Tech | Etki | Süre / Şarj |
|---|---|---|
| Backup Shields | +75.000 kalkan | — / 120 sn |
| Battle Repair Bot | Can tamiri | 10 sn / 120 sn |
| Chain Impulse | 1.000 br içindeki düşmanlara 10.000 hasar | — / 60 sn |
| Energy Leech | Verdiğin hasarın %10'u can | 900 sn / 900 sn |
| Precision Targeter | İsabet | 900 sn / 300 sn |

## 8. Booster'lar (emülatör, `BoosterManager.cs`)

Hasar, can, tamir, onur ve deneyim (B01/B02) **+%10**; kalkan (SHD) **+%25**;
HON50/EP50 **+%50**. Aynı türden booster'lar toplanır.

## 9. Ekipman, dron, P.E.T.

- **İki konfig:** her gemide iki ayrı ekipman düzeni (lazer, jeneratör, dron), savaşta geçilir. ÇÖKÜŞ §7'deki "Yük / Kavga konfigi"nin kaynağı. DarkOrbit'te tuş **C**.
- **Yuvalar:** lazer (LF-3, LF-4), jeneratör: kalkan SG3N-B02, hız G3N-7900 (`flashAPI/inventory.php`)
- **Bilinen değerler:** LF-3 150 hasar · LF-4 200 · SG3N-B02 10.000 kalkan, %80 emilim · G3N-7900 +10 hız
- **Dronlar:** 8 Iris + Apis + Zeus; Flax. Tasarımlar: Havoc (hasar seti), Hercules (can seti). Formasyonlar (§5) dronlara bağlı.
- **P.E.T.:** kendi dişlisi olan yardımcı gemi (`Pet.cs`), pet-1..15 modelleri.

## 10. Seviye ve rütbe

- **Seviye (CMS `Functions.php`):** 1. seviye 10.000 XP; her seviyenin eşiği bir öncekinin iki katı.
- **Rütbe puanı (`cronjobs/ranking.php`):** XP/100.000 + onur/100 + seviye×100 + kayıtlı gün×6 + temel gemi kimliği×100 + öldürme×4 − ölme×4 − dost ateşi×100 − DBRZ×8. 21 rütbe, ikonları `do_img/global/ranks`.

## 11. NPC'ler, haritalar, olaylar

- **İstatistikler (`server.sql`, yalnızca 4 NPC):** Kristallin 50.000 can / 40.000 kalkan / 320 hız / 1.100 hasar (saldırgan) · Kristallon 400.000 / 300.000 / 250 / 4.500 · Boss Kristallin 200.000 / 160.000 / 320 / 4.000 · Boss Kristallon 1,6 M / 1,2 M / 250 / 18.000. Ödül XP, onur, kredi, uridyum.
- Diğer NPC modelleri var ama istatistikleri bu kaynaklarda **yok**.
- **Oyuncu gemileri:** Goliath 256.000 can / 300 hız / 15 lazer / 15 jeneratör · Vengeance 180.000 / 380 / 10 / 10
- **Haritalar:** 45 harita tanımı (`server_maps`: NPC, istasyon, portal, ganimet alanları JSON; PvP/radyasyon seçenekleri). Çoğu boş.
- **Olaylar (`Game/Events`):** Düello, Jackpot Battle, Spaceball, Ultimate Battle Arena. Galaksi kapısı: Hades.
- **Toplanabilirler:** bonus kutusu, kargo kutusu, yeşil / kırmızı / mavi / gümüş / altın ganimet (booty) kutuları
- **İstasyonlar:** ana üs, hangar, tamir, cevher ticareti, görev veren, battlestation (uydu modülleriyle)
- **Cevher zinciri (`translationItems.php`):** Prometium + Endurium → Prometid, vb. ÇÖKÜŞ rafinerisinin doğrudan karşılığı.

---

## 12. ÇÖKÜŞ'e eşleme

Tasarım anayasası §2.5: **"güç yukarı değil yana büyür."** DarkOrbit'in
kalıcı ilerlemesi dikeydir (LF-3 → LF-4, seviye). Bu yüzden aşağıdaki
eşleme dikey güç eklemez, seçenek ekler.

| DarkOrbit | ÇÖKÜŞ'te nereye | Faz | Anayasa |
|---|---|---|---|
| Formasyonlar | Avcının sefer içi duruşu, V ile sıradaki, 3 sn şarj (7 tanesi: `shared/sim/fighter.ts` FORMASYONLAR) | ✅ yapıldı | ✅ yana |
| İki konfig (C) | GDD §7 Yük/Kavga konfigi, geçişte 3 sn silah susar | ✅ yapıldı | ✅ |
| Cephane türleri (SAB, RSB, PLD, DCR, R-IC3) | Rafineride üretilen sefer içi cephane | 2-3 | ✅ tüketilir |
| Roket türleri, roketatar | Rafineri ürünü; menzil türe göre | 2-3 | ✅ |
| Mayın, EMP, ISH, SMB | Taktik sarf malzemesi (Hac doktrini mayın bırakır, §10.1) | 3 | ✅ |
| Gemi tasarımları + yetenekler | Kalıcı "avcı gövdeleri": her biri bir yetenekle gelir, ham istatistik aynı | 3 | ✅ yetenek = seçenek |
| Tech (Backup Shields, Chain Impulse…) | Kovan modülü (§6.3) ya da reaktör yeteneği | 3 | ⚠ tonaj/güç bütçesine bağlanmalı |
| Booster | Sözleşme ödülü, tek sefer | 3 | ✅ geçici |
| Dronlar | Avcıya takılan dron = formasyonun taşıyıcısı | 3 | ⚠ sayısı sabit olmalı |
| Ekipman seviyeleri (LF-3→4) | **Alınmamalı**, dikey güç | — | ❌ |
| Seviye / rütbe | Derinlik (§11.3) rütbe ikonlarıyla gösterilir (I → rank_2 … X → rank_20); ham güç vermez | ✅ yapıldı | ✅ kozmetik |
| NPC aileleri | Yatak savunması Derinliğe göre: Streuner, Lordakia, Mordon, Saimon, Sibelon; güç §12.2 zorluk çarpanından (Faz 3: aile başına davranış) | ✅ yapıldı (görsel + ad) | ✅ |
| Galaksi kapısı | "Derin Sistem" özel seferi | 4 | ✅ |
| Ganimet kutuları | Düşen kargo konteynerinin türleri | 2 | ✅ |
| NPC çember hareketi | Kancalar avcıları + dronlar | ✅ yapıldı | ✅ |
| 1 sn'lik tek salvo | Avcı silah kadansı | ✅ yapıldı | ✅ |
