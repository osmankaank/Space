// Prosedürel YILDIZ SİSTEMİ.
//
// Harita artık boşluğa serpilmiş arketipler değil: merkezde bir yıldız, onun
// çevresinde dönen gezegenler, gezegenlerin çevresinde dönen uydular/istasyonlar
// ve yıldızın çevresinde bir kuşak. Yağma noktaları (Bed) bu gövdelere bağlı ve
// hepsi yörüngede DÖNER — konumları t'den analitik hesaplanır, durum tutmaz,
// yani sunucu ve istemci hiç senkron kaybetmez.
//
// Arketipler (archetypes.ts) korunur; artık "bu yörüngedeki şey ne tür bir
// yağma noktası" anlamına gelir.

import { ARKETIPLER, type Arketip } from './archetypes';
import { B } from './balance';
import type { Bed, Orbit, Planet, Star, StarType } from './types';
import type { V2 } from './vec';

// ---------------------------------------------------------------- yıldızlar

interface YildizTanim {
    kind: StarType;
    ad: string;
    /** Görsel yarıçap (gök katmanı). Çarpışması yok. */
    radius: number;
    /** Isı bölgesi, oyun düzleminde (br). Görsel diskten küçük: üstünden uçulur. */
    isi: number;
    /** Korona içinde saniyede gövde oranı. */
    hasar: number;
    renk: number;
    kor: number;
    /** Sahne ışığının rengi ve şiddeti. */
    isik: number;
    isikGuc: number;
    /** Çekiliş ağırlığı — karadelik nadir (§13 "nadiren denk gelen"). */
    agirlik: number;
}

// Gök katmanı paralaks ×0.3 ile çizilir (src/cokus/gok.ts): görünen yarıçap
// ≈ radius × 0.3. Sarı cüce ~700 br görünür — Kovan'ın (456 br) bir buçuk katı.
export const YILDIZLAR: YildizTanim[] = [
    { kind: 'sari', ad: 'Sarı Cüce', radius: 2300, isi: 900, hasar: 0.010, renk: 0xffd48a, kor: 0xfff6e0, isik: 0xfff0d4, isikGuc: 3.0, agirlik: 30 },
    { kind: 'turuncu', ad: 'Turuncu Cüce', radius: 2000, isi: 800, hasar: 0.008, renk: 0xff9d5c, kor: 0xffe0bd, isik: 0xffd7b0, isikGuc: 2.6, agirlik: 22 },
    { kind: 'kizil_dev', ad: 'Kızıl Dev', radius: 3600, isi: 1300, hasar: 0.016, renk: 0xff5a3c, kor: 0xffc9a0, isik: 0xffb08a, isikGuc: 2.8, agirlik: 16 },
    { kind: 'beyaz', ad: 'Beyaz Cüce', radius: 1250, isi: 1100, hasar: 0.020, renk: 0xdfe9ff, kor: 0xffffff, isik: 0xdfe9ff, isikGuc: 3.2, agirlik: 14 },
    { kind: 'mavi', ad: 'Mavi Dev', radius: 2800, isi: 1500, hasar: 0.024, renk: 0x8fc4ff, kor: 0xeaf4ff, isik: 0xcfe4ff, isikGuc: 3.6, agirlik: 10 },
    { kind: 'notron', ad: 'Nötron Yıldızı', radius: 650, isi: 1300, hasar: 0.032, renk: 0xbfe6ff, kor: 0xffffff, isik: 0xa8d4ff, isikGuc: 2.4, agirlik: 5 },
    { kind: 'karadelik', ad: 'Kara Delik', radius: 1000, isi: 1400, hasar: 0.040, renk: 0x2a1840, kor: 0xffb45c, isik: 0x6a4a9a, isikGuc: 1.2, agirlik: 3 },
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
    /** Bu tür hangi arketipi barındırır (yüzey/atmosfer yağması). */
    yuzey: string | null;
}

