// Parti penceresi (§6, §9, taslak-1-ucus.jpg): kalıcı satır DOM'u (titreme yok), canlı can/kalkan çubukları,
// tek tık satır menüsü, davetler, ortak işaretler ve açık uçuş. `uyeSatirlari` saftır (Node denetimi DOM'suz çalışır).

import type { DurumPaketi, PartiSatiri, PilotSatiri } from '../../../shared/oyun/ag';
import type { Niyet } from '../../../shared/oyun/evren';
import { sistemBul, sistemKodu } from '../../../shared/oyun/galaksi';
import { mesafeYaz } from '../../../shared/oyun/supercruise';
import { yerAdi } from '../adlar';
import type { Ozellik } from './kademe';
import { ikonSvg } from './yerIkon';

export interface UyeSatiri {
    id: string;
    ad: string;
    lider: boolean;
    durum: string;
    can: number;
    kalkan: number;
    /** Başka sistemdeyse o yıldızın kodu; aynı sistemde ya da çevrimdışıysa null. */
    git: string | null;
}

/** Parti satırlarını (ben hariç) ekrana hazır biçime çevirir. */
export function uyeSatirlari(
    pt: readonly PartiSatiri[],
    benId: string,
    ben: { x: number; z: number; sis: string },
): UyeSatiri[] {
    const out: UyeSatiri[] = [];
    for (let i = 0; i < pt.length; i++) {
        const [id, ad, dur, can, kalkan, sis, , x, z] = pt[i];
        if (id === benId) continue;
        const ayni = sis === ben.sis;
        const u = ayni ? mesafeYaz(Math.hypot(x - ben.x, z - ben.z)) : sis;
        const durum = dur === 0 ? 'çevrimdışı'
            : dur === 3 ? `yolda: ${sis}`
            : dur === 2 ? `düştü · ${u}`
            : u;
        const git = dur === 0 || ayni ? null : sis;
        out.push({ id, ad, lider: i === 0, durum, can, kalkan, git });
    }
    return out;
}

export interface PartiBag {
    niyet(n: Niyet): void;
    acik(o: Ozellik): boolean;
    yaninaGit(yer: string, sistemKod: string | null): void;
    haritaAc(sisKod: string): void;
    davetAdresleri(): { ad: string; url: string }[];
    yedekHalkaId(): string | null;
}

export class PartiPenceresi {
    private acikMenu: string | null = null;
    /** Yalnız yapı (üyeler, açık menü, davetler, düğme koşulları) değişince DOM kurulur; sayı/çubuk yerinde yamalanır. */
    private sonYapi = '';
    private sonVeri: DurumPaketi | null = null;

    constructor(private govde: HTMLElement, private bag: PartiBag) {}

    /** Mini/Tab haritasından seçilen pilotun menüsünü açar. */
    sec(id: string | null): void {
        this.acikMenu = id;
        this.sonYapi = '';
    }

