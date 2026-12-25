// Sahnenin üstündeki yazılar (Seçenek A · Floating Origin · Zero-Alloc & DOM-Diff):
//   - Hasar sayıları, oyuncu/düşman etiketleri, yakın POI etiketleri ve olay mesajları.
//   - Kare başına sıfır Set tahsisi; yalnızca değişen HTML/sınıf/konum DOM'a yazılır.
//   - Sürü etiketleri en yakın/hedeflenen 16 birimle sınırlandırılır (DOM darboğazı önlenir).

import { KAPTAN_IS } from '../../shared/oyun/ag';
import { IS_ADI } from '../../shared/oyun/kaptan';
import * as THREE from 'three';
import { DUSMAN_BAYRAK, type DurumPaketi } from '../../shared/oyun/ag';
import { sistemBul } from '../../shared/oyun/galaksi';
import { MADENLER, MADEN_TURLERI } from '../../shared/oyun/maden';
import { TURLER, parcaAdi } from '../../shared/oyun/parca';
import { SC, mesafeYaz } from '../../shared/oyun/supercruise';
import { sistemMadeni } from '../../shared/oyun/yildiz';
import { ekCoz } from '../../shared/oyun/ekler';
import { DUSMAN_ADI, damarAdi, dusmanBasligi } from './adlar';
import { etiketSec } from './arayuz/kademe';
import { ikonSvg, poiIkonu } from './arayuz/yerIkon';
import { GEZEGEN_BUYUTME } from './gezegenCizim';
import type { Istemci, SuruG, YerdeParca } from './istemci';
import type { Sahne } from './sahne';
import { ses } from './ses';
import { gemiAltKenar } from './gemiler3d';

const SAYI_HAVUZ = 48;
const SAYI_OMUR = 0.9;
const SURU_ETIKET_MAX = 16;
/** Karşılaşma bu kadar yakınken adı durumuyla birlikte yazılır (br). */
const KARSILASMA_YAKIN = 3_200;

interface Sayi { el: HTMLElement; x: number; z: number; t: number; aktif: boolean }
interface EtiketKaydi { el: HTMLElement; html: string; cls: string; x: number; y: number; kare: number }

/** Yerdeki etiketlerin satır yüksekliği (px). */
const YP_BOY = 27;

export class Yazilar {
    readonly kok: HTMLElement;
    /** Kuşağın kristali kaldı mı (Baglanti.damarVar). */
    damarVar: (kod: string) => boolean = () => false;
    /** Hikâye adımının yeri: adı her uzaklıkta yazılır. */
    gorevYeri: string | null = null;
    private dikkatler: { kim: string; x: number; z: number; bitis: number }[] = [];
    private akis: HTMLElement;
    private sayilar: Sayi[] = [];
    private sira = 0;
    private etiketler = new Map<string, EtiketKaydi>();
    private kareId = 0;
    private v = new THREE.Vector3();
    private bana = { n: 0, x: 0, z: 0, t: 1 };
    private suruAday: { s: SuruG; skor: number }[] = [];
    /** Gösterilecek parti üyesi kimlikleri (adları yeşil). */
    parti: ReadonlySet<string> = new Set();
    /** Parti liderinin kilitlediği düşman id'si (üstünde yeşil ok). */
    liderHedef: number | null = null;
    ipucu: { tus: string; is: string; yer: { x: number; z: number } | null } | null = null;
    /** Ekran dışında kalınca kenarda okla gösterilen yakın yer (ölü gemi). */
    isaret: { ad: string; x: number; z: number } | null = null;
    /** Yerdeki parçanın etiketine basıldı. */
    onTopla?: (id: number) => void;
    /** Alt ile gizlenir; mor ve üstü hep görünür. */
    etiketAcik = true;
    private gorulenParca = new Set<number>();
    /** Kendi adım ve çubuklarım (açılışın ilk anlarında yok). */
    benEtiketi = true;
    /** Kaptanların son sözleri. */
    private sozler = new Map<string, { metin: string; bitis: number }>();
    private yon = { el: document.createElement('div'), ok: null as unknown as HTMLElement, yazi: null as unknown as HTMLElement, html: '', aci: 0, r: 128, gor: 0 };

