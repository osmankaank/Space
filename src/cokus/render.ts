// Dünya durumunu sahneye çizer. Sim'i hiç değiştirmez, sadece okur.

import * as THREE from 'three';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { modelLibrary } from '../rendering/ModelLibrary';
import type { EffectsManager } from '../rendering/EffectsManager';
import { ShipFactory } from '../rendering/ShipFactory';
import { MODEL_PATHS } from '../constants/models';
import { B } from '../../shared/sim/balance';
import { arketip } from '../../shared/sim/archetypes';
import { cizgi, orbitRing } from './bodies';
import { menzilUzakligi } from '../../shared/sim/combat';
import { GokKatmani } from './gok';
import { DOKU, DO_GEMI, DoEfektler, doModel, npcModeli } from './do';
import type { Hit, ShotKind, World } from '../../shared/sim/types';

const shipFactory = ShipFactory.getInstance();

/** Ölü Yıldız feneri odağın bu kadar üstünde (§13.2). */
const FENER_Y = 250;

/** Sistem görselini belirleyen her şey: tohum ve değiştiriciler (Ölü Yıldız, kayalar). */
const sistemAnahtari = (w: World) => `${w.seed}|${w.degistirici.join()}`;

// Modellerin ham boyutları birbirinden bağımsız (titan 12 br, phoenix 158 br).
// Sabit çarpan yerine hepsini dünya ölçeğine oturtuyoruz — asset değişse de tutar.
// Avcı mevcut oyundaki ölçeğinde (phoenix.glb ham boyu ≈158 br) — hiç
// ölçeklenmiyor. Diğer her şey ona göre büyütüldü, tersi değil.
const BOY = {
    YATAK: 300,   // yağma gövde yarıçapının (175) etrafında
    KAPI: 700,    // Kapı yarıçapının (800) içinde
    KONTEYNER: 34,
};

/** mothership_1.glb: motorlar +Z'de, yani pruva -Z. Sim'de +Z ileri. */
const KOVAN_YON = Math.PI;
/** Modelin kutu merkezi yerelde y=-42; güverte su hattına insin. */
const KOVAN_Y = 24;

const HDRI = '/assets/hdri/pvp_sector.hdr';

// ponytail: 20 Hz anlık görüntü → 60 fps çizim, üstel yumuşatma ile.
// Tek satır, tık-hareket hızlarında yeterli. Gerçek enterpolasyon tamponu
// (iki snapshot arası zaman lerp'i) daha hızlı birimler gerekince gelir.
const SMOOTH = 0.28;

/**
 * Motor alevi. Eskisi EffectsManager'ın dünya uzayındaki 25 noktalı çizgisiydi;
 * gemiden kopuk uzun bir ip gibi görünüyordu. Bu, gemiye çocuk olarak bağlı,
 * egzozun tam ucunda duran, hıza göre uzayıp kısalan katmanlı bir alev.
 */
export function engineFlame(len: number, radius: number, color: number, core: number, agir = false): THREE.Group {
    const g = new THREE.Group();
    // Ağır varyant (Kovan): dört katman + ağızda parlama. Avcının ince
    // iğnesinden farklı, kısa ve kütleli bir kapital gemi koru gibi durur.
    const kat = agir
        ? [
            { r: radius * 1.18, l: len, c: color, o: 0.14 },
            { r: radius * 0.82, l: len * 0.70, c: color, o: 0.26 },
            { r: radius * 0.52, l: len * 0.44, c: color, o: 0.44 },
            { r: radius * 0.27, l: len * 0.24, c: core, o: 0.95 },
        ]
        : [
            { r: radius, l: len, c: color, o: 0.28 },
            { r: radius * 0.62, l: len * 0.72, c: color, o: 0.4 },
            { r: radius * 0.34, l: len * 0.45, c: core, o: 0.9 },
        ];
    for (const k of kat) {
        const cone = new THREE.Mesh(
            new THREE.ConeGeometry(k.r, k.l, 14, 1, true),
            new THREE.MeshBasicMaterial({
                color: k.c, transparent: true, opacity: k.o, toneMapped: false,
                blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
            })
        );
        // Koni ucu geriye baksın (yerel -Z).
        cone.rotation.x = -Math.PI / 2;
        cone.position.z = -k.l / 2;
        g.add(cone);
    }

    if (agir) {
        // Nozul ağzındaki kor — her açıdan okunsun diye küre.
        const agiz = new THREE.Mesh(
            new THREE.SphereGeometry(radius * 0.72, 12, 10),
            new THREE.MeshBasicMaterial({
                color: core, transparent: true, opacity: 0.55, toneMapped: false,
                blending: THREE.AdditiveBlending, depthWrite: false,
            })
        );
        agiz.position.z = -radius * 0.15;
        g.add(agiz);
    }
    return g;
}

/**
 * GLB'nin kendi malzemesi koyu ve ince; 45°'den bakınca avcı boşlukta kayboluyor.
 * Gövdeye hafif bir emissive renk basıyoruz — kendi gemin yeşil, mürettebat mavi.
 */
export function tint(g: THREE.Group, color: number, strength: number): THREE.Group {
    g.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
        if (!m || !('emissive' in m)) return;
        const clone = m.clone();
        clone.emissive = new THREE.Color(color);
        clone.emissiveIntensity = strength;
        (o as THREE.Mesh).material = clone;
    });
    return g;
}

/**
 * Bir kor mesh'indeki N ayrı motorun gerçek merkezleri. Sınır kutusunu eşit
 * bölmek yanlıştı: nozul aralığı eşit değil, o yüzden ortadaki hariç hepsi
 * kayıyordu. Köşe noktaları x'e göre sıralanıp en büyük N-1 boşluktan
 * bölünüyor; her kümenin ağırlık merkezi bir motor.
 */
function engineCenters(kor: THREE.Mesh, yerel: THREE.Matrix4, adet: number): THREE.Vector3[] {
    const attr = kor.geometry.attributes.position;
    const m = new THREE.Matrix4().multiplyMatrices(yerel, kor.matrixWorld);
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < attr.count; i++) {
        pts.push(new THREE.Vector3().fromBufferAttribute(attr, i).applyMatrix4(m));
    }
    if (pts.length < adet) return [];
    pts.sort((a, b) => a.x - b.x);

    const bosluklar = [];
    for (let i = 1; i < pts.length; i++) bosluklar.push({ i, d: pts[i].x - pts[i - 1].x });
    bosluklar.sort((a, b) => b.d - a.d);
    const kesikler = bosluklar.slice(0, adet - 1).map(g => g.i).sort((a, b) => a - b);

    const merkezler: THREE.Vector3[] = [];
    let bas = 0;
    for (const kes of [...kesikler, pts.length]) {
        const grup = pts.slice(bas, kes);
        bas = kes;
        if (!grup.length) continue;
        const c = new THREE.Vector3();
        for (const p of grup) c.add(p);
        merkezler.push(c.divideScalar(grup.length));
    }
    return merkezler;
}

/**
 * GLB'de ışık/cam/glow adlı malzemelerin emissive'i boş geliyor; öylece
 * bırakılırsa gemi ölü görünüyor. Adına bakıp kendi rengiyle yakıyoruz.
 * (Malzemeler klonlanıyor — önbellekteki asıl modeli bozmasın.)
 */
function lightUpMaterials(root: THREE.Group): void {
    // Fazlası gövdede beyaz leke yapıyor; yalnızca motor korları parlak.
    const kuvvet: [RegExp, number][] = [
        [/mainengineglow/i, 2.4],
        [/revengineglow/i, 1.2],
        [/glow/i, 1.5],
        [/window/i, 0.55],
        [/light/i, 0.6],
    ];
    root.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        const yeni = list.map((m) => {
            const std = m as THREE.MeshStandardMaterial;
            if (!std || !('emissive' in std)) return m;
            const hit = kuvvet.find(([re]) => re.test(std.name || ''));
            if (!hit) return m;
            const c = std.clone();
            c.emissive = new THREE.Color(std.color.getHex());
            c.emissiveIntensity = hit[1];
            c.toneMapped = hit[1] > 2;
            return c;
        });
        mesh.material = Array.isArray(mesh.material) ? yeni : yeni[0];
    });
}

