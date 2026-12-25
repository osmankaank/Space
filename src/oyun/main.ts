// ÇÖKÜŞ — tek kesintisiz yıldız sistemi istemcisi (Seçenek A · Floating Origin · Witchspace Hyperspace).

import * as THREE from 'three';
import type { DurumPaketi, Niyet, OyuncuSatiri } from '../../shared/oyun/ag';
import { galaksiIlerlet, sistemBul } from '../../shared/oyun/galaksi';
import { DUSMAN_BAYRAK } from '../../shared/oyun/ag';
import { PERDELER, acilista, adimBak, adimBul, adimNo, isiklar } from '../../shared/oyun/hikaye';
import { kapanisAc } from './arayuz/kapanis';
import { SERI_KADEME, seriKati } from '../../shared/oyun/seviye';
import { bolumEngeli } from '../../shared/oyun/bolum';
import { enUzakKamera } from './gemiler3d';
import { MontajSahnesi } from './montaj';
import { MUHAFIZ_SOZ, muhafizKodu } from '../../shared/oyun/muhafiz';
import { YILDIZLAR, type StarType } from '../../shared/oyun/sistem';
import { SC } from '../../shared/oyun/supercruise';
import { UC, hizliOran, kameraZoomOrani, ucusCarpani } from '../../shared/oyun/ucus';
import { eventBus, GameEvents } from '../core/EventBus';
import { inputManager } from '../core/InputManager';
import { modelLibrary } from '../rendering/ModelLibrary';
import { sceneManager } from '../rendering/SceneManager';
import type { Vector3D } from '../types';
import { KareOlcer, tuvalOzeti, type ParlaklikOzeti } from '../vfx/kareOlcer';
import { createVfxTextureAtlas, type VfxTextureAtlas } from '../vfx/ProceduralVfxTextures';
import { parlamaAz, sarsintiPayi } from '../vfx/sarsinti';
import { VfxPipeline } from '../vfx/VfxPipeline';
import { AciklamaPaneli, aciklamaIcerigi } from './arayuz/aciklamaPaneli';
import { Rehber, ogrenilenOku, ogrenilenYaz, rehberHedefKareler, rehberSec } from './arayuz/rehber';
import { AcilisSinema } from './acilisSinema';
import { PencereYoneticisi } from './arayuz/pencere';
import { Pencereler } from './arayuz/pencereler';
import { oynanan, oynananYaz, pilotDegistir, pilotSecKur } from './arayuz/pilotSec';
import { Baglanti, anahtarYaz, wsAdresi } from './baglanti';
import { CIZGI } from './cisimler';
import { Istemci } from './istemci';
import { BECERI, Itki, KlavyeSurus, kontrolSec, sema, semaOku } from './kontroller';
import { gemiTanim } from '../../shared/oyun/parca';
import { MODEL_YOLLARI } from './modeller';
import { Sahne, Y } from './sahne';
import { ses } from './ses';
import { motorSesi } from '../ses/tablo';
import { SICRAMA_HAZIRLIK } from '../../shared/oyun/evren';
import { D } from '../../shared/oyun/denge';
import { Sicrama } from './sicrama';
import { Tahmin, yaklasmaNoktasi } from './tahmin';
import { Yazilar } from './yazilar';
import './oyun.css';

const SECIM = 44;
/** Basılan harfin silah kutusu (1-4), yoksa 0. */
const beceriNo = (k: string): number => BECERI[sema()].indexOf(k.toUpperCase()) + 1;
const BECERI_TEKRAR = 150;
const SIFIR = new THREE.Vector3(0, 0, 0);
const YON_A = new THREE.Vector3();
const YON_B = new THREE.Vector3();

/** Hedefsiz Boşluk bu kadar yakındaki düşmanı seçer (br). */
const OTO_HEDEF = 700;

class Oyun {
    private bag = new Baglanti();
    private ist = new Istemci();
    private tahmin = new Tahmin();
    private sahne!: Sahne;
    private yazilar!: Yazilar;
    private pen!: Pencereler;
    private atlas!: VfxTextureAtlas;
    private vfx!: VfxPipeline;
    sicrama!: Sicrama;
    private boot!: HTMLElement;

    private hazir = false;
    private pilot = oynanan();
    private secimAcik = false;
    /** Kontrol seçimi ekranda: açılış ekranı üstüne yazılmaz. */
    private kontrolSoruluyor = false;
    private son = 0;
    private tSunucu = 0;
    private sonArayuz = 0;
    private sonMini = 0;
    private sonPing = 0;
    private sonGit = 0;
    private bekleyenGit: { x: number; z: number } | null = null;
    private itki = new Itki();
    private surus = new KlavyeSurus();
    private wasFtl = false;
    private wasOrtuyor = false;
    private sonMotorUyari = 0;
    private sonBeceri = [0, 0, 0, 0, 0];
    private secimTiki = false;
    private rehber!: Rehber;
    private aciklama!: AciklamaPaneli;
    private ogrenilen = new Set<string>();
    private ogrenilenPilot = '';
    private sonSeviye = 0;
    private sinema = new AcilisSinema();
    private montaj!: MontajSahnesi;
    private kameraYon = 0;
    private wasGemiAcik = false;
    private vitrin: ((t: number) => void) | null = null;
    private bagimsizVitrin = false;
    private fps = 60;
    /** L: yörünge çizgileri hep açık. */
    private yorungeler = false;
    private olcer!: KareOlcer;
    private ornekIste: ((o: ParlaklikOzeti) => void) | null = null;
    private diag = {
        fps: 60, gpuMs: 0, drawCalls: 0, triangles: 0, geometries: 0, textures: 0,
        shipId: 1, halka: 'kervan', biome: 'yok', activeObjectives: 0, ox: 0, oz: 0,
    };
    private yildiz: { kod: string; tur: StarType; renk: number } = { kod: '', tur: 'sari', renk: YILDIZLAR[0].renk };

