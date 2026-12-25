// İstemcinin saf mantık denetimi (shared/oyun/kontrol.ts biçeminde). Tarayıcı gerektiren hiçbir şey burada çalışmaz.
// Çalıştır: cd server && npx tsx ../src/oyun/kontrol.ts

import * as THREE from 'three';
import { BOLGE_ADI, HANLAR, sistemBul, sistemUret, uzaklik, yildizKodu, type Bolge, type Sistem } from '../../shared/oyun/galaksi';
import { ACILIS_KARE, SINEMA_SURE_MS } from './acilisSinema';
import { hikayeCubugu } from './arayuz/baglam';
import { kapanisSatirlari, kararSonlari, sureYaz } from './arayuz/kapanis';
import { muhafizGovdesi } from './dusmanCizim';
import { GOREVLER } from '../../shared/oyun/gorev';
import { ADIMLAR, TELSIZ } from '../../shared/oyun/hikaye';
import { EG_BAYRAK } from '../../shared/oyun/egitim';
import { yeniKayit } from '../../shared/oyun/kayit';
import { MADEN_TURLERI, type MadenTur } from '../../shared/oyun/maden';
import { YILDIZLAR } from '../../shared/oyun/sistem';
import { sistemPoiListesi, type ScPoi } from '../../shared/oyun/supercruise';
import { SokDalgalari } from '../vfx/BozulmaEffect';
import { flareKaynaklari, type EkranGovde } from './flareKaynak';
import { aydinlikPay, gunesYonu } from './gezegenCizim';
import { parlaklikOzeti } from '../vfx/kareOlcer';
import { KivilcimHavuzu } from '../vfx/KivilcimHavuzu';
import { Donma, Sarsinti, sarsintiPayi } from '../vfx/sarsinti';
import { SesSinir, ayarOku, kaydirici, konumKazanci, konumPan } from '../ses/motor';
import { SESLER, motorSesi, type SesTanim } from '../ses/tablo';
import { GemiTepki, soketBul } from './gemiTepki';
import { ALAN, alanIstegi } from './alanVfx';
import { aciklamaIcerigi, hizBariSemasiHtml } from './arayuz/aciklamaPaneli';
import { ogrenilenOku, ogrenilenYaz, rehberHedefKareler, rehberIsikSecici, rehberSec, type RehberDurum } from './arayuz/rehber';
import { BUYUK_TUR_KOD, type PartiSatiri } from '../../shared/oyun/ag';
import { dusmanBasligi, olumSatiri, yerAdi } from './adlar';
import { ACILIR, acikMi, etiketSec, hikayeHedefCoz, yeniAcilan, type Ozellik } from './arayuz/kademe';
import { ikonSvg, poiIkonu, type YerIkon } from './arayuz/yerIkon';
import { cerceveSec, kenaraAl, zoomCerceve } from './arayuz/radar';
import { uyeSatirlari } from './arayuz/partiPen';
import { eksikMadenler, labSatirlari } from './arayuz/laboratuvar';
import { adCikar, adEkle, adOku } from './arayuz/pilotSec';
import { anahtarOku, anahtarYaz, wsAdresi } from './baglanti';
import { TelsizKuyruk, satirSuresi } from './arayuz/telsiz';
import { varisSatirlari } from './arayuz/varis';
import { teklifFarki } from './arayuz/takasPen';
import type { TakasYani } from '../../shared/oyun/takas';
import { galaksi } from '../../shared/oyun/galaksi';
import { sistemSinyali } from '../../shared/oyun/sinyal';
import { KIMLIK, sistemMadeni } from '../../shared/oyun/yildiz';
import { titrek } from './dekorCizim';
import { BUYUK, catlakGucu, parlama } from './dusmanCizim';
import { anahtarYon } from './isik';
import { VurusParlamasi } from './mermiCizim';
import { buildGemi3D, gemiParcalari } from './gemiler3d';
import { MODEL, modelKur, type ModelAd } from './modeller';
import { OBJ_ADI } from '../../shared/oyun/objektif';
import { ara, suzgecUyar, suzgeclerUyar, type HaritaBilgi } from './harita/ara';
import { panelHtml } from './harita/panel';
import { etiketYerlestir, isabet } from './harita/etiket';
import { panelVerisi } from './harita/panelVerisi';
import { RotaDurumu } from './harita/rotaDurumu';
import { haritaYeri, kiyisinda, yaricapHarita } from './harita/sistemYerlesim';
import { silahYeri } from './silah3d';
import { yerImiDegistir, yerImiOku } from './harita/yerImi';
import { uzayPaleti } from './uzayArka';
import { BECERI, BECERI_SIRA, Itki, KISAYOL, KlavyeSurus, tusListesi } from './kontroller';
import { barDurumu, type BarGirdi } from './arayuz/hizBari';
import { VARSAYILAN, escSirasi, komsudanKac, ustSinir, yerHesapla } from './arayuz/pencere';
import { Tahmin, yaklasmaNoktasi } from './tahmin';
import { sistemDurumPaketi, sistemGemileri } from '../../shared/oyun/ag';
import { evrenAdim, evrenKur, evrenNiyet, galaksiDurumu, giris, type Niyet } from '../../shared/oyun/evren';
import type { DurumPaketi, Gx, OyuncuSatiri } from '../../shared/oyun/ag';
import type { ObjPaket, ObjTur } from '../../shared/oyun/objektif';
import { etkilesim, gorevSatirlari, olaySeridi } from './arayuz/baglam';
import { halkaEkle, halkaTak } from '../../shared/oyun/kayit';
import { UC, ucusCarpani } from '../../shared/oyun/ucus';
import { adimNo } from '../../shared/oyun/hikaye';
import type { HalkaTur } from '../../shared/oyun/halka';

let sayac = 0;
function ok(kosul: unknown, mesaj: string): void {
    sayac++;
    if (!kosul) throw new Error('KONTROL BAŞARISIZ: ' + mesaj);
}

// ---------------------------------------------------------------- kare ölçümü
{
    const dolu = (v: number) => new Uint8ClampedArray(64).fill(v);
    ok(parlaklikOzeti(dolu(0)).ort === 0, 'siyah kare 0');
    ok(Math.abs(parlaklikOzeti(dolu(128)).ort - 0.2159) < 0.001, 'sRGB doğrusal parlaklığa çevrilir');
    ok(parlaklikOzeti(dolu(255)).patlak === 1, 'patlamış piksel oranı');
}

// ---------------------------------------------------------------- şok dalgaları
{
    const sd = new SokDalgalari();
    ok(!sd.etkin, 'başta dalga yok');
    for (let i = 0; i < 5; i++) sd.ekle(0.1 * (i + 1), 0.5, 1, 0.5);
    ok(sd.yuva.length === 4 && !sd.yuva.some(y => y.u === 0.1) && sd.yuva.some(y => y.u === 0.5), 'beşinci dalga en eskisinin yerine geçer');
    sd.adim(0.25);
    ok(sd.etkin, 'süresi dolmayan dalga sürer');
    sd.adim(5);
    ok(!sd.etkin, 'sekme gizliyken biriken dt şok dalgasını takılı bırakmaz');
}

// ---------------------------------------------------------------- gezegen ışığı: ne zifiri ne düz
{
    let enAz = 1, enCok = 0;
    for (let i = 0; i < 72; i++) {
        const a = i * Math.PI / 36, s = { x: Math.cos(a) * 9e4, z: Math.sin(a) * 9e4 }, g = gunesYonu({ x: 0, z: 0 }, s);
        const p = aydinlikPay(g); enAz = Math.min(enAz, p); enCok = Math.max(enCok, p);
        ok(Math.abs(g.length() - 1) < 1e-6 && Math.abs(g.x * s.z - g.z * s.x) < 1e-3 && g.x * s.x + g.z * s.z > 0, 'ışık yıldızın gerçek yönünden gelir');
    }
    ok(enAz >= 0.25 && enCok <= 0.60, `gezegen hep hilal–yarım arası (${enAz.toFixed(2)}–${enCok.toFixed(2)})`);
    ok(Number.isFinite(gunesYonu({ x: 5, z: 5 }, { x: 5, z: 5 }).x), 'yıldızla aynı noktada NaN yok');
}

// ---------------------------------------------------------------- uzay: karanlık ama zifiri duvar değil
{
    const parlak = (c: readonly number[]) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
    for (const y of YILDIZLAR) for (const b of Object.keys(BOLGE_ADI) as Bolge[]) {
        const p = uzayPaleti(y.kind, b);
        ok(parlak(p.taban) > 0.001 && [p.ana, p.ikinci, p.toz].every(c => parlak(c) * p.yogunluk <= 0.06), `${y.kind}/${b}: uzay karanlık ama zifiri duvar değil`);
    }
}

// ---------------------------------------------------------------- lens flare kaynakları
{
    const yl: EkranGovde = { u: 0.5, v: 0.5, r: 0.05, kenarU: 0.5, kenarV: 0.5, arkadan: 0, renk: [1, 0.9, 0.8] };
    const gz = (u: number, arkadan = 0): EkranGovde => ({ u, v: 0.5, r: 0.3, kenarU: u - 0.17, kenarV: 0.5, arkadan, renk: [1, 0.5, 0.2] });
    const guc = (tur: 0 | 1, y: EkranGovde, g: EkranGovde[]) => flareKaynaklari(y, g, 16 / 9).find(k => k.tur === tur)?.guc ?? 0;
    ok(guc(0, yl, []) === 1 && guc(0, yl, [gz(0.5)]) === 0, 'açık yıldız tam güç, gezegenin arkasındaki sıfır');
    ok(guc(0, yl, [gz(0.669)]) > 0 && guc(0, yl, [gz(0.669)]) < 1, 'gezegen kenarından geçerken kısılır');
    ok(guc(0, { ...yl, u: 1.4 }, []) > 0 && guc(0, { ...yl, u: 1.4 }, []) < 0.25, 'ekran dışındaki yıldız hafifçe sızar');
    ok(guc(1, yl, [gz(0.5, 1)]) > 0 && guc(1, yl, [gz(0.5, 1)]) <= 0.075 && guc(1, yl, [gz(0.5)]) === 0, 'yalnız arkadan aydınlanan kenar parlar');
    ok(flareKaynaklari(yl, [0.1, 0.2, 0.3, 0.8, 0.9].map(u => gz(u, 1)), 16 / 9).length === 4, 'en çok dört kaynak');
}

