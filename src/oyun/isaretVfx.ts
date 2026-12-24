// Zemin halkalarının yerine geçen ışık işaretleri: hedef ayracı, hareket izi, uzak yer parıltısı, ganimet ışığı.
// Hepsi kameraya dönük dörtgenler; sahne başına tek çizim çağrısı. Anlık kip: her kare yeniden eklenir.

import * as THREE from 'three';

const TUR = { kilit: 0, hareket: 1, parilti: 2, sutun: 3 } as const;
const KAP = 1_200;   // yerdeki kredi kıvılcımları da burada

const VS = /* glsl */ `
attribute vec4 iYer;    // x, y, z, tür
attribute vec4 iOlcu;   // boy (br; parıltıda px), k, en (sütun), güç
attribute vec3 iRenk;
uniform vec2 uEkran;
varying vec2 vP;
varying vec4 vO;
varying vec3 vR;
varying float vTur, vTohum;
void main() {
    vP = position.xy; vO = iOlcu; vR = iRenk; vTur = iYer.w; vTohum = fract(iYer.x * 0.013 + iYer.z * 0.007);
    if (iYer.w > 2.5) {   // sütun: yerden yükselir, kamera hep kuzeye baktığı için x ekseninde durur
        gl_Position = projectionMatrix * viewMatrix * vec4(iYer.x + vP.x * iOlcu.z, (vP.y * 0.5 + 0.5) * iOlcu.x, iYer.z, 1.0);
        return;
    }
    vec4 mv = viewMatrix * vec4(iYer.xyz, 1.0);
    if (iYer.w < 1.5) mv.xy += vP * iOlcu.x;
    gl_Position = projectionMatrix * mv;
    if (iYer.w > 1.5) gl_Position.xy += vP * iOlcu.x * 2.0 / uEkran * gl_Position.w;
}`;

const FS = /* glsl */ `
precision highp float;
uniform float uT;
varying vec2 vP;
varying vec4 vO;
varying vec3 vR;
varying float vTur, vTohum;
float h21(vec2 p) { p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
void main() {
    float k = vO.y, c = 0.0;
    if (vTur < 0.5) {                                   // köşe ayracı: dışarıdan kapanır
        float g = 1.0 - k, s = 1.0 + 0.55 * g * g;
        vec2 a = abs(vP) * 1.6;
        float px = fwidth(a.x), w = max(px * 0.9, 0.014);
        vec2 d = abs(a - s);
        float kol = max(smoothstep(w + px, w, d.x) * step(s - 0.34, a.y) * step(a.y, s + w),
                        smoothstep(w + px, w, d.y) * step(s - 0.34, a.x) * step(a.x, s + w));
        c = kol * (0.35 + 0.65 * k);
    } else if (vTur < 1.5) {                            // hareket: hedefe yakınsayan üç çizgi
        vec2 p = vP * vec2(1.0, 1.25);
        float g = (1.0 - k) * (1.0 - k), bas = 0.10 + 0.72 * g, px = fwidth(p.x);
        for (int i = 0; i < 3; i++) {
            float a = 1.5708 + float(i) * 2.0944;
            float ileri = p.x * cos(a) + p.y * sin(a), yan = abs(-p.x * sin(a) + p.y * cos(a));
            c += smoothstep(px * 2.2, px * 0.6, yan) * smoothstep(bas - 0.02, bas + 0.02, ileri) * smoothstep(bas + 0.26, bas + 0.06, ileri);
        }
        c *= smoothstep(0.0, 0.12, k) * smoothstep(1.0, 0.7, k) * 1.4;
    } else if (vTur < 2.5) {                            // parıltı: dört kollu küçük yıldız
        float d = dot(vP, vP);
        c = exp(-d * 42.0) * 1.5 + 0.55 * (exp(-abs(vP.x) * 34.0 - abs(vP.y) * 4.5) + exp(-abs(vP.y) * 34.0 - abs(vP.x) * 4.5));
        c *= smoothstep(1.0, 0.6, sqrt(d)) * (0.82 + 0.18 * sin(uT * 2.6 + vTohum * 40.0));
    } else {                                            // ganimet ışığı: yumuşak kenarlı sütun, yükselen zerreler
        float u = vP.x, v = vP.y * 0.5 + 0.5, son = 1.0 - v;
        c = exp(-u * u * 7.0) * pow(max(son, 1e-4), 2.2) * 0.22 + exp(-u * u * 150.0) * pow(max(son, 1e-4), 1.5) * 0.55 + exp(-u * u * 5.0 - v * 34.0) * 0.5;
        vec2 h = vec2(u * 3.0 + 3.0, v * 9.0 - uT * 0.55 - vTohum * 9.0), hi = floor(h);
        vec2 o = vec2(h21(hi), h21(hi + 17.0)) * 0.7 + 0.15, e = (fract(h) - o) * vec2(1.0, 1.0 / max(0.2, vO.x / vO.z / 18.0));
        c += exp(-dot(e, e) * 260.0) * step(0.45, h21(hi + 5.0)) * son * 1.6;
        c *= smoothstep(1.0, 0.75, abs(u)) * smoothstep(0.0, 0.045, v);
    }
    gl_FragColor = vec4(vR * c * vO.w, 1.0);
}`;

