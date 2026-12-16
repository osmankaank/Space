// ÇÖKÜŞ — 4 Çevre Biyomu (Three.js YOK · deterministik · 20 Hz sunucu simülasyonu):
//   1. `kayalik`: Çarpışmalı siper asteroitleri (ateşi keser) + vurulunca patlayan Plazma Kristal asteroitleri.
//   2. `iyon`: Yavaş kayan iyon bulutları (düşman kilidini kırar, fark etme -%65, kalkan dolumu durur).
//   3. `korona`: 22 sn döngülü haberli Güneş Patlaması Dalgası (enkaz/kaya gölgesi korur, ısı +%35 kritik / yanık).
//   4. `notron`: Radyal + girdap çekim akıntısı + dönen Nötron Jet Konisi (kenarda 2.5 sn → 1× 2× Hyperspace menzili).

import { D } from './denge';
import type { MoonKind, PlanetKind, StarType } from './sistem';
import type { ScPoiTur } from './supercruise';

export type BiyomTur = 'yok' | 'kayalik' | 'iyon' | 'korona' | 'notron' | 'gaz' | 'harabe';

export interface HarabeTareti {
    id: number;
    x: number;
    z: number;
    r: number;
    cd: number;
}

export interface BiyomKaya {
    id: number;
    x: number;
    z: number;
    r: number;
    plazma: boolean;
    can: number;
    maxCan: number;
    olu: boolean;
}

export interface IyonBulutu {
    id: number;
    x: number;
    z: number;
    vx: number;
    vz: number;
    r: number;
}

export type ParlamaFaz = 'sakin' | 'uyari' | 'aktif';

export interface BiyomDurum {
    tur: BiyomTur;
    kayalar: BiyomKaya[];
    bulutlar: IyonBulutu[];
    /** Kadim Harabe otomatik savunma taretleri (hem oyuncuya hem düşmana ateş eder). */
    taretler: HarabeTareti[];
    /** Güneş patlaması döngü sayacı (0..22 sn). */
    parlamaT: number;
    parlamaFaz: ParlamaFaz;
    /** Patlama ışınının geldiği açı (rad). */
    parlamaAci: number;
    /** Dönen çift kutuplu nötron jeti açısı (rad). */
    jetAci: number;
}

export interface BiyomPaket {
    tur: BiyomTur;
    /** [id, x, z, r, plazma 0/1, canOran 0..100] */
    k?: [number, number, number, number, 0 | 1, number][];
    /** [x, z, r] */
    b?: [number, number, number][];
    /** [faz 0=sakin/1=uyari/2=aktif, aci, kalanSn] */
    p?: [0 | 1 | 2, number, number];
    /** Nötron jet açısı + merkez x,z */
    j?: [number, number, number];
    /** Kadim Harabe taretleri: [x, z, r] */
    tr?: [number, number, number][];
}

export const BIYOM_ADI: Record<BiyomTur, string> = {
    yok: '',
    kayalik: 'Asteroit Siperi',
    iyon: 'İyon Fırtınası',
    korona: 'Korona Patlaması',
    notron: 'Nötron Girdabı',
    gaz: 'Gaz Fırtınası',
    harabe: 'Kadim Harabe',
};

const PI2 = Math.PI * 2;
const PARLAMA_DONEM = 22;
const PARLAMA_UYARI_BAS = 15.5;
const PARLAMA_AKTIF_BAS = 19.0;

export function biyomSec(
    poiTur: ScPoiTur,
    planetKind?: PlanetKind,
    moonKind?: MoonKind,
    starKind?: StarType,
    tohum = 0,
): BiyomTur {
    if (poiTur === 'han') return 'yok';
    if (poiTur === 'yildiz') {
        return starKind === 'notron' || starKind === 'karadelik' ? 'notron' : 'korona';
    }
    if (poiTur === 'kusak') return 'kayalik';
    if (poiTur === 'ay') {
        if (moonKind === 'iyon' || moonKind === 'buzul') return 'iyon';
        if (moonKind === 'volkanik') return 'korona';
        return (Math.abs(Math.floor(tohum)) & 1) === 1 ? 'harabe' : 'kayalik';
    }
    if (poiTur === 'gezegen') {
        if (starKind === 'notron' || starKind === 'karadelik') return 'notron';
        if (planetKind === 'gaz') return 'gaz';
        if (planetKind === 'volkanik') return 'korona';
        if (planetKind === 'buzul' || planetKind === 'okyanus') return 'iyon';
        return (Math.abs(Math.floor(tohum)) & 1) === 1 ? 'harabe' : 'kayalik';
    }
    return 'kayalik';
}

