// Uçuş: gök cisimlerinin hız tavanı, ortak adım ve hız ölçekleri. Sunucu 20 Hz, istemci tahmini 60–144 Hz koşar;
// ikisi de aynı küçük adımı attığı için aynı yere varır. Three.js yok.
//   - İtki (Shift) basılıyken hız katlanarak artar, bırakınca yarılanarak iner.
//   - Gök cismi hızı kilitlemez, tavanını indirir: tavan uzaklıkla düz açılır. Seçili hedef de aynı biçimde frenler.

import { yildizKodu, type Sistem } from './galaksi';
import { halkaOzellikleri } from './halka';
import type { Kayit } from './kayit';
import { SISTEM_YARICAPI, type StarSystem } from './sistem';
import { SC, type ScPoi } from './supercruise';

export const UC = {
    /** 1c (br/sn): hilal burada belirir. */
    ISIK: 2_000,
    /** En yüksek hız: 12c. */
    V_MAX: 24_000,
    /** Gök cisminin dibinde itkinin tavanı, normal hızın katı. */
    KUYU: 2.2,
    /** Peşinde düşman varken Shift işlemez (evren.ts itkiyi siler); bar topu normal hızda durur. */
    KAVGA: 1,
    /** Uzaklaşılan her br'nin tavana kattığı hız (1/sn): gök cisminde ve seçili hedefte. */
    EGIM: 1.6,
    HEDEF_EGIM: 1.8,
    /** Hızın ikiye katlandığı ve bırakınca yarılandığı süre (sn). */
    IKIYE: 0.75,
    YARIYA: 0.28,
    ADIM: 1 / 120,
    /** Hızlı uçuşta dönüş (rad/sn). */
    DONUS: 2.8,
    /** Seyir, yolundaki gök cisminin bu kadar açığından geçer (br). */
    PAY: 9_000,
    /** Bırakılan gemi normal hıza inince bu kadar sn süzülür. */
    SUZUL: 2,
    /** Hikâye yerinin çevresi gök cismi gibi yavaşlatır. */
    HIKAYE_R: 2_000,
} as const;

export interface Nokta { x: number; z: number }

/** Hız tavanını indiren yer. `ic`: içine girilmeyen yarıçap (yalnız yıldız). */
export interface Kuyu extends Nokta { r: number; kod: string; ic?: number }

export interface UcusGemi extends Nokta {
    yon: number;
    scYon: number;
    hiz: number;
    vx: number;
    vz: number;
    /** 0..1: gök cisminin tutuşu (hilalin biçimi için). */
    cekim: number;
    olu: boolean;
    hizCarpani: number;
    /** İtki: 0 ya da 1. */
    scGaz: number;
    /** 1: itki kendiliğinden sürer, seçili hedefe döner, varınca kapanır. */
    seyir: 0 | 1;
    /** Tuşlarla verilen yön (birim vektör). */
    surus: Nokta | null;
    hedef: Nokta | null;
    yapi: { hiz: number; ivme?: number; donus?: number };
}

export interface UcusOrtam {
    /** Takılı Halka'nın hız çarpanı ve çekim direnci (ucusCarpani). */
    scHiz: number;
    direnc: number;
    kavga: boolean;
    /** Seçili yer ve önünde durulacak yarıçap (varisR). */
    hedef: (Nokta & { r: number }) | null;
    /** Saldırırken burnun döndüğü nokta. */
    bak: Nokta | null;
}

export interface Tavan {
    v: number;
    /** Hızı tutan: gök cismi, seçili hedef, kavga; null: açık uzay. */
    neden: 'kuyu' | 'hedef' | 'kavga' | null;
    /** `neden` 'kuyu' ise yerin kodu. */
    kod: string | null;
}

const hipot = Math.hypot;
const PI2 = Math.PI * 2;

const dondur = (a: number, b: number, adim: number): number => {
    let d = (b - a) % PI2;
    if (d > Math.PI) d -= PI2;
    if (d < -Math.PI) d += PI2;
    return Math.abs(d) <= adim ? b : a + Math.sign(d) * adim;
};

