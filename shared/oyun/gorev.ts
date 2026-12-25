// Ara görevler ve yıldız atlası. Görev gerçek bir yıldızın bugünkü karşılaşmasını, damarını ya da muhafızını gösterir;
// özel yer kurulmaz. Kabul ekranı yok: hikâye adımına gelince telsizden söylenir, yapılınca biter. Metinler hikaye.ts'te.

import { adimNo } from './hikaye';
import { parcaEkle, type Kayit } from './kayit';
import { MADEN_TURLERI, type MadenKesesi } from './maden';
import type { ObjTur } from './objektif';
import type { Nadirlik, TurId } from './parca';
import type { StarType } from './sistem';
import { KIMLIK } from './yildiz';

export interface Gorev {
    kod: string;
    ad: string;
    sistem: string;
    /** Bu hikâye adımına gelince açılır; perde bitse de kapanmaz. */
    adim: string;
    is: { tur: 'obj'; obj: ObjTur } | { tur: 'damar'; zincir: number } | { tur: 'muhafiz' };
    /** Haritada ve Navigasyon'da tek satır. */
    hedef: string;
    odul: { parca?: [TurId, Nadirlik]; maden?: Partial<MadenKesesi> };
}

export const GOREVLER: readonly Gorev[] = [
    { kod: 'fener', ad: 'Susan Kule', sistem: 'VM-91-4', adim: 'muhur', is: { tur: 'obj', obj: 'kule' }, hedef: 'Sinyal Kulesi\'ni ayakta tut', odul: { parca: ['kalkan', 1], maden: { elmas: 10 } } },
    { kod: 'kor', ad: 'Kayıp Madenci', sistem: 'YL-39-6', adim: 'muhur', is: { tur: 'damar', zincir: 5 }, hedef: 'Maden zincirini 5\'e çıkar', odul: { parca: ['guclu', 1] } },
    { kod: 'golge', ad: 'Yakıt Gemisi', sistem: 'VN-81-5', adim: 'iz', is: { tur: 'obj', obj: 'kruvazor' }, hedef: 'Kruvazör enkazının çekirdeğini patlat', odul: { maden: { yakut: 12, kobalt: 6 } } },
    { kod: 'kanca', ad: 'Erra\'nın Geçidi', sistem: 'VM-78-3', adim: 'iz', is: { tur: 'muhafiz' }, hedef: 'Bölge muhafızını yen', odul: { maden: { yakut: 20 } } },
    { kod: 'kapsul', ad: 'Kaydın İkinci Yarısı', sistem: 'VP-24-5', adim: 'yuk', is: { tur: 'obj', obj: 'iz_surme' }, hedef: 'Kaydı çalan kaptanı bul ve indir', odul: { parca: ['kopru', 1], maden: { elmas: 15 } } },
    // 2. perde
    { kod: 'borc', ad: 'Borç Defteri', sistem: 'UR-52-2', adim: 'emir', is: { tur: 'obj', obj: 'kruvazor' }, hedef: 'Enkazın çekirdeğini patlat, defter yansın', odul: { parca: ['hizli', 1], maden: { bakir: 20 } } },
    { kod: 'elci', ad: 'Kayıp Elçi', sistem: 'RS-99-1', adim: 'rakip', is: { tur: 'obj', obj: 'iz_surme' }, hedef: 'Elçinin gemisini durdur', odul: { parca: ['genis', 2], maden: { kukurt: 20 } } },
    // 3. perde
    { kod: 'gozcu', ad: 'Gözcü Kulesi', sistem: 'NT-97-2', adim: 'noktalar', is: { tur: 'obj', obj: 'kule' }, hedef: 'Sinyal Kulesi\'ni ayakta tut', odul: { parca: ['nisangah', 2], maden: { elmas: 15 } } },
    { kod: 'gecit', ad: 'Kapanan Yol', sistem: 'NT-29-2', adim: 'kurtulan', is: { tur: 'muhafiz' }, hedef: 'Yolu kesen muhafızı yen', odul: { parca: ['kalkan', 2], maden: { yakut: 25 } } },
    // 4. perde
    { kod: 'suzgec', ad: 'Hastanenin Süzgeci', sistem: 'LT-56-1', adim: 'karne', is: { tur: 'damar', zincir: 5 }, hedef: 'Elmas zincirini 5\'e çıkar', odul: { parca: ['canemici', 2], maden: { kobalt: 20 } } },
    { kod: 'karaborsaci', ad: 'Karne Kaçakçısı', sistem: 'KT-32-5', adim: 'kendi', is: { tur: 'obj', obj: 'iz_surme' }, hedef: 'Kaçakçı kaptanı indir', odul: { parca: ['guclu', 3], maden: { oniks: 2 } } },
    { kod: 'son_konvoy', ad: 'Geç Kalan Konvoy', sistem: 'JS-26-8', adim: 'muvatal', is: { tur: 'obj', obj: 'kervan' }, hedef: 'Konvoyu koru', odul: { parca: ['motor', 3], maden: { iridyum: 6 } } },
    // 5. perde
    { kod: 'yirtik', ad: 'Ekbatan Yarığı', sistem: 'FM-28-1', adim: 'hatra', is: { tur: 'obj', obj: 'yarik' }, hedef: 'Yarığın içindekileri kes, kapansın', odul: { parca: ['delici', 3], maden: { iridyum: 8 } } },
    { kod: 'filo', ad: 'Ortak Filo', sistem: 'FK-60-7', adim: 'isiklar', is: { tur: 'obj', obj: 'kruvazor' }, hedef: 'Amiral gemisinin çekirdeğini patlat', odul: { parca: ['yukseltici', 3], maden: { oniks: 4 } } },
    { kod: 'son_yayin', ad: 'Kırk Yıllık Yayın', sistem: 'FJ-89-5', adim: 'isiklar', is: { tur: 'obj', obj: 'kule' }, hedef: 'Sinyal Kulesi\'ni ayakta tut', odul: { parca: ['kalite', 3], maden: { oniks: 4 } } },
];

/** Adımı gelmiş görevleri açar; yeni açılanların telsiz kodları. */
export function gorevAc(k: Kayit): string[] {
    const yeni = GOREVLER.filter(q => !k.gorev[q.kod] && k.hikaye >= adimNo(q.adim));
    for (const q of yeni) k.gorev[q.kod] = 1;
    return yeni.map(q => `g_${q.kod}`);
}

/** Açık görevin işi yapıldıysa bitirir ve ödülünü verir. `ne`: karşılaşmanın türü ya da zincirin boyu. */
export function gorevBitir(k: Kayit, sistem: string, is: Gorev['is']['tur'], ne: string | number): Gorev | null {
    const q = GOREVLER.find(x => x.sistem === sistem && x.is.tur === is && k.gorev[x.kod] === 1);
    if (!q || (q.is.tur === 'obj' && q.is.obj !== ne) || (q.is.tur === 'damar' && !(Number(ne) >= q.is.zincir))) return null;
    k.gorev[q.kod] = 2;
    if (q.odul.parca) parcaEkle(k, ...q.odul.parca);
    for (const m of MADEN_TURLERI) k.maden[m] += q.odul.maden?.[m] ?? 0;
    return q;
}

/** Bir sınıfın yıldızını ilk kez tarayan o sınıfın madeninden bu kadar alır. */
export const ATLAS_MADEN = 10;
export function atlasEkle(k: Kayit, sinif: StarType): boolean {
    if (k.atlas.includes(sinif)) return false;
    k.atlas.push(sinif);
    k.maden[KIMLIK[sinif].maden] += ATLAS_MADEN;
    return true;
}
