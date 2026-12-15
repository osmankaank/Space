// Gök katmanı (Seçenek A · 1:1 Sabit Ölçek + Floating Origin):
//   - PARALAKS = 1.0 DAİMA sabit, gövde ölçeği 1.0 DAİMA sabit — mod geçişi ve ölçek zıplaması YOK!
//   - Tüm yıldız, gezegen, ay, yörünge halkası ve asteroit kuşakları (world - origin) ofsetiyle
//     kameranın (0, 0, 0) çevresinde çizilir → 300.000 br'de sıfır float32 titremesi.
//   - Yıldız tozu vertex shader'da sonsuz modüler döşeme (TILE = 60.000) ile akar.

import * as THREE from 'three';
import { GOK_ILERI, buildBelt, buildMoon, buildPlanet, buildStar, gezegenMalzemesi, kenarRengi, orbitRing } from './cisimler';
import { doDoku, gezegenManifest, type GezegenGorseli } from './do';
import { SISTEM_YARICAPI, type Belt, type Moon, type Planet, type Star } from '../../shared/oyun/sistem';

export interface GokDunya {
    seed: number;
    star: Star;
    planets: Planet[];
    moons: Moon[];
    belts: Belt[];
    t: number;
    velX: number;
    velZ: number;
    ftlOran: number;
}

/** Sabit gök katmanı paralaksı (mod geçişi/ölçek zıplaması YOK — her hızda kesintisiz 1:1 sistem akışı). */
export const PARALAKS = 0.032;

const DERIN = { YILDIZ: 90000, YORUNGE: 84000, KUSAK: 80000, GEZEGEN_ILK: 72000, GEZEGEN_ADIM: 8000, AY_OFSET: 1600 };
const KAMERA_UZAKLIK = 100000;
const NEBULA_GORUNEN = 0.8, NEBULA_KAYMA = 0.5;
const TOZ_KARO = 60_000;

function model(_ad: string): Promise<THREE.Object3D | null> {
    // Gezegenler public/assets/do/gezegen/*.webp ve prosedürel gölgelendiricilerle çizilir (gereksiz 404 HEAD yok).
    return Promise.resolve(null);
}

function sigdir(m: THREE.Object3D, r: number): THREE.Group {
    const kure = new THREE.Box3().setFromObject(m).getBoundingSphere(new THREE.Sphere());
    m.position.sub(kure.center);
    const kap = new THREE.Group();
    kap.add(m);
    kap.scale.setScalar(r / Math.max(1e-6, kure.radius));
    return kap;
}

function sok(o: THREE.Object3D): void {
    o.parent?.remove(o);
    o.traverse(x => {
        const m = x as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material;
        if (Array.isArray(mat)) mat.forEach(v => v.dispose());
        else (mat as THREE.Material | undefined)?.dispose();
    });
}

