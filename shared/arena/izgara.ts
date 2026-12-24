// Izgara = gemi. Plandan fiziksel parçalar (modül) çıkar; bağlantı, destek ve uçuş hesabı burada, saf fonksiyonlarla.

import { BOY, DAYANIM, DIS, EN, GUC, HUCRE, tanim, type Esya, type GemiPlani, type ParcaKod, type SilahTanim, type Yer } from './tanim';

export type Hucre = [number, number];

/** Destekler uygulandıktan sonra bir silahın son hâli. */
export interface SilahHesap extends SilahTanim {
    sekme: number;
    yakar: number;
    dondurur: number;
    iletir: number;
    emer: number;
    /** Tetikleyicinin çalıştıracağı beceri modülleri. */
    tetik: number[];
    /** Kirişin ucunda: açıkta durduğu için daha güçlü. */
    ucta: boolean;
    /** Atıştan sonra kendiliğinden tekrar sayısı. */
    ikiz: number;
    destekler: ParcaKod[];
}

export interface Modul {
    id: number;
    kod: ParcaKod;
    renk: number;
    esya: number;
    /** −1 sol kopya, 0 omurga ya da tek, 1 sağ kopya. */
    yan: -1 | 0 | 1;
    hucre: Hucre[];
    d: 0 | 1;
    /** Merkezi (br, gemi yerelinde). */
    mx: number;
    mz: number;
    can: number;
    canMax: number;
    silah: SilahHesap | null;
    bekle: number;
    dolum: number;
    /** Bu ana kadar susturulmuş (savaş saati). */
    sus: number;
    yanik: number;
    yanikGuc: number;
    vurus: number;
    /** Namlu ısısı, 0..1 (Kasırga) ya da biriken hasar (Yutan Kalkan). */
    sicak: number;
    /** Sıradaki ikiz atışlar: kaç tane, ne zaman. */
    ikizN: number;
    ikizT: number;
    /** Dövüşte takıldı: bitince ambara iner. */
    gecici: boolean;
    /** Sönmüş gemide alevin bu parçaya varacağı an; varınca `kul`. */
    alev: number;
    kul: boolean;
    sahip?: string;
    /** Parçanın ilk sahibi olan takım. */
    kaynak: number;
}

/** Yana konan parça iki yana çıkar: her kopya bu payla çalışır. */
export const YAN_GUC = 0.55, YAN_CAN = 0.62;
/** Kiriş ucundaki silahın hasar payı. */
export const UC_GUC = 1.35;

export const anahtar = (x: number, z: number): number => (x + DIS) * (2 * DIS + 1) + (z + DIS);
export const ANAHTAR_SAYI = (2 * DIS + 1) ** 2;

/** Parçanın hücreleri, (0,0)'dan. Dönen yalnız ileri bakmayan parçalardır. */
export function sekil(kod: ParcaKod, d: 0 | 1): Hucre[] {
    const s = tanim(kod).sekil;
    return s.map(([x, z]) => (d ? [z, x] : [x, z]) as Hucre);
}
export const donebilir = (kod: ParcaKod): boolean => {
    const t = tanim(kod);
    return (t.tur === 'govde' || t.tur === 'pasif') && t.sekil.some(([x, z]) => !t.sekil.some(([a, b]) => a === z && b === x));
};

/** Yerin sağ (ya da omurga) hücreleri. Omurgaya eni tek sayı olan ortalanır; çift enli omurgaya konmaz. */
export function yerHucre(y: Yer): Hucre[] {
    const s = sekil(y.esya.kod, y.d), en = Math.max(...s.map(h => h[0])) + 1, kay = y.x === 0 ? -(en - 1) / 2 : 0;
    return s.map(([x, z]) => [x + y.x + kay, z + y.z]);
}

export function gecerli(y: Yer): boolean {
    const s = sekil(y.esya.kod, y.d), en = Math.max(...s.map(h => h[0])) + 1;
    if (y.x === 0 && en % 2 === 0) return false;
    if (y.x < 0) return false;
    return yerHucre(y).every(([x, z]) => Math.abs(x) <= EN && Math.abs(z) <= BOY && (y.x === 0 || x >= 1));
}

export function dolu(plan: GemiPlani, haric?: Yer): Set<number> {
    const s = new Set<number>();
    for (const y of plan.yerler) if (y !== haric) for (const [x, z] of yerHucre(y)) { s.add(anahtar(x, z)); s.add(anahtar(-x, z)); }
    return s;
}

