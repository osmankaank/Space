// Kalkanlar tek gölgelendiricide: gemiyi saran kabuk (yalnız vurulunca belirir), Kalkanlı ve Yansıtıcı'nın ön yayı,
// Burç'un kubbesi ve kalkan bitince parçalanan örgü. Duruşta neredeyse görünmez; ışık darbenin geldiği yerde toplanır.

import * as THREE from 'three';

const TUR = { kabuk: 0, yay: 1, kubbe: 2, kirik: 3, orgu: 4 } as const;
const DARBE_SURE = 0.35, KIRILMA_SURE = 0.5, DARBE_YUVA = 4;

const VS = /* glsl */ `
uniform float uTur, uK;
varying vec3 vYer, vGoz, vNorm;
void main() {
    vYer = normalize(position);
    vec4 mv = modelViewMatrix * vec4(position * (uTur > 2.5 && uTur < 3.5 ? 1.0 + uK * 0.45 : 1.0), 1.0);
    vGoz = -mv.xyz;
    vNorm = normalMatrix * normal;
    gl_Position = projectionMatrix * mv;
}`;

const FS = /* glsl */ `
precision highp float;
uniform float uTur, uK, uT, uAci, uSik;
uniform vec3 uRenk;
uniform vec4 uDarbe[${DARBE_YUVA}];      // xyz yerel yön, w yaş (sn); süresi geçen görünmez
varying vec3 vYer, vGoz, vNorm;
float h21(vec2 p) { p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
/** Altıgen örgü: x hücre kenarına uzaklık (0 kenar), y hücrenin rastgelesi. */
vec2 petek(vec2 p) {
    const vec2 s = vec2(1.0, 1.7320508);
    vec4 hc = floor(vec4(p, p - vec2(0.5, 1.0)) / s.xyxy) + 0.5;
    vec4 h = vec4(p - hc.xy * s, p - (hc.zw + 0.5) * s);
    vec4 q = dot(h.xy, h.xy) < dot(h.zw, h.zw) ? vec4(h.xy, hc.xy) : vec4(h.zw, hc.zw + 0.5);
    vec2 a = abs(q.xy);
    return vec2(0.5 - max(dot(a, s * 0.5), a.x), h21(q.zw));
}
void main() {
    vec3 n = normalize(vYer), a = abs(n);
    vec2 p = a.y > max(a.x, a.z) ? n.xz / a.y : a.x > a.z ? n.zy / a.x : n.xy / a.z;
    vec2 h = petek(p * uSik);
    float ag = smoothstep(0.075, 0.015, h.x);
    float kenar = pow(max(1e-4, 1.0 - abs(dot(normalize(vNorm), normalize(vGoz)))), 2.6);

    float vurus = 0.0, halka = 0.0;
    for (int i = 0; i < ${DARBE_YUVA}; i++) {
        float k = uDarbe[i].w / ${DARBE_SURE.toFixed(2)};
        if (k >= 1.0) continue;
        float g = acos(clamp(dot(n, uDarbe[i].xyz), -1.0, 1.0)), e = g - k * 1.5;
        vurus += exp(-g * g * 7.0) * (1.0 - k) * (1.0 - k);
        halka += exp(-e * e * 60.0) * (1.0 - k);
    }
    float c = ag * (vurus * 1.5 + halka * 0.9) + vurus * 0.45 + halka * 0.16;

    if (uTur > 0.5 && uTur < 1.5) {                     // ön yay
        float yan = abs(atan(n.x, n.z)), mas = smoothstep(uAci, uAci - 0.14, yan) * smoothstep(0.62, 0.30, a.y);
        float tarama = exp(-abs(fract(yan * 0.5 - uT * 0.28) - 0.5) * 16.0);
        c += mas * (0.05 + kenar * 0.30 + ag * (0.16 + 0.35 * tarama) + 0.55 * exp(-abs(yan - uAci + 0.10) * 30.0));
    } else if (uTur > 1.5 && uTur < 2.5) {              // kubbe: aşağıdan yukarı kapanır
        float acik = smoothstep(1.0, 0.0, (n.y - (uK * 1.3 - 0.15)) * 6.0) * step(-0.05, n.y);
        c += acik * (kenar * 0.30 + ag * (0.04 + 0.12 * step(0.82, fract(h.y + uT * 0.22))) + 0.006 + 0.24 * exp(-abs(n.y) * 26.0));
        c += exp(-abs(n.y - (uK * 1.3 - 0.15)) * 22.0) * step(uK, 0.995) * 0.6;
    } else if (uTur > 3.5) {                            // Kabuklu'nun örgüsü: kabuk azaldıkça hücreler düşer
        c += step(h.y, uK + 0.02) * (ag * 0.55 + 0.05) + kenar * 0.35;
    } else if (uTur > 2.5) {                            // kırılma: hücreler sırayla söner
        float sag = step(uK * 1.15, h.y);
        c = sag * (ag * 1.3 * (1.0 - uK) + 0.20 * exp(-uK * 7.0)) + exp(-uK * 12.0) * 0.6 * kenar;
    }
    gl_FragColor = vec4(uRenk * c, 1.0);
}`;

