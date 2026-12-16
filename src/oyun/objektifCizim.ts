// ÇÖKÜŞ — 4 Biyom + 6 Sistem İçi Objektif 3B Çizimi (100% Gerçek DarkOrbit GLB Varlıkları · Zero-Alloc):
//   - Biyomlar: DarkOrbit asset-mmo-asteroid-b siper asteroitleri + ore-endurium plazma kristalleri,
//     sürüklenen iyon bulutları, Güneş Patlaması koridoru, Nötron girdabı + çift kutuplu jetler.
//   - Objektifler: Kadim Kasa (asset-vru-pyramid-a), Canlı Kervan (demaner-freighter),
//     Dev Kruvazör Enkazı (destroyed-module + mmo-scrap), Çöküş Yarığı (galaxygate-hades),
//     Ödül Avı (corsair), Kara Borsa (asset-eic-satellite1), Maden Platformu (asset-mmo-miningstation-a).
//   - Alt Düğümler: low-relay (rezonatör/jeneratör) + ore-palladium (çekirdek/kargo).

import * as THREE from 'three';
import type { DurumPaketi } from '../../shared/oyun/ag';
import type { ObjPaket } from '../../shared/oyun/objektif';
import { modelLibrary } from '../rendering/ModelLibrary';
import { ALAN, ALAN_RENK, type AlanVfx } from './alanVfx';
import { fitTo } from './cizim';
import { DO_GEMI, doModel } from './do';

const MAX_ROCKS = 24;
const MAX_TRAILS = 32;
const MAX_NODES = 32;

/** Preload edilmiş DarkOrbit GLB'den normalize edilmiş (yarıçap = unitScale) InstancedMesh grubu çıkarır. */
function instancedFromGlb(
    path: string,
    maxCount: number,
    unitScale: number,
    emissiveHex?: number,
    emissiveInt?: number,
): THREE.InstancedMesh[] {
    const out: THREE.InstancedMesh[] = [];
    const yol = doModel(path);
    if (!yol) return out;

    const raw = modelLibrary.createModelContainer({ path: yol }, () => new THREE.Group());
    raw.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(raw);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const longest = Math.max(size.x, size.y, size.z);
    const sc = longest > 1e-3 ? (unitScale * 2) / longest : 1;

    const norm = new THREE.Matrix4()
        .makeScale(sc, sc, sc)
        .multiply(new THREE.Matrix4().makeTranslation(-center.x, -center.y, -center.z));

    raw.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        const geo = mesh.geometry.clone();
        geo.applyMatrix4(mesh.matrixWorld);
        geo.applyMatrix4(norm);
        const srcMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        let mat = srcMat;
        if (emissiveHex !== undefined && srcMat && (srcMat as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
            const c = (srcMat as THREE.MeshStandardMaterial).clone();
            c.emissive = new THREE.Color(emissiveHex);
            c.emissiveIntensity = emissiveInt ?? 1.1;
            mat = c;
        }
        const im = new THREE.InstancedMesh(geo, mat, maxCount);
        im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        im.frustumCulled = false;
        im.count = 0;
        out.push(im);
    });
    return out;
}

function fitDoModel(path: string, targetSize: number): THREE.Group {
    const yol = doModel(path);
    const g = new THREE.Group();
    if (!yol) return g;
    const raw = modelLibrary.createModelContainer({ path: yol }, () => new THREE.Group());
    raw.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(raw);
    const center = new THREE.Vector3();
    box.getCenter(center);
    raw.position.sub(center);
    const wrap = new THREE.Group();
    wrap.add(raw);
    g.add(fitTo(wrap, targetSize));
    return g;
}

