// Yer imleri: pilot başına, bu tarayıcıda.

type Depo = Pick<Storage, 'getItem' | 'setItem'>;
const EN_COK = 60;
const anahtar = (ad: string) => `oyun.yerimi.${ad.toLocaleLowerCase('tr')}`;

export function yerImiOku(depo: Depo, ad: string): string[] {
    try {
        const l: unknown = JSON.parse(depo.getItem(anahtar(ad)) ?? '[]');
        return Array.isArray(l) ? l.filter((k): k is string => typeof k === 'string') : [];
    } catch { return []; }
}

/** Varsa kaldırır, yoksa başa ekler; yeni listeyi döner. */
export function yerImiDegistir(depo: Depo, ad: string, kod: string): string[] {
    const l = yerImiOku(depo, ad), yeni = l.includes(kod) ? l.filter(k => k !== kod) : [kod, ...l].slice(0, EN_COK);
    depo.setItem(anahtar(ad), JSON.stringify(yeni));
    return yeni;
}
