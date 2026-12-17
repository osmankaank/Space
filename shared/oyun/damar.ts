// Damar: kuşaktaki kristal dizisi. Kristal düşman gibi seçilir ve vurulur ama kıpırdamaz, saldırmaz.
// Kırılan kristal en yakın iki komşusunu 6 sn parlatır; parlayanı kıran zinciri büyütür. Her kırık gürültüdür:
// zincir uzadıkça daha çok ve daha sert düşman gelir. Bırakıp gitmek her an serbest.
import { seviyeHasar } from './denge';
import { ALAN_KODU, madenBirak, objDusmanDogur, type Dunya, type Dusman, type DusmanTur } from './dunya';
import { liderYap } from './ekler';
import type { MadenTur } from './maden';
import { zarci } from './sistem';

export interface Damar {
    tur: MadenTur;
    zengin: 1 | 2 | 3;
    /** Kristallerin düşman id'leri, sırayla; kırılan 0. */
    kristal: number[];
    zincir: number;
    /** Parlamanın kalan süresi (sn). */
    pencere: number;
    /** Yıldızın uzman düşmanları. */
    bekci: readonly DusmanTur[];
    /** Parlak Damar sinyali: iki kat maden, ilk gelen grubun lideri ekli. */
    bol?: boolean;
    /** Evrenin yarım saatlik kayda yazdığı son maske. */
    yazilan: number;
    /** Kayıtlara ve görevlere sayılan en uzun zincir. */
    sayilan: number;
    /** İridyum: kırılan kristalin yeri gemileri çeker. */
    cekim: { x: number; z: number; kalan: number } | null;
}

const ADET = 7, ARA = [460, 580] as const, PARLAK = 2, CARPAN = [0, 1, 1.5, 2.5] as const;
/** Zincirin bu kırığında fazladan maden. */
const ESIK: Record<number, number> = { 3: 1, 5: 2, 7: 3 };
/** Zincirin n'inci kırığında gelen düşman sayısı (tools/denge.mts ile ölçüldü). */
const GELEN = [0, 2, 2, 2, 3, 3, 3, 4], GELIS_UZAK = 520;
/** Kırılan kristalin tepki hasarı (seviye 1). */
const TEPKI = 480;
const CEKIM = { r: 650, hiz: 90, sure: 2 };
export const parlamaSuresi = (tur: MadenTur): number => tur === 'oniks' ? 4.5 : 6;

/** `kirik`: bu yarım saatte daha önce kırılanların maskesi. */
export function damarKur(w: Dunya, tohum: number, tur: MadenTur, zengin: 1 | 2 | 3, bekci: readonly DusmanTur[], kirik = 0): Damar {
    const z = zarci(tohum), kristal: number[] = [];
    let a = z() * Math.PI * 2, x = w.merkezX + Math.sin(a) * 700, zz = w.merkezZ + Math.cos(a) * 700;
    a += Math.PI * (0.6 + z() * 0.8);
    for (let i = 0; i < ADET; i++) {
        if (kirik >> i & 1) kristal.push(0);
        else {
            const k = objDusmanDogur(w, 'kristal', x, zz);
            k.saldirgan = false;
            k.inatci = false;
            kristal.push(k.id);
        }
        a += (z() - 0.5) * 1.7;
        const r = ARA[0] + z() * (ARA[1] - ARA[0]);
        x += Math.sin(a) * r;
        zz += Math.cos(a) * r;
    }
    const d: Damar = { tur, zengin, kristal, zincir: 0, pencere: 0, bekci, yazilan: kirik, sayilan: 0, cekim: null };
    w.damarlar.push(d);
    return d;
}

/** Kırılan kristaller, bit bit. */
export const damarMaskesi = (d: Damar): number => d.kristal.reduce((m, id, i) => (id ? m : m | 1 << i), 0);
export const DAMAR_BITTI = (1 << ADET) - 1;

