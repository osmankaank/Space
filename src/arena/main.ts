// KOPUŞ: menü → hangar (gemi + av) → dövüş → hangar … on av, üç can. Tur tarayıcının içinde koşar, sunucu gerekmez.

import { denkSeviye, konukRakip, rakipUret, yerUret, type Rakip } from '../../shared/arena/uretec';
import { DOVUS_SAYISI, avlar, katCan, sahipsizler, sonucla, turOku, turTohum, yeniTur, gunTuru, hasimYap, type Tur } from '../../shared/arena/tur';
import { modullereCevir } from '../../shared/arena/izgara';
import type { YerTur } from '../../shared/arena/savas';
import type { Huy } from '../../shared/arena/pilot';
import { ses } from '../oyun/ses';
import { parlamaAz, parlamaAzAyarla, sarsintiAyari } from '../vfx/sarsinti';
import { BOYA, GemiModel } from './gemiModel';
import { Dovus } from './dovus';
import { Hangar } from './hangar';
import { HAVA, Kare, Y } from './kare';
import { gemiResmi, parcaResmi } from './resim';
import { Karsi } from './karsi';
import { adDan, gemiOku, gemiYaz, planOku } from '../../shared/arena/paylas';
import { ACILIS, tanim, type GemiPlani, type ParcaKod } from '../../shared/arena/tanim';

const KAYIT = 'kopus.tur', REKOR = 'kopus.rekor', AD = 'kopus.ad', KONUK = 'kopus.konuk';
interface Rekor { tur: number; sampiyon: number; enUzak: number; koparilan: number; kat: number }

const BOS_REKOR: Rekor = { tur: 0, sampiyon: 0, enUzak: 0, koparilan: 0, kat: 0 };

/** Kopyalanan bağlantıların başı. localhost arkadaşta açılmaz: ev sahibinin ağdaki adresi sunucudan alınır. */
let SAYFA = `${location.origin}${location.pathname}`;
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) void fetch('/adres').then(q => q.json()).then((l: string[]) => { if (l[0]) SAYFA = `${l[0]}/`; }).catch(() => { /* geliştirme sunucusu ya da ağ yok: yerel adres kalır */ });
const HASIM = 'kopus.hasim';
const GUN = 'kopus.gun', GUN_SONUC = 'kopus.gunSonuc';
const bugun = (): string => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const oku = (k: string): string | null => { try { return localStorage.getItem(k); } catch { return null; } };
const yaz = (k: string, v: string | null): void => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* özel pencere: yalnız bu oturum */ } };

/** Geçen turu bitiren gemi; parçaları hâlâ geçerliyse. */
const hasimOku = (): Tur['eskiHasim'] => { try { const h = JSON.parse(oku(HASIM) ?? 'null') as Tur['eskiHasim'] | null, p = h && planOku(h.rakip.plan); return p ? { ...h!, rakip: { ...h!.rakip, plan: p } } : undefined; } catch { return undefined; } };
const gunSonuc = (): { gun: string; dovus: number; koparilan: number; son: boolean } | null => { try { return JSON.parse(oku(GUN_SONUC) ?? 'null'); } catch { return null; } };

/** Yollanan ve eski gemiler, en yenisi önde. */
const konuklar = (): GemiPlani[] => { try { return (JSON.parse(oku(KONUK) ?? '[]') as string[]).map(gemiOku).filter((g): g is GemiPlani => !!g); } catch { return []; } };
const konukEkle = (g: string): void => { let l: string[] = []; try { l = JSON.parse(oku(KONUK) ?? '[]'); } catch { /* bozuk liste: baştan */ } yaz(KONUK, JSON.stringify([g, ...l.filter(q => q !== g)].slice(0, 8))); };

class Oyun {
    readonly tuval = document.getElementById('tuval')!;
    readonly ui = document.getElementById('ui')!;
    readonly kare = new Kare(this.tuval as HTMLCanvasElement);
    dovus: Dovus | null = null;
    hangar: Hangar | null = null;
    tur: Tur | null = null;
    private menu: HTMLElement | null = null;
    karsi: Karsi | null = null;
    private haber = '';
    /** Bağlantıyla gelen gemi: menüden hemen dövüşülür. */
    private meydan: GemiPlani | null = null;
    private durak: HTMLElement | null = null;
    private vitrin = false;
    /** Deneme: turu yapay pilot oynar, hangarı kendi dizer. */
    private oto = new URLSearchParams(location.search).has('oto');
    private son = 0;
    hizli = 1;

