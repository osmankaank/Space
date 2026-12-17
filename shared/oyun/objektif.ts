// ÇÖKÜŞ — PoE Tarzı Sistem İçi Savaş Karşılaşmaları (Three.js YOK · Tek Kesintisiz Yıldız Sistemi):
//   1. `kasa`: Kadim Kasa (3 rezonatörlü harmonik kilit + muhafızlar + şema/plaka/Öz)
//   2. `kervan`: Kervan Baskını (yavaş pürüzsüz rota · Koru vs Bas seçimi)
//   3. `kruvazor`: Dev Kruvazör Enkazı (jeneratörler → çekirdek → 20 sn erime kaçışı + sahipsiz Halka)
//   4. `yarik`: Çöküş Yarığı (PoE Breach · öldürdükçe genişler +38 br, yoksa daralır -18 br/sn)
//   5. `arena`: Halka Arenası (PoE Ultimatum · 1..5 tur · Tur sonu Çık & Al vs Sonraki Tur ×2)
//   6. `kule`: Sinyal Kulesi Kuşatması (60 sn 3 yönlü kuşatma · kule 3B can halkası)
//   7. `iz_surme`: İz Sürme (Adlı Elit devriyesi + radar izi + Sinyal Kaydı düşürür)
//   8. `karaborsa`: Gizli Kara Borsa (3 Lanetli Destek + kaçak Halka)

import { karis, type Sistem } from './galaksi';
import { HALKALAR } from './halka';
import type { Nadirlik, TurId } from './parca';
import { zarci, type StarSystem } from './sistem';
import { sistemKarsilasmalari } from './yildiz';

export type ObjTur =
    | 'kasa' | 'kervan' | 'kruvazor' | 'yarik' | 'arena' | 'kule' | 'iz_surme' | 'karaborsa'
    | 'kopan_kargo' | 'sessiz_gecis' | 'tutulma';

export const OBJ_ADI: Record<ObjTur, string> = {
    kasa: 'Eski Kapsül', kervan: 'Kervan Konvoyu', kruvazor: 'Dev Kruvazör Enkazı', yarik: 'Çöküş Yarığı', arena: 'Halka Arenası', kule: 'Sinyal Kulesi',
    iz_surme: 'İz Sürme', karaborsa: 'Gizli Kara Borsa', kopan_kargo: 'Kopan Kargo', sessiz_gecis: 'Sessiz Geçiş', tutulma: 'Tutulma Enkazı',
};
/** Sıra zarın parçası: yeni tür sona eklenir. */
export const OBJ_TURLERI = Object.keys(OBJ_ADI) as ObjTur[];

/** Karşılaşmanın yer kodu `SİSTEM/olay_<tür>`; değilse null. */
export function olayTuru(kod: string): ObjTur | null {
    const t = kod.split('/olay_')[1] as ObjTur | undefined;
    return t && OBJ_TURLERI.includes(t) ? t : null;
}

export type DugumTur =
    | 'rezonator' | 'jenerator' | 'cekirdek' | 'kargo' | 'halka_enkaz' | 'kule_govde'
    | 'suruklenen_kargo' | 'sensor_kule' | 'enkaz_ganimet';

export interface ObjDugum {
    id: string;
    tur: DugumTur;
    x: number;
    z: number;
    can: number;
    maxCan: number;
    aktif: boolean;
    /** Rezonatör sırası (1..3) veya Halka türü ('sessiz'|'derin'|'asiri'|'kervan'). */
    etiket?: string;
}

export interface KaraBorsaSatiri {
    tur: TurId | 'halka';
    halkaTur?: 'sessiz' | 'asiri' | 'derin';
    ad: string;
    aciklama: string;
    n: Nadirlik;
    fiyat: number;
    alindi: boolean;
}