    guncelle(d: DurumPaketi, benId: string | null, pilotlar: readonly PilotSatiri[]): void {
        if (!benId) return;
        this.sonVeri = d;
        const me = d.g.find(o => o.id === benId);
        const pt = d.gx.pt ?? [];
        const benLider = pt.length > 0 && pt[0][0] === benId;
        const partiIds = new Set(pt.map(q => q[0]));
        const satirlar = uyeSatirlari(pt, benId, { x: me?.x ?? 0, z: me?.z ?? 0, sis: d.w.sis });
        const ptById = new Map(pt.map(q => [q[0], q]));
        const benHan = d.gx.hn === 1;
        const istT = d.gx.ist?.takas ?? [];
        const istD = d.gx.ist?.duello ?? [];
        const istP = d.gx.ist?.parti ?? [];
        const yedekH = this.bag.yedekHalkaId();
        const diger = pilotlar.filter(r => r[0] !== benId && !partiIds.has(r[0]));
        const isaretler = pilotlar.filter(r => r[0] !== benId && r[5] && (partiIds.size === 0 || partiIds.has(r[0])));

        // Yapısal imza: mesafe/can/kalkan değişimleri buraya GİRMEZ (sıfır titreme, tıklama kaybolmaz)
        const uyeImza = satirlar.map(u => {
            const pSat = ptById.get(u.id)!, dur = pSat[2], g = d.g.find(o => o.id === u.id);
            const tAc = !!(g && this.bag.acik('takas') && benHan && g.hn === 1);
            const dAc = !!(g && this.bag.acik('duello') && !benHan && g.hn !== 1 && !d.gx.du && !g.olu && me && Math.hypot(g.x - me.x, g.z - me.z) < 3_000);
            return `${u.id}:${u.lider ? 1 : 0}:${dur}:${u.git ?? ''}:${this.acikMenu === u.id ? 1 : 0}:${tAc ? (istT.includes(u.id) ? 2 : 1) : 0}:${dAc ? (istD.includes(u.id) ? 2 : 1) : 0}:${g && yedekH ? 1 : 0}`;
        }).join('|');
        const digerImza = diger.map(r => `${r[0]}:${r[2]}:${r[4] ?? ''}`).join('|');
        const isaretImza = isaretler.map(r => `${r[0]}:${r[5]}`).join('|');
        const acikUcusG = this.bag.acik('acikUcus') && benHan && !!me && pilotlar.length > 1;
        const yapi = `${benLider ? 1 : 0};${pt.length};${uyeImza};${istP.join()};${digerImza};${isaretImza};${acikUcusG ? (me?.ac ? 2 : 1) : 0}`;

        if (yapi !== this.sonYapi) {
            this.sonYapi = yapi;
            this.kur(d, me, pt, benLider, satirlar, ptById, benHan, istT, istD, istP, yedekH, diger, isaretler, acikUcusG, pilotlar);
        }

        // Canlı değerleri yerinde güncelle (sıfır reflow / sıfır DOM yeniden kurulumu)
        for (const u of satirlar) {
            const durEl = this.govde.querySelector<HTMLElement>(`[data-p-dur="${u.id}"]`);
            if (durEl && durEl.textContent !== u.durum) durEl.textContent = u.durum;
            const cEl = this.govde.querySelector<HTMLElement>(`[data-p-c="${u.id}"]`);
            if (cEl) cEl.style.width = `${u.can}%`;
            const kEl = this.govde.querySelector<HTMLElement>(`[data-p-k="${u.id}"]`);
            if (kEl) kEl.style.width = `${u.kalkan}%`;
            const gBtn = this.govde.querySelector<HTMLElement>(`[data-p-git="${u.id}"]`);
            const pSat = ptById.get(u.id);
            if (gBtn && pSat) { gBtn.dataset.yer = pSat[6]; gBtn.dataset.sis = u.git ?? ''; }
        }
    }