// ---------------------------------------------------------------- tek yıldız ışığı
{
    const yon = anahtarYon(3, 4, new THREE.Vector3());
    ok(Math.abs(yon.length() - 1) < 1e-6 && Math.abs(yon.x / yon.z - 0.75) < 1e-6 && yon.y > 0.4, 'anahtar ışık yıldızın gerçek yönünden');
    ok(anahtarYon(0, 0, new THREE.Vector3(0, 1, 0)).y === 1, 'yıldızın tam üstünde önceki yön kalır, NaN yok');
}

// ---------------------------------------------------------------- zemin alanları
{
    const d1 = alanIstegi([1, 0, 10, 20, 150, 0, 0, 0, 0.3, 1.5]);
    ok(d1.tur === ALAN.daire && d1.r === 150 && Math.abs(d1.k! - 0.8) < 1e-9, 'daire dolumu kalan süreden');
    const h1 = alanIstegi([3, 1, 5, 6, 70, 170, 0, 0, 1, 2]);
    ok(h1.tur === ALAN.halka && h1.r === 70 && h1.r2 === 170 && h1.x === 5 && h1.z === 6, 'halkanın iç ve dış yarıçapı');
    const s1 = alanIstegi([2, 2, 0, 0, 85, 0, 300, 400, 0, 0]);
    ok(s1.tur === ALAN.serit && s1.boy === 500 && Math.abs(s1.aci! - Math.atan2(300, 400)) < 1e-9 && s1.k === 1, 'şerit yönü ve boyu; süre 0 iken NaN yok');
}

// ---------------------------------------------------------------- parçacık havuzu ve gemi tepkileri
{
    const h = new KivilcimHavuzu(null, 64);
    h.guncelle(283_000, 1_000, 0);
    h.sac(1, () => ({ x: 283_010.5, y: 14, z: 1_020.25, vx: 0, vy: 0, vz: 0, omur: 9, boy: 1, uzama: 0, surtunme: 0, renk: 0xffffff, guc: 1, tur: 0 }));
    h.guncelle(290_000, 1_000, 0.1);   // köken 4.096 br'den fazla kaydı: havuz yeniden köklenir
    const [px, pz] = h.dunyaKonumu(0);
    ok(Math.abs(px - 283_010.5) < 0.01 && Math.abs(pz - 1_020.25) < 0.01, 'parçacık uzak koordinatta ve köken değişince yerinde kalır');
    h.sac(1, () => ({ x: 290_000, y: 14, z: 1_000, vx: 0, vy: 0, vz: 0, omur: 9, boy: 1, uzama: 0, surtunme: 0, renk: 0xffffff, guc: 1, tur: 0 }));
    const dogum = (h as unknown as { nitelik: THREE.InstancedBufferAttribute[] }).nitelik[0];
    ok(dogum.updateRanges.some(r => r.start === 0 && r.count === dogum.array.length), 'köken değişince bütün havuz yüklenir: eski kıvılcım hayalet gibi yeniden oynamaz');

    const gt = new GemiTepki();
    gt.adim(1 / 60, 0, 0, 0);
    const s = gt.adim(1 / 60, 90, 0, 0);
    ok(s.yatis !== 0, '+x yönüne itilen gemi yatar');
    for (let i = 0; i < 60; i++) gt.adim(1 / 60, 90, 0, 0);
    ok(Math.abs(gt.adim(1 / 60, 90, 0, 0).yatis) < 0.02, 'sabit hızda gemi düzelir');
    ok(Number.isFinite(gt.adim(5, 0, 0, 0).yatis), 'büyük dt NaN yapmaz');

    const kok = new THREE.Group(), md = new THREE.Object3D();
    kok.add(new THREE.Mesh(new THREE.BoxGeometry(40, 10, 60)));
    ok(soketBul(kok).motor[0].z === -30 && soketBul(kok).namlu[0].z === 30, 'düğümsüz model: alev arkadan, namlu önden');
    md.name = 'motor_sol'; md.position.set(8, 0, -28); kok.add(md);
    ok(soketBul(kok).motor.length === 1 && soketBul(kok).motor[0].x === 8, 'motor_ düğümü varsa o kullanılır');
    ok(soketBul(new THREE.Group()).motor[0].length() === 0, 'yüklenmemiş boş gövdede soket merkezde, Infinity yok');
}

// ---------------------------------------------------------------- vuruş parlaması
{
    const vp = new VurusParlamasi();
    ok(vp.deger(7, 0) === 0, 'vurulmamış hedef parlamaz');
    vp.vur(7, 1000); vp.vur(7, 1000);
    ok(vp.deger(7, 1000) === 1 && Math.abs(vp.deger(7, 1040) - 0.5) < 0.1 && vp.deger(7, 1080) === 0, 'parlama 80 ms; üst üste vuruşta 1 ile sınırlı');
}

// ---------------------------------------------------------------- sarsıntı ve vuruş donması
{
    const sr = new Sarsinti();
    sr.ekle(0.7); sr.ekle(0.7);
    ok(sr.travma === 1, 'travma 1 ile sınırlı');
    const k0 = sr.adim(1 / 60), t0 = sr.travma, k1 = sr.adim(5);
    ok(t0 < 1 && (k0.x !== 0 || k0.z !== 0), 'sarsıntı başlar ve söner');
    ok(sr.travma === 0 && k1.x === 0 && k1.z === 0, 'gizli sekmeden dönüşte kamera tam yerine oturur');
    sr.carpan = 0; sr.ekle(1);
    const k2 = sr.adim(1 / 60);
    ok(k2.x === 0 && k2.z === 0, 'ayar 0 iken kamera oynamaz');
    const dn = new Donma();
    dn.dondur(5, 50, 1000);
    ok(dn.donuk(5, 1049) && !dn.donuk(5, 1051) && !dn.donuk(6, 1010), 'donma yalnız o hedefte');
    for (let i = 0; i < 5; i++) dn.dondur(5, 120, 2000 + i * 30);
    ok(dn.donuk(5, 2149) && !dn.donuk(5, 2151), 'üst üste vuruş donmayı 150 ms ötesine uzatmaz');
    ok(sarsintiPayi(0) === 1 && Math.abs(sarsintiPayi(600) - 0.5) < 1e-9 && sarsintiPayi(1600) === 0 && sarsintiPayi(9000) === 0, 'sarsıntı uzaklıkla azalır');
}

// ---------------------------------------------------------------- ses: eğriler, ayar, hız sınırı
{
    ok(konumKazanci(0) === 1 && konumKazanci(420) === 0.5 && konumPan(9999) === 0.85 && konumPan(-9999) === -0.85 && kaydirici(0.5) === 0.25, 'uzaklık, yön ve sürgü eğrileri');
    const ea = ayarOku('{"vol":0.49,"sessiz":true}');
    ok(Math.abs(ea.ana - 0.7) < 1e-9 && ea.sessiz && ea.savas === 1 && ea.telsiz === 1, 'eski ses ayarı aynı yükseklikte taşınır');
    ok(ayarOku('{bozuk').ana === 0.7 && ayarOku(null).ana === 0.7, 'bozuk ya da boş ayar varsayılana döner');
    ok(ayarOku('{"ana":5,"savas":"x","ortam":-1}').ana === 1 && ayarOku('{"ana":5,"savas":"x","ortam":-1}').savas === 1 && ayarOku('{"ortam":-1}').ortam === 0, 'aralık dışı ayar kırpılır');
    const sn = new SesSinir(), tn = { hat: 'savas', katman: [], enAzAra: 60, enCok: 5, perdeOyna: 0 } as SesTanim;
    let gecen = 0;
    for (let i = 0; i < 300; i++) if (sn.izin('x', tn, 0)) gecen++;
    ok(gecen === 1, 'aynı andaki 300 patlama tek ses');
    for (let t = 60; t <= 1000; t += 10) if (sn.izin('x', tn, t)) gecen++;
    ok(gecen === 5, 'bitmeyen en çok 5 ses');
    sn.birak('x');
    ok(sn.izin('x', tn, 2000), 'biten ses yerini bırakır');
    const m = (ek: Partial<Parameters<typeof motorSesi>[0]>) => motorSesi({ hiz: 0, ftl: 0, sarj: 0, tunel: false, sonuk: false, ...ek });
    const top = (q: ReturnType<typeof m>) => q.motor + q.yol;
    ok(top(m({})) < 0.1 && top(m({ hiz: 1 })) < 0.3 && m({ hiz: 1 }).yol === 0, 'motor: dururken çok hafif, savaşta kısık, yolculuk sesi yok');
    ok([0, 0.1, 0.4, 1].every((f, i, a) => !i || top(m({ hiz: 1, ftl: f })) > top(m({ hiz: 1, ftl: a[i - 1] }))) && m({ ftl: 1 }).yol > 0.5, 'hızlı uçuşta artar, yolculuk sesi eklenir');
    ok([0, 0.3, 0.7, 1].every((s, i, a) => !i || (top(m({ sarj: s })) > top(m({ sarj: a[i - 1] })) && m({ sarj: s }).perde > m({ sarj: a[i - 1] }).perde)) && top(m({ tunel: true })) > top(m({ sarj: 1 })), 'sıçrama dolarken yükselir, tünelde en üstte');
    ok(top(m({ sonuk: true, ftl: 1 })) === 0, 'güçsüz gemide motor susar');
    ok(Object.values(SESLER).every(t => !('yanki' in t)), 'hiçbir ses yankılanmaz');
    for (const [ad, t] of Object.entries(SESLER)) ok(t.katman.length > 0 && t.katman.every(k => !!k.dosya !== !!k.sentez && k.kazanc > 0 && k.kazanc <= 1.2) && t.enCok > 0, `${ad}: ses tanımı tutarlı`);
}

