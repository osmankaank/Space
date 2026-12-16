// Bütün parçacıklar tek çizim çağrısında. Doğum verisi bir kez yazılır; hareket, sürtünme ve sönme tepe gölgelendiricisinde.
// Kayan köken: konumlar `kok`a göre saklanır. Gemi köke 4.096 br'den fazla uzaklaşınca havuz yeniden köklenir,
// böylece 260.000 br uzakta da parçacık titremez.

import * as THREE from 'three';

export interface Kivilcim {
    x: number; y: number; z: number;
    vx: number; vy: number; vz: number;
    omur: number;
    boy: number;
    /** Hıza göre uzama (sn): boy + hız × uzama. */
    uzama: number;
    /** Sürtünme (1/sn); 0 sabit hız. */
    surtunme: number;
    renk: number;
    guc: number;
    /** 0 kıvılcım, 1 duman, 2 köz */
    tur: 0 | 1 | 2;
}

const KOK_MENZIL = 4096;

const VS = /* glsl */ `
attribute vec4 iDogum;   // köke göre x, y, z; doğum anı
attribute vec4 iHiz;     // hız, ömür
attribute vec4 iSekil;   // boy, uzama, sürtünme, tür
attribute vec4 iRenk;    // rgb, güç
uniform vec2 uKay;       // kök − köken
uniform float uT;
varying vec2 vP;
varying vec4 vR;
varying float vK, vTur, vTohum;
void main() {
    float yas = uT - iDogum.w, k = yas / iHiz.w, s = iSekil.z;
    if (k < 0.0 || k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
    float yol = s > 0.001 ? (1.0 - exp(-s * yas)) / s : yas;
    vec3 p = iDogum.xyz + iHiz.xyz * yol + vec3(uKay.x, 0.0, uKay.y);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vec3 hv = (modelViewMatrix * vec4(iHiz.xyz * exp(-s * yas), 0.0)).xyz;
    float h = length(hv.xy);
    vec2 yon = h > 0.5 ? hv.xy / h : vec2(0.0, 1.0);
    float boy = iSekil.x * (iSekil.w > 0.5 && iSekil.w < 1.5 ? 1.0 + 1.8 * k : 1.0 - 0.45 * k);   // duman şişer, kor küçülür
    mv.xy += yon * position.y * (boy + length(hv) * iSekil.y) + vec2(yon.y, -yon.x) * position.x * boy;
    gl_Position = projectionMatrix * mv;
    vP = position.xy; vR = iRenk; vK = k; vTur = iSekil.w; vTohum = fract(iDogum.w * 7.13 + iDogum.x * 0.37);
}`;

const FS = /* glsl */ `
precision highp float;
uniform float uT;
varying vec2 vP;
varying vec4 vR;
varying float vK, vTur, vTohum;
float h21(vec2 p) { p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
float gn(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}
void main() {
    float son = 1.0 - vK, d = dot(vP, vP);
    if (vTur < 0.5) {                        // kıvılcım: başı parlak, kuyruğu sönen çizgi
        float c = exp(-vP.x * vP.x * 9.0) * smoothstep(-1.0, 0.85, vP.y) * smoothstep(1.0, 0.8, vP.y);
        gl_FragColor = vec4(mix(vR.rgb, vec3(1.0, 0.95, 0.85), c * son * 0.7) * c * vR.a * son, 0.0);
    } else if (vTur < 1.5) {                 // duman: yenmiş kenarlı yumuşak pus
        float n = gn(vP * 1.7 + vTohum * 40.0) * 0.6 + gn(vP * 3.9 - vTohum * 17.0) * 0.4;
        float a = smoothstep(1.0, 0.1, d + (n - 0.5) * 0.9) * smoothstep(0.0, 0.12, vK) * son * son * vR.a;
        gl_FragColor = vec4(vR.rgb * a * (0.6 + 0.8 * n), a * 0.75);
    } else {                                 // köz: yanıp sönen nokta
        float c = exp(-d * 5.0) * (0.7 + 0.3 * sin(uT * 31.0 + vTohum * 60.0));
        gl_FragColor = vec4(vR.rgb * c * vR.a * son, 0.0);
    }
}`;

