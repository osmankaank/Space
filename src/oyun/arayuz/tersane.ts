// Tersane: solda geminin büyük görünüşü (yaptırılmamış bölümler karanlık durur), sağda bölümler. Gövde yoksa önce o seçilir.

import { BOLUMLER, BOLUM_SIRA, bolumEngeli, type Bolum } from '../../../shared/oyun/bolum';
import { HANEDANLAR, HANEDAN_SIRA, type HanedanId } from '../../../shared/oyun/hanedan';
import { HANEDAN_DEGISIM, type Kayit } from '../../../shared/oyun/kayit';
import { MADENLER, MADEN_TURLERI } from '../../../shared/oyun/maden';
import { gemiTanim } from '../../../shared/oyun/parca';
import { hanedanRozeti, sayi } from './gemi';
import { tas } from '../harita/panel';
import { ikon } from './ikonlar';

/** Alttan üste: kokpit gövdenin, silah kolları her şeyin üstünde. */
const KATMAN = ['govde', 'kanat', 'cekirdek', 'bicak', 'top'] as const;
/** Resimlerdeki turuncu boyayı hanedan rengine çevirir. */
const BOYA: Record<HanedanId, number> = { demirkor: 0, ayaz: 178, surgun: 105 };

const govdeResmi = (h: HanedanId | null): string => (h && h !== 'demirkor' ? `govde_${h}` : 'govde');

export function gemiGorunusu(h: HanedanId | null, bolumler: readonly Bolum[], yeni?: string): string {
    return `<div class="ts-gemi"${h && BOYA[h] ? ` style="--boya:${BOYA[h]}deg"` : ''}>${KATMAN.map(k =>
        `<img class="${k === 'cekirdek' || (k === 'govde' ? !!h : bolumler.includes(k)) ? 'var' : 'yok'}${k === yeni ? ' yeni' : ''}${k === 'govde' && h && BOYA[h] ? ' kendi' : ''}" src="/assets/arayuz/gemi/${k === 'govde' ? govdeResmi(h) : k}.webp" alt="">`).join('')}</div>`;
}

export function tersaneHtml(k: Kayit, kredi: number, acik: boolean): string {
    const h = gemiTanim(k.gemi).hanedan, bedel = h ? HANEDAN_DEGISIM : 0;
    const govdeler = HANEDAN_SIRA.map(id => {
        const t = HANEDANLAR[id], gm = gemiTanim(t.gemi), takili = h === id;
        return `<div class="ts-hanedan${takili ? ' takili' : ''}"><img src="/assets/arayuz/gemi/${govdeResmi(id)}.webp" alt=""><div class="ts-hb">
            <div class="satir">${hanedanRozeti(id)}<span class="kucuk soluk">${t.soz}</span><span class="ara"></span>${takili ? '<span class="ts-durum var">Takılı</span>'
                : `<button class="dugme kucuk-d${h ? ' ikincil' : ''}" data-hanedan="${id}" ${!acik || kredi < bedel ? 'disabled' : ''}>${bedel ? `Değiştir · ${sayi(bedel)} Kredi` : 'Bunu al'}</button>`}</div>
            <div class="kucuk">${t.kural}</div>
            <div class="kucuk ts-v"><b>V · ${gm.aktifAd}:</b> ${gm.aktifAciklama}</div></div></div>`;
    }).join('');
    const bolumler = BOLUM_SIRA.map(b => {
        const t = BOLUMLER[b], engel = bolumEngeli({ ...k, kredi }, b), takili = engel === 'Takılı', sira = engel.startsWith('Önce');
        const fiyat = [`<span class="${kredi < t.kredi ? 'kotu' : ''}">${ikon('kredi', 13)}${sayi(t.kredi)}</span>`,
            ...MADEN_TURLERI.filter(m => t.maden[m]).map(m => `<span class="${k.maden[m] < t.maden[m]! ? 'kotu' : ''}" title="${MADENLER[m].ad}">${tas(m, 14)}${sayi(k.maden[m])} / ${t.maden[m]}</span>`)].join('');
        const eksik = MADEN_TURLERI.find(m => k.maden[m] < (t.maden[m] ?? 0));
        return `<div class="ts-bolum${takili ? ' takili' : sira ? ' sirada' : ''}" data-bolum-kart="${b}">
            <div class="satir"><b>${t.ad}</b><span class="kucuk soluk">+${t.kare} yuva</span><span class="ara"></span>
                ${takili ? '<span class="ts-durum var">Takılı</span>' : sira ? `<span class="ts-durum">${engel}</span>`
                : `<button class="dugme kucuk-d" data-bolum="${b}" ${engel || !acik ? `disabled title="${engel}"` : ''}>Yaptır</button>`}</div>
            <div class="kucuk soluk">${t.is}</div>
            ${takili ? '' : `<div class="ts-fiyat">${fiyat}<span class="ara"></span>${eksik && !sira ? `<button class="ts-bul" data-lab-bul="${eksik}">Haritada bul</button>` : ''}</div>`}</div>`;
    }).join('');
    return `<div class="ts">${gemiGorunusu(h, k.bolumler)}<div class="ts-sag gp-tersane">
        ${h ? `${bolumler}<div class="etiket-k">Gövde</div>${govdeler}` : `<div class="etiket-k">Bir gövde seç, ilki bedava</div>${govdeler}<div class="etiket-k">Sonraki bölümler</div>${bolumler}`}</div></div>`;
}
