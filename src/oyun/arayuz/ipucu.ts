// Tuş ipucu: yalnız açılışta, yalnız oyuncu takılırsa, yaptığı işin yanında tek tuş ve tek fiil.
// Başka öğretici metin yok.

/** Bu kadar sn boş kalan takılmış sayılır. */
const TAKILDI = 2.5;

export interface IpucuDurum {
    adim: string;
    /** İş yapmadan geçen sn (Takilma). */
    gecen: number;
    /** İstenen işi şu an yapıyor. */
    yapti: boolean;
    /** Hedef seçili ve menzilde. */
    menzilde: boolean;
    /** Gemi penceresi açık. */
    pencere?: boolean;
}

export function ipucuSec(d: IpucuDurum): { tus: string; is: string } | null {
    if (d.gecen < TAKILDI || d.yapti) return null;
    switch (d.adim) {
        case 'uyanis': case 'enkaz': return { tus: 'Sol tık', is: 'uç' };
        case 'bagla': return { tus: d.pencere ? 'Sürükle' : 'G', is: 'parçayı silahın yanına bırak' };
        case 'temas': return d.menzilde ? { tus: 'Boşluk', is: 'ateş' } : { tus: 'Sol tık', is: 'seç' };
        case 'isik': return { tus: 'Shift', is: 'hızlan' };
        default: return null;
    }
}

/** Boş geçen süre: iş yapılınca ya da adım değişince sıfırlanır. */
export class Takilma {
    private kod = '';
    private sn = 0;

    adim(dt: number, kod: string, yapti: boolean): number {
        this.sn = yapti || kod !== this.kod ? 0 : this.sn + dt;
        this.kod = kod;
        return this.sn;
    }
}
