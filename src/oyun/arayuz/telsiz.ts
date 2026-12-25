// Telsiz: oynarken akan hikâye. Üst ortada ince bir şerit; tıklamayı ve tuşu yutmaz.
// Metinler shared/oyun/hikaye.ts TELSIZ tablosunda.

import { TELSIZ, type Satir } from '../../../shared/oyun/hikaye';
import { ses } from '../ses';
import { ikon } from './ikonlar';

/** Satırın ekranda kalma süresi (sn): okunacak kadar. */
export const satirSuresi = (soz: string): number => Math.max(3.2, 1.4 + 0.055 * soz.length);

/** Sırayla konuşan kayıtlar. Uzun bir kare (gizli sekmeden dönüş) satır atlatmaz. */
export class TelsizKuyruk {
    private sira: { kod: string; satir: Satir }[] = [];
    private kalan = 0;
    private calan = false;

    /** Kayıt sırada ya da çalarken yeniden eklenmez. Ara görevlerin sözü (`g_`) hikâyenin arkasında bekler. */
    ekle(kod: string): boolean {
        const satirlar = TELSIZ[kod];
        if (!satirlar || this.sira.some(s => s.kod === kod)) return false;
        const i = kod.startsWith('g_') ? -1 : this.sira.findIndex((s, n) => s.kod.startsWith('g_') && !(n === 0 && this.calan));
        this.sira.splice(i < 0 ? this.sira.length : i, 0, ...satirlar.map(satir => ({ kod, satir })));
        return true;
    }

    /** Tabloda olmayan tek söz (terk edilmiş yapının kaydı): hikâyenin arkasında bekler. */
    ekleSatir(satir: Satir): void { this.sira.push({ kod: 'g_kayit', satir }); }

    /** Söylenen satır ve görev sözleri kalır, hikâyenin sıradakileri silinir (yeni adım gelince eski sözün hükmü yok). */
    kirp(): void { this.sira = this.sira.filter((s, i) => (i === 0 && this.calan) || s.kod.startsWith('g_')); }

    /** Zamanı ilerletir, o an söylenen satırı döner. */
    adim(dt: number): Satir | null {
        if (this.calan && (this.kalan -= dt) <= 0) { this.sira.shift(); this.calan = false; }
        const simdi = this.sira[0]?.satir ?? null;
        if (simdi && !this.calan) { this.calan = true; this.kalan = satirSuresi(simdi.soz); }
        return simdi;
    }

    get dolu(): boolean { return this.sira.length > 0; }
}

/** Küçük resimde yüzün yeri (arka plan konumu, %). */
const YUZ: Record<string, string> = { pervin: '50% 21%', dogan: '64% 8%', defter: '73% 37%', yagma: '35% 58%' };

export class Telsiz {
    private kuyruk = new TelsizKuyruk();
    private simdi: Satir | null = null;
    readonly el = document.createElement('div');

    constructor() {
        this.el.className = 'telsiz';
        this.el.setAttribute('role', 'status');
        this.el.innerHTML = `<div class="tl-yuz"></div><div class="tl-dalga" aria-hidden="true">${'<i></i>'.repeat(9)}</div><div class="tl-yazi"><b></b><span></span></div>`;
        document.body.appendChild(this.el);
    }

    get dolu(): boolean { return this.kuyruk.dolu; }

    soyle(kod: string): void { this.kuyruk.ekle(kod); }
    kayit(kim: string, soz: string): void { this.kuyruk.ekleSatir({ kim, soz }); }
    kirp(): void { this.kuyruk.kirp(); }

    guncelle(dt: number): void {
        const s = this.kuyruk.adim(dt);
        if (s === this.simdi) return;
        const once = this.simdi;
        this.simdi = s;
        if (!once) ses.telsizKonus(true);
        if (s && s.kim !== once?.kim) ses.cal('telsiz_ac', undefined, once ? 0.6 : 1);
        this.el.classList.toggle('acik', !!s);
        if (!s) { ses.telsizKonus(false); ses.cal('telsiz_kapa'); return; }
        const yuz = this.el.querySelector<HTMLElement>('.tl-yuz')!;
        yuz.classList.toggle('gemi', !s.yuz);
        yuz.style.backgroundImage = s.yuz ? `url(/assets/hikaye/${s.yuz}.webp)` : '';
        yuz.style.backgroundPosition = s.yuz ? YUZ[s.yuz] ?? '50% 30%' : '';
        yuz.innerHTML = s.yuz ? '' : ikon('halka', 22);
        this.el.querySelector('b')!.textContent = s.kim;
        const yazi = this.el.querySelector('span')!;
        yazi.textContent = s.soz;
        yazi.getAnimations().forEach(a => a.cancel());
        yazi.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
    }
}
