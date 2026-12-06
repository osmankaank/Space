// Avcı: hareket, ölüm → kargo düşürme, Kovan'dan yeniden doğma (GDD §7).

import { B } from './balance';
import * as vec from './vec';
import { blockers, pushOut, type Blocker } from './collision';
import type { Faction, Fighter, Mothership, World } from './types';

export function makeFighter(
    id: string, name: string, pos: vec.V2, faction: Faction = 'crew',
): Fighter {
    return {
        id, name, faction,
        pos: vec.clone(pos),
        heading: 0,
        hull: B.AVCI_GOVDE,
        maxHull: B.AVCI_GOVDE,
        shield: B.AVCI_KALKAN,
        maxShield: B.AVCI_KALKAN,
        target: null,
        firing: false,
        fireCd: 0,
        konfig: faction === 'crew' ? 'yuk' : 'kavga',
        konfigT: 0,
        formasyon: 'standart',
        formasyonCd: 0,
        rocketCd: 0,
        debug: { hiz: 1, olumsuz: false },
        shieldCd: 0,
        ammo: 1,
        ai: null,
        cargo: 0,
        cargoType: null,
        post: null,
        dest: null,
        repairing: null,
        salvaging: null,
        salvageT: 0,
        dead: false,
        respawn: 0,
    };
}

// ---------------------------------------------------------------- konfig + formasyon

/**
 * İki hazır ayar (§7). Dalışa Yük, temasa Kavga — C ile geçilir, 3 sn geçişte
 * silah susar. Güç yana büyür: biri bir şeyi alır, bir şeyi verir.
 */
export const KONFIGLER = {
    yuk: { ad: 'YÜK', kargo: 1.4, hiz: 1.15, hasar: 0.6, kalkan: 1 },
    kavga: { ad: 'KAVGA', kargo: 0.5, hiz: 1, hasar: 1.25, kalkan: 1.3 },
} as const;

export interface Formasyon {
    id: string; ad: string;
    hasar?: number; kalkan?: number; can?: number; hiz?: number; roket?: number;
    /** Kalkan emilimine eklenen. */
    emilim?: number;
}

/**
 * DarkOrbit dron formasyonları (emülatör Player.cs stat hesapları) — tamamı
 * yana güç. V ile sıradakine geçilir, 3 sn şarj (docs/DARKORBIT_REFERANS.md §5).
 */
export const FORMASYONLAR: Formasyon[] = [
    { id: 'standart', ad: 'Standart' },
    { id: 'kaplumbaga', ad: 'Kaplumbağa', hasar: 0.925, kalkan: 1.1, roket: 0.925 },
    { id: 'ok', ad: 'Ok', hasar: 0.97, roket: 1.2 },
    { id: 'matkap', ad: 'Matkap', hasar: 1.2, kalkan: 0.75, hiz: 0.95 },
    { id: 'kalp', ad: 'Kalp', hasar: 0.95, kalkan: 0.8, can: 1.2 },
    { id: 'yengec', ad: 'Yengeç', hiz: 0.85, emilim: 0.2 },
    { id: 'halka', ad: 'Halka', hasar: 0.75, kalkan: 1.85, hiz: 0.95 },
];

export const formasyon = (f: Fighter) => FORMASYONLAR.find(x => x.id === f.formasyon) ?? FORMASYONLAR[0];

/** Salvo ve roket hasar çarpanı: konfig × formasyon × (rakipte) zorluk. */
export const hasarCarpani = (w: World, f: Fighter, roket = false) =>
    (roket ? (formasyon(f).roket ?? 1) : KONFIGLER[f.konfig].hasar * (formasyon(f).hasar ?? 1))
    * (f.faction === 'rival' ? w.zorluk : 1);

export const kalkanEmilimi = (f: Fighter) => Math.min(1, B.KALKAN_EMILIM + (formasyon(f).emilim ?? 0));

/** Kargo kapasitesi: taban + Kovan'ın Kargo modülü, konfigle ölçeklenir. */
export const kargoKapasitesi = (w: World, f: Fighter) =>
    Math.max(1, Math.round((B.AVCI_KARGO + (f.faction === 'crew' ? w.ship.mod.kargo : 0)) * KONFIGLER[f.konfig].kargo));

