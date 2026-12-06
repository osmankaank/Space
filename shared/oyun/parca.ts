// Parçalar, ızgara ve bağlantılar (YENIDEN_TASARIM §3).
//
// Kurallar:
//   1. Silah ateş eder. 2. (Cihaz — sonra.) 3. Destek tek karelik taştır,
//   kenarıyla dokunduğu parçaları değiştirir; ışık yalnızca gerçekten bir şey
//   yapıyorsa yanar. 4. Gövde parçası sayı ekler; silah destekleri ona etki
//   etmez, evrensel destekler eder.
//
// Her şey veri: yeni destek çoğunlukla bu dosyaya bir satırdır.

export type Nadirlik = 0 | 1 | 2 | 3 | 4;

export const NADIRLIK = [
    { ad: 'Gri', sifat: 'Sıradan', carpan: 1, css: '#a3acb8' },
    { ad: 'Yeşil', sifat: 'İyi', carpan: 1.5, css: '#5fd068' },
    { ad: 'Mavi', sifat: 'Nadir', carpan: 2, css: '#4aa8ff' },
    { ad: 'Mor', sifat: 'Destansı', carpan: 3, css: '#b86bff' },
    { ad: 'Turuncu', sifat: 'Efsanevi', carpan: 4, css: '#ff9a2e' },
] as const;

export const nadirlikRengi = (n: number) => NADIRLIK[Math.max(0, Math.min(4, n))].css;

export type Sinif = 'silah' | 'destek' | 'govde';
export type SilahTur = 'lazer' | 'roket' | 'mayin' | 'yildirim' | 'sok' | 'dron';
export type DestekTur =
    | 'coklu' | 'zincir' | 'patlama' | 'hizli' | 'guclu' | 'genis' | 'delici' | 'canemici' | 'yavaslatan'
    | 'yukseltici' | 'kalite' | 'kopru';
export type GovdeTur = 'kalkan' | 'motor' | 'zirh';
export type TurId = SilahTur | DestekTur | GovdeTur;

export type Hucre = readonly [number, number];

export interface TurTanim {
    id: TurId;
    ad: string;
    sinif: Sinif;
    /** Döndürülmemiş şekil (x, y). */
    sekil: readonly Hucre[];
    /** Tek satır, ne yaptığı. Ekranda tooltip'te bu görünür. */
    aciklama: string;
    /** Destekte: altıgen, dokunduğu her parçayı etkiler. */
    evrensel?: boolean;
    /** En erken hangi sistem seviyesinde düşer. */
    seviye: number;
    /** Düşme ağırlığı (sınıf içinde). */
    agirlik: number;
}

const I2: Hucre[] = [[0, 0], [1, 0]];
const I3: Hucre[] = [[0, 0], [1, 0], [2, 0]];
const I4: Hucre[] = [[0, 0], [1, 0], [2, 0], [3, 0]];
const L4: Hucre[] = [[0, 0], [0, 1], [0, 2], [1, 2]];
const T4: Hucre[] = [[0, 0], [1, 0], [2, 0], [1, 1]];
const S4: Hucre[] = [[1, 0], [2, 0], [0, 1], [1, 1]];
const O4: Hucre[] = [[0, 0], [1, 0], [0, 1], [1, 1]];
const ARTI: Hucre[] = [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]];
const TEK: Hucre[] = [[0, 0]];

