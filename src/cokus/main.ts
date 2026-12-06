// ================================================
// ÇÖKÜŞ — Faz 2: Meta
// Hangar → sefer → sonuç → hangar. Kalıcı Kovan (yara, modül, Derinlik)
// sunucuda data/crews/kovan.json'da (GDD §11, §17).
// ================================================

import { eventBus, GameEvents } from '../core/EventBus';
import { inputManager } from '../core/InputManager';
import { sceneManager } from '../rendering/SceneManager';
import { modelLibrary } from '../rendering/ModelLibrary';
import { EffectsManager } from '../rendering/EffectsManager';
import { MODEL_PATHS } from '../constants/models';
import { CokusNet } from './net';
import { CokusRenderer } from './render';
import { CokusHUD } from './hud';
import { Predictor } from './predict';
import { DO_GEMI, NPC_AILE, doYukle, npcModeli } from './do';
import { CIZGI } from './bodies';
import '../styles/cokus.css';

import { B } from '../../shared/sim/balance';
import type { Vector3D } from '../types';

// Serbest uçuşta kamera mevcut oyunla birebir aynı: 50-350, varsayılan 200.
const ZOOM_MIN = 50, ZOOM_MAX = 350, KAMERA_AVCI = 200;
// Dümen ayrı bir kamera: postun görüşüne geçiyorsun (GDD §6.1) ve Kovan
// 2.400 birim — serbest uçuş aralığına sığmaz.
const KAMERA_DUMEN = 700;


class Cokus {
    private net = new CokusNet();
    private predict = new Predictor();
    private renderer!: CokusRenderer;
    private fx!: EffectsManager;
    private hud = new CokusHUD();
    private lastTime = 0;
    private wasAtHelm = false;
    private boot: HTMLElement | null = null;
    /** Basılı BOŞLUK'un son saldırı niyeti (ms) — tekrarını seyreltir. */
    private sonSaldiri = 0;

    async init(): Promise<void> {
        const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
        if (!canvas) throw new Error('Canvas yok');

        // Post-processing zinciri (offscreen MSAA hedefi + bloom + SMAA) ve 2x
        // piksel oranı bu sahnede kazandırdığından çok pahalıya mal oluyordu.
        sceneManager.setPostQuality('low');
        sceneManager.setPixelRatioCap(1.25);
        // Sahneyi yıldız aydınlatır; hazır ışık takımı üstüne binince her şey
        // patlıyordu (CokusRenderer.buildSystem kendi takımını kuruyor).
        sceneManager.setLightingRig('none');
        sceneManager.init(canvas);
        // Varsayılan zoom sınırları (50-350) bu dünya ölçeği için çok dar.
        sceneManager.setZoomLimits(ZOOM_MIN, ZOOM_MAX, KAMERA_AVCI);
        this.cizgiler(localStorage.getItem('cokus.cizgi') !== '0');

        // DarkOrbit varlıkları (public/assets/do/, yalnızca yerel): bulunmayan
        // sessizce atlanır, her görsel kendi eski hâline düşer.
        const doHazir = doYukle();
        await modelLibrary.preloadModels([
            ...Object.values(DO_GEMI),
            ...NPC_AILE.map((_, i) => npcModeli(i + 1)),
            MODEL_PATHS.ships.phoenix,
            // Batık ve enkaz yatakları bu modelleri kullanıyor; önden
            // yüklenmezse fitTo yedek kutuyu ölçeklendirip model kayboluyordu.
            MODEL_PATHS.ships.titan,
            MODEL_PATHS.ships.spectre,
            MODEL_PATHS.motherships.mothership_1,
            MODEL_PATHS.structures.portal,
            MODEL_PATHS.structures.base,
            MODEL_PATHS.loot.bonus_box,
        ]);
        await doHazir;
        sceneManager.applyAnisotropyToScene();

        this.fx = new EffectsManager(sceneManager.scene);
        this.fx.init();

        this.renderer = new CokusRenderer(sceneManager.scene, this.fx);
        this.renderer.init();

        this.hud.init(
            (yildiz) => this.net.restart(yildiz),
            (v) => this.net.intent({ k: 'debug', ...v }),
            (i) => this.net.intent(i),
        );
        this.hud.setSmoother((k) => this.renderer.smoothed(k));
        this.hud.setKeys('SOL/SAĞ TIK: git · SOL TIK DÜŞMANA: seç · BOŞLUK (basılı): saldır · CTRL+SOL TIK: saldırıyı bırak · Q: roket · 1-4: cephane · C: konfig · V: formasyon · E: post / yarık · F: yağmala · L: çizgiler · TEKER: zoom');

        inputManager.init(canvas, sceneManager.camera);
        this.bindInput();

        this.boot = document.getElementById('boot');
        this.net.onStatus = () => this.showBoot();
        this.net.onSnap = () => {
            this.predict.reconcile(this.net.world!, this.net.myId);
            this.vurusları(this.net.world!);
        };
        this.net.connect();
        this.showBoot();

        this.lastTime = performance.now();
        this.loop();
    }

