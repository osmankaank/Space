// Tam ekran harita: galaksi (H) ve sistem (M) düzeyi. Açıkken ana sahne çizilmez, oyun sürer; bu yüzden can ve kalkan
// burada da görünür, hasar gelince kenarlar kızarır, düşünce ve tünele girince harita kapanır.

import * as THREE from 'three';
import './harita.css';
import type { DurumPaketi, PilotSatiri } from '../../../shared/oyun/ag';
import { GK, rota as rotaBul, sistemBul, sistemKodu, type Sistem } from '../../../shared/oyun/galaksi';
import { MADENLER, type MadenTur } from '../../../shared/oyun/maden';
import { inputManager } from '../../core/InputManager';
import type { Pencere } from '../arayuz/pencere';
import { ara, suzgecUyar, suzgeclerUyar, type HaritaBilgi, type Suzgec } from './ara';
import { GalaksiGorunum } from './galaksiGorunum';
import { RAY, panelHtml, rotaHtml, sonucHtml, ucusHtml, type YolArama } from './panel';
import type { StarType } from '../../../shared/oyun/sistem';
import { KIMLIK } from '../../../shared/oyun/yildiz';
import { panelVerisi } from './panelVerisi';
import { RotaDurumu, type HalkaBilgi } from './rotaDurumu';
import { SistemGorunum, type SistemCanli } from './sistemGorunum';
import { yerImiDegistir, yerImiOku } from './yerImi';
import { KISAYOL } from '../kontroller';

/** Haritanın oyundan sorduğu ve oyuna söylediği her şey. */
export interface HaritaBag {
    d(): DurumPaketi | null;
    benId(): string | null;
    ad(): string;
    halka(): HalkaBilgi | null;
    /** Öbür çevrimiçi pilotlar. */
    pilotlar(): PilotSatiri[];
    biten(): ReadonlySet<string>;
    /** Kuşağın kristali kaldı mı (yer kodu). */
    damarVar(kod: string): boolean;
    kesif(kod: string): readonly string[];
    /** GOD: gezilmemiş yıldızlar da bilinir. */
    hepsiBilinir(): boolean;
    /** Işığını yaktığım istasyonlar. */
    yanan(): string[];
    /** Gezdiğim sistemlerin kodları. */
    gezdigim(): string[];
    /** Görevi olan sistemler. */
    gorevler(): string[];
    /** Laboratuvar'da eksik olan madenler. */
    eksik(): MadenTur[];
    sinyal(s: Sistem): { ad: string; soz: string; dk: number } | null;
    /** Sistemdeki açık ara görev: adı ve ne yapılacağı. */
    gorev(kod: string): { ad: string; hedef: string } | null;
    /** Arkadaşlara gösterdiğim sistem ve değiştirme (null: kaldır). */
    isaretim(): string | null;
    isaretle(kod: string | null): void;
    /** İlk kez taranmış yıldız sınıfları. */
    atlas(): readonly StarType[];
    /** null: hazırlığı kes. */
    sicra(kod: string | null, yol?: string[]): void;
    /** Bu istasyona sefer bedeli (Kredi); gidilemiyorsa null. */
    sefer(s: Sistem): number | null;
    seferYap(kod: string): void;
    /** Sistemin içinde uçuş hedefi (yer kodu) ve oraya uçuş. */
    ucusHedefi(kod: string | null): void;
    uc(kod: string): void;
    /** Galaksi düzeyi açılışta kapalıdır. */
    galaksiVar(): boolean;
    olcek(): number;
}

