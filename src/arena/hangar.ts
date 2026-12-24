// Hangar: gemi, ambar ve sıradaki avlar tek ekranda. Parça 3B geminin üstüne sürüklenir; ızgara geminin kendisidir.

import * as THREE from 'three';
import { BOY, EN, HUCRE, RENK, tanim, type Esya, type ParcaKod, type Yer } from '../../shared/arena/tanim';
import { anahtar, donebilir, modullereCevir, ozet, saniyelik, sekil, sigar, yerHucre, type Hucre, type Modul } from '../../shared/arena/izgara';
import { parcaDegeri } from '../../shared/arena/pilot';
import { TEMA, type Rakip } from '../../shared/arena/uretec';
import { AMBAR, CAN, DOVUS_SAYISI, ambara, ambaraBirles, avlar, bagsizlar, besinOrani, besle, birlesir, kendinDiz, koy, secimAl, type Tur, tasima, tasinir, ustaDiz } from '../../shared/arena/tur';
import { ses } from '../oyun/ses';
import { sesEk } from './sesEk';
import { BOYA, GemiModel } from './gemiModel';
import { Cerceve, ISIK, IsikCiz } from './isikCiz';
import { Y, type Kare } from './kare';
import { gemiResmi, parcaResmi } from './resim';
import { RAUNT, type KarsiBilgi } from './karsi';
import { adDan } from '../../shared/arena/paylas';

const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
const TUR_AD = { cekirdek: '', govde: 'Gövde', silah: 'Silah', destek: 'Destek', motor: 'Motor', beceri: 'Beceri', pasif: 'Sistem' } as const;
const ZOR_AD = ['Kolay', 'Denk', 'Zor'];
const YER_AD = { mezarlik: 'Mezarlık: ortada sahipsiz parçalar yüzüyor', gunes: 'Kara güneş: her şeyi kendine çeker', mayin: 'Mayın tarlası: ikinize de patlar' } as const;

export class Hangar {
    private kok = new THREE.Group();
    private gemi = new GemiModel(BOYA.ben);
    private hayalet: GemiModel | null = null;
    private izgara: THREE.InstancedMesh;
    private yerC: Cerceve; private bagsizC: Cerceve; private ustC: Cerceve;
    private isik: IsikCiz;
    private el: HTMLElement;
    private moduller: Modul[] = [];
    private parla = new Map<number, number>();
    private tut: { esya: Esya; d: 0 | 1; aday: Yer | null; ustunde: Yer | null; ambarda: Esya | null; besle: boolean; bx: number; by: number; oynadi: boolean } | null = null;
    private fx = 0; private fy = 0;
    private av: Rakip[] = [];
    private don: (() => void)[] = [];
    private taban = { can: 0, hiz: 0, guc: 0 };
    private kapali = false;
    private kalan = -1;

