// Işıklı her şey tek çizim çağrısında: mermi, ışın, motor alevi, elektrik, kanca ipi. Her kare basla → ekle… → bitir.

import * as THREE from 'three';

export const ISIK = { mermi: 0, top: 1, cizgi: 2, isin: 3, alev: 4, ip: 5, halka: 6 } as const;
const KAP = 2600;

const VS = /* glsl */ `
attribute vec4 iYer;   // x, y, z, açı
attribute vec4 iOlcu;  // yarım en, yarım boy, tür, tohum
attribute vec4 iRenk;  // rgb, güç
varying vec2 vP; varying vec4 vR; varying vec3 vO;
void main() {
  vP = position.xy; vR = iRenk; vO = vec3(iOlcu.z, iOlcu.w, iOlcu.y / max(iOlcu.x, 0.01));
  float s = sin(iYer.w), c = cos(iYer.w);
  vec2 l = vec2(position.x * iOlcu.x, position.y * iOlcu.y);
  gl_Position = projectionMatrix * viewMatrix * vec4(iYer.x + l.x * c + l.y * s, iYer.y, iYer.z - l.x * s + l.y * c, 1.0);
}`;
const FS = /* glsl */ `
precision highp float;
uniform float uT;
varying vec2 vP; varying vec4 vR; varying vec3 vO;
float h21(vec2 p) { p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
float gn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y); }
void main() {
  float x = abs(vP.x), y = vP.y, a = 0.0, ic = 0.0;
  if (vO.x < 0.5) {            // mermi: önü parlak damla
    float g = smoothstep(-1.0, 0.7, y) * smoothstep(1.0, 0.82, y), w = mix(0.35, 1.0, smoothstep(-1.0, 0.6, y));
    a = exp(-x * x * 7.0 / (w * w)) * g; ic = exp(-x * x * 40.0) * smoothstep(-0.4, 0.8, y) * smoothstep(1.0, 0.86, y);
  } else if (vO.x < 1.5) {     // top: kaynayan küre
    float d = length(vP), n = gn(vP * 3.0 + vec2(uT * 3.0, vO.y * 9.0)) * 0.5 + gn(vP * 6.0 - uT * 4.0) * 0.5;
    a = smoothstep(1.0, 0.25, d) * (0.55 + 0.6 * n); ic = smoothstep(0.55, 0.1, d + (n - 0.5) * 0.4);
  } else if (vO.x < 2.5) {     // çizgi: sönen iz
    a = exp(-x * x * 5.0) * smoothstep(1.0, 0.97, abs(y)); ic = exp(-x * x * 60.0) * smoothstep(1.0, 0.97, abs(y));
  } else if (vO.x < 3.5) {     // ışın: akan hüzme
    float n = gn(vec2(vP.x * 2.0, y * vO.z * 0.5 - uT * 22.0));
    a = exp(-x * x * 6.0) * (0.7 + 0.5 * n); ic = exp(-x * x * 55.0);
  } else if (vO.x < 4.5) {     // alev: -1 kök, 1 uç
    float k = clamp((y + 1.0) * 0.5, 0.0, 1.0), n = gn(vec2(vP.x * 2.4 + vO.y, k * 3.5 - uT * 13.0 + vO.y * 5.0)), w = mix(0.95, 0.15, k);
    a = exp(-x * x * 3.2 / (w * w)) * pow(1.0 - k, 1.35) * (0.65 + 0.7 * n) * smoothstep(0.0, 0.05, k); ic = exp(-x * x * 14.0 / (w * w)) * pow(1.0 - k, 3.0);
  } else if (vO.x < 5.5) {     // ip: örgülü tel
    float o = sin(y * vO.z * 1.4) * 0.35; a = smoothstep(0.5, 0.1, abs(vP.x - o)) * 0.9 + smoothstep(0.5, 0.1, abs(vP.x + o)) * 0.9;
  } else { float d = length(vP), k = vO.y; a = smoothstep(k, 0.0, abs(d - 1.0 + k)) * step(d, 1.0); a *= a; ic = a * 0.35; }
  vec3 c = mix(vR.rgb, vec3(1.0, 0.98, 0.94), clamp(ic, 0.0, 1.0) * 0.85);
  gl_FragColor = vec4(c * (a + ic * 1.3) * vR.a, 0.0);
}`;

