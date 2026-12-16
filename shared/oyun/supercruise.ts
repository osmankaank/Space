// Tek Kesintisiz Yıldız Sistemi Uçuş Fiziği (Seçenek A · F tuşu / harita geçişi YOK).
// Sunucu 20 Hz koşturur; istemci kendi gemisi için birebir aynı `ucusAdimi` fonksiyonunu çağırır.
// Three.js YOK.

import { D } from './denge';
import { hikayeKonumu, type Sistem } from './galaksi';
import { hikayeYeri } from './hikaye';
import { SISTEM_YARICAPI, type StarSystem } from './sistem';

export const SC = {
    /** Bu hızın üstü Hızlı Uçuş (FTL): silahlar kilitlenir, bow wave açılır (Öz yanmaz). */
    FTL_ESIK: D.FTL_ESIK,
    /** Açık uzayda azami FTL hızı (br/sn; HUD'da 60c → 55k br gezegen ~11 sn, 260k sistem ~26 sn). */
    V_MAX: 24_000,
    /** Gezegen/ay/han yerel kütleçekim kuyusunun içinde Shift ile çıkılabilen tavan (taktik kaçış/tırmanma). */
    V_KUTLE_MIN: 780,
    /** FTL dönüş hızı (rad/sn). */
    DONUS: 2.8,
    /** Hızlanma, yavaşlama ve kütleçekim freni ivmeleri (1/sn). */
    IVME_ART: 2.1,
    IVME_AZAL: 1.85,
    FREN_KUTLE: 2.8,
    /** Sistem içi Hızlı Uçuş Öz tüketimi: 0 (Öz yalnız yıldızlar arası sıçramada ve Ocak'ta harcanır). */
    YAKIM_TABAN: 0,
    /** Tarama darbesi (Tab) Öz imzası artışı ve sönme süresi. */
    TARAMA_IMZA: 35,
    TARAMA_SURE: 12,
    /** Taban Halka Öz imzası (Faz 3'te Halka'dan okunur). */
    TABAN_IMZA: 20,
    /** Sunucu tembel balon uyanma / uyuma yarıçapları (br). */
    WAKE_R: 9_500,
    SLEEP_R: 12_500,
    /** Han istasyonu otomatik yanaşma & güvenli alan çıkış yarıçapları (br). */
    HAN_YANAS_R: 2_400,
    HAN_CIKIS_R: 3_200,
    /** Hikâye yerinin enkazında Hızlı Uçuş bu kadar yakında kilitlenir. */
    HIKAYE_KILIT_R: 2_000,
    /** Sistem içi doğrusal mesafe ölçeği: 1 br = 10 m (sistem içinde ls yok). */
    METRE_BIRIM: 10,
} as const;

/** Tek ortak sistem içi mesafe biçimlendirici (1 br = 10 m): < 1.000 m → m, üstü → km. */
export function mesafeYaz(br: number): string {
    const m = (Number.isFinite(br) ? Math.max(0, br) : 0) * SC.METRE_BIRIM;
    if (m < 1_000) return `${Math.round(m)} m`;
    const km = m / 1_000;
    if (km >= 100) return `${Math.round(km).toLocaleString('tr-TR')} km`;
    return `${km.toFixed(1).replace('.', ',')} km`;
}

export type ScPoiTur = 'yildiz' | 'han' | 'gezegen' | 'ay' | 'kusak' | 'hikaye' | 'dusen';

export interface ScPoi {
    kod: string;
    ad: string;
    tur: ScPoiTur;
    x: number;
    z: number;
    localR: number;
    exR: number;
    kutleR: number;
    /** Görsel yarıçap (adaptive radar ve etiket yerleşimi için). */
    r: number;
    /** Yalnız bu pilota özel yer (açılış sahnesi): başkası bağlanmaz. */
    sahip?: string;
}

