// Yerdeki Kredi külçesi ve maden parçası (tools/yerdeki_pisir.py). Işık saçmazlar, yıldızın ışığını yansıtırlar;
// yalnız madenin kristali kendi renginde hafifçe içten aydınlıktır. Tür başına tek çizim: yüzlercesi bir çağrıda.

import * as THREE from 'three';
import { modelKur, MODEL } from './modeller';

/** Aynı anda çizilen en çok parça; fazlası çizilmez. */
const KAP = 900;
const DONUS = 0.6;

export class YerdekiCizim {
    private kredi: THREE.InstancedMesh[];
    /** Kaya ve kristal; renk yalnız kristale işler. */
    private maden: THREE.InstancedMesh[];
    private adet = { kredi: 0, maden: 0 };
    private o = new THREE.Object3D();

    constructor(sahne: THREE.Scene) {
        const kur = (ad: 'kredi' | 'maden'): THREE.InstancedMesh[] => {
            const { g } = modelKur(ad, 1), l: THREE.InstancedMesh[] = [];
            g.updateMatrixWorld(true);
            g.traverse(q => {
                const mesh = q as THREE.Mesh, mal = mesh.material as THREE.MeshStandardMaterial;
                if (!mesh.isMesh) return;
                const n = new THREE.InstancedMesh(mesh.geometry.clone().applyMatrix4(mesh.matrixWorld), mal, KAP);
                n.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
                n.count = 0;
                n.frustumCulled = false;
                if (mal.name === 'isik') {
                    n.setColorAt(0, new THREE.Color(1, 1, 1));
                    mal.emissiveIntensity = MODEL.maden.isik;
                    mal.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;'); };
                }
                sahne.add(n);
                l.push(n);
            });
            return l;   // dosya yoksa boş: oyun sürer
        };
        this.kredi = kur('kredi');
        this.maden = kur('maden');
    }

    basla(): void { this.adet.kredi = this.adet.maden = 0; }

    /** `renk` verilirse maden, yoksa Kredi. `id` duruşunu ayırır, `t` sn cinsinden döndürür. */
    ekle(x: number, y: number, z: number, id: number, t: number, renk?: THREE.Color, olcek = 1): void {
        const ad = renk ? 'maden' : 'kredi', i = this.adet[ad];
        if (i >= KAP) return;
        this.adet[ad]++;
        this.o.position.set(x, y, z);
        this.o.rotation.set(0.35 * Math.sin(id * 1.7), id * 2.4 + t * DONUS, 0.35 * Math.cos(id * 2.3));
        this.o.scale.setScalar(MODEL[ad].boy * olcek);
        this.o.updateMatrix();
        for (const n of this[ad]) {
            n.setMatrixAt(i, this.o.matrix);
            if (renk && n.instanceColor) n.setColorAt(i, renk);
        }
    }

    bitir(): void {
        for (const ad of ['kredi', 'maden'] as const) for (const n of this[ad]) {
            n.count = this.adet[ad];
            n.instanceMatrix.needsUpdate = true;
            if (n.instanceColor) n.instanceColor.needsUpdate = true;
        }
    }
}
