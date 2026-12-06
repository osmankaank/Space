// Savaş: kilitleme, saldırı düğmesi, salvo, mermi yolculuğu, hasar (§7, §6.1).
//
// Tasarım anayasası §2.1: refleks sınamıyoruz. Nişan alma kilitlemeli ve
// otomatik; beceri konumlanma, cephane kararı ve ne zaman kaçacağını bilmek.
//
// His DarkOrbit: üç ayrı karar var ve üçü de yarım saniyeden yavaş.
//   1) SEÇ    — sol tık hedefi seçer, ateş etmez.
//   2) SALDIR — boşluk saldırıyı açar; açık kaldığı sürece salvo akar.
//   3) MENZİL — 900 birim. Dışına çıkınca kilit durur, silah susar. Kavganın
//      tamamı bu çemberin kıyısında geçer: dronlar 620'de kalır, roket
//      1150'ye uzanır, taret 3000'i tarar. Kim hangi çemberde durursa kazanır.

import { B } from './balance';
import { hasarCarpani, kalkanEmilimi, killFighter } from './fighter';
import { silahCarpani } from './posts';
import { iyonAktif } from './sefer';
import * as vec from './vec';
import type { Faction, Fighter, Mothership, Shot, ShotKind, World } from './types';

/** Yatak savunması herkese düşman; mürettebat ile rakip birbirine. */
export function hostile(a: Faction, b: Faction): boolean {
    if (a === b) return false;
    return true;
}

const canlıMi = (f: Fighter) => !f.dead;

/** Bir hedefin dünya konumu ve çarpışma yarıçapı. */
function hedefBilgi(w: World, id: string): { pos: vec.V2; r: number; faction: Faction } | null {
    if (id === 'ship') return { pos: w.ship.pos, r: B.KOVAN_ENI * B.KOVAN_KAPSUL_YARICAP, faction: 'crew' };
    if (id === 'rivalship' && w.rival) {
        return { pos: w.rival.ship.pos, r: B.KOVAN_ENI * B.KOVAN_KAPSUL_YARICAP, faction: 'rival' };
    }
    const f = w.fighters[id];
    if (f && !f.dead) return { pos: f.pos, r: B.AVCI_YARICAP * 2.2, faction: f.faction };
    const d = w.drones.find(x => x.id === id);
    if (d) return { pos: d.pos, r: B.AVCI_YARICAP * 2.6, faction: 'defense' };
    return null;
}

/**
 * Kalkan hasarın KALKAN_EMILIM kadarını yer, kalanı gövdeye sızar (DarkOrbit).
 * Yani kalkan doluyken bile gövden erir — dövüşten çıkma kararı hep açıktır.
 */
export function applyDamage(w: World, id: string, dmg: number, kaynak = ''): void {
    const kayit = (x: number, z: number, kalkan: boolean) =>
        w.hits.push({ x, z, dmg: Math.round(dmg), kalkan, hedef: id, kaynak, iska: false });

    if (id === 'ship' || id === 'rivalship') {
        const ship: Mothership | undefined = id === 'ship' ? w.ship : w.rival?.ship;
        if (!ship) return;
        if (id === 'ship' && w.debug.olumsuz) return;
        // Kalkan Jeneratörü modülü Kovan'a gelen hasarı düşürür (§6.3) —
        // İyon Fırtınası'nda değil (§13.2).
        if (!iyonAktif(w)) dmg *= ship.mod.kalkan;
        ship.hull -= dmg;
        kayit(ship.pos.x, ship.pos.z, false);
        return;
    }

    const f = w.fighters[id];
    if (f && !f.dead) {
        if (f.debug.olumsuz) return;
        f.shieldCd = B.KALKAN_GECIKME;
        let kalkanaGirdi = false;
        if (f.shield > 0) {
            const kalkanPayi = dmg * kalkanEmilimi(f);
            const emilen = Math.min(f.shield, kalkanPayi);
            f.shield -= emilen;
            // Kalkanın yetmediği kısım da gövdeye geçer.
            f.hull -= dmg - emilen;
            kalkanaGirdi = true;
        } else {
            f.hull -= dmg;
        }
        kayit(f.pos.x, f.pos.z, kalkanaGirdi);
        if (f.hull <= 0) killFighter(w, f);
        return;
    }

    const d = w.drones.find(x => x.id === id);
    if (d) {
        d.hull -= dmg;
        kayit(d.pos.x, d.pos.z, false);
        if (d.hull <= 0) {
            const i = w.drones.indexOf(d);
            w.drones.splice(i, 1);
            for (const x of Object.values(w.fighters)) if (x.target === d.id) x.target = null;
        }
    }
}

