// ÇÖKÜŞ — yeni mod (YENIDEN_TASARIM v5): ekip seferi, yıldız haritası,
// destek taşları, beceri tuşları. Sunucu yetkili (:3003); istemci yalnız kendi gemisini tahmin
// eder, gerisini çizer.

import './oyun.css';
import * as THREE from 'three';
import { eventBus, GameEvents } from '../core/EventBus';
import { inputManager } from '../core/InputManager';
import { sceneManager } from '../rendering/SceneManager';
import { modelLibrary } from '../rendering/ModelLibrary';
import { EffectsManager } from '../rendering/EffectsManager';
import { MODEL_PATHS } from '../constants/models';
import { DO_GEMI, doYukle, npcModeli } from '../cokus/do';
import type { Niyet } from '../../shared/oyun/sefer';
import { sistemBul } from '../../shared/oyun/galaksi';
import { YILDIZLAR } from '../../shared/sim/system';
import type { Vector3D } from '../types';
import { Baglanti } from './baglanti';
import { Istemci } from './istemci';
import { Sahne } from './sahne';
import { Sicrama } from './sicrama';
import { Tahmin } from './tahmin';
import { Yazilar } from './yazilar';
import { PencereYoneticisi } from './arayuz/pencere';
import { Pencereler } from './arayuz/pencereler';

// DarkOrbit ile aynı: zoom 50-350, varsayılan 200 (sabit, oyuncu tekerle oynar).
const ZOOM_MIN = 50, ZOOM_MAX = 350, ZOOM = 200;
/** Tıklamada düşman seçme toleransı (br, düşmanın kenarından). */
const SECIM = 30;
const AD = 'oyun.ad';
/** Q, W, E, R → eylem çubuğunun 1-4. kutusu (0 Boşluk). */
const BECERI_TUSU: Record<string, number> = { q: 1, w: 2, e: 3, r: 4 };
/** Basılı tutulan beceri tuşu bu aralıkla yeniden gönderilir (sunucu beklemeye bakar). */
const BECERI_TEKRAR = 200;

class Oyun {
    private bag = new Baglanti();
    private ist = new Istemci();
    private tahmin = new Tahmin();
    private yazilar = new Yazilar();
    private sicrama = new Sicrama();
    /** Tünelin ucundaki yıldızın rengi, sistem koduna göre (her kare aranmasın). */
    private yildiz = { kod: '', renk: 0xffd48a };
    private sahne!: Sahne;
    private fx!: EffectsManager;
    private pen!: Pencereler;
    private boot = document.getElementById('boot')!;
    private hazir = false;
    private son = 0;
    private tSunucu = 0;
    private fps = 60;
    private sonArayuz = 0;
    private sonMini = 0;
    private sonPing = 0;
    private sonBeceri = [0, 0, 0, 0, 0];
    private sonGit = 0;
    private sonMotorUyari = 0;
    private bekleyenGit: { x: number; z: number } | null = null;
    /** Basılı sol tık bir düşmanı seçtiyse, tutup sürüklemek gemiyi yürütmez. */
    private secimTiki = false;
    private odak = new THREE.Vector3(0, 0, 2600);

