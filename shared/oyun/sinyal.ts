// Sinyaller: sunucu saatinden ve sistemin tohumundan hesaplanan, yarım saatlik fırsatlar. Saklanmaz, ağdan da gitmez:
// istemci aynı saatle aynı listeyi bulur. Her sistemin yarım saati başka anda döner, hepsi birden sönmez.
// Yarım saat aynı zamanda belleğin ölçüsü: bir yerde biten şey o dilimde geri gelmez.

import { karis, type Sistem } from './galaksi';
import { GOREVLER } from './gorev';
import { HIKAYE_YERLERI } from './hikaye';

export type SinyalTur = 'damar' | 'goc' | 'yarik' | 'yardim';
/** `soz`: haritada ve panoda, sistemde ne değiştiği. */
export const SINYALLER: Record<SinyalTur, { ad: string; soz: string }> = {
    damar: { ad: 'Parlak Damar', soz: 'Kristal başına iki kat maden' },
    goc: { ad: 'Göç', soz: 'Yıldızın çevresinde iki kat sürü' },
    yarik: { ad: 'Yarık Kabarması', soz: 'Çöküş Yarığı ×2 ile açılır' },
    yardim: { ad: 'Yardım Çağrısı', soz: 'Kuşatılmış kervan bekliyor' },
};
const TURLER = Object.keys(SINYALLER) as SinyalTur[];
export const DILIM_SN = 1800, SINYAL_PAY = 0.015;

const faz = (s: Sistem) => karis(s.tohum, 3, 0x51ce) % DILIM_SN;
/** Sistemin kendi yarım saatinin sırası. */
export const sistemDilimi = (s: Sistem, zaman: number) => Math.floor((zaman + faz(s)) / DILIM_SN);

let sessiz: Set<string> | null = null;
/** Hikâyenin ve ara görevlerin sistemlerinde sinyal olmaz: orada iş zaten belli. */
const sessizMi = (kod: string) => (sessiz ??= new Set([...Object.values(HIKAYE_YERLERI), ...GOREVLER].map(q => q.sistem))).has(kod);

/** Sistemin şu anki sinyali ve söneceği süre (sn); çoğunda null. */
export function sistemSinyali(s: Sistem, zaman: number): { tur: SinyalTur; kalan: number } | null {
    const d = sistemDilimi(s, zaman);
    if (s.han || karis(s.tohum, d, 0x516e) / 4294967296 >= SINYAL_PAY || sessizMi(s.kod)) return null;
    return { tur: TURLER[karis(s.tohum, d, 0x7a1) % TURLER.length], kalan: DILIM_SN - (zaman + faz(s)) % DILIM_SN };
}
