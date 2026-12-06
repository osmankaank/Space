// Kapı: 90 sn şarj, kesilirse %50 oranında geri sayar, çıkışta ganimet kalıcı (GDD §5.1).

import { holdTotal } from './archetypes';
import { B, at } from './balance';
import { kapiCarpani } from './posts';
import { seferSuresi } from './sefer';
import * as vec from './vec';
import type { Mothership, World } from './types';

export function stepGate(w: World, dt: number): void {
    const g = w.gate;

    if (!g.open && w.t >= at(B.KAPI_ACILIS, seferSuresi(w))) {
        g.open = true;
        w.log.push({ t: w.t, msg: 'Kapı uyandı — merkezde, 800 birim yarıçap.' });
    }
    if (!g.open) return;

    const inside = vec.dist(w.ship.pos, g.pos) <= g.radius;

    // Kapı-sürücüsü pip'i ve rafineride üretilen Sıçrama Yakıtı şarjı hızlandırır.
    const hedef = gateTarget(w);

    if (inside) {
        const was = g.charge;
        g.charge = Math.min(hedef, g.charge + dt * kapiCarpani(w.ship));
        if (was === 0) w.log.push({ t: w.t, msg: 'Sıçrama şarjı başladı — motorlar kilitli.' });
        if (g.charge >= hedef) {
            w.phase = 'escaped';
            w.extracted = { ...w.ship.hold };
            w.log.push({ t: w.t, msg: `Sıçradık. ${holdTotal(w.extracted)} birim çıkarıldı.` });
        }
    } else if (g.charge > 0) {
        g.charge = Math.max(0, g.charge - dt * B.KAPI_GERI_SAYIM);
    }

    // Rakip de aynı kuralla şarj eder (§5.1: birden fazla Kovan kaçabilir,
    // ilk çıkan öncelik primini alır). Şarj çubuğu HUD'da herkese görünür.
    const c = w.rival;
    if (!c) return;
    if (vec.dist(c.ship.pos, g.pos) <= g.radius) {
        if (c.sarj === 0) w.log.push({ t: w.t, msg: `${c.ad} Kapı'da şarja başladı!` });
        c.sarj = Math.min(gateTarget(w, c.ship), c.sarj + dt * kapiCarpani(c.ship));
        if (c.sarj >= gateTarget(w, c.ship)) {
            w.log.push({ t: w.t, msg: `${c.ad} Kapı'dan sıçradı — öncelik primi onların.` });
            for (const id of c.fighters) delete w.fighters[id];
            w.rival = null;
            w.rakipSonu = 'kacti';
        }
    } else if (c.sarj > 0) {
        c.sarj = Math.max(0, c.sarj - dt * B.KAPI_GERI_SAYIM);
    }
}

/** Kovan'ın Kapı şarjı: bizimki Kapı'da, rakibinki mürettebatında tutulur. */
export const kapiSarji = (w: World, ship: Mothership) =>
    ship === w.ship ? w.gate.charge : ship === w.rival?.ship ? w.rival.sarj : 0;

/** Gereken şarj süresi: rafineri ve Kondansatör kısaltır, Bozuk Sürücü uzatır (§6.3, §11.1). */
export const gateTarget = (w: World, ship: Mothership = w.ship) =>
    Math.max(20, B.KAPI_SARJI - ship.gateBonus - ship.mod.kapiBonus);