/**
 * Hedefe menzil uzaklığı: gövdenin YÜZEYİNE. Kovan 456 br boyunda; merkeze
 * göre ölçünce ateş edebilmek için neredeyse gövdeye yapışman gerekiyordu.
 * Avcı ve dron küçük — merkez yeter.
 */
export function menzilUzakligi(from: vec.V2, id: string, pos: vec.V2): number {
    const boy = id === 'ship' || id === 'rivalship' ? B.KOVAN_BOYU * 0.44 : 0;
    return Math.max(0, vec.dist(from, pos) - boy);
}

/** Mermi sınıfına göre hız ve menzil — menzil savaşının sayıları burada. */
const MERMI: Record<ShotKind, { hiz: number; menzil: number }> = {
    lazer: { hiz: B.AVCI_MERMI_HIZI, menzil: B.AVCI_MENZIL },
    roket: { hiz: B.AVCI_ROKET_HIZI, menzil: B.AVCI_ROKET_MENZIL },
    taret: { hiz: B.TARET_MERMI_HIZI, menzil: B.TARET_MENZIL },
};

export function spawnShot(
    w: World, faction: Faction, owner: string,
    from: vec.V2, to: vec.V2, damage: number, kind: ShotKind, ammo = 1,
    hedef: string | null = null,
): void {
    const dir = vec.norm(vec.sub(to, from));
    if (dir.x === 0 && dir.z === 0) return;
    const { hiz, menzil } = MERMI[kind];
    w.shots.push({
        id: `s${w.nextId++}`,
        faction, owner,
        pos: { ...from },
        vel: vec.scale(dir, hiz),
        // Güdümlü mermi kaçan hedefi kovalayabilsin: biraz daha uzun ömür.
        life: (menzil / hiz) * (hedef ? 1.6 : 1),
        damage,
        kind,
        ammo,
        hedef,
    });
}

/**
 * DarkOrbit NPC hareketi (emülatör AI/NpcAI.cs): her saniye hedefin
 * çevresindeki çemberde yeni bir noktaya gider — etrafında dönüp durur.
 * Açı zamandan ve kimlikten türetilir: sim deterministik kalsın.
 */
export function cemberNoktasi(w: World, kimlik: string, merkez: vec.V2, r: number): vec.V2 {
    let h = Math.floor(w.t) * 2654435761;
    for (let i = 0; i < kimlik.length; i++) h = Math.imul(h ^ kimlik.charCodeAt(i), 16777619);
    const aci = ((h >>> 0) % 3600) / 3600 * Math.PI * 2;
    return { x: merkez.x + Math.sin(aci) * r, z: merkez.z + Math.cos(aci) * r };
}

/** Mermi kimliğinden türetilen deterministik zar (0-1). */
const kimlikZari = (id: string) => ((Number(id.slice(1)) * 2654435761) >>> 0) % 1000 / 1000;

/**
 * Sabit sayı hissini kıran hasar zarı. Math.random yerine sayaçtan türetilir:
 * sim deterministik kalsın (GDD §16.5 — sunucu ile istemci aynı dünyayı görür).
 */
function zar(w: World): number {
    const n = (w.nextId * 2654435761) % 1000 / 1000;
    return 1 + (n - 0.5) * 2 * B.AVCI_HASAR_SAPMA;
}

/** Menzildeki en yakın düşman — istemci kilitlemesi ve yapay zekâ için. */
export function nearestHostile(
    w: World, from: vec.V2, faction: Faction, menzil: number, kargoluOncelik = false,
): string | null {
    let en: string | null = null;
    let enSkor = Infinity;

    for (const f of Object.values(w.fighters)) {
        if (!canlıMi(f) || !hostile(faction, f.faction)) continue;
        const d = vec.dist(from, f.pos);
        if (d > menzil) continue;
        // Kancalar doktrini: kargo taşıyanı önceler (§10.1).
        const skor = kargoluOncelik && f.cargo > 0 ? d * 0.35 : d;
        if (skor < enSkor) { enSkor = skor; en = f.id; }
    }

    for (const d of w.drones) {
        if (!hostile(faction, 'defense')) continue;
        const dd = vec.dist(from, d.pos);
        if (dd <= menzil && dd < enSkor) { enSkor = dd; en = d.id; }
    }

    return en;
}

/** Roket (Q): kilitli hedefe, lazerden uzun menzilden, ağır ve yavaş. */
export function fireRocket(w: World, f: Fighter): boolean {
    if (f.dead || f.post || f.rocketCd > 0 || !f.target) return false;
    const h = hedefBilgi(w, f.target);
    if (!h || !hostile(f.faction, h.faction)) return false;
    if (menzilUzakligi(f.pos, f.target, h.pos) > B.AVCI_ROKET_MENZIL) return false;

    f.rocketCd = B.AVCI_ROKET_SARJ;
    spawnShot(w, f.faction, f.id, f.pos, h.pos, B.AVCI_ROKET_HASAR * hasarCarpani(w, f, true) * zar(w), 'roket', 1, f.target);
    return true;
}

