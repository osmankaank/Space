// Faz D — Prosedürel Patlama & Patlatıcı VFX Sistemi (DarkOrbit explosion_atlas yerine).
// Düşman ölümü (fiziksel patlama + dönen enkaz parçaları + boss zincirleme) ile
// oyuncu silah / Patlatıcı dalgaları (3 kademeli evrim) tamamen ayrı dilde çizilir.
// Tümü 2 InstancedMesh (halka/dalga + enkaz), sıfır atan/pow, NaN-güvenli GLSL.

import * as THREE from 'three';

const HALKA_KAP = 96;
const ENKAZ_KAP = 240;
const AYAR_ANAHTAR = 'oyun.efekt';

let _efektYogunluk = (() => {
    try {
        const v = Number(localStorage.getItem(AYAR_ANAHTAR));
        return Number.isFinite(v) && v >= 0.2 && v <= 1 ? v : 1;
    } catch {
        return 1;
    }
})();

export function efektYogunlukGetir(): number {
    return _efektYogunluk;
}

export function efektYogunlukAyarla(v: number): void {
    _efektYogunluk = Math.max(0.2, Math.min(1, v));
    try { localStorage.setItem(AYAR_ANAHTAR, String(_efektYogunluk)); } catch { /* sessiz */ }
}

const VS = /* glsl */ `
attribute vec4 aMeta; // x: progress (0..1), y: radius, z: mode (0..4), w: opacity
attribute vec3 aCol;

varying vec2 vLocal;
varying vec4 vMeta;
varying vec3 vCol;

void main() {
    vLocal = position.xz; // -1..1 birim disk
    vMeta = aMeta;
    vCol = aCol;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
}
`;

// Sıfır atan(), sıfır pow() — tamamen Kartezyen, NaN-güvenli fragment shader.
const FS = /* glsl */ `
precision highp float;

varying vec2 vLocal;
varying vec4 vMeta;
varying vec3 vCol;

void main() {
    float p = clamp(vMeta.x, 0.0, 1.0);
    float rad = max(20.0, vMeta.y);
    float mode = vMeta.z;
    float baseOp = vMeta.w;

    float r = length(vLocal);
    if (r > 1.0) discard;

    // Büyük yarıçaplı geç oyun patlamalarında göz yormayan ters-yarıçap sönümleme
    float rAtten = clamp(70.0 / max(40.0, rad), 0.26, 1.0);
    // Hızlı genişleme eğrisi: 1 - (1-p)^3
    float inv = 1.0 - p;
    float ease = 1.0 - inv * inv * inv;

    vec3 rgb = vec3(0.0);
    float alpha = 0.0;

    if (mode < 0.5) {
        // MODE 0: Düşman Ölümü (fiziksel patlama — 0.12s sıcak çekirdek + şok halkası + dağılan köz)
        float flash = exp(-p * 9.5) * exp(-r * r * 6.5);
        float ringR = mix(0.14, 0.96, ease);
        float dr = r - ringR;
        float ring = exp(-dr * dr * 115.0) * (1.0 - p) * 0.95;
        // İkinci iç köz dalgası
        float dr2 = r - ringR * 0.62;
        float inner = exp(-dr2 * dr2 * 32.0) * (1.0 - p * 0.85) * 0.42;
        vec3 flashCol = vec3(1.55, 1.38, 1.05);
        vec3 ringCol = vCol * 1.15;
        vec3 emberCol = vCol * 0.55;
        rgb = flashCol * flash + ringCol * ring + emberCol * inner;
        alpha = clamp(flash + ring + inner, 0.0, 1.0) * (1.0 - smoothstep(0.72, 1.0, p));
    } else if (mode < 1.5) {
        // MODE 1: Oyuncu Silah Enerji Dalgası (temiz, dumansız, net kenar)
        float ringR = mix(0.18, 0.97, ease);
        float dr = r - ringR;
        float ring = exp(-dr * dr * 170.0);
        float core = exp(-r * r * 14.0) * exp(-p * 7.0) * 0.45;
        rgb = vCol * (ring * 1.15 + core);
        alpha = (ring * 0.82 + core) * (1.0 - p) * rAtten;
    } else if (mode < 2.5) {
        // MODE 2: Patlatıcı Kademe 1 (r < 90 br — tek keskin plazma halkası)
        float ringR = mix(0.22, 0.96, ease);
        float dr = r - ringR;
        float ring = exp(-dr * dr * 190.0);
        float fill = smoothstep(ringR, ringR - 0.16, r) * (1.0 - smoothstep(ringR - 0.24, ringR - 0.45, r)) * 0.22;
        rgb = vCol * (ring * 1.2 + fill);
        alpha = (ring * 0.85 + fill) * (1.0 - p) * rAtten;
    } else if (mode < 3.5) {
        // MODE 3: Patlatıcı Kademe 2 (90–155 br — çift eşmerkezli halka + harmonik iç dalga)
        float r1 = mix(0.20, 0.97, ease);
        float r2 = mix(0.08, 0.72, ease);
        float d1 = r - r1;
        float d2 = r - r2;
        float ring1 = exp(-d1 * d1 * 210.0);
        float ring2 = exp(-d2 * d2 * 140.0) * 0.65;
        float rim = smoothstep(0.99, 0.92, r) * smoothstep(0.84, 0.94, r) * (1.0 - p) * 0.35;
        rgb = mix(vCol, vec3(1.15, 0.95, 1.35), ring2 * 0.4) * (ring1 * 1.15 + ring2 + rim);
        alpha = (ring1 * 0.82 + ring2 * 0.6 + rim) * (1.0 - p) * rAtten;
    } else {
        // MODE 4: Patlatıcı Kademe 3 (> 155 br — içe çöken çekirdek + dış şok + Kartezyen 6-dilimli yay)
        float rOut = mix(0.18, 0.98, ease);
        float rIn = mix(0.55, 0.05, min(1.0, p * 2.2));
        float dOut = r - rOut;
        float dIn = r - rIn;
        float outerRing = exp(-dOut * dOut * 220.0);
        float implode = exp(-dIn * dIn * 90.0) * (1.0 - smoothstep(0.35, 0.55, p)) * 0.75;
        // Kartezyen 4-loblu yay deseni (atan yok!): cos(4*theta) = 1 - 8*nx^2*ny^2
        vec2 n = vLocal / max(0.0001, r);
        float lobe = 0.65 + 0.35 * (1.0 - 8.0 * n.x * n.x * n.y * n.y);
        float arcBand = exp(-dOut * dOut * 55.0) * lobe * 0.48;
        rgb = vCol * (outerRing * 1.1 + arcBand) + vec3(1.25, 1.15, 1.45) * implode;
        alpha = (outerRing * 0.78 + arcBand + implode * 0.7) * (1.0 - p) * rAtten;
    }

    alpha *= baseOp * smoothstep(1.0, 0.94, r);
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(max(vec3(0.0), rgb), clamp(alpha, 0.0, 1.0));
}
`;

