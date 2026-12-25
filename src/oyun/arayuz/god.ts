// GOD penceresi: sunucu izin verirse açılır (F2). Bölümler katlanır; komut satırı aynı komutları elle yazdırır (evren.ts god()).

import { BOLUMLER, BOLUM_SIRA } from '../../../shared/oyun/bolum';
import { DUSMUS_ILK, HANLAR } from '../../../shared/oyun/galaksi';
import { EKLER, EK_SIRA } from '../../../shared/oyun/ekler';
import { ESSIZLER, TURLER, type TurId } from '../../../shared/oyun/parca';
import { HALKALAR, type HalkaTur } from '../../../shared/oyun/halka';
import { HANEDANLAR, HANEDAN_SIRA } from '../../../shared/oyun/hanedan';
import { ADIMLAR, HIKAYE_YERLERI, PERDELER } from '../../../shared/oyun/hikaye';
import type { DurumPaketi } from '../../../shared/oyun/ag';
import { DUSMAN_ADI } from '../adlar';

const NADIR = ['Gri', 'Yeşil', 'Mavi', 'Mor', 'Turuncu'];
/** Çağrılabilen muhafızlar; Hikâyedekiler gemi gövdesiyle gelir. */
const MUHAFIZLAR = ['Ninurta', 'Erra', 'Teşup', 'Enkidu', 'Namtar', 'Nergal', 'Adapa', 'Anzu', 'Labarna'];
/** Bir karşılaşma, hikâye ya da istasyon olmadan da gidilebilen yıldızlar. */
const YILDIZLAR = [...new Set([...Object.values(HIKAYE_YERLERI).map(y => y.sistem), ...ADIMLAR.map(a => a.yer.split('/')[0])])].filter(k => k && !HANLAR.some(h => h.kod === k) && /-/.test(k));

type Secenek = readonly [deger: string, ad: string];
const sec = (id: string, l: readonly Secenek[]) => `<select data-s="${id}">${l.map(([d, ad]) => `<option value="${d}">${ad}</option>`).join('')}</select>`;
/** `{ad}` o adlı seçimin değeriyle dolar. */
const d = (komut: string, ad: string, ek = '') => `<button type="button" class="dugme ikincil kucuk-d" data-k="${komut}"${ek}>${ad}</button>`;
const satir = (...l: string[]) => `<div class="god-satir">${l.join('')}</div>`;
const bolum = (ad: string, ic: string, acik = false) => `<details${acik ? ' open' : ''}><summary>${ad}</summary>${ic}</details>`;