/**
 * Saldırı açıkken burun HEDEFE kilitlenir (DarkOrbit): gemi nereye uçarsa
 * uçsun, menzil dışında bile hedefe bakar. Sunucu stepCombat'ta, istemci
 * tahminde çağırır. moveFighter bu durumda burnu hiç çevirmez.
 */
export function hedefeDon(w: World, f: Fighter, dt: number): boolean {
    if (!f.firing || !f.target || f.dead || f.post) return false;
    const h = hedefBilgi(w, f.target);
    if (!h) return false;
    f.heading = vec.turnToward(f.heading, vec.bearing(f.pos, h.pos), B.AVCI_DONUS * dt);
    return true;
}

/** Avcı salvosu + kalkan yenilenmesi + mermi yolculuğu. */
export function stepCombat(w: World, dt: number): void {
    // --- Avcılar ---
    // İyon Fırtınası (§13.2): fırtına boyunca bütün kalkanlar sıfır, dolmaz.
    const iyon = iyonAktif(w);
    for (const f of Object.values(w.fighters)) {
        if (f.shieldCd > 0) f.shieldCd = Math.max(0, f.shieldCd - dt);
        if (f.dead) { f.firing = false; continue; }

        if (iyon) f.shield = 0;
        else if (f.shieldCd <= 0 && f.shield < f.maxShield) {
            f.shield = Math.min(f.maxShield, f.shield + f.maxShield * B.KALKAN_YENILENME * dt);
        }
        if (f.fireCd > 0) f.fireCd = Math.max(0, f.fireCd - dt);
        if (f.rocketCd > 0) f.rocketCd = Math.max(0, f.rocketCd - dt);

        // Kenetliyken avcının kendi silahı susar; taret ayrı bir post.
        if (f.post) continue;
        if (!f.target) { f.firing = false; continue; }

        const h = hedefBilgi(w, f.target);
        // Hedef öldü/kayboldu: kilit de saldırı da düşer (DarkOrbit aynısını yapar).
        if (!h || !hostile(f.faction, h.faction)) { f.target = null; f.firing = false; continue; }

        hedefeDon(w, f, dt);

        // Saldırı kapalıysa kilit durur ama silah susar — DarkOrbit'in ayrımı.
        // Konfig geçişinde de (§7: 3 sn).
        if (!f.firing || f.fireCd > 0 || f.konfigT > 0) continue;
        // MENZİL: dışarıdayken kilit korunur, ateş kesilir. Kavganın kalbi bu.
        if (menzilUzakligi(f.pos, f.target, h.pos) > B.AVCI_MENZIL) continue;

        f.fireCd = B.AVCI_ATIS_SARJ;
        salvo(w, f, h.pos);
    }

    stepShots(w, dt);
}

/**
 * Tek atış değil salvo: iki ışın, namlulardan yan yana çıkar. Görsel olarak
 * DarkOrbit'in lazer akışı, mekanik olarak da aynı — küçük hasar, sık vuruş.
 */
function salvo(w: World, f: Fighter, hedef: vec.V2): void {
    const yan = { x: Math.cos(f.heading), z: -Math.sin(f.heading) };
    const dmg = B.AVCI_HASAR * f.ammo * hasarCarpani(w, f) * zar(w);
    for (let i = 0; i < B.AVCI_LAZER; i++) {
        const off = (i - (B.AVCI_LAZER - 1) / 2) * 14;
        const from = { x: f.pos.x + yan.x * off, z: f.pos.z + yan.z * off };
        spawnShot(w, f.faction, f.id, from, hedef, dmg, 'lazer', f.ammo, f.target);
    }
}

/**
 * Lazer ve roket GÜDÜMLÜ: her tick hedefe yönelir, varınca işler (DarkOrbit —
 * kilitli hedef yolda kaçırılmaz, kaçmanın yolu menzilden çıkmak). Lazerin
 * ıska şansı var. Taret mermisi balistik (§6.1): önüne nişan alınır, ilk
 * çarptığı düşmana işler. Hedefi kaybolan güdümlü mermi de balistik devam eder.
 */