export interface ObjektifDurum {
    id: string;
    tur: ObjTur;
    ad: string;
    x: number;
    z: number;
    /** true: Tab Tarama Darbesi veya 12k br yakınlaşma ile açılır. */
    gizli: boolean;
    durum: 'bekliyor' | 'aktif' | 'durak' | 'tamam' | 'basarisiz';
    /** Sistemin sinyali bu karşılaşma (Yarık Kabarması, Yardım Çağrısı). */
    sinyal?: boolean;
    /** Bittiği evrenin belleğine yazıldı mı. */
    yazildi?: boolean;
    /** 0..1 ilerleme. */
    ilerleme: number;
    /** Geri sayım veya aktif süre (sn). */
    sure: number;
    /** Çöküş Yarığı / Halka Arenası ganimet çarpanı (1.0..4.0+). */
    carpan: number;
    /** Kervan korsanlığa döndü mü? */
    korsan: boolean;
    /** Hareketli objektifler (kervan, iz_surme) için hedef & hız. */
    vx: number;
    vz: number;
    hedefX: number;
    hedefZ: number;
    rotaIndeks: number;
    /** İz Sürme sönen sensör izleri: [x, z, kalanSn]. */
    izler: [number, number, number][];
    /** İlerleme alt düğümleri. */
    dugumler: ObjDugum[];
    /** Kara Borsa rafları. */
    karaborsa?: KaraBorsaSatiri[];
    /** Son dalga/damla sayacı (iç kullanım). */
    icT: number;
    /** Çöküş Yarığı / Halka Arenası güncel yarıçapı (br). */
    yarikR: number;
    /** İz Sürme bağlı elit düşman id. */
    hedefDusmanId?: number;
    /** Halka Arenası tur numarası (1..5) ve biriken ödül havuzu. */
    turNo?: number;
    havuzKredi?: number;
    havuzParca?: number;
    /** Çöküş Yarığı: son kontrol edilen toplamKesilen sayacı. */
    sonKesilen?: number;
    /** Sessiz Geçiş: sensör alarmı tetiklendi mi. */
    alarm?: boolean;
}

/** Ağ üzerinden istemciye giden kompakt objektif özeti. */
export interface ObjPaket {
    id: string;
    tur: ObjTur;
    ad: string;
    x: number;
    z: number;
    /** Hareketli hedefler (kervan, iz_surme) için hız vektörü (br/sn). */
    vx?: number;
    vz?: number;
    /** Yardımcı konum (kopan_kargo yanma noktası, tutulma gölge merkezi). */
    hx?: number;
    hz?: number;
    d: 'b' | 'a' | 'p' | 't' | 'f';
    il: number;
    sr: number;
    cp: number;
    kr: 0 | 1;
    yr: number;
    tn?: number;
    dg: [string, DugumTur, number, number, number, 0 | 1, string?][];
    iz?: [number, number, number][];
    kb?: KaraBorsaSatiri[];
}

export const SEMA_LISTESI = ['sema_golge', 'sema_kundekar', 'sema_burc', 'sema_kervansaray'] as const;
export type SemaKodu = (typeof SEMA_LISTESI)[number];

const PI2 = Math.PI * 2;
const AV_ADLARI = ['Kızıl Kanca', 'Obsidyen Hayalet', 'Sürgün Kaptan', 'Fırtına Veziri', 'Vektör Avcısı'];

/** `turler` verilmezse yıldızın sınıfından. Her tür kendi zarını kullanır: listenin içeriği öbürlerinin yerini değiştirmez. */
export function sistemObjektifleriKur(sys: StarSystem, sis: Sistem, turler: readonly ObjTur[] = sistemKarsilasmalari(sis)): ObjektifDurum[] {
    return turler.flatMap(t => hepsiniKur(sys, sis, zarci(karis(sis.tohum, OBJ_TURLERI.indexOf(t), 0x91e1))).filter(o => o.tur === t));
}

