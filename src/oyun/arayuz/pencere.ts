// Yüzen pencereler ve rıhtım (TASARIM §9).
// Her pencere başlığından sürüklenir, kenarlara ve diğer pencerelere yapışır. Sağ üstteki × rıhtıma kapatır;
// sol üstteki yuvarlak simgeye tıklamak sabitler (sabit pencereyi Esc kapatmaz). Elle taşınmamış pencere ekran
// ya da ölçek değişince kendi kenarına yeniden yaslanır. Yerleşim tarayıcıda saklanır.

import { ikon } from './ikonlar';

const ANAHTAR = 'oyun.pencereler.v2';
const OLCEK = 'oyun.olcek';
const YAPIS = 10;
const RIHTIM_Y = 40;
/** Bu kadar px'ten az kayan basış tıklamadır (simge: sabitle). */
const TIK = 4;

/** Başlangıç yeri: ekran kenarına göre (px). `orta` yatayda ortalar. */
export interface Yer { sol?: number; sag?: number; orta?: number; ust?: number; alt?: number }

/** Sabit gelen pencerelerin yeri ve ölçülmüş boyu: 1280×720'de de taşmaz, çakışmaz (denetimde). `komsu`: o pencere uzadıkça itilir. */
export const VARSAYILAN: Record<string, { yer: Yer; boy: [number, number]; komsu?: string }> = {
    durum: { yer: { sol: 12, alt: 12 }, boy: [260, 118] },
    hedef: { yer: { sol: 12, alt: 142 }, boy: [260, 92], komsu: 'durum' },
    ekip: { yer: { sol: 12, ust: 8 }, boy: [262, 154] },
    mini: { yer: { sag: 12, ust: 8 }, boy: [236, 276] },
    gorev: { yer: { sag: 12, ust: 294 }, boy: [296, 180] },
    ganimet: { yer: { sag: 12, ust: 486 }, boy: [220, 60], komsu: 'gorev' },
    eylem: { yer: { orta: 0, alt: 12 }, boy: [430, 98] },
};

/** Üst kenar sınırı: rıhtımla yatay çakışıyorsa rıhtımın altı, sağ/sol boşlukta en üst (4 px). */
export function ustSinir(x: number, w: number, rihtim: { sol: number; sag: number; alt: number } | null): number {
    return rihtim && x < rihtim.sag + 4 && x + w > rihtim.sol - 4 ? rihtim.alt + 4 : 4;
}

/** Ekran kenarına göre yer (ölçekli px); üst kenarda rıhtım payı. */
export function yerHesapla(y: Yer, vw: number, vh: number, w: number, h: number): [number, number] {
    const x = y.sol !== undefined ? y.sol : y.sag !== undefined ? vw - w - y.sag : Math.round((vw - w) / 2 + (y.orta ?? 0));
    return [x, y.ust !== undefined ? RIHTIM_Y + y.ust : y.alt !== undefined ? vh - h - y.alt : Math.round((vh - h) / 2)];
}

export interface Kutu { x: number; y: number; w: number; h: number }
/** Komşusunun üstüne binen pencere: alta yaslıysa üstüne, üste yaslıysa altına kayar; altta yer yoksa soluna geçer. */
export function komsudanKac(p: Kutu, k: Kutu, altaYasli: boolean, vh: number): [number, number] {
    if (altaYasli) return [p.x, Math.min(p.y, k.y - p.h - 8)];
    const y = Math.max(p.y, k.y + k.h + 8);
    return y + p.h <= vh - 4 ? [p.x, y] : [k.x - p.w - 8, Math.min(p.y, vh - p.h - 4)];
}

/** Esc'nin kapatacağı pencere: açık, sabit olmayan, en son öne gelen. */
export function escSirasi(l: readonly { id: string; acik: boolean; sabit: boolean; z: number }[]): string | null {
    let en: { id: string; z: number } | null = null;
    for (const p of l) if (p.acik && !p.sabit && (!en || p.z > en.z)) en = p;
    return en?.id ?? null;
}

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
    /** Başlangıçta sabit (Esc kapatmaz). */
    sabit?: boolean;
    /** Başlık çubuğu yok: yuvarlak simge içeriğin solunda durur, paneli o taşır ve küçültür. */
    basliksiz?: boolean;
}

