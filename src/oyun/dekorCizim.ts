// Hikâye sahnesinin dekoru: ölü kervan gemileri, sandıklar, kopmuş parçalar.
// Yerleri ve ışıkları sunucudan gelir (DurumPaketi.dk, shared/oyun/sahneler.ts). Son öldüğün yerdeki kendi enkazın da burada.

import * as THREE from 'three';
import type { DurumPaketi } from '../../shared/oyun/ag';
import { gemiTanim } from '../../shared/oyun/parca';
import type { DekorTur } from '../../shared/oyun/sahneler';
import { parlamaAz } from '../vfx/sarsinti';
import { N_RENK } from './mermiCizim';
import { modelKur, type ModelAd } from './modeller';
import type { IsaretVfx } from './isaretVfx';

/** Kopmuş parçalar: konvoyun ve düşmüş gemilerin kendi parçaları. */
const PARCALAR: readonly [ModelAd, number][] = [['gemi_kanat', 150], ['gemi_bicak', 130], ['kol', 150], ['gemi_top', 140]];
const IKAZ = 0xff6a3a, KAPI_ISIK = 0x9fd8ff;

/** Can çekişen ışık, 0..1: düzensiz yanar söner, saniyede üçten az çakar. */
export function titrek(t: number, faz: number, sakin: boolean): number {
    if (sakin) return 0.55 + 0.25 * Math.sin(t * 0.8 + faz);
    const a = Math.sin(t * 2.1 + faz) + Math.sin(t * 5.3 + faz * 2.3) * 0.7 + Math.sin(t * 0.9 + faz * 0.6);
    return THREE.MathUtils.smoothstep(a, 0.05, 0.55) * (0.75 + 0.25 * Math.sin(t * 11 + faz));
}

interface Nesne { g: THREE.Group; tur: DekorTur; malzeme: THREE.MeshStandardMaterial[] }

export class DekorCizim {
    private nesneler = new Map<number, Nesne>();
    private sahneAdi = '';

    constructor(private sahne: THREE.Scene) {}

    guncelle(d: DurumPaketi, ox: number, oz: number, t: number, y: number, isaret: IsaretVfx): void {
        const dk = d.dk ?? [];
        if (this.sahneAdi !== d.w.yer || !dk.length) this.temizle();   // kimlikler sahneye özel
        this.sahneAdi = d.w.yer;
        const dagilmis = dk.some(q => q[1] === 'parca');
        for (const [id, tur, x, z, yon, isik] of dk) {
            let n = this.nesneler.get(id);
            if (!n) this.nesneler.set(id, n = this.kur(tur, id));
            n.g.position.set(x - ox, tur === 'kervan' ? y - 6 : y + Math.sin(id * 2.7) * 26, z - oz);
            if (tur === 'kervan') n.g.rotation.set(dagilmis ? Math.sin(id * 1.9) * 0.2 : 0, yon, dagilmis ? Math.cos(id * 2.3) * 0.34 : 0);
            else n.g.rotation.set(id + t * 0.05 * Math.sin(id), yon + t * 0.04, id * 2);
            if (tur === 'kapi' || tur === 'sonda') {
                // Kapı yatık halka, ağır döner; sonda dik durur, ışığı veriyi verince yanar
                n.g.position.y = y - 40;
                n.g.rotation.set(0, tur === 'kapi' ? t * (isik ? 0.12 : 0.02) : id, 0);
                for (const m of n.malzeme) m.emissiveIntensity = isik ? 3.2 : 0.12;
                if (isik) isaret.iz(x - ox, z - oz, tur === 'kapi' ? 2.4 : 1.2, KAPI_ISIK);
                continue;
            }
            if (tur !== 'kervan') continue;
            const guc = isik ? titrek(t, id * 1.7, parlamaAz()) : 0;
            for (const m of n.malzeme) m.emissiveIntensity = guc * (m.name === 'isik' ? 2.2 : 4);   // halka şeridi ve aralıklardaki kor
            if (guc > 0.02) isaret.iz(x - ox, z - oz, guc * 1.5, IKAZ);
        }
    }

    private kur(tur: DekorTur, id: number): Nesne {
        if (tur === 'kapi' || tur === 'sonda') {
            const k = new THREE.Group(), l: THREE.MeshStandardMaterial[] = [];
            if (tur === 'sonda') k.add(modelKur('kule', 210).g);
            else for (let i = 0; i < 10; i++) {
                const a = i / 10 * Math.PI * 2, kol = modelKur(i % 5 ? 'kol' : 'depo', i % 5 ? 330 : 250).g;
                kol.position.set(Math.cos(a) * 480, 0, Math.sin(a) * 480);
                kol.rotation.y = -a;
                k.add(kol);
            }
            k.traverse(o => {
                const mesh = o as THREE.Mesh;
                if (!mesh.isMesh) return;
                const q = mesh.material = (mesh.material as THREE.MeshStandardMaterial).clone();
                q.color.multiplyScalar(0.7);
                if (q.name === 'isik') { q.emissive.setHex(KAPI_ISIK); l.push(q); }
            });
            this.sahne.add(k);
            return { g: k, tur, malzeme: l };
        }
        const g = new THREE.Group(), malzeme: THREE.MeshStandardMaterial[] = [], [ad, boy] = tur === 'kervan' ? ['yukgemisi', 300] as const : tur === 'kargo' ? ['depo', 60] as const : PARCALAR[id % PARCALAR.length];
        const { g: m } = modelKur(ad, boy);
        if (tur === 'parca') new THREE.Box3().setFromObject(m).getCenter(m.position).negate();   // gemi parçası geminin merkezinden ölçülü
        g.add(m);
        g.traverse(o => {
            const mesh = o as THREE.Mesh;
            if (!mesh.isMesh) return;
            const k = (mesh.material as THREE.MeshStandardMaterial).clone();
            k.color.multiplyScalar(0.38);   // güçsüz gövde: yalnız yıldız ışığı
            if (k.name === 'isik') k.emissive.setHex(IKAZ);
            k.emissiveIntensity = 0;
            mesh.material = k;
            malzeme.push(k);
        });
        this.sahne.add(g);
        return { g, tur, malzeme };
    }

    private temizle(): void {
        for (const n of this.nesneler.values()) this.sil(n);
        this.nesneler.clear();
    }

    private sil(n: Nesne): void {
        this.sahne.remove(n.g);
        for (const m of n.malzeme) m.dispose();
    }
}
