// Muhafızlar: her birinin kendi dövüşü ve kendi zayıf yanı var. Saldırılar yere işaretlenir, sonra iner (KirmiziAlan).
// Dunya yalnız kendi tablosundan saldırı ister; doğurma ve hasar işlevlerini dunya.ts verir.

import type { Dunya, Dusman, Gemi, KirmiziAlan } from './dunya';

export type MuhafizKod = 'ninurta' | 'erra' | 'tesup' | 'enkidu' | 'namtar' | 'nergal' | 'anzu' | 'labarna';
const ADLAR: Record<string, MuhafizKod> = { Ninurta: 'ninurta', Erra: 'erra', 'Teşup': 'tesup', Enkidu: 'enkidu', Namtar: 'namtar', Nergal: 'nergal', Anzu: 'anzu', Labarna: 'labarna', Adapa: 'enkidu' };
export const muhafizKodu = (ad: string | null | undefined): MuhafizKod => ADLAR[ad ?? ''] ?? 'namtar';

/** Dövüş başlarken ve Hedef penceresinde: ne yapar, nasıl yenilir. */
export const MUHAFIZ_SOZ: Record<MuhafizKod, string> = {
    ninurta: 'Önündeki kalkan hasarı yutar. Arkasına dolan ya da Roketle sersemlet.',
    erra: 'Çizdiği şeritten atılır, geçtiği yeri yakar. Yana çekil.',
    tesup: 'Yıldırımı peşine düşer: durma. Son vuruşta dibine gir.',
    enkidu: 'Avcıları yaşarken hasar almaz gibidir. Önce onları indir.',
    namtar: 'Kırmızı alanı görünce içinden çık.',
    nergal: 'Seni kendine çeker, sonra çevresini yakar. Uzağa kaç ya da dibinde kal.',
    anzu: 'Çeker ve üç yöne birden yarar. Kolların arasında kal.',
    labarna: 'Canı azaldıkça gövde değiştirir: kalkan, yıldırım, atılış.',
};

export interface MuhafizHali {
    sira: number;
    /** Süren çekim (sn). */
    cek?: number;
    /** Peş peşe düşecek yıldırım sayısı ve sıradakine kalan süre. */
    simsek?: [number, number];
    /** Hazırlanan ya da süren atılış. */
    atil?: { x1: number; z1: number; x2: number; z2: number; t: number; hazir: number };
    /** Çağırdığı avcılar. */
    suru?: number[];
}

/** Bölge muhafızının can katı: donanımlı gemi iki üç saniyede bitirmesin. Hikâyedekilerin canı sahnesinde ayarlıdır. */
export const muhafizCani = (ad: string | null | undefined, L: number): number =>
    (['ninurta', 'erra', 'tesup', 'enkidu'].includes(muhafizKodu(ad)) && ad !== 'Adapa' ? 1 + Math.min(5, 0.55 * (L - 1)) : 1);

const hipot = Math.hypot;
const ATILIS = 0.38, CEKIM = 2.4, CEKIM_R = 950;

/** O an hangi dövüşü sürdürüyor (Labarna gövde değiştirir). */
export function muhafizEvresi(w: Dunya, b: Dusman): MuhafizKod {
    const k = muhafizKodu(w.bossAd), oran = b.can / b.maxCan;
    return k !== 'labarna' ? k : oran > 0.66 ? 'ninurta' : oran > 0.33 ? 'tesup' : 'erra';
}

/** Muhafıza işleyen hasarın çarpanı. */
export function muhafizCarpani(w: Dunya, b: Dusman, g: Gemi | null): number {
    const k = muhafizEvresi(w, b);
    if (k === 'ninurta' && g && !b.sersem) {
        const a = Math.atan2(g.x - b.x, g.z - b.z) - b.yon;
        if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) <= 1.1) return 0.15;
    }
    if (k === 'enkidu' && b.mh?.suru?.some(id => w.dusmanlar.some(d => d.id === id && !d.olu))) return 0.3;
    return 1;
}

export interface MuhafizEli {
    gemiler: readonly Gemi[];
    ara: number;
    /** Muhafızın yanına `n` Avcı; kimlikleri. */
    cagir: (n: number) => number[];
}

