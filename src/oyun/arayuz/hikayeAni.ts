// Hikâye anı (H3): tam ekran, Frostpunk'ın olay ekranları gibi. Görsel yavaşça yaklaşır ve imleçle
// hafifçe kayar; önünde altın öz tozu süzülür, ışık nefes alır, gren ve sinema şeritleri.
// Yazı az: perde, başlık, konuşan, tek cümle; görev satırı ve düğmeler son karede.
// Oyun durmaz (çok oyunculu): anlar yalnız güvenli anlarda gelir (yanaşınca, boss yenilince).

import type { Adim, Kare } from '../../../shared/oyun/hikaye';
import { ikon } from './ikonlar';

/** Selçuklu sekizgen yıldızı (iki kare): süs çizgisinin ortası. */
const SUS = `<div class="ha-sus"><svg viewBox="-12 -12 24 24" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true">
    <rect x="-7" y="-7" width="14" height="14"/><rect x="-7" y="-7" width="14" height="14" transform="rotate(45)"/><circle r="2.4"/></svg></div>`;

const SAKIN = matchMedia('(prefers-reduced-motion: reduce)');

interface Toz { x: number; y: number; r: number; vx: number; vy: number; a: number; f: number; faz: number; buyuk: boolean }

export class HikayeAni {
    private el: HTMLElement | null = null;
    private a: Adim | null = null;
    private kareler: Kare[] = [];
    private perde = '';
    private kare = 0;
    private basla = 0;
    private raf = 0;

    /** goster: hedefi haritada göster (an kapanınca çağrılır). */
    constructor(private goster: () => void) {}

    get acik(): boolean { return !!this.el; }

    ac(a: Adim, kareler: Kare[], perde: string): void {
        this.kapat(true);
        this.a = a;
        this.kareler = kareler;
        this.perde = perde;
        this.kare = 0;
        const el = this.el = document.createElement('div');
        el.className = 'hikaye-an';
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-modal', 'true');
        el.setAttribute('aria-label', a.baslik);
        el.innerHTML = `<div class="ha-sahne"><img alt=""><div class="ha-yok"></div></div>
            <div class="ha-isik"></div><canvas class="ha-toz"></canvas><div class="ha-golge"></div><div class="ha-gren"></div>
            <div class="ha-serit ust"></div><div class="ha-serit alt"></div><div class="ha-yazi"></div>`;
        document.body.appendChild(el);
        window.addEventListener('keydown', this.tus, true);   // oyuna tuş gitmesin
        el.addEventListener('pointermove', this.imlec);
        el.addEventListener('click', () => this.ileri(false));
        this.ciz();
        if (!SAKIN.matches) this.tozBaslat(el.querySelector('canvas')!);
    }

    /** hemen: kararmadan kaldır (yeni an açılırken). */
    kapat(hemen = false): void {
        const el = this.el;
        if (!el) return;
        this.el = null;
        cancelAnimationFrame(this.raf);
        window.removeEventListener('keydown', this.tus, true);
        if (hemen) { el.remove(); return; }
        el.classList.add('kapaniyor');
        setTimeout(() => el.remove(), 450);
    }

    /** Yazılar belirirken: hepsini göster. Sonra: sonraki kare (son karede yalnız düğme ya da tuşla kapanır). */
    private ileri(dugme: boolean): void {
        const el = this.el, a = this.a;
        if (!el || !a) return;
        if (!el.classList.contains('tam') && performance.now() - this.basla < (this.kare ? 2400 : 3200)) { el.classList.add('tam'); return; }
        if (this.kare < this.kareler.length - 1) { this.kare++; this.ciz(); }
        else if (dugme) this.kapat();
    }

