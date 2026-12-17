// Varış kartı: sıçrama tünelinde varılacak yıldız. Adı, sınıfı, tehlikesi ve orada işine yarayacak en çok üç kısa satır.
// Varınca 4 sn daha durur, savaş başlarsa söner. Tıklama yutmaz.

import type { Sistem } from '../../../shared/oyun/galaksi';
import { MADENLER, type MadenTur } from '../../../shared/oyun/maden';
import { SINYALLER, sistemSinyali } from '../../../shared/oyun/sinyal';
import { YILDIZLAR } from '../../../shared/oyun/sistem';
import { KIMLIK, sistemMadeni } from '../../../shared/oyun/yildiz';
import { TEHLIKE_HEX, yildizRengi } from '../harita/galaksiKatman';

/** `gorev`: o sistemdeki açık ara görevin adı. `biten`: bu yarım saatte bitenler (`KOD|ne`). */
export function varisSatirlari(s: Sistem, eksik: readonly MadenTur[], zaman: number, biten: ReadonlySet<string> = new Set(), gorev: string | null = null): string[] {
    const m = sistemMadeni(s), q = biten.has(`${s.kod}|sinyal`) ? null : sistemSinyali(s, zaman), l: string[] = [];
    if (gorev) l.push(`◈ ${gorev}`);
    if (eksik.includes(m.tur)) l.push(`${MADENLER[m.tur].ad} ${'◆'.repeat(m.zengin)} · Laboratuvar'ın istediği`);
    if (q) l.push(`${SINYALLER[q.tur].ad} · ${Math.ceil(q.kalan / 60)} dk`);
    return l.length ? l : [KIMLIK[s.yildiz].soz];
}

export class VarisKarti {
    readonly el = document.createElement('div');
    private kod = '';
    private varis = 0;

    constructor() { this.el.className = 'varis-karti'; }

    /** `yolda`: tünelde. `savas`: vuruldu ya da saldırıyor. */
    guncelle(s: Sistem | null, yolda: boolean, savas: boolean, satirlar: () => string[]): void {
        const simdi = performance.now();
        if (yolda && s) {
            this.varis = simdi;
            if (this.kod !== s.kod) {
                this.kod = s.kod;
                const t = Math.max(1, Math.min(5, Math.round(s.tehlike)));
                this.el.style.setProperty('--c', yildizRengi(s.yildiz));
                this.el.innerHTML = `<i></i><div><h2>${s.ad}</h2><div class="soluk">${YILDIZLAR.find(y => y.kind === s.yildiz)!.ad} · <span style="color:${TEHLIKE_HEX[t - 1]}">${'●'.repeat(t)}</span></div>
                    ${satirlar().map(q => `<div class="varis-satir">${q}</div>`).join('')}</div>`;
            }
        }
        const acik = !!this.kod && (yolda || (simdi - this.varis < 4000 && !savas));
        this.el.classList.toggle('acik', acik);
        if (!acik && !yolda) this.kod = '';
    }
}
