// Seslerin verisi: hangi dosyalar, hangi hat, ne sıklıkta. Dosyalar public/assets/ses/<ad>_<n>.ogg
// (tools/ses_hazirla.py). Her vuruşun tokluğu ses motorunun ürettiği 45–90 Hz `alt` katmanından gelir.

export type Hat = 'savas' | 'arayuz' | 'ortam' | 'telsiz';

export interface Katman {
    dosya?: string;
    /** Dosyanın çeşit sayısı: her çalışta başka biri. */
    cesit?: number;
    /** Motorun ürettiği katman: `alt` derin vuruş, `hava` süpürülen hışırtı. */
    sentez?: 'alt' | 'hava';
    kazanc: number;
    /** Saniye. */
    gecikme?: number;
    /** Hız çarpanı. */
    perde?: number;
}

export interface SesTanim {
    hat: Hat;
    katman: Katman[];
    /** Aynı sesin iki çalışı arası en az süre (ms) ve aynı anda en çok kaç tane. */
    enAzAra: number;
    enCok: number;
    /** Rastgele perde oynaması (±oran). */
    perdeOyna: number;
}

const ses = (hat: Hat, enAzAra: number, enCok: number, perdeOyna: number, ...katman: Katman[]): SesTanim =>
    ({ hat, enAzAra, enCok, perdeOyna, katman });
const d = (dosya: string, cesit: number, kazanc: number, ek: Partial<Katman> = {}): Katman => ({ dosya, cesit, kazanc, ...ek });
const alt = (kazanc: number, gecikme = 0, perde = 1): Katman => ({ sentez: 'alt', kazanc, gecikme, perde });

/**
 * Kokpit: savaş ve uzay sesleri geminin gövdesinden geçip gelir. Yankı yok. Alttan dolgun, kutu gibi öten orta kısım
 * geri çekik, tizler gövdede boğulur. Arayüz ve telsiz kabinin içindedir, süzülmez.
 */
export const KOKPIT: { suzgec: BiquadFilterOptions[]; kazanc: number } = {
    suzgec: [
        { type: 'highpass', frequency: 32, Q: 0.7 },
        { type: 'lowshelf', frequency: 130, gain: 4 },
        { type: 'peaking', frequency: 380, Q: 0.9, gain: -3 },
        { type: 'highshelf', frequency: 3800, gain: -10 },
    ],
    kazanc: 0.8,   // alttaki dolgunluk sınırlayıcıyı zorlamasın
};

