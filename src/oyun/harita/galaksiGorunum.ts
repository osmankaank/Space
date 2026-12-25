// Galaksi düzeyi: Samanyolu'nun bütün sistemleri, kamera, yazılar ve seçim. Yalnız gösterir; kararlar harita.ts'te.

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { DUSMUS_ILK, GK, HANLAR, acikHan, YOL, YOL_ADIM, YOL_DUSMUS, bukulme, komsular, sistemBul, sistemKodu, type Sistem } from '../../../shared/oyun/galaksi';
import { MADENLER } from '../../../shared/oyun/maden';
import { sistemMadeni } from '../../../shared/oyun/yildiz';
import type { HaritaBilgi } from './ara';
import { EtiketKatmani, type Aday, type Izdus } from './etiketKatmani';
import { DUSMUS_RENK, OLCEK, YOL_RENK, cizgi, katmanlariKur, ortakKur, type Katmanlar } from './galaksiKatman';
import type { RotaDurumu } from './rotaDurumu';
import { YAKIN_ALAN, YakinKatman } from './yakin';
import { ikonSvg } from '../arayuz/yerIkon';

const ROTA_RENK = '#7dffb0', YAKITSIZ_RENK = '#ffa23a';
const YAZI_ARALIK = 110;   // ms: yazıların yeri bu sıklıkta yeniden bulunur
const yumusak = (a: number, b: number, v: number) => THREE.MathUtils.smoothstep(v, a, b);
const esc = (m: string) => m.replace(/[&<>"]/g, '');

export interface GalaksiDurum {
    burada: Sistem | null;
    secili: Sistem | null;
    rota: RotaDurumu;
    /** Halkanın bir sıçramalık menzili (ışık yılı). */
    menzil: number;
    bilgi: HaritaBilgi;
    /** Takip ettiğim pilot. */
    takip: string | null;
    /** Süzgeç; yoksa null. */
    uyar: ((s: Sistem) => boolean) | null;
    /** Sistemdeki sinyalin adı ve kalan dakikası. */
    sinyal: (s: Sistem) => { ad: string; dk: number } | null;
    /** Gezdiğim sistemler. */
    gezilen: readonly Sistem[];
    /** Açık süzgeçlerin türleri: maden ve sinyal yalnız kendi süzgeci açıkken yazılır. */
    acik: ReadonlySet<string>;
}

export class GalaksiGorunum {
    readonly kamera = new THREE.PerspectiveCamera(45, 1, 0.02, 2000);
    private sahne = new THREE.Scene();
    private U = ortakKur();
    private k: Katmanlar;
    private yakin = new YakinKatman(this.U);
    private kontrol: OrbitControls;
    private yazi: EtiketKatmani;
    private vp = new THREE.Matrix4();
    private en = 1;
    private boy = 1;
    private cizgiler: ReturnType<typeof cizgi>[] = [];
    private yol: ReturnType<typeof cizgi>[] = [];
    /** Gördüğüm en içteki istasyon; bir sonrasının yeri bilinir. */
    private enIleri = 0;
    private yakinImza = '';
    private komsuImza = '';
    private sonYazi = -Infinity;
    private yaziKirli = true;
    private kirli = true;
    private gecis: { t: number; hedef: [THREE.Vector3, THREE.Vector3]; konum: [THREE.Vector3, THREE.Vector3] } | null = null;

    constructor(tuval: HTMLElement, katman: HTMLElement, private d: () => GalaksiDurum, private kutular: () => [number, number, number, number][]) {
        this.k = katmanlariKur(this.sahne, this.U);
        this.sahne.add(this.yakin.grup);
        this.yazi = new EtiketKatmani(katman);
        const c = this.kontrol = new OrbitControls(this.kamera, tuval);
        Object.assign(c, { enableDamping: true, dampingFactor: 0.1, minDistance: 0.8, maxDistance: 170, maxPolarAngle: 1.45, screenSpacePanning: false, zoomSpeed: 1.6 });
        c.addEventListener('change', () => { this.kirli = true; });
        c.addEventListener('start', () => { this.gecis = null; });
    }

    /** Başka düzey açıkken fareyi bırakır. */
    etkin(acik: boolean): void {
        this.kontrol.enabled = acik;
        if (!acik) this.yazi.temizle();
        this.kirle();
    }

    kirle(): void { this.kirli = this.yaziKirli = true; }
    /** Yalnız yazılar değişmiş olabilir (pilotlar, dakikalar). */
    yaziKirle(): void { this.yaziKirli = true; }

    boyut(en: number, boy: number, pr: number): void {
        this.en = en; this.boy = boy;
        this.kamera.aspect = en / boy;
        this.kamera.updateProjectionMatrix();
        this.U.uPiksel.value = boy * pr / (2 * Math.tan(THREE.MathUtils.degToRad(this.kamera.fov / 2)));
        this.U.uPr.value = pr;
        this.kirle();
    }

    /** Kamerayı yıldıza götürür. `uzak` verilirse o uzaklıktan, yoksa bugünkü açı ve uzaklıkla. */
    odakla(s: Sistem, uzak?: number, ani = false): void {
        const h = new THREE.Vector3(s.x, s.y, s.z).multiplyScalar(OLCEK), fark = this.kamera.position.clone().sub(this.kontrol.target);
        if (uzak) {
            // Bakış galaksinin merkezine: ufukta çekirdeğin ışığı görünür
            const don = Math.atan2(s.x, s.z), egim = uzak > 60 ? 0.5 : 1.16;
            fark.set(Math.sin(don) * Math.sin(egim), Math.cos(egim), Math.cos(don) * Math.sin(egim)).multiplyScalar(uzak);
        }
        const konum = h.clone().add(fark);
        if (ani) { this.kontrol.target.copy(h); this.kamera.position.copy(konum); this.kontrol.update(); this.gecis = null; }
        else this.gecis = { t: 0, hedef: [this.kontrol.target.clone(), h], konum: [this.kamera.position.clone(), konum] };
        this.kirle();
    }

    /** Bütün galaksi tepeden. */
    butun(): void {
        this.gecis = { t: 0, hedef: [this.kontrol.target.clone(), new THREE.Vector3()], konum: [this.kamera.position.clone(), new THREE.Vector3(0, 95, 55)] };
    }

    /** Süren tuşlar: kaydır (x, z), döndür, yakınlaş; -1..1. */
    surukle(x: number, z: number, don: number, yak: number, dt: number): void {
        if (!x && !z && !don && !yak) return;
        this.gecis = null;
        const h = this.kontrol.target, k = this.kamera.position, fark = k.clone().sub(h);
        if (don) fark.applyAxisAngle(THREE.Object3D.DEFAULT_UP, don * 1.6 * dt);
        if (yak) fark.multiplyScalar(THREE.MathUtils.clamp(Math.exp(-yak * 1.8 * dt), 0.8 / fark.length(), 170 / fark.length()));
        if (x || z) {
            const hiz = fark.length() * 0.9 * dt, aci = Math.atan2(fark.x, fark.z);
            h.x += (Math.cos(aci) * x + Math.sin(aci) * z) * hiz;
            h.z += (-Math.sin(aci) * x + Math.cos(aci) * z) * hiz;
            // Disk bükük: odak yıldızların arasında kalsın
            h.y += (bukulme(h.x / OLCEK, h.z / OLCEK) * OLCEK - h.y) * Math.min(1, dt * 3);
        }
        k.copy(h).add(fark);
        this.kirle();
    }

    /** Süzgeç ya da renk kipi değişti; uyan sistem sayısını döner. */
    suzgec(uyar: ((s: Sistem) => boolean) | null): number {
        const a = this.k.uyar.array as Float32Array;
        let say = 0;
        this.k.liste.forEach((s, i) => {
            const ok = !uyar || uyar(s);
            a[i] = ok ? 1 : 0;
            if (ok) say++;
        });
        this.k.uyar.needsUpdate = true;
        this.U.uSuz.value = uyar ? 1 : 0;
        this.yakinImza = '';
        this.kirle();
        return say;
    }

    /** Gezdiklerim değişti: onlar parlar, 2.000 ışık yılı çevresi yarı aydınlanır, Sarmal bir sonraki istasyona kadar uzanır. */
    kesif(hepsi = false): void {
        const { gezilen } = this.d(), a = this.k.bilinen.array as Float32Array, ben = new Set(gezilen.map(s => s.kod));
        const cevre = new Set(gezilen.flatMap(s => komsular(s, GK.SICRAMA).map(q => q.kod)));
        this.k.liste.forEach((s, i) => { a[i] = hepsi || ben.has(s.kod) ? 1 : cevre.has(s.kod) ? 0.5 : 0; });
        this.k.bilinen.needsUpdate = true;
        this.enIleri = hepsi ? HANLAR.length - 1 : Math.max(0, ...gezilen.map(s => s.han?.sira ?? 0));
        for (const c of this.yol) { this.sahne.remove(c); c.geometry.dispose(); c.material.dispose(); }
        const varilan = this.enIleri * YOL_ADIM, sonraki = Math.min(YOL.length - 1, varilan + YOL_ADIM);
        this.yol = [];
        if (varilan > 0) this.yol.push(cizgi(YOL.slice(0, Math.min(varilan, YOL_DUSMUS) + 1), YOL_RENK, 1.8, 0.7));
        if (varilan > YOL_DUSMUS) this.yol.push(cizgi(YOL.slice(YOL_DUSMUS, varilan + 1), DUSMUS_RENK, 1.8, 0.7));
        if (sonraki > varilan) this.yol.push(cizgi(YOL.slice(varilan, sonraki + 1), this.enIleri + 1 >= DUSMUS_ILK ? DUSMUS_RENK : YOL_RENK, 1.4, 0.4, 0.5));
        for (const c of this.yol) this.sahne.add(c);
        this.kirle();
    }
    kesifIsigi(acik: boolean): void { this.U.uKesif.value = acik ? 1 : 0; this.kirle(); }

    tehlikeRengi(acik: boolean): void { this.U.uTehlike.value = acik ? 1 : 0; this.kirle(); }

    /** Rota değişti: deponun yettiği kısım yeşil, sonrası turuncu; seçiliye kesik çizgi. */
    rotaCiz(): void {
        for (const c of this.cizgiler) { this.sahne.remove(c); c.geometry.dispose(); c.material.dispose(); }
        const { rota, burada, secili } = this.d(), r = rota.rota, yeter = rota.hesap()?.yeter ?? 0;
        this.cizgiler = [];
        if (r && r.length > 1) {
            if (yeter > 0) this.cizgiler.push(cizgi(r.slice(0, yeter + 1), ROTA_RENK, 2.8, 0.95));
            if (yeter < r.length - 1) this.cizgiler.push(cizgi(r.slice(yeter), YAKITSIZ_RENK, 2.8, 0.95));
        }
        if (burada && secili && burada.kod !== secili.kod && !r?.some(s => s.kod === secili.kod)) this.cizgiler.push(cizgi([burada, secili], '#ffffff', 1.3, 0.45, 0.03));
        for (const c of this.cizgiler) { c.renderOrder = 5; c.frustumCulled = false; this.sahne.add(c); }
        this.yakinImza = '';
        this.kirle();
    }

    /** Bir kare; görüntü değişmediyse çizmez. */
    ciz(r: THREE.WebGLRenderer, dt: number): void {
        if (this.gecis) {
            const g = this.gecis, t = g.t = Math.min(1, g.t + dt / 0.55), e = t * t * (3 - 2 * t);
            this.kontrol.target.lerpVectors(g.hedef[0], g.hedef[1], e);
            this.kamera.position.lerpVectors(g.konum[0], g.konum[1], e);
            if (t >= 1) this.gecis = null;
            this.kirli = true;
        }
        this.kontrol.update();
        const simdi = performance.now();
        if (!this.kirli && !this.yaziKirli) return;
        const U = this.U, h = this.kontrol.target, uzak = this.kamera.position.distanceTo(h);
        if (this.kirli) {
            const f = yumusak(8, 70, uzak);
            this.kontrol.zoomToCursor = uzak > 14;   // yakında odaktaki yıldızdan kaymasın
            U.uMesafe.value = uzak;
            U.uOdak.value.copy(h);
            U.uTaban.value = h.y * (1 - yumusak(8, 40, uzak));
            U.uIsima.value = Math.max(0.035 * f, 0.022);
            U.uToz.value = 0.09 * f;
            this.k.leke.material.opacity = 0.14 * f;
            this.k.toz.visible = this.k.leke.visible = f > 0.005;
            this.k.cizgiler.visible = uzak < 50 && uzak > 7;
            this.k.gok.position.copy(this.kamera.position);
            this.k.izgara.position.y = U.uTaban.value;
            this.komsuGuncelle();
            this.yakinGuncelle(uzak);
            this.kamera.updateMatrixWorld();
            this.vp.multiplyMatrices(this.kamera.projectionMatrix, this.kamera.matrixWorldInverse);
            r.render(this.sahne, this.kamera);
        }
        if (simdi - this.sonYazi >= YAZI_ARALIK) { this.sonYazi = simdi; this.yaziKirli = this.kirli; this.yazilar(uzak); }
        else { this.yazi.guncelle(this.izdus); this.yaziKirli = true; }
        this.kirli = false;
    }

    /** Tıklanan ya da üstüne gelinen sistem: önce yazılar, sonra birkaç piksel içindeki en yakın yıldız. */
    sec(x: number, y: number): Sistem | null {
        const kod = this.yazi.sec(x, y);
        if (kod) return sistemBul(kod);
        const m = this.vp.elements, { poz, sira, liste } = this.k, uzak = this.U.uMesafe.value;
        const kesir = uzak < 14 ? 1 : 0.85 * (0.2 + 0.8 * (1 - yumusak(12, 95, uzak)));   // gölgelendiricideki GORUNUR ile aynı
        const nx = x / this.en * 2 - 1, ny = 1 - y / this.boy * 2, R = 12, tolX = 2 * R / this.en, tolY = 2 * R / this.boy;
        let en: Sistem | null = null, enD = R * R;
        for (let i = 0; i < liste.length; i++) {
            if (sira[i] > kesir) continue;
            const a = poz[i * 3], b = poz[i * 3 + 1], c = poz[i * 3 + 2], w = m[3] * a + m[7] * b + m[11] * c + m[15];
            if (w <= 0) continue;
            const sx = (m[0] * a + m[4] * b + m[8] * c + m[12]) / w - nx;
            if (Math.abs(sx) > tolX) continue;
            const sy = (m[1] * a + m[5] * b + m[9] * c + m[13]) / w - ny;
            if (Math.abs(sy) > tolY) continue;
            const d = (sx * this.en / 2) ** 2 + (sy * this.boy / 2) ** 2 - (liste[i].han ? 60 : 0);
            if (d < enD) { enD = d; en = liste[i]; }
        }
        return en;
    }

    get uzaklik(): number { return this.U.uMesafe.value; }

    private komsuGuncelle(): void {
        const { burada, menzil } = this.d(), imza = `${burada?.kod}|${menzil}`;
        if (imza === this.komsuImza) return;
        this.komsuImza = imza;
        const a = this.k.komsu.array as Float32Array, k = new Set(burada ? [burada.kod, ...komsular(burada, menzil).map(s => s.kod)] : []);
        this.k.liste.forEach((s, i) => { a[i] = k.has(s.kod) ? 1 : 0; });
        this.k.komsu.needsUpdate = true;
    }

    private yakinGuncelle(uzak: number): void {
        if (uzak < 13) {
            const { burada, secili, menzil, uyar } = this.d(), h = this.kontrol.target;
            const imza = `${Math.round(h.x * 4)},${Math.round(h.z * 4)}|${burada?.kod}|${secili?.kod}|${menzil}|${this.U.uSuz.value}`;
            if (imza !== this.yakinImza) {
                this.yakinImza = imza;
                this.yakin.kur({ x: h.x / OLCEK, y: h.y / OLCEK, z: h.z / OLCEK }, burada, secili, menzil, uyar);
            }
        }
        this.yakin.guncelle();
    }

    private izdus: Izdus = (x, y, z) => {
        const m = this.vp.elements, w = m[3] * x + m[7] * y + m[11] * z + m[15];
        if (w <= 0) return null;
        const a = (m[0] * x + m[4] * y + m[8] * z + m[12]) / w, b = (m[1] * x + m[5] * y + m[9] * z + m[13]) / w;
        return Math.abs(a) > 1.05 || Math.abs(b) > 1.05 ? null : [(a + 1) / 2 * this.en, (1 - b) / 2 * this.boy];
    };

    private yazilar(uzak: number): void {
        const { burada, secili, rota, menzil, bilgi, takip, uyar, sinyal, acik } = this.d(), l: Aday[] = [];
        const yer = (s: Sistem) => ({ x: s.x * OLCEK, y: s.y * OLCEK, z: s.z * OLCEK });
        const isaret = (id: string, s: Sistem | null, sinif: string, html = '') => { if (s) l.push({ id, sinif: `hr-im ${sinif}`, html, ...yer(s), en: 0, oncelik: 0, isaret: true }); };
        const yazi = (id: string, s: Sistem, sinif: string, html: string, harf: number, oncelik: number) => l.push({ id, sinif: `hr-et ${sinif}`, html, ...yer(s), en: harf * 6.8 + 6, oncelik, kod: s.kod });
        isaret('burada', burada, 'burada', '<i></i>');
        if (burada) yazi('burada-y', burada, 'burada', burada.ad, burada.ad.length * 1.15, -100);
        if (secili !== burada) isaret('secili', secili, 'secili');
        if (secili && secili !== burada) yazi('secili-y', secili, 'secili', secili.ad, secili.ad.length * 1.1, -95);
        isaret('hedef', rota.hedef, 'hedef');
        for (const kod of bilgi.gorev) { const s = sistemBul(kod); isaret(`gorev${kod}`, s, 'gorev', ikonSvg('gorev', 16)); }
        if (acik.has('yerimi') && uzak < 60) for (const kod of bilgi.yerImi) { const s = sistemBul(kod); if (s && s !== burada) isaret(`imi${kod}`, s, 'yerimi', '☆'); }
        const gruplar = new Map<string, { adlar: string[]; parti: boolean }>();
        const partiId = bilgi.pilotlar.find(r => r[0] === takip)?.[4] ?? null;
        for (const r of bilgi.pilotlar) {
            const k = sistemKodu(r[2]), cur = gruplar.get(k) ?? { adlar: [], parti: false };
            cur.adlar.push(r[1] + (r[3] ? ' →' : ''));
            if (r[0] === takip || (partiId !== null && r[4] === partiId)) cur.parti = true;
            gruplar.set(k, cur);
        }
        const lider = bilgi.pilotlar.find(r => r[0] === takip);
        for (const [kod, g] of gruplar) {
            const s = sistemBul(kod), sinif = `pilot${g.parti ? ' parti' : ''}${lider && sistemKodu(lider[2]) === kod ? ' lider' : ''}`, ad = g.adlar.join(', ');
            if (!s) continue;
            isaret(`p${kod}`, s, sinif, ikonSvg('parti', 15));
            yazi(`p${kod}-y`, s, sinif, esc(ad), ad.length * 1.1, -90);
        }
        for (const r of bilgi.pilotlar) {
            const s = r[5] ? sistemBul(sistemKodu(r[5])) : null;
            if (!s) continue;
            isaret(`b${r[0]}`, s, 'bayrak', '⚑');
            yazi(`b${r[0]}-y`, s, 'bayrak', `${esc(r[1])} gösteriyor`, r[1].length + 11, -88);
        }
        if (uzak < 13) {
            const er = new Set(burada ? komsular(burada, menzil).map(s => s.kod) : []), k = this.kamera.position, h = this.kontrol.target;
            for (const s of komsular({ x: h.x / OLCEK, y: h.y / OLCEK, z: h.z / OLCEK } as Sistem, YAKIN_ALAN)) {
                if (s === burada || s === secili || (uyar && !uyar(s) && !s.han)) continue;
                // Süzgeç yokken yalın: istasyonlar, çok yakında menzildeki yıldızların adı. Maden ve sinyal kendi süzgeciyle görünür.
                if (!uyar && !s.han && (uzak > 2.4 || !er.has(s.kod))) continue;
                const sn = acik.has('sinyal') ? sinyal(s) : null, m = sistemMadeni(s), tas = s.han || !acik.has('maden') ? '' : ` <u style="color:${MADENLER[m.tur].renk}">${'◆'.repeat(m.zengin)}</u>`;
                if (sn) isaret(`sn${s.kod}`, s, 'sinyal', ikonSvg('olay', 16));
                const uz = Math.hypot(s.x * OLCEK - k.x, s.y * OLCEK - k.y, s.z * OLCEK - k.z);
                const oncelik = (er.has(s.kod) ? 0 : 1.2) + uz * 0.6 - (s.han ? 3 : 0) - (sn ? 6 : 0) - (m.zengin - 1) * 0.5;
                if (sn) yazi(s.kod, s, 'sinyal', `${sn.ad} <em>${sn.dk} dk</em>`, sn.ad.length + 6, oncelik);
                else yazi(s.kod, s, s.han ? (acikHan(s, bilgi.yanan) ? 'han' : 'dusmus') : er.has(s.kod) ? 'yakin' : '', s.ad + tas, s.ad.length + (tas ? 1 + m.zengin * 1.4 : 1), oncelik);
            }
        } else HANLAR.forEach((s, i) => {
            const ac = acikHan(s, bilgi.yanan);
            if (i > this.enIleri + 1 && !ac) return;   // yolun ötesi karanlık
            isaret(`h${i}`, s, ac ? 'h' : 'hd');
            if (s !== burada && (uzak < 80 || i === 0)) yazi(`h${i}-y`, s, ac ? 'han' : 'dusmus', s.ad, s.ad.length, i);
        });
        if (uzak > 30) l.push({ id: 'cokus', sinif: 'hr-im cokus', html: 'ÇÖKÜŞ', x: 0, y: 0, z: 0, en: 0, oncelik: 0, isaret: true });
        this.yazi.yerlestir(l, this.izdus, this.kutular(), uzak < 13 ? 52 : 40);
    }
}
