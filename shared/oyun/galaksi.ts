// Galaksi (TASARIM §5): Samanyolu biçiminde tek, ortak bir galaksi.
//
// Hiçbir sistem saklanmaz. Galaksi 500 ışık yıllık hücrelere bölünür. Bir hücrede kaç
// sistem olduğu yıldız yoğunluğundan; her sistemin yeri, yıldızı ve tohumu hücrenin
// adresinden (tamsayı karıştırma) çıkar. Aynı adres her bilgisayarda aynı sistemi verir.
// Elle yapılan sistemler (hanlar) aşağıdaki listeden gelir.
//
// Düzlem x-z, y yukarı; birim ışık yılı. Üstten bakınca (ekranda sağ +x, aşağı +z) kollar
// kullanıcının Samanyolu çizimindeki gibi döner: Kervan Yolu çubuğun sağ üst ucundan çıkar,
// çubuğun üstünden sola, aşağıdan sağa dolanıp dış uca varır.

import { hikayeYeri } from './hikaye';
import { SISTEM_YARICAPI, YILDIZLAR, generateSystem, zarci, type StarSystem, type StarType, type V2 } from './sistem';

/** Tek kişilik başlangıç yıldızı: Sultanhanı'na 301 ışık yılı (5 Öz), kızıl dev, iki aylı okyanus gezegeni. */
export const BASLANGIC = 'YL-28-6';

export const GK = {
    /** Diskin kenarı (ışık yılı). */
    R: 50_000,
    /** Hücre kenarı (ışık yılı). 10×10 hücre bir sektör. */
    HUCRE: 500,
    /** Sıçrama menzili (ışık yılı). */
    SICRAMA: 2_000,
    /** Bir kolun tam ortasındaki hücrede beklenen sistem sayısı. */
    TEPE: 10,
    /** Çubuğun yönü (atan2(z, x)) ve yarı boyu, yarı eni (R'nin kesri). */
    CUBUK_ACI: -0.84,
    CUBUK_BOY: 0.27,
    CUBUK_EN: 0.065,
    /** Kolların açılma eğimi: tan 13°. */
    EGIM: Math.tan(13 * Math.PI / 180),
    /** Ana kolların (ve Kervan Yolu'nun) dış ucu (R'nin kesri). */
    KOL_SON: 0.93,
    /** Yoldan bu kadar uzakta tehlike ve ganimet tavana çıkar (ışık yılı). */
    YOL_UZAK: 6_000,
    /** Yakıt deposu (Öz): her 100 ışık yılı 1,5 yakıt (min 2). */
    DEPO: 100,
    /** Yıldız koronasında saniyede dolan Öz (aşırı yavaş son çare). */
    YAKIT_DOLUM: 0.06,
    /** Yıldızdan Öz toplarken her bu kadar sn'de yaratıklar sezer, bir grup gelir. */
    YAKIT_SEZME: 20,
    /** Handa Öz birim fiyatı (Kredi); hanın seviyesiyle Kredi kazancı gibi artar. */
    YAKIT_FIYAT: 1.5,
} as const;

export type Bolge = 'yol' | 'yabani' | 'kol' | 'cekirdek' | 'bosluk';
export const BOLGE_ADI: Record<Bolge, string> = {
    yol: 'Sarmal', yabani: 'Yabani kol', kol: 'Küçük kol', cekirdek: 'Çekirdek', bosluk: 'Kollar arası',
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

/** Tamsayı karıştırma: aynı girdi her makinede aynı 32 bitlik sayıyı verir. */
export function karis(a: number, b: number, c: number): number {
    let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35) ^ Math.imul(c + 0x27d4eb2f, 0x165667b1);
    h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d);
    h ^= h >>> 12; h = Math.imul(h, 0x297a2d39);
    h ^= h >>> 15;
    return h >>> 0;
}

// ---------------------------------------------------------------- gürültü

const yumusak = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** 0-1 arası pürüzsüz değer gürültüsü. Yalnız tamsayı karıştırma ve dört işlem: her makinede aynı. */
function gurultu(x: number, z: number, olcek: number, tohum: number): number {
    const u = x / olcek, v = z / olcek, i = Math.floor(u), j = Math.floor(v);
    const fu = yumusak(0, 1, u - i), fv = yumusak(0, 1, v - j);
    const a = karis(i, j, tohum), b = karis(i + 1, j, tohum), c = karis(i, j + 1, tohum), d = karis(i + 1, j + 1, tohum);
    const ust = a + (b - a) * fu, alt = c + (d - c) * fu;
    return (ust + (alt - ust) * fv) / 4294967296;
}

