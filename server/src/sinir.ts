// Kim girebilir, ne kadar konuşabilir.

import { createHash } from 'node:crypto';

/** Tarayıcının gizli anahtarının kayda yazılan özeti; anahtar yoksa ya da bozuksa null. */
export const anahtarOzeti = (a: unknown): string | null =>
    (typeof a === 'string' && /^[0-9a-f]{32}$/.test(a) ? createHash('sha256').update(a).digest('hex') : null);

/**
 * Yeni ad serbest, sahipli pilot yalnız sahibine. Sunucunun kendi bilgisayarından her pilot açılır:
 * orada dosyalara erişen zaten her şeyi yapabilir. Sahipsiz eski pilota dışarıdan girilmez.
 */
export const girisIzni = (kayit: { anahtar?: string } | null, ozet: string | null, yerel: boolean): boolean =>
    yerel || (!!ozet && (!kayit || kayit.anahtar === ozet));

/** Bağlantı başına mesaj payı: saniyede 120 dolar, en çok 240 birikir. */
export class MesajSinir {
    private pay = 240;
    private son = 0;

    izin(simdiMs: number): boolean {
        this.pay = Math.min(240, this.pay + (simdiMs - this.son) * 0.12);
        this.son = simdiMs;
        if (this.pay < 1) return false;
        this.pay--;
        return true;
    }
}
