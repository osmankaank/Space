// Parçalar, ızgara, yuvalar ve bağlantılar (YENIDEN_TASARIM §3).
//
// Kurallar:
//   1. Lazerler saldırı silahıdır: Boşluk seçili lazerle saldırır, çubukta
//   tıklanan lazer seçilir. Diğer silahlar beceridir: Q, W, E, R. 2. (Cihaz — sonra.)
//   3. Destek tek karelik taştır, kenarıyla dokunduğu parçaları değiştirir; ışık
//   yalnızca gerçekten bir şey yapıyorsa yanar. 4. Gövde parçası sayı ekler;
//   silah destekleri ona etki etmez, evrensel destekler eder. Motor yoksa gemi
//   gidemez, Kalkan yoksa kalkan 0; can yenilemeyi Zırh verir.
//   5. Yuvalar: Kalkan ve Motor kendi yuvasının her karesinde +%20; herhangi bir
//   parça başka bir yuvanın her karesinde −%20. Silahların yuvası yok; destekler etkilenmez.
//
// Her şey veri: yeni destek çoğunlukla bu dosyaya bir satırdır.

export type Nadirlik = 0 | 1 | 2 | 3 | 4;

/** `ad` yalnızca kod ve GOD içindir; ekranda nadirlik adı yazmaz (renk ve çentik yeter). */
export const NADIRLIK = [
    { ad: 'Gri', carpan: 1, css: '#a3acb8' },
    { ad: 'Yeşil', carpan: 1.5, css: '#5fd068' },
    { ad: 'Mavi', carpan: 2, css: '#4aa8ff' },
    { ad: 'Mor', carpan: 3, css: '#b86bff' },
    { ad: 'Turuncu', carpan: 4, css: '#ff9a2e' },
] as const;

export const nadirlikRengi = (n: number) => NADIRLIK[Math.max(0, Math.min(4, n))].css;

export type Sinif = 'silah' | 'destek' | 'govde' | 'plaka';
export type SilahTur = 'lazer' | 'roket' | 'mayin' | 'yildirim' | 'sok' | 'dron';
export type TetikTur = 'hasarTetik' | 'kritikTetik' | 'otomatik';
export type DestekTur =
    | 'coklu' | 'zincir' | 'patlama' | 'hizli' | 'guclu' | 'genis' | 'delici' | 'canemici' | 'yavaslatan' | 'nisangah'
    | TetikTur
    | 'yukseltici' | 'kalite' | 'kopru';