function buildObjMesh(tur: ObjPaket['tur']): { g: THREE.Group; spin: THREE.Object3D | null } {
    const g = new THREE.Group();
    let spin: THREE.Object3D | null = null;

    if (tur === 'kasa') {
        const m = fitDoModel(DO_GEMI.kasa, 155);
        g.add(m);
        spin = m;
    } else if (tur === 'kervan') {
        const m = fitDoModel(DO_GEMI.kervan, 195);
        g.add(m);
    } else if (tur === 'kruvazor') {
        const ana = fitDoModel(DO_GEMI.kruvazor, 235);
        const parca = fitDoModel(DO_GEMI.enkazParca, 135);
        parca.position.set(68, -8, -76);
        parca.rotation.set(0.22, 0.55, 0.14);
        g.add(ana, parca);
    } else if (tur === 'yarik') {
        const m = fitDoModel(DO_GEMI.yarik, 145);
        m.rotation.z = Math.PI / 2; // Yatay portal halkası
        m.rotation.x = 0.18;
        g.add(m);
        spin = m;
    } else if (tur === 'arena') {
        const m = fitDoModel(DO_GEMI.halkalar.asiri, 165);
        m.rotation.x = Math.PI / 2;
        g.add(m);
        spin = m;
    } else if (tur === 'iz_surme') {
        const m = fitDoModel(DO_GEMI.korsan, 115);
        g.add(m);
    } else if (tur === 'karaborsa') {
        const m = fitDoModel(DO_GEMI.karaborsa, 135);
        g.add(m);
        spin = m;
    } else if (tur === 'kopan_kargo') {
        const m = fitDoModel(DO_GEMI.role, 125);
        g.add(m);
        spin = m;
    } else if (tur === 'sessiz_gecis') {
        const m = fitDoModel(DO_GEMI.karaborsa, 115);
        g.add(m);
    } else if (tur === 'tutulma') {
        const m = fitDoModel(DO_GEMI.batik, 175);
        g.add(m);
    } else {
        // Sinyal Kulesi (kule)
        const m = fitDoModel(DO_GEMI.role, 165);
        g.add(m);
        spin = m;
    }
    return { g, spin };
}

export class ObjektifCizim {
    readonly grup = new THREE.Group();
    private rockMeshes: THREE.InstancedMesh[];
    private plasmaMeshes: THREE.InstancedMesh[];
    private relayMeshes: THREE.InstancedMesh[];
    private coreMeshes: THREE.InstancedMesh[];
    private neutronJet1: THREE.Mesh;
    private neutronJet2: THREE.Mesh;
    private trailMesh: THREE.InstancedMesh;
    private tetherLine: THREE.LineSegments;
    private tetherPos = new Float32Array(12 * 3);
    private objGruplar = new Map<string, { tur: ObjPaket['tur']; g: THREE.Group; spin: THREE.Object3D | null; wx: number; wz: number; yon: number }>();
    private _gorulen = new Set<string>();

    private _m4 = new THREE.Matrix4();
    private _v3 = new THREE.Vector3();
    private _s3 = new THREE.Vector3();
    private _q = new THREE.Quaternion();
    private _e = new THREE.Euler();
    private _col = new THREE.Color();

