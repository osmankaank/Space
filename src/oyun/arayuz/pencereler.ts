// Oyunun pencereleri (§11, §12). Her biri yüzen bir Pencere'nin içini doldurur.
// Sık değişen sayılar ve çubuklar doğrudan güncellenir; iskelet yalnızca
// yapısı değişince yeniden kurulur (düğmeler titremesin).

import { DUSMAN_BAYRAK, type BenPaketi, type DurumPaketi, type Gx, type OyuncuSatiri } from '../../../shared/oyun/ag';
import { SICRAMA_HAZIRLIK } from '../../../shared/oyun/evren';
import { GK, sistemBul, sistemKodu, sistemYerleri, uzaklik, yakitBedeli } from '../../../shared/oyun/galaksi';
import { YILDIZLAR, generateSystem } from '../../../shared/oyun/sistem';
import { D, seviyeCan } from '../../../shared/oyun/denge';
import { DUGUM_ADI, type Dugum, type Harita } from '../../../shared/oyun/harita';
import { CUBUK_TUSLARI, NADIRLIK, TURLER, parcaAdi, type Nadirlik, type SilahYapi, type TurId } from '../../../shared/oyun/parca';
import type { Niyet } from '../../../shared/oyun/sefer';
import type { Baglanti } from '../baglanti';
import type { Istemci } from '../istemci';
import { GalaksiPenceresi, ganimetNokta } from './galaksi';
import { GemiPenceresi, centik, parcaKarti, silahOzeti } from './gemi';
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
    /** Tahmin edilen kendi konumum. */
    benimKonum(): { x: number; z: number } | null;
    olcum(): { fps: number; cagri: number; ucgen: number };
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
/** Yerin okunur adı (G3): han, `KOD · Kızıl Dev yakını`, `KOD · Alfa — Kayalık`. */
export function yerAdi(kod: string): string {
    const s = sistemBul(kod);
    if (!s) return kod;
    const y = sistemYerleri(s).find(x => x.kod === kod);
    return !y || y.tur === 'han' ? s.ad : `${s.ad} · ${y.ad}`;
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
    private oylamaAcildi = false;
    private oyunActi = false;
    private sonucAcildi = false;
    private haritaSurum = -1;
    /** Sistemin içinde seçilen yer (G3, Yıldız haritası): J oraya götürür. */
    yerHedef: string | null = null;
    /** Takip ettiğim pilotun en son görülen yeri: aynı sistemde başka yere geçince oraya hedef seçilir. */
    private liderIzi = '';
    /** Eylem çubuğunda basılan kutu: kaymazsa tıklama, kayarsa (yalnızca Q-R) başka kutuya taşınır. */
    private cubukBas: { i: number; x: number; y: number; hayalet: HTMLElement | null } | null = null;

    constructor(private b: Baglam) {
        const y = b.yon;
        const ekle = (id: string, baslik: string, ik: string, yer: Pencere['ayar']['yer'], acik: boolean, ek: Partial<Pencere['ayar']> = {}) =>
            (this.p[id] = y.ekle({ id, baslik, ikon: ik, yer, acik, ...ek }));

        ekle('durum', 'Durum', 'durum', { sol: 12, alt: 12 }, true, { genislik: 260, sinif: 'durum-pen' });
        ekle('eylem', 'Eylem çubuğu', 'eylem', { orta: 0, alt: 12 }, true);
        ekle('gorev', 'Görev', 'gorev', { orta: 0, ust: 8 }, true, { genislik: 380, sinif: 'gorev-pen' });
        ekle('hedef', 'Hedef', 'hedef', { sol: 12, alt: 140 }, true, { genislik: 260 });
        ekle('mini', 'Mini harita', 'mini', { sag: 12, ust: 8 }, true);
        ekle('ganimet', 'Ganimet', 'ganimet', { sag: 12, ust: 270 }, true, { genislik: 220 });
        ekle('ekip', 'Ekip', 'ekip', { sol: 12, ust: 8 }, false, { tus: 'p', genislik: 280 });
        ekle('gemi', 'Gemi', 'gemi', { orta: -140, ust: 140 }, false, { tus: 'g' });
        ekle('yildiz', 'Yıldız haritası', 'yildiz', { orta: 0, ust: 150 }, false, { tus: 'm' });
        ekle('galaksi', 'Galaksi haritası', 'galaksi', { orta: 0, ust: 70 }, false, { tus: 'h', genislik: 822 });
        // İstasyonda oylama da açık: Tüccar yıldız haritasının (ust 150, ~340 boy) altında durur.
        ekle('tuccar', 'Tüccar', 'tuccar', { orta: 0, ust: 500 }, false, { durumsal: true });
        ekle('sonuc', 'Sonuç', 'sonuc', { orta: 0, ust: 130 }, false, { durumsal: true, genislik: 420 });
        ekle('ayarlar', 'Ayarlar', 'ayarlar', { orta: 0, ust: 160 }, false, { tus: 'o', genislik: 300 });
        if (b.bag.god) ekle('god', 'GOD', 'god', { sol: 12, ust: 150 }, false, { tus: 'f2', genislik: 260, sinif: 'god-pen' });

        this.gemi = new GemiPenceresi(this.p.gemi, n => b.niyet(n), () => b.yon.olcek);
        this.p.yildiz.onAc = () => { this.haritaSurum = -1; this.yildiz(); };
        this.galaksi = new GalaksiPenceresi(this.p.galaksi, () => b.yon.olcek, {
            burasi: () => (b.bag.d?.gx && b.bag.d.sf.dg ? sistemKodu(b.bag.d.sf.dg) : null),
            sicra: (kod) => b.niyet({ t: 'sicra', kod }),
            hazirlik: () => b.bag.d?.gx?.hd ?? null,
            pilotlar: () => (b.bag.d?.gx ? b.bag.pilotlar.filter(r => r[0] !== b.bag.id) : []),
            takip: () => b.bag.d?.gx?.tk ?? null,
            yakit: () => b.bag.d?.gx?.yk ?? null,
        });
        this.p.galaksi.onAc = () => this.galaksi.ac();
        if (this.p.galaksi.acik) this.galaksi.ac();   // açık kaydedilmişse onAc çağrılmaz
        this.iskeletler();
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
            <div class="satir" data-yakit style="display:none"><span class="etiket-k" style="width:44px">Yakıt</span>${cubuk('yakit', 'yak')}</div>
            <div class="satir"><span class="yedekler" data-yedek></span><span class="ara"></span>
                <span class="vurgu">${ikon('kredi', 15)}</span><span class="buyuk" data-kredi>0</span></div>`;
        this.p.hedef.govde.innerHTML = `<div class="satir"><span data-ad class="soluk">Hedef yok</span><span class="ara"></span><span class="kucuk soluk" data-sayi></span></div>
            <div class="satir">${cubuk('tehlike ince', 'hc')}</div>`;
        this.p.mini.govde.innerHTML = `<canvas width="200" height="200" style="display:block;cursor:crosshair"></canvas>`;
        const tuval = this.p.mini.govde.querySelector('canvas')!;
        tuval.addEventListener('pointerdown', (e) => {
            const r = tuval.getBoundingClientRect();
            const x = ((e.clientX - r.left) / r.width * 2 - 1) * D.ALAN * 1.05;
            const z = ((e.clientY - r.top) / r.height * 2 - 1) * D.ALAN * 1.05;
            this.b.git(x, z);
        });
        this.p.ganimet.govde.innerHTML = `<div class="ganimet-liste"></div>`;
        this.ayarlar();
        this.godIskelet();
    }

    // ---------------------------------------------------------------- her ~15 Hz

    guncelle(): void {
        const d = this.b.bag.d;
        const ben = this.b.bag.ben;
        if (!d) return;
        const me = d.g.find(x => x.id === this.b.bag.id) ?? null;
        this.durum(d, me);
        this.eylem(d, me, ben);
        this.gorev(d, me);
        this.hedef(d, me);
        this.ekip(d);
        this.yerHedefGuncelle(d);
        this.yildiz();
        this.tuccar(d, ben);
        this.sonuc(d, ben);
        this.krediAkisi(me);
        this.ganimetSoldur();
        this.galaksi.guncelle();
        if (this.p.god) this.godOlcum(d);
        const istasyon = d.w.tur === 'istasyon' && d.sf.d === 'sistem';
        this.gemi.izin(d.sf.d === 'hangar' || istasyon, d.sf.d === 'hangar' || istasyon);
    }

    /** Mini harita daha seyrek (canvas). */
    miniCiz(): void {
        const d = this.b.bag.d;
        if (!d || !this.p.mini.acik) return;
        const c = this.p.mini.govde.querySelector('canvas')!;
        const g = c.getContext('2d')!;
        const S = c.width, k = S / 2 / (D.ALAN * 1.05);
        const px = (x: number) => S / 2 + x * k, pz = (z: number) => S / 2 + z * k;
        g.clearRect(0, 0, S, S);
        g.strokeStyle = 'rgba(120,200,255,0.25)';
        g.beginPath(); g.arc(S / 2, S / 2, D.ALAN * k, 0, Math.PI * 2); g.stroke();
        g.fillStyle = 'rgba(120,200,255,0.04)'; g.fill();
        // Radar (ortak): her gemi çevresinde D.RADAR; düşmanlar yalnızca bunların içinde görünür.
        g.fillStyle = 'rgba(79,214,255,0.06)';
        g.strokeStyle = 'rgba(79,214,255,0.22)';
        for (const o of d.g) {
            if (o.olu) continue;
            g.beginPath(); g.arc(px(o.x), pz(o.z), D.RADAR * k, 0, Math.PI * 2); g.fill(); g.stroke();
        }
        // Küçük düşmanlar: pasif sarı, saldırgan kırmızı, sana saldıran büyük ve parlak.
        for (const s of this.b.ist.suru.values()) {
            const ofkeli = (s.bayrak & DUSMAN_BAYRAK.ofkeli) !== 0;
            g.fillStyle = ofkeli ? '#ff4d5e' : (s.bayrak & DUSMAN_BAYRAK.saldirgan) ? 'rgba(255,90,100,0.8)' : 'rgba(255,214,110,0.8)';
            const r = ofkeli ? 3 : 2;
            g.fillRect(px(s.x) - r / 2, pz(s.z) - r / 2, r, r);
        }
        for (const [, x, z, durum] of d.en) {
            g.fillStyle = durum === 2 ? 'rgba(132,148,171,0.5)' : durum === 1 ? '#ff4d5e' : '#ffd36b';
            g.fillRect(px(x) - 4, pz(z) - 4, 8, 8);
        }
        if (d.w.ist) { g.fillStyle = '#4fd6ff'; g.fillRect(px(d.w.ist.x) - 5, pz(d.w.ist.z) - 5, 10, 10); }
        for (const e of d.e) {
            g.fillStyle = e[1] === 2 || (e[7] & (DUSMAN_BAYRAK.saldirgan | DUSMAN_BAYRAK.ofkeli)) ? '#ff4d5e' : '#ffd66e';
            const r = e[1] === 2 ? 6 : 3.5;
            g.beginPath(); g.arc(px(e[2]), pz(e[3]), r, 0, Math.PI * 2); g.fill();
        }
        if (d.T) {
            g.fillStyle = '#4fd6ff';
            g.beginPath(); g.arc(px(d.T[0]), pz(d.T[1]), 6, 0, Math.PI * 2); g.fill();
        }
        const benim = this.b.benimKonum();
        for (const o of d.g) {
            if (o.olu) continue;
            const ben = o.id === this.b.bag.id;
            const p = ben && benim ? benim : o;
            g.fillStyle = ben ? '#4fdc7a' : '#49a6ff';
            g.beginPath(); g.arc(px(p.x), pz(p.z), ben ? 4 : 3, 0, Math.PI * 2); g.fill();
            if (ben && o.h) {
                g.strokeStyle = 'rgba(79,220,122,0.5)';
                g.beginPath(); g.moveTo(px(p.x), pz(p.z)); g.lineTo(px(o.h[0]), pz(o.h[1])); g.stroke();
            }
        }
    }

    // ---------------------------------------------------------------- Durum

    private durum(d: DurumPaketi, me: OyuncuSatiri | null): void {
        const g = this.p.durum.govde;
        if (!me && d.gx && d.gx.yd > 0) return;   // yolculukta gemi yok: son değerler kalsın
        cubukYaz(g, 'can', me?.can ?? 0, me?.mc ?? 0);
        cubukYaz(g, 'kal', me?.kal ?? 0, me?.mk ?? 0);
        const ys = g.querySelector<HTMLElement>('[data-yakit]')!;
        if ((ys.style.display === 'none') !== !d.gx) ys.style.display = d.gx ? '' : 'none';
        if (d.gx) cubukYaz(g, 'yak', d.gx.yk, GK.DEPO);
        yaz(g.querySelector('[data-kredi]'), sayi(me?.kr ?? 0));
        const hangar = d.sf.d === 'hangar';
        const yd = Math.min(12, d.w.yd);
        // Galakside (G2) yedek gemi yok: ölünce son yanaşılan handa doğulur.
        yama(g.querySelector('[data-yedek]') as HTMLElement, hangar || yd < 0 ? '' : `<span class="etiket-k">Yedek</span>${ikon('yedek', 15).repeat(yd)}`);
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
        if (yama(g, `<div class="eylem"><div class="e-grup">${lz}</div><div class="e-grup">${qr}</div></div>`)) this.eylemBagla(g);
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

    private gorev(d: DurumPaketi, me: OyuncuSatiri | null): void {
        const g = this.p.gorev.govde;
        if (d.gx) { this.gorevGalaksi(g, d, me, d.gx); return; }
        const ben = this.b.bag.ben;
        const sf = d.sf, w = d.w;
        let html: string;
        let bar: [string, number, number] | null = null;
        if (sf.d === 'hangar') {
            const acik = ben?.kayit.bolge ?? 1;
            const ilk = ben && !ben.kayit.ogretici;
            const ekip = d.g.map(o => `<span class="${o.hazir ? 'vurgu' : 'soluk'}">${o.hazir ? '✔' : '…'} ${o.ad}</span>`).join(' ');
            html = `<div class="gorev-satir">Hangar</div>
                <div class="satir" style="justify-content:center;margin-top:6px">
                    ${ilk ? '<span class="soluk">İlk sefer: kısa öğretici</span>' : `<span class="etiket-k">Bölge</span>
                    ${[1, 2, 3, 4, 5].map(n => `<button class="dugme kucuk-d ${n === sf.b ? 'secili' : 'ikincil'}" data-bolge="${n}" ${n > acik ? 'disabled' : ''}>${n}</button>`).join('')}`}
                    <button class="dugme ${me?.hazir ? 'secili' : ''}" data-hazir>${me?.hazir ? 'Hazırım ✔' : 'Sefere çık'}</button>
                </div>
                <div class="kucuk" style="margin-top:6px">${ekip}</div>`;
        } else if (sf.d === 'gecis') {
            html = `<div class="gorev-satir">Sıçrama… <b>${Math.max(0, sf.gk).toFixed(1)}</b></div>`;
        } else if (sf.d === 'sonuc') {
            html = `<div class="gorev-satir">${sf.kz ? 'Eve döndünüz' : 'Sefer kaybedildi'} — hangara <b>${sf.sk}</b></div>`;
        } else {
            const ad = `${DUGUM_ADI[w.tur as Dugum['tur']] ?? ''} · seviye ${w.sv}`;
            let satir: string;
            if (w.f === 'savas') {
                satir = w.bu >= 0
                    ? `<span class="uyari">BOSS GELİYOR ${Math.ceil(w.bu)}</span>`
                    : `Boss geliyor <b>%${Math.floor(w.bar * 100)}</b>`;
                bar = ['', w.bar, 1];
            } else if (w.f === 'boss') {
                const boss = d.e.find(e => e[1] === 2);
                satir = `<span class="tehlike">Boss</span>${boss ? ` <b>${sayi(boss[5])}</b>` : ''}`;
                if (boss) bar = ['tehlike', boss[5], boss[6]];
            } else if (w.f === 'sandik') {
                satir = `Boss yenildi — düşenleri topla <b>${Math.max(0, Math.ceil(D.SANDIK_SURESI - w.ft))}</b>`;
            } else if (w.f === 'tahliye' && d.T) {
                satir = `Taşıma gemisini koru — <b>${Math.ceil(d.T[5])} sn</b>`;
                bar = ['', d.T[3], d.T[4]];
            } else if (sf.oy) {
                const sure = sf.oy.k >= 0 ? ` <b>${Math.ceil(sf.oy.k)}</b>` : '';
                satir = `Sıradaki sistem? Yıldız haritasından oy ver (M)${sure}`;
            } else if (w.f === 'istasyon') {
                satir = 'İstasyon: tüccar ve birleştirme';
            } else satir = '—';
            html = `<div class="kucuk soluk">${sf.og ? 'Öğretici · ' : ''}${ad}</div><div class="gorev-satir">${satir}</div>${bar ? cubuk(bar[0], 'gb') : ''}`;
        }
        if (yama(g, html)) {
            g.querySelector<HTMLElement>('[data-hazir]')?.addEventListener('click', () => this.b.niyet({ t: 'hazir', ac: !me?.hazir }));
            g.querySelectorAll<HTMLElement>('[data-bolge]').forEach(x => { x.onclick = () => this.b.niyet({ t: 'bolge', b: Number(x.dataset.bolge) }); });
        }
        if (bar) cubukYaz(g, 'gb', bar[1], bar[2], bar[2] > 1);
    }

    /** G2: bulunduğun sistem, sıçrama, yolculuk, ölüm; rota ve ambar uyarısı. */
    private gorevGalaksi(g: HTMLElement, d: DurumPaketi, me: OyuncuSatiri | null, gx: Gx): void {
        const w = d.w, dg = d.sf.dg ?? '', s = sistemBul(dg), ad = yerAdi(dg);
        const han = w.tur === 'istasyon';
        const t = s ? Math.max(1, Math.min(5, Math.round(s.tehlike))) : 1;
        const z = s ? ganimetNokta(s) : 1;
        const baslik = han ? `${ad} · han` : `${ad} · tehlike ${'●'.repeat(t)} · ganimet ${'●'.repeat(z)} · seviye ${w.sv}`;
        let satir: string;
        let bar: [string, number, number, boolean] | null = null;
        if (gx.yd > 0) satir = `Yolculuk: <b>${ad}</b>`;
        else if (me?.olu) satir = `<span class="tehlike">Gemin düştü</span> · doğuş: ${this.b.bag.ben?.kayit.han ?? 'han'}${gx.dg > 0 ? ` <b>${Math.ceil(gx.dg)}</b>` : ''}`;
        else if (gx.hd && me) {
            const ici = sistemKodu(gx.hd) === sistemKodu(dg);
            satir = `${ici ? 'Gitmeye' : 'Sıçramaya'} hazırlanıyor: <b>${ici ? yerAdi(gx.hd).split(' · ').pop() : yerAdi(gx.hd)}</b> · <span class="soluk">ateş edilmez · J: kes</span>`;
            bar = ['sicrama', SICRAMA_HAZIRLIK - me.sj, SICRAMA_HAZIRLIK, false];
        } else if (han) satir = 'Ambarın güvende · depo dolu · tüccar ve birleştirme';
        else if (w.f === 'savas') {
            satir = w.bu >= 0 ? `<span class="uyari">BOSS GELİYOR ${Math.ceil(w.bu)}</span>` : `Boss geliyor <b>%${Math.floor(w.bar * 100)}</b>`;
            bar = ['', w.bar, 1, false];
        } else if (w.f === 'boss') {
            const boss = d.e.find(e => e[1] === 2);
            satir = `<span class="tehlike">Boss</span>${boss ? ` <b>${sayi(boss[5])}</b>` : ''}`;
            if (boss) bar = ['tehlike', boss[5], boss[6], true];
        } else if (w.f === 'sandik') satir = `Boss yenildi — düşenleri topla <b>${Math.max(0, Math.ceil(D.SANDIK_SURESI - w.ft))}</b>`;
        else if (w.f === 'bitti') satir = 'Burası temizlendi · sistemde başka yere git (M) ya da sıçra (H)';
        else satir = '—';
        const r = this.galaksi.rota, h = this.galaksi.hedef, yh = this.galaksi.yakitHesabi();
        const yakit = yh ? ` · yakıt ${yh.gerek}${yh.yeter < r!.length - 1 ? ` <span class="uyari-k">(deponda ${yh.depo})</span>` : ''}` : '';
        const rota = gx.yd > 0 ? '' : this.yerHedef
            ? `<div class="kucuk" style="margin-top:4px">Gidilecek yer: <b class="vurgu">${yerAdi(this.yerHedef).split(' · ').pop()}</b> · <span class="soluk">J: git</span></div>`
            : r && h
                ? `<div class="kucuk" style="margin-top:4px">Rota: <b class="vurgu">${h.ad}</b> · ${r.length - 1} sıçrama${yakit} · <span class="soluk">J: sıradakine sıçra</span></div>`
                : han || w.f === 'bitti' ? '<div class="kucuk soluk" style="margin-top:4px">Yıldız haritası (M): sistemde bir yer seç · Galaksi haritası (H): sıçra</div>' : '';
        const risk = gx.rk && gx.yd <= 0 ? '<div class="kucuk uyari-k">Bulduğun her şey bir hana yanaşana kadar tehlikede</div>' : '';
        const lider = gx.tk ? this.b.bag.pilotlar.find(r => r[0] === gx.tk) : null;
        const takip = lider ? `<div class="kucuk soluk" style="margin-top:2px">Takip: <b style="color:#7dffb0">${lider[1]}</b>${lider[2] === d.sf.dg ? ' · o gidince sen de gidersin' : ` · ${yerAdi(lider[2])}`}</div>` : '';
        yama(g, `<div class="kucuk soluk">${baslik}</div><div class="gorev-satir">${satir}</div>${bar ? cubuk(bar[0], 'gb') : ''}${rota}${takip}${risk}`);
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
                ad = e[1] === 2 ? (d.w.tur === 'final' ? 'Final Boss' : 'Boss') : 'Elit';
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
        const benId = this.b.bag.id, tk = d.gx?.tk ?? null;
        const digerleri = d.g.filter(o => o.id !== benId);
        // G2: başka sistemdekiler de listelenir (yeri tıklanınca galaksi haritasında rota çizilir).
        const pl = d.gx ? this.b.bag.pilotlar : [];
        const uzakta = pl.filter(r => r[0] !== benId && !digerleri.some(o => o.id === r[0]));
        if ((digerleri.length || uzakta.length) && !this.ekipAcildi) { this.ekipAcildi = true; this.p.ekip.ac(); }
        const g = this.p.ekip.govde;
        const takipD = (id: string) => d.gx ? `<button class="dugme kucuk-d ${tk === id ? 'secili' : 'ikincil'}" data-takip="${id}">${tk === id ? 'Takipte' : 'Takip et'}</button>` : '';
        const beni = pl.filter(r => r[4] === benId).map(r => r[1]);
        const html = (beni.length ? `<div class="kucuk soluk" style="margin-bottom:6px">Seni takip ediyor: <b>${beni.join(', ')}</b></div>` : '')
            + digerleri.map(o => `<div data-o="${o.id}" style="margin-bottom:6px"><div class="satir"><span>${o.ad}</span><span class="ara"></span><span class="kucuk soluk" data-dg></span>${takipD(o.id)}</div>
            <div class="satir">${cubuk('can ince', `c-${o.id}`)}</div><div class="satir">${cubuk('kalkan ince', `k-${o.id}`)}</div></div>`).join('')
            + uzakta.map(([id, ad, yer, yolda]) => `<div class="satir" style="margin-bottom:6px"><span>${ad}</span><span class="ara"></span>
                <button class="dugme ikincil kucuk-d" data-git="${yer}" title="Oraya git: sistemin içindeyse Yıldız haritası, değilse Galaksi haritasında rota">${yolda ? '→ ' : ''}${yerAdi(yer)}</button>${takipD(id)}</div>`).join('')
            || '<span class="soluk kucuk">Tek başınasın. Arkadaşın aynı sunucuya bağlanınca burada görünür.</span>';
        if (yama(g, html)) {
            g.querySelectorAll<HTMLElement>('[data-takip]').forEach(x => { x.onclick = () => this.b.niyet({ t: 'takip', id: x.dataset.takip === tk ? null : x.dataset.takip! }); });
            g.querySelectorAll<HTMLElement>('[data-git]').forEach(x => {
                x.onclick = () => {
                    const yer = x.dataset.git!;
                    if (sistemKodu(yer) === sistemKodu(d.sf.dg ?? '')) { this.yerHedef = yer === d.sf.dg ? null : yer; this.p.yildiz.ac(); }
                    else { this.galaksi.hedefSec(sistemBul(yer)); this.p.galaksi.ac(); }
                };
            });
        }
        for (const o of digerleri) {
            cubukYaz(g, `c-${o.id}`, o.can, o.mc, false);
            cubukYaz(g, `k-${o.id}`, o.kal, o.mk, false);
            yaz(g.querySelector(`[data-o="${o.id}"] [data-dg]`), o.olu ? (d.gx ? 'düştü' : o.dg > 0 ? `doğuyor ${Math.ceil(o.dg)}` : 'yedek yok') : o.sj > 0 ? 'sıçrıyor' : '');
        }
    }

    // ---------------------------------------------------------------- Yıldız haritası + oylama

    private yildiz(): void {
        const d = this.b.bag.d, h = this.b.bag.harita;
        const oy = d?.sf.oy ?? null;
        // Oylama haritayı açar; kendi açtıysa oylama bitince kapatır (yeni sistemde ekranı örtmesin).
        if (oy && !this.oylamaAcildi) { this.oylamaAcildi = true; this.oyunActi = !this.p.yildiz.acik; this.p.yildiz.ac(); }
        if (!oy && this.oylamaAcildi) { this.oylamaAcildi = false; if (this.oyunActi) this.p.yildiz.kapat(); }
        if (!this.p.yildiz.acik || !d) return;
        const g = this.p.yildiz.govde;
        if (d.gx) { this.sistemHaritasi(g, d, d.gx); return; }
        if (!h) { yama(g, '<div class="soluk" style="padding:10px">Sefer başlayınca harita burada açılır.</div>'); return; }
        const html = this.haritaHtml(h, d);
        if (yama(g, html)) {
            g.querySelectorAll<SVGGElement>('.dugum.secenek').forEach(el => {
                el.addEventListener('click', () => this.b.niyet({ t: 'oy', s: el.dataset.id! }));
            });
            g.querySelector<HTMLElement>('[data-ev]')?.addEventListener('click', () => this.b.niyet({ t: 'oy', s: 'ev' }));
        }
        if (d.sf.oy && d.sf.oy.k >= 0) yaz(g.querySelector('[data-oyk]'), String(Math.ceil(d.sf.oy.k)));
    }

    /** Seçili yer geçersizleşince (varıldı, sistemden çıkıldı) bırakılır; lider sistemde başka yere geçince hedef olur. */
    private yerHedefGuncelle(d: DurumPaketi): void {
        const dg = d.sf.dg ?? '';
        if (!d.gx || (this.yerHedef && (this.yerHedef === dg || sistemKodu(this.yerHedef) !== sistemKodu(dg)))) this.yerHedef = null;
        const ly = d.gx?.tk ? this.b.bag.pilotlar.find(r => r[0] === d.gx!.tk)?.[2] ?? null : null;
        // Lider yer değiştirince ya da sen onun sistemine varınca: yerini hedefle (Bırak dersen bir daha zorlamaz).
        const iz = `${ly}|${sistemKodu(dg)}`;
        if (iz !== this.liderIzi) {
            this.liderIzi = iz;
            if (ly && ly !== dg && sistemKodu(ly) === sistemKodu(dg)) this.yerHedef = ly;
        }
    }

    /**
     * G3: bulunduğun sistemin haritası (Elite'in sistem haritası gibi şematik): solda yıldız,
     * sağa doğru gezegenler. Bir yere tıkla, Git (J): sistemin içinde yakıt harcanmaz.
     */
    private sistemHaritasi(g: HTMLElement, d: DurumPaketi, gx: Gx): void {
        const dg = d.sf.dg ?? '', s = sistemBul(dg);
        if (!s) { yama(g, ''); return; }
        const yerler = sistemYerleri(s), gs = generateSystem(s.tohum, s.yildiz);
        const yt = YILDIZLAR.find(y => y.kind === s.yildiz) ?? YILDIZLAR[0];
        const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
        const pl = this.b.bag.pilotlar.filter(r => r[0] !== this.b.bag.id && sistemKodu(r[2]) === s.kod);
        const W = 460, H = 172, cy = 74, x0 = s.han ? 150 : 112;
        const xs = yerler.map(y => (y.sira === 0 ? (s.han ? 92 : 40) : x0 + (y.sira - 1) * ((W - 34 - x0) / Math.max(1, yerler.length - 2))));
        let svg = `<line class="yorunge" x1="40" y1="${cy}" x2="${W - 20}" y2="${cy}"/>`;
        svg += `<circle cx="40" cy="${cy}" r="28" fill="${hex(yt.renk)}" style="filter:drop-shadow(0 0 10px ${hex(yt.renk)})"/>`;
        yerler.forEach((y, i) => {
            const x = xs[i], burada = y.kod === dg, secili = y.kod === this.yerHedef, gidiyor = y.kod === gx.hd;
            let sekil: string, r = 30;
            if (y.tur === 'gezegen') {
                const p = gs.planets[y.sira - 1];
                r = 7 + Math.max(0, Math.min(1, (p.radius - 950) / 1400)) * 9;
                sekil = `${p.halka ? `<ellipse cx="${x}" cy="${cy}" rx="${r * 1.9}" ry="${r * 0.5}" fill="none" stroke="${hex(p.renk)}" stroke-opacity="0.6"/>` : ''}
                    <circle cx="${x}" cy="${cy}" r="${r}" fill="${hex(p.renk)}" stroke="${hex(p.renk2)}" stroke-width="2"/>`;
            } else if (y.tur === 'han') {
                r = 11;
                sekil = `<rect x="${x - 8}" y="${cy - 8}" width="16" height="16" transform="rotate(45 ${x} ${cy})" fill="#0b1a2a" stroke="#4fd6ff" stroke-width="2"/>`;
            } else sekil = `<circle cx="${x}" cy="${cy}" r="30" fill="transparent"/>`;
            const [ad1, ad2] = y.tur === 'gezegen' ? y.ad.split(' — ') : [y.ad, ''];
            const kim = pl.filter(q => q[2] === y.kod).map(q => q[1] + (q[3] ? ' →' : ''));
            const ust = [...(burada ? ['Buradasın'] : []), ...kim].join(' · ');
            svg += `<g class="yer${burada ? ' burada' : ''}${secili ? ' secili' : ''}${gidiyor ? ' gidiyor' : ''}" data-yer="${y.kod}">
                ${sekil}
                ${burada || secili || gidiyor ? `<circle class="halka" cx="${x}" cy="${cy}" r="${r + 7}"/>` : ''}
                ${ust ? `<text class="${burada ? 'burada-y' : 'pilot-y'}" x="${x}" y="${cy - r - 14}">${ust}</text>` : ''}
                <text x="${x}" y="${cy + (y.tur === 'yildiz' ? 46 : r + 18)}">${ad1}</text>
                ${ad2 ? `<text class="tur" x="${x}" y="${cy + r + 31}">${ad2.toLocaleUpperCase('tr')}</text>` : ''}
            </g>`;
        });
        const t = Math.max(1, Math.min(5, Math.round(s.tehlike))), z = ganimetNokta(s);
        const hedef = this.yerHedef ? yerler.find(y => y.kod === this.yerHedef) : null;
        const hz = gx.hd && sistemKodu(gx.hd) === s.kod ? yerler.find(y => y.kod === gx.hd) : null;
        const alt = hz
            ? `<span>Gitmeye hazırlanıyor: <b>${hz.ad}</b></span><span class="ara"></span><button class="dugme kucuk-d" data-kes>Kes (J)</button>`
            : hedef
                ? `<span>Seçili: <b style="color:#7dffb0">${hedef.ad}</b> <span class="soluk">· yakıt harcanmaz</span></span><span class="ara"></span>
                    <button class="dugme ikincil kucuk-d" data-birak>Bırak</button><button class="dugme kucuk-d" data-git>Git (J)</button>`
                : `<span class="soluk">Bir yere tıkla, Git (J). Sistemin içinde yakıt harcanmaz.${yerler[0].tur === 'yildiz' ? ' Yıldız yakınında depo yavaş dolar.' : ''}</span>`;
        const html = `<div class="kucuk soluk" style="margin-bottom:2px">${s.ad} · ${yt.ad} · tehlike ${'●'.repeat(t)} · ganimet ${'●'.repeat(z)}</div>
            <svg class="sistem-svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${svg}</svg>
            <div class="satir kucuk" style="gap:6px;min-height:26px">${alt}</div>`;
        if (yama(g, html)) {
            g.querySelectorAll<SVGGElement>('[data-yer]').forEach(el => {
                el.addEventListener('click', () => { const k = el.dataset.yer!; this.yerHedef = k === dg ? null : k; });
            });
            g.querySelector<HTMLElement>('[data-git]')?.addEventListener('click', () => { if (this.yerHedef) this.b.niyet({ t: 'sicra', kod: this.yerHedef }); });
            g.querySelector<HTMLElement>('[data-birak]')?.addEventListener('click', () => { this.yerHedef = null; });
            g.querySelector<HTMLElement>('[data-kes]')?.addEventListener('click', () => this.b.niyet({ t: 'sicra', kod: null }));
        }
    }

    /** J (G2-G3): sistemde seçili yer varsa oraya, yoksa rotada sıradaki sisteme; yakıt yetmezse nedenini söyler. */
    sicraHedefi(): { kod: string } | { neden: string } {
        const d = this.b.bag.d;
        if (!d?.gx) return { neden: '' };
        if (this.yerHedef) return { kod: this.yerHedef };
        const s = this.galaksi.siradaki(), b = sistemBul(d.sf.dg ?? '');
        if (!s || !b) return { neden: 'Önce bir hedef seç: Yıldız haritası (M) sistemin içi, Galaksi haritası (H) başka sistemler' };
        const bedel = yakitBedeli(uzaklik(b, s));
        if (d.gx.yk < bedel) return { neden: `Yakıt yetmiyor: ${bedel} gerek, deponda ${d.gx.yk}. Yıldız yakınında ya da handa dolar.` };
        return { kod: s.kod };
    }

    private haritaHtml(h: Harita, d: DurumPaketi): string {
        const sutun = Math.max(...h.dugumler.map(x => x.sutun)) + 1;
        const W = Math.max(420, sutun * 110), Hh = 260;
        const yerler = new Map<string, [number, number]>();
        for (const n of h.dugumler) {
            const ayni = h.dugumler.filter(x => x.sutun === n.sutun).length;
            yerler.set(n.id, [50 + n.sutun * ((W - 100) / Math.max(1, sutun - 1)), Hh / 2 + (n.sira - (ayni - 1) / 2) * 80]);
        }
        const gecilen = new Set(d.sf.gc);
        const oy = d.sf.oy;
        const benimOy = oy?.o[this.b.bag.id ?? ''] ?? null;
        const guc = this.gucSeviyesi();
        let bag = '', dug = '';
        for (const n of h.dugumler) {
            const [x1, y1] = yerler.get(n.id)!;
            for (const b of n.baglar) {
                const [x2, y2] = yerler.get(b)!;
                bag += `<line class="bag${gecilen.has(n.id) && gecilen.has(b) ? ' gecildi' : ''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
            }
        }
        for (const n of h.dugumler) {
            const [x, y] = yerler.get(n.id)!;
            const secenek = !!oy && oy.s.includes(n.id);
            const fark = n.seviye - guc;
            const renk = n.tur === 'istasyon' ? '#4fd6ff' : fark <= -1 ? '#4fdc7a' : fark <= 1 ? '#ffd36b' : '#ff4d5e';
            const oylar = oy ? Object.entries(oy.o).filter(([, s]) => s === n.id).map(([id]) => d.g.find(o => o.id === id)?.ad ?? id) : [];
            const sinif = `dugum${secenek ? ' secenek' : ''}${benimOy === n.id ? ' oyum' : ''}${d.sf.dg === n.id ? ' burada' : ''}`;
            dug += `<g class="${sinif}" data-id="${n.id}">
                <circle cx="${x}" cy="${y}" r="20" stroke="${gecilen.has(n.id) && d.sf.dg !== n.id ? '#4fd6ff' : renk}" ${gecilen.has(n.id) && d.sf.dg !== n.id ? 'opacity="0.5"' : ''}/>
                <text x="${x}" y="${y + 4}" style="fill:${renk};font-size:13px">${n.tur === 'istasyon' ? 'İ' : n.seviye}</text>
                <text class="tur" x="${x}" y="${y + 34}">${DUGUM_ADI[n.tur].toLocaleUpperCase('tr')}</text>
                ${oylar.length ? `<text x="${x}" y="${y - 28}" style="fill:#4fd6ff;font-size:10px">${oylar.join(', ')}</text>` : ''}
            </g>`;
        }
        const evOy = oy ? Object.entries(oy.o).filter(([, s]) => s === 'ev').map(([id]) => d.g.find(o => o.id === id)?.ad ?? id) : [];
        const alt = oy
            ? `<div class="satir" style="justify-content:center;margin-top:4px">
                <span class="soluk">${oy.k >= 0 ? 'Oylama bitiyor: <b class="vurgu" data-oyk></b> sn' : 'Bir sistem seç ya da eve dön'}</span>
                <button class="dugme ${benimOy === 'ev' ? 'secili' : 'ikincil'}" data-ev>Eve dön${evOy.length ? ` (${evOy.join(', ')})` : ''}</button></div>`
            : `<div class="soluk kucuk" style="text-align:center">Renk: yeşil kolay · sarı denk · kırmızı zor (gemine göre)</div>`;
        return `<svg class="harita-svg" width="${W}" height="${Hh}" viewBox="0 0 ${W} ${Hh}">${bag}${dug}</svg>${alt}`;
    }

    /**
     * Kaba güç tahmini: takılı silahların renkleri ve bağlı destekler.
     * shortcut: gerçek DPS'e göre değil; Dilim 6'da silah gücünden hesaplanır.
     */
    private gucSeviyesi(): number {
        const y = this.b.bag.ben?.yapi;
        if (!y) return 1;
        const silah = y.silahlar.reduce((n, s) => n + s.n + 0.5, 0);
        return 1 + silah + y.baglar.length * 0.5;
    }

    // ---------------------------------------------------------------- kart (Tüccar)

    private kart(tur: TurId, n: Nadirlik, ek: string, alt = ''): string {
        return `<div class="kart n${n}" ${ek}>${ikon(tur, 34)}<div class="ad">${parcaAdi({ tur })}</div>${centik(n)}
            <div class="ac">${TURLER[tur].aciklama}</div>${alt}</div>`;
    }

    // ---------------------------------------------------------------- Tüccar

    private tuccar(d: DurumPaketi, ben: BenPaketi | null): void {
        const var_ = !!ben?.tuccar && d.sf.d === 'sistem';
        const ilk = var_ && !this.p.tuccar.gorunur;
        this.b.yon.goster('tuccar', var_);
        if (!var_ || !ben) return;
        if (ilk) this.p.tuccar.ac();
        const kredi = d.g.find(o => o.id === this.b.bag.id)?.kr ?? 0;
        const g = this.p.tuccar.govde;
        const html = `<div class="satir" style="margin-bottom:8px"><span class="soluk">Kredi</span><span class="vurgu">${sayi(kredi)}</span>
            <span class="ara"></span><span class="soluk kucuk">Birleştirme ve satış: Gemi penceresi (G)</span></div>
            <div class="kartlar">${ben.tuccar!.map((t, i) => this.kart(t.tur, t.n, `data-i="${i}"${t.alindi || kredi < t.fiyat ? ' style="cursor:default"' : ''}`,
                `<button class="dugme kucuk-d" data-al="${i}" ${t.alindi || kredi < t.fiyat ? 'disabled' : ''}>${t.alindi ? 'Alındı' : `${sayi(t.fiyat)} Kredi`}</button>`)).join('')}</div>`;
        if (yama(g, html)) g.querySelectorAll<HTMLElement>('[data-al]').forEach(b => { b.onclick = () => this.b.niyet({ t: 'al', i: Number(b.dataset.al) }); });
    }

    // ---------------------------------------------------------------- Sonuç

    private sonuc(d: DurumPaketi, ben: BenPaketi | null): void {
        const s = ben?.sonuc ?? null;
        const var_ = !!s && d.sf.d === 'sonuc';
        this.b.yon.goster('sonuc', var_);
        if (!var_) { this.sonucAcildi = false; return; }
        if (!this.sonucAcildi) { this.sonucAcildi = true; this.p.sonuc.ac(); }
        const g = this.p.sonuc.govde;
        const html = `<div class="sonuc-baslik ${s!.kazandi ? 'kazandi' : 'kaybetti'}">${s!.kazandi ? 'EVE DÖNDÜNÜZ' : 'SEFER KAYBEDİLDİ'}</div>
            <div class="satir" style="justify-content:center"><span class="soluk">Eve gelen Kredi</span><span class="buyuk vurgu">${sayi(s!.kredi)}</span></div>
            ${s!.kazandi ? '' : '<div class="soluk kucuk" style="text-align:center;margin-top:4px">Batınca sefere başladığın gemiyle dönersin; kazandığın Kredi\'nin yarısı kalır.</div>'}
            <div style="margin-top:10px;text-align:center">${s!.parcalar.map(p => `<span class="parca-cip n${p.n}${s!.kazandi ? '' : ' kayip'}">${ikon(p.tur, 13)}${parcaAdi(p)}</span>`).join('') || '<span class="soluk kucuk">Bu seferde parça bulunmadı.</span>'}</div>
            ${s!.bolgeAcildi ? `<div class="vurgu" style="text-align:center;margin-top:8px">Bölge ${s!.bolgeAcildi} açıldı!</div>` : ''}
            <div class="satir" style="justify-content:center;margin-top:12px"><button class="dugme" data-tamam>Hangara dön (<span data-sk></span>)</button></div>`;
        // Geri sayım düğmenin içinde ayrı yazılır: her saniye yeniden kurulan düğme tıklamayı kaçırır.
        if (yama(g, html)) g.querySelector<HTMLElement>('[data-tamam]')!.onclick = () => this.b.niyet({ t: 'tamam' });
        yaz(g.querySelector('[data-sk]'), String(d.sf.sk));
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
        g.innerHTML = `
            <div class="satir"><span class="etiket-k" style="width:110px">Arayüz boyu</span>
                <input type="range" min="80" max="150" step="5" value="${Math.round(this.b.yon.olcek * 100)}" style="flex:1" data-olcek>
                <span data-olcek-y>${Math.round(this.b.yon.olcek * 100)}%</span></div>
            <div class="satir"><button class="dugme ikincil" data-sifirla>Yerleşimi sıfırla</button></div>
            <div class="satir"><span class="etiket-k" style="width:110px">Pilot adı</span><span data-ad>${this.b.bag.ad}</span><span class="ara"></span>
                <button class="dugme ikincil kucuk-d" data-adi>Değiştir</button></div>
            <div class="etiket-k" style="margin-top:10px">Tuşlar</div>
            <div class="kucuk soluk" style="line-height:1.6">Sol tık: uç / düşman seç · Basılı tut: sürükleyerek uç<br>
                Boşluk: seçili lazerle saldır, tekrar bas: ateşi kes · Çubukta bir lazere tıkla: o lazerle saldır<br>
                Q W E R: silahlar (çubukta sürükleyip yerini değiştir) · Ctrl+tık: saldırıyı bırak · Esc: hedefi bırak<br>
                H: Galaksi haritası (sisteme tıkla: rota) · J: rotada sıradakine sıçra, tekrar bas: kes<br>
                G: Gemi · P: Ekip · O: Ayarlar${this.b.bag.god ? ' · F2: GOD' : ''} · Teker: yakınlaş</div>
            <div class="satir" style="margin-top:10px"><a class="soluk kucuk" href="?mod=cokus" style="color:inherit">Eski Çöküş modunu aç</a></div>`;
        const r = g.querySelector<HTMLInputElement>('[data-olcek]')!;
        r.oninput = () => { this.b.yon.olcekAyarla(Number(r.value) / 100); yaz(g.querySelector('[data-olcek-y]'), `${r.value}%`); };
        g.querySelector<HTMLElement>('[data-sifirla]')!.onclick = () => this.b.yon.sifirla();
        g.querySelector<HTMLElement>('[data-adi]')!.onclick = () => {
            const yeni = prompt('Pilot adı (kayıt bu ada bağlı):', this.b.bag.ad)?.trim();
            if (!yeni) return;
            localStorage.setItem('oyun.ad', yeni.slice(0, 16));
            location.reload();
        };
    }

    // ---------------------------------------------------------------- GOD

    private godIskelet(): void {
        const p = this.p.god;
        if (!p) return;
        const komutlar: [string, string][] = [
            ['suru 20', 'Düşman 20'], ['suru 300', 'Düşman 300'], ['elit', 'Elit'], ['boss', 'Boss'], ['oldur', 'Öldür'],
            ['gec', 'Sistemi temizle'], ['kaybet', 'Gemim düşsün'], ['olumsuz', 'Ölümsüz'],
            ['hiz', 'Hız ×3'], ['sarj', 'Şarj'], ['kredi 10000', '+10.000 Kredi'], ['parca', 'Rastgele parça'],
            ['parca coklu 0', 'Çoğaltıcı'], ['parca plaka 0', 'Plaka'], ['parca otomatik 2', 'Otomatik'], ['sifirla', 'Kaydı sıfırla (handa)'],
        ];
        p.govde.innerHTML = `<div>${komutlar.map(([k, ad]) => `<button class="dugme ikincil kucuk-d" data-k="${k}">${ad}</button>`).join('')}</div>
            <input placeholder="komut: parca lazer 4 · suru 300 · kredi 500" data-girdi>
            <div class="olcum" data-olcum></div>`;
        const calistir = (s: string) => {
            const [k, ...a] = s.trim().split(/\s+/);
            if (k) this.b.niyet({ t: 'god', k, a });
        };
        p.govde.querySelectorAll<HTMLElement>('[data-k]').forEach(b => { b.onclick = () => calistir(b.dataset.k!); });
        const g = p.govde.querySelector<HTMLInputElement>('[data-girdi]')!;
        g.onkeydown = (e) => { if (e.key === 'Enter') { calistir(g.value); g.value = ''; } e.stopPropagation(); };
    }

    private godOlcum(d: DurumPaketi): void {
        if (!this.p.god?.acik) return;
        const o = this.b.olcum();
        const me = d.g.find(x => x.id === this.b.bag.id);
        yama(this.p.god.govde.querySelector('[data-olcum]') as HTMLElement,
            `FPS ${o.fps} · ping ${this.b.bag.ping} ms · ağ ${this.b.bag.kbps.toFixed(1)} KB/s<br>`
            + `Küçük düşman (radarda) ${this.b.ist.suru.size} · Elit/Boss ${d.e.length} · Kredi ${this.b.ist.krediler.size}<br>`
            + `çizim çağrısı ${o.cagri} · üçgen ${sayi(o.ucgen)}<br>`
            + `sistem ${d.w.tur} sv${d.w.sv} · faz ${d.w.f} · ${me?.gm ? 'ölümsüz' : ''}`);
    }

    /** Sunucunun yeni haritası (sefer başı / hangara dönüş). */
    haritaDegisti(): void {
        this.haritaSurum = -1;
        this.p.yildiz.govde.dataset.h = '';
    }

    pencere(id: string): Pencere | undefined {
        return this.p[id];
    }
}

export { parcaKarti, NADIRLIK };
