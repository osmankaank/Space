// Gezegen ve ay: tek dörtgenli küre (ışınla hesaplanır, örgü yok) + Blender'da pişmiş yüzey + atmosfer + halka.
// Yüzey dokuları tools/gezegen_pisir.py üretir; atmosfer ve halka hesabı burada, kendi yazımımız.
// Gök katmanında (gok.ts) derinlik sınaması olmadan, uzaktan yakına `renderOrder` ile çizilir.

import * as THREE from 'three';
import type { Moon, Planet, Star, V2 } from '../../shared/oyun/sistem';
import { GOK_ILERI } from './cisimler';

/** Görsel yarıçap = radius × bu. Simülasyon yarıçapları değişmez. */
export const GEZEGEN_BUYUTME = 2.2;

const KAMERAYA = GOK_ILERI.clone().negate();

/** Gövdenin kameraya bakan yüzünün aydınlık payı (0 tam gece, 1 dolunay). */
export const aydinlikPay = (gunes: THREE.Vector3): number => (1 + gunes.dot(KAMERAYA)) / 2;

/**
 * Gövdeden güneşe yön. Yatayı yıldızın gerçek yönü; dikeyi görsel karar: güneş oyun düzleminin altına
 * iner ki yukarıdan bakınca hilal görünsün, ama gövde hiçbir yönde karanlığa gömülmesin (pay ≥ 0,25).
 */
export function gunesYonu(govde: V2, yildiz: V2, out = new THREE.Vector3()): THREE.Vector3 {
    const dx = yildiz.x - govde.x, dz = yildiz.z - govde.z, l = Math.hypot(dx, dz);
    const x = l > 1e-6 ? dx / l : 1, z = l > 1e-6 ? dz / l : 0;
    for (let y = -0.55; y < 0.625; y += 0.05) {
        out.set(x, y, z).normalize();
        if (aydinlikPay(out) >= 0.25) break;
    }
    return out;
}

// ---------------------------------------------------------------- gölgelendirici

const VS = /* glsl */ `
uniform float uR, uAcik;
varying vec2 vP;
void main() {
    vP = position.xy * uAcik;
    vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    mv.xy += vP * uR;
    gl_Position = projectionMatrix * mv;
}`;