export const TURLER: Record<TurId, TurTanim> = {
    lazer: { id: 'lazer', ad: 'Lazer', sinif: 'silah', sekil: L4, seviye: 1, agirlik: 10, aciklama: 'Boşluk: seçili hedefe ışın' },
    roket: { id: 'roket', ad: 'Roket', sinif: 'silah', sekil: I3, seviye: 1, agirlik: 8, aciklama: 'Q: seçili hedefe roket, vurunca patlar' },
    mayin: { id: 'mayin', ad: 'Mayın', sinif: 'silah', sekil: T4, seviye: 1, agirlik: 8, aciklama: 'Kendiliğinden: arkana mayın bırakır' },
    yildirim: { id: 'yildirim', ad: 'Yıldırım', sinif: 'silah', sekil: S4, seviye: 2, agirlik: 6, aciklama: 'Kendiliğinden: en yakın düşmana sekip yayılan şimşek' },
    sok: { id: 'sok', ad: 'Şok Dalgası', sinif: 'silah', sekil: ARTI, seviye: 3, agirlik: 5, aciklama: 'Kendiliğinden: etrafına halka, düşmanları iter' },
    dron: { id: 'dron', ad: 'Dron', sinif: 'silah', sekil: O4, seviye: 4, agirlik: 5, aciklama: 'Etrafında dönen iki dron ateş eder' },

    coklu: { id: 'coklu', ad: 'Çoklu', sinif: 'destek', sekil: TEK, seviye: 1, agirlik: 10, aciklama: 'Daha çok ışın, roket, mayın' },
    zincir: { id: 'zincir', ad: 'Zincir', sinif: 'destek', sekil: TEK, seviye: 1, agirlik: 10, aciklama: 'Vuruş başka düşmanlara seker' },
    patlama: { id: 'patlama', ad: 'Patlama', sinif: 'destek', sekil: TEK, seviye: 1, agirlik: 10, aciklama: 'Vuruş patlar, çevreye hasar verir' },
    hizli: { id: 'hizli', ad: 'Hızlı', sinif: 'destek', sekil: TEK, seviye: 1, agirlik: 10, aciklama: 'Daha sık ateş' },
    guclu: { id: 'guclu', ad: 'Güçlü', sinif: 'destek', sekil: TEK, seviye: 2, agirlik: 9, aciklama: 'Daha çok hasar' },
    genis: { id: 'genis', ad: 'Geniş', sinif: 'destek', sekil: TEK, seviye: 2, agirlik: 8, aciklama: 'Patlama ve alanlar büyür' },
    delici: { id: 'delici', ad: 'Delici', sinif: 'destek', sekil: TEK, seviye: 3, agirlik: 7, aciklama: 'Işın düşmanları delip arkadakilere geçer' },
    canemici: { id: 'canemici', ad: 'Can Emici', sinif: 'destek', sekil: TEK, seviye: 3, agirlik: 6, aciklama: 'Hasarın bir kısmı can olur' },
    yavaslatan: { id: 'yavaslatan', ad: 'Yavaşlatan', sinif: 'destek', sekil: TEK, seviye: 3, agirlik: 6, aciklama: 'Vurulan düşman yavaşlar' },
    yukseltici: { id: 'yukseltici', ad: 'Yükseltici', sinif: 'destek', evrensel: true, sekil: TEK, seviye: 3, agirlik: 2, aciklama: 'Dokunduğu her parça bir renk yukarı sayılır' },
    kalite: { id: 'kalite', ad: 'Kalite', sinif: 'destek', evrensel: true, sekil: TEK, seviye: 3, agirlik: 3, aciklama: 'Dokunduğu her parçanın değeri artar' },
    kopru: { id: 'kopru', ad: 'Köprü', sinif: 'destek', evrensel: true, sekil: TEK, seviye: 3, agirlik: 2, aciklama: 'İki yanındaki parçalar birbirine dokunuyor sayılır' },

    kalkan: { id: 'kalkan', ad: 'Kalkan', sinif: 'govde', sekil: I4, seviye: 1, agirlik: 10, aciklama: 'Kalkan ekler' },
    motor: { id: 'motor', ad: 'Motor', sinif: 'govde', sekil: I2, seviye: 1, agirlik: 10, aciklama: 'Hız ekler' },
    zirh: { id: 'zirh', ad: 'Zırh', sinif: 'govde', sekil: TEK, seviye: 1, agirlik: 10, aciklama: 'Can ekler' },
};

export const turTanim = (t: TurId) => TURLER[t];
export const turVarMi = (t: unknown): t is TurId => typeof t === 'string' && t in TURLER;

// ---------------------------------------------------------------- değerler

export interface SilahTemel {
    hasar: number;
    /** Saniye. */
    sarj: number;
    menzil: number;
    /** Alan yarıçapı (roket patlaması, mayın, şok); 0 = yok. */
    alan: number;
    /** Tuş: Lazer Boşluk, Roket Q, diğerleri kendiliğinden. */
    tus: 'bosluk' | 'q' | null;
}

/** Gri değerler. Nadirlik çarpanı hasara uygulanır. */
export const SILAH: Record<SilahTur, SilahTemel> = {
    lazer: { hasar: 220, sarj: 0.55, menzil: 430, alan: 0, tus: 'bosluk' },
    roket: { hasar: 1300, sarj: 4, menzil: 540, alan: 75, tus: 'q' },
    mayin: { hasar: 650, sarj: 2.2, menzil: 0, alan: 105, tus: null },
    yildirim: { hasar: 320, sarj: 1.3, menzil: 340, alan: 0, tus: null },
    sok: { hasar: 420, sarj: 2.8, menzil: 0, alan: 230, tus: null },
    dron: { hasar: 110, sarj: 0.7, menzil: 330, alan: 0, tus: null },
};

