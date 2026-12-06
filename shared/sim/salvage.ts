// Yatak yağması: yatak → avcı kargosu (GDD §8.2, ilk halka) + tehlike (§8.1).

import { arketip, type Kaynak } from './archetypes';
import { B } from './balance';
import * as vec from './vec';
import type { Bed, Fighter, World } from './types';

export const bedKaynak = (b: Bed): Kaynak => arketip(b.kind).kaynak;
export const bedYaricap = (b: Bed): number => arketip(b.kind).yaricap;
export const bedGovde = (b: Bed): number => arketip(b.kind).govde;

export const bedInRange = (w: World, f: Fighter): Bed | null =>
    w.beds.find(b => !b.lost && b.remaining > 0 && vec.dist(f.pos, b.pos) <= bedYaricap(b)) ?? null;

/** Yağmayı başlat/durdur. Yağma süre ister — orada durman gerekir (§4). */
export function toggleSalvage(w: World, f: Fighter): boolean {
    if (f.salvaging) { f.salvaging = null; f.salvageT = 0; return true; }
    if (f.dead || f.post || f.cargo >= B.AVCI_KARGO) return false;

    const bed = bedInRange(w, f);
    if (!bed) return false;

    // Bir seferde tek tür taşınır: farklı kaynağa geçmek için önce boşalt.
    const kaynak = bedKaynak(bed);
    if (f.cargo > 0 && f.cargoType && f.cargoType !== kaynak) {
        w.log.push({ t: w.t, msg: `${f.name}: kargoda başka kaynak var, ambara boşalt.` });
        return false;
    }

    f.salvaging = bed.id;
    f.cargoType = kaynak;
    f.salvageT = 0;
    f.dest = null;
    return true;
}

export function stepSalvage(w: World, dt: number): void {
    for (const b of w.beds) b.active = 0;

    for (const f of Object.values(w.fighters)) {
        if (!f.salvaging) continue;

        const bed = w.beds.find(b => b.id === f.salvaging);
        const stop =
            f.dead || !!f.post || !!f.dest ||        // hareket edersen yağma kesilir
            !bed || bed.lost || bed.remaining <= 0 ||
            f.cargo >= B.AVCI_KARGO ||
            vec.dist(f.pos, bed.pos) > bedYaricap(bed);

        if (stop) { f.salvaging = null; f.salvageT = 0; continue; }
        bed!.active++;
    }

    for (const b of w.beds) {
        const a = arketip(b.kind);

        // --- Tehlike (§8.1): yağmaladığın her yatak gürültü yapar ---
        const onceki = b.danger;
        if (b.active > 0) {
            b.danger = Math.min(100, b.danger + (100 / a.tehlikeSuresi) * dt);
        } else {
            b.danger = Math.max(0, b.danger - B.TEHLIKE_SONME * dt);
        }
        if (onceki < B.TEHLIKE_ESIGI && b.danger >= B.TEHLIKE_ESIGI) {
            w.log.push({ t: w.t, msg: `${b.name} gürültü yapıyor — tehlike ${B.TEHLIKE_ESIGI}.` });
        }

        if (!b.active) continue;

        // --- Toplama: ekip gereksinimi tam verimi belirler ---
        // İstasyonda 3 nokta aynı anda aktif; tek kişi yarım hızda toplar (§8).
        const verim = Math.min(1, b.active / a.ekip);
        const kaynak = a.kaynak;

        for (const f of Object.values(w.fighters)) {
            if (f.salvaging !== b.id) continue;
            f.salvageT += dt * verim;
            while (f.salvageT >= a.birimSuresi && f.cargo < B.AVCI_KARGO && b.remaining > 0) {
                f.salvageT -= a.birimSuresi;
                f.cargo++;
                f.cargoType = kaynak;
                b.remaining--;
            }
            if (b.remaining <= 0) {
                w.log.push({ t: w.t, msg: `${b.name} tükendi.` });
                break;
            }
        }
    }
}

/** İstemci ilerleme çubuğu için: 0-1. */
export function salvageProgress(w: World, f: Fighter): number {
    if (!f.salvaging) return 0;
    const bed = w.beds.find(b => b.id === f.salvaging);
    return bed ? f.salvageT / arketip(bed.kind).birimSuresi : 0;
}
