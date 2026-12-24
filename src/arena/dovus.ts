// Dövüş ekranı: hesabı yürütür, çizer, sesini ve yazılarını verir. Hesabı değiştirmez; girdiyi ve olayları taşır.

import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { HUCRE, RENK, tanim, type Esya, type GemiPlani, type ParcaKod } from '../../shared/arena/tanim';
import { anahtar, kopanlar, type Modul } from '../../shared/arena/izgara';
import { BOS_GIRDI, DT, Savas, seviyeCan, type Enkaz, type Girdi, type Kaya, type Olay, type SGemi, type YerTur, GUNES_R } from '../../shared/arena/savas';
import { Pilot, parcaDegeri, type Huy } from '../../shared/arena/pilot';
import { AlanVfx } from '../oyun/alanVfx';
import { PatlamaVfx } from '../oyun/patlamaVfx';
import { KivilcimHavuzu, type Kivilcim } from '../vfx/KivilcimHavuzu';
import { sarsintiPayi } from '../vfx/sarsinti';
import { ses } from '../oyun/ses';
import { isinSesi, sesEk, testereSesi } from './sesEk';
import { BOYA, GemiModel, type Boya } from './gemiModel';
import type { AgBag } from './ag';
import { Cerceve, ISIK, IsikCiz, KabukCiz, SinirCiz } from './isikCiz';
import { Girdiler } from './girdi';
import { Y, type Kare } from './kare';
import { boru, dik, halka, kure, kutu, Orgu } from './geo';
import { parcaResmi } from './resim';

export interface DovusKur {
    ben: GemiPlani;
    rakipler: { plan: GemiPlani; huy: Huy; boya?: Boya; kacis?: number; sahip?: string }[];
    /** Ekipteki her geminin can payı. */
    ekipCan?: number;
    seviye: number; tohum: number; kayalar: Kaya[];
    yer?: YerTur; sahipsiz?: Esya[];
    ust: string;
    /** Rakibin ekranda yazan adı. */
    ad?: string;
    /** Kendi yerime yapay pilot (deneme ve tanıtım). */
    otomatik?: Huy;
    /** Menünün arkası: yazı ve ses yok. */
    sessiz?: boolean;
    /** Ortak tur: yanımdaki arkadaşın gemisi. */
    dost?: { plan: GemiPlani; ad: string };
    /** Çevrimiçi: hangi gemi benim, öbürünün girdisi nereden gelir. */
    ag?: AgBag;
    /** İlk dövüş: ne yapılacağı tek satırla, yapıldıkça ilerler. */
    ogret?: boolean;
}
export interface DovusSonuc { kazandi: boolean; ganimet: { kod: ParcaKod; renk: number; sahip?: string }[]; kalan: { kod: ParcaKod; renk: number }[]; sure: number; parcalandi: number }

const BEN_RENK = 0x4fd2ff, RAKIP_RENK = 0xff5a34, ALTIN = 0xffd35a;
const rast = (a: number, b: number) => a + Math.random() * (b - a);

interface GCiz { m: GemiModel; kabuk: KabukCiz; parla: Map<number, number>; itki: number; olT: number; yat: number }
interface ECiz { g: THREE.Group; m: GemiModel; c: Cerceve; et: HTMLElement | null; benim: boolean }

export class Dovus {
    readonly s: Savas;
    private pilot: (Pilot | null)[] = [];
    private oto: Pilot | null = null;
    private kok = new THREE.Group();
    private havuz: KivilcimHavuzu;
    private patlama: PatlamaVfx;
    private alan: AlanVfx;
    private isik: IsikCiz;
    private sinir: SinirCiz;
    private gem = new Map<number, GCiz>();
    private enk = new Map<number, ECiz>();
    private dronOrg: THREE.InstancedMesh; private mayinOrg: THREE.InstancedMesh; private roketOrg: THREE.InstancedMesh;
    private hedefC: Cerceve; private dusC: Cerceve;
    private girdi: Girdiler;
    private birikim = 0;
    private yavas: { t: number; k: number }[] = [];
    private kilit: { g: SGemi; m: Modul } | null = null;
    private ustunde: { g: SGemi; m: Modul } | null = null;
    private nisan = { x: 0, z: 0 };
    private bitT = -1;
    private bitti = false;
    private hud: HTMLElement;
    private el: Record<string, HTMLElement> = {};
    private takilan = 0; private takilanT = -9;
    private kamHedef = new THREE.Vector3(); private kamUzak = 460;
    private girisT = 0;
    private elektrik: { x1: number; z1: number; x2: number; z2: number; t: number }[] = [];
    private sonTakilan = -1; private uyariT = -9; private sonTop = false; private kapaniyor = false;
    private kesim: { x: number; z: number; t: number; r: number }[] = [];
    private halkalar: { x: number; z: number; r: number; renk: number; t: number; omur: number; ice: boolean }[] = [];
    private namlular: { x: number; z: number; a: number; t: number; r: number; renk: number }[] = [];
    private savrulan: { g: THREE.Group; m: GemiModel; vx: number; vy: number; vz: number; w: THREE.Vector3; t: number; omur: number; mo: Modul[] }[] = [];
    private cizgiler: { x1: number; z1: number; x2: number; z2: number; t: number; renk: number }[] = [];
    private yok: { geometry: THREE.BufferGeometry; material: THREE.Material }[] = [];
    durak = false;
    private ben: number; private bt: number;
    private adimNo = 0; private yerelGirdi: Girdi[] = [];
    /** Karşı tarafın girdisi gelmediği için beklenen süre (sn). */
    bekleme = 0;