export function kuyular(sys: StarSystem, sis: Sistem, hikaye: ScPoi | null = null): Kuyu[] {
    const y = sys.star;
    const l: Kuyu[] = [{ x: y.pos.x, z: y.pos.z, r: Math.max(y.koronaR, y.exR + 1_200), kod: yildizKodu(sis), ic: y.exR + 80 }];
    sys.planets.forEach((p, i) => l.push({ x: p.pos.x, z: p.pos.z, r: Math.max(1_800, p.radius * 1.1), kod: `${sis.kod}/${i + 1}` }));
    for (const m of sys.moons) l.push({ x: m.pos.x, z: m.pos.z, r: 1_100, kod: `${sis.kod}/${m.id}` });
    if (sys.hanPos) l.push({ x: sys.hanPos.x, z: sys.hanPos.z, r: 1_100, kod: sis.kod });
    if (hikaye) l.push({ x: hikaye.x, z: hikaye.z, r: UC.HIKAYE_R, kod: hikaye.kod });
    return l;
}

/** Bulunulan yerde itkiyle çıkılabilen en yüksek hız ve onu tutan. `normal`: motorun hızı. */
export function hizTavani(kl: readonly Kuyu[], g: Nokta, normal: number, o: UcusOrtam): Tavan {
    if (o.kavga) return { v: normal * UC.KAVGA, neden: 'kavga', kod: null };
    const en: Tavan = { v: UC.V_MAX * o.scHiz, neden: null, kod: null };
    const egim = UC.EGIM * o.scHiz * (1 + o.direnc);
    for (const k of kl) {
        const v = normal * UC.KUYU + Math.max(0, hipot(g.x - k.x, g.z - k.z) - k.r) * egim;
        if (v < en.v) { en.v = v; en.neden = 'kuyu'; en.kod = k.kod; }
    }
    if (o.hedef) {
        const v = normal + Math.max(0, hipot(g.x - o.hedef.x, g.z - o.hedef.z) - o.hedef.r) * UC.HEDEF_EGIM * o.scHiz;
        if (v < en.v) { en.v = v; en.neden = 'hedef'; en.kod = null; }
    }
    return en;
}

/** Hedefe düz hat; yolunda gök cismi varsa hiçbir cismin payına girmeyen, düz hatta en yakın teğet. */
export function seyirYonu(kl: readonly Kuyu[], a: Nokta, b: Nokta): number {
    const L = hipot(b.x - a.x, b.z - a.z) || 1, duz = Math.atan2(b.x - a.x, b.z - a.z);
    // Hedef kuyunun içindeyse pay daralır; gemi paydaysa yana döner, yaklaşmaz
    const pay = (k: Kuyu, d: number) => Math.min(k.r + UC.PAY, hipot(b.x - k.x, b.z - k.z) * 0.9, d);
    const acik = (yon: number) => {
        const sx = Math.sin(yon), sz = Math.cos(yon);
        return kl.every(k => {
            const ax = k.x - a.x, az = k.z - a.z, boy = ax * sx + az * sz;
            return boy <= 0 || boy >= L || Math.abs(ax * sz - az * sx) >= pay(k, hipot(ax, az)) - 1;
        });
    };
    if (acik(duz)) return duz;
    let en = duz, fark = Infinity;
    for (const k of kl) {
        const ax = k.x - a.x, az = k.z - a.z, d = hipot(ax, az);
        if (d < 1) continue;
        const t = Math.atan2(ax, az), s = Math.asin(Math.min(1, pay(k, d) / d));
        for (const y of [t - s, t + s]) {
            const f = Math.abs(Math.atan2(Math.sin(y - duz), Math.cos(y - duz)));
            if (f < fark && acik(y)) { fark = f; en = y; }
        }
    }
    return en;   // hiçbir yön açık değilse düz git: tavan zaten frenler
}