    async init(): Promise<void> {
        this.boot = document.getElementById('boot')!;
        const vt = new URLSearchParams(location.search).get('vitrin');
        this.bagimsizVitrin = !!vt && vt.split(',').includes('ayaz_moduler');
        this.bag.onBag = () => this.bootCiz();
        if (!this.pilot && !this.bagimsizVitrin) this.bag.baglan();   // modeller yüklenirken pilot seçilebilsin

        const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
        sceneManager.setPixelRatioCap(1.25);
        sceneManager.init(canvas);
        sceneManager.setZoomLimits(60, 450, 450);
        sceneManager.renderer.info.autoReset = false;

        this.atlas = createVfxTextureAtlas(window.innerWidth < 768);
        this.vfx = new VfxPipeline(sceneManager.renderer);
        this.olcer = new KareOlcer(sceneManager.renderer.getContext() as WebGL2RenderingContext);
        sceneManager.onResizeChange((w, h, dpr) => this.vfx.resize(w, h, dpr));

        this.sicrama = new Sicrama(this.atlas);
        this.sahne = new Sahne(sceneManager.scene, sceneManager.renderer, this.ist);
        this.sahne.onKuruldu = () => this.vfx.isit(sceneManager.renderer, sceneManager.scene, sceneManager.camera);
        this.sahne.onEtki = (x, z, travma, sok) => {
            const pay = sarsintiPayi(Math.hypot(x - this.sahne.ox, z - this.sahne.oz));
            sceneManager.sarsinti.ekle(travma * pay);
            if (sok * pay < 0.05 || parlamaAz()) return;
            YON_A.set(x - this.sahne.ox, 0, z - this.sahne.oz).project(sceneManager.camera);
            this.vfx.triggerShockwave((YON_A.x + 1) / 2, (YON_A.y + 1) / 2, sok * pay, 0.35 + 0.25 * sok);
        };
        this.yazilar = new Yazilar();
        this.yazilar.onTopla = id => this.topla(id);
        this.yazilar.damarVar = kod => this.pen.acik('damar') && this.bag.damarVar(kod);

        const yon = new PencereYoneticisi();
        await modelLibrary.preloadModels(MODEL_YOLLARI);
        // Harita ilk açılışta donmasın: galaksi boş anlarda parça parça üretilir
        const uret = () => { if (!galaksiIlerlet(4)) (window.requestIdleCallback ?? setTimeout)(uret); };
        uret();
        this.sahne.init(this.atlas);
        if (vt) {
            const adlar = vt.split(',');
            if (this.bagimsizVitrin) {
                this.sahne.vitrinIsikKur();
                sceneManager.setZoomLimits(60, 450, 215);
                this.boot.classList.add('hidden');
            }
            this.vitrin = (await import('./vitrin')).vitrinKur(sceneManager.scene, adlar, Y, {
                renderer: sceneManager.renderer,
                bagimsiz: this.bagimsizVitrin,
            });
        }

        this.pen = new Pencereler({
            bag: this.bag, ist: this.ist, yon,
            niyet: (n) => this.niyet(n),
            perde: (n, son) => this.perdeAc(n, son),
            uzakKamera: () => this.kameraSerbest = !this.kameraSerbest,
            arayuzGizle: () => { document.body.classList.add('arayuzsuz'); window.addEventListener('keydown', () => document.body.classList.remove('arayuzsuz'), { once: true }); },
            bosluk: () => this.bosluk(),
            beceri: (i) => this.beceri(i),
            git: (x, z) => this.git(x, z, true),
            seyir: (ac) => this.seyir(ac),
            benimKonum: () => this.tahmin.durum(),
            tavan: () => ({ tavan: this.tahmin.tavan, renk: this.tahmin.renk }),
            ekranYon: (wx, wz) => {
                const b = this.tahmin.durum();
                if (!b) return null;
                const dx = wx - b.x, dz = wz - b.z, dl = Math.hypot(dx, dz);
                if (dl < 1) return null;
                const ox = this.sahne.ox, oz = this.sahne.oz, cam = sceneManager.camera;
                YON_A.set(b.x - ox, 0, b.z - oz).project(cam);
                YON_B.set(b.x - ox + (dx / dl) * 300, 0, b.z - oz + (dz / dl) * 300).project(cam);
                const sx = (YON_B.x - YON_A.x) * window.innerWidth * 0.5;
                const sy = -(YON_B.y - YON_A.y) * window.innerHeight * 0.5;
                if (!Number.isFinite(sx) || !Number.isFinite(sy) || (Math.abs(sx) < 1e-6 && Math.abs(sy) < 1e-6)) return null;
                return Math.atan2(sx, -sy) * 180 / Math.PI;
            },
            mesaj: (s) => this.yazilar.mesaj(s),
            olcum: () => {
                const i = sceneManager.renderer.info.render;
                return { fps: Math.round(this.fps), gpu: this.diag.gpuMs, cagri: i.calls, ucgen: i.triangles };
            },
        });

        this.bag.onBag = () => { this.surus.sifirla(); this.bootCiz(); if (this.bag.god) this.pen.godAc(); };
        this.bag.onDurum = (d) => {
            if (d.gx.yd > 0) this.bekleyenGit = null;
            this.sahne.olaylar(d, this.bag.id);
            this.ist.durum(d);
            this.yazilar.olaylar(d, this.bag.id);
            for (const o of d.ol) if (o[0] === 't' && !this.sinema.suruyor && (!o[2] || o[2] === this.bag.id)) this.pen.telsiz.soyle(o[1]);
            for (const o of d.ol) if (o[0] === 'kayit' && o[1] === this.bag.id) this.pen.telsiz.kayit(o[2], o[3]);
            this.tahmin.duzelt(d, d.g.find(x => x.id === this.bag.id));
            this.tSunucu = Math.abs(this.tSunucu - d.w.t) > 0.5 ? d.w.t : this.tSunucu + (d.w.t - this.tSunucu) * 0.1;
            if (!this.boot.classList.contains('hidden') && this.bag.durum === 'acik') this.bootCiz();
        };
        this.bag.onSuru = (k) => this.ist.suruKaresi(k);
        this.bag.onBen = (b) => {
            if (b.kayit.ad !== this.ogrenilenPilot) {
                this.ogrenilenPilot = b.kayit.ad;
                this.ogrenilen = ogrenilenOku(localStorage, b.kayit.ad);
                if (b.kayit.tasindi) this.yazilar.mesaj(`Gemin yeni gövdeye taşındı. Sığmayan parçalar ambarda.`);
            } else if (b.kayit.seviye > this.sonSeviye) {
                this.perdeYazisi(`${b.kayit.seviye}. seviye`, 'İkmal kapsülün geldi: üç parçadan birini seç', 'seviye');
                this.sahne.seviyeHalkasi();
                ses.cal('seviye');
            }
            this.sonSeviye = b.kayit.seviye;
            this.tahmin.halka(ucusCarpani(b.kayit));
            this.yazilar.gorevYeri = adimBak(b.kayit).yer || null;
            this.sahne.yananIstasyon = new Set(isiklar(b.kayit));
            this.sahne.sonukIstasyon = new Set(b.kayit.hikaye > adimNo('kararan') && b.kayit.hikaye < adimNo('karne') ? ['Zazadin Han'] : []);
            this.sinema.adim(adimBul(b.kayit.hikaye).kod);
            this.pen.benDegisti(b);
        };
        this.bag.onIncele = (p) => this.pen.inceleGoster(p);
        this.bag.onTakas = (p) => this.pen.takas.paket(p);

        inputManager.init(canvas, sceneManager.camera, Y);
        this.rehber = new Rehber(() => this.niyet({ t: 'ders', ne: 'atla' }));
        this.aciklama = new AciklamaPaneli();
        this.montaj = new MontajSahnesi(document.body, () => { this.pen.pencere('tuccar')?.kapat(); this.pen.pencere('gemi')?.ac(); });
        this.sahne.onMontaj = (an, yeni, gemi) => {
            if (an === 'basla') { this.montaj.basla(); return; }
            this.montaj.kenet(yeni, gemi);
            this.vfx.triggerShockwave(0.5, 0.5, 0.5, 0.3);
        };
        window.addEventListener('pointerdown', () => { if (this.montaj.suruyor) this.montaj.gec(); });
        window.addEventListener('wheel', (e) => {
            if (this.pen.katmanZoomDegis(e.target, e.deltaY)) {
                if (this.bag.ben && adimBul(this.bag.ben.kayit.hikaye).kod === 'harita' && this.bag.d?.eg?.[0] === 'aktif') {
                    this.niyet({ t: 'ders', ne: 'tabZoom' });
                }
                e.preventDefault();
                e.stopImmediatePropagation();
            }
        }, { capture: true, passive: false });
        canvas.addEventListener('wheel', (e) => {
            if (!this.bag.ben || adimBul(this.bag.ben.kayit.hikaye).kod !== 'kamera' || this.bag.d?.eg?.[0] !== 'aktif') return;
            this.kameraYon |= e.deltaY < 0 ? 1 : e.deltaY > 0 ? 2 : 0;
            if (this.kameraYon === 3) { this.kameraYon = 0; this.ogrendiIsaretle('kamera'); this.niyet({ t: 'ders', ne: 'kamera' }); }
        }, { passive: true });
        const sesAc = () => ses.ac();
        window.addEventListener('pointerdown', sesAc, { passive: true });
        window.addEventListener('keydown', sesAc, { passive: true });
        document.addEventListener('click', e => { if ((e.target as HTMLElement).closest('button, .dugme')) ses.cal('tik'); });
        inputManager.setCursorCheckCallback((p) => {
            if (this.tahmin.hiz > SC.FTL_ESIK) return null;
            const wx = p.x + this.sahne.ox, wz = p.z + this.sahne.oz;
            return this.bag.d && this.sahne.dusmanBul(wx, wz, SECIM) !== null ? 'enemy' : null;
        });
        this.girdi(yon);

        this.hazir = true;
        (window as unknown as { __THREE_GAME_DIAGNOSTICS__: Oyun['diag'] }).__THREE_GAME_DIAGNOSTICS__ = this.diag;
        if (this.pilot && !this.bagimsizVitrin) void this.gir(this.pilot);
        this.bootCiz();
        this.son = performance.now();
        requestAnimationFrame(this.dongu);
    }