export function sigar(plan: GemiPlani, y: Yer, haric?: Yer): boolean {
    if (!gecerli(y)) return false;
    const d = dolu(plan, haric);
    return yerHucre(y).every(([x, z]) => !d.has(anahtar(x, z)));
}

const YON: readonly Hucre[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** Kokpite bağlı olan yerler. */
export function bagliYerler(plan: GemiPlani): Set<Yer> {
    const sahip = new Map<number, Yer>();
    for (const y of plan.yerler) for (const [x, z] of yerHucre(y)) { sahip.set(anahtar(x, z), y); sahip.set(anahtar(-x, z), y); }
    const kok = plan.yerler.find(y => y.esya.kod === 'kokpit'), gor = new Set<Yer>();
    if (!kok) return gor;
    const sira = [kok];
    gor.add(kok);
    // Aynalı kopyalar birlikte bağlıdır: biri değerse ikisi de değer.
    while (sira.length) {
        const y = sira.pop()!;
        for (const [x, z] of yerHucre(y)) for (const [dx, dz] of YON) {
            const k = sahip.get(anahtar(x + dx, z + dz));
            if (k && !gor.has(k)) { gor.add(k); sira.push(k); }
        }
    }
    return gor;
}

// ---------------------------------------------------------------- modüller

export function modulYap(id: number, e: Esya, hucre: Hucre[], yan: -1 | 0 | 1, d: 0 | 1, canCarpan = 1): Modul {
    const t = tanim(e.kod), n = hucre.length;
    const canMax = t.can * DAYANIM[e.renk] * (yan ? YAN_CAN : 1) * canCarpan;
    return {
        id, kod: e.kod, renk: e.renk, esya: e.id, yan, hucre, d,
        mx: hucre.reduce((a, h) => a + h[0], 0) / n * HUCRE, mz: hucre.reduce((a, h) => a + h[1], 0) / n * HUCRE,
        can: canMax, canMax, silah: null, bekle: 0, dolum: 0, sus: 0, yanik: 0, yanikGuc: 0, vurus: 0, sicak: 0, ikizN: 0, ikizT: 0, gecici: false, alev: 0, kul: false, sahip: e.sahip, kaynak: 0,
    };
}

/** Plandan modüller; bağlı olmayanlar uçmaz. `kokpitCan`: dövüş ilerledikçe iki tarafın kokpiti de sağlamlaşır. */
/** `hepsi`: bağlı olmayanlar da (hangarda çizmek için). */
export function modullereCevir(plan: GemiPlani, kokpitCan = 1, hepsi = false): Modul[] {
    const bagli = hepsi ? new Set(plan.yerler) : bagliYerler(plan), out: Modul[] = [];
    let id = 0;
    for (const y of plan.yerler) {
        if (!bagli.has(y)) continue;
        const h = yerHucre(y), k = y.esya.kod === 'kokpit' ? kokpitCan : 1;
        if (y.x === 0) out.push(modulYap(id++, y.esya, h, 0, y.d, k));
        else {
            out.push(modulYap(id++, y.esya, h, 1, y.d, k));
            out.push(modulYap(id++, y.esya, h.map(([x, z]) => [-x, z] as Hucre), -1, y.d, k));
        }
    }
    destekle(out);
    return out;
}

export function hucreHaritasi(m: readonly Modul[]): Map<number, Modul> {
    const h = new Map<number, Modul>();
    for (const x of m) for (const c of x.hucre) h.set(anahtar(c[0], c[1]), x);
    return h;
}

export function komsular(m: Modul, h: ReadonlyMap<number, Modul>): Modul[] {
    const s = new Set<Modul>();
    for (const [x, z] of m.hucre) for (const [dx, dz] of YON) {
        const k = h.get(anahtar(x + dx, z + dz));
        if (k && k !== m) s.add(k);
    }
    return [...s];
}

/** Kokpite artık bağlı olmayan parçalar, kopacak kümeler hâlinde. `eksik`: yokmuş gibi sayılan parça (ne düşerdi sorusu). */
export function kopanlar(m: readonly Modul[], eksik?: Modul): Modul[][] {
    const kalan = eksik ? m.filter(x => x !== eksik) : m, h = hucreHaritasi(kalan), gor = new Set<Modul>();
    const yayil = (kok: Modul): Modul[] => {
        const sira = [kok], grup = [kok];
        gor.add(kok);
        while (sira.length) for (const k of komsular(sira.pop()!, h)) if (!gor.has(k)) { gor.add(k); sira.push(k); grup.push(k); }
        return grup;
    };
    const kok = kalan.find(x => x.kod === 'kokpit');
    if (kok) yayil(kok);
    const out: Modul[][] = [];
    for (const x of kalan) if (!gor.has(x)) out.push(yayil(x));
    return out;
}

/** Destekleri değdikleri silahlara işler. Parça takılıp koptukça yeniden çağrılır; bekleme süreleri korunur. */
/** Başka silahı kalmayan geminin kokpit topu bu kadar kat vurur; canlar seviyeyle büyüdüğü için `canKat` ile de çarpılır. */
export const SON_TOP = 3;
export function destekle(m: readonly Modul[], canKat = 1): void {
    const h = hucreHaritasi(m);
    for (const x of m) {
        const t = tanim(x.kod).silah;
        if (!t) continue;
        const g = GUC[x.renk] * (x.yan ? YAN_GUC : 1);
        const s: SilahHesap = { ...t, hasar: t.hasar * g, sekme: 0, yakar: 0, dondurur: 0, iletir: 0, emer: 0, tetik: [], ucta: false, ikiz: 0, destekler: [] };
        const surekli = s.tip === 'isin' || s.tip === 'testere';
        const kom = komsular(x, h), tas = kom.filter(k => tanim(k.kod).tur !== 'destek');
        // Gövdeye yalnız kirişle bağlı silah açıkta durur: kolay koparılır, ama daha sert vurur
        if (x.kod !== 'kokpit' && tas.length && tas.every(k => k.kod === 'kiris' || k.kod === 'uzunkiris')) { s.ucta = true; s.hasar *= UC_GUC; }
        for (const k of kom) {
            const e = 0.75 + 0.25 * GUC[k.renk];   // desteğin rengi etkisini büyütür
            switch (k.kod) {
                case 'cogaltici':
                    if (surekli) s.hasar *= 1 + 0.32 * e;
                    else { s.adet += 2; s.hasar *= (t.adet / (t.adet + 2)) * (1 + 0.36 * e); s.sacilma += s.tip === 'roket' ? 0.3 : 0.16; }
                    break;
                case 'hizlandirici': if (surekli) s.hasar *= 1 + 0.28 * e; else { s.ara /= 1 + 0.34 * e; s.dolum /= 1 + 0.34 * e; } break;
                case 'agirlastirici': if (surekli) s.hasar *= 1 + 0.3 * e; else { s.hasar *= 1 + 0.95 * e; s.ara *= 1.42; s.tepme *= 1.5; } break;
                case 'delici': s.delme += Math.round(1 + e * 0.5); s.hasar *= 1.08; break;
                case 'genisletici': s.r *= 1 + 0.55 * e; s.alan = s.alan ? s.alan * (1 + 0.4 * e) : 11 * e; if (surekli) s.menzil *= 1 + 0.2 * e; break;
                case 'sektirici': s.sekme += Math.round(1 + e * 0.6); break;
                case 'gudumleyici': s.gudum += 1.7 * e; s.menzil *= 1.12; break;
                case 'atesleyici': s.yakar += 0.5 * e; break;
                case 'dondurucu': s.dondurur += 0.32 * e; break;
                case 'iletken': s.iletir += 0.42 * e; break;
                case 'emici': s.emer += 0.16 * e; break;
                case 'ikizleyici': if (surekli) s.hasar *= 1.85; else s.ikiz++; break;
                case 'tetikleyici': for (const b of komsular(k, h)) if (tanim(b.kod).tur === 'beceri') s.tetik.push(b.id); break;
                default: continue;
            }
            s.destekler.push(k.kod);
        }
        x.silah = s;
    }
    // İki gemi birbirini soyunca dakikalarca dolanmasın, silahsız kalan geri dönebilsin
    const sil = m.filter(x => x.silah);
    if (sil.length === 1 && sil[0].kod === 'kokpit') { const s = sil[0].silah!; s.hasar *= SON_TOP * canKat; s.r *= 1.6; }
}

/** Silahın kâğıt üstündeki saniyelik hasarı. */
export const saniyelik = (s: SilahHesap): number =>
    (s.tip === 'isin' || s.tip === 'testere' ? s.hasar : (s.hasar * s.adet * (1 + s.ikiz)) / (s.ara + s.dolum)) * (1 + Math.min(1.2, s.delme * 0.16) + s.sekme * 0.3 + s.iletir + s.yakar * 0.5);

export interface UcusHesap { hiz: number; donus: number; kutle: number; itki: number; yaricap: number }

export function ucus(m: readonly Modul[]): UcusHesap {
    let kutle = 0, itki = 0, don = 0, r2 = 0;
    for (const x of m) {
        const t = tanim(x.kod), k = x.yan ? 0.5 : 1;
        kutle += t.kutle * k;
        itki += (t.itki ?? 0) * k * (1 + 0.22 * x.renk);
        if (x.kod === 'yanitici') don += 3.4 * k * (1 + 0.2 * x.renk);
        for (const [a, b] of x.hucre) r2 = Math.max(r2, a * a + b * b);
    }
    const oran = itki / (kutle + 2), yaricap = Math.sqrt(r2) * HUCRE + 8;
    return { kutle, itki, yaricap, hiz: 58 + 104 * Math.min(1.45, oran) ** 0.75, donus: Math.min(5.6, 1.5 + 2.3 * Math.min(1.3, oran) + (24 * don) / (kutle + 14)) };
}

export interface GemiOzet { can: number; hiz: number; guc: number; donus: number; kutle: number; parca: number }
export function ozet(plan: GemiPlani): GemiOzet {
    const m = modullereCevir(plan), u = ucus(m);
    return { can: Math.round(m.reduce((a, x) => a + x.canMax, 0)), hiz: Math.round(u.hiz), donus: u.donus, kutle: u.kutle, guc: Math.round(m.reduce((a, x) => a + (x.silah ? saniyelik(x.silah) : 0), 0)), parca: plan.yerler.length };
}

// ---------------------------------------------------------------- kendiliğinden yerleştirme

/** Parçanın plana en iyi oturduğu yer: silah öne, motor arkaya, zırh öne ve dışa, destek silaha. Rakip üreticisi ve "kendin diz" düğmesi kullanır. */
export function enIyiYer(plan: GemiPlani, esya: Esya, rast: () => number, yanTercih = 0, degsin?: Yer, ek: { yalniz?: ReadonlySet<Yer>; en?: number; boy?: number } = {}): Yer | null {
    const d = dolu(plan), t = tanim(esya.kod);
    const sahip = new Map<number, Yer>();
    for (const y of plan.yerler) for (const [x, z] of yerHucre(y)) { sahip.set(anahtar(x, z), y); sahip.set(anahtar(-x, z), y); }
    let en: Yer | null = null, enP = -1e9;
    for (const dn of (donebilir(esya.kod) ? [0, 1] : [0]) as (0 | 1)[]) for (let x = 0; x <= EN; x++) for (let z = -BOY; z <= BOY; z++) {
        const y: Yer = { esya, x, z, d: dn };
        if (!gecerli(y)) continue;
        const h = yerHucre(y);
        if (h.some(([a, b]) => d.has(anahtar(a, b)))) continue;
        const kom = new Set<Yer>();
        for (const [a, b] of h) for (const [dx, dz] of YON) { const k = sahip.get(anahtar(a + dx, b + dz)); if (k) kom.add(k); }
        if (!kom.size || (degsin && !kom.has(degsin))) continue;
        if (ek.yalniz && [...kom].some(k => !ek.yalniz!.has(k))) continue;
        const ust = Math.max(...h.map(q => q[1])), alt = Math.min(...h.map(q => q[1])), dis = Math.max(...h.map(q => Math.abs(q[0])));
        const onAcik = !h.some(([a, b]) => { for (let q = b + 1; q <= BOY; q++) if (d.has(anahtar(a, q))) return true; return false; });
        const arkaAcik = !h.some(([a, b]) => { for (let q = b - 1; q >= -BOY; q--) if (d.has(anahtar(a, q))) return true; return false; });
        const silahK = [...kom].filter(k => tanim(k.esya.kod).tur === 'silah').length;
        let p = rast() * 2 - Math.hypot(dis * 0.8, (ust + alt) / 2) * 0.5 - Math.max(0, Math.abs((ust + alt) / 2) - 3) * 0.7 + kom.size * 0.45 - Math.abs((x ? 1 : 0) - yanTercih) * 2.2;
        switch (t.tur) {
            case 'silah': p += ust * 0.45 + (onAcik ? 2.6 : -2) + (esya.kod === 'testere' ? ust * 0.7 + 2 : 0); break;
            case 'motor': p += -alt * 0.45 + (arkaAcik ? 2.8 : -3.5); break;
            case 'beceri': p += esya.kod === 'kanca' ? ust * 0.7 + (onAcik ? 2 : -2) : -alt * 0.4 + (esya.kod === 'atilma' && arkaAcik ? 2 : 0); break;
            case 'destek': p += silahK * 5 + (silahK ? 0 : -4) - ust * 0.2; break;
            case 'govde': p += t.can > 90 ? ust * 0.55 + (onAcik ? 1.8 : 0) : dis * 0.5 + (x ? 1.4 : -2) + (dn ? 1.5 : 0); break;
            case 'pasif': p += -Math.hypot(dis, ust) * 0.5; break;
        }
        p += (ek.en ?? 0) * dis + (ek.boy ?? 0) * (ust + alt) / 2;
        if (degsin) p += dis * 1.1;   // kirişin ucuna, gövdenin dibine değil
        if (p > enP) { enP = p; en = y; }
    }
    return en;
}

/** Kopan kol dağılmadan, kendi dizilişiyle takılır: destekleri silahına bağlı kalır. Bütün sığmazsa null. */
export function takilacakGrup(m: readonly Modul[], grup: readonly Modul[], lx: number, lz: number): [number, number] | null {
    const h = hucreHaritasi(m), aday = new Set<number>(), g = grup.flatMap(q => q.hucre);
    for (const x of m) if (!x.kul) for (const [a, b] of x.hucre) for (const [dx, dz] of YON) if (!h.has(anahtar(a + dx, b + dz))) aday.add(anahtar(a + dx, b + dz));
    const gx = g.reduce((a, c) => a + c[0], 0) / g.length, gz = g.reduce((a, c) => a + c[1], 0) / g.length, bak = new Set<number>();
    let en: [number, number] | null = null, enP = 1e9;
    for (const k of aday) {
        const ax = Math.floor(k / (2 * DIS + 1)) - DIS, az = (k % (2 * DIS + 1)) - DIS;
        for (const [cx, cz] of g) {
            const ox = ax - cx, oz = az - cz, kk = (ox + 40) * 100 + oz + 40;
            if (bak.has(kk)) continue;
            bak.add(kk);
            const p = Math.hypot((gx + ox) * HUCRE - lx, (gz + oz) * HUCRE - lz) + Math.hypot(gx + ox, gz + oz) * HUCRE * 0.35;
            if (p >= enP || g.some(([a, b]) => Math.abs(a + ox) > DIS - 1 || Math.abs(b + oz) > DIS - 1 || h.has(anahtar(a + ox, b + oz)))) continue;
            enP = p; en = [ox, oz];
        }
    }
    return en;
}

/** Dövüşte: kopan parçanın gemiye değdiği yere en yakın boş yer. Aynalanmaz, tek ve tam güçtür. */
export function takilacakYer(m: readonly Modul[], kod: ParcaKod, lx: number, lz: number): { hucre: Hucre[]; d: 0 | 1 } | null {
    const h = hucreHaritasi(m), aday = new Set<number>(), t = tanim(kod);
    for (const x of m) for (const [a, b] of x.hucre) for (const [dx, dz] of YON) if (!h.has(anahtar(a + dx, b + dz))) aday.add(anahtar(a + dx, b + dz));
    let en: { hucre: Hucre[]; d: 0 | 1 } | null = null, enP = 1e9;
    for (const d of (donebilir(kod) ? [0, 1] : [0]) as (0 | 1)[]) {
        const s = sekil(kod, d);
        for (const k of aday) {
            const ax = Math.floor(k / (2 * DIS + 1)) - DIS, az = (k % (2 * DIS + 1)) - DIS;
            for (const [ox, oz] of s) {
                const hc = s.map(([a, b]) => [ax + a - ox, az + b - oz] as Hucre);
                if (hc.some(([a, b]) => Math.abs(a) > DIS - 1 || Math.abs(b) > DIS - 1 || h.has(anahtar(a, b)))) continue;
                const mx = hc.reduce((q, c) => q + c[0], 0) / hc.length * HUCRE, mz = hc.reduce((q, c) => q + c[1], 0) / hc.length * HUCRE;
                const p = Math.hypot(mx - lx, mz - lz) + Math.hypot(mx, mz) * 0.5 - (t.tur === 'silah' ? mz * 0.25 : t.tur === 'motor' ? -mz * 0.3 : 0);
                if (p < enP) { enP = p; en = { hucre: hc, d }; }
            }
        }
    }
    return en;
}
