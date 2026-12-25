// İkmal kapsülü: seviye atlayınca gelir, üç parçadan biri seçilir. Uçuşu durdurmaz; kavgada, telsizde ve haritada kapanıp bekler.

import { TURLER, parcaAdi, type Nadirlik } from '../../../shared/oyun/parca';
import type { Kayit } from '../../../shared/oyun/kayit';
import { kapsulIcerigi } from '../../../shared/oyun/seviye';
import { ses } from '../ses';
import { centik } from './gemi';
import { ikon } from './ikonlar';

const SINIF_AD = { silah: 'Silah', govde: 'Gemi parçası', destek: 'Destek' } as const;

export class KapsulPaneli {
    private el = document.createElement('div');
    private cizili = '';
    private ertele = 0;
    private seviye = 0;

    constructor(kok: HTMLElement, private sec: (i: number) => void) {
        this.el.className = 'kapsul';
        this.el.hidden = true;
        kok.appendChild(this.el);
        this.el.addEventListener('click', e => {
            const b = (e.target as HTMLElement).closest<HTMLElement>('[data-kapsul],[data-sonra]');
            if (b?.dataset.kapsul) this.al(Number(b.dataset.kapsul));
            else if (b) this.kapat();
        });
    }

    get acik(): boolean { return !this.el.hidden; }

    kapat(): void { this.ertele = performance.now() + 90_000; this.el.hidden = true; }
    ac(): void { this.ertele = 0; }

    private al(i: number): void {
        const kart = this.el.querySelector(`[data-kapsul="${i}"]`);
        if (!kart || this.el.classList.contains('alindi')) return;
        kart.classList.add('secildi');
        this.el.classList.add('alindi');
        ses.cal('ganimet');
        setTimeout(() => this.sec(i), 260);
    }

    guncelle(k: Kayit | undefined, uygun: boolean): void {
        const sv = k?.kapsul[0];
        if (!k || !sv || !uygun || performance.now() < this.ertele) { this.el.hidden = true; return; }
        const anahtar = `${k.ad}|${sv}|${k.kapsul.length}`;
        if (anahtar !== this.cizili) {
            this.cizili = anahtar;
            this.el.classList.remove('alindi');
            this.el.innerHTML = `<div class="kapsul-bas"><b>İKMAL KAPSÜLÜ</b><span>${sv}. seviye${k.kapsul.length > 1 ? ` · ${k.kapsul.length - 1} kapsül daha var` : ''}</span><button class="kapsul-sonra" data-sonra>Sonra</button></div>
                <div class="kapsul-kartlar">${kapsulIcerigi(k.ad, sv).map((p, i) => {
                    const t = TURLER[p.tur], var_ = k.parcalar.filter(q => q.tur === p.tur && q.n === p.n).length;
                    return `<button class="kapsul-kart n${p.n}" data-kapsul="${i}">${ikon(p.tur, 34)}<span class="kapsul-ad"><b>${parcaAdi(p)}</b><small>${SINIF_AD[t.sinif]}</small>${centik(p.n as Nadirlik)}</span>
                        <span class="kapsul-ac">${t.aciklama}</span>${var_ ? `<em>${var_ >= 2 ? 'Üçüncüsü: birleşir' : 'Sende bir tane var'}</em>` : ''}</button>`;
                }).join('')}</div>`;
        }
        if (this.el.hidden) {
            this.el.hidden = false;
            if (this.seviye !== sv) ses.cal('kilit');
        }
        this.seviye = sv;
    }
}