    rekor(): Rekor { try { return { ...BOS_REKOR, ...JSON.parse(oku(REKOR) ?? '{}') }; } catch { return { ...BOS_REKOR }; } }

    basla(): void {
        const ac = () => ses.ac();
        addEventListener('pointerdown', ac); addEventListener('keydown', ac);
        addEventListener('keydown', e => { if (e.code === 'Escape' && this.dovus && !this.vitrin) this.durdur(!this.durak); });
        document.addEventListener('visibilitychange', () => { if (document.hidden && this.dovus && !this.vitrin && !this.durak && !this.karsi && this.dovus.s.kazanan < 0) this.durdur(true); });
        document.addEventListener('click', e => { if ((e.target as HTMLElement).closest('button')) ses.cal('tik'); });
        const q = new URLSearchParams(location.search), h = new URLSearchParams(location.hash.slice(1));
        const gelen = h.get('gemi'), g = gelen ? gemiOku(gelen) : null;
        if (g) { konukEkle(gelen!); this.meydan = g; }
        if (gelen && !g) this.haber = 'Bu bağlantıdaki gemi okunamadı.';
        const oda = h.get('oda');
        if (gelen || oda) history.replaceState(null, '', location.pathname + location.search);
        if (oda) { this.karsiAc(oda); }
        else if (q.has('dovus')) this.denemeDovus(Number(q.get('dovus') || 3), Number(q.get('t') ?? 1), q.has('bot'));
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
        this.ui.querySelectorAll('.bekle').forEach(e => e.remove());
        document.body.classList.remove('dovuste', 'vitrinde');
    }

    // ---------------------------------------------------------------- menü

    /** Arkada iki yapay pilot dövüşür. */
    menuAc(): void {
        this.karsi?.kapat(); this.karsi = null;
        this.temizle();
        this.vitrinDovus();
        const t = turOku(oku(KAYIT)), r = this.rekor(), m = document.createElement('div'), gun = bugun(), gt = turOku(oku(GUN)), gs = gunSonuc(), gk = gt?.gun === gun ? gt : null;
        m.className = 'menu';
        m.innerHTML = `<h1>KOPUŞ</h1><p>Dükkân yok. Beğendiğin silahı rakibin gemisinden koparırsın.</p>
            ${this.meydan ? `<div class="meydan"><img src="${gemiResmi(this.meydan, BOYA.rakip, 220)}" alt=""><div><h2></h2><p>Kopardığın her parçada onun adı yazar.</p><button class="ana saldir">Gemisini parçala</button></div></div>` : ''}<label>Geminin adı<input maxlength="16" spellcheck="false" value=""></label>${r.kat ? '<div class="kat"><small>Zorluk</small><button aria-label="Kolaylaştır">−</button><b></b><button aria-label="Zorlaştır">+</button></div>' : ''}
            <div class="sec">${t ? `<button class="ana devam">Devam et<small>${t.dovus}. dövüş, ${t.can} can</small></button><button class="yan yeni">Baştan başla</button>` : '<button class="ana yeni">Başla</button>'}<button class="yan karsi">Arkadaşınla oyna</button>${r.tur ? `<button class="yan gun"${gs?.gun === gun ? ' disabled' : ''}>Günün turu<small>${gs?.gun === gun ? `${gs.son ? 'Sonuna vardın' : `${gs.dovus}. dövüş`}, ${gs.koparilan} parça` : gk ? `${gk.dovus}. dövüşte kaldın` : 'Bugün herkese aynı avlar, tek deneme'}</small></button>` : ''}</div>${this.haber ? `<p class="haber">${this.haber}</p>` : ''}
            <footer>${r.tur ? `${r.tur} tur · en uzak ${r.enUzak}. dövüş · ${r.sampiyon ? `${r.sampiyon} kez sonuna kadar · ` : ''}${r.koparilan} parça koparıldı` : 'WASD uç, fareyle nişan al, sol tık ateş'}</footer>`;
        let kat = r.kat;
        const kt = m.querySelector<HTMLElement>('.kat');
        if (kt) { const y = () => { kt.querySelector('b')!.textContent = kat ? `${kat}. kat` : 'Olağan'; }; y(); const [az, cok] = kt.querySelectorAll('button'); az.onclick = () => { kat = Math.max(0, kat - 1); y(); }; cok.onclick = () => { kat = Math.min(r.kat, kat + 1); y(); }; }
        const ad = m.querySelector('input')!;
        ad.value = oku(AD) ?? 'Anka';
        const adAl = () => { const a = ad.value.trim() || 'Anka'; yaz(AD, a); return a; };
        m.querySelector<HTMLElement>('.yeni')!.onclick = () => {
            this.tur = { ...yeniTur(adAl(), Date.now() % 1_000_000_007, konuklar(), r.tur, kat), eskiHasim: hasimOku() };
            // Hiç oynamamış biri menüden doğrudan dövüşe girer; hangarı ilk parçasıyla görür
            if (r.tur === 0 && !t) this.dovuseGir(avlar(this.tur)[1]); else this.hangarAc();
        };
        m.querySelector<HTMLElement>('.karsi')!.onclick = () => { adAl(); this.odaSor(); };
        const gd = m.querySelector<HTMLElement>('.gun'), my = this.meydan;
        if (gd) gd.onclick = () => { this.tur = gk ?? gunTuru(adAl(), gun); this.hangarAc(); };
        if (my) { m.querySelector('.meydan h2')!.textContent = `${my.ad} sana gemisini yolladı`; m.querySelector<HTMLElement>('.saldir')!.onclick = () => this.meydanDovus(my, adAl()); }
        const d = m.querySelector<HTMLElement>('.devam');
        if (d) d.onclick = () => { this.tur = t; t!.gemi.ad = adAl(); this.hangarAc(); };
        this.ui.append(m);
        this.menu = m;
    }

