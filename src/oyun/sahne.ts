// Sahne: sunucunun dünyasını çizer, hiçbir şeyi değiştirmez.
// Gök (yıldız, gezegenler) ayrı geçişte, oyun düzlemi üstte (gok.ts).
// Sürü ve Kredi InstancedMesh: 500 düşman birkaç çizim çağrısı. Mermi,
// patlama, şimşek ve halka efektleri havuzdan gelir — kare başına yeni
// malzeme/doku yok.

import * as THREE from 'three';
import type { FlareKaynak } from './flareKaynak';
import { GokKatmani, type GokDunya } from './gok';
import { ALAN, ALAN_RENK, AlanVfx, alanIstegi } from './alanVfx';
import { YildizIsigi } from './isik';
import { uzayPaleti } from './uzayArka';
import { SuruCizim, Y_SURU, buyukIsik, buyukKur, gemiGovdesi, muhafizGovdesi, kristalIsik, parlama, type BuyukGovde } from './dusmanCizim';
import { fitTo } from './cizim';
import { gemiTanim } from '../../shared/oyun/parca';
import { MermiCizim, N_RENK, VurusParlamasi, type Gudumlu } from './mermiCizim';
import { MODEL, modelKur } from './modeller';
import { muhafizKodu } from '../../shared/oyun/muhafiz';
import { silahlariTak } from './silah3d';
import { istasyonKur, sondur } from './yapilar';
import { KuyuCizim } from './kuyuCizim';
import { IsaretVfx } from './isaretVfx';
import { KalkanVfx } from './kalkanVfx';
import { generateSystem, sistemKonumlari, type Planet, type StarSystem } from '../../shared/oyun/sistem';
import { D } from '../../shared/oyun/denge';
import { ALAN_KODU, OLUM_KODU, SILAH_KODU, dronKonumu, type Olay } from '../../shared/oyun/dunya';
import { DUSMAN_BAYRAK, type DurumPaketi, type OyuncuSatiri } from '../../shared/oyun/ag';
import { sistemBul, sistemUret } from '../../shared/oyun/galaksi';
import { hizliOran } from '../../shared/oyun/ucus';
import { ekCoz } from '../../shared/oyun/ekler';
import { EkVfx } from './ekVfx';
import { MADENLER, MADEN_TURLERI, type MadenTur } from '../../shared/oyun/maden';
import { parlamaSuresi } from '../../shared/oyun/damar';
import { KivilcimHavuzu } from '../vfx/KivilcimHavuzu';
import type { VfxTextureAtlas } from '../vfx/ProceduralVfxTextures';
import { GemiTepki } from './gemiTepki';
import { SupercruiseVfx } from './supercruiseVfx';
import { OLUM_BEKLE, PatlamaVfx } from './patlamaVfx';
import { Donma, parlamaAz } from '../vfx/sarsinti';
import { ses } from './ses';
import { DekorCizim } from './dekorCizim';
import { ObjektifCizim } from './objektifCizim';
import { buildGemi3D, gemi3DGuncelle, gemiParcalari, gemiYaricap, type Gemi3DKaydi, type GemiParca } from './gemiler3d';
import type { HalkaTur } from '../../shared/oyun/halka';
import type { Istemci, SuruG } from './istemci';
import type { TahminDurum } from './tahmin';
import { YerdekiCizim } from './yerdekiCizim';

export const Y = 14;                // gemilerin düzlemden yüksekliği (tıklama da bu düzleme düşer)
/** Eşsiz parçanın rengi (etiketiyle aynı: oyun.css --essiz). */
export const ESSIZ_RENK = 0xff5a6e;
/** Yerdeki parçanın ışığı, nadirliğe göre: kıvılcım (px) ve sütun (br). Son satır Eşsiz. */
const PARCA_ISIK = [
    { zerre: 14, boy: 0, en: 0, guc: 0 },
    { zerre: 24, boy: 0, en: 0, guc: 0 },
    { zerre: 30, boy: 170, en: 18, guc: 0.9 },
    { zerre: 38, boy: 290, en: 27, guc: 1.4 },
    { zerre: 52, boy: 430, en: 38, guc: 2.0 },
    { zerre: 60, boy: 480, en: 42, guc: 2.3 },
] as const;
const MADEN_RENK = Object.fromEntries(MADEN_TURLERI.map(m => [m, new THREE.Color(MADENLER[m].renk)])) as Record<MadenTur, THREE.Color>;
// ---------------------------------------------------------------- sürü

/** Küçük düşman yarıçapı: Avcı biraz iri. */
const kucukYaricap = (s: SuruG) => (s.bayrak & DUSMAN_BAYRAK.avci ? D.AVCI.yaricap : D.GEZGIN.yaricap);

// ---------------------------------------------------------------- oyuncu gemisi

interface GemiCizim {
    g: THREE.Group;
    model: THREE.Object3D;
    dronlar: THREE.Object3D[];
    tepki: GemiTepki;
    vx: number; vz: number;
    /** Ateşte geri tepme (br), 90 ms'de söner. */
    tepme: number;
    rec: Gemi3DKaydi;
    /** Son görülen kalkan ve can oranı: sıfıra düştüğü an kırılma, dörtte birin altına indiği an uyarı oynar. */
    kal: number;
    canOran: number;
    yon: number;
    /** Yalnız 3B modelin görsel dönüş açısı (fizik ve girdiyi hiç geciktirmez). */
    gorselYon: number;
    x: number; z: number;
    /** Yeni takılan parçalar dışarıdan gelip kenetlenir. */
    montaj?: { yeni: GemiParca[]; t: number; kenet: boolean };
}

/** Parçanın geldiği yön (boy 1), yolda duruşu ve kenedin yeri. */
const MONTAJ: Record<GemiParca, { yol: [number, number, number]; don: [number, number, number]; kenet: [number, number, number] }> = {
    cekirdek: { yol: [0, 0, 0], don: [0, 0, 0], kenet: [0, 0, 0] },
    govde: { yol: [0, 0.15, -1.7], don: [-0.25, 0, 0.1], kenet: [0, 0.02, -0.1] },
    kanat_sag: { yol: [-1.5, 0.3, -0.25], don: [0, -0.35, 0.7], kenet: [-0.09, 0.01, -0.12] },
    kanat_sol: { yol: [1.5, 0.3, -0.25], don: [0, 0.35, -0.7], kenet: [0.09, 0.01, -0.12] },
    bicak: { yol: [0.7, 0.35, 1.5], don: [0.3, 0.3, -0.5], kenet: [0.12, 0.01, 0.04] },
    top: { yol: [-0.7, 0.35, 1.5], don: [0.3, -0.3, 0.5], kenet: [-0.11, 0.01, 0.05] },
};
const MONTAJ_BEKLE = 0.8, MONTAJ_GEL = 1.6;

function gemiKur(gemiId = 1, halkaTur: HalkaTur = 'kervan', adalar = 0): GemiCizim {
    const rec = buildGemi3D(gemiId, halkaTur, adalar);
    return { g: rec.g, model: rec.model, dronlar: [], tepki: new GemiTepki(), vx: 0, vz: 0, tepme: 0, rec, kal: 0, canOran: 0, yon: 0, gorselYon: 0, x: 0, z: 0 };
}

