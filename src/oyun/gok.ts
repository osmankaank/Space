// Gök katmanı (Seçenek A · 1:1 Sabit Ölçek + Floating Origin):
//   - PARALAKS = 1.0 DAİMA sabit, gövde ölçeği 1.0 DAİMA sabit — mod geçişi ve ölçek zıplaması YOK!
//   - Tüm yıldız, gezegen, ay, yörünge halkası ve asteroit kuşakları (world - origin) ofsetiyle
//     kameranın (0, 0, 0) çevresinde çizilir → 300.000 br'de sıfır float32 titremesi.
//   - Arkası (bulutsu, yıldızlar, hareket tozu) uzayArka.ts'te.

import * as THREE from 'three';
import { GOK_ILERI, buildBelt, buildStar, orbitRing } from './cisimler';
import { flareKaynaklari, type EkranGovde, type FlareKaynak } from './flareKaynak';
import { BAKIS, GovdeCizim, gunesYonu } from './gezegenCizim';
import { UzayArka, uzayPaleti } from './uzayArka';
import type { Bolge } from '../../shared/oyun/galaksi';
import type { Belt, Moon, Planet, Star } from '../../shared/oyun/sistem';

export interface GokDunya {
    seed: number;
    bolge: Bolge;
    star: Star;
    planets: Planet[];
    moons: Moon[];
    belts: Belt[];
    t: number;
    velX: number;
    velZ: number;
    ftlOran: number;
}

/** Sabit gök katmanı paralaksı (mod geçişi/ölçek zıplaması YOK — her hızda kesintisiz 1:1 sistem akışı). */
export const PARALAKS = 0.032;

const DERIN = { YILDIZ: 90000, YORUNGE: 84000, KUSAK: 80000, GEZEGEN_ILK: 72000, GEZEGEN_ADIM: 8000, AY_OFSET: 1600 };
const KAMERA_UZAKLIK = 100000;

function sok(o: THREE.Object3D): void {
    o.parent?.remove(o);
    o.traverse(x => {
        const m = x as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material;
        if (Array.isArray(mat)) mat.forEach(v => v.dispose());
        else (mat as THREE.Material | undefined)?.dispose();
    });
}

interface GovdeKaydi { c: GovdeCizim; derin: number }

