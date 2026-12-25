// Parçalar, ızgara, yuvalar ve bağlantılar (TASARIM §3).
//
// Kurallar:
//   1. Lazerler saldırı silahıdır: Boşluk seçili lazerle saldırır, çubukta
//   tıklanan lazer seçilir. Diğer silahlar beceridir: Q, W, E, R. 2. (Cihaz — sonra.)
//   3. Destek tek karelik taştır, kenarıyla dokunduğu parçaları değiştirir; ışık
//   yalnızca gerçekten bir şey yapıyorsa yanar. 4. Gövde parçası sayı ekler;
//   silah destekleri ona etki etmez, evrensel destekler eder. Motor yoksa gemi
//   gidemez, Kalkan yoksa kalkan 0; can yenilemeyi Zırh verir.
//   5. Yuvalar: Kalkan ve Motor kendi yuvasının her karesinde +%20 (Ayaz gemilerinde %30); herhangi bir
//   parça başka bir yuvanın her karesinde o kadar eksi. Silahların yuvası yok; destekler etkilenmez.
//   Çekirdeğin kareleri düzdür: yuva yalnız sonradan takılan parçalarda (Gövde, Bıçak) olur.
//
// Her şey veri: yeni destek çoğunlukla bu dosyaya bir satırdır.

import { D } from './denge';
import { HANEDANLAR, type HanedanId } from './hanedan';

export type Nadirlik = 0 | 1 | 2 | 3 | 4;

/** `ad` yalnızca kod ve GOD içindir; ekranda nadirlik adı yazmaz (renk ve çentik yeter). */
export const NADIRLIK = [
    { ad: 'Gri', carpan: 1, css: '#a3acb8' },
    { ad: 'Yeşil', carpan: 1.5, css: '#5fd068' },
    { ad: 'Mavi', carpan: 2, css: '#4aa8ff' },
    { ad: 'Mor', carpan: 3, css: '#b86bff' },
    { ad: 'Turuncu', carpan: 4, css: '#ff9a2e' },
] as const;

export type Sinif = 'silah' | 'destek' | 'govde';
export type SilahTur = 'lazer' | 'roket' | 'mayin' | 'yildirim' | 'sok' | 'dron';
export type TetikTur = 'hasarTetik' | 'kritikTetik' | 'otomatik';
export type DestekTur =
    | 'coklu' | 'zincir' | 'patlama' | 'hizli' | 'guclu' | 'genis' | 'delici' | 'canemici' | 'yavaslatan' | 'nisangah'
    | TetikTur
    | 'yukseltici' | 'kalite' | 'kopru'
    | 'kanliGuc' | 'asiriIvme' | 'cokusKirigi';
export type GovdeTur = 'kalkan' | 'motor' | 'zirh';
export type TurId = SilahTur | DestekTur | GovdeTur;

export type Hucre = readonly [number, number];

export interface TurTanim {
    id: TurId;
    ad: string;
    sinif: Sinif;
    /** Döndürülmemiş şekil (x, y). */
    sekil: readonly Hucre[];
    /** Tek satır, ne yaptığı. Ekranda ipucunda bu görünür. */
    aciklama: string;
    /** Destekte: altıgen, dokunduğu her parçayı etkiler. */
    evrensel?: boolean;
    /** Destekte: tetikleyici (çift çember), bağlı silahı senin yerine ateşler. */
    tetik?: boolean;
    /** Kara Borsa / Yarık lanetli çift taraflı destek. */
    lanetli?: boolean;
    /** En erken hangi sistem seviyesinde düşer. */
    seviye: number;
    /** En düşük nadirlik kademesi (0 Gri .. 4 Turuncu). Hiçbir ekipmanın ayrı düşme ihtimali yoktur. */
    minNadirlik?: Nadirlik;
    /** Düşme ağırlığı: 1 düşebilir (tüm düşenler eşit), 0 normal düşmeden çıkmaz (Kara Borsa özel). */
    agirlik: number;
}

const I2: Hucre[] = [[0, 0], [1, 0]];
const I3: Hucre[] = [[0, 0], [1, 0], [2, 0]];
const L4: Hucre[] = [[0, 0], [0, 1], [0, 2], [1, 2]];
const T4: Hucre[] = [[0, 0], [1, 0], [2, 0], [1, 1]];
const S4: Hucre[] = [[1, 0], [2, 0], [0, 1], [1, 1]];
const O4: Hucre[] = [[0, 0], [1, 0], [0, 1], [1, 1]];
const ARTI: Hucre[] = [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]];
const TEK: Hucre[] = [[0, 0]];

