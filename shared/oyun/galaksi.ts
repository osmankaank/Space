// Galaksi (YENIDEN_TASARIM §17): Samanyolu biçiminde tek, ortak bir galaksi.
//
// Hiçbir sistem saklanmaz. Galaksi 500 ışık yıllık hücrelere bölünür. Bir hücrede kaç
// sistem olduğu yıldız yoğunluğundan; her sistemin yeri, yıldızı ve tohumu hücrenin
// adresinden (tamsayı karıştırma) çıkar. Aynı adres her bilgisayarda aynı sistemi verir.
// Elle yapılan sistemler (hanlar) aşağıdaki listeden gelir.
//
// Düzlem x-z, y yukarı; birim ışık yılı. Üstten bakınca (ekranda sağ +x, aşağı +z) kollar
// kullanıcının Samanyolu çizimindeki gibi döner: Kervan Yolu çubuğun sağ üst ucundan çıkar,
// çubuğun üstünden sola, aşağıdan sağa dolanıp dış uca varır.

import { YILDIZLAR } from '../sim/system';
import type { StarType } from '../sim/types';
import { zarci } from './harita';

export const GK = {
    /** Diskin kenarı (ışık yılı). */
    R: 50_000,
    /** Hücre kenarı (ışık yılı). 10×10 hücre bir sektör. */
    HUCRE: 500,
    /** Sıçrama menzili (ışık yılı). */
    SICRAMA: 1_000,
    /** Bir kolun tam ortasındaki hücrede beklenen sistem sayısı. */
    TEPE: 8,
    /** Çubuğun yönü (atan2(z, x)) ve yarı boyu, yarı eni (R'nin kesri). */
    CUBUK_ACI: -0.84,
    CUBUK_BOY: 0.27,
    CUBUK_EN: 0.065,
    /** Kolların açılma eğimi: tan 13°. */
    EGIM: Math.tan(13 * Math.PI / 180),
    /** Ana kolların (ve Kervan Yolu'nun) dış ucu (R'nin kesri). */
    KOL_SON: 0.93,
    /** Yoldan bu kadar uzakta tehlike tavana çıkar (ışık yılı). */
    YOL_UZAK: 6_000,
} as const;

export type Bolge = 'yol' | 'yabani' | 'kol' | 'cekirdek' | 'bosluk';
export const BOLGE_ADI: Record<Bolge, string> = {
    yol: 'Kervan Yolu', yabani: 'Yabani kol', kol: 'Küçük kol', cekirdek: 'Çekirdek', bosluk: 'Kollar arası',
};

export interface Sistem {
    /** Adres kodu (ör. `DK-37-12`); hanlarda adı. */
    kod: string;
    ad: string;
    x: number;
    y: number;
    z: number;
    yildiz: StarType;
    /** Sistemin içini üretmek için. */
    tohum: number;
    /** 1 (en kolay) – 5 (en zor), ondalıklı. */
    tehlike: number;
    bolge: Bolge;
    han?: { sira: number; dusmus: boolean };
}

// ---------------------------------------------------------------- kollar

/** faz: kolun r = CUBUK_BOY'daki açısı; bas-son: kolun yarıçap aralığı (R kesri); kesik: 0 sürekli, değilse parçalı. */
interface Kol { faz: number; bas: number; son: number; guc: number; kesik: number }

const R0 = GK.CUBUK_BOY, B = GK.EGIM, COS_E = Math.cos(Math.atan(GK.EGIM));
const KOLLAR: Kol[] = [
    { faz: GK.CUBUK_ACI, bas: R0, son: GK.KOL_SON, guc: 1, kesik: 0 },                 // Kervan Yolu kolu (beyaz)
    { faz: GK.CUBUK_ACI + Math.PI, bas: R0, son: GK.KOL_SON, guc: 0.95, kesik: 0 },    // yabani kol (yeşil)
    { faz: GK.CUBUK_ACI + Math.PI / 2, bas: 0.32, son: 0.98, guc: 0.45, kesik: 1 },    // küçük kollar (mavi)
    { faz: GK.CUBUK_ACI - Math.PI / 2, bas: 0.32, son: 0.98, guc: 0.45, kesik: 2 },
];

