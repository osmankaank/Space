// PoE 2 Riverbank başlangıç eğitimi durum makinesi ve 5 fiziksel bölge konumu (YL-28-6).
// Her adımda `durum: 'aktif' | 'bekle'` bulunur: adım bitince kart ve düşman akışı susar,
// zorunlu sessiz süre (`bekle`) dolmadan sıradaki adımın rehber kartı açılmaz.

import type { StarSystem } from './sistem';

export type EgitimDurumTuru = 'aktif' | 'bekle';

/** Alt hedef bitleri (ağda tek tam sayı: DurumPaketi.eg[1]). */
export const EG_BAYRAK = {
    kalkan: 1 << 0,       // Step 5: Kalkan R ile döndürülüp mavi K yuvasına takıldı
    motor: 1 << 1,        // Step 5: Yeşil Motor yeşil M yuvasına takıldı
    bagla: 1 << 2,        // Step 5: Yeşil Çoğaltıcı Lazer ile Roket arasına bağlandı
    roket: 1 << 3,        // Step 6 Dalga 1: Q (Roket) kullanıldı
    kacti: 1 << 4,        // Step 6 Dalga 1: Topçu plazma alanından çıkıldı
    vKullan: 1 << 5,      // Step 6 Dalga 2: V yeteneği kullanıldı
    arkadan: 1 << 6,      // Step 6 Dalga 2: Ağır düşmana arkadan vuruş (×1.35)
    ftlGecti: 1 << 7,     // Step 7: Shift ile 1c hızı geçildi
    tabAc: 1 << 8,        // Step 8: Tab sistem haritası açıldı
    tabZoom: 1 << 9,      // Step 8: Tab haritasında tekerle yakınlaşıldı
    silahTakti: 1 << 10,  // Step 11: 2. silah ızgaraya takıldı
    morGrup: 1 << 11,     // Step 10: Mavi (1 ek) bitti, Mor (2 ek) grup sahnede
    bekciGanimet: 1 << 12, // Step 13: Bekçi yenildi, yerdeki ganimet bekleniyor
    dalga2: 1 << 13,      // Step 6: Dalga 2 (Kalkanlı + 2 Gezgin) sahnede
} as const;

/** Adım tamamlanınca başlayan zorunlu sessiz süreler (sn). */
export const EGITIM_BEKLE: Readonly<Record<string, number>> = {
    uyanis: 8,         // 8 sn sessiz uçuş
    kamera: 6,         // 6 sn sessiz
    ilk_temas: 10,     // 10 sn sessiz (Kredi toplama)
    enkaz: 0,          // Bölge 2 enkazına varış → 3 parça düşer, Gemi dersi açılır
    izgara: 8,         // G penceresi kapanınca 8 sn sessiz
    taktik: 12,        // Taktik savaş bitince 12 sn sessiz nefes alma
    hiz_bari: 8,       // 1c geçip yavaşlayınca 8 sn sessiz
    harita: 10,        // Kızıl Asteroit Kuşağı'na varınca 10 sn sessiz
    damar: 12,         // 3'lü kristal zinciri bitince 12 sn sessiz (serbest madencilik)
    ekli: 2,           // Mor liderin 2. silahı toplanınca kısa nefes
    ikinci_silah: 10,  // 2. silah takılıp ateşlenince 10 sn sessiz
    cekirdek: 8,       // Kırık Çekirdek'e varınca 8 sn sessiz yaklaşım
    bekci: 10,         // Ganimet toplandıktan sonra 10 sn sessiz, sonra Pervin ulaşır
    sicrama: 0,
};

export interface EgitimDurum {
    durum: EgitimDurumTuru;
    /** Zorunlu sessiz beklemeden kalan süre (sn); >0 iken kart gizlidir. */
    bekle: number;
    /** EG_BAYRAK bit maskesi (her adım geçişinde sıfırlanır). */
    bayrak: number;
    /** Mevcut adımda geçen aktif süre (sn). */
    t: number;
    /** İlk adımın 450 br mesafe ölçümü için başlangıç konumu. */
    basX: number;
    basZ: number;
    /** Kalkan döndürüldü mü (Step 5). */
    dondurdu: boolean;
}

/** Ağda taşınan kompakt eğitim durumu: [durum, alt bayrak maskesi, kalan bekleme sn (0.1 duyarlık)]. */
export type EgitimPaket = [EgitimDurumTuru, number, number];

