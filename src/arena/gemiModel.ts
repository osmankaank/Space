// Modüler geminin çizimi. Hücrelerin birleşik dış hattından pahlı tek gövde çıkar; parçaların aygıtları üstüne oturur.
// Kirişler gövdeye karışmaz, açık kafes çizilir: gemiyi nereden koparacağın görünür.
// Bir gemi iki örgüdür (gövde, aygıt); parçaların hasarı, parlaması ve yangını hücre dokusundan okunur.

import * as THREE from 'three';
import { DIS, HUCRE, RENK, tanim, type ParcaKod } from '../../shared/arena/tanim';
import { anahtar, komsular, type Hucre, type Modul } from '../../shared/arena/izgara';
import { Orgu, birlestir, type Pismis, bilezik, boru, dik, halka, kristal, kure, kutu } from './geo';
import { govdeDokusu } from './govdeDoku';

export interface Boya { govde: number; levha: number; metal: number; koyu: number; isik: number; cam: number; /** Rakibin bütün ışıkları bu sıcak paletten: dost ile düşman bir bakışta ayrılır. */ sicak?: readonly number[] }
export const BOYA = {
    ben: { govde: 0xd4d9e2, levha: 0x8d98aa, metal: 0x59616f, koyu: 0x262b35, isik: 0x3fd8ff, cam: 0x1b6fa8 },
    rakip: { govde: 0x8f6a60, levha: 0xa87c6c, metal: 0x5a5458, koyu: 0x261f22, isik: 0xff4a2c, cam: 0xff3a1c, sicak: [0xff5a2a, 0xff8f3a, 0xffb347, 0xff3f5e, 0xff6f91, 0xf2542d] },
    dev: { govde: 0x4d4666, levha: 0x6d6290, metal: 0x4a4656, koyu: 0x14121a, isik: 0xb45cff, cam: 0xc070ff, sicak: [0xb45cff, 0xff5cc8, 0x8a6bff, 0xff7ae0, 0xd38cff, 0xff4fa0] },
    dost: { govde: 0xc9dccf, levha: 0x7fa593, metal: 0x55665f, koyu: 0x222e2a, isik: 0x54f0b0, cam: 0x1b8f6a },
} satisfies Record<string, Boya>;

const N = 2 * DIS + 1;
/** Gövdenin alt ve üst yüzü (br). */
const ALT = -4.2, UST = 2.6;

let _doku: ReturnType<typeof govdeDokusu> | null = null;
const doku = () => (_doku ??= govdeDokusu());
/** Bütün gemilerin ortak saati. */
export const uZaman = { value: 0 };

function malzeme(govde: boolean, durum: THREE.DataTexture, isik: number): THREE.MeshStandardMaterial {
    const d = doku(), m = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: govde ? 0.55 : 0.72, roughness: govde ? 0.62 : 0.42 });
    if (govde) { m.map = d.renk; m.normalMap = d.normal; m.normalScale.set(0.75, 0.75); m.roughnessMap = d.puruz; m.roughness = 1; }
    m.onBeforeCompile = s => {
        s.uniforms.tDurum = { value: durum }; s.uniforms.uT = uZaman; s.uniforms.uIsik = { value: new THREE.Color(isik) };
        s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute float aIsi; attribute vec2 aHucre; varying float vIsi; varying vec2 vHuc; varying vec3 vYer;`)
            .replace('#include <begin_vertex>', `#include <begin_vertex>
vIsi = aIsi; vYer = position; vHuc = ${govde ? `floor(position.xz / ${HUCRE.toFixed(1)} + 0.5)` : 'aHucre'};`);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tDurum; uniform float uT; uniform vec3 uIsik; varying float vIsi; varying vec2 vHuc; varying vec3 vYer;
float h31(vec3 p) { p = fract(p * vec3(127.1, 311.7, 74.7)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
float gn3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y), mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
            .replace('#include <color_fragment>', `#include <color_fragment>
vec2 hc = ${govde ? `floor(vYer.xz / ${HUCRE.toFixed(1)} + 0.5)` : 'vHuc'};
vec4 dr = texture2D(tDurum, (hc + ${(DIS + 0.5).toFixed(1)}) / ${N.toFixed(1)});
float nz = gn3(vYer * 0.22 + 7.0) * 0.65 + gn3(vYer * 0.62) * 0.35;
float yara = dr.g, is = smoothstep(0.95 - yara * 0.95, 1.15 - yara * 0.95, nz + 0.22);
diffuseColor.rgb *= mix(1.0, 0.10, is * step(0.02, yara));`)
            .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float sus = step(0.5, dr.a);
totalEmissiveRadiance += vColor.rgb * vIsi * (1.0 - yara * 0.55) * mix(1.0, 0.06 + 0.25 * step(0.86, h31(vec3(hc, floor(uT * 14.0)))), sus);
float catlak = smoothstep(0.035, 0.0, abs(nz - 0.5)) * smoothstep(0.3, 0.85, yara);
totalEmissiveRadiance += vec3(1.0, 0.28, 0.05) * catlak * (1.1 + 0.7 * sin(uT * 7.0 + hc.x * 2.0));
totalEmissiveRadiance += vec3(1.0, 0.36, 0.06) * dr.b * smoothstep(0.42, 0.75, gn3(vec3(vYer.xz * 0.28, uT * 3.0))) * 1.9;
totalEmissiveRadiance += vec3(1.0, 0.92, 0.82) * dr.r * 1.7;`);
    };
    m.customProgramCacheKey = () => (govde ? 'arena-govde' : 'arena-aygit');
    return m;
}

