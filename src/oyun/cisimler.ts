// Yıldız, asteroit kuşağı ve yörünge çizgileri — gök katmanında (gok.ts) çizilir. Gezegen ve aylar: gezegenCizim.ts.
//
// Yıldızın yüzeyi doku değil, piksel başına 3B gürültü: dikiş yok, ne kadar yaklaşırsan yaklaş keskin.

import * as THREE from 'three';
import type { Belt, Star } from '../../shared/oyun/sistem';
import { modelLibrary } from '../rendering/ModelLibrary';
import { DO_GEMI, doModel } from './do';

const rnd = (seed: number) => {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
};

// ---------------------------------------------------------------- GLSL

/** Doku gerektirmeyen 3B değer gürültüsü + fBm. */
const GURULTU = /* glsl */ `
float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
        mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x),
            mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
        mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x),
            mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm(vec3 p) {
    float a = 0.5, s = 0.0;
    for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; }
    return s;
}
`;

/** Yıldızın görsel boyu ve tacının kapladığı yarıçap (yıldız yarıçapı cinsinden). */
const YILDIZ_BUYUTME = 1.25, TAC = 3.4;

const YILDIZ_VS = /* glsl */ `
uniform float uR;
varying vec2 vP;
void main() {
    vP = position.xy * ${TAC.toFixed(1)};
    vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    mv.xy += vP * uR;
    gl_Position = projectionMatrix * mv;
}`;

/** Tek dörtgende küre: kaynayan tanecikler, lekeler, kenar kararması, ışın ışın taç. HDR tepe 3,2. */
const YILDIZ_FS = /* glsl */ `
uniform vec3 renk1, renk2;
uniform float zaman, uTohum;
varying vec2 vP;
${GURULTU}
void main() {
    float r = length(vP);
    float disk = 1.0 - smoothstep(1.0 - fwidth(r) * 1.5, 1.0, r);
    vec3 c = vec3(0.0);
    if (r < 1.0) {
        float mu = sqrt(max(0.0, 1.0 - r * r)), a = zaman * 0.012;
        vec3 n = vec3(vP.x * cos(a) - mu * sin(a), vP.y, vP.x * sin(a) + mu * cos(a));
        vec3 p = n * 5.0 + uTohum;
        vec3 w = vec3(fbm(p + zaman * 0.03), fbm(p.yzx + 5.2), fbm(p.zxy + 9.1));
        float iri = fbm(p * 1.6 + w * 2.4);
        float tane = noise(p * 8.0 + w * 4.0 + zaman * 0.15);
        float leke = smoothstep(0.56, 0.68, fbm(n * 2.2 + uTohum + 31.0));
        float isi = clamp(0.48 + (iri - 0.47) * 2.6 + (tane - 0.5) * 0.4, 0.0, 1.0) * (1.0 - 0.75 * leke);
        // Ton eşleme parlak rengi soldurur: soğuk yerler yıldızın renginden daha doygun başlar.
        vec3 koyu = pow(renk2, vec3(3.4)) * 0.55, orta = pow(renk2, vec3(2.0)) * 1.9;
        c = isi < 0.5 ? mix(koyu, orta, isi * 2.0) : mix(orta, renk1 * vec3(3.2, 2.9, 2.4), isi * 2.0 - 1.0);
        c *= 0.28 + 0.72 * pow(max(mu, 1e-4), 0.6);
    }
    float dis = max(0.0, r - 1.0);
    float isin = fbm(vec3(vP / max(r, 1e-3) * 2.6, dis * 0.7 - zaman * 0.02) + uTohum);
    float tac = (exp(-dis * 2.6) * 0.34 + exp(-dis * 15.0) * 0.9) * (0.35 + 1.3 * isin) * smoothstep(${TAC.toFixed(1)}, 1.4, r);
    gl_FragColor = vec4(c * disk + pow(renk2, vec3(1.6)) * tac * (1.0 - disk), disk);
}`;

// ---------------------------------------------------------------- malzemeler

/** Gök kamerasının bakış yönü (ana kamerayla aynı eğim). gok.ts de kullanır. */
export const GOK_ILERI = new THREE.Vector3(0, -1, -0.8).normalize();

let hale: THREE.Texture | null = null;
/** Işık halesi: merkezde dolu, kenarda sönen radyal gradyan (renk malzemeden). */
export function haleDokusu(): THREE.Texture {
    if (hale) return hale;
    const N = 256;
    const cv = document.createElement('canvas');
    cv.width = cv.height = N;
    const g = cv.getContext('2d')!;
    const grad = g.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.3, 'rgba(255,255,255,0.8)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.35)');
    grad.addColorStop(0.7, 'rgba(255,255,255,0.08)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, N, N);
    hale = new THREE.CanvasTexture(cv);
    hale.colorSpace = THREE.SRGBColorSpace;
    return hale;
}

function haleSprite(boy: number, renk: number, opak: number): THREE.Sprite {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
        map: haleDokusu(), color: renk, transparent: true, opacity: opak,
        blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    }));
    s.scale.set(boy, boy, 1);
    return s;
}

// ---------------------------------------------------------------- gövdeler

/**
 * Yıldız: kaynayan yüzey + ışık haleleri. Kara delik ayrı ele alınır. Sahne
 * ışığı ve ısı uyarı halkası oyun düzlemine ait — render.ts'te.
 */