    // ---------------------------------------------------------------- açılış

    private basla(ad: string): void {
        oynananYaz(ad);
        this.pilot = ad;
        this.secimAcik = false;
        if (this.hazir) void this.gir(ad);
        this.bootCiz();
    }

    /** Kontrol şeması seçilmemişse (eski pilotlar dahil) oyuna girmeden bir kez sorulur. */
    private async gir(ad: string): Promise<void> {
        if (!semaOku()) {
            this.kontrolSoruluyor = true;
            this.boot.classList.remove('hidden');
            this.pen.semaDegistir(await kontrolSec(this.boot));   // Ayarlar seçimden önce kuruldu: o da döner
            this.kontrolSoruluyor = false;
        }
        this.bag.sec(ad);
        this.bootCiz();
    }

    private bootCiz(): void {
        if (this.bagimsizVitrin) { this.boot.classList.add('hidden'); return; }
        if (this.kontrolSoruluyor) return;
        const b = this.bag;
        if (!this.pilot && b.durum === 'acik') {
            if (!this.secimAcik) { this.secimAcik = true; void pilotSecKur(this.boot, b, ad => this.basla(ad)); }
            return;
        }
        this.secimAcik = false;
        if (b.durum === 'acik' && b.d) { this.boot.classList.add('hidden'); return; }
        this.boot.classList.remove('hidden');
        if (!this.hazir && b.durum !== 'kapali') { this.boot.innerHTML = 'ÇÖKÜŞ<small>SİSTEM YÜKLENİYOR</small>'; return; }
        if (b.durum === 'reddedildi' && b.kodGerek) {
            if (this.boot.querySelector('form')) return;   // bağlantı kapanırken ikinci kez çizilmesin
            this.boot.innerHTML = `ÇÖKÜŞ<small>BU PİLOT BAŞKA BİR TARAYICININ</small>
                <form><input placeholder="pilot kodu" aria-label="Pilot kodu" autocomplete="off" spellcheck="false">
                    <div class="pilot-uyari" role="status">Kod, öbür tarayıcıda Ayarlar penceresinde yazar.</div>
                    <div class="pilot-dugmeler"><button type="button" class="dugme ikincil">Pilot değiştir</button><button class="dugme">Aç</button></div></form>`;
            const form = this.boot.querySelector('form')!, kod = form.querySelector('input')!;
            form.querySelector<HTMLElement>('.ikincil')!.onclick = pilotDegistir;
            form.onsubmit = (e) => {
                e.preventDefault();
                if (!anahtarYaz(localStorage, b.ad, kod.value)) { form.querySelector('.pilot-uyari')!.textContent = 'Kod 32 harf ve rakamdan oluşur.'; return; }
                form.remove();
                b.baglan();
            };
            kod.focus();
            return;
        }
        if (b.durum === 'reddedildi') {
            this.boot.innerHTML = `ÇÖKÜŞ<small>${b.red}</small><button class="dugme">Yeniden bağlan</button><button class="dugme ikincil">Pilot değiştir</button>`;
            const [yeniden, degistir] = this.boot.querySelectorAll('button');
            yeniden.onclick = () => b.baglan();
            degistir.onclick = pilotDegistir;
            return;
        }
        this.boot.innerHTML = b.durum === 'kapali'
            ? `ÇÖKÜŞ<small>SUNUCU KAPALI</small><code>npm --prefix server run dev</code><small>${wsAdresi(location)} · yeniden deneniyor…</small>`
            : 'ÇÖKÜŞ<small>SUNUCUYA BAĞLANILIYOR…</small>';
    }

    // ---------------------------------------------------------------- girdi

    private ogrendiIsaretle(anahtar: string): void {
        if (!this.ogrenilenPilot || this.ogrenilen.has(anahtar)) return;
        this.ogrenilen.add(anahtar);
        ogrenilenYaz(localStorage, this.ogrenilenPilot, this.ogrenilen);
    }

    private niyet(n: Niyet): void {
        this.bag.niyet(n);
    }

    private git(x: number, z: number, isaret: boolean): void {
        if (!Number.isFinite(x) || !Number.isFinite(z)) return;
        if (this.motorYok()) return;
        this.kovala = false;
        this.tahmin.git(x, z);
        if (isaret && this.tahmin.hiz <= SC.FTL_ESIK) this.sahne.isaret(x, z);
        this.bekleyenGit = { x, z };
        this.gitGonder(performance.now());
    }

    /** Saldırı emri verildi ve oyuncu o andan beri yön vermedi: gemi menzile kendi girer. */
    private kovala = false;
    private kovalaT = 0;
    private kovalaAn = 0;
    private kovalaAdim(dt: number): void {
        const me = this.bag.d?.g.find(x => x.id === this.bag.id), ben = this.bag.ben;
        if (!this.kovala || !me || !ben) return;
        // Emir sunucudan dönene kadar hedef boş görünür: bir saniye beklenir
        if (me.olu || (me.k === null && performance.now() - this.kovalaAn > 1_000) || me.v > SC.FTL_ESIK || me.gaz > 0) { this.kovala = false; return; }
        if (me.k === null) return;
        if ((this.kovalaT -= dt) > 0) return;
        this.kovalaT = 0.35;
        const y = yaklasmaNoktasi(this.tahmin.durum() ?? me, this.sahne.konum(me.k, this.bag.d!, this.bag.id), ben.yapi.silahlar.find(s => s.pid === ben.yapi.cubuk[0])?.menzil ?? 0);
        if (!y || this.motorYok()) return;
        this.tahmin.git(y.x, y.z);
        this.bekleyenGit = y;
        this.gitGonder(performance.now());
    }