/** Kolun rk yarıçapındaki açısı. */
const kolAcisi = (k: Kol, rk: number) => k.faz - Math.log(rk / R0) / B;

let sonRk = 0;
/** Noktanın (r: R kesri, th: açı) kolun orta çizgisine uzaklığı (R kesri). En yakın noktanın yarıçapı `sonRk`'ya yazılır. */
function kolUzakligi(k: Kol, r: number, th: number): number {
    const t0 = Math.log(R0) + B * (k.faz - th), adim = 2 * Math.PI * B;
    const n0 = Math.round((Math.log(r) - t0) / adim);
    let en = Infinity;
    for (let n = n0 - 1; n <= n0 + 1; n++) {
        const rk = Math.exp(t0 + n * adim);
        if (rk < k.bas || rk > k.son) continue;
        const d = Math.abs(r - rk) * COS_E;
        if (d < en) { en = d; sonRk = rk; }
    }
    // Kolun uçlarının ötesindeki noktalar uçtaki noktaya olan uzaklıkla ölçülür.
    for (const rk of [k.bas, k.son]) {
        const a = kolAcisi(k, rk);
        const d = Math.hypot(r * Math.cos(th) - rk * Math.cos(a), r * Math.sin(th) - rk * Math.sin(a));
        if (d < en) { en = d; sonRk = rk; }
    }
    return en;
}

/** Küçük kolları parça parça yapar: kol boyunca 0-1 arası, aralarda boşluk. */
function kesik(s: number, tohum: number): number {
    const v = Math.sin(s * 2.1 + tohum * 1.7) * 0.6 + Math.sin(s * 3.7 + tohum * 4.1) * 0.4;
    return Math.min(1, Math.max(0, v * 1.6 + 0.35));
}

/** Göreli yıldız yoğunluğu: kol ortası ~1, kollar arası ~0,05-0,15, çekirdek ~2,5. */
export function yogunluk(x: number, z: number): number {
    const r = Math.max(1e-6, Math.hypot(x, z) / GK.R);
    if (r > 1) return 0;
    const th = Math.atan2(z, x);
    let p = 0.3 * Math.exp(-r / 0.45);                                   // disk tabanı
    p += 1.4 * Math.exp(-((r / 0.085) ** 2));                            // şişkinlik
    const ca = Math.cos(GK.CUBUK_ACI), sa = Math.sin(GK.CUBUK_ACI);
    const u = (x * ca + z * sa) / GK.R, v = (-x * sa + z * ca) / GK.R;
    p += 1.1 * Math.exp(-((u / GK.CUBUK_BOY) ** 4) - (v / GK.CUBUK_EN) ** 2);   // çubuk
    const w = 0.025 + 0.02 * r;                                          // kol yarı eni
    for (const k of KOLLAR) {
        const d = kolUzakligi(k, r, th), wk = k.kesik ? 0.8 * w : w;
        if (d > 3 * wk) continue;
        let g = k.guc * (1 - 0.4 * Math.min(1, (sonRk - R0) / (GK.KOL_SON - R0)));   // dışa doğru sönükleşir
        if (k.kesik) g *= kesik(Math.log(sonRk / R0) / B, k.kesik);
        p += g * Math.exp(-((d / wk) ** 2));
    }
    const dh = Math.abs(r - 0.31);                                       // çubuğu saran kısa kollar
    if (dh < 0.06) p += 0.3 * kesik(th * 1.5, 3) * Math.exp(-((dh / 0.018) ** 2));
    return p * Math.min(1, (1 - r) / 0.08);
}

// ---------------------------------------------------------------- tehlike ve bölge

/** Noktanın Kervan Yolu'na uzaklığı (ışık yılı). */
export function yolMesafesi(x: number, z: number): number {
    return kolUzakligi(KOLLAR[0], Math.max(1e-6, Math.hypot(x, z) / GK.R), Math.atan2(z, x)) * GK.R;
}

