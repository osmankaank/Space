// Yapay pilot. İnsanla aynı girdiyi verir: gidiş yönü, nişan, ateş, beceri. Tepkisi insandan hızlı değildir.

import { tanim } from './tanim';
import { kopanlar, type Modul } from './izgara';
import { DT, aciFark, rastgele, type Girdi, type SGemi, type Savas } from './savas';

export interface Huy {
    /** 0 acemi, 1 usta: nişan, kaçış, tepki. */
    beceri: number;
    /** Kopan parçaları toplar mı. */
    toplar: boolean;
    /** Uzaklık tercihi çarpanı: <1 üstüne gelir, >1 uzak durur. */
    mesafe: number;
    /** Kokpite düşkünlük, 0..1. Düşükse parça parça söker. */
    kokpit: number;
}
export const HUY: Huy = { beceri: 0.5, toplar: true, mesafe: 1, kokpit: 0.4 };

const DEGER: Record<string, number> = { silah: 5, beceri: 3.5, pasif: 3.5, destek: 2.5, motor: 2.5, govde: 0.8, cekirdek: 0 };
export const parcaDegeri = (m: Pick<Modul, 'kod' | 'renk' | 'yan'>): number => (DEGER[tanim(m.kod).tur] ?? 1) * (tanim(m.kod).ozel ? 3 : 1) * (1 + m.renk * 0.6) * (m.yan ? 0.6 : 1);

export class Pilot {
    private r: () => number;
    private yon = 1;
    private yonT = 0;
    private kararT = 0;
    private hedefModul: Modul | null = null;
    private hedefT = 0;
    private sapX = 0; private sapZ = 0; private sapHX = 0; private sapHZ = 0; private sapT = 0;
    private g: Girdi = { yx: 0, yz: 0, ax: 0, az: 0, ates: false, beceri: 0 };
    private kacT = 0; private kacX = 0; private kacZ = 0;
    private gormek: { x: number; z: number; vx: number; vz: number }[] = [];

    constructor(private huy: Huy, tohum: number) {
        this.r = rastgele(tohum);
        this.yon = this.r() < 0.5 ? -1 : 1;
    }

