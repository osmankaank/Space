// Geminin ağırlığı gözle: ivmeye göre yatış ve yunuslama, iticilerin kısa püskürtmesi, motor alevi.
// Hepsi görseldir; konumu ve hızı supercruise.ts belirler.

import * as THREE from 'three';

const YAY = 9;                 // 1/sn, kritik sönüm
const RCS_SONUM = 0.06;        // sn

/** Kritik sönümlü yay, tam çözüm: dt ne olursa olsun kararlı. */
const yay = (s: { x: number; v: number }, hedef: number, dt: number): number => {
    const d = s.x - hedef, e = Math.exp(-YAY * dt), b = (s.v + YAY * d) * dt;
    s.x = hedef + (d + b) * e;
    s.v = (s.v - YAY * b) * e;
    return s.x;
};

export class GemiTepki {
    private once: { vx: number; vz: number; yon: number } | null = null;
    private z = { x: 0, v: 0 };
    private x = { x: 0, v: 0 };
    private rcs: [number, number, number, number] = [0, 0, 0, 0];

    /** Hız (br/sn, dünya) ve burun yönünden; `rcs` gövdenin yerel +x, −x, +z, −z yüzündeki iticiler, 0..1. */
    adim(dt: number, vx: number, vz: number, yon: number): { yatis: number; yunus: number; rcs: [number, number, number, number] } {
        const o = this.once ?? { vx, vz, yon };
        this.once = { vx, vz, yon };
        const s = Math.max(dt, 1e-3), ax = (vx - o.vx) / s, az = (vz - o.vz) / s, c = Math.cos(yon), n = Math.sin(yon);
        const yan = ax * c - az * n, ileri = ax * n + az * c;
        let donus = (yon - o.yon) % (Math.PI * 2);
        if (donus > Math.PI) donus -= Math.PI * 2;
        if (donus < -Math.PI) donus += Math.PI * 2;
        const kis = THREE.MathUtils.clamp;
        const yatis = yay(this.z, kis(-yan * 0.0009 - donus / s * 0.05, -0.6, 0.6), dt);
        const yunus = yay(this.x, kis(-ileri * 0.00022, -0.16, 0.16), dt);
        [yan < 0 ? -yan : 0, yan > 0 ? yan : 0, ileri < 0 ? -ileri : 0, ileri > 0 ? ileri : 0].forEach((g, i) => {
            const h = kis((g - 60) / 700, 0, 1);
            this.rcs[i] = h > 0 ? Math.max(h, this.rcs[i] * Math.exp(-dt / RCS_SONUM)) : this.rcs[i] * Math.exp(-dt / RCS_SONUM);
            if (this.rcs[i] < 0.01) this.rcs[i] = 0;
        });
        return { yatis, yunus, rcs: this.rcs };
    }
}

// ---------------------------------------------------------------- soketler

/** Modelin bağlantı noktaları, kökün yerel uzayında. */
export interface Soket { motor: THREE.Vector3[]; namlu: THREE.Vector3[]; rcs: THREE.Vector3[] }

/** `motor_*` (ya da DarkOrbit'in `engine*`), `namlu_*`, `rcs_*` düğümleri; yoksa gövde kutusunun arkası, önü ve yanları. */
export function soketBul(kok: THREE.Object3D): Soket {
    kok.updateMatrixWorld(true);
    const ters = kok.matrixWorld.clone().invert();
    const ara = (desen: RegExp): THREE.Vector3[] => {
        const out: THREE.Vector3[] = [];
        kok.traverse(o => { if (desen.test(o.name)) out.push(o.getWorldPosition(new THREE.Vector3()).applyMatrix4(ters)); });
        return out;
    };
    const kutu = new THREE.Box3().setFromObject(kok);
    if (kutu.isEmpty()) kutu.set(new THREE.Vector3(), new THREE.Vector3());
    else kutu.applyMatrix4(ters);
    const m = kutu.getCenter(new THREE.Vector3()), { min, max } = kutu;
    const ya = (v: THREE.Vector3[], ...yedek: [number, number, number][]) => (v.length ? v : yedek.map(y => new THREE.Vector3(...y)));
    return {
        motor: ya(ara(/^(motor_|engine)/i), [m.x, m.y, min.z]),
        namlu: ya(ara(/^namlu_/i), [m.x, m.y, max.z]),
        rcs: ya(ara(/^rcs_/i), [max.x, m.y, m.z], [min.x, m.y, m.z], [m.x, m.y, max.z], [m.x, m.y, min.z]),
    };
}

