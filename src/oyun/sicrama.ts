// Elite Dangerous "Witchspace" 3B Hyperspace Sıçraması (Faz 1 · Karanlık & Gerçekçi):
//   - Atmosfer %90 zifiri karanlık derin uzay (#020305); parlak neon tünel/boru, kristal,
//     şimşek veya tüm yolculuk süren lazer çizgileri YOK.
//   - 4 Faz: Hazırlık (şarj) → Kırılma (~0.5 sn) → Witchspace Yolculuğu (~5.8 sn) → Çıkış (~0.7 sn).
//   - 4 Görsel Katman:
//       1) Uzak Uzay (bulut boşluklarından seçilen soluk yıldız kümeleri, bloom'suz)
//       2) Hacimsel 3B Nebulalar (128 FBM dumanlı NormalBlending billboard + 2 çok seyrek 3D Simplex
//          derin atmosfer kabuğu; koyu petrol #0c2226, gece mavisi #0b1526, karanlık füme,
//          nadir soluk kehribar #3d2e1a; parlaklık < 0.58 → seçici bloom'a ASLA girmez)
//       3) 520 gerçek 3B paralaks yıldız (hıza göre kısa yumuşak kuyruk) + ~72 seyrek ince altın (#f5c451) Öz tozu
//       4) Merkezde dinamik hedef yıldız (kırmızı, turuncu, sarı, mavi, beyaz cüce anamorfik flare,
//          nötron kutup jetleri, kara delik olay ufku + kütleçekimsel merceklenme / Einstein halkası)
//   - Kare başına sıfır tahsis, tüm GLSL tamamen NaN-safe.

import * as THREE from 'three';
import type { StarType } from '../../shared/oyun/sistem';
import type { VfxTextureAtlas } from '../vfx/ProceduralVfxTextures';
import { haleDokusu } from './cisimler';

// ---------------------------------------------------------------- Konfigürasyon & Yıldız Önayarları

export const HYPERSPACE_CONFIG = {
    /** Toplam Witchspace yolculuk süresi (sn) — server SICRAMA_YOLU ile eşli, kolayca değiştirilir. */
    travelDuration: 5.8,
    /** Giriş kırılma darbesi süresi (sn). */
    breachDuration: 0.5,
    /** Yolculuk sonu hedef yıldız üstel yaklaşma süresi (sn). */
    exitRushDuration: 0.68,
    /** Varış sonrası Supercruise'a yerleşme süresi (sn). */
    exitSettleDuration: 0.48,

    /** İleri bakan 3B Witchspace kamerası FOV ayarları. */
    baseFov: 60,
    chargeFovBoost: 11.5,
    travelFov: 69,
    exitFovKick: -10,

    /** Katman yoğunlukları. */
    farStarCount: 460,
    cloudCount: 128,
    starCount: 520,
    ozDustCount: 72,

    /** Orta ekseni açık bırakan içi boş koridor sınırları. */
    corridorInnerR: 62,
    corridorOuterR: 270,
    starInnerR: 26,
    starOuterR: 275,
    zFar: -1680,
    zNear: 45,

    /** Akış hızları (birim/sn). */
    cloudSpeed: 235,
    starSpeedMin: 460,
    starSpeedMax: 1080,
    ozSpeedMin: 250,
    ozSpeedMax: 520,

    /** Organik kamera sallantısı & post-processing. */
    cameraSwayAmp: 3.2,
    cameraRollAmp: 0.045,
    darkVignette: 0.72,
    chromaBase: 0.0026,
} as const;

export type HyperspaceTargetType =
    | StarType
    | 'red'
    | 'orange'
    | 'yellow'
    | 'blue'
    | 'white_dwarf'
    | 'neutron'
    | 'black_hole';

export interface StarPreset {
    coreHex: number;
    coreHdr: number;
    coronaHex: number;
    haloScale: number;
    tintHex: number;
    tintAmount: number;
    coreRadius: number;
    anamorphic: number;
    anamorphicHex: number;
    jets: number;
    jetHex: number;
    blackHole: boolean;
}

const PRESET_RED: StarPreset = {
    coreHex: 0xff5a26,
    coreHdr: 2.0,
    coronaHex: 0xd94816,
    haloScale: 1.28,
    tintHex: 0x8a2c16,
    tintAmount: 0.14,
    coreRadius: 1.15,
    anamorphic: 0,
    anamorphicHex: 0xffa870,
    jets: 0,
    jetHex: 0xff8844,
    blackHole: false,
};

const PRESET_ORANGE: StarPreset = {
    coreHex: 0xffa348,
    coreHdr: 1.95,
    coronaHex: 0xd87624,
    haloScale: 1.15,
    tintHex: 0x7c461a,
    tintAmount: 0.13,
    coreRadius: 1.0,
    anamorphic: 0,
    anamorphicHex: 0xffcc88,
    jets: 0,
    jetHex: 0xffaa55,
    blackHole: false,
};

const PRESET_YELLOW: StarPreset = {
    coreHex: 0xfff0cc,
    coreHdr: 2.05,
    coronaHex: 0xe8b95c,
    haloScale: 1.12,
    tintHex: 0x7d642e,
    tintAmount: 0.13,
    coreRadius: 0.96,
    anamorphic: 0,
    anamorphicHex: 0xffe8b0,
    jets: 0,
    jetHex: 0xffd888,
    blackHole: false,
};

const PRESET_BLUE: StarPreset = {
    coreHex: 0xd6ecff,
    coreHdr: 2.2,
    coronaHex: 0x4c94ff,
    haloScale: 1.22,
    tintHex: 0x1c4478,
    tintAmount: 0.14,
    coreRadius: 1.02,
    anamorphic: 0.22,
    anamorphicHex: 0x9ed2ff,
    jets: 0,
    jetHex: 0x7ac0ff,
    blackHole: false,
};

const PRESET_WHITE_DWARF: StarPreset = {
    coreHex: 0xf4fbff,
    coreHdr: 3.1,
    coronaHex: 0x9cd8ff,
    haloScale: 0.95,
    tintHex: 0x264e6c,
    tintAmount: 0.14,
    coreRadius: 0.56,
    anamorphic: 1.0,
    anamorphicHex: 0xc2ecff,
    jets: 0.52,
    jetHex: 0x8cd8ff,
    blackHole: false,
};

const PRESET_NEUTRON: StarPreset = {
    coreHex: 0x8ff5ff,
    coreHdr: 3.3,
    coronaHex: 0x24b4ff,
    haloScale: 1.4,
    tintHex: 0x144e66,
    tintAmount: 0.16,
    coreRadius: 0.48,
    anamorphic: 0.42,
    anamorphicHex: 0x7aeaff,
    jets: 1.0,
    jetHex: 0x4ae0ff,
    blackHole: false,
};

const PRESET_BLACK_HOLE: StarPreset = {
    coreHex: 0x000000,
    coreHdr: 0.0,
    coronaHex: 0x3b6374,
    haloScale: 0.45,
    tintHex: 0x142c34,
    tintAmount: 0.11,
    coreRadius: 1.05,
    anamorphic: 0,
    anamorphicHex: 0x9ec6d8,
    jets: 0,
    jetHex: 0x88b8cc,
    blackHole: true,
};

export const STAR_PRESETS: Record<HyperspaceTargetType, StarPreset> = {
    kizil_dev: PRESET_RED,
    red: PRESET_RED,
    turuncu: PRESET_ORANGE,
    orange: PRESET_ORANGE,
    sari: PRESET_YELLOW,
    yellow: PRESET_YELLOW,
    mavi: PRESET_BLUE,
    blue: PRESET_BLUE,
    beyaz: PRESET_WHITE_DWARF,
    white_dwarf: PRESET_WHITE_DWARF,
    notron: PRESET_NEUTRON,
    neutron: PRESET_NEUTRON,
    karadelik: PRESET_BLACK_HOLE,
    black_hole: PRESET_BLACK_HOLE,
};

export type HyperspacePhase = 'idle' | 'charge' | 'breach' | 'travel' | 'exit';

export interface SicramaEtki {
    chroma: number;
    flash: number;
    bloomEk: number;
    fovEk: number;
    sarsinti: number;
    karanlikVinyet: number;
    sokTetik: boolean;
}

// ---------------------------------------------------------------- Deterministik Yardımcılar

function seeded(seed: number): () => number {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** Düşük frekanslı organik sallantı (Perlin/Simplex benzeri pürüzsüz harmonik toplam). */
function organicNoise1D(t: number, phase: number): number {
    return (
        Math.sin(t * 0.73 + phase) * 0.52 +
        Math.sin(t * 1.41 + phase * 1.7 + 1.3) * 0.31 +
        Math.sin(t * 2.67 + phase * 0.6 + 2.9) * 0.17
    );
}

// ---------------------------------------------------------------- GLSL Gölgelendiriciler (NaN-safe)

/** Hazırlık (Charge): merkezde hafif uzay bükülmesi halkası + kenarlardan hızlanan soluk tozlar. */
const CHARGE_VS = /* glsl */ `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const CHARGE_FS = /* glsl */ `
uniform vec2 uCoz;
uniform float uZaman;
uniform float uGuc;
uniform vec3 uRenk;

float h21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
}