    async init(): Promise<void> {
        const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
        sceneManager.setPostQuality('low');
        sceneManager.setPixelRatioCap(1.25);
        sceneManager.setLightingRig('none');
        sceneManager.init(canvas);
        sceneManager.setZoomLimits(ZOOM_MIN, ZOOM_MAX, ZOOM);
        sceneManager.renderer.info.autoReset = false;

        this.adSor();

        // DarkOrbit varlıkları yalnızca yerel; olmayan sessizce atlanır, her
        // görsel kendi yedeğine düşer. fitTo yedek kutuyu ölçmesin diye önceden.
        const doHazir = doYukle();
        await modelLibrary.preloadModels([
            DO_GEMI.avci, DO_GEMI.batik, DO_GEMI.istasyon,
            npcModeli(2), npcModeli(3), npcModeli(5),
            MODEL_PATHS.ships.phoenix, MODEL_PATHS.ships.titan, MODEL_PATHS.ships.spectre,
            MODEL_PATHS.motherships.mothership_1, MODEL_PATHS.structures.base,
        ]);
        await doHazir;
        sceneManager.applyAnisotropyToScene();

        this.fx = new EffectsManager(sceneManager.scene);
        this.fx.init();
        this.sahne = new Sahne(sceneManager.scene, this.fx, this.ist);
        this.sahne.init();

        const yon = new PencereYoneticisi();
        this.pen = new Pencereler({
            bag: this.bag, ist: this.ist, yon,
            niyet: (n) => this.niyet(n),
            bosluk: () => this.bosluk(),
            beceri: (i) => this.beceri(i),
            git: (x, z) => this.git(x, z, true),
            benimKonum: () => this.tahmin.durum(),
            olcum: () => {
                const i = sceneManager.renderer.info.render;
                return { fps: Math.round(this.fps), cagri: i.calls, ucgen: i.triangles };
            },
        });

        this.bag.onBag = () => { this.bootCiz(); if (this.bag.god) this.pen.godAc(); };
        this.bag.onDurum = (d) => {
            this.sahne.olaylar(d, this.bag.id);
            this.ist.durum(d);
            this.yazilar.olaylar(d, this.bag.id);
            this.tahmin.duzelt(d.g.find(x => x.id === this.bag.id));
            this.tSunucu = Math.abs(this.tSunucu - d.w.t) > 0.5 ? d.w.t : this.tSunucu + (d.w.t - this.tSunucu) * 0.1;
            if (this.boot.classList.contains('hidden') === false && this.bag.durum === 'acik') this.bootCiz();
        };
        this.bag.onSuru = (k) => this.ist.suruKaresi(k);
        this.bag.onBen = (b) => this.pen.benDegisti(b);
        this.bag.onHarita = () => this.pen.haritaDegisti();

        inputManager.init(canvas, sceneManager.camera);
        inputManager.setCursorCheckCallback((p) => (this.bag.d && this.sahne.dusmanBul(p.x, p.z, SECIM) !== null ? 'enemy' : null));
        this.girdi(yon);

        this.hazir = true;
        const ad = localStorage.getItem(AD);
        if (ad) this.bag.baglan(ad);
        this.bootCiz();
        this.son = performance.now();
        requestAnimationFrame(this.dongu);
    }

    // ---------------------------------------------------------------- açılış

    /** Ad yoksa sorulur; varsa doğrudan bağlanır (Ayarlar'dan değişir). */
    private adSor(): void {
        if (localStorage.getItem(AD)) return;
        this.boot.innerHTML = `ÇÖKÜŞ<small>PİLOT ADIN</small>
            <input maxlength="16" placeholder="ad" autofocus>
            <button class="dugme">Başla</button>`;
        const input = this.boot.querySelector('input')!;
        const basla = () => {
            const ad = input.value.trim();
            if (!ad) { input.focus(); return; }
            localStorage.setItem(AD, ad);
            if (this.hazir) this.bag.baglan(ad);
            this.bootCiz();
        };
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter') basla(); });
        this.boot.querySelector('button')!.addEventListener('click', basla);
    }

    private bootCiz(): void {
        const b = this.bag;
        if (!localStorage.getItem(AD)) return;   // ad soruluyor
        if (b.durum === 'acik' && b.d) { this.boot.classList.add('hidden'); return; }
        this.boot.classList.remove('hidden');
        if (!this.hazir) { this.boot.innerHTML = 'ÇÖKÜŞ<small>SİSTEM YÜKLENİYOR</small>'; return; }
        if (b.durum === 'reddedildi') {
            this.boot.innerHTML = `ÇÖKÜŞ<small>${b.red}</small><button class="dugme">Yeniden bağlan</button>`;
            this.boot.querySelector('button')!.addEventListener('click', () => b.baglan(b.ad));
            return;
        }
        this.boot.innerHTML = b.durum === 'kapali'
            ? `ÇÖKÜŞ<small>SUNUCU KAPALI</small><code>npm --prefix server run dev</code><small>ws://${location.hostname}:3003 · yeniden deneniyor…</small>`
            : 'ÇÖKÜŞ<small>SUNUCUYA BAĞLANILIYOR…</small>';
    }

    // ---------------------------------------------------------------- girdi

    private niyet(n: Niyet): void {
        this.bag.niyet(n);
    }