    /** Yerdeki parçanın adına basıldı: yanındaysa hemen, değilse gemi gidip alır. */
    private topla(id: number): void {
        const p = this.ist.dusenler.get(id), ben = this.tahmin.durum();
        if (!p || !ben) return;
        if (Math.hypot(p.x - ben.x, p.z - ben.z) > D.PARCA_TOPLAMA) {
            if (this.motorYok()) return;
            this.tahmin.git(p.x, p.z);
            this.bekleyenGit = null;   // bekleyen eski yön toplamayı iptal etmesin
        }
        this.niyet({ t: 'topla', id });
    }

    private sonFaz = '';
    private seriEl: HTMLElement | null = null;
    private sonSeri = 0;
    /** Kesim serisi: sayaç her kesimde sıçrar, sesi incelir, süre çubuğu azalır. */
    private seriYaz(sr: [number, number] | undefined): void {
        const el = this.seriEl ??= document.body.appendChild(Object.assign(document.createElement('div'), { className: 'seri', innerHTML: '<b></b><i></i><span></span>' }));
        el.classList.toggle('acik', !!sr);
        if (!sr) { this.sonSeri = 0; return; }
        const [n, kalan] = sr, kat = seriKati(n);
        (el.children[1] as HTMLElement).style.transform = `scaleX(${kalan})`;
        if (n === this.sonSeri) return;
        el.children[0].textContent = `×${n}`;
        el.children[2].textContent = kat > 1 ? `tecrübe +%${Math.round((kat - 1) * 100)}` : 'seri';
        el.dataset.kademe = String(SERI_KADEME.filter(([e]) => n >= e).length);
        if (n > this.sonSeri) {
            el.animate([{ transform: 'translateX(-50%) scale(1.28)' }, { transform: 'translateX(-50%) scale(1)' }], { duration: 170, easing: 'ease-out' });
            const esik = SERI_KADEME.some(([e]) => n >= e && this.sonSeri < e);
            if (esik && this.sonSeri) ses.cal('kritik', undefined, 0.7, 0.8); else ses.cal('seri', undefined, 1, 1 + Math.min(n, 50) * 0.018);
        }
        this.sonSeri = n;
    }
    private kameraSerbest = false;
    private dersKod = '';
    private dersAn = 0;
    private cokusT = 0;
    /** Yeni perde açıldı ya da hikâye bitti (Pencereler haber verir). */
    perdeAc(perde: number, son: boolean): void {
        if (son && this.bag.ben) { kapanisAc(this.bag.ben.kayit, () => {}); return; }
        const p = PERDELER[perde];
        if (p) { this.perdeYazisi(p.ad, `${p.soz} — ${p.kaynak}`, 'uzun'); ses.cal('kenet'); }
    }
    /** Ortada kısa büyük yazı: muhafız uyandı, perde açıldı. Uçuşu durdurmaz. */
    perdeYazisi(baslik: string, alt: string, sinif = ''): void {
        document.querySelector('.perde-yazi')?.remove();
        const el = document.createElement('div');
        el.className = `perde-yazi ${sinif}`;
        for (const [t, m] of [['b', baslik], ['p', alt]] as const) { const q = document.createElement(t); q.textContent = m; el.appendChild(q); }
        el.addEventListener('animationend', e => { if (e.target === el) el.remove(); });
        document.body.appendChild(el);
    }

    /** Açılış ve montaj sahnesinde girdi yok sayılır. */
    private get kilitli(): boolean { return this.sinema.kilitli || this.montaj.suruyor; }

    private motorYok(): boolean {
        const me = this.bag.d?.g.find(x => x.id === this.bag.id), capa = me?.gid === 4 && me.va === 1;
        if (!capa && this.bag.ben?.yapi.hiz !== 0) return false;
        const simdi = performance.now();
        if (simdi - this.sonMotorUyari > 2500) { this.sonMotorUyari = simdi; this.yazilar.mesaj(capa ? 'Çapa açık, gemi yerinde durur. V ile kapat' : 'Motor takılı değil: gemi gidemez (G ile bir Motor tak)'); }
        return true;
    }

    /** C: itki kendiliğinden sürer, seçili yere döner ve varınca kapanır. */
    private seyir(ac: boolean): void {
        if (ac && this.motorYok()) return;
        this.bekleyenGit = null;
        this.tahmin.seyir(ac);
        this.niyet({ t: 'gaz', seyir: ac });
    }

    private gitGonder(simdi: number): void {
        if (!this.bekleyenGit || simdi - this.sonGit < 50) return;
        this.niyet({ t: 'git', x: Math.round(this.bekleyenGit.x), z: Math.round(this.bekleyenGit.z) });
        this.bekleyenGit = null;
        this.sonGit = simdi;
    }