// ---------------------------------------------------------------- telsiz ve tuş ipuçları
{
    ok(satirSuresi('Kısa.') === 3.2 && Math.abs(satirSuresi('x'.repeat(60)) - 4.7) < 1e-9, 'satır okunacak kadar durur');
    const tk = new TelsizKuyruk();
    ok(tk.ekle('izgara') && !tk.ekle('izgara') && !tk.ekle('yok'), 'aynı kayıt iki kez çalmaz, bilinmeyen kod yok sayılır');
    ok(tk.adim(0)?.soz === TELSIZ.izgara[0].soz && !tk.ekle('izgara') && tk.adim(60)?.soz === TELSIZ.izgara[1].soz, 'gizli sekmeden dönüşte satır atlanmaz');
    ok(tk.dolu && tk.adim(60) === null && !tk.dolu, 'kuyruk biter');
    ok(tk.ekle('izgara') && tk.adim(0)?.soz === TELSIZ.izgara[0].soz, 'bitmiş kayıt yeniden dinlenebilir');
    tk.kirp();
    tk.ekle('enkaz');
    ok(tk.adim(0)?.soz === TELSIZ.izgara[0].soz && tk.adim(60)?.soz === TELSIZ.enkaz[0].soz, 'yeni adım gelince söylenen satır biter, söylenmemiş eski satır atlanır');

    const rd: RehberDurum = {
        adim: 'uyanis', bekle: false, bayrak: 0, sema: 'wasd', kilit: false, menzilde: false,
        alanda: false, gemiAcik: false, dondurdu: false, tutuyor: false, hedefSecili: false,
        ikinciTus: 'E', uzak: 900, dusmanUzak: 0,
    };
    const rk = (o: Partial<RehberDurum>) => rehberSec({ ...rd, ...o });
    const ADIM14 = ['uyanis', 'kamera', 'ilk_temas', 'enkaz', 'izgara', 'taktik', 'hiz_bari', 'harita', 'damar', 'cekirdek', 'bekci', 'ikinci_silah', 'sicrama', 'isik'];
    const nedenler = ADIM14.map(a => aciklamaIcerigi(a)).filter(a => a !== null);
    ok(nedenler.map(a => a.adim).join() === 'izgara,taktik,hiz_bari,damar,sicrama' && nedenler.every(a => a.ozet.length < 110 && a.maddeler.length < 3), 'neden paneli yalnız gereken derste açılır ve kısadır');
    ok(aciklamaIcerigi('ekli') === null && rk({ adim: 'ekli' }) === null, 'kaldırılan ekli (Mavi/Mor) adımı için rehber ve açıklama yok');
    // Açılıştan sonra: gövdesi olmayan yanaşınca Tersane'ye yollanır, bedeli hazır olunca kanatlar hatırlatılır
    ok(rk({ adim: 'yagma' }) === null && rk({ adim: 'yagma', govde: 'yok' }) === null && rk({ adim: 'yagma', govde: 'yok', istasyon: 'yanasik' })!.tuslar[0] === 'F'
        && rk({ adim: 'sir', govde: 'yok', istasyon: 'acik' })!.is === 'Tersane sekmesinden bir gövde seç', 'gövde dersi yalnız istasyonda');
    ok(rk({ adim: 'yagma', govde: 'kanat' }) === null && rk({ adim: 'yagma', govde: 'kanat', istasyon: 'yanasik' })!.tuslar[0] === 'F' && rk({ adim: 'yagma', govde: 'kanat', istasyon: 'acik' })!.is === 'Tersanede kanatları yaptır', 'bedeli hazır olan kanatlar istasyonda hatırlatılır');
    ok(ADIM14.every(adim => rk({ adim, bekle: true }) === null), 'zorunlu sessiz beklemede (bekle=true) hiçbir adımda kart görünmez');
    ok(rk({})!.tuslar.join('') === 'WASD' && rk({ sema: 'fare' })!.tuslar[0] === 'Sol tık', 'kart seçili şemayı söyler');

    // T1: Öğrenilen kontroller bir daha tekrar gösterilmez (Sol Tık ↔ Boşluk titremesi yok)
    ok(ADIM14.every(adim => rk({ adim, ogrenilen: new Set(['hareket', 'kamera', 'hedef_sec', 'ates', 'roket', 'harita', 'gemi', 'silah2']) }) !== null), 'adım bitene kadar ne yapılacağı hep yazar');
    ok(rk({ adim: 'ilk_temas', dusmanUzak: 600 })!.is.includes('oku izle') && rk({ adim: 'ilk_temas', dusmanUzak: 600, kilit: true })!.is === 'Ateş et', 'ekranda olmayan düşmana tıkla denmez');
    ok(rk({ adim: 'ilk_temas' })!.tuslar[0] === 'Sol Tık'
        && rk({ adim: 'ilk_temas', ogrenilen: new Set(['hedef_sec']) })!.tuslar[0] === 'Boşluk'
        && rk({ adim: 'ilk_temas', ogrenilen: new Set(['hedef_sec', 'ates']) })!.tuslar.length === 0,
        'Sol Tık ve Boşluk birer kez öğretilir, bir daha tekrarlanmaz');
    const ogrMap = new Map<string, string>();
    const ogrDepo = { getItem: (k: string) => ogrMap.get(k) ?? null, setItem: (k: string, v: string) => { ogrMap.set(k, v); } };
    ogrenilenYaz(ogrDepo, 'Ali', new Set(['hareket', 'ates']));
    ok(ogrenilenOku(ogrDepo, 'ALİ').has('ates') && !ogrenilenOku(ogrDepo, 'Veli').has('ates'), 'öğrenilen kontroller pilota özel kalıcı saklanır');

    // T5: Bölge 2 Izgara alt adımları ve tam şekil sarı ızgara hücreleri
    ok(rk({ adim: 'izgara' })!.isik === 'gemiSimge'
        && rk({ adim: 'izgara', gemiAcik: true })!.isik === 'kalkanParca'
        && rk({ adim: 'izgara', gemiAcik: true, bayrak: EG_BAYRAK.kalkan })!.isik === 'motorParca'
        && rk({ adim: 'izgara', gemiAcik: true, bayrak: EG_BAYRAK.kalkan | EG_BAYRAK.motor })!.isik === 'cokluParca'
        && rk({ adim: 'izgara', gemiAcik: true, bayrak: EG_BAYRAK.kalkan | EG_BAYRAK.motor | EG_BAYRAK.bagla })!.tuslar[0] === 'G',
        'ızgara dersi sırayla: G aç → Kalkan → Motor → Çoğaltıcı → G kapat');
    const kareStr = (ks: ReturnType<typeof rehberHedefKareler>) => ks?.map(h => h.join(',')).join(';') ?? '';
    ok(kareStr(rehberHedefKareler('kalkanParca')) === '6,2;6,3'
        && kareStr(rehberHedefKareler('motorParca')) === '3,5;4,5'
        && kareStr(rehberHedefKareler('cokluParca')) === '5,1'
        && kareStr(rehberHedefKareler('silahParca')) === '3,2;3,3;4,3;4,4',
        'ekipman ve yeni skill hedefleri tam şekil hücreleriyle parlar');

    // T6: Taktik adımında V/arkadan zorunlu değil, yalnız Roket Q bir kez gösterilir
    ok(rk({ adim: 'taktik' })!.tuslar[0] === 'Q' && rk({ adim: 'taktik', ogrenilen: new Set(['roket']) })!.tuslar.length === 0, 'taktik adımında zorunlu V/arkadan kartı yok; Q bir kez gösterilir');

    // T8: Hız barı açıklaması görsel şemalı (gökcismi solda kapalı / sağda açık)
    const hbAc = aciklamaIcerigi('hiz_bari')!;
    const hbSema = hizBariSemasiHtml();
    ok(rk({ adim: 'hiz_bari' })!.isik === 'hizBari' && hbAc.hizSemasi === true
        && hbSema.includes('SOLDA') && hbSema.includes('SAĞDA') && hbSema.includes('IŞIK HIZI') && hbSema.includes('Gökcismi')
        && (hbSema.match(/<svg/g)?.length ?? 0) === 2,
        'hız barı sağ panelde 2 durumlu görsel şemayla (solda kapalı / sağda açık) açıklanır');

    // Bölge 4-5: Harita Tab/otopilot, Bekçi ganimet (Yıldırım) ve 2. silah S-şekli
    ok(rk({ adim: 'harita' })!.tuslar[0] === 'Tab' && rk({ adim: 'harita', hedefSecili: true })!.tuslar[0] === 'Shift', 'harita: önce Tab/hedef seç, sonra Shift otopilot');
    ok(rk({ adim: 'bekci', bayrak: EG_BAYRAK.bekciGanimet })!.is.includes('Yıldırım'), 'Bekçi ölünce Yıldırım silahını topla kartı gelir');
    ok(rk({ adim: 'ikinci_silah', gemiAcik: true })!.isik === 'silahParca' && rk({ adim: 'yagma' }) === null, 'ikinci silahta Yıldırım şekli parlar, açılıştan sonra kart yok');
    ok(rehberIsikSecici('hizBari') === '.hizbar' && rehberIsikSecici('gemiSimge') === '.r-simge[data-id="gemi"]', 'hız barı ve gemi simgesi seçicileri doğru');
    const ylPoi = [{ kod: 'YL-28-6/kusak' }, { kod: 'YL-28-6/cekirdek' }];
    ok(hikayeHedefCoz('kusak', 'YL-28-6', ylPoi) === 'YL-28-6/kusak'
        && hikayeHedefCoz('cekirdek', 'YL-28-6', ylPoi) === 'YL-28-6/cekirdek'
        && hikayeHedefCoz('Sultanhanı', 'YL-28-6', ylPoi) === 'Sultanhanı'
        && hikayeHedefCoz('Sultanhanı/yagma', 'Sultanhanı', ylPoi) === 'Sultanhanı/yagma',
        'çıplak açılış POI adları tam sistem koduna çözülür, han/tam kodlar korunur');
}

