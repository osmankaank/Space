// ÇÖKÜŞ — Kahya Kontrat Panosu & 4 Adlı Boss (Three.js YOK · deterministik):
//   - Her açık Han'da 3 canlı kontrat (mevcut objektifler, Adlı Boss veya düşman avı).
//   - Zindan yok: serbest haritada net hedef, en çok 2 görsel mod, garantili Kredi + Öz + Parça/Mühür ödülü.
//   - Co-op: aynı sistemdeki çevrimiçi ekip arkadaşları kontrat ilerlemesini paylaşır.

import type { Sistem } from './galaksi';
import type { ObjektifDurum } from './objektif';

export interface AdliBossTanim {
    ad: string;
    essizler: readonly [string, string];
}

export const ADLI_BOSSLAR: readonly AdliBossTanim[] = [
    { ad: 'Kızıl Kanca', essizler: ['kan_mayini', 'ikiz_roket'] },
    { ad: 'Obsidyen Muhafız', essizler: ['kale_kalkani', 'prizma_lazer'] },
    { ad: 'Fırtına Veziri', essizler: ['yildirim_taci', 'altin_kopru'] },
    { ad: 'Sürgün Kaptan', essizler: ['hayalet_motor', 'cokus_dronu'] },
];

export function adliBossBul(ad: string | null | undefined): AdliBossTanim | null {
    if (!ad) return null;
    return ADLI_BOSSLAR.find(b => b.ad === ad) ?? null;
}

/** Sistem/bölge tohumundan deterministik bir Adlı Boss seçer. */
export function sistemBossAdi(tohum: number): string {
    return ADLI_BOSSLAR[Math.abs(tohum | 0) % ADLI_BOSSLAR.length].ad;
}

export type KontratHedefTur = 'obj' | 'boss' | 'kesim';
export type KontratDurum = 'acik' | 'aktif' | 'tamam' | 'teslim';

export interface Kontrat {
    kod: string;
    han: string;
    baslik: string;
    sistem: string;
    hedefTur: KontratHedefTur;
    /** `obj`: objektif id veya turu · `boss`: boss adı · `kesim`: undefined. */
    hedefId?: string;
    hedefAd: string;
    gerek: number;
    ilerleme: number;
    /** En fazla 2 kısa görsel rozet (ör. "+1 Elit", "ganimet ●●"). */
    modlar: string[];
    odulKredi: number;
    odulOz: number;
    odulKutu: boolean;
    odulMuhur?: number;
    durum: KontratDurum;
}

export const MAX_AKTIF_KONTRAT = 3;

