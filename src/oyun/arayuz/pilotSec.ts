// Pilot seçme, oluşturma ve silme ekranı. Kayıtlar sunucuda, ada bağlı; tarayıcı yalnız burada oynanan adları bilir.

import { adTemizle } from '../../../shared/oyun/ag';
import { sistemBul } from '../../../shared/oyun/galaksi';
import { adimBul } from '../../../shared/oyun/hikaye';
import type { PilotOzeti } from '../../../shared/oyun/kayit';
import { gemiTanim } from '../../../shared/oyun/parca';
import type { Baglanti } from '../baglanti';

const LISTE = 'oyun.pilotlar', ESKI_AD = 'oyun.ad', OYNANAN = 'oyun.pilot';

const ayni = (a: string, b: string) => a.toLocaleLowerCase('tr') === b.toLocaleLowerCase('tr');

export const adEkle = (liste: string[], ad: string): string[] => [ad, ...liste.filter(a => !ayni(a, ad))];

export const adCikar = (liste: string[], ad: string): string[] => liste.filter(a => !ayni(a, ad));

/** `eski`: tek pilotlu sürümün adı. */
export function adOku(ham: string | null, eski: string | null): string[] {
    let l: unknown;
    try { l = JSON.parse(ham ?? '[]'); } catch { /* bozuk liste: boş */ }
    const adlar = Array.isArray(l) ? l.filter((a): a is string => typeof a === 'string') : [];
    return eski ? adEkle(adlar, eski) : adlar;
}

const adlar = () => adOku(localStorage.getItem(LISTE), localStorage.getItem(ESKI_AD));

/** Bu sekmede oynanan pilot: sayfa yenilenince ekran sorulmadan sürer. */
export const oynanan = () => sessionStorage.getItem(OYNANAN);

export function oynananYaz(ad: string): void {
    localStorage.setItem(LISTE, JSON.stringify(adEkle(adlar(), ad)));
    localStorage.removeItem(ESKI_AD);
    sessionStorage.setItem(OYNANAN, ad);
}

export function pilotDegistir(): void {
    sessionStorage.removeItem(OYNANAN);
    location.reload();
}

function pilotYerelTemizle(ad: string): void {
    const kalan = adCikar(adlar(), ad);
    localStorage.setItem(LISTE, JSON.stringify(kalan));
    const eski = localStorage.getItem(ESKI_AD);
    if (eski && ayni(eski, ad)) localStorage.removeItem(ESKI_AD);
    const kucuk = ad.toLocaleLowerCase('tr');
    for (const k of [
        `oyun.hikaye.${ad}`, `oyun.hikaye.${kucuk}`,
        `oyun.yerimi.${kucuk}`, `oyun.egitim.ogrenilen.${kucuk}`,
        `oyun.yeni.${kucuk}`, `oyun.anahtar.${kucuk}`,
    ]) localStorage.removeItem(k);
    const simdi = sessionStorage.getItem(OYNANAN);
    if (simdi && ayni(simdi, ad)) sessionStorage.removeItem(OYNANAN);
}

const durumYaz = (p: PilotOzeti) => `${gemiTanim(p.gemi).ad} · ${sistemBul(p.han)?.ad ?? p.han}`;

const SIL_IKON = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>';

