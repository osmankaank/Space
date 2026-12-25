// Açılış sineması: karanlıkta 1. perdenin kaydı okunur, uzaktan ölü konvoyun parçaları görünür, kamera gemine iner ve kontrol gelir.
// Sürerken hiçbir eğitim arayüzü, telsiz mesajı veya eğitim sesi çıkmaz; her tuş ve tık geçer.
// Gemi güçsüz sürüklenir; motor oyuncu ilk kez yön verince ateşlenir.

import { PERDELER } from '../../shared/oyun/hikaye';
import { sceneManager } from '../rendering/SceneManager';

/** [başlangıç sn, kameranın başladığı uzaklık, vardığı uzaklık, süre]: yazı karanlıkta, sonra iniş, sonra oyun uzaklığı. */
export const ACILIS_KARE: readonly (readonly [number, number, number, number])[] = [[0, 900, 860, 5.2], [5.2, 860, 130, 6], [11.2, 130, 450, 2.8]];
export const SINEMA_SURE_MS = 14_000;

export class AcilisSinema {
    private bitis = 0;
    private kod = '';
    private zaman: number[] = [];
    private el: HTMLElement | null = null;
    /** Motor sönük: alev ve iz yok. */
    sonuk = false;

    /** Sinema bitene kadar kontrol kilitli. */
    get kilitli(): boolean { return this.suruyor; }
    get suruyor(): boolean { return performance.now() < this.bitis; }

    /** Hikâye adımı geldi. */
    adim(kod: string): void {
        if (kod === this.kod) return;
        this.kod = kod;
        if (kod === 'uyanis') this.baslat();
        document.body.classList.toggle('sinema', kod === 'uyanis' || kod === 'kamera');
    }

    private baslat(): void {
        this.bitis = performance.now() + SINEMA_SURE_MS;
        this.sonuk = true;
        for (const [sn, bas, son, sure] of ACILIS_KARE) this.zaman.push(window.setTimeout(() => sceneManager.sinema(bas, son, sure), sn * 1000));
        const el = this.el = document.createElement('div'), p = PERDELER[1];
        el.className = 'acilis-perde';
        el.innerHTML = '<div><p></p><span></span></div><small>Geçmek için bir tuşa bas</small>';
        el.querySelector('p')!.textContent = p.soz;
        el.querySelector('span')!.textContent = p.kaynak;
        el.addEventListener('animationend', e => { if (e.target === el) el.remove(); });
        document.body.appendChild(el);
        for (const o of ['keydown', 'pointerdown'] as const) window.addEventListener(o, this.gec, { capture: true });
        this.zaman.push(window.setTimeout(this.birak, SINEMA_SURE_MS));
    }

    private readonly birak = (): void => { for (const o of ['keydown', 'pointerdown'] as const) window.removeEventListener(o, this.gec, { capture: true }); };

    /** Bir tuş ya da tık sinemayı geçer; o basış oyuna işlemez. */
    private readonly gec = (): void => {
        this.birak();
        this.zaman.forEach(clearTimeout);
        this.zaman = [];
        this.bitis = performance.now() + 200;
        this.el?.remove();
        sceneManager.sinema(sceneManager.getEffectiveZoom(), 450, 1);
    };

    /** Motor şu an ateşlendiyse true (bir kez). */
    atesle(hareketli: boolean): boolean {
        if (!this.sonuk || (!hareketli && this.kod === 'uyanis')) return false;
        this.sonuk = false;
        return true;
    }
}