// Görsel yarıçaplar (gök katmanı, çarpışma yok). Görünen boy ≈ ×0.3:
// kayalık ~300-400 br, gaz devi ~520-700 br — Kovan'ın iki-üç katı.
export const GEZEGENLER: GezegenTanim[] = [
    { kind: 'kayalik', ad: 'Kayalık', boy: [1000, 1300], renk: 0x9a8570, renk2: 0x5c4c3e, halkaSans: 0.06, yuzey: 'maden' },
    { kind: 'corak', ad: 'Çorak', boy: [950, 1250], renk: 0xb07a55, renk2: 0x6b4530, halkaSans: 0.06, yuzey: 'maden' },
    { kind: 'volkanik', ad: 'Volkanik', boy: [1050, 1350], renk: 0x8a3a2a, renk2: 0x2a1410, halkaSans: 0.03, yuzey: 'maden' },
    { kind: 'buzul', ad: 'Buzul', boy: [1050, 1400], renk: 0xbfe0ee, renk2: 0x6f9cb5, halkaSans: 0.22, yuzey: 'maden' },
    { kind: 'okyanus', ad: 'Okyanus', boy: [1100, 1500], renk: 0x2f7fb5, renk2: 0x11405f, halkaSans: 0.08, yuzey: null },
    { kind: 'gaz', ad: 'Gaz Devi', boy: [1750, 2350], renk: 0xd8a86a, renk2: 0x8a5f38, halkaSans: 0.7, yuzey: 'bulut' },
];

const HARFLER = ['Alfa', 'Beta', 'Gama', 'Delta', 'Epsilon', 'Zeta'];
const SIRA = ['Birinci', 'İkinci', 'Üçüncü', 'Dördüncü', 'Beşinci', 'Altıncı'];

// ---------------------------------------------------------------- yörünge

/**
 * Kepler'e yakın: dışarıdaki daha yavaş. İşaret dönüş yönü.
 *
 * `k` değerleri, 12 dakikalık bir seferde hareketin GÖRÜNÜR ama TAKİP EDİLEBİLİR
 * olmasına göre seçildi — avcı 235 br/sn gidiyor, hiçbir gövde bunun %15'ini
 * geçmemeli, yoksa hedefi kovalamak imkânsız olur.
 */
export const K = {
    /** Gezegen: r=5000'de ~39 dakikada bir tur (seferde ~%30 yol alır). */
    GEZEGEN: 950,
    /** Gezegen yörüngesindeki uydu/istasyon: ~4 dakikada bir tur. */
    UYDU: 1100,
    /** Yüzey/atmosfer noktası: gezegenin kendi dönüşü gibi, ~5 dakika. */
    YUZEY: 400,
    /** Kapı: yıldızın çevresinde çok yavaş sürüklenir. */
    KAPI: 450,
} as const;

/**
 * Teğet hız üst sınırı. Kepler yasası küçük yörüngelerde hızı patlatıyor
 * (v = k/√r); gövdeler ayarlamaya bakılmaksızın avcının kovalayabileceği
 * hızda kalsın diye kural olarak sınırlanıyor.
 */
export const MAKS_TEGET_HIZ = 26;

export function orbitSpeed(radius: number, yon: number, k: number = K.GEZEGEN): number {
    const teget = Math.min(k / Math.sqrt(radius), MAKS_TEGET_HIZ);
    return (yon * teget) / radius;
}

export function orbitPos(o: Orbit, parentPos: V2, t: number): V2 {
    const a = o.phase + o.speed * t;
    return {
        x: parentPos.x + Math.sin(a) * o.radius,
        z: parentPos.z + Math.cos(a) * o.radius,
    };
}

// ---------------------------------------------------------------- üretici

export function rng(seed: number): () => number {
    let a = seed >>> 0;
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
    beds: Bed[];
    /** Kapı'nın yıldız çevresindeki yörüngesi. */
    gateOrbit: Orbit;
}

