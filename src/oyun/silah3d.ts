// Takılı silahlar gemide görünür: her biri ızgarada durduğu yerin gemideki karşılığına oturur, ışığı parçanın renginde yanar.
// Model tek dosyada altı düğüm (tools/silah_pisir.py). Yüzeyin yüksekliği modele yukarıdan bakılarak bulunur.

import * as THREE from 'three';
import { modelLibrary } from '../rendering/ModelLibrary';
import type { Gemi3DKaydi, GemiParca } from './gemiler3d';
import { N_RENK } from './mermiCizim';
import { MODEL } from './modeller';

/** [tür, nadirlik, ızgarada orta sütun, orta satır, Top'ta tek başına mı]. */
export type SilahYeri = [string, number, number, number, 1?];

/** Izgaradaki yerin gemideki karşılığı: bölüm, x (iskele +), z (burun +) ve boy; birimler geminin boyuna göre. */
export function silahYeri(x: number, y: number): { parca: GemiParca; x: number; z: number; boy: number } {
    const u = (x - 5) / 1.5, sol = x < 5;   // orta dört sütun: -1 sol, 1 sağ
    if (y >= 6.5) return x < 2.5 || x > 7.5 ? { parca: sol ? 'kanat_sol' : 'kanat_sag', x: sol ? 0.205 : -0.205, z: -0.075 - (y - 8.5) * 0.03, boy: 0.115 }
        : { parca: 'govde', x: -u * 0.082, z: -0.235 - (y - 8.5) * 0.055, boy: 0.105 };
    if (x < 2.5) return { parca: 'bicak', x: 0.135, z: 0.17 - (y - 2.5) * 0.05, boy: 0.095 };
    if (x > 7.5) return { parca: 'top', x: -0.092, z: 0.12 - (y - 2.5) * 0.03, boy: 0.095 };
    return { parca: 'cekirdek', x: -u * 0.024, z: 0.105 - y * 0.042, boy: 0.06 };
}

let dugumler: Map<string, THREE.Mesh[]> | null = null;
function dugum(tur: string): THREE.Mesh[] {
    if (!dugumler) {
        if (!modelLibrary.isModelCached(MODEL.silah.yol)) return [];
        dugumler = new Map();
        const kok = modelLibrary.createModelContainer({ path: MODEL.silah.yol }, () => new THREE.Group());
        kok.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { const ad = (/^(lazer|roket|mayin|yildirim|sok|dron)/.exec(m.name) ?? /^(lazer|roket|mayin|yildirim|sok|dron)/.exec(m.parent?.name ?? ''))?.[1]; if (ad) dugumler!.set(ad, [...(dugumler!.get(ad) ?? []), m]); } });
    }
    return dugumler.get(tur) ?? [];
}

const isin = new THREE.Raycaster(), asagi = new THREE.Vector3();
/** Silahları gemiye takar; liste değişmediyse hiçbir şey yapmaz. */
export function silahlariTak(rec: Gemi3DKaydi, l: readonly SilahYeri[] | undefined): void {
    const imza = JSON.stringify(l ?? []);
    if (rec.silahImza === imza) return;
    rec.silahImza = imza;
    if (rec.silahlar) { rec.govde.remove(rec.silahlar); rec.silahlar.traverse(o => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; m?.dispose(); }); }
    const g = rec.silahlar = new THREE.Group(), boy = MODEL.gemi_govde.boy;
    rec.silahNamlu.clear();
    rec.govde.updateWorldMatrix(true, true);
    for (const [tur, n, x, y, dev] of l ?? []) {
        const yer = silahYeri(x, y), parca = rec.parcalar.get(yer.parca), ag = dugum(tur);
        if (!parca || !ag.length) continue;
        const p = new THREE.Vector3(yer.x * boy, 0.4 * boy, yer.z * boy), W = yer.boy * boy * (dev ? 1.7 : 1);
        isin.set(rec.govde.localToWorld(p.clone()), asagi.set(0, -1, 0).transformDirection(rec.govde.matrixWorld));
        const vurdu = isin.intersectObject(parca, true)[0];
        p.y = vurdu ? rec.govde.worldToLocal(vurdu.point.clone()).y - W * 0.05 : 0.04 * boy;
        const s = new THREE.Group();
        for (const m of ag) {
            const k = (m.material as THREE.MeshStandardMaterial).clone(), q = new THREE.Mesh(m.geometry, k);
            if (k.name === 'isik') { k.color.setHex(0x000000); k.emissive.setHex(N_RENK[n]); k.emissiveIntensity = 2.6; }
            s.add(q);
        }
        s.position.copy(p);
        s.scale.setScalar(W);
        g.add(s);
        rec.silahNamlu.set(tur, new THREE.Vector3(p.x, p.y + W * 0.19, p.z + W * 0.5 + rec.govde.position.z));
    }
    rec.govde.add(g);
}
