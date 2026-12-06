// Hangar (GDD §6.3, §11): seferler arası Kovan. Yaraları onar, modül üret,
// yuvalara tak, SEFERE ÇIK. Kayıt sunucuda; burası yalnızca niyet gönderir.
//
// Güç yana büyür (§2.5): her modül tonaj (hız/dönüş) ve güç (reaktör pip'i)
// yer — panel bu bedeli her satırda gösterir.

import { B } from '../../shared/sim/balance';
import { KAYNAK_ADI, type Kaynak } from '../../shared/sim/archetypes';
import {
    DERINLIK_ADI, MODULLER, YARALAR, modul, modulEtkileri, odulCarpani, tonajCarpani, yuvaSayisi,
    zorlukCarpani, type KovanKaydi,
} from '../../shared/sim/meta';
import { DEGISTIRICILER, SOZLESMELER } from '../../shared/sim/sefer';
import type { Hold, Intent, World } from '../../shared/sim/types';

const KAYNAKLAR = Object.keys(KAYNAK_ADI) as Kaynak[];

/** Derinlik → DarkOrbit rütbe ikonu (I → 2, V → 10, X → 20). Yoksa yazı kalır. */
export const rutbe = (d: number) =>
    `<img class="ck-rutbe" src="/assets/do/rutbe/rank_${Math.min(20, d * 2)}.png" onerror="this.remove()">`;

const maliyet = (m: Partial<Hold>) =>
    (Object.entries(m) as [Kaynak, number][]).map(([r, n]) => `${n} ${KAYNAK_ADI[r]}`).join(' + ');

const yeter = (k: KovanKaydi, m: Partial<Hold>) =>
    (Object.entries(m) as [Kaynak, number][]).every(([r, n]) => k.kaynak[r] >= n);

export class Hangar {
    private root!: HTMLElement;
    private son = '';