    /** Uçuş emri: yerelde hemen yürü, sunucuya en çok 20/sn gönder (son emir hep gider). */
    private git(x: number, z: number, isaret: boolean): void {
        if (!Number.isFinite(x) || !Number.isFinite(z)) return;
        // Motor yoksa hız 0 (v6): gemi gidemez; sürüklerken mesaj yağmasın.
        if (this.bag.ben?.yapi.hiz === 0) {
            const simdi = performance.now();
            if (simdi - this.sonMotorUyari > 2500) { this.sonMotorUyari = simdi; this.yazilar.mesaj('Motor takılı değil: gemi gidemez (G ile bir Motor tak)'); }
            return;
        }
        this.tahmin.git(x, z);
        if (isaret) this.sahne.isaret(x, z);
        this.bekleyenGit = { x, z };
        this.gitGonder(performance.now());
    }

    private gitGonder(simdi: number): void {
        if (!this.bekleyenGit || simdi - this.sonGit < 50) return;
        this.niyet({ t: 'git', x: Math.round(this.bekleyenGit.x), z: Math.round(this.bekleyenGit.z) });
        this.bekleyenGit = null;
        this.sonGit = simdi;
    }

    private girdi(yon: PencereYoneticisi): void {
        // Sol tık (DarkOrbit): düşmanın üstündeysen seç, boşluktaysan oraya git.
        // Seçmek ateş etmek değildir; BOŞLUK saldırır, tekrar BOŞLUK ateşi keser.
        eventBus.on<{ worldPosition: Vector3D }>(GameEvents.INPUT_CLICK, (e) => {
            const p = e.worldPosition;
            const id = this.sahne.dusmanBul(p.x, p.z, SECIM);
            this.secimTiki = id !== null;
            if (id !== null) this.niyet({ t: 'kilit', id });
            else this.git(p.x, p.z, true);
        });
        // Basılı tutup sürükleme = yürü. Ctrl+tık: saldırıyı bırak, oraya git (kilit kalır).
        eventBus.on<{ targetPosition: Vector3D; continuous?: boolean; ctrlKey?: boolean }>(GameEvents.PLAYER_MOVE, (e) => {
            if (e.continuous && this.secimTiki) {
                if (inputManager.isMouseButtonDown('left')) return;
                this.secimTiki = false;
            }
            if (e.ctrlKey && !e.continuous) this.niyet({ t: 'saldir', ac: false });
            this.git(e.targetPosition.x, e.targetPosition.z, !e.continuous);
        });
        eventBus.on<{ worldPosition: Vector3D }>(GameEvents.INPUT_RIGHT_CLICK, (e) => this.git(e.worldPosition.x, e.worldPosition.z, true));

        eventBus.on<{ key: string }>(GameEvents.INPUT_KEY_DOWN, (e) => {
            const k = e.key;
            if (k === ' ') this.bosluk();
            else if (BECERI_TUSU[k]) {
                // Gemi penceresinde parça tutarken R döndürür, ateş etmez.
                if (!(k === 'r' && this.pen.gemi.tutuyor())) this.beceri(BECERI_TUSU[k]);
            }
            else if (k === 'escape') this.niyet({ t: 'kilit', id: null });
            else if (k === 'j') this.sicra();
            else yon.tus(k);
        });
    }

    /** Boşluk: saldırı kapalıysa açar, açıksa keser (hedef seçili kalır). */
    bosluk(): void {
        const me = this.bag.d?.g.find(x => x.id === this.bag.id);
        if (!me || me.olu) return;
        if (me.k === null) { this.yazilar.mesaj('Önce bir düşman seç: üstüne tıkla'); return; }
        this.niyet({ t: 'saldir', ac: !me.s });
    }

    /** J (G2): hazırlanıyorsa keser; değilse rotada sıradaki sisteme sıçramaya hazırlanır. */
    private sicra(): void {
        const d = this.bag.d, me = d?.g.find(x => x.id === this.bag.id);
        if (!d?.gx || !me || me.olu) return;
        if (me.sj > 0) { this.niyet({ t: 'sicra', kod: null }); return; }
        const s = this.pen.galaksi.siradaki();
        if (s) this.niyet({ t: 'sicra', kod: s.kod });
        else this.yazilar.mesaj('Önce galaksi haritasından (H) bir hedef seç');
    }

    private yildizRengi(kod: string | null | undefined): number {
        if (kod && kod !== this.yildiz.kod) {
            const s = sistemBul(kod);
            this.yildiz = { kod, renk: YILDIZLAR.find(y => y.kind === s?.yildiz)?.renk ?? 0xffd48a };
        }
        return this.yildiz.renk;
    }