    private kur(
        d: DurumPaketi,
        me: DurumPaketi['g'][number] | undefined,
        pt: readonly PartiSatiri[],
        benLider: boolean,
        satirlar: readonly UyeSatiri[],
        ptById: Map<string, PartiSatiri>,
        benHan: boolean,
        istT: readonly string[],
        istD: readonly string[],
        istP: readonly string[],
        yedekH: string | null,
        diger: readonly PilotSatiri[],
        isaretler: readonly PilotSatiri[],
        acikUcusG: boolean,
        pilotlar: readonly PilotSatiri[],
    ): void {
        const davetGelen = istP.map(id => {
            const ad = pilotlar.find(r => r[0] === id)?.[1] ?? id;
            return `<div class="parti-davet"><span><b>${esc(ad)}</b> çağırıyor</span><span class="ara"></span>
                <button class="dugme kucuk-d" data-p-katil="${id}">Katıl</button>
                <button class="dugme ikincil kucuk-d" data-p-red="${id}">Reddet</button></div>`;
        }).join('');

        const isaretHtml = isaretler.map(r => {
            const kod = r[5]!, ad = yerAdi(kod) || sistemBul(kod)?.ad || kod;
            return `<div class="parti-isaret"><span>⚑ <b>${esc(r[1])}</b> · ${esc(ad)}</span><span class="ara"></span><button class="dugme kucuk-d" data-p-isaret="${kod}">Git</button></div>`;
        }).join('');

        const uyeHtml = satirlar.map(u => {
            const pSat = ptById.get(u.id)!, yer = pSat[6], dur = pSat[2];
            const gemi = d.g.find(o => o.id === u.id);
            const menuAcik = this.acikMenu === u.id || istT.includes(u.id) || istD.includes(u.id);   // gelen istek satırın içinde saklı kalmasın
            let menu = '';
            if (menuAcik) {
                const tuslar: string[] = [];
                if (dur !== 0) tuslar.push(`<button class="dugme ikincil kucuk-d" data-p-git="${u.id}" data-yer="${yer}" data-sis="${u.git ?? ''}">Yanına git</button>`);
                if (dur !== 0) tuslar.push(`<button class="dugme ikincil kucuk-d" data-p-incele="${u.id}">İncele</button>`);
                if (gemi && this.bag.acik('takas') && benHan && gemi.hn === 1) {
                    tuslar.push(`<button class="dugme kucuk-d ${istT.includes(u.id) ? 'istek' : 'ikincil'}" data-p-takas="${u.id}">${istT.includes(u.id) ? 'Takası kabul et' : 'Takas'}</button>`);
                }
                if (gemi && this.bag.acik('duello') && !benHan && gemi.hn !== 1 && !d.gx.du && !gemi.olu && me && Math.hypot(gemi.x - me.x, gemi.z - me.z) < 3_000) {
                    tuslar.push(`<button class="dugme kucuk-d ${istD.includes(u.id) ? 'istek' : 'ikincil'}" data-p-duello="${u.id}">${istD.includes(u.id) ? 'Düelloyu kabul et' : 'Düello'}</button>`);
                }
                if (gemi && yedekH) tuslar.push(`<button class="dugme ikincil kucuk-d" data-p-halka="${u.id}" data-hid="${yedekH}">Halka aktar</button>`);
                if (benLider && dur !== 0) tuslar.push(`<button class="dugme ikincil kucuk-d" data-p-lider="${u.id}">Lider yap</button>`);
                if (benLider) tuslar.push(`<button class="dugme ikincil kucuk-d" data-p-at="${u.id}">Partiden at</button>`);
                menu = `<div class="parti-menu">${tuslar.join('')}</div>`;
            }
            const ok = ikonSvg('parti', 11, dur === 0 ? '#7b8a9c' : dur === 2 ? '#ff6b7a' : '#7dffb0');
            return `<div class="parti-uye${dur === 0 ? ' kopuk' : dur === 2 ? ' dustu' : ''}${menuAcik ? ' secili' : ''}" data-p-satir="${u.id}" data-p-lider-mi="${u.lider ? 1 : 0}" title="${u.lider ? 'Tık: menü · Çift tık: liderin hedefini seç' : 'Tık: menü'}">
                <div class="parti-ust">${ok}<span class="parti-ad">${esc(u.ad)}</span>${u.lider ? '<span class="parti-lider">lider</span>' : ''}<span class="ara"></span><span class="parti-dur" data-p-dur="${u.id}">${esc(u.durum)}</span></div>
                <div class="parti-barlar"><div class="cubuk can ince"><i data-p-c="${u.id}" style="width:${dur === 1 ? u.can : 0}%"></i></div><div class="cubuk kalkan ince"><i data-p-k="${u.id}" style="width:${dur === 1 ? u.kalkan : 0}%"></i></div></div>
                ${menu}
            </div>`;
        }).join('');

        const davetEdebilir = pt.length === 0 || (benLider && pt.length < 5);
        const digerHtml = diger.length ? `<div class="etiket-k" style="margin:8px 0 4px">Çevrimiçi</div>` + diger.map(([id, ad, yer, , pid]) => {
            const davetBtn = davetEdebilir && pid === null
                ? `<button class="dugme kucuk-d ikincil" data-p-davet="${id}">Davet et</button>`
                : pid !== null ? '<span class="kucuk soluk">partide</span>' : '';
            return `<div class="satir kucuk parti-cevr" style="margin-bottom:4px;gap:4px"><span>${esc(ad)}</span><span class="soluk">· ${esc(yerAdi(yer))}</span><span class="ara"></span><button class="dugme ikincil kucuk-d" data-p-incele="${id}">İncele</button>${davetBtn}</div>`;
        }).join('') : '';

        const acikHtml = acikUcusG && me
            ? `<div class="satir kucuk" style="margin-top:8px"><span title="Kara deliklerde açık uçanlar birbirini vurabilir; 1,5 kat maden">Açık uçuş <span class="soluk">· kara delik</span></span><span class="ara"></span><button class="dugme kucuk-d ${me.ac ? 'secili' : 'ikincil'}" data-p-acik="${me.ac ? 0 : 1}">${me.ac ? 'Açık' : 'Kapalı'}</button></div>`
            : '';
        const adresler = this.bag.davetAdresleri();
        const altHtml = `<div class="satir parti-alt">
            ${pt.length > 0 ? '<button class="dugme ikincil kucuk-d" data-p-ayril>Ayrıl</button>' : ''}
            ${adresler.length ? `<button class="dugme ikincil kucuk-d" data-p-cagir="${adresler[0].url}">Arkadaş çağır</button>` : ''}
        </div>`;

        this.govde.innerHTML = davetGelen + isaretHtml
            + (uyeHtml || (!diger.length && !davetGelen ? '<div class="soluk kucuk">Tek başınasın. Arkadaşın aynı sunucuya bağlanınca davet edebilirsin.</div>' : ''))
            + digerHtml + acikHtml + altHtml;
        this.bagla();
    }