// ---------------------------------------------------------------- aşamalı ekran ve uzaydaki yazılar
{
    const ak = (o: Ozellik, kod: string, sis = 'Sultanhanı', serbest?: 1) => acikMi(o, { hikaye: adimNo(kod), serbest }, sis);
    ok(!ak('durum', 'kamera') && ak('durum', 'ilk_temas') && !ak('gemi', 'enkaz') && ak('gemi', 'izgara') && !ak('hiz', 'taktik') && ak('hiz', 'hiz_bari') && !ak('katman', 'hiz_bari') && ak('katman', 'harita') && ak('damar', 'damar', 'YL-28-6') && !ak('gorev', 'isik') && ak('sistem', 'yagma') && !ak('lab', 'yagma') && ak('lab', 'sonmus') && !ak('galaksi', 'sonmus') && ak('galaksi', 'muhur'), 'sistemler 5 bölge sırasıyla açılır');
    ok(ak('galaksi', 'yagma', 'VM-91-4'), 'partiyle Sultanhanı\'ndan çıkmış yeni pilot haritasız kalmaz');
    ok((Object.keys(ACILIR) as Ozellik[]).every(o => ak(o, 'yagma', 'Sultanhanı', 1)), 'eski pilotta her şey açık');
    ok(yeniAcilan(adimNo('yagma'), adimNo('sonmus')).sort().join() === 'damar,lab,takas' && yeniAcilan(5, 5).length === 0, 'yeni açılan bir kez duyurulur');
    const yer = (kod: string, x: number, tur: ScPoi['tur'] = 'gezegen'): ScPoi => ({ kod, ad: kod, tur, x, z: 0, localR: 0, exR: 0, kutleR: 0, r: 1 });
    const yerler = [yer('kusak', 500, 'kusak'), yer('a', 1_000), yer('b', 2_000), yer('c', 3_000), yer('uzak', 90_000), yer('d', 14_000)];
    const sec = (o: object) => etiketSec(yerler, { x: 0, z: 0, hedef: 'uzak', gorevYeri: null, savasta: false, damar: new Set<string>(), ...o }).join();
    ok(sec({ damar: new Set(['kusak']) }) === 'uzak,kusak,a', 'kristali kalan kuşağın adı yazılır, boşalanın yazılmaz');
    ok(sec({}) === 'uzak,a,b' && sec({ hedef: 'a' }) === 'a,b,c', 'hedef + en yakın iki gök cismi, hedef iki kez sayılmaz');
    ok(sec({ savasta: true }) === 'uzak' && sec({ hedef: null, savasta: true }) === '' && sec({ hedef: null, x: 60_000 }) === '', 'savaşta yalnız hedef, 12.000 br ötesindeki gök cismi yazılmaz');
    const yp = (kod: string, tur: ScPoi['tur'], x = 0) => ({ kod, tur, x, z: 0, ad: kod, localR: 4_000, exR: 0, kutleR: 0, r: 500 }) as ScPoi, io = { gorevYeri: 'S/yagma', damarVar: (k: string) => k === 'S/b1' };
    ok(['han', 'hikaye', 'hikaye', 'kusak', 'kusak', 'yildiz', 'gezegen', 'ay'].map((t, i) => poiIkonu(yp(['S', 'S/yagma', 'S/olay_kule', 'S/b1', 'S/b2', 'S/yildiz', 'S/1', 'S/1m1'][i], t as ScPoi['tur']), io)).join() === 'istasyon,gorev,olay,damar,,yildiz,gezegen,ay', 'her yerin tek simgesi; kristali biten kuşağın yok');
    const l = [yp('S', 'han', 200_000), yp('S/yagma', 'hikaye', 150_000), yp('S/olay_kule', 'hikaye', 25_000), yp('S/olay_kasa', 'hikaye', 40_000), yp('S/1', 'gezegen', 5_000), yp('S/2', 'gezegen', 9_000), yp('S/3', 'gezegen', 11_000)];
    ok(etiketSec(l, { x: 0, z: 0, hedef: null, gorevYeri: 'S/yagma', savasta: false, damar: new Set() }).sort().join() === 'S,S/1,S/2,S/olay_kule,S/yagma', 'istasyon ve hikâye hep, karşılaşma 30.000 br\'ye dek, iki gök cismi');
    ok(etiketSec(l, { x: 0, z: 0, hedef: 'S/3', gorevYeri: 'S/yagma', savasta: true, damar: new Set() }).join() === 'S/3', 'savaşta yalnız hedef');
    ok(['istasyon', 'gorev', 'ara', 'olay', 'damar', 'yildiz', 'gezegen', 'ay', 'parti', 'ben'].every(q => ikonSvg(q as YerIkon, 18).startsWith('<svg')), 'her simge çizilir');
}

// ---------------------------------------------------------------- Laboratuvar satırları
{
    const k = yeniKayit(), lz = k.parcalar.find(p => p.tur === 'lazer')!, sat = (is: string) => labSatirlari(lz, k).find(s => s.is === is)!;
    k.kredi = 100_000; k.maden.yakut = 4;
    ok(labSatirlari(lz, k).map(s => s.maden).join() === 'kukurt,bakir,yakut,elmas,kobalt,iridyum,oniks', 'her madenin bir satırı var');
    ok(!sat('yukselt').uygun && sat('yukselt').bedel === 5 && sat('yukselt').var_ === 4 && !sat('yukselt').neden, 'maden yetmiyorsa bedeli ve eldeki yazar');
    ok(!sat('dahili').uygun && !!sat('dahili').neden, 'gri silahın dahilisi olmaz, nedeni yazar');
    ok(eksikMadenler(lz, k).includes('yakut') && !eksikMadenler(lz, k).includes('kobalt') && eksikMadenler(null, k).length === 0, 'eksik maden: yalnız yapılabilecek işlerinki');
    k.maden.yakut = 5;
    ok(sat('yukselt').uygun && k.maden.yakut === 5 && lz.n === 0, 'yetince açılır; satıra bakmak bir şey harcamaz');
    k.kredi = 0;
    ok(!sat('yukselt').uygun && /Kredi/.test(sat('yukselt').neden), 'Kredi yetmeyince nedeni yazar');
    k.kredi = 100_000; lz.n = 4;
    ok(!sat('yukselt').uygun && !!sat('yukselt').neden, 'turuncu daha yükselmez');
    for (const t of MADEN_TURLERI) k.maden[t] = 500;
    lz.muhurlu = 1;
    ok(labSatirlari(lz, k).every(s => !s.uygun && s.neden), 'aşırı yüklüde hiçbir iş yapılamaz');
}

// ---------------------------------------------------------------- telsiz: görev sözü hikâyenin arkasından gelir, kaybolmaz
{
    const k = new TelsizKuyruk(), soz: string[] = [];
    k.ekle('taktik'); k.adim(0.1); k.ekle('g_fener'); k.ekle('g_kor');
    k.kirp(); k.ekle('muhur');   // yeni adım
    for (let i = 0; i < 600 && k.dolu; i++) { const s = k.adim(0.1); if (s && soz[soz.length - 1] !== s.soz) soz.push(s.soz); }
    const sira = [TELSIZ.taktik, TELSIZ.muhur, TELSIZ.g_fener, TELSIZ.g_kor].flat().map(s => s.soz);
    ok(soz.join('|') === sira.join('|'), 'önce söylenen biter, sonra hikâye, sonra görevler');
}

// ---------------------------------------------------------------- takas: neyin değiştiği seçilir
{
    const k = yeniKayit(), [p1, p2] = k.parcalar, y = (o: Partial<TakasYani>): TakasYani => ({ id: 'a', ad: 'A', parcalar: [p1], halkalar: [], maden: { yakut: 3 }, kredi: 10, onay: false, ...o });
    ok(teklifFarki(y({}), y({})).length === 0 && teklifFarki(y({}), y({ onay: true })).length === 0, 'aynı teklifte fark yok');
    ok(teklifFarki(y({}), y({ parcalar: [p2], halkalar: k.halkalar, maden: { yakut: 2, elmas: 1 }, kredi: 11 })).join() === `p:${p1.id},p:${p2.id},h:${k.halkalar[0].id},m:yakut,m:elmas,kredi`, 'eklenen, çıkan ve sayısı değişen satırlar');
    ok(teklifFarki(y({ maden: {} }), y({ maden: { yakut: 0 } })).length === 0, 'sıfır ile yok aynı');
}

// ---------------------------------------------------------------- varış kartı
{
    const Z = 1_797_000_000, l = galaksi(), sn = l.find(s => sistemSinyali(s, Z) && sistemMadeni(s).zengin === 3)!, q = sistemSinyali(sn, Z)!, m = sistemMadeni(sn).tur;
    const v = varisSatirlari(sn, [m], Z);
    ok(v.length === 2 && v[0].includes('◆◆◆') && v[0].includes('Laboratuvar') && v[1].includes(`${Math.ceil(q.kalan / 60)} dk`), 'önce istediğin maden, sonra sinyal ve dakikası');
    ok(varisSatirlari(sn, [], Z, new Set([`${sn.kod}|sinyal`])).join() === KIMLIK[sn.yildiz].soz, 'ikisi de yoksa yalnız yıldızın sözü; biten sinyal yazılmaz');
    ok(varisSatirlari(sn, [m], Z, new Set(), 'Dilsiz Fener').length === 3, 'en çok üç satır');
}