    constructor(private kare: Kare, private ui: HTMLElement, private tuval: HTMLElement, private tur: Tur, private avla: (r: Rakip) => void, private kaydet: () => void, private karsi?: KarsiBilgi) {
        kare.sahne.add(this.kok);
        this.gemi.g.position.y = Y; this.gemi.g.rotation.y = Math.PI;
        this.kok.add(this.gemi.g);
        this.isik = new IsikCiz(this.kok as unknown as THREE.Scene);
        // Her hücrenin köşesinde küçük artı: gemi önde kalır, ızgara sürüklerken belirir
        const arti = new THREE.BufferGeometry(), v: number[] = [];
        for (const [a, b] of [[1.6, 0.16], [0.16, 1.6]]) v.push(-a, 0, -b, -a, 0, b, a, 0, b, -a, 0, -b, a, 0, b, a, 0, -b);
        arti.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
        this.izgara = new THREE.InstancedMesh(arti, new THREE.MeshBasicMaterial({ color: 0x8fd0ff, transparent: true, opacity: 0.2, depthWrite: false }), (2 * EN + 2) * (2 * BOY + 2));
        const m = new THREE.Matrix4();
        let i = 0;
        for (let x = -EN; x <= EN + 1; x++) for (let z = -BOY; z <= BOY + 1; z++) this.izgara.setMatrixAt(i++, m.makeTranslation((x - 0.5) * HUCRE, Y - 5, (z - 0.5) * HUCRE));
        this.kok.add(this.izgara);
        this.yerC = new Cerceve(this.gemi.g, 0x5fe88c, 0.22); this.bagsizC = new Cerceve(this.gemi.g, 0xff4d5e, 0.16); this.ustC = new Cerceve(this.gemi.g, 0x4fd6ff, 0.1);
        this.el = document.createElement('div');
        this.el.className = 'hangar';
        ui.append(this.el);
        this.av = karsi && !karsi.oy ? [] : avlar(tur);
        this.taban = ozet(tur.gemi);
        this.kur();
        this.yenile();
        const ek = (h: Window | HTMLElement, ad: string, f: (e: never) => void) => { h.addEventListener(ad, f as EventListener); this.don.push(() => h.removeEventListener(ad, f as EventListener)); };
        ek(window, 'pointermove', (e: PointerEvent) => { this.fx = e.clientX; this.fy = e.clientY; if (this.tut && Math.hypot(e.clientX - this.tut.bx, e.clientY - this.tut.by) > 6) this.tut.oynadi = true; this.adayBul(); });
        ek(window, 'pointerup', () => this.birak());
        ek(tuval, 'pointerdown', (e: PointerEvent) => { this.fx = e.clientX; this.fy = e.clientY; if (this.tur.secim || this.kapali) return; const y = this.altinda(); if (!y || y.esya.kod === 'kokpit') return; if (e.button === 2) { this.ambaraAl(y.esya); return; } this.al(y.esya, y.d); });
        ek(tuval, 'contextmenu', (e: Event) => e.preventDefault());
        ek(window, 'keydown', (e: KeyboardEvent) => { if (e.code === 'KeyR' && this.tut && donebilir(this.tut.esya.kod)) { this.tut.d = this.tut.d ? 0 : 1; ses.cal('parca_don'); this.hayaletKur(); this.adayBul(); } });
        kare.egim = 0.13; kare.uzak = 330; kare.don = 0; kare.bak.set(0, 0, 0);
    }

    // ---------------------------------------------------------------- ekran

