// Pilot seçme ve oluşturma ekranı. Kayıtlar sunucuda, ada bağlı; tarayıcı yalnız burada oynanan adları bilir.

import { adTemizle } from '../../../shared/oyun/ag';
import { adimBul } from '../../../shared/oyun/hikaye';
import type { PilotOzeti } from '../../../shared/oyun/kayit';
import { gemiTanim } from '../../../shared/oyun/parca';
import type { Baglanti } from '../baglanti';

const LISTE = 'oyun.pilotlar', ESKI_AD = 'oyun.ad', OYNANAN = 'oyun.pilot';

const ayni = (a: string, b: string) => a.toLocaleLowerCase('tr') === b.toLocaleLowerCase('tr');

export const adEkle = (liste: string[], ad: string): string[] => [ad, ...liste.filter(a => !ayni(a, ad))];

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

const durumYaz = (p: PilotOzeti) => `${gemiTanim(p.gemi).ad} · ${p.han}`;

/** Ekranı `kok` içine kurar; pilot seçilince ya da oluşturulunca `basla` çağrılır. */
export async function pilotSecKur(kok: HTMLElement, bag: Baglanti, basla: (ad: string) => void): Promise<void> {
    const pilotlar = (await bag.pilotSor(adlar())).filter((p): p is PilotOzeti => !!p);

    const liste = () => {
        kok.innerHTML = `ÇÖKÜŞ<small>PİLOTUNU SEÇ</small><div class="pilot-liste"></div><button class="dugme">Yeni pilot</button>`;
        const l = kok.querySelector('.pilot-liste')!;
        for (const p of pilotlar) {
            const b = document.createElement('button'), a = adimBul(p.hikaye);
            b.className = 'pilot-kart';
            b.innerHTML = '<b></b><span></span><span></span><em></em>';
            const [ad, gemi, hikaye, kredi] = b.children;
            ad.textContent = p.ad;
            gemi.textContent = durumYaz(p);
            hikaye.textContent = `Perde ${a.perde} · ${a.baslik}`;
            kredi.textContent = `${p.kredi.toLocaleString('tr')} Kredi`;
            b.onclick = () => basla(p.ad);
            l.append(b);
        }
        kok.querySelector<HTMLElement>('.dugme')!.onclick = olustur;
        l.querySelector('button')!.focus();
    };

    const olustur = () => {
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