export interface UcusGemi {
    x: number;
    z: number;
    yon: number;
    hedef: { x: number; z: number } | null;
    hiz: number;
    scGaz: number;
    scYon: number;
    cekim: number;
    olu: boolean;
    hizCarpani: number;
    /** Hız vektörü (br/sn). Hızlı uçuşta burun yönündedir. */
    vx: number;
    vz: number;
    /** `ivme` (1/sn) ve `donus` (rad/sn) gemiye göre; yoksa 6 ve 8. */
    yapi: { hiz: number; ivme?: number; donus?: number };
}

export interface KutleSonuc {
    /** Mevcut konumdaki kütleçekimi hız tavanı (br/sn). */
    lim: number;
    /** 0 (serbest uzay) .. 1 (derin kütleçekim kuyusu). */
    cekimOran: number;
    /** En güçlü kütleçekimi uygulayan gövde adı (HUD için). */
    yakinGovde: string | null;
    /** Yıldızın iç dışlama sınırına (exR) çok yaklaşıldı mı. */
    yildizItme: boolean;
    /** Gök cismi / istasyon yakınında Supercruise yasak mı (Kütle Kilidi). */
    kutleKilit: boolean;
    /** Kütle kilidinden çıkmak için kalan mesafe (br; 0 ise serbest). */
    kilitMesafe: number;
}

const PI2 = Math.PI * 2;
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const smooth = (a: number, b: number, x: number) => {
    const t = clamp((x - a) / Math.max(1e-6, b - a), 0, 1);
    return t * t * (3 - 2 * t);
};

function dondurAci(from: number, to: number, adim: number): number {
    let d = (to - from) % PI2;
    if (d > Math.PI) d -= PI2;
    if (d < -Math.PI) d += PI2;
    if (Math.abs(d) <= adim) return to;
    return from + Math.sign(d) * adim;
}

/** Hızı HUD için ışık hızı (c) cinsine çevirir (FTL eşiği üstünde 0.1c → 60c). */
export function scHizC(hiz: number): number {
    const oran = clamp((hiz - SC.FTL_ESIK) / Math.max(1, SC.V_MAX - SC.FTL_ESIK), 0, 1);
    return 0.1 + Math.pow(oran, 1.55) * 59.9;
}

/** Sistem içi Hızlı Uçuş Öz yakmaz (Faz A): her zaman 0 Öz/sn. */
export function scYakitYakimi(_gaz: number, _hiz: number): number {
    return 0;
}

/** Gök cismi olmayan kütle alanı: hikâye yerinin enkazı. Boss'lar kilitli alanda durur, gelen gemi orada frenlenir. */
export interface KutleAlani { x: number; z: number; ad: string; kilitR: number; kutleR: number }

/** Görünen yerlerin içindeki hikâye yerinin kütle alanı (karşılaşmaların kütlesi yoktur). */
export function hikayeAlani(poi: readonly ScPoi[]): KutleAlani | null {
    const p = poi.find(q => q.tur === 'hikaye' && q.kutleR > 0);
    return p ? { x: p.x, z: p.z, ad: p.ad, kilitR: SC.HIKAYE_KILIT_R, kutleR: p.kutleR } : null;
}

/**
 * Tek kesintisiz kütleçekim eğrisi + Gök Cismi Kütle Kilidi (Elite Dangerous):
 *  - `d < kilitR`: KÜTLE KİLİDİ — Supercruise başlatılamaz (`lim < FTL_ESIK`); FTL ile giren gemi normal hıza frenler.
 *  - `kilitR <= d < kutleR`: pürüzsüz çıkış/giriş rampası (kilit sınırını geçince FTL açılır).
 *  - `d >= kutleR`: serbest uzay (`lim = V_MAX`).
 */
