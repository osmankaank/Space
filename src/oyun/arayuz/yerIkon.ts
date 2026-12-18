// Tek simge dili: mini harita, Tab haritası, sistem ve galaksi haritası, Görevler, hız barı ve uzaydaki yazılar
// aynı çizimi kullanır. Ev = istasyon, sarı elmas ünlem = hikâye, içi boş turuncu ünlem = ara görev, mor çarpı
// halka = karşılaşma, yakut = damar, yeşil ok = parti, beyaz ok = sen.

import type { ScPoi } from '../../../shared/oyun/supercruise';

export type YerIkon = 'istasyon' | 'gorev' | 'ara' | 'olay' | 'damar' | 'yildiz' | 'gezegen' | 'ay' | 'parti' | 'ben';

/** [varsayılan renk, 24×24 çizim]. */
const IM: Record<YerIkon, [string, string]> = {
    istasyon: ['#4fd6ff', '<path d="M4 21 V10.5 L12 3.5 L20 10.5 V21 H14.4 V14.5 H9.6 V21 Z" fill="currentColor" stroke="none"/>'],
    gorev: ['#ffd24a', '<path d="M12 1.8 L22.2 12 L12 22.2 L1.8 12 Z" fill="currentColor" stroke="none"/><path d="M12 6.6 V13.2 M12 16.6 V16.8" stroke="#1b1200" stroke-width="2.8"/>'],
    ara: ['#ffb347', '<path d="M12 2.6 L21.4 12 L12 21.4 L2.6 12 Z" fill="rgba(20,12,0,.7)"/><path d="M12 7 V13 M12 16.4 V16.6" stroke-width="2.4"/>'],
    olay: ['#d79bff', '<circle cx="12" cy="12" r="9.6" fill="rgba(30,10,46,.8)"/><path d="M7.5 7.5 L16.5 16.5 M16.5 7.5 L7.5 16.5" stroke-width="2.4"/>'],
    damar: ['#ff6b81', '<path d="M6.5 9.5 L9.5 4.5 H14.5 L17.5 9.5 L12 20 Z" fill="currentColor" stroke="#fff" stroke-width="1"/>'],
    yildiz: ['#ffd48a', '<circle cx="12" cy="12" r="5.4" fill="currentColor" stroke="none"/><path d="M12 1.5 V4.6 M12 19.4 V22.5 M1.5 12 H4.6 M19.4 12 H22.5 M4.6 4.6 L6.8 6.8 M17.2 17.2 L19.4 19.4 M4.6 19.4 L6.8 17.2 M17.2 6.8 L19.4 4.6"/>'],
    gezegen: ['#9ab4d4', '<circle cx="12" cy="12" r="7.5" fill="currentColor" stroke="none"/><path d="M12 4.5 a7.5 7.5 0 0 1 0 15 a10 10 0 0 0 0 -15" fill="rgba(0,0,0,.45)" stroke="none"/>'],
    ay: ['#8fd8ff', '<circle cx="12" cy="12" r="4.5" fill="currentColor" stroke="none"/>'],
    parti: ['#7dffb0', '<path d="M12 3 L20 20 L12 16 L4 20 Z" fill="currentColor" stroke="none"/>'],
    ben: ['#ffffff', '<path d="M12 2 L20.5 21 L12 16.4 L3.5 21 Z" fill="currentColor" stroke="#041018" stroke-width="1.2"/>'],
};

export const ikonRengi = (i: YerIkon): string => IM[i][0];

/** Yerin simgesi; kristali biten kuşak gibi gösterilmeyecekse null. */
export function poiIkonu(p: ScPoi, o: { gorevYeri: string | null; damarVar: (kod: string) => boolean }): YerIkon | null {
    switch (p.tur) {
        case 'han': return 'istasyon';
        case 'hikaye': return p.kod === o.gorevYeri ? 'gorev' : p.kod.includes('/olay_') ? 'olay' : 'ara';
        case 'kusak': return o.damarVar(p.kod) ? 'damar' : null;
        case 'yildiz': return 'yildiz';
        case 'gezegen': return 'gezegen';
        case 'ay': return 'ay';
    }
}

export function ikonSvg(i: YerIkon, boy: number, renk?: string): string {
    return `<svg class="im" width="${boy}" height="${boy}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="color:${renk ?? IM[i][0]}" aria-hidden="true">${IM[i][1]}</svg>`;
}

const resimler = new Map<string, HTMLImageElement>();

/** Tuvale çizer (SVG bir kez resme çevrilir; yüklenene dek çizilmez). `aci`: ok simgelerinde burun yönü. */
export function ikonCiz(c: CanvasRenderingContext2D, i: YerIkon, x: number, y: number, boy: number, o: { renk?: string; aci?: number } = {}): void {
    const anahtar = `${i}|${o.renk ?? ''}`;
    let r = resimler.get(anahtar);
    if (!r) {
        r = new Image();
        r.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(ikonSvg(i, 48, o.renk).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '))}`;
        resimler.set(anahtar, r);
    }
    if (!r.complete || !r.naturalWidth) return;
    c.save();
    c.translate(x, y);
    if (o.aci) c.rotate(o.aci);
    c.drawImage(r, -boy / 2, -boy / 2, boy, boy);
    c.restore();
}