/**
 * Maks. gövde/kalkanı konfig, formasyon ve zorluktan yeniden kurar; mevcut
 * değerler ORANLA korunur (formasyon değiştirmek bedava can vermesin).
 */
export function statYenile(w: World, f: Fighter): void {
    const fm = formasyon(f);
    const guc = f.faction === 'rival' ? w.zorluk : 1;
    const hOran = f.maxHull > 0 ? f.hull / f.maxHull : 1;
    const kOran = f.maxShield > 0 ? f.shield / f.maxShield : 1;
    f.maxHull = B.AVCI_GOVDE * (fm.can ?? 1) * guc;
    f.maxShield = B.AVCI_KALKAN * KONFIGLER[f.konfig].kalkan * (fm.kalkan ?? 1) * guc;
    f.hull = f.maxHull * hOran;
    f.shield = f.maxShield * kOran;
}

/** C: konfig değiştir. Geçiş boyunca silah susar. */
export function konfigDegistir(w: World, f: Fighter): boolean {
    if (f.dead || f.konfigT > 0) return false;
    f.konfig = f.konfig === 'yuk' ? 'kavga' : 'yuk';
    f.konfigT = B.KONFIG_SURESI;
    statYenile(w, f);
    return true;
}

/** V: formasyon değiştir (ad verilmezse sıradaki). */
export function formasyonDegistir(w: World, f: Fighter, ad?: string): boolean {
    if (f.dead || f.formasyonCd > 0) return false;
    const i = FORMASYONLAR.findIndex(x => x.id === f.formasyon);
    const yeni = ad ? FORMASYONLAR.find(x => x.id === ad) : FORMASYONLAR[(i + 1) % FORMASYONLAR.length];
    if (!yeni || yeni.id === f.formasyon) return false;
    f.formasyon = yeni.id;
    f.formasyonCd = B.FORMASYON_SARJ;
    statYenile(w, f);
    return true;
}

/**
 * Kargo doldukça yavaşlarsın (§7). Botlar oyuncudan üçte bir yavaş. Konfig ve
 * formasyon da hızı değiştirir. Tahmin bu fonksiyonu yalnızca avcıyla çağırır,
 * o yüzden kargo oranı taban kapasiteye göre.
 */
export const fighterSpeed = (f: Fighter) =>
    (B.AVCI_HIZI - (B.AVCI_HIZI - B.AVCI_DOLU_HIZ) * Math.min(1, f.cargo / B.AVCI_KARGO))
    * (f.ai ? B.BOT_HIZ_ORANI : 1)
    * KONFIGLER[f.konfig].hiz * (formasyon(f).hiz ?? 1);

/**
 * Saf hareket. Sunucu da istemci de aynı fonksiyonu çağırır — istemci kendi
 * avcısını tahmin ederken (GDD §16.5) davranış birebir aynı olsun diye.
 */
export function moveFighter(f: Fighter, dt: number, katilar: Blocker[] = [], hizCarpani = 1): void {
    if (f.dead || f.post) return;

    if (f.dest) {
        const d = vec.dist(f.pos, f.dest);
        if (d <= B.AVCI_VARIS) {
            f.dest = null;
        } else {
            // Doğrudan hedefe gider; burun yönü sadece görsel olarak arkadan
            // yetişir. Yön kilitli hareket, dönüş yarıçapı varış eşiğinden
            // büyük olduğu için hedefin etrafında sonsuz turluyordu.
            // Saldırırken burun hedefte kalır (hedefeDon); yalnızca gövde kayar.
            if (!(f.firing && f.target)) {
                f.heading = vec.turnToward(f.heading, vec.bearing(f.pos, f.dest), B.AVCI_DONUS * dt);
            }
            const step = Math.min(d, fighterSpeed(f) * hizCarpani * dt) / d;
            f.pos.x += (f.dest.x - f.pos.x) * step;
            f.pos.z += (f.dest.z - f.pos.z) * step;
        }
    }

    // Kovan'lar katı; avcı içinden geçemez. (Avcılar birbirini
    // bloklamaz — hangar ağzında tıkanma olmasın.) Dışarı itildikten sonra
    // hedefe doğru teğet kaymaya devam eder.
    if (katilar.length) pushOut(f.pos, katilar, B.AVCI_YARICAP);
}