const fark = (a: number, b: number) => {
    let d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
};

// ---------------------------------------------------------------- sahne

export interface BenimGemi { x: number; z: number; yon: number; hareket: boolean }

export class Sahne {
    readonly gok = new GokKatmani();
    private suru!: SuruCizim;
    private yerdeki!: YerdekiCizim;
    private patlama!: PatlamaVfx;
    private gemiler = new Map<string, GemiCizim>();
    private buyukler = new Map<number, { g: THREE.Group; govde: BuyukGovde; x: number; z: number; yon: number; boss: boolean; onAci: number; vurus: { value: number }; yari: number; evre: number }>();
    private kalkan = new KalkanVfx();
    private enkazlar = new Map<string, { g: THREE.Group; wx: number; wz: number }>();
    private alan!: AlanVfx;
    /** Önceki karede duran alanlar: yenisi belirince uyarı sesi. */
    private alanlar = new Set<number>();
    private havuz!: KivilcimHavuzu;
    /** Parçacıkların saati: sunucu saati düzeltilirken geri sıçrayabilir. */
    private saat = 0;
    private gorulenParca = new Set<number>();
    private mayinlar = new Map<number, { m: THREE.Group; matlar: THREE.MeshStandardMaterial[]; wx: number; wz: number }>();
    private sonZincir = 0;
    /** Vurulabilen pilotların gölge id'si → pilot id'si. */
    private golge = new Map<number, string>();
    private benId: string | null = null;
    private dikkatler: { x: number; z: number; bitis: number }[] = [];
    private ekler!: EkVfx;
    private ucanKredi: { x: number; z: number; kim: string; t: number; m?: MadenTur }[] = [];
    private mermiler!: MermiCizim;
    /** Kamerayı sarsan olaylar: dünya konumu, travma, ekranı büken dalga. main.ts bağlar. */
    onEtki: PatlamaVfx['onEtki'] = () => { /* bağlanana kadar yok */ };
    /** Yeni sistem kuruldu (ışık ve yansıma değişti). */
    onKuruldu: () => void = () => { /* bağlanana kadar yok */ };
    private vurus = new VurusParlamasi();
    private donma = new Donma();
    /** Ölen büyükler patlayana kadar sahnede kalır: donar ya da içine çekilir. */
    private olenler = new Map<number, { bas: number; sure: number }>();
    /** Son kritik ya da arkadan vuruş (ms): isabet kıvılcımı büyür, arkadan ise kehribar saçar. */
    private kritik = new Map<string | number, { t: number; arkadan: boolean }>();
    private istasyon: THREE.Group | null = null;
    private istasyonKodu = '';
    private kuyu!: KuyuCizim;
    private isaretler!: IsaretVfx;
    private ekran = new THREE.Vector2();
    private isik: YildizIsigi;
    private kurulanSis = '';
    private sys: StarSystem | null = null;
    private gokDunya: GokDunya | null = null;
    private scVfx!: SupercruiseVfx;
    private objCiz!: ObjektifCizim;
    private dekor!: DekorCizim;
    /** Açılışta kendi motorum henüz sönük. */
    motorSonuk = false;
    /** Son ölümde kalan ekipmanım (kayıttan). */
    private kivilcim = 0;
    private suruPatlama = 0;
    private gorunenBen = new THREE.Vector3();
    /** Floating Origin: her kare kendi gemimizin dünya konumu (tüm 3B çizim bundan çıkarılır). */
    ox = 0;
    oz = 0;
    private m4 = new THREE.Matrix4();
    private q = new THREE.Quaternion();
    private v = new THREE.Vector3();
    private bir = new THREE.Vector3(1, 1, 1);
    private yukari = new THREE.Vector3(0, 1, 0);
    private _seenStr = new Set<string>();
    private _seenNum = new Set<number>();

    constructor(private sahne: THREE.Scene, r: THREE.WebGLRenderer, private ist: Istemci) {
        this.isik = new YildizIsigi(sahne, r);
    }

    /** Modeller önceden yüklenmiş olmalı (fitTo yedek kutuyu ölçmesin). */
    init(atlas: VfxTextureAtlas): void {
        this.sahne.background = null;
        this.suru = new SuruCizim(this.sahne);
        this.yerdeki = new YerdekiCizim(this.sahne);
        this.alan = new AlanVfx(this.sahne);
        this.havuz = new KivilcimHavuzu(this.sahne);
        this.ekler = new EkVfx(this.havuz, this.kalkan);
        this.patlama = new PatlamaVfx(this.sahne, this.havuz);
        this.kuyu = new KuyuCizim(this.sahne);
        this.patlama.onEtki = (...a) => this.onEtki(...a);
        this.mermiler = new MermiCizim(this.sahne, this.havuz);
        this.mermiler.onIsabet = m => this.isabet(m);
        this.mermiler.onSiyirma = (x, z) => ses.cal('siyirma', { x, z });
        this.sahne.add(this.gok.uzay.toz);
        this.scVfx = new SupercruiseVfx(this.sahne, atlas);
        this.isaretler = new IsaretVfx(this.sahne, this.gok.sahne);
        this.objCiz = new ObjektifCizim(this.sahne);
        this.dekor = new DekorCizim(this.sahne);

    }

    /**
     * Sistem değişti: gök yeniden kurulur, eski sistemin her şeyi sökülür.
     *
     * shortcut: gök sistem üreticisinden gelir ama yerler sabit: yıldız uzakta,
     * bir gezegen oyun alanının kıyısında (savaşın arkasını doldurup okunmaz
     * yapmasın), öbürleri ufukta. Yer türüne özel gök istenirse burası değişir.
     */
    /** Sistem değişti: 1:1 gerçek yıldız sistemi kurulur, eski sistemin nesneleri sökülür. */
    private sistemKur(d: DurumPaketi): void {
        if (!d.w.sis) return;
        this.kurulanSis = d.w.sis;
        const sis = sistemBul(d.w.sis);
        const s = sis ? sistemUret(sis) : generateSystem(d.w.tohum);
        sistemKonumlari(s, d.w.t);
        this.sys = s;
        this.gokDunya = {
            seed: sis?.tohum ?? d.w.tohum,
            bolge: sis?.bolge ?? 'yol',
            star: s.star,
            planets: s.planets,
            moons: s.moons,
            belts: s.belts,
            t: d.w.t,
            velX: 0,
            velZ: 0,
            ftlOran: 0,
        };
        this.isik.sistem(s.star, uzayPaleti(s.star.kind, this.gokDunya.bolge));

        for (const c of this.gemiler.values()) {
            this.sahne.remove(c.g);
            for (const m of c.dronlar) this.sahne.remove(m);
        }
        this.gemiler.clear();
        for (const g of this.buyukler.values()) this.sahne.remove(g.g);
        this.buyukler.clear();
        for (const e of this.enkazlar.values()) this.sahne.remove(e.g);
        this.enkazlar.clear();
        this.mermiler.temizle();
        if (this.istasyon) { this.sahne.remove(this.istasyon); this.istasyon = null; this.istasyonKodu = ''; }
        this.ucanKredi.length = 0;
        this.suru.temizle();
        this.onKuruldu();
    }

    // ---------------------------------------------------------------- olaylar

