// Ekran sarsıntısı, vuruş donması ve bunların ayarları. Saf hesap; hepsi görseldir, simülasyonu durdurmaz.

const SONUM = 1.5;             // travma/sn
const DONMA_TAVAN = 150;       // ms

/** Travma birikir ve söner; kayma karesiyle büyür, böylece küçük vuruş titretir, büyük vuruş sarsar. */
export class Sarsinti {
    /** Ayar: 0 kapalı, 1 tam. */
    carpan = 1;
    private t = 0;
    private tr = 0;

    get travma(): number {
        return this.tr;
    }

    ekle(guc: number): void {
        this.tr = Math.min(1, this.tr + Math.max(0, guc));
    }

    /** Kamera kayması, −1..1 (yakınlığa göre ölçeği çağıran verir). */
    adim(dt: number): { x: number; z: number } {
        this.tr = Math.max(0, this.tr - SONUM * dt);
        this.t = (this.t + dt) % 600;
        const g = this.tr * this.tr * this.carpan, t = this.t * 6.2832;
        if (g === 0) return { x: 0, z: 0 };
        return {
            x: g * (Math.sin(t * 8.3) * 0.5 + Math.sin(t * 13.1 + 1.7) * 0.3 + Math.sin(t * 21.7 + 4.1) * 0.2),
            z: g * (Math.sin(t * 7.1 + 2.3) * 0.5 + Math.sin(t * 14.9 + 0.4) * 0.3 + Math.sin(t * 19.3 + 5.2) * 0.2),
        };
    }
}

/** Olayın uzaklığına göre sarsıntı payı: yakında tam, 600 br'de yarı, 1.600 br'de yok. */
export const sarsintiPayi = (d: number): number => (d < 600 ? 1 - d / 1200 : Math.max(0, 0.5 * (1 - (d - 600) / 1000)));

/** Vurulan hedefin çizimi bir an durur. Zamanlar gerçek zamandır (performance.now, ms). */
export class Donma {
    private kayit = new Map<number, { bas: number; son: number }>();

    dondur(id: number, ms: number, simdi: number): void {
        const k = this.kayit.get(id), bas = k && simdi <= k.son ? k.bas : simdi;
        this.kayit.set(id, { bas, son: Math.min(bas + DONMA_TAVAN, Math.max(k && simdi <= k.son ? k.son : 0, simdi + ms)) });
    }

    donuk(id: number, simdi: number): boolean {
        const k = this.kayit.get(id);
        if (!k) return false;
        if (simdi <= k.son) return true;
        this.kayit.delete(id);
        return false;
    }
}

// ---------------------------------------------------------------- ayarlar

const oku = (ad: string): string | null => { try { return localStorage.getItem(ad); } catch { return null; } };
const yaz = (ad: string, v: string): void => { try { localStorage.setItem(ad, v); } catch { /* özel pencere: yalnız bu oturum */ } };
/** Sistemde "hareketi azalt" açıksa ikisinin de ilk değeri sakin olandır. */
const hareketAz = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Ekran sarsıntısı, 0..100. */
export function sarsintiAyari(v?: number): number {
    if (v !== undefined) yaz('oyun.sarsinti', String(Math.max(0, Math.min(100, Math.round(v)))));
    const s = oku('oyun.sarsinti');
    return s === null || !Number.isFinite(Number(s)) ? (hareketAz() ? 0 : 70) : Number(s);
}

let az: boolean | null = null;
/** "Parlamaları azalt": flaşlar dörtte bire iner, ekranı büken dalga oynamaz. */
export function parlamaAz(): boolean {
    return az ??= (oku('oyun.parlama') ?? (hareketAz() ? '1' : '0')) === '1';
}
export function parlamaAzAyarla(v: boolean): void {
    az = v;
    yaz('oyun.parlama', v ? '1' : '0');
}