const FS = /* glsl */ `
precision highp float;
varying vec2 vP;
uniform sampler2D tRenk, tVeri, tEk;
uniform mat3 uBakis;          // gök kamerasının eksenleri: sağ, yukarı, kameraya
uniform mat3 uDon;            // dünya → gövde (eksen eğikliği + kendi dönüşü)
uniform vec3 uGunes, uGunesRenk, uAtmos, uMie, uEksen, uHalkaRenk;
uniform vec2 uHalka;          // iç ve dış yarıçap; dış 0 ise halka yok
uniform float uKabuk, uYog, uKabartma, uDeniz, uEk, uZaman, uTohum;

vec3 ornek(sampler2D t, vec2 uv, vec2 gx, vec2 gy) { return textureGrad(t, uv, gx, gy).rgb; }

float h11(float p) { p = fract(p * 0.1031); p *= p + 33.33; return fract(p * (p + p)); }
float g1(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h11(i), h11(i + 1.0), f); }

/** Halkanın yoğunluğu: geniş kuşaklar, ince çizgiler ve bir boşluk. */
float halkaYog(float r) {
    float t = (r - uHalka.x) / (uHalka.y - uHalka.x);
    if (t <= 0.0 || t >= 1.0) return 0.0;
    float genis = g1(t * 9.0 + uTohum), ince = g1(t * 130.0 + uTohum * 3.1) * 0.65 + g1(t * 370.0) * 0.35;
    float bosluk = 1.0 - smoothstep(0.585, 0.60, t) * (1.0 - smoothstep(0.645, 0.66, t));
    return (0.25 + 0.75 * genis) * (0.35 + 0.65 * ince) * bosluk * smoothstep(0.0, 0.03, t) * (1.0 - smoothstep(0.95, 1.0, t));
}

void main() {
    float b2 = dot(vP, vP), b = sqrt(b2);
    vec3 V = uBakis[2];
    float kalin = fwidth(b) * 1.2;
    float disk = 1.0 - smoothstep(1.0 - kalin, 1.0, b);
    float z = sqrt(max(0.0, 1.0 - b2));
    vec3 yuzey = vec3(0.0);

    if (b < 1.0) {
        vec3 N = normalize(uBakis * vec3(vP, z));
        vec3 q = uDon * N;
        vec2 uv = vec2(atan(q.z, -q.x) * 0.15915494 + 0.5, asin(clamp(q.y, -1.0, 1.0)) * 0.31830989 + 0.5);
        // Boylamın başa sardığı yerde türev patlar: kaydırılmış koordinatın türeviyle değiştirilir.
        vec2 uvB = vec2(fract(uv.x + 0.5), uv.y);
        vec2 gx = dFdx(uv), gy = dFdy(uv), bx = dFdx(uvB), by = dFdy(uvB);
        if (abs(gx.x) > abs(bx.x)) gx = bx;
        if (abs(gy.x) > abs(by.x)) gy = by;

        vec3 alb = ornek(tRenk, uv, gx, gy);
        vec3 veri = ornek(tVeri, uv, gx, gy);
        vec2 nt = veri.xy * 2.0 - 1.0;
        vec3 Tq = normalize(vec3(q.z, 0.0, -q.x) + 1e-5), Bq = cross(q, Tq);
        vec3 Np = normalize(transpose(uDon) * normalize(q + (Tq * -nt.x + Bq * nt.y) * uKabartma));
        float g0 = dot(N, uGunes);
        float gun = max(0.0, dot(Np, uGunes)) * smoothstep(-0.06, 0.16, g0);

        float bulut = 0.0;
        if (uEk > 0.5 && uEk < 1.5) {
            vec2 kay = vec2(uZaman * 0.0004, 0.0);
            bulut = ornek(tEk, uv + kay, gx, gy).r;
            float golge = ornek(tEk, uv + kay + vec2(0.004, 0.002), gx, gy).r;
            alb = mix(alb * (1.0 - golge * 0.45), vec3(0.86, 0.89, 0.93), bulut);
        }
        // Halkanın gezegene düşen gölgesi
        if (uHalka.y > 0.0) {
            float payda = dot(uGunes, uEksen);
            float t = abs(payda) > 1e-4 ? -dot(N, uEksen) / payda : -1.0;
            if (t > 0.0) gun *= 1.0 - 0.65 * halkaYog(length(N + uGunes * t));
        }
        yuzey = alb * gun * uGunesRenk;

        vec3 H = normalize(uGunes + V);
        float parilti = pow(max(1e-4, dot(Np, H)), mix(220.0, 18.0, veri.z)) * (1.0 - veri.z) * uDeniz * (1.0 - bulut);
        yuzey += uGunesRenk * parilti * 2.6 * smoothstep(0.0, 0.1, g0);
        yuzey += alb * 0.006;                                // gece: zifiri değil, bulutsu kadar
        if (uEk > 1.5) {
            float lav = ornek(tEk, uv, gx, gy).r;
            yuzey += vec3(1.2, 0.32, 0.05) * lav * lav * (2.6 + 0.5 * sin(uZaman * 0.6 + q.x * 9.0));
        }
    }

    // Atmosfer: kabuktan geçen ışın boyunca 10 örnekli tek saçılma
    float Ra = 1.0 + uKabuk;
    vec3 atm = vec3(0.0);
    float ort = 0.0;
    if (b < Ra) {
        float zU = sqrt(max(0.0, Ra * Ra - b2));
        float zA = b < 1.0 ? z : -zU;
        float dz = (zU - zA) / 10.0;
        float cosT = dot(V, uGunes);
        const float G = 0.74;
        float mie = (1.0 - G * G) / pow(max(1e-3, 1.0 + G * G + 2.0 * G * cosT), 1.5) * 0.10;   // güneş arkadayken kenar parlar
        float ray = 0.75 * (1.0 + cosT * cosT);
        vec3 top = vec3(0.0);
        for (int i = 0; i < 10; i++) {
            vec3 s = uBakis * vec3(vP, zA + dz * (float(i) + 0.5));
            float r = length(s), yuk = max(0.0, r - 1.0) / uKabuk;
            float yog = exp(-yuk * 4.2) * (1.0 - smoothstep(0.82, 1.0, yuk));
            float mu = dot(s / r, uGunes);
            vec3 sonum = exp(-uAtmos * (1.0 - smoothstep(-0.15, 0.45, mu)) * 1.9);               // alçak güneşte ufuk ısınır
            top += yog * smoothstep(-0.22, 0.20, mu) * sonum;
            ort += yog;
        }
        top *= dz / uKabuk;
        ort *= dz / uKabuk;
        atm = top * (uAtmos * ray + uMie * mie) * uYog * uGunesRenk * 0.20;
    }
    vec3 renk = yuzey * disk * exp(-ort * uYog * 0.10) + atm;
    float al = clamp(disk + dot(atm, vec3(0.4)) * 1.4 * (1.0 - disk), 0.0, 1.0);

    // Halka: ışının halka düzlemini kestiği yer; gezegenin önünde mi, arkasında mı
    if (uHalka.y > 0.0) {
        vec3 p0 = uBakis * vec3(vP, 0.0);
        float t = -dot(p0, uEksen) / max(1e-3, dot(V, uEksen));
        vec3 h = p0 + V * t;
        float yog = halkaYog(length(h));
        bool onde = b >= 1.0 || t > z;
        if (yog > 0.0 && (onde || b > 1.0 - kalin)) {
            float boy = dot(h, uGunes);
            float golge = boy < 0.0 ? smoothstep(0.94, 1.03, length(h - uGunes * boy)) : 1.0;
            vec3 hr = uHalkaRenk * uGunesRenk * (0.10 + 0.34 * abs(dot(uGunes, uEksen))) * mix(0.06, 1.0, golge);
            float a = yog * 0.92 * (onde ? 1.0 : 1.0 - disk);
            renk = mix(renk, hr, a);
            al = max(al, a);
        }
    }
    gl_FragColor = vec4(renk, al);
}`;