    private girdi(yon: PencereYoneticisi): void {
        // Orta tık: arkadaşlara "buraya bak"
        eventBus.on<{ worldPosition: Vector3D }>(GameEvents.INPUT_MIDDLE_CLICK, (e) => {
            if (!this.bag.d || this.bag.d.gx.yd > 0 || this.sicrama.ortuyor || this.kilitli) return;
            this.niyet({ t: 'dikkat', x: e.worldPosition.x + this.sahne.ox, z: e.worldPosition.z + this.sahne.oz });
        });
        eventBus.on<{ screenPosition?: { x: number; y: number }; worldPosition: Vector3D; ctrlKey: boolean }>(GameEvents.INPUT_CLICK, (e) => {
            if (!this.bag.d || this.bag.d.gx.yd > 0 || this.sicrama.ortuyor || this.kilitli) return;
            const wx = e.worldPosition.x + this.sahne.ox;
            const wz = e.worldPosition.z + this.sahne.oz;
            const ben = this.tahmin.durum();
            const me = this.bag.d.g.find(x => x.id === this.bag.id);
            const ftl = (ben?.hiz ?? 0) > SC.FTL_ESIK;

            if (!me?.kv && e.screenPosition) {
                const kod = this.pen.katmanSec(e.screenPosition.x, e.screenPosition.y);
                if (kod) {
                    this.secimTiki = true;
                    if (kod.startsWith('@')) this.pen.pilotSec(kod.slice(1));
                    else this.pen.ucusHedefi(kod);
                    return;
                }
            }

            if (!ftl) {
                const dusman = this.sahne.dusmanBul(wx, wz, SECIM);
                if (dusman !== null) {
                    this.secimTiki = true;
                    this.ogrendiIsaretle('hedef_sec');
                    // Seçili düşmana ikinci tık saldırıyı başlatır
                    if (me?.k === dusman && !e.ctrlKey) { if (!me.s) this.bosluk(); else { this.kovala = true; this.kovalaAn = performance.now(); } return; }
                    this.niyet({ t: 'kilit', id: dusman });
                    ses.cal('kilit');
                    if (e.ctrlKey) this.niyet({ t: 'saldir', ac: false });
                    return;
                }
            }
            if (e.ctrlKey) this.niyet({ t: 'saldir', ac: false });
            this.secimTiki = false;
            if (sema() === 'wasd') return;   // klavyede boşluğa tık bir şey yapmaz
            this.git(wx, wz, true);
        });
        eventBus.on<{ targetPosition: Vector3D; continuous: boolean; ctrlKey: boolean }>(GameEvents.PLAYER_MOVE, (e) => {
            if (sema() === 'wasd' || (e.continuous && this.secimTiki) || !this.bag.d || this.bag.d.gx.yd > 0 || this.sicrama.ortuyor || this.kilitli) return;
            if (e.ctrlKey) this.niyet({ t: 'saldir', ac: false });
            this.git(e.targetPosition.x + this.sahne.ox, e.targetPosition.z + this.sahne.oz, !e.continuous);
        });
        eventBus.on<{ key: string; code: string }>(GameEvents.INPUT_KEY_DOWN, ({ key, code }) => {
            const k = key.toLowerCase();
            if (this.montaj.suruyor) { this.montaj.gec(); return; }
            // Rakam event.code ile: Shift basılıyken key başka harf olur
            const rakam = /^(?:Digit|Numpad)([1-3])$/.exec(code ?? '');
            if (rakam && !this.pen.harita.acik && this.pen.etkilesimTus(Number(rakam[1]) - 1)) return;
            if (k === 'escape') {
                if (yon.katmanKapat()) return;
                if (this.pen.harita.acik) { this.pen.harita.kapat(); return; }
                if (yon.pencereEsc()) return;
                if (this.pen.katmanKapat()) return;
                const me = this.bag.d?.g.find(x => x.id === this.bag.id);
                if (me && me.k !== null) { this.niyet({ t: 'kilit', id: null }); return; }
                this.pen.pencere('ayarlar')?.ac();
                return;
            }
            if (this.pen.harita.tus(k)) return;
            if (k === 'shift' && this.bag.d?.g.find(x => x.id === this.bag.id)?.kv) { this.yazilar.mesaj('Kavgada hızlanılmaz'); return; }
            if (k === 'alt') { this.yazilar.etiketAcik = !this.yazilar.etiketAcik; return; }
            if (k === 'l') { this.yorungeler = !this.yorungeler; return; }
            if (k === 'k') { this.pen.hikayeAc(); return; }
            if (k === 'j') { if (this.pen.acik('sicrama')) this.sicra(); return; }
            const yolda = (this.bag.d?.gx.yd ?? 0) > 0 || this.sicrama.ortuyor;
            if (k === 'c') { if (!yolda && this.pen.acik('hiz')) this.seyir(!this.tahmin.durum()?.seyir); return; }
            if (k === 'v') { this.niyet({ t: 'gemiV' }); return; }
            if (k === 'tab') {
                if (this.pen.acik('katman')) {
                    this.pen.katmanDegistir();
                    this.ogrendiIsaretle('harita');
                    if (this.bag.ben && adimBul(this.bag.ben.kayit.hikaye).kod === 'harita' && this.bag.d?.eg?.[0] === 'aktif') {
                        this.niyet({ t: 'ders', ne: 'tabAc' });
                    }
                }
                return;
            }

            if (k === ' ') this.bosluk();
            else if (beceriNo(k)) {
                if (!(k === 'r' && this.pen.gemi.tutuyor())) this.beceri(beceriNo(k));
            }
            else yon.tus(k);
        });
    }

    /** Hedef yokken en yakın düşmanı, düşman yoksa maden kayasını seçer (pilot yalnız Kör Kuyu'da seçilir). */
    private yakiniSec(): boolean {
        const uzak = (q: { x: number; z: number }) => Math.hypot(q.x - this.sahne.ox, q.z - this.sahne.oz);
        const e = this.bag.d!.e.map(q => ({ id: q[0], kaya: q[1] === 12, parlak: (q[7] & DUSMAN_BAYRAK.parlak) !== 0, x: q[2], z: q[3] }));
        const enYakin = (l: { id: number; x: number; z: number }[], r: number) => l.filter(q => uzak(q) < r).sort((a, b) => uzak(a) - uzak(b))[0]?.id;
        // Kuyu'da hedef yalnız öbür hanedanların pilotları
        const rakip = this.bag.d!.ky ? this.bag.d!.g.filter(q => q.gh && !q.olu && q.id !== this.bag.id).map(q => ({ id: q.gh!, x: q.x, z: q.z })) : [];
        const yakin = enYakin(rakip, OTO_HEDEF) ?? enYakin([...this.ist.suru.values(), ...e.filter(q => !q.kaya)], OTO_HEDEF) ?? enYakin(e.filter(q => q.parlak), OTO_HEDEF * 2) ?? enYakin(e.filter(q => q.kaya), OTO_HEDEF * 2);
        if (yakin === undefined) return false;
        this.niyet({ t: 'kilit', id: yakin });
        ses.cal('kilit');
        return true;
    }

    bosluk(): void {
        const me = this.bag.d?.g.find(x => x.id === this.bag.id);
        if (!me || me.olu) return;
        if (me.v > SC.FTL_ESIK || me.gaz > 0) { this.yazilar.mesaj('Hızlanırken ateş edilmez'); return; }
        if (me.k === null && !this.yakiniSec()) { this.yazilar.mesaj('Yakında hedef yok'); return; }
        const ac = me.k === null || !me.s;
        if (ac) this.ogrendiIsaretle('ates');
        this.kovala = ac;
        this.kovalaAn = performance.now();
        this.niyet({ t: 'saldir', ac });
    }

    /** J: yalnız yıldızlar arası Witchspace Hyperspace (sistemin her yerinden açılır). */
    private sicra(): void {
        const gx = this.bag.gx;
        if (!gx) return;
        if (gx.hd) { this.niyet({ t: 'sicra', kod: null }); return; }
        const h = this.pen.sicraHedefi();
        if ('kod' in h) this.niyet({ t: 'sicra', kod: h.kod, yol: h.yol });
        else if (h.neden) this.yazilar.mesaj(h.neden);
    }

    private yildizBilgi(kod: string | null | undefined): { tur: StarType; renk: number } {
        if (kod && kod !== this.yildiz.kod) {
            const s = sistemBul(kod);
            const yt = YILDIZLAR.find(y => y.kind === s?.yildiz) ?? YILDIZLAR[0];
            this.yildiz = { kod, tur: yt.kind, renk: yt.renk };
        }
        return this.yildiz;
    }