/** Galaksinin öbekleri (0-1): iri yıldız bulutlarından ince saçaklara dört kat gürültü. */
export function obek(x: number, z: number): number {
    return 0.5 * gurultu(x, z, 9000, 11) + 0.25 * gurultu(x, z, 4200, 12) + 0.15 * gurultu(x, z, 2000, 13) + 0.1 * gurultu(x, z, 1000, 14);
}

/** Dış diskin S biçimli bükülmesi (Samanyolu'nda da var): galaksi tabak gibi düz durmasın. */
export function bukulme(x: number, z: number): number {
    const r = Math.hypot(x, z) / GK.R;
    return r < 0.5 ? 0 : GK.R * 0.035 * ((r - 0.5) / 0.5) ** 2 * Math.sin(Math.atan2(z, x) - 0.6);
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

/** Kolun yarı eni (R kesri): dışa doğru genişler. */
export const kolEni = (r: number) => 0.025 + 0.02 * r;

/** Kolun rk yarıçapındaki açısı. */
const kolAcisi = (k: Kol, rk: number) => k.faz - Math.log(rk / R0) / B;

/** Kolun (0 Kervan Yolu kolu, 1 yabani kol) rk yarıçapındaki orta noktası; kayma: yarıçapa eklenen (R kesri). Işık yılı. */
export function kolNoktasi(k: number, rk: number, kayma = 0): { x: number; z: number } {
    const a = kolAcisi(KOLLAR[k], rk);
    return { x: Math.cos(a) * (rk + kayma) * GK.R, z: Math.sin(a) * (rk + kayma) * GK.R };
}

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

/** Göreli yıldız yoğunluğu: kol ortası ~1 (öbeklerde ~1,8, kopuklarda ~0,2), kollar arası ~0,05-0,2, çekirdek ~2,5. */
export function yogunluk(x: number, z: number): number {
    const r = Math.max(1e-6, Math.hypot(x, z) / GK.R);
    if (r > 1) return 0;
    const th = Math.atan2(z, x), n = obek(x, z);
    let p = 0.2 * Math.exp(-r / 0.45) * (0.3 + 1.4 * n);                 // disk tabanı, öbek öbek
    p += 1.4 * Math.exp(-((r / 0.085) ** 2));                            // şişkinlik
    const ca = Math.cos(GK.CUBUK_ACI), sa = Math.sin(GK.CUBUK_ACI);
    const u = (x * ca + z * sa) / GK.R, v = (-x * sa + z * ca) / GK.R;
    p += 1.1 * Math.exp(-((u / GK.CUBUK_BOY) ** 4) - (v / GK.CUBUK_EN) ** 2);   // çubuk
    const w = kolEni(r), kum = 0.2 + 1.6 * yumusak(0.3, 0.7, n);       // kollar düzgün şerit değil, kopuk kopuk öbekler
    for (const k of KOLLAR) {
        const d = kolUzakligi(k, r, th), wk = k.kesik ? 0.8 * w : w;
        if (d > 3 * wk) continue;
        let g = k.guc * (1 - 0.4 * Math.min(1, (sonRk - R0) / (GK.KOL_SON - R0)));   // dışa doğru sönükleşir
        if (k.kesik) g *= kesik(Math.log(sonRk / R0) / B, k.kesik);
        p += g * kum * Math.exp(-((d / wk) ** 2));
    }
    const dh = Math.abs(r - 0.31);                                       // çubuğu saran kısa kollar
    if (dh < 0.06) p += 0.3 * kesik(th * 1.5, 3) * Math.exp(-((dh / 0.018) ** 2));
    return p * Math.min(1, (1 - r) / 0.08);
}

// ---------------------------------------------------------------- tehlike ve bölge

function parcaUzakligi(px: number, pz: number, a: { x: number; z: number }, b: { x: number; z: number }): number {
    const dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz;
    const t = L > 0 ? Math.max(0, Math.min(1, ((px - a.x) * dx + (pz - a.z) * dz) / L)) : 0;
    return Math.hypot(px - a.x - t * dx, pz - a.z - t * dz);
}

/** Noktanın Kervan Yolu'na (hanlardan geçen çizgiye) düzlemdeki uzaklığı (ışık yılı). */
export function yolMesafesi(x: number, z: number): number {
    const r = Math.hypot(x, z);
    // shortcut: yol, kolun orta çizgisinden en çok YOL_SAPMA sapar; koldan bundan da uzaksa yaklaşık değer döner
    // (tehlike orada zaten tavanda). Uzak noktalar için gerçek uzaklık gerekirse bu kestirmeyi kaldır.
    const kaba = kolUzakligi(KOLLAR[0], Math.max(1e-6, r / GK.R), Math.atan2(z, x)) * GK.R;
    if (kaba > GK.YOL_UZAK + YOL_SAPMA) return kaba;
    let en = Infinity;
    for (let i = 0; i + 1 < YOL.length; i++) {
        if (Math.abs(YOL_R[i] - r) - YOL_PARCA > en) continue;   // bu parça daha yakın olamaz
        en = Math.min(en, parcaUzakligi(x, z, YOL[i], YOL[i + 1]));
    }
    return en;
}

/** Tehlike = merkeze yakınlık + yoldan uzaklık (§5). Yolun dış ucu ~1, yolun iç ucu ~3,7, yoldan uzak çekirdek 5. */
export function tehlike(x: number, z: number, yolD = yolMesafesi(x, z)): number {
    const r = Math.hypot(x, z) / GK.R;
    const c = Math.min(1, Math.max(0, (GK.KOL_SON - r) / (GK.KOL_SON - 0.9 * R0)));
    return Math.min(5, 1 + 2.8 * c + 2 * Math.min(1, yolD / GK.YOL_UZAK));
}

export function bolgeBul(x: number, z: number, yolD = yolMesafesi(x, z)): Bolge {
    const r = Math.max(1e-6, Math.hypot(x, z) / GK.R), th = Math.atan2(z, x), w = kolEni(r);
    const ca = Math.cos(GK.CUBUK_ACI), sa = Math.sin(GK.CUBUK_ACI);
    const u = (x * ca + z * sa) / GK.R, v = (-x * sa + z * ca) / GK.R;
    if (r < 0.12 || (Math.abs(u) < GK.CUBUK_BOY && Math.abs(v) < GK.CUBUK_EN * 1.2)) return 'cekirdek';
    if (yolD < 1.3 * w * GK.R) return 'yol';
    if (kolUzakligi(KOLLAR[1], r, th) < 1.3 * w) return 'yabani';
    if (kolUzakligi(KOLLAR[2], r, th) < w || kolUzakligi(KOLLAR[3], r, th) < w) return 'kol';
    return 'bosluk';
}

// ---------------------------------------------------------------- adresler ve sistemler

const HARF = 'ABCDEFGHJKLMNPRSTUVYZ';
/** Bir eksendeki hücre sayısı (200); 10 hücre bir sektör, sektörler harfle yazılır. */
export const HUCRE_SAYISI = (2 * GK.R) / GK.HUCRE;

export function kodYap(cx: number, cz: number, i: number): string {
    return `${HARF[Math.floor(cx / 10)]}${HARF[Math.floor(cz / 10)]}-${cx % 10}${cz % 10}-${i + 1}`;
}

const AGIRLIK_TOPLAM = YILDIZLAR.reduce((n, y) => n + y.agirlik, 0);
function yildizSec(h: number): StarType {
    let k = h % AGIRLIK_TOPLAM;
    for (const y of YILDIZLAR) { if (k < y.agirlik) return y.kind; k -= y.agirlik; }
    return 'sari';
}

/**
 * Samanyolu'ndaki yaklaşık paylar (yüz yıldızda), kırmızı cüceler hariç: K 14 · G ve F 10 · beyaz cüce 5,5 · dev 0,8 · A, B, O 0,7 ·
 * nötron 0,25 · kara delik 0,08. Kalan ~%70 kırmızı cüce: uçulamaz, haritada sönük tozdur (`sonukYildizlar`).
 */
export const GERCEK_PAY: Readonly<Record<StarType, number>> = { turuncu: 14, sari: 10, beyaz: 5.5, kizil_dev: 0.8, mavi: 0.7, notron: 0.25, karadelik: 0.08 };
/** Zarlanan yıldızın sistem olarak kalma olasılığı. Yalnız çıkarılır: kalanların adresi ve içi değişmez. */
const KALMA = (() => {
    const oran = YILDIZLAR.map(y => [y.kind, GERCEK_PAY[y.kind] / y.agirlik] as const), en = Math.max(...oran.map(q => q[1]));
    return Object.fromEntries(oran.map(([k, o]) => [k, o / en])) as Record<StarType, number>;
})();
/** Hikâyenin ve ara görevlerin yıldızları hep kalır. */
const SABIT: ReadonlySet<string> = new Set([BASLANGIC, 'VN-83-2', 'VM-91-4', 'YL-39-6', 'VN-81-5', 'VM-78-3', 'VP-24-5', 'TS-32-9', 'TS-52-7', 'PT-15-4', 'NU-31-2', 'FP-97-3', 'TS-61-7', 'RS-99-8', 'PT-25-1', 'NU-40-1', 'KT-41-1', 'JS-28-6', 'KL-90-5']);

/** Bir hücrenin sistemleri (cx, cz: 0-199). Aynı hücre her zaman aynı listeyi verir. `sonuk`: çıkarılanların yeri (x, y, z) buraya eklenir. */
export function hucreSistemleri(cx: number, cz: number, sonuk?: number[]): Sistem[] {
    const x0 = -GK.R + cx * GK.HUCRE, z0 = -GK.R + cz * GK.HUCRE;
    // shortcut: yoğunluk kayan noktayla hesaplanır; iki tarayıcı arasında 1 ulp fark sayıyı ancak
    // tam tamsayı sınırında değiştirir (olasılığı ~1e-15). Sorun çıkarsa yoğunluğu tamsayı tabloya çevir.
    const n = Math.floor(yogunluk(x0 + GK.HUCRE / 2, z0 + GK.HUCRE / 2) * GK.TEPE + karis(cx, cz, 0x5eed) / 4294967296);
    const out: Sistem[] = [];
    for (let i = 0; i < n; i++) {
        const h = karis(cx, cz, i + 1), z = zarci(h);
        const x = x0 + z() * GK.HUCRE, zz = z0 + z() * GK.HUCRE;
        const r = Math.hypot(x, zz) / GK.R;
        // Disk ~600 ışık yılı, çekirdek ~3000 kalın; kalınlık da öbek öbek değişir.
        const sy = GK.R * (0.012 + 0.05 * Math.exp(-((r / 0.13) ** 2))) * (0.6 + 0.8 * obek(x + 7777, zz - 3333));
        const y = bukulme(x, zz) + sy * Math.sqrt(-2 * Math.log(1 - z())) * Math.cos(2 * Math.PI * z());
        const kod = kodYap(cx, cz, i), yildiz = yildizSec(karis(h, 7, 11));
        if (karis(h, 23, 29) / 4294967296 >= KALMA[yildiz] && !SABIT.has(kod)) { sonuk?.push(x, y, zz); continue; }
        const yd = yolMesafesi(x, zz);
        out.push({ kod, ad: kod, x, y, z: zz, yildiz, tohum: karis(h, 13, 17),
            tehlike: tehlike(x, zz, yd), bolge: bolgeBul(x, zz, yd) });
    }
    return out;
}

const butun: Sistem[] = [];
/** Kırmızı cüceler (x, y, z ardışık): yalnız haritanın uzak görünümü için. `galaksi()` bitince dolu. */
export const sonukYildizlar: number[] = [];
let sutun = 0;
/** Galaksinin üretimini en çok ~`ms` ilerletir; bittiyse true. Boşta çağrılırsa harita ilk açılışta donmaz. */
export function galaksiIlerlet(ms: number): boolean {
    const son = performance.now() + ms;
    while (sutun < HUCRE_SAYISI) {
        for (let cz = 0; cz < HUCRE_SAYISI; cz++) butun.push(...hucreSistemleri(sutun, cz, sonukYildizlar));
        sutun++;
        if (performance.now() >= son) break;
    }
    return sutun >= HUCRE_SAYISI;
}
/** Bütün üretilen sistemler (~31.800, ~0,3 sn; hazır değilse kalanı hemen hesaplanır). */
export function galaksi(): Sistem[] {
    galaksiIlerlet(Infinity);
    return butun;
}

// ---------------------------------------------------------------- hanlar ve Kervan Yolu

/** Kervan Yolu boyunca dıştan içe; adlar gerçek kervansaraylardan. İçteki 6 han Çöküş'e düşmüş (hikâye a). */
const HAN_ADLARI = [
    'Sultanhanı', 'Ağzıkara Han', 'Alay Han', 'Sarı Han', 'Karatay Han', 'Zazadin Han', 'Horozlu Han', 'Obruk Han',
    'Kadın Han', 'Evdir Han', 'Kırkgöz Han', 'Susuz Han', 'İncir Han', 'Çardak Han', 'Akhan', 'Ertokuş Han',
    'Eğirdir Han', 'Hatun Han', 'Tuzhisar Han', 'Kesikköprü Han', 'Hekim Han', 'Ezinepazar Han', 'Cemel Han', 'Alara Han',
];
/**
 * İstasyonların ekrandaki adları, aynı sırayla: kaybolmuş kentler, içeri indikçe eskiler. En içteki altısı Sümer'in ilk kentleri.
 * HAN_ADLARI kod olarak kalır: kayıtlar, hikâye ve ağ onları kullanır.
 */
const ISTASYON_ADLARI = [
    'Otrar', 'Suyab', 'Sarkel', 'Balasagun', 'Urkeş', 'Kaneş', 'Nerik', 'Zalpa',
    'Arpad', 'Terka', 'Samosat', 'Amida', 'Nisibis', 'Karkamış', 'Ugarit', 'Ekbatan',
    'Assur', 'Hatra', 'Sippar', 'Larsa', 'Nippur', 'Lagaş', 'Uruk', 'Eridu',
];
/** İlk düşmüş hanın sırası. */
export const DUSMUS_ILK = 18;

// Hanlar dizi gibi durmasın (kullanıcı, 2026-12-09): yol boyunca aralıklar ±%40, yana ±0,75 kol eni, biraz aşağı-yukarı.
const HAN_YERI = HAN_ADLARI.map((ad, i) => {
    const z = zarci(karis(9001, i, 77)), adim = (GK.KOL_SON - R0) / (HAN_ADLARI.length - 1);
    const rk = Math.min(GK.KOL_SON, Math.max(R0, GK.KOL_SON - adim * i + (z() - 0.5) * 0.8 * adim));
    const p = kolNoktasi(0, rk, (z() * 2 - 1) * 0.75 * kolEni(rk));
    return { ad, i, x: p.x, y: bukulme(p.x, p.z) + (z() - 0.5) * 800, z: p.z };
});

/** Kervan Yolu: hanlardan geçen yumuşak çizgi (dıştan içe), her iki han arası YOL_ADIM parça. */
export const YOL_ADIM = 12;
export const YOL: { x: number; y: number; z: number }[] = [];
for (let i = 0; i + 1 < HAN_YERI.length; i++) {
    const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map(k => HAN_YERI[Math.max(0, Math.min(HAN_YERI.length - 1, k))]);
    for (let k = 0; k < YOL_ADIM; k++) {
        const t = k / YOL_ADIM;   // Catmull-Rom: hanların tam üstünden geçer
        const f = (p: number, q: number, s: number, u: number) =>
            0.5 * (2 * q + (s - p) * t + (2 * p - 5 * q + 4 * s - u) * t * t + (3 * q - p - 3 * s + u) * t * t * t);
        YOL.push({ x: f(a.x, b.x, c.x, d.x), y: f(a.y, b.y, c.y, d.y), z: f(a.z, b.z, c.z, d.z) });
    }
}
{
    const son = HAN_YERI[HAN_YERI.length - 1];
    YOL.push({ x: son.x, y: son.y, z: son.z });
}
/** YOL'da Çöküş'e düşmüş kısmın başladığı nokta: son sağlam han ile ilk düşmüş hanın ortası. */
export const YOL_DUSMUS = (DUSMUS_ILK - 1) * YOL_ADIM + YOL_ADIM / 2;
const YOL_R = YOL.map(p => Math.hypot(p.x, p.z));
const YOL_PARCA = Math.max(...YOL.slice(1).map((p, i) => Math.hypot(p.x - YOL[i].x, p.z - YOL[i].z)));
const YOL_SAPMA = Math.max(...YOL.map(p => kolUzakligi(KOLLAR[0], Math.hypot(p.x, p.z) / GK.R, Math.atan2(p.z, p.x)) * GK.R)) + YOL_PARCA;

export const HANLAR: Sistem[] = HAN_YERI.map(({ ad, i, x, y, z }) => ({
    kod: ad, ad: ISTASYON_ADLARI[i], x, y, z, yildiz: i % 2 ? 'turuncu' : 'sari', tohum: karis(9001, i, 78),
    tehlike: tehlike(x, z, 0), bolge: 'yol', han: { sira: i, dusmus: i >= DUSMUS_ILK },
}));

/** Kod ya da han adından sistem; yoksa null. */
export function sistemBul(kod: string): Sistem | null {
    if (typeof kod !== 'string') return null;
    kod = sistemKodu(kod);   // yer kodu da olur (G3): `KOD/2` → KOD
    const han = HANLAR.find(h => h.kod === kod);
    if (han) return han;
    const m = /^([A-Z])([A-Z])-(\d)(\d)-(\d+)$/.exec(kod);
    if (!m) return null;
    const sx = HARF.indexOf(m[1]), sz = HARF.indexOf(m[2]);
    const cx = sx * 10 + Number(m[3]), cz = sz * 10 + Number(m[4]);
    if (sx < 0 || sz < 0 || cx >= HUCRE_SAYISI || cz >= HUCRE_SAYISI) return null;
    return hucreSistemleri(cx, cz).find(s => s.kod === kod) ?? null;
}

/** Açık (çalışan) han: yanaşılır, ölünce burada doğulur. */
export const acikHan = (s: Sistem | null, yanan: readonly string[] = []): boolean => !!s?.han && (!s.han.dusmus || yanan.includes(s.kod));

// ---------------------------------------------------------------- sıçrama ve rota (G2)

export const uzaklik = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) =>
    Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

