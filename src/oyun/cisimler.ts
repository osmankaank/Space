// Yıldız ve gezegen görselleri — gök katmanında (gok.ts) çizilir.
//
// Yüzeyler DOKU DEĞİL, piksel başına gürültü gölgelendiricisi: gezegen artık
// ekranın iki-üç katı, 1024'lük bir tuval bile bulanık benekler gibi
// görünüyordu. Gürültü küre üstünde 3B örneklenir — dikiş yok, kutup büzüşmesi
// yok, ne kadar yaklaşırsan yaklaş keskin. Her tür kendi yüzeyini çizer:
// krater, lav çatlağı, kıta + akan bulut, türbülanslı gaz kuşağı.
//
// Işık sahne ışığından değil güneş yönünden (gok.ts her karede yazar):
// gök katmanındaki derinlik kademesi ışığı çarpıtmasın. Oyuncunun GLB
// modelleri de aynı ışığı alır (dokulu sürüm).

import * as THREE from 'three';
import type { Belt, Moon, Planet, Star } from '../../shared/oyun/sistem';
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

const GOVDE_VS = /* glsl */ `
varying vec3 vN;
varying vec3 vP;
varying vec2 vUv;
void main() {
    vUv = uv;
    vP = position;
    // Ölçek tekdüze, normalize yeterli.
    vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
}`;

