// İstemcinin dünya kopyası: Sürü (10 Hz ikili kare, yumuşatılır), yerdeki
// Kredi, parçalar ve mayınlar. Sahne ve pencereler buradan okur.

import { DUSMAN_BAYRAK, type DurumPaketi, type SuruKaresi } from '../../shared/oyun/ag';
import type { Olay } from '../../shared/oyun/dunya';
import { MADEN_TURLERI, type MadenTur } from '../../shared/oyun/maden';
import type { Nadirlik, TurId } from '../../shared/oyun/parca';

export interface SuruG {
    id: number;
    x: number; z: number;
    /** Son karedeki konum ve karelerden çıkan hız (öngörü için). */
    hx: number; hz: number;
    vx: number; vz: number;
    yon: number;
    can: number;
    yavas: boolean;
    /** DUSMAN_BAYRAK bitleri: saldırgan huy, öfkeli, Avcı. */
    bayrak: number;
    /** Son görüldüğü an (ms). */
    t: number;
}

export interface YerdeKredi { x: number; z: number; deger: number; m?: MadenTur }
export interface YerdeParca { x: number; z: number; tur: TurId; n: Nadirlik; bayrak?: number; essiz?: string }
export interface YerdeMayin { x: number; z: number; sahip: string; t: number }

/** Sürü konumu bu hızla hedefe yaklaşır (1/sn). */
const YUMUSAK = 14;
/** Öngörü en çok bu kadar ileri gider (sn): kare gecikirse sürü durmasın, uçup da gitmesin. */
const ONGORU = 0.15;

export class Istemci {
    readonly suru = new Map<number, SuruG>();
    readonly krediler = new Map<number, YerdeKredi>();
    readonly dusenler = new Map<number, YerdeParca>();
    readonly mayinlar = new Map<number, YerdeMayin>();
    private sistemNo = -1;
    private sonKare = 0;

    /** Yeni sistem: her şey temizlenir. */
    private sifirla(): void {
        this.suru.clear();
        this.krediler.clear();
        this.dusenler.clear();
        this.mayinlar.clear();
    }

    durum(d: DurumPaketi): void {
        if (d.w.sn !== this.sistemNo) { this.sistemNo = d.w.sn; this.sifirla(); }
        if (d.L) {
            this.krediler.clear();
            for (const [id, x, z, deger, m] of d.L.k) this.krediler.set(id, { x, z, deger, m: m ? MADEN_TURLERI[m - 1] : undefined });
            const eskiMayin = this.mayinlar;
            const yeni = new Map<number, YerdeMayin>();
            for (const [id, x, z, sahip] of d.L.m) yeni.set(id, eskiMayin.get(id) ?? { x, z, sahip, t: performance.now() });
            this.mayinlar.clear();
            for (const [k, v] of yeni) this.mayinlar.set(k, v);
            this.dusenler.clear();
            for (const [id, x, z, tur, n, bayrak, essiz] of d.L.p) this.dusenler.set(id, { x, z, tur: tur as TurId, n: n as Nadirlik, bayrak: bayrak ?? 0, essiz });
        }
        for (const o of d.ol) this.olay(o);
    }

    private olay(o: Olay): void {
        switch (o[0]) {
            case 'k': this.krediler.set(o[1], { x: o[2], z: o[3], deger: o[4], m: o[5] ? MADEN_TURLERI[o[5] - 1] : undefined }); break;
            case 'K': this.krediler.delete(o[1]); break;
            case 'p': this.dusenler.set(o[1], { x: o[2], z: o[3], tur: o[4] as TurId, n: o[5] as Nadirlik, bayrak: o[7] ?? 0, essiz: o[8] }); break;
            case 'P': this.dusenler.delete(o[1]); break;
            case 'm': this.mayinlar.set(o[1], { x: o[2], z: o[3], sahip: o[4], t: performance.now() }); break;
            case 'M': this.mayinlar.delete(o[1]); break;
            case 'o': this.suru.delete(o[1]); break;
        }
    }

    suruKaresi(k: SuruKaresi): void {
        const simdi = performance.now();
        const dt = this.sonKare ? Math.min(0.5, (simdi - this.sonKare) / 1000) : 0.1;
        this.sonKare = simdi;
        for (let i = 0; i < k.n; i++) {
            const id = k.id[i];
            const x = k.x[i], z = k.z[i];
            let s = this.suru.get(id);
            if (!s) {
                s = { id, x, z, hx: x, hz: z, vx: 0, vz: 0, yon: 0, can: k.can[i] / 255, yavas: false, bayrak: 0, t: simdi };
                this.suru.set(id, s);
            } else {
                s.vx = (x - s.hx) / dt;
                s.vz = (z - s.hz) / dt;
                s.hx = x;
                s.hz = z;
            }
            s.can = k.can[i] / 255;
            s.bayrak = k.bayrak[i];
            s.yavas = (k.bayrak[i] & DUSMAN_BAYRAK.yavas) !== 0;
            s.t = simdi;
        }
        // Karede olmayan: radardan çıktı (ölenler 'o' ile zaten gitti).
        for (const [id, s] of this.suru) if (s.t !== simdi) this.suru.delete(id);
    }

    /** Her kare: Sürü konumları son kareye (biraz ileri öngörülmüş) yumuşakça yaklaşır. */
    ilerlet(dt: number): void {
        const simdi = performance.now();
        const k = 1 - Math.exp(-YUMUSAK * dt);
        for (const s of this.suru.values()) {
            const ileri = Math.min(ONGORU, (simdi - s.t) / 1000);
            const tx = s.hx + s.vx * ileri, tz = s.hz + s.vz * ileri;
            const dx = tx - s.x, dz = tz - s.z;
            s.x += dx * k;
            s.z += dz * k;
            if (dx * dx + dz * dz > 0.5) s.yon = Math.atan2(s.vx || dx, s.vz || dz);
        }
    }

    /** Konum: Sürü, Elit/Boss ya da oyuncu id'si. */
    konum(d: DurumPaketi | null, id: string | number): { x: number; z: number } | null {
        if (!d) return null;
        if (typeof id === 'string') {
            const g = d.g.find(x => x.id === id);
            return g ? { x: g.x, z: g.z } : null;
        }
        const s = this.suru.get(id);
        if (s) return s;
        const e = d.e.find(x => x[0] === id);
        if (e) return { x: e[2], z: e[3] };
        const g = d.g.find(x => x.gh === id);
        return g ? { x: g.x, z: g.z } : null;
    }
}
