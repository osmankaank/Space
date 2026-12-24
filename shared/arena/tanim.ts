// KOPUŞ parça kataloğu. Gemi hücrelerden oluşur: x yana (0 omurga), z ileri. Silahlar hep ileri bakar.
// Yeni parça eklemek = buraya bir satır; hesap, çizim ve üretici tabloyu okur.

/** Bir hücrenin kenarı (br). */
export const HUCRE = 10;

export type ParcaTur = 'cekirdek' | 'govde' | 'silah' | 'destek' | 'motor' | 'beceri' | 'pasif';

export interface SilahTanim {
    tip: 'mermi' | 'ray' | 'roket' | 'plazma' | 'isin' | 'testere' | 'dron';
    hasar: number;
    /** İki atış arası (sn). Işın ve testerede 0: sürekli, `hasar` saniyelik. */
    ara: number;
    hiz: number;
    menzil: number;
    adet: number;
    /** Toplam saçılma açısı (rad). */
    sacilma: number;
    /** Merminin yarıçapı (br). */
    r: number;
    /** İçinden geçtiği parça sayısı. */
    delme: number;
    /** Patlama yarıçapı (br). */
    alan: number;
    /** Güdüm: saniyede dönüş (rad). */
    gudum: number;
    /** Ateşten önce dolma (sn). */
    dolum: number;
    /** Geri tepme (br/sn). */
    tepme: number;
}

export interface ParcaTanim {
    ad: string;
    tur: ParcaTur;
    /** Kapladığı hücreler, d = 0 duruşunda. */
    sekil: readonly (readonly [number, number])[];
    can: number;
    kutle: number;
    itki?: number;
    silah?: SilahTanim;
    /** Becerinin bekleme süresi (sn). */
    bekleme?: number;
    /** Hangarda tek satır: ne yapar. */
    ne: string;
    /** İlk çıkabileceği dövüş (1..10). */
    ilk: number;
    /** Rakipte görülme ağırlığı. */
    sans: number;
    /** Yalnız dev avlarda bulunur. */
    ozel?: boolean;
}

/** Kaç tur bitirince görülmeye başlar. Yazmayan baştan açıktır. */
export const ACILIS: readonly (readonly string[])[] = [
    [], ['isin', 'atesleyici', 'onarim'], ['testere', 'genisletici', 'sok'], ['ray', 'sektirici', 'karadelik'],
    ['dron', 'gudumleyici', 'dondurucu'], ['ayna', 'iletken', 'ikizleyici'], ['emici', 'tetikleyici', 'agirzirh'],
];

const kare = (en: number, boy: number): [number, number][] => Array.from({ length: en * boy }, (_, i) => [i % en, Math.floor(i / en)]);
const S = (s: Partial<SilahTanim> & Pick<SilahTanim, 'tip' | 'hasar'>): SilahTanim =>
    ({ ara: 0, hiz: 0, menzil: 0, adet: 1, sacilma: 0, r: 2, delme: 0, alan: 0, gudum: 0, dolum: 0, tepme: 0, ...s });