export type GovdeTur = 'kalkan' | 'motor' | 'zirh';
export type TurId = SilahTur | DestekTur | GovdeTur | 'plaka';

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
    /** En erken hangi sistem seviyesinde düşer. */
    seviye: number;
    /** Düşme ağırlığı (sınıf içinde). 0: normal zarla düşmez, ayrı zarı var. */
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
    lazer: { id: 'lazer', ad: 'Lazer', sinif: 'silah', sekil: L4, seviye: 1, agirlik: 10, aciklama: 'Seçili hedefe ışın' },
    roket: { id: 'roket', ad: 'Roket', sinif: 'silah', sekil: I3, seviye: 1, agirlik: 8, aciklama: 'Seçili hedefe roket, vurunca patlar' },
    mayin: { id: 'mayin', ad: 'Mayın', sinif: 'silah', sekil: T4, seviye: 1, agirlik: 8, aciklama: 'Arkana mayın bırakır' },
    yildirim: { id: 'yildirim', ad: 'Yıldırım', sinif: 'silah', sekil: S4, seviye: 2, agirlik: 6, aciklama: 'Hedefe şimşek, düşmandan düşmana sıçrar' },
    sok: { id: 'sok', ad: 'Şok Dalgası', sinif: 'silah', sekil: ARTI, seviye: 3, agirlik: 5, aciklama: 'Etrafına halka, düşmanları iter' },
    dron: { id: 'dron', ad: 'Dron', sinif: 'silah', sekil: O4, seviye: 4, agirlik: 5, aciklama: '10 sn etrafında dönen dronlar ateş eder' },

    coklu: { id: 'coklu', ad: 'Çoğaltıcı', sinif: 'destek', sekil: TEK, seviye: 1, agirlik: 10, aciklama: 'Daha çok ışın, roket, mayın' },
    zincir: { id: 'zincir', ad: 'Sektirici', sinif: 'destek', sekil: TEK, seviye: 1, agirlik: 10, aciklama: 'Vuruş başka düşmanlara seker' },
    patlama: { id: 'patlama', ad: 'Patlatıcı', sinif: 'destek', sekil: TEK, seviye: 1, agirlik: 10, aciklama: 'Vuruş patlar, çevreye hasar verir' },
    hizli: { id: 'hizli', ad: 'Hızlandırıcı', sinif: 'destek', sekil: TEK, seviye: 1, agirlik: 10, aciklama: 'Bekleme kısalır' },
    guclu: { id: 'guclu', ad: 'Güçlendirici', sinif: 'destek', sekil: TEK, seviye: 2, agirlik: 9, aciklama: 'Daha çok hasar' },
    genis: { id: 'genis', ad: 'Genişletici', sinif: 'destek', sekil: TEK, seviye: 2, agirlik: 8, aciklama: 'Patlama ve alanlar büyür' },
    delici: { id: 'delici', ad: 'Delici', sinif: 'destek', sekil: TEK, seviye: 3, agirlik: 7, aciklama: 'Işın düşmanı delip arkasındakine geçer' },
    canemici: { id: 'canemici', ad: 'Can Emici', sinif: 'destek', sekil: TEK, seviye: 3, agirlik: 6, aciklama: 'Hasarın bir kısmı can olur' },
    yavaslatan: { id: 'yavaslatan', ad: 'Yavaşlatıcı', sinif: 'destek', sekil: TEK, seviye: 3, agirlik: 6, aciklama: 'Vurulan düşman yavaşlar' },
    nisangah: { id: 'nisangah', ad: 'Nişangâh', sinif: 'destek', sekil: TEK, seviye: 3, agirlik: 7, aciklama: 'Kritik vuruş şansı artar' },
    hasarTetik: { id: 'hasarTetik', ad: 'Hasar Tetikleyici', sinif: 'destek', tetik: true, sekil: TEK, seviye: 3, agirlik: 5, aciklama: 'Hasar aldıkça bağlı silahı sana vurana ateşler' },
    kritikTetik: { id: 'kritikTetik', ad: 'Kritik Tetikleyici', sinif: 'destek', tetik: true, sekil: TEK, seviye: 3, agirlik: 5, aciklama: 'Kritik vuruşta bağlı silahı o düşmana ateşler' },
    // Çok nadir (§3): normal zarla düşmez; Elit ve boss sandığında ayrı zar.
    otomatik: { id: 'otomatik', ad: 'Otomatik Ateşleyici', sinif: 'destek', tetik: true, sekil: TEK, seviye: 4, agirlik: 0, aciklama: 'Bağlı silah hazır oldukça kendiliğinden ateşler' },
    yukseltici: { id: 'yukseltici', ad: 'Yükseltici', sinif: 'destek', evrensel: true, sekil: TEK, seviye: 3, agirlik: 2, aciklama: 'Dokunduğu her parça bir renk yukarı sayılır' },
    kalite: { id: 'kalite', ad: 'Ayarlayıcı', sinif: 'destek', evrensel: true, sekil: TEK, seviye: 3, agirlik: 3, aciklama: 'Dokunduğu her parçanın değeri artar' },
    kopru: { id: 'kopru', ad: 'Bağlayıcı', sinif: 'destek', evrensel: true, sekil: TEK, seviye: 3, agirlik: 2, aciklama: 'İki yanındaki parçalar birbirine dokunuyor sayılır' },

    kalkan: { id: 'kalkan', ad: 'Kalkan', sinif: 'govde', sekil: I2, seviye: 1, agirlik: 10, aciklama: 'Kalkan verir · Kalkan yoksa kalkan 0' },
    motor: { id: 'motor', ad: 'Motor', sinif: 'govde', sekil: I2, seviye: 1, agirlik: 10, aciklama: 'Gemiyi yürütür · Motor yoksa gemi gidemez' },
    zirh: { id: 'zirh', ad: 'Zırh', sinif: 'govde', sekil: TEK, seviye: 1, agirlik: 10, aciklama: 'Can ve can yenileme ekler' },
    // Izgaraya takılmaz; Gemi penceresinde kilitli kareye bırakılır (§3). Ayrı zarla düşer.
    plaka: { id: 'plaka', ad: 'Gövde Plakası', sinif: 'plaka', sekil: TEK, seviye: 1, agirlik: 0, aciklama: 'Kilitli bir kareye bırak: kare kalıcı açılır' },
};