export class GokKatmani {
    readonly sahne = new THREE.Scene();
    readonly uzay = new UzayArka();
    readonly kamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, KAMERA_UZAKLIK * 2.5);
    private tohum: number | null = null;
    private nesneler: THREE.Object3D[] = [];
    private yildiz: THREE.Group | null = null;
    private yildizKure: THREE.Object3D | null = null;
    private yildizDisks: THREE.Object3D[] = [];
    private gezegenYorungeleri: THREE.LineLoop[] = [];
    private kusaklar: THREE.Object3D[] = [];
    private gezegenler = new Map<string, GovdeKaydi>();
    private aylar = new Map<string, GovdeKaydi>();
    private ayYorungeleri = new Map<string, THREE.LineLoop>();
    private pMap = new Map<string, Planet>();
    private gunes = new THREE.Vector3();
    private konum = new THREE.Vector3();
    private bakisT = BAKIS.clone().transpose();
    private sifir = new THREE.Vector3(0, 0, 0);

    private ekle<T extends THREE.Object3D>(o: T): T {
        this.sahne.add(o);
        this.nesneler.push(o);
        return o;
    }

    private kur(w: GokDunya): void {
        for (const o of this.nesneler) sok(o);
        for (const k of [...this.gezegenler.values(), ...this.aylar.values()]) k.c.sok();
        this.nesneler = [];
        this.gezegenYorungeleri = [];
        this.kusaklar = [];
        this.gezegenler.clear();
        this.aylar.clear();
        this.ayYorungeleri.clear();
        this.tohum = w.seed;

        const yildiz = this.yildiz = this.ekle(buildStar(w.star));
        this.yildizKure = yildiz.getObjectByName('kure') ?? null;
        this.yildizDisks = [];
        yildiz.traverse(x => { x.renderOrder = -5; if (x.name === 'disk') this.yildizDisks.push(x); });

        for (const p of w.planets) {
            const halka = orbitRing(p.orbit.radius, 0x7f9ac0, 0.14);
            this.ekle(halka);
            this.gezegenYorungeleri.push(halka);
        }

        for (const b of w.belts) {
            const im = this.ekle(buildBelt(b));
            this.kusaklar.push(im);
        }

        // Gövdeler derinlik sınamasız çizilir: uzaktaki önce, aylar gezegeninin hemen önünde.
        const govde = (b: Planet | Moon, derin: number, sira: number): GovdeKaydi => {
            const c = new GovdeCizim(b, w.star);
            c.mesh.renderOrder = sira;
            this.sahne.add(c.mesh);
            return { c, derin };
        };
        w.planets.forEach((p, i) => this.gezegenler.set(p.id, govde(p, DERIN.GEZEGEN_ILK - i * DERIN.GEZEGEN_ADIM, 10 + i * 2)));
        for (const m of w.moons) {
            const ana = this.gezegenler.get(m.parentId);
            this.aylar.set(m.id, govde(m, (ana?.derin ?? DERIN.GEZEGEN_ILK) - DERIN.AY_OFSET, (ana?.c.mesh.renderOrder ?? 10) + 1));
            const ayHalka = orbitRing(m.orbit.radius, 0x6ba6c8, 0.16);
            this.ekle(ayHalka);
            this.ayYorungeleri.set(m.id, ayHalka);
        }

        this.uzay.kur(w.seed, uzayPaleti(w.star.kind, w.bolge));
    }

    /** Floating-origin güncellemesi: tüm gök cisimleri (world - ox, oz) ofsetine yerleştirilir. */
    guncelle(w: GokDunya, ox: number, oz: number, dt: number): void {
        if (w.seed !== this.tohum) this.kur(w);

        this.uzay.guncelle(ox, oz, w.velX, w.velZ, w.ftlOran);

        const s = w.star.pos;
        const sx = s.x - ox, sz = s.z - oz;
        if (this.yildiz) {
            this.yildiz.position.set(sx, 0, sz).addScaledVector(GOK_ILERI, DERIN.YILDIZ);
            const kure = this.yildizKure as THREE.Mesh | null;
            if (kure) {
                const u = (kure.material as THREE.ShaderMaterial | undefined)?.uniforms;
                if (u?.zaman) u.zaman.value = w.t;
            }
            for (const disk of this.yildizDisks) disk.rotation.z += dt * 0.06;
        }

        for (const h of this.gezegenYorungeleri) {
            h.position.set(sx, 0, sz).addScaledVector(GOK_ILERI, DERIN.YORUNGE);
        }
        for (const im of this.kusaklar) {
            im.position.set(sx, 0, sz).addScaledVector(GOK_ILERI, DERIN.KUSAK);
        }

        const pMap = this.pMap;
        pMap.clear();
        for (const p of w.planets) {
            pMap.set(p.id, p);
            const k = this.gezegenler.get(p.id);
            if (!k) continue;
            this.konum.set(p.pos.x - ox, 0, p.pos.z - oz).addScaledVector(GOK_ILERI, k.derin);
            k.c.guncelle(this.konum, gunesYonu(p.pos, s, this.gunes), w.t);
        }

        for (const m of w.moons) {
            const k = this.aylar.get(m.id);
            if (!k) continue;
            this.konum.set(m.pos.x - ox, 0, m.pos.z - oz).addScaledVector(GOK_ILERI, k.derin);
            k.c.guncelle(this.konum, gunesYonu(m.pos, s, this.gunes), w.t);
            const ringM = this.ayYorungeleri.get(m.id);
            const parent = pMap.get(m.parentId);
            if (ringM && parent) {
                ringM.position.set(parent.pos.x - ox, 0, parent.pos.z - oz).addScaledVector(GOK_ILERI, DERIN.YORUNGE);
            }
        }
    }

    /** Gök ortografik kamerasını ana kameranın zoom/aspect'ine göre günceller (etiket projeksiyonu için render öncesi de çağrılabilir). */
    kameraGuncelle(ana: THREE.PerspectiveCamera): void {
        const d = ana.position.distanceTo(this.sifir);
        const yY = (d * Math.tan(THREE.MathUtils.degToRad(ana.fov / 2))) / PARALAKS;
        const yX = yY * ana.aspect;
        const k = this.kamera;
        k.left = -yX; k.right = yX; k.top = yY; k.bottom = -yY;
        k.updateProjectionMatrix();
        k.position.copy(this.sifir).addScaledVector(GOK_ILERI, -KAMERA_UZAKLIK);
        k.lookAt(this.sifir);
        k.updateMatrixWorld();
        k.layers.mask = ana.layers.mask;
    }

    /** Lens flare kaynakları: yıldız ve gezegenlerin güneşi arkadan alan kenarı. Gök kamerası güncel olmalı. */
    flare(w: GokDunya): FlareKaynak[] {
        if (!this.yildiz) return [];
        const boy = this.kamera.top * 2, en = this.kamera.right / this.kamera.top, v = this.konum;
        const govde = (konum: THREE.Vector3, r: number, renk: EkranGovde['renk'], gunes?: THREE.Vector3): EkranGovde => {
            v.copy(konum).project(this.kamera);
            const u = (v.x + 1) / 2, dik = (v.y + 1) / 2, rr = r / boy;
            if (!gunes) return { u, v: dik, r: rr, kenarU: u, kenarV: dik, arkadan: 0, renk };
            v.copy(gunes).applyMatrix3(this.bakisT);   // güneş yönü kamera ekseninde
            const n = Math.hypot(v.x, v.y) || 1;
            return { u, v: dik, r: rr, kenarU: u + v.x / n * rr / en, kenarV: dik + v.y / n * rr, arkadan: THREE.MathUtils.clamp(-v.z * 1.3, 0, 1), renk };
        };
        const isik = new THREE.Color(w.star.isik).multiplyScalar(w.star.kind === 'karadelik' ? 0.35 : 1);
        return flareKaynaklari(
            govde(this.yildiz.position, w.star.radius, isik.toArray() as EkranGovde['renk']),
            [...this.gezegenler.values()].map(({ c }) => govde(c.mesh.position, c.r, [c.atmos.r * 0.7 + 0.3, c.atmos.g * 0.7 + 0.3, c.atmos.b * 0.7 + 0.3], c.mesh.material.uniforms.uGunes.value)),
            en,
        );
    }

    ciz(r: THREE.WebGLRenderer, ana: THREE.PerspectiveCamera): void {
        this.uzay.ciz(r, ana);
        r.render(this.sahne, this.kamera);
    }
}
