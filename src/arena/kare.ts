// Çizim ortamı: işleyici, kamera, ışık, gök, son işlem. Dövüş ve hangar aynı kareyi paylaşır.

import * as THREE from 'three';
import { Sarsinti, parlamaAz, sarsintiAyari } from '../vfx/sarsinti';
import { VfxPipeline } from '../vfx/VfxPipeline';
import { UzayArka, type UzayPalet } from '../oyun/uzayArka';
import { YildizIsigi } from '../oyun/isik';
import type { Star } from '../../shared/oyun/sistem';
import { uZaman } from './gemiModel';

/** Gemilerin düzlemden yüksekliği: efektler (patlamaVfx) bu yüksekliğe göre yazılı. */
export const Y = 14;

/** Yerin havası: bulutsunun ve yıldız ışığının renkleri. Her dövüş başka bir yerde geçer. */
export interface Hava { ad: string; isik: number; palet: UzayPalet; gezegen: string | null; gezRenk: number }
const P = (ana: [number, number, number], ikinci: [number, number, number], toz: [number, number, number], yogunluk = 1): UzayPalet => ({ taban: [0.002, 0.0026, 0.0045], ana, ikinci, toz, yogunluk });
export const HAVA: Hava[] = [
    { ad: 'Mavi Kıyı', isik: 0xfff1dc, palet: P([0.014, 0.036, 0.078], [0.03, 0.022, 0.06], [0.05, 0.03, 0.026]), gezegen: 'okyanus_2', gezRenk: 0x6fb4ff },
    { ad: 'Kızıl Pus', isik: 0xffc9a0, palet: P([0.07, 0.022, 0.018], [0.04, 0.02, 0.045], [0.07, 0.035, 0.02], 1.1), gezegen: 'volkanik_2', gezRenk: 0xff8a50 },
    { ad: 'Yeşil Derin', isik: 0xe9fff0, palet: P([0.008, 0.046, 0.04], [0.012, 0.026, 0.05], [0.03, 0.036, 0.02]), gezegen: 'gaz_2', gezRenk: 0x8affc0 },
    { ad: 'Mor Boşluk', isik: 0xe6dcff, palet: P([0.04, 0.02, 0.075], [0.014, 0.03, 0.06], [0.05, 0.022, 0.05]), gezegen: 'buzul_2', gezRenk: 0xb8a0ff },
    { ad: 'Altın Kuşak', isik: 0xffe0a0, palet: P([0.05, 0.036, 0.016], [0.03, 0.022, 0.035], [0.075, 0.045, 0.02]), gezegen: 'corak_1', gezRenk: 0xffd08a },
];

export class Kare {
    readonly sahne = new THREE.Scene();
    readonly kamera = new THREE.PerspectiveCamera(42, 1, 1, 9000);
    readonly r: THREE.WebGLRenderer;
    readonly vfx: VfxPipeline;
    readonly arka = new UzayArka();
    readonly isik: YildizIsigi;
    readonly sarsinti = new Sarsinti();
    private gez: THREE.Mesh | null = null;
    private gezDoku = new THREE.TextureLoader();
    /** Bakılan nokta ve ondan uzaklık (br); eğim: 0 tam tepeden. */
    bak = new THREE.Vector3();
    uzak = 420;
    egim = 0.56;
    don = 0;
    hiz = { x: 0, z: 0 };
    /** Kısa yakınlaşma vuruşu, 0..1; kendiliğinden söner. */
    vurus = 0;
    t = 0;
    boyut = { w: 1, h: 1 };

    constructor(tuval: HTMLCanvasElement) {
        this.r = new THREE.WebGLRenderer({ canvas: tuval, antialias: false, powerPreference: 'high-performance', stencil: false });
        this.r.shadowMap.enabled = true;
        this.r.toneMapping = THREE.NoToneMapping;
        this.r.info.autoReset = false;
        this.vfx = new VfxPipeline(this.r);
        this.isik = new YildizIsigi(this.sahne, this.r);
        this.sahne.add(this.arka.toz);
        this.sarsinti.carpan = sarsintiAyari() / 100;
        const boy = () => {
            const w = innerWidth, h = innerHeight;
            this.boyut = { w, h };
            this.r.setPixelRatio(Math.min(devicePixelRatio, 1.5) * this.netlik);
            this.r.setSize(w, h);
            this.kamera.aspect = w / h;
            this.kamera.updateProjectionMatrix();
            this.vfx.resize(w, h, 1);
        };
        this.boy = boy;
        addEventListener('resize', boy);
        boy();
    }

