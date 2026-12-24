// KOPUŞ dövüş hesabı: 60 Hz, tarayıcıdan ve çizimden bağımsız, aynı tohum ve aynı girdi aynı sonucu verir.
// Gemi parçalardan oluşur. Vurulan parça patlar; kokpite bağlantısı kesilen parça sağlam kopar ve üstünden geçenin olur.

import { DAYANIM, GUC, HUCRE, tanim, type Esya, type GemiPlani, type ParcaKod } from './tanim';
import { YAN_GUC, anahtar, destekle, hucreHaritasi, komsular, kopanlar, modulYap, modullereCevir, sekil, takilacakGrup, takilacakYer, ucus, type Modul, type SilahHesap, type UcusHesap } from './izgara';

export const DT = 1 / 60;
export const ARENA_R = 330;
const DARALMA = { bas: 50, sure: 60, son: 110 } as const;
/** Duvar kapanırken her vuruş saniyede bu kadar sertleşir: 67. saniyede iki, 83. saniyede üç kat. */
const SERTLESME = 0.06;
export const SURE_TAVAN = 150;

export interface Girdi {
    /** Gidiş yönü, −1..1 (dünya ekseni). */
    yx: number; yz: number;
    /** Nişan noktası (dünya). */
    ax: number; az: number;
    ates: boolean;
    /** Basılan beceri kutuları (bit 0 = birinci). */
    beceri: number;
}
export const BOS_GIRDI: Girdi = { yx: 0, yz: 0, ax: 0, az: 0, ates: false, beceri: 0 };

/** Aynı beceriden kaç tane varsa tek tuşta toplanır; her basış hazır olan birini kullanır. */
export interface Beceri { kod: ParcaKod; renk: number; modul: Modul[]; birim: { esya: number; modul: Modul[]; bekle: number }[]; bekle: number; hazir: number; sure: number }

export interface SGemi {
    id: number; takim: number; ad: string;
    x: number; z: number; vx: number; vz: number;
    /** Burnun açısı: yön = (sin a, cos a). */
    a: number; va: number;
    m: Modul[];
    h: Map<number, Modul>;
    u: UcusHesap;
    kokpit: Modul;
    beceri: Beceri[];
    kalkan: { can: number; max: number; son: number };
    yavas: number; yavasT: number;
    atilT: number;
    carpT: number;
    girdi: Girdi;
    oncekiBeceri: number;
    olu: boolean;
    /** Kokpiti patladı: alev kokpitten uçlara yürür. Alev varmadan kesilen parça kurtulur. */
    sonuk: boolean;
    yanar: boolean;
    /** Kokpiti kaç kez fırlayabilir: gemi dağılır, pilot enkazdan yenisini toplar. */
    kacis: number;
    /** Bu ana kadar vurulamaz (fırlayan kokpit). */
    dokunulmaz: number;
    kirli: boolean;
    yaricap: number;
    sonVuran?: number;
    /** false: bu pilot kopan parça toplamaz. */
    toplar?: boolean;
    /** Işınların bu adımdaki çizgisi. */
    isin: { x1: number; z1: number; x2: number; z2: number; renk: number; vurdu: boolean; r: number }[];
}

export type MermiTip = 'mermi' | 'ray' | 'roket' | 'plazma' | 'kanca';
export interface Mermi {
    id: number; tip: MermiTip; takim: number; sahip: number; modul: number;
    x: number; z: number; vx: number; vz: number;
    r: number; hasar: number; yol: number; delme: number; alan: number; gudum: number; sekme: number;
    yakar: number; dondurur: number; iletir: number; emer: number; renk: number;
    /** Silaha bağlı destek sayısı: mermi görüntüsü büyür. */
    guc?: number;
    vurulan: number[];
    t: number;
}
export interface Dron { id: number; takim: number; sahip: number; modul: number; x: number; z: number; vx: number; vz: number; can: number; bekle: number; faz: number }
export interface Mayin { id: number; takim: number; sahip: number; x: number; z: number; vx: number; vz: number; t: number; hasar: number }
export interface Enkaz { id: number; x: number; z: number; vx: number; vz: number; a: number; va: number; m: Modul[]; ox: number; oz: number; t: number; cek: number; yaricap: number }
export interface Delik { id: number; takim: number; sahip: number; x: number; z: number; vx: number; vz: number; t: number; guc: number }
export interface Kaya { x: number; z: number; r: number; tohum: number }

export type Olay =
    | { t: 'ates'; tip: SilahHesap['tip']; g: number; x: number; z: number; a: number; renk: number; guc: number }
    | { t: 'dolum'; g: number; modul: number; sure: number }
    | { t: 'isabet'; g: number; modul: number; x: number; z: number; hasar: number; tip: string; vuran: number }
    | { t: 'patlak'; x: number; z: number; r: number; tip: string }
    | { t: 'parca'; g: number; modul: Modul; x: number; z: number; vuran: number }
    | { t: 'koptu'; g: number; enkaz: number; x: number; z: number; kodlar: ParcaKod[]; vuran: number }
    | { t: 'takildi'; g: number; enkaz: number; modul: Modul; x: number; z: number }
    | { t: 'kalkan'; g: number; x: number; z: number; hasar: number }
    | { t: 'kalkanKir'; g: number; x: number; z: number }
    | { t: 'beceri'; g: number; kod: ParcaKod; x: number; z: number; a: number }
    | { t: 'kanca'; g: number; hedef: number; x: number; z: number; kopardi: boolean }
    | { t: 'atladi'; x1: number; z1: number; x2: number; z2: number }
    | { t: 'yansidi'; x: number; z: number }
    | { t: 'carpma'; x: number; z: number; guc: number }
    | { t: 'testere'; x: number; z: number; a: number }
    | { t: 'mayin'; x: number; z: number }
    | { t: 'delik'; x: number; z: number; ne: 'acildi' | 'kapandi' }
    | { t: 'geri'; g: number; x: number; z: number; guc: number }
    | { t: 'sondu'; g: number; x: number; z: number; vuran: number; sure: number }
    | { t: 'firladi'; g: number; x: number; z: number; vuran: number }
    | { t: 'oldu'; g: number; x: number; z: number; vuran: number }
    | { t: 'bitti'; kazanan: number };

/** Dövüş ilerledikçe silahlar çoğalır; parçalar da sağlamlaşır ki dövüşün boyu korunsun. İki tarafa eşit. */
export const seviyeCan = (sev: number): number => 1 + (sev - 1) * 0.62 + (sev - 1) ** 2 * 0.03;

/** Özel dövüş yerleri: yüzen sahipsiz parçalar, her şeyi çeken güneş, iki tarafa da patlayan mayınlar. */
export type YerTur = 'mezarlik' | 'gunes' | 'mayin';
export const GUNES_R = 27;

export interface SavasKur { gemiler: { plan: GemiPlani; takim: number; kokpitCan?: number; canCarpan?: number; kacis?: number; yanar?: boolean; /** Parçalarında yazacak ad. */ sahip?: string }[]; tohum: number; kayalar?: Kaya[]; arenaR?: number; yer?: YerTur; /** Mezarlıkta yüzen sahipsiz parçalar. */ sahipsiz?: Esya[] }

const kis = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
export const aciFark = (a: number, b: number): number => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export type Rast = (() => number) & { durum(): number; kur(v: number): void };
export const rastgele = (s: number): Rast => Object.assign(() => { s |= 0; s = s + 0x6D2B79F5 | 0; let q = Math.imul(s ^ s >>> 15, 1 | s); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; }, { durum: () => s, kur: (v: number) => { s = v; } });

/** Birbirine değen parçalar aynı kümede. */
function kumele(m: Modul[]): Modul[][] {
    const h = hucreHaritasi(m), gor = new Set<Modul>(), out: Modul[][] = [];
    for (const x of m) { if (gor.has(x)) continue; const k = [x], s = [x]; gor.add(x); while (s.length) for (const q of komsular(s.pop()!, h)) if (!gor.has(q)) { gor.add(q); s.push(q); k.push(q); } out.push(k); }
    return out;
}

export class Savas {
    t = 0;
    gemiler: SGemi[] = [];
    mermiler: Mermi[] = [];
    dronlar: Dron[] = [];
    mayinlar: Mayin[] = [];
    enkazlar: Enkaz[] = [];
    delikler: Delik[] = [];
    kayalar: Kaya[];
    olay: Olay[] = [];
    kazanan = -1;
    readonly r: Rast;
    private no = 1;
    readonly yer: YerTur | null;
    private canKat: number;
    private arenaR: number;

