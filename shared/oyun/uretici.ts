// İki rakip gemi üreticisi: ayrı görünüş, ayrı ızgara felsefesi. Gemi yalnız üreticisinin hanında inşa edilir.

import { HANLAR, sistemKodu } from './galaksi';

export type UreticiId = 'demirkor' | 'ayaz';

export const URETICILER: Record<UreticiId, {
    ad: string;
    /** Tersanede tek cümle. */
    soz: string;
    /** Yuvanın her karesinde kazanç, yanlış yuvanın her karesinde kayıp. */
    yuvaAdim: number;
}> = {
    demirkor: { ad: 'Karkas', soz: 'Affeden gövde: her parça her yuvada iş görür.', yuvaAdim: 0.2 },
    ayaz: { ad: 'Zemheri', soz: 'Kusursuz dizilim ister: doğru yuva çok kazandırır, yanlışı çok kaybettirir.', yuvaAdim: 0.3 },
};

/** Yol boyunca hanın sırasına göre tersanenin sahibi. */
export const hanUreticisi = (sira: number): UreticiId => (sira < 2 || (sira >= 8 && sira < 14) ? 'demirkor' : 'ayaz');

/** Handaki tersanenin sahibi (yer kodu); han değilse null. */
export function tersane(kod: string): UreticiId | null {
    const i = HANLAR.findIndex(h => h.kod === sistemKodu(kod));
    return i < 0 ? null : hanUreticisi(i);
}