const hucreNo = (v: number) => Math.floor((v + GK.R) / GK.HUCRE);
let dizin: Map<number, Sistem[]> | null = null;
/** Hücre → sistemler (hanlar dahil); ilk çağrıda galaksiyi üretir. */
function dizinKur(): Map<number, Sistem[]> {
    if (dizin) return dizin;
    dizin = new Map();
    for (const s of [...galaksi(), ...HANLAR]) {
        const k = hucreNo(s.x) * HUCRE_SAYISI + hucreNo(s.z);
        const a = dizin.get(k);
        if (a) a.push(s); else dizin.set(k, [s]);
    }
    return dizin;
}

/** Tehlikeden (1-…) düşman seviyesi. */
export const tehlikeSeviyesi = (t: number): number => Math.max(1, Math.round(1 + (t - 1) * 5));

/** Bir sıçramada gidilebilen sistemler; `menzil` takılı Halkanınki. */
export function komsular(s: Sistem, menzil: number = GK.SICRAMA): Sistem[] {
    const d = dizinKur(), cx = hucreNo(s.x), cz = hucreNo(s.z), n = Math.ceil(menzil / GK.HUCRE);
    const out: Sistem[] = [];
    for (let a = cx - n; a <= cx + n; a++) {
        for (let b = cz - n; b <= cz + n; b++) {
            if (a < 0 || b < 0 || a >= HUCRE_SAYISI || b >= HUCRE_SAYISI) continue;
            for (const t of d.get(a * HUCRE_SAYISI + b) ?? []) if (t !== s && uzaklik(s, t) <= menzil) out.push(t);
        }
    }
    return out;
}