export class IsikCiz {
    private yer = new THREE.InstancedBufferAttribute(new Float32Array(KAP * 4), 4).setUsage(THREE.DynamicDrawUsage);
    private olcu = new THREE.InstancedBufferAttribute(new Float32Array(KAP * 4), 4).setUsage(THREE.DynamicDrawUsage);
    private renk = new THREE.InstancedBufferAttribute(new Float32Array(KAP * 4), 4).setUsage(THREE.DynamicDrawUsage);
    private geo = new THREE.InstancedBufferGeometry();
    private mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { uT: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    private n = 0;
    private c = new THREE.Color();
    readonly mesh: THREE.Mesh;

    constructor(sahne: THREE.Scene) {
        const b = new THREE.PlaneGeometry(2, 2);
        this.geo.index = b.index;
        this.geo.setAttribute('position', b.attributes.position);
        this.geo.setAttribute('iYer', this.yer); this.geo.setAttribute('iOlcu', this.olcu); this.geo.setAttribute('iRenk', this.renk);
        this.mesh = new THREE.Mesh(this.geo, this.mat);
        this.mesh.frustumCulled = false; this.mesh.renderOrder = 10;
        sahne.add(this.mesh);
    }
    basla(t: number): void { this.n = 0; this.mat.uniforms.uT.value = t % 600; }
    /** `aci`: boyuna yön (sin, cos). */
    ekle(tur: number, x: number, y: number, z: number, aci: number, en: number, boy: number, renk: number, guc = 1, tohum = 0): void {
        if (this.n >= KAP) return;
        if (tur === ISIK.halka) tohum = Math.min(0.2, 5 / Math.max(1, en));   // halkanın kalınlığı çapıyla büyümez
        const i = this.n++;
        this.c.setHex(renk);
        this.yer.setXYZW(i, x, y, z, aci); this.olcu.setXYZW(i, en, boy, tur, tohum); this.renk.setXYZW(i, this.c.r, this.c.g, this.c.b, guc);
    }
    arasi(tur: number, x1: number, z1: number, x2: number, z2: number, y: number, en: number, renk: number, guc = 1): void {
        const dx = x2 - x1, dz = z2 - z1;
        this.ekle(tur, (x1 + x2) / 2, y, (z1 + z2) / 2, Math.atan2(dx, dz), en, Math.hypot(dx, dz) / 2, renk, guc);
    }
    bitir(): void {
        this.geo.instanceCount = this.n;
        for (const a of [this.yer, this.olcu, this.renk]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; }
        this.mesh.visible = this.n > 0;
    }
}

/** Hücre kümesinin parlayan çerçevesi: "bunu vurursan şunlar kopar". */
export class Cerceve {
    private geo = new THREE.BufferGeometry();
    private mat: THREE.ShaderMaterial;
    readonly mesh: THREE.Mesh;
    private anahtar = '';
    constructor(ust: THREE.Object3D, renk: number, private dolgu = 0.12) {
        this.mat = new THREE.ShaderMaterial({
            uniforms: { uT: { value: 0 }, uRenk: { value: new THREE.Color(renk) }, uGuc: { value: 1 } }, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
            vertexShader: 'attribute float aK; attribute float aYol; varying float vK, vY; void main() { vK = aK; vY = aYol; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
            fragmentShader: 'uniform float uT, uGuc; uniform vec3 uRenk; varying float vK, vY; void main() { float a = vK > 0.5 ? 0.55 + 0.45 * smoothstep(0.2, 0.3, abs(fract(vY / 9.0 - uT * 1.3) - 0.5)) : vK; gl_FragColor = vec4(uRenk * (vK > 0.5 ? 1.7 : 1.0), a * uGuc); }',
        });
        this.mesh = new THREE.Mesh(this.geo, this.mat);
        this.mesh.frustumCulled = false; this.mesh.renderOrder = 20; this.mesh.visible = false;
        ust.add(this.mesh);
    }
    renk(h: number): void { (this.mat.uniforms.uRenk.value as THREE.Color).setHex(h); }
    goster(h: readonly (readonly [number, number])[] | null, t = 0, guc = 1, y = 9, H = 10): void {
        this.mesh.visible = !!h?.length;
        if (!h?.length) { this.anahtar = ''; return; }
        this.mat.uniforms.uT.value = t; this.mat.uniforms.uGuc.value = guc;
        const k = h.map(c => c.join()).sort().join(';');
        if (k === this.anahtar) return;
        this.anahtar = k;
        const var_ = new Set(h.map(c => c.join())), p: number[] = [], a: number[] = [], yo: number[] = [];
        const dort = (x1: number, z1: number, x2: number, z2: number, v: number, l = 0) => { p.push(x1, y, z1, x2, y, z1, x2, y, z2, x1, y, z1, x2, y, z2, x1, y, z2); for (let i = 0; i < 6; i++) a.push(v); const u = Math.abs(x2 - x1) > Math.abs(z2 - z1); for (const [x, z] of [[x1, z1], [x2, z1], [x2, z2], [x1, z1], [x2, z2], [x1, z2]]) yo.push(l + (u ? x : z)); };
        const w = 0.75;
        for (const [cx, cz] of h) {
            const x = cx * H, z = cz * H, e = H / 2;
            dort(x - e, z - e, x + e, z + e, this.dolgu);
            if (!var_.has([cx + 1, cz].join())) dort(x + e - w, z - e, x + e + w, z + e, 1);
            if (!var_.has([cx - 1, cz].join())) dort(x - e - w, z - e, x - e + w, z + e, 1);
            if (!var_.has([cx, cz + 1].join())) dort(x - e, z + e - w, x + e, z + e + w, 1);
            if (!var_.has([cx, cz - 1].join())) dort(x - e, z - e - w, x + e, z - e + w, 1);
        }
        this.geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
        this.geo.setAttribute('aK', new THREE.Float32BufferAttribute(a, 1));
        this.geo.setAttribute('aYol', new THREE.Float32BufferAttribute(yo, 1));
    }
}

/** Kalkan kabuğu: kenarı parlak, vurulan yerden dalga yayılır. */
export class KabukCiz {
    readonly mesh: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
    private vurT = [9, 9, 9]; private i = 0;
    constructor(ust: THREE.Object3D, renk: number) {
        this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20), new THREE.ShaderMaterial({
            uniforms: { uT: { value: 0 }, uRenk: { value: new THREE.Color(renk) }, uOran: { value: 1 }, uVur: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] } },
            transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
            vertexShader: 'varying vec3 vN, vV, vP; void main() { vP = position; vec4 m = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
            fragmentShader: `uniform float uT, uOran; uniform vec3 uRenk; uniform vec4 uVur[3]; varying vec3 vN, vV, vP;
              float hex(vec2 p) { p.x *= 1.1547; p.y += mod(floor(p.x), 2.0) * 0.5; p = abs(fract(p) - 0.5); return abs(max(p.x * 1.5 + p.y, p.y * 2.0) - 1.0); }
              void main() { float f = pow(clamp(1.0 - abs(dot(normalize(vN), normalize(vV))), 0.0, 1.0), 2.6), h = smoothstep(0.10, 0.0, hex(vP.xz * 5.5)); float a = f * 0.55 + h * 0.045;
                for (int i = 0; i < 3; i++) { float d = distance(vP, uVur[i].xyz), t = uVur[i].w; if (t < 0.6) a += (smoothstep(0.22, 0.0, abs(d - t * 2.4)) * 0.9 + smoothstep(0.5, 0.0, d) * h * 1.6 + smoothstep(0.3, 0.0, d) * 0.6) * (1.0 - t / 0.6); }
                a *= 0.35 + 0.65 * uOran; gl_FragColor = vec4(uRenk * a * (uOran < 0.3 ? 0.7 + 0.3 * sin(uT * 22.0) : 1.0), 1.0); }`,
        }));
        this.mesh.renderOrder = 9; this.mesh.visible = false;
        ust.add(this.mesh);
    }
    /** Vuruş yönü, geminin yerelinde. */
    vur(lx: number, lz: number): void { const l = Math.hypot(lx, lz) || 1; this.i = (this.i + 1) % 3; this.vurT[this.i] = 0; const v = this.mesh.material.uniforms.uVur.value[this.i] as THREE.Vector4; v.set(lx / l, 0.12, lz / l, 0); }
    guncelle(dt: number, t: number, oran: number, r: number): void {
        this.mesh.visible = oran > 0;
        this.mesh.scale.set(r, r * 0.5, r);
        const u = this.mesh.material.uniforms;
        u.uT.value = t; u.uOran.value = oran;
        for (let i = 0; i < 3; i++) { this.vurT[i] += dt; (u.uVur.value[i] as THREE.Vector4).w = this.vurT[i]; }
    }
}