export const PARCA = {
    kokpit: { ad: 'Kokpit', tur: 'cekirdek', sekil: kare(1, 2), can: 170, kutle: 3, itki: 5, ne: 'Vurulursa gemi biter', ilk: 99, sans: 0,
        silah: S({ tip: 'mermi', hasar: 4, ara: 0.32, hiz: 640, menzil: 330, r: 3 }) },

    // gövde
    kiris: { ad: 'Kiriş', tur: 'govde', sekil: kare(1, 2), can: 34, kutle: 1, ne: 'Parçaları birbirine bağlar. İnce ve kırılgan', ilk: 1, sans: 8 },
    uzunkiris: { ad: 'Uzun Kiriş', tur: 'govde', sekil: kare(1, 3), can: 44, kutle: 1.4, ne: 'Uzağa bağlar. İnce ve kırılgan', ilk: 1, sans: 5 },
    zirh: { ad: 'Zırh', tur: 'govde', sekil: kare(2, 1), can: 150, kutle: 3.6, ne: 'Mermiyi önce o yer', ilk: 1, sans: 8 },
    agirzirh: { ad: 'Ağır Zırh', tur: 'govde', sekil: kare(2, 2), can: 380, kutle: 9, ne: 'Çok dayanır, çok ağırdır', ilk: 4, sans: 4 },
    ayna: { ad: 'Ayna', tur: 'govde', sekil: kare(2, 1), can: 95, kutle: 2.4, ne: 'Çarpan mermiyi geri yollar', ilk: 5, sans: 3 },

    // silahlar
    lazer: { ad: 'Lazer', tur: 'silah', sekil: kare(1, 2), can: 60, kutle: 2, ne: 'Hızlı ve isabetli', ilk: 1, sans: 10,
        silah: S({ tip: 'mermi', hasar: 7.5, ara: 0.25, hiz: 700, menzil: 370, r: 3.2 }) },
    sacma: { ad: 'Saçma Topu', tur: 'silah', sekil: kare(2, 1), can: 75, kutle: 2.8, ne: 'Yakında ezer, uzakta dağılır', ilk: 1, sans: 7,
        silah: S({ tip: 'mermi', hasar: 6.4, ara: 0.95, hiz: 600, menzil: 215, adet: 8, sacilma: 0.46, r: 2.6, tepme: 26 }) },
    plazma: { ad: 'Plazma Topu', tur: 'silah', sekil: kare(2, 2), can: 95, kutle: 4.4, ne: 'Yavaş ve iri. Yanındakileri de yakar', ilk: 3, sans: 5,
        silah: S({ tip: 'plazma', hasar: 30, ara: 1.25, hiz: 310, menzil: 350, r: 7.5, alan: 24, tepme: 18 }) },
    roket: { ad: 'Roketatar', tur: 'silah', sekil: kare(2, 1), can: 70, kutle: 3, ne: 'Kendi izler, yandan vurur', ilk: 2, sans: 6,
        silah: S({ tip: 'roket', hasar: 17, ara: 1.9, hiz: 250, menzil: 560, adet: 2, sacilma: 1.5, r: 3, alan: 15, gudum: 2.5, tepme: 8 }) },
    ray: { ad: 'Ray Topu', tur: 'silah', sekil: kare(1, 4), can: 85, kutle: 5, ne: 'Dolar, sonra gemiyi baştan sona deler', ilk: 4, sans: 4,
        silah: S({ tip: 'ray', hasar: 50, ara: 2.2, hiz: 1500, menzil: 560, r: 2.4, delme: 4, dolum: 0.55, tepme: 70 }) },
    isin: { ad: 'Işın', tur: 'silah', sekil: kare(1, 3), can: 75, kutle: 3.4, ne: 'Kesintisiz yakar. Kısa menzilli', ilk: 3, sans: 5,
        silah: S({ tip: 'isin', hasar: 34, menzil: 215, r: 1.5 }) },
    testere: { ad: 'Testere', tur: 'silah', sekil: kare(2, 2), can: 270, kutle: 4.4, ne: 'Değdiğini biçer', ilk: 3, sans: 4,
        silah: S({ tip: 'testere', hasar: 175, menzil: 19 }) },
    dron: { ad: 'Dron Yuvası', tur: 'silah', sekil: kare(2, 1), can: 70, kutle: 2.6, ne: 'Kendi uçan iki dron. Vurulunca yenisi çıkar', ilk: 5, sans: 4,
        silah: S({ tip: 'dron', hasar: 5.4, ara: 0.46, hiz: 560, menzil: 220, adet: 2, r: 1.5 }) },

    // motorlar
    motor: { ad: 'Motor', tur: 'motor', sekil: kare(1, 2), can: 55, kutle: 2, itki: 6.5, ne: 'Hızlandırır', ilk: 1, sans: 8 },
    yanitici: { ad: 'Yan İtici', tur: 'motor', sekil: kare(1, 1), can: 40, kutle: 1, itki: 2.6, ne: 'Daha çabuk döndürür', ilk: 2, sans: 0 },

    // beceriler (tuşla)
    atilma: { ad: 'Atılma', tur: 'beceri', sekil: kare(1, 2), can: 55, kutle: 2, itki: 1, bekleme: 3.2, ne: 'Bir anda o yöne fırlarsın', ilk: 2, sans: 5 },
    kanca: { ad: 'Kanca', tur: 'beceri', sekil: kare(1, 2), can: 65, kutle: 2.4, bekleme: 6.5, ne: 'Tuttuğu parça yaralıysa koparıp getirir, sağlamsa rakibi çeker', ilk: 3, sans: 4 },
    sok: { ad: 'Şok', tur: 'beceri', sekil: kare(2, 1), can: 65, kutle: 2.6, bekleme: 9, ne: 'Yakındaki mermileri siler, rakibi iki saniye susturur', ilk: 4, sans: 4 },
    mayin: { ad: 'Mayın', tur: 'beceri', sekil: kare(1, 1), can: 45, kutle: 1.6, bekleme: 5, ne: 'Ardına üç mayın bırakır', ilk: 2, sans: 4 },

    // pasifler
    kalkan: { ad: 'Kalkan', tur: 'pasif', sekil: kare(2, 2), can: 80, kutle: 4, ne: 'Gemiyi saran kabuk. Vurulmazsan dolar', ilk: 3, sans: 5 },
    onarim: { ad: 'Onarım', tur: 'pasif', sekil: kare(1, 1), can: 45, kutle: 1.6, ne: 'Yaralı parçaları yavaşça onarır', ilk: 3, sans: 4 },
    miknatis: { ad: 'Mıknatıs', tur: 'pasif', sekil: kare(1, 1), can: 45, kutle: 1.6, ne: 'Kopan parçaları sana çeker', ilk: 2, sans: 3 },

    // destekler: yalnız değdiği silahı değiştirir
    cogaltici: { ad: 'Çoğaltıcı', tur: 'destek', sekil: kare(1, 1), can: 40, kutle: 1, ne: 'Değdiği silah iki mermi fazla atar, her biri biraz zayıf', ilk: 2, sans: 5 },
    hizlandirici: { ad: 'Hızlandırıcı', tur: 'destek', sekil: kare(1, 1), can: 40, kutle: 1, ne: 'Değdiği silah daha sık ateş eder', ilk: 1, sans: 6 },
    agirlastirici: { ad: 'Ağırlaştırıcı', tur: 'destek', sekil: kare(1, 1), can: 45, kutle: 1.4, ne: 'Değdiği silah daha sert ama daha seyrek vurur', ilk: 2, sans: 5 },
    delici: { ad: 'Delici', tur: 'destek', sekil: kare(1, 1), can: 40, kutle: 1, ne: 'Mermi ilk parçayı delip arkasındakini de vurur', ilk: 2, sans: 5 },
    genisletici: { ad: 'Genişletici', tur: 'destek', sekil: kare(1, 1), can: 40, kutle: 1, ne: 'Mermi büyür, patlama alanı açılır', ilk: 3, sans: 5 },
    sektirici: { ad: 'Sektirici', tur: 'destek', sekil: kare(1, 1), can: 40, kutle: 1, ne: 'Mermi vurduktan sonra başka parçaya seker', ilk: 4, sans: 4 },
    gudumleyici: { ad: 'Güdümleyici', tur: 'destek', sekil: kare(1, 1), can: 40, kutle: 1, ne: 'Mermi rakibe doğru kıvrılır', ilk: 4, sans: 4 },
    atesleyici: { ad: 'Ateşleyici', tur: 'destek', sekil: kare(1, 1), can: 40, kutle: 1, ne: 'Vurduğu parça yanar, yangın komşuya sıçrar', ilk: 3, sans: 5 },
    dondurucu: { ad: 'Dondurucu', tur: 'destek', sekil: kare(1, 1), can: 40, kutle: 1, ne: 'Vurulan gemi yavaşlar', ilk: 3, sans: 4 },
    iletken: { ad: 'İletken', tur: 'destek', sekil: kare(1, 1), can: 40, kutle: 1, ne: 'Vuruş iki komşu parçaya elektrik atlatır', ilk: 5, sans: 4 },
    emici: { ad: 'Emici', tur: 'destek', sekil: kare(1, 1), can: 40, kutle: 1, ne: 'Verdiğin hasarın bir kısmı gemini onarır', ilk: 5, sans: 3 },
    tetikleyici: { ad: 'Tetikleyici', tur: 'destek', sekil: kare(1, 1), can: 40, kutle: 1, ne: 'Değdiği silah on kez vurunca, değdiği beceri bedava çalışır', ilk: 6, sans: 3 },

    // özel parçalar: yalnız dev avların üstünde
    kasirga: { ad: 'Kasırga', tur: 'silah', sekil: kare(2, 3), can: 190, kutle: 7, ne: 'Basılı tuttukça hızlanır, sonunda mermi yağdırır', ilk: 99, sans: 0, ozel: true,
        silah: S({ tip: 'mermi', hasar: 5.4, ara: 0.062, hiz: 720, menzil: 360, r: 3, sacilma: 0 }) },
    karadelik: { ad: 'Kara Delik', tur: 'beceri', sekil: kare(2, 2), can: 150, kutle: 5, bekleme: 13, ne: 'Fırlattığın delik çevresindeki her şeyi içine çeker ve ezer', ilk: 99, sans: 0, ozel: true },
    kiskac: { ad: 'Kıskaç', tur: 'pasif', sekil: kare(2, 2), can: 210, kutle: 5, ne: 'Yakındaki yaralı parçaları kendiliğinden koparır', ilk: 99, sans: 0, ozel: true },
    yutankalkan: { ad: 'Yutan Kalkan', tur: 'beceri', sekil: kare(2, 2), can: 140, kutle: 5, bekleme: 8, ne: 'Kalkan yuttuğu hasarı biriktirir, bastığında hepsini geri püskürtür', ilk: 99, sans: 0, ozel: true },
    ikizleyici: { ad: 'İkizleyici', tur: 'destek', sekil: kare(1, 1), can: 70, kutle: 1.5, ne: 'Değdiği silah her atışını iki kez yapar', ilk: 99, sans: 0, ozel: true },
} as const satisfies Record<string, ParcaTanim>;

