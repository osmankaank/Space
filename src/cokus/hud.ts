// Faz 0 HUD. GDD §14: her kritik bilgi sesli okunabilir olmalı —
// isimli, sayılı, 15+ saniye önceden uyaran.

import * as THREE from 'three';
import { sceneManager } from '../rendering/SceneManager';
import { B } from '../../shared/sim/balance';
import { gateEta, timeLeft } from '../../shared/sim/world';
import { salvageProgress } from '../../shared/sim/salvage';
import { menzilUzakligi } from '../../shared/sim/combat';
import { KAYNAK_ADI, arketip, holdTotal, type Kaynak } from '../../shared/sim/archetypes';
import { YILDIZLAR } from '../../shared/sim/system';
import { PostPanel } from './postpanel';
import { Hangar, rutbe } from './hangar';
import { npcAilesi } from './do';
import { DERINLIK_ADI, YARALAR } from '../../shared/sim/meta';
import { KONFIGLER, formasyon, kargoKapasitesi } from '../../shared/sim/fighter';
import { DEGISTIRICILER, DEGISTIRICI_SIRA, SOZLESMELER, iyonDurumu, sozlesmeDurumu } from '../../shared/sim/sefer';
import { goruluyor, tarayiciMenzili } from '../../shared/sim/posts';
import { gateTarget } from '../../shared/sim/gate';
import type { Intent, TanriIslem } from '../../shared/sim/types';
import type { Fighter, World } from '../../shared/sim/types';

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** render.ts'teki CEPHANE_RENK ile aynı sıra — x1 turuncu … x4 mor. */
const CEPHANE_CSS = ['#5dff7a', '#4aa8ff', '#c36bff', '#ffb13d'];

const POST_ADI: Record<string, string> = {
    helm: 'DÜMEN',
    turret_p: 'İSKELE TARETİ',
    turret_s: 'SANCAK TARETİ',
    reactor: 'REAKTÖR',
    scanner: 'TARAYICI',
    refinery: 'RAFİNERİ',
};

export class CokusHUD {
    private root!: HTMLElement;
    private el: Record<string, HTMLElement> = {};
    private onRestart: (yildiz?: string) => void = () => {};
    private onDebug: (v: { avci?: number; kovan?: number; olumsuz?: boolean }) => void = () => {};
    /** Son bilinen ölümsüzlük durumu — düğme onu tersine çevirir. */
    private olumsuz = false;
    /** Uçuşan hasar sayıları (DarkOrbit'in imza görseli). */
    private hits: { el: HTMLElement; x: number; z: number; t0: number }[] = [];
    /** Gemi adları (DarkOrbit: her geminin altında adı, seçilinin barları). */
    private etiketler = new Map<string, HTMLElement>();
    private onIntent: (i: Intent) => void = () => {};
    private postPanel = new PostPanel();
    private hangar = new Hangar();
    private radar!: CanvasRenderingContext2D;
    /** God panelinin DERİNLİK ± düğmeleri için son bilinen kayıt Derinliği. */
    private derinlik = 1;
    /** Son yazılan değerler — DOM'a yalnızca değişen şey yazılır. */
    private cache = new Map<string, string>();
    private lastSlow = 0;
    /**
     * Etiketler dünya konumundan izdüşürülüyor. Kovan ham 20 Hz konumundan
     * okunursa gövde yumuşak akarken etiketi titriyor — renderer'ın kullandığı
     * yumuşatılmış konumun aynısı okunmalı.
     */
    private smoother: ((key: string) => { x: number; z: number } | null) | null = null;

    setSmoother(fn: (key: string) => { x: number; z: number } | null): void {
        this.smoother = fn;
    }

    /** DOM yazımı pahalı; 60 fps'te her kareyi yeniden yazmak oyunu kasıyordu. */
    private txt(key: string, el: HTMLElement, value: string): void {
        if (this.cache.get(key) === value) return;
        this.cache.set(key, value);
        el.textContent = value;
    }

    private css(key: string, el: HTMLElement, prop: string, value: string): void {
        if (this.cache.get(key) === value) return;
        this.cache.set(key, value);
        el.style.setProperty(prop, value);
    }

    private cls(key: string, el: HTMLElement, name: string, on: boolean): void {
        const v = on ? '1' : '0';
        if (this.cache.get(key) === v) return;
        this.cache.set(key, v);
        el.classList.toggle(name, on);
    }

