// Mini harita ve Tab katman haritası: aynı çizim, iki sabit çerçeve, oyuncu merkezli zoom ve gerçek koordinat.
// Hesaplar (`cerceveSec`, `kenaraAl`, `zoomCerceve`) saftır; DOM'a dokunmaz.

import { HANEDANLAR, HANEDAN_SIRA } from '../../../shared/oyun/hanedan';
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
const ANA_CISIM = new Set<ScPoi['tur']>(['yildiz', 'gezegen', 'ay']);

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

/** Oyuncu merkezli zoom: zoom arttıkça çerçeve yarıçapı küçülür ve merkez gemiye yaklaşır. */
export function zoomCerceve(temel: Cerceve, ben: { x: number; z: number }, zoom: number): Cerceve {
    const z = Math.max(1, zoom);
    if (z <= 1.001) return temel;
    const t = 1 - Math.pow(z, -1.8);
    return {
        x: temel.x + (ben.x - temel.x) * t,
        z: temel.z + (ben.z - temel.z) * t,
        r: Math.max(1_200, temel.r / z),
        kod: temel.kod,
    };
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
    /** Mini/Tab haritasında seçili pilot id'si. */
    seciliPilot?: string | null;
}

export class Radar {
    private c: Cerceve | null = null;
    private son = 0;
    private kutular: Kutu[] = [];
    private olcek = { S: 1, k: 1 };

    sifirla(): void {
        this.c = null;
    }

