// Yüzen pencereler ve rıhtım (TASARIM §9).
// Her pencere başlığından sürüklenir, kenarlara ve diğer pencerelere yapışır,
// sol üstteki yuvarlak simgeye tek tıkla rıhtıma küçülür (basılı tutup
// sürükleyince taşınır), raptiyeyle sabitlenir. Yerleşim tarayıcıda saklanır.

import { ikon } from './ikonlar';

const ANAHTAR = 'oyun.pencereler.v1';
const OLCEK = 'oyun.olcek';
const YAPIS = 10;
const RIHTIM_Y = 40;
/** Bu kadar px'ten az kayan basış tıklamadır (simge: küçült). */
const TIK = 4;

/** Başlangıç yeri: ekran kenarına göre (px). `orta` yatayda ortalar. */
export interface Yer { sol?: number; sag?: number; orta?: number; ust?: number; alt?: number }

export interface PencereAyari {
    id: string;
    baslik: string;
    ikon: string;
    /** Kısayol tuşu (küçük harf). */
    tus?: string;
    yer: Yer;
    acik: boolean;
    genislik?: number;
    /** Rıhtımda yalnızca gerekince görünür (Sandık, Tüccar, Sonuç). */
    durumsal?: boolean;
    sinif?: string;
    /** Tam ekran: başlıksız, taşınmaz, hep en üstte; açık hâli kaydedilmez. */
    tam?: boolean;
    /** Başlık çubuğu yok: yuvarlak simge içeriğin solunda durur, paneli o taşır ve küçültür. */
    basliksiz?: boolean;
}

interface Kayitli { x: number; y: number; acik: boolean; sabit: boolean }

export class Pencere {
    readonly el: HTMLElement;
    readonly govde: HTMLElement;
    acik: boolean;
    sabit = false;
    x = 0;
    y = 0;
    /** Rıhtımda görünüyor mu (durumsal pencereler için). */
    gorunur = true;
    yerlesti = false;
    onAc: () => void = () => {};

    constructor(readonly ayar: PencereAyari, private y_: PencereYoneticisi) {
        this.acik = ayar.acik;
        this.gorunur = !ayar.durumsal;
        const el = this.el = document.createElement('section');
        el.className = `pencere ${ayar.tam ? 'tam' : ''} ${ayar.sinif ?? ''}`;
        el.dataset.id = ayar.id;
        if (ayar.genislik) el.style.width = `${ayar.genislik}px`;
        const simge = `<button class="p-ikon" title="Tıkla: küçült · basılı tut: taşı">${ikon(ayar.ikon, 14)}</button>`;
        el.innerHTML = ayar.basliksiz ? `${simge}<div class="p-govde"></div>` : `
            <header class="p-baslik">
                ${simge}
                <span class="p-ad">${ayar.baslik}</span>
                <span class="p-ek"></span>
                ${ayar.tus ? `<kbd class="p-tus">${ayar.tus.toUpperCase()}</kbd>` : ''}
                <button class="p-dugme p-raptiye" title="Sabitle">${ikon('raptiye', 13)}</button>
            </header>
            <div class="p-govde"></div>`;
        this.govde = el.querySelector('.p-govde')!;
        // Klavyeyle (Enter) basılan simge de küçültür; fareyle tıklama aşağıda, sürüklemeden ayrılarak.
        el.querySelector('.p-ikon')!.addEventListener('click', (e) => { if ((e as MouseEvent).detail === 0) this.kapat(); });
        el.querySelector('.p-raptiye')?.addEventListener('click', (e) => {
            e.stopPropagation();
            this.sabit = !this.sabit;
            this.ciz();
            y_.kaydet();
        });
        el.addEventListener('pointerdown', () => y_.one(this), true);
        this.surukle(el.querySelector(ayar.basliksiz ? '.p-ikon' : '.p-baslik') as HTMLElement);
        // İçerik sonradan gelip pencere büyüyünce (alttakiler boşken yerleşir) ekrandan taşmasın.
        new ResizeObserver(() => {
            if (!this.yerlesti || !this.acik) return;
            const x = this.x, y = this.y;
            this.sigdir(true);
            if (x !== this.x || y !== this.y) this.ciz();
        }).observe(el);
    }