interface HalkaKaydi {
    aktif: boolean;
    wx: number;
    wz: number;
    r: number;
    t: number;
    omur: number;
    mode: number;
    op: number;
    cr: number;
    cg: number;
    cb: number;
    oyuncuMu: boolean;
}

interface EnkazKaydi {
    aktif: boolean;
    wx: number;
    wz: number;
    y: number;
    vx: number;
    vz: number;
    vy: number;
    rx: number;
    ry: number;
    vrx: number;
    vry: number;
    boy: number;
    t: number;
    omur: number;
}

interface ZincirKaydi {
    t: number;
    wx: number;
    wz: number;
    boy: number;
}

export class PatlamaVfx {
    private readonly halkaMesh: THREE.InstancedMesh;
    private readonly halkaMeta: Float32Array;
    private readonly halkaCol: Float32Array;
    private readonly halkaMetaAttr: THREE.InstancedBufferAttribute;
    private readonly halkaColAttr: THREE.InstancedBufferAttribute;
    private readonly halkalar: HalkaKaydi[] = [];
    private halkaSira = 0;

    private readonly enkazMesh: THREE.InstancedMesh;
    private readonly enkazlar: EnkazKaydi[] = [];
    private enkazSira = 0;

    private readonly zincir: ZincirKaydi[] = [];

    private readonly m4 = new THREE.Matrix4();
    private readonly pos = new THREE.Vector3();
    private readonly quat = new THREE.Quaternion();
    private readonly scl = new THREE.Vector3();
    private readonly eul = new THREE.Euler();
    private readonly col = new THREE.Color();

    constructor(sahne: THREE.Scene) {
        const halkaGeo = new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2);
        this.halkaMeta = new Float32Array(HALKA_KAP * 4);
        this.halkaCol = new Float32Array(HALKA_KAP * 3);
        this.halkaMetaAttr = new THREE.InstancedBufferAttribute(this.halkaMeta, 4);
        this.halkaColAttr = new THREE.InstancedBufferAttribute(this.halkaCol, 3);
        this.halkaMetaAttr.setUsage(THREE.DynamicDrawUsage);
        this.halkaColAttr.setUsage(THREE.DynamicDrawUsage);
        halkaGeo.setAttribute('aMeta', this.halkaMetaAttr);
        halkaGeo.setAttribute('aCol', this.halkaColAttr);

        const halkaMat = new THREE.ShaderMaterial({
            vertexShader: VS,
            fragmentShader: FS,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            toneMapped: false,
            side: THREE.DoubleSide,
        });