/** Yakıt bulutu: katı gövde yerine additive küre yığını (§8 sensör körlüğü). */
function gasCloud(radius: number, color: number): THREE.Group {
    const g = new THREE.Group();
    let seed = 7;
    const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    for (let i = 0; i < 14; i++) {
        const r = radius * (0.35 + rnd() * 0.5);
        const m = new THREE.Mesh(
            new THREE.SphereGeometry(r, 10, 8),
            new THREE.MeshBasicMaterial({
                color, transparent: true, opacity: 0.16, toneMapped: false,
                blending: THREE.AdditiveBlending, depthWrite: false,
            })
        );
        const a = rnd() * Math.PI * 2;
        const d = rnd() * radius * 0.7;
        m.position.set(Math.cos(a) * d, (rnd() - 0.5) * radius * 0.4, Math.sin(a) * d);
        g.add(m);
    }
    return g;
}

/**
 * Enkaz Tarlası kayası (§13.2): köşeli, koyu — yatak asteroitleriyle (DarkOrbit
 * modeli) karışmasın. Köşe kayması konumdan türetilir: ikosahedronun her yüzü
 * kendi köşe kopyalarını taşıdığı için rastgele kaydırma yüzeyi yırtıyordu.
 */
function kayaGeometrisi(tohum: number): THREE.BufferGeometry {
    const g = new THREE.IcosahedronGeometry(1, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const h = Math.sin(x * 12.99 + y * 78.23 + z * 37.72 + tohum * 4.1) * 43758.55;
        const d = 0.72 + 0.5 * (h - Math.floor(h));
        p.setXYZ(i, x * d, y * d * 0.8, z * d);
    }
    g.computeVertexNormals();
    return g;
}

/** Arketip görseli → DarkOrbit modeli. Yoksa aşağıdaki eski görsellere düşer. */
const DO_YATAK: Record<string, string> = {
    maden: DO_GEMI.maden, istasyon: DO_GEMI.istasyon, batik: DO_GEMI.batik,
    enkaz: DO_GEMI.enkaz, derin: DO_GEMI.derin,
};

/** Arketipin gövde görseli: elimizdeki modeller + renk/ölçek/eğim ile ayrışır. */
function bedBody(kind: string, boy: number): THREE.Group {
    const a = arketip(kind);
    const doYol = doModel(DO_YATAK[a.gorsel] ?? DO_YATAK.maden);
    if (a.gorsel !== 'bulut' && doYol) {
        return fitTo(modelLibrary.createModelContainer({ path: doYol }, () => box(90, 40, 90, 0xa08060)), boy);
    }
    switch (a.gorsel) {
        case 'bulut':
            return gasCloud(boy * 0.9, a.renk);
        case 'batik': {
            const g = fitTo(modelLibrary.createModelContainer(
                { path: MODEL_PATHS.ships.titan }, () => box(60, 30, 120, 0x4a5464)), boy);
            g.rotation.set(0.4, 1.1, 0.25);   // batık: eğik yatıyor
            return tint(g, 0x14202c, 0.25);
        }
        case 'enkaz': {
            const g = fitTo(modelLibrary.createModelContainer(
                { path: MODEL_PATHS.ships.spectre }, () => box(60, 24, 100, 0x5a4046)), boy);
            g.rotation.set(-0.55, 2.2, 0.7);
            return tint(g, 0x2a1418, 0.3);
        }
        case 'istasyon': {
            const g = fitTo(modelLibrary.createModelContainer(
                { path: MODEL_PATHS.structures.base }, () => box(90, 40, 90, 0x6a5a80)), boy);
            return tint(g, 0x2a1840, 0.25);
        }
        case 'derin': {
            const g = fitTo(modelLibrary.createModelContainer(
                { path: MODEL_PATHS.structures.base }, () => box(90, 40, 90, 0x8a6060)), boy);
            return tint(g, 0x3a1414, 0.3);
        }
        default: {
            return fitTo(modelLibrary.createModelContainer(
                { path: MODEL_PATHS.structures.base }, () => box(90, 40, 90, 0xa08060)), boy);
        }
    }
}

export function box(w: number, h: number, d: number, color: number): THREE.Group {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshStandardMaterial({ color, metalness: 0.7, roughness: 0.4 })
    ));
    return g;
}

/** Modeli en uzun kenarı `target` olacak şekilde ölçekler. */
export function fitTo(g: THREE.Group, target: number): THREE.Group {
    const size = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3());
    const longest = Math.max(size.x, size.y, size.z);
    if (longest > 1e-3) g.scale.setScalar(target / longest);
    return g;
}

/** İki açı arasındaki en kısa fark. */
function angleDiff(from: number, to: number): number {
    let d = (to - from) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
}

export function ring(r: number, thickness: number, color: number, opacity = 0.55): THREE.Mesh {
    const m = new THREE.Mesh(
        new THREE.RingGeometry(r - thickness, r, 96),
        // toneMapped:false — halkalar arayüz öğesi, ACES onları soldurmasın.
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })
    );
    m.rotation.x = -Math.PI / 2;
    return m;
}

/**
 * Cephane renkleri (§7): x1 yeşil, x2 mavi, x3 mor, x4 turuncu-sarı. Hangi
 * cephaneyle vurduğun ekrandan okunur. hud.ts'teki CEPHANE_CSS aynı sıra.
 */
export const CEPHANE_RENK = [0x5dff7a, 0x4aa8ff, 0xc36bff, 0xffb13d];

function mermiRengi(faction: string, kind: ShotKind, ammo: number): number {
    if (kind === 'roket') return 0xffe0a0;
    if (kind === 'taret') return faction === 'crew' ? 0x8fe6ff : 0xff7a5a;
    // Mürettebat lazeri cephaneyle renklenir; rakip kırmızı, dron pembe-kırmızı
    // (x4'ün turuncusuyla karışmasın).
    if (faction === 'crew') return CEPHANE_RENK[Math.max(0, Math.min(3, ammo - 1))];
    return faction === 'rival' ? 0xff3b3b : 0xff4f8a;
}

/** Işın boyu (en, boy) — lazer ince ve uzun, roket kalın, taret iri bir top. */
const MERMI_BOY: Record<ShotKind, [number, number]> = {
    lazer: [10, 62],
    roket: [16, 44],
    taret: [34, 60],
};

const isinDokulari = new Map<number, THREE.Texture>();
/**
 * DarkOrbit lazeri: beyaz sıcak çekirdek, renkli parıltı; baş parlak, kuyruk
 * sönük. Silindir yerine yere yatık düz bir kart — üstten bakan kamerada
 * gerçek bir ışık çizgisi gibi okunuyor, silindir ise gri bir çubuk gibiydi.
 */
export function isinDokusu(renk: number): THREE.Texture {
    let t = isinDokulari.get(renk);
    if (t) return t;
    const W = 32, H = 128;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const g = cv.getContext('2d')!;
    const img = g.createImageData(W, H);
    const c = new THREE.Color(renk);
    for (let y = 0; y < H; y++) {
        // v: 0 kuyruk → 1 baş. Kuyruk uzun söner, baş yuvarlak biter.
        const v = 1 - y / (H - 1);
        const boy = Math.pow(v, 1.4) * Math.min(1, (1 - v) / 0.08);
        for (let x = 0; x < W; x++) {
            const u = (x + 0.5) / W * 2 - 1;
            const cekirdek = Math.exp(-(u * u) / 0.012);
            const parilti = Math.exp(-(u * u) / 0.16);
            const a = Math.min(1, cekirdek + parilti * 0.75) * boy;
            const i = (y * W + x) * 4;
            img.data[i] = Math.round(255 * (c.r + (1 - c.r) * cekirdek));
            img.data[i + 1] = Math.round(255 * (c.g + (1 - c.g) * cekirdek));
            img.data[i + 2] = Math.round(255 * (c.b + (1 - c.b) * cekirdek));
            img.data[i + 3] = Math.round(255 * a);
        }
    }
    g.putImageData(img, 0, 0);
    t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    isinDokulari.set(renk, t);
    return t;
}

