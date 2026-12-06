// Çöküş cephesi: dıştan içe kapanan halka (GDD §9).
// Mevcut RadiationSystem'in yaptığı iş — burada sunucu otoritesiyle.

import { B, at } from './balance';
import * as vec from './vec';
import type { World } from './types';
import { killFighter } from './fighter';
import { kalkanCarpani } from './posts';
import { iyonAktif, seferSuresi } from './sefer';

const CENTER = { x: 0, z: 0 };

/** t anındaki cephe yarıçapı + tamamlanan kademe sayısı (`sure`: sefer uzunluğu). */
export function frontAt(t: number, sure: number = B.SEFER_SURESI): { radius: number; stage: number } {
    let r: number = B.SISTEM_YARICAPI;
    let prev: number = B.SISTEM_YARICAPI;
    let stage = 0;

    for (const k of B.COKUS_KADEMELERI) {
        const start = at(k.at, sure);
        const end = start + B.KADEME_SURESI;
        if (t >= end) { r = k.r; prev = k.r; stage++; continue; }
        if (t > start) {
            r = prev + (k.r - prev) * ((t - start) / B.KADEME_SURESI);
        }
        break;
    }
    return { radius: r, stage };
}

/** Sonraki kapanmaya kalan saniye; uyarı penceresi dışındaysa -1 (§9: sürpriz ölüm yok). */
function warningAt(t: number, sure: number): number {
    for (const k of B.COKUS_KADEMELERI) {
        const start = at(k.at, sure);
        if (t > start) continue;
        const left = start - t;
        return left <= B.KADEME_UYARISI ? left : -1;
    }
    return -1;
}

export function stepCollapse(w: World, dt: number): void {
    const sure = seferSuresi(w);
    const { radius, stage } = frontAt(w.t, sure);
    const prevStage = w.collapse.stage;
    const prevWarn = w.collapse.warning;

    w.collapse.radius = radius;
    w.collapse.stage = stage;
    w.collapse.warning = warningAt(w.t, sure);

    if (prevWarn < 0 && w.collapse.warning >= 0) {
        w.log.push({ t: w.t, msg: `Çöküş ${Math.ceil(w.collapse.warning)} saniyede kapanıyor — içeri girin.` });
    }
    if (stage > prevStage) {
        w.log.push({ t: w.t, msg: `Çöküş kademe ${stage}. Güvenli yarıçap ${Math.round(radius)}.` });
    }

    // Cephe geçtiği yatakları yutar (§5: "3-4 yatak kaldı").
    for (const b of w.beds) {
        if (b.lost || vec.dist(b.pos, CENTER) <= radius) continue;
        b.lost = true;
        b.active = 0;
        for (const f of Object.values(w.fighters)) {
            if (f.salvaging === b.id) { f.salvaging = null; f.salvageT = 0; }
        }
        w.log.push({ t: w.t, msg: `${b.name} Çöküş'e girdi — kayboldu.` });
    }

    // Cephe dışında kalan her şey erir.
    for (const f of Object.values(w.fighters)) {
        if (f.dead || f.debug.olumsuz) continue;
        if (vec.dist(f.pos, CENTER) <= radius) continue;
        f.hull -= B.AVCI_GOVDE * B.COKUS_HASARI * dt;
        if (f.hull <= 0) killFighter(w, f);
    }

    for (const ship of [w.ship, w.rival?.ship]) {
        if (!ship) continue;
        if (ship === w.ship && w.debug.olumsuz) continue;
        if (vec.dist(ship.pos, CENTER) <= radius) continue;
        // Kalkan pip'i gelen hasarı düşürür (§6.1).
        ship.hull -= ship.maxHull * B.COKUS_HASARI * kalkanCarpani(ship, iyonAktif(w)) * dt;
    }

    stepStarHeat(w, dt);
}

/**
 * Yıldız koronası: merkeze fazla sokulan yanar. Kapı yıldızın hemen dışında
 * döndüğü için son aşama koronanın kıyısında geçer — §5'teki "tepe" anı.
 */
function stepStarHeat(w: World, dt: number): void {
    const s = w.star;
    for (const f of Object.values(w.fighters)) {
        if (f.dead || f.debug.olumsuz) continue;
        const d = vec.dist(f.pos, s.pos);
        if (d > s.heatRadius) continue;
        // Merkeze yaklaştıkça sertleşir.
        const siddet = 1 - d / Math.max(1, s.heatRadius);
        f.hull -= B.AVCI_GOVDE * s.heatDps * Math.max(0.2, siddet) * dt;
        if (f.hull <= 0) killFighter(w, f);
    }

    for (const ship of [w.ship, w.rival?.ship]) {
        if (!ship) continue;
        if (ship === w.ship && w.debug.olumsuz) continue;
        const dk = vec.dist(ship.pos, s.pos);
        if (dk > s.heatRadius) continue;
        const siddet = 1 - dk / Math.max(1, s.heatRadius);
        ship.hull -= ship.maxHull * s.heatDps * Math.max(0.2, siddet) * kalkanCarpani(ship, iyonAktif(w)) * dt;
    }
}

