// Gemi penceresi (§3, §9; v5 taslağı, v6 notları): yuvalı ızgara, tek çerçeveli
// parçalar, yuvarlak destek taşları, kenar ışıkları, Bağlantılar paneli, değer
// kartları; sağda yana açılıp kapanan ambar (ızgara / liste). Parçanın üstüne
// gelince değerleri imlecin yanında küçük bir kartta (pencere boyu değişmez).
// Parçayı sürükle-bırak, R ile döndür; tek parçanın üstüne bırakınca yer
// değiştirir ve o parça ele geçer (sonraki tıkla yerleşir).
// Işıklar sunucunun `yapi.baglar`ından: yanıyorsa destek gerçekten bir şey yapıyordur.

import { ses } from '../ses';
import type { BenPaketi } from '../../../shared/oyun/ag';
import { D } from '../../../shared/oyun/denge';
import { HALKALAR, type HalkaTur } from '../../../shared/oyun/halka';
import { adimBul } from '../../../shared/oyun/hikaye';
import { acikKareler, kaldir, yerlestir } from '../../../shared/oyun/kayit';
import type { Niyet } from '../../../shared/oyun/evren';
import {
    BIRLESTIRME_BEDELI, ESSIZLER, GEMILER, GOVDE, KALITE_MAX, KRITIK_SANS, NADIRLIK, SILAH, TURLER, ZAR_MAX, ZAR_MIN, ZIRH_YENILEME,
    cakisanlar, destekMetni, dondur, gemiHucreleri, gemiTanim, govdeRengi, kareYuvasi, kendiYuvasi, kilitliKareler, parcaAdi, parcaSekli,
    saniyelikHasar, satisFiyati, yapiHesapla, yerlesimHucreleri, yuvaAdim,
    type DestekTur, type GemiTanim, type GovdeTur, type Hucre, type Parca, type SilahTur, type SilahYapi, type TurId, type Yapi, type Yerlesim, type Yuva,
} from '../../../shared/oyun/parca';
import { URETICILER, type UreticiId } from '../../../shared/oyun/uretici';
import { ikon } from './ikonlar';
import type { Pencere } from './pencere';
import { BECERI, sema } from '../kontroller';

/** Kare boyu (px, arayüz ölçeği uygulanmadan). */
const C = 40;
/** Bu kadar px kaymadan bırakılan ambar taşı seçilir, sürüklenmez. */
const KAYMA = 4;
/** Ambar çekmecesi: açık mı, liste mi ızgara mı (tarayıcıda saklanır). */
const AMBAR = 'oyun.ambar';
const YUVA_RENK: Record<Yuva, string> = { K: '73,166,255', M: '45,200,150', P: '245,196,81', H: '88,220,240' };
const YUVA_AD: Record<Yuva, string> = { K: 'Kalkan', M: 'Motor', P: 'Prizma', H: 'Hangar' };
const YUVA_IKON: Record<Yuva, string> = { K: 'kalkan', M: 'motor', P: 'yetenek', H: 'dron' };
const COKLU_ADI: Record<SilahTur, string> = { lazer: 'ışın', roket: 'roket', mayin: 'mayın', yildirim: 'şimşek', sok: 'halka', dron: 'dron' };
const BIRIM: Record<string, string> = { kalkan: 'Kalkan', hiz: 'Hız', can: 'Can' };

const anahtar = (x: number, y: number) => `${x},${y}`;
export const sayi = (v: number) => Math.round(v).toLocaleString('tr-TR');
const ondalik = (v: number) => v.toLocaleString('tr-TR', { maximumFractionDigits: 2 });
const yuzde = (v: number) => `%${Math.round(v * 100)}`;
const renk = (n: number) => NADIRLIK[Math.max(0, Math.min(4, n))].css;

export const centik = (n: number) => `<span class="centik">${'<i></i>'.repeat(n)}</span>`;

/** Ambar, Laboratuvar ve Birleştirme listelerinin tek ortak sıralaması: Eşsiz > Nadirlik > Verim > Kalibrasyon > Ad. */
export function parcaSirala(a: Parca, b: Parca): number {
    return (b.essiz ? 1 : 0) - (a.essiz ? 1 : 0)
        || b.n - a.n
        || (b.zar ?? 100) - (a.zar ?? 100)
        || (b.kalite ?? 0) - (a.kalite ?? 0)
        || TURLER[a.tur].ad.localeCompare(TURLER[b.tur].ad, 'tr');
}

/** DOM yeniden kurulurken belirtilen kaydırılabilir kutuların scrollTop konumunu korur. */
export function scrollKoru(kok: HTMLElement, seciciler: readonly string[], fn: () => void): void {
    const kayit = new Map<string, number>();
    for (const s of seciciler) {
        const el = kok.querySelector<HTMLElement>(s);
        if (el && el.scrollTop > 0) kayit.set(s, el.scrollTop);
    }
    fn();
    for (const [s, top] of kayit) {
        const el = kok.querySelector<HTMLElement>(s);
        if (el) el.scrollTop = top;
    }
}

/** SVG içine simge (ikonlar.ts ile aynı çizgiler). */
const simge = (ad: string, cx: number, cy: number, boy: number, col: string) =>
    `<g transform="translate(${cx - boy / 2} ${cy - boy / 2})" style="color:${col}">${ikon(ad, boy)}</g>`;