export function kutleLimiti(sys: StarSystem, x: number, z: number, scHizMult = 1, cekimDirenc = 0, ek: KutleAlani | null = null): KutleSonuc {
    const vMax = SC.V_MAX * scHizMult;
    let minLim: number = vMax;
    let yakinGovde: string | null = null;
    let yildizItme = false;
    let kutleKilit = false;
    let kilitMesafe = 0;

    const uygula = (
        gx: number,
        gz: number,
        kilitR: number,
        kutleR: number,
        ad: string,
        sertKilit = true,
        minV: number = SC.FTL_ESIK * 1.15,
    ) => {
        const d = Math.hypot(x - gx, z - gz);
        if (d >= kutleR) return;
        if (sertKilit && d < kilitR) {
            kutleKilit = true;
            const kalan = kilitR - d;
            if (kalan >= kilitMesafe) {
                kilitMesafe = kalan;
                yakinGovde = ad;
            }
            const kilitLim = SC.FTL_ESIK * 0.9;
            if (kilitLim < minLim) minLim = kilitLim;
            return;
        }
        const k = smooth(kilitR, kutleR, d);
        let lim = minV + Math.pow(k, 2.2) * (vMax - minV);
        if (cekimDirenc > 0) lim = lim + (vMax - lim) * Math.min(0.6, cekimDirenc) * 0.55;
        if (lim < minLim) {
            minLim = lim;
            if (!kutleKilit) yakinGovde = ad;
        }
    };

    const ds = Math.hypot(x - sys.star.pos.x, z - sys.star.pos.z);
    if (ds <= sys.star.exR) yildizItme = true;
    const yildizKilitR = Math.max(sys.star.koronaR, sys.star.exR + 2_200);
    uygula(sys.star.pos.x, sys.star.pos.z, yildizKilitR, sys.star.kutleR, `${sys.star.ad} koronası`, true);

    for (const p of sys.planets) {
        const pKilitR = Math.max(2_600, Math.round(p.radius * 1.9));
        uygula(p.pos.x, p.pos.z, pKilitR, p.kutleR, p.ad, true);
    }
    for (const m of sys.moons) {
        const mKilitR = Math.max(1_800, Math.round(m.radius * 3.0));
        uygula(m.pos.x, m.pos.z, mKilitR, m.kutleR, m.ad, true);
    }
    if (sys.hanPos) {
        uygula(sys.hanPos.x, sys.hanPos.z, SC.HAN_YANAS_R, 7_600, 'Han İstasyonu', true);
    }
    if (ek) uygula(ek.x, ek.z, ek.kilitR, ek.kutleR, ek.ad, true);
    for (const b of sys.belts) {
        uygula(b.pos.x, b.pos.z, 3_200, 7_500, b.ad, false, 680);
    }

    const cekimOran = kutleKilit ? 1 : clamp(1 - (minLim - SC.FTL_ESIK) / Math.max(1, vMax - SC.FTL_ESIK), 0, 1);
    return { lim: minLim, cekimOran, yakinGovde, yildizItme, kutleKilit, kilitMesafe };
}