// ---------------------------------------------------------------- ekli düşmanın adı
{
    const b = dusmanBasligi(4, 1, ['korlu'], null);
    ok(b.ad === 'Korlu Topçu' && b.renk === 2 && b.etiketler.length === 1 && !!b.etiketler[0].soz, 'mavi lider: ekiyle anılır');
    const c = dusmanBasligi(14, 2, ['kabuklu', 'donduran'], null);
    ok(c.ad === 'Kabuklu Donduran Avcı' && c.renk === 3, 'mor lider: iki ekiyle');
    const m = dusmanBasligi(2, 0, ['onder'], 'Fırtına Veziri');
    ok(m.ad === 'Fırtına Veziri' && m.renk === 4 && m.etiketler[0].ad === 'Önder' && dusmanBasligi(2, 0, [], null).ad === 'Bölge Muhafızı', 'muhafız kendi adıyla, ekleri etikette');
    ok(dusmanBasligi(5, 0, [], null).ad === 'Yuva' && dusmanBasligi(5, 0, [], null).renk === -1, 'eksiz düşman yalın');
    ok(Object.keys(BUYUK_TUR_KOD).length + 2 === Object.keys(BUYUK).length && BUYUK[13] && BUYUK[14], 'ağdaki her büyük düşman kodunun gövdesi var');
}

// ---------------------------------------------------------------- parlayan kristal
{
    const l = Array.from({ length: 121 }, (_, i) => 6 - i * 0.05).slice(0, 120), sakin = l.map(k => parlama(k, 6, true)), v = l.map(k => parlama(k, 6, false));
    ok(v.every(g => g > 0.35) && sakin.every((g, i) => i === 0 || g < sakin[i - 1]), 'parlama süre boyunca seçilir, giderek söner');
    const donus = (d: number[]) => d.filter((g, i) => i > 1 && (g - d[i - 1]) * (d[i - 1] - d[i - 2]) < 0).length;
    ok(donus(v.slice(0, 90)) === 0 && donus(v.slice(90)) >= 4 && donus(sakin) === 0, 'son bir buçuk saniyede çakar; parlamaları azalt açıkken çakmaz');
    ok(parlama(0, 6, false) === 0, 'süre bitince söner');
}

// ---------------------------------------------------------------- ölü gemilerin ışığı
{
    let cakma = 0, once = 0, enAz = 1, enCok = 0;
    for (let t = 0; t < 60; t += 1 / 60) { const v = titrek(t, 1.7, false); if (once < 0.5 && v >= 0.5) cakma++; once = v; enAz = Math.min(enAz, v); enCok = Math.max(enCok, v); }
    ok(enAz >= 0 && enCok <= 1 && enAz < 0.05 && enCok > 0.8 && cakma > 10 && cakma < 60 * 3, `ışık düzensiz titrer, saniyede üçten az çakar (${cakma}/60 sn)`);
    let ust = 0;
    for (let t = 0; t < 60; t += 0.1) ust = Math.max(ust, Math.abs(titrek(t + 0.1, 0, true) - titrek(t, 0, true)));
    ok(ust < 0.03, 'parlamaları azalt: çakma yerine yavaş nefes');
}

// ---------------------------------------------------------------- oyunun kendi modelleri
for (const [ad, m] of Object.entries(MODEL)) ok(m.boy > 0 && m.ucgen > 0 && /^\/assets\/model\/\w+\.glb$/.test(m.yol), `model kaydı: ${ad}`);
{
    const k = modelKur('gemi_govde');
    ok(k.g.children.length === 0 && k.soket.motor.length > 0 && k.soket.namlu.length > 0 && k.isik === null, 'model dosyası gelmeyince istisna yok, oyun sürer');
    ok([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].every(t => BUYUK[t] && BUYUK[t].model in MODEL), 'her büyük düşman türünün gövdesi var');
    const g0 = (ofkeli: boolean, can: number) => { let en = 9, cok = 0; for (let t = 0; t < 20; t += 0.05) { const v = catlakGucu(ofkeli, can, t, 3, false); en = Math.min(en, v); cok = Math.max(cok, v); } return [en, cok]; };
    ok(g0(false, 1)[1] < g0(true, 1)[0] && g0(true, 1)[0] === g0(true, 1)[1] && g0(true, 0.1)[0] < 0.6 && g0(true, 0.1)[1] > 1, 'öfkeli parlar; canı azalan titrer, sağlam olan titremez');
    // Takılı silah gemide ızgaradaki yerinin karşılığına oturur
    ok(([[1, 2, 'bicak'], [8.5, 2, 'top'], [1, 8, 'kanat_sol'], [8.3, 8, 'kanat_sag'], [4, 8, 'govde'], [5, 1, 'cekirdek']] as const).every(([x, y, p]) => silahYeri(x, y).parca === p), 'silah ızgaradaki yerinin gövdesinde görünür');
    ok((Object.keys(MODEL) as ModelAd[]).length === new Set(Object.values(MODEL).map(m => m.yol)).size, 'her model ayrı dosya');
}

// ---------------------------------------------------------------- beş parçalı gemi
{
    ok(gemiParcalari(1, 0).join() === 'cekirdek' && gemiParcalari(4, 0).join() === 'cekirdek,govde', 'kokpit tek başına, gövde alınınca arkası gelir');
    ok(gemiParcalari(2, 15).join() === 'cekirdek,govde,kanat_sag,kanat_sol,bicak,top' && gemiParcalari(1, 8).join() === 'cekirdek,top', 'açılmamış parça çizilmez');
    const k = buildGemi3D(4, 'kervan', 15);
    ok(k.soket.motor.length > 0 && k.soket.namlu.length > 0 && k.adalar === 15, 'parça dosyası gelmese de oyun sürer');
}

// ---------------------------------------------------------------- pilot seçme ekranı
{
    ok(adEkle(['a', 'b'], 'c').join() === 'c,a,b' && adEkle(['a', 'b'], 'b').join() === 'b,a', 'son oynanan pilot başa gelir');
    ok(adEkle(['IŞIK', 'b'], 'ışık').join() === 'ışık,b', 'aynı kayda giden ad iki kez yazılmaz');
    ok(adCikar(['Ali', 'IŞIK', 'Veli'], 'ışık').join() === 'Ali,Veli' && adCikar(['Ali'], 'ali').length === 0, 'silinen pilot listeden çıkar');
    ok(adOku('["a","b"]', null).join() === 'a,b' && adOku(null, 'osman').join() === 'osman' && adOku('["a"]', 'osman').join() === 'osman,a' && adOku('["osman"]', 'osman').join() === 'osman', 'eski tek ad listeye girer');
    ok(adOku('bozuk', null).length === 0 && adOku('{"a":1}', null).length === 0 && adOku('["a",3,null]', null).join() === 'a', 'bozuk liste ekranı düşürmez');
}

// ---------------------------------------------------------------- bağlantı adresi
{
    const wa = (o: object) => wsAdresi({ protocol: 'http:', hostname: 'localhost', host: 'localhost:3000', port: '3000', search: '', ...o });
    ok(wa({}) === 'ws://localhost:3003' && wa({ search: '?oyunport=4003' }) === 'ws://localhost:4003', 'geliştirme sayfası oyun sunucusuna gider');
    ok(wa({ hostname: '100.90.1.2', host: '100.90.1.2:3003', port: '3003' }) === 'ws://100.90.1.2:3003', 'davet sayfası geldiği kapıya bağlanır');
    const m = new Map<string, string>(), depo = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } };
    const a = anahtarOku(depo, 'Ali');
    ok(/^[0-9a-f]{32}$/.test(a) && anahtarOku(depo, 'Ali') === a && anahtarOku(depo, 'Veli') === a, 'tarayıcının anahtarı bir kez üretilir');
    ok(!anahtarYaz(depo, 'ALİ', 'yanlış kod') && anahtarYaz(depo, 'ALİ', ` ${'C'.repeat(32)} `) && anahtarOku(depo, 'ali') === 'c'.repeat(32) && anahtarOku(depo, 'Veli') === a, 'başka tarayıcıdan gelen kod yalnız o pilotu açar');
    ok(wa({ protocol: 'https:', hostname: 'oyun.example.com', host: 'oyun.example.com', port: '' }) === 'wss://oyun.example.com', 'tünelde güvenli bağlantı');
}

