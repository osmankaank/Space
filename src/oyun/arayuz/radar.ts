// Mini harita ve Tab haritası: aynı çizim, iki sabit çerçeve. Bir yerin (gezegen, ay, istasyon, yıldız) çevresinde
// o yer ortada durur, sen içinde gezersin; yola çıkınca bütün sistem görünür. Kendiliğinden büyüyüp küçülmez:
// çerçeve değişince 250 ms'de kayar, sonra durur. Hedef, hikâye yeri ve istasyon çerçevenin dışındaysa kenarda.

import { DUSMAN_BAYRAK, type DurumPaketi } from '../../../shared/oyun/ag';
import { D } from '../../../shared/oyun/denge';
import { sistemBul } from '../../../shared/oyun/galaksi';
import { MADENLER } from '../../../shared/oyun/maden';
import { SISTEM_YARICAPI } from '../../../shared/oyun/sistem';
import { SC, mesafeYaz, type ScPoi } from '../../../shared/oyun/supercruise';
import { sistemMadeni } from '../../../shared/oyun/yildiz';
import type { SuruG } from '../istemci';
import { ETIKET_BOY, etiketYerlestir, isabet, type Kutu } from '../harita/etiket';
import { ikonCiz, poiIkonu, type YerIkon } from './yerIkon';

export interface Cerceve { x: number; z: number; r: number; kod: string | null }

const ADAY = new Set<ScPoi['tur']>(['gezegen', 'ay', 'han', 'yildiz']);

/** Çerçeve: yavaşken yakındaki yer (girişte max(localR, 4.200), çıkışta max(1,28 × localR, 5.600)), yoksa bütün sistem. */
export function cerceveSec(poi: readonly ScPoi[], g: { x: number; z: number; hiz: number }, onceki: string | null): Cerceve {
    const sistem: Cerceve = { x: 0, z: 0, r: SISTEM_YARICAPI * 1.08, kod: null };
    if (g.hiz > SC.FTL_ESIK) return sistem;
    const u = (p: ScPoi) => Math.hypot(p.x - g.x, p.z - g.z);
    let yer = onceki ? poi.find(p => p.kod === onceki && u(p) <= Math.max(1.28 * p.localR, 5_600)) : undefined;
    if (!yer) {
        let en = Infinity;
        for (const p of poi) {
            const d = u(p);
            if (ADAY.has(p.tur) && d <= Math.max(p.localR, 4_200) && d < en) { en = d; yer = p; }
        }
    }
    return yer ? { x: yer.x, z: yer.z, r: Math.max(4_800, 1.15 * yer.localR), kod: yer.kod } : sistem;
}

/** Çerçevenin dışındaki nokta kenara (yarıçapın %90'ına) çekilir. */
export function kenaraAl(x: number, z: number, c: Cerceve): { x: number; z: number; disarida: boolean } {
    const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), R = c.r * 0.9;
    return d <= R ? { x, z, disarida: false } : { x: c.x + dx / d * R, z: c.z + dz / d * R, disarida: true };
}

export interface RadarIcerik {
    d: DurumPaketi;
    benId: string | null;
    ben: { x: number; z: number; yon: number };
    suru: Iterable<SuruG>;
    hedef: string | null;
    gorevYeri: string | null;
    parti: ReadonlySet<string>;
    damarVar(kod: string): boolean;
    /** Parti üyelerinin bu sistemde işaretlediği yerler. */
    isaretler?: readonly { kod: string; ad: string }[];
}

export class Radar {
    private c: Cerceve | null = null;
    private son = 0;
    private kutular: Kutu[] = [];
    private olcek = { S: 1, k: 1 };

