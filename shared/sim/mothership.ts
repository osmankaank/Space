// Kovan: hareket, postlar, kenetlenme, ambar ağzı (GDD §6).

import { B } from './balance';
import { blockers, pushOutCapsule } from './collision';
import { kapiSarji } from './gate';
import { tonajCarpani } from './meta';
import { motorCarpani } from './posts';
import * as vec from './vec';
import type { V2 } from './vec';
import type { Fighter, Mothership, Post, World } from './types';

/**
 * Kovan gövdesindeki fiziksel post yerleşimi. Model bu tablodan üretiliyor
 * (client/mothership-model.ts) — sim ile görsel asla ayrışmasın diye tek kaynak.
 * Yerel eksen: +Z pruva, +X sancak.
 */
export const POST_LAYOUT = [
    { id: 'helm', kind: 'helm' as const, ad: 'DÜMEN', off: { x: 0, z: 150 } },
    { id: 'scanner', kind: 'scanner' as const, ad: 'TARAYICI', off: { x: 62, z: 70 } },
    { id: 'reactor', kind: 'reactor' as const, ad: 'REAKTÖR', off: { x: -62, z: 70 } },
    { id: 'turret_p', kind: 'turret' as const, ad: 'İSKELE TARETİ', off: { x: -80, z: -30 } },
    { id: 'turret_s', kind: 'turret' as const, ad: 'SANCAK TARETİ', off: { x: 80, z: -30 } },
    { id: 'refinery', kind: 'refinery' as const, ad: 'RAFİNERİ', off: { x: 0, z: -125 } },
];

/** Faz 0 postları: dümen + 2 taret (§19.4). */
export function makePosts(): Post[] {
    return POST_LAYOUT.map(p => ({ id: p.id, kind: p.kind, off: { ...p.off }, crew: null, cd: 0, bot: false, kirik: false }));
}

/** Postun dünya koordinatı — Kovan döndükçe döner. */
export function postWorldPos(ship: Mothership, post: Post): V2 {
    const c = Math.cos(ship.heading);
    const s = Math.sin(ship.heading);
    return {
        x: ship.pos.x + post.off.x * c + post.off.z * s,
        z: ship.pos.z - post.off.x * s + post.off.z * c,
    };
}

export const findPost = (ship: Mothership, id: string | null) =>
    id ? ship.posts.find(p => p.id === id) ?? null : null;

/** E: yakın boş posta kenetlen; zaten kenetliyse ayrıl. */
export function toggleDock(ship: Mothership, f: Fighter): boolean {
    if (f.post) {
        const p = findPost(ship, f.post);
        if (p) p.crew = null;
        f.post = null;
        return true;
    }
    if (f.dead) return false;

    let best: Post | null = null;
    let bestD: number = B.POST_YARICAP;
    for (const p of ship.posts) {
        if (p.crew || p.kirik) continue;
        const d = vec.dist(f.pos, postWorldPos(ship, p));
        if (d < bestD) { bestD = d; best = p; }
    }
    if (!best) return false;

    best.crew = f.id;
    f.post = best.id;
    f.dest = null;
    f.salvaging = null;
    return true;
}

