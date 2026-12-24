// Haritada arama ve süzgeç. Saf: neyin bilindiğini HaritaBilgi'den okur.

import type { PilotSatiri } from '../../../shared/oyun/ag';
import { HANLAR, galaksi, sistemBul, sistemKodu, uzaklik, type Sistem } from '../../../shared/oyun/galaksi';
import { MADENLER, type MadenTur } from '../../../shared/oyun/maden';
import { YILDIZLAR } from '../../../shared/oyun/sistem';
import { KIMLIK, sistemMadeni } from '../../../shared/oyun/yildiz';

export interface HaritaBilgi {
    /** Öbür çevrimiçi pilotlar. */
    pilotlar: readonly PilotSatiri[];
    /** Görevi olan sistemler. */
    gorev: ReadonlySet<string>;
    sinyal: (s: Sistem) => boolean;
    /** Sistemi tarayan pilotların adları; ilki ilk gören. */
    kesif: (kod: string) => readonly string[];
    yerImi: ReadonlySet<string>;
    /** Benim adım. */
    ben: string;
}

export type Suzgec = { tur: 'maden'; maden: MadenTur } | { tur: 'sinyal' | 'gorev' | 'arkadas' | 'yerimi' } | { tur: 'kesif'; kim: 'ben' | 'arkadas' | 'yeni' };

export function suzgecUyar(f: Suzgec, b: HaritaBilgi): (s: Sistem) => boolean {
    switch (f.tur) {
        case 'maden': return s => KIMLIK[s.yildiz].maden === f.maden;
        case 'sinyal': return b.sinyal;
        case 'gorev': return s => b.gorev.has(s.kod);
        case 'arkadas': { const k = new Set(b.pilotlar.map(r => sistemKodu(r[2]))); return s => k.has(s.kod); }
        case 'yerimi': return s => b.yerImi.has(s.kod);
        case 'kesif': return s => { const l = b.kesif(s.kod), ben = l.includes(b.ben); return f.kim === 'ben' ? ben : f.kim === 'arkadas' ? !ben && l.length > 0 : !l.length; };
    }
}

/**
 * Çoklu süzgeç (Shift):
 * - Madenler kendi içinde VEYA (ör. Yakut + Elmas)
 * - İşaretler (sinyal, görev, arkadaş, yer imi) kendi içinde VEYA (ör. Sinyaller + Görev)
 * - Keşif ayrı kategori; aktif gruplar birbirleriyle VE ile birleşir.
 */
export function suzgeclerUyar(l: readonly Suzgec[], b: HaritaBilgi): ((s: Sistem) => boolean) | null {
    if (!l.length) return null;
    if (l.length === 1) return suzgecUyar(l[0], b);
    const madenler = l.filter((f): f is { tur: 'maden'; maden: MadenTur } => f.tur === 'maden').map(f => f.maden);
    const isaretler = l.filter(f => f.tur !== 'maden' && f.tur !== 'kesif').map(f => suzgecUyar(f, b));
    const kesifler = l.filter(f => f.tur === 'kesif').map(f => suzgecUyar(f, b));
    return s => (!madenler.length || madenler.includes(KIMLIK[s.yildiz].maden))
        && (!isaretler.length || isaretler.some(fn => fn(s)))
        && (!kesifler.length || kesifler.every(fn => fn(s)));
}

/** Yakın olan önce; zengin damar, ◆ başına bir buçuk sıçrama daha yakın sayılır. */
export const madenPuani = (s: Sistem, uzak: number) => uzak / 1000 - 1.5 * (sistemMadeni(s).zengin - 1);

const kucuk = (m: string) => m.toLocaleLowerCase('tr').trim();
/** Adın bir sözcüğü böyle başlıyor mu. */
const basliyor = (ad: string, m: string) => ` ${kucuk(ad)}`.includes(` ${m}`);

/** İstasyon, arkadaş, sistem adresi, yıldız sınıfı ya da maden adıyla arar. */
export function ara(metin: string, burada: Sistem, b: HaritaBilgi, enCok = 5): { s: Sistem; uzak: number }[] {
    const m = kucuk(metin);
    if (!m) return [];
    const out = new Map<string, { s: Sistem; uzak: number }>();
    const koy = (l: readonly Sistem[], puan: (s: Sistem, u: number) => number = (_, u) => u) => {
        for (const q of l.map(s => ({ s, uzak: uzaklik(s, burada) })).sort((x, y) => puan(x.s, x.uzak) - puan(y.s, y.uzak)).slice(0, enCok)) {
            if (out.size < enCok && !out.has(q.s.kod)) out.set(q.s.kod, q);
        }
    };
    koy(b.pilotlar.filter(r => basliyor(r[1], m)).map(r => sistemBul(sistemKodu(r[2]))).filter((s): s is Sistem => !!s));
    koy(HANLAR.filter(h => basliyor(h.ad, m)));
    const sinif = new Set(YILDIZLAR.filter(y => basliyor(y.ad, m) || basliyor(MADENLER[KIMLIK[y.kind].maden].ad, m)).map(y => y.kind));
    if (out.size < enCok && sinif.size) koy(galaksi().filter(s => sinif.has(s.yildiz)), madenPuani);
    if (out.size < enCok) koy(galaksi().filter(s => kucuk(s.kod).startsWith(m)));
    return [...out.values()];
}