    /** Dünya gelmeden sahne çizilmez — yoksa boşlukta duran bir Kovan görünür. */
    private showBoot(): void {
        if (!this.boot) return;
        const down = this.net.status === 'down';
        this.boot.classList.toggle('hidden', this.net.status === 'connected' && !!this.net.world);
        this.boot.innerHTML = down
            ? `ÇÖKÜŞ<small>SUNUCU KAPALI</small>
               <code>cd server &amp;&amp; npm run dev</code>
               <small>ws://${location.hostname}:3002 · yeniden deneniyor…</small>`
            : `ÇÖKÜŞ<small>SUNUCUYA BAĞLANILIYOR…</small>`;
    }

    private bindInput(): void {
        // GDD §7: sağ tık ile hedefe hareket.
        eventBus.on<{ worldPosition: Vector3D }>(GameEvents.INPUT_RIGHT_CLICK, (e) => {
            this.move(e.worldPosition, true);
        });

        // Sol basılı tut = sürüklemeli hareket (mevcut InputManager davranışı).
        // Niyet KISITLANMADAN gönderilir: kısıtlarsak sürüklemenin son hedefi
        // sunucuya hiç ulaşmıyor, sunucu başka bir noktada duruyor ve aradaki
        // fark "kayma" olarak görünüyordu. InputManager zaten 20/sn üretiyor.
        //
        // CTRL + SOL TIK: saldırıyı ve kilidi bırakır, oraya gider (önceki oyun
        // ve DarkOrbit). Saldırıyı kesen TEK hareket bu.
        eventBus.on<{ targetPosition: Vector3D; continuous?: boolean; ctrlKey?: boolean }>(
            GameEvents.PLAYER_MOVE, (e) => {
                if (e.ctrlKey && !e.continuous) this.net.intent({ k: 'lock', id: null });
                this.move(e.targetPosition, !e.continuous);
            });

        // Sol tık (DarkOrbit): düşmanın üstündeysen seç, boşluktaysan oraya git.
        // Boşluğa tıklamak kilidi ve saldırıyı BIRAKMAZ — hareket ederken ateş
        // sürer; önceden her tık kilidi düşürüyordu.
        eventBus.on<{ worldPosition: Vector3D }>(GameEvents.INPUT_CLICK, (e) => {
            const me = this.net.me;
            if (!me) return;
            if (me.post?.startsWith('turret')) {
                this.net.intent({ k: 'fire', x: e.worldPosition.x, z: e.worldPosition.z });
                return;
            }
            const hedef = this.tiklananDusman(e.worldPosition);
            if (hedef) this.net.intent({ k: 'lock', id: hedef });
            else this.move(e.worldPosition, true);
        });

        eventBus.on<{ key: string }>(GameEvents.INPUT_KEY_DOWN, (e) => {
            if (e.key === 'e') this.net.intent({ k: 'dock' });
            else if (e.key === 'f') this.net.intent({ k: 'salvage' });
            // BOŞLUK: saldırıyı başlat. Kilitlemek ateş etmek değildir; bir kez
            // başlayınca hareket kesmez, yalnızca Ctrl+Sol tık bırakır. Menzil
            // dışına çıkınca kilit kalır, silah susar, geri girince kendi açar.
            else if (e.key === ' ') this.net.intent({ k: 'attack', on: true });
            // Q: kilitli hedefe roket (uzun menzil, uzun şarj).
            else if (e.key === 'q') this.net.intent({ k: 'rocket' });
            // Cephane tipi x1-x4 (§7): hasar çarpanı.
            else if (e.key >= '1' && e.key <= '4') this.net.intent({ k: 'ammo', n: Number(e.key) });
            // C: Yük ⇄ Kavga konfig (3 sn silah susar). V: sıradaki dron formasyonu.
            else if (e.key === 'c') this.net.intent({ k: 'konfig' });
            else if (e.key === 'v') this.net.intent({ k: 'formasyon' });
            else if (e.key === 'l') this.cizgiler(!sceneManager.camera.layers.isEnabled(CIZGI));
        });
    }