export function biyomKur(
    tur: BiyomTur,
    cx: number,
    cz: number,
    yariCap: number,
    zar: () => number,
    seviye = 1,
): BiyomDurum {
    if (tur === 'yok') {
        return { tur: 'yok', kayalar: [], bulutlar: [], taretler: [], parlamaT: 0, parlamaFaz: 'sakin', parlamaAci: 0, jetAci: 0 };
    }
    const durum: BiyomDurum = {
        tur,
        kayalar: [],
        bulutlar: [],
        taretler: [],
        parlamaT: zar() * 10,
        parlamaFaz: 'sakin',
        parlamaAci: zar() * PI2,
        jetAci: zar() * PI2,
    };

    if (tur === 'kayalik') {
        // 7 çarpışmalı siper kayası + 3 patlayıcı Plazma Kristali
        const toplam = 10;
        for (let i = 0; i < toplam; i++) {
            const plazma = i >= 7;
            const aci = (i / toplam) * PI2 + (zar() - 0.5) * 0.45;
            const dist = 420 + zar() * Math.min(2600, yariCap * 0.65);
            const r = plazma ? 56 + zar() * 24 : 78 + zar() * 52;
            const maxCan = plazma ? Math.round(900 * (1 + (seviye - 1) * 0.35)) : 1e9;
            durum.kayalar.push({
                id: i + 1,
                x: Math.round(cx + Math.cos(aci) * dist),
                z: Math.round(cz + Math.sin(aci) * dist),
                r: Math.round(r),
                plazma,
                can: maxCan,
                maxCan,
                olu: false,
            });
        }
    } else if (tur === 'iyon') {
        for (let i = 0; i < 3; i++) {
            const aci = (i / 3) * PI2 + zar() * 0.8;
            const dist = 520 + zar() * Math.min(1800, yariCap * 0.48);
            const hareketAci = zar() * PI2;
            const hiz = 22 + zar() * 18;
            durum.bulutlar.push({
                id: i + 1,
                x: Math.round(cx + Math.cos(aci) * dist),
                z: Math.round(cz + Math.sin(aci) * dist),
                vx: Math.cos(hareketAci) * hiz,
                vz: Math.sin(hareketAci) * hiz,
                r: Math.round(340 + zar() * 100),
            });
        }
    } else if (tur === 'korona') {
        // Gölge konisi sağlayan 4 büyük kaya/siper (güneş parlamasından saklanmak için)
        for (let i = 0; i < 4; i++) {
            const aci = (i / 4) * PI2 + zar() * 0.5;
            const dist = 620 + zar() * Math.min(1700, yariCap * 0.45);
            durum.kayalar.push({
                id: i + 1,
                x: Math.round(cx + Math.cos(aci) * dist),
                z: Math.round(cz + Math.sin(aci) * dist),
                r: Math.round(95 + zar() * 35),
                plazma: false,
                can: 1e9,
                maxCan: 1e9,
                olu: false,
            });
        }
    } else if (tur === 'gaz') {
        // 4 dönen gaz fırtınası kuşağı (kalkanı %50 sınırlar + gizlilik sağlar)
        for (let i = 0; i < 4; i++) {
            const aci = (i / 4) * PI2 + zar() * 0.6;
            const dist = 560 + zar() * Math.min(1850, yariCap * 0.5);
            const hareketAci = zar() * PI2;
            const hiz = 30 + zar() * 20;
            durum.bulutlar.push({
                id: i + 1,
                x: Math.round(cx + Math.cos(aci) * dist),
                z: Math.round(cz + Math.sin(aci) * dist),
                vx: Math.cos(hareketAci) * hiz,
                vz: Math.sin(hareketAci) * hiz,
                r: Math.round(380 + zar() * 110),
            });
        }
    } else if (tur === 'harabe') {
        // 5 kadim monolit siperi + 3 otomatik tarafsız savunma tareti
        for (let i = 0; i < 5; i++) {
            const aci = (i / 5) * PI2 + zar() * 0.4;
            const dist = 520 + zar() * Math.min(1900, yariCap * 0.5);
            durum.kayalar.push({
                id: i + 1,
                x: Math.round(cx + Math.cos(aci) * dist),
                z: Math.round(cz + Math.sin(aci) * dist),
                r: Math.round(88 + zar() * 32),
                plazma: false,
                can: 1e9,
                maxCan: 1e9,
                olu: false,
            });
        }
        for (let i = 0; i < 3; i++) {
            const aci = (i / 3) * PI2 + 0.5 + zar() * 0.4;
            const dist = 820 + zar() * Math.min(1500, yariCap * 0.44);
            durum.taretler.push({
                id: i + 1,
                x: Math.round(cx + Math.cos(aci) * dist),
                z: Math.round(cz + Math.sin(aci) * dist),
                r: 420,
                cd: 0.8 + zar() * 1.4,
            });
        }
    }
    return durum;
}

