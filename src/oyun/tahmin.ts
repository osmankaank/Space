// Kendi gemimin tahmini: sunucuyla aynı `ucusAdimi`, 60–144 FPS. Gelen her paket küçük farkı yumuşakça kapatır.

import type { DurumPaketi, OyuncuSatiri } from '../../shared/oyun/ag';
import { sistemBul, sistemUret, yildizKodu, type Sistem } from '../../shared/oyun/galaksi';
import { gemiTanim } from '../../shared/oyun/parca';
import { sistemKonumlari, type StarSystem } from '../../shared/oyun/sistem';
import { SC, type ScPoi } from '../../shared/oyun/supercruise';
import { kuyular, ucusAdimi, varisR, type Tavan, type UcusGemi } from '../../shared/oyun/ucus';

/** Son emirden sonra bu kadar ms sunucunun eski hedefi dinlenmez. */
const TAZE = 350;

const fark = (a: number, b: number) => {
    let d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
};

const css = (renk: number) => `#${renk.toString(16).padStart(6, '0')}`;

export interface TahminDurum {
    x: number;
    z: number;
    yon: number;
    hiz: number;
    vx: number;
    vz: number;
    /** İtki (0 ya da 1) ve seyir. */
    gaz: number;
    seyir: boolean;
    cekim: number;
    hareket: boolean;
}

export class Tahmin {
    private g: UcusGemi | null = null;
    private id: string | null = null;
    private sys: StarSystem | null = null;
    private sis: Sistem | null = null;
    private sonEmir = 0;
    private sonGazEmir = 0;
    private hikaye: ScPoi | null = null;
    private hedefYer: ScPoi | null = null;
    private kavga = false;
    private carpan = { scHiz: 1, direnc: 0 };
    /** Önceki paket: kopmada gerçek hız vektörü iki konumun farkından kurulur. */
    private once = { x: 0, z: 0, t: 0 };
    /** Son adımdaki hız tavanı ve onu tutan (hız barı). */
    tavan: Tavan = { v: 0, neden: null, kod: null };

    sifirla(): void {
        this.g = null;
    }

    /** Takılı Halka'nın uçuşa etkisi (ucusCarpani). */
    halka(c: { scHiz: number; direnc: number }): void {
        this.carpan = c;
    }

    duzelt(d: DurumPaketi, s: OyuncuSatiri | undefined): void {
        if (d.gx.yd > 0 || !s || s.olu) {
            this.g = null;
            this.sonEmir = 0;
            this.sonGazEmir = 0;
            return;
        }
        if (this.sis?.kod !== d.w.sis) {
            this.sis = sistemBul(d.w.sis);
            this.sys = this.sis && sistemUret(this.sis);
            this.g = null;
        }
        this.hikaye = d.poi.find(q => q.tur === 'hikaye' && q.kutleR > 0) ?? null;
        this.hedefYer = d.poi.find(q => q.kod === s.hp) ?? null;
        this.kavga = !!s.kv;
        const sh = s.h ? { x: s.h[0], z: s.h[1] } : null;
        const once = this.once, gecen = d.w.t - once.t;
        this.once = { x: s.x, z: s.z, t: d.w.t };
        const gm = gemiTanim(s.gid ?? 1), yapi = { hiz: s.hz, ivme: gm.ivme, donus: gm.donus };
        if (!this.g || this.id !== s.id) {
            this.g = {
                x: s.x, z: s.z, yon: s.yon, hedef: sh,
                hiz: s.v, vx: Math.sin(s.yon) * s.v, vz: Math.cos(s.yon) * s.v, scGaz: s.gaz, seyir: s.sy ?? 0, surus: null, scYon: s.yon, cekim: s.ck,
                olu: false, hizCarpani: 1, yapi,
            };
            this.id = s.id;
            this.sonEmir = 0;
            this.sonGazEmir = 0;
            return;
        }
        const g = this.g;
        g.yapi = yapi;
        const simdi = performance.now();
        const hata = Math.hypot(s.x - g.x, s.z - g.z);
        if (simdi - this.sonGazEmir > TAZE) { g.scGaz = s.gaz; g.seyir = s.sy ?? 0; }

        if (hata > Math.max(350, g.hiz * 0.35)) {
            g.x = s.x; g.z = s.z; g.yon = s.yon; g.scYon = s.yon; g.hiz = s.v; g.hedef = sh;
            // Saldırırken burun gidiş yönü değildir: hız konum farkından; ışınlanmada (fark çok büyük) sıfır.
            const vx = (s.x - once.x) / gecen, vz = (s.z - once.z) / gecen, dogru = gecen > 0 && gecen < 0.5 && Math.hypot(vx, vz) < s.v * 1.5 + 50;
            g.vx = dogru ? vx : 0; g.vz = dogru ? vz : 0;
            return;
        }
        if (simdi - this.sonEmir > TAZE) g.hedef = sh;

        const ftl = g.hiz > SC.FTL_ESIK || g.scGaz > 0;
        const k = ftl ? 0.16 : (g.hedef || g.surus ? (hata > 120 ? 0.1 : 0) : sh ? 0 : 0.15);
        g.x += (s.x - g.x) * k;
        g.z += (s.z - g.z) * k;
        if (ftl) g.hiz += (s.v - g.hiz) * 0.2;
        if (ftl || !g.hedef) g.yon += fark(g.yon, s.yon) * 0.2;
        // Yön verilmiyorken burun scYon'a döner: itki sunucuda birkaç derece başka yöne başladıysa o da düzelir
        if (ftl && !g.hedef && !g.surus && !g.seyir && !this.hedefYer) g.scYon += fark(g.scYon, s.yon) * 0.2;
    }