    beceri(i: number, tekrar = false): void {
        this.sonBeceri[i] = performance.now();
        const pid = this.bag.ben?.yapi.cubuk[i];
        const me = this.bag.d?.g.find(x => x.id === this.bag.id);
        if (me && !me.olu && me.k === null && ['roket', 'yildirim'].includes(this.bag.ben?.kayit.parcalar.find(p => p.id === pid)?.tur ?? '')) this.yakiniSec();
        this.niyet({ t: 'beceri', i });
        if (pid && me && !me.olu && (me.cd[pid] ?? 0) <= 0) {
            const tur = this.bag.ben?.kayit.parcalar.find(p => p.id === pid)?.tur;
            if (tur === 'roket' || i === 1) this.ogrendiIsaretle('roket');
            if (tur === 'yildirim') this.ogrendiIsaretle('silah2');
        }
        if (tekrar || !pid || !me || me.olu || (me.cd[pid] ?? 0) > 0) return;
        setTimeout(() => {
            const d = this.bag.d, son = d?.g.find(x => x.id === this.bag.id);
            if (!d || !son || son.olu || (son.cd[pid] ?? 0) > 0) return;
            this.yazilar.mesaj(son.sj > 0 ? 'Sıçrama hazırlanırken ateş edilmez'
                : son.v > SC.FTL_ESIK || son.gaz > 0 ? 'Hızlanırken ateş edilmez'
                : son.hn === 1 ? 'İstasyonda ateş edilmez'
                : son.k === null ? 'Yakında düşman yok' : 'Hedef uzakta: yaklaş');
        }, 400);
    }

    // ---------------------------------------------------------------- döngü

    private dongu = (t: number): void => {
        const simdi = t;
        const dt = Math.min(Math.max(0, (simdi - this.son) / 1000), 0.1);
        this.son = simdi;
        if (dt > 0) this.fps += (1 / dt - this.fps) * 0.05;
        const r = sceneManager.renderer;
        const d = this.bag.d;

        if (d) {
            const benId = this.bag.id;
            this.tSunucu += dt;

            const yolda = d.gx.yd > 0 || this.sicrama.ortuyor;
            if (yolda) this.bekleyenGit = null;
            const me = d.g.find(x => x.id === benId);
            const it = this.itki.adim(inputManager.isKeyDown('shift'), !yolda && !d.ky && !this.pen.harita.acik && !!me && !me.olu && !me.kv);   // kavga bitince basılı Shift yeniden okunur
            if (it && !(it.itki && this.motorYok())) { this.tahmin.itki(it.itki); this.niyet({ t: 'gaz', ...it }); }
            {   // fareye geçilince basılı yön bir kez bırakılır
                const s = this.tahmin.durum();
                const n = this.surus.adim(k => inputManager.isKeyDown(k), sema() === 'wasd' && !yolda && !this.pen.harita.acik && !!me && !me.olu && !this.kilitli,
                    s && { x: s.x, z: s.z, vx: s.vx, vz: s.vz, hiz: s.hiz, ivme: gemiTanim(me?.gid ?? 1).ivme ?? 6, itki: s.gaz > 0 });
                if (n?.t === 'git') this.git(n.x, n.z, false);
                else if (n && !((n.x || n.z) && this.motorYok())) { if (n.x || n.z) this.kovala = false; this.tahmin.yon(n.x || n.z ? n : null); this.niyet(n); }
            }

            this.ist.ilerlet(dt);
            const bak = me && me.s && me.k !== null ? this.sahne.konum(me.k, d, benId) : null;
            this.tahmin.ilerlet(dt, this.tSunucu, bak);
            const ben = this.tahmin.durum();
            if (!this.sinema.suruyor && (ben?.hiz ?? 0) > 25) this.ogrendiIsaretle('hareket');
            if (this.sinema.atesle((ben?.hiz ?? 0) > 12)) { ses.cal('ftl_giris', undefined, 0.6); sceneManager.sarsinti.ekle(0.25); }
            this.sahne.motorSonuk = this.sinema.sonuk;
            this.vitrin?.(simdi / 1000);
            this.sahne.guncelle(d, benId, ben, dt, this.tSunucu);

            // Hıza göre kesintisiz kamera yakınlaştırması: yalnız 1c çizgisine gelince/geçince uzaklaşır
            const ftlOran = hizliOran(this.tahmin.hiz);
            const zoomOran = kameraZoomOrani(this.tahmin.hiz);
            const scKameraOlcek = 1.0 + Math.pow(zoomOran, 0.78) * 2.1;
            sceneManager.setSupercruiseScale(scKameraOlcek);

            const gx = d.gx;
            const yb = this.yildizBilgi(gx.yd > 0 ? d.w.sis : gx.hd);
            this.sicrama.guncelle(dt, me?.sj ?? 0, gx.yd, yb.tur, yb.renk);
            this.vfx.setSupercruiseVignette(this.sicrama.ortuyor ? 0 : ftlOran * 0.75);
            this.uygulaVfx(dt);

            // Floating Origin: kamera her kare (0, 0, 0) merkezinde!
            sceneManager.followTarget(SIFIR, dt);
            sceneManager.camera.updateMatrixWorld();
            sceneManager.camera.layers[this.yorungeler || ftlOran > 0 || me?.hp ? 'enable' : 'disable'](CIZGI);
            this.sahne.gokKameraHazirla(sceneManager.camera);
            this.vfx.setFlare(this.sicrama.ortuyor ? [] : this.sahne.flare());
            this.montaj.guncelle();
            this.pen.kare(dt);
            this.kovalaAdim(dt);
            this.seriYaz(d.gx.sr);
            const kac = d.hk?.[0] === 'kac' && !d.gx.yd;
            document.body.classList.toggle('cokuyor', kac);
            if (kac && (this.cokusT -= dt) <= 0) { this.cokusT = 0.5; sceneManager.sarsinti.ekle(0.22 + 0.3 * (1 - Math.min(1, d.hk![1] / 40))); }
            if (d.w.f !== this.sonFaz) { if (d.w.f === 'boss' && this.sonFaz && d.w.ba) this.perdeYazisi(d.w.ba, MUHAFIZ_SOZ[muhafizKodu(d.w.ba)], 'muhafiz'); this.sonFaz = d.w.f; }
            document.body.classList.toggle('tunelde', yolda);
            if (me && !me.olu) sceneManager.enUzak(enUzakKamera(me.gid, me.ada ?? 0) * (this.kameraSerbest ? 4 : 1));
            this.pen.sinemaSuruyor = this.sinema.suruyor || this.montaj.suruyor;
            if (!this.sinema.suruyor) this.pen.telsiz.guncelle(dt);
            this.ipucuGuncelle(d, me);
            const pt = d.gx.pt;
            this.yazilar.parti = pt ? new Set(pt.map(q => q[0])) : new Set();
            const liderId = pt?.[0]?.[0];
            this.yazilar.liderHedef = liderId && liderId !== benId ? (d.g.find(x => x.id === liderId)?.k ?? null) : null;
            this.yazilar.guncelle(d, benId, sceneManager.camera, this.sahne, this.ist, dt);

            if (me && !me.olu && me.v <= SC.FTL_ESIK && me.gaz === 0 && !this.pen.harita.acik) {
                for (const [j, key] of BECERI[sema()].entries()) {
                    const i = j + 1;
                    if (inputManager.isKeyDown(key) && simdi - this.sonBeceri[i] > BECERI_TEKRAR && !(key === 'R' && this.pen.gemi.tutuyor())) this.beceri(i, true);
                }
            }
            this.gitGonder(simdi);

            if (simdi - this.sonArayuz > 66) {
                this.sonArayuz = simdi;
                this.pen.guncelle();
                const ri = r.info.render, mi = r.info.memory;
                this.diag.fps = Math.round(this.fps);
                this.diag.gpuMs = Math.round(this.olcer.gpuMs * 100) / 100;
                this.diag.drawCalls = ri.calls;
                this.diag.triangles = ri.triangles;
                this.diag.geometries = mi.geometries;
                this.diag.textures = mi.textures;
                this.diag.shipId = me?.gid ?? 1;
                this.diag.halka = me?.ht ?? 'kervan';
                this.diag.biome = d.biy?.tur ?? 'yok';
                this.diag.activeObjectives = d.obj?.length ?? 0;
                this.diag.ox = Math.round(this.sahne.ox);
                this.diag.oz = Math.round(this.sahne.oz);
            }
            if (simdi - this.sonMini > 66) { this.sonMini = simdi; this.pen.miniCiz(); }
            if (simdi - this.sonPing > 2000) { this.sonPing = simdi; this.bag.pingAt(); }

            // Harita tam ekran: altındaki sahne çizilmez
            if (!this.pen.harita.acik) {
                r.info.reset();
                const aspect = sceneManager.camera.aspect;
                this.olcer.basla();
                this.vfx.render(rend => {
                    if (this.sicrama.ortuyor) this.sicrama.ciz(rend, aspect);
                    else {
                        this.sahne.ciz(rend, sceneManager.camera);
                        this.sicrama.ciz(rend, aspect);
                    }
                }, dt);
                this.olcer.bitir();
                if (this.ornekIste) { this.ornekIste(tuvalOzeti(r.domElement)); this.ornekIste = null; }
            }
        } else if (this.vitrin && this.bagimsizVitrin) {
            this.vitrin(simdi / 1000);
            sceneManager.followTarget(SIFIR, dt);
            sceneManager.camera.updateMatrixWorld();
            r.info.reset();
            this.olcer.basla();
            this.vfx.render(rend => {
                rend.autoClear = true;
                rend.render(sceneManager.scene, sceneManager.camera);
            }, dt);
            this.olcer.bitir();
            if (simdi - this.sonArayuz > 120) {
                this.sonArayuz = simdi;
                const ri = r.info.render, mi = r.info.memory;
                this.diag.fps = Math.round(this.fps);
                this.diag.gpuMs = Math.round(this.olcer.gpuMs * 100) / 100;
                this.diag.drawCalls = ri.calls;
                this.diag.triangles = ri.triangles;
                this.diag.geometries = mi.geometries;
                this.diag.textures = mi.textures;
            }
        } else {
            r.autoClear = true;
            sceneManager.render();
        }
        requestAnimationFrame(this.dongu);
    };