    init(
        onRestart: (yildiz?: string) => void,
        onDebug: (v: { avci?: number; kovan?: number; olumsuz?: boolean }) => void,
        onIntent: (i: Intent) => void,
    ): void {
        this.onRestart = onRestart;
        this.onDebug = onDebug;
        this.onIntent = onIntent;

        this.root = document.createElement('div');
        this.root.id = 'cokus-hud';
        this.root.innerHTML = `
          <div class="ck-top">
            <div class="ck-card">
              <div class="ck-label" data-e="sysName">SEFER</div>
              <div class="ck-big" data-e="time">--:--</div>
              <div class="ck-mods" data-e="mods"></div>
            </div>
            <div class="ck-card ck-collapse" data-e="collapseCard">
              <div class="ck-label">ÇÖKÜŞ</div>
              <div class="ck-big" data-e="collapse">—</div>
            </div>
            <div class="ck-card ck-gate" data-e="gateCard">
              <div class="ck-label">KAPI</div>
              <div class="ck-big" data-e="gate">—</div>
              <div class="ck-bar"><i data-e="gateBar"></i></div>
              <div class="ck-rakip hidden" data-e="rivalGate"></div>
            </div>
          </div>

          <div class="ck-left">
            <div class="ck-card">
              <div class="ck-label">KOVAN GÖVDE</div>
              <div class="ck-bar ck-hull"><i data-e="hullBar"></i></div>
              <div class="ck-val" data-e="hull">100%</div>
              <div class="ck-enkaz hidden" data-e="enkaz"></div>
              <div class="ck-breach" data-e="breach"></div>
            </div>
            <div class="ck-card">
              <div class="ck-label">AMBAR</div>
              <div class="ck-big ck-gold" data-e="hold">0</div>
              <div class="ck-hold" data-e="holdBreak"></div>
            </div>
            <div class="ck-card ck-soz hidden" data-e="soz"></div>
          </div>

          <div class="ck-markers">
            <div class="ck-marker hidden" data-e="marker"><b data-e="mAd"></b><i data-e="mUz"></i><s data-e="mOk"></s></div>
          </div>
          <div class="ck-labels" data-e="labels"></div>
          <div class="ck-hits" data-e="hits"></div>

          <div class="ck-radar">
            <canvas data-e="radar" width="200" height="200"></canvas>
          </div>

          <div class="ck-log" data-e="log"></div>

          <div class="ck-bottom">
            <div class="ck-card ck-post" data-e="postCard">
              <div class="ck-label">POST</div>
              <div class="ck-big" data-e="post">SERBEST AVCI</div>
            </div>
            <div class="ck-card">
              <div class="ck-label">KARGO</div>
              <div class="ck-big" data-e="cargo">0 / 6</div>
              <div class="ck-bar ck-salvage"><i data-e="salvageBar"></i></div>
            </div>
            <div class="ck-card ck-me">
              <div class="ck-label">AVCI</div>
              <div class="ck-bar ck-shield"><i data-e="shBar"></i></div>
              <div class="ck-bar ck-hp"><i data-e="hpBar"></i></div>
              <div class="ck-val"><span class="ck-ammo" data-e="ammo">x1</span>
                <em data-e="rocket">ROKET HAZIR</em></div>
              <div class="ck-val ck-konfig" data-e="konfig"></div>
            </div>
            <div class="ck-card ck-target hidden" data-e="targetCard">
              <div class="ck-label">HEDEF <em data-e="fireState">SEÇİLİ</em></div>
              <div class="ck-big" data-e="lock">—</div>
              <div class="ck-bar ck-shield"><i data-e="tShBar"></i></div>
              <div class="ck-bar ck-hp"><i data-e="tHpBar"></i></div>
              <div class="ck-val ck-range" data-e="range">0 br</div>
            </div>
            <div class="ck-keys" data-e="keys"></div>
          </div>

          <div class="ck-debug" data-e="god">
            <button class="ck-god-bas" data-e="godBas">GOD MODE</button>
            <div class="ck-god-govde">
              <div class="ck-label">HIZ</div>
              <div><span>AVCI</span><i data-e="dbgA">×1</i>
                <button data-dbg="a1">1</button><button data-dbg="a3">3</button>
                <button data-dbg="a6">6</button><button data-dbg="a12">12</button></div>
              <div><span>KOVAN</span><i data-e="dbgK">×1</i>
                <button data-dbg="k1">1</button><button data-dbg="k3">3</button>
                <button data-dbg="k6">6</button><button data-dbg="k12">12</button></div>
              <div><span>ÖLÜMSÜZ</span><i data-e="dbgO">KAPALI</i>
                <button data-e="olumsuz">AÇ / KAPAT</button></div>
              <div class="ck-label">KAYIT · HANGARDA DA</div>
              <div class="ck-god">
                <button data-god="kaynak:100">+100 HER KAYNAK</button><button data-god="kaynak:1000">+1000</button>
                <button data-god="derinlik:-1">DERİNLİK −</button><button data-god="derinlik:1">DERİNLİK +</button>
                <button data-god="moduller">TÜM MODÜLLER</button><button data-god="yaraEkle">YARA EKLE</button>
                <button data-god="yaraSil">YARALARI SİL</button>
                <button data-god="sifirla" class="tehlike">İLERLEMEYİ SIFIRLA</button>
              </div>
              <div class="ck-label">DEĞİŞTİRİCİ · YALNIZ HANGARDA</div>
              <div class="ck-god" data-e="godMod">${DEGISTIRICI_SIRA.map((d, i) =>
                  `<button data-god="degistirici:${i}">${DEGISTIRICILER[d].ad.toLocaleUpperCase('tr-TR')}</button>`).join('')}</div>
              <div class="ck-label">SEFER</div>
              <div class="ck-god" data-e="godSefer">
                <button data-god="zaman:30">+30 SN</button><button data-god="zaman:120">+2 DK</button>
                <button data-god="kapi">KAPIYI AÇ</button><button data-god="sicra">SIÇRA (KAZAN)</button>
                <button data-god="kaybet">KAYBET</button><button data-god="enkaz">ENKAZ MODU</button>
                <button data-god="onar">TAM ONAR</button><button data-god="ambar:50">AMBAR +50</button>
                <button data-god="kargo">KARGO DOLDUR</button><button data-god="sarj">ŞARJLAR SIFIR</button>
                <button data-god="dronlar">DRONLARI SİL</button><button data-god="rakip">RAKİBİ BATIR</button>
              </div>
              <div class="ck-label">YENİ SEFER — YILDIZ</div>
              <div class="ck-stars" data-e="stars"></div>
            </div>
          </div>

          <div class="ck-result hidden" data-e="result">
            <h1 data-e="resultTitle">SEFER BİTTİ</h1>
            <div class="ck-score"><span data-e="resultUnits">0</span><small>BİRİM KALICI OLDU</small></div>
            <div class="ck-hold ck-hold-big" data-e="resultBreak"></div>
            <div class="ck-r-derinlik" data-e="resultDepth"></div>
            <div class="ck-r-bonus" data-e="resultBonus"></div>
            <div class="ck-r-yara" data-e="resultScars"></div>
            <p data-e="resultNote"></p>
            <button data-e="again">HANGARA DÖN</button>
          </div>
        `;
        document.body.appendChild(this.root);

        for (const node of Array.from(this.root.querySelectorAll<HTMLElement>('[data-e]'))) {
            this.el[node.dataset.e!] = node;
        }

        this.el.again.addEventListener('click', () => this.onRestart());
        this.el.olumsuz.addEventListener('click', () => this.onDebug({ olumsuz: !this.olumsuz }));

        for (const b of Array.from(this.root.querySelectorAll<HTMLButtonElement>('[data-dbg]'))) {
            b.addEventListener('click', () => {
                const kod = b.dataset.dbg!;
                const n = parseFloat(kod.slice(1));
                this.onDebug(kod[0] === 'a' ? { avci: n } : { kovan: n });
            });
        }
        this.radar = (this.el.radar as HTMLCanvasElement).getContext('2d')!;

        // Test: merkezdeki yıldızı seçip yeni sefer başlat.
        this.el.stars.innerHTML = [{ kind: '', ad: 'Rastgele' }, ...YILDIZLAR]
            .map(y => `<button data-star="${y.kind}">${y.ad}</button>`).join('');
        this.el.stars.addEventListener('click', (e) => {
            const b = (e.target as HTMLElement).closest<HTMLElement>('[data-star]');
            if (b) this.onRestart(b.dataset.star || undefined);
        });

        // GOD MODE: başlık açar/kapar (tercih saklanır); her düğme bir god niyeti.
        const godAcik = (on: boolean) => {
            this.el.god.classList.toggle('acik', on);
            localStorage.setItem('cokus.god', on ? '1' : '');
        };
        godAcik(!!localStorage.getItem('cokus.god'));
        this.el.godBas.addEventListener('click', () => godAcik(!this.el.god.classList.contains('acik')));
        this.el.god.addEventListener('click', (e) => {
            const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-god]');
            if (!b) return;
            const [islem, sayi] = b.dataset.god!.split(':') as [TanriIslem, string?];
            let n = sayi === undefined ? undefined : Number(sayi);
            if (islem === 'derinlik') n = this.derinlik + (n ?? 0);
            if (islem === 'sifirla') {
                // İki tık: yanlışlıkla silinmesin (tarayıcı diyaloğu yerine).
                if (!b.classList.contains('onay')) {
                    b.classList.add('onay');
                    b.textContent = 'EMİN MİSİN? TEKRAR BAS';
                    setTimeout(() => { b.classList.remove('onay'); b.textContent = 'İLERLEMEYİ SIFIRLA'; }, 3000);
                    return;
                }
                this.onIntent({ k: 'god', islem });
                this.onRestart();   // yeni kayıtla hangara dön
                return;
            }
            this.onIntent({ k: 'god', islem, n });
        });