        this.halkaMesh = new THREE.InstancedMesh(halkaGeo, halkaMat, HALKA_KAP);
        this.halkaMesh.count = 0;
        this.halkaMesh.frustumCulled = false;
        this.halkaMesh.renderOrder = 9;
        sahne.add(this.halkaMesh);

        for (let i = 0; i < HALKA_KAP; i++) {
            this.halkalar.push({
                aktif: false, wx: 0, wz: 0, r: 40, t: 0, omur: 0.4,
                mode: 0, op: 1, cr: 1, cg: 0.6, cb: 0.25, oyuncuMu: false,
            });
        }

        const enkazGeo = new THREE.TetrahedronGeometry(1, 0);
        const enkazMat = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.92,
            toneMapped: false,
        });
        this.enkazMesh = new THREE.InstancedMesh(enkazGeo, enkazMat, ENKAZ_KAP);
        this.enkazMesh.count = 0;
        this.enkazMesh.frustumCulled = false;
        this.enkazMesh.renderOrder = 8;
        sahne.add(this.enkazMesh);

        for (let i = 0; i < ENKAZ_KAP; i++) {
            this.enkazlar.push({
                aktif: false, wx: 0, wz: 0, y: 16, vx: 0, vz: 0, vy: 0,
                rx: 0, ry: 0, vrx: 0, vry: 0, boy: 3, t: 0, omur: 0.7,
            });
        }
    }

    private halkaAl(): HalkaKaydi {
        for (const h of this.halkalar) {
            if (!h.aktif) return h;
        }
        return this.halkalar[this.halkaSira++ % HALKA_KAP];
    }

    private enkazAl(): EnkazKaydi {
        for (const e of this.enkazlar) {
            if (!e.aktif) return e;
        }
        return this.enkazlar[this.enkazSira++ % ENKAZ_KAP];
    }

    private enkazSac(wx: number, wz: number, adet: number, hizTaban: number, boyTaban: number): void {
        const n = Math.max(2, Math.round(adet * _efektYogunluk));
        for (let i = 0; i < n; i++) {
            const e = this.enkazAl();
            const a = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.5;
            const v = hizTaban * (0.55 + Math.random() * 0.85);
            e.aktif = true;
            e.wx = wx + Math.cos(a) * 4;
            e.wz = wz + Math.sin(a) * 4;
            e.y = 14 + Math.random() * 8;
            e.vx = Math.cos(a) * v;
            e.vz = Math.sin(a) * v;
            e.vy = (Math.random() - 0.35) * 28;
            e.rx = Math.random() * 6.28;
            e.ry = Math.random() * 6.28;
            e.vrx = (Math.random() - 0.5) * 11;
            e.vry = (Math.random() - 0.5) * 11;
            e.boy = boyTaban * (0.65 + Math.random() * 0.75);
            e.t = 0;
            e.omur = 0.55 + Math.random() * 0.45;
        }
    }

    /** Düşman ölümü: fiziksel sıcak patlama + dönen enkaz + boss ise kademeli 4 zincirleme patlama. */
    dusmanOlum(wx: number, wz: number, boy: number, bossMu = false): void {
        const h = this.halkaAl();
        h.aktif = true;
        h.wx = wx; h.wz = wz;
        h.r = Math.max(36, boy * 0.85);
        h.t = 0;
        h.omur = bossMu ? 0.92 : boy > 100 ? 0.68 : 0.48;
        h.mode = 0;
        h.op = 0.95 * _efektYogunluk;
        h.cr = 1.0; h.cg = 0.58; h.cb = 0.22;
        h.oyuncuMu = false;

        const adet = bossMu ? 10 : boy > 100 ? 8 : 6;
        this.enkazSac(wx, wz, adet, Math.min(260, 75 + boy * 0.55), bossMu ? 7 : boy > 100 ? 4.8 : 3.2);

        if (bossMu) {
            const gecikmeler = [0.09, 0.21, 0.34, 0.48];
            for (const g of gecikmeler) {
                const a = Math.random() * Math.PI * 2;
                const d = (0.2 + Math.random() * 0.35) * boy;
                this.zincir.push({ t: g, wx: wx + Math.cos(a) * d, wz: wz + Math.sin(a) * d, boy: boy * 0.52 });
            }
        }
    }

    /** Oyuncu silah darbesi (roket / mayın / enerji): temiz, dumansız enerji dalgası. */
    silahPatlama(wx: number, wz: number, r: number, renkHex = 0x5ce1ff): void {
        this.oyuncuYogSondur();
        const h = this.halkaAl();
        this.col.setHex(renkHex);
        h.aktif = true;
        h.wx = wx; h.wz = wz;
        h.r = Math.max(34, r);
        h.t = 0;
        h.omur = 0.36;
        h.mode = 1;
        h.op = 0.88 * _efektYogunluk;
        h.cr = this.col.r; h.cg = this.col.g; h.cb = this.col.b;
        h.oyuncuMu = true;
    }

    /** Patlatıcı destekleyicisi: yarıçapa göre 3 ayrı görsel evrim (r<90 / 90-155 / >155). */
    patlatici(wx: number, wz: number, r: number): void {
        this.oyuncuYogSondur();
        const h = this.halkaAl();
        const tier = r > 155 ? 4 : r >= 90 ? 3 : 2;
        const renkHex = tier === 4 ? 0xb47aff : tier === 3 ? 0xffb347 : 0x5ef0d5;
        this.col.setHex(renkHex);
        h.aktif = true;
        h.wx = wx; h.wz = wz;
        h.r = Math.max(40, r);
        h.t = 0;
        h.omur = tier === 4 ? 0.52 : tier === 3 ? 0.44 : 0.36;
        h.mode = tier;
        h.op = 0.9 * _efektYogunluk;
        h.cr = this.col.r; h.cg = this.col.g; h.cb = this.col.b;
        h.oyuncuMu = true;
    }

    /** Geç oyunda > 12 aktif oyuncu patlaması varsa eskilerin opaklığını yarıya indir. */
    private oyuncuYogSondur(): void {
        let aktif = 0;
        for (const h of this.halkalar) if (h.aktif && h.oyuncuMu) aktif++;
        if (aktif <= 12) return;
        for (const h of this.halkalar) {
            if (h.aktif && h.oyuncuMu && h.t > 0.08) h.op *= 0.55;
        }
    }

    guncelle(dt: number, ox: number, oz: number): void {
        // Boss zincirleme patlamaları
        for (let i = this.zincir.length - 1; i >= 0; i--) {
            const z = this.zincir[i];
            z.t -= dt;
            if (z.t <= 0) {
                this.zincir.splice(i, 1);
                this.dusmanOlum(z.wx, z.wz, z.boy, false);
            }
        }

        // 1) Halka / Dalga InstancedMesh
        let hi = 0;
        for (const h of this.halkalar) {
            if (!h.aktif) continue;
            h.t += dt;
            const p = h.t / h.omur;
            if (p >= 1) { h.aktif = false; continue; }

            this.pos.set(h.wx - ox, h.mode === 0 ? 19 : 16, h.wz - oz);
            this.quat.identity();
            this.scl.set(h.r, 1, h.r);
            this.m4.compose(this.pos, this.quat, this.scl);
            this.halkaMesh.setMatrixAt(hi, this.m4);

            const m4 = hi * 4;
            this.halkaMeta[m4] = p;
            this.halkaMeta[m4 + 1] = h.r;
            this.halkaMeta[m4 + 2] = h.mode;
            this.halkaMeta[m4 + 3] = h.op;

            const c3 = hi * 3;
            this.halkaCol[c3] = h.cr;
            this.halkaCol[c3 + 1] = h.cg;
            this.halkaCol[c3 + 2] = h.cb;
            hi++;
        }
        this.halkaMesh.count = hi;
        if (hi > 0) {
            this.halkaMesh.instanceMatrix.needsUpdate = true;
            this.halkaMetaAttr.needsUpdate = true;
            this.halkaColAttr.needsUpdate = true;
        }

        // 2) Enkaz Parçaları InstancedMesh (sadece düşman ölümleri)
        let ei = 0;
        for (const e of this.enkazlar) {
            if (!e.aktif) continue;
            e.t += dt;
            const p = e.t / e.omur;
            if (p >= 1) { e.aktif = false; continue; }

            const surt = Math.max(0, 1 - dt * 2.2);
            e.vx *= surt; e.vz *= surt;
            e.wx += e.vx * dt;
            e.wz += e.vz * dt;
            e.y += e.vy * dt;
            e.rx += e.vrx * dt;
            e.ry += e.vry * dt;

            const k = (1 - p) * e.boy;
            this.pos.set(e.wx - ox, e.y, e.wz - oz);
            this.eul.set(e.rx, e.ry, 0);
            this.quat.setFromEuler(this.eul);
            this.scl.set(k, k * 0.65, k * 1.25);
            this.m4.compose(this.pos, this.quat, this.scl);
            this.enkazMesh.setMatrixAt(ei, this.m4);

            // Sıcak turuncudan koyu köze soğuma
            const soguk = Math.min(1, p * 1.25);
            this.col.setRGB(1.15 - soguk * 0.85, 0.68 - soguk * 0.56, 0.28 - soguk * 0.22);
            this.enkazMesh.setColorAt(ei, this.col);
            ei++;
        }
        this.enkazMesh.count = ei;
        if (ei > 0) {
            this.enkazMesh.instanceMatrix.needsUpdate = true;
            if (this.enkazMesh.instanceColor) this.enkazMesh.instanceColor.needsUpdate = true;
        }
    }
}