function hepsiniKur(sys: StarSystem, sis: Sistem, zar: () => number): ObjektifDurum[] {
    const out: ObjektifDurum[] = [];
    const sv = Math.max(1, Math.round(1 + (sis.tehlike - 1) * 5));
    const canOlcek = 1 + (sv - 1) * 0.4;
    /** Tehlike 1–2: kasa, kervan, kruvazör, maden ve ödül avı baştan görünür; yalnız yarık ve kara borsa gizli. */
    const erken = sis.tehlike <= 2.2;
    const gezegenler = sys.planets;
    const noktalar = [
        ...gezegenler.map(p => ({ x: p.pos.x, z: p.pos.z, r: p.localR })),
        ...sys.moons.map(m => ({ x: m.pos.x, z: m.pos.z, r: m.localR })),
    ];
    const yerSec = (idx: number, ekMesafe = 2600): { x: number; z: number } => {
        const ref = noktalar[idx % Math.max(1, noktalar.length)] ?? { x: 45_000, z: 0, r: 4800 };
        const a = zar() * PI2;
        const d = ref.r * 0.45 + ekMesafe * (0.4 + zar() * 0.6);
        return { x: Math.round(ref.x + Math.cos(a) * d), z: Math.round(ref.z + Math.sin(a) * d) };
    };

    // 1. Kadim Kasa (Harmonik Kilit Bulmacası) — her sistemde 1 adet (Tab ile açılır veya yakınlaşma)
    {
        const p = yerSec(0, 1800);
        const dugumler: ObjDugum[] = [1, 2, 3].map((sira) => {
            const a = ((sira - 1) / 3) * PI2 + 0.4;
            return {
                id: `rez_${sira}`,
                tur: 'rezonator',
                x: Math.round(p.x + Math.cos(a) * 380),
                z: Math.round(p.z + Math.sin(a) * 380),
                can: 100,
                maxCan: 100,
                aktif: false,
                etiket: String(sira),
            };
        });
        out.push({
            id: `${sis.kod}/olay_kasa`,
            tur: 'kasa',
            ad: OBJ_ADI.kasa,
            x: p.x, z: p.z,
            gizli: !erken,
            durum: 'bekliyor',
            ilerleme: 0, sure: 0, carpan: 1, korsan: false,
            vx: 0, vz: 0, hedefX: p.x, hedefZ: p.z, rotaIndeks: 0,
            izler: [], dugumler, icT: 0, yarikR: 0,
        });
    }

    // 2. Canlı NPC Kervanı (Gezegenler arası fiziksel rota)
    if (gezegenler.length >= 2) {
        const bas = sys.hanPos ?? gezegenler[0].pos;
        const hed = gezegenler[Math.min(1, gezegenler.length - 1)].pos;
        const kargoCan = Math.round(1100 * canOlcek);
        const dugumler: ObjDugum[] = [0, 1, 2].map(i => ({
            id: `kargo_${i + 1}`,
            tur: 'kargo',
            x: Math.round(bas.x + (i - 1) * 70),
            z: Math.round(bas.z + 120),
            can: kargoCan,
            maxCan: kargoCan,
            aktif: true,
        }));
        out.push({
            id: `${sis.kod}/olay_kervan`,
            tur: 'kervan',
            ad: OBJ_ADI.kervan,
            x: Math.round(bas.x + 1800),
            z: Math.round(bas.z + 1800),
            gizli: false,
            durum: 'bekliyor',
            ilerleme: 0, sure: 0, carpan: 1, korsan: false,
            vx: 0, vz: 0, hedefX: Math.round(hed.x), hedefZ: Math.round(hed.z), rotaIndeks: 1,
            izler: [], dugumler, icT: 0, yarikR: 0,
        });
    }

    // 3. Çok Parçalı Dev Kruvazör Enkazı (2-3 Jeneratör → Çekirdek → 20 sn erime)
    {
        const p = yerSec(1, 2100);
        const jenSayi = sv >= 5 ? 3 : 2;
        const jenCan = Math.round(1400 * canOlcek);
        const dugumler: ObjDugum[] = [];
        for (let i = 0; i < jenSayi; i++) {
            const a = (i / jenSayi) * PI2 + 0.3;
            dugumler.push({
                id: `jen_${i + 1}`,
                tur: 'jenerator',
                x: Math.round(p.x + Math.cos(a) * 280),
                z: Math.round(p.z + Math.sin(a) * 280),
                can: jenCan,
                maxCan: jenCan,
                aktif: true,
            });
        }
        dugumler.push({
            id: 'cekirdek',
            tur: 'cekirdek',
            x: p.x,
            z: p.z,
            can: Math.round(2200 * canOlcek),
            maxCan: Math.round(2200 * canOlcek),
            aktif: false,
        });
        out.push({
            id: `${sis.kod}/olay_kruvazor`,
            tur: 'kruvazor',
            ad: OBJ_ADI.kruvazor,
            x: p.x, z: p.z,
            gizli: false,
            durum: 'bekliyor',
            ilerleme: 0, sure: 0, carpan: 1, korsan: false,
            vx: 0, vz: 0, hedefX: p.x, hedefZ: p.z, rotaIndeks: 0,
            izler: [], dugumler, icT: 0, yarikR: 0,
        });
    }

    // 4. Çöküş Yarığı (PoE Breach — öldürdükçe genişler, yoksa daralır)
    {
        const p = yerSec(2, 2400);
        out.push({
            id: `${sis.kod}/olay_yarik`,
            tur: 'yarik',
            ad: OBJ_ADI.yarik,
            x: p.x, z: p.z,
            gizli: false,
            durum: 'bekliyor',
            ilerleme: 0, sure: 45, carpan: 1, korsan: false,
            vx: 0, vz: 0, hedefX: p.x, hedefZ: p.z, rotaIndeks: 0,
            izler: [], dugumler: [], icT: 0, yarikR: 280,
        });
    }

    // 5. Halka Arenası (PoE Ultimatum — 1..5 tur, tur sonu Çık & Al veya Sonraki Tur ×2)
    {
        const p = yerSec(3, 2200);
        out.push({
            id: `${sis.kod}/olay_arena`,
            tur: 'arena',
            ad: OBJ_ADI.arena,
            x: p.x, z: p.z,
            gizli: false,
            durum: 'bekliyor',
            ilerleme: 0, sure: 0, carpan: 1, korsan: false,
            vx: 0, vz: 0, hedefX: p.x, hedefZ: p.z, rotaIndeks: 0,
            izler: [], dugumler: [], icT: 0, yarikR: 650,
            turNo: 0, havuzKredi: 0, havuzParca: 0,
        });
    }

    // 6a. Sinyal Kulesi Kuşatması (60 sn 3 yönlü kuşatma · kule 3B can halkası)
    {
        // Kuşağın üstünde, damarın balonundan uzakta (dönüş yönünün gerisinde: kuşak ondan uzaklaşır)
        const belt = sys.belts[0], R = belt?.orbit.radius ?? 1, a = belt ? Math.atan2(belt.pos.z, belt.pos.x) - Math.sign(belt.orbit.speed) * 10_500 / R : 0;
        const p = belt ? { x: Math.round(Math.cos(a) * R), z: Math.round(Math.sin(a) * R) } : yerSec(4, 1900);
        const kuleCan = Math.round(6500 * canOlcek);
        out.push({
            id: `${sis.kod}/olay_kule`,
            tur: 'kule',
            ad: OBJ_ADI.kule,
            x: p.x, z: p.z,
            gizli: false,
            durum: 'bekliyor',
            ilerleme: 0, sure: 60, carpan: 1, korsan: false,
            vx: 0, vz: 0, hedefX: p.x, hedefZ: p.z, rotaIndeks: 0,
            izler: [],
            dugumler: [{
                id: 'kule_0',
                tur: 'kule_govde',
                x: p.x,
                z: p.z,
                can: kuleCan,
                maxCan: kuleCan,
                aktif: true,
            }],
            icT: 0, yarikR: 0,
        });
    }

    // 6b. İz Sürme (Adlı Elit devriyesi — yavaş pürüzsüz hareket + parlayan radar izleri)
    if (gezegenler.length >= 2) {
        const bas = gezegenler[gezegenler.length - 1].pos;
        const hed = gezegenler[0].pos;
        const hedefAd = AV_ADLARI[Math.floor(zar() * AV_ADLARI.length) % AV_ADLARI.length];
        out.push({
            id: `${sis.kod}/olay_iz_surme`,
            tur: 'iz_surme',
            ad: `İz Sürme · ${hedefAd}`,
            x: Math.round(bas.x + 2200),
            z: Math.round(bas.z - 2200),
            gizli: !erken,
            durum: 'bekliyor',
            ilerleme: 0, sure: 0, carpan: 1, korsan: false,
            vx: 0, vz: 0, hedefX: Math.round(hed.x), hedefZ: Math.round(hed.z), rotaIndeks: 0,
            izler: [], dugumler: [], icT: 0, yarikR: 0,
        });
    }

    // 6b. Gizli Kara Borsa (3 Lanetli Destek + Kaçak Halka — Tab ile keşfedilir)
    {
        const p = yerSec(4, 3400);
        const nadir: Nadirlik = sv >= 12 ? 3 : sv >= 6 ? 2 : 1;
        const fiyatOlcek = Math.round(1 + (sv - 1) * 0.25);
        const karaborsa: KaraBorsaSatiri[] = [
            {
                tur: 'kanliGuc', ad: 'Kararsız Güç', n: nadir, alindi: false,
                fiyat: 950 * fiyatOlcek,
                aciklama: '+%120 hasar · her atışta kalkanın %4\'ünü yer',
            },
            {
                tur: 'asiriIvme', ad: 'Aşırı İvme', n: nadir, alindi: false,
                fiyat: 900 * fiyatOlcek,
                aciklama: '+%80 atış hızı · -%30 menzil',
            },
            {
                tur: 'cokusKirigi', ad: 'Çöküş Kırığı', n: nadir, alindi: false,
                fiyat: 1050 * fiyatOlcek,
                aciklama: '+%40 kritik şansı · her atış +12 ısı',
            },
            {
                tur: 'halka', halkaTur: 'sessiz', ad: 'Sessiz Kaçakçı Halkası', n: 2, alindi: false,
                fiyat: 1950,
                aciklama: HALKALAR.sessiz.aciklama,
            },
            {
                tur: 'halka', halkaTur: 'asiri', ad: 'Aşırı Yük Halkası', n: 3, alindi: false,
                fiyat: 2300,
                aciklama: HALKALAR.asiri.aciklama,
            },
        ];
        out.push({
            id: `${sis.kod}/olay_karaborsa`,
            tur: 'karaborsa',
            ad: OBJ_ADI.karaborsa,
            x: p.x, z: p.z,
            gizli: true,
            durum: 'bekliyor',
            ilerleme: 0, sure: 0, carpan: 1, korsan: false,
            vx: 0, vz: 0, hedefX: p.x, hedefZ: p.z, rotaIndeks: 0,
            izler: [], dugumler: [], karaborsa, icT: 0, yarikR: 0,
        });
    }

    // 7. Kopan Kargo (Çekici Işın: 3 sürüklenen kapsülü yanma noktasından çapaya çek — çekerken silah kilitli)
    {
        const p = yerSec(1, 3100);
        const a = zar() * PI2;
        const hx = Math.round(p.x + Math.cos(a) * 1100);
        const hz = Math.round(p.z + Math.sin(a) * 1100);
        const mx = (p.x + hx) * 0.5, mz = (p.z + hz) * 0.5;
        const dugumler: ObjDugum[] = [0, 1, 2].map(i => {
            const perp = a + Math.PI / 2;
            const yan = (i - 1) * 150;
            return {
                id: `sk_${i}`,
                tur: 'suruklenen_kargo',
                x: Math.round(mx + Math.cos(perp) * yan),
                z: Math.round(mz + Math.sin(perp) * yan),
                can: 100, maxCan: 100, aktif: true, etiket: 'drift',
            };
        });
        out.push({
            id: `${sis.kod}/olay_kopan_kargo`,
            tur: 'kopan_kargo',
            ad: OBJ_ADI.kopan_kargo,
            x: p.x, z: p.z,
            gizli: false,
            durum: 'bekliyor',
            ilerleme: 0, sure: 0, carpan: 1, korsan: false,
            vx: 0, vz: 0, hedefX: hx, hedefZ: hz, rotaIndeks: 0,
            izler: [], dugumler, icT: 0, yarikR: 240,
        });
    }

    // 8. Sessiz Geçiş (3 dönen 60° sensör kulesi — ateş/hız koniyi +%40 genişletir, alarmsız tam gizlilik bonusu)
    {
        const p = yerSec(2, 3300);
        const dugumler: ObjDugum[] = [];
        for (let i = 0; i < 3; i++) {
            const a = (i / 3) * PI2;
            dugumler.push({
                id: `skule_${i}`,
                tur: 'sensor_kule',
                x: Math.round(p.x + Math.cos(a) * 360),
                z: Math.round(p.z + Math.sin(a) * 360),
                can: 100, maxCan: 100, aktif: true,
                etiket: (a + 1.1).toFixed(2),
            });
            const ga = a + Math.PI / 3;
            dugumler.push({
                id: `sgan_${i}`,
                tur: 'enkaz_ganimet',
                x: Math.round(p.x + Math.cos(ga) * 185),
                z: Math.round(p.z + Math.sin(ga) * 185),
                can: 100, maxCan: 100, aktif: true,
            });
        }
        out.push({
            id: `${sis.kod}/olay_sessiz_gecis`,
            tur: 'sessiz_gecis',
            ad: OBJ_ADI.sessiz_gecis,
            x: p.x, z: p.z,
            gizli: false,
            durum: 'bekliyor',
            ilerleme: 0, sure: 0, carpan: 1, korsan: false,
            vx: 0, vz: 0, hedefX: p.x, hedefZ: p.z, rotaIndeks: 0,
            izler: [], dugumler, icT: 0, yarikR: 440, alarm: false,
        });
    }

    // 9. Tutulma Enkazı (sürüklenen gölge diski: içeride gizlilik ama kalkan dolmaz; her kasa -%12 hız → 13,5 km dışına kaç)
    {
        const p = yerSec(3, 3400);
        const dugumler: ObjDugum[] = [0, 1, 2].map(i => {
            const a = (i / 3) * PI2 + 0.4;
            return {
                id: `tkasa_${i}`,
                tur: 'enkaz_ganimet',
                x: Math.round(p.x + Math.cos(a) * 210),
                z: Math.round(p.z + Math.sin(a) * 210),
                can: 100, maxCan: 100, aktif: true,
            };
        });
        out.push({
            id: `${sis.kod}/olay_tutulma`,
            tur: 'tutulma',
            ad: OBJ_ADI.tutulma,
            x: p.x, z: p.z,
            gizli: false,
            durum: 'bekliyor',
            ilerleme: 0, sure: 0, carpan: 1, korsan: false,
            vx: 0, vz: 0, hedefX: p.x - 420, hedefZ: p.z, rotaIndeks: 0,
            izler: [], dugumler, icT: 0, yarikR: 520,
        });
    }

    return out;
}