export type ParcaKod = keyof typeof PARCA;
export const KODLAR = Object.keys(PARCA) as ParcaKod[];
/** `tur` tur bitirmiş birinin karşısına çıkabilir mi. */
export const acikMi = (k: ParcaKod, tur: number): boolean => { const i = ACILIS.findIndex(l => l.includes(k)); return i <= 0 || tur >= i; };
export const OZEL = KODLAR.filter(k => (PARCA[k] as ParcaTanim).ozel);
export const tanim = (k: ParcaKod): ParcaTanim => PARCA[k];

/** Renk kademesi: gri, yeşil, mavi, mor, turuncu. İki aynı parça üst üste konunca bir kademe atlar. */
export const RENK = [0xc4ccd8, 0x5fd068, 0x4aa8ff, 0xb86bff, 0xff9a2e] as const;
export const GUC = [1, 1.35, 1.8, 2.4, 3.2] as const;
export const DAYANIM = [1, 1.25, 1.55, 1.95, 2.45] as const;

export interface Esya { id: number; kod: ParcaKod; renk: number; /** Kimden koparıldı (gerçek oyuncu gemisi). */ sahip?: string }
/** Izgaradaki yeri: x = 0 omurga (tek ve tam güç), x > 0 sağ yan; sol yanı kendiliğinden aynalanır. d: çeyrek dönüş. */
export interface Yer { esya: Esya; x: number; z: number; d: 0 | 1 }
export interface GemiPlani { ad: string; yerler: Yer[] }

/** Izgara sınırı: x −6..6, z −7..7. */
export const EN = 6, BOY = 7;
/** Dövüşte takılanlarla birlikte en geniş hâl. */
export const DIS = 12;