const altigen = (cx: number, cy: number, r: number) =>
    [0, 1, 2, 3, 4, 5].map(i => { const a = Math.PI / 3 * i; return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`; }).join(' ');

/** Yuva çarpanının açıklaması (kare başına üreticinin yuva adımı). */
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
    else if (s.coklu) l.push(`+${s.coklu} ${COKLU_ADI[s.tur]} (${yuzde(s.cokluPay)})`);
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

/** Izgaranın altındaki değerler; parça elde tutulurken yanlarında fark yazar. */
const DEGERLER: readonly [string, (y: Yapi) => number, string][] = [
    ['Hasar /sn', y => Math.round(saniyelikHasar(y)), 'Tek hedefe, bütün silahlar hazır oldukça ateşlenirse'],
    ['Can', y => y.maxCan, 'Gövde canı'], ['Kalkan', y => y.maxKalkan, 'Kendiliğinden dolar'], ['Hız', y => y.hiz, 'Uçuş hızı'], ['Can yenileme /sn', y => y.yenileme, 'Zırhtan gelir'],
];

/** Tersane listesi: buranın üreticisi önce. */
export const ureticiSirasi = (u: UreticiId | null): GemiTanim[] => [...GEMILER].sort((a, b) => Number(b.uretici === u) - Number(a.uretici === u) || a.id - b.id);
/** Geminin üretici adı; üstüne gelince ızgara felsefesi. */
export const ureticiRozeti = (g: GemiTanim): string => `<span class="uretici ${g.uretici}" title="${URETICILER[g.uretici].soz}">${URETICILER[g.uretici].ad}</span>`;

/** Parça kartı: renkli ad ve çentik, Zar çubuğu, Kalite, Gömülü Taşlar, sayılar, yuva ve bağlantılar. */
export function parcaKarti(p: Partial<Parca> & Pick<Parca, 'tur' | 'n'>, yapi: Yapi | null, adlar?: Map<string, Parca>): string {
    const t = TURLER[p.tur];
    const n = (p.id ? yapi?.renk[p.id] : undefined) ?? p.n;
    const yuva = (p.id ? yapi?.yuva[p.id] : undefined) ?? 1;
    const zar = p.zar ?? 100;
    const kal = p.kalite ?? 0;
    const taslar = p.taslar ?? [];
    let deger = '';
    if (t.sinif === 'silah') {
        const s = p.id ? yapi?.silahlar.find(x => x.pid === p.id) : undefined;
        const tm = SILAH[p.tur as SilahTur];
        const ambHasar = Math.round(tm.hasar * NADIRLIK[p.n].carpan * (1 + kal / 100) * (zar / 100));
        deger = s ? silahOzeti(s) : `${sayi(ambHasar)} hasar · her ${ondalik(tm.sarj)} sn`;
    } else if (t.sinif === 'destek') {
        deger = destekMetni(p.tur as DestekTur, n, kal / 100);
    } else if (t.sinif === 'govde') {
        // Takılıysa sunucunun son çarpanı (renk × Ayarlayıcı/Kalite × yuva × zar); ambardaysa kendi değerleri.
        const g = GOVDE[p.tur as GovdeTur];
        const m = (p.id ? yapi?.govde[p.id] : undefined) ?? (govdeRengi(p.tur, n) * (1 + kal / 100) * (zar / 100));
        deger = `+${sayi(g.deger * m)} ${BIRIM[g.birim]}`;
        if (p.tur === 'zirh') deger += ` · +${sayi(ZIRH_YENILEME * m)} can/sn yenileme`;
    }
    let ek = '';
    if (t.sinif === 'silah' || t.sinif === 'govde') {
        const pct = Math.max(0, Math.min(100, ((zar - ZAR_MIN) / Math.max(1, ZAR_MAX - ZAR_MIN)) * 100));
        const sinif = zar >= 100 ? ' verim-iyi' : ' verim-dusuk';
        ek += `<div class="zar-satir"><span class="kucuk soluk">Verim</span><div class="zar-ray${sinif}"><i style="width:${pct.toFixed(0)}%"></i><span class="zar-orta" title="%100 taban"></span></div><b class="kucuk${zar >= 108 ? ' iyi' : zar < 95 ? ' kotu' : ''}">%${zar}</b></div>`;
    }
    if (kal > 0) ek += `<div class="kucuk vurgu kal-satir">Kalibrasyon +${kal} / ${KALITE_MAX}</div>`;
    if (taslar.length > 0) {
        const tasN = Math.max(0, n - 1);
        ek += `<div class="gomulu-liste">${taslar.map(dt => `<span class="gomulu-hap dahili-hap" title="Silaha yerleşik dahili modül (ızgara yuvası kaplamaz)"><span class="dahili-etiket">DAHİLİ</span>${ikon(dt, 11)}<b>${TURLER[dt].ad}</b> <span class="soluk">${destekMetni(dt, tasN)}</span></span>`).join('')}</div>`;
    }
    if (p.muhurlu) ek += `<div class="kucuk muhur-etiket">✦ Aşırı Yüklü · kilitli</div>`;
    if (yuva !== 1) ek += `<div>${yuvaYazisi(p.tur, yuva)}</div>`;
    else if (kendiYuvasi(p.tur)) ek += `<div class="soluk">${YUVA_AD[kendiYuvasi(p.tur)!]} yuvasının her karesinde %${Math.round(yuvaAdim(yapi?.gemiId ?? 1) * 100)} güçlenir</div>`;
    if (n !== p.n) ek += `<div class="vurgu">Yükseltici ile ${n - p.n === 1 ? 'bir' : 'iki'} renk yukarı</div>`;
    if (p.id && yapi && adlar) {
        const ilgili = yapi.baglar.filter(([d, h]) => d === p.id || h === p.id).map(([d, h]) => (d === p.id ? h : d));
        const isimler = [...new Set(ilgili)].map(id => adlar.get(id)).filter((q): q is Parca => !!q).map(q => TURLER[q.tur].ad);
        if (isimler.length) ek += `<div class="vurgu">Bağlı: ${isimler.join(', ')}</div>`;
        else if (t.sinif === 'destek') ek += `<div class="soluk">Işık sönük: bir silaha dokundur. Aynı destek bir silaha bir kez sayılır, en güçlüsü geçer</div>`;
    }
    const kalBadge = kal > 0 ? `<span class="kal-rozet">+${kal}</span>` : '';
    const ez = p.essiz ? ESSIZLER[p.essiz] : undefined;
    const ezHtml = ez ? `<div class="kucuk essiz-kural">✦ ${ez.kural}</div>` : '';
    return `<div class="baslik n${n}${ez ? ' essiz' : ''}">${parcaAdi(p)} ${centik(p.n)}${kalBadge}</div>
        <div class="soluk">${t.aciklama}</div>${ezHtml}${deger ? `<div class="ac">${deger}</div>` : ''}${ek}`;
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

/** Bir parçanın çizimi (ızgarada ve elde aynı): çok kareli parça tek çerçeve, gömülü taş simgeleri, kalite kenarı, mühür çatlağı. */
function parcaSvg(
    id: string, tur: TurId, n: number, hs: readonly Hucre[], yuva: number, sonuk: boolean,
    ek?: { taslar?: readonly DestekTur[]; kalite?: number; essiz?: string; muhurlu?: 1 },
    clipPrefix = 'gpk',
): Cizim {
    const t = TURLER[tur], col = ek?.essiz ? '#ff6b57' : renk(n);
    const kal = ek?.kalite ?? 0;
    const muhur = !!ek?.muhurlu;
    if (t.sinif === 'destek') {
        const [x, y] = hs[0], cx = x * C + C / 2, cy = y * C + C / 2;
        let g = t.tetik ? `<circle cx="${cx}" cy="${cy}" r="17.5" fill="none" stroke="${col}" stroke-width="1.2" stroke-dasharray="3 2.5"/>` : '';
        g += t.evrensel
            ? `<polygon points="${altigen(cx, cy, 15.5)}" class="gp-tas-ic" stroke="${col}" stroke-width="2"/>`
            : `<circle cx="${cx}" cy="${cy}" r="14" class="gp-tas-ic" stroke="${col}" stroke-width="2"/>`;
        if (kal > 0) g += `<circle cx="${cx}" cy="${cy}" r="16.5" fill="none" stroke="#ffd26a" stroke-width="1.4" stroke-dasharray="${(kal / KALITE_MAX * 103).toFixed(1)} 104" opacity="0.85"/>`;
        if (muhur) g += `<path d="M${cx - 10} ${cy - 10} L${cx - 2} ${cy} L${cx + 9} ${cy + 10}" fill="none" stroke="#ff5268" stroke-width="1.4" opacity="0.85"/>`;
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
    // Mühürlü parça: köşeden köşeye ince kızıl-altın Çöküş çatlağı
    let catlak = '';
    if (muhur) {
        const [x0, y0] = hs[0], [x1, y1] = hs[hs.length - 1];
        const sx = x0 * C + 5, sy = y0 * C + 5, ex = x1 * C + C - 5, ey = y1 * C + C - 5;
        const mx = (sx + ex) / 2 + 4, my = (sy + ey) / 2 - 4;
        catlak = `<path d="M${sx} ${sy} L${mx} ${my} L${ex} ${ey}" fill="none" stroke="#ff5268" stroke-width="1.8" opacity="0.82"/>`;
    }
    // Çerçeve şeklin içine kırpılır: 5 px çizginin içteki yarısı görünür, köşeler birleşik kalır.
    const govde = `<g class="gp-parca${ek?.essiz ? ' essiz' : ''}${muhur ? ' muhurlu' : ''}" data-p="${id}" clip-path="url(#${clipPrefix}-${id})"><g class="gp-dolgu">${kutu}</g>${catlak}<path d="${d}" fill="none" stroke="${col}" stroke-width="5"/></g>`;
    const yer = etiketYeri(hs);
    const isaret = yuva > 1 ? '<tspan class="iyi"> ▲</tspan>' : yuva < 1 ? '<tspan class="kotu"> ▼</tspan>' : '';
    let yazi = simge(tur, yer.simge[0] * C + C / 2, yer.simge[1] * C + C / 2, 18, col);
    const etiketAd = ek?.essiz ? `✦ ${t.ad}` : t.ad;
    if (yer.etiket) yazi += `<text x="${yer.etiket[0] * C + 6}" y="${yer.etiket[1] * C + 14}" class="gp-ad" fill="${col}">${etiketAd}${isaret}</text>`;
    else if (isaret) yazi += `<text x="${hs[0][0] * C + C - 4}" y="${hs[0][1] * C + 13}" class="gp-ad" text-anchor="end">${isaret}</text>`;
    // Kalite dolum çubuğu (en alt soldaki hücrenin dibinde ince altın çizgi + +N)
    if (kal > 0) {
        const altH = [...hs].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
        const kx = altH[0] * C + 4, ky = altH[1] * C + C - 5;
        const kw = Math.max(4, (kal / KALITE_MAX) * (C - 8));
        yazi += `<rect x="${kx}" y="${ky}" width="${kw.toFixed(1)}" height="2.4" rx="1" fill="#ffd26a"/>`;
        yazi += `<text x="${altH[0] * C + 5}" y="${altH[1] * C + C - 8}" class="gp-kal">+${kal}</text>`;
    }
    // Gömülü destek taşları (silahta 1..3 minik yuvarlak taş simgesi — yazı duvarı yok!)
    const gom = ek?.taslar ?? [];
    if (gom.length > 0) {
        const altSag = [...hs].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0];
        const baseX = altSag[0] * C + C - 9, baseY = altSag[1] * C + C - 10;
        gom.forEach((dt, idx) => {
            const gx = baseX - idx * 13;
            yazi += `<circle cx="${gx}" cy="${baseY}" r="5.6" fill="#0d1522" stroke="#ffd26a" stroke-width="1.1"/>`
                + simge(dt, gx, baseY, 8, '#ffe28a');
        });
    }
    return { defs: `<clipPath id="${clipPrefix}-${id}">${kutu}</clipPath>`, govde, yazi: `<g class="gp-yazi" data-p="${id}">${yazi}</g>` };
}

/** Tersane gemi kartı için kompakt ızgara silüeti SVG (K/M/P/H renkli, kilitli kareler kesik çizgili). */
export function gemiSiluetSvg(gemiId: number): string {
    const gm = gemiTanim(gemiId);
    const s = 7;
    const W = Math.max(...gm.maske.map(r => r.length));
    const H = gm.maske.length;
    let body = '';
    gm.maske.forEach((satir, y) => [...satir].forEach((c, x) => {
        if (c === '.') return;
        const X = x * s + 0.5, Y = y * s + 0.5, B = s - 1;
        const z = kareYuvasi(gemiId, x, y);
        const kilitli = c >= '1' && c <= '9';
        if (z === 'P') {
            body += `<polygon points="${X + B / 2},${Y} ${X + B},${Y + B / 2} ${X + B / 2},${Y + B} ${X},${Y + B / 2}" fill="rgba(245,196,81,.75)" stroke="#ffd86b" stroke-width="0.6"/>`;
        } else if (kilitli) {
            const col = z ? `rgba(${YUVA_RENK[z]},.55)` : 'rgba(150,170,200,.35)';
            body += `<rect x="${X + 0.6}" y="${Y + 0.6}" width="${B - 1.2}" height="${B - 1.2}" rx="1" fill="none" stroke="${col}" stroke-width="0.7" stroke-dasharray="1.5 1.2"/>`;
        } else {
            const fill = z ? `rgba(${YUVA_RENK[z]},.5)` : 'rgba(155,180,210,.26)';
            const stroke = z ? `rgba(${YUVA_RENK[z]},.9)` : 'rgba(155,180,210,.45)';
            body += `<rect x="${X}" y="${Y}" width="${B}" height="${B}" rx="1.2" fill="${fill}" stroke="${stroke}" stroke-width="0.6"/>`;
        }
    }));
    return `<svg class="tersane-siluet" width="${W * s}" height="${H * s}" viewBox="0 0 ${W * s} ${H * s}">${body}</svg>`;
}

/** Co-op İncele penceresi için salt-okunur gemi ızgarası SVG önizlemesi. */
export function izgaraOnizlemeSvg(
    gemiId: number, parcalar: readonly Parca[], izgara: readonly Yerlesim[], acilan: readonly string[], yapi: Yapi,
): string {
    const gemi = gemiTanim(gemiId);
    const W = Math.max(...gemi.maske.map(r => r.length));
    const H = gemi.maske.length;
    const kilitli = new Set(kilitliKareler(gemiId, acilan));
    const adlar = new Map(parcalar.map(p => [p.id, p]));
    const rnk = (id: string) => yapi.renk[id] ?? adlar.get(id)?.n ?? 0;
    const dolu = new Set<string>();
    const hucresi = new Map<string, Hucre[]>();
    for (const yer of izgara) {
        const p = adlar.get(yer.p);
        if (!p) continue;
        const hs = yerlesimHucreleri(p, yer);
        hucresi.set(p.id, hs);
        for (const [x, y] of hs) dolu.add(anahtar(x, y));
    }
    let zemin = '';
    gemi.maske.forEach((satir, y) => [...satir].forEach((c, x) => {
        if (c === '.') return;
        const X = x * C, Y = y * C, z = kareYuvasi(gemiId, x, y), zr = z ? YUVA_RENK[z] : null;
        if (z === 'P') {
            zemin += `<polygon points="${X + C / 2},${Y + 2} ${X + C - 2},${Y + C / 2} ${X + C / 2},${Y + C - 2} ${X + 2},${Y + C / 2}" fill="rgba(245,196,81,.24)" stroke="rgba(255,214,102,.9)" stroke-width="1.6"/>`
                + simge('yetenek', X + C / 2, Y + C / 2, 16, '#ffd86b');
            return;
        }
        if (kilitli.has(anahtar(x, y))) {
            zemin += `<rect x="${X + 4}" y="${Y + 4}" width="${C - 8}" height="${C - 8}" rx="6" fill="none" stroke="${zr ? `rgba(${zr},.8)` : 'rgba(150,170,200,.55)'}" stroke-dasharray="4 3"/>`;
            return;
        }
        zemin += `<rect x="${X + 1.5}" y="${Y + 1.5}" width="${C - 3}" height="${C - 3}" rx="6" fill="${zr ? `rgba(${zr},.16)` : 'rgba(150,170,200,.07)'}" stroke="${zr ? `rgba(${zr},.45)` : 'rgba(150,170,200,.2)'}" stroke-width=".6"/>`;
        if (z && !dolu.has(anahtar(x, y))) zemin += simge(YUVA_IKON[z], X + C / 2, Y + C / 2, 15, `rgba(${zr},.6)`);
    }));
    const isikli = new Set(yapi.baglar.map(([d]) => d));
    let defs = '', buyuk = '', taslar = '', yazilar = '', isiklar = '';
    for (const [id, hs] of hucresi) {
        const p = adlar.get(id)!;
        const destek = TURLER[p.tur].sinif === 'destek';
        const c = parcaSvg(id, p.tur, rnk(id), hs, yapi.yuva[id] ?? 1, destek && !isikli.has(id), p, 'gpk-inc');
        defs += c.defs;
        if (destek) taslar += c.govde; else buyuk += c.govde;
        yazilar += c.yazi;
    }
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
    const maxW = 260;
    const gen = Math.min(maxW, W * C);
    const boy = Math.round(gen * (H / W));
    return `<svg class="incele-svg" width="${gen}" height="${boy}" viewBox="0 0 ${W * C} ${H * C}"><defs>${defs}</defs>${zemin}${buyuk}${isiklar}${taslar}${yazilar}</svg>`;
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
    private izinler = { birlestir: false, sat: false, tersane: true };
    /** Yanaşılan hanın tersanesi. */
    private uretici: UreticiId | null = null;
    /** İmlecin yanındaki küçük parça kartı (#arayuz'da: aynı ölçek). */
    private ipucuEl: HTMLElement | null = null;
    private ambarAyar = { acik: true, liste: false };
    private sekme: 'izgara' | 'tersane' = 'izgara';
    private yuvaDondu = false;
    /** Farkı yazılmış yerleşim; her çizimde sıfırlanır. */
    private sonFark = '';
    private rehberKareler: readonly Hucre[] | null = null;
    private rehberParcaId: string | null = null;
    private rehberImza = '';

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

    /** Açılış yuva adımında Kalkan/parça döndürüldü mü. */
    yuvaDonduMu(): boolean {
        return this.yuvaDondu;
    }

    /** Eğitimde ekipman/skill yerleştirme hedef şekli ve ambardaki hedef parça sarı vurgusu. */
    rehberAyarla(kareler: readonly Hucre[] | null, parcaId: string | null): void {
        const imza = `${kareler ? kareler.map(h => h.join(',')).join(';') : ''}|${parcaId ?? ''}`;
        if (imza === this.rehberImza) return;
        this.rehberImza = imza;
        this.rehberKareler = kareler;
        this.rehberParcaId = parcaId;
        this.rehberUygula();
    }

    private rehberUygula(): void {
        if (!this.p.acik) return;
        const kat = this.izgaraEl?.querySelector<SVGGElement>('.gp-rehber-sekil');
        if (kat) {
            const ks = this.rehberKareler;
            if (ks && ks.length > 0) {
                const set = new Set(ks.map(h => anahtar(h[0], h[1])));
                let d = '';
                let dolgu = '';
                for (const [x, y] of ks) {
                    const X = x * C, Y = y * C;
                    dolgu += `<rect class="gp-rh-dolgu" x="${X + 2}" y="${Y + 2}" width="${C - 4}" height="${C - 4}" rx="5"/>`;
                    if (!set.has(anahtar(x, y - 1))) d += `M${X + 1.5} ${Y + 1.5}H${X + C - 1.5}`;
                    if (!set.has(anahtar(x, y + 1))) d += `M${X + 1.5} ${Y + C - 1.5}H${X + C - 1.5}`;
                    if (!set.has(anahtar(x - 1, y))) d += `M${X + 1.5} ${Y + 1.5}V${Y + C - 1.5}`;
                    if (!set.has(anahtar(x + 1, y))) d += `M${X + C - 1.5} ${Y + 1.5}V${Y + C - 1.5}`;
                }
                const daire = ks.length === 1
                    ? `<circle class="gp-rh-daire" cx="${ks[0][0] * C + C / 2}" cy="${ks[0][1] * C + C / 2}" r="14"/>`
                    : '';
                kat.innerHTML = `${dolgu}${daire}<path class="gp-rh-hat" d="${d}"/>`;
            } else {
                kat.innerHTML = '';
            }
        }
        const pid = this.rehberParcaId;
        this.p.govde.querySelectorAll<HTMLElement>('.gp-tas').forEach(el => {
            const esles = !!pid && (el.dataset.p === pid || (el.dataset.pids?.split(',').includes(pid) ?? false));
            el.classList.toggle('rehber-parca', esles);
        });
    }

    /** Handa birleştirme ve satış açılır (§3). */
    izin(birlestir: boolean, sat: boolean, uretici: UreticiId | null, tersane = true): void {
        if (birlestir === this.izinler.birlestir && sat === this.izinler.sat && tersane === this.izinler.tersane && uretici === this.uretici) return;
        this.izinler = { birlestir, sat, tersane };
        if (!tersane) this.sekme = 'izgara';
        this.uretici = uretici;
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
            const hs = yerlesimHucreleri(p, yer);
            hucresi.set(p.id, hs);
            for (const [x, y] of hs) this.dolu.set(anahtar(x, y), p.id);
        }

        // Zemin: düz kare, yuva (renkli, boşsa soluk simge), kilitli (kesik çizgi, kilit).
        let zemin = '';
        gemi.maske.forEach((satir, y) => [...satir].forEach((c, x) => {
            if (c === '.') return;
            const X = x * C, Y = y * C, z = kareYuvasi(kayit.gemi, x, y), zr = z ? YUVA_RENK[z] : null;
            if (z === 'P') {
                zemin += `<polygon points="${X + C / 2},${Y + 2} ${X + C - 2},${Y + C / 2} ${X + C / 2},${Y + C - 2} ${X + 2},${Y + C / 2}" fill="rgba(245,196,81,.24)" stroke="rgba(255,214,102,.9)" stroke-width="1.6"/>`
                    + simge('yetenek', X + C / 2, Y + C / 2, 16, '#ffd86b');
                return;
            }
            if (kilitli.has(anahtar(x, y))) {
                zemin += `<rect x="${X + 4}" y="${Y + 4}" width="${C - 8}" height="${C - 8}" rx="6" fill="none" stroke="${zr ? `rgba(${zr},.8)` : 'rgba(150,170,200,.55)'}" stroke-dasharray="4 3"/>`
                    + simge('kilit', X + C / 2, Y + C / 2, 13, 'rgba(150,170,200,.6)');
                return;
            }
            zemin += `<rect data-kare="${x},${y}" x="${X + 1.5}" y="${Y + 1.5}" width="${C - 3}" height="${C - 3}" rx="6" fill="${zr ? `rgba(${zr},.16)` : 'rgba(150,170,200,.07)'}" stroke="${zr ? `rgba(${zr},.45)` : 'rgba(150,170,200,.2)'}" stroke-width=".6"/>`;
            if (z && !this.dolu.has(anahtar(x, y))) zemin += simge(YUVA_IKON[z], X + C / 2, Y + C / 2, 15, `rgba(${zr},.6)`);
        }));

        // Parçalar: önce gövde ve silahlar, sonra ışıklar, en üstte destek taşları ve yazılar.
        const isikli = new Set(yapi.baglar.map(([d]) => d));
        let defs = '', buyuk = '', taslar = '', yazilar = '';
        for (const [id, hs] of hucresi) {
            const p = adlar.get(id)!;
            const destek = TURLER[p.tur].sinif === 'destek';
            const c = parcaSvg(id, p.tur, rnk(id), hs, yapi.yuva[id] ?? 1, destek && !isikli.has(id), p);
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
            const destekler = [
                ...s.destekler.map(id => adlar.get(id)).filter((q): q is Parca => !!q).map(q => `<span class="n${rnk(q.id)}">${TURLER[q.tur].ad}</span>`),
                ...(s.gomuluTaslar ?? []).map(dt => `<span class="vurgu">✦ ${TURLER[dt].ad}</span>`),
            ].join(' · ');
            const tus = i === 0 ? '<kbd>Boşluk</kbd>' : i > 0 ? `<kbd>${BECERI[sema()][i - 1]}</kbd>`
                : s.tur === 'lazer' ? '<span class="soluk kucuk">çubukta tıkla: bu lazerle saldır</span>' : '<span class="soluk kucuk">tuş yok</span>';
            return `<div class="gp-silah" data-p="${s.pid}">
                <div class="gp-s-bas"><span class="n${s.n}">${parcaAdi(adlar.get(s.pid) ?? { tur: s.tur })}</span>${tus}
                    ${y && y < 1 ? `<span class="gp-rozet kotu">▼ yuvada %${Math.round((1 - y) * 100)} zayıf</span>` : ''}</div>
                <div class="soluk">${destekler || 'Destek yok'}</div>
                <div>${silahOzeti(s)}</div></div>`;
        }).join('') || '<div class="soluk">Silah yok</div>';

        // Ambar: birebir aynı sade parçalar gruplanır; zar/taş/kalite/eşsiz/mühür farkı olanlar yan yana karşılaştırılır!
        const takili = new Set(kayit.izgara.map(z => z.p));
        const gruplar = new Map<string, Parca[]>();
        for (const p of kayit.parcalar) {
            if (takili.has(p.id)) continue;
            const sKey = p.ozelSekil ? p.ozelSekil.map(h => `${h[0]}:${h[1]}`).join(';') : '';
            const g = `${p.tur}|${p.n}|${p.zar ?? 100}|${p.kalite ?? 0}|${(p.taslar ?? []).join(',')}|${p.essiz ?? ''}|${p.muhurlu ?? 0}|${sKey}`;
            gruplar.set(g, [...(gruplar.get(g) ?? []), p]);
        }
        const gSira = [...gruplar.values()].sort((a, b) => parcaSirala(a[0], b[0]));
        const secili = this.secili ? adlar.get(this.secili) : undefined;
        if (this.secili && (!secili || takili.has(secili.id))) this.secili = null;
        const ambarAcik = this.ambarAyar.acik || ['izgara', 'ikinci_silah'].includes(adimBul(kayit.hikaye).kod);
        const { liste } = this.ambarAyar;
        const ambar = gSira.map(g => {
            const p = g[0];
            const sec = secili && secili.id === p.id ? ' secili' : '';
            const kal = p.kalite ?? 0;
            const tasHtml = (p.taslar ?? []).length
                ? `<span class="gp-mini-taslar">${(p.taslar ?? []).map(dt => `<i title="${TURLER[dt].ad}">${ikon(dt, 9)}</i>`).join('')}</span>` : '';
            const kalHtml = kal > 0 ? `<span class="gp-kal-cubuk" style="width:${Math.round(kal / KALITE_MAX * 100)}%"></span>` : '';
            const ekSinif = `${p.essiz ? ' essiz' : ''}${p.muhurlu ? ' muhurlu' : ''}`;
            const pids = g.map(x => x.id).join(',');
            return liste
                ? `<div class="gp-tas satir-t n${p.n}${sec}${ekSinif}" data-p="${p.id}" data-pids="${pids}">${ikon(p.tur, 16)}<span class="ad">${parcaAdi(p)}${kal > 0 ? ` +${kal}` : ''}</span>${centik(p.n)}${tasHtml}<span class="ara"></span>${p.zar && p.zar !== 100 ? `<span class="kucuk soluk">%${p.zar}</span>` : ''}${g.length > 1 ? `<b>×${g.length}</b>` : ''}</div>`
                : `<div class="gp-tas n${p.n}${sec}${ekSinif}" data-p="${p.id}" data-pids="${pids}">${ikon(p.tur, 20)}${tasHtml}${kalHtml}${g.length > 1 ? `<b>${g.length}</b>` : ''}</div>`;
        }).join('');
        const adet = gSira.reduce((n, g) => n + g.length, 0);

        // Seçili modülün düğmesi çekmecenin altında (Birleştirme yalnızca İstasyon Merkezi → Birleştir sekmesinde).
        const sec = this.secili ? adlar.get(this.secili) : undefined;
        let alt: string;
        if (sec) {
            const yer = this.izinler.sat ? '' : ' title="İstasyonda"';
            const sat = `<button class="dugme ikincil kucuk-d" data-sat="${sec.id}"${yer} ${this.izinler.sat ? '' : 'disabled'}>Sat +${satisFiyati(sec)}</button>`;
            alt = `<div class="n${sec.n}">${parcaAdi(sec)} ${centik(sec.n)}</div><div class="satir">${sat}</div>`;
        } else alt = `<div class="soluk">${adet ? 'Sürükle · R: döndür' : 'Ambar boş'}</div>`;

        const acik = gemiHucreleri(kayit.gemi, acilan).size;
        this.p.ek(`${gemi.ad} (${gemi.rol}) · ${acik} / ${acik + kilitli.size} kare`);

        // Halka Yuvası şeridi (1 yuva Gemi 1-4 · 2 yuva Kervansaray)
        const yuvaSayi = gemi.halkaYuvasi;
        const halkaById = new Map((kayit.halkalar ?? []).map(h => [h.id, h]));
        const takiliHalka = (idx: number) => {
            const id = kayit.takiliHalkalar?.[idx];
            return id ? halkaById.get(id) ?? null : null;
        };
        const halkaKart = [0, ...(yuvaSayi === 2 ? [1] : [])].map(idx => {
            const hp = takiliHalka(idx);
            const ht = hp ? HALKALAR[hp.tur] : null;
            return `<div class="gp-halka-yuva">
                <div class="satir kucuk"><span class="vurgu">${ikon('halka', 13)} ${idx === 0 ? 'Ana Halka' : '2. Halka (Anlık)'}</span><span class="ara"></span><b>${ht ? ht.ad : 'Boş'}</b></div>
                ${hp && ht ? `<div class="kucuk soluk">Öz ${hp.dolu.toFixed(1)} / ${ht.kap} · ${ht.menzil * (hp.superSarj ? 2 : 1)} ly sıçrama</div>` : '<div class="kucuk soluk">Yedek halka takılabilir</div>'}
            </div>`;
        }).join('');
        const yedekHalkalar = (kayit.halkalar ?? []).filter(h => !(kayit.takiliHalkalar ?? []).includes(h.id));
        const yedekHtml = yedekHalkalar.map(h => {
            const t = HALKALAR[h.tur];
            return `<button class="dugme ikincil kucuk-d" data-halka-tak="${h.id}" title="${t.aciklama}">${t.ad} (${h.dolu.toFixed(0)}/${t.kap}) · Tak</button>`;
        }).join('');
        const takasHtml = this.izinler.sat
            ? (['kervan', 'derin', 'sessiz', 'asiri'] as HalkaTur[]).map(tur => {
                const t = HALKALAR[tur];
                return `<button class="dugme ikincil kucuk-d" data-halka-takas="${tur}" ${kayit.kredi < t.fiyat ? 'disabled' : ''} title="${t.aciklama}">${t.ad.split(' ')[0]} · ${sayi(t.fiyat)} Kr</button>`;
            }).join('')
            : '<span class="kucuk soluk">Halka takası: açık istasyonda</span>';

        const sekmeCubuk = `<div class="gp-sekmeler">
            <button class="dugme kucuk-d${this.sekme === 'izgara' ? '' : ' ikincil'}" data-sekme="izgara">Izgara & Halka</button>
            ${this.izinler.tersane ? `<button class="dugme kucuk-d${this.sekme === 'tersane' ? '' : ' ikincil'}" data-sekme="tersane">Tersane (5 Gemi)</button>` : ''}
            <span class="ara"></span>
            <span class="kucuk soluk">V: <b>${gemi.aktifAd}</b></span>
        </div>`;

        const tersaneHtml = `<div class="gp-tersane">${ureticiSirasi(this.uretici).map(gm => {
            const acikMi = (kayit.acikGemiler ?? [1]).includes(gm.id);
            const aktifMi = kayit.gemi === gm.id;
            const semaSayi = gm.sema ? (kayit.semalar?.[gm.sema] ?? 0) : 1;
            const bedelNot = acikMi ? '' : `<span class="kucuk soluk">${sayi(gm.fiyat)} Kr · Şema ${semaSayi}/1</span>`;
            const btn = aktifMi
                ? '<button class="dugme kucuk-d" disabled>Aktif</button>'
                : acikMi
                    ? `<button class="dugme kucuk-d" data-gemi-sec="${gm.id}" ${this.izinler.sat ? '' : 'disabled title="Gemi değişimi: açık istasyonda"'}>Geç</button>`
                    : this.uretici && gm.uretici !== this.uretici
                        ? `<span class="kucuk soluk">${URETICILER[gm.uretici].ad} tersanelerinde</span>`
                        : `<button class="dugme ikincil kucuk-d" data-gemi-insa="${gm.id}" ${this.izinler.sat && semaSayi > 0 && kayit.kredi >= gm.fiyat ? '' : 'disabled'}>İnşa Et</button>`;
            return `<div class="gp-gemi-kart${aktifMi ? ' aktif' : ''}${!acikMi && this.uretici && gm.uretici !== this.uretici ? ' rakip' : ''}">
                <div class="tersane-satir">${gemiSiluetSvg(gm.id)}<div style="flex:1;min-width:0">
                    <div class="satir"><b>${gm.ad}</b>${ureticiRozeti(gm)}<span class="kucuk soluk">${gm.rol} · ${gm.halkaYuvasi} Halka</span><span class="ara"></span>${bedelNot}${btn}</div>
                    <div class="kucuk soluk"><b>Pasif (${gm.pasifAd}):</b> ${gm.pasifAciklama}</div>
                    <div class="kucuk" style="color:#ffd878"><b>V (${gm.aktifAd}):</b> ${gm.aktifAciklama}</div>
                </div></div>
            </div>`;
        }).join('')}</div>`;

        const icerik = this.sekme === 'tersane'
            ? `<div class="gp-ana">${sekmeCubuk}${tersaneHtml}</div>`
            : `<div class="gp-ana">
                ${sekmeCubuk}
                <div class="gp-ust">
                    <div class="gp-sol">
                        <div class="gp-izgara" style="width:${W * C}px;height:${H * C}px">
                            <svg width="${W * C}" height="${H * C}" viewBox="0 0 ${W * C} ${H * C}">
                                <defs>${defs}</defs>${zemin}<g class="gp-onizleme"></g>${buyuk}${isiklar}${taslar}${yazilar}<g class="gp-onizleme-ust"></g><g class="gp-rehber-sekil"></g>
                            </svg>
                        </div>
                        <div class="gp-lejant"><span><i class="sw k"></i>Kalkan</span><span><i class="sw m"></i>Motor</span><span><i class="sw p"></i>Prizma</span><span><i class="sw h"></i>Hangar</span><span><i class="sw kilit"></i>Kilitli</span></div>
                    </div>
                    <div class="gp-bag">${panel}</div>
                </div>
                <div class="gp-degerler">
                    ${DEGERLER.map(([ad, oku, ipucu]) => `<div title="${ipucu}"><span>${ad}</span><b>${sayi(oku(yapi))}<em></em></b></div>`).join('')}
                </div>
                <div class="gp-halka-kutu">
                    <div class="gp-halka-satir">${halkaKart}</div>
                    ${yedekHtml ? `<div class="obj-eylem">${yedekHtml}</div>` : ''}
                    <div class="obj-eylem"><span class="kucuk soluk">Halka Takası:</span>${takasHtml}</div>
                </div>
            </div>`;

        scrollKoru(this.p.govde, ['.gp-taslar', '.gp-tersane'], () => {
            this.p.govde.innerHTML = `<div class="gemi-pen">
                ${icerik}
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
        });
        this.izgaraEl = this.p.govde.querySelector('.gp-izgara');
        this.sonFark = '';
        this.ipucu(null);
        this.bagla();
        if (this.tut) {
            this.izgaraEl?.querySelectorAll(`[data-p="${this.tut.pid}"]`).forEach(x => x.classList.add('tutuluyor'));
            this.onizle(this.sonFare);
        }
        this.rehberUygula();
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
        g.querySelectorAll<HTMLElement>('[data-sekme]').forEach(b => {
            b.onclick = () => {
                this.sekme = b.dataset.sekme as 'izgara' | 'tersane';
                this.ciz();
            };
        });
        g.querySelectorAll<HTMLElement>('[data-gemi-sec]').forEach(b => {
            b.onclick = () => this.niyet({ t: 'gemiSec', id: Number(b.dataset.gemiSec) });
        });
        g.querySelectorAll<HTMLElement>('[data-gemi-insa]').forEach(b => {
            b.onclick = () => this.niyet({ t: 'gemiInsa', id: Number(b.dataset.gemiInsa) });
        });
        g.querySelectorAll<HTMLElement>('[data-halka-tak]').forEach(b => {
            b.onclick = () => this.niyet({ t: 'halkaTak', yuva: 0, id: b.dataset.halkaTak! });
        });
        g.querySelectorAll<HTMLElement>('[data-halka-takas]').forEach(b => {
            b.onclick = () => this.niyet({ t: 'halkaTakas', tur: b.dataset.halkaTakas as HalkaTur });
        });
        const iz = this.izgaraEl;
        if (iz) {
            iz.addEventListener('pointerdown', (e) => {
                if (this.tut || !this.ben) return;
                const c = this.hucre(e);
                const pid = c && this.dolu.get(anahtar(c[0], c[1]));
                if (!pid) return;
                e.preventDefault();
                if (e.button === 2) { this.kaldirYerel(pid); return; }
                if (e.button !== 0) return;
                const yer = this.ben.kayit.izgara.find(z => z.p === pid)!;
                const hs = dondur(parcaSekli(this.parca(pid)!), yer.r);
                const tutulan = hs.find(h => h[0] === c![0] - yer.x && h[1] === c![1] - yer.y) ?? hs[0];
                this.basla(pid, yer.r, tutulan, true, false, e);
            });
            iz.addEventListener('contextmenu', (e) => e.preventDefault());
            iz.addEventListener('pointermove', (e) => {
                const c = this.hucre(e);
                this.ipucu(c ? this.dolu.get(anahtar(c[0], c[1])) ?? null : null, e);
            });
            iz.addEventListener('pointerleave', () => this.ipucu(null));
        }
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
        ses.cal('parca_al');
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
        const once = dondur(parcaSekli(p), t.r);
        const i = once.findIndex(h => h[0] === t.tutulan[0] && h[1] === t.tutulan[1]);
        t.r = (t.r + 1) % 4;
        t.tutulan = dondur(parcaSekli(p), t.r)[Math.max(0, i)];
        if (this.ben && adimBul(this.ben.kayit.hikaye).kod === 'izgara') {
            this.yuvaDondu = true;
            this.niyet({ t: 'ders', ne: 'dondur' });
        }
        ses.cal('parca_don');
        this.hayaletCiz();
        this.hareket(this.sonFare);
    }

    private hayaletCiz(): void {
        const t = this.tut;
        const p = t && this.parca(t.pid);
        if (!t || !p) return;
        const k = this.olcek();
        const hs = dondur(parcaSekli(p), t.r);
        const W = Math.max(...hs.map(h => h[0])) + 1, H = Math.max(...hs.map(h => h[1])) + 1;
        const c = parcaSvg(`h${p.id}`, p.tur, p.n, hs, 1, false, p);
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
            if (p) {
                // Açılış ızgara dersinde Kalkan dikey başlar: R/Sağ Tık ile döndürmeden (1,4) mavi yuvasına sığmaz.
                const r0 = this.ben && adimBul(this.ben.kayit.hikaye).kod === 'izgara' && p.tur === 'kalkan' && !this.yuvaDondu ? 1 : 0;
                this.basla(p.id, r0, dondur(parcaSekli(p), r0)[0], false, false, e);
            }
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
        let sonra: Yerlesim[] | null = null;
        if (t && ben && c && p) {
            const { kayit } = ben, acilan = acikKareler(kayit);
            const kare = (h: Hucre, s: string) => `<rect class="gp-o ${s}" x="${h[0] * C + 2}" y="${h[1] * C + 2}" width="${C - 4}" height="${C - 4}" rx="6"/>`;
            if (TURLER[p.tur].sinif === 'plaka') {
                a = kare(c, kilitliKareler(kayit.gemi, acilan).includes(anahtar(c[0], c[1])) ? 'iyi' : 'kotu');
            } else if (gemiTanim(kayit.gemi).maske[c[1]]?.[c[0]] !== '.') {
                const yeni = { p: p.id, ...this.capa(t, c), r: t.r };
                const cak = cakisanlar(kayit.gemi, kayit.parcalar, kayit.izgara, yeni, acilan);
                const s = !cak || cak.length > 1 ? 'kotu' : cak.length === 1 ? 'degis' : 'iyi';
                if (s !== 'kotu') sonra = [...kayit.izgara.filter(z => z.p !== p.id && !cak!.includes(z.p)), yeni];
                const { W, H } = this.boyut();
                a = yerlesimHucreleri(p, yeni).filter(([x, y]) => x >= 0 && y >= 0 && x < W && y < H).map(h => kare(h, s)).join('');
                // Yer değiştirecek parça: ambara inecek, üstüne sarı çerçeve.
                if (cak?.length === 1) {
                    const z = kayit.izgara.find(q => q.p === cak[0]);
                    const q = this.parca(cak[0]);
                    if (z && q) u = yerlesimHucreleri(q, z).map(h => kare(h, 'degis ust')).join('');
                }
            }
        }
        alt.innerHTML = a;
        ust.innerHTML = u;
        this.farkYaz(sonra);
    }

    /** Parça buraya bırakılırsa değerler ne kadar değişir; `null` farkları siler. */
    private farkYaz(izgara: Yerlesim[] | null): void {
        if (!this.ben) return;
        const anahtarF = izgara ? JSON.stringify(izgara[izgara.length - 1]) : '';
        if (anahtarF === this.sonFark) return;
        this.sonFark = anahtarF;
        const { kayit: k, yapi } = this.ben, yeni = izgara && yapiHesapla(k.gemi, k.parcalar, izgara, acikKareler(k), k.cubuk);
        this.p.govde.querySelectorAll<HTMLElement>('.gp-degerler em').forEach((em, i) => {
            const f = yeni ? Math.round(DEGERLER[i][1](yeni) - DEGERLER[i][1](yapi)) : 0;
            em.textContent = f ? `${f > 0 ? '+' : '−'}${sayi(Math.abs(f))}` : '';
            em.className = f < 0 ? 'eksi' : '';
        });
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
        // Yerinden oynamadan bırakılan parça: yalnız tıklandı, takma sesi ve niyet yok
        const simdiki = t.takili ? kayit.izgara.find(z => z.p === p.id) : undefined;
        if (simdiki && simdiki.x === yeni.x && simdiki.y === yeni.y && simdiki.r === yeni.r) { this.ciz(); return; }
        const cak = cakisanlar(kayit.gemi, kayit.parcalar, kayit.izgara, yeni, acilan);
        if (!cak || cak.length > 1) { ses.cal('parca_uymaz'); this.ciz(); return; }   // sığmıyor: yerine döner
        const eski = cak.length === 1 ? kayit.izgara.find(z => z.p === cak[0]) : undefined;
        this.yerlestirYerel(yeni);
        ses.cal('parca_tak');
        // Yer değiştirme: üstüne bırakılan parça ambara indi; ele al, sonraki tıkla yerleşsin.
        const q = eski && this.parca(eski.p);
        if (eski && q) {
            const hs = dondur(parcaSekli(q), eski.r);
            this.ciz();
            this.basla(q.id, eski.r, hs[0], false, true, e);
            return;
        }
        this.ciz();
    }
}
