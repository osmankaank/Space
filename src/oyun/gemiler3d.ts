// ÇÖKÜŞ — 5 Gerçek DarkOrbit Gemisi + Gerçekçi Fiziksel Mekanik Dikey Halka:
//   - Gemiler: 1 Saka (goliath) · 2 Gölge (spearhead) · 3 Kündekâr (cyborg) · 4 Burç (citadel) · 5 Kervansaray (aegis-veteran).
//   - Halkalar (100% katı fiziksel DarkOrbit mühendislik halkaları, koyu titanyum-bronz kaplama + gövdeye bağlı mekanik payandalar):
//     kervan (jumpgate-regular), sessiz (galaxygate-alfa), derin (galaxygate-beta), asiri (galaxygate-gamma).
//   - Büyü/enerji küçülme-büyüme YOK: Halka her zaman geminin arka-orta gövdesine fiziksel olarak sabitlidir.
//     Altın ışık kuralı: durgun hâlde koyu metal; yalnızca Öz akarken (Hızlı Uçuş / Sıçrama şarjı) gömülü kanallar ısınır.

import * as THREE from 'three';
import type { HalkaTur } from '../../shared/oyun/halka';
import { modelLibrary } from '../rendering/ModelLibrary';
import { engineFlame, ring } from './cizim';
import { DO_GEMI, doModel } from './do';

export interface HalkaUniforms {
    uAktif: { value: number };
    uOzOran: { value: number };
    uZaman: { value: number };
    uOverchannel: { value: number };
}

export interface Gemi3DKaydi {
    g: THREE.Group;
    model: THREE.Group;
    govde: THREE.Group;
    halka1: THREE.Group;
    halka2: THREE.Group | null;
    halkaMatlar: THREE.MeshStandardMaterial[];
    halkaUniforms: HalkaUniforms;
    halkaAktif: number;
    alevler: THREE.Object3D[];
    kubbe: THREE.Mesh | null;
    gemiId: number;
    halkaTur: HalkaTur;
    halka2Tur: HalkaTur | null;
    benim: boolean;
}

const GEMI_BOY: Record<number, number> = {
    1: 66,  // Saka (Goliath)
    2: 62,  // Gölge (Spearhead)
    3: 68,  // Kündekâr (Cyborg)
    4: 78,  // Burç (Citadel)
    5: 74,  // Kervansaray (Aegis Veteran)
};

/** Arketip renk çiftleri: ana altın Öz enerjisi + ikincil vurgu tonu. */
const HALKA_PALET: Record<HalkaTur, { ana: number; vurgu: number }> = {
    kervan: { ana: 0xffd252, vurgu: 0xff9e22 },
    sessiz: { ana: 0xe8cf68, vurgu: 0x38e8a8 },
    derin:  { ana: 0xffd870, vurgu: 0x62c8ff },
    asiri:  { ana: 0xffb838, vurgu: 0xff5e18 },
};

/** Preload edilmiş DarkOrbit GLB'yi merkeze alır, targetSize'a ölçekler ve engine_* noktalarını çıkarır. */
function centerAndFit(path: string, targetSize: number): {
    root: THREE.Group;
    size: THREE.Vector3;
    engines: THREE.Vector3[];
} {
    const raw = modelLibrary.createModelContainer({ path }, () => new THREE.Group());
    raw.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(raw);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const longest = Math.max(size.x, size.y, size.z);
    const scale = longest > 1e-3 ? targetSize / longest : 1;

    const inner = new THREE.Group();
    raw.position.set(-center.x, -center.y, -center.z);
    inner.add(raw);
    inner.scale.setScalar(scale);

    const root = new THREE.Group();
    root.add(inner);
    root.updateMatrixWorld(true);

    const engines: THREE.Vector3[] = [];
    raw.traverse((o) => {
        if (o.name && o.name.toLowerCase().startsWith('engine')) {
            const p = new THREE.Vector3();
            o.getWorldPosition(p);
            engines.push(p);
        }
    });

    size.multiplyScalar(scale);
    if (engines.length === 0) {
        const rx = Math.max(5, size.x * 0.16);
        const rz = -Math.max(18, size.z * 0.46);
        engines.push(new THREE.Vector3(-rx, 0, rz), new THREE.Vector3(rx, 0, rz));
    }

    return { root, size, engines };
}

