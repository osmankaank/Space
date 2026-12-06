// Yıldız haritası (§5): sütunlar, düğümler, bağlar; oylama.
// Sefer başında bütün harita görünür (Slay the Spire gibi), sonda Final var.

export type DugumTur = 'savas' | 'elit' | 'istasyon' | 'final';

export interface Dugum {
    id: string;
    sutun: number;
    /** Sütun içindeki sıra (çizim için). */
    sira: number;
    tur: DugumTur;
    /** Sistem seviyesi: düşman gücü ve ganimet. */
    seviye: number;
    /** Sistemin tohumu: yıldız, gezegenler, enkaz yerleri. */
    tohum: number;
    /** Sıradaki sütunda bağlı olduğu düğümler. */
    baglar: string[];
}

export interface Harita {
    bolge: number;
    dugumler: Dugum[];
    baslangic: string;
}

export const DUGUM_ADI: Record<DugumTur, string> = {
    savas: 'Savaş', elit: 'Elit', istasyon: 'İstasyon', final: 'Final',
};

/** Tohumlu sayı üreteci (mulberry32). */
export function zarci(tohum: number): () => number {
    let a = tohum >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** Bölge'nin ilk sistem seviyesi: Bölge 1 → 1-5, Bölge 2 → 6-10 (§8). */
export const bolgeTabani = (bolge: number) => (bolge - 1) * 5 + 1;

/**
 * Dallanan harita. Bölge 1: 5 sütun (başlangıç, 3 ara sütun, Final).
 * Ara sütunlarda 2-3 düğüm; her düğüm sonrakinde 1-2 düğüme bağlanır ve
 * her düğüme en az bir yol gelir. En az bir İstasyon garanti.
 */
export function haritaUret(tohum: number, bolge: number): Harita {
    const r = zarci(tohum);
    const taban = bolgeTabani(bolge);
    const sutunSayisi = 5;
    const dugumler: Dugum[] = [];
    const sutunlar: Dugum[][] = [];
    for (let c = 0; c < sutunSayisi; c++) {
        const son = c === sutunSayisi - 1;
        const adet = c === 0 || son ? 1 : 2 + (r() < 0.5 ? 1 : 0);
        const sutun: Dugum[] = [];
        for (let i = 0; i < adet; i++) {
            const x = r();
            const tur: DugumTur = son ? 'final' : c === 0 ? 'savas'
                : x < 0.58 ? 'savas' : x < 0.84 ? 'elit' : 'istasyon';
            const d: Dugum = {
                id: `d${c}_${i}`, sutun: c, sira: i, tur,
                seviye: Math.min(taban + 4, taban + c),
                tohum: (r() * 0xffffffff) >>> 0,
                baglar: [],
            };
            sutun.push(d);
            dugumler.push(d);
        }
        sutunlar.push(sutun);
    }
    // İstasyon garantisi: ortadaki sütunun bir düğümü.
    if (!dugumler.some(d => d.tur === 'istasyon')) {
        const orta = sutunlar[2];
        orta[Math.floor(r() * orta.length)].tur = 'istasyon';
    }
    // Bağlar: sıra oranına göre en yakın 1-2 düğüm.
    for (let c = 0; c < sutunSayisi - 1; c++) {
        const a = sutunlar[c], b = sutunlar[c + 1];
        const oran = (d: Dugum, s: Dugum[]) => (s.length === 1 ? 0.5 : d.sira / (s.length - 1));
        for (const d of a) {
            const sirali = [...b].sort((x, y) => Math.abs(oran(x, b) - oran(d, a)) - Math.abs(oran(y, b) - oran(d, a)));
            d.baglar.push(sirali[0].id);
            if (sirali[1] && r() < 0.5) d.baglar.push(sirali[1].id);
        }
        for (const hedef of b) {
            if (a.some(d => d.baglar.includes(hedef.id))) continue;
            const en = [...a].sort((x, y) => Math.abs(oran(x, a) - oran(hedef, b)) - Math.abs(oran(y, a) - oran(hedef, b)))[0];
            en.baglar.push(hedef.id);
        }
    }
    return { bolge, dugumler, baslangic: sutunlar[0][0].id };
}

/** İlk sefer (öğretici, §8): düz 3 sistem — Savaş, Savaş, Final; seviye 1, 2, 2 (yeni gemi tahliyeyi taşıyabilsin). */
export function ogreticiHaritasi(tohum: number): Harita {
    const r = zarci(tohum);
    const turler: DugumTur[] = ['savas', 'savas', 'final'];
    const dugumler: Dugum[] = turler.map((tur, c) => ({
        id: `d${c}_0`, sutun: c, sira: 0, tur, seviye: Math.min(2, 1 + c),
        tohum: (r() * 0xffffffff) >>> 0, baglar: c < 2 ? [`d${c + 1}_0`] : [],
    }));
    return { bolge: 1, dugumler, baslangic: 'd0_0' };
}

export const dugum = (h: Harita, id: string) => h.dugumler.find(d => d.id === id) ?? null;

/**
 * Oylama (§5): en çok oy kazanır, eşitlikte eşitler arasından rastgele.
 * Oy vermeyen sayılmaz. Hiç oy yoksa null.
 */
export function oylamaSonucu(oylar: Record<string, string>, secenekler: string[], zar: () => number): string | null {
    const sayim = new Map<string, number>();
    for (const s of Object.values(oylar)) if (secenekler.includes(s)) sayim.set(s, (sayim.get(s) ?? 0) + 1);
    if (!sayim.size) return null;
    const en = Math.max(...sayim.values());
    const esitler = secenekler.filter(s => sayim.get(s) === en);
    return esitler[Math.floor(zar() * esitler.length) % esitler.length];
}