export function ucusAdimi(
    sys: StarSystem,
    g: UcusGemi,
    dt: number,
    bak: { x: number; z: number } | null = null,
    scHizMult = 1,
    cekimDirenc = 0,
    ek: KutleAlani | null = null,
): KutleSonuc {
    const kl = kutleLimiti(sys, g.x, g.z, scHizMult, cekimDirenc, ek);
    g.cekim = kl.cekimOran;
    if (g.olu) { g.hiz = g.vx = g.vz = 0; g.scGaz = 0; return kl; }
    // Dışarıdan `hiz = 0` yazılan gemi (çapa, sıçrama, ışınlanma) eski hızıyla kaymasın.
    if (g.hiz === 0) g.vx = g.vz = 0;
    const donus = g.yapi.donus ?? 8;

    // Gök cismi / istasyon Kütle Kilidi: yeni Supercruise gazı açılamaz; FTL ile giren gemi frenler
    if (kl.kutleKilit) g.scGaz = 0;

    const normalHiz = g.yapi.hiz * g.hizCarpani;
    const vMax = SC.V_MAX * scHizMult;
    const ftlAktif = g.scGaz > 0.001 || g.hiz > SC.FTL_ESIK;

    if (ftlAktif) {
        if (g.hedef) {
            const dx = g.hedef.x - g.x, dz = g.hedef.z - g.z;
            const d = Math.hypot(dx, dz);
            const varis = Math.max(80, g.hiz * 0.08);   // kare hızından bağımsız: istemci ile sunucu aynı yerde bırakır
            if (d <= varis) {
                g.hedef = null;
                if (g.scGaz <= 0.001) g.hiz = Math.min(g.hiz, normalHiz);
            } else {
                g.scYon = Math.atan2(dx, dz);
            }
        }
        g.yon = dondurAci(g.yon, g.scYon, (g.hiz > SC.FTL_ESIK ? SC.DONUS : donus) * dt);

        const istenen = g.scGaz > 0.001
            ? Math.min(kl.lim, normalHiz + Math.pow(g.scGaz, 1.45) * (vMax - normalHiz))
            : (g.hedef ? normalHiz : 0);

        const vOnce = g.hiz;
        if (g.hiz > kl.lim) {
            // Kütleçekim kuyusuna girildi: kare-hızından bağımsız üstel otomatik fren
            g.hiz += (kl.lim - g.hiz) * (1 - Math.exp(-SC.FREN_KUTLE * dt));
        } else if (istenen > g.hiz) {
            g.hiz += (istenen - g.hiz) * (1 - Math.exp(-SC.IVME_ART * dt));
        } else {
            g.hiz += (istenen - g.hiz) * (1 - Math.exp(-SC.IVME_AZAL * dt));
        }

        if (g.scGaz <= 0.001 && g.hiz <= Math.max(normalHiz + 15, SC.FTL_ESIK * 0.92)) {
            // Alt-ışık uçuşa kesintisiz geri otur: hızı kalır, frenlemeyi alt dal yapar
            g.hiz = Math.min(g.hiz, normalHiz);
        }

        const vOrt = (vOnce + g.hiz) * 0.5;
        if (vOrt > 1) {
            g.x += Math.sin(g.yon) * vOrt * dt;
            g.z += Math.cos(g.yon) * vOrt * dt;
        }
        g.vx = Math.sin(g.yon) * g.hiz;
        g.vz = Math.cos(g.yon) * g.hiz;
    } else {
        // Alt-ışık tıkla-uç: hız vektörü hedefe üstel yaklaşır; son ~120 br'de kritik sönümle yavaşlar, aşmaz.
        const k = g.yapi.ivme ?? 6;
        let ix = 0, iz = 0;
        if (g.hedef && normalHiz > 0) {
            const dx = g.hedef.x - g.x, dz = g.hedef.z - g.z, d = Math.hypot(dx, dz);
            if (d > 1e-6) {
                const v = Math.min(normalHiz, d * k * 0.25);
                ix = dx / d * v; iz = dz / d * v;
                if (!bak) g.yon = dondurAci(g.yon, Math.atan2(dx, dz), donus * dt);
            }
        }
        const a = 1 - Math.exp(-k * dt), ox = g.vx, oz = g.vz;
        g.vx += (ix - g.vx) * a;
        g.vz += (iz - g.vz) * a;
        g.x += (ox + g.vx) * 0.5 * dt;
        g.z += (oz + g.vz) * 0.5 * dt;
        g.hiz = Math.hypot(g.vx, g.vz);
        if (g.hedef && g.hiz < 12 && Math.hypot(g.hedef.x - g.x, g.hedef.z - g.z) <= D.VARIS) {
            // Varınca tam hedefe otur: 20 Hz sunucu ile 144 Hz istemci aynı noktada dursun.
            g.x = g.hedef.x; g.z = g.hedef.z; g.hedef = null;
            g.vx = g.vz = g.hiz = 0;
        } else if (!g.hedef && g.hiz < 1) g.vx = g.vz = g.hiz = 0;
        if (bak) g.yon = dondurAci(g.yon, Math.atan2(bak.x - g.x, bak.z - g.z), donus * dt);
        g.scYon = g.yon;
    }

    // Yıldız çekirdeğinden yumuşak dışlama itmesi (ışınlanma yok)
    if (kl.yildizItme) {
        const dx = g.x - sys.star.pos.x, dz = g.z - sys.star.pos.z;
        const d = Math.hypot(dx, dz) || 1;
        const hedefR = sys.star.exR + 80;
        g.x = sys.star.pos.x + (dx / d) * hedefR;
        g.z = sys.star.pos.z + (dz / d) * hedefR;
        g.hiz = Math.min(g.hiz, 240);
        g.scGaz = 0;
    }

    // Sistem dış sınırı (yumuşak tavan)
    const disR = SISTEM_YARICAPI * 1.12;
    const rd = Math.hypot(g.x, g.z);
    if (rd > disR) {
        g.x = (g.x / rd) * disR;
        g.z = (g.z / rd) * disR;
    }
    return kl;
}

