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
    odul: { parca?: [TurId, Nadirlik]; plaka?: 1; maden?: Partial<MadenKesesi> };
}

export const GOREVLER: readonly Gorev[] = [
    { kod: 'fener', ad: 'Susan Kule', sistem: 'VM-91-4', adim: 'muhur', is: { tur: 'obj', obj: 'kule' }, hedef: 'Sinyal Kulesi\'ni ayakta tut', odul: { parca: ['kalkan', 1], maden: { elmas: 10 } } },
    { kod: 'kor', ad: 'Kayıp Madenci', sistem: 'YL-39-6', adim: 'muhur', is: { tur: 'damar', zincir: 5 }, hedef: 'Kristal zincirini 5\'e çıkar', odul: { parca: ['guclu', 1] } },
    { kod: 'golge', ad: 'Yakıt Gemisi', sistem: 'VN-81-5', adim: 'iz', is: { tur: 'obj', obj: 'kruvazor' }, hedef: 'Kruvazör enkazının çekirdeğini patlat', odul: { plaka: 1 } },
    { kod: 'kanca', ad: 'Erra\'nın Geçidi', sistem: 'VM-78-3', adim: 'iz', is: { tur: 'muhafiz' }, hedef: 'Bölge muhafızını yen', odul: { maden: { yakut: 20 } } },
    { kod: 'kapsul', ad: 'Kaydın İkinci Yarısı', sistem: 'VP-24-5', adim: 'yuk', is: { tur: 'obj', obj: 'iz_surme' }, hedef: 'Kaydı çalan kaptanı bul ve indir', odul: { parca: ['kopru', 1], maden: { elmas: 15 } } },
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
    if (q.odul.plaka) parcaEkle(k, 'plaka', 0);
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