    ac(): void {
        if (this.acik) { this.y_.one(this); return; }
        this.acik = true;
        this.gorunur = true;
        this.y_.one(this);
        this.ciz();
        this.y_.kaydet();
        this.onAc();
        // İçerik açılınca dolar ve pencere büyür: bir kare sonra ekrana sığdır.
        requestAnimationFrame(() => { this.sigdir(true); this.ciz(); });
    }

    kapat(): void {
        if (!this.acik) return;
        this.acik = false;
        this.ciz();
        this.y_.kaydet();
    }

    /** Aşamalı ekranda bu pencere var mı. */
    kullanilir(): boolean { return this.y_.izinli(this); }

    degistir(): void {
        if (this.acik) this.kapat(); else this.ac();
    }

    ciz(): void {
        this.el.classList.toggle('kapali', !this.acik);
        this.el.classList.toggle('sabit', this.sabit);
        this.el.style.left = `${this.x}px`;
        this.el.style.top = `${this.y}px`;
        this.y_.rihtimCiz();
    }

    /** Ekranın içine çek (ekran küçülünce, ölçek değişince). */
    /** tamami: bütün pencere ekranda kalsın (açılırken); değilse alt kenardan taşmasına izin var. */
    sigdir(tamami = false): void {
        if (this.ayar.tam) return;
        const [vw, vh] = this.y_.alan();
        const w = this.el.offsetWidth, h = this.el.offsetHeight;
        this.x = Math.max(0, Math.min(vw - w, this.x));
        this.y = Math.max(RIHTIM_Y, Math.min(vh - (tamami ? h : Math.min(h, 60)), this.y));
    }

    /** Başlık üstüne ek yazı (ör. Gemi: "Gemi 1 · 34 / 42 kare"). */
    ek(metin: string): void {
        const el = this.el.querySelector('.p-ek')!;
        if (el.textContent !== metin) el.textContent = metin;
    }

    private surukle(tutamak: HTMLElement): void {
        tutamak.addEventListener('pointerdown', (e) => {
            const hedef = e.target as HTMLElement;
            if (e.button !== 0 || hedef.closest('.p-dugme')) return;
            const simgeden = !!hedef.closest('.p-ikon');
            if (this.sabit && !simgeden) return;
            e.preventDefault();
            tutamak.setPointerCapture(e.pointerId);
            const k = this.y_.olcek;
            const bx = e.clientX, by = e.clientY;
            const ox = e.clientX / k - this.x, oy = e.clientY / k - this.y;
            let kaydi = false;
            const hareket = (m: PointerEvent) => {
                if (!kaydi && Math.hypot(m.clientX - bx, m.clientY - by) < TIK) return;
                kaydi = true;
                if (this.sabit) return;
                const [x, y] = this.y_.yapistir(this, m.clientX / k - ox, m.clientY / k - oy);
                this.x = x;
                this.y = y;
                this.el.style.left = `${x}px`;
                this.el.style.top = `${y}px`;
            };
            const birak = (u: PointerEvent) => {
                tutamak.removeEventListener('pointermove', hareket);
                tutamak.removeEventListener('pointerup', birak);
                tutamak.removeEventListener('pointercancel', birak);
                // Simgeye kaymadan basıp bırakmak = küçült (sabit pencerede de).
                if (simgeden && !kaydi && u.type === 'pointerup') this.kapat();
                else this.y_.kaydet();
            };
            tutamak.addEventListener('pointermove', hareket);
            tutamak.addEventListener('pointerup', birak);
            tutamak.addEventListener('pointercancel', birak);
        });
    }
}

export class PencereYoneticisi {
    readonly kok: HTMLElement;
    readonly rihtim: HTMLElement;
    readonly pencereler = new Map<string, Pencere>();
    olcek = 1;
    private z = 10;
    private kayitli: Record<string, Kayitli> = {};
    private kisit: ReadonlySet<string> | null = null;

