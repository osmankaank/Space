// Oyunun pencereleri (§8, §9). Her biri yüzen bir Pencere'nin içini doldurur.
// Sık değişen sayılar ve çubuklar doğrudan güncellenir; iskelet yalnızca
// yapısı değişince yeniden kurulur (düğmeler titremesin).

import { DUSMAN_BAYRAK, type BenPaketi, type DurumPaketi, type Gx, type IncelePaketi, type OyuncuSatiri } from '../../../shared/oyun/ag';
import { BIYOM_ADI } from '../../../shared/oyun/biyom';
import { SICRAMA_HAZIRLIK, type Niyet } from '../../../shared/oyun/evren';
import { GK, HANLAR, rota, sistemBul, sistemKodu, uzaklik, yakitBedeli, type Sistem } from '../../../shared/oyun/galaksi';
import { ESKI_ADIMLAR, PERDE_ADI, adimBul } from '../../../shared/oyun/hikaye';
import { MAX_AKTIF_KONTRAT } from '../../../shared/oyun/kontrat';
import { ASIRI_ONIKS, MADENLER, MADEN_TURLERI, type MadenKesesi } from '../../../shared/oyun/maden';
import { SISTEM_YARICAPI } from '../../../shared/oyun/sistem';
import { SC } from '../../../shared/oyun/supercruise';
import type { Tavan } from '../../../shared/oyun/ucus';
import { D, seviyeCan } from '../../../shared/oyun/denge';
import {
    BIRLESTIRME_BEDELI, ESSIZLER, NADIRLIK, TURLER,
    gemiTanim, parcaAdi, satisFiyati, type Nadirlik, type Parca, type SilahYapi, type TurId,
} from '../../../shared/oyun/parca';
import { URETICILER, tersane } from '../../../shared/oyun/uretici';
import { sistemMadeni } from '../../../shared/oyun/yildiz';
import { DUSMAN_ADI, dusmanBasligi, yerAdi } from '../adlar';
import { ekCoz } from '../../../shared/oyun/ekler';
import { anahtarOku, type Baglanti } from '../baglanti';
import type { Istemci } from '../istemci';
import { ses } from '../ses';
import { sceneManager } from '../../rendering/SceneManager';
import { parlamaAz, parlamaAzAyarla, sarsintiAyari } from '../../vfx/sarsinti';
import { efektYogunlukAyarla, efektYogunlukGetir } from '../patlamaVfx';
import { Harita } from '../harita/harita';
import { Laboratuvar } from './laboratuvar';
import { TakasPenceresi } from './takasPen';
import { acikBolge } from '../../../shared/oyun/duello';
import { HALKALAR } from '../../../shared/oyun/halka';
import { VarisKarti, varisSatirlari } from './varis';
import { GOREVLER, type Gorev } from '../../../shared/oyun/gorev';
import { SINYALLER, sistemSinyali } from '../../../shared/oyun/sinyal';
import { yildizRengi } from '../harita/galaksiKatman';
import { tas } from '../harita/panel';
import { GemiPenceresi, centik, gemiSiluetSvg, izgaraOnizlemeSvg, parcaKarti, parcaSirala, scrollKoru, silahOzeti, ureticiRozeti, ureticiSirasi } from './gemi';
import { HikayeAni } from './hikayeAni';
import { HizBari } from './hizBari';
import { EtkilesimCubugu, OlaySeridi, etkilesim, gorevSatirlari, olaySeridi } from './baglam';
import { BECERI, BECERI_SIRA, KISAYOL, sema, semaYaz, tusListesi, type Sema } from '../kontroller';
import { OZELLIK_ADI, SARI_OZELLIKLER, acikMi, hikayeHedefCoz, ozellikGorulmemisEkle, pencereIzinleri, yeniAcilan, yeniOzellikOku, yeniOzellikYaz, type Ozellik } from './kademe';
import { pilotDegistir } from './pilotSec';
import { Telsiz } from './telsiz';
import { ikon } from './ikonlar';
import type { Pencere, PencereYoneticisi } from './pencere';
import { Radar, cerceveSec, type Cerceve, type RadarIcerik } from './radar';
import { PartiPenceresi } from './partiPen';
import { ikonSvg, poiIkonu } from './yerIkon';

export interface Baglam {
    bag: Baglanti;
    ist: Istemci;
    yon: PencereYoneticisi;
    niyet(n: Niyet): void;
    /** Boşluk: saldırıyı aç/kes (hedef seçili kalır). */
    bosluk(): void;
    /** Q-R (1-4): o kutudaki silahı ateşle; ateşlemezse nedenini söyler. */
    beceri(i: number): void;
    git(x: number, z: number): void;
    /** C: kendiliğinden hızlanır, seçili yere döner, varınca kapanır. */
    seyir(ac: boolean): void;
    /** Tahmin edilen kendi konumum. */
    benimKonum(): {
        x: number; z: number; yon?: number; hiz?: number; gaz?: number; cekim?: number;
    } | null;
    /** Hız tavanı ve onu tutan gök cisminin rengi. */
    tavan(): { tavan: Tavan; renk: string | null };
    olcum(): { fps: number; gpu: number; cagri: number; ucgen: number };
    /** Dünya konumunun ekran-uzayı yönü (derece; 0 = yukarı, saat yönünde). */
    ekranYon(wx: number, wz: number): number | null;
    /** Ekranda kısa bilgi satırı gösterir. */
    mesaj?: (s: string) => void;
}

const sayi = (v: number) => Math.round(v).toLocaleString('tr-TR');
const yuzde = (v: number) => `${Math.max(0, Math.min(1, v)) * 100}%`;

function yaz(el: Element | null, s: string): void {
    if (el && el.textContent !== s) el.textContent = s;
}
function doldur(el: Element | null, oran: number): void {
    const w = yuzde(oran);
    if (el && (el as HTMLElement).style.width !== w) (el as HTMLElement).style.width = w;
}
/** İçerik değişmediyse DOM'a dokunma. true: yeniden kuruldu (olaylar bağlanmalı). */
function yama(el: HTMLElement, html: string): boolean {
    if (el.dataset.h === html) return false;
    el.innerHTML = html;
    el.dataset.h = html;
    return true;
}

const cubuk = (sinif: string, ad = '') => `<div class="cubuk ${sinif}" ${ad ? `data-c="${ad}"` : ''}><i></i><b></b></div>`;
function cubukYaz(kok: HTMLElement, ad: string, v: number, max: number, yazi = true): void {
    const c = kok.querySelector(`[data-c="${ad}"]`);
    if (!c) return;
    doldur(c.firstElementChild, max > 0 ? v / max : 0);
    if (yazi) yaz(c.lastElementChild, `${sayi(v)} / ${sayi(max)}`);
}

export class Pencereler {
    private p: Record<string, Pencere> = {};
    readonly gemi: GemiPenceresi;
    readonly harita: Harita;
    private gorulenParca: Set<string> | null = null;
    private sonKredi: number | null = null;
    private sonMaden: MadenKesesi | null = null;
    private gorulenHalka: Set<string> | null = null;
    private krediBirikim = 0;
    private krediSatiri: HTMLElement | null = null;
    private krediZaman = 0;
    private ekipAcildi = false;
    /** Tam ekran hikâye anı (K). */
    private readonly an = new HikayeAni(() => this.hikayeGoster());
    readonly telsiz = new Telsiz();
    /** Açılmayı bekleyen tam ekran an: telsiz susunca ve kavga bitince açılır. */
    private anBekliyor = false;
    private sonGovde = 0;
    private hasarZamani = -Infinity;
    /** Sistemin içinde haritadan seçilen yer. */
    yerHedef: string | null = null;
    private partiPen!: PartiPenceresi;
    /** Eylem çubuğunda basılan kutu: kaymazsa tıklama, kayarsa (yalnızca Q-R) başka kutuya taşınır. */
    private cubukBas: { i: number; x: number; y: number; hayalet: HTMLElement | null } | null = null;
    private hizBari = new HizBari();
    private etk!: EtkilesimCubugu;
    private serit!: OlaySeridi;
    /** Eylem panelinin tuş sırası. */
    private tuslar = document.createElement('div');
    /** Kendini İmha 2 adımlı onay zamanlayıcısı. */
    private imhaOnayT = 0;
    /** Mini harita ve Tab katman haritası. */
    private miniRadar = new Radar();
    private miniCerceve: Cerceve | null = null;
    private miniZoom = 1;
    private katmanRadar = new Radar();
    private katmanEl = document.createElement('canvas');
    private katmanAcik = false;
    private katmanZoom = 1;
    private seciliPilot: string | null = null;
    /** Arkadaş sürümü zaman payı ölçümü (hedef: ≥%60 av, ≥%20 kurma, ≤%15 yol). */
    private sureSayac = { savas: 0, yol: 0, han: 0, ocak: 0, sonT: performance.now() };
    private hanSekme: 'tuccar' | 'ocak' | 'birlestir' | 'kontrat' | 'tersane' = 'tuccar';
    private lab: Laboratuvar;
    readonly takas: TakasPenceresi;
    private varis = new VarisKarti();
    private birlestirYuva: (string | null)[] = [null, null, null];
    private birlestirAnim = false;
    private inceleEl: HTMLElement | null = null;
    private sonHikaye: number | null = null;
    /** Açılış sineması sürerken telsiz/hikâye akışı bekler. */
    sinemaSuruyor = false;
    private gorulmemis = new Set<Ozellik>();
    private gorulmemisPilot = '';
    private oncekiAcik: Set<Ozellik> | null = null;
    private yeniParcaNokta = false;

