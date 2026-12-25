# ÇÖKÜŞ: Kitap

Oyunun hikâyesi, kişileri ve metin kuralı. Metinlerin kendisi `shared/oyun/hikaye.ts` dosyasında (`ADIMLAR`, `PERDELER`, `TELSIZ`), sahneler `shared/oyun/sahneler.ts` dosyasındadır. Eski adlarla yazılmış ilk kitap `docs/arsiv/KITAP-eski.md`.

## Tek cümle

Öz'e sahip olan yola hükmeder. Üç hanedan onun için savaşır, sen kimliği olmayan bir pilotsun.

## Üç kural

1. **Hikâye arkada durur.** Oyunu avlanmak, gemi kurmak ve yol bulmak taşır. Yalnız önemli anlar öne çıkar: Kapı'nın yanması, yıldızın çöküşü, Labarna, Kopuş.
2. **Hikâye kolaylaştırmaz.** Hiçbir adım tehlikeyi düşürmez, "şu seviye gerekir" kapısı yoktur. Yolu Öz, mesafe ve düşman sınırlar.
3. **Her söz bir soruyu cevaplar:** kim, ne ya da nerede. Bilmece, şiir, ünlem yok. Bir satır en çok 130 harf.

## Dünya

- **Öz:** Abzu'dan, yani galaksinin merkezinden çekilen yakıt. Yıldızdan yıldıza geçmek ve istasyonları aydınlatmak Öz ister.
- **Sarmal:** 24 istasyonun dizildiği ticaret yolu. İçeri indikçe istasyonların adları eskir. Son altısı düşmüştür.
- **Çöküş:** Merkez kurudukça çevresindeki yıldızlardan Öz çeker, yıldızlar söner. Yaratıklar bu Öz'le beslenir.
- **Kapı:** Gemileri merkeze tek adımda taşıyan eski halka. TS-61-7'deki ölüdür, Eridu'daki Abzu'ya açılır.
- **Gizli gerçek:** Merkezi istasyonların kendisi kuruttu. Labarna bunu kırk yıldır biliyordu ve söylemedi.

## Üç hanedan

| Hanedan | Kim | Ne ister | Elçisi |
|---|---|---|---|
| Karkas | Madenciler. Dış istasyonların Öz borcunu tutar | Yükü dış kola götürmek | İdrimi |
| Zemheri | Mühendisler. Haritaları ve kapıları bilir | Kaydı okumak | Puduhepa |
| Sürgün | Hanedanı olmayanlar. Enkazdan gemi yapar | Bir yer | Zimri |

## Kişiler

| Ad | Kim | Nerede |
|---|---|---|
| Kavis | Geminin sesi | hep yanında |
| Sencar | Otrar'ın komutanı | Otrar |
| Menua | Kayıt subayı | Suyab |
| Argiş | Arşivci | Sarkel |
| Muvatal | Yükü merkeze geri götüren konvoy başı | kayıtlarda, sonra JS-28-6 |
| Adapa | Aynı kaydın peşindeki kaptan | RS-99-8 |
| Labarna | Abzu'nun bekçisi, üç gövdeyi de o çizdi | Abzu |

Muhafızlar: Namtar ve Nergal (1. perde), Anzu (3. perde), Labarna (5. perde). Bölge muhafızları Ninurta, Erra, Teşup, Enkidu. Dövüşleri `shared/oyun/muhafiz.ts` dosyasında.

## Perdeler

**1. Son Konvoy.** Güçsüz bir kokpitte, parçalanmış bir konvoyun içinde uyanırsın. Eğitim `YL-28-6`'da geçer.

| Adım | Yer | Ne olur |
|---|---|---|
| Açılış | YL-28-6 | Uçmak, vurmak, parça takmak, ışık hızı, maden, ilk sıçrama |
| Vurulan Konvoy | Otrar | Üç ölü geminin kaydını oku, Namtar'ı yen. Yüke dokunulmamış, Öz çekilmiş |
| Sevkiyat Kaydı | Suyab | Sandıklar buradan çıkmış, konvoyun başı Muvatal |
| Muvatal'ın Rotası | VN-83-2 | İki geminin sızıntısını kapat, son gemide beslenen Nergal'i yen |
| Kayıt Dışı Yük | Sarkel | Yük saf Öz, çıkış yeri Abzu |