    /** Arkadaşın yolladığı gemiyle hemen dövüş: eline aynı boyda bir gemi verilir. */
    private meydanDovus(g: GemiPlani, ad: string): void {
        const sev = denkSeviye(g), t = Date.now() % 1_000_000_007, k = konukRakip(g, sev, t), b = rakipUret(sev, 1, t + 3).plan;
        b.ad = ad;
        this.temizle();
        this.kare.hava(HAVA[t % HAVA.length], t % 9973);
        document.body.classList.add('dovuste');
        this.dovus = new Dovus(this.kare, this.ui, this.tuval, { ben: b, rakipler: [{ plan: g, huy: { ...k.huy, beceri: k.huy.beceri * 0.8 }, kacis: 1, sahip: g.ad }], ad: g.ad, seviye: sev, tohum: t, kayalar: yerUret(sev, t), ust: 'Meydan okuma', ogret: this.rekor().tur === 0 }, s => {
            const n = s.ganimet.filter(q => q.sahip).length;
            this.temizle(); this.vitrinDovus();
            const m = document.createElement('div');
            m.className = 'menu son';
            m.innerHTML = `<h1 class="${s.kazandi ? 'zafer' : ''}">${s.kazandi ? 'Parçaladın' : 'O seni parçaladı'}</h1><p></p><div class="sec"><button class="ana tur">Kendi gemini yap</button><button class="yan tekrar">Bir daha</button><button class="yan don">Menü</button></div>`;
            m.querySelector('p')!.textContent = s.kazandi ? (n ? `${adDan(g.ad)} ${n} parça kopardın.` : `${adDan(g.ad)} parça koparamadın ama kokpitini patlattın.`) : `${g.ad} hâlâ uçuyor.`;
            m.querySelector<HTMLElement>('.tur')!.onclick = () => { this.meydan = null; this.menuAc(); m.remove(); this.ui.querySelector<HTMLElement>('.menu .ana')!.click(); };
            m.querySelector<HTMLElement>('.tekrar')!.onclick = () => this.meydanDovus(g, ad);
            m.querySelector<HTMLElement>('.don')!.onclick = () => this.menuAc();
            this.ui.append(m); this.menu = m;
        });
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
        this.hangar = new Hangar(this.kare, this.ui, this.tuval, t, r => this.dovuseGir(r), () => { if (!this.oto) yaz(t.gun ? GUN : KAYIT, JSON.stringify(t)); });
        if (this.oto) setTimeout(() => this.hangar?.kendinOyna(), 500);
    }