/** Gövde parçalarının Gri değeri. */
export const GOVDE: Record<GovdeTur, { deger: number; birim: 'kalkan' | 'hiz' | 'can' }> = {
    kalkan: { deger: 650, birim: 'kalkan' },
    motor: { deger: 20, birim: 'hiz' },
    zirh: { deger: 320, birim: 'can' },
};

/** Geminin kendi değerleri, parçasız. */
export const GEMI_TEMEL = { can: 3000, kalkan: 1000, hiz: 200 };

type Birim = 'adet' | 'yuzde' | 'br' | 'renk';

/**
 * Destek değeri: Gri taban × nadirlik çarpanı. Adet olanlar aşağı yuvarlanır
 * (1, 1, 2, 3, 4). `etkiler`: bu silaha gerçekten bir şey yapar mı — ışık buna
 * göre yanar. `patlamaVar`: Geniş, patlaması olmayan Lazer'e bir şey yapmaz.
 */
export const DESTEK: Record<DestekTur, {
    taban: number;
    birim: Birim;
    etkiler: (s: SilahTur, patlamaVar: boolean) => boolean;
}> = {
    coklu: { taban: 1, birim: 'adet', etkiler: () => true },
    zincir: { taban: 1, birim: 'adet', etkiler: s => s === 'lazer' || s === 'roket' || s === 'yildirim' || s === 'dron' },
    patlama: { taban: 55, birim: 'br', etkiler: () => true },
    hizli: { taban: 20, birim: 'yuzde', etkiler: () => true },
    guclu: { taban: 25, birim: 'yuzde', etkiler: () => true },
    genis: { taban: 25, birim: 'yuzde', etkiler: (s, p) => s === 'roket' || s === 'mayin' || s === 'sok' || p },
    delici: { taban: 1, birim: 'adet', etkiler: s => s === 'lazer' || s === 'dron' },
    canemici: { taban: 1, birim: 'yuzde', etkiler: () => true },
    yavaslatan: { taban: 15, birim: 'yuzde', etkiler: () => true },
    // Evrensel: silahla sınırlı değil, aşağıda ayrıca işlenir.
    yukseltici: { taban: 1, birim: 'renk', etkiler: () => true },
    kalite: { taban: 10, birim: 'yuzde', etkiler: () => true },
    kopru: { taban: 0, birim: 'adet', etkiler: () => false },
};

/** Desteğin bu renkteki değeri. `kalite`: üstüne gelen Kalite bonusu (0.1 = %10). */
export function destekDegeri(t: DestekTur, n: number, kalite = 0): number {
    const d = DESTEK[t];
    const c = NADIRLIK[Math.max(0, Math.min(4, n))].carpan * (1 + kalite);
    if (d.birim === 'renk') return n >= 3 ? 2 : 1;
    if (d.birim === 'adet') return Math.max(1, Math.floor(d.taban * c));
    return Math.round(d.taban * c * 10) / 10;
}

