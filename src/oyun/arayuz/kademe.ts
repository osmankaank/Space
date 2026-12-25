// Aşamalı ekran: sistemler ve pencereler oynadıkça açılır (`acikMi` tek kapı). Uzaydaki yer yazıları da burada seçilir.

import { BASLANGIC, HANLAR } from '../../../shared/oyun/galaksi';
import { adimNo } from '../../../shared/oyun/hikaye';
import type { Kayit } from '../../../shared/oyun/kayit';
import type { ScPoi } from '../../../shared/oyun/supercruise';

export type Ozellik =
    | 'durum' | 'gemi' | 'eylem' | 'hedef' | 'ganimet'
    | 'hiz' | 'mini' | 'katman' | 'oz' | 'sicrama'
    | 'gorev' | 'parti' | 'ikmal' | 'sistem'
    | 'lab' | 'damar' | 'takas'
    | 'galaksi' | 'birlestir'
    | 'sinyal' | 'duello'
    | 'tersane' | 'acikUcus' | 'borsa' | 'pazar' | 'kuyu';

/** Her özelliğin açıldığı hikâye adımı (5 bölgeli PoE 2 açılış sırası). */
export const ACILIR: Record<Ozellik, string> = {
    durum: 'ilk_temas', eylem: 'ilk_temas', hedef: 'ilk_temas', ganimet: 'ilk_temas',
    gemi: 'izgara',
    hiz: 'hiz_bari',
    mini: 'harita', katman: 'harita',
    oz: 'sicrama', sicrama: 'sicrama',
    gorev: 'yagma', parti: 'yagma', ikmal: 'yagma', sistem: 'yagma', tersane: 'yagma',
    lab: 'sonmus', damar: 'sonmus', takas: 'sonmus',
    galaksi: 'muhur', birlestir: 'muhur', borsa: 'muhur',
    sinyal: 'iz', duello: 'iz', pazar: 'iz',
    acikUcus: 'yuk', kuyu: 'yuk',
};

/** Açılınca tek satır duyurulan başlıca sistemler. */
export const OZELLIK_ADI: Partial<Record<Ozellik, string>> = {
    gorev: 'Görevler', parti: 'Parti', ikmal: 'İstasyon Merkezi', sistem: 'Sistem Haritası',
    lab: 'Laboratuvar', damar: 'Maden damarları', takas: 'Takas',
    galaksi: 'Galaksi Haritası', birlestir: 'Birleştir',
    sinyal: 'Sinyal Kayıtları', duello: 'Düello',
    tersane: 'Tersane', acikUcus: 'Açık uçuş', borsa: 'Borsa', pazar: 'Pazar', kuyu: 'Kör Kuyu',
};

type KademeKayit = Pick<Kayit, 'hikaye' | 'serbest'> & { kontratlar?: readonly unknown[] };

/** Özellik bu pilotta açık mı? Eski (`serbest`) pilotta her şey açıktır. */
export function acikMi(o: Ozellik, k: KademeKayit, sis: string): boolean {
    if (k.serbest) return true;
    if (o === 'damar' && sis === BASLANGIC && k.hikaye >= adimNo('harita')) return true;
    if (o === 'galaksi' && k.hikaye >= adimNo('yagma') && sis !== HANLAR[0].kod && sis !== BASLANGIC) return true;
    if (o === 'sinyal' && (k.kontratlar?.length ?? 0) > 0) return true;
    return k.hikaye >= adimNo(ACILIR[o]);
}

/** İki adım arasında yeni açılan özellikler. */
export function yeniAcilan(once: number, simdi: number): Ozellik[] {
    if (simdi <= once) return [];
    return (Object.keys(ACILIR) as Ozellik[]).filter(o => {
        const esik = adimNo(ACILIR[o]);
        return once < esik && simdi >= esik;
    });
}

const pencereOnbellek = new Map<string, ReadonlySet<string>>();

/** Bu kayıt ve sistemde rıhtımda görünür pencere kimlikleri (aynı anahtar aynı küme). */
export function pencereIzinleri(k: KademeKayit, sis: string): ReadonlySet<string> | null {
    if (k.serbest) return null;
    const gal = acikMi('galaksi', k, sis);
    const anahtar = `${k.hikaye}|${gal ? 1 : 0}`;
    let s = pencereOnbellek.get(anahtar);
    if (!s) {
        const l: string[] = [];
        const ekle = (id: string, o: Ozellik) => { if (acikMi(o, k, sis)) l.push(id); };
        ekle('durum', 'durum');
        ekle('gemi', 'gemi');
        ekle('eylem', 'eylem');
        ekle('hedef', 'hedef');
        ekle('ganimet', 'ganimet');
        ekle('mini', 'mini');
        ekle('gorev', 'gorev');
        ekle('ekip', 'parti');
        ekle('tuccar', 'ikmal');
        if (acikMi('sistem', k, sis) || gal) l.push('harita');
        s = new Set(l);
        pencereOnbellek.set(anahtar, s);
    }
    return s;
}

/** Çıplak hikâye POI adını (`kusak`, `cekirdek`) mevcut sistemin tam POI koduna çözer; han/tam kodları korur. */
export function hikayeHedefCoz(yer: string | undefined, sistem: string, poiler?: readonly { kod: string }[]): string | null {
    if (!yer) return null;
    if (yer.includes('/')) return yer;
    const tam = sistem ? `${sistem}/${yer}` : '';
    if (tam && poiler?.some(p => p.kod === tam)) return tam;
    return yer;
}

/** Bundan uzaktaki yerin adı yazılmaz (hedef dışında). */
const YAZI_UZAK = 12_000;

/** Bu uzaklıktaki karşılaşmanın adı yazılır. */
const KARSILASMA_UZAK = 30_000;

/** Adı yazılacak yerler: hedef, istasyon, hikâye yeri, 30.000 br içindeki karşılaşmalar ve en yakın iki gök cismi;
 *  savaşta yalnız hedef. `damar`: kristali kalan kuşaklar. */
export function etiketSec(poi: readonly ScPoi[], d: { x: number; z: number; hedef: string | null; gorevYeri: string | null; savasta: boolean; damar: ReadonlySet<string> }): string[] {
    const uzak = (p: ScPoi) => Math.hypot(p.x - d.x, p.z - d.z);
    const hedef = poi.filter(p => p.kod === d.hedef);
    if (d.savasta) return hedef.map(p => p.kod);
    const hep = poi.filter(p => p.kod !== d.hedef && (p.tur === 'han' || p.kod === d.gorevYeri || (p.kod.includes('/olay_') && uzak(p) <= KARSILASMA_UZAK)));
    const cisim = poi
        .filter(p => (p.tur === 'gezegen' || p.tur === 'ay' || p.tur === 'yildiz' || (p.tur === 'kusak' && d.damar.has(p.kod))) && p.kod !== d.hedef && uzak(p) <= YAZI_UZAK)
        .sort((a, b) => uzak(a) - uzak(b))
        .slice(0, 2);
    return [...hedef, ...cisim, ...hep].map(p => p.kod);
}