void main() {
    if (uGuc <= 0.001) discard;
    vec2 p = (gl_FragCoord.xy - 0.5 * uCoz) / max(uCoz.y, 1.0);
    float r = length(p);
    float a = atan(p.y, p.x);

    // 1. Merkezde ince uzay bükülme halkası (daralan karanlık-gümüş + hafif yıldız tonu)
    float ringR = mix(0.26, 0.075, uGuc * uGuc);
    float ringDist = abs(r - ringR);
    float warpRing = exp(-ringDist * ringDist * 1900.0) * (0.28 + 0.52 * uGuc);
    float ripple = 0.75 + 0.25 * sin(a * 6.0 - uZaman * 3.5);

    // 2. Ekran kenarlarından hızlanan çok ince, soluk uzay tozları (neon çizgi değil)
    float u0 = a / 6.2831853 + 0.5;
    float dust = 0.0;
    for (int L = 0; L < 2; L++) {
        float fl = float(L);
        float n = 58.0 + fl * 44.0;
        float u = u0 * n;
        float sek = floor(u);
        float vr = step(0.56, h21(vec2(sek, fl * 4.3 + 2.0)));
        float hh = h21(vec2(sek, fl * 17.1));
        float mid = 0.25 + 0.5 * h21(vec2(sek, fl * 9.7 + 1.0));
        float faz = fract(hh * 7.13 + uZaman * mix(0.28, 0.65, hh));
        float rc = 0.16 + faz * faz * 1.15;
        float uz = (0.015 + 0.16 * faz) * (0.25 + 0.75 * uGuc);
        float radial = smoothstep(rc - uz, rc, r) * (1.0 - smoothstep(rc, rc + 0.006, r));
        float en = 1.2 * n / (6.2831853 * max(r, 0.04) * max(uCoz.y, 1.0));
        float angMask = 1.0 - smoothstep(0.0, en, abs(fract(u) - mid));
        dust += vr * radial * angMask * (0.25 + 0.55 * hh);
    }
    float edgeMask = smoothstep(0.18, 0.58, r);

    vec3 dustCol = mix(vec3(0.68, 0.76, 0.86), uRenk, 0.22) * dust * edgeMask * uGuc * 0.75;
    vec3 ringCol = mix(vec3(0.75, 0.82, 0.88), vec3(0.96, 0.82, 0.48), 0.32) * warpRing * ripple * uGuc;
    vec3 col = dustCol + ringCol;
    float aOut = clamp(max(col.r, max(col.g, col.b)), 0.0, 0.88);
    gl_FragColor = vec4(col, aOut);
}`;

/** Kırılma (Breach, ~0.5 sn): giriş anında kısa radyal hız çizgisi patlaması + ince altın-beyaz kırılma halkası. */
const BREACH_VS = /* glsl */ `
varying vec2 vUv;
void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
}`;
const BREACH_FS = /* glsl */ `
uniform float uProg;
uniform float uAspect;
uniform vec3 uRenk;
varying vec2 vUv;

float h21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 31.7);
    return fract(p.x * p.y);
}

void main() {
    if (uProg <= 0.001 || uProg >= 0.999) discard;
    vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
    float r = length(p);
    float a = atan(p.y, p.x);

    float fade = (1.0 - smoothstep(0.35, 1.0, uProg)) * smoothstep(0.0, 0.08, uProg);

    // 1. İnce altın-beyaz kırılma halkası (merkezden hızla genişler)
    float ringR = 0.04 + pow(max(0.0001, uProg), 0.65) * 0.95;
    float dRing = abs(r - ringR);
    float ring = exp(-dRing * dRing * 1200.0) * 1.45 * fade;
    float softRing = exp(-dRing * dRing * 160.0) * 0.25 * fade;

    // 2. Kısa radyal hız çizgisi patlaması (sadece giriş anı)
    float u = (a / 6.2831853 + 0.5) * 96.0;
    float sek = floor(u);
    float hh = h21(vec2(sek, 5.7));
    float vr = step(0.48, hh);
    float radialBand = smoothstep(0.08, 0.26, r) * (1.0 - smoothstep(0.45 + uProg * 0.45, 0.92, r));
    float streak = vr * radialBand * (1.0 - smoothstep(0.0, 0.14, abs(fract(u) - 0.5))) * (1.0 - uProg);

    vec3 goldWhite = mix(vec3(1.0, 0.95, 0.84), vec3(0.96, 0.78, 0.36), 0.38);
    vec3 col = goldWhite * (ring + softRing) + mix(vec3(0.85, 0.92, 1.0), uRenk, 0.25) * streak * 0.95 * fade;
    float alpha = clamp(max(col.r, max(col.g, col.b)), 0.0, 1.0);
    gl_FragColor = vec4(col, alpha);
}`;

/** Bileşen A: 128 hacimsel 3B FBM nebula bulut billboard'u (NormalBlending, karanlık & dumanlı, bloom < 0.58). */
const CLOUD_VS = /* glsl */ `
attribute vec3 aColor;
attribute vec4 aParams; // x: opacity, y: seed, z: tintWeight, w: unused
varying vec2 vUv;
varying vec3 vColor;
varying vec3 vFade; // x: opacity * distFade, y: seed, z: tintWeight

void main() {
    vUv = uv;
    vColor = aColor;
    vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    float dist = max(0.0, -mv.z);
    // Uzakta yumuşak fade-in, kameraya yaklaşınca sert kesilmeden nearFade ile kaybolur
    float farFade = 1.0 - smoothstep(1050.0, 1660.0, dist);
    float nearFade = smoothstep(38.0, 260.0, dist);
    vFade = vec3(aParams.x * farFade * nearFade, aParams.y, aParams.z);
    gl_Position = projectionMatrix * mv;
}`;

const CLOUD_FS = /* glsl */ `
uniform sampler2D uNoise;
uniform sampler2D uSmoke;
uniform float uZaman;
uniform vec3 uTargetTint;
uniform float uTargetTintAmt;
varying vec2 vUv;
varying vec3 vColor;
varying vec3 vFade;