    init(parent: HTMLElement, gonder: (i: Intent) => void): void {
        this.root = document.createElement('div');
        this.root.className = 'ck-hangar hidden';
        parent.appendChild(this.root);

        // Tek dinleyici: içerik değişince yeniden yazılıyor (postpanel ile aynı).
        this.root.addEventListener('click', (e) => {
            const el = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-act]');
            if (!el || el.disabled) return;
            const [islem, arg] = el.dataset.act!.split(':');
            if (islem === 'onar') gonder({ k: 'hangar', islem: 'onar', i: Number(arg) });
            else if (islem === 'sefer') gonder({ k: 'hangar', islem: 'sefer' });
            else gonder({ k: 'hangar', islem: islem as 'uret' | 'tak' | 'sok' | 'sozlesme', id: arg });
        });
    }

    update(w: World): void {
        const acik = w.phase === 'hangar';
        this.root.classList.toggle('hidden', !acik);
        if (!acik) { this.son = ''; return; }

        const oyuncu = Object.values(w.fighters).filter(f => f.faction === 'crew');
        const anahtar = JSON.stringify([w.meta, oyuncu.map(f => f.name), w.degistirici, w.sozlesme]);
        if (anahtar === this.son) return;
        this.son = anahtar;
        this.root.innerHTML = this.ciz(w.meta, oyuncu.map(f => f.name), w);
    }

    private ciz(k: KovanKaydi, ekip: string[], w: World): string {
        const e = modulEtkileri(k);
        const yuva = yuvaSayisi(k);
        const pip = B.REAKTOR_PIP - e.pipKaybi;
        const n = Math.max(1, ekip.length);
        const yakitVar = k.kaynak.yakit >= B.YAKIT_BEDELI;
        const d = yakitVar ? k.derinlik : Math.max(1, k.derinlik - 1);

        const kaynaklar = KAYNAKLAR.map(r =>
            `<div class="ck-h-kaynak"><small>${KAYNAK_ADI[r].toUpperCase()}</small><b>${k.kaynak[r]}</b></div>`).join('');

        const yaralar = k.yaralar.length
            ? k.yaralar.map((y, i) => {
                const t = YARALAR[y];
                return `<div class="ck-h-satir yara"><div><b>${t.ad}</b><small>${t.etki}</small></div>`
                    + `<button data-act="onar:${i}" ${yeter(k, t.maliyet) ? '' : 'disabled'}>ONAR<i>${maliyet(t.maliyet)}</i></button></div>`;
            }).join('')
            : '<div class="ck-h-bos">Yara yok — Kovan sağlam.</div>';

        const takili = Array.from({ length: yuva }, (_, i) => {
            const m = modul(k.takili[i] ?? '');
            return m
                ? `<div class="ck-h-yuva dolu"><b>${m.ad}</b><small>${m.tonaj} t · ${m.guc} güç</small><button data-act="sok:${m.id}">SÖK</button></div>`
                : '<div class="ck-h-yuva"><small>BOŞ YUVA</small></div>';
        }).join('');

        const bosYuva = k.takili.length < yuva;
        const depo = k.depo.length
            ? k.depo.map(id => {
                const m = modul(id)!;
                const sigar = bosYuva && pip - m.guc >= B.REAKTOR_MIN;
                return `<div class="ck-h-satir"><div><b>${m.ad}</b><small>${m.etki}</small></div>`
                    + `<button data-act="tak:${id}" ${sigar ? '' : 'disabled'} title="${sigar ? '' : bosYuva ? 'Reaktör gücü yetmiyor' : 'Yuva dolu'}">TAK</button></div>`;
            }).join('')
            : '<div class="ck-h-bos">Depo boş — aşağıdan üret.</div>';

        const uretim = MODULLER.map(m =>
            `<div class="ck-h-satir"><div><b>${m.ad}</b><small>${m.etki} · <em>${m.tonaj} t, ${m.guc} güç</em></small></div>`
            + `<button data-act="uret:${m.id}" ${yeter(k, m.maliyet) ? '' : 'disabled'}>ÜRET<i>${maliyet(m.maliyet)}</i></button></div>`).join('');

        // Sistem değiştiricileri (§13.2) ve sözleşme kartları (§13.3).
        const modlar = w.degistirici.map(d =>
            `<div class="ck-h-mod"><b>${DEGISTIRICILER[d].ad}</b><small>${DEGISTIRICILER[d].etki}</small></div>`).join('')
            || '<div class="ck-h-bos">Sakin sistem.</div>';
        const kartlar = w.sozlesme.kartlar.map(t => {
            const s = SOZLESMELER[t];
            return `<button class="ck-h-kart${w.sozlesme.secili === t ? ' secili' : ''}" data-act="sozlesme:${t}">`
                + `<b>${s.ad}</b><span>${s.hedef}</span><i>+%${Math.round(s.bonus * 100)} ganimet</i></button>`;
        }).join('');

        const izNot = k.izler ? ` · <em class="uyari">${k.izler} kalıcı iz (gövde −%${Math.round((1 - 0.97 ** k.izler) * 100)})</em>` : '';

        return `
          <div class="ck-h-ust">
            <h1>HANGAR</h1>
            <div class="ck-h-derinlik">${rutbe(k.derinlik)}<span>DERİNLİK <b>${DERINLIK_ADI[k.derinlik - 1]}</b></span></div>
            <div class="ck-h-kaynaklar">${kaynaklar}</div>
          </div>
          <div class="ck-h-govde">
            <section>
              <h2>KOVAN</h2>
              <div class="ck-h-stat"><span>Maks. gövde</span><b>${Math.round(B.KOVAN_GOVDE * e.govde).toLocaleString('tr-TR')}</b></div>
              <div class="ck-h-stat"><span>Tonaj</span><b>${e.tonaj} t · hız ×${tonajCarpani(e.tonaj).toFixed(2)}</b></div>
              <div class="ck-h-stat"><span>Reaktör</span><b class="${pip <= B.REAKTOR_MIN ? 'uyari' : ''}">${pip} / ${B.REAKTOR_PIP} pip</b></div>
              <div class="ck-h-stat"><span>Seferler</span><b>${k.sefer} · ${k.cikis} çıkış</b></div>
              <h2>YARALAR <small>${k.yaralar.length} / ${B.YARA_MAKS}${izNot}</small></h2>
              ${yaralar}
            </section>
            <section>
              <h2>YUVALAR <small>${k.takili.length} / ${yuva}</small></h2>
              <div class="ck-h-yuvalar">${takili}</div>
              <h2>DEPO</h2>
              ${depo}
            </section>
            <section class="ck-h-uretim">
              <h2>ÜRETİM</h2>
              ${uretim}
            </section>
          </div>
          <div class="ck-h-kosul">
            <section>
              <h2>SİSTEM <small>değiştiriciler</small></h2>
              <div class="ck-h-modlar">${modlar}</div>
            </section>
            <section>
              <h2>SÖZLEŞME <small>birini seç — Kapı’dan çıkarsan ganimete prim</small></h2>
              <div class="ck-h-kartlar">${kartlar}</div>
            </section>
          </div>
          <div class="ck-h-alt">
            <div class="ck-h-ekip"><small>MÜRETTEBAT</small>${ekip.map(a => `<b>${a}</b>`).join('') || '—'}</div>
            <div class="ck-h-sefer">
              <div>SONRAKİ SİSTEM: DERİNLİK <b>${DERINLIK_ADI[d - 1]}</b>
                · düşman ×${zorlukCarpani(n, d).toFixed(2)} · ganimet ×${odulCarpani(n, d).toFixed(2)}</div>
              <div class="${yakitVar ? '' : 'uyari'}">Yakıt bedeli ${B.YAKIT_BEDELI}${yakitVar ? '' : ' — YETMİYOR: sefer bir kademe sığ olacak'}</div>
              <div>Kapı’dan ilk çıkan: ganimet +%${Math.round(B.ONCELIK_PRIMI * 100)} · <b>+2 Derinlik</b></div>
            </div>
            <button class="ck-h-cik" data-act="sefer">SEFERE ÇIK</button>
          </div>`;
    }
}