/** Aynı fizik hem oyuncu hem rakip Kovan'ı sürer (§10: NPC oyuncu kurallarıyla oynar). */
export function stepMothership(w: World, ship: Mothership, dt: number): void {

    // Çarpma sonrası gaz zamanla toparlanır.
    ship.thrust = Math.min(1, ship.thrust + B.KOVAN_TOPARLANMA * dt);

    // Kapı şarjı sırasında motorlar kilitli (§5.1) — her Kovan kendi şarjıyla.
    const locked = w.gate.open && kapiSarji(w, ship) > 0 &&
        vec.dist(ship.pos, w.gate.pos) <= w.gate.radius;

    // Enkaz Modu'nda motorlar ölü (§6.2).
    if (ship.dest && !locked && ship.enkaz < 0) {
        const d = vec.dist(ship.pos, ship.dest);
        if (d <= B.KOVAN_VARIS) {
            ship.dest = null;
            ship.turnDir = 0;
        } else {
            const want = vec.bearing(ship.pos, ship.dest);
            const diff = vec.angleDiff(ship.heading, want);

            // Histerezis: tam arkaya tıklandığında her karede yön değiştirip
            // gemiyi titretmesin diye bir yöne kilitlenir.
            if (ship.turnDir === 0 && Math.abs(diff) > B.DONUS_KILIT) {
                ship.turnDir = diff >= 0 ? 1 : -1;
            } else if (ship.turnDir !== 0 && Math.abs(diff) < B.DONUS_BIRAK) {
                ship.turnDir = 0;
            }

            // TEST çarpanı dönüşe de uygulanır; yoksa uçarcasına giden ama
            // kütük gibi dönen bir gemi çıkıyor. Yalnız OYUNCUNUN Kovan'ı.
            const dbg = ship === w.ship ? w.debug.kovan : 1;
            // Tonaj dönüşü de ağırlaştırır (§6.3).
            const agirlik = tonajCarpani(ship.mod.tonaj);
            const rate = B.KOVAN_DONUS * dbg * agirlik * dt;
            const yeni = ship.turnDir !== 0
                ? ship.heading + ship.turnDir * rate
                : vec.turnToward(ship.heading, want, rate);

            // Dönüş merkezi kıçta: kıç noktası sabit kalır, pruva savrulur.
            // Kamyon hissi — devasa bir gemiyi çeviriyorsun.
            const arm = B.KOVAN_BOYU * B.KOVAN_DONUS_MERKEZI;
            const kicOnce = {
                x: ship.pos.x - Math.sin(ship.heading) * arm,
                z: ship.pos.z - Math.cos(ship.heading) * arm,
            };
            ship.heading = vec.wrapAngle(yeni);
            ship.pos.x = kicOnce.x + Math.sin(ship.heading) * arm;
            ship.pos.z = kicOnce.z + Math.cos(ship.heading) * arm;

            // Dönerken yavaşlar — ağır, momentumlu his. Geri vites yok.
            const align = Math.max(0, Math.cos(vec.angleDiff(ship.heading, want)));
            // Motor pip'i hızlandırır, açık yarıklar yavaşlatır (§6.1, §6.2).
            const yarikCezasi = Math.max(0.35, 1 - ship.breaches.length * B.YARIK_HIZ_CEZASI);
            const hiz = B.KOVAN_HIZI * motorCarpani(ship) * yarikCezasi * dbg * agirlik;
            const step = Math.min(d - B.KOVAN_VARIS, hiz * align * ship.thrust * dt);
            ship.pos.x += Math.sin(ship.heading) * step;
            ship.pos.z += Math.cos(ship.heading) * step;
        }
    }

    // Katı cisimlerle çarpışma: dışarı it, kafa kafaya çarptıysa gazı kes.
    // Sıyırma darbeleri gazı kesmez — yoksa gövde boyunca sürtünürken
    // sürekli duruyormuş gibi olur.
    const hit = pushOutCapsule(
        ship.pos, ship.heading,
        B.KOVAN_BOYU * B.KOVAN_KAPSUL_UZUNLUK,
        B.KOVAN_ENI * B.KOVAN_KAPSUL_YARICAP,
        blockers(w, ship === w.ship ? 'ship' : 'rivalship'),
    );
    if (hit) {
        const ileri = { x: Math.sin(ship.heading), z: Math.cos(ship.heading) };
        const kafaKafaya = Math.max(0, -(ileri.x * hit.normal.x + ileri.z * hit.normal.z));
        if (kafaKafaya > B.KOVAN_CARPMA_ESIGI) {
            ship.thrust = Math.min(ship.thrust, Math.max(B.KOVAN_CARPMA_TABAN, 1 - kafaKafaya));
        }
    }

    // Kenetli avcılar Kovan'la birlikte taşınır.
    for (const p of ship.posts) {
        if (p.cd > 0) p.cd = Math.max(0, p.cd - dt);
        if (!p.crew) continue;
        const f = w.fighters[p.crew];
        if (!f) { p.crew = null; continue; }
        f.pos = postWorldPos(ship, p);
        f.heading = ship.heading;
    }
}

/** Ambar ağzının dünya koordinatı — Kovan'ın kıçında, gövdeyle birlikte döner. */
export function bayWorldPos(ship: Mothership): V2 {
    const c = Math.cos(ship.heading);
    const s = Math.sin(ship.heading);
    const o = B.AMBAR_AGZI_OFFSET;
    return { x: ship.pos.x + o.x * c + o.z * s, z: ship.pos.z - o.x * s + o.z * c };
}

/** Ambar ağzı: içine uçarsın, kargo boşalır. Kenetlenme yok (§6.1). */
export function stepCargoBay(w: World): void {
    // Her avcı KENDİ mürettebatının ambarına boşaltır.
    const hedefler: { ship: Mothership; faction: string }[] = [{ ship: w.ship, faction: 'crew' }];
    if (w.rival) hedefler.push({ ship: w.rival.ship, faction: 'rival' });

    for (const h of hedefler) {
        const bay = bayWorldPos(h.ship);
        // Çekim Işını (§6.3): yakındaki düşmüş konteynerler doğrudan ambara.
        if (h.ship.mod.cekim > 0) {
            for (let i = w.containers.length - 1; i >= 0; i--) {
                const c = w.containers[i];
                if (vec.dist(c.pos, h.ship.pos) > h.ship.mod.cekim) continue;
                h.ship.hold[c.kaynak] += c.units;
                w.containers.splice(i, 1);
            }
        }
        for (const f of Object.values(w.fighters)) {
            if (f.faction !== h.faction) continue;
            if (f.dead || f.post || f.cargo <= 0 || !f.cargoType) continue;
            if (vec.dist(f.pos, bay) > B.AMBAR_AGZI_YARICAP) continue;
            h.ship.hold[f.cargoType] += f.cargo;
            f.cargo = 0;
            f.cargoType = null;
        }
    }
}