        // HUD düğmeleri odak almasın: odaktaki düğmeye BOŞLUK basmak ateş
        // etmek yerine onu tıklıyordu.
        this.root.addEventListener('mousedown', (e) => {
            if ((e.target as HTMLElement).closest('button')) e.preventDefault();
        });

        this.postPanel.init(this.root, (i) => this.onIntent(i));
        this.hangar.init(this.root, (i) => this.onIntent(i));
    }

    setKeys(text: string): void {
        this.el.keys.textContent = text;
    }

    /**
     * Hedef paneli (§14: her kritik bilgi isimli ve sayılı). Menzil savaşının
     * arayüzü burası: kime, ne kadar uzaktan, menzil içinde mi.
     */
    private drawTarget(w: World, me: Fighter): void {
        const id = me.target;
        const hedef = !id ? null
            : id === 'rivalship' && w.rival
                ? { ad: `${w.rival.ad} KOVAN`, pos: w.rival.ship.pos,
                    hull: w.rival.ship.hull / w.rival.ship.maxHull, shield: 0 }
            : w.fighters[id] && !w.fighters[id].dead
                ? { ad: w.fighters[id].name, pos: w.fighters[id].pos,
                    hull: w.fighters[id].hull / w.fighters[id].maxHull,
                    shield: w.fighters[id].shield / w.fighters[id].maxShield }
            : (() => {
                const d = w.drones.find(x => x.id === id);
                return d ? { ad: npcAilesi(w.derinlik), pos: d.pos, hull: d.hull / d.maxHull, shield: 0 } : null;
            })();

        this.cls('tgtHidden', this.el.targetCard, 'hidden', !hedef);
        if (!hedef) return;

        const d = Math.round(menzilUzakligi(me.pos, id!, hedef.pos));
        const menzilde = d <= B.AVCI_MENZIL;
        this.txt('lock', this.el.lock, hedef.ad.toUpperCase());
        this.css('tShBar', this.el.tShBar, 'width', `${(hedef.shield * 100).toFixed(0)}%`);
        this.css('tHpBar', this.el.tHpBar, 'width', `${(hedef.hull * 100).toFixed(0)}%`);
        this.txt('range', this.el.range, `${d} br / ${B.AVCI_MENZIL} br`);
        this.cls('rangeOut', this.el.range, 'out', !menzilde);
        this.txt('fireState', this.el.fireState,
            !me.firing ? 'SEÇİLİ' : menzilde ? 'ATEŞ' : 'MENZİL DIŞI');
        this.cls('fsOn', this.el.fireState, 'on', me.firing && menzilde);
        this.cls('fsWarn', this.el.fireState, 'warn', me.firing && !menzilde);
    }

    /**
     * Hasar sayısı (DarkOrbit imzası). `tur`: ben = benim vuruşum (beyaz),
     * bana = beni vurdular (kırmızı), diger = başkalarının kavgası (sönük),
     * iska = ıskaladı.
     */
    hasar(x: number, z: number, metin: string, tur: 'ben' | 'bana' | 'diger' | 'iska'): void {
        // Tavana vurunca EN ESKİSİ düşer; yoksa yeni vuruş hiç görünmez.
        if (this.hits.length >= 30) this.hits.shift()!.el.remove();
        const el = document.createElement('div');
        el.className = `ck-hit ${tur}`;
        el.textContent = metin;
        this.el.hits.appendChild(el);
        this.hits.push({ el, x, z, t0: performance.now() });
    }

    /**
     * DarkOrbit gibi: sayı vurulduğu yerde belirir, kısa bir sıçramayla biraz
     * yükselip DURUR, yerinde çok hafif büyüyerek okunur, sonra söner. Önceki
     * sürüm 0.9 sn boyunca 110 birim tırmanıyordu — hiç durmadığı için
     * okunmuyordu.
     */
    private drawHits(): void {
        if (!this.hits.length) return;
        const OMUR = 1300;
        const now = performance.now();
        const v = new THREE.Vector3();
        const W = window.innerWidth, H = window.innerHeight;
        for (let i = this.hits.length - 1; i >= 0; i--) {
            const h = this.hits[i];
            const yas = (now - h.t0) / OMUR;
            if (yas >= 1) { h.el.remove(); this.hits.splice(i, 1); continue; }
            v.set(h.x, 40, h.z).project(sceneManager.camera);
            if (v.z > 1) { h.el.style.opacity = '0'; continue; }
            // Yükselme: ilk %45'te 40 px, ease-out; sonra yerinde.
            const t = Math.min(1, yas / 0.45);
            const yuksel = 40 * (1 - (1 - t) * (1 - t) * (1 - t));
            // Belirirken küçük bir "pop", sonra çok yavaş büyüme.
            const olcek = yas < 0.08 ? 0.7 + (yas / 0.08) * 0.42
                : yas < 0.2 ? 1.12 - ((yas - 0.08) / 0.12) * 0.12
                : 1 + (yas - 0.2) * 0.1;
            const x = (v.x * 0.5 + 0.5) * W;
            const y = (-v.y * 0.5 + 0.5) * H - yuksel;
            h.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%) scale(${olcek.toFixed(3)})`;
            h.el.style.opacity = yas < 0.62 ? '1' : String(1 - (yas - 0.62) / 0.38);
        }
    }

    /**
     * Gemi adları: DarkOrbit'te her geminin altında adı yazar, seçili hedefin
     * altında kalkan ve can çubukları. Kovan'ların adı zaten yön oklarında.
     */
    private drawLabels(w: World, myId: string): void {
        const me = w.fighters[myId];
        const hedefId = me?.target ?? null;
        const v = new THREE.Vector3();
        const W = window.innerWidth, H = window.innerHeight;
        const gorulen = new Set<string>();

        const liste: { id: string; ad: string; tur: string; pos: { x: number; z: number };
            sh: number; hp: number }[] = [];
        for (const f of Object.values(w.fighters)) {
            if (f.dead || f.post) continue;
            liste.push({
                id: f.id, ad: f.name,
                tur: f.id === myId ? 'ben' : f.faction === 'crew' ? 'dost' : 'dusman',
                pos: this.smoother?.(`f${f.id}`) ?? f.pos,
                sh: f.shield / f.maxShield, hp: f.hull / f.maxHull,
            });
        }
        for (const d of w.drones) {
            liste.push({
                // DarkOrbit NPC etiketi: -=[ Lordakia ]=-
                id: d.id, ad: `-=[ ${npcAilesi(w.derinlik)} ]=-`, tur: 'dron',
                pos: this.smoother?.(`d${d.id}`) ?? d.pos, sh: 0, hp: d.hull / d.maxHull,
            });
        }

        for (const e of liste) {
            v.set(e.pos.x, 0, e.pos.z).project(sceneManager.camera);
            const x = (v.x * 0.5 + 0.5) * W;
            const y = (-v.y * 0.5 + 0.5) * H;
            if (v.z > 1 || x < -80 || x > W + 80 || y < -40 || y > H + 60) continue;
            gorulen.add(e.id);

            let el = this.etiketler.get(e.id);
            if (!el) {
                el = document.createElement('div');
                this.el.labels.appendChild(el);
                this.etiketler.set(e.id, el);
            }
            const secili = e.id === hedefId;
            const cls = `ck-label-ship ${e.tur}${secili ? ' secili' : ''}`;
            if (el.className !== cls) el.className = cls;
            const html = `<b>${e.ad}</b>` + (secili
                ? `<i class="sh"><u style="width:${(e.sh * 100).toFixed(0)}%"></u></i>`
                  + `<i class="hp"><u style="width:${(e.hp * 100).toFixed(0)}%"></u></i>`
                : '');
            if (this.cache.get(`lb${e.id}`) !== html) { this.cache.set(`lb${e.id}`, html); el.innerHTML = html; }
            // Adı geminin ALTINA yaz (DarkOrbit), gövdeyi kapatmasın.
            el.style.transform = `translate(${x.toFixed(1)}px, ${(y + 26).toFixed(1)}px) translate(-50%, 0)`;
        }

        for (const [id, el] of this.etiketler) {
            if (gorulen.has(id)) continue;
            el.remove();
            this.etiketler.delete(id);
            this.cache.delete(`lb${id}`);
        }
    }

    /**
     * TEK hedef işareti (oyuncu isteği): yalnızca EN YAKIN hedef — yağması
     * kalan yatak ya da açık Kapı — adı, mesafesi ve ona dönen okla. Ekrandaysa
     * üstünde durup aşağı, dışındaysa kenarda ona doğru bakar. Kovan ve rakip
     * radarda; ekran etiket çöplüğüne dönmesin.
     */
    private drawMarkers(w: World, myId: string): void {
        const me = w.fighters[myId];
        const from = me ? me.pos : w.ship.pos;
        const uz = (p: { x: number; z: number }) => Math.hypot(p.x - from.x, p.z - from.z);

        const adaylar = w.beds
            .filter(b => !b.lost && b.remaining > 0)
            .map(b => ({
                ad: b.name.toUpperCase(),
                renk: '#' + arketip(b.kind).renk.toString(16).padStart(6, '0'),
                pos: this.smoother?.(`b${b.id}`) ?? b.pos,
            }));
        if (w.gate.open) adaylar.push({ ad: 'KAPI', renk: '#4fc3f7', pos: w.gate.pos });
        const h = w.phase === 'running' ? adaylar.sort((a, b) => uz(a.pos) - uz(b.pos))[0] : undefined;

        const el = this.el.marker;
        this.cls('mHidden', el, 'hidden', !h);
        if (!h) return;

        const W = window.innerWidth, H = window.innerHeight;
        // HUD mobilyasına girmesin: solda gövde/ambar, sağ üstte radar,
        // üstte sefer kartları, altta post/kargo.
        const padSol = 240, padSag = 250, padUst = 120, padAlt = 130;
        const v = new THREE.Vector3(h.pos.x, 0, h.pos.z).project(sceneManager.camera);
        const arkada = v.z > 1;
        let x = (v.x * 0.5 + 0.5) * W;
        let y = (-v.y * 0.5 + 0.5) * H;
        if (arkada) { x = W - x; y = H - y; }

        const disarida = arkada || x < padSol || x > W - padSag || y < padUst || y > H - padAlt;
        let aci = 90;   // ekrandaysa ok aşağı, hedefin üstünde durur
        if (disarida) {
            // Ekran merkezinden hedefe ışın, kenar kutusunda kırpılır; ok o yöne bakar.
            const dx = x - W / 2, dy = y - H / 2;
            const limX = dx < 0 ? W / 2 - padSol : W / 2 - padSag;
            const limY = dy < 0 ? H / 2 - padUst : H / 2 - padAlt;
            const k = Math.min(limX / Math.abs(dx || 1e-6), limY / Math.abs(dy || 1e-6));
            x = W / 2 + dx * k;
            y = H / 2 + dy * k;
            aci = Math.atan2(dy, dx) * 180 / Math.PI;
        } else {
            y -= 70;   // etiketi nesnenin üstüne al, üstünü kapatma
        }

        this.cls('mOff', el, 'off', disarida);
        this.css('mC', el, '--c', h.renk);
        this.css('mA', el, '--a', `${aci.toFixed(0)}deg`);
        this.txt('mAd', this.el.mAd, h.ad);
        this.txt('mUz', this.el.mUz, `${Math.round(uz(h.pos) / 10) * 10} br`);
        el.style.transform = `translate(-50%,-50%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    }

    /** Tüm sistemi tek bakışta gösteren radar: Çöküş halkası, Kapı, yatak, Kovan, avcılar. */
    private drawRadar(w: World, myId: string): void {
        const g = this.radar;
        const S = 200, C = S / 2;
        const R = B.SISTEM_YARICAPI;
        const k = (C - 6) / R;
        const px = (x: number) => C + x * k;
        const pz = (z: number) => C + z * k;

        g.clearRect(0, 0, S, S);

        g.beginPath(); g.arc(C, C, C - 3, 0, 7); 
        g.fillStyle = 'rgba(8,12,22,.72)'; g.fill();
        g.strokeStyle = 'rgba(120,160,220,.25)'; g.lineWidth = 1; g.stroke();

        // Çöküş cephesi: içi güvenli, dışı ölüm.
        g.save();
        g.beginPath(); g.arc(C, C, C - 3, 0, 7); g.clip();
        g.fillStyle = 'rgba(123,59,214,.30)';
        g.fillRect(0, 0, S, S);
        g.globalCompositeOperation = 'destination-out';
        g.beginPath(); g.arc(C, C, Math.max(2, w.collapse.radius * k), 0, 7); g.fill();
        g.globalCompositeOperation = 'source-over';
        g.strokeStyle = w.collapse.warning >= 0 ? '#ff5d6c' : '#c06bff';
        g.lineWidth = 1.5;
        g.beginPath(); g.arc(C, C, Math.max(2, w.collapse.radius * k), 0, 7); g.stroke();
        g.restore();

        // Yıldız + koronası
        g.fillStyle = w.star.kind === 'karadelik' ? '#000000'
            : '#' + w.star.renk.toString(16).padStart(6, '0');
        g.beginPath(); g.arc(px(w.star.pos.x), pz(w.star.pos.z), Math.max(2, w.star.radius * k), 0, 7); g.fill();
        g.strokeStyle = 'rgba(255,93,108,.45)'; g.lineWidth = 1;
        g.beginPath(); g.arc(px(w.star.pos.x), pz(w.star.pos.z), Math.max(3, w.star.heatRadius * k), 0, 7); g.stroke();

        // Gezegen yörüngeleri ve gezegenler
        for (const p of w.planets) {
            g.strokeStyle = 'rgba(120,150,190,.16)';
            g.lineWidth = 1;
            g.beginPath(); g.arc(px(w.star.pos.x), pz(w.star.pos.z), p.orbit.radius * k, 0, 7); g.stroke();
            g.fillStyle = '#' + p.renk.toString(16).padStart(6, '0');
            g.beginPath(); g.arc(px(p.pos.x), pz(p.pos.z), Math.max(2, p.radius * k), 0, 7); g.fill();
        }

        // Enkaz Tarlası kayaları (§13.2) — haritanın sabit parçası, hep görünür.
        g.fillStyle = 'rgba(160,150,138,.6)';
        for (const kaya of w.kayalar) {
            g.beginPath(); g.arc(px(kaya.pos.x), pz(kaya.pos.z), Math.max(1, kaya.r * k), 0, 7); g.fill();
        }

        // Tarayıcı menzili (§6.1): düşman teması yalnızca bunun ve avcılarımızın
        // göz menzilinin içinde görünür. Nebula bunu −%60 daraltır.
        g.strokeStyle = 'rgba(192,107,255,.35)';
        g.setLineDash([3, 3]);
        g.beginPath(); g.arc(px(w.ship.pos.x), pz(w.ship.pos.z), tarayiciMenzili(w) * k, 0, 7); g.stroke();
        g.setLineDash([]);

        // Kapı
        g.strokeStyle = w.gate.open ? '#4fc3f7' : 'rgba(79,195,247,.3)';
        g.lineWidth = w.gate.open ? 2 : 1;
        g.beginPath(); g.arc(px(w.gate.pos.x), pz(w.gate.pos.z), Math.max(3, w.gate.radius * k), 0, 7); g.stroke();

        // Yataklar: arketip rengi, tükenmiş sönük, yutulmuş çarpı,
        // tehlikeli olan halkalı (§8.1 — rakip tarayıcısında parlar).
        for (const b of w.beds) {
            const x = px(b.pos.x), z = pz(b.pos.z);
            const renk = '#' + arketip(b.kind).renk.toString(16).padStart(6, '0');
            if (b.lost) {
                g.strokeStyle = 'rgba(120,130,150,.5)'; g.lineWidth = 1;
                g.beginPath();
                g.moveTo(x - 3, z - 3); g.lineTo(x + 3, z + 3);
                g.moveTo(x + 3, z - 3); g.lineTo(x - 3, z + 3);
                g.stroke();
                continue;
            }
            g.globalAlpha = b.remaining > 0 ? 1 : 0.3;
            g.fillStyle = renk;
            g.fillRect(x - 3, z - 3, 6, 6);
            g.globalAlpha = 1;
            if (b.danger > B.TEHLIKE_ESIGI) {
                g.strokeStyle = '#ff5d6c';
                g.lineWidth = 1.5;
                g.beginPath(); g.arc(x, z, 6 + (b.danger - B.TEHLIKE_ESIGI) / 12, 0, 7); g.stroke();
            }
        }

        // Düşen konteynerler
        g.fillStyle = 'rgba(255,200,87,.75)';
        for (const c of w.containers) { g.beginPath(); g.arc(px(c.pos.x), pz(c.pos.z), 1.6, 0, 7); g.fill(); }

        // Savunma dronları
        g.fillStyle = '#ffb04a';
        for (const d of w.drones) {
            if (!goruluyor(w, d.pos)) continue;
            g.beginPath(); g.arc(px(d.pos.x), pz(d.pos.z), 1.6, 0, 7); g.fill();
        }

        // Avcılar — rakip kırmızı
        for (const f of Object.values(w.fighters)) {
            if (f.dead || (f.faction !== 'crew' && !goruluyor(w, f.pos))) continue;
            g.fillStyle = f.id === myId ? '#ffffff'
                : f.faction === 'rival' ? '#ff5d6c' : '#8fd4ff';
            g.beginPath(); g.arc(px(f.pos.x), pz(f.pos.z), f.id === myId ? 2.6 : 2, 0, 7); g.fill();
        }

        // Rakip Kovan
        if (w.rival && goruluyor(w, w.rival.ship.pos)) {
            const rx = px(w.rival.ship.pos.x), rz = pz(w.rival.ship.pos.z);
            g.save();
            g.translate(rx, rz);
            g.rotate(-w.rival.ship.heading);
            g.fillStyle = '#ff5d6c';
            g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 5); g.lineTo(0, 2); g.lineTo(-5, 5); g.closePath(); g.fill();
            g.restore();
        }

        // Kovan — burnu nereye bakıyor belli olsun
        const sx = px(w.ship.pos.x), sz = pz(w.ship.pos.z);
        g.save();
        g.translate(sx, sz);
        g.rotate(-w.ship.heading);
        g.fillStyle = '#35d6a0';
        g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 5); g.lineTo(0, 2); g.lineTo(-5, 5); g.closePath(); g.fill();
        g.restore();
    }

    update(w: World, myId: string): void {
        const me = w.fighters[myId];

        this.txt('time', this.el.time, mmss(timeLeft(w)));
        this.txt('sysName', this.el.sysName, `${w.star.ad.toUpperCase()} · DERİNLİK ${DERINLIK_ADI[w.derinlik - 1]}`);

        // --- Sistem değiştiricileri (§13.2) + İyon Fırtınası saati ---
        const iyon = w.phase === 'running' ? iyonDurumu(w) : null;
        const mods = w.degistirici.map(d => {
            if (d === 'iyon' && iyon?.aktif) return `<b class="alarm">İYON FIRTINASI ${Math.ceil(iyon.kalan)} SN</b>`;
            if (d === 'iyon' && iyon && iyon.kalan <= B.IYON_UYARISI) return `<b class="uyari">İYON ${Math.ceil(iyon.kalan)} SN’DE</b>`;
            return `<b>${DEGISTIRICILER[d].ad.toLocaleUpperCase('tr-TR')}</b>`;
        }).join('');
        if (this.cache.get('mods') !== mods) { this.cache.set('mods', mods); this.el.mods.innerHTML = mods; }

        // --- Sözleşme (§13.3): hedef ve ilerleme ---
        const sd = w.phase === 'hangar' ? null : sozlesmeDurumu(w);
        this.cls('sozH', this.el.soz, 'hidden', !sd);
        const soz = sd ? `<div class="ck-label">SÖZLEŞME <em>+%${Math.round(SOZLESMELER[sd.tur].bonus * 100)}</em></div>`
            + `<b>${SOZLESMELER[sd.tur].ad}</b><small>${sd.metin}</small>` : '';
        if (sd && this.cache.get('soz') !== soz + sd.durum) {
            this.cache.set('soz', soz + sd.durum);
            this.el.soz.innerHTML = soz;
            this.el.soz.dataset.durum = sd.durum;
        }

        // --- Çöküş ---
        const c = w.collapse;
        if (c.warning >= 0) {
            this.txt('collapse', this.el.collapse, `${Math.ceil(c.warning)} SN`);
        } else {
            this.txt('collapse', this.el.collapse, `${Math.round(c.radius)} br`);
        }
        this.cls('collapseAlert', this.el.collapseCard, 'alert', c.warning >= 0);

        // --- Kapı ---
        if (w.gate.open) {
            const p = w.gate.charge / B.KAPI_SARJI;
            this.txt('gate', this.el.gate, w.gate.charge > 0
                ? `${Math.ceil(B.KAPI_SARJI - w.gate.charge)} SN`
                : 'AÇIK');
            this.css('gateBar', this.el.gateBar, 'width', `${(p * 100).toFixed(1)}%`);
            this.cls('gateAlert', this.el.gateCard, 'alert', w.gate.charge > 0 || (w.rival?.sarj ?? 0) > 0);
        } else {
            this.txt('gate', this.el.gate, mmss(gateEta(w)));
            this.css('gateBar', this.el.gateBar, 'width', '0%');
        }

        // Rakibin şarjı tüm haritada görünür (§5.1): yarışı kaybetmek üzere misin?
        const rs = w.rival && w.rival.sarj > 0 ? w.rival : null;
        this.cls('rivalGateH', this.el.rivalGate, 'hidden', !rs);
        if (rs) this.txt('rivalGate', this.el.rivalGate,
            `${rs.ad.toLocaleUpperCase('tr-TR')} ŞARJDA · ${Math.ceil(gateTarget(w, rs.ship) - rs.sarj)} SN`);

        // --- Kovan ---
        const hp = Math.max(0, w.ship.hull / w.ship.maxHull);
        this.css('hullBar', this.el.hullBar, 'width', `${(hp * 100).toFixed(1)}%`);
        this.txt('hull', this.el.hull, `${Math.round(hp * 100)}%`);
        // Enkaz Modu (§6.2): motorlar ölü, geri sayım — gövdeyi %25'e çıkarın.
        const enkaz = w.ship.enkaz >= 0;
        this.cls('enkazHidden', this.el.enkaz, 'hidden', !enkaz);
        if (enkaz) {
            this.txt('enkaz', this.el.enkaz,
                `ENKAZ MODU ${mmss(w.ship.enkaz)} — GÖVDE %${Math.round(B.ENKAZ_ESIK * 100)}’E`);
        }
        this.txt('hold', this.el.hold, String(holdTotal(w.ship.hold)));

        // --- Ambar dökümü (§11.2 kaynak türleri) ---
        const kirilim = (Object.keys(KAYNAK_ADI) as Kaynak[])
            .filter(k => w.ship.hold[k] > 0)
            .map(k => `<span>${KAYNAK_ADI[k]}<b>${w.ship.hold[k]}</b></span>`)
            .join('');
        if (this.cache.get('holdBreak') !== kirilim) {
            this.cache.set('holdBreak', kirilim);
            this.el.holdBreak.innerHTML = kirilim;
        }

        // --- Kendi durumun ---
        if (me) {
            const postName = me.post ? (POST_ADI[me.post] ?? me.post.toUpperCase()) : null;
            this.txt('post', this.el.post, me.dead
                ? `YENİDEN DOĞUŞ ${Math.ceil(me.respawn)}`
                : postName ?? 'SERBEST AVCI');
            this.cls('postActive', this.el.postCard, 'active', !!me.post);
            const kap = kargoKapasitesi(w, me);
            this.txt('cargo', this.el.cargo, me.cargoType
                ? `${me.cargo} / ${kap} ${KAYNAK_ADI[me.cargoType]}`
                : `${me.cargo} / ${kap}`);
            this.css('salvageBar', this.el.salvageBar, 'width', `${(salvageProgress(w, me) * 100).toFixed(0)}%`);

            // Kalkan + gövde + cephane + kilitli hedef (§7)
            this.css('shBar', this.el.shBar, 'width', `${(me.shield / me.maxShield * 100).toFixed(0)}%`);
            this.css('hpBar', this.el.hpBar, 'width', `${(me.hull / me.maxHull * 100).toFixed(0)}%`);
            this.txt('ammo', this.el.ammo, `x${me.ammo}`);
            this.css('ammoC', this.el.ammo, 'color', CEPHANE_CSS[me.ammo - 1] ?? '#fff');
            this.txt('rocket', this.el.rocket, me.rocketCd > 0
                ? `ROKET ${me.rocketCd.toFixed(1)}s`
                : 'ROKET HAZIR (Q)');
            this.cls('rocketRdy', this.el.rocket, 'rdy', me.rocketCd <= 0);
            // Konfig (C) ve dron formasyonu (V) — geçişte silah susar.
            const kf = KONFIGLER[me.konfig].ad + (me.konfigT > 0 ? ` ${me.konfigT.toFixed(1)}s` : '');
            const fm = formasyon(me).ad.toUpperCase() + (me.formasyonCd > 0 ? ` ${me.formasyonCd.toFixed(1)}s` : '');
            this.txt('konfig', this.el.konfig, `${kf} (C) · ${fm} (V)`);
            this.cls('konfigT', this.el.konfig, 'gecis', me.konfigT > 0);

            this.drawTarget(w, me);
        }

        // --- Anonslar ---
        const log = w.log.slice(-5).map(l => `<div><b>${mmss(l.t)}</b> ${l.msg}</div>`).join('');
        if (this.cache.get('log') !== log) { this.cache.set('log', log); this.el.log.innerHTML = log; }

        // Yön okları dünya konumuna bağlı: 3B 60 fps'te akarken onları 20 Hz'de
        // güncellemek, HER KARE takılıyormuş gibi gösteriyordu. Her karede
        // güncelleniyorlar (ölçülen maliyet ~0.003 ms). Radar dünyayla birlikte
        // kaymadığı için 20 Hz'de kalabilir.
        // Gövde yarıkları (§6.1): kim kapatacak?
        const yarik = w.ship.breaches;
        const yHtml = yarik.length
            ? yarik.map(y => `<span>YARIK<i style="width:${(y.seal * 100).toFixed(0)}%"></i></span>`).join('')
            : '';
        if (this.cache.get('breach') !== yHtml) {
            this.cache.set('breach', yHtml);
            this.el.breach.innerHTML = yHtml;
        }

        this.postPanel.update(w, myId);
        this.hangar.update(w);

        this.txt('dbgA', this.el.dbgA, `×${me?.debug.hiz ?? 1}`);
        this.txt('dbgK', this.el.dbgK, `×${w.debug.kovan}`);
        this.olumsuz = !!me?.debug.olumsuz;
        this.txt('dbgO', this.el.dbgO, this.olumsuz ? 'AÇIK' : 'KAPALI');
        this.cls('dbgOon', this.el.dbgO, 'on', this.olumsuz);
        this.derinlik = w.meta.derinlik;
        this.cls('godSefer', this.el.godSefer, 'pasif', w.phase !== 'running');
        this.cls('godMod', this.el.godMod, 'pasif', w.phase !== 'hangar');
        const aktifMod = w.degistirici.join();
        if (this.cache.get('godModOn') !== aktifMod) {
            this.cache.set('godModOn', aktifMod);
            this.el.godMod.querySelectorAll('button').forEach((b, i) =>
                b.classList.toggle('on', w.degistirici.includes(DEGISTIRICI_SIRA[i])));
        }

        this.drawMarkers(w, myId);
        this.drawLabels(w, myId);
        this.drawHits();
        const now = performance.now();
        if (now - this.lastSlow >= 50) {
            this.lastSlow = now;
            this.drawRadar(w, myId);
        }

        // --- Sonuç (§11): ne kalıcı oldu, Derinlik, yeni yaralar ---
        const s = w.sonuc;
        this.cls('resultHidden', this.el.result, 'hidden', !s);
        const anahtar = s ? JSON.stringify(s) : '';
        if (s && this.cache.get('sonuc') !== anahtar) {
            this.cache.set('sonuc', anahtar);
            this.el.resultTitle.textContent = s.kacti ? 'KAPI’DAN ÇIKTIK' : 'KAÇAMADIK';
            this.el.resultTitle.className = s.kacti ? 'win' : 'lose';
            this.el.resultUnits.textContent = String(holdTotal(s.kazanilan));
            this.el.resultBreak.innerHTML = (Object.keys(KAYNAK_ADI) as Kaynak[])
                .filter(k => s.kazanilan[k] > 0)
                .map(k => `<span>${KAYNAK_ADI[k]}<b>+${s.kazanilan[k]}</b></span>`).join('');
            const ok = s.derinlikSonra > s.derinlikOnce ? 'yukari' : s.derinlikSonra < s.derinlikOnce ? 'asagi' : '';
            this.el.resultDepth.innerHTML =
                `${rutbe(s.derinlikOnce)} DERİNLİK ${DERINLIK_ADI[s.derinlikOnce - 1]}`
                + ` <i class="${ok}">→</i> ${rutbe(s.derinlikSonra)} <b class="${ok}">${DERINLIK_ADI[s.derinlikSonra - 1]}</b>`;
            // Öncelik primi (§5.1) ve sözleşme (§13.3).
            const t = s.sozlesme && SOZLESMELER[s.sozlesme.tur];
            this.el.resultBonus.innerHTML = (s.oncelik
                ? `<span class="ok"><b>ÖNCELİK</b>ilk çıkan · ganimet +%${Math.round(B.ONCELIK_PRIMI * 100)} · +2 Derinlik</span>` : '')
                + (s.sozlesme && t ? (s.sozlesme.tamam
                    ? `<span class="ok"><b>${t.ad} — TAMAM</b>sözleşme primi +%${Math.round(t.bonus * 100)}</span>`
                    : `<span class="yok"><b>${t.ad} — TUTMADI</b>${t.hedef}</span>`) : '');
            this.el.resultScars.innerHTML = s.yeniYaralar
                .map(y => `<span><b>${YARALAR[y].ad}</b>${YARALAR[y].etki}</span>`).join('')
                + (s.ize ? `<span class="iz"><b>${s.ize} yara kalıcı ize döndü</b>maks. gövde −%3 her biri</span>` : '');
            const kayip = holdTotal(w.ship.hold);
            this.el.resultNote.textContent = s.kacti
                ? (s.sizan ? `Sızdıran ambardan ${s.sizan} birim yolda döküldü.` : 'Ambardaki her şey kalıcı oldu.')
                : `${kayip ? `Ambardaki ${kayip} birim ham kargo gitti. ` : ''}Kovan kaybolmaz — yaralarıyla hangara döner.`;
        }
    }
}
