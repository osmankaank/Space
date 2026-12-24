// Haritada seçilen hedef ve oraya rota. Saf: yeri ve Halkayı sorar, ekrana dokunmaz.

import { durakSec, rota, rotaYakiti, sistemBul, type Sistem } from '../../../shared/oyun/galaksi';

export interface HalkaBilgi {
    dolu: number;
    kap: number;
    /** Bir sıçramanın menzili; aşırı yüklüyse yalnız ilk sıçrama `ilk` kadar. */
    menzil: number;
    ilk?: number;
}

export class RotaDurumu {
    hedef: Sistem | null = null;
    /** Bulunduğum yer dahil; yol yoksa null. */
    rota: Sistem[] | null = null;
    private uygun: ((s: Sistem) => boolean) | null = null;
    private yer: string | null = null;
    private menzil = '';
    private imza = '';

    constructor(private burasi: () => string | null, private halka: () => HalkaBilgi | null) {}

    /** null: hedefi bırak. Yeni hedefte durak seçimi sıfırlanır. */
    sec(s: Sistem | null): void {
        this.uygun = null;
        this.hedef = s && s.kod !== this.burasi() ? s : null;
        this.hesapla();
        this.imza = this.imzala();
    }

    /** Yer, menzil ya da yakıt değiştiyse true: sıçrayınca ilerler, yoldan çıkınca yeniden çizilir. */
    guncelle(): boolean {
        const yer = this.burasi(), h = this.halka(), menzil = `${h?.menzil}/${h?.ilk}`;
        if (yer !== this.yer || menzil !== this.menzil) {
            if (this.hedef?.kod === yer) { this.hedef = null; this.rota = null; }
            else if (this.rota?.some(s => s.kod === yer) && menzil === this.menzil) this.rota.splice(0, this.rota.findIndex(s => s.kod === yer));
            else this.hesapla();
            this.yer = yer;
            this.menzil = menzil;
        }
        const imza = this.imzala();
        if (imza === this.imza) return false;
        this.imza = imza;
        return true;
    }

    siradaki(): Sistem | null {
        return this.rota?.[1] ?? null;
    }

    /** Tek yolculukta geçilecek duraklar: deponun yettiği yere kadar. */
    gidilecek(): Sistem[] {
        return (this.rota ?? []).slice(1, 1 + (this.hesap()?.yeter ?? 0));
    }

    /** Toplam yakıt ve deponun kaç sıçramaya yettiği. */
    hesap(): { gerek: number; yeter: number; depo: number; kap: number } | null {
        const h = this.halka();
        if (!h || !this.rota || this.rota.length < 2) return null;
        return { ...rotaYakiti(this.rota, h.dolu, h.kap), depo: h.dolu, kap: h.kap };
    }

    /** Ara durakları `uygun` yıldızlarla değiştirir (sıçrama sayısı aynı); null düz rotaya döner. Uygun durak sayısını verir. */
    yolUstu(uygun: ((s: Sistem) => boolean) | null): number {
        this.uygun = uygun;
        this.hesapla();
        this.imza = this.imzala();
        return uygun ? (this.rota ?? []).slice(1, -1).filter(uygun).length : 0;
    }

    private hesapla(): void {
        const b = sistemBul(this.burasi() ?? ''), h = this.halka();
        this.yer = this.burasi();
        this.menzil = `${h?.menzil}/${h?.ilk}`;
        const r = this.hedef && b && h ? rota(b, this.hedef, h.menzil, h.ilk ?? h.menzil) : null;
        this.rota = r && this.uygun && h ? durakSec(r, this.uygun, h.menzil) : r;
    }

    private imzala(): string {
        const h = this.hesap();
        return `${this.hedef?.kod}|${this.rota?.map(s => s.kod).join()}|${h?.yeter}`;
    }
}