    private kur(): void {
        const t = this.tur;
        this.el.innerHTML = `
            ${this.karsi && !this.karsi.oy ? `<header class="skor"><b>${t.gemi.ad}</b><span>${this.karsi.skor[0]}</span><small>${RAUNT} alan kazanır</small><span>${this.karsi.skor[1]}</span><b>${this.karsi.rakip}</b></header>` : `<header><b>${t.gemi.ad}</b><div class="yol">${Array.from({ length: DOVUS_SAYISI }, (_, i) => `<i class="${i + 1 < t.dovus ? 'gecti' : i + 1 === t.dovus ? 'simdi' : ''}${[5, 10].includes(i + 1) ? ' dev' : ''}"></i>`).join('')}</div><span class="canlar" title="Kalan can">${Array.from({ length: CAN }, (_, i) => `<i class="${i < t.can ? 'var' : ''}"></i>`).join('')}</span></header>`}
            <section class="ambar"><h2>Ambar</h2><div class="raf"></div><div class="dugmeler"><button class="ikincil diz">Benim yerime diz</button></div></section>
            <section class="olcu"></section>
            <section class="avlar">${this.karsi && !this.karsi.oy ? `<h2>${this.karsi.raunt}. raunt</h2><p class="karsi-not">${this.karsi.raunt === 1 ? 'İkinizin de elinde aynı parçalar var.' : 'Kopardıkların sende kaldı.'} Gemini diz, hazır olunca başla.</p><button class="ana hazirim">Hazırım<small></small></button>` : `<h2>${this.karsi ? `${this.karsi.rakip} ile sıradaki avınız` : 'Sıradaki avın'}</h2><div class="kartlar"></div>`}</section>
            <div class="bilgi"></div><div class="surukle"></div>`;
        this.el.querySelector<HTMLElement>('.diz')!.onclick = () => { if (this.kapali) return; const n = kendinDiz(this.tur); if (n) { sesEk.takma(2); for (const y of this.tur.gemi.yerler.slice(-n)) this.parlat(y.esya.id); } else ses.cal('parca_uymaz'); this.yenile(); };
        const hz = this.el.querySelector<HTMLButtonElement>('.hazirim');
        if (hz) hz.onclick = () => { if (this.tur.secim) return; this.kalan = -1; this.kapali = true; hz.disabled = true; hz.textContent = 'Arkadaşın diziyor'; this.karsi!.hazir(); };
        this.kalan = this.karsi?.sure ?? -1;
        const k = this.el.querySelector('.kartlar') ?? document.createElement('div');
        this.av.forEach((r, i) => {
            const b = document.createElement('button');
            b.className = `kart z${r.zor + 1}`;
            if (r.dev) b.classList.add('dev');
            if (r.konuk) b.classList.add('konuk');
            if (r.hasim) b.classList.add('hasim');
            const p = [r.plan, ...(r.ekip ?? [])].flatMap(q => q.yerler).filter(y => !['kokpit', 'kiris', 'uzunkiris'].includes(y.esya.kod)).sort((a, c) => parcaDegeri({ ...c.esya, yan: 0 }) - parcaDegeri({ ...a.esya, yan: 0 })), gor = new Map<ParcaKod, Esya>();
            for (const y of p) if (!gor.has(y.esya.kod)) gor.set(y.esya.kod, y.esya);
            b.innerHTML = `<img class="gemi" src="${gemiResmi(r.plan, r.dev ? BOYA.dev : BOYA.rakip, 300)}" alt=""><div><b>${r.ad}</b><small>${r.hasim ? `${t.deneme ? 'Seni yendi' : 'Geçen turunu bitirdi'}, ${r.hasim} parçanı taktı` : r.konuk ? 'Bir oyuncunun gemisi' : r.dev ? `Dev · ${tanim(r.dev).ad} taşıyor, bir kez kaçar` : r.ekip ? `${r.ekip.length + 1} gemi birden` : t.dovus === 1 ? 'Acemi' : `${ZOR_AD[r.zor + 1]} · ${TEMA[r.tema].ad}`}</small>${r.yer ? `<small class="yer">${YER_AD[r.yer]}</small>` : ''}<div class="esyalar">${[...gor.values()].slice(0, 5).map(e => `<span${[...t.ambar, ...t.gemi.yerler.map(y => y.esya)].some(q => birlesir(q, e)) ? ' class="es"' : ''} data-kod="${e.kod}" data-renk="${e.renk}" style="--r:${hex(RENK[e.renk])}"><img src="${parcaResmi(e.kod, e.renk, BOYA.rakip)}" alt=""></span>`).join('')}</div></div>`;
            b.onclick = () => { if (this.kapali || this.tur.secim) return; this.kapali = true; ses.cal('kilit'); if (this.karsi?.oy) { b.classList.add('secili'); this.karsi.oy(i); } else this.avla(r); };
            b.onpointerenter = () => ses.cal('tik');
            k.append(b);
            void i;
        });
        this.el.addEventListener('pointerover', e => { const s = (e.target as HTMLElement).closest<HTMLElement>('[data-kod]'); if (s && !this.tut) this.bilgiGoster(s.dataset.kod as ParcaKod, Number(s.dataset.renk), null, s.dataset.sahip); else if (!s && !this.tut) this.bilgiGizle(); });
    }

    /** Plan değişince: 3B gemi, ambar ve ölçüler yeniden. */
    private yenile(): void {
        const t = this.tur;
        this.moduller = modullereCevir(t.gemi, 1, true);
        this.gemi.kur(this.moduller);
        const bz = bagsizlar(t);
        this.bagsizC.goster(bz.length ? bz.flatMap(y => yerHucre(y).flatMap(([x, z]) => (x ? [[x, z], [-x, z]] : [[x, z]]) as Hucre[])) : null);
        const raf = this.el.querySelector<HTMLElement>('.raf')!;
        raf.innerHTML = '';
        for (const e of [...t.ambar].sort((a, b) => b.renk - a.renk || a.kod.localeCompare(b.kod))) {
            const d = document.createElement('div');
            d.className = 'esya'; d.dataset.kod = e.kod; d.dataset.renk = String(e.renk); if (e.sahip) d.dataset.sahip = e.sahip; d.style.setProperty('--r', hex(RENK[e.renk]));
            const es = [...t.ambar, ...t.gemi.yerler.map(y => y.esya)].some(q => birlesir(q, e));
            d.innerHTML = `<img src="${parcaResmi(e.kod, e.renk)}" alt="${tanim(e.kod).ad}">${es ? '<u title="Aynısı var: üst üste koyunca birleşir"></u>' : ''}`;
            d.onpointerdown = q => { q.preventDefault(); this.fx = q.clientX; this.fy = q.clientY; if (!this.tur.secim && !this.kapali) this.al(e, 0); };
            d.onpointerenter = () => { if (this.tut) this.tut.ambarda = e; };
            d.onpointerleave = () => { if (this.tut?.ambarda === e) this.tut.ambarda = null; };
            raf.append(d);
        }
        if (raf.children.length && t.dovus <= 2 && !t.secim) raf.insertAdjacentHTML('beforeend', '<p class="bos">Parçayı tutup geminin üstüne sürükle. Yana koyduğun iki yana da çıkar.</p>');
        if (!raf.children.length) raf.innerHTML = '<p class="bos">Ambar boş.<br>Rakipten kopardıkların buraya iner.</p>';
        this.el.querySelector<HTMLElement>('.diz')!.style.display = t.dovus <= 4 || this.karsi ? '' : 'none';
        this.olcuYaz();
        this.kaydet();
        if (t.secim) this.secimGoster();
    }