const isinGeo = new Map<ShotKind, THREE.BufferGeometry>();
function isinGeometrisi(kind: ShotKind): THREE.BufferGeometry {
    let geo = isinGeo.get(kind);
    if (!geo) {
        const [en, boy] = MERMI_BOY[kind];
        geo = new THREE.PlaneGeometry(en, boy);
        // Kartı yere yatır, başı +Z'ye bakar: rotation.y ile uçuş yönüne döner.
        geo.rotateX(Math.PI / 2);
        isinGeo.set(kind, geo);
    }
    return geo;
}

/**
 * DarkOrbit'in lazer sprite'ları (graphics/lasers). x1 yeşil, x2 mavi, x3 mor
 * (türetilmiş), x4 turuncu RSB; düşman klasik kırmızı; taret plazma, roket
 * rocket1. Dosya yoksa null → prosedürel ışın.
 */
function doIsin(faction: string, kind: ShotKind, ammo: number): THREE.Texture | null {
    if (kind === 'roket') return DOKU['sprite/rocket1'];
    if (kind === 'taret') return DOKU['sprite/laser6'];
    if (faction !== 'crew') return DOKU['sprite/laser0'];
    return DOKU[['sprite/laser2', 'sprite/laser1', 'sprite/laser_mor', 'sprite/laser5'][Math.max(0, Math.min(3, ammo - 1))]];
}

const doIsinGeo = new Map<string, THREE.BufferGeometry>();
/** DO sprite'ı boyuna yatık (U ekseni), başı solda: kartı U boyunca uzat, başı +Z'ye çevir. */
function doIsinGeometrisi(kind: ShotKind, tex: THREE.Texture): THREE.BufferGeometry {
    const img = tex.image as { width: number; height: number };
    const boy = MERMI_BOY[kind][1];
    const anahtar = `${kind}:${img.width}x${img.height}`;
    let geo = doIsinGeo.get(anahtar);
    if (!geo) {
        geo = new THREE.PlaneGeometry(boy, boy * img.height / img.width);
        geo.rotateX(-Math.PI / 2);
        geo.rotateY(Math.PI / 2);
        doIsinGeo.set(anahtar, geo);
    }
    return geo;
}

/** İstemci tarafı mermi: 20 Hz snapshot arasında 60 fps akması için. */
interface Isin {
    mesh: THREE.Mesh;
    x: number;
    z: number;
    /** Hedefe vardı: sunucu silene kadar gizli bekler (hedefin içinden geçmesin). */
    vardi: boolean;
}

export class CokusRenderer {
    private scene: THREE.Scene;

    private ship!: THREE.Group;
    private shipModel!: THREE.Group;
    private postMarks = new Map<string, THREE.Mesh>();
    private breachMarks = new Map<string, THREE.Group>();
    private bayRing!: THREE.Mesh;

    private fighters = new Map<string, THREE.Group>();
    private beds = new Map<string, THREE.Group>();
    private bedFill = new Map<string, THREE.Mesh>();
    private bedDanger = new Map<string, THREE.Mesh>();
    private cans = new Map<string, THREE.Group>();
    private shots = new Map<string, Isin>();
    /** Yıldız ve gezegenler — ayrı çizim geçişi, gemilerin altında (gok.ts). */
    readonly gok = new GokKatmani();

    /** Yatak yörünge çizgileri (oyun düzleminde — yatak düzlemde döner). */
    private bedOrbits = new Map<string, THREE.Mesh>();
    /** Kurulu sistem (tohum + değiştiriciler); değişince sistem yeniden kurulur. */
    private kuruluAnahtar: string | null = null;
    /** Ölü Yıldız'da odağı izleyen fener (§13.2); yoksa null. */
    private fener: THREE.PointLight | null = null;
    /** Sisteme ait sahne nesneleri — yeniden kurarken hepsi sökülür. */
    private sistemNesneleri: THREE.Object3D[] = [];

    private front!: THREE.Mesh;
    private frontLine!: THREE.Mesh;
    /** Çöküş çizgisinin son kurulduğu yarıçap ve kalınlık. */
    private frontR = 0;
    private frontK = 0;
    /** Kamera-odak uzaklığı (ciz'de güncellenir): çizgi kalınlığı zoom'dan bağımsız kalsın. */
    private kamUzak = 256;
    private gate!: THREE.Group;
    private gateRing!: THREE.Mesh;

    /** Yumuşatılmış konumlar — kamera da bunu takip eder. */
    private smooth = new Map<string, THREE.Vector3>();
    /**
     * Kovan yönü de yumuşatılır. Ham 20 Hz yönü doğrudan çizmek, gemi dönerken
     * gövdede ve posta kenetli avcıda (dolayısıyla kamerada ve uçan yazılarda)
     * gözle görülür bir titreşim yapıyordu.
     */
    private shipHeading: number | null = null;

    /** Kovan'ın motor alevleri — modeldeki gerçek egzoz konumlarından. */
    private kovanAlevleri: THREE.Group[] = [];
    private rivalShip: THREE.Group | null = null;
    private rivalHeading: number | null = null;
    private droneMeshes = new Map<string, THREE.Group>();
    private lockRing!: THREE.Mesh;
    /** Kilit halkasının ters dönen ikinci katmanı — saldırı açıkken hızlanır. */
    private lockRing2!: THREE.Mesh;
    /** Kendi silah menzilin: kavgayı bu çemberin kıyısında verirsin. */
    private rangeRing!: THREE.Mesh;
    private fx: EffectsManager;
    /** DarkOrbit efektleri (kalkan kubbesi, gövde sıçraması, patlama). */
    private doFx!: DoEfektler;
    /** Ölüm patlamasını bir kez oynatmak için önceki kare durumu. */
    private wasDead = new Set<string>();
    /** Yatış açısı için önceki karenin burun yönü. */
    private lastHeading = new Map<string, number>();
    private beam!: THREE.Line;

    constructor(scene: THREE.Scene, fx: EffectsManager) {
        this.scene = scene;
        this.fx = fx;
        this.doFx = new DoEfektler(scene);
    }

    /** Patlama: DarkOrbit atlası, yoksa eski efekt. */
    private patlat(x: number, z: number, boy: number): void {
        if (!this.doFx.patlama(x, z, boy * 75)) this.fx.createExplosion({ x, y: 12, z }, boy);
    }

    /**
     * Sunucu vuruşu: kalkan varsa gemiye takılı kalkan kubbesi (vurulan yöne
     * bakar), yoksa gövde sıçraması. Iska görsel üretmez.
     */
    vurus(w: World, h: Hit): void {
        if (h.iska) return;
        const g = this.fighters.get(h.hedef) ?? this.droneMeshes.get(h.hedef);
        const k = w.fighters[h.kaynak]?.pos ?? w.drones.find(d => d.id === h.kaynak)?.pos
            ?? (h.kaynak === 'ship' ? w.ship.pos : h.kaynak === 'rivalship' ? w.rival?.ship.pos : null);
        const yon = k ? Math.atan2(k.x - h.x, k.z - h.z) : 0;
        if (h.kalkan && g && this.doFx.kalkan(g, yon, 28)) return;
        const kovan = h.hedef === 'ship' || h.hedef === 'rivalship';
        // Sprite açısı ekranda: +x sağ, yukarı -z.
        if (this.doFx.govde(h.x, h.z, Math.atan2(-(k ? k.z - h.z : 1), k ? k.x - h.x : 0), kovan ? 90 : 46)) return;
        const p = { x: h.x, y: 14, z: h.z };
        if (h.kalkan) this.fx.createShieldHit(p, 'earth');
        else this.fx.createHitSpark(p);
    }