export function generateSystem(seed: number, zorlaYildiz?: StarType): StarSystem {
    const r = rng(seed);
    // Ağırlıklı çekiliş her hâlükârda tüketilir ki tohumun geri kalanı
    // (gezegenler, yataklar) yıldız seçiminden etkilenmesin.
    const cekilen = agirlikliYildiz(r);
    const yt = zorlaYildiz ? (YILDIZLAR.find(y => y.kind === zorlaYildiz) ?? cekilen) : cekilen;

    const star: Star = {
        kind: yt.kind,
        ad: yt.ad,
        radius: yt.radius,
        heatRadius: yt.isi,
        heatDps: yt.hasar,
        renk: yt.renk,
        kor: yt.kor,
        isik: yt.isik,
        isikGuc: yt.isikGuc,
        pos: { x: 0, z: 0 },
    };

    // Kapı yıldızın hemen dışında, ısının güvenli tarafında (§5.1: merkezde).
    const kapiR = Math.max(3000, star.heatRadius * 1.6);
    const gateOrbit: Orbit = {
        parent: 'star',
        radius: kapiR,
        speed: orbitSpeed(kapiR, 1, K.KAPI),
        phase: r() * Math.PI * 2,
    };

    // --- Gezegenler: iç bant boş (yıldız + Kapı), dış bant sistem sınırı ---
    // Gök katmanında yıldız ile en büyük gaz devi iç içe geçmesin diye iç sınır
    // yıldızın görsel yarıçapına da bakar.
    const adet = 3 + Math.floor(r() * 3);          // 3-5
    const ic = Math.max(kapiR + 2400, star.radius + 2800);
    const dis = B.SISTEM_YARICAPI * 0.8;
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

    // --- Yağma noktaları ---
    const beds: Bed[] = [];
    const sayac: Record<string, number> = {};
    const ark = (id: string): Arketip => ARKETIPLER.find(a => a.id === id) ?? ARKETIPLER[0];

    const ekle = (a: Arketip, orbit: Orbit, adEki: string) => {
        sayac[a.id] = (sayac[a.id] ?? 0) + 1;
        const [d0, d1] = a.deger;
        const toplam = Math.round(d0 + r() * (d1 - d0));
        beds.push({
            id: `bed${beds.length + 1}`,
            kind: a.id,
            name: adEki,
            orbit,
            pos: { x: 0, z: 0 },
            remaining: toplam,
            total: toplam,
            active: 0,
            danger: 0,
            lost: false,
        });
    };

    // 1) Gezegen yüzeyi / atmosferi
    for (const p of planets) {
        const g = GEZEGENLER.find(x => x.kind === p.kind)!;
        if (!g.yuzey) continue;
        if (r() > 0.88) continue;                   // her gezegende olmasın
        const a = ark(g.yuzey);
        // Yüzey yatağı gezegenin DİSKİNİN ÜSTÜNDE döner: altında gezegen akar.
        const rad = p.radius * (0.55 + r() * 0.2);
        ekle(a, { parent: p.id, radius: rad, speed: orbitSpeed(rad, 1, K.YUZEY), phase: r() * Math.PI * 2 },
            g.yuzey === 'bulut' ? `${p.ad.split(' — ')[0]} Yakıt Kuşağı` : `${p.ad.split(' — ')[0]} Madeni`);
    }

    // 2) Gezegen yörüngesinde uydu / istasyon / enkaz
    const yorungeDesteği = ['maden', 'istasyon', 'batik', 'enkaz'];
    for (const p of planets) {
        if (r() > 0.80) continue;
        const a = ark(sec(r, yorungeDesteği));
        // Uydu/istasyon diskin hemen dışında: gezegenin kıyısında görünür.
        const rad = p.radius * (1.3 + r() * 0.5);
        const isim = a.id === 'istasyon' ? 'İstasyonu'
            : a.id === 'maden' ? 'Uydusu'
            : a.id === 'batik' ? 'Batığı' : 'Enkazı';
        ekle(a, { parent: p.id, radius: rad, speed: orbitSpeed(rad, r() < 0.8 ? 1 : -1, K.UYDU), phase: r() * Math.PI * 2 },
            `${p.ad.split(' — ')[0]} ${isim}`);
    }

    // 3) Yıldız çevresindeki kuşak: asteroit / batık
    const kusakAdet = 2 + Math.floor(r() * 2);
    for (let i = 0; i < kusakAdet; i++) {
        const a = ark(r() < 0.55 ? 'maden' : 'batik');
        const rad = ic + (dis - ic) * (0.25 + r() * 0.55);
        // Sıra numarası şart: iki kuşak batığı aynı adı alırsa mürettebat
        // "hangi batık?" diye soramaz (§14).
        const n = (sayac[a.id] ?? 0) + 1;
        const sira = SIRA[n - 1] ?? `${n}.`;
        ekle(a, { parent: 'star', radius: rad, speed: orbitSpeed(rad, 1), phase: r() * Math.PI * 2 },
            a.id === 'maden' ? `${sira} Asteroit` : `${sira} Kuşak Batığı`);
    }

    // 4) Derin Yatak: en dış gezegenin yörüngesinde, sistemin kenarında
    if (r() < 0.8) {
        const dış = planets[planets.length - 1];
        const rad = dış.radius * (1.9 + r() * 0.5);
        ekle(ark('derin'), { parent: dış.id, radius: rad, speed: orbitSpeed(rad, -1, K.UYDU), phase: r() * Math.PI * 2 },
            `${dış.ad.split(' — ')[0]} Derin Yatağı`);
    }

    // En az bir Maden garantisi: sistem onarım kaynağı olmadan kalmasın.
    if (!beds.some(b => b.kind === 'maden')) {
        const rad = ic + (dis - ic) * 0.4;
        ekle(ark('maden'), { parent: 'star', radius: rad, speed: orbitSpeed(rad, 1), phase: r() * Math.PI * 2 },
            'Birinci Asteroit');
    }

    // GDD §17: sefer başına 5-6 yatak. Aday havuzu daha kalabalık üretiliyor ki
    // her sistem farklı bir karışım çıkarsın; fazlası burada eleniyor. Bir Maden
    // ve varsa Derin Yatak korunur — biri onarım, diğeri gecenin büyük kararı.
    const hedef = 5 + (r() < 0.5 ? 0 : 1);
    while (beds.length > hedef) {
        const madenSayisi = beds.filter(b => b.kind === 'maden').length;
        const atilabilir = beds
            .map((b, i) => ({ b, i }))
            .filter(({ b }) => b.kind !== 'derin' && !(b.kind === 'maden' && madenSayisi <= 1));
        if (!atilabilir.length) break;
        beds.splice(atilabilir[Math.floor(r() * atilabilir.length)].i, 1);
    }
    beds.forEach((b, i) => { b.id = `bed${i + 1}`; });

    return { star, planets, beds, gateOrbit };
}

