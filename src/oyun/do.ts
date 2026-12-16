// DarkOrbit modelleri: tools/do_varlik.py'nin çıktısı, public/assets/do/.
//
// Bigpoint'in varlıkları — yalnızca yerel kullanım, .gitignore'da. Hiçbiri
// zorunlu değil: dosya yoksa her çağıran kendi prosedürel görseline düşer,
// temiz bir klonda oyun yine çalışır.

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
