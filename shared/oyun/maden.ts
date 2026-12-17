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
