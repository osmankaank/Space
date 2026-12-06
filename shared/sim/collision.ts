// Çarpışma: kim kimi bloklar.
//
// Kural (oyuncu isteği): yalnızca Kovan'lar katıdır. Küçük avcılar birbirinin
// içinden geçer (hangar ağzında tıkanma olmasın).
//
// Yataklar, yıldız ve gezegenler KATI DEĞİL: oyun düzleminin altında
// duruyorlar, üstlerinden uçulur (oyuncu isteği). Yataklar düzlemin hemen
// altında — yakın olduğun belli olsun diye.
//
// Enkaz Tarlası kayaları (§13.2) yalnızca Kovan'ları durdurur: avcılar
// arasından süzülür — yağmalarken yatakla taşınan avcı kayaya takılmasın.
//
// Şekil: kapsül (doğru parçası + yarıçap); halfLen=0 ile daire olur.
// Tek fonksiyon iki şekli de çözer.

import { B } from './balance';
import * as vec from './vec';
import type { V2 } from './vec';
import type { World } from './types';

export interface Blocker {
    id: string;
    pos: V2;
    heading: number;
    /** 0 → daire. */
    halfLen: number;
    radius: number;
}

export interface Hit {
    /** Engelden dışarı bakan birim vektör. */
    normal: V2;
    /** Yüzeye çıkmak için gereken mesafe. */
    depth: number;
}

const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);

function closestOnSegment(p: V2, a: V2, b: V2): V2 {
    const abx = b.x - a.x, abz = b.z - a.z;
    const l2 = abx * abx + abz * abz;
    if (l2 < 1e-6) return a;
    const t = clamp01(((p.x - a.x) * abx + (p.z - a.z) * abz) / l2);
    return { x: a.x + abx * t, z: a.z + abz * t };
}

/**
 * Dünyadaki katı cisimler. `exclude` kendi gövdesini dışarıda bırakmak için;
 * Kovan'lar kendini dışlayarak sorar, kayaları da yalnız onlar görür.
 */
export function blockers(w: World, exclude?: string): Blocker[] {
    const out: Blocker[] = [];
    if (exclude === 'ship' || exclude === 'rivalship') {
        for (const [i, k] of w.kayalar.entries()) out.push({ id: `kaya${i}`, pos: k.pos, heading: 0, halfLen: 0, radius: k.r });
    }

    if (exclude !== 'ship') {
        out.push({
            id: 'ship',
            pos: w.ship.pos,
            heading: w.ship.heading,
            halfLen: B.KOVAN_BOYU * B.KOVAN_KAPSUL_UZUNLUK,
            radius: B.KOVAN_ENI * B.KOVAN_KAPSUL_YARICAP,
        });
    }
    if (w.rival && exclude !== 'rivalship') {
        out.push({
            id: 'rivalship',
            pos: w.rival.ship.pos,
            heading: w.rival.ship.heading,
            halfLen: B.KOVAN_BOYU * B.KOVAN_KAPSUL_UZUNLUK,
            radius: B.KOVAN_ENI * B.KOVAN_KAPSUL_YARICAP,
        });
    }
    return out;
}

/** Yarıçapı `r` olan bir nokta engelin içindeyse dışarı iten vektör. */
export function overlap(b: Blocker, p: V2, r: number): Hit | null {
    const near = b.halfLen > 0
        ? closestOnSegment(p, {
            x: b.pos.x - Math.sin(b.heading) * b.halfLen,
            z: b.pos.z - Math.cos(b.heading) * b.halfLen,
        }, {
            x: b.pos.x + Math.sin(b.heading) * b.halfLen,
            z: b.pos.z + Math.cos(b.heading) * b.halfLen,
        })
        : b.pos;

    const d = vec.sub(p, near);
    const len = vec.len(d);
    const min = b.radius + r;
    if (len >= min) return null;

    return {
        // Tam eksende kalan cisim için itme yönü kapsüle DİK olmalı; sabit bir
        // dünya yönü, uzun bir kapsülün ucundan çıkaramaz.
        normal: len > 1e-4
            ? vec.scale(d, 1 / len)
            : { x: Math.cos(b.heading), z: -Math.sin(b.heading) },
        depth: min - len,
    };
}

/**
 * `pos`'u tüm engellerin dışına iter. Dönen değer en sert çarpışmadır
 * (Kovan'ın hız cezası için gerekli), yoksa null. İki tur: iki engelin
 * arasına sıkışan cisim tek turda çıkamıyor.
 */
export function pushOut(pos: V2, list: Blocker[], r: number): Hit | null {
    let en: Hit | null = null;
    for (let tur = 0; tur < 2; tur++) {
        let temiz = true;
        for (const b of list) {
            const h = overlap(b, pos, r);
            if (!h) continue;
            temiz = false;
            pos.x += h.normal.x * h.depth;
            pos.z += h.normal.z * h.depth;
            if (!en || h.depth > en.depth) en = h;
        }
        if (temiz) break;
    }
    return en;
}

/**
 * Kapsül şeklindeki bir cismi (Kovan) diğerlerinden dışarı iter.
 *
 * Tek nokta + yarıçap olarak test etmek yetmiyordu: gemi olduğu yerde dönerken
 * merkezi engelden uzakta kalıyor ama pruvası yatağın içinden süpürüp geçiyordu.
 * Gövde boyunca 5 nokta örneklenir, en derin temas kadar itilir.
 */
export function pushOutCapsule(
    pos: V2, heading: number, halfLen: number, radius: number, list: Blocker[],
): Hit | null {
    if (!list.length) return null;
    let en: Hit | null = null;

    for (let tur = 0; tur < 3; tur++) {
        let temiz = true;
        const f = { x: Math.sin(heading), z: Math.cos(heading) };
        for (let i = 0; i < 5; i++) {
            const t = (i / 4 - 0.5) * 2 * halfLen;
            const p = { x: pos.x + f.x * t, z: pos.z + f.z * t };
            for (const b of list) {
                const h = overlap(b, p, radius);
                if (!h) continue;
                temiz = false;
                pos.x += h.normal.x * h.depth;
                pos.z += h.normal.z * h.depth;
                if (!en || h.depth > en.depth) en = h;
            }
        }
        if (temiz) break;
    }
    return en;
}

/**
 * Tıklanan hedefi engelin dışına taşır. Bu olmadan gemi sürekli duvara
 * bastırır ve Kovan'da gaz kesilip durur — asıl sinir bozucu şey bu.
 */
export function clampDest(to: V2, list: Blocker[], r: number): V2 {
    const p = { x: to.x, z: to.z };
    for (const b of list) {
        const h = overlap(b, p, r + 8);
        if (!h) continue;
        p.x += h.normal.x * h.depth;
        p.z += h.normal.z * h.depth;
    }
    return p;
}
