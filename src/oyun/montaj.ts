// Montaj sahnesi: yeni bölüm takılırken pencereler çekilir, kamera gemiye iner, parça gelip kenetlenince adı yazar.
// Parçanın uçuşu sahne.ts'te; burada kamera, ses ve yazı.

import { BOLUMLER, type Bolum } from '../../shared/oyun/bolum';
import { HANEDANLAR } from '../../shared/oyun/hanedan';
import { gemiTanim } from '../../shared/oyun/parca';
import { sceneManager } from '../rendering/SceneManager';
import type { GemiParca } from './gemiler3d';
import { ses } from './ses';

const YAKIN = 190, KART_MS = 3800;

export class MontajSahnesi {
    private el = document.createElement('div');
    private bitis = 0;
    private donus = 0;
    suruyor = false;

    constructor(kok: HTMLElement, private bitti: () => void) {
        this.el.className = 'montaj-kart';
        kok.appendChild(this.el);
    }

    basla(): void {
        this.suruyor = true;
        this.bitis = performance.now() + 9000;   // parça hiç kenetlenmezse de pencereler döner
        this.donus = Math.max(this.donus, sceneManager.hedefZoom);
        document.body.classList.add('montaj');
        sceneManager.sinema(sceneManager.hedefZoom, YAKIN, 0.9);
        ses.cal('ftl_giris', undefined, 0.35);
    }

    kenet(yeni: readonly GemiParca[], gemi: number): void {
        const h = gemiTanim(gemi).hanedan, p = yeni[yeni.length - 1], b: Bolum | null = p === 'bicak' || p === 'top' ? p : p === 'govde' ? null : 'kanat';
        const [ad, is, alt] = yeni.includes('govde') && h
            ? [`${HANEDANLAR[h].ad} Gövdesi`, HANEDANLAR[h].kural, `<span>+10 yuva</span><span>V · ${gemiTanim(gemi).aktifAd}</span>`]
            : [BOLUMLER[b ?? 'kanat'].ad, BOLUMLER[b ?? 'kanat'].is, `<span>+${BOLUMLER[b ?? 'kanat'].kare} yuva</span>`];
        this.el.innerHTML = `<small>TAKILDI</small><b>${ad}</b><p>${is}</p><div>${alt}</div>`;
        this.el.classList.add('acik');
        this.bitis = performance.now() + KART_MS;
        ses.cal('kenet');
        sceneManager.sarsinti.ekle(0.4);
    }

    /** Tık ya da tuş: parça yerine oturduysa sahneyi bitirir. */
    gec(): void { if (this.el.classList.contains('acik')) this.bitis = 0; }

    guncelle(): void {
        if (!this.suruyor || performance.now() < this.bitis) return;
        this.suruyor = false;
        this.el.classList.remove('acik');
        document.body.classList.remove('montaj');
        sceneManager.sinema(YAKIN, this.donus, 1.4);
        this.donus = 0;
        this.bitti();
    }
}