export const SESLER = {
    // silahlar
    lazer: ses('savas', 65, 4, 0.05, d('lazer', 4, 0.50), alt(0.26, 0, 1.3)),
    roket: ses('savas', 120, 3, 0.04, d('roket', 2, 0.46), alt(0.34, 0, 1.15)),
    yildirim: ses('savas', 110, 3, 0.06, d('yildirim', 4, 0.55), alt(0.18, 0, 1.4)),
    sok: ses('savas', 180, 2, 0.04, d('sok', 3, 0.75), alt(0.60, 0, 0.8)),
    dusman_ates: ses('savas', 90, 4, 0.08, d('dusman_ates', 4, 0.34)),
    // isabet
    isabet_govde: ses('savas', 50, 6, 0.08, d('isabet_govde', 4, 0.46), alt(0.20, 0, 1.2)),
    isabet_kalkan: ses('savas', 60, 5, 0.06, d('isabet_kalkan', 4, 0.36)),
    kalkan_kir: ses('savas', 500, 1, 0.03, d('kalkan_kir', 2, 0.85), alt(0.45)),
    kritik: ses('savas', 95, 2, 0.05, d('kritik', 3, 0.50), alt(0.24, 0, 1.2)),
    siyirma: ses('savas', 90, 2, 0.08, d('siyirma', 3, 0.42)),
    kristal_kir: ses('savas', 60, 3, 0.04, d('kritik', 3, 0.42), alt(0.28)),
    can_kritik: ses('savas', 4000, 1, 0.02, d('can_kritik', 1, 0.85), alt(0.30)),
    // patlama
    patlama_kucuk: ses('savas', 60, 5, 0.08, d('patlama_kucuk', 4, 0.52), alt(0.34)),
    patlama_elit: ses('savas', 120, 2, 0.05, d('patlama_elit', 3, 0.85), alt(0.60, 0.06, 0.85)),
    patlama_boss: ses('savas', 500, 1, 0.02, d('patlama_boss', 2, 1.0), alt(0.85, 0.35, 0.7)),
    alan_uyari: ses('savas', 150, 3, 0.05, d('alan_uyari', 2, 0.36)),
    alan_patla: ses('savas', 150, 3, 0.05, d('alan_patla', 3, 0.65), alt(0.45)),
    // uçuş
    ftl_giris: ses('ortam', 500, 1, 0.02, d('ftl_giris', 2, 0.75), alt(0.40, 0.25, 0.8), { sentez: 'hava', kazanc: 0.10 }),
    ftl_cikis: ses('ortam', 500, 1, 0.02, d('ftl_cikis', 2, 0.60), alt(0.30)),
    sicrama_kirilma: ses('ortam', 400, 1, 0, d('sicrama_kirilma', 1, 0.75), alt(0.40, 0.2, 0.8)),
    sicrama_varis: ses('ortam', 400, 1, 0, d('sicrama_varis', 1, 0.65), alt(0.32, 0.15, 0.85)),
    tarama: ses('ortam', 300, 1, 0.02, d('tarama', 1, 0.50), { sentez: 'hava', kazanc: 0.06 }),
    // ganimet ve arayüz
    kredi: ses('arayuz', 90, 2, 0.08, d('kredi', 4, 0.20)),
    ganimet: ses('arayuz', 180, 2, 0.03, d('ganimet', 3, 0.55)),
    kilit: ses('arayuz', 150, 2, 0.04, d('kilit', 2, 0.46), alt(0.10, 0, 1.9)),
    parca_al: ses('arayuz', 40, 2, 0.05, d('parca_al', 2, 0.40)),
    parca_tak: ses('arayuz', 40, 2, 0.04, d('parca_tak', 3, 0.60), alt(0.22, 0, 1.2)),
    kenet: ses('arayuz', 300, 1, 0, d('parca_tak', 3, 0.95, { perde: 0.62 }), d('patlama_kucuk', 4, 0.30, { perde: 0.7 }), alt(0.75, 0.01, 0.75)),
    seviye: ses('arayuz', 600, 1, 0, d('ftl_cikis', 2, 0.55, { perde: 1.25 }), d('parca_tak', 3, 0.5, { perde: 0.8 }), alt(0.55, 0.02, 0.9)),
    seri: ses('arayuz', 60, 3, 0, d('tik', 2, 0.34), alt(0.12, 0, 1.6)),
    parca_don: ses('arayuz', 40, 2, 0.05, d('parca_don', 2, 0.36)),
    parca_uymaz: ses('arayuz', 40, 2, 0.05, d('parca_uymaz', 3, 0.42)),
    tik: ses('arayuz', 60, 2, 0.06, d('tik', 2, 0.22)),
    // telsiz
    telsiz_ac: ses('telsiz', 300, 1, 0.03, d('telsiz_ac', 2, 0.32)),
    telsiz_kapa: ses('telsiz', 300, 1, 0.03, d('telsiz_kapa', 2, 0.28)),
} satisfies Record<string, SesTanim>;

export type SesAd = keyof typeof SESLER;

/** Kesintisiz dönen sesler; gürlükleri her karede motorSesi'nden gelir. */
export const DONGULER = { motor: d('motor', 1, 0.34), yol: d('yol', 1, 0.50) };
export type DonguAd = keyof typeof DONGULER;

/**
 * Motorun sesi: gemi dururken yok denecek kadar az, uçarken hafif; hızlı uçuşta yolculuk sesi eklenir,
 * sıçrama dolarken ikisi de yükselir, tünelde en üstte kalır. Hepsi 0..1; `perde` hız çarpanı.
 */
export function motorSesi(g: { hiz: number; ftl: number; sarj: number; tunel: boolean; sonuk: boolean }): Record<DonguAd | 'perde', number> {
    if (g.sonuk) return { motor: 0, yol: 0, perde: 1 };
    if (g.tunel) return { motor: 0.9, yol: 1, perde: 1.45 };
    const ftl = Math.sqrt(Math.max(0, Math.min(1, g.ftl))), hiz = Math.max(0, Math.min(1, g.hiz)), s = Math.max(0, Math.min(1, g.sarj));
    const motor = 0.07 + 0.17 * hiz + 0.36 * ftl, yol = 0.55 * ftl;
    return { motor: motor + (0.9 - motor) * s, yol: yol + (0.7 - yol) * s * s, perde: 0.92 + 0.10 * hiz + 0.22 * ftl + 0.35 * s * s };
}