/**
 * Az sıçramalı yol (eşitse kısa olanı), başı ve sonu dahil; yoksa null. Maliyet: sıçrama sayısı
 * + 0,1 × yol/menzil. Ağırlıklı A* (tahmin ×1,3): kervan yolunda en iyiden en çok 1 sıçrama
 * fazla, en uzun yolda ~60 ms (ağırlıksız ~0,5 sn sürüyordu, 2026-12-09 ölçümü).
 * `ilk`: yalnız ilk sıçramanın menzili (aşırı yüklü Halka).
 */
export function rota(a: Sistem, b: Sistem, menzil: number = GK.SICRAMA, ilk = menzil, sinir = 80_000): Sistem[] | null {
    if (a.kod === b.kod) return [a];
    // ~%1,4 sistemin hiç komşusu yok: aramadan bilinir (yoksa bütün galaksiyi tarardı).
    if (!komsular(a, ilk).length || !komsular(b, ilk).length) return null;
    const J = menzil;
    const tahmin = (s: Sistem) => { const d = uzaklik(s, b); return 1.3 * (Math.ceil(d / J - 1e-9) + 0.1 * d / J); };
    const g = new Map<string, number>([[a.kod, 0]]);
    const once = new Map<string, Sistem>();
    const kapali = new Set<string>();
    // İkili yığın: [f, sistem]
    const yigin: [number, Sistem][] = [[tahmin(a), a]];
    const ekle = (f: number, s: Sistem) => {
        yigin.push([f, s]);
        for (let i = yigin.length - 1; i > 0;) {
            const p = (i - 1) >> 1;
            if (yigin[p][0] <= yigin[i][0]) break;
            [yigin[p], yigin[i]] = [yigin[i], yigin[p]];
            i = p;
        }
    };
    const al = (): Sistem => {
        const ust = yigin[0][1], son = yigin.pop()!;
        if (yigin.length) {
            yigin[0] = son;
            for (let i = 0; ;) {
                const l = 2 * i + 1, r = l + 1;
                let k = i;
                if (l < yigin.length && yigin[l][0] < yigin[k][0]) k = l;
                if (r < yigin.length && yigin[r][0] < yigin[k][0]) k = r;
                if (k === i) break;
                [yigin[k], yigin[i]] = [yigin[i], yigin[k]];
                i = k;
            }
        }
        return ust;
    };
    while (yigin.length && sinir-- > 0) {
        const s = al();
        if (s.kod === b.kod) {
            const yol = [s];
            for (let p = once.get(s.kod); p; p = once.get(p.kod)) yol.push(p);
            return yol.reverse();
        }
        if (kapali.has(s.kod)) continue;
        kapali.add(s.kod);
        const gs = g.get(s.kod)!;
        for (const t of komsular(s, s.kod === a.kod ? ilk : menzil)) {
            if (kapali.has(t.kod)) continue;
            const yeni = gs + 1 + 0.1 * uzaklik(s, t) / J;
            if (yeni >= (g.get(t.kod) ?? Infinity)) continue;
            g.set(t.kod, yeni);
            once.set(t.kod, s);
            ekle(yeni + tahmin(t), t);
        }
    }
    return null;
}

