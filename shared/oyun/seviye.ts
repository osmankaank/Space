// Pilot seviyesi: her seviye bir ikmal kapsülü getirir, içindeki üç parçadan biri seçilir. Kapı ve gizli güç yoktur, tavan yoktur.
// Kaynak: av, karşılaşma, hikâye adımı. Pilotun seviyesine göre zayıf düşman az verir.

import { renkZarla, turZarla, type ParcaZari } from './ganimet';
import type { Kayit } from './kayit';
import type { Nadirlik } from './parca';
import { zarci } from './sistem';

/** Bedeller bu seviyeden sonra artmaz; oyunun içi bu seviyeye göre dengeli. */
export const SEVIYE_DOYUM = 30;
/** s. seviyeden bir sonrakine gereken. Saf avla 2. seviye ~4 dk, 30. seviye 10-14 saat (ölçüldü: bot dakikada 18-37 puan). */
export const ihtiyac = (s: number): number => Math.round(70 * 1.14 ** (Math.min(s, SEVIYE_DOYUM) - 1));
/** Bu seviyedeki pilotun dengi olan yerin seviyesi: Otrar 1, Eridu 14. */
export const denkYer = (s: number): number => 1 + (Math.min(s, SEVIYE_DOYUM) - 1) * 13 / (SEVIYE_DOYUM - 1);

/** Kesimin tecrübesi: denginden bir seviyeden fazla zayıf olan, her seviye için %30 az verir. */
export const avPuani = (puan: number, dusmanSv: number, pilotSv: number): number =>
    puan * Math.max(0, Math.min(1, 1 - 0.3 * Math.max(0, denkYer(pilotSv) - dusmanSv - 1)));
/** Karşılaşmayı bitirmek. */
export const karsilasmaPuani = (yerSv: number): number => 25 + 5 * yerSv;
/** Hikâye adımı: açılışta sabit, sonra o anki ihtiyacın %34'ü. */
export const hikayePuani = (acilista: boolean, s: number): number => (acilista ? 12 : ihtiyac(s) * 0.34);

/** Bekleyen kapsül en çok bu kadar; fazlası en eskisini düşürür. */
export const KAPSUL_TAVAN = 12;

/** Tecrübe ekler; atlanan her seviye bir kapsül bırakır. Atlanan seviye sayısı. */
export function tecrubeEkle(k: Kayit, n: number): number {
    const once = k.seviye;
    if (!(n > 0)) return 0;
    k.tecrube += n;
    while (k.tecrube >= ihtiyac(k.seviye)) { k.tecrube -= ihtiyac(k.seviye++); k.kapsul.push(k.seviye); }
    k.kapsul = k.kapsul.slice(-KAPSUL_TAVAN);
    return k.seviye - once;
}

const karma = (s: string): number => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return h >>> 0; };
/** Kapsülün üç parçası: bir silah ya da gövde parçası, bir destek, bir de herhangi biri. Pilot ve seviyeden çıkar: yeniden girmek değiştirmez. */
export function kapsulIcerigi(ad: string, sv: number): (ParcaZari & { tohum: number })[] {
    const tohum = karma(`${ad}|${sv}`), zar = zarci(tohum), yer = Math.max(1, Math.round(denkYer(sv))), l: (ParcaZari & { tohum: number })[] = [];
    // Beşin katı seviyelerde en az bir renk yukarıdan
    const enAz = sv % 5 ? 0 : sv >= 25 ? 3 : sv >= 15 ? 2 : 1;
    for (const egilim of [{ destek: 0 }, { silah: 0, govde: 0 }, {}]) {
        for (let i = 0; i < 12; i++) {
            const n = Math.max(enAz, renkZarla(zar, yer + 1)) as Nadirlik, tur = turZarla(zar, Math.max(2, yer), n, egilim);
            if (l.some(q => q.tur === tur)) continue;
            l.push({ tur, n, tohum: (tohum + l.length * 7919) >>> 0 });
            break;
        }
    }
    return l;
}

/** Kesim serisi: bu kadar sn içinde yeni kesim gelmezse biter; eşikler tecrübeyi çarpar (ganimeti değiştirmez). */
export const SERI_SN = 5;
export const SERI_KADEME: readonly (readonly [kesim: number, kat: number])[] = [[10, 1.1], [25, 1.2], [50, 1.3], [100, 1.5]];
export const seriKati = (n: number): number => SERI_KADEME.reduce((k, [esik, kat]) => (n >= esik ? kat : k), 1);
