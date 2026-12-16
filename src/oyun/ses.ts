// Oyunun ses cephesi: olay adlarını ses tablosundaki adlara bağlar (src/ses/). `yer` verilirse ses oradan duyulur.

import { SesMotoru } from '../ses/motor';

type Yer = { x: number; z: number };

class Ses extends SesMotoru {
    lazer(yer?: Yer): void { this.cal('lazer', yer); }
    roket(yer?: Yer): void { this.cal('roket', yer); }
    yildirim(yer?: Yer): void { this.cal('yildirim', yer); }
    sok(yer?: Yer): void { this.cal('sok', yer); }
    patlama(boy: 'kucuk' | 'elit' | 'boss', yer?: Yer): void { this.cal(`patlama_${boy}`, yer); }
    kritik(yer?: Yer): void { this.cal('kritik', yer); }
    kredi(): void { this.cal('kredi'); }
    tarama(): void { this.cal('tarama'); }
    ftlGiris(): void { this.cal('ftl_giris'); }
    ftlCikis(): void { this.cal('ftl_cikis'); }
    sicrama(faz: 'sarj' | 'giris' | 'cikis'): void { this.cal(faz === 'sarj' ? 'sicrama_sarj' : faz === 'giris' ? 'sicrama_kirilma' : 'sicrama_varis'); }
    kontrat(): void { this.cal('kilit'); this.cal('parca_tak'); }

    /** Değerli parça düştü: renk ne kadar nadirse o kadar dolgun; Eşsiz ve Mühür'de bir de derin vuruş. */
    ganimet(n: number, bayrak: number, yer?: Yer): void {
        this.cal('ganimet', yer, bayrak > 0 ? 1.2 : n >= 4 ? 1 : 0.75);
        if (bayrak > 0) this.cal('sok', yer, 0.5);
    }

    /** Tezgâh: kalibre, yenile, ayrıştır, mühürle. */
    ocak(tur: 'bile' | 'dov' | 'sok' | 'muhur'): void {
        this.cal(tur === 'bile' ? 'parca_don' : tur === 'sok' ? 'parca_al' : 'parca_tak');
        if (tur === 'muhur') this.cal('sok', undefined, 0.7);
    }
}

export const ses = new Ses();
