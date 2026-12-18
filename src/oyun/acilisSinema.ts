// Açılış sineması: siyahtan açılır, üst-alt şerit durur, kamera gemiden uzaklaşır.
// Gemi güçsüz sürüklenir; motor oyuncu ilk kez yön verince ateşlenir. Pencereler gelince şeritler çekilir.

import { sceneManager } from '../rendering/SceneManager';

const KILIT_MS = 1500;

export class AcilisSinema {
    private basladi = -Infinity;
    private kod = '';
    /** Motor sönük: alev ve iz yok. */
    sonuk = false;

    /** İlk anda girdi yok sayılır: ekran daha karanlık. */
    get kilitli(): boolean { return performance.now() - this.basladi < KILIT_MS; }

    /** Hikâye adımı geldi. */
    adim(kod: string): void {
        if (kod === this.kod) return;
        this.kod = kod;
        if (kod === 'uyanis') {
            this.basladi = performance.now();
            this.sonuk = true;
            sceneManager.sinema(130, 450, 7);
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
