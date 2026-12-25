// Oyunun bütün ayar sayıları tek yerde (TASARIM §10). Hepsi
// başlangıç tahmini; oynayarak ayarlanacak. v5: yavaş ve anlaşılır oyun —
// düşman sayısı 1'den başlar, zorlukla birlikte yavaş yavaş artar.

/** Düşman türü değerleri (seviye 1, tek oyuncu). menzil: ateş; mesafe: dolanma. */
interface DusmanDegeri { can: number; hiz: number; hasar: number; yaricap: number; bekleme: number; menzil: number; mesafe: number; kredi: number; puan: number }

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
    /** Tıklanan parça bu yakınlıkta alınır. */
    PARCA_TOPLAMA: 70,
    /** Yanında arkadaşı olan düşen bu kadar sn bekler; biri bu yakınlıkta durursa kalkar. */
    KURTARMA_SN: 20,
    KURTARMA_R: 160,
    KURTARMA_SURE: 3.5,
    KURTARMA_CAN: 0.35,
    /** Pilotun pilota hasarı ve bir saniyede işleyebilecek en çok pay (can + kalkan). */
    PVP_HASAR: 0.4,
    PVP_TAVAN: 0.08,
    DUELLO_R: 900,
    DUELLO_SURE: 120,

    // --- mermiler (br/sn) ---
    LAZER_HIZI: 1200,
    ROKET_HIZI: 500,
    DRON_HIZI: 1200,
    /** Güdümlü kalan düşman ateşi: Yansıtıcı'nın geri yolladığı ışın ve harabe taretleri. */
    DUSMAN_LAZER_HIZI: 850,
    /**
     * Kaçılabilir düşman ateşi. hiz: br/sn · onde: öndeleme (0 bulunduğu yere, 1 tam önüne) · yelpaze: mermi sayısı ·
     * aci: mermiler arası (rad). Duran ve düz giden vurulur; yön değiştiren kaçar.
     */
    ATIS: {
        suru: { hiz: 430, onde: 0, yelpaze: 1, aci: 0 },
        avci: { hiz: 470, onde: 0.8, yelpaze: 1, aci: 0 },
        elit: { hiz: 520, onde: 1, yelpaze: 1, aci: 0 },
        bekci: { hiz: 480, onde: 1, yelpaze: 3, aci: Math.PI / 20 },
        boss: { hiz: 500, onde: 0.8, yelpaze: 5, aci: Math.PI / 15 },
        diger: { hiz: 450, onde: 0.5, yelpaze: 1, aci: 0 },
    },
    /** Kaçılabildiği için vurunca daha çok acıtır. Yelpazenin ortası tam vurur (kavga uzaklığında yalnız o değer); yandakiler kalan ×0,4'ü bölüşür. */
    ATIS_HASAR: 1.5,
    ATIS_YELPAZE: 1.4,
    ATIS_YARICAP: 7,
    /** Ömür: menzilin bu katı kadar yol alır. */
    ATIS_MENZIL: 1.6,
    // --- konum, bozma, savuşturma ---
    /** Ağır düşmanların burnunu çevirme hızı (rad/sn). Arkadan (burundan 130°+) vuruş ×ARKADAN. */
    DONUS: { elit: 1.2, topcu: 1.1, bekci: 0.9, boss: 0.7, yuva: 0.6 } as Partial<Record<string, number>>,
    ARKADAN: 1.35,
    ARKADAN_ACI: 130 * Math.PI / 180,
    /** Saka'nın V'si: basıştan sonraki bu sürede (sn) gelen ilk gerçek vuruş yutulur. Isı gibi sızan küçük hasar sayılmaz. */
    SAVUSTURMA_SN: 0.35,
    SAVUSTURMA_ESIK: 25,
    SAVUSTURMA_KALKAN: 0.15,
    /** Çoğaltıcı: Roket/Yıldırım'ın ek atışları seçili hedefin bu yakınındakilere gider (Lazer hep tek hedef). */
    COKLU_YARICAP: 300,
    ZINCIR_YARICAP: 240,
    ZINCIR_ZAYIFLAMA: 0.85,
    DELICI_BOY: 280,
    DELICI_EN: 30,
    /** Patlatıcı vuruş hasarının bu kadarını çevreye verir. */
    PATLAMA_ORAN: 0.5,
    YAVAS_SURE: 2,
    MAYIN_KURULMA: 0.5,
    MAYIN_OMUR: 25,
    MAYIN_TETIK: 62,
    MAYIN_TAVAN: 40,
    SOK_ITME: 95,
    SOK_ARA: 0.28,
    DRON_YORUNGE: 58,
    /** Dron (§3): çağrılınca bu kadar sn açık kalır, saniyede bir ateş eder. */
    DRON_SURE: 10,
    DRON_ATES: 1,

    // --- beceriler (§3) ---
    /** Hasar Tetikleyici: toplam Can + Kalkan'ın bu kadarı hasar alındıkça bir kez. */
    HASAR_TETIK: 0.1,

    // --- düşmanlar (§4, §10) ---
    /** Gezgin (kodda 'suru'): pasif, 1-3'lü gruplar. */
    GEZGIN: { can: 1100, hiz: 100, hasar: 60, yaricap: 18, bekleme: 1.6, menzil: 235, mesafe: 160, kredi: 2.5, puan: 1 } as DusmanDegeri,
    /** Avcı: saldırgan, seviye 2'den gruplara karışır. */
    AVCI: { can: 2000, hiz: 115, hasar: 90, yaricap: 20, bekleme: 1.4, menzil: 270, mesafe: 180, kredi: 4, puan: 2 } as DusmanDegeri,
    ELIT: { can: 3000, hiz: 90, hasar: 200, yaricap: 42, bekleme: 1.5, menzil: 325, mesafe: 205, kredi: 15, puan: 5 } as DusmanDegeri,
    BOSS: { can: 15000, hiz: 75, hasar: 220, yaricap: 95, bekleme: 1.6, menzil: 380, mesafe: 235, kredi: 65, puan: 0 } as DusmanDegeri,
    /** 6 yeni bölgesel arketip (Faz 3: BotW / Elden Ring düşman çeşitliliği). */
    KALKANLI: { can: 2800, hiz: 84, hasar: 135, yaricap: 28, bekleme: 1.55, menzil: 260, mesafe: 175, kredi: 7, puan: 3 } as DusmanDegeri,
    TOPCU: { can: 1750, hiz: 74, hasar: 260, yaricap: 26, bekleme: 2.9, menzil: 520, mesafe: 440, kredi: 8, puan: 3 } as DusmanDegeri,
    YUVA: { can: 4400, hiz: 54, hasar: 75, yaricap: 38, bekleme: 2.1, menzil: 300, mesafe: 250, kredi: 14, puan: 4 } as DusmanDegeri,
    MAYINCI: { can: 1950, hiz: 122, hasar: 165, yaricap: 22, bekleme: 1.8, menzil: 260, mesafe: 190, kredi: 7, puan: 3 } as DusmanDegeri,
    BAGLAYICI: { can: 2150, hiz: 96, hasar: 85, yaricap: 24, bekleme: 1.7, menzil: 360, mesafe: 270, kredi: 8, puan: 3 } as DusmanDegeri,
    BEKCI: { can: 7800, hiz: 72, hasar: 210, yaricap: 52, bekleme: 1.7, menzil: 350, mesafe: 220, kredi: 30, puan: 8 } as DusmanDegeri,
    /** Faz E: 3 yeni derin taktik düşman. */
    KAPAN: { can: 2100, hiz: 108, hasar: 135, yaricap: 24, bekleme: 1.8, menzil: 260, mesafe: 185, kredi: 9, puan: 3 } as DusmanDegeri,
    TASIYICI: { can: 3400, hiz: 78, hasar: 0, yaricap: 32, bekleme: 9.0, menzil: 380, mesafe: 290, kredi: 11, puan: 4 } as DusmanDegeri,
    YANSITICI: { can: 2900, hiz: 82, hasar: 120, yaricap: 28, bekleme: 1.7, menzil: 290, mesafe: 195, kredi: 10, puan: 4 } as DusmanDegeri,
    /** Kuşaktaki damarlı kaya: durur, vurulunca kırılır. */
    KRISTAL: { can: 3000, hiz: 0, hasar: 0, yaricap: 40, bekleme: 1e9, menzil: 0, mesafe: 0, kredi: 0, puan: 0 } as DusmanDegeri,
    /** Yansıtıcı'nın aynası: yarı açısı (rad) ve geri yolladığı pay. İstemci yayı da bundan çizer. */
    AYNA_ACI: 78 * Math.PI / 180,
    AYNA_PAY: 0.50,
    /** Seviye başına can ve hasar büyümesi. */
    SEVIYE_CAN: 1.15,
    SEVIYE_HASAR: 1.07,
    /** Her ek oyuncu düşman canını bu kadar artırır, haritaya bir grup ekler. */
    OYUNCU_CAN: 0.4,
    /** Aynı anda en çok bu kadar düşman (performans tavanı). */
    DUSMAN_TAVAN: 520,
    /** Seviye 2'den bir grup üyesinin Avcı olma şansı. */
    AVCI_PAY: 0.3,
    /** Kalabalık eğrisi (§4): [seviye, grup sayısı, en az, en çok]; arası düz artar. */
    KALABALIK: [[1, 6, 1, 2], [5, 8, 2, 4], [10, 11, 3, 6], [15, 13, 4, 8], [20, 16, 5, 10], [25, 18, 7, 14]] as const,
    /** Gruplar birbirinden ve girişten bu kadar uzak doğar. */
    GRUP_ARA: 650,
    GIRIS_BOS: 800,

    // --- av (§4) ---
    /** Radar: düşmanlar bu yakınlıkta görünür (ekibin radarı ortak). */
    RADAR: 1400,
    /** Saldırgan düşman bu yakınlıkta fark eder. */
    FARK: 350,
    /** Bir düşmana vurulunca bu yakınındakiler de saldırır. */
    YARDIM: 500,
    /** Vazgeçme: hedef bu kadar uzakta VAZGEC_SURE kalırsa ya da düşman yerinden VAZGEC_EV uzaklaşırsa. */
    VAZGEC_UZAK: 1000,
    VAZGEC_SURE: 4,
    VAZGEC_EV: 1800,
    /** Dolaşma: yerinin bu kadar çevresinde, hızının bu oranıyla. */
    GEZ_YARICAP: 250,
    GEZ_HIZ: 0.3,
    /** Eve dönerken saniyede canının bu kadarı dolar. */
    DONUS_DOLUM: 0.3,
    /** Yeniden doğma: grup tamamen ölünce [en az, en çok] sn sonra, bütün gemilerden uzakta. */
    YENIDEN: [25, 40] as [number, number],
    YENIDEN_UZAK: 1500,
    /** H2: yakıt toplayanı sezen grup bu uzakta (radarın içinde, kıyıya yakın) doğar ve gelir. */
    SEZME_UZAK: 1300,

    // --- boss çubuğu (§4, v6) ---
    /** Çubuk zamanla dolmaz. Tam çubuk bu kadar puan: her yaratık istasyonu (enkaz) BAR_TAM/sayı,
     *  her düşman kendi 'puan'ı kadar (Gezgin %1, Avcı %2, Elit %5). */
    BAR_TAM: 100,
    BOSS_UYARI: 10,
    /** Boss ölünce düşenleri toplamak için bekleme (sn). */
    SANDIK_SURESI: 8,
    /** Boss saldırıları arası (sn). */
    BOSS_SALDIRI: 3.4,

    // --- enkaz ---
    ENKAZ_SAYI: 3,
    ENKAZ_UYANMA: 460,
    ENKAZ_KREDI: 32,
    /** Savunucu: seviye 1'de 2, her seviyede +1, en çok 8; seviye 3'ten bir de Elit. */
    ENKAZ_SAVUNUCU: [2, 8] as [number, number],

    // --- ganimet (§10; düşmandan ekipman düşme oranları %50 düşürüldü; ayrı ekipman zarı yok) ---
    /** Parça (kutu) düşme şansı: Gezgin/Avcı, Elit, yaratık istasyonu, boss. */
    KUCUK_PARCA: 0.00075,
    ELIT_PARCA: 0.025,
    ENKAZ_PARCA: 0.015,
    BOSS_PARCA: 0.0625,

    // --- Öz damlaları (kesilen düşmanlardan çok yavaş dolum) ve yıldız korona ısısı ---
    FTL_ESIK: 520,
    /** Karkas gövdesine işleyen yaratık hasarı (hanedan.ts'teki kuralda %25 yazar). */
    KARKAS_DAYANIM: 0.75,
    /** Motorla çıkılan en yüksek hız; ışık hızı eşiğinin altında kalmalı, üstünde ateş edilmez ve yanaşılmaz. */
    HIZ_TAVAN: 500,
    OZ_GEZGIN: 0.08,
    OZ_AVCI: 0.15,
    OZ_ELIT: 0.9,
    OZ_BOSS: 3.5,
    KORONA_ISI_HIZ: 4.5,
    KORONA_ISI_SOGUMA: 8,
    KORONA_ISI_HASAR: 45,
    /** Güneş patlaması (korona biyomu): şimdilik kapalı. true yapınca uyarısı, görüntüsü ve ısısı geri gelir. */
    GUNES_PATLAMASI: false as boolean,
};

/** Seviye L için düşman çarpanları. */
export const seviyeCan = (L: number) => Math.pow(D.SEVIYE_CAN, Math.max(0, L - 1));
export const seviyeHasar = (L: number) => Math.pow(D.SEVIYE_HASAR, Math.max(0, L - 1));
export const seviyeKredi = (L: number) => 1 + 0.3 * Math.max(0, L - 1);

/** Kalabalık eğrisi (§4): seviye L'de haritadaki grup sayısı ve grup büyüklüğü. */
export function kalabalik(L: number): { grup: number; boy: [number, number] } {
    const k = D.KALABALIK;
    const s = Math.max(k[0][0], Math.min(k[k.length - 1][0], L));
    let i = 0;
    while (i < k.length - 2 && s > k[i + 1][0]) i++;
    const [l0, g0, a0, b0] = k[i], [l1, g1, a1, b1] = k[i + 1];
    const f = (s - l0) / (l1 - l0);
    const ara = (a: number, b: number) => Math.round(a + (b - a) * f);
    return { grup: ara(g0, g1), boy: [ara(a0, a1), ara(b0, b1)] };
}
