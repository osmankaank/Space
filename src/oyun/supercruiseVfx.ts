// Kesintisiz Supercruise & Navigasyon VFX Katmanı (Seçenek A · Floating Origin · <= 6 draw call):
//   1. Alcubierre Öz Pruva Dalgası: alt-ışıkta görünmez, FTL hızına çıktıkça pürüzsüzce parlar.
//   2. Topografik Kütleçekim Çukuru Konturları (InstancedMesh, FTL veya Nav hedefinde hafifçe belirir).
//   3. Nav Hedef Halkası + İnce Pusula Oku (düz hat yönlendirmesi — her hızda çalışır).
//   4. İnce Tel Kafes POI / Han / Hikâye İşaretleri (1 InstancedMesh).
//   5. Sistem Tarama Darbesi (Tab) genişleyen altın-zümrüt halka.

import * as THREE from 'three';
import type { DurumPaketi } from '../../shared/oyun/ag';
import { SC } from '../../shared/oyun/supercruise';
import type { VfxTextureAtlas } from '../vfx/ProceduralVfxTextures';
import { GOK_ILERI } from './cisimler';

const MAX_CONTOURS = 48;
const MAX_BEACONS = 32;
const MAX_SPARKS = 72;
const DERIN_KONTUR = 76000;
const DERIN_TARAMA = 75000;

interface ScSpark {
    side: number;
    arcFrac: number;
    phase: number;
    speedMul: number;
    drift: number;
    yOff: number;
    size: number;
    colHex: number;
}

const BOW_VS = /* glsl */ `
varying vec2 vXZ;
void main() {
    // Yerel düzlem koordinatı (dünya birimi): +Z = gemi burnu, -Z = arka
    vXZ = position.xz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const BOW_FS = /* glsl */ `
uniform sampler2D uNoise;
uniform sampler2D uFlow;
uniform float uZaman;
uniform float uHiz;
uniform float uCekim;
varying vec2 vXZ;