    /** Q-R. Basılı tutunca yeniden gönderilir (tekrar); ilk basışta ateşlemezse nedeni söylenir. */
    beceri(i: number, tekrar = false): void {
        this.sonBeceri[i] = performance.now();
        this.niyet({ t: 'beceri', i });
        const pid = this.bag.ben?.yapi.cubuk[i];
        const me = this.bag.d?.g.find(x => x.id === this.bag.id);
        if (tekrar || !pid || !me || me.olu || (me.cd[pid] ?? 0) > 0) return;
        // Sunucu ateşlediyse bekleme başlar; başlamadıysa hedef yok ya da menzil dışı.
        setTimeout(() => {
            const d = this.bag.d, son = d?.g.find(x => x.id === this.bag.id);
            if (!d || !son || son.olu || (son.cd[pid] ?? 0) > 0) return;
            this.yazilar.mesaj(son.sj > 0 ? 'Sıçrama hazırlanırken ateş edilmez'
                : d.gx && d.w.tur === 'istasyon' ? 'Handa ateş edilmez'
                : d.sf.d === 'hangar' || d.w.f === 'istasyon' ? 'Hangarda ve istasyonda ateş edilmez'
                : son.k === null ? 'Önce bir düşman seç: üstüne tıkla' : 'Hedef menzil dışında: yaklaş');
        }, 400);
    }

    // ---------------------------------------------------------------- döngü

    private dongu = (): void => {
        const simdi = performance.now();
        const dt = Math.min((simdi - this.son) / 1000, 0.1);
        this.son = simdi;
        if (dt > 0) this.fps += (1 / dt - this.fps) * 0.05;
        const r = sceneManager.renderer;

        const d = this.bag.d;
        if (d) {
            const benId = this.bag.id;
            this.tSunucu += dt;
            this.ist.ilerlet(dt);
            const me = d.g.find(x => x.id === benId);
            const bak = me && me.s && me.k !== null ? this.sahne.konum(me.k, d, benId) : null;
            this.tahmin.ilerlet(dt, bak);
            const ben = this.tahmin.durum();
            this.sahne.guncelle(d, benId, ben, dt, this.tSunucu);

            if (ben) this.odak.set(ben.x, 0, ben.z);
            else if (me) this.odak.set(me.x, 0, me.z);
            sceneManager.followTarget(this.odak);
            sceneManager.camera.updateMatrixWorld();
            this.yazilar.guncelle(d, benId, sceneManager.camera, this.sahne, this.ist, dt);
            this.fx.update(dt);

            // Q/W/E/R basılı tutulursa silah hazır oldukça yeniden ateşlenir.
            if (me && !me.olu) {
                for (const [t, i] of Object.entries(BECERI_TUSU)) {
                    if (inputManager.isKeyDown(t) && simdi - this.sonBeceri[i] > BECERI_TEKRAR && !(t === 'r' && this.pen.gemi.tutuyor())) this.beceri(i, true);
                }
            }
            this.gitGonder(simdi);

            if (simdi - this.sonArayuz > 66) { this.sonArayuz = simdi; this.pen.guncelle(); }
            if (simdi - this.sonMini > 100) { this.sonMini = simdi; this.pen.miniCiz(); }
            if (simdi - this.sonPing > 2000) { this.sonPing = simdi; this.bag.pingAt(); }

            // Sayaç çizimden hemen önce sıfırlanır: GOD ölçümü önceki karenin sayısını okur.
            r.info.reset();
            this.sahne.ciz(r, sceneManager.camera, this.odak);
            // Işık hızı: hazırlıkta yolculuğun hedefi gx.hd, yoldayken bulunduğum (varılacak) yer.
            const gx = d.gx;
            this.sicrama.guncelle(dt, me?.sj ?? 0, gx?.yd ?? 0, this.yildizRengi(gx && (gx.yd > 0 ? d.sf.dg : gx.hd)));
            this.sicrama.ciz(r);
        } else {
            r.autoClear = true;
            sceneManager.render();
        }
        requestAnimationFrame(this.dongu);
    };
}

const oyun = new Oyun();
oyun.init().catch((e) => {
    console.error(e);
    const b = document.getElementById('boot');
    if (b) b.innerHTML = `ÇÖKÜŞ<small>AÇILIŞ HATASI</small><code>${String(e?.message ?? e)}</code>`;
});
(window as unknown as { oyun: Oyun }).oyun = oyun;