    olaylar(d: DurumPaketi, benId: string | null): void {
        if (d.w.sis && d.w.sis !== this.kurulanSis && d.gx.yd <= 0) this.sistemKur(d);
        this.kivilcim = Math.min(this.kivilcim + 12, 40);
        this.suruPatlama = 30;
        if (document.hidden) return;   // kare çizilmezken biriken mermi ve patlama dönünce hep birden parlamasın
        for (const o of d.ol) this.olay(o, d, benId);
    }

    private olay(o: Olay, d: DurumPaketi, benId: string | null): void {
        switch (o[0]) {
            case 'tarama':
                if (o[1].startsWith('k:')) { this.patlama.dalga(o[2], o[3], 240, 0x9fd8ff, 0.5); break; }   // kaptan sıçradı
                this.patlama.dalga(o[2], o[3], 1500, ALAN_RENK.sensor, 0.9);
                if (o[1] === benId) ses.tarama();
                break;
            case 'a': {
                const [, kaynak, vurulan, kod, n, ek] = o, hedef = this.golge.get(vurulan as number) ?? vurulan;
                let k: { x: number; z: number } | null;
                if (kod === SILAH_KODU.dron && typeof kaynak === 'string') {
                    const g = this.gemiler.get(kaynak);
                    const sat = d.g.find(x => x.id === kaynak);
                    k = g && sat ? dronKonumu(g, d.w.t, ek, Math.max(1, sat.dr)) : null;
                } else k = this.konum(kaynak, d, benId);
                const h = this.konum(hedef, d, benId);
                if (!k || !h) break;
                let ox = k.x, oz = k.z;
                if (kod === SILAH_KODU.lazer && ek > 0) {
                    const dx = h.x - k.x, dz = h.z - k.z, l = Math.hypot(dx, dz) || 1;
                    const kay = (ek % 2 ? 1 : -1) * Math.ceil(ek / 2) * 11;
                    ox += -dz / l * kay;
                    oz += dx / l * kay;
                }
                this.atis(ox, oz, kaynak, hedef, h, kod, n, ek);
                if (kaynak === benId) {
                    if (kod === SILAH_KODU.roket) ses.roket();
                    else if (kod === SILAH_KODU.lazer && ek === 0) ses.lazer();
                } else if (ek === 0) {
                    if (kod === SILAH_KODU.roket) ses.roket(k);
                    else if (kod === SILAH_KODU.lazer) ses.lazer(k);
                    else if (kod === SILAH_KODU.dusman) ses.cal('dusman_ates', k);
                }
                break;
            }
            case 'z': {
                const [, id, x, z, vx, vz, omur, tur] = o, v = Math.hypot(vx, vz) || 1;
                this.mermiler.duz(id, x, z, vx, vz, omur, tur);
                ses.cal('dusman_ates', { x, z }, tur === 2 ? 1.5 : 1);
                this.namlu(x + vx / v * [12, 34, 70][tur], z + vz / v * [12, 34, 70][tur], vx / v, vz / v, tur === 2 ? 0x7affcf : 0xc890ff, [8, 12, 20][tur]);
                break;
            }
            case 'Z': {
                const m = this.mermiler.bitir(o[1]);
                if (!m) break;
                let en: string | null = null, enD = 90;
                for (const [id, g] of this.gemiler) { const u = Math.hypot(g.x - m.x, g.z - m.z); if (o[2] === 1 && u < enD) { enD = u; en = id; } }
                const g = en ? this.gemiler.get(en)! : m;
                this.isabet({ x: g.x - m.vx, z: g.z - m.vz, hedef: en ?? '', tx: g.x, tz: g.z, kod: m.tur === 2 ? SILAH_KODU.boss : SILAH_KODU.dusman, n: 0 });
                break;
            }
            case 'b': {
                const [, x, z, r, kod] = o;
                const sicrama = kod === ALAN_KODU.sicrama;
                const yer = { x, z };
                if (kod === ALAN_KODU.kristal) {
                    const maden = MADEN_TURLERI[(d.dm?.[0] ?? 1) - 1], zincir = Math.round((r - 60) / 14), renk = MADEN_RENK[maden].getHex();
                    this.patlama.kristal(x, z, renk, zincir);
                    if (maden === 'iridyum') this.patlama.dalga(x, z, 420, renk, 2, true);   // çekiyor
                    ses.cal('kristal_kir', yer, 1, 1 + 0.06 * zincir);
                    break;
                }
                if (kod === ALAN_KODU.sok) ses.sok(yer);
                else if (kod === ALAN_KODU.boss) ses.cal('alan_patla', yer);
                else if (kod === ALAN_KODU.savusturma) { ses.cal('isabet_kalkan', yer, 1.3); ses.kritik(yer); }
                else if (kod === ALAN_KODU.iptal) ses.cal('isabet_kalkan', yer);
                else if (kod === ALAN_KODU.sersem) { ses.cal('isabet_kalkan', yer, 1.3); ses.kritik(yer); }
                if (kod === ALAN_KODU.patlama) {
                    this.patlama.patlatici(x, z, r);
                    ses.patlama('kucuk', yer);
                } else if (kod === ALAN_KODU.roket || kod === ALAN_KODU.mayin) {
                    this.patlama.dalga(x, z, Math.max(46, r), kod === ALAN_KODU.roket ? 0x6fe8ff : 0xffb84d);
                    ses.patlama('kucuk', yer);
                } else if (kod === ALAN_KODU.sersem) this.patlama.dalga(x, z, r, 0xffd26a, 0.4);
                else if (kod === ALAN_KODU.iptal) this.patlama.dalga(x, z, r, 0x9fd8ff, 0.32, true);   // bozulan alan içine çöker
                else if (kod === ALAN_KODU.savusturma) {
                    this.patlama.dalga(x, z, r, 0xffffff, 0.4);
                    const gm = [...this.gemiler.values()].find(c => Math.hypot(c.x - x, c.z - z) < 60);
                    if (gm) this.kalkan.darbe(gm.g, gm.yon, 48);
                    if (Math.hypot(x - this.ox, z - this.oz) < 60) this.onEtki(x, z, 0.25, 0.35);
                } else {
                    // Bana isabet eden büyük alan ekranı sarsar
                    if (kod === ALAN_KODU.boss && d.ol.some(q => q[0] === 'v' && q[1] === benId && q[5] === -1)) this.onEtki(this.ox, this.oz, 0.6, 0.3);
                    this.patlama.dalga(x, z, r, kod === ALAN_KODU.sok ? 0x6fe8ff : kod === ALAN_KODU.enkaz ? 0xffd24a : sicrama ? 0x8fd8ff : ALAN_RENK.tehlike,
                        kod === ALAN_KODU.sok ? 0.45 : sicrama ? 0.6 : 0.35);
                }
                break;
            }
            case 'y': this.mermiler.simsek(o[1]); ses.yildirim({ x: o[1][0], z: o[1][1] }); break;
            case 'v': if (o[6]) this.kritik.set(o[1], { t: performance.now(), arkadan: o[6] === 2 }); break;
            case 'o': {
                const [, id, x, z, kod] = o;
                if (kod === OLUM_KODU.kristal) break;   // kırılışı 'b' olayında
                const kucuk = kod === OLUM_KODU.suru || kod === OLUM_KODU.avci;
                if (kucuk && this.suruPatlama-- <= 0) break;
                const boss = kod === OLUM_KODU.boss;
                if (this.buyukler.has(id)) this.olenler.set(id, { bas: performance.now(), sure: (boss ? OLUM_BEKLE.boss : OLUM_BEKLE.agir) * 1000 });
                this.patlama.olum(x, z, kucuk ? 'kucuk' : boss ? 'boss' : 'agir', kucuk ? (kod === OLUM_KODU.avci ? 46 : 36) : kod === OLUM_KODU.elit ? 130 : boss ? 300 : 100);
                ses.patlama(boss ? 'boss' : kucuk ? 'kucuk' : 'elit', { x, z });
                break;
            }
            case 'i': this.dikkatler.push({ x: o[2], z: o[3], bitis: performance.now() + 6000 }); ses.cal('tarama', { x: o[2], z: o[3] }, 0.5); break;
            case 'K': {
                const k = this.ist.krediler.get(o[1]);
                if (k && this.ucanKredi.length < 200) this.ucanKredi.push({ x: k.x, z: k.z, kim: o[2], t: 0, m: k.m });
                if (o[2] === benId) ses.kredi();
                break;
            }
        }
    }