export const TURLER: Record<TurId, TurTanim> = {
    lazer: { id: 'lazer', ad: 'Lazer', sinif: 'silah', sekil: L4, seviye: 1, minNadirlik: 0, agirlik: 1, aciklama: 'Seçili hedefe ışın' },
    roket: { id: 'roket', ad: 'Roket', sinif: 'silah', sekil: I3, seviye: 1, minNadirlik: 0, agirlik: 1, aciklama: 'Seçili hedefe roket, vurunca patlar. Sersemletir' },
    mayin: { id: 'mayin', ad: 'Mayın', sinif: 'silah', sekil: T4, seviye: 1, minNadirlik: 0, agirlik: 1, aciklama: 'Arkana mayın bırakır' },
    yildirim: { id: 'yildirim', ad: 'Yıldırım', sinif: 'silah', sekil: S4, seviye: 2, minNadirlik: 1, agirlik: 1, aciklama: 'Hedefe şimşek, düşmandan düşmana sıçrar' },
    sok: { id: 'sok', ad: 'Şok Dalgası', sinif: 'silah', sekil: ARTI, seviye: 3, minNadirlik: 2, agirlik: 1, aciklama: 'Etrafına halka, düşmanları iter. Sersemletir' },
    dron: { id: 'dron', ad: 'Dron', sinif: 'silah', sekil: O4, seviye: 4, minNadirlik: 2, agirlik: 1, aciklama: '10 sn etrafında dönen dronlar ateş eder' },

    coklu: { id: 'coklu', ad: 'Çoğaltıcı', sinif: 'destek', sekil: TEK, seviye: 1, minNadirlik: 0, agirlik: 1, aciklama: 'Fazladan atış ekler. Ek atışlar zayıf vurur' },
    zincir: { id: 'zincir', ad: 'Sektirici', sinif: 'destek', sekil: TEK, seviye: 1, minNadirlik: 0, agirlik: 1, aciklama: 'Vuruş başka düşmanlara seker' },
    patlama: { id: 'patlama', ad: 'Patlatıcı', sinif: 'destek', sekil: TEK, seviye: 1, minNadirlik: 0, agirlik: 1, aciklama: 'Vuruş patlar, çevreye hasar verir' },
    hizli: { id: 'hizli', ad: 'Hızlandırıcı', sinif: 'destek', sekil: TEK, seviye: 1, minNadirlik: 0, agirlik: 1, aciklama: 'Bekleme kısalır' },
    guclu: { id: 'guclu', ad: 'Güçlendirici', sinif: 'destek', sekil: TEK, seviye: 2, minNadirlik: 1, agirlik: 1, aciklama: 'Daha çok hasar' },
    genis: { id: 'genis', ad: 'Genişletici', sinif: 'destek', sekil: TEK, seviye: 2, minNadirlik: 1, agirlik: 1, aciklama: 'Patlama ve alanlar büyür' },
    delici: { id: 'delici', ad: 'Delici', sinif: 'destek', sekil: TEK, seviye: 3, minNadirlik: 2, agirlik: 1, aciklama: 'Işın düşmanı delip arkasındakine geçer' },
    canemici: { id: 'canemici', ad: 'Can Emici', sinif: 'destek', sekil: TEK, seviye: 3, minNadirlik: 2, agirlik: 1, aciklama: 'Hasarın bir kısmı can olur' },
    yavaslatan: { id: 'yavaslatan', ad: 'Yavaşlatıcı', sinif: 'destek', sekil: TEK, seviye: 3, minNadirlik: 2, agirlik: 1, aciklama: 'Vurulan düşman yavaşlar' },
    nisangah: { id: 'nisangah', ad: 'Nişangâh', sinif: 'destek', sekil: TEK, seviye: 3, minNadirlik: 2, agirlik: 1, aciklama: 'Kritik vuruş şansı artar' },
    hasarTetik: { id: 'hasarTetik', ad: 'Hasar Tetikleyici', sinif: 'destek', tetik: true, sekil: TEK, seviye: 3, minNadirlik: 2, agirlik: 1, aciklama: 'Hasar aldıkça bağlı silahı sana vurana ateşler' },
    kritikTetik: { id: 'kritikTetik', ad: 'Kritik Tetikleyici', sinif: 'destek', tetik: true, sekil: TEK, seviye: 3, minNadirlik: 2, agirlik: 1, aciklama: 'Kritik vuruşta bağlı silahı o düşmana ateşler' },
    // Turuncu kademe: ayrı zar yok, Turuncu (n=4) havuzunda eşit olasılıkla düşer.
    otomatik: { id: 'otomatik', ad: 'Otomatik Ateşleyici', sinif: 'destek', tetik: true, sekil: TEK, seviye: 4, minNadirlik: 4, agirlik: 1, aciklama: 'Bağlı silah hazır oldukça kendiliğinden ateşler' },
    // Mor kademe: ayrı zar yok, Mor+ (n>=3) havuzunda eşit olasılıkla düşer.
    yukseltici: { id: 'yukseltici', ad: 'Yükseltici', sinif: 'destek', evrensel: true, sekil: TEK, seviye: 3, minNadirlik: 3, agirlik: 1, aciklama: 'Dokunduğu her parça bir renk yukarı sayılır' },
    kalite: { id: 'kalite', ad: 'Ayarlayıcı', sinif: 'destek', evrensel: true, sekil: TEK, seviye: 3, minNadirlik: 3, agirlik: 1, aciklama: 'Dokunduğu her parçanın değeri artar' },
    kopru: { id: 'kopru', ad: 'Bağlayıcı', sinif: 'destek', evrensel: true, sekil: TEK, seviye: 3, minNadirlik: 3, agirlik: 1, aciklama: 'İki yanındaki parçalar birbirine dokunuyor sayılır' },
    // Kararsız (Kara Borsa / Çöküş Yarığı): normal düşmeden çıkmaz, yüksek güç + gerçek bedel.
    kanliGuc: { id: 'kanliGuc', ad: 'Kararsız Güç', sinif: 'destek', lanetli: true, sekil: TEK, seviye: 1, agirlik: 0, aciklama: '+%120 hasar, her atışta kalkanın %4\'ünü yer' },
    asiriIvme: { id: 'asiriIvme', ad: 'Aşırı İvme', sinif: 'destek', lanetli: true, sekil: TEK, seviye: 1, agirlik: 0, aciklama: '+%80 atış hızı, -%30 menzil' },
    cokusKirigi: { id: 'cokusKirigi', ad: 'Çöküş Kırığı', sinif: 'destek', lanetli: true, sekil: TEK, seviye: 1, agirlik: 0, aciklama: '+%40 kritik şansı, her atış +12 ısı ekler' },

    kalkan: { id: 'kalkan', ad: 'Kalkan', sinif: 'govde', sekil: I2, seviye: 1, minNadirlik: 0, agirlik: 1, aciklama: 'Kalkan verir · Kalkan yoksa kalkan 0' },
    motor: { id: 'motor', ad: 'Motor', sinif: 'govde', sekil: I2, seviye: 1, minNadirlik: 0, agirlik: 1, aciklama: 'Gemiyi yürütür · Motor yoksa gemi gidemez · Hız en çok 500' },
    zirh: { id: 'zirh', ad: 'Zırh', sinif: 'govde', sekil: TEK, seviye: 1, minNadirlik: 0, agirlik: 1, aciklama: 'Can ve can yenileme ekler' },
    // Mavi+ kademe: ayrı zar yok, Mavi+ (n>=2) havuzunda eşit olasılıkla düşer; kilitli kareyi açar.
};

export const turVarMi = (t: unknown): t is TurId => typeof t === 'string' && Object.prototype.hasOwnProperty.call(TURLER, t);

// ---------------------------------------------------------------- değerler (§10)

export interface SilahTemel {
    hasar: number;
    /** Bekleme, saniye. */
    sarj: number;
    menzil: number;
    /** Alan yarıçapı (roket patlaması, mayın, şok); 0 = yok. */
    alan: number;
}

/**
 * Gri değerler. Nadirlik çarpanı hasara uygulanır. Silahların yuvası olmadığı
 * için bunlar eski plandaki "yuvasında" değerleridir. Dron: hasar her atışın,
 * bekleme çağırmanın (dronlar D.DRON_SURE açık kalır).
 */
export const SILAH: Record<SilahTur, SilahTemel> = {
    lazer: { hasar: 390, sarj: 1, menzil: 430, alan: 0 },
    roket: { hasar: 1500, sarj: 5, menzil: 540, alan: 75 },
    mayin: { hasar: 1050, sarj: 6, menzil: 0, alan: 105 },
    yildirim: { hasar: 450, sarj: 4, menzil: 340, alan: 0 },
    sok: { hasar: 680, sarj: 7, menzil: 0, alan: 230 },
    dron: { hasar: 180, sarj: 20, menzil: 330, alan: 0 },
};

/**
 * Gövde parçalarının Gri değeri. Geminin kendi kalkanı yok, hızı da Motor takılınca işler:
 * iki Gri Motor ile 168 hız (başlangıç).
 */
export const GOVDE: Record<GovdeTur, { deger: number; birim: 'kalkan' | 'hiz' | 'can' }> = {
    kalkan: { deger: 500, birim: 'kalkan' },
    motor: { deger: 60, birim: 'hiz' },
    zirh: { deger: 180, birim: 'can' },
};

/** Gri Zırh'ın can yenilemesi (can/sn); kalkan gibi 4 sn hasar almayınca işler. */
export const ZIRH_YENILEME = 15;

/** Hız renkle yavaş büyür: Turuncu Motor ×4 olsaydı gemi her şeyden kaçardı. */
const HIZ_RENK = [1, 1.1, 1.2, 1.4, 1.6];

/** Gövde parçasının renk çarpanı (Motor'da yumuşak). */
export const govdeRengi = (tur: TurId, n: number) => (tur === 'motor' ? HIZ_RENK : NADIRLIK.map(x => x.carpan))[Math.max(0, Math.min(4, n))];

/** Geminin kendi canı ve hızı. Hız en az bir Motor takılıysa eklenir: motorsuz gemi gidemez. Kalkan yalnız parçadan gelir. */
export const GEMI_TEMEL = { can: 3000, hiz: 48 };