export const turTanim = (t: TurId) => TURLER[t];
export const turVarMi = (t: unknown): t is TurId => typeof t === 'string' && Object.prototype.hasOwnProperty.call(TURLER, t);

// ---------------------------------------------------------------- değerler (§16)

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
 * Gövde parçalarının Gri değeri. Geminin kendi hızı ve kalkanı yok: iki Gri
 * Motor yuvasında ~170 hız, iki Gri Kalkan yuvasında 1.400 kalkan (başlangıç).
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

/** Geminin kendi canı, parçasız. Hız ve kalkan yalnızca Motor ve Kalkan'dan gelir. */
export const GEMI_TEMEL = { can: 2500 };

/** Yuva etkisi (§3): yuva karesi başına. */
export const YUVA_ADIM = 0.2;
/** Kritik vuruş (§3): her silahın taban şansı ve çarpanı. */
export const KRITIK_SANS = 0.05, KRITIK_CARPAN = 2;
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
        case 'hasarTetik': case 'kritikTetik': case 'otomatik': return `%${v} hasarla`;
        default: return `+%${v}`;
    }
}

// ---------------------------------------------------------------- parça ve ızgara

export interface Parca {
    id: string;
    tur: TurId;
    n: Nadirlik;
}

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
    /**
     * '.' gemi dışı · 'X' düz kare · 'K' Kalkan yuvası · 'M' Motor yuvası.
     * Küçük harf (x, k, m): kilitli; Gövde Plakası ile açılır.
     */
    maske: readonly string[];
}

/** Gemi 1 (§3): burun yukarıda; 34 açık + 8 kilitli kare. */
export const GEMILER: GemiTanim[] = [
    {
        id: 1, ad: 'Gemi 1', maske: [
            '.xXXXXx.',
            '.XXXXXX.',
            'xXXXXXXx',
            'KKXXXXKK',
            'kKXXXXKk',
            '.xMMMMx.',
        ],
    },
];

export const gemiTanim = (id: number) => GEMILER.find(g => g.id === id) ?? GEMILER[0];

const kareHarfi = (id: number, x: number, y: number) => gemiTanim(id).maske[y]?.[x] ?? '.';
const kilitliHarf = (c: string) => c !== '.' && c !== c.toUpperCase();

/** Açık kareler ("x,y"): kilitsizler + Gövde Plakası ile açılmışlar. */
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

export type Yuva = 'K' | 'M';

/** Karenin yuvası (kilitli olsa da); düz kare ya da gemi dışı: null. */
export function kareYuvasi(id: number, x: number, y: number): Yuva | null {
    const c = kareHarfi(id, x, y).toUpperCase();
    return c === 'K' || c === 'M' ? c : null;
}

/** Parçanın kendi yuvası: yalnızca Kalkan ve Motor'un var. */
export const kendiYuvasi = (tur: TurId): Yuva | null => (tur === 'kalkan' ? 'K' : tur === 'motor' ? 'M' : null);