    private bagla(): void {
        const g = this.govde;
        g.querySelectorAll<HTMLElement>('[data-p-satir]').forEach(el => {
            el.onclick = (e) => {
                if ((e.target as HTMLElement).closest('button')) return;
                const id = el.dataset.pSatir!;
                this.acikMenu = this.acikMenu === id ? null : id;
                this.sonYapi = '';
            };
            el.ondblclick = () => {
                if (el.dataset.pLiderMi !== '1') return;
                const lid = this.sonVeri?.g.find(o => o.id === el.dataset.pSatir);
                if (lid && lid.k !== null) this.bag.niyet({ t: 'kilit', id: lid.k });
            };
        });
        g.querySelectorAll<HTMLElement>('[data-p-katil]').forEach(b => { b.onclick = () => this.bag.niyet({ t: 'parti', is: 'davet', id: b.dataset.pKatil! }); });
        g.querySelectorAll<HTMLElement>('[data-p-red]').forEach(b => { b.onclick = () => this.bag.niyet({ t: 'parti', is: 'red', id: b.dataset.pRed! }); });
        g.querySelectorAll<HTMLElement>('[data-p-davet]').forEach(b => { b.onclick = () => { this.bag.niyet({ t: 'parti', is: 'davet', id: b.dataset.pDavet! }); b.textContent = 'Davet edildi'; }; });
        g.querySelectorAll<HTMLElement>('[data-p-lider]').forEach(b => { b.onclick = () => this.bag.niyet({ t: 'parti', is: 'lider', id: b.dataset.pLider! }); });
        g.querySelectorAll<HTMLElement>('[data-p-at]').forEach(b => { b.onclick = () => this.bag.niyet({ t: 'parti', is: 'at', id: b.dataset.pAt! }); });
        g.querySelector<HTMLElement>('[data-p-ayril]')?.addEventListener('click', () => this.bag.niyet({ t: 'parti', is: 'ayril' }));
        g.querySelectorAll<HTMLElement>('[data-p-incele]').forEach(b => { b.onclick = () => this.bag.niyet({ t: 'incele', hedefId: b.dataset.pIncele! }); });
        g.querySelectorAll<HTMLElement>('[data-p-takas]').forEach(b => { b.onclick = () => { this.bag.niyet({ t: 'takas', is: 'iste', id: b.dataset.pTakas! }); b.textContent = 'İstendi'; }; });
        g.querySelectorAll<HTMLElement>('[data-p-duello]').forEach(b => { b.onclick = () => { this.bag.niyet({ t: 'duello', id: b.dataset.pDuello! }); b.textContent = 'İstendi'; }; });
        g.querySelectorAll<HTMLElement>('[data-p-halka]').forEach(b => { b.onclick = () => this.bag.niyet({ t: 'halkaAktar', hedefId: b.dataset.pHalka!, halkaId: b.dataset.hid! }); });
        g.querySelectorAll<HTMLElement>('[data-p-git]').forEach(b => { b.onclick = () => this.bag.yaninaGit(b.dataset.yer!, b.dataset.sis || null); });
        g.querySelectorAll<HTMLElement>('[data-p-isaret]').forEach(b => {
            b.onclick = () => {
                const kod = b.dataset.pIsaret!, sis = this.sonVeri?.w.sis;
                if (sis && sistemKodu(kod) === sis) this.bag.yaninaGit(kod, null);
                else this.bag.haritaAc(sistemKodu(kod));
            };
        });
        g.querySelector<HTMLElement>('[data-p-acik]')?.addEventListener('click', e => this.bag.niyet({ t: 'acikUcus', ac: (e.currentTarget as HTMLElement).dataset.pAcik === '1' }));
        g.querySelector<HTMLElement>('[data-p-cagir]')?.addEventListener('click', async e => {
            const b = e.currentTarget as HTMLElement;
            await navigator.clipboard?.writeText(b.dataset.pCagir!).then(() => { b.textContent = 'Adres kopyalandı'; }, () => {});
        });
    }
}

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
