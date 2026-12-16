// Oyun düzleminin ışığı: tek sert yıldız ışığı ve gölgesi, zayıf soğuk dolgu, karşı kenar ışığı ve yakın gezegenin yansıması.
// Metallerin yansıttığı oda: karanlık uzay + yıldızın bandı. Sistem değişince bir kez pişer, yönü yıldızla döner.
// Gemi hep (0, 0, 0)'da durduğu için gölge kamerası yerinde kalır.

import * as THREE from 'three';
import type { Star } from '../../shared/oyun/sistem';
import type { UzayPalet } from './uzayArka';

const YUKSEKLIK = 0.62;
const GOLGE_YARI = 620, GOLGE_UZAK = 1100;

/** Gemiden yıldıza yön (dx, dz: yıldız − gemi), düzlemin üstünden. Yıldızın tam üstünde önceki yön kalır. */
export function anahtarYon(dx: number, dz: number, out: THREE.Vector3): THREE.Vector3 {
    const l = Math.hypot(dx, dz);
    return l < 1e-3 ? out : out.set(dx / l, YUKSEKLIK, dz / l).normalize();
}

export class YildizIsigi {
    private anahtar = new THREE.DirectionalLight(0xffffff, 5.2);
    private kenar = new THREE.DirectionalLight(0x6f8fd0, 0.7);
    private gezegen = new THREE.DirectionalLight(0xffffff, 0);
    private yon = new THREE.Vector3(0, YUKSEKLIK, 1).normalize();
    private oda: THREE.WebGLRenderTarget | null = null;

    constructor(private sahne: THREE.Scene, private r: THREE.WebGLRenderer) {
        const g = this.anahtar.shadow;
        this.anahtar.castShadow = true;
        g.mapSize.set(2048, 2048);
        Object.assign(g.camera, { left: -GOLGE_YARI, right: GOLGE_YARI, top: GOLGE_YARI, bottom: -GOLGE_YARI, near: 50, far: GOLGE_UZAK * 2 });
        g.normalBias = 0.6;
        g.bias = -0.0004;
        sahne.add(this.anahtar, this.kenar, this.gezegen, new THREE.HemisphereLight(0x31456e, 0x120d0a, 0.55));
    }

    /** Yeni sistem: ışığın rengi yıldızın, yansıma odasının rengi bulutsunun. */
    sistem(y: Star, p: UzayPalet): void {
        this.anahtar.color.setHex(y.isik);
        const oda = new THREE.Scene(), atik: (THREE.BufferGeometry | THREE.Material)[] = [];
        const parca = (g: THREE.BufferGeometry, renk: THREE.Color, side: THREE.Side): THREE.Mesh => {
            const m = new THREE.MeshBasicMaterial({ color: renk, side });
            atik.push(g, m);
            const o = new THREE.Mesh(g, m);
            oda.add(o);
            return o;
        };
        const uzay = new THREE.Color(...p.ana).multiplyScalar(p.yogunluk * 0.5).add(new THREE.Color(...p.taban));
        parca(new THREE.SphereGeometry(50, 32, 16), uzay, THREE.BackSide);
        // Oda +z'ye bakan yıldızla pişer; `environmentRotation` onu gerçek yönüne çevirir.
        const bant = (x: number, yy: number, z: number, en: number, boy: number, renk: THREE.Color): void => {
            const o = parca(new THREE.PlaneGeometry(en, boy), renk, THREE.DoubleSide);
            o.position.set(x, yy, z).normalize().multiplyScalar(30);
            o.lookAt(0, 0, 0);
        };
        bant(0, YUKSEKLIK, 1, 10, 10, new THREE.Color(y.isik).multiplyScalar(26));
        bant(0, 0.25, -1, 40, 5, new THREE.Color(0.5, 0.75, 1.3));
        bant(0, 1, 0.2, 46, 14, new THREE.Color(0.16, 0.20, 0.30));
        const pmrem = new THREE.PMREMGenerator(this.r);
        this.oda?.dispose();
        this.oda = pmrem.fromScene(oda, 0.02);
        this.sahne.environment = this.oda.texture;
        pmrem.dispose();
        for (const a of atik) a.dispose();
    }

    /** Yıldızın ve en yakın gezegenin gemiye göre konumu. */
    guncelle(yildizX: number, yildizZ: number, yakin: { x: number; z: number; r: number; renk: number } | null): void {
        const y = anahtarYon(yildizX, yildizZ, this.yon);
        this.anahtar.position.copy(y).multiplyScalar(GOLGE_UZAK);
        this.kenar.position.set(-y.x, 0.35, -y.z);
        this.sahne.environmentRotation.y = Math.atan2(y.x, y.z);
        this.gezegen.intensity = 0;
        if (yakin) {
            const d = Math.hypot(yakin.x, yakin.z);
            this.gezegen.intensity = 0.5 * THREE.MathUtils.clamp(1 - (d - yakin.r) / (yakin.r * 6), 0, 1);
            this.gezegen.color.setHex(yakin.renk);
            this.gezegen.position.set(yakin.x, -0.4 * Math.max(d, 1), yakin.z);   // gezegen düzlemin altında görünür
        }
    }
}