export class KivilcimHavuzu {
    private nitelik: THREE.InstancedBufferAttribute[];
    private geo = new THREE.InstancedBufferGeometry();
    private mat: THREE.ShaderMaterial;
    private renk = new THREE.Color();
    private sira = 0;
    private kokX = 0;
    private kokZ = 0;
    private kokT = 0;
    private t = 0;
    private kurulu = false;

    constructor(sahne: THREE.Scene | null, private kap = 4096) {
        const b = new THREE.PlaneGeometry(2, 2);
        this.geo.index = b.index;
        this.geo.setAttribute('position', b.attributes.position);
        this.nitelik = ['iDogum', 'iHiz', 'iSekil', 'iRenk'].map(ad => {
            const a = new THREE.InstancedBufferAttribute(new Float32Array(kap * 4), 4).setUsage(THREE.DynamicDrawUsage);
            this.geo.setAttribute(ad, a);
            return a;
        });
        for (let i = 0; i < kap; i++) this.nitelik[1].setW(i, 1e-6);   // boş yuva: ömrü bitmiş
        this.mat = new THREE.ShaderMaterial({
            vertexShader: VS, fragmentShader: FS, uniforms: { uKay: { value: new THREE.Vector2() }, uT: { value: 0 } },
            transparent: true, depthWrite: false, side: THREE.DoubleSide,
            blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
        });
        if (!sahne) return;
        const m = new THREE.Mesh(this.geo, this.mat);
        m.frustumCulled = false;
        m.renderOrder = 12;
        sahne.add(m);
    }

    sac(adet: number, uret: (i: number) => Kivilcim): void {
        const [dogum, hiz, sekil, renk] = this.nitelik;
        for (let n = 0; n < adet; n++) {
            const k = uret(n), i = this.sira;
            this.sira = (i + 1) % this.kap;
            this.renk.setHex(k.renk);
            dogum.setXYZW(i, k.x - this.kokX, k.y, k.z - this.kokZ, this.t - this.kokT);
            hiz.setXYZW(i, k.vx, k.vy, k.vz, k.omur);
            sekil.setXYZW(i, k.boy, k.uzama, k.surtunme, k.tur);
            renk.setXYZW(i, this.renk.r, this.renk.g, this.renk.b, k.guc);
            for (const a of this.nitelik) a.addUpdateRange(i * 4, 4);
        }
        if (adet > 0) for (const a of this.nitelik) a.needsUpdate = true;
    }

    guncelle(ox: number, oz: number, t: number): void {
        this.t = t;
        if (!this.kurulu || Math.abs(ox - this.kokX) > KOK_MENZIL || Math.abs(oz - this.kokZ) > KOK_MENZIL || t - this.kokT > KOK_MENZIL || t < this.kokT) {
            const dx = this.kokX - ox, dz = this.kokZ - oz, dt = this.kokT - t, d = this.nitelik[0];
            for (let i = 0; i < this.kap; i++) d.setXYZW(i, d.getX(i) + dx, d.getY(i), d.getZ(i) + dz, d.getW(i) + dt);
            d.clearUpdateRanges();
            d.addUpdateRange(0, d.array.length);   // açıkça tamamı: bu karede sonra eklenen parçacık yüklemeyi tek kıvılcıma daraltmasın
            d.needsUpdate = true;
            this.kokX = ox; this.kokZ = oz; this.kokT = t;
            this.kurulu = true;
        }
        (this.mat.uniforms.uKay.value as THREE.Vector2).set(this.kokX - ox, this.kokZ - oz);
        this.mat.uniforms.uT.value = t - this.kokT;
    }

    dunyaKonumu(i: number): [number, number] {
        return [this.nitelik[0].getX(i) + this.kokX, this.nitelik[0].getZ(i) + this.kokZ];
    }
}
