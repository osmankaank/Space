// Lens flare'in nereden ve ne kadar parlayacağı: yıldızın gezegenlerle örtülmesi ve gezegenlerin arkadan aydınlanan kenarı.
// Ekran uzayında saf hesap; çizim src/vfx/FlareEffect.ts'te.

type Uclu = [number, number, number];

/** Ekrandaki gövde. Konumlar 0..1, yarıçap ekran yüksekliğine oran. */
export interface EkranGovde {
    u: number; v: number; r: number;
    /** Güneşe bakan kenarın noktası. */
    kenarU: number; kenarV: number;
    /** Güneş gövdenin ne kadar arkasında (0..1). */
    arkadan: number;
    renk: Uclu;
}
export interface FlareKaynak { u: number; v: number; guc: number; /** 0 yıldız, 1 gezegen kenarı */ tur: 0 | 1; renk: Uclu }

export const FLARE_EN_COK = 4;
const KENAR_GUC = 0.075;

const yumusak = (a: number, b: number, x: number): number => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
};
/** Ekranın dışında kalan ışık mercekten hafifçe sızar. */
const ekranda = (u: number, v: number): number => Math.exp(-5 * Math.max(0, Math.abs(u - 0.5) - 0.5, Math.abs(v - 0.5) - 0.5));

export function flareKaynaklari(yildiz: EkranGovde, gezegenler: readonly EkranGovde[], en: number): FlareKaynak[] {
    const acik = gezegenler.reduce((n, g) =>
        Math.min(n, yumusak(g.r * 0.97, g.r * 1.05, Math.hypot((yildiz.u - g.u) * en, yildiz.v - g.v))), 1);
    const kenarlar = gezegenler.map((g): FlareKaynak => ({
        u: g.kenarU, v: g.kenarV, tur: 1, renk: g.renk,
        guc: KENAR_GUC * g.arkadan * Math.min(1, g.r / 0.25) * ekranda(g.kenarU, g.kenarV),
    })).sort((a, b) => b.guc - a.guc);
    return [{ u: yildiz.u, v: yildiz.v, tur: 0 as const, renk: yildiz.renk, guc: acik * ekranda(yildiz.u, yildiz.v) }, ...kenarlar]
        .filter(k => k.guc > 0.002).slice(0, FLARE_EN_COK);
}