    private ciz(): void {
        const el = this.el!, a = this.a!, k = this.kareler[this.kare], son = this.kare === this.kareler.length - 1;
        this.basla = performance.now();
        el.classList.remove('tam');
        el.classList.toggle('sag', k.yan === 'sag');
        el.classList.toggle('ilk', this.kare === 0);
        // Yeni img: açılış ve yaklaşma animasyonları baştan başlar. Dosya yoksa yer tutucu yazısı.
        const sahne = el.querySelector('.ha-sahne')!;
        sahne.classList.remove('yuklendi', 'yok');
        sahne.querySelector('.ha-yok')!.textContent = `görsel: ${k.gorsel[1]}`;
        const img = new Image();
        img.alt = k.gorsel[1];
        img.onload = () => sahne.classList.add('yuklendi');
        img.onerror = () => sahne.classList.add('yok');
        img.src = `/assets/hikaye/${k.gorsel[0]}.webp`;
        sahne.querySelector('img')!.replaceWith(img);
        const yazi = el.querySelector<HTMLElement>('.ha-yazi')!;
        yazi.innerHTML = `<div class="ha-perde">${a.perde}. PERDE · ${this.perde.toLocaleUpperCase('tr')}</div>
            ${this.kare === 0 ? `<h1 class="ha-baslik">${a.baslik}</h1>${SUS}` : ''}
            ${k.kim ? `<div class="ha-kim">${k.kim}</div>` : ''}
            <p class="ha-soz${k.kim ? ' konusma' : ''}">${k.kim ? `“${k.soz}”` : k.soz}</p>
            ${son ? `<div class="ha-hedef">${ikon('hikaye', 16)} <span>${a.hedef}</span></div>` : ''}
            <div class="ha-secim"><button class="ha-dugme ana" data-devam>${son ? 'Devam' : 'İleri'}</button>
                ${son && a.t !== 'son' ? '<button class="ha-dugme" data-goster>Haritada göster</button>' : ''}</div>`;
        const devam = yazi.querySelector<HTMLElement>('[data-devam]')!;
        devam.addEventListener('click', (e) => { e.stopPropagation(); this.ileri(true); });
        yazi.querySelector('[data-goster]')?.addEventListener('click', (e) => { e.stopPropagation(); this.kapat(); this.goster(); });
        devam.focus({ preventScroll: true });
    }

    private tus = (e: KeyboardEvent): void => {
        e.stopImmediatePropagation();
        const k = e.key;
        if (k === 'Tab' || (k === 'Enter' && (e.target as HTMLElement).closest?.('.ha-dugme:not(.ana)'))) return;   // odaktaki düğme
        e.preventDefault();
        if (k === 'Escape' || k === 'k' || k === 'K') this.kapat();
        else if (k === 'Enter' || k === ' ' || k === 'ArrowRight') this.ileri(true);
    };

    private imlec = (e: PointerEvent): void => {
        this.el?.style.setProperty('--px', (e.clientX / innerWidth - 0.5).toFixed(3));
        this.el?.style.setProperty('--py', (e.clientY / innerHeight - 0.5).toFixed(3));
    };

    /** Altın öz tozu: yukarı süzülen küçük kıvılcımlar ve önde birkaç büyük, bulanık ışık. */
    private tozBaslat(cv: HTMLCanvasElement): void {
        const c = cv.getContext('2d')!;
        const isik = document.createElement('canvas');   // bir kez çizilen parıltı, sonra ölçeklenir
        isik.width = isik.height = 64;
        const ic = isik.getContext('2d')!, g = ic.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, 'rgba(255,226,160,1)'); g.addColorStop(0.25, 'rgba(255,190,90,0.55)'); g.addColorStop(1, 'rgba(255,170,60,0)');
        ic.fillStyle = g; ic.fillRect(0, 0, 64, 64);
        const zar = (a: number, b: number) => a + Math.random() * (b - a);
        const yeni = (buyuk: boolean, y?: number): Toz => ({
            x: zar(0, 1), y: y ?? zar(0, 1), buyuk, faz: zar(0, 6.3), f: zar(0.6, 2.2),
            r: buyuk ? zar(40, 110) : zar(1.5, 5), a: buyuk ? zar(0.05, 0.12) : zar(0.35, 0.9),
            vx: zar(-0.006, 0.006), vy: buyuk ? -zar(0.004, 0.01) : -zar(0.012, 0.045),
        });
        const tozlar = [...Array.from({ length: 110 }, () => yeni(false)), ...Array.from({ length: 7 }, () => yeni(true))];
        let once = performance.now();
        const adim = (t: number) => {
            if (!this.el) return;
            const dpr = Math.min(1.5, devicePixelRatio || 1), W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr);
            if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
            const dt = Math.min(0.05, (t - once) / 1000);
            once = t;
            c.clearRect(0, 0, W, H);
            c.globalCompositeOperation = 'lighter';
            for (const p of tozlar) {
                p.x += (p.vx + Math.sin(t / 1000 * p.f + p.faz) * 0.004) * dt;
                p.y += p.vy * dt;
                if (p.y < -0.1) Object.assign(p, yeni(p.buyuk, 1.1));
                c.globalAlpha = p.a * (0.55 + 0.45 * Math.sin(t / 1000 * p.f * 2 + p.faz));
                const r = p.r * dpr * 2;
                c.drawImage(isik, p.x * W - r / 2, p.y * H - r / 2, r, r);
            }
            this.raf = requestAnimationFrame(adim);
        };
        this.raf = requestAnimationFrame(adim);
    }
}