    /** Namluda parlama ve kıvılcım, gövdede geri tepme; mermi oradan çıkar. */
    private atis(x: number, z: number, kaynak: string | number, hedef: string | number, h: { x: number; z: number }, kod: number, n: number, sira: number): void {
        const yon = Math.atan2(h.x - x, h.z - z), sn = Math.sin(yon), cs = Math.cos(yon);
        const g = typeof kaynak === 'string' ? this.gemiler.get(kaynak) : undefined, b = typeof kaynak === 'number' ? this.buyukler.get(kaynak) : undefined;
        if (g && kod !== SILAH_KODU.dron) {
            const m = g.rec.silahNamlu.get(kod === SILAH_KODU.roket ? 'roket' : 'lazer') ?? g.rec.soket.namlu[sira % g.rec.soket.namlu.length], gs = Math.sin(g.yon), gc = Math.cos(g.yon);
            x += m.x * gc + m.z * gs; z += -m.x * gs + m.z * gc;
            g.tepme = 2;
        } else if (b) { x += sn * b.yari; z += cs * b.yari; }
        this.mermiler.gudumlu({ x, z, hedef, tx: h.x, tz: h.z, kod, n });
        this.namlu(x, z, sn, cs, kod === SILAH_KODU.dusman ? 0xc890ff : 0xffe2b0, 9);
    }

    /** Namlu ağzı: iki karelik parlama ve dört kıvılcım. */
    private namlu(x: number, z: number, sn: number, cs: number, renk: number, boy: number): void {
        if (this.kivilcim < 1) return;
        this.kivilcim--;
        const r = () => Math.random() - 0.5;
        this.havuz.sac(5, i => i === 0
            ? { x, y: Y + 4, z, vx: 0, vy: 0, vz: 0, omur: 0.05, boy, uzama: 0, surtunme: 0, renk, guc: 3, tur: 2 }
            : { x, y: Y + 4, z, vx: sn * 170 + r() * 130, vy: r() * 60, vz: cs * 170 + r() * 130, omur: 0.1 + Math.random() * 0.08, boy: 0.7, uzama: 0.03, surtunme: 4, renk, guc: 1.2, tur: 0 });
    }

    private isabet(m: Gudumlu): void {
        const yon = Math.atan2(m.tx - m.x, m.tz - m.z), simdi = performance.now();
        const g = typeof m.hedef === 'string' ? this.gemiler.get(m.hedef) : undefined, b = typeof m.hedef === 'number' ? this.buyukler.get(m.hedef) : undefined;
        const yer = { x: m.tx, z: m.tz };
        if (g && g.kal > 0) { this.kalkan.darbe(g.g, yon + Math.PI, 44); ses.cal('isabet_kalkan', yer); return; }
        if (b && Math.abs(fark(b.yon, yon + Math.PI)) < b.onAci) { this.kalkan.darbe(b.g, yon + Math.PI, 52); ses.cal('isabet_kalkan', yer); return; }
        this.vurus.vur(m.hedef, simdi);
        ses.cal('isabet_govde', yer, m.hedef === '' ? 0.5 : 1);
        if (m.kod === SILAH_KODU.roket) this.patlama.dalga(m.tx, m.tz, 48, 0xffb070);
        if (this.kivilcim < 1) return;
        this.kivilcim--;
        // Vuruş yönünden geri saçılan kıvılcımlar; kritikte iki katı ve küçük dalga
        const ozel = this.kritik.get(m.hedef), buyuk = !!ozel && simdi - ozel.t < 400, kehribar = buyuk && ozel.arkadan, yari = b?.yari ?? (g ? 18 : 8);
        if (buyuk) {
            this.kritik.delete(m.hedef);
            if (typeof m.hedef === 'number') this.donma.dondur(m.hedef, 50, simdi);
            this.patlama.dalga(m.tx, m.tz, 40, kehribar ? 0xffb020 : 0xffd9a0, 0.25);
        }
        const x = m.tx - Math.sin(yon) * yari, z = m.tz - Math.cos(yon) * yari;
        this.havuz.sac(buyuk ? 21 : 11, i => {
            if (i === 0) return { x, y: Y + 3, z, vx: 0, vy: 0, vz: 0, omur: 0.07, boy: buyuk ? 16 : 9, uzama: 0, surtunme: 0, renk: 0xffe0b0, guc: 2.6, tur: 2 };
            const a = yon + Math.PI + (Math.random() - 0.5) * 2.2, v = 70 + Math.random() * 190;
            return { x, y: Y + 3, z, vx: Math.sin(a) * v, vy: (Math.random() - 0.3) * 90, vz: Math.cos(a) * v, omur: 0.14 + Math.random() * 0.24, boy: 1.0, uzama: 0.045, surtunme: 4.5, renk: kehribar ? 0xffb020 : i % 3 ? 0xffa050 : 0xfff0d0, guc: 2, tur: 0 };
        });
    }

    // ---------------------------------------------------------------- konumlar

    konum(id: string | number, d: DurumPaketi | null, benId: string | null): { x: number; z: number } | null {
        if (typeof id === 'string') {
            if (id === benId) return this.gorunenBen;
            return this.gemiler.get(id) ?? this.ist.konum(d, id);
        }
        return this.buyukler.get(id) ?? this.gemiler.get(this.golge.get(id) ?? '') ?? this.ist.konum(d, id);
    }

    // ---------------------------------------------------------------- her kare (Birleşik Floating Origin)