/** Yuva çarpanı: altındaki her kendi yuva karesi +%20, her başka yuva karesi −%20. */
export function yuvaCarpani(gemi: number, tur: TurId, hs: readonly Hucre[]): number {
    if (TURLER[tur].sinif === 'destek') return 1;
    const kendi = kendiYuvasi(tur);
    let c = 1;
    for (const [x, y] of hs) {
        const z = kareYuvasi(gemi, x, y);
        if (z) c += z === kendi ? YUVA_ADIM : -YUVA_ADIM;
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

export const yerlesimHucreleri = (tur: TurId, y: Pick<Yerlesim, 'x' | 'y' | 'r'>): Hucre[] =>
    dondur(TURLER[tur].sekil, y.r).map(([x, yy]) => [x + y.x, yy + y.y]);

/**
 * Yerleşimin üstüne geldiği diğer parçalar (kendi eski yeri hariç).
 * null: gemi dışına ya da kilitli kareye taşıyor, ya da parça ızgaraya takılmaz.
 */
export function cakisanlar(
    gemi: number, parcalar: readonly Parca[], izgara: readonly Yerlesim[], yeni: Yerlesim, acilan: readonly string[] = [],
): string[] | null {
    const p = parcalar.find(x => x.id === yeni.p);
    if (!p || TURLER[p.tur].sinif === 'plaka') return null;
    const maske = gemiHucreleri(gemi, acilan);
    const sahibi = new Map<string, string>();
    for (const y of izgara) {
        if (y.p === yeni.p) continue;
        const q = parcalar.find(x => x.id === y.p);
        if (!q) continue;
        for (const [x, yy] of yerlesimHucreleri(q.tur, y)) sahibi.set(`${x},${yy}`, y.p);
    }
    const ust = new Set<string>();
    for (const [x, y] of yerlesimHucreleri(p.tur, yeni)) {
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
    /** Bağlı (etkileyen) destek id'leri. */
    destekler: string[];
}

export interface Yapi {
    maxCan: number;
    maxKalkan: number;
    hiz: number;
    /** Can yenileme (can/sn), Zırhlardan. */
    yenileme: number;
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
/** Çubuk kutularının ekrandaki tuş adları. */
export const CUBUK_TUSLARI = ['Boşluk', 'Q', 'W', 'E', 'R'] as const;

const KOMSU: Hucre[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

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
        if (!p || TURLER[p.tur].sinif === 'plaka') continue;
        const hs = yerlesimHucreleri(p.tur, y);
        if (!hs.every(([x, yy]) => maske.has(`${x},${yy}`) && !yer.has(`${x},${yy}`))) continue; // bozuk kayıt: atla
        for (const [x, yy] of hs) yer.set(`${x},${yy}`, p.id);
        hucreler.set(p.id, hs);
    }
    const takili = [...hucreler.keys()].map(id => byId.get(id)!);

    const dogrudan = (id: string): Set<string> => {
        const s = new Set<string>();
        for (const [x, y] of hucreler.get(id) ?? []) {
            for (const [dx, dy] of KOMSU) {
                const o = yer.get(`${x + dx},${y + dy}`);
                if (o && o !== id) s.add(o);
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
    for (const u of takili) {
        if (u.tur !== 'yukseltici') continue;
        const art = destekDegeri('yukseltici', u.n);
        for (const k of komsular(u.id)) {
            const q = byId.get(k)!;
            if (evrenselMi(q) || renk[k] >= 4) continue;
            renk[k] = Math.min(4, renk[k] + art) as Nadirlik;
            baglar.push([u.id, k]);
        }
    }

    // 2) Ayarlayıcı
    const kalite: Record<string, number> = {};
    for (const p of takili) {
        if (p.tur !== 'kalite') continue;
        const v = destekDegeri('kalite', p.n) / 100;
        for (const k of komsular(p.id)) {
            const q = byId.get(k)!;
            if (evrenselMi(q) || q.tur === 'kopru') continue;
            kalite[k] = (kalite[k] ?? 0) + v;
            baglar.push([p.id, k]);
        }
    }

    // 3) Yuvalar
    const yuva: Record<string, number> = {};
    for (const p of takili) {
        const c = yuvaCarpani(gemi, p.tur, hucreler.get(p.id)!);
        if (c !== 1) yuva[p.id] = c;
    }
    const carpan = (id: string) => NADIRLIK[renk[id]].carpan * (1 + (kalite[id] ?? 0)) * (yuva[id] ?? 1);

    // 4) Silahlar
    const silahlar: SilahYapi[] = [];
    for (const w of takili) {
        if (TURLER[w.tur].sinif !== 'silah') continue;
        const tur = w.tur as SilahTur;
        const t = SILAH[tur];
        const ds = [...komsular(w.id)].map(k => byId.get(k)!)
            .filter(d => TURLER[d.tur].sinif === 'destek' && !TURLER[d.tur].evrensel);
        const deger = (d: Parca) => destekDegeri(d.tur as DestekTur, renk[d.id], kalite[d.id] ?? 0);
        const patlama = ds.filter(d => d.tur === 'patlama').reduce((n, d) => n + deger(d), 0);
        const s: SilahYapi = {
            pid: w.id, tur, n: renk[w.id],
            hasar: 0, sarj: t.sarj, menzil: t.menzil, alan: 0,
            coklu: 0, zincir: 0, delici: 0, canEmici: 0, yavaslatan: 0,
            kritik: KRITIK_SANS, tHasar: 0, tKritik: 0, tOto: 0,
            destekler: [],
        };
        let guclu = 0, hizli = 0, genis = 0;
        for (const d of ds) {
            const dt = d.tur as DestekTur;
            if (!DESTEK[dt].etkiler(tur, patlama > 0)) continue;
            const v = deger(d);
            switch (dt) {
                case 'coklu': s.coklu += v; break;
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
                case 'patlama': break;   // aşağıda alanla birlikte
            }
            s.destekler.push(d.id);
            baglar.push([d.id, w.id]);
        }
        s.hasar = Math.round(t.hasar * carpan(w.id) * (1 + guclu / 100));
        s.sarj = t.sarj / (1 + hizli / 100);
        // Alanı olan silahta Patlatıcı alanı büyütür; olmayanda vuruşa patlama ekler.
        s.alan = Math.round((t.alan + patlama) * (1 + genis / 100));
        s.yavaslatan = Math.min(0.8, s.yavaslatan);
        s.kritik = Math.min(0.75, s.kritik);
        silahlar.push(s);
    }

    // 5) Gövde: hız ve kalkan yalnızca parçalardan (Motor yoksa 0), can yenileme Zırh'tan.
    let can = GEMI_TEMEL.can, kalkan = 0, hiz = 0, yenileme = 0;
    const govde: Record<string, number> = {};
    for (const p of takili) {
        if (TURLER[p.tur].sinif !== 'govde') continue;
        const g = GOVDE[p.tur as GovdeTur];
        const m = govde[p.id] = govdeRengi(p.tur, renk[p.id]) * (1 + (kalite[p.id] ?? 0)) * (yuva[p.id] ?? 1);
        if (g.birim === 'can') { can += g.deger * m; yenileme += ZIRH_YENILEME * m; }
        else if (g.birim === 'kalkan') kalkan += g.deger * m;
        else hiz += g.deger * m;
    }

    // Çubuk: [0] takılı bir lazer, [1-4] takılı lazer olmayan silahlar (kayit.cubukDuzelt da böyle dizer).
    const silahTuru = new Map(silahlar.map(s => [s.pid, s.tur]));
    const c: (string | null)[] = [];
    for (let i = 0; i < CUBUK_BOYU; i++) {
        const id = cubuk[i] ?? null;
        const t = id ? silahTuru.get(id) : undefined;
        c.push(t && (i === 0) === (t === 'lazer') ? id : null);
    }

    return {
        maxCan: Math.round(can), maxKalkan: Math.round(kalkan), hiz: Math.round(hiz), yenileme: Math.round(yenileme),
        silahlar, baglar, renk, yuva, govde, cubuk: c,
    };
}

/** Ekranda görünen ad: sadece adı ("Lazer", "Çoğaltıcı"). Rengi yanında gösterilir. */
export const parcaAdi = (p: Pick<Parca, 'tur'>) => TURLER[p.tur].ad;

/** Gri fiyat; renk çarpanının karesiyle büyür (Turuncu ~16×). */
export function parcaFiyati(p: Pick<Parca, 'tur' | 'n'>): number {
    const t = TURLER[p.tur];
    const taban = t.sinif === 'silah' ? 260 : t.sinif === 'plaka' ? 600
        : t.sinif === 'destek' ? (t.evrensel ? 420 : t.tetik ? 320 : 180) : 120;
    const c = NADIRLIK[p.n].carpan;
    return Math.round(taban * c * c / 10) * 10;
}

export const satisFiyati = (p: Pick<Parca, 'tur' | 'n'>) => Math.round(parcaFiyati(p) * 0.3 / 5) * 5;

/** 3 aynı parça + bu Kredi → bir renk üstü. */
export const BIRLESTIRME_BEDELI: readonly number[] = [120, 350, 1000, 2600];
