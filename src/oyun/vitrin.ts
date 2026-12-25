// Model vitrini: cokus.html?vitrin=gobek,yukgemisi,cokus modelleri oyunun ışığında döndürür.
// Tekerlekle yaklaş. Yalnız geliştirme için; ana pakete girmez (main.ts gerekince yükler).

import type * as THREE from 'three';
import { MODEL, modelKur, type ModelAd } from './modeller';

export function vitrinKur(sahne: THREE.Scene, adlar: string[], y: number): (t: number) => void {
    const nesneler = adlar.filter((a): a is ModelAd => a in MODEL).map((ad, i, l) => {
        const { g } = modelKur(ad, 150);
        g.position.set((i - (l.length - 1) / 2) * 190, y, -130);
        sahne.add(g);
        return g;
    });
    return t => nesneler.forEach((g, i) => g.rotation.set(0, t * 0.35 + i * 0.6, 0));
}
