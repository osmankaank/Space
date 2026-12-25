// Üç hanedan. Geminin 2 numaralı parçası (Gövde) birinden alınır: ızgara kuralı, V yeteneği ve rengi ondan gelir.
// Kod kimlikleri eski kayıtlarla aynı kalır; ekranda yalnız `ad` görünür.

import { HANLAR, sistemKodu } from './galaksi';

export type HanedanId = 'demirkor' | 'ayaz' | 'surgun';

export interface Hanedan {
    ad: string;
    /** Tersanede tek cümle: kim oldukları. */
    soz: string;
    /** Izgara kuralı, ekrandaki tek cümle. */
    kural: string;
    /** GEMILER'deki gövde. */
    gemi: 2 | 4 | 5;
    /** Yuvanın her karesinde kazanç, yanlış yuvanın her karesinde kayıp. */
    yuvaAdim: number;
    renk: number;
}

export const HANEDANLAR: Record<HanedanId, Hanedan> = {
    demirkor: {
        ad: 'Karkas', soz: 'Madenciler. Dış kolu borçla yönetirler.', gemi: 4, yuvaAdim: 0.2, renk: 0xff8a3a,
        kural: 'Birbirine değen Zırh ve Kalkan tek blok olur, blok büyüdükçe her parçası güçlenir. Yaratıkların vuruşu %25 az işler.',
    },
    ayaz: {
        ad: 'Zemheri', soz: 'Mühendisler. Kapıları bilir, bildiklerini satmazlar.', gemi: 2, yuvaAdim: 0.3, renk: 0x8fd6ff,
        kural: 'İki kanadın aynı karesinde aynı destek varsa ikisi de yarı kat güçlenir.',
    },
    surgun: {
        ad: 'Sürgün', soz: 'Hanedanı olmayanlar. Enkazdan gemi yaparlar.', gemi: 5, yuvaAdim: 0.2, renk: 0x7fd08a,
        kural: 'Kararsız Güç, Aşırı İvme ve Çöküş Kırığı yarı bedelle çalışır. İki dronu hep yanındadır.',
    },
};
export const HANEDAN_SIRA: readonly HanedanId[] = ['demirkor', 'ayaz', 'surgun'];
export const hanedanVarMi = (h: unknown): h is HanedanId => typeof h === 'string' && Object.prototype.hasOwnProperty.call(HANEDANLAR, h);

/** Yol boyunca istasyonun sırasına göre sahibi. */
export const hanHanedani = (sira: number): HanedanId => (sira < 2 || (sira >= 8 && sira < 14) ? 'demirkor' : 'ayaz');

/** İstasyonun sahibi (yer kodu); istasyon değilse null. */
export function tersane(kod: string): HanedanId | null {
    const i = HANLAR.findIndex(h => h.kod === sistemKodu(kod));
    return i < 0 ? null : hanHanedani(i);
}