    init(): void {
        // Arka plan gök katmanında çiziliyor. Sahnenin kendi Color arka planı
        // kalırsa three.js her render'da ekranı zorla temizler ve gök silinir.
        this.scene.background = null;
        this.loadSky();

        // Yağma huzmesi: avcıdan yatağa, "orada duruyorum" görsel geri bildirimi.
        this.beam = new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
            new THREE.LineBasicMaterial({ color: 0xffc857, transparent: true, opacity: 0.8, toneMapped: false })
        );
        this.beam.visible = false;
        this.scene.add(this.beam);

        // Kilitli hedef halkası — iki katman, ters yönde döner (DarkOrbit hedef
        // çerçevesinin hissi). Beyaz = seçili, kırmızı = ateş ediyorsun.
        this.lockRing = ring(58, 6, 0xffffff, 0.9);
        this.lockRing2 = ring(78, 3, 0xffffff, 0.45);
        for (const r of [this.lockRing, this.lockRing2]) {
            r.visible = false;
            (r.material as THREE.MeshBasicMaterial).depthTest = false;
            r.renderOrder = 7;
            this.scene.add(r);
        }

        // Menzil çemberi: yalnız hedef kilitliyken görünür, yoksa ekranı doldurur.
        this.rangeRing = cizgi(ring(B.AVCI_MENZIL, 4, 0x6fd3ff, 0.16));
        this.rangeRing.visible = false;
        (this.rangeRing.material as THREE.MeshBasicMaterial).depthTest = false;
        this.rangeRing.renderOrder = 6;
        this.scene.add(this.rangeRing);

        // --- Kovan ---
        this.ship = new THREE.Group();
        this.shipModel = modelLibrary.createModelContainer(
            { path: MODEL_PATHS.motherships.mothership_1 },
            () => box(B.KOVAN_ENI, 150, B.KOVAN_BOYU, 0x515c6d)
        );
        this.shipModel.rotation.y = KOVAN_YON;
        this.shipModel.position.y = KOVAN_Y;
        lightUpMaterials(this.shipModel);
        this.ship.add(this.shipModel);
        this.attachMothershipFlames();

        // Ambar ağzı halkası kıçta; konumu her karede gövde yönüne göre kurulur.
        this.bayRing = cizgi(ring(B.AMBAR_AGZI_YARICAP, 5, 0x35d6a0, 0.4));
        this.bayRing.position.y = 2;
        this.ship.add(this.bayRing);
        this.scene.add(this.ship);

        // --- Çöküş cephesi: dışarısı ölüm — cephenin dışı boyanır (oyuncu isteği).
        // İç yarıçap 1, dış 40: ölçek = cephe yarıçapı olunca iç kenar cephede,
        // dış kenar en dar kademede bile ekranın çok dışında kalır.
        this.front = new THREE.Mesh(
            new THREE.RingGeometry(1, 40, 256, 1),
            new THREE.MeshBasicMaterial({
                color: 0x8a2be2, transparent: true, opacity: 0.3,
                side: THREE.DoubleSide, depthWrite: false, toneMapped: false,
            })
        );
        this.front.rotation.x = -Math.PI / 2;
        this.front.renderOrder = 1;
        this.scene.add(this.front);
        // Çizgi her karede ekranda ~7 px kalacak kalınlıkta yeniden kurulur (updateFront).
        this.frontLine = ring(1, 0.5, 0xc06bff, 0.9);
        this.frontLine.renderOrder = 2;
        this.scene.add(this.frontLine);