/** Kritik vuruş (§3): her silahın taban şansı ve çarpanı. */
export const KRITIK_SANS = 0.05, KRITIK_CARPAN = 2;
/** Çoğaltıcı'nın ek atışının hasar payı, desteğin rengine göre. Yeşilde ek atış sayısı griyle aynı olduğu için payı yüksektir. */
export const COKLU_PAY: readonly number[] = [0.35, 0.5, 0.35, 0.35, 0.35];
/** Tetikle çıkan atışın hasar oranı, renge göre (Gri %50 → Turuncu %100). */
const TETIK_ORAN = [50, 60, 70, 85, 100];

type Birim = 'adet' | 'yuzde' | 'br' | 'renk';

/**
 * Destek değeri: Gri taban × nadirlik çarpanı. Adet olanlar aşağı yuvarlanır
 * (1, 1, 2, 3, 4). `etkiler`: bu silaha gerçekten bir şey yapar mı — ışık buna
 * göre yanar. `patlamaVar`: Genişletici, patlaması olmayan Lazer'e bir şey yapmaz.
 */
export const DESTEK: Record<DestekTur, {
    taban: number;
    birim: Birim;
    etkiler: (s: SilahTur, patlamaVar: boolean) => boolean;
}> = {
    coklu: { taban: 1, birim: 'adet', etkiler: () => true },
    zincir: { taban: 1, birim: 'adet', etkiler: s => s === 'lazer' || s === 'roket' || s === 'yildirim' || s === 'dron' },
    patlama: { taban: 55, birim: 'br', etkiler: () => true },
    hizli: { taban: 15, birim: 'yuzde', etkiler: () => true },
    guclu: { taban: 20, birim: 'yuzde', etkiler: () => true },
    genis: { taban: 20, birim: 'yuzde', etkiler: (s, p) => s === 'roket' || s === 'mayin' || s === 'sok' || p },
    delici: { taban: 1, birim: 'adet', etkiler: s => s === 'lazer' || s === 'dron' },
    canemici: { taban: 1, birim: 'yuzde', etkiler: () => true },
    yavaslatan: { taban: 15, birim: 'yuzde', etkiler: () => true },
    nisangah: { taban: 5, birim: 'yuzde', etkiler: () => true },
    hasarTetik: { taban: 50, birim: 'yuzde', etkiler: () => true },
    kritikTetik: { taban: 50, birim: 'yuzde', etkiler: () => true },
    otomatik: { taban: 50, birim: 'yuzde', etkiler: () => true },
    // Evrensel: silahla sınırlı değil, aşağıda ayrıca işlenir.
    yukseltici: { taban: 1, birim: 'renk', etkiler: () => true },
    kalite: { taban: 10, birim: 'yuzde', etkiler: () => true },
    kopru: { taban: 0, birim: 'adet', etkiler: () => false },
    kanliGuc: { taban: 120, birim: 'yuzde', etkiler: () => true },
    asiriIvme: { taban: 80, birim: 'yuzde', etkiler: () => true },
    cokusKirigi: { taban: 40, birim: 'yuzde', etkiler: () => true },
};

/** Desteğin bu renkteki değeri. `kalite`: üstüne gelen Ayarlayıcı bonusu (0.1 = %10). */
export function destekDegeri(t: DestekTur, n: number, kalite = 0): number {
    const d = DESTEK[t];
    const nn = Math.max(0, Math.min(4, n));
    if (TURLER[t].tetik) return Math.round(TETIK_ORAN[nn] * (1 + kalite));
    const c = NADIRLIK[nn].carpan * (1 + kalite);
    if (d.birim === 'renk') return nn >= 3 ? 2 : 1;
    if (d.birim === 'adet') return Math.max(1, Math.floor(d.taban * c));
    return Math.round(d.taban * c * 10) / 10;
}

/** Ekranda tek satır: "+2", "+%40", "90 br alan". */
export function destekMetni(t: DestekTur, n: number, kalite = 0): string {
    const v = destekDegeri(t, n, kalite);
    switch (t) {
        case 'coklu': return `+${v}`;
        case 'zincir': return `${v} sekme`;
        case 'delici': return `${v} düşman`;
        case 'patlama': return `${v} br alan`;
        case 'yukseltici': return `+${v} renk`;
        case 'kopru': return 'bağlantı';
        case 'nisangah': return `+%${v} kritik`;
        case 'kanliGuc': return `+%${v} hasar · -%4 kalkan`;
        case 'asiriIvme': return `+%${v} hız · -%30 menzil`;
        case 'cokusKirigi': return `+%${v} kritik · +12 ısı`;
        case 'hasarTetik': case 'kritikTetik': case 'otomatik': return `%${v} hasarla`;
        default: return `+%${v}`;
    }
}

// ---------------------------------------------------------------- parça ve ızgara

export interface Parca {
    id: string;
    tur: TurId;
    n: Nadirlik;
    /** Değer zarı 85..115 (silah hasarı, gövde değeri); yoksa 100. */
    zar?: number;
    /** Silahta gömülü destek taşları (0..2; Mühürle 3). */
    taslar?: DestekTur[];
    /** Ocak Bile ile 0..20; değer +%kalite. */
    kalite?: number;
    /** Faz C: eşsiz parça kimliği. */
    essiz?: string;
    /** Faz D: mühürlü (birleştirilemez, bilenemez, dövülemez). */
    muhurlu?: 1;
    /** Faz D: türün şekli yerine bu şekil. */
    ozelSekil?: Hucre[];
}

/** Parçanın döndürülmemiş şekli: özel şekli varsa o, yoksa türünkü. */
export interface EssizTanim {
    id: string;
    ad: string;
    tur: TurId;
    /** Tek kısa satır: bu eşsiz hangi ızgara/savaş kuralını büker. */
    kural: string;
    /** Hangi Adlı Boss'tan düşer. */
    boss: string;
}

/** 8 Uzamsal Kural Büken Eşsiz Parça (Faz C): Adlı Boss'lardan düşer. */
export const ESSIZLER: Record<string, EssizTanim> = {
    prizma_lazer:  { id: 'prizma_lazer',  ad: 'Ninurta Lazeri',      tur: 'lazer',    boss: 'Ninurta', kural: 'Çapraz dokunan destekler de bağlanır' },
    ikiz_roket:    { id: 'ikiz_roket',    ad: 'İkiz Mızrak',       tur: 'roket',    boss: 'Erra',      kural: 'Motor yuvasında +%25 hasar ve +1 roket' },
    kale_kalkani:  { id: 'kale_kalkani',  ad: 'Ninurta Aynası',        tur: 'kalkan',   boss: 'Ninurta', kural: 'Kalkan yuvasında Motor da sayılır (+60 hız)' },
    yildirim_taci: { id: 'yildirim_taci', ad: 'Teşup Çekirdeği',  tur: 'yildirim', boss: 'Teşup',   kural: 'Her sekmede +%20 artan hasar (+2 sekme)' },
    kan_mayini:    { id: 'kan_mayini',    ad: 'Erra Mayını', tur: 'mayin',    boss: 'Erra',      kural: 'Patlayınca canın %6\'sını yeniler' },
    hayalet_motor: { id: 'hayalet_motor', ad: 'Enkidu Motoru',      tur: 'motor',    boss: 'Enkidu',    kural: 'Dokunduğu Kalkanlar +%25 güçlenir' },
    altin_kopru:   { id: 'altin_kopru',   ad: 'Teşup Köprüsü',      tur: 'kopru',    boss: 'Teşup',   kural: 'Çapraz komşuları da birbirine bağlar' },
    cokus_dronu:   { id: 'cokus_dronu',   ad: 'Enkidu Filosu',      tur: 'dron',     boss: 'Enkidu',    kural: 'Dron vuruşları düşmanı %30 yavaşlatır' },
};

