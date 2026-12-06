// Yatak savunma dronları (GDD §8.1).
//
// Tehlike göstergesinin dişleri: bir yatağı yağmaladıkça tehlike dolar, 60'ı
// geçince yatak kendi dronlarını uyandırır. "Ne kadar kalacağız?" sorusunu
// masaya koyan mekanizma bu — Faz 0'da gösterge vardı ama sonucu yoktu.

import { B } from './balance';
import { cemberNoktasi, nearestHostile, spawnShot } from './combat';
import * as vec from './vec';
import type { World } from './types';

export function stepDrones(w: World, dt: number): void {
    // --- Uyanma / uyuma ---
    for (const b of w.beds) {
        const mevcut = w.drones.filter(d => d.bedId === b.id);

        if (b.lost || b.danger < B.TEHLIKE_ESIGI) {
            // Tehlike sönünce dronlar geri çekilir (tek tek, anında değil).
            if (mevcut.length && b.danger < B.TEHLIKE_ESIGI * 0.6) {
                const d = mevcut[mevcut.length - 1];
                w.drones.splice(w.drones.indexOf(d), 1);
            }
            continue;
        }

        // Tehlike arttıkça daha çok dron: 60'ta 1, 100'de DRON_ADET.
        const oran = (b.danger - B.TEHLIKE_ESIGI) / (100 - B.TEHLIKE_ESIGI);
        const hedefAdet = Math.min(B.DRON_ADET, 1 + Math.floor(oran * B.DRON_ADET));
        if (mevcut.length >= hedefAdet) continue;

        // Çıkış aralığı: hepsi aynı anda dökülmesin.
        if ((w.t % B.DRON_ARALIK) > dt) continue;

        const a = (w.nextId * 2.39996) % (Math.PI * 2);
        w.drones.push({
            id: `d${w.nextId++}`,
            bedId: b.id,
            pos: {
                x: b.pos.x + Math.sin(a) * B.KONTEYNER_TOPLAMA_YARICAP,
                z: b.pos.z + Math.cos(a) * B.KONTEYNER_TOPLAMA_YARICAP,
            },
            heading: a,
            // Derinlik ve kalabalık dronları sertleştirir (§12.2).
            hull: B.DRON_GOVDE * w.zorluk,
            maxHull: B.DRON_GOVDE * w.zorluk,
            target: null,
            fireCd: 0,
        });
        w.log.push({ t: w.t, msg: `${b.name} savunma dronu uyandı.` });
    }

    // --- Davranış ---
    for (const d of w.drones) {
        if (d.fireCd > 0) d.fireCd = Math.max(0, d.fireCd - dt);

        const bed = w.beds.find(b => b.id === d.bedId);
        const yuva = bed ? bed.pos : d.pos;

        // Hedef seç: menzilde düşman yoksa yuvaya dön.
        const hedef = d.target ? w.fighters[d.target] : null;
        if (!hedef || hedef.dead || vec.dist(d.pos, hedef.pos) > B.DRON_TASMA) {
            d.target = nearestHostile(w, yuva, 'defense', B.DRON_TASMA);
        }

        const av = d.target && !w.fighters[d.target]?.dead ? w.fighters[d.target] : null;
        // DarkOrbit NPC'si gibi hedefin çevresinde döner; hedef yoksa yuvasında.
        const git = av
            ? cemberNoktasi(w, d.id, av.pos, B.DRON_MENZIL * 0.65)
            : cemberNoktasi(w, d.id, yuva, B.KONTEYNER_TOPLAMA_YARICAP);
        const kalan = vec.dist(d.pos, git);
        if (kalan > 4) {
            const dir = vec.norm(vec.sub(git, d.pos));
            const adim = Math.min(kalan, B.DRON_HIZ * dt);
            d.pos.x += dir.x * adim;
            d.pos.z += dir.z * adim;
        }
        d.heading = vec.bearing(d.pos, av ? av.pos : git);

        const d2 = av ? vec.dist(d.pos, av.pos) : Infinity;
        if (av && d.fireCd <= 0 && d2 <= B.DRON_MENZIL) {
            d.fireCd = B.DRON_ATIS_SARJ;
            spawnShot(w, 'defense', d.id, d.pos, av.pos, B.DRON_HASAR * w.zorluk, 'lazer', 1, av.id);
        }
    }
}