    dovuseGir(r: Rakip): void {
        const t = this.tur!;
        t.album[t.dovus - 1] = gemiResmi(t.gemi, BOYA.ben, 150);
        this.temizle();
        this.kare.hava(HAVA[(t.dovus + r.zor + 1) % HAVA.length], r.tohum % 9973);
        document.body.classList.add('dovuste');
        this.dovus = new Dovus(this.kare, this.ui, this.tuval, {
            ben: t.gemi, rakipler: [r.plan, ...(r.ekip ?? [])].map(plan => ({ plan, huy: r.huy, boya: r.dev ? BOYA.dev : undefined, kacis: r.dev || r.konuk ? 1 : 0, sahip: r.konuk ? r.ad : undefined })), ekipCan: (r.ekip ? (r.ekip.length > 2 ? 0.45 : 0.62) : 1) * katCan(t.kat),
            otomatik: this.oto ? { beceri: 0.75, toplar: true, mesafe: 0.9, kokpit: 0.15 } : undefined, ad: r.ad, seviye: Math.min(10, t.dovus), tohum: r.tohum, kayalar: yerUret(t.dovus, r.tohum), yer: r.yer, sahipsiz: r.yer === 'mezarlik' ? sahipsizler(t) : undefined,
            ust: `${t.dovus}. dövüş`, ogret: t.dovus === 1,
        }, s => {
            sonucla(t, s.kazandi, s.ganimet, s.kalan, s.sure);
            if (!s.kazandi && t.dovus > 1) t.hasim = hasimYap(t, r);
            if (t.bitti) this.turBitti(); else { yaz(t.gun ? GUN : KAYIT, JSON.stringify(t)); this.hangarAc(); }
        });
    }

    private turBitti(): void {
        const t = this.tur!, r = this.rekor(), son = t.bitti === 'sampiyon';
        yaz(t.gun ? GUN : KAYIT, null);
        if (t.gun) yaz(GUN_SONUC, JSON.stringify({ gun: t.gun, dovus: t.dovus, koparilan: t.koparilan, son }));
        yaz(REKOR, JSON.stringify({ tur: r.tur + 1, sampiyon: r.sampiyon + +son, enUzak: Math.max(r.enUzak, Math.min(DOVUS_SAYISI, t.dovus)), koparilan: r.koparilan + t.koparilan, kat: son ? Math.max(r.kat, t.kat + 1) : r.kat }));
        const hs = son || !t.hasim ? null : t.hasim;
        yaz(HASIM, hs && JSON.stringify({ dovus: t.dovus, rakip: hs }));
        const yeni = ACILIS[r.tur + 1] ?? [];
        const kod = gemiYaz(t.gemi);
        if (t.dovus >= 4) konukEkle(kod);   // eski gemin bir gün karşına çıkar
        this.temizle();
        this.vitrinDovus();
        const m = document.createElement('div');
        m.className = 'menu son';
        m.innerHTML = `<h1 class="${son ? 'zafer' : ''}">${son ? 'Hepsini parçaladın' : `${t.dovus}. dövüşte düştün`}</h1><p>${t.koparilan} parça kopardın, ${t.galibiyet} gemi indirdin. ${Math.floor(t.sure / 60)} dakika ${Math.round(t.sure % 60)} saniye savaştın.</p>
            <div class="album">${t.album.filter(Boolean).map((u, i) => `<figure><img src="${u}" alt=""><figcaption>${i + 1}</figcaption></figure>`).join('')}</div>
            ${hs ? `<div class="hasimlik"><img src="${gemiResmi(hs.plan, hs.dev ? BOYA.dev : BOYA.rakip, 200)}" alt=""><p><b>${hs.ad}</b> ${hs.hasim} parçanı taktı.<br>Sonraki turda, ${t.dovus}. dövüşte karşında.</p></div>` : ''}${yeni.length ? `<div class="acilan"><small>Sıradaki turda bu parçalar da gemilerde görülecek</small>${yeni.map(k => `<span><img src="${parcaResmi(k as ParcaKod, 0, BOYA.rakip)}" alt=""><b>${tanim(k as ParcaKod).ad}</b></span>`).join('')}</div>` : ''}${son ? `<p class="haber">${t.kat + 1}. kat açıldı: rakipler daha dayanıklı ve daha usta.</p>` : ''}
            <div class="sec"><button class="ana yeni">Bir tur daha</button>${t.gun ? '<button class="yan sonuc">Günün sonucunu kopyala</button>' : ''}<button class="yan kart2">Resmini kaydet</button><button class="yan yolla">Gemini arkadaşına yolla</button><button class="yan don">Menü</button></div>`;
        const sn = m.querySelector<HTMLElement>('.sonuc');
        if (sn) sn.onclick = () => void this.kopyala(`KOPUŞ, günün turu ${t.gun!.split('-').reverse().join('.')}: ${son ? 'sonuna vardım' : `${t.dovus}. dövüşte düştüm`}, ${t.koparilan} parça kopardım. ${SAYFA}`, sn, 'Kopyalandı');
        m.querySelector<HTMLElement>('.kart2')!.onclick = e => void this.avKarti(t, son, e.currentTarget as HTMLElement);
        m.querySelector<HTMLElement>('.yolla')!.onclick = e => void this.kopyala(`${SAYFA}#gemi=${kod}`, e.currentTarget as HTMLElement, 'Bağlantı kopyalandı');
        m.querySelector<HTMLElement>('.yeni')!.onclick = () => { this.tur = { ...yeniTur(t.gemi.ad, Date.now() % 1_000_000_007, konuklar(), r.tur + 1, son ? t.kat + 1 : t.kat), eskiHasim: hasimOku() }; this.hangarAc(); };
        m.querySelector<HTMLElement>('.don')!.onclick = () => this.menuAc();
        this.ui.append(m);
        this.menu = m;
    }