    /** L: yörünge, menzil, yağma halkaları aç/kapa. Çöküş çizgisi hep görünür. Tercih saklanır. */
    private cizgiler(acik: boolean): void {
        if (acik) sceneManager.camera.layers.enable(CIZGI);
        else sceneManager.camera.layers.disable(CIZGI);
        localStorage.setItem('cokus.cizgi', acik ? '1' : '0');
    }

    /**
     * Tıklanan noktaya en yakın düşman. Nişan alma yardımlı (§2.1: refleks
     * sınamıyoruz) — imlecin yakınındaki düşmanı kilitler, tam üstüne
     * basmak gerekmez.
     */
    private tiklananDusman(p: Vector3D): string | null {
        const w = this.net.world;
        const me = this.net.me;
        if (!w || !me) return null;
        const TOLERANS = 140;

        let en: string | null = null;
        let enD = TOLERANS;
        for (const f of Object.values(w.fighters)) {
            if (f.dead || f.faction === me.faction) continue;
            const d = Math.hypot(f.pos.x - p.x, f.pos.z - p.z);
            if (d < enD) { enD = d; en = f.id; }
        }
        for (const d of w.drones) {
            const dd = Math.hypot(d.pos.x - p.x, d.pos.z - p.z);
            if (dd < enD) { enD = dd; en = d.id; }
        }
        if (w.rival) {
            const d = Math.hypot(w.rival.ship.pos.x - p.x, w.rival.ship.pos.z - p.z);
            if (d < B.KOVAN_BOYU * 0.5) return 'rivalship';
        }
        return en;
    }

    /**
     * Sunucunun bu tick'te yazdığı vuruşlar: hasar sayısı + kıvılcım. `w.hits`
     * yalnızca bir tick yaşar, snapshot başına bir kez okunur.
     *
     * DarkOrbit gibi SALVO BAŞINA TEK SAYI: aynı tick'te aynı ateş edenden aynı
     * hedefe gelen ışınlar toplanır. İki ışın iki ayrı sayı basınca üst üste
     * biniyor, hiçbiri okunmuyordu.
     */
    private vurusları(w: NonNullable<typeof this.net.world>): void {
        const myId = this.net.myId;
        const me = w.fighters[myId];
        const goz = me ? me.pos : w.ship.pos;
        const toplam = new Map<string, { x: number; z: number; dmg: number; iska: boolean; hedef: string; kaynak: string; kalkan: boolean }>();
        for (const h of w.hits) {
            // Haritanın öbür ucundaki çatışma ekranı doldurmasın.
            if (Math.hypot(h.x - goz.x, h.z - goz.z) > 3000) continue;
            const k = `${h.hedef}|${h.kaynak}|${h.iska}`;
            const t = toplam.get(k);
            if (t) t.dmg += h.dmg;
            else toplam.set(k, { ...h });
        }
        let efekt = 0;
        for (const h of toplam.values()) {
            const tur = h.iska ? 'iska'
                : h.hedef === myId ? 'bana'
                : h.kaynak === myId ? 'ben'
                : 'diger';
            this.hud.hasar(h.x, h.z, h.iska ? 'ISKA' : h.dmg.toLocaleString('tr-TR'), tur);
            // Kalkan kubbesi / gövde sıçraması; salvo başına birkaç tanesi yeter.
            if (efekt++ < 6) this.renderer.vurus(w, h);
        }
    }

