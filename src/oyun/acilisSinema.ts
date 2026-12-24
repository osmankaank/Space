// Açılış sineması: siyahtan açılır, üst-alt şerit durur, kamera gemiden uzaklaşır.
// Sinema bitene kadar (SINEMA_SURE_MS) hiçbir eğitim arayüzü, telsiz mesajı veya eğitim sesi çıkmaz.
// Gemi güçsüz sürüklenir; motor oyuncu ilk kez yön verince ateşlenir.

import { sceneManager } from '../rendering/SceneManager';

export const SINEMA_SURE_MS = 4500;
const KILIT_MS = SINEMA_SURE_MS;

export class AcilisSinema {
    private basladi = -Infinity;
    private kod = '';
    /** Motor sönük: alev ve iz yok. */
    sonuk = false;

    /** İlk anda girdi yok sayılır: sinema bitene kadar kontrol kilitli. */
    get kilitli(): boolean { return performance.now() - this.basladi < KILIT_MS; }

    /** Açılış sineması (kamera uzaklaşması + siyahtan açılış) hâlâ sürüyor mu? */
    get suruyor(): boolean { return this.basladi > 0 && performance.now() - this.basladi < SINEMA_SURE_MS; }

    /** Hikâye adımı geldi. */
    adim(kod: string): void {
        if (kod === this.kod) return;
        this.kod = kod;
        if (kod === 'uyanis') {
            this.basladi = performance.now();
            this.sonuk = true;
            sceneManager.sinema(130, 450, SINEMA_SURE_MS / 1000);
            const perde = document.createElement('div');
            perde.className = 'acilis-perde';
            perde.addEventListener('animationend', () => perde.remove());
            document.body.appendChild(perde);
        }
        document.body.classList.toggle('sinema', kod === 'uyanis' || kod === 'kamera');
    }

    /** Motor şu an ateşlendiyse true (bir kez). */
    atesle(hareketli: boolean): boolean {
        if (!this.sonuk || (!hareketli && this.kod === 'uyanis')) return false;
        this.sonuk = false;
        return true;
    }
}