    constructor() {
        this.kok = document.createElement('div');
        this.kok.id = 'sahne-yazi';
        this.akis = document.createElement('div');
        this.akis.className = 'mesaj-akis';
        this.kok.appendChild(this.akis);
        // Etiket her kare yer değiştirir: tık değil basış dinlenir
        this.kok.addEventListener('pointerdown', e => {
            const id = (e.target as HTMLElement).closest<HTMLElement>('[data-topla]')?.dataset.topla;
            if (!id || e.button !== 0) return;
            e.preventDefault();
            e.stopPropagation();
            this.onTopla?.(Number(id));
        });
        this.yon.el.className = 'yon-oku';
        this.yon.el.innerHTML = '<svg viewBox="-16 -16 32 32" width="32" height="32"><path d="M13 0 -9 -10.5 -4.5 0 -9 10.5Z"/></svg><div></div>';
        [this.yon.ok, this.yon.yazi] = [...this.yon.el.children] as HTMLElement[];
        this.kok.appendChild(this.yon.el);
        document.body.appendChild(this.kok);
        for (let i = 0; i < SAYI_HAVUZ; i++) {
            const el = document.createElement('div');
            el.className = 'hasar-sayi';
            el.style.display = 'none';
            this.kok.appendChild(el);
            this.sayilar.push({ el, x: 0, z: 0, t: 0, aktif: false });
        }
    }

    olaylar(d: DurumPaketi, benId: string | null): void {
        const toplam = new Map<string | number, { x: number; z: number; n: number; kritik: boolean; arkadan: boolean }>();
        for (const o of d.ol) {
            if (o[0] === 'i') this.dikkatler = [...this.dikkatler.filter(q => q.kim !== o[1]), { kim: o[1], x: o[2], z: o[3], bitis: performance.now() + 6000 }];
            if (o[0] === 's') {
                this.mesaj(o[1]);
                const m = o[1];
                if (m.includes('Aşırı Yük:') || m.includes('Büyük İkramiye') || m.includes('Çöküş Riski')) ses.ocak('muhur');
                else if (m.includes('kalibre edildi')) ses.ocak('bile');
                else if (/ → |bir üst renge|verimi %|dahili modülleri|şekli değişti/.test(m)) ses.ocak('dov');
                else if (m.includes('ayrıştırıldı')) ses.ocak('sok');
                else if (m.includes('Sinyal Kaydı')) ses.kontrat();
                else if (m.includes('enkazından')) ses.ganimet(4, 0);
                continue;
            }
            if (o[0] === 'w') { this.sozler.set(o[1], { metin: o[2], bitis: performance.now() + 4_500 }); continue; }
            if (o[0] !== 'v') continue;
            const [, hedef, miktar, x, z, kaynak, kritik] = o;
            if (hedef === benId) {
                this.bana.n += miktar; this.bana.x = x; this.bana.z = z;
                continue;
            }
            if (kaynak !== benId) continue;
            if (kritik === 1) ses.kritik();
            const t = toplam.get(hedef);
            if (t) { t.n += miktar; t.kritik ||= kritik === 1; t.arkadan ||= kritik === 2; }
            else toplam.set(hedef, { x, z, n: miktar, kritik: kritik === 1, arkadan: kritik === 2 });
        }
        for (const t of toplam.values()) this.hasar(t.x, t.z, t.n, false, t.kritik, t.arkadan);
    }

    private hasar(x: number, z: number, n: number, bana: boolean, kritik = false, arkadan = false): void {
        const s = this.sayilar.find(v => !v.aktif) ?? this.sayilar[this.sira++ % SAYI_HAVUZ];
        s.aktif = true;
        s.t = 0;
        s.x = x + (Math.random() - 0.5) * 24;
        s.z = z;
        s.el.textContent = Math.round(n).toLocaleString('tr-TR');
        s.el.className = `hasar-sayi${bana ? ' bana' : kritik ? ' kritik' : arkadan ? ' arkadan' : n >= 2000 ? ' buyuk' : ''}`;
        s.el.style.display = '';
    }