/** Sistemdeki tüm POI listesi (yıldız, han, gezegenler, aylar, kuşaklar ve aktif hikâye sinyali). */
export function sistemPoiListesi(sys: StarSystem, sis: Sistem, hikayeKod: string | null = null): ScPoi[] {
    const out: ScPoi[] = [];
    out.push({
        kod: sis.han ? `${sis.kod}/yildiz` : sis.kod,
        ad: `${sys.star.ad} koronası`,
        tur: 'yildiz',
        x: Math.round(sys.star.pos.x),
        z: Math.round(sys.star.pos.z),
        localR: sys.star.localR,
        exR: sys.star.exR,
        kutleR: sys.star.kutleR,
        r: sys.star.radius,
    });
    if (sis.han && sys.hanPos) {
        out.push({
            kod: sis.kod,
            ad: sis.ad,
            tur: 'han',
            x: Math.round(sys.hanPos.x),
            z: Math.round(sys.hanPos.z),
            localR: SC.HAN_CIKIS_R,
            exR: 500,
            kutleR: 7_600,
            r: 520,
        });
    }
    sys.planets.forEach((p, i) => {
        out.push({
            kod: `${sis.kod}/${i + 1}`,
            ad: p.ad,
            tur: 'gezegen',
            x: Math.round(p.pos.x),
            z: Math.round(p.pos.z),
            localR: p.localR,
            exR: p.exR,
            kutleR: p.kutleR,
            r: p.radius,
        });
    });
    for (const m of sys.moons) {
        out.push({
            kod: `${sis.kod}/${m.id}`,
            ad: m.ad,
            tur: 'ay',
            x: Math.round(m.pos.x),
            z: Math.round(m.pos.z),
            localR: m.localR,
            exR: m.exR,
            kutleR: m.kutleR,
            r: m.radius,
        });
    }
    for (const b of sys.belts) {
        out.push({
            kod: `${sis.kod}/${b.id}`,
            ad: b.ad,
            tur: 'kusak',
            x: Math.round(b.pos.x),
            z: Math.round(b.pos.z),
            localR: 4_800,
            exR: 0,
            kutleR: 7_500,
            r: 1_200,
        });
    }
    if (hikayeKod) {
        const hy = hikayeYeri(hikayeKod);
        if (hy && hy.sistem === sis.kod) {
            const p = hikayeKonumu(sys, hikayeKod);
            out.push({
                kod: hikayeKod,
                ad: hy.ad,
                tur: 'hikaye',
                x: p.x,
                z: p.z,
                localR: 4_200,
                exR: 0,
                kutleR: 6_500,
                r: 600,
            });
        }
    }
    return out;
}
