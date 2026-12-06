// Rakip mürettebat: KANCALAR (GDD §10).
//
// Üç katmanlı (§10.3) — tek bir "boss AI" değil, oyuncu mürettebatını taklit
// eder. Bu yüzden Faz 4'te bu yuvaya gerçek bir oyuncu mürettebatı oturabilir:
//
//   1) FİLO   — Kovan nereye gidiyor, hangi yatağı hedefliyor, ne zaman Kapı'ya
//   2) POST   — sanal mürettebat postlar arasında geçer (dümen/taret/tamir)
//   3) AVCI   — mevcut avcı kodu: uç, yağmala, avlan, kargo taşı
//
// Kancalar doktrini (§10.1): "Yağma yapmaz, sizi soyar. Kargo taşıyan avcıları
// avlar." Yani ekonomileri düşen konteynerlerden beslenir.

import { emptyHold } from './archetypes';
import { ETKISIZ } from './meta';
import { B } from './balance';
import { cemberNoktasi, nearestHostile, turretFire } from './combat';
import { makeFighter } from './fighter';
import { makePosts } from './mothership';
import * as vec from './vec';
import type { RivalCrew, World } from './types';
import type { V2 } from './vec';

export function makeRival(w: World): RivalCrew {
    // Oyuncunun karşı tarafından, sistemin kenarından girer.
    const aci = Math.atan2(w.ship.pos.x, w.ship.pos.z) + Math.PI;
    const r = B.SISTEM_YARICAPI * 0.84;

    const crew: RivalCrew = {
        id: 'kancalar',
        ad: 'Kancalar',
        doktrin: 'saldirgan',
        hedefBed: null,
        karar: 0,
        fighters: [],
        sarj: 0,
        ship: {
            pos: { x: Math.sin(aci) * r, z: Math.cos(aci) * r },
            heading: aci + Math.PI,
            hull: B.KOVAN_GOVDE,
            maxHull: B.KOVAN_GOVDE,
            dest: null,
            posts: makePosts(),
            hold: emptyHold(),
            thrust: 1,
            turnDir: 0,
            power: { motor: 4, kalkan: 3, silah: 3, kapi: 0 },
            bonusPip: 0,
            breaches: [],
            breachSeq: 0,
            queue: [],
            gateBonus: 0,
            mod: { ...ETKISIZ },
            enkaz: -1,
        },
    };

    // Post katmanı: sanal mürettebat postlarda oturuyor.
    for (const p of crew.ship.posts) {
        if (p.kind === 'helm' || p.kind === 'turret' || p.kind === 'scanner') p.bot = true;
    }

    for (let i = 0; i < B.RAKIP_AVCI; i++) {
        const id = `k${i + 1}`;
        const f = makeFighter(id, `Kanca-${i + 1}`, crew.ship.pos, 'rival');
        f.ai = { mod: 'bekle', hedef: null };
        w.fighters[id] = f;
        crew.fighters.push(id);
    }
    return crew;
}

// ---------------------------------------------------------------- filo katmanı

/**
 * Kovan nereye gidiyor. Kancalar yağmalamaz: oyuncunun çalıştığı yatağa yanaşır
 * ki avcıları kargo taşıyanları yakalayabilsin. Kapı açılınca merkeze döner.
 */