void main() {
    if (uHiz <= 0.01) discard;
    float spd = clamp(uHiz, 0.0, 1.0);
    float vis = smoothstep(0.0, 0.14, spd);

    // Yarım Elips 'U' geometrisi (ASLA V olmaz!):
    //   - Düşük FTL: burun önünde güçlü hilal (thetaMax ≈ 61°, rx ≈ 68)
    //   - Yüksek FTL: gemi & Halka sınırlarını dıştan saran, hafif daralan derin yarım elips U (thetaMax ≈ 104°, rx ≈ 53)
    float zNose = mix(44.0, 50.0, spd);
    float rx = mix(68.0, 53.0, pow(max(spd, 0.0001), 0.85)) + uCekim * 7.0;
    float rz = mix(34.0, 96.0, pow(max(spd, 0.0001), 0.90));
    float zCenter = zNose - rz;
    float thetaMax = mix(1.06, 1.82, smoothstep(0.0, 0.88, spd));

    float px = abs(vXZ.x);
    float pz = vXZ.y - zCenter;

    // Ölçekli elips açısı [0, π]: 0 = burun ucu, π/2 = yan kanatlar, >π/2 = arkaya hafif kıvrım
    float theta = atan(px / max(rx, 1.0), pz / max(rz, 1.0) + 1e-5);
    float thC = clamp(theta, 0.0, thetaMax);
    vec2 qArc = vec2(rx * sin(thC), rz * cos(thC));
    vec2 diff = vec2(px, pz) - qArc;
    vec2 nOut = normalize(vec2(sin(thC) / max(rx, 1.0), cos(thC) / max(rz, 1.0)) + vec2(1e-5));

    // Elips eğrisine gerçek dik mesafe (>0 dış/ön cephe, <0 iç/arka plazma izi)
    float signedDist = dot(diff, nOut);
    float distArc = theta <= thetaMax ? abs(signedDist) : length(diff);
    float outside = theta <= thetaMax ? max(0.0, signedDist) : length(diff);
    float inside = theta <= thetaMax ? max(0.0, -signedDist) : 0.0;

    float uArc = clamp(theta / max(thetaMax, 0.01), 0.0, 1.0);
    // Hilal/U uçlarında keskin kırpılma olmadan doğal incelme ve sönüm
    float tipFade = smoothstep(1.0, 0.22, uArc);
    float taper = mix(1.0, 0.24, pow(max(uArc, 0.0001), 1.25));

    // Burundan kanat uçlarına (arkaya) hızla akan uzay-yırtığı plazma türbülansı
    float flowT = uZaman * (1.9 + spd * 3.8);
    vec2 flowWarp = (texture2D(uFlow, vec2(uArc * 1.4 - flowT * 0.28, signedDist * 0.015 + 0.5)).rg - 0.5) * 0.14;
    float n1 = texture2D(uNoise, vec2(uArc * 2.1 - flowT * 0.55, signedDist * 0.022 + 0.5) + flowWarp).r;
    float n2 = texture2D(uNoise, vec2(uArc * 4.4 - flowT * 1.15, signedDist * 0.042 + 0.2) - flowWarp * 0.7).g;
    float texRip = 0.68 + 0.32 * n1 + 0.22 * n2;

    // 1. Güçlü parlayan şok sırtı (burunda kalın ve etkileyici, uçlara doğru zarifçe incelir)
    float coreW = mix(4.8, 3.8, spd) * taper;
    float coreBand = exp(-pow(distArc / max(coreW, 0.4), 2.0));

    // 2. Şok cephesinin önündeki sıcak basınç halesi
    float leadW = mix(11.0, 8.5, spd) * mix(1.0, 0.35, uArc);
    float outerHalo = exp(-pow(outside / max(leadW, 0.5), 1.55))
                    * exp(-pow(inside / max(coreW * 1.6, 0.6), 2.0)) * 0.58;

    // 3. Dalganın arkasından yırtılıp akan altın-zümrüt plazma izi (gemi gövdesini bulandırmaz)
    float hullClear = smoothstep(26.0, 44.0, length(vec2(px, vXZ.y)));
    float slipW = mix(13.0, 20.0, spd) * mix(0.65, 1.15, uArc);
    float innerSlip = exp(-inside / max(slipW, 1.0))
                    * exp(-pow(outside / max(coreW * 1.1, 0.5), 2.0))
                    * smoothstep(28.0, 3.0, inside)
                    * (0.38 + 0.62 * n1 * (0.65 + 0.55 * n2))
                    * hullClear;

    // 4. Burun ucunda kompakt enerji tacı
    float nosePunch = exp(-(px * px / 220.0 + (vXZ.y - zNose) * (vXZ.y - zNose) / 85.0)) * (0.45 + 0.40 * spd);

    // 260×280 düzlem güvenlik maskesi (kenardan >= 55 br boşluk, kırpılma imkânsız!)
    float quadMask = smoothstep(126.0, 104.0, px)
                   * smoothstep(116.0, 92.0, vXZ.y)
                   * smoothstep(-156.0, -126.0, vXZ.y);

    float shock = (coreBand * 1.12 + outerHalo) * texRip * tipFade;
    float wake = innerSlip * tipFade * (0.65 + 0.35 * spd);
    float inten = (shock + wake * 0.72 + nosePunch) * vis * quadMask;
    if (inten < 0.01) discard;

    vec3 beyazAltin = vec3(1.0, 0.96, 0.82);
    vec3 altin = vec3(1.0, 0.74, 0.24);
    vec3 zumrut = vec3(0.16, 0.90, 0.64);

    float coreHot = clamp(coreBand * tipFade * 0.92 + nosePunch * 0.85, 0.0, 1.0);
    float tailMix = clamp(smoothstep(0.20, 0.90, uArc) * 0.65 + (1.0 - coreBand) * 0.45, 0.0, 1.0);
    vec3 col = mix(altin, zumrut, tailMix);
    col = mix(col, beyazAltin, clamp(coreHot * (1.0 - uArc * 0.45) * 0.88, 0.0, 1.0));
    col *= (1.05 + spd * 0.55);
    gl_FragColor = vec4(col * inten, clamp(inten, 0.0, 0.94));
}`;

export class SupercruiseVfx {
    readonly grup = new THREE.Group();
    readonly gokGrup = new THREE.Group();
    private bowGroup = new THREE.Group();
    private bowMesh: THREE.Mesh;
    private bowMat: THREE.ShaderMaterial;
    private sparkMesh: THREE.InstancedMesh;
    private sparks: ScSpark[] = [];
    private contourMesh: THREE.InstancedMesh;
    private contourMat: THREE.MeshBasicMaterial;
    private navRing: THREE.Mesh;
    private navInner: THREE.Mesh;
    private pusula: THREE.Mesh;
    private beaconMesh: THREE.InstancedMesh;
    private scanRing: THREE.Mesh;
    private scanT = 1;
    private scanWorld = new THREE.Vector2();

    private _m4 = new THREE.Matrix4();
    private _v3 = new THREE.Vector3();
    private _s3 = new THREE.Vector3();
    private _q = new THREE.Quaternion();
    private _up = new THREE.Vector3(0, 1, 0);
    private _col = new THREE.Color();

    constructor(sahne: THREE.Scene, gokSahne: THREE.Scene, atlas: VfxTextureAtlas) {
        this.grup.renderOrder = 6;
        sahne.add(this.grup);
        gokSahne.add(this.gokGrup);

        // 1. Uzay-Yırtan Yarım Elips 'U' Pruva Dalgası + Arkaya Süzülen Plazma Kıvılcımları
        this.grup.add(this.bowGroup);
        this.bowMat = new THREE.ShaderMaterial({
            vertexShader: BOW_VS,
            fragmentShader: BOW_FS,
            uniforms: {
                uNoise: { value: atlas.noise },
                uFlow: { value: atlas.flowmap },
                uZaman: { value: 0 },
                uHiz: { value: 0 },
                uCekim: { value: 0 },
            },
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            toneMapped: false,
        });
        // 260×280 düzlem: yerel X ∈ [-130, +130], Z ∈ [-160, +120] → kenarlardan en az 55 br boşluk
        const bowGeo = new THREE.PlaneGeometry(260, 280);
        bowGeo.rotateX(-Math.PI / 2);
        bowGeo.translate(0, 0, -20);
        this.bowMesh = new THREE.Mesh(bowGeo, this.bowMat);
        this.bowMesh.position.y = 14;
        this.bowGroup.add(this.bowMesh);

        // 1b. Yarım Elips U eğrisinden kopup arkaya akan 72 instanced plazma kıvılcımı (sıfır tahsis)
        const sGeo = new THREE.PlaneGeometry(1, 1);
        sGeo.rotateX(-Math.PI / 2);
        const sMat = new THREE.MeshBasicMaterial({
            map: atlas.starGlint,
            color: 0xffffff,
            transparent: true,
            opacity: 0.92,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
            toneMapped: false,
        });
        this.sparkMesh = new THREE.InstancedMesh(sGeo, sMat, MAX_SPARKS);
        this.sparkMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.sparkMesh.frustumCulled = false;
        this.sparkMesh.count = 0;

        let seed = 0x5f3759df;
        const rnd = (): number => {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
            return seed / 4294967296;
        };
        const palet = [0xfff4cc, 0xffc64a, 0xffb338, 0x36f0a8];
        for (let i = 0; i < MAX_SPARKS; i++) {
            const side = i % 2 === 0 ? 1 : -1;
            // Kanat yanlarına ve uçlara hafif ağırlıklı dağılım
            const arcFrac = 0.08 + Math.pow(rnd(), 0.72) * 0.90;
            const colHex = palet[i % palet.length];
            this.sparks.push({
                side,
                arcFrac,
                phase: rnd(),
                speedMul: 0.72 + rnd() * 0.66,
                drift: (rnd() - 0.5) * 2.0,
                yOff: (rnd() - 0.5) * 12.0,
                size: 0.75 + rnd() * 0.80,
                colHex,
            });
            this._col.setHex(colHex).multiplyScalar(1.38);
            this.sparkMesh.setColorAt(i, this._col);
        }
        if (this.sparkMesh.instanceColor) this.sparkMesh.instanceColor.needsUpdate = true;
        this.bowGroup.add(this.sparkMesh);
        this.bowGroup.visible = false;

        // 2. Topografik Kütleçekim Çukuru Konturları (gök sahnesinde gezegen/ay/yıldızla birebir hizalı)
        const cGeo = new THREE.RingGeometry(0.985, 1.0, 96);
        cGeo.rotateX(-Math.PI / 2);
        this.contourMat = new THREE.MeshBasicMaterial({
            color: 0xffffff, transparent: true, opacity: 0.16,
            side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
        });
        this.contourMesh = new THREE.InstancedMesh(cGeo, this.contourMat, MAX_CONTOURS);
        this.contourMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.contourMesh.frustumCulled = false;
        this.contourMesh.count = 0;
        this.gokGrup.add(this.contourMesh);

        // 3. Nav Hedef Halkası (gök sahnesinde hedef gövdenin çevresinde) + Pusula Oku (gemi etrafında)
        this.navRing = new THREE.Mesh(
            new THREE.RingGeometry(0.96, 1.0, 96).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({
                color: 0x28f0a0, transparent: true, opacity: 0.68,
                side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
            }),
        );
        this.navInner = new THREE.Mesh(
            new THREE.RingGeometry(0.90, 0.925, 64).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({
                color: 0xffd26a, transparent: true, opacity: 0.38,
                side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
            }),
        );
        this.navRing.visible = this.navInner.visible = false;
        this.gokGrup.add(this.navRing, this.navInner);

        const okGeo = new THREE.ConeGeometry(5.5, 14, 3);
        okGeo.rotateX(Math.PI / 2);
        this.pusula = new THREE.Mesh(
            okGeo,
            new THREE.MeshBasicMaterial({ color: 0xffd26a, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
        );
        this.pusula.visible = false;
        this.grup.add(this.pusula);

        // 4. Düz Zemin İşaret Halkaları (Han / Hikâye / Kuşak — sıfır 3B geometrik şekil)
        const bGeo = new THREE.RingGeometry(24, 32, 32).rotateX(-Math.PI / 2);
        const bMat = new THREE.MeshBasicMaterial({
            color: 0xffffff, transparent: true, opacity: 0.65,
            side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
        });
        this.beaconMesh = new THREE.InstancedMesh(bGeo, bMat, MAX_BEACONS);
        this.beaconMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.beaconMesh.frustumCulled = false;
        this.beaconMesh.count = 0;
        this.grup.add(this.beaconMesh);

        // 5. Tarama Darbesi Halkası (Tab — gök sahnesinde tüm sistemi tarayan altın-zümrüt halka)
        this.scanRing = new THREE.Mesh(
            new THREE.RingGeometry(0.95, 1.0, 96).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({
                color: 0x28f0a0, transparent: true, opacity: 0,
                side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
            }),
        );
        this.scanRing.visible = false;
        this.gokGrup.add(this.scanRing);
    }

    taramaBaslat(wx: number, wz: number): void {
        this.scanWorld.set(wx, wz);
        this.scanT = 0.001;
        this.scanRing.visible = true;
    }

    guncelle(
        d: DurumPaketi,
        ben: { x: number; z: number; yon: number; hiz: number; gaz: number; cekim: number } | null,
        hedefPoi: string | null,
        ox: number,
        oz: number,
        dt: number,
        t: number,
    ): void {
        if (!ben) {
            this.bowGroup.visible = this.navRing.visible = this.navInner.visible = this.pusula.visible = false;
            this.sparkMesh.count = this.contourMesh.count = this.beaconMesh.count = 0;
            return;
        }

        // 1. Hilal → Yarım Elips 'U' Pruva Dalgası + Arkaya Süzülen Plazma Kıvılcımları
        const rawFtl = THREE.MathUtils.clamp((ben.hiz - SC.FTL_ESIK * 0.80) / (SC.V_MAX * 0.85 - SC.FTL_ESIK * 0.80), 0, 1);
        const ftlVis = rawFtl > 0 ? Math.pow(rawFtl, 0.58) : 0;
        this.bowGroup.visible = ftlVis > 0.01;
        if (this.bowGroup.visible) {
            this.bowGroup.position.set(ben.x - ox, 0, ben.z - oz);
            this.bowGroup.rotation.y = ben.yon;
            this.bowMat.uniforms.uZaman.value = t;
            this.bowMat.uniforms.uHiz.value = ftlVis;
            this.bowMat.uniforms.uCekim.value = ben.cekim;

            // Shader ile birebir aynı elips parametreleri → kıvılcımlar doğrudan şok yayından kopar!
            const zNose = 44.0 + (50.0 - 44.0) * ftlVis;
            const rx = 68.0 + (53.0 - 68.0) * Math.pow(Math.max(ftlVis, 0.0001), 0.85) + ben.cekim * 7.0;
            const rz = 34.0 + (96.0 - 34.0) * Math.pow(Math.max(ftlVis, 0.0001), 0.90);
            const zCenter = zNose - rz;
            const ss = Math.max(0, Math.min(1, ftlVis / 0.88));
            const thetaMax = 1.06 + (1.82 - 1.06) * (ss * ss * (3 - 2 * ss));

            const aktif = Math.floor(20 + ftlVis * (MAX_SPARKS - 20));
            const visGain = Math.min(1, ftlVis * 3.5);
            const baseRate = 1.45 + ftlVis * 2.1;
            this._q.identity();
            for (let i = 0; i < aktif; i++) {
                const sp = this.sparks[i];
                const age = ((t * baseRate * sp.speedMul + sp.phase) % 1 + 1) % 1;
                const th = sp.arcFrac * thetaMax;
                const sx0 = sp.side * rx * Math.sin(th);
                const sz0 = zCenter + rz * Math.cos(th);
                const sx = sx0 + sp.side * (age * (8 + ftlVis * 12) + Math.sin(age * 6.283185 + sp.phase * 12) * 3.5 * sp.drift);
                const sz = sz0 - age * (52 + ftlVis * 118) * sp.speedMul;
                const sy = 14 + sp.yOff * (1 + age * 1.2);
                const env = Math.sin(age * Math.PI) * visGain;
                const sxScale = (2.6 + ftlVis * 2.2) * sp.size * env;
                const szScale = (9.0 + ftlVis * 24.0) * sp.size * env;
                this._v3.set(sx, sy, sz);
                this._s3.set(sxScale, 1, szScale);
                this._m4.compose(this._v3, this._q, this._s3);
                this.sparkMesh.setMatrixAt(i, this._m4);
            }
            this.sparkMesh.count = aktif;
            this.sparkMesh.instanceMatrix.needsUpdate = true;
        } else {
            this.sparkMesh.count = 0;
        }

        // 2. Kütleçekim Çukuru Konturları (FTL'deyken veya Nav hedefi varken yumuşakça görünür)
        const konturOpak = Math.max(ftlVis * 0.16, hedefPoi ? 0.08 : 0);
        this.contourMat.opacity = konturOpak;
        let ci = 0;
        let bi = 0;
        for (const p of d.poi) {
            const rx = p.x - ox, rz = p.z - oz;
            const dist = Math.hypot(rx, rz);
            if (konturOpak > 0.01 && p.kutleR > 0 && dist < 85_000 && (p.tur === 'yildiz' || p.tur === 'gezegen' || p.tur === 'ay')) {
                const katlar = p.tur === 'yildiz' ? [0.48, 0.76, 1.0] : p.tur === 'gezegen' ? [0.42, 1.0] : [1.0];
                for (const mult of katlar) {
                    if (ci >= MAX_CONTOURS) break;
                    this._v3.set(rx, 0, rz).addScaledVector(GOK_ILERI, DERIN_KONTUR);
                    this._q.identity();
                    this._s3.setScalar(p.kutleR * mult);
                    this._m4.compose(this._v3, this._q, this._s3);
                    this.contourMesh.setMatrixAt(ci, this._m4);
                    this._col.setHex(p.tur === 'yildiz' ? 0xffaa44 : p.tur === 'ay' ? 0x66d2e8 : 0x7cb0e0);
                    this.contourMesh.setColorAt(ci, this._col);
                    ci++;
                }
            }
            if ((p.tur === 'han' || p.tur === 'hikaye' || p.tur === 'kusak') && dist > 600 && dist < 70_000 && bi < MAX_BEACONS) {
                this._v3.set(rx, 16, rz);
                this._q.setFromAxisAngle(this._up, t * 1.4 + bi);
                const pulse = 1 + Math.sin(t * 4 + bi) * 0.16;
                this._s3.setScalar((p.tur === 'han' ? 1.35 : p.tur === 'hikaye' ? 1.25 : 0.95) * pulse);
                this._m4.compose(this._v3, this._q, this._s3);
                this.beaconMesh.setMatrixAt(bi, this._m4);
                this._col.setHex(
                    p.tur === 'han' ? 0x4fd6ff : p.tur === 'hikaye' ? 0xffd24a : 0xb8a27a,
                ).multiplyScalar(1.3);
                this.beaconMesh.setColorAt(bi, this._col);
                bi++;
            }
        }
        this.contourMesh.count = ci;
        this.contourMesh.instanceMatrix.needsUpdate = true;
        if (this.contourMesh.instanceColor) this.contourMesh.instanceColor.needsUpdate = true;

        this.beaconMesh.count = bi;
        this.beaconMesh.instanceMatrix.needsUpdate = true;
        if (this.beaconMesh.instanceColor) this.beaconMesh.instanceColor.needsUpdate = true;

        // 3. Nav Hedef Halkası & Pusula Oku
        const hedef = hedefPoi ? d.poi.find(q => q.kod === hedefPoi) ?? null : null;
        if (hedef) {
            const rx = hedef.x - ox, rz = hedef.z - oz;
            const dist = Math.hypot(rx, rz);
            const icerde = dist <= hedef.localR;
            const renk = icerde ? 0x28f0a0 : 0xffd26a;
            this.navRing.visible = this.navInner.visible = dist < 95_000;
            if (this.navRing.visible) {
                this.navRing.position.set(rx, 0, rz).addScaledVector(GOK_ILERI, DERIN_KONTUR);
                this.navInner.position.set(rx, 0, rz).addScaledVector(GOK_ILERI, DERIN_KONTUR - 200);
                this.navRing.scale.setScalar(hedef.localR);
                this.navInner.scale.setScalar(hedef.localR * (0.95 + Math.sin(t * 4) * 0.025));
                (this.navRing.material as THREE.MeshBasicMaterial).color.setHex(renk);
                (this.navInner.material as THREE.MeshBasicMaterial).color.setHex(renk);
            }
            this.pusula.visible = dist > Math.max(450, hedef.localR * 0.45);
            if (this.pusula.visible) {
                const a = Math.atan2(rx, rz);
                this.pusula.position.set((ben.x - ox) + Math.sin(a) * 84, 18, (ben.z - oz) + Math.cos(a) * 84);
                this.pusula.rotation.y = a;
                (this.pusula.material as THREE.MeshBasicMaterial).color.setHex(renk);
            }
        } else {
            this.navRing.visible = this.navInner.visible = this.pusula.visible = false;
        }

        // 4. Tarama darbesi halkası (gök sahnesinde gezegenleri tarar)
        if (this.scanT < 1) {
            this.scanT = Math.min(1, this.scanT + dt * 0.55);
            this.scanRing.position.set(this.scanWorld.x - ox, 0, this.scanWorld.y - oz).addScaledVector(GOK_ILERI, DERIN_TARAMA);
            this.scanRing.scale.setScalar(450 + this.scanT * 28_000);
            (this.scanRing.material as THREE.MeshBasicMaterial).opacity = (1 - this.scanT) * 0.72;
            if (this.scanT >= 1) this.scanRing.visible = false;
        }
    }

    dispose(): void {
        this.bowMesh.geometry.dispose();
        this.bowMat.dispose();
        this.sparkMesh.geometry.dispose();
        (this.sparkMesh.material as THREE.Material).dispose();
        this.contourMesh.geometry.dispose();
        this.contourMat.dispose();
        this.beaconMesh.geometry.dispose();
        (this.beaconMesh.material as THREE.Material).dispose();
    }
}