    private olcuYaz(): void {
        const o = ozet(this.tur.gemi), satir = (ad: string, v: number, e: number, tavan: number) => { const f = v - e; return `<div><small>${ad}</small><b>${v}</b>${f ? `<em class="${f > 0 ? 'art' : 'azal'}">${f > 0 ? '+' : ''}${f}</em>` : ''}<span><i style="transform:scaleX(${Math.min(1, v / tavan)})"></i></span></div>`; };
        this.el.querySelector('.olcu')!.innerHTML = satir('Can', o.can, this.taban.can, 5200) + satir('Hız', o.hiz, this.taban.hiz, 190) + satir('Ateş', o.guc, this.taban.guc, 900);
        const bz = bagsizlar(this.tur).length, tq = tasima(this.tur), dolu = tq.var_ >= tq.en;
        this.el.querySelector('.olcu')!.insertAdjacentHTML('afterbegin', `<div class="tasi${dolu ? ' dolu' : ''}"><small>Parça</small><b>${tq.var_}<i>/${tq.en}</i></b><span><i style="transform:scaleX(${Math.min(1, tq.var_ / tq.en)})"></i></span></div>`);
        if (dolu && tq.en < 22 && this.tur.ambar.some(e => !tasinir(this.tur, e))) this.el.querySelector('.olcu')!.insertAdjacentHTML('beforeend', '<p class="yedir">Yer kalmadı. Fazlasını kokpitin üstüne bırak: yutar, daha çok parça taşır.</p>');
        if (bz) this.el.querySelector('.olcu')!.innerHTML += `<p>${bz === 1 ? 'Bir parça' : `${bz} parça`} kokpite bağlı değil, uçmaz.</p>`;
    }

    private secimGoster(): void {
        const t = this.tur, d = document.createElement('div');
        d.className = 'secim';
        const z = t.secimNeden === 'yandi', rn = t.secimNeden === 'raunt';
        d.innerHTML = `<h1>${z ? 'Hepsi yandı' : rn ? 'Rauntu aldın' : 'Yenildin, güçlenerek dön'}</h1><p>${z ? 'Hiçbir parça kurtaramadın. Küllerden birini al. Bir dahaki sefere kirişi önce kes.' : rn ? 'Bir parça seç.' : `${this.karsi && !this.karsi.oy ? 'Rakibin bunu alamıyor.' : t.can === 1 ? 'Son canın.' : `${t.can} canın kaldı.`} Birini al, yeniden dene.`}</p><div></div>`;
        t.secim!.forEach((e, i) => {
            const b = document.createElement('button');
            b.style.setProperty('--r', hex(RENK[e.renk])); b.style.animationDelay = `${i * 0.08}s`;
            b.innerHTML = `<img src="${parcaResmi(e.kod, e.renk)}" alt=""><b>${tanim(e.kod).ad}</b><small>${TUR_AD[tanim(e.kod).tur]}</small><p>${tanim(e.kod).ne}.</p>`;
            b.onclick = () => { secimAl(t, i); ses.cal('ganimet'); d.remove(); this.yenile(); };
            d.querySelector('div')!.append(b);
        });
        this.el.querySelector('.secim')?.remove();
        this.el.append(d);
    }