/** Doku gerektirmeyen 3B değer gürültüsü + fBm + krater hücresi. */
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
// Krater: en yakın rastgele merkeze uzaklık. Çanak koyu, kenar açık.
float krater(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    float d = 1e9, rr = 0.0;
    for (int x = -1; x <= 1; x++)
    for (int y = -1; y <= 1; y++)
    for (int z = -1; z <= 1; z++) {
        vec3 g = vec3(float(x), float(y), float(z));
        vec3 o = vec3(hash(i + g), hash(i + g + 19.1), hash(i + g + 47.3));
        vec3 r = g + o - f;
        float dd = dot(r, r);
        if (dd < d) { d = dd; rr = hash(i + g + 83.7); }
    }
    d = sqrt(d);
    float R = 0.16 + rr * 0.28;
    float canak = 1.0 - smoothstep(0.0, R, d);
    float kenar = smoothstep(R * 0.72, R, d) * (1.0 - smoothstep(R, R * 1.3, d));
    return kenar * 0.45 - canak * 0.4;
}`;

/** Güneş, atmosfer kenarı ve okyanus parıltısı — iki gezegen malzemesi ortak. */
const ISIK = /* glsl */ `
uniform vec3 sunDir;
uniform vec3 sunColor;
uniform vec3 rimColor;
uniform vec3 viewDir;
uniform float ambient;
vec3 aydinlat(vec3 base, vec3 N, float deniz, vec3 isima) {
    float ndl = dot(N, sunDir);
    // Yumuşak alacakaranlık: sert terminatör yerine atmosferik geçiş.
    float gun = smoothstep(-0.18, 0.45, ndl);
    float kenar = pow(max(0.0001, 1.0 - clamp(dot(N, -viewDir), 0.0, 1.0)), 2.2);
    vec3 renk = base * (ambient + gun * sunColor);
    vec3 H = normalize(sunDir - viewDir + vec3(1e-5));
    renk += sunColor * pow(max(0.0001, dot(N, H)), 60.0) * deniz * 0.45 * gun;
    renk += rimColor * kenar * (0.12 + 0.88 * smoothstep(-0.35, 0.4, ndl));
    // Lav gece yarısında da yanar.
    renk += isima * (1.3 - gun * 0.5);
    return renk;
}`;

/** Prosedürel gezegen yüzeyi — tür başına ayrı çizim. */
const GEZEGEN_FS = /* glsl */ `
uniform int tur;
uniform vec3 renk1;
uniform vec3 renk2;
uniform vec3 ofs;
uniform float zaman;
varying vec3 vN;
varying vec3 vP;
${GURULTU}
${ISIK}
void main() {
    vec3 q = normalize(vP);
    vec3 p = q + ofs;
    vec3 base;
    float deniz = 0.0;
    vec3 isima = vec3(0.0);

    if (tur == 5) {                     // gaz devi: türbülanslı kuşaklar
        float warp = fbm(p * 2.2) - 0.5;
        float b = sin((q.y + warp * 0.2) * 24.0 + ofs.x);
        float ince = sin((q.y + warp * 0.09) * 73.0 + ofs.y) * 0.5 + 0.5;
        base = mix(renk2, renk1, b * 0.5 + 0.5);
        base *= 0.9 + ince * 0.22;
        vec3 merkez = normalize(vec3(cos(ofs.z), -0.32, sin(ofs.z)));
        float d = distance(q, merkez) + (fbm(p * 9.0) - 0.5) * 0.05;
        base = mix(base, vec3(0.75, 0.32, 0.18), (1.0 - smoothstep(0.07, 0.17, d)) * 0.75);
    } else if (tur == 4) {              // okyanus: kıta, kutup, akan bulut
        float h = fbm(p * 1.6);
        float kara = smoothstep(0.52, 0.56, h);
        vec3 su = mix(renk2, renk1, smoothstep(0.28, 0.52, h));
        vec3 karaRenk = mix(vec3(0.10, 0.20, 0.06), vec3(0.30, 0.22, 0.12), fbm(p * 5.0));
        base = mix(su, karaRenk, kara);
        deniz = 1.0 - kara;
        float kutup = smoothstep(0.78, 0.9, abs(q.y) + (fbm(p * 4.0) - 0.5) * 0.15);
        base = mix(base, vec3(0.85, 0.9, 0.95), kutup);
        deniz *= 1.0 - kutup;
        float bulut = smoothstep(0.52, 0.78, fbm(p * 3.0 + vec3(zaman * 0.012, 0.0, zaman * 0.004)));
        base = mix(base, vec3(0.95), bulut * 0.85);
        deniz *= 1.0 - bulut;
    } else if (tur == 3) {              // buzul: pürüzsüz buz, derin çatlaklar
        base = mix(renk2, renk1, smoothstep(0.3, 0.7, fbm(p * 2.0)));
        float catlak = pow(max(0.0001, 1.0 - abs(noise(p * 7.0) * 2.0 - 1.0)), 14.0);
        catlak += pow(max(0.0001, 1.0 - abs(noise(p * 17.0) * 2.0 - 1.0)), 20.0) * 0.5;
        base = mix(base, renk2 * 0.55, clamp(catlak, 0.0, 1.0) * 0.6);
        deniz = 0.35;
    } else if (tur == 2) {              // volkanik: bazalt, yanan lav damarları
        base = mix(renk2, renk1, smoothstep(0.35, 0.7, fbm(p * 2.5)));
        float lav = pow(max(0.0001, 1.0 - abs(noise(p * 4.0) * 2.0 - 1.0)), 16.0);
        lav += pow(max(0.0001, 1.0 - abs(noise(p * 11.0) * 2.0 - 1.0)), 24.0) * 0.6;
        lav *= smoothstep(0.38, 0.58, fbm(p * 1.5 + 3.0));
        base = mix(base, vec3(0.9, 0.3, 0.05), clamp(lav, 0.0, 1.0) * 0.6);
        isima = vec3(1.0, 0.35, 0.05) * clamp(lav, 0.0, 1.0) * 1.4;
    } else {                            // kayalık (0) / çorak (1): krater alanı
        base = mix(renk2, renk1, smoothstep(0.3, 0.72, fbm(p * 2.2)));
        if (tur == 1) {
            float kumul = sin(p.x * 38.0 + fbm(p * 6.0) * 10.0) * 0.5 + 0.5;
            base = mix(base, renk1 * 1.12, kumul * 0.22);
        }
        float k = krater(p * 5.0) + krater(p * 13.0) * 0.55;
        base *= 1.0 + k * 0.55;
    }
    // İnce taneli detay: en yakın zoomda da yüzey düz boya gibi kalmasın.
    base *= 0.88 + 0.24 * noise(p * 70.0);

    gl_FragColor = vec4(aydinlat(base, normalize(vN), deniz, isima), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}`;

/** Oyuncunun GLB modeli: kendi dokusu + oyunun ışığı. */
const DOKULU_FS = /* glsl */ `
uniform sampler2D map;
uniform float hasMap;
uniform vec3 color;
varying vec3 vN;
varying vec2 vUv;
${ISIK}
void main() {
    vec3 base = color;
    if (hasMap > 0.5) base *= texture2D(map, vUv).rgb;
    gl_FragColor = vec4(aydinlat(base, normalize(vN), 0.0, vec3(0.0)), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}`;

/** Yıldız yüzeyi: kaynayan granülasyon + kenar kararması; ışıktan bağımsız. */
const YILDIZ_FS = /* glsl */ `
uniform vec3 renk1;
uniform vec3 renk2;
uniform vec3 ofs;
uniform vec3 viewDir;
uniform float zaman;
varying vec3 vN;
varying vec3 vP;
${GURULTU}
void main() {
    vec3 p = normalize(vP) * 5.0 + ofs;
    float g = fbm(p + vec3(0.0, zaman * 0.03, 0.0));
    float g2 = fbm(p * 3.0 - vec3(zaman * 0.05));
    vec3 c = mix(renk2, renk1, smoothstep(0.3, 0.75, g));
    c *= 0.8 + 0.45 * g2;
    // Kenar kararması: düz bir daire değil, parlayan bir küre.
    float f = clamp(dot(normalize(vN + vec3(1e-5)), -viewDir), 0.0, 1.0);
    c *= (0.45 + 0.9 * pow(max(0.0001, f), 0.5)) * 1.45;
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
}`;

// ---------------------------------------------------------------- malzemeler

/** Gök kamerasının bakış yönü (ana kamerayla aynı eğim). gok.ts de kullanır. */
export const GOK_ILERI = new THREE.Vector3(0, -1, -0.8).normalize();

const TUR: Record<Planet['kind'], number> = {
    kayalik: 0, corak: 1, volkanik: 2, buzul: 3, okyanus: 4, gaz: 5,
};

/** Atmosfer kenar rengi — gezegen türüne göre. */
const KENAR: Record<Planet['kind'], number> = {
    kayalik: 0x3a3328, corak: 0x4a3322, volkanik: 0x5a2010,
    buzul: 0x6f9fd0, okyanus: 0x4f8fff, gaz: 0x9a7a50,
};

/** GLB gezegen modelinin kenar rengi. */
export const kenarRengi = (kind: Planet['kind']) => KENAR[kind] ?? 0x445566;

const isikUniformlari = (kenar: number, gunes: number) => ({
    sunDir: { value: new THREE.Vector3(1, 0, 0) },
    sunColor: { value: new THREE.Color(gunes).multiplyScalar(0.95) },
    rimColor: { value: new THREE.Color(kenar) },
    viewDir: { value: GOK_ILERI.clone() },
    ambient: { value: 0.05 },
});

const ofset = (tohum: number) => {
    const r = rnd(tohum);
    return new THREE.Vector3(r() * 40, r() * 40, r() * 40);
};

/** Prosedürel gezegen. `sunDir` ve `zaman` her karede gok.ts'ten yazılır. */
function gezegenYuzeyi(p: Planet, gunes: number): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
        uniforms: {
            ...isikUniformlari(KENAR[p.kind], gunes),
            tur: { value: TUR[p.kind] },
            renk1: { value: new THREE.Color(p.renk) },
            renk2: { value: new THREE.Color(p.renk2) },
            ofs: { value: ofset(p.tohum) },
            zaman: { value: 0 },
        },
        vertexShader: GOVDE_VS,
        fragmentShader: GEZEGEN_FS,
    });
}

/** Oyuncunun GLB modeli için: kendi dokusu, oyunun güneşi ve atmosferi. */
export function gezegenMalzemesi(
    map: THREE.Texture | null, renk: number, kenar: number, gunes: number,
): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
        uniforms: {
            ...isikUniformlari(kenar, gunes),
            map: { value: map },
            hasMap: { value: map ? 1 : 0 },
            color: { value: new THREE.Color(renk) },
        },
        vertexShader: GOVDE_VS,
        fragmentShader: DOKULU_FS,
    });
}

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

/** Halka: yatay, delikli disk. */
function planetRing(inner: number, outer: number, renk: number, tohum: number): THREE.Mesh {
    const W = 512;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = 8;
    const g = cv.getContext('2d')!;
    const r = rnd(tohum ^ 0x9e3779b9);
    g.clearRect(0, 0, W, 8);
    for (let x = 0; x < W; x++) {
        const a = r() < 0.14 ? 0 : 0.15 + r() * 0.5;
        g.fillStyle = `rgba(${(renk >> 16) & 255},${(renk >> 8) & 255},${renk & 255},${a})`;
        g.fillRect(x, 0, 1, 8);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;

    const geo = new THREE.RingGeometry(inner, outer, 160, 1);
    // RingGeometry'nin UV'si radyal değil; halkanın deseni yarıçap boyunca aksın.
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const t = (v.length() - inner) / (outer - inner);
        uv.setXY(i, t, 0.5);
    }
    uv.needsUpdate = true;

    // Halka ışık kaynağı değil: tone mapping'e dahil, sönük renk. toneMapped
    // kapalıyken gaz devini yıldız gibi parlatıyordu.
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
        map: tex, color: 0x9a9a9a, transparent: true, side: THREE.DoubleSide, depthWrite: false, opacity: 0.8,
    }));
    m.rotation.x = -Math.PI / 2;
    return m;
}

export function buildPlanet(p: Planet, gunes: number): THREE.Group {
    const g = new THREE.Group();
    g.name = `planet_${p.id}`;

    const kure = new THREE.Mesh(new THREE.SphereGeometry(p.radius, 48, 36), gezegenYuzeyi(p, gunes));
    kure.rotation.z = 0.15 + (p.tohum % 100) / 400;   // eksen eğikliği
    kure.name = 'kure';
    g.add(kure);

    if (p.halka > 0) {
        const halka = planetRing(p.radius * 1.35, p.radius * p.halka, p.renk, p.tohum);
        halka.name = 'halka';
        // Hafif eğik: tam yatay halka yukarıdan bakınca yassı bir disk gibi kalıyor.
        halka.rotation.x = -Math.PI / 2 + 0.28;
        g.add(halka);
    }
    return g;
}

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
        new THREE.SphereGeometry(s.radius, 48, 32),
        new THREE.ShaderMaterial({
            uniforms: {
                renk1: { value: new THREE.Color(s.kor) },
                renk2: { value: new THREE.Color(s.renk) },
                ofs: { value: ofset(s.radius * 7919) },
                viewDir: { value: GOK_ILERI.clone() },
                zaman: { value: 0 },
            },
            vertexShader: GOVDE_VS,
            fragmentShader: YILDIZ_FS,
            toneMapped: false,
        }),
    );
    kure.name = 'kure';
    g.add(kure);
    // Hale: çekirdeğin hemen dışı yoğun, uzağı sönük bir pus.
    // Dış pus sönük tutuldu: tüm ekranı kahverengiye boyuyordu.
    g.add(haleSprite(s.radius * 3.2, s.renk, 0.95));
    g.add(haleSprite(s.radius * 5.5, s.renk, 0.13));
    if (s.kind === 'notron') g.add(haleSprite(s.radius * 16, s.renk, 0.22));
    return g;
}

/** Ay: gezegenle aynı prosedürel yüzey gölgelendiricisi (iyon ayı parlak camgöbeği kenarlı). */
export function buildMoon(m: Moon, gunes: number): THREE.Group {
    const g = new THREE.Group();
    g.name = `moon_${m.id}`;
    const kindMap: Record<Moon['kind'], Planet['kind']> = {
        kayalik: 'kayalik', buzul: 'buzul', volkanik: 'volkanik', iyon: 'okyanus',
    };
    const sahte: Planet = {
        id: m.id, ad: m.ad, kind: kindMap[m.kind], radius: m.radius,
        exR: m.exR, kutleR: m.kutleR, localR: m.localR, dropR: m.dropR,
        renk: m.renk, renk2: m.renk2, halka: 0, tohum: m.tohum, orbit: m.orbit, pos: m.pos, moons: [],
    };
    const mat = gezegenYuzeyi(sahte, gunes);
    if (m.kind === 'iyon') (mat.uniforms.rimColor.value as THREE.Color).setHex(0x4ff0ff);
    const kure = new THREE.Mesh(new THREE.SphereGeometry(m.radius, 28, 20), mat);
    kure.name = 'kure';
    g.add(kure);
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