        // --- Kapı ---
        this.gate = new THREE.Group();
        // DarkOrbit jumpgate'i dik bir halka: yere yatır.
        const doKapi = doModel(DO_GEMI.kapi);
        const portal = modelLibrary.createModelContainer(
            { path: doKapi ?? MODEL_PATHS.structures.portal },
            () => box(60, 60, 12, 0x66ccff)
        );
        fitTo(portal, BOY.KAPI);
        if (doKapi) portal.rotation.x = Math.PI / 2;
        this.gate.add(portal);
        this.gateRing = cizgi(ring(B.KAPI_YARICAPI, 14, 0x4fc3f7, 0.5));
        this.gate.add(this.gateRing);
        this.gate.visible = false;
        this.scene.add(this.gate);
    }

    /**
     * Kovan'ın 5 motor alevi. Konumlar tahmin edilmiyor: modeldeki
     * `MainEngineGlow` malzemeli mesh'in sınır kutusu ölçülüp egzoz sırası
     * boyunca eşit aralıkla yerleştiriliyor — model değişse de yerinde kalır.
     */
    private attachMothershipFlames(): void {
        let kor: THREE.Mesh | null = null;
        this.shipModel.traverse((o) => {
            const m = o as THREE.Mesh;
            if (!m.isMesh) return;
            const adlar = (Array.isArray(m.material) ? m.material : [m.material]).map(x => x?.name ?? '');
            if (adlar.some(n => /mainengineglow/i.test(n))) kor = m;
        });
        if (!kor) return;

        this.shipModel.updateWorldMatrix(true, true);
        const yerel = new THREE.Matrix4().copy(this.shipModel.matrixWorld).invert();
        const merkezler = engineCenters(kor, yerel, 5);

        for (const m of merkezler) {
            const alev = engineFlame(78, 15, 0x4fc3f7, 0xdff4ff, true);
            // Model 180° dönük: egzoz modelin +Z'sinde, alev de oraya baksın.
            alev.rotation.y = Math.PI;
            alev.position.set(m.x, m.y, m.z + 4);
            this.shipModel.add(alev);
            this.kovanAlevleri.push(alev);
        }
    }

    /** HDRI: metal yansıması oyun sahnesinde, arka plan gök katmanının en dibinde. */
    private loadSky(): void {
        new RGBELoader().load(HDRI, (tex) => {
            tex.mapping = THREE.EquirectangularReflectionMapping;
            this.scene.environment = tex;
            this.gok.arkaPlan(tex);
        }, undefined, () => { /* yıldız tozu yeter */ });
    }

    /**
     * Üç geçiş: arka plan + gök (gezegenler, yıldız), sonra derinlik temizlenip
     * oyun düzlemi. Gezegen ne kadar büyük olursa olsun gemilerin önüne geçmez.
     */
    ciz(r: THREE.WebGLRenderer, kamera: THREE.PerspectiveCamera, odak: THREE.Vector3): void {
        this.kamUzak = kamera.position.distanceTo(odak);
        this.fener?.position.set(odak.x, FENER_Y, odak.z);
        r.autoClear = false;
        r.clear();
        this.gok.ciz(r, kamera, odak);
        r.clearDepth();
        r.render(this.scene, kamera);
    }

    /**
     * Yıldız sistemi ilk anlık görüntüde bir kez kurulur: yıldız, gezegenler,
     * halkalar ve yörünge çizgileri. Konumlar her karede sim'den gelir.
     */
    private buildSystem(w: World): void {
        // Yeni sefer = yeni sistem. Eski yıldız, gezegenler, yörünge çizgileri
        // ve yatak gövdeleri sökülmezse sim başka bir sistemi koşarken ekranda
        // eskisi kalıyor — yıldızın yeri ve boyu bile tutmuyor.
        for (const o of this.sistemNesneleri) {
            o.parent?.remove(o);
            o.traverse(x => {
                const m = x as THREE.Mesh;
                if (m.geometry) m.geometry.dispose();
                const mat = m.material;
                if (Array.isArray(mat)) mat.forEach(v => v.dispose());
                else if (mat) (mat as THREE.Material).dispose();
            });
        }
        this.sistemNesneleri = [];
        this.bedOrbits.clear();
        for (const g of this.beds.values()) this.scene.remove(g);
        this.beds.clear();
        // Yatak kimlikleri her seferde bed1… diye yeniden başlar: eski
        // yumuşatma kalırsa yeni yatak eski yerinden kayarak gelir.
        for (const k of [...this.smooth.keys()]) if (k.startsWith('bbed')) this.smooth.delete(k);
        this.bedFill.clear();
        this.bedDanger.clear();
        this.kuruluAnahtar = sistemAnahtari(w);

        // Yıldızın kendisi gök katmanında; burada yalnızca oyun düzlemine ait
        // olanlar: ışık ve ısı bölgesinin sınırı.
        const karaDelik = w.star.kind === 'karadelik';
        const uyari = new THREE.Mesh(
            new THREE.RingGeometry(w.star.heatRadius - 22, w.star.heatRadius, 160),
            new THREE.MeshBasicMaterial({
                color: karaDelik ? 0xc06bff : 0xff5d6c, transparent: true, opacity: 0.4,
                side: THREE.DoubleSide, depthWrite: false, toneMapped: false,
            }),
        );
        uyari.rotation.x = -Math.PI / 2;
        uyari.position.set(w.star.pos.x, 2, w.star.pos.z);
        this.ekle(cizgi(uyari));

        // --- Işık takımı ---
        //
        // Tek ışıkla iki şey aynı anda olmuyor, o yüzden üçe ayrıldı:
        //
        // 1) OKUNABİLİRLİK TABANI: DarkOrbit gibi her yerde renkler ve detaylar
        //    seçilsin. Toplam şiddeti mevcut oyunun ışık takımıyla aynı düzeyde
        //    tutuldu — daha azı sahneyi kapkaranlık yapıyor.
        // 2) SİSTEM IŞIĞI (decay 0): yıldız yönünden gelen anahtar ışık. Sistem
        //    boyunca eşit; gemilerdeki ve gezegenlerdeki gölge yönü bundan.
        // 3) ÇEKİRDEK IŞIĞI (decay 2): fiziksel 1/d². Sadece yıldızın birkaç
        //    yarıçapı içinde anlamlı; yaklaşınca patlar, uzakta yok hükmünde.
        //
        // Işıklar oyun düzleminin ÜSTÜNDE durur: yıldızla aynı hizada
        // olduklarında yukarıdan bakan kamera hiçbir üst yüzeyin aydınlandığını
        // görmüyor ve sahne bomboş karanlık kalıyordu.
        //
        // Ölü Yıldız (§13.2): ortam ve sistem ışığı söner; kalan fener (odağın
        // üstünde, ciz() taşır), yıldızın çekirdek ışığı ve patlamalar.
        const olu = w.degistirici.includes('oluYildiz') ? 0.04 : 1;
        this.ekle(new THREE.AmbientLight(0xffffff, 1.55 * olu));

        const yariKure = new THREE.HemisphereLight(w.star.isik, 0x2a3346, 1.65 * olu);
        yariKure.position.set(0, 1000, 0);
        this.ekle(yariKure);

        for (const [renk, guc, x, y, z] of [
            [0x9fb4dc, 1.20, -1, 1.2, -0.7],   // dolgu
            [0xffffff, 0.85, 0, 0.6, -1.2],    // arkadan kenar ışığı
            [0x8899bb, 0.50, 0, -0.8, 0.3],    // alttan, karanlık gövde altları
        ] as const) {
            const l = new THREE.DirectionalLight(renk, guc * olu);
            l.position.set(x, y, z);
            this.ekle(l);
        }

        const light = new THREE.PointLight(w.star.isik, (2.4 + w.star.isikGuc * 0.2) * olu, B.SISTEM_YARICAPI * 2.6, 0);
        light.position.set(w.star.pos.x, B.SISTEM_YARICAPI * 0.22, w.star.pos.z);
        this.ekle(light);

        // Çekirdek ışığı (1/d²): yıldızın ÜSTÜNDEN uçarken gemiler patlar gibi
        // parlasın. Ölçek artık görsel yarıçaptan değil ısı bölgesinden — görsel
        // yarıçap gök katmanında büyüdü, ışığı onunla ölçmek sistemi yakıyordu.
        const r0 = w.star.heatRadius * 0.5;
        const cekirdek = new THREE.PointLight(w.star.kor, 140 * r0 * r0, r0 * 20, 2);
        cekirdek.position.set(w.star.pos.x, r0 * 1.3, w.star.pos.z);
        this.ekle(cekirdek);
        // Fener 1/d²: avcının çevresi aydınlık, ekran kenarı karanlık (avcı zoom'unda
        // görünen alan ±350 br; sabit ışık bütün ekranı aydınlatıp etkiyi yok ediyordu).
        this.fener = olu < 1 ? this.ekle(new THREE.PointLight(0xe8f0ff, 3 * FENER_Y * FENER_Y, 1600, 2)) : null;

        // Enkaz Tarlası kayaları — oyun düzleminde, katı (yalnız Kovan için).
        if (w.kayalar.length) {
            const geo = [0, 1, 2, 3].map(kayaGeometrisi);
            const mat = new THREE.MeshStandardMaterial({ color: 0x5d5650, roughness: 0.95, metalness: 0.05, flatShading: true });
            w.kayalar.forEach((k, i) => {
                const m = new THREE.Mesh(geo[i % geo.length], mat);
                m.scale.setScalar(k.r);
                m.rotation.set(i * 1.7, i * 2.3, i * 0.9);
                m.position.set(k.pos.x, 0, k.pos.z);
                this.ekle(m);
            });
        }

        for (const b of w.beds) {
            const halka = orbitRing(b.orbit.radius, arketip(b.kind).renk, 0.07);
            halka.position.y = -3;
            this.ekle(halka);
            this.bedOrbits.set(b.id, halka);
        }
    }

    /** Sisteme ait nesneyi sahneye ekler ve sökme listesine yazar. */
    private ekle<T extends THREE.Object3D>(o: T): T {
        this.scene.add(o);
        this.sistemNesneleri.push(o);
        return o;
    }

    private updateSystem(w: World, dt: number): void {
        this.gok.guncelle(w, dt);
        for (const b of w.beds) {
            const halka = this.bedOrbits.get(b.id);
            if (!halka) continue;
            const merkez = b.orbit.parent === 'star'
                ? w.star.pos
                : w.planets.find(p => p.id === b.orbit.parent)?.pos ?? w.star.pos;
            halka.position.x = merkez.x;
            halka.position.z = merkez.z;
            halka.visible = !b.lost;
        }
    }

    /**
     * Yumuşatılmış konumu İLERLETMEDEN okur. Kamera ve HUD bunu kullanmalı:
     * pos() ikinci kez çağrılırsa yumuşatma bir kare içinde iki adım atıyor ve
     * kamera gövdeden farklı hızda kayıyor — göze titreşim olarak çarpan buydu.
     */
    smoothed(key: string): THREE.Vector3 | null {
        return this.smooth.get(key) ?? null;
    }

    /** Yumuşatılmış dünya konumu (kamera için de kullanılır). */
    pos(key: string, x: number, z: number, snap = false): THREE.Vector3 {
        let p = this.smooth.get(key);
        if (!p) {
            p = new THREE.Vector3(x, 0, z);
            this.smooth.set(key, p);
            return p;
        }
        if (snap) { p.set(x, 0, z); return p; }
        p.x += (x - p.x) * SMOOTH;
        p.z += (z - p.z) * SMOOTH;
        return p;
    }

    update(w: World, myId: string, dt: number): void {
        if (this.kuruluAnahtar !== sistemAnahtari(w)) this.buildSystem(w);
        this.updateSystem(w, dt);
        this.updateShip(w, dt);
        this.updateRival(w, dt);
        this.updateDrones(w);
        this.updateLock(w, myId);
        this.updateFighters(w, myId, dt);
        this.updateBeds(w);
        this.updatePool(this.cans, w.containers, MODEL_PATHS.loot.bonus_box, () => box(14, 14, 14, 0xffc857));
        this.updateShots(w, dt);
        this.updateFront(w);
        this.updateGate(w);
        this.doFx.update(dt);
    }

    private updateShip(w: World, dt: number): void {
        const p = this.pos('ship', w.ship.pos.x, w.ship.pos.z);
        this.ship.position.copy(p);

        if (this.shipHeading === null) this.shipHeading = w.ship.heading;
        this.shipHeading += angleDiff(this.shipHeading, w.ship.heading) * Math.min(1, dt * 9);
        this.shipModel.rotation.y = this.shipHeading + KOVAN_YON;

        const c0 = Math.cos(this.shipHeading), s0 = Math.sin(this.shipHeading);
        const bo = B.AMBAR_AGZI_OFFSET;
        this.bayRing.position.x = bo.x * c0 + bo.z * s0;
        this.bayRing.position.z = -bo.x * s0 + bo.z * c0;

        // Alevler gaz oranıyla uzar; dururken sönük kalır.
        if (this.kovanAlevleri.length) {
            const hedef = w.ship.dest ? 0.45 + w.ship.thrust * 0.55 : 0.18;
            for (const a of this.kovanAlevleri) {
                a.scale.z += (hedef - a.scale.z) * Math.min(1, dt * 3);
                a.scale.x = a.scale.y = 0.7 + a.scale.z * 0.3;
            }
        }

        // Gövde yarıkları: kırmızı nabız + onarım halkası (§6.1).
        const gorulenYarik = new Set<string>();
        for (const y of w.ship.breaches) {
            gorulenYarik.add(y.id);
            let m = this.breachMarks.get(y.id);
            if (!m) {
                m = new THREE.Group();
                const kor = ring(34, 34, 0xff5d6c, 0.5);   // dolu daire
                kor.name = 'kor';
                m.add(kor);
                const iz = ring(44, 5, 0x35d6a0, 0.9);     // onarım ilerlemesi
                iz.name = 'iz';
                m.add(iz);
                for (const c of m.children) {
                    (c as THREE.Mesh).renderOrder = 6;
                    ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).depthTest = false;
                }
                m.position.y = 4;
                this.ship.add(m);
                this.breachMarks.set(y.id, m);
            }
            m.position.x = y.off.x * c0 + y.off.z * s0;
            m.position.z = -y.off.x * s0 + y.off.z * c0;

            const kor = m.getObjectByName('kor') as THREE.Mesh;
            (kor.material as THREE.MeshBasicMaterial).opacity = 0.32 + Math.sin(w.t * 7) * 0.16;
            const iz = m.getObjectByName('iz') as THREE.Mesh;
            iz.visible = y.seal > 0.01;
            iz.scale.setScalar(0.55 + y.seal * 0.6);
        }
        for (const [id, m] of this.breachMarks) {
            if (gorulenYarik.has(id)) continue;
            this.ship.remove(m);
            this.breachMarks.delete(id);
        }

        for (const post of w.ship.posts) {
            let mark = this.postMarks.get(post.id);
            if (!mark) {
                // Model zaten güvertede yuvayı çiziyor; bu halka yalnızca
                // doluluk göstergesi. Gövdenin arkasında kaybolmasın diye
                // derinlik testi kapalı.
                // Menzil 170 br ama halkayı o boyda çizmek güverteyi çöpe çeviriyor;
                // halka postun YERİNİ gösterir, menzili değil.
                mark = cizgi(ring(46, 4, 0xffffff, 0.8));
                mark.position.y = 2;
                (mark.material as THREE.MeshBasicMaterial).depthTest = false;
                mark.renderOrder = 5;
                this.ship.add(mark);
                this.postMarks.set(post.id, mark);
            }
            mark.position.x = post.off.x * c0 + post.off.z * s0;
            mark.position.z = -post.off.x * s0 + post.off.z * c0;
            const mat = mark.material as THREE.MeshBasicMaterial;
            const bos: Record<string, number> = {
                helm: 0xffd166, turret: 0x8fd4ff, reactor: 0xff8d97,
                scanner: 0xc06bff, refinery: 0x9fe08a,
            };
            mat.color.setHex(post.crew ? 0x35d6a0 : post.bot ? 0x6f86a8 : (bos[post.kind] ?? 0x8fd4ff));
            mat.opacity = post.crew ? 0.95 : post.bot ? 0.7 : 0.45;
        }
    }

    /** Rakip Kovan: aynı gövde, kırmızı boyalı (§10: aynı kurallar). */
    private updateRival(w: World, dt: number): void {
        if (!w.rival) {
            if (this.rivalShip) { this.scene.remove(this.rivalShip); this.rivalShip = null; }
            return;
        }
        if (!this.rivalShip) {
            const g = new THREE.Group();
            const m = tint(modelLibrary.createModelContainer(
                { path: MODEL_PATHS.motherships.mothership_1 },
                () => box(B.KOVAN_ENI, 150, B.KOVAN_BOYU, 0x8a2a2a),
            ), 0x8a1414, 0.35);
            m.rotation.y = KOVAN_YON;
            m.position.y = KOVAN_Y;
            lightUpMaterials(m);
            g.add(m);
            g.add(cizgi(ring(B.AMBAR_AGZI_YARICAP, 5, 0xff5d6c, 0.35)));
            this.scene.add(g);
            this.rivalShip = g;
        }
        const p = this.pos('rivalship', w.rival.ship.pos.x, w.rival.ship.pos.z);
        this.rivalShip.position.copy(p);
        if (this.rivalHeading === null) this.rivalHeading = w.rival.ship.heading;
        this.rivalHeading += angleDiff(this.rivalHeading, w.rival.ship.heading) * Math.min(1, dt * 9);
        (this.rivalShip.children[0] as THREE.Object3D).rotation.y = this.rivalHeading + KOVAN_YON;
    }

    /** Yatak savunma dronları (§8.1). */
    private updateDrones(w: World): void {
        const gorulen = new Set<string>();
        for (const d of w.drones) {
            gorulen.add(d.id);
            let g = this.droneMeshes.get(d.id);
            if (!g) {
                const doDron = doModel(npcModeli(w.derinlik));
                g = doDron
                    ? fitTo(modelLibrary.createModelContainer({ path: doDron }, () => box(28, 10, 40, 0xff8d97)), 58)
                    : tint(fitTo(modelLibrary.createModelContainer(
                        { path: MODEL_PATHS.ships.spectre },
                        () => box(28, 10, 40, 0xff8d97),
                    ), 70), 0xff7a2a, 0.55);
                this.scene.add(g);
                this.droneMeshes.set(d.id, g);
            }
            const p = this.pos(`d${d.id}`, d.pos.x, d.pos.z);
            g.position.set(p.x, 12, p.z);
            g.rotation.y = d.heading;
        }
        for (const [id, g] of this.droneMeshes) {
            if (gorulen.has(id)) continue;
            this.patlat(g.position.x, g.position.z, 1.1);
            this.scene.remove(g);
            this.droneMeshes.delete(id);
            this.smooth.delete(`d${id}`);
        }
    }

    /**
     * Hedef çerçevesi + menzil çemberi. Üç bilgi tek bakışta okunmalı:
     * kimi seçtin, ateş ediyor musun, menzilde mi.
     */
    private updateLock(w: World, myId: string): void {
        const me = w.fighters[myId];
        const id = me?.target ?? null;
        let hedef: { x: number; z: number } | null = null;
        if (id === 'rivalship' && w.rival) hedef = w.rival.ship.pos;
        else if (id) {
            hedef = w.fighters[id]?.pos ?? w.drones.find(d => d.id === id)?.pos ?? null;
            if (id && w.fighters[id]?.dead) hedef = null;
        }

        this.rangeRing.visible = !!hedef && !!me && !me.dead && !me.post;
        if (this.rangeRing.visible && me) this.rangeRing.position.set(me.pos.x, 8, me.pos.z);

        this.lockRing.visible = this.lockRing2.visible = !!hedef;
        if (!hedef || !me) return;

        const menzilde = menzilUzakligi(me.pos, id!, hedef) <= B.AVCI_MENZIL;
        // Kırmızı: vuruyorsun. Sarı: saldırı açık ama menzil dışı. Beyaz: seçili.
        const renk = me.firing ? (menzilde ? 0xff4d4d : 0xffc857) : 0xffffff;
        for (const r of [this.lockRing, this.lockRing2]) {
            (r.material as THREE.MeshBasicMaterial).color.setHex(renk);
            r.position.set(hedef.x, 14, hedef.z);
        }
        const hiz = me.firing && menzilde ? 0.09 : 0.03;
        this.lockRing.rotation.z += hiz;
        this.lockRing2.rotation.z -= hiz * 0.6;
        // Ateş ederken dıştaki halka nabız atar.
        const nabiz = me.firing && menzilde ? 1 + Math.sin(w.t * 9) * 0.06 : 1;
        this.lockRing2.scale.setScalar(nabiz);
    }

    private updateFighters(w: World, myId: string, dt: number): void {
        const seen = new Set<string>();
        for (const f of Object.values(w.fighters)) {
            seen.add(f.id);
            let g = this.fighters.get(f.id);
            if (!g) {
                g = new THREE.Group();
                // Kendi mürettebatın yeşil-mavi, rakip kırmızı (§10).
                const benim = f.id === myId;
                const rakip = f.faction === 'rival';
                // DarkOrbit gemisi: mürettebat Goliath, Kancalar korsan Hooligan.
                // Kendi renkleriyle — kimin kim olduğunu ad etiketi söylüyor.
                const doYol = doModel(rakip ? DO_GEMI.rakip : DO_GEMI.avci);
                const model = doYol
                    ? fitTo(modelLibrary.createModelContainer({ path: doYol }, () => box(20, 8, 40, 0x8a94a8)), rakip ? 44 : 50)
                    : tint(shipFactory.createShip('earth', 'phoenix'),
                        rakip ? 0xd12a2a : benim ? 0x2ad18f : 0x2f6fb5,
                        rakip ? 0.5 : benim ? 0.45 : 0.28);
                g.add(model);
                if (benim) {
                    const r = cizgi(ring(31, 2.5, 0x35d6a0, 0.5));
                    r.position.y = -4;
                    g.add(r);
                }
                // Konumu izden ÖNCE ver: iz ilk 25 noktasını mevcut konumdan
                // dolduruyor, (0,0,0)'da eklenirse kuyruk merkeze yapışıyor.
                g.position.set(f.pos.x, 10, f.pos.z);
                this.scene.add(g);
                this.fighters.set(f.id, g);
                // phoenix.glb'nin sınır kutusu (158 br) görünen gövdesinin (~36 br)
                // çok üstünde; alev görünen kıça göre yerleştirildi.
                // Modelin işaretleri: alev motordan, lazer namludan çıkar.
                g.updateMatrixWorld(true);
                const yerel = (o: THREE.Object3D) => g!.worldToLocal(o.getWorldPosition(new THREE.Vector3()));
                const motorlar: THREE.Vector3[] = [], namlular: THREE.Vector3[] = [];
                model.traverse(o => {
                    if (/^engine_/.test(o.name)) motorlar.push(yerel(o));
                    else if (/^laserpoint_(?!standard)/.test(o.name)) namlular.push(yerel(o));
                });
                g.userData.namlular = namlular;
                g.userData.namluSira = 0;
                const renk = rakip ? 0xff5d6c : benim ? 0x35d6a0 : 0x4fc3f7;
                for (const m of motorlar.length ? motorlar : [new THREE.Vector3(0, 0, -17)]) {
                    const alev = motorlar.length
                        ? engineFlame(14, 3.6, renk, rakip ? 0xffe0e2 : 0xeafff6)
                        : engineFlame(22, 5.5, renk, rakip ? 0xffe0e2 : 0xeafff6);
                    alev.position.copy(m);
                    alev.name = 'alev';
                    g.add(alev);
                }
            }

            // Ölüm anında bir kez patlat.
            if (f.dead && !this.wasDead.has(f.id)) {
                this.patlat(f.pos.x, f.pos.z, 1.4);
                this.wasDead.add(f.id);
            } else if (!f.dead) {
                this.wasDead.delete(f.id);
            }

            g.visible = !f.dead;

            // Kenetliyken konum yumuşatılmış gövdeden türetilir; sunucunun ham
            // post konumu 20 Hz'te sıçrıyor ve kamerayı titretiyordu.
            let hx = f.pos.x, hz = f.pos.z, hy = f.heading;
            const post = f.post ? w.ship.posts.find(p => p.id === f.post) : null;
            if (post && this.shipHeading !== null) {
                const sp = this.smooth.get('ship')!;
                const c = Math.cos(this.shipHeading), sn = Math.sin(this.shipHeading);
                hx = sp.x + post.off.x * c + post.off.z * sn;
                hz = sp.z - post.off.x * sn + post.off.z * c;
                hy = this.shipHeading;
            }

            // Kendi gemin zaten tahmin ediliyor; üstüne yumuşatma koymak
            // gecikmeyi geri getirir.
            const p = this.pos(`f${f.id}`, hx, hz, f.dead || f.id === myId || !!post);
            g.position.copy(p);
            g.position.y = 10;

            // Yatış: mevcut oyunun Player.applyTiltEffect'i ile aynı — dönüş
            // hızının tersine yatar, yumuşak geçişle.
            const model = g.children[0];
            const donusHizi = angleDiff(this.lastHeading.get(f.id) ?? hy, hy);
            this.lastHeading.set(f.id, hy);
            g.rotation.y = hy;
            const hedefYatis = THREE.MathUtils.clamp(-donusHizi * 30, -0.6, 0.6);
            model.rotation.z += (hedefYatis - model.rotation.z) * Math.min(1, dt * 5);

            // Alev yalnızca gaz varken uzar; dururken sönük bir kıvılcım kalır.
            const hedefAlev = f.dest ? 1 : 0.22;
            for (const alev of g.children) {
                if (alev.name !== 'alev') continue;
                alev.scale.z += (hedefAlev - alev.scale.z) * Math.min(1, dt * 8);
                alev.scale.x = alev.scale.y = 0.75 + alev.scale.z * 0.25;
            }
        }
        for (const [id, g] of this.fighters) {
            if (seen.has(id)) continue;
            this.scene.remove(g);
            this.fighters.delete(id);
            this.smooth.delete(`f${id}`);
            this.wasDead.delete(id);
            this.lastHeading.delete(id);
        }

        // Yağma huzmesi (kendi avcın için).
        const me = w.fighters[myId];
        const bed = me?.salvaging ? w.beds.find(b => b.id === me.salvaging) : null;
        this.beam.visible = !!bed;
        if (bed && me) {
            const a = this.smooth.get(`f${me.id}`) ?? new THREE.Vector3(me.pos.x, 0, me.pos.z);
            const pts = this.beam.geometry.attributes.position as THREE.BufferAttribute;
            pts.setXYZ(0, a.x, 14, a.z);
            pts.setXYZ(1, bed.pos.x, 0, bed.pos.z);
            pts.needsUpdate = true;
            this.beam.geometry.computeBoundingSphere();
            (this.beam.material as THREE.LineBasicMaterial).opacity = 0.45 + Math.sin(w.t * 8) * 0.3;
        }
    }

    private updateBeds(w: World): void {
        for (const b of w.beds) {
            const a = arketip(b.kind);
            let g = this.beds.get(b.id);
            if (!g) {
                g = new THREE.Group();
                // Yatak katı değil, düzlemin HEMEN altında (oyuncu isteği): tepesi
                // gemilere neredeyse değer, üstünden uçulur. Eğik kamera derindeki
                // noktayı 0.8·derinlik aşağıda gösterir; gövde o kadar kuzeye
                // kayar ki halkasının ortasında görünsün.
                const govde = bedBody(b.kind, a.govde * 2.3);
                const derin = Math.max(0, new THREE.Box3().setFromObject(govde).max.y) + 2;
                const pivot = new THREE.Group();
                pivot.position.set(0, -derin, -0.8 * derin);
                pivot.add(govde);
                g.add(pivot);
                g.userData.govde = pivot;
                // Yağma menzili.
                g.add(cizgi(ring(a.yaricap, 7, a.renk, 0.28)));

                const fill = cizgi(ring(a.yaricap - 14, 10, 0x35d6a0, 0.7));
                g.add(fill);
                this.bedFill.set(b.id, fill);

                // Tehlike halkası (§8.1): yağmaladıkça kızarır.
                const teh = cizgi(ring(a.yaricap + 26, 6, 0xff5d6c, 0));
                g.add(teh);
                this.bedDanger.set(b.id, teh);

                g.position.set(b.pos.x, 0, b.pos.z);
                this.scene.add(g);
                this.beds.set(b.id, g);
            }

            g.visible = !b.lost;
            if (b.lost) continue;

            // Yatak yörüngede döner: görsel her karede izler (yumuşatılmış —
            // konum 20 Hz geliyor). Önceden yalnızca doğduğu yerde çiziliyordu,
            // yağma/çarpışma/işaretçi ise gerçek konumdaydı.
            const p = this.pos(`b${b.id}`, b.pos.x, b.pos.z);
            g.position.set(p.x, 0, p.z);

            const fill = this.bedFill.get(b.id)!;
            fill.visible = b.remaining > 0;
            (fill.material as THREE.MeshBasicMaterial).opacity = b.active > 0 ? 0.9 : 0.25;

            const teh = this.bedDanger.get(b.id)!;
            const d = b.danger / 100;
            (teh.material as THREE.MeshBasicMaterial).opacity = d * 0.85;
            teh.scale.setScalar(1 + d * 0.06);

            g.scale.setScalar(b.remaining > 0 ? 1 : 0.8);
            (g.userData.govde as THREE.Object3D).rotation.y += a.gorsel === 'bulut' ? 0.0006 : 0.0002;
        }
    }

    private updatePool(
        pool: Map<string, THREE.Group>,
        items: readonly { id: string; pos: { x: number; z: number } }[],
        path: string,
        fallback: () => THREE.Group,
    ): void {
        const seen = new Set<string>();
        for (const it of items) {
            seen.add(it.id);
            let g = pool.get(it.id);
            if (!g) {
                g = fitTo(modelLibrary.createModelContainer({ path }, fallback), BOY.KONTEYNER);
                this.scene.add(g);
                pool.set(it.id, g);
            }
            g.position.set(it.pos.x, 12, it.pos.z);
            g.rotation.y += 0.02;
        }
        for (const [id, g] of pool) {
            if (seen.has(id)) continue;
            this.scene.remove(g);
            pool.delete(id);
        }
    }

    /** Güdümlü merminin hedef konumu — yumuşatılmış, gövdeyle aynı yerde. */
    private hedefKonumu(w: World, id: string): { x: number; z: number } | null {
        if (id === 'ship') return this.smooth.get('ship') ?? w.ship.pos;
        if (id === 'rivalship') return w.rival ? (this.smooth.get('rivalship') ?? w.rival.ship.pos) : null;
        const f = w.fighters[id];
        if (f) return f.dead ? null : (this.smooth.get(`f${id}`) ?? f.pos);
        const d = w.drones.find(x => x.id === id);
        return d ? (this.smooth.get(`d${id}`) ?? d.pos) : null;
    }

    /**
     * Mermiler istemcide akar: snapshot 20 Hz, 2200 br/sn'lik lazer tick başına
     * 110 br zıplıyordu — "hareketi çok sorunlu" bundan. Güdümlü mermi burada
     * da hedefe yönelir ve hedefte durur (içinden geçmez); sunucu silince kalkar.
     */
    private updateShots(w: World, dt: number): void {
        const seen = new Set<string>();
        for (const s of w.shots) {
            seen.add(s.id);
            const hiz = Math.hypot(s.vel.x, s.vel.z) || 1;
            let m = this.shots.get(s.id);
            if (!m) {
                const doTex = doIsin(s.faction, s.kind, s.ammo);
                const mesh = new THREE.Mesh(
                    doTex ? doIsinGeometrisi(s.kind, doTex) : isinGeometrisi(s.kind),
                    new THREE.MeshBasicMaterial({
                        map: doTex ?? isinDokusu(mermiRengi(s.faction, s.kind, s.ammo)),
                        transparent: true,
                        blending: THREE.AdditiveBlending,
                        depthWrite: false,
                        side: THREE.DoubleSide,
                        toneMapped: false,
                    }),
                );
                mesh.renderOrder = 8;
                this.scene.add(mesh);
                // Sunucu mermiyi bir tick yürüttükten sonra gönderiyor: namludan
                // çıkıyormuş gibi görünsün diye bir tick geriden başlat.
                m = { mesh, x: s.pos.x - s.vel.x / 20, z: s.pos.z - s.vel.z / 20, vardi: false };
                // DarkOrbit gibi: ışın geminin namlularından sırayla çıkar.
                const sahip = this.fighters.get(s.owner);
                const namlular = sahip?.userData.namlular as THREE.Vector3[] | undefined;
                if (sahip && namlular?.length && s.kind === 'lazer') {
                    const n = namlular[sahip.userData.namluSira++ % namlular.length];
                    const d = sahip.localToWorld(n.clone());
                    m.x = d.x; m.z = d.z;
                }
                this.shots.set(s.id, m);
            } else if (Math.hypot(m.x - s.pos.x, m.z - s.pos.z) > 260) {
                m.x = s.pos.x; m.z = s.pos.z;   // çok saptı (kayıp paket): sunucuya otur
            }

            let yx = s.vel.x / hiz, yz = s.vel.z / hiz;
            const h = s.hedef ? this.hedefKonumu(w, s.hedef) : null;
            if (h && !m.vardi) {
                const dx = h.x - m.x, dz = h.z - m.z;
                const d = Math.hypot(dx, dz);
                if (d <= hiz * dt) { m.x = h.x; m.z = h.z; m.vardi = true; }
                else { yx = dx / d; yz = dz / d; m.x += yx * hiz * dt; m.z += yz * hiz * dt; }
            } else if (!h) {
                m.x += s.vel.x * dt;
                m.z += s.vel.z * dt;
            }
            m.mesh.visible = !m.vardi;
            m.mesh.position.set(m.x, 16, m.z);
            m.mesh.rotation.y = Math.atan2(yx, yz);
        }
        for (const [id, m] of this.shots) {
            if (seen.has(id)) continue;
            this.scene.remove(m.mesh);
            (m.mesh.material as THREE.Material).dispose();   // doku ve geometri paylaşımlı
            this.shots.delete(id);
        }
    }

    private updateFront(w: World): void {
        const r = w.collapse.radius;
        this.front.scale.set(r, r, 1);
        // Sabit ölçekli halka genişte 200 br'lik bir banda dönüyordu: kalınlık
        // zoom'a göre, ekranda ~7 px. Değişince geometri yeniden kurulur.
        const k = this.kamUzak * 0.007;
        if (Math.abs(r - this.frontR) > 0.5 || Math.abs(k - this.frontK) > k * 0.1) {
            this.frontR = r;
            this.frontK = k;
            this.frontLine.geometry.dispose();
            this.frontLine.geometry = new THREE.RingGeometry(r - k, r, 256);
        }

        // Uyarı penceresinde cephe nabız atar — 20 sn önceden (§9: sürpriz ölüm yok).
        const warn = w.collapse.warning >= 0;
        const pulse = warn ? Math.sin(w.t * 6) * 0.1 : 0;
        (this.front.material as THREE.MeshBasicMaterial).opacity = (warn ? 0.42 : 0.3) + pulse;
        (this.frontLine.material as THREE.MeshBasicMaterial).opacity = warn ? 1 : 0.75;
    }

    private updateGate(w: World): void {
        this.gate.visible = w.gate.open;
        if (!w.gate.open) return;
        this.gate.position.set(w.gate.pos.x, 0, w.gate.pos.z);
        const p = w.gate.charge / B.KAPI_SARJI;
        const mat = this.gateRing.material as THREE.MeshBasicMaterial;
        mat.color.setHex(p > 0 ? 0x35d6a0 : 0x4fc3f7);
        mat.opacity = 0.35 + p * 0.6;
    }
}