    /** Tek resim: gemi, büyüyüşü ve kimden ne koparıldığı. */
    private async avKarti(t: Tur, son: boolean, d: HTMLElement): Promise<void> {
        const c = document.createElement('canvas'), W = c.width = 1200, H = c.height = 675, x = c.getContext('2d')!;
        const res = (u: string) => new Promise<HTMLImageElement>(r => { const i = new Image(); i.onload = () => r(i); i.src = u; });
        const g = x.createRadialGradient(780, 300, 40, 700, 320, 900); g.addColorStop(0, '#1d2c49'); g.addColorStop(0.5, '#0b1222'); g.addColorStop(1, '#04060c');
        x.fillStyle = g; x.fillRect(0, 0, W, H);
        for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(200,220,255,${Math.random() * 0.6})`; x.fillRect(Math.random() * W, Math.random() * H, 1.5, 1.5); }
        const b = await res(gemiResmi(t.gemi, BOYA.ben, 900)); x.drawImage(b, 560, 20, 620, 620);
        const yazi = (s: string, px: number, py: number, b2: number, r: string, k = 700) => { x.font = `${k} ${b2}px Bahnschrift, 'DIN Alternate', 'Segoe UI', sans-serif`; x.fillStyle = r; x.fillText(s, px, py); };
        yazi(t.gemi.ad, 56, 120, 78, '#fff'); yazi(son ? 'Hepsini parçaladı' : `${t.dovus}. dövüşte düştü`, 58, 166, 28, son ? '#ffd35a' : '#ff8a94', 600);
        yazi(`${t.koparilan} parça kopardı, ${t.galibiyet} gemi indirdi`, 58, 206, 22, '#a9b8cd', 400);
        const sah = [...new Set([...t.gemi.yerler.map(y => y.esya), ...t.ambar].filter(e => e.sahip).map(e => `${tanim(e.kod).ad}: ${adDan(e.sahip!)}`))].slice(0, 4);
        sah.forEach((s, i) => yazi(s, 58, 260 + i * 32, 22, '#8ff5dc', 500));
        const l = t.album.filter(Boolean), en = Math.min(96, 560 / Math.max(1, l.length));
        for (const [i, u] of l.entries()) x.drawImage(await res(u), 52 + i * en, H - 70 - en, en, en);
        yazi('KOPUŞ', 56, H - 28, 30, '#fff'); yazi('Beğendiğin silahı rakibin gemisinden kopar', 176, H - 30, 18, '#8b9ab0', 400);
        const p = await new Promise<Blob | null>(r => c.toBlob(r, 'image/png'));
        if (!p) return;
        const a = document.createElement('a'); a.href = URL.createObjectURL(p); a.download = `kopus-${t.gemi.ad}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
        d.textContent = 'Kaydedildi';
    }

