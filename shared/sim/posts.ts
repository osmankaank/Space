// Post etkileri: reaktör, tarayıcı, rafineri (GDD §6.1) + gövde yarıkları.
//
// Postların hepsi PASİF bir katkı üretir; postta insan varsa tam, Otomat varsa
// %55 (§12.1), kimse yoksa yok. Böylece "kim nerede oturuyor" ölçülebilir bir
// fark yaratıyor ve kimse görevlendirilmiş olmuyor.

import { B } from './balance';
import * as vec from './vec';
import { postWorldPos, toggleDock } from './mothership';
import { etkin } from './sefer';
import type { Breach, Mothership, Power, RefineKind, World } from './types';

/** Bir postun verimi: insan 1.0, Otomat 0.55, boş 0. */
export function postVerim(ship: Mothership, kind: string): number {
    let en = 0;
    for (const p of ship.posts) {
        if (p.kind !== kind || p.kirik) continue;
        if (p.crew) return 1;
        if (p.bot) en = Math.max(en, ship.mod.otomat);
    }
    return en;
}

/** Modül gücü ve Ölü Reaktör Hattı pip'ten yer (§6.3, §11.1). */
export const toplamPip = (ship: Mothership) =>
    Math.max(B.REAKTOR_MIN, B.REAKTOR_PIP + ship.bonusPip - ship.mod.pipKaybi);

/** Dağıtılmış pip'ler toplamı aşarsa en doludan kırpılır (sefer başı, modül değişimi). */
export function pipSigdir(ship: Mothership): void {
    const alanlar: (keyof Power)[] = ['motor', 'kalkan', 'silah', 'kapi'];
    while (alanlar.reduce((n, a) => n + ship.power[a], 0) > toplamPip(ship)) {
        const en = alanlar.sort((a, b) => ship.power[b] - ship.power[a])[0];
        ship.power[en]--;
    }
}

/**
 * Reaktör dağılımı yalnızca reaktör postundan değiştirilir; ama etkisi post
 * boşken de sürer — pip'ler yerinde kalır, sadece kimse kaydıramaz.
 */
export function shiftPower(ship: Mothership, alan: keyof Power, delta: number): boolean {
    const alanlar: (keyof Power)[] = ['motor', 'kalkan', 'silah', 'kapi'];
    const toplam = toplamPip(ship);

    if (delta > 0) {
        // Kullanılmayan pip varsa oradan, yoksa en dolu alandan al.
        const kullanilan = alanlar.reduce((n, a) => n + ship.power[a], 0);
        if (kullanilan < toplam) { ship.power[alan]++; return true; }
        const kaynak = alanlar
            .filter(a => a !== alan && ship.power[a] > 0)
            .sort((a, b) => ship.power[b] - ship.power[a])[0];
        if (!kaynak) return false;
        ship.power[kaynak]--;
        ship.power[alan]++;
        return true;
    }

    if (ship.power[alan] <= 0) return false;
    const hedef = alanlar
        .filter(a => a !== alan)
        .sort((a, b) => ship.power[a] - ship.power[b])[0];
    ship.power[alan]--;
    ship.power[hedef]++;
    return true;
}

// ---- Reaktör çarpanları ----

export const motorCarpani = (ship: Mothership) =>
    B.MOTOR_TABAN + ship.power.motor * B.MOTOR_ADIM;

/** Gelen hasar çarpanı: kalkan pip'i düşürür; İyon Fırtınası'nda (§13.2) işlemez. */
export const kalkanCarpani = (ship: Mothership, iyon = false) =>
    iyon ? 1 : Math.max(0.15, 1 - ship.power.kalkan * B.KALKAN_ADIM);

export const silahCarpani = (ship: Mothership) =>
    B.SILAH_TABAN + ship.power.silah * B.SILAH_ADIM;

export const kapiCarpani = (ship: Mothership) =>
    B.KAPI_TABAN + ship.power.kapi * B.KAPI_ADIM;

/**
 * Tarayıcı menzili. Post boşsa mürettebat yalnızca gözüyle görür; Yakıt Bulutu
 * yakınındayken menzil düşer (§8: sensör körlüğü).
 */
export function tarayiciMenzili(w: World, korluk = 0): number {
    const verim = postVerim(w.ship, 'scanner');
    const menzil = B.TARAYICI_TABAN + (B.TARAYICI_MENZIL - B.TARAYICI_TABAN) * verim;
    return menzil * w.ship.mod.tarayici * (1 - korluk) * (etkin(w, 'nebula') ? B.NEBULA_TARAYICI : 1);
}