    constructor(k: SavasKur) {
        this.r = rastgele(k.tohum);
        this.kayalar = k.kayalar ?? [];
        this.arenaR = k.arenaR ?? ARENA_R;
        this.yer = k.yer ?? null;
        this.canKat = k.gemiler[0]?.canCarpan ?? 1;
        (k.sahipsiz ?? []).forEach((e, i, l) => {
            const h = sekil(e.kod, 0), m = modulYap(5000 + i, { ...e, id: -5000 - i }, h, 0, 0, k.gemiler[0]?.canCarpan ?? 1), a = (i / l.length) * 6.283 + this.r(), d = 40 + this.r() * 70;
            m.kaynak = -1;
            this.enkazlar.push({ id: this.no++, x: Math.sin(a) * d * 1.6, z: Math.cos(a) * d * 0.7, vx: (this.r() - 0.5) * 20, vz: (this.r() - 0.5) * 20, a: this.r() * 6.283, va: (this.r() - 0.5), m: [m], ox: m.mx, oz: m.mz, t: 1, cek: -1, yaricap: 13 });
        });
        if (this.yer === 'mayin') for (let i = 0; i < 13; i++) { const a = this.r() * 6.283, d = 30 + this.r() * 220; this.mayinlar.push({ id: this.no++, takim: 2, sahip: -1, x: Math.sin(a) * d, z: Math.cos(a) * d * 0.55, vx: 0, vz: 0, t: 0, hasar: 40 * (k.gemiler[0]?.canCarpan ?? 1) }); }
        const say = [0, 0], top = [0, 1].map(t => k.gemiler.filter(g => g.takim === t).length);
        k.gemiler.forEach((g, i) => {
            const m = modullereCevir(g.plan, g.kokpitCan ?? 1), n = say[g.takim]++, yan = (n - (top[g.takim] - 1) / 2) * 110;
            for (const x of m) { x.kaynak = g.takim; if (g.sahip) x.sahip ??= g.sahip; if (g.canCarpan) { x.canMax *= g.canCarpan; x.can = x.canMax; } if (x.silah) x.bekle = 0.4 + this.r() * 0.5; }
            const yon = g.takim === 0 ? 1 : -1;   // takım 0 ekranın altında başlar (z +), yukarı bakar
            const s: SGemi = {
                id: i, takim: g.takim, ad: g.plan.ad, x: yan, z: yon * 150, vx: 0, vz: 0, a: g.takim === 0 ? Math.PI : 0, va: 0,
                m, h: hucreHaritasi(m), u: ucus(m), kokpit: m.find(x => x.kod === 'kokpit')!, beceri: [], kalkan: { can: 0, max: 0, son: -9 },
                yavas: 0, yavasT: 0, atilT: 0, carpT: 0, girdi: { ...BOS_GIRDI }, oncekiBeceri: 0, olu: false, sonuk: false, yanar: g.yanar ?? false, kacis: g.kacis ?? 0, dokunulmaz: 0, kirli: false, yaricap: 0, isin: [],
            };
            this.yenile(s);
            s.kalkan.can = s.kalkan.max;
            this.gemiler.push(s);
        });
    }

    get yaricap(): number {
        const k = kis((this.t - DARALMA.bas) / DARALMA.sure, 0, 1);
        return this.arenaR + (Math.min(DARALMA.son, this.arenaR) - this.arenaR) * k;
    }

    dunya(g: { x: number; z: number; a: number }, lx: number, lz: number): [number, number] {
        const s = Math.sin(g.a), c = Math.cos(g.a);
        return [g.x + lx * c + lz * s, g.z - lx * s + lz * c];
    }
    yerel(g: { x: number; z: number; a: number }, x: number, z: number): [number, number] {
        const s = Math.sin(g.a), c = Math.cos(g.a), dx = x - g.x, dz = z - g.z;
        return [dx * c - dz * s, dx * s + dz * c];
    }
    modulYeri(g: SGemi, m: Modul): [number, number] { return this.dunya(g, m.mx, m.mz); }