/** Hareketli objektifleri (kervan, iz_surme) yavaş ve pürüzsüz ilerletir. */
export function hareketliObjAdimi(obj: ObjektifDurum, sys: StarSystem, dt: number, sakin = false): void {
    if (obj.durum === 'tamam' || obj.durum === 'basarisiz') return;
    if (obj.tur !== 'kervan' && obj.tur !== 'iz_surme') return;
    // Yavaş ve takip edilebilir hızlar (kervan 125 br/sn, iz_surme 175 br/sn; aktif savaşta duraklar)
    const hiz = obj.tur === 'kervan'
        ? (obj.durum === 'aktif' ? 95 : 125)
        : (obj.durum === 'aktif' ? 0 : 175);

    const dx = obj.hedefX - obj.x, dz = obj.hedefZ - obj.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 1400) {
        const hedefler = [
            ...(sys.hanPos ? [sys.hanPos] : []),
            ...sys.planets.map(p => p.pos),
        ];
        if (hedefler.length > 0) {
            obj.rotaIndeks = (obj.rotaIndeks + 1) % hedefler.length;
            obj.hedefX = Math.round(hedefler[obj.rotaIndeks].x);
            obj.hedefZ = Math.round(hedefler[obj.rotaIndeks].z);
        }
    } else if (dist > 1 && hiz > 0) {
        obj.vx = (dx / dist) * hiz;
        obj.vz = (dz / dist) * hiz;
        obj.x += obj.vx * dt;
        obj.z += obj.vz * dt;
    }

    // Kervan kargo kapsüllerini gövdeyle birlikte taşı
    if (obj.tur === 'kervan') {
        const yon = Math.atan2(obj.vx || 1, obj.vz || 0);
        const sx = Math.sin(yon), sz = Math.cos(yon);
        const lx = -sz, lz = sx;
        obj.dugumler.forEach((d, i) => {
            const yan = (i - 1) * 76;
            d.x = Math.round(obj.x - sx * 65 + lx * yan);
            d.z = Math.round(obj.z - sz * 65 + lz * yan);
        });
    }

    // İz Sürme: parlayan sensör izleri bırakır
    if (obj.tur === 'iz_surme') {
        obj.icT += dt;
        if (obj.icT >= (sakin ? 5.5 : 3.5)) {
            obj.icT = 0;
            obj.izler.push([Math.round(obj.x), Math.round(obj.z), 36]);
            if (obj.izler.length > (sakin ? 5 : 10)) obj.izler.shift();
        }
        for (let i = obj.izler.length - 1; i >= 0; i--) {
            obj.izler[i][2] -= dt;
            if (obj.izler[i][2] <= 0) obj.izler.splice(i, 1);
        }
    }
}