    ciz(t: HTMLCanvasElement, hedef: Cerceve, i: RadarIcerik, adlar: boolean): void {
        const simdi = performance.now(), dt = Math.min(0.5, (simdi - this.son) / 1000);
        this.son = simdi;
        // Çerçeve değişince ~250 ms'de kayar; yer yörüngede yürürken onu izler
        const c = this.c ?? (this.c = { ...hedef }), a = 1 - Math.exp(-dt / 0.08);
        c.x += (hedef.x - c.x) * a; c.z += (hedef.z - c.z) * a; c.r *= (hedef.r / c.r) ** a; c.kod = hedef.kod;
        const g = t.getContext('2d')!, S = t.width, k = S / 2 / c.r, b = adlar ? 1.2 : 1, d = i.d;
        this.olcek = { S, k };
        const px = (x: number) => S / 2 + (x - c.x) * k, pz = (z: number) => S / 2 + (z - c.z) * k;
        const icinde = (x: number, y: number, pay: number) => Math.hypot(x - S / 2, y - S / 2) <= S / 2 - pay;
        const sistem = sistemBul(d.w.sis), madenRenk = sistem ? MADENLER[sistemMadeni(sistem).tur].renk : undefined;
        g.clearRect(0, 0, S, S);
        g.lineWidth = b;
        if (!adlar) {
            g.fillStyle = 'rgba(8, 16, 30, 0.55)';
            g.strokeStyle = 'rgba(120, 200, 255, 0.28)';
            g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 2 * b, 0, Math.PI * 2); g.fill(); g.stroke();
        }
        g.save();
        if (!adlar) {
            g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 2 * b, 0, Math.PI * 2); g.clip();
        }

        const yildiz = d.poi.find(p => p.tur === 'yildiz');
        if (!c.kod && yildiz) {
            g.strokeStyle = adlar ? 'rgba(120, 190, 240, 0.18)' : 'rgba(120, 180, 240, 0.13)';
            for (const p of d.poi) if (p.tur === 'gezegen') { g.beginPath(); g.arc(px(yildiz.x), pz(yildiz.z), Math.hypot(p.x - yildiz.x, p.z - yildiz.z) * k, 0, Math.PI * 2); g.stroke(); }
        }
        const hedefPoi = i.hedef ? d.poi.find(p => p.kod === i.hedef) : undefined;
        if (hedefPoi) {
            const e = icinde(px(hedefPoi.x), pz(hedefPoi.z), 8 * b) ? hedefPoi : kenaraAl(hedefPoi.x, hedefPoi.z, c);
            g.strokeStyle = 'rgba(125, 255, 176, 0.55)';
            g.setLineDash([4, 5]);
            g.beginPath(); g.moveTo(px(i.ben.x), pz(i.ben.z)); g.lineTo(px(e.x), pz(e.z)); g.stroke();
            g.setLineDash([]);
        }
        const kutular: Kutu[] = [], adaylar: { x: number; y: number; en: number; oncelik: number; ad: string }[] = [];
        const simge = (kod: string, ik: YerIkon, x: number, y: number, boy: number, ad: string | null, oncelik: number, o?: { aci?: number; renk?: string }) => {
            if (adlar) {
                // Üst üste düşen simge ötekinin kıyısına kayar
                for (const q of kutular) {
                    const mx = q.x + q.en / 2, my = q.y + q.boy / 2, u = Math.hypot(x - mx, y - my);
                    if (u < 24) { const t = u > 1 ? Math.atan2(y - my, x - mx) : -0.6; x = mx + Math.cos(t) * 25; y = my + Math.sin(t) * 25; }
                }
            }
            ikonCiz(g, ik, x, y, boy, o);
            kutular.push({ kod, x: x - boy / 2, y: y - boy / 2, en: boy, boy, simge: true });
            if (adlar && ad) adaylar.push({ x, y, en: ad.length * 6.8 + 4, oncelik, ad });
        };
        // Yerler: kenarda kalanlar yalnız hedef, hikâye yeri ve istasyon
        for (const p of d.poi) {
            const ik = poiIkonu(p, { gorevYeri: i.gorevYeri, damarVar: q => i.damarVar(q) });
            if (!ik || (p.tur === 'kusak' && p.kod === d.w.yer) || (p.tur === 'ay' && c.r > 50_000)) continue;
            const onemli = p.tur === 'han' || p.kod === i.gorevYeri || p.kod === i.hedef;
            let x = px(p.x), y = pz(p.z);
            if (!icinde(x, y, 8 * b)) {
                if (!onemli) continue;
                const e = kenaraAl(p.x, p.z, c);
                x = px(e.x); y = pz(e.z);
            } else if (c.kod && p.localR * k > 4 * b && p.tur !== 'yildiz') {
                g.strokeStyle = 'rgba(120, 180, 240, 0.16)';
                g.beginPath(); g.arc(x, y, p.localR * k, 0, Math.PI * 2); g.stroke();
            }
            const boy = (p.tur === 'gezegen' ? Math.max(9, Math.min(22, p.r * k * 2 / b)) : p.tur === 'ay' ? 7 : p.tur === 'yildiz' ? 16 : 15) * b;
            simge(p.kod, ik, x, y, boy, p.tur === 'yildiz' ? null : p.ad.split(' — ')[0], onemli ? 0 : p.tur === 'gezegen' ? 2 : 1, ik === 'damar' ? { renk: madenRenk } : undefined);
            const son = kutular[kutular.length - 1];
            if (p.kod === i.hedef) { g.strokeStyle = '#7dffb0'; g.lineWidth = 1.8; g.beginPath(); g.arc(son.x + son.en / 2, son.y + son.boy / 2, boy * 0.78, 0, Math.PI * 2); g.stroke(); g.lineWidth = b; }
        }
        // Yakın ölçekte düşmanlar ve radar menzili (iyon bulutunda yalnız 900 br)
        if (c.r < 35_000) {
            const iyon = d.biy?.tur === 'iyon', gor = (x: number, z: number) => !iyon || Math.hypot(x - i.ben.x, z - i.ben.z) <= 900;
            g.strokeStyle = 'rgba(79, 214, 255, 0.18)';
            g.beginPath(); g.arc(px(i.ben.x), pz(i.ben.z), (iyon ? 900 : D.RADAR) * k, 0, Math.PI * 2); g.stroke();
            for (const s of i.suru) {
                if (!gor(s.x, s.z)) continue;
                g.fillStyle = s.bayrak & (DUSMAN_BAYRAK.saldirgan | DUSMAN_BAYRAK.ofkeli) ? '#ff4d5e' : 'rgba(255, 214, 110, 0.8)';
                g.fillRect(px(s.x) - b, pz(s.z) - b, 2 * b, 2 * b);
            }
            for (const e of d.e) {
                if (!gor(e[2], e[3])) continue;
                g.fillStyle = e[1] === 12 ? (madenRenk ?? '#ff6b81') : e[1] === 8 ? '#ffc857'
                    : e[1] === 2 || (e[7] & (DUSMAN_BAYRAK.saldirgan | DUSMAN_BAYRAK.ofkeli)) ? '#ff4d5e' : '#ffd66e';
                g.beginPath(); g.arc(px(e[2]), pz(e[3]), (e[1] === 2 ? 5 : 3) * b, 0, Math.PI * 2); g.fill();
            }
            for (const [, x, z, durum] of d.en) { g.fillStyle = durum === 2 ? 'rgba(132,148,171,0.5)' : durum === 1 ? '#ff4d5e' : '#ffd36b'; g.fillRect(px(x) - 3 * b, pz(z) - 3 * b, 6 * b, 6 * b); }
            if (d.biy?.tr) {
                g.fillStyle = '#ff6b4a';
                for (const [tx, tz] of d.biy.tr) g.fillRect(px(tx) - 3 * b, pz(tz) - 3 * b, 6 * b, 6 * b);
            }
        }
        // Pilotlar: parti yeşil ok, öteki pilot mavi nokta; sen beyaz ok
        for (const o of d.g) {
            if (o.olu || o.id === i.benId) continue;
            const x = px(o.x), y = pz(o.z);
            if (i.parti.has(o.id)) simge(`@${o.id}`, 'parti', x, y, 13 * b, o.ad, 0, { aci: Math.PI - o.yon });
            else { g.fillStyle = '#49a6ff'; g.beginPath(); g.arc(x, y, 2.6 * b, 0, Math.PI * 2); g.fill(); }
        }
        // Parti üyelerinin işaretlediği sistem içi yerler
        if (i.isaretler?.length) {
            g.font = `bold ${Math.round(11 * b)}px system-ui, sans-serif`;
            g.fillStyle = '#ffd88a';
            for (const q of i.isaretler) {
                const p = d.poi.find(x => x.kod === q.kod);
                if (!p) continue;
                const x = px(p.x), y = pz(p.z);
                g.fillText('⚑', x + 7 * b, y - 5 * b);
            }
        }
        ikonCiz(g, 'ben', px(i.ben.x), pz(i.ben.z), 15 * b, { aci: Math.PI - i.ben.yon });
        if (adlar) {
            g.font = '12px system-ui, sans-serif';
            g.textBaseline = 'top';
            g.lineJoin = 'round';
            const yer = etiketYerlestir(adaylar, kutular.map(q => [q.x, q.y, q.en, q.boy] as const), 40);
            yer.forEach((q, j) => {
                if (!q) return;
                const ty = q.y + (ETIKET_BOY - 12) / 2;
                g.strokeStyle = 'rgba(0, 0, 0, 0.85)'; g.lineWidth = 3; g.strokeText(adaylar[j].ad, q.x, ty);
                g.fillStyle = adaylar[j].oncelik === 0 ? '#ffffff' : '#c6d8ec'; g.fillText(adaylar[j].ad, q.x, ty);
            });
        }
        g.restore();
        if (!adlar) {
            g.fillStyle = 'rgba(180, 210, 240, 0.65)';
            g.font = '10px system-ui, sans-serif';
            g.textAlign = 'right';
            g.textBaseline = 'alphabetic';
            g.fillText(mesafeYaz(c.r), S - 6, S - 6);
            g.textAlign = 'left';
        }
        this.kutular = kutular;
    }

    /** Tuvalin kendi pikselinde tıklanan simgenin kodu (`@id`: pilot). */
    sec(x: number, y: number): string | null {
        return isabet(this.kutular, x, y);
    }

    /** Tuval pikselinin dünya konumu (son çizime göre). */
    dunya(x: number, y: number): { x: number; z: number } | null {
        const c = this.c;
        return c ? { x: c.x + (x - this.olcek.S / 2) / this.olcek.k, z: c.z + (y - this.olcek.S / 2) / this.olcek.k } : null;
    }
}