/**
 * Gerçekçi Mekanik Titanyum-Bronz Halka Gölgelendiricisi (`onBeforeCompile`, NaN-safe):
 *   - 100% katı fiziksel metal (yarı saydam büyü efekti ve küçülüp büyüme YOK).
 *   - Durgun hâlde (`uAktif = 0`): mat koyu obsidyen-titanyum gövde + çok hafif gömülü kanal izi.
 *   - Öz akarken (`uAktif → 1`, Hızlı Uçuş / Sıçrama şarjı): gömülü mühendislik Öz kanalları ısınıp parlar.
 */
function halkaMekanikMalzeme(
    src: THREE.MeshStandardMaterial,
    tur: HalkaTur,
    u: HalkaUniforms,
): THREE.MeshStandardMaterial {
    const pal = HALKA_PALET[tur] ?? HALKA_PALET.kervan;
    const mat = src.clone();
    mat.transparent = false;
    mat.depthWrite = true;
    mat.side = THREE.DoubleSide;
    mat.metalness = 0.84;
    mat.roughness = 0.34;
    mat.emissive = new THREE.Color(pal.ana);
    mat.emissiveIntensity = 1.0;

    const anaCol = new THREE.Color(pal.ana);
    const vurguCol = new THREE.Color(pal.vurgu);

    mat.onBeforeCompile = (shader) => {
        shader.uniforms.uAktif = u.uAktif;
        shader.uniforms.uOzOran = u.uOzOran;
        shader.uniforms.uZaman = u.uZaman;
        shader.uniforms.uOverchannel = u.uOverchannel;
        shader.uniforms.uEnergyCol = { value: anaCol };
        shader.uniforms.uAccentCol = { value: vurguCol };

        shader.vertexShader = shader.vertexShader
            .replace(
                '#include <common>',
                `#include <common>
                varying vec3 vHalkaPos;`,
            )
            .replace(
                '#include <begin_vertex>',
                `#include <begin_vertex>
                vHalkaPos = position;`,
            );

        shader.fragmentShader = shader.fragmentShader
            .replace(
                '#include <common>',
                `#include <common>
                uniform float uAktif;
                uniform float uOzOran;
                uniform float uZaman;
                uniform float uOverchannel;
                uniform vec3 uEnergyCol;
                uniform vec3 uAccentCol;
                varying vec3 vHalkaPos;`,
            )
            .replace(
                '#include <color_fragment>',
                `#include <color_fragment>
                // Koyu obsidyen-titanyum endüstriyel metal tonu (askeri gemiyle birebir tutarlı)
                diffuseColor.rgb = diffuseColor.rgb * vec3(0.42, 0.45, 0.50) + vec3(0.02, 0.025, 0.03);`,
            )
            .replace(
                '#include <emissivemap_fragment>',
                `#include <emissivemap_fragment>
                float hOz = clamp(uOzOran, 0.0, 1.0);
                float hAkt = clamp(uAktif, 0.0, 1.0);
                float hAng = atan(vHalkaPos.y, vHalkaPos.z + 1e-5);
                float hBand = 0.5 + 0.5 * sin(hAng * 10.0 - uZaman * (1.8 + hAkt * 4.5));
                float hOzMul = mix(0.12, 1.0, pow(max(0.0001, hOz), 0.75));
                // Kural: durgun hâlde çok sönük teknik gösterge; yalnız Öz akarken gömülü kanallar ısınır
                vec3 conduit = mix(uAccentCol, uEnergyCol, 0.65) * (0.02 + 0.36 * hAkt * (0.45 + 0.55 * hBand)) * hOzMul;
                totalEmissiveRadiance = totalEmissiveRadiance * (0.09 + 0.85 * hAkt * hOzMul + uOverchannel * 0.75) + conduit;`,
            );
    };
    mat.customProgramCacheKey = () => `halka_mekanik_${tur}`;
    return mat;
}