// ---------------------------------------------------------------- gövde hattı

/** Hücre kümesinin dış hatları: köşeleri pahlı kapalı çizgiler. */
function hatlar(h: Hucre[]): { nokta: THREE.Vector2[]; delik: boolean }[] {
    const var_ = new Set(h.map(([x, z]) => anahtar(x, z))), dolu = (x: number, z: number) => var_.has(anahtar(x, z)), git = new Map<string, [number, number][]>();
    const kenar = (a: [number, number], b: [number, number]) => { const k = a.join(); git.set(k, [...(git.get(k) ?? []), b]); };
    for (const [x, z] of h) {
        if (!dolu(x, z - 1)) kenar([x, z], [x + 1, z]);
        if (!dolu(x + 1, z)) kenar([x + 1, z], [x + 1, z + 1]);
        if (!dolu(x, z + 1)) kenar([x + 1, z + 1], [x, z + 1]);
        if (!dolu(x - 1, z)) kenar([x, z + 1], [x, z]);
    }
    const out: { nokta: THREE.Vector2[]; delik: boolean }[] = [];
    while (git.size) {
        const [k0] = git.keys(), bas = k0.split(',').map(Number) as [number, number], yol: [number, number][] = [bas];
        let su = bas, once: [number, number] | null = null;
        for (let g = 0; g < 999; g++) {
            const l = git.get(su.join())!;
            // Çapraz değen iki hücrede içeride kal: sağa dönen kenar seçilir
            let j = 0;
            if (l.length > 1 && once) { const d = [su[0] - once[0], su[1] - once[1]]; j = l.findIndex(b => d[0] * (b[1] - su[1]) - d[1] * (b[0] - su[0]) > 0); if (j < 0) j = 0; }
            const b = l.splice(j, 1)[0];
            if (!l.length) git.delete(su.join());
            once = su; su = b;
            if (su[0] === bas[0] && su[1] === bas[1]) break;
            yol.push(su);
        }
        const kose = yol.filter((p, i) => { const a = yol[(i + yol.length - 1) % yol.length], b = yol[(i + 1) % yol.length]; return (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]) !== 0; });
        const nk: THREE.Vector2[] = [];
        let alan = 0;
        kose.forEach((p, i) => {
            const a = kose[(i + kose.length - 1) % kose.length], b = kose[(i + 1) % kose.length];
            alan += p[0] * b[1] - b[0] * p[1];
            const la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), da = [(a[0] - p[0]) / la, (a[1] - p[1]) / la], db = [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb];
            const dis = (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]) > 0;
            // Öne ve dışa bakan köşe uzun pahlanır: burun ve kanat ucu sivrilir
            const zYon = da[1] || db[1], on = dis && zYon < 0;
            const pah = (yon: number[], l: number) => Math.min(l * 0.46, dis ? (yon[1] !== 0 ? (on ? 0.92 : 0.3) : (on ? 0.42 : 0.3)) : 0.3);
            const x = (v: number) => (v - 0.5) * HUCRE;
            nk.push(new THREE.Vector2(x(p[0] + da[0] * pah(da, la)), -x(p[1] + da[1] * pah(da, la))), new THREE.Vector2(x(p[0] + db[0] * pah(db, lb)), -x(p[1] + db[1] * pah(db, lb))));
        });
        out.push({ nokta: nk, delik: alan < 0 });
    }
    return out;
}

function govdeGeo(h: Hucre[], b: Boya): THREE.BufferGeometry | null {
    if (!h.length) return null;
    const l = hatlar(h), dis = l.filter(q => !q.delik).map(q => new THREE.Shape(q.nokta));
    for (const d of l.filter(q => q.delik)) { const p = d.nokta[0], s = dis.find(q => THREE.ShapeUtils.area(q.getPoints()) !== 0 && icinde(p, q.getPoints())); (s ?? dis[0])?.holes.push(new THREE.Path(d.nokta)); }
    const g = new THREE.ExtrudeGeometry(dis, { depth: UST - ALT - 3, bevelEnabled: true, bevelThickness: 1.5, bevelSize: 1.7, bevelOffset: -1.2, bevelSegments: 2, curveSegments: 1 }).rotateX(-Math.PI / 2).translate(0, ALT + 1.5, 0);
    const p = g.attributes.position, n = g.attributes.normal, renk = new Float32Array(p.count * 3), uv = new Float32Array(p.count * 2), c1 = new THREE.Color(b.govde), c2 = new THREE.Color(b.koyu);
    for (let i = 0; i < p.count; i++) {
        const ust = n.getY(i) > 0.5, c = ust ? c1 : c2.clone().lerp(c1, Math.max(0, n.getY(i)) * 0.8 + 0.12);
        renk.set([c.r, c.g, c.b], i * 3);
        const yan = Math.abs(n.getY(i)) < 0.5;
        uv.set(yan ? [(p.getX(i) + p.getZ(i)) / 62, p.getY(i) / 62] : [p.getX(i) / 62, p.getZ(i) / 62], i * 2);
    }
    g.setAttribute('color', new THREE.BufferAttribute(renk, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('aIsi', new THREE.BufferAttribute(new Float32Array(p.count), 1));
    g.setAttribute('aHucre', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2));
    return g;
}
function icinde(p: THREE.Vector2, q: THREE.Vector2[]): boolean {
    let c = false;
    for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i].y > p.y) !== (q[j].y > p.y) && p.x < ((q[j].x - q[i].x) * (p.y - q[i].y)) / (q[j].y - q[i].y) + q[i].x) c = !c;
    return c;
}