/** Ekranı `kok` içine kurar; pilot seçilince ya da oluşturulunca `basla` çağrılır. */
export async function pilotSecKur(kok: HTMLElement, bag: Baglanti, basla: (ad: string) => void): Promise<void> {
    let pilotlar = (await bag.pilotSor(adlar())).filter((p): p is PilotOzeti => !!p);
    let silOnay: string | null = null;
    let hata = '';

    const liste = () => {
        if (!pilotlar.length) { olustur(); return; }
        kok.innerHTML = `ÇÖKÜŞ<small>PİLOTUNU SEÇ</small><div class="pilot-liste"></div><div class="pilot-uyari" role="status"></div><button class="dugme" data-yeni>Yeni pilot</button>`;
        const l = kok.querySelector('.pilot-liste')!;
        const uyari = kok.querySelector('.pilot-uyari')!;
        if (hata) uyari.textContent = hata;
        for (const p of pilotlar) {
            const satir = document.createElement('div');
            satir.className = 'pilot-satir';
            if (silOnay && ayni(silOnay, p.ad)) {
                satir.classList.add('onayda');
                const metin = document.createElement('span');
                metin.className = 'pilot-sil-metin';
                metin.textContent = `${p.ad} kalıcı olarak silinsin mi?`;
                const evet = document.createElement('button');
                evet.type = 'button';
                evet.className = 'dugme kucuk-d tehlike-btn';
                evet.dataset.silOnay = p.ad;
                evet.textContent = 'Sil';
                const hayir = document.createElement('button');
                hayir.type = 'button';
                hayir.className = 'dugme ikincil kucuk-d';
                hayir.textContent = 'Vazgeç';
                hayir.onclick = () => { silOnay = null; hata = ''; liste(); };
                evet.onclick = async () => {
                    evet.disabled = hayir.disabled = true;
                    const res = await bag.pilotSil(p.ad);
                    if (res.ok) {
                        pilotYerelTemizle(p.ad);
                        pilotlar = pilotlar.filter(q => !ayni(q.ad, p.ad));
                        silOnay = null;
                        hata = '';
                        liste();
                    } else {
                        silOnay = null;
                        hata = res.neden ?? 'Pilot silinemedi.';
                        liste();
                    }
                };
                satir.append(metin, evet, hayir);
            } else {
                const b = document.createElement('button'), a = adimBul(p.hikaye);
                b.type = 'button';
                b.className = 'pilot-kart';
                b.innerHTML = '<b></b><span></span><span></span><em></em>';
                const [ad, gemi, hikaye, kredi] = b.children;
                ad.textContent = p.ad;
                gemi.textContent = durumYaz(p);
                hikaye.textContent = `Perde ${a.perde} · ${a.baslik}`;
                kredi.textContent = `${p.kredi.toLocaleString('tr')} Kredi`;
                b.onclick = () => basla(p.ad);

                const sil = document.createElement('button');
                sil.type = 'button';
                sil.className = 'pilot-sil';
                sil.dataset.sil = p.ad;
                sil.title = 'Pilotu sil';
                sil.setAttribute('aria-label', `${p.ad} pilotunu sil`);
                sil.innerHTML = SIL_IKON;
                sil.onclick = (e) => {
                    e.stopPropagation();
                    silOnay = p.ad;
                    hata = '';
                    liste();
                };
                satir.append(b, sil);
            }
            l.append(satir);
        }
        kok.querySelector<HTMLElement>('[data-yeni]')!.onclick = olustur;
        l.querySelector<HTMLButtonElement>('button')?.focus();
    };

    const olustur = () => {
        silOnay = null;
        hata = '';
        kok.innerHTML = `ÇÖKÜŞ<small>YENİ PİLOT</small>
            <form><input maxlength="16" placeholder="ad" aria-label="Pilot adı" autocomplete="off">
                <div class="pilot-uyari" role="status"></div>
                <div class="pilot-dugmeler">${pilotlar.length ? '<button type="button" class="dugme ikincil">Geri</button>' : ''}<button class="dugme" data-basla>Başla</button></div></form>`;
        const input = kok.querySelector('input')!, uyari = kok.querySelector('.pilot-uyari')!;
        const dugme = kok.querySelector<HTMLButtonElement>('[data-basla]')!;
        kok.querySelector<HTMLElement>('.ikincil')?.addEventListener('click', liste);
        input.oninput = () => uyari.replaceChildren();
        kok.querySelector('form')!.onsubmit = async (e) => {
            e.preventDefault();
            const ad = adTemizle(input.value);
            if (!ad) { input.focus(); return; }
            dugme.disabled = input.disabled = true;
            const [var_] = await bag.pilotSor([ad]);
            if (!var_) { basla(ad); return; }
            // Ad dolu: üstüne yazılmaz. Başka tarayıcıdan gelen kendi pilotunu buradan açar.
            dugme.disabled = input.disabled = false;
            const ac = document.createElement('button');
            ac.type = 'button';
            ac.className = 'dugme ikincil kucuk-d';
            ac.textContent = 'Onu aç';
            ac.onclick = () => basla(var_.ad);
            uyari.replaceChildren(`${var_.ad} adında bir pilot var: ${durumYaz(var_)} `, ac);
            input.focus();
        };
        input.focus();
    };

    if (pilotlar.length) liste(); else olustur();
}