/**
 * Radarda düşman teması görünür mü (§6.1: tarayıcı "haritayı açar"). Kovan'ın
 * tarayıcı menzilinde ya da avcılarımızdan birinin göz menzilinde (taban).
 */
export function goruluyor(w: World, p: vec.V2): boolean {
    if (vec.dist(p, w.ship.pos) <= tarayiciMenzili(w)) return true;
    const goz = B.TARAYICI_TABAN * (etkin(w, 'nebula') ? B.NEBULA_TARAYICI : 1);
    return Object.values(w.fighters).some(f => f.faction === 'crew' && !f.dead && vec.dist(f.pos, p) <= goz);
}

// ---- Gövde yarıkları ----

/**
 * Yarık HASAR ALMAYA bağlıdır, mevcut gövdeye değil: bir eşiğin altına inmek
 * bir yarık açar. Mevcut gövdeye bakılsaydı kapatılan yarık anında geri
 * açılıyordu — tamir imkânsız oluyordu. Gövde eşiğin üstüne çıkarsa eşik
 * yeniden kurulur ve bir dahaki inişte tekrar açılır.
 */
export function checkBreaches(w: World): void {
    const ship = w.ship;
    const oran = ship.hull / ship.maxHull;
    const gecilen = B.YARIK_ESIKLERI.filter(e => oran <= e).length;

    if (gecilen < ship.breachSeq) { ship.breachSeq = gecilen; return; }

    const acilmasiGereken = ship.breaches.length + (gecilen - ship.breachSeq);
    ship.breachSeq = gecilen;
    while (ship.breaches.length < acilmasiGereken) {
        const a = (w.nextId++ * 2.39996) % (Math.PI * 2);
        ship.breaches.push({
            id: `y${w.nextId++}`,
            // Kenarlara yerleşir: post yuvalarının üstüne binmesin.
            off: {
                x: (Math.cos(a) > 0 ? 1 : -1) * B.KOVAN_ENI * 0.48,
                z: Math.sin(a) * B.KOVAN_BOYU * 0.40,
            },
            seal: 0,
        });
        w.log.push({ t: w.t, msg: `Gövdede yarık açıldı — kapatan lazım (${ship.breaches.length}).` });
    }
}

export function breachWorldPos(ship: Mothership, b: Breach): vec.V2 {
    const c = Math.cos(ship.heading), s = Math.sin(ship.heading);
    return {
        x: ship.pos.x + b.off.x * c + b.off.z * s,
        z: ship.pos.z - b.off.x * s + b.off.z * c,
    };
}

/** Yarıklar sızdırır ve gemiyi yavaşlatır. */
export function stepBreaches(w: World, dt: number): void {
    const ship = w.ship;
    if (ship.breaches.length && !w.debug.olumsuz) {
        ship.hull -= ship.maxHull * B.YARIK_SIZINTI * ship.breaches.length * dt;
    }

    for (let i = ship.breaches.length - 1; i >= 0; i--) {
        const y = ship.breaches[i];
        const wp = breachWorldPos(ship, y);
        let onaran = 0;

        for (const f of Object.values(w.fighters)) {
            if (f.repairing !== y.id) continue;
            if (f.dead || f.post || vec.dist(f.pos, wp) > B.YARIK_YARICAP) {
                f.repairing = null;
                continue;
            }
            onaran++;
            // Yarığın yanında duran avcı gemiyle birlikte taşınır.
            f.pos.x = wp.x;
            f.pos.z = wp.z;
        }

        // Onarım Nanitleri yalnız başına da kapatır; yoksa bırakılan yarık geri açılır.
        if (!onaran && !ship.mod.nanit) { y.seal = Math.max(0, y.seal - dt * 0.05); continue; }

        y.seal += (dt / B.YARIK_ONARIM_SURESI) * onaran + dt * ship.mod.nanit;
        if (y.seal < 1) continue;

        ship.breaches.splice(i, 1);
        ship.hull = Math.min(ship.maxHull, ship.hull + ship.maxHull * B.YARIK_ONARIM_KAZANCI);
        for (const f of Object.values(w.fighters)) if (f.repairing === y.id) f.repairing = null;
        w.log.push({ t: w.t, msg: 'Yarık kapatıldı. Gövde biraz toparlandı.' });
    }
}

