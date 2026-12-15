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
import type { VfxTextureAtlas } from '../vfx/ProceduralVfxTextures';
import { fitTo } from './cizim';
import { DO_GEMI, doModel } from './do';

const MAX_ROCKS = 24;
const MAX_CLOUDS = 8;
const MAX_TRAILS = 32;
const MAX_NODES = 32;

const IYON_VS = /* glsl */ `
varying vec2 vUv;
void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const IYON_FS = /* glsl */ `
uniform sampler2D uNoise;
uniform float uZaman;
uniform float uGaz;
varying vec2 vUv;
void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;
    float n1 = texture2D(uNoise, vUv * 1.4 + vec2(uZaman * 0.03, -uZaman * 0.02)).r;
    float n2 = texture2D(uNoise, vUv * 2.3 - vec2(uZaman * 0.04, uZaman * 0.03)).g;
    float edge = smoothstep(1.0, 0.25, r);
    float rim = exp(-pow(max(0.0001, abs(r - 0.86) * 9.0), 2.0)) * 0.45;
    float a = edge * (0.16 + 0.22 * n1 * n2) + rim * 0.35;
    vec3 iyonCol = mix(vec3(0.08, 0.28, 0.46), vec3(0.24, 0.72, 0.92), n2);
    vec3 gazCol = mix(vec3(0.36, 0.22, 0.08), vec3(0.76, 0.50, 0.18), n2);
    vec3 col = mix(iyonCol, gazCol, uGaz);
    gl_FragColor = vec4(col, clamp(a, 0.0, 0.48));
}`;

const YARIK_FS = /* glsl */ `
uniform sampler2D uNoise;
uniform float uZaman;
varying vec2 vUv;
void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    if (r > 1.0) discard;
    // Sıfır atan() / sıfır pow() — HLSL/ANGLE'da NaN ve bloom siyah karesi imkânsız!
    float n1 = texture2D(uNoise, p * 0.65 + vec2(uZaman * 0.08, -uZaman * 0.06)).r;
    float n2 = texture2D(uNoise, p * 1.15 - vec2(uZaman * 0.11, uZaman * 0.09)).g;
    float n = 0.55 * n1 + 0.45 * n2;
    float dr = (r - 0.90) * 14.0;
    float ring = exp(-dr * dr);
    float inner = (1.0 - smoothstep(0.0, 0.92, r)) * 0.16 * (0.45 + 0.55 * n);
    vec3 darkVoid = vec3(0.24, 0.06, 0.42);
    vec3 hotRim = vec3(0.92, 0.42, 1.38);
    vec3 col = mix(darkVoid, hotRim, clamp(ring * (0.65 + 0.55 * n), 0.0, 1.0));
    col = max(vec3(0.0), clamp(col, vec3(0.0), vec3(1.45)));
    float a = clamp(inner + ring * (0.50 + 0.42 * n), 0.0, 0.85);
    if (!(a >= 0.0)) a = 0.0;
    gl_FragColor = vec4(col, a);
}`;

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
    private cloudMeshes: THREE.Mesh[] = [];
    private cloudMat: THREE.ShaderMaterial;
    private turretRings: THREE.Mesh[] = [];
    private flareWave: THREE.Mesh;
    private neutronJet1: THREE.Mesh;
    private neutronJet2: THREE.Mesh;
    private neutronVortex: THREE.Mesh;
    private trailMesh: THREE.InstancedMesh;
    private yarikDisc: THREE.Mesh;
    private yarikMat: THREE.ShaderMaterial;
    private arenaRing: THREE.Mesh;
    private kuleHpRing: THREE.Mesh;
    private meltdownRing: THREE.Mesh;
    private burnRing: THREE.Mesh;
    private anchorRing: THREE.Mesh;
    private sensorCones: THREE.Mesh[] = [];
    private eclipseDisc: THREE.Mesh;
    private eclipseRim: THREE.Mesh;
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

    constructor(sahne: THREE.Scene, atlas: VfxTextureAtlas) {
        this.grup.renderOrder = 4;
        sahne.add(this.grup);

        // 1. Biyom Siper Asteroitleri & Plazma Kristalleri (100% DarkOrbit GLB InstancedMesh)
        this.rockMeshes = instancedFromGlb(DO_GEMI.asteroit, MAX_ROCKS, 1.0);
        for (const im of this.rockMeshes) this.grup.add(im);

        this.plasmaMeshes = instancedFromGlb(DO_GEMI.plazma, MAX_ROCKS, 1.0, 0x32f5a8, 1.25);
        for (const im of this.plasmaMeshes) this.grup.add(im);

        // 2. İyon & Gaz Fırtınası Bulutları
        this.cloudMat = new THREE.ShaderMaterial({
            vertexShader: IYON_VS,
            fragmentShader: IYON_FS,
            uniforms: { uNoise: { value: atlas.noise }, uZaman: { value: 0 }, uGaz: { value: 0 } },
            transparent: true, depthWrite: false, side: THREE.DoubleSide,
        });
        const cGeo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
        for (let i = 0; i < MAX_CLOUDS; i++) {
            const m = new THREE.Mesh(cGeo, this.cloudMat);
            m.visible = false;
            m.position.y = 8;
            this.cloudMeshes.push(m);
            this.grup.add(m);
        }

        // 2b. Kadim Harabe Savunma Tareti Uyarı Halkaları (420 m menzil)
        const trGeo = new THREE.RingGeometry(0.97, 1.0, 48).rotateX(-Math.PI / 2);
        const trMat = new THREE.MeshBasicMaterial({
            color: 0xff6b4a, transparent: true, opacity: 0.26,
            side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
        });
        for (let i = 0; i < 4; i++) {
            const rm = new THREE.Mesh(trGeo, trMat);
            rm.visible = false;
            rm.position.y = 7;
            this.turretRings.push(rm);
            this.grup.add(rm);
        }

        // 3. Korona Güneş Patlaması Dalgası
        this.flareWave = new THREE.Mesh(
            new THREE.PlaneGeometry(5200, 1400).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({
                color: 0xffa838, transparent: true, opacity: 0.16,
                side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
            }),
        );
        this.flareWave.visible = false;
        this.flareWave.position.y = 9;
        this.grup.add(this.flareWave);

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
        this.neutronVortex = new THREE.Mesh(
            new THREE.RingGeometry(180, 1200, 48).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({
                color: 0x70c8ff, transparent: true, opacity: 0.12,
                side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
            }),
        );
        this.neutronVortex.visible = false;
        this.grup.add(this.neutronJet1, this.neutronJet2, this.neutronVortex);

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

        // 7. Çöküş Yarığı Genişleyen İhlal Halkası (CircleGeometry + AdditiveBlending → asla siyah kare yok)
        this.yarikMat = new THREE.ShaderMaterial({
            vertexShader: IYON_VS,
            fragmentShader: YARIK_FS,
            uniforms: { uNoise: { value: atlas.noise }, uZaman: { value: 0 } },
            transparent: true, depthWrite: false, side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending, toneMapped: false,
        });
        this.yarikDisc = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2), this.yarikMat);
        this.yarikDisc.visible = false;
        this.yarikDisc.position.y = 7;
        this.grup.add(this.yarikDisc);

        // 7b. Halka Arenası Sınır Halkası (650 m) & Sinyal Kulesi 3B Can Halkası
        this.arenaRing = new THREE.Mesh(
            new THREE.RingGeometry(0.97, 1.0, 64).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({
                color: 0xffc857, transparent: true, opacity: 0.52,
                side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
            }),
        );
        this.arenaRing.visible = false;
        this.arenaRing.position.y = 8;
        this.grup.add(this.arenaRing);

        this.kuleHpRing = new THREE.Mesh(
            new THREE.RingGeometry(92, 110, 48).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({
                color: 0x58e6a9, transparent: true, opacity: 0.72,
                side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
            }),
        );
        this.kuleHpRing.visible = false;
        this.kuleHpRing.position.y = 9;
        this.grup.add(this.kuleHpRing);

        // 8. Dev Kruvazör 20 sn Erime Tehlike Halkası (950 br)
        this.meltdownRing = new THREE.Mesh(
            new THREE.RingGeometry(0.95, 1.0, 64).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({
                color: 0xff4d3a, transparent: true, opacity: 0.55,
                side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
            }),
        );
        this.meltdownRing.visible = false;
        this.meltdownRing.position.y = 8;
        this.grup.add(this.meltdownRing);

        // 8b. Kopan Kargo (yanma çukuru + güvenli çapa halkası), Sessiz Geçiş (3×60° sensör konisi), Tutulma (gölge diski)
        this.burnRing = new THREE.Mesh(
            new THREE.RingGeometry(0.84, 1.0, 48).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({
                color: 0xff5a2a, transparent: true, opacity: 0.6,
                side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
            }),
        );
        this.burnRing.visible = false;
        this.burnRing.position.y = 7;
        this.anchorRing = new THREE.Mesh(
            new THREE.RingGeometry(0.94, 1.0, 48).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({
                color: 0x58e6ff, transparent: true, opacity: 0.52,
                side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
            }),
        );
        this.anchorRing.visible = false;
        this.anchorRing.position.y = 7;
        this.grup.add(this.burnRing, this.anchorRing);

        const coneGeo = new THREE.CircleGeometry(440, 20, -Math.PI / 6, Math.PI / 3);
        coneGeo.rotateX(-Math.PI / 2);
        coneGeo.rotateY(Math.PI / 2);
        const coneMat = new THREE.MeshBasicMaterial({
            color: 0xff627a, transparent: true, opacity: 0.22,
            side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
        });
        for (let i = 0; i < 3; i++) {
            const cm = new THREE.Mesh(coneGeo, coneMat);
            cm.visible = false;
            cm.position.y = 8;
            this.sensorCones.push(cm);
            this.grup.add(cm);
        }

        this.eclipseDisc = new THREE.Mesh(
            new THREE.CircleGeometry(520, 48).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({
                color: 0x0c0a1c, transparent: true, opacity: 0.52,
                side: THREE.DoubleSide, depthWrite: false,
            }),
        );
        this.eclipseRim = new THREE.Mesh(
            new THREE.RingGeometry(506, 524, 48).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({
                color: 0xa79bff, transparent: true, opacity: 0.45,
                side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
            }),
        );
        this.eclipseDisc.visible = this.eclipseRim.visible = false;
        this.eclipseDisc.position.y = 6;
        this.eclipseRim.position.y = 7;
        this.grup.add(this.eclipseDisc, this.eclipseRim);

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

    guncelle(d: DurumPaketi, ox: number, oz: number, dt: number, t: number): void {
        this.cloudMat.uniforms.uZaman.value = t;
        this.yarikMat.uniforms.uZaman.value = t;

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

        this.cloudMat.uniforms.uGaz.value = biy?.tur === 'gaz' ? 1.0 : 0.0;
        for (let i = 0; i < MAX_CLOUDS; i++) {
            const m = this.cloudMeshes[i];
            const c = biy?.b?.[i];
            if (!c) { m.visible = false; continue; }
            const rx = c[0] - ox, rz = c[1] - oz;
            m.visible = Math.hypot(rx, rz) < 9500;
            if (m.visible) {
                m.position.set(rx, 8, rz);
                m.scale.setScalar(c[2]);
            }
        }

        // Kadim Harabe tarafsız savunma taretleri (low-relay + 420m menzil halkası)
        let harabeRelI = 0;
        for (let i = 0; i < this.turretRings.length; i++) {
            const rm = this.turretRings[i];
            const tr = biy?.tr?.[i];
            if (!tr) { rm.visible = false; continue; }
            const rx = tr[0] - ox, rz = tr[1] - oz;
            const vis = Math.hypot(rx, rz) < 9500;
            rm.visible = vis;
            if (vis) {
                rm.position.set(rx, 7, rz);
                rm.scale.setScalar(tr[2]);
                if (harabeRelI < MAX_NODES) {
                    this._v3.set(rx, 14, rz);
                    this._e.set(0, t * 0.9 + i, 0);
                    this._q.setFromEuler(this._e);
                    this._s3.setScalar(1.35);
                    this._m4.compose(this._v3, this._q, this._s3);
                    for (const im of this.relayMeshes) im.setMatrixAt(harabeRelI, this._m4);
                    harabeRelI++;
                }
            }
        }

        if (biy?.p && biy.p[0] > 0) {
            const [faz, aci] = biy.p;
            this.flareWave.visible = true;
            this.flareWave.position.set(0, 9, 0);
            this.flareWave.rotation.y = -aci;
            const mat = this.flareWave.material as THREE.MeshBasicMaterial;
            mat.color.setHex(faz === 2 ? 0xff9a2e : 0xffd26a);
            mat.opacity = faz === 2 ? 0.24 + Math.sin(t * 14) * 0.06 : 0.08 + Math.sin(t * 6) * 0.04;
        } else {
            this.flareWave.visible = false;
        }

        if (biy?.j) {
            const [jetAci, jx, jz] = biy.j;
            const rx = jx - ox, rz = jz - oz;
            const vis = Math.hypot(rx, rz) < 12000;
            this.neutronJet1.visible = this.neutronJet2.visible = this.neutronVortex.visible = vis;
            if (vis) {
                this.neutronJet1.position.set(rx, 10, rz);
                this.neutronJet2.position.set(rx, 10, rz);
                this.neutronVortex.position.set(rx, 6, rz);
                this.neutronJet1.rotation.y = -jetAci;
                this.neutronJet2.rotation.y = -jetAci + Math.PI;
                this.neutronVortex.rotation.z = t * 0.45;
            }
        } else {
            this.neutronJet1.visible = this.neutronJet2.visible = this.neutronVortex.visible = false;
        }

        // ---- Objektifler ----
        this._gorulen.clear();
        let relI = harabeRelI, corI = 0, ti = 0, tetherIdx = 0;
        let yarikAktif = false;
        let arenaAktif = false;
        let kuleAktif = false;
        let meltdownAktif = false;
        let kopanAktif = false;
        let tutulmaAktif = false;
        let coneI = 0;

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
            for (const [, dTur, dx, dz, canYuzde, aktif, etiket] of o.dg) {
                if (dTur === 'kule_govde') {
                    if (o.tur === 'kule' && (o.d === 'a' || o.d === 'b')) {
                        kuleAktif = true;
                        this.kuleHpRing.visible = true;
                        this.kuleHpRing.position.set(rx, 9, rz);
                        const oran = Math.max(0.05, Math.min(1, canYuzde / 100));
                        this.kuleHpRing.scale.setScalar(0.6 + oran * 0.55);
                        const kMat = this.kuleHpRing.material as THREE.MeshBasicMaterial;
                        kMat.color.setHex(oran > 0.55 ? 0x58e6a9 : oran > 0.25 ? 0xffc857 : 0xff4d4d);
                        kMat.opacity = 0.45 + oran * 0.4;
                    }
                    continue;
                }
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
                if (dTur === 'sensor_kule' && coneI < this.sensorCones.length) {
                    const cm = this.sensorCones[coneI++];
                    cm.visible = true;
                    cm.position.set(dRx, 8, dRz);
                    cm.rotation.y = Number(etiket) || 0;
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

            if (o.tur === 'kopan_kargo' && (o.d === 'a' || o.d === 'b')) {
                kopanAktif = true;
                this.anchorRing.visible = true;
                this.anchorRing.position.set(rx, 7, rz);
                this.anchorRing.scale.setScalar(240);
                if (o.hx !== undefined && o.hz !== undefined) {
                    this.burnRing.visible = true;
                    this.burnRing.position.set(o.hx - ox, 7, o.hz - oz);
                    this.burnRing.scale.setScalar(180 + Math.sin(t * 6) * 14);
                }
            }
            if (o.tur === 'tutulma' && (o.d === 'a' || o.d === 'b') && o.hx !== undefined && o.hz !== undefined) {
                tutulmaAktif = true;
                this.eclipseDisc.visible = this.eclipseRim.visible = true;
                this.eclipseDisc.position.set(o.hx - ox, 6, o.hz - oz);
                this.eclipseRim.position.set(o.hx - ox, 7, o.hz - oz);
            }

            if (o.tur === 'yarik' && (o.d === 'a' || o.d === 'b')) {
                yarikAktif = true;
                this.yarikDisc.visible = true;
                this.yarikDisc.position.set(rx, 7, rz);
                this.yarikDisc.scale.setScalar(Math.max(120, o.yr));
            }
            if (o.tur === 'arena' && (o.d === 'a' || o.d === 'p' || o.d === 'b')) {
                arenaAktif = true;
                this.arenaRing.visible = true;
                this.arenaRing.position.set(rx, 8, rz);
                this.arenaRing.scale.setScalar(Math.max(320, o.yr || 650));
                const aMat = this.arenaRing.material as THREE.MeshBasicMaterial;
                aMat.color.setHex(o.d === 'p' ? 0x64f0a8 : 0xffc857);
                aMat.opacity = o.d === 'a' ? 0.48 + Math.sin(t * 7) * 0.15 : 0.36;
            }
            if (o.tur === 'kruvazor' && o.d === 'a' && o.sr > 0) {
                meltdownAktif = true;
                this.meltdownRing.visible = true;
                this.meltdownRing.position.set(rx, 8, rz);
                this.meltdownRing.scale.setScalar(950);
                (this.meltdownRing.material as THREE.MeshBasicMaterial).opacity = 0.35 + Math.sin(t * 12) * 0.25;
            }
        }

        if (!yarikAktif) this.yarikDisc.visible = false;
        if (!arenaAktif) this.arenaRing.visible = false;
        if (!kuleAktif) this.kuleHpRing.visible = false;
        if (!meltdownAktif) this.meltdownRing.visible = false;
        if (!kopanAktif) this.burnRing.visible = this.anchorRing.visible = false;
        if (!tutulmaAktif) this.eclipseDisc.visible = this.eclipseRim.visible = false;
        for (let i = coneI; i < this.sensorCones.length; i++) this.sensorCones[i].visible = false;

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
}