/**
 * Rotanın ara duraklarını `uygun` sistemlerle değiştirir: sıçrama sayısı aynı kalır, her durakta en az ek yakıtlı
 * komşu seçilir. Uygunu olmayan durak yerinde kalır.
 */
export function durakSec(r: readonly Sistem[], uygun: (s: Sistem) => boolean, menzil: number = GK.SICRAMA): Sistem[] {
    const out = [...r];
    for (let i = 1; i < out.length - 1; i++) {
        if (uygun(out[i])) continue;
        const a = out[i - 1], b = out[i + 1];
        let en: Sistem | null = null, enB = Infinity;
        for (const s of komsular(a, menzil)) {
            if (s.han || out.includes(s) || uzaklik(s, b) > menzil || !uygun(s)) continue;
            const bedel = yakitBedeli(uzaklik(a, s)) + yakitBedeli(uzaklik(s, b));
            if (bedel < enB) { enB = bedel; en = s; }
        }
        if (en) out[i] = en;
    }
    return out;
}

// ---------------------------------------------------------------- sistemin içi: yerler, yakıt, ganimet (G3)

/** Yer kodu: varış yeri sistemin kendi kodu, gezegenler `KOD/1`, `KOD/2`… */
export function sistemKodu(yer: string): string { return yer.split('/')[0]; }
/** Yıldızın yer kodu: hanlı sistemde sistemin kodu istasyonundur. */
export const yildizKodu = (s: Sistem): string => (s.han ? `${s.kod}/yildiz` : s.kod);