/** Arena sınırı: ince ışık duvarı; yaklaştıkça ve daraldıkça parlar. */
export class SinirCiz {
    readonly mesh: THREE.Mesh<THREE.CylinderGeometry, THREE.ShaderMaterial>;
    constructor(ust: THREE.Object3D) {
        this.mesh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 26, 180, 1, true), new THREE.ShaderMaterial({
            uniforms: { uT: { value: 0 }, uRenk: { value: new THREE.Color(0xffb060) }, uGuc: { value: 0.5 }, uR: { value: 400 }, uBen: { value: new THREE.Vector2() } },
            transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
            vertexShader: 'varying vec2 vU; varying vec2 vD; void main() { vU = uv; vec4 w = modelMatrix * vec4(position, 1.0); vD = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
            fragmentShader: `uniform float uT, uGuc, uR; uniform vec3 uRenk; uniform vec2 uBen; varying vec2 vU, vD;
              void main() { float yak = smoothstep(190.0, 20.0, distance(vD, uBen)), s = vU.x * uR * 0.34, alt = smoothstep(0.10, 0.0, vU.y), cub = smoothstep(0.30, 0.5, abs(fract(s * 0.25 - uT * 0.2) - 0.5)) * smoothstep(0.5, 0.0, vU.y) * 0.5;
                float duvar = pow(clamp(1.0 - vU.y, 0.0, 1.0), 2.5) * (0.10 + 0.9 * yak); gl_FragColor = vec4(uRenk * (alt * 1.5 + duvar * 0.5 + cub * (0.25 + 1.4 * yak)) * uGuc, 1.0); }`,
        }));
        this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; this.mesh.position.y = 14;
        ust.add(this.mesh);
    }
    guncelle(t: number, r: number, x: number, z: number, renk: number, guc: number): void { this.mesh.scale.set(r, 1, r); const u = this.mesh.material.uniforms; u.uT.value = t % 600; u.uR.value = r; u.uGuc.value = guc; u.uBen.value.set(x, z); u.uRenk.value.setHex(renk); }
}