**2. Üç Hanedan.** Kaydı üçü de istiyor.

| Adım | Yer | Ne olur |
|---|---|---|
| Üç Elçi, **Taraf** | Balasagun | Bir hanedan seçersin: gövdesi bedava, istasyonlarında yakıt %10 ucuz, rakibinde %10 pahalı |
| İlk Emir | TS-32-9 | Karkas konvoyu korutur, Zemheri kuleyi, Sürgün kruvazörü patlattırır |
| İkinci Emir | TS-52-7 | Karkas konvoyu satan kaptanı indirtir, Zemheri kruvazörü patlattırır, Sürgün konvoyu sana bırakır: koru ya da soy |
| Ölü Kapı | TS-61-7 | 60 saniye tara. Kapı bir an yanar, Eridu'yu gösterir |
| Adapa | RS-99-8 | Üç avcısıyla dövüşen rakip kaptan |
| Kesilen Hat | Kaneş | Öz hattı kesilir, istasyon kararır |

**3. Sönen Yıldız.**

| Adım | Yer | Ne olur |
|---|---|---|
| Rasathane | Zalpa | Bir yıldızın Öz'ü çekiliyor |
| Susan Gözlemevi | PT-15-4 | Boş gözlemevinin son kaydını dinle |
| Üç Sonda, Çöken Yıldız | PT-25-1 | Verileri al, 45 saniyede kaç. Yıldız haritadan silinir |
| Kurtulanlar | Arpad | İki bin kişi aynı yaratığı anlatır |
| Açık Yarık | NU-31-2 | Kaçanların arkasında kalan yarığı kapat |
| Anzu | NU-40-1 | Sönen yıldızlarla beslenen muhafız |
| Rapor | Terka | Altı sönen yıldız aynı çizgide: çizgi Abzu'dan çıkıyor |

**4. Kıtlık.** Bu perdeden sonra Terka'dan içerideki istasyonlar yarım saatte bir en çok 60 Öz verir.

| Adım | Yer | Ne olur |
|---|---|---|
| Karne, Kendi Öz'ün | Samosat, KT-41-1 | Kuşağın kayalarını kır; beşlik zincir hemen bitirir |
| **Mülteci Konvoyu** | Amida | Deponun yarısını ver ya da yüklerini ucuza al |
| Muvatal, **Yük Kimin** | JS-28-6 | Yükü ona bırak ya da hanedanına ver |
| Karne Kuyruğu, Çalınan Depo | Karkamış, FP-97-3 | Kuyrukta silah çekilmiş, Öz deposu çalınmış. Kaptanı indir, deponu doldur |
| Son Işık | Ekbatan | Haberin senden önce gelmiş |

**5. Abzu.**

| Adım | Yer | Ne olur |
|---|---|---|
| Son Açık İstasyon | Hatra | Merkeze depo yetmez; Derin Keşif Halkası gerekir |
| Üç Işık | Sippar–Eridu | Üç düşmüş istasyonun muhafızını yen; yanan istasyon yeniden açılır, düşersen orada uyanırsın. Üçüncüde Eridu'ya sefer kalkar |
| Eridu Kapısı | Eridu | Labarna'nın kaydı ve Kapı |
| Labarna | Abzu | Canı azaldıkça üç hanedanın gövdesinden geçer |
| Kopuş | Abzu | Merkez çöker, 30 saniye sonra herkes fırlatılır |
| Son | Hatra | Kapanış ekranı kararlarını yazar. Galaksi açık kalır |

## Kararlar

`Kayit.karar` içinde durur, bir kez verilir. `taraf` ilk emri, yakıt fiyatını ve gövdeyi; `multeci` Muvatal'ı kimin gösterdiğini; `yuk_kimin` finalde kimin konuştuğunu değiştirir. Üçü de kapanış ekranında birer cümledir.