type Duzey = 'galaksi' | 'sistem';
const SAKIN = matchMedia('(prefers-reduced-motion: reduce)');
/** Haritadayken oyuna geçen tuşlar: sıçra, hikâye, ayarlar. */
const OYUNA = ['j', 'k', 'o'];
const SUZ_ANAHTAR = 'oyun.harita.suz';
const ayni = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export class Harita {
    readonly rota: RotaDurumu;
    private duzey: Duzey = 'galaksi';
    private secili: Sistem | null = null;
    private sonOdak: Sistem | null = null;
    private suzler: Suzgec[] = [];
    /** Rayda yedi madenin listesi açık mı. */
    private madenAcik = false;
    private suzEslesen = 0;
    private tehlike = false;
    private kesifAcik = true;
    private hepsi = false;
    private gezilen: Sistem[] = [];
    private aramaSec = 0;
    private sonuclar: { s: Sistem; uzak: number }[] = [];
    private yolArama: string | null = null;
    private yolSay = 0;
    private liderYer: string | null = null;
    /** Son görülen sistem ve hazırlanılan sıçrama: değişince harita eskiyi göstermesin. */
    private sonSistem = '';
    private hazirlik: string | null = null;
    private sonGovde = 0;
    private donuyor = false;
    private son = 0;
    private olcu = '';
    private yazilan = new Map<HTMLElement, string>();
    private r: THREE.WebGLRenderer | null = null;
    private galaksi!: GalaksiGorunum;
    private sistem!: SistemGorunum;
    private el!: Record<'kok' | 'tuval' | 'katman' | 'panel' | 'ray' | 'suz' | 'rota' | 'ara' | 'sonuc' | 'durum' | 'sekme' | 'perde' | 'darbe' | 'sol' | 'sag', HTMLElement>;
    private girdi!: HTMLInputElement;
    private basilan: { x: number; y: number } | null = null;
    private bilgi!: HaritaBilgi;

    constructor(private p: Pencere, private bag: HaritaBag) {
        this.rota = new RotaDurumu(() => this.burada()?.kod ?? null, () => bag.halka());
        p.onAc = () => this.acildi();
    }

    get acik(): boolean { return this.p.acik; }

    ac(duzey: Duzey, odak?: Sistem | null): void {
        this.duzey = this.bag.galaksiVar() ? duzey : 'sistem';
        if (odak) this.secili = odak;
        if (this.p.acik) this.duzeyKur(); else this.p.ac();
    }

    kapat(): void { this.p.kapat(); }

    /** Görevler "Göster": bulunulan sistemin haritasını açar, hedefi seçer ve gemi ile hedefi birlikte çerçeveler. */
    sistemGoster(hedefKod: string): void {
        const b = this.burada(), d = this.bag.d();
        if (!b || !d) return;
        this.bag.ucusHedefi(hedefKod);
        this.ac('sistem', b);
        const me = d.g.find(x => x.id === this.bag.benId()), poi = d.poi.find(p => p.kod === hedefKod);
        if (me && poi && this.r) this.sistem.odaklaIkiNokta({ x: me.x, z: me.z }, { x: poi.x, z: poi.z });
    }

    /** Madenin en zengin yakın yıldızları: süzgeç açık, sonuçlar listede. */
    madenAra(m: MadenTur): void {
        this.ac('galaksi');
        this.suzgecKur([{ tur: 'maden', maden: m }]);
        this.aramaYaz(MADENLER[m].ad);
    }

    /** true: tuş haritanın; oyuna gitmez. */
    tus(k: string): boolean {
        const gal = KISAYOL.harita.toLowerCase(), sis = KISAYOL.sistem.toLowerCase();
        if (k === gal || k === sis) {
            if (!this.p.kullanilir()) return true;
            if (k === gal && !this.bag.galaksiVar()) return true;
            const d: Duzey = k === gal ? 'galaksi' : 'sistem';
            const b = this.burada();
            if (this.p.acik && (this.duzey === d || !this.bag.galaksiVar()) && (d === 'galaksi' || this.secili?.kod === b?.kod)) this.kapat();
            else this.ac(d, d === 'sistem' ? b : undefined);
            return true;
        }
        if (!this.p.acik) return false;
        if (k === 'escape') this.kapat();
        else if (k === '/') setTimeout(() => this.girdi.focus());   // hemen geçilse tuşun kendisi kutuya yazılırdı
        else if (k === ' ' && this.duzey === 'galaksi') {
            // Zaten buradaysa bütün galaksiye çıkar
            if (this.sonOdak === this.burada() && this.galaksi.uzaklik < 12) { this.sonOdak = null; this.galaksi.butun(); } else this.bul(this.burada());
        }
        return !OYUNA.includes(k);
    }

    /** Hedef seçer ve rotayı çizer (null: bırak). */
    hedefSec(s: Sistem | null): void {
        this.rota.sec(s);
        this.yolArama = null;
        if (!this.r) return;
        this.galaksi.rotaCiz();
        this.arayuz();
    }

    /** Oyundan ~15 Hz. */
    guncelle(): void {
        const d = this.bag.d(), me = d?.g.find(x => x.id === this.bag.benId()), degisti = this.rota.guncelle();
        const sis = d?.w.sis ?? '', hd = d?.gx.hd ?? null, basladi = !!hd && hd !== this.hazirlik;
        this.hazirlik = hd;
        if (sis !== this.sonSistem) { this.sonSistem = sis; this.secili = this.p.acik ? this.burada() : null; this.sonOdak = null; }
        const govde = me ? me.can + me.kal : 0, vuruldu = govde < this.sonGovde - 1;
        this.sonGovde = govde;
        if (degisti && this.r) this.galaksi.rotaCiz();   // harita kapalıyken varılan rota da silinsin
        if (!this.p.acik || !this.r) return;
        if (me?.olu || (d?.gx.yd ?? 0) > 0 || basladi) { this.kapat(); return; }   // hazırlık başlayınca bir kez; oyuncu yeniden açabilir
        if (vuruldu) this.el.darbe.animate([{ opacity: 1 }, { opacity: 0 }], 400);
        const cubuk = (ad: string, oran: number, renk: string) => `<span title="${ad}"><i style="width:${Math.round(100 * Math.max(0, Math.min(1, oran)))}%;background:${renk}"></i></span>`;
        if (me) this.yaz(this.el.durum, cubuk('Can', me.can / me.mc, 'var(--can)') + cubuk('Kalkan', me.kal / Math.max(1, me.mk), 'var(--kalkan)'));
        this.arayuz();
        if (this.duzey === 'sistem') this.sistem.guncelle(this.canli());
        else this.galaksi.yaziKirle();
    }

    // ---------------------------------------------------------------- iç

    /** İçi yalnız gezdiğim sistemlerin bilinir. */
    private bilinir(s: Sistem): boolean { return this.bag.hepsiBilinir() || s.kod === this.burada()?.kod || this.bag.kesif(s.kod).includes(this.bag.ad()); }

    private burada(): Sistem | null { return sistemBul(this.bag.d()?.w.sis ?? ''); }

    /** Pilotlar, görevler, yer imleri: arayüz çizilirken yenilenir (~15 Hz), kareler bunu okur. */
    private bilgiTazele(): void {
        this.bilgi = {
            pilotlar: this.bag.pilotlar(), gorev: new Set(this.bag.gorevler()), sinyal: s => !!this.bag.sinyal(s), kesif: k => (this.bag.hepsiBilinir() ? [this.bag.ad()] : this.bag.kesif(k)),
            yerImi: new Set(yerImiOku(localStorage, this.bag.ad())), ben: this.bag.ad(), yanan: this.bag.yanan(),
        };
    }

    /** Bakılan sistem benimkiyse içindekiler. */
    private canli(): SistemCanli | null {
        const d = this.bag.d(), benId = this.bag.benId();
        if (!d || this.secili?.kod !== d.w.sis) return null;
        const parti = new Set(d.gx.pt?.map(q => q[0]) ?? []);
        const isaretler = this.bag.pilotlar().filter(r => r[5] && sistemKodu(r[5]) === d.w.sis && (parti.size === 0 || parti.has(r[0])))
            .map(r => ({ kod: r[5]!, ad: r[1] }));
        return {
            poi: d.poi,
            pilotlar: d.g.filter(g => !g.olu).map(g => ({ ad: g.ad, x: g.x, z: g.z, ben: g.id === benId, parti: parti.has(g.id) })),
            hedef: d.g.find(g => g.id === benId)?.hp ?? null,
            isaretler,
        };
    }

    private acildi(): void {
        if (!this.r) this.kur();
        const b = this.burada();
        this.secili ??= b;
        if (b && !this.sonOdak) { this.sonOdak = b; this.galaksi.odakla(b, 5.2, true); }   // sıçradıktan sonra yeni yıldıza bak
        this.olcu = '';
        this.sonGovde = 0;
        this.duzeyKur();
        document.body.classList.add('haritada');
        if (!this.donuyor) { this.donuyor = true; this.son = performance.now(); requestAnimationFrame(this.kare); }
    }

    private duzeyKur(): void {
        if (!this.r) return;
        const s = this.secili ?? this.burada(), sis = this.duzey === 'sistem';
        this.el.kok.dataset.duzey = this.duzey;
        this.galaksi.etkin(!sis);
        this.sistem.etkin(sis);
        if (sis && s) { this.sistem.kur(s); this.sistem.guncelle(this.canli()); } else this.sistem.sok();
        this.arayuz();
    }

    /** Yıldıza dalıp sistemine geçer ya da geri çıkar. */
    private gec(duzey: Duzey): void {
        if (duzey === 'galaksi' && !this.bag.galaksiVar()) return;
        if (duzey === 'sistem' && this.secili && !this.bilinir(this.secili)) return;
        const perde = this.el.perde, degis = () => { this.duzey = duzey; this.duzeyKur(); };
        if (SAKIN.matches) { degis(); return; }
        if (duzey === 'sistem' && this.secili) this.galaksi.odakla(this.secili, 0.8);
        perde.animate([{ opacity: 0 }, { opacity: 1 }], { duration: duzey === 'sistem' ? 520 : 180, easing: 'ease-in' }).onfinish = () => {
            degis();
            perde.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-out' });
        };
    }

    private kur(): void {
        const k = this.p.govde;
        k.innerHTML = `<canvas></canvas><div class="hr-katman"></div><div class="hr-darbe"></div><div class="hr-perde"></div>
            <div class="hr-sol"><b>HARİTA</b><span class="hr-sekme"><button data-duzey="galaksi">Galaksi <kbd>H</kbd></button><button data-duzey="sistem">Sistem <kbd>M</kbd></button></span></div>
            <div class="hr-ara"><input placeholder="Sistem, istasyon, maden ya da arkadaş ara" aria-label="Haritada ara" autocomplete="off" spellcheck="false"><kbd>/</kbd><div class="hr-sonuc" hidden></div></div>
            <div class="hr-sag"><div class="hr-durum"></div><button class="dugme ikincil" data-is="kapat">Kapat <kbd>Esc</kbd></button></div>
            <div class="hr-ray"></div><div class="hr-suz" hidden></div><aside class="hr-panel"></aside><div class="hr-rota"></div>`;
        const q = (ad: string) => k.querySelector<HTMLElement>(`.hr-${ad}`)!;
        this.el = {
            kok: k, tuval: k.querySelector('canvas')!, katman: q('katman'), panel: q('panel'), ray: q('ray'), suz: q('suz'), rota: q('rota'), ara: q('ara'), sonuc: q('sonuc'),
            durum: q('durum'), sekme: q('sekme'), perde: q('perde'), darbe: q('darbe'), sol: q('sol'), sag: q('sag'),
        };
        this.girdi = k.querySelector('input')!;
        this.bilgiTazele();
        const r = this.r = new THREE.WebGLRenderer({ canvas: this.el.tuval as HTMLCanvasElement, antialias: true });
        r.setClearColor(0x010208);
        this.galaksi = new GalaksiGorunum(this.el.tuval, this.el.katman, () => {
            const bilgi = this.bilgi;
            return {
                burada: this.burada(), secili: this.secili, rota: this.rota, menzil: this.bag.halka()?.menzil ?? GK.SICRAMA, bilgi, takip: this.bag.d()?.gx.pt?.[0]?.[0] ?? null,
                uyar: suzgeclerUyar(this.suzler, bilgi), sinyal: s => this.bag.sinyal(s), gezilen: this.gezilen, acik: new Set(this.suzler.map(f => f.tur)),
            };
        }, this.kutular);
        this.sistem = new SistemGorunum(this.el.tuval, this.el.katman, this.kutular, this.bag.damarVar);
        const b = this.burada();
        if (b) { this.sonOdak = b; this.galaksi.odakla(b, 5.2, true); }
        this.galaksi.rotaCiz();
        const dugme = (i: number) => { const x = RAY[i]; return `<button data-ray="${i}" style="--c:${x.renk}" title="${x.ad}${typeof x.f === 'string' ? '' : ' · Shift+Tık: çoklu'}" aria-label="${x.ad}">${x.ic}</button>`; };
        const maden = RAY.map((x, i) => i).filter(i => { const f = RAY[i].f; return typeof f !== 'string' && f.tur === 'maden'; });
        this.yaz(this.el.ray, RAY.map((x, i) => (maden.includes(i) ? '' : dugme(i))).join('')
            + `<button class="grup" data-is="madenler" style="--c:#8fd0ff" title="Madenler" aria-label="Madenler">◆</button><div class="hr-madenler">${maden.map(dugme).join('')}</div>`);
        this.suzgecOku();
        this.fareBagla();
        this.aramaBagla();
        k.addEventListener('click', e => this.tikla(e.target as HTMLElement, (e as MouseEvent).shiftKey || inputManager.isKeyDown('shift')));
    }

    private fareBagla(): void {
        const t = this.el.tuval;
        const yer = (e: MouseEvent): [number, number] => { const a = t.getBoundingClientRect(); return [(e.clientX - a.left) / a.width * t.clientWidth, (e.clientY - a.top) / a.height * t.clientHeight]; };
        t.addEventListener('pointerdown', e => { this.girdi.blur(); this.basilan = e.button === 0 ? { x: e.clientX, y: e.clientY } : null; });
        t.addEventListener('pointerup', e => {
            const a = this.basilan;
            this.basilan = null;
            if (!a || Math.hypot(e.clientX - a.x, e.clientY - a.y) > 4) return;   // sürükleme
            if (this.duzey === 'sistem') { const kod = this.canli() && this.sistem.sec(...yer(e)); if (kod) this.bag.ucusHedefi(kod); return; }
            const s = this.galaksi.sec(...yer(e));
            if (!s) return;
            this.secili = s;
            this.galaksi.rotaCiz();
            this.arayuz();
        });
        t.addEventListener('dblclick', e => {
            const s = this.duzey === 'galaksi' ? this.galaksi.sec(...yer(e)) : null;
            if (!s) return;
            if (s === this.sonOdak && this.galaksi.uzaklik < 5) this.gec('sistem');   // odaktaki yıldıza çift tık: içine gir
            else this.odakla(s);
        });
        let sonBakis = 0;
        t.addEventListener('pointermove', e => {
            const simdi = performance.now();
            if (e.buttons || simdi - sonBakis < 80) return;
            sonBakis = simdi;
            t.style.cursor = (this.duzey === 'galaksi' ? this.galaksi.sec(...yer(e)) : this.canli() && this.sistem.sec(...yer(e))) ? 'pointer' : '';
        });
    }

    private aramaBagla(): void {
        const g = this.girdi;
        g.addEventListener('input', () => this.aramaYaz(g.value));
        g.addEventListener('focus', () => this.aramaYaz(g.value));
        g.addEventListener('keydown', e => {
            const n = this.sonuclar.length;
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                if (n) { this.aramaSec = (this.aramaSec + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; this.sonucCiz(); }
            } else if (e.key === 'Enter' && n) this.bul(this.sonuclar[this.aramaSec].s);
            else if (e.key === 'Escape') { this.aramaYaz(''); g.blur(); }
        });
    }

    private tikla(h: HTMLElement, shift = false): void {
        const b = h.closest<HTMLElement>('button');
        if (!b) return;
        const { is, kod, ray, duzey, ara: yol } = b.dataset;
        if (duzey) {
            if (duzey === 'sistem') {
                const bu = this.burada();
                if (bu) this.secili = bu;
                if (this.duzey !== 'sistem') this.gec('sistem');
                else this.duzeyKur();
            } else if (duzey !== this.duzey && this.bag.galaksiVar()) this.gec('galaksi');
            return;
        }
        if (ray !== undefined) { this.rayTikla(Number(ray), shift); return; }
        if (yol) { this.yolUstu(yol); return; }
        if (kod) { this.bul(sistemBul(kod)); return; }
        switch (is) {
            case 'kapat': this.kapat(); break;
            case 'suz-temizle': this.suzgecKur([]); break;
            case 'madenler': this.madenAcik = !this.madenAcik; this.arayuz(); break;
            case 'imi': if (this.secili) { yerImiDegistir(localStorage, this.bag.ad(), this.secili.kod); this.arayuz(); this.galaksi.kirle(); } break;
            case 'rota': this.hedefSec(this.secili); break;
            case 'isaretle': if (this.secili) this.bag.isaretle(this.bag.isaretim() === this.secili.kod ? null : this.secili.kod); break;
            case 'isaretle-yer': { const hp = this.canli()?.hedef; if (hp) this.bag.isaretle(this.bag.isaretim() === hp ? null : hp); break; }
            case 'birak': this.hedefSec(null); break;
            case 'duzey': this.gec(this.duzey === 'galaksi' ? 'sistem' : 'galaksi'); break;
            case 'sicra': {
                const yol = this.rota.gidilecek().map(s => s.kod);
                if (this.bag.d()?.gx.hd) this.bag.sicra(null);
                else if (yol.length) this.bag.sicra(yol[yol.length - 1], yol);
                break;
            }
            case 'sefer': if (this.secili) { this.bag.seferYap(this.secili.kod); this.kapat(); } break;
            case 'ucus-birak': this.bag.ucusHedefi(null); break;
            case 'uc': { const hp = this.canli()?.hedef; if (hp) { this.bag.uc(hp); this.kapat(); } break; }
        }
    }

    private rayTikla(i: number, shift = false): void {
        const f = RAY[i].f;
        if (f === 'kesif') { this.kesifAcik = !this.kesifAcik; this.galaksi.kesifIsigi(this.kesifAcik); this.suzgecYaz(); this.arayuz(); return; }
        if (f === 'tehlike') { this.tehlike = !this.tehlike; this.galaksi.tehlikeRengi(this.tehlike); this.suzgecYaz(); this.arayuz(); return; }
        const mevcut = this.suzler.find(q => ayni(q, f));
        if (shift) {
            this.suzgecKur(mevcut ? this.suzler.filter(q => !ayni(q, f)) : [...this.suzler, f]);
        } else {
            this.suzgecKur(mevcut && this.suzler.length === 1 ? [] : [f]);
        }
    }

    private odakla(s: Sistem): void {
        this.sonOdak = s;
        this.galaksi.odakla(s, this.galaksi.uzaklik > 12 ? 3 : undefined);
    }

    private bul(s: Sistem | null): void {
        if (!s) return;
        this.secili = s;
        this.aramaYaz('');
        this.girdi.blur();
        if (this.duzey === 'sistem') this.duzeyKur();
        else { this.odakla(s); this.galaksi.rotaCiz(); this.arayuz(); }
    }

    private aramaYaz(m: string): void {
        if (this.girdi.value !== m) this.girdi.value = m;
        const b = this.burada();
        this.sonuclar = b ? ara(m, b, this.bilgi) : [];
        this.aramaSec = 0;
        this.el.sonuc.hidden = !m.trim();
        this.sonucCiz();
    }

    private sonucCiz(): void {
        const b = this.burada(), h = this.bag.halka();
        this.yaz(this.el.sonuc, sonucHtml(this.sonuclar, this.aramaSec, s => { const r = b && h ? rotaBul(b, s, h.menzil, h.ilk ?? h.menzil) : null; return r && r.length - 1; }, s => this.bilinir(s)));
    }

    /** Açık süzgeçler tarayıcıda saklanır: harita ilk açılışta yalındır, sonra oyuncunun bıraktığı gibi gelir. */
    private suzgecYaz(): void {
        localStorage.setItem(SUZ_ANAHTAR, JSON.stringify({ suz: this.suzler, tehlike: this.tehlike, kesif: this.kesifAcik }));
    }
    private suzgecOku(): void {
        try {
            const k = JSON.parse(localStorage.getItem(SUZ_ANAHTAR) ?? 'null') as { suz?: Suzgec[]; tehlike?: boolean; kesif?: boolean } | null;
            if (k?.tehlike) { this.tehlike = true; this.galaksi.tehlikeRengi(true); }
            if (k?.kesif === false) { this.kesifAcik = false; this.galaksi.kesifIsigi(false); }
            const l = (Array.isArray(k?.suz) ? k!.suz : []).filter(q => RAY.some(x => typeof x.f !== 'string' && x.f.tur === q?.tur));
            if (l.length) this.suzgecKur(l);
        } catch { /* bozuk ayar: yalın harita */ }
    }

    private suzgecKur(l: Suzgec[]): void {
        this.bilgiTazele();
        this.suzler = l;
        this.suzgecYaz();
        this.suzEslesen = this.galaksi.suzgec(suzgeclerUyar(l, this.bilgi));
        this.arayuz();
    }

    /** Yol üstünde aranabilenler: açık maden süzgeci ya da Laboratuvar'ın eksiği, sinyal, yer imi. */
    private aramalar(): (YolArama & { uyar: (s: Sistem) => boolean })[] {
        const b = this.bilgi, ac = this.yolArama;
        const seciliMaden = this.suzler.filter((f): f is { tur: 'maden'; maden: MadenTur } => f.tur === 'maden').map(f => f.maden);
        const madenler = new Set(seciliMaden.length ? seciliMaden : this.bag.eksik().slice(0, 2));
        if (ac?.startsWith('m-')) madenler.add(ac.slice(2) as MadenTur);   // süren arama, süzgeç değişse de listede kalır
        const l: [string, string, Suzgec][] = [...madenler].map(m => [`m-${m}`, MADENLER[m].ad, { tur: 'maden', maden: m }]);
        l.push(['sinyal', 'Sinyal', { tur: 'sinyal' }]);
        if (b.yerImi.size) l.push(['yerimi', 'Yer imi', { tur: 'yerimi' }]);
        return l.map(([anahtar, ad, f]) => ({ anahtar, ad, acik: ac === anahtar, say: this.yolSay, uyar: suzgecUyar(f, b) }));
    }

    private yolUstu(anahtar: string): void {
        const a = this.yolArama === anahtar ? null : this.aramalar().find(q => q.anahtar === anahtar) ?? null;
        this.yolArama = a?.anahtar ?? null;
        this.yolSay = this.rota.yolUstu(a?.uyar ?? null);
        this.galaksi.rotaCiz();
        this.arayuz();
    }

    private arayuz(): void {
        if (!this.r) return;
        this.bilgiTazele();
        const b = this.burada(), s = this.secili ?? b, bilgi = this.bilgi, gx = this.bag.d()?.gx, hedef = this.rota.hedef, r = this.rota.rota;
        const galVar = this.bag.galaksiVar(), gez = this.bag.gezdigim();
        if (b && !gez.includes(b.kod)) gez.push(b.kod);
        if (gez.length !== this.gezilen.length || this.hepsi !== this.bag.hepsiBilinir()) { this.hepsi = this.bag.hepsiBilinir(); this.gezilen = gez.map(sistemBul).filter((q): q is Sistem => !!q); this.galaksi.kesif(this.hepsi); }
        for (const x of this.el.sekme.children) {
            const h = x as HTMLElement;
            h.hidden = h.dataset.duzey === 'galaksi' && !galVar;
            h.classList.toggle('a', h.dataset.duzey === this.duzey);
        }
        this.el.ray.classList.toggle('acik', this.madenAcik);
        this.el.ray.querySelector('.grup')!.classList.toggle('a', this.madenAcik || this.suzler.some(q => q.tur === 'maden'));
        this.el.ray.querySelectorAll<HTMLElement>('[data-ray]').forEach(x => {
            const f = RAY[Number(x.dataset.ray)].f;
            x.classList.toggle('a', f === 'tehlike' ? this.tehlike : f === 'kesif' ? this.kesifAcik : this.suzler.some(q => ayni(f, q)));
            if (typeof f !== 'string' && f.tur === 'maden') x.classList.toggle('yeni', !this.bag.atlas().some(y => KIMLIK[y].maden === f.maden));
            if (f === 'kesif') x.title = `Keşfettiklerim · ${this.gezilen.length} sistem`;
        });
        const suzAcik = this.duzey === 'galaksi' && this.suzler.length > 0;
        this.el.suz.hidden = !suzAcik;
        if (suzAcik) {
            this.yaz(this.el.suz, `<span><b>${this.suzler.length}</b> süzgeç · ${this.suzEslesen.toLocaleString('tr-TR')} sistem</span><button data-is="suz-temizle" title="Süzgeçleri temizle">×</button>`);
        }
        if (s) this.yaz(this.el.panel, panelHtml(s, panelVerisi(s, b, bilgi.pilotlar, this.bag.biten(), bilgi.yanan), {
            bilinir: this.bilinir(s), buradami: s.kod === b?.kod, yerImi: bilgi.yerImi.has(s.kod), ilkGoren: this.bag.kesif(s.kod)[0] ?? null, sinyal: this.bag.sinyal(s), gorev: this.bag.gorev(s.kod), atlas: this.bag.atlas().includes(s.yildiz), isaretli: this.bag.isaretim() === s.kod, duzey: this.duzey, galaksiVar: galVar,
            sefer: this.bag.sefer(s), rotaYazi: hedef?.kod === s.kod && r ? `Rota çizili · ${r.length - 1} durak` : 'Rota çiz',
        }));
        if (this.duzey === 'sistem') {
            const c = this.canli();
            this.yaz(this.el.rota, s ? ucusHtml(s, b, c?.hedef ? c.poi.find(p => p.kod === c.hedef)?.ad ?? c.hedef : null, !!c?.hedef && this.bag.isaretim() === c.hedef) : '');
        } else this.yaz(this.el.rota, rotaHtml({
            burada: b, rota: r, hedef, hesap: this.rota.hesap(), hazirlik: gx?.hd ? sistemBul(gx.hd)?.ad ?? gx.hd : null, aramalar: this.aramalar(), sinyalli: q => !!this.bag.sinyal(q),
        }));
    }

    /** Yalnız değişeni yazar: fare altındaki düğme yenilenmesin. */
    private yaz(el: HTMLElement, html: string): void {
        if (this.yazilan.get(el) === html) return;
        this.yazilan.set(el, html);
        el.innerHTML = html;
    }

    /** Panellerin kapladığı yerler: yazılar altlarına girmesin. */
    private kutular = (): [number, number, number, number][] => [this.el.panel, this.el.ray, this.el.suz, this.el.rota, this.el.ara, this.el.sol, this.el.sag]
        .filter(e => e.offsetParent).map(e => [e.offsetLeft - 6, e.offsetTop - 6, e.offsetWidth + 12, e.offsetHeight + 12]);

    private kare = (): void => {
        if (!this.p.acik || !this.r) { this.donuyor = false; this.sistem.sok(); document.body.classList.remove('haritada'); return; }
        requestAnimationFrame(this.kare);
        const simdi = performance.now(), dt = Math.min(0.1, (simdi - this.son) / 1000);
        this.son = simdi;
        // Arayüz ölçeği (zoom) yazıları büyütür; tuval gerçek pikselde kalır
        const en = this.el.kok.clientWidth, boy = this.el.kok.clientHeight, pr = Math.min(2, devicePixelRatio * this.bag.olcek()), olcu = `${en}x${boy}@${pr}`;
        if (olcu !== this.olcu && en > 0) {
            this.olcu = olcu;
            this.r.setPixelRatio(pr);
            this.r.setSize(en, boy);
            this.galaksi.boyut(en, boy, pr);
            this.sistem.boyut(en, boy);
        }
        if (this.duzey === 'sistem') { this.sistem.ciz(this.r); return; }
        const bas = (k: string) => (inputManager.isKeyDown(k) ? 1 : 0);
        this.galaksi.surukle(bas('d') - bas('a'), bas('s') - bas('w'), bas('q') - bas('e'), bas('z') - bas('x'), dt);
        this.galaksi.ciz(this.r, dt);
    };
}