/**
 * Sabit Fiziksel DİKEY DarkOrbit Halka:
 *   - YZ düzleminden XY (dikey) düzleme alınır, her zaman katı koyu titanyum mühendislik parçası olarak kalır.
 */
function buildHalkaRing(
    tur: HalkaTur,
    diam: number,
    u: HalkaUniforms,
    matList: THREE.MeshStandardMaterial[],
): THREE.Group {
    const holder = new THREE.Group();
    const yol = doModel(DO_GEMI.halkalar[tur]) ?? DO_GEMI.halkalar.kervan;
    const { root } = centerAndFit(yol, diam);

    // YZ → XY dikey dönüşümü
    root.rotation.y = Math.PI / 2;

    root.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        const src = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        if (src && (src as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
            const mMat = halkaMekanikMalzeme(src as THREE.MeshStandardMaterial, tur, u);
            mesh.material = mMat;
            matList.push(mMat);
        }
    });

    holder.add(root);
    holder.scale.z = 0.64;
    return holder;
}

const PAYANDA_MAT = new THREE.MeshStandardMaterial({
    color: 0x323944,
    metalness: 0.88,
    roughness: 0.34,
});

/** Yalnızca gövde yanları ile halka iç kasnağı arasındaki dar boşluğu birleştiren iki ince yan payanda (kanat kesmez). */
function buildPayanda(hullHalfW: number, halkaDiam: number, zKonum: number): THREE.Group {
    const g = new THREE.Group();
    g.position.set(0, -1.2, zKonum);
    const icX = Math.max(6, hullHalfW * 0.55);
    const disX = Math.max(icX + 3, halkaDiam * 0.44);
    const boy = disX - icX;
    const midX = (icX + disX) * 0.5;
    for (const dir of [-1, 1]) {
        const kol = new THREE.Mesh(new THREE.BoxGeometry(boy, 1.3, 1.8), PAYANDA_MAT);
        kol.position.x = dir * midX;
        const kelepce = new THREE.Mesh(new THREE.BoxGeometry(2.2, 3.0, 2.8), PAYANDA_MAT);
        kelepce.position.x = dir * disX;
        g.add(kol, kelepce);
    }
    return g;
}