/** x ve y yalnız elle taşınmışsa saklanır. */
interface Kayitli { x?: number; y?: number; acik: boolean; sabit: boolean }

export class Pencere {
    readonly el: HTMLElement;
    readonly govde: HTMLElement;
    acik: boolean;
    sabit = false;
    x = 0;
    y = 0;
    /** Rıhtımda görünüyor mu (durumsal pencereler için). */
    gorunur = true;
    /** Bekleyen bir iş var: rıhtımdaki simge parlar. */
    private haber = false;
    haberVer(v: boolean): void { if (v !== this.haber) { this.haber = v; this.y_.rihtimCiz(); } }
    get haberli(): boolean { return this.haber && !this.acik; }
    yerlesti = false;
    /** Elle taşındı: ekran değişince yerinde kalır. */
    tasindi = false;
    onAc: () => void = () => {};

    constructor(readonly ayar: PencereAyari, private y_: PencereYoneticisi) {
        this.acik = ayar.acik;
        this.sabit = !!ayar.sabit;
        this.gorunur = !ayar.durumsal;
        const el = this.el = document.createElement('section');
        el.className = `pencere ${ayar.tam ? 'tam' : ''} ${ayar.sinif ?? ''}`;
        el.dataset.id = ayar.id;
        if (ayar.genislik) el.style.width = `${ayar.genislik}px`;
        const simge = `<button class="p-ikon" title="Tıkla: kapat · basılı tut: taşı">${ikon(ayar.ikon, 14)}</button>`;
        el.innerHTML = ayar.basliksiz ? `${simge}<div class="p-govde"></div>` : `
            <header class="p-baslik">
                ${simge}
                <span class="p-ad">${ayar.baslik}</span>
                <span class="p-ek"></span>
                ${ayar.tus ? `<kbd class="p-tus">${ayar.tus.toUpperCase()}</kbd>` : ''}
                <button class="p-dugme p-sabit" title="Sabitle (Esc kapatmaz)" aria-label="Sabitle">${ikon('raptiye', 13)}</button>
                <button class="p-dugme p-kapat" title="Kapat" aria-label="Kapat">${ikon('kapat', 14)}</button>
            </header>
            <div class="p-govde"></div>`;
        this.govde = el.querySelector('.p-govde')!;
        // Klavyeyle (Enter) basılan simge de kapatır; fareyle tıklama aşağıda, sürüklemeden ayrılarak.
        el.querySelector('.p-ikon')!.addEventListener('click', (e) => { if ((e as MouseEvent).detail === 0) this.kapat(); });
        el.querySelector('.p-sabit')?.addEventListener('click', (e) => { e.stopPropagation(); this.sabitleDegistir(); });
        el.querySelector('.p-kapat')?.addEventListener('click', (e) => { e.stopPropagation(); this.kapat(); });
        el.addEventListener('pointerdown', () => y_.one(this), true);
        this.surukle(el.querySelector(ayar.basliksiz ? '.p-ikon' : '.p-baslik') as HTMLElement);
        // İçerik sonradan gelip pencere büyüyünce (alttakiler boşken yerleşir) ekrandan taşmasın.
        new ResizeObserver(() => {
            if (!this.yerlesti || !this.acik) return;
            const x = this.x, y = this.y;
            y_.komsuyaYasla(this);
            this.sigdir(true);
            if (x !== this.x || y !== this.y) this.ciz();
            y_.komsulariYasla(this);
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
        requestAnimationFrame(() => { this.sigdir(true); this.ciz(); this.y_.komsulariYasla(this); });
    }

    kapat(): void {
        if (!this.acik) return;
        this.acik = false;
        this.ciz();
        this.y_.kaydet();
        this.y_.komsulariYasla(this);
    }

    /** Raptiye: sabitle / çöz (sabit pencereyi Esc kapatmaz). */
    private sabitleDegistir(): void {
        this.sabit = !this.sabit;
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
        const ust = this.y_.ustSinir(this.x, w);
        this.y = Math.max(ust, Math.min(vh - (tamami ? h : Math.min(h, 60)), this.y));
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
            e.preventDefault();
            tutamak.setPointerCapture(e.pointerId);
            const k = this.y_.olcek;
            const bx = e.clientX, by = e.clientY;
            const ox = e.clientX / k - this.x, oy = e.clientY / k - this.y;
            let kaydi = false;
            const hareket = (m: PointerEvent) => {
                if (!kaydi && Math.hypot(m.clientX - bx, m.clientY - by) < TIK) return;
                kaydi = true;
                this.tasindi = true;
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
                // Simgeye kaymadan basıp bırakmak = kapat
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
    /** Üst katmanlar (inceleme, takas): Esc önce en sonuncuyu kapatır. */
    private katmanlar: (() => void)[] = [];

    constructor() {
        this.kok = document.createElement('div');
        this.kok.id = 'arayuz';
        this.rihtim = document.createElement('nav');
        this.rihtim.className = 'rihtim';
        this.kok.appendChild(this.rihtim);
        document.body.appendChild(this.kok);
        try { this.kayitli = JSON.parse(localStorage.getItem(ANAHTAR) ?? '{}'); } catch { this.kayitli = {}; }
        this.olcekAyarla(Number(localStorage.getItem(OLCEK)) || 1);
        window.addEventListener('resize', () => this.yasla());
    }

    ekle(ayar: PencereAyari): Pencere {
        const p = new Pencere(ayar, this);
        const k = this.kayitli[ayar.id];
        // Durumsal pencere (Sandık, Tüccar, Sonuç) durumu gelince açılır; kayıttan açılmaz.
        if (k) { p.acik = k.acik && !ayar.durumsal && !ayar.tam; p.sabit = k.sabit; p.tasindi = k.x !== undefined; }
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
        else if (k?.x !== undefined && k.y !== undefined) { p.x = k.x; p.y = k.y; } else this.varsayilanYer(p);
        p.sigdir();
        p.yerlesti = true;
        p.ciz();
    }

    private varsayilanYer(p: Pencere): void {
        const [vw, vh] = this.alan();
        const v = VARSAYILAN[p.ayar.id], w = p.el.offsetWidth || v?.boy[0] || p.ayar.genislik || 240, h = p.el.offsetHeight || v?.boy[1] || 120;
        [p.x, p.y] = yerHesapla(v?.yer ?? p.ayar.yer, vw, vh, w, h);
        const k = v?.komsu ? this.pencereler.get(v.komsu) : undefined;
        if (!v || !k?.yerlesti || !k.acik || !this.izinli(k)) return;
        [p.x, p.y] = komsudanKac({ x: p.x, y: p.y, w, h }, { x: k.x, y: k.y, w: k.el.offsetWidth, h: k.el.offsetHeight }, v.yer.alt !== undefined, vh);
    }

    /** Elle taşınmamış komşulu pencere (Hedef, Ganimet) komşusunun boyuna göre yeniden yerleşir. */
    komsuyaYasla(p: Pencere): void {
        if (VARSAYILAN[p.ayar.id]?.komsu && !p.tasindi) this.varsayilanYer(p);
    }

    komsulariYasla(k: Pencere): void {
        for (const p of this.pencereler.values()) {
            if (VARSAYILAN[p.ayar.id]?.komsu !== k.ayar.id || !p.yerlesti || p.tasindi) continue;
            this.varsayilanYer(p);
            p.sigdir();
            p.ciz();
        }
    }

    /** Ekran ya da ölçek değişti: elle taşınmamışlar kendi kenarına döner, hepsi ekrana sığar. */
    private yasla(): void {
        for (const p of this.pencereler.values()) {
            if (!p.yerlesti) continue;
            if (!p.tasindi && !p.ayar.tam) this.varsayilanYer(p);
            p.sigdir();
            p.ciz();
        }
    }

    /** Üst katman kaydı (inceleme, takas): Esc önce onu kapatır. Dönen fonksiyon kaydı siler. */
    katman(kapat: () => void): () => void {
        this.katmanlar.push(kapat);
        return () => { this.katmanlar = this.katmanlar.filter(k => k !== kapat); };
    }

    /** Açık üst katmanı (inceleme, takas) kapatır; varsa true. */
    katmanKapat(): boolean {
        const k = this.katmanlar.pop();
        if (!k) return false;
        k();
        return true;
    }

    /** En son açılan sabit olmayan pencereyi kapatır; varsa true. */
    pencereEsc(): boolean {
        const id = escSirasi([...this.pencereler.values()].filter(p => !p.ayar.tam && p.gorunur).map(p => ({ id: p.ayar.id, acik: p.acik, sabit: p.sabit, z: Number(p.el.style.zIndex) || 0 })));
        if (!id) return false;
        this.pencereler.get(id)!.kapat();
        return true;
    }

    /** Esc: üst katman, yoksa en son açılan sabit olmayan pencere. Bir iş yaptıysa true. */
    esc(): boolean {
        return this.katmanKapat() || this.pencereEsc();
    }

    /** Üst rıhtımın ölçekli koordinatlardaki sınırları. */
    rihtimKutusu(): { sol: number; sag: number; alt: number } | null {
        const r = this.rihtim.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) return null;
        return { sol: r.left / this.olcek, sag: r.right / this.olcek, alt: r.bottom / this.olcek };
    }

    ustSinir(x: number, w: number): number {
        return ustSinir(x, w, this.rihtimKutusu());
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
        const rk = this.rihtimKutusu();
        const xs: number[] = [0, vw - w], ys: number[] = [4, rk ? rk.alt + 4 : RIHTIM_Y, vh - h];
        if (rk) xs.push(rk.sol - w - 4, rk.sag + 4);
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
        x = Math.max(0, Math.min(vw - w, x));
        const ust = ustSinir(x, w, rk);
        return [x, Math.max(ust, Math.min(vh - 30, y))];
    }

    kaydet(): void {
        for (const p of this.pencereler.values()) {
            if (p.yerlesti) this.kayitli[p.ayar.id] = { acik: p.acik, sabit: p.sabit, ...(p.tasindi ? { x: Math.round(p.x), y: Math.round(p.y) } : {}) };
        }
        localStorage.setItem(ANAHTAR, JSON.stringify(this.kayitli));
    }

    sifirla(): void {
        this.kayitli = {};
        localStorage.removeItem(ANAHTAR);
        for (const p of this.pencereler.values()) {
            p.acik = p.ayar.acik;
            p.sabit = !!p.ayar.sabit;
            p.tasindi = false;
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
        this.yasla();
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
            return `<button class="r-simge${p.acik ? ' acik' : ''}${p.haberli ? ' haber' : ''}" data-id="${p.ayar.id}" title="${p.ayar.baslik}${p.ayar.tus ? ` (${p.ayar.tus.toUpperCase()})` : ''}">${ikon(p.ayar.ikon, 18)}</button>`;
        }).join('');
        if (this.rihtimHtml === ic) return;
        this.rihtimHtml = ic;
        this.rihtim.innerHTML = ic;
        this.rihtim.querySelectorAll<HTMLElement>('.r-simge').forEach(b => {
            b.onclick = () => {
                const p = this.pencereler.get(b.dataset.id!);
                p?.degistir();
            };
        });
    }

    /** Kısayol tuşu: o pencereyi aç/küçült. true = tuş kullanıldı. */
    tus(t: string): boolean {
        for (const p of this.pencereler.values()) {
            if (p.ayar.tus === t && p.gorunur && this.izinli(p)) {
                p.degistir();
                return true;
            }
        }
        return false;
    }
}