    guncelle(d: DurumPaketi, benId: string | null, ben: TahminDurum | null, dt: number, tSunucu: number): void {
        if (d.w.sis && d.w.sis !== this.kurulanSis && d.gx.yd <= 0) this.sistemKur(d);

        this.golge = new Map(d.g.filter(o => o.gh).map(o => [o.gh!, o.id]));
        // Floating Origin'i kendi gemimizin gerçek 64-bit konumuna kilitle
        const meSat = d.g.find(x => x.id === benId);
        if (ben) { this.ox = ben.x; this.oz = ben.z; }
        else if (meSat) { this.ox = meSat.x; this.oz = meSat.z; }

        if (this.sys && this.gokDunya) {
            sistemKonumlari(this.sys, tSunucu);
            this.gokDunya.t = tSunucu;
            const hiz = ben?.hiz ?? meSat?.v ?? 0;
            const yon = ben?.yon ?? meSat?.yon ?? 0;
            this.gokDunya.velX = Math.sin(yon) * hiz;
            this.gokDunya.velZ = Math.cos(yon) * hiz;
            this.gokDunya.ftlOran = hizliOran(hiz);
            this.gok.guncelle(this.gokDunya, this.ox, this.oz, dt);
            this.isikGuncelle(this.sys);
        }

        this.havuz.guncelle(this.ox, this.oz, this.saat += dt);
        ses.dinleyici(this.ox, this.oz);
        this.alan.basla();
        const gorulenAlan = new Set<number>();
        for (const a of d.al) {
            gorulenAlan.add(a[0]);
            if (!this.alanlar.has(a[0])) ses.cal('alan_uyari', { x: a[2], z: a[3] });
        }
        this.alanlar = gorulenAlan;
        for (const a of d.al) this.alan.ekle(alanIstegi(a));   // tehlike önce: yer biterse süs düşer
        const k = 1 - Math.exp(-12 * dt);
        this.gemilerCiz(d, benId, ben, dt, k, tSunucu);
        this.suru.guncelle(this.ist, this.ox, this.oz, this.vurus);
        this.benId = benId;
        if (d.gx.du && !d.gx.du.g) this.alan.ekle({ tur: ALAN.sinir, x: d.gx.du.x, z: d.gx.du.z, r: D.DUELLO_R, renk: ALAN_RENK.sinir });
        this.buyuklerCiz(d, k, Math.max(0.001, dt));
        this.enkazlarCiz(d);
        this.kuyu.guncelle(d, this.ox, this.oz, dt, tSunucu, Y, this.alan, this.isaretler, id => this.konum(id, d, benId));
        this.yerdekiler(dt, tSunucu);
        this.istasyonCiz(d);
        this.mermiler.guncelle(dt, this.ox, this.oz, h => this.konum(h, d, benId));
        this.kilitCiz(d, benId, dt, tSunucu);
        this.patlama.guncelle(dt, this.ox, this.oz, this.alan);
        this.kalkan.guncelle(dt, tSunucu);
        this.scVfx.guncelle(ben ?? (meSat ? { x: meSat.x, z: meSat.z, yon: meSat.yon, hiz: meSat.v, cekim: meSat.ck } : null), this.ox, this.oz, tSunucu);
        this.objCiz.guncelle(d, this.ox, this.oz, dt, tSunucu, this.alan, this.isaretler);
        this.dekor.guncelle(d, this.ox, this.oz, tSunucu, Y, this.isaretler);
        this.alan.bitir(this.ox, this.oz, tSunucu);
        this.isaretler.bitir(this.ox, this.oz, dt, tSunucu, this.ekran.set(innerWidth, innerHeight));
    }

    private isikGuncelle(s: StarSystem): void {
        let yakin: Planet | null = null, enYakin = Infinity;
        for (const p of s.planets) {
            const d2 = (p.pos.x - this.ox) ** 2 + (p.pos.z - this.oz) ** 2;
            if (d2 < enYakin) { enYakin = d2; yakin = p; }
        }
        this.isik.guncelle(s.star.pos.x - this.ox, s.star.pos.z - this.oz,
            yakin && { x: yakin.pos.x - this.ox, z: yakin.pos.z - this.oz, r: yakin.radius, renk: yakin.renk });
    }

    flare(): FlareKaynak[] {
        return this.gokDunya ? this.gok.flare(this.gokDunya) : [];
    }

    get gokKamera(): THREE.OrthographicCamera {
        return this.gok.kamera;
    }

    gokKameraHazirla(ana: THREE.PerspectiveCamera): void {
        this.gok.kameraGuncelle(ana);
    }

    private gemilerCiz(d: DurumPaketi, benId: string | null, ben: TahminDurum | null, dt: number, k: number, t: number): void {
        const gorulen = this._seenStr, simdi = performance.now();
        gorulen.clear();
        for (const s of d.g) {
            gorulen.add(s.id);
            const benim = s.id === benId;
            let c = this.gemiler.get(s.id), eskiParca: GemiParca[] | null = null;
            if (c && (c.rec.gemiId !== s.gid || c.rec.adalar !== (s.ada ?? 0) || c.rec.halkaTur !== s.ht)) {
                this.sahne.remove(c.g);
                for (const m of c.dronlar) this.sahne.remove(m);
                // Hanedan değiştiyse gövde yeniden gelir
                eskiParca = gemiParcalari(c.rec.gemiId, c.rec.adalar).filter(q => q !== 'govde' || c!.rec.gemiId === s.gid);
                c = undefined;
            }
            let yeniKuruldu = false;
            if (!c) {
                c = gemiKur(s.gid ?? 1, s.ht ?? 'kervan', s.ada ?? 0);
                c.x = s.x; c.z = s.z; c.yon = c.gorselYon = s.yon;
                c.g.rotation.y = s.yon;
                this.sahne.add(c.g);
                this.gemiler.set(s.id, c);
                yeniKuruldu = true;
                const yeni = eskiParca ? gemiParcalari(s.gid, s.ada ?? 0).filter(q => !eskiParca!.includes(q)) : [];
                if (yeni.length) {
                    c.montaj = { yeni, t: 0, kenet: false };
                    if (benim) this.onMontaj?.('basla', yeni, s.gid);
                }
            }
            c.g.visible = true;
            silahlariTak(c.rec, s.sl);
            if (s.olu) {
                // Düşen gemi yatık ve ışıksız kalır: arkadaşı yanına gelip kaldırabilir
                c.g.position.set(s.x - this.ox, Y - 4, s.z - this.oz);
                c.x = s.x; c.z = s.z;
                c.model.rotation.set(0.32, 0, 0.55 + Math.sin(t * 0.4) * 0.05);
                c.rec.alev.mesh.visible = false;
                while (c.dronlar.length) this.sahne.remove(c.dronlar.pop()!);
                if (s.kt) this.isaretler.ganimet(s.x - this.ox, s.z - this.oz, 60 + 220 * s.kt, 26, 0.5 + s.kt, 0x7dffb0);
                continue;
            }
            let yon = s.yon;
            if (benim && ben) { c.x = ben.x; c.z = ben.z; c.vx = ben.vx; c.vz = ben.vz; yon = ben.yon; }
            else {
                const ox = c.x, oz = c.z;
                const hata = Math.hypot(s.x - c.x, s.z - c.z);
                if (hata > 3000) { c.x = s.x; c.z = s.z; }
                else { c.x += (s.x - c.x) * k; c.z += (s.z - c.z) * k; }
                yon = yeniKuruldu ? s.yon : c.yon + fark(c.yon, s.yon) * k;
                const a = 1 - Math.exp(-10 * dt);
                if (dt > 0 && hata < 3000) { c.vx += ((c.x - ox) / dt - c.vx) * a; c.vz += ((c.z - oz) / dt - c.vz) * a; }
            }
            c.yon = yon;
            const gA = 1 - Math.exp(-16 * dt);
            c.gorselYon = yeniKuruldu ? yon : c.gorselYon + fark(c.gorselYon, yon) * gA;
            c.g.position.set(c.x - this.ox, Y, c.z - this.oz);
            c.g.rotation.y = c.gorselYon;
            const hiz = benim && ben ? ben.hiz : s.v;
            const ftlO = hizliOran(hiz);
            gemi3DGuncelle(c.rec, dt, t, s.oz ?? 1, ftlO, s.sj > 0, s.va === 1);
            const tepki = c.tepki.adim(dt, c.vx, c.vz, yon);
            const sonuk = benim && this.motorSonuk, surukle = sonuk ? 1 : 0;
            c.model.rotation.set(tepki.yunus + Math.sin(t * 0.31) * 0.10 * surukle, 0, tepki.yatis + Math.sin(t * 0.23 + 1) * 0.22 * surukle);
            c.model.position.z = -c.tepme;
            c.tepme = Math.max(0, c.tepme - dt * 22);
            c.rec.vurus.value = this.vurus.deger(s.id, simdi);
            c.rec.alev.mesh.visible = !sonuk;
            c.rec.alev.guncelle(dt, t, sonuk ? 0 : Math.min(1, hiz / Math.max(60, s.hz)) + (benim && ben ? ben.gaz : s.gaz) * 0.2);   // Shift alevi az uzatır: 0,6 ince uzun bir iz çiziyordu
            if (ftlO < 0.02 && !sonuk) this.egzoz(c, dt, Math.min(1, hiz / Math.max(60, s.hz)));   // itkide hız normalin katı: iz uzayıp dağılmasın
            if (s.gid === 4) this.kalkan.kubbe(c.g, 220, s.va === 1);
            if (c.kal > 0 && s.kal <= 0) { this.kalkan.kirilma(c.g, gemiYaricap(c.rec.gemiId, c.rec.adalar) * 0.9); ses.cal('kalkan_kir', c); }
            c.kal = s.kal;
            const oran = s.can / Math.max(1, s.mc);
            if (benim && oran < 0.25 && c.canOran >= 0.25) ses.cal('can_kritik');
            c.canOran = oran;
            if (c.montaj) this.montajAdim(c, dt, benim);
            if (benim) this.gorunenBen.set(c.x, 0, c.z);
            this.dronlar(c, s, t);
        }
        for (const [id, c] of this.gemiler) {
            if (gorulen.has(id)) continue;
            this.sahne.remove(c.g);
            for (const m of c.dronlar) this.sahne.remove(m);
            this.gemiler.delete(id);
        }
    }

