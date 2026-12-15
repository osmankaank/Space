// DarkOrbit görselleri: tools/do_varlik.py'nin çıktısı, public/assets/do/.
//
// Bigpoint'in varlıkları — yalnızca yerel kullanım, .gitignore'da. Hiçbiri
// zorunlu değil: dosya yoksa her çağıran kendi prosedürel görseline düşer,
// temiz bir klonda oyun yine çalışır.
//
// Efektlerin tarifleri DarkOrbit'in parçacık dosyalarından (3d/fx/*.awp, düz
// JSON) okundu: süre, doku, karışım modu, parlaklık eğrisi birebir.

import * as THREE from 'three';
import type { HalkaTur } from '../../shared/oyun/halka';
import { modelLibrary } from '../rendering/ModelLibrary';

const KOK = '/assets/do/';
const G = (ad: string) => `${KOK}gemi/${ad}.glb`;

export const DO_GEMI = {
    avci: G('goliath'),
    /** 5 Oyuncu Gemisi: 1 Saka · 2 Gölge · 3 Kündekâr · 4 Burç · 5 Kervansaray */
    gemiler: {
        1: G('goliath'),
        2: G('spearhead'),
        3: G('cyborg'),
        4: G('citadel'),
        5: G('aegis-veteran'),
    } as Record<number, string>,
    /** 4 Dikey Fiziksel Halka Arketipi (100% içi boş DarkOrbit kapı halkaları) */
    halkalar: {
        kervan: G('jumpgate-regular'),
        sessiz: G('galaxygate-alfa'),
        derin: G('galaxygate-beta'),
        asiri: G('galaxygate-gamma'),
    } as Record<HalkaTur, string>,
    istasyon: G('building-tradeport'),
    batik: G('zone_scrap_pirates1'),
    maden: G('asset-mmo-miningstation-a'),
    kasa: G('asset-vru-pyramid-a'),
    kervan: G('demaner-freighter'),
    kruvazor: G('destroyed-module'),
    enkazParca: G('mmo-scrap'),
    yarik: G('galaxygate-hades'),
    korsan: G('corsair'),
    karaborsa: G('asset-eic-satellite1'),
    role: G('low-relay'),
    cekirdek: G('ore-palladium'),
    dron: G('drone-iris-6'),
    kredi: G('ore-prometium'),
    plazma: G('ore-endurium'),
    asteroit: G('asset-mmo-asteroid-b'),
    asteroitKucuk: G('asset-mmo-asteroid'),
    ganimet: G('i-oil'),
    mayin: G('stickybomb'),
    elit: G('battleray'),
    boss: G('cubikon'),
    kalkanli: G('saimon'),
    topcu: G('sibelon'),
    yuva: G('battleray'),
    mayinci: G('mordon'),
    baglayici: G('hooligan'),
    bekci: G('cubikon'),
    kapan: G('mordon'),
    tasiyici: G('aegis-veteran'),
    yansitici: G('saimon'),
};

/** Açılışta önyüklenecek tüm gerçek DarkOrbit GLB varlıkları. */
export const DO_PRELOAD: string[] = Array.from(new Set([
    ...Object.values(DO_GEMI.gemiler),
    ...Object.values(DO_GEMI.halkalar),
    DO_GEMI.istasyon,
    DO_GEMI.batik,
    DO_GEMI.maden,
    DO_GEMI.kasa,
    DO_GEMI.kervan,
    DO_GEMI.kruvazor,
    DO_GEMI.enkazParca,
    DO_GEMI.yarik,
    DO_GEMI.korsan,
    DO_GEMI.karaborsa,
    DO_GEMI.role,
    DO_GEMI.cekirdek,
    DO_GEMI.dron,
    DO_GEMI.kredi,
    DO_GEMI.plazma,
    DO_GEMI.asteroit,
    DO_GEMI.asteroitKucuk,
    DO_GEMI.ganimet,
    DO_GEMI.mayin,
    DO_GEMI.elit,
    DO_GEMI.boss,
    G('lordakia'),
    G('mordon'),
    G('saimon'),
    G('sibelon'),
    G('hooligan'),
]));

/**
 * Kademeye göre DarkOrbit NPC ailesi: I Streuner,
 * II Lordakia, III Mordon, IV Saimon, V Sibelon. Model yoksa ad yine kalır.
 */