    constructor() {
        this.kok = document.createElement('div');
        this.kok.id = 'arayuz';
        this.rihtim = document.createElement('nav');
        this.rihtim.className = 'rihtim';
        this.kok.appendChild(this.rihtim);
        document.body.appendChild(this.kok);
        try { this.kayitli = JSON.parse(localStorage.getItem(ANAHTAR) ?? '{}'); } catch { this.kayitli = {}; }
        this.olcekAyarla(Number(localStorage.getItem(OLCEK)) || 1);
        window.addEventListener('resize', () => { for (const p of this.pencereler.values()) { p.sigdir(); p.ciz(); } });
    }

    ekle(ayar: PencereAyari): Pencere {
        const p = new Pencere(ayar, this);
        const k = this.kayitli[ayar.id];
        // Durumsal pencere (Sandık, Tüccar, Sonuç) durumu gelince açılır; kayıttan açılmaz.
        if (k) { p.acik = k.acik && !ayar.durumsal && !ayar.tam; p.sabit = k.sabit && !ayar.basliksiz; }
        // DOM'a girmeden: kapalı pencere açılışta bir an görünüp sönmesin.
        p.el.classList.toggle('kapali', !p.acik);
        this.pencereler.set(ayar.id, p);
        this.kok.appendChild(p.el);
        // Boyut ancak DOM'a girince ölçülür: yerleştirmeyi bir kare ertele.
        requestAnimationFrame(() => this.yerlestir(p));
        this.rihtimCiz();
        return p;
    }

    /** Kayıtlı yer varsa oraya, yoksa varsayılana. */
    private yerlestir(p: Pencere): void {
        const k = this.kayitli[p.ayar.id];
        if (p.ayar.tam) p.x = p.y = 0;
        else if (k) { p.x = k.x; p.y = k.y; } else this.varsayilanYer(p);
        p.sigdir();
        p.yerlesti = true;
        p.ciz();
    }

    private varsayilanYer(p: Pencere): void {
        const [vw, vh] = this.alan();
        const w = p.el.offsetWidth || p.ayar.genislik || 240, h = p.el.offsetHeight || 120;
        const y = p.ayar.yer;
        p.x = y.sol !== undefined ? y.sol : y.sag !== undefined ? vw - w - y.sag : Math.round((vw - w) / 2 + (y.orta ?? 0));
        p.y = y.ust !== undefined ? RIHTIM_Y + y.ust : y.alt !== undefined ? vh - h - y.alt : Math.round((vh - h) / 2);
    }

    /** Ölçekli koordinatlarda ekran boyu. */
    alan(): [number, number] {
        return [window.innerWidth / this.olcek, window.innerHeight / this.olcek];
    }

    one(p: Pencere): void {
        p.el.style.zIndex = String(p.ayar.tam ? 150_000 : ++this.z);   // harita rıhtımı da örter
    }

    /** Kenarlara ve diğer açık pencerelere mıknatıs gibi yapışma. */
    yapistir(p: Pencere, x: number, y: number): [number, number] {
        const [vw, vh] = this.alan();
        const w = p.el.offsetWidth, h = p.el.offsetHeight;
        const xs: number[] = [0, vw - w], ys: number[] = [RIHTIM_Y, vh - h];
        for (const o of this.pencereler.values()) {
            if (o === p || !o.acik || o.el.matches('.kademe, .bos')) continue;
            const ow = o.el.offsetWidth, oh = o.el.offsetHeight;
            // Dikeyde yakınsa yan yana yapış; yatayda yakınsa üst üste.
            if (y < o.y + oh + YAPIS && y + h > o.y - YAPIS) xs.push(o.x + ow, o.x - w, o.x, o.x + ow - w);
            if (x < o.x + ow + YAPIS && x + w > o.x - YAPIS) ys.push(o.y + oh, o.y - h, o.y, o.y + oh - h);
        }
        const en = (v: number, l: number[]) => l.reduce((b, c) => (Math.abs(c - v) < Math.abs(b - v) ? c : b), Infinity);
        const bx = en(x, xs), by = en(y, ys);
        x = Math.abs(bx - x) <= YAPIS ? bx : x;
        y = Math.abs(by - y) <= YAPIS ? by : y;
        return [Math.max(0, Math.min(vw - w, x)), Math.max(RIHTIM_Y, Math.min(vh - 30, y))];
    }