    constructor(private kare: Kare, ui: HTMLElement, tuval: HTMLElement, private kur: DovusKur, private bitince: (s: DovusSonuc) => void) {
        const can = seviyeCan(kur.seviye);
        this.ben = kur.ag?.ben ?? 0;
        this.bt = kur.dost ? 0 : this.ben;
        const ortakCan = kur.dost ? (kur.rakipler.length > 1 ? 1.2 : 1.9) : 1;
        const taraf = [{ plan: kur.ben, takim: 0, canCarpan: can, kacis: 1, yanar: !!kur.ag && !kur.dost, sahip: kur.ag && !kur.dost ? kur.ben.ad : undefined }, ...kur.rakipler.map(r => ({ plan: r.plan, takim: 1, canCarpan: can * (kur.ekipCan ?? 1) * ortakCan, kacis: r.kacis ?? 0, yanar: true, sahip: r.sahip }))];
        // Çevrimiçinde iki taraf gemileri aynı sırada kurar: 0 odayı kuran, 1 gelen
        const d = kur.dost && { plan: kur.dost.plan, takim: 0, canCarpan: can, kacis: 1 };
        this.s = new Savas({ gemiler: d ? [...(this.ben ? [d, taraf[0]] : [taraf[0], d]), ...taraf.slice(1)] : this.ben ? [{ ...taraf[1], takim: 0 }, { ...taraf[0], takim: 1 }] : taraf, tohum: kur.tohum, kayalar: kur.yer === 'gunes' ? [] : kur.kayalar, yer: kur.yer, sahipsiz: kur.sahipsiz });
        this.oto = kur.otomatik ? new Pilot(kur.otomatik, kur.tohum + 5 + this.ben) : null;
        const ai = kur.rakipler.map((r, i) => new Pilot(r.huy, kur.tohum + 11 + i));
        this.pilot = kur.dost ? [null, null, ...ai] : [this.oto, ...ai];
        kare.sahne.add(this.kok);
        const sah = this.kok as unknown as THREE.Scene;
        this.alan = new AlanVfx(sah);
        this.havuz = new KivilcimHavuzu(sah);
        this.patlama = new PatlamaVfx(sah, this.havuz);
        this.patlama.onEtki = (x, z, tr, sok) => { const b = this.s.gemiler[this.ben], p = sarsintiPayi(Math.hypot(x - b.x, z - b.z)); kare.sarsinti.ekle(tr * p); if (sok) kare.sok(x, z, sok * p); };
        this.patlama.dalga = (x, z, r, renk, omur = 0.36, ice = false) => { if (this.halkalar.length < 48) this.halkalar.push({ x, z, r, renk, t: 0, omur, ice }); };
        this.isik = new IsikCiz(sah);
        this.sinir = new SinirCiz(this.kok);
        this.s.gemiler.forEach((g, i) => {
            const m = new GemiModel(this.boyasi(g));
            m.kur(g.m);
            this.kok.add(m.g);
            this.gem.set(g.id, { m, kabuk: new KabukCiz(m.g, g.takim === this.bt ? 0x5fb8ff : 0xff7a5a), parla: new Map(), itki: 0, olT: 0, yat: 0 });
        });
        const org = (o: Orgu, n: number): THREE.InstancedMesh => { const mt = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.6, roughness: 0.45 }); mt.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aIsi; varying float vIsi;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvIsi = aIsi;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vIsi;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vIsi;'); }; const im = new THREE.InstancedMesh(o.bitir(), mt, n); im.count = 0; im.frustumCulled = false; this.kok.add(im); this.yok.push(im); return im; };
        this.dronOrg = org(new Orgu().ekle(kutu(3.4, 1.8, 6, 0.6, 0.5), 0xaab2c0).cift(kutu(3, 0.6, 2.6, 0.2), 0x59616f, { x: 2.8, z: -0.6, ry: 0.3 }).ekle(boru(0.9, 0.9, 0.5), 0xffffff, { z: -3 }, 3), 32);
        this.mayinOrg = org(new Orgu().ekle(kure(3), 0x2b303a).ekle(halka(3.2, 0.5), 0x7b8494).ekle(dik(1, 1, 7), 0x59616f).ekle(boru(1, 1, 7), 0x59616f).ekle(kure(1.1), 0xff3020, { y: 3.4 }, 4), 24);
        this.roketOrg = org(new Orgu().ekle(boru(1.1, 1.0, 6), 0xd4d9e2).ekle(boru(1.0, 0.1, 2.2), 0xff5330, { z: 4 }, 0.7).cift(kutu(1.6, 0.3, 1.8, 0.1), 0x59616f, { x: 1.4, z: -2.4 }), 80);
        for (const k of kur.kayalar) this.kaya(k);
        this.hedefC = new Cerceve(this.kok, 0xff4d5e, 0.2); this.dusC = new Cerceve(this.kok, ALTIN, 0.14);
        this.girdi = new Girdiler(tuval);
        this.hud = document.createElement('div');
        this.hud.className = 'hud';
        ui.append(this.hud);
        this.hudKur();
        const b = this.s.gemiler[this.ben], h = this.s.gemiler[this.ben ? 0 : 1];
        this.kamHedef.set((b.x + h.x) / 2, 0, (b.z + h.z) / 2);
        kare.bak.copy(this.kamHedef); kare.uzak = 760; kare.egim = 0.62; kare.don = 0;
    }

    private boyasi(g: SGemi): Boya {
        if (g.takim === this.bt) return g.id === this.ben ? BOYA.ben : BOYA.dost;
        const r = this.kur.rakipler;
        return (this.kur.dost ? r[g.id - 2] : this.kur.ag ? r[0] : r[g.id - 1])?.boya ?? BOYA.rakip;
    }

    private kaya(k: Kaya): void {
        const g = mergeVertices(new THREE.IcosahedronGeometry(1, 12).deleteAttribute('normal').deleteAttribute('uv')), p = g.attributes.position, t = (k.tohum % 97) * 0.31, v = new THREE.Vector3(), renk = new Float32Array(p.count * 3);
        // Krater ve kırık yüzler: birkaç düzlemle kesilmiş, gürültülü taş
        const kes = Array.from({ length: 7 }, (_, i) => new THREE.Vector4(Math.sin(t * 3 + i * 2.1), Math.cos(t * 2 + i * 1.7), Math.sin(t + i * 4.3), 0.62 + ((k.tohum >> i) % 7) * 0.045));
        for (const q of kes) { const l = Math.hypot(q.x, q.y, q.z); q.x /= l; q.y /= l; q.z /= l; }
        for (let i = 0; i < p.count; i++) {
            v.fromBufferAttribute(p, i).normalize();
            let r = 1 + Math.sin(v.x * 2.3 + t) * Math.cos(v.y * 2.9 - t) * 0.14 + Math.sin(v.z * 4.7 + t * 2) * Math.sin(v.x * 5.3 + t) * 0.06;
            for (const q of kes) { const d = v.x * q.x + v.y * q.y + v.z * q.z; if (d > 0.1) r = Math.min(r, (q.w + 0.18) / d); }
            const ince = Math.sin(v.x * 17 + t) * Math.sin(v.y * 19 - t) * Math.sin(v.z * 15 + t) * 0.022 + Math.sin(v.x * 37 + v.z * 31) * Math.sin(v.y * 41 + t) * 0.009;
            r += ince;
            v.multiplyScalar(r); p.setXYZ(i, v.x, v.y * 0.78, v.z);
            const c = 0.62 + ince * 14; renk.set([c, c * 0.96, c * 0.9], i * 3);
        }
        g.setAttribute('color', new THREE.BufferAttribute(renk, 3));
        g.computeVertexNormals();
        const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x4e4a48, vertexColors: true, roughness: 0.96, metalness: 0.04 }));
        m.scale.setScalar(k.r * 1.1); m.position.set(k.x, Y - 2, k.z); m.rotation.y = t; m.castShadow = m.receiveShadow = true;
        this.kok.add(m); this.yok.push(m as never);
    }

    // ---------------------------------------------------------------- kare

    adim(dt: number): void {
        this.girisT += dt;
        let k = 1;
        this.yavas = this.yavas.filter(y => (y.t -= dt) > 0);
        for (const y of this.yavas) k = Math.min(k, y.k);
        if (this.durak) k = 0;
        this.birikim += Math.min(0.05, dt) * k * (this.girisT < 1.1 ? 0 : 1);
        while (this.birikim >= DT) {
            if (this.kur.ag && !this.agHazir()) { this.birikim = Math.min(this.birikim, DT * 4); this.bekleme += dt; break; }
            this.bekleme = 0;
            this.birikim -= DT; this.birAdim();
        }
        this.hedefSec();
        this.ciz(dt, dt * k);
        this.girdi.kareSonu();
        if (this.bitT >= 0 && !this.bitti && (this.bitT -= dt) <= 0) this.bitir();
    }

    private agHazir(): boolean { return this.adimNo < this.kur.ag!.gecikme || !!this.kur.ag!.uzak(this.adimNo); }
    /** Hesap ayrıştıysa kuranın durumu alınır, o adımdan bugüne aynı girdilerle yeniden yürünür. */
    private duzeltme: { n: number; d: string } | null = null;
    private duzelt(): void {
        const ag = this.kur.ag!, s = this.s;
        this.duzeltme = ag.durum() ?? this.duzeltme;
        const q = this.duzeltme;
        if (!q || q.n > this.adimNo) return;
        this.duzeltme = null;
        const simdi = s.gemiler.map(g => g.girdi);
        s.al(q.d);
        for (let k = q.n; k < this.adimNo; k++) { s.gemiler[this.ben].girdi = this.yerelGirdi[k] ?? { ...BOS_GIRDI }; s.gemiler[1 - this.ben].girdi = ag.uzak(k) ?? { ...BOS_GIRDI }; for (let i = 2; i < s.gemiler.length; i++) if (!s.gemiler[i].olu) s.gemiler[i].girdi = { ...this.pilot[i]!.karar(s, s.gemiler[i]) }; s.adim(); }
        s.gemiler.forEach((g, i) => { g.girdi = simdi[i]; this.modelYenile(i); });
    }
    private benimGirdi(): Girdi {
        const b = this.s.gemiler[this.ben], y = this.girdi.yon(), at = b.beceri.findIndex(q => q.kod === 'atilma');
        this.nisanla(b);
        return { yx: y.x, yz: y.z, ax: this.nisan.x, az: this.nisan.z, ates: this.girdi.ates, beceri: this.girdi.beceri(at) };
    }

    private birAdim(): void {
        const s = this.s, ag = this.kur.ag;
        if (ag) {
            // Kilit adım: girdim birkaç adım sonrası için yollanır, iki taraf aynı girdilerle aynı hesabı yapar
            const g = this.oto ? { ...this.oto.karar(s, s.gemiler[this.ben]) } : this.benimGirdi();
            g.ax = Math.round(g.ax * 8) / 8; g.az = Math.round(g.az * 8) / 8; g.yx = Math.round(g.yx * 64) / 64; g.yz = Math.round(g.yz * 64) / 64;
            this.yerelGirdi[this.adimNo + ag.gecikme] = g;
            ag.gonder(this.adimNo + ag.gecikme, g);
            s.gemiler[this.ben].girdi = this.yerelGirdi[this.adimNo] ?? { ...BOS_GIRDI };
            s.gemiler[1 - this.ben].girdi = this.adimNo < ag.gecikme ? { ...BOS_GIRDI } : ag.uzak(this.adimNo)!;
            for (let i = 2; i < s.gemiler.length; i++) if (!s.gemiler[i].olu) s.gemiler[i].girdi = { ...this.pilot[i]!.karar(s, s.gemiler[i]) };
            delete this.yerelGirdi[this.adimNo - 400];
            this.duzelt();
            if (this.adimNo % 30 === 0) ag.imza(this.adimNo, s);
            this.adimNo++;
        } else s.gemiler.forEach((g, i) => { if (!g.olu) g.girdi = this.pilot[i] ? { ...this.pilot[i]!.karar(s, g) } : this.benimGirdi(); });
        s.adim();
        for (const o of s.olay) this.olay(o);
        if (this.kur.ogret) this.ogretAdim();
    }

    /** İlk dövüşün üç cümlesi: uç ve ateş et, kirişi vur, kopanı al. */
    private ogr = 0; private ogrT = 0;
    private ogretAdim(): void {
        const b = this.s.gemiler[this.ben], e = this.el.ogret, y = ['<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> uç, fareyle nişan al, <kbd>sol tık</kbd> ateş', 'Sarı kirişi <b>kes</b>', '<b>Üstünden geç</b>', 'Öbürünü de kes, sonra kokpiti vur'];
        if (this.ogr === 0 && Math.hypot(b.vx, b.vz) > 40 && this.girdi.ates) this.ogrT += DT;
        if (this.ogr === 0 && this.ogrT > 0.7) this.ogr = 1;
        for (const o of this.s.olay) { if (o.t === 'koptu' && o.g !== this.ben && this.ogr < 2) this.ogr = 2; if (o.t === 'takildi' && o.g === this.ben) this.ogr = 3; }
        if (this.s.kazanan >= 0) this.ogr = 4;
        if (e.dataset.i !== String(this.ogr)) { e.dataset.i = String(this.ogr); e.innerHTML = y[this.ogr] ?? ''; e.classList.toggle('acik', this.ogr < 4); }
    }

    private nisanla(b: SGemi): void {
        const n = this.nisan;
        if (this.kilit && (this.kilit.g.olu || !this.kilit.g.m.includes(this.kilit.m))) this.kilit = null;
        if (!this.kilit) { this.kare.duzlem(this.girdi.fx, this.girdi.fy, n); return; }
        // Kilitli parçaya ön hesapla nişan: ortalama mermi hızı kadar ileri
        const { g, m } = this.kilit, [x, z] = this.s.modulYeri(g, m);
        let h = 0, a = 0;
        for (const q of b.m) if (q.silah?.hiz) { h += q.silah.hiz; a++; }
        const t = a ? Math.hypot(x - b.x, z - b.z) / (h / a) : 0;
        n.x = x + (g.vx - b.vx * 0.25) * t * 0.9; n.z = z + (g.vz - b.vz * 0.25) * t * 0.9;
    }

    /** İmlecin altındaki rakip parça; tıklanınca kilitlenir. */
    private hedefSec(): void {
        const p = { x: 0, z: 0 };
        this.kare.duzlem(this.girdi.fx, this.girdi.fy, p);
        let en: Modul | null = null, eg: SGemi | null = null, ed = 9;
        for (const g of this.s.gemiler) {
            if (g.takim === this.bt || g.olu) continue;
            const [lx, lz] = this.s.yerel(g, p.x, p.z);
            for (const m of g.m) for (const [a, c] of m.hucre) { const d = Math.max(Math.abs(lx - a * HUCRE), Math.abs(lz - c * HUCRE)) - 5; if (d < ed) { ed = d; en = m; eg = g; } }
        }
        this.ustunde = en && eg ? { g: eg, m: en } : null;
        if (this.girdi.tik) { if (this.ustunde) { if (this.kilit?.m !== this.ustunde.m) ses.cal('kilit'); this.kilit = this.ustunde; } else this.kilit = null; }
        if (this.girdi.sagTik) this.kilit = null;
    }

    // ---------------------------------------------------------------- olaylar

    private olay(o: Olay): void {
        const sustur = this.kur.sessiz && !ses.ayar.sessiz;
        if (sustur) ses.ayar.sessiz = true;   // menünün arkasındaki dövüş duyulmaz
        try { this.olayIsle(o); } finally { if (sustur) ses.ayar.sessiz = false; }
    }
    private olayIsle(o: Olay): void {
        const s = this.s, ben = s.gemiler[this.ben], yer = (x: number, z: number) => ({ x: x - ben.x, z: z - ben.z });
        switch (o.t) {
            case 'ates': {
                const b = o.g === this.ben, y = yer(o.x, o.z), g = Math.min(1, 0.45 + 0.25 * o.guc);
                if (o.tip === 'mermi') { const sac = o.guc > 0 && this.sacmaMi(o); if (sac) { if (b) sesEk.sacma(); else ses.cal('dusman_ates', y, 1, 0.7); } else ses.cal(b ? 'lazer' : 'dusman_ates', y, g * (b ? 0.75 : 0.6)); if (sac) this.kare.sarsinti.ekle(b ? 0.1 : 0); }
                else if (o.tip === 'roket') ses.cal('roket', y, b ? 0.9 : 0.55);
                else if (o.tip === 'plazma') { if (b) sesEk.plazma(); else ses.cal('sok', y, 0.35, 1.5); }
                else if (o.tip === 'ray') { sesEk.ray(); this.kare.sarsinti.ekle(b ? 0.3 : 0.12); this.patlama.dalga(o.x, o.z, 26, b ? BEN_RENK : RAKIP_RENK, 0.2); }
                else if (o.tip === 'dron') ses.cal('dusman_ates', y, 0.25, 1.4);
                const r = b ? 0x9fe8ff : 0xffb090;
                if (this.namlular.length < 60) this.namlular.push({ x: o.x, z: o.z, a: o.a, t: 0.07, r: (o.tip === 'ray' ? 20 : o.tip === 'plazma' ? 13 : 8) * Math.min(1.4, 0.7 + o.guc * 0.25), renk: b ? BEN_RENK : RAKIP_RENK });
                this.havuz.sac(o.tip === 'ray' ? 16 : 3, () => { const a = o.a + rast(-0.3, 0.3), v = rast(60, 190); return kiv(o.x, o.z, Math.sin(a) * v, Math.cos(a) * v, rast(0.06, 0.16), rast(0.5, 1), r, 1.8); });
                break;
            }
            case 'dolum': if (o.g === this.ben) sesEk.dolum(o.sure); break;
            case 'isabet': {
                const c = this.gem.get(o.g)!, sur = o.tip === 'isin' || o.tip === 'testere';
                c.parla.set(o.modul, Math.max(c.parla.get(o.modul) ?? 0, sur ? 0.22 : Math.min(1, 0.45 + o.hasar / 40)));
                if (!sur) { ses.cal('isabet_govde', yer(o.x, o.z), Math.min(1, 0.4 + o.hasar / 50), 1.15); if (o.g === this.ben) this.kare.sarsinti.ekle(Math.min(0.3, o.hasar / 120)); }
                const g = s.gemiler[o.g], a0 = Math.atan2(o.x - g.x, o.z - g.z);
                this.havuz.sac(sur ? (Math.random() < 0.4 ? 1 : 0) : 3 + Math.min(8, Math.floor(o.hasar / 9)), () => { const a = a0 + rast(-1.1, 1.1), v = rast(50, 230); return kiv(o.x, o.z, Math.sin(a) * v, Math.cos(a) * v, rast(0.12, 0.4), rast(0.5, 1.1), Math.random() < 0.6 ? 0xffc27a : 0xfff0d8, 2); });
                break;
            }
            case 'patlak':
                if (o.r >= 14) { this.patlama.olum(o.x, o.z, 'kucuk', o.r * 1.15); ses.cal('patlama_kucuk', yer(o.x, o.z), 0.6, 1.2); }
                else this.havuz.sac(4, () => { const a = rast(0, 6.28), v = rast(30, 120); return kiv(o.x, o.z, Math.sin(a) * v, Math.cos(a) * v, rast(0.1, 0.3), 0.7, 0xffc890, 1.4); });
                break;
            case 'parca': {
                this.modelYenile(o.g);
                const b = 16 + o.modul.hucre.length * 7;
                this.patlama.olum(o.x, o.z, 'kucuk', b);
                ses.cal('patlama_kucuk', yer(o.x, o.z), 0.9);
                this.kare.sarsinti.ekle(o.g === this.ben ? 0.32 : 0.14);
                break;
            }
            case 'koptu': {
                const dus = s.gemiler[o.g].takim !== this.bt;
                if (dus) for (const m of s.enkazlar.find(e => e.id === o.enkaz)?.m ?? []) this.kopanEsya.add(`${o.g}:${m.esya}`);
                this.modelYenile(o.g);
                const deg = s.enkazlar.find(e => e.id === o.enkaz)?.m.reduce((a, m) => a + parcaDegeri(m), 0) ?? 1, guc = Math.min(1, 0.4 + deg / 14), ad = this.enIyi(o.kodlar);
                sesEk.kopma(guc);
                this.patlama.dalga(o.x, o.z, Math.min(70, 34 + deg * 2), dus ? ALTIN : 0xff4d5e, 0.4);
                this.kare.sarsinti.ekle(0.25 + guc * 0.3);
                this.havuz.sac(26, () => { const a = rast(0, 6.28), v = rast(40, 260); return kiv(o.x, o.z, Math.sin(a) * v, Math.cos(a) * v, rast(0.25, 0.8), rast(0.6, 1.4), Math.random() < 0.5 ? 0xffd890 : 0xff8a40, 2.2, Math.random() < 0.3 ? 2 : 0); });
                if (dus) { this.kesim.push({ x: o.x, z: o.z, t: 0, r: 30 + deg * 2 }); this.kare.vurus = Math.max(this.kare.vurus, guc); if (deg > 2.2 && !this.kur.ag) { this.yavas.push({ t: 0.07, k: 0 }, { t: 0.2 + guc * 0.2, k: 0.16 }); this.kare.sok(o.x, o.z, 0.25 * guc); } this.yazi(o.x, o.z, o.kodlar.length > 1 ? `${ad} +${o.kodlar.length - 1} koptu` : `${ad} koptu`, 'altin'); }
                else if (o.g === this.ben && !this.sonTop && s.gemiler[o.g].m.filter(m => m.silah).length === 1) { this.sonTop = true; this.yazi(s.gemiler[o.g].x, s.gemiler[o.g].z, 'Kokpit topu ×3', 'altin'); }
                else if (o.g === this.ben && deg > 2.2 && s.t - this.uyariT > 1.6) { this.uyariT = s.t; this.yazi(o.x, o.z, 'Koptu, geri al', 'kirmizi'); }
                break;
            }
            case 'takildi': {
                this.modelYenile(o.g);
                const c = this.gem.get(o.g)!;
                c.parla.set(o.modul.id, 1.3);
                if (o.g === this.ben) { if (s.t - this.takilanT > 1.2) this.takilan = 0; sesEk.takma(this.takilan++); this.takilanT = s.t; if (this.sonTakilan !== o.enkaz) { this.sonTakilan = o.enkaz; this.yazi(o.x, o.z, `+ ${this.enIyi(s.gemiler[o.g].m.filter(m => m.gecici && Math.hypot(m.mx - o.modul.mx, m.mz - o.modul.mz) < 45).map(m => m.kod))}`, 'altin'); this.kare.vurus = 0.7; } this.kare.sarsinti.ekle(0.12); }
                this.patlama.dalga(o.x, o.z, 26, o.g === this.ben ? BEN_RENK : RAKIP_RENK, 0.28);
                this.havuz.sac(14, () => { const a = rast(0, 6.28), v = rast(30, 120); return kiv(o.x, o.z, Math.sin(a) * v, Math.cos(a) * v, rast(0.15, 0.4), 0.8, o.g === this.ben ? 0xaef0ff : 0xffb090, 2); });
                break;
            }
            case 'kalkan': { const g = s.gemiler[o.g], [lx, lz] = s.yerel(g, o.x, o.z); if (o.hasar > 1 || Math.random() < 0.12) { this.gem.get(o.g)!.kabuk.vur(lx, lz); ses.cal('isabet_kalkan', yer(o.x, o.z), Math.min(1, 0.4 + o.hasar / 40)); } break; }
            case 'kalkanKir': ses.cal('kalkan_kir', yer(o.x, o.z)); this.patlama.dalga(o.x, o.z, 90, o.g === this.ben ? 0x5fb8ff : 0xff8a6a, 0.45); this.kare.sarsinti.ekle(0.3); break;
            case 'beceri':
                if (o.kod === 'atilma') { if (o.g === this.ben) sesEk.atilma(); this.patlama.dalga(o.x, o.z, 40, 0xffb347, 0.25); }
                else if (o.kod === 'kanca') sesEk.kanca();
                else if (o.kod === 'sok') { ses.cal('sok', yer(o.x, o.z)); this.patlama.dalga(o.x, o.z, 150, 0x9fd8ff, 0.45); this.kare.sok(o.x, o.z, 0.5); this.kare.sarsinti.ekle(0.35); }
                else if (o.kod === 'mayin') ses.cal('parca_tak', undefined, 0.6, 0.7);
                break;
            case 'kanca': { const g = s.gemiler[o.g]; this.cizgiler.push({ x1: g.x, z1: g.z, x2: o.x, z2: o.z, t: 0.35, renk: ALTIN }); if (!o.kopardi) { ses.cal('isabet_govde', yer(o.x, o.z)); this.yazi(o.x, o.z, 'tuttu', 'sonuk'); } this.kare.sarsinti.ekle(0.2); break; }
            case 'delik':
                if (o.ne === 'acildi') { this.patlama.dalga(o.x, o.z, 210, 0xa070ff, 0.7, true); ses.cal('alan_uyari', yer(o.x, o.z)); sesEk.delik(); this.kare.sok(o.x, o.z, 0.7); }
                else { this.patlama.olum(o.x, o.z, 'agir', 90); this.patlama.dalga(o.x, o.z, 160, 0xc49bff, 0.5); ses.cal('patlama_elit', yer(o.x, o.z)); this.kare.sok(o.x, o.z, 1); this.kare.sarsinti.ekle(0.6); }
                break;
            case 'geri': this.patlama.dalga(o.x, o.z, 170, 0xffb040, 0.45); ses.cal('sok', yer(o.x, o.z), 1, 0.8); this.kare.sok(o.x, o.z, Math.min(1, o.guc / 200)); this.kare.sarsinti.ekle(Math.min(0.7, o.guc / 260)); break;
            case 'atladi': this.elektrik.push({ ...o, t: 0.12 }); ses.cal('yildirim', yer(o.x1, o.z1), 0.35, 1.3); break;
            case 'yansidi': ses.cal('isabet_kalkan', yer(o.x, o.z), 0.8, 1.5); this.patlama.dalga(o.x, o.z, 18, 0xffffff, 0.2); break;
            case 'carpma': ses.cal('patlama_kucuk', yer(o.x, o.z), Math.min(1, o.guc), 0.7); this.kare.sarsinti.ekle(Math.min(0.5, o.guc * 0.5)); this.havuz.sac(18, () => { const a = rast(0, 6.28), v = rast(40, 220); return kiv(o.x, o.z, Math.sin(a) * v, Math.cos(a) * v, rast(0.2, 0.5), 0.9, 0xffc27a, 2); }); break;
            case 'testere': this.havuz.sac(3, () => { const a = o.a + 1.4 + rast(-0.35, 0.35), v = rast(120, 380); return kiv(o.x, o.z, Math.sin(a) * v, Math.cos(a) * v, rast(0.15, 0.45), rast(0.6, 1.2), 0xffb050, 2.4); }); if (Math.random() < 0.35) sesEk.testere(); break;
            case 'mayin': this.patlama.olum(o.x, o.z, 'agir', 34); ses.cal('alan_patla', yer(o.x, o.z)); this.kare.sarsinti.ekle(0.2); break;
            case 'sondu': {
                const g = s.gemiler[o.g];
                this.patlama.olum(o.x, o.z, 'agir', 58);
                ses.cal('patlama_elit', yer(o.x, o.z)); this.kare.sarsinti.ekle(0.6); this.kare.sok(o.x, o.z, 0.7); this.kare.vurus = 1;
                const var_ = g.m.some(m => !m.kul && !['kiris', 'uzunkiris', 'zirh'].includes(m.kod));
                if (g.takim !== this.bt && var_) { if (!this.kur.ag) this.yavas.push({ t: 0.55, k: 0.12 }, { t: 1.6, k: 0.5 }); if (!s.gemiler.some(q => q.takim !== this.bt && !q.olu && !q.sonuk)) this.duyur('YANIYOR', 'Alev yetişmeden kirişi kes', false); }
                break;
            }
            case 'firladi': {
                this.modelYenile(o.g);
                this.patlama.olum(o.x, o.z, 'agir', 70);
                ses.cal('patlama_elit', yer(o.x, o.z)); sesEk.kopma(1); sesEk.atilma();
                this.kare.sok(o.x, o.z, 0.9); this.kare.sarsinti.ekle(0.8);
                if (!this.kur.ag) this.yavas.push({ t: 0.75, k: 0.14 });
                if (o.g === this.ben) this.duyur('KOKPİT FIRLADI', 'Parçaları topla, gemini yeniden kur', true);
                else if (s.gemiler[o.g].takim === this.bt) this.duyur('ARKADAŞIN DAĞILDI', 'Onu koru, gemisini yeniden kursun', true);
                else this.duyur('PİLOT KAÇTI', 'Parçaları ondan önce kap', false);
                break;
            }
            case 'oldu': {
                const g = s.gemiler[o.g], c = this.gem.get(o.g)!;
                c.olT = 0.001;
                this.patlama.olum(o.x, o.z, 'boss', Math.min(120, g.yaricap * 1.5));
                ses.cal('patlama_boss', yer(o.x, o.z));
                this.yavas.push({ t: 1.15, k: 0.13 });
                this.savur(g);
                break;
            }
            case 'bitti':
                this.bitT = o.kazanan === this.bt ? 3.4 : 2.6;
                if (!this.kur.sessiz) setTimeout(() => (o.kazanan === this.bt ? sesEk.zafer() : sesEk.yenilgi()), 800);
                this.hud.classList.add('bitti');
                this.el.buyuk.textContent = o.kazanan === this.bt ? 'PARÇALADIN' : 'PARÇALANDIN';
                this.el.buyuk.className = `buyuk acik ${o.kazanan === this.bt ? 'zafer' : 'yenilgi'}`;
                break;
        }
    }
    private duyur(b: string, a: string, kotu: boolean): void {
        const e = this.el.haber; e.innerHTML = `<b>${b}</b><span>${a}</span>`; e.className = `haber2${kotu ? ' kotu' : ''}`; void e.offsetWidth; e.classList.add('acik');
    }
    private sacmaMi(o: { g: number; x: number; z: number }): boolean {
        const g = this.s.gemiler[o.g], [lx] = this.s.yerel(g, o.x, o.z);
        return g.m.some(m => m.kod === 'sacma' && Math.abs(m.mx - lx) < 2 && m.bekle > (m.silah?.ara ?? 0) * 0.94);
    }
    private enIyi(k: ParcaKod[]): string { return tanim([...k].sort((a, b) => parcaDegeri({ kod: b, renk: 0, yan: 0 }) - parcaDegeri({ kod: a, renk: 0, yan: 0 }))[0]).ad; }

    private modelYenile(g: number): void { this.gem.get(g)!.m.kur(this.s.gemiler[g].m); }

    // ---------------------------------------------------------------- çizim

    private ciz(dt: number, sdt: number): void {
        const s = this.s, k = this.kare, on = this.birikim, t = k.t, ben = s.gemiler[this.ben];
        this.isik.basla(t);
        this.alan.basla();
        this.havuz.guncelle(0, 0, this.simT(sdt));
        let isinG = 0, tesG = 0;
        for (const g of s.gemiler) {
            const c = this.gem.get(g.id)!, x = g.x + g.vx * on, z = g.z + g.vz * on, a = g.a + g.va * on;
            if (g.olu) { if (c.olT > 0) { c.olT += sdt; c.m.g.visible = c.olT < 0.34; c.m.durumYaz(g.m, () => ({ parla: Math.min(1, c.olT * 4), yara: 0.8, yangin: 1, sus: false })); } continue; }
            c.m.g.position.set(x, Y, z);
            // Dönüşe ve yana kaymaya yatar
            const yan = (g.vx * Math.cos(a) - g.vz * Math.sin(a)) / 170, yatH = Math.max(-0.42, Math.min(0.42, -g.va * 0.07 - yan * 0.2));
            c.yat += (yatH - c.yat) * Math.min(1, dt * 7);
            c.m.g.rotation.set(0, a, c.yat);
            c.m.dondur(sdt);
            for (const [i, v] of c.parla) { const y = v - dt * 7; if (y <= 0) c.parla.delete(i); else c.parla.set(i, y); }
            c.m.durumYaz(g.m, m => ({ parla: Math.max(s.t < g.dokunulmaz ? 0.35 + 0.35 * Math.sin(t * 30) : 0, c.parla.get(m.id) ?? 0) + (m.dolum > 0 && m.silah ? (1 - m.dolum / m.silah.dolum) * 0.35 : 0) + (g.takim !== this.bt && (m.kod === 'kiris' || m.kod === 'uzunkiris') && !m.kul && m.can < m.canMax * 0.45 ? 0.35 + 0.35 * Math.sin(t * 26) : 0), yara: m.kul ? 1 : 1 - m.can / m.canMax, yangin: m.kul ? 1 : m.yanik > 0 ? 1 : g.sonuk ? Math.max(0, 1 - (m.alev - s.t) / 0.7) : 0, sus: !g.sonuk && s.t < m.sus }));
            c.kabuk.guncelle(dt, t, g.kalkan.max > 0 ? g.kalkan.can / g.kalkan.max : 0, g.yaricap + 5);
            // Motor alevi: gidiş isteği kadar uzun
            const it = g.sonuk ? -0.4 : Math.hypot(g.girdi.yx, g.girdi.yz) > 0.1 ? 1 : 0.25, atil = s.t < g.atilT ? 2.4 : 1;
            c.itki += (it * atil - c.itki) * Math.min(1, dt * 9);
            const alev = g.takim === this.bt ? 0x4fb4ff : 0xff7a3a;
            for (const m of c.m.motorlar) {
                const l = (7 + 17 * c.itki) * (m.r / 3) * rast(0.92, 1.08), [mx, mz] = s.dunya({ x, z, a }, m.x, m.z - l * 0.92);
                this.isik.ekle(ISIK.alev, mx, Y + 2.6, mz, a + Math.PI, m.r * 1.25, l, alev, 1.6, m.x * 0.13);
            }
            const r = g.takim === this.bt ? BEN_RENK : RAKIP_RENK;
            for (const q of g.isin) { this.isik.arasi(ISIK.isin, q.x1, q.z1, q.x2, q.z2, Y + 4, 3.4 * (q.r / 1.5), r, 1.7); this.isik.ekle(ISIK.top, q.x2, Y + 5, q.z2, 0, q.vurdu ? 7 : 3, q.vurdu ? 7 : 3, r, 1.5, 2); if (g.id === this.ben) isinG = 0.12; else isinG = Math.max(isinG, 0.04); }
            if (g.m.some(m => m.kod === 'testere')) tesG = Math.max(tesG, g.id === this.ben ? 0.05 : Math.max(0, 0.07 - Math.hypot(g.x - ben.x, g.z - ben.z) / 4000));
            for (const m of g.m) if (m.dolum > 0 && m.silah) { const o = 1 - m.dolum / m.silah.dolum, [mx, mz] = s.dunya({ x, z, a }, m.mx, m.mz + 21); this.isik.ekle(ISIK.top, mx, Y + 5, mz, 0, 2 + 6 * o, 2 + 6 * o, r, 0.6 + 2 * o, 1); }
            if (g.sonuk) for (const m of g.m) if (m.kul && Math.random() < 0.25) { const [mx, mz] = s.modulYeri(g, m); this.havuz.sac(1, () => ({ x: mx + rast(-5, 5), y: Y + 5, z: mz + rast(-5, 5), vx: rast(-14, 14), vy: rast(20, 50), vz: rast(-14, 14), omur: rast(0.25, 0.6), boy: rast(1.2, 2.6), uzama: 0.05, surtunme: 1, renk: Math.random() < 0.5 ? 0xff7a20 : 0xffc040, guc: 2.2, tur: Math.random() < 0.6 ? 2 : 0 })); }
            if (Math.random() < 0.3) for (const m of g.m) if (m.yanik > 0 || m.can < m.canMax * 0.35) if (Math.random() < 0.3) { const [mx, mz] = s.modulYeri(g, m); this.havuz.sac(1, () => ({ x: mx + rast(-4, 4), y: Y + 5, z: mz + rast(-4, 4), vx: rast(-9, 9), vy: rast(8, 22), vz: rast(-9, 9), omur: rast(0.5, 1.1), boy: rast(3, 6), uzama: 0, surtunme: 0.8, renk: m.yanik > 0 ? 0x5a2a14 : 0x26262c, guc: 0.5, tur: 1 })); }
        }
        isinSesi.ver(this.kur.sessiz ? 0 : isinG); testereSesi.ver(this.kur.sessiz ? 0 : tesG);
        this.mermileriCiz(on, sdt);
        if (s.yer === 'gunes') {
            const n = 1 + 0.05 * Math.sin(t * 3.1);
            this.isik.ekle(ISIK.top, 0, Y, 0, 0, GUNES_R * 1.5 * n, GUNES_R * 1.5 * n, 0xffa030, 3.2, 3); this.isik.ekle(ISIK.top, 0, Y - 1, 0, 0, GUNES_R * 3.4, GUNES_R * 3.4, 0xff5a18, 0.7, 5);
            for (let i = 0; i < 3; i++) { const q = 1 - ((t * 0.32 + i / 3) % 1); this.isik.ekle(ISIK.halka, 0, Y - 3, 0, 0, 40 + 150 * q, 40 + 150 * q, 0xff8a3a, 0.35 * (1 - q)); }
            if (sdt > 0 && Math.random() < 0.6) this.havuz.sac(1, () => { const a = rast(0, 6.28), v = rast(20, 70); return kiv(Math.sin(a) * GUNES_R, Math.cos(a) * GUNES_R, Math.sin(a) * v, Math.cos(a) * v, rast(0.5, 1.1), rast(1, 2), 0xffa040, 2, 2); });
        }
        this.delikCiz(on, sdt, t);
        this.enkazCiz(on, dt, t);
        this.hedefCiz(t);
        for (const q of this.namlular) { const k = q.t / 0.07; this.isik.ekle(ISIK.top, q.x + Math.sin(q.a) * 3, Y + 6, q.z + Math.cos(q.a) * 3, q.a, q.r * (1.2 - 0.5 * k), q.r * (1.5 - 0.4 * k), q.renk, 2.6 * k, q.x % 5); }
        this.namlular = this.namlular.filter(q => (q.t -= sdt) > 0);
        this.savrulanCiz(sdt);
        // Kesilen yerde çapraz beyaz çizgi
        for (const q of this.kesim) { const k = q.t / 0.34, l = q.r * (0.5 + 1.4 * Math.sqrt(k)); for (const a of [0.8, -0.8]) this.isik.ekle(ISIK.cizgi, q.x, Y + 9, q.z, a, 5 * (1 - k) + 0.4, l, 0xfff2c8, 5 * (1 - k)); this.isik.ekle(ISIK.top, q.x, Y + 8, q.z, 0, q.r * (1 - k), q.r * (1 - k), 0xffffff, 2.4 * (1 - k)); }
        this.kesim = this.kesim.filter(q => (q.t += dt) < 0.34);
        for (const h of this.halkalar) { const k = h.t / h.omur, q = h.ice ? 1 - k : 1 - (1 - k) ** 2.4, g = (1 - k) ** 1.4; this.isik.ekle(ISIK.halka, h.x, Y + 1, h.z, 0, h.r * q + 2, h.r * q + 2, h.renk, 1.5 * g); this.isik.ekle(ISIK.top, h.x, Y, h.z, 0, h.r * q * 0.8 + 1, h.r * q * 0.8 + 1, h.renk, 0.16 * g * g, h.x % 3); }
        this.halkalar = this.halkalar.filter(h => (h.t += sdt) < h.omur);
        for (const e of this.elektrik) this.simsek(e.x1, e.z1, e.x2, e.z2, e.t / 0.12);
        this.elektrik = this.elektrik.filter(e => (e.t -= sdt) > 0);
        for (const e of this.cizgiler) this.isik.arasi(ISIK.ip, e.x1, e.z1, e.x2, e.z2, Y + 5, 2, e.renk, 1.4 * Math.min(1, e.t * 6));
        this.cizgiler = this.cizgiler.filter(e => (e.t -= sdt) > 0);
        this.sinir.guncelle(t, s.yaricap, ben.x, ben.z, s.t > 48 ? 0xff4426 : 0xffa850, s.t > 48 ? 0.95 + 0.25 * Math.sin(t * 5) : 0.5);
        if (!this.kapaniyor && s.t > 50 && s.kazanan < 0) { this.kapaniyor = true; this.yazi(ben.x, ben.z, 'Duvar kapanıyor, vuruşlar sertleşiyor', 'kirmizi'); }
        this.patlama.guncelle(sdt, 0, 0, this.alan);
        this.alan.bitir(0, 0, t);
        this.isik.bitir();
        this.kameraAdim(dt);
        this.hudCiz(dt);
    }
    private st = 0;
    private simT(sdt: number): number { return (this.st += sdt); }

    private mermileriCiz(on: number, sdt: number): void {
        const s = this.s, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), o = new THREE.Vector3(1, 1, 1), c = new THREE.Color();
        let n = 0;
        for (const m of s.mermiler) {
            const x = m.x + m.vx * on, z = m.z + m.vz * on, a = Math.atan2(m.vx, m.vz), ben = m.takim === this.bt, r = ben ? (m.yakar ? 0xffa53a : BEN_RENK) : m.yakar ? 0xff8a20 : RAKIP_RENK, g = 1 + m.renk * 0.18;
            const des = m.guc ?? 0, buy = (1 + des * 0.2) * (1 + Math.min(0.9, Math.log2(Math.max(1, m.hasar / 7)) * 0.2)), sn = Math.sin(a), cs = Math.cos(a);
            if (m.delme > 0 && m.tip !== 'ray') this.isik.ekle(ISIK.cizgi, x - sn * 9 * buy, Y + 4, z - cs * 9 * buy, a, 1.7 * buy, (16 + 7 * m.delme) * buy, ben ? 0x7fd8ff : 0xff7a48, 1.5 * g);
            if (m.yakar > 0) { this.isik.ekle(ISIK.alev, x - sn * 6, Y + 4, z - cs * 6, a + Math.PI, 3.6 * buy, 15 * buy, 0xff6a1a, 1.5, m.id % 9); if (sdt > 0 && Math.random() < 0.22) this.havuz.sac(1, () => kiv(x, z, rast(-20, 20), rast(-20, 20), rast(0.2, 0.5), 1, 0xff8a2a, 1.8, 2)); }
            if (m.gudum > 0 && m.tip !== 'roket' && m.tip !== 'kanca') this.isik.ekle(ISIK.cizgi, x - sn * 15, Y + 3, z - cs * 15, a, 2.2 * buy, 17 * buy, ben ? 0xff8fd0 : 0xff6f91, 0.8);
            if (m.iletir > 0 && Math.random() < 0.5) this.simsek(x - sn * 12, z - cs * 12, x + rast(-5, 5), z + rast(-5, 5), 0.55);
            if (m.dondurur > 0) this.isik.ekle(ISIK.halka, x, Y + 4, z, 0, 4.4 * buy, 4.4 * buy, 0xa8e4ff, 1);
            if (m.sekme > 0) this.isik.ekle(ISIK.halka, x, Y + 4, z, 0, 3.4 * buy, 3.4 * buy, 0x5af0d0, 1.3);
            if (m.tip === 'mermi') { const b = (m.r > 2.9 ? 1 : 0.8) * buy; this.isik.ekle(ISIK.mermi, x, Y + 4, z, a, 3.1 * (m.r / 3) * b, 11 * b + m.r, r, 2.1 * g); if (m.alan > 0) this.isik.ekle(ISIK.top, x, Y + 4, z, 0, m.alan * 0.45, m.alan * 0.45, r, 0.9, m.id % 5); }
            else if (m.tip === 'plazma') { this.isik.ekle(ISIK.top, x, Y + 5, z, 0, m.r * 2, m.r * 2, r, 1.7 * g, m.id % 7); this.isik.ekle(ISIK.mermi, x - m.vx * 0.03, Y + 4, z - m.vz * 0.03, a, m.r * 1.1, m.r * 2.4, r, 0.6); }
            else if (m.tip === 'ray') { this.isik.ekle(ISIK.cizgi, x - Math.sin(a) * 26, Y + 4, z - Math.cos(a) * 26, a, 3.4 * (m.r / 2.4), 34, r, 3 * g); this.havuz.sac(sdt > 0 ? 1 : 0, () => kiv(x, z, rast(-24, 24), rast(-24, 24), rast(0.3, 0.6), 1.1, r, 1.6, 2)); }
            else if (m.tip === 'roket') {
                if (n < 80) { m4.compose(p.set(x, Y + 4, z), q.setFromEuler(e.set(0, a, m.t * 6)), o); this.roketOrg.setMatrixAt(n, m4); this.roketOrg.setColorAt(n++, c.setHex(0xffffff)); }
                this.isik.ekle(ISIK.alev, x - Math.sin(a) * 8, Y + 4, z - Math.cos(a) * 8, a + Math.PI, 1.6, 7, ben ? 0x7fc8ff : 0xff9a4a, 1.6, m.id % 9);
                if (sdt > 0 && Math.random() < 0.7) this.havuz.sac(1, () => ({ x: x - Math.sin(a) * 6, y: Y + 3, z: z - Math.cos(a) * 6, vx: rast(-8, 8), vy: rast(-3, 6), vz: rast(-8, 8), omur: rast(0.35, 0.75), boy: rast(1.6, 3), uzama: 0, surtunme: 1, renk: 0x50525c, guc: 0.45, tur: 1 }));
            } else { const g2 = s.gemiler[m.sahip]; this.isik.arasi(ISIK.ip, g2.x, g2.z, x, z, Y + 4, 1.8, ALTIN, 1.2); this.isik.ekle(ISIK.halka, x, Y + 5, z, 0, 6, 6, ALTIN, 2); }
        }
        this.roketOrg.count = n; this.roketOrg.instanceMatrix.needsUpdate = true;
        n = 0;
        for (const d of s.dronlar) { if (n >= 32) break; const h = Math.atan2(d.vx, d.vz); m4.compose(p.set(d.x + d.vx * on, Y + 9, d.z + d.vz * on), q.setFromEuler(e.set(0, h, 0)), o); this.dronOrg.setMatrixAt(n, m4); this.dronOrg.setColorAt(n++, c.setHex(d.takim === this.bt ? 0x9fdcff : 0xff9a80)); this.isik.ekle(ISIK.alev, d.x - Math.sin(h) * 5, Y + 9, d.z - Math.cos(h) * 5, h + Math.PI, 1.1, 5, d.takim === this.bt ? BEN_RENK : RAKIP_RENK, 1.4, d.faz); }
        this.dronOrg.count = n; this.dronOrg.instanceMatrix.needsUpdate = true; if (this.dronOrg.instanceColor) this.dronOrg.instanceColor.needsUpdate = true;
        n = 0;
        for (const d of s.mayinlar) { if (n >= 24) break; m4.compose(p.set(d.x, Y + 2, d.z), q.setFromEuler(e.set(d.t, d.t * 0.7, 0)), o); this.mayinOrg.setMatrixAt(n++, m4); this.isik.ekle(ISIK.halka, d.x, Y, d.z, 0, 34, 34, d.takim === this.bt ? BEN_RENK : d.takim === 2 ? 0xffb040 : 0xff3020, 0.1 + 0.18 * Math.max(0, Math.sin(d.t * 9))); }
        this.mayinOrg.count = n; this.mayinOrg.instanceMatrix.needsUpdate = true;
    }

    /** Kokpiti patlayan gemi parçalarına ayrılıp savrulur (yalnız görüntü; hepsi yanmıştır). */
    private savur(g: SGemi): void {
        const l = [...g.m].filter(m => m !== g.kokpit).sort(() => Math.random() - 0.5).slice(0, 16);
        for (const m of l) {
            const [x, z] = this.s.modulYeri(g, m), dx = x - g.x, dz = z - g.z, u = Math.hypot(dx, dz) || 1, v = rast(60, 190), gr = new THREE.Group(), md = new GemiModel(this.boyasi(g));
            md.kur([m]); md.g.position.set(-m.mx, 0, -m.mz); gr.add(md.g); gr.position.set(x, Y, z); gr.rotation.y = g.a; gr.visible = false;
            this.kok.add(gr);
            this.savrulan.push({ g: gr, m: md, vx: (dx / u) * v + g.vx, vy: rast(-20, 50), vz: (dz / u) * v + g.vz, w: new THREE.Vector3(rast(-4, 4), rast(-4, 4), rast(-4, 4)), t: -0.33, omur: rast(1.6, 3), mo: [m] });
        }
    }
    private savrulanCiz(sdt: number): void {
        this.savrulan = this.savrulan.filter(q => {
            q.t += sdt;
            if (q.t < 0) return true;
            if (q.t > q.omur) { q.m.sok(); this.kok.remove(q.g); return false; }
            q.g.visible = true;
            const s = Math.exp(-0.6 * sdt);
            q.vx *= s; q.vz *= s;
            q.g.position.x += q.vx * sdt; q.g.position.y += q.vy * sdt; q.g.position.z += q.vz * sdt;
            q.g.rotation.x += q.w.x * sdt; q.g.rotation.y += q.w.y * sdt; q.g.rotation.z += q.w.z * sdt;
            q.g.scale.setScalar(Math.min(1, (q.omur - q.t) * 3));
            q.m.durumYaz(q.mo, () => ({ parla: Math.max(0, 0.6 - q.t * 2), yara: 0.75, yangin: Math.max(0, 1 - q.t * 0.7), sus: false }));
            if (sdt > 0 && Math.random() < 0.35) this.havuz.sac(1, () => ({ x: q.g.position.x, y: q.g.position.y, z: q.g.position.z, vx: rast(-8, 8), vy: rast(0, 12), vz: rast(-8, 8), omur: rast(0.5, 1), boy: rast(3, 6), uzama: 0, surtunme: 1, renk: 0x3a2620, guc: 0.5, tur: 1 }));
            return true;
        });
    }

    private delikM: THREE.Mesh[] = [];
    private delikCiz(on: number, sdt: number, t: number): void {
        this.s.delikler.forEach((d, i) => {
            let m = this.delikM[i];
            if (!m) {
                m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uT: { value: 0 }, uK: { value: 0 } },
                    vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
                    fragmentShader: `uniform float uT, uK; varying vec2 vP; float h(vec2 p) { p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
                      void main() { float d = length(vP), a = atan(vP.y, vP.x); if (d > 1.0) discard; float sp = a * 0.9549 + 5.0 / (d + 0.18) - uT * 3.2; float g = n(vec2(sp * 1.6, d * 9.0 - uT)) * 0.6 + n(vec2(sp * 4.0, d * 22.0)) * 0.4;
                        float disk = smoothstep(1.0, 0.25, d) * smoothstep(0.15, 0.24, d), cek = smoothstep(0.17, 0.15, d), hl = smoothstep(0.03, 0.0, abs(d - 0.19)); vec3 c = mix(vec3(0.28, 0.12, 0.95), vec3(1.0, 0.72, 0.45), smoothstep(0.55, 0.18, d)) * pow(g, 2.0) * disk * 3.2 + vec3(1.0, 0.85, 0.7) * hl * 3.0;
                        gl_FragColor = vec4(c * uK, max(cek, disk * 0.55) * uK); }` }));
                m.renderOrder = 8; this.delikM[i] = m; this.kok.add(m);
            }
            const ac = Math.min(1, Math.max(0.12, (d.t - 0.55) * 4)) * Math.min(1, (2.95 - d.t) * 6), R = 34 + 176 * ac, u = (m.material as THREE.ShaderMaterial).uniforms;
            m.visible = true; m.position.set(d.x + (d.t < 0.6 ? d.vx * on : 0), Y + 1, d.z + (d.t < 0.6 ? d.vz * on : 0)); m.scale.set(R, 1, R);
            u.uT.value = t; u.uK.value = Math.max(0.6, ac);
            if (d.t > 0.6 && sdt > 0) this.havuz.sac(3, () => { const a = rast(0, 6.28), r = rast(90, 200); return kiv(d.x + Math.sin(a) * r, d.z + Math.cos(a) * r, -Math.sin(a + 0.7) * r * 2, -Math.cos(a + 0.7) * r * 2, rast(0.3, 0.5), 1, 0xb090ff, 1.6); });
        });
        for (let i = this.s.delikler.length; i < this.delikM.length; i++) this.delikM[i].visible = false;
    }

    private enkazCiz(on: number, dt: number, t: number): void {
        const var_ = new Set<number>();
        for (const e of this.s.enkazlar) {
            var_.add(e.id);
            let c = this.enk.get(e.id);
            if (!c) {
                const g = new THREE.Group(), benim = e.m[0].kaynak === this.bt, m = new GemiModel(benim ? BOYA.ben : BOYA.rakip);
                m.kur(e.m); m.g.position.set(-e.ox, 0, -e.oz); g.add(m.g);
                const cr = new Cerceve(m.g, benim ? 0xff4d5e : ALTIN, 0.1);
                this.kok.add(g);
                c = { g, m, c: cr, et: null, benim };
                this.enk.set(e.id, c);
            }
            c.g.position.set(e.x + e.vx * on, Y - 1 + Math.sin(t * 1.4 + e.id) * 1.5, e.z + e.vz * on);
            c.g.rotation.set(Math.sin(t * 0.7 + e.id) * 0.12, e.a, Math.cos(t * 0.6 + e.id) * 0.12);
            c.m.durumYaz(e.m, m => ({ parla: Math.max(0, 0.7 - e.t * 2.4), yara: 1 - m.can / m.canMax, yangin: 0, sus: false }));
            c.c.goster(e.m.flatMap(m => m.hucre), t, 0.55 + 0.45 * Math.sin(t * 5));
            const bn = this.s.gemiler[this.ben], uzk = Math.hypot(e.x - bn.x, e.z - bn.z) - bn.yaricap - e.yaricap;
            if (!bn.olu && uzk < 46 && e.t > 0.4) { const kk = 1 - Math.max(0, uzk) / 46; this.simsek(bn.x + (e.x - bn.x) * 0.35, bn.z + (e.z - bn.z) * 0.35, e.x, e.z, 0.5 + 0.6 * kk); }
            this.isik.ekle(ISIK.halka, e.x, Y - 6, e.z, 0, e.yaricap + 8, e.yaricap + 8, c.benim ? 0xff4d5e : ALTIN, 0.28 + 0.14 * Math.sin(t * 5));
        }
        for (const [id, c] of this.enk) if (!var_.has(id)) { c.m.sok(); this.kok.remove(c.g); this.enk.delete(id); }
    }

    /** İmlecin ya da kilidin altındaki parça kırmızı, o giderse kopacaklar altın. */
    private hedefCiz(t: number): void {
        const h = this.kilit ?? this.ustunde;
        if (!h || h.g.olu || !h.g.m.includes(h.m)) { this.hedefC.goster(null); this.dusC.goster(null); return; }
        const g = this.gem.get(h.g.id)!;
        if (this.hedefC.mesh.parent !== g.m.g) { g.m.g.add(this.hedefC.mesh, this.dusC.mesh); }
        const dus = h.m.kod === 'kokpit' ? [] : kopanlar(h.g.m, h.m).flat();
        this.hedefC.goster(h.m.hucre, t, this.kilit ? 1 : 0.6);
        this.dusC.goster(dus.length ? dus.flatMap(m => m.hucre) : null, t, 0.9);
    }

    private simsek(x1: number, z1: number, x2: number, z2: number, g: number): void {
        let ax = x1, az = z1;
        for (let i = 1; i <= 4; i++) { const k = i / 4, q = i < 4 ? 4 : 0, bx = x1 + (x2 - x1) * k + rast(-q, q), bz = z1 + (z2 - z1) * k + rast(-q, q); this.isik.arasi(ISIK.cizgi, ax, az, bx, bz, Y + 7, 1.6, 0x8fb8ff, 2.4 * g); ax = bx; az = bz; }
    }

    private kameraAdim(dt: number): void {
        const s = this.s, k = this.kare, ben = s.gemiler[this.ben], b = ben.olu ? s.gemiler.find(g => g.takim === this.bt && !g.olu) ?? ben : ben, h = s.gemiler.filter(g => g.takim !== this.bt && !g.olu);
        let hx = b.x, hz = b.z, ay = 110, r = b.yaricap;
        if (h.length) { const cx = h.reduce((a, g) => a + g.x, 0) / h.length, cz = h.reduce((a, g) => a + g.z, 0) / h.length; hx = b.x + (cx - b.x) * 0.44; hz = b.z + (cz - b.z) * 0.44; for (const g of h) { ay = Math.max(ay, Math.hypot(g.x - b.x, (g.z - b.z) * 1.55)); r = Math.max(r, g.yaricap); } }
        else if (s.kazanan === this.bt) { ay = 60; }
        if (!this.oto && s.kazanan < 0) { hx += Math.max(-90, Math.min(90, this.nisan.x - b.x)) * 0.12; hz += Math.max(-90, Math.min(90, this.nisan.z - b.z)) * 0.12; }
        const uz = Math.min(560, Math.max(235, 124 + ay * 0.8 + r * 1.35));
        const e = 1 - Math.exp(-dt * (s.kazanan >= 0 ? 1.4 : 4.2));
        this.kamHedef.x += (hx - this.kamHedef.x) * e; this.kamHedef.z += (hz - this.kamHedef.z) * e;
        this.kamUzak += (uz - this.kamUzak) * (1 - Math.exp(-dt * (this.girisT < 1.6 ? 3.4 : 1.9)));
        k.bak.set(this.kamHedef.x, 0, this.kamHedef.z - this.kamUzak * 0.045);   // üstteki şerit gemiyi örtmesin
        k.uzak = this.kamUzak; k.egim += (0.5 - k.egim) * e;
        k.hiz.x = b.vx; k.hiz.z = b.vz;
    }

    // ---------------------------------------------------------------- yazılar

    private get ad(): string { return this.kur.ad ?? this.kur.rakipler.map(q => q.plan.ad).join(' ve '); }
    private hudKur(): void {
        this.hud.innerHTML = `<div class="ust"><span class="ust-sol">${this.kur.ust}</span>${this.kur.dost ? `<div class="dost"><b>${this.kur.dost.ad}</b><div class="cubuk yesil2"><i></i></div></div>` : ''}<div class="rakip"><b>${this.ad}</b><div class="cubuk kirmizi"><i></i></div><div class="serit"></div></div></div>
            <div class="buyuk"></div><div class="yazilar"></div>
            <div class="alt"><div class="can"><div class="cubuk mavi"><i></i></div><div class="cubuk yesil"><i></i></div><small>Kokpit</small></div><div class="kutular"></div></div><div class="haber2"></div><div class="kizar"></div><div class="ogret"></div><div class="baglanti">Arkadaşının bağlantısı bekleniyor</div><div class="nisan"></div>`;
        const q = (s: string) => this.hud.querySelector<HTMLElement>(s)!;
        this.el = { rakip: q('.kirmizi i'), can: q('.yesil i'), kalkan: q('.mavi'), kalkanI: q('.mavi i'), kutular: q('.kutular'), yazilar: q('.yazilar'), buyuk: q('.buyuk'), kizar: q('.kizar'), nisan: q('.nisan'), haber: q('.haber2'), ogret: q('.ogret'), baglanti: q('.baglanti') };
        this.seritKur();
        if (this.kur.sessiz) this.hud.style.display = 'none';
        this.el.buyuk.textContent = this.ad; this.el.buyuk.className = 'buyuk acik giris';
        setTimeout(() => { if (this.s.kazanan < 0) this.el.buyuk.className = 'buyuk'; }, 1250);
    }
    /** Rakibin üstündeki değerli parçalar: duran, kopan (altın), yanan (kül). İmlecin altındaki kesilirse düşecekler yanar söner. */
    private serit: { e: HTMLElement; g: number; esya: number; kod: ParcaKod; hal: string }[] = [];
    private seritKur(): void {
        const k = this.hud.querySelector<HTMLElement>('.serit')!, gor = new Set<string>(), l: { g: SGemi; m: Modul }[] = [];
        for (const g of this.s.gemiler) if (g.takim !== this.bt) for (const m of g.m) { const a = `${g.id}:${m.esya}`; if (gor.has(a) || ['cekirdek', 'govde', 'motor'].includes(tanim(m.kod).tur)) continue; gor.add(a); l.push({ g, m }); }
        l.sort((a, b) => parcaDegeri({ ...b.m, yan: 0 }) - parcaDegeri({ ...a.m, yan: 0 }));
        for (const { g, m } of l.slice(0, 12)) { const e = document.createElement('span'); e.style.setProperty('--r', `#${RENK[m.renk].toString(16)}`); e.innerHTML = `<img src="${parcaResmi(m.kod, m.renk, BOYA.rakip)}" alt="${tanim(m.kod).ad}">`; k.append(e); this.serit.push({ e, g: g.id, esya: m.esya, kod: m.kod, hal: '' }); }
    }
    private seritCiz(): void {
        const h = this.kilit ?? this.ustunde, dus = new Set(h && !h.g.olu && h.g.m.includes(h.m) && !h.m.kul && h.m.kod !== 'kokpit' ? kopanlar(h.g.m, h.m).flat().map(m => m.esya) : []);
        const bosta = new Set(this.s.enkazlar.flatMap(e => e.m.map(m => m.kaynak !== this.bt ? m : null)).filter(Boolean));
        for (const q of this.serit) {
            const g = this.s.gemiler[q.g], ust = g.m.filter(m => m.esya === q.esya), sag = ust.some(m => !m.kul), alindi = this.kopanEsya.has(`${q.g}:${q.esya}`);
            const hal = alindi ? 'kopuk' : !sag || g.olu ? 'yandi' : g.sonuk ? 'alevde' : h?.g.id === q.g && dus.has(q.esya) ? 'duser' : '';
            if (hal !== q.hal) { q.hal = hal; q.e.className = hal; }
        }
        void bosta;
    }
    private kopanEsya = new Set<string>();
    private kutuAnahtar = '';
    private hudCiz(dt: number): void {
        const s = this.s, b = s.gemiler[this.ben], h = s.gemiler.filter(g => g.takim !== this.bt), y = (e: HTMLElement, v: number) => { e.style.transform = `scaleX(${Math.max(0, Math.min(1, v))})`; };
        y(this.el.can, b.olu ? 0 : b.kokpit.can / b.kokpit.canMax);
        y(this.el.rakip, h.reduce((a, g) => a + (g.olu ? 0 : g.kokpit.can), 0) / h.reduce((a, g) => a + g.kokpit.canMax, 0));
        if (this.kur.dost) { const d = s.gemiler[1 - this.ben]; y(this.hud.querySelector<HTMLElement>('.yesil2 i')!, d.olu ? 0 : d.kokpit.can / d.kokpit.canMax); }
        this.el.kalkan.style.opacity = b.kalkan.max > 0 ? '1' : '0';
        y(this.el.kalkanI, b.kalkan.max ? b.kalkan.can / b.kalkan.max : 0);
        this.el.baglanti.style.opacity = this.bekleme > 0.5 ? '1' : '0';
        const o = b.kokpit.can / b.kokpit.canMax;
        this.el.kizar.style.opacity = String(b.olu ? 0 : Math.max(0, 0.42 - o) * 1.9);
        const n = this.el.nisan, px = this.girdi;
        n.style.transform = `translate(${px.fx}px, ${px.fy}px)`; n.classList.toggle('ates', this.girdi.ates); n.classList.toggle('kilit', !!this.kilit);
        const k = b.beceri.map(q => `${q.kod}${q.renk}x${q.birim.length}`).join();
        if (k !== this.kutuAnahtar) {
            this.kutuAnahtar = k;
            this.el.kutular.innerHTML = b.beceri.map((q, i) => `<div class="kutu" style="--r:#${RENK[q.modul[0].renk].toString(16)}"><img src="${parcaResmi(q.kod, q.modul[0].renk)}" alt=""><u></u><b>${q.kod === 'atilma' ? 'Shift' : i + 1}</b><small>${tanim(q.kod).ad}</small>${q.birim.length > 1 ? '<s></s>' : ''}</div>`).join('');
        }
        b.beceri.forEach((q, i) => { const e = this.el.kutular.children[i] as HTMLElement | undefined; if (e) { const d = q.bekle / q.sure, n = e.querySelector('s'); if (n) n.textContent = String(q.hazir); e.style.setProperty('--d', String(d)); e.classList.toggle('hazir', d <= 0); } });
        this.seritCiz();
        // Yüzen yazılar
        const p = { x: 0, y: 0 };
        this.yaz = this.yaz.filter(w => { w.t += dt; const g = w.t / w.s; if (g >= 1) { w.e.remove(); return false; } this.kare.ekran(w.x, Y + 14, w.z, p); w.e.style.transform = `translate(${p.x}px, ${p.y - 26 - w.t * 26}px) translateX(-50%) scale(${1 + Math.max(0, 0.16 - w.t) * 3})`; w.e.style.opacity = String(Math.min(1, (1 - g) * 3)); return true; });
    }
    private yaz: { e: HTMLElement; x: number; z: number; t: number; s: number }[] = [];
    private yazi(x: number, z: number, m: string, sinif: string): void {
        const e = document.createElement('span'); e.className = sinif; e.textContent = m; this.el.yazilar.append(e);
        while (this.yaz.length > 7) this.yaz.shift()!.e.remove();
        for (const w of this.yaz) if (Math.hypot(w.x - x, w.z - z) < 40 && w.t < 0.5) z += 14;
        this.yaz.push({ e, x, z, t: 0, s: sinif === 'sonuk' ? 0.9 : 1.7 });
    }

    // ---------------------------------------------------------------- bitiş

    private bitir(): void {
        this.bitti = true;
        const s = this.s, k = s.kazanan === this.bt, g = s.ganimet(this.bt, this.kur.dost ? this.ben : -1);
        this.bitince({ kazandi: k, ganimet: g, kalan: s.gemiler.filter(q => q.takim !== this.bt).flatMap(q => q.m.filter(m => m.kaynak !== this.bt)).map(m => ({ kod: m.kod, renk: m.renk })), sure: s.t, parcalandi: g.length });
    }

    sok(): void {
        isinSesi.ver(0); testereSesi.ver(0);
        this.girdi.sok();
        for (const c of this.gem.values()) c.m.sok();
        for (const c of this.enk.values()) c.m.sok();
        for (const q of this.savrulan) q.m.sok();
        for (const y of this.yok) { y.geometry.dispose(); y.material.dispose(); }
        this.kare.sahne.remove(this.kok);
        this.kok.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && m.material && !Array.isArray(m.material)) { m.geometry.dispose(); m.material.dispose(); } });
        this.hud.remove();
    }
}

const kiv = (x: number, z: number, vx: number, vz: number, omur: number, boy: number, renk: number, guc: number, tur: 0 | 1 | 2 = 0): Kivilcim => ({ x, y: Y + 4 + rast(-2, 4), z, vx, vy: rast(-20, 40), vz, omur, boy, uzama: 0.045, surtunme: 3, renk, guc, tur });
/** Parça adlarının kısa listesi. */
export function ozetle(k: ParcaKod[]): string {
    const n = new Map<string, number>();
    for (const x of [...k].sort((a, b) => parcaDegeri({ kod: b, renk: 0, yan: 0 }) - parcaDegeri({ kod: a, renk: 0, yan: 0 }))) n.set(tanim(x).ad, (n.get(tanim(x).ad) ?? 0) + 1);
    const l = [...n].map(([a, b]) => (b > 1 ? `${b} ${a}` : a));
    return l.length > 3 ? `${l.slice(0, 3).join(', ')} ve ${l.length - 3} parça` : l.join(', ');
}
export { anahtar, type Enkaz };
