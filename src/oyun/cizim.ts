// Küçük çizim yardımcıları: motor alevi, renk basma, kutu, ölçekleme, halka, lazer dokusu.

import * as THREE from 'three';

/**
 * Motor alevi. Eskisi EffectsManager'ın dünya uzayındaki 25 noktalı çizgisiydi;
 * gemiden kopuk uzun bir ip gibi görünüyordu. Bu, gemiye çocuk olarak bağlı,
 * egzozun tam ucunda duran, hıza göre uzayıp kısalan katmanlı bir alev.
 */
export function engineFlame(len: number, radius: number, color: number, core: number, agir = false): THREE.Group {
    const g = new THREE.Group();
    // Ağır varyant (Kovan): dört katman + ağızda parlama. Avcının ince
    // iğnesinden farklı, kısa ve kütleli bir kapital gemi koru gibi durur.
    const kat = agir
        ? [
            { r: radius * 1.18, l: len, c: color, o: 0.14 },
            { r: radius * 0.82, l: len * 0.70, c: color, o: 0.26 },
            { r: radius * 0.52, l: len * 0.44, c: color, o: 0.44 },
            { r: radius * 0.27, l: len * 0.24, c: core, o: 0.95 },
        ]
        : [
            { r: radius, l: len, c: color, o: 0.28 },
            { r: radius * 0.62, l: len * 0.72, c: color, o: 0.4 },
            { r: radius * 0.34, l: len * 0.45, c: core, o: 0.9 },
        ];
    for (const k of kat) {
        const cone = new THREE.Mesh(
            new THREE.ConeGeometry(k.r, k.l, 14, 1, true),
            new THREE.MeshBasicMaterial({
                color: k.c, transparent: true, opacity: k.o, toneMapped: false,
                blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
            })
        );
        // Koni ucu geriye baksın (yerel -Z).
        cone.rotation.x = -Math.PI / 2;
        cone.position.z = -k.l / 2;
        g.add(cone);
    }

    if (agir) {
        // Nozul ağzındaki kor — her açıdan okunsun diye küre.
        const agiz = new THREE.Mesh(
            new THREE.SphereGeometry(radius * 0.72, 12, 10),
            new THREE.MeshBasicMaterial({
                color: core, transparent: true, opacity: 0.55, toneMapped: false,
                blending: THREE.AdditiveBlending, depthWrite: false,
            })
        );
        agiz.position.z = -radius * 0.15;
        g.add(agiz);
    }
    return g;
}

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

export function ring(r: number, thickness: number, color: number, opacity = 0.55): THREE.Mesh {
    const m = new THREE.Mesh(
        new THREE.RingGeometry(r - thickness, r, 96),
        // toneMapped:false — halkalar arayüz öğesi, ACES onları soldurmasın.
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })
    );
    m.rotation.x = -Math.PI / 2;
    return m;
}

const isinDokulari = new Map<number, THREE.Texture>();
/**
 * DarkOrbit lazeri: beyaz sıcak çekirdek, renkli parıltı; baş parlak, kuyruk
 * sönük. Silindir yerine yere yatık düz bir kart — üstten bakan kamerada
 * gerçek bir ışık çizgisi gibi okunuyor, silindir ise gri bir çubuk gibiydi.
 */
export function isinDokusu(renk: number): THREE.Texture {
    let t = isinDokulari.get(renk);
    if (t) return t;
    const W = 32, H = 128;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const g = cv.getContext('2d')!;
    const img = g.createImageData(W, H);
    const c = new THREE.Color(renk);
    for (let y = 0; y < H; y++) {
        // v: 0 kuyruk → 1 baş. Kuyruk uzun söner, baş yuvarlak biter.
        const v = 1 - y / (H - 1);
        const boy = Math.pow(v, 1.4) * Math.min(1, (1 - v) / 0.08);
        for (let x = 0; x < W; x++) {
            const u = (x + 0.5) / W * 2 - 1;
            const cekirdek = Math.exp(-(u * u) / 0.012);
            const parilti = Math.exp(-(u * u) / 0.16);
            const a = Math.min(1, cekirdek + parilti * 0.75) * boy;
            const i = (y * W + x) * 4;
            img.data[i] = Math.round(255 * (c.r + (1 - c.r) * cekirdek));
            img.data[i + 1] = Math.round(255 * (c.g + (1 - c.g) * cekirdek));
            img.data[i + 2] = Math.round(255 * (c.b + (1 - c.b) * cekirdek));
            img.data[i + 3] = Math.round(255 * a);
        }
    }
    g.putImageData(img, 0, 0);
    t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    isinDokulari.set(renk, t);
    return t;
}
