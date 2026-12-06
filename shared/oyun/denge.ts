// Yeni modun bütün ayar sayıları tek yerde. Hepsi başlangıç tahmini;
// oynayarak ayarlanacak (YENIDEN_TASARIM "Açık konular").

export const D = {
    TICK_HZ: 20,

    // --- alan ---
    /** Oyun alanı yarıçapı; dışına gidilemez. */
    ALAN: 4200,
    /** Sistem girişi (doğuş noktası). */
    GIRIS: { x: 0, z: 2600 },

    // --- gemi ---
    GEMI_YARICAP: 16,
    GEMI_DONUS: 15,
    VARIS: 3,
    /** Kalkan hasarın bu kadarını yer, kalanı gövdeye geçer (DarkOrbit). */
    KALKAN_EMILIM: 0.8,
    KALKAN_BEKLEME: 4,
    KALKAN_DOLUM: 0.06,
    DOGUS_SURESI: 5,
    /** Kredi parçacığı bu yakınlıkta toplanır (istemci içeri uçurur). */
    MIKNATIS: 190,
    PARCA_TOPLAMA: 70,

    // --- mermiler (br/sn) ---
    LAZER_HIZI: 1500,
    ROKET_HIZI: 680,
    DRON_HIZI: 1400,
    DUSMAN_LAZER_HIZI: 1100,
    /** Çoklu: ek ışınlar seçili hedefin bu yakınındaki düşmanlara gider. */
    COKLU_YARICAP: 300,
    ZINCIR_YARICAP: 240,
    ZINCIR_ZAYIFLAMA: 0.85,
    DELICI_BOY: 280,
    DELICI_EN: 30,
    /** Patlama desteği vuruş hasarının bu kadarını çevreye verir. */
    PATLAMA_ORAN: 0.5,
    YAVAS_SURE: 2,
    MAYIN_KURULMA: 0.5,
    MAYIN_OMUR: 25,
    MAYIN_TETIK: 62,
    MAYIN_TAVAN: 40,
    SOK_ITME: 95,
    SOK_ARA: 0.28,
    DRON_YORUNGE: 58,

    // --- düşmanlar ---
    SURU: { can: 200, hiz: 150, hasar: 55, yaricap: 18, bekleme: 0.8, kredi: 3, krediSans: 0.38 },
    // Menzil ve dolanma mesafesi ekrana sığar (kamera 50-350 sabit): ateş eden görünür.
    ELIT: { can: 9000, hiz: 125, hasar: 180, yaricap: 42, bekleme: 1.5, menzil: 360, mesafe: 230, kredi: 45 },
    BOSS: { can: 45000, hiz: 95, hasar: 200, yaricap: 95, bekleme: 1.6, menzil: 420, mesafe: 260 },
    /** Seviye başına can ve hasar büyümesi. */
    SEVIYE_CAN: 1.24,
    SEVIYE_HASAR: 1.12,
    /** Her ek oyuncu düşman canını bu kadar artırır. */
    OYUNCU_CAN: 0.55,
    /** Aynı anda en çok bu kadar düşman (performans tavanı). */
    DUSMAN_TAVAN: 520,
    /** Seviyeye göre hedef Sürü sayısı (1-5); sonrası +70/seviye. */
    SURU_HEDEF: [30, 55, 100, 170, 250],
    SURU_DOGUS_HIZI: 26,
    SURU_GRUP: [6, 14] as [number, number],
    SURU_MESAFE: [700, 900] as [number, number],
    ELIT_ARA: 42,
    ELIT_ARA_ELIT_DUGUM: 17,
    ELIT_TAVAN: 3,

    // --- boss çubuğu ---
    BAR_SURU: 0.005,
    BAR_ELIT: 0.05,
    BAR_ENKAZ: 0.15,
    BAR_ZAMAN: 0.0025,
    BOSS_UYARI: 10,
    SANDIK_SURESI: 20,
    /** Boss saldırıları arası (sn). */
    BOSS_SALDIRI: 3.4,

    // --- enkaz ---
    ENKAZ_SAYI: 3,
    ENKAZ_UYANMA: 460,
    ENKAZ_KREDI: 320,

    // --- sefer ---
    YEDEK_TABAN: 3,
    OYLAMA_SURESI: 15,
    GECIS_SURESI: 2.5,
    TAHLIYE_SURESI: 60,
    TASIMA_CAN: 40000,
    TASIMA_YARICAP: 140,
    /** Taşıma gemisi zırhlı: düşman hasarının bu kadarını alır. */
    TASIMA_ZIRH: 0.3,
    /** Sürü taşıma gemisine olan mesafeyi bu kadar kısa sayar (<1: gemiyi kollar). */
    TASIMA_CEKIM: 0.8,
    /**
     * Tahliyede Sürü sabit hızla gelir (hedef sayıya anında dolmaz): normal
     * kalabalık bu kadar saniyede doğar. Kesen ekip yetişir, yetişemeyen boğulur.
     */
    TAHLIYE_DOGUS: 20,
    /** Tahliyede aynı anda en çok: normal hedef × çarpan + ek. */
    TAHLIYE_TAVAN: [1.5, 20] as [number, number],
    SONUC_SURESI: 25,
};

/** Seviye L için düşman çarpanları. */
export const seviyeCan = (L: number) => Math.pow(D.SEVIYE_CAN, Math.max(0, L - 1));
export const seviyeHasar = (L: number) => Math.pow(D.SEVIYE_HASAR, Math.max(0, L - 1));
export const seviyeKredi = (L: number) => 1 + 0.3 * Math.max(0, L - 1);
export const suruHedefi = (L: number) =>
    L <= D.SURU_HEDEF.length ? D.SURU_HEDEF[Math.max(1, L) - 1] : D.SURU_HEDEF[D.SURU_HEDEF.length - 1] + (L - D.SURU_HEDEF.length) * 70;