    mesaj(metin: string): void {
        const el = document.createElement('div');
        el.textContent = metin;
        this.akis.appendChild(el);
        while (this.akis.children.length > 4) this.akis.firstElementChild!.remove();
        setTimeout(() => el.classList.add('sonuyor'), 3800);
        setTimeout(() => el.remove(), 4500);
    }

    /** Floating-origin ekran projeksiyonu: dünya konumundan (ox, oz) çıkarır. */
    private ekran(kamera: THREE.Camera, x: number, z: number, ox: number, oz: number, y = 0): [number, number, boolean] {
        this.v.set(x - ox, y, z - oz).project(kamera);
        return [(this.v.x + 1) / 2 * innerWidth, (1 - this.v.y) / 2 * innerHeight, this.v.z < 1 && Math.abs(this.v.x) < 1.1 && Math.abs(this.v.y) < 1.1];
    }

    private etiketKoy(id: string, sinif: string, html: string, px: number, py: number): void {
        let rec = this.etiketler.get(id);
        if (!rec) {
            const el = document.createElement('div');
            this.kok.appendChild(el);
            rec = { el, html: '', cls: '', x: -99999, y: -99999, kare: this.kareId };
            this.etiketler.set(id, rec);
        }
        rec.kare = this.kareId;
        if (rec.html !== html) { rec.el.innerHTML = html; rec.html = html; }
        if (rec.cls !== sinif) { rec.el.className = sinif; rec.cls = sinif; }
        const ix = px | 0, iy = py | 0;
        if (rec.x !== ix || rec.y !== iy) {
            rec.x = ix; rec.y = iy;
            rec.el.style.transform = `translate(${ix}px, ${iy}px) translateX(-50%)`;
        }
    }

    /** Geminin çevresindeki sabit halkada dönen tek ok. Hedef ekrana girince ok söner; dersin gösterdiği yerin üstünde işaret kalır. */
    private yonOku(h: { ad: string; sx: number; sy: number; uzak: number; secili: boolean; ders: boolean } | null, r: number, kavga: boolean, dt: number): void {
        const y = this.yon, cx = innerWidth / 2, cy = innerHeight / 2;
        const ekranda = !!h && h.sx > 70 && h.sx < innerWidth - 70 && h.sy > 60 && h.sy < innerHeight - 150;
        if (h && ekranda && h.ders) this.etiketKoy('yer', 'yer-isareti', `<div>${esc(h.ad)} · ${mesafeYaz(h.uzak)}</div><i></i>`, h.sx, h.sy - 46);
        const gor = h && !ekranda ? (kavga ? 0.35 : 1) : 0;
        y.gor += (gor - y.gor) * (1 - Math.exp(-9 * dt));
        y.el.style.opacity = y.gor < 0.02 ? '0' : y.gor.toFixed(2);
        if (!h || (ekranda && y.gor < 0.02)) return;
        const aci = Math.atan2(h.sy - cy, h.sx - cx), fark = Math.atan2(Math.sin(aci - y.aci), Math.cos(aci - y.aci));
        y.aci += y.gor < 0.05 ? fark : fark * (1 - Math.exp(-14 * dt));
        y.r += (r - y.r) * (1 - Math.exp(-8 * dt));
        const c = Math.cos(y.aci), s = Math.sin(y.aci), yazi = `<b>${esc(h.ad)}</b> ${mesafeYaz(h.uzak)}`;
        y.el.classList.toggle('secili', h.secili);
        y.ok.style.transform = `translate(${cx + c * y.r}px, ${cy + s * y.r}px) rotate(${y.aci}rad)`;
        // Yazı okun dış yanında, ne tarafta olursa olsun oka aynı uzaklıkta
        y.yazi.style.transform = `translate(${cx + c * (y.r + 24)}px, ${cy + s * (y.r + 24)}px) translate(${(c - 1) * 50}%, ${(s - 1) * 50}%)`;
        if (y.html !== yazi) y.yazi.innerHTML = y.html = yazi;
    }

