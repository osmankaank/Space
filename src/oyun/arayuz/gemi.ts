// Gemi penceresi (§3, §12; v5 taslağı, v6 notları): yuvalı ızgara, tek çerçeveli
// parçalar, yuvarlak destek taşları, kenar ışıkları, Bağlantılar paneli, değer
// kartları; sağda yana açılıp kapanan ambar (ızgara / liste). Parçanın üstüne
// gelince değerleri imlecin yanında küçük bir kartta (pencere boyu değişmez).
// Parçayı sürükle-bırak, R ile döndür; tek parçanın üstüne bırakınca yer
// değiştirir ve o parça ele geçer (sonraki tıkla yerleşir).
// Işıklar sunucunun `yapi.baglar`ından: yanıyorsa destek gerçekten bir şey yapıyordur.

import type { BenPaketi } from '../../../shared/oyun/ag';
import { D } from '../../../shared/oyun/denge';
import { acikKareler, kaldir, yerlestir } from '../../../shared/oyun/kayit';
import type { Niyet } from '../../../shared/oyun/sefer';
import {
    BIRLESTIRME_BEDELI, GOVDE, KRITIK_SANS, NADIRLIK, SILAH, TURLER, YUVA_ADIM, ZIRH_YENILEME, cakisanlar, destekMetni, dondur,
    gemiHucreleri, gemiTanim, govdeRengi, kareYuvasi, kendiYuvasi, kilitliKareler, parcaAdi, satisFiyati, yapiHesapla, yerlesimHucreleri,
    type DestekTur, type GovdeTur, type Hucre, type Parca, type SilahTur, type SilahYapi, type TurId, type Yapi, type Yuva,
} from '../../../shared/oyun/parca';
import { ikon } from './ikonlar';
import type { Pencere } from './pencere';

/** Kare boyu (px, arayüz ölçeği uygulanmadan). */
const C = 40;
/** Bu kadar px kaymadan bırakılan ambar taşı seçilir, sürüklenmez. */
const KAYMA = 4;
/** Ambar çekmecesi: açık mı, liste mi ızgara mı (tarayıcıda saklanır). */
const AMBAR = 'oyun.ambar';
const YUVA_RENK: Record<Yuva, string> = { K: '73,166,255', M: '45,200,150' };
const YUVA_AD: Record<Yuva, string> = { K: 'Kalkan', M: 'Motor' };
const YUVA_IKON: Record<Yuva, string> = { K: 'kalkan', M: 'motor' };
const COKLU_ADI: Record<SilahTur, string> = { lazer: 'ışın', roket: 'roket', mayin: 'mayın', yildirim: 'şimşek', sok: 'halka', dron: 'dron' };
const BIRIM: Record<string, string> = { kalkan: 'Kalkan', hiz: 'Hız', can: 'Can' };

const anahtar = (x: number, y: number) => `${x},${y}`;
const sayi = (v: number) => Math.round(v).toLocaleString('tr-TR');
const ondalik = (v: number) => v.toLocaleString('tr-TR', { maximumFractionDigits: 2 });
const yuzde = (v: number) => `%${Math.round(v * 100)}`;
const renk = (n: number) => NADIRLIK[Math.max(0, Math.min(4, n))].css;

export const centik = (n: number) => `<span class="centik">${'<i></i>'.repeat(n)}</span>`;

/** SVG içine simge (ikonlar.ts ile aynı çizgiler). */
const simge = (ad: string, cx: number, cy: number, boy: number, col: string) =>
    `<g transform="translate(${cx - boy / 2} ${cy - boy / 2})" style="color:${col}">${ikon(ad, boy)}</g>`;