function stepShots(w: World, dt: number): void {
    for (let i = w.shots.length - 1; i >= 0; i--) {
        const s = w.shots[i];
        s.life -= dt;

        const h = s.hedef ? hedefBilgi(w, s.hedef) : null;
        if (h && s.hedef) {
            const hiz = Math.hypot(s.vel.x, s.vel.z);
            const adim = hiz * dt;
            const d = vec.dist(s.pos, h.pos);
            if (d <= adim + h.r * 0.5) {
                const isabet = s.kind !== 'lazer' || kimlikZari(s.id) < B.AVCI_ISABET;
                if (isabet) applyDamage(w, s.hedef, s.damage, s.owner);
                else w.hits.push({ x: h.pos.x, z: h.pos.z, dmg: 0, kalkan: false, hedef: s.hedef, kaynak: s.owner, iska: true });
                w.shots.splice(i, 1);
                continue;
            }
            const dir = vec.norm(vec.sub(h.pos, s.pos));
            s.vel = vec.scale(dir, hiz);
            s.pos.x += dir.x * adim;
            s.pos.z += dir.z * adim;
            if (s.life <= 0) w.shots.splice(i, 1);
            continue;
        }

        const once = { ...s.pos };
        s.pos.x += s.vel.x * dt;
        s.pos.z += s.vel.z * dt;

        const carpan = ilkCarpma(w, s, once);
        if (carpan) {
            applyDamage(w, carpan, s.damage, s.owner);
            w.shots.splice(i, 1);
            continue;
        }
        if (s.life <= 0) w.shots.splice(i, 1);
    }
}

/** Bir karede alınan yol boyunca ilk çarpma. Hızlı mermi hedefi atlamasın. */
function ilkCarpma(w: World, s: Shot, once: vec.V2): string | null {
    const adaylar: { id: string; pos: vec.V2; r: number; faction: Faction }[] = [];

    for (const f of Object.values(w.fighters)) {
        if (f.dead || !hostile(s.faction, f.faction)) continue;
        adaylar.push({ id: f.id, pos: f.pos, r: B.AVCI_YARICAP * 2.2, faction: f.faction });
    }
    for (const d of w.drones) {
        if (!hostile(s.faction, 'defense')) continue;
        adaylar.push({ id: d.id, pos: d.pos, r: B.AVCI_YARICAP * 2.6, faction: 'defense' });
    }
    if (hostile(s.faction, 'crew')) {
        adaylar.push({ id: 'ship', pos: w.ship.pos, r: B.KOVAN_ENI * B.KOVAN_KAPSUL_YARICAP, faction: 'crew' });
    }
    if (w.rival && hostile(s.faction, 'rival')) {
        adaylar.push({ id: 'rivalship', pos: w.rival.ship.pos, r: B.KOVAN_ENI * B.KOVAN_KAPSUL_YARICAP, faction: 'rival' });
    }

    let en: string | null = null;
    let enT = Infinity;
    for (const a of adaylar) {
        const t = segmentHit(once, s.pos, a.pos, a.r);
        if (t !== null && t < enT) { enT = t; en = a.id; }
    }
    return en;
}

/** Doğru parçası–daire kesişimi; dönen değer parça üzerindeki oran. */
function segmentHit(a: vec.V2, b: vec.V2, c: vec.V2, r: number): number | null {
    const dx = b.x - a.x, dz = b.z - a.z;
    const fx = a.x - c.x, fz = a.z - c.z;
    const A = dx * dx + dz * dz;
    if (A < 1e-6) return vec.dist(a, c) <= r ? 0 : null;
    const Bq = 2 * (fx * dx + fz * dz);
    const C = fx * fx + fz * fz - r * r;
    const disc = Bq * Bq - 4 * A * C;
    if (disc < 0) return null;
    const sq = Math.sqrt(disc);
    for (const t of [(-Bq - sq) / (2 * A), (-Bq + sq) / (2 * A)]) {
        if (t >= 0 && t <= 1) return t;
    }
    return null;
}

/** Taret ateşi: silah pip'i hasarı ve şarjı belirler (§6.1). */
export function turretFire(w: World, ship: Mothership, postId: string, hedef: vec.V2, faction: Faction): boolean {
    const p = ship.posts.find(x => x.id === postId);
    if (!p || p.kind !== 'turret' || p.cd > 0) return false;

    const carpan = silahCarpani(ship);
    // Salvo Bataryası şarjı uzatır; Enkaz Modu'nda taretler %30 güçle çalışır (§6.2).
    p.cd = (B.TARET_SARJ / Math.max(0.4, carpan)) * ship.mod.taretSarj;
    const guc = ship.mod.taretHasar * (ship.enkaz >= 0 ? B.ENKAZ_TARET : 1);

    const c = Math.cos(ship.heading), s = Math.sin(ship.heading);
    const from = {
        x: ship.pos.x + p.off.x * c + p.off.z * s,
        z: ship.pos.z - p.off.x * s + p.off.z * c,
    };
    spawnShot(w, faction, faction === 'crew' ? 'ship' : 'rivalship', from, hedef, B.TARET_HASARI * carpan * guc, 'taret');
    return true;
}
