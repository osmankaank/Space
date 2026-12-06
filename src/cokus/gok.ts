// Gök katmanı: yıldız ve gezegenler oyun düzleminin ÇOK ALTINDA (oyuncu isteği).
//
// Neden ayrı bir çizim geçişi: gezegen aynı sahnede gerçek derinliğe konunca
// iki şeyden biri oluyordu — ya küçük kalıyordu (düzlemin altındaki bir küre
// kamera yüksekliğinden büyük görünemez), ya da büyütünce düzlemi delip
// gemilerin önüne geçiyordu. Üç geçiş:
//   1) arka plan: HDRI + derin yıldız tozu (ana kamera, gerçek 3B paralaks)
//   2) gök: yıldız, gezegenler, yörüngeleri (ortografik kamera, ×PARALAKS)
//   3) derinlik temizlenir → oyun düzlemi (render.ts, ana kamera)
// Gezegen ne kadar büyük olursa olsun gemilerin önüne geçemez, çarpışmaz.
//
// Hizalama: gök nesnesi SİM konumunda durur, gök kamerası odağa bakar →
// üstünden uçtuğun gezegen tam altında görünür, uzaktakiler PARALAKS hızında
// kayar. Görünen boy = yarıçap × PARALAKS ve zoom'dan bağımsız: gemilerle
// aynı oranda büyür, Kovan ile gezegen arasındaki oran hiç bozulmaz.

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { GOK_ILERI, buildPlanet, buildStar, gezegenMalzemesi, kenarRengi, orbitRing } from './bodies';
import { doDoku, gezegenManifest, type GezegenGorseli } from './do';
import { B } from '../../shared/sim/balance';
import type { Planet, World } from '../../shared/sim/types';

/** Gök katmanı gemilerin bu oranında akar. Küçüldükçe gezegenler daha "aşağıda". */
export const PARALAKS = 0.3;

/**
 * Bakış ekseni boyunca derinlik kademeleri. Kamera ortografik: kademe boyu ve
 * ekran konumunu değiştirmez, yalnızca kimin önde çizileceğini belirler.
 * Kademe aralığı en büyük iki halkalı gezegenin toplamından büyük — gökte iki
 * gezegen üst üste gelse bile birbirinin içine girmez, biri önden geçer.
 */
const DERIN = { YILDIZ: 90000, YORUNGE: 84000, GEZEGEN_ILK: 72000, GEZEGEN_ADIM: 12000 };
const KAMERA_UZAKLIK = 100000;
/**
 * DarkOrbit harita nebulası: ekranı kaplayan düz arka plan ("cover" kırpma).
 * Görselin %80'i görünür; kalan payın yarısı kadar odakla kayar — DarkOrbit'teki
 * gibi neredeyse sabit, yavaş paralaks. Payın tamamını kullanmak sistemin
 * kenarında (Kovan orada doğar) görselin karanlık çerçevesini gösteriyordu.
 * Eskiden sistemin altında 90 000 br'lik bir düzlemdi: görünen %40'ı ekrana
 * 2× büyüyüp bulanıklaşıyordu.
 */
const NEBULA_GORUNEN = 0.8, NEBULA_KAYMA = 0.5;

// ---------------------------------------------------------------- modeller
//
// public/assets/models/celestial/ altına konan GLB prosedürel görselin yerine
// geçer (klasördeki README.txt):
//   star_<tür>.glb    sari, turuncu, kizil_dev, beyaz, mavi, notron, karadelik
//   planet_<tür>.glb  kayalik, corak, volkanik, buzul, okyanus, gaz

const MODEL_KLASOR = '/assets/models/celestial/';
const yukleyici = new GLTFLoader();
const modeller = new Map<string, Promise<THREE.Object3D | null>>();

