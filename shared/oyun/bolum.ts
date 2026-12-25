// Geminin bölümleri: Gövde hanedandan alınır (hanedan.ts), gerisi Tersane'de Kredi ve madenle yaptırılır. Bölüm bir kerede bütün
// kareleriyle gelir ve sırayla takılır: Gövde, sonra Kanatlar, sonra Bıçak ve Top.

import type { Kayit } from './kayit';
import { MADENLER, MADEN_TURLERI, type MadenKesesi } from './maden';
import { adaOf, gemiTanim, kilitliKareler, type Ada } from './parca';

export type Bolum = 'kanat' | 'bicak' | 'top';

export interface BolumTanim {
    ad: string;
    /** Tersanede ve montajda tek cümle. */
    is: string;
    /** Önce takılması gereken. */
    once: 'govde' | Bolum;
    kare: number;
    kredi: number;
    maden: Partial<MadenKesesi>;
    ada: readonly Ada[];
}

export const BOLUMLER: Record<Bolum, BolumTanim> = {
    kanat: {
        ad: 'Kanatlar', is: 'İki kanat, birbirinin aynası. Her birine bir silah ve bir destek sığar.', once: 'govde', kare: 8,
        kredi: 1_200, maden: { kukurt: 15, bakir: 15 }, ada: ['solKanat', 'sagKanat'],
    },
    bicak: {
        ad: 'Bıçak', is: 'Altı Kalkan yuvası. Kalkanlar burada daha güçlü çalışır.', once: 'kanat', kare: 6,
        kredi: 5_000, maden: { elmas: 30, kobalt: 20 }, ada: ['bicak'],
    },
    top: {
        ad: 'Top', is: 'Dev silah yatağı. İçine tek silah takarsan %40 sert vurur.', once: 'kanat', kare: 6,
        kredi: 8_000, maden: { yakut: 40, iridyum: 10 }, ada: ['top'],
    },
};
export const BOLUM_SIRA = Object.keys(BOLUMLER) as Bolum[];
export const bolumVarMi = (b: unknown): b is Bolum => typeof b === 'string' && Object.prototype.hasOwnProperty.call(BOLUMLER, b);

/** Gövdenin ve takılı bölümlerin kareleri (`acilan` biçiminde). Gövde yoksa hiçbiri. */
export function bolumKareleri(gemi: number, bolumler: readonly Bolum[]): string[] {
    if (!gemiTanim(gemi).hanedan) return [];
    const ada = new Set<Ada>(['govde', ...bolumler.flatMap(b => BOLUMLER[b].ada)]);
    return kilitliKareler(gemi).filter(k => ada.has(adaOf(...(k.split(',').map(Number) as [number, number]))));
}

/** Bölümün bugün neden yaptırılamadığı; yaptırılabiliyorsa boş. */
export function bolumEngeli(k: Pick<Kayit, 'gemi' | 'bolumler' | 'kredi' | 'maden'>, b: Bolum): string {
    const t = BOLUMLER[b];
    if (k.bolumler.includes(b)) return 'Takılı';
    if (!gemiTanim(k.gemi).hanedan) return 'Önce Gövde';
    if (t.once !== 'govde' && !k.bolumler.includes(t.once)) return `Önce ${BOLUMLER[t.once].ad}`;
    if (k.kredi < t.kredi) return 'Kredi yetmiyor';
    const eksik = MADEN_TURLERI.find(m => k.maden[m] < (t.maden[m] ?? 0));
    return eksik ? `${MADENLER[eksik].ad} yetmiyor` : '';
}

export function bolumYap(k: Kayit, b: Bolum): { tamam: boolean; neden?: string } {
    const neden = bolumEngeli(k, b), t = BOLUMLER[b];
    if (neden) return { tamam: false, neden };
    k.kredi -= t.kredi;
    for (const m of MADEN_TURLERI) k.maden[m] -= t.maden[m] ?? 0;
    k.bolumler.push(b);
    return { tamam: true };
}

/** Dengenin hesapladığı pilot: bu seviyede gövdesi ve bölümleri bunlar. */
export const beklenenBolumler = (seviye: number): Bolum[] => (seviye >= 17 ? ['kanat', 'bicak', 'top'] : seviye >= 12 ? ['kanat', 'bicak'] : seviye >= 6 ? ['kanat'] : []);
