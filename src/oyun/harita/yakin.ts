// Galaksi haritasının yakın katmanı: odağın çevresindeki yıldızların düzleme inen sapları ve diskleri, bulunduğun yerden
// sıçrama menzili ve menzildeki bağlar. Yalnız birkaç bin ışık yılı için kurulur, odak kayınca yeniden.

import * as THREE from 'three';
import { komsular, type Sistem } from '../../../shared/oyun/galaksi';
import { SAP_FS, SAP_VS } from './golge';

const OLCEK = 1 / 1000;
/** Odağın çevresinde sapı çizilen uzaklık (ışık yılı). */
export const YAKIN_ALAN = 3600;
const UST = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending } as const;

const cizgiMalzemesi = (renk: number, guc: number) => new THREE.LineBasicMaterial({ color: renk, opacity: guc, ...UST });

export class YakinKatman {
    readonly grup = new THREE.Group();
    private duz = new THREE.Group();
    private atilacak: { dispose(): void }[] = [];

    constructor(private U: { uTaban: { value: number }; uMesafe: { value: number } }) {
        this.grup.add(this.duz);
    }

    /** `burada`: menzil çemberinin ve bağların başladığı yer. `uyar`: süzgeç; uymayanın sapı söner. */
    kur(odak: { x: number; y: number; z: number }, burada: Sistem | null, secili: Sistem | null, menzil: number, uyar: ((s: Sistem) => boolean) | null): void {
        for (const q of this.atilacak) q.dispose();
        this.atilacak = [];
        this.grup.clear();
        this.duz.clear();
        this.grup.add(this.duz);
        const l = komsular(odak as Sistem, YAKIN_ALAN), er = new Set(burada ? komsular(burada, menzil).map(s => s.kod) : []);
        const n = l.length, poz = new Float32Array(n * 6), renk = new Float32Array(n * 6), uc = new Float32Array(n * 2);
        const daire = new THREE.CircleGeometry(1, 24), dm = new THREE.MeshBasicMaterial({ opacity: 0.85, ...UST });
        const diz = new THREE.InstancedMesh(daire, dm, Math.max(1, n));
        diz.count = n;
        const m = new THREE.Matrix4(), yat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2), v = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Color();
        l.forEach((s, i) => {
            const yakin = er.has(s.kod) || s === burada, uz = Math.hypot(s.x - odak.x, s.z - odak.z) / 1000;
            const g = (!uyar || uyar(s) ? 1 : 0.16) * (yakin ? 0.85 : 0.3 * (1 - THREE.MathUtils.smoothstep(uz, 1.2, 3)));
            const x = s.x * OLCEK, z = s.z * OLCEK;
            poz.set([x, s.y * OLCEK, z, x, 0, z], i * 6);
            renk.set([0.16 * g, 0.62 * g, 0.7 * g, 0.16 * g, 0.62 * g, 0.7 * g], i * 6);
            uc[i * 2] = 1;
            m.compose(v.set(x, 0, z), yat, b.setScalar(yakin ? 0.015 : 0.01));
            diz.setMatrixAt(i, m);
            diz.setColorAt(i, c.setRGB(0.1 * g, 0.62 * g, 0.7 * g));
        });
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(poz, 3));
        geo.setAttribute('renk', new THREE.BufferAttribute(renk, 3));
        geo.setAttribute('uc', new THREE.BufferAttribute(uc, 1));
        const sm = new THREE.ShaderMaterial({ vertexShader: SAP_VS, fragmentShader: SAP_FS, uniforms: this.U, ...UST });
        const saplar = new THREE.LineSegments(geo, sm);
        saplar.frustumCulled = diz.frustumCulled = false;
        this.duz.add(diz);
        this.grup.add(saplar);
        this.atilacak.push(daire, dm, diz, geo, sm);

        if (burada) {
            for (const [r, guc] of [[menzil, 0.6], [2 * menzil, 0.16]]) this.cember(burada, r, guc);
            for (const s of secili && secili !== burada ? [burada, secili] : [burada]) this.baglar(s, komsular(s, menzil), 0.07);
        }
        this.grup.traverse(o => { o.renderOrder = 1; });
    }

    /** Kare başı: düzlem odağın yüksekliğinde, uzaklaşınca söner. */
    guncelle(): void {
        this.duz.position.y = this.U.uTaban.value;
        this.grup.visible = this.U.uMesafe.value < 13;
    }

    private cember(s: Sistem, r: number, guc: number): void {
        const ps = Array.from({ length: 129 }, (_, i) => { const a = i / 128 * Math.PI * 2; return new THREE.Vector3((s.x + Math.cos(a) * r) * OLCEK, 0, (s.z + Math.sin(a) * r) * OLCEK); });
        const g = new THREE.BufferGeometry().setFromPoints(ps), mat = cizgiMalzemesi(0x4fd6ff, guc);
        this.duz.add(new THREE.Line(g, mat));
        this.atilacak.push(g, mat);
    }

    private baglar(a: Sistem, uclar: readonly Sistem[], guc: number): void {
        const ps = uclar.flatMap(s => [new THREE.Vector3(a.x, a.y, a.z).multiplyScalar(OLCEK), new THREE.Vector3(s.x, s.y, s.z).multiplyScalar(OLCEK)]);
        const g = new THREE.BufferGeometry().setFromPoints(ps), mat = cizgiMalzemesi(0x7fdcff, guc);
        const l = new THREE.LineSegments(g, mat);
        l.frustumCulled = false;
        this.grup.add(l);
        this.atilacak.push(g, mat);
    }
}
