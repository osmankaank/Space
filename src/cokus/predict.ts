// Kendi avcının istemci tarafı tahmini (GDD §16.5).
//
// Sunucu 20 Hz. Tahmin olmadan tıkladıktan sonra geminin kımıldaması için
// bir tick (50 ms) + ağ gecikmesi bekliyorsun; hareket "kabız" hissettiriyor.
//
// Uzlaştırma kuralı: sim deterministik ve tek girdi "hedef nokta". İstemci ile
// sunucu aynı hedefe aynı hızla gittiği için sunucu yalnızca YOLUN GERİSİNDE
// kalır — sapma bir hata değil, gecikmedir. Bu yüzden konumu sunucuya doğru
// çekmiyoruz; çekmek gemiyi geriye kaydırır (ilk sürümdeki hata buydu).
// Sunucu konumu yalnızca ışınlanma sayılacak kadar büyük fark olduğunda
// (yeniden doğuş, posta kenetlenme) devreye girer.

import { moveFighter } from '../../shared/sim/fighter';
import { hedefeDon } from '../../shared/sim/combat';
import { blockers } from '../../shared/sim/collision';
import { keepOut } from '../../shared/sim/world';
import * as vec from '../../shared/sim/vec';
import type { Fighter, World } from '../../shared/sim/types';

/** Bu mesafeden büyük fark gecikmeyle açıklanamaz — ışınlanmadır, tahmini at. */
const SICRAMA = 1200;
/**
 * İkisi de dururken kalan farkı kapatma oranı. Niyetler artık kısıtlamasız
 * gönderildiği için sunucu ve istemci aynı hedefte durur, yani bu neredeyse
 * hiç tetiklenmez — yalnızca paket kaybına karşı sigorta. Ölü bölge, küçük
 * kayan nokta farklarının sürekli bir sürüklenmeye dönüşmesini engeller.
 */
const BOSTA_DUZELTME = 0.1;
const BOSTA_OLU_BOLGE = 25;

export class Predictor {
    me: Fighter | null = null;

    /** Sunucu anlık görüntüsü geldiğinde çağrılır. */
    reconcile(w: World, myId: string): void {
        const sunucu = w.fighters[myId];
        if (!sunucu) { this.me = null; return; }

        if (!this.me || this.me.id !== sunucu.id) {
            this.me = { ...sunucu, pos: { ...sunucu.pos } };
            return;
        }

        const t = this.me;
        const pos = t.pos;
        const dest = t.dest;
        const heading = t.heading;

        // Kargo, gövde, yağma, post — hepsinde sunucu haklı.
        Object.assign(t, sunucu);

        // Kenetliyken ve ölüyken konumu Kovan/sunucu belirler.
        if (sunucu.post || sunucu.dead) {
            t.pos = { ...sunucu.pos };
            t.dest = null;
            return;
        }

        t.pos = pos;
        t.heading = heading;
        // Hedef yereldir: sunucununki her zaman bir tur geride.
        t.dest = dest;

        if (vec.dist(t.pos, sunucu.pos) > SICRAMA) {
            t.pos = { ...sunucu.pos };
            t.dest = sunucu.dest ? { ...sunucu.dest } : null;
            return;
        }

        // Hareket ederken düzeltmiyoruz (geriye çeker). Ama ikisi de durduğunda
        // aradaki fark kalıcı olur; boştayken sessizce kapatılır — oyuncu bir
        // şey yapmadığı için sürüklenme hissedilmez.
        if (!t.dest && !sunucu.dest && vec.dist(t.pos, sunucu.pos) > BOSTA_OLU_BOLGE) {
            t.pos.x += (sunucu.pos.x - t.pos.x) * BOSTA_DUZELTME;
            t.pos.z += (sunucu.pos.z - t.pos.z) * BOSTA_DUZELTME;
        }
    }

    /** Tıklama anında yerel hedefi kur — gemi beklemeden dönmeye başlasın. */
    intendMove(w: World, x: number, z: number): void {
        if (!this.me || this.me.dead || this.me.post) return;
        this.me.dest = keepOut(w, { x, z });
        this.me.salvaging = null;
    }

    /** Her render karesinde, gerçek dt ile. */
    step(w: World | null, dt: number): void {
        if (!this.me) return;
        moveFighter(this.me, dt, w ? blockers(w) : [], this.me.debug.hiz);
        // Ateş ederken burun hedefe kilitli — sunucuyla aynı kural (DarkOrbit).
        if (w) hedefeDon(w, this.me, dt);
    }

    /**
     * Tahmini anlık görüntünün üstüne yazar; renderer, HUD ve kamera hiçbir şey
     * bilmeden tahmin edilmiş konumu kullanır.
     */
    apply(w: World, myId: string): void {
        const f = w.fighters[myId];
        if (!f || !this.me) return;
        f.pos = this.me.pos;
        f.heading = this.me.heading;
        f.dest = this.me.dest;
    }
}
