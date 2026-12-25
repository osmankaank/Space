// Oyunun kendi gemi modelleri (public/assets/model; hazırlayan tools/model_hazirla.py, denetleyen tools/model_denetle.mjs).
// Sözleşme: burun +Z, üst +Y, boy 1, motor_* ve namlu_* düğümleri; `govde` malzemesi, halkalı gemide ayrıca `isik`.

import * as THREE from 'three';
import { modelLibrary } from '../rendering/ModelLibrary';
import { soketBul, type Soket } from './gemiTepki';

const M = (ad: string, boy: number, ucgen: number, isik: number) => ({ yol: `/assets/model/${ad}.glb`, boy, ucgen, isik });

/** boy: oyundaki uzunluk (br). ucgen: dosyanın üst sınırı. isik: gövdedeki ışıkların (kor, pencere, çatlak) gücü. */
export const MODEL = {
    /** Oyuncunun gemisi, beş parça (tools/gemi_pisir.py). Boy bütün geminindir; dosyalar aynı noktadan ölçülü, üst üste konunca gemi olur. */
    gemi_cekirdek: M('gemi_cekirdek', 150, 8_500, 3),
    gemi_govde: M('gemi_govde', 150, 20_500, 3),
    gemi_kanat: M('gemi_kanat', 150, 11_500, 3),
    gemi_bicak: M('gemi_bicak', 150, 7_500, 3),
    gemi_top: M('gemi_top', 150, 10_500, 3),
    /** Öbür iki hanedanın gövdesi: aynı yere oturur. */
    gemi_govde_ayaz: M('gemi_govde_ayaz', 150, 20_500, 3),
    gemi_govde_surgun: M('gemi_govde_surgun', 150, 20_500, 3),
    /** Gemiye takılan altı silah, tek dosyada altı düğüm (tools/silah_pisir.py, silah3d.ts). */
    silah: M('silah', 1, 12_000, 0),
    /** Yapı takımı, yük gemisi, enkaz ve kaya (tools/yapi_pisir.py). Boyları yapilar.ts'te. */
    gobek: M('gobek', 360, 16_500, 5),
    kol: M('kol', 330, 8_500, 5),
    depo: M('depo', 250, 10_500, 5),
    kule: M('kule', 190, 8_500, 5),
    yukgemisi: M('yukgemisi', 260, 13_500, 4),
    kruvazor: M('kruvazor', 620, 16_500, 0),
    asteroit: M('asteroit', 200, 3_200, 0),
    mayin: M('mayin', 26, 3_200, 3),
    /** Çöküş ailesi: kırık, dikenli kabuk; mor ve zümrüt çatlak ışığı. Rol başına ayrı siluet (dusmanCizim.ts). */
    cokus: M('cokus', 122, 8_500, 5),
    gezgin: M('gezgin', 44, 1_900, 5),
    dev: M('dev', 300, 14_500, 5),
    topcu: M('topcu', 100, 8_500, 5),
    kalkanli: M('kalkanli', 82, 8_500, 5),
    yuva: M('yuva', 104, 8_500, 2.6),
    kapan: M('kapan', 70, 8_500, 5),
    baglayici: M('baglayici', 92, 8_500, 5),
    /** Kadim Bekçi: ölü yıldız uygarlığından, sekiz köşeli yıldız. */
    bekci: M('bekci', 150, 8_500, 4),
    /** Kuşaktaki maden damarı (tools/esya_pisir.py): oyuklu asteroit, oyuklarının ışığı madenin renginde. */
    kristal: M('kristal', 130, 4_000, 1),
    /** Yerdeki Kredi külçesi ve damardan kopan maden parçası. */
    kredi: M('kredi', 12, 700, 0),
    maden: M('maden', 22, 900, 0.6),
    /** Az üçgenli hâller: sürü ve dronlar. */
    demirkor_uzak: M('demirkor_uzak', 20, 1_900, 5),
    ayaz_uzak: M('ayaz_uzak', 20, 1_900, 3),
    cokus_uzak: M('cokus_uzak', 40, 1_900, 5),
};
export type ModelAd = keyof typeof MODEL;
export const MODEL_YOLLARI = Object.values(MODEL).map(m => m.yol);

/** Modelin kopyası, `boy` br uzunluğunda. Dosya yoksa boş grup: oyun sürer. `isik`: yalnız bu kopyanın halka şeridi. */
export function modelKur(ad: ModelAd, boy = MODEL[ad].boy): { g: THREE.Group; soket: Soket; isik: THREE.MeshStandardMaterial | null } {
    const g = new THREE.Group(), { yol, isik: guc } = MODEL[ad];
    let isik: THREE.MeshStandardMaterial | null = null;
    if (modelLibrary.isModelCached(yol)) {
        const m = modelLibrary.createModelContainer({ path: yol }, () => new THREE.Group());
        m.scale.setScalar(boy);
        m.traverse(o => {
            const mesh = o as THREE.Mesh, k = mesh.material as THREE.MeshStandardMaterial | undefined;
            if (!mesh.isMesh || !k) return;
            if (k.name === 'isik') mesh.material = isik = k.clone();
            else k.emissiveIntensity = guc;   // malzeme bütün kopyalarda ortak
        });
        g.add(m);
    }
    return { g, soket: soketBul(g), isik };
}