    /** Başlangıç fısıltı rehberi, temiz simge/kenar oku (akan çizgi yok) ve yanaşınca istasyon ipucu. */
    private ipucuGuncelle(d: DurumPaketi, me: OyuncuSatiri | undefined): void {
        const ben = this.bag.ben, kod = ben ? adimBul(ben.kayit.hikaye).kod : '';
        const egitimde = !!ben && acilista(ben.kayit.hikaye);
        if (this.sinema.suruyor) {
            this.rehber.guncelle(null, false);
            this.aciklama.guncelle(null, false);
            this.pen.gemi.rehberAyarla(null, null);
            this.yazilar.isaret = null;
            this.yazilar.ipucu = null;
            this.yazilar.benEtiketi = false;
            document.body.classList.toggle('acilista', egitimde);
            return;
        }
        // Telsiz yeni adımın ilk sözünü söylerken ders kartı bekler (en çok 5 sn)
        const ara = d.eg?.[0] === 'bekle';
        if (ara || kod !== this.dersKod) { this.dersKod = kod; this.dersAn = performance.now(); }
        const bekle = ara || (egitimde && this.pen.telsiz.dolu && performance.now() - this.dersAn < 5_000);
        const bayrak = d.eg?.[1] ?? 0;
        const gemiAcik = this.pen.gemiAcik();
        if (gemiAcik) this.ogrendiIsaretle('gemi');
        if (this.wasGemiAcik && !gemiAcik && kod === 'izgara' && !bekle) this.niyet({ t: 'ders', ne: 'gemiKapat' });
        this.wasGemiAcik = gemiAcik;

        this.yazilar.benEtiketi = kod !== 'uyanis' && kod !== 'kamera';
        // Yanaşınca istasyon kendiliğinden açılmaz: tek tuş istasyonun yanında
        this.yazilar.ipucu = d.gx.hn === 1 && d.w.ist && !this.pen.istasyonAcik() ? { tus: 'F', is: 'İstasyon', yer: Math.hypot(d.w.ist.x - this.sahne.ox, d.w.ist.z - this.sahne.oz) < 900 ? d.w.ist : { x: this.sahne.ox, z: this.sahne.oz } } : null;

        const gemi = { x: this.sahne.ox, z: this.sahne.oz }, uzak = (p: { x: number; z: number }) => Math.hypot(p.x - gemi.x, p.z - gemi.z);
        const kilit = me && me.k !== null ? this.sahne.konum(me.k, d, this.bag.id) : null;
        const menzilde = !!ben && !!kilit && uzak(kilit) <= Math.max(...ben.yapi.silahlar.map(s => s.menzil), 0);
        const alanda = d.al.some(a => Math.hypot(gemi.x - a[2], gemi.z - a[3]) <= a[4] + 30);
        const enkaz = d.dk?.[0];
        const kusakPoi = d.poi.find(p => p.kod.endsWith('/kusak'));
        const cekirdekPoi = d.poi.find(p => p.kod.endsWith('/cekirdek'));
        const yerHedef = kod === 'enkaz' ? (enkaz ? { x: enkaz[2], z: enkaz[3] } : null)
            : kod === 'harita' ? (kusakPoi ? { x: kusakPoi.x, z: kusakPoi.z } : null)
            : kod === 'cekirdek' ? (cekirdekPoi ? { x: cekirdekPoi.x, z: cekirdekPoi.z } : null)
            : kod === 'isik' ? (d.w.ist ?? null) : null;
        const kristaller = d.e.filter(e => e[1] === 12);
        const parlakKristal = kristaller.filter(e => (e[7] & 16) !== 0).sort((a, b) => uzak({ x: a[2], z: a[3] }) - uzak({ x: b[2], z: b[3] }))[0];
        const ilkKristal = parlakKristal ?? kristaller.sort((a, b) => uzak({ x: a[2], z: a[3] }) - uzak({ x: b[2], z: b[3] }))[0];
        const canliDusman = [...this.ist.suru.values(), ...d.e.filter(e => e[1] !== 12).map(e => ({ x: e[2], z: e[3] }))].sort((a, b) => uzak(a) - uzak(b))[0] ?? null;
        const dusman = kod === 'damar' ? (ilkKristal ? { x: ilkKristal[2], z: ilkKristal[3] } : null) : canliDusman;

        const yilId = ben?.kayit.parcalar.find(p => p.tur === 'yildirim')?.id;
        const yilSlot = yilId && ben ? ben.yapi.cubuk.indexOf(yilId) : -1;
        const ikinciTus = yilSlot >= 1 ? (BECERI[sema()][yilSlot - 1] ?? 'E') : 'E';
        const hedefSecili = kod === 'harita' ? me?.hp?.endsWith('/kusak') === true
            : kod === 'cekirdek' ? me?.hp?.endsWith('/cekirdek') === true : false;

        const k = ben?.kayit;
        const kart = ben && me && !me.olu ? rehberSec({
            adim: kod, bekle, bayrak, sema: sema(), kilit: me.k !== null, menzilde,
            alanda, gemiAcik, dondurdu: this.pen.gemi.yuvaDonduMu(),
            tutuyor: this.pen.gemi.tutuyor(), hedefSecili, ikinciTus,
            uzak: yerHedef ? uzak(yerHedef) : 0,
            dusmanUzak: canliDusman ? Math.max(Math.abs(canliDusman.x - gemi.x), Math.abs(canliDusman.z - gemi.z) * 1.8) : 0,   // ekran enine geniş
            // Telsiz konuşurken (ikisi aynı yerde durur) ve kavgada ders açılmaz
            govde: !k || egitimde || k.hikaye < adimNo('yagma') || this.pen.telsiz.dolu || me?.kv || d.gx.du ? undefined : k.gemi === 1 ? 'yok' : bolumEngeli(k, 'kanat') === '' ? 'kanat' : undefined,
            istasyon: d.gx.hn !== 1 ? undefined : this.pen.istasyonAcik() ? 'acik' : 'yanasik',
            ogrenilen: this.ogrenilen,
        }) : null;

        const takili = new Set(ben?.kayit.izgara.map(z => z.p) ?? []);
        let parcaId: string | null = null;
        if (ben && kart) {
            if (kart.isik === 'kalkanParca') parcaId = ben.kayit.parcalar.find(p => p.tur === 'kalkan' && !takili.has(p.id))?.id ?? null;
            else if (kart.isik === 'motorParca') parcaId = ben.kayit.parcalar.find(p => p.tur === 'motor' && p.n >= 1 && !takili.has(p.id))?.id ?? null;
            else if (kart.isik === 'cokluParca') parcaId = ben.kayit.parcalar.find(p => p.tur === 'coklu' && !takili.has(p.id))?.id ?? null;
            else if (kart.isik === 'silahParca') parcaId = ben.kayit.parcalar.find(p => p.tur === 'yildirim' && !takili.has(p.id))?.id ?? null;
        }
        this.rehber.guncelle(kart, egitimde, parcaId, !!me?.olu, (d.gx.yd ?? 0) > 0);
        this.pen.gemi.rehberAyarla(egitimde && gemiAcik && kart ? rehberHedefKareler(kart.isik) : null, egitimde && gemiAcik ? parcaId : null);
        this.aciklama.guncelle(egitimde && !bekle ? aciklamaIcerigi(kod) : null, egitimde && !bekle && !me?.olu && (d.gx.yd ?? 0) === 0 && !this.pen.harita.acik);
        document.body.classList.toggle('acilista', egitimde);
        document.body.classList.toggle('mini-acik', this.pen.miniAcik());

        const isaretYer = !bekle && kart
            ? (kart.isaret === 'yer' ? yerHedef : kart.isaret === 'dusman' ? dusman : null)
            : (!bekle && kod === 'bekci' ? canliDusman : null);
        if (isaretYer) {
            const etiket = kod === 'enkaz' ? 'Enkaz'
                : kod === 'harita' ? 'Kızıl Asteroit Kuşağı'
                : kod === 'damar' ? 'Yakut Kristali'
                : kod === 'cekirdek' ? 'Kırık Çekirdek'
                : kod === 'bekci' ? 'Sistem Bekçisi'
                : kod === 'isik' ? 'Otrar'
                : kart?.isaret === 'dusman' ? 'Düşman' : (kart?.is ?? '');
            this.yazilar.isaret = { ad: etiket, x: isaretYer.x, z: isaretYer.z };
        } else {
            this.yazilar.isaret = null;   // hikâye yerinin içini yazilar.ts gösterir
        }
    }