export const NPC_AILE = ['Streuner', 'Lordakia', 'Mordon', 'Saimon', 'Sibelon'];
export const npcAilesi = (kademe: number) => NPC_AILE[Math.min(NPC_AILE.length, Math.max(1, kademe)) - 1];
export const npcModeli = (kademe: number) => `${KOK}gemi/${npcAilesi(kademe).toLowerCase()}.glb`;

/** DarkOrbit modeli yüklendiyse yolu, yoksa null — çağıran eski görsele düşer. */
export const doModel = (yol: string): string | null => (modelLibrary.isModelCached(yol) ? yol : null);

const yukleyici = new THREE.TextureLoader();

/** Eksik dosyada Vite HTML döndürür, resim çözülemez → null. */
export function doDoku(yol: string): Promise<THREE.Texture | null> {
    return yukleyici.loadAsync(KOK + yol)
        .then(t => { t.colorSpace = THREE.SRGBColorSpace; return t; })
        .catch(() => null);
}

/** Her karede senkron lazım olan dokular (lazer, efekt) açılışta bir kez yüklenir. */
export const DOKU: Record<string, THREE.Texture | null> = {};

export async function doYukle(): Promise<void> {
    const adlar = [
        ...[0, 1, 2, 3, 5, 6].map(i => `sprite/laser${i}`), 'sprite/laser_mor', 'sprite/rocket1',
        'efekt/impact_shield', 'efekt/impact_hull_laser',
    ];
    await Promise.all(adlar.map(async a => { DOKU[a] = await doDoku(`${a}.png`); }));
}

/** aci: görsele gömülü ışığın yönü (rad), disk: diskin görsel genişliğine oranı. */
export interface GezegenGorseli { ad: string; aci: number; disk: number }

/** Tür → DarkOrbit'in boyanmış gezegenleri (ışık açısıyla). Yoksa null. */
export const gezegenManifest: Promise<Record<string, GezegenGorseli[]> | null> =
    fetch(`${KOK}gezegen/gezegen.json`).then(r => r.json()).catch(() => null);

// ---------------------------------------------------------------- efektler

interface Efekt { o: THREE.Object3D; t: number; omur: number; adim: (k: number) => void }

/** impact_shield.awp'nin parlaklık eğrisi: yaşam oranı → çarpan. */
const KALKAN_EGRI: [number, number][] = [[0, 1], [0.11, 1], [0.29, 0.6], [0.51, 0.4], [0.72, 0.2], [1, 0]];
const egri = (k: number) => {
    for (let i = 1; i < KALKAN_EGRI.length; i++) {
        const [a, va] = KALKAN_EGRI[i - 1], [b, vb] = KALKAN_EGRI[i];
        if (k <= b) return va + (vb - va) * ((k - a) / (b - a));
    }
    return 0;
};

let kubbe: THREE.BufferGeometry | null = null;
/** Yarım küre, doku kutuptan düz izdüşümle: disk kubbenin üstüne kavis olarak oturur. */
function kubbeGeo(): THREE.BufferGeometry {
    if (kubbe) return kubbe;
    kubbe = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    const p = kubbe.attributes.position, uv = kubbe.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.5 + 0.5, p.getZ(i) * 0.5 + 0.5);
    uv.needsUpdate = true;
    return kubbe;
}

const toplamali = (map: THREE.Texture, ek: THREE.MaterialParameters = {}) => ({
    map, transparent: true, depthWrite: false, toneMapped: false,
    blending: THREE.AdditiveBlending, ...ek,
});

export class DoEfektler {
    private liste: Efekt[] = [];

    constructor(private sahne: THREE.Scene) {}

