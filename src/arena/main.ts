// KOPUŞ: menü → hangar (gemi + av) → dövüş → hangar … on av, üç can. Tur tarayıcının içinde koşar, sunucu gerekmez.

import { rakipUret, yerUret, type Rakip } from '../../shared/arena/uretec';
import { DOVUS_SAYISI, sonucla, turOku, turTohum, yeniTur, type Tur } from '../../shared/arena/tur';
import { modullereCevir } from '../../shared/arena/izgara';
import type { Huy } from '../../shared/arena/pilot';
import { ses } from '../oyun/ses';
import { BOYA, GemiModel } from './gemiModel';
import { Dovus } from './dovus';
import { Hangar } from './hangar';
import { HAVA, Kare, Y } from './kare';
import { gemiResmi } from './resim';

const KAYIT = 'kopus.tur', REKOR = 'kopus.rekor', AD = 'kopus.ad';
interface Rekor { tur: number; sampiyon: number; enUzak: number; koparilan: number }

const oku = (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } };
const yaz = (k: string, v: string | null): void => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* özel pencere: yalnız bu oturum */ } };

class Oyun {
    readonly tuval = document.getElementById('tuval')!;
    readonly ui = document.getElementById('ui')!;
    readonly kare = new Kare(this.tuval as HTMLCanvasElement);
    dovus: Dovus | null = null;
    hangar: Hangar | null = null;
    tur: Tur | null = null;
    private menu: HTMLElement | null = null;
    private durak: HTMLElement | null = null;
    private vitrin = false;
    /** Deneme: turu yapay pilot oynar, hangarı kendi dizer. */
    private oto = new URLSearchParams(location.search).has('oto');
    private son = 0;
    hizli = 1;

    rekor(): Rekor { try { return { tur: 0, sampiyon: 0, enUzak: 0, koparilan: 0, ...JSON.parse(oku(REKOR) ?? '{}') }; } catch { return { tur: 0, sampiyon: 0, enUzak: 0, koparilan: 0 }; } }

    basla(): void {
        const ac = () => ses.ac();
        addEventListener('pointerdown', ac); addEventListener('keydown', ac);
        addEventListener('keydown', e => { if (e.code === 'Escape' && this.dovus && !this.vitrin) this.durdur(!this.durak); });
        document.addEventListener('visibilitychange', () => { if (document.hidden && this.dovus && !this.vitrin && !this.durak && this.dovus.s.kazanan < 0) this.durdur(true); });
        document.addEventListener('click', e => { if ((e.target as HTMLElement).closest('button')) ses.cal('tik'); });
        const q = new URLSearchParams(location.search);
        if (q.has('dovus')) this.denemeDovus(Number(q.get('dovus') || 3), Number(q.get('t') ?? 1), q.has('bot'));
        else if (q.has('vitrin')) this.vitrinKur(Number(q.get('vitrin') || 5), Number(q.get('t') ?? 1), q);
        else if (this.oto) { this.tur = yeniTur('Anka', Number(q.get('oto') || 1)); this.hangarAc(); }
        else this.menuAc();
        document.getElementById('boot')!.classList.add('gizli');
        requestAnimationFrame(this.dongu);
    }

    private dongu = (s: number): void => {
        const dt = Math.min(0.1, Math.max(0, (s - this.son) / 1000));
        this.son = s;
        for (let i = 0; i < (this.oto ? this.hizli : 1); i++) this.dovus?.adim(i ? 1 / 60 : dt);
        this.hangar?.adim(dt);
        this.kare.ciz(dt);
        requestAnimationFrame(this.dongu);
    };

    private temizle(): void {
        this.dovus?.sok(); this.dovus = null;
        this.hangar?.sok(); this.hangar = null;
        this.menu?.remove(); this.menu = null;
        this.durak?.remove(); this.durak = null;
        this.vitrin = false;
        document.body.classList.remove('dovuste', 'vitrinde');
    }

    // ---------------------------------------------------------------- menü

