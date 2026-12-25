// Bilgi panelinin verisi: bir sistem hakkında haritanın söylediği her şey. Saf.

import type { PilotSatiri } from '../../../shared/oyun/ag';
import { BOLGE_ADI, sistemKodu, sistemUret, tehlikeSeviyesi, uzaklik, zenginlik, type Sistem } from '../../../shared/oyun/galaksi';
import { adliBossBul, sistemBossAdi } from '../../../shared/oyun/kontrat';
import { EKLER } from '../../../shared/oyun/ekler';
import type { MadenTur } from '../../../shared/oyun/maden';
import { OBJ_ADI } from '../../../shared/oyun/objektif';
import { ESSIZLER } from '../../../shared/oyun/parca';
import { YILDIZLAR } from '../../../shared/oyun/sistem';
import { KIMLIK, dusmanAcik, sistemKarsilasmalari, sistemMadeni } from '../../../shared/oyun/yildiz';
import { DUSMAN_ADI } from '../adlar';

export interface PanelVerisi {
    ad: string;
    sinif: string;
    /** Yıldızın huyu, tek cümle. */
    soz: string;
    yer: string;
    tehlike: number;
    ganimet: number;
    /** Işık yılı. */
    uzak: number;
    maden: MadenTur;
    zengin: 1 | 2 | 3;
    karsilasma: { ad: string; bitti: boolean }[];
    dusman: string[];
    /** Liderlerin çoğunlukla taşıdığı ekler. */
    ek: string[];
    muhafiz: string;
    essiz: string[];
    gezegen: number;
    ay: number;
    kusak: number;
    /** Oradaki pilotlar. */
    burada: string[];
}

/** Tehlike noktası 1-5. */
export const tehlikeNokta = (s: Sistem) => Math.max(1, Math.min(5, Math.round(s.tehlike)));
/** Ganimet noktaları 1-3: yoldan uzaklaştıkça artar (G3). */
export const ganimetNokta = (s: Sistem) => 1 + Math.round(2 * zenginlik(s));

export function panelVerisi(s: Sistem, burada: Sistem | null, pilotlar: readonly PilotSatiri[], biten: ReadonlySet<string>, yanan: readonly string[] = []): PanelVerisi {
    const k = KIMLIK[s.yildiz], m = sistemMadeni(s), g = sistemUret(s), muhafiz = sistemBossAdi(s.tohum);
    return {
        ad: s.ad, sinif: YILDIZLAR.find(y => y.kind === s.yildiz)!.ad, soz: k.soz,
        yer: s.han ? `Sarmal, ${s.han.sira + 1}. istasyon${!s.han.dusmus ? '' : yanan.includes(s.kod) ? ', ışıklarını sen yaktın' : ", Çöküş'e düştü"}` : BOLGE_ADI[s.bolge],
        tehlike: tehlikeNokta(s), ganimet: ganimetNokta(s), uzak: burada ? uzaklik(s, burada) : 0,
        maden: m.tur, zengin: m.zengin,
        karsilasma: sistemKarsilasmalari(s).map(t => ({ ad: OBJ_ADI[t], bitti: biten.has(`${s.kod}|${t}`) })),
        dusman: [...new Set(['suru', ...k.dusman] as const)].filter(t => dusmanAcik(t, tehlikeSeviyesi(s.tehlike))).map(t => DUSMAN_ADI[t]),
        ek: k.ek.map(e => EKLER[e].ad),
        muhafiz, essiz: (adliBossBul(muhafiz)?.essizler ?? []).map(e => ESSIZLER[e].ad),
        gezegen: g.planets.length, ay: g.moons.length, kusak: g.belts.length,
        burada: pilotlar.filter(r => sistemKodu(r[2]) === s.kod).map(r => r[1] + (r[3] ? ' (yolda)' : '')),
    };
}