    /** Bir kez: yeni parça yola çıkınca ve yerine oturunca (main.ts kamerayı, sesi ve yazıyı kurar). */
    onMontaj: ((an: 'basla' | 'kenet', yeni: readonly GemiParca[], gemi: number) => void) | null = null;

    /** Parça süzülerek yaklaşır, son anda hızlanıp kenetlenir. */
    private montajAdim(c: GemiCizim, dt: number, benim: boolean): void {
        const m = c.montaj!, boy = MODEL.gemi_govde.boy;
        m.t += dt;
        const o = Math.max(0, Math.min(1, (m.t - MONTAJ_BEKLE) / MONTAJ_GEL)), y = Math.min(1, o / 0.82);
        const k = o < 0.82 ? 1 + (0.1 - 1) * (1 - (1 - y) ** 2.2) : 0.1 * (1 - ((o - 0.82) / 0.18) ** 3);
        for (const ad of m.yeni) {
            const p = c.rec.parcalar.get(ad), { yol, don } = MONTAJ[ad];
            if (!p) continue;
            p.visible = o > 0;
            p.position.set(yol[0] * k * boy, yol[1] * k * boy, yol[2] * k * boy);
            p.rotation.set(don[0] * k, don[1] * k, don[2] * k);
        }
        if (!m.kenet && m.yeni.includes('govde')) c.rec.alev.mesh.visible = false;
        if (o < 1) return;
        if (!m.kenet) {
            m.kenet = true;
            const sn = Math.sin(c.gorselYon), cs = Math.cos(c.gorselYon), r = () => Math.random() - 0.5, kay = c.rec.parcalar.get('cekirdek')!.parent!.position.z;
            for (const ad of m.yeni) {
                const [kx, ky, kz] = MONTAJ[ad].kenet, x = kx * boy, z = kz * boy + kay;
                this.havuz.sac(46, i => ({
                    x: c.x + x * cs + z * sn + r() * 14, y: Y + ky * boy + 4, z: c.z - x * sn + z * cs + r() * 14,
                    vx: r() * 260, vy: 30 + Math.random() * 90, vz: r() * 260, omur: 0.35 + Math.random() * 0.6, boy: 1.3 + Math.random(), uzama: 0.12, surtunme: 3.2,
                    renk: i % 3 ? 0xffd9a0 : 0xffffff, guc: 1.6, tur: 0,
                }));
            }
            if (benim) this.onMontaj?.('kenet', m.yeni, c.rec.gemiId);
        }
        const son = m.t - MONTAJ_BEKLE - MONTAJ_GEL;
        c.rec.vurus.value = Math.max(c.rec.vurus.value, 0.8 - son * 1.6);
        if (son > 0.6) c.montaj = undefined;
    }

    /** Geminin ekranda görünen yönü. */
    gorunenYon(id: string): number { return this.gemiler.get(id)?.gorselYon ?? 0; }

    /** Motorlardan kısa iz. */
    private egzoz(c: GemiCizim, dt: number, gaz: number): void {
        const sn = Math.sin(c.yon), cs = Math.cos(c.yon), r = () => Math.random() - 0.5;
        const dunya = (v: THREE.Vector3) => ({ x: c.x + v.x * cs + v.z * sn, y: Y + v.y, z: c.z - v.x * sn + v.z * cs });
        for (const m of c.rec.soket.motor) {
            if (gaz < 0.15 || Math.random() > dt * 34 * gaz) continue;
            this.havuz.sac(1, () => ({
                ...dunya(m), vx: -sn * 55 + c.vx * 0.35 + r() * 14, vy: r() * 10, vz: -cs * 55 + c.vz * 0.35 + r() * 14,
                omur: 0.25 + Math.random() * 0.2, boy: 1.1, uzama: 0.09, surtunme: 2, renk: c.rec.alevRenk, guc: 0.6, tur: 0,
            }));
        }
    }

    private dronlar(c: GemiCizim, s: OyuncuSatiri, t: number): void {
        while (c.dronlar.length < s.dr) {
            const m = modelKur(gemiTanim(c.rec.gemiId).hanedan === 'ayaz' ? 'ayaz_uzak' : 'demirkor_uzak', 20).g;
            this.sahne.add(m);
            c.dronlar.push(m);
        }
        while (c.dronlar.length > s.dr) this.sahne.remove(c.dronlar.pop()!);
        c.dronlar.forEach((m, i) => {
            const p = dronKonumu(c, t, i, c.dronlar.length);
            m.position.set(p.x - this.ox, Y + 6, p.z - this.oz);
            m.rotation.y = Math.atan2(p.x - c.x, p.z - c.z) + Math.PI / 2;
        });
    }

