// Pilot seviyesi: her seviye yalnız bir ızgara karesi açtırır. Kapı ve gizli güç yoktur.
// Kaynak: av, karşılaşma, hikâye adımı. Pilotun seviyesine göre zayıf düşman az verir.

import type { Kayit } from './kayit';
import { acilabilirKareler } from './parca';

export const SEVIYE_TAVAN = 30;
/** s. seviyeden bir sonrakine gereken. Saf avla 2. seviye ~4 dk, 30. seviye 10-14 saat (ölçüldü: bot dakikada 18-37 puan). */
export const ihtiyac = (s: number): number => Math.round(70 * 1.14 ** (s - 1));
/** Bu seviyedeki pilotun dengi olan yerin seviyesi: Otrar 1, Eridu 14. */
const denkYer = (s: number): number => 1 + (s - 1) * 13 / (SEVIYE_TAVAN - 1);

/** Kesimin tecrübesi: denginden bir seviyeden fazla zayıf olan, her seviye için %30 az verir. */
export const avPuani = (puan: number, dusmanSv: number, pilotSv: number): number =>
    puan * Math.max(0, Math.min(1, 1 - 0.3 * Math.max(0, denkYer(pilotSv) - dusmanSv - 1)));
/** Karşılaşmayı bitirmek. */
export const karsilasmaPuani = (yerSv: number): number => 25 + 5 * yerSv;
/** Hikâye adımı: açılışta sabit, sonra o anki ihtiyacın %40'ı. */
export const hikayePuani = (acilista: boolean, s: number): number => (acilista ? 12 : ihtiyac(s) * 0.4);

/** Tecrübe ekler; atlanan seviye sayısı. */
export function tecrubeEkle(k: Kayit, n: number): number {
    const once = k.seviye;
    if (once >= SEVIYE_TAVAN || !(n > 0)) return 0;
    k.tecrube += n;
    while (k.seviye < SEVIYE_TAVAN && k.tecrube >= ihtiyac(k.seviye)) k.tecrube -= ihtiyac(k.seviye++);
    if (k.seviye >= SEVIYE_TAVAN) k.tecrube = 0;
    return k.seviye - once;
}

/** Açılmayı bekleyen kare sayısı. */
export const bosKare = (k: Pick<Kayit, 'seviye' | 'acilan'>): number => k.seviye - 1 - k.acilan.length;

export function kareAc(k: Kayit, x: number, y: number): boolean {
    const kare = `${x},${y}`;
    if (bosKare(k) < 1 || !acilabilirKareler(k.gemi, k.acilan).includes(kare)) return false;
    k.acilan.push(kare);
    delete k.tasindi;
    return true;
}