    constructor(sahne: THREE.Scene) {
        this.grup.renderOrder = 4;
        sahne.add(this.grup);

        // 1. Biyom Siper Asteroitleri & Plazma Kristalleri (100% DarkOrbit GLB InstancedMesh)
        this.rockMeshes = instancedFromGlb(DO_GEMI.asteroit, MAX_ROCKS, 1.0);
        for (const im of this.rockMeshes) this.grup.add(im);

        this.plasmaMeshes = instancedFromGlb(DO_GEMI.plazma, MAX_ROCKS, 1.0, 0x32f5a8, 1.25);
        for (const im of this.plasmaMeshes) this.grup.add(im);

        // 4. Nötron Yıldızı / Kara Delik Girdap & Çift Kutuplu Jet Konileri
        const jetGeo = new THREE.ConeGeometry(420, 3800, 16, 1, true);
        jetGeo.translate(0, 1900, 0);
        jetGeo.rotateZ(-Math.PI / 2);
        const jetMat = new THREE.MeshBasicMaterial({
            color: 0x5ee6ff, transparent: true, opacity: 0.22,
            side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
        });
        this.neutronJet1 = new THREE.Mesh(jetGeo, jetMat);
        this.neutronJet2 = new THREE.Mesh(jetGeo, jetMat);
        this.neutronJet1.visible = this.neutronJet2.visible = false;
        this.grup.add(this.neutronJet1, this.neutronJet2);

        // 5. Objektif Alt Düğümleri: Rezonatör/Jeneratör (low-relay) & Çekirdek/Kargo (ore-palladium)
        this.relayMeshes = instancedFromGlb(DO_GEMI.role, MAX_NODES, 26);
        for (const im of this.relayMeshes) this.grup.add(im);

        this.coreMeshes = instancedFromGlb(DO_GEMI.cekirdek, MAX_NODES, 24, 0xffa838, 1.15);
        for (const im of this.coreMeshes) this.grup.add(im);

        // 6. Ödül Avı Öz İzleri
        this.trailMesh = new THREE.InstancedMesh(
            new THREE.RingGeometry(14, 24, 16).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({
                color: 0xd87aff, transparent: true, opacity: 0.72,
                side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
            }),
            MAX_TRAILS,
        );
        this.trailMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.trailMesh.frustumCulled = false;
        this.trailMesh.count = 0;
        this.grup.add(this.trailMesh);

        // 9. Kadim Kasa Harmonik Işınları (LineSegments)
        const tGeo = new THREE.BufferGeometry();
        tGeo.setAttribute('position', new THREE.BufferAttribute(this.tetherPos, 3));
        this.tetherLine = new THREE.LineSegments(
            tGeo,
            new THREE.LineBasicMaterial({ color: 0xffd26a, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending }),
        );
        this.tetherLine.frustumCulled = false;
        this.tetherLine.visible = false;
        this.grup.add(this.tetherLine);
    }