    git(x: number, z: number): void {
        const g = this.g;
        if (!g) return;
        g.hedef = { x: Math.round(x), z: Math.round(z) };
        g.seyir = 0;
        g.surus = null;
        if (g.scGaz > 0 || g.hiz > SC.FTL_ESIK) {
            const dx = x - g.x, dz = z - g.z;
            if (dx * dx + dz * dz > 16) g.scYon = Math.atan2(dx, dz);
        }
        this.sonEmir = performance.now();
    }

    /** Tuşlarla verilen yön; null bırakır. */
    yon(v: { x: number; z: number } | null): void {
        const g = this.g;
        if (!g) return;
        const l = v ? Math.hypot(v.x, v.z) : 0;
        g.surus = v && l >= 0.1 ? { x: v.x / l, z: v.z / l } : null;
        g.hedef = null;
        g.seyir = 0;
        this.sonEmir = performance.now();
    }

    itki(ac: boolean): void {
        if (!this.g) return;
        this.g.scGaz = ac ? 1 : 0;
        this.g.seyir = 0;
        this.sonGazEmir = performance.now();
    }

    seyir(ac: boolean): void {
        if (!this.g) return;
        this.g.seyir = ac ? 1 : 0;
        this.g.scGaz = this.g.seyir;
        if (ac) { this.g.hedef = null; this.sonEmir = performance.now(); }
        this.sonGazEmir = performance.now();
    }

    ilerlet(dt: number, tSunucu: number, bak: { x: number; z: number } | null): void {
        if (!this.g || !this.sys || !this.sis) return;
        sistemKonumlari(this.sys, tSunucu);
        const h = this.hedefYer;
        this.tavan = ucusAdimi(kuyular(this.sys, this.sis, this.hikaye), this.g, dt, {
            ...this.carpan, kavga: this.kavga, hedef: h && { x: h.x, z: h.z, r: varisR(h) }, bak,
        });
    }

    durum(): TahminDurum | null {
        const g = this.g;
        if (!g) return null;
        return {
            x: g.x, z: g.z, yon: g.yon, hiz: g.hiz, vx: g.vx, vz: g.vz, gaz: g.scGaz, seyir: !!g.seyir, cekim: g.cekim,
            hareket: g.hedef !== null || g.scGaz > 0 || g.hiz > 20,
        };
    }

    /** Hız tavanını tutan gök cisminin rengi. */
    get renk(): string | null {
        const kod = this.tavan.kod, sis = this.sis, sys = this.sys;
        if (!kod || !sis || !sys) return null;
        if (kod === yildizKodu(sis)) return css(sys.star.renk);
        if (kod === sis.kod) return '#4fd6ff';
        const c = [...sys.planets, ...sys.moons].find(q => q.id === kod.split('/')[1]) ?? sys.planets[Number(kod.split('/')[1]) - 1];
        return c ? css(c.renk) : '#ffd24a';
    }

    get hiz(): number {
        return this.g?.hiz ?? 0;
    }
}

/** Hedef ana silahın menzili dışındaysa menzile girilecek nokta; içindeyse null. */
export function yaklasmaNoktasi(ben: { x: number; z: number }, hedef: { x: number; z: number } | null, menzil: number): { x: number; z: number } | null {
    if (!hedef || !menzil) return null;
    const u = Math.hypot(hedef.x - ben.x, hedef.z - ben.z);
    if (u <= menzil * 0.95) return null;
    const p = 1 - menzil * 0.8 / u;
    return { x: ben.x + (hedef.x - ben.x) * p, z: ben.z + (hedef.z - ben.z) * p };
}