export const essizVarMi = (id: unknown): id is string =>
    typeof id === 'string' && Object.prototype.hasOwnProperty.call(ESSIZLER, id);

/** Şekil normalizasyonu (sol-üst (0,0)). */
function sekilNormalize(hs: readonly Hucre[]): Hucre[] {
    const mx = Math.min(...hs.map(c => c[0]));
    const my = Math.min(...hs.map(c => c[1]));
    return hs.map(([x, y]) => [x - mx, y - my] as const);
}

/** 1..6 benzersiz ve 4-bağlı (kopuksuz) hücre mi? */
export function sekilGecerliMi(hs: readonly Hucre[]): boolean {
    if (!Array.isArray(hs) || hs.length < 1 || hs.length > 6) return false;
    const set = new Set<string>();
    for (const h of hs) {
        if (!Array.isArray(h) || h.length !== 2 || !Number.isInteger(h[0]) || !Number.isInteger(h[1])) return false;
        const k = `${h[0]},${h[1]}`;
        if (set.has(k)) return false;
        set.add(k);
    }
    const vis = new Set<string>([`${hs[0][0]},${hs[0][1]}`]);
    const q: Hucre[] = [hs[0]];
    const dirs: readonly Hucre[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (q.length) {
        const [x, y] = q.shift()!;
        for (const [dx, dy] of dirs) {
            const k = `${x + dx},${y + dy}`;
            if (set.has(k) && !vis.has(k)) { vis.add(k); q.push([x + dx, y + dy]); }
        }
    }
    return vis.size === hs.length;
}

/** Bir kare taşınmış şekil (sırası okuma yönünde); taşıma geçersizse ya da şekli bölerse null. */
export function sekilTasinmis(sekil: readonly Hucre[], al: Hucre, koy: Hucre): Hucre[] | null {
    const ayni = (a: Hucre, b: Hucre) => a[0] === b[0] && a[1] === b[1];
    if (!sekil.some(h => ayni(h, al)) || sekil.some(h => ayni(h, koy))) return null;
    const yeni = sekilNormalize([...sekil.filter(h => !ayni(h, al)), koy]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    return sekilGecerliMi(yeni) && yeni.every(h => h[0] <= 5 && h[1] <= 5) ? yeni : null;
}

/** Mühür büyük ikramiyesi: bağlantıyı koparmadan 1 dış kareyi eksiltir (en az 1 kare kalır). */
export function sekilKucult(sekil: readonly Hucre[], zar: () => number): Hucre[] | null {
    if (sekil.length <= 1) return null;
    const adaylar: Hucre[][] = [];
    for (let i = 0; i < sekil.length; i++) {
        const kalan = sekil.filter((_, idx) => idx !== i);
        if (sekilGecerliMi(kalan)) adaylar.push(sekilNormalize(kalan));
    }
    if (adaylar.length === 0) return null;
    return adaylar[Math.floor(zar() * adaylar.length) % adaylar.length];
}

/** Mühür riski: şekle 1 komşu kare ekler (en fazla 6 kare). */
export function sekilBuyut(sekil: readonly Hucre[], zar: () => number): Hucre[] | null {
    if (sekil.length >= 6 || sekil.length < 1) return null;
    const var_ = new Set(sekil.map(([x, y]) => `${x},${y}`));
    const komsu = new Map<string, Hucre>();
    const dirs: readonly Hucre[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [x, y] of sekil) {
        for (const [dx, dy] of dirs) {
            const nx = x + dx, ny = y + dy;
            const k = `${nx},${ny}`;
            if (!var_.has(k) && !komsu.has(k)) komsu.set(k, [nx, ny]);
        }
    }
    const liste = [...komsu.values()];
    if (liste.length === 0) return null;
    const ek = liste[Math.floor(zar() * liste.length) % liste.length];
    return sekilNormalize([...sekil, ek]);
}

export const parcaSekli = (p: Pick<Parca, 'tur' | 'ozelSekil'>): readonly Hucre[] =>
    (p.ozelSekil && p.ozelSekil.length > 0 ? p.ozelSekil : TURLER[p.tur].sekil);

// ---------------------------------------------------------------- Han Ocağı (Sök / Bile / Döv)

/** Sökme Öz kazancı, renge göre (Gri..Turuncu). */
export const SOK_OZ: readonly number[] = [4, 9, 18, 35, 70];
/** Depo taşınca taşan her 1 Öz bu kadar Kredi. */
export const SOK_TASMA_KREDI = 15;
export const BILE_KREDI = 40, BILE_ADIM = 2, KALITE_MAX = 20;
export const ZAR_MIN = 85, ZAR_MAX = 115;

export interface Yerlesim {
    /** Parça id. */
    p: string;
    x: number;
    y: number;
    /** 0-3, 90° adımlarla saat yönü. */
    r: number;
}

export interface GemiTanim {
    id: number;
    ad: string;
    /** Gövdenin geldiği hanedan; çekirdek tek başınayken null. */
    hanedan: HanedanId | null;
    /** V yeteneği. */
    aktifAd: string;
    aktifAciklama: string;
    aktifCd: number;
    /** Hıza çıkma çevikliği (1/sn) ve burun dönüşü (rad/sn): ağır gemi geç kalkar, geç döner. */
    ivme: number;
    donus: number;
    /**
     * '.' gemi dışı · 'X' düz kare · 'K' Kalkan yuvası · 'M' Motor yuvası · 'H' Hangar (Dron +%30, Kalkan/Motor eksi yuva adımı).
     * Küçük harf: kilitli; bölümü yaptırılınca açılır (bolum.ts).
     */
    maske: readonly string[];
}

// Tek gemi, beş parça: 1 Çekirdek (3-6. sütun, hep açık) · 4 Bıçak (0-1) · 5 Top (8-9) · 2 Gövde (alt orta) · 3 kanatlar (aynalı).
// Üst yarı herkeste aynıdır; hanedan yalnız Gövde'nin yuvalarını değiştirir. Parçalar hiçbir seçimde yerinden oynamaz.
const UST = ['....XX....', 'kk..XX..xx', 'kk.XXXX.xx', 'kk.XXXX.xx', '...XXXX...', '...XXXX...'];
const govdeli = (a: string, b: string, c: string): string[] => [...UST, '..........', a, b, c];

/** Birbirine kenetlenen kareler: aralarında boşluk olsa da dokunuyor sayılırlar. */
export const KENET: readonly (readonly [Hucre, Hucre])[] = [
    [[1, 3], [3, 3]], [[6, 3], [8, 3]],         // Bıçak, Top ↔ Çekirdek
    [[4, 5], [4, 7]], [[5, 5], [5, 7]],         // Gövde ↔ Çekirdek
    [[1, 7], [3, 7]], [[6, 7], [8, 7]],         // kanatlar ↔ Gövde
];
const KENET_UCU = new Map<string, string>(KENET.flatMap(([[a, b], [c, d]]) => [[`${a},${b}`, `${c},${d}`], [`${c},${d}`, `${a},${b}`]] as [string, string][]));

export type Ada = 'cekirdek' | 'govde' | 'solKanat' | 'sagKanat' | 'bicak' | 'top';
/** Karenin geminin hangi parçasında olduğu. */
export const adaOf = (x: number, y: number): Ada => (y < 6 ? (x < 2 ? 'bicak' : x > 7 ? 'top' : 'cekirdek') : x < 2 ? 'solKanat' : x > 7 ? 'sagKanat' : 'govde');
/** Yapi.adalar bitleri: çekirdek hep görünür, gövde hanedandan bilinir. */
export const ADA_BIT = { solKanat: 1, sagKanat: 2, bicak: 4, top: 8 } as const;
export const ADALAR: Record<Ada, { ad: string; is: string }> = {
    cekirdek: { ad: 'Çekirdek', is: 'Senin gemin' },
    govde: { ad: 'Gövde', is: 'Üç motorlu arka. Geminin kuralını ve V yeteneğini belirler' },
    solKanat: { ad: 'Kanat', is: 'Roket ya da Mayın ile bir destek sığar. İki kanat birbirinin aynasıdır' },
    sagKanat: { ad: 'Kanat', is: 'Roket ya da Mayın ile bir destek sığar. İki kanat birbirinin aynasıdır' },
    bicak: { ad: 'Bıçak', is: 'Kalkan yuvası: üç Kalkan sığar, burada daha güçlü çalışırlar' },
    top: { ad: 'Top', is: 'Buraya takılan tek silah %40 sert vurur' },
};
/** Top'taki tek silahın hasar çarpanı. */
export const TOP_KAT = 1.4;

/** Kimlikler eski gemilerinkiyle aynıdır: V yetenekleri bu sayılara bakar. */
export const GEMILER: GemiTanim[] = [
    {
        id: 1, ad: 'Çekirdek', hanedan: null, ivme: 6, donus: 8, maske: UST,
        aktifAd: 'Hız Atağı', aktifAciklama: 'Vuruştan hemen önce bas: hasarı yutar, kalkan verir. Üç saniye hızlı uçar', aktifCd: 18,
    },
    {
        id: 4, ad: 'Karkas gövdesi', hanedan: 'demirkor', ivme: 4.5, donus: 5.5, maske: govdeli('.x.kkkk.x.', 'xx.mmmm.xx', '.x..mm..x.'),
        aktifAd: 'Çapa', aktifAciklama: 'Açıkken yerinde durur, çevresine hasar emen bir kubbe açar', aktifCd: 2,
    },
    {
        id: 2, ad: 'Zemheri gövdesi', hanedan: 'ayaz', ivme: 7, donus: 9.5, maske: govdeli('.x.xxxx.x.', 'xx.mmmm.xx', '.x..mm..x.'),
        aktifAd: 'Ani Atılma', aktifAciklama: 'İleri atılır, tam o an gelen vuruşu yutar, peşindekiler onu kaybeder', aktifCd: 14,
    },
    {
        id: 5, ad: 'Sürgün gövdesi', hanedan: 'surgun', ivme: 5.5, donus: 7, maske: govdeli('.x.xhhx.x.', 'xx.mhhm.xx', '.x..mm..x.'),
        aktifAd: 'Filo Emri', aktifAciklama: 'Dronlara saldır, onar ya da topla de', aktifCd: 1,
    },
];

export const gemiTanim = (id: number) => GEMILER.find(g => g.id === id) ?? GEMILER[0];

const kareHarfi = (id: number, x: number, y: number) => gemiTanim(id).maske[y]?.[x] ?? '.';
const kilitliHarf = (c: string) => c !== '.' && c !== c.toUpperCase();

/** Açık kareler ("x,y"): kilitsizler ve seviyeyle açılanlar. */
export function gemiHucreleri(id: number, acilan: readonly string[] = []): Set<string> {
    const s = new Set<string>();
    gemiTanim(id).maske.forEach((satir, y) => [...satir].forEach((c, x) => {
        if (c === '.') return;
        const k = `${x},${y}`;
        if (!kilitliHarf(c) || acilan.includes(k)) s.add(k);
    }));
    return s;
}

/** Henüz açılmamış kilitli kareler. */
export function kilitliKareler(id: number, acilan: readonly string[] = []): string[] {
    const l: string[] = [];
    gemiTanim(id).maske.forEach((satir, y) => [...satir].forEach((c, x) => {
        if (kilitliHarf(c) && !acilan.includes(`${x},${y}`)) l.push(`${x},${y}`);
    }));
    return l;
}

export type Yuva = 'K' | 'M' | 'H';

/** Karenin yuvası (kilitli olsa da); düz kare ya da gemi dışı: null. */
export function kareYuvasi(id: number, x: number, y: number): Yuva | null {
    const c = kareHarfi(id, x, y).toUpperCase();
    return c === 'K' || c === 'M' || c === 'H' ? c : null;
}

/** Parçanın kendi yuvası: Kalkan (K), Motor (M), Dron (H). */
export const kendiYuvasi = (tur: TurId): Yuva | null => (tur === 'kalkan' ? 'K' : tur === 'motor' ? 'M' : tur === 'dron' ? 'H' : null);

/** Geminin yuva adımı; hanedanı yoksa %20. */
export const yuvaAdim = (gemi: number): number => HANEDANLAR[gemiTanim(gemi).hanedan ?? 'demirkor'].yuvaAdim;

/** Yuva çarpanı, kare başına: K/M kendi yuvasında +adım, başka yuvada −adım; H Hangar Dron +%30, Kalkan/Motor −adım, diğerleri nötr. */
export function yuvaCarpani(gemi: number, tur: TurId, hs: readonly Hucre[]): number {
    if (TURLER[tur].sinif === 'destek') return 1;
    const kendi = kendiYuvasi(tur), adim = yuvaAdim(gemi);
    let c = 1;
    for (const [x, y] of hs) {
        const z = kareYuvasi(gemi, x, y);
        if (!z) continue;
        if (z === 'H') {
            if (tur === 'dron') c += 0.3;
            else if (tur === 'kalkan' || tur === 'motor') c -= adim;
        } else {
            c += z === kendi ? adim : -adim;
        }
    }
    return Math.max(0, Math.round(c * 100) / 100);
}

/** Şekli r kez 90° döndür, sonra sol-üste yasla. */
export function dondur(sekil: readonly Hucre[], r: number): Hucre[] {
    let h: [number, number][] = sekil.map(([x, y]) => [x, y]);
    for (let i = 0; i < ((r % 4) + 4) % 4; i++) h = h.map(([x, y]) => [-y, x]);
    const mx = Math.min(...h.map(c => c[0])), my = Math.min(...h.map(c => c[1]));
    return h.map(([x, y]) => [x - mx, y - my]);
}

export const yerlesimHucreleri = (turOrParca: TurId | Pick<Parca, 'tur' | 'ozelSekil'>, y: Pick<Yerlesim, 'x' | 'y' | 'r'>): Hucre[] =>
    dondur(typeof turOrParca === 'string' ? TURLER[turOrParca].sekil : parcaSekli(turOrParca), y.r).map(([x, yy]) => [x + y.x, yy + y.y]);

/**
 * Yerleşimin üstüne geldiği diğer parçalar (kendi eski yeri hariç).
 * null: gemi dışına ya da kilitli kareye taşıyor, ya da parça ızgaraya takılmaz.
 */
export function cakisanlar(
    gemi: number, parcalar: readonly Parca[], izgara: readonly Yerlesim[], yeni: Yerlesim, acilan: readonly string[] = [],
): string[] | null {
    const p = parcalar.find(x => x.id === yeni.p);
    if (!p) return null;
    const maske = gemiHucreleri(gemi, acilan);
    const sahibi = new Map<string, string>();
    for (const y of izgara) {
        if (y.p === yeni.p) continue;
        const q = parcalar.find(x => x.id === y.p);
        if (!q) continue;
        for (const [x, yy] of yerlesimHucreleri(q, y)) sahibi.set(`${x},${yy}`, y.p);
    }
    const ust = new Set<string>();
    for (const [x, y] of yerlesimHucreleri(p, yeni)) {
        const k = `${x},${y}`;
        if (!maske.has(k)) return null;
        const o = sahibi.get(k);
        if (o) ust.add(o);
    }
    return [...ust];
}

/** Bu parça buraya boşken sığar mı (kendi eski yeri hariç). */
export const sigarMi = (
    gemi: number, parcalar: readonly Parca[], izgara: readonly Yerlesim[], yeni: Yerlesim, acilan: readonly string[] = [],
): boolean => cakisanlar(gemi, parcalar, izgara, yeni, acilan)?.length === 0;

// ---------------------------------------------------------------- yapı (geminin değerleri)

export interface SilahYapi {
    pid: string;
    tur: SilahTur;
    /** Yükseltici sonrası renk. */
    n: Nadirlik;
    hasar: number;
    sarj: number;
    menzil: number;
    /** Patlama/alan yarıçapı; 0 = yok. */
    alan: number;
    coklu: number;
    /** Ek atışların hasar payı; ilk atış hep tam vurur. */
    cokluPay: number;
    /** Top'taki tek silah: sert vurur, gemide büyük durur. */
    dev?: true;
    /** Izgaradaki ortası [sütun, satır]: silah gemide orada görünür. */
    yer: [number, number];
    zincir: number;
    delici: number;
    /** 0.03 = hasarın %3'ü can. */
    canEmici: number;
    /** 0.3 = %30 yavaşlatır. */
    yavaslatan: number;
    /** Kritik şansı (0.05 = %5). */
    kritik: number;
    /** Tetikleyiciler: tetikle çıkan atışın hasar oranı; 0 = bağlı değil. */
    tHasar: number;
    tKritik: number;
    tOto: number;
    /** Lanetli destek bedelleri: atış başına kalkan oranı (0.04) ve silah ısısı (+12). */
    kanliBedel: number;
    isiEk: number;
    /** Bağlı (etkileyen) destek id'leri. */
    destekler: string[];
    /** Etki eden gömülü destek taşları (ızgarasız). */
    gomuluTaslar?: DestekTur[];
    /** Fırtına Çekirdeği Eşsiz: her sekmede hasar artışı (0.20 = +%20). */
    sekmeArtis?: number;
    /** Kızıl Kanca Mayını Eşsiz: patlayınca max canın bu oranını yeniler (0.06 = %6). */
    mayinCan?: number;
}

export interface Yapi {
    /** Açılmış karesi olan parçalar (ADA_BIT): gemide yalnız bunlar çizilir. */
    adalar: number;
    gemiId: number;
    maxCan: number;
    maxKalkan: number;
    hiz: number;
    ivme: number;
    donus: number;
    /** Can yenileme (can/sn), Zırhlardan. */
    yenileme: number;
    /** Gemi 5 Kervansaray kalıcı otonom dron sayısı (0 diğer gemilerde). */
    kaliciDron: number;
    silahlar: SilahYapi[];
    /** Işıklar: [destek id, etkilenen parça id]. */
    baglar: [string, string][];
    /** Yükseltici sonrası renkler. */
    renk: Record<string, Nadirlik>;
    /** Yuva çarpanı 1 olmayan parçalar: 1.4 ▲ (iki kendi karesi), 0.8 ▼ (bir başka yuva karesi)… */
    yuva: Record<string, number>;
    /** Gövde parçasının son çarpanı (renk × Ayarlayıcı × yuva): kartta değeri bununla. */
    govde: Record<string, number>;
    /** Eylem çubuğu: [0] Boşluk'un seçili lazeri, [1-4] Q, W, E, R'deki (lazer olmayan) silahlar. */
    cubuk: (string | null)[];
}

export const CUBUK_BOYU = 5;

const KOMSU: Hucre[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const KOMSU8: Hucre[] = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

/** Karelerin ortası, onda bire yuvarlanmış. */
const ortasi = (h: readonly Hucre[]): [number, number] => [0, 1].map(i => Math.round(h.reduce((t, q) => t + q[i], 0) / h.length * 10) / 10) as [number, number];

/**
 * Izgaradan geminin değerlerini çıkarır. Sıra önemli:
 *   1) Yükseltici renkleri, 2) Ayarlayıcı bonusları, 3) yuvalar, 4) silah
 *   destekleri ve tetikleyiciler, 5) gövde toplamları. Evrensel destekler
 *   birbirine etki etmez.
 */
export function yapiHesapla(
    gemi: number, parcalar: readonly Parca[], izgara: readonly Yerlesim[],
    acilan: readonly string[] = [], cubuk: readonly (string | null)[] = [],
): Yapi {
    const maske = gemiHucreleri(gemi, acilan);
    const byId = new Map(parcalar.map(p => [p.id, p]));
    const yer = new Map<string, string>();          // "x,y" → parça id
    const hucreler = new Map<string, Hucre[]>();     // parça id → hücreler
    for (const y of izgara) {
        const p = byId.get(y.p);
        if (!p) continue;
        const hs = yerlesimHucreleri(p, y);
        if (!hs.every(([x, yy]) => maske.has(`${x},${yy}`) && !yer.has(`${x},${yy}`))) continue; // bozuk kayıt: atla
        for (const [x, yy] of hs) yer.set(`${x},${yy}`, p.id);
        hucreler.set(p.id, hs);
    }
    const takili = [...hucreler.keys()].map(id => byId.get(id)!);

    const dogrudan = (id: string): Set<string> => {
        const s = new Set<string>();
        const kendi = byId.get(id);
        const capraz = kendi?.essiz === 'prizma_lazer' || kendi?.essiz === 'altin_kopru';
        const dirs = capraz ? KOMSU8 : KOMSU;
        for (const [x, y] of hucreler.get(id) ?? []) {
            for (const [dx, dy] of dirs) {
                const o = yer.get(`${x + dx},${y + dy}`);
                if (o && o !== id) s.add(o);
            }
            const k = yer.get(KENET_UCU.get(`${x},${y}`) ?? '');
            if (k && k !== id) s.add(k);
            if (!capraz) {
                for (let dx = -1; dx <= 1; dx += 2) {
                    for (let dy = -1; dy <= 1; dy += 2) {
                        const o = yer.get(`${x + dx},${y + dy}`);
                        if (!o || o === id) continue;
                        const op = byId.get(o);
                        if (op?.essiz === 'prizma_lazer' || op?.essiz === 'altin_kopru') s.add(o);
                    }
                }
            }
        }
        return s;
    };
    // Bağlayıcı: iki yanındaki parçalar birbirine dokunuyor sayılır.
    const komsuCache = new Map<string, Set<string>>();
    const komsular = (id: string): Set<string> => {
        let s = komsuCache.get(id);
        if (s) return s;
        s = dogrudan(id);
        for (const k of [...s]) {
            if (byId.get(k)?.tur !== 'kopru') continue;
            for (const o of dogrudan(k)) if (o !== id) s.add(o);
        }
        komsuCache.set(id, s);
        return s;
    };
    const evrenselMi = (p: Parca) => !!TURLER[p.tur].evrensel;
    const baglar: [string, string][] = [];

    // 1) Yükseltici
    const renk: Record<string, Nadirlik> = {};
    for (const p of takili) renk[p.id] = p.n;
    // Aynı destek bir parçaya bir kez sayılır: en güçlüsü. Sayılmayanın ışığı yanmaz.
    const sayildi = new Set<string>(), gucluOnce = (tur: DestekTur) => takili.filter(p => p.tur === tur).sort((a, b) => b.n - a.n);
    const ilkMi = (tur: DestekTur, k: string) => !sayildi.has(`${tur}|${k}`) && !!sayildi.add(`${tur}|${k}`);
    for (const u of gucluOnce('yukseltici')) {
        const art = destekDegeri('yukseltici', u.n);
        for (const k of komsular(u.id)) {
            const q = byId.get(k)!;
            if (evrenselMi(q) || renk[k] >= 4 || !ilkMi('yukseltici', k)) continue;
            renk[k] = Math.min(4, renk[k] + art) as Nadirlik;
            baglar.push([u.id, k]);
        }
    }

    // 2) Ayarlayıcı
    const kalite: Record<string, number> = {};
    for (const p of takili) kalite[p.id] = (p.kalite ?? 0) / 100;   // Ocak Bile; Ayarlayıcı üstüne ekler
    for (const p of gucluOnce('kalite')) {
        const v = destekDegeri('kalite', p.n) / 100;
        for (const k of komsular(p.id)) {
            const q = byId.get(k)!;
            if (evrenselMi(q) || q.tur === 'kopru' || !ilkMi('kalite', k)) continue;
            kalite[k] = (kalite[k] ?? 0) + v;
            baglar.push([p.id, k]);
        }
    }

    // 2b) Gölge İticisi (hayalet_motor Eşsiz): dokunduğu Kalkan parçaları +%25 güçlenir.
    for (const p of takili) {
        if (p.essiz !== 'hayalet_motor') continue;
        for (const k of komsular(p.id)) {
            const q = byId.get(k);
            if (q?.tur !== 'kalkan') continue;
            kalite[k] = (kalite[k] ?? 0) + 0.25;
            baglar.push([p.id, k]);
        }
    }

    // 2c) Hanedanın ızgara kuralı
    const hanedan = gemiTanim(gemi).hanedan;
    if (hanedan === 'demirkor') {
        // Karkas: değen Zırh ve Kalkanlar tek blok; bloktaki her öbür parça +%8, en çok +%40
        const blokMu = (id: string) => ['zirh', 'kalkan'].includes(byId.get(id)!.tur), bakilan = new Set<string>();
        for (const p of takili) {
            if (!blokMu(p.id) || bakilan.has(p.id)) continue;
            const blok = [p.id];
            bakilan.add(p.id);
            for (const id of blok) for (const o of dogrudan(id)) if (blokMu(o) && !bakilan.has(o)) { bakilan.add(o); blok.push(o); }
            for (const id of blok) kalite[id] += Math.min(0.4, 0.08 * (blok.length - 1));
        }
    } else if (hanedan === 'ayaz') {
        // Zemheri: kanattaki destek, öbür kanadın ayna karesinde eşi varsa %50 güçlenir
        for (const p of takili) {
            if (TURLER[p.tur].sinif !== 'destek') continue;
            const [x, y] = hucreler.get(p.id)![0], es = adaOf(x, y).endsWith('Kanat') ? byId.get(yer.get(`${9 - x},${y}`) ?? '') : undefined;
            if (es?.tur === p.tur) kalite[p.id] += 0.5;
        }
    }

    // 3) Yuvalar
    const yuva: Record<string, number> = {};
    for (const p of takili) {
        const hs = hucreler.get(p.id)!;
        if (p.essiz === 'ikiz_roket') {
            let c = 1;
            for (const [x, y] of hs) {
                const z = kareYuvasi(gemi, x, y);
                if (z && z !== 'M') c -= yuvaAdim(gemi);
            }
            c = Math.max(0, Math.round(c * 100) / 100);
            if (c !== 1) yuva[p.id] = c;
            continue;
        }
        const c = yuvaCarpani(gemi, p.tur, hs);
        if (c !== 1) yuva[p.id] = c;
    }
    const carpan = (id: string) => NADIRLIK[renk[id]].carpan * (1 + (kalite[id] ?? 0)) * (yuva[id] ?? 1);
    const zarCarpan = (p: Parca) => (p.zar ?? 100) / 100;

    // 4) Silahlar
    const silahlar: SilahYapi[] = [];
    const topta = takili.filter(p => TURLER[p.tur].sinif === 'silah' && adaOf(...hucreler.get(p.id)![0]) === 'top');
    const bedel = hanedan === 'surgun' ? 0.5 : 1;   // Sürgün bedelli desteği yarı bedelle çalıştırır
    for (const w of takili) {
        if (TURLER[w.tur].sinif !== 'silah') continue;
        const tur = w.tur as SilahTur;
        const t = SILAH[tur];
        // Izgaradaki destekler + gömülü taşlar (sanal destek: bir renk aşağı, kalitesiz, id'siz).
        type Kaynak = { tur: DestekTur; n: Nadirlik; ham: number; kal: number; id?: string };
        const ds: Kaynak[] = [...komsular(w.id)].map(k => byId.get(k)!)
            .filter(d => TURLER[d.tur].sinif === 'destek' && !TURLER[d.tur].evrensel)
            .map(d => ({ tur: d.tur as DestekTur, n: renk[d.id], ham: d.n, kal: kalite[d.id] ?? 0, id: d.id }));
        const tasRenk = Math.max(0, w.n - 1) as Nadirlik;
        for (const tt of w.taslar ?? []) {
            if (turVarMi(tt) && TURLER[tt].sinif === 'destek' && !TURLER[tt].evrensel) ds.push({ tur: tt as DestekTur, n: tasRenk, ham: tasRenk, kal: 0 });
        }
        const deger = (d: Kaynak) => destekDegeri(d.tur, d.n, d.kal);
        ds.sort((a, b) => deger(b) - deger(a));
        const tek = ds.filter((d, i) => ds.findIndex(o => o.tur === d.tur) === i);
        const patlama = Math.max(0, ...tek.filter(d => d.tur === 'patlama').map(deger));
        const s: SilahYapi = {
            pid: w.id, tur, n: renk[w.id], yer: ortasi(yerlesimHucreleri(w, izgara.find(z => z.p === w.id)!)),
            hasar: 0, sarj: t.sarj, menzil: t.menzil, alan: 0,
            coklu: 0, cokluPay: COKLU_PAY[0], zincir: 0, delici: 0, canEmici: 0, yavaslatan: 0,
            kritik: KRITIK_SANS, tHasar: 0, tKritik: 0, tOto: 0,
            kanliBedel: 0, isiEk: 0,
            destekler: [], gomuluTaslar: [],
        };
        let guclu = 0, hizli = 0, genis = 0, menzilCarpan = 1;
        for (const d of tek) {
            const dt = d.tur;
            if (!DESTEK[dt].etkiler(tur, patlama > 0)) continue;
            const v = deger(d);
            switch (dt) {
                case 'coklu': s.coklu += v; s.cokluPay = COKLU_PAY[d.n]; break;
                case 'zincir': s.zincir += v; break;
                case 'delici': s.delici += v; break;
                case 'guclu': guclu += v; break;
                case 'hizli': hizli += v; break;
                case 'genis': genis += v; break;
                case 'canemici': s.canEmici += v / 100; break;
                case 'yavaslatan': s.yavaslatan = Math.max(s.yavaslatan, v / 100); break;
                case 'nisangah': s.kritik += v / 100; break;
                case 'hasarTetik': s.tHasar = Math.max(s.tHasar, v / 100); break;
                case 'kritikTetik': s.tKritik = Math.max(s.tKritik, v / 100); break;
                case 'otomatik': s.tOto = Math.max(s.tOto, v / 100); break;
                case 'kanliGuc': guclu += Math.round(120 * (1 + d.ham * 0.15)); s.kanliBedel += 0.04 * bedel; break;
                case 'asiriIvme': hizli += Math.round(80 * (1 + d.ham * 0.12)); menzilCarpan *= 1 - 0.3 * bedel; break;
                case 'cokusKirigi': s.kritik += Math.min(0.6, 0.4 * (1 + d.ham * 0.1)); s.isiEk += 12 * bedel; break;
                case 'patlama': break;   // aşağıda alanla birlikte
            }
            if (d.id) {
                s.destekler.push(d.id);
                baglar.push([d.id, w.id]);
            } else s.gomuluTaslar!.push(dt);
        }
        // Eşsiz silah kuralları (Faz C)
        if (w.essiz === 'ikiz_roket') {
            const motorda = (hucreler.get(w.id) ?? []).some(([x, y]) => kareYuvasi(gemi, x, y) === 'M');
            if (motorda) { guclu += 25; s.coklu += 1; }
        } else if (w.essiz === 'yildirim_taci') {
            s.zincir += 2;
            s.sekmeArtis = 0.20;
        } else if (w.essiz === 'kan_mayini') {
            s.mayinCan = 0.06;
        } else if (w.essiz === 'cokus_dronu') {
            s.yavaslatan = Math.max(s.yavaslatan, 0.30);
        }
        if (topta.length === 1 && topta[0] === w) s.dev = true;
        s.hasar = Math.round(t.hasar * carpan(w.id) * zarCarpan(w) * (1 + guclu / 100) * (s.dev ? TOP_KAT : 1));
        s.sarj = t.sarj / (1 + hizli / 100);
        s.menzil = Math.round(t.menzil * menzilCarpan);
        // Alanı olan silahta Patlatıcı alanı büyütür; olmayanda vuruşa patlama ekler.
        s.alan = Math.round((t.alan + patlama) * (1 + genis / 100));
        s.yavaslatan = Math.min(0.8, s.yavaslatan);
        s.kritik = Math.min(0.85, s.kritik);
        silahlar.push(s);
    }

    // 5) Gövde: kalkan yalnızca parçalardan, hız Motor yoksa 0, can yenileme Zırh'tan.
    let can = GEMI_TEMEL.can;
    let kalkan = 0, hiz = 0, yenileme = 0;
    const govde: Record<string, number> = {};
    for (const p of takili) {
        if (TURLER[p.tur].sinif !== 'govde') continue;
        const g = GOVDE[p.tur as GovdeTur];
        const m = govde[p.id] = govdeRengi(p.tur, renk[p.id]) * (1 + (kalite[p.id] ?? 0)) * (yuva[p.id] ?? 1) * zarCarpan(p);
        if (g.birim === 'can') { can += g.deger * m; yenileme += ZIRH_YENILEME * m; }
        else if (g.birim === 'kalkan') {
            kalkan += g.deger * m;
            if (p.essiz === 'kale_kalkani') {
                const kYuvada = (hucreler.get(p.id) ?? []).some(([x, y]) => kareYuvasi(gemi, x, y) === 'K');
                if (kYuvada) hiz += GOVDE.motor.deger * govdeRengi('motor', renk[p.id]) * zarCarpan(p);
            }
        }
        else hiz += g.deger * m;
    }
    if (hiz > 0) hiz += GEMI_TEMEL.hiz;

    // Sürgün'ün hep açık dronları: 2 taban + her dron silahı için (2 + coklu).
    const kaliciDron = gemi === 5
        ? 2 + silahlar.filter(s => s.tur === 'dron').reduce((n, s) => n + 2 + s.coklu, 0)
        : 0;

    // Çubuk: [0] takılı bir lazer, [1-4] takılı lazer olmayan silahlar (kayit.cubukDuzelt da böyle dizer).
    const silahTuru = new Map(silahlar.map(s => [s.pid, s.tur]));
    const c: (string | null)[] = [];
    for (let i = 0; i < CUBUK_BOYU; i++) {
        const id = cubuk[i] ?? null;
        const t = id ? silahTuru.get(id) : undefined;
        c.push(t && (i === 0) === (t === 'lazer') ? id : null);
    }

    const adalar = acilan.reduce((b, k) => b | (ADA_BIT[adaOf(...(k.split(',').map(Number) as [number, number])) as keyof typeof ADA_BIT] ?? 0), 0);
    return {
        gemiId: gemi, adalar,
        maxCan: Math.round(can), maxKalkan: Math.round(kalkan), hiz: Math.min(D.HIZ_TAVAN, Math.round(hiz)), yenileme: Math.round(yenileme),
        ivme: gemiTanim(gemi).ivme, donus: gemiTanim(gemi).donus,
        kaliciDron,
        silahlar, baglar, renk, yuva, govde, cubuk: c,
    };
}

/** Ekranda görünen ad: Eşsizse özel adı, değilse parça adı ("Lazer", "Çoğaltıcı"). */
export const parcaAdi = (p: Pick<Parca, 'tur'> & { essiz?: string }) =>
    (p.essiz && ESSIZLER[p.essiz] ? ESSIZLER[p.essiz].ad : TURLER[p.tur].ad);

/** Gri fiyat; renk çarpanının karesiyle büyür (Turuncu ~16×). */
export function parcaFiyati(p: Pick<Parca, 'tur' | 'n'>): number {
    const t = TURLER[p.tur];
    const taban = t.sinif === 'silah' ? 260
        : t.sinif === 'destek' ? (t.evrensel ? 420 : t.tetik ? 320 : 180) : 120;
    const c = NADIRLIK[p.n].carpan;
    return Math.round(taban * c * c / 10) * 10;
}

export const satisFiyati = (p: Pick<Parca, 'tur' | 'n'>) => Math.round(parcaFiyati(p) * 0.3 / 5) * 5;

/** 3 aynı parça + bu Kredi → bir renk üstü. */
export const BIRLESTIRME_BEDELI: readonly number[] = [120, 350, 1000, 2600];

/** Bütün takılı silahların tek hedefe saniyelik hasarı: tuşlara hazır oldukça basılırsa, kritik ortalamasıyla. */
export const saniyelikHasar = (y: Yapi): number => y.silahlar.reduce((n, s) => {
    const atis = s.tur === 'dron' ? (2 + s.coklu * s.cokluPay) * D.DRON_SURE / D.DRON_ATES : 1 + s.coklu * s.cokluPay;
    return n + s.hasar * atis * (1 + s.kritik * (KRITIK_CARPAN - 1)) / s.sarj;
}, 0);