    kaydet(): void {
        for (const p of this.pencereler.values()) {
            if (p.yerlesti) this.kayitli[p.ayar.id] = { x: Math.round(p.x), y: Math.round(p.y), acik: p.acik, sabit: p.sabit };
        }
        localStorage.setItem(ANAHTAR, JSON.stringify(this.kayitli));
    }

    sifirla(): void {
        this.kayitli = {};
        localStorage.removeItem(ANAHTAR);
        for (const p of this.pencereler.values()) {
            p.acik = p.ayar.acik;
            p.sabit = false;
            if (!p.ayar.tam) this.varsayilanYer(p);
            p.sigdir();
            p.ciz();
        }
        this.kaydet();
    }

    olcekAyarla(v: number): void {
        this.olcek = Math.max(0.8, Math.min(1.5, v));
        this.kok.style.setProperty('zoom', String(this.olcek));
        localStorage.setItem(OLCEK, String(this.olcek));
        for (const p of this.pencereler.values()) { p.sigdir(); p.ciz(); }
    }

    /** Rıhtım simgesinde "yeni bir şey var" noktası. */
    nokta(id: string, var_: boolean): void {
        this.rihtim.querySelector(`[data-id="${id}"]`)?.classList.toggle('nokta', var_);
    }

    /** Yalnız bu pencereler vardır (null: hepsi). Yerleşime dokunmaz; gizli pencerenin kısayolu da çalışmaz. */
    kisitla(izinli: ReadonlySet<string> | null): void {
        if (izinli === this.kisit) return;
        this.kisit = izinli;
        for (const p of this.pencereler.values()) p.el.classList.toggle('kademe', !this.izinli(p));
        this.rihtimCiz();
    }

    /** Ses ve sarsıntı ayarı her zaman açılabilir. */
    izinli(p: Pencere): boolean {
        return !this.kisit || ['ayarlar', 'god'].includes(p.ayar.id) || this.kisit.has(p.ayar.id);
    }

    /** Durumsal pencerenin rıhtımda görünmesi. */
    goster(id: string, var_: boolean): void {
        const p = this.pencereler.get(id);
        if (!p || p.gorunur === var_) return;
        p.gorunur = var_;
        if (!var_ && p.acik) p.kapat();
        this.rihtimCiz();
    }

    /** innerHTML tarayıcıda yeniden yazılır (SVG, tırnaklar); karşılaştırma son üretilen metinle yapılır. */
    private rihtimHtml = '';

    rihtimCiz(): void {
        const ic = [...this.pencereler.values()].filter(p => p.gorunur && this.izinli(p)).map(p => {
            const nokta = this.rihtim.querySelector(`[data-id="${p.ayar.id}"]`)?.classList.contains('nokta') ? ' nokta' : '';
            return `<button class="r-simge${p.acik ? ' acik' : ''}${nokta}" data-id="${p.ayar.id}" title="${p.ayar.baslik}${p.ayar.tus ? ` (${p.ayar.tus.toUpperCase()})` : ''}">${ikon(p.ayar.ikon, 18)}</button>`;
        }).join('');
        if (this.rihtimHtml === ic) return;
        this.rihtimHtml = ic;
        this.rihtim.innerHTML = ic;
        this.rihtim.querySelectorAll<HTMLElement>('.r-simge').forEach(b => {
            b.onclick = () => {
                const p = this.pencereler.get(b.dataset.id!);
                b.classList.remove('nokta');
                p?.degistir();
            };
        });
    }

    /** Kısayol tuşu: o pencereyi aç/küçült. true = tuş kullanıldı. */
    tus(t: string): boolean {
        for (const p of this.pencereler.values()) {
            if (p.ayar.tus === t && p.gorunur && this.izinli(p)) {
                this.nokta(p.ayar.id, false);
                p.degistir();
                return true;
            }
        }
        return false;
    }
}