void main() {
    if (vFade.x <= 0.002) discard;
    vec2 centered = vUv * 2.0 - 1.0;
    float rad2 = dot(centered, centered);
    if (rad2 >= 1.0) discard;

    float radialMask = pow(max(0.0001, 1.0 - rad2), 1.65);

    // Prosedürel çok katmanlı FBM duman şekli (atlas.noise + atlas.smokePuff)
    vec2 off = vec2(vFade.y * 0.73, vFade.y * 1.37);
    float t = uZaman * 0.025;
    float fbm1 = texture2D(uNoise, vUv * 1.15 + off + vec2(t, -t * 0.6)).r;
    float fbm2 = texture2D(uNoise, vUv * 2.35 - off * 0.5 + vec2(-t * 0.7, t * 0.9)).r;
    float puff = texture2D(uSmoke, vUv).a;
    float density = smoothstep(0.16, 0.88, puff * 0.58 + fbm1 * 0.34 + fbm2 * 0.22);
    float alpha = density * radialMask * vFade.x;
    if (alpha <= 0.003) discard;

    // Bulut içi karanlık derinlik + merkeze yakın bulutlarda %10-15 hedef yıldız tonu
    float shade = 0.45 + 0.55 * (fbm1 * 0.65 + fbm2 * 0.35);
    vec3 col = vColor * shade;
    col = mix(col, col + uTargetTint * (0.28 + 0.45 * fbm1), vFade.z * uTargetTintAmt);
    // Kritik: bulut parlaklığı < 0.58 → seçici bloom (threshold 1.08) bulutları ASLA parlatmaz!
    col = min(col, vec3(0.56));
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.65));
}`;

/** Bileşen B: Çok düşük opaklıklı, 3D Simplex FBM gürültülü 2 derin atmosfer kabuğu (NormalBlending, bol zifiri boşluk). */
const SHELL_VS = /* glsl */ `
varying vec3 vLocal;
varying float vDepth;
void main() {
    vLocal = position;
    vDepth = clamp((-position.z) / 1650.0, 0.0, 1.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const SHELL_FS = /* glsl */ `
uniform float uZaman;
uniform float uKatman;
uniform float uOpak;
uniform vec3 uTargetTint;
uniform float uTargetTintAmt;
varying vec3 vLocal;
varying float vDepth;

// Kompakt NaN-safe 3D Simplex Noise
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(
        i.z + vec4(0.0, i1.z, i2.z, 1.0))
        + i.y + vec4(0.0, i1.y, i2.y, 1.0))
        + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

float fbm3(vec3 p) {
    float v = 0.0;
    float a = 0.55;
    v += a * (snoise(p) * 0.5 + 0.5); p = p * 2.03 + vec3(13.1, 7.7, 5.3); a *= 0.5;
    v += a * (snoise(p) * 0.5 + 0.5); p = p * 2.07 + vec3(3.7, 19.3, 11.1); a *= 0.5;
    v += a * (snoise(p) * 0.5 + 0.5);
    return v;
}

void main() {
    vec3 p = vLocal * (0.0052 + uKatman * 0.0018);
    // -uZaman: vLocal.z ∈ [-1660, +20] → sabit gürültü özelliği kameraya doğru (+Z) akar!
    p.z -= uZaman * (0.42 + uKatman * 0.16);
    float n = fbm3(p);
    // Büyük zifiri karanlık boşluklar bırak (>%55 tam saydam boşluk)
    float wisp = smoothstep(0.47, 0.88, n);
    if (wisp <= 0.004) discard;

    float nearFade = smoothstep(0.0, 0.20, vDepth);
    float farFade = 1.0 - smoothstep(0.76, 1.0, vDepth);
    float alpha = wisp * nearFade * farFade * uOpak;
    if (alpha <= 0.002) discard;

    vec3 petrol = vec3(0.047, 0.133, 0.149);  // #0c2226
    vec3 navy = vec3(0.043, 0.082, 0.149);    // #0b1526
    vec3 fume = vec3(0.055, 0.062, 0.075);
    float m2 = smoothstep(0.45, 0.85, snoise(p * 1.4 + vec3(4.2)) * 0.5 + 0.5);
    vec3 col = mix(navy, petrol, m2);
    col = mix(col, fume, 0.28);
    col += uTargetTint * uTargetTintAmt * 0.35 * (1.0 - vDepth * 0.4);
    col = min(col, vec3(0.32)); // Bloom'suz karanlık derinlik
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.24));
}`;

/** 3D Paralaks Yıldızlar: kısa yumuşak kuyruklu parlak çekirdek (lazer çizgisi değil). */
const PARALLAX_STAR_VS = /* glsl */ `
attribute vec3 aColor;
attribute float aHdr;
varying vec2 vUv;
varying vec3 vColor;
varying float vFade;

void main() {
    vUv = uv;
    vColor = aColor * aHdr;
    vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    float dist = max(0.0, -mv.z);
    float farF = 1.0 - smoothstep(1150.0, 1680.0, dist);
    float nearF = smoothstep(10.0, 60.0, dist);
    vFade = farF * nearF;
    gl_Position = projectionMatrix * mv;
}`;

const PARALLAX_STAR_FS = /* glsl */ `
varying vec2 vUv;
varying vec3 vColor;
varying float vFade;

void main() {
    if (vFade <= 0.005) discard;
    // vUv.x: enine (0..1), vUv.y: boyuna (0: arka kuyruk ucu, 1: ön parlak çekirdek)
    float dx = (vUv.x - 0.5) * 2.0;
    float headY = (vUv.y - 0.82) / 0.18;
    float core = exp(-(dx * dx * 5.2 + headY * headY * 4.5));
    float tailMask = smoothstep(0.0, 0.84, vUv.y) * (1.0 - smoothstep(0.84, 1.0, vUv.y));
    float tail = exp(-dx * dx * 11.0) * pow(max(0.0001, vUv.y), 2.4) * tailMask * 0.42;
    float inten = (core + tail) * vFade;
    if (inten <= 0.01) discard;
    vec3 col = mix(vColor, vec3(1.15), core * 0.35) * inten;
    gl_FragColor = vec4(col, clamp(inten, 0.0, 1.0));
}`;

/** İnce Altın "Öz" Toz Zerresi: karanlığın içinde seyrek ve hafifçe parlayan zerreler. */
const OZ_DUST_VS = /* glsl */ `
attribute float aPhase;
uniform float uZaman;
varying vec2 vUv;
varying float vInten;

void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    float dist = max(0.0, -mv.z);
    float farF = 1.0 - smoothstep(950.0, 1520.0, dist);
    float nearF = smoothstep(22.0, 110.0, dist);
    float twinkle = 0.68 + 0.32 * sin(uZaman * 3.2 + aPhase * 6.2831853);
    vInten = farF * nearF * twinkle;
    gl_Position = projectionMatrix * mv;
}`;

const OZ_DUST_FS = /* glsl */ `
varying vec2 vUv;
varying float vInten;

void main() {
    if (vInten <= 0.005) discard;
    vec2 p = vUv * 2.0 - 1.0;
    float r2 = dot(p, p);
    if (r2 >= 1.0) discard;
    float core = exp(-r2 * 14.0);
    float halo = exp(-r2 * 3.8) * 0.28;
    float a = (core + halo) * vInten;
    // Altın #f5c451 (HDR ~1.45 yalnız tam merkezde → zarif, seyrek bloom dokunuşu)
    vec3 col = vec3(0.96, 0.77, 0.32) * (core * 1.48 + halo * 0.65) * vInten;
    gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
}`;

/** Uzak Uzay Soluk Yıldız Kümeleri (bloom'suz, sadece bulut boşluklarından görünür). */
const FAR_STAR_VS = /* glsl */ `
attribute float aSize;
attribute float aBright;
varying float vBright;
void main() {
    vBright = aBright;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(aSize, 1.0, 3.0);
}`;
const FAR_STAR_FS = /* glsl */ `
varying float vBright;
void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float d = dot(p, p);
    if (d > 1.0) discard;
    float a = exp(-d * 4.5) * vBright;
    gl_FragColor = vec4(vec3(0.72, 0.80, 0.92) * a, a);
}`;

/** Dinamik Hedef Yıldız: Beyaz Cüce Yatay Anamorfik Mercek Parlaması. */
const ANAMORPHIC_VS = /* glsl */ `
varying vec2 vUv;
void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const ANAMORPHIC_FS = /* glsl */ `
uniform vec3 uRenk;
uniform float uGuc;
varying vec2 vUv;
void main() {
    if (uGuc <= 0.005) discard;
    vec2 p = vUv * 2.0 - 1.0;
    // Keskin yatay anamorfik çizgi + merkez parlaması + iki soluk yan mercek düğümü
    float lineY = exp(-abs(p.y) * 34.0);
    float lineX = exp(-abs(p.x) * 2.6) * (1.0 - smoothstep(0.85, 1.0, abs(p.x)));
    float streak = lineY * lineX;
    float softBand = exp(-abs(p.y) * 9.5) * exp(-abs(p.x) * 4.2) * 0.22;
    float ghost = (exp(-length(vec2((abs(p.x) - 0.34) * 5.0, p.y * 20.0))) * 0.25);
    float inten = (streak * 1.85 + softBand + ghost) * uGuc;
    if (inten <= 0.005) discard;
    vec3 col = mix(uRenk, vec3(1.0), streak * 0.45) * inten;
    gl_FragColor = vec4(col, clamp(inten, 0.0, 1.0));
}`;

/** Dinamik Hedef Yıldız: Nötron & Beyaz Cüce Relativistik Kutup Jet Konisi. */
const JET_VS = /* glsl */ `
varying vec2 vUv;
void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const JET_FS = /* glsl */ `
uniform sampler2D uNoise;
uniform vec3 uRenk;
uniform float uZaman;
uniform float uGuc;
varying vec2 vUv;
void main() {
    if (uGuc <= 0.005) discard;
    // vUv.y: 0 yıldız kutbu → 1 jet ucu
    float axial = (1.0 - smoothstep(0.05, 1.0, vUv.y)) * smoothstep(0.0, 0.08, vUv.y);
    float n1 = texture2D(uNoise, vec2(vUv.x * 2.0 + uZaman * 0.45, vUv.y * 2.5 - uZaman * 2.2)).g;
    float n2 = texture2D(uNoise, vec2(vUv.x * 3.0 - uZaman * 0.3, vUv.y * 4.0 - uZaman * 3.1)).b;
    float shimmer = 0.65 + 0.55 * n1 + 0.35 * n2;
    float inten = axial * shimmer * uGuc;
    if (inten <= 0.008) discard;
    vec3 col = mix(uRenk, vec3(0.95, 0.99, 1.0), (1.0 - vUv.y) * 0.55) * inten * 1.9;
    gl_FragColor = vec4(col, clamp(inten, 0.0, 1.0));
}`;

/** Dinamik Hedef Yıldız: Kara Delik Kütleçekimsel Merceklenme / Einstein Halkası. */
const EINSTEIN_VS = /* glsl */ `
varying vec2 vUv;
void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const EINSTEIN_FS = /* glsl */ `
uniform float uZaman;
uniform float uGuc;
varying vec2 vUv;
void main() {
    if (uGuc <= 0.005) discard;
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r >= 1.0) discard;
    float ang = atan(p.y, p.x);

    // Olay ufku yarıçapı r = 0.36; foton halkası r = 0.385; bükülmüş Einstein yayı r = 0.42..0.72
    if (r < 0.355) {
        gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
        return;
    }

    // 1. İnce, keskin foton halkası (asimetrik Doppler parlaklığı ile gerçekçi)
    float doppler = 0.72 + 0.38 * cos(ang - 0.65 + sin(uZaman * 0.5) * 0.25);
    float dPhoton = abs(r - 0.382);
    float photonRing = exp(-dPhoton * dPhoton * 4200.0) * 1.52 * doppler;

    // 2. Kütleçekimsel merceklenmiş dış Einstein halkası ve bükülmüş arka yıldız ışığı
    float dEinstein = abs(r - 0.49);
    float arcMod = 0.55 + 0.45 * sin(ang * 2.0 + 0.8 + uZaman * 0.35) * cos(ang * 3.0 - uZaman * 0.22);
    float einsteinArc = exp(-dEinstein * dEinstein * 320.0) * 0.48 * arcMod;

    // 3. Çok soluk bükülmüş kenar parıltısı (soğuk gümüş-petrol)
    float outerWarp = exp(-max(0.0, r - 0.38) * 6.8) * 0.22 * (0.7 + 0.3 * sin(ang * 5.0 - uZaman * 0.6));

    vec3 ringCol = mix(vec3(0.76, 0.88, 0.96), vec3(1.0, 0.90, 0.72), 0.35);
    vec3 warpCol = vec3(0.28, 0.46, 0.54);
    vec3 col = (ringCol * photonRing + mix(warpCol, ringCol, 0.5) * einsteinArc + warpCol * outerWarp) * uGuc;
    float alpha = clamp(photonRing + einsteinArc + outerWarp, 0.0, 1.0);
    gl_FragColor = vec4(col, alpha);
}`;

// ---------------------------------------------------------------- Veri Yapıları

interface CloudRec {
    ang: number;
    rad: number;
    z: number;
    scale: number;
    rot: number;
    rotSpeed: number;
    speedMul: number;
    opacity: number;
    seed: number;
    tintWeight: number;
    r: number;
    g: number;
    b: number;
}

interface StarRec {
    ang: number;
    rad: number;
    z: number;
    speed: number;
    width: number;
    baseLen: number;
}

interface OzRec {
    ang: number;
    rad: number;
    z: number;
    speed: number;
    size: number;
    phase: number;
    driftAmp: number;
}

// ---------------------------------------------------------------- HyperspaceEffect (Modüler Sınıf)

export class HyperspaceEffect {
    readonly scene = new THREE.Scene();
    readonly camera = new THREE.PerspectiveCamera(HYPERSPACE_CONFIG.baseFov, 16 / 9, 1, 2600);

    private chargeScene = new THREE.Scene();
    private chargeCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    private chargeUniforms = {
        uCoz: { value: new THREE.Vector2(1, 1) },
        uZaman: { value: 0 },
        uGuc: { value: 0 },
        uRenk: { value: new THREE.Color(0xffe8b0) },
    };

    private breachUniforms = {
        uProg: { value: 0 },
        uAspect: { value: 16 / 9 },
        uRenk: { value: new THREE.Color(0xffe8b0) },
    };
    private breachMesh!: THREE.Mesh;

    // Katman 1: Uzak uzay
    private farStars!: THREE.Points;

    // Katman 2A: 128 hacimsel 3B nebula bulut billboard'u
    private cloudMesh!: THREE.InstancedMesh;
    private cloudData: CloudRec[] = [];
    private cloudOrder!: Int16Array;
    private cloudColors!: Float32Array;
    private cloudParams!: Float32Array;
    private cloudColorAttr!: THREE.InstancedBufferAttribute;
    private cloudParamAttr!: THREE.InstancedBufferAttribute;
    private cloudMat!: THREE.ShaderMaterial;

    // Katman 2B: 2 derin atmosfer kabuğu (3D Simplex FBM)
    private shellMats: THREE.ShaderMaterial[] = [];
    private shellMeshes: THREE.Mesh[] = [];

    // Katman 3A: 520 gerçek 3B paralaks yıldız
    private starsMesh!: THREE.InstancedMesh;
    private starsData: StarRec[] = [];

    // Katman 3B: ~72 ince altın "Öz" toz zerresi
    private ozMesh!: THREE.InstancedMesh;
    private ozData: OzRec[] = [];
    private ozMat!: THREE.ShaderMaterial;

    // Katman 4: Dinamik merkez hedef yıldız
    private targetGroup = new THREE.Group();
    private targetCore!: THREE.Mesh;
    private targetCoreMat!: THREE.MeshBasicMaterial;
    private targetHalo1!: THREE.Sprite;
    private targetHalo2!: THREE.Sprite;
    private targetAnamorphic!: THREE.Mesh;
    private targetAnamorphicMat!: THREE.ShaderMaterial;
    private targetJetTop!: THREE.Mesh;
    private targetJetBot!: THREE.Mesh;
    private targetJetMat!: THREE.ShaderMaterial;
    private targetBlackHoleCore!: THREE.Mesh;
    private targetEinstein!: THREE.Mesh;
    private targetEinsteinMat!: THREE.ShaderMaterial;

    // Durum
    private _phase: HyperspacePhase = 'idle';
    private t = 0;
    private animTime = 0;
    private travelDur: number = HYPERSPACE_CONFIG.travelDuration;
    private exitTriggered = false;
    private pendingShock = false;
    private preset: StarPreset = STAR_PRESETS.sari;
    private targetColor = new THREE.Color(0xfff0cc);
    private targetTint = new THREE.Color(0x7d642e);

    private _effects: SicramaEtki = {
        chroma: 0,
        flash: 0,
        bloomEk: 0,
        fovEk: 0,
        sarsinti: 0,
        karanlikVinyet: 0,
        sokTetik: false,
    };

    // Kare başına sıfır bellek tahsisi için çalışma nesneleri
    private _m4 = new THREE.Matrix4();
    private _v3 = new THREE.Vector3();
    private _s3 = new THREE.Vector3();
    private _q = new THREE.Quaternion();
    private _qRoll = new THREE.Quaternion();
    private _axisZ = new THREE.Vector3(0, 0, 1);
    private _lookTarget = new THREE.Vector3();

    constructor(atlas: VfxTextureAtlas) {
        // %90 zifiri karanlık derin uzay arka planı
        this.scene.background = new THREE.Color(0x020305);
        this.camera.position.set(0, 0, 0);
        this.camera.lookAt(0, 0, -100);

        this.buildChargeOverlay();
        this.buildFarSpace();
        this.buildAtmosphericShells();
        this.buildVolumetricClouds(atlas);
        this.buildParallaxStars();
        this.buildOzDust();
        this.buildTargetStar(atlas);
        this.buildBreachOverlay();
    }

    get phase(): HyperspacePhase {
        return this._phase;
    }

    get isCovering(): boolean {
        return this._phase === 'breach' || this._phase === 'travel';
    }

    get effects(): SicramaEtki {
        return this._effects;
    }

    // ---------------------------------------------------------------- Kurulum (Tek Seferlik)

    private buildChargeOverlay(): void {
        const quad = new THREE.Mesh(
            new THREE.PlaneGeometry(2, 2),
            new THREE.ShaderMaterial({
                vertexShader: CHARGE_VS,
                fragmentShader: CHARGE_FS,
                uniforms: this.chargeUniforms,
                transparent: true,
                depthTest: false,
                depthWrite: false,
                blending: THREE.AdditiveBlending,
            }),
        );
        quad.frustumCulled = false;
        this.chargeScene.add(quad);
    }

    private buildBreachOverlay(): void {
        this.breachMesh = new THREE.Mesh(
            new THREE.PlaneGeometry(2, 2),
            new THREE.ShaderMaterial({
                vertexShader: BREACH_VS,
                fragmentShader: BREACH_FS,
                uniforms: this.breachUniforms,
                transparent: true,
                depthTest: false,
                depthWrite: false,
                blending: THREE.AdditiveBlending,
            }),
        );
        this.breachMesh.frustumCulled = false;
        this.breachMesh.renderOrder = 50;
        this.breachMesh.visible = false;
        this.scene.add(this.breachMesh);
    }

    /** Katman 1: Uzak uzay — sadece bulut boşluklarından seçilen soluk yıldız kümeleri. */
    private buildFarSpace(): void {
        const rng = seeded(0x41a7e1);
        const N = HYPERSPACE_CONFIG.farStarCount;
        const pos = new Float32Array(N * 3);
        const size = new Float32Array(N);
        const bright = new Float32Array(N);

        for (let i = 0; i < N; i++) {
            const ang = rng() * Math.PI * 2;
            const rad = 110 + Math.pow(rng(), 0.72) * 1450;
            pos[i * 3] = Math.cos(ang) * rad;
            pos[i * 3 + 1] = Math.sin(ang) * rad;
            pos[i * 3 + 2] = -1880 - rng() * 340;
            size[i] = 1.0 + Math.pow(rng(), 3.0) * 1.9;
            // Bloom eşiğinin çok altında soluk uzak yıldızlar
            bright[i] = 0.12 + Math.pow(rng(), 2.2) * 0.34;
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
        geo.setAttribute('aBright', new THREE.BufferAttribute(bright, 1));
        const mat = new THREE.ShaderMaterial({
            vertexShader: FAR_STAR_VS,
            fragmentShader: FAR_STAR_FS,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
        });
        this.farStars = new THREE.Points(geo, mat);
        this.farStars.renderOrder = 1;
        this.farStars.frustumCulled = false;
        this.scene.add(this.farStars);
    }

    /** Katman 2B: 2 derin atmosfer kabuğu (hafif dalgalı açık silindirler, NormalBlending, çok seyrek). */
    private buildAtmosphericShells(): void {
        for (let k = 0; k < 2; k++) {
            const rBase = k === 0 ? 225 : 340;
            const geo = new THREE.CylinderGeometry(rBase, rBase * 0.92, 1680, 36, 28, true);
            geo.rotateX(Math.PI / 2);
            geo.translate(0, 0, -820);

            // Hafif organik dalgalanma — sert geometrik tünel/boru hissini tamamen yok eder
            const pos = geo.attributes.position as THREE.BufferAttribute;
            for (let i = 0; i < pos.count; i++) {
                const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
                const ang = Math.atan2(vy, vx);
                const wave =
                    Math.sin(vz * 0.0045 + ang * 2.0 + k * 1.9) * (18 + k * 12) +
                    Math.cos(vz * 0.009 - ang * 3.0 + k * 0.7) * 11;
                const r = Math.max(1, Math.hypot(vx, vy));
                const nr = r + wave;
                pos.setX(i, (vx / r) * nr);
                pos.setY(i, (vy / r) * nr);
            }
            pos.needsUpdate = true;

            const mat = new THREE.ShaderMaterial({
                vertexShader: SHELL_VS,
                fragmentShader: SHELL_FS,
                uniforms: {
                    uZaman: { value: 0 },
                    uKatman: { value: k },
                    uOpak: { value: k === 0 ? 0.13 : 0.09 },
                    uTargetTint: { value: this.targetTint.clone() },
                    uTargetTintAmt: { value: 0.12 },
                },
                transparent: true,
                depthWrite: false,
                side: THREE.BackSide,
                blending: THREE.NormalBlending,
            });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.renderOrder = 3 + k;
            mesh.frustumCulled = false;
            this.shellMats.push(mat);
            this.shellMeshes.push(mesh);
            this.scene.add(mesh);
        }
    }

    /** Katman 2A: ~128 yumuşak kenarlı prosedürel FBM 3B nebula bulut billboard'u (NormalBlending). */
    private buildVolumetricClouds(atlas: VfxTextureAtlas): void {
        const rng = seeded(0x5a91c3);
        const N = HYPERSPACE_CONFIG.cloudCount;
        const geo = new THREE.PlaneGeometry(1, 1);

        this.cloudColors = new Float32Array(N * 3);
        this.cloudParams = new Float32Array(N * 4);
        this.cloudOrder = new Int16Array(N);

        this.cloudColorAttr = new THREE.InstancedBufferAttribute(this.cloudColors, 3);
        this.cloudParamAttr = new THREE.InstancedBufferAttribute(this.cloudParams, 4);
        this.cloudColorAttr.setUsage(THREE.DynamicDrawUsage);
        this.cloudParamAttr.setUsage(THREE.DynamicDrawUsage);
        geo.setAttribute('aColor', this.cloudColorAttr);
        geo.setAttribute('aParams', this.cloudParamAttr);

        this.cloudMat = new THREE.ShaderMaterial({
            vertexShader: CLOUD_VS,
            fragmentShader: CLOUD_FS,
            uniforms: {
                uNoise: { value: atlas.noise },
                uSmoke: { value: atlas.smokePuff },
                uZaman: { value: 0 },
                uTargetTint: { value: this.targetTint.clone() },
                uTargetTintAmt: { value: 0.13 },
            },
            transparent: true,
            depthWrite: false,
            blending: THREE.NormalBlending,
        });

        this.cloudMesh = new THREE.InstancedMesh(geo, this.cloudMat, N);
        this.cloudMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.cloudMesh.frustumCulled = false;
        this.cloudMesh.renderOrder = 6;

        // Koyu petrol (#0c2226 / #132a2e), derin gece mavisi (#0b1526 / #0f1c33), karanlık füme, çok nadir soluk kehribar (#3d2e1a)
        const palette = [
            0x0c2226, 0x132a2e, 0x0b1526, 0x0f1c33,
            0x0e1218, 0x111820, 0x0c2226, 0x0b1526,
            0x0d1a22, 0x10141a, 0x142228, 0x3d2e1a,
        ];
        const tmpCol = new THREE.Color();
        const spanZ = HYPERSPACE_CONFIG.zNear - HYPERSPACE_CONFIG.zFar;

        for (let i = 0; i < N; i++) {
            const ang = rng() * Math.PI * 2;
            // Orta ekseni (r < corridorInnerR) kesinlikle boş bırakır → hedef yıldız hep net görünür
            const radNorm = Math.pow(rng(), 0.85);
            const rad = HYPERSPACE_CONFIG.corridorInnerR + radNorm * (HYPERSPACE_CONFIG.corridorOuterR - HYPERSPACE_CONFIG.corridorInnerR);
            const hex = palette[Math.floor(rng() * palette.length)];
            tmpCol.setHex(hex);
            // Çok düşük doygunluk ve karanlık duman tonu
            const dim = 0.65 + rng() * 0.45;
            this.cloudData.push({
                ang,
                rad,
                z: HYPERSPACE_CONFIG.zFar + rng() * spanZ,
                scale: 125 + rng() * 195,
                rot: rng() * Math.PI * 2,
                rotSpeed: (rng() - 0.5) * 0.12,
                speedMul: 0.72 + rng() * 0.58,
                opacity: 0.16 + rng() * 0.19,
                seed: rng() * 10.0,
                tintWeight: Math.max(0, 1.0 - radNorm * 1.45),
                r: tmpCol.r * dim,
                g: tmpCol.g * dim,
                b: tmpCol.b * dim,
            });
            this.cloudOrder[i] = i;
        }
        this.scene.add(this.cloudMesh);
    }

    /** Katman 3A: ~520 gerçek 3B paralaks yıldız (hıza göre kısa yumuşak kuyruklu parlak çekirdek). */
    private buildParallaxStars(): void {
        const rng = seeded(0x9b2c17);
        const N = HYPERSPACE_CONFIG.starCount;

        // Çapraz iki ince düzlem → her bakış açısından hacimli kısa kuyruklu yıldız
        const p1 = new THREE.PlaneGeometry(1, 1);
        p1.rotateX(Math.PI / 2); // Y -> Z: vUv.y = 1 önde (+Z), 0 arkada (-Z)
        const p2 = new THREE.PlaneGeometry(1, 1);
        p2.rotateY(Math.PI / 2);
        p2.rotateX(Math.PI / 2);
        const geo = mergeTwoSimpleGeos(p1, p2);
        p1.dispose();
        p2.dispose();

        const colors = new Float32Array(N * 3);
        const hdrs = new Float32Array(N);
        const c = new THREE.Color();
        // Gerçekçi yıldız renkleri: sıcak turuncu/kehribar, soğuk beyaz, açık mavi
        const starPalette = [0xffbe7a, 0xffd29e, 0xfff5e6, 0xeef5ff, 0xd8ecff, 0x9ecbff];
        const spanZ = HYPERSPACE_CONFIG.zNear - HYPERSPACE_CONFIG.zFar;

        for (let i = 0; i < N; i++) {
            const ang = rng() * Math.PI * 2;
            const rad = HYPERSPACE_CONFIG.starInnerR + Math.pow(rng(), 0.78) * (HYPERSPACE_CONFIG.starOuterR - HYPERSPACE_CONFIG.starInnerR);
            const speed = HYPERSPACE_CONFIG.starSpeedMin + rng() * (HYPERSPACE_CONFIG.starSpeedMax - HYPERSPACE_CONFIG.starSpeedMin);
            this.starsData.push({
                ang,
                rad,
                z: HYPERSPACE_CONFIG.zFar + rng() * spanZ,
                speed,
                width: 0.75 + Math.pow(rng(), 2.0) * 1.55,
                baseLen: 4.5 + (speed / HYPERSPACE_CONFIG.starSpeedMax) * 14.0,
            });
            c.setHex(starPalette[Math.floor(rng() * starPalette.length)]);
            colors[i * 3] = c.r;
            colors[i * 3 + 1] = c.g;
            colors[i * 3 + 2] = c.b;
            // Sadece yıldız çekirdekleri HDR > 1.15 → seçici bloom
            hdrs[i] = 1.25 + Math.pow(rng(), 1.8) * 1.1;
        }
        geo.setAttribute('aColor', new THREE.InstancedBufferAttribute(colors, 3));
        geo.setAttribute('aHdr', new THREE.InstancedBufferAttribute(hdrs, 1));

        const mat = new THREE.ShaderMaterial({
            vertexShader: PARALLAX_STAR_VS,
            fragmentShader: PARALLAX_STAR_FS,
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
        });

        this.starsMesh = new THREE.InstancedMesh(geo, mat, N);
        this.starsMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.starsMesh.frustumCulled = false;
        this.starsMesh.renderOrder = 10;
        this.scene.add(this.starsMesh);
    }

    /** Katman 3B: ~72 çok seyrek, ince altın (#f5c451) "Öz" toz zerresi. */
    private buildOzDust(): void {
        const rng = seeded(0x02a741);
        const N = HYPERSPACE_CONFIG.ozDustCount;
        const geo = new THREE.PlaneGeometry(1, 1);
        const phases = new Float32Array(N);
        const spanZ = HYPERSPACE_CONFIG.zNear - HYPERSPACE_CONFIG.zFar;

        for (let i = 0; i < N; i++) {
            phases[i] = rng();
            this.ozData.push({
                ang: rng() * Math.PI * 2,
                rad: 22 + Math.pow(rng(), 0.72) * 195,
                z: HYPERSPACE_CONFIG.zFar + rng() * spanZ,
                speed: HYPERSPACE_CONFIG.ozSpeedMin + rng() * (HYPERSPACE_CONFIG.ozSpeedMax - HYPERSPACE_CONFIG.ozSpeedMin),
                size: 1.4 + rng() * 2.4,
                phase: phases[i] * Math.PI * 2,
                driftAmp: 3.0 + rng() * 7.5,
            });
        }
        geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));

        this.ozMat = new THREE.ShaderMaterial({
            vertexShader: OZ_DUST_VS,
            fragmentShader: OZ_DUST_FS,
            uniforms: { uZaman: { value: 0 } },
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
        });

        this.ozMesh = new THREE.InstancedMesh(geo, this.ozMat, N);
        this.ozMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.ozMesh.frustumCulled = false;
        this.ozMesh.renderOrder = 11;
        this.scene.add(this.ozMesh);
    }

    /** Katman 4: Merkezde dinamik hedef yıldız (tüm yıldız türleri + beyaz cüce + nötron + kara delik). */
    private buildTargetStar(atlas: VfxTextureAtlas): void {
        this.targetCoreMat = new THREE.MeshBasicMaterial({ color: 0xfff0cc, toneMapped: false });
        this.targetCore = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 24), this.targetCoreMat);
        this.targetCore.renderOrder = 14;

        const hale = haleDokusu();
        this.targetHalo1 = new THREE.Sprite(
            new THREE.SpriteMaterial({
                map: hale,
                color: 0xe8b95c,
                transparent: true,
                opacity: 0.9,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                toneMapped: false,
            }),
        );
        this.targetHalo1.scale.set(135, 135, 1);
        this.targetHalo1.renderOrder = 13;

        this.targetHalo2 = new THREE.Sprite(
            new THREE.SpriteMaterial({
                map: hale,
                color: 0xe8b95c,
                transparent: true,
                opacity: 0.28,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                toneMapped: false,
            }),
        );
        this.targetHalo2.scale.set(310, 310, 1);
        this.targetHalo2.renderOrder = 12;

        // Yatay anamorfik mercek parlaması (Beyaz Cüce & hafif Nötron/Mavi)
        this.targetAnamorphicMat = new THREE.ShaderMaterial({
            vertexShader: ANAMORPHIC_VS,
            fragmentShader: ANAMORPHIC_FS,
            uniforms: {
                uRenk: { value: new THREE.Color(0xc2ecff) },
                uGuc: { value: 0 },
            },
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
        });
        this.targetAnamorphic = new THREE.Mesh(new THREE.PlaneGeometry(420, 72), this.targetAnamorphicMat);
        this.targetAnamorphic.renderOrder = 16;
        this.targetAnamorphic.visible = false;

        // İki yana uzanan titreşimli kutup jet konileri (Nötron & ince Beyaz Cüce)
        this.targetJetMat = new THREE.ShaderMaterial({
            vertexShader: JET_VS,
            fragmentShader: JET_FS,
            uniforms: {
                uNoise: { value: atlas.noise },
                uRenk: { value: new THREE.Color(0x4ae0ff) },
                uZaman: { value: 0 },
                uGuc: { value: 0 },
            },
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
        });
        const jetGeo = new THREE.CylinderGeometry(16, 2.2, 230, 18, 1, true);
        jetGeo.translate(0, 115, 0);
        this.targetJetTop = new THREE.Mesh(jetGeo, this.targetJetMat);
        this.targetJetBot = new THREE.Mesh(jetGeo, this.targetJetMat);
        this.targetJetBot.rotation.z = Math.PI;
        this.targetJetTop.renderOrder = this.targetJetBot.renderOrder = 15;
        this.targetJetTop.visible = this.targetJetBot.visible = false;

        // Kara Delik: zifiri siyah olay ufku + Einstein kütleçekimsel merceklenme halkası
        this.targetBlackHoleCore = new THREE.Mesh(
            new THREE.SphereGeometry(21, 32, 24),
            new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false }),
        );
        this.targetBlackHoleCore.renderOrder = 20;
        this.targetBlackHoleCore.visible = false;

        this.targetEinsteinMat = new THREE.ShaderMaterial({
            vertexShader: EINSTEIN_VS,
            fragmentShader: EINSTEIN_FS,
            uniforms: {
                uZaman: { value: 0 },
                uGuc: { value: 0 },
            },
            transparent: true,
            depthWrite: false,
            blending: THREE.NormalBlending,
        });
        this.targetEinstein = new THREE.Mesh(new THREE.PlaneGeometry(128, 128), this.targetEinsteinMat);
        this.targetEinstein.renderOrder = 19;
        this.targetEinstein.visible = false;

        this.targetGroup.add(
            this.targetHalo2,
            this.targetHalo1,
            this.targetCore,
            this.targetJetTop,
            this.targetJetBot,
            this.targetAnamorphic,
            this.targetEinstein,
            this.targetBlackHoleCore,
        );
        this.targetGroup.position.set(0, 0, -1480);
        this.scene.add(this.targetGroup);
    }

    // ---------------------------------------------------------------- Kamu API

    /** Belirli yıldız türüne göre Witchspace sıçramasını başlatır (tek başına veya Sicrama sarmalayıcısından). */
    startJump(targetType: HyperspaceTargetType, duration: number = HYPERSPACE_CONFIG.travelDuration, fallbackHex?: number): void {
        this.applyTargetPreset(targetType, fallbackHex);
        this._phase = 'breach';
        this.t = 0;
        this.travelDur = Math.max(1.2, duration);
        this.exitTriggered = false;
        this.pendingShock = true;
    }

    /** Çıkış fazını manuel tetikler (harici kullanım / testler için). */
    triggerExit(): void {
        if (this._phase === 'idle' || this._phase === 'exit') return;
        this.exitTriggered = true;
        this._phase = 'exit';
        this.t = 0;
        this.pendingShock = true;
    }

    /** Şarj (hazırlık) fazını günceller (0..1 arası güç). */
    updateCharge(delta: number, remainingSec: number, targetType: HyperspaceTargetType, fallbackHex?: number): void {
        this.applyTargetPreset(targetType, fallbackHex);
        if (this._phase === 'idle') {
            this._phase = 'charge';
            this.t = 0;
        }
        this.t += delta;
        const k = THREE.MathUtils.clamp((2.6 - remainingSec) / 2.6, 0, 1);
        this.chargeUniforms.uGuc.value = remainingSec > 0 ? k * k : Math.max(0, this.chargeUniforms.uGuc.value - delta * 2.8);
        this.chargeUniforms.uZaman.value += delta * (0.45 + 1.85 * k);

        const inhale = remainingSec > 0 && remainingSec < 0.14 ? 1 : 0;
        this._effects.fovEk = remainingSec > 0 ? (inhale ? -3.5 : k * HYPERSPACE_CONFIG.chargeFovBoost) : 0;
        this._effects.chroma = remainingSec > 0 ? k * 0.0065 : 0;
        this._effects.flash = remainingSec > 0 ? THREE.MathUtils.smoothstep(0.18 - remainingSec, 0, 0.18) * 0.35 : 0;
        this._effects.bloomEk = remainingSec > 0 ? k * 0.08 : 0;
        this._effects.sarsinti = remainingSec > 0 ? k * 0.28 : 0;
        this._effects.karanlikVinyet = remainingSec > 0 ? k * 0.42 : 0;

        if (remainingSec <= 0 && this.chargeUniforms.uGuc.value <= 0.002) {
            this._phase = 'idle';
            this.resetEffects();
        }
    }

    /** Ana kare güncellemesi: modüler kullanım için isteğe bağlı harici kamera kabul eder. */
    update(delta: number, externalCamera?: THREE.PerspectiveCamera): void {
        const dt = Math.min(Math.max(0, delta), 0.1);
        this._effects.sokTetik = this.pendingShock;
        this.pendingShock = false;
        if (this._phase === 'idle' || this._phase === 'charge') return;

        this.t += dt;
        this.animTime += dt;
        const ss = THREE.MathUtils.smoothstep;

        if (this._phase === 'breach' || this._phase === 'travel') {
            this.chargeUniforms.uGuc.value = 0;
            const breachDur = HYPERSPACE_CONFIG.breachDuration;
            if (this._phase === 'breach' && this.t >= breachDur) {
                this._phase = 'travel';
            }

            const prog = THREE.MathUtils.clamp(this.t / Math.max(0.5, this.travelDur), 0, 1);
            const breachProg = THREE.MathUtils.clamp(this.t / breachDur, 0, 1);
            const exitStart = Math.max(0.65, 1 - HYPERSPACE_CONFIG.exitRushDuration / Math.max(1, this.travelDur));
            const exitRush = THREE.MathUtils.clamp((prog - exitStart) / Math.max(0.05, 1 - exitStart), 0, 1);

            // Breach halkası & kısa hız çizgileri YALNIZ giriş 0.5 sn içinde görünür
            const breachActive = breachProg < 0.999;
            this.breachMesh.visible = breachActive;
            this.breachUniforms.uProg.value = breachProg;

            // Kamera FOV, organik sallantı ve efektler
            const cam = externalCamera ?? this.camera;
            const breachKick = (1 - ss(breachProg, 0, 1)) * 7.5;
            const rushFov = exitRush * exitRush * 11.0;
            cam.fov = HYPERSPACE_CONFIG.travelFov + breachKick + rushFov;
            cam.updateProjectionMatrix();

            // Düşük frekanslı organik Witchspace sallantısı + hafif roll
            const swayScale = 1.0 - exitRush * 0.65;
            const swayX = organicNoise1D(this.animTime * 0.55, 0.4) * HYPERSPACE_CONFIG.cameraSwayAmp * swayScale;
            const swayY = organicNoise1D(this.animTime * 0.48, 2.7) * HYPERSPACE_CONFIG.cameraSwayAmp * 0.72 * swayScale;
            const roll = organicNoise1D(this.animTime * 0.34, 5.1) * HYPERSPACE_CONFIG.cameraRollAmp * swayScale;
            cam.position.set(swayX, swayY, 0);
            this._lookTarget.set(swayX * 0.25, swayY * 0.25, -400);
            cam.lookAt(this._lookTarget);
            cam.rotation.z += roll;

            // 3B Katmanları ilerlet
            const speedMul = 1.0 + (1 - breachProg) * 0.65 + exitRush * 1.25;
            this.updateSceneLayers(dt, prog, exitRush, speedMul, cam);

            // Post-processing: yolculuk boyunca sakin & karanlık; sadece kırılma ve son çıkış parlar
            const breachImpulse = 1 - ss(breachProg, 0.05, 0.95);
            const exitFlash = Math.pow(exitRush, 3.0) * (this.preset.blackHole ? 0.38 : 0.92);
            this._effects.flash = Math.max(breachImpulse * 0.42, exitFlash);
            this._effects.chroma = HYPERSPACE_CONFIG.chromaBase + breachImpulse * 0.013 + exitRush * 0.011;
            this._effects.bloomEk = breachImpulse * 0.22 + Math.pow(exitRush, 2.4) * (this.preset.blackHole ? 0.12 : 0.42);
            this._effects.fovEk = 0;
            this._effects.sarsinti = 0.08 + breachImpulse * 0.45 + exitRush * 0.35;
            this._effects.karanlikVinyet = HYPERSPACE_CONFIG.darkVignette * (1 - exitRush * 0.65);

            // Harici kullanımda süre bitince çıkışı otomatik tetikle
            if (externalCamera && !this.exitTriggered && this.t >= this.travelDur) {
                this.triggerExit();
            }
            return;
        }

        if (this._phase === 'exit') {
            this.breachMesh.visible = false;
            const dur = HYPERSPACE_CONFIG.exitSettleDuration;
            const k = THREE.MathUtils.clamp(this.t / dur, 0, 1);
            const fade = 1 - ss(k, 0.06, 1.0);
            this._effects.flash = k < 0.14 ? (this.preset.blackHole ? 0.32 : 0.88) : fade * (this.preset.blackHole ? 0.28 : 0.85);
            this._effects.chroma = fade * 0.011;
            this._effects.bloomEk = fade * (this.preset.blackHole ? 0.14 : 0.36);
            // FOV'un normal Supercruise görünümüne sertçe oturması
            this._effects.fovEk = HYPERSPACE_CONFIG.exitFovKick * Math.pow(fade, 1.6);
            this._effects.sarsinti = fade * 0.62;
            this._effects.karanlikVinyet = fade * 0.4;
            if (k >= 1) {
                this._phase = 'idle';
                this.resetEffects();
            }
        }
    }

    render(renderer: THREE.WebGLRenderer, aspect: number): void {
        if (this._phase === 'idle') return;
        if (this.isCovering) {
            if (Math.abs(this.camera.aspect - aspect) > 0.001) {
                this.camera.aspect = aspect;
                this.camera.updateProjectionMatrix();
            }
            this.breachUniforms.uAspect.value = aspect;
            renderer.clear();
            renderer.render(this.scene, this.camera);
            return;
        }
        if (this._phase === 'charge' && this.chargeUniforms.uGuc.value > 0.002) {
            renderer.getDrawingBufferSize(this.chargeUniforms.uCoz.value);
            renderer.render(this.chargeScene, this.chargeCamera);
        }
    }

    dispose(): void {
        this.farStars.geometry.dispose();
        (this.farStars.material as THREE.Material).dispose();
        for (let i = 0; i < this.shellMeshes.length; i++) {
            this.shellMeshes[i].geometry.dispose();
            this.shellMats[i].dispose();
        }
        this.cloudMesh.geometry.dispose();
        this.cloudMat.dispose();
        this.starsMesh.geometry.dispose();
        (this.starsMesh.material as THREE.Material).dispose();
        this.ozMesh.geometry.dispose();
        this.ozMat.dispose();
        this.targetCore.geometry.dispose();
        this.targetCoreMat.dispose();
        this.targetHalo1.material.dispose();
        this.targetHalo2.material.dispose();
        this.targetAnamorphic.geometry.dispose();
        this.targetAnamorphicMat.dispose();
        this.targetJetTop.geometry.dispose();
        this.targetJetMat.dispose();
        this.targetBlackHoleCore.geometry.dispose();
        (this.targetBlackHoleCore.material as THREE.Material).dispose();
        this.targetEinstein.geometry.dispose();
        this.targetEinsteinMat.dispose();
        this.breachMesh.geometry.dispose();
        (this.breachMesh.material as THREE.Material).dispose();
    }

    // ---------------------------------------------------------------- İç Güncelleme (Zero-Alloc)

    private applyTargetPreset(targetType: HyperspaceTargetType, fallbackHex?: number): void {
        const p = STAR_PRESETS[targetType] ?? STAR_PRESETS.sari;
        this.preset = p;
        const coreHex = p.blackHole ? 0x000000 : (p.coreHex || fallbackHex || 0xfff0cc);
        this.targetColor.setHex(coreHex);
        this.targetTint.setHex(p.tintHex);

        this.chargeUniforms.uRenk.value.copy(p.blackHole ? this.targetTint : this.targetColor);
        this.breachUniforms.uRenk.value.copy(p.blackHole ? this.targetTint : this.targetColor);

        this.cloudMat.uniforms.uTargetTint.value.copy(this.targetTint);
        this.cloudMat.uniforms.uTargetTintAmt.value = p.tintAmount;
        for (const sm of this.shellMats) {
            sm.uniforms.uTargetTint.value.copy(this.targetTint);
            sm.uniforms.uTargetTintAmt.value = p.tintAmount;
        }

        // Dinamik hedef yıldız donanımını önayara göre kur
        const isBh = p.blackHole;
        this.targetCore.visible = !isBh;
        this.targetBlackHoleCore.visible = isBh;
        this.targetEinstein.visible = isBh;
        this.targetEinsteinMat.uniforms.uGuc.value = isBh ? 1.0 : 0.0;

        if (!isBh) {
            this.targetCoreMat.color.setHex(p.coreHex).multiplyScalar(p.coreHdr);
            this.targetCore.scale.setScalar(p.coreRadius);
        }
        this.targetHalo1.material.color.setHex(p.coronaHex).multiplyScalar(isBh ? 0.45 : 1.18);
        this.targetHalo2.material.color.setHex(p.coronaHex).multiplyScalar(isBh ? 0.25 : 0.85);
        this.targetHalo1.scale.setScalar(135 * p.haloScale);
        this.targetHalo2.scale.setScalar(310 * p.haloScale);
        this.targetHalo1.visible = !isBh;
        this.targetHalo2.visible = !isBh;

        this.targetAnamorphic.visible = p.anamorphic > 0.01;
        this.targetAnamorphicMat.uniforms.uRenk.value.setHex(p.anamorphicHex);
        this.targetAnamorphicMat.uniforms.uGuc.value = p.anamorphic;

        const hasJets = p.jets > 0.01;
        this.targetJetTop.visible = this.targetJetBot.visible = hasJets;
        this.targetJetMat.uniforms.uRenk.value.setHex(p.jetHex);
        this.targetJetMat.uniforms.uGuc.value = p.jets;
        const jetWidth = p.jets >= 0.8 ? 1.0 : 0.55;
        const jetLen = p.jets >= 0.8 ? 1.15 : 0.72;
        this.targetJetTop.scale.set(jetWidth, jetLen, jetWidth);
        this.targetJetBot.scale.set(jetWidth, jetLen, jetWidth);
    }

    private updateSceneLayers(dt: number, prog: number, exitRush: number, speedMul: number, cam: THREE.PerspectiveCamera): void {
        const zFar = HYPERSPACE_CONFIG.zFar;
        const zNear = HYPERSPACE_CONFIG.zNear;
        const spanZ = zNear - zFar;

        // Katman 2B: Derin atmosfer kabukları (ileri akan 3D Simplex + tutarlı dönüş)
        for (let k = 0; k < this.shellMats.length; k++) {
            this.shellMats[k].uniforms.uZaman.value = this.animTime;
            this.shellMeshes[k].rotation.z = this.animTime * (k === 0 ? 0.016 : 0.022);
        }

        // Katman 2A: 128 hacimsel 3B nebula bulut billboard'u (arkadan öne sıralı, NormalBlending)
        this.cloudMat.uniforms.uZaman.value = this.animTime;
        const cCount = this.cloudData.length;
        for (let i = 0; i < cCount; i++) {
            const c = this.cloudData[i];
            c.z += HYPERSPACE_CONFIG.cloudSpeed * c.speedMul * speedMul * dt;
            if (c.z > zNear) {
                c.z -= spanZ;
                c.ang += 0.71;
            }
            c.rot += c.rotSpeed * dt;
        }
        // Z artan sırada insertion sort (arkadan öne — neredeyse sıralı olduğu için O(N), sıfır tahsis)
        for (let i = 1; i < cCount; i++) {
            const key = this.cloudOrder[i];
            const kz = this.cloudData[key].z;
            let j = i - 1;
            while (j >= 0 && this.cloudData[this.cloudOrder[j]].z > kz) {
                this.cloudOrder[j + 1] = this.cloudOrder[j];
                j--;
            }
            this.cloudOrder[j + 1] = key;
        }
        const camQ = cam.quaternion;
        for (let slot = 0; slot < cCount; slot++) {
            const c = this.cloudData[this.cloudOrder[slot]];
            this._v3.set(Math.cos(c.ang) * c.rad, Math.sin(c.ang) * c.rad, c.z);
            this._qRoll.setFromAxisAngle(this._axisZ, c.rot);
            this._q.copy(camQ).multiply(this._qRoll);
            this._s3.set(c.scale, c.scale, 1);
            this._m4.compose(this._v3, this._q, this._s3);
            this.cloudMesh.setMatrixAt(slot, this._m4);

            const o3 = slot * 3;
            this.cloudColors[o3] = c.r;
            this.cloudColors[o3 + 1] = c.g;
            this.cloudColors[o3 + 2] = c.b;
            const o4 = slot * 4;
            this.cloudParams[o4] = c.opacity * (1 - exitRush * 0.55);
            this.cloudParams[o4 + 1] = c.seed;
            this.cloudParams[o4 + 2] = c.tintWeight;
            this.cloudParams[o4 + 3] = 0;
        }
        this.cloudMesh.instanceMatrix.needsUpdate = true;
        this.cloudColorAttr.needsUpdate = true;
        this.cloudParamAttr.needsUpdate = true;

        // Katman 3A: ~520 3B paralaks yıldız (hıza göre kısa kuyruklu çekirdek)
        const sCount = this.starsData.length;
        this._q.identity();
        for (let i = 0; i < sCount; i++) {
            const s = this.starsData[i];
            const depthBoost = 0.7 + 0.65 * Math.max(0, (s.z - zFar) / spanZ);
            s.z += s.speed * speedMul * depthBoost * dt;
            if (s.z > zNear) {
                s.z -= spanZ;
                s.ang += 1.13;
            }
            this._v3.set(Math.cos(s.ang) * s.rad, Math.sin(s.ang) * s.rad, s.z);
            const stretch = s.baseLen * (0.75 + speedMul * 0.45);
            this._s3.set(s.width, s.width, stretch);
            this._m4.compose(this._v3, this._q, this._s3);
            this.starsMesh.setMatrixAt(i, this._m4);
        }
        this.starsMesh.instanceMatrix.needsUpdate = true;

        // Katman 3B: ~72 seyrek ince altın "Öz" toz zerresi
        this.ozMat.uniforms.uZaman.value = this.animTime;
        const oCount = this.ozData.length;
        for (let i = 0; i < oCount; i++) {
            const o = this.ozData[i];
            o.z += o.speed * speedMul * dt;
            if (o.z > zNear) {
                o.z -= spanZ;
                o.ang += 0.97;
            }
            const flutter = Math.sin(this.animTime * 1.3 + o.phase) * o.driftAmp;
            const flutterY = Math.cos(this.animTime * 1.1 + o.phase * 1.4) * o.driftAmp;
            this._v3.set(Math.cos(o.ang) * o.rad + flutter, Math.sin(o.ang) * o.rad + flutterY, o.z);
            this._s3.set(o.size, o.size, 1);
            this._m4.compose(this._v3, camQ, this._s3);
            this.ozMesh.setMatrixAt(i, this._m4);
        }
        this.ozMesh.instanceMatrix.needsUpdate = true;

        // Katman 4: Merkezdeki dinamik hedef yıldız — yolculukta sakin büyür, çıkışta üstel olarak kameraya fırlar
        const cruiseZ = THREE.MathUtils.lerp(-1480, -760, prog * prog);
        const rushPow = Math.pow(exitRush, 3.2);
        const starZ = THREE.MathUtils.lerp(cruiseZ, -58, rushPow);
        this.targetGroup.position.set(0, 0, starZ);

        const cruiseScale = 0.28 + Math.pow(prog, 1.8) * 0.92;
        const rushScale = cruiseScale + rushPow * (this.preset.blackHole ? 5.5 : 10.5);
        this.targetGroup.scale.setScalar(rushScale);

        if (this.preset.jets > 0.01) {
            this.targetJetMat.uniforms.uZaman.value = this.animTime;
            const tilt = 0.24 + Math.sin(this.animTime * 2.1) * 0.04;
            this.targetJetTop.rotation.z = tilt;
            this.targetJetBot.rotation.z = Math.PI + tilt;
            this.targetJetTop.rotation.y = this.animTime * 1.8;
            this.targetJetBot.rotation.y = -this.animTime * 1.8;
        }
        if (this.preset.blackHole) {
            this.targetEinsteinMat.uniforms.uZaman.value = this.animTime;
            this.targetEinstein.quaternion.copy(camQ);
        }
        if (this.preset.anamorphic > 0.01) {
            this.targetAnamorphic.quaternion.copy(camQ);
        }
    }

    private resetEffects(): void {
        this._effects.chroma = 0;
        this._effects.flash = 0;
        this._effects.bloomEk = 0;
        this._effects.fovEk = 0;
        this._effects.sarsinti = 0;
        this._effects.karanlikVinyet = 0;
        this._effects.sokTetik = false;
        this.breachMesh.visible = false;
    }
}

// ---------------------------------------------------------------- İki Basit Geometriyi Birleştir (Kurulumda 1 kez)

function mergeTwoSimpleGeos(a: THREE.BufferGeometry, b: THREE.BufferGeometry): THREE.BufferGeometry {
    const posA = a.attributes.position as THREE.BufferAttribute;
    const posB = b.attributes.position as THREE.BufferAttribute;
    const uvA = a.attributes.uv as THREE.BufferAttribute;
    const uvB = b.attributes.uv as THREE.BufferAttribute;
    const idxA = a.index!;
    const idxB = b.index!;

    const pos = new Float32Array((posA.count + posB.count) * 3);
    pos.set(posA.array as Float32Array, 0);
    pos.set(posB.array as Float32Array, posA.count * 3);

    const uv = new Float32Array((uvA.count + uvB.count) * 2);
    uv.set(uvA.array as Float32Array, 0);
    uv.set(uvB.array as Float32Array, uvA.count * 2);

    const idx = new Uint16Array(idxA.count + idxB.count);
    for (let i = 0; i < idxA.count; i++) idx[i] = idxA.getX(i);
    for (let i = 0; i < idxB.count; i++) idx[idxA.count + i] = idxB.getX(i) + posA.count;

    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    out.setIndex(new THREE.BufferAttribute(idx, 1));
    return out;
}

// ---------------------------------------------------------------- Sicrama Sarmalayıcı (Mevcut Oyun İmzası)

export class Sicrama {
    readonly efekt: HyperspaceEffect;
    private sj = 0;
    private manuelOnizleme = false;

    constructor(atlas: VfxTextureAtlas) {
        this.efekt = new HyperspaceEffect(atlas);
    }

    /** Ekranı 3B Witchspace tamamen örtüyor mu. */
    get ortuyor(): boolean {
        return this.efekt.isCovering;
    }

    get etki(): SicramaEtki {
        return this.efekt.effects;
    }

    /** Test/önizleme için belirli yıldız türüne doğrudan Witchspace başlatır (sunucu akışından bağımsız). */
    onizle(tur: HyperspaceTargetType, sure: number = HYPERSPACE_CONFIG.travelDuration): void {
        this.manuelOnizleme = true;
        this.efekt.startJump(tur, sure);
    }

    guncelle(dt: number, sarj: number, yolda: number, yildizTur: StarType, renk: number): void {
        if (this.manuelOnizleme) {
            this.efekt.update(dt, this.efekt.camera);
            if (this.efekt.phase === 'idle') this.manuelOnizleme = false;
            return;
        }

        this.sj = sarj <= 0 ? 0 : Math.abs(sarj - this.sj) > 0.25 ? sarj : Math.max(0.01, this.sj - dt);
        sarj = this.sj;

        if (yolda > 0 && !this.efekt.isCovering) {
            this.efekt.startJump(yildizTur, Math.max(yolda, 0.8), renk);
        } else if (yolda <= 0 && this.efekt.isCovering) {
            this.efekt.triggerExit();
        } else if (sarj > 0 && (this.efekt.phase === 'idle' || this.efekt.phase === 'charge')) {
            this.efekt.updateCharge(dt, sarj, yildizTur, renk);
            return;
        } else if (this.efekt.phase === 'charge') {
            this.efekt.updateCharge(dt, 0, yildizTur, renk);
            return;
        }

        this.efekt.update(dt);
    }

    ciz(r: THREE.WebGLRenderer, aspect: number): void {
        this.efekt.render(r, aspect);
    }

    dispose(): void {
        this.efekt.dispose();
    }
}