    /** Sıradaki karenin parlaklık özeti (denetim için: window.oyun.ornekle()). */
    ornekle(): Promise<ParlaklikOzeti> {
        return new Promise(coz => { this.ornekIste = coz; });
    }

    private uygulaVfx(dt: number): void {
        const etki = this.sicrama.etki;
        this.vfx.setBreachWarp(etki.chroma, etki.flash * (parlamaAz() ? 0.25 : 1), etki.bloomEk);
        this.vfx.setDarkVignette(etki.karanlikVinyet);
        if (etki.sokTetik) {
            this.vfx.triggerShockwave(0.5, 0.5, 1.0, 0.52);
            ses.sicrama('giris');
        }
        if (this.wasOrtuyor && !this.sicrama.ortuyor) ses.sicrama('cikis');
        this.wasOrtuyor = this.sicrama.ortuyor;

        const hiz = this.sicrama.ortuyor ? 0 : this.tahmin.hiz, ftlOran = hizliOran(hiz);
        const nowFtl = hiz >= UC.ISIK * (this.wasFtl ? 0.8 : 1);   // tam 1c'de gidip gelen hız sesi tekrar tekrar çaldırmasın
        if (!this.wasFtl && nowFtl) {
            this.vfx.triggerShockwave(0.5, 0.5, 0.42, 0.34);
            ses.ftlGiris();
        } else if (this.wasFtl && !nowFtl && !this.sicrama.ortuyor) ses.ftlCikis();
        this.wasFtl = nowFtl;

        const me = this.bag.d?.g.find(x => x.id === this.bag.id), hazir = !!this.bag.gx?.hd;
        ses.motor(motorSesi({
            hiz: (this.tahmin.durum()?.hiz ?? 0) / Math.max(1, me?.hz ?? 1), ftl: ftlOran, tunel: this.sicrama.ortuyor,
            sarj: hazir && me ? 1 - me.sj / SICRAMA_HAZIRLIK : 0, sonuk: !this.sicrama.ortuyor && (!me || !!me.olu || this.sinema.sonuk),   // tünelde gemi pakette yok
        }));

        sceneManager.setEffects(etki.fovEk + ftlOran * 3.8, etki.sarsinti + ftlOran * 0.035);
        this.vfx.update(dt);
    }
}

const oyun = new Oyun();
oyun.init().catch((e) => {
    console.error(e);
    const b = document.getElementById('boot');
    if (b) b.innerHTML = `ÇÖKÜŞ<small>AÇILIŞ HATASI</small><code>${String(e?.message ?? e)}</code>`;
});
(window as unknown as { oyun: Oyun }).oyun = oyun;
