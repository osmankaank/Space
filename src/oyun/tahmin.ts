// Kendi gemimin tahmini (§10): tıklandığı karede döner ve yürür, sunucu
// 20 Hz'te düzeltir. Sunucu da aynı gemiHareket'i çağırır — ikisi aynı yolu çizer.

import type { OyuncuSatiri } from '../../shared/oyun/ag';
import { alanaKis, gemiHareket, type Gemi } from '../../shared/oyun/dunya';

/** Bundan uzaksa ışınla (doğuş, sistem değişimi, GOD). */
const KOPMA = 300;
/** Yerel emirden bu kadar sonra sunucunun uçuş hedefi esas alınır (ms). */
const TAZE = 350;
/** Hareket hâlinde bu kadarlık fark normal (sunucu ~1 tick geride). */
const YOL_PAYI = 120;

const fark = (a: number, b: number) => {
    let d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
};

export class Tahmin {
    private g: Gemi | null = null;
    private id: string | null = null;
    private sonEmir = 0;

    /** Sunucu satırı geldi: gerekirse düzelt. */
    duzelt(s: OyuncuSatiri | undefined): void {
        if (!s || s.olu) { this.g = null; return; }
        const sh = s.h ? { x: s.h[0], z: s.h[1] } : null;
        if (!this.g || this.id !== s.id) {
            // gemiHareket yalnızca konum, yön, hedef, olu ve hızı okur.
            this.g = { x: s.x, z: s.z, yon: s.yon, hedef: sh, olu: false, hizCarpani: 1, yapi: { hiz: s.hz } } as unknown as Gemi;
            this.id = s.id;
            return;
        }
        const g = this.g;
        (g.yapi as { hiz: number }).hiz = s.hz;
        const hata = Math.hypot(s.x - g.x, s.z - g.z);
        if (hata > KOPMA) {
            g.x = s.x; g.z = s.z; g.yon = s.yon; g.hedef = sh;
            return;
        }
        if (performance.now() - this.sonEmir > TAZE) g.hedef = sh;
        // Dururken yavaşça sunucuya otur; giderken yalnızca çok açılırsa çek.
        const k = g.hedef ? (hata > YOL_PAYI ? 0.1 : 0) : 0.15;
        g.x += (s.x - g.x) * k;
        g.z += (s.z - g.z) * k;
        if (!g.hedef) g.yon += fark(g.yon, s.yon) * 0.2;
    }

    /** Tıklama: sunucuya giden emirle aynı anda yerelde de yürü. */
    git(x: number, z: number): void {
        if (!this.g) return;
        this.g.hedef = alanaKis(x, z);
        this.sonEmir = performance.now();
    }

    /** bak: saldırı açıkken kilitli hedef (burun ona döner, gövde kayar). */
    ilerlet(dt: number, bak: { x: number; z: number } | null): void {
        if (this.g) gemiHareket(this.g, dt, bak);
    }

    durum(): { x: number; z: number; yon: number; hareket: boolean } | null {
        const g = this.g;
        return g ? { x: g.x, z: g.z, yon: g.yon, hareket: g.hedef !== null } : null;
    }
}
