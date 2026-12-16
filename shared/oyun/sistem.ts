// Prosedürel YILDIZ SİSTEMİ: merkezde bir yıldız, gerçek Kepler yörüngelerinde
// dönen 3-6 gezegen, gezegen başına 0-2 ay, 1-2 asteroit kuşağı ve (hanlıysa)
// han istasyonu yörüngesi. Aynı tohum hep aynı sistemi verir; Three.js YOK.

/** XZ düzleminde nokta. */
export interface V2 { x: number; z: number; }

export type StarType = 'sari' | 'turuncu' | 'kizil_dev' | 'beyaz' | 'mavi' | 'notron' | 'karadelik';
export type PlanetKind = 'kayalik' | 'corak' | 'volkanik' | 'buzul' | 'okyanus' | 'gaz';
export type MoonKind = 'kayalik' | 'buzul' | 'iyon' | 'volkanik';

export interface Star {
    kind: StarType;
    ad: string;
    pos: V2;
    /** Görsel yarıçap (gök katmanı). */
    radius: number;
    /** Supercruise dışlama yarıçapı (çarpınca acil iniş). */
    exR: number;
    /** Korona yakıt toplama yarıçapı. */
    koronaR: number;
    /** Kütleçekim çukuru yarıçapı G_i. */
    kutleR: number;
    /** Yerel savaş / korona etkileşim balonu yarıçapı. */
    localR: number;
    /** Güvenli iniş yarıçapı. */
    dropR: number;
    renk: number;
    kor: number;
    isik: number;
    isikGuc: number;
}

/** Bir gövdenin çevresinde dairesel yörünge. */
export interface Orbit {
    /** 'star' veya gezegen id'si. */
    parent: string;
    radius: number;
    /** rad/sn; işaret dönüş yönü. */
    speed: number;
    phase: number;
}

export interface Moon {
    id: string;
    parentId: string;
    ad: string;
    kind: MoonKind;
    radius: number;
    exR: number;
    kutleR: number;
    localR: number;
    dropR: number;
    renk: number;
    renk2: number;
    tohum: number;
    orbit: Orbit;
    pos: V2;
}

export interface Planet {
    id: string;
    ad: string;
    kind: PlanetKind;
    /** Görsel yarıçap. */
    radius: number;
    exR: number;
    kutleR: number;
    localR: number;
    dropR: number;
    renk: number;
    renk2: number;
    /** 0 = halkasız; >0 ise halkanın dış yarıçapı = radius × bu. */
    halka: number;
    /** Prosedürel doku tohumu (istemci). */
    tohum: number;
    orbit: Orbit;
    pos: V2;
    moons: Moon[];
}

export interface Belt {
    id: string;
    ad: string;
    icR: number;
    disR: number;
    tohum: number;
    /** Kuşağın ana iniş noktası yörüngesi. */
    orbit: Orbit;
    pos: V2;
}

/** Genişletilmiş tek-harita sistem yarıçapı (br; 1000 br = 1 ls → 260 ls). */
export const SISTEM_YARICAPI = 260_000;

// ---------------------------------------------------------------- yıldızlar

interface YildizTanim {
    kind: StarType;
    ad: string;
    radius: number;
    isi: number;
    renk: number;
    kor: number;
    isik: number;
    isikGuc: number;
    agirlik: number;
}

export const YILDIZLAR: YildizTanim[] = [
    { kind: 'sari', ad: 'Sarı Cüce', radius: 2300, isi: 900, renk: 0xffd48a, kor: 0xfff6e0, isik: 0xfff0d4, isikGuc: 3.0, agirlik: 30 },
    { kind: 'turuncu', ad: 'Turuncu Cüce', radius: 2000, isi: 800, renk: 0xff9d5c, kor: 0xffe0bd, isik: 0xffd7b0, isikGuc: 2.6, agirlik: 22 },
    { kind: 'kizil_dev', ad: 'Kızıl Dev', radius: 3600, isi: 1300, renk: 0xff5a3c, kor: 0xffc9a0, isik: 0xffb08a, isikGuc: 2.8, agirlik: 16 },
    { kind: 'beyaz', ad: 'Beyaz Cüce', radius: 1250, isi: 1100, renk: 0xdfe9ff, kor: 0xffffff, isik: 0xdfe9ff, isikGuc: 3.2, agirlik: 14 },
    { kind: 'mavi', ad: 'Mavi Dev', radius: 2800, isi: 1500, renk: 0x8fc4ff, kor: 0xeaf4ff, isik: 0xcfe4ff, isikGuc: 3.6, agirlik: 10 },
    { kind: 'notron', ad: 'Nötron Yıldızı', radius: 650, isi: 1300, renk: 0xbfe6ff, kor: 0xffffff, isik: 0xa8d4ff, isikGuc: 2.4, agirlik: 5 },
    { kind: 'karadelik', ad: 'Kara Delik', radius: 1000, isi: 1400, renk: 0x2a1840, kor: 0xffb45c, isik: 0x6a4a9a, isikGuc: 1.2, agirlik: 3 },
];