    constructor(private b: Baglam) {
        const y = b.yon;
        const ekle = (id: string, baslik: string, ik: string, yer: Pencere['ayar']['yer'], acik: boolean, ek: Partial<Pencere['ayar']> = {}) =>
            (this.p[id] = y.ekle({ id, baslik, ikon: ik, yer, acik, ...ek }));

        ekle('durum', 'Durum', 'durum', { sol: 12, alt: 12 }, true, { genislik: 260, sinif: 'durum-pen', sabit: true });
        ekle('eylem', 'Eylem çubuğu', 'eylem', { orta: 0, alt: 12 }, true, { sinif: 'kompakt', basliksiz: true, sabit: true });
        ekle('gorev', 'Görevler', 'gorev', { sag: 12, ust: 294 }, true, { genislik: 296, sinif: 'gorev-pen', sabit: true });
        ekle('hedef', 'Hedef', 'hedef', { sol: 12, alt: 142 }, true, { genislik: 260, sabit: true });
        ekle('mini', 'Mini harita', 'mini', { sag: 12, ust: 8 }, true, { genislik: 236, sinif: 'mini-pen', sabit: true });
        ekle('ganimet', 'Ganimet', 'ganimet', { sag: 12, ust: 486 }, true, { genislik: 220, sabit: true });
        ekle('ekip', 'Parti', 'ekip', { sol: 12, ust: 8 }, false, { tus: KISAYOL.parti.toLowerCase(), genislik: 262, sabit: true });
        ekle('gemi', 'Gemi', 'gemi', { orta: -140, ust: 140 }, false, { tus: KISAYOL.gemi.toLowerCase() });
        ekle('harita', 'Harita', 'galaksi', {}, false, { tus: KISAYOL.harita.toLowerCase(), tam: true });
        ekle('tuccar', 'İstasyon Merkezi', 'tuccar', { orta: 0, ust: 120 }, false, { durumsal: true, tus: KISAYOL.istasyon.toLowerCase(), genislik: 600 });
        ekle('ayarlar', 'Ayarlar', 'ayarlar', { orta: 0, ust: 160 }, false, { tus: KISAYOL.ayarlar.toLowerCase(), genislik: 300 });
        if (b.bag.god) ekle('god', 'GOD', 'god', { sol: 12, ust: 150 }, false, { tus: 'f2', genislik: 260, sinif: 'god-pen' });

        y.kisitla(new Set());   // pilot gelene kadar boş ekran

        this.gemi = new GemiPenceresi(this.p.gemi, n => b.niyet(n), () => b.yon.olcek);
        this.harita = new Harita(this.p.harita, {
            d: () => b.bag.d, benId: () => b.bag.id, ad: () => b.bag.ad, olcek: () => b.yon.olcek, biten: () => b.bag.biten,
            damarVar: kod => this.acik('damar') && b.bag.damarVar(kod),
            halka: () => { const gx = b.bag.gx, m = gx?.hmz ?? GK.SICRAMA; return gx && { dolu: gx.yk, kap: gx.hkap ?? GK.DEPO, menzil: gx.ss ? m / 2 : m, ilk: m }; },
            pilotlar: () => b.bag.pilotlar.filter(r => r[0] !== b.bag.id),
            kesif: kod => b.bag.kesif.get(kod) ?? [], eksik: () => this.lab.eksik(), sinyal: s => { const q = b.bag.biten.has(`${s.kod}|sinyal`) ? null : sistemSinyali(s, b.bag.saat()); return q && { ...SINYALLER[q.tur], dk: Math.ceil(q.kalan / 60) }; },
            gorevler: () => { const h = this.hikayeHedefi(); return [...(h ? [sistemKodu(h)] : []), ...this.acikGorevler().map(q => q.sistem)]; },
            gorev: kod => this.acikGorevler().find(q => q.sistem === kod) ?? null,
            atlas: () => b.bag.ben?.kayit.atlas ?? [],
            isaretim: () => b.bag.pilotlar.find(r => r[0] === b.bag.id)?.[5] ?? null,
            isaretle: kod => b.niyet({ t: 'isaret', kod }),
            sicra: kod => b.niyet({ t: 'sicra', kod }),
            ucusHedefi: kod => this.ucusHedefi(kod),
            uc: kod => { this.ucusHedefi(kod); b.seyir(true); },
            galaksiVar: () => this.acik('galaksi'),
            galaksiYeni: () => this.gorulmemis.has('galaksi'),
            galaksiGoruldu: () => this.ozellikGoruldu('galaksi'),
        });
        b.yon.onAcildi = (id) => this.pencereAcildi(id);
        b.yon.kok.appendChild(this.varis.el);
        this.takas = new TakasPenceresi({ kok: () => b.yon.kok, kayit: () => b.bag.ben?.kayit ?? null, niyet: n => b.niyet(n), katman: k => b.yon.katman(k) });
        this.lab = new Laboratuvar({
            niyet: n => b.niyet(n), bul: m => this.harita.madenAra(m),
            yenile: () => { if (b.bag.d) this.tuccar(b.bag.d, b.bag.ben); },
        });
        this.partiPen = new PartiPenceresi(this.p.ekip.govde, {
            niyet: n => b.niyet(n),
            acik: o => this.acik(o),
            yaninaGit: (yer, sisKod) => {
                if (sisKod) { this.haritadaHedef(sistemBul(sisKod)); return; }
                const sis = this.b.bag.d?.w.sis;
                if (sis && sistemKodu(yer) === sis) { this.ucusHedefi(yer); this.b.seyir(true); }
                else this.haritadaHedef(sistemBul(sistemKodu(yer)));
            },
            haritaAc: sisKod => this.haritadaHedef(sistemBul(sisKod)),
            davetAdresleri: () => (['localhost', '127.0.0.1'].includes(location.hostname) && this.b.bag.davet.length ? this.b.bag.davet : [{ ad: 'Bu adres', url: location.origin }]),
            yedekHalkaId: () => {
                const k = this.b.bag.ben?.kayit;
                return k?.halkalar?.find(h => !(k.takiliHalkalar ?? []).includes(h.id))?.id ?? null;
            },
        });
        this.iskeletler();
    }

    gemiAcik(): boolean { return this.p.gemi.acik; }
    istasyonAcik(): boolean { return this.p.tuccar.acik; }
    miniAcik(): boolean { return this.p.mini.acik && this.acik('mini'); }
    acik(o: Ozellik): boolean {
        const ben = this.b.bag.ben;
        if (!ben) return false;
        return acikMi(o, ben.kayit, this.b.bag.d?.w.sis ?? '');
    }
    acilista(): boolean { return !this.acik('gorev'); }

    /** GOD penceresi sunucunun izniyle sonradan eklenir (hos mesajı gelince). */
    godAc(): void {
        if (this.p.god || !this.b.bag.god) return;
        this.p.god = this.b.yon.ekle({ id: 'god', baslik: 'GOD', ikon: 'god', yer: { sol: 12, ust: 150 }, acik: false, tus: 'f2', genislik: 260, sinif: 'god-pen' });
        this.godIskelet();
    }

    private iskeletler(): void {
        this.p.durum.govde.innerHTML = `
            <div class="satir"><span class="etiket-k" style="width:44px">Can</span>${cubuk('can', 'can')}</div>
            <div class="satir"><span class="etiket-k" style="width:44px">Kalkan</span>${cubuk('kalkan', 'kal')}</div>
            <div class="satir" data-oz-satir><span class="etiket-k" style="width:44px">Öz</span>${cubuk('yakit', 'yak')}</div>
            <div class="satir" data-isi-satir style="display:none"><span class="etiket-k" style="width:44px">Isı</span>${cubuk('tehlike ince', 'isi')}</div>
            <div class="satir"><span class="ara"></span>
                <span class="vurgu">${ikon('kredi', 15)}</span><span class="buyuk" data-kredi>0</span></div>
            <div class="satir maden-satir" data-maden></div>
            <div data-durum-ek></div>
            <div class="satir" data-imha-satir style="display:none;margin-top:6px">
                <button class="dugme ikincil kucuk-d" style="width:100%;border-color:#ff4d5e;color:#ff8a96" data-imha>Kendini İmha (İstasyonda Doğ)</button>
            </div>`;
        this.p.durum.govde.querySelector<HTMLElement>('[data-imha]')!.onclick = () => {
            const simdi = performance.now();
            if (simdi - this.imhaOnayT < 4000) {
                this.imhaOnayT = 0;
                this.b.niyet({ t: 'imha' });
            } else {
                this.imhaOnayT = simdi;
            }
        };
        this.p.hedef.govde.innerHTML = `<div class="satir"><span data-ad class="soluk">Hedef yok</span><span class="ara"></span><span class="kucuk soluk" data-sayi></span></div>
            <div class="satir">${cubuk('tehlike ince', 'hc')}</div><div class="ek-hap" data-ekler></div>`;
        this.p.mini.govde.innerHTML = `<canvas width="214" height="214" style="display:block;width:214px;height:214px;cursor:crosshair"></canvas><div class="mini-alt" data-mini-alt hidden></div>`;
        const tuval = this.p.mini.govde.querySelector('canvas')!;
        tuval.addEventListener('wheel', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.miniZoom = Math.max(1, Math.min(12, this.miniZoom * (e.deltaY < 0 ? 1.28 : 1 / 1.28)));
            if (this.miniZoom < 1.04) this.miniZoom = 1;
            this.miniCiz();
        }, { passive: false });
        tuval.addEventListener('pointerdown', (e) => {
            const r = tuval.getBoundingClientRect();
            const mx = (e.clientX - r.left) / r.width * 214;
            const my = (e.clientY - r.top) / r.height * 214;
            const kod = this.miniRadar.sec(mx, my);
            if (kod) {
                if (kod.startsWith('@')) { this.pilotSec(kod.slice(1)); return; }
                this.seciliPilot = null;
                this.ucusHedefi(kod);
                return;
            }
            this.seciliPilot = null;
            if (this.yerHedef || this.b.bag.d?.g.find(x => x.id === this.b.bag.id)?.hp) { this.ucusHedefi(null); return; }
            if (sema() !== 'fare') return;
            const w = this.miniRadar.dunya(mx, my);
            if (w) this.b.git(w.x, w.z);
        });
        this.katmanEl.className = 'tab-harita';
        this.katmanEl.hidden = true;
        this.b.yon.kok.appendChild(this.katmanEl);
        this.p.ganimet.govde.innerHTML = `<div class="ganimet-liste"></div>`;
        this.p.gorev.el.addEventListener('pointerdown', () => this.ozellikGoruldu('gorev'));
        this.p.gorev.govde.addEventListener('click', (e) => {
            const el = e.target as HTMLElement;
            const goster = el.closest<HTMLElement>('[data-goster]');
            if (goster) { this.harita.sistemGoster(goster.dataset.goster!); return; }
            const rota = el.closest<HTMLElement>('[data-rota]');
            if (rota) { this.haritadaHedef(sistemBul(rota.dataset.rota!)); return; }
            if (el.closest('[data-hikaye]')) this.hikayeAc();
        });
        for (const k of [this.p.durum.govde, this.p.tuccar.govde]) k.addEventListener('click', e => { if ((e.target as HTMLElement).closest('[data-kefaret]')) this.b.niyet({ t: 'kefaret' }); });
        this.etk = new EtkilesimCubugu(n => this.b.niyet(n));
        this.serit = new OlaySeridi(n => this.b.niyet(n));
        this.b.yon.kok.append(this.etk.el, this.serit.el);

        this.p.eylem.govde.append(this.hizBari.el, this.tuslar);