    karar(s: Savas, b: SGemi): Girdi {
        b.toplar = this.huy.toplar || b.dokunulmaz > 0;   // kokpiti fırlayan her pilot parça arar
        const h = s.gemiler.filter(q => !q.olu && !q.sonuk && q.takim !== b.takim).sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z))[0];
        if (!h) return this.kurtar(s, b);
        const us = this.huy.beceri;
        // Rakibi tepki süresi kadar geç görür
        this.gormek.push({ x: h.x, z: h.z, vx: h.vx, vz: h.vz });
        const gec = Math.round((0.34 - 0.2 * us) / DT), o = this.gormek.length > gec ? this.gormek.shift()! : this.gormek[0];
        const dx = o.x - b.x, dz = o.z - b.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;

        if ((this.kararT -= DT) <= 0) { this.kararT = 0.12; this.hareket(s, b, h, d, ux, uz); }
        this.nisan(s, b, h, o, d);
        this.beceri(s, b, h, d);
        return this.g;
    }

    /** Yalnız yanan gemi kaldı: alev varmadan en değerli kolu kesmeye çalışır, kopanı toplar. */
    private kurtar(s: Savas, b: SGemi): Girdi {
        this.g.beceri = 0; this.g.ates = false; this.g.yx = this.g.yz = 0;
        const h = s.gemiler.find(q => q.sonuk && q.takim !== b.takim);
        if (!h) return this.g;
        let en: Modul | null = null, ep = 0;
        for (const m of h.m) { if (m.kul || m.can <= 0) continue; const p = kopanlar(h.m, m).flat().filter(q => !q.kul).reduce((a, q) => a + parcaDegeri(q), 0) / (m.can + 10); if (p > ep) { ep = p; en = m; } }
        if (!en) return this.g;
        const [x, z] = s.modulYeri(h, en);
        this.g.ax = x; this.g.az = z; this.g.ates = Math.abs(aciFark(b.a, Math.atan2(x - b.x, z - b.z))) < 0.3;
        return this.g;
    }

    private hareket(s: Savas, b: SGemi, h: SGemi, d: number, ux: number, uz: number): void {
        const us = this.huy.beceri;
        let top = 0, ist = 0, bic = 0;
        for (const m of b.m) if (m.silah) { const g = m.silah.hasar * (m.silah.adet / Math.max(0.2, m.silah.ara || 0.25)); top += g; if (m.silah.tip === 'testere') bic += g; ist += g * (m.silah.tip === 'testere' ? 4 : m.silah.menzil * (m.kod === 'sacma' ? 0.42 : 0.5)); }
        const dal = bic > top * 0.45;   // testereli gemi dönmez, üstüne gelir
        const mesafe = dal ? (b.yaricap + h.yaricap) * 0.4 : Math.max(b.yaricap + h.yaricap * 0.55, (top ? ist / top : 200) * this.huy.mesafe);
        if ((this.yonT -= 0.12) <= 0) { this.yonT = 0.9 + this.r() * 2.4; if (this.r() < 0.55) this.yon *= -1; }
        const rad = Math.max(-1, Math.min(1, (d - mesafe) / 70)), teg = (dal ? 0.35 : 0.95) * this.yon * (1 - Math.min(0.8, Math.abs(rad) * 0.55));
        let x = ux * rad + uz * teg, z = uz * rad - ux * teg;

        // Gelen mermiden kaçış
        if (this.r() < 0.25 + 0.6 * us) for (const m of s.mermiler) {
            if (m.takim === b.takim) continue;
            const rx = b.x - m.x, rz = b.z - m.z, v2 = m.vx * m.vx + m.vz * m.vz, t = (rx * m.vx + rz * m.vz) / v2;
            if (t < 0 || t > 0.5) continue;
            const px = rx - m.vx * t, pz = rz - m.vz * t, q = Math.hypot(px, pz);
            if (q > b.yaricap + 8) continue;
            const l = q || 1, k = (m.hasar > 25 ? 2.2 : 0.8) * us * (dal ? 0.4 : 1);
            x += (px / l) * k; z += (pz / l) * k;
        }
        for (const q of s.mayinlar) if (q.takim !== b.takim) { const rx = b.x - q.x, rz = b.z - q.z, l = Math.hypot(rx, rz) || 1; if (l < b.yaricap + 60) { x += (rx / l) * 1.4 * us; z += (rz / l) * 1.4 * us; } }
        // Kopan parça yakındaysa almaya gider
        if (b.toplar) {
            let en = 0, ex = 0, ez = 0;
            for (const e of s.enkazlar) { const q = Math.hypot(e.x - b.x, e.z - b.z), p = e.m.reduce((a, m) => a + parcaDegeri(m), 0) / (40 + q); if (e.t > 0.3 && q < 260 && p > en) { en = p; ex = (e.x - b.x) / q; ez = (e.z - b.z) / q; } }
            const k = Math.min(b.m.length < 5 ? 4 : 1.5, en * (b.m.length < 5 ? 90 : 22)) * (0.4 + 0.6 * us);
            x += ex * k; z += ez * k;
        }
        for (const k of s.kayalar) { const rx = b.x - k.x, rz = b.z - k.z, l = Math.hypot(rx, rz) || 1, a = b.yaricap + k.r + 34; if (l < a) { const g = (1 - l / a) * 3; x += (rx / l) * g + (rz / l) * g * 0.7 * this.yon; z += (rz / l) * g - (rx / l) * g * 0.7 * this.yon; } }
        const R = s.yaricap, bd = Math.hypot(b.x, b.z) || 1;
        if (s.yer === 'gunes' && bd < b.yaricap + 78) { const g = (1 - bd / (b.yaricap + 78)) * 4 + 0.6; x += (b.x / bd) * g + (b.z / bd) * g * 0.6 * this.yon; z += (b.z / bd) * g - (b.x / bd) * g * 0.6 * this.yon; }
        if (bd > R - 80) { const g = ((bd - R + 80) / 80) * 2.6; x -= (b.x / bd) * g; z -= (b.z / bd) * g; if (bd > R - 40) this.yonT = Math.min(this.yonT, 0.3); }
        if (this.kacT > s.t) { x += this.kacX * 2; z += this.kacZ * 2; }
        // Acemi ağırdan alır: kolay izlenir, kolay vurulur
        const l = Math.hypot(x, z), k2 = Math.min(1, 0.5 + 0.75 * us) / Math.max(1, l);
        this.g.yx = l > 0.15 ? x * k2 : 0; this.g.yz = l > 0.15 ? z * k2 : 0;
    }

    private nisan(s: Savas, b: SGemi, h: SGemi, o: { x: number; z: number; vx: number; vz: number }, d: number): void {
        const us = this.huy.beceri;
        if ((this.hedefT -= DT) <= 0 || !this.hedefModul || !h.m.includes(this.hedefModul)) {
            this.hedefT = 1.4 + this.r() * 2.2;
            let en: Modul = h.kokpit, ep = this.huy.kokpit * (26 / h.kokpit.can) * 5;
            for (const m of h.m) {
                if (m === h.kokpit) continue;
                const duser = kopanlar(h.m, m).flat().reduce((a, q) => a + parcaDegeri(q), 0);
                const p = ((duser * 1.6 + parcaDegeri(m) * 0.35) / (m.can + 14)) * (0.6 + this.r() * 0.8) * (1 - this.huy.kokpit * 0.5);
                if (p > ep) { ep = p; en = m; }
            }
            this.hedefModul = en;
        }
        if ((this.sapT -= DT) <= 0) { this.sapT = 0.25 + this.r() * 0.35; const k = (1 - us) * 24 + 4, a = this.r() * 6.283, q = this.r() * k; this.sapHX = Math.sin(a) * q; this.sapHZ = Math.cos(a) * q; }
        const e = 1 - Math.exp(-6 * DT);
        this.sapX += (this.sapHX - this.sapX) * e; this.sapZ += (this.sapHZ - this.sapZ) * e;
        let hiz = 0, n = 0, men = 0;
        for (const m of b.m) if (m.silah && m.silah.tip !== 'testere' && m.silah.tip !== 'dron') { if (m.silah.hiz) { hiz += m.silah.hiz; n++; } men = Math.max(men, m.silah.menzil); }
        const t = n ? (d / (hiz / n)) * (0.35 + 0.6 * us) : 0, sn = Math.sin(h.a), cs = Math.cos(h.a), q = this.hedefModul;
        this.g.ax = o.x + q.mx * cs + q.mz * sn + (o.vx - b.vx * 0.25) * t + this.sapX;
        this.g.az = o.z - q.mx * sn + q.mz * cs + (o.vz - b.vz * 0.25) * t + this.sapZ;
        const f = Math.abs(aciFark(b.a, Math.atan2(this.g.ax - b.x, this.g.az - b.z)));
        this.g.ates = d < men + h.yaricap * 0.6 && f < 0.42;
    }

    private beceri(s: Savas, b: SGemi, h: SGemi, d: number): void {
        const us = this.huy.beceri;
        this.g.beceri = 0;
        b.beceri.forEach((q, i) => {
            if (q.bekle > 0 || this.r() > 0.05 + 0.1 * us) return;
            let bas = false;
            if (q.kod === 'atilma') {
                const teh = s.mermiler.some(m => m.takim !== b.takim && Math.hypot(m.x - b.x, m.z - b.z) < 120 && m.hasar > 12);
                bas = teh || (b.m.some(m => m.kod === 'testere' || m.kod === 'sacma') && d > 190 && d < 420);
            } else if (q.kod === 'kanca') bas = d < 270 && !!this.hedefModul && (this.hedefModul.can / this.hedefModul.canMax < 0.55 || b.m.some(m => m.kod === 'testere' || m.kod === 'sacma'));
            else if (q.kod === 'sok') bas = d < 110 + h.yaricap;
            else if (q.kod === 'mayin') bas = d < 210;
            else if (q.kod === 'karadelik') bas = d < 300;
            else if (q.kod === 'yutankalkan') bas = q.modul[0].sicak > 90 && d < 240;
            if (bas) this.g.beceri |= 1 << i;
        });
    }
}