const altigen = (cx: number, cy: number, r: number) =>
    [0, 1, 2, 3, 4, 5].map(i => { const a = Math.PI / 3 * i; return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`; }).join(' ');

/** Yuva çarpanının açıklaması (v6: kare başına ±%20). */
function yuvaYazisi(tur: TurId, c: number): string {
    const kendi = kendiYuvasi(tur);
    return c > 1
        ? `<span class="iyi">▲ ${YUVA_AD[kendi!]} yuvasında: %${Math.round((c - 1) * 100)} güçlü</span>`
        : `<span class="kotu">▼ ${kendi ? 'başka bir' : 'bir'} yuvaya değiyor: %${Math.round((1 - c) * 100)} zayıf</span>`;
}

/** Silahın tek satırlık özeti: "390 hasar · her 0,77 sn · +1 ışın · …". */
export function silahOzeti(s: SilahYapi): string {
    const t = SILAH[s.tur];
    const l = [`${sayi(s.hasar)} hasar`, `her ${ondalik(s.sarj)} sn`];
    if (s.tur === 'dron') l.push(`${2 + s.coklu} dron, ${D.DRON_SURE} sn`);
    else if (s.coklu) l.push(`+${s.coklu} ${COKLU_ADI[s.tur]}`);
    if (s.zincir) l.push(`${s.zincir} sekme`);
    if (s.alan !== t.alan) l.push(`${s.alan} br ${t.alan ? 'alan' : 'patlama'}`);
    if (s.delici) l.push(`${s.delici} düşman deler`);
    if (s.canEmici) l.push(`${yuzde(s.canEmici)} can emer`);
    if (s.yavaslatan) l.push(`${yuzde(s.yavaslatan)} yavaşlatır`);
    if (s.kritik > KRITIK_SANS + 1e-6) l.push(`${yuzde(s.kritik)} kritik`);
    if (s.tHasar) l.push(`hasar aldıkça kendiliğinden (${yuzde(s.tHasar)} hasar)`);
    if (s.tKritik) l.push(`kritik vuruşta kendiliğinden (${yuzde(s.tKritik)} hasar)`);
    if (s.tOto) l.push(`hazır oldukça kendiliğinden (${yuzde(s.tOto)} hasar)`);
    return l.join(' · ');
}

/** Parça kartı: renkli ad ve çentik, ne yaptığı, sayılar, yuva ve bağlantılar. */
export function parcaKarti(p: Pick<Parca, 'tur' | 'n'> & { id?: string }, yapi: Yapi | null, adlar?: Map<string, Parca>): string {
    const t = TURLER[p.tur];
    const n = (p.id ? yapi?.renk[p.id] : undefined) ?? p.n;
    const yuva = (p.id ? yapi?.yuva[p.id] : undefined) ?? 1;
    let deger = '';
    if (t.sinif === 'silah') {
        const s = p.id ? yapi?.silahlar.find(x => x.pid === p.id) : undefined;
        const tm = SILAH[p.tur as SilahTur];
        deger = s ? silahOzeti(s) : `${sayi(tm.hasar * NADIRLIK[p.n].carpan)} hasar · her ${ondalik(tm.sarj)} sn`;
    } else if (t.sinif === 'destek') {
        deger = destekMetni(p.tur as DestekTur, n);
    } else if (t.sinif === 'govde') {
        // Takılıysa sunucunun son çarpanı (renk × Ayarlayıcı × yuva); ambardaysa yalnızca renk.
        const g = GOVDE[p.tur as GovdeTur];
        const m = (p.id ? yapi?.govde[p.id] : undefined) ?? govdeRengi(p.tur, n);
        deger = `+${sayi(g.deger * m)} ${BIRIM[g.birim]}`;
        if (p.tur === 'zirh') deger += ` · +${sayi(ZIRH_YENILEME * m)} can/sn yenileme`;
    }
    let ek = '';
    if (yuva !== 1) ek += `<div>${yuvaYazisi(p.tur, yuva)}</div>`;
    else if (kendiYuvasi(p.tur)) ek += `<div class="soluk">${YUVA_AD[kendiYuvasi(p.tur)!]} yuvasının her karesinde %${Math.round(YUVA_ADIM * 100)} güçlenir</div>`;
    if (n !== p.n) ek += `<div class="vurgu">Yükseltici ile ${n - p.n === 1 ? 'bir' : 'iki'} renk yukarı</div>`;
    if (p.id && yapi && adlar) {
        const ilgili = yapi.baglar.filter(([d, h]) => d === p.id || h === p.id).map(([d, h]) => (d === p.id ? h : d));
        const isimler = [...new Set(ilgili)].map(id => adlar.get(id)).filter((q): q is Parca => !!q).map(q => TURLER[q.tur].ad);
        if (isimler.length) ek += `<div class="vurgu">Bağlı: ${isimler.join(', ')}</div>`;
        else if (t.sinif === 'destek') ek += `<div class="soluk">Işık sönük: bir silaha dokundur</div>`;
    }
    return `<div class="baslik n${n}">${parcaAdi(p)} ${centik(p.n)}</div>
        <div class="soluk">${t.aciklama}</div>${deger ? `<div class="ac">${deger}</div>` : ''}${ek}`;
}

/** Adın ve simgenin karesi: ad sağında kendi karesi olan en üstteki karede, simge ortaya en yakın diğer karede. */
function etiketYeri(hs: readonly Hucre[]): { etiket: Hucre | null; simge: Hucre } {
    if (hs.length === 1) return { etiket: null, simge: hs[0] };
    const set = new Set(hs.map(h => anahtar(h[0], h[1])));
    const sirali = [...hs].sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    const etiket = sirali.find(h => set.has(anahtar(h[0] + 1, h[1]))) ?? sirali[0];
    const mx = hs.reduce((s, h) => s + h[0], 0) / hs.length, my = hs.reduce((s, h) => s + h[1], 0) / hs.length;
    const uzak = (h: Hucre) => Math.hypot(h[0] - mx, h[1] - my);
    const simgeK = hs.filter(h => h !== etiket).reduce((b, h) => (uzak(h) < uzak(b) ? h : b));
    return { etiket, simge: simgeK };
}

interface Cizim { defs: string; govde: string; yazi: string }

/** Bir parçanın çizimi (ızgarada ve elde aynı): çok kareli parça tek çerçeve, destek yuvarlak taş, evrensel altıgen. */
function parcaSvg(id: string, tur: TurId, n: number, hs: readonly Hucre[], yuva: number, sonuk: boolean): Cizim {
    const t = TURLER[tur], col = renk(n);
    if (t.sinif === 'destek') {
        const [x, y] = hs[0], cx = x * C + C / 2, cy = y * C + C / 2;
        let g = t.tetik ? `<circle cx="${cx}" cy="${cy}" r="17.5" fill="none" stroke="${col}" stroke-width="1.2" stroke-dasharray="3 2.5"/>` : '';
        g += t.evrensel
            ? `<polygon points="${altigen(cx, cy, 15.5)}" class="gp-tas-ic" stroke="${col}" stroke-width="2"/>`
            : `<circle cx="${cx}" cy="${cy}" r="14" class="gp-tas-ic" stroke="${col}" stroke-width="2"/>`;
        return { defs: '', govde: `<g class="gp-destek${sonuk ? ' sonuk' : ''}" data-p="${id}">${g}</g>`, yazi: `<g class="gp-yazi${sonuk ? ' sonuk' : ''}" data-p="${id}">${simge(tur, cx, cy, 15, col)}</g>` };
    }
    const set = new Set(hs.map(h => anahtar(h[0], h[1])));
    let d = '';
    for (const [x, y] of hs) {
        const X = x * C, Y = y * C;
        if (!set.has(anahtar(x, y - 1))) d += `M${X} ${Y}H${X + C}`;
        if (!set.has(anahtar(x, y + 1))) d += `M${X} ${Y + C}H${X + C}`;
        if (!set.has(anahtar(x - 1, y))) d += `M${X} ${Y}V${Y + C}`;
        if (!set.has(anahtar(x + 1, y))) d += `M${X + C} ${Y}V${Y + C}`;
    }
    const kutu = hs.map(([x, y]) => `<rect x="${x * C}" y="${y * C}" width="${C}" height="${C}"/>`).join('');
    // Çerçeve şeklin içine kırpılır: 5 px çizginin içteki yarısı görünür, köşeler birleşik kalır.
    const govde = `<g class="gp-parca" data-p="${id}" clip-path="url(#gpk-${id})"><g class="gp-dolgu">${kutu}</g><path d="${d}" fill="none" stroke="${col}" stroke-width="5"/></g>`;
    const yer = etiketYeri(hs);
    const isaret = yuva > 1 ? '<tspan class="iyi"> ▲</tspan>' : yuva < 1 ? '<tspan class="kotu"> ▼</tspan>' : '';
    let yazi = simge(tur, yer.simge[0] * C + C / 2, yer.simge[1] * C + C / 2, 18, col);
    if (yer.etiket) yazi += `<text x="${yer.etiket[0] * C + 6}" y="${yer.etiket[1] * C + 14}" class="gp-ad" fill="${col}">${t.ad}${isaret}</text>`;
    else if (isaret) yazi += `<text x="${hs[0][0] * C + C - 4}" y="${hs[0][1] * C + 13}" class="gp-ad" text-anchor="end">${isaret}</text>`;
    return { defs: `<clipPath id="gpk-${id}">${kutu}</clipPath>`, govde, yazi: `<g class="gp-yazi" data-p="${id}">${yazi}</g>` };
}

interface Tut {
    pid: string;
    r: number;
    /** Şeklin (döndürülmüş) içinde tutulan kare. */
    tutulan: Hucre;
    takili: boolean;
    /** Yer değiştirmeyle ele geçti: imleci izler, sonraki tıkla bırakılır. */
    elde: boolean;
    hayalet: HTMLElement;
}

export class GemiPenceresi {
    private ben: BenPaketi | null = null;
    private dolu = new Map<string, string>();      // "x,y" → parça id
    private tut: Tut | null = null;
    /** Ambar taşına basıldı, henüz kaymadı: kaymazsa seçilir. */
    private bekleyen: { pid: string; x: number; y: number } | null = null;
    private secili: string | null = null;
    private sonFare = { clientX: 0, clientY: 0 };
    private izgaraEl: HTMLElement | null = null;
    private izinler = { birlestir: false, sat: false };
    /** İmlecin yanındaki küçük parça kartı (#arayuz'da: aynı ölçek). */
    private ipucuEl: HTMLElement | null = null;
    private ambarAyar = { acik: true, liste: false };

    constructor(private p: Pencere, private niyet: (n: Niyet) => void, private olcek: () => number) {
        try { Object.assign(this.ambarAyar, JSON.parse(localStorage.getItem(AMBAR) ?? '{}')); } catch { /* bozuk ayar: varsayılan */ }
        window.addEventListener('pointermove', (e) => {
            this.hareket(e);
            // Pencere kapandı ya da imleç dışarıda: kart kalmasın.
            if (!this.p.acik || !(e.target instanceof Node) || !this.p.el.contains(e.target)) this.ipucu(null);
        });
        window.addEventListener('pointerup', (e) => { if (!this.tut?.elde) this.birak(e); });
        // Eldeki parça sonraki sol tıkla bırakılır; o tık oyuna (uçuşa) gitmez.
        window.addEventListener('pointerdown', (e) => {
            if (!this.tut?.elde) return;
            e.preventDefault();
            e.stopPropagation();
            if (e.button === 0) this.birak(e);
        }, true);
        window.addEventListener('keydown', (e) => { if (this.tut && e.key.toLowerCase() === 'r') this.dondur(); });
        window.addEventListener('contextmenu', (e) => {
            if (!this.tut) return;
            e.preventDefault();
            this.dondur();
        });
        p.onAc = () => this.ciz();
    }

    /** Parça tutuluyor (R döndürür, beceri değil). */
    tutuyor(): boolean {
        return !!this.tut;
    }

    /** İstasyonda ve hangarda birleştirme ve satış açılır (§5). */
    izin(birlestir: boolean, sat: boolean): void {
        if (birlestir === this.izinler.birlestir && sat === this.izinler.sat) return;
        this.izinler = { birlestir, sat };
        this.ciz();
    }

    guncelle(ben: BenPaketi): void {
        this.ben = ben;
        this.ciz();
    }

    private parca(id: string): Parca | undefined {
        return this.ben?.kayit.parcalar.find(p => p.id === id);
    }

    private boyut(): { W: number; H: number } {
        const m = gemiTanim(this.ben!.kayit.gemi).maske;
        return { W: Math.max(...m.map(s => s.length)), H: m.length };
    }

    private ciz(): void {
        const ben = this.ben;
        if (!ben) return;
        // Tutulan parça artık yoksa (satıldı, birleşti) bırak.
        if (this.tut && !this.parca(this.tut.pid)) { this.tut.hayalet.remove(); this.tut = null; }
        if (!this.p.acik) return;
        const { kayit, yapi } = ben;
        const gemi = gemiTanim(kayit.gemi);
        const acilan = acikKareler(kayit);
        const { W, H } = this.boyut();
        const kilitli = new Set(kilitliKareler(kayit.gemi, acilan));
        const adlar = new Map(kayit.parcalar.map(p => [p.id, p]));
        const rnk = (id: string) => yapi.renk[id] ?? adlar.get(id)?.n ?? 0;
        this.dolu.clear();
        const hucresi = new Map<string, Hucre[]>();
        for (const yer of kayit.izgara) {
            const p = adlar.get(yer.p);
            if (!p) continue;
            const hs = yerlesimHucreleri(p.tur, yer);
            hucresi.set(p.id, hs);
            for (const [x, y] of hs) this.dolu.set(anahtar(x, y), p.id);
        }

        // Zemin: düz kare, yuva (renkli, boşsa soluk simge), kilitli (kesik çizgi, kilit).
        let zemin = '';
        gemi.maske.forEach((satir, y) => [...satir].forEach((c, x) => {
            if (c === '.') return;
            const X = x * C, Y = y * C, z = kareYuvasi(kayit.gemi, x, y), zr = z ? YUVA_RENK[z] : null;
            if (kilitli.has(anahtar(x, y))) {
                zemin += `<rect x="${X + 4}" y="${Y + 4}" width="${C - 8}" height="${C - 8}" rx="6" fill="none" stroke="${zr ? `rgba(${zr},.8)` : 'rgba(150,170,200,.55)'}" stroke-dasharray="4 3"/>`
                    + simge('kilit', X + C / 2, Y + C / 2, 13, 'rgba(150,170,200,.6)');
                return;
            }
            zemin += `<rect x="${X + 1.5}" y="${Y + 1.5}" width="${C - 3}" height="${C - 3}" rx="6" fill="${zr ? `rgba(${zr},.16)` : 'rgba(150,170,200,.07)'}" stroke="${zr ? `rgba(${zr},.45)` : 'rgba(150,170,200,.2)'}" stroke-width=".6"/>`;
            if (z && !this.dolu.has(anahtar(x, y))) zemin += simge(YUVA_IKON[z], X + C / 2, Y + C / 2, 15, `rgba(${zr},.6)`);
        }));

        // Parçalar: önce gövde ve silahlar, sonra ışıklar, en üstte destek taşları ve yazılar.
        const isikli = new Set(yapi.baglar.map(([d]) => d));
        let defs = '', buyuk = '', taslar = '', yazilar = '';
        for (const [id, hs] of hucresi) {
            const p = adlar.get(id)!;
            const destek = TURLER[p.tur].sinif === 'destek';
            const c = parcaSvg(id, p.tur, rnk(id), hs, yapi.yuva[id] ?? 1, destek && !isikli.has(id));
            defs += c.defs;
            if (destek) taslar += c.govde; else buyuk += c.govde;
            yazilar += c.yazi;
        }
        // Işık: destekle etkilediği parçanın ortak kenarında renkli hap; Bağlayıcı üzerindense kesik çizgi.
        let isiklar = '';
        for (const [d, h] of yapi.baglar) {
            const a = hucresi.get(d), b = hucresi.get(h);
            if (!a || !b) continue;
            const col = renk(rnk(d));
            let komsu = false;
            for (const [ax, ay] of a) for (const [bx, by] of b) {
                if (Math.abs(ax - bx) + Math.abs(ay - by) !== 1) continue;
                komsu = true;
                const mx = (ax + bx) / 2 * C + C / 2, my = (ay + by) / 2 * C + C / 2;
                isiklar += ay === by
                    ? `<rect class="gp-hap" x="${mx - 3.5}" y="${my - 9}" width="7" height="18" rx="3.5" style="color:${col}"/>`
                    : `<rect class="gp-hap" x="${mx - 9}" y="${my - 3.5}" width="18" height="7" rx="3.5" style="color:${col}"/>`;
            }
            if (!komsu) {
                const [x1, y1] = a[0], [x2, y2] = b.reduce((m, q) => (Math.hypot(q[0] - x1, q[1] - y1) < Math.hypot(m[0] - x1, m[1] - y1) ? q : m));
                isiklar += `<line x1="${x1 * C + C / 2}" y1="${y1 * C + C / 2}" x2="${x2 * C + C / 2}" y2="${y2 * C + C / 2}" stroke="${col}" stroke-width="2" stroke-dasharray="3 3" opacity=".8"/>`;
            }
        }

        // Bağlantılar paneli: çubuk sırasıyla silahlar.
        const sira = [...yapi.silahlar].sort((a, b) => {
            const i = yapi.cubuk.indexOf(a.pid), j = yapi.cubuk.indexOf(b.pid);
            return (i < 0 ? 99 : i) - (j < 0 ? 99 : j);
        });
        const panel = sira.map(s => {
            const i = yapi.cubuk.indexOf(s.pid);
            const y = yapi.yuva[s.pid];
            const destekler = s.destekler.map(id => adlar.get(id)).filter((q): q is Parca => !!q).map(q => `<span class="n${rnk(q.id)}">${TURLER[q.tur].ad}</span>`).join(' · ');
            const tus = i === 0 ? '<kbd>Boşluk</kbd>' : i > 0 ? `<kbd>${'QWER'[i - 1]}</kbd>`
                : s.tur === 'lazer' ? '<span class="soluk kucuk">çubukta tıkla: bu lazerle saldır</span>' : '<span class="soluk kucuk">tuş yok</span>';
            return `<div class="gp-silah" data-p="${s.pid}">
                <div class="gp-s-bas"><span class="n${s.n}">${TURLER[s.tur].ad}</span>${tus}
                    ${y && y < 1 ? `<span class="gp-rozet kotu">▼ yuvada %${Math.round((1 - y) * 100)} zayıf</span>` : ''}</div>
                <div class="soluk">${destekler || 'Destek yok: yanına bir destek taşı koy'}</div>
                <div>${silahOzeti(s)}</div></div>`;
        }).join('') || '<div class="soluk">Silah yok: ambardan bir silahı ızgaraya sürükle.</div>';

        // Ambar: takılı olmayanlar, tür+renk gruplanmış taşlar.
        const takili = new Set(kayit.izgara.map(z => z.p));
        const gruplar = new Map<string, Parca[]>();
        for (const p of kayit.parcalar) {
            if (takili.has(p.id)) continue;
            const g = `${p.tur}|${p.n}`;
            gruplar.set(g, [...(gruplar.get(g) ?? []), p]);
        }
        const gSira = [...gruplar.values()].sort((a, b) => b[0].n - a[0].n || TURLER[a[0].tur].ad.localeCompare(TURLER[b[0].tur].ad, 'tr'));
        const secili = this.secili ? adlar.get(this.secili) : undefined;
        if (this.secili && (!secili || takili.has(secili.id))) this.secili = null;
        const { acik: ambarAcik, liste } = this.ambarAyar;
        const ambar = gSira.map(g => {
            const p = g[0];
            const sec = secili && secili.tur === p.tur && secili.n === p.n ? ' secili' : '';
            return liste
                ? `<div class="gp-tas satir-t n${p.n}${sec}" data-p="${p.id}">${ikon(p.tur, 16)}<span class="ad">${TURLER[p.tur].ad}</span>${centik(p.n)}<span class="ara"></span>${g.length > 1 ? `<b>×${g.length}</b>` : ''}</div>`
                : `<div class="gp-tas n${p.n}${sec}" data-p="${p.id}">${ikon(p.tur, 20)}${g.length > 1 ? `<b>${g.length}</b>` : ''}</div>`;
        }).join('');
        const adet = gSira.reduce((n, g) => n + g.length, 0);

        // Seçili taşın düğmeleri çekmecenin altında, sabit yükseklikte (hiçbir şey kaymaz).
        const sec = this.secili ? adlar.get(this.secili) : undefined;
        let alt: string;
        if (sec) {
            const ayni = kayit.parcalar.filter(q => q.tur === sec.tur && q.n === sec.n).length;
            const yer = this.izinler.sat ? '' : ' title="Satış ve birleştirme: hangarda ve istasyonda"';
            const birles = sec.n < 4 && ayni >= 3
                ? `<button class="dugme kucuk-d" data-birlestir="${sec.id}"${yer} ${this.izinler.birlestir ? '' : 'disabled'}>3→1 · ${BIRLESTIRME_BEDELI[sec.n]} Kr</button>` : '';
            const sat = `<button class="dugme ikincil kucuk-d" data-sat="${sec.id}"${yer} ${this.izinler.sat ? '' : 'disabled'}>Sat +${satisFiyati(sec)}</button>`;
            alt = `<div class="n${sec.n}">${parcaAdi(sec)} ${centik(sec.n)}</div><div class="satir">${birles}${sat}</div>`;
        } else alt = `<div class="soluk">${adet ? 'Sürükle: tak · R: döndür · tıkla: seç' : 'Düşen parçalar buraya gelir.'}</div>`;

        const acik = gemiHucreleri(kayit.gemi, acilan).size;
        this.p.ek(`${gemi.ad} · ${acik} / ${acik + kilitli.size} kare`);
        this.p.govde.innerHTML = `<div class="gemi-pen">
            <div class="gp-ana">
                <div class="gp-ust">
                    <div class="gp-sol">
                        <div class="gp-izgara" style="width:${W * C}px;height:${H * C}px">
                            <svg width="${W * C}" height="${H * C}" viewBox="0 0 ${W * C} ${H * C}">
                                <defs>${defs}</defs>${zemin}<g class="gp-onizleme"></g>${buyuk}${isiklar}${taslar}${yazilar}<g class="gp-onizleme-ust"></g>
                            </svg>
                        </div>
                        <div class="gp-lejant"><span><i class="sw k"></i>Kalkan yuvası</span><span><i class="sw m"></i>Motor yuvası</span><span><i class="sw kilit"></i>Kilitli kare</span></div>
                    </div>
                    <div class="gp-bag">${panel}</div>
                </div>
                <div class="gp-degerler">
                    <div><span>Can</span><b>${sayi(yapi.maxCan)}</b></div>
                    <div><span>Kalkan</span><b>${sayi(yapi.maxKalkan)}</b></div>
                    <div><span>Hız</span><b>${sayi(yapi.hiz)}</b></div>
                    <div><span>Can yenileme</span><b>+${sayi(yapi.yenileme)}<small>/sn</small></b></div>
                </div>
            </div>
            <div class="gp-ambar${ambarAcik ? ' acik' : ''}">
                <button class="gp-a-sekme" data-ambar title="Ambar: aç / kapat">${ikon('ganimet', 14)}<span>Ambar</span><b>${adet}</b><i>${ambarAcik ? '›' : '‹'}</i></button>
                ${ambarAcik ? `<div class="gp-a-ic"><div class="gp-a-kap">
                    <div class="gp-a-bas"><span class="etiket-k">Ambar · ${adet}</span><span class="ara"></span>
                        <button class="gp-a-gor${liste ? '' : ' secili'}" data-gorunum="izgara" title="Izgara görünüm">${ikon('izgara', 13)}</button>
                        <button class="gp-a-gor${liste ? ' secili' : ''}" data-gorunum="liste" title="Liste görünüm">${ikon('liste', 13)}</button></div>
                    <div class="gp-taslar${liste ? ' liste' : ''}">${ambar}</div>
                    <div class="gp-a-alt">${alt}</div>
                </div></div>` : ''}
            </div>
        </div>`;
        this.izgaraEl = this.p.govde.querySelector('.gp-izgara');
        this.ipucu(null);
        this.bagla();
        if (this.tut) {
            this.izgaraEl?.querySelectorAll(`[data-p="${this.tut.pid}"]`).forEach(x => x.classList.add('tutuluyor'));
            this.onizle(this.sonFare);
        }
    }

    /** İmlecin yanında küçük parça kartı; null ya da parça tutulurken gizlenir. Pencerenin boyunu değiştirmez. */
    private ipucu(pid: string | null, e?: { clientX: number; clientY: number }): void {
        const ben = this.ben;
        const p = pid && ben && e && !this.tut ? this.parca(pid) : undefined;
        if (!p || !ben || !e) { this.ipucuEl?.classList.remove('acik'); return; }
        let el = this.ipucuEl;
        if (!el) {
            el = this.ipucuEl = document.createElement('div');
            el.className = 'gp-ipucu';
            this.p.el.parentElement!.appendChild(el);
        }
        const html = parcaKarti(p, ben.yapi, new Map(ben.kayit.parcalar.map(q => [q.id, q])));
        if (el.dataset.h !== html) { el.innerHTML = html; el.dataset.h = html; }
        el.classList.add('acik');
        // #arayuz ölçekli (zoom): konum ölçeksiz piksele çevrilir; ekrandan taşarsa imlecin soluna/üstüne.
        const k = this.olcek(), vw = window.innerWidth / k, vh = window.innerHeight / k;
        let x = e.clientX / k + 16, y = e.clientY / k + 14;
        if (x + el.offsetWidth > vw - 4) x = e.clientX / k - el.offsetWidth - 12;
        if (y + el.offsetHeight > vh - 4) y = vh - el.offsetHeight - 4;
        el.style.left = `${Math.max(4, x)}px`;
        el.style.top = `${Math.max(4, y)}px`;
    }

    private ambarAyarla(a: Partial<GemiPenceresi['ambarAyar']>): void {
        Object.assign(this.ambarAyar, a);
        localStorage.setItem(AMBAR, JSON.stringify(this.ambarAyar));
        this.ciz();
    }

    private bagla(): void {
        const g = this.p.govde;
        const iz = this.izgaraEl!;
        iz.addEventListener('pointerdown', (e) => {
            if (this.tut || !this.ben) return;
            const c = this.hucre(e);
            const pid = c && this.dolu.get(anahtar(c[0], c[1]));
            if (!pid) return;
            e.preventDefault();
            if (e.button === 2) { this.kaldirYerel(pid); return; }
            if (e.button !== 0) return;
            const yer = this.ben.kayit.izgara.find(z => z.p === pid)!;
            const hs = dondur(TURLER[this.parca(pid)!.tur].sekil, yer.r);
            const tutulan = hs.find(h => h[0] === c![0] - yer.x && h[1] === c![1] - yer.y) ?? hs[0];
            this.basla(pid, yer.r, tutulan, true, false, e);
        });
        iz.addEventListener('contextmenu', (e) => e.preventDefault());
        iz.addEventListener('pointermove', (e) => {
            const c = this.hucre(e);
            this.ipucu(c ? this.dolu.get(anahtar(c[0], c[1])) ?? null : null, e);
        });
        iz.addEventListener('pointerleave', () => this.ipucu(null));
        g.querySelectorAll<HTMLElement>('.gp-tas').forEach(el => {
            const pid = el.dataset.p!;
            el.addEventListener('pointerdown', (e) => {
                if (e.button !== 0 || this.tut) return;
                e.preventDefault();
                this.bekleyen = { pid, x: e.clientX, y: e.clientY };
            });
            el.addEventListener('pointermove', (e) => this.ipucu(pid, e));
            el.addEventListener('pointerleave', () => this.ipucu(null));
        });
        g.querySelectorAll<HTMLElement>('.gp-silah').forEach(el => {
            el.addEventListener('pointermove', (e) => this.ipucu(el.dataset.p!, e));
            el.addEventListener('pointerleave', () => this.ipucu(null));
        });
        g.querySelector<HTMLElement>('[data-ambar]')?.addEventListener('click', () => this.ambarAyarla({ acik: !this.ambarAyar.acik }));
        g.querySelectorAll<HTMLElement>('[data-gorunum]').forEach(b => b.addEventListener('click', () => this.ambarAyarla({ liste: b.dataset.gorunum === 'liste' })));
        g.querySelector<HTMLElement>('[data-birlestir]')?.addEventListener('click', (e) => this.niyet({ t: 'birlestir', p: (e.currentTarget as HTMLElement).dataset.birlestir! }));
        g.querySelector<HTMLElement>('[data-sat]')?.addEventListener('click', (e) => {
            this.niyet({ t: 'sat', p: (e.currentTarget as HTMLElement).dataset.sat! });
            this.secili = null;
        });
    }

    /** İmlecin altındaki ızgara karesi; ızgaranın dışında null. Kutu oranıyla: arayüz ölçeğinden bağımsız. */
    private hucre(e: { clientX: number; clientY: number }): Hucre | null {
        const iz = this.izgaraEl;
        if (!iz || !this.ben || !iz.isConnected || !this.p.acik) return null;
        const r = iz.getBoundingClientRect();
        const { W, H } = this.boyut();
        const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
        if (!(fx >= 0 && fy >= 0 && fx < 1 && fy < 1)) return null;
        return [Math.floor(fx * W), Math.floor(fy * H)];
    }

    private basla(pid: string, r: number, tutulan: Hucre, takili: boolean, elde: boolean, e: { clientX: number; clientY: number }): void {
        const hayalet = document.createElement('div');
        hayalet.className = 'gp-hayalet';
        document.body.appendChild(hayalet);
        this.tut = { pid, r, tutulan, takili, elde, hayalet };
        this.bekleyen = null;
        this.ipucu(null);
        this.izgaraEl?.querySelectorAll(`[data-p="${pid}"]`).forEach(x => x.classList.add('tutuluyor'));
        this.hayaletCiz();
        this.hareket(e);
    }

    /** R ya da sağ tık: 90° döndür; tutulan kare de döner. */
    private dondur(): void {
        const t = this.tut;
        const p = t && this.parca(t.pid);
        if (!t || !p) return;
        const once = dondur(TURLER[p.tur].sekil, t.r);
        const i = once.findIndex(h => h[0] === t.tutulan[0] && h[1] === t.tutulan[1]);
        t.r = (t.r + 1) % 4;
        t.tutulan = dondur(TURLER[p.tur].sekil, t.r)[Math.max(0, i)];
        this.hayaletCiz();
        this.hareket(this.sonFare);
    }

    private hayaletCiz(): void {
        const t = this.tut;
        const p = t && this.parca(t.pid);
        if (!t || !p) return;
        const k = this.olcek();
        const hs = dondur(TURLER[p.tur].sekil, t.r);
        const W = Math.max(...hs.map(h => h[0])) + 1, H = Math.max(...hs.map(h => h[1])) + 1;
        const c = parcaSvg(`h${p.id}`, p.tur, p.n, hs, 1, false);
        t.hayalet.innerHTML = `<svg width="${W * C * k}" height="${H * C * k}" viewBox="0 0 ${W * C} ${H * C}"><defs>${c.defs}</defs>${c.govde}${c.yazi}</svg>`;
    }

    private capa(t: Tut, c: Hucre): { x: number; y: number } {
        return { x: c[0] - t.tutulan[0], y: c[1] - t.tutulan[1] };
    }

    private hareket(e: { clientX: number; clientY: number }): void {
        this.sonFare = { clientX: e.clientX, clientY: e.clientY };
        const b = this.bekleyen;
        if (b && !this.tut) {
            if (Math.hypot(e.clientX - b.x, e.clientY - b.y) < KAYMA) return;
            const p = this.parca(b.pid);
            if (p) this.basla(p.id, 0, dondur(TURLER[p.tur].sekil, 0)[0], false, false, e);
            return;
        }
        const t = this.tut;
        if (!t) return;
        const k = this.olcek();
        t.hayalet.style.left = `${e.clientX - (t.tutulan[0] * C + C / 2) * k}px`;
        t.hayalet.style.top = `${e.clientY - (t.tutulan[1] * C + C / 2) * k}px`;
        this.onizle(e);
    }

    /** Bırakınca ne olacağı: yeşil sığar, sarı yer değiştirir, kırmızı olmaz. */
    private onizle(e: { clientX: number; clientY: number }): void {
        const t = this.tut, ben = this.ben;
        const alt = this.izgaraEl?.querySelector('.gp-onizleme'), ust = this.izgaraEl?.querySelector('.gp-onizleme-ust');
        if (!alt || !ust) return;
        let a = '', u = '';
        const c = t && ben ? this.hucre(e) : null;
        const p = t && this.parca(t.pid);
        if (t && ben && c && p) {
            const { kayit } = ben, acilan = acikKareler(kayit);
            const kare = (h: Hucre, s: string) => `<rect class="gp-o ${s}" x="${h[0] * C + 2}" y="${h[1] * C + 2}" width="${C - 4}" height="${C - 4}" rx="6"/>`;
            if (TURLER[p.tur].sinif === 'plaka') {
                a = kare(c, kilitliKareler(kayit.gemi, acilan).includes(anahtar(c[0], c[1])) ? 'iyi' : 'kotu');
            } else if (gemiTanim(kayit.gemi).maske[c[1]]?.[c[0]] !== '.') {
                const yeni = { p: p.id, ...this.capa(t, c), r: t.r };
                const cak = cakisanlar(kayit.gemi, kayit.parcalar, kayit.izgara, yeni, acilan);
                const s = !cak || cak.length > 1 ? 'kotu' : cak.length === 1 ? 'degis' : 'iyi';
                const { W, H } = this.boyut();
                a = yerlesimHucreleri(p.tur, yeni).filter(([x, y]) => x >= 0 && y >= 0 && x < W && y < H).map(h => kare(h, s)).join('');
                // Yer değiştirecek parça: ambara inecek, üstüne sarı çerçeve.
                if (cak?.length === 1) {
                    const z = kayit.izgara.find(q => q.p === cak[0]);
                    const q = this.parca(cak[0]);
                    if (z && q) u = yerlesimHucreleri(q.tur, z).map(h => kare(h, 'degis ust')).join('');
                }
            }
        }
        alt.innerHTML = a;
        ust.innerHTML = u;
    }

    /** Sunucuya gönder, yerelde de hemen uygula (cevap gelince sunucununki geçerli). */
    private yerlestirYerel(y: { p: string; x: number; y: number; r: number }): void {
        this.niyet({ t: 'yerlestir', ...y });
        if (this.ben && yerlestir(this.ben.kayit, y)) this.yapiYenile();
    }

    private kaldirYerel(pid: string): void {
        this.niyet({ t: 'kaldir', p: pid });
        if (this.ben && kaldir(this.ben.kayit, pid)) this.yapiYenile();
        this.ciz();
    }

    private yapiYenile(): void {
        const k = this.ben!.kayit;
        this.ben!.yapi = yapiHesapla(k.gemi, k.parcalar, k.izgara, acikKareler(k), k.cubuk);
    }

    private birak(e: { clientX: number; clientY: number }): void {
        const b = this.bekleyen;
        if (b && !this.tut) {   // kaymadan bırakılan ambar taşı: seç / seçimi kaldır
            this.bekleyen = null;
            this.secili = this.secili === b.pid ? null : b.pid;
            this.ciz();
            return;
        }
        const t = this.tut;
        if (!t) return;
        this.tut = null;
        t.hayalet.remove();
        const ben = this.ben;
        const p = this.parca(t.pid);
        const c = this.hucre(e);
        if (!ben || !p) { this.ciz(); return; }
        const { kayit } = ben, acilan = acikKareler(kayit);
        const harf = c ? gemiTanim(kayit.gemi).maske[c[1]]?.[c[0]] ?? '.' : '.';
        if (TURLER[p.tur].sinif === 'plaka') {
            if (c && kilitliKareler(kayit.gemi, acilan).includes(anahtar(c[0], c[1]))) this.niyet({ t: 'ac', p: p.id, x: c[0], y: c[1] });
            this.ciz();
            return;
        }
        // Gemi dışına bırakıldı: ambara.
        if (!c || harf === '.') {
            if (t.takili) this.kaldirYerel(p.id); else this.ciz();
            return;
        }
        const yeni = { p: p.id, ...this.capa(t, c), r: t.r };
        const cak = cakisanlar(kayit.gemi, kayit.parcalar, kayit.izgara, yeni, acilan);
        if (!cak || cak.length > 1) { this.ciz(); return; }   // sığmıyor: yerine döner
        const eski = cak.length === 1 ? kayit.izgara.find(z => z.p === cak[0]) : undefined;
        this.yerlestirYerel(yeni);
        // Yer değiştirme: üstüne bırakılan parça ambara indi; ele al, sonraki tıkla yerleşsin.
        const q = eski && this.parca(eski.p);
        if (eski && q) {
            const hs = dondur(TURLER[q.tur].sekil, eski.r);
            this.ciz();
            this.basla(q.id, eski.r, hs[0], false, true, e);
            return;
        }
        this.ciz();
    }
}