export function ucusAdimi(kl: readonly Kuyu[], g: UcusGemi, dt: number, o: UcusOrtam): Tavan {
    const n = Math.max(1, Math.ceil(dt / UC.ADIM - 1e-9));
    let t = adim(kl, g, dt / n, o);
    for (let i = 1; i < n; i++) t = adim(kl, g, dt / n, o);
    return t;
}

function adim(kl: readonly Kuyu[], g: UcusGemi, dt: number, o: UcusOrtam): Tavan {
    const normal = g.yapi.hiz * g.hizCarpani, ivme = g.yapi.ivme ?? 6, donus = g.yapi.donus ?? 8;
    const t = hizTavani(kl, g, normal, o);
    g.cekim = t.neden === 'kuyu' ? 1 - t.v / (UC.V_MAX * o.scHiz) : 0;
    if (g.olu) { g.hiz = g.vx = g.vz = g.scGaz = 0; g.seyir = 0; return t; }
    // Dışarıdan `hiz = 0` yazılan gemi (çapa, sıçrama, ışınlanma) eski hızıyla kaymasın.
    if (g.hiz === 0) g.vx = g.vz = 0;
    if (g.seyir && o.hedef && hipot(o.hedef.x - g.x, o.hedef.z - g.z) <= o.hedef.r + 40) { g.seyir = 0; g.scGaz = 0; g.hedef = null; }
    const itki = g.scGaz > 0 && !o.kavga, tavan = itki ? t.v : normal;
    const hizli = g.hiz > SC.FTL_ESIK || (itki && tavan > SC.FTL_ESIK && g.hiz > SC.FTL_ESIK * 0.9);

    // Yön: tuşlar, tıklanan nokta, seyrin hedefi; hiçbiri yoksa itki burnun yönünde
    let yon: number | null = null, kalan = Infinity;
    if (g.surus) yon = Math.atan2(g.surus.x, g.surus.z);
    else if (g.hedef) {
        const dx = g.hedef.x - g.x, dz = g.hedef.z - g.z;
        kalan = hipot(dx, dz);
        yon = Math.atan2(dx, dz);
        if ((itki || hizli) && kalan < Math.max(80, g.hiz * 0.08)) { g.hedef = null; yon = g.scYon; kalan = Infinity; }
    } else if (g.seyir && o.hedef) yon = seyirYonu(kl, g, o.hedef);
    else if (itki) yon = g.scYon;

    if (hizli) {
        if (yon !== null) g.scYon = yon;
        g.yon = dondur(g.yon, g.scYon, UC.DONUS * dt);
        const once = g.hiz;
        g.hiz = itki && tavan > g.hiz ? Math.min(tavan, g.hiz * 2 ** (dt / UC.IKIYE)) : Math.max(tavan, g.hiz * 2 ** (-dt / UC.YARIYA));
        // Seyir 1c altına düşünce (gök cismi, varış, dışarıdan fren) biter; kuyuda başlayıp henüz 1c'ye çıkmamış seyir sürer
        if (g.seyir && once >= UC.ISIK && g.hiz < UC.ISIK) { g.seyir = 0; g.scGaz = 0; }
        const yol = (once + g.hiz) / 2 * dt, sx = Math.sin(g.yon), sz = Math.cos(g.yon);
        g.x += sx * yol;
        g.z += sz * yol;
        g.vx = sx * g.hiz;
        g.vz = sz * g.hiz;
        if (!itki && !g.surus && !g.hedef && g.hiz <= SC.FTL_ESIK) g.hedef = { x: Math.round(g.x + sx * normal * UC.SUZUL), z: Math.round(g.z + sz * normal * UC.SUZUL) };
    } else {
        // Alt-ışık: hız vektörü istenene üstel yaklaşır; tıklanan noktaya ~120 br kala yavaşlar, aşmaz
        const v = itki ? Math.min(tavan, SC.FTL_ESIK) : Math.min(normal, kalan * ivme * 0.25);
        const ix = yon === null || normal <= 0 ? 0 : Math.sin(yon) * v, iz = yon === null || normal <= 0 ? 0 : Math.cos(yon) * v;
        const a = 1 - Math.exp(-ivme * dt), ox = g.vx, oz = g.vz;
        g.vx += (ix - g.vx) * a;
        g.vz += (iz - g.vz) * a;
        g.x += (ox + g.vx) / 2 * dt;
        g.z += (oz + g.vz) / 2 * dt;
        g.hiz = hipot(g.vx, g.vz);
        if (o.bak && !itki) g.yon = dondur(g.yon, Math.atan2(o.bak.x - g.x, o.bak.z - g.z), donus * dt);
        else if (yon !== null) g.yon = dondur(g.yon, yon, donus * dt);
        if (g.hedef && g.hiz < 12 && hipot(g.hedef.x - g.x, g.hedef.z - g.z) <= 3) {
            // Varınca tam hedefe otur: sunucu ile istemci aynı noktada dursun
            g.x = g.hedef.x;
            g.z = g.hedef.z;
            g.hedef = null;
            g.vx = g.vz = g.hiz = 0;
        } else if (!g.hedef && !g.surus && !itki && g.hiz < 1) g.vx = g.vz = g.hiz = 0;
        g.scYon = itki && yon !== null ? yon : g.yon;
    }
    sinirla(kl[0], g);
    return t;
}

