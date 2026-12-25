// Yıldız kimliği: her sınıfın madeni, düşmanı, ganimet eğilimi ve karşılaşmaları. Tek tablo;
// düşman, ganimet, karşılaşma, damar ve harita hep buradan okur. Saklanmaz, adresten hesaplanır.
import { sistemYapisi } from './yapi';
import type { DusmanTur } from './dunya';
import { karis, zenginlik, type Sistem } from './galaksi';
import type { EkId } from './ekler';
import type { Egilim } from './ganimet';
import type { MadenTur } from './maden';
import type { ObjTur } from './objektif';
import type { StarType } from './sistem';

export interface YildizKimligi {
    maden: MadenTur;
    /** Haritada tek cümle. */
    soz: string;
    /** Uzman düşmanlar: biyomun havuzuna eklenir, iki kat ağırlıkla. */
    dusman: readonly DusmanTur[];
    /** Liderin ve muhafızın ekleri çoğunlukla buradan. */
    ek: readonly EkId[];
    egilim: Egilim;
    karsilasma: readonly ObjTur[];
}

export const KIMLIK: Record<StarType, YildizKimligi> = {
    sari: { maden: 'kukurt', soz: 'Konvoyların durağı', dusman: ['kalkanli', 'avci'], ek: ['onder', 'patlayan'], egilim: {}, karsilasma: ['arena', 'iz_surme', 'kervan', 'kule'] },
    turuncu: { maden: 'bakir', soz: 'Yuvaların yıldızı', dusman: ['yuva', 'tasiyici'], ek: ['bolunen', 'onder'], egilim: { destek: 1.4 }, karsilasma: ['kervan', 'kule', 'yarik', 'kruvazor'] },
    kizil_dev: { maden: 'yakut', soz: 'Yanan yer, yanan mermi', dusman: ['topcu', 'mayinci'], ek: ['korlu', 'patlayan'], egilim: { silah: 2 }, karsilasma: ['kruvazor', 'yarik', 'iz_surme', 'arena'] },
    beyaz: { maden: 'elmas', soz: 'Sert kabuk, soğuk mermi', dusman: ['kalkanli', 'yansitici'], ek: ['kabuklu', 'donduran'], egilim: { kalkan: 2.5, zirh: 2.5 }, karsilasma: ['kule', 'iz_surme', 'kruvazor', 'kervan'] },
    mavi: { maden: 'kobalt', soz: 'Hızlı ve keskin', dusman: ['baglayici', 'avci'], ek: ['atilgan', 'catalli'], egilim: { motor: 2.5, silah: 1.5 }, karsilasma: ['arena', 'iz_surme', 'kruvazor', 'yarik'] },
    notron: { maden: 'iridyum', soz: 'Her şeyi kendine çeker', dusman: ['kapan', 'baglayici'], ek: ['ceken', 'kabuklu'], egilim: { hasarTetik: 4, kritikTetik: 4 }, karsilasma: ['yarik', 'kule', 'kruvazor', 'arena'] },
    karadelik: { maden: 'oniks', soz: 'Dönüşü olmayan yer', dusman: ['kapan', 'elit'], ek: ['onaran', 'ceken', 'catalli'], egilim: { yukseltici: 4, kalite: 4, kopru: 4 }, karsilasma: ['yarik', 'arena', 'iz_surme', 'kruvazor'] },
};

/** Uzman düşman bu seviyeden önce çıkmaz; yazmayan baştan vardır. Her perde iki yeni tür tanıtır. */
const MERDIVEN: Partial<Record<DusmanTur, number>> = { mayinci: 3, yuva: 3, baglayici: 5, yansitici: 5, tasiyici: 8, kapan: 8 };
export const dusmanAcik = (tur: DusmanTur, seviye: number): boolean => seviye >= (MERDIVEN[tur] ?? 1);

const pay = (s: Sistem, a: number, b: number) => karis(s.tohum, a, b) / 4294967296;

/** Sistemin madeni ve damar zenginliği (1-3). Yoldan uzakta zengin damar sıklaşır. */
export function sistemMadeni(s: Sistem): { tur: MadenTur; zengin: 1 | 2 | 3 } {
    const h = pay(s, 0x0da3, 5), z = zenginlik(s);
    return { tur: KIMLIK[s.yildiz].maden, zengin: h < 0.02 + 0.06 * z ? 3 : h < 0.24 + 0.16 * z ? 2 : 1 };
}

/** Ara görevin istediği karşılaşma o yıldızda hep bulunur (gorev.ts). */
export const GOREV_KARSILASMA: Readonly<Record<string, ObjTur>> = { 'VM-91-4': 'kule', 'VN-81-5': 'kruvazor', 'VP-24-5': 'iz_surme' };
/** Üç karşılaşması da belli yıldız: 2. perdenin ilk emri hanedana göre değişir. */
const SABIT_UCLU: Readonly<Record<string, readonly ObjTur[]>> = { 'TS-32-9': ['kervan', 'kule', 'kruvazor'] };

/** Sistemde bulunan karşılaşmalar: sınıfın dördünden üçü, seyrek bir de Kara Borsa, dörtte birinde terk edilmiş bir yapı. */
export function sistemKarsilasmalari(s: Sistem): ObjTur[] {
    const l: ObjTur[] = [...KIMLIK[s.yildiz].karsilasma], out: ObjTur[] = [], sabit = GOREV_KARSILASMA[s.kod];
    if (SABIT_UCLU[s.kod]) return [...SABIT_UCLU[s.kod]];
    if (sabit) { out.push(sabit); if (l.includes(sabit)) l.splice(l.indexOf(sabit), 1); }
    for (let i = out.length; i < 3; i++) out.push(l.splice(karis(s.tohum, i, 0x0b1e) % l.length, 1)[0]);
    if (pay(s, 9, 0x0b1e) < (s.yildiz === 'karadelik' ? 0.4 : 0.08)) out.push('karaborsa');
    if (sistemYapisi(s)) out.push('yapi');
    return out;
}
