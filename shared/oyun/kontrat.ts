// ÇÖKÜŞ — Sinyal Kaydı panosu & 4 Adlı Boss (Three.js YOK · deterministik):
//   - Her açık Han'da 3 kayıt: yakındaki gerçek bir sinyal, zengin bir damar, bir bölge muhafızı.
//   - Zindan yok: serbest haritada net hedef; garantili Kredi + Öz + Parça + Oniks ödülü, açık her handa alınır.
//   - Co-op: aynı sistemdeki çevrimiçi ekip arkadaşları kontrat ilerlemesini paylaşır.

import { komsular, rota, sistemUret, tehlikeSeviyesi, uzaklik, type Sistem } from './galaksi';
import { MADENLER } from './maden';
import { ESSIZLER } from './parca';
import { SINYALLER, sistemSinyali } from './sinyal';
import { sistemMadeni } from './yildiz';

export interface AdliBossTanim {
    ad: string;
    essizler: readonly [string, string];
}

export const ADLI_BOSSLAR: readonly AdliBossTanim[] = [
    { ad: 'Erra', essizler: ['kan_mayini', 'ikiz_roket'] },
    { ad: 'Ninurta', essizler: ['kale_kalkani', 'prizma_lazer'] },
    { ad: 'Teşup', essizler: ['yildirim_taci', 'altin_kopru'] },
    { ad: 'Enkidu', essizler: ['hayalet_motor', 'cokus_dronu'] },
];

export function adliBossBul(ad: string | null | undefined): AdliBossTanim | null {
    if (!ad) return null;
    return ADLI_BOSSLAR.find(b => b.ad === ad) ?? null;
}

/** Sistem/bölge tohumundan deterministik bir Adlı Boss seçer. */
export function sistemBossAdi(tohum: number): string {
    return ADLI_BOSSLAR[Math.abs(tohum | 0) % ADLI_BOSSLAR.length].ad;
}

/** Bölge muhafızı kaydının adları: tohumdan gelir, eski kayıttaki eski ad da böyle yenilenir. */
export function bossKaydi(tohum: number): Pick<Kontrat, 'hedefId' | 'baslik' | 'modlar'> {
    const ad = sistemBossAdi(tohum);
    return { hedefId: ad, baslik: ad, modlar: adliBossBul(ad)!.essizler.map(q => ESSIZLER[q].ad) };
}

/** 'obj' ve 'kesim' yalnız eski kayıtlarda. */
export type KontratHedefTur = 'sinyal' | 'damar' | 'boss' | 'obj' | 'kesim';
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
    /** Kısa rozetler: muhafızın düşürebileceği Eşsizler. */
    modlar: string[];
    odulKredi: number;
    odulOz: number;
    odulKutu: boolean;
    odulMuhur?: number;
    durum: KontratDurum;
    /** Sinyalin söneceği sunucu saati (sn); o zamana dek bitmezse kayıt düşer. */
    bitis?: number;
}

export const MAX_AKTIF_KONTRAT = 3;

const PANO_UZAK = 3_600, PANO_SICRAMA = 4;
/** Dört sıçramalık yol bu kadar sistemin içinde bulunur; ıssız yerde aramak bütün galaksiyi gezerdi. */
const PANO_ARAMA = 1_500;
/** Maskedeki kırılmamış kristal. */
const kalanKristal = (maske: number): number => { let n = 7; for (; maske; maske &= maske - 1) n--; return n; };

/**
 * İstasyonun üç Sinyal Kaydı: dört sıçrama içindeki gerçek fırsatlar. En yakın sinyal, başka sınıftan en yakın ◆◆ damar,
 * en yakın bölge muhafızı. Sinyal ya da muhafız yoksa yerini sıradaki damar alır. `biten`: bu yarım saatte bitenin maskesi.
 */
export function istasyonPanosu(han: Sistem, zaman: number, biten: (s: Sistem, ne: string) => number): Kontrat[] {
    const yakin = komsular(han, PANO_UZAK).filter(s => !s.han).sort((a, b) => uzaklik(han, a) - uzaklik(han, b)), out: Kontrat[] = [];
    const ekle = (uyar: (s: Sistem) => boolean, yaz: (s: Sistem) => Pick<Kontrat, 'baslik' | 'hedefTur' | 'hedefAd' | 'modlar' | 'odulOz'> & Partial<Kontrat>, kredi: number): boolean => {
        for (const s of yakin) {
            if (out.some(q => q.sistem === s.kod) || !uyar(s) || (rota(han, s, undefined, undefined, PANO_ARAMA)?.length ?? 99) > PANO_SICRAMA + 1) continue;
            const k = yaz(s), olcek = 1 + (tehlikeSeviyesi(s.tehlike) - 1) * 0.35;
            out.push({ kod: `${han.kod}:${k.hedefTur}:${s.kod}`, han: han.kod, sistem: s.kod, gerek: 1, ilerleme: 0, odulKredi: Math.round(kredi * olcek / 10) * 10, odulKutu: true, odulMuhur: 1, durum: 'acik', ...k });
            return true;
        }
        return false;
    };
    const damar = () => ekle(
        s => s.yildiz !== han.yildiz && sistemMadeni(s).zengin >= 2 && sistemUret(s).belts.some(b => kalanKristal(biten(s, `damar/${s.kod}/${b.id}`)) >= 5),
        s => { const m = sistemMadeni(s); return { hedefTur: 'damar', baslik: `${MADENLER[m.tur].ad} damarı ${'◆'.repeat(m.zengin)}`, hedefAd: 'Kristal zincirini 5\'e çıkar', modlar: [], odulOz: 24 }; }, 380);
    if (!ekle(s => !!sistemSinyali(s, zaman) && !biten(s, 'sinyal'),
        s => { const q = sistemSinyali(s, zaman)!; return { hedefTur: 'sinyal', baslik: SINYALLER[q.tur].ad, hedefAd: SINYALLER[q.tur].soz, modlar: [], odulOz: 20, bitis: Math.floor(zaman + q.kalan) }; }, 420)) damar();
    damar();
    if (!ekle(s => !biten(s, 'muhafiz'),
        s => ({ ...bossKaydi(s.tohum), hedefTur: 'boss', hedefAd: 'Bölge muhafızını yen', odulOz: 28 }), 560)) damar();
    return out;
}
