// Basılı tuşlardan niyet: yalnız değişince yollanır. Harita açılınca ya da pencerenin odağı gidince (tuşlar
// temizlenir) bırakılmış sayılır; gemi kendi başına uçup gitmez.

import { SC } from '../../shared/oyun/supercruise';
import type { Ozellik } from './arayuz/kademe';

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

/** Panelde kutuların sırası (kutu numarası): klavyede Q E R T. */
export const BECERI_SIRA: Record<Sema, readonly number[]> = { fare: [1, 2, 3, 4], wasd: [1, 3, 4, 2] };

/** Pencere kısayolları (pencereler küçük harfiyle karşılaştırır). */
export const KISAYOL = { gemi: 'G', harita: 'H', sistem: 'M', istasyon: 'F', parti: 'P', ayarlar: 'O' } as const;

/** Ayarlar'daki tuş listesi; tek tuş tek iş. */
export function tusListesi(s: Sema): { tus: string[]; ad: string; oz?: Ozellik }[] {
    return [
        ...(s === 'wasd'
            ? [{ tus: ['W', 'A', 'S', 'D'], ad: 'uç' }, { tus: ['Sol tık'], ad: 'düşman seç' }]
            : [{ tus: ['Sol tık'], ad: 'uç, düşman seç' }, { tus: ['Basılı tut'], ad: 'imleci izle' }]),
        { tus: ['Boşluk'], ad: 'ateş et, kes', oz: 'eylem' },
        { tus: BECERI_SIRA[s].map(i => BECERI[s][i - 1]), ad: 'silahlar', oz: 'eylem' },
        { tus: ['V'], ad: 'gemi yeteneği', oz: 'eylem' },
        { tus: ['Shift'], ad: 'basılı tut, hızlan', oz: 'hiz' },
        { tus: ['C'], ad: 'hedefe kendiliğinden git', oz: 'hiz' },
        { tus: ['J'], ad: 'sıçra', oz: 'sicrama' },
        { tus: ['Tab'], ad: 'sistem katman haritası', oz: 'katman' },
        { tus: [KISAYOL.sistem], ad: 'sistem haritası', oz: 'sistem' },
        { tus: [KISAYOL.harita], ad: 'galaksi haritası', oz: 'galaksi' },
        { tus: [KISAYOL.gemi], ad: 'gemi', oz: 'gemi' },
        { tus: [KISAYOL.istasyon], ad: 'istasyon', oz: 'ikmal' },
        { tus: [KISAYOL.parti], ad: 'parti', oz: 'parti' },
        { tus: ['K'], ad: 'hikâye' },
        { tus: ['Alt'], ad: 'yerdeki adlar' },
        { tus: ['L'], ad: 'yörüngeler' },
        { tus: [KISAYOL.ayarlar], ad: 'ayarlar' },
        { tus: ['Esc'], ad: 'hedefi bırak' },
        { tus: ['Teker'], ad: 'yakınlaş' },
    ];
}

const tusk = (h: string) => `<span class="tusk">${h}</span>`;
const FARE = '<svg width="62" height="88" viewBox="0 0 62 88" fill="none" stroke="#ffd88a" stroke-width="2.4" aria-hidden="true"><rect x="5" y="4" width="52" height="80" rx="26"/><path d="M31 4 V36 M5 36 H57"/><path d="M31 4 a26 26 0 0 0 -26 26 V36 H31 Z" fill="rgba(255,216,138,.38)"/></svg>';

/** "Gemiyi nasıl uçuracaksın?" ekranı: iki kart; tıkla, Enter ya da oklarla. */
export function kontrolSec(kok: HTMLElement): Promise<Sema> {
    kok.innerHTML = `<div class="sec-baslik">Gemiyi nasıl uçuracaksın?</div>
        <div class="sec-kartlar">
            <button class="sec-kart" data-s="wasd"><span class="sec-resim"><span class="sec-tuslar"><i></i>${tusk('W')}<i></i>${tusk('A')}${tusk('S')}${tusk('D')}</span>${FARE}</span>
                <b>Klavye</b><span class="soluk">Tuşlarla uç, fareyle hedef seç</span><span class="dugme">Seç</span></button>
            <button class="sec-kart" data-s="fare"><span class="sec-resim">${FARE}</span><b>Fare</b><span class="soluk">Tıkladığın yere uç</span><span class="dugme ikincil">Seç</span></button>
        </div>
        <small>Ayarlar'dan her an değişir</small>`;
    const kartlar = [...kok.querySelectorAll<HTMLButtonElement>('.sec-kart')];
    kartlar[0].focus();
    return new Promise(coz => {
        for (const k of kartlar) {
            k.onclick = () => coz(k.dataset.s as Sema);
            k.onkeydown = e => {
                if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
                e.preventDefault();
                kartlar[k === kartlar[0] ? 1 : 0].focus();
            };
        }
    });
}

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
