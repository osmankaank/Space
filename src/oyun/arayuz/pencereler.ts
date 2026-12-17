// Oyunun pencereleri (§8, §9). Her biri yüzen bir Pencere'nin içini doldurur.
// Sık değişen sayılar ve çubuklar doğrudan güncellenir; iskelet yalnızca
// yapısı değişince yeniden kurulur (düğmeler titremesin).

import { DUSMAN_BAYRAK, type BenPaketi, type DurumPaketi, type Gx, type IncelePaketi, type OyuncuSatiri } from '../../../shared/oyun/ag';
import { BIYOM_ADI } from '../../../shared/oyun/biyom';
import { SICRAMA_HAZIRLIK, type Niyet } from '../../../shared/oyun/evren';
import { GK, sistemBul, sistemKodu, sistemUret, sistemYerleri, uzaklik, yakitBedeli, yerCoz, type YerTanim } from '../../../shared/oyun/galaksi';
import { ACILIS_ADIM, PERDE_ADI, adimBul, hikayeYeri } from '../../../shared/oyun/hikaye';
import { MAX_AKTIF_KONTRAT } from '../../../shared/oyun/kontrat';
import { SISTEM_YARICAPI, YILDIZLAR } from '../../../shared/oyun/sistem';
import { SC, mesafeYaz, scHizC } from '../../../shared/oyun/supercruise';
import { D, seviyeCan } from '../../../shared/oyun/denge';
import {
    BILE_ADIM, BILE_KREDI, BILE_OZ, BIRLESTIRME_BEDELI, CUBUK_TUSLARI, DOV_OZ, ESSIZLER, KALITE_MAX, NADIRLIK, SOK_OZ, TURLER,
    gemiTanim, parcaAdi, satisFiyati, type Nadirlik, type Parca, type SilahYapi, type TurId,
} from '../../../shared/oyun/parca';
import { URETICILER, tersane } from '../../../shared/oyun/uretici';
import { anahtarOku, type Baglanti } from '../baglanti';
import type { Istemci } from '../istemci';
import { ses } from '../ses';
import { sceneManager } from '../../rendering/SceneManager';
import { parlamaAz, parlamaAzAyarla, sarsintiAyari } from '../../vfx/sarsinti';
import { efektYogunlukAyarla, efektYogunlukGetir } from '../patlamaVfx';
import { GalaksiPenceresi, ganimetNokta } from './galaksi';
import { GemiPenceresi, centik, gemiSiluetSvg, izgaraOnizlemeSvg, parcaKarti, parcaSirala, scrollKoru, silahOzeti, ureticiRozeti, ureticiSirasi } from './gemi';
import { HikayeAni } from './hikayeAni';
import { gorunurPencereler } from './kademe';
import { pilotDegistir } from './pilotSec';
import { Telsiz } from './telsiz';
import { ikon } from './ikonlar';
import type { Pencere, PencereYoneticisi } from './pencere';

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
    scGazAyarla(gaz: number): void;
    /** Tahmin edilen kendi konumum. */
    benimKonum(): {
        x: number; z: number; yon?: number; hiz?: number; gaz?: number; cekim?: number;
        kutleKilit?: boolean; yakinGovde?: string | null; kilitMesafe?: number;
    } | null;
    olcum(): { fps: number; gpu: number; cagri: number; ucgen: number };
    /** Dünya konumunun ekran-uzayı yönü (derece; 0 = yukarı, saat yönünde). */
    ekranYon(wx: number, wz: number): number | null;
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
/** Yerin okunur adı (G3): han, `KOD · Kızıl Dev yakını`, `KOD · Alfa — Kayalık`, hikâye yeri `KOD · Sessiz Kervan`. */
export function yerAdi(kod: string): string {
    const c = yerCoz(kod);
    if (!c) return sistemBul(kod)?.ad ?? kod;
    return c.yer.tur === 'han' ? c.sistem.ad : `${c.sistem.ad} · ${c.yer.ad}`;
}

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
    readonly galaksi: GalaksiPenceresi;
    private gorulenParca: Set<string> | null = null;
    private sonKredi: number | null = null;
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
    /** Sistemin içinde seçilen yer (G3, Yıldız haritası): J oraya götürür. */
    yerHedef: string | null = null;
    /** Takip ettiğim pilotun en son görülen yeri: aynı sistemde başka yere geçince oraya hedef seçilir. */
    private liderIzi = '';
    /** Eylem çubuğunda basılan kutu: kaymazsa tıklama, kayarsa (yalnızca Q-R) başka kutuya taşınır. */
    private cubukBas: { i: number; x: number; y: number; hayalet: HTMLElement | null } | null = null;
    /** Kesintisiz Supercruise koyu cam HUD şeridi (gaz/FTL/Nav Hedefi varken görünür). */
    private scHud!: HTMLElement;
    /** Kendini İmha 2 adımlı onay zamanlayıcısı. */
    private imhaOnayT = 0;
    /** Otomatik Adaptive Radar yarıçapı & merkezi. */
    private radarR = 5_500;
    private radarCx = 0;
    private radarCz = 0;
    /** Yörünge kilidi: harita bu gök cisminin (poi kodu) üstüne sabitlenir. */
    private yorungeKilit: string | null = null;
    /** Arkadaş sürümü zaman payı ölçümü (hedef: ≥%60 av, ≥%20 kurma, ≤%15 yol). */
    private sureSayac = { savas: 0, yol: 0, han: 0, ocak: 0, sonT: performance.now() };
    private hanSekme: 'tuccar' | 'ocak' | 'birlestir' | 'kontrat' | 'tersane' = 'tuccar';
    private ocakSecili: string | null = null;
    private birlestirYuva: (string | null)[] = [null, null, null];
    private birlestirAnim = false;
    private inceleEl: HTMLElement | null = null;

    constructor(private b: Baglam) {
        const y = b.yon;
        const ekle = (id: string, baslik: string, ik: string, yer: Pencere['ayar']['yer'], acik: boolean, ek: Partial<Pencere['ayar']> = {}) =>
            (this.p[id] = y.ekle({ id, baslik, ikon: ik, yer, acik, ...ek }));

        ekle('durum', 'Durum', 'durum', { sol: 12, alt: 12 }, true, { genislik: 260, sinif: 'durum-pen' });
        ekle('eylem', 'Eylem çubuğu', 'eylem', { orta: 0, alt: 12 }, true);
        ekle('gorev', 'Navigasyon', 'gorev', { orta: 0, ust: 8 }, true, { genislik: 360, sinif: 'gorev-pen' });
        ekle('hedef', 'Hedef', 'hedef', { sol: 12, alt: 176 }, true, { genislik: 260 });
        ekle('mini', 'Mini harita', 'mini', { sag: 12, ust: 8 }, true);
        ekle('ganimet', 'Ganimet', 'ganimet', { sag: 12, ust: 296 }, true, { genislik: 220 });
        ekle('ekip', 'Ekip', 'ekip', { sol: 12, ust: 8 }, false, { tus: 'p', genislik: 280 });
        ekle('gemi', 'Gemi', 'gemi', { orta: -140, ust: 140 }, false, { tus: 'g' });
        ekle('yildiz', 'Yıldız haritası', 'yildiz', { orta: 0, ust: 150 }, false, { tus: 'm' });
        ekle('galaksi', 'Galaksi haritası', 'galaksi', { orta: 0, ust: 70 }, false, { tus: 'h', genislik: 822 });
        // Tüccar yıldız haritasının (ust 150, ~340 boy) altında durur.
        ekle('tuccar', 'İstasyon Merkezi', 'tuccar', { orta: 0, ust: 120 }, false, { durumsal: true, tus: 'f', genislik: 520 });
        ekle('ayarlar', 'Ayarlar', 'ayarlar', { orta: 0, ust: 160 }, false, { tus: 'o', genislik: 300 });
        if (b.bag.god) ekle('god', 'GOD', 'god', { sol: 12, ust: 150 }, false, { tus: 'f2', genislik: 260, sinif: 'god-pen' });

        y.kisitla(gorunurPencereler('uyanis'));   // pilot gelene kadar boş ekran

        this.gemi = new GemiPenceresi(this.p.gemi, n => b.niyet(n), () => b.yon.olcek);
        this.p.yildiz.onAc = () => this.yildiz();
        this.galaksi = new GalaksiPenceresi(this.p.galaksi, () => b.yon.olcek, {
            burasi: () => (b.bag.yerKodu ? sistemKodu(b.bag.yerKodu) : null),
            sicra: (kod) => { b.niyet({ t: 'sicra', kod }); if (kod) this.p.galaksi.kapat(); },
            hazirlik: () => b.bag.gx?.hd ?? null,
            pilotlar: () => (b.bag.d ? b.bag.pilotlar.filter(r => r[0] !== b.bag.id) : []),
            takip: () => b.bag.gx?.tk ?? null,
            yakit: () => b.bag.gx?.yk ?? null,
            hikaye: () => this.hikayeHedefi(),
        });
        this.p.galaksi.onAc = () => this.galaksi.ac();
        if (this.p.galaksi.acik) this.galaksi.ac();   // açık kaydedilmişse onAc çağrılmaz
        this.iskeletler();
    }

    /** Galaksi haritası penceresi açık mı (ana sahne GPU kısıtlaması için). */
    gemiAcik(): boolean { return this.p.gemi.acik; }
    istasyonAcik(): boolean { return this.p.tuccar.acik; }
    acilista(): boolean { return !this.b.bag.ben || !!gorunurPencereler(adimBul(this.b.bag.ben.kayit.hikaye).kod); }

    galaksiAcik(): boolean {
        return this.p.galaksi?.acik ?? false;
    }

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
            <div class="satir"><span class="etiket-k" style="width:44px">Öz</span>${cubuk('yakit', 'yak')}</div>
            <div class="satir" data-isi-satir style="display:none"><span class="etiket-k" style="width:44px">Isı</span>${cubuk('tehlike ince', 'isi')}</div>
            <div class="satir"><span class="ara"></span>
                <span class="vurgu">${ikon('kredi', 15)}</span><span class="buyuk" data-kredi>0</span></div>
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
            <div class="satir">${cubuk('tehlike ince', 'hc')}</div>`;
        this.p.mini.govde.innerHTML = `<canvas width="200" height="200" style="display:block;cursor:crosshair"></canvas>`;
        const tuval = this.p.mini.govde.querySelector('canvas')!;
        tuval.addEventListener('pointerdown', (e) => {
            const r = tuval.getBoundingClientRect();
            const x = this.radarCx + ((e.clientX - r.left) / r.width * 2 - 1) * this.radarR;
            const z = this.radarCz + ((e.clientY - r.top) / r.height * 2 - 1) * this.radarR;
            this.b.git(x, z);
        });
        this.p.ganimet.govde.innerHTML = `<div class="ganimet-liste"></div>`;
        this.p.gorev.govde.addEventListener('click', (e) => {
            const el = e.target as HTMLElement;
            if (el.closest('[data-hikaye]')) { this.hikayeAc(); return; }
            const arenaBtn = el.closest<HTMLElement>('[data-arena-obj]');
            if (arenaBtn) {
                this.b.niyet({ t: 'arenaSec', objId: arenaBtn.dataset.arenaObj!, devam: arenaBtn.dataset.arenaDevam === '1' });
                return;
            }
            const objBtn = el.closest<HTMLElement>('[data-obj-id]');
            if (objBtn) {
                this.b.niyet({ t: 'objEtkilesim', objId: objBtn.dataset.objId!, dugumId: objBtn.dataset.dugumId || undefined });
                return;
            }
            const kbBtn = el.closest<HTMLElement>('[data-kb-obj]');
            if (kbBtn) {
                this.b.niyet({ t: 'karaborsaAl', objId: kbBtn.dataset.kbObj!, i: Number(kbBtn.dataset.kbI) });
                return;
            }
            const objGit = el.closest<HTMLElement>('[data-obj-git]');
            if (objGit) {
                const [ox, oz] = objGit.dataset.objGit!.split(',').map(Number);
                if (Number.isFinite(ox) && Number.isFinite(oz)) this.b.git(ox, oz);
                return;
            }
            const rota = el.closest<HTMLElement>('[data-rota]');
            if (rota) { this.galaksi.hedefSec(sistemBul(rota.dataset.rota!)); this.p.galaksi.ac(); return; }
            if (el.closest('[data-kefaret]')) this.b.niyet({ t: 'kefaret' });
        });

        // Hızlı Uçuş & Rota HUD şeridi (§8 sade sözlük)
        this.scHud = document.createElement('div');
        this.scHud.className = 'sc-hud kapali';
        this.scHud.innerHTML = `
            <div class="sc-sol">
                <div class="etiket-k" data-sc-mod>HIZLI UÇUŞ</div>
                <div class="sc-hiz" data-sc-hiz>0 br/sn</div>
                <div class="kucuk soluk" data-sc-cekim>Serbest uzay</div>
            </div>
            <div class="sc-orta">
                <div class="satir kucuk"><span class="soluk">Gaz (Shift / S · C %75 · X 0)</span><span class="ara"></span><b data-sc-gaz>%0</b></div>
                <div class="sc-gaz-ray" data-sc-ray title="Sürükle veya tıkla: hız ayarı">
                    <div class="sc-mavi-bolge"></div>
                    <div class="sc-gaz-dolgu" data-sc-dolgu></div>
                </div>
                <div class="satir kucuk" style="margin-top:4px">
                    <span class="soluk" data-sc-hedef>Hedef yok (M)</span>
                </div>
            </div>
            <div class="sc-sag">
                <button class="dugme ikincil kucuk-d" data-sc-x title="Gazı 0'a indirip normal uçuşa dön (X)">X · Yavaşla</button>
            </div>`;
        this.b.yon.kok.appendChild(this.scHud);
        const ray = this.scHud.querySelector<HTMLElement>('[data-sc-ray]')!;
        const gazOku = (e: PointerEvent) => {
            const rr = ray.getBoundingClientRect();
            this.b.scGazAyarla(Math.max(0, Math.min(1, (e.clientX - rr.left) / Math.max(1, rr.width))));
        };
        ray.onpointerdown = (e) => { ray.setPointerCapture(e.pointerId); gazOku(e); };
        ray.onpointermove = (e) => { if (e.buttons & 1) gazOku(e); };
        this.scHud.querySelector<HTMLElement>('[data-sc-x]')!.onclick = () => this.b.scGazAyarla(0);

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
        const hudAcik = d.gx.yd <= 0 && (ftl || !!me?.hp || !!this.yerHedef);

        if (ben) this.b.yon.kisitla(gorunurPencereler(adimBul(ben.kayit.hikaye).kod));
        this.telsiz.el.classList.toggle('ust', !this.p.gorev.acik || this.p.gorev.el.classList.contains('kademe'));
        this.p.hedef.el.classList.toggle('bos', (me?.k ?? null) === null);
        this.p.ganimet.el.classList.toggle('bos', !this.p.ganimet.govde.querySelector('.g-satir'));
        this.scHud.classList.toggle('kapali', !hudAcik);
        this.p.eylem.el.style.opacity = ftl ? '0.28' : '';
        this.p.hedef.el.style.opacity = ftl ? '0.28' : '';

        if (hudAcik) this.scHudGuncelle(d, me, loc);
        this.durum(d, me);
        this.eylem(d, me, ben);
        this.gorev(d, me);
        this.hedef(d, me);
        this.ekip(d);
        this.yerHedefGuncelle(d);
        this.yildiz();
        this.tuccar(d, ben);
        const govde = me ? me.can + me.kal : 0;
        if (govde < this.sonGovde) this.hasarZamani = performance.now();
        this.sonGovde = govde;
        this.hikaye(ben);
        this.krediAkisi(me);
        this.ganimetSoldur();
        this.galaksi.guncelle();
        const han = d.gx.hn === 1;
        const simdi = performance.now();
        const dtS = Math.min(0.5, Math.max(0, (simdi - this.sureSayac.sonT) / 1000));
        this.sureSayac.sonT = simdi;
        if (this.p.gemi.acik || (this.p.tuccar.acik && this.hanSekme === 'ocak')) this.sureSayac.ocak += dtS;
        else if (han) this.sureSayac.han += dtS;
        else if (d.gx.yd > 0 || ftl) this.sureSayac.yol += dtS;
        else this.sureSayac.savas += dtS;
        if (this.p.god) this.godOlcum(d);
        this.gemi.izin(han, han, han ? tersane(d.w.sis) : null);
    }

    private scHudGuncelle(d: DurumPaketi, me: OyuncuSatiri | null, loc: ReturnType<Baglam['benimKonum']>): void {
        const hiz = loc?.hiz ?? me?.v ?? 0;
        const gaz = loc?.gaz ?? me?.gaz ?? 0;
        const cekim = loc?.cekim ?? me?.ck ?? 0;
        const ftl = hiz > SC.FTL_ESIK;
        yaz(this.scHud.querySelector('[data-sc-mod]'), ftl ? 'HIZLI UÇUŞ' : gaz > 0.02 ? 'HIZLANIŞ' : 'ROTA');
        yaz(
            this.scHud.querySelector('[data-sc-hiz]'),
            ftl ? `${scHizC(hiz).toFixed(1).replace('.', ',')}c` : `${Math.round(hiz)} br/sn`,
        );
        const cekEl = this.scHud.querySelector<HTMLElement>('[data-sc-cekim]')!;
        if (loc?.kutleKilit) {
            yaz(cekEl, `Yakın alan · ${loc.yakinGovde ?? 'Gök cismi'} (${mesafeYaz(loc.kilitMesafe ?? 0)})`);
            cekEl.classList.add('uyari-k');
        } else {
            yaz(cekEl, cekim > 0.25 ? 'Yavaşlıyor' : 'Serbest uzay');
            cekEl.classList.toggle('uyari-k', cekim > 0.45);
        }
        yaz(this.scHud.querySelector('[data-sc-gaz]'), `%${Math.round(gaz * 100)}`);
        doldur(this.scHud.querySelector('[data-sc-dolgu]'), gaz);

        const hedefKod = me?.hp ?? this.yerHedef;
        const hedef = hedefKod ? d.poi.find(q => q.kod === hedefKod) : null;
        const hedefEl = this.scHud.querySelector('[data-sc-hedef]')!;
        if (hedef && (loc || me)) {
            const x = loc?.x ?? me!.x, z = loc?.z ?? me!.z;
            const dist = Math.hypot(hedef.x - x, hedef.z - z);
            const mes = mesafeYaz(dist);
            const eta = hiz > 25 ? Math.round(dist / hiz) : 999;
            yaz(hedefEl, `${hedef.ad.split(' — ')[0]} · ${mes}${eta < 999 ? ` · ${eta > 99 ? '99+' : eta} sn` : ''}`);
        } else {
            yaz(hedefEl, 'Hedef seç: M veya radara tıkla · Shift: hızlan');
        }
    }

    /** Otomatik Adaptive Radar: gezegen/savaş alanında ~5 km taktik görünüm, hızlandıkça tüm sisteme (260 ls) pürüzsüz genişler. */
    miniCiz(): void {
        const d = this.b.bag.d;
        if (!d || !this.p.mini.acik) return;
        const c = this.p.mini.govde.querySelector('canvas')!;
        const g = c.getContext('2d')!;
        const S = c.width;
        g.clearRect(0, 0, S, S);

        const me = d.g.find(x => x.id === this.b.bag.id);
        const loc = this.b.benimKonum();
        const bx = loc?.x ?? me?.x ?? 0;
        const bz = loc?.z ?? me?.z ?? 0;
        const hiz = loc?.hiz ?? me?.v ?? 0;
        const gaz = loc?.gaz ?? me?.gaz ?? 0;

        // Yörünge kilidi: yavaş uçuşta bir gök cisminin etki alanındaysan harita o cismi ortaya alıp sabitlenir (histerezisli).
        const yavasUcus = hiz <= SC.FTL_ESIK && gaz < 0.08;
        const kilitAday = (q: { tur: string }) => q.tur === 'gezegen' || q.tur === 'ay' || q.tur === 'han' || q.tur === 'yildiz';
        let kilit = this.yorungeKilit ? d.poi.find(q => q.kod === this.yorungeKilit) : undefined;
        if (kilit) {
            const dd = Math.hypot(kilit.x - bx, kilit.z - bz);
            if (!yavasUcus || dd > Math.max(kilit.localR * 1.28, 5_600)) kilit = undefined;
        }
        if (!kilit && yavasUcus) {
            let enD = Infinity;
            for (const q of d.poi) {
                if (!kilitAday(q)) continue;
                const dd = Math.hypot(q.x - bx, q.z - bz);
                if (dd <= Math.max(q.localR, 4_200) && dd < enD) { enD = dd; kilit = q; }
            }
        }
        this.yorungeKilit = kilit ? kilit.kod : null;

        // En yakın gök cismine mesafe + hıza göre hedef radar yarıçapı (5.200 br ↔ 275.000 br)
        let enYakinD = Infinity;
        for (const p of d.poi) {
            const dd = Math.hypot(p.x - bx, p.z - bz);
            if (dd < enYakinD) enYakinD = dd;
        }
        const ftlF = Math.max(0, Math.min(1, (hiz - 320) / (SC.V_MAX * 0.55)));
        const acikF = Math.max(0, Math.min(1, (enYakinD - 6_500) / 35_000));
        const oran = Math.max(ftlF, gaz * 0.65, acikF * 0.85);
        // Logaritmik ölçekleme: yakında detaylı taktik görünüm, hızlandıkça akıcı genişleme
        const minR = 5_200, maxR = SISTEM_YARICAPI * 1.12;
        const hedefR = kilit
            ? Math.max(4_800, kilit.localR * 1.15)
            : minR * Math.pow(maxR / minR, Math.pow(oran, 0.72));
        this.radarR += (hedefR - this.radarR) * 0.16;

        // Büyük ölçekte sistem merkezine (0,0), yerel/bölgesel ölçekte oyuncuya (ya da kilitli cisme) odaklan
        const sisOdak = kilit ? 0 : Math.max(0, Math.min(1, (this.radarR - 95_000) / 135_000));
        const hx = kilit ? kilit.x : bx * (1 - sisOdak);
        const hz = kilit ? kilit.z : bz * (1 - sisOdak);
        this.radarCx += (hx - this.radarCx) * 0.22;
        this.radarCz += (hz - this.radarCz) * 0.22;

        const k = (S / 2) / this.radarR;
        const px = (x: number) => S / 2 + (x - this.radarCx) * k;
        const pz = (z: number) => S / 2 + (z - this.radarCz) * k;

        // Dış radar halkası + taktik/sistem renk geçişi
        g.strokeStyle = this.radarR > 25_000 ? 'rgba(255,210,100,0.22)' : 'rgba(120,200,255,0.26)';
        g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 3, 0, Math.PI * 2); g.stroke();
        g.fillStyle = this.radarR > 25_000 ? 'rgba(255,210,100,0.025)' : 'rgba(120,200,255,0.035)';
        g.fill();

        // Sistem yörünge halkaları (geniş ölçekte belirir)
        if (this.radarR > 16_000) {
            const starPx = px(0), starPz = pz(0);
            g.strokeStyle = 'rgba(120,180,240,0.13)';
            for (const p of d.poi) {
                if (p.tur !== 'gezegen') continue;
                g.beginPath(); g.arc(starPx, starPz, Math.hypot(p.x, p.z) * k, 0, Math.PI * 2); g.stroke();
            }
        }

        // POI'ler (yıldız, gezegenler, aylar, han, hikâye) + yerel alan çemberleri
        const hedefKod = me?.hp ?? this.yerHedef;
        for (const p of d.poi) {
            const sx = px(p.x), sz = pz(p.z);
            if (sx < -24 || sx > S + 24 || sz < -24 || sz > S + 24) continue;
            if (this.radarR < 40_000 && p.localR * k > 4) {
                g.strokeStyle = p.tur === 'han' ? 'rgba(79,214,255,0.22)' : 'rgba(120,180,240,0.18)';
                g.beginPath(); g.arc(sx, sz, p.localR * k, 0, Math.PI * 2); g.stroke();
            }
            g.fillStyle = p.tur === 'yildiz' ? '#ffd48a' : p.tur === 'han' ? '#4fd6ff'
                : p.tur === 'hikaye' ? '#ffd24a' : p.tur === 'dusen' ? '#ff7a3a' : p.tur === 'ay' ? '#8fd8ff' : p.tur === 'kusak' ? '#b8a27a' : '#9ab4d4';
            const r = Math.max(p.tur === 'yildiz' ? 4.5 : p.tur === 'han' || p.tur === 'hikaye' || p.tur === 'dusen' ? 3.8 : p.tur === 'gezegen' ? 3 : 2, Math.min(18, p.r * k));
            g.beginPath(); g.arc(sx, sz, r, 0, Math.PI * 2); g.fill();
            if (p.kod === hedefKod) {
                g.strokeStyle = '#28f0a0';
                g.beginPath(); g.arc(sx, sz, r + 4, 0, Math.PI * 2); g.stroke();
                // Düz hat Nav vektörü
                g.strokeStyle = 'rgba(40,240,160,0.35)';
                g.setLineDash([3, 3]);
                g.beginPath(); g.moveTo(px(bx), pz(bz)); g.lineTo(sx, sz); g.stroke();
                g.setLineDash([]);
            }
        }

        // Taktik katman (düşmanlar, enkazlar, radar menzili) — yerel ölçekte görünür
        const iyon = d.biy?.tur === 'iyon';
        if (this.radarR < 35_000) {
            g.fillStyle = 'rgba(79,214,255,0.05)';
            g.strokeStyle = 'rgba(79,214,255,0.18)';
            g.beginPath(); g.arc(px(bx), pz(bz), D.RADAR * k, 0, Math.PI * 2); g.fill(); g.stroke();
            if (iyon) {
                g.strokeStyle = 'rgba(90,210,255,0.55)';
                g.setLineDash([2, 3]);
                g.beginPath(); g.arc(px(bx), pz(bz), 900 * k, 0, Math.PI * 2); g.stroke();
                g.setLineDash([]);
            }

            for (const s of this.b.ist.suru.values()) {
                if (iyon && Math.hypot(s.x - bx, s.z - bz) > 900) continue;
                const ofkeli = (s.bayrak & DUSMAN_BAYRAK.ofkeli) !== 0;
                g.fillStyle = ofkeli ? '#ff4d5e' : (s.bayrak & DUSMAN_BAYRAK.saldirgan) ? 'rgba(255,90,100,0.8)' : 'rgba(255,214,110,0.8)';
                const r = ofkeli ? 3 : 2;
                g.fillRect(px(s.x) - r / 2, pz(s.z) - r / 2, r, r);
            }
            for (const [, x, z, durum] of d.en) {
                g.fillStyle = durum === 2 ? 'rgba(132,148,171,0.5)' : durum === 1 ? '#ff4d5e' : '#ffd36b';
                g.fillRect(px(x) - 3.5, pz(z) - 3.5, 7, 7);
            }
            if (d.biy?.tr) {
                g.fillStyle = '#ff6b4a';
                for (const [tx, tz] of d.biy.tr) {
                    g.fillRect(px(tx) - 3, pz(tz) - 3, 6, 6);
                }
            }
            for (const e of d.e) {
                if (iyon && Math.hypot(e[2] - bx, e[3] - bz) > 900) continue;
                g.fillStyle = e[1] === 8 ? '#ffc857'
                    : e[1] === 2 || (e[7] & (DUSMAN_BAYRAK.saldirgan | DUSMAN_BAYRAK.ofkeli)) ? '#ff4d5e' : '#ffd66e';
                const r = e[1] === 2 ? 5.5 : e[1] === 8 ? 4.2 : 3.2;
                g.beginPath(); g.arc(px(e[2]), pz(e[3]), r, 0, Math.PI * 2); g.fill();
            }
        }

        // Hareketli ve sabit karşılaşmalar (Kervan, İz Sürme, Yarık, Arena, Kule, Kasa, Kara Borsa)
        for (const o of d.obj ?? []) {
            if (o.iz) {
                g.fillStyle = 'rgba(216,122,255,0.6)';
                for (const [ix, iz] of o.iz) {
                    const tx = px(ix), tz = pz(iz);
                    if (tx < 0 || tx > S || tz < 0 || tz > S) continue;
                    g.fillRect(tx - 1.5, tz - 1.5, 3, 3);
                }
            }
            const sx = px(o.x), sz = pz(o.z);
            if (sx < -12 || sx > S + 12 || sz < -12 || sz > S + 12) continue;
            g.fillStyle = o.tur === 'kervan' ? '#5fe2ff' : o.tur === 'iz_surme' ? '#ff5ca8'
                : o.tur === 'yarik' ? '#c06bff' : o.tur === 'arena' ? '#ffb84d'
                : o.tur === 'kule' ? '#58e6a9' : o.tur === 'karaborsa' ? '#ff9e42'
                : o.tur === 'kopan_kargo' ? '#58e6ff' : o.tur === 'sessiz_gecis' ? '#ff7096'
                : o.tur === 'tutulma' ? '#9a8cff' : '#ffd24a';
            g.beginPath(); g.arc(sx, sz, o.tur === 'kervan' || o.tur === 'iz_surme' ? 3.5 : 3, 0, Math.PI * 2); g.fill();
        }

        // Sistemdeki tüm pilotlar
        for (const o of d.g) {
            if (o.olu) continue;
            const ben = o.id === this.b.bag.id;
            const ox = ben ? bx : o.x, oz = ben ? bz : o.z;
            const sx = px(ox), sz = pz(oz);
            g.fillStyle = ben ? '#4fdc7a' : '#49a6ff';
            g.beginPath(); g.arc(sx, sz, ben ? 3.8 : 2.8, 0, Math.PI * 2); g.fill();
            if (ben) {
                const yon = loc?.yon ?? o.yon;
                g.strokeStyle = '#4fdc7a';
                g.beginPath(); g.moveTo(sx, sz); g.lineTo(sx + Math.sin(yon) * 10, sz + Math.cos(yon) * 10); g.stroke();
                if (o.h) {
                    g.strokeStyle = 'rgba(79,220,122,0.45)';
                    g.beginPath(); g.moveTo(sx, sz); g.lineTo(px(o.h[0]), pz(o.h[1])); g.stroke();
                }
            }
        }

        // Sağ altta canlı ölçek göstergesi
        const olcekYazi = mesafeYaz(this.radarR);
        g.fillStyle = 'rgba(180,210,240,0.65)';
        g.font = '10px system-ui, sans-serif';
        g.textAlign = 'right';
        g.fillText(olcekYazi, S - 6, S - 6);
    }

    // ---------------------------------------------------------------- Durum

    private durum(d: DurumPaketi, me: OyuncuSatiri | null): void {
        const g = this.p.durum.govde;
        if (!me && d.gx.yd > 0) return;
        cubukYaz(g, 'can', me?.can ?? 0, me?.mc ?? 0);
        cubukYaz(g, 'kal', me?.kal ?? 0, me?.mk ?? 0);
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
        const imhaSat = g.querySelector<HTMLElement>('[data-imha-satir]');
        if (imhaSat) {
            const mahsur = d.gx.hn !== 1 && d.gx.yk < 1 && !me?.olu;
            imhaSat.style.display = mahsur ? '' : 'none';
            const btn = imhaSat.querySelector('[data-imha]');
            yaz(btn, performance.now() - this.imhaOnayT < 4000 ? 'ONAYLA: Kendini İmha Et' : 'Kendini İmha (İstasyonda Doğ)');
        }
    }

    // ---------------------------------------------------------------- Eylem çubuğu

    /**
     * v6: solda takılı lazerler (tıklanan Boşluk'un lazeri olur ve seçili hedefe saldırır),
     * sağda Q, W, E, R. Q-R kutuları sürüklenip birbirinin yerine bırakılır.
     */
    private eylem(d: DurumPaketi, me: OyuncuSatiri | null, ben: BenPaketi | null): void {
        const g = this.p.eylem.govde;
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
        const qr = [1, 2, 3, 4].map(i => {
            const s = silah.get(y.cubuk[i] ?? '');
            return s ? kutu(s, i, CUBUK_TUSLARI[i], ' tasinir', 'tıkla ya da tuşa bas: ateşle · sürükle: yerini değiştir')
                : `<div class="kutu bos" data-i="${i}" title="Boş: buraya bir silah sürükle ya da Gemi penceresinden (G) tak"><kbd>${CUBUK_TUSLARI[i]}</kbd></div>`;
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

    /** Konum şeridi: yer, tehlike, en yakın işaret (ok + mesafe); karşılaşma düğmeleri yalnızca içindeyken. */
    private gorev(d: DurumPaketi, me: OyuncuSatiri | null): void {
        const g = this.p.gorev.govde, gx = d.gx;
        const w = d.w, dg = w.yer, s = sistemBul(w.sis), ad = w.bad ? `${s?.ad ?? w.sis} · ${w.bad}` : (s?.ad ?? w.sis);
        const han = gx.hn === 1;
        const t = s ? Math.max(1, Math.min(5, Math.round(s.tehlike))) : 1;
        const loc = this.b.benimKonum();
        const mx = loc?.x ?? me?.x ?? 0, mz = loc?.z ?? me?.z ?? 0;
        const biyomEtiket = d.biy && d.biy.tur !== 'yok'
            ? `<span class="biyom-rozet">${BIYOM_ADI[d.biy.tur]}${d.biy.p && d.biy.p[0] > 0 ? ` · ${d.biy.p[0] === 2 ? 'PATLAMA' : `${d.biy.p[2]} sn`}` : ''}</span>`
            : '';
        const arananEtiket = (gx.ar ?? 0) > 0
            ? `<span class="aranan-rozet">ARANAN ${Math.ceil((gx.ar ?? 0) / 60)} dk</span>${han ? `<button class="dugme kucuk-d" data-kefaret>Cezayı Öde</button>` : ''}`
            : '';
        const ssEtiket = gx.ss ? '<span class="biyom-rozet" style="border-color:#5ee6ff;color:#aef4ff">2× Sıçrama</span>' : '';
        const riskEtiket = gx.rk && gx.yd <= 0 ? '<span class="risk-rozet" title="Bulduğun her şey bir istasyona yanaşana kadar risk altında">RİSKTE</span>' : '';
        const ha = this.b.bag.ben ? adimBul(this.b.bag.ben.kayit.hikaye) : null;
        const hikK = ha && ha.t !== 'son' ? `<span class="hikaye-k" data-hikaye title="${ha.hedef} (K)">K</span>` : '';
        const baslik = `<div class="gorev-ust"><span class="gorev-yer">${han ? `${ad} · istasyon` : `${ad}${w.bad ? '' : ' · açık uzay'}`} · ${'●'.repeat(t)}</span>${biyomEtiket}${ssEtiket}${arananEtiket}${riskEtiket}${hikK}</div>`;

        // Yakındaki karşılaşmanın düğmeleri (yalnızca içindeyken)
        let objHtml = '';
        if (me && !me.olu && d.obj?.length) {
            const yakinObj = d.obj.find(o => Math.hypot(o.x - mx, o.z - mz) < 1600);
            if (yakinObj) {
                if (yakinObj.tur === 'kervan') {
                    if (yakinObj.d === 'b') {
                        objHtml = `<div class="obj-eylem"><span class="kucuk vurgu">${yakinObj.ad}</span>
                            <button class="dugme kucuk-d" data-obj-id="${yakinObj.id}" data-dugum-id="koru">Koru</button>
                            <button class="dugme ikincil kucuk-d" data-obj-id="${yakinObj.id}" data-dugum-id="bas">Bas</button></div>`;
                    } else if (yakinObj.kr) {
                        objHtml = `<div class="obj-eylem"><span class="kucuk tehlike">${yakinObj.ad} · Baskın</span>
                            <button class="dugme ikincil kucuk-d" data-obj-id="${yakinObj.id}" data-dugum-id="bas">Kargoyu Kır</button></div>`;
                    } else {
                        objHtml = `<div class="kucuk vurgu">${yakinObj.ad} · Koruma · ${Math.ceil(yakinObj.sr)} sn</div>`;
                    }
                } else if (yakinObj.tur === 'arena') {
                    if (yakinObj.d === 'p') {
                        const tur = yakinObj.tn ?? 1;
                        objHtml = `<div class="obj-eylem"><span class="kucuk iyi">Halka Arenası · Tur ${tur}/5 temiz</span>
                            <button class="dugme ikincil kucuk-d" data-arena-obj="${yakinObj.id}" data-arena-devam="0">Çık &amp; Ganimeti Al</button>
                            <button class="dugme kucuk-d" data-arena-obj="${yakinObj.id}" data-arena-devam="1">Sonraki Tur (+1 Tehlike · ×2 Ödül)</button></div>`;
                    } else if (yakinObj.d === 'a') {
                        objHtml = `<div class="kucuk vurgu">Halka Arenası · Tur ${yakinObj.tn ?? 1}/5 · ×${yakinObj.cp}</div>`;
                    }
                } else if (yakinObj.tur === 'kule' && yakinObj.d === 'a') {
                    const hp = yakinObj.dg[0]?.[4] ?? 100;
                    objHtml = `<div class="kucuk vurgu">Sinyal Kulesi · ${Math.ceil(yakinObj.sr)} sn · Gövde %${hp}</div>`;
                } else if (yakinObj.tur === 'kruvazor') {
                    const jen = yakinObj.dg.find(q => q[1] === 'jenerator' && q[5] === 1);
                    const cek = yakinObj.dg.find(q => q[1] === 'cekirdek' && q[5] === 1);
                    objHtml = yakinObj.sr > 0
                        ? `<div class="kucuk tehlike">Çekirdek patlıyor: <b>${Math.ceil(yakinObj.sr)} sn</b> · ${mesafeYaz(950)} dışına çık</div>`
                        : jen ? `<div class="obj-eylem"><button class="dugme kucuk-d" data-obj-id="${yakinObj.id}" data-dugum-id="${jen[0]}">Jeneratörü Vur</button></div>`
                        : cek ? `<div class="obj-eylem"><button class="dugme kucuk-d" data-obj-id="${yakinObj.id}" data-dugum-id="${cek[0]}">Çekirdeği Patlat</button></div>` : '';
                } else if (yakinObj.tur === 'yarik' && yakinObj.d === 'a') {
                    objHtml = `<div class="kucuk" style="color:#d696ff">Çöküş Yarığı · <b>×${yakinObj.cp.toFixed(1)}</b> · ${mesafeYaz(yakinObj.yr)} · ${Math.ceil(yakinObj.sr)} sn</div>`;
                } else if (yakinObj.tur === 'iz_surme' && yakinObj.d === 'a') {
                    objHtml = `<div class="kucuk tehlike">${yakinObj.ad} · Hedefi Etkisizleştir</div>`;
                } else if (yakinObj.tur === 'kopan_kargo') {
                    const kurt = yakinObj.dg.filter(q => q[6] === 'saved').length;
                    const ceken = yakinObj.dg.find(q => q[6] === this.b.bag.id);
                    const yakinPod = yakinObj.dg.find(q => q[1] === 'suruklenen_kargo' && q[5] === 1 && Math.hypot(q[2] - mx, q[3] - mz) <= 280);
                    objHtml = `<div class="obj-eylem"><span class="kucuk vurgu">Kopan Kargo · ${kurt}/3 · Çekerken silah kilitli</span>`
                        + (ceken ? `<button class="dugme ikincil kucuk-d" data-obj-id="${yakinObj.id}" data-dugum-id="${ceken[0]}">Çekici Işını Bırak</button>`
                            : yakinPod ? `<button class="dugme kucuk-d" data-obj-id="${yakinObj.id}" data-dugum-id="${yakinPod[0]}">Çekici Işın: Bağla</button>` : '')
                        + `</div>`;
                } else if (yakinObj.tur === 'sessiz_gecis') {
                    const top = yakinObj.dg.filter(q => q[1] === 'enkaz_ganimet' && q[5] === 0).length;
                    objHtml = `<div class="kucuk ${yakinObj.kr ? 'tehlike' : 'iyi'}">Sessiz Geçiş · ${yakinObj.kr ? 'ALARM' : 'Sessiz'} · ${top}/3</div>`;
                } else if (yakinObj.tur === 'tutulma') {
                    const top = yakinObj.dg.filter(q => q[1] === 'enkaz_ganimet' && q[5] === 0).length;
                    objHtml = `<div class="kucuk" style="color:#b8adff">Tutulma · ${top}/3 kasa${top > 0 ? ' · 13,5 km dışına kaç' : ''}</div>`;
                } else if (yakinObj.tur === 'karaborsa' && yakinObj.kb?.length) {
                    const kr = me.kr;
                    objHtml = `<div class="kucuk" style="color:#ff9e42">Kara Borsa</div><div class="obj-eylem">`
                        + yakinObj.kb.map((s, i) => `<button class="dugme ikincil kucuk-d" data-kb-obj="${yakinObj.id}" data-kb-i="${i}" ${s.alindi || kr < s.fiyat ? 'disabled' : ''} title="${s.aciklama}">${s.ad} (${s.alindi ? 'Alındı' : `${sayi(s.fiyat)} Kr`})</button>`).join('')
                        + `</div>`;
                }
            }
        }

        // Durum satırı yalnızca yolculukta, düşünce ya da sıçrama hazırlığında
        let satir = '';
        let bar: [string, number, number, boolean] | null = null;
        if (gx.yd > 0) satir = `Sıçrama: <b>${yerAdi(w.sis)}</b>`;
        else if (me?.olu) satir = `<span class="tehlike">Gemin düştü</span> · doğuş ${gx.dg > 0 ? `<b>${Math.ceil(gx.dg)}</b>` : ''}`;
        else if (gx.hd && me) {
            satir = `Sıçrama hazırlanıyor: <b>${yerAdi(gx.hd)}</b>`;
            bar = ['sicrama', SICRAMA_HAZIRLIK - me.sj, SICRAMA_HAZIRLIK, false];
        } else if (w.f === 'sandik') satir = `Düşenleri topla <b>${Math.max(0, Math.ceil(D.SANDIK_SURESI - w.ft))}</b>`;

        // İşaret: ok (ekran uzayı) + tek birimli mesafe (canlı tahmin konumundan)
        const isaretSatiri = (ad: string, x: number, z: number): string => {
            const deg = this.b.ekranYon(x, z);
            const ok = deg === null ? '' : `<span class="yon-ok" style="transform:rotate(${deg.toFixed(0)}deg)">▲</span>`;
            return `<div class="yakin-is">${ok}<b>${ad}</b><span class="soluk">${mesafeYaz(Math.hypot(x - mx, z - mz))}</span><span class="ara"></span>
                    <button class="dugme ikincil kucuk-d" data-obj-git="${Math.round(x)},${Math.round(z)}">Yönel</button></div>`;
        };
        // Öldüğün yerde kalan ekipman: buradaysa yönü, başka sistemdeyse rotası
        const dusen = this.b.bag.ben?.kayit.dusen;
        let dusenHtml = '';
        if (dusen && gx.yd <= 0 && me && !me.olu) {
            const y = d.poi.find(q => q.tur === 'dusen'), ad = `Enkazın (${dusen.parcalar.length + dusen.halkalar.length})`;
            dusenHtml = y ? isaretSatiri(ad, y.x, y.z)
                : `<div class="yakin-is"><b>${ad}</b><span class="soluk">${sistemBul(dusen.sistem)?.ad ?? dusen.sistem}</span><span class="ara"></span><button class="dugme ikincil kucuk-d" data-rota="${dusen.sistem}">Rota</button></div>`;
        }
        let yakinIsHtml = '';
        if (gx.yd <= 0 && me && !me.olu && !objHtml && d.obj?.length) {
            let best: { ad: string; x: number; z: number; mes: number } | null = null;
            for (const o of d.obj) {
                if (o.d === 't' || o.d === 'f') continue;
                const mes = Math.hypot(o.x - mx, o.z - mz);
                if (!best || mes < best.mes) best = { ad: o.ad, x: o.x, z: o.z, mes };
            }
            if (best) yakinIsHtml = isaretSatiri(best.ad, best.x, best.z);
        }
        const r = this.galaksi.rota, h = this.galaksi.hedef, yh = this.galaksi.yakitHesabi();
        const yakit = yh ? ` · Öz ${yh.gerek}${yh.yeter < r!.length - 1 ? ` <span class="uyari-k">(depoda ${yh.depo})</span>` : ''}` : '';
        const rota = gx.yd > 0 ? '' : this.yerHedef
            ? `<div class="kucuk">Hedef: <b class="vurgu">${yerAdi(this.yerHedef).split(' · ').pop()}</b></div>`
            : r && h
                ? `<div class="kucuk">Sıçrama rotası: <b class="vurgu">${h.ad}</b> · ${r.length - 1} sıçrama${yakit}</div>`
                : '';
        const aktifKon = this.b.bag.ben?.kayit.kontratlar ?? [];
        const konHtml = gx.yd <= 0 && aktifKon.length
            ? aktifKon.map(c => `<div class="kucuk${c.durum === 'tamam' ? ' iyi' : ''}">Sinyal Kaydı: <b>${c.baslik}</b> (${c.ilerleme}/${c.gerek})${c.durum === 'tamam' ? ' · <b>İstasyonda teslim et</b>' : ''}</div>`).join('')
            : '';
        const lider = gx.tk ? this.b.bag.pilotlar.find(r => r[0] === gx.tk) : null;
        const takip = lider ? `<div class="kucuk soluk">Takip: <b style="color:#7dffb0">${lider[1]}</b>${lider[2] === dg ? '' : ` · ${yerAdi(lider[2])}`}</div>` : '';
        yama(g, `${baslik}${satir ? `<div class="gorev-satir">${satir}</div>` : ''}${bar ? cubuk(bar[0], 'gb') : ''}${objHtml}${dusenHtml}${yakinIsHtml}${konHtml}${rota}${takip}`);
        if (bar) cubukYaz(g, 'gb', bar[1], bar[2], bar[3]);
    }

    // ---------------------------------------------------------------- Hedef

    private hedef(d: DurumPaketi, me: OyuncuSatiri | null): void {
        const g = this.p.hedef.govde;
        const id = me?.k ?? null;
        let ad = 'Hedef yok', oran = 0, metin = '', saldirgan = false;
        if (id !== null) {
            const e = d.e.find(x => x[0] === id);
            const s = this.b.ist.suru.get(id);
            if (e) {
                const buyukAd: Record<number, string> = {
                    1: 'Elit', 3: 'Kalkanlı', 4: 'Topçu', 5: 'Yuva', 6: 'Mayıncı', 7: 'Bağlayıcı', 8: 'Kadim Bekçi',
                    9: 'Kapan', 10: 'Taşıyıcı', 11: 'Yansıtıcı',
                };
                ad = e[1] === 2 ? (d.w.ba ?? 'Bölge Muhafızı') : (buyukAd[e[1]] ?? 'Elit');
                oran = e[5] / e[6]; metin = `${sayi(e[5])} / ${sayi(e[6])}`;
                saldirgan = (e[7] & (DUSMAN_BAYRAK.saldirgan | DUSMAN_BAYRAK.ofkeli)) !== 0;
            } else if (s) {
                const avci = (s.bayrak & DUSMAN_BAYRAK.avci) !== 0;
                ad = avci ? 'Avcı' : 'Gezgin';
                // shortcut: küçük düşmanın canı ağda 1/255 oranla gelir; tam değer seviyeden tahmin edilir.
                const max = (avci ? D.AVCI : D.GEZGIN).can * seviyeCan(d.w.sv) * (1 + D.OYUNCU_CAN * (Math.max(1, d.g.length) - 1));
                oran = s.can; metin = `${sayi(s.can * max)} / ${sayi(max)}`;
                saldirgan = (s.bayrak & (DUSMAN_BAYRAK.saldirgan | DUSMAN_BAYRAK.ofkeli)) !== 0;
            }
        }
        const adEl = g.querySelector('[data-ad]')!;
        yaz(adEl, ad + (me?.s && id !== null ? ' · saldırı' : ''));
        adEl.classList.toggle('soluk', id === null);
        adEl.classList.toggle('tehlike', saldirgan);
        yaz(g.querySelector('[data-sayi]'), metin);
        doldur(g.querySelector('[data-c="hc"] > i'), oran);
    }

    // ---------------------------------------------------------------- Ekip

    private ekip(d: DurumPaketi): void {
        const benId = this.b.bag.id, tk = d.gx.tk;
        const digerleri = d.g.filter(o => o.id !== benId);
        // Başka sistemdekiler de listelenir (yeri tıklanınca galaksi haritasında rota çizilir).
        const pl = this.b.bag.pilotlar;
        const uzakta = pl.filter(r => r[0] !== benId && !digerleri.some(o => o.id === r[0]));
        if ((digerleri.length || uzakta.length) && !this.ekipAcildi) { this.ekipAcildi = true; this.p.ekip.ac(); }
        const g = this.p.ekip.govde;
        const takipD = (id: string) => `<button class="dugme kucuk-d ${tk === id ? 'secili' : 'ikincil'}" data-takip="${id}">${tk === id ? 'Takipte' : 'Takip et'}</button>`;
        const inceleD = (id: string) => `<button class="dugme ikincil kucuk-d" data-incele="${id}" title="Arkadaşının gemi ızgarasını ve parçalarını incele">İncele</button>`;
        const beni = pl.filter(r => r[4] === benId).map(r => r[1]);
        const benKayit = this.b.bag.ben?.kayit;
        const yedekH = benKayit?.halkalar?.find(h => !(benKayit.takiliHalkalar ?? []).includes(h.id)) ?? null;
        const halkaAktarD = (id: string) => (yedekH
            ? `<button class="dugme ikincil kucuk-d" data-halka-aktar="${id}" data-hid="${yedekH.id}" title="Ambardaki yedek Halkayı yakındaki (< 650 br) arkadaşına aktar">Halka Aktar</button>`
            : '');
        // Davet: bu bilgisayardan oynayana sunucunun ağ adresleri, dışarıdan girene kendi geldiği adres
        const davet = ['localhost', '127.0.0.1'].includes(location.hostname) || !this.b.bag.davet.length ? this.b.bag.davet : [{ ad: 'Bu adres', url: location.origin }];
        const davetHtml = davet.length ? `<div class="satir" style="margin-bottom:8px"><button class="dugme kucuk-d" data-davet="${davet[0].url}">Davet et</button>
            <span class="kucuk soluk" style="user-select:text">${davet.map(q => `${q.ad}: ${q.url}`).join('<br>')}</span></div>` : '';
        const html = davetHtml + (beni.length ? `<div class="kucuk soluk" style="margin-bottom:6px">Seni takip ediyor: <b>${beni.join(', ')}</b></div>` : '')
            + digerleri.map(o => `<div data-o="${o.id}" style="margin-bottom:6px"><div class="satir"><span>${o.ad}</span><span class="ara"></span><span class="kucuk soluk" data-dg></span>${inceleD(o.id)}${halkaAktarD(o.id)}${takipD(o.id)}</div>
            <div class="satir">${cubuk('can ince', `c-${o.id}`)}</div><div class="satir">${cubuk('kalkan ince', `k-${o.id}`)}</div></div>`).join('')
            + uzakta.map(([id, ad, yer, yolda]) => `<div class="satir" style="margin-bottom:6px"><span>${ad}</span><span class="ara"></span>
                <button class="dugme ikincil kucuk-d" data-git="${yer}" title="Oraya git: sistemin içindeyse Yıldız haritası, değilse Galaksi haritasında rota">${yolda ? '→ ' : ''}${yerAdi(yer)}</button>${inceleD(id)}${takipD(id)}</div>`).join('')
            || '<span class="soluk kucuk">Tek başınasın. Arkadaşın aynı sunucuya bağlanınca burada görünür.</span>';
        if (yama(g, html)) {
            g.querySelector<HTMLElement>('[data-davet]')?.addEventListener('click', async (e) => {
                const d = e.currentTarget as HTMLElement;
                // Pano yalnız güvenli sayfada vardır; yoksa adres yanındaki yazıdan seçilir
                await navigator.clipboard?.writeText(d.dataset.davet!).then(() => { d.textContent = 'Kopyalandı'; }, () => {});
            });
            g.querySelectorAll<HTMLElement>('[data-takip]').forEach(x => { x.onclick = () => this.b.niyet({ t: 'takip', id: x.dataset.takip === tk ? null : x.dataset.takip! }); });
            g.querySelectorAll<HTMLElement>('[data-incele]').forEach(x => { x.onclick = () => this.b.niyet({ t: 'incele', hedefId: x.dataset.incele! }); });
            g.querySelectorAll<HTMLElement>('[data-halka-aktar]').forEach(x => {
                x.onclick = () => this.b.niyet({ t: 'halkaAktar', hedefId: x.dataset.halkaAktar!, halkaId: x.dataset.hid! });
            });
            g.querySelectorAll<HTMLElement>('[data-git]').forEach(x => {
                x.onclick = () => {
                    const yer = x.dataset.git!;
                    if (sistemKodu(yer) === sistemKodu(d.w.yer)) { this.yerHedef = yer === d.w.yer ? null : yer; this.p.yildiz.ac(); }
                    else { this.galaksi.hedefSec(sistemBul(yer)); this.p.galaksi.ac(); }
                };
            });
        }
        for (const o of digerleri) {
            cubukYaz(g, `c-${o.id}`, o.can, o.mc, false);
            cubukYaz(g, `k-${o.id}`, o.kal, o.mk, false);
            yaz(g.querySelector(`[data-o="${o.id}"] [data-dg]`), o.olu ? 'düştü' : o.sj > 0 ? 'sıçrıyor' : '');
        }
    }

    // ---------------------------------------------------------------- Yıldız haritası

    private yildiz(): void {
        const d = this.b.bag.d;
        if (!this.p.yildiz.acik || !d) return;
        this.sistemHaritasi(this.p.yildiz.govde, d);
    }

    /** Seçili yer geçersizleşince (sistemden çıkıldı) bırakılır; lider sistemde başka yere geçince hedef olur. */
    private yerHedefGuncelle(d: DurumPaketi): void {
        const dg = d.w.yer;
        if (this.yerHedef && sistemKodu(this.yerHedef) !== d.w.sis) this.yerHedef = null;
        const ly = d.gx.tk ? this.b.bag.pilotlar.find(r => r[0] === d.gx.tk)?.[2] ?? null : null;
        const iz = `${ly}|${d.w.sis}`;
        if (iz !== this.liderIzi) {
            this.liderIzi = iz;
            if (ly && ly !== dg && sistemKodu(ly) === d.w.sis) this.yerHedef = ly;
        }
    }

    /**
     * Yıldız Haritası (M): şematik yörünge görünümü (yıldız, gezegenler, aylar, kuşaklar, han, hikâye sinyali).
     * Tıklanan yer Nav Hedefi olarak kilitlenir — ışınlanma YOKTUR, Shift/C ile düz hat uçulur.
     */
    private sistemHaritasi(g: HTMLElement, d: DurumPaketi): void {
        const dg = d.w.yer;
        const s = sistemBul(d.w.sis);
        if (!s) { yama(g, ''); return; }
        const hy = this.hikayeHedefi(), hyer = hy && hikayeYeri(hy) && sistemKodu(hy) === s.kod ? yerCoz(hy)?.yer : null;
        const tumYerler: YerTanim[] = [...sistemYerleri(s), ...(hyer ? [hyer] : [])];
        const anaYerler = tumYerler.filter(y => y.tur !== 'ay');
        const gs = sistemUret(s);
        const yt = YILDIZLAR.find(y => y.kind === s.yildiz) ?? YILDIZLAR[0];
        const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
        const pl = this.b.bag.pilotlar.filter(r => r[0] !== this.b.bag.id && sistemKodu(r[2]) === s.kod);
        const me = d.g.find(x => x.id === this.b.bag.id);
        const seciliKod = me?.hp ?? this.yerHedef;
        // Han gezegeninin yanında: 1. gezegendeyse yıldızın hemen ardında, dıştaysa gezegeninin sırasında
        const ana = gs.hanOrbit ? Number(gs.hanOrbit.parent.slice(1)) : 1, disHan = ana > 1;
        if (disHan) anaYerler.splice(anaYerler.findIndex(y => y.sira === ana), 0, ...anaYerler.splice(anaYerler.findIndex(y => y.tur === 'han'), 1));
        const W = 520, H = 215, cy = 76, x0 = disHan ? 92 : 138, sag = W - 40;
        const diger = anaYerler.filter(y => y.tur !== 'yildiz' && (disHan || y.tur !== 'han'));
        let di = 0;
        const xs = anaYerler.map((y) => (
            y.tur === 'yildiz' ? 42
            : y.tur === 'han' && !disHan ? 92
            : x0 + (di++) * ((sag - x0) / Math.max(1, diger.length - 1))
        ));
        let svg = `<line class="yorunge" x1="42" y1="${cy}" x2="${W - 22}" y2="${cy}"/>`;
        svg += `<circle cx="42" cy="${cy}" r="26" fill="${hex(yt.renk)}" style="filter:drop-shadow(0 0 10px ${hex(yt.renk)})"/>`;

        anaYerler.forEach((y, i) => {
            const x = xs[i], burada = y.kod === dg, secili = y.kod === seciliKod;
            let sekil: string, r = 26;
            if (y.tur === 'gezegen') {
                const p = gs.planets[y.sira - 1];
                r = 7 + Math.max(0, Math.min(1, ((p?.radius ?? 1400) - 1100) / 1800)) * 8;
                sekil = `${p?.halka ? `<ellipse cx="${x}" cy="${cy}" rx="${r * 1.9}" ry="${r * 0.5}" fill="none" stroke="${hex(p.renk)}" stroke-opacity="0.6"/>` : ''}
                    <circle cx="${x}" cy="${cy}" r="${r}" fill="${hex(p?.renk ?? 0x8899aa)}" stroke="${hex(p?.renk2 ?? 0x445566)}" stroke-width="2"/>`;
                p?.moons.forEach((m, mi) => {
                    const my = cy + r + 38 + mi * 28, mKod = `${s.kod}/${m.id}`, mSec = mKod === seciliKod, mBur = mKod === dg;
                    svg += `<line x1="${x}" y1="${cy + r + 2}" x2="${x}" y2="${my - 6}" stroke="rgba(120,180,240,0.28)" stroke-dasharray="2 2"/>
                        <g class="yer${mBur ? ' burada' : ''}${mSec ? ' secili' : ''}" data-yer="${mKod}">
                            <circle cx="${x}" cy="${my}" r="5.5" fill="${hex(m.renk)}" stroke="${hex(m.renk2)}" stroke-width="1.5"/>
                            ${mSec || mBur ? `<circle class="halka" cx="${x}" cy="${my}" r="9"/>` : ''}
                            <text class="tur" x="${x}" y="${my + 14}">${m.ad.split(' — ')[0]}</text>
                        </g>`;
                });
            } else if (y.tur === 'han') {
                r = 10;
                sekil = `<rect x="${x - 7}" y="${cy - 7}" width="14" height="14" transform="rotate(45 ${x} ${cy})" fill="#0b1a2a" stroke="#4fd6ff" stroke-width="2"/>`;
            } else if (y.tur === 'kusak') {
                r = 9;
                sekil = `<circle cx="${x}" cy="${cy}" r="8" fill="none" stroke="#b8a27a" stroke-width="2" stroke-dasharray="3 2"/>`;
            } else if (y.tur === 'hikaye') {
                r = 10;
                sekil = `<path class="hikaye-yer" d="M${x} ${cy - 10} L${x + 4} ${cy - 4} L${x + 10} ${cy} L${x + 4} ${cy + 4} L${x} ${cy + 10} L${x - 4} ${cy + 4} L${x - 10} ${cy} L${x - 4} ${cy - 4} Z"/>`;
            } else sekil = `<circle cx="${x}" cy="${cy}" r="26" fill="transparent"/>`;

            const [ad1, ad2] = y.tur === 'gezegen' ? y.ad.split(' — ') : [y.ad.split(' ')[0], y.tur === 'yildiz' ? 'KORONA' : ''];
            const kim = pl.filter(q => q[2] === y.kod).map(q => q[1]);
            const ust = [...(burada ? ['Buradasın'] : []), ...kim].join(' · ');
            svg += `<g class="yer${burada ? ' burada' : ''}${secili ? ' secili' : ''}" data-yer="${y.kod}">
                ${sekil}
                ${burada || secili ? `<circle class="halka" cx="${x}" cy="${cy}" r="${r + 6}"/>` : ''}
                ${ust ? `<text class="${burada ? 'burada-y' : 'pilot-y'}" x="${x}" y="${cy - r - 12}">${ust}</text>` : ''}
                <text x="${x}" y="${cy + (y.tur === 'yildiz' ? 40 : r + 15)}">${ad1}</text>
                ${ad2 ? `<text class="tur" x="${x}" y="${cy + r + 26}">${ad2.toLocaleUpperCase('tr')}</text>` : ''}
            </g>`;
        });

        const t = Math.max(1, Math.min(5, Math.round(s.tehlike))), z = ganimetNokta(s);
        const hedef = seciliKod ? tumYerler.find(y => y.kod === seciliKod) : null;
        const alt = hedef
            ? `<span>Nav Hedefi: <b style="color:#7dffb0">${hedef.ad}</b> <span class="soluk">· Shift / C ile düz hat uç</span></span><span class="ara"></span>
               <button class="dugme ikincil kucuk-d" data-birak>Bırak</button><button class="dugme kucuk-d" data-rota-uc>Rota Çiz & Uç</button>`
            : `<span class="soluk">Gezegen, ay veya kuşak seç → Shift / C ile kesintisiz düz hat uç (ışınlanma yok · Öz yakmaz).</span>`;
        const html = `<div class="kucuk soluk" style="margin-bottom:2px">${s.ad} · ${yt.ad} · tehlike ${'●'.repeat(t)} · ganimet ${'●'.repeat(z)} · ${mesafeYaz(SISTEM_YARICAPI * 2)}</div>
            <svg class="sistem-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${svg}</svg>
            <div class="satir kucuk" style="gap:6px;min-height:26px">${alt}</div>`;
        if (yama(g, html)) {
            g.querySelectorAll<SVGGElement>('[data-yer]').forEach(el => {
                el.addEventListener('click', () => {
                    const k = el.dataset.yer!;
                    const yeni = k === seciliKod ? null : k;
                    this.yerHedef = yeni;
                    this.b.niyet({ t: 'gaz', hedef: yeni });
                });
            });
            g.querySelector<HTMLElement>('[data-birak]')?.addEventListener('click', () => {
                this.yerHedef = null;
                this.b.niyet({ t: 'gaz', hedef: null });
            });
            g.querySelector<HTMLElement>('[data-rota-uc]')?.addEventListener('click', () => {
                const poi = seciliKod ? d.poi.find(q => q.kod === seciliKod) : null;
                if (poi) {
                    this.b.git(poi.x, poi.z);
                    this.b.scGazAyarla(0.75);
                    this.p.yildiz.kapat();
                }
            });
        }
    }

    /** J: YALNIZ yıldızlar arası Witchspace Hyperspace hedefi. */
    sicraHedefi(): { kod: string } | { neden: string } {
        const yer = this.b.bag.yerKodu, gx = this.b.bag.gx;
        if (!yer || !gx) return { neden: '' };
        const s = this.galaksi.siradaki(), b = sistemBul(yer);
        if (!s || !b) return { neden: 'Önce Galaksi haritasından (H) bir hedef sistem seç (sistem içi: Shift / C)' };
        const bedel = yakitBedeli(uzaklik(b, s));
        if (gx.yk < bedel) return { neden: `Öz yetmiyor: ${bedel} gerek, depoda ${gx.yk.toFixed(1)}. İstasyonda Krediyle veya yıldız koronasında çok yavaş dolar.` };
        return { kod: s.kod };
    }

    // ---------------------------------------------------------------- Hikâye (H3, K)

    /** Hikâye adımının hedefi (hana yanaş ya da hikâye yeri); bitti ise null. */
    private hikayeHedefi(): string | null {
        const a = this.b.bag.ben ? adimBul(this.b.bag.ben.kayit.hikaye) : null;
        return a?.yer || null;
    }

    /** Yeni adım (bu tarayıcıda görülmemiş): telsizden akar, büyük ansa tam ekran açılır. K yeniden gösterir. */
    private hikaye(ben: BenPaketi | null): void {
        if (!ben) return;
        const anahtar = `oyun.hikaye.${ben.kayit.ad}`, a = adimBul(ben.kayit.hikaye), yazili = localStorage.getItem(anahtar);
        if (yazili === a.kod) return;
        // Tam ekran an açılınca görülmüş sayılır: beklerken sekme kapanırsa sonraki girişte yine açılır
        if (this.anBekliyor) {
            if (this.telsiz.dolu || performance.now() - this.hasarZamani <= 3000) return;
            this.anBekliyor = false;
        } else if (yazili && /^\d+$/.test(yazili) && adimBul(Number(yazili) + ACILIS_ADIM).kod === a.kod) {
            localStorage.setItem(anahtar, a.kod);   // surum 5'ten önce burada adımın sırası yazılıydı
            return;
        } else {
            this.telsiz.kirp();
            if (a.kareler) { this.anBekliyor = true; return; }
        }
        localStorage.setItem(anahtar, a.kod);
        this.hikayeAc();
    }

    hikayeAc(): void {
        const ben = this.b.bag.ben;
        if (!ben) return;
        const a = adimBul(ben.kayit.hikaye);
        if (a.kareler) this.an.ac(a, a.kareler, PERDE_ADI[a.perde] ?? '');
        else if (a.telsiz) this.telsiz.soyle(a.telsiz);
    }

    /** Hikâye hedefini göster: sistemin içindeyse Yıldız haritası, değilse Galaksi haritasında rota. */
    private hikayeGoster(): void {
        const yerK = this.b.bag.yerKodu, yer = this.hikayeHedefi();
        if (!yerK || !yer) return;
        if (sistemKodu(yer) === sistemKodu(yerK)) {
            this.yerHedef = yer === yerK ? null : yer;
            this.b.niyet({ t: 'gaz', hedef: this.yerHedef });
            this.p.yildiz.ac();
        } else {
            this.galaksi.hedefSec(sistemBul(yer));
            this.p.galaksi.ac();
        }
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
        const gemide = kayit.parcalar.filter(p => takili.has(p.id) && TURLER[p.tur].sinif !== 'plaka').sort(parcaSirala);
        const ambar = kayit.parcalar.filter(p => !takili.has(p.id) && TURLER[p.tur].sinif !== 'plaka').sort(parcaSirala);
        const tumLab = [...gemide, ...ambar];
        if (this.ocakSecili && !tumLab.some(p => p.id === this.ocakSecili)) this.ocakSecili = null;
        if (!this.ocakSecili && tumLab.length > 0) this.ocakSecili = tumLab[0].id;
        // Birleştir yuvalarındaki silinmiş / takılmış / aşırı yüklü modülleri temizle
        for (let i = 0; i < 3; i++) {
            const id = this.birlestirYuva[i];
            if (id && !ambar.some(p => p.id === id && !p.muhurlu && p.n < 4)) this.birlestirYuva[i] = null;
        }

        const muhurSayi = kayit.muhur ?? 0;
        const aktifKontratlar = kayit.kontratlar ?? [];
        const tamamSayi = aktifKontratlar.filter(c => c.durum === 'tamam').length;
        const sekmeler = `<div class="han-sekmeler">
            <button class="dugme kucuk-d${this.hanSekme === 'tuccar' ? '' : ' ikincil'}" data-han-s="tuccar">İkmal</button>
            <button class="dugme kucuk-d${this.hanSekme === 'ocak' ? '' : ' ikincil'}" data-han-s="ocak">Laboratuvar (${tumLab.length})</button>
            <button class="dugme kucuk-d${this.hanSekme === 'birlestir' ? '' : ' ikincil'}" data-han-s="birlestir">Birleştir</button>
            <button class="dugme kucuk-d${this.hanSekme === 'kontrat' ? '' : ' ikincil'}" data-han-s="kontrat">Sinyal${tamamSayi ? ` (${tamamSayi}✓)` : ''}</button>
            <button class="dugme kucuk-d${this.hanSekme === 'tersane' ? '' : ' ikincil'}" data-han-s="tersane">Tersane</button>
            <span class="ara"></span>
            <span class="kucuk vurgu">${ikon('kredi', 13)} ${sayi(kredi)}</span>
            <span class="kucuk" style="color:#ffd26a">◈ ${oz.toFixed(1)}/${ozKap}</span>
            <span class="kucuk" style="color:#ff7e8e" title="Aşırı Yük Çekirdeği">✦ ${muhurSayi}</span>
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
            const sec = tumLab.find(p => p.id === this.ocakSecili) ?? null;
            const ogeHtml = (p: Parca, gemideMi: boolean) => {
                const kal = p.kalite ?? 0;
                const tasSay = p.taslar?.length ?? 0;
                const zarSnf = p.zar ? (p.zar >= 115 ? ' verim-iyi' : p.zar < 95 ? ' verim-dusuk' : '') : '';
                return `<button class="ocak-oge n${p.n}${sec?.id === p.id ? ' secili' : ''}${p.essiz ? ' essiz' : ''}${p.muhurlu ? ' muhurlu' : ''}${gemideMi ? ' takili' : ''}" data-ocak-sec="${p.id}">
                    ${ikon(p.tur, 16)}<span class="ad">${parcaAdi(p)}${kal > 0 ? ` +${kal}` : ''}</span>
                    ${gemideMi ? '<span class="takili-rozet">TAKILI</span>' : ''}
                    ${centik(p.n)}
                    <span class="ara"></span>
                    ${tasSay ? `<span class="kucuk vurgu">✦${tasSay}</span>` : ''}
                    ${p.zar ? `<span class="kucuk soluk${zarSnf}">%${p.zar}</span>` : ''}
                </button>`;
            };
            const listeHtml = tumLab.length
                ? `<div class="ocak-liste">
                    ${gemide.length ? `<div class="ocak-grup-baslik">Gemide (${gemide.length})</div>${gemide.map(p => ogeHtml(p, true)).join('')}` : ''}
                    ${ambar.length ? `<div class="ocak-grup-baslik">Ambar (${ambar.length})</div>${ambar.map(p => ogeHtml(p, false)).join('')}` : ''}
                   </div>`
                : '<div class="kucuk soluk" style="padding:12px 0">İşlenecek modül yok.</div>';

            let islemHtml = '';
            if (sec) {
                const t = TURLER[sec.tur];
                const kal = sec.kalite ?? 0;
                const dovBedel = DOV_OZ[sec.n];
                const sokOz = SOK_OZ[sec.n];
                const takiliMi = takili.has(sec.id);
                const bileUygun = !sec.muhurlu && kal < KALITE_MAX && oz >= BILE_OZ && kredi >= BILE_KREDI;
                const dovUygun = !sec.muhurlu && (t.sinif === 'silah' || t.sinif === 'govde') && oz >= dovBedel;
                const muhurUygun = !sec.muhurlu && muhurSayi >= 1;
                islemHtml = `<div class="ocak-sag">
                    <div class="ocak-kart">${parcaKarti(sec, null)}</div>
                    <div class="ocak-dugmeler">
                        <button class="dugme kucuk-d" data-ocak-bile="${sec.id}" ${bileUygun ? '' : 'disabled'}>Kalibre Et (+${BILE_ADIM} · ${BILE_OZ} Öz + ${BILE_KREDI} Kr)</button>
                        <button class="dugme kucuk-d" data-ocak-dov="${sec.id}" ${dovUygun ? '' : 'disabled'}>Rezonansla (Verim & Dahili · ${dovBedel} Öz)</button>
                        <button class="dugme ikincil kucuk-d" data-ocak-sok="${sec.id}" ${takiliMi ? 'disabled title="Ayrıştırmak için önce gemiden çıkar"' : ''}>${takiliMi ? 'Ayrıştır (Gemiden çıkar)' : `Ayrıştır (+${sokOz} Öz)`}</button>
                        <div class="ocak-muhur-not kucuk soluk">Aşırı Yük: +1 Kademe · +3. Dahili · −1 Kare · Risk</div>
                        <button class="dugme kucuk-d muhur-btn" data-ocak-muhur="${sec.id}" ${muhurUygun ? '' : 'disabled'}>✦ Aşırı Yükle (${muhurSayi} · Geri Alınmaz)</button>
                    </div>
                </div>`;
            }
            govdeHtml = portreBaslik('Baş Mühendis', 'Modül Laboratuvarı', 'Gemideki ve ambardaki modülleri kalibre et, rezonansla, aşırı yükle.', 'usta')
                + `<div class="ocak-kutu">${listeHtml}${islemHtml}</div>`;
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
            const pano = ben.kontratlar ?? [];
            const odulRozet = (c: { odulKredi: number; odulOz: number; odulKutu: boolean; odulMuhur?: number }) =>
                `<span class="vurgu">+${sayi(c.odulKredi)} Kr</span>`
                + (c.odulOz ? ` · <span style="color:#ffd26a">+${c.odulOz} Öz</span>` : '')
                + (c.odulKutu ? ' · <span>Modül</span>' : '')
                + (c.odulMuhur ? ` · <span style="color:#ff7e8e">✦ ${c.odulMuhur} Aşırı Yük</span>` : '');
            const aktifHtml = aktifKontratlar.length
                ? `<div class="etiket-k" style="margin-bottom:4px">Aktif Sinyal Kayıtları (${aktifKontratlar.length}/${MAX_AKTIF_KONTRAT})</div>
                   <div class="kontrat-liste">${aktifKontratlar.map(c => {
                       const tamam = c.durum === 'tamam';
                       const yz = Math.min(100, Math.round((c.ilerleme / Math.max(1, c.gerek)) * 100));
                       return `<div class="kontrat-kart${tamam ? ' tamam' : ''}">
                           <div class="satir"><b>${c.baslik}</b><span class="ara"></span>
                               ${tamam ? `<button class="dugme kucuk-d" data-kon-teslim="${c.kod}">Ödülü Al</button>` : `<span class="kucuk vurgu">${c.ilerleme} / ${c.gerek}</span>`}</div>
                           <div class="kucuk soluk">${c.hedefAd} · ${odulRozet(c)}</div>
                           <div class="zar-ray" style="margin-top:4px"><i style="width:${yz}%"></i></div>
                       </div>`;
                   }).join('')}</div>` : '';
            const panoHtml = `<div class="etiket-k" style="margin:6px 0 4px">Sistem Sinyal Kayıtları</div>
                <div class="kontrat-liste">${pano.length ? pano.map(c => {
                    const alindi = aktifKontratlar.some(x => x.kod === c.kod);
                    const dolu = aktifKontratlar.length >= MAX_AKTIF_KONTRAT;
                    const modHtml = c.modlar.map(m => `<span class="kontrat-mod">${m}</span>`).join('');
                    return `<div class="kontrat-kart">
                        <div class="satir"><b>${c.baslik}</b>${modHtml}<span class="ara"></span>
                            <button class="dugme kucuk-d${alindi ? ' ikincil' : ''}" data-kon-al="${c.kod}" ${alindi || dolu ? 'disabled' : ''}>${alindi ? 'Aktif' : 'Sinyali Aç'}</button></div>
                        <div class="kucuk soluk">${c.hedefAd} · ${odulRozet(c)}</div>
                    </div>`;
                }).join('') : '<div class="kucuk soluk">Açık sinyal kaydı yok.</div>'}</div>`;
            govdeHtml = portreBaslik('Sinyal Subayı', 'Sinyal Kayıtları', 'Yüksek riskli sistem karşılaşmalarını aç · ekipçe tamamla.', 'kahya') + aktifHtml + panoHtml;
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

        const html = sekmeler + govdeHtml;
        scrollKoru(g, ['.ocak-liste', '.gp-tersane', '.birlestir-liste', '.kontrat-liste'], () => {
            if (!yama(g, html)) return;
            g.querySelectorAll<HTMLElement>('[data-han-s]').forEach(b => {
                b.onclick = () => { this.hanSekme = b.dataset.hanS as typeof this.hanSekme; this.tuccar(d, ben); };
            });
            g.querySelectorAll<HTMLElement>('[data-al]').forEach(b => { b.onclick = () => this.b.niyet({ t: 'al', i: Number(b.dataset.al) }); });
            g.querySelectorAll<HTMLElement>('[data-geri-al]').forEach(b => {
                b.onclick = () => this.b.niyet({ t: 'geriAl', id: b.dataset.geriAl! });
            });
            g.querySelectorAll<HTMLElement>('[data-ocak-sec]').forEach(b => {
                b.onclick = () => { this.ocakSecili = b.dataset.ocakSec!; this.tuccar(d, ben); };
            });
            g.querySelector<HTMLElement>('[data-ocak-bile]')?.addEventListener('click', (e) => {
                this.b.niyet({ t: 'bile', p: (e.currentTarget as HTMLElement).dataset.ocakBile! });
            });
            g.querySelector<HTMLElement>('[data-ocak-dov]')?.addEventListener('click', (e) => {
                this.b.niyet({ t: 'dov', p: (e.currentTarget as HTMLElement).dataset.ocakDov! });
            });
            g.querySelector<HTMLElement>('[data-ocak-sok]')?.addEventListener('click', (e) => {
                this.b.niyet({ t: 'sok', p: (e.currentTarget as HTMLElement).dataset.ocakSok! });
                this.ocakSecili = null;
            });
            g.querySelector<HTMLElement>('[data-ocak-muhur]')?.addEventListener('click', (e) => {
                this.b.niyet({ t: 'muhurle', p: (e.currentTarget as HTMLElement).dataset.ocakMuhur! });
            });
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
        const kapat = () => { el.remove(); if (this.inceleEl === el) this.inceleEl = null; window.removeEventListener('keydown', esc); };
        const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') kapat(); };
        el.addEventListener('click', (e) => { if (e.target === el) kapat(); });
        el.querySelector('[data-inc-kapat]')!.addEventListener('click', kapat);
        window.addEventListener('keydown', esc);
        this.b.yon.kok.appendChild(el);
    }

    // ---------------------------------------------------------------- Ganimet

    /** Yeni parça: 'ben' farkından. İlk paket sayılmaz. */
    benDegisti(ben: BenPaketi): void {
        const idler = new Set(ben.kayit.parcalar.map(p => p.id));
        if (this.gorulenParca) {
            for (const p of ben.kayit.parcalar) {
                if (this.gorulenParca.has(p.id)) continue;
                this.ganimetSatiri(`${ikon(p.tur, 14)}<span>${parcaAdi(p)}</span>`, p.n);
                this.b.yon.nokta('gemi', !this.p.gemi.acik);
            }
        }
        this.gorulenParca = idler;
        this.gemi.guncelle(ben);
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
            <div class="satir"><button class="dugme ikincil" data-sifirla>Yerleşimi sıfırla</button></div>
            <div class="satir"><span class="etiket-k" style="width:110px">Pilot</span><span data-ad>${this.b.bag.ad}</span><span class="ara"></span>
                <button class="dugme ikincil kucuk-d" data-kod>Pilot kodu</button><button class="dugme ikincil kucuk-d" data-adi>Değiştir</button></div>
            <div class="kucuk" data-kod-yazi hidden style="user-select:all;word-break:break-all"></div>
            <div class="etiket-k" style="margin-top:10px">Tuşlar</div>
            <div class="kucuk soluk" style="line-height:1.6">Sol tık: uç / düşman seç · Basılı tut: sürükleyerek uç<br>
                Boşluk: seçili lazer · Q W E R: silahlar · <b>V</b>: gemi yeteneği · Esc: hedefi bırak<br>
                <b>Shift / S</b>: hızlı uçuş · <b>C</b>: %75 seyir · <b>X</b>: yavaşla (0)<br>
                <b>M</b>: Yıldız haritası · <b>H</b>: Galaksi · <b>J</b>: Sıçra<br>
                G: Gemi · P: Ekip · K: Hikâye · L: Yörünge · O: Ayarlar${this.b.bag.god ? ' · F2: GOD' : ''} · Teker: yakınlaş</div>`;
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
        g.querySelector<HTMLElement>('[data-adi]')!.onclick = pilotDegistir;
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
            ['essiz', 'Eşsiz Ver'], ['muhur 3', '+3 Aşırı Yük'],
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