    /** Arkada iki yapay pilot dövüşür. */
    menuAc(): void {
        this.temizle();
        this.vitrinDovus();
        const t = turOku(oku(KAYIT)), r = this.rekor(), m = document.createElement('div');
        m.className = 'menu';
        m.innerHTML = `<h1>KOPUŞ</h1><p>Dükkân yok. Beğendiğin silahı rakibin gemisinden koparırsın.</p>
            <label>Geminin adı<input maxlength="16" spellcheck="false" value=""></label>
            <div class="sec">${t ? `<button class="ana devam">Devam et<small>${t.dovus}. dövüş, ${t.can} can</small></button><button class="yan yeni">Baştan başla</button>` : '<button class="ana yeni">Başla</button>'}</div>
            <footer>${r.tur ? `${r.tur} tur · en uzak ${r.enUzak}. dövüş · ${r.sampiyon ? `${r.sampiyon} kez sonuna kadar · ` : ''}${r.koparilan} parça koparıldı` : 'WASD uç, fareyle nişan al, sol tık ateş'}</footer>`;
        const ad = m.querySelector('input')!;
        ad.value = oku(AD) ?? 'Anka';
        const adAl = () => { const a = ad.value.trim() || 'Anka'; yaz(AD, a); return a; };
        m.querySelector<HTMLElement>('.yeni')!.onclick = () => { this.tur = yeniTur(adAl(), Date.now() % 1_000_000_007); this.hangarAc(); };
        const d = m.querySelector<HTMLElement>('.devam');
        if (d) d.onclick = () => { this.tur = t; t!.gemi.ad = adAl(); this.hangarAc(); };
        this.ui.append(m);
        this.menu = m;
    }

    private vitrinDovus(): void {
        const s = 6 + Math.floor(Math.random() * 4), a = rakipUret(s, 1, Math.floor(Math.random() * 1e9)), b = rakipUret(s, 0, Math.floor(Math.random() * 1e9)), t = Math.floor(Math.random() * 1e6);
        this.kare.hava(HAVA[t % HAVA.length], t);
        this.vitrin = true;
        document.body.classList.add('vitrinde');
        const usta: Partial<Huy> = { beceri: 0.85, toplar: true };
        this.dovus = new Dovus(this.kare, this.ui, this.tuval, { ben: a.plan, rakipler: [{ plan: b.plan, huy: { ...b.huy, ...usta } }], seviye: s, tohum: t, kayalar: yerUret(s, t), ust: '', otomatik: { ...a.huy, ...usta }, sessiz: true }, () => { this.dovus?.sok(); this.dovus = null; if (this.menu) this.vitrinDovus(); });
    }

    // ---------------------------------------------------------------- tur

    hangarAc(): void {
        this.temizle();
        const t = this.tur!;
        this.kare.hava(HAVA[t.dovus % HAVA.length], turTohum(t) % 9973);
        this.hangar = new Hangar(this.kare, this.ui, this.tuval, t, r => this.dovuseGir(r), () => { if (!this.oto) yaz(KAYIT, JSON.stringify(t)); });
        if (this.oto) setTimeout(() => this.hangar?.kendinOyna(), 500);
    }

    dovuseGir(r: Rakip): void {
        const t = this.tur!;
        t.album[t.dovus - 1] = gemiResmi(t.gemi, BOYA.ben, 150);
        this.temizle();
        this.kare.hava(HAVA[(t.dovus + r.zor + 1) % HAVA.length], r.tohum % 9973);
        document.body.classList.add('dovuste');
        this.dovus = new Dovus(this.kare, this.ui, this.tuval, {
            ben: t.gemi, rakipler: [r.plan, ...(r.ekip ?? [])].map(plan => ({ plan, huy: r.huy, boya: r.dev ? BOYA.dev : undefined })), ekipCan: r.ekip ? (r.ekip.length > 2 ? 0.45 : 0.62) : 1,
            otomatik: this.oto ? { beceri: 0.75, toplar: true, mesafe: 0.9, kokpit: 0.15 } : undefined, ad: r.ad, seviye: Math.min(10, t.dovus), tohum: r.tohum, kayalar: yerUret(t.dovus, r.tohum),
            ust: `${t.dovus}. dövüş`, ogret: t.dovus === 1,
        }, s => {
            sonucla(t, s.kazandi, s.ganimet, s.kalan, s.sure);
            if (t.bitti) this.turBitti(); else { yaz(KAYIT, JSON.stringify(t)); this.hangarAc(); }
        });
    }