export function damarAdim(w: Dunya, dt: number): void {
    for (const d of w.damarlar) {
        const c = d.cekim;
        if (c) {
            for (const g of Object.values(w.gemiler)) {
                const dx = c.x - g.x, dz = c.z - g.z, u = Math.hypot(dx, dz), adim = CEKIM.hiz * dt;
                if (g.olu || u > CEKIM.r || u < adim) continue;
                g.x += dx / u * adim;
                g.z += dz / u * adim;
            }
            if ((c.kalan -= dt) <= 0) d.cekim = null;
        }
        if (d.pencere <= 0) continue;
        d.pencere = Math.max(0, d.pencere - dt);
        if (d.pencere > 0) continue;
        d.zincir = 0;
        for (const q of w.dusmanlar) if (q.parlak && d.kristal.includes(q.id)) q.parlak = false;
    }
}

/** Kristal kırıldı: zincir, tepki, gürültü; madeni yere düşer, zincir sürüyorsa herkese 1 Öz. */
export function kristalKirildi(w: Dunya, k: Dusman, kim: string | null): void {
    const d = w.damarlar.find(q => q.kristal.includes(k.id));
    if (!d) return;
    d.kristal[d.kristal.indexOf(k.id)] = 0;
    d.zincir = k.parlak ? d.zincir + 1 : 1;
    d.pencere = parlamaSuresi(d.tur);
    const uzak = (q: Dusman) => Math.hypot(q.x - k.x, q.z - k.z);
    const kalan = w.dusmanlar.filter(q => !q.olu && q !== k && d.kristal.includes(q.id)).sort((a, b) => uzak(a) - uzak(b));
    kalan.forEach((q, i) => { q.parlak = i < PARLAK; });

    // Tepki: yıldızın karakteri
    const alan = (sekil: 0 | 1 | 2, r: number, r2: number, sure: number, x2 = 0, z2 = 0) => w.alanlar.push({
        id: w.sonrakiId++, sekil, x: k.x, z: k.z, r, r2, x2, z2, kalan: sure, toplam: sure, hasar: TEPKI * seviyeHasar(w.seviye),
    });
    if (d.tur === 'yakut') alan(0, 150, 0, 1.2);
    else if (d.tur === 'elmas') alan(1, 110, 300, 1.4);
    else if (d.tur === 'kobalt' && kalan.length) alan(2, 55, 0, 1.1, kalan[0].x, kalan[0].z);
    else if (d.tur === 'iridyum') { d.cekim = { x: k.x, z: k.z, kalan: CEKIM.sure }; alan(0, 190, 0, CEKIM.sure); }

    if (kim) {
        // Gürültü: zincir büyüdükçe gelenler artar; 4. kırıktan sonra yıldızın uzmanı, 7.'de bir Elit
        const z = Math.min(7, d.zincir);
        for (let i = 0; i < GELEN[z] + (d.tur === 'oniks' ? 1 : 0); i++) {
            const a = w.zar() * Math.PI * 2;
            const tur: DusmanTur = i > 0 || (z < 4 && d.tur !== 'oniks') ? (z >= 3 || (z >= 2 && w.seviye >= 2) ? 'avci' : 'suru')
                : z >= 7 ? 'elit' : d.bekci[Math.floor(w.zar() * d.bekci.length) % d.bekci.length];
            const q = objDusmanDogur(w, tur, k.x + Math.sin(a) * GELIS_UZAK, k.z + Math.cos(a) * GELIS_UZAK, kim);
            q.inatci = false;
            if (i === 0 && (z >= 5 || d.bol === true)) liderYap(w, [q], d.bol && z === 1 ? 1 : 0);
        }
        if (d.tur === 'bakir') objDusmanDogur(w, 'suru', k.x, k.z, kim).inatci = false;
    }
    w.olaylar.push(['b', Math.round(k.x), Math.round(k.z), 60 + 14 * d.zincir, ALAN_KODU.kristal]);
    madenBirak(w, k.x, k.z, d.tur, Math.round((1 + (ESIK[d.zincir] ?? 0)) * CARPAN[d.zengin]) * (d.bol ? 2 : 1));
    if (d.zincir >= 2) for (const g of Object.values(w.gemiler)) if (!g.olu) w.kazanc.oz[g.id] = (w.kazanc.oz[g.id] ?? 0) + 1;
}