    private async kopyala(m: string, d: HTMLElement, oldu: string): Promise<void> {
        try { await navigator.clipboard.writeText(m); d.textContent = oldu; } catch { const i = document.createElement('input'); i.value = m; i.readOnly = true; i.className = 'adres'; d.replaceWith(i); i.select(); }
    }

    // ---------------------------------------------------------------- canlı karşılaşma

    private odaSor(): void {
        const d = document.createElement('div');
        d.className = 'bekle';
        d.innerHTML = '<h2>Arkadaşınla oyna</h2><div class="ikili"><button class="ana ortak">Aynı takımda<small>On dövüş, avı birlikte seçersiniz. Kapan alır.</small></button><button class="ana duello">Karşı karşıya<small>Aynı parçalarla başlarsınız. Üç raunt alan kazanır.</small></button></div><form><input maxlength="4" placeholder="Oda kodu" aria-label="Oda kodu" autocomplete="off"><button class="yan">Odaya gir</button></form><button class="yan geri">Geri</button>';
        d.querySelector<HTMLElement>('.ortak')!.onclick = () => this.karsiAc(undefined, true);
        d.querySelector<HTMLElement>('.duello')!.onclick = () => this.karsiAc();
        d.querySelector('form')!.onsubmit = e => { e.preventDefault(); const k = d.querySelector('input')!.value.trim(); if (k.length === 4) this.karsiAc(k); };
        d.querySelector<HTMLElement>('.geri')!.onclick = () => d.remove();
        this.ui.append(d);
    }
    private karsiAc(kod?: string, ortak = false): void {
        this.karsi?.kapat();
        const bekle = (yazi: string, k?: string, dugme = 'Vazgeç'): void => {
            this.ui.querySelectorAll('.bekle').forEach(e => e.remove());
            if (!this.dovus && !this.hangar) this.vitrinDovus();
            const d = document.createElement('div');
            d.className = 'bekle';
            const adres = `${SAYFA}#oda=${k}`;
            d.innerHTML = `<h2>${yazi}</h2>${k ? `<div class="kod">${k}</div><p>Arkadaşın bu kodu yazsın ya da bağlantıyı açsın.</p><button class="ana kopya">Bağlantıyı kopyala</button>` : ''}<button class="yan geri">${dugme}</button>`;
            const c = d.querySelector<HTMLElement>('.kopya');
            if (c) c.onclick = () => void this.kopyala(adres, c, 'Kopyalandı');
            d.querySelector<HTMLElement>('.geri')!.onclick = () => this.menuAc();
            this.ui.append(d);
        };
        this.karsi = new Karsi(oku(AD) ?? 'Anka', {
            bekle: (y, k) => bekle(y, k),
            hata: y => { this.karsi?.kapat(); this.karsi = null; this.temizle(); bekle(y, undefined, 'Menü'); },
            belli: () => !!this.dovus && !this.vitrin && this.dovus.s.kazanan >= 0,
            dostGitti: () => { const y = this.ui.querySelector<HTMLButtonElement>('.menu.son .yeni'); if (y) { y.disabled = true; y.textContent = 'Arkadaşın ayrıldı'; } else if (this.ui.querySelector('.bekle')) { this.temizle(); bekle('Arkadaşın ayrıldı.', undefined, 'Menü'); } },
            hangar: (t, k) => { this.temizle(); this.kare.hava(HAVA[k.raunt % HAVA.length], k.raunt * 7 + 1); this.hangar = new Hangar(this.kare, this.ui, this.tuval, t, () => { /* av yok */ }, () => { /* kayıt yok */ }, k); },
            dovus: (k, b) => { this.temizle(); this.kare.hava(HAVA[k.tohum % HAVA.length], k.tohum % 9973); document.body.classList.add('dovuste'); this.dovus = new Dovus(this.kare, this.ui, this.tuval, new URLSearchParams(location.search).has('otokarsi') ? { ...k, otomatik: { beceri: 0.7, toplar: true, mesafe: 0.9, kokpit: 0.2 } } : k, b); },
            son: (kz, a, b, r, y) => {
                this.temizle(); this.vitrinDovus();
                const m = document.createElement('div');
                m.className = 'menu son';
                m.innerHTML = `<h1 class="${kz ? 'zafer' : ''}">${kz ? 'Kazandın' : 'Kaybettin'}</h1><p>${r} ile ${a} - ${b}.</p><div class="sec"><button class="ana yeni">Rövanş</button><button class="yan don">Menü</button></div>`;
                m.querySelector<HTMLElement>('.yeni')!.onclick = () => { m.remove(); this.menu = null; y(); };
                m.querySelector<HTMLElement>('.don')!.onclick = () => this.menuAc();
                this.ui.append(m); this.menu = m;
            },
            turSon: (t, r) => {
                this.temizle(); this.vitrinDovus();
                const m = document.createElement('div'), son = t.bitti === 'sampiyon';
                m.className = 'menu son';
                m.innerHTML = `<h1 class="${son ? 'zafer' : ''}">${son ? 'Hepsini parçaladınız' : `${t.dovus}. dövüşte düştünüz`}</h1><p>${r} ile ${t.galibiyet} gemi indirdiniz. Sen ${t.koparilan} parça kaptın.</p><div class="sec"><button class="yan don">Menü</button></div>`;
                m.querySelector<HTMLElement>('.don')!.onclick = () => this.menuAc();
                this.ui.append(m); this.menu = m;
            },
        }, ortak);
        void this.karsi.ac(kod);
    }

