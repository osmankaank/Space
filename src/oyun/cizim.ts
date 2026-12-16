// Küçük çizim yardımcıları: renk basma, kutu, ölçekleme.

import * as THREE from 'three';

/**
 * GLB'nin kendi malzemesi koyu ve ince; 45°'den bakınca avcı boşlukta kayboluyor.
 * Gövdeye hafif bir emissive renk basıyoruz — kendi gemin yeşil, mürettebat mavi.
 */
export function tint(g: THREE.Group, color: number, strength: number): THREE.Group {
    g.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
        if (!m || !('emissive' in m)) return;
        const clone = m.clone();
        clone.emissive = new THREE.Color(color);
        clone.emissiveIntensity = strength;
        (o as THREE.Mesh).material = clone;
    });
    return g;
}

export function box(w: number, h: number, d: number, color: number): THREE.Group {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshStandardMaterial({ color, metalness: 0.7, roughness: 0.4 })
    ));
    return g;
}

/** Modeli en uzun kenarı `target` olacak şekilde ölçekler. */
export function fitTo(g: THREE.Group, target: number): THREE.Group {
    const size = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
    const longest = Math.max(size.x, size.y, size.z);
    if (longest > 1e-3) g.scale.setScalar(target / longest);
    return g;
}