    private bilgiGoster(kod: ParcaKod, renk: number, m: Modul | null, sahip?: string): void {
        const t = tanim(kod), b = this.el.querySelector<HTMLElement>('.bilgi')!, s = m?.silah;
        const ek = s && t.tur === 'silah' ? `<p class="sayi">Saniyede ${Math.round(saniyelik(s) * (m!.yan ? 2 : 1))} hasar${s.destekler.length ? `<br><em>${s.destekler.map(d => tanim(d).ad).join(', ')} bağlı</em>` : '<br>Bağlı destek yok'}${s.ucta ? '<br><em>Kiriş ucunda: daha sert vurur</em>' : ''}</p>` : '';
        b.innerHTML = `<b style="color:${hex(RENK[renk])}">${t.ad}</b><small>${TUR_AD[t.tur]}${t.bekleme ? ` · ${t.bekleme.toFixed(0)} sn` : ''}</small><p>${t.ne}.</p>${ek}${kod === 'kokpit' ? `<p class="sayi">İstemediğin parçayı buraya bırak: kokpit yutar, sağlamlaşır.</p><span class="besin"><i style="transform:scaleX(${besinOrani(this.tur)})"></i></span>` : ''}${sahip ? `<p class="sahip">${adDan(sahip)} koparıldı</p>` : ''}`;
        b.classList.add('acik');
        const x = Math.min(innerWidth - 270, this.fx + 22), y = Math.min(innerHeight - 170, this.fy + 18);
        b.style.transform = `translate(${x}px, ${y}px)`;
    }
    private bilgiGizle(): void { this.el.querySelector('.bilgi')!.classList.remove('acik'); }

    // ---------------------------------------------------------------- sürükleme

    /** İmlecin altındaki ızgara konumu (hücre, kesirli). Gemi ekranda yukarı bakar. */
    private hucre(): { x: number; z: number } { const p = { x: 0, z: 0 }; this.kare.duzlem(this.fx, this.fy, p, Y + 2); return { x: -p.x / HUCRE, z: -p.z / HUCRE }; }
    private altinda(): Yer | null {
        const h = this.hucre(), k = anahtar(Math.round(h.x), Math.round(h.z));
        if (Math.abs(h.x) > EN + 0.5 || Math.abs(h.z) > BOY + 0.5) return null;
        return this.tur.gemi.yerler.find(y => yerHucre(y).some(([x, z]) => anahtar(x, z) === k || anahtar(-x, z) === k)) ?? null;
    }
    private panelde(): boolean { const r = this.el.querySelector('.ambar')!.getBoundingClientRect(); return this.fx < r.right + 6; }

    private al(e: Esya, d: 0 | 1): void {
        this.tut = { esya: e, d, aday: null, ustunde: null, ambarda: null, besle: false, bx: this.fx, by: this.fy, oynadi: false };
        ses.cal('parca_al');
        this.bilgiGizle();
        const s = this.el.querySelector<HTMLElement>('.surukle')!;
        s.innerHTML = `<img src="${parcaResmi(e.kod, e.renk)}" alt="">`;
        this.el.classList.add('tutuyor');
        this.hayaletKur();
        this.adayBul();
    }
    private hayaletKur(): void { this.hayalet?.sok(); this.hayalet = null; if (!this.tut) return; this.hayalet = new GemiModel(BOYA.ben); this.hayalet.g.position.y = Y + 7; this.hayalet.g.rotation.y = Math.PI; this.hayalet.g.visible = false; this.kok.add(this.hayalet.g); }