    /** Önder'in 420 br içindeki yandaşları (en çok beşi). */
    private dostlar(d: DurumPaketi, id: number, x: number, z: number): { x: number; z: number }[] {
        const l = [...this.ist.suru.values(), ...d.e.filter(q => q[0] !== id && q[1] !== 12).map(q => ({ x: q[2], z: q[3] }))];
        return l.filter(q => Math.hypot(q.x - x, q.z - z) < 420).slice(0, 5);
    }

    /** Seviye atlayınca gemiden açılan halka. */
    seviyeHalkasi(): void { this.patlama.dalga(this.ox, this.oz, 520, 0xffd88a, 0.9); this.patlama.dalga(this.ox, this.oz, 300, 0xffffff, 0.5); }

    /** Hikâyede ışığı kesilen istasyonlar (main ayarlar). */
    sonukIstasyon: ReadonlySet<string> = new Set();
    /** Pilotun yeniden yaktığı düşmüş istasyonlar. */
    yananIstasyon: ReadonlySet<string> = new Set();

    private buyuklerCiz(d: DurumPaketi, k: number, dt: number): void {
        const zincir = d.dm?.[2] ?? 0;
        if (this.sonZincir > 1 && !zincir) ses.cal('siyirma');   // zincir koptu
        this.sonZincir = zincir;
        const gorulen = this._seenNum, simdi = performance.now();
        gorulen.clear();
        for (const [id, tur, x, z, yon, can, maxCan, bayrak, n = 0, maske = 0, kabuk = 0] of d.e) {
            gorulen.add(id);
            let b = this.buyukler.get(id);
            const evre = tur === 2 ? muhafizGovdesi(d.w.ba, can / Math.max(1, maxCan)) : 0;
            if (b && b.evre !== evre) { this.patlama.dalga(b.x, b.z, 900, 0xff8a5a, 0.8); ses.cal('kenet', b); this.sahne.remove(b.g); this.buyukler.delete(id); b = undefined; }
            if (!b) {
                const govde = evre ? gemiGovdesi(evre) : buyukKur(tur, n), g = new THREE.Group(), { boy, onAci = 0 } = govde.tanim;
                g.add(govde.g);
                // Önden vuruşu kesen kalkan görünür
                if (onAci) this.kalkan.yay(g, onAci, boy * 0.62, tur === 11 ? 0xfff0c4 : 0x4de8ff);
                else if (tur === 2 && ['ninurta', 'labarna'].includes(muhafizKodu(d.w.ba))) this.kalkan.yay(g, 1.1, boy * 0.66, 0xffb060);
                b = { g, govde, x, z, yon, boss: tur === 2, vurus: govde.vurus, yari: boy * 0.34, onAci, evre };
                this.sahne.add(g);
                this.buyukler.set(id, b);
            }
            const bx = b.x, bz = b.z;
            if (!this.donma.donuk(id, simdi)) {
                b.x += (x - b.x) * k;
                b.z += (z - b.z) * k;
                b.yon += fark(b.yon, yon) * k;
            }
            const yer = tur === 13 || tur === 14 ? Y_SURU : Y;
            b.g.position.set(b.x - this.ox, yer, b.z - this.oz);
            b.g.rotation.y = b.yon;
            b.vurus.value = this.vurus.deger(id, simdi);
            if (tur === 12 && d.dm) {
                const maden = MADEN_TURLERI[d.dm[0] - 1], renk = MADEN_RENK[maden];
                const guc = bayrak & DUSMAN_BAYRAK.parlak ? parlama(d.dm[3], parlamaSuresi(maden), parlamaAz()) : 0;
                kristalIsik(b.govde, renk, guc);
                if (guc) this.isaretler.ganimet(x - this.ox, z - this.oz, 260, 34, guc * 1.1, renk.getHex());
            } else buyukIsik(b.govde, bayrak, can / Math.max(1, maxCan), simdi / 1000, id);
            const r = b.govde.tanim.boy * 0.5;
            if (maske) {
                const ek = ekCoz(maske);
                this.ekler.guncelle({ id, ek, x: b.x, z: b.z, yon: b.yon, vx: (b.x - bx) / dt, vz: (b.z - bz) / dt, r, can: can / Math.max(1, maxCan), kabuk, govde: b.govde }, yer, dt, simdi / 1000, ek.includes('onder') ? this.dostlar(d, id, x, z) : []);
            }
            if (bayrak & DUSMAN_BAYRAK.sersem) this.ekler.sersem(b.x, b.z, yer, r, dt, simdi / 1000);
        }
        for (const [id, b] of this.buyukler) {
            if (gorulen.has(id)) continue;
            const o = this.olenler.get(id), p = o ? (simdi - o.bas) / o.sure : 1;
            if (p < 1) {
                b.vurus.value = 0.35 + 0.9 * p;
                if (b.boss) b.g.scale.setScalar(1 - 0.45 * p * p);
                b.g.position.set(b.x - this.ox, Y, b.z - this.oz);
                continue;
            }
            this.olenler.delete(id);
            this.sahne.remove(b.g);
            this.buyukler.delete(id);
        }
    }

    private enkazlarCiz(d: DurumPaketi): void {
        const gorulen = this._seenStr;
        gorulen.clear();
        for (const [id, x, z, durum] of d.en) {
            const key = `${d.w.yer}:${id}`;
            gorulen.add(key);
            let e = this.enkazlar.get(key);
            if (!e) {
                const g = new THREE.Group();
                const model = modelKur('yukgemisi', 280).g;
                model.rotation.set(0.35, (x * 0.013) % 6.28, 0.2);
                sondur(model, 0.42);
                g.add(model);
                e = { g, wx: x, wz: z };
                this.sahne.add(g);
                this.enkazlar.set(key, e);
            }
            e.wx = x; e.wz = z;
            e.g.position.set(x - this.ox, 0, z - this.oz);
            // Yuvanın uyanma sınırı: uyurken soluk, uyanınca kızıl, bitince yok
            if (durum !== 2) this.alan.ekle({ tur: ALAN.sinir, x, z, r: D.ENKAZ_UYANMA, renk: durum === 1 ? ALAN_RENK.tehlike : 0x8fa3bf, guc: durum === 1 ? 1 : 0.5 });
            e.g.rotation.y += 0.0008;
        }
        for (const [key, e] of this.enkazlar) {
            if (gorulen.has(key)) continue;
            this.sahne.remove(e.g);
            this.enkazlar.delete(key);
        }
    }

