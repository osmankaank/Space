// Haritanın panelleri: sağda seçili sistem, üstte arama, solda süzgeç rayı, altta rota şeridi. Yalnız yazı üretir;
// neyin seçili olduğu ve tıklamanın ne yaptığı harita.ts'te.

import { HALKALAR } from '../../../shared/oyun/halka';
import { acikHan, sistemUret, uzaklik, type Sistem } from '../../../shared/oyun/galaksi';
import { MADENLER, MADEN_TURLERI, type MadenTur } from '../../../shared/oyun/maden';
import { YILDIZLAR } from '../../../shared/oyun/sistem';
import { acikBolge } from '../../../shared/oyun/duello';
import { ATLAS_MADEN } from '../../../shared/oyun/gorev';
import { KIMLIK, sistemMadeni } from '../../../shared/oyun/yildiz';
import type { Suzgec } from './ara';
import { TEHLIKE_HEX, yildizRengi } from './galaksiKatman';
import type { PanelVerisi } from './panelVerisi';

const sayi = (v: number) => Math.round(v).toLocaleString('tr-TR');
const esc = (m: string) => m.replace(/[&<>"]/g, '');
const nokta = (n: number, en: number, renk: string) => `<b style="color:${renk}">${'●'.repeat(n)}</b><s>${'●'.repeat(en - n)}</s>`;

/** Madenin taşı: her yerde aynı kesim, kendi renginde. */
export const tas = (m: MadenTur, boy = 14): string => {
    const c = MADENLER[m].renk;
    return `<svg class="tas" width="${boy}" height="${boy}" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12,2 20,9 16.5,21 7.5,21 4,9" fill="${c}" fill-opacity=".28" stroke="${c}" stroke-width="1.7" stroke-linejoin="round"/><path d="M4 9h16M12 2l-3.5 7 3.5 12 3.5-12z" fill="none" stroke="${c}" stroke-width="1.1" stroke-opacity=".8"/></svg>`;
};
/** Damar zenginliği, maden renginde. */
const zenginlikTasi = (s: Sistem): string => { const m = sistemMadeni(s); return `<u style="color:${MADENLER[m.tur].renk}">${'◆'.repeat(m.zengin)}</u>`; };

export interface RayDugmesi { ad: string; renk: string; ic: string; f: Suzgec | 'tehlike' | 'kesif' }
/** Süzgeç rayı: önce sık kullanılanlar; yedi maden tek düğmenin altında. */
export const RAY: RayDugmesi[] = [
    { ad: 'Keşfettiklerim', renk: '#9fe8ff', ic: '✧', f: 'kesif' },
    { ad: 'Sinyaller', renk: '#ffd36b', ic: '◎', f: { tur: 'sinyal' } },
    { ad: 'Görev', renk: '#ffb347', ic: '◈', f: { tur: 'gorev' } },
    { ad: 'Arkadaşlar', renk: '#7dffb0', ic: '☺', f: { tur: 'arkadas' } },
    { ad: 'Yer imleri', renk: '#ffffff', ic: '☆', f: { tur: 'yerimi' } },
    { ad: 'Tehlike renkleri', renk: '#ff9a2e', ic: '▲', f: 'tehlike' },
    ...MADEN_TURLERI.map((m): RayDugmesi => ({ ad: `${MADENLER[m].ad} · ${YILDIZLAR.find(y => KIMLIK[y.kind].maden === m)!.ad}`, renk: MADENLER[m].renk, ic: tas(m, 20), f: { tur: 'maden', maden: m } })),
];

export interface PanelEk {
    /** İçine girdim mi; girilmeyenin yalnız dışarıdan görüneni yazar. */
    bilinir: boolean;
    sinyal: { ad: string; soz: string; dk: number } | null; gorev: { ad: string; hedef: string } | null;
    /** Bu sınıf daha önce tarandı mı. */
    atlas: boolean;
    /** Arkadaşlara gösteriyor muyum. */
    isaretli: boolean; buradami: boolean; yerImi: boolean; ilkGoren: string | null; rotaYazi: string;
    /** Bu istasyona sefer (Kredi); gidilemiyorsa null. */
    sefer: number | null; duzey: 'galaksi' | 'sistem'; galaksiVar?: boolean }

export function panelHtml(s: Sistem, v: PanelVerisi, d: PanelEk): string {
    const renk = yildizRengi(s.yildiz), m = MADENLER[v.maden], g = sistemUret(s);
    const govde = (boy: number, bg: string, ad: string) => `<span class="hr-gz" title="${ad}" style="width:${boy}px;height:${boy}px;background:${bg}"></span>`;
    const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
    return `<div class="hr-bas"><div class="hr-yildiz" style="--c:${renk}"></div><div><h2>${v.ad}</h2><div class="soluk">${v.sinif} · ${v.yer}</div></div>
            <button class="hr-imi${d.yerImi ? ' a' : ''}" data-is="imi" title="Yer imi" aria-label="Yer imi">${d.yerImi ? '★' : '☆'}</button></div>
        ${d.bilinir ? `<div class="hr-soz" style="color:${renk}">${v.soz}</div>` : ''}
        <div class="hr-uc"><div><label>Tehlike</label>${nokta(v.tehlike, 5, TEHLIKE_HEX[v.tehlike - 1])}</div><div><label>Ganimet</label>${d.bilinir ? nokta(v.ganimet, 3, '#ffd36b') : '<b class="duz">?</b>'}</div>
            <div><label>Uzaklık</label>${d.buradami ? '<b class="duz">Buradasın</b>' : `<b class="duz">${sayi(v.uzak)}</b> <small class="soluk">ışık yılı</small>`}</div></div>
        ${d.bilinir ? `<div class="hr-kutu" style="--c:${m.renk}">${tas(v.maden, 32)}<div><b>${m.ad}</b> <span class="hr-d">${'◆'.repeat(v.zengin)}<s>${'◆'.repeat(3 - v.zengin)}</s></span><div class="soluk">${m.is}</div></div></div>` : `<div class="hr-bos"><b>Keşfedilmedi</b><span>İçinde ne olduğunu görmek için oraya sıçra. ${v.sinif} ışığında ${m.ad} izi var.</span></div>`}
        ${acikBolge(s) ? '<div class="hr-kutu" style="--c:#ff5a5a"><span class="hr-ic">◇</span><div><b>Açık bölge</b><div class="soluk">Açık uçanlar burada birbirini vurabilir; vuran, yolda bulunan madenin yarısını alır.</div></div></div>' : ''}
        ${d.gorev ? `<div class="hr-kutu" style="--c:#ffb347"><span class="hr-ic">◈</span><div><b>${d.gorev.ad}</b><div class="soluk">${d.gorev.hedef}</div></div></div>` : ''}
        ${d.sinyal ? `<div class="hr-kutu" style="--c:#ffd36b"><span class="hr-ic">◎</span><div><b>${d.sinyal.ad}</b> <span class="hr-d">${d.sinyal.dk} dk</span><div class="soluk">${d.sinyal.soz}</div></div></div>` : ''}
        ${d.atlas ? '' : `<div class="hr-atlas">İlk tarama: +${ATLAS_MADEN} ${m.ad}</div>`}
        ${v.burada.length ? `<div class="hr-pilotlar">${v.burada.map(a => `<span>${esc(a)}</span>`).join('')}</div>` : ''}
        ${d.bilinir ? `<h3>Burada ne var</h3><ul>${v.karsilasma.map(k => `<li class="${k.bitti ? 'bitti' : ''}">${k.ad}${k.bitti ? ' ✓' : ''}</li>`).join('')}</ul>
        <h3>Düşmanlar</h3><div class="hr-hap">${v.dusman.map(a => `<span>${a}</span>`).join('')}${v.ek.map(a => `<span class="ek">${a}</span>`).join('')}</div>
        <h3>Bölge muhafızı</h3><div><b style="color:var(--n4)">${v.muhafiz}</b></div><div class="soluk">${v.essiz.join(' · ')}</div>
        <h3>Gök cisimleri <small>${v.gezegen} gezegen · ${v.ay} ay · ${v.kusak} kuşak</small></h3>
        <div class="hr-gzl">${govde(20, `${renk};box-shadow:0 0 10px ${renk}`, v.sinif)}${g.planets.map(p => `<i></i>${govde(8 + (p.radius - 1100) / 180, `radial-gradient(circle at 32% 30%, ${hex(p.renk)}, ${hex(p.renk2)} 70%)`, p.ad)}`).join('')}</div>` : ''}
        ${d.ilkGoren ? `<div class="soluk hr-ilk">İlk gören: ${esc(d.ilkGoren)}</div>` : ''}
        <div class="hr-dugmeler">${d.buradami ? '' : `<button class="dugme" data-is="rota">${d.rotaYazi}</button>`}${d.sefer === null ? '' : `<button class="dugme" data-is="sefer" title="Doğrudan istasyona, Öz yakmadan">Sefer · ${sayi(d.sefer)} Kredi</button>`}<button class="dugme ikincil${d.isaretli ? ' a' : ''}" data-is="isaretle" title="Partinin haritasında görünür">${d.isaretli ? 'Gösterimi kaldır' : 'Partiye göster'}</button>${(d.bilinir || d.duzey === 'sistem') && (d.duzey === 'galaksi' || d.galaksiVar !== false) ? `<button class="dugme ikincil" data-is="duzey">${d.duzey === 'galaksi' ? 'Sisteme bak' : 'Galaksiye dön'}</button>` : ''}</div>`;
}

export const sonucHtml = (l: readonly { s: Sistem; uzak: number }[], secili: number, sicrama: (s: Sistem) => number | null, bilinir: (s: Sistem) => boolean = () => true): string =>
    l.map(({ s, uzak }, i) => {
        const n = sicrama(s);
        return `<button data-kod="${s.kod}" class="${i === secili ? 'a' : ''}"><span class="hr-dd">${bilinir(s) ? zenginlikTasi(s) : ""}</span>${s.ad}<em>${n === null ? '' : `${n} durak · `}${sayi(uzak)} ışık yılı</em></button>`;
    }).join('') || '<div class="soluk">Bulunamadı</div>';

/** Yol üstünde ne aranıyor: düğmenin anahtarı, adı, kaç durağa yerleşti. */
export interface YolArama { anahtar: string; ad: string; acik: boolean; say: number }

export interface RotaBilgi {
    burada: Sistem | null;
    rota: readonly Sistem[] | null;
    hedef: Sistem | null;
    hesap: { gerek: number; yeter: number; depo: number; kap: number } | null;
    hazirlik: string | null;
    aramalar: readonly YolArama[];
    sinyalli: (s: Sistem) => boolean;
}

const TUSLAR = '<span class="soluk hr-tuslar">W A S D kaydır · Q E döndür · Z X yakınlaş · Boşluk burası / bütün galaksi</span>';

export function rotaHtml(d: RotaBilgi): string {
    if (d.hazirlik) return `<div class="hr-ust"><span>Sıçramaya hazırlanıyor: <b class="vurgu">${d.hazirlik}</b></span><span class="ara"></span><button class="dugme" data-is="sicra">Kes <kbd>J</kbd></button></div>`;
    if (!d.hedef || !d.burada) return `<div class="hr-ust"><span class="soluk">Bir yıldıza ya da istasyona tıkla.</span><span class="ara"></span>${TUSLAR}</div>`;
    if (!d.rota || !d.hesap) return `<div class="hr-ust"><span><b>${d.hedef.ad}</b> <span class="soluk">· bu Halkayla buraya yol yok</span></span><span class="ara"></span><button class="dugme ikincil" data-is="birak">Bırak</button></div>`;
    const r = d.rota, h = d.hesap, uzun = r.length > 11, parca = uzun ? [...r.slice(1, 8), null, ...r.slice(-2)] : r.slice(1), yetmez = h.yeter < r.length - 1;
    const durak = (s: Sistem) => `<em>›</em><button class="hr-dur${r.indexOf(s) > h.yeter ? ' yok' : ''}" data-kod="${s.kod}"><i style="background:${yildizRengi(s.yildiz)}"></i>${acikBolge(s) ? '<span style="color:#ff5a5a" title="Açık bölge">◇</span>' : ''}${s.han ? `<b>${s.ad}</b>` : s.ad}${zenginlikTasi(s)}${d.sinyalli(s) ? '<u style="color:#ffd36b">◎</u>' : ''}</button>`;
    const aramalar = r.length > 2 && d.aramalar.length
        ? `<span class="soluk">Yol üstünde ara: ${d.aramalar.map(a => `<button class="hr-cip${a.acik ? ' a' : ''}" data-ara="${a.anahtar}">${a.ad}${a.acik ? ` · ${a.say} durak` : ''}</button>`).join('')}</span>` : '';
    return `<div class="hr-ust"><b class="vurgu">${d.burada.ad}</b>${parca.map(s => (s ? durak(s) : `<em>› ${r.length - 10} durak</em>`)).join('')}<span class="ara"></span>
            <button class="dugme ikincil" data-is="birak">Bırak</button><button class="dugme" data-is="sicra" ${h.yeter ? '' : 'disabled title="Öz yetmiyor"'}>Sıçra <kbd>J</kbd></button></div>
        <div class="hr-alt"><span><b>${r.length - 1}</b> durak, tek yolculuk</span><span${yetmez ? ' class="uyari-k"' : ''}>Öz <b>${h.gerek}</b> · depoda ${Math.floor(h.depo)}${yetmez ? `, ${h.yeter} durağa yeter` : ''}</span>${yetmez && h.gerek > h.kap ? `<span class="uyari-k">${h.kap < HALKALAR.derin.kap && h.gerek <= HALKALAR.derin.kap ? `Halkan ${h.kap} Öz taşıyor. İstasyondan Derin Keşif Halkası al, ${HALKALAR.derin.kap} taşır` : 'Yoldaki istasyonlarda dura dura git'}</span>` : ''}${aramalar}<span class="ara"></span>${TUSLAR}</div>`;
}

/** Sistem düzeyinde alt şerit: uçuş hedefi. */
export function ucusHtml(s: Sistem, burada: Sistem | null, hedef: string | null, isaretli = false): string {
    if (s.kod !== burada?.kod) return `<div class="hr-ust"><span class="soluk">${burada ? `Buradan ${sayi(uzaklik(s, burada))} ışık yılı uzakta. ` : ''}Karşılaşmaların yeri oraya varınca belli olur.</span></div>`;
    return hedef
        ? `<div class="hr-ust"><span>Hedef: <b style="color:#7dffb0">${esc(hedef)}</b></span><span class="ara"></span><button class="dugme ikincil${isaretli ? ' a' : ''}" data-is="isaretle-yer">${isaretli ? 'Gösterimi kaldır' : 'Partiye göster'}</button><button class="dugme ikincil" data-is="ucus-birak">Bırak</button><button class="dugme" data-is="uc">Rota Çiz &amp; Uç</button></div>`
        : '<div class="hr-ust"><span class="soluk">Bir gezegene, aya ya da sinyale tıkla: hedef olur.</span></div>';
}
