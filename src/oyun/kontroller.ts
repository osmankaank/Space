// Basılı tuşlardan niyet: yalnız değişince yollanır. Harita açılınca ya da pencerenin odağı gidince (tuşlar
// temizlenir) bırakılmış sayılır; gemi kendi başına uçup gitmez.

import { SC } from '../../shared/oyun/supercruise';

/** Kontrol şeması: klavye (W A S D ile uçuş) ya da fare (tıkla, uç). */
export type Sema = 'wasd' | 'fare';

export interface Nokta { x: number; z: number }

const KONTROL = 'oyun.kontrol';

/** Tarayıcıda saklanan seçim; hiç seçilmediyse null. */
export function semaOku(): Sema | null {
    const s = globalThis.localStorage?.getItem(KONTROL);
    return s === 'wasd' || s === 'fare' ? s : null;
}

export function semaYaz(s: Sema): void {
    globalThis.localStorage?.setItem(KONTROL, s);
}

/** Oturumdaki şema; seçilmediyse fare. */
export const sema = (): Sema => semaOku() ?? 'fare';

/** Dört silahın tuşu (kutu 1-4). Klavyede W uçuştur: o silah T'ye geçer. */
export const BECERI: Record<Sema, readonly [string, string, string, string]> = { fare: ['Q', 'W', 'E', 'R'], wasd: ['Q', 'T', 'E', 'R'] };

/** Shift: basılıyken itki. `acik`: oyun tuşları bizde (harita kapalı, gemi ayakta, yolda değil, kavgada değil). */
export class Itki {
    private once = false;

    adim(basili: boolean, acik: boolean): { itki: boolean } | null {
        const simdi = basili && acik;
        if (simdi === this.once) return null;
        this.once = simdi;
        return { itki: simdi };
    }
}

/** W A S D'den ekran yönü (yukarı −z), iki ondalığa yuvarlanmış birim vektör; karşıt tuşlar birbirini siler. */
export function yonVektoru(basili: (k: string) => boolean): Nokta | null {
    const x = (basili('d') ? 1 : 0) - (basili('a') ? 1 : 0), z = (basili('s') ? 1 : 0) - (basili('w') ? 1 : 0);
    if (!x && !z) return null;
    const l = Math.hypot(x, z);
    return { x: Math.round(x / l * 100) / 100, z: Math.round(z / l * 100) / 100 };
}

/** Tuşlarla uçuş. Bırakınca gemi duracağı noktaya `git` yollar: iki taraf aynı noktada durur, düzeltme gerekmez. */
export class KlavyeSurus {
    /** Son yollanan yön ('' hiçbiri); null: bilinmiyor (yeniden bağlanınca basılı yön yeniden yollanır). */
    private son: string | null = '';

    sifirla(): void {
        this.son = null;
    }

    adim(basili: (k: string) => boolean, acik: boolean,
        g: { x: number; z: number; vx: number; vz: number; hiz: number; ivme: number; itki: boolean } | null,
    ): { t: 'yon'; x: number; z: number } | { t: 'git'; x: number; z: number } | null {
        const v = acik ? yonVektoru(basili) : null, anahtar = v ? `${v.x},${v.z}` : '';
        if (anahtar === this.son) return null;
        const once = this.son;
        this.son = anahtar;
        if (v) return { t: 'yon', x: v.x, z: v.z };
        if (!once) return null;
        // Hızlı uçuşta yalnız yön bırakılır; alt-ışıkta hız üstel sönerken v / ivme kadar kayar
        if (!g || g.itki || g.hiz > SC.FTL_ESIK) return { t: 'yon', x: 0, z: 0 };
        return { t: 'git', x: Math.round(g.x + g.vx / g.ivme), z: Math.round(g.z + g.vz / g.ivme) };
    }
}