// ---------------------------------------------------------------- gezegenler ve aylar

interface GezegenTanim {
    kind: PlanetKind;
    ad: string;
    boy: [number, number];
    renk: number;
    renk2: number;
    halkaSans: number;
}

const GEZEGENLER: GezegenTanim[] = [
    { kind: 'kayalik', ad: 'Kayalık', boy: [1000, 1300], renk: 0x9a8570, renk2: 0x5c4c3e, halkaSans: 0.06 },
    { kind: 'corak', ad: 'Çorak', boy: [950, 1250], renk: 0xb07a55, renk2: 0x6b4530, halkaSans: 0.06 },
    { kind: 'volkanik', ad: 'Volkanik', boy: [1050, 1350], renk: 0x8a3a2a, renk2: 0x2a1410, halkaSans: 0.03 },
    { kind: 'buzul', ad: 'Buzul', boy: [1050, 1400], renk: 0xbfe0ee, renk2: 0x6f9cb5, halkaSans: 0.22 },
    { kind: 'okyanus', ad: 'Okyanus', boy: [1100, 1500], renk: 0x2f7fb5, renk2: 0x11405f, halkaSans: 0.08 },
    { kind: 'gaz', ad: 'Gaz Devi', boy: [1750, 2350], renk: 0xd8a86a, renk2: 0x8a5f38, halkaSans: 0.7 },
];

interface AyTanim {
    kind: MoonKind;
    ad: string;
    boy: [number, number];
    renk: number;
    renk2: number;
}

const AYLAR: AyTanim[] = [
    { kind: 'kayalik', ad: 'Kayalık Ay', boy: [320, 460], renk: 0x8a8278, renk2: 0x4b443d },
    { kind: 'buzul', ad: 'Buzul Ay', boy: [340, 480], renk: 0xb4dae8, renk2: 0x598299 },
    { kind: 'iyon', ad: 'İyon Ayı', boy: [360, 500], renk: 0x58c4d8, renk2: 0x1c4a66 },
    { kind: 'volkanik', ad: 'Volkanik Ay', boy: [330, 470], renk: 0x99422e, renk2: 0x331510 },
];

const HARFLER = ['Alfa', 'Beta', 'Gama', 'Delta', 'Epsilon', 'Zeta'];
const ROMEN = ['I', 'II', 'III'];

// ---------------------------------------------------------------- yörünge

/** Çok yavaş gerçekçi Kepler açısal hızı: yörüngeler canlı kalır, savaşları kaydırmaz (~0.9–1.8 br/sn). */
function orbitSpeed(radius: number, yon: number, tavan = 1.6): number {
    const teget = Math.min(260 / Math.sqrt(Math.max(1000, radius)), tavan);
    return (yon * teget) / Math.max(1000, radius);
}

// ---------------------------------------------------------------- üretici