/**
 * E tek tuş (§6.1): kenetliysen ayrıl, onarıyorsan bırak, değilsen en yakın
 * etkileşimi seç. Post ile yarık gövdede yan yana olabildiği için hangisinin
 * daha yakın olduğuna menzile ORANLA bakılır — yoksa yarığın üstünde dururken
 * yandaki posta kenetleniyordun.
 */
export function interact(w: World, fid: string): boolean {
    const f = w.fighters[fid];
    if (!f || f.dead) return false;

    if (f.post) { toggleDock(w.ship, f); return true; }
    if (f.repairing) { f.repairing = null; return true; }

    let enPost: number = Infinity;
    for (const p of w.ship.posts) {
        if (p.crew) continue;
        const d = vec.dist(f.pos, postWorldPos(w.ship, p));
        if (d <= B.POST_YARICAP) enPost = Math.min(enPost, d / B.POST_YARICAP);
    }

    let enYarik: number = Infinity;
    let yarikId: string | null = null;
    for (const y of w.ship.breaches) {
        const d = vec.dist(f.pos, breachWorldPos(w.ship, y));
        if (d > B.YARIK_YARICAP) continue;
        const oran = d / B.YARIK_YARICAP;
        if (oran < enYarik) { enYarik = oran; yarikId = y.id; }
    }

    if (yarikId && enYarik <= enPost) {
        f.repairing = yarikId;
        f.dest = null;
        f.salvaging = null;
        return true;
    }
    return toggleDock(w.ship, f);
}

// ---- Rafineri ----

export interface RefineTanim {
    kind: RefineKind;
    ad: string;
    kaynak: 'alasim' | 'cekirdek' | 'yakit';
    maliyet: number;
    sure: number;
    aciklama: string;
}

/**
 * Faz 1'de rafineri modül değil, SEFER İÇİ FAYDA üretir — modüller Faz 2'de.
 * §8.2'nin "şimdi mi güçlen, sonra mı zenginleş" gerilimi buradan geliyor:
 * harcadığın ham kargo Kapı'dan çıkmıyor.
 */
export const RAFINERI: RefineTanim[] = [
    { kind: 'onarim', ad: 'Onarım Paketi', kaynak: 'alasim', maliyet: 6, sure: 25, aciklama: 'Gövde +%12' },
    { kind: 'guc', ad: 'Güç Hücresi', kaynak: 'cekirdek', maliyet: 5, sure: 35, aciklama: 'Reaktör +1 pip' },
    { kind: 'yakit', ad: 'Sıçrama Yakıtı', kaynak: 'yakit', maliyet: 5, sure: 30, aciklama: 'Kapı şarjı −12 sn' },
];

export function queueRefine(w: World, kind: RefineKind): boolean {
    if (postVerim(w.ship, 'refinery') <= 0) return false;
    const t = RAFINERI.find(x => x.kind === kind);
    if (!t) return false;
    if (w.ship.queue.length >= B.RAFINERI_KUYRUK) return false;
    if (w.ship.hold[t.kaynak] < t.maliyet) return false;
    if (kind === 'guc' && w.ship.bonusPip >= B.REAKTOR_MAKS_BONUS) return false;

    w.ship.hold[t.kaynak] -= t.maliyet;
    w.ship.queue.push({ id: `r${w.nextId++}`, kind, left: t.sure, total: t.sure });
    w.log.push({ t: w.t, msg: `Rafineri: ${t.ad} kuyruğa girdi (${t.maliyet} ${t.kaynak}).` });
    return true;
}

export function stepRefinery(w: World, dt: number): void {
    const verim = postVerim(w.ship, 'refinery');
    if (verim <= 0 || !w.ship.queue.length) return;

    const job = w.ship.queue[0];
    job.left -= dt * verim * w.ship.mod.rafineri;
    if (job.left > 0) return;

    w.ship.queue.shift();
    const t = RAFINERI.find(x => x.kind === job.kind)!;
    switch (job.kind) {
        case 'onarim':
            w.ship.hull = Math.min(w.ship.maxHull, w.ship.hull + w.ship.maxHull * 0.12);
            break;
        case 'guc':
            w.ship.bonusPip = Math.min(B.REAKTOR_MAKS_BONUS, w.ship.bonusPip + 1);
            break;
        case 'yakit':
            w.ship.gateBonus += 12;
            break;
    }
    w.log.push({ t: w.t, msg: `Rafineri: ${t.ad} hazır — ${t.aciklama}.` });
}