/** Tehlike = merkeze yakınlık + yoldan uzaklık (§17). Yolun dış ucu 1, yolun iç ucu ~3,7, yoldan uzak çekirdek 5. */
export function tehlike(x: number, z: number): number {
    const r = Math.hypot(x, z) / GK.R;
    const c = Math.min(1, Math.max(0, (GK.KOL_SON - r) / (GK.KOL_SON - 0.9 * R0)));
    const y = Math.min(1, yolMesafesi(x, z) / GK.YOL_UZAK);
    return Math.min(5, 1 + 2.8 * c + 2 * y);
}

export function bolgeBul(x: number, z: number): Bolge {
    const r = Math.max(1e-6, Math.hypot(x, z) / GK.R), th = Math.atan2(z, x), w = 0.025 + 0.02 * r;
    const ca = Math.cos(GK.CUBUK_ACI), sa = Math.sin(GK.CUBUK_ACI);
    const u = (x * ca + z * sa) / GK.R, v = (-x * sa + z * ca) / GK.R;
    if (r < 0.12 || (Math.abs(u) < GK.CUBUK_BOY && Math.abs(v) < GK.CUBUK_EN * 1.2)) return 'cekirdek';
    if (kolUzakligi(KOLLAR[0], r, th) < 1.3 * w) return 'yol';
    if (kolUzakligi(KOLLAR[1], r, th) < 1.3 * w) return 'yabani';
    if (kolUzakligi(KOLLAR[2], r, th) < w || kolUzakligi(KOLLAR[3], r, th) < w) return 'kol';
    return 'bosluk';
}

/** Kervan Yolu'nun dış uçtan çubuğa uzanan çizgisi (haritada çizmek için). */
export function yolNoktalari(n = 320): { x: number; z: number; r: number }[] {
    const k = KOLLAR[0];
    return Array.from({ length: n + 1 }, (_, i) => {
        const rk = k.son - (k.son - k.bas) * i / n, a = kolAcisi(k, rk);
        return { x: Math.cos(a) * rk * GK.R, z: Math.sin(a) * rk * GK.R, r: rk };
    });
}

// ---------------------------------------------------------------- adresler ve sistemler

const HARF = 'ABCDEFGHJKLMNPRSTUVYZ';
/** Bir eksendeki hücre sayısı (200); 10 hücre bir sektör, sektörler harfle yazılır. */
export const HUCRE_SAYISI = (2 * GK.R) / GK.HUCRE;

/** Tamsayı karıştırma: aynı girdi her makinede aynı 32 bitlik sayıyı verir. */
export function karis(a: number, b: number, c: number): number {
    let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35) ^ Math.imul(c + 0x27d4eb2f, 0x165667b1);
    h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d);
    h ^= h >>> 12; h = Math.imul(h, 0x297a2d39);
    h ^= h >>> 15;
    return h >>> 0;
}

export function kodYap(cx: number, cz: number, i: number): string {
    return `${HARF[Math.floor(cx / 10)]}${HARF[Math.floor(cz / 10)]}-${cx % 10}${cz % 10}-${i + 1}`;
}

const AGIRLIK_TOPLAM = YILDIZLAR.reduce((n, y) => n + y.agirlik, 0);
function yildizSec(h: number): StarType {
    let k = h % AGIRLIK_TOPLAM;
    for (const y of YILDIZLAR) { if (k < y.agirlik) return y.kind; k -= y.agirlik; }
    return 'sari';
}