/** Ekranda tek satır: "+2 ışın", "+%40", "90 br". */
export function destekMetni(t: DestekTur, n: number, kalite = 0): string {
    const v = destekDegeri(t, n, kalite);
    switch (t) {
        case 'coklu': return `+${v}`;
        case 'zincir': return `${v} sekme`;
        case 'delici': return `${v} düşman`;
        case 'patlama': return `${v} br alan`;
        case 'yukseltici': return `+${v} renk`;
        case 'kopru': return 'bağlantı';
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
    /** 'X' kare, '.' boş. */
    maske: readonly string[];
}

export const GEMILER: GemiTanim[] = [
    { id: 1, ad: 'Gemi 1', maske: ['.XXXX.', 'XXXXXX', 'XXXXXX', '.XXXX.'] },
];

export const gemiTanim = (id: number) => GEMILER.find(g => g.id === id) ?? GEMILER[0];

export function gemiHucreleri(id: number): Set<string> {
    const s = new Set<string>();
    gemiTanim(id).maske.forEach((satir, y) => [...satir].forEach((c, x) => { if (c === 'X') s.add(`${x},${y}`); }));
    return s;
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

/** Bu parça buraya sığar mı (kendi eski yeri hariç). */
export function sigarMi(
    gemi: number, parcalar: readonly Parca[], izgara: readonly Yerlesim[], yeni: Yerlesim,
): boolean {
    const p = parcalar.find(x => x.id === yeni.p);
    if (!p) return false;
    const maske = gemiHucreleri(gemi);
    const dolu = new Set<string>();
    for (const y of izgara) {
        if (y.p === yeni.p) continue;
        const q = parcalar.find(x => x.id === y.p);
        if (!q) continue;
        for (const [x, yy] of yerlesimHucreleri(q.tur, y)) dolu.add(`${x},${yy}`);
    }
    return yerlesimHucreleri(p.tur, yeni).every(([x, y]) => maske.has(`${x},${y}`) && !dolu.has(`${x},${y}`));
}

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
    /** Bağlı (etkileyen) destek id'leri. */
    destekler: string[];
}

export interface Yapi {
    maxCan: number;
    maxKalkan: number;
    hiz: number;
    silahlar: SilahYapi[];
    /** Işıklar: [destek id, etkilenen parça id]. */
    baglar: [string, string][];
    /** Yükseltici sonrası renkler. */
    renk: Record<string, Nadirlik>;
}

const KOMSU: Hucre[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/**
 * Izgaradan geminin değerlerini çıkarır. Sıra önemli:
 *   1) Yükseltici renkleri, 2) Kalite bonusları, 3) silah destekleri,
 *   4) gövde toplamları. Evrensel destekler birbirine etki etmez.
 */
export function yapiHesapla(gemi: number, parcalar: readonly Parca[], izgara: readonly Yerlesim[]): Yapi {
    const maske = gemiHucreleri(gemi);
    const byId = new Map(parcalar.map(p => [p.id, p]));
    const yer = new Map<string, string>();          // "x,y" → parça id
    const hucreler = new Map<string, Hucre[]>();     // parça id → hücreler
    for (const y of izgara) {
        const p = byId.get(y.p);
        if (!p) continue;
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
    // Köprü: iki yanındaki parçalar birbirine dokunuyor sayılır.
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

    // 2) Kalite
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
    const carpan = (id: string) => NADIRLIK[renk[id]].carpan * (1 + (kalite[id] ?? 0));

    // 3) Silahlar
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
                case 'patlama': break;   // aşağıda alanla birlikte
            }
            s.destekler.push(d.id);
            baglar.push([d.id, w.id]);
        }
        s.hasar = Math.round(t.hasar * carpan(w.id) * (1 + guclu / 100));
        s.sarj = t.sarj / (1 + hizli / 100);
        // Alanı olan silahta Patlama alanı büyütür; olmayanda vuruşa patlama ekler.
        s.alan = Math.round((t.alan + patlama) * (1 + genis / 100));
        s.yavaslatan = Math.min(0.8, s.yavaslatan);
        silahlar.push(s);
    }

    // 4) Gövde
    let can = GEMI_TEMEL.can, kalkan = GEMI_TEMEL.kalkan, hiz = GEMI_TEMEL.hiz;
    for (const p of takili) {
        if (TURLER[p.tur].sinif !== 'govde') continue;
        const g = GOVDE[p.tur as GovdeTur];
        const v = g.deger * carpan(p.id);
        if (g.birim === 'can') can += v;
        else if (g.birim === 'kalkan') kalkan += v;
        else hiz += v;
    }

    return {
        maxCan: Math.round(can), maxKalkan: Math.round(kalkan), hiz: Math.round(hiz),
        silahlar, baglar, renk,
    };
}

/** Ekranda görünen ad: "Nadir Lazer". */
export const parcaAdi = (p: Pick<Parca, 'tur' | 'n'>) => `${NADIRLIK[p.n].sifat} ${TURLER[p.tur].ad}`;

/** Gri fiyat; renk çarpanının karesiyle büyür (Turuncu ~16×). */
export function parcaFiyati(p: Pick<Parca, 'tur' | 'n'>): number {
    const sinif = TURLER[p.tur].sinif;
    const taban = sinif === 'silah' ? 260 : sinif === 'destek' ? (TURLER[p.tur].evrensel ? 420 : 180) : 120;
    const c = NADIRLIK[p.n].carpan;
    return Math.round(taban * c * c / 10) * 10;
}

export const satisFiyati = (p: Pick<Parca, 'tur' | 'n'>) => Math.round(parcaFiyati(p) * 0.3 / 5) * 5;

/** 3 aynı parça + bu Kredi → bir renk üstü. */
export const BIRLESTIRME_BEDELI: readonly number[] = [120, 350, 1000, 2600];