export function buildStar(s: Star): THREE.Group {
    const g = new THREE.Group();
    g.name = 'star';

    if (s.kind === 'karadelik') {
        // Olay ufku: ışık geçirmeyen siyah küre + eğik yığılma diski.
        const ufuk = new THREE.Mesh(
            new THREE.SphereGeometry(s.radius, 36, 24),
            new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false }),
        );
        ufuk.name = 'kure';
        g.add(ufuk);
        g.add(haleSprite(s.radius * 7, 0x7a4ad0, 0.45));
        for (const [ic, dis, opak] of [[1.3, 2.4, 0.9], [2.2, 3.8, 0.4]] as const) {
            const disk = new THREE.Mesh(
                new THREE.RingGeometry(s.radius * ic, s.radius * dis, 128, 1),
                new THREE.MeshBasicMaterial({
                    color: s.kor, transparent: true, opacity: opak, side: THREE.DoubleSide,
                    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
                }),
            );
            disk.rotation.x = -Math.PI / 2 + 0.45;
            disk.name = 'disk';
            g.add(disk);
        }
        return g;
    }

    const kure = new THREE.Mesh(
        new THREE.PlaneGeometry(2, 2),
        new THREE.ShaderMaterial({
            uniforms: {
                uR: { value: s.radius * YILDIZ_BUYUTME },
                uTohum: { value: (s.radius * 7.919) % 40 },
                renk1: { value: new THREE.Color(s.kor) },
                renk2: { value: new THREE.Color(s.renk) },
                zaman: { value: 0 },
            },
            vertexShader: YILDIZ_VS,
            fragmentShader: YILDIZ_FS,
            transparent: true, depthTest: false, depthWrite: false,
            blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
        }),
    );
    kure.name = 'kure';
    kure.frustumCulled = false;
    g.add(kure);
    if (s.kind === 'notron') g.add(haleSprite(s.radius * 16, s.renk, 0.22));
    return g;
}

/** Asteroit kuşağı: gerçek dokulu DarkOrbit asteroitleri (InstancedMesh — siyah prosedürel toplar yok). */
export function buildBelt(b: Belt): THREE.Object3D {
    const yol = doModel(DO_GEMI.asteroit) ?? doModel(DO_GEMI.asteroitKucuk);
    if (!yol) return new THREE.Group();

    const raw = modelLibrary.createModelContainer({ path: yol }, () => new THREE.Group());
    raw.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(raw);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const longest = Math.max(size.x, size.y, size.z);
    const sc = longest > 1e-3 ? 2 / longest : 1;
    const norm = new THREE.Matrix4()
        .makeScale(sc, sc, sc)
        .multiply(new THREE.Matrix4().makeTranslation(-center.x, -center.y, -center.z));

    let geo: THREE.BufferGeometry | null = null;
    let mat: THREE.Material | null = null;
    raw.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (geo || !mesh.isMesh) return;
        geo = mesh.geometry.clone();
        geo.applyMatrix4(mesh.matrixWorld);
        geo.applyMatrix4(norm);
        const src = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        const std = (src as THREE.MeshStandardMaterial).isMeshStandardMaterial
            ? (src as THREE.MeshStandardMaterial) : null;
        // Gök sahnesinde ışık yok: dokuyu MeshBasicMaterial ile aydınlık ve net çiz
        mat = new THREE.MeshBasicMaterial({
            map: std?.map ?? null,
            color: 0xc8c0b4,
        });
    });
    if (!geo || !mat) return new THREE.Group();

    const N = 120;
    const im = new THREE.InstancedMesh(geo, mat, N);
    const r = rnd(b.tohum ^ 0x2a7b11);
    const m4 = new THREE.Matrix4(), v = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), e = new THREE.Euler();
    const c = new THREE.Color();
    for (let i = 0; i < N; i++) {
        const a = r() * Math.PI * 2;
        const rad = b.icR + r() * (b.disR - b.icR);
        v.set(Math.cos(a) * rad, (r() - 0.5) * 120, Math.sin(a) * rad);
        e.set(r() * 6.28, r() * 6.28, r() * 6.28);
        q.setFromEuler(e);
        const boy = 42 + r() * 95;
        s.set(boy * (0.75 + r() * 0.5), boy * (0.7 + r() * 0.5), boy * (0.75 + r() * 0.5));
        m4.compose(v, q, s);
        im.setMatrixAt(i, m4);
        c.setHSL(0.08 + r() * 0.04, 0.10, 0.62 + r() * 0.3);
        im.setColorAt(i, c);
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.frustumCulled = false;
    return im;
}

/** Yörünge çizgisi: gövdenin izlediği daire. Sistemi okunur kılar. */
/**
 * Aç/kapa çizgi katmanı (L tuşu): yörüngeler, menzil ve yağma halkaları.
 * Kameranın bu katmanı kapatılınca hepsi gizlenir. Çöküş çizgisi bu katmanda DEĞİL.
 */
export const CIZGI = 1;
export const cizgi = <T extends THREE.Object3D>(o: T): T => { o.layers.set(CIZGI); return o; };

export function orbitRing(radius: number, renk: number, opacity: number): THREE.Mesh {
    const w = Math.max(18, radius * 0.0012);
    const m = new THREE.Mesh(
        new THREE.RingGeometry(radius - w, radius + w, 200),
        new THREE.MeshBasicMaterial({
            color: renk, transparent: true, opacity, side: THREE.DoubleSide,
            depthWrite: false, toneMapped: false,
        })
    );
    m.rotation.x = -Math.PI / 2;
    return cizgi(m);
}
