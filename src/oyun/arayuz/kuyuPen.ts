// Kör Kuyu'nun yazısı: üstte üç hanedanın puanı ve süre, ortada geri sayım ve son kart. İstasyondaki giriş sayfası da burada.

import type { DurumPaketi } from '../../../shared/oyun/ag';
import { HANEDANLAR, HANEDAN_SIRA } from '../../../shared/oyun/hanedan';
import type { Kayit } from '../../../shared/oyun/kayit';
import { KUYU } from '../../../shared/oyun/kuyu';
import { gemiTanim } from '../../../shared/oyun/parca';
import { tas } from '../harita/panel';
import { hanedanRozeti } from './gemi';

const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
const sure = (t: number) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;

export function kuyuHtml(k: Kayit, aranan: boolean): string {
    const h = gemiTanim(k.gemi).hanedan, i = k.istatistik;
    return `<div class="ky-giris">
        <div class="ky-bas"><h3>KÖR KUYU</h3><p>Kara deliğin önünde üç hanedan. Kuyu Öz külçesi fırlatır; külçeyi al, kendi kapına götür. İlk ${KUYU.HEDEF} külçeyi toplayan hanedan kazanır.</p></div>
        <div class="ky-kural"><div><b>4'e 4'e 4</b><span>Boş yerlere kaptanlar girer, maç hemen başlar.</span></div>
            <div><b>Külçe ağırdır</b><span>En çok üç tane taşırsın, her biri gemini yavaşlatır.</span></div>
            <div><b>Kaybın yok</b><span>Düşersen yalnız külçeyi bırakır, altı saniye sonra kapında doğarsın.</span></div></div>
        <div class="ky-alt"><span>${h ? `${hanedanRozeti(h)} için uçarsın` : 'Gövden yok: en boş takıma girersin'}</span><span class="soluk kucuk">Ödül: Kredi, ${tas('kobalt', 13)} Kobalt, ${tas('oniks', 13)} Oniks${i.kuyu ? ` · ${i.kuyu} maç, ${i.kuyuGalip ?? 0} galibiyet` : ''}</span><span class="ara"></span>
            <button class="dugme ky-gir" data-kuyu="gir" ${aranan ? 'disabled title="Önce cezanı öde"' : ''}>Maça gir</button></div></div>`;
}

export class KuyuPaneli {
    private el = document.createElement('div');
    private html = '';

    constructor(kok: HTMLElement, private cik: () => void) {
        this.el.className = 'ky-panel';
        this.el.hidden = true;
        kok.appendChild(this.el);
        this.el.addEventListener('click', e => { if ((e.target as HTMLElement).closest('[data-ky-cik]')) this.cik(); });
    }

    guncelle(d: DurumPaketi, benId: string | null): void {
        const k = d.ky;
        this.el.hidden = !k;
        document.body.classList.toggle('kuyuda', !!k);
        if (!k) { this.html = ''; return; }
        const ben = k.o.find(o => o[0] === benId), takim = ben?.[1] ?? -1;
        const satir = HANEDAN_SIRA.map((h, i) => `<div class="ky-takim${i === takim ? ' benim' : ''}" style="--c:${hex(HANEDANLAR[h].renk)}"><b>${k.p[i]}</b><span>${HANEDANLAR[h].ad}</span><i style="width:${Math.min(100, k.p[i] / KUYU.HEDEF * 100)}%"></i></div>`).join('');
        const orta = k.f === 'geri' ? `<div class="ky-orta"><small>${takim >= 0 ? HANEDANLAR[HANEDAN_SIRA[takim]].ad.toLocaleUpperCase('tr') : ''}</small><strong>${k.t}</strong><p>Külçeyi al, kapına götür</p></div>`
            : k.f === 'bitti' ? this.son(d, k, takim, benId) : '';
        const html = `<div class="ky-ust">${satir}<div class="ky-sure">${k.f === 'mac' ? sure(k.t) : '–'}</div><button class="ky-cik" data-ky-cik title="Maçtan ayrıl">Ayrıl</button></div>
            ${ben?.[2] ? `<div class="ky-yuk">${'<i></i>'.repeat(ben[2])}<span>${ben[2] === KUYU.TASI ? 'Dolusun: kapına götür' : 'Kapına götür'}</span></div>` : ''}${orta}`;
        if (html !== this.html) this.el.innerHTML = this.html = html;
    }

    private son(d: DurumPaketi, k: NonNullable<DurumPaketi['ky']>, takim: number, benId: string | null): string {
        const sirali = [...k.o].sort((a, b) => b[3] * 2 + b[4] - a[3] * 2 - a[4]), sen = sirali.findIndex(o => o[0] === benId), l = sen > 5 ? [...sirali.slice(0, 5), sirali[sen]] : sirali.slice(0, 6), ad = (id: string) => d.g.find(g => g.id === id)?.ad ?? id.replace(/^k:/, '');
        return `<div class="ky-orta ky-son"><small>${k.w === -1 ? 'BERABERE' : `${HANEDANLAR[HANEDAN_SIRA[k.w!]].ad.toLocaleUpperCase('tr')} KAZANDI`}</small><strong>${k.w === takim ? 'Kuyu sizin' : k.w === -1 ? 'Kuyu kimsenin' : 'Bu sefer olmadı'}</strong>
            <table>${l.map(o => `<tr${o[0] === benId ? ' class="sen"' : ''} style="--c:${hex(HANEDANLAR[HANEDAN_SIRA[o[1]]].renk)}"><td>${ad(o[0]).replace(/[&<>"]/g, '')}</td><td>${o[3]} külçe</td><td>${o[4]} düşürme</td></tr>`).join('')}</table><p>İstasyona dönüş ${k.t} sn</p></div>`;
    }
}
