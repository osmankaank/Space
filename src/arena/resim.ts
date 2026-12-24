// Parçaların ve gemilerin küçük resimleri: oyundaki aynı çizim, saydam zemine bir kez pişer.

import * as THREE from 'three';
import { HUCRE, type GemiPlani, type ParcaKod } from '../../shared/arena/tanim';
import { modullereCevir, modulYap, sekil } from '../../shared/arena/izgara';
import { BOYA, GemiModel, type Boya } from './gemiModel';

let r: THREE.WebGLRenderer | null = null, sahne: THREE.Scene, kam: THREE.OrthographicCamera;
const bellek = new Map<string, string>();

function hazirla(): void {
    if (r) return;
    r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.25;
    sahne = new THREE.Scene();
    kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 900);
    const a = new THREE.DirectionalLight(0xfff2e0, 4.6), b = new THREE.DirectionalLight(0x7fa8ff, 1.6);
    a.position.set(-0.6, 1, 0.5); b.position.set(0.8, 0.5, -0.9);
    sahne.add(a, b, new THREE.HemisphereLight(0x8fb0e0, 0x20242e, 1.5));
    const oda = new THREE.Scene(), k = new THREE.Mesh(new THREE.SphereGeometry(20, 16, 12), new THREE.MeshBasicMaterial({ color: 0x232b3a, side: THREE.BackSide }));
    const p = new THREE.Mesh(new THREE.PlaneGeometry(18, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 9, 9), side: THREE.DoubleSide }));
    p.position.set(-6, 12, 6); p.lookAt(0, 0, 0); oda.add(k, p);
    const pm = new THREE.PMREMGenerator(r); sahne.environment = pm.fromScene(oda, 0.04).texture; pm.dispose();
}

function pisir(m: GemiModel, cx: number, cz: number, yari: number, px: number, egim: number): string {
    hazirla();
    r!.setSize(px, px, false);
    kam.left = -yari; kam.right = yari; kam.top = yari; kam.bottom = -yari; kam.updateProjectionMatrix();
    kam.position.set(cx, 300 * Math.cos(egim), cz + 300 * Math.sin(egim)); kam.up.set(0, 0, -1); kam.lookAt(cx, 0, cz);
    sahne.add(m.g);
    r!.render(sahne, kam);
    sahne.remove(m.g);
    const u = r!.domElement.toDataURL('image/webp', 0.92);
    m.sok();
    return u;
}

/** Tek parça: burnu yukarı bakar. */
export function parcaResmi(kod: ParcaKod, renk: number, boya: Boya = BOYA.ben): string {
    const k = `${kod}${renk}${boya.isik}`;
    let u = bellek.get(k);
    if (u) return u;
    const h = sekil(kod, 0), m = new GemiModel(boya), mo = modulYap(0, { id: 0, kod, renk }, h, 0, 0);
    m.kur([mo]);
    m.g.rotation.y = Math.PI;
    const en = Math.max(...h.map(c => c[0])) + 1, boy = Math.max(...h.map(c => c[1])) + 1;
    u = pisir(m, -mo.mx, -mo.mz, Math.max(en, boy) * HUCRE * 0.5 + (kod === 'testere' ? 10 : 3.5), 112, 0.42);
    bellek.set(k, u);
    return u;
}

/** Bütün gemi; kart ve sonuç ekranları için. */
export function gemiResmi(p: GemiPlani, boya: Boya, px = 360): string {
    const mo = modullereCevir(p), m = new GemiModel(boya);
    m.kur(mo);
    m.g.rotation.y = Math.PI;
    const xs = mo.flatMap(q => q.hucre.map(c => c[0])), zs = mo.flatMap(q => q.hucre.map(c => c[1])), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    return pisir(m, -((x0 + x1) / 2) * HUCRE, -((z0 + z1) / 2) * HUCRE, Math.max(x1 - x0 + 2.4, z1 - z0 + 2.4, 6) * HUCRE * 0.5, px, 0.36);
}