// ---------------------------------------------------------------- harita: rota, etiket, panel, arama, yer imi
{
    let yer = 'Sultanhanı', oz = 100;
    const rd = new RotaDurumu(() => yer, () => ({ dolu: oz, kap: 100, menzil: 2000 }));
    rd.sec(sistemBul('Ağzıkara Han'));
    ok(rd.rota!.length === 4 && rd.hesap()!.gerek === 75 && rd.gidilecek().map(s => s.kod).pop() === 'Ağzıkara Han', 'üç durak, 75 Öz, depo bütün yola yeter');
    oz = 32; ok(rd.guncelle() && rd.hesap()!.yeter === 1 && rd.gidilecek().length === 1 && !rd.guncelle(), 'yakıt azalınca yolculuk yettiği durakta biter');
    const ilk = rd.siradaki()!.kod; yer = ilk;
    ok(rd.guncelle() && rd.rota![0].kod === ilk && rd.rota!.length === 3, 'yol kesilince rota kaldığı duraktan sürer');
    yer = 'Alay Han'; rd.guncelle(); ok(rd.rota![0].kod === 'Alay Han', 'rota dışına çıkınca yeniden çizilir');
    yer = 'Ağzıkara Han'; rd.guncelle(); ok(rd.hedef === null && rd.siradaki() === null, 'varınca hedef düşer');

    // Yol üstünde ara: duraklar değişir, sıçrayınca seçim korunur
    yer = 'Sultanhanı'; oz = 100;
    rd.sec(sistemBul('Ağzıkara Han'));
    const beyaz = (s: Sistem) => s.yildiz === 'beyaz', say = () => rd.rota!.slice(1, -1).filter(beyaz).length;
    ok(say() === 0 && rd.yolUstu(beyaz) === 1 && say() === 1 && rd.rota!.length === 4, 'yol üstünde arama durakları değiştirir');
    yer = rd.siradaki()!.kod; rd.guncelle();
    ok(rd.rota!.length === 3 && rd.yolUstu(null) === 0, 'sıçrayınca rota kısalır, arama kapanınca düz rotaya döner');
}
{
    const ad = (x: number, y: number, oncelik: number) => ({ x, y, en: 60, oncelik });
    const y1 = etiketYerlestir([ad(100, 100, 2), ad(104, 102, 1), ad(400, 100, 3)], [], 9);
    ok(y1.every(q => q) && (Math.abs(y1[0]!.y - y1[1]!.y) >= 15 || Math.abs(y1[0]!.x - y1[1]!.x) >= 60), 'üst üste düşen iki etiket ayrı yerlere konur');
    ok(etiketYerlestir([ad(100, 100, 1)], [[0, 0, 300, 300]], 9)[0] === null, 'panelin altına etiket yazılmaz');
    const on = etiketYerlestir(Array.from({ length: 50 }, (_, i) => ad(i * 80 % 1600, 50 * Math.floor(i / 20) + 40, i)), [], 10);
    ok(on.filter(q => q).length === 10 && on[0] !== null, 'en öncelikli on tanesi');
}
{
    interface PanelVerisi {
        ad: string; sinif: string; soz: string; yer: string; tehlike: 1 | 2 | 3 | 4 | 5; ganimet: 1 | 2 | 3; uzak: number;
        maden: MadenTur; zengin: 1 | 2 | 3; karsilasma: { ad: string; bitti: boolean }[]; dusman: string[];
        muhafiz: string; essiz: string[]; gezegen: number; ay: number; kusak: number; burada: string[];
    }
    ok(panelVerisi(HANLAR[0], HANLAR[0], [], new Set()).uzak === 0, 'bulunduğun yer sıfır uzaklıkta');
}
{
    const bos: HaritaBilgi = { pilotlar: [['k', 'Kaan', 'YM-00-8', 0, null]], gorev: new Set(), sinyal: () => false, kesif: () => [], yerImi: new Set(), ben: 'Ali' };
    const bul = (m: string, b = bos) => ara(m, HANLAR[0], b).map(q => q.s.kod), gezmis = { ...bos, kesif: () => ['Ali'] };
    ok(bul('elmas', gezmis).slice(0, 2).join() === 'YL-29-6,YL-19-4' && bul('BEYAZ cüce', gezmis)[0] === 'YL-29-6', 'gezilmiş yıldızda zengin damar biraz uzakta olsa da öne çıkar');
    const enYakin = ara('elmas', HANLAR[0], bos).map(q => q.uzak);
    ok(enYakin.length === 5 && enYakin.every((u, i) => !i || u >= enYakin[i - 1]), 'gezilmemiş yıldızın zenginliği aramadan sızmaz: yalnız yakınlık sayılır');
    const s = sistemBul('YL-29-6')!, ek = { sinyal: null, gorev: null, atlas: true, isaretli: false, buradami: false, yerImi: false, ilkGoren: null, rotaYazi: 'Rota çiz', sefer: null, duzey: 'galaksi' as const };
    const karanlik = panelHtml(s, panelVerisi(s, HANLAR[0], [], new Set()), { ...ek, bilinir: false }), acik = panelHtml(s, panelVerisi(s, HANLAR[0], [], new Set()), { ...ek, bilinir: true });
    ok(karanlik.includes('Keşfedilmedi') && !/Bölge muhafızı|Burada ne var|Düşmanlar|Sisteme bak|◆/.test(karanlik) && karanlik.includes('Rota çiz') && /Bölge muhafızı/.test(acik) && /Sisteme bak/.test(acik), 'gidilmemiş yıldız seçilir ama içi yazmaz');
    ok(bul('SUYA')[0] === 'Ağzıkara Han' && bul('yl-18').every(k => k.startsWith('YL-18')) && bul('kaan')[0] === 'YM-00-8', 'han, adres ve arkadaş adıyla bulunur');
    ok(bul('').length === 0 && bul('zzzz').length === 0, 'boş ya da bilinmeyen arama boş döner');
    const f = (s: Parameters<typeof suzgecUyar>[0]) => suzgecUyar(s, { ...bos, kesif: k => (k === 'YM-00-8' ? ['Kaan'] : k === 'YL-18-3' ? ['Ali', 'Kaan'] : []) });
    const [ym, yl, yok] = ['YM-00-8', 'YL-18-3', 'YL-29-6'].map(k => sistemBul(k)!);
    ok(f({ tur: 'arkadas' })(ym) && !f({ tur: 'arkadas' })(yl) && f({ tur: 'maden', maden: 'elmas' })(yok), 'arkadaş ve maden süzgeci');
    const m = new Map<string, string>(), depo = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); } };
    ok(yerImiDegistir(depo, 'Ali', 'YL-25-2').join() === 'YL-25-2' && yerImiOku(depo, 'ALİ').length === 1 && !yerImiOku(depo, 'Veli').length && !yerImiDegistir(depo, 'Ali', 'YL-25-2').length, 'yer imi pilota özel, ikinci basış kaldırır');
    m.set('oyun.yerimi.ali', 'bozuk'); ok(!yerImiOku(depo, 'Ali').length, 'bozuk yer imi listesi haritayı düşürmez');
}
{
    const y = [0, 32_000, 50_000, 143_000, 260_000].map(yaricapHarita);
    ok(y[0] === 20 && y.every((v, i) => !i || v > y[i - 1]) && y[4] <= 130 && y[2] - y[1] >= 6, 'sistem haritası: iç gezegenler üst üste binmez, dış boşluk ekranı yemez');
}

ok(yerAdi('YL-16-2/olay_arena') === 'YL-16-2 · Arena' && yerAdi('Sultanhanı') === 'Otrar', 'karşılaşmanın adı okunur');

// ---------------------------------------------------------------- sistem haritası: yer ve tıklama
{
    const s = HANLAR[0], poi = sistemPoiListesi(sistemUret(s), s), han = poi.find(p => p.tur === 'han')!;
    const R: Record<string, number> = { yildiz: 8, gezegen: 3 }, g = new Map(poi.filter(p => R[p.tur]).map(p => [p.kod, { ...haritaYeri(p.x, p.z), r: R[p.tur] }]));
    const v = kiyisinda(han.x, han.z, poi, k => g.get(k)), kendi = haritaYeri(han.x, han.z);
    ok(Math.hypot(v.x - kendi.x, v.z - kendi.z) < 8 && Math.hypot(v.x, v.z) > 60, 'istasyon haritada yıldızın dibinde değil, kendi yerinde');
    ok(poi.find(p => p.tur === 'yildiz')!.kod === yildizKodu(s) && yildizKodu(s) !== s.kod, 'yıldızın ve istasyonun kodu ayrı');
    const p1 = poi.find(p => p.tur === 'gezegen')!, g1 = g.get(p1.kod)!, d = kiyisinda(p1.x + 900, p1.z, poi, k => g.get(k));
    ok(Math.abs(Math.hypot(d.x - g1.x, d.z - g1.z) - g1.r - 2.2) < 0.01, 'gezegenin dibindeki şey kıyısında durur');
    const k = [{ kod: 'kule', x: 100, y: 100, en: 24, boy: 24, simge: true }, { kod: 'delta', x: 104, y: 96, en: 80, boy: 15, simge: false }];
    ok(isabet(k, 108, 106) === 'kule' && isabet(k, 170, 104) === 'delta' && isabet(k, 300, 300) === null, 'önce simge, sonra yazı');
}

// ---------------------------------------------------------------- itki ve tahmin
{
    const es = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b), it = new Itki();
    ok(es(it.adim(true, true), { itki: true }) && it.adim(true, true) === null && es(it.adim(true, false), { itki: false }) && it.adim(false, true) === null, 'itki yalnız değişince yollanır, harita açılınca bırakılır');

    /** Tahmin ile sunucu 5 sn itkiyle uçar; düzeltme yok; fark saniye olarak (o hızda kaç sn'lik yol). `burun`: ortada sunucudaki burun bu kadar döner, paketler tahmini düzeltir. */
    const uc = (tur: HalkaTur, burun = 0): { fark: number; burun: number } => {
        const e = evrenKur(3), p = giris(e, 'a', 'A', () => ({ ...yeniKayit('A'), hikaye: adimNo('sonmus') })), su = e.sistemler['Sultanhanı'], g = su.gemiler.a, t = new Tahmin(), once = performance.now;
        halkaTak(p.kayit, halkaEkle(p.kayit, tur).id);
        Object.assign(g, { x: 150_000, z: -200_000, yon: 0, scYon: 0 });
        const paket = () => sistemDurumPaketi(su, sistemGemileri(su), p, galaksiDurumu(e, p), false);
        let simdi = 0;
        performance.now = () => simdi;
        try {
            evrenAdim(e, 0.05);
            let d = paket();
            t.halka(ucusCarpani(p.kayit)); t.duzelt(d, d.g[0]);
            evrenNiyet(e, 'a', { t: 'gaz', itki: true }); t.itki(true);
            for (let i = 1; i <= 100; i++) {
                evrenAdim(e, 0.05);
                for (let j = 0; j < 10; j++) { simdi += 5; t.ilerlet(0.005, d.w.t + simdi / 1000, null); }
                if (burun && i === 50) { g.yon += burun; g.scYon += burun; }
                if (burun && i > 50) { d = paket(); t.duzelt(d, d.g[0]); }
            }
            const s = t.durum()!;
            return { fark: Math.hypot(s.x - g.x, s.z - g.z) / g.hiz, burun: s.yon - g.yon };
        } finally { performance.now = once; }
    };
    for (const tur of ['kervan', 'derin', 'sessiz', 'asiri'] as const) { const f = uc(tur).fark; ok(f < UC.ADIM, `${tur}: tahmin sunucuyla aynı yerde (${(f * 1000).toFixed(1)} ms)`); }
    const b = uc('kervan', 0.6); ok(Math.abs(b.burun) < 0.02, `hızlı uçuşta burun da sunucuya oturur (${b.burun.toFixed(3)} rad)`);
}