    /**
     * Kalkan darbesi (impact_shield.awp): toplamalı yarım küre, vurulan yöne
     * bakar, 0.6 sn'de söner. Gemiye takılır — hareket ederken yerinde kalmaz.
     * Doku yoksa false: çağıran eski efekti oynatır.
     */
    kalkan(gemi: THREE.Object3D, dunyaYonu: number, r: number): boolean {
        const map = DOKU['efekt/impact_shield'];
        if (!map) return false;
        // Salvo iki ışınla gelir: aynı gemide üst üste yığılıp bembeyaz olmasın.
        const simdi = performance.now();
        if (simdi - (gemi.userData.kalkanT ?? 0) < 150) return true;
        gemi.userData.kalkanT = simdi;
        const m = new THREE.Mesh(kubbeGeo(), new THREE.MeshBasicMaterial(toplamali(map, { side: THREE.DoubleSide })));
        m.rotation.x = Math.PI / 2;           // kutup +Z'ye
        const kap = new THREE.Group();
        kap.add(m);
        kap.scale.setScalar(r / (gemi.scale.x || 1));
        gemi.add(kap);
        const mat = m.material as THREE.MeshBasicMaterial;
        this.liste.push({
            o: kap, t: 0, omur: 0.6,
            // Gemi dönse de darbe vurulan yönde kalsın.
            adim: k => { kap.rotation.y = dunyaYonu - gemi.rotation.y; mat.opacity = egri(k) * 0.75; },
        });
        return true;
    }

    /** Gövde darbesi (impact_hull_laser): kısa, yönlü turuncu sıçrama. */
    govde(x: number, z: number, yon: number, boy: number): boolean {
        const map = DOKU['efekt/impact_hull_laser'];
        if (!map) return false;
        const s = new THREE.Sprite(new THREE.SpriteMaterial(toplamali(map)));
        s.material.rotation = yon;
        s.position.set(x, 18, z);
        s.renderOrder = 9;
        this.sahne.add(s);
        this.liste.push({
            o: s, t: 0, omur: 0.28,
            adim: k => { s.scale.setScalar(boy * (0.7 + k * 0.6)); s.material.opacity = 1 - k * k; },
        });
        return true;
    }

    /**
     * Patlama (explosion_atlas): 4 ateş karesi hızlı, ardından 4 duman karesi
     * yavaşça söner. Atlas 4×2: üst sıra ateş, alt sıra duman.
     */
    patlama(x: number, z: number, boy: number): boolean {
        const atlas = DOKU['efekt/explosion_atlas'];
        if (!atlas) return false;
        const kare = (map: THREE.Texture, i: number) => {
            map.repeat.set(0.25, 0.5);
            map.offset.set((i % 4) * 0.25, i < 4 ? 0.5 : 0);
        };
        const ates = atlas.clone(); const duman = atlas.clone();
        const a = new THREE.Sprite(new THREE.SpriteMaterial(toplamali(ates)));
        const d = new THREE.Sprite(new THREE.SpriteMaterial({ map: duman, transparent: true, depthWrite: false }));
        const g = new THREE.Group();
        g.add(d, a);
        g.position.set(x, 20, z);
        g.renderOrder = 9;
        this.sahne.add(g);
        const aci = Math.random() * Math.PI * 2;
        a.material.rotation = d.material.rotation = aci;
        this.liste.push({
            o: g, t: 0, omur: 1.4,
            adim: k => {
                kare(ates, Math.min(3, Math.floor(k / 0.3 * 4)));
                kare(duman, 4 + Math.min(3, Math.floor(k * 4)));
                a.material.opacity = k < 0.3 ? 1 : Math.max(0, 1 - (k - 0.3) / 0.25);
                d.material.opacity = k < 0.15 ? k / 0.15 * 0.8 : 0.8 * (1 - (k - 0.15) / 0.85);
                a.scale.setScalar(boy * (0.6 + Math.min(1, k / 0.3) * 0.7));
                d.scale.setScalar(boy * (0.9 + k * 0.8));
            },
        });
        return true;
    }

    update(dt: number): void {
        for (let i = this.liste.length - 1; i >= 0; i--) {
            const e = this.liste[i];
            e.t += dt;
            const k = Math.min(1, e.t / e.omur);
            e.adim(k);
            if (k < 1) continue;
            e.o.parent?.remove(e.o);
            e.o.traverse(x => {
                const mat = (x as THREE.Mesh).material as THREE.Material & { map?: THREE.Texture | null } | undefined;
                if (!mat) return;
                if (mat.map && mat.map !== DOKU['efekt/impact_shield'] && mat.map !== DOKU['efekt/impact_hull_laser']) mat.map.dispose();
                mat.dispose();
            });
            this.liste.splice(i, 1);
        }
    }
}