    private turBitti(): void {
        const t = this.tur!, r = this.rekor(), son = t.bitti === 'sampiyon';
        yaz(KAYIT, null);
        yaz(REKOR, JSON.stringify({ tur: r.tur + 1, sampiyon: r.sampiyon + +son, enUzak: Math.max(r.enUzak, Math.min(DOVUS_SAYISI, t.dovus)), koparilan: r.koparilan + t.koparilan }));
        this.temizle();
        this.vitrinDovus();
        const m = document.createElement('div');
        m.className = 'menu son';
        m.innerHTML = `<h1 class="${son ? 'zafer' : ''}">${son ? 'Hepsini parçaladın' : `${t.dovus}. dövüşte düştün`}</h1><p>${t.koparilan} parça kopardın, ${t.galibiyet} gemi indirdin. ${Math.floor(t.sure / 60)} dakika ${Math.round(t.sure % 60)} saniye savaştın.</p>
            <div class="album">${t.album.filter(Boolean).map((u, i) => `<figure><img src="${u}" alt=""><figcaption>${i + 1}</figcaption></figure>`).join('')}</div>
            <div class="sec"><button class="ana yeni">Bir tur daha</button><button class="yan don">Menü</button></div>`;
        m.querySelector<HTMLElement>('.yeni')!.onclick = () => { this.tur = yeniTur(t.gemi.ad, Date.now() % 1_000_000_007); this.hangarAc(); };
        m.querySelector<HTMLElement>('.don')!.onclick = () => this.menuAc();
        this.ui.append(m);
        this.menu = m;
    }

    private durdur(ac: boolean): void {
        if (!this.dovus) return;
        this.dovus.durak = ac;
        document.body.classList.toggle('dovuste', !ac);
        this.durak?.remove(); this.durak = null;
        if (!ac) return;
        const d = document.createElement('div');
        d.className = 'durak';
        d.innerHTML = `<h2>Durdu</h2><label>Ses<input type="range" min="0" max="100" value="${Math.round(ses.ayar.ana * 100)}"></label><button class="ana">Devam et</button><button class="yan">Turu bırak</button>`;
        d.querySelector('input')!.oninput = e => ses.ayarla({ ana: Number((e.target as HTMLInputElement).value) / 100 });
        const [dv, br] = d.querySelectorAll('button');
        dv.onclick = () => this.durdur(false);
        br.onclick = () => this.menuAc();
        this.ui.append(d);
        this.durak = d;
    }

    // ---------------------------------------------------------------- deneme sayfaları

    private denemeDovus(sev: number, t: number, bot: boolean): void {
        const r = rakipUret(sev, 0, t * 77 + 1), b = rakipUret(sev, 0, t * 91 + 5);
        this.kare.hava(HAVA[t % HAVA.length], t);
        document.body.classList.add('dovuste');
        this.dovus = new Dovus(this.kare, this.ui, this.tuval, { ben: b.plan, rakipler: [{ plan: r.plan, huy: r.huy }], seviye: sev, tohum: t, kayalar: yerUret(sev, t), ust: `Dövüş ${sev}`, otomatik: bot ? { ...b.huy, beceri: 0.8 } : undefined }, s => console.log('bitti', JSON.stringify(s)));
    }
    private vitrinKur(sev: number, t: number, q: URLSearchParams): void {
        this.kare.hava(HAVA[t % HAVA.length], t);
        for (let i = 0; i < 6; i++) {
            const m = new GemiModel(i < 3 ? BOYA.ben : i === 5 ? BOYA.dev : BOYA.rakip);
            m.kur(modullereCevir(rakipUret(sev, 0, t * 100 + i).plan));
            m.g.position.set(((i % 3) - 1) * 175, Y, i < 3 ? 85 : -85); m.g.rotation.y = Math.PI;
            this.kare.sahne.add(m.g);
        }
        this.kare.uzak = Number(q.get('u') ?? 560); this.kare.egim = Number(q.get('e') ?? 0.56);
    }
}

const oyun = new Oyun();
Object.assign(window, { oyun, kare: oyun.kare });
oyun.basla();
