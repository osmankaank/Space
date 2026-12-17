// Düşman adları: etiketler, hedef kartı ve harita aynı tablodan okur.

import { BUYUK_TUR_KOD } from '../../shared/oyun/ag';
import type { DusmanTur } from '../../shared/oyun/dunya';
import { MADENLER, type MadenTur } from '../../shared/oyun/maden';

export const DUSMAN_ADI: Record<DusmanTur, string> = {
    suru: 'Gezgin', avci: 'Avcı', elit: 'Elit', boss: 'Bölge Muhafızı', kalkanli: 'Kalkanlı', topcu: 'Topçu', yuva: 'Yuva', mayinci: 'Mayıncı',
    baglayici: 'Bağlayıcı', bekci: 'Kadim Bekçi', kapan: 'Kapan', tasiyici: 'Taşıyıcı', yansitici: 'Yansıtıcı', kristal: 'Kristal',
};

/** Kuşağın haritadaki ve uzaydaki adı. */
export const damarAdi = (tur: MadenTur, zengin: number): string => `${MADENLER[tur].ad} damarı ${'◆'.repeat(zengin)}`;

/** Ağdaki büyük düşman kodundan ad. */
export const BUYUK_ADI: Record<number, string> = Object.fromEntries(
    (Object.entries(BUYUK_TUR_KOD) as [DusmanTur, number][]).map(([tur, kod]) => [kod, DUSMAN_ADI[tur]]),
);