    /** Parça eklendi ya da çıktı: harita, destek, uçuş, kalkan ve beceri kutuları yeniden. */
    private yenile(g: SGemi): void {
        g.h = hucreHaritasi(g.m);
        destekle(g.m, this.canKat);
        g.u = ucus(g.m);
        g.yaricap = g.u.yaricap;
        let kal = 0;
        for (const m of g.m) if (!g.sonuk && (m.kod === 'kalkan' || m.kod === 'yutankalkan')) kal += (m.kod === 'kalkan' ? 115 : 150) * DAYANIM[m.renk] * (m.yan ? YAN_GUC : 1);
        g.kalkan.max = kal;
        g.kalkan.can = Math.min(g.kalkan.can, kal);
        const eski = g.beceri, eb = new Map(eski.flatMap(b => b.birim.map(q => [q.esya, q.bekle] as const))), grup = new Map<ParcaKod, Map<number, Modul[]>>();
        for (const m of g.m) if (tanim(m.kod).tur === 'beceri') { const k = grup.get(m.kod) ?? new Map<number, Modul[]>(); k.set(m.esya, [...(k.get(m.esya) ?? []), m]); grup.set(m.kod, k); }
        g.beceri = [...grup].map(([kod, e]) => {
            const birim = [...e].map(([esya, modul]) => ({ esya, modul, bekle: eb.get(esya) ?? 0.6 })).sort((p, q) => q.modul[0].renk - p.modul[0].renk), renk = birim[0].modul[0].renk;
            return { kod, renk, modul: birim[0].modul, birim, bekle: 0, hazir: 0, sure: tanim(kod).bekleme! / (0.8 + 0.2 * GUC[renk]) };
        });
        // Kutuların sırası dövüş boyunca yerinde kalsın: eskiler önce
        g.beceri.sort((p, q) => { const i = eski.findIndex(x => x.kod === p.kod), j = eski.findIndex(x => x.kod === q.kod); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j); });
        this.beceriSay(g);
    }
    private beceriSay(g: SGemi): void { for (const b of g.beceri) { b.hazir = b.birim.filter(q => q.bekle <= 0).length; b.bekle = b.hazir ? 0 : Math.min(...b.birim.map(q => q.bekle)); } }

    // ---------------------------------------------------------------- adım

    adim(): void {
        this.olay = [];
        if (this.kazanan >= 0) { this.enkazAdim(); this.t += DT; return; }
        this.t += DT;
        for (const g of this.gemiler) if (!g.olu) this.hareket(g);
        this.carpismalar();
        for (const g of this.gemiler) if (!g.olu && !g.sonuk) { this.beceriler(g); this.silahlar(g); }
        this.mermiAdim();
        this.dronAdim();
        this.mayinAdim();
        this.delikAdim();
        for (const g of this.gemiler) if (!g.olu) this.durumlar(g);
        this.enkazAdim();
        for (const g of this.gemiler) if (g.kirli && !g.olu) { g.kirli = false; this.ayikla(g, g.sonVuran ?? -1); }
        this.bitis();
    }

    private hareket(g: SGemi): void {
        if (g.sonuk) { const f = Math.exp(-1.1 * DT); g.vx *= f; g.vz *= f; g.va *= Math.exp(-0.5 * DT); g.x += g.vx * DT; g.z += g.vz * DT; g.a += g.va * DT; return; }
        const n = g.girdi, l = Math.hypot(n.yx, n.yz), k = l > 1 ? 1 / l : 1, yv = this.t < g.yavasT ? 1 - g.yavas : 1;
        if (this.t < g.atilT) { /* atılma sürerken hız korunur */ }
        else {
            const hiz = g.u.hiz * yv, wx = n.yx * k * hiz, wz = n.yz * k * hiz, h = l > 0.05 ? 3.1 : 1.5, e = 1 - Math.exp(-h * DT);
            g.vx += (wx - g.vx) * e;
            g.vz += (wz - g.vz) * e;
        }
        g.x += g.vx * DT; g.z += g.vz * DT;
        const hedef = Math.atan2(n.ax - g.x, n.az - g.z), f = aciFark(g.a, hedef), max = g.u.donus * yv;
        const wv = kis(f * 9, -max, max);
        g.va += (wv - g.va) * (1 - Math.exp(-14 * DT));
        g.a += g.va * DT;
        // Sınır: dışarıda gemi yanar ve içeri itilir
        const d = Math.hypot(g.x, g.z), R = this.yaricap;
        if (d > R) {
            g.vx -= (g.x / d) * 520 * DT; g.vz -= (g.z / d) * 520 * DT;
            let uz: Modul | null = null, ud = 0;
            for (const m of g.m) { const [x, z] = this.modulYeri(g, m), q = Math.hypot(x, z); if (q > ud) { ud = q; uz = m; } }
            if (uz) this.vur(g, uz, (14 + 26 * kis((this.t - DARALMA.bas) / 40, 0, 2)) * DT, uz.mx, uz.mz, 'sinir', -1, true);
        }
        if (this.yer === 'gunes') {
            // Güneş çeker; değen parça erir
            const l = d || 1, f = 150 * Math.max(0, 1 - l / this.arenaR) * DT;
            g.vx -= (g.x / l) * f; g.vz -= (g.z / l) * f;
            if (l < GUNES_R + g.yaricap) for (const m of [...g.m]) { const [x, z] = this.modulYeri(g, m); if (Math.hypot(x, z) < GUNES_R + 9) this.vur(g, m, m.canMax * 0.55 * DT, x, z, 'gunes', -1, true); if (g.olu || g.sonuk) return; }
        }
        for (const b of g.beceri) for (const q of b.birim) q.bekle = Math.max(0, q.bekle - DT);
        this.beceriSay(g);
    }

    // ---------------------------------------------------------------- silahlar

    private namlu(g: SGemi, m: Modul): [number, number, number] {
        const uc = Math.max(...m.hucre.map(h => h[1])) * HUCRE + HUCRE / 2;
        const [x, z] = this.dunya(g, m.mx, uc);
        const f = kis(aciFark(g.a, Math.atan2(g.girdi.ax - x, g.girdi.az - z)), -0.2, 0.2);
        return [x, z, g.a + f];
    }

    private silahlar(g: SGemi): void {
        g.isin = [];
        for (const m of g.m) {
            const s = m.silah;
            if (!s) continue;
            m.bekle -= DT;
            if (this.t < m.sus) { m.dolum = 0; continue; }
            if (s.tip === 'testere') { this.testere(g, m, s); continue; }
            if (s.tip === 'dron') { this.dronYuva(g, m, s); continue; }
            if (s.tip === 'isin') { if (g.girdi.ates) this.isinAt(g, m, s); continue; }
            if (m.ikizN > 0 && (m.ikizT -= DT) <= 0) { m.ikizN--; m.ikizT = 0.11; const b = m.bekle; this.atesle(g, m, s, true); m.bekle = b; }
            if (m.kod === 'kasirga') m.sicak = Math.max(0, Math.min(1, m.sicak + (g.girdi.ates ? DT / 1.7 : -DT / 0.9)));
            if (m.dolum > 0) {
                m.dolum -= DT;
                if (m.dolum <= 0) this.atesle(g, m, s);
            } else if (g.girdi.ates && m.bekle <= 0) {
                if (s.dolum > 0) { m.dolum = s.dolum; m.bekle = s.ara + s.dolum; this.olay.push({ t: 'dolum', g: g.id, modul: m.id, sure: s.dolum }); }
                else this.atesle(g, m, s);
            }
        }
    }

    private atesle(g: SGemi, m: Modul, s: SilahHesap, ikiz = false): void {
        if (!ikiz) { m.ikizN = s.ikiz; m.ikizT = Math.min(0.12, s.ara * 0.5); }
        if (!s.dolum) m.bekle = s.ara * (0.96 + this.r() * 0.08) * (m.kod === 'kasirga' ? 1 + (1 - m.sicak) ** 2 * 5 : 1);
        const [x, z, a] = this.namlu(g, m);
        for (let i = 0; i < s.adet; i++) {
            const pay = s.adet > 1 ? i / (s.adet - 1) - 0.5 : 0, a2 = a + pay * s.sacilma + (s.adet > 4 ? (this.r() - 0.5) * 0.09 : (this.r() - 0.5) * (m.kod === 'kasirga' ? 0.07 : 0.012));
            const hiz = s.hiz * (s.adet > 4 ? 0.88 + this.r() * 0.24 : 1);
            this.mermiler.push({
                id: this.no++, tip: s.tip as MermiTip, takim: g.takim, sahip: g.id, modul: m.id, x, z,
                vx: Math.sin(a2) * hiz + g.vx * 0.25, vz: Math.cos(a2) * hiz + g.vz * 0.25,
                r: s.r, hasar: s.hasar, yol: s.menzil, delme: s.delme, alan: s.alan, gudum: s.gudum, sekme: s.sekme,
                yakar: s.yakar, dondurur: s.dondurur, iletir: s.iletir, emer: s.emer, renk: m.renk, guc: s.destekler.length + (s.ucta ? 1 : 0), vurulan: [], t: 0,
            });
        }
        const tep = s.tepme / Math.max(6, g.u.kutle) * (m.yan ? 0.5 : 1) * 3;
        g.vx -= Math.sin(a) * tep; g.vz -= Math.cos(a) * tep;
        this.olay.push({ t: 'ates', tip: s.tip, g: g.id, x, z, a, renk: m.renk, guc: GUC[m.renk] * (m.yan ? 0.7 : 1) });
    }

    private isinAt(g: SGemi, m: Modul, s: SilahHesap): void {
        const [x, z, a] = this.namlu(g, m), sx = Math.sin(a), sz = Math.cos(a);
        let l = 0, delme = s.delme, vurdu = false, ex = x, ez = z;
        const gor: number[] = [];
        dis: for (l = 0; l < s.menzil; l += 4) {
            ex = x + sx * l; ez = z + sz * l;
            for (const k of this.kayalar) if ((ex - k.x) ** 2 + (ez - k.z) ** 2 < k.r * k.r) break dis;
            for (const h of this.gemiler) {
                if (h.takim === g.takim || h.olu) continue;
                const d2 = (ex - h.x) ** 2 + (ez - h.z) ** 2;
                if (d2 > (h.yaricap + 8) ** 2) continue;
                if (h.kalkan.can > 0) { this.kalkanVur(h, s.hasar * DT, ex, ez); vurdu = true; break dis; }
                const [lx, lz] = this.yerel(h, ex, ez), v = h.h.get(anahtar(Math.round(lx / HUCRE), Math.round(lz / HUCRE)));
                if (!v || gor.includes(v.id)) continue;
                gor.push(v.id);
                vurdu = true;
                this.etki(h, v, s.hasar * DT, ex, ez, 'isin', g, m, s, DT / 0.25);
                if (delme-- <= 0) break dis;
            }
        }
        g.isin.push({ x1: x, z1: z, x2: ex, z2: ez, renk: m.renk, vurdu, r: s.r });
    }

    private testere(g: SGemi, m: Modul, s: SilahHesap): void {
        const [x, z] = this.modulYeri(g, m), R = s.menzil * (s.r / 2);
        for (const h of this.gemiler) {
            if (h.takim === g.takim || h.olu || Math.hypot(h.x - x, h.z - z) > h.yaricap + R + 10) continue;
            if (h.kalkan.can > 0) { if (Math.hypot(h.x - x, h.z - z) < h.yaricap + 6 + R * 0.6) { this.kalkanVur(h, s.hasar * DT, x, z); } continue; }
            const yakin = h.m.map(v => { let d = 1e9; for (const [a, b] of v.hucre) { const [cx, cz] = this.dunya(h, a * HUCRE, b * HUCRE); d = Math.min(d, Math.hypot(cx - x, cz - z)); } return { v, d }; })
                .filter(q => q.d < R + 5).sort((p, q) => p.d - q.d).slice(0, 2 + s.delme);
            for (const { v } of yakin) {
                const [vx, vz] = this.modulYeri(h, v), ux = (vx + x) / 2, uz = (vz + z) / 2;
                this.etki(h, v, s.hasar * DT, ux, uz, 'testere', g, m, s, DT / 0.25);
                if (this.r() < 0.3) this.olay.push({ t: 'testere', x: ux, z: uz, a: Math.atan2(vx - x, vz - z) });
            }
            if (yakin.length) { h.yavas = Math.max(h.yavas * (this.t < h.yavasT ? 1 : 0), 0.3); h.yavasT = Math.max(h.yavasT, this.t + 0.12); }
        }
    }

    private dronYuva(g: SGemi, m: Modul, s: SilahHesap): void {
        const var_ = this.dronlar.filter(d => d.sahip === g.id && d.modul === m.id).length;
        if (var_ < s.adet && m.bekle <= 0) {
            m.bekle = 1.9;
            const [x, z] = this.modulYeri(g, m);
            this.dronlar.push({ id: this.no++, takim: g.takim, sahip: g.id, modul: m.id, x, z, vx: g.vx, vz: g.vz, can: 26 * DAYANIM[m.renk], bekle: this.r() * 0.5, faz: this.r() * 6.283 });
        }
    }

    // ---------------------------------------------------------------- hasar

    /** Silah vuruşu: hasar ve silahın bütün ekleri. `sayac`: tetikleyici için bir vuruşun payı. */
    private etki(h: SGemi, v: Modul, hasar: number, x: number, z: number, tip: string, g: SGemi | null, m: Modul | null, s: { yakar: number; dondurur: number; iletir: number; emer: number; tetik?: number[] }, sayac = 1): void {
        this.vur(h, v, hasar, x, z, tip, g?.id ?? -1);
        if (s.yakar && v.can > 0) { v.yanik = 3; v.yanikGuc = Math.max(v.yanikGuc, kis(s.yakar * 13, 3, 26)); }
        if (s.dondurur) { h.yavas = Math.min(0.62, Math.max(this.t < h.yavasT ? h.yavas : 0, s.dondurur)); h.yavasT = this.t + 1.1; }
        if (s.iletir) {
            const kom = komsular(v, h.h).slice(0, 2), [ax, az] = this.modulYeri(h, v);
            for (const k of kom) {
                const [bx, bz] = this.modulYeri(h, k);
                if (sayac >= 1 || this.r() < 0.08) this.olay.push({ t: 'atladi', x1: ax, z1: az, x2: bx, z2: bz });
                this.vur(h, k, hasar * s.iletir, bx, bz, 'elektrik', g?.id ?? -1, true);
            }
        }
        if (s.emer && g && !g.olu) this.onar(g, hasar * s.emer);
        if (g && m?.silah?.tetik.length) {
            m.vurus += sayac;
            if (m.vurus >= 10) { m.vurus = 0; for (const id of m.silah.tetik) { for (const q of g.beceri) for (const w of q.birim) if (w.modul.some(y => y.id === id)) this.beceriYap(g, { kod: q.kod, modul: w.modul }); } }
        }
    }

    vur(g: SGemi, m: Modul, hasar: number, x: number, z: number, tip: string, vuran: number, sessiz = false): void {
        if (g.olu || m.can <= 0 || this.t < g.dokunulmaz) return;
        if (this.t > DARALMA.bas) hasar *= 1 + (this.t - DARALMA.bas) * SERTLESME;   // uzayan dövüş kendini bitirir
        m.can -= hasar;
        g.kalkan.son = this.t;
        if (vuran >= 0) g.sonVuran = vuran;
        if (!sessiz) this.olay.push({ t: 'isabet', g: g.id, modul: m.id, x, z, hasar, tip, vuran });
        if (m.can > 0) return;
        const [px, pz] = this.modulYeri(g, m);
        if (m === g.kokpit) { if (g.kacis > 0) this.firlat(g, vuran); else this.oldur(g, vuran); return; }
        g.m = g.m.filter(q => q !== m);
        g.kirli = true;
        this.olay.push({ t: 'parca', g: g.id, modul: m, x: px, z: pz, vuran });
        this.dronlar = this.dronlar.filter(d => d.sahip !== g.id || d.modul !== m.id);
        // Patlayan parça yanındakileri sarsar
        for (const k of komsular(m, g.h)) if (k.can > 0 && k !== g.kokpit) k.can = Math.max(1, k.can - 7);
    }

    /**
     * Kokpit fırlar: geminin sağlam kalan parçaları çevreye saçılır, pilot bir kez daha şansını dener.
     * Parçalar ortada durur; kim önce kaparsa onundur.
     */
    private firlat(g: SGemi, vuran: number): void {
        g.kacis--;
        const k = g.kokpit, dusman = this.hedefBul(g.takim, g.x, g.z);
        k.can = k.canMax * 0.6; k.yanik = 0;
        const parca = g.m.filter(m => m !== k && m.can > 0);
        for (const m of parca) {
            if (this.r() < 0.18 && !tanim(m.kod).ozel) { const [x, z] = this.modulYeri(g, m); this.olay.push({ t: 'parca', g: g.id, modul: m, x, z, vuran }); continue; }
            const e = this.kopar(g, [m], -1), a = Math.atan2(e.x - g.x, e.z - g.z) + (this.r() - 0.5) * 0.8, v = 90 + this.r() * 150;
            e.vx = Math.sin(a) * v; e.vz = Math.cos(a) * v; e.va = (this.r() - 0.5) * 6;
        }
        g.m = [k];
        const a = dusman ? Math.atan2(g.x - dusman.x, g.z - dusman.z) + (this.r() - 0.5) * 1.2 : g.a;
        g.vx = Math.sin(a) * 420; g.vz = Math.cos(a) * 420; g.atilT = this.t + 0.3; g.dokunulmaz = this.t + 1.6;
        g.kalkan.can = 0; g.yavas = 0;
        this.yenile(g);
        this.olay.push({ t: 'firladi', g: g.id, x: g.x, z: g.z, vuran });
    }

    private oldur(g: SGemi, vuran: number): void {
        if (g.yanar && !g.sonuk && g.m.length > 1) { this.sondur(g, vuran); return; }
        g.olu = true;
        this.dronlar = this.dronlar.filter(d => d.sahip !== g.id);
        this.olay.push({ t: 'oldu', g: g.id, x: g.x, z: g.z, vuran });
    }

    /** Alevin sırası: kokpitten başlayıp komşudan komşuya. */
    private sondur(g: SGemi, vuran: number): void {
        g.sonuk = true; g.isin = []; g.kalkan.can = 0; g.kalkan.max = 0; g.kokpit.can = 0; g.kokpit.kul = true;
        g.va += (this.r() - 0.5) * 1.6;
        const uz = new Map<Modul, number>([[g.kokpit, 0]]), sira = [g.kokpit];
        while (sira.length) { const m = sira.shift()!; for (const k of komsular(m, g.h)) if (!uz.has(k)) { uz.set(k, uz.get(m)! + 1); sira.push(k); } }
        const en = Math.max(1, ...uz.values()), sure = Math.min(3.6, 1.5 + en * 0.42);
        for (const [m, d] of uz) { m.alev = this.t + 0.35 + (sure - 0.35) * (d / en); m.sus = 1e9; m.dolum = 0; }
        this.dronlar = this.dronlar.filter(d => d.sahip !== g.id);
        this.olay.push({ t: 'sondu', g: g.id, x: g.x, z: g.z, vuran, sure });
    }
    private sonukAdim(g: SGemi): void {
        let kalan = 0;
        for (const m of g.m) {
            if (m.kul) continue;
            if (this.t >= m.alev) { m.kul = true; m.can = 0; const [x, z] = this.modulYeri(g, m); this.olay.push({ t: 'patlak', x, z, r: 9, tip: 'alev' }); } else kalan++;
        }
        if (!kalan) { g.sonuk = false; g.yanar = false; this.oldur(g, g.sonVuran ?? -1); }
    }

    private onar(g: SGemi, miktar: number): void {
        let en: Modul | null = null, o = 0.999;
        for (const m of g.m) { const k = m.can / m.canMax; if (k < o) { o = k; en = m; } }
        if (en) en.can = Math.min(en.canMax, en.can + miktar);
    }

    private kalkanVur(g: SGemi, hasar: number, x: number, z: number): void {
        g.kalkan.can -= hasar;
        for (const m of g.m) if (m.kod === 'yutankalkan') m.sicak = Math.min(320, m.sicak + hasar);
        g.kalkan.son = this.t;
        this.olay.push({ t: 'kalkan', g: g.id, x, z, hasar });
        if (g.kalkan.can <= 0) { g.kalkan.can = 0; this.olay.push({ t: 'kalkanKir', g: g.id, x: g.x, z: g.z }); }
    }

    /** Kokpitle bağı kalmayan parçalar kopar. */
    private ayikla(g: SGemi, vuran: number): void {
        for (const k of kopanlar(g.m)) {
            for (const m of k) if (m.kul) { g.m = g.m.filter(q => q !== m); const [x, z] = this.modulYeri(g, m); this.olay.push({ t: 'parca', g: g.id, modul: m, x, z, vuran: -1 }); }
            const sag = k.filter(m => !m.kul);
            // Yanan parça aradan düşünce kol da bölünebilir
            for (const q of sag.length && sag.length < k.length ? kumele(sag) : sag.length ? [sag] : []) this.kopar(g, q, vuran);
        }
        this.yenile(g);
    }

    private kopar(g: SGemi, k: Modul[], vuran: number, hedef?: SGemi): Enkaz {
        g.m = g.m.filter(m => !k.includes(m));
        const ox = k.reduce((a, m) => a + m.mx, 0) / k.length, oz = k.reduce((a, m) => a + m.mz, 0) / k.length, [x, z] = this.dunya(g, ox, oz);
        const dx = x - g.x, dz = z - g.z, l = Math.hypot(dx, dz) || 1, hiz = 46 + this.r() * 30;
        const e: Enkaz = {
            id: this.no++, x, z, a: g.a, va: (this.r() - 0.5) * 2.4, vx: g.vx * 0.5 + (dx / l) * hiz, vz: g.vz * 0.5 + (dz / l) * hiz,
            m: k, ox, oz, t: 0, cek: hedef ? hedef.id : -1, yaricap: Math.max(9, ...k.flatMap(m => m.hucre.map(h => Math.hypot(h[0] * HUCRE - ox, h[1] * HUCRE - oz) + 6))),
        };
        for (const m of k) { m.alev = 0; m.sus = 0; m.yanik = 0; m.dolum = 0; m.silah = null; this.dronlar = this.dronlar.filter(d => d.sahip !== g.id || d.modul !== m.id); }
        this.enkazlar.push(e);
        this.olay.push({ t: 'koptu', g: g.id, enkaz: e.id, x, z, kodlar: k.map(m => m.kod), vuran });
        return e;
    }

    // ---------------------------------------------------------------- mermiler

    private hedefBul(takim: number, x: number, z: number): SGemi | null {
        let en: SGemi | null = null, ed = 1e9;
        for (const g of this.gemiler) if (!g.olu && !g.sonuk && g.takim !== takim) { const d = Math.hypot(g.x - x, g.z - z); if (d < ed) { ed = d; en = g; } }
        return en;
    }

    private mermiAdim(): void {
        const kal: Mermi[] = [];
        for (const m of this.mermiler) if (this.mermiUc(m)) kal.push(m);
        this.mermiler = kal;
    }

    private mermiUc(m: Mermi): boolean {
        m.t += DT;
        const hiz = Math.hypot(m.vx, m.vz);
        if (m.gudum > 0 && m.t > (m.tip === 'roket' ? 0.18 : 0.03)) {
            const g = this.hedefBul(m.takim, m.x, m.z);
            if (g) {
                const sahip = this.gemiler[m.sahip], n = sahip?.girdi;
                // Güdüm nişan alınan yere gider: rakibin üstünü gösteriyorsan o noktaya
                let hx = g.x, hz = g.z;
                if (n && Math.hypot(n.ax - g.x, n.az - g.z) < g.yaricap + 12 && m.vurulan.length === 0) { hx = n.ax; hz = n.az; }
                const a = Math.atan2(m.vx, m.vz), f = kis(aciFark(a, Math.atan2(hx - m.x, hz - m.z)), -m.gudum * DT, m.gudum * DT);
                m.vx = Math.sin(a + f) * hiz; m.vz = Math.cos(a + f) * hiz;
            }
        }
        if (this.yer === 'gunes' && m.tip !== 'ray') {
            const l = Math.hypot(m.x, m.z) || 1, f = 520 * Math.max(0, 1 - l / 200) * DT;
            m.vx -= (m.x / l) * f; m.vz -= (m.z / l) * f;
            if (l < GUNES_R) return false;
        }
        const adim = hiz * DT, n = Math.max(1, Math.ceil(adim / 5)), sx = (m.vx * DT) / n, sz = (m.vz * DT) / n;
        for (let i = 0; i < n; i++) {
            m.x += sx; m.z += sz;
            m.yol -= adim / n;
            if (m.yol <= 0) { if (m.alan && m.tip !== 'mermi') this.patla(m, null); return false; }
            for (const k of this.kayalar) if ((m.x - k.x) ** 2 + (m.z - k.z) ** 2 < k.r * k.r) { this.olay.push({ t: 'patlak', x: m.x, z: m.z, r: 5, tip: 'kaya' }); if (m.alan) this.patla(m, null); return false; }
            for (const d of this.dronlar) if (d.takim !== m.takim && (m.x - d.x) ** 2 + (m.z - d.z) ** 2 < (6 + m.r) ** 2) {
                d.can -= m.hasar;
                this.olay.push({ t: 'patlak', x: m.x, z: m.z, r: d.can <= 0 ? 12 : 4, tip: 'dron' });
                if (d.can <= 0) this.dronlar = this.dronlar.filter(q => q !== d);
                if (m.alan) this.patla(m, null);
                return false;
            }
            for (const g of this.gemiler) {
                if (g.olu || g.takim === m.takim) continue;
                const d2 = (m.x - g.x) ** 2 + (m.z - g.z) ** 2, kr = g.yaricap + 6;
                if (d2 > (kr + m.r) ** 2) continue;
                if (g.kalkan.can > 0 && m.tip !== 'kanca') { this.kalkanVur(g, m.hasar, m.x, m.z); if (m.alan) this.olay.push({ t: 'patlak', x: m.x, z: m.z, r: m.alan, tip: m.tip }); return false; }
                const v = this.carpan(g, m);
                if (!v || m.vurulan.includes(v.id)) continue;
                if (m.tip === 'kanca') { this.kancaTut(g, v, m); return false; }
                if (v.kod === 'ayna' && m.tip !== 'ray') {
                    this.vur(g, v, m.hasar * 0.22, m.x, m.z, 'ayna', m.sahip);
                    this.olay.push({ t: 'yansidi', x: m.x, z: m.z });
                    const s = this.gemiler[m.sahip], a = Math.atan2((s?.x ?? 0) - m.x, (s?.z ?? 0) - m.z) + (this.r() - 0.5) * 0.3, h2 = Math.max(hiz, 260);
                    m.takim = g.takim; m.sahip = g.id; m.modul = v.id; m.vx = Math.sin(a) * h2; m.vz = Math.cos(a) * h2; m.yol = 420; m.vurulan = []; m.gudum = 0;
                    return true;
                }
                const sahip = this.gemiler[m.sahip] ?? null, sil = sahip?.m.find(q => q.id === m.modul) ?? null;
                this.etki(g, v, m.hasar, m.x, m.z, m.tip, sahip, sil, m);
                m.vurulan.push(v.id);
                if (m.alan) this.patla(m, v);
                if (g.olu) return false;
                if (m.sekme > 0) {
                    m.sekme--;
                    const a = Math.atan2(m.x - g.x, m.z - g.z) + (this.r() < 0.5 ? -1 : 1) * (0.5 + this.r() * 0.6), h2 = Math.min(hiz, 520);
                    m.vx = Math.sin(a) * h2; m.vz = Math.cos(a) * h2; m.x += Math.sin(a) * 9; m.z += Math.cos(a) * 9;
                    m.gudum = Math.max(m.gudum, 7.5); m.yol = Math.max(m.yol, 190); m.hasar *= 0.8; m.vurulan = [v.id]; m.t = 0;
                    return true;
                }
                if (m.delme > 0) { m.delme--; m.hasar *= 0.86; continue; }
                return false;
            }
        }
        return Math.hypot(m.x, m.z) < this.arenaR + 260;
    }

    private carpan(g: SGemi, m: Mermi): Modul | null {
        const [lx, lz] = this.yerel(g, m.x, m.z), bak = (x: number, z: number) => g.h.get(anahtar(Math.round(x / HUCRE), Math.round(z / HUCRE)));
        const o = bak(lx, lz);
        if (o && o.can > 0) return o;
        const r = m.r - 0.5;
        if (r < 1.5) return null;
        for (let i = 0; i < 6; i++) { const q = bak(lx + Math.sin(i * 1.047) * r, lz + Math.cos(i * 1.047) * r); if (q && q.can > 0) return q; }
        return null;
    }

    /** Alan hasarı: çevredeki her parçaya; doğrudan vurulan zaten yedi. */
    private patla(m: Mermi, haric: Modul | null): void {
        this.olay.push({ t: 'patlak', x: m.x, z: m.z, r: m.alan, tip: m.tip });
        this.alanVur(m.x, m.z, m.alan, m.hasar * 0.7, m.takim, m.sahip, haric, m.yakar);
    }

    private alanVur(x: number, z: number, r: number, hasar: number, takim: number, sahip: number, haric: Modul | null, yakar = 0): void {
        for (const g of this.gemiler) {
            if (g.olu || g.takim === takim || Math.hypot(g.x - x, g.z - z) > g.yaricap + r) continue;
            if (g.kalkan.can > 0) { this.kalkanVur(g, hasar, x, z); continue; }
            for (const v of [...g.m]) {
                if (v === haric) continue;
                let d = 1e9;
                for (const [a, b] of v.hucre) { const [cx, cz] = this.dunya(g, a * HUCRE, b * HUCRE); d = Math.min(d, Math.hypot(cx - x, cz - z) - 5); }
                if (d > r) continue;
                this.vur(g, v, hasar * (1 - 0.55 * kis(d / r, 0, 1)), x, z, 'alan', sahip, true);
                if (yakar && v.can > 0) { v.yanik = 2.5; v.yanikGuc = Math.max(v.yanikGuc, kis(yakar * 11, 3, 20)); }
                if (g.olu) break;
            }
        }
    }

    // ---------------------------------------------------------------- beceriler

    private beceriler(g: SGemi): void {
        g.beceri.forEach((b, i) => {
            const bit = 1 << i, tutulu = (g.girdi.beceri & bit) !== 0;
            if (!tutulu) { g.oncekiBeceri &= ~bit; return; }
            const q = !(g.oncekiBeceri & bit) ? b.birim.find(w => w.bekle <= 0 && w.modul.some(m => this.t >= m.sus)) : null;
            if (q) { q.bekle = b.sure; g.oncekiBeceri |= bit; this.beceriYap(g, { kod: b.kod, modul: q.modul }); }
        });
    }

    private beceriYap(g: SGemi, b: Pick<Beceri, 'kod' | 'modul'>): void {
        const guc = GUC[b.modul[0].renk], ileri = Math.atan2(g.girdi.ax - g.x, g.girdi.az - g.z);
        this.olay.push({ t: 'beceri', g: g.id, kod: b.kod, x: g.x, z: g.z, a: ileri });
        if (b.kod === 'atilma') {
            const l = Math.hypot(g.girdi.yx, g.girdi.yz), a = l > 0.1 ? Math.atan2(g.girdi.yx, g.girdi.yz) : ileri, h = 520 + 70 * guc;
            g.vx = Math.sin(a) * h; g.vz = Math.cos(a) * h;
            g.atilT = this.t + 0.17;
        } else if (b.kod === 'kanca') {
            for (const m of b.modul) {
                const [x, z, a] = this.namlu(g, m);
                this.mermiler.push({ id: this.no++, tip: 'kanca', takim: g.takim, sahip: g.id, modul: m.id, x, z, vx: Math.sin(a) * 620, vz: Math.cos(a) * 620, r: 4.5, hasar: 10 * guc, yol: 330, delme: 0, alan: 0, gudum: 0, sekme: 0, yakar: 0, dondurur: 0, iletir: 0, emer: 0, renk: m.renk, vurulan: [], t: 0 });
            }
        } else if (b.kod === 'sok') {
            const R = 118 + 22 * guc;
            this.mermiler = this.mermiler.filter(m => m.takim === g.takim || Math.hypot(m.x - g.x, m.z - g.z) > R);
            for (const h of this.gemiler) {
                if (h.olu || h.takim === g.takim || Math.hypot(h.x - g.x, h.z - g.z) > R + h.yaricap) continue;
                if (h.kalkan.can > 0) this.kalkanVur(h, 60 * guc, h.x, h.z);
                for (const m of h.m) m.sus = Math.max(m.sus, this.t + 1.6 + 0.3 * guc);
            }
            for (const d of this.dronlar) if (d.takim !== g.takim && Math.hypot(d.x - g.x, d.z - g.z) < R) d.can = 0;
            this.dronlar = this.dronlar.filter(d => d.can > 0);
        } else if (b.kod === 'karadelik') {
            const [x, z] = this.modulYeri(g, b.modul[0]), l = Math.min(300, Math.hypot(g.girdi.ax - x, g.girdi.az - z));
            this.delikler.push({ id: this.no++, takim: g.takim, sahip: g.id, x, z, vx: Math.sin(ileri) * l * 1.6, vz: Math.cos(ileri) * l * 1.6, t: 0, guc });
        } else if (b.kod === 'yutankalkan') {
            const top = 30 * guc + b.modul.reduce((a, m) => a + m.sicak, 0), R = 130;
            for (const m of b.modul) m.sicak = 0;
            this.olay.push({ t: 'geri', g: g.id, x: g.x, z: g.z, guc: top });
            for (const m of this.mermiler) if (m.takim !== g.takim && Math.hypot(m.x - g.x, m.z - g.z) < R) { m.takim = g.takim; m.sahip = g.id; m.vx *= -1; m.vz *= -1; m.yol = 360; m.vurulan = []; }
            const n = 14 + Math.min(26, Math.floor(top / 9));
            for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, q = g.yaricap * 0.8; this.mermiler.push({ id: this.no++, tip: 'mermi', takim: g.takim, sahip: g.id, modul: -1, x: g.x + Math.sin(a) * q, z: g.z + Math.cos(a) * q, vx: Math.sin(a) * 420, vz: Math.cos(a) * 420, r: 4, hasar: (top / n) * 3.2, yol: 300, delme: 1, alan: 0, gudum: 3.2, sekme: 0, yakar: 0, dondurur: 0, iletir: 0, emer: 0, renk: b.modul[0].renk, vurulan: [], t: 0 }); }
        } else if (b.kod === 'mayin') {
            const [x, z] = this.modulYeri(g, b.modul[0]);
            for (let i = -1; i <= 1; i++) {
                const a = g.a + Math.PI + i * 0.7;
                this.mayinlar.push({ id: this.no++, takim: g.takim, sahip: g.id, x, z, vx: Math.sin(a) * 90 + g.vx * 0.3, vz: Math.cos(a) * 90 + g.vz * 0.3, t: 0, hasar: 44 * guc });
            }
        }
    }

    private kancaTut(h: SGemi, v: Modul, m: Mermi): void {
        const g = this.gemiler[m.sahip];
        if (!g || g.olu) return;
        const yarali = v !== h.kokpit && v.can / v.canMax < 0.55 + 0.06 * m.renk;
        this.olay.push({ t: 'kanca', g: g.id, hedef: h.id, x: m.x, z: m.z, kopardi: yarali });
        if (yarali) {
            // Kancanın tuttuğu parça ve ona bağlı olanlar birlikte gelir
            const ek = kopanlar(h.m, v).flat();
            this.kopar(h, [v, ...ek], g.id, g);
            this.yenile(h);
        } else {
            const dx = g.x - h.x, dz = g.z - h.z, l = Math.hypot(dx, dz) || 1, o = h.u.kutle / (h.u.kutle + g.u.kutle);
            h.vx += (dx / l) * 520 * (1 - o); h.vz += (dz / l) * 520 * (1 - o);
            g.vx -= (dx / l) * 420 * o; g.vz -= (dz / l) * 420 * o;
            this.vur(h, v, m.hasar, m.x, m.z, 'kanca', g.id);
        }
    }

    private kiskacTut(g: SGemi, m: Modul): void {
        const [x, z] = this.modulYeri(g, m), R = 74 + 8 * m.renk;
        m.bekle = 0.15;
        for (const h of this.gemiler) {
            if (h.olu || h.takim === g.takim || h.kalkan.can > 0 || Math.hypot(h.x - x, h.z - z) > h.yaricap + R) continue;
            const v = h.m.find(q => { if (q === h.kokpit || q.can / q.canMax > 0.5) return false; const [a, b] = this.modulYeri(h, q); return Math.hypot(a - x, b - z) < R; });
            if (!v) continue;
            const [a, b] = this.modulYeri(h, v);
            m.bekle = 1.5 / (0.8 + 0.2 * GUC[m.renk]);
            this.olay.push({ t: 'kanca', g: g.id, hedef: h.id, x: a, z: b, kopardi: true });
            this.kopar(h, [v, ...kopanlar(h.m, v).flat()], g.id, g);
            this.yenile(h);
            return;
        }
    }

    // ---------------------------------------------------------------- dron, mayın

    private dronAdim(): void {
        for (const d of this.dronlar) {
            const g = this.gemiler[d.sahip], y = g?.m.find(m => m.id === d.modul), s = y?.silah;
            if (!g || g.olu || !y || !s) { d.can = 0; continue; }
            d.faz += DT * 1.7;
            const h = this.hedefBul(d.takim, d.x, d.z), uz = h ? Math.hypot(h.x - g.x, h.z - g.z) : 1e9;
            const mx = h && uz < 330 ? h.x : g.x, mz = h && uz < 330 ? h.z : g.z, R = h && uz < 330 ? h.yaricap + 62 : g.yaricap + 22;
            const hx = mx + Math.sin(d.faz) * R, hz = mz + Math.cos(d.faz) * R, dx = hx - d.x, dz = hz - d.z, l = Math.hypot(dx, dz) || 1, v = Math.min(300, l * 4);
            const e = 1 - Math.exp(-4 * DT);
            d.vx += ((dx / l) * v - d.vx) * e; d.vz += ((dz / l) * v - d.vz) * e;
            d.x += d.vx * DT; d.z += d.vz * DT;
            d.bekle -= DT;
            if (h && d.bekle <= 0 && Math.hypot(h.x - d.x, h.z - d.z) < s.menzil + h.yaricap * 0.4 && this.t >= y.sus) {
                d.bekle = s.ara * (0.9 + this.r() * 0.2);
                const a = Math.atan2(h.x - d.x, h.z - d.z) + (this.r() - 0.5) * 0.12;
                this.mermiler.push({ id: this.no++, tip: 'mermi', takim: d.takim, sahip: g.id, modul: y.id, x: d.x, z: d.z, vx: Math.sin(a) * s.hiz, vz: Math.cos(a) * s.hiz, r: s.r, hasar: s.hasar, yol: s.menzil + 40, delme: s.delme, alan: s.alan, gudum: s.gudum, sekme: s.sekme, yakar: s.yakar, dondurur: s.dondurur, iletir: s.iletir, emer: s.emer, renk: y.renk, vurulan: [], t: 0 });
                this.olay.push({ t: 'ates', tip: 'dron', g: g.id, x: d.x, z: d.z, a, renk: y.renk, guc: 0.4 });
            }
        }
        this.dronlar = this.dronlar.filter(d => d.can > 0);
    }

    private mayinAdim(): void {
        const kal: Mayin[] = [];
        for (const q of this.mayinlar) {
            q.t += DT;
            const e = Math.exp(-2.4 * DT);
            q.vx *= e; q.vz *= e; q.x += q.vx * DT; q.z += q.vz * DT;
            let pat = q.t > 14 && q.takim < 2;
            if (q.t > 0.6) for (const g of this.gemiler) if (!g.olu && g.takim !== q.takim && Math.hypot(g.x - q.x, g.z - q.z) < g.yaricap + 14) pat = true;
            if (!pat) { kal.push(q); continue; }
            this.olay.push({ t: 'mayin', x: q.x, z: q.z });
            this.alanVur(q.x, q.z, 34, q.hasar, q.takim, q.sahip, null);
        }
        this.mayinlar = kal;
    }

    /** Kara delik: yarım saniye uçar, açılır, iki saniye çeker; içindeki bütün parçaları ezer. */
    private delikAdim(): void {
        const kal: Delik[] = [];
        for (const d of this.delikler) {
            const once = d.t;
            d.t += DT;
            if (d.t < 0.6) { d.x += d.vx * DT; d.z += d.vz * DT; kal.push(d); continue; }
            if (once < 0.6) this.olay.push({ t: 'delik', x: d.x, z: d.z, ne: 'acildi' });
            if (d.t > 2.9) { this.olay.push({ t: 'delik', x: d.x, z: d.z, ne: 'kapandi' }); this.alanVur(d.x, d.z, 62, 46 * d.guc, d.takim, d.sahip, null); continue; }
            const R = 210, cek = (o: { x: number; z: number; vx: number; vz: number }, k: number) => { const dx = d.x - o.x, dz = d.z - o.z, l = Math.hypot(dx, dz) || 1; if (l > R) return; const f = k * (1 - l / R) * DT; o.vx += (dx / l) * f; o.vz += (dz / l) * f; };
            for (const g of this.gemiler) if (!g.olu && g.takim !== d.takim) {
                cek(g, 1500);
                for (const m of [...g.m]) { const [x, z] = this.modulYeri(g, m), l = Math.hypot(x - d.x, z - d.z); if (l < 52) { this.vur(g, m, 26 * d.guc * (1 - l / 60) * DT, x, z, 'delik', d.sahip, true); if (g.olu) break; } }
            }
            for (const m of this.mermiler) if (m.takim !== d.takim) cek(m, 2600);
            for (const e of this.enkazlar) cek(e, 500);
            kal.push(d);
        }
        this.delikler = kal;
    }

    // ---------------------------------------------------------------- süren durumlar

    private durumlar(g: SGemi): void {
        if (g.sonuk) { this.sonukAdim(g); return; }
        for (const m of [...g.m]) {
            if (m.yanik > 0) {
                m.yanik -= DT;
                this.vur(g, m, m.yanikGuc * DT, 0, 0, 'yangin', g.sonVuran ?? -1, true);
                if (g.olu) return;
                if (this.r() < 0.35 * DT) for (const k of komsular(m, g.h)) if (k.yanik <= 0) { k.yanik = 2; k.yanikGuc = m.yanikGuc * 0.7; break; }
                if (m.yanik <= 0) m.yanikGuc = 0;
            }
            if (m.kod === 'kiskac' && this.t >= m.sus && (m.bekle -= DT) <= 0) this.kiskacTut(g, m);
            if (m.kod === 'onarim' && this.t >= m.sus) this.onar(g, 6 * GUC[m.renk] * (m.yan ? YAN_GUC : 1) * DT);
        }
        const k = g.kalkan;
        if (k.max > 0 && k.can < k.max && this.t - k.son > 3.2) k.can = Math.min(k.max, k.can + k.max * 0.2 * DT);
    }

    // ---------------------------------------------------------------- çarpışma

    private carpismalar(): void {
        const G = this.gemiler;
        for (let i = 0; i < G.length; i++) {
            const a = G[i];
            if (a.olu) continue;
            for (const k of this.kayalar) {
                const d = Math.hypot(a.x - k.x, a.z - k.z);
                if (d > a.yaricap + k.r) continue;
                let nx = 0, nz = 0, der = 0, vm: Modul | null = null;
                for (const m of a.m) for (const [p, q] of m.hucre) {
                    const [x, z] = this.dunya(a, p * HUCRE, q * HUCRE), l = Math.hypot(x - k.x, z - k.z), g = k.r + 5 - l;
                    if (g > der) { der = g; nx = (x - k.x) / (l || 1); nz = (z - k.z) / (l || 1); vm = m; }
                }
                if (der <= 0) continue;
                a.x += nx * der; a.z += nz * der;
                const vn = a.vx * nx + a.vz * nz;
                if (vn < 0) {
                    a.vx -= vn * 1.5 * nx; a.vz -= vn * 1.5 * nz;
                    if (vn < -110 && this.t > a.carpT && vm) { a.carpT = this.t + 0.4; this.olay.push({ t: 'carpma', x: k.x + nx * k.r, z: k.z + nz * k.r, guc: -vn / 260 }); this.vur(a, vm, -vn * 0.09, 0, 0, 'carpma', -1, true); if (a.olu) break; }
                }
            }
            if (a.olu) continue;
            for (let j = i + 1; j < G.length; j++) {
                const b = G[j];
                if (b.olu) continue;
                const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1;
                if (d > a.yaricap + b.yaricap) continue;
                // Hücre hücre temas: dış çemberler değse de aralarındaki boşluktan geçilebilir
                let der = 0, nx = dx / d, nz = dz / d, ma: Modul | null = null, mb: Modul | null = null, tx = 0, tz = 0;
                for (const m of a.m) {
                    const [cx, cz] = this.modulYeri(a, m);
                    if (Math.hypot(cx - b.x, cz - b.z) > b.yaricap + 24) continue;
                    for (const [p, q] of m.hucre) {
                        const [x, z] = this.dunya(a, p * HUCRE, q * HUCRE), [lx, lz] = this.yerel(b, x, z), ix = Math.round(lx / HUCRE), iz = Math.round(lz / HUCRE);
                        for (let e = -1; e <= 1; e++) for (let f = -1; f <= 1; f++) {
                            const o = b.h.get(anahtar(ix + e, iz + f));
                            if (!o) continue;
                            const l = Math.hypot(lx - (ix + e) * HUCRE, lz - (iz + f) * HUCRE), g = 9.6 - l;
                            if (g > der) { der = g; ma = m; mb = o; tx = x; tz = z; }
                        }
                    }
                }
                if (der <= 0 || !ma || !mb) continue;
                const top = a.u.kutle + b.u.kutle, pa = b.u.kutle / top, pb = a.u.kutle / top;
                a.x -= nx * der * pa; a.z -= nz * der * pa; b.x += nx * der * pb; b.z += nz * der * pb;
                const vn = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
                if (vn >= 0) continue;
                const it = -vn * 1.25;
                a.vx -= nx * it * pa; a.vz -= nz * it * pa; b.vx += nx * it * pb; b.vz += nz * it * pb;
                if (vn < -90 && a.takim !== b.takim && this.t > a.carpT && this.t > b.carpT) {
                    a.carpT = b.carpT = this.t + 0.4;
                    this.olay.push({ t: 'carpma', x: tx, z: tz, guc: -vn / 260 });
                    // Ağır olan daha az yer: çarpmak ağır geminin silahıdır
                    this.vur(a, ma, -vn * 0.2 * pa, tx, tz, 'carpma', b.id, true);
                    this.vur(b, mb, -vn * 0.2 * pb, tx, tz, 'carpma', a.id, true);
                }
            }
        }
    }

    // ---------------------------------------------------------------- enkaz

    private enkazAdim(): void {
        const kal: Enkaz[] = [];
        for (const e of this.enkazlar) {
            e.t += DT;
            const s = Math.exp(-0.9 * DT);
            e.vx *= s; e.vz *= s; e.va *= Math.exp(-0.4 * DT);
            let al: SGemi | null = null;
            for (const g of this.gemiler) {
                if (g.olu || g.sonuk || (this.kazanan >= 0 && g.takim !== this.kazanan)) continue;
                const mik = g.m.reduce((a, m) => a + (m.kod === 'miknatis' ? GUC[m.renk] * (m.yan ? 0.6 : 1) : 0), 0);
                const d = Math.hypot(e.x - g.x, e.z - g.z), cek = e.cek === g.id ? 900 : this.kazanan >= 0 ? 1200 : mik > 0 ? 90 + 80 * mik : g.toplar === false ? 0 : this.t < g.dokunulmaz + 5 && g.m.length < 6 ? 80 : 34;
                if (e.t < (g.m.length === 1 ? 0.7 : 0.45) && e.cek !== g.id) continue;
                if (d < g.yaricap + e.yaricap + cek) {
                    const h = e.cek === g.id ? 460 : 240, k = 1 - Math.exp(-5 * DT), l = d || 1;
                    e.vx += (((g.x - e.x) / l) * h + g.vx - e.vx) * k; e.vz += (((g.z - e.z) / l) * h + g.vz - e.vz) * k;
                }
                if (g.toplar === false && e.cek !== g.id) continue;
                if (d < g.yaricap + e.yaricap * 0.5) { al = g; break; }
            }
            e.x += e.vx * DT; e.z += e.vz * DT; e.a += e.va * DT;
            const R = Math.hypot(e.x, e.z), sin = this.yaricap - 14;
            if (R > sin) { e.x *= sin / R; e.z *= sin / R; }
            if (al && this.tak(al, e)) continue;
            kal.push(e);
        }
        this.enkazlar = kal;
    }

    private tak(g: SGemi, e: Enkaz): boolean {
        const [lx, lz] = this.yerel(g, e.x, e.z), kay = takilacakGrup(g.m, e.m, lx, lz);
        let n = 0;
        for (const m of e.m) {
            const y = kay ? { hucre: m.hucre.map(([a, b]) => [a + kay[0], b + kay[1]] as [number, number]), d: m.d } : takilacakYer(g.m, m.kod, lx + (m.mx - e.ox), lz + (m.mz - e.oz));
            if (!y) continue;
            n++;
            const c = y.hucre.length;
            m.hucre = y.hucre; m.d = y.d;
            m.mx = y.hucre.reduce((a, h) => a + h[0], 0) / c * HUCRE; m.mz = y.hucre.reduce((a, h) => a + h[1], 0) / c * HUCRE;
            m.id = 1000 + this.no++; m.esya = m.kaynak === g.takim ? m.esya : -m.id;
            m.gecici = true; m.yan = 0; m.bekle = 0.3;
            m.can = Math.max(m.can, m.canMax * 0.6);
            g.m.push(m);
        }
        if (!n) return false;
        this.yenile(g);
        for (const m of e.m) if (g.m.includes(m)) {
            const [x, z] = this.modulYeri(g, m);
            this.olay.push({ t: 'takildi', g: g.id, enkaz: e.id, modul: m, x, z });
            // Oturduğu an bedava salvo
            if (m.silah && m.silah.tip !== 'testere' && m.silah.tip !== 'isin' && m.silah.tip !== 'dron') { m.ikizN = 3; m.ikizT = 0.12; }
        }
        return true;
    }

    // ---------------------------------------------------------------- bitiş

    private bitis(): void {
        const sag = [0, 1].map(t => this.gemiler.some(g => g.takim === t && !g.olu));
        if (sag[0] && sag[1] && this.t < SURE_TAVAN) return;
        const ucan = [0, 1].map(t => this.gemiler.some(g => g.takim === t && !g.olu && !g.sonuk));
        // Rakip çoktan sönmüşken ölen yine kazanmıştır
        if (sag[0] !== sag[1]) { const t = sag[0] ? 0 : 1; this.kazanan = ucan[t] ? t : 1 - t; }
        else {
            const c = [0, 1].map(t => this.gemiler.filter(g => g.takim === t && !g.olu).reduce((a, g) => a + g.kokpit.can / g.kokpit.canMax, 0));
            this.kazanan = c[0] >= c[1] ? 0 : 1;
        }
        this.mermiler = this.mermiler.filter(m => m.takim === this.kazanan);
        this.olay.push({ t: 'bitti', kazanan: this.kazanan });
    }

    /** İki tarayıcıda hesap ayrıştı mı: durumun kısa özeti. */
    imza(): number {
        let h = Math.round(this.t * 60);
        const kat = (v: number) => { h = Math.imul(h ^ Math.round(v * 64), 16777619) | 0; };
        for (const g of this.gemiler) { kat(g.x); kat(g.z); kat(g.a); kat(g.m.length); kat(g.kokpit.can); }
        kat(this.mermiler.length); kat(this.enkazlar.length);
        return h;
    }
    /** Bütün durum düz veri olarak; `al` ile öbür tarafta aynen kurulur. */
    ver(): string {
        return JSON.stringify({ t: this.t, no: this.no, r: this.r.durum(), k: this.kazanan, m: this.mermiler, d: this.dronlar, y: this.mayinlar, e: this.enkazlar, dl: this.delikler, g: this.gemiler.map(g => ({ ...g, h: 0, u: 0, kokpit: g.kokpit.id, isin: [], beceri: g.beceri.map(b => ({ kod: b.kod, birim: b.birim.map(q => [q.esya, q.bekle]) })) })) });
    }
    al(ham: string): void {
        const d = JSON.parse(ham);
        this.t = d.t; this.no = d.no; this.r.kur(d.r); this.kazanan = d.k; this.mermiler = d.m; this.dronlar = d.d; this.mayinlar = d.y; this.enkazlar = d.e; this.delikler = d.dl;
        d.g.forEach((q: SGemi & { kokpit: unknown }, i: number) => {
            const g = this.gemiler[i], bek = new Map((q.beceri as unknown as { birim: [number, number][] }[]).flatMap(b => b.birim)), kid = q.kokpit as unknown as number;
            Object.assign(g, q, { beceri: g.beceri, h: g.h, u: g.u });
            g.kokpit = g.m.find(m => m.id === kid) ?? g.kokpit;
            const kal = g.kalkan.can;
            this.yenile(g);
            g.kalkan.can = kal;
            for (const b of g.beceri) for (const w of b.birim) w.bekle = bek.get(w.esya) ?? 0;
            this.beceriSay(g);
        });
    }

    /** Kazananın ganimeti: rakipten kopup takılan ya da boşlukta kalan sağlam parçalar. */
    ganimet(takim: number, gemi = -1): { kod: ParcaKod; renk: number; sahip?: string }[] {
        const out: { kod: ParcaKod; renk: number; sahip?: string }[] = [], dost = this.gemiler.filter(g => g.takim === takim).map(g => g.id);
        for (const g of this.gemiler) if (g.takim === takim && (gemi < 0 || g.id === gemi)) for (const m of g.m) if (m.gecici && m.kaynak !== takim) out.push({ kod: m.kod, renk: m.renk, sahip: m.sahip });
        // Boşlukta kalanlar takım arkadaşlarına sırayla
        if (this.kazanan === takim) for (const [i, e] of this.enkazlar.entries()) if (gemi < 0 || dost[i % dost.length] === gemi) for (const m of e.m) if (m.kaynak !== takim) out.push({ kod: m.kod, renk: m.renk, sahip: m.sahip });
        return out;
    }
}