// ---------------------------------------------------------------- aygıtlar

/** Desteklerin kendi rengi: hangi destek hangi silaha bağlı, ışığından okunur. */
export const DESTEK_RENK: Partial<Record<ParcaKod, number>> = {
    cogaltici: 0xffd166, hizlandirici: 0x7dff8a, agirlastirici: 0xff7a45, delici: 0xffffff, genisletici: 0x9f8bff, sektirici: 0x5af0d0,
    gudumleyici: 0xff6fae, atesleyici: 0xff5a1f, dondurucu: 0x7fd4ff, iletken: 0x5f8bff, emici: 0xff3f5e, tetikleyici: 0xffe94a, ikizleyici: 0xffb040,
};

export const destekRengi = (k: ParcaKod, b: Boya): number => { const r = DESTEK_RENK[k] ?? b.isik; return b.sicak ? b.sicak[(r >> 4) % b.sicak.length] : r; };

/** Bir parçanın aygıtı; `cx, cz` merkezi, `en, boy` hücre sayısı. Hepsi parça merkezine göre çizilir. */
export function aygit(o: Orgu, kod: ParcaKod, renk: number, en: number, boy: number, cx: number, cz: number, b: Boya): void {
    const w = (c: number): number => (b.sicak ? b.sicak[(c >> 4) % b.sicak.length] : c);
    const U = UST, G = b.govde, L = b.levha, M = b.metal, K = b.koyu, I = b.isik, T = RENK[renk], W = en * HUCRE, D = boy * HUCRE;
    const e = (g: THREE.BufferGeometry, r: number, y: { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; sx?: number; sy?: number; sz?: number } = {}, i = 0) => o.ekle(g, r, { ...y, x: cx + (y.x ?? 0), y: U + (y.y ?? 0), z: cz + (y.z ?? 0) }, i);
    const c = (g: THREE.BufferGeometry, r: number, y: { x: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; sy?: number; sz?: number }, i = 0) => { e(g, r, y, i); e(g, r, { ...y, x: -y.x, ry: -(y.ry ?? 0), rz: -(y.rz ?? 0) }, i); };
    const kademe = (z: number, w: number) => { if (renk > 0) e(kutu(w, 0.5, 0.9, 0.1), T, { y: 0.35, z }, 2.6); };   // renk şeridi
    switch (kod) {
        case 'kokpit':
            e(kure(1, 2), G, { y: -0.6, z: 0.5, sx: 4.7, sy: 4.1, sz: 10.4 });
            e(kure(1, 2), b.cam, { y: 1.5, z: 3.0, sx: 2.7, sy: 2.7, sz: 5.2 }, b.sicak ? 2.6 : 1.1);
            e(kutu(1, 0.7, 7.5, 0.2), K, { y: 3.6, z: -3.4 });
            c(kutu(1.5, 2.2, 8.5, 0.5, 0.6), L, { x: 4.5, y: -0.6, z: -2.6 });
            c(kutu(0.5, 0.5, 5, 0.1), I, { x: 5.35, y: 0, z: -2.6 }, 3);
            c(boru(0.55, 0.45, 5), M, { x: 3.1, y: -1, z: 9 });
            break;
        case 'kiris': case 'uzunkiris': {
            // Açık kafes: iki kiriş arası çapraz teller, ortada ışıklı kablo
            const yatik = en > boy, l = (yatik ? W : D) + 1.6, n = Math.round(l / 5), dn = yatik ? Math.PI / 2 : 0;
            const f = (g: THREE.BufferGeometry, r: number, x: number, y: number, z: number, ry = 0, i = 0) => { const s = Math.sin(dn), k = Math.cos(dn); e(g, r, { x: x * k + z * s, y: y - 3.2, z: -x * s + z * k, ry: ry + dn }, i); };
            for (const x of [-2.7, 2.7]) { f(kutu(1.2, 1.4, l, 0.3), L, x, 0.9, 0); f(kutu(0.9, 1.0, l, 0.3), M, x, -1.6, 0); }
            for (let i = 0; i < n; i++) f(kutu(0.6, 0.6, 7, 0.15), M, 0, 0.7, -l / 2 + (i + 0.5) * (l / n), (i % 2 ? 1 : -1) * 0.92);
            f(kutu(b.sicak ? 1.5 : 0.6, 0.6, l, 0.1), b.sicak ? 0xffc93a : I, 0, b.sicak ? 1.9 : -0.7, 0, 0, b.sicak ? 3.2 : 1.5);   // rakipte kesim yeri: kehribar şerit
            for (const z of [-l / 2 + 0.7, l / 2 - 0.7]) f(kutu(7.4, 3.6, 1.4, 0.4), K, 0, -0.3, z);
            break;
        }
        case 'zirh': case 'agirzirh': {
            const ag = kod === 'agirzirh', h = ag ? 3.4 : 2.2;
            e(kutu(W - 0.8, h, D - 0.8, 1.1), G, { y: h / 2 - 0.4 });
            e(kutu(W - 4.4, h * 0.5, D - 4.0, 0.8), L, { y: h + 0.1 });
            c(kutu(1.3, 1, D - 3, 0.2), K, { x: W / 2 - 3.2, y: h - 0.1 });
            if (ag) { for (const z of [-4.6, 4.6]) e(kutu(W - 7, 1.2, 1.1, 0.2), K, { y: h + 1, z }); e(kutu(5, 1.6, 5, 0.6), G, { y: h + 1.2, ry: Math.PI / 4 }); }
            else e(kutu(1.4, 0.5, D - 5, 0.1), I, { y: h + 0.8 }, 1.2);
            kademe(D / 2 - 1.2, W - 6);
            break;
        }
        case 'ayna':
            for (let i = 0; i < 4; i++) e(kutu(4.4, 0.8, 8.4, 0.25), 0xf4fbff, { x: -7.2 + i * 4.8, y: 1.5, rz: i % 2 ? 0.34 : -0.34 }, 0.12);
            e(kutu(W - 1, 1.2, 1.4, 0.3), M, { y: 0.8, z: -4.4 }); e(kutu(W - 1, 1.2, 1.4, 0.3), M, { y: 0.8, z: 4.4 });
            kademe(4.4, W - 6);
            break;
        case 'lazer':
            e(kutu(7.4, 3.2, 8.4, 0.9, 0.86), G, { y: 1.2, z: -4.8 });
            e(kutu(4, 1.2, 5, 0.4), K, { y: 3.1, z: -4.8 });
            c(boru(1.35, 1.1, 12), M, { x: 1.9, y: 1.5, z: 4.8 });
            for (const z of [1.5, 4.2, 6.9]) c(bilezik(1.45, 0.42), K, { x: 1.9, y: 1.5, z });
            c(boru(0.75, 0.75, 0.8), I, { x: 1.9, y: 1.5, z: 10.9 }, 5);
            e(kutu(1, 0.7, 4, 0.2), I, { y: 3.9, z: -4.8 }, 2.4);
            kademe(-9.2, 5);
            break;
        case 'sacma':
            e(kutu(W - 2, 4, 5.4, 1), G, { y: 1.4, z: -1.8 });
            e(kutu(W - 7, 1.4, 3, 0.4), K, { y: 3.8, z: -1.8 });
            for (const x of [-6.3, -2.1, 2.1, 6.3]) { e(boru(1.75, 1.95, 6), M, { x, y: 1.3, z: 3.4 }); e(boru(1.3, 1.3, 0.4), 0xff9040, { x, y: 1.3, z: 6.35 }, 1.6); }
            e(kutu(W - 3, 1.2, 1, 0.3), K, { y: 3, z: 3.2 });
            kademe(-4.7, W - 6);
            break;
        case 'plazma':
            e(dik(8.6, 7.8, 2.4, 10), G, { y: 0.6, z: -1.5 });
            e(kure(5.3, 1), I, { y: 3.4, z: -1.5, sy: 0.85 }, 2.6);
            e(halka(6.6, 0.85), M, { y: 3.4, z: -1.5 });
            for (let i = 0; i < 4; i++) { const a = 0.785 + i * 1.571; e(kutu(1.6, 5, 2.6, 0.4), L, { x: Math.sin(a) * 6.6, y: 2.4, z: -1.5 + Math.cos(a) * 6.6, ry: a }); }
            e(boru(3.2, 2.7, 6.4), M, { y: 2, z: 7.4 }); e(bilezik(3.1, 0.6), K, { y: 2, z: 9.6 }); e(boru(2, 2, 0.5), I, { y: 2, z: 10.5 }, 3);
            kademe(-9.2, 9);
            break;
        case 'roket':
            e(kutu(W - 2, 4.6, 8.4, 0.9), G, { y: 1.8 });
            for (let i = 0; i < 4; i++) for (const y of [0.9, 3]) { const x = -6.6 + i * 4.4; e(boru(1.5, 1.5, 0.8), K, { x, y, z: 4.2 }); e(boru(1.05, 0.2, 1.6), 0xff5330, { x, y, z: 4.9 }, 0.9); }
            e(kutu(W - 6, 0.7, 1.2, 0.2), K, { y: 4.4, z: 1.6 }); e(kutu(W - 6, 0.7, 1.2, 0.2), K, { y: 4.4, z: -1.4 });
            kademe(-4.6, W - 6);
            break;
        case 'ray':
            e(kutu(8, 4, 9, 1, 0.8), G, { y: 1.5, z: -14.6 });
            c(kutu(1.7, 3, 32, 0.5), L, { x: 2.5, y: 1.6, z: 4 });
            e(kutu(1.5, 0.8, 30, 0.2), I, { y: 1.3, z: 4 }, 2.2);
            for (let z = -8; z <= 18; z += 5.2) e(kutu(8, 1.5, 1.7, 0.4), K, { y: 3, z });
            e(dik(2, 1.6, 1.6), I, { y: 4.2, z: -14.6 }, 2);
            kademe(-19, 5);
            break;
        case 'isin':
            e(kutu(7.2, 3.4, 9, 0.9, 0.85), G, { y: 1.2, z: -9.6 });
            c(kutu(1.1, 3.6, 16, 0.4, 0.8), L, { x: 2.9, y: 1.7, z: 1.5 });
            e(boru(1.25, 1.25, 17, 6), I, { y: 1.8, z: 2.4 }, 2.8);
            for (const z of [-3.5, 1.5, 6.5]) e(bilezik(2.6, 0.55), M, { y: 1.8, z });
            e(kure(2.6), b.cam, { y: 1.8, z: 12.2, sz: 0.7 }, 2);
            kademe(-14.4, 5);
            break;
        case 'testere':
            e(kutu(9, 3.2, 11, 1), G, { y: 0.8, z: -4.6 });
            c(kutu(1.8, 2.4, 13, 0.6, 0.7), L, { x: 3.4, y: 2.1, z: 0.6 });
            e(dik(2.6, 2.2, 3.4), M, { y: 2.4, z: 0 }); e(dik(1.2, 1.2, 0.6), I, { y: 4.4, z: 0 }, 2.6);
            kademe(-9.4, 6);
            break;
        case 'dron':
            e(kutu(W - 1.4, 2, 8.8, 0.7), G, { y: 0.4 });
            c(dik(3.4, 3.4, 0.5, 6), K, { x: 4.8, y: 1.6 }); c(halka(2.9, 0.35, 6), I, { x: 4.8, y: 1.9 }, 2.4);
            e(kutu(1.4, 2.6, 6, 0.4), M, { y: 1.6 });
            kademe(-4.7, W - 7);
            break;
        case 'motor':
            e(kutu(7.6, 4.2, 10, 1.1, 0.72), G, { y: 0.6, z: 3 });
            e(boru(3.5, 3.0, 6, 14), M, { y: 0.4, z: -4.6 }); e(bilezik(3.5, 0.7), K, { y: 0.4, z: -5.4 });
            e(boru(3.9, 3.3, 2.4, 14), L, { y: 0.4, z: -8.2 }); e(boru(2.9, 2.9, 0.5, 14), I, { y: 0.4, z: -9.3 }, 4.5);
            c(kutu(0.8, 2, 7, 0.3), K, { x: 3.9, y: 1.4, z: 2.4 });
            kademe(7.4, 4);
            break;
        case 'yanitici':
            e(kutu(7, 3, 7, 1), G, { y: 0.6 });
            c(dik(1.5, 2.1, 3, 10), M, { x: 4, y: 0.8, rz: -Math.PI / 2 }); c(dik(1.3, 1.3, 0.4, 10), I, { x: 5.6, y: 0.8, rz: -Math.PI / 2 }, 3.6);
            kademe(-3.6, 4);
            break;
        case 'atilma':
            e(kutu(8, 3.6, 8, 1, 0.7), G, { y: 0.8, z: 4 });
            e(boru(4.4, 3, 8, 8), M, { y: 0.8, z: -4 }); e(boru(3.5, 3.5, 0.5, 8), 0xffb347, { y: 0.8, z: -8.1 }, 3.4);
            for (const z of [1.4, 3.8, 6.2]) { e(kutu(3.6, 0.5, 1, 0.15), 0xffb347, { x: 1.2, y: 2.8, z, ry: 0.6 }, 2); e(kutu(3.6, 0.5, 1, 0.15), 0xffb347, { x: -1.2, y: 2.8, z, ry: -0.6 }, 2); }
            kademe(8.4, 3);
            break;
        case 'kanca':
            e(kutu(7.6, 3.4, 9, 0.9), G, { y: 1, z: -4.6 }); e(dik(3, 3, 3, 10), M, { y: 2.8, z: -4.4 });
            e(boru(1.7, 1.7, 8), M, { y: 1.6, z: 3 });
            for (let i = 0; i < 3; i++) { const a = i * 2.094; e(kutu(0.9, 0.9, 4.6, 0.2), 0xffd35a, { x: Math.sin(a) * 1.9, y: 1.6 + Math.cos(a) * 1.9, z: 8.4, rx: -Math.cos(a) * 0.4, ry: Math.sin(a) * 0.4 }, 0.8); }
            kademe(-9.2, 5);
            break;
        case 'sok':
            e(kutu(W - 2, 2, 8, 0.8), G, { y: 0.4 });
            for (const x of [-5, 5]) { e(dik(1.1, 0.8, 5), M, { x, y: 3 }); for (const y of [1.8, 3, 4.2]) e(halka(1.9, 0.4, 12), K, { x, y }); e(kure(1.5), w(0x9fd8ff), { x, y: 6 }, 3.2); }
            kademe(-4.4, W - 6);
            break;
        case 'mayin':
            e(kutu(8, 2, 8, 0.8), G, { y: 0.3 });
            for (let i = 0; i < 3; i++) { const a = i * 2.094; e(kure(2.1), K, { x: Math.sin(a) * 2.3, y: 2, z: Math.cos(a) * 2.3 }); e(kure(0.8), 0xff4030, { x: Math.sin(a) * 2.3, y: 3.8, z: Math.cos(a) * 2.3 }, 3); }
            kademe(-4, 4);
            break;
        case 'kalkan':
            e(dik(9, 8, 2, 8), G, { y: 0.4 }); e(kure(6.4, 1), w(0x3d9dff), { y: 0.8, sy: 0.62 }, 1.1);
            e(halka(7.2, 0.7, 8), M, { y: 1.8 }); for (let i = 0; i < 4; i++) { const a = i * 1.571; e(kutu(1.4, 3.6, 3, 0.4), L, { x: Math.sin(a) * 7.4, y: 1.8, z: Math.cos(a) * 7.4, ry: a }); }
            kademe(-9.2, 8);
            break;
        case 'onarim':
            e(kutu(8, 2.4, 8, 0.9), G, { y: 0.5 }); e(kutu(1.7, 0.7, 5.4, 0.2), w(0x58ff96), { y: 2 }, 2.4); e(kutu(5.4, 0.7, 1.7, 0.2), w(0x58ff96), { y: 2 }, 2.4);
            kademe(-4, 4);
            break;
        case 'miknatis':
            e(kutu(8, 1.8, 8, 0.8), G, { y: 0.2 }); c(kutu(2, 2.4, 6, 0.4), 0xd8433a, { x: 2.4, y: 1.9, z: 0.8 }); e(kutu(6.8, 2.4, 2, 0.4), 0xd8433a, { y: 1.9, z: -2.6 });
            c(kutu(2.05, 2.45, 1.4, 0.3), 0xffffff, { x: 2.4, y: 1.9, z: 3.9 }, 1.6);
            kademe(-4.2, 4);
            break;
        case 'kasirga':
            e(kutu(W - 2, 5, 14, 1.2, 0.86), G, { y: 1.8, z: -6.4 }); e(kutu(W - 8, 1.6, 9, 0.5), K, { y: 4.8, z: -6.4 });
            e(boru(5.2, 5.2, 3, 12), L, { y: 2.4, z: 2 }); for (let i = 0; i < 6; i++) { const a = i * 1.047; e(boru(1.15, 1.05, 16), M, { x: Math.sin(a) * 3.3, y: 2.4 + Math.cos(a) * 3.3, z: 8 }); e(boru(0.7, 0.7, 0.5), 0xffb040, { x: Math.sin(a) * 3.3, y: 2.4 + Math.cos(a) * 3.3, z: 16.1 }, 3); }
            e(bilezik(4.6, 0.7, 18), K, { y: 2.4, z: 11 }); c(kutu(1, 1, 11, 0.3), 0xffb040, { x: 8.6, y: 2, z: -6.4 }, 2.4);
            break;
        case 'karadelik':
            e(dik(9.2, 8.4, 2, 12), K, { y: 0.4 }); e(kure(4.6, 2), 0x000000, { y: 5 }); e(halka(6.4, 0.5, 40), 0xc07bff, { y: 5, rx: 0.35 }, 4); e(halka(7.8, 0.25, 40), 0x7f5bff, { y: 5, rx: -0.2, rz: 0.3 }, 3);
            for (let i = 0; i < 3; i++) { const a = i * 2.094; e(kutu(1.6, 6, 2.6, 0.5), G, { x: Math.sin(a) * 7.6, y: 2.8, z: Math.cos(a) * 7.6, ry: a, rx: 0 }); }
            break;
        case 'kiskac':
            e(kutu(12, 4, 9, 1.1), G, { y: 1.4, z: -5 }); e(dik(3.6, 3.2, 3), M, { y: 4, z: -4 }); e(dik(1.5, 1.5, 0.5), 0xffb040, { y: 5.7, z: -4 }, 3);
            c(kutu(3, 3, 13, 0.7, 0.6), L, { x: 5.6, y: 3, z: 4, ry: 0.42 }); c(kutu(2.2, 2.6, 9, 0.6, 0.3), G, { x: 6.2, y: 3, z: 12.4, ry: -0.5 }); c(dik(1.7, 1.7, 3.4), K, { x: 7.8, y: 3, z: 8.6 });
            break;
        case 'yutankalkan':
            e(dik(9.4, 8.2, 2.4, 6), G, { y: 0.4 }); e(kure(5.4, 2), w(0xffb040), { y: 2.6, sy: 0.7 }, 1.7); for (const h of [1.8, 3.4, 5]) e(halka(8.2 - h, 0.45, 6), M, { y: h });
            for (let i = 0; i < 6; i++) { const a = i * 1.047; e(kutu(1, 1, 4, 0.3), 0xffb040, { x: Math.sin(a) * 7, y: 2, z: Math.cos(a) * 7, ry: a }, 2.2); }
            break;
        default: destekAygit(e, c, kod, b); kademe(-4.1, 4);
    }
}

