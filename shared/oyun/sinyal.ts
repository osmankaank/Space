// Yarım saatlik saat: bir yerde biten şey o dilimde geri gelmez. Her sistemin yarım saati başka anda döner, hepsi birden sönmez.

import { karis, type Sistem } from './galaksi';

export const DILIM_SN = 1800;

const faz = (s: Sistem) => karis(s.tohum, 3, 0x51ce) % DILIM_SN;
/** Sistemin kendi yarım saatinin sırası. */
export const sistemDilimi = (s: Sistem, zaman: number) => Math.floor((zaman + faz(s)) / DILIM_SN);