    private boy: () => void = () => { /* kurucuda bağlanır */ };
    /** Çözünürlük payı: kare hızı düşerse azalır, rahatlarsa geri çıkar. */
    netlik = 1;
    private ort = 1 / 60; private netT = 0; private dusT = 0;
    private netlikAyarla(dt: number): void {
        this.ort += (Math.min(0.1, dt) - this.ort) * 0.04; this.dusT -= dt;
        if ((this.netT += dt) < 1.6) return;
        // Düşen çözünürlük yirmi saniye geri çıkmaz: yoksa sınırda gidip gelir
        const y = this.ort > 1 / 56 ? Math.max(0.55, this.netlik - 0.1) : this.ort < 1 / 59 && this.netlik < 1 && this.dusT <= 0 ? Math.min(1, this.netlik + 0.04) : this.netlik;
        this.netT = 0;
        if (y < this.netlik) this.dusT = 20;
        if (Math.abs(y - this.netlik) > 0.01) { this.netlik = y; this.boy(); }
    }

    hava(h: Hava, tohum: number): void {
        this.arka.kur(tohum, h.palet);
        this.isik.sistem({ isik: h.isik } as Star, h.palet);
        this.isik.guncelle(0.75, 0.55, null);
        if (this.gez) { this.sahne.remove(this.gez); (this.gez.material as THREE.Material).dispose(); this.gez = null; }
        if (!h.gezegen) return;
        const doku = this.gezDoku.load(`/assets/gezegen/${h.gezegen}_renk.webp`);
        doku.colorSpace = THREE.SRGBColorSpace;
        const m = new THREE.MeshStandardMaterial({ map: doku, color: 0x1a1f28, roughness: 1, metalness: 0, envMapIntensity: 0.05 });   // koyu: gemiler önde okunsun
        const kenar = new THREE.Color(h.gezRenk);
        m.onBeforeCompile = s => {
            s.uniforms.uKenar = { value: kenar };
            s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uKenar;')
                .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat kn = pow(clamp(1.0 - dot(normalize(vViewPosition), normal), 0.0, 1.0), 6.0);\ntotalEmissiveRadiance += uKenar * kn * 0.32;');
        };
        this.gez = new THREE.Mesh(new THREE.SphereGeometry(1500, 128, 80), m);
        this.gez.receiveShadow = false;
        // Köşeden taşan dev ufuk: yalnız kenarı ve havası görünür
        this.gez.position.set(tohum % 2 ? 2900 : -2900, -2600, tohum % 3 ? -1250 : 1350);
        this.gez.rotation.set(0.4, tohum % 7, 0.25);
        this.sahne.add(this.gez);
    }

    /** Dünya noktası → ekran (px). */
    ekran(x: number, y: number, z: number, out: { x: number; y: number }): boolean {
        const v = _v.set(x, y, z).project(this.kamera);
        out.x = (v.x * 0.5 + 0.5) * this.boyut.w; out.y = (-v.y * 0.5 + 0.5) * this.boyut.h;
        return v.z < 1;
    }

    /** Ekran noktası → gemi düzlemi. */
    duzlem(px: number, py: number, out: { x: number; z: number }, y = Y): void {
        _r.setFromCamera(_n.set((px / this.boyut.w) * 2 - 1, 1 - (py / this.boyut.h) * 2), this.kamera);
        const o = _r.ray.origin, d = _r.ray.direction, k = (y - o.y) / d.y;
        out.x = o.x + d.x * k; out.z = o.z + d.z * k;
    }

    sok(x: number, z: number, guc: number): void {
        if (parlamaAz() || guc < 0.05) return;
        const p = { x: 0, y: 0 };
        this.ekran(x, Y, z, p);
        this.vfx.triggerShockwave(p.x / this.boyut.w, 1 - p.y / this.boyut.h, guc, 0.3 + 0.25 * guc);
    }

    ciz(dt: number): void {
        this.t += dt;
        this.netlikAyarla(dt);
        uZaman.value = this.t % 1000;
        const s = this.sarsinti.adim(dt), k = this.uzak * 0.03, e = this.egim, c = Math.cos(this.don), q = Math.sin(this.don), uz = this.uzak * (1 - 0.075 * this.vurus), yat = Math.sin(e) * uz;
        this.vurus = Math.max(0, this.vurus - dt * 4.5);
        this.kamera.position.set(this.bak.x + s.x * k + yat * q, this.bak.y + Math.cos(e) * uz, this.bak.z + s.z * k + yat * c);
        this.kamera.lookAt(this.bak.x + s.x * k, this.bak.y, this.bak.z + s.z * k);
        this.kamera.updateMatrixWorld();
        this.arka.guncelle(this.bak.x * 6, this.bak.z * 6, this.hiz.x, this.hiz.z, 0);
        if (this.gez) this.gez.rotation.y += dt * 0.004;
        this.vfx.update(dt);
        this.r.info.reset();
        this.vfx.render(r => {
            r.autoClear = false;
            r.clear();
            this.arka.ciz(r, this.kamera);
            r.clearDepth();
            r.render(this.sahne, this.kamera);
        }, dt);
    }
}
const _v = new THREE.Vector3(), _r = new THREE.Raycaster(), _n = new THREE.Vector2();
