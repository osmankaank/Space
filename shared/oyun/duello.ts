// Pilotlar arası vuruş. Her vurulabilen geminin düşman listesinde bir gölgesi olur: silahların hepsi ona düşmana vurur gibi
// vurur, hasar geminin kendisine işler. Düello karşılıklı istekle, kayıpsız; açık bölge yalnız kara delikte, seçenler arasında.

import { D } from './denge';
import { objDusmanDogur, vazgec, type Dunya, type Dusman, type Gemi } from './dunya';
import type { Sistem } from './galaksi';

/** Seçen pilotların birbirini vurabildiği sistemler. */
export const acikBolge = (s: Sistem): boolean => s.yildiz === 'karadelik';

/** `ofke`: gölgenin kızgın göründüğü pilot; o pilotun dronları ve tetikleri onu kendiliğinden hedefler. */
export function golgeKur(w: Dunya, g: Gemi, ofke: string | null = null): Dusman {
    const d = objDusmanDogur(w, 'pilot', g.x, g.z, ofke);
    Object.assign(d, { gemi: g.id, saldirgan: false, yaricap: D.GEMI_YARICAP, x: g.x, z: g.z, can: g.can, maxCan: g.yapi.maxCan });
    return d;
}
export function golgeSil(w: Dunya, id: string): void {
    for (const d of w.dusmanlar) if (d.gemi === id) d.olu = true;
}

export function vurabilir(_w: Dunya, vuran: Gemi, hedef: Gemi): boolean {
    if (vuran === hedef || hedef.olu) return false;
    if (vuran.rakip || hedef.rakip) return vuran.rakip === hedef.id && hedef.rakip === vuran.id;
    if (vuran.taraf === 'korsan' || hedef.taraf === 'korsan') return vuran.taraf !== hedef.taraf;
    if ((vuran.taraf === 'devriye' && hedef.suclu) || (hedef.taraf === 'devriye' && vuran.suclu)) return true;
    return !!vuran.acik && !!hedef.acik && vuran.tayfa !== hedef.tayfa;
}

/** Bu geminin vuramayacağı hedef: sekme, çoğaltma ve alan hasarı ona harcanmaz. */
export const bosa = (w: Dunya, g: Gemi | null, d: Dusman): boolean =>
    g?.rakip ? d.gemi !== g.rakip : !!d.gemi && !(g && w.gemiler[d.gemi] && vurabilir(w, g, w.gemiler[d.gemi]));

/** Pilota işleyecek hasar: ×0,4 ve saniyede can + kalkanın %8'i dolan (en çok %12 biriken) paydan. */
export function pvpHasari(hedef: Gemi, miktar: number): number {
    const pay = hedef.pvpPay ?? pvpTavan(hedef), n = Math.min(miktar * D.PVP_HASAR, pay);
    hedef.pvpPay = pay - n;
    return n;
}
export const pvpTavan = (g: Gemi): number => (g.yapi.maxCan + g.yapi.maxKalkan) * D.PVP_TAVAN * 1.5 * (g.pvpKat ?? 1);

type Once = Pick<Gemi, 'can' | 'kalkan' | 'cd'>;
export interface Duello { a: Gemi; b: Gemi; x: number; z: number; kalan: number; uzak: [number, number]; once: [Once, Once] }

export function duelloKur(w: Dunya, a: Gemi, b: Gemi): Duello {
    const al = (g: Gemi): Once => ({ can: g.can, kalkan: g.kalkan, cd: { ...g.cd } }), d: Duello = { a, b, x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, kalan: D.DUELLO_SURE, uzak: [0, 0], once: [al(a), al(b)] };
    for (const [g, r] of [[a, b], [b, a]] as const) {
        golgeSil(w, g.id);
        Object.assign(g, { rakip: r.id, yenildi: false, pvpPay: undefined, kilit: null, saldiri: false });
        golgeKur(w, g, r.id);
    }
    for (const q of w.dusmanlar) if (!q.gemi && (q.ofke === a.id || q.ofke === b.id)) vazgec(q);
    return d;
}

/** İkisini de düellodan önceki hâline döndürür. `w`: balon kapanmış olabilir. */
export function duelloBitir(w: Dunya | null, d: Duello): void {
    for (const [i, g] of [d.a, d.b].entries()) {
        const o = d.once[i];
        Object.assign(g, { can: Math.min(o.can, g.yapi.maxCan), kalkan: Math.min(o.kalkan, g.yapi.maxKalkan), cd: o.cd, dron: {}, rakip: undefined, yenildi: undefined, pvpPay: undefined, kilit: null, saldiri: false });
        if (!w) continue;
        golgeSil(w, g.id);
        w.mayinlar = w.mayinlar.filter(m => { if (m.sahip === g.id) w.olaylar.push(['M', m.id]); return m.sahip !== g.id; });
    }
}

/** Bir adım; bitince kazananın id'si ya da 'berabere'. */
export function duelloAdim(w: Dunya, d: Duello, dt: number): string | null {
    d.kalan -= dt;
    const dustu = [d.a, d.b].map((g, i) => {
        d.uzak[i] = Math.hypot(g.x - d.x, g.z - d.z) > D.DUELLO_R ? d.uzak[i] + dt : 0;
        return w.gemiler[g.id] !== g || g.olu || !!g.yenildi || g.hiz > D.FTL_ESIK || d.uzak[i] >= 3;
    });
    if (!dustu[0] && !dustu[1] && d.kalan > 0) return null;
    duelloBitir(w, d);
    return dustu[0] === dustu[1] ? 'berabere' : dustu[0] ? d.b.id : d.a.id;
}

/** Vurulabilenin gölgesi gemisiyle birlikte var olur: açık uçanlar, korsan ve sataştıkları, devriye ve aranan. */
export function golgeEsitle(w: Dunya): void {
    for (const g of Object.values(w.gemiler)) {
        if (g.rakip) continue;
        const var_ = w.dusmanlar.some(d => d.gemi === g.id && !d.olu), gerek = !g.olu && Object.values(w.gemiler).some(h => vurabilir(w, h, g));
        if (gerek && !var_) golgeKur(w, g);
        else if (!gerek && !g.olu && var_) golgeSil(w, g.id);
    }
}