/** Bir sahnenin işaretleri: ekle… → bitir. */
class IsaretKatmani {
    private n = 0;
    private nitelik: THREE.InstancedBufferAttribute[];
    private mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
    private c = new THREE.Color();

    constructor(sahne: THREE.Scene, private U: { uT: { value: number }; uEkran: { value: THREE.Vector2 } }) {
        const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(2, 2);
        g.index = b.index;
        g.setAttribute('position', b.attributes.position);
        this.nitelik = ([['iYer', 4], ['iOlcu', 4], ['iRenk', 3]] as const).map(([ad, boy]) => {
            const a = new THREE.InstancedBufferAttribute(new Float32Array(KAP * boy), boy).setUsage(THREE.DynamicDrawUsage);
            g.setAttribute(ad, a);
            return a;
        });
        this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
            vertexShader: VS, fragmentShader: FS, uniforms: this.U, transparent: true, depthWrite: false, depthTest: false,
            side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        }));
        this.mesh.frustumCulled = false;
        this.mesh.renderOrder = 40;
        sahne.add(this.mesh);
    }

    ekle(tur: number, x: number, y: number, z: number, boy: number, k: number, en: number, guc: number, renk: number): void {
        if (this.n >= KAP) return;
        const [yer, olcu, r] = this.nitelik, i = this.n++;
        this.c.setHex(renk);
        yer.setXYZW(i, x, y, z, tur);
        olcu.setXYZW(i, boy, k, en, guc);
        r.setXYZ(i, this.c.r, this.c.g, this.c.b);
    }

    bitir(): void {
        for (const a of this.nitelik) a.needsUpdate = true;
        this.mesh.geometry.instanceCount = this.n;
        this.mesh.visible = this.n > 0;
        this.n = 0;
    }
}

export class IsaretVfx {
    private U = { uT: { value: 0 }, uEkran: { value: new THREE.Vector2(1, 1) } };
    private oyun: IsaretKatmani;
    private gok: IsaretKatmani;
    private hareketler: { x: number; z: number; t: number }[] = [];
    private kilitli: string | number | null = null;
    private kilitT = 0;

    constructor(oyunSahne: THREE.Scene, gokSahne: THREE.Scene) {
        this.oyun = new IsaretKatmani(oyunSahne, this.U);
        this.gok = new IsaretKatmani(gokSahne, this.U);
    }

    // Aşağıdakiler her kare çağrılır; konumlar gemiye göredir (dünya − köken).

    /** Hedef ayracı: yeni hedefte 0,18 sn'de kapanır; saldırıda içe titrer. */
    kilit(id: string | number, x: number, y: number, z: number, r: number, saldiri: boolean, dt: number, t: number): void {
        if (id !== this.kilitli) { this.kilitli = id; this.kilitT = 0; }
        this.kilitT += dt;
        const titre = saldiri ? 0.93 + 0.05 * Math.sin(t * 16) : 1;
        this.oyun.ekle(TUR.kilit, x, y, z, (r + 5) * 1.6 * titre, Math.min(1, this.kilitT / 0.18), 0, 1.5, saldiri ? 0xffb070 : 0xffffff);
    }

    kilitYok(): void {
        this.kilitli = null;
    }

    /** Oyun düzleminde sönen iz. */
    iz(x: number, z: number, guc: number, renk: number): void {
        this.oyun.ekle(TUR.parilti, x, 12, z, 34, 0, 0, guc, renk);
    }

    ganimet(x: number, z: number, boy: number, en: number, guc: number, renk: number): void {
        this.oyun.ekle(TUR.sutun, x, 0, z, boy, 0, en, guc, renk);
    }

    /** Yerdeki küçük kıvılcım (kredi, maden, sıradan parça). `boy`: ekranda px. */
    zerre(x: number, y: number, z: number, boy: number, guc: number, renk: number): void {
        this.oyun.ekle(TUR.parilti, x, y, z, boy, 0, 0, guc, renk);
    }

    /** Tıklanan dünya noktası (bir kez çağrılır). */
    hareket(x: number, z: number): void {
        this.hareketler.push({ x, z, t: 0 });
    }

    bitir(ox: number, oz: number, dt: number, t: number, ekran: THREE.Vector2): void {
        this.U.uT.value = t % 3600;
        this.U.uEkran.value.copy(ekran);
        this.hareketler = this.hareketler.filter(h => (h.t += dt) < 0.5);
        for (const h of this.hareketler) this.oyun.ekle(TUR.hareket, h.x - ox, 8, h.z - oz, 60, h.t / 0.5, 0, 1.1, 0x9fe8ff);
        this.oyun.bitir();
        this.gok.bitir();
    }
}