// ---------------------------------------------------------------- hız barı
{
    const bg: BarGirdi = { hiz: 181, tavan: { v: 398, neden: 'kuyu', kod: 'S/2' }, renk: '#a86a43', hedef: { ikon: 'gorev', ad: 'Yağmalanmış kervan', uzak: 64_200 }, sicrama: null }, b1 = barDurumu(bg);
    ok(Math.abs(b1.dolgu - 0.23) < 0.01 && Math.abs(b1.tavan! - 0.34) < 0.01 && b1.hiz === '1,8 km/sn' && b1.sag === 'Yağmalanmış kervan · 642 km', `normal uçuşta bar dolu, top gök cisminin tavanında (${JSON.stringify(b1)})`);
    const b2 = barDurumu({ ...bg, hiz: 14_356, tavan: { v: UC.V_MAX, neden: null, kod: null } });
    ok(b2.tavan === null && b2.hiz === '7,2c' && b2.sag.endsWith(' · 4 sn'), 'açık uzayda top yok; 1c üstünde varış süresi var');
    ok(barDurumu({ ...bg, hedef: null, sicrama: { ad: 'Ağzıkara Han', kalan: 6 } }).sag === 'J Ağzıkara Han · 6 durak', 'rota barda');
    ok(barDurumu({ ...bg, hedef: null }).sag === '', 'hedef yoksa sağ boş');
    const y3 = { kalan: 2.4, toplam: 5, nereden: 'Otrar', nereye: 'Suyab', tunel: false }, b3 = barDurumu({ ...bg, yolculuk: y3 }), b4 = barDurumu({ ...bg, yolculuk: { ...y3, kalan: 1, toplam: 4, tunel: true } });
    ok(b3.sicrama && b3.tavan === null && Math.abs(b3.dolgu - 0.52) < 1e-9 && b3.sag === 'Suyab · 3 sn' && b4.dolgu === 0.75 && b4.hiz === 'Otrar → Suyab' && b4.sag === '1 sn', 'sıçrama barı önce şarjı, tünelde yolu gösterir; hız ve tavan yazmaz');
}

// ---------------------------------------------------------------- klavyeyle uçuş
{
    const es = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
    const kl = new KlavyeSurus(), bas = (...t: string[]) => (k: string) => t.includes(k), g = { x: 100, z: 100, vx: 181, vz: 0, hiz: 181, ivme: 6, itki: false };
    ok(es(kl.adim(bas('w', 'd'), true, g), { t: 'yon', x: 0.71, z: -0.71 }) && kl.adim(bas('w', 'd'), true, g) === null, 'yön yalnız değişince yollanır');
    ok(es(kl.adim(bas('w', 's'), true, g), { t: 'git', x: 130, z: 100 }), 'karşıt tuşlar bırakmaktır; gemi duracağı yere gider');
    kl.adim(bas('a'), true, g); ok(kl.adim(bas('a'), false, g)?.t === 'git', 'harita açılınca ya da odak gidince yön bırakılır');
    kl.adim(bas('a'), true, g); kl.sifirla(); ok(kl.adim(bas('a'), true, g)?.t === 'yon', 'yeniden bağlanınca basılı yön yeniden yollanır');
    kl.adim(bas('a'), true, g); ok(es(kl.adim(bas(), true, { ...g, hiz: 9_000 }), { t: 'yon', x: 0, z: 0 }), 'hızlı uçuşta yalnız yön bırakılır');

    /** Sunucu 20 Hz, tahmin 144 Hz; niyet ve paket rtt/2 gecikir. Tuşlar 0,15–1,25 sn'de bir değişir, 13. sn'den sonra bırakılır. */
    const klavyeUcusu = (rtt: number, ucus: number) => {
        let kayma = 0, sonFark = 0, oturtma = 0, simdi = 0;
        const once = performance.now, YONLER = [['w'], ['w', 'd'], ['d'], ['s', 'd'], ['s'], ['s', 'a'], ['a'], ['w', 'a']];
        performance.now = () => simdi;
        try {
            for (let u = 0; u < ucus; u++) {
                const e = evrenKur(5 + u), p = giris(e, 'a', 'A', () => ({ ...yeniKayit('A'), hikaye: adimNo('sonmus') })), su = e.sistemler['Sultanhanı'], gm = su.gemiler.a;
                Object.assign(gm, { x: 150_000 + u * 900, z: -200_000, olumsuz: true });
                const t = new Tahmin(), ks = new KlavyeSurus(), paket = () => sistemDurumPaketi(su, sistemGemileri(su), p, galaksiDurumu(e, p), false);
                let tohum = 177 + u;
                const r = () => { tohum = (Math.imul(tohum, 1664525) + 1013904223) >>> 0; return tohum / 4294967296; };
                evrenAdim(e, 0.05);
                const d0 = paket(), t0 = d0.w.t;
                t.duzelt(d0, d0.g[0]);
                const yukari: { t: number; n: Niyet }[] = [], asagi: { t: number; d: DurumPaketi }[] = [];
                let tus: string[] = [], degis = 0, tick = 0;
                for (let i = 0; i < 16 * 144; i++) {
                    const z = i / 144;
                    simdi = z * 1000;
                    if (z >= degis) { degis = z + 0.15 + r() * 1.1; const a = Math.floor(r() * 9); tus = z > 13 || a === 8 ? [] : YONLER[a]; }
                    const s = t.durum()!, n = ks.adim(k => tus.includes(k), true, { x: s.x, z: s.z, vx: s.vx, vz: s.vz, hiz: s.hiz, ivme: 6, itki: s.gaz > 0 });
                    if (n) { if (n.t === 'yon') t.yon(n.x || n.z ? n : null); else t.git(n.x, n.z); yukari.push({ t: z + rtt / 2000, n }); }
                    while (yukari.length && yukari[0].t <= z) evrenNiyet(e, 'a', yukari.shift()!.n);
                    if (z >= tick) { tick += 0.05; evrenAdim(e, 0.05); asagi.push({ t: z + rtt / 2000, d: paket() }); }
                    while (asagi.length && asagi[0].t <= z) {
                        const d = asagi.shift()!.d, a = t.durum()!;
                        t.duzelt(d, d.g[0]);
                        const b = t.durum()!, sic = Math.hypot(b.x - a.x, b.z - a.z);
                        if (sic > 300) oturtma++;
                        if (z > 15.2) kayma = Math.max(kayma, sic);
                    }
                    t.ilerlet(1 / 144, t0 + z, null);
                }
                const s = t.durum()!;
                sonFark = Math.max(sonFark, Math.hypot(s.x - gm.x, s.z - gm.z));
            }
        } finally { performance.now = once; }
        return { kayma, sonFark, oturtma };
    };
    for (const rtt of [20, 120, 200]) { const r = klavyeUcusu(rtt, 12); ok(r.kayma < 0.5 && r.sonFark < 1 && r.oturtma <= 1, `klavye, ${rtt} ms gecikme: durunca kaymaz (${JSON.stringify(r)})`); }
}

// ---------------------------------------------------------------- tek tuş tablosu
{
    ok(BECERI.fare.join('') === 'QWER' && BECERI.wasd.join('') === 'QTER', 'klavyede W silahı T olur');
    ok((['fare', 'wasd'] as const).map(q => BECERI_SIRA[q].map(i => BECERI[q][i - 1]).join('')).join() === 'QWER,QERT', 'panelde tuşlar Q E R T sırasıyla');
    for (const s of ['fare', 'wasd'] as const) { const l = tusListesi(s).flatMap(q => q.tus); ok(new Set(l).size === l.length && Object.values(KISAYOL).every(k => l.includes(k)), `${s}: iki iş aynı tuşta değil`); }
    ok(!tusListesi('wasd').some(q => q.tus.some(t => t.includes('Ctrl'))), 'klavyede Ctrl kullanılmaz (Ctrl+W sekmeyi kapatır)');
}

// ---------------------------------------------------------------- pencereler: Esc sırası ve varsayılan yerleşim
{
    const p = (id: string, z: number, sabit = false, acik = true) => ({ id, acik, sabit, z });
    ok(escSirasi([p('gemi', 12), p('ayarlar', 15), p('durum', 20, true), p('tuccar', 30, false, false)]) === 'ayarlar', 'Esc en son açılanı kapatır; sabite ve kapalıya bakmaz');
    ok(escSirasi([p('durum', 20, true)]) === null, 'sabit pencere Esc ile kapanmaz');
    for (const [vw, vh] of [[1600, 900], [1366, 768], [1280, 720]]) {   // 1280×720: %150 ölçekte 1920×1080
        const k = Object.entries(VARSAYILAN).map(([id, { yer, boy: [w, h] }]) => { const [x, y] = yerHesapla(yer, vw, vh, w, h); return { id, x, y, w, h }; });
        ok(k.every(a => a.x >= 0 && a.y >= 40 && a.x + a.w <= vw && a.y + a.h <= vh) && !k.some((a, i) => k.slice(i + 1).some(b => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y)), `${vw}×${vh}: varsayılan pencereler taşmaz, çakışmaz`);
    }
    const rk = { sol: 480, sag: 800, alt: 36 };
    ok(ustSinir(12, 260, rk) === 4 && ustSinir(820, 260, rk) === 4 && ustSinir(400, 260, rk) === 40, 'pencereler üst rıhtımın sağına/soluna 4 px kadar taşınır, üstüne binmez');
    const mb = { pilotlar: [], gorev: new Set(['Sultanhanı']), sinyal: (s: Sistem) => s.kod === 'Alay Han', kesif: (k: string) => (k === 'Sultanhanı' ? ['A'] : []), yerImi: new Set<string>(['Ağzıkara Han']), ben: 'A' };
    const mf = suzgeclerUyar([{ tur: 'maden', maden: 'yakut' }, { tur: 'maden', maden: 'elmas' }, { tur: 'gorev' }], mb)!;
    const sh = sistemBul('Sultanhanı')!, ah = sistemBul('Alay Han')!, az = sistemBul('Ağzıkara Han')!;
    ok(mf(sh) === (['yakut', 'elmas'].includes(KIMLIK[sh.yildiz].maden)), 'Shift çoklu filtre: madenler VEYA, kategoriler VE ile birleşir');
    const isf = suzgeclerUyar([{ tur: 'sinyal' }, { tur: 'gorev' }], mb)!;
    ok(isf(sh) && isf(ah) && !isf(az), 'Shift çoklu filtre: birden fazla işaret (Sinyal + Görev) VEYA ile birleşir');
}

