// Prosedürel YILDIZ SİSTEMİ: merkezde bir yıldız, çevresinde dönen 3-5 gezegen.
// Aynı tohum hep aynı sistemi verir; galaksi (galaksi.ts) yer adlarını ve
// gezegen sayısını buradan alır, gök katmanı (src/oyun/gok.ts) görselini.

/** XZ düzleminde nokta. */
export interface V2 { x: number; z: number; }

export type StarType = 'sari' | 'turuncu' | 'kizil_dev' | 'beyaz' | 'mavi' | 'notron' | 'karadelik';

export interface Star {
    kind: StarType;
    ad: string;
    pos: V2;
    /** Görsel yarıçap: yıldız gök katmanında çizilir, çarpışması yok. */
    radius: number;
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

export interface Planet {
    id: string;
    ad: string;
    kind: 'kayalik' | 'corak' | 'volkanik' | 'buzul' | 'okyanus' | 'gaz';
    /** Görsel yarıçap: gök katmanında çizilir, çarpışması yok. */
    radius: number;
    renk: number;
    renk2: number;
    /** 0 = halkasız; >0 ise halkanın dış yarıçapı = radius × bu. */
    halka: number;
    /** Prosedürel doku tohumu (istemci). */
    tohum: number;
    orbit: Orbit;
    pos: V2;
}

/** Sistemin gezegen bandının dış sınırı (br) ve gök katmanında nebula kaymasının ölçeği. */
export const SISTEM_YARICAPI = 18000;

// ---------------------------------------------------------------- yıldızlar

interface YildizTanim {
    kind: StarType;
    ad: string;
    /** Görsel yarıçap (gök katmanı). Çarpışması yok. */
    radius: number;
    /** Isı bölgesi (br); gezegen bantlarının iç sınırını belirler. */
    isi: number;
    renk: number;
    kor: number;
    /** Sahne ışığının rengi ve şiddeti. */
    isik: number;
    isikGuc: number;
    /** Çekiliş ağırlığı — karadelik nadir (§13 "nadiren denk gelen"). */
    agirlik: number;
}

// Gök katmanı paralaks ×0.3 ile çizilir (src/oyun/gok.ts): görünen yarıçap
// ≈ radius × 0.3.
export const YILDIZLAR: YildizTanim[] = [
    { kind: 'sari', ad: 'Sarı Cüce', radius: 2300, isi: 900, renk: 0xffd48a, kor: 0xfff6e0, isik: 0xfff0d4, isikGuc: 3.0, agirlik: 30 },
    { kind: 'turuncu', ad: 'Turuncu Cüce', radius: 2000, isi: 800, renk: 0xff9d5c, kor: 0xffe0bd, isik: 0xffd7b0, isikGuc: 2.6, agirlik: 22 },
    { kind: 'kizil_dev', ad: 'Kızıl Dev', radius: 3600, isi: 1300, renk: 0xff5a3c, kor: 0xffc9a0, isik: 0xffb08a, isikGuc: 2.8, agirlik: 16 },
    { kind: 'beyaz', ad: 'Beyaz Cüce', radius: 1250, isi: 1100, renk: 0xdfe9ff, kor: 0xffffff, isik: 0xdfe9ff, isikGuc: 3.2, agirlik: 14 },
    { kind: 'mavi', ad: 'Mavi Dev', radius: 2800, isi: 1500, renk: 0x8fc4ff, kor: 0xeaf4ff, isik: 0xcfe4ff, isikGuc: 3.6, agirlik: 10 },
    { kind: 'notron', ad: 'Nötron Yıldızı', radius: 650, isi: 1300, renk: 0xbfe6ff, kor: 0xffffff, isik: 0xa8d4ff, isikGuc: 2.4, agirlik: 5 },
    { kind: 'karadelik', ad: 'Kara Delik', radius: 1000, isi: 1400, renk: 0x2a1840, kor: 0xffb45c, isik: 0x6a4a9a, isikGuc: 1.2, agirlik: 3 },
];

// ---------------------------------------------------------------- gezegenler

interface GezegenTanim {
    kind: Planet['kind'];
    ad: string;
    /** Yarıçap aralığı. */
    boy: [number, number];
    renk: number;
    renk2: number;
    /** Halka olasılığı. */
    halkaSans: number;
}

// Görsel yarıçaplar (gök katmanı, çarpışma yok). Görünen boy ≈ ×0.3:
// kayalık ~300-400 br, gaz devi ~520-700 br.
const GEZEGENLER: GezegenTanim[] = [
    { kind: 'kayalik', ad: 'Kayalık', boy: [1000, 1300], renk: 0x9a8570, renk2: 0x5c4c3e, halkaSans: 0.06 },
    { kind: 'corak', ad: 'Çorak', boy: [950, 1250], renk: 0xb07a55, renk2: 0x6b4530, halkaSans: 0.06 },
    { kind: 'volkanik', ad: 'Volkanik', boy: [1050, 1350], renk: 0x8a3a2a, renk2: 0x2a1410, halkaSans: 0.03 },
    { kind: 'buzul', ad: 'Buzul', boy: [1050, 1400], renk: 0xbfe0ee, renk2: 0x6f9cb5, halkaSans: 0.22 },
    { kind: 'okyanus', ad: 'Okyanus', boy: [1100, 1500], renk: 0x2f7fb5, renk2: 0x11405f, halkaSans: 0.08 },
    { kind: 'gaz', ad: 'Gaz Devi', boy: [1750, 2350], renk: 0xd8a86a, renk2: 0x8a5f38, halkaSans: 0.7 },
];

const HARFLER = ['Alfa', 'Beta', 'Gama', 'Delta', 'Epsilon', 'Zeta'];

// ---------------------------------------------------------------- yörünge

/** Kepler'e yakın: dışarıdaki daha yavaş (r=5000'de ~39 dakikada bir tur). İşaret dönüş yönü. */
function orbitSpeed(radius: number, yon: number): number {
    // Teğet hız 26 br/sn'de kesilir: Kepler küçük yörüngelerde hızı patlatıyor (v = k/√r).
    const teget = Math.min(950 / Math.sqrt(radius), 26);
    return (yon * teget) / radius;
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
}

export function generateSystem(seed: number, zorlaYildiz?: StarType): StarSystem {
    const r = zarci(seed);
    // Ağırlıklı çekiliş her hâlükârda tüketilir ki tohumun geri kalanı
    // (gezegenler) yıldız seçiminden etkilenmesin.
    const cekilen = agirlikliYildiz(r);
    const yt = zorlaYildiz ? (YILDIZLAR.find(y => y.kind === zorlaYildiz) ?? cekilen) : cekilen;

    const star: Star = {
        kind: yt.kind,
        ad: yt.ad,
        radius: yt.radius,
        renk: yt.renk,
        kor: yt.kor,
        isik: yt.isik,
        isikGuc: yt.isikGuc,
        pos: { x: 0, z: 0 },
    };

    // Eski Kapı yörüngesi: artık çizilmiyor ama iç bandı o belirliyor ve evresi
    // hâlâ çekiliyor. Çekilişi atlamak galaksideki her gezegeni değiştirirdi.
    const kapiR = Math.max(3000, yt.isi * 1.6);
    r();

    // --- Gezegenler: iç bant boş (yıldız + Kapı), dış bant sistem sınırı ---
    // Gök katmanında yıldız ile en büyük gaz devi iç içe geçmesin diye iç sınır
    // yıldızın görsel yarıçapına da bakar.
    const adet = 3 + Math.floor(r() * 3);          // 3-5
    const ic = Math.max(kapiR + 2400, star.radius + 2800);
    const dis = SISTEM_YARICAPI * 0.8;
    const planets: Planet[] = [];

    for (let i = 0; i < adet; i++) {
        // Bantları eşit böl, bant içinde kaydır: gezegenler üst üste binmesin.
        const t0 = i / adet, t1 = (i + 1) / adet;
        const rad = ic + (dis - ic) * (t0 + r() * (t1 - t0) * 0.9);
        const g = sec(r, GEZEGENLER);
        const yon = r() < 0.85 ? 1 : -1;            // nadiren ters yönde dönen

        planets.push({
            id: `p${i + 1}`,
            kind: g.kind,
            ad: `${HARFLER[i]} — ${g.ad}`,
            radius: Math.round(g.boy[0] + r() * (g.boy[1] - g.boy[0])),
            renk: g.renk,
            renk2: g.renk2,
            halka: r() < g.halkaSans ? 1.6 + r() * 0.6 : 0,
            tohum: (r() * 0xffffff) >>> 0,
            orbit: { parent: 'star', radius: rad, speed: orbitSpeed(rad, yon), phase: r() * Math.PI * 2 },
            pos: { x: 0, z: 0 },
        });
    }

    return { star, planets };
}
