// Oyunun kendi gemi modelleri (public/assets/model; hazırlayan tools/model_hazirla.py, denetleyen tools/model_denetle.mjs).
// Sözleşme: burun +Z, üst +Y, boy 1, motor_* ve namlu_* düğümleri; `govde` malzemesi, halkalı gemide ayrıca `isik`.

import * as THREE from 'three';
import { modelLibrary } from '../rendering/ModelLibrary';
import { soketBul, type Soket } from './gemiTepki';

const M = (ad: string, boy: number, ucgen: number, isik: number) => ({ yol: `/assets/model/${ad}.glb`, boy, ucgen, isik });

/** boy: oyundaki uzunluk (br). ucgen: dosyanın üst sınırı. isik: gövdedeki ışıkların (kor, pencere, çatlak) gücü. */
export const MODEL = {
    /** Demirkor: siyah zırh, kehribar kor, sekizgen halka. */
    demirkor: M('demirkor', 78, 25_500, 5),
    /** Ayaz: tek parça beyaz gövde, yarım halka. */
    ayaz: M('ayaz', 78, 25_500, 3),
    /** Çöküş: kırık, dikenli kabuk; mor ve zümrüt çatlak ışığı. */
    cokus: M('cokus', 120, 8_500, 5),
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
