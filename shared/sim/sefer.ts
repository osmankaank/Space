// Sefer koşulları: sistem değiştiricileri (§13.2) ve sözleşmeler (§13.3).
// "Her sefer farklı çıksın" motorunun iki parçası. İkisi de tohumdan çekilir:
// sunucu ve istemci aynı sistemi aynı koşullarla görür. Sistem üretiminin
// rastgele dizisi bozulmasın diye her biri kendi tohum dalını kullanır.

import { arketip } from './archetypes';
import { B } from './balance';
import { rng } from './system';
import * as vec from './vec';
import type { Bed, Degistirici, Kaya, SozlesmeTur, World } from './types';

// ---------------------------------------------------------------- değiştiriciler

export const DEGISTIRICILER: Record<Degistirici, { ad: string; etki: string }> = {
    nebula: { ad: 'Nebula', etki: 'Tarayıcı menzili −%60' },
    iyon: { ad: 'İyon Fırtınası', etki: `${B.IYON_PERIYOT} sn'de bir kalkanlar ${B.IYON_SURESI} sn düşer` },
    oluYildiz: { ad: 'Ölü Yıldız', etki: 'Ortam ışığı yok — fenerle uçulur' },
    enkazTarlasi: { ad: 'Enkaz Tarlası', etki: 'Kayalar Kovan’ı durdurur, avcılar arasından geçer' },
    sicakCekirdek: { ad: 'Sıcak Çekirdek', etki: 'Yataklar +%40, Çöküş %25 hızlı' },
};
export const DEGISTIRICI_SIRA = Object.keys(DEGISTIRICILER) as Degistirici[];

/** Her sefer 1-2 değiştirici (§13.2). */
export function degistiriciSec(seed: number): Degistirici[] {
    const r = rng((seed ^ 0x5eedc0de) >>> 0);
    const havuz = [...DEGISTIRICI_SIRA];
    const adet = r() < 0.5 ? 1 : 2;
    const out: Degistirici[] = [];
    for (let i = 0; i < adet; i++) out.push(havuz.splice(Math.floor(r() * havuz.length), 1)[0]);
    return out;
}

export const etkin = (w: World, d: Degistirici) => w.degistirici.includes(d);

/** Sefer uzunluğu: Sıcak Çekirdek'te Çöküş, Kapı ve son, hepsi %25 erken. */
export const seferSuresi = (w: World) => B.SEFER_SURESI / (etkin(w, 'sicakCekirdek') ? B.SICAK_HIZ : 1);

/**
 * İyon Fırtınası saati w.t'den analitik — istemci geri sayımı durum tutmadan
 * gösterir. Her periyodun son IYON_SURESI saniyesi fırtına.
 * `kalan`: fırtınadaysa bitişe, değilse başlangıca saniye.
 */
export function iyonDurumu(w: World): { aktif: boolean; kalan: number } | null {
    if (!etkin(w, 'iyon')) return null;
    const faz = w.t % B.IYON_PERIYOT;
    const bas = B.IYON_PERIYOT - B.IYON_SURESI;
    return faz >= bas ? { aktif: true, kalan: B.IYON_PERIYOT - faz } : { aktif: false, kalan: bas - faz };
}

export const iyonAktif = (w: World) => iyonDurumu(w)?.aktif === true;

/** Fırtına anonsları (§9: sürpriz ölüm yok). */
export function stepSefer(w: World, dt: number): void {
    if (!etkin(w, 'iyon')) return;
    const P = B.IYON_PERIYOT;
    const bas = P - B.IYON_SURESI;
    // `esik + k·P` anlarından biri bu adımda geçildi mi.
    const gecti = (esik: number) => Math.floor((w.t - esik) / P) > Math.floor((w.t - dt - esik) / P);
    if (gecti(bas - B.IYON_UYARISI)) {
        w.log.push({ t: w.t, msg: `İyon fırtınası ${B.IYON_UYARISI} saniyede — kalkanlar düşecek.` });
    }
    if (gecti(bas)) w.log.push({ t: w.t, msg: `İYON FIRTINASI — bütün kalkanlar ${B.IYON_SURESI} saniye yok.` });
    if (gecti(0)) w.log.push({ t: w.t, msg: 'Fırtına geçti — kalkanlar toparlanıyor.' });
}

/**
 * Enkaz Tarlası (§13.2): kümeler hâlinde kayalar. İlk Çöküş halkasının içine
 * konur (Kovan'ların doğduğu kenar temiz kalır) ve Kapı'nın yörünge bandı boş
 * bırakılır — son yarış bir kaya labirentinde tıkanmasın.
 */