const KURE = new THREE.SphereGeometry(1, 48, 32);

interface Kalkan { mesh: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>; darbeler: THREE.Vector4[]; tur: number; hedef: number; sira: number }

export class KalkanVfx {
    private kalkanlar = new Map<THREE.Object3D, Kalkan>();
    private kiriklar = new Set<Kalkan>();

    /** Önü kapatan kalkan yayı: Kalkanlı, Yansıtıcı. */
    yay(ust: THREE.Object3D, yariAci: number, r: number, renk: number): void {
        this.kalkanlar.set(ust, this.kur(ust, TUR.yay, r, renk, 5, yariAci));
    }

    /** Burç'un kubbesi; kapanınca ve açılınca yarım saniyede yürür. */
    kubbe(ust: THREE.Object3D, r: number, acik: boolean): void {
        let k = this.kalkanlar.get(ust);
        if (k?.tur !== TUR.kubbe) {
            if (!acik) return;
            if (k) this.sok(k);
            this.kalkanlar.set(ust, k = this.kur(ust, TUR.kubbe, r, 0xffd26a, 9));
        }
        k.hedef = acik ? 1 : 0;
    }

    /** Vuruşun geldiği dünya yönünde (rad) dalga. */
    darbe(ust: THREE.Object3D, yon: number, r: number): void {
        let k = this.kalkanlar.get(ust);
        if (!k) this.kalkanlar.set(ust, k = this.kur(ust, TUR.kabuk, r, 0x6fd8ff, 4));
        const a = yon - ust.rotation.y, d = k.darbeler;
        // Salvo iki ışınla gelir: 60 ms içindeki ikinci vuruş yeni dalga açmaz, beyaza yığılmaz.
        if (d.some(v => v.w < 0.06)) return;
        d[k.sira++ % DARBE_YUVA].set(Math.sin(a) * 0.95, 0.31, Math.cos(a) * 0.95, 0);
    }

    /** Kabuklu: kabuk durdukça görünen örgü (`oran` 0-1); bitince kırılır. */
    orgu(ust: THREE.Object3D, r: number, oran: number): void {
        let k = this.kalkanlar.get(ust);
        if (!k) {
            if (oran <= 0) return;
            this.kalkanlar.set(ust, k = this.kur(ust, TUR.orgu, r, 0xbfe4ff, 4));
        }
        const u = k.mesh.material.uniforms.uK;
        if (oran <= 0 && u.value > 0) this.kirilma(ust, r);
        u.value = oran;
        k.mesh.visible = oran > 0;
    }

    kirilma(ust: THREE.Object3D, r: number): void {
        this.kiriklar.add(this.kur(ust, TUR.kirik, r, 0x8fe0ff, 4));
    }

    guncelle(dt: number, t: number): void {
        for (const [ust, k] of this.kalkanlar) {
            for (const d of k.darbeler) d.w += dt;
            const u = k.mesh.material.uniforms;
            u.uT.value = t % 3600;
            if (k.tur === TUR.kubbe) {
                u.uK.value += Math.sign(k.hedef - u.uK.value) * Math.min(Math.abs(k.hedef - u.uK.value), dt * 2);
                k.mesh.visible = u.uK.value > 0;
            } else if (k.tur === TUR.kabuk) k.mesh.visible = k.darbeler.some(d => d.w < DARBE_SURE);
            if (!ust.parent) { this.sok(k); this.kalkanlar.delete(ust); }
        }
        for (const k of this.kiriklar) {
            const u = k.mesh.material.uniforms;
            if ((u.uK.value += dt / KIRILMA_SURE) < 1) continue;
            this.sok(k);
            this.kiriklar.delete(k);
        }
    }

    private sok(k: Kalkan): void {
        k.mesh.removeFromParent();
        k.mesh.material.dispose();
    }

    private kur(ust: THREE.Object3D, tur: number, r: number, renk: number, siklik: number, aci = 0): Kalkan {
        const darbeler = Array.from({ length: DARBE_YUVA }, () => new THREE.Vector4(0, 0, 1, 99));
        const mesh = new THREE.Mesh(KURE, new THREE.ShaderMaterial({
            vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
            uniforms: {
                uTur: { value: tur }, uK: { value: 0 }, uT: { value: 0 }, uAci: { value: aci }, uSik: { value: siklik },
                uRenk: { value: new THREE.Color(renk) }, uDarbe: { value: darbeler },
            },
        }));
        mesh.scale.setScalar(r / (ust.scale.x || 1));
        mesh.renderOrder = 10;
        mesh.frustumCulled = false;
        ust.add(mesh);
        return { mesh, darbeler, tur, hedef: 0, sira: 0 };
    }
}