    /** Düşen arkadaş ve dikkat işareti: ekranın kenarında ok, ad ve mesafe. */
    private kenarOk(id: string, yer: { ad: string }, sx: number, sy: number, uzak: number): void {
        const dx = sx - innerWidth / 2, dy = sy - innerHeight / 2;
        const k = Math.min((innerWidth / 2 - 90) / Math.max(1, Math.abs(dx)), (innerHeight / 2 - (dy > 0 ? 200 : 110)) / Math.max(1, Math.abs(dy)));   // altta eylem çubuğu var
        if (k >= 1) return;
        const aci = Math.round(Math.atan2(dy, dx) * 180 / Math.PI / 3) * 3;
        this.etiketKoy(id, 'rota-ok', `<i style="transform:rotate(${aci}deg)">➤</i><div>${esc(yer.ad)} · ${mesafeYaz(uzak)}</div>`, innerWidth / 2 + dx * k, innerHeight / 2 + dy * k);
    }

    guncelle(d: DurumPaketi, benId: string | null, kamera: THREE.Camera, sahne: Sahne, ist: Istemci, dt: number): void {
        const ox = sahne.ox, oz = sahne.oz;
        this.kareId++;
        this.bana.t += dt;
        if (this.bana.n > 0 && this.bana.t >= 0.35) {
            this.hasar(this.bana.x, this.bana.z, this.bana.n, true);
            this.bana.n = 0;
            this.bana.t = 0;
        }
        for (const s of this.sayilar) {
            if (!s.aktif) continue;
            s.t += dt;
            if (s.t >= SAYI_OMUR) { s.aktif = false; s.el.style.display = 'none'; continue; }
            const [sx, sy] = this.ekran(kamera, s.x, s.z, ox, oz, 20);
            const k = s.t / SAYI_OMUR;
            s.el.style.transform = `translate(${sx | 0}px, ${(sy - 30 - k * 46) | 0}px) translateX(-50%)`;
            s.el.style.opacity = String(k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4);
        }

        const yerlestir = (id: string, sinif: string, html: string, x: number, z: number, asagi: number) => {
            const [sx, sy, onde] = this.ekran(kamera, x, z, ox, oz);
            if (!onde) return;
            this.etiketKoy(id, sinif, html, sx, sy + asagi);
        };
        const cubuk = (sinif: string, oran: number) =>
            `<div class="cubuk ${sinif} ince"><i style="width:${Math.round(Math.max(0, Math.min(1, oran)) * 100)}%"></i></div>`;

        const me = d.g.find(x => x.id === benId);
        const hedefPoi = me?.hp ?? null;
        const kilitId = me?.k ?? null;

        const takim = d.ky && new Map(d.ky.o.map(o => [o[0], o[1]]));
        for (const g of d.g) {
            if (g.olu && takim) continue;
            if (g.olu && g.id !== benId) {
                const uzak = Math.hypot(g.x - ox, g.z - oz), [sx, sy] = this.ekran(kamera, g.x, g.z, ox, oz);
                if (uzak < 6_000) yerlestir(`g${g.id}`, 'gemi-etiket kritik', `<div>${esc(g.ad)} düştü${uzak < 600 ? ' · Yanında dur' : ''}</div>${cubuk('can', g.kt ?? 0)}`, g.x, g.z, 34);
                this.kenarOk(`d${g.id}`, { ad: `${g.ad} düştü` }, sx, sy, uzak);
                continue;
            }
            if (g.olu || (g.id === benId && !this.benEtiketi)) continue;
            const p = sahne.konum(g.id, d, benId);
            if (!p) continue;
            const dist = Math.hypot(p.x - ox, p.z - oz);
            if (g.id !== benId && dist > 65_000) continue;
            const ftlTag = g.v > SC.FTL_ESIK && g.id !== benId ? ' · FTL' : '';
            const partiMi = g.id !== benId && this.parti.has(g.id);
            const is = g.kp ? KAPTAN_IS[g.kp[0]] : null, soz = this.sozler.get(g.id);
            const html = `${soz && soz.bitis > performance.now() ? `<q>${esc(soz.metin)}</q>` : ''}<div>${esc(g.ad)}${is && !takim ? ` <small>${g.kp![1] === benId ? 'Seninle' : IS_ADI[is]}</small>` : ''}${g.ac ? ' <span style="color:#ff5a5a" title="Açık uçuyor">◇</span>' : ''}${ftlTag}</div>${dist < 10_000 ? cubuk('can', g.can / g.mc) + (g.mk > 0 ? cubuk('kalkan', g.kal / g.mk) : '') : ''}`;
            yerlestir(`g${g.id}`, takim ? (takim.get(g.id) === takim.get(benId!) ? 'gemi-etiket parti' : 'gemi-etiket dusman') : partiMi || g.kp?.[1] === benId ? 'gemi-etiket parti' : is ? `gemi-etiket kaptan ${is}` : 'gemi-etiket', html, p.x, p.z + gemiAltKenar(g.gid, g.ada ?? 0, sahne.gorunenYon(g.id)), 12);   // ekranın aşağısı +z
        }

        // Arkadaşların dikkat işaretleri
        this.dikkatler = this.dikkatler.filter(q => q.bitis > performance.now());
        for (const q of this.dikkatler) {
            const ad = d.g.find(g => g.id === q.kim)?.ad ?? '', [sx, sy] = this.ekran(kamera, q.x, q.z, ox, oz);
            yerlestir(`dk${q.kim}`, 'gemi-etiket', `<div style="color:#9fe8ff">${esc(ad)} ◎</div>`, q.x, q.z, 20);
            this.kenarOk(`dko${q.kim}`, { ad }, sx, sy, Math.hypot(q.x - ox, q.z - oz));
        }

        // Görünür POI etiketleri (gök kamerası üzerinden)
        const gokKam = sahne.gokKamera;
        const damar = new Set(d.poi.filter(p => p.tur === 'kusak' && this.damarVar(p.kod)).map(p => p.kod)), maden = damar.size ? sistemMadeni(sistemBul(d.w.sis)!) : null;
        const yazilan = etiketSec(d.poi, { x: ox, z: oz, hedef: hedefPoi, gorevYeri: this.gorevYeri, savasta: kilitId !== null, damar });
        for (const p of d.poi) {
            if (!yazilan.includes(p.kod) || ((p.tur === 'hikaye' || p.tur === 'han' || p.tur === 'kusak') && p.kod === d.w.yer)) continue;   // içinde durduğum yer
            const dist = Math.hypot(p.x - ox, p.z - oz);
            // Yakındaki karşılaşmanın yazısı aşağıda, durumuyla birlikte
            if (dist < 300 || (dist < KARSILASMA_YAKIN && d.obj?.some(o => o.id === p.kod))) continue;
            const [sx, sy, onde] = this.ekran(gokKam, p.x, p.z, ox, oz, 0);
            if (!onde) continue;
            const kilit = p.kod === hedefPoi;
            const mesafe = mesafeYaz(dist);
            const ad = maden && damar.has(p.kod) ? `<span style="color:${MADENLER[maden.tur].renk}">${damarAdi(maden.tur, maden.zengin)}</span>` : esc(p.ad);
            const ik = poiIkonu(p, { gorevYeri: this.gorevYeri, damarVar: k => damar.has(k) });
            const html = `<div>${ik ? ikonSvg(ik, 14) : ''}${ad} · ${mesafe}</div>`;
            // Ad, gövdenin üstüne değil altına
            const yari = p.tur === 'gezegen' || p.tur === 'ay' ? p.r * GEZEGEN_BUYUTME * window.innerHeight / (gokKam.top * 2) : 20;
            this.etiketKoy(`poi_${p.kod}`, kilit ? 'gemi-etiket kritik' : 'gemi-etiket pasif ufak', html, sx, sy + yari + 14);
        }

        // Tek yön oku: seçili yer, yoksa dersin gösterdiği, yoksa görev yeri, yoksa istasyon
        // Kuyuda: yüklüysen kapın, değilsen en yakın boş külçe
        const ky = d.ky, kyBen = ky?.o.find(o => o[0] === benId), kyBos = ky?.k.filter(q => !q[3]).sort((a, b) => Math.hypot(a[1] - ox, a[2] - oz) - Math.hypot(b[1] - ox, b[2] - oz))[0];
        const kyYer = !ky || !kyBen ? undefined : kyBen[2] ? { ad: 'Kapın', x: ky.kp[kyBen[1]][0], z: ky.kp[kyBen[1]][1] } : kyBos ? { ad: 'Külçe', x: kyBos[1], z: kyBos[2] } : { ad: 'Kuyu', x: ky.x, z: ky.z };
        // Hikâye yerinin içinde: sıradaki sonda, okunmamış gemi ya da Kapı; kaçarken merkezin tersi
        const icte = d.w.yer === this.gorevYeri && d.w.f === 'savas' ? d.dk?.filter(q => ['kapi', 'sonda', 'kervan'].includes(q[1]) && (q[1] === 'kapi' || !q[5])) : undefined;
        const icYer = d.hk?.[0] === 'kac' ? d.poi.filter(p => p.kod === d.w.yer).map(p => { const u = Math.hypot(ox - p.x, oz - p.z) || 1; return { ad: 'Dışarı', x: p.x + (ox - p.x) / u * 6_000, z: p.z + (oz - p.z) / u * 6_000 }; })[0]
            : icte?.map(q => ({ ad: q[1] === 'kapi' ? 'Kapı' : q[1] === 'sonda' ? 'Sonda' : 'Gemi', x: q[2], z: q[3] })).sort((a, b) => Math.hypot(a.x - ox, a.z - oz) - Math.hypot(b.x - ox, b.z - oz))[0];
        const yer = ky ? kyYer : icYer ?? d.poi.find(p => p.kod === hedefPoi) ?? this.isaret ?? d.poi.find(p => p.kod === this.gorevYeri && p.kod !== d.w.yer) ?? d.poi.find(p => p.tur === 'han' && p.kod !== d.w.yer);
        const [yx, yy] = yer ? this.ekran(yer === this.isaret || yer === icYer || ky ? kamera : gokKam, yer.x, yer.z, ox, oz) : [0, 0];
        const olcek = (this.ekran(kamera, ox, oz + 100, ox, oz)[1] - innerHeight / 2) / 100;
        this.yonOku(yer && me && !me.olu && d.gx.yd <= 0 ? { ad: yer.ad.split(' — ')[0], sx: yx, sy: yy, uzak: Math.hypot(yer.x - ox, yer.z - oz), secili: 'kod' in yer && yer.kod === hedefPoi, ders: yer === this.isaret } : null,
            Math.max(128, gemiAltKenar(me?.gid ?? 1, me?.ada ?? 0, 0) * 1.7 * olcek + 44), !!me?.kv && !ky, dt);

        const huy = (b: number) => (b & (DUSMAN_BAYRAK.saldirgan | DUSMAN_BAYRAK.ofkeli) ? 'gemi-etiket dusman' : 'gemi-etiket pasif');
        for (const [id, tur, , , , can, maxCan, bayrak, n = 0, maske = 0, , denge = 0] of d.e) {
            const p = sahne.konum(id, d, benId);
            if (!p) continue;
            if (tur === 12) {
                // Kristal: parlayanın üstünde zincirin geleceği sayı; can çubuğu yalnız vurulunca
                const parlak = (bayrak & DUSMAN_BAYRAK.parlak) !== 0, vuruldu = can < maxCan || id === kilitId;
                if (parlak || vuruldu) yerlestir(`e${id}`, 'gemi-etiket pasif', `${parlak ? `<div style="color:${MADENLER[MADEN_TURLERI[d.dm![0] - 1]].renk}">×${d.dm![2] + 1}</div>` : ''}${vuruldu ? cubuk('tehlike', can / maxCan) : ''}`, p.x, p.z, 48);
                continue;
            }
            const b = dusmanBasligi(tur, n, ekCoz(maske), d.w.ba);
            const asagi = tur === 2 ? 110 : tur === 8 ? 72 : tur === 5 ? 60 : 48;
            const lOk = id === this.liderHedef ? '<span class="lider-hedef" title="Liderin hedefi">▾ </span>' : '';
            yerlestir(`e${id}`, tur === 2 || tur === 8 ? 'gemi-etiket dusman' : huy(bayrak), `<div${n ? ` class="n${b.renk}"` : ''}>${lOk}${b.ad}</div>${cubuk('tehlike', can / maxCan)}${bayrak & DUSMAN_BAYRAK.sersem ? '<div class="sersem-yazi">Sersem</div>' : denge > 0 ? cubuk('denge', denge) : ''}`, p.x, p.z, asagi);
        }

        // Sürü etiketleri: en yakın / kilitli / hasarlı 16 birimle sınırlı (200 DOM reflow'u önlenir)
        this.suruAday.length = 0;
        for (const s of ist.suru.values()) {
            const dist2 = (s.x - ox) * (s.x - ox) + (s.z - oz) * (s.z - oz);
            if (s.id !== kilitId && (s.can >= 0.99 || dist2 > 1800 * 1800)) continue;   // sağlam sürü adsızdır
            const oncelik = s.id === kilitId ? -1e12 : (s.can < 0.99 ? -1e8 : 0);
            this.suruAday.push({ s, skor: oncelik + dist2 });
        }
        if (this.suruAday.length > SURU_ETIKET_MAX) {
            this.suruAday.sort((a, b) => a.skor - b.skor);
            this.suruAday.length = SURU_ETIKET_MAX;
        }
        for (let i = 0; i < this.suruAday.length; i++) {
            const s = this.suruAday[i].s;
            const ad = s.bayrak & DUSMAN_BAYRAK.avci ? DUSMAN_ADI.avci : DUSMAN_ADI.suru;
            const lOk = s.id === this.liderHedef ? '<span class="lider-hedef" title="Liderin hedefi">▾ </span>' : '';
            yerlestir(`s${s.id}`, `${huy(s.bayrak)} ufak`, `<div>${lOk}${ad}</div>${cubuk('tehlike', Math.ceil(s.can * 20) / 20)}`, s.x, s.z, 30);
        }

        for (const [id, x, z, durum, kalan] of d.en) {
            if (durum === 2) continue;
            const html = durum === 1 ? `<div>Biyo-Yuva · ${kalan} savunucu</div>` : '<div>Biyo-Yuva</div>';
            yerlestir(`n${id}`, `gemi-etiket${durum === 1 ? ' dusman' : ''}`, html, x, z, 70);
        }

        for (const o of d.obj ?? []) {
            const dist = Math.hypot(o.x - ox, o.z - oz);
            if (dist > KARSILASMA_YAKIN) continue;
            const kuleHp = o.tur === 'kule' && o.dg[0] ? ` · %${o.dg[0][4]}` : '';
            const ek = o.tur === 'yarik' && o.d === 'a' ? ` · ×${o.cp.toFixed(1)} · ${Math.ceil(o.sr)} sn`
                : o.tur === 'arena' && (o.d === 'a' || o.d === 'p') ? ` · Tur ${o.tn ?? 1}/5 · ×${o.cp}`
                : o.tur === 'kruvazor' && o.d === 'a' && o.sr > 0 ? ` · ERİME ${Math.ceil(o.sr)} sn!`
                : o.tur === 'kule' && o.d === 'a' ? ` · ${Math.ceil(o.sr)} sn${kuleHp}`
                : o.tur === 'iz_surme' && o.d === 'a' ? ' · ÇATIŞMA'
                : o.tur === 'kervan' ? (o.kr ? ' · BASKIN' : o.d === 'a' ? ' · KORUMA' : '') : '';
            const sinif = o.tur === 'kruvazor' && o.sr > 0 ? 'gemi-etiket dusman' : 'gemi-etiket kritik';
            yerlestir(`obj_${o.id}`, sinif, `<div>◈ ${esc(o.ad)}${ek}</div>`, o.x, o.z, 54);
            for (const [did, dTur, dx, dz, , aktif, etiket] of o.dg) {
                if (dTur === 'jenerator' && aktif) {
                    yerlestir(`od_${o.id}_${did}`, 'gemi-etiket dusman ufak', '<div>⚡ Kalkan Jeneratörü</div>', dx, dz, 30);
                } else if (dTur === 'cekirdek' && aktif) {
                    yerlestir(`od_${o.id}_${did}`, 'gemi-etiket kritik', '<div>✦ REAKTÖR ÇEKİRDEĞİ</div>', dx, dz, 34);
                }
            }
        }

        this.yerdekiler(kamera, ox, oz, ist);

        if (this.ipucu) {
            const { tus, is, yer } = this.ipucu, html = `<kbd>${tus}</kbd> ${is}`;
            if (yer) yerlestir('ipucu', 'ipucu', html, yer.x, yer.z, 90);
            else this.etiketKoy('ipucu', 'ipucu', html, innerWidth / 2, innerHeight - 150);
        }

        for (const [id, rec] of this.etiketler) {
            if (rec.kare === this.kareId) continue;
            rec.el.remove();
            this.etiketler.delete(id);
        }
    }