export function buildGemi3D(
    gemiId: number,
    halkaTur: HalkaTur,
    halka2Tur: HalkaTur | null,
    benim: boolean,
): Gemi3DKaydi {
    const g = new THREE.Group();
    const model = new THREE.Group();
    const gemiBoy = GEMI_BOY[gemiId] ?? 66;
    const gemiYol = doModel(DO_GEMI.gemiler[gemiId] ?? DO_GEMI.gemiler[1]) ?? DO_GEMI.avci;

    const { root: govde, size, engines } = centerAndFit(gemiYol, gemiBoy);
    model.add(govde);

    const halkaUniforms: HalkaUniforms = {
        uAktif: { value: 0 },
        uOzOran: { value: 1 },
        uZaman: { value: 0 },
        uOverchannel: { value: 0 },
    };

    // Sabit fiziksel mekanik Halka: geminin arka-orta gövdesine ince yan titanyum payandalarla monteli
    const halkaMatlar: THREE.MeshStandardMaterial[] = [];
    const halkaDiam = Math.max(gemiBoy * 0.68, size.x * 0.88);
    const halkaZ = -Math.max(8, size.z * 0.14);
    const hullHalfW = size.x * 0.5;

    const halka1 = buildHalkaRing(halkaTur, halkaDiam, halkaUniforms, halkaMatlar);
    halka1.position.z = halkaZ;
    model.add(halka1, buildPayanda(hullHalfW, halkaDiam, halkaZ));

    let halka2: THREE.Group | null = null;
    if (gemiId === 5 && halka2Tur) {
        const h2Diam = halkaDiam * 0.90;
        const h2Z = halkaZ - 9.5;
        halka2 = buildHalkaRing(halka2Tur, h2Diam, halkaUniforms, halkaMatlar);
        halka2.position.z = h2Z;
        model.add(halka2, buildPayanda(hullHalfW, h2Diam, h2Z));
    }

    // Motor itici alevleri (gerçek DarkOrbit engine_* düğümlerinden)
    const alevRenk = benim ? 0x62f5c0 : 0x52b8ff;
    const alevler = engines.map((pos) => {
        const f = engineFlame(16, 4.0, alevRenk, 0xfff2cc);
        f.position.copy(pos);
        model.add(f);
        return f;
    });

    // Burç 360° Altın Kalkan Kubbesi (220 br — V aktifken parlar)
    let kubbe: THREE.Mesh | null = null;
    if (gemiId === 4) {
        kubbe = new THREE.Mesh(
            new THREE.SphereGeometry(220, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
            new THREE.MeshBasicMaterial({
                color: 0xffd26a,
                wireframe: true,
                transparent: true,
                opacity: 0.34,
                depthWrite: false,
                blending: THREE.AdditiveBlending,
                toneMapped: false,
            }),
        );
        kubbe.visible = false;
        g.add(kubbe);
    }

    // İnce zemin kimlik halkası
    const r = ring(gemiBoy * 0.56, 1.6, benim ? 0x35d6a0 : 0x4fc3f7, 0.36);
    r.position.y = -5;
    g.add(r, model);

    return {
        g, model, govde, halka1, halka2, halkaMatlar, halkaUniforms,
        halkaAktif: 0,
        alevler, kubbe,
        gemiId, halkaTur, halka2Tur, benim,
    };
}

/** Kare başına sıfır tahsisli güncelleme (sabit mekanik Halka devir/kanal ısınması + Burç kubbesi). */
export function gemi3DGuncelle(
    rec: Gemi3DKaydi,
    dt: number,
    t: number,
    ozOran: number,
    ftlOran: number,
    sarjAktif: boolean,
    vAktif: boolean,
): void {
    const ozClamped = ozOran < 0 ? 0 : ozOran > 1 ? 1 : ozOran;
    const overchannel = rec.gemiId === 3 && vAktif ? 1.0 : 0.0;

    // Öz akışı yalnız Hızlı Uçuş / Sıçrama şarjı / Öz Yakımı sırasında mekanik kanalları ısıtır
    const hedefAktif = sarjAktif ? 1.0 : Math.min(1.0, Math.max(0.0, ftlOran * 1.6, overchannel * 0.85));
    rec.halkaAktif += (hedefAktif - rec.halkaAktif) * Math.min(1, dt * 3.0);
    if (Math.abs(hedefAktif - rec.halkaAktif) < 0.002) rec.halkaAktif = hedefAktif;

    rec.halkaUniforms.uAktif.value = rec.halkaAktif;
    rec.halkaUniforms.uOzOran.value = ozClamped;
    rec.halkaUniforms.uZaman.value = t;
    rec.halkaUniforms.uOverchannel.value = overchannel;

    // Sakin mekanik rölanti (0.12 rad/sn); Hızlı Uçuş ve Sıçrama şarjında devir yükselir
    const donus = 0.12 + rec.halkaAktif * 1.4 + ftlOran * 3.2 + (sarjAktif ? 4.8 : 0) + overchannel * 2.0;
    rec.halka1.rotation.z += donus * dt;
    if (rec.halka2) rec.halka2.rotation.z -= donus * 0.8 * dt;

    if (rec.kubbe) {
        rec.kubbe.visible = vAktif;
        if (vAktif) {
            rec.kubbe.rotation.y += 0.35 * dt;
            (rec.kubbe.material as THREE.MeshBasicMaterial).opacity = 0.28 + Math.sin(t * 6) * 0.08;
        }
    }
}
