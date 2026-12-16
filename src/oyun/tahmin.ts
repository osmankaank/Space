// Birleşik Kesintisiz Uçuş Tahmini (Seçenek A):
//   - Sunucuyla birebir aynı `ucusAdimi(sys, g, dt, bak)` fonksiyonunu çağırır.
//   - Hem alt-ışık DarkOrbit tıkla-uç hem kesintisiz Shift/S/C/X Supercruise 60–144 FPS akıcı çalışır.

import type { DurumPaketi, OyuncuSatiri } from '../../shared/oyun/ag';
import { sistemBul, sistemUret } from '../../shared/oyun/galaksi';
import { gemiTanim } from '../../shared/oyun/parca';
import { generateSystem, sistemKonumlari, type StarSystem } from '../../shared/oyun/sistem';
import { SC, hikayeAlani, kutleLimiti, ucusAdimi, type KutleAlani, type UcusGemi } from '../../shared/oyun/supercruise';

const TAZE = 350;

const fark = (a: number, b: number) => {
    let d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
};

export interface TahminDurum {
    x: number;
    z: number;
    yon: number;
    hiz: number;
    vx: number;
    vz: number;
    gaz: number;
    cekim: number;
    hareket: boolean;
    kutleKilit: boolean;
    yakinGovde: string | null;
    kilitMesafe: number;
}

export class Tahmin {
    private g: UcusGemi | null = null;
    private id: string | null = null;
    private sys: StarSystem | null = null;
    private sisKod = '';
    private sonEmir = 0;
    private sonGazEmir = 0;
    private kutleKilit = false;
    private yakinGovde: string | null = null;
    private kilitMesafe = 0;
    /** Hikâye yerinin kütle alanı: sunucuyla aynı yerde frenlenir. */
    private alan: KutleAlani | null = null;
    /** Önceki paket: kopmada gerçek hız vektörü iki konumun farkından kurulur. */
    private once = { x: 0, z: 0, t: 0 };

    sifirla(): void {
        this.g = null;
    }

    duzelt(d: DurumPaketi, s: OyuncuSatiri | undefined): void {
        if (d.gx.yd > 0 || !s || s.olu) {
            this.g = null;
            this.sonEmir = 0;
            this.sonGazEmir = 0;
            return;
        }
        if (this.sisKod !== d.w.sis || !this.sys) {
            const sis = sistemBul(d.w.sis);
            this.sys = sis ? sistemUret(sis) : generateSystem(d.w.tohum);
            this.sisKod = d.w.sis;
            this.g = null;
        }
        this.alan = hikayeAlani(d.poi);
        const sh = s.h ? { x: s.h[0], z: s.h[1] } : null;
        const once = this.once, gecen = d.w.t - once.t;
        this.once = { x: s.x, z: s.z, t: d.w.t };
        if (!this.g || this.id !== s.id) {
            this.g = {
                x: s.x, z: s.z, yon: s.yon, hedef: sh,
                hiz: s.v, vx: Math.sin(s.yon) * s.v, vz: Math.cos(s.yon) * s.v, scGaz: s.gaz, scYon: s.yon, cekim: s.ck,
                olu: false, hizCarpani: 1, yapi: { hiz: s.hz },
            };
            this.id = s.id;
            this.sonEmir = 0;
            this.sonGazEmir = 0;
            return;
        }
        const g = this.g;
        const gm = gemiTanim(s.gid ?? 1);
        g.yapi = { hiz: s.hz, ivme: gm.ivme, donus: gm.donus };
        g.cekim = s.ck;
        const simdi = performance.now();
        const hata = Math.hypot(s.x - g.x, s.z - g.z);
        const kopma = Math.max(350, g.hiz * 0.35);

        if (hata > kopma) {
            g.x = s.x; g.z = s.z; g.yon = s.yon; g.scYon = s.yon; g.hiz = s.v; g.hedef = sh;
            // Saldırırken burun gidiş yönü değildir: hız konum farkından; ışınlanmada (fark çok büyük) sıfır.
            const vx = (s.x - once.x) / gecen, vz = (s.z - once.z) / gecen, dogru = gecen > 0 && gecen < 0.5 && Math.hypot(vx, vz) < s.v * 1.5 + 50;
            g.vx = dogru ? vx : 0; g.vz = dogru ? vz : 0;
            if (simdi - this.sonGazEmir > TAZE) g.scGaz = s.gaz;
            return;
        }
        if (simdi - this.sonEmir > TAZE) g.hedef = sh;
        if (simdi - this.sonGazEmir > TAZE) g.scGaz = s.gaz;

        const ftl = g.hiz > SC.FTL_ESIK || g.scGaz > 0;
        const k = ftl ? 0.16 : (g.hedef ? (hata > 120 ? 0.1 : 0) : sh ? 0 : 0.15);
        g.x += (s.x - g.x) * k;
        g.z += (s.z - g.z) * k;
        if (ftl) g.hiz += (s.v - g.hiz) * 0.2;
        if (!g.hedef && !ftl) g.yon += fark(g.yon, s.yon) * 0.2;
    }