export function kayaUret(w: World): Kaya[] {
    if (!etkin(w, 'enkazTarlasi')) return [];
    const r = rng((w.seed ^ 0x0de61215) >>> 0);
    const ic = w.star.heatRadius + 300;
    const dis = B.COKUS_KADEMELERI[0].r - 900;
    const out: Kaya[] = [];
    for (let k = 0; k < B.ENKAZ_KUME; k++) {
        const aci = r() * Math.PI * 2;
        const rad = ic + (dis - ic) * Math.sqrt(r());
        for (let i = 0; i < B.ENKAZ_KAYA; i++) {
            const a = r() * Math.PI * 2;
            const d = B.ENKAZ_KUME_R * Math.sqrt(r());
            // r²: küçük kaya çok, büyük kaya az.
            const kr = Math.round(B.ENKAZ_KAYA_MIN + (B.ENKAZ_KAYA_MAKS - B.ENKAZ_KAYA_MIN) * r() * r());
            const p = {
                x: Math.round(Math.sin(aci) * rad + Math.sin(a) * d),
                z: Math.round(Math.cos(aci) * rad + Math.cos(a) * d),
            };
            const m = vec.dist(p, w.star.pos);
            if (m - kr < ic || m + kr > dis) continue;
            if (Math.abs(m - w.gate.orbit.radius) < B.KAPI_YARICAPI + kr + 500) continue;
            if (out.some(o => vec.dist(o.pos, p) < o.r + kr + 80)) continue;
            out.push({ pos: p, r: kr });
        }
    }
    return out;
}

// ---------------------------------------------------------------- sözleşmeler

export const SOZLESMELER: Record<SozlesmeTur, { ad: string; hedef: string; bonus: number }> = {
    cekirdek: { ad: 'Reaktör Çekirdeği', hedef: `Ambarda ${B.SOZLESME_CEKIRDEK} Çekirdek ile Kapı’dan çık`, bonus: 0.25 },
    yagma: { ad: 'Tam Yağma', hedef: `${B.SOZLESME_YATAK} yatağı sonuna kadar boşalt`, bonus: 0.30 },
    oncu: { ad: 'Öncü', hedef: 'Kapı’dan Kancalar’dan önce çık', bonus: 0.35 },
    enkaz: { ad: 'Kanca Avı', hedef: 'Kancalar’ın Kovan’ını enkaz moduna sok', bonus: 0.40 },
};

/**
 * Hangarda sunulan 3 kart. Sistemdeki Çekirdek yetmiyorsa (ödül ölçeği
 * düşürse bile tutsun diye ×1.5 pay) o kart hiç çıkmaz — imkânsız sözleşme yok.
 */
export function kartlariSec(seed: number, beds: Bed[]): SozlesmeTur[] {
    const r = rng((seed ^ 0xc047ac75) >>> 0);
    const cekirdek = beds.filter(b => arketip(b.kind).kaynak === 'cekirdek').reduce((n, b) => n + b.total, 0);
    const havuz = (Object.keys(SOZLESMELER) as SozlesmeTur[])
        .filter(t => t !== 'cekirdek' || cekirdek >= B.SOZLESME_CEKIRDEK * 1.5);
    while (havuz.length > 3) havuz.splice(Math.floor(r() * havuz.length), 1);
    return havuz;
}

export type SozlesmeDurum = 'acik' | 'tamam' | 'bozuk';

/** Seçili sözleşmenin anlık durumu: HUD ilerlemesi ve sefer sonu aynı kuralı okur. */
export function sozlesmeDurumu(w: World): { tur: SozlesmeTur; metin: string; durum: SozlesmeDurum } | null {
    const tur = w.sozlesme.secili;
    if (!tur) return null;
    const rk = w.rakipSonu;
    switch (tur) {
        case 'cekirdek': {
            const n = w.ship.hold.cekirdek;
            return { tur, metin: `${n} / ${B.SOZLESME_CEKIRDEK} Çekirdek ambarda`,
                durum: n >= B.SOZLESME_CEKIRDEK ? 'tamam' : 'acik' };
        }
        case 'yagma': {
            const biten = w.beds.filter(b => b.remaining <= 0).length;
            const umut = biten + w.beds.filter(b => b.remaining > 0 && !b.lost).length;
            return { tur, metin: `${biten} / ${B.SOZLESME_YATAK} yatak boşaldı`,
                durum: biten >= B.SOZLESME_YATAK ? 'tamam' : umut < B.SOZLESME_YATAK ? 'bozuk' : 'acik' };
        }
        case 'enkaz': {
            const s = w.rival?.ship;
            return { tur,
                metin: rk === 'enkaz' ? 'Kancalar enkaz' : rk === 'kacti' ? 'Kancalar kaçtı'
                    : s ? `Kancalar Kovan %${Math.round(100 * Math.max(0, s.hull) / s.maxHull)}` : '—',
                durum: rk === 'enkaz' ? 'tamam' : rk === 'kacti' ? 'bozuk' : 'acik' };
        }
        case 'oncu':
            return { tur, metin: rk === 'kacti' ? 'Kancalar önce çıktı' : 'Kancalar henüz çıkmadı',
                durum: rk === 'kacti' ? 'bozuk' : w.phase === 'escaped' ? 'tamam' : 'acik' };
    }
}