    private durdur(ac: boolean): void {
        if (!this.dovus) return;
        this.dovus.durak = ac && !this.karsi;   // canlı karşılaşma durmaz
        document.body.classList.toggle('dovuste', !ac);
        this.durak?.remove(); this.durak = null;
        if (!ac) return;
        const d = document.createElement('div');
        d.className = 'durak';
        d.innerHTML = `<h2>${this.karsi ? 'Dövüş sürüyor' : 'Durdu'}</h2><p class="tuslar"><kbd>WASD</kbd> uç <kbd>Fare</kbd> nişan <kbd>Sol tık</kbd> ateş, parçaya tıklarsan kilitlenir <kbd>Sağ tık</kbd> kilidi bırak <kbd>Shift</kbd> atılma <kbd>1</kbd>-<kbd>4</kbd> beceri</p><label>Ses<input type="range" min="0" max="100" value="${Math.round(ses.ayar.ana * 100)}"></label><label class="kutucuk"><input type="checkbox" class="sars"${sarsintiAyari() > 0 ? ' checked' : ''}>Ekran sarsıntısı</label><label class="kutucuk"><input type="checkbox" class="parl"${parlamaAz() ? ' checked' : ''}>Parlamaları azalt</label><button class="ana">Devam et</button><button class="yan">Turu bırak</button>`;
        d.querySelector<HTMLInputElement>('.sars')!.onchange = e => { const v = (e.target as HTMLInputElement).checked ? 70 : 0; sarsintiAyari(v); this.kare.sarsinti.carpan = v / 100; };
        d.querySelector<HTMLInputElement>('.parl')!.onchange = e => parlamaAzAyarla((e.target as HTMLInputElement).checked);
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
        this.dovus = new Dovus(this.kare, this.ui, this.tuval, { ben: b.plan, rakipler: [{ plan: r.plan, huy: r.huy }], seviye: sev, tohum: t, kayalar: yerUret(sev, t), yer: (new URLSearchParams(location.search).get('yer') ?? undefined) as YerTur | undefined, sahipsiz: new URLSearchParams(location.search).get('yer') === 'mezarlik' ? sahipsizler({ ...yeniTur('x', t), dovus: sev }) : undefined, ust: `Dövüş ${sev}`, otomatik: bot ? { ...b.huy, beceri: 0.8 } : undefined }, s => console.log('bitti', JSON.stringify(s)));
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