    private adayBul(): void {
        const t = this.tut, s = this.el.querySelector<HTMLElement>('.surukle')!;
        if (!t) {
            s.style.opacity = '0';
            if (this.tur.secim) return;
            const y = (document.elementFromPoint(this.fx, this.fy) === this.tuval) ? this.altinda() : null;
            if (y) { this.ustC.goster(yerHucre(y).flatMap(([x, z]) => (x ? [[x, z], [-x, z]] : [[x, z]]) as Hucre[]), this.kare.t); this.bilgiGoster(y.esya.kod, y.esya.renk, this.moduller.find(m => m.esya === y.esya.id) ?? null, y.esya.sahip); }
            else { this.ustC.goster(null); if (document.elementFromPoint(this.fx, this.fy) === this.tuval) this.bilgiGizle(); }
            return;
        }
        this.ustC.goster(null);
        const h = this.hucre(), sk = sekil(t.esya.kod, t.d), en = Math.max(...sk.map(q => q[0])) + 1, boy = Math.max(...sk.map(q => q[1])) + 1, ic = !this.panelde() && Math.abs(h.x) < EN + 1.5 && Math.abs(h.z) < BOY + 1.5;
        t.ustunde = null; t.aday = null; t.besle = false;
        if (ic) {
            const u = this.altinda();
            if (u && birlesir(u.esya, t.esya)) t.ustunde = u;
            else if (u?.esya.kod === 'kokpit' && u.esya.renk < 4) { t.ustunde = u; t.besle = true; }
            else {
                // İmlece en yakın yer; gemiye değen ve boş olan yerler çeker
                const ox = Math.abs(h.x) - (en - 1) / 2, oz = h.z - (boy - 1) / 2, eski = this.tur.gemi.yerler.find(q => q.esya === t.esya), dolu = new Set(this.tur.gemi.yerler.filter(q => q !== eski).flatMap(q => yerHucre(q).flatMap(([a, b]) => [anahtar(a, b), anahtar(-a, b)])));
                let enP = 1e9;
                for (let x = 0; x <= EN; x++) for (let z = Math.round(oz) - 2; z <= Math.round(oz) + 2; z++) {
                    const uz = Math.hypot(x === 0 ? Math.abs(h.x) : x - ox, z - oz);
                    if (uz > 2.1 || (x === 0 && en % 2 === 0)) continue;
                    const y: Yer = { esya: t.esya, x, z, d: t.d }, si = sigar(this.tur.gemi, y, eski), de = si && yerHucre(y).some(([a, b]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([p, q]) => dolu.has(anahtar(a + p, b + q))));
                    const p = uz + (si ? 0 : 3) + (de ? 0 : 1.1);
                    if (p < enP) { enP = p; t.aday = y; }
                }
            }
        }
        const eski = this.tur.gemi.yerler.find(y => y.esya === t.esya), y = t.ustunde ?? t.aday;
        const ol = !!t.ustunde || (!!t.aday && sigar(this.tur.gemi, t.aday, eski) && tasinir(this.tur, t.esya));
        this.yerC.renk(t.besle ? 0x5fd0ff : t.ustunde ? 0xffd35a : ol ? 0x5fe88c : 0xff4d5e);
        this.yerC.goster(y ? yerHucre(y).flatMap(([a, b]) => (a ? [[a, b], [-a, b]] : [[a, b]]) as Hucre[]) : null, this.kare.t);
        if (this.hayalet) {
            this.hayalet.g.visible = !!t.aday;
            if (t.aday) { const k = `${t.aday.x},${t.aday.z},${t.d}`; if (this.hayalet.g.name !== k) { this.hayalet.g.name = k; this.hayalet.kur(modullereCevir({ ad: '', yerler: [t.aday] }, 1, true)); } }
        }
        s.style.opacity = t.aday ? '0' : '1';
        s.style.transform = `translate(${this.fx - 36}px, ${this.fy - 36}px)`;
    }

    private birak(): void {
        const t = this.tut;
        if (!t) return;
        this.adayBul();
        this.tut = null;
        this.el.classList.remove('tutuyor');
        this.hayalet?.sok(); this.hayalet = null; this.yerC.goster(null);
        this.el.querySelector<HTMLElement>('.surukle')!.style.opacity = '0';
        if (t.besle) { const k = t.ustunde!.esya, a = besle(this.tur, t.esya); sesEk.takma(a ? 4 : 1); this.parlat(k.id, a ? 1.8 : 0.8); this.duyur(a ? `Kokpit artık ${tasima(this.tur).en} parça taşır` : 'Kokpit yuttu', a ? RENK[k.renk] : 0xc4ccd8); }
        else if (t.ustunde) { const u = t.ustunde; koy(this.tur, t.esya, 0, 0, 0, u); this.birlesti(u.esya); }
        else if (t.aday && t.oynadi) {
            const s = koy(this.tur, t.esya, t.aday.x, t.aday.z, t.d);
            if (s === 'kondu') { ses.cal('parca_tak'); sesEk.takma(0); this.parlat(t.esya.id); } else { ses.cal('parca_uymaz'); if (s === 'dolu') this.duyur(`Kokpit ${tasima(this.tur).en} parça taşır`, 0xff7a5a); }
        }
        else if (t.ambarda && birlesir(t.ambarda, t.esya)) { const h = t.ambarda; ambaraBirles(this.tur, t.esya, h); this.birlesti(h); }
        else if (this.panelde() && t.oynadi) this.ambaraAl(t.esya);
        this.yenile();
    }
    private ambaraAl(e: Esya): void { if (ambara(this.tur, e)) { ses.cal('parca_al'); this.yenile(); } }
    private birlesti(e: Esya): void { sesEk.takma(Math.min(4, e.renk + 1)); ses.cal('ganimet'); this.parlat(e.id, 1.6); this.duyur(`${tanim(e.kod).ad} güçlendi`, RENK[e.renk]); }
    private duyur(m: string, renk: number): void { const d = document.createElement('div'); d.className = 'duyuru'; d.textContent = m; d.style.color = hex(renk); this.el.append(d); setTimeout(() => d.remove(), 1500); }
    private parlat(id: number, g = 1): void { this.parla.set(id, g); }