type Ekle = (g: THREE.BufferGeometry, r: number, y?: { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; sx?: number; sy?: number; sz?: number }, i?: number) => void;
type Cift = (g: THREE.BufferGeometry, r: number, y: { x: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number }, i?: number) => void;
/** Destek: ortak altıgen yuva, ortasında ne yaptığını gösteren biçim. */
function destekAygit(e: Ekle, c: Cift, kod: ParcaKod, b: Boya): void {
    const R = destekRengi(kod, b);
    e(dik(4.7, 4.3, 1.8, 6), b.koyu, { y: 0.3 }); e(halka(4.2, 0.35, 6), R, { y: 1.2 }, 1.8);
    switch (kod) {
        case 'cogaltici': for (const x of [-2, 0, 2]) e(dik(0.75, 0.75, x ? 2.4 : 3.4), R, { x, y: 2.2 }, 1.8); break;
        case 'hizlandirici': for (const z of [-1.7, 0.2, 2.1]) c(kutu(2.9, 0.7, 0.9, 0.2), R, { x: 1.05, y: 1.9, z, ry: 0.62 }, 2.2); break;
        case 'agirlastirici': e(kutu(4.2, 3, 4.2, 0.7), b.metal, { y: 2.3 }); e(kutu(4.3, 0.7, 4.3, 0.2), R, { y: 2.3 }, 1.8); break;
        case 'delici': e(boru(1.9, 0, 6.6, 4), R, { y: 2.2, z: 0.4 }, 1.3); break;
        case 'genisletici': e(halka(2.8, 0.5), R, { y: 2.4 }, 2); e(halka(1.4, 0.4), R, { y: 3.1 }, 2); break;
        case 'sektirici': c(kutu(3.4, 0.6, 5, 0.2), R, { x: 1.3, y: 2.3, rz: 0.75 }, 1.1); break;
        case 'gudumleyici': e(dik(3, 0.6, 1.5, 12), b.levha, { y: 2.2, rx: 0.5 }); e(kure(0.8), R, { y: 3.6, z: 0.8 }, 3); break;
        case 'atesleyici': for (const [x, h] of [[-1.5, 2.6], [0.2, 4.2], [1.7, 3]]) e(kristal(1.2, h), R, { x, y: 1.2 + h / 2, z: x * 0.4 }, 2.2); break;
        case 'dondurucu': for (let i = 0; i < 5; i++) { const a = i * 1.257; e(kristal(0.9, i % 2 ? 2.6 : 3.8), R, { x: Math.sin(a) * 1.6, y: 2.4, z: Math.cos(a) * 1.6, rx: Math.cos(a) * 0.35, rz: -Math.sin(a) * 0.35 }, 1.5); } break;
        case 'iletken': c(dik(0.6, 0.4, 3.6), b.levha, { x: 1.7, y: 2.6 }); c(kure(1), R, { x: 1.7, y: 4.5 }, 3); break;
        case 'emici': e(dik(0.4, 2.7, 2.6, 8), R, { y: 2.4 }, 1.3); break;
        case 'ikizleyici': for (const x of [-1.5, 1.5]) { e(kristal(1.5, 5), R, { x, y: 3.4 }, 2.4); e(kristal(1.5, 2.4), R, { x, y: 0.9, rx: Math.PI }, 2.4); } break;
        case 'tetikleyici': e(dik(2.4, 2.4, 1.2, 12), b.metal, { y: 1.7 }); e(dik(1.6, 1.4, 1.1, 12), R, { y: 2.6 }, 2.4); break;
    }
}

