// Küçük çizim yardımcısı: ölçekleme.

import * as THREE from 'three';

/** Modeli en uzun kenarı `target` olacak şekilde ölçekler. */
export function fitTo(g: THREE.Group, target: number): THREE.Group {
    const size = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
    const longest = Math.max(size.x, size.y, size.z);
    if (longest > 1e-3) g.scale.setScalar(target / longest);
    return g;
}