const gezegenMalzemeleri = (g: THREE.Object3D): THREE.ShaderMaterial[] => {
    const out: THREE.ShaderMaterial[] = [];
    g.traverse(x => {
        const m = (x as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
        if (m?.uniforms?.sunDir) out.push(m);
    });
    return out;
};

// Floating-Origin sonsuz modüler yıldız tozu shader'ı (FTL'de hız yönünde uzar)
const TOZ_VS = /* glsl */ `
attribute vec3 color;
uniform vec2 uOrigin;
uniform float uKaro;
uniform float uParalaks;
uniform float uBoy;
uniform float uHizOran;
varying vec3 vRenk;
varying float vOran;
void main() {
    vRenk = color;
    vOran = uHizOran;
    vec3 p = position;
    // Modüler sonsuz sarma: oyuncu hangi koordinatta olursa olsun yıldız tozu kesintisiz akar
    p.x = mod(p.x - uOrigin.x * uParalaks + uKaro * 0.5, uKaro) - uKaro * 0.5;
    p.z = mod(p.z - uOrigin.y * uParalaks + uKaro * 0.5, uKaro) - uKaro * 0.5;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float d = max(100.0, -mv.z);
    gl_PointSize = clamp((uBoy * (1.0 + uHizOran * 2.4)) * (900.0 / d), 1.5, 22.0);
}`;

const TOZ_FS = /* glsl */ `
uniform vec2 uYon;
varying vec3 vRenk;
varying float vOran;
void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float ca = uYon.x, sa = uYon.y;
    vec2 q = vec2(p.x * ca - p.y * sa, p.x * sa + p.y * ca);
    q.x /= (1.0 + vOran * 3.0);
    q.y *= (1.0 + vOran * 1.6);
    float r = length(q);
    float a = exp(-r * r * 5.2) * (1.0 - smoothstep(0.65, 1.0, r));
    if (a < 0.02) discard;
    vec3 col = mix(vRenk, vec3(1.0, 0.88, 0.56), vOran * 0.42);
    gl_FragColor = vec4(col * (1.0 + vOran * 0.65), a);
}`;

interface GezegenKaydi {
    g: THREE.Group;
    derin: number;
    mat: THREE.ShaderMaterial[];
    kure?: THREE.Object3D | null;
    sprite?: THREE.Sprite;
    isikAci?: number;
}

export class GokKatmani {
    readonly sahne = new THREE.Scene();
    readonly arka = new THREE.Scene();
    readonly kamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, KAMERA_UZAKLIK * 2.5);
    private tohum: number | null = null;
    private nesneler: THREE.Object3D[] = [];
    private yildiz: THREE.Group | null = null;
    private yildizKure: THREE.Object3D | null = null;
    private yildizDisks: THREE.Object3D[] = [];
    private gezegenYorungeleri: THREE.Mesh[] = [];
    private kusaklar: THREE.Object3D[] = [];
    private gezegenler = new Map<string, GezegenKaydi>();
    private aylar = new Map<string, GezegenKaydi>();
    private ayYorungeleri = new Map<string, THREE.Mesh>();
    private pMap = new Map<string, Planet>();
    private tozMatlar: THREE.ShaderMaterial[] = [];
    private gunesYonu = new THREE.Vector3();
    private nebula: THREE.Texture | null = null;
    private hdri: THREE.Texture | null = null;
    private sifir = new THREE.Vector3(0, 0, 0);

    constructor() {
        this.tozEkle();
    }

    arkaPlan(tex: THREE.Texture): void {
        this.hdri = tex;
        if (this.nebula) return;
        this.arka.background = tex;
        this.arka.backgroundIntensity = 0.55;
    }

    private tozEkle(): void {
        for (const [adet, derin, boy, parlak, paralaks] of [
            [2600, 4200, 14, 0.9, 0.45],
            [1800, 10500, 22, 0.65, 0.18],
        ] as const) {
            const pos = new Float32Array(adet * 3);
            const renk = new Float32Array(adet * 3);
            const c = new THREE.Color();
            for (let i = 0; i < adet; i++) {
                pos[i * 3] = (Math.random() - 0.5) * TOZ_KARO;
                pos[i * 3 + 1] = -derin - Math.random() * derin * 0.4;
                pos[i * 3 + 2] = (Math.random() - 0.5) * TOZ_KARO;
                c.setHSL(0.54 + Math.random() * 0.16, 0.32, 0.58 + Math.random() * 0.42).multiplyScalar(parlak);
                renk[i * 3] = c.r; renk[i * 3 + 1] = c.g; renk[i * 3 + 2] = c.b;
            }
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
            geo.setAttribute('color', new THREE.BufferAttribute(renk, 3));
            const mat = new THREE.ShaderMaterial({
                vertexShader: TOZ_VS,
                fragmentShader: TOZ_FS,
                uniforms: {
                    uOrigin: { value: new THREE.Vector2(0, 0) },
                    uKaro: { value: TOZ_KARO },
                    uParalaks: { value: paralaks },
                    uBoy: { value: boy },
                    uHizOran: { value: 0 },
                    uYon: { value: new THREE.Vector2(1, 0) },
                },
                transparent: true,
                depthWrite: false,
                blending: THREE.AdditiveBlending,
            });
            this.tozMatlar.push(mat);
            const pts = new THREE.Points(geo, mat);
            pts.frustumCulled = false;
            this.arka.add(pts);
        }
    }

    private ekle<T extends THREE.Object3D>(o: T): T {
        this.sahne.add(o);
        this.nesneler.push(o);
        return o;
    }

    private kur(w: GokDunya): void {
        for (const o of this.nesneler) sok(o);
        this.nesneler = [];
        this.gezegenYorungeleri = [];
        this.kusaklar = [];
        this.gezegenler.clear();
        this.aylar.clear();
        this.ayYorungeleri.clear();
        const tohum = this.tohum = w.seed;

        const yildiz = this.yildiz = this.ekle(buildStar(w.star));
        this.yildizKure = yildiz.getObjectByName('kure') ?? null;
        this.yildizDisks = [];
        yildiz.traverse(x => { if (x.name === 'disk') this.yildizDisks.push(x); });
        model(`star_${w.star.kind}`).then(m => {
            if (!m || this.tohum !== tohum) return;
            const eski = yildiz.getObjectByName('kure');
            if (eski) sok(eski);
            const yeni = sigdir(m.clone(true), w.star.radius);
            yeni.traverse(x => {
                const mesh = x as THREE.Mesh;
                if (!mesh.isMesh) return;
                const eskiM = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.MeshStandardMaterial;
                const doku = eskiM?.emissiveMap ?? eskiM?.map ?? null;
                mesh.material = new THREE.MeshBasicMaterial({
                    map: doku, color: doku ? 0xffffff : (eskiM?.color?.getHex() ?? w.star.kor), toneMapped: false,
                });
            });
            yeni.name = 'kure';
            yildiz.add(yeni);
            this.yildizKure = yeni;
        });

        for (const p of w.planets) {
            const halka = orbitRing(p.orbit.radius, 0x7f9ac0, 0.14);
            this.ekle(halka);
            this.gezegenYorungeleri.push(halka);
        }

        for (const b of w.belts) {
            const im = this.ekle(buildBelt(b));
            this.kusaklar.push(im);
        }

        w.planets.forEach((p, i) => {
            const g = this.ekle(buildPlanet(p, w.star.isik));
            const derin = DERIN.GEZEGEN_ILK - i * DERIN.GEZEGEN_ADIM;
            const kayit: GezegenKaydi = { g, derin, mat: gezegenMalzemeleri(g), kure: g.getObjectByName('kure') };
            this.gezegenler.set(p.id, kayit);
            model(`planet_${p.kind}`).then(async m => {
                if (this.tohum !== tohum) return;
                if (m) { this.modeleGec(kayit, m, p, w.star.isik); return; }
                const liste = (await gezegenManifest)?.[p.kind === 'gaz' && p.halka > 0 ? 'gaz_halkali' : p.kind];
                if (liste?.length) this.doGezegen(kayit, p, liste[p.tohum % liste.length], tohum);
            });
        });

        for (const m of w.moons) {
            const g = this.ekle(buildMoon(m, w.star.isik));
            const parentKayit = this.gezegenler.get(m.parentId);
            const derin = (parentKayit?.derin ?? DERIN.GEZEGEN_ILK) - DERIN.AY_OFSET;
            this.aylar.set(m.id, { g, derin, mat: gezegenMalzemeleri(g), kure: g.getObjectByName('kure') });
            const ayHalka = orbitRing(m.orbit.radius, 0x6ba6c8, 0.16);
            this.ekle(ayHalka);
            this.ayYorungeleri.set(m.id, ayHalka);
        }

        this.nebulaYukle(w.star.kind, tohum);
    }

    private nebulaYukle(kind: Star['kind'], tohum: number): void {
        this.nebula = null;
        if (this.hdri) this.arkaPlan(this.hdri);
        doDoku(`arkaplan/${kind}.webp`).then(tex => {
            if (!tex || this.tohum !== tohum) return;
            this.nebula = tex;
            this.arka.background = tex;
            this.arka.backgroundIntensity = 0.74;
        });
    }

    private async doGezegen(k: GezegenKaydi, p: Planet, secim: GezegenGorseli, tohum: number): Promise<void> {
        const tex = await doDoku(`gezegen/${secim.ad}.webp`);
        if (!tex || this.tohum !== tohum) return;
        for (const ad of ['kure', 'halka']) {
            const eski = k.g.getObjectByName(ad);
            if (eski) sok(eski);
        }
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
        s.scale.setScalar((p.radius * 2) / (secim.disk || 0.7));
        s.name = 'kure';
        k.g.add(s);
        k.mat = [];
        k.kure = s;
        k.sprite = s;
        k.isikAci = secim.aci;
    }

    private modeleGec(k: GezegenKaydi, m: THREE.Object3D, p: Planet, gunes: number): void {
        for (const ad of ['kure', 'halka']) {
            const eski = k.g.getObjectByName(ad);
            if (eski) sok(eski);
        }
        const yeni = sigdir(m.clone(true), p.radius);
        yeni.traverse(x => {
            const mesh = x as THREE.Mesh;
            if (!mesh.isMesh) return;
            const e = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.MeshStandardMaterial;
            mesh.material = gezegenMalzemesi(e?.map ?? null, e?.color?.getHex() ?? 0xffffff, kenarRengi(p.kind), gunes);
        });
        yeni.name = 'kure';
        k.g.add(yeni);
        k.kure = yeni;
        k.mat = gezegenMalzemeleri(k.g);
    }

    /** Floating-origin güncellemesi: tüm gök cisimleri (world - ox, oz) ofsetine yerleştirilir. */
    guncelle(w: GokDunya, ox: number, oz: number, dt: number): void {
        if (w.seed !== this.tohum) this.kur(w);

        const hizOran = Math.max(0, Math.min(1, w.ftlOran));
        const velLen = Math.hypot(w.velX, w.velZ);
        const yx = velLen > 1 ? w.velX / velLen : 1;
        const yz = velLen > 1 ? w.velZ / velLen : 0;
        for (const m of this.tozMatlar) {
            (m.uniforms.uOrigin.value as THREE.Vector2).set(ox, oz);
            m.uniforms.uHizOran.value = hizOran;
            (m.uniforms.uYon.value as THREE.Vector2).set(yx, yz);
        }

        const s = w.star.pos;
        const sx = s.x - ox, sz = s.z - oz;
        if (this.yildiz) {
            this.yildiz.position.set(sx, 0, sz).addScaledVector(GOK_ILERI, DERIN.YILDIZ);
            const kure = this.yildizKure as THREE.Mesh | null;
            if (kure) {
                kure.rotation.y += dt * 0.01;
                const u = (kure.material as THREE.ShaderMaterial | undefined)?.uniforms;
                if (u?.zaman) u.zaman.value = w.t;
            }
            for (const disk of this.yildizDisks) disk.rotation.z += dt * 0.06;
        }

        for (const h of this.gezegenYorungeleri) {
            h.position.set(sx, 0, sz).addScaledVector(GOK_ILERI, DERIN.YORUNGE);
        }
        for (const im of this.kusaklar) {
            im.position.set(sx, 0, sz).addScaledVector(GOK_ILERI, DERIN.KUSAK);
        }

        const pMap = this.pMap;
        pMap.clear();
        for (const p of w.planets) {
            pMap.set(p.id, p);
            const k = this.gezegenler.get(p.id);
            if (!k) continue;
            k.g.position.set(p.pos.x - ox, 0, p.pos.z - oz).addScaledVector(GOK_ILERI, k.derin);
            if (k.sprite) {
                k.sprite.material.rotation = Math.atan2(-(s.z - p.pos.z), s.x - p.pos.x) + (k.isikAci ?? 0);
                continue;
            }
            if (k.kure) k.kure.rotation.y += dt * 0.012;
            this.gunesYonu.set(s.x - p.pos.x, 0, s.z - p.pos.z).normalize();
            for (const m of k.mat) {
                m.uniforms.sunDir.value.copy(this.gunesYonu);
                if (m.uniforms.zaman) m.uniforms.zaman.value = w.t;
            }
        }

        for (const m of w.moons) {
            const k = this.aylar.get(m.id);
            if (!k) continue;
            k.g.position.set(m.pos.x - ox, 0, m.pos.z - oz).addScaledVector(GOK_ILERI, k.derin);
            if (k.kure) k.kure.rotation.y += dt * 0.025;
            this.gunesYonu.set(s.x - m.pos.x, 0, s.z - m.pos.z).normalize();
            for (const mat of k.mat) {
                mat.uniforms.sunDir.value.copy(this.gunesYonu);
                if (mat.uniforms.zaman) mat.uniforms.zaman.value = w.t;
            }
            const ringM = this.ayYorungeleri.get(m.id);
            const parent = pMap.get(m.parentId);
            if (ringM && parent) {
                ringM.position.set(parent.pos.x - ox, 0, parent.pos.z - oz).addScaledVector(GOK_ILERI, DERIN.YORUNGE);
            }
        }
    }

    /** Gök ortografik kamerasını ana kameranın zoom/aspect'ine göre günceller (etiket projeksiyonu için render öncesi de çağrılabilir). */
    kameraGuncelle(ana: THREE.PerspectiveCamera): void {
        const d = ana.position.distanceTo(this.sifir);
        const yY = (d * Math.tan(THREE.MathUtils.degToRad(ana.fov / 2))) / PARALAKS;
        const yX = yY * ana.aspect;
        const k = this.kamera;
        k.left = -yX; k.right = yX; k.top = yY; k.bottom = -yY;
        k.updateProjectionMatrix();
        k.position.copy(this.sifir).addScaledVector(GOK_ILERI, -KAMERA_UZAKLIK);
        k.lookAt(this.sifir);
        k.updateMatrixWorld();
        k.layers.mask = ana.layers.mask;
    }

    ciz(r: THREE.WebGLRenderer, ana: THREE.PerspectiveCamera, ox: number, oz: number): void {
        const n = this.nebula;
        if (n) {
            const img = n.image as { width: number; height: number };
            const oran = ana.aspect / (img.width / img.height);
            const fx = Math.min(1, oran) * NEBULA_GORUNEN;
            const fy = Math.min(1, 1 / oran) * NEBULA_GORUNEN;
            const px = THREE.MathUtils.clamp(ox / SISTEM_YARICAPI, -1, 1) * NEBULA_KAYMA;
            const pz = THREE.MathUtils.clamp(oz / SISTEM_YARICAPI, -1, 1) * NEBULA_KAYMA;
            n.repeat.set(fx, fy);
            n.offset.set((1 - fx) / 2 * (1 + px), (1 - fy) / 2 * (1 - pz));
        }
        r.render(this.arka, ana);
        r.render(this.sahne, this.kamera);
    }
}