// ---------------------------------------------------------------- motor alevi

const ALEV_VS = /* glsl */ `
attribute vec3 yer;
uniform float uBoy, uEn;
varying vec2 vP;
void main() {
    // Egzoz eksenine dizili, kameraya dönen dörtgen: her açıdan ince bir alev
    vec4 m0 = modelViewMatrix * vec4(yer, 1.0);
    vec3 eks = normalize((modelViewMatrix * vec4(0.0, 0.0, -1.0, 0.0)).xyz);
    vec3 yan = normalize(cross(eks, normalize(m0.xyz)) + vec3(1e-5));
    vP = vec2(position.x, position.y * 0.5 + 0.5);
    gl_Position = projectionMatrix * vec4(m0.xyz + eks * (vP.y * (uBoy + uEn) - uEn) + yan * vP.x * uEn * 1.6, 1.0);
}`;

const ALEV_FS = /* glsl */ `
precision highp float;
uniform float uBoy, uEn, uGuc, uT;
uniform vec3 uRenk;
varying vec2 vP;
float h21(vec2 p) { p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
float gn(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}
void main() {
    float bas = uEn / (uBoy + uEn);                       // ağız: dörtgenin başından bu kadar içeride
    float y = (vP.y - bas) / (1.0 - bas), u = vP.x * 1.6;
    float t = gn(vec2(u * 2.2, y * 3.0 - uT * 17.0));
    float kor = exp(-u * u * 5.0 - y * y * (uBoy * uBoy) / (uEn * uEn) * 2.6);   // nozul ağzı her zaman kor
    float y0 = clamp(y, 0.0, 1.0), acik = step(0.0, y);
    float en = mix(0.62, 0.10, pow(max(y0, 1e-4), 0.65)) * (0.86 + 0.28 * t);
    float dis = exp(-u * u / (en * en)) * pow(max(1.0 - y0, 1e-4), 1.7) * acik;
    float ic = exp(-u * u / (en * en * 0.10)) * pow(max(1.0 - y0 * 1.25, 1e-4), 1.2) * step(y0, 0.8) * acik;
    float boncuk = 0.75 + 0.45 * cos(y0 * uBoy / uEn * 2.4 - uT * 3.0) * smoothstep(0.75, 0.1, y0);
    vec3 c = uRenk * (dis * 0.85 + kor * 0.7) * (0.35 + 0.65 * uGuc) + vec3(0.80, 0.93, 1.0) * ic * boncuk * 2.2 * uGuc + vec3(1.0, 0.85, 0.65) * kor * 0.5;
    gl_FragColor = vec4(c, 1.0);
}`;

/** Bir geminin bütün motorları: tek dörtgen demeti, tek çizim çağrısı. */
export class MotorAlevi {
    readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
    private guc = 0;

    constructor(motorlar: readonly THREE.Vector3[], private en: number, renk: number) {
        const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(2, 2);
        g.index = b.index;
        g.setAttribute('position', b.attributes.position);
        g.setAttribute('yer', new THREE.InstancedBufferAttribute(new Float32Array(motorlar.flatMap(m => [m.x, m.y, m.z])), 3));
        g.instanceCount = motorlar.length;
        this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
            vertexShader: ALEV_VS, fragmentShader: ALEV_FS,
            uniforms: { uBoy: { value: 1 }, uEn: { value: en }, uGuc: { value: 0 }, uT: { value: 0 }, uRenk: { value: new THREE.Color(renk) } },
            transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        }));
        this.mesh.frustumCulled = false;
        this.mesh.renderOrder = 11;
    }

    /** `hedef`: 0 boşta (yalnız kor), 1 tam yol, üstü hızlı uçuş. */
    guncelle(dt: number, t: number, hedef: number): void {
        this.guc += (hedef - this.guc) * (1 - Math.exp(-(hedef > this.guc ? 14 : 7) * dt));
        const u = this.mesh.material.uniforms;
        u.uGuc.value = Math.min(1.6, this.guc);
        u.uBoy.value = this.en * (1.2 + 5.5 * this.guc);
        u.uT.value = t % 600;
    }
}