// ---------------------------------------------------------------- türlerin görünümü

interface Gorunum { atmos: [number, number, number]; kabuk: number; yog: number; kabartma: number; deniz?: number; ek?: 1 | 2 }

const GORUNUM: Record<Planet['kind'], Gorunum> = {
    kayalik: { atmos: [0.5, 0.5, 0.5], kabuk: 0.02, yog: 0.05, kabartma: 2.6 },
    corak: { atmos: [1.0, 0.42, 0.16], kabuk: 0.030, yog: 1.0, kabartma: 2.6 },
    volkanik: { atmos: [1.0, 0.30, 0.10], kabuk: 0.030, yog: 0.7, kabartma: 2.6, ek: 2 },
    buzul: { atmos: [0.30, 0.62, 1.0], kabuk: 0.035, yog: 1.0, kabartma: 4.0, deniz: 0.25 },
    okyanus: { atmos: [0.22, 0.48, 1.0], kabuk: 0.040, yog: 1.35, kabartma: 1.8, deniz: 1, ek: 1 },
    gaz: { atmos: [0.62, 0.60, 0.56], kabuk: 0.030, yog: 0.7, kabartma: 0 },
};
/** Aylar aynı tabloyu yarı yoğun atmosferle kullanır; iyon ayı buz yüzeyli ve belirgin camgöbeği kabuklu. */
const AY_GORUNUM: Record<Moon['kind'], Gorunum> = {
    kayalik: GORUNUM.kayalik,
    buzul: { ...GORUNUM.buzul, yog: 0.35, kabartma: 2.6 },
    volkanik: { ...GORUNUM.volkanik, yog: 0.35 },
    iyon: { ...GORUNUM.buzul, atmos: [0.16, 0.85, 0.95], yog: 1.1 },
};
export const ADET: Record<string, number> = {
    kayalik: 3, corak: 3, volkanik: 3, buzul: 3, okyanus: 3, gaz: 3,
    ay_kayalik: 2, ay_buzul: 2, ay_iyon: 1, ay_volkanik: 2,
};

const yukleyici = new THREE.TextureLoader();
/** Doku gelene (ya da hiç gelmezse) kadar duran tek piksel. */
const tekPiksel = (r: number, g: number, b: number): THREE.DataTexture => {
    const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1);
    t.needsUpdate = true;
    return t;
};
const GRI = tekPiksel(60, 60, 60), DUZ = tekPiksel(128, 128, 220), BOS = tekPiksel(0, 0, 0);

const DORTGEN = new THREE.PlaneGeometry(2, 2);
/** Gök kamerasının eksenleri (sütunlar: sağ, yukarı, kameraya). */
export const BAKIS = new THREE.Matrix3();
{
    const z = KAMERAYA, x = new THREE.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x);
    BAKIS.set(x.x, y.x, z.x, x.y, y.y, z.y, x.z, y.z, z.z);
}

export class GovdeCizim {
    readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
    /** Görsel yarıçap (br). */
    readonly r: number;
    readonly atmos: THREE.Color;
    private dokular: THREE.Texture[] = [];
    private taban = new THREE.Matrix3();
    private don = new THREE.Matrix3();
    private faz: number;
    private hiz: number;
    private sokuldu = false;