        this.ayarlar();
        this.godIskelet();
    }

    // ---------------------------------------------------------------- her ~15 Hz

    guncelle(): void {
        const d = this.b.bag.d;
        const ben = this.b.bag.ben;
        if (!d) return;
        const me = d.g.find(x => x.id === this.b.bag.id) ?? null;
        const loc = this.b.benimKonum();
        const hiz = loc?.hiz ?? me?.v ?? 0;
        const gaz = loc?.gaz ?? me?.gaz ?? 0;
        const ftl = hiz > SC.FTL_ESIK || gaz > 0.05;

        if (ben) {
            this.b.yon.kisitla(pencereIzinleri(ben.kayit, d.w.sis));
            this.yeniAcilanlariKontrolEt(ben, d.w.sis);
        }
        this.hizBari.el.hidden = !this.acik('hiz') && !d.gx.hd;
        this.p.hedef.el.classList.toggle('bos', (me?.k ?? null) === null);
        this.p.ganimet.el.classList.toggle('bos', !this.p.ganimet.govde.querySelector('.g-satir'));
        this.tuslar.style.opacity = ftl ? '0.28' : '';
        this.p.hedef.el.style.opacity = ftl ? '0.28' : '';

        this.hizGuncelle(d, me, loc);
        this.durum(d, me);
        this.eylem(d, me, ben);
        this.gorev(d, me);
        this.hedef(d, me);
        this.ekip(d);
        this.yerHedefGuncelle(d);
        this.tuccar(d, ben);
        const govde = me ? me.can + me.kal : 0;
        if (govde < this.sonGovde) this.hasarZamani = performance.now();
        this.sonGovde = govde;
        this.hikaye(ben);
        this.krediAkisi(me);
        this.ganimetSoldur();
        this.harita.guncelle();
        this.varis.guncelle(sistemBul(d.w.sis), d.gx.yd > 0, !!me?.s || performance.now() - this.hasarZamani < 1500, () => varisSatirlari(sistemBul(d.w.sis)!, this.lab.eksik(), this.b.bag.saat(), this.b.bag.biten, this.acikGorevler().find(q => q.sistem === d.w.sis)?.ad ?? null));
        const han = d.gx.hn === 1;
        const simdi = performance.now();
        const dtS = Math.min(0.5, Math.max(0, (simdi - this.sureSayac.sonT) / 1000));
        this.sureSayac.sonT = simdi;
        if (this.p.gemi.acik || (this.p.tuccar.acik && this.hanSekme === 'ocak')) this.sureSayac.ocak += dtS;
        else if (han) this.sureSayac.han += dtS;
        else if (d.gx.yd > 0 || ftl) this.sureSayac.yol += dtS;
        else this.sureSayac.savas += dtS;
        if (this.p.god) this.godOlcum(d);
        this.gemi.izin(han, han, han ? tersane(d.w.sis) : null, this.acik('tersane'));
    }

    private hizGuncelle(d: DurumPaketi, me: OyuncuSatiri | null, loc: ReturnType<Baglam['benimKonum']>): void {
        const kod = me?.hp ?? this.yerHedef, q = kod ? d.poi.find(p => p.kod === kod) : undefined, ben = this.b.bag.ben;
        const siradaki = this.harita.rota.siradaki();
        const sicramaSarj = d.gx.hd && me && !me.olu
            ? {
                oran: Math.max(0, Math.min(1, (SICRAMA_HAZIRLIK - me.sj) / SICRAMA_HAZIRLIK)),
                kalan: Math.max(0, me.sj),
                hedefAd: sistemBul(d.gx.hd)?.ad ?? d.gx.hd,
            }
            : null;
        this.hizBari.guncelle({
            ...this.b.tavan(),
            hiz: loc?.hiz ?? me?.v ?? 0,
            hedef: q ? { ikon: poiIkonu(q, { gorevYeri: ben ? adimBul(ben.kayit.hikaye).yer || null : null, damarVar: k => this.b.bag.damarVar(k) }) ?? 'gezegen', ad: q.ad.split(' — ')[0], uzak: Math.hypot(q.x - (loc?.x ?? me?.x ?? 0), q.z - (loc?.z ?? me?.z ?? 0)) } : null,
            sicrama: siradaki && { ad: siradaki.ad, kalan: this.harita.rota.rota!.length - 1 },
            sicramaSarj,
        });
    }

    /** Mini veya Tab haritasından pilot seçimi: saldırılabiliyorsa kilitler, yoksa Parti'de açar ve seçer. */
    pilotSec(id: string): void {
        this.seciliPilot = id;
        const o = this.b.bag.d?.g.find(x => x.id === id);
        if (o?.gh) { this.b.niyet({ t: 'kilit', id: o.gh }); ses.cal('kilit'); }
        this.partiPen.sec(id);
        if (this.acik('parti') && !this.p.ekip.acik) this.p.ekip.ac();
        this.miniCiz();
    }

    /** Tab katman haritası: aç/kapa, Esc ile kapatma, tık isabeti ve oyuncu merkezli zoom. */
    katmanDegistir(): void {
        if (this.harita.acik || (this.b.bag.d?.gx.yd ?? 0) > 0) return;
        this.katmanAcik = !this.katmanAcik;
        this.katmanEl.hidden = !this.katmanAcik;
        if (this.katmanAcik) { this.katmanRadar.sifirla(); this.miniCiz(); }
    }

    katmanKapat(): boolean {
        if (!this.katmanAcik) return false;
        this.katmanAcik = false;
        this.katmanEl.hidden = true;
        return true;
    }

    katmanZoomDegis(hedefEl: EventTarget | null, deltaY: number): boolean {
        if (!this.katmanAcik || this.katmanEl.hidden) return false;
        if (hedefEl instanceof Element && hedefEl.closest('.pencere')) return false;
        this.katmanZoom = Math.max(1, Math.min(16, this.katmanZoom * (deltaY < 0 ? 1.28 : 1 / 1.28)));
        if (this.katmanZoom < 1.04) this.katmanZoom = 1;
        this.miniCiz();
        return true;
    }

    katmanSec(clientX: number, clientY: number): string | null {
        if (!this.katmanAcik || this.katmanEl.hidden) return null;
        const r = this.katmanEl.getBoundingClientRect();
        if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) return null;
        const cssBoy = r.width / this.b.yon.olcek;
        return this.katmanRadar.sec((clientX - r.left) / r.width * cssBoy, (clientY - r.top) / r.height * cssBoy);
    }

    /** Mini harita (iki sabit çerçeve) ve Tab sistem katman haritası (~15 Hz). */
    miniCiz(): void {
        const d = this.b.bag.d;
        if (!d) return;
        const me = d.g.find(x => x.id === this.b.bag.id);
        if (this.katmanAcik && (this.harita.acik || d.gx.yd > 0 || me?.olu)) this.katmanKapat();
        if (!this.p.mini.acik && !this.katmanAcik) return;

        const loc = this.b.benimKonum();
        const bx = loc?.x ?? me?.x ?? 0, bz = loc?.z ?? me?.z ?? 0;
        const hiz = loc?.hiz ?? me?.v ?? 0, yon = loc?.yon ?? me?.yon ?? 0;
        const partiIds = new Set(d.gx.pt?.map(q => q[0]) ?? []);
        const isaretler = this.b.bag.pilotlar.filter(r => r[0] !== this.b.bag.id && r[5] && sistemKodu(r[5]) === d.w.sis && (partiIds.size === 0 || partiIds.has(r[0])))
            .map(r => ({ kod: r[5]!, ad: r[1] }));
        if (this.seciliPilot && !d.g.some(x => x.id === this.seciliPilot)) this.seciliPilot = null;
        const icerik: RadarIcerik = {
            d, benId: this.b.bag.id, ben: { x: bx, z: bz, yon }, suru: this.b.ist.suru.values(),
            hedef: me?.hp ?? this.yerHedef, gorevYeri: this.hikayeHedefi(),
            parti: partiIds, damarVar: kod => this.acik('damar') && this.b.bag.damarVar(kod),
            isaretler, seciliPilot: this.seciliPilot,
        };
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        if (this.p.mini.acik) {
            const c = this.p.mini.govde.querySelector('canvas')!;
            const buf = Math.round(214 * dpr);
            if (c.width !== buf || c.height !== buf) { c.width = buf; c.height = buf; }
            this.miniCerceve = cerceveSec(d.poi, { x: bx, z: bz, hiz }, this.miniCerceve?.kod ?? null);
            this.miniRadar.ciz(c, this.miniCerceve, icerik, false, this.miniZoom, dpr);
        }
        if (this.katmanAcik) {
            this.katmanEl.classList.toggle('kavga', !!(me?.kv || me?.s));
            const r = this.katmanEl.getBoundingClientRect();
            const cssBoy = Math.max(200, Math.round(r.width / this.b.yon.olcek));
            const buf = Math.round(cssBoy * dpr);
            if (this.katmanEl.width !== buf || this.katmanEl.height !== buf) { this.katmanEl.width = buf; this.katmanEl.height = buf; }
            this.katmanRadar.ciz(this.katmanEl, { x: 0, z: 0, r: SISTEM_YARICAPI * 1.08, kod: null }, icerik, true, this.katmanZoom, dpr);
        }
    }

    // ---------------------------------------------------------------- Durum

    private durum(d: DurumPaketi, me: OyuncuSatiri | null): void {
        const g = this.p.durum.govde;
        if (!me && d.gx.yd > 0) return;
        cubukYaz(g, 'can', me?.can ?? 0, me?.mc ?? 0);
        cubukYaz(g, 'kal', me?.kal ?? 0, me?.mk ?? 0);
        const ozSat = g.querySelector<HTMLElement>('[data-oz-satir]');
        if (ozSat) ozSat.style.display = this.acik('oz') ? '' : 'none';
        const hKap = d.gx.hkap ?? GK.DEPO;
        doldur(g.querySelector('[data-c="yak"] > i'), d.gx.yk / Math.max(1, hKap));
        yaz(g.querySelector('[data-c="yak"] > b'), `${d.gx.yk.toFixed(1)} / ${hKap}`);
        yaz(g.querySelector('[data-kredi]'), sayi(me?.kr ?? 0));
        const isiSat = g.querySelector<HTMLElement>('[data-isi-satir]');
        if (isiSat) {
            const isi = me?.isi ?? 0;
            isiSat.style.display = isi > 0 ? '' : 'none';
            if (isi > 0) cubukYaz(g, 'isi', isi, 100, false);
        }
        const gx = d.gx, ar = gx.ar ?? 0;
        yama(g.querySelector<HTMLElement>('[data-durum-ek]')!, `${ar > 0 ? `<div class="satir"><span class="aranan-rozet">ARANAN ${Math.ceil(ar / 60)} dk</span><span class="ara"></span>${gx.hn === 1 ? '<button class="dugme kucuk-d" data-kefaret>Cezayı öde</button>' : ''}</div>` : ''}${gx.ss ? '<div class="satir"><span class="biyom-rozet" style="border-color:#5ee6ff;color:#aef4ff">2× sıçrama</span></div>' : ''}`);
        const imhaSat = g.querySelector<HTMLElement>('[data-imha-satir]');
        if (imhaSat) {
            const mahsur = d.gx.hn !== 1 && d.gx.yk < 1 && !me?.olu;
            imhaSat.style.display = mahsur ? '' : 'none';
            const btn = imhaSat.querySelector('[data-imha]');
            yaz(btn, performance.now() - this.imhaOnayT < 4000 ? 'ONAYLA: Kendini İmha Et' : `Kendini imha${d.gx.bd ? ` · ${sayi(d.gx.bd)} Kredi` : ''}`);
        }
    }

    // ---------------------------------------------------------------- Eylem çubuğu

    /**
     * v6: solda takılı lazerler (tıklanan Boşluk'un lazeri olur ve seçili hedefe saldırır),
     * sağda Q, W, E, R. Q-R kutuları sürüklenip birbirinin yerine bırakılır.
     */
    private eylem(d: DurumPaketi, me: OyuncuSatiri | null, ben: BenPaketi | null): void {
        const g = this.tuslar;
        if (!ben) return;
        const y = ben.yapi;
        const silah = new Map(y.silahlar.map(x => [x.pid, x]));
        const kutu = (s: SilahYapi, i: number, tus: string, sinif: string, ipucu: string) => {
            const tetik = [s.tHasar ? 'hasarTetik' : '', s.tKritik ? 'kritikTetik' : '', s.tOto ? 'otomatik' : ''].filter(Boolean);
            return `<div class="kutu n${s.n}${sinif}" data-i="${i}" data-pid="${s.pid}" title="${TURLER[s.tur].ad} — ${silahOzeti(s)} · ${ipucu}">
                ${ikon(s.tur, 26)}${tus ? `<kbd>${tus}</kbd>` : ''}<div class="bekleme"></div>
                ${tetik.length ? `<span class="tetik">${tetik.map(t => ikon(t, 11)).join('')}</span>` : ''}
                <div class="noktalar">${'<i></i>'.repeat(Math.min(6, s.destekler.length))}</div></div>`;
        };
        const lazerler = y.silahlar.filter(s => s.tur === 'lazer');
        const lz = lazerler.map(s => (s.pid === y.cubuk[0]
            ? kutu(s, 0, 'Boşluk', ' secili', 'Boşluk ya da tıkla: saldır / ateşi kes')
            : kutu(s, 0, '', ' yedek', 'tıkla: bu lazerle saldır'))).join('')
            || '<div class="kutu bos" title="Lazer yok: Gemi penceresinden (G) bir Lazer tak"><kbd>Boşluk</kbd></div>';
        const sm = sema();
        const qr = BECERI_SIRA[sm].map(i => {
            const s = silah.get(y.cubuk[i] ?? '');
            return s ? kutu(s, i, BECERI[sm][i - 1], ' tasinir', 'tıkla ya da tuşa bas: ateşle · sürükle: yerini değiştir')
                : `<div class="kutu bos" data-i="${i}" title="Boş: buraya bir silah sürükle ya da Gemi penceresinden (G) tak"><kbd>${BECERI[sm][i - 1]}</kbd></div>`;
        }).join('');
        const gm = gemiTanim(ben.kayit.gemi);
        const durusAd = me?.gid === 5 ? (me.vd === 0 ? 'SLD' : me.vd === 1 ? 'ONR' : 'TOP') : '';
        const vKutu = `<div class="kutu v-yetenek${me?.va ? ' ates' : ''}" data-gemi-v title="${gm.ad} · ${gm.aktifAd} (V): ${gm.aktifAciklama}">
            ${ikon('yetenek', 24)}<kbd>V</kbd><div class="bekleme" data-v-cd></div>${durusAd ? `<span class="tetik" style="font-size:9px;font-weight:700">${durusAd}</span>` : ''}</div>`;
        if (yama(g, `<div class="eylem"><div class="e-grup">${lz}</div><div class="e-grup">${qr}</div><div class="e-grup">${vKutu}</div></div>`)) {
            this.eylemBagla(g);
            g.querySelector<HTMLElement>('[data-gemi-v]')?.addEventListener('click', () => this.b.niyet({ t: 'gemiV' }));
        }
        const vEl = g.querySelector<HTMLElement>('[data-gemi-v]');
        if (vEl && me) {
            vEl.classList.toggle('ates', me.va === 1);
            const vb = vEl.querySelector<HTMLElement>('[data-v-cd]');
            if (vb) vb.style.setProperty('--k', `${Math.min(1, me.vc / Math.max(1, gm.aktifCd)).toFixed(2)}turn`);
        }
        g.querySelectorAll<HTMLElement>('.kutu[data-pid]').forEach(k => {
            const s = silah.get(k.dataset.pid!);
            if (!s) return;
            const v = `${Math.min(1, (me?.cd[s.pid] ?? 0) / s.sarj).toFixed(2)}turn`;
            const b = k.querySelector<HTMLElement>('.bekleme')!;
            if (b.style.getPropertyValue('--k') !== v) b.style.setProperty('--k', v);
            k.classList.toggle('ates', s.pid === y.cubuk[0] && me?.s === 1);
        });
    }

    private eylemBagla(g: HTMLElement): void {
        const bitir = (k: HTMLElement) => {
            const b = this.cubukBas;
            this.cubukBas = null;
            k.classList.remove('tasiniyor');
            b?.hayalet?.remove();
            g.querySelectorAll('.kutu.hedef').forEach(x => x.classList.remove('hedef'));
            return b;
        };
        // Bırakılan yer: imlecin altındaki Q-R kutusu (yakalama yüzünden olay hedefi hep basılan kutu).
        const altindaki = (e: PointerEvent) => document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('.eylem .kutu[data-i]') ?? null;
        g.querySelectorAll<HTMLElement>('.kutu').forEach(k => {
            const i = Number(k.dataset.i ?? -1), pid = k.dataset.pid;
            k.onpointerdown = (e) => {
                if (e.button !== 0) return;
                e.preventDefault();
                this.cubukBas = { i, x: e.clientX, y: e.clientY, hayalet: null };
                k.setPointerCapture(e.pointerId);
            };
            k.onpointermove = (e) => {
                const b = this.cubukBas;
                if (!b || i < 1 || !pid) return;
                if (!b.hayalet) {
                    if (Math.hypot(e.clientX - b.x, e.clientY - b.y) < 6) return;
                    b.hayalet = document.createElement('div');
                    b.hayalet.className = `kutu e-hayalet ${[...k.classList].filter(c => /^n\d$/.test(c)).join(' ')}`;
                    b.hayalet.innerHTML = k.querySelector('svg')?.outerHTML ?? '';
                    this.b.yon.kok.appendChild(b.hayalet);
                    k.classList.add('tasiniyor');
                }
                const z = this.b.yon.olcek;
                b.hayalet.style.left = `${e.clientX / z - 27}px`;
                b.hayalet.style.top = `${e.clientY / z - 27}px`;
                const alt = altindaki(e);
                g.querySelectorAll('.kutu.hedef').forEach(x => x.classList.toggle('hedef', x === alt));
                if (alt && alt !== k && Number(alt.dataset.i) >= 1) alt.classList.add('hedef');
            };
            k.onpointercancel = () => { bitir(k); };
            k.onpointerup = (e) => {
                const b = bitir(k);
                if (!b) return;
                if (b.hayalet) {
                    const j = Number(altindaki(e)?.dataset.i ?? -1);
                    if (j >= 1 && j !== i) this.b.niyet({ t: 'cubuk', i, j });
                    return;
                }
                if (!pid) return;
                if (i >= 1) this.b.beceri(i);
                else if (pid === this.b.bag.ben?.yapi.cubuk[0]) this.b.bosluk();
                else this.b.niyet({ t: 'lazer', p: pid });
            };
        });
    }

    // ---------------------------------------------------------------- Görev

    /** Görevler satırları, mini haritanın başlığı, etkileşim çubuğu ve olay şeridi (Navigasyon'un dağıldığı yerler). */
    private gorev(d: DurumPaketi, me: OyuncuSatiri | null): void {
        const ben = this.b.bag.ben, gx = d.gx, w = d.w, s = sistemBul(w.sis);
        const t = s ? Math.max(1, Math.min(5, Math.round(s.tehlike))) : 1;
        const sisAd = s?.ad ?? w.sis;
        const kisaYer = w.bad ? w.bad.split(' — ')[0] : (gx.hn === 1 ? 'İstasyon' : 'Açık Uzay');
        const yerEk = kisaYer.toLocaleLowerCase('tr') === sisAd.toLocaleLowerCase('tr') ? (gx.hn === 1 ? 'İstasyon' : '') : kisaYer;
        this.p.mini.ek(`${sisAd}${yerEk ? ` · ${yerEk}` : ''} ${'●'.repeat(t)}`);
        const miniAlt = this.p.mini.govde.querySelector<HTMLElement>('[data-mini-alt]');
        if (miniAlt) {
            const rozetler: string[] = [];
            if (d.biy && d.biy.tur !== 'yok') {
                const ek = d.biy.p && d.biy.p[0] > 0 ? (d.biy.p[0] === 2 ? ' · patlama' : ` · ${d.biy.p[2]} sn`) : '';
                rozetler.push(`<span class="mini-rozet">${BIYOM_ADI[d.biy.tur]}${ek}</span>`);
            }
            if (s && me?.ac && acikBolge(s)) rozetler.push('<span class="mini-rozet tehlike">Açık bölge</span>');
            miniAlt.hidden = !rozetler.length;
            if (rozetler.length) yama(miniAlt, rozetler.join(''));
        }

        const loc = this.b.benimKonum();
        this.etk.guncelle(me && gx.yd <= 0 ? etkilesim(d, me, loc?.x ?? me.x, loc?.z ?? me.z) : null);
        const davetId = !this.p.ekip.acik ? d.gx.ist?.parti?.[0] : undefined;
        const davet = davetId ? { id: davetId, ad: this.b.bag.pilotlar.find(r => r[0] === davetId)?.[1] ?? davetId } : null;
        const sr = olaySeridi(d, me ?? undefined, kod => yerAdi(kod), davet);
        this.serit.guncelle(sr);
        this.telsiz.el.classList.toggle('ust', !sr);

        if (!ben) return;
        // Satırlarda canlı sayı yok: içerik ancak görev değişince yeniden kurulur, düğmeye basış kaybolmaz
        yama(this.p.gorev.govde, gorevSatirlari(ben.kayit, w.sis).map(q => {
            const dugme = !q.yer || q.biten ? '' : sistemKodu(q.yer) === w.sis
                ? `<button class="dugme kucuk-d" data-goster="${q.yer}">Göster</button>`
                : `<button class="dugme ikincil kucuk-d" data-rota="${sistemKodu(q.yer)}">Rota</button>`;
            return `<div class="gr${q.biten ? ' biten' : ''}"><span class="gr-ik">${ikonSvg(q.tur, 20)}</span><div class="gr-yazi"${q.tur === 'gorev' ? ' data-hikaye title="Sahneyi yeniden göster (K)"' : ''}><b>${q.baslik}</b><small>${q.alt}</small></div>${dugme}</div>`;
        }).join('') || '<div class="kucuk soluk">Açık görev yok</div>');
    }

    /** 1-3: etkileşim çubuğunun düğmesi. */
    etkilesimTus(i: number): boolean {
        return this.etk.bas(i);
    }

    // ---------------------------------------------------------------- Hedef

    private hedef(d: DurumPaketi, me: OyuncuSatiri | null): void {
        const g = this.p.hedef.govde;
        const id = me?.k ?? null;
        let ad = 'Hedef yok', oran = 0, metin = '', saldirgan = false, renk = -1, ekler = '';
        if (id !== null) {
            const e = d.e.find(x => x[0] === id);
            const s = this.b.ist.suru.get(id);
            if (e) {
                ad = e[1] === 12 && d.dm ? `${MADENLER[MADEN_TURLERI[d.dm[0] - 1]].ad} kristali` : '';
                if (!ad) {
                    const b = dusmanBasligi(e[1], e[8] ?? 0, ekCoz(e[9] ?? 0), d.w.ba);
                    ad = b.ad; renk = b.renk;
                    ekler = b.etiketler.map(q => `<span title="${q.soz}"><b>${q.ad}</b> ${q.soz}</span>`).join('');
                }
                oran = e[5] / e[6]; metin = `${sayi(e[5])} / ${sayi(e[6])}`;
                saldirgan = (e[7] & (DUSMAN_BAYRAK.saldirgan | DUSMAN_BAYRAK.ofkeli)) !== 0;
            } else if (s) {
                const avci = (s.bayrak & DUSMAN_BAYRAK.avci) !== 0;
                ad = avci ? DUSMAN_ADI.avci : DUSMAN_ADI.suru;
                // shortcut: küçük düşmanın canı ağda 1/255 oranla gelir; tam değer seviyeden tahmin edilir.
                const max = (avci ? D.AVCI : D.GEZGIN).can * seviyeCan(d.w.sv) * (1 + D.OYUNCU_CAN * (Math.max(1, d.g.length) - 1));
                oran = s.can; metin = `${sayi(s.can * max)} / ${sayi(max)}`;
                saldirgan = (s.bayrak & (DUSMAN_BAYRAK.saldirgan | DUSMAN_BAYRAK.ofkeli)) !== 0;
            } else {
                const o = d.g.find(x => x.gh === id);
                if (o) { ad = o.ad; oran = (o.can + o.kal) / (o.mc + o.mk); metin = `${sayi(o.can + o.kal)} / ${sayi(o.mc + o.mk)}`; saldirgan = true; }
            }
        }
        const adEl = g.querySelector('[data-ad]')!;
        yaz(adEl, ad + (me?.s && id !== null ? ' · saldırı' : ''));
        adEl.className = id === null ? 'soluk' : renk >= 0 ? `n${renk}` : saldirgan ? 'tehlike' : '';
        yama(g.querySelector<HTMLElement>('[data-ekler]')!, ekler);
        yaz(g.querySelector('[data-sayi]'), metin);
        doldur(g.querySelector('[data-c="hc"] > i'), oran);
    }

    // ---------------------------------------------------------------- Parti

    private ekip(d: DurumPaketi): void {
        const benId = this.b.bag.id, pl = this.b.bag.pilotlar, pt = d.gx.pt;
        if (((pt && pt.length > 1) || pl.length > 1) && !this.ekipAcildi && this.acik('parti')) { this.ekipAcildi = true; this.p.ekip.ac(); }
        this.p.ekip.ek(pt && pt.length ? `${pt.length} / 5` : '');
        this.partiPen.guncelle(d, benId, pl);
    }

    // ---------------------------------------------------------------- uçuş ve sıçrama hedefi

    /** Seçili yer geçersizleşince (sistemden çıkıldı) bırakılır; lider sistemde başka yere geçince hedef olur. */
    private yerHedefGuncelle(d: DurumPaketi): void {
        const dg = d.w.yer;
        if (this.yerHedef && sistemKodu(this.yerHedef) !== d.w.sis) this.yerHedef = null;
        // Parti üyesi liderinin yeri yerHedef'i geçici olarak izlemez (Task 21 partiPen ile yenilenir)
    }

    ucusHedefi(kod: string | null): void {
        this.yerHedef = kod;
        this.b.niyet({ t: 'gaz', hedef: kod });
    }

    /** Başka bir sistemi hedef seçip haritada açar. */
    private haritadaHedef(s: Sistem | null): void {
        this.harita.hedefSec(s);
        this.harita.ac('galaksi', s);
    }

    /** J: YALNIZ yıldızlar arası Witchspace Hyperspace hedefi. */
    sicraHedefi(): { kod: string } | { neden: string } {
        const yer = this.b.bag.yerKodu, gx = this.b.bag.gx;
        if (!yer || !gx) return { neden: '' };
        if (this.b.bag.ben && adimBul(this.b.bag.ben.kayit.hikaye).kod === 'sicrama') return { kod: HANLAR[0].kod };
        const s = this.harita.rota.siradaki(), b = sistemBul(sistemKodu(yer));
        if (!s || !b) return { neden: 'Önce haritadan (H) bir yıldız seç (sistemin içinde: Shift)' };
        const bedel = yakitBedeli(uzaklik(b, s));
        if (gx.yk < bedel) return { neden: `Öz yetmiyor: ${bedel} gerek, depoda ${gx.yk.toFixed(1)}. İstasyonda Krediyle veya yıldız koronasında çok yavaş dolar.` };
        return { kod: s.kod };
    }

    // ---------------------------------------------------------------- Hikâye (H3, K)

    /** Açık ara görevler, yakındaki önce. */
    private acikGorevler(): Gorev[] {
        const k = this.b.bag.ben?.kayit, s = sistemBul(sistemKodu(this.b.bag.yerKodu ?? '')), uzak = (q: Gorev) => (s ? uzaklik(s, sistemBul(q.sistem)!) : 0);
        return k ? GOREVLER.filter(q => k.gorev[q.kod] === 1).sort((a, b) => uzak(a) - uzak(b)) : [];
    }

    /** Hikâye adımının hedefi (hana yanaş ya da hikâye yeri); bitti ise null. */
    private hikayeHedefi(): string | null {
        const a = this.b.bag.ben ? adimBul(this.b.bag.ben.kayit.hikaye) : null;
        return hikayeHedefCoz(a?.yer, sistemKodu(this.b.bag.yerKodu ?? ''), this.b.bag.d?.poi);
    }

    /** Yeni adım (bu tarayıcıda görülmemiş): telsizden akar, büyük ansa tam ekran açılır. K yeniden gösterir. */
    private hikaye(ben: BenPaketi | null): void {
        if (!ben || this.sinemaSuruyor) return;
        if (this.b.bag.d?.eg?.[0] === 'bekle') return;
        const anahtar = `oyun.hikaye.${ben.kayit.ad}`, a = adimBul(ben.kayit.hikaye), yazili = localStorage.getItem(anahtar);
        if (yazili === a.kod) return;
        // Tam ekran an açılınca görülmüş sayılır: beklerken sekme kapanırsa sonraki girişte yine açılır
        if (this.anBekliyor) {
            if (this.telsiz.dolu || performance.now() - this.hasarZamani <= 3000) return;
            this.anBekliyor = false;
        } else if (yazili && /^\d+$/.test(yazili) && ESKI_ADIMLAR[Number(yazili) + 5] === a.kod) {
            localStorage.setItem(anahtar, a.kod);   // surum 5'ten önce burada adımın sırası yazılıydı
            return;
        } else {
            this.telsiz.kirp();
            if (a.kareler) { this.anBekliyor = true; return; }
        }
        localStorage.setItem(anahtar, a.kod);
        this.hikayeAc();
    }

    private sicramalar = new Map<string, number>();
    private sicramaSayisi(a: Sistem, b: Sistem): number {
        const k = `${a.kod}>${b.kod}`;
        if (!this.sicramalar.has(k)) this.sicramalar.set(k, (rota(a, b)?.length ?? 1) - 1);
        return this.sicramalar.get(k)!;
    }

    hikayeAc(): void {
        const ben = this.b.bag.ben;
        if (!ben) return;
        const a = adimBul(ben.kayit.hikaye);
        if (a.kareler) this.an.ac(a, a.kareler, PERDE_ADI[a.perde] ?? '');
        else if (a.telsiz) this.telsiz.soyle(a.telsiz);
    }

    /** Hikâye hedefini haritada göster: bu sistemdeyse uçuş hedefi, değilse rota. */
    private hikayeGoster(): void {
        const yerK = this.b.bag.yerKodu, yer = this.hikayeHedefi();
        if (!yerK || !yer) return;
        if (sistemKodu(yer) === sistemKodu(yerK)) {
            this.ucusHedefi(yer === yerK ? null : yer);
            this.harita.ac('sistem', sistemBul(sistemKodu(yer)));
        } else this.haritadaHedef(sistemBul(yer));
    }

    // ---------------------------------------------------------------- kart (Tüccar)

    private kart(tur: TurId, n: Nadirlik, ek: string, alt = ''): string {
        return `<div class="kart n${n}" ${ek}>${ikon(tur, 34)}<div class="ad">${parcaAdi({ tur })}</div>${centik(n)}
            <div class="ac">${TURLER[tur].aciklama}</div>${alt}</div>`;
    }

    // ---------------------------------------------------------------- Han Merkezi (Tüccar · Ocak · Tersane)

    private tuccar(d: DurumPaketi, ben: BenPaketi | null): void {
        const var_ = !!ben?.tuccar && d.gx.hn === 1;
        this.b.yon.goster('tuccar', var_);
        if (!var_ || !ben) return;
        const kredi = d.g.find(o => o.id === this.b.bag.id)?.kr ?? ben.kayit.kredi;
        const oz = d.gx.yk;
        const ozKap = d.gx.hkap ?? 100;
        const g = this.p.tuccar.govde;
        const kayit = ben.kayit;
        const takili = new Set(kayit.izgara.map(z => z.p));
        const ambar = kayit.parcalar.filter(p => !takili.has(p.id) && TURLER[p.tur].sinif !== 'plaka').sort(parcaSirala);
        // Birleştir yuvalarındaki silinmiş / takılmış / aşırı yüklü modülleri temizle
        for (let i = 0; i < 3; i++) {
            const id = this.birlestirYuva[i];
            if (id && !ambar.some(p => p.id === id && !p.muhurlu && p.n < 4)) this.birlestirYuva[i] = null;
        }

        const aktifKontratlar = kayit.kontratlar ?? [];
        const tamamSayi = aktifKontratlar.filter(c => c.durum === 'tamam').length;
        const labAc = this.acik('lab'), birAc = this.acik('birlestir'), sinAc = this.acik('sinyal'), terAc = this.acik('tersane');
        if ((this.hanSekme === 'ocak' && !labAc) || (this.hanSekme === 'birlestir' && !birAc) || (this.hanSekme === 'kontrat' && !sinAc) || (this.hanSekme === 'tersane' && !terAc)) this.hanSekme = 'tuccar';
        const sekmeler = `<div class="han-sekmeler">
            <button class="dugme kucuk-d${this.hanSekme === 'tuccar' ? '' : ' ikincil'}" data-han-s="tuccar">İkmal</button>
            ${labAc ? `<button class="dugme kucuk-d${this.hanSekme === 'ocak' ? '' : ' ikincil'}${this.gorulmemis.has('lab') && this.hanSekme !== 'ocak' ? ' yeni-sari' : ''}" data-han-s="ocak">Laboratuvar</button>` : ''}
            ${birAc ? `<button class="dugme kucuk-d${this.hanSekme === 'birlestir' ? '' : ' ikincil'}${this.gorulmemis.has('birlestir') && this.hanSekme !== 'birlestir' ? ' yeni-sari' : ''}" data-han-s="birlestir">Birleştir</button>` : ''}
            ${sinAc ? `<button class="dugme kucuk-d${this.hanSekme === 'kontrat' ? '' : ' ikincil'}${this.gorulmemis.has('sinyal') && this.hanSekme !== 'kontrat' ? ' yeni-sari' : ''}" data-han-s="kontrat">Sinyal${tamamSayi ? ` (${tamamSayi}✓)` : ''}</button>` : ''}
            ${terAc ? `<button class="dugme kucuk-d${this.hanSekme === 'tersane' ? '' : ' ikincil'}${this.gorulmemis.has('tersane') && this.hanSekme !== 'tersane' ? ' yeni-sari' : ''}" data-han-s="tersane">Tersane</button>` : ''}
            <span class="ara"></span>
            <span class="kucuk vurgu">${ikon('kredi', 13)} ${sayi(kredi)}</span>
            <span class="kucuk" style="color:#ffd26a">◈ ${oz.toFixed(1)}/${ozKap}</span>
        </div>`;

        const portreBaslik = (kim: string, unvan: string, soz: string, resim: string) =>
            `<div class="han-portre"><div class="han-portre-kutu"><img src="/assets/npc/${resim}.jpg" alt="${kim}" onerror="this.remove()"><span>${kim[0]}</span></div>
                <div><b>${kim}</b> <span class="kucuk soluk">· ${unvan}</span><div class="kucuk soluk">${soz}</div></div></div>`;

        let govdeHtml = '';
        if (this.hanSekme === 'tuccar') {
            const satilan = ben.satilan ?? [];
            const geriAlHtml = satilan.length
                ? `<div class="etiket-k" style="margin:10px 0 4px">Geri Al (Son Satılanlar)</div>
                   <div class="gerial-liste">${satilan.map(p => {
                       const f = satisFiyati(p);
                       return `<div class="gerial-satir n${p.n}">
                           ${ikon(p.tur, 16)}<span class="ad">${parcaAdi(p)}${p.kalite ? ` +${p.kalite}` : ''}</span>
                           ${centik(p.n)}
                           ${p.zar ? `<span class="kucuk soluk">%${p.zar}</span>` : ''}
                           <span class="ara"></span>
                           <button class="dugme kucuk-d ikincil" data-geri-al="${p.id}" ${kredi < f ? 'disabled' : ''}>Geri Al · ${sayi(f)} Kr</button>
                       </div>`;
                   }).join('')}</div>` : '';
            govdeHtml = portreBaslik('İkmal Subayı', 'İkmal Birimi', 'Kalıcı istasyon stoğu · her 3 sıçramada kısmen yenilenir.', 'tuccar')
                + `<div class="kartlar">${ben.tuccar!.map((t, i) => this.kart(t.tur, t.n, `data-i="${i}"${t.alindi || kredi < t.fiyat ? ' style="cursor:default"' : ''}`,
                    `<button class="dugme kucuk-d" data-al="${i}" ${t.alindi || kredi < t.fiyat ? 'disabled' : ''}>${t.alindi ? 'Alındı' : `${sayi(t.fiyat)} Kredi`}</button>`)).join('')}</div>`
                + geriAlHtml;
        } else if (this.hanSekme === 'ocak') {
            govdeHtml = portreBaslik('Baş Mühendis', 'Modül Laboratuvarı', 'Her maden parçanın bir satırını değiştirir.', 'usta') + this.lab.html(kayit, kredi);
        } else if (this.hanSekme === 'birlestir') {
            const yuvaParca = this.birlestirYuva.map(id => (id ? ambar.find(p => p.id === id) ?? null : null));
            const ref = yuvaParca.find(p => p !== null) ?? null;
            const doluSayi = yuvaParca.filter(Boolean).length;
            const seciliSet = new Set(this.birlestirYuva.filter((x): x is string => x !== null));
            const bedel = ref ? BIRLESTIRME_BEDELI[ref.n] : 0;
            const hazir = doluSayi === 3 && !!ref && ref.n < 4 && kredi >= bedel && !this.birlestirAnim;
            const yuvaKutu = (idx: number, sinif: string) => {
                const p = yuvaParca[idx];
                return p
                    ? `<button class="birlestir-yuva dolu n${p.n} ${sinif}" data-bir-cikar="${idx}" title="Çıkarmak için tıkla">
                        ${ikon(p.tur, 22)}<span class="kucuk">${parcaAdi(p)}</span>
                        <span class="kucuk soluk">${p.zar ? `%${p.zar}` : ''}${p.kalite ? ` +${p.kalite}` : ''}</span>
                       </button>`
                    : `<div class="birlestir-yuva bos ${sinif}"><span class="kucuk soluk">Yuva ${idx + 1}</span></div>`;
            };
            const ciktiHtml = ref && ref.n < 4
                ? (() => {
                    const sonrakiN = (ref.n + 1) as Nadirlik;
                    const doluParcalar = yuvaParca.filter((x): x is Parca => x !== null);
                    const maxKal = Math.max(...doluParcalar.map(p => p.kalite ?? 0));
                    const maxZar = Math.max(...doluParcalar.map(p => p.zar ?? 100));
                    return `<div class="birlestir-cikti n${sonrakiN}${doluSayi === 3 ? ' hazir' : ''}">
                        ${ikon(ref.tur, 26)}
                        <b>${parcaAdi({ tur: ref.tur })}${maxKal > 0 ? ` +${maxKal}` : ''}</b>
                        ${centik(sonrakiN)}
                        <span class="kucuk soluk">Verim ~%${maxZar}+</span>
                    </div>`;
                })()
                : `<div class="birlestir-cikti bos"><span class="kucuk soluk">3 aynı modül seç</span></div>`;
            const uygunAmbar = ambar.filter(p => !p.muhurlu && p.n < 4);
            const listeHtml = uygunAmbar.length
                ? `<div class="birlestir-liste">${uygunAmbar.map(p => {
                    const secili = seciliSet.has(p.id);
                    const uyumlu = !ref || (p.tur === ref.tur && p.n === ref.n);
                    return `<button class="ocak-oge n${p.n}${secili ? ' secili' : ''}${!uyumlu ? ' uyumsuz' : ''}" data-bir-sec="${p.id}" ${!uyumlu && !secili ? 'disabled' : ''}>
                        ${ikon(p.tur, 16)}<span class="ad">${parcaAdi(p)}${p.kalite ? ` +${p.kalite}` : ''}</span>
                        ${centik(p.n)}
                        <span class="ara"></span>
                        ${p.zar ? `<span class="kucuk soluk">%${p.zar}</span>` : ''}
                    </button>`;
                }).join('')}</div>`
                : '<div class="kucuk soluk" style="padding:8px 0">Birleştirilebilecek (ambarda, aşırı yüksüz, Kademe &lt; 5) modül yok.</div>';
            govdeHtml = portreBaslik('Birleştirme Ünitesi', '3 → 1 Kademe Yükseltme', 'Aynı tür ve kademeden 3 modülü tek bir üst kademeye birleştir.', 'usta')
                + `<div class="birlestir-sahne${this.birlestirAnim ? ' birlesiyor' : ''}">
                    <svg class="birlestir-svg" viewBox="0 0 360 156" preserveAspectRatio="none">
                        <line x1="72" y1="34" x2="180" y2="78" class="bir-hat${yuvaParca[0] ? ' aktif' : ''}"/>
                        <line x1="288" y1="34" x2="180" y2="78" class="bir-hat${yuvaParca[1] ? ' aktif' : ''}"/>
                        <line x1="180" y1="138" x2="180" y2="78" class="bir-hat${yuvaParca[2] ? ' aktif' : ''}"/>
                    </svg>
                    ${yuvaKutu(0, 'y-sol')}
                    ${yuvaKutu(1, 'y-sag')}
                    ${ciktiHtml}
                    ${yuvaKutu(2, 'y-alt')}
                </div>
                <div class="satir" style="margin:6px 0;gap:8px">
                    <span class="kucuk soluk">${doluSayi}/3 yuva dolu${ref ? ` · ${NADIRLIK[ref.n].ad} → ${NADIRLIK[Math.min(4, ref.n + 1)].ad}` : ''}</span>
                    <span class="ara"></span>
                    ${doluSayi > 0 ? '<button class="dugme ikincil kucuk-d" data-bir-temizle>Temizle</button>' : ''}
                    <button class="dugme kucuk-d" data-bir-onay ${hazir ? '' : 'disabled'}>${this.birlestirAnim ? 'Birleştiriliyor...' : `Birleştir${bedel ? ` · ${sayi(bedel)} Kr` : ''}`}</button>
                </div>`
                + listeHtml;
        } else if (this.hanSekme === 'kontrat') {
            const pano = ben.kontratlar ?? [], zaman = this.b.bag.saat(), burasi = sistemBul(d.w.sis);
            const yerHap = (kod: string) => { const s = sistemBul(kod); return s ? ` <span class="yildiz-hap" style="--c:${yildizRengi(s.yildiz)}"><i></i></span><span class="kucuk soluk">${s.ad}${burasi && s !== burasi ? ` · ${this.sicramaSayisi(burasi, s)} sıçrama` : ''}</span>` : ''; };
            const rotaDugmesi = (kod: string) => (kod === d.w.sis ? '' : `<button class="dugme ikincil kucuk-d" data-kon-rota="${kod}">Rota</button>`);
            const kalan = (c: { bitis?: number }) => (c.bitis ? `<span class="kucuk vurgu">${Math.max(0, Math.ceil((c.bitis - zaman) / 60))} dk</span>` : '');
            const odulRozet = (c: { odulKredi: number; odulOz: number; odulKutu: boolean; odulMuhur?: number }) =>
                `<span class="vurgu">+${sayi(c.odulKredi)} Kr</span>`
                + (c.odulOz ? ` · <span style="color:#ffd26a">+${c.odulOz} Öz</span>` : '')
                + (c.odulKutu ? ' · <span>Modül</span>' : '')
                + (c.odulMuhur ? ` · ${tas('oniks')} ${c.odulMuhur * ASIRI_ONIKS} Oniks` : '');
            const aktifHtml = aktifKontratlar.length
                ? `<div class="etiket-k" style="margin-bottom:4px">Aktif Sinyal Kayıtları (${aktifKontratlar.length}/${MAX_AKTIF_KONTRAT})</div>
                   <div class="kontrat-liste">${aktifKontratlar.map(c => {
                       const tamam = c.durum === 'tamam';
                       const yz = Math.min(100, Math.round((c.ilerleme / Math.max(1, c.gerek)) * 100));
                       return `<div class="kontrat-kart${tamam ? ' tamam' : ''}">
                           <div class="satir"><b>${c.baslik}</b>${yerHap(c.sistem)}<span class="ara"></span>
                               ${tamam ? `<button class="dugme kucuk-d" data-kon-teslim="${c.kod}">Ödülü Al</button>` : `${kalan(c)}${rotaDugmesi(c.sistem)}`}</div>
                           <div class="kucuk soluk">${c.hedefAd} · ${odulRozet(c)}</div>
                           <div class="zar-ray" style="margin-top:4px"><i style="width:${yz}%"></i></div>
                       </div>`;
                   }).join('')}</div>` : '';
            const panoHtml = `<div class="etiket-k" style="margin:6px 0 4px">Yakındaki sinyaller</div>
                <div class="kontrat-liste">${pano.length ? pano.map(c => {
                    const alindi = aktifKontratlar.some(x => x.kod === c.kod);
                    const dolu = aktifKontratlar.length >= MAX_AKTIF_KONTRAT;
                    const modHtml = c.modlar.map(m => `<span class="kontrat-mod">${m}</span>`).join('');
                    return `<div class="kontrat-kart">
                        <div class="satir"><b>${c.baslik}</b>${yerHap(c.sistem)}<span class="ara"></span>${kalan(c)}${rotaDugmesi(c.sistem)}
                            <button class="dugme kucuk-d${alindi ? ' ikincil' : ''}" data-kon-al="${c.kod}" ${alindi || dolu ? 'disabled' : ''}>${alindi ? 'Aktif' : 'Sinyali Aç'}</button></div>
                        <div class="kucuk soluk">${c.hedefAd} ${modHtml}</div><div class="kucuk soluk">${odulRozet(c)}</div>
                    </div>`;
                }).join('') : '<div class="kucuk soluk">Açık sinyal kaydı yok.</div>'}</div>`;
            govdeHtml = portreBaslik('Sinyal Subayı', 'Sinyal Kayıtları', 'Dört sıçrama içindeki fırsatlar · ekipçe tamamlanır, her istasyonda teslim edilir.', 'kahya') + aktifHtml + panoHtml;
        } else {
            const u = tersane(d.w.sis) ?? 'demirkor';
            govdeHtml = portreBaslik('Tersane Şefi', `${URETICILER[u].ad} Tersanesi`, URETICILER[u].soz, 'tersane')
                + `<div class="gp-tersane">${ureticiSirasi(u).map(gm => {
                    const acikMi = (kayit.acikGemiler ?? [1]).includes(gm.id);
                    const aktifMi = kayit.gemi === gm.id;
                    const semaSayi = gm.sema ? (kayit.semalar?.[gm.sema] ?? 0) : 1;
                    const bedelNot = acikMi || gm.uretici !== u ? '' : `<span class="kucuk soluk">${sayi(gm.fiyat)} Kr · Şema ${semaSayi}/1</span>`;
                    const btn = aktifMi
                        ? '<button class="dugme kucuk-d" disabled>Aktif</button>'
                        : acikMi
                            ? `<button class="dugme kucuk-d" data-han-gemi-sec="${gm.id}">Geç</button>`
                            : gm.uretici !== u
                                ? `<span class="kucuk soluk">${URETICILER[gm.uretici].ad} tersanelerinde</span>`
                                : `<button class="dugme ikincil kucuk-d" data-han-gemi-insa="${gm.id}" ${semaSayi > 0 && kredi >= gm.fiyat ? '' : 'disabled'}>İnşa Et</button>`;
                    return `<div class="gp-gemi-kart${aktifMi ? ' aktif' : ''}${!acikMi && gm.uretici !== u ? ' rakip' : ''}">
                        <div class="tersane-satir">${gemiSiluetSvg(gm.id)}<div style="flex:1;min-width:0">
                            <div class="satir"><b>${gm.ad}</b>${ureticiRozeti(gm)}<span class="kucuk soluk">${gm.rol} · ${gm.halkaYuvasi} Halka</span><span class="ara"></span>${bedelNot}${btn}</div>
                            <div class="kucuk soluk">${gm.pasifAciklama}</div>
                            <div class="kucuk" style="color:#ffd878"><b>V · ${gm.aktifAd}:</b> ${gm.aktifAciklama}</div>
                        </div></div>
                    </div>`;
                }).join('')}</div>`;
        }

        const ceza = (d.gx.ar ?? 0) > 0 && this.hanSekme === 'tuccar' ? '<div class="satir" style="margin-bottom:8px"><span class="aranan-rozet">ARANAN</span><span class="kucuk soluk">ceza ödenene kadar ikmal kapalı</span><span class="ara"></span><button class="dugme kucuk-d" data-kefaret>Cezayı öde</button></div>' : '';
        const html = sekmeler + ceza + govdeHtml;
        scrollKoru(g, ['.ocak-liste', '.gp-tersane', '.birlestir-liste', '.kontrat-liste'], () => {
            if (!yama(g, html)) return;
            g.querySelectorAll<HTMLElement>('[data-han-s]').forEach(b => {
                b.onclick = () => {
                    this.hanSekme = b.dataset.hanS as typeof this.hanSekme;
                    if (this.hanSekme === 'ocak') this.ozellikGoruldu('lab');
                    else if (this.hanSekme === 'birlestir') this.ozellikGoruldu('birlestir');
                    else if (this.hanSekme === 'kontrat') this.ozellikGoruldu('sinyal');
                    else if (this.hanSekme === 'tersane') this.ozellikGoruldu('tersane');
                    this.tuccar(d, ben);
                };
            });
            g.querySelectorAll<HTMLElement>('[data-al]').forEach(b => { b.onclick = () => this.b.niyet({ t: 'al', i: Number(b.dataset.al) }); });
            g.querySelectorAll<HTMLElement>('[data-geri-al]').forEach(b => {
                b.onclick = () => this.b.niyet({ t: 'geriAl', id: b.dataset.geriAl! });
            });
            this.lab.bagla(g);
            g.querySelectorAll<HTMLElement>('[data-bir-cikar]').forEach(b => {
                b.onclick = () => {
                    if (this.birlestirAnim) return;
                    this.birlestirYuva[Number(b.dataset.birCikar)] = null;
                    this.tuccar(d, ben);
                };
            });
            g.querySelectorAll<HTMLElement>('[data-bir-sec]').forEach(b => {
                b.onclick = () => {
                    if (this.birlestirAnim) return;
                    const id = b.dataset.birSec!;
                    const mevcut = this.birlestirYuva.indexOf(id);
                    if (mevcut >= 0) this.birlestirYuva[mevcut] = null;
                    else {
                        const bos = this.birlestirYuva.indexOf(null);
                        if (bos >= 0) this.birlestirYuva[bos] = id;
                    }
                    this.tuccar(d, ben);
                };
            });
            g.querySelector<HTMLElement>('[data-bir-temizle]')?.addEventListener('click', () => {
                if (this.birlestirAnim) return;
                this.birlestirYuva = [null, null, null];
                this.tuccar(d, ben);
            });
            g.querySelector<HTMLElement>('[data-bir-onay]')?.addEventListener('click', () => {
                if (this.birlestirAnim) return;
                const [p, p2, p3] = this.birlestirYuva;
                if (!p || !p2 || !p3) return;
                this.birlestirAnim = true;
                this.tuccar(d, ben);
                window.setTimeout(() => {
                    this.b.niyet({ t: 'birlestir', p, p2, p3 });
                    this.birlestirYuva = [null, null, null];
                    this.birlestirAnim = false;
                }, 850);
            });
            g.querySelectorAll<HTMLElement>('[data-kon-al]').forEach(b => {
                b.onclick = () => this.b.niyet({ t: 'kontratAl', kod: b.dataset.konAl! });
            });
            g.querySelectorAll<HTMLElement>('[data-kon-rota]').forEach(b => { b.onclick = () => this.haritadaHedef(sistemBul(b.dataset.konRota!)); });
            g.querySelectorAll<HTMLElement>('[data-kon-teslim]').forEach(b => {
                b.onclick = () => this.b.niyet({ t: 'kontratTeslim', kod: b.dataset.konTeslim! });
            });
            g.querySelectorAll<HTMLElement>('[data-han-gemi-sec]').forEach(b => {
                b.onclick = () => this.b.niyet({ t: 'gemiSec', id: Number(b.dataset.hanGemiSec) });
            });
            g.querySelectorAll<HTMLElement>('[data-han-gemi-insa]').forEach(b => {
                b.onclick = () => this.b.niyet({ t: 'gemiInsa', id: Number(b.dataset.hanGemiInsa) });
            });
        });
    }

    /** Co-op Build İncele penceresi: arkadaşının gemi ızgarasını, değerlerini ve Eşsiz parçalarını salt-okunur gösterir. */
    inceleGoster(p: IncelePaketi): void {
        this.inceleEl?.remove();
        const gm = gemiTanim(p.gemi);
        const takili = new Set(p.izgara.map(z => z.p));
        const essizler = p.parcalar.filter(q => takili.has(q.id) && q.essiz && ESSIZLER[q.essiz]);
        const essizHtml = essizler.length
            ? `<div class="etiket-k" style="margin-top:8px">Takılı Eşsizler</div>`
              + essizler.map(q => `<div class="kucuk essiz-kural">✦ <b>${ESSIZLER[q.essiz!].ad}:</b> ${ESSIZLER[q.essiz!].kural}</div>`).join('')
            : '';
        const el = this.inceleEl = document.createElement('div');
        el.className = 'incele-ortu';
        el.innerHTML = `<div class="incele-kutu">
            <div class="satir" style="margin-bottom:8px">
                <div><b>${p.ad}</b> <span class="kucuk soluk">· ${gm.ad} (${gm.rol})</span></div>
                <span class="ara"></span>
                <button class="dugme ikincil kucuk-d" data-inc-kapat>×</button>
            </div>
            <div class="incele-govde">
                ${izgaraOnizlemeSvg(p.gemi, p.parcalar, p.izgara, p.acilan, p.yapi)}
                <div class="incele-yan">
                    <div class="gp-degerler" style="grid-template-columns:1fr 1fr">
                        <div><span>Can</span><b>${sayi(p.yapi.maxCan)}</b></div>
                        <div><span>Kalkan</span><b>${sayi(p.yapi.maxKalkan)}</b></div>
                        <div><span>Hız</span><b>${sayi(p.yapi.hiz)}</b></div>
                        <div><span>Yenileme</span><b>+${sayi(p.yapi.yenileme)}/sn</b></div>
                    </div>
                    <div class="kucuk soluk" style="margin-top:6px">Takılı silah: <b>${p.yapi.silahlar.length}</b> · Parça: <b>${p.izgara.length}</b></div>
                    ${essizHtml}
                </div>
            </div>
        </div>`;
        const kapat = () => { el.remove(); if (this.inceleEl === el) this.inceleEl = null; cikar(); };
        const cikar = this.b.yon.katman(kapat);   // Esc yalnız bunu kapatır, hedefi bıraktırmaz
        el.addEventListener('click', (e) => { if (e.target === el) kapat(); });
        el.querySelector('[data-inc-kapat]')!.addEventListener('click', kapat);
        this.b.yon.kok.appendChild(el);
    }

    // ---------------------------------------------------------------- Yeni özellik sarı işaretleri (T12-T13)

    private ozellikGoruldu(...ozellikler: Ozellik[]): void {
        let degisti = false;
        for (const o of ozellikler) if (this.gorulmemis.delete(o)) degisti = true;
        if (degisti && this.gorulmemisPilot) yeniOzellikYaz(localStorage, this.gorulmemisPilot, this.gorulmemis);
        this.noktalariSenkronla();
    }

    private pencereAcildi(id: string): void {
        if (id === 'gemi') this.yeniParcaNokta = false;
        else if (id === 'gorev') this.ozellikGoruldu('gorev');
        else if (id === 'ekip') this.ozellikGoruldu('parti');
        else if (id === 'tuccar') this.ozellikGoruldu('ikmal');
        else if (id === 'harita') this.ozellikGoruldu('sistem');
        this.noktalariSenkronla();
    }

    private noktalariSenkronla(): void {
        const g = this.gorulmemis;
        this.b.yon.nokta('gorev', g.has('gorev'));
        this.b.yon.nokta('ekip', g.has('parti'));
        this.b.yon.nokta('tuccar', g.has('ikmal') || g.has('lab') || g.has('birlestir') || g.has('sinyal') || g.has('tersane'));
        this.b.yon.nokta('harita', g.has('sistem') || g.has('galaksi'));
        this.b.yon.nokta('gemi', this.yeniParcaNokta || g.has('tersane'));
        this.gemi.tersaneYeniAyarla(g.has('tersane'), () => this.ozellikGoruldu('tersane'));
        this.p.gorev.el.classList.toggle('yeni-sari-pen', g.has('gorev'));
    }

    private yeniAcilanlariKontrolEt(ben: BenPaketi, sis: string): void {
        if (this.gorulmemisPilot !== ben.kayit.ad) {
            this.gorulmemisPilot = ben.kayit.ad;
            this.gorulmemis = yeniOzellikOku(localStorage, ben.kayit.ad);
            this.oncekiAcik = null;
        }
        const simdiAcik = new Set<Ozellik>();
        for (const o of SARI_OZELLIKLER) if (acikMi(o, ben.kayit, sis)) simdiAcik.add(o);
        if (this.oncekiAcik === null) {
            this.oncekiAcik = simdiAcik;
            this.noktalariSenkronla();
            return;
        }
        const yeni = [...simdiAcik].filter(o => !this.oncekiAcik!.has(o));
        this.oncekiAcik = simdiAcik;
        if (yeni.length > 0) {
            const guncel = ozellikGorulmemisEkle(this.gorulmemis, yeni, sis);
            if (guncel.size !== this.gorulmemis.size) {
                this.gorulmemis = guncel;
                yeniOzellikYaz(localStorage, this.gorulmemisPilot, this.gorulmemis);
            }
        }
        this.noktalariSenkronla();
    }

    // ---------------------------------------------------------------- Ganimet

    /** Yeni parça: 'ben' farkından. İlk paket sayılmaz. */
    benDegisti(ben: BenPaketi): void {
        const idler = new Set(ben.kayit.parcalar.map(p => p.id));
        if (this.gorulenParca) {
            for (const p of ben.kayit.parcalar) {
                if (this.gorulenParca.has(p.id)) continue;
                this.ganimetSatiri(`${ikon(p.tur, 14)}<span>${parcaAdi(p)}</span>`, p.n);
                if (!this.p.gemi.acik) this.yeniParcaNokta = true;
            }
        }
        this.lab.guncelle(ben.kayit);
        const { maden } = ben.kayit;
        if (this.sonMaden) for (const m of MADEN_TURLERI) if (maden[m] > this.sonMaden[m]) this.ganimetSatiri(`${tas(m)}<span>+${sayi(maden[m] - this.sonMaden[m])} ${MADENLER[m].ad}</span>`, -1);
        this.sonMaden = maden;
        this.p.durum.govde.querySelector('[data-maden]')!.innerHTML = MADEN_TURLERI.filter(m => maden[m]).map(m => `<span title="${MADENLER[m].ad}">${tas(m, 13)}${sayi(maden[m])}</span>`).join('');
        for (const h of ben.kayit.halkalar) if (this.gorulenHalka && !this.gorulenHalka.has(h.id)) this.ganimetSatiri(`${ikon('halka', 14)}<span>${HALKALAR[h.tur].ad}</span>`, -1);
        this.gorulenHalka = new Set(ben.kayit.halkalar.map(h => h.id));
        this.gorulenParca = idler;
        this.takas.tazele();
        this.gemi.guncelle(ben);
        if (this.sonHikaye !== null && ben.kayit.hikaye > this.sonHikaye && !ben.kayit.serbest) {
            const acilanlar = yeniAcilan(this.sonHikaye, ben.kayit.hikaye);
            const adlar: string[] = [];
            for (const o of acilanlar) {
                const ad = OZELLIK_ADI[o];
                if (ad) adlar.push(ad);
            }
            if (adlar.length) this.b.mesaj?.(`${adlar[0]} açıldı`);
            this.ayarlar();
        }
        this.noktalariSenkronla();
        this.sonHikaye = ben.kayit.hikaye;
    }

    private krediAkisi(me: OyuncuSatiri | null): void {
        if (!me) return;
        if (this.sonKredi !== null && me.kr > this.sonKredi) {
            this.krediBirikim += me.kr - this.sonKredi;
            const simdi = performance.now();
            // Art arda gelen Kredi tek satırda toplanır.
            if (!this.krediSatiri || simdi - this.krediZaman > 2000 || !this.krediSatiri.isConnected) {
                this.krediBirikim = me.kr - this.sonKredi;
                this.krediSatiri = this.ganimetSatiri('', -1);
            }
            this.krediZaman = simdi;
            this.krediSatiri.dataset.t = String(simdi);
            this.krediSatiri.innerHTML = `${ikon('kredi', 14)}<span>+${sayi(this.krediBirikim)} Kredi</span>`;
        }
        this.sonKredi = me.kr;
    }

    private ganimetSatiri(html: string, n: number): HTMLElement {
        const liste = this.p.ganimet.govde.querySelector('.ganimet-liste')!;
        const el = document.createElement('div');
        el.className = `g-satir ${n >= 0 ? `n${n}` : 'vurgu'}`;
        el.innerHTML = html;
        el.dataset.t = String(performance.now());
        liste.prepend(el);
        while (liste.children.length > 8) liste.lastElementChild!.remove();
        return el;
    }

    private ganimetSoldur(): void {
        const simdi = performance.now();
        this.p.ganimet.govde.querySelectorAll<HTMLElement>('.g-satir').forEach(el => {
            const yas = simdi - Number(el.dataset.t);
            if (yas > 7000) el.remove();
            else el.classList.toggle('sonuyor', yas > 6000);
        });
    }

    // ---------------------------------------------------------------- Ayarlar

    /** Kontrol şeması değişince etiketler, tuşlar ve uçuş birlikte döner (basılı yön main.ts'te bırakılır). */
    semaDegistir(s: Sema): void {
        semaYaz(s);
        this.ayarlar();
        if (this.b.bag.ben) this.gemi.guncelle(this.b.bag.ben);
    }

    private ayarlar(): void {
        const g = this.p.ayarlar.govde;
        const SES_ADI = { ana: 'Ana ses', savas: 'Savaş', arayuz: 'Arayüz', ortam: 'Uzay ve uçuş', telsiz: 'Telsiz' } as const;
        const sa = ses.ayar;
        const efY = Math.round(efektYogunlukGetir() * 100);
        g.innerHTML = `
            <div class="satir"><span class="etiket-k" style="width:110px">Arayüz boyu</span>
                <input type="range" min="80" max="150" step="5" value="${Math.round(this.b.yon.olcek * 100)}" style="flex:1" data-olcek>
                <span data-olcek-y>${Math.round(this.b.yon.olcek * 100)}%</span></div>
            ${(Object.keys(SES_ADI) as (keyof typeof SES_ADI)[]).map(k => `<div class="satir"><span class="etiket-k" style="width:110px">${SES_ADI[k]}</span>
                <input type="range" min="0" max="100" step="5" value="${Math.round(sa[k] * 100)}" style="flex:1" data-ses="${k}" aria-label="${SES_ADI[k]}">
                <span data-ses-y="${k}">${Math.round(sa[k] * 100)}%</span>${k === 'ana' ? `<button class="dugme ikincil kucuk-d" data-sessiz>${sa.sessiz ? 'Kapalı' : 'Açık'}</button>` : ''}</div>`).join('')}
            <div class="satir"><span class="etiket-k" style="width:110px">Efekt yoğunluğu</span>
                <input type="range" min="20" max="100" step="5" value="${efY}" style="flex:1" data-efekt>
                <span data-efekt-y>${efY}%</span></div>
            <div class="satir"><span class="etiket-k" style="width:110px">Ekran sarsıntısı</span>
                <input type="range" min="0" max="100" step="5" value="${sarsintiAyari()}" style="flex:1" data-sarsinti>
                <span data-sarsinti-y>${sarsintiAyari()}%</span></div>
            <div class="satir"><span class="etiket-k" style="width:110px">Parlamaları azalt</span>
                <button class="dugme ikincil kucuk-d" data-parlama>${parlamaAz() ? 'Açık' : 'Kapalı'}</button></div>
            <div class="satir"><span class="etiket-k" style="width:110px">Kontrol</span>
                ${(['wasd', 'fare'] as const).map(s => `<button class="dugme kucuk-d${s === sema() ? ' secili' : ' ikincil'}" data-sema="${s}">${s === 'wasd' ? 'Klavye' : 'Fare'}</button>`).join('')}</div>
            <div class="satir"><button class="dugme ikincil" data-sifirla>Yerleşimi sıfırla</button></div>
            <div class="satir"><span class="etiket-k" style="width:110px">Pilot</span><span data-ad>${this.b.bag.ad}</span><span class="ara"></span>
                <button class="dugme ikincil kucuk-d" data-kod>Pilot kodu</button><button class="dugme ikincil kucuk-d" data-adi>Değiştir</button></div>
            <div class="kucuk" data-kod-yazi hidden style="user-select:all;word-break:break-all"></div>
            <div class="etiket-k" style="margin-top:10px">Tuşlar</div>
            <div class="kucuk soluk" style="line-height:1.6">${tusListesi(sema()).filter(q => !q.oz || this.acik(q.oz)).map(q => `<b>${q.tus.join(' ')}</b>: ${q.ad}`).join(' · ')}${this.b.bag.god ? ' · <b>F2</b>: GOD' : ''}</div>`;
        g.querySelectorAll<HTMLElement>('[data-sema]').forEach(b => { b.onclick = () => this.semaDegistir(b.dataset.sema as Sema); });
        const r = g.querySelector<HTMLInputElement>('[data-olcek]')!;
        r.oninput = () => { this.b.yon.olcekAyarla(Number(r.value) / 100); yaz(g.querySelector('[data-olcek-y]'), `${r.value}%`); };
        const sBtn = g.querySelector<HTMLElement>('[data-sessiz]')!;
        // Sürgü bırakılınca o hattan bir örnek çalar
        const ORNEK = { ana: 'lazer', savas: 'patlama_kucuk', arayuz: 'parca_tak', ortam: 'tarama', telsiz: 'telsiz_ac' } as const;
        g.querySelectorAll<HTMLInputElement>('[data-ses]').forEach(el => {
            const k = el.dataset.ses as keyof typeof SES_ADI;
            el.oninput = () => {
                ses.ac();
                ses.ayarla({ [k]: Number(el.value) / 100, ...(k === 'ana' && Number(el.value) > 0 ? { sessiz: false } : {}) });
                yaz(g.querySelector(`[data-ses-y="${k}"]`), `${el.value}%`);
                yaz(sBtn, ses.ayar.sessiz ? 'Kapalı' : 'Açık');
            };
            el.onchange = () => ses.cal(ORNEK[k]);
        });
        sBtn.onclick = () => {
            ses.ac();
            ses.ayarla({ sessiz: !ses.ayar.sessiz });
            yaz(sBtn, ses.ayar.sessiz ? 'Kapalı' : 'Açık');
        };
        const er = g.querySelector<HTMLInputElement>('[data-efekt]')!;
        er.oninput = () => {
            efektYogunlukAyarla(Number(er.value) / 100);
            yaz(g.querySelector('[data-efekt-y]'), `${er.value}%`);
        };
        const sars = g.querySelector<HTMLInputElement>('[data-sarsinti]')!;
        sars.oninput = () => {
            const v = sarsintiAyari(Number(sars.value));
            sceneManager.sarsinti.carpan = v / 100;
            yaz(g.querySelector('[data-sarsinti-y]'), `${v}%`);
        };
        sars.onchange = () => sceneManager.sarsinti.ekle(0.6);   // bırakınca bir kez dene
        const pr = g.querySelector<HTMLElement>('[data-parlama]')!;
        pr.onclick = () => { parlamaAzAyarla(!parlamaAz()); pr.textContent = parlamaAz() ? 'Açık' : 'Kapalı'; };
        g.querySelector<HTMLElement>('[data-sifirla]')!.onclick = () => this.b.yon.sifirla();
        // Aynı pilotu başka tarayıcıda açmak için: istenince görünür, ekran paylaşırken kendiliğinden görünmez
        g.querySelector<HTMLElement>('[data-kod]')!.onclick = () => {
            const y = g.querySelector<HTMLElement>('[data-kod-yazi]')!;
            y.hidden = !y.hidden;
            y.textContent = y.hidden ? '' : anahtarOku(localStorage, this.b.bag.ad);
        };
        g.querySelector<HTMLElement>('[data-adi]')!.onclick = () => { this.p.ayarlar.kapat(); pilotDegistir(); };
    }

    // ---------------------------------------------------------------- GOD

    private godIskelet(): void {
        const p = this.p.god;
        if (!p) return;
        const komutlar: [string, string][] = [
            ['suru 20', 'Düşman 20'], ['suru 300', 'Düşman 300'], ['elit', 'Elit'], ['boss', 'Boss'], ['oldur', 'Öldür'],
            ['gec', 'Sistemi temizle'], ['kaybet', 'Gemim düşsün'], ['olumsuz', 'Ölümsüz'],
            ['hiz', 'Hız ×3'], ['sarj', 'Şarj'], ['kredi 15000', '+15.000 Kredi'], ['yakit 170', 'Öz Tam'], ['yakit 0', 'Öz 0'],
            ['gemi 1', '1:Saka'], ['gemi 2', '2:Gölge'], ['gemi 3', '3:Atmaca'], ['gemi 4', '4:Burç'], ['gemi 5', '5:Turna'],
            ['halka derin', 'H:Derin'], ['halka sessiz', 'H:Sessiz'], ['halka asiri', 'H:Aşırı'], ['sema', 'Tüm Şema'], ['lanetli', 'Kararsız'],
            ['essiz', 'Eşsiz Ver'], ['maden hepsi 50', '+50 Maden'],
            ['parca', 'Rastgele parça'], ['parca coklu 0', 'Çoğaltıcı'], ['parca plaka 0', 'Plaka'], ['sifirla', 'Kaydı sıfırla'],
        ];
        p.govde.innerHTML = `<div>${komutlar.map(([k, ad]) => `<button class="dugme ikincil kucuk-d" data-k="${k}">${ad}</button>`).join('')}
            <button class="dugme ikincil kucuk-d" data-sayac-sifirla>Süre sıfırla</button></div>
            <input placeholder="komut: parca lazer 4 · suru 300 · isinla Sultanhanı/2" data-girdi>
            <div class="olcum" data-olcum></div>`;
        const calistir = (s: string) => {
            const [k, ...a] = s.trim().split(/\s+/);
            if (k) this.b.niyet({ t: 'god', k, a });
        };
        p.govde.querySelectorAll<HTMLElement>('[data-k]').forEach(b => { b.onclick = () => calistir(b.dataset.k!); });
        p.govde.querySelector<HTMLElement>('[data-sayac-sifirla]')!.onclick = () => {
            this.sureSayac = { savas: 0, yol: 0, han: 0, ocak: 0, sonT: performance.now() };
        };
        const g = p.govde.querySelector<HTMLInputElement>('[data-girdi]')!;
        g.onkeydown = (e) => { if (e.key === 'Enter') { calistir(g.value); g.value = ''; } e.stopPropagation(); };
    }

    private godOlcum(d: DurumPaketi): void {
        if (!this.p.god?.acik) return;
        const o = this.b.olcum();
        const me = d.g.find(x => x.id === this.b.bag.id);
        const s = this.sureSayac;
        const top = Math.max(0.1, s.savas + s.yol + s.han + s.ocak);
        const yz = (v: number) => Math.round((v / top) * 100);
        yama(this.p.god.govde.querySelector('[data-olcum]') as HTMLElement,
            `FPS ${o.fps} · GPU ${o.gpu} ms · ping ${this.b.bag.ping} ms · ağ ${this.b.bag.kbps.toFixed(1)} KB/s<br>`
            + `Düşman ${this.b.ist.suru.size} · Elit/Boss ${d.e.length} · POI ${d.poi.length} · hız ${me?.v ?? 0} br/sn<br>`
            + `çizim çağrısı ${o.cagri} · üçgen ${sayi(o.ucgen)}<br>`
            + `${d.w.sis} · ${d.w.bad ?? 'Açık Uzay'} · Öz ${d.gx.yk.toFixed(1)}<br>`
            + `Süre (${Math.round(top)}s): Av %${yz(s.savas)} · Kurma %${yz(s.ocak + s.han)} · Yol %${yz(s.yol)}`);
    }

    pencere(id: string): Pencere | undefined {
        return this.p[id];
    }
}

export { parcaKarti, NADIRLIK };