export interface YerTanim {
    kod: string;
    /** 0: varış/han · 1..6: gezegen · 11..62: ay · 70+: kuşak · 80: yıldız korona · 90: hikâye · 95: acil. */
    sira: number;
    ad: string;
    tur: 'han' | 'yildiz' | 'gezegen' | 'ay' | 'kusak' | 'hikaye' | 'acil';
}

/** Galaksideki bir sistemin içi: sunucu, gök ve haritalar hep buradan üretir. */
export const sistemUret = (s: Sistem): StarSystem => generateSystem(s.tohum, s.yildiz, !!s.han, s.kod === HANLAR[0].kod);

/** Sistemin yerleri: han/yıldız, gezegenler, aylar ve asteroit kuşakları. Gökle aynı tohumdan. */
export function sistemYerleri(s: Sistem): YerTanim[] {
    const g = sistemUret(s);
    const out: YerTanim[] = [
        { kod: s.kod, sira: 0, ad: s.han ? s.ad : `${g.star.ad} koronası`, tur: s.han ? 'han' : 'yildiz' },
    ];
    if (s.han) out.push({ kod: `${s.kod}/yildiz`, sira: 80, ad: `${g.star.ad} koronası`, tur: 'yildiz' });
    g.planets.forEach((p, i) => {
        out.push({ kod: `${s.kod}/${i + 1}`, sira: i + 1, ad: p.ad, tur: 'gezegen' });
        p.moons.forEach((m, mi) => {
            out.push({ kod: `${s.kod}/${m.id}`, sira: (i + 1) * 10 + (mi + 1), ad: m.ad, tur: 'ay' });
        });
    });
    g.belts.forEach((b, bi) => {
        out.push({ kod: `${s.kod}/${b.id}`, sira: 70 + bi + 1, ad: b.ad, tur: 'kusak' });
    });
    return out;
}

