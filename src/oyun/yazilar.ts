// Sahnenin üstündeki yazılar (§11): hasar sayıları, gemi/düşman etiketleri,
// olay mesajları. Pencerelerden ayrı katman: ölçek (zoom) uygulanmaz, dünya
// konumuna yapışır.

import * as THREE from 'three';
import { DUSMAN_BAYRAK, type DurumPaketi } from '../../shared/oyun/ag';
import type { Istemci } from './istemci';
import type { Sahne } from './sahne';

const SAYI_HAVUZ = 48;
const SAYI_OMUR = 0.9;

interface Sayi { el: HTMLElement; x: number; z: number; t: number; aktif: boolean }

export class Yazilar {
    readonly kok: HTMLElement;
    private akis: HTMLElement;
    private sayilar: Sayi[] = [];
    private sira = 0;
    private etiketler = new Map<string, HTMLElement>();
    private v = new THREE.Vector3();
    /** Bana gelen hasar biriktirilir: sürü aynı anda çarpınca sayılar üst üste yığılmasın. */
    private bana = { n: 0, x: 0, z: 0, t: 1 };

    constructor() {
        this.kok = document.createElement('div');
        this.kok.id = 'sahne-yazi';
        this.akis = document.createElement('div');
        this.akis.className = 'mesaj-akis';
        this.kok.appendChild(this.akis);
        document.body.appendChild(this.kok);
        for (let i = 0; i < SAYI_HAVUZ; i++) {
            const el = document.createElement('div');
            el.className = 'hasar-sayi';
            el.style.display = 'none';
            this.kok.appendChild(el);
            this.sayilar.push({ el, x: 0, z: 0, t: 0, aktif: false });
        }
    }

    /**
     * Paket başına: hasar sayıları (DarkOrbit gibi salvo başına tek sayı — aynı
     * hedefe aynı pakette gelenler toplanır) ve mesajlar. Yalnızca benim
     * vurduklarım ve bana gelen; başkalarınınki ekranı doldurur.
     */
    olaylar(d: DurumPaketi, benId: string | null): void {
        const toplam = new Map<string | number, { x: number; z: number; n: number; kritik: boolean }>();
        for (const o of d.ol) {
            if (o[0] === 's') { this.mesaj(o[1]); continue; }
            if (o[0] !== 'v') continue;
            const [, hedef, miktar, x, z, kaynak, kritik] = o;
            if (hedef === benId) {
                this.bana.n += miktar; this.bana.x = x; this.bana.z = z;
                continue;
            }
            if (kaynak !== benId) continue;
            const t = toplam.get(hedef);
            if (t) { t.n += miktar; t.kritik ||= kritik === 1; }
            else toplam.set(hedef, { x, z, n: miktar, kritik: kritik === 1 });
        }
        for (const t of toplam.values()) this.hasar(t.x, t.z, t.n, false, t.kritik);
    }

    private hasar(x: number, z: number, n: number, bana: boolean, kritik = false): void {
        const s = this.sayilar.find(v => !v.aktif) ?? this.sayilar[this.sira++ % SAYI_HAVUZ];
        s.aktif = true;
        s.t = 0;
        // Üst üste binmesin: aynı yere düşenler biraz kayar.
        s.x = x + (Math.random() - 0.5) * 24;
        s.z = z;
        s.el.textContent = Math.round(n).toLocaleString('tr-TR');
        s.el.className = `hasar-sayi${bana ? ' bana' : kritik ? ' kritik' : n >= 2000 ? ' buyuk' : ''}`;
        s.el.style.display = '';
    }

    mesaj(metin: string): void {
        const el = document.createElement('div');
        el.textContent = metin;
        this.akis.appendChild(el);
        while (this.akis.children.length > 4) this.akis.firstElementChild!.remove();
        setTimeout(() => el.classList.add('sonuyor'), 3800);
        setTimeout(() => el.remove(), 4500);
    }

    /** Ekran konumu; üçüncü değer: kameranın önünde ve ekranın (biraz taşan) içinde mi. */
    private ekran(kamera: THREE.Camera, x: number, z: number, y = 0): [number, number, boolean] {
        this.v.set(x, y, z).project(kamera);
        return [(this.v.x + 1) / 2 * innerWidth, (1 - this.v.y) / 2 * innerHeight, this.v.z < 1 && Math.abs(this.v.x) < 1.1 && Math.abs(this.v.y) < 1.1];
    }

    private etiket(id: string, sinif: string, html: string): HTMLElement {
        let el = this.etiketler.get(id);
        if (!el) {
            el = document.createElement('div');
            this.kok.appendChild(el);
            this.etiketler.set(id, el);
        }
        if (el.dataset.h !== html) { el.innerHTML = html; el.dataset.h = html; }
        el.className = sinif;
        return el;
    }

