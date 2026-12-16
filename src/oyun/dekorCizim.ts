// Hikâye sahnesinin dekoru: ölü kervan gemileri, sandıklar, kopmuş parçalar.
// Yerleri ve ışıkları sunucudan gelir (DurumPaketi.dk, shared/oyun/sahneler.ts). Son öldüğün yerdeki kendi enkazın da burada.

import * as THREE from 'three';
import type { DurumPaketi } from '../../shared/oyun/ag';
import type { DusenYuk } from '../../shared/oyun/kayit';
import { gemiTanim } from '../../shared/oyun/parca';
import type { DekorTur } from '../../shared/oyun/sahneler';
import type { UreticiId } from '../../shared/oyun/uretici';
import { modelLibrary } from '../rendering/ModelLibrary';
import { parlamaAz } from '../vfx/sarsinti';
import { fitTo } from './cizim';
import { DO_GEMI, doModel } from './do';
import { N_RENK } from './mermiCizim';
import { modelKur } from './modeller';
import type { IsaretVfx } from './isaretVfx';

const YAPI: Record<Exclude<DekorTur, 'kervan'>, { yol: string; boy: number }> = {
    kargo: { yol: DO_GEMI.ganimet, boy: 26 },
    parca: { yol: DO_GEMI.enkazParca, boy: 58 },
};
const IKAZ = 0xff6a3a;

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
    private benim: { n: Nesne; yuk: DusenYuk } | null = null;

    constructor(private sahne: THREE.Scene) {}

    guncelle(d: DurumPaketi, ox: number, oz: number, t: number, y: number, isaret: IsaretVfx): void {
        const dk = d.dk ?? [];
        if (this.sahneAdi !== d.w.yer || !dk.length) this.temizle();   // kimlikler sahneye özel
        this.sahneAdi = d.w.yer;
        const dagilmis = dk.some(q => q[1] === 'parca');
        for (const [id, tur, x, z, yon, isik] of dk) {
            let n = this.nesneler.get(id);
            if (!n) this.nesneler.set(id, n = this.kur(tur));
            n.g.position.set(x - ox, tur === 'kervan' ? y - 6 : y + Math.sin(id * 2.7) * 26, z - oz);
            if (tur === 'kervan') n.g.rotation.set(dagilmis ? Math.sin(id * 1.9) * 0.2 : 0, yon, dagilmis ? Math.cos(id * 2.3) * 0.34 : 0);
            else n.g.rotation.set(id + t * 0.05 * Math.sin(id), yon + t * 0.04, id * 2);
            if (tur !== 'kervan') continue;
            const guc = isik ? titrek(t, id * 1.7, parlamaAz()) : 0;
            for (const m of n.malzeme) m.emissiveIntensity = guc * (m.name === 'isik' ? 2.2 : 4);   // halka şeridi ve aralıklardaki kor
            if (guc > 0.02) isaret.iz(x - ox, z - oz, guc * 1.5, IKAZ);
        }
    }

    /** Öldüğün yerdeki gemin: karanlık, yan yatmış, ışığı titrer; üstündeki sütun en iyi parçanın renginde. */
    enkazim(yuk: DusenYuk | null, yer: { x: number; z: number } | undefined, ox: number, oz: number, t: number, y: number, isaret: IsaretVfx): void {
        const x = (yer?.x ?? 0) - ox, z = (yer?.z ?? 0) - oz, gorunur = !!yuk && !!yer && Math.hypot(x, z) < 9_000;
        if (this.benim && (!gorunur || this.benim.yuk !== yuk)) { this.sil(this.benim.n); this.benim = null; }
        if (!gorunur) return;
        const { n } = this.benim ??= { n: this.kur('kervan', 76, gemiTanim(yuk.gemi).uretici), yuk };
        n.g.position.set(x, y - 4, z);
        n.g.rotation.set(0.22, 2.3, -0.45 + Math.sin(t * 0.35) * 0.05);
        const guc = titrek(t, 2.2, parlamaAz());
        for (const m of n.malzeme) m.emissiveIntensity = guc * (m.name === 'isik' ? 2.2 : 4);
        isaret.ganimet(x, z, 300, 24, 1.3 + Math.sin(t * 3) * 0.12, N_RENK[Math.max(0, ...yuk.parcalar.map(p => p.n))]);
    }

    private kur(tur: DekorTur, boy = 260, uretici: UreticiId = 'demirkor'): Nesne {
        const g = new THREE.Group(), malzeme: THREE.MeshStandardMaterial[] = [];
        if (tur === 'kervan') g.add(modelKur(uretici, boy).g);   // kervanlar Demirkor gövdesi: halkalı, siyah
        else {
            const { yol, boy: yapiBoy } = YAPI[tur];
            if (doModel(yol)) {
                const m = modelLibrary.createModelContainer({ path: yol }, () => new THREE.Group());
                new THREE.Box3().setFromObject(m).getCenter(m.position).negate();
                g.add(fitTo(new THREE.Group().add(m) as THREE.Group, yapiBoy));
            }
        }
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