    // ---------------------------------------------------------------- kare

    adim(dt: number): void {
        const t = this.kare.t;
        if (this.karsi?.oy && this.karsi.dostOy !== undefined) this.el.querySelectorAll('.kart').forEach((k, i) => k.classList.toggle('dostoy', i === this.karsi!.dostOy));
        if (this.kalan > 0) {
            this.kalan -= dt;
            const s = this.el.querySelector('.hazirim small');
            if (s) s.textContent = `${Math.ceil(this.kalan)} saniye`;
            if (this.kalan <= 0) { if (this.tur.secim) { secimAl(this.tur, 0); this.el.querySelector('.secim')?.remove(); this.yenile(); } this.el.querySelector<HTMLElement>('.hazirim')?.click(); }
        }
        for (const [k, v] of this.parla) { const y = v - dt * 2.6; if (y <= 0) this.parla.delete(k); else this.parla.set(k, y); }
        this.gemi.durumYaz(this.moduller, m => ({ parla: this.parla.get(m.esya) ?? 0, yara: 0, yangin: 0, sus: false }));
        this.gemi.dondur(dt * 0.15);
        this.gemi.g.position.y = Y + Math.sin(t * 0.9) * 0.6;
        this.isik.basla(t);
        for (const m of this.gemi.motorlar) this.isik.ekle(ISIK.alev, -m.x, Y + 2.6, -m.z + 5, 0, m.r * 1.1, 6, 0x4fb4ff, 1.1, m.x);
        this.isik.bitir();
        (this.izgara.material as THREE.MeshBasicMaterial).opacity += ((this.tut ? 0.75 : 0.16) - (this.izgara.material as THREE.MeshBasicMaterial).opacity) * Math.min(1, dt * 8);
        // Panellerin arasında kalan orta alana sığdır
        const w = this.kare.boyut.w, sol = 300, sag = Math.min(400, w * 0.27), or = (sol - sag) / 2;
        const boy = Math.max(9, ...this.moduller.flatMap(m => m.hucre.map(h => Math.max(Math.abs(h[1]) * 2 + 4, (Math.abs(h[0]) * 2 + 4) * (this.kare.boyut.h / Math.max(300, w - sol - sag))))));
        const uz = (Math.min(18, this.tut ? Math.max(15, boy) : boy) * HUCRE) / (2 * Math.tan((42 * Math.PI) / 360)) * 1.24;
        this.kare.uzak += (uz - this.kare.uzak) * Math.min(1, dt * 5);
        const br = (2 * this.kare.uzak * Math.tan((42 * Math.PI) / 360)) / this.kare.boyut.h;
        this.kare.bak.x += (-or * br - this.kare.bak.x) * Math.min(1, dt * 6); this.kare.bak.z += (4 - this.kare.bak.z) * Math.min(1, dt * 6);
        this.kare.egim += (0.13 - this.kare.egim) * Math.min(1, dt * 5);
        this.kare.hiz.x = 0; this.kare.hiz.z = -30;
    }

    /** Deneme: seç, birleştir, diz, ava çık. */
    kendinOyna(): void {
        const t = this.tur;
        if (t.secim) { secimAl(t, 0); this.el.querySelector('.secim')?.remove(); }
        ustaDiz(t);
        this.yenile();
        setTimeout(() => { if (!this.kapali) this.el.querySelectorAll<HTMLElement>('.kart')[t.dovus % 3].click(); }, 900);
    }

    sok(): void { for (const f of this.don) f(); this.gemi.sok(); this.hayalet?.sok(); this.izgara.geometry.dispose(); this.kare.sahne.remove(this.kok); this.el.remove(); void this.ui; void AMBAR; }
}