/**
 * Gezegen, yatak ve Kapı konumlarını t anına göre tazeler.
 *
 * Yağmalayan avcı yatakla BİRLİKTE taşınır: yatak yörüngede kaydığı için
 * aksi hâlde birkaç saniyede menzil dışında kalıyor ve dönen bir gövdeyi
 * yağmalamak imkânsız oluyordu. Kayaya kenetlenmiş sayılırsın.
 */
export function stepOrbits(w: {
    t: number; star: Star; planets: Planet[]; beds: Bed[];
    gate: { orbit: Orbit; pos: V2 };
    fighters: Record<string, { pos: V2; salvaging: string | null }>;
}, t: number): void {
    const { star, planets, beds } = w;

    for (const p of planets) {
        const np = orbitPos(p.orbit, star.pos, t);
        p.pos.x = np.x;
        p.pos.z = np.z;
    }

    const bul = (id: string): V2 =>
        id === 'star' ? star.pos : (planets.find(p => p.id === id)?.pos ?? star.pos);

    for (const b of beds) {
        const np = orbitPos(b.orbit, bul(b.orbit.parent), t);
        const dx = np.x - b.pos.x;
        const dz = np.z - b.pos.z;
        b.pos.x = np.x;
        b.pos.z = np.z;

        for (const f of Object.values(w.fighters)) {
            if (f.salvaging !== b.id) continue;
            f.pos.x += dx;
            f.pos.z += dz;
        }
    }

    const g = orbitPos(w.gate.orbit, star.pos, t);
    w.gate.pos.x = g.x;
    w.gate.pos.z = g.z;
}