function stepFleet(w: World, c: RivalCrew, dt: number): void {
    // Kapı zamanı: her şeyi bırak, merkeze. Her karede — Kapı yörüngede
    // kayıyor, şarjda dışarı düşen Kovan hemen geri girsin.
    if (w.gate.open) {
        c.hedefBed = null;
        c.ship.dest = kayaDolan(w, c.ship.pos, w.gate.pos);
        // İçerideyken motor pip'leri sürücüye: oyuncunun reaktörden yapacağı hamle.
        c.ship.power = vec.dist(c.ship.pos, w.gate.pos) <= w.gate.radius
            ? { motor: 0, kalkan: 3, silah: 3, kapi: 4 }
            : { motor: 4, kalkan: 3, silah: 3, kapi: 0 };
        return;
    }

    c.karar -= dt;
    if (c.karar > 0) return;
    c.karar = B.RAKIP_KARAR;

    // Gürültü yapan yatak = orada birileri çalışıyor = av var.
    let en: string | null = null;
    let enSkor = -Infinity;
    for (const b of w.beds) {
        if (b.lost || b.remaining <= 0) continue;
        const uzak = vec.dist(b.pos, c.ship.pos);
        // Tehlike (gürültü) çekici, mesafe itici.
        const skor = b.danger * 12 - uzak * 0.05;
        if (skor > enSkor) { enSkor = skor; en = b.id; }
    }

    c.hedefBed = en;
    const bed = en ? w.beds.find(b => b.id === en) : null;
    if (bed) {
        // Yatağın üstüne değil, yanına: gövde çarpışması gaz kesmesin.
        const dir = vec.norm(vec.sub(c.ship.pos, bed.pos));
        c.ship.dest = kayaDolan(w, c.ship.pos, vec.add(bed.pos, vec.scale(dir, 900)));
    }
}

/**
 * Enkaz Tarlası (§13.2): yolu kesen ilk kayanın yanından geçen ara nokta.
 * Kafa kafaya kayaya dayanan Kovan'ı itme tam karşıdan geldiği için hiç
 * kaydırmıyor, sonsuza dek takılıyordu.
 * shortcut: tek kaya, tek ara nokta — sık kümede Kovan kayaya sürtünerek
 * geçer; rakip Kovan sayısı artınca (Faz 3 beş mürettebat) gerçek yol bulma.
 */
function kayaDolan(w: World, from: V2, to: V2): V2 {
    const yol = vec.sub(to, from);
    const L = vec.len(yol);
    if (!w.kayalar.length || L < 1) return { ...to };
    const d = vec.scale(yol, 1 / L);
    const n = { x: d.z, z: -d.x };
    const pay = B.KOVAN_BOYU * 0.5 + 150;
    let en: (typeof w.kayalar)[number] | null = null;
    let enT = Infinity, enS = 0;
    for (const k of w.kayalar) {
        const rel = vec.sub(k.pos, from);
        const t = rel.x * d.x + rel.z * d.z;
        const s = rel.x * n.x + rel.z * n.z;
        if (t > 0 && t < L && Math.abs(s) < k.r + pay * 0.6 && t < enT) { en = k; enT = t; enS = s; }
    }
    if (!en) return { ...to };
    // Yolun zaten durduğu taraftan geç (kısa sapma); o taraf kayalıysa öbüründen.
    const yan = enS > 0 ? -1 : 1;
    for (const y of [yan, -yan]) {
        const ara = vec.add(en.pos, vec.scale(n, y * (en.r + pay)));
        if (!w.kayalar.some(k => k !== en && vec.dist(k.pos, ara) < k.r + pay * 0.6)) return ara;
    }
    return { ...to };
}

// ---------------------------------------------------------------- post katmanı

/**
 * Sanal mürettebat postlar arasında geçer. Gövdede yarık varsa bir taret
 * boşaltılıp tamire gönderilir — oyuncu mürettebatının yaptığı tercih.
 */
function stepPosts(w: World, c: RivalCrew): void {
    const yarik = c.ship.breaches.length > 0;
    for (const p of c.ship.posts) {
        if (p.kind === 'refinery' || p.kind === 'reactor') continue;
        if (p.kind === 'turret') p.bot = !yarik || c.ship.breaches.length < 2;
        else p.bot = true;
    }

    // Taretler: menzildeki en yakın düşmana ateş (mermi yolculuk süreli).
    for (const p of c.ship.posts) {
        if (p.kind !== 'turret' || !p.bot || p.cd > 0) continue;
        const hedefId = nearestHostile(w, c.ship.pos, 'rival', B.TARET_MENZIL);
        if (!hedefId) continue;
        const h = w.fighters[hedefId];
        if (!h || h.dead) continue;
        // Hedefin önüne nişan al: mermi yol alırken hedef kaçar.
        const mesafe = vec.dist(c.ship.pos, h.pos);
        const ucus = mesafe / B.TARET_MERMI_HIZI;
        const onde = h.dest
            ? vec.add(h.pos, vec.scale(vec.norm(vec.sub(h.dest, h.pos)), B.AVCI_HIZI * ucus))
            : h.pos;
        turretFire(w, c.ship, p.id, onde, 'rival');
    }
}

