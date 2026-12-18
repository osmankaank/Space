// Parti üyeliği: kurma, katılma, ayrılma, atma, lider devri ve kopma zaman aşımı.
// Saf mantık — ağ, sahne veya dosya bilgisi içermez.

export const PARTI_EN_COK = 5;
export const PARTI_BEKLE = 300;

/** `uye[0]` liderdir. `kopan`: çevrimdışı üye → koptuğu an (sunucu saati, sn). */
export interface Parti {
    id: number;
    uye: string[];
    kopan: Record<string, number>;
}

let sonrakiPartiId = 1;

export const partiBul = (l: readonly Parti[], id: string): Parti | undefined =>
    l.find(p => p.uye.includes(id));

/** Davet eden (partisiz ya da lider) ile katılanı aynı partide birleştirir. */
export function partiKat(l: Parti[], davetEden: string, katilan: string): boolean {
    if (!davetEden || !katilan || davetEden === katilan) return false;
    if (partiBul(l, katilan)) return false;
    const mevcut = partiBul(l, davetEden);
    if (mevcut) {
        if (mevcut.uye[0] !== davetEden || mevcut.uye.length >= PARTI_EN_COK) return false;
        mevcut.uye.push(katilan);
        return true;
    }
    l.push({ id: sonrakiPartiId++, uye: [davetEden, katilan], kopan: {} });
    return true;
}

/** Üyeyi çıkarır (ayrılma, atma ya da zaman aşımı); iki kişiden az kalan parti dağılır. */
export function partiCikar(l: Parti[], id: string): void {
    const idx = l.findIndex(p => p.uye.includes(id));
    if (idx < 0) return;
    const p = l[idx];
    p.uye = p.uye.filter(u => u !== id);
    delete p.kopan[id];
    if (p.uye.length < 2) { l.splice(idx, 1); return; }
    // Lider çıktıysa çevrimiçi ilk üye lider olur.
    const cevr = p.uye.findIndex(u => !(u in p.kopan));
    if (cevr > 0 && p.uye[0] in p.kopan) {
        const [yeni] = p.uye.splice(cevr, 1);
        p.uye.unshift(yeni);
    }
}

/** Liderliği aynı partideki çevrimiçi bir üyeye devreder. */
export function partiLider(p: Parti, id: string): void {
    const i = p.uye.indexOf(id);
    if (i <= 0 || id in p.kopan) return;
    p.uye.splice(i, 1);
    p.uye.unshift(id);
}

/** Üye koptu: listede kalır; liderse liderlik çevrimiçi sıradakine geçer. */
export function partiKopma(l: Parti[], id: string, zaman: number): void {
    const p = partiBul(l, id);
    if (!p) return;
    p.kopan[id] = zaman;
    if (p.uye[0] === id) {
        const cevr = p.uye.findIndex(u => !(u in p.kopan));
        if (cevr > 0) {
            const [yeni] = p.uye.splice(cevr, 1);
            p.uye.unshift(yeni);
        }
    }
}

/** Kopan üye yeniden bağlandı. */
export function partiDonus(l: Parti[], id: string): void {
    const p = partiBul(l, id);
    if (!p) return;
    delete p.kopan[id];
}

/** Süresi dolan kopuk üyeleri çıkarır; tek kişi kalan partileri dağıtır. */
export function partiSaniye(l: Parti[], zaman: number): void {
    for (let i = l.length - 1; i >= 0; i--) {
        const p = l[i];
        const dusen = Object.entries(p.kopan).filter(([, t]) => zaman - t >= PARTI_BEKLE).map(([u]) => u);
        for (const u of dusen) partiCikar(l, u);
    }
}