export function biyomKaydir(b: BiyomDurum, dx: number, dz: number): void {
    for (const k of b.kayalar) { k.x += dx; k.z += dz; }
    for (const c of b.bulutlar) { c.x += dx; c.z += dz; }
    for (const t of b.taretler) { t.x += dx; t.z += dz; }
}

export function biyomZamanAdimi(b: BiyomDurum, cx: number, cz: number, yariCap: number, dt: number): void {
    if (b.tur === 'iyon' || b.tur === 'gaz') {
        const sinir = Math.max(900, yariCap * 0.68);
        for (const c of b.bulutlar) {
            c.x += c.vx * dt;
            c.z += c.vz * dt;
            const dx = c.x - cx, dz = c.z - cz;
            const d = Math.hypot(dx, dz);
            if (d > sinir) {
                const nx = dx / d, nz = dz / d;
                const dot = c.vx * nx + c.vz * nz;
                if (dot > 0) {
                    c.vx -= 2 * dot * nx;
                    c.vz -= 2 * dot * nz;
                }
            }
        }
    } else if (b.tur === 'korona' && D.GUNES_PATLAMASI) {
        b.parlamaT += dt;
        if (b.parlamaT >= PARLAMA_DONEM) {
            b.parlamaT -= PARLAMA_DONEM;
            b.parlamaAci = (b.parlamaAci + 1.15) % PI2;
        }
        b.parlamaFaz = b.parlamaT >= PARLAMA_AKTIF_BAS ? 'aktif'
            : b.parlamaT >= PARLAMA_UYARI_BAS ? 'uyari' : 'sakin';
    } else if (b.tur === 'notron') {
        b.jetAci = (b.jetAci + 0.28 * dt) % PI2;
    }
}

/** İki nokta arasındaki doğru parçası canlı bir siper kayasını kesiyor mu? */
export function isikKesildiMi(b: BiyomDurum, x1: number, z1: number, x2: number, z2: number): BiyomKaya | null {
    if (b.kayalar.length === 0) return null;
    const dx = x2 - x1, dz = z2 - z1;
    const l2 = dx * dx + dz * dz;
    if (l2 < 1) return null;
    for (const k of b.kayalar) {
        if (k.olu) continue;
        const t = Math.max(0, Math.min(1, ((k.x - x1) * dx + (k.z - z1) * dz) / l2));
        const px = x1 + dx * t - k.x;
        const pz = z1 + dz * t - k.z;
        if (px * px + pz * pz <= k.r * k.r) return k;
    }
    return null;
}