/** Tohumlu sayı üreteci (mulberry32): aynı tohum hep aynı diziyi verir. */
export function zarci(tohum: number): () => number {
    let a = tohum >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const sec = <T>(r: () => number, list: T[]): T => list[Math.floor(r() * list.length) % list.length];

function agirlikliYildiz(r: () => number): YildizTanim {
    const toplam = YILDIZLAR.reduce((n, y) => n + y.agirlik, 0);
    let x = r() * toplam;
    for (const y of YILDIZLAR) {
        x -= y.agirlik;
        if (x <= 0) return y;
    }
    return YILDIZLAR[0];
}

export interface StarSystem {
    star: Star;
    planets: Planet[];
    moons: Moon[];
    belts: Belt[];
    hanOrbit: Orbit | null;
    hanPos: V2 | null;
}

/** disHan: istasyon en dış gezegenin yörüngesinde durur (Sultanhanı). Galaksideki bir sistem için galaksi.ts `sistemUret`. */
export function generateSystem(seed: number, zorlaYildiz?: StarType, hanli = false, disHan = false): StarSystem {
    const r = zarci(seed);
    const cekilen = agirlikliYildiz(r);
    const yt = zorlaYildiz ? (YILDIZLAR.find(y => y.kind === zorlaYildiz) ?? cekilen) : cekilen;

    const exR = Math.round(yt.radius * 0.85);
    const koronaR = Math.round(yt.radius * 2.2);
    const star: Star = {
        kind: yt.kind,
        ad: yt.ad,
        radius: yt.radius,
        exR,
        koronaR,
        kutleR: Math.max(13_500, Math.round(yt.radius * 3.8)),
        localR: Math.max(6_500, Math.round(yt.radius * 2.4)),
        dropR: koronaR,
        renk: yt.renk,
        kor: yt.kor,
        isik: yt.isik,
        isikGuc: yt.isikGuc,
        pos: { x: 0, z: 0 },
    };

    // Eski çekiliş uyumu
    r();

    // --- Gezegenler: 3-6 adet, 260.000 br yarıçap boyunca (araları 40.000–75.000 br) ---
    const adet = 3 + Math.floor(r() * 4);
    const ic = Math.max(32_000, star.kutleR + 18_000);
    const dis = SISTEM_YARICAPI * 0.90;
    const planets: Planet[] = [];
    const moons: Moon[] = [];

    for (let i = 0; i < adet; i++) {
        const t0 = i / adet, t1 = (i + 1) / adet;
        const rad = Math.round(ic + (dis - ic) * (t0 + 0.14 * (t1 - t0) + r() * (t1 - t0) * 0.72));
        const g = sec(r, GEZEGENLER);
        const yon = r() < 0.85 ? 1 : -1;
        const radius = Math.round((g.boy[0] + r() * (g.boy[1] - g.boy[0])) * 1.2);
        const pId = `p${i + 1}`;
        const gezegenAylar: Moon[] = [];

        // Aylar: gezegenin yerel savaş alanının hemen dışında (7.600–14.500 br) → gezegen çevresindeyken görünür!
        const aySayisi = g.kind === 'gaz' ? (1 + Math.floor(r() * 2)) : (r() < 0.4 ? 0 : r() < 0.8 ? 1 : 2);
        for (let m = 0; m < aySayisi; m++) {
            const at = sec(r, AYLAR);
            const mBoy = Math.round((at.boy[0] + r() * (at.boy[1] - at.boy[0])) * 1.15);
            const mRad = Math.round(Math.max(7_600, radius * 2.8) + m * 4_600 + r() * 2_200);
            const moon: Moon = {
                id: `${i + 1}m${m + 1}`,
                parentId: pId,
                ad: `${HARFLER[i]} ${ROMEN[m]} — ${at.ad}`,
                kind: at.kind,
                radius: mBoy,
                exR: Math.round(mBoy * 0.65),
                kutleR: Math.max(6_200, Math.round(mBoy * 9.5)),
                localR: 3_200,
                dropR: 3_200,
                renk: at.renk,
                renk2: at.renk2,
                tohum: (r() * 0xffffff) >>> 0,
                orbit: { parent: pId, radius: mRad, speed: orbitSpeed(mRad, r() < 0.8 ? 1 : -1, 1.1), phase: r() * Math.PI * 2 },
                pos: { x: 0, z: 0 },
            };
            gezegenAylar.push(moon);
            moons.push(moon);
        }

        planets.push({
            id: pId,
            kind: g.kind,
            ad: `${HARFLER[i]} — ${g.ad}`,
            radius,
            exR: Math.round(radius * 0.65),
            kutleR: Math.max(12_000, Math.round(radius * 5.2)),
            localR: 4_800,
            dropR: 4_800,
            renk: g.renk,
            renk2: g.renk2,
            halka: r() < g.halkaSans ? 1.6 + r() * 0.6 : 0,
            tohum: (r() * 0xffffff) >>> 0,
            orbit: { parent: 'star', radius: rad, speed: orbitSpeed(rad, yon, 1.6), phase: r() * Math.PI * 2 },
            pos: { x: 0, z: 0 },
            moons: gezegenAylar,
        });
    }

    // --- Asteroit Kuşakları: 1-2 adet, gezegen bantları arasında ---
    const belts: Belt[] = [];
    const kusakAdet = r() < 0.55 ? 1 : 2;
    for (let k = 0; k < kusakAdet; k++) {
        const idx = Math.min(planets.length - 1, Math.max(0, k === 0 ? 1 : planets.length - 1));
        const icR = Math.round(idx === 0 ? ic * 0.62 : (planets[idx - 1].orbit.radius + planets[idx].orbit.radius) * 0.5 - 2_600);
        const disR = icR + Math.round(5_200 + r() * 3_400);
        const midR = Math.round((icR + disR) * 0.5);
        belts.push({
            id: `b${k + 1}`,
            ad: k === 0 ? 'İç Asteroit Kuşağı' : 'Dış Asteroit Kuşağı',
            icR,
            disR,
            tohum: (r() * 0xffffff) >>> 0,
            orbit: { parent: 'star', radius: midR, speed: orbitSpeed(midR, 1, 1.0), phase: r() * Math.PI * 2 },
            pos: { x: 0, z: 0 },
        });
    }

    // --- Han İstasyonu Yörüngesi (bir gezegenin yakınında: çıkışta gezegen ve ayları anında görünür) ---
    let hanOrbit: Orbit | null = null;
    if (hanli) {
        const ana = planets[disHan ? planets.length - 1 : 0];
        if (ana) {
            const hr = Math.round(Math.max(6_800, ana.radius * 2.8));
            // Dış han gezegenin yıldıza bakan yanında: dışarıdan gelen, gezegenin yanından geçip bulur
            hanOrbit = { parent: ana.id, radius: hr, speed: orbitSpeed(hr, 1, 0.9), phase: disHan ? 3.0 : 0.7 };
        } else {
            hanOrbit = { parent: 'star', radius: 26_000, speed: orbitSpeed(26_000, 1, 1.1), phase: 0.7 };
        }
    }

    const sys: StarSystem = { star, planets, moons, belts, hanOrbit, hanPos: hanli ? { x: 0, z: 0 } : null };
    sistemKonumlari(sys, 0);
    return sys;
}

/** Deterministik Kepler yörünge konumları: sunucu ve istemci t anında birebir aynı konumu hesaplar. */
export function sistemKonumlari(sys: StarSystem, t: number): void {
    const sx = sys.star.pos.x, sz = sys.star.pos.z;
    const byId = new Map<string, V2>();
    byId.set('star', sys.star.pos);

    for (const p of sys.planets) {
        const a = p.orbit.phase + p.orbit.speed * t;
        p.pos.x = sx + Math.cos(a) * p.orbit.radius;
        p.pos.z = sz + Math.sin(a) * p.orbit.radius;
        byId.set(p.id, p.pos);
    }
    for (const m of sys.moons) {
        const parent = byId.get(m.parentId) ?? sys.star.pos;
        const a = m.orbit.phase + m.orbit.speed * t;
        m.pos.x = parent.x + Math.cos(a) * m.orbit.radius;
        m.pos.z = parent.z + Math.sin(a) * m.orbit.radius;
    }
    for (const b of sys.belts) {
        const a = b.orbit.phase + b.orbit.speed * t;
        b.pos.x = sx + Math.cos(a) * b.orbit.radius;
        b.pos.z = sz + Math.sin(a) * b.orbit.radius;
    }
    if (sys.hanOrbit && sys.hanPos) {
        const parent = byId.get(sys.hanOrbit.parent) ?? sys.star.pos;
        const a = sys.hanOrbit.phase + sys.hanOrbit.speed * t;
        sys.hanPos.x = parent.x + Math.cos(a) * sys.hanOrbit.radius;
        sys.hanPos.z = parent.z + Math.sin(a) * sys.hanOrbit.radius;
    }
}
