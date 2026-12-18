// Parti penceresi (§6, §9): canlı üye listesi, satır menüsü, davetler, ortak işaretler ve açık uçuş.
// `uyeSatirlari` saftır ve DOM'a dokunmaz (Node denetimleri içe alır).

import type { DurumPaketi, OyuncuSatiri, PartiSatiri, PilotSatiri } from '../../../shared/oyun/ag';
import type { Niyet } from '../../../shared/oyun/evren';
import { sistemBul, sistemKodu } from '../../../shared/oyun/galaksi';
import { mesafeYaz } from '../../../shared/oyun/supercruise';
import { yerAdi } from '../adlar';
import type { Ozellik } from './kademe';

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
    private sonHtml = '';

    constructor(private govde: HTMLElement, private bag: PartiBag) {}

    /** Mini/Tab haritasından seçilen pilotun menüsünü açar. */
    sec(id: string | null): void {
        this.acikMenu = id;
        this.sonHtml = '';
    }

    guncelle(d: DurumPaketi, benId: string | null, pilotlar: readonly PilotSatiri[]): void {
        if (!benId) return;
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

        // Gelen parti davetleri
        const davetGelen = istP.map(id => {
            const ad = pilotlar.find(r => r[0] === id)?.[1] ?? id;
            return `<div class="parti-davet"><span><b>${esc(ad)}</b> çağırıyor</span><span class="ara"></span>
                <button class="dugme kucuk-d" data-p-katil="${id}">Katıl</button>
                <button class="dugme ikincil kucuk-d" data-p-red="${id}">Reddet</button></div>`;
        }).join('');

        // Parti üyelerinin haritada gösterdiği yerler
        const isaretHtml = pilotlar.filter(r => r[0] !== benId && r[5] && (partiIds.size === 0 || partiIds.has(r[0]))).map(r => {
            const kod = r[5]!, ad = yerAdi(kod) || sistemBul(kod)?.ad || kod;
            return `<div class="satir kucuk" style="margin-bottom:6px"><span>⚑ <b>${esc(r[1])}</b> gösteriyor: ${esc(ad)}</span><span class="ara"></span><button class="dugme kucuk-d" data-p-isaret="${kod}">Git</button></div>`;
        }).join('');

        // Parti üye satırları
        const uyeHtml = satirlar.map(u => {
            const pSat = ptById.get(u.id)!, yer = pSat[6], dur = pSat[2];
            const gemi = d.g.find(o => o.id === u.id);
            const menuAcik = this.acikMenu === u.id;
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
            return `<div class="parti-uye${dur === 0 ? ' kopuk' : ''}${menuAcik ? ' secili' : ''}" data-p-satir="${u.id}" data-p-lider-mi="${u.lider ? 1 : 0}">
                <div class="satir"><span class="parti-ad">${u.lider ? '★ ' : ''}${esc(u.ad)}</span><span class="ara"></span><span class="kucuk soluk" data-p-dur="${u.id}">${esc(u.durum)}</span></div>
                ${dur === 1 ? `<div class="satir"><div class="cubuk can ince"><i data-p-c="${u.id}" style="width:${u.can}%"></i></div></div>
                    <div class="satir"><div class="cubuk kalkan ince"><i data-p-k="${u.id}" style="width:${u.kalkan}%"></i></div></div>` : ''}
                ${menu}
            </div>`;
        }).join('');

        // Partisiz çevrimiçi pilotlar
        const davetEdebilir = pt.length === 0 || (benLider && pt.length < 5);
        const diger = pilotlar.filter(r => r[0] !== benId && !partiIds.has(r[0]));
        const digerHtml = diger.length ? `<div class="etiket-k" style="margin:8px 0 4px">Çevrimiçi</div>` + diger.map(([id, ad, yer, , pid]) => {
            const davetBtn = davetEdebilir && pid === null
                ? `<button class="dugme kucuk-d ikincil" data-p-davet="${id}">Davet et</button>`
                : pid !== null ? '<span class="kucuk soluk">partide</span>' : '';
            return `<div class="satir kucuk" style="margin-bottom:5px;gap:4px"><span>${esc(ad)}</span><span class="soluk">· ${esc(yerAdi(yer))}</span><span class="ara"></span><button class="dugme ikincil kucuk-d" data-p-incele="${id}">İncele</button>${davetBtn}</div>`;
        }).join('') : '';

        // Alt şerit: Ayrıl, Arkadaş çağır, Açık uçuş
        const acikHtml = this.bag.acik('acikUcus') && benHan && me && pilotlar.length > 1
            ? `<div class="satir kucuk" style="margin-top:8px"><span title="Kara deliklerde açık uçanlar birbirini vurabilir; 1,5 kat maden">Açık uçuş <span class="soluk">· kara deliklerde</span></span><span class="ara"></span><button class="dugme kucuk-d ${me.ac ? 'secili' : 'ikincil'}" data-p-acik="${me.ac ? 0 : 1}">${me.ac ? 'Açık' : 'Kapalı'}</button></div>`
            : '';
        const adresler = this.bag.davetAdresleri();
        const altHtml = `<div class="satir" style="margin-top:8px;gap:6px;flex-wrap:wrap">
            ${pt.length > 0 ? '<button class="dugme ikincil kucuk-d" data-p-ayril>Ayrıl</button>' : ''}
            ${adresler.length ? `<button class="dugme ikincil kucuk-d" data-p-cagir="${adresler[0].url}">Arkadaş çağır</button>` : ''}
        </div>`;

        const html = davetGelen + isaretHtml
            + (uyeHtml || (!diger.length && !davetGelen ? '<div class="soluk kucuk">Tek başınasın. Arkadaşın aynı sunucuya bağlanınca davet edebilirsin.</div>' : ''))
            + digerHtml + acikHtml + altHtml;

        if (html !== this.sonHtml) {
            this.sonHtml = html;
            this.govde.innerHTML = html;
            this.bagla(d);
        }
    }

    private bagla(d: DurumPaketi): void {
        const g = this.govde;
        g.querySelectorAll<HTMLElement>('[data-p-satir]').forEach(el => {
            el.onclick = (e) => {
                if ((e.target as HTMLElement).closest('button')) return;
                const id = el.dataset.pSatir!;
                this.acikMenu = this.acikMenu === id ? null : id;
                this.sonHtml = '';
            };
            el.ondblclick = () => {
                if (el.dataset.pLiderMi !== '1') return;
                const lid = d.g.find(o => o.id === el.dataset.pSatir);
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
                const kod = b.dataset.pIsaret!;
                if (sistemKodu(kod) === d.w.sis) this.bag.yaninaGit(kod, null);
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