    git(x: number, z: number): void {
        if (!this.g) return;
        this.g.hedef = { x: Math.round(x), z: Math.round(z) };
        if (this.g.scGaz > 0 || this.g.hiz > SC.FTL_ESIK) {
            const dx = x - this.g.x, dz = z - this.g.z;
            if (dx * dx + dz * dz > 16) this.g.scYon = Math.atan2(dx, dz);
        }
        this.sonEmir = performance.now();
    }

    gazAyarla(gaz?: number, yon?: number): void {
        if (!this.g) return;
        if (gaz !== undefined && Number.isFinite(gaz)) {
            this.g.scGaz = Math.max(0, Math.min(1, gaz));
            this.sonGazEmir = performance.now();
        }
        if (yon !== undefined && Number.isFinite(yon)) {
            this.g.scYon = yon;
            this.g.hedef = null;
            this.sonEmir = performance.now();
        }
    }

    ilerlet(dt: number, tSunucu: number, bak: { x: number; z: number } | null): void {
        if (!this.g || !this.sys) return;
        sistemKonumlari(this.sys, tSunucu);
        const kl = ucusAdimi(this.sys, this.g, dt, bak, 1, 0, this.alan);
        this.kutleKilit = kl.kutleKilit;
        this.yakinGovde = kl.yakinGovde;
        this.kilitMesafe = kl.kilitMesafe;
    }

    kilitBilgi(): { kilit: boolean; govde: string | null; mesafe: number } {
        if (this.g && this.sys) {
            const kl = kutleLimiti(this.sys, this.g.x, this.g.z, 1, 0, this.alan);
            this.kutleKilit = kl.kutleKilit;
            this.yakinGovde = kl.yakinGovde;
            this.kilitMesafe = kl.kilitMesafe;
        }
        return { kilit: this.kutleKilit, govde: this.yakinGovde, mesafe: this.kilitMesafe };
    }

    durum(): TahminDurum | null {
        const g = this.g;
        if (!g) return null;
        return {
            x: g.x, z: g.z, yon: g.yon, hiz: g.hiz, vx: g.vx, vz: g.vz, gaz: g.scGaz, cekim: g.cekim,
            hareket: g.hedef !== null || g.scGaz > 0.001 || g.hiz > 20,
            kutleKilit: this.kutleKilit,
            yakinGovde: this.yakinGovde,
            kilitMesafe: this.kilitMesafe,
        };
    }

    get gaz(): number {
        return this.g?.scGaz ?? 0;
    }

    get ftlOran(): number {
        if (!this.g) return 0;
        return Math.max(0, Math.min(1, (this.g.hiz - SC.FTL_ESIK * 0.85) / (SC.V_MAX - SC.FTL_ESIK * 0.85)));
    }
}