    /** `gurultu`: ben ateş ediyor ya da hızlı uçuyorum; sensör konileri bana karşı büyür. */
    guncelle(d: DurumPaketi, ox: number, oz: number, dt: number, t: number, alan: AlanVfx, gurultu: boolean): void {

        // ---- Biyomlar ----
        const biy = d.biy;
        let ri = 0, pi = 0;
        if (biy?.k) {
            for (const [id, kx, kz, kr, plazma] of biy.k) {
                const rx = kx - ox, rz = kz - oz;
                if (Math.hypot(rx, rz) > 9500) continue;
                this._v3.set(rx, 10, rz);
                this._e.set(id * 0.7 + t * (plazma ? 0.45 : 0.04), id * 1.1 + t * (plazma ? 0.6 : 0.06), 0);
                this._q.setFromEuler(this._e);
                this._s3.setScalar(kr);
                this._m4.compose(this._v3, this._q, this._s3);
                if (plazma) {
                    if (pi < MAX_ROCKS) {
                        for (const im of this.plasmaMeshes) im.setMatrixAt(pi, this._m4);
                        pi++;
                    }
                } else {
                    if (ri < MAX_ROCKS) {
                        for (const im of this.rockMeshes) im.setMatrixAt(ri, this._m4);
                        ri++;
                    }
                }
            }
        }
        for (const im of this.rockMeshes) { im.count = ri; im.instanceMatrix.needsUpdate = true; }
        for (const im of this.plasmaMeshes) { im.count = pi; im.instanceMatrix.needsUpdate = true; }

        for (const [x, z, r] of biy?.b ?? []) alan.ekle({ tur: ALAN.bulut, x, z, r: r * 1.15, renk: biy!.tur === 'gaz' ? 0xc98a3c : 0x3fb6e8 });

        // Kadim Harabe'nin tarafsız savunma taretleri: menzilleri sınır ışığıyla okunur
        let harabeRelI = 0;
        for (const [i, tr] of (biy?.tr ?? []).entries()) {
            const rx = tr[0] - ox, rz = tr[1] - oz;
            if (Math.hypot(rx, rz) > 9500 || harabeRelI >= MAX_NODES) continue;
            alan.ekle({ tur: ALAN.sinir, x: tr[0], z: tr[1], r: tr[2], renk: ALAN_RENK.tehlike });
            this._v3.set(rx, 14, rz);
            this._e.set(0, t * 0.9 + i, 0);
            this._q.setFromEuler(this._e);
            this._s3.setScalar(1.35);
            this._m4.compose(this._v3, this._q, this._s3);
            for (const im of this.relayMeshes) im.setMatrixAt(harabeRelI, this._m4);
            harabeRelI++;
        }
        if (biy?.p && biy.p[0] > 0) this.gunesPatlamasi(biy.p, biy.k ?? [], ox, oz, alan);


        if (biy?.j) {
            const [jetAci, jx, jz] = biy.j;
            const rx = jx - ox, rz = jz - oz;
            const vis = Math.hypot(rx, rz) < 12000;
            this.neutronJet1.visible = this.neutronJet2.visible = vis;
            if (vis) {
                this.neutronJet1.position.set(rx, 10, rz);
                this.neutronJet2.position.set(rx, 10, rz);
                this.neutronJet1.rotation.y = -jetAci;
                this.neutronJet2.rotation.y = -jetAci + Math.PI;
            }
        } else {
            this.neutronJet1.visible = this.neutronJet2.visible = false;
        }

        // ---- Objektifler ----
        this._gorulen.clear();
        let relI = harabeRelI, corI = 0, ti = 0, tetherIdx = 0;

        for (const o of d.obj ?? []) {
            const rx = o.x - ox, rz = o.z - oz;
            const dist = Math.hypot(rx, rz);

            if (o.iz) {
                for (const [ix, iz, kalan] of o.iz) {
                    if (ti >= MAX_TRAILS) break;
                    const tx = ix - ox, tz = iz - oz;
                    if (Math.hypot(tx, tz) > 22_000) continue;
                    this._v3.set(tx, 10, tz);
                    this._q.identity();
                    const sc = 0.8 + (kalan / 30) * 1.4;
                    this._s3.setScalar(sc);
                    this._m4.compose(this._v3, this._q, this._s3);
                    this.trailMesh.setMatrixAt(ti++, this._m4);
                }
            }

            if (dist > 14_000) continue;
            this._gorulen.add(o.id);
            let rec = this.objGruplar.get(o.id);
            if (!rec || rec.tur !== o.tur) {
                if (rec) this.grup.remove(rec.g);
                const built = buildObjMesh(o.tur);
                const basYon = (o.vx !== undefined && o.vz !== undefined && Math.hypot(o.vx, o.vz) > 1) ? Math.atan2(o.vx, o.vz) : 0;
                rec = { tur: o.tur, g: built.g, spin: built.spin, wx: o.x, wz: o.z, yon: basYon };
                rec.g.rotation.y = basYon;
                this.grup.add(rec.g);
                this.objGruplar.set(o.id, rec);
            }
            // Hareketli karşılaşmalar (kervan, iz sürme): hızla dead-reckoning + yumuşak yay + pürüzsüz burun yönü (+Z)
            if (Math.hypot(o.x - rec.wx, o.z - rec.wz) > 2000) {
                rec.wx = o.x; rec.wz = o.z;
            } else if (o.vx !== undefined && o.vz !== undefined) {
                rec.wx += o.vx * dt;
                rec.wz += o.vz * dt;
                const sp = Math.min(1, dt * 6);
                rec.wx += (o.x - rec.wx) * sp;
                rec.wz += (o.z - rec.wz) * sp;
                if (Math.hypot(o.vx, o.vz) > 1) {
                    const hedYon = Math.atan2(o.vx, o.vz);
                    let df = hedYon - rec.yon;
                    while (df > Math.PI) df -= Math.PI * 2;
                    while (df < -Math.PI) df += Math.PI * 2;
                    rec.yon += df * Math.min(1, dt * 8);
                    rec.g.rotation.y = rec.yon;
                }
            } else {
                const kk = Math.min(1, dt * 10);
                rec.wx += (o.x - rec.wx) * kk;
                rec.wz += (o.z - rec.wz) * kk;
            }
            rec.g.position.set(rec.wx - ox, 14, rec.wz - oz);
            if (rec.spin) rec.spin.rotation.y += dt * 0.55;

            // Alt düğümler (rezonatör/jeneratör/sensor_kule → low-relay, çekirdek/kargo/suruklenen_kargo/enkaz_ganimet → ore-palladium)
            let kargoIdx = 0;
            for (const [, dTur, dx, dz, , aktif, etiket] of o.dg) {
                if (dTur === 'kule_govde') continue;
                if (!aktif && (dTur === 'suruklenen_kargo' || dTur === 'enkaz_ganimet')) continue;
                let dRx = dx - ox, dRz = dz - oz;
                // Kervan kargo kapsüllerini geminin enterpole konum ve açısından türet → sıfır 20 Hz titreme!
                if (dTur === 'kargo' && o.tur === 'kervan') {
                    const yan = (kargoIdx - 1) * 76;
                    const sx = Math.sin(rec.yon), sz = Math.cos(rec.yon);
                    dRx = (rec.wx - sx * 65 - sz * yan) - ox;
                    dRz = (rec.wz - sz * 65 + sx * yan) - oz;
                    kargoIdx++;
                    if (!aktif) continue;
                }
                if (dTur === 'sensor_kule') {
                    const g = gurultu ? 1.4 : 1;   // sunucudaki koniyle aynı büyüme (evren.ts, Sessiz Geçiş)
                    alan.ekle({ tur: ALAN.koni, x: dx, z: dz, r: 440 * g, r2: Math.PI / 6 * g, aci: Number(etiket) || 0, renk: o.kr ? ALAN_RENK.tehlike : ALAN_RENK.sensor });
                }
                this._v3.set(dRx, 16, dRz);
                const isRelay = dTur === 'rezonator' || dTur === 'jenerator' || dTur === 'sensor_kule';
                this._e.set(0, t * (isRelay ? 0.65 : 1.1) + relI + corI, 0);
                this._q.setFromEuler(this._e);
                const boy = dTur === 'cekirdek' ? 1.45 : dTur === 'jenerator' ? 1.15 : 1.0;
                this._s3.setScalar(boy * (aktif ? 1 + Math.sin(t * 5) * 0.08 : 0.72));
                this._m4.compose(this._v3, this._q, this._s3);
                const hex = dTur === 'rezonator' ? (aktif ? 0x60ffb8 : 0xffd26a)
                    : dTur === 'jenerator' ? (aktif ? 0x70e2ff : 0x556677)
                    : dTur === 'sensor_kule' ? 0xff627a
                    : dTur === 'suruklenen_kargo' ? 0x58e6ff
                    : dTur === 'enkaz_ganimet' ? 0xc0a8ff
                    : dTur === 'cekirdek' ? (aktif ? 0xff7a5c : 0x664444)
                    : 0xffd26a;
                this._col.setHex(hex);

                if (isRelay) {
                    if (relI < MAX_NODES) {
                        for (const im of this.relayMeshes) {
                            im.setMatrixAt(relI, this._m4);
                            im.setColorAt(relI, this._col);
                        }
                        relI++;
                    }
                } else {
                    if (corI < MAX_NODES) {
                        for (const im of this.coreMeshes) {
                            im.setMatrixAt(corI, this._m4);
                            im.setColorAt(corI, this._col);
                        }
                        corI++;
                    }
                }

                if (dTur === 'rezonator' && aktif && tetherIdx + 6 <= this.tetherPos.length) {
                    this.tetherPos[tetherIdx++] = dRx; this.tetherPos[tetherIdx++] = 18; this.tetherPos[tetherIdx++] = dRz;
                    this.tetherPos[tetherIdx++] = rx; this.tetherPos[tetherIdx++] = 24; this.tetherPos[tetherIdx++] = rz;
                }
                // Kopan Kargo çekici ışın çizgisi (gemi -> kapsül)
                if (dTur === 'suruklenen_kargo' && aktif && etiket && etiket !== 'drift' && etiket !== 'saved' && etiket !== 'burned' && tetherIdx + 6 <= this.tetherPos.length) {
                    const ceken = d.g.find(gm => gm.id === etiket);
                    if (ceken) {
                        this.tetherPos[tetherIdx++] = ceken.x - ox; this.tetherPos[tetherIdx++] = 16; this.tetherPos[tetherIdx++] = ceken.z - oz;
                        this.tetherPos[tetherIdx++] = dRx; this.tetherPos[tetherIdx++] = 16; this.tetherPos[tetherIdx++] = dRz;
                    }
                }
            }

            const suruyor = o.d === 'a' || o.d === 'b';
            const sinir = (r: number, renk: number, guc = 1) => alan.ekle({ tur: ALAN.sinir, x: o.x, z: o.z, r, renk, guc });
            const karanlik = (x: number, z: number, r: number) => alan.ekle({ tur: ALAN.daire, x, z, r, renk: 0x2a1840, guc: 0.5 });
            if (o.tur === 'kopan_kargo' && suruyor) {
                sinir(240, ALAN_RENK.sensor);
                if (o.hx !== undefined && o.hz !== undefined) alan.ekle({ tur: ALAN.daire, x: o.hx, z: o.hz, r: 180, k: 0.85, renk: ALAN_RENK.tehlike });
            }
            if (o.tur === 'tutulma' && suruyor && o.hx !== undefined && o.hz !== undefined) {
                karanlik(o.hx, o.hz, 520);
                alan.ekle({ tur: ALAN.sinir, x: o.hx, z: o.hz, r: 520, renk: 0xa79bff });
            }
            if (o.tur === 'yarik' && suruyor) {
                karanlik(o.x, o.z, Math.max(120, o.yr));
                sinir(Math.max(120, o.yr), 0xb060ff);
            }
            if (o.tur === 'arena' && (suruyor || o.d === 'p')) sinir(Math.max(320, o.yr || 650), o.d === 'p' ? 0x64f0a8 : ALAN_RENK.sinir);
            if (o.tur === 'kruvazor' && o.d === 'a' && o.sr > 0) sinir(950, ALAN_RENK.tehlike, 0.8 + Math.sin(t * 12) * 0.5);
        }

        for (const im of this.relayMeshes) {
            im.count = relI;
            im.instanceMatrix.needsUpdate = true;
            if (im.instanceColor) im.instanceColor.needsUpdate = true;
        }
        for (const im of this.coreMeshes) {
            im.count = corI;
            im.instanceMatrix.needsUpdate = true;
            if (im.instanceColor) im.instanceColor.needsUpdate = true;
        }

        this.trailMesh.count = ti;
        this.trailMesh.instanceMatrix.needsUpdate = true;

        this.tetherLine.visible = tetherIdx > 0;
        if (tetherIdx > 0) {
            this.tetherLine.geometry.setDrawRange(0, tetherIdx / 3);
            (this.tetherLine.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
        }

        for (const [id, rec] of this.objGruplar) {
            if (this._gorulen.has(id)) continue;
            this.grup.remove(rec.g);
            this.objGruplar.delete(id);
        }
    }

    /**
     * Güneş patlaması yıldızdan (cos a, sin a) yönünde gelir ve siper gölgesi dışındaki her yeri yakar:
     * uyarıda cephe gemiye yaklaşır, çarptığında ortalık kızarır; kayaların arkasındaki serin şerit güvenlidir.
     */
    private gunesPatlamasi([faz, a, kalan]: [number, number, number], kayalar: readonly (readonly number[])[], ox: number, oz: number, alan: AlanVfx): void {
        const dx = Math.cos(a), dz = Math.sin(a), aci = Math.atan2(dx, dz), BOY = 3200;
        for (const [, x, z, r, plazma] of kayalar) {
            if (!plazma && Math.hypot(x - ox, z - oz) < 3500) alan.ekle({ tur: ALAN.serit, x, z, r, boy: 950, aci, renk: ALAN_RENK.sensor, guc: 0.8 });
        }
        const k = faz === 2 ? Math.min(1, 0.5 + (3 - kalan) * 1.2) : 0.5 - 0.32 * Math.min(1, kalan / 3.5);
        alan.ekle({ tur: ALAN.akis, x: ox - dx * BOY / 2, z: oz - dz * BOY / 2, r: 2400, boy: BOY, aci, k, renk: 0xff8a30 });
    }
}