export function stepFighters(w: World, dt: number): void {
    const katilar = blockers(w);
    for (const f of Object.values(w.fighters)) {
        if (f.konfigT > 0) f.konfigT = Math.max(0, f.konfigT - dt);
        if (f.formasyonCd > 0) f.formasyonCd = Math.max(0, f.formasyonCd - dt);
        if (f.dead) {
            f.respawn -= dt;
            if (f.respawn <= 0) respawn(w, f);
            continue;
        }
        if (f.post) continue; // kenetliyken Kovan taşır

        // TEST çarpanı avcıya özel: rakibin avcıları bundan etkilenmez.
        moveFighter(f, dt, katilar, f.debug.hiz);

        // Düşmüş konteynerleri topla.
        const kap = kargoKapasitesi(w, f);
        if (f.cargo < kap) {
            for (let i = w.containers.length - 1; i >= 0; i--) {
                const c = w.containers[i];
                if (vec.dist(f.pos, c.pos) > B.KONTEYNER_TOPLAMA_YARICAP) continue;
                // Tek tür taşınır: farklı kaynaktaki konteynere dokunma.
                if (f.cargo > 0 && f.cargoType && f.cargoType !== c.kaynak) continue;
                const take = Math.min(c.units, kap - f.cargo);
                f.cargo += take;
                f.cargoType = c.kaynak;
                c.units -= take;
                if (c.units <= 0) w.containers.splice(i, 1);
                if (f.cargo >= kap) break;
            }
        }
    }
}

/**
 * Avcı KENDİ Kovan'ının kıçından çıkar — üsse dönüş yok (§16.3). Gövde
 * kapsülünün dışında doğar ki çarpışma onu anında itmesin.
 */
export function launchPos(w: World, ship: Mothership = w.ship): vec.V2 {
    const yan = ((w.nextId++ % 5) - 2) * 40;
    const c = Math.cos(ship.heading), s = Math.sin(ship.heading);
    const off = { x: yan, z: -B.DOGUS_MESAFESI };
    return {
        x: ship.pos.x + off.x * c + off.z * s,
        z: ship.pos.z - off.x * s + off.z * c,
    };
}

export function killFighter(w: World, f: Fighter): void {
    if (f.dead) return;
    if (f.post) {
        const p = w.ship.posts.find(p => p.id === f.post);
        if (p) p.crew = null;
        f.post = null;
    }
    // Kargo konteyner olarak düşer — herkes alabilir (§8.2).
    if (f.cargo > 0 && f.cargoType) {
        w.containers.push({ id: `c${w.nextId++}`, pos: vec.clone(f.pos), units: f.cargo, kaynak: f.cargoType });
        f.cargo = 0;
        f.cargoType = null;
    }
    f.dead = true;
    // Sürü Hangarı kısaltır, Enkaz Modu uzatır (§6.2, §6.3).
    const ship = f.faction === 'rival' && w.rival ? w.rival.ship : w.ship;
    f.respawn = ship.enkaz >= 0 ? B.ENKAZ_DOGUS : ship.mod.dogus;
    f.dest = null;
    f.target = null;
    f.shield = 0;
    f.repairing = null;
    f.salvaging = null;
    f.salvageT = 0;
    w.log.push({ t: w.t, msg: `${f.name} düştü — kargosu enkazda.` });
}

function respawn(w: World, f: Fighter): void {
    // Rakip avcı bizim Kovan'ımızdan doğuyordu: kendi gemisinden doğsun.
    const ship = f.faction === 'rival' && w.rival ? w.rival.ship : w.ship;
    f.dead = false;
    f.hull = f.maxHull;
    f.shield = f.maxShield;
    f.target = null;
    f.firing = false;
    f.pos = launchPos(w, ship);
    f.heading = ship.heading;
}
