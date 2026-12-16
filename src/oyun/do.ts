// DarkOrbit modelleri: tools/do_varlik.py'nin çıktısı, public/assets/do/.
//
// Bigpoint'in varlıkları — yalnızca yerel kullanım, .gitignore'da. Artık yalnız yapılar, enkaz ve
// yerdeki küçük şeyler bunları kullanır; gemiler ve düşmanlar oyunun kendi modelleri (modeller.ts).
// Hiçbiri zorunlu değil: dosya yoksa o şey çizilmez ya da yedeğine düşer, temiz bir klonda oyun yine çalışır.

import { modelLibrary } from '../rendering/ModelLibrary';

const G = (ad: string) => `/assets/do/gemi/${ad}.glb`;

export const DO_GEMI = {
    istasyon: G('building-tradeport'),
    batik: G('zone_scrap_pirates1'),
    kasa: G('asset-vru-pyramid-a'),
    kruvazor: G('destroyed-module'),
    enkazParca: G('mmo-scrap'),
    yarik: G('galaxygate-hades'),
    arena: G('galaxygate-gamma'),
    karaborsa: G('asset-eic-satellite1'),
    role: G('low-relay'),
    cekirdek: G('ore-palladium'),
    kredi: G('ore-prometium'),
    plazma: G('ore-endurium'),
    asteroit: G('asset-mmo-asteroid-b'),
    asteroitKucuk: G('asset-mmo-asteroid'),
    ganimet: G('i-oil'),
    mayin: G('stickybomb'),
};

/** Açılışta önyüklenecekler. */
export const DO_PRELOAD: string[] = Object.values(DO_GEMI);

/** DarkOrbit modeli yüklendiyse yolu, yoksa null — çağıran eski görsele düşer. */
export const doModel = (yol: string): string | null => (modelLibrary.isModelCached(yol) ? yol : null);