export function egitimKur(basX = 0, basZ = 0, bekle = 0): EgitimDurum {
    return {
        durum: bekle > 0 ? 'bekle' : 'aktif',
        bekle: Math.max(0, bekle),
        bayrak: 0,
        t: 0,
        basX,
        basZ,
        dondurdu: false,
    };
}

/** Adım bitti: alt bayraklar sıfırlanır; zorunlu sessiz süre varsa 'bekle' durumuna geçer. */
export function egitimBitir(e: EgitimDurum, bekleSn: number): void {
    e.bayrak = 0;
    e.t = 0;
    e.dondurdu = false;
    if (bekleSn > 0) {
        e.durum = 'bekle';
        e.bekle = bekleSn;
    } else {
        e.durum = 'aktif';
        e.bekle = 0;
    }
}

/** 20 Hz eğitim saati: bekleme bitince kendiliğinden 'aktif' olur. */
export function egitimAdim(e: EgitimDurum, dt: number): void {
    if (e.durum === 'bekle') {
        e.bekle = Math.max(0, e.bekle - dt);
        if (e.bekle <= 0) { e.durum = 'aktif'; e.t = 0; }
        return;
    }
    e.t += dt;
}

export const egitimPaketle = (e: EgitimDurum): EgitimPaket =>
    [e.durum, e.bayrak, Math.round(e.bekle * 10) / 10];

// ---------------------------------------------------------------- 5 fiziksel bölge (YL-28-6)

const hipot = Math.hypot;

/** En dış gezegenden yıldıza doğru birim vektör (ix, iz) ve dik (px, pz). */
function sistemEksen(sys: StarSystem): { p: StarSystem['planets'][number]; ix: number; iz: number; px: number; pz: number } {
    const p = sys.planets[sys.planets.length - 1];
    const L = hipot(p.pos.x, p.pos.z) || 1;
    const ix = -p.pos.x / L, iz = -p.pos.z / L;
    return { p, ix, iz, px: -iz, pz: ix };
}

/** Bölge 1 (Dış Enkaz): en dış gezegenin 1.500 br dışında. */
export function bolge1Noktasi(sys: StarSystem): { x: number; z: number; yon: number } {
    const p = sys.planets[sys.planets.length - 1], a = Math.atan2(p.pos.z, p.pos.x);
    const x = Math.round(p.pos.x + Math.cos(a) * 1_500), z = Math.round(p.pos.z + Math.sin(a) * 1_500);
    return { x, z, yon: Math.atan2(-x, -z) + 0.9 };
}

/** Bölge 2 (Sessiz Kervan): Bölge 1'den 1.800 br ileri. */
export function kervanNoktasi(sys: StarSystem): { x: number; z: number; yon: number } {
    const b1 = bolge1Noktasi(sys);
    return {
        x: Math.round(b1.x + Math.sin(b1.yon) * 1_800),
        z: Math.round(b1.z + Math.cos(b1.yon) * 1_800),
        yon: b1.yon,
    };
}

/** Bölge 3 (Gezegen Yörüngesi): Bölge 1'den ~32.000 br ötede, açık yörünge hattı. */
export function yorungeNoktasi(sys: StarSystem): { x: number; z: number } {
    const b1 = bolge1Noktasi(sys), { ix, iz, px, pz } = sistemEksen(sys);
    return {
        x: Math.round(b1.x + ix * 24_000 + px * 21_166),
        z: Math.round(b1.z + iz * 24_000 + pz * 21_166),
    };
}

/** Bölge 4 (Kızıl Asteroit Kuşağı): Bölge 3'ten ~55.000 br ötede (7 kristallik damar + 2.500 br öbür uçta ekli düşmanlar). */
export function kusakNoktasi(sys: StarSystem): { x: number; z: number } {
    const b3 = yorungeNoktasi(sys), { ix, iz, px, pz } = sistemEksen(sys);
    return {
        x: Math.round(b3.x + ix * 36_000 - px * 41_581),
        z: Math.round(b3.z + iz * 36_000 - pz * 41_581),
    };
}

/** Bölge 5 (Kırık Çekirdek): Bölge 4'ten ~60.000 br ötede (Sistem Bekçisi mini-boss). */
export function cekirdekNoktasi(sys: StarSystem): { x: number; z: number } {
    const b4 = kusakNoktasi(sys), { ix, iz, px, pz } = sistemEksen(sys);
    return {
        x: Math.round(b4.x + ix * 26_000 + px * 54_074),
        z: Math.round(b4.z + iz * 26_000 + pz * 54_074),
    };
}