    /** Yerdeki parçaların adları (tıklanınca alınır). Üst üste binen yukarı kayar; şekil türü, renk nadirliği söyler. */
    private yerdekiler(kamera: THREE.Camera, ox: number, oz: number, ist: Istemci): void {
        const l: { id: number; p: YerdeParca; sx: number; sy: number; en: number; ad: string }[] = [];
        for (const [id, p] of ist.dusenler) {
            const degerli = p.n >= 3 || p.bayrak === 1;
            if (!this.gorulenParca.has(id)) {
                this.gorulenParca.add(id);
                if (p.n >= 4 || p.bayrak === 1) this.dusus(p.bayrak === 1);
            }
            if (!this.etiketAcik && !degerli) continue;
            const [sx, sy, onde] = this.ekran(kamera, p.x, p.z, ox, oz, 10);
            if (!onde) continue;
            const ad = parcaAdi(p);
            l.push({ id, p, sx, sy: sy - 34, en: ad.length * (degerli ? 9 : 7.5) + 30, ad });
        }
        for (const id of this.gorulenParca) if (!ist.dusenler.has(id)) this.gorulenParca.delete(id);
        const konan: { sx: number; sy: number; en: number }[] = [];
        for (const q of l.sort((a, b) => b.sy - a.sy)) {
            for (let i = 0; i < konan.length; i++) {
                const k = konan[i];
                if (Math.abs(k.sx - q.sx) < (k.en + q.en) / 2 && Math.abs(k.sy - q.sy) < YP_BOY) { q.sy = k.sy - YP_BOY; i = -1; }
            }
            konan.push(q);
            const sinif = q.p.bayrak === 1 ? 'essiz' : `n${q.p.n}`;
            this.etiketKoy(`yp${q.id}`, 'yp-kap', `<button class="yp ${TURLER[q.p.tur].sinif} ${sinif}" data-topla="${q.id}">${esc(q.ad)}</button>`, q.sx, q.sy);
        }
    }

    /** Turuncu ya da Eşsiz düştü: ekran bir an kararır, kenarı parçanın renginde yanar. */
    private dusus(essiz: boolean): void {
        const el = document.createElement('div');
        el.className = `dusus-isik ${essiz ? 'essiz' : 'n4'}`;
        el.addEventListener('animationend', () => el.remove());
        document.body.appendChild(el);
    }

    temizle(): void {
        for (const rec of this.etiketler.values()) rec.el.remove();
        this.etiketler.clear();
    }
}

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