export function godHtml(): string {
    const dusman = (Object.entries(DUSMAN_ADI) as Secenek[]).filter(([t]) => !['boss', 'kristal', 'pilot'].includes(t));
    const ek = EK_SIRA.map(e => [e, EKLER[e].ad] as const);
    const parca = (Object.keys(TURLER) as TurId[]).map(t => [t, TURLER[t].ad] as const);
    return `<button type="button" class="dugme god-hepsi" data-k="hepsi">Oyundaki her şeyi aç</button>
        <div class="god-not">Bütün özellikler, harita, istasyonlar, gövde ve bölümler, parçalar, Halkalar, 30. seviye, Kredi ve maden</div>
        ${satir(d('olumsuz', 'Ölümsüz', ' data-bit="1"'), d('hiz', 'Hız ×3', ' data-bit="2"'), d('sonsuz', 'Sonsuz Öz', ' data-bit="4"'), d('@uzak', 'Uzak kamera'), d('@gizle', 'Arayüzü gizle'))}
        ${bolum('Savaş', satir(sec('dusman', dusman), sec('adet', [['1', '1'], ['5', '5'], ['20', '20'], ['100', '100'], ['300', '300']]), d('dusman {dusman} {adet}', 'Çağır'))
            + satir(sec('muhafiz', MUHAFIZLAR.map(m => [m, m])), d('muhafiz {muhafiz}', 'Muhafızı çağır'))
            + satir(sec('ek1', ek), sec('ek2', [['', '—'], ...ek]), d('ek {ek1} {ek2}', 'Lider çağır'))
            + satir(d('oldur', 'Hepsini öldür'), d('gec', 'Bölgeyi temizle'), d('sarj', 'Silahları doldur'), d('kaybet', 'Gemim düşsün')), true)}
        ${bolum('Yolculuk', satir(sec('yildiz', [...HANLAR.map((h, i) => [h.kod, `${h.ad}${i >= DUSMUS_ILK ? ' (düşmüş)' : ''}`] as const), ...YILDIZLAR.map(k => [k, k] as const)]), d('git {yildiz}', 'Git'))
            + satir('<select data-s="yer"></select>', d('isinla {yer}', 'Işınlan')) + satir(d('gorev', 'Görevin olduğu yere götür')))}
        ${bolum('Gemi', satir(d('gemi 1', 'Çekirdek'), ...HANEDAN_SIRA.map(h => d(`gemi ${HANEDANLAR[h].gemi}`, HANEDANLAR[h].ad)))
            + satir(...BOLUM_SIRA.map(b => d(`bolum ${b}`, BOLUMLER[b].ad)), d('bolum hepsi', 'Hepsi'))
            + satir('<input type="number" min="1" max="200" value="10" data-s="seviye" aria-label="Seviye">', d('seviye {seviye}', 'Seviyeyi ayarla'), d('seviye', 'Bir seviye atla'), d('kapsul', 'İkmal kapsülü')))}
        ${bolum('Eşya', satir(sec('parca', parca), sec('nadir', NADIR.map((ad, i) => [String(i), ad] as const)), d('parca {parca} {nadir}', 'Ver'))
            + satir(sec('essiz', Object.values(ESSIZLER).map(q => [q.id, q.ad] as const)), d('essiz {essiz}', 'Eşsizi ver'))
            + satir(sec('halka', (Object.keys(HALKALAR) as HalkaTur[]).map(h => [h, HALKALAR[h].ad] as const)), d('halka {halka}', 'Halkayı tak'))
            + satir(d('kredi 15000', '+15.000 Kredi'), d('kredi 1000000', '+1.000.000 Kredi'), d('maden hepsi 50', '+50 maden'), d('yakit 200', 'Öz dolu'), d('yakit 0', 'Öz 0'), d('lanetli', 'Kararsız parçalar')))}
        ${bolum('Hikâye', satir(`<select data-s="adim">${Object.entries(PERDELER).map(([n, p]) => `<optgroup label="${n}. perde · ${p.ad}">${ADIMLAR.filter(a => a.perde === Number(n)).map(a => `<option value="${a.kod}">${a.baslik}</option>`).join('')}</optgroup>`).join('')}</select>`, d('adim {adim}', 'Bu adıma geç'))
            + satir(d('gorev', 'Adımın yerine götür'), d('kararsil', 'Kararları sil')))}
        ${bolum('Dünya', satir(d('zaman 30', '30 dakika ileri'), d('kaptan', 'Kaptan çağır'), d('harita', 'Haritayı aç ya da kapat')))}
        ${bolum('Kayıt', satir(d('sifirla', 'Kaydı sıfırla', ' data-onay="Emin misin? Her şey silinir"')))}
        <input class="god-komut" placeholder="komut: parca lazer 4 · git Hatun Han · isinla Sultanhanı/2" data-girdi>
        <div class="olcum" data-olcum></div>`;
}

export interface GodBag {
    komut(k: string, a: string[]): void;
    uzakKamera(): boolean;
    gizle(): void;
}

/** Düğmeleri ve seçimleri bağlar. */
export function godBagla(el: HTMLElement, b: GodBag): void {
    const calistir = (s: string) => { const [k, ...a] = s.trim().split(/\s+/); if (k) b.komut(k, a); };
    el.addEventListener('click', e => {
        const t = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-k]');
        if (!t) return;
        if (t.dataset.onay && !t.dataset.emin) { t.dataset.emin = t.textContent!; t.textContent = t.dataset.onay; setTimeout(() => { t.textContent = t.dataset.emin!; delete t.dataset.emin; }, 4_000); return; }
        const k = t.dataset.k!;
        if (k === '@uzak') { t.classList.toggle('acik', b.uzakKamera()); return; }
        if (k === '@gizle') { b.gizle(); return; }
        calistir(k.replace(/\{(\w+)\}/g, (_, ad: string) => el.querySelector<HTMLSelectElement>(`[data-s="${ad}"]`)?.value ?? ''));
    });
    const g = el.querySelector<HTMLInputElement>('[data-girdi]')!;
    el.addEventListener('keydown', e => { if (e.target === g && e.key === 'Enter') { calistir(g.value); g.value = ''; } if (e.target instanceof HTMLInputElement) e.stopPropagation(); });
}

/** Açık anahtarlar yanar, "Işınlan" listesi bulunduğun sisteme göre dolar. */
export function godTazele(el: HTMLElement, p: Pick<DurumPaketi, 'poi' | 'gx'>): void {
    for (const t of el.querySelectorAll<HTMLElement>('[data-bit]')) t.classList.toggle('acik', ((p.gx.gd ?? 0) & Number(t.dataset.bit)) !== 0);
    const yer = el.querySelector<HTMLSelectElement>('[data-s="yer"]')!, imza = p.poi.map(q => q.kod).join();
    if (yer.dataset.imza === imza || document.activeElement === yer) return;
    yer.dataset.imza = imza;
    yer.replaceChildren(...p.poi.map(q => new Option(q.ad, q.kod)));
}