/** Yer kodundan sistem ve yer (gezegen, ay, kuşak, yıldız korona, hikâye, acil); geçersizse null. */
export function yerCoz(kod: unknown): { sistem: Sistem; yer: YerTanim } | null {
    if (typeof kod !== 'string') return null;
    const sistem = sistemBul(kod), h = hikayeYeri(kod);
    if (!sistem) return null;
    if (h && h.sistem === sistem.kod) return { sistem, yer: { kod, sira: 90, ad: h.ad, tur: 'hikaye' } };
    const acilM = /^[^/]+\/acil_(-?\d+)_(-?\d+)$/.exec(kod);
    if (acilM) {
        const gx = Number(acilM[1]), gz = Number(acilM[2]);
        if (Number.isInteger(gx) && Number.isInteger(gz) && Math.hypot(gx * 1000, gz * 1000) <= SISTEM_YARICAPI * 1.15) {
            return { sistem, yer: { kod, sira: 95, ad: 'Derin Uzay', tur: 'acil' } };
        }
        return null;
    }
    const yer = sistemYerleri(sistem).find(y => y.kod === kod);
    return yer ? { sistem, yer } : null;
}

/** Hikâye yerinin sistem içindeki deterministik koordinatı (han/gezegenle çakışmaz). */
export function hikayeKonumu(sys: StarSystem, yerKod: string): V2 {
    let h = 0x811c9dc5;
    for (let i = 0; i < yerKod.length; i++) { h ^= yerKod.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    const z = zarci(h >>> 0);
    const p0 = sys.planets.find(p => p.id === sys.hanOrbit?.parent) ?? sys.planets[0];
    // Hanlı sistemde hanın tarafında ve hanla birlikte döner: istasyondan düz yol gezegenin kütle alanına takılmasın
    const a = sys.hanOrbit && sys.hanPos && p0 ? Math.atan2(sys.hanPos.z - p0.pos.z, sys.hanPos.x - p0.pos.x) + (z() - 0.5) * 0.6 : z() * Math.PI * 2;
    if (p0) {
        // Hanın (yoksa 1.) gezegeninden ~24.000–36.000 br uzakta: Supercruise ile 5–8 sn'lik net bir rota
        const r = (sys.hanOrbit ? 30_000 : 24_000) + z() * 12_000;
        return { x: Math.round(p0.pos.x + Math.cos(a) * r), z: Math.round(p0.pos.z + Math.sin(a) * r) };
    }
    const r = Math.min(SISTEM_YARICAPI * 0.42, Math.max(sys.star.kutleR + 14_000, 40_000 + z() * 35_000));
    return { x: Math.round(Math.cos(a) * r), z: Math.round(Math.sin(a) * r) };
}

/** Bir Hyperspace sıçramasının Öz bedeli: her 100 ışık yılı 1,5 Öz (en az 2). */
export const yakitBedeli = (ly: number) => Math.max(2, Math.ceil((ly / 100) * 1.5 - 1e-9));

/** Rotanın toplam yakıtı ve depodakinin kaç sıçramaya yettiği; yoldaki açık handa depo dolar (G3). */
export function rotaYakiti(r: readonly Sistem[], depo: number, kap: number = GK.DEPO): { gerek: number; yeter: number } {
    let gerek = 0, yeter = 0, kalan = depo;
    for (let i = 1; i < r.length; i++) {
        const b = yakitBedeli(uzaklik(r[i - 1], r[i]));
        gerek += b;
        if (yeter !== i - 1 || kalan < b) continue;
        kalan = acikHan(r[i]) ? kap : kalan - b;
        yeter = i;
    }
    return { gerek, yeter };
}

/** Ganimet zenginliği 0-1: yoldan uzaklaştıkça artar, yoksa herkes yolda kalır (§5). */
export const zenginlik = (s: Sistem) => (s.han ? 0 : Math.min(1, yolMesafesi(s.x, s.z) / GK.YOL_UZAK));
