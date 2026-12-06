// GDD §15 "İlk Denge Tablosu" — koda giren ilk değerler.
// Bunlar test edilip değişecek; §15 zaten değişmesi beklenen tek bölüm.

export const B = {
    // --- Sefer ---
    /** GDD §18: "Faz 0'da 12 dakikayla test edip yukarı çıkın." Hedef 22 dk. */
    SEFER_SURESI: 12 * 60,
    /**
     * Sistem ×1.5 büyütüldü: gezegenler artık oyun düzleminin altındaki gök
     * katmanında devasa çiziliyor, yörüngeleri de onlara yer açacak kadar geniş.
     */
    SISTEM_YARICAPI: 18000,

    // --- Kapı ---
    KAPI_YARICAPI: 800,
    KAPI_SARJI: 90,
    /** Şarj kesilince ilerleme %50 oranında geri sayar (§5.1). */
    KAPI_GERI_SAYIM: 0.5,
    /** Kapı seferin bu oranında uyanır (GDD: 18/22). */
    KAPI_ACILIS: 0.80,

    // --- Çöküş ---
    /** Gövde oranı / saniye (§9). */
    COKUS_HASARI: 0.015,
    /**
     * 4 kademe (§9). `at` = sefer oranı, `r` = kademe sonrası yarıçap.
     * Son kademe Kapı uyanışıyla (%80) çakışır: Kapı açıldığında güvenli alan
     * zaten Kapı'nın hemen etrafıdır — §5'teki "herkesin rotası artık aynı".
     */
    COKUS_KADEMELERI: [
        { at: 0.22, r: 13500 },
        { at: 0.42, r: 10200 },
        { at: 0.62, r: 7800 },
        { at: 0.82, r: 5700 },
    ],
    /** Bir kademenin kapanma süresi. */
    KADEME_SURESI: 30,
    /** Kapanmadan kaç saniye önce anons (§9: sürpriz ölüm yok). */
    KADEME_UYARISI: 20,

    // --- Kovan ---
    /** Can ve hasar ×10 ölçekte (DarkOrbit sayıları): oranlar aynı, rakamlar büyük. */
    KOVAN_GOVDE: 120000,
    KOVAN_HIZI: 90,
    KOVAN_DONUS: (8 * Math.PI) / 180,
    /**
     * Dönüş merkezi kıçta: gemi kamyon gibi kıçından döner, pruva savrulur.
     * Gövde boyunun bu oranı kadar geride (0 = merkez, 0.5 = tam kıç).
     */
    KOVAN_DONUS_MERKEZI: 0.42,
    /**
     * Tam 180° arkaya tıklandığında dönüş yönü her karede işaret değiştirip
     * gemiyi titretiyordu. Bu açının üstünde bir yöne kilitlenilir, aşağısında
     * bırakılır (histerezis).
     */
    DONUS_KILIT: (166 * Math.PI) / 180,
    DONUS_BIRAK: (20 * Math.PI) / 180,
    /** Hedefe bu mesafede dur. */
    KOVAN_VARIS: 90,
    /** mothership_1.glb ham boyu (205 × 149 × 456). Ölçeklenmiyor. */
    KOVAN_BOYU: 456,
    KOVAN_ENI: 205,
    /**
     * Çarpışma kapsülü gövdenin İÇİNDE kalmalı: uzunluk 0.32·boy + 0.28·en
     * yarıçap ≈ 203, gerçek yarı boy 228. Daha büyüğü görünmeyen bir duvar gibi
     * hissettiriyordu.
     */
    KOVAN_KAPSUL_UZUNLUK: 0.32,
    KOVAN_KAPSUL_YARICAP: 0.28,
    /** Ambar ağzı geminin ORTASINDA — bordaya yanaşıp kargoyu boşaltırsın. */
    AMBAR_AGZI_OFFSET: { x: 0, z: 0 },
    AMBAR_AGZI_YARICAP: 130,
    /** Avcı, Kovan merkezinin bu kadar kıçında doğar (gövde kapsülünün dışında). */
    DOGUS_MESAFESI: 280,
    /** Avcının çarpışma yarıçapı — küçük, çünkü avcılar birbirini bloklamaz. */
    AVCI_YARICAP: 13,
    /**
     * Blazing Sails mantığı: geri vites yok. Kafa kafaya çarpınca gaz düşer,
     * sonra bu hızda toparlanır (1/sn oranı). Sıyırma darbeleri gazı kesmez.
     */
    KOVAN_CARPMA_ESIGI: 0.35,
    KOVAN_CARPMA_TABAN: 0.14,
    KOVAN_TOPARLANMA: 0.4,
    /** Posta kenetlenme menzili. */
    /**
     * Gövde katı olduğu için avcı postun tam üstüne gelemez; bordadan yanaşıp
     * kenetlenir. Menzil, gövde yarı genişliği (≈113) + avcı yarıçapı kadar
     * olmalı, yoksa hiçbir posta kenetlenilemez.
     */
    POST_YARICAP: 170,

    // --- Taret ---
    TARET_HASARI: 3500,
    TARET_SARJ: 2.4,
    /** Taret uzun menzilli top: taret postunda kamera geniş açıya geçer. */
    TARET_MENZIL: 1400,
    TARET_MERMI_HIZI: 600,

    // --- Avcı ---
    AVCI_GOVDE: 4000,
    AVCI_KALKAN: 4000,
    /** Kalkan saniyede bu oranda dolar; gövde kendiliğinden dolmaz. */
    KALKAN_YENILENME: 0.05,
    /** Çarpışma sonrası kalkan bu kadar süre yenilenmez. */
    KALKAN_GECIKME: 4,
    /**
     * Kalkan gelen hasarın bu kadarını yer, kalanı GÖVDEYE sızar. DarkOrbit'in
     * ince mekaniği: kalkan doluyken bile gövde erir, yani kalkana güvenip
     * dövüşe girmek bedava değil.
     */
    KALKAN_EMILIM: 0.8,

    /**
     * Silah birebir DarkOrbit (emülatör: AttackManager.CheckLaserAttackTime):
     * SANİYEDE BİR salvo, bütün namlular aynı anda, ekranda tek büyük sayı.
     * Saniyedeki hasar önceki hızlı akışla aynı (600 × cephane çarpanı).
     */
    AVCI_HASAR: 150,
    /** Salvo başına ışın — modelin namlularından sırayla çıkar. */
    AVCI_LAZER: 4,
    AVCI_ATIS_SARJ: 1.0,
    /**
     * Menzil EKRANA göre (DarkOrbit): en geniş zoom'da ekranın yarı genişliği
     * ~370 br — menzilin kıyısındaki hedef ekranın kenarında görünür. 900'de
     * kavga ekran dışında geçiyordu, düşmanı hiç görmüyordun.
     */
    AVCI_MENZIL: 400,
    /**
     * Lazer HEDEF GÜDÜMLÜ (DarkOrbit): kilitli hedefe gider, hareketli hedefin
     * önüne nişan almak gerekmez. Kaçmanın yolu menzilden çıkmak.
     */
    AVCI_MERMI_HIZI: 1500,
    /** Lazer ıska şansı var — DarkOrbit'in "MISS"i. Roket ıskalamaz. */
    AVCI_ISABET: 0.9,
    /** Hasar her atışta ±bu oranda zar atar — sabit sayı hissi olmasın. */
    AVCI_HASAR_SAPMA: 0.12,

    /**
     * Roket (Q): uzun şarj, ağır vuruş, LAZERDEN UZUN MENZİL ama yavaş mermi.
     * Menzil savaşının açılış hamlesi — uzaktan atarsın, hedef kaçabilir.
     */
    AVCI_ROKET_HASAR: 1300,
    AVCI_ROKET_SARJ: 5,
    AVCI_ROKET_MENZIL: 520,
    AVCI_ROKET_HIZI: 520,

    // --- Savunma dronları (§8.1) ---
    /** Tehlike eşiği aşılınca yatak başına en fazla bu kadar dron. */
    DRON_ADET: 3,
    /** Yeni dron bu aralıkla çıkar. */
    DRON_ARALIK: 6,
    DRON_GOVDE: 2200,
    /** Botlar oyuncudan üçte bir yavaş (BOT_HIZ_ORANI). */
    DRON_HIZ: 157,
    DRON_HASAR: 160,
    DRON_ATIS_SARJ: 1.5,
    /** Oyuncunun 900'ünden kısa: dronlar kite edilebilir (menzil savaşı). */
    DRON_MENZIL: 280,
    /** Dron yataktan bu kadar uzaklaşmaz. */
    DRON_TASMA: 900,

    // --- Rakip mürettebat (§10) ---
    RAKIP_AVCI: 3,
    /** Filo katmanı kararını bu aralıkla yeniler. */
    RAKIP_KARAR: 12,
    /** Kancalar kargo taşıyan avcıyı bu menzilde avlar. */
    RAKIP_AV_MENZILI: 3500,
    AVCI_HIZI: 235,
    /**
     * Yapay zekâ avcıları oyuncudan üçte bir yavaş (DarkOrbit NPC'leri gibi):
     * kaçabilir, kite edebilir, pozisyon seçebilirsin.
     */
    BOT_HIZ_ORANI: 2 / 3,
    /** Dolu kargoyla (§15). Aradaki değerler kargo oranıyla lerp'lenir. */
    AVCI_DOLU_HIZ: 170,
    /**
     * Neredeyse anlık dönüş. Mevcut oyunun MovementSystem'i 15 rad/sn kullanıyor;
     * daha yavaş bir değer avcıyı ağır ve "kabız" hissettiriyordu.
     */
    AVCI_DONUS: 15,
    AVCI_VARIS: 3,
    AVCI_DOGUS: 15,
    /** Konfig geçişi (§7): bu sürede silah susar. Formasyon şarjı (emülatör: 3 sn). */
    KONFIG_SURESI: 3,
    FORMASYON_SARJ: 3,
    AVCI_KARGO: 6,

    // --- Yatak ---
    YATAK_YARICAP: 330,
    /** Arketipi olmayan yataklar için yedek gövde/menzil. */
    YATAK_GOVDE: 130,
    // --- Reaktör (§6.1) ---
    /** Toplam pip. Rafineri Güç Hücresi ile 3'e kadar artabilir. */
    REAKTOR_PIP: 10,
    /** Modül gücü reaktörden yer; en az bu kadar pip dağıtılabilir kalmalı. */
    REAKTOR_MIN: 4,
    REAKTOR_MAKS_BONUS: 3,
    /** Motor: hız çarpanı = TABAN + pip × ADIM (3 pip ≈ 1.0). */
    MOTOR_TABAN: 0.55, MOTOR_ADIM: 0.15,
    /** Kalkan: gelen hasar çarpanı = 1 − pip × ADIM. */
    KALKAN_ADIM: 0.09,
    /** Silah: taret hasarı çarpanı. */
    SILAH_TABAN: 0.60, SILAH_ADIM: 0.20,
    /** Kapı sürücüsü: şarj hızı çarpanı (2 pip ≈ 1.0). */
    KAPI_TABAN: 0.60, KAPI_ADIM: 0.20,

    // --- Tarayıcı (§6.1) ---
    /** Post boşken mürettebatın gözle gördüğü menzil. */
    TARAYICI_TABAN: 3200,
    /** Post doluyken menzil (Otomat'ta %55'i). */
    TARAYICI_MENZIL: 14000,

    // --- Gövde yarıkları (§6.1, §6.2) ---
    /** Bu gövde oranlarının altına inince yeni yarık açılır. */
    YARIK_ESIKLERI: [0.85, 0.70, 0.55, 0.40, 0.25],
    /** Her açık yarık saniyede bu kadar gövde oranı sızdırır. */
    YARIK_SIZINTI: 0.0007,
    /** Her açık yarık hızı bu oranda düşürür. */
    YARIK_HIZ_CEZASI: 0.05,
    /** Yarığa bu mesafede onarım yapılır. */
    YARIK_YARICAP: 190,
    /** Bir yarık kaç saniyede kapanır. */
    YARIK_ONARIM_SURESI: 12,
    /** Kapanan yarık gövdenin bu oranını geri verir. */
    YARIK_ONARIM_KAZANCI: 0.04,

    // --- Rafineri (§6.1) ---
    /** Kuyrukta en fazla bu kadar iş. */
    RAFINERI_KUYRUK: 4,

    // --- Otomat (§12.1) ---
    /** Otomat bir postu insanın bu verimiyle çalıştırır. */
    OTOMAT_VERIM: 0.55,
    /** Aynı anda en fazla `6 − oyuncu` otomat. */
    OTOMAT_TAVAN: 6,

    /** Tehlike, yağma bırakılınca saniyede bu kadar söner (§8.1). */
    TEHLIKE_SONME: 7,
    /** Bu değerin üstünde yatak rakip tarayıcılarında parlar. */
    TEHLIKE_ESIGI: 60,
    /** 8 sn'de 1 birim → 6 birimlik dolum ≈ 45 sn (§15). */
    YATAK_BIRIM_SURESI: 8,
    /** Yatak toplam değeri 18-30 birim (§15). Faz 0: sabit. */
    YATAK_DEGERI: 24,

    // --- Konteyner ---
    KONTEYNER_TOPLAMA_YARICAP: 90,

    // --- Meta (Faz 2, §11) ---
    /** Faz 2 Derinlik tavanı (I-V); VI-X Faz 3. */
    DERINLIK_MAKS: 5,
    YARA_MAKS: 5,
    MODUL_YUVASI: 8,
    /** Sefere çıkma bedeli; yetmezse sefer bir kademe sığ geçer (§11.2). */
    YAKIT_BEDELI: 40,

    // --- Enkaz Modu (§6.2) ---
    /** Gövde sıfırlanınca bu sürede %25'e tamir edilmeli, yoksa sefer kaybı. */
    ENKAZ_SURESI: 180,
    ENKAZ_ESIK: 0.25,
    ENKAZ_DOGUS: 40,
    ENKAZ_TARET: 0.3,

    // --- Sistem değiştiricileri (§13.2) ---
    /** Nebula: tarayıcı menzili −%60. */
    NEBULA_TARAYICI: 0.4,
    /** İyon Fırtınası: her PERIYOT saniyenin son SURE'sinde kalkanlar düşer; UYARI kadar önce anons. */
    IYON_PERIYOT: 100,
    IYON_SURESI: 15,
    IYON_UYARISI: 10,
    /** Sıcak Çekirdek: yataklar ×1.4, Çöküş (ve sefer saati) ×1.25 hızlı. */
    SICAK_ZENGINLIK: 1.4,
    SICAK_HIZ: 1.25,
    /** Enkaz Tarlası: küme × kaya; ilk Çöküş halkasının içinde (doğuş noktaları temiz). */
    ENKAZ_KUME: 6,
    ENKAZ_KAYA: 11,
    ENKAZ_KUME_R: 1700,
    ENKAZ_KAYA_MIN: 110,
    ENKAZ_KAYA_MAKS: 340,

    // --- Sözleşmeler (§13.3) ve öncelik (§5.1) ---
    /** Kapı'dan ilk çıkan: ganimet +%15, Derinlik +2. */
    ONCELIK_PRIMI: 0.15,
    /** "Reaktör çekirdeği getir": ambarda bu kadar Çekirdek ile çık. */
    SOZLESME_CEKIRDEK: 12,
    /** "Tam yağma": bu kadar yatağı sonuna kadar boşalt. */
    SOZLESME_YATAK: 3,
} as const;

/** Sefer oranı → mutlak saniye. Sıcak Çekirdek seferi kısaltır (`seferSuresi`). */
export const at = (oran: number, sure: number = B.SEFER_SURESI) => oran * sure;