/** Testere diski: ayrı döner. */
let _disk: THREE.BufferGeometry | null = null;
export function testereDisk(): THREE.BufferGeometry {
    if (_disk) return _disk;
    const s = new THREE.Shape(), n = 18;
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, q = 6.283 / n; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 15.6, Math.sin(a) * 15.6); s.lineTo(Math.cos(a + q * 0.35) * 18.6, Math.sin(a + q * 0.35) * 18.6); s.lineTo(Math.cos(a + q * 0.55) * 14.6, Math.sin(a + q * 0.55) * 14.6); }
    s.closePath();
    const d = new THREE.Path(); d.absarc(0, 0, 11.2, 0, 6.283, true);   // ortası açık halka: altındaki gemi görünür s.holes.push(d);
    const o = new Orgu().ekle(new THREE.ExtrudeGeometry(s, { depth: 0.8, bevelEnabled: true, bevelSize: 0.5, bevelThickness: 0.5, bevelSegments: 1 }).rotateX(Math.PI / 2), 0x7d8796, { y: 0.4 }).ekle(halka(13.2, 0.42, 40), 0xff7a3a, { y: 1.1 }, 2.6).ekle(dik(3.4, 2.8, 1.6), 0x4a515d, { y: 0.6 }).ekle(halka(2.9, 0.4, 20), 0xff7a3a, { y: 1.5 }, 1.6);
    for (let i = 0; i < 3; i++) o.ekle(kutu(1.8, 0.9, 9, 0.3), 0x4a515d, { x: Math.sin(i * 2.094) * 7.4, y: 0.5, z: Math.cos(i * 2.094) * 7.4, ry: i * 2.094 });
    return (_disk = o.bitir());
}