function model(ad: string): Promise<THREE.Object3D | null> {
    let p = modeller.get(ad);
    if (!p) {
        const yol = `${MODEL_KLASOR}${ad}.glb`;
        // Önce HEAD: dosya yoksa 404 ya da Vite'ın HTML yedeği gelir — o zaman
        // prosedürel görsel kalır, konsol GLB ayrıştırma hatasıyla dolmaz.
        p = fetch(yol, { method: 'HEAD' })
            .then(r => r.ok && !(r.headers.get('content-type') ?? '').includes('html')
                ? yukleyici.loadAsync(yol).then(g => g.scene as THREE.Object3D)
                : null)
            .catch(() => null);
        modeller.set(ad, p);
    }
    return p;
}

/** Modeli merkezleyip `r` yarıçaplı küreye sığdırır (halkası varsa o da dahil). */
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

// ---------------------------------------------------------------- katman

interface GezegenKaydi {
    g: THREE.Group;
    derin: number;
    mat: THREE.ShaderMaterial[];
    /** DarkOrbit görseli: ışığı gömülü sprite, aydınlık yüzü yıldıza döner. */
    sprite?: THREE.Sprite;
    isikAci?: number;
}

export class GokKatmani {
    readonly sahne = new THREE.Scene();
    /** HDRI ve yıldız tozu — ana kamerayla, gökten önce çizilir. */
    readonly arka = new THREE.Scene();
    private kamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, KAMERA_UZAKLIK * 2.5);
    private tohum: number | null = null;
    private nesneler: THREE.Object3D[] = [];
    private yildiz: THREE.Group | null = null;
    private gezegenler = new Map<string, GezegenKaydi>();
    private gunesYonu = new THREE.Vector3();
    private nebula: THREE.Texture | null = null;
    private hdri: THREE.Texture | null = null;
    private odakYer = new THREE.Vector3();
    /**
     * Ölü Yıldız (§13.2): gök katmanının üstüne siyah perde. Yıldız ve gezegen
     * malzemeleri tone mapping dışı — pozlamayla sönmüyorlar, perdeyle hepsi birden.
     */
    private sonuk = false;
    private perde = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({
        color: 0x000000, transparent: true, opacity: 0.8, depthTest: false, depthWrite: false,
    }));
    private perdeKamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    constructor() {
        this.tozEkle();
    }

    /** HDRI: nebulası olmayan sistemin arka planı. */
    arkaPlan(tex: THREE.Texture): void {
        this.hdri = tex;
        if (this.nebula) return;
        this.arka.background = tex;
        this.arka.backgroundIntensity = 0.55;
    }

    /**
     * Derin yıldız tozu: gerçek derinlikte, ana kamerayla çizilir. Gezegenlerden
     * de yavaş akar (~%3-7) — HDRI (%0) ile gök (%30) arasındaki ara katman.
     * Boşlukta uçarken de hareket hissi veren şey bu.
     */
    private tozEkle(): void {
        for (const [adet, derin, boy, parlak] of [[9000, 4500, 28, 0.9], [7000, 11000, 60, 0.6]] as const) {
            const pos = new Float32Array(adet * 3);
            const renk = new Float32Array(adet * 3);
            const c = new THREE.Color();
            for (let i = 0; i < adet; i++) {
                pos[i * 3] = (Math.random() - 0.5) * 90000;
                pos[i * 3 + 1] = -derin - Math.random() * derin * 0.4;
                pos[i * 3 + 2] = (Math.random() - 0.5) * 90000;
                c.setHSL(0.55 + Math.random() * 0.15, 0.35, 0.55 + Math.random() * 0.45).multiplyScalar(parlak);
                renk[i * 3] = c.r; renk[i * 3 + 1] = c.g; renk[i * 3 + 2] = c.b;
            }
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
            geo.setAttribute('color', new THREE.BufferAttribute(renk, 3));
            this.arka.add(new THREE.Points(geo, new THREE.PointsMaterial({
                size: boy, vertexColors: true, sizeAttenuation: true, depthWrite: false,
            })));
        }
    }

    private ekle<T extends THREE.Object3D>(o: T): T {
        this.sahne.add(o);
        this.nesneler.push(o);
        return o;
    }

    /** Yeni sefer = yeni sistem: eski gök sökülür, yenisi kurulur. */
    private kur(w: World): void {
        for (const o of this.nesneler) sok(o);
        this.nesneler = [];
        this.gezegenler.clear();
        const tohum = this.tohum = w.seed;

        const yildiz = this.yildiz = this.ekle(buildStar(w.star));
        model(`star_${w.star.kind}`).then(m => {
            if (!m || this.tohum !== tohum) return;
            const eski = yildiz.getObjectByName('kure');
            if (eski) sok(eski);
            const yeni = sigdir(m.clone(true), w.star.radius);
            // Gök sahnesinde ışık yok: yıldız kendi ışığıyla parlar (Basic).
            yeni.traverse(x => {
                const mesh = x as THREE.Mesh;
                if (!mesh.isMesh) return;
                const eski = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.MeshStandardMaterial;
                const doku = eski?.emissiveMap ?? eski?.map ?? null;
                mesh.material = new THREE.MeshBasicMaterial({
                    map: doku, color: doku ? 0xffffff : (eski?.color?.getHex() ?? w.star.kor), toneMapped: false,
                });
            });
            yeni.name = 'kure';
            yildiz.add(yeni);
        });

        // Yörüngeler gökte: gezegen görüntüsü ancak kendi katmanındaki çizginin
        // üstünde durur (düzlemde çizilince paralaks yüzünden ayrışıyordu).
        for (const p of w.planets) {
            const halka = orbitRing(p.orbit.radius, 0x7f9ac0, 0.12);
            halka.position.set(w.star.pos.x, 0, w.star.pos.z).addScaledVector(GOK_ILERI, DERIN.YORUNGE);
            this.ekle(halka);
        }

        w.planets.forEach((p, i) => {
            const g = this.ekle(buildPlanet(p, w.star.isik));
            const kayit: GezegenKaydi = {
                g, derin: DERIN.GEZEGEN_ILK - i * DERIN.GEZEGEN_ADIM, mat: gezegenMalzemeleri(g),
            };
            this.gezegenler.set(p.id, kayit);
            // Öncelik: oyuncunun GLB'si > DarkOrbit görseli > prosedürel yüzey.
            model(`planet_${p.kind}`).then(async m => {
                if (this.tohum !== tohum) return;
                if (m) { this.modeleGec(kayit, m, p, w.star.isik); return; }
                const liste = (await gezegenManifest)?.[p.kind === 'gaz' && p.halka > 0 ? 'gaz_halkali' : p.kind];
                if (liste?.length) this.doGezegen(kayit, p, liste[p.tohum % liste.length], tohum);
            });
        });

        // DarkOrbit nebulası: yıldız türüne göre; yoksa HDRI kalır.
        this.nebula = null;
        if (this.hdri) this.arkaPlan(this.hdri);
        doDoku(`arkaplan/${w.star.kind}.webp`).then(tex => {
            if (!tex || this.tohum !== tohum) return;
            this.nebula = tex;
            this.arka.background = tex;
            this.arka.backgroundIntensity = 0.74;
        });
    }

    /** DarkOrbit'in boyanmış gezegeni: sprite, disk oranına göre büyütülür. */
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
        k.sprite = s;
        k.isikAci = secim.aci;
    }

    /** Oyuncunun modeli prosedürel küre ve halkanın yerine geçer; ışık aynı kalır. */
    private modeleGec(k: GezegenKaydi, m: THREE.Object3D, p: Planet, gunes: number): void {
        for (const ad of ['kure', 'halka']) {
            const eski = k.g.getObjectByName(ad);
            if (eski) sok(eski);
        }
        const yeni = sigdir(m.clone(true), p.radius);
        yeni.traverse(x => {
            const mesh = x as THREE.Mesh;
            if (!mesh.isMesh) return;
            const eski = (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material) as THREE.MeshStandardMaterial;
            mesh.material = gezegenMalzemesi(eski?.map ?? null, eski?.color?.getHex() ?? 0xffffff, kenarRengi(p.kind), gunes);
        });
        yeni.name = 'kure';
        k.g.add(yeni);
        k.mat = gezegenMalzemeleri(k.g);
    }

    guncelle(w: World, dt: number): void {
        if (this.tohum !== w.seed) this.kur(w);
        this.sonuk = w.degistirici.includes('oluYildiz');
        const s = w.star.pos;

        if (this.yildiz) {
            this.yildiz.position.set(s.x, 0, s.z).addScaledVector(GOK_ILERI, DERIN.YILDIZ);
            const kure = this.yildiz.getObjectByName('kure') as THREE.Mesh | undefined;
            if (kure) {
                kure.rotation.y += dt * 0.01;
                const u = (kure.material as THREE.ShaderMaterial | undefined)?.uniforms;
                if (u?.zaman) u.zaman.value = w.t;   // kaynayan yüzey
            }
            this.yildiz.traverse(x => { if (x.name === 'disk') x.rotation.z += dt * 0.06; });
        }

        for (const p of w.planets) {
            const k = this.gezegenler.get(p.id);
            if (!k) continue;
            k.g.position.set(p.pos.x, 0, p.pos.z).addScaledVector(GOK_ILERI, k.derin);
            if (k.sprite) {
                // Görseldeki ışık açısı (y aşağı) ekranda yıldız yönüne (y yukarı = -z) döner.
                k.sprite.material.rotation = Math.atan2(-(s.z - p.pos.z), s.x - p.pos.x) + (k.isikAci ?? 0);
                continue;
            }
            const kure = k.g.getObjectByName('kure');
            if (kure) kure.rotation.y += dt * 0.012;
            // Güneş yönü GERÇEK konumlardan: derinlik kademesi ışığı çarpıtmasın.
            this.gunesYonu.set(s.x - p.pos.x, 0, s.z - p.pos.z).normalize();
            for (const m of k.mat) {
                m.uniforms.sunDir.value.copy(this.gunesYonu);
                if (m.uniforms.zaman) m.uniforms.zaman.value = w.t;   // bulutlar akar
            }
        }
    }

    /**
     * Arka plan + gök. Çağıran önce temizler, sonra derinliği temizleyip oyun
     * düzlemini çizer. Gök kamerası ana kameranın odaktaki görüş alanının
     * 1/PARALAKS katını kapsar — bu yüzden zoom'la birlikte büyür.
     */
    ciz(r: THREE.WebGLRenderer, ana: THREE.PerspectiveCamera, odak: THREE.Vector3): void {
        const n = this.nebula;
        if (n) {
            const img = n.image as { width: number; height: number };
            const oran = ana.aspect / (img.width / img.height);
            const fx = Math.min(1, oran) * NEBULA_GORUNEN;
            const fy = Math.min(1, 1 / oran) * NEBULA_GORUNEN;
            const px = THREE.MathUtils.clamp(odak.x / B.SISTEM_YARICAPI, -1, 1) * NEBULA_KAYMA;
            const pz = THREE.MathUtils.clamp(odak.z / B.SISTEM_YARICAPI, -1, 1) * NEBULA_KAYMA;
            n.repeat.set(fx, fy);
            // Doku v'si yukarı doğru artar; kuzeye (−z) uçunca görselin üstü görünür.
            n.offset.set((1 - fx) / 2 * (1 + px), (1 - fy) / 2 * (1 - pz));
        }
        r.render(this.arka, ana);

        this.odakYer.set(odak.x, 0, odak.z);
        const d = ana.position.distanceTo(this.odakYer);
        const yY = (d * Math.tan(THREE.MathUtils.degToRad(ana.fov / 2))) / PARALAKS;
        const yX = yY * ana.aspect;
        const k = this.kamera;
        k.left = -yX; k.right = yX; k.top = yY; k.bottom = -yY;
        k.updateProjectionMatrix();
        k.position.copy(this.odakYer).addScaledVector(GOK_ILERI, -KAMERA_UZAKLIK);
        k.lookAt(this.odakYer);
        k.layers.mask = ana.layers.mask;   // L ile gizlenen yörünge çizgileri
        r.render(this.sahne, k);
        if (this.sonuk) r.render(this.perde, this.perdeKamera);
    }
}