/** Bir açık İstasyon için PoE Haritası tarzı 3 çözümlenebilir Sinyal Kaydı üretir. */
export function hanKontratlari(
    hanKod: string,
    sis: Sistem,
    objeler: readonly ObjektifDurum[],
    bossAd: string,
    sv: number,
): Kontrat[] {
    const olcek = 1 + (Math.max(1, sv) - 1) * 0.35;
    const kr = (taban: number) => Math.round((taban * olcek) / 10) * 10;
    const out: Kontrat[] = [];

    // 1. Savaş Karşılaşması Sinyal Kaydı (Halka Arenası / Çöküş Yarığı / Sinyal Kulesi)
    const savasObj = objeler.find(o => o.durum !== 'tamam' && o.durum !== 'basarisiz'
        && (o.tur === 'arena' || o.tur === 'yarik' || o.tur === 'kule')) ?? objeler[0];
    if (savasObj) {
        out.push({
            kod: `${hanKod}:sinyal:${savasObj.tur}`,
            han: hanKod,
            baslik: `Sinyal · ${savasObj.ad}`,
            sistem: sis.kod,
            hedefTur: 'obj',
            hedefId: savasObj.tur,
            hedefAd: savasObj.ad,
            gerek: 1,
            ilerleme: 0,
            modlar: ['+%30 dalga', '×1,5 ganimet'],
            odulKredi: kr(420),
            odulOz: 20,
            odulKutu: true,
            odulMuhur: 1,
            durum: 'acik',
        });
    }

    // 2. İkinci Taktik Sinyal Kaydı (İz Sürme / Dev Kruvazör / Sinyal Kulesi)
    const ikinciObj = objeler.find(o => o !== savasObj && o.durum !== 'tamam' && o.durum !== 'basarisiz'
        && (o.tur === 'iz_surme' || o.tur === 'kule' || o.tur === 'kruvazor' || o.tur === 'yarik'));
    if (ikinciObj) {
        out.push({
            kod: `${hanKod}:sinyal:${ikinciObj.tur}`,
            han: hanKod,
            baslik: `Sinyal · ${ikinciObj.ad}`,
            sistem: sis.kod,
            hedefTur: 'obj',
            hedefId: ikinciObj.tur,
            hedefAd: ikinciObj.ad,
            gerek: 1,
            ilerleme: 0,
            modlar: ['+1 Elit', '×2 Öz'],
            odulKredi: kr(380),
            odulOz: 24,
            odulKutu: true,
            odulMuhur: 1,
            durum: 'acik',
        });
    }

    // 3. Yüksek Tehdit Muhafız Sinyali (garantili Aşırı Yük Çekirdeği + Modül Kutusu)
    out.push({
        kod: `${hanKod}:boss:${bossAd}`,
        han: hanKod,
        baslik: `Tehdit Sinyali · ${bossAd}`,
        sistem: sis.kod,
        hedefTur: 'boss',
        hedefId: bossAd,
        hedefAd: bossAd,
        gerek: 1,
        ilerleme: 0,
        modlar: ['Bölge Muhafızı', 'ganimet ●●●'],
        odulKredi: kr(560),
        odulOz: 28,
        odulKutu: true,
        odulMuhur: 1,
        durum: 'acik',
    });

    return out.slice(0, 3);
}

/** Elit veya Bölge Muhafızı kesildiğinde düşebilecek PoE Haritası tarzı Sinyal Kaydı üretir; sistemde yapılacak karşılaşma kalmadıysa null. */
export function sinyalKaydiDusur(
    sis: Sistem,
    objeler: readonly ObjektifDurum[],
    sv: number,
    zar: () => number,
): Kontrat | null {
    const sisKod = sis.kod;
    const turler: readonly { tur: 'yarik' | 'arena' | 'kule' | 'iz_surme'; ad: string; mod: string[] }[] = [
        { tur: 'yarik', ad: 'Çöküş Yarığı', mod: ['Yoğun İhlal', '×2 ganimet'] },
        { tur: 'arena', ad: 'Halka Arenası', mod: ['+1 Elit', 'Aşırı Yük ●'] },
        { tur: 'kule', ad: 'Sinyal Kulesi', mod: ['3 Yönlü Kuşatma', '×2 Öz'] },
        { tur: 'iz_surme', ad: 'İz Sürme', mod: ['Adlı Hedef', 'Şema Şansı'] },
    ];
    const adaylar = turler.filter(t => objeler.some(o => o.tur === t.tur && o.durum !== 'tamam' && o.durum !== 'basarisiz'));
    if (!adaylar.length) return null;
    const sec = adaylar[Math.floor(zar() * adaylar.length) % adaylar.length];
    const olcek = 1 + (Math.max(1, sv) - 1) * 0.35;
    return {
        kod: `drop:${sisKod}:${sec.tur}:${Math.floor(zar() * 1e6)}`,
        han: sisKod,
        baslik: `Şifreli Sinyal · ${sec.ad} (${sis.ad})`,
        sistem: sisKod,
        hedefTur: 'obj',
        hedefId: sec.tur,
        hedefAd: sec.ad,
        gerek: 1,
        ilerleme: 0,
        modlar: sec.mod,
        odulKredi: Math.round((460 * olcek) / 10) * 10,
        odulOz: 22,
        odulKutu: true,
        odulMuhur: 1,
        durum: 'aktif',
    };
}
