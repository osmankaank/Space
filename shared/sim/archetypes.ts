// Yatak arketipleri (GDD §8). Her biri EL YAPIMI; prosedürel olan yalnızca
// yerleşimleri (§18 risk tablosu: "Yataklar el yapımı arketipler, sadece
// yerleşimleri prosedürel").

export type Kaynak = 'alasim' | 'cekirdek' | 'veri' | 'yakit';

export const KAYNAK_ADI: Record<Kaynak, string> = {
    alasim: 'Alaşım',
    cekirdek: 'Çekirdek',
    veri: 'Veri',
    yakit: 'Yakıt',
};

/** Boş ambar. */
export const emptyHold = (): Record<Kaynak, number> =>
    ({ alasim: 0, cekirdek: 0, veri: 0, yakit: 0 });

export const holdTotal = (h: Record<Kaynak, number>): number =>
    h.alasim + h.cekirdek + h.veri + h.yakit;

export interface Arketip {
    id: string;
    /** Konuşulabilir tür adı (§14). Sıra numarası üretici tarafından eklenir. */
    ad: string;
    kaynak: Kaynak;
    /** Toplam birim aralığı (§15: 18-30, Derin 45-70). */
    deger: [number, number];
    /** Saniye / birim (§15: 8). */
    birimSuresi: number;
    /** Tehlike 0→100 kaç saniyede dolar (§15: 90). */
    tehlikeSuresi: number;
    /** Çarpışma gövdesi ve yağma menzili. */
    govde: number;
    yaricap: number;
    /**
     * Tam verim için gereken eşzamanlı avcı sayısı. İstasyonda 3 nokta aynı
     * anda aktif — tek kişi yarım hızda toplar (§8).
     */
    ekip: number;
    /** Yakınındayken tarayıcı menzili bu oranda düşer (§8: sensör körlüğü). */
    sensorKorlugu: number;
    /** Haritanın kenarına yerleşir, ×2.5 değer (§8). */
    derin: boolean;
    /** Yerleşim yarıçapı aralığı, sistem yarıçapına oran. */
    bant: [number, number];
    /** İstemci görseli seçer. */
    gorsel: 'maden' | 'batik' | 'istasyon' | 'bulut' | 'derin' | 'enkaz';
    renk: number;
}

export const ARKETIPLER: Arketip[] = [
    {
        id: 'maden', ad: 'Maden', kaynak: 'alasim',
        deger: [22, 30], birimSuresi: 8, tehlikeSuresi: 90,
        govde: 130, yaricap: 330, ekip: 1, sensorKorlugu: 0, derin: false,
        bant: [0.22, 0.75], gorsel: 'maden', renk: 0xffc857,
    },
    {
        id: 'batik', ad: 'Batık Gemi', kaynak: 'cekirdek',
        // İçi dar, kaçış zor: yağma hızlı ama tehlike de hızlı dolar.
        deger: [18, 24], birimSuresi: 6.5, tehlikeSuresi: 60,
        govde: 150, yaricap: 260, ekip: 1, sensorKorlugu: 0, derin: false,
        bant: [0.25, 0.70], gorsel: 'batik', renk: 0x8fd4ff,
    },
    {
        id: 'istasyon', ad: 'Terkedilmiş İstasyon', kaynak: 'veri',
        // Üç nokta aynı anda aktif — 2+ kişi ister.
        deger: [20, 26], birimSuresi: 7, tehlikeSuresi: 100,
        govde: 190, yaricap: 420, ekip: 2, sensorKorlugu: 0, derin: false,
        bant: [0.30, 0.72], gorsel: 'istasyon', renk: 0xc06bff,
    },
    {
        id: 'bulut', ad: 'Yakıt Bulutu', kaynak: 'yakit',
        // Sensör körlüğü: kimin geldiğini görmezsin.
        deger: [20, 28], birimSuresi: 8, tehlikeSuresi: 110,
        govde: 90, yaricap: 520, ekip: 1, sensorKorlugu: 0.6, derin: false,
        bant: [0.28, 0.78], gorsel: 'bulut', renk: 0x35d6a0,
    },
    {
        id: 'enkaz', ad: 'Rakip Enkazı', kaynak: 'cekirdek',
        // Ne varsa: hızlı ama az. Sahibi geri gelebilir (Faz 1 adım 3).
        deger: [12, 18], birimSuresi: 5, tehlikeSuresi: 70,
        govde: 110, yaricap: 300, ekip: 1, sensorKorlugu: 0, derin: false,
        bant: [0.35, 0.80], gorsel: 'enkaz', renk: 0xff8d97,
    },
    {
        id: 'derin', ad: 'Derin Yatak', kaynak: 'alasim',
        // ×2.5 değer, haritanın kenarında: ölürsen dönüş uzun.
        deger: [45, 70], birimSuresi: 8, tehlikeSuresi: 120,
        govde: 170, yaricap: 380, ekip: 1, sensorKorlugu: 0, derin: true,
        bant: [0.82, 0.94], gorsel: 'derin', renk: 0xff5d6c,
    },
];

export const arketip = (id: string): Arketip =>
    ARKETIPLER.find(a => a.id === id) ?? ARKETIPLER[0];