/** Yıldızın içine ve sistemin dışına çıkılmaz. */
function sinirla(yildiz: Kuyu | undefined, g: UcusGemi): void {
    if (yildiz?.ic) {
        const d = hipot(g.x - yildiz.x, g.z - yildiz.z) || 1;
        if (d < yildiz.ic) {
            g.x = yildiz.x + (g.x - yildiz.x) / d * yildiz.ic;
            g.z = yildiz.z + (g.z - yildiz.z) / d * yildiz.ic;
            g.hiz = Math.min(g.hiz, 240);
        }
    }
    const R = SISTEM_YARICAPI * 1.12, d = hipot(g.x, g.z);
    if (d > R) { g.x *= R / d; g.z *= R / d; }
}

/** Hedefin önünde durulacak yarıçap. */
export const varisR = (p: ScPoi): number => (p.tur === 'yildiz' ? p.exR + 2_000
    : p.tur === 'han' ? 1_500
    : p.tur === 'gezegen' ? Math.max(1_800, p.r * 1.1)
    : p.tur === 'ay' ? 1_100 : 1_000);

/** Takılı Halka'nın ve geminin uçuşa etkisi: sunucu da tahmin de buradan okur. */
export function ucusCarpani(k: Pick<Kayit, 'halkalar' | 'takiliHalkalar' | 'gemi'>): { scHiz: number; direnc: number } {
    const h = halkaOzellikleri(k.halkalar, k.takiliHalkalar);
    return { scHiz: h.scHiz, direnc: Math.min(0.65, h.cekimDirenc + (k.gemi === 2 ? 0.35 : 0)) };
}

/** `alt` hızında 0, en yüksek hızda 1, arası logaritmik: kamera, ses ve hilal bununla açılır. */
export const hizliOran = (v: number, alt: number = SC.FTL_ESIK): number =>
    Math.max(0, Math.min(1, Math.log(Math.max(v, alt) / alt) / Math.log(UC.V_MAX / alt)));

/** Hız barındaki yer (0..1): normal uçuş ~0,23, 1c ~0,59. */
export const hizOrani = (v: number): number => Math.max(0, Math.min(1, Math.log(1 + v / 60) / Math.log(1 + UC.V_MAX / 60)));

/** 1 br = 10 m: 1c altında km/sn, üstünde c. */
export function hizYaz(v: number): string {
    if (v < 5) return '0 km/sn';
    return `${(v < UC.ISIK ? v / 100 : v / UC.ISIK).toFixed(1).replace('.', ',')}${v < UC.ISIK ? ' km/sn' : 'c'}`;
}