// ---------------------------------------------------------------- Navigasyon dağılır: etkileşim, olay şeridi, görevler
{
    const o = (tur: ObjTur, ek: object = {}) => ({ id: `S/olay_${tur}`, tur, ad: OBJ_ADI[tur], x: 500, z: 0, d: 'b', dg: [], sr: 0, cp: 1, yr: 0, ...ek }) as unknown as ObjPaket, ben = { id: 'a', kr: 2_000, olu: 0 } as const;
    const e1 = etkilesim({ obj: [o('kervan')] }, ben, 0, 0)!;
    ok(e1.eylemler.map(q => q.ad).join() === 'Koru,Soy' && JSON.stringify(e1.eylemler[0].n) === '{"t":"objEtkilesim","objId":"S/olay_kervan","dugumId":"koru"}', 'kervanın yanında iki düğme');
    ok(etkilesim({ obj: [o('kervan')] }, ben, -1_200, 0) === null, 'uzaktayken çubuk yok');
    ok(etkilesim({ obj: [o('arena', { d: 'p', tn: 2 })] }, ben, 0, 0)!.eylemler.length === 2 && etkilesim({ obj: [o('karaborsa', { kb: [{ ad: 'X', fiyat: 9_999, alindi: false }] })] }, ben, 0, 0)!.eylemler[0].kapali, 'arena iki seçim; yetmeyen Kredi düğmeyi kapatır');
    const gx = { hd: null, yd: 0, dg: -1 } as unknown as Gx, w = { sis: 'S', f: 'savas', ft: 0 } as DurumPaketi['w'], pk = (g: object, b: object = {}) => olaySeridi({ w, gx: { ...gx, ...g }, g: [] } as unknown as DurumPaketi, { ...ben, sj: 0, ...b } as unknown as OyuncuSatiri, k => k);
    ok(pk({}) === null && pk({ hd: 'T' }, { sj: 2.5 }) === null && pk({ yd: 3 }) === null && pk({ dg: 4, bd: 30 }, { olu: 1 })!.metin.includes('30 Kredi') && pk({ dg: 4 }, { olu: 1 })!.eylem!.n.t === 'vazgec', 'olay şeridinde sıçrama barı yok, yalnız ölüm/düello/sandık/davet');
    ok(pk({ dg: 4, ol: ['topcu', 1240, 'alan'] }, { olu: 1 })!.metin.startsWith('Topçu, 1.240 hasar, kırmızı alandan çıkmadın'), 'ölünce kimin öldürdüğü ve nedeni yazar');
    ok(olumSatiri(['', 90, 'isi']) === 'Yıldızın ısısı, 90 hasar, gölgeye girmedin' && olumSatiri(['pilot', 500, 'ates']) === 'Başka bir pilot, 500 hasar', 'ısı ve pilot satırları');
    const h = { x: 12, y: 500, w: 260, h: 92 }, dr = { x: 12, y: 560, w: 260, h: 148 }, gn = { x: 1048, y: 486, w: 220, h: 120 }, gr = { x: 972, y: 294, w: 296, h: 290 };
    ok(komsudanKac(h, dr, true, 720)[1] + h.h + 8 === dr.y && komsudanKac(gn, gr, false, 900)[1] === 592, 'Hedef Durum\'un üstüne, Ganimet Görevler\'in altına itilir');
    ok(komsudanKac(gn, gr, false, 640)[0] + gn.w + 8 === gr.x, 'altta yer yoksa Ganimet Görevler\'in soluna geçer');
    {
        ok(ACILIS_KARE.every(([sn, bas], n) => !n || (sn === ACILIS_KARE[n - 1][0] + ACILIS_KARE[n - 1][3] && bas === ACILIS_KARE[n - 1][2])) && ACILIS_KARE[ACILIS_KARE.length - 1][0] + ACILIS_KARE[ACILIS_KARE.length - 1][3] === SINEMA_SURE_MS / 1000 && ACILIS_KARE[ACILIS_KARE.length - 1][2] === 450, 'açılışın kamerası kopmadan oyun uzaklığına varır');
        const a = (kod: string) => ADIMLAR[adimNo(kod)], du = (o: object) => ({ w: { yer: 'x', sis: 'y' }, gx: { hn: 0 }, poi: [], ...o }) as unknown as Parameters<typeof hikayeCubugu>[0];
        const t = hikayeCubugu(du({ w: { yer: 'Sarı Han', sis: 'Sarı Han' }, gx: { hn: 1 } }), a('taraf'), 0, 0)!;
        ok(t.karar && t.eylemler.length === 3 && t.eylemler.every(q => (q.not ?? '').length > 20) && hikayeCubugu(du({}), a('taraf'), 0, 0) === null, 'karar yalnız yerinde sorulur, her seçenek sonucunu söyler');
        const p = [{ kod: 'PT-25-1/olcum', x: 0, z: 0 }], kac = hikayeCubugu(du({ w: { yer: 'PT-25-1/olcum' }, hk: ['kac', 31.2, 0, 1], poi: p }), a('cokus'), 1_250, 0)!;
        ok(kac.durum.startsWith('32 sn') && !kac.eylemler.length, 'kaçışta kalan süre yazar');
        ok(kararSonlari({ karar: { taraf: 'ayaz', multeci: 'ver', yuk_kimin: 'muvatal' } }).length === 3 && kararSonlari({ karar: {} }).length === 0 && sureYaz(45_600) === '12 sa 40 dk' && sureYaz(5) === '1 dk', 'kapanış kararları ve süreyi yazar');
        ok(kapanisSatirlari({ ...yeniKayit(), gemi: 4 }).length === 5 && [1, 0.5, 0.1].map(o => muhafizGovdesi('Labarna', o)).join() === '4,2,5' && muhafizGovdesi('Erra', 1) === 0, 'Labarna üç hanedanın gövdesinden geçer');
    }
    {
        const y = yaklasmaNoktasi({ x: 0, z: 0 }, { x: 1_000, z: 0 }, 300)!;
        ok(Math.abs(y.x - 760) < 1e-9 && y.z === 0 && yaklasmaNoktasi({ x: 0, z: 0 }, { x: 250, z: 0 }, 300) === null && yaklasmaNoktasi({ x: 0, z: 0 }, null, 300) === null, 'saldırı emri menzile kadar yaklaştırır, menzilde durur');
    }
    ok(gorevSatirlari({ ...yeniKayit(), hikaye: adimNo('muhur'), gorev: { fener: 1 } }, 'Sultanhanı').map(q => q.tur).join() === 'gorev,ara', 'görevler: önce hikâye, sonra ara görev');
    const cok = gorevSatirlari({ ...yeniKayit(), hikaye: adimNo('muhur'), gorev: Object.fromEntries(GOREVLER.map(g => [g.kod, 1 as const])) }, 'Sultanhanı');
    ok(cok.length === 6 && cok[5].baslik === `${GOREVLER.length - 4} görev daha` && cok[1].alt !== cok[5].alt, 'görev penceresi en yakın dört ara görevi gösterir, gerisi haritada');
}

// ---------------------------------------------------------------- mini harita ve Tab haritası: iki sabit çerçeve
{
    const yp = (kod: string, tur: ScPoi['tur'], x = 0) => ({ kod, tur, x, z: 0, ad: kod, localR: 4_000, exR: 0, kutleR: 0, r: 500 }) as ScPoi;
    const r1 = [yp('S/1', 'gezegen', 50_000)], rg = (x: number, hiz = 180) => ({ x, z: 0, hiz });
    ok(cerceveSec(r1, rg(53_000), null).kod === 'S/1' && cerceveSec(r1, rg(53_000), null).x === 50_000, 'yerin çevresinde yer ortada durur');
    ok(cerceveSec(r1, rg(55_200), 'S/1').kod === 'S/1' && cerceveSec(r1, rg(55_200), null).kod === null, 'sınırda iki çerçeve arasında titremez');
    const bs = cerceveSec(r1, rg(53_000, 5_000), 'S/1'); ok(bs.kod === null && bs.x === 0 && bs.r > 260_000, 'hızlı uçuşta bütün sistem');
    const z1 = zoomCerceve(bs, { x: 90_000, z: -40_000 }, 1), z4 = zoomCerceve(bs, { x: 90_000, z: -40_000 }, 4);
    ok(z1.r === bs.r && z1.x === 0 && z4.r < bs.r / 3.9 && Math.hypot(z4.x - 90_000, z4.z + 40_000) < 12_000, 'Mini/Tab haritası oyuncunun gemisine doğru yakınlaşır');
    const ka = kenaraAl(90_000, 0, { x: 50_000, z: 0, r: 5_000, kod: 'S/1' }); ok(ka.disarida && Math.abs(Math.hypot(ka.x - 50_000, ka.z) - 4_500) < 1, 'dışarıdaki hedef kenarda durur');
    const pt: PartiSatiri[] = [['a', 'Ali', 1, 100, 100, 'S', 'S/1', 0, 0], ['b', 'Can', 1, 41, 12, 'S', 'S/2', 300, 400], ['c', 'Ece', 3, 100, 100, 'T', 'T', 0, 0], ['d', 'Ada', 0, 0, 0, 'S', 'S', 0, 0], ['f', 'Efe', 2, 0, 0, 'S', 'S/1', 100, 0]];
    const ul = uyeSatirlari(pt, 'a', { x: 0, z: 0, sis: 'S' });
    ok(ul.map(q => q.durum).join('|') === '5,0 km|yolda: T|çevrimdışı|düştü · 1,0 km' && ul[1].git === 'T' && ul[0].git === null, 'üyenin yeri, uzaklığı ve durumu');
    ok(!ul.some(q => q.id === 'a') && !ul.some(q => q.lider) && uyeSatirlari(pt, 'b', { x: 0, z: 0, sis: 'S' })[0].lider, 'kendim listede yok, lider işaretli');
}

console.log(`istemci kontrol tamam: ${sayac} denetim geçti`);