// ---------------------------------------------------------------- gemi

export interface Durum { parla: number; yara: number; yangin: number; sus: boolean }

const pismis = new Map<string, Pismis>();

export class GemiModel {
    readonly g = new THREE.Group();
    private durum = new Uint8Array(N * N * 4);
    private tDurum = new THREE.DataTexture(this.durum, N, N);
    private govdeM: THREE.MeshStandardMaterial;
    private aygitM: THREE.MeshStandardMaterial;
    private ormGovde = new THREE.Mesh();
    private ormAygit = new THREE.Mesh();
    readonly diskler: { mesh: THREE.Mesh; modul: Modul }[] = [];
    /** Motor ağızları (yerel): alev buradan çıkar. */
    motorlar: { x: number; z: number; r: number; modul: Modul }[] = [];

    constructor(readonly boya: Boya) {
        this.tDurum.magFilter = this.tDurum.minFilter = THREE.NearestFilter;
        this.govdeM = malzeme(true, this.tDurum, boya.isik);
        this.aygitM = malzeme(false, this.tDurum, boya.isik);
        this.ormGovde.material = this.govdeM; this.ormAygit.material = this.aygitM;
        for (const m of [this.ormGovde, this.ormAygit]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.g.add(m); }
    }

    /** Parçalar değişince yeniden kurulur. */
    kur(m: readonly Modul[]): void {
        const h = new Map<number, Modul>();
        for (const x of m) for (const c of x.hucre) h.set(anahtar(c[0], c[1]), x);
        const go = govdeGeo(m.filter(x => x.kod !== 'kiris' && x.kod !== 'uzunkiris').flatMap(x => x.hucre), this.boya);
        this.ormGovde.geometry.dispose();
        this.ormGovde.visible = !!go;
        if (go) this.ormGovde.geometry = go;
        const o = new Orgu(), liste: { g: Pismis; x: number; z: number; hx: number; hz: number }[] = [];
        this.motorlar = [];
        for (const d of this.diskler) this.g.remove(d.mesh);
        this.diskler.length = 0;
        for (const x of m) {
            const xs = x.hucre.map(c => c[0]), zs = x.hucre.map(c => c[1]), en = Math.max(...xs) - Math.min(...xs) + 1, boy = Math.max(...zs) - Math.min(...zs) + 1;
            const k = `${x.kod}${x.renk},${en},${boy},${this.boya.isik}`;
            let g = pismis.get(k);
            if (!g) { const q = new Orgu(); aygit(q, x.kod, x.renk, en, boy, 0, 0, this.boya); pismis.set(k, g = q.pisir()); }
            liste.push({ g, x: x.mx, z: x.mz, hx: x.hucre[0][0], hz: x.hucre[0][1] });
            o.hx = x.hucre[0][0]; o.hz = x.hucre[0][1];
            if (x.kod === 'motor') this.motorlar.push({ x: x.mx, z: x.mz - 9.6, r: 3, modul: x });
            if (x.kod === 'kokpit') this.motorlar.push({ x: x.mx, z: x.mz - 9.6, r: 1.6, modul: x });
            if (x.kod === 'testere') { const d = new THREE.Mesh(testereDisk(), this.aygitM); d.position.set(x.mx, UST + 3.4, x.mz); d.castShadow = true; this.g.add(d); this.diskler.push({ mesh: d, modul: x }); }
            if (tanim(x.kod).tur === 'destek') this.baglar(o, x, h);
        }
        const kopru = o.pisir();
        if (kopru.i.length) liste.push({ g: kopru, x: 0, z: 0, hx: 0, hz: 0 });
        this.ormAygit.geometry.dispose();
        this.ormAygit.geometry = birlestir(liste);
    }