// ---------------------------------------------------------------- avcı katmanı

function stepRivalFighters(w: World, c: RivalCrew): void {
    const bay = {
        x: c.ship.pos.x - Math.sin(c.ship.heading) * 295,
        z: c.ship.pos.z - Math.cos(c.ship.heading) * 295,
    };

    for (const id of c.fighters) {
        const f = w.fighters[id];
        if (!f || f.dead || !f.ai) continue;

        // Kargo doluysa gemiye dön — ambar ağzı kargoyu alır.
        if (f.cargo >= B.AVCI_KARGO) {
            f.ai.mod = 'donus';
            f.dest = bay;
            f.target = null;
            f.firing = false;
            continue;
        }

        // Yerde konteyner varsa topla: Kancalar'ın ekonomisi bu (§10.1).
        let enKonteyner: { id: string; d: number } | null = null;
        for (const k of w.containers) {
            const d = vec.dist(f.pos, k.pos);
            if (d < B.RAKIP_AV_MENZILI && (!enKonteyner || d < enKonteyner.d)) {
                enKonteyner = { id: k.id, d };
            }
        }
        if (enKonteyner) {
            const k = w.containers.find(x => x.id === enKonteyner!.id)!;
            f.ai.mod = 'yagma';
            f.dest = { ...k.pos };
            f.target = nearestHostile(w, f.pos, 'rival', B.AVCI_MENZIL, true);
            f.firing = !!f.target;
            continue;
        }

        // Av: kargo taşıyan avcıyı önceler.
        // Hayalet Kaplama (§6.3): Kancalar avcılarımızı ancak daha yakından fark eder.
        const av = nearestHostile(w, f.pos, 'rival', B.RAKIP_AV_MENZILI * (w.ship.mod.hayalet ? 0.6 : 1), true);
        if (av) {
            const h = w.fighters[av];
            f.ai.mod = 'av';
            f.target = av;
            f.firing = true;
            if (h && !h.dead) {
                // DarkOrbit gibi hedefin çevresinde döner (menzilin %75'i = 300 br,
                // emülatördeki mesafe). Kalkanı bitince menzil dışına çekilir —
                // oyuncu da aynı hamleyi yapmak zorunda kalsın.
                const r = f.shield <= 0 ? B.AVCI_MENZIL * 1.35 : B.AVCI_MENZIL * 0.75;
                f.dest = cemberNoktasi(w, f.id, h.pos, r);
            }
            continue;
        }

        // Av yoksa Kovan'ın hedefine doğru toparlan.
        f.ai.mod = 'bekle';
        f.target = null;
        f.firing = false;
        const bed = c.hedefBed ? w.beds.find(b => b.id === c.hedefBed) : null;
        if (bed && vec.dist(f.pos, bed.pos) > 1400) f.dest = { ...bed.pos };
        else if (vec.dist(f.pos, c.ship.pos) > 1200) f.dest = bay;
    }
}

// ---------------------------------------------------------------- üst döngü

export function stepRival(w: World, dt: number): void {
    const c = w.rival;
    if (!c) return;

    stepFleet(w, c, dt);
    stepPosts(w, c);
    stepRivalFighters(w, c);

    // Kovan enkaz moduna girdiyse (Faz 1: gövde 0) mürettebat sistemi terk eder.
    if (c.ship.hull <= 0) {
        w.log.push({ t: w.t, msg: `${c.ad} Kovan'ı enkaza döndü — sistemi terk ediyorlar.` });
        for (const id of c.fighters) delete w.fighters[id];
        w.rival = null;
        w.rakipSonu = 'enkaz';
    }
}