    ciz(t: HTMLCanvasElement, temel: Cerceve, i: RadarIcerik, adlar: boolean, zoom = 1, dpr = 1): void {
        const hedef = zoomCerceve(temel, i.ben, zoom);
        const simdi = performance.now(), dt = Math.min(0.25, Math.max(0, (simdi - this.son) / 1000));
        this.son = simdi;
        // Çerçeve değişince ~220 ms'de kayar; ilk açılışta anında oturur
        const c = this.c ?? (this.c = { ...hedef });
        const a = dt <= 0 || dt > 0.2 ? 1 : 1 - Math.exp(-dt / 0.08);
        c.x += (hedef.x - c.x) * a; c.z += (hedef.z - c.z) * a; c.r *= (hedef.r / c.r) ** a; c.kod = hedef.kod;

        const g = t.getContext('2d')!;
        const S = t.width / Math.max(1, dpr), k = S / 2 / c.r, b = adlar ? 1.15 : 1, d = i.d;
        this.olcek = { S, k };
        const px = (x: number) => S / 2 + (x - c.x) * k, pz = (z: number) => S / 2 + (z - c.z) * k;
        const icinde = (x: number, y: number, pay: number) => Math.hypot(x - S / 2, y - S / 2) <= S / 2 - pay;
        const sistem = sistemBul(d.w.sis), madenRenk = sistem ? MADENLER[sistemMadeni(sistem).tur].renk : undefined;

        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, S, S);
        g.lineWidth = b;
        if (!adlar) {
            g.fillStyle = 'rgba(8, 16, 30, 0.58)';
            g.strokeStyle = 'rgba(120, 200, 255, 0.28)';
            g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 2, 0, Math.PI * 2); g.fill(); g.stroke();
        }
        g.save();
        if (!adlar) {
            g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 2, 0, Math.PI * 2); g.clip();
        }

        const yildiz = d.poi.find(p => p.tur === 'yildiz');
        if (!c.kod && yildiz) {
            g.strokeStyle = adlar ? 'rgba(120, 190, 240, 0.16)' : 'rgba(120, 180, 240, 0.12)';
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
        const ekleSimge = (kod: string, ik: YerIkon, x: number, y: number, boy: number, ad: string | null, oncelik: number, o?: { aci?: number; renk?: string; kaydir?: boolean }) => {
            // Yalnız ikincil yerler (istasyon/hikâye/damar) bir gezegenle birebir çakışırsa kıyısına yaslanır;
            // ana gök cisimleri ve gemiler ASLA gerçek koordinatından ötelenmez!
            if (adlar && o?.kaydir) {
                for (const q of kutular) {
                    const mx = q.x + q.en / 2, my = q.y + q.boy / 2, u = Math.hypot(x - mx, y - my);
                    if (u < 12) { const t = u > 0.5 ? Math.atan2(y - my, x - mx) : -0.5; x = mx + Math.cos(t) * 13; y = my + Math.sin(t) * 13; }
                }
            }
            ikonCiz(g, ik, x, y, boy, o);
            const hit = Math.max(boy, 16);
            kutular.push({ kod, x: x - hit / 2, y: y - hit / 2, en: hit, boy: hit, simge: true });
            if (adlar && ad) adaylar.push({ x, y, en: ad.length * 6.8 + 4, oncelik, ad });
        };

        // Önce ana gök cisimleri (tam gerçek konum), sonra ikincil yerler
        const siraliPoi = [...d.poi].sort((x, y) => (ANA_CISIM.has(x.tur) ? 0 : 1) - (ANA_CISIM.has(y.tur) ? 0 : 1));
        for (const p of siraliPoi) {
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
            ekleSimge(p.kod, ik, x, y, boy, p.tur === 'yildiz' ? null : p.ad.split(' — ')[0], onemli ? 0 : p.tur === 'gezegen' ? 2 : 1, {
                renk: ik === 'damar' ? madenRenk : undefined,
                kaydir: !ANA_CISIM.has(p.tur),
            });
            const son = kutular[kutular.length - 1];
            if (p.kod === i.hedef) {
                g.strokeStyle = '#7dffb0'; g.lineWidth = 1.8;
                g.beginPath(); g.arc(son.x + son.en / 2, son.y + son.boy / 2, boy * 0.78, 0, Math.PI * 2); g.stroke();
                g.lineWidth = b;
            } else if (p.kod === i.gorevYeri) {
                // Görevin yeri: sarı halka ağır ağır nefes alır
                const nefes = 0.5 + 0.5 * Math.sin(performance.now() / 260);
                g.strokeStyle = `rgba(255, 216, 107, ${0.45 + 0.5 * nefes})`; g.lineWidth = 2 * b;
                g.beginPath(); g.arc(son.x + son.en / 2, son.y + son.boy / 2, boy * (0.8 + 0.28 * nefes), 0, Math.PI * 2); g.stroke();
                g.lineWidth = b;
            }
        }

        // Yakın ölçekte düşmanlar ve radar menzili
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

        // Kör Kuyu: kapılar, kuyunun ağzı, külçeler
        const ky = d.ky, takim = ky && new Map(ky.o.map(o => [o[0], o[1]]));
        if (ky) {
            const renk = (n: number) => `#${HANEDANLAR[HANEDAN_SIRA[n]].renk.toString(16).padStart(6, '0')}`;
            ky.kp.forEach(([kx, kz], n) => { g.strokeStyle = renk(n); g.lineWidth = 2.4 * b; g.beginPath(); g.arc(px(kx), pz(kz), 9 * b, 0, Math.PI * 2); g.stroke(); });
            g.fillStyle = '#ffd36b';
            for (const [, kx, kz] of ky.k) { g.beginPath(); g.arc(px(kx), pz(kz), 3 * b, 0, Math.PI * 2); g.fill(); }
            g.strokeStyle = 'rgba(255,211,107,.5)'; g.lineWidth = b; g.beginPath(); g.arc(px(ky.x), pz(ky.z), 14 * b, 0, Math.PI * 2); g.stroke();
        }

        // Tüm pilotlar: ASLA ötelenmez, gerçek (x, z) konumunda ve tıklanabilir (@id)
        for (const o of d.g) {
            if (o.olu || o.id === i.benId) continue;
            const x = px(o.x), y = pz(o.z);
            if (!icinde(x, y, 4)) continue;
            const parti = i.parti.has(o.id);
            if (parti) {
                ekleSimge(`@${o.id}`, 'parti', x, y, 13 * b, o.ad, 0, { aci: Math.PI - o.yon });
            } else {
                ekleSimge(`@${o.id}`, 'parti', x, y, 11 * b, adlar ? o.ad : null, 1, { aci: Math.PI - o.yon, renk: takim ? `#${HANEDANLAR[HANEDAN_SIRA[takim.get(o.id) ?? 0]].renk.toString(16).padStart(6, '0')}` : o.kp ? ['#9fb6d4', '#9fb6d4', '#ffb46b', '#ff5a4d'][o.kp[0]] : '#49a6ff' });
            }
            if (i.seciliPilot === o.id) {
                g.strokeStyle = parti ? '#7dffb0' : '#4fd6ff'; g.lineWidth = 1.6;
                g.beginPath(); g.arc(x, y, 10 * b, 0, Math.PI * 2); g.stroke();
                g.lineWidth = b;
            }
        }

        // Parti üyelerinin işaretlediği sistem içi yerler
        if (i.isaretler?.length) {
            g.font = `bold ${Math.round(11 * b)}px system-ui, sans-serif`;
            g.fillStyle = '#ffd88a';
            for (const q of i.isaretler) {
                const p = d.poi.find(x => x.kod === q.kod);
                if (!p) continue;
                g.fillText('⚑', px(p.x) + 7 * b, pz(p.z) - 5 * b);
            }
        }

        // Kendi gemimiz: tam gerçek (ben.x, ben.z) konumunda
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
            g.fillText(`${zoom > 1.05 ? `×${zoom.toFixed(1)} · ` : ''}${mesafeYaz(c.r)}`, S - 6, S - 6);
            g.textAlign = 'left';
        } else if (zoom > 1.05) {
            g.fillStyle = 'rgba(180, 210, 240, 0.75)';
            g.font = '11px system-ui, sans-serif';
            g.textAlign = 'center';
            g.textBaseline = 'alphabetic';
            g.fillText(`×${zoom.toFixed(1)} · ${mesafeYaz(c.r)}`, S / 2, S - 8);
            g.textAlign = 'left';
        }
        this.kutular = kutular;
    }

    /** CSS pikselinde tıklanan simgenin kodu (`@id`: pilot). */
    sec(x: number, y: number): string | null {
        return isabet(this.kutular, x, y);
    }

    /** CSS pikselinin dünya konumu (son çizime göre). */
    dunya(x: number, y: number): { x: number; z: number } | null {
        const c = this.c;
        return c ? { x: c.x + (x - this.olcek.S / 2) / this.olcek.k, z: c.z + (y - this.olcek.S / 2) / this.olcek.k } : null;
    }
}