/** Nokta herhangi bir İyon Bulutu içinde mi? */
export function iyonIcindeMi(b: BiyomDurum, x: number, z: number): boolean {
    if (b.tur !== 'iyon') return false;
    for (const c of b.bulutlar) {
        const dx = x - c.x, dz = z - c.z;
        if (dx * dx + dz * dz <= c.r * c.r) return true;
    }
    return false;
}

/** Nokta herhangi bir Gaz Fırtınası kuşağı içinde mi? */
export function gazIcindeMi(b: BiyomDurum, x: number, z: number): boolean {
    if (b.tur !== 'gaz') return false;
    for (const c of b.bulutlar) {
        const dx = x - c.x, dz = z - c.z;
        if (dx * dx + dz * dz <= c.r * c.r) return true;
    }
    return false;
}

/** Güneş patlamasında nokta herhangi bir siperin (kaya veya enkaz) gölge konisinde mi? */
export function golgedeMi(
    siperler: readonly { x: number; z: number; r: number }[],
    x: number,
    z: number,
    parlamaAci: number,
): boolean {
    // Işın parlamaAci yönünden geliyor → gölge ters yönde (cos, sin) uzanır
    const gx = Math.cos(parlamaAci), gz = Math.sin(parlamaAci);
    for (const s of siperler) {
        const rx = x - s.x, rz = z - s.z;
        const ileri = rx * gx + rz * gz;
        if (ileri <= 0 || ileri > 950) continue;
        const yan = Math.abs(-rx * gz + rz * gx);
        if (yan <= s.r * (1 + ileri * 0.00035)) return true;
    }
    return false;
}

/** Noktanın çift kutuplu nötron jetiyle açısal uzaklığı (rad, 0..PI/2). */
export function jetAciFarki(jetAci: number, cx: number, cz: number, x: number, z: number): { dist: number; fark: number } {
    const dx = x - cx, dz = z - cz;
    const dist = Math.hypot(dx, dz);
    if (dist < 1) return { dist: 0, fark: 0 };
    const a = Math.atan2(dz, dx);
    const norm = (v: number) => {
        let d = (v + Math.PI) % PI2;
        if (d < 0) d += PI2;
        return Math.abs(d - Math.PI);
    };
    const f1 = norm(a - jetAci);
    const f2 = norm(a - (jetAci + Math.PI));
    return { dist, fark: Math.min(f1, f2) };
}

export function biyomPaketle(b: BiyomDurum, cx: number, cz: number): BiyomPaket | undefined {
    if (b.tur === 'yok') return undefined;
    const out: BiyomPaket = { tur: b.tur };
    if (b.kayalar.length) {
        out.k = b.kayalar.filter(k => !k.olu).map(k => [
            k.id, Math.round(k.x), Math.round(k.z), Math.round(k.r),
            k.plazma ? 1 : 0, Math.round((k.can / Math.max(1, k.maxCan)) * 100),
        ]);
    }
    if (b.bulutlar.length) {
        out.b = b.bulutlar.map(c => [Math.round(c.x), Math.round(c.z), Math.round(c.r)]);
    }
    if (b.tur === 'korona') {
        const fazKod: 0 | 1 | 2 = b.parlamaFaz === 'aktif' ? 2 : b.parlamaFaz === 'uyari' ? 1 : 0;
        const kalan = b.parlamaFaz === 'aktif' ? Math.max(0, PARLAMA_DONEM - b.parlamaT)
            : b.parlamaFaz === 'uyari' ? Math.max(0, PARLAMA_AKTIF_BAS - b.parlamaT)
            : Math.max(0, PARLAMA_UYARI_BAS - b.parlamaT);
        out.p = [fazKod, Math.round(b.parlamaAci * 100) / 100, Math.round(kalan * 10) / 10];
    }
    if (b.tur === 'notron') {
        out.j = [Math.round(b.jetAci * 100) / 100, Math.round(cx), Math.round(cz)];
    }
    if (b.taretler.length) {
        out.tr = b.taretler.map(t => [Math.round(t.x), Math.round(t.z), Math.round(t.r)]);
    }
    return out;
}