export function muhafizAdim(w: Dunya, b: Dusman, dt: number, el: MuhafizEli): void {
    const m = b.mh ??= { sira: 0 }, k = muhafizEvresi(w, b), gs = el.gemiler, hasar = b.hasar * 3.2;
    const alan = (a: Partial<KirmiziAlan> & Pick<KirmiziAlan, 'sekil' | 'r' | 'toplam'>) => w.alanlar.push({ x: b.x, z: b.z, r2: 0, x2: 0, z2: 0, hasar, ...a, id: w.sonrakiId++, kalan: a.toplam });
    const hedef = (): Gemi => gs.find(g => g.id === b.ofke) ?? gs[Math.floor(w.zar() * gs.length) % gs.length];

    if (m.atil) {
        const a = m.atil;
        if (a.hazir > 0) { a.hazir -= dt; return; }
        a.t += dt;
        const o = Math.min(1, a.t / ATILIS);
        b.x = a.x1 + (a.x2 - a.x1) * o; b.z = a.z1 + (a.z2 - a.z1) * o;
        if (o < 1) return;
        for (let i = 1; i <= 5; i++) alan({ sekil: 0, x: a.x1 + (a.x2 - a.x1) * i / 6, z: a.z1 + (a.z2 - a.z1) * i / 6, r: 105, toplam: 0.8 + i * 0.16, hasar: hasar * 0.8 });
        m.atil = undefined;
    }
    if (m.cek && gs.length) {
        m.cek -= dt;
        for (const g of gs) {
            const u = hipot(g.x - b.x, g.z - b.z);
            if (g.olu || u > CEKIM_R || u < 130) continue;
            g.x -= (g.x - b.x) / u * 165 * dt; g.z -= (g.z - b.z) / u * 165 * dt;
        }
        if (m.cek <= 0) { m.cek = undefined; alan({ sekil: 1, r: 210, r2: 660, toplam: 0.95, hasar: hasar * 1.2 }); }
    }
    if (m.simsek && gs.length) {
        m.simsek[1] -= dt;
        if (m.simsek[1] <= 0) {
            for (const g of gs) if (!g.olu) alan({ sekil: 0, x: g.x + g.vx * 0.35, z: g.z + g.vz * 0.35, r: 135, toplam: 0.85, hasar: hasar * 0.8 });
            m.simsek[1] = 0.6;
            if (--m.simsek[0] <= 0) { m.simsek = undefined; alan({ sekil: 1, r: 240, r2: 1_050, toplam: 2.1, hasar: hasar * 1.3 }); }
        }
    }

    b.saldiriT -= dt;
    if (b.saldiriT > 0 || !gs.length) return;
    b.saldiriT = el.ara;
    const s = m.sira++, h = hedef(), u = hipot(h.x - b.x, h.z - b.z) || 1, dx = (h.x - b.x) / u, dz = (h.z - b.z) / u;
    const serit = (aci = 0, boy = 1_300, toplam = 1.5) => { const c = Math.cos(aci), q = Math.sin(aci); alan({ sekil: 2, r: 85, x2: b.x + (dx * c + dz * q) * boy, z2: b.z + (dz * c - dx * q) * boy, toplam, hasar: hasar * 1.2 }); };
    const daire = (toplam = 1.5) => { for (const g of gs) alan({ sekil: 0, x: g.x, z: g.z, r: 150, toplam }); };
    switch (k) {
        case 'namtar':
            if (s % 2) serit(0, 1_300, 1.8); else daire(1.8);
            b.saldiriT = el.ara * 1.1;
            break;
        case 'nergal': case 'anzu':
            if (s % 3 === 0) { m.cek = CEKIM; b.saldiriT = CEKIM + 1.6; }
            else if (k === 'anzu' && s % 3 === 1) { const a = w.zar() * 2; for (let i = 0; i < 3; i++) serit(a + i * Math.PI * 2 / 3, 1_100, 1.6); }
            else daire();
            break;
        case 'ninurta':
            if (s % 3 === 2) alan({ sekil: 1, r: 200, r2: 560, toplam: 1.6, hasar: hasar * 1.2 }); else if (s % 3) serit(); else daire();
            break;
        case 'erra': {
            const boy = Math.min(1_000, u + 320), hazir = b.can / b.maxCan < 0.5 ? 0.8 : 1.15;
            alan({ sekil: 2, r: 110, x2: b.x + dx * boy, z2: b.z + dz * boy, toplam: hazir, hasar: hasar * 1.4 });
            m.atil = { x1: b.x, z1: b.z, x2: b.x + dx * boy, z2: b.z + dz * boy, t: 0, hazir };
            // Canı yarıya inince iki kez üst üste
            b.saldiriT = b.can / b.maxCan < 0.5 && s % 2 === 0 ? 2.1 : el.ara * 1.1;
            break;
        }
        case 'tesup':
            m.simsek = [3, 0.1];
            b.saldiriT = el.ara + 2.6;
            break;
        case 'enkidu': {
            const yasayan = m.suru?.some(id => w.dusmanlar.some(d => d.id === id && !d.olu));
            if (!yasayan && s % 4 === 0) { m.suru = el.cagir(3); w.olaylar.push(['s', `${w.bossAd} sürüsünü çağırdı: önce onları indir`]); }
            else if (s % 2) serit(); else daire();
            break;
        }
    }
}
