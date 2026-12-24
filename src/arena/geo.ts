// Parça geometrisi toplayıcı: basit biçimleri tek örgüde birleştirir. Renk ve kendi ışığı köşe niteliğidir.

import * as THREE from 'three';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();

export interface Yer3 { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; sx?: number; sy?: number; sz?: number }

export class Orgu {
    private p: number[] = []; private n: number[] = []; private c: number[] = []; private i: number[] = []; private h: number[] = [];
    /** Bu hücrenin hasar durumu okunur. */
    hx = 0; hz = 0;

    /** `isi`: kendi ışığının gücü (0 mat). */
    ekle(g: THREE.BufferGeometry, renk: number, y: Yer3 = {}, isi = 0): this {
        const k = g.index ? g.toNonIndexed() : g, pos = k.attributes.position, nor = k.attributes.normal ?? (k.computeVertexNormals(), k.attributes.normal);
        _m.compose(_p.set(y.x ?? 0, y.y ?? 0, y.z ?? 0), _q.setFromEuler(_e.set(y.rx ?? 0, y.ry ?? 0, y.rz ?? 0)), _s.set(y.sx ?? 1, y.sy ?? 1, y.sz ?? 1));
        const nm = new THREE.Matrix3().getNormalMatrix(_m), v = new THREE.Vector3(), ters = _m.determinant() < 0;
        _c.setHex(renk);
        const sira = Array.from({ length: pos.count }, (_, a) => (ters ? a - (a % 3) + 2 - (a % 3) : a));
        for (const a of sira) {
            v.fromBufferAttribute(pos, a).applyMatrix4(_m); this.p.push(v.x, v.y, v.z);
            v.fromBufferAttribute(nor, a).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
            this.c.push(_c.r, _c.g, _c.b); this.i.push(isi); this.h.push(this.hx, this.hz);
        }
        if (k !== g) k.dispose();
        return this;
    }

    /** Aynı biçimi x ekseninde aynalı iki kez. */
    cift(g: THREE.BufferGeometry, renk: number, y: Yer3, isi = 0): this {
        this.ekle(g, renk, y, isi);
        return this.ekle(g, renk, { ...y, x: -(y.x ?? 0), ry: -(y.ry ?? 0), rz: -(y.rz ?? 0), sx: -(y.sx ?? 1) }, isi);
    }

    /** Pişmiş hâli: aynı parça her yere kaydırılarak kopyalanır. */
    pisir(): Pismis { return { p: new Float32Array(this.p), n: new Float32Array(this.n), c: new Float32Array(this.c), i: new Float32Array(this.i) }; }

    bitir(): THREE.BufferGeometry {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
        g.setAttribute('aIsi', new THREE.Float32BufferAttribute(this.i, 1));
        g.setAttribute('aHucre', new THREE.Float32BufferAttribute(this.h, 2));
        return g;
    }
}

export interface Pismis { p: Float32Array; n: Float32Array; c: Float32Array; i: Float32Array }
/** Pişmiş parçaları yerlerine kaydırıp tek geometri yapar. */
export function birlestir(l: { g: Pismis; x: number; z: number; hx: number; hz: number }[]): THREE.BufferGeometry {
    const top = l.reduce((a, q) => a + q.g.i.length, 0), p = new Float32Array(top * 3), n = new Float32Array(top * 3), c = new Float32Array(top * 3), i = new Float32Array(top), h = new Float32Array(top * 2);
    let o = 0;
    for (const { g, x, z, hx, hz } of l) {
        const s = g.i.length;
        n.set(g.n, o * 3); c.set(g.c, o * 3); i.set(g.i, o);
        for (let k = 0; k < s; k++) { const a = (o + k) * 3, b = k * 3; p[a] = g.p[b] + x; p[a + 1] = g.p[b + 1]; p[a + 2] = g.p[b + 2] + z; h[(o + k) * 2] = hx; h[(o + k) * 2 + 1] = hz; }
        o += s;
    }
    const g = new THREE.BufferGeometry();
    for (const [ad, d, b] of [['position', p, 3], ['normal', n, 3], ['color', c, 3], ['aIsi', i, 1], ['aHucre', h, 2]] as const) g.setAttribute(ad, new THREE.BufferAttribute(d, b));
    return g;
}

const bellek = new Map<string, THREE.BufferGeometry>();
const sakla = (k: string, f: () => THREE.BufferGeometry): THREE.BufferGeometry => { let g = bellek.get(k); if (!g) bellek.set(k, g = f()); return g; };

/** Kenarları kırık kutu; `daral`: ön yüz (z+) bu oranla daralır. */
export function kutu(w: number, h: number, d: number, k = 0.5, daral = 1): THREE.BufferGeometry {
    return sakla(`k${w},${h},${d},${k},${daral}`, () => {
        const s = new THREE.Shape(), x = w / 2, y = h / 2, q = Math.min(k, x * 0.9, y * 0.9);
        s.moveTo(-x + q, -y); s.lineTo(x - q, -y); s.lineTo(x, -y + q); s.lineTo(x, y - q); s.lineTo(x - q, y); s.lineTo(-x + q, y); s.lineTo(-x, y - q); s.lineTo(-x, -y + q); s.closePath();
        const b = Math.min(k, d * 0.3), g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b * 0.8, bevelOffset: -b * 0.8, bevelSegments: 1, curveSegments: 1 });
        g.translate(0, 0, -d / 2 + b);
        if (daral !== 1) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = (p.getZ(i) + d / 2) / d, o = 1 + (daral - 1) * t; p.setX(i, p.getX(i) * o); p.setY(i, p.getY(i) * (1 + (o - 1) * 0.6)); } }
        g.computeVertexNormals();
        return g;
    });
}
/** z eksenine yatık boru; r1 arkada, r2 önde. */
export const boru = (r1: number, r2: number, l: number, n = 12): THREE.BufferGeometry => sakla(`b${r1},${r2},${l},${n}`, () => new THREE.CylinderGeometry(r2, r1, l, n).rotateX(Math.PI / 2));
export const dik = (r1: number, r2: number, h: number, n = 12): THREE.BufferGeometry => sakla(`d${r1},${r2},${h},${n}`, () => new THREE.CylinderGeometry(r2, r1, h, n));
/** Boruyu saran bilezik (ekseni z). */
export const bilezik = (r: number, t: number, n = 14): THREE.BufferGeometry => sakla(`h${r},${t},${n}`, () => new THREE.TorusGeometry(r, t, 6, n));
/** Yere yatık halka (ekseni y). */
export const halka = (r: number, t: number, n = 20): THREE.BufferGeometry => sakla(`y${r},${t},${n}`, () => new THREE.TorusGeometry(r, t, 6, n).rotateX(Math.PI / 2));
export const kure = (r: number, d = 1): THREE.BufferGeometry => sakla(`s${r},${d}`, () => new THREE.SphereGeometry(r, 16 * d, 10 * d));
export const kristal = (r: number, h: number): THREE.BufferGeometry => sakla(`c${r},${h}`, () => { const g = new THREE.CylinderGeometry(0, r, h, 5, 1).toNonIndexed(); g.computeVertexNormals(); return g; });