    private move(p: Vector3D, mark = false): void {
        if (!Number.isFinite(p.x) || !Number.isFinite(p.z)) return;
        if (mark) this.fx.showMoveIndicator(p);
        // Önce yerel tahmin: gemi tıklama karesinde dönmeye başlar.
        if (this.net.world) this.predict.intendMove(this.net.world, p.x, p.z);
        this.net.intent({ k: 'move', x: p.x, z: p.z });
    }

    private loop = (): void => {
        const now = performance.now();
        const dt = Math.min((now - this.lastTime) / 1000, 0.1);
        this.lastTime = now;

        const w = this.net.world;
        if (w) {
            if (this.boot && !this.boot.classList.contains('hidden')) this.showBoot();

            this.predict.step(w, dt);
            this.predict.apply(w, this.net.myId);

            // Sıra önemli: sahne yumuşatmayı bir kez ilerletir, kamera onu okur,
            // HUD etiketleri GÜNCEL kamerayla izdüşürülür. HUD kameradan önce
            // çalışırsa etiketler bir kare geriden gelir ve titrer.
            this.renderer.update(w, this.net.myId, dt);

            const me = w.fighters[this.net.myId];
            const focus = (me ? this.renderer.smoothed(`f${me.id}`) : null)
                ?? this.renderer.smoothed('ship');

            // Dümendeyken masayı yönetiyorsun — daha geniş gör (§18 "pasif değil,
            // stratejik koltuk"). Taret de: 1400 br menzilli topu ekrandaki hedefe
            // sıkıyorsun. Sadece koltuk değişince ayarla; arada teker oyuncunun.
            const atHelm = me?.post === 'helm' || !!me?.post?.startsWith('turret');
            if (atHelm !== this.wasAtHelm) {
                this.wasAtHelm = atHelm;
                if (atHelm) {
                    sceneManager.setZoomLimits(300, 1400, KAMERA_DUMEN);
                } else {
                    sceneManager.setZoomLimits(ZOOM_MIN, ZOOM_MAX, KAMERA_AVCI);
                }
            }
            if (focus) sceneManager.followTarget(focus);

            this.hud.update(w, this.net.myId);
            this.fx.update(dt);

            // BOŞLUK basılı tutuldukça saldırı açık kalır (oyuncu isteği): hedef
            // ölüp yenisi seçilince tekrar basmak gerekmez.
            if (me?.target && !me.firing && inputManager.isKeyDown(' ') && now - this.sonSaldiri > 150) {
                this.sonSaldiri = now;
                this.net.intent({ k: 'attack', on: true });
            }

            // Gök (gezegenler, yıldız) ayrı geçişte, gemilerin altında.
            if (focus) this.renderer.ciz(sceneManager.renderer, sceneManager.camera, focus);
            else sceneManager.render();
        } else {
            sceneManager.render();
        }

        requestAnimationFrame(this.loop);
    };
}

// Giriş dinamik import ile geliyor (src/oyun/giris.ts): DOMContentLoaded çoktan geçmiş olabilir.
const basla = () => {
    const game = new Cokus();
    game.init().catch(console.error);
    (window as any).cokus = game;
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', basla);
else basla();