export function objPaketle(o: ObjektifDurum, oyuncuX: number, oyuncuZ: number): ObjPaket {
    const dist = Math.hypot(o.x - oyuncuX, o.z - oyuncuZ);
    const yakin = dist < 9500;
    const hareketli = o.tur === 'kervan' || o.tur === 'iz_surme';
    const yardimci = o.tur === 'kopan_kargo' || o.tur === 'tutulma';
    return {
        id: o.id,
        tur: o.tur,
        ad: o.ad,
        x: Math.round(o.x * 10) / 10,
        z: Math.round(o.z * 10) / 10,
        vx: hareketli ? Math.round(o.vx * 10) / 10 : undefined,
        vz: hareketli ? Math.round(o.vz * 10) / 10 : undefined,
        hx: yardimci ? Math.round(o.hedefX) : undefined,
        hz: yardimci ? Math.round(o.hedefZ) : undefined,
        d: o.durum === 'aktif' ? 'a' : o.durum === 'durak' ? 'p' : o.durum === 'tamam' ? 't' : o.durum === 'basarisiz' ? 'f' : 'b',
        il: Math.round(o.ilerleme * 100) / 100,
        sr: Math.round(o.sure * 10) / 10,
        cp: Math.round(o.carpan * 100) / 100,
        kr: (o.korsan || o.alarm) ? 1 : 0,
        yr: Math.round(o.yarikR),
        tn: o.turNo,
        dg: yakin
            ? o.dugumler.map(g => [g.id, g.tur, Math.round(g.x), Math.round(g.z), Math.round((g.can / Math.max(1, g.maxCan)) * 100), g.aktif ? 1 : 0, g.etiket])
            : [],
        iz: o.tur === 'iz_surme' && o.izler.length ? o.izler.map(z => [z[0], z[1], Math.round(z[2])]) : undefined,
        kb: o.tur === 'karaborsa' && dist < 900 ? o.karaborsa : undefined,
    };
}
