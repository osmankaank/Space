// Düşman adları: etiketler, hedef kartı ve harita aynı tablodan okur.

import { BUYUK_TUR_KOD } from '../../shared/oyun/ag';
import type { DusmanTur, YaraNeden } from '../../shared/oyun/dunya';
import { EKLER, type EkId } from '../../shared/oyun/ekler';
import { sistemBul, yerCoz } from '../../shared/oyun/galaksi';
import { MADENLER, type MadenTur } from '../../shared/oyun/maden';
import { OBJ_ADI, olayTuru } from '../../shared/oyun/objektif';

export const DUSMAN_ADI: Record<DusmanTur, string> = {
    suru: 'Leşçi', avci: 'Avcı', elit: 'Elit', boss: 'Bölge Muhafızı', kalkanli: 'Kalkanlı', topcu: 'Topçu', yuva: 'Yuva', mayinci: 'Mayıncı',
    baglayici: 'Bağlayıcı', bekci: 'Bekçi', kapan: 'Kapan', tasiyici: 'Taşıyıcı', yansitici: 'Yansıtıcı', kristal: 'Maden kayası', pilot: 'Pilot',
};

/** Kuşağın haritadaki ve uzaydaki adı. */
export const damarAdi = (tur: MadenTur, zengin: number): string => `${MADENLER[tur].ad} damarı ${'◆'.repeat(zengin)}`;

/** Ağdaki büyük düşman kodundan ad; 13 ve 14 ekli Gezgin ve Avcı. */
const BUYUK_ADI: Record<number, string> = {
    ...Object.fromEntries((Object.entries(BUYUK_TUR_KOD) as [DusmanTur, number][]).map(([tur, kod]) => [kod, DUSMAN_ADI[tur]])),
    13: DUSMAN_ADI.suru, 14: DUSMAN_ADI.avci,
};

/** Etiketteki ve hedef kartındaki ad. `renk`: nadirlik rengi (mavi 2, mor 3, muhafız 4); eksizde -1. */
export function dusmanBasligi(kod: number, n: number, ekler: readonly EkId[], bossAd: string | null): { ad: string; renk: number; etiketler: { ad: string; soz: string }[] } {
    const etiketler = ekler.map(e => EKLER[e]);
    if (kod === 2) return { ad: bossAd ?? BUYUK_ADI[2], renk: 4, etiketler };
    return { ad: [...(n ? etiketler.map(e => e.ad) : []), BUYUK_ADI[kod]].join(' '), renk: n ? n + 1 : -1, etiketler };
}

/** Yerin okunur adı: istasyon, `KOD · Kızıl Dev yakını`, `KOD · Alfa — Kayalık`, hikâye yeri ya da karşılaşma. */
export function yerAdi(kod: string): string {
    const olay = olayTuru(kod), s = sistemBul(kod);
    if (olay) return `${s?.ad ?? kod} · ${OBJ_ADI[olay]}`;
    const c = yerCoz(kod);
    if (!c) return s?.ad ?? kod;
    return c.yer.tur === 'han' ? c.sistem.ad : `${c.sistem.ad} · ${c.yer.ad}`;
}

const YARA: Record<YaraNeden, string> = {
    ates: 'mermilerinden kaçmadın', alan: 'kırmızı alandan çıkmadın', ayna: 'kendi atışın geri döndü', isi: 'gölgeye girmedin',
    jet: 'jetin içinde kaldın', taret: 'taretin menzilinde kaldın', patlama: 'patlamadan uzaklaşmadın',
};
/** Ölünce tek satır: en çok kimden yedin ve neden. */
export function olumSatiri([tur, hasar, neden]: readonly [DusmanTur | '', number, YaraNeden]): string {
    const kim = neden === 'isi' ? 'Yıldızın ısısı' : neden === 'jet' ? 'Karadelik jeti' : neden === 'taret' ? 'Taret' : neden === 'patlama' ? 'Dev Kruvazör'
        : tur === 'pilot' ? 'Başka bir pilot' : tur ? DUSMAN_ADI[tur] : 'Kırmızı alan';
    return `${kim}, ${hasar.toLocaleString('tr-TR')} hasar${tur === 'pilot' ? '' : `, ${YARA[neden]}`}`;
}
