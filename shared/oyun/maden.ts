// Madenler: yedi yıldız sınıfı, yedi maden, parça kartında yedi satır. Her maden tek satırı değiştirir.

export type MadenTur = 'kukurt' | 'bakir' | 'yakut' | 'elmas' | 'kobalt' | 'iridyum' | 'oniks';

export const MADENLER: Record<MadenTur, { ad: string; renk: string; is: string }> = {
    kukurt: { ad: 'Kükürt', renk: '#ffd94a', is: 'Kalibrasyonu yükseltir' },
    bakir: { ad: 'Bakır', renk: '#ff8a3c', is: 'Parçanın türünü değiştirir' },
    yakut: { ad: 'Yakut', renk: '#ff4058', is: 'Rengi bir üste çıkarır' },
    elmas: { ad: 'Elmas', renk: '#e8f4ff', is: 'Verimi yeniden ayarlar' },
    kobalt: { ad: 'Kobalt', renk: '#3f8cff', is: 'Dahili modülleri yeniler' },
    iridyum: { ad: 'İridyum', renk: '#7cf0e0', is: 'Şeklin bir karesini taşır' },
    oniks: { ad: 'Oniks', renk: '#9a6bff', is: 'Aşırı yükler, dönüşü yok' },
};
export const MADEN_TURLERI = Object.keys(MADENLER) as MadenTur[];
export type MadenKesesi = Record<MadenTur, number>;
export const bosKese = (): MadenKesesi => Object.fromEntries(MADEN_TURLERI.map(t => [t, 0])) as MadenKesesi;
/** Aşırı yüklemenin bedeli; eski kayıttaki her Aşırı Yük Çekirdeği de bu kadar Oniks sayılır. */
export const ASIRI_ONIKS = 10;
/** Laboratuvar bedelleri, parçanın rengine göre (Gri → Turuncu). 0: o renkte yapılamaz. */
export const BEDEL: Record<'donustur' | 'yukselt' | 'verim' | 'dahili' | 'sekil', readonly number[]> = {
    donustur: [3, 6, 12, 24, 48],
    yukselt: [5, 15, 40, 120, 0],
    verim: [2, 4, 8, 16, 32],
    dahili: [0, 5, 10, 20, 40],
    sekil: [4, 6, 10, 16, 24],
};
/** Kalibrasyonun sıradaki +2'si: 1, 2, … 10 Kükürt (sıfırdan tavana 55). */
export const kalibreBedeli = (kalite: number): number => 1 + Math.floor(kalite / 2);
/** Bir Gövde Plakası: Oniks dışındaki altı madenden bu kadar. */
export const PLAKA_MADEN = 15;