/** Bir hücrenin sistemleri (cx, cz: 0-199). Aynı hücre her zaman aynı listeyi verir. */
export function hucreSistemleri(cx: number, cz: number): Sistem[] {
    const x0 = -GK.R + cx * GK.HUCRE, z0 = -GK.R + cz * GK.HUCRE;
    // shortcut: yoğunluk kayan noktayla hesaplanır; iki tarayıcı arasında 1 ulp fark sayıyı ancak
    // tam tamsayı sınırında değiştirir (olasılığı ~1e-15). Sorun çıkarsa yoğunluğu tamsayı tabloya çevir.
    const n = Math.floor(yogunluk(x0 + GK.HUCRE / 2, z0 + GK.HUCRE / 2) * GK.TEPE + karis(cx, cz, 0x5eed) / 4294967296);
    const out: Sistem[] = [];
    for (let i = 0; i < n; i++) {
        const h = karis(cx, cz, i + 1), z = zarci(h);
        const x = x0 + z() * GK.HUCRE, zz = z0 + z() * GK.HUCRE;
        const r = Math.hypot(x, zz) / GK.R;
        const sy = GK.R * (0.006 + 0.045 * Math.exp(-((r / 0.12) ** 2)));   // disk ince, çekirdek kalın
        const y = sy * Math.sqrt(-2 * Math.log(1 - z())) * Math.cos(2 * Math.PI * z());
        const kod = kodYap(cx, cz, i);
        out.push({ kod, ad: kod, x, y, z: zz, yildiz: yildizSec(karis(h, 7, 11)), tohum: karis(h, 13, 17),
            tehlike: tehlike(x, zz), bolge: bolgeBul(x, zz) });
    }
    return out;
}

let butun: Sistem[] | null = null;
/** Bütün üretilen sistemler (~55 bin, ~0,3 sn; ilk çağrıda hesaplanır). */
export function galaksi(): Sistem[] {
    if (butun) return butun;
    butun = [];
    for (let cx = 0; cx < HUCRE_SAYISI; cx++) for (let cz = 0; cz < HUCRE_SAYISI; cz++) {
        for (const s of hucreSistemleri(cx, cz)) butun.push(s);
    }
    return butun;
}

// ---------------------------------------------------------------- hanlar (elle yapılan sistemler)

/** Kervan Yolu boyunca dıştan içe; adlar gerçek kervansaraylardan. İçteki 6 han Çöküş'e düşmüş (hikâye a). */
const HAN_ADLARI = [
    'Sultanhanı', 'Ağzıkara Han', 'Alay Han', 'Sarı Han', 'Karatay Han', 'Zazadin Han', 'Horozlu Han', 'Obruk Han',
    'Kadın Han', 'Evdir Han', 'Kırkgöz Han', 'Susuz Han', 'İncir Han', 'Çardak Han', 'Akhan', 'Ertokuş Han',
    'Eğirdir Han', 'Hatun Han', 'Tuzhisar Han', 'Kesikköprü Han', 'Hekim Han', 'Ezinepazar Han', 'Cemel Han', 'Alara Han',
];
export const DUSMUS_SINIR = 0.42;

export const HANLAR: Sistem[] = HAN_ADLARI.map((ad, i) => {
    // Logaritmik sarmalda yay boyu yarıçapla doğru orantılı: eşit yarıçap adımı = eşit yol aralığı.
    const rk = GK.KOL_SON - (GK.KOL_SON - R0) * i / (HAN_ADLARI.length - 1), a = kolAcisi(KOLLAR[0], rk);
    const x = Math.cos(a) * rk * GK.R, z = Math.sin(a) * rk * GK.R;
    return { kod: ad, ad, x, y: 0, z, yildiz: i % 2 ? 'turuncu' : 'sari', tohum: karis(9001, i, 77),
        tehlike: tehlike(x, z), bolge: 'yol', han: { sira: i, dusmus: rk < DUSMUS_SINIR } };
});

/** Kod ya da han adından sistem; yoksa null. */
export function sistemBul(kod: string): Sistem | null {
    const han = HANLAR.find(h => h.kod === kod);
    if (han) return han;
    const m = /^([A-Z])([A-Z])-(\d)(\d)-(\d+)$/.exec(kod);
    if (!m) return null;
    const sx = HARF.indexOf(m[1]), sz = HARF.indexOf(m[2]);
    const cx = sx * 10 + Number(m[3]), cz = sz * 10 + Number(m[4]);
    if (sx < 0 || sz < 0 || cx >= HUCRE_SAYISI || cz >= HUCRE_SAYISI) return null;
    return hucreSistemleri(cx, cz)[Number(m[5]) - 1] ?? null;
}