    private yerdekiler(dt: number, t: number): void {
        this.dikkatler = this.dikkatler.filter(q => q.bitis > performance.now());
        for (const q of this.dikkatler) this.isaretler.ganimet(q.x - this.ox, q.z - this.oz, 420, 34, 0.9 + 0.3 * Math.sin(t * 5), 0x7fe0ff);
        this.yerdeki.basla();
        const zerre = (x: number, z: number, faz: number, m?: MadenTur, olcek = 1) =>
            this.yerdeki.ekle(x - this.ox, 8 + Math.sin(t * 2 + faz) * 2, z - this.oz, faz, t, m && MADEN_RENK[m], olcek);
        for (const [id, k] of this.ist.krediler) zerre(k.x, k.z, id, k.m);
        for (let j = this.ucanKredi.length - 1; j >= 0; j--) {
            const u = this.ucanKredi[j];
            u.t += dt;
            const h = this.gemiler.get(u.kim);
            if (!h || u.t > 0.6) { this.ucanKredi.splice(j, 1); continue; }
            const a = Math.min(1, dt * 9 + u.t * 0.4);
            u.x += (h.x - u.x) * a;
            u.z += (h.z - u.z) * a;
            if (Math.hypot(h.x - u.x, h.z - u.z) < 12) { this.ucanKredi.splice(j, 1); continue; }
            zerre(u.x, u.z, j, u.m, 1 - u.t);
        }
        this.yerdeki.bitir();

        // Yerdeki parçanın ışığı nadirlikle büyür; adını etiketi söyler (yazilar.ts)
        for (const [id, p] of this.ist.dusenler) {
            const essiz = p.bayrak === 1, k = essiz ? 5 : p.n, x = p.x - this.ox, z = p.z - this.oz, renk = essiz ? ESSIZ_RENK : N_RENK[p.n];
            if (!this.gorulenParca.has(id)) { this.gorulenParca.add(id); if (k >= 3) ses.ganimet(p.n, p.bayrak ?? 0, p); }
            this.isaretler.zerre(x, 10, z, PARCA_ISIK[k].zerre, 0.9 + Math.sin(t * 3 + id) * 0.15, renk);
            const { boy, en, guc } = PARCA_ISIK[k];
            if (boy) this.isaretler.ganimet(x, z, boy, en, guc + Math.sin(t * 3 + id) * 0.12, renk);
        }
        for (const id of this.gorulenParca) if (!this.ist.dusenler.has(id)) this.gorulenParca.delete(id);

        for (const [id, m] of this.ist.mayinlar) {
            let rec = this.mayinlar.get(id);
            if (!rec) {
                const mesh = modelKur('mayin').g;
                const matlar: THREE.MeshStandardMaterial[] = [];
                mesh.traverse(o => {
                    const mm = o as THREE.Mesh;
                    if (!mm.isMesh) return;
                    const src = Array.isArray(mm.material) ? mm.material[0] : mm.material;
                    if (src && (src as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
                        const c = (src as THREE.MeshStandardMaterial).clone();
                        c.emissive = new THREE.Color(0xff5a3a);
                        mm.material = c;
                        matlar.push(c);
                    }
                });
                this.sahne.add(mesh);
                rec = { m: mesh, matlar, wx: m.x, wz: m.z };
                this.mayinlar.set(id, rec);
            }
            rec.wx = m.x; rec.wz = m.z;
            rec.m.position.set(m.x - this.ox, 8, m.z - this.oz);
            const yas = (performance.now() - m.t) / 1000;
            const ei = yas < D.MAYIN_KURULMA ? 0.25 : 0.7 + 0.6 * Math.max(0, Math.sin(t * 6 + id));
            for (const mat of rec.matlar) mat.emissiveIntensity = ei;
            rec.m.rotation.y = t * 0.8 + id;
        }
        for (const [id, rec] of this.mayinlar) {
            if (this.ist.mayinlar.has(id)) continue;
            this.sahne.remove(rec.m);
            for (const mat of rec.matlar) mat.dispose();
            this.mayinlar.delete(id);
        }
    }

    private istasyonCiz(d: DurumPaketi): void {
        const yer = d.w.ist;
        if (!yer) {
            if (this.istasyon) this.istasyon.visible = false;
            return;
        }
        const yanik = this.yananIstasyon.has(d.w.sis), imza = `${d.w.sis}${yanik ? '+' : ''}${this.sonukIstasyon.has(d.w.sis) ? '-' : ''}`;
        if (this.istasyonKodu !== imza) {
            this.istasyonKodu = imza;
            if (this.istasyon) this.sahne.remove(this.istasyon);
            const s = sistemBul(d.w.sis);
            this.istasyon = s && istasyonKur(yanik ? { ...s, han: { ...s.han!, dusmus: false } } : s);
            if (this.istasyon && this.sonukIstasyon.has(d.w.sis)) sondur(this.istasyon, 0.45);
            if (this.istasyon) this.sahne.add(this.istasyon);
        }
        if (this.istasyon) {
            const dist = Math.hypot(yer.x - this.ox, yer.z - this.oz);
            this.istasyon.visible = dist < 40_000;
            if (this.istasyon.visible) this.istasyon.position.set(yer.x - this.ox, -150, yer.z - this.oz);   // gemiler üstünden geçer
        }
    }

    private kilitCiz(d: DurumPaketi, benId: string | null, dt: number, t: number): void {
        const ben = d.g.find(x => x.id === benId);
        const id = ben && !ben.olu ? ben.k : null;
        const h = id !== null ? this.konum(id, d, benId) : null;
        if (!h || id === null) { this.isaretler.kilitYok(); return; }
        const buyuk = d.e.find(x => x[0] === id);
        const kucuk = buyuk ? null : this.ist.suru.get(id as number);
        const r = buyuk ? (buyuk[1] === 2 ? D.BOSS.yaricap * 1.3 : D.ELIT.yaricap * 1.4) : (kucuk ? kucukYaricap(kucuk) : D.GEZGIN.yaricap) * 1.3;
        this.isaretler.kilit(id, h.x - this.ox, buyuk ? Y : Y_SURU, h.z - this.oz, r, !!ben!.s, dt, t);
    }

    /** Bağımsız vitrin kipinde (sunucu yokken) ÇÖKÜŞ tek-yıldız ışığını ve PMREM uzay yansımasını kurar. */
    vitrinIsikKur(): void {
        this.sahne.background = new THREE.Color(0x04070d);
        const star = generateSystem(1).star;
        this.isik.sistem(star, uzayPaleti(star.kind, 'yol'));
        this.isik.guncelle(560, 420, null);
    }

    /** Üç geçiş: arka plan + 1:1 gök (floating origin), derinlik temizlenir, oyun düzlemi. */
    ciz(r: THREE.WebGLRenderer, kamera: THREE.PerspectiveCamera): void {
        r.autoClear = false;
        r.clear();
        if (this.gokDunya) this.gok.ciz(r, kamera);
        r.clearDepth();
        r.render(this.sahne, kamera);
    }

    /** Hareket işareti (tıklanan dünya noktası → floating origin ofseti). */
    isaret(x: number, z: number): void {
        this.isaretler.hareket(x, z);
    }

    /** İmlecin yakınındaki düşman (Gezgin, Avcı, Elit, Boss): kenarına en yakının id'si. */
    dusmanBul(x: number, z: number, tolerans: number): number | null {
        let en: number | null = null, enD = tolerans;
        for (const s of this.ist.suru.values()) {
            const d = Math.hypot(s.x - x, s.z - z) - kucukYaricap(s);
            if (d < enD) { enD = d; en = s.id; }
        }
        for (const [id, b] of this.buyukler) {
            const d = Math.hypot(b.x - x, b.z - z) - (b.boss ? D.BOSS.yaricap : D.ELIT.yaricap);
            if (d < enD) { enD = d; en = id; }
        }
        for (const [gh, id] of this.golge) {
            const g = this.gemiler.get(id), d = g && id !== this.benId ? Math.hypot(g.x - x, g.z - z) - D.GEMI_YARICAP * 1.6 : Infinity;
            if (d < enD) { enD = d; en = gh; }
        }
        return en;
    }
}