    /** Her kare, kamera güncellendikten sonra. */
    guncelle(d: DurumPaketi, benId: string | null, kamera: THREE.Camera, sahne: Sahne, ist: Istemci, dt: number): void {
        this.bana.t += dt;
        if (this.bana.n > 0 && this.bana.t >= 0.35) {
            this.hasar(this.bana.x, this.bana.z, this.bana.n, true);
            this.bana.n = 0;
            this.bana.t = 0;
        }
        for (const s of this.sayilar) {
            if (!s.aktif) continue;
            s.t += dt;
            if (s.t >= SAYI_OMUR) { s.aktif = false; s.el.style.display = 'none'; continue; }
            const [sx, sy] = this.ekran(kamera, s.x, s.z, 20);
            const k = s.t / SAYI_OMUR;
            s.el.style.transform = `translate(${sx | 0}px, ${(sy - 30 - k * 46) | 0}px) translateX(-50%)`;
            s.el.style.opacity = String(k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4);
        }

        const gorulen = new Set<string>();
        const yerlestir = (id: string, sinif: string, html: string, x: number, z: number, asagi: number) => {
            const [sx, sy, onde] = this.ekran(kamera, x, z);
            if (!onde) return;
            gorulen.add(id);
            const el = this.etiket(id, sinif, html);
            el.style.transform = `translate(${sx | 0}px, ${(sy + asagi) | 0}px) translateX(-50%)`;
        };
        const cubuk = (sinif: string, oran: number) =>
            `<div class="cubuk ${sinif} ince"><i style="width:${Math.round(Math.max(0, Math.min(1, oran)) * 100)}%"></i></div>`;

        for (const g of d.g) {
            if (g.olu) continue;
            const p = sahne.konum(g.id, d, benId);
            if (!p) continue;
            const html = `<div>${esc(g.ad)}</div>${cubuk('can', g.can / g.mc)}${g.mk > 0 ? cubuk('kalkan', g.kal / g.mk) : ''}`;
            yerlestir(`g${g.id}`, 'gemi-etiket', html, p.x, p.z, 26);
        }
        // Düşman adı huyuna göre: pasif beyaz, saldırgan (ya da sana kızgın) kırmızı.
        const huy = (b: number) => (b & (DUSMAN_BAYRAK.saldirgan | DUSMAN_BAYRAK.ofkeli) ? 'gemi-etiket dusman' : 'gemi-etiket pasif');
        for (const [id, tur, , , , can, maxCan, bayrak] of d.e) {
            const p = sahne.konum(id, d, benId);
            if (!p) continue;
            const ad = tur === 2 ? (d.w.tur === 'final' ? 'Final Boss' : 'Boss') : 'Elit';
            yerlestir(`e${id}`, tur === 2 ? 'gemi-etiket dusman' : huy(bayrak), `<div>${ad}</div>${cubuk('tehlike', can / maxCan)}`, p.x, p.z, tur === 2 ? 110 : 56);
        }
        for (const s of ist.suru.values()) {
            const ad = s.bayrak & DUSMAN_BAYRAK.avci ? 'Avcı' : 'Gezgin';
            // Can yüzdeye 5'lik adımla yuvarlanır: etiket her karede yeniden yazılmasın.
            yerlestir(`s${s.id}`, `${huy(s.bayrak)} ufak`, `<div>${ad}</div>${cubuk('tehlike', Math.ceil(s.can * 20) / 20)}`, s.x, s.z, 30);
        }
        if (d.T) {
            const p = sahne.konum('T', d, benId);
            if (p) yerlestir('T', 'gemi-etiket', `<div>Taşıma gemisi · ${Math.ceil(d.T[5])} sn</div>${cubuk('can', d.T[3] / d.T[4])}`, p.x, p.z, 130);
        }
        for (const [id, x, z, durum, kalan] of d.en) {
            if (durum === 2) continue;
            const html = durum === 1 ? `<div>Yaratık istasyonu · ${kalan} savunucu</div>` : '<div>Yaratık istasyonu</div>';
            yerlestir(`n${id}`, `gemi-etiket${durum === 1 ? ' dusman' : ''}`, html, x, z, 70);
        }

        for (const [id, el] of this.etiketler) {
            if (gorulen.has(id)) continue;
            el.remove();
            this.etiketler.delete(id);
        }
    }

    temizle(): void {
        for (const el of this.etiketler.values()) el.remove();
        this.etiketler.clear();
    }
}

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