    /** Destekten değdiği silaha ışıklı köprü. */
    private baglar(o: Orgu, d: Modul, h: ReadonlyMap<number, Modul>): void {
        const renk = destekRengi(d.kod, this.boya), [x, z] = d.hucre[0];
        for (const k of komsular(d, h)) {
            if (!tanim(k.kod).silah || k.kod === 'kokpit') continue;
            for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (h.get(anahtar(x + dx, z + dz)) === k) {
                const px = (x + dx * 0.5) * HUCRE, pz = (z + dz * 0.5) * HUCRE;
                o.ekle(kutu(dx ? 6.4 : 1.6, 1, dx ? 1.6 : 6.4, 0.25), renk, { x: px, y: UST + 1.1, z: pz }, 3.4);
                o.ekle(kutu(dx ? 2.2 : 3.4, 1.7, dx ? 3.4 : 2.2, 0.4), this.boya.koyu, { x: px, y: UST + 0.7, z: pz });
            }
        }
    }

    durumYaz(m: readonly Modul[], f: (m: Modul) => Durum): void {
        this.durum.fill(0);
        for (const x of m) {
            const d = f(x);
            for (const [a, b] of x.hucre) { const i = ((b + DIS) * N + (a + DIS)) * 4; this.durum[i] = Math.min(255, d.parla * 255); this.durum[i + 1] = Math.min(255, d.yara * 255); this.durum[i + 2] = Math.min(255, d.yangin * 255); this.durum[i + 3] = d.sus ? 255 : 0; }
        }
        this.tDurum.needsUpdate = true;
    }

    dondur(dt: number): void { for (const d of this.diskler) d.mesh.rotation.y += dt * 22; }

    sok(): void { this.ormGovde.geometry.dispose(); this.ormAygit.geometry.dispose(); this.govdeM.dispose(); this.aygitM.dispose(); this.tDurum.dispose(); this.g.parent?.remove(this.g); }
}