    constructor(b: Planet | Moon, yildiz: Star) {
        const ay = 'parentId' in b;
        const g = ay ? AY_GORUNUM[b.kind] : GORUNUM[b.kind];
        const tur = ay ? `ay_${b.kind}` : b.kind;
        const ad = `/assets/gezegen/${tur}_${(b.tohum % ADET[tur]) + 1}`;
        const halka = ay || b.halka <= 0 ? 0 : Math.max(1.9, b.halka);
        this.r = b.radius * GEZEGEN_BUYUTME;
        this.atmos = new THREE.Color(...g.atmos);

        // Eksen, ekrana göre seçilir: halkalı gezegende halka hep yatık bir elips olarak okunur.
        const s = ((b.tohum >>> 3) % 1000) / 1000;
        const eksen = new THREE.Vector3((s - 0.5) * 0.9, 1, halka ? 0.42 : 0.25 + s * 0.3).normalize().applyMatrix3(BAKIS);
        const x = new THREE.Vector3(0, 0, 1).cross(eksen).normalize(), z = x.clone().cross(eksen);
        this.taban.set(x.x, x.y, x.z, eksen.x, eksen.y, eksen.z, z.x, z.y, z.z);
        this.faz = s * Math.PI * 2;
        this.hiz = (ay ? 0.010 : 0.005) * (b.tohum & 1 ? 1 : -1);

        const u = {
            uR: { value: this.r },
            uAcik: { value: Math.max(1 + g.kabuk * 1.6, halka * 1.01) },
            uBakis: { value: BAKIS },
            uDon: { value: this.don },
            uGunes: { value: new THREE.Vector3(1, 0, 0) },
            uGunesRenk: { value: new THREE.Color(yildiz.isik).multiplyScalar(3.1) },
            uAtmos: { value: this.atmos },
            uMie: { value: this.atmos.clone().lerp(new THREE.Color(1, 0.92, 0.8), 0.5) },
            uEksen: { value: eksen },
            uHalkaRenk: { value: new THREE.Color(ay ? 0xffffff : b.renk).lerp(new THREE.Color(0.80, 0.74, 0.66), 0.7) },
            uHalka: { value: new THREE.Vector2(halka ? 1.32 : 0, halka) },
            uKabuk: { value: g.kabuk },
            uYog: { value: g.yog },
            uKabartma: { value: g.kabartma },
            uDeniz: { value: g.deniz ?? 0 },
            uEk: { value: 0 },
            uZaman: { value: 0 },
            uTohum: { value: b.tohum % 997 },
            tRenk: { value: GRI as THREE.Texture },
            tVeri: { value: DUZ as THREE.Texture },
            tEk: { value: BOS as THREE.Texture },
        };
        const yukle = (ek: string, srgb: boolean, bitince: (t: THREE.Texture) => void) => {
            const t = yukleyici.load(`${ad}_${ek}.webp`, () => { if (!this.sokuldu) bitince(t); }, undefined, () => { /* dosya yoksa düz gri küre kalır */ });
            t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
            t.wrapS = THREE.RepeatWrapping;
            t.anisotropy = 8;
            this.dokular.push(t);
        };
        yukle('renk', true, t => { u.tRenk.value = t; });
        yukle('veri', false, t => { u.tVeri.value = t; });
        if (g.ek) yukle('ek', false, t => { u.tEk.value = t; u.uEk.value = g.ek!; });

        this.mesh = new THREE.Mesh(DORTGEN, new THREE.ShaderMaterial({
            vertexShader: VS, fragmentShader: FS, uniforms: u,
            transparent: true, depthTest: false, depthWrite: false,
            blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
        }));
        this.mesh.frustumCulled = false;
    }

    /** Konum (kayan kökene göre, derinlikli) gok.ts'ten; güneş yönü ve zaman buradan. */
    guncelle(konum: THREE.Vector3, gunes: THREE.Vector3, t: number): void {
        this.mesh.position.copy(konum);
        const u = this.mesh.material.uniforms;
        (u.uGunes.value as THREE.Vector3).copy(gunes);
        u.uZaman.value = t;
        const a = this.faz + t * this.hiz, c = Math.cos(a), s = Math.sin(a);
        this.don.set(c, 0, s, 0, 1, 0, -s, 0, c).multiply(this.taban);
    }

    sok(): void {
        this.sokuldu = true;
        this.mesh.removeFromParent();
        this.mesh.material.dispose();
        for (const t of this.dokular) t.dispose();
    }
}
