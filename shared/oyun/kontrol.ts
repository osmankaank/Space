// Oyunun kendi kendine denetimi. Çalıştır:
//   cd server && npx tsx ../shared/oyun/kontrol.ts
// Hata varsa atar; sonda süre ölçümleri yazar.

import { adTemizle, DUSMAN_BAYRAK, dusmanBayragi, suruCoz, suruKodla, sistemDurumPaketi, sistemGemileri } from './ag';
import { biyomKur, gazIcindeMi, golgedeMi, isikKesildiMi, iyonIcindeMi } from './biyom';
import { D, kalabalik, seviyeKredi } from './denge';
import { HALKALAR, halkaOzellikleri, type HalkaTur } from './halka';
import { ADIMLAR, DUSMUS_ISTASYON, ESKI_ADIMLAR_12, HIKAYE_YERLERI, PERDELER, TELSIZ, adimBak, adimYeri, adimNo, hikayeYeri, isiklar, type Tetik } from './hikaye';
import { KARNE_OZ, karsilasmaBitti, tarafKati, type Pilot } from './evren';
import { YAPI_KAYIT, YAPI_MADEN, sistemYapisi } from './yapi';
import { SERI_SN, seriKati } from './seviye';
import { LABARNA_VURUS, YER_ISI, yerAdim, type SahneDurum } from './sahneler';
import { BASLANGIC, DUSMUS_ILK, GERCEK_PAY, GK, HANLAR, HUCRE_SAYISI, acikHan, durakSec, galaksi, galaksiIlerlet, hikayeKonumu, hucreSistemleri, komsular, rota, rotaYakiti, sistemBul, sonukYildizlar, sistemKodu, sistemUret, sistemYerleri, tehlike, uzaklik, yakitBedeli, yerCoz, yogunluk, yolMesafesi, zenginlik, type Sistem } from './galaksi';
import { SICRAMA_HAZIRLIK, SICRAMA_YOLU, YER_OMRU, pusuVar, seferBedeli, bedelAl, cekmeBedeli, darbe, karsilasmaAcik, ozelMi, pilotPoiListesi, varisNoktasi, aktifBolge, bitenMi, bitenYaz, bitenler, cikis, evrenAdim, evrenKur, evrenNiyet, galaksiDurumu, giris, hanAvPoi, odaPoiListesi, pilotListesi, sistemAc, tehlikeSeviyesi, type Evren, type Niyet, type SistemOdasi } from './evren';
import { ALAN_KODU, adim, beceri, bossuCagir, dronSayisi, dunyaKaydir, dusmanaHasar, enCokYara, gemiEkle, gemiHareket, gemiOlustur, gemiyeHasar, git, gorunur, hepsiniOldur, kilitle, madenBirak, objDusmanDogur, saldir, sistemKur, suruYagdir, type Dunya, type Dusman, type DusmanTur, type Gemi } from './dunya';
import { yenidenDiz, kapsulAc, acikKareler, birlestir, cubukDegistir, dahiliYenile, donustur, halkaAktar, halkaEkle, halkaTak, hepsiniBirlestir, kaldir, kalibreEt, kayitDuzelt, kopya, lazerSec, muhurle, parcaEkle, pilotOzeti, sekilTasi, sok, verimle, yakitAyarla, yeniKayit, yerlestir, ucluler, yukselt, type Kayit } from './kayit';
import { GOREVLER, atlasEkle, gorevAc, gorevBitir } from './gorev';
import { ADLI_BOSSLAR, istasyonPanosu, sistemBossAdi, type Kontrat } from './kontrat';
import { OBJ_TURLERI, olayTuru, sistemObjektifleriKur } from './objektif';
import { gomuluTasZarla, parcaZarla, renkDagilimi, renkZarla, turZarla, zarAt } from './ganimet';
import { damarKur, damarMaskesi } from './damar';
import { EK_SIRA, ekCoz, ekHasar, ekMaskesi, ekZarla, nadirYap, nadirZarla, type EkId } from './ekler';
import { MADEN_TURLERI, type MadenTur } from './maden';
import { acikBolge, duelloAdim, duelloKur, golgeEsitle, pvpHasari, vurabilir } from './duello';
import { DILIM_SN, sistemDilimi, sistemSinyali } from './sinyal';
import { bosTeklif, takasUygula, teklifGecerli, type Teklif } from './takas';
import { KIMLIK, dusmanAcik, sistemKarsilasmalari, sistemMadeni } from './yildiz';
import { ADA_BIT, BILE_ADIM, BILE_KREDI, BIRLESTIRME_BEDELI, DESTEK, ESSIZLER, GEMILER, KALITE_MAX, SILAH, SOK_OZ, TURLER, adaOf, kareYuvasi, kilitliKareler, parcaSekli, saniyelikHasar, sekilBuyut, sekilGecerliMi, sekilKucult, sigarMi, yapiHesapla, yerlesimHucreleri, yuvaCarpani, type DestekTur, type Nadirlik, type SilahTur, type SilahYapi, type TurId, type Yerlesim } from './parca';
import { PARTI_BEKLE, partiBul } from './parti';
import { acilisNoktasi, sahneAdim, sahneKur } from './sahneler';
import {
    EG_BAYRAK, EGITIM_BEKLE, egitimAdim, egitimBitir, egitimKur, egitimPaketle,
    cekirdekNoktasi, kervanNoktasi, kusakNoktasi, yorungeNoktasi,
} from './egitim';
import { SISTEM_YARICAPI, YILDIZLAR, generateSystem, sistemKonumlari, zarci, type StarType } from './sistem';
import { HANEDANLAR, HANEDAN_SIRA, hanHanedani, type HanedanId } from './hanedan';
import { KAPTANLAR, eslikBedeli, kaptanKaydi, kaptanSeviyesi, kaptanlariHazirla, tehlikede } from './kaptan';
import { ilanlarSatilir } from './pazar';
import { TABAN, bedel, borsaVar, fiyat, islem, parcaDegeri, piyasaAdim, piyasaKur, piyasaOku, satilmaSansi } from './piyasa';
import { KUYU, kapi } from './kuyu';
import { dovusturet } from './deneme';
import { MUHAFIZ_SOZ, muhafizCani } from './muhafiz';
import { BOLUMLER, BOLUM_SIRA, beklenenBolumler, bolumEngeli, bolumKareleri, bolumYap } from './bolum';
import { KAPSUL_TAVAN, avPuani, ihtiyac, kapsulIcerigi, karsilasmaPuani, tecrubeEkle } from './seviye';
import { SC, mesafeYaz, sistemPoiListesi } from './supercruise';
import { UC, hizOrani, hizYaz, hizliOran, kameraZoomOrani, kuyular, ucusAdimi, varisR, type Kuyu, type UcusGemi, type UcusOrtam } from './ucus';

let sayac = 0;
/** Gerçek süre ölçen sınırların katı. MESGUL=1: makine başka işle doluyken (oyun açık) beş kat gevşer ve sonda söylenir. */
const SURE = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.MESGUL ? 5 : 1;
function ok(kosul: unknown, mesaj: string): void {
    sayac++;
    if (!kosul) throw new Error('KONTROL BAŞARISIZ: ' + mesaj);
}
const yapiOf = (k: Kayit) => yapiHesapla(k.gemi, k.parcalar, k.izgara, acikKareler(k), k.cubuk);
/** Boş yere takar: ilk sığdığı yer. */
const tak = (k: Kayit, pid: string): boolean => {
    for (let r = 0; r < 4; r++) for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) if (sigarMi(k.gemi, k.parcalar, k.izgara, { p: pid, x, y, r }, acikKareler(k))) return yerlestir(k, { p: pid, x, y, r });
    return false;
};
/** Dövüş denetimlerinin gemisi: çekirdekte Lazer, Roket, iki Kalkan, iki Motor, iki Zırh. (4,0) iki silaha da değer; (4,4) ve (5,4) boş. */
const donanimli = (ad?: string): Kayit => {
    const k = yeniKayit(ad), id = (t: TurId) => k.parcalar.filter(p => p.tur === t).map(p => p.id);
    for (const t of ['kalkan', 'kalkan', 'zirh', 'zirh'] as TurId[]) parcaEkle(k, t, 0);
    k.izgara = [[id('lazer')[0], 4, 1, 0], [id('roket')[0], 5, 0, 1], [id('kalkan')[0], 3, 2, 1], [id('kalkan')[1], 6, 2, 1],
        [id('motor')[0], 3, 5, 0], [id('motor')[1], 5, 5, 0], [id('zirh')[0], 3, 4, 0], [id('zirh')[1], 6, 4, 0]].map(([p, x, y, r]) => ({ p, x, y, r }) as Yerlesim);
    return k;
};
/** Açılışı geçmiş pilot: handa başlar. */
const deneyimli = (ad?: string): Kayit => ({ ...donanimli(ad), hikaye: adimNo('sonmus') });
const hipot = Math.hypot;
const cakismaVar = (k: Kayit, pid: string): boolean => {
    const y = k.izgara.find(z => z.p === pid)!, hucre = (z: typeof y) => yerlesimHucreleri(k.parcalar.find(p => p.id === z.p)!, z).map(String);
    const benim = new Set(hucre(y));
    return k.izgara.some(z => z.p !== pid && hucre(z).some(h => benim.has(h)));
};
/** Denetim için: sistemde on bir karşılaşmanın hepsi. */
const hepsiKur = (su: SistemOdasi): void => { su.objektifler = sistemObjektifleriKur(su.sys, su.sistem, OBJ_TURLERI); };
/** Eski senaryolar yıldızın dibinde geçer: varan gemiyi oraya taşır. */
const adimla = (e: Evren, d: number): void => {
    const yolda = Object.values(e.pilotlar).filter(p => p.yolda > 0);
    evrenAdim(e, d);
    for (const p of yolda) {
        const su = e.sistemler[p.sistem], g = p.yolda <= 0 ? su?.gemiler[p.id] : undefined;
        if (!g) continue;
        const a = Object.keys(su.gemiler).indexOf(p.id) * 0.7, r = Math.max(su.sys.star.koronaR + 900, su.sys.star.exR + 2_800);
        Object.assign(g, { x: Math.cos(a) * r, z: Math.sin(a) * r });
        evrenAdim(e, d);
    }
};
const TURLER_GOVDE: TurId[] = ['kalkan', 'motor', 'zirh'];
const dt = 1 / D.TICK_HZ;

// ---------------------------------------------------------------- galaksi parça parça da aynı (başta: sonra zaten üretilmiş olur)
{
    let parca = 1;
    while (!galaksiIlerlet(2)) parca++;
    const l = galaksi(), kod: string[] = [];
    for (let cx = 0; cx < HUCRE_SAYISI; cx++) for (let cz = 0; cz < HUCRE_SAYISI; cz++) for (const q of hucreSistemleri(cx, cz)) kod.push(q.kod);
    ok(parca > 5 && l.length > 30_000 && l.length < 33_500 && l.every((q, i) => q.kod === kod[i]), `galaksi ${parca} parçada, aynı sırayla üretilir`);
}

// ---------------------------------------------------------------- ızgara, yuvalar, bağlantılar
{
    const ilk = yeniKayit('Deneme'), yi = yapiOf(ilk);
    ok(ilk.izgara.length === 4 && yi.silahlar.length === 2 && yi.maxCan === 3000 && yi.maxKalkan === 0 && yi.hiz === 168, `kokpit: Lazer, Roket, iki Motor (${yi.maxCan}/${yi.maxKalkan}/${yi.hiz})`);
    ok(yi.silahlar.map(s => s.hasar).join() === '390,1500', 'başlangıç silahları tam güçte: hiçbiri yanlış yuvada değil');

    const k = donanimli('Deneme');
    const y = yapiOf(k);
    ok(k.izgara.length === 8, 'donanımlı çekirdekte 8 parça takılı');
    ok(y.silahlar.length === 2, 'iki silah');
    ok(y.maxCan === 3360 && y.maxKalkan === 1000 && y.hiz === 168 && y.yenileme === 30, `gövde toplamları ${y.maxCan}/${y.maxKalkan}/${y.hiz}/${y.yenileme}`);
    ok(y.baglar.length === 0, 'destek yokken ışık yok');
    const lazerId = k.parcalar.find(p => p.tur === 'lazer')!.id, roketId = k.parcalar.find(p => p.tur === 'roket')!.id;
    ok(y.cubuk[0] === lazerId && y.cubuk[1] === roketId && y.cubuk[2] === null, 'Boşluk Lazer, Q Roket');
    ok(Object.keys(y.yuva).length === 0, 'çekirdekte hiçbir parça yuva yüzünden güçlenmez ya da zayıflamaz');

    const c = parcaEkle(k, 'coklu', 0);
    ok(yerlestir(k, { p: c.id, x: 4, y: 0, r: 0 }), 'Çoğaltıcı (4,0)a sığar');
    const y2 = yapiOf(k);
    ok(y2.silahlar.every(s => s.coklu === 1), 'Çoğaltıcı iki silaha birden bağlanır');
    ok(y2.baglar.length === 2, 'iki ışık');

    // Patlatıcı yokken Genişletici Lazer'e bir şey yapmaz, Roket'e yapar.
    const k2 = donanimli();
    const g = parcaEkle(k2, 'genis', 0);
    ok(yerlestir(k2, { p: g.id, x: 4, y: 0, r: 0 }), 'Genişletici sığar');
    const y3 = yapiOf(k2);
    ok(y3.silahlar.find(s => s.tur === 'lazer')!.alan === 0, 'Patlamasız Lazer\'de Genişletici boşa');
    ok(y3.baglar.length === 1 && y3.baglar[0][1] === y3.silahlar.find(s => s.tur === 'roket')!.pid, 'Genişletici yalnızca Roket\'e ışık yakar');

    // Gemi dışı ve kilitli kare reddedilir.
    const z = parcaEkle(k, 'zirh', 0);
    ok(!yerlestir(k, { p: z.id, x: 2, y: 0, r: 0 }), 'gemi dışına konmaz');
    ok(!yerlestir(k, { p: z.id, x: 1, y: 3, r: 0 }), 'kilitli kareye konmaz');
    const m = parcaEkle(k, 'motor', 0);
    {
        const iki: Kayit = JSON.parse(JSON.stringify(k)), adet = iki.izgara.length;
        ok(yerlestir(iki, { p: m.id, x: 3, y: 3, r: 0 }) && iki.izgara.length === adet - 1 && iki.parcalar.length === k.parcalar.length, 'iki parçanın üstüne bırakılan takılır, ikisi de ambara iner');
    }
    ok(yerlestir(k, { p: z.id, x: 4, y: 4, r: 0 }), 'boş kareye konur');

    // Yer değiştirme (§9): tek parçanın üstüne bırakılan parça onun yerine geçer, o ambara iner.
    const eskiZirh = k.izgara.find(q => q.x === 3 && q.y === 4)!.p;
    const z2 = parcaEkle(k, 'zirh', 2);
    ok(yerlestir(k, { p: z2.id, x: 3, y: 4, r: 0 }), 'üstüne bırakınca yer değiştirir');
    ok(!k.izgara.some(q => q.p === eskiZirh) && k.izgara.some(q => q.p === z2.id), 'eski parça ambarda, yenisi takılı');

    // Silah bir yuvaya değerse zayıflar (silahın yuvası yok).
    const bicakli = (): Kayit => ({ ...yeniKayit(), gemi: 4, bolumler: ['kanat', 'bicak'] });
    const k3 = bicakli();
    const roket3 = k3.parcalar.find(p => p.tur === 'roket')!, kal3 = parcaEkle(k3, 'kalkan', 0);
    ok(yerlestir(k3, { p: kal3.id, x: 5, y: 0, r: 1 }) && yapiOf(k3).maxKalkan === 500, 'yuvasız Kalkan tam değer');
    ok(yerlestir(k3, { p: roket3.id, x: 0, y: 1, r: 1 }), 'Roket Kalkan yuvasına konabilir');
    ok(Math.round(yapiOf(k3).silahlar.find(s => s.tur === 'roket')!.hasar) === 600, 'Roket yuvanın 3 karesinde ×0,4');
    const k6 = bicakli(), kal6 = parcaEkle(k6, 'kalkan', 0);
    ok(yerlestir(k6, { p: kal6.id, x: 0, y: 1, r: 1 }) && yapiOf(k6).yuva[kal6.id] === 1.4 && yapiOf(k6).maxKalkan === 700, 'Bıçak\'taki Kalkan iki yuva karesinde +%40');

    // Motor, Kalkan, Zırh yoksa: hız, kalkan, can yenileme 0; Motorsuz gemi gidemez.
    const k7 = donanimli();
    for (const q of [...k7.izgara]) if (TURLER_GOVDE.includes(k7.parcalar.find(p => p.id === q.p)!.tur)) kaldir(k7, q.p);
    const y7 = yapiOf(k7);
    ok(y7.hiz === 0 && y7.maxKalkan === 0 && y7.yenileme === 0 && y7.maxCan === 3000, 'gövde parçası yoksa hız, kalkan, yenileme 0');
    const w7 = sistemKur({ tohum: 1, seviye: 1, tur: 'istasyon' });
    const g7 = gemiEkle(w7, 'a', 'A', y7);
    const x7 = g7.x;
    git(w7, g7, g7.x + 400, g7.z);
    for (let i = 0; i < 40; i++) adim(w7, dt);
    ok(g7.x === x7, 'Motorsuz gemi yerinden kımıldamaz');

    // Sunucu (tick adımı) ile istemci tahmini (144 Hz kare adımı) aynı hedefte, aynı noktada durur.
    const yuru = (adimSn: number) => {
        const g = { x: 3.3, z: -7.1, yon: 0, hedef: { x: 203, z: 91 }, olu: false, hizCarpani: 1, yapi: { hiz: 235 } } as unknown as Gemi;
        for (let i = 0; i < 2000 && g.hedef; i++) gemiHareket(g, adimSn);
        return g;
    };
    const sv = yuru(1 / D.TICK_HZ), ist = yuru(1 / 144);
    ok(!sv.hedef && !ist.hedef && sv.x === 203 && sv.z === 91 && ist.x === sv.x && ist.z === sv.z, 'sunucu ve tahmin hedefte aynı noktada durur');

    // Eylem çubuğu (v6): [0] seçili lazer, Q-R yer değiştirir; yeni silah ilk boş Q-R tuşuna.
    const k4 = yeniKayit();
    const roket4 = k4.parcalar.find(p => p.tur === 'roket')!.id;
    ok(!cubukDegistir(k4, 0, 1), 'Boşluk kutusu Q-R ile yer değiştirmez');
    ok(cubukDegistir(k4, 1, 3) && yapiOf(k4).cubuk[3] === roket4 && k4.cubuk[1] === null, 'Q-R kutuları yer değiştirir');
    const mayin = parcaEkle(k4, 'mayin', 0);
    ok(tak(k4, mayin.id) && k4.cubuk[1] === mayin.id, 'yeni silah ilk boş tuşa (Q)');
    const k5 = yeniKayit();
    const ilk5 = k5.cubuk[0]!, lz5 = parcaEkle(k5, 'lazer', 1);
    ok(tak(k5, lz5.id) && k5.cubuk[0] === ilk5 && !k5.cubuk.includes(lz5.id), 'ikinci lazer tuş almaz, Boşluk ilk lazerde');
    ok(lazerSec(k5, lz5.id) && yapiOf(k5).cubuk[0] === lz5.id, 'tıklanan lazer Boşluk\'un lazeri');
    ok(!lazerSec(k5, k5.cubuk[1]!) && !lazerSec(k5, lz5.id), 'lazer olmayan ya da zaten seçili seçilmez');
    ok(kaldir(k5, lz5.id) && k5.cubuk[0] === ilk5, 'seçili lazer sökülünce ilk lazer');
}

// ---------------------------------------------------------------- beş parçalı gemi: kenetler, açılan kareler, Top
{
    const kareler = (g: number) => { const l: string[] = []; for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) if ((GEMILER.find(q => q.id === g)!.maske[y]?.[x] ?? '.') !== '.') l.push(`${x},${y}`); return l; };
    for (const g of GEMILER) ok(kareler(g.id).length - kilitliKareler(g.id).length === 20, `${g.ad}: çekirdekte 20 açık kare`);
    ok(GEMILER.map(g => g.id).join() === '1,4,2,5' && [4, 2, 5].every(g => kilitliKareler(g).length === 30 && kareler(1).every(q => kareler(g).includes(q))), 'çekirdek her gövdede aynı karelerdedir, gövde 30 kare ekler');
    ok(bolumKareleri(1, ['kanat', 'bicak', 'top']).length === 0 && bolumKareleri(4, []).length === 10 && [4, 2, 5].every(g => bolumKareleri(g, BOLUM_SIRA).length === 30), 'gövdeyle on kare gelir, gövdesiz hiçbiri; bölümlerin hepsi 30 kareyi açar');
    ok(BOLUM_SIRA.every(b => bolumKareleri(4, [b]).length === 10 + BOLUMLER[b].kare), 'her bölüm bütün kareleriyle bir kerede gelir');
    ok([4, 2, 5].every(g => kareler(g).filter(q => adaOf(...(q.split(',').map(Number) as [number, number])) === 'solKanat').every(q => { const [x, y] = q.split(',').map(Number); return kareler(g).includes(`${9 - x},${y}`); })), 'kanatlar aynadır');

    const kur = (gemi: number, parcalar: [TurId, number, number, number][]): Kayit => {
        const k: Kayit = { ...yeniKayit(), gemi, seviye: 30, parcalar: [], izgara: [], bolumler: [...BOLUM_SIRA] };
        for (const [t, x, y, r] of parcalar) ok(yerlestir(k, { p: parcaEkle(k, t, 0).id, x, y, r }), `${t} ${x},${y} sığar`);
        return k;
    };
    const hasar = (k: Kayit) => yapiOf(k).silahlar.map(s => s.hasar).join();
    ok(yapiOf(kur(4, [['guclu', 6, 3, 0], ['roket', 8, 1, 1]])).baglar.length === 1, 'çekirdekteki destek kenetin öbür yanındaki silahı besler');
    ok(yapiOf(kur(4, [['guclu', 6, 2, 0], ['roket', 8, 1, 1]])).baglar.length === 0, 'kenet olmayan karede boşluk boşluktur');
    ok(hasar(kur(4, [['lazer', 8, 1, 0]])) === '546' && yapiOf(kur(4, [['lazer', 8, 1, 0]])).silahlar[0].dev === true, 'Top\'taki tek silah %40 sert vurur ve büyük çizilir');
    ok(hasar(kur(4, [['roket', 8, 1, 1], ['roket', 9, 1, 1]])) === '1500,1500', 'Top\'ta iki silah varsa hiçbiri güçlenmez');
    ok(['lazer', 'roket', 'mayin', 'yildirim', 'dron'].every(t => { const k = kur(4, []); const p = parcaEkle(k, t as TurId, 2); for (let r = 0; r < 4; r++) for (let y = 1; y < 4; y++) for (let x = 8; x < 10; x++) if (sigarMi(4, k.parcalar, [], { p: p.id, x, y, r }, acikKareler(k))) return true; return false; }), 'Şok dışındaki beş silah Top\'a sığar');

    // Gemide görünen parça: yaptırılmış bölüm
    const ada = (...b: typeof BOLUM_SIRA) => yapiHesapla(4, [], [], bolumKareleri(4, b)).adalar;
    ok(ada() === 0 && ada('kanat') === (ADA_BIT.solKanat | ADA_BIT.sagKanat) && ada('kanat', 'top') === (ADA_BIT.solKanat | ADA_BIT.sagKanat | ADA_BIT.top) && ada(...BOLUM_SIRA) === 15, 'yaptırılan bölüm gemide görünür');

    // Açılışın bütün parçaları ve ilk Yıldırım, rehberin gösterdiği yerlere aynı anda sığar
    const a = yeniKayit(), ek = (t: TurId, n: Nadirlik) => parcaEkle(a, t, n).id;
    ok(yerlestir(a, { p: ek('kalkan', 0), x: 6, y: 2, r: 1 }) && yerlestir(a, { p: ek('motor', 1), x: 3, y: 5, r: 0 }) && yerlestir(a, { p: ek('coklu', 1), x: 5, y: 1, r: 0 }) && yapiOf(a).baglar.length === 2, 'Kalkan, yeşil Motor ve iki silaha değen Çoğaltıcı sığar');
    ok(yerlestir(a, { p: ek('yildirim', 1), x: 3, y: 2, r: 1 }) && a.izgara.length === 7, 'Bekçi\'nin Yıldırım\'ı da sığar, hiçbir parça sökülmez');
}

// ---------------------------------------------------------------- seviye: her seviye bir ikmal kapsülü
{
    ok([1, 10, 20, 29].map(ihtiyac).join() === '70,228,844,2744', 'seviye bedelleri');
    ok(avPuani(10, 1, 1) === 10 && Math.abs(avPuani(10, 1, 5) - 7.62) < 0.01 && avPuani(10, 1, 30) === 0 && avPuani(10, 14, 30) === 10 && karsilasmaPuani(1) === 30, 'zayıf düşman az, denk düşman tam verir');
    const k = yeniKayit('Kap');
    ok(tecrubeEkle(k, 70 + 80) === 2 && k.seviye === 3 && k.tecrube === 0 && k.kapsul.join() === '2,3', 'iki seviye, iki kapsül');
    const ic = JSON.stringify(kapsulIcerigi('Kap', 2)), n = k.parcalar.length, ilk = kapsulIcerigi('Kap', 2);
    ok(ic === JSON.stringify(kapsulIcerigi('Kap', 2)) && ic !== JSON.stringify(kapsulIcerigi('Başka', 2)), 'kapsülün içi yeniden bakınca değişmez, pilottan pilota değişir');
    ok(!kapsulAc(k, 3) && !kapsulAc(k, -1) && k.kapsul.length === 2, 'olmayan parça seçilmez');
    const al = kapsulAc(k, 1)!;
    ok(al.tur === ilk[1].tur && al.n === ilk[1].n && k.parcalar.length === n + 1 && k.kapsul.join() === '3', 'seçilen parça ambara iner, kapsül gider');
    kapsulAc(k, 0);
    ok(!kapsulAc(k, 0), 'boş kuyruktan parça çıkmaz');
    for (const sv of [2, 5, 14, 15, 30, 90]) { const l = kapsulIcerigi('Kap', sv); ok(l.length === 3 && new Set(l.map(q => q.tur)).size === 3 && TURLER[l[0].tur].sinif !== 'destek' && TURLER[l[1].tur].sinif === 'destek' && l.every(q => sv % 5 || q.n >= 1), `${sv}. seviye kapsülü: üç ayrı parça, biri destek`); }
    k.seviye = 40; k.tecrube = 0;
    ok(ihtiyac(40) === ihtiyac(30) && tecrubeEkle(k, ihtiyac(30) * 20) === 20 && k.kapsul.length === KAPSUL_TAVAN && k.kapsul[k.kapsul.length - 1] === 60, 'seviyenin sonu yok; bekleyen kapsül birikip taşmaz');

    // Kim vurduysa o öğrenir: uzakta bekleyen arkadaş taşınarak büyümez
    const e = evrenKur(5), p = giris(e, 'v', 'V', () => deneyimli('V')), t = giris(e, 't', 'T', () => deneyimli('T')), su = e.sistemler[p.sistem];
    const kusak = odaPoiListesi(su).find(q => q.tur === 'kusak')!;
    for (const id of ['v', 't']) Object.assign(su.gemiler[id], { x: kusak.x + 3_000, z: kusak.z + 900, hiz: 0, olumsuz: true });
    for (let i = 0; i < 4; i++) evrenAdim(e, dt);
    const w = aktifBolge(su, p)!.dunya, g = w.gemiler.v, d = w.dusmanlar.find(q => q.tur === 'suru')!;
    const once = [p, t].map(q => q.kayit.tecrube);
    ok(!!w.gemiler.t && !!w.gemiler.v, 'ikisi aynı bölgede');
    dusmanaHasar(w, d, 1e7, g, null); evrenAdim(e, dt);
    ok(p.kayit.tecrube === once[0] + D.GEZGIN.puan && t.kayit.tecrube === once[1], `tecrübe vurana gider (${once} → ${p.kayit.tecrube}, ${t.kayit.tecrube})`);
}

// ---------------------------------------------------------------- hanedanların ızgara kuralı
{
    const kur = (h: HanedanId, parcalar: [TurId, number, number, number][]): Kayit => {
        const gemi = HANEDANLAR[h].gemi, k: Kayit = { ...yeniKayit(), gemi, seviye: 30, parcalar: [], izgara: [], bolumler: [...BOLUM_SIRA] };
        for (const [t, x, y, r] of parcalar) ok(yerlestir(k, { p: parcaEkle(k, t, 0).id, x, y, r }), `${t} ${x},${y} sığar`);
        return k;
    };
    const blok: [TurId, number, number, number][] = [['kalkan', 0, 1, 0], ['kalkan', 0, 2, 0], ['kalkan', 0, 3, 0]];
    ok(yapiOf(kur('demirkor', blok)).maxKalkan === Math.round(3 * 700 * 1.16) && yapiOf(kur('surgun', blok)).maxKalkan === 2100, 'Karkas: 3 Kalkanlık blok her birine +%16 verir');
    ok(yapiOf(kur('demirkor', [blok[0], blok[2]])).maxKalkan === 1400, 'ayrı duran Kalkan bir şey almaz');
    const oran = (h: HanedanId, l: [TurId, number, number, number][]) => yapiOf(kur(h, l)).silahlar.map(s => Math.round(s.hasar / 15)).join();
    const roketler: [TurId, number, number, number][] = [['roket', 1, 7, 1], ['roket', 8, 7, 1]];
    ok(oran('ayaz', [...roketler, ['guclu', 0, 8, 0], ['guclu', 9, 8, 0]]) === '130,130' && oran('ayaz', [...roketler, ['guclu', 0, 8, 0]]) === '120,100' && oran('demirkor', [...roketler, ['guclu', 0, 8, 0], ['guclu', 9, 8, 0]]) === '120,120', 'Zemheri: aynadaki iki Güçlendirici 1,5 kat, tek kalan 1 kat');
    const lanet = (h: HanedanId) => yapiOf(kur(h, [['roket', 1, 7, 1], ['kanliGuc', 0, 8, 0]])).silahlar[0].kanliBedel;
    ok(lanet('surgun') === 0.02 && lanet('demirkor') === 0.04, 'Sürgün: Kararsız Güç yarı bedelle çalışır');
    ok([0, 2, 8, 17].map(hanHanedani).join() === 'demirkor,ayaz,demirkor,ayaz' && HANEDAN_SIRA.every(h => HANEDANLAR[h].ad && HANEDANLAR[h].kural), 'istasyonların sahibi yol boyunca değişir');
}

// ---------------------------------------------------------------- hanedan seçimi: gövde Tersane'den alınır
{
    const e = evrenKur(5), p = giris(e, 'z', 'Z', () => deneyimli('Z')), once = JSON.stringify(p.kayit.izgara);
    p.kayit.hikaye = adimNo('isik');
    evrenNiyet(e, 'z', { t: 'hanedanSec', h: 'ayaz' });
    ok(p.hanIcinde && p.kayit.gemi === 1, 'Otrar\'da görev verilmeden gövde seçilmez');
    p.kayit.hikaye = adimNo('yagma');
    evrenNiyet(e, 'z', { t: 'hanedanSec', h: 'yok' as HanedanId });
    evrenNiyet(e, 'z', { t: 'hanedanSec', h: 'ayaz' });
    ok(p.kayit.gemi === 2 && p.kayit.kredi === 0 && JSON.stringify(p.kayit.izgara) === once && e.sistemler[p.sistem].gemiler.z.gemiId === 2, 'ilk gövde bedava, çekirdekteki parçalar yerinde kalır');
    // Bölümler sırayla ve bedeliyle
    const bedel = (b: keyof typeof BOLUMLER) => { p.kayit.kredi = BOLUMLER[b].kredi; Object.assign(p.kayit.maden, BOLUMLER[b].maden); };
    ok(bolumEngeli(p.kayit, 'top') === 'Önce Kanatlar' && bolumEngeli({ ...yeniKayit(), kredi: 1e6 }, 'kanat') === 'Önce Gövde' && bolumEngeli(p.kayit, 'kanat') === 'Kredi yetmiyor', 'gövde olmadan kanat, kanat olmadan bıçak ve top takılmaz');
    bedel('top'); evrenNiyet(e, 'z', { t: 'bolumYap', b: 'top' });
    ok(p.kayit.bolumler.length === 0 && p.kayit.kredi === BOLUMLER.top.kredi, 'sırası gelmeyen bölüm yaptırılmaz, bedeli alınmaz');
    bedel('kanat'); p.kayit.maden.bakir = 0; evrenNiyet(e, 'z', { t: 'bolumYap', b: 'kanat' });
    ok(p.kayit.bolumler.length === 0 && bolumEngeli(p.kayit, 'kanat') === 'Bakır yetmiyor', 'maden eksikse yaptırılmaz');
    bedel('kanat'); evrenNiyet(e, 'z', { t: 'bolumYap', b: 'kanat' }); evrenNiyet(e, 'z', { t: 'bolumYap', b: 'kanat' });
    ok(p.kayit.bolumler.join() === 'kanat' && p.kayit.kredi === 0 && p.kayit.maden.kukurt === 0 && acikKareler(p.kayit).length === 18 && e.sistemler[p.sistem].gemiler.z.yapi.adalar === 3, 'kanatlar bir kerede, bütün kareleriyle takılır');
    ok(!bolumYap(yeniKayit(), 'bicak').tamam && beklenenBolumler(30).length === 3 && beklenenBolumler(3).length === 0, 'bölüm sırası her yerde aynı');
    evrenNiyet(e, 'z', { t: 'hanedanSec', h: 'surgun' });
    ok(p.kayit.gemi === 2 && p.kayit.kredi === 0, 'Kredi yetmezse hiçbir şey değişmez');
    p.kayit.kredi = 25_000;
    evrenNiyet(e, 'z', { t: 'hanedanSec', h: 'surgun' });
    ok(p.kayit.gemi === 5 && p.kayit.kredi === 5_000 && p.kayit.bolumler.join() === 'kanat' && acikKareler(p.kayit).length === 18, 'gövde değişince bölümler kalır');
}

// ---------------------------------------------------------------- kaptanlar: yapay pilotlar
{
    ok(new Set(KAPTANLAR.map(t => t.ad)).size === KAPTANLAR.length && KAPTANLAR.every(t => !!t.ad) && KAPTANLAR.filter(t => t.is === 'devriye').length === HANLAR.filter(h => !h.han!.dusmus).length, 'her kaptanın kendi adı, her açık istasyonun devriyesi var');
    for (const t of KAPTANLAR.filter((_, i) => i % 7 === 0)) {
        const k = kaptanKaydi(t), y = yapiOf(k);
        ok(y.silahlar.length >= 2 && y.hiz >= 190 && y.maxKalkan > 0 && k.izgara.length >= k.parcalar.length - 2 && JSON.stringify(kaptanKaydi(t)) === JSON.stringify(k), `${t.ad}: gemisi pilotunkiyle aynı kurallarla dizili (${y.silahlar.length} silah, hız ${y.hiz})`);
    }
    ok(tehlikede({ alanlar: [{ sekil: 0, x: 0, z: 0, r: 100 }] as never }, { x: 90, z: 0 }) && !tehlikede({ alanlar: [{ sekil: 0, x: 0, z: 0, r: 100 }] as never }, { x: 160, z: 0 }), 'işaretli alanı görür');

    const pilot = (ad: string) => Object.assign(deneyimli(ad), { hikaye: adimNo('sir'), seviye: 8 });
    const e = evrenKur(5), p = giris(e, 'i', 'İ', () => pilot('İ')), kos = (sn: number) => { for (let i = 0; i < sn * 20; i++) evrenAdim(e, dt); };
    const botlar = () => Object.values(e.sistemler[p.oda].katilimcilar).filter(q => q.bot);
    kos(3);
    ok(botlar().length >= 4 && botlar().some(q => q.bot!.t.is === 'devriye') && !botlar().some(q => q.bot!.t.is === 'korsan'), `istasyonun kadrosu yerinde (${botlar().map(q => q.ad)})`);
    ok(pilotListesi(e).length === 1 && botlar().every(q => !q.kaydet && !q.kayit.kontratlar?.length), 'kaptan pilot listesinde ve kayıtta yok');
    kos(120);
    const su = e.sistemler[p.oda], uzakta = botlar().filter(q => Math.hypot(su.gemiler[q.id].x - su.gemiler.i.x, su.gemiler[q.id].z - su.gemiler.i.z) > 12_000);
    ok(uzakta.length > 0 && uzakta.every(q => [...su.bolgeler.values()].every(b => !b.dunya.gemiler[q.id])), 'oyuncudan uzaktaki kaptan uçar ama hiçbir balonu uyandırmaz');
    ok(botlar().some(q => q.bot!.hal !== 'gez') && p.kayit.kredi === pilot('İ').kredi, 'kaptanlar iş peşinde; oyuncunun parasına dokunmaz');

    // Eşlik: bedeli alınır, peşinden gelir, ikincisi tutulmaz
    const avci = botlar().find(q => q.bot!.t.is === 'avci')!, devriye = botlar().find(q => q.bot!.t.is === 'devriye')!, tuccar = botlar().find(q => q.bot!.t.is === 'tuccar')!;
    const yanima = (q: typeof p) => Object.assign(su.gemiler[q.id], { x: su.gemiler.i.x + 200, z: su.gemiler.i.z, hiz: 0, scGaz: 0, seyir: 0, hedef: null });
    const bedel = eslikBedeli(kaptanSeviyesi(avci.bot!.t));
    p.kayit.kredi = bedel - 1; yanima(avci); evrenNiyet(e, 'i', { t: 'eslik', id: avci.id });
    ok(!avci.bot!.sahip && p.kayit.kredi === bedel - 1, 'Kredi yetmezse eşlik yok');
    p.kayit.kredi = 9_999; yanima(tuccar); evrenNiyet(e, 'i', { t: 'eslik', id: tuccar.id });
    ok(!tuccar.bot!.sahip && p.kayit.kredi === 9_999, 'tüccar eşlik etmez');
    evrenNiyet(e, 'i', { t: 'eslik', id: avci.id }); yanima(devriye); evrenNiyet(e, 'i', { t: 'eslik', id: devriye.id });
    ok(avci.bot!.sahip === 'i' && !devriye.bot!.sahip && p.kayit.kredi === 9_999 - bedel, 'bir avcı tutulur, ikincisi değil');
    Object.assign(su.gemiler.i, { x: su.gemiler.i.x + 40_000, hiz: 0 }); kos(2);
    ok(Math.hypot(su.gemiler[avci.id].x - su.gemiler.i.x, su.gemiler[avci.id].z - su.gemiler.i.z) < 1_500, 'eşlik eden kaptan peşinden yetişir');
}
{
    // Korsan: uyarır, sonra vurur; yalnız o ve kovaladığı birbirini vurabilir
    const vahsi = komsular(sistemBul('Ağzıkara Han')!, 1_500).find(s => !s.han)!, e = evrenKur(5), kur = (id: string) => { const k = Object.assign(kaptanKaydi(KAPTANLAR[0], 10), { ad: id, han: vahsi.kod, hikaye: adimNo('sir') }); return giris(e, id, id, () => k); };
    const p = kur('a'), q = kur('b'), su = e.sistemler[p.oda], kusak = odaPoiListesi(su).find(y => y.tur === 'kusak')!;
    for (let i = 0; i < 20 * 5; i++) evrenAdim(e, dt);
    const korsan = () => Object.values(su.katilimcilar).find(k => k.bot?.t.is === 'korsan')!, k0 = korsan();
    ok(!!k0 && kaptanSeviyesi(k0.bot!.t) <= 12, 'istasyonsuz sistemde yöreye denk bir korsan gezer');
    const topla = () => { for (const [i, id] of ['a', 'b', k0.id].entries()) if (su.gemiler[id]) Object.assign(su.gemiler[id], { x: kusak.x + 2_600 + i * 260, z: kusak.z + 2_600, hiz: 0, scGaz: 0, seyir: 0, hedef: null, icBolge: null }); };
    Object.assign(k0.bot!, { hal: 'gez', sure: 0, kal: 999 }); topla();
    for (let i = 0; i < 20 * 10; i++) evrenAdim(e, dt);
    if (k0.bot!.t.huy === 'kurnaz') ok(k0.bot!.hal === 'gozle' && !k0.bot!.av && Math.hypot(su.gemiler.a.x - su.gemiler[k0.id].x, su.gemiler.a.z - su.gemiler[k0.id].z) > 900, 'kurnaz korsan sağlam gemiye saldırmaz, uzaktan gözler');
    for (const id of ['a', 'b']) Object.assign(su.gemiler[id], { can: 1_500, kalkan: 0, kalkanBekle: 99 });
    let sozler = 0, ilkVurus = -1, uyariAn = -1;
    const w = () => aktifBolge(su, p)?.dunya;
    for (let i = 0; i < 20 * 40 && ilkVurus < 0; i++) {
        evrenAdim(e, dt);
        for (const o of su.olaylar) if (o[0] === 'w' && o[1] === k0.id) { sozler++; if (uyariAn < 0) uyariAn = i; }
        su.olaylar.length = 0;
        if (['a', 'b'].some(id => su.gemiler[id].sonVuran === k0.id)) ilkVurus = i;
    }
    ok(sozler > 0 && ilkVurus - uyariAn >= 20 * 5, `korsan önce uyarır, en az beş saniye sonra vurur (${uyariAn} → ${ilkVurus})`);
    const [ga, gb, gk] = ['a', 'b', k0.id].map(id => su.gemiler[id]);
    ok(vurabilir(w()!, ga, gk) && vurabilir(w()!, gk, gb) && !vurabilir(w()!, ga, gb) && w()!.dusmanlar.some(d => d.gemi === k0.id && !d.olu), 'korsan herkesle vuruşur, pilotlar birbirini vuramaz');
    const kr = p.kayit.kredi, sv = p.kayit.tecrube + p.kayit.seviye * 1e6;
    gk.sonVuran = 'a'; gk.sonVuranT = 10; gk.can = 0; gk.olu = true;
    evrenAdim(e, dt);
    ok(!e.pilotlar[k0.id] && p.kayit.kredi > kr && p.kayit.tecrube + p.kayit.seviye * 1e6 > sv && !!e.kaptan.kin.get(k0.id)?.has('a'), 'korsanı düşüren ödülünü alır, korsan onu unutmaz');
    for (let i = 0; i < 20 * 30; i++) evrenAdim(e, dt);
    ok(!e.pilotlar[k0.id], 'düşen kaptan hemen dönmez');
    for (const id of ['a', 'b']) cikis(e, id);
    delete e.pilotlar.a; delete e.pilotlar.b; for (const s of Object.values(e.sistemler)) { delete s.katilimcilar.a; delete s.katilimcilar.b; }
    for (let i = 0; i < 25; i++) evrenAdim(e, dt);
    ok(!Object.values(e.pilotlar).some(q => q.bot), 'oyuncu kalmayınca kaptanlar da kalmaz');
}

// ---------------------------------------------------------------- Borsa ve Pazar
{
    const zar = zarci(11), p = piyasaKur(zar), acik = HANLAR.filter(h => !h.han!.dusmus), o = acik[0].kod;
    ok(acik.every(h => borsaVar(h.kod) && MADEN_TURLERI.every(m => p.ist[h.kod].gecmis[m].length > 5)) && !borsaVar('YM-00-8'), 'her açık istasyonun borsası ve fiyat geçmişi var');
    const ort = (m: MadenTur) => acik.reduce((n, h) => n + fiyat(p, h.kod, m), 0) / acik.length;
    ok(ort('bakir') < ort('elmas') && ort('elmas') < ort('kobalt') && ort('kobalt') < ort('iridyum') && ort('iridyum') < ort('oniks'), `yıldızı az olan maden pahalıdır (${MADEN_TURLERI.map(m => `${m} ${ort(m).toFixed(0)}`).join(', ')})`);
    ok(MADEN_TURLERI.every(m => { const l = acik.map(h => fiyat(p, h.kod, m)); return Math.max(...l) / Math.min(...l) > 1.15 && Math.max(...l) / Math.min(...l) < 9; }), 'istasyondan istasyona fiyat farkı var, uçuk değil');
    // Fiyat stokla oynar; aynı istasyonda alıp satmak zarar, büyük alış kendi fiyatını yükseltir
    for (const m of MADEN_TURLERI) {
        const f0 = fiyat(p, o, m), n = 5, al = bedel(p, o, m, n)!;
        islem(p, o, m, n);
        ok(fiyat(p, o, m) > f0 && bedel(p, o, m, -n)! < al, `${m}: alış fiyatı yükseltir, hemen geri satan zarar eder`);
        islem(p, o, m, -n);
        ok(Math.abs(fiyat(p, o, m) - f0) < 1e-6, `${m}: geri satılınca fiyat yerine döner`);
    }
    ok(bedel(p, o, 'kukurt', 60)! > bedel(p, o, 'kukurt', 6)! * 10 && bedel(p, o, 'oniks', 500) === null, 'çok alan pahalıya alır, stoktan fazlası alınmaz');
    // Bir saat kendi hâline: çökmez, patlamaz
    for (let i = 0; i < 360; i++) piyasaAdim(p, 10, 1_000 + i * 10, zar);
    ok(acik.every(h => MADEN_TURLERI.every(m => { const f = fiyat(p, h.kod, m) / TABAN[m].fiyat; return Number.isFinite(f) && f > 0.15 && f < 14; })) && Object.values(p.ist).some(q => q.haber), 'bir saat sonra fiyatlar ayakta, en az bir istasyondan haber var');
    ok(JSON.stringify(piyasaOku(JSON.parse(JSON.stringify(p)), zarci(3)).ist[o].stok) === JSON.stringify(p.ist[o].stok) && fiyat(piyasaOku({ ist: { [o]: { stok: { kukurt: 'x', bakir: -4 } } } }, zarci(3)), o, 'kukurt') > 0 && !!piyasaOku(null, zarci(3)).ist[o], 'piyasa diskten geri gelir; bozuk dosya oyunu düşürmez');

    // Pilot: Borsa, ilan alma, ilan verme, geri çekme, satılma
    const e = evrenKur(5), q = giris(e, 'b', 'B', () => Object.assign(deneyimli('B'), { hikaye: adimNo('sir') })), kod = q.sistem;
    q.kayit.kredi = 1_000; q.kayit.maden.kukurt = 20;
    evrenNiyet(e, 'b', { t: 'borsa', m: 'kukurt', adet: -20 });
    const satis = q.kayit.kredi - 1_000;
    ok(q.kayit.maden.kukurt === 0 && satis > 20 * 3 && satis < 20 * 15, `20 Kükürt ${satis} Kredi eder`);
    evrenNiyet(e, 'b', { t: 'borsa', m: 'kukurt', adet: -1 }); evrenNiyet(e, 'b', { t: 'borsa', m: 'yok' as MadenTur, adet: 1 }); evrenNiyet(e, 'b', { t: 'borsa', m: 'kukurt', adet: 1.5 }); evrenNiyet(e, 'b', { t: 'borsa', m: 'kukurt', adet: NaN });
    ok(q.kayit.maden.kukurt === 0 && q.kayit.kredi === 1_000 + satis, 'olmayanı satmak ve bozuk istek işlemez');
    const ilan = e.piyasa.ist[kod].ilan;
    ok(ilan.length === 7 && ilan.every(i => i.adet >= 1 && !!i.satici), 'yanaşınca Pazar dolu');
    const i0 = ilan[0], n0 = q.kayit.parcalar.length;
    q.kayit.maden[i0.maden] = i0.adet - 1; evrenNiyet(e, 'b', { t: 'ilanAl', id: i0.id });
    ok(q.kayit.parcalar.length === n0, 'madeni yetmeyen ilanı alamaz');
    q.kayit.maden[i0.maden] = i0.adet; evrenNiyet(e, 'b', { t: 'ilanAl', id: i0.id }); evrenNiyet(e, 'b', { t: 'ilanAl', id: i0.id });
    ok(q.kayit.parcalar.length === n0 + 1 && q.kayit.maden[i0.maden] === 0 && !ilan.includes(i0) && new Set(q.kayit.parcalar.map(x => x.id)).size === n0 + 1, 'ilan bir kez alınır, parça kendi kimliğiyle ambara iner');
    const yeni = q.kayit.parcalar[n0], takili = q.kayit.izgara[0].p;
    evrenNiyet(e, 'b', { t: 'ilanVer', p: takili, m: 'elmas', adet: 5 });
    ok(!q.kayit.ilanlar?.length, 'takılı parça ilana konmaz');
    evrenNiyet(e, 'b', { t: 'ilanVer', p: yeni.id, m: 'elmas', adet: 5 });
    ok(q.kayit.ilanlar?.length === 1 && !q.kayit.parcalar.includes(yeni) && kayitDuzelt(JSON.parse(JSON.stringify(q.kayit))).ilanlar?.length === 1, 'ilana konan parça ambardan çıkar, kayıtta durur');
    evrenNiyet(e, 'b', { t: 'ilanGeri', i: 0 });
    ok(!q.kayit.ilanlar?.length && q.kayit.parcalar.includes(yeni), 'ilan geri çekilir');
    const deger = parcaDegeri(yeni), birim = fiyat(e.piyasa, kod, 'elmas');
    ok(satilmaSansi(deger * 2, deger) === 0 && satilmaSansi(deger * 0.6, deger) > satilmaSansi(deger, deger) && satilmaSansi(deger, deger) > satilmaSansi(deger * 1.5, deger), 'ucuz ilan çabuk satılır, iki katını kimse vermez');
    q.kayit.ilanlar = [{ parca: yeni, maden: 'elmas', adet: Math.max(1, Math.round(deger * 0.7 / birim)), han: kod }, { parca: { ...yeni, id: 'p999' }, maden: 'elmas', adet: Math.ceil(deger * 4 / birim), han: kod }];
    q.kayit.parcalar = q.kayit.parcalar.filter(x => x !== yeni);
    const once = q.kayit.maden.elmas, adet = q.kayit.ilanlar[0].adet, soz = ilanlarSatilir(e.piyasa, q.kayit, 720, zarci(4));
    ok(soz.length === 1 && q.kayit.maden.elmas === once + adet && q.kayit.ilanlar.length === 1, 'sen yokken uygun ilan satılır, uçuk olan durur');
    // Yola çıkan alışveriş yapamaz
    Object.assign(e.sistemler[q.oda].gemiler.b, { x: e.sistemler[q.oda].gemiler.b.x + 9_000 }); evrenAdim(e, dt); evrenAdim(e, dt);
    const kr = q.kayit.kredi; evrenNiyet(e, 'b', { t: 'borsa', m: 'bakir', adet: 5 });
    ok(!q.hanIcinde && q.kayit.kredi === kr, 'uzaydayken borsa kapalı');
}

// ---------------------------------------------------------------- Kör Kuyu: üç hanedan, ortada Öz külçeleri
{
    const e = evrenKur(5), gir = (id: string, gemi: number) => giris(e, id, id, () => Object.assign(kaptanKaydi(KAPTANLAR[0], 9), { ad: id, gemi, han: 'Sultanhanı' }));
    const a = gir('a', 4), b = gir('b', 2), kos = (sn: number) => { for (let i = 0; i < sn * 20; i++) evrenAdim(e, dt); };
    kos(0.2);
    const kredi0 = a.kayit.kredi;
    evrenNiyet(e, 'a', { t: 'kuyu', is: 'gir' }); evrenNiyet(e, 'b', { t: 'kuyu', is: 'gir' });
    const su = e.sistemler[a.oda], k = su.kuyu!, takimi = (h: HanedanId) => Object.values(k.oyuncu).filter(o => o.takim === h).length;
    ok(!!k && a.oda === b.oda && su.sistem.yildiz === 'karadelik' && k.oyuncu.a.takim === 'demirkor' && k.oyuncu.b.takim === 'ayaz' && HANEDAN_SIRA.every(h => takimi(h) === 4), 'iki pilot aynı maça kendi hanedanıyla girer, on iki yer dolar');
    ok(pilotListesi(e).length === 2 && new Set(Object.keys(k.oyuncu)).size === 12, 'boş yerlerdeki kaptanlar listede görünmez');
    kos(2);
    const x0 = su.gemiler.a.x; evrenNiyet(e, 'a', { t: 'git', x: k.x, z: k.z }); kos(1);
    ok(k.faz === 'geri' && su.gemiler.a.x === x0 && !vurabilir(aktifBolge(su, a)!.dunya, su.gemiler.a, su.gemiler.b), 'geri sayımda kimse kımıldamaz, vuramaz');
    kos(7);
    const w = aktifBolge(su, a)!.dunya, yoldas = Object.entries(k.oyuncu).find(([id, o]) => o.takim === 'demirkor' && id !== 'a')![0];
    ok(k.faz === 'mac' && w.biyom.kayalar.length === 9 && !w.dusmanlar.some(d => !d.gemi), 'maç başlar: siperler yerinde, yaratık yok');
    kos(3);
    ok(vurabilir(w, su.gemiler.a, su.gemiler.b) && !vurabilir(w, su.gemiler.a, su.gemiler[yoldas]), 'başka hanedan vurulur, yoldaş vurulmaz');

    // Külçe: yanına gelen alır, yavaşlar, kapısında teslim eder; en çok üç taşır
    for (const id of Object.keys(k.oyuncu)) if (e.pilotlar[id].bot) e.pilotlar[id].bot!.dusun = 1e9;   // kaptanlar dursun
    const ev = kapi(k, 'demirkor'), koy = (id: string, y: { x: number; z: number }) => Object.assign(su.gemiler[id], { x: y.x, z: y.z, hiz: 0, hedef: null, olumsuz: true });
    k.kulce = [1, 2, 3, 4].map(i => ({ id: 900 + i, x: k.x + 1_500, z: k.z + i * 10, vx: 0, vz: 0, kim: null })); k.dogT = 1e9; k.darbeT = 1e9;
    koy('a', { x: k.x + 1_500, z: k.z }); kos(0.2);
    ok(k.oyuncu.a.tasi === 3 && k.kulce.filter(q => q.kim === 'a').length === 3 && su.gemiler.a.anlikHiz < su.gemiler.a.yapi.hiz * 0.8, 'en çok üç külçe taşınır, taşıyan yavaşlar');
    koy('a', ev); kos(0.2);
    ok(k.puan.demirkor === 3 && k.oyuncu.a.teslim === 3 && k.oyuncu.a.tasi === 0 && k.kulce.length === 1, 'kapısına getiren teslim eder');
    // Düşen külçesini bırakır, altı saniye sonra kapısında doğar; hiçbir şey ödemez
    koy('b', { x: k.x + 1_500, z: k.z + 40 }); kos(0.2);
    ok(k.oyuncu.b.tasi === 1, 'öbür pilot da alır');
    Object.assign(su.gemiler.b, { olu: true, can: 0, sonVuran: 'a', sonVuranT: 10 }); kos(0.2);
    ok(k.oyuncu.b.tasi === 0 && k.kulce.every(q => !q.kim) && k.oyuncu.a.dusurme === 1, 'düşen taşıdığını bırakır');
    const krb = b.kayit.kredi; kos(6.5);
    ok(!su.gemiler.b.olu && Math.hypot(su.gemiler.b.x - kapi(k, 'ayaz').x, su.gemiler.b.z - kapi(k, 'ayaz').z) < 700 && b.kayit.kredi === krb && b.oda === su.oda, 'altı saniye sonra kapısında, bedelsiz doğar');
    koy('b', { x: k.x + 9_000, z: k.z }); kos(0.2);
    ok(Math.hypot(su.gemiler.b.x - k.x, su.gemiler.b.z - k.z) <= KUYU.R + 1, 'sahanın dışına çıkılmaz');
    // Bitiş: kazanan, ödül, herkes istasyonuna
    k.puan.demirkor = KUYU.HEDEF; kos(0.1);
    ok(k.faz === 'bitti' && k.kazanan === 'demirkor' && a.kayit.kredi > kredi0 && a.kayit.istatistik.kuyuGalip === 1 && a.kayit.maden.oniks > 0 && b.kayit.kredi === krb, 'kazanan ödülünü alır, hiç oynamayan almaz');
    kos(KUYU.SON + 1);
    ok(a.sistem === 'Sultanhanı' && a.hanIcinde && b.hanIcinde && !Object.values(e.sistemler).some(s => s.kuyu) && !Object.values(e.pilotlar).some(p => p.bot && p.oda.startsWith('kuyu')), 'maç bitince herkes istasyonunda, saha kapanır');
    ok(!su.gemiler.a && !e.sistemler[a.oda].gemiler.a.pvpKat && !e.sistemler[a.oda].gemiler.a.yuk, 'maçın izi gemide kalmaz');

    // Kaptanlar tek başına oynar: külçe taşır, vuruşur, puan alır; süre dolunca biter
    evrenNiyet(e, 'a', { t: 'kuyu', is: 'gir' });
    const s2 = e.sistemler[a.oda], k2 = s2.kuyu!;
    for (let i = 0; i < 20 * 240 && k2.faz !== 'bitti'; i++) { evrenAdim(e, dt); s2.olaylar.length = 0; for (const q of s2.bolgeler.values()) q.dunya.olaylar.length = 0; }
    const teslim = Object.values(k2.oyuncu).reduce((n, o) => n + o.teslim, 0), dusen = Object.values(k2.oyuncu).reduce((n, o) => n + o.olum, 0);
    ok(teslim >= 6 && dusen >= 2, `dört dakikada kaptanlar ${teslim} külçe teslim etti, ${dusen} gemi düştü (${HANEDAN_SIRA.map(h => k2.puan[h])})`);
    // Kopan pilot istasyonunda uyanır, içi boşalan maç kapanır
    cikis(e, 'a');
    ok(!Object.values(e.sistemler).some(s => s.kuyu), 'kopunca maç kapanır');
    ok(gir('a', 4).sistem === 'Sultanhanı', 'dönen pilot istasyonunda');
}

// ---------------------------------------------------------------- muhafızlar: her birinin kendi dövüşü
{
    for (const ad of ['Ninurta', 'Erra', 'Teşup', 'Enkidu']) {
        // Üç gövde, her birinden dört ayrı dizilim
        const hepsi = (kacar: boolean) => [4, 2, 5].flatMap(g => [1, 2, 3, 4].map(i => dovusturet(ad, 3, 6, kacar, 40 + i, 1, g))), kacan = hepsi(true), duran = hepsi(false);
        const sure = kacan.reduce((n, q) => n + q.sure, 0) / 12;
        ok(kacan.filter(q => q.kazandi).length >= 8 && duran.filter(q => q.kazandi).length <= 2, `${ad}: kaçan yener, yerinde duran yenilir`);
        ok(sure > 9 && sure < 70, `${ad}: dövüş ${sure.toFixed(0)} sn sürer`);
    }
    {   // Labarna: dengi pilot kabaca iki denemede bir yener, zayıfı yenemez; ağır Karkas da geride kalmaz
        const lab = (sv: number, g: number) => Array.from({ length: 10 }, (_, i) => dovusturet('Labarna', 21, sv, true, 100 + i, 9, g, LABARNA_VURUS)).filter(q => q.kazandi).length;
        const guclu = [4, 2, 5].map(g => lab(30, g)), zayif = lab(22, 4) + lab(22, 5);
        ok(guclu.every(n => n >= 2) && zayif <= 4, `Labarna: 30. seviyede ${guclu.join(', ')} / 10, 22'de ${zayif} / 20`);
        const w = sistemKur({ tohum: 3, seviye: 3, tur: 'savas', bos: true, zar: 3, yariCap: 3_200, muhafiz: false } as never), yara = (gemi: number, pilot?: string) => { const g = gemiEkle(w, `y${gemi}${pilot}`, 'A', yapiOf(kaptanKaydi(KAPTANLAR[0], 20))); g.gemiId = gemi; const k = g.kalkan + g.can; gemiyeHasar(w, g.id, 1_000, -1, pilot); return Math.round(k - g.kalkan - g.can); };
        ok(yara(4) === 750 && yara(2) === 1_000 && yara(4, 'x') === 1_000, `yaratık vuruşu Karkas'a %25 az işler, pilotunki değil (${yara(4)}, ${yara(4, 'x')})`);
    }
    const w = sistemKur({ tohum: 3, seviye: 3, tur: 'savas', boss: 'Ninurta', bos: true, zar: 3, yariCap: 3_200, muhafiz: false } as never), g = gemiEkle(w, 'a', 'A', yapiOf(kaptanKaydi(KAPTANLAR[0], 6))), d = objDusmanDogur(w, 'boss', 500, 0, 'a');
    const vur = (x: number, z: number) => { Object.assign(g, { x, z }); d.yon = Math.PI / 2; d.x = 500; d.z = 0; const c = d.can; dusmanaHasar(w, d, 1_000, g, null); return c - d.can; };
    const on = vur(900, 0), arka = vur(100, 0);
    ok(on < arka * 0.25, `Ninurta'nın önü hasarı yutar, arkası yutmaz (${on.toFixed(0)} / ${arka.toFixed(0)})`);
    d.sersem = 2; ok(vur(900, 0) > on * 3, 'sersemleyen Ninurta\'nın kalkanı düşer');
    ok(muhafizCani('Ninurta', 1) === 1 && muhafizCani('Ninurta', 10) > 5 && muhafizCani('Namtar', 10) === 1 && Object.values(MUHAFIZ_SOZ).every(s => s.length > 10 && s.length < 90), 'içeride muhafızın canı artar; her birinin nasıl yenildiği tek cümle');
}

// ---------------------------------------------------------------- 2-5. perdeler baştan sona
{
    ok(DUSMUS_ISTASYON.join() === HANLAR.slice(DUSMUS_ILK).map(h => h.kod).join(), 'düşmüş istasyon listesi galaksiyle aynı');
    ok(['TS-32-9', 'TS-52-7', 'PT-15-4', 'NU-31-2', 'FP-97-3', 'TS-61-7', 'RS-99-8', 'PT-25-1', 'NU-40-1', 'KT-41-1', 'JS-28-6', 'KL-90-5'].every(q => sistemBul(q)) && [1, 2, 3, 4, 5].every(n => PERDELER[n] && ADIMLAR.some(a => a.perde === n)), 'perdelerin yıldızları galakside');
    const oyna = (taraf: string, multeci: string, yuk: string): { p: Pilot; dolum: number; evim: number } => {
        const e = evrenKur(77), id = 'h', p = giris(e, id, 'H', () => Object.assign(deneyimli('H'), { hikaye: adimNo('sir'), seviye: 10 }));
        const kos = (sn: number) => { for (let i = 0; i < sn * D.TICK_HZ; i++) { for (const su of Object.values(e.sistemler)) for (const b of su.bolgeler.values()) b.dunya.olaylar.length = 0; const g = e.sistemler[p.oda]?.gemiler[id]; if (g) g.olumsuz = true; evrenAdim(e, dt); } };
        const su = () => e.sistemler[p.oda], g = () => su().gemiler[id], w = () => aktifBolge(su(), p)!.dunya, n = (q: Niyet) => evrenNiyet(e, id, q);
        const git = (kod: string) => { if (p.sistem !== kod) { n({ t: 'god', k: 'git', a: [kod] }); kos(SICRAMA_YOLU + 0.3); } };
        const yer = (kod: string) => { const q = pilotPoiListesi(su(), p).find(r => r.kod === kod)!; Object.assign(g(), { x: q.x + 700, z: q.z, hiz: 0, vx: 0, vz: 0, hedef: null, scGaz: 0 }); kos(0.2); };
        const yanas = (kod: string) => { git(kod); Object.assign(g(), { x: su().sys.hanPos!.x, z: su().sys.hanPos!.z + 500, hiz: 0, vx: 0, vz: 0 }); kos(0.2); };
        const kod = () => ADIMLAR[p.kayit.hikaye].kod, bek = (k: string, m = k) => { if (kod() !== k) ok(false, `${taraf}: ${m} beklenirken ${kod()}`); };
        const yen = () => { bossuCagir(w()); for (let i = 0; i < 100 && w().faz !== 'boss'; i++) kos(0.05); hepsiniOldur(w()); w().dusenler.length = 0; kos(0.1); for (const b of su().bolgeler.values()) b.dunya.dusenler.length = 0; kos(0.2); };
        yanas('Sarı Han'); bek('taraf');
        n({ t: 'sec', kod: 'yok' }); bek('taraf', 'uydurma seçenek geçmez');
        n({ t: 'sec', kod: taraf }); bek('emir');
        if (p.kayit.gemi !== HANEDANLAR[taraf as HanedanId].gemi || p.kayit.karar.taraf !== taraf) ok(false, 'yemin gövdeyi verir');
        git('TS-32-9');
        const o = su().objektifler.find(q => q.tur === adimBak(p.kayit).obj)!;
        if (!o) ok(false, `${taraf}: ilk emrin karşılaşması yıldızda`);
        o.durum = 'basarisiz'; kos(0.2); Object.assign(g(), { x: o.x + 25_000, z: o.z + 25_000 }); kos(0.3);
        const o2 = su().objektifler.find(q => q.tur === adimBak(p.kayit).obj)!;
        if (!o2 || o2.durum === 'basarisiz') ok(false, `${taraf}: başaramayan pilot uzaklaşınca iş yeniden kurulur`);
        const okGoster = () => { if (!pilotPoiListesi(su(), p).some(r => r.kod === adimYeri(adimBak(p.kayit)))) ok(false, `yol oku ${adimYeri(adimBak(p.kayit))} yerini bulamaz`); };
        const bitir = (yildiz: string, tur: string) => { git(yildiz); const q = su().objektifler.find(r => r.tur === adimBak(p.kayit).obj)!; if (q?.tur !== tur) ok(false, `${yildiz}: ${tur} beklenirken ${q?.tur}`); okGoster(); Object.assign(g(), { x: q.x + 400, z: q.z }); kos(0.1); karsilasmaBitti(su(), q); };
        Object.assign(g(), { x: o2.x + 400, z: o2.z }); kos(0.1); karsilasmaBitti(su(), o2); bek('emir2');
        bitir('TS-52-7', { demirkor: 'iz_surme', ayaz: 'kruvazor', surgun: 'kervan' }[taraf]!); bek('kapi');
        git('TS-61-7'); yer('TS-61-7/kapi'); kos(30); bek('kapi', '30 sn yetmez'); kos(31); bek('rakip');
        git('RS-99-8'); yer('RS-99-8/rakip'); kos(0.5);
        if (w().faz !== 'boss') ok(false, 'Adapa yaklaşınca uyanır');
        yen(); bek('kararan');
        yanas('Zazadin Han'); bek('olcum'); yanas('Obruk Han'); bek('gozlemevi'); bitir('PT-15-4', 'yapi'); bek('noktalar');
        git('PT-25-1'); yer('PT-25-1/olcum');
        for (const q of aktifBolge(su(), p)!.sahne!.dekor) { Object.assign(g(), { x: q.x + 80, z: q.z, hiz: 0, vx: 0, vz: 0 }); kos(3.3); }
        bek('cokus'); const m = aktifBolge(su(), p)!.tanim, q = pilotPoiListesi(su(), p).find(r => r.kod === m.kod)!;
        Object.assign(g(), { x: q.x + 3_400, z: q.z }); kos(0.2); bek('kurtulan');
        yanas('Kadın Han'); bek('yarik'); bitir('NU-31-2', 'yarik'); bek('anzu'); git('NU-40-1'); yer('NU-40-1/anzu'); yen(); bek('rapor');
        yanas('Evdir Han'); bek('karne'); yanas('Kırkgöz Han'); bek('kendi');
        git('KT-41-1'); okGoster(); const kusak = pilotPoiListesi(su(), p).find(r => r.tur === 'kusak')!; yer(kusak.kod);
        if (yuk === 'muvatal') w().damarlar[0].zincir = 5; else for (const id of w().damarlar[0].kristal) { const d = w().dusmanlar.find(q => q.id === id); if (d) dusmanaHasar(w(), d, 1e9, null, null); } kos(0.1); bek('multeci');
        yanas('Susuz Han'); n({ t: 'god', k: 'yakit', a: ['80'] }); const kr = p.kayit.kredi; n({ t: 'sec', kod: multeci }); bek('muvatal');
        if (multeci === 'ver' ? p.kayit.yakit > 41 : p.kayit.kredi <= kr) ok(false, 'mülteci kararının bedeli o an');
        git('JS-28-6'); yer('JS-28-6/muvatal'); const mv = aktifBolge(su(), p)!.sahne!.dekor[0]; Object.assign(g(), { x: mv.x + 200, z: mv.z, hiz: 0 }); kos(0.2); bek('yuk_kimin');
        n({ t: 'sec', kod: yuk }); bek('kuyruk'); yanas('Çardak Han'); bek('depo'); git('FP-97-3'); n({ t: 'god', k: 'yakit', a: ['10'] }); bitir('FP-97-3', 'iz_surme'); if (p.kayit.yakit < 60) ok(false, 'çalınan Öz depoya döner'); bek('ekbatan'); yanas('Ertokuş Han'); bek('hatra'); yanas('Hatun Han'); bek('isiklar');
        let dolum = 0, evim = 0;
        for (const h of DUSMUS_ISTASYON.slice(0, 3)) {
            git(h); yanas(h); if (p.hanIcinde) ok(false, 'sönük istasyona yanaşılmaz');
            yer(h); n({ t: 'god', k: 'yakit', a: ['5'] }); yen(); if (p.kayit.yakit > 60) dolum++;
            // Işığı yanan istasyon açılır: yanaşılır, düşen orada uyanır
            yanas(h); n({ t: 'god', k: 'kaybet' }); kos(D.DOGUS_SURESI + 0.3); if (p.sistem === h && p.hanIcinde && !p.kayit.karar.isiklar.includes('x')) evim++;
        }
        bek('arsiv'); p.kayit.kredi += 50_000; n({ t: 'sefer', kod: 'Alara Han' }); kos(SICRAMA_YOLU + 0.3);
        if (p.sistem !== 'Alara Han' || !p.hanIcinde) ok(false, 'üçüncü ışıkta Eridu uyanır, sefer oraya kalkar');
        git('Alara Han'); yer('Alara Han/arsiv'); Object.assign(g(), { x: g().x - 500, hiz: 0 }); kos(0.2); bek('abzu');
        n({ t: 'sec', kod: 'gec' }); bek('labarna'); kos(SICRAMA_YOLU + 0.3);
        if (p.sistem !== 'KL-90-5') ok(false, 'Kapı Abzu\'ya götürür');
        yer('KL-90-5/labarna'); const lb = () => w().dusmanlar.find(d => d.tur === 'boss')!; lb().can /= 2;
        n({ t: 'god', k: 'kaybet' }); kos(D.DOGUS_SURESI + 0.3); bek('abzu', 'Abzu\'da düşen Kapı\'ya döner'); if (adimBak(p.kayit).telsiz !== 'labarna_dustu') ok(false, 'yenilen pilota ne yapacağı söylenir');
        const tec = () => `${p.kayit.seviye}/${Math.round(p.kayit.tecrube)}`, once = tec();
        git('Alara Han'); yer('Alara Han/arsiv'); n({ t: 'sec', kod: 'gec' }); kos(SICRAMA_YOLU + 0.3);
        if (tec() !== once) ok(false, `Kapı'dan yeniden geçmek tecrübe vermez: ${once} → ${tec()}`);
        yer('KL-90-5/labarna'); if (lb().can < lb().maxCan) ok(false, 'düşüp dönen muhafızı yaralı bulmaz');
        yen(); bek('kopus'); kos(YER_ISI.KAC_SN.kopus + 0.3); bek('son'); kos(SICRAMA_YOLU + 0.3);
        if (p.sistem !== 'Hatun Han' || !p.hanIcinde) ok(false, 'fırlatılan Hatra\'da uyanır');
        return { p, dolum, evim };
    };
    const l = [oyna('demirkor', 'ver', 'muvatal'), oyna('ayaz', 'al', 'hanedan'), oyna('surgun', 'ver', 'hanedan'), oyna('demirkor', 'al', 'muvatal')];
    ok(l.every(q => ADIMLAR[q.p.kayit.hikaye].kod === 'son'), 'hikâye üç hanedanla ve kararların dört birleşimiyle de biter');
    ok(l.every(q => q.dolum === 3 && isiklar(q.p.kayit).join() === [...DUSMUS_ISTASYON.slice(0, 3), 'Alara Han'].join()), 'yakılan her istasyon depoyu doldurur, üçüncüde Eridu da yanar');
    ok(l.every(q => q.evim === 3), 'ışığını yaktığın istasyona yanaşılır, düşen orada uyanır');
    {   // Yol: Hatra'dan üçüncü ışığa her durak Derin Halka'nın deposuna sığar
        const yol = ['Hatun Han', ...DUSMUS_ISTASYON.slice(0, 3)].map(q => sistemBul(q)!), bedel = yol.slice(1).map((s, i) => { const r = rota(yol[i], s, HALKALAR.derin.menzil)!; return r.slice(1).reduce((t, q, j) => t + yakitBedeli(uzaklik(r[j], q)), 0); });
        ok(bedel.every(b => b <= HALKALAR.derin.kap), `ışıktan ışığa bir depo yeter: ${bedel.join(', ')}`);
        // Kayıt yakılan istasyonu doğuş yeri olarak korur; yakmayanınki Otrar'a düşer
        const k = l[0].p.kayit, oku = (karar: Record<string, string>) => kayitDuzelt(JSON.parse(JSON.stringify({ ...k, han: 'Hekim Han', karar }))).han;
        ok(oku(k.karar) === 'Hekim Han' && oku({}) === HANLAR[0].kod, 'yakılan istasyon kayıtta doğuş yeri kalır');
    }
    {   // İki pilot: yakan açık bulur; yakmayan tek başına gelince muhafız yerindedir, yakanla gelirse yanaşır ve onun da ışığı yanar
        const e = evrenKur(79), kur = (id: string, isik: string) => giris(e, id, id, () => Object.assign(deneyimli(id), { hikaye: adimNo('isiklar'), seviye: 26, han: 'Hatun Han', karar: isik ? { isiklar: isik } : {} }));
        const kos = (sn: number) => { for (let i = 0; i < sn * D.TICK_HZ; i++) { for (const p of Object.values(e.pilotlar)) { const g = e.sistemler[p.oda]?.gemiler[p.id]; if (g) g.olumsuz = true; } evrenAdim(e, 1 / D.TICK_HZ); } };
        const git = (p: Pilot, x = 0) => { evrenNiyet(e, p.id, { t: 'god', k: 'git', a: ['Tuzhisar Han'] }); kos(SICRAMA_YOLU + 0.3); const su = e.sistemler[p.oda]; Object.assign(su.gemiler[p.id], { x: su.sys.hanPos!.x + x, z: su.sys.hanPos!.z + 500, hiz: 0, vx: 0, vz: 0 }); kos(0.3); return su; };
        const b = kur('b', ''), s1 = git(b);
        ok(!b.hanIcinde && s1.bolgeler.get('Tuzhisar Han')!.dunya.dusmanlar.some(d => d.tur === 'boss'), 'yakmayan için istasyon karanlık, muhafız yerinde');
        const a = kur('a', 'Tuzhisar Han'); git(a, 200);
        ok(!a.hanIcinde && !b.hanIcinde, 'arkadaşın savaşı sürerken istasyon kapalıdır');
        evrenNiyet(e, 'b', { t: 'god', k: 'git', a: ['Hatun Han'] }); evrenNiyet(e, 'a', { t: 'god', k: 'git', a: ['Hatun Han'] }); kos(YER_OMRU + SICRAMA_YOLU + 2);
        git(a); ok(a.hanIcinde, 'yakan için istasyon açık');
        git(b, 200); ok(b.hanIcinde && isiklar(b.kayit).join() === 'Tuzhisar Han', 'yakanla yanaşanın da ışığı yanar');
    }
    const geri = kayitDuzelt(JSON.parse(JSON.stringify(l[0].p.kayit)));
    ok(geri.hikaye === adimNo('son') && geri.karar.taraf === 'demirkor' && geri.karar.yuk_kimin === 'muvatal', 'kararlar kayıtta durur');
    ok(kayitDuzelt({ surum: 12, ad: 'x', hikaye: adimNo('sir'), gemi: 4 }).karar.taraf === undefined, 'kararı olmayan eski kayıt açılır');
    ok(ESKI_ADIMLAR_12.every((kod, i) => ADIMLAR[kayitDuzelt({ ...yeniKayit('x'), surum: 12, hikaye: i }).hikaye].kod === kod) && ESKI_ADIMLAR_12[ESKI_ADIMLAR_12.length - 1] === 'son', 'surum 12: pilot kaldığı adımda uyanır, araya giren adımlar onu kaydırmaz');
    ok(tarafKati({ kayit: { ...yeniKayit(), karar: { taraf: 'demirkor' } } }, HANLAR[0]) === 0.9 && tarafKati({ kayit: { ...yeniKayit(), karar: { taraf: 'demirkor' } } }, HANLAR[2]) === 1.1 && tarafKati({ kayit: yeniKayit() }, HANLAR[0]) === 1, 'yemin yakıt fiyatını değiştirir');
    // Yol: Hatra'dan Eridu'ya, düşmüş istasyonlar yanarken bir depo her adıma yeter
    const yolBedel = (a: string, b: string) => rota(sistemBul(a)!, sistemBul(b)!)!.reduce((t, s, i, r) => t + (i ? yakitBedeli(uzaklik(r[i - 1], s)) : 0), 0);
    const sarkel = yolBedel('Ağzıkara Han', 'Alay Han');
    ok(sarkel > HALKALAR.kervan.kap && sarkel <= HALKALAR.derin.kap && TELSIZ.yuk.some(s => s.soz.includes(String(sarkel)) && s.soz.includes('Derin Keşif')), `Sarkel'e depo yetmez, telsiz çareyi söyler (${sarkel} Öz)`);
    ok(HANLAR.slice(1, DUSMUS_ILK).every((h, i) => yolBedel(HANLAR[i].kod, h.kod) <= HALKALAR.derin.kap), 'Derin Halka her istasyonu bir sonrakine ulaştırır');
    const adimlar = HANLAR.slice(DUSMUS_ILK - 1).map((h, i, a) => i ? yakitBedeli(uzaklik(a[i - 1], h)) : 0);
    ok(Math.max(...adimlar) <= HALKALAR.derin.kap && Math.max(...adimlar) > GK.DEPO && adimlar.reduce((a, b) => a + b, 0) > HALKALAR.derin.kap + KARNE_OZ, `düşmüş istasyonlar yakılmadan Eridu'ya varılmaz (adımlar ${adimlar.slice(1).join(' ')})`);
}
{
    // Kaçış: başlangıç motoru yetişir, duran gemi düşer; hikâye ikisinde de ilerler
    const kac = (kacan: boolean): { olu: boolean; adim: string; sn: number } => {
        const e = evrenKur(79), p = giris(e, 'h', 'H', () => Object.assign(deneyimli('H'), { hikaye: adimNo('noktalar'), seviye: 10 }));
        const n = (q: Niyet) => evrenNiyet(e, 'h', q), kos = (sn: number) => { for (let i = 0; i < sn * D.TICK_HZ; i++) evrenAdim(e, dt); };
        n({ t: 'god', k: 'git', a: ['PT-25-1'] }); kos(SICRAMA_YOLU + 0.3);
        const su = e.sistemler[p.oda], g = su.gemiler.h, q = pilotPoiListesi(su, p).find(r => r.kod === 'PT-25-1/olcum')!;
        Object.assign(g, { x: q.x + 1_100, z: q.z, hiz: 0, scGaz: 0 }); kos(0.2); p.kayit.hikaye = adimNo('cokus');
        const olum = g.yapi.maxCan; let sn = 0, olu = false;
        for (; sn < 60 && p.kayit.hikaye === adimNo('cokus'); sn += 0.2) { if (kacan) g.hedef = { x: q.x + 9_000, z: q.z }; g.can = olum; g.kalkan = g.yapi.maxKalkan; kos(0.2); olu ||= g.olu; }
        return { olu, adim: ADIMLAR[p.kayit.hikaye].kod, sn };
    };
    const a = kac(true), b = kac(false);
    ok(!a.olu && a.sn > 8 && a.sn < 40 && b.olu && a.adim === 'kurtulan' && b.adim === 'kurtulan', `çöken yıldızdan kaçılır, duran düşer (${a.sn.toFixed(0)} / ${b.sn.toFixed(0)} sn)`);
}

{
    // Biten iş sonradan gelen pilota baştan başlar: dolmuş süreyle düşmez, bitmiş taramadan bedava geçmez
    const w = sistemKur({ tohum: 3, seviye: 4, tur: 'savas', bos: true }), g = gemiEkle(w, 'k', 'K', yapiOf(donanimli('K'))), kos = (s: SahneDurum, kod: string, t: Tetik, sn: number) => { let b: string[] = []; for (let i = 0; i < sn * 20 && !b.length; i++) b = yerAdim(s, w, kod, t, dt, ['k']); return b; };
    g.olumsuz = true;
    const a = sahneKur('PT-25-1/olcum', w, 0)!;
    Object.assign(g, { x: 0, z: 0 }); ok(kos(a, 'cokus', 'kac', 46).length === 1, 'süre dolunca kaçış biter');
    Object.assign(g, { x: 0, z: 0, olu: false }); ok(kos(a, 'cokus', 'kac', 5).length === 0 && a.t < 6, 'sonradan gelenin süresi baştan başlar');
    const b = sahneKur('TS-61-7/kapi', w, 0)!;
    Object.assign(g, { x: 0, z: 0, olu: false }); ok(kos(b, 'kapi', 'dayan', 61).length === 1 && kos(b, 'kapi', 'dayan', 5).length === 0, 'tarama sonradan gelene yeniden yapılır');
}

// ---------------------------------------------------------------- kesim serisi
{
    ok([1, 9, 10, 24, 25, 50, 99, 100, 900].map(seriKati).join() === '1,1,1.1,1.1,1.2,1.3,1.3,1.5,1.5', 'seri eşikleri tecrübeyi çarpar');
    const e = evrenKur(62), p = giris(e, 's', 'S', () => Object.assign(deneyimli('S'), { hikaye: adimNo('sir') })), kos = (sn: number) => { for (let i = 0; i < sn * 20; i++) evrenAdim(e, dt); };
    const su = e.sistemler[p.oda], q = pilotPoiListesi(su, p).find(r => r.tur === 'gezegen')!, g = su.gemiler.s;
    Object.assign(g, { x: q.x + q.r + 900, z: q.z, hiz: 0, olumsuz: true }); kos(0.2);
    const w = aktifBolge(su, p)!.dunya, kes = (n: number) => { for (let i = 0; i < n; i++) { const d = objDusmanDogur(w, 'suru', g.x + 100, g.z, 's'); dusmanaHasar(w, d, 1e7, g, null); } kos(0.05); };
    kes(2); ok(galaksiDurumu(e, p).sr === undefined, 'iki kesim seri sayılmaz');
    kes(9); ok(galaksiDurumu(e, p).sr?.[0] === 11, 'seri sayılır'); kos(3); kes(1); ok(galaksiDurumu(e, p).sr?.[0] === 12, 'süre dolmadan gelen kesim sürdürür');
    kos(SERI_SN + 0.2); ok(galaksiDurumu(e, p).sr === undefined, 'beş saniye kesim yoksa seri biter');
}

// ---------------------------------------------------------------- hız tavanı: ne kadar Motor takılırsa takılsın gemi ışık hızında sayılmaz (orada ateş edilmez, yanaşılmaz)
for (const gemi of [2, 4, 5]) {
    const k = Object.assign(yeniKayit('M'), { gemi, seviye: 30, bolumler: ['kanat', 'bicak', 'top'] }), l = Array.from({ length: 8 }, () => parcaEkle(k, 'motor', 4).id);
    yenidenDiz(k, l);
    const y = yapiOf(k);
    ok(y.hiz === D.HIZ_TAVAN && D.HIZ_TAVAN < D.FTL_ESIK && k.izgara.length > 3, `gemi ${gemi}: ${k.izgara.length} turuncu Motor, hız ${y.hiz}`);
}

// ---------------------------------------------------------------- terk edilmiş yapılar
{
    const l = galaksi().filter(s => !s.han), v = l.filter(s => sistemYapisi(s));
    ok(v.length / l.length > 0.23 && v.length / l.length < 0.27 && !HANLAR.some(h => sistemYapisi(h)) && v.slice(0, 50).every(s => sistemYapisi(s) === sistemYapisi(sistemBul(s.kod)!)), `yıldızların dörtte birinde yapı (%${(v.length / l.length * 100).toFixed(1)})`);
    ok(Object.values(YAPI_KAYIT).flat().length === 40 && Object.values(YAPI_KAYIT).flat().every(s => s.length <= 130 && !s.includes('!')), 'kırk kayıt, kısa ve ünlemsiz');
    const e = evrenKur(63), p = giris(e, 'y', 'Y', () => Object.assign(deneyimli('Y'), { hikaye: adimNo('sir') })), kos = (sn: number) => { for (let i = 0; i < sn * 20; i++) evrenAdim(e, dt); };
    const s = komsular(HANLAR[0]).find(q => sistemYapisi(q))!;
    evrenNiyet(e, 'y', { t: 'god', k: 'git', a: [s.kod] }); kos(SICRAMA_YOLU + 0.3);
    const su = e.sistemler[p.oda], o = su.objektifler.find(q => q.tur === 'yapi')!, g = su.gemiler.y, m = sistemMadeni(s).tur, once = p.kayit.maden[m];
    ok(!!o, 'yapı yıldızda durur');
    Object.assign(g, { x: o.x + 300, z: o.z, hiz: 0, olumsuz: true }); kos(0.2);
    ok(o.durum === 'aktif' && o.ilerleme === 0 && aktifBolge(su, p)!.dunya.dusmanlar.length >= 4, 'yaklaşınca sürüsü uyanır');
    kos(5); ok(o.durum === 'aktif', 'sürü varken kayıt okunmaz');
    hepsiniOldur(aktifBolge(su, p)!.dunya); su.olaylar.length = 0; kos(3.3);
    ok(o.durum === 'tamam' && p.kayit.maden[m] === once + YAPI_MADEN && su.olaylar.some(q => q[0] === 'kayit' && q[1] === 'y' && q[3].length > 20), 'temizlenince kaydı çalar, madeni verir');
    kos(0.2); ok(bitenler(e).includes(`${s.kod}|yapi`), 'yarım saat geri gelmez');
    const gor = () => sistemDurumPaketi(e.sistemler[p.oda], sistemGemileri(e.sistemler[p.oda]), p, galaksiDurumu(e, p), false).obj?.find(q => q.tur === 'yapi')?.d;
    ok(gor() === 't', 'kaydı okunan yapı yerinde durur');
    evrenNiyet(e, 'y', { t: 'god', k: 'git', a: [HANLAR[0].kod] }); kos(YER_OMRU + SICRAMA_YOLU + 2); evrenNiyet(e, 'y', { t: 'god', k: 'git', a: [s.kod] }); kos(SICRAMA_YOLU + 0.3);
    const o2 = e.sistemler[p.oda].objektifler.find(q => q.tur === 'yapi')!; Object.assign(e.sistemler[p.oda].gemiler.y, { x: o2.x + 300, z: o2.z, hiz: 0 }); kos(4);
    ok(o2 !== o && gor() === 't' && p.kayit.maden[m] === once + YAPI_MADEN, 'yarım saat içinde dönen yapıyı görür, kaydı yeniden ödemez');
}

// ---------------------------------------------------------------- GOD
{
    const e = evrenKur(61), p = giris(e, 'g', 'G', () => yeniKayit('G')), n = (k: string, ...a: string[]) => evrenNiyet(e, 'g', { t: 'god', k, a }), kos = (sn: number) => { for (let i = 0; i < sn * 20; i++) evrenAdim(e, dt); };
    kos(0.2); n('hepsi'); kos(0.2);
    const k = p.kayit;
    ok(k.serbest === 1 && k.harita === 1 && k.hikaye === adimNo('yagma') && p.sistem === 'Sultanhanı' && k.bolumler.length === 3 && k.seviye === 30 && k.gemi !== 1, 'her şeyi aç: açılış geçilir, gemi tam');
    ok((Object.keys(TURLER) as TurId[]).every(t => k.parcalar.some(q => q.tur === t)) && Object.keys(ESSIZLER).every(q => k.parcalar.some(r => r.essiz === q)) && (Object.keys(HALKALAR) as HalkaTur[]).every(h => k.halkalar.some(q => q.tur === h)) && HANLAR.filter(h => acikHan(h)).every(h => k.istasyonlar?.[h.kod]), 'her parça, Eşsiz, Halka ve istasyon');
    const say = k.parcalar.length; n('hepsi'); ok(k.parcalar.length === say, 'ikinci basış eşyayı çoğaltmaz');
    ok(kayitDuzelt(JSON.parse(JSON.stringify(k))).harita === 1 && kayitDuzelt(JSON.parse(JSON.stringify(k))).parcalar.length === say, 'açılanlar kayıtta kalır');
    n('git', 'TS-61-7'); kos(SICRAMA_YOLU + 0.3); ok(p.sistem === 'TS-61-7', 'istenen yıldıza gidilir');
    p.kayit.hikaye = adimNo('rakip'); n('gorev'); kos(SICRAMA_YOLU + 0.3); n('gorev'); kos(0.3);
    const b = () => aktifBolge(e.sistemler[p.oda], p)!;
    ok(p.sistem === 'RS-99-8' && b()?.kod === 'RS-99-8/rakip', 'görevin yerine götürür');
    const once = b().dunya.dusmanlar.length; n('dusman', 'topcu', '3'); n('dusman', 'pilot', '3'); n('dusman', 'yok'); n('muhafiz', 'Erra');
    ok(b().dunya.dusmanlar.length === once + 4 && b().dunya.bossAd === 'Erra', 'istenen düşman ve muhafız gelir');
    n('sonsuz'); n('yakit', '0'); evrenNiyet(e, 'g', { t: 'sicra', kod: komsular(sistemBul('RS-99-8')!)[0].kod }); ok(p.sicrama !== null, 'sonsuz Öz sıçratır');
}

// ---------------------------------------------------------------- kayıt surum 12: eski gemiler çekirdeğe taşınır, kareler bölüm olur
{
    // Eski kayıt (surum 1) taşınır: parçalar kalır, başlangıç düzeni en iyi parçalarla kurulur.
    const eski = kayitDuzelt({ ad: 'x', kredi: 50, gemi: 1, sonrakiId: 9, parcalar: [
        { id: 'p1', tur: 'lazer', n: 0 }, { id: 'p2', tur: 'lazer', n: 2 }, { id: 'p3', tur: 'roket', n: 0 }, { id: 'p4', tur: 'coklu', n: 1 },
    ], izgara: [{ p: 'p1', x: 1, y: 0, r: 0 }, { p: 'p4', x: 2, y: 1, r: 0 }] });
    ok(eski.surum === 13 && eski.parcalar.length === 4 && eski.kredi === 50, 'eski kayıt: parçalar ve Kredi kaldı');
    ok(eski.izgara.some(q => q.p === 'p2' && q.x === 5 && q.y === 2) && !eski.izgara.some(q => q.p === 'p1'), 'en iyi Lazer başlangıç yerine');
    ok(eski.cubuk[0] === 'p2' && eski.cubuk[1] === 'p3', 'eski kayıtta çubuk kuruldu');
    const v2 = kayitDuzelt({ surum: 2, ad: 'x', sonrakiId: 5, parcalar: [{ id: 'p1', tur: 'kalkan', n: 0 }, { id: 'p2', tur: 'lazer', n: 0 }],
        izgara: [{ p: 'p1', x: 4, y: 3, r: 0 }, { p: 'p2', x: 2, y: 0, r: 0 }], cubuk: ['p2'] });
    ok(v2.parcalar.filter(p => p.tur === 'kalkan').length === 2 && v2.izgara.length === 3 && yapiOf(v2).maxKalkan === 1000, 'surum 2: eksik ikinci Kalkan verildi, ikisi de takılı');

    // Surum 10: iki gemi, iki şema, iki plaka, iki Halka
    const p10 = [['lazer', 2], ['lazer', 0], ['roket', 1], ['kalkan', 0], ['kalkan', 1], ['motor', 0], ['motor', 1], ['zirh', 0], ['zirh', 2], ['coklu', 1], ['guclu', 0], ['plaka', 0], ['plaka', 0]].map(([tur, n], i) => ({ id: `p${i + 1}`, tur, n }));
    const ham = { surum: 10, ad: 'Eski', kredi: 900, gemi: 4, hikaye: adimNo('muhur'), sonrakiId: 40, acikGemiler: [1, 2, 4], semalar: { sema_burc: 1, sema_golge: 1 }, acilan: { 1: ['0,4'], 4: ['1,1', '2,2'] },
        parcalar: p10, izgara: p10.slice(0, 11).map((p, i) => ({ p: p.id, x: i, y: 0, r: 0 })), cubuk: ['p1', 'p3'],
        halkalar: [{ id: 'h30', tur: 'kervan', dolu: 80 }, { id: 'h31', tur: 'derin', dolu: 40 }], takiliHalkalar: ['h30', 'h31'] };
    const yeni = kayitDuzelt(ham);
    ok(yeni.parcalar.length === 11 && yeni.tasindi === 1, 'plakalar dışında hiçbir parça kaybolmaz, taşındığı girişte söylenir');
    ok(yeni.seviye === Math.min(20, 3 + adimNo('muhur') - adimNo('yagma') + 3 + 2) && yeni.bolumler.join() === 'kanat' && yeni.gemi === 4, 'eski geminin fazla kareleri kanat olur; Burç Karkas olur');
    ok(yeni.kredi === 900 + 3_500 + 7_500 + 2 * 500, `gemi ve şema bedeli geri verilir (${yeni.kredi})`);
    ok(yeni.halkalar.length === 2 && yeni.takiliHalkalar.join() === 'h30' && yeni.yakit === 80, 'ikinci Halka ambarda');
    ok(yeni.izgara.some(q => q.p === 'p1') && yeni.izgara.some(q => q.p === 'p3') && yeni.cubuk[0] === 'p1' && yapiOf(yeni).hiz > 0 && yapiOf(yeni).maxKalkan > 0, 'silah, Motor ve Kalkan yeniden dizilir');
    ok(JSON.stringify(kayitDuzelt(JSON.parse(JSON.stringify(yeni)))) === JSON.stringify(yeni), 'ikinci açılış hiçbir şeyi değiştirmez');
    ok(kayitDuzelt({ ...ham, hikaye: adimNo('yagma'), gemi: 1, acikGemiler: [1], semalar: {}, acilan: {}, parcalar: p10.slice(0, 11) }).seviye === 3, 'Otrar\'daki eski pilot 3. seviyeden başlar');
    const v11 = (acilan: string[], seviye: number) => kayitDuzelt({ surum: 11, ad: 'x', kredi: 100, gemi: 4, seviye, hikaye: adimNo('sir'), acilan });
    const az = v11(['8,3', '8,2'], 4), kanatli = v11(['4,7', '3,7', '1,7'], 5), cok = v11(kilitliKareler(4).slice(0, 16), 18);
    ok(az.bolumler.length === 0 && az.kredi === 600 && az.kapsul.join() === '2,3,4' && acikKareler(az).length === 10, 'surum 11: gövdesiz takılmış Top sökülür, kareleri Krediye döner, geçmiş seviyeler kapsül olur');
    ok(kanatli.bolumler.join() === 'kanat' && cok.bolumler.length === 3 && cok.kapsul.length === 5, 'surum 11: kanadı olanın kanatları, çoğu açık olanın bütün bölümleri kalır');
    const acilisDa = kayitDuzelt({ ...ham, hikaye: adimNo('taktik') });
    ok(acilisDa.hikaye === 0 && acilisDa.izgara.length === 4 && acilisDa.ad === 'Eski', 'açılışın ortasındaki eski pilot yeni gemiyle baştan başlar');

    // Bozuk kayıt onarılır.
    const bozuk = kayitDuzelt({ surum: 12, ad: 'x', kredi: -5, hikaye: adimNo('sir'), gemi: 4, seviye: 3, tecrube: -4, bolumler: ['top', 'yok', 'top', 'kanat', 7], kapsul: ['x', 3, -1, 1], parcalar: [{ id: 'p1', tur: 'yok', n: 9 }, { id: 'p2', tur: 'lazer', n: 9 }], izgara: [{ p: 'p2', x: 99, y: 0, r: 0 }], cubuk: ['p2', 5] });
    ok(bozuk.kredi === 0 && bozuk.tecrube === 0 && bozuk.parcalar.length === 1 && bozuk.parcalar[0].n === 4 && bozuk.izgara.length === 0, 'kayitDuzelt onarır');
    ok(bozuk.bolumler.join() === 'kanat,top' && bozuk.kapsul.join() === '3' && bozuk.cubuk.every(x => x === null), 'uydurma bölüm, kapsül ve çubuk süzülür');
    ok(kayitDuzelt({ surum: 12, ad: 'x', gemi: 4, hikaye: adimNo('sir'), bolumler: ['bicak'] }).bolumler.length === 0, 'kanatsız bıçak kayıttan da gelmez');
}

// ---------------------------------------------------------------- birleştirme
{
    const k = yeniKayit();
    k.kredi = 1000;
    const a = parcaEkle(k, 'coklu', 0);
    parcaEkle(k, 'coklu', 0);
    ok(!birlestir(k, a.id).tamam, '2 parça yetmez');
    parcaEkle(k, 'coklu', 0);
    yerlestir(k, { p: a.id, x: 5, y: 1, r: 0 });
    const r = birlestir(k, a.id);
    ok(r.tamam && r.bedel === 120 && r.yeni!.n === 1, '3 Gri Çoğaltıcı → Yeşil');
    ok(k.parcalar.filter(p => p.tur === 'coklu').length === 1, 'üçü gitti, biri geldi');
    ok(k.izgara.some(z => z.p === r.yeni!.id && z.x === 5 && z.y === 1), 'yeni parça takılının yerine oturdu');
    // Takılı silah birleşince tuşu korunur.
    const k2 = yeniKayit();
    k2.kredi = 1000;
    cubukDegistir(k2, 1, 3);   // Roket Q'dan E'ye
    parcaEkle(k2, 'roket', 0); parcaEkle(k2, 'roket', 0);
    const rk = birlestir(k2, k2.cubuk[3]!);
    ok(rk.tamam && k2.cubuk[3] === rk.yeni!.id && k2.cubuk[1] === null, 'birleşen Roket E tuşunda kaldı');
    parcaEkle(k2, 'lazer', 0); parcaEkle(k2, 'lazer', 0);
    const lz = birlestir(k2, k2.cubuk[0]!);
    ok(lz.tamam && k2.cubuk[0] === lz.yeni!.id, 'birleşen Lazer Boşluk\'ta kaldı');
    // Hazır üçlüler: ambar yetiyorsa takılıya dokunulmaz, yetmezse takılı girer ve çıkan parça onun yerine oturur
    const k3 = yeniKayit();
    k3.kredi = 10_000;
    k3.parcalar = []; k3.izgara = [];
    const tk = parcaEkle(k3, 'coklu', 0), y1 = parcaEkle(k3, 'coklu', 0);
    yerlestir(k3, { p: tk.id, x: 5, y: 1, r: 0 });
    ok(ucluler(k3).length === 1 && ucluler(k3)[0].secilen.length === 2, 'iki aynı parça "bir eksik" diye görünür');
    const y2 = parcaEkle(k3, 'coklu', 0);
    const u = ucluler(k3)[0];
    ok(u.secilen.length === 3 && u.takili && u.secilen.some(q => q.id === tk.id), 'ambar yetmezse takılı parça listeye girer');
    ok(!hepsiniBirlestir(k3, zarci(1)).kez, 'hepsini birleştir takılıya dokunmaz');
    const bt = birlestir(k3, u.secilen[0].id, k3.kredi, zarci(1), [u.secilen[1].id, u.secilen[2].id]);
    ok(bt.tamam && k3.izgara.some(z => z.p === bt.yeni!.id && z.x === 5 && z.y === 1) && !k3.parcalar.some(q => q.id === y1.id || q.id === y2.id), 'takılı üçlünün çıktısı gemide aynı yere oturur');
    for (let i = 0; i < 9; i++) parcaEkle(k3, 'delici', 0);
    parcaEkle(k3, 'delici', 2); parcaEkle(k3, 'delici', 2); parcaEkle(k3, 'delici', 2);
    const once = k3.kredi, hb = hepsiniBirlestir(k3, zarci(1));
    ok(hb.kez === 4 && once - k3.kredi === hb.bedel && k3.parcalar.filter(q => q.tur === 'delici' && q.n === 2).length === 4, '9 gri → 3 yeşil → 1 mavi; maviler kendiliğinden birleşmez');
    k3.kredi = 0; for (let i = 0; i < 3; i++) parcaEkle(k3, 'delici', 0);
    ok(!hepsiniBirlestir(k3, zarci(1)).kez, 'Kredi yoksa hiçbiri birleşmez');
    const lz3 = [90, 112, 99, 95].map(z => { const q = parcaEkle(k3, 'lazer', 1); q.zar = z; return q; });
    ok(ucluler(k3).find(q => q.tur === 'lazer')!.zar === 112 && ucluler(k3).find(q => q.tur === 'lazer')!.secilen.every(q => q.id !== lz3[2].id), 'en iyi verim geçer, yem en zayıflardan seçilir');
}

// ---------------------------------------------------------------- Faz B: zar, gömülü taş, kalite, Han Ocağı
{
    // Zar: 85..115 tam sayı; gömülü taş sayısı renge göre, tekrarsız ve silaha etki eden.
    const z = zarci(123);
    for (let i = 0; i < 300; i++) { const v = zarAt(z); ok(Number.isInteger(v) && v >= 85 && v <= 115, `zar aralıkta (${v})`); }
    ok(zarAt(() => 0) === 85 && zarAt(() => 0.9999999) === 115, 'zar uçları 85 ve 115');
    for (const n of [0, 1, 2, 3, 4] as const) {
        const ts = gomuluTasZarla(z, 'lazer', n);
        ok(ts.length === [0, 1, 1, 2, 2][n] && new Set(ts).size === ts.length, `${n}. renkte doğru sayıda tekrarsız taş`);
        ok(ts.every(t => !TURLER[t].evrensel && !TURLER[t].tetik && !TURLER[t].lanetli && DESTEK[t].etkiler('lazer', false)), 'taşlar geçerli silah desteği');
    }
    const dusen = yeniKayit();
    const dl = parcaEkle(dusen, 'lazer', 4, { zar: zarci(9) });
    ok(dl.zar! >= 85 && dl.zar! <= 115 && dl.taslar!.length === 2, 'düşen Turuncu Lazer zarlı, 2 taşlı');
    ok(dusen.parcalar.filter(p => p.id !== dl.id).every(p => (p.zar === undefined || p.zar === 100) && (!p.taslar || p.taslar.length === 0)), 'başlangıç parçaları temiz (zar 100, taş yok)');

    // Zar hasara ve gövdeye çarpar.
    const k = donanimli();
    const lazer = k.parcalar.find(p => p.tur === 'lazer')!;
    const h100 = yapiOf(k).silahlar.find(s => s.tur === 'lazer')!.hasar;
    lazer.zar = 115;
    ok(yapiOf(k).silahlar.find(s => s.tur === 'lazer')!.hasar === Math.round(h100 * 1.15), 'zar 115: hasar %115');
    lazer.zar = 85;
    ok(yapiOf(k).silahlar.find(s => s.tur === 'lazer')!.hasar === Math.round(h100 * 0.85), 'zar 85: hasar %85');
    lazer.zar = 100;
    k.parcalar.find(p => p.tur === 'kalkan')!.zar = 85;
    ok(yapiOf(k).maxKalkan === Math.round(500 * 0.85 + 500), `Kalkan zarı 85: ${yapiOf(k).maxKalkan}`);

    // Gömülü taş: ızgarasız çalışır, ışık yakmaz; renk bir aşağı.
    const kt = yeniKayit();
    const roket = kt.parcalar.find(p => p.tur === 'roket')!;
    kt.parcalar.find(p => p.tur === 'lazer')!.taslar = ['coklu'];
    roket.taslar = ['guclu'];
    const yt = yapiOf(kt);
    const sl = yt.silahlar.find(s => s.tur === 'lazer')!, sr = yt.silahlar.find(s => s.tur === 'roket')!;
    ok(sl.coklu === 1 && sl.destekler.length === 0 && sl.gomuluTaslar!.join() === 'coklu', 'gömülü Çoğaltıcı ızgarasız çalışır');
    ok(sr.hasar === 1800 && yt.baglar.length === 0, 'gömülü Güçlendirici +%20, ışık yok');
    roket.n = 2;
    ok(yapiOf(kt).silahlar.find(s => s.tur === 'roket')!.hasar === Math.round(1500 * 2 * 1.3), 'Mavi silahın taşı Yeşil değerinde (+%30)');

    // Kalite: takılı parçada +%kalite, Ayarlayıcı üstüne ekler.
    lazer.kalite = 20;
    ok(yapiOf(k).silahlar.find(s => s.tur === 'lazer')!.hasar === Math.round(h100 * 1.2), 'kalite 20: hasar %120');

    // Kalibre: Kükürt + Kredi düşer, +2, en çok 20; takılı parça ayrıştırılamaz ama kalibre edilebilir, mühürlü reddedilir.
    const kb = yeniKayit();
    kb.kredi = 1000; kb.maden.kukurt = 60;
    const oz0 = kb.yakit;
    const bl = parcaEkle(kb, 'zirh', 1);
    ok(!sok(kb, kb.izgara[0].p).tamam, 'takılı parça ayrıştırılamaz');
    for (let i = 0; i < 10; i++) ok(kalibreEt(kb, bl.id).tamam, `kalibre ${i + 1}`);
    ok(bl.kalite === KALITE_MAX && !kalibreEt(kb, bl.id).tamam, 'kalite 20\'de durur');
    ok(kb.kredi === 1000 - 10 * BILE_KREDI && kb.maden.kukurt === 5 && kb.yakit === oz0, 'sıfırdan tavana 55 Kükürt; Öz gitmez');
    const mh = parcaEkle(kb, 'lazer', 0);
    mh.muhurlu = 1;
    for (const t of MADEN_TURLERI) kb.maden[t] = 500;
    ok([kalibreEt(kb, mh.id), verimle(kb, mh.id, zarci(1)), dahiliYenile(kb, mh.id, zarci(1)), yukselt(kb, mh.id, zarci(1)), donustur(kb, mh.id, 1, zarci(1)), sekilTasi(kb, mh.id, [0, 0], [1, 1])].every(r => !r.tamam) && MADEN_TURLERI.every(t => kb.maden[t] === 500), 'aşırı yüklü parça işlenmez, maden gitmez');

    // Sök: Öz depoya; taşan her Öz 15 Kredi.
    const ks = yeniKayit();
    const kap = HALKALAR.kervan.kap;
    yakitAyarla(ks, kap - 2);
    const sz = parcaEkle(ks, 'zirh', 2);
    const sr2 = sok(ks, sz.id);
    ok(sr2.tamam && sr2.oz === 2 && sr2.kredi === (SOK_OZ[2] - 2) * 15 && ks.kredi === sr2.kredi && ks.yakit === kap, 'sök: depo doldu, taşan Kredi oldu');
    ok(!ks.parcalar.some(p => p.id === sz.id) && !sok(ks, ks.izgara[0].p).tamam, 'sökülen gitti, takılı sökülmez');
    yakitAyarla(ks, 0);
    const sd = parcaEkle(ks, 'coklu', 0);
    ok(sok(ks, sd.id).kredi === 0 && ks.yakit === SOK_OZ[0], 'boş depoya tam Öz');

    // Verim yalnız zarı, dahili yalnız taşları yeniler; ikisi de her seferinde bir şey değiştirir.
    const kd = yeniKayit();
    kd.maden.elmas = kd.maden.kobalt = 1000;
    const dw = parcaEkle(kd, 'lazer', 3, { zar: zarci(5) });
    const dz = zarci(77);
    for (let i = 0; i < 20; i++) {
        const z0 = dw.zar, t0 = dw.taslar!.join();
        ok(verimle(kd, dw.id, dz).tamam && dw.zar !== z0 && dw.zar! >= 85 && dw.zar! <= 115 && dw.taslar!.join() === t0, 'Elmas yalnız verimi değiştirir');
        const z1 = dw.zar;
        ok(dahiliYenile(kd, dw.id, dz).tamam && dw.zar === z1 && dw.taslar!.join() !== t0 && dw.taslar!.length === 2, 'Kobalt yalnız dahili modülleri değiştirir');
    }
    ok(kd.maden.elmas === 1000 - 20 * 16 && kd.maden.kobalt === 1000 - 20 * 20, 'bedel renge göre');
    ok(!verimle(kd, parcaEkle(kd, 'coklu', 0).id, dz).tamam && !dahiliYenile(kd, parcaEkle(kd, 'zirh', 3).id, dz).tamam && !dahiliYenile(kd, parcaEkle(kd, 'lazer', 0).id, dz).tamam, 'desteğin verimi, gövdenin ve gri silahın dahilisi yok');

    // Birleştirme: üçünün en iyi zarı ve kalitesi, yeni renge göre taş; mühürlü birleşmez.
    const km = yeniKayit();
    km.kredi = 1000;
    const [r1, r2, r3] = [90, 112, 100].map(v => { const p = parcaEkle(km, 'roket', 0); p.zar = v; return p; });
    r2.kalite = 2; r3.kalite = 6;
    const br = birlestir(km, r1.id, km.kredi, zarci(3));
    ok(br.tamam && br.yeni!.zar === 112 && br.yeni!.kalite === 6 && br.yeni!.taslar!.length === 1, 'birleşen en iyi zar/kalite, Yeşil 1 taş');
    ok(km.parcalar.some(p => p.tur === 'roket' && p.n === 0 && km.izgara.some(z => z.p === p.id)), 'takılı Gri Roket birleşmeye gitmedi');
    const mr = parcaEkle(km, 'roket', 0);
    mr.muhurlu = 1;
    parcaEkle(km, 'roket', 0); parcaEkle(km, 'roket', 0);
    ok(!birlestir(km, mr.id).tamam, 'mühürlü parça birleştirilemez');

    // Eski kayıt göçü: yeni alanlar olmadan yüklenir, değerler aynı; bozuk alanlar süzülür.
    const eskiK = kayitDuzelt({ surum: 4, ad: 'x', parcalar: [{ id: 'p1', tur: 'lazer', n: 0 }], izgara: [{ p: 'p1', x: 2, y: 0, r: 0 }], cubuk: ['p1'] });
    const ep = eskiK.parcalar[0];
    ok(ep.zar === undefined && ep.taslar === undefined && ep.kalite === undefined && yapiOf(eskiK).silahlar[0].hasar === 390, 'eski kayıt: alansız, zar 100 sayılır');
    const kirli = kayitDuzelt({ surum: 4, ad: 'x', parcalar: [
        { id: 'p1', tur: 'lazer', n: 1, zar: 999, taslar: ['yok', 'coklu', 'coklu', 'kalite', 'hizli'], kalite: 55, essiz: '  prizma_lazer  ', muhurlu: 7, ozelSekil: [[0, 0], [0, 0], [1, 0], [9, 9], 'x'] },
        { id: 'p2', tur: 'coklu', n: 0, zar: 90, taslar: ['hizli'], ozelSekil: [] },
        { id: 'p3', tur: 'roket', n: 1, zar: 999, essiz: 'bilinmeyen' },
    ] });
    const [a1, a2, a3] = kirli.parcalar;
    ok(a1.zar === 130 && a1.taslar!.join() === 'coklu,hizli' && a1.kalite === 20 && a1.essiz === 'prizma_lazer' && a1.muhurlu === 1, 'kirli alanlar süzüldü');
    ok(a3.zar === 115 && a3.essiz === undefined, 'mühürsüz zar 115\'te kesilir, geçersiz eşsiz elenir');
    ok(a1.ozelSekil!.length === 2 && parcaSekli(a1).length === 2 && yerlesimHucreleri(a1, { x: 1, y: 1, r: 1 }).length === 2, 'özel şekil temizlendi ve kullanılıyor');
    ok(a2.zar === undefined && a2.taslar === undefined && a2.ozelSekil === undefined && parcaSekli(a2) === TURLER.coklu.sekil, 'destekte zar/taş yok, boş özel şekil türünkü');
}

// ---------------------------------------------------------------- av: kalabalık, huylar, radar (§4)
function bosSistem(seviye = 1): { w: Dunya; g: Gemi; k: Kayit } {
    const w = sistemKur({ tohum: 11, seviye, tur: 'savas' });
    w.dusmanlar = [];
    w.enkazlar = [];
    const k = donanimli();
    const g = gemiEkle(w, 'a', 'A', yapiOf(k));
    return { w, g, k };
}
/** Düşmanı elle koy (dusmanYap dışa açık değil): başka bir sistemin Gezgin'ini kalıp olarak al, değerleri türe göre yaz. */
function koy(w: Dunya, tur: Dusman['tur'], x: number, z: number, can?: number): Dusman {
    const kaynak = sistemKur({ tohum: 99, seviye: 1, tur: 'savas' }).dusmanlar.find(q => q.tur === 'suru')!;
    const s = tur === 'elit' ? D.ELIT : tur === 'avci' ? D.AVCI : D.GEZGIN;
    const d: Dusman = {
        ...kaynak, id: 1000 + w.dusmanlar.length, tur, x, z, evX: x, evZ: z, gezX: x, gezZ: z,
        can: can ?? s.can, maxCan: can ?? s.can, hiz: s.hiz, hasar: s.hasar, yaricap: s.yaricap, cd: 0.5,
        saldirgan: tur === 'avci', ofke: null, inatci: false, uyuyor: false, donus: false, uzak: 0, grup: 0, tekrar: false, enkaz: null,
    };
    w.dusmanlar.push(d);
    return d;
}
function don(w: Dunya, sn: number, her?: () => void): void {
    for (let i = 0; i < sn * D.TICK_HZ; i++) { her?.(); w.olaylar.length = 0; adim(w, dt); }
}
{
    // Kalabalık eğrisi + Faz 3 bölgesel ekoloji + uyuyan Landmark Boss; girişin çevresi boş.
    for (const tohum of [1, 2, 3, 4, 5]) {
        const w = sistemKur({ tohum, seviye: 1, tur: 'savas' });
        const bosslar = w.dusmanlar.filter(d => d.tur === 'boss');
        const diger = w.dusmanlar.filter(d => d.tur !== 'boss');
        ok(bosslar.length === 1 && bosslar[0].uyuyor === true, 'seviye 1: 1 uyuyan Landmark Boss var');
        ok(diger.length >= 6 && diger.length <= 20, `seviye 1'de ${diger.length} ekoloji düşmanı`);
        ok(w.dusmanlar.every(d => hipot(d.x - D.GIRIS.x, d.z - D.GIRIS.z) > D.GIRIS_BOS - 200), 'girişin çevresinde düşman yok');
    }
    ok(kalabalik(1).grup === 6 && kalabalik(25).boy[1] === 14 && kalabalik(3).grup === 7, 'kalabalık eğrisi');
    const s5 = sistemKur({ tohum: 3, seviye: 5, tur: 'savas' });
    ok(s5.dusmanlar.some(d => d.tur === 'avci') && s5.dusmanlar.some(d => d.tur === 'elit'), 'seviye 5: Avcı ve Elit var');

    // Pasif düşman vurulmadan saldırmaz.
    const a = bosSistem();
    const pasif = koy(a.w, 'suru', a.g.x + 150, a.g.z);
    don(a.w, 5);
    ok(pasif.ofke === null && a.g.can === a.g.yapi.maxCan && a.g.kalkan === a.g.yapi.maxKalkan, 'pasif Gezgin yanında durana saldırmaz');

    // Saldırgan 350 br'de fark eder; uzaktakini fark etmez.
    const b = bosSistem(2);
    const avci = koy(b.w, 'avci', b.g.x + 300, b.g.z);
    const uzak = koy(b.w, 'avci', b.g.x - 900, b.g.z);
    don(b.w, 0.2);
    ok(avci.ofke === 'a' && uzak.ofke === null, 'saldırgan 350 br içinde fark eder');
    don(b.w, 6);
    ok(b.g.can + b.g.kalkan < b.g.yapi.maxCan + b.g.yapi.maxKalkan, 'Avcı menzilden ateş eder');

    // Çevredekiler: birine vurunca 500 br içindekiler katılır, uzaktaki katılmaz.
    const c = bosSistem();
    const h1 = koy(c.w, 'suru', c.g.x + 380, c.g.z, 6000);   // roketle ölmesin
    const h2 = koy(c.w, 'suru', c.g.x + 380, c.g.z + 300);
    const h3 = koy(c.w, 'suru', c.g.x + 380, c.g.z + 1200);
    kilitle(c.w, c.g, h1.id);
    beceri(c.w, c.g, 1);   // Q: seçili (pasif) hedefe roket — oyuncunun seçimi
    don(c.w, 1.5);
    ok(h1.ofke === 'a' && h2.ofke === 'a' && h3.ofke === null, 'vurulanın çevresindekiler katılır');

    // Vazgeçme: uzaklaşınca yerine döner, canı dolar.
    h1.can = h1.maxCan * 0.5;
    c.g.x += 2600;
    c.g.hedef = null;
    don(c.w, 4 + 3);
    ok(h1.ofke === null, 'uzaklaşınca vazgeçer');
    don(c.w, 20);
    ok(!h1.donus && h1.can === h1.maxCan && hipot(h1.x - h1.evX, h1.z - h1.evZ) <= D.GEZ_YARICAP + 30, 'yerine döndü, canı doldu');

    // Radar: 1.400 br dışındaki düşman pakete girmez; boss hep görünür.
    const r = bosSistem();
    const yakin = koy(r.w, 'suru', r.g.x + 1000, r.g.z);
    const disari = koy(r.w, 'suru', r.g.x - 2000, r.g.z);
    const kare = suruCoz(suruKodla(r.w).buffer as ArrayBuffer)!;
    const ids = Array.from(kare.id);
    ok(ids.includes(yakin.id) && !ids.includes(disari.id), 'radar dışındaki düşman gitmez');
    const avci2 = koy(r.w, 'avci', r.g.x + 500, r.g.z);
    avci2.ofke = 'a';
    const kare2 = suruCoz(suruKodla(r.w).buffer as ArrayBuffer)!;
    const bayrak = kare2.bayrak[Array.from(kare2.id).indexOf(avci2.id)];
    ok((bayrak & DUSMAN_BAYRAK.avci) && (bayrak & DUSMAN_BAYRAK.saldirgan) && (bayrak & DUSMAN_BAYRAK.ofkeli), 'bayrak: Avcı, saldırgan, öfkeli');
}

// ---------------------------------------------------------------- beceriler (§3)
{
    // Boşluk: hedef ölene kadar ateş; ölünce başkasına kilitlenmez, ateş etmez.
    const a = bosSistem();
    const h1 = koy(a.w, 'suru', a.g.x + 300, a.g.z);
    const h2 = koy(a.w, 'suru', a.g.x + 320, a.g.z + 60);
    saldir(a.w, a.g, true);
    ok(!a.g.saldiri, 'hedef yokken Boşluk saldırı açmaz');
    kilitle(a.w, a.g, h1.id);
    saldir(a.w, a.g, true);
    let atis = 0;
    don(a.w, 8, () => { atis += a.w.olaylar.filter(o => o[0] === 'a' && o[1] === 'a').length; });
    ok(h1.olu || !a.w.dusmanlar.includes(h1), 'Boşluk hedefi öldürdü');
    ok(Math.abs(a.w.bar - D.GEZGIN.puan / D.BAR_TAM) < 1e-9, `kesilen Gezgin çubuğa %1 (${a.w.bar})`);
    ok(a.g.kilit === null && !a.g.saldiri, 'hedef ölünce saldırı kapandı, kilit yok');
    ok(atis >= 3, `Lazer ateşledi (${atis})`);
    // h2 vurulanın yanındaydı (çevredekiler): bize kızgın ama biz ateş etmiyoruz.
    atis = 0;
    don(a.w, 3, () => { atis += a.w.olaylar.filter(o => o[0] === 'a' && o[1] === 'a').length; });
    ok(atis === 0 && !h2.olu, 'ölümden sonra başka düşmana ateş yok');
    // Tekrar Boşluk ateşi keser, hedef seçili kalır.
    kilitle(a.w, a.g, h2.id);
    saldir(a.w, a.g, true);
    don(a.w, 0.5);
    saldir(a.w, a.g, false);
    ok(a.g.kilit === h2.id && !a.g.saldiri, 'ikinci Boşluk: ateş durdu, kilit kaldı');

    // Lazer hep tek hedef (v6): Çoğaltıcı aynı hedefe ek ışın verir, yandakine gitmez.
    const l = bosSistem();
    const cl = parcaEkle(l.k, 'coklu', 0);
    ok(yerlestir(l.k, { p: cl.id, x: 4, y: 0, r: 0 }), 'Çoğaltıcı sığar');
    l.g.yapi = yapiOf(l.k);
    const t1 = koy(l.w, 'elit', l.g.x + 300, l.g.z), t2 = koy(l.w, 'elit', l.g.x + 320, l.g.z + 60);
    kilitle(l.w, l.g, t1.id);
    saldir(l.w, l.g, true);
    const isin: number[] = [];
    don(l.w, 2, () => { for (const o of l.w.olaylar) if (o[0] === 'a' && o[1] === 'a' && o[3] === 0) isin.push(o[2] as number); });
    ok(isin.length >= 4 && isin.length % 2 === 0 && isin.every(id => id === t1.id), `Lazer ışınları (2'şer) hep seçili hedefe (${isin.length})`);
    ok(t2.can === t2.maxCan, 'yandaki düşmana Lazer değmedi');

    // Can yenileme (v6): Zırh verir; kalkan gibi 4 sn hasar almayınca işler.
    const yn = bosSistem();
    yn.g.can = 1000;
    yn.g.kalkanBekle = D.KALKAN_BEKLEME;
    don(yn.w, 3);
    ok(yn.g.can === 1000, 'hasardan sonra 4 sn yenileme yok');
    don(yn.w, 2);
    ok(yn.g.can > 1020 && yn.g.can < 1036, `sonra Zırhlar saniyede 30 can yeniler (${yn.g.can})`);

    // Q: seçili hedef yoksa yalnızca bize saldıran düşmana.
    const b = bosSistem();
    koy(b.w, 'suru', b.g.x + 300, b.g.z);
    ok(!beceri(b.w, b.g, 1), 'Q pasif düşmana kendiliğinden ateş etmez');
    const kizgin = koy(b.w, 'suru', b.g.x - 300, b.g.z);
    kizgin.ofke = 'a';
    don(b.w, 0.05);
    ok(beceri(b.w, b.g, 1), 'Q bize saldırana ateş eder');
    ok(!beceri(b.w, b.g, 1), 'Q beklemede');

    // Tick arasında basılan Q'nun olayı adımda silinmez: efekt görünür (olayları gönderen siler).
    const q = bosSistem();
    const qh = koy(q.w, 'suru', q.g.x + 300, q.g.z);
    kilitle(q.w, q.g, qh.id);
    q.w.olaylar.length = 0;
    ok(beceri(q.w, q.g, 1), 'Q seçili hedefe ateşler');
    adim(q.w, dt);
    ok(q.w.olaylar.some(o => o[0] === 'a' && o[1] === 'a' && o[3] === 1), "Q'nun roket olayı sonraki pakete kalır");

    // Kritik: hasar 2 kat, olayda işaret; Kritik Tetikleyici Roket'i o düşmana ateşler.
    const c = bosSistem();
    const kt = parcaEkle(c.k, 'kritikTetik', 0);
    ok(yerlestir(c.k, { p: kt.id, x: 4, y: 0, r: 0 }), 'Kritik Tetikleyici sığar');
    c.g.yapi = yapiOf(c.k);
    const lz = c.g.yapi.silahlar.find(s => s.tur === 'lazer')!;
    const rk = c.g.yapi.silahlar.find(s => s.tur === 'roket')!;
    ok(rk.tKritik === 0.5 && lz.tKritik === 0.5, 'tetik iki silaha da bağlı (Gri %50)');
    lz.kritik = 1;
    rk.kritik = 0;
    const hedef = koy(c.w, 'elit', c.g.x + 300, c.g.z);
    kilitle(c.w, c.g, hedef.id);
    saldir(c.w, c.g, true);
    let kritikVurus = 0, roketAtisi = 0;
    don(c.w, 1.2, () => {
        for (const o of c.w.olaylar) {
            if (o[0] === 'v' && o[1] === hedef.id && o[6] === 1) { kritikVurus++; ok(o[2] === lz.hasar * 2, 'kritik 2 kat'); }
            if (o[0] === 'a' && o[1] === 'a' && o[3] === 1) roketAtisi++;
        }
    });
    ok(kritikVurus >= 1 && roketAtisi >= 1, `kritik ve tetik (${kritikVurus}, ${roketAtisi})`);

    // Hasar Tetikleyici: toplam Can+Kalkan'ın %10'u kadar hasar alınca vurana ateşler.
    const d = bosSistem();
    const ht = parcaEkle(d.k, 'hasarTetik', 4);
    yerlestir(d.k, { p: ht.id, x: 6, y: 2, r: 0 });   // Kalkan'ın yerine: yalnızca Roket'e değer
    d.g.yapi = yapiOf(d.k);
    ok(d.g.yapi.silahlar.find(s => s.tur === 'roket')!.tHasar === 1 && d.g.yapi.silahlar.find(s => s.tur === 'lazer')!.tHasar === 0, 'Hasar Tetikleyici yalnızca Roket\'te (Turuncu %100)');
    const vuran = koy(d.w, 'avci', d.g.x + 250, d.g.z);
    let tetik = 0;
    don(d.w, 25, () => { tetik += d.w.olaylar.filter(o => o[0] === 'a' && o[1] === 'a' && o[2] === vuran.id && o[3] === 1).length; });
    ok(tetik >= 1, `hasar alınca Roket kendiliğinden vurana (${tetik})`);

    // Otomatik Ateşleyici pasif düşmana ateş etmez; bize saldırana eder.
    const e = bosSistem();
    const ot = parcaEkle(e.k, 'otomatik', 0);
    yerlestir(e.k, { p: ot.id, x: 4, y: 0, r: 0 });
    e.g.yapi = yapiOf(e.k);
    const p1 = koy(e.w, 'suru', e.g.x + 250, e.g.z);
    let oto = 0;
    don(e.w, 3, () => { oto += e.w.olaylar.filter(o => o[0] === 'a' && o[1] === 'a').length; });
    ok(oto === 0 && p1.ofke === null, 'Otomatik Ateşleyici pasife ateş etmez');
    p1.ofke = 'a';
    don(e.w, 3, () => { oto += e.w.olaylar.filter(o => o[0] === 'a' && o[1] === 'a').length; });
    ok(oto >= 2, `Otomatik Ateşleyici bize saldırana ateşler (${oto})`);
}

// ---------------------------------------------------------------- Faz 3: şablon 3-enkaz & otomatik Boss Barı yok; uyuyan Landmark Boss + ganimet
{
    const w = sistemKur({ tohum: 5, seviye: 1, tur: 'savas' });
    const g = gemiEkle(w, 'a', 'A', yapiOf(donanimli()));
    g.olumsuz = true;
    ok(w.enkazlar.length === 0, 'şablon 3-enkaz kaldırıldı');
    w.bar = 1;
    don(w, 5);
    ok(w.faz === 'savas' && w.bossUyari < 0, 'Boss Barı otomatik boss tetiklemez');
    const lb = w.dusmanlar.find(d => d.tur === 'boss')!;
    ok(!!lb && lb.uyuyor === true, 'uyuyan Landmark Boss haritada bekler');
    // Yaklaşınca (<620 br) uyanır!
    g.x = lb.x + 300; g.z = lb.z;
    don(w, 0.2);
    ok(!lb.uyuyor && w.faz === 'boss', 'Landmark Boss yaklaşınca uyanır');

    // Boss ne düşürürse o (kart yok); bazen hiçbir şey.
    let dolu = 0, bos = 0;
    for (let t = 1; t <= 200; t++) {
        const b = sistemKur({ tohum: t, seviye: 1, tur: 'savas' });
        gemiEkle(b, 'a', 'A', yapiOf(donanimli()));
        bossuCagir(b);
        ok(b.faz === 'boss', 'bossuCagir uyuyan Landmark Boss\'u uyandırır');
        hepsiniOldur(b);
        ok(b.faz === 'savas', 'Landmark Boss ölünce bölgesel ekoloji sürer');
        if (b.dusenler.length) dolu++; else bos++;
        if (t === 1) {
            const top = b.krediler.reduce((n, k) => n + k.deger, 0);
            ok(top === D.BOSS.kredi && b.krediler.length === 24 && b.krediler.every(k => k.deger >= 2),
                `boss Kredi'si tam bölünür (${top} Kredi / ${b.krediler.length} parçacık)`);
        }
    }
    // Beklenen dolu (-%50 düşme oranı): 200 × 0.0625 ≈ 12.5.
    ok(dolu >= 3 && dolu <= 30 && bos >= 170, `boss bazen kutu bırakır, çoğu kez boş (${dolu} dolu / ${bos} boş)`);
}

// ---------------------------------------------------------------- galaksi (§5)
{
    const t0 = performance.now();
    const hepsi = galaksi();
    const ms = performance.now() - t0;
    ok(hepsi.length > 30_000 && hepsi.length < 33_500, `galaksi büyüklüğü ${hepsi.length}`);
    ok(new Set(hepsi.map(s => s.kod)).size === hepsi.length, 'her kod tek bir sistemin');
    const H = GK.HUCRE, R = GK.R, J = GK.SICRAMA, N = HUCRE_SAYISI;
    const hucre = (s: { x: number; z: number }) => [Math.floor((s.x + R) / H), Math.floor((s.z + R) / H)] as const;
    const [hx, hz] = hucre(HANLAR[5]);
    ok(hucreSistemleri(hx, hz).length > 0 && JSON.stringify(hucreSistemleri(hx, hz)) === JSON.stringify(hucreSistemleri(hx, hz)), 'aynı hücre hep aynı sistemleri verir');
    for (let i = 0; i < hepsi.length; i += 997) ok(JSON.stringify(sistemBul(hepsi[i].kod)) === JSON.stringify(hepsi[i]), `kod geri çözülür: ${hepsi[i].kod}`);
    for (const k of ['ZZ-99-1', 'XA-00-1', 'AA-00-999', 'AA-00-0', 'merhaba', '']) ok(sistemBul(k) === null, `geçersiz kod: "${k}"`);

    ok(HANLAR.length === 24 && HANLAR[0].ad === 'Otrar' && HANLAR[0].kod === 'Sultanhanı' && new Set(HANLAR.map(h => h.ad)).size === 24 && HANLAR[0].tehlike < 1.25 && HANLAR.every(h => h.tehlike >= HANLAR[0].tehlike),
        'yol Sultanhanı\'nda en kolaydan başlar');
    ok(sistemBul('Sultanhanı') === HANLAR[0], 'han adıyla bulunur');
    ok(HANLAR.every((h, i) => yolMesafesi(h.x, h.z) < 1 && (i + 4 >= HANLAR.length || HANLAR[i + 4].tehlike > h.tehlike)), 'hanlar yolun üstünde, içe doğru tehlike artar');
    const aralik = HANLAR.slice(1).map((h, i) => hipot(h.x - HANLAR[i].x, h.z - HANLAR[i].z));
    ok(Math.max(...aralik) > 1.4 * Math.min(...aralik), `hanlar dizi gibi eşit aralıklı değil (${Math.round(Math.min(...aralik))}-${Math.round(Math.max(...aralik))} ışık yılı)`);
    ok(HANLAR.filter(h => h.han!.dusmus).length === 6 && HANLAR[23].han!.dusmus && !HANLAR[17].han!.dusmus, 'içteki 6 han düşmüş');
    ok(tehlike(-HANLAR[5].x, -HANLAR[5].z) > HANLAR[5].tehlike + 1.5, 'aynı yarıçapta yabani kol yoldan çok daha tehlikeli');
    let enCok = 0, enAz = Infinity;
    for (let a = 0; a < 720; a++) {
        const t = a * Math.PI / 360, p = yogunluk(Math.cos(t) * 0.6 * R, Math.sin(t) * 0.6 * R);
        enCok = Math.max(enCok, p); enAz = Math.min(enAz, p);
    }
    ok(enCok > 5 * enAz, `kollar seçilir: r=0,6'da en yoğun/en seyrek ${(enCok / enAz).toFixed(1)}`);

    // Her handan sonrakine Standart Halka'nın sıçramalarıyla gidilebilir (açgözlü yürüyüş, 9×9 hücre komşuluk).
    const izgara = new Map<number, Sistem[]>();
    for (const s of hepsi) { const [cx, cz] = hucre(s), k = cx * N + cz; (izgara.get(k) ?? izgara.set(k, []).get(k)!).push(s); }
    const d3 = (a: Sistem, b: Sistem) => hipot(a.x - b.x, a.y - b.y, a.z - b.z);
    let sicrama = 0;
    for (let i = 0; i + 1 < HANLAR.length; i++) {
        let p = HANLAR[i];
        const q = HANLAR[i + 1];
        for (let n = 0; d3(p, q) > J && n < 40; n++) {
            const [cx, cz] = hucre(p);
            let en: Sistem | null = null;
            for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) for (const s of izgara.get((cx + a) * N + cz + b) ?? []) {
                if (d3(p, s) <= J && d3(s, q) < d3(en ?? p, q)) en = s;
            }
            if (!en) break;
            p = en;
            sicrama++;
        }
        ok(d3(p, q) <= J, `${HANLAR[i].ad} → ${q.ad} sıçrayarak gidilir`);
        sicrama++;
    }
    console.log(`galaksi: ${hepsi.length} sistem, ${ms.toFixed(0)} ms; Kervan Yolu ${sicrama} sıçrama (iki han arası ort. ${(sicrama / 23).toFixed(1)})`);
}

// ---------------------------------------------------------------- evren (G2): sıçrama, yanaşma, ölüm
{
    // Rota: en az sıçrama, her adım menzil içinde.
    const t0 = performance.now();
    const r1 = rota(HANLAR[0], HANLAR[1]);
    const r2 = rota(HANLAR[0], HANLAR[17]);
    const ms = performance.now() - t0;
    for (const [r, ad] of [[r1, 'Suyab'], [r2, 'Hatra']] as const) {
        ok(r && r[0] === HANLAR[0] && r[r.length - 1].ad.startsWith(ad), `rota Sultanhanı → ${ad} bulundu`);
        ok(r!.slice(1).every((s, i) => uzaklik(r![i], s) <= GK.SICRAMA), `rota adımları menzil içinde (${r!.length - 1} sıçrama)`);
    }
    ok(r2!.length - 1 >= Math.ceil(uzaklik(HANLAR[0], HANLAR[17]) / GK.SICRAMA), 'rota düz çizgiden kısa olamaz');
    ok(ms < 1500, `rota süresi ${ms.toFixed(0)} ms`);
    const yalniz = galaksi().find(s => !komsular(s).length)!;
    ok(rota(HANLAR[0], yalniz) === null, `komşusuz sisteme yol yok (${yalniz.kod})`);
    console.log(`rota: Sultanhanı → Ağzıkara ${r1!.length - 1}, → Hatun Han ${r2!.length - 1} sıçrama (${ms.toFixed(0)} ms, ilk çağrı dizini kurar)`);

    // Kayıt: son han saklanır; düşmüş ya da bilinmeyen han Sultanhanı'na döner.
    ok(yeniKayit().han === 'Sultanhanı' && kayitDuzelt({ ...yeniKayit(), han: undefined }).han === 'Sultanhanı', 'eski kayıt Sultanhanı\'nda başlar');
    ok(kayitDuzelt({ ...yeniKayit(), han: 'Alay Han' }).han === 'Alay Han' && kayitDuzelt({ ...yeniKayit(), han: 'Alara Han' }).han === 'Sultanhanı', 'düşmüş hana doğulmaz');

    const e = evrenKur(11);
    const kos = (sn: number, kosul?: () => boolean) => {
        for (let i = 0; i < sn * D.TICK_HZ; i++) {
            for (const su of Object.values(e.sistemler)) {
                su.olaylar.length = 0;
                for (const b of su.bolgeler.values()) b.dunya.olaylar.length = 0;
            }
            adimla(e, dt);
            if (kosul?.()) return;
        }
    };
    const p = giris(e, 'ali', 'Ali', () => deneyimli('Ali'));
    const suHan = e.sistemler['Sultanhanı'];
    const han = aktifBolge(suHan, p)!;
    ok(p.sistem === 'Sultanhanı' && p.hanIcinde && han?.han && suHan.gemiler.ali, 'yeni pilot Sultanhanı\'nda yanaşık başlar');
    ok(han.dunya.dusmanlar.length === 0 && han.dunya.istasyon && p.tuccar?.length === 3, 'handa istasyon ve tüccar var, yaratık yok');
    const komsu = komsular(HANLAR[0]).filter(s => !s.han).sort((a, b) => a.tehlike - b.tehlike)[0];
    ok(komsu && komsu.tehlike < 1.6, `Sultanhanı'nın yanında kolay bir sistem var (${komsu?.kod}, tehlike ${komsu?.tehlike.toFixed(2)})`);

    evrenNiyet(e, 'ali', { t: 'sicra', kod: HANLAR[3].kod });
    ok(!p.sicrama, 'menzil dışına sıçranmaz');
    evrenNiyet(e, 'ali', { t: 'sicra', kod: 'ZZ-99-9' });
    ok(!p.sicrama, 'olmayan sisteme sıçranmaz');
    evrenNiyet(e, 'ali', { t: 'sicra', kod: komsu.kod });
    ok(p.sicrama === komsu.kod && suHan.gemiler.ali.sarj === SICRAMA_HAZIRLIK, 'sıçrama hazırlığı başladı');
    evrenNiyet(e, 'ali', { t: 'sicra', kod: null });
    ok(!p.sicrama && suHan.gemiler.ali.sarj === 0, 'hazırlık kesilebilir');
    evrenNiyet(e, 'ali', { t: 'sicra', kod: komsu.kod });
    kos(SICRAMA_HAZIRLIK - 0.2);
    ok(p.yolda === 0 && suHan.gemiler.ali, 'hazırlık sürerken gemi yerinde');
    kos(0.3);
    ok(p.yolda > 0 && p.sistem === komsu.kod && !suHan.gemiler.ali, 'yolculukta gemi hiçbir sistemde değil');
    ok(!p.tuccar, 'handan ayrılınca istasyon kapanır');
    kos(SICRAMA_YOLU + 0.2);
    Object.assign(e.sistemler[komsu.kod].gemiler.ali, { x: e.sistemler[komsu.kod].sys.star.koronaR + 900, z: 0 }); kos(0.1);
    // Seçenek A: Hyperspace varışı hedef yıldızın önünde tek kesintisiz sistemde, korona balonu otomatik uyanır.
    const su1 = e.sistemler[komsu.kod];
    const g1 = su1?.gemiler.ali;
    const y1 = su1 ? aktifBolge(su1, p)! : null!;
    ok(p.yolda === 0 && !!g1 && !g1.olu && Math.hypot(g1.x, g1.z) > su1.sys.star.exR && !!y1 && !y1.han, 'Hyperspace varışı tek sistemde yıldız önünde + balon uyandı');
    ok(y1.dunya.seviye === tehlikeSeviyesi(komsu.tehlike) && y1.dunya.dusmanlar.length > 0, `tehlikeye göre düşman (seviye ${y1.dunya.seviye}, ${y1.dunya.dusmanlar.length} düşman)`);
    ok(tehlikeSeviyesi(1) === 1 && tehlikeSeviyesi(2) === 6 && tehlikeSeviyesi(5) === 21, 'tehlike eski Bölge tabanlarına denk');

    // Hazırlanırken ateş edilmez; saldırı kapanır.
    const d = koy(y1.dunya, 'suru', g1.x + 200, g1.z, 1e6);
    evrenNiyet(e, 'ali', { t: 'kilit', id: d.id });
    evrenNiyet(e, 'ali', { t: 'saldir', ac: true });
    ok(g1.saldiri, 'saldırı açık');
    const geri = komsular(komsu).find(s => s.kod === 'Sultanhanı')!;
    evrenNiyet(e, 'ali', { t: 'sicra', kod: geri.kod });
    ok(!g1.saldiri, 'hazırlık saldırıyı keser');
    let atis = 0;
    evrenNiyet(e, 'ali', { t: 'saldir', ac: true });
    evrenNiyet(e, 'ali', { t: 'beceri', i: 1 });
    atis += y1.dunya.olaylar.filter(o => o[0] === 'a' && o[1] === 'ali').length;
    for (let i = 0; i < 20; i++) { evrenAdim(e, dt); atis += y1.dunya.olaylar.filter(o => o[0] === 'a' && o[1] === 'ali').length; y1.dunya.olaylar.length = 0; }
    ok(atis === 0, 'hazırlanırken ateş edilmez');
    evrenNiyet(e, 'ali', { t: 'sicra', kod: null });

    // Yolda bulunan parça ve Kredi; ölünce hepsi kalır, çekme ücreti ödenir, son handa doğulur.
    const once = { kredi: p.kayit.kredi, parca: p.kayit.parcalar.length };
    evrenNiyet(e, 'ali', { t: 'god', k: 'parca', a: ['coklu', '1'] });
    y1.dunya.kazanc.kredi += 101;
    const kesilen = p.kayit.istatistik.kesilen;
    y1.dunya.kazanc.kesilen.ali = 3;
    kos(0.1);
    ok(p.kayit.parcalar.length === once.parca + 1 && p.kayit.kredi === once.kredi + 101, 'yolda parça ve Kredi bulundu');
    ok(p.kayit.istatistik.kesilen === kesilen + 3, 'kesilen düşman kayda işlenir');
    const coklu = p.kayit.parcalar[p.kayit.parcalar.length - 1], yapiOnce = p.yapi;
    evrenNiyet(e, 'ali', { t: 'yerlestir', p: coklu.id, x: 4, y: 0, r: 0 });
    ok(coklu.tur === 'coklu' && p.kayit.izgara.some(z => z.p === coklu.id) && p.yapi !== yapiOnce, 'niyetle parça yerleşir, yapı yenilenir');
    yakitAyarla(p.kayit, HALKALAR.kervan.kap);   // depo dolu: yanaşınca ikmal ücreti karışmasın
    evrenNiyet(e, 'ali', { t: 'god', k: 'kaybet' });
    kos(0.1);
    ok(g1.olu && p.olum > 0 && p.sistem === komsu.kod, 'gemi düştü, doğuş sayılıyor');
    kos(D.DOGUS_SURESI + 0.1);
    const hanG = e.sistemler['Sultanhanı'].gemiler.ali;
    ok(p.sistem === 'Sultanhanı' && p.hanIcinde && hanG && !hanG.olu && p.olum < 0, 'son handa doğdu');
    ok(p.kayit.parcalar.length === once.parca + 1 && p.kayit.kredi === once.kredi + 101 - cekmeBedeli(komsu, HANLAR[0]).kredi, `bulunan parça ve Kredi kalır, çekme ücreti alınır (${p.kayit.kredi - once.kredi})`);
    ok(p.kaydet, 'handa: kayıt yazılacak');

    // Yardımcı: Hyperspace sıçraması.
    const sic = (kod: string) => { evrenNiyet(e, 'ali', { t: 'sicra', kod }); kos(SICRAMA_HAZIRLIK + SICRAMA_YOLU + 0.3); };

    // Bulunanla han sistemine dönüp hana uçunca (otomatik yanaşma) ambar güvende.
    sic(komsu.kod);
    evrenNiyet(e, 'ali', { t: 'god', k: 'parca', a: ['zincir', '2'] });
    const parca = p.kayit.parcalar.length;
    p.kaydet = false;
    sic('Sultanhanı');
    ok(p.sistem === 'Sultanhanı' && !p.hanIcinde, 'han sistemine varılır (henüz yanaşık değil)');
    // Hanın güvenli alanına yavaşça gir → otomatik yanaşma!
    const suS2 = e.sistemler['Sultanhanı'];
    suS2.gemiler.ali.x = suS2.sys.hanPos!.x + 400;
    suS2.gemiler.ali.z = suS2.sys.hanPos!.z;
    suS2.gemiler.ali.hiz = 150;
    kos(0.2);
    ok(p.hanIcinde && p.kaydet && p.kayit.parcalar.length === parca && p.kayit.han === 'Sultanhanı', 'hanın güvenli alanına girince otomatik yanaşır');

    // Uzaydayken çıkış: pilot bellekte kalır, sistem kapanır, dönünce aynı sistemde sürer.
    sic(komsu.kod);
    const sisNo = e.sistemler[komsu.kod].sistemNo;
    cikis(e, 'ali');
    ok(e.pilotlar.ali && !p.cevrimici && !e.sistemler[komsu.kod].gemiler.ali && p.gemi !== null, 'uzaydayken çıkışta gemi saklanır');
    kos(YER_OMRU + 1);
    ok(!e.sistemler[komsu.kod], 'boşalan sistem kapandı');
    ok(!e.sistemler['Sultanhanı'], 'boş han sistemi de kapandı');
    giris(e, 'ali', 'Ali', () => { throw new Error('bellekteki pilot diskten okunmaz'); });
    ok(p.cevrimici && e.sistemler[komsu.kod]?.sistemNo !== sisNo && !!e.sistemler[komsu.kod].gemiler.ali, 'dönünce aynı sistem, aynı yerde');

    // Yoldayken çıkış: hemen varır.
    evrenNiyet(e, 'ali', { t: 'sicra', kod: 'Sultanhanı' });
    kos(SICRAMA_HAZIRLIK + 0.2);
    ok(p.yolda > 0, 'yolda');
    cikis(e, 'ali');
    ok(p.yolda === 0 && p.sistem === 'Sultanhanı' && p.gemi !== null, 'yoldayken çıkan hedef yıldız önüne varır');

    // İki pilot: aynı sistemde ikisi de aynı odada; Kredi yalnızca aynı balondakilere.
    const e2: Evren = evrenKur(5);
    const a = giris(e2, 'a', 'A', () => deneyimli('A'));
    const b = giris(e2, 'b', 'B', () => deneyimli('B'));
    ok(Object.keys(e2.sistemler['Sultanhanı'].gemiler).length === 2, 'aynı sistemdeki iki pilot aynı odada');
    evrenNiyet(e2, 'a', { t: 'sicra', kod: komsu.kod });
    for (let i = 0; i < (SICRAMA_HAZIRLIK + SICRAMA_YOLU + 0.3) * D.TICK_HZ; i++) adimla(e2, dt);
    const kb = b.kayit.kredi, ka = a.kayit.kredi;
    const ba = aktifBolge(e2.sistemler[komsu.kod], a)!;
    ba.dunya.kazanc.kredi += 40;
    evrenAdim(e2, dt);
    ok(a.kayit.kredi === ka + 40 && b.kayit.kredi === kb, 'Kredi yalnızca aynı balondakilere');

    // Parti: lider hazırlanınca aynı sistemdeki üyeler birlikte hazırlanır ve aynı tek sistemde birlikte varır!
    const e3: Evren = evrenKur(7);
    const l = giris(e3, 'l', 'Lider', () => deneyimli('Lider'));
    const f = giris(e3, 'f', 'Üye1', () => deneyimli('Üye1'));
    const z = giris(e3, 'z', 'Üye2', () => deneyimli('Üye2'));
    evrenNiyet(e3, 'l', { t: 'parti', is: 'davet', id: 'f' }); evrenNiyet(e3, 'f', { t: 'parti', is: 'davet', id: 'l' });
    evrenNiyet(e3, 'l', { t: 'parti', is: 'davet', id: 'z' }); evrenNiyet(e3, 'z', { t: 'parti', is: 'davet', id: 'l' });
    evrenNiyet(e3, 'l', { t: 'sicra', kod: komsu.kod });
    ok(f.sicrama === komsu.kod && z.sicrama === komsu.kod, 'parti üyeleri liderle hazırlanır');
    evrenNiyet(e3, 'l', { t: 'sicra', kod: null });
    ok(!f.sicrama && !z.sicrama && e3.sistemler['Sultanhanı'].gemiler.f.sarj === 0, 'lider keserse üyeler de keser');
    evrenNiyet(e3, 'l', { t: 'sicra', kod: komsu.kod });
    for (let i = 0; i < (SICRAMA_HAZIRLIK + SICRAMA_YOLU + 0.3) * D.TICK_HZ; i++) adimla(e3, dt);
    const suk = e3.sistemler[komsu.kod];
    ok(suk && ['l', 'f', 'z'].every(id => !!suk.gemiler[id]), 'üçü birlikte hedef sistemde aynı tek uzaya vardı');
    const pl = pilotListesi(e3);
    ok(pl.length === 3 && pl.every(r => sistemKodu(r[2]) === komsu.kod && r[3] === 0) && pl.find(r => r[0] === 'z')?.[4] === l.parti, 'pilot listesi: kim nerede, hangi partide');
    cikis(e3, 'l');
    ok(f.lider && pilotListesi(e3).length === 2, 'lider kopunca liderlik sıradakine geçer, kopan çevrimiçi listeden düşer');
}

// ---------------------------------------------------------------- Seçenek A: Tek Kesintisiz Yıldız Sistemi, Kütleçekim, Balon Streaming, Göreli Sürü
{
    ok(SISTEM_YARICAPI === 260_000, 'dev tek-harita sistem yarıçapı 260.000');
    const komsu = komsular(HANLAR[0]).filter(s => !s.han).sort((a, b) => a.tehlike - b.tehlike)[0];
    const sysA = generateSystem(komsu.tohum, komsu.yildiz, false);
    const sysB = generateSystem(komsu.tohum, komsu.yildiz, false);
    ok(sysA.planets.length >= 3 && sysA.planets.length <= 6 && sysA.belts.length >= 1, `sistem: ${sysA.planets.length} gezegen, ${sysA.moons.length} ay, ${sysA.belts.length} kuşak`);
    sistemKonumlari(sysA, 120);
    sistemKonumlari(sysB, 120);
    ok(JSON.stringify(sysA.planets.map(p => p.pos)) === JSON.stringify(sysB.planets.map(p => p.pos)), 'yörünge konumları deterministik');

    // Gezegenler gerçekten uzak (en az 20.000 br), aylar gezegenlerin hemen yanında (7.000..18.000 br).
    const pDist = Math.hypot(sysA.planets[1].pos.x - sysA.planets[0].pos.x, sysA.planets[1].pos.z - sysA.planets[0].pos.z);
    ok(pDist > 18_000, `gezegenler arası gerçek mesafe (${Math.round(pDist)} br)`);
    if (sysA.moons.length > 0) {
        const m0 = sysA.moons[0];
        const mp = sysA.planets.find(p => p.id === m0.parentId)!;
        const mDist = Math.hypot(m0.pos.x - mp.pos.x, m0.pos.z - mp.pos.z);
        ok(mDist >= 6_000 && mDist <= 20_000, `ay gezegenin yakınında görünür (${Math.round(mDist)} br)`);
    }

    const yh = sistemYerleri(HANLAR[0]), ys = sistemYerleri(komsu);
    ok(yh[0].tur === 'han' && yh[0].kod === 'Sultanhanı' && yh.some(y => y.kod === 'Sultanhanı/yildiz' && y.tur === 'yildiz'), 'hanlı sistemde han + yıldız korona var');
    ok(ys[0].tur === 'yildiz' && ys[0].kod === komsu.kod && ys.some(y => y.tur === 'kusak'), 'hansız sistemde yıldız + gezegen + kuşak');
    ok(yerCoz(`${komsu.kod}/1`)?.yer.tur === 'gezegen' && yerCoz(`${komsu.kod}/b1`)?.yer.tur === 'kusak'
        && !yerCoz(`${komsu.kod}/0`) && !yerCoz('__proto__') && !yerCoz(null), 'yerCoz ay/kuşak/geçersiz doğrular');
    ok(sistemBul(`${komsu.kod}/2`)?.kod === komsu.kod && sistemKodu(`${komsu.kod}/2`) === komsu.kod, 'yer kodundan sistem bulunur');
    ok(kayitDuzelt({ ...yeniKayit(), han: 'Sultanhanı/1' }).han === 'Sultanhanı', 'gezegen yeri doğuş yeri olamaz');

    // Yakıt (Öz): sert sınırlar; Öz yalnız yıldızlar arası sıçramada harcanır, sistem içi Hızlı Uçuş 0 yakar.
    ok(GK.YAKIT_DOLUM === 0.06 && GK.YAKIT_SEZME === 20 && GK.YAKIT_FIYAT === 1.5, 'sert Öz sabitleri');
    ok(yakitBedeli(1) === 2 && yakitBedeli(100) === 2 && yakitBedeli(1000) === 15, 'yakıt bedeli: 1,5/100 ly, min 2');

    // Uçuş ağırlığı: gemi hıza yavaşça çıkar, varışta aşmaz, iki adım boyunda aynı yerde durur.
    const SAKIN: UcusOrtam = { scHiz: 1, direnc: 0, kavga: false, hedef: null, bak: null };
    const ucur = (adimSn: number) => {
        const g = { x: 140_000, z: 140_000, vx: 0, vz: 0, yon: 0, hedef: { x: 140_600, z: 140_000 } as { x: number; z: number } | null, hiz: 0, scGaz: 0, scYon: 0, cekim: 0, olu: false, hizCarpani: 1, seyir: 0 as const, surus: null, yapi: { hiz: 181, ivme: 6, donus: 8 } };
        let enX = 0, t85 = -1, t = 0;
        for (; t < 12 && g.hedef; t += adimSn) { ucusAdimi([], g, adimSn, SAKIN); enX = Math.max(enX, g.x); if (t85 < 0 && g.hiz >= 181 * 0.85) t85 = t; }
        return { x: g.x, enX, t85 };
    };
    const u20 = ucur(1 / 20), u144 = ucur(1 / 144);
    ok(u20.t85 > 0.15 && u20.t85 < 0.45, `gemi hıza birden değil ~0,3 sn'de çıkar (${u20.t85.toFixed(2)})`);
    ok(u20.enX <= 140_600.5 && u144.enX <= 140_600.5, 'varışta hedefi aşmaz');
    ok(u20.x === 140_600 && u144.x === 140_600, 'sunucu (20 Hz) ve istemci (144 Hz) aynı noktada durur');
    const cp = { x: 140_000, z: 140_000, vx: 181, vz: 0, yon: 0, hedef: null, hiz: 0, scGaz: 0, scYon: 0, cekim: 0, olu: false, hizCarpani: 1, seyir: 0 as const, surus: null, yapi: { hiz: 181 } };
    ucusAdimi([], cp, 1, SAKIN);
    ok(cp.x === 140_000, 'hızı dışarıdan sıfırlanan gemi (çapa, sıçrama, ölüm) kaymaz');
    {
        // Bağlayıcı'nın yavaşlatması gerçek uçuş yolunda da işler; anlık tavan hız istemciye gider
        const e = evrenKur(5), p = giris(e, 'bg', 'BG', () => deneyimli('BG')), g = e.sistemler[p.sistem].gemiler.bg;
        const yol = (bagli: number) => {
            g.x = g.z = 120_000; g.hiz = 0; g.hedef = { x: 123_000, z: 120_000 };
            for (let i = 0; i < 40; i++) { g.bagliT = bagli; evrenAdim(e, dt); }
            return g.x - 120_000;
        };
        const serbest = yol(0), bagli = yol(0.35);
        ok(Math.abs(bagli / serbest - 0.55) < 0.04, `Bağlayıcı gemiyi ×0,55 yavaşlatır (${(bagli / serbest).toFixed(2)})`);
        ok(Math.abs(g.anlikHiz - g.yapi.hiz * 0.55) < 1 && sistemGemileri(e.sistemler[p.sistem])[0].hz === Math.round(g.anlikHiz), 'istemci tahmini geçici çarpanları da bilir');
    }

    // Göreli ikili sürü paketi: 210.000 koordinatında Int16 taşması yok, < 2 br hassasiyet!
    {
        const wUzak = sistemKur({ tohum: 55, seviye: 2, tur: 'savas', merkezX: 210_000, merkezZ: -175_000, yariCap: 4800 });
        const gU = gemiEkle(wUzak, 'u', 'U', yapiOf(donanimli('U')));
        const dU = koy(wUzak, 'suru', gU.x + 412, gU.z - 635, 500);
        const buf = suruKodla(wUzak);
        const coz = suruCoz(buf.buffer as ArrayBuffer)!;
        const idx = Array.from(coz.id).indexOf(dU.id);
        ok(idx >= 0 && Math.abs(coz.x[idx] - dU.x) < 2 && Math.abs(coz.z[idx] - dU.z) < 2, 'göreli ikili sürü 210.000 koordinatında taşmadan 1 br hassasiyetle çözülür');
    }

    // Kesintisiz uçuş + balon uyandır/uyut + Öz tüketimi + silah kilidi + Kendini İmha + korona + hikâye.
    const e = evrenKur(21);
    const kos = (sn: number) => {
        for (let i = 0; i < sn * D.TICK_HZ; i++) {
            for (const su of Object.values(e.sistemler)) {
                su.olaylar.length = 0;
                for (const b of su.bolgeler.values()) b.dunya.olaylar.length = 0;
            }
            adimla(e, dt);
        }
    };
    const p = giris(e, 'ali', 'Ali', () => deneyimli('Ali'));
    const suH = e.sistemler['Sultanhanı'];
    const gAli = suH.gemiler.ali;

    // Sistem içi Hyperspace yok.
    evrenNiyet(e, 'ali', { t: 'sicra', kod: 'Sultanhanı/1' });
    ok(!p.sicrama, 'sistem içi sıçrama yok — kesintisiz Shift/Supercruise kullanılır');

    // İstasyonun dibinde de Shift karşılık verir; dışarı çıkınca hızlanır, Öz yanmaz.
    const yk0 = p.kayit.yakit;
    const hanX = suH.sys.hanPos!.x, hanZ = suH.sys.hanPos!.z;
    gAli.scYon = gAli.yon = Math.atan2(hanX, hanZ);
    evrenNiyet(e, 'ali', { t: 'gaz', itki: true });
    kos(0.5);
    ok(gAli.hiz > gAli.anlikHiz * 1.5, `istasyonun dibinde de Shift hızlandırır (${Math.round(gAli.hiz)})`);
    darbe(e, suH, p);
    kos(8);
    ok(!p.hanIcinde, 'handan düz uçuşla çıkılır');
    ok(gAli.hiz > SC.FTL_ESIK && p.kayit.yakit === yk0 && gAli.imza > 70, `kesintisiz FTL Öz yakmaz: hız ${Math.round(gAli.hiz)}, Öz ${yk0.toFixed(1)}→${p.kayit.yakit.toFixed(1)}, imza ${gAli.imza}`);
    // Öz 0 iken de Hızlı Uçuş açılır ve sürer (Öz yalnız yıldızlar arası sıçramada harcanır).
    yakitAyarla(p.kayit, 0);
    evrenNiyet(e, 'ali', { t: 'gaz', itki: true });
    evrenAdim(e, dt);
    ok(gAli.scGaz === 1 && p.kayit.yakit === 0, 'Öz 0 iken de Hızlı Uçuş açılır ve kesilmez');
    yakitAyarla(p.kayit, yk0);

    // FTL'deyken silah ateşlenmez; Shift bırakılınca normale iner.
    evrenNiyet(e, 'ali', { t: 'gaz', itki: false });
    kos(2.5);
    ok(gAli.hiz <= SC.FTL_ESIK, `bırakınca normale iner (${Math.round(gAli.hiz)})`);

    // 2. gezegenin yakınına uç → 2. gezegen balonu tembel olarak uyanır, düşmanları oluşur; uzaklaşınca uyur!
    const p2 = suH.sys.planets[1];
    gAli.x = p2.pos.x + 1500; gAli.z = p2.pos.z; gAli.hiz = 0; gAli.scGaz = 0;
    kos(0.2);
    const b2 = suH.bolgeler.get('Sultanhanı/2');
    ok(!!b2 && !!b2.dunya.gemiler.ali && b2.dunya.dusmanlar.length > 0, '2. gezegene varınca balon tembel olarak uyanır');

    // Kendini İmha ile son handa doğuş.
    evrenNiyet(e, 'ali', { t: 'imha' });
    kos(D.DOGUS_SURESI + 0.2);
    ok(p.sistem === 'Sultanhanı' && p.hanIcinde, 'Kendini İmha ile son handa doğuş');

    // Han Kıyısı Av Sahası: handan çıkınca ≤ 20 sn içinde kavga; düşman han güvenli alanına girmez.
    {
        const ea = evrenKur(23);
        const pa = giris(ea, 'av', 'Av', () => deneyimli('Av'));
        const suA = ea.sistemler['Sultanhanı'];
        const avP = hanAvPoi(suA)!;
        const hanaUzak = (x: number, z: number) => hipot(x - suA.sys.hanPos!.x, z - suA.sys.hanPos!.z);
        evrenAdim(ea, dt);
        const avB = suA.bolgeler.get(avP.kod)!;
        const canli = () => avB.dunya.dusmanlar.filter(d => !d.olu);
        ok(pa.hanIcinde && !!avB && avB.dunya.faz === 'savas' && avP.kutleR === 0
            && canli().filter(d => hanaUzak(d.x, d.z) <= 6_500).length >= 2,
            'Sultanhanı: han çıkışının hemen dışında av sahası ve düşman grupları');
        // Normal hızla av sahasına uç.
        const gA = suA.gemiler.av;
        evrenNiyet(ea, 'av', { t: 'git', x: avP.x, z: avP.z });
        const radarda = () => aktifBolge(suA, pa) === avB && canli().some(d => hipot(d.x - gA.x, d.z - gA.z) <= D.RADAR);
        let sn = 0;
        for (; sn < 20 && !(radarda() && !pa.hanIcinde); sn += dt) evrenAdim(ea, dt);
        ok(radarda() && !pa.hanIcinde, `handan çıkınca ${sn.toFixed(1)} sn içinde av sahası düşmanları radarda`);
        for (let i = 0; i < 10 * D.TICK_HZ; i++) evrenAdim(ea, dt);
        ok(canli().every(d => hanaUzak(d.x, d.z) > SC.HAN_CIKIS_R), 'av sahası düşmanları han güvenli alanına girmez');
    }

    // Başka sisteme Hyperspace → yıldız koronasında 0,06/sn aşırı yavaş dolum + düşman kesiminden Öz damlası.
    p.kayit.yakit = GK.DEPO;
    const bedel = yakitBedeli(uzaklik(HANLAR[0], komsu));
    evrenNiyet(e, 'ali', { t: 'sicra', kod: komsu.kod });
    kos(SICRAMA_HAZIRLIK + SICRAMA_YOLU + 0.3);
    const suK = e.sistemler[komsu.kod];
    const gK = suK.gemiler.ali;
    ok(p.sistem === komsu.kod && p.kayit.yakit <= GK.DEPO - bedel, `Hyperspace ${bedel} Öz harcadı`);
    // Yıldız koronasının içine çek → 0,06/sn yavaş dolum
    gK.x = suK.sys.star.exR + 300; gK.z = 0; gK.hiz = 0; gK.olumsuz = true;
    const y0 = p.kayit.yakit;
    kos(2);
    ok(Math.abs(p.kayit.yakit - (y0 + 2 * GK.YAKIT_DOLUM)) < 0.02, 'yıldız koronasında 0,06/sn yavaş Öz dolumu');
    // Düşman kesiminden küçük Öz damlası
    const bStar = aktifBolge(suK, p)!;
    const hedefOz = koy(bStar.dunya, 'suru', gK.x + 120, gK.z, 10);
    const yBeforeKill = p.kayit.yakit;
    evrenNiyet(e, 'ali', { t: 'kilit', id: hedefOz.id });
    evrenNiyet(e, 'ali', { t: 'saldir', ac: true });
    kos(0.6);
    ok(p.kayit.yakit >= yBeforeKill + D.OZ_GEZGIN * 0.8, 'kesilen düşman küçük Öz damlası verir');

    // Hikâye (H3-H4): 1. perde hikâye yeri tek sistem haritasında canlı POI balonu olarak açılır.
    ok(Object.keys(HIKAYE_YERLERI).every(k => yerCoz(k)?.yer.tur === 'hikaye' && sistemKodu(k) === HIKAYE_YERLERI[k].sistem)
        && ADIMLAR.every(a => a.t === 'sec' || a.t === 'yak' || a.t === 'obj' ? !!sistemBul(a.yer.split('/')[0]) : ['yen', 'dayan', 'topla', 'kac'].includes(a.t) || a.yer.includes('/') ? !!hikayeYeri(a.yer) : a.t === 'yanas' || a.t === 'varis' ? acikHan(sistemBul(a.yer)) && sistemBul(a.yer)!.kod === a.yer : a.t === 'ders' ? ['kamera', 'izgara', 'hiz_bari', 'damar', 'ikinci_silah'].includes(a.yer) : ['', 'kervan', 'kusak', 'cekirdek'].includes(a.yer))
        && ADIMLAR[ADIMLAR.length - 1].t === 'son', 'hikâye tablosu tutarlı');
    {
        const eh = evrenKur(33);
        const kosH = (sn: number) => {
            for (let i = 0; i < sn * D.TICK_HZ; i++) {
                for (const su of Object.values(eh.sistemler)) {
                    su.olaylar.length = 0;
                    for (const b of su.bolgeler.values()) b.dunya.olaylar.length = 0;
                }
                evrenAdim(eh, dt);
            }
        };
        const h = giris(eh, 'h', 'H', () => ({ ...deneyimli('H'), hikaye: adimNo('yagma') }));
        const f = giris(eh, 'f', 'F', () => ({ ...deneyimli('F'), hikaye: adimNo('muhur') }));
        evrenNiyet(eh, 'h', { t: 'parti', is: 'davet', id: 'f' });
        evrenNiyet(eh, 'f', { t: 'parti', is: 'davet', id: 'h' });
        ok(h.parti !== null && f.parti === h.parti, 'ikisi aynı partide');
        const suS = eh.sistemler['Sultanhanı'];
        const hPoi = odaPoiListesi(suS, 'Sultanhanı/yagma').find(q => q.kod === 'Sultanhanı/yagma')!;
        ok(!!hPoi && hPoi.tur === 'hikaye', 'hikâye sinyali tek sistem POI listesinde görünür');
        // H ve F doğrudan hikâye sinyaline uçar → aynı tek sistemde hikâye balonu uyanır!
        suS.gemiler.h.x = hPoi.x + 200; suS.gemiler.h.z = hPoi.z;
        suS.gemiler.f.x = hPoi.x - 200; suS.gemiler.f.z = hPoi.z;
        kosH(0.2);
        const yh = suS.bolgeler.get('Sultanhanı/yagma')!;
        ok(!!yh && yh.tanim.tur === 'hikaye' && yh.dunya.bossAd === 'Namtar' && !!yh.dunya.gemiler.h && !!yh.dunya.gemiler.f, 'hikâye balonu tek sistemde uyanır');
        const pkt = sistemDurumPaketi(suS, sistemGemileri(suS), h, galaksiDurumu(eh, h), false);
        ok(pkt.w.yer === 'Sultanhanı/yagma' && pkt.w.ba === 'Namtar' && pkt.poi.length >= 4, 'birleşik DurumPaketi doğru kodlanır');
        suS.gemiler.h.olumsuz = suS.gemiler.f.olumsuz = true;
        bossuCagir(yh.dunya);
        for (let i = 0; i < 5 * D.TICK_HZ && yh.dunya.faz !== 'boss'; i++) evrenAdim(eh, dt);
        hepsiniOldur(yh.dunya);
        yh.dunya.dusenler.length = 0;   // düşenler toplandı
        kosH(0.1);
        ok(h.kayit.hikaye === adimNo('sonmus') && f.kayit.hikaye === adimNo('muhur'), 'boss yenilince adım geçer, yalnız o adımdakine');
        evrenNiyet(eh, 'h', { t: 'god', k: 'kaybet' });
        kosH(0.1); evrenNiyet(eh, 'h', { t: 'vazgec' }); kosH(0.2);   // arkadaşı yanında: beklemeden hana
        ok(h.sistem === 'Sultanhanı' && h.hanIcinde && h.kayit.hikaye === adimNo('muhur'), 'ölünce hikâye adımı geri gitmez');
        evrenNiyet(eh, 'f', { t: 'god', k: 'sifirla' });
        ok(f.sistem === BASLANGIC && !f.hanIcinde && f.kayit.kredi === 0 && f.kayit.hikaye === 0, 'kayıt sıfırla: yeni pilot açılışta uyanır');
        const s = giris(eh, 's', 'S', () => ({ ...deneyimli('S'), han: 'Alay Han', hikaye: adimNo('yuk') }));
        ok(s.sistem === 'Alay Han' && s.kayit.hikaye === adimNo('sir') && s.kayit.seviye - 1 + s.kayit.tecrube > 0, "1. perde Alay Han'da biter, adımlar tecrübe verir");
    }

    // 8 aktif tek-harita sistem + Supercruise performans bütçesi (< 10 ms/tick)
    {
        kaptanlariHazirla();
        const ep = evrenKur(99);
        for (let i = 0; i < 8; i++) {
            const pId = `p${i}`;
            giris(ep, pId, `P${i}`, () => ({ ...deneyimli(`P${i}`), han: HANLAR[i].kod }));
            const suP = ep.sistemler[HANLAR[i].kod];
            const gp = suP.gemiler[pId];
            if (gp && suP.sys.hanPos) {
                const a = Math.atan2(suP.sys.hanPos.x, suP.sys.hanPos.z);
                gp.x = suP.sys.hanPos.x + Math.sin(a) * (SC.HAN_YANAS_R + 800);
                gp.z = suP.sys.hanPos.z + Math.cos(a) * (SC.HAN_YANAS_R + 800);
            }
            evrenNiyet(ep, pId, { t: 'gaz', itki: true });
        }
        const t0 = performance.now();
        for (let i = 0; i < 100; i++) evrenAdim(ep, dt);
        const ortMs = (performance.now() - t0) / 100;
        console.log(`8 sistem tek-harita SC: tick ort ${ortMs.toFixed(2)} ms (bütçe 10 ms)`);
        ok(ortMs < 10 * SURE, `8 sistem SC tick bütçesi (${ortMs.toFixed(2)} ms)`);
    }
    // Aynı bütçe, hepsi kuşakta: her balonda damar, muhafız ve dört ekli düşman
    {
        const ep = evrenKur(98), yerler: { x: number; z: number }[] = [];
        for (let i = 0; i < 8; i++) {
            giris(ep, `k${i}`, `K${i}`, () => ({ ...deneyimli(`K${i}`), han: HANLAR[i].kod }));
            const s = ep.sistemler[HANLAR[i].kod];
            yerler.push(odaPoiListesi(s).find(q => q.tur === 'kusak')!);
            Object.assign(s.gemiler[`k${i}`], { x: yerler[i].x, z: yerler[i].z, hiz: 0, olumsuz: true });
        }
        for (let t = 0; t < 4; t++) evrenAdim(ep, dt);
        for (let i = 0; i < 8; i++) for (let n = 0; n < 4; n++) evrenNiyet(ep, `k${i}`, { t: 'god', k: 'ek', a: [EK_SIRA[(i + n) % 10], EK_SIRA[(i + n + 5) % 10]] });
        const t0 = performance.now();
        for (let t = 0; t < 200; t++) evrenAdim(ep, dt);
        const ort = (performance.now() - t0) / 200;
        console.log(`8 kuşak, damar ve ekli düşman: tick ort ${ort.toFixed(2)} ms (bütçe 10 ms)`);
        ok(ort < 10 * SURE && Object.values(ep.sistemler).filter(s => [...s.bolgeler.values()].some(b => b.dunya.damarlar.length)).length === 8, `kuşakta tick bütçesi (${ort.toFixed(2)} ms)`);
    }

    // Ganimet: yolda zenginlik 0, yoldan uzakta 1.
    const uzak = galaksi().find(s => yolMesafesi(s.x, s.z) > GK.YOL_UZAK)!;
    ok(zenginlik(HANLAR[0]) === 0 && zenginlik(uzak) === 1 && zenginlik(komsu) < 0.5, `ganimet zenginliği yolda 0, yoldan uzakta 1`);
}

// ---------------------------------------------------------------- performans: 500 düşman
{
    const w = sistemKur({ tohum: 9, seviye: 5, tur: 'savas' });
    const k = yeniKayit();
    const ekle = (tur: TurId, x: number, y: number) => { const p = parcaEkle(k, tur, 3); yerlestir(k, { p: p.id, x, y, r: 0 }); };
    ekle('coklu', 3, 1);
    ekle('patlama', 1, 1);
    ekle('otomatik', 1, 2);
    const g = gemiEkle(w, 'a', 'A', yapiOf(k));
    g.olumsuz = true;
    suruYagdir(w, g, 500);
    let enKotu = 0, toplam = 0, bayt = 0;
    const N = 200;
    for (let i = 0; i < N; i++) {
        if (w.dusmanlar.length < 450) suruYagdir(w, g, 500 - w.dusmanlar.length);
        w.olaylar.length = 0;
        const t0 = performance.now();
        adim(w, dt);
        const ms = performance.now() - t0;
        toplam += ms;
        enKotu = Math.max(enKotu, ms);
        bayt += suruKodla(w).byteLength / 2;   // 10 Hz
    }
    console.log(`500 düşman: tick ort ${(toplam / N).toFixed(2)} ms, en kötü ${enKotu.toFixed(2)} ms (bütçe 50 ms)`);
    console.log(`ağ: küçük düşman ${(bayt / N * D.TICK_HZ / 1024).toFixed(1)} KB/s (göreli Int16)`);
    ok(toplam / N < 15 * SURE, 'tick bütçesi');
}

// ---------------------------------------------------------------- Faz 2: 4 Biyom + 6 Objektif + Lanetli Destekler
{
    // 1) Kayalık biyom: siper kayası ateşi keser, plazma asteroiti patlayınca düşmanlara AoE vurur ve Öz bırakır.
    const wk = sistemKur({ tohum: 41, seviye: 2, tur: 'savas', biyom: 'kayalik' });
    const gk = gemiEkle(wk, 'p', 'P', yapiOf(donanimli('P')));
    ok(wk.biyom.tur === 'kayalik' && wk.biyom.kayalar.length === 10, 'kayalık biyomda 7 siper + 3 plazma kayası');
    const siper = wk.biyom.kayalar.find(x => !x.plazma)!;
    ok(isikKesildiMi(wk.biyom, siper.x - 200, siper.z, siper.x + 200, siper.z) === siper, 'siper kayası atış hattını keser');
    const plazma = wk.biyom.kayalar.find(x => x.plazma)!;
    plazma.can = 100;
    const dus = objDusmanDogur(wk, 'suru', plazma.x + 120, plazma.z, gk.id);
    gk.x = plazma.x - 200; gk.z = plazma.z;
    kilitle(wk, gk, dus.id);
    saldir(wk, gk, true);
    for (let i = 0; i < 6; i++) adim(wk, dt);
    ok(plazma.olu && (wk.kazanc.oz[gk.id] ?? 0) > 0, 'plazma asteroiti patlar ve Öz bırakır');

    // 2) İyon biyomu: bulut içinde gizlilik, kalkan yenileme durması ve öfke kırılması.
    const wi = sistemKur({ tohum: 42, seviye: 2, tur: 'savas', biyom: 'iyon' });
    const gi = gemiEkle(wi, 'p', 'P', yapiOf(donanimli('P')));
    const bulut = wi.biyom.bulutlar[0];
    gi.x = bulut.x; gi.z = bulut.z;
    const av = objDusmanDogur(wi, 'avci', bulut.x + 420, bulut.z, gi.id);
    adim(wi, dt);
    ok(iyonIcindeMi(wi.biyom, gi.x, gi.z) && gi.gizli && av.ofke === null, 'iyon bulutu gizlilik verir ve düşman kilidini kırar');

    // 3) Korona biyomu: güneş patlaması kapalı (D.GUNES_PATLAMASI). Açılırsa gölge konisi korur, açıkta ısı artar.
    const wc = sistemKur({ tohum: 43, seviye: 2, tur: 'savas', biyom: 'korona' });
    const gc = gemiEkle(wc, 'p', 'P', yapiOf(donanimli('P')));
    gc.olumsuz = true;
    let patladi = false;
    for (let i = 0; i < 25 * D.TICK_HZ; i++) { adim(wc, dt); patladi ||= wc.biyom.parlamaFaz !== 'sakin' || gc.isi > 0; }
    ok(!patladi, 'güneş patlaması kapalı: uyarı da ısı da yok');
    wc.biyom.parlamaFaz = 'aktif';
    wc.biyom.parlamaAci = 0;
    const k0 = wc.biyom.kayalar[0];
    ok(golgedeMi([{ x: k0.x, z: k0.z, r: k0.r }], k0.x + 250, k0.z, 0), 'kaya arkası güneş patlamasında gölge konisi sağlar');
    gc.x = k0.x - 350; gc.z = k0.z + 500;
    adim(wc, 0.5);
    ok(gc.isi > 10, 'güneş patlamasında açıkta kalan gemi ısınır');

    // 4) Nötron biyomu: dış jet kenarında 2.5 sn sağ çıkma → 2× Hyperspace menzili (superSarj = 1).
    const wn = sistemKur({ tohum: 44, seviye: 2, tur: 'savas', biyom: 'notron' });
    const gn = gemiEkle(wn, 'p', 'P', yapiOf(donanimli('P')));
    gn.olumsuz = true;
    for (let i = 0; i < 65; i++) {
        const a = wn.biyom.jetAci + 0.16;
        gn.x = wn.merkezX + Math.cos(a) * 800;
        gn.z = wn.merkezZ + Math.sin(a) * 800;
        adim(wn, dt);
    }
    ok(gn.superSarj === 1, 'nötron jeti kenarında 2.5 sn kalınca 2× Hyperspace aşırı yüklemesi açılır');

    // 5) Lanetli Destekler (Kanlı Güç, Aşırı İvme, Çöküş Kırığı)
    const kl = yeniKayit('L');
    const kg = parcaEkle(kl, 'kanliGuc', 2);
    const ai = parcaEkle(kl, 'asiriIvme', 2);
    const ck = parcaEkle(kl, 'cokusKirigi', 2);
    yerlestir(kl, { p: kg.id, x: 5, y: 1, r: 0 });
    yerlestir(kl, { p: ai.id, x: 4, y: 3, r: 0 });
    yerlestir(kl, { p: ck.id, x: 4, y: 4, r: 0 });
    const yl = yapiOf(kl);
    const lz = yl.silahlar.find(s => s.tur === 'lazer')!;
    ok(lz.kanliBedel >= 0.04 && lz.isiEk >= 12 && lz.menzil < 400 && lz.hasar > 800, 'lanetli destekler yüksek güç + kalkan/menzil/ısı bedeli uygular');

    // 6) 6 Sistem İçi Objektif + Tab Tarama + Korsanlık/Aranan/Kefaret + Kruvazör 20 sn erime + Kara Borsa
    const eo = evrenKur(777);
    const po = giris(eo, 'o1', 'ObjPilot', () => ({ ...deneyimli('ObjPilot'), kredi: 20_000 }));
    const suO = eo.sistemler[po.sistem];
    hepsiKur(suO);
    ok(suO.objektifler.length >= 6, `sistemde 6+ yaratıcı objektif doğar (${suO.objektifler.length})`);
    const objGizli = (t: string) => suO.objektifler.find(o => o.tur === t)?.gizli;
    ok(suO.sistem.tehlike <= 2.2 && ['kruvazor', 'kule', 'kervan', 'yarik', 'arena', 'iz_surme'].every(t => objGizli(t) === false)
        && objGizli('karaborsa') === true,
        'tehlike 1 sistemde tüm savaş karşılaşmaları görünür; kara borsa gizli');
    ok(suO.objektifler.every(o => !o.ad.includes('Kırık Halka')), 'Kırık Halka tamamen kaldırıldı');
    const gizliOnce = suO.objektifler.filter(o => o.gizli).length;
    ok(gizliOnce >= 1, 'gizli Kara Borsa Tab taraması öncesi gizlidir');
    // Tüm gizli objektifleri Tab ile aç (yaklaşıp tara)
    for (const o of suO.objektifler) {
        if (!o.gizli) continue;
        suO.gemiler.o1.x = o.x + 2000; suO.gemiler.o1.z = o.z; suO.gemiler.o1.darbeT = 0;
        darbe(eo, suO, eo.pilotlar.o1);
    }
    ok(suO.objektifler.every(o => !o.gizli), 'Tab Tarama Darbesi gizli sinyalleri açığa çıkarır');

    // Kervan Baskını: Bas → Aranan + İstasyonda Kefaret
    const kervan = suO.objektifler.find(o => o.tur === 'kervan')!;
    suO.gemiler.o1.x = kervan.x + 120; suO.gemiler.o1.z = kervan.z;
    evrenNiyet(eo, 'o1', { t: 'objEtkilesim', objId: kervan.id, dugumId: 'bas' });
    ok(po.aranan >= 850 && kervan.korsan, 'Kervanı basmak Aranan (15 dk) damgası basar');
    // Han'a dönüp Kefaret öde
    suO.gemiler.o1.x = suO.sys.hanPos!.x; suO.gemiler.o1.z = suO.sys.hanPos!.z + 200; suO.gemiler.o1.hiz = 0;
    evrenAdim(eo, dt);
    ok(po.hanIcinde && po.tuccar === null, 'Aranan pilot hana güvenle yanaşır ama Tüccar kilitlidir');
    evrenNiyet(eo, 'o1', { t: 'kefaret' });
    ok(po.aranan === 0 && po.tuccar !== null, 'Kefaret ödenince Aranan silinir ve Tüccar açılır');

    // Dev Kruvazör: jeneratörler → çekirdek → 20 sn erime + yarı dolu Halka sökümü
    const kruv = suO.objektifler.find(o => o.tur === 'kruvazor')!;
    const halkaOnce = po.kayit.halkalar.length;
    const dugumBas = () => { for (const q of kruv.dugumler) { suO.gemiler.o1.x = q.x + 100; suO.gemiler.o1.z = q.z; suO.gemiler.o1.hiz = 0; evrenAdim(eo, dt); evrenNiyet(eo, 'o1', { t: 'objEtkilesim', objId: kruv.id, dugumId: q.id }); } };
    suO.gemiler.o1.olumsuz = true;
    dugumBas();
    ok(kruv.durum === 'aktif' && kruv.dugumler.filter(q => q.tur === 'jenerator').every(q => q.aktif), 'Kruvazör: muhafızı ayaktayken jeneratör patlatılamaz');
    const kruvB = suO.bolgeler.get(kruv.id)!;
    hepsiniOldur(kruvB.dunya);
    suO.gemiler.o1.x = kruv.x + 1_000; evrenAdim(eo, dt);
    for (const q of kruv.dugumler) evrenNiyet(eo, 'o1', { t: 'objEtkilesim', objId: kruv.id, dugumId: q.id });
    ok(kruv.dugumler.filter(q => q.tur === 'jenerator').every(q => q.aktif), 'Kruvazör: uzaktan patlatılamaz');
    for (let i = 0; i < 6 && kruv.sure <= 0; i++) { dugumBas(); hepsiniOldur(kruvB.dunya); }
    suO.gemiler.o1.olumsuz = false;
    ok(kruv.durum === 'aktif' && kruv.sure > 18 && po.kayit.halkalar.length === halkaOnce + 1, 'Kruvazör çekirdeği kırılınca 20 sn erime + sahipsiz Halka sökülür');

    // Çöküş Yarığı: dokun → 280 br başlar, öldürdükçe genişler (+38 br), öldürmeyince daralır (-18 br/sn)
    const yarik = suO.objektifler.find(o => o.tur === 'yarik')!;
    suO.gemiler.o1.x = yarik.x; suO.gemiler.o1.z = yarik.z; suO.gemiler.o1.hiz = 0;
    evrenAdim(eo, dt);
    ok(yarik.durum === 'aktif' && yarik.yarikR >= 270, 'Çöküş Yarığı dokununca 280 br açılır');
    const rBas = yarik.yarikR;
    evrenAdim(eo, dt);
    ok(yarik.yarikR < rBas, 'düşman kesilmeyince Çöküş Yarığı daralır');
    const yarikB = suO.bolgeler.get(yarik.id)!;
    const rOnce = yarik.yarikR;
    const yDus = yarikB.dunya.dusmanlar.find(d => !d.olu)!;
    yDus.can = 1;
    yarikB.dunya.toplamKesilen += 2;
    evrenAdim(eo, dt);
    ok(yarik.yarikR > rOnce + 50 && yarik.carpan > 1.0, `Çöküş Yarığı kesimle genişler (${rOnce.toFixed(0)} → ${yarik.yarikR.toFixed(0)})`);

    // İz Sürme: yaklaşınca adlı elit + muhafızlar doğar, öldürünce Sinyal Kaydı düşer!
    const iz = suO.objektifler.find(o => o.tur === 'iz_surme')!;
    suO.gemiler.o1.x = iz.x + 200; suO.gemiler.o1.z = iz.z; suO.gemiler.o1.hiz = 0;
    evrenAdim(eo, dt);
    ok(iz.durum === 'aktif' && iz.hedefDusmanId !== undefined, 'İz Sürme yaklaşınca adlı elit doğurur');
    const izB = suO.bolgeler.get(iz.id)!;
    hepsiniOldur(izB.dunya);
    evrenAdim(eo, dt);
    ok(iz.durum === 'tamam' && (po.kayit.kontratlar?.length ?? 0) >= 1, 'İz Sürme hedefi ölünce tamamlanır ve Sinyal Kaydı düşürür');

    // Gizli Kara Borsa alışverişi
    const kb = suO.objektifler.find(o => o.tur === 'karaborsa')!;
    suO.gemiler.o1.x = kb.x + 150; suO.gemiler.o1.z = kb.z;
    const parcaOnce = po.kayit.parcalar.length;
    evrenNiyet(eo, 'o1', { t: 'karaborsaAl', objId: kb.id, i: 0 });
    ok(po.kayit.parcalar.length === parcaOnce + 1 && po.kayit.parcalar.some(q => q.tur === 'kanliGuc'), 'Kara Borsa lanetli destek satar');
}

// ---------------------------------------------------------------- Faz 3 & 4: Kayit v3→v4 Göçü, 4 Halka, 5 Gemi (P/H/V), 2-İstemci Co-op
{
    // 1) Kayıpsız surum 3 → 5 göçü
    const v3 = kayitDuzelt({
        surum: 3, ad: 'EskiPilot', kredi: 4200, gemi: 1, yakit: 63.5, hikaye: 2, sonrakiId: 12,
        parcalar: [{ id: 'p1', tur: 'lazer', n: 2 }, { id: 'p2', tur: 'motor', n: 1 }],
        izgara: [{ p: 'p1', x: 2, y: 0, r: 0 }, { p: 'p2', x: 2, y: 5, r: 0 }],
        cubuk: ['p1', null, null, null, null],
    });
    ok(v3.surum === 13 && v3.kredi === 4200 && v3.hikaye === adimNo('muhur') && v3.halkalar.length === 1 && Math.abs(v3.halkalar[0].dolu - 63.5) < 0.1 && v3.izgara.length === 2,
        'Kayit surum 3 → 11 kayıpsız göçer (yakıt Halka içine taşınır)');

    // 3) Kervansaray H Hangar (+%30 dron) + 2 Halka yuvası + kalıcı dron
    const k5: Kayit = { ...yeniKayit('Kervansaray'), gemi: 5, seviye: 30, bolumler: [...BOLUM_SIRA] };
    const dr5 = parcaEkle(k5, 'dron', 0);
    ok(yerlestir(k5, { p: dr5.id, x: 4, y: 7, r: 0 }), 'Dron Gövde\'nin hangarına konur');
    const yk5 = yapiOf(k5);
    ok(yk5.yuva[dr5.id] === 2.2 && yk5.kaliciDron >= 4, `hangarın her karesi dronu +%30 güçlendirir ve kalıcı dron (${yk5.yuva[dr5.id]}, ${yk5.kaliciDron})`);
    const h2 = halkaEkle(k5, 'derin', 170);
    ok(halkaOzellikleri(k5.halkalar, k5.takiliHalkalar).kap === 100 && halkaTak(k5, h2.id) && k5.takiliHalkalar.join() === h2.id && halkaOzellikleri(k5.halkalar, k5.takiliHalkalar).kap === 170,
        'tek Halka yuvası: yenisi takılınca eskisi yedeğe iner');

    // 4) 2-İstemcili Co-op: Supercruise birlikte uçuş + Burç Altın Kubbesi dost hasarını %60 emer + Kervansaray Halka aktarımı!
    const ec = evrenKur(555);
    const p1 = giris(ec, 'c1', 'BurcPilot', () => {
        const k = deneyimli('BurcPilot');
        k.gemi = 4;
        return k;
    });
    const p2 = giris(ec, 'c2', 'KervanPilot', () => {
        const k = deneyimli('KervanPilot');
        k.gemi = 5;
        halkaEkle(k, 'sessiz', 70);
        return k;
    });
    const suC = ec.sistemler[p1.sistem];
    const g1 = suC.gemiler.c1, g2 = suC.gemiler.c2;
    ok(g1.gemiId === 4 && g2.gemiId === 5 && dronSayisi(g2) >= 2, '2 co-op pilot farklı gemilerle (Burç & Kervansaray) aynı sistemde');
    // İkisi birlikte Supercruise'a çıkar ve 1. gezegene girer
    const p1Pos = suC.sys.planets[0].pos;
    g1.x = p1Pos.x + 400; g1.z = p1Pos.z;
    g2.x = p1Pos.x + 500; g2.z = p1Pos.z;
    evrenAdim(ec, dt);
    const b1 = aktifBolge(suC, p1)!;
    ok(!!b1 && !!b1.dunya.gemiler.c1 && !!b1.dunya.gemiler.c2, '2 co-op pilot aynı gezegen balonunda buluşur');
    // Burç V → Siper Çapası Altın Kubbesi dostun (p2) hasarının %60'ını emer!
    evrenNiyet(ec, 'c1', { t: 'gemiV' });
    ok(g1.vAktif && g1.hiz === 0, 'Burç Siper Çapası açıldı ve sabitlendi');
    const onceCan = g2.can + g2.kalkan;
    gemiyeHasar(b1.dunya, 'c2', 1000, -1);
    const alinan = onceCan - (g2.can + g2.kalkan);
    ok(Math.abs(alinan - 400) < 5 && g1.kalkanEmilen === 600, `Burç kubbesi dost hasarının %60'ını emdi (alınan: ${alinan})`);
    // Kervansaray V → Filo Emri döngüsü (Saldırı → Onarım → Toplama)
    evrenNiyet(ec, 'c2', { t: 'gemiV' });
    ok(g2.vDurus === 1, 'Kervansaray V ile Onarım duruşuna geçer');
    // Kervansaray yedek Sessiz Halkayı 0 Öz kalan Burç arkadaşına aktarır!
    yakitAyarla(p1.kayit, 0);
    const yedekH = p2.kayit.halkalar.find(h => !p2.kayit.takiliHalkalar.includes(h.id))!;
    evrenNiyet(ec, 'c2', { t: 'halkaAktar', hedefId: 'c1', halkaId: yedekH.id });
    ok(p1.kayit.halkalar.some(h => h.tur === 'sessiz' && h.dolu === 70), 'Co-op Kervansaray yedek Halkayı yakıtsız arkadaşına aktardı');
    ok(GEMILER.length === 4 && Object.keys(HALKALAR).length === 4, 'çekirdek, üç gövde ve 4 Halka arketipi eksiksiz');
    void halkaAktar;
}

// ---------------------------------------------------------------- Faz C & Faz D: 8 Eşsiz, 4 Adlı Boss, Kahya Kontrat Panosu, Co-op İncele, Çöküş Mührü
{
    // 1) 8 Mekânsal Kural Kıran Eşsiz Parça
    ok(Object.keys(ESSIZLER).length === 8, '8 benzersiz Eşsiz parça tanımlı');

    // prizma_lazer: çapraz destek komşusundan bağlanır (Bağlayıcı olmadan)
    {
        const k = yeniKayit('Prizma');
        for (const q of [...k.izgara]) kaldir(k, q.p);
        const pl = parcaEkle(k, 'lazer', 4, { essiz: 'prizma_lazer' }); // (4,1) (4,2) (4,3) (5,3)
        const ck = parcaEkle(k, 'coklu', 2);                            // (3,4) -> (4,3) ile çapraz!
        ok(yerlestir(k, { p: pl.id, x: 4, y: 1, r: 0 }) && yerlestir(k, { p: ck.id, x: 3, y: 4, r: 0 }), 'prizma_lazer ve çapraz destek yerleşti');
        const y = yapiOf(k);
        const s = y.silahlar.find(x => x.pid === pl.id)!;
        ok(s.coklu >= 1 && y.baglar.some(([a, b]) => a === ck.id && b === pl.id), 'prizma_lazer çapraz destekten bağlanır');
    }

    // altin_kopru: çaprazdaki silah ve desteği birbirine bağlar
    {
        const k = yeniKayit('Kopru');
        for (const q of [...k.izgara]) kaldir(k, q.p);
        const lz = parcaEkle(k, 'lazer', 2);                               // (4,1) (4,2) (4,3) (5,3)
        const ak = parcaEkle(k, 'kopru', 4, { essiz: 'altin_kopru' });     // (3,4) -> lz (4,3) ile çapraz
        const gc = parcaEkle(k, 'guclu', 2);                               // (4,5) -> ak (3,4) ile çapraz
        ok(yerlestir(k, { p: lz.id, x: 4, y: 1, r: 0 }) && yerlestir(k, { p: ak.id, x: 3, y: 4, r: 0 }) && yerlestir(k, { p: gc.id, x: 4, y: 5, r: 0 }), 'altin_kopru çapraz üçlü yerleşti');
        const y = yapiOf(k);
        const s = y.silahlar.find(x => x.pid === lz.id)!;
        ok(s.destekler.includes(gc.id), 'altin_kopru çapraz desteği silaha bağlar');
    }

    // ikiz_roket: Motor (M) yuvasında ceza almaz, +%25 hasar ve +1 roket kazanır
    {
        const k: Kayit = { ...yeniKayit('Ikiz'), gemi: 4 };
        for (const q of [...k.izgara]) kaldir(k, q.p);
        const ir = parcaEkle(k, 'roket', 4, { essiz: 'ikiz_roket' }); // Gövde'nin M yuvası
        ok(yerlestir(k, { p: ir.id, x: 3, y: 8, r: 0 }), 'ikiz_roket M yuvasına kondu');
        const yM = yapiOf(k);
        const sM = yM.silahlar.find(x => x.pid === ir.id)!;
        ok(yM.yuva[ir.id] === undefined && sM.coklu >= 1, 'ikiz_roket M yuvasında ceza almaz ve +1 roket verir');
        // Düz karede karşılaştır → M yuvasında +%25 daha fazla hasar
        kaldir(k, ir.id);
        ok(yerlestir(k, { p: ir.id, x: 4, y: 1, r: 1 }), 'ikiz_roket düz karede');
        const sD = yapiOf(k).silahlar.find(x => x.pid === ir.id)!;
        ok(sM.hasar > Math.round(sD.hasar * 1.2) && sD.coklu === 0, `ikiz_roket M yuvasında +%25 hasar (${sM.hasar} > ${sD.hasar})`);
    }

    // kale_kalkani: Kalkan (K) yuvasında kalkanın yanında hız da verir
    {
        const k: Kayit = { ...yeniKayit('Kale'), gemi: 4, bolumler: ['kanat', 'bicak'] };
        for (const q of [...k.izgara]) kaldir(k, q.p);
        const kk = parcaEkle(k, 'kalkan', 4, { essiz: 'kale_kalkani' }); // Bıçak'ın K yuvası
        ok(yerlestir(k, { p: kk.id, x: 0, y: 1, r: 1 }), 'kale_kalkani K yuvasına kondu');
        const y = yapiOf(k);
        ok(y.maxKalkan > 1500 && y.hiz > 50, `kale_kalkani K yuvasında hız verir (hız ${y.hiz})`);
    }

    // hayalet_motor: dokunduğu Kalkanı +%25 güçlendirir
    {
        const k = yeniKayit('Hayalet');
        for (const q of [...k.izgara]) kaldir(k, q.p);
        const kal = parcaEkle(k, 'kalkan', 2); // (4,2)-(5,2)
        ok(yerlestir(k, { p: kal.id, x: 4, y: 2, r: 0 }), 'kalkan yerleşti');
        const bazKal = yapiOf(k).maxKalkan;
        const hm = parcaEkle(k, 'motor', 4, { essiz: 'hayalet_motor' }); // (4,3)-(5,3) kalkana dokunur
        ok(yerlestir(k, { p: hm.id, x: 4, y: 3, r: 0 }), 'hayalet_motor kalkana bitişik');
        const y = yapiOf(k);
        ok(y.maxKalkan === Math.round(bazKal * 1.25) && y.baglar.some(([a, b]) => a === hm.id && b === kal.id),
            `hayalet_motor dokunduğu Kalkanı +%25 güçlendirir (${bazKal} → ${y.maxKalkan})`);
    }

    // yildirim_taci, kan_mayini, cokus_dronu
    {
        const k: Kayit = { ...yeniKayit('UcEssiz'), gemi: 4, seviye: 30, bolumler: [...BOLUM_SIRA] };
        for (const q of [...k.izgara]) kaldir(k, q.p);
        const yt = parcaEkle(k, 'yildirim', 4, { essiz: 'yildirim_taci' });
        const km = parcaEkle(k, 'mayin', 4, { essiz: 'kan_mayini' });
        const cd = parcaEkle(k, 'dron', 4, { essiz: 'cokus_dronu' });
        ok(tak(k, yt.id) && tak(k, km.id) && tak(k, cd.id), 'yildirim_taci + kan_mayini + cokus_dronu yerleşti');
        const y = yapiOf(k);
        const sY = y.silahlar.find(x => x.pid === yt.id)!;
        const sK = y.silahlar.find(x => x.pid === km.id)!;
        const sD = y.silahlar.find(x => x.pid === cd.id)!;
        ok(sY.zincir >= 2 && sY.sekmeArtis === 0.20, 'yildirim_taci +2 sekme & +%20 sekme artışı');
        ok(sK.mayinCan === 0.06, 'kan_mayini %6 can iyileştirir');
        ok(sD.yavaslatan >= 0.30, 'cokus_dronu %30 yavaşlatır');
    }

    // 2) 4 Adlı Boss
    ok(ADLI_BOSSLAR.length === 4 && ADLI_BOSSLAR.every(b => b.essizler.every(e => !!ESSIZLER[e])), '4 Adlı Boss ve imza Eşsiz eşleşmesi tam');
    ok(ADLI_BOSSLAR.some(b => b.ad === sistemBossAdi(12345)) && sistemBossAdi(77) === sistemBossAdi(77), 'sistemBossAdi deterministik');

    // 3) Sinyal Kaydı Panosu (PoE Haritası) + Co-op ortak ilerleme + teslim + Co-op İncele
    {
        const ek = evrenKur(404);
        const p1 = giris(ek, 'k1', 'Avci1', () => deneyimli('Avci1'));
        const p2 = giris(ek, 'k2', 'Avci2', () => deneyimli('Avci2'));
        const su = ek.sistemler['Sultanhanı'];
        ok(p1.pano !== null && p1.pano.length === 3, `İstasyonda 3 canlı Sinyal Kaydı (${p1.pano?.length})`);
        // Eski kayıtlardaki karşılaşma sinyali hâlâ yürür: elle eklenir
        const objK: Kontrat = { ...p1.pano![0], kod: 'eski:arena', sistem: su.kod, hedefTur: 'obj', hedefId: 'arena', hedefAd: 'Halka Arenası', bitis: undefined };
        p1.pano!.push(objK); p2.pano!.push(objK);
        const eslesenObj = su.objektifler.find(o => o.tur === objK.hedefId)!;
        eslesenObj.gizli = true;
        evrenNiyet(ek, 'k1', { t: 'kontratAl', kod: objK.kod });
        evrenNiyet(ek, 'k2', { t: 'kontratAl', kod: objK.kod });
        ok((p1.kayit.kontratlar?.length ?? 0) === 1 && (p2.kayit.kontratlar?.length ?? 0) === 1 && !eslesenObj.gizli,
            'Sinyali Aç: iki pilot aldı ve gizli karşılaşma haritada açıldı');

        // Karşılaşmayı (arena/yarik/kule) tamamla → iki pilotun Sinyal Kaydı ortak tamamlanır!
        const g1 = su.gemiler.k1, g2 = su.gemiler.k2;
        g1.x = eslesenObj.x; g1.z = eslesenObj.z; g1.olumsuz = true; g1.hiz = 0;
        g2.x = eslesenObj.x + 80; g2.z = eslesenObj.z; g2.olumsuz = true; g2.hiz = 0;
        evrenAdim(ek, dt);
        if (eslesenObj.tur === 'arena') {
            const ab = su.bolgeler.get(eslesenObj.id)!;
            hepsiniOldur(ab.dunya);
            evrenAdim(ek, dt);
            evrenNiyet(ek, 'k1', { t: 'arenaSec', objId: eslesenObj.id, devam: false });
        } else {
            eslesenObj.sure = 0.01;
            evrenAdim(ek, dt);
        }
        const c1 = p1.kayit.kontratlar![0], c2 = p2.kayit.kontratlar![0];
        ok(c1.durum === 'tamam' && c2.durum === 'tamam', `Co-op Sinyal Kaydı ortak tamamlandı (${c1.durum}, ${c2.durum})`);

        // İstasyona dönüp ödülü al → Kredi + Öz + Modül/Aşırı Yük kazanılır
        g1.x = su.sys.hanPos!.x; g1.z = su.sys.hanPos!.z + 150; g1.hiz = 0;
        evrenAdim(ek, dt);
        const krOnce = p1.kayit.kredi;
        const oniksOnce = p1.kayit.maden.oniks;
        const parcaOnce = p1.kayit.parcalar.length;
        evrenNiyet(ek, 'k1', { t: 'kontratTeslim', kod: c1.kod });
        ok(p1.kayit.kredi === krOnce + c1.odulKredi
            && p1.kayit.maden.oniks === oniksOnce + (c1.odulMuhur ?? 0) * 10
            && p1.kayit.parcalar.length === parcaOnce + (c1.odulKutu ? 1 : 0)
            && (p1.kayit.kontratlar?.length ?? 0) === 0, 'Sinyal Kaydı teslimi tüm ödülleri verir ve aktif listeden düşer');

        // Co-op Build İncele
        evrenNiyet(ek, 'k1', { t: 'incele', hedefId: 'k2' });
        ok(p1.incele !== null && p1.incele.t === 'incele' && p1.incele.ad === 'Avci2' && p1.incele.gemi === p2.kayit.gemi && p1.incele.yapi.maxCan === p2.yapi.maxCan,
            'Co-op İncele arkadaşın gemisini, ızgarasını ve yapısını döner');

        // GOD essiz & maden komutları
        const m0 = p1.kayit.maden.yakut;
        evrenNiyet(ek, 'k1', { t: 'god', k: 'maden', a: ['yakut', '4'] });
        evrenNiyet(ek, 'k1', { t: 'god', k: 'essiz', a: ['prizma_lazer'] });
        ok(p1.kayit.maden.yakut === m0 + 4 && p1.kayit.parcalar.some(q => q.essiz === 'prizma_lazer'), 'GOD maden ve essiz komutları çalışır');
    }

    // 4) Çöküş Mührü (4 sonuç + Tetris şekil küçültme + yerleşim + kayıt göçü)
    {
        const km = yeniKayit('Muhur');
        km.maden.oniks = 50;
        const z = zarci(777);

        // a) renk yükseltme + çift mühür reddi
        const pRenk = parcaEkle(km, 'lazer', 2, { zar: z });
        const r1 = muhurle(km, pRenk.id, z, 'renk');
        ok(r1.tamam && r1.sonuc === 'renk' && pRenk.n === 3 && pRenk.muhurlu === 1 && km.maden.oniks === 40, 'Mühür renk +1 yükseltir ve mühürler');
        ok(!muhurle(km, pRenk.id, z, 'renk').tamam, 'Mühürlü parça ikinci kez mühürlenemez');

        // b) 3. gömülü taş
        const pTas = parcaEkle(km, 'lazer', 3, { zar: z });
        pTas.taslar = ['guclu', 'hizli'];
        const r2 = muhurle(km, pTas.id, z, 'tas');
        ok(r2.tamam && r2.sonuc === 'tas' && pTas.taslar!.length === 3, `Mühür 3. gömülü taşı açar (${pTas.taslar?.join(',')})`);

        // c) Tetris şekil küçültme (4 kare Lazer → 3 kare bağlantılı ozelSekil) ve ızgaraya gerçek yerleşim!
        const pKuc = parcaEkle(km, 'lazer', 3, { zar: z });
        const r3 = muhurle(km, pKuc.id, z, 'kucul');
        ok(r3.tamam && r3.sonuc === 'kucul' && !!pKuc.ozelSekil && pKuc.ozelSekil.length === 3 && sekilGecerliMi(pKuc.ozelSekil),
            'Mühür 4 kare Lazeri 3 kare 4-bağlantılı ozelSekil\'e küçültür');
        ok(parcaSekli(pKuc).length === 3, 'parcaSekli ozelSekil döner');
        for (const q of [...km.izgara]) kaldir(km, q.p);
        ok(yerlestir(km, { p: pKuc.id, x: 4, y: 1, r: 0 }) && yapiOf(km).silahlar.some(s => s.pid === pKuc.id),
            'Küçültülmüş ozelSekil parça ızgaraya yerleşir ve yapiHesapla\'da çalışır');

        // d) risk sonucu (şekil büyüme veya -20 zar)
        const pRisk = parcaEkle(km, 'lazer', 2, { zar: z });
        const zarOnce = pRisk.zar ?? 100;
        const r4 = muhurle(km, pRisk.id, () => 0.1, 'risk'); // zar()<0.5 -> büyüt
        ok(r4.tamam && r4.sonuc === 'risk' && !!pRisk.ozelSekil && pRisk.ozelSekil.length === 5 && sekilGecerliMi(pRisk.ozelSekil),
            'Mühür risk (büyüme) 5 kare bağlantılı ozelSekil üretir');
        const pRisk2 = parcaEkle(km, 'roket', 2, { zar: z });
        const zarOnce2 = pRisk2.zar ?? 100;
        const r5 = muhurle(km, pRisk2.id, () => 0.9, 'risk'); // zar()>=0.5 -> -20 zar
        ok(r5.tamam && (pRisk2.zar ?? 100) === Math.max(65, zarOnce2 - 20), 'Mühür risk (kararma) zarı -20 düşürür');
        void zarOnce; void sekilKucult; void sekilBuyut;

        // e) Save/reload round-trip: maden, kontratlar, essiz, muhurlu, ozelSekil bozulmadan döner!
        const pEz = parcaEkle(km, 'lazer', 4, { essiz: 'prizma_lazer' });
        km.kontratlar = [{
            kod: 'Sultanhanı:kesim:1', han: 'Sultanhanı', baslik: 'Test Av', sistem: 'Sultanhanı',
            hedefTur: 'kesim', hedefAd: '8 yaratık', gerek: 8, ilerleme: 3, modlar: [],
            odulKredi: 260, odulOz: 12, odulKutu: true, durum: 'aktif',
        }];
        const geri = kayitDuzelt(JSON.parse(JSON.stringify(km)));
        const gKuc = geri.parcalar.find(x => x.id === pKuc.id)!;
        const gEz = geri.parcalar.find(x => x.id === pEz.id)!;
        ok(geri.maden.oniks === km.maden.oniks
            && (geri.kontratlar?.length ?? 0) === 1 && geri.kontratlar![0].ilerleme === 3
            && gEz.essiz === 'prizma_lazer'
            && gKuc.muhurlu === 1 && gKuc.ozelSekil?.length === 3,
            'Kayit round-trip: maden, kontratlar, essiz, muhurlu ve ozelSekil korunur');
    }

}

// ---------------------------------------------------------------- Konsey Revizyonu (Faz 1–4): mesafeYaz, 6 Biyom, 8 Arketip, Ultimatum Arena, Kule Kuşatması, Kervan Koru
{
    // 1) mesafeYaz (3B: 1 br = 10 m, yalnızca m / km, sistem içi ls yok)
    ok(mesafeYaz(50) === '500 m', `mesafeYaz m (${mesafeYaz(50)})`);
    ok(mesafeYaz(420) === '4,2 km', `mesafeYaz km (${mesafeYaz(420)})`);
    ok(mesafeYaz(25_000) === '250 km' && mesafeYaz(260_000) === '2.600 km' && !mesafeYaz(260_000).includes('ls'),
        `mesafeYaz doğrusal 1br=10m (${mesafeYaz(260_000)})`);

    // 2) Gaz Fırtınası biyomu: kalkan %50 sınırlanır + gizlilik düşman kilidini kırar
    const wg = sistemKur({ tohum: 61, seviye: 2, tur: 'savas', biyom: 'gaz', bos: true });
    const gg = gemiEkle(wg, 'p', 'P', yapiOf(donanimli('P')));
    const gb = wg.biyom.bulutlar[0];
    ok(wg.biyom.tur === 'gaz' && wg.biyom.bulutlar.length === 4, 'Gaz Fırtınası 4 bulut kuşağı kurar');
    gg.x = gb.x; gg.z = gb.z;
    const gav = objDusmanDogur(wg, 'avci', gb.x + 400, gb.z, gg.id);
    adim(wg, dt);
    ok(gazIcindeMi(wg.biyom, gg.x, gg.z) && gg.gizli && gg.kalkan <= gg.yapi.maxKalkan * 0.5 + 1 && gav.ofke === null,
        'Gaz Fırtınası kalkanı %50 sınırlar ve düşman kilidini kırar');

    // 3) Kadim Harabe biyomu: 3 tarafsız savunma tareti hem oyuncuya hem düşmana ateş eder!
    const wh = sistemKur({ tohum: 62, seviye: 2, tur: 'savas', biyom: 'harabe', bos: true });
    const gh = gemiEkle(wh, 'p', 'P', yapiOf(donanimli('P')));
    ok(wh.biyom.tur === 'harabe' && wh.biyom.taretler.length === 3 && wh.biyom.kayalar.length === 5, 'Kadim Harabe 5 monolit + 3 tarafsız taret');
    wh.biyom.kayalar.length = 0; // LOS açık
    const tr0 = wh.biyom.taretler[0];
    tr0.cd = 0.01;
    const hDus = objDusmanDogur(wh, 'suru', tr0.x + 120, tr0.z, gh.id);
    gh.x = tr0.x + 350; gh.z = tr0.z;
    const dusCan0 = hDus.can;
    adim(wh, dt);
    ok(hDus.can < dusCan0, 'Kadim Harabe tarafsız tareti yakındaki düşmana ateş eder');
    hDus.olu = true;
    tr0.cd = 0.01;
    const gCan0 = gh.can + gh.kalkan;
    adim(wh, dt);
    ok(gh.can + gh.kalkan < gCan0, 'Kadim Harabe tarafsız tareti yakındaki oyuncuya da ateş eder');

    // 4) 8 Düşman Arketipi karşı-oyun testleri
    // a) Kalkanlı: ön ±65° %85 kalkan emilimi vs arkadan %100 hasar
    const wa = sistemKur({ tohum: 63, seviye: 1, tur: 'savas', bos: true });
    const ga = gemiEkle(wa, 'p', 'P', yapiOf(donanimli('P')));
    const kalk = objDusmanDogur(wa, 'kalkanli', ga.x, ga.z + 200, null);
    kalk.yon = Math.PI; // -Z yönüne (oyuncuya doğru!) bakıyor
    kilitle(wa, ga, kalk.id);
    const kCan0 = kalk.can;
    beceri(wa, ga, 1); // önden roket
    don(wa, 1.0);
    const onHasar = kCan0 - kalk.can;
    kalk.can = kCan0;
    kalk.yon = 0; // +Z yönüne (arkası oyuncuya dönük!)
    ga.cd = {};
    beceri(wa, ga, 1); // arkadan roket
    don(wa, 1.0);
    const arkaHasar = kCan0 - kalk.can;
    ok(arkaHasar > onHasar * 4, `Kalkanlı önden %85 emer, arkadan %100 alır (ön=${Math.round(onHasar)}, arka=${Math.round(arkaHasar)})`);

    // b) Topçu, Yuva, Mayıncı, Bağlayıcı, Kadim Bekçi
    const top = objDusmanDogur(wa, 'topcu', ga.x + 420, ga.z, ga.id);
    top.cd = 0.01;
    const yuv = objDusmanDogur(wa, 'yuva', ga.x - 300, ga.z, ga.id);
    yuv.saldiriT = 0.01;
    const may = objDusmanDogur(wa, 'mayinci', ga.x, ga.z - 220, ga.id);
    may.saldiriT = 0.01;
    const bag = objDusmanDogur(wa, 'baglayici', ga.x + 260, ga.z + 80, ga.id);
    bag.saldiriT = 0.01;
    const bek = objDusmanDogur(wa, 'bekci', ga.x + 900, ga.z, null);
    bek.uyuyor = true;
    ga.olumsuz = true;
    const suruOnce = wa.dusmanlar.filter(d => d.tur === 'suru').length;
    adim(wa, dt);
    ok(wa.alanlar.length >= 2, `Topçu ve Mayıncı kırmızı alan bırakır (${wa.alanlar.length})`);
    ok(wa.dusmanlar.filter(d => d.tur === 'suru').length >= suruOnce + 2, 'Yuva 2 Sürü doğurur');
    ok((ga.bagliT ?? 0) > 0, 'Bağlayıcı gemiyi yavaşlatır ve çeker');
    ga.x = bek.x - 400; ga.z = bek.z;
    adim(wa, dt);
    ok(!bek.uyuyor, 'Kadim Bekçi 550 br içinde uyanır');

    // 5) Halka Arenası (Ultimatum): Tur 1 → durak → Sonraki Tur (×2) → Tur 2 → Çık & Al
    const eu = evrenKur(808);
    const pu = giris(eu, 'u1', 'UltPilot', () => deneyimli('UltPilot'));
    const suU = eu.sistemler[pu.sistem];
    hepsiKur(suU);
    const arena = suU.objektifler.find(o => o.tur === 'arena')!;
    const gu = suU.gemiler.u1;
    gu.x = arena.x; gu.z = arena.z; gu.hiz = 0; gu.olumsuz = true;
    evrenAdim(eu, dt);
    ok(arena.durum === 'aktif' && arena.turNo === 1, 'Halka Arenası Tur 1 başlar');
    const ab = suU.bolgeler.get(arena.id)!;
    hepsiniOldur(ab.dunya);
    evrenAdim(eu, dt);
    ok(arena.durum === 'durak', 'Tur 1 temizlenince güvenli durak açılır');
    evrenNiyet(eu, 'u1', { t: 'arenaSec', objId: arena.id, devam: true });
    ok(arena.durum === 'aktif' && arena.turNo === 2 && arena.carpan === 2, 'Sonraki Tur ×2 ödülle Tur 2 başlatır');
    hepsiniOldur(ab.dunya);
    evrenAdim(eu, dt);
    ok(arena.durum === 'durak', 'Tur 2 temizlenince güvenli durak');
    evrenNiyet(eu, 'u1', { t: 'arenaSec', objId: arena.id, devam: false });
    ok(arena.durum === 'tamam', 'Çık & Ganimeti Al arenayı ödülle tamamlar');

    // 6) Sinyal Kulesi Kuşatması & Kervan Koru
    const kule = suU.objektifler.find(o => o.tur === 'kule')!;
    gu.x = kule.x; gu.z = kule.z; gu.hiz = 0;
    evrenAdim(eu, dt);
    ok(kule.durum === 'aktif' && kule.dugumler[0].tur === 'kule_govde', 'Sinyal Kulesi 60 sn kuşatma başlar');
    kule.sure = 0.01;
    evrenAdim(eu, dt);
    ok(kule.durum === 'tamam', 'Sinyal Kulesi 60 sn savunulunca tamamlanır');

    const kerv = suU.objektifler.find(o => o.tur === 'kervan')!;
    gu.x = kerv.x + 120; gu.z = kerv.z; gu.hiz = 0;
    evrenNiyet(eu, 'u1', { t: 'objEtkilesim', objId: kerv.id, dugumId: 'koru' });
    ok(kerv.durum === 'aktif' && !kerv.korsan, 'Kervan Koru eskort modunu başlatır');
}

// ---------------------------------------------------------------- 14-Madde Konsey Revizyonu (Faz A–E)
{
    // 1) Kalıcı istasyon stoğu (çık-gir + kayıt round-trip) + 3 sıçrama 1/3 rotasyon + Geri Al
    {
        const es = evrenKur(909);
        const ps = giris(es, 's1', 'StokPilot', () => ({ ...deneyimli('StokPilot'), kredi: 10_000 }));
        const suS = es.sistemler[ps.sistem];
        const ilkStok = JSON.stringify(ps.tuccar);
        // Alışveriş yap, çık ve yeniden yanaş → stok aynı kalır ve alınan işaretli kalır!
        evrenNiyet(es, 's1', { t: 'al', i: 0 });
        ok(ps.tuccar![0].alindi === true, 'istasyon ürünü satın alındı');
        const g = suS.gemiler.s1;
        g.x = suS.sys.hanPos!.x + SC.HAN_CIKIS_R + 400; g.z = suS.sys.hanPos!.z; g.hiz = 0;
        evrenAdim(es, dt);
        ok(!ps.hanIcinde && ps.tuccar === null, 'istasyondan çıkınca tüccar kapandı');
        g.x = suS.sys.hanPos!.x; g.z = suS.sys.hanPos!.z + 100; g.hiz = 0;
        evrenAdim(es, dt);
        ok(ps.hanIcinde && ps.tuccar![0].alindi === true
            && ps.tuccar![1].tur === JSON.parse(ilkStok)[1].tur && ps.tuccar![2].tur === JSON.parse(ilkStok)[2].tur,
            'istasyon stoğu gir-çıkta yenilenmez ve kalıcıdır');
        // Kayıt round-trip
        const geri = kayitDuzelt(JSON.parse(JSON.stringify(ps.kayit)));
        ok(!!geri.istasyonlar?.[suS.kod] && geri.istasyonlar[suS.kod].alinan.includes(0), 'istasyon stoğu kayıtta kalıcı saklanır');
        // Sat & Geri Al
        const satilacak = parcaEkle(ps.kayit, 'roket', 2);
        const krOnce = ps.kayit.kredi;
        evrenNiyet(es, 's1', { t: 'sat', p: satilacak.id });
        const satilanList = ps.kayit.istasyonlar?.[suS.kod]?.satilan ?? [];
        ok(ps.kayit.kredi > krOnce && satilanList.length === 1 && satilanList[0].tur === 'roket', 'satılan modül Geri Al rafına düşer');
        const pSayOnce = ps.kayit.parcalar.length;
        evrenNiyet(es, 's1', { t: 'geriAl', id: satilanList[0].id });
        ok(ps.kayit.parcalar.length === pSayOnce + 1 && ps.kayit.istasyonlar![suS.kod].satilan.length === 0, 'Geri Al modülü iade eder');
    }

    // 2) Laboratuvar gemiye takılı modül işlemleri (bile/dov/muhurle açık, sok kilitli) + 3-yuva birlestir
    {
        const kl = yeniKayit('LabTest');
        kl.kredi = 10_000;
        kl.yakit = 100;
        kl.halkalar[0].dolu = 100;
        kl.maden.oniks = 20;
        const takiliLazer = kl.parcalar.find(p => kl.izgara.some(z => z.p === p.id) && p.tur === 'lazer')!;
        kl.maden.kukurt = kl.maden.elmas = 100;
        ok(kalibreEt(kl, takiliLazer.id).tamam && (takiliLazer.kalite ?? 0) === BILE_ADIM, 'Laboratuvar takılı modülü kalibre edebilir');
        ok(verimle(kl, takiliLazer.id, zarci(77)).tamam, 'Laboratuvar takılı modülün verimini yeniler');
        ok(!sok(kl, takiliLazer.id).tamam, 'takılı modül ayrıştırılamaz (önce çıkarılmalı)');
        // Aşırı Yük risk büyümesi sığmazsa otomatik sökülür
        const rM = muhurle(kl, takiliLazer.id, () => 0.1, 'risk');
        ok(rM.tamam && takiliLazer.muhurlu === 1, 'takılı modül Aşırı Yüklenebilir');
        // Açık 3-yuva birlestir
        const a = parcaEkle(kl, 'roket', 1);
        const b = parcaEkle(kl, 'roket', 1);
        const c = parcaEkle(kl, 'roket', 1);
        const rb = birlestir(kl, a.id, kl.kredi, zarci(88), [b.id, c.id]);
        ok(rb.tamam && rb.yeni!.n === 2 && !kl.parcalar.some(p => p.id === a.id || p.id === b.id || p.id === c.id),
            '3-yuva açık birlestir seçili 3 modülü bir üst kademeye yükseltir');
    }

    // 3) 3 yeni düşman: Kapan (gizli→pusu), Taşıyıcı (-%70 kalkan + uçarak kesme), Yansıtıcı (ön ±85° %45 yansıt / arka %125)
    {
        const wd = sistemKur({ tohum: 91, seviye: 1, tur: 'savas', bos: true });
        const gd = gemiEkle(wd, 'p', 'P', yapiOf(donanimli('P')));
        gd.olumsuz = true;
        const kap = objDusmanDogur(wd, 'kapan', gd.x + 600, gd.z, null);
        ok(kap.gizli === true && !gorunur(wd, kap), 'Kapan uzaktan gizlidir');
        gd.x = kap.x - 100; gd.z = kap.z;
        ok(gorunur(wd, kap), 'Kapan <180 br yaklaşınca görünür olur');

        // Taşıyıcı kalkan bağı ve bağ kesme
        const tas = objDusmanDogur(wd, 'tasiyici', gd.x + 300, gd.z + 200, gd.id);
        const dost = objDusmanDogur(wd, 'suru', tas.x + 180, tas.z, gd.id);
        adim(wd, dt);
        ok((dost.kalkanBagli ?? 0) > 0, 'Taşıyıcı yakındaki müttefike kalkan bağı kurar');
        // Oyuncu bağ çizgisinin ortasından geçer → bağ 5 sn kesilir
        gd.x = tas.x + 90; gd.z = tas.z;
        adim(wd, dt);
        ok((tas.bagKesikT ?? 0) >= 4.5, `Taşıyıcı kalkan bağı uçarak kesilir (${tas.bagKesikT?.toFixed(1)} sn)`);

        // Yansıtıcı ön yansıtma vs arka %125 hasar
        const yan = objDusmanDogur(wd, 'yansitici', gd.x, gd.z + 200, null);
        yan.yon = Math.PI; // oyuncuya bakıyor
        kilitle(wd, gd, yan.id);
        const yCan0 = yan.can;
        const gTop0 = gd.can + gd.kalkan;
        gd.olumsuz = false;
        beceri(wd, gd, 1);
        don(wd, 1.0);
        const onHasarY = yCan0 - yan.can;
        const yansiyan = gTop0 - (gd.can + gd.kalkan);
        yan.can = yCan0;
        yan.yon = 0; // arkası dönük
        gd.cd = {};
        beceri(wd, gd, 1);
        don(wd, 1.0);
        const arkaHasarY = yCan0 - yan.can;
        ok(yansiyan > 50 && arkaHasarY > onHasarY * 4,
            `Yansıtıcı önden yansıtır ve %20 alır, arkadan %125 alır (ön=${Math.round(onHasarY)}, arka=${Math.round(arkaHasarY)}, yansıyan=${Math.round(yansiyan)})`);
        // Vuruşun yarısı döner (alınan %20'nin 2,5 katı); ayna ±78°
        const vur = (derece: number): number => {
            const cevir = () => { yan.cd = 99; yan.yon = Math.atan2(gd.x - yan.x, gd.z - yan.z) + derece * Math.PI / 180; };
            for (const q of wd.dusmanlar) if (q !== yan) q.olu = true;
            yan.can = yCan0; gd.can = gd.yapi.maxCan; gd.kalkan = 0; gd.kalkanBekle = 99; gd.cd = {}; yan.sersem = yan.denge = 0; yan.dengeT = undefined; cevir();
            kilitle(wd, gd, yan.id); beceri(wd, gd, 1);
            for (let i = 0; i < 40 && yan.can === yCan0; i++) { cevir(); adim(wd, dt); }
            return (gd.yapi.maxCan - gd.can) / (yCan0 - yan.can);
        };
        ok(Math.abs(vur(0) - 2.5) < 0.1, `Yansıtıcı hasarın yarısını geri yollar (%${(vur(0) * 20).toFixed(0)})`);
        ok(vur(74) > 2 && vur(82) < 0.1, `ayna yayı ±78° (${vur(74).toFixed(2)}, ${vur(82).toFixed(2)})`);
    }

}

// ---------------------------------------------------------------- gezegen ortamı gezegenin türünden gelir
{
    // Yer kodu `SİSTEM/2`, gezegenin kimliği `p2`: ikisi karışınca gaz devi "harabe" oluyordu.
    const e = evrenKur(31), p = giris(e, 'b', 'B', () => deneyimli('B')), su = e.sistemler[p.sistem];
    const ORTAM: Record<string, string> = { gaz: 'gaz', volkanik: 'korona', okyanus: 'iyon', buzul: 'iyon' };
    su.sys.planets.forEach((g, i) => {
        if (!ORTAM[g.kind]) return;
        su.gemiler.b.x = g.pos.x + g.radius + 400; su.gemiler.b.z = g.pos.z;
        evrenAdim(e, dt);
        const ortam = su.bolgeler.get(`${su.kod}/${i + 1}`)?.dunya.biyom.tur;
        ok(ortam === ORTAM[g.kind], `${i + 1}. gezegen (${g.kind}) çevresinde ${ORTAM[g.kind]} ortamı (${ortam})`);
    });
}

// ---------------------------------------------------------------- GOD ışınla
{
    const e = evrenKur(77), p = giris(e, 'g', 'G', () => deneyimli('G')), su = e.sistemler[p.sistem], g = su.gemiler.g, dev = su.sys.planets[1];
    evrenNiyet(e, 'g', { t: 'god', k: 'isinla', a: ['Sultanhanı/2'] });
    ok(hipot(g.x - dev.pos.x, g.z - dev.pos.z) < 3_500 && g.hiz === 0, 'GOD ışınla: gök cisminin yanına');
    evrenNiyet(e, 'g', { t: 'god', k: 'isinla', a: ['1000', '-2000'] });
    ok(g.x === 1000 && g.z === -2000, 'GOD ışınla: koordinata');
    evrenNiyet(e, 'g', { t: 'god', k: 'isinla', a: ['yok'] });
    ok(g.x === 1000 && g.z === -2000, 'GOD ışınla: bilinmeyen yer yok sayılır');
}

// ---------------------------------------------------------------- kaçılabilir düşman ateşi

/** İlk atış gemiyi vurdu mu: 'dur', 'yan' (sabit yana uçuş), 'don' (atıştan sonra ters yöne). */
const yaylim = (tur: 'suru' | 'elit', kip: 'dur' | 'yan' | 'don'): boolean => {
    const w = sistemKur({ tohum: 71, seviye: 1, tur: 'savas', bos: true });
    const g = gemiEkle(w, 'p', 'P', yapiOf(donanimli('P')));
    const d = objDusmanDogur(w, tur, g.x, g.z + 190, 'p');
    d.cd = 0;
    let yon = 1, atildi = false;
    const can = g.can + g.kalkan;
    for (let i = 0; i < 30; i++) {
        g.vx = kip === 'dur' ? 0 : 181 * yon; g.x += g.vx * dt;
        w.olaylar.length = 0; adim(w, dt, true);
        if (!atildi && w.olaylar.some(o => o[0] === 'z')) { atildi = true; d.cd = 99; if (kip === 'don') yon = -1; }
    }
    ok(atildi, `${tur} ateş etti`);
    return g.can + g.kalkan < can;
};
ok(yaylim('suru', 'dur') && !yaylim('suru', 'yan'), 'Gezgin: duran vurulur, hareket eden ıskalatır');
ok(yaylim('elit', 'yan') && !yaylim('elit', 'don'), 'Elit öndeler: düz giden vurulur, yön değiştiren kaçar');
{
    const wm = sistemKur({ tohum: 71, seviye: 1, tur: 'savas', bos: true });
    wm.mermiler.push({ id: 1, sahip: -1, x: 0, z: 0, vx: 430, vz: 0, omur: 2, hasar: 10, r: 7 });
    dunyaKaydir(wm, 100, 0);
    ok(wm.mermiler[0].x === 100, 'mermi gezegenle birlikte kayar');
    wm.biyom.kayalar.push({ id: 1, x: 200, z: 0, r: 60, plazma: false, can: 1, maxCan: 1, olu: false });
    let sondu = false;
    don(wm, 0.5, () => { sondu ||= wm.olaylar.some(o => o[0] === 'Z' && o[1] === 1 && o[2] === 0); });
    ok(wm.mermiler.length === 0 && sondu, 'kaya mermiyi keser');
    wm.biyom.kayalar.length = 0;
    const gi = gemiEkle(wm, 'i', 'İ', yapiOf(donanimli('I'))), ga = gemiEkle(wm, 'a', 'A', yapiOf(donanimli('A')));
    gi.x = 300; ga.x = 340; gi.z = ga.z = 0;
    wm.mermiler.push({ id: 2, sahip: -1, x: 200, z: 0, vx: 430, vz: 0, omur: 2, hasar: 10, r: 7 });
    don(wm, 0.6);
    ok(gi.can + gi.kalkan < gi.yapi.maxCan + gi.yapi.maxKalkan && ga.can === ga.yapi.maxCan && ga.kalkan === ga.yapi.maxKalkan && !wm.mermiler.length, 'mermi yolundaki ilk gemide durur');
    const wb = sistemKur({ tohum: 71, seviye: 1, tur: 'savas', bos: true }), gb = gemiEkle(wb, 'b', 'B', yapiOf(donanimli('B')));
    const bk = objDusmanDogur(wb, 'bekci', gb.x, gb.z + 200, 'b'); bk.cd = 0;
    adim(wb, dt);
    ok(wb.mermiler.length === 3 && Math.abs(wb.mermiler.reduce((n, m) => n + m.hasar, 0) - bk.hasar * 1.5 * 1.4) < 0.01, 'Bekçi üçlü yelpaze atar; bütün mermiler toplam ×2,1 hasar');
}

// ---------------------------------------------------------------- konum, bozma, savuşturma
const duello = () => {
    const w = sistemKur({ tohum: 64, seviye: 1, tur: 'savas', bos: true }), g = gemiEkle(w, 'p', 'P', yapiOf(donanimli('P')));
    for (const s of g.yapi.silahlar) s.kritik = 0;
    return { w, g };
};
{
    const { w, g } = duello(), el = objDusmanDogur(w, 'elit', g.x, g.z + 200, null);
    g.olumsuz = true;
    const roket = (yon: number) => { el.can = el.maxCan = 1e6; el.x = g.x; el.z = g.z + 200; el.yon = yon; g.cd = {}; kilitle(w, g, el.id); beceri(w, g, 1); don(w, 1); return el.maxCan - el.can; };
    const on = roket(Math.PI), arka = roket(0);
    ok(Math.abs(arka / on - 1.35) < 0.01, `Elit'e arkadan vuruş ×1,35 (${on} → ${arka})`);
    // Burun hedefe sınırlı hızla döner: arkaya geçmek işe yarar
    el.sersem = 0; el.yon = 0; el.ofke = 'p'; adim(w, dt);
    ok(Math.abs(el.yon) > 0 && Math.abs(el.yon) <= 1.2 * dt + 1e-9, 'Elit arkasına anında dönemez');
}
for (const [tur, silah, kalan] of [['topcu', 'roket', 0], ['topcu', 'lazer', 1], ['boss', 'roket', 1]] as const) {
    const { w, g } = duello(), dm = objDusmanDogur(w, tur, g.x + 420, g.z, 'p');
    g.olumsuz = true; dm.cd = 0; dm.sira = 0; dm.saldiriT = 0; adim(w, dt); kilitle(w, g, dm.id);
    if (silah === 'roket') beceri(w, g, 1); else saldir(w, g, true);
    don(w, 1);
    ok(w.alanlar.length === kalan, `${silah}, ${tur} alanını ${kalan ? 'bozmaz' : 'bozar'}`);
}
{
    const { w, g } = duello(), can = g.can;
    g.kalkan = 0; g.vCd = 18; g.vPencere = 0.35;
    gemiyeHasar(w, 'p', 5, -1);
    ok(g.vPencere === 0.35 && g.can < can, 'ısı gibi sızan küçük hasar savuşturma penceresini harcamaz');
    g.can = can;
    gemiyeHasar(w, 'p', 500, -1);
    ok(g.can === can && Math.abs(g.kalkan - g.yapi.maxKalkan * 0.15) < 1 && g.vCd === 9 && g.vPencere === 0, 'savuşturma hasarı yutar, kalkan verir, beklemeyi yarılar');
    gemiyeHasar(w, 'p', 500, -1);
    ok(g.can < can, 'pencere tek vuruşluk');
    const e = evrenKur(5), p = giris(e, 'sv', 'SV', () => deneyimli('SV')), gs = e.sistemler[p.sistem].gemiler.sv;
    evrenNiyet(e, 'sv', { t: 'gemiV' });
    ok(gs.vPencere === 0.35, "Saka'nın V'si savuşturma penceresi açar");
    for (let i = 0; i < 8; i++) evrenAdim(e, dt);
    ok(gs.vPencere === 0 && gs.vCd > 9, 'tutturulamayan savuşturma yalnız hız atağıdır');
}

// ---------------------------------------------------------------- hikâye adımları, kayıt surum 5
{
    const ky = yeniKayit('E');
    ky.izgara = ky.izgara.slice(0, 3);   // oyuncunun kendi dizilimi, başlangıçtan farklı
    const e4 = kayitDuzelt({ ...ky, surum: 4, hikaye: 2, han: 'Alay Han' });
    ok(e4.surum === 13 && ADIMLAR[e4.hikaye].kod === 'muhur' && e4.han === 'Alay Han' && e4.parcalar.length === 4, 'surum 4 kaydı aynı adımda, parçaları ve hanıyla');
    ok(ADIMLAR[kayitDuzelt({ ...yeniKayit('E'), surum: 4, hikaye: 0 }).hikaye].kod === 'yagma', 'eski kayıt açılışa düşmez');
    ok(ADIMLAR[kayitDuzelt({ ...yeniKayit('E'), surum: 4, hikaye: 5 }).hikaye].kod === 'sir', 'perdeyi bitirmiş eski kayıt sonda kalır');
    ok(JSON.stringify(kayitDuzelt(JSON.parse(JSON.stringify(e4)))) === JSON.stringify(e4) && e4.izgara.length === 3, 'surum 5 kaydı ikinci okumada kaymaz, ızgarası sıfırlanmaz');
    ok(ADIMLAR[yeniKayit().hikaye].kod === 'uyanis', 'yeni pilot açılışta');
    ok(['yagma', 'yuk', 'sir'].every(k => ADIMLAR[adimNo(k)].telsiz), 'üç büyük an telsizden söylenir');
    ok(ADIMLAR.every((a, i) => !a.telsiz || TELSIZ[adimBak({ hikaye: i }).telsiz!]?.length > 0), 'telsiz kodu olan her adımın metni var');
    ok(Object.values(TELSIZ).flat().every(q => q.kim && q.soz.length <= 130 && !/[!]/.test(q.soz) && !/ br\b/.test(q.soz)), 'telsiz sözü kısa, ünlemsiz ve oyun birimi içermez');
    let hata = false;
    try { adimNo('yok'); } catch { hata = true; }
    ok(hata, 'bilinmeyen adım kodu hemen hata verir');
    const ea = evrenKur(40), p = giris(ea, 'g', 'G', () => deneyimli('G'));
    evrenNiyet(ea, 'g', { t: 'god', k: 'adim', a: ['iz'] });
    ok(ADIMLAR[p.kayit.hikaye].kod === 'iz', 'GOD adım atlatır');
}

// ---------------------------------------------------------------- Sultanhanı dış bölgede
{
    const sh = sistemUret(HANLAR[0]), dis = sh.planets[sh.planets.length - 1];
    ok(sh.hanOrbit!.parent === dis.id && hipot(sh.hanPos!.x, sh.hanPos!.z) > 200_000, 'Sultanhanı sistemin dış bölgesinde');
    for (const t of [0, 3_600, 14_400, 28_800]) {
        sistemKonumlari(sh, t);
        for (const m of dis.moons) ok(hipot(m.pos.x - sh.hanPos!.x, m.pos.z - sh.hanPos!.z) > 6_000, 'han aylarla çakışmaz');
    }
    sistemKonumlari(sh, 0);
    ok(sistemUret(HANLAR[1]).hanOrbit!.parent === 'p1', 'öteki hanlar yerinde');
    ok(JSON.stringify(sh.planets) === JSON.stringify(generateSystem(HANLAR[0].tohum, HANLAR[0].yildiz, true).planets), 'gezegenler değişmez');
    const yg = hikayeKonumu(sh, 'Sultanhanı/yagma'), yu = hipot(yg.x - sh.hanPos!.x, yg.z - sh.hanPos!.z);
    ok(yu > 20_000 && yu < 40_000 && hipot(yg.x, yg.z) < SISTEM_YARICAPI * 1.1, `yağma yeri hanın yakınında, sistemin içinde (${Math.round(yu)} br)`);
}

// ---------------------------------------------------------------- denetçi bulguları (2026-12-16)
{
    const koyY = (e: Evren, id: string, ad: string) => { const q = giris(e, id, ad, () => ({ ...yeniKayit(ad), hikaye: adimNo('yagma') })); e.sistemler['Sultanhanı'].gemiler[id].olumsuz = true; return q; };
    const e = evrenKur(90), a = koyY(e, 'a', 'A'), b = koyY(e, 'b', 'B'), s = e.sistemler['Sultanhanı'];
    const kos = (sn: number) => { for (let i = 0; i < sn * D.TICK_HZ; i++) { for (const q of s.bolgeler.values()) q.dunya.olaylar.length = 0; evrenAdim(e, dt); } };
    const y = hikayeKonumu(s.sys, 'Sultanhanı/yagma'), oku = (id: string, p: typeof a) => {
        for (const q of aktifBolge(s, p)!.sahne!.dekor.filter(r => r.tur === 'kervan')) { Object.assign(s.gemiler[id], { x: q.x + 80, z: q.z }); kos(0.1); }
    };
    Object.assign(s.gemiler.a, { x: y.x + 900, z: y.z }); kos(0.2); oku('a', a);
    hepsiniOldur(aktifBolge(s, a)!.dunya); kos(3);
    Object.assign(s.gemiler.b, { x: y.x + 700, z: y.z }); kos(0.2);
    aktifBolge(s, a)!.dunya.dusenler.length = 0; kos(14);
    ok(a.kayit.hikaye > adimNo('yagma') && b.kayit.hikaye === adimNo('yagma') && aktifBolge(s, b)!.dunya.dusmanlar.some(q => !q.olu && q.tur === 'boss'), 'boss öldükten sonra gelen arkadaşa sahne yeniden kurulur');
    oku('b', b); hepsiniOldur(aktifBolge(s, b)!.dunya); kos(0.2); aktifBolge(s, b)!.dunya.dusenler.length = 0; kos(1);
    ok(b.kayit.hikaye > adimNo('yagma'), 'geç gelen de adımı bitirir');
    evrenNiyet(e, 'a', { t: 'halkaAktar', hedefId: 'constructor', halkaId: halkaEkle(a.kayit, 'derin').id });
    ok(a.kayit.halkalar.length === 2, 'uydurma pilot kimliği sunucuyu düşürmez');
}
{
    const e = evrenKur(41), p = giris(e, 'k', 'K', () => yeniKayit('K')), s = e.sistemler[p.oda], g = s.gemiler.k;
    const kos = (sn: number) => { for (let i = 0; i < sn * D.TICK_HZ; i++) evrenAdim(e, dt); };
    p.kayit.hikaye = adimNo('taktik'); g.olumsuz = true; kos(0.2);
    const w = aktifBolge(s, p)!.dunya; g.x += 2_600; kos(45);
    ok(w.dusmanlar.some(q => !q.olu && hipot(q.x - g.x, q.z - g.z) < 600), 'ilk düşman uzaktaki pilotu bırakmaz');
}
for (const tur of ['bekci', 'boss'] as const) {
    const w = sistemKur({ tohum: 71, seviye: 1, tur: 'savas', bos: true }), g = gemiEkle(w, 'b', 'B', yapiOf(donanimli('B')));
    const d = objDusmanDogur(w, tur, g.x, g.z + 230, 'b'); d.cd = 0; d.saldiriT = 99; adim(w, dt);
    const h = w.mermiler.map(m => m.hasar), orta = h[(h.length - 1) / 2];
    ok(Math.abs(orta - d.hasar * 1.5) < 0.01 && Math.abs(h.reduce((a, b) => a + b, 0) - d.hasar * 2.1) < 0.01, `${tur}: yelpazenin ortası tam vurur (${h.map(q => (q / d.hasar).toFixed(2)).join(' ')})`);
}
{
    // Açılış: ilk görev bitmeden gidilemeyen karşılaşma ne panoda ne taramada; kaçırılan hediye yanaşınca verilir
    const e = evrenKur(43), p = giris(e, 'm', 'M', () => yeniKayit('M')), s = e.sistemler[p.oda], g = () => s.gemiler.m, olay: string[] = [];
    const kos = (sn: number) => { for (let i = 0; i < sn * D.TICK_HZ; i++) { evrenAdim(e, dt); for (const o of s.olaylar) if (o[0] === 's') olay.push(o[1]); s.olaylar.length = 0; } };
    kos(0.1); Object.assign(g(), { x: 30_000, z: 0 }); kos(0.1);
    darbe(e, s, p); kos(0.1);
    ok(!olay.some(o => o.includes('sinyal')), 'açılışta tarama görünmeyecek sinyali duyurmaz');
    // Açılışta ölen hiçbir şey kaybetmez; adım ve hediye korunur
    const ac = acilisNoktasi(s.sys);
    p.kayit.hikaye = adimNo('enkaz'); Object.assign(g(), { x: ac.x, z: ac.z }); kos(0.1);
    const enk = aktifBolge(s, p)!.sahne!.dekor[0]; Object.assign(g(), { x: enk.x + 100, z: enk.z }); kos(0.1);
    Object.assign(g(), { x: 30_000, z: 0 }); kos(0.1);
    evrenNiyet(e, 'm', { t: 'god', k: 'parca', a: ['lazer', '3'] }); evrenNiyet(e, 'm', { t: 'god', k: 'kaybet' }); kos(D.DOGUS_SURESI + 0.2);
    ok(p.kayit.parcalar.filter(q => q.tur === 'coklu').length === 1 && p.kayit.parcalar.some(q => q.n === 3) && p.kayit.hikaye === adimNo('izgara'), 'açılışta ölünce bulunan kalır; hediye ve adım korunur');
    const q = giris(e, 'n', 'N', () => ({ ...yeniKayit('N'), hikaye: adimNo('isik') })), sh = e.sistemler['Sultanhanı']; kos(0.1);
    Object.assign(sh.gemiler.n, { x: sh.sys.hanPos!.x, z: sh.sys.hanPos!.z + 500 }); kos(0.1);
    ok(q.hanIcinde && q.kayit.parcalar.filter(r => r.tur === 'coklu').length === 1, 'açılışı atlayan pilot hediyeyi yanaşınca alır');
    ok(!!q.pano && !q.pano.some(k => k.hedefTur === 'obj'), 'pano ilk görevden önce gidilemeyen karşılaşma vermez');
}

// ---------------------------------------------------------------- yıldız kimliği ve bir kerelik duraklar
{
    ok(new Set(YILDIZLAR.map(y => KIMLIK[y.kind].maden)).size === 7, 'yedi sınıf, yedi ayrı maden');
    const zn = [0, 0, 0, 0], uclu = new Set<string>();
    for (const s of galaksi()) {
        zn[sistemMadeni(s).zengin]++;
        const t = sistemKarsilasmalari(s).filter(q => q !== 'karaborsa' && q !== 'yapi');
        if (t.length !== 3 || new Set(t).size !== 3) ok(false, `${s.kod}: üç ayrı karşılaşma`);
        uclu.add([s.yildiz, ...t.sort()].join());
    }
    const pay = zn.map(q => q / galaksi().length);
    ok(pay[3] > 0.05 && pay[3] < 0.08 && pay[2] > 0.26 && pay[2] < 0.33, `zengin damar seyrek (${pay.slice(1).map(q => q.toFixed(3))})`);
    ok(uclu.size >= 28, `sistemler birbirinden ayrılır (${uclu.size} farklı birleşim)`);
    ok(sistemKarsilasmalari(HANLAR[0]).join() === 'arena,kule,kervan' && sistemMadeni(HANLAR[0]).tur === 'kukurt', 'Sultanhanı\'nın kimliği sabit');

    const e = evrenKur(5, true, 1000), k = komsular(HANLAR[0]).find(s => !s.han)!;
    giris(e, 'a', 'A', () => deneyimli('A'));
    const kos = (sn: number) => { for (let i = 0; i < sn * D.TICK_HZ; i++) adimla(e, dt); };
    const sic = (kod: string) => { evrenNiyet(e, 'a', { t: 'god', k: 'yakit', a: ['100'] }); evrenNiyet(e, 'a', { t: 'sicra', kod }); kos(SICRAMA_HAZIRLIK + SICRAMA_YOLU + 0.3); e.sistemler[kod].gemiler.a.olumsuz = true; };
    const turler = () => e.sistemler[k.kod].objektifler.map(o => o.tur), gitGel = () => { sic('Sultanhanı'); kos(YER_OMRU + 1); sic(k.kod); return turler().join(); };
    sic(k.kod); const hepsi = turler();
    e.sistemler[k.kod].objektifler[0].durum = 'tamam'; kos(0.1);
    ok(gitGel() === hepsi.slice(1).join() && bitenler(e).join() === `${k.kod}|${hepsi[0]}`, 'biten karşılaşma yarım saat geri gelmez');
    e.zaman += DILIM_SN; ok(gitGel() === hepsi.join() && bitenler(e).length === 0, 'sonra yeniden kurulur');

    // Muhafız da bir kerelik: balon kapanıp açılınca doğmaz, dilim dönünce doğar
    const poi = `${k.kod}/1`, git_ = () => { const s = e.sistemler[k.kod], q = odaPoiListesi(s).find(x => x.kod === poi)!; Object.assign(s.gemiler.a, { x: q.x + 900, z: q.z, hiz: 0, vx: 0, vz: 0, scGaz: 0, hedef: null, olumsuz: true }); kos(0.2); return s.bolgeler.get(poi)!.dunya; };
    const boss = () => git_().dusmanlar.some(q => q.tur === 'boss' && !q.olu);
    ok(boss(), 'gezegende bölge muhafızı var');
    hepsiniOldur(git_()); kos(0.2);
    ok(bitenler(e).includes(`${k.kod}|muhafiz/${poi}`) && bitenler(e).includes(`${k.kod}|muhafiz`), 'yenilen muhafız yazılır');
    sic('Sultanhanı'); kos(YER_OMRU + 1); sic(k.kod);
    ok(!boss(), 'yenilen muhafız yarım saat geri gelmez');
    sic('Sultanhanı'); kos(YER_OMRU + 1); e.zaman += DILIM_SN; sic(k.kod);
    ok(boss(), 'sonra yeniden doğar');
}

// ---------------------------------------------------------------- düşman ve ganimet yıldızın huyundan
{
    const payi = (sinif: StarType, f: (t: TurId) => boolean) => { const z = zarci(3); let n = 0; for (let i = 0; i < 20_000; i++) if (f(parcaZarla(z, 6, 0, false, KIMLIK[sinif].egilim).tur)) n++; return n / 20_000; };
    const silah = (t: TurId) => TURLER[t].sinif === 'silah', koruma = (t: TurId) => t === 'kalkan' || t === 'zirh';
    ok(payi('kizil_dev', silah) > 1.5 * payi('sari', silah) && payi('beyaz', koruma) > 1.5 * payi('sari', koruma), 'sınıfın ganimet eğilimi hissedilir');
    ok(D.ELIT_PARCA === 0.025 && D.KUCUK_PARCA === 0.00075 && D.ENKAZ_PARCA === 0.015 && D.BOSS_PARCA === 0.0625 && !('PLAKA_BOSS' in D) && !('OTO_BOSS' in D), 'düşman düşme şansları -%50 ve ayrı parça zarı yok');
    // Tüm düşebilen ekipmanların ağırlığı eşit (1); özel oranlı eşyalar en yakın renk kademesinde (minNadirlik)
    ok(Object.values(TURLER).every(t => t.lanetli ? t.agirlik === 0 : t.agirlik === 1), 'hiçbir ekipmanın ayrı düşme ağırlığı yok');
    // Yeşil üstü her nadirlik (Mavi, Mor, Turuncu) her seviyede ayrı ayrı %50 azaltılmış
    const d1 = renkDagilimi(1, 0), d5 = renkDagilimi(5, 0), d6 = renkDagilimi(6, 0);
    ok(Math.abs(d1[2] - 1.5) < 1e-9 && Math.abs(d5[2] - 9) < 1e-9 && Math.abs(d5[3] - 3.5) < 1e-9 && Math.abs(d5[4] - 1) < 1e-9 && Math.abs(d6[2] - 9.5) < 1e-9 && Math.abs(d6[3] - 1.5) < 1e-9, 'Yeşil üstü her renk ayrı ayrı %50 daha nadir');
    // Özel eşyalar yalnız kendi renk kademesinde eşit havuzdan düşer
    const gor = (n: 0 | 1 | 2 | 3 | 4) => { const s = new Set<TurId>(), z = zarci(99 + n); for (let i = 0; i < 4000; i++) s.add(turZarla(z, 6, n)); return s; };
    const g0 = gor(0), g2 = gor(2), g3 = gor(3), g4 = gor(4);
    ok(!g0.has('kopru') && !g0.has('otomatik'), 'Gri havuzda Mavi/Mor/Turuncu özel eşyalar düşmez');
    ok(!g2.has('kopru') && !g2.has('otomatik'), 'Mavi havuzda Mor ve Turuncu eşyalar düşmez');
    ok(g3.has('kopru') && g3.has('yukseltici') && g3.has('kalite') && !g3.has('otomatik'), 'Mor havuzda Bağlayıcı/Yükseltici/Ayarlayıcı eşit havuzdan düşer');
    ok(g4.has('otomatik'), 'Turuncu havuzda Otomatik Ateşleyici eşit havuzdan düşer');
    const rTest = zarci(55); let mavi = 0;
    for (let i = 0; i < 20_000; i++) if (renkZarla(rTest, 5, 0) === 2) mavi++;
    ok(Math.abs(mavi / 20_000 - 0.09) < 0.01, `seviye 5 Mavi düşme oranı ~%9 (${(mavi / 200).toFixed(2)}%)`);
    const uzman = (sinif: StarType, t: string) => { let n = 0; for (let i = 0; i < 40; i++) n += sistemKur({ tohum: i, seviye: 8, tur: 'savas', biyom: 'kayalik', sinif }).dusmanlar.filter(d => d.tur === t).length; return n; };
    ok(uzman('turuncu', 'yuva') > 0 && uzman('sari', 'yuva') === 0 && uzman('kizil_dev', 'topcu') > uzman('sari', 'topcu'), 'uzman düşman yıldızdan gelir');
}

// ---------------------------------------------------------------- rota Halka'ya uyar, duraklar seçilir
{
    for (const m of [1700, 2000, 2300, 2700]) for (let i = 0; i < 17; i++) { const r = rota(HANLAR[i], HANLAR[i + 1], m); ok(r && r.every((s, k) => !k || uzaklik(r[k - 1], s) <= m), `menzil ${m}: ${HANLAR[i].kod} → ${HANLAR[i + 1].kod} gerçekten sıçranır`); }
    const r0 = rota(HANLAR[0], HANLAR[1])!, beyaz = (s: Sistem) => s.yildiz === 'beyaz', d0 = durakSec(r0, beyaz), kac = (r: readonly Sistem[]) => r.slice(1, -1).filter(beyaz).length;
    ok(d0.length === r0.length && d0[0] === r0[0] && d0[d0.length - 1] === HANLAR[1] && d0.every((s, i) => !i || uzaklik(d0[i - 1], s) <= GK.SICRAMA), 'durak değişir, sıçrama sayısı ve uçlar değişmez');
    ok(kac(d0) > kac(r0) && rotaYakiti(d0, 100).gerek - rotaYakiti(r0, 100).gerek <= 6, 'bir Beyaz Cüce fazlası birkaç Öz');
    const uc = rota(HANLAR[0], HANLAR[1], 2000, 4000)!;
    ok(uzaklik(uc[0], uc[1]) <= 4000 && uc.slice(2).every((s, k) => uzaklik(uc[k + 1], s) <= 2000) && uc.length <= r0.length, 'aşırı yüklü Halka yalnız ilk sıçramayı uzatır');
    ok(rotaYakiti([HANLAR[0], HANLAR[1], HANLAR[0]], 1e9, 40).yeter === 1, 'yoldaki istasyon Halkanın kendi kapasitesi kadar doldurur');
}

// ---------------------------------------------------------------- maden kesesi: kayıt göçü, yerden toplama
{
    const e6 = kayitDuzelt({ ...yeniKayit('x'), surum: 5, hikaye: 5, maden: undefined, muhur: 3 });
    ok(e6.surum === 13 && e6.maden.oniks === 30 && e6.maden.yakut === 0 && !('muhur' in e6), 'üç Aşırı Yük Çekirdeği 30 Oniks olur');
    const bozuk = kayitDuzelt({ ...yeniKayit(), maden: { yakut: -5, elmas: 1.9, kobalt: 'x' } }).maden;
    ok(bozuk.elmas === 1 && bozuk.yakut === 0 && bozuk.kobalt === 0, 'bozuk kese oyunu bozmaz');

    const e = evrenKur(5), p = giris(e, 'm', 'M', () => deneyimli('M')), q = giris(e, 'n', 'N', () => deneyimli('N')), su = e.sistemler['Sultanhanı'], h = su.sys.hanPos!;
    const git = (dx: number) => { for (const id of ['m', 'n']) Object.assign(su.gemiler[id], { x: h.x + dx, z: h.z + 600, hiz: 0, olumsuz: true }); evrenAdim(e, dt); };
    git(0);
    const b = aktifBolge(su, p)!, g = su.gemiler.m, kr = p.kayit.kredi;
    madenBirak(b.dunya, g.x, g.z, 'yakut', 5);
    const satir = sistemDurumPaketi(su, sistemGemileri(su), p, galaksiDurumu(e, p), true).L!.k.find(x => x[4]);
    ok(satir?.[3] === 5 && satir[4] === MADEN_TURLERI.indexOf('yakut') + 1, 'yerdeki madenin türü ve adedi istemciye gider');
    evrenAdim(e, dt);
    ok(p.kayit.maden.yakut === 5 && q.kayit.maden.yakut === 5 && p.kayit.kredi === kr, 'maden keseye girer, yanındakine de aynı kadar; Kredi sayılmaz');
}

// ---------------------------------------------------------------- Laboratuvar: her maden kartın tek satırını değiştirir
{
    const k = donanimli(), z = zarci(9), lz = k.parcalar.find(q => q.tur === 'lazer')!, doldur = (n: number) => { for (const t of MADEN_TURLERI) k.maden[t] = n; };
    doldur(500);
    k.kredi = 50_000;
    const kr0 = k.kredi;
    for (let i = 0; i < 4; i++) yukselt(k, lz.id, z);
    ok(lz.n === 4 && k.maden.yakut === 320 && kr0 - k.kredi === BIRLESTIRME_BEDELI.reduce((a, b) => a + b, 0) && lz.taslar!.length === 2 && !yukselt(k, lz.id, z).tamam, 'griden turuncuya 180 Yakut, dahili yuvaları dolar');
    const c = parcaEkle(k, 'coklu', 2);
    ok(donustur(k, c.id, 1, z).tamam && String(c.tur) !== 'coklu' && TURLER[c.tur].sinif === 'destek' && !TURLER[c.tur].evrensel && c.n === 2 && k.maden.bakir === 488, 'destek başka bir desteğe döner, rengi kalır');
    const ez = parcaEkle(k, 'lazer', 4, { essiz: 'prizma_lazer' });
    ok(!donustur(k, ez.id, 1, z).tamam && k.maden.bakir === 488, 'Eşsiz dönüşmez');
    ok(sekilTasi(k, lz.id, [1, 2], [1, 0]).tamam && JSON.stringify(parcaSekli(lz)) === '[[0,0],[1,0],[0,1],[0,2]]', 'L\'nin ayağı öbür uca taşınır');
    const ir = k.maden.iridyum;
    ok(!sekilTasi(k, lz.id, [0, 1], [2, 0]).tamam && !sekilTasi(k, lz.id, [5, 5], [0, 3]).tamam && !sekilTasi(k, lz.id, [0, 0], [0, 1]).tamam && k.maden.iridyum === ir && ir === 476, 'şekli bölen ya da boş kareden taşıma reddedilir, maden gitmez');
    ok(kayitDuzelt(JSON.parse(JSON.stringify(k))).parcalar.find(q => q.id === lz.id)!.ozelSekil!.length === 4, 'yeni şekil kayıtta kalır');
    // Takılı parçanın şekli yerine sığmayınca ambara iner, gemide üst üste binmez
    doldur(500);
    const t = k.parcalar.find(q => q.tur === 'kalkan' && k.izgara.some(y => y.p === q.id))!;
    while (k.izgara.some(y => y.p === t.id) && k.maden.bakir > 100) donustur(k, t.id, 5, z);
    ok(k.izgara.every(y => !cakismaVar(k, y.p)), 'dönüşen parça başka parçanın üstüne binmez');

    // Niyet: yalnız istasyonda, tanımadığı işi ve bozuk kareyi yok sayar
    const e = evrenKur(3), p = giris(e, 'l', 'L', () => ({ ...deneyimli('L'), kredi: 5_000 })), q = p.kayit.parcalar.find(x => x.tur === 'lazer')!;
    for (const m of MADEN_TURLERI) p.kayit.maden[m] = 50;
    evrenNiyet(e, 'l', { t: 'lab', is: 'yukselt', p: q.id });
    ok(q.n === 1 && p.kayit.maden.yakut === 45, 'istasyonda işlenir');
    evrenNiyet(e, 'l', { t: 'lab', is: 'toString' as 'sekil', p: q.id });
    evrenNiyet(e, 'l', { t: 'lab', is: 'sekil', p: q.id, al: [0.5, 1], koy: ['a', 0] as unknown as [number, number] });
    evrenNiyet(e, 'l', { t: 'lab', is: 'sekil', p: q.id });
    ok(p.kayit.maden.iridyum === 50 && !q.ozelSekil, 'bozuk niyet bir şey harcamaz');
    p.hanIcinde = false;
    evrenNiyet(e, 'l', { t: 'lab', is: 'yukselt', p: q.id });
    ok(q.n === 1, 'uzayda işlenmez');
}

// ---------------------------------------------------------------- kristal damarı ve zincir
{
    const don = (w: Dunya, sn: number) => { for (let i = 0; i < sn * D.TICK_HZ; i++) adim(w, dt); };
    const kir = (w: Dunya, g: Gemi, q: Dusman) => { q.can = 1; g.x = q.x; g.z = q.z + 200; kilitle(w, g, q.id); saldir(w, g, true); for (let i = 0; i < 40 && !q.olu; i++) adim(w, dt); };
    const kur = (tur: MadenTur, boss?: string) => {
        const w = sistemKur({ tohum: 1, seviye: 1, tur: 'savas', bos: !boss, boss, merkezX: 5000, merkezZ: 5000, yariCap: 4800 }), g = gemiEkle(w, 'a', 'A', yapiOf(donanimli()));
        g.olumsuz = true;
        return { w, g, d: damarKur(w, 77, tur, 1, ['topcu', 'mayinci']), tas: (id: number) => w.dusmanlar.find(q => q.id === id)! };
    };
    const { w, g, d, tas } = kur('yakut');
    ok(d.kristal.length === 7 && d.kristal.slice(1).every((id, i) => { const u = hipot(tas(id).x - tas(d.kristal[i]).x, tas(id).z - tas(d.kristal[i]).z); return u > 455 && u < 585; }), 'yedi kristal, 460-580 br arayla');
    const yer0 = tas(d.kristal[3]).x;
    kir(w, g, tas(d.kristal[0]));
    ok(d.zincir === 1 && w.dusmanlar.filter(q => q.parlak).length === 2 && w.dusmanlar.filter(q => q.ofke === 'a').length === 2, 'ilk kırık iki komşuyu parlatır, iki düşman çağırır');
    ok(w.alanlar.some(q => q.sekil === 0 && q.r === 150) && w.dusmanlar.every(q => q.tur !== 'kristal' || q.ofke === null), 'Yakut yeri yakar; kristal kızmaz');
    kir(w, g, w.dusmanlar.find(q => q.parlak)!);
    ok(d.zincir === 2 && (w.kazanc.oz.a ?? 0) >= 1, 'parlayan zinciri uzatır ve Öz verir');
    don(w, 6.2);
    ok(d.zincir === 0 && !w.dusmanlar.some(q => q.parlak) && tas(d.kristal[3]).x === yer0, 'altı saniyede söner; kristal yerinden oynamaz');
    ok((w.kazanc.maden.yakut ?? 0) + w.krediler.filter(q => q.m === 'yakut').reduce((n, q) => n + q.deger, 0) === 2, 'kırılan kristal maden bırakır');
    ok(damarKur(w, 77, 'yakut', 1, ['topcu'], damarMaskesi(d)).kristal.filter(id => id).length === 5, 'kırılanlar yarım saat geri gelmez');

    const b = kur('yakut', 'Erra');
    kir(b.w, b.g, b.w.dusmanlar.find(q => q.tur === 'boss')!);
    ok(b.w.faz === 'sandik' && b.w.dusmanlar.filter(q => q.tur === 'kristal').length === 7, 'muhafız ölünce balon temizlenir, kristaller kalır');
    hepsiniOldur(b.w); adim(b.w, dt);
    ok(b.w.dusmanlar.length === 7, 'kristal düşman sayılmaz');

    // Her yıldızın tepkisi ayrı
    const tepki = (tur: MadenTur) => { const x = kur(tur), z0 = x.tas(x.d.kristal[0]); kir(x.w, x.g, z0); return { ...x, z0 }; };
    const ko = tepki('kobalt').w.alanlar[0], ba = tepki('bakir'), ir = tepki('iridyum'), on = tepki('oniks');
    ok(ko.sekil === 2 && ko.r === 55 && ba.w.dusmanlar.filter(q => q.ofke === 'a').length === 3, 'Kobalt en yakın kristale yıldırım; Bakır kendi Gezginini çıkarır');
    const u0 = hipot(ir.g.x - ir.z0.x, ir.g.z - ir.z0.z); don(ir.w, 1);
    ok(u0 - hipot(ir.g.x - ir.z0.x, ir.g.z - ir.z0.z) > 70, 'İridyum çeker');
    ok(on.w.dusmanlar.some(q => q.tur === 'topcu' || q.tur === 'mayinci') && (don(on.w, 4.6), on.d.zincir === 0), 'Oniks ilk kırıkta uzman çağırır, daha çabuk söner');
}
// karşılaşma damarın üstüne binmez: kendi balonu gemiyi kuşağınkinden alır, kristaller kaybolurdu
{
    let enYakin = Infinity;
    for (const s of galaksi().filter((_, i) => i % 400 === 0)) {
        const sys = sistemUret(s);
        for (const b of sys.belts) for (const o of sistemObjektifleriKur(sys, s, OBJ_TURLERI)) enYakin = Math.min(enYakin, hipot(o.x - b.pos.x, o.z - b.pos.z));
    }
    ok(enYakin > 8_000, `kuşağa en yakın karşılaşma ${Math.round(enYakin)} br ötede`);
}
// kuşak balonunda: kırılanlar yarım saatlik kayda yazılır
{
    const e = evrenKur(5, true, 1e6), p = giris(e, 'm', 'M', () => deneyimli('M')), su = e.sistemler['Sultanhanı'], poi = odaPoiListesi(su).find(q => q.tur === 'kusak')!;
    const git2 = () => { Object.assign(su.gemiler.m, { x: poi.x, z: poi.z, hiz: 0, olumsuz: true }); for (let i = 0; i < 4; i++) evrenAdim(e, dt); return aktifBolge(su, p)!; };
    const b = git2(), d = b.dunya.damarlar[0], anahtar = `Sultanhanı|damar/${poi.kod}`;
    ok(b.kod === poi.kod && b.dunya.damarlar.length === 1 && d.tur === 'kukurt', 'her kuşakta yıldızın madeninden bir damar');
    const vur = (n: number) => { for (const id of d.kristal.filter(q => q).slice(0, n)) { const q = b.dunya.dusmanlar.find(r => r.id === id)!; Object.assign(su.gemiler.m, { x: q.x, z: q.z + 200 }); q.can = 1; evrenNiyet(e, 'm', { t: 'kilit', id }); evrenNiyet(e, 'm', { t: 'saldir', ac: true }); for (let i = 0; i < 60 && !q.olu; i++) evrenAdim(e, dt); } };
    vur(2); evrenAdim(e, dt);
    ok(e.biten.get(anahtar)![1] === damarMaskesi(d) && !bitenler(e).includes(anahtar), 'kırılanlar yazılır; kristal kaldıkça damar bitmiş sayılmaz');
    const pk = sistemDurumPaketi(su, sistemGemileri(su), p, galaksiDurumu(e, p), false);
    ok(pk.dm?.[0] === MADEN_TURLERI.indexOf('kukurt') + 1 && pk.dm[4] === 5 && pk.e.filter(q => q[1] === 12).length === 5, 'damar ve kristaller istemciye gider');
    vur(7); evrenAdim(e, dt);
    ok(bitenler(e).includes(anahtar), 'yedisi de kırılınca damar biter');
    su.bolgeler.delete(poi.kod);
    ok(!git2().dunya.damarlar[0].kristal.some(q => q), 'kuşağa dönünce boş');
    e.zaman += DILIM_SN; su.bolgeler.delete(poi.kod);
    ok(git2().dunya.damarlar[0].kristal.every(q => q), 'yarım saat sonra yeniden dolu');
}

// ---------------------------------------------------------------- ekli düşmanlar
{
    const sik = (sv: number) => { const z = zarci(5), c = [0, 0, 0]; for (let i = 0; i < 20_000; i++) c[nadirZarla(z, sv)]++; return c.map(q => q / 20_000); };
    const [, m1, r1] = sik(1), [, m21, r21] = sik(21);
    ok(r1 === 0 && Math.abs(m1 - 0.11) < 0.01 && Math.abs(m21 - 0.30) < 0.015 && Math.abs(r21 - 0.12) < 0.01, `seyrek başlar, düz artar (${m1.toFixed(2)} → ${m21.toFixed(2)})`);
    ok(ekCoz(ekMaskesi(['korlu', 'onder'])).join() === 'korlu,onder' && EK_SIRA.length === 10 && new Set(EK_SIRA).size === 10, 'ek maskesi gidip gelir');
    const z = zarci(8);
    let yildizdan = 0, ayni = 0;
    for (let i = 0; i < 4000; i++) { const l = ekZarla(z, 'beyaz', 2); if (l[0] === l[1]) ayni++; if (KIMLIK.beyaz.ek.includes(l[0])) yildizdan++; }
    ok(yildizdan / 4000 > 0.65 && ayni === 0, 'ekler çoğunlukla yıldızın havuzundan, aynısı iki kez gelmez');
    let lider = 0, grup = 0;
    for (let tohum = 1; tohum <= 12; tohum++) {
        const w = sistemKur({ tohum, seviye: 12, tur: 'savas', sinif: 'kizil_dev' }), muhafiz = w.dusmanlar.find(q => q.tur === 'boss')!;
        for (const gr of new Set(w.dusmanlar.filter(q => q.tur !== 'boss').map(q => q.grup))) { const n = w.dusmanlar.filter(q => q.grup === gr && q.n).length; ok(n <= 1, 'grupta en çok bir lider'); grup++; lider += n; }
        ok(muhafiz.ek?.join() === 'korlu' && !muhafiz.n, 'muhafızın eki yalnız yıldızın havuzundan; Patlayan ona verilmez');
    }
    ok(lider / grup > 0.2 && lider / grup < 0.45, `12. seviyede grupların ${Math.round(lider / grup * 100)}%'inde lider`);
    ok(sistemKur({ tohum: 4, seviye: 1, tur: 'savas', sinif: 'sari' }).dusmanlar.find(q => q.tur === 'boss')!.ek === undefined, 'ilk seviyelerin muhafızı eksiz');

    // Güçlenme, ağ ve ödül
    const dur = (ek: EkId[], tur: Dusman['tur'] = 'avci', x = 400) => { const s = bosSistem(5), d = koy(s.w, tur, s.g.x + x, s.g.z); d.ofke = 'a'; nadirYap(d, ek.length as 1 | 2, ek); s.g.olumsuz = true; return { ...s, d }; };
    const vur = (w: Dunya, g: Gemi, d: Dusman) => { g.x = d.x; g.z = d.z + 200; kilitle(w, g, d.id); saldir(w, g, true); for (let i = 0; i < 60 && !d.olu; i++) { w.olaylar.length = 0; adim(w, dt); } };
    {
        const { w, g, d } = dur(['korlu', 'onder'], 'suru');
        ok(Math.abs(d.maxCan - D.GEZGIN.can * 4) < 1 && Math.abs(d.hasar - D.GEZGIN.hasar * 1.3) < 0.01, 'iki ekli Gezgin: can ×4, hasar ×1,3');
        w.gemiler.a = g;
        ok(!suruCoz(suruKodla(w).buffer as ArrayBuffer)!.id.includes(d.id), 'ekli Gezgin sürü karesinde değil');
    }
    const odul = (n: 0 | 1 | 2) => { const { w, g } = bosSistem(1), d = koy(w, 'avci', g.x + 200, g.z); w.sinif = 'kizil_dev'; g.olumsuz = true; if (n) nadirYap(d, n, n === 1 ? ['onaran'] : ['onaran', 'ceken']); d.can = 1; let maden = 0, kredi = 0; kilitle(w, g, d.id); saldir(w, g, true); for (let i = 0; i < 60; i++) { adim(w, dt); } maden = (w.kazanc.maden.yakut ?? 0) + w.krediler.filter(q => q.m === 'yakut').reduce((a, q) => a + q.deger, 0); kredi = w.kazanc.kredi + w.krediler.filter(q => !q.m).reduce((a, q) => a + q.deger, 0); return [maden, kredi]; };
    const [o0, o1, o2] = [odul(0), odul(1), odul(2)];
    ok(o0[0] === 0 && o1[0] === 1 && o2[0] === 4 && Math.abs(o1[1] / o0[1] - 2) < 0.15 && Math.abs(o2[1] / o0[1] - 4) < 0.15, `lider maden ve Kredi bırakır (${o1.join('/')}, ${o2.join('/')})`);

    // Saldırı ve hareket
    {
        const { w, d } = dur(['atilgan']); d.ekT = 0; don(w, 0.1);
        const s = w.alanlar.find(q => q.sekil === 2 && q.sahip === d.id)!;
        ok(s && s.kalan > 0.7, 'Atılgan önce şeridini gösterir');
        don(w, 1);
        ok(hipot(d.x - s.x2, d.z - s.z2) < 40 && d.sersem! > 0.5, 'ucuna varır ve sersemler');
    }
    { const { w, d } = dur(['atilgan']); d.ekT = 0; don(w, 0.1); const x0 = d.x; w.alanlar.length = 0; don(w, 1); ok(Math.abs(d.x - x0) < 200, 'şeridi bozulan Atılgan atılamaz'); }
    { const { w, g } = dur(['ceken'], 'avci', 300), x0 = g.x; don(w, 1); ok(g.x - x0 > 45 && g.x - x0 < 65, `Çeken saniyede 55 br çeker (${Math.round(g.x - x0)})`); }
    { const { w, d } = dur(['catalli'], 'avci', 200); d.cd = 0; don(w, 0.06); ok(w.mermiler.length === 3, 'Çatallı üçlü yelpaze atar'); }
    { const { w, d } = dur(['korlu'], 'avci', 200); d.cd = 0; let yanan = 0; don(w, 3, () => { yanan = Math.max(yanan, w.alanlar.filter(q => q.r === 85).length); }); ok(yanan >= 1 && yanan <= 3, 'Korlu mermi bittiği yeri yakar, yanan yer kendini yakmaz'); }
    { const { w, d, g } = dur(['donduran'], 'avci', 200); g.olumsuz = false; d.cd = 0; don(w, 0.8); ok((g.bagliT ?? 0) > 0.5, 'Donduran vuruşu yavaşlatır'); }

    // Savunma, aura ve ölüm
    {
        const { w, d } = dur(['kabuklu']), tam = d.kabuk!;
        ok(Math.abs(tam - d.maxCan * 0.35) < 1, 'kabuk canın %35\'i');
        const v = tam / 10, yakin = (x: number, y: number) => Math.abs(x - y) < 1e-6;
        ok(yakin(ekHasar(d, v, null), v * 0.3) && yakin(d.kabuk!, tam - v), 'kabuk varken gövdeye vuruşun %30\'u işler, kabuk tamamını yer');
        ekHasar(d, v, { tur: 'roket' } as SilahYapi);
        ok(yakin(d.kabuk!, tam - 4 * v), 'Roket kabuğu üç kat soyar');
        don(w, 6.5);
        ok(d.kabuk === tam, 'altı saniye vurulmazsa yenilenir');
        ekHasar(d, tam * 2, null);
        ok(d.kabuk === 0 && ekHasar(d, 100, null) === 100, 'kabuk bitince gövde açıkta');
    }
    { const { w, d } = dur(['onaran']); d.can = d.maxCan * 0.5; d.vurulmaT = 0; don(w, 2); ok(d.can === d.maxCan * 0.5, 'Onaran hemen onarmaz'); don(w, 1.5); ok(d.can > d.maxCan * 0.53 && d.can < d.maxCan * 0.6, 'sonra saniyede %6'); }
    {
        const { w, g, d } = dur(['onder']), y = koy(w, 'avci', d.x + 100, d.z);
        y.ofke = 'a'; don(w, 0.1);
        ok((y.coskun ?? 0) > 0 && !(d.coskun ?? 0), 'Önder yandaşını coşturur');
        d.can = 1; vur(w, g, d);
        ok(y.sersem! > 2, 'ölünce yandaşı sersemler');
    }
    {
        const { w, g, d } = dur(['patlayan']), y = koy(w, 'suru', d.x + 80, d.z);
        y.hiz = 0; d.can = 1; vur(w, g, d);
        ok(w.alanlar.some(q => q.r === 190 && q.herkese), 'Patlayan yerinde alan bırakır');
        const c0 = y.can; don(w, 1.6);
        ok(y.can < c0, 'patlama düşmana da işler');
    }
    {
        const { w, g, d } = dur(['bolunen']); d.can = 1; const n0 = w.dusmanlar.length;
        vur(w, g, d); don(w, 0.1);
        ok(w.dusmanlar.length === n0 + 1 && w.dusmanlar.filter(q => q.tur === 'suru').every(q => !q.ek), 'Bölünen iki Gezgin bırakır, onlar bölünmez');
    }
    // Ağ: ekli küçük düşman büyük listede, GOD koyar
    {
        const e = evrenKur(5), p = giris(e, 'm', 'M', () => deneyimli('M')), su = e.sistemler['Sultanhanı'], poi = odaPoiListesi(su).find(q => q.tur === 'kusak')!;
        for (let i = 0; i < 4; i++) { Object.assign(su.gemiler.m, { x: poi.x, z: poi.z, hiz: 0, olumsuz: true }); evrenAdim(e, dt); }
        evrenNiyet(e, 'm', { t: 'god', k: 'ek', a: ['korlu', 'onder'] });
        const satir = sistemDurumPaketi(su, sistemGemileri(su), p, galaksiDurumu(e, p), false).e.find(q => q[1] === 14)!;
        ok(satir && satir[8] === 2 && ekCoz(satir[9]!).join() === 'korlu,onder', 'GOD ek; rengi ve ekleri istemciye gider');
    }
}

// ---------------------------------------------------------------- sinyaller: yarım saatlik fırsatlar
/** Denetim için: pilotu istediği sisteme sıçratır. */
function gotur(e: Evren, id: string, kod: string): SistemOdasi {
    const p = e.pilotlar[id];
    evrenNiyet(e, id, { t: 'god', k: 'yakit', a: ['100'] });
    p.sicrama = kod;
    e.sistemler[p.sistem].gemiler[id].sarj = 0;
    for (let i = 0; i < (SICRAMA_YOLU + 0.3) * D.TICK_HZ; i++) adimla(e, dt);
    const su = e.sistemler[kod];
    su.gemiler[id].olumsuz = true;
    return su;
}
const Z0 = 1_797_000_000;
{
    const aktif = galaksi().filter(s => sistemSinyali(s, Z0)), s0 = aktif[0], q0 = sistemSinyali(s0, Z0)!;
    ok(aktif.length > galaksi().length * 0.013 && aktif.length < galaksi().length * 0.017 && aktif.every(s => !s.han), `sistemlerin %1,5'i (${aktif.length})`);
    ok(sistemSinyali(s0, Z0 + q0.kalan - 1)?.tur === q0.tur && sistemDilimi(s0, Z0 + q0.kalan + 1) === sistemDilimi(s0, Z0) + 1, 'süresi bitene dek aynı sinyal');
    ok(aktif.filter(s => Math.abs(sistemSinyali(s, Z0)!.kalan - q0.kalan) < 5).length < 20, 'hepsi birden sönmez');
    const dolu = [...new Set([...Object.values(HIKAYE_YERLERI).map(y => y.sistem), ...GOREVLER.map(q => q.sistem)])].map(k => sistemBul(k)!);
    ok(dolu.length > 4 && dolu.every(s => Array.from({ length: 400 }, (_, i) => sistemSinyali(s, Z0 + i * DILIM_SN)).every(q => !q)), 'hikâye ve görev sistemlerinde sinyal çıkmaz');

    const han = HANLAR[0], bul = (tur: string) => aktif.filter(s => sistemSinyali(s, Z0)!.tur === tur && sistemSinyali(s, Z0)!.kalan > 600 && uzaklik(han, s) < 16_000).sort((a, b) => uzaklik(han, a) - uzaklik(han, b))[0];
    const kur = (tur: string) => { const e = evrenKur(5, true, Z0), s = bul(tur); for (const id of ['a', 'b']) { giris(e, id, id.toUpperCase(), () => deneyimli(id)); gotur(e, id, s.kod); } return { e, s, su: e.sistemler[s.kod], a: e.pilotlar.a, b: e.pilotlar.b, bitti: () => bitenler(e).includes(`${s.kod}|sinyal`) }; };
    const yerles = (su: SistemOdasi, x: number, z: number) => { Object.assign(su.gemiler.a, { x, z, hiz: 0, hedef: null }); Object.assign(su.gemiler.b, { x: x + 60, z, hiz: 0, hedef: null }); };
    const kos = (e: Evren, sn: number) => { for (let i = 0; i < sn * D.TICK_HZ; i++) evrenAdim(e, dt); };

    // Parlak Damar: bir kademe zengin, iki kat maden, tam zincirde +10 Öz
    {
        const { e, s, su, a, b, bitti } = kur('damar'), poi = odaPoiListesi(su).find(q => q.tur === 'kusak')!;
        yerles(su, poi.x, poi.z); kos(e, 0.2);
        const w = aktifBolge(su, a)!.dunya, d = w.damarlar[0];
        ok(d.zengin === Math.min(3, sistemMadeni(s).zengin + 1) && d.bol, 'Parlak Damar bir kademe zengin');
        for (const id of ['a', 'b']) yakitAyarla(e.pilotlar[id].kayit, 20);
        const ilk = w.dusmanlar.find(q => q.id === d.kristal[0])!;
        for (let n = 0; n < 7; n++) {
            const q = w.dusmanlar.find(x => x.tur === 'kristal' && (n === 0 ? x === ilk : x.parlak))!;
            q.can = 1;
            for (let i = 0; i < 80 && !q.olu; i++) {   // kaya önünü keserse öbür yandan
                if (i % 10 === 0) { const y = i / 10 * 0.8; yerles(su, q.x + Math.sin(y) * 170, q.z + Math.cos(y) * 170); evrenNiyet(e, 'a', { t: 'kilit', id: q.id }); evrenNiyet(e, 'a', { t: 'saldir', ac: true }); }
                evrenAdim(e, dt);
            }
            if (n === 0) ok(w.dusmanlar.some(x => x.ofke === 'a' && x.n), 'ilk gelen grubun lideri ekli');
            hepsiniOldur(w); kos(e, 0.1);
        }
        ok(d.zincir === 7 && bitti() && a.kayit.yakit > 34 && b.kayit.yakit > 34, `tam zincir sinyali bitirir, ikisine de +10 Öz (${a.kayit.yakit.toFixed(0)}, ${b.kayit.yakit.toFixed(0)})`);
    }
    // Göç: yıldızın çevresinde iki kat grup, her lider ekli; 20 kesimde bir kez ödül
    {
        const { e, s, su, a, b, bitti } = kur('goc'), poi = odaPoiListesi(su).find(q => q.tur === 'yildiz')!;
        yerles(su, poi.x + poi.r + 2_000, poi.z); kos(e, 0.2);
        const w = aktifBolge(su, a)!.dunya, gr = new Set(w.dusmanlar.filter(q => q.tekrar).map(q => q.grup));
        ok(gr.size >= kalabalik(w.seviye).grup * 1.5 && [...gr].every(x => w.dusmanlar.filter(q => q.grup === x && q.n).length === 1), `Göç: ${gr.size} grup, her birinin lideri ekli`);
        const m = sistemMadeni(s).tur, m0 = a.kayit.maden[m], mb0 = b.kayit.maden[m];
        yakitAyarla(a.kayit, 20); yakitAyarla(b.kayit, 20);
        w.kazanc.kesilen.a = 19; kos(e, 0.05);
        ok(!bitti() && a.kayit.maden[m] === m0, '19 kesim yetmez');
        w.kazanc.kesilen.b = 1; kos(e, 0.05);
        ok(bitti() && a.kayit.maden[m] === m0 + 8 && b.kayit.maden[m] === mb0 + 8 && a.kayit.yakit >= 32, 'yirminci kesimde ikisine de 12 Öz ve 8 maden');
        w.kazanc.kesilen.a = 20; kos(e, 0.05);
        ok(a.kayit.maden[m] === m0 + 8, 'ödül bir kez');
    }
    // Yarık Kabarması: görünür, ×2 çarpanla ve 60 sn ile açılır
    {
        const { e, su, bitti } = kur('yarik'), o = su.objektifler.find(q => q.tur === 'yarik')!;
        ok(su.objektifler.filter(q => q.tur === 'yarik').length === 1 && !o.gizli, 'Yarık Kabarması gizli değil');
        yerles(su, o.x, o.z); evrenAdim(e, dt);
        ok(o.durum === 'aktif' && o.carpan === 2 && o.sure > 59, '×2 çarpan, 60 sn');
        o.sure = 0.01; kos(e, 0.2);
        ok(o.durum === 'tamam' && bitti(), 'yarık bitince sinyal söner');
    }
    // Yardım Çağrısı: yaklaşınca savunma başlar, başka yıldızın madeni kazanılır
    {
        const { e, s, su, a, b, bitti } = kur('yardim'), o = su.objektifler.find(q => q.tur === 'kervan')!, once = { ...a.kayit.maden };
        yerles(su, o.x + 1_900, o.z); evrenAdim(e, dt);
        ok(o.durum === 'bekliyor' && !o.gizli, 'uzaktayken kervan bekler');
        yerles(su, o.x + 1_500, o.z); evrenAdim(e, dt);
        const w = su.bolgeler.get(o.id)!.dunya;
        ok(String(o.durum) === 'aktif' && !o.korsan && w.dusmanlar.some(q => q.n === 2), '1.600 br\'de savunma başlar, baskıncıların lideri mor');
        hepsiniOldur(w); kos(e, 0.3);
        const fark = MADEN_TURLERI.filter(m => a.kayit.maden[m] > once[m]);
        ok(bitti() && fark.length === 1 && a.kayit.maden[fark[0]] - once[fark[0]] === 15 && fark[0] !== sistemMadeni(s).tur && b.kayit.maden[fark[0]] >= 15, 'bitince başka bir yıldızın madeninden 15');
    }
    // Yeniden gelince sinyal kurulmaz
    {
        const { e, s, su } = kur('yarik');
        bitenYaz(e, s, 'sinyal'); e.sistemler = { Sultanhanı: e.sistemler['Sultanhanı'] };
        ok(sistemAc(e, s).sinyal === null && su.sinyal !== null, 'biten sinyal aynı yarım saatte yeniden kurulmaz');
    }
}

// ---------------------------------------------------------------- istasyon panosu: yakındaki gerçek fırsatlar
{
    for (const h of HANLAR.filter(h => acikHan(h))) { const p = istasyonPanosu(h, Z0, () => 0); ok(p.length === 3 && new Set(p.map(q => q.sistem)).size === 3 && p.every(q => q.sistem !== h.kod && (rota(h, sistemBul(q.sistem)!)?.length ?? 99) <= 5), `${h.kod}: üç ayrı sistem, en çok 4 sıçrama`); }
    const p0 = istasyonPanosu(HANLAR[0], Z0, () => 0);
    ok(p0.map(q => q.hedefTur).join() === 'sinyal,damar,boss' && p0[0].bitis! > Z0 && p0[0].bitis! <= Z0 + DILIM_SN, 'biri sinyal (söneceği saatle), biri damar, biri muhafız');
    for (let q = 0; q < 48; q++) ok(istasyonPanosu(HANLAR[13], Z0 + q * DILIM_SN, () => 0).length === 3, 'yakında sinyal yokken de üç kayıt');
    ok(istasyonPanosu(HANLAR[0], Z0, (_, ne) => (ne.startsWith('damar') ? 0 : 1)).every(q => q.hedefTur === 'damar'), 'biten sinyal ve muhafız önerilmez');

    const e = evrenKur(5, true, Z0), a = giris(e, 'a', 'A', () => deneyimli('A')), b = giris(e, 'b', 'B', () => deneyimli('B'));
    const al = (tur: string) => { const c = a.pano!.find(q => q.hedefTur === tur)!; for (const id of ['a', 'b']) evrenNiyet(e, id, { t: 'kontratAl', kod: c.kod }); return c; };
    const kd = al('damar'), kb = al('boss');
    ok(a.kayit.kontratlar!.length === 2, 'kayıtlar alındı');
    let su = e.sistemler['Sultanhanı'];
    for (const id of ['a', 'b']) su = gotur(e, id, kd.sistem);
    const poi = odaPoiListesi(su).find(q => q.tur === 'kusak')!;
    for (const id of ['a', 'b']) Object.assign(su.gemiler[id], { x: poi.x, z: poi.z, hiz: 0 });
    for (let i = 0; i < 4; i++) evrenAdim(e, dt);
    const d = aktifBolge(su, a)!.dunya.damarlar[0], durum = (p: typeof a, kod: string) => p.kayit.kontratlar!.find(q => q.kod === kod)?.durum;
    d.zincir = 4; evrenAdim(e, dt);
    ok(durum(a, kd.kod) === 'aktif', 'zincir 4 damar kaydına yetmez');
    d.zincir = 5; evrenAdim(e, dt);
    ok(durum(a, kd.kod) === 'tamam' && durum(b, kd.kod) === 'tamam' && durum(a, kb.kod) === 'aktif', 'zincir 5: damar kaydı ekipçe tamam');
    for (const id of ['a', 'b']) su = gotur(e, id, kb.sistem);
    const g = odaPoiListesi(su).find(q => q.tur === 'gezegen')!;
    for (const id of ['a', 'b']) Object.assign(su.gemiler[id], { x: g.x + g.r + 900, z: g.z, hiz: 0 });
    for (let i = 0; i < 4; i++) evrenAdim(e, dt);
    const w = aktifBolge(su, a)!.dunya, boss = w.dusmanlar.find(q => q.tur === 'boss')!;
    ok(w.bossAd === kb.hedefId, 'muhafız kaydın söylediği');
    hepsiniOldur(w); evrenAdim(e, dt);
    ok(boss.olu && durum(b, kb.kod) === 'tamam', 'muhafız yenilince boss kaydı tamam');
    // Süresi dolan sinyalin kaydı düşer, bitmişi durur
    const ks = { ...istasyonPanosu(HANLAR[0], e.zaman, () => 0)[0], durum: 'aktif' as const, ilerleme: 0 };
    a.kayit.kontratlar = [{ ...ks }, { ...ks, kod: 'x', durum: 'tamam' }];
    for (let i = 0; i < 1.2 * D.TICK_HZ; i++) evrenAdim(e, dt);
    ok(a.kayit.kontratlar!.length === 2, 'süresi dolmadan kalır');
    e.zaman = ks.bitis! + 1;
    for (let i = 0; i < 1.2 * D.TICK_HZ; i++) evrenAdim(e, dt);
    ok(a.kayit.kontratlar!.map(q => q.kod).join() === 'x', 'sönen sinyalin kaydı düşer, tamamlanmışı kalır');

    // Eski kayıt: o sistemde artık olmayan karşılaşmanın bitmemiş kaydı silinir
    const eski = { ...ks, hedefTur: 'obj' as const, sistem: 'Sultanhanı', hedefId: 'tutulma', bitis: undefined };
    const k6 = kayitDuzelt({ ...yeniKayit(), kontratlar: [{ ...eski, kod: 'e1' }, { ...eski, kod: 'e2', durum: 'tamam' }, { ...eski, kod: 'e3', hedefId: 'arena' }] });
    const eskiBoss = kayitDuzelt({ ...yeniKayit(), kontratlar: [{ ...eski, kod: 'b', hedefTur: 'boss' as const, sistem: 'VM-78-3', hedefId: 'Kızıl Kanca', baslik: 'Kızıl Kanca' }] }).kontratlar![0];
    ok(eskiBoss.hedefId === 'Erra' && eskiBoss.baslik === 'Erra' && eskiBoss.modlar.length === 2, 'eski boss kaydı yeni adla sürer');
    ok(k6.kontratlar!.map(q => q.kod).join() === 'e2,e3', 'yapılamayacak eski kayıt silinir; bitmiş ya da yapılabilir olan kalır');
}

// ---------------------------------------------------------------- ara görevler ve yıldız atlası
{
    for (const q of GOREVLER) {
        const s = sistemBul(q.sistem)!;
        ok(s && !s.han && TELSIZ[`g_${q.kod}`] && TELSIZ[`g_${q.kod}_son`], `${q.kod}: yeri ve sözü var`);
        if (q.is.tur === 'obj') ok(sistemKarsilasmalari(s).includes(q.is.obj), `${q.kod}: karşılaşması o yıldızda gerçekten var`);
        ok(!s.yildiz.includes('karadelik'), `${q.kod}: ara görev açık bölgeye göndermez`);
    }
    ok(sistemBossAdi(sistemBul('VM-78-3')!.tohum) === 'Erra' && sistemMadeni(sistemBul('YL-39-6')!).zengin === 3, 'Kanca ve Kor Damarı yerinde');
    const k = { ...yeniKayit(), hikaye: adimNo('muhur') };
    ok(gorevAc(k).join() === 'g_fener,g_kor' && gorevAc(k).length === 0, 'adıma gelince bir kez açılır');
    const ka = yeniKayit();
    ok(atlasEkle(ka, 'beyaz') && ka.maden.elmas === 10 && !atlasEkle(ka, 'beyaz') && ka.maden.elmas === 10, 'atlas sınıf başına bir kez verir');
    const n0 = k.parcalar.length;
    ok(gorevBitir(k, 'YL-39-6', 'damar', 4) === null && gorevBitir(k, 'YL-39-6', 'damar', 5)?.kod === 'kor' && k.parcalar.length === n0 + 1 && gorevBitir(k, 'YL-39-6', 'damar', 7) === null, 'zincir 5\'te biter, ikinci kez ödül vermez');
    const g6 = kayitDuzelt({ ...k, atlas: ['beyaz', 'beyaz', 'x', 3], gorev: { kor: 2, fener: 1, yok: 1, golge: 'x' } });
    ok(g6.atlas.join() === 'beyaz' && JSON.stringify(g6.gorev) === '{"kor":2,"fener":1}', 'görev ve atlas kayıtta; bozuğu süzülür');

    // Eski kayıt beş görevi de açık bulur; iki pilot birlikte bitirir; ölünce görev geri gitmez
    const e = evrenKur(5, true, Z0), yeni = () => ({ ...deneyimli(), hikaye: adimNo('sir') }), a = giris(e, 'a', 'A', yeni), b = giris(e, 'b', 'B', yeni);
    ok(Object.keys(a.kayit.gorev).length === 5 && Object.values(a.kayit.gorev).every(q => q === 1), 'perdeyi bitirmiş pilot beş görevi de açık bulur');
    b.kayit.gorev = { ...b.kayit.gorev, golge: 2 };
    const kule = () => e.sistemler['VM-91-4'].objektifler.find(o => o.tur === 'kule')!;
    const bitir = (id: string) => { const su = e.sistemler['VM-91-4'], o = kule(); Object.assign(su.gemiler[id], { x: o.x, z: o.z, hiz: 0 }); evrenAdim(e, dt); o.sure = 0.01; evrenAdim(e, dt); evrenAdim(e, dt); return o; };
    gotur(e, 'a', 'VM-91-4');
    const elmas0 = a.kayit.maden.elmas, ilk = bitir('a'), elmas = a.kayit.maden.elmas;
    ok(ilk.durum === 'tamam' && a.kayit.gorev.fener === 2 && elmas === elmas0 + 10 && b.kayit.gorev.fener === 1, 'kuleyi savunan görevi bitirir, ödülü alır');
    for (let i = 0; i < 300 * 2; i++) { e.zaman += 0.5; if (i % 20 === 0) evrenAdim(e, dt); }
    e.sistemler['VM-91-4'].gemiler.a.x += 60_000;   // kuleden uzaklaştı
    gotur(e, 'b', 'VM-91-4');
    ok(kule() !== ilk && kule().durum === 'bekliyor', 'sonra gelen arkadaşın kulesi yerinde');
    bitir('b');
    ok(b.kayit.gorev.fener === 2 && a.kayit.maden.elmas === elmas, 'o da bitirir; bitirmiş olana yeniden ödül yok');
    evrenNiyet(e, 'b', { t: 'god', k: 'olumsuz', a: [] }); darbe(e, e.sistemler[b.sistem], b);
    ok(b.kayit.atlas.join() === 'beyaz' && b.kayit.maden.elmas === 20, 'ilk tarama atlasa yazar');
    evrenNiyet(e, 'b', { t: 'god', k: 'kaybet' });
    for (let i = 0; i < (D.DOGUS_SURESI + 0.3) * D.TICK_HZ; i++) evrenAdim(e, dt);
    ok(b.hanIcinde && b.kayit.gorev.fener === 2 && b.kayit.atlas.length === 1 && b.kayit.maden.elmas === 20, 'ölünce görev, atlas ve ödülü kalır');
}

// ---------------------------------------------------------------- ortak işaret, dikkat çekme, düşeni kurtarma
{
    const e = evrenKur(5, true, Z0), a = giris(e, 'a', 'A', () => deneyimli('A')), b = giris(e, 'b', 'B', () => deneyimli('B')), su = e.sistemler['Sultanhanı'];
    const isaret = () => pilotListesi(e).find(r => r[0] === 'a')![5];
    evrenNiyet(e, 'a', { t: 'isaret', kod: 'YL-25-2' });
    ok(isaret() === 'YL-25-2', 'işaret herkesin listesinde');
    for (const kod of ['ZZ-99-9', 'x'.repeat(80), 5 as unknown as string]) evrenNiyet(e, 'a', { t: 'isaret', kod });
    ok(isaret() === 'YL-25-2', 'olmayan yer işaretlenmez');
    evrenNiyet(e, 'a', { t: 'isaret', kod: null });
    ok(isaret() === null, 'işaret kaldırılır');
    giris(e, 'c', 'C', () => deneyimli('C')); evrenNiyet(e, 'c', { t: 'isaret', kod: 'YL-25-2' }); cikis(e, 'c'); giris(e, 'c', 'C', () => deneyimli('C'));
    ok(pilotListesi(e).find(r => r[0] === 'c')![5] === null, 'çıkan pilotun işareti silinir');
    cikis(e, 'c');

    const ga = su.gemiler.a, gb = su.gemiler.b, say = () => su.olaylar.filter(o => o[0] === 'i').length;
    su.olaylar.length = 0;
    for (let i = 0; i < 5; i++) evrenNiyet(e, 'a', { t: 'dikkat', x: ga.x + 100 + i, z: ga.z });
    ok(say() === 2, 'saniyede en çok iki dikkat işareti');
    e.zaman += 2; su.olaylar.length = 0;
    evrenNiyet(e, 'a', { t: 'dikkat', x: ga.x + 5_000, z: ga.z }); evrenNiyet(e, 'a', { t: 'dikkat', x: NaN, z: 0 });
    ok(say() === 0, '4.000 br\'den uzağı ve bozuk konum reddedilir');

    // Kurtarma: ikisi aynı yerde
    const kos = (sn: number) => { for (let i = 0; i < Math.round(sn * D.TICK_HZ); i++) evrenAdim(e, dt); };
    const poi = odaPoiListesi(su).find(q => q.tur === 'kusak')!, yer = { x: poi.x + 3_000, z: poi.z + 1_000 };
    const koy2 = (g: Gemi, x: number, z: number) => Object.assign(g, { x, z, hiz: 0, vx: 0, vz: 0, hedef: null, scGaz: 0 });
    koy2(ga, yer.x, yer.z); koy2(gb, yer.x + 900, yer.z); kos(0.2);
    for (const b2 of su.bolgeler.values()) hepsiniOldur(b2.dunya);
    gb.olumsuz = true;
    const dusur = (id: 'a' | 'b') => { evrenNiyet(e, id, { t: 'god', k: 'kaybet' }); kos(0.05); };
    const yanina = (uzak: number) => koy2(gb, ga.x + uzak, ga.z);
    a.kayit.maden.yakut = 7;
    const kr0 = a.kayit.kredi;
    dusur('a');
    ok(Math.abs(a.olum - D.KURTARMA_SN) < 0.2 && ga.olu, 'yanında arkadaşı olan 20 sn bekler');
    yanina(100); kos(2);
    ok(sistemGemileri(su).find(q => q.id === 'a')!.kt! > 0.4, 'kurtarma ilerlemesi istemciye gider');
    kos(1.8);
    ok(!ga.olu && a.olum < 0 && Math.abs(ga.can / ga.yapi.maxCan - 0.35) < 0.05 && ga.kalkan < ga.yapi.maxKalkan * 0.2 && a.kayit.maden.yakut === 7 && a.kayit.kredi === kr0, 'arkadaşı kaldırır; bulduğu yerinde, ücret yok');
    dusur('a'); yanina(100); kos(2); const k1 = a.kurtar; yanina(900); kos(1);
    ok(k1 > 0.5 && a.kurtar < k1 && a.kurtar > 0, 'uzaklaşınca sayaç yarı hızla iner');
    kos(4); ok(a.kurtar === 0 && ga.olu, 'sonunda sıfırlanır');
    evrenNiyet(e, 'a', { t: 'vazgec' }); kos(0.2);
    ok(a.hanIcinde && a.olum < 0, 'vazgeçen hemen hana döner');
    koy2(su.gemiler.a, yer.x, yer.z); yanina(900); koy2(gb, yer.x + 900, yer.z); kos(0.2);
    dusur('a'); gb.olumsuz = false; dusur('b');
    ok(a.olum <= D.DOGUS_SURESI && b.olum <= D.DOGUS_SURESI, 'herkes düştüyse beklenmez');
    kos(D.DOGUS_SURESI + 0.3);
    koy2(su.gemiler.a, yer.x, yer.z); kos(0.2); dusur('a');
    ok(Math.abs(a.olum - D.DOGUS_SURESI) < 0.2, 'yanında kimse yoksa bugünkü gibi 5 sn');
    a.kayit.kredi = 500; yakitAyarla(a.kayit, HALKALAR.kervan.kap); const kr1 = a.kayit.kredi; cikis(e, 'a'); ok(a.kayit.han === 'Sultanhanı' && a.olum < 0 && a.kayit.kredi === kr1 - cekmeBedeli(HANLAR[0], HANLAR[0]).kredi, `beklerken çıkan hana doğar, ücreti öder`);
}

// ---------------------------------------------------------------- takas
{
    const a = yeniKayit('a'), b = yeniKayit('b');
    a.kredi = 100; a.maden.yakut = 20;
    const p = parcaEkle(a, 'nisangah', 3), h = halkaEkle(b, 'derin', 90), ta = { ...bosTeklif(), parcalar: [p.id], maden: { yakut: 12 } }, tb = { ...bosTeklif(), halkalar: [h.id] };
    const top = () => JSON.stringify([a.parcalar.length + b.parcalar.length, a.halkalar.length + b.halkalar.length, a.maden.yakut + b.maden.yakut, a.kredi + b.kredi]), t0 = top();
    ok(takasUygula(a, b, ta, tb) && top() === t0 && b.maden.yakut === 12 && b.parcalar.some(q => q.tur === 'nisangah' && q.n === 3) && a.halkalar.some(q => q.tur === 'derin' && q.dolu === 90), 'takas işler, toplam değişmez');
    ok(!takasUygula(a, b, ta, tb) && top() === t0, 'aynı takas ikinci kez işlemez, hiçbir şeye dokunmaz');
    const lz = a.parcalar.find(q => q.tur === 'lazer')!.id;
    for (const kotu of [{ parcalar: [lz] }, { parcalar: ['p999'] }, { kredi: 101 }, { kredi: -5 }, { kredi: 1.5 }, { maden: { yakut: NaN } }, { maden: { altin: 1 } }, { halkalar: [a.takiliHalkalar[0]!] }, { parcalar: 'x' }, { maden: null }]) ok(!teklifGecerli(a, { ...bosTeklif(), ...kotu } as unknown as Teklif), `kötü teklif: ${JSON.stringify(kotu)}`);
}
{
    const kur = () => {
        const e = evrenKur(5, true, Z0), a = giris(e, 'a', 'A', () => ({ ...deneyimli('A'), kredi: 500 })), b = giris(e, 'b', 'B', () => ({ ...deneyimli('B'), kredi: 500 }));
        const n = (id: string, x: object) => evrenNiyet(e, id, { t: 'takas', ...x } as Niyet), kos = (sn: number) => { for (let i = 0; i < Math.round(sn * D.TICK_HZ); i++) evrenAdim(e, dt); };
        return { e, a, b, n, kos, ac: () => { n('a', { is: 'iste', id: 'b' }); n('b', { is: 'iste', id: 'a' }); }, t: () => e.takaslar[0] };
    };
    {
        const { e, a, b, n, kos, t } = kur();
        n('a', { is: 'iste', id: 'b' });
        ok(!t() && galaksiDurumu(e, b).ist?.takas?.join() === 'a', 'istek karşı tarafta görünür, tek taraflı açılmaz');
        n('b', { is: 'iste', id: 'a' });
        ok(t() && a.takasPaketi?.k?.[0].id === 'a' && b.takasPaketi?.k?.[0].id === 'b', 'karşılıklı istek açar; herkes kendini solda görür');
        n('a', { is: 'teklif', teklif: { ...bosTeklif(), kredi: 200 } });
        const s1 = t().surum;
        n('a', { is: 'onay', surum: s1 }); n('b', { is: 'onay', surum: s1 });
        ok(!t().onay[0] && !t().onay[1], 'teklif değişince iki saniye onay alınmaz');
        kos(2.1); n('a', { is: 'onay', surum: s1 });
        ok(t().onay[0], 'sonra onaylanır');
        n('b', { is: 'teklif', teklif: { ...bosTeklif(), kredi: 50 } });
        ok(!t().onay[0] && t().surum > s1, 'karşı taraf değiştirince onay düşer');
        kos(2.1); n('a', { is: 'onay', surum: s1 });
        ok(!t().onay[0], 'eski teklifin onayı sayılmaz');
        n('b', { is: 'teklif', teklif: { ...bosTeklif(), kredi: 9_999 } });
        ok(t().teklif[1].kredi === 50, 'geçersiz teklif eskisini bozmaz');
        const s2 = t().surum; n('a', { is: 'onay', surum: s2 }); n('b', { is: 'onay', surum: s2 });
        ok(!t() && a.kayit.kredi === 350 && b.kayit.kredi === 650 && e.hemenYaz.length === 2 && a.takasPaketi?.k === null, 'iki onayla işler, ikisi de hemen yazılır, pencere kapanır');
        n('a', { is: 'onay', surum: s2 }); n('b', { is: 'onay', surum: s2 });
        ok(a.kayit.kredi === 350 && b.kayit.kredi === 650, 'kapanan takas yeniden onaylanamaz');
    }
    // Her ayrılış takası kapatır, hiçbir şey el değiştirmez
    for (const [ad, ayril] of Object.entries({
        uzaklaşma: ({ e, kos }: ReturnType<typeof kur>) => { const su = e.sistemler['Sultanhanı']; su.gemiler.b.x += 14_000; su.gemiler.b.hiz = 0; kos(0.2); },
        sıçrama: ({ e, kos }: ReturnType<typeof kur>) => { evrenNiyet(e, 'b', { t: 'sicra', kod: 'YL-18-3' }); kos(0.1); },
        çıkış: ({ e }: ReturnType<typeof kur>) => cikis(e, 'b'),
        'ikinci sekme': ({ e, b }: ReturnType<typeof kur>) => { giris(e, 'b', 'B', () => b.kayit); },
        iptal: ({ n }: ReturnType<typeof kur>) => n('b', { is: 'iptal' }),
    })) {
        const d = kur(); d.ac(); d.n('a', { is: 'teklif', teklif: { ...bosTeklif(), kredi: 200 } }); d.kos(2.1);
        const s = d.t().surum; d.n('a', { is: 'onay', surum: s });
        ayril(d); d.n('b', { is: 'onay', surum: s });
        ok(!d.t() && d.a.kayit.kredi === 500 && d.b.kayit.kredi === 500 && d.a.takasPaketi?.k === null, `${ad} takası kapatır`);
    }
    // Uygun olmayan başlayamaz
    { const d = kur(); d.a.aranan = 60; d.ac(); ok(!d.t(), 'Aranan takas yapamaz'); }
    { const d = kur(); d.n('a', { is: 'iste', id: 'b' }); d.kos(15.5); d.n('b', { is: 'iste', id: 'a' }); ok(!d.t(), 'istek on beş saniyede düşer'); }
}

// ---------------------------------------------------------------- düello: kayıpsız, kimse karışmaz
{
    const silahli = (silah: TurId | null): Kayit => {
        const k = donanimli();
        if (!silah) return k;
        Object.assign(k, { gemi: 4, seviye: 30, bolumler: [...BOLUM_SIRA] });
        const id = (t: TurId) => k.parcalar.find(p => p.tur === t)!.id, s = parcaEkle(k, silah, 0);
        kaldir(k, id('roket'));
        // Şok yalnız çekirdeğin ortasına sığar: Lazer Top'a geçer; öbürleri Top'a takılır
        if (silah === 'sok') { kaldir(k, id('kalkan')); ok(yerlestir(k, { p: id('lazer'), x: 8, y: 1, r: 0 }) && yerlestir(k, { p: s.id, x: 3, y: 2, r: 0 }), 'Şok çekirdeğe sığar'); }
        else ok([0, 1, 2, 3].some(r => yerlestir(k, { p: s.id, x: 8, y: 1, r })), `${silah} Top'a sığar`);
        return k;
    };
    const kur = (silah: TurId | null, boss?: string) => {
        const w = sistemKur({ tohum: 5, seviye: 1, tur: 'savas', bos: !boss, boss, merkezX: 9000, merkezZ: 9000, yariCap: 3200 });
        const a = gemiEkle(w, 'a', 'A', yapiOf(silahli(silah))), b = gemiEkle(w, 'b', 'B', yapiOf(donanimli()));
        Object.assign(a, { x: 9000, z: 9000 }); Object.assign(b, { x: 9150, z: 9000 });
        return { w, a, b };
    };
    const golge = (w: Dunya, id: string) => w.dusmanlar.find(q => q.gemi === id)!;
    for (const silah of [null, 'yildirim', 'sok', 'dron', 'mayin'] as const) {
        const { w, a, b } = kur(silah), yaban = objDusmanDogur(w, 'suru', 9000, 9900);
        Object.assign(yaban, { saldirgan: false, ofke: null });
        a.can = 2000; a.cd.x = 3;
        const onceA = [a.can, a.kalkan, JSON.stringify(a.cd)], onceB = [b.can, b.kalkan], d = duelloKur(w, a, b);
        kilitle(w, a, golge(w, 'b').id); saldir(w, a, true);
        ok(a.kilit === golge(w, 'b').id && w.dusmanlar.filter(q => q.gemi).length === 2, `${silah ?? 'lazer'}: rakip seçilir`);
        kilitle(w, a, golge(w, 'a').id);
        ok(a.kilit === golge(w, 'b').id, 'kendi gölgesi seçilemez');
        let t = 0, son: string | null = null, kendine = 0;
        while (!son && t < 125) {
            beceri(w, a, 1); w.olaylar.length = 0;
            if (silah === 'mayin') a.hedef = { x: b.x + Math.cos(t) * 40, z: b.z + Math.sin(t) * 40 };
            adim(w, dt); son = duelloAdim(w, d, dt); t += dt;
            for (const o of w.olaylar) if (o[0] === 'v' && o[1] === 'a') kendine++;
        }
        ok(son === 'a' && !a.olu && !b.olu && kendine === 0, `${silah ?? 'lazer'}: vuran kazanır, kimse ölmez, kendine hasar yok (${t.toFixed(0)} sn)`);
        ok(t > 8, 'kimse sekiz saniyeden çabuk indirilmez');
        ok([a.can, a.kalkan, JSON.stringify(a.cd)].join() === onceA.join() && [b.can, b.kalkan].join() === onceB.join() && !a.rakip && !b.rakip && !w.dusmanlar.some(q => q.gemi && !q.olu) && !yaban.olu && yaban.can === yaban.maxCan, 'bitince ikisi de önceki hâline döner, gölge kalmaz, yandaki düşmana dokunulmaz');
    }
    {
        const g = kur(null).a, tav = (g.yapi.maxCan + g.yapi.maxKalkan) * D.PVP_TAVAN;
        let top = 0;
        for (let i = 0; i < 20; i++) top += pvpHasari(g, 1e6);
        ok(top <= tav * 1.5 + 1, 'bir anda can ve kalkanın %12\'sinden çok gitmez');
        g.pvpPay = undefined;
        ok(Math.abs(pvpHasari(g, 100) - 40) < 1e-9, 'pilota hasar ×0,4');
    }
    // Uzaklaşan, kaçan ve süre
    { const { w, a, b } = kur(null), d = duelloKur(w, a, b); b.x += 1_000; let s: string | null = null, t = 0; while (!s && t < 10) { s = duelloAdim(w, d, dt); t += dt; } ok(s === 'a' && t > 2.9 && t < 3.3, 'alandan üç saniye uzak kalan kaybeder'); }
    { const { w, a, b } = kur(null), d = duelloKur(w, a, b); delete w.gemiler.b; ok(duelloAdim(w, d, dt) === 'a' && !b.rakip && b.can === b.yapi.maxCan, 'çıkan kaybeder, o da önceki hâlinde'); }
    { const { w, a, b } = kur(null), d = duelloKur(w, a, b); let s: string | null = null, t = 0; while (!s && t < 130) { s = duelloAdim(w, d, dt); t += dt; } ok(s === 'berabere' && Math.abs(t - 120) < 1, 'iki dakikada berabere'); }
    // Düşman karışmaz; muhafız ölünce gölgeler kalır
    {
        const { w, a, b } = kur(null, 'Erra'), boss = w.dusmanlar.find(q => q.tur === 'boss')!, av = objDusmanDogur(w, 'avci', 9100, 9200, 'a');
        duelloKur(w, a, b);
        ok(av.ofke === null && av.donus, 'düelloya giren avdan düşer');
        don(w, 3);
        ok(a.can === a.yapi.maxCan && !w.dusmanlar.some(q => q.ofke === 'a' && !q.gemi), 'düşman düellodakine kızmaz, vurmaz');
        boss.can = 1; const c = gemiEkle(w, 'c', 'C', yapiOf(donanimli())); c.olumsuz = true;
        Object.assign(c, { x: boss.x, z: boss.z + 200 }); kilitle(w, c, boss.id); saldir(w, c, true);
        for (let i = 0; i < 60 && !boss.olu; i++) adim(w, dt);
        ok(boss.olu && w.dusmanlar.filter(q => q.gemi && !q.olu).length === 2 && !a.olu, 'muhafız ölünce düello sürer');
        hepsiniOldur(w); ok(!golge(w, 'a').olu, 'temizlik gölgeyi silmez');
    }
    // Savuşturma düelloda da çalışır
    { const { w, a, b } = kur(null); duelloKur(w, a, b); kilitle(w, a, golge(w, 'b').id); saldir(w, a, true); b.vPencere = 2; let oldu = false; don(w, 1.5, () => { oldu ||= b.vPencere === 0; }); ok(oldu, 'Saka\'nın savuşturması rakibin vuruşunda da tutar'); }
}
{
    const e = evrenKur(5, true, Z0), a = giris(e, 'a', 'A', () => deneyimli('A')), b = giris(e, 'b', 'B', () => deneyimli('B')), su = e.sistemler['Sultanhanı'], ga = su.gemiler.a, gb = su.gemiler.b;
    const kos = (sn: number) => { for (let i = 0; i < Math.round(sn * D.TICK_HZ); i++) evrenAdim(e, dt); }, iste = (id: string, kim: string) => evrenNiyet(e, id, { t: 'duello', id: kim });
    iste('a', 'b'); iste('b', 'a'); kos(0.1);
    ok(!su.duello.length, 'istasyonda düello başlamaz');
    const poi = odaPoiListesi(su).find(q => q.tur === 'kusak')!;
    const koy2 = (g: Gemi, x: number) => Object.assign(g, { x: poi.x + x, z: poi.z + 1_000, hiz: 0, vx: 0, vz: 0, hedef: null, scGaz: 0 });
    koy2(ga, 3_000); koy2(gb, 3_200); kos(0.2);
    for (const q of su.bolgeler.values()) hepsiniOldur(q.dunya);
    iste('a', 'b');
    ok(galaksiDurumu(e, b).ist?.duello?.join() === 'a' && !su.duello.length, 'istek karşıda görünür');
    iste('b', 'a'); kos(0.1);
    ok(su.duello.length === 1 && galaksiDurumu(e, a).du?.r === 'b' && galaksiDurumu(e, a).du!.g > 0 && !ga.rakip, 'karşılıklı istekle geri sayım');
    kos(3.1);
    ok(ga.rakip === 'b' && gb.rakip === 'a' && !!sistemGemileri(su).find(q => q.id === 'b')!.gh && galaksiDurumu(e, a).du!.s > 115, 'üç saniyede başlar, rakip seçilebilir');
    const kayit0 = JSON.stringify(a.kayit.parcalar), kr = a.kayit.kredi;
    gb.can = 1; gb.yenildi = true; kos(0.1);
    ok(!su.duello.length && !ga.rakip && !gb.rakip && gb.can > 1 && su.olaylar.some(o => o[0] === 's' && String(o[1]).includes('A kazandı')) && JSON.stringify(a.kayit.parcalar) === kayit0 && a.kayit.kredi === kr, 'bitince kazanan söylenir, kimse bir şey kaybetmez');
    iste('a', 'b'); iste('b', 'a'); kos(3.3); cikis(e, 'b'); kos(0.1);
    ok(!su.duello.length && !ga.rakip, 'çıkış düelloyu bitirir');
}

// ---------------------------------------------------------------- açık bölge: kara delikte, seçenler arasında
{
    const kd = galaksi().filter(s => s.yildiz === 'karadelik' && !s.han && !sistemSinyali(s, Z0)).sort((x, y) => uzaklik(HANLAR[0], x) - uzaklik(HANLAR[0], y))[0];
    ok(uzaklik(HANLAR[0], kd) < 6_000 && acikBolge(kd) && !acikBolge(HANLAR[0]), 'kara delik açık bölge');
    const kur = (aAcik: boolean, bAcik: boolean, takip: boolean, kod: string) => {
        const e = evrenKur(5, true, Z0), a = giris(e, 'a', 'A', () => deneyimli('A')), b = giris(e, 'b', 'B', () => deneyimli('B'));
        evrenNiyet(e, 'a', { t: 'acikUcus', ac: aAcik }); evrenNiyet(e, 'b', { t: 'acikUcus', ac: bAcik });
        gotur(e, 'a', kod); const su = gotur(e, 'b', kod);
        if (takip) { evrenNiyet(e, 'a', { t: 'parti', is: 'davet', id: 'b' }); evrenNiyet(e, 'b', { t: 'parti', is: 'davet', id: 'a' }); }
        const poi = odaPoiListesi(su).find(q => q.tur === 'gezegen')!, ga = su.gemiler.a, gb = su.gemiler.b;
        const yerles = () => { Object.assign(ga, { x: poi.x + poi.r + 1_500, z: poi.z, hiz: 0, vx: 0, vz: 0, hedef: null }); Object.assign(gb, { x: ga.x + 150, z: ga.z, hiz: 0, vx: 0, vz: 0, hedef: null }); };
        const kos = (sn: number) => { for (let i = 0; i < Math.round(sn * D.TICK_HZ); i++) evrenAdim(e, dt); };
        yerles(); kos(0.2);
        return { e, a, b, ga, gb, su, kos, yerles, w: () => aktifBolge(su, a)!.dunya };
    };
    {
        const d = kur(true, true, false, kd.kod);
        ok(!vurabilir(d.w(), d.ga, d.gb) && !d.w().dusmanlar.some(q => q.gemi), 'varıştan sonra yirmi saniye kimse vurulmaz');
        d.kos(20.5); d.yerles(); d.kos(0.2);
        ok(vurabilir(d.w(), d.ga, d.gb) && d.w().dusmanlar.filter(q => q.gemi).length === 2, 'sonra açık uçanlar birbirini vurabilir');
        evrenNiyet(d.e, 'a', { t: 'acikUcus', ac: false });
        ok(d.a.acikUcus, 'uzaydayken değiştirilemez');
    }
    const dene = (aa: boolean, ba: boolean, takip: boolean, kod: string) => { const d = kur(aa, ba, takip, kod); d.kos(20.5); d.yerles(); d.kos(1.1); return vurabilir(d.w(), d.ga, d.gb); };
    ok(!dene(true, false, false, kd.kod) && !dene(false, true, false, kd.kod) && !dene(true, true, true, kd.kod) && !dene(true, true, false, 'YL-25-2'), 'yalnız kara delikte, ikisi de açıkken ve aynı tayfada değilken');
    {
        const d = kur(true, true, false, kd.kod);
        d.kos(20.5); d.yerles(); d.kos(0.2);
        for (const q of d.su.bolgeler.values()) hepsiniOldur(q.dunya);
        d.b.kayit.maden.yakut += 10; const mor = parcaEkle(d.b.kayit, 'nisangah', 3), once = d.a.kayit.maden.yakut, golge = d.w().dusmanlar.find(q => q.gemi === 'b')!;
        d.gb.olumsuz = false; d.gb.can = 1; d.gb.kalkan = 0;
        d.a.kayit.kredi = d.b.kayit.kredi = 9_000; yakitAyarla(d.b.kayit, HALKALAR.kervan.kap);
        evrenNiyet(d.e, 'a', { t: 'kilit', id: golge.id }); evrenNiyet(d.e, 'a', { t: 'saldir', ac: true });
        for (let i = 0; i < 60 && !d.gb.olu; i++) evrenAdim(d.e, dt);
        evrenAdim(d.e, dt);
        ok(d.gb.olu && d.a.kayit.maden.yakut === once, 'vuran madene dokunmaz');
        const ka = d.a.kayit.kredi, kb = d.b.kayit.kredi, c = cekmeBedeli(d.su.sistem, sistemBul(d.b.kayit.han)!).kredi;
        evrenNiyet(d.e, 'b', { t: 'vazgec' }); d.kos(0.2);
        ok(d.b.hanIcinde && d.b.kayit.maden.yakut >= 10 && d.b.kayit.parcalar.some(q => q.id === mor.id) && d.b.kayit.kredi === kb - 2 * c && d.a.kayit.kredi === ka + 2 * c, `açık bölgede hiçbir şey düşmez; ücret iki kat, vurana geçer (${kb - d.b.kayit.kredi}, ${2 * c})`);
    }
    // Açık uçan kara delikte 1,5 kat maden alır; kapalı uçan almaz
    {
        const d = kur(true, false, false, kd.kod), a0 = d.a.kayit.maden.oniks, b0 = d.b.kayit.maden.oniks;
        for (let i = 0; i < 4; i++) { madenBirak(d.w(), d.ga.x, d.ga.z, 'oniks', 1); d.kos(0.1); }
        ok(d.a.kayit.maden.oniks - a0 === 6 && d.b.kayit.maden.oniks - b0 === 4, 'açık uçan 1,5 kat toplar, kapalı uçan bugünkü gibi');
        evrenNiyet(d.e, 'a', { t: 'god', k: 'kaybet' }); d.kos(0.1); evrenNiyet(d.e, 'a', { t: 'vazgec' }); d.kos(0.2);
        ok(d.a.hanIcinde && d.a.acikUcus, 'hana dönünce seçim durur');
        cikis(d.e, 'a'); ok(!giris(d.e, 'a', 'A', () => deneyimli('A')).acikUcus, 'çıkışta sıfırlanır');
    }
}

// ---------------------------------------------------------------- bağımsız denetimin bulguları (2026-12-17)
{
    const sorun: string[] = [], bak = (k: unknown, m: string) => { sayac++; if (!k) sorun.push(m); };
    const ikili = () => {
        const e = evrenKur(5, true, Z0), a = giris(e, 'a', 'A', () => deneyimli('A')), b = giris(e, 'b', 'B', () => deneyimli('B')), su = e.sistemler['Sultanhanı'];
        const kos = (sn: number) => { for (let i = 0; i < Math.round(sn * D.TICK_HZ); i++) evrenAdim(e, dt); };
        const koy2 = (id: string, x: number, z: number, s = su) => Object.assign(s.gemiler[id], { x, z, hiz: 0, vx: 0, vz: 0, hedef: null, scGaz: 0 });
        const kusak = () => { const q = odaPoiListesi(su).find(x => x.tur === 'kusak')!; koy2('a', q.x + 3_000, q.z + 900); koy2('b', q.x + 3_200, q.z + 900); kos(0.2); for (const x of su.bolgeler.values()) hepsiniOldur(x.dunya); kos(0.1); };
        return { e, a, b, su, kos, koy2, kusak };
    };
    // 1) Halka aktarımı iki kaydı da hemen yazdırır
    {
        const { e, a, b } = ikili(), h = halkaEkle(a.kayit, 'derin', 80);
        evrenNiyet(e, 'a', { t: 'halkaAktar', hedefId: 'b', halkaId: h.id });
        bak(b.kayit.halkalar.length === 2 && e.hemenYaz.includes(a) && e.hemenYaz.includes(b), '1a: Halka aktarımı hemen yazılmıyor');
        a.kaydet = b.kaydet = false;
        evrenNiyet(e, 'b', { t: 'halkaTak', id: b.kayit.halkalar[1].id });
        bak(b.kaydet, '1b: istasyonda Halka takmak kaydı yazdırmıyor');
    }
    // 4) Takas sürerken Laboratuvar kapalı: onaylanan parça sonradan değişemez
    {
        const { e, a, kos } = ikili(), p = parcaEkle(a.kayit, 'lazer', 4);
        for (const m of MADEN_TURLERI) a.kayit.maden[m] = 200;
        evrenNiyet(e, 'a', { t: 'takas', is: 'iste', id: 'b' }); evrenNiyet(e, 'b', { t: 'takas', is: 'iste', id: 'a' });
        evrenNiyet(e, 'a', { t: 'takas', is: 'teklif', teklif: { ...bosTeklif(), parcalar: [p.id] } }); kos(0.1);
        const once = JSON.stringify(p);
        for (const is of ['donustur', 'verim', 'asiri'] as const) evrenNiyet(e, 'a', { t: 'lab', is, p: p.id });
        bak(JSON.stringify(a.kayit.parcalar.find(q => q.id === p.id)) === once, '4: teklifteki parça Laboratuvar\'da değişebiliyor');
    }
    const kd = galaksi().filter(s => s.yildiz === 'karadelik' && !s.han && !sistemSinyali(s, Z0)).sort((x, y) => uzaklik(HANLAR[0], x) - uzaklik(HANLAR[0], y))[0];
    const acikta = () => {
        const d = ikili(); for (const id of ['a', 'b']) evrenNiyet(d.e, id, { t: 'acikUcus', ac: true });
        gotur(d.e, 'a', kd.kod); const s = gotur(d.e, 'b', kd.kod); d.kos(20.5);
        const g = odaPoiListesi(s).find(q => q.tur === 'gezegen')!; d.koy2('a', g.x + g.r + 1_500, g.z, s); d.koy2('b', g.x + g.r + 1_650, g.z, s); d.kos(0.2);
        return { ...d, s, w: () => aktifBolge(s, d.a)!.dunya };
    };
    // 5) Açık uçarken arena biter: gölge düşman sayılmaz
    {
        const { e, s, kos, koy2 } = acikta(), o = sistemObjektifleriKur(s.sys, s.sistem, ['arena'])[0];
        s.objektifler = [o]; koy2('a', o.x, o.z, s); koy2('b', o.x + 90_000, o.z, s); kos(0.2);
        hepsiniOldur(s.bolgeler.get(o.id)!.dunya); kos(0.5);
        bak(String(o.durum) === 'durak', `5: açık uçarken arena turu bitmiyor (${o.durum})`);
        void e;
    }
    // 6) Kendi gölgesi atışı yutmaz
    {
        const vur = (acik: boolean, kur: (k: Kayit) => void) => {
            const k = Object.assign(donanimli(), { gemi: 4, seviye: 30, bolumler: [...BOLUM_SIRA] }); kur(k);
            const w = sistemKur({ tohum: 5, seviye: 1, tur: 'savas', bos: true, merkezX: 9000, merkezZ: 9000, yariCap: 3200 }), g = gemiEkle(w, 'a', 'A', yapiOf(k)), q = objDusmanDogur(w, 'elit', 9100, 9000);
            Object.assign(g, { x: 9000, z: 9000, acik, olumsuz: true }); Object.assign(q, { can: 1e6, maxCan: 1e6, hiz: 0 });
            if (acik) golgeEsitle(w);
            adim(w, dt); kilitle(w, g, q.id); beceri(w, g, 1); don(w, 2);
            return 1e6 - q.can;
        };
        const roket = (k: Kayit) => { yerlestir(k, { p: parcaEkle(k, 'coklu', 2).id, x: 4, y: 0, r: 0 }); }, yildirim = (k: Kayit) => {
            kaldir(k, k.parcalar.find(p => p.tur === 'roket')!.id); const s = parcaEkle(k, 'yildirim', 0);
            for (const r of [0, 1, 2, 3]) if (!k.izgara.some(z => z.p === s.id)) yerlestir(k, { p: s.id, x: 8, y: 1, r });
        };
        for (const [ad, kur] of [['Roket', roket], ['Yıldırım', yildirim]] as const) { const t = vur(false, kur), u = vur(true, kur); bak(t > 0 && Math.abs(u / t - 1) < 0.25, `6: ${ad} kendi gölgesine gidiyor (${Math.round(u)} / ${Math.round(t)})`); }
    }
    // 7) Taşıyıcı kristali kalkanlamaz
    {
        const w = sistemKur({ tohum: 1, seviye: 1, tur: 'savas', bos: true, merkezX: 5000, merkezZ: 5000, yariCap: 4800 }), g = gemiEkle(w, 'a', 'A', yapiOf(donanimli())), d = damarKur(w, 77, 'bakir', 1, ['yuva']), q = w.dusmanlar.find(x => x.id === d.kristal[2])!;
        g.olumsuz = true; Object.assign(g, { x: q.x + 300, z: q.z });
        objDusmanDogur(w, 'tasiyici', q.x + 60, q.z, 'a'); don(w, 1.5);
        bak(w.dusmanlar.every(x => x.tur !== 'kristal' || !x.kalkanBagli), '7: Taşıyıcı kristale kalıcı kalkan veriyor');
    }
    // 8) Vuruşma sürerken takip etmek ya da sayfayı yenilemek hasarı kesmez
    {
        const { e, a, b, s, kos, w } = acikta(), gb = s.gemiler.b, ga = s.gemiler.a;
        gb.olumsuz = false;
        evrenNiyet(e, 'a', { t: 'kilit', id: w().dusmanlar.find(q => q.gemi === 'b')!.id }); evrenNiyet(e, 'a', { t: 'saldir', ac: true }); kos(1);
        bak(gb.can + gb.kalkan < gb.yapi.maxCan + gb.yapi.maxKalkan, '8: deneme vuruşu gitmedi');
        evrenNiyet(e, 'a', { t: 'parti', is: 'davet', id: 'b' }); evrenNiyet(e, 'b', { t: 'parti', is: 'davet', id: 'a' }); kos(0.2);
        bak(vurabilir(w(), ga, gb) && vurabilir(w(), gb, ga), '8a: parti kurmak vuruşmayı kesiyor');
        evrenNiyet(e, 'b', { t: 'parti', is: 'ayril' });
        cikis(e, 'b'); kos(0.1); giris(e, 'b', 'B', () => b.kayit); kos(0.2);
        bak(e.pilotlar.b.acikUcus && vurabilir(w(), s.gemiler.a, s.gemiler.b), '8b: sayfayı yenilemek açık uçuştan çıkarıyor');
        void a;
    }
    // 9) Düelloda yıldızın ısısı da can almaz
    {
        const { e, su, kos, koy2 } = ikili(), r = su.sys.star.koronaR * 0.6, g = su.gemiler.a;
        koy2('a', su.sys.star.pos.x + r, su.sys.star.pos.z); kos(0.2);
        Object.assign(g, { isi: 100, rakip: 'b', can: 300, kalkan: 0 }); kos(2);
        bak(!g.olu && g.can >= 300, `9: düelloda korona can alıyor (${g.can.toFixed(0)})`);
        void e;
    }
    // 10) İkinci sekme iyileştirmez, taşımaz, ölümü silmez
    {
        const { e, a, su, kos, kusak } = ikili(); kusak();
        const g = su.gemiler.a; Object.assign(g, { can: 50, kalkan: 0 }); const x = g.x;
        giris(e, 'a', 'A', () => a.kayit);
        bak(su.gemiler.a === g && g.can === 50 && g.x === x, '10a: ikinci sekme gemiyi iyileştirip taşıyor');
        evrenNiyet(e, 'a', { t: 'god', k: 'kaybet' }); kos(0.1); giris(e, 'a', 'A', () => a.kayit);
        bak(su.gemiler.a?.olu && a.olum > 0 && !a.hanIcinde, '10b: ikinci sekme ölümü siliyor');
    }
    // Düello kaçış değil: peşinde düşman olan başlatamaz
    {
        const { e, a, su, kos, kusak } = ikili(); kusak();
        const q = objDusmanDogur(aktifBolge(su, a)!.dunya, 'elit', su.gemiler.a.x + 300, su.gemiler.a.z, 'a'); su.gemiler.a.olumsuz = true;
        evrenNiyet(e, 'a', { t: 'duello', id: 'b' }); evrenNiyet(e, 'b', { t: 'duello', id: 'a' }); kos(3.5);
        bak(!su.gemiler.a.rakip && q.ofke === 'a', 'düello düşmandan kaçış oluyor');
    }
    // Görevin damarı yarım saatte bir kez yenilenir; zincir 5'i atlasa da kayıt tamamlanır
    {
        const { e, a } = ikili(); a.kayit.gorev.kor = 1; a.kayit.hikaye = adimNo('muhur');
        const kod = 'YL-39-6', ne = `damar/${kod}/b1`, s = sistemBul(kod)!, dolu: number[] = [];
        for (let i = 0; i < 3; i++) { gotur(e, 'a', kod); dolu.push(bitenMi(e, s, ne)); bitenYaz(e, s, ne, 7); gotur(e, 'a', 'Sultanhanı'); }
        bak(dolu.join() === '0,0,7', `görev damarı her gidişte doluyor (${dolu.join()})`);
        bak(!bitenler(e).some(q => q.includes('kurdu')), 'iç işaret istemciye gidiyor');
    }
    {
        const { e, a, su, kusak, kos } = ikili(); kusak();
        a.kayit.kontratlar = [{ ...istasyonPanosu(HANLAR[0], Z0, () => 0)[1], sistem: 'Sultanhanı', durum: 'aktif' }];
        const d = aktifBolge(su, a)!.dunya.damarlar[0]; d.zincir = 4; kos(0.05); d.zincir = 6; kos(0.05);
        bak(a.kayit.kontratlar![0].durum === 'tamam', 'zincir 4\'ten 6\'ya atlayınca damar kaydı tamamlanmıyor');
    }
    // Pano zinciri 5'e yetmeyecek damarı önermez; ıssız yerde tick'i kilitlemez
    {
        const ilk = istasyonPanosu(HANLAR[0], Z0, () => 0).find(q => q.hedefTur === 'damar')!;
        bak(istasyonPanosu(HANLAR[0], Z0, (s, ne) => (s.kod === ilk.sistem && ne.startsWith('damar/') ? 7 : 0)).every(q => q.hedefTur !== 'damar' || q.sistem !== ilk.sistem), 'dört kristali kalan damar öneriliyor');
        for (const kod of ['DL-26-1', 'JH-77-1']) {
            // Üç ölçümün en iyisi: makine başka işle doluyken tek ölçüm yanıltır
            const ms = Math.min(...[0, 1, 2].map(() => { const t0 = performance.now(); istasyonPanosu(sistemBul(kod)!, Z0, () => 0); return performance.now() - t0; }));
            bak(ms < 60 * SURE, `ıssız ${kod} panosu ${ms.toFixed(0)} ms`); }
    }
    ok(!sorun.length, `denetim bulguları:\n  ${sorun.join('\n  ')}`);
}

// ---------------------------------------------------------------- keşif: kim nereyi taradı
{
    const e = evrenKur(9), a = giris(e, 'a', 'Ali', () => deneyimli('Ali')), b = giris(e, 'b', 'Veli', () => deneyimli('Veli'));
    const kos = (sn: number) => { for (let i = 0; i < sn * D.TICK_HZ; i++) evrenAdim(e, dt); };
    for (const p of [a, b]) e.sistemler[p.sistem].gemiler[p.id].olumsuz = true;
    darbe(e, e.sistemler[b.sistem], b); darbe(e, e.sistemler[a.sistem], a); darbe(e, e.sistemler[b.sistem], b); kos(0.1);
    ok(e.kesif.get('Sultanhanı')?.join() === 'Veli,Ali' && JSON.stringify(e.yeniKesif) === '[["Sultanhanı","Veli"],["Sultanhanı","Ali"]]', 'ilk tarayan başta, herkes bir kez');
}

// ---------------------------------------------------------------- uzayda verilen Halka çoğalmaz
{
    const e = evrenKur(3), kos = (sn: number) => { for (let i = 0; i < sn * D.TICK_HZ; i++) evrenAdim(e, dt); };
    const kur = (ad: string, yedek: boolean) => () => { const k = deneyimli(ad); if (yedek) halkaEkle(k, 'asiri', 110); return k; };
    const a = giris(e, 'a', 'A', kur('A', true)), b = giris(e, 'b', 'B', kur('B', false)), su = e.sistemler['Sultanhanı'];
    const kac = (p: typeof a) => p.kayit.halkalar.filter(h => h.tur === 'asiri').length;
    for (const [i, id] of ['a', 'b'].entries()) Object.assign(su.gemiler[id], { x: su.sys.hanPos!.x + 9_000 + i * 100, z: su.sys.hanPos!.z, olumsuz: true });
    kos(0.2);
    evrenNiyet(e, 'a', { t: 'halkaAktar', hedefId: 'b', halkaId: a.kayit.halkalar.find(h => h.tur === 'asiri')!.id });
    evrenNiyet(e, 'a', { t: 'god', k: 'kaybet' }); kos(D.DOGUS_SURESI + 0.5);
    ok(kac(a) === 0 && kac(b) === 1, `uzayda verilen Halka ölünce geri gelmez (${kac(a)}, ${kac(b)})`);
    ok(a.kayit.halkalar.length >= 1 && a.kayit.yakit > 0, 'veren pilot Halkasız kalmaz');

    const m = deneyimli('M'), mi = m.takiliHalkalar[0]!;
    ok(!halkaAktar(m, deneyimli('N'), mi) && m.halkalar.length === 1, 'takılı Halka verilmez');
}

// ---------------------------------------------------------------- eğitim durum makinesi (PoE 2 Riverbank · 5 bölge, zorunlu sessiz bekleme)
{
    const eg = egitimKur(100, 200);
    ok(eg.durum === 'aktif' && eg.bekle === 0 && eg.bayrak === 0 && eg.basX === 100 && eg.basZ === 200, 'eğitim aktif başlar');
    egitimBitir(eg, EGITIM_BEKLE.uyanis);
    ok(eg.durum === 'bekle' && eg.bekle === 2 && egitimPaketle(eg)[0] === 'bekle', 'adım bitince kısa bir ara başlar');
    egitimAdim(eg, 1);
    ok(eg.durum === 'bekle' && eg.bekle === 1, 'ara bitmeden aktif olmaz');
    egitimAdim(eg, 1.1);
    ok(eg.durum === 'aktif' && eg.bekle === 0 && egitimPaketle(eg)[0] === 'aktif', 'bekleme dolunca sonraki adım aktif olur');
    ok(Object.values(EGITIM_BEKLE).reduce((a, b) => a + b, 0) <= 30 && EGITIM_BEKLE.taktik >= 4 && EGITIM_BEKLE.ilk_temas >= 3, 'eğitimdeki aralar toplam yarım dakikayı geçmez, savaştan sonra ganimet toplanır');

    // 5 fiziksel bölge mesafeleri: 1.800 / 32.000 / 55.000 / 60.000 br
    const yls = sistemUret(sistemBul(BASLANGIC)!);
    sistemKonumlari(yls, 0);
    const b1 = acilisNoktasi(yls), b2 = kervanNoktasi(yls), b3 = yorungeNoktasi(yls), b4 = kusakNoktasi(yls), b5 = cekirdekNoktasi(yls);
    const d12 = hipot(b2.x - b1.x, b2.z - b1.z), d23 = hipot(b3.x - b1.x, b3.z - b1.z);
    const d34 = hipot(b4.x - b3.x, b4.z - b3.z), d45 = hipot(b5.x - b4.x, b5.z - b4.z);
    ok(Math.abs(d12 - 1_800) < 50 && Math.abs(d23 - 32_000) < 500 && Math.abs(d34 - 55_000) < 500 && Math.abs(d45 - 60_000) < 500,
        `5 bölge arası mesafeler (${Math.round(d12)} / ${Math.round(d23)} / ${Math.round(d34)} / ${Math.round(d45)} br)`);
    ok([b1, b2, b3, b4, b5].every(q => hipot(q.x, q.z) > yls.star.koronaR + 5_000 && hipot(q.x, q.z) < SISTEM_YARICAPI * 1.1), 'tüm bölgeler yıldız dışında, sistem içinde');
    ok(EG_BAYRAK.kalkan > 0 && EG_BAYRAK.motor > 0 && EG_BAYRAK.arkadan > 0 && EG_BAYRAK.bekciGanimet > 0, 'alt hedef bayrakları tanımlı');
}

// ---------------------------------------------------------------- oynanan açılış: 5 bölge PoE 2 Riverbank akışı, bekleme, atlama ve surum 9
{
    const e = evrenKur(21), p = giris(e, 'y', 'Y', () => yeniKayit('Y'));
    const su = () => e.sistemler[p.oda], g = () => su().gemiler.y, kod = () => ADIMLAR[p.kayit.hikaye].kod;
    const gec = (k: string, m: string) => ok(kod() === k, `${m} (${kod()})`);
    const n = (x: Niyet) => evrenNiyet(e, 'y', x);
    const kos = (sn: number) => { for (let i = 0; i < Math.round(sn * D.TICK_HZ); i++) evrenAdim(e, dt); };
    const sahne = () => aktifBolge(su(), p)!.sahne!, w = () => aktifBolge(su(), p)!.dunya;
    const canli = () => w().dusmanlar.filter(d => !d.olu && !d.gemi && d.tur !== 'kristal').map(d => d.tur).sort().join();
    const temizle = () => { hepsiniOldur(w()); kos(0.1); };
    const egPkt = () => sistemDurumPaketi(su(), sistemGemileri(su()), p, galaksiDurumu(e, p), false).eg;

    // Bölge 1 · Dış Enkaz
    gec('uyanis', 'başlangıçta');
    ok(egPkt()?.[0] === 'aktif', 'uyanis aktif başlar');
    n({ t: 'sicra', kod: 'Sultanhanı' }); ok(!p.sicrama, 'eğitim bitmeden sıçranmaz');
    g().olumsuz = true;
    const a0 = g().yon; n({ t: 'yon', x: Math.sin(a0), z: Math.cos(a0) }); for (let i = 0; i < 70 && p.kayit.hikaye === adimNo('uyanis'); i++) kos(0.05); n({ t: 'yon', x: 0, z: 0 });
    gec('kamera', 'biraz yol alınca');
    ok(egPkt()?.[0] === 'bekle' && (egPkt()?.[2] ?? 0) > 0, 'ilk adımdan sonra kısa ara');
    n({ t: 'ders', ne: 'kamera' });
    gec('kamera', 'bekleme bitmeden kamera dersi geçmez');
    kos(8.2);
    ok(egPkt()?.[0] === 'aktif', 'aradan sonra kamera dersi açılır');
    n({ t: 'ders', ne: 'kamera' });
    gec('ilk_temas', 'teker in+out sonrası ilk temas');
    ok(egPkt()?.[0] === 'bekle' && !sahne().ilkDogdu, 'arada ilk temas düşmanları doğmaz');
    // Dış çeperde seyrek, pasif basit düşmanlar zaten vardır (T2)
    ok(w().dusmanlar.filter(d => !d.olu && d.tur === 'suru' && !d.saldirgan).length >= 3, 'ilk sistem dış çeperinde seyrek pasif basit düşmanlar var');
    kos(6.2);
    const ilkler = () => w().dusmanlar.filter(d => !d.olu && (sahne().ilkIds ?? []).includes(d.id));
    ok(ilkler().length === 2 && ilkler().every(d => d.tur === 'suru' && !d.saldirgan), 'Bölge 1: 2 pasif Gezgin doğdu');
    for (const d of ilkler()) d.olu = true;
    kos(0.15);
    gec('enkaz', '2 Gezgin bitince (dış çeperdekiler kalsa bile!) enkaz adımı');
    ok(egPkt()?.[0] === 'bekle' && (egPkt()?.[2] ?? 0) > EGITIM_BEKLE.ilk_temas - 0.5, 'ilk temastan sonra ganimet arası');
    kos(10.2);

    // Bölge 2 · Sessiz Kervan (1.800 br ileri)
    const kv = kervanNoktasi(su().sys);
    g().x = kv.x - 100; g().z = kv.z; kos(0.2);
    gec('izgara', 'Sessiz Kervan enkazı 3 parça düşürür');
    const yeniKalkan = p.kayit.parcalar.filter(q => q.tur === 'kalkan')[0]!;
    const yesilMotor = p.kayit.parcalar.find(q => q.tur === 'motor' && q.n === 1)!;
    const yesilCoklu = p.kayit.parcalar.find(q => q.tur === 'coklu' && q.n === 1)!;
    ok(!!yeniKalkan && !!yesilMotor && !!yesilCoklu, 'enkaz: Kalkan + Yeşil Motor + Yeşil Çoğaltıcı ambarda');
    const hizOnce = p.yapi.hiz;
    n({ t: 'yerlestir', p: yeniKalkan.id, x: 6, y: 2, r: 1 }); kos(0.1);
    n({ t: 'yerlestir', p: yesilMotor.id, x: 3, y: 5, r: 0 }); kos(0.1);
    n({ t: 'yerlestir', p: yesilCoklu.id, x: 5, y: 1, r: 0 }); kos(0.1);
    ok(p.yapi.maxKalkan === 500 && p.yapi.hiz > hizOnce && p.yapi.baglar.filter(([d]) => d === yesilCoklu.id).length >= 2,
        `Kalkan, Motor ve çift silah bağı (${p.yapi.maxKalkan} kalkan, ${hizOnce}→${p.yapi.hiz} hız)`);
    ok(((egPkt()?.[1] ?? 0) & 7) === 7, 'düz kareye takılan Kalkan ve Motor da dersi ilerletir');
    gec('izgara', 'G penceresi kapanmadan ızgara dersi bitmez');
    n({ t: 'ders', ne: 'gemiKapat' }); kos(0.1);
    gec('taktik', 'G kapatılınca taktik savaşa geçer');
    ok(egPkt()?.[0] === 'bekle' && (egPkt()?.[2] ?? 0) > EGITIM_BEKLE.izgara - 0.5, 'ızgaradan sonra kısa ara');
    kos(8.2);
    const takCanli = () => w().dusmanlar.filter(d => !d.olu && (sahne().taktikIds ?? []).includes(d.id)).map(d => d.tur).sort().join();
    ok(takCanli() === 'avci,avci,topcu', `Dalga 1: 2 Avcı + 1 Topçu (${takCanli()})`);
    // T6: Q/V/arkadan zorunlu değil — doğrudan 2 dalgayı temizlemek adımı geçer!
    for (const d of w().dusmanlar) if ((sahne().taktikIds ?? []).includes(d.id)) d.olu = true;
    kos(1.4);
    ok(takCanli() === 'elit,suru,suru', `Dalga 2: Elit + 2 Gezgin (${takCanli()})`);
    for (const d of w().dusmanlar) if ((sahne().taktikIds ?? []).includes(d.id)) d.olu = true;
    kos(1.4);
    gec('hiz_bari', 'taktik savaş V/arkadan zorunlu olmadan 2 dalgayla tamam');
    ok(egPkt()?.[0] === 'bekle' && (egPkt()?.[2] ?? 0) > EGITIM_BEKLE.taktik - 0.5, 'savaştan sonra nefes');
    kos(12.2);

    // Bölge 3 · Gezegen Yörüngesi (gezegen çekiminden çık, Shift ile 1c geç + yavaşla)
    const yr = yorungeNoktasi(su().sys);
    g().yon = Math.atan2(yr.x - g().x, yr.z - g().z);
    n({ t: 'gaz', itki: true }); kos(14);
    ok(g().hiz >= UC.ISIK && ((egPkt()?.[1] ?? 0) & EG_BAYRAK.ftlGecti) !== 0, 'Shift ile 1c geçildi');
    n({ t: 'gaz', itki: false });
    for (let i = 0; i < 120 && kod() === 'hiz_bari'; i++) evrenAdim(e, dt);
    gec('harita', '1c geçip yavaşlayınca hız barı dersi biter');
    ok(egPkt()?.[0] === 'bekle' && (egPkt()?.[2] ?? 0) > EGITIM_BEKLE.hiz_bari - 0.5, 'hız barından sonra kısa ara');
    kos(8.2);
    ok(pilotPoiListesi(su(), p).some(q => q.kod === `${BASLANGIC}/kusak`), 'Kızıl Asteroit Kuşağı haritada görünür');
    n({ t: 'ders', ne: 'tabAc' });
    n({ t: 'gaz', hedef: `${BASLANGIC}/kusak` });
    n({ t: 'gaz', itki: true });
    for (let i = 0; i < 900 && kod() === 'harita'; i++) evrenAdim(e, dt);
    n({ t: 'gaz', itki: false });
    gec('damar', 'Shift otopilotla Kızıl Asteroit Kuşağı\'na varır');
    ok(egPkt()?.[0] === 'bekle' && (egPkt()?.[2] ?? 0) > EGITIM_BEKLE.harita - 0.5, 'kuşağa varınca kısa ara');
    kos(10.2);

    // Bölge 4 · Kızıl Asteroit Kuşağı (7 kristal → ekli kaldırıldığı için doğrudan Kırık Çekirdek!)
    const dm = w().damarlar[0]!;
    ok(!!dm && dm.kristal.filter(id => id !== 0).length === 7, 'gerçek 7 kristallik damar kuruldu');
    for (let k = 0; k < 3; k++) {
        const kr = (k > 0 ? w().dusmanlar.find(d => !d.olu && d.tur === 'kristal' && d.parlak) : undefined)
            ?? w().dusmanlar.find(d => !d.olu && d.tur === 'kristal')!;
        g().x = kr.x - 160; g().z = kr.z;
        n({ t: 'kilit', id: kr.id }); n({ t: 'saldir', ac: true });
        for (let t = 0; t < 180 && !kr.olu; t++) evrenAdim(e, dt);
        n({ t: 'saldir', ac: false });
    }
    kos(0.2);
    gec('cekirdek', '3\'lü kristal zinciri tamam → mavi/mor ekli dersi olmadan doğrudan Kırık Çekirdek');
    ok(egPkt()?.[0] === 'bekle' && (egPkt()?.[2] ?? 0) > EGITIM_BEKLE.damar - 0.5, 'damardan sonra maden toplama arası');
    temizle();
    kos(10.2);

    // Bölge 5 · Kırık Çekirdek & Sistem Bekçisi → garantili Sektirici'li Yıldırım (T11) → 2. silah tak & dene
    ok(pilotPoiListesi(su(), p).some(q => q.kod === `${BASLANGIC}/cekirdek`), 'Kırık Çekirdek haritada açılır');
    n({ t: 'gaz', hedef: `${BASLANGIC}/cekirdek` });
    n({ t: 'gaz', itki: true });
    for (let i = 0; i < 900 && kod() === 'cekirdek'; i++) evrenAdim(e, dt);
    n({ t: 'gaz', itki: false });
    gec('bekci', 'Shift otopilotla Kırık Çekirdek\'e varır');
    ok(egPkt()?.[0] === 'bekle' && (egPkt()?.[2] ?? 0) > 0, 'varışta kısa ara');
    kos(6.2);
    const bk = w().dusmanlar.find(d => d.tur === 'bekci')!;
    ok(bk.maxCan === D.BEKCI.can * 6, `Bekçi mini-boss canı (${bk.maxCan})`);
    bk.can = Math.round(bk.maxCan * 0.45); kos(0.2);
    ok(sahne().faz2 === true && canli().includes('suru'), 'Bekçi yarı canda destek çağırır');
    g().x = bk.x + 600; g().z = bk.z;
    temizle(); kos(0.2);
    gec('bekci', 'Bekçi ölünce anında kesilmez: yerdeki ganimet beklenir');
    const dusenYil = w().dusenler.find(q => q.sahip === 'y' && q.parca.tur === 'yildirim');
    ok(!!dusenYil && dusenYil.parca.taslar?.includes('zincir') && ((egPkt()?.[1] ?? 0) & EG_BAYRAK.bekciGanimet) !== 0, 'Bekçi ölünce Sektirici\'li Yıldırım kesin yere düşer');
    for (const q of [...w().dusenler]) { g().x = q.x; g().z = q.z; evrenNiyet(e, 'y', { t: 'topla', id: q.id }); kos(0.15); }
    gec('ikinci_silah', 'Bekçi ganimeti toplanınca Yıldırım takma dersi');
    kos(2.2);
    const yildirim = p.kayit.parcalar.find(q => q.tur === 'yildirim' && q.taslar?.includes('zincir'))!;
    ok(!!yildirim, 'ambardaki Yıldırım silahında Sektirici gömülü');
    n({ t: 'yerlestir', p: yildirim.id, x: 3, y: 2, r: 1 }); kos(0.2);
    const ySlot = p.yapi.cubuk.indexOf(yildirim.id);
    const hedefY = w().dusmanlar.find(d => !d.olu && d.tur !== 'kristal')!;
    ok(ySlot >= 1 && !!hedefY, '2. silah takılınca deneme hedefleri doğar');
    g().x = hedefY.x - 160; g().z = hedefY.z;
    n({ t: 'kilit', id: hedefY.id }); n({ t: 'beceri', i: ySlot }); kos(0.2);
    gec('sicrama', 'Yıldırım ateşlenince sıçrama adımı');
    ok(egPkt()?.[0] === 'bekle' && (egPkt()?.[2] ?? 0) > 0, 'Yıldırım denenince kısa ara');
    kos(6.2);
    n({ t: 'sicra', kod: 'Sultanhanı' }); kos(SICRAMA_HAZIRLIK + SICRAMA_YOLU + 1);
    gec('isik', 'Sultanhanı\'na varış');
    ok(p.oda === 'Sultanhanı', 'artık ortak dünyada');
    Object.assign(g(), { x: su().sys.hanPos!.x, z: su().sys.hanPos!.z + 500, hiz: 0 }); kos(0.1);
    gec('yagma', 'yanaşınca eğitim biter');

    // Eğitimi Atla (hem aktif hem bekle durumunda) → Sultanhanı'nda yanaşık, ödüller tam (Sektirici'li Yıldırım dahil!)
    for (const [basla, bekle] of [['uyanis', false], ['taktik', true], ['damar', false]] as const) {
        const ea = evrenKur(23), pa = giris(ea, 'a', 'A', () => ({ ...yeniKayit('A'), hikaye: adimNo(basla) }));
        if (bekle && pa.egitim) egitimBitir(pa.egitim, 10);
        evrenNiyet(ea, 'a', { t: 'ders', ne: 'atla' });
        ok(ADIMLAR[pa.kayit.hikaye].kod === 'yagma' && pa.sistem === 'Sultanhanı' && pa.hanIcinde
            && pa.kayit.parcalar.some(q => q.tur === 'coklu') && pa.kayit.parcalar.some(q => q.tur === 'yildirim' && q.taslar?.includes('zincir'))
            && pa.kayit.parcalar.filter(q => q.tur === 'kalkan').length >= 1,
            `Eğitimi Atla (${basla}${bekle ? '/bekle' : ''}): Sultanhanı'nda yanaşık ve ödüller tam`);
    }

    const olumde = (adim: string) => {
        const eo = evrenKur(22), po = giris(eo, 'o', 'O', () => ({ ...yeniKayit('O'), hikaye: adimNo(adim), kredi: 500 }));
        evrenNiyet(eo, 'o', { t: 'god', k: 'kaybet' });
        for (let i = 0; i < Math.round((D.DOGUS_SURESI + 0.3) * D.TICK_HZ); i++) evrenAdim(eo, dt);
        return po.kayit.kredi === 500 ? ADIMLAR[po.kayit.hikaye].kod : 'ucretli';
    };
    ok(olumde('izgara') === 'izgara' && olumde('damar') === 'damar' && olumde('bekci') === 'bekci' && olumde('isik') === 'isik', 'ölen aynı adımda, ücretsiz, aynı yerde uyanır');

    const g10 = (surum: number, hikaye: number) => { const k = kayitDuzelt({ ...yeniKayit('E'), surum, hikaye }); return `${ADIMLAR[k.hikaye].kod}${k.serbest ? '+' : ''}`; };
    ok([g10(4, 2), g10(5, 7), g10(6, 5), g10(6, 10), g10(7, 9), g10(8, 14), g10(8, 19), g10(8, 5), g10(9, 9), g10(9, 15)].join() === 'muhur+,muhur+,yagma+,sir+,yagma,yagma,sir,uyanis,uyanis,yagma', 'eski adım (surum 4-9) yeni sırada doğru yerde; açılıştaki baştan başlar');
    const e10 = kayitDuzelt({ ...yeniKayit('E'), surum: 9, hikaye: 16 });
    ok(JSON.stringify(kayitDuzelt(JSON.parse(JSON.stringify(e10)))) === JSON.stringify(e10), 'surum 10 kaydı ikinci okumada kaymaz');

    // --- Denetim bulguları (C1, C2, I2, I6) ---
    // C1: ikinci_silah'ta 3 gözcü Yıldırım kullanmadan ölürse 1.5 sn sonra yeniden doğar (softlock yok)
    {
        const ec = evrenKur(31);
        const pc = giris(ec, 'c', 'C', () => {
            const k = { ...yeniKayit('C'), hikaye: adimNo('ikinci_silah') };
            const y = parcaEkle(k, 'yildirim', 1);
            yerlestir(k, { p: y.id, x: 3, y: 2, r: 1 });
            return k;
        });
        const suc = () => ec.sistemler[pc.oda];
        const wc = () => aktifBolge(suc(), pc)!.dunya;
        const kosc = (sn: number) => { for (let i = 0; i < Math.round(sn * D.TICK_HZ); i++) evrenAdim(ec, dt); };
        kosc(0.3);
        // C2 (ikinci_silah reconnect recovery): zaten takılı Yıldırım girişte silahTakti açıp hedefleri doğurmalı
        const canli1 = () => wc().dusmanlar.filter(d => !d.olu && !d.gemi && d.tur === 'suru');
        ok(((pc.egitim?.bayrak ?? 0) & EG_BAYRAK.silahTakti) !== 0 && canli1().length === 3, 'yeniden bağlanınca takılı Yıldırım tanınır ve 3 hedef doğar');
        for (const d of canli1()) d.olu = true;
        kosc(1.6);
        ok(ADIMLAR[pc.kayit.hikaye].kod === 'ikinci_silah' && canli1().length === 3, 'hedefler Yıldırımsız ölünce yeniden doğar, softlock olmaz');
    }
    // C2: izgara reconnect recovery + taktik Dalga 2 ölümü senkron sıfırlama
    {
        const ei = evrenKur(32);
        const pi = giris(ei, 'i', 'I', () => {
            const k = { ...yeniKayit('I'), hikaye: adimNo('izgara') };
            const kk = parcaEkle(k, 'kalkan', 0), mm = parcaEkle(k, 'motor', 1), cc = parcaEkle(k, 'coklu', 1);
            const eskiM = k.izgara.find(z => z.x === 4 && z.y === 5);
            if (eskiM) kaldir(k, eskiM.p);
            yerlestir(k, { p: kk.id, x: 6, y: 2, r: 1 });
            yerlestir(k, { p: mm.id, x: 3, y: 5, r: 0 });
            yerlestir(k, { p: cc.id, x: 5, y: 1, r: 0 });
            return k;
        });
        evrenNiyet(ei, 'i', { t: 'ders', ne: 'gemiKapat' });
        ok(ADIMLAR[pi.kayit.hikaye].kod === 'taktik', 'ızgara parçaları takılıyken yeniden bağlanıp G kapatınca taktik açılır');
    }
    {
        const et = evrenKur(33);
        const pt = giris(et, 't', 'T', () => ({ ...yeniKayit('T'), hikaye: adimNo('taktik') }));
        const sut = () => et.sistemler[pt.oda];
        const kost = (sn: number) => { for (let i = 0; i < Math.round(sn * D.TICK_HZ); i++) evrenAdim(et, dt); };
        kost(0.3);
        const bt = aktifBolge(sut(), pt)!;
        // Dalga 2'ye geçir sonra öldür
        if (bt.sahne) bt.sahne.asama = 1;
        if (pt.egitim) pt.egitim.bayrak |= EG_BAYRAK.dalga2 | EG_BAYRAK.roket | EG_BAYRAK.kacti;
        evrenNiyet(et, 't', { t: 'god', k: 'kaybet' });
        kost(D.DOGUS_SURESI + 0.4);
        const bt2 = aktifBolge(sut(), pt)!;
        ok(bt2.sahne?.asama === 0 && ((pt.egitim?.bayrak ?? 0) & EG_BAYRAK.dalga2) === 0, 'taktik Dalga 2 ölümü sahneyi ve bayrakları eşzamanlı sıfırlar');
    }
    // I2: kritik arkadan vuruş (o[6]===1) arkadan bayrağını sayar
    {
        const ek = evrenKur(34);
        const pk = giris(ek, 'k', 'K', () => ({ ...yeniKayit('K'), hikaye: adimNo('taktik') }));
        const suk = () => ek.sistemler[pk.oda];
        const kosk = (sn: number) => { for (let i = 0; i < Math.round(sn * D.TICK_HZ); i++) evrenAdim(ek, dt); };
        kosk(0.3);
        const bk = aktifBolge(suk(), pk)!;
        for (const d of bk.dunya.dusmanlar) d.olu = true;
        if (pk.egitim) pk.egitim.bayrak |= EG_BAYRAK.roket | EG_BAYRAK.kacti;
        kosk(1.5);
        const elit = bk.dunya.dusmanlar.find(d => !d.olu && d.tur === 'elit')!;
        const gk = suk().gemiler.k;
        // Elit +Z'ye bakarken arkasından (-Z) kritik vuruş (o[6] === 1)
        elit.yon = 0;
        gk.x = elit.x; gk.z = elit.z - 220;
        bk.dunya.olaylar.push(['v', elit.id, 999, Math.round(elit.x), Math.round(elit.z), 'k', 1]);
        sahneAdim(bk.sahne!, bk.dunya, 'taktik', dt, pk.egitim);
        ok(((pk.egitim?.bayrak ?? 0) & EG_BAYRAK.arkadan) !== 0, 'kritik vuruş da arkadan sayılırsa EG_BAYRAK.arkadan açılır');
    }
    // I6: Eğitimi Atla sıçrama hazırlığını ve yolda durumunu temizler
    {
        const es = evrenKur(35);
        const ps = giris(es, 's', 'S', () => ({ ...yeniKayit('S'), hikaye: adimNo('sicrama') }));
        evrenNiyet(es, 's', { t: 'sicra', kod: 'Sultanhanı' });
        ok(ps.sicrama === 'Sultanhanı', 'sıçrama hazırlığı başladı');
        evrenNiyet(es, 's', { t: 'ders', ne: 'atla' });
        ok(ps.sicrama === null && ps.yolda === 0 && ps.sistem === 'Sultanhanı' && ps.hanIcinde, 'sıçrama hazırlığında Eğitimi Atla hazırlığı siler ve hana yanaştırır');
    }
}

// ---------------------------------------------------------------- sessiz ilk perde: karşılaşmalar ilk görevden sonra
{
    const ek = evrenKur(777), ac = giris(ek, 'y', 'Y', () => ({ ...yeniKayit('Y'), hikaye: adimNo('yagma') }));
    const sk = ek.sistemler['Sultanhanı'], ar = sk.objektifler.find(o => o.tur === 'arena')!;
    const gorur = (p: Parameters<typeof sistemDurumPaketi>[2]) => { const q = sistemDurumPaketi(sk, sistemGemileri(sk), p, galaksiDurumu(ek, p), false); return !!q.obj?.length || q.poi.some(y => y.kod === ar.id); };
    const git = (id: string) => { sk.gemiler[id].x = ar.x; sk.gemiler[id].z = ar.z; evrenAdim(ek, dt); };
    git('y');
    ok(ar.durum === 'bekliyor' && !gorur(ac), 'ilk görev bitene kadar karşılaşma yok, işareti de yok');
    const us = giris(ek, 'u', 'U', () => deneyimli('U'));
    git('u');
    ok(ar.durum === 'aktif' && gorur(us) && !gorur(ac), 'aynı sistemde ilerlemiş pilot onu başlatır');
}

// ---------------------------------------------------------------- yağma ve Sessiz Kervan sahneleri
{
    // Yerdeki ganimet bitmeden adım geçmez, ama kimse de kilitlenmez
    const yagmaSonu = (bitis: 'topla' | 'uzaklas' | 'bekle' | 'kop' | 'sicra'): string => {
        const e = evrenKur(90), p = giris(e, 'y', 'Y', () => ({ ...yeniKayit('Y'), hikaye: adimNo('yagma') })), s = e.sistemler['Sultanhanı'], g = s.gemiler.y;
        const soz: unknown[] = [], kod = () => ADIMLAR[p.kayit.hikaye].kod;
        const bekle = (sn: number) => {
            for (let i = 0; i < sn * D.TICK_HZ; i++) {
                for (const b of s.bolgeler.values()) b.dunya.olaylar.length = 0;
                evrenAdim(e, dt);
                for (const b of s.bolgeler.values()) for (const o of b.dunya.olaylar) if (o[0] === 't') soz.push(o[1]);
            }
        };
        const y = hikayeKonumu(s.sys, 'Sultanhanı/yagma');
        g.olumsuz = true; g.x = y.x + 3_000; g.z = y.z; bekle(0.1);
        const b = aktifBolge(s, p)!, w = b.dunya, kervan = b.sahne!.dekor.filter(q => q.tur === 'kervan'), boss = w.dusmanlar[0];
        ok(kervan.length === 3 && w.dusmanlar.length === 1, 'üç ölü gemi, bir Namtar, başka düşman yok');
        ok(boss.maxCan === D.BOSS.can * 1.2 && boss.can === boss.maxCan, 'hikâyenin muhafızı sıradan muhafızdan dayanıklıdır');
        const yerel = (q: { x: number; z: number }) => `${Math.round(q.x - w.merkezX)},${Math.round(q.z - w.merkezZ)}`, ara = kervan.map(yerel).join(' ');
        for (const q of kervan) { ok(boss.uyuyor, 'Namtar üçüncü gemiye kadar uyur'); g.x = q.x + 80; g.z = q.z; bekle(0.1); ok(q.isik === 1, 'yaklaşılan geminin ışığı yanar'); }
        ok(soz.join() === 'yagma_1,yagma_2,yagma_3' && !boss.uyuyor, 'üç kayıt birer kez; üçüncüde Namtar uyanır');
        ok(kervan.map(yerel).join(' ') === ara, 'gemiler balonla birlikte kayar');
        g.x = boss.x + 900; g.z = boss.z; hepsiniOldur(w); bekle(0.2);
        ok(w.dusenler.some(q => q.sahip === 'y') && kod() === 'yagma', 'yerde parça varken adım geçmez');
        if (bitis === 'topla') w.dusenler.length = 0; else if (bitis === 'uzaklas') g.x += 40_000; else if (bitis === 'kop') cikis(e, 'y');
        else if (bitis === 'sicra') { g.olumsuz = false; p.kayit.han = 'Alay Han'; evrenNiyet(e, 'y', { t: 'god', k: 'kaybet' }); bekle(D.DOGUS_SURESI + 0.2); ok(p.sistem === 'Alay Han', 'başka sistemde doğdu'); }
        bekle(bitis === 'bekle' ? 30.2 : 0.2);
        return kod();
    };
    for (const b of ['topla', 'uzaklas', 'bekle', 'kop', 'sicra'] as const) ok(yagmaSonu(b) === 'sonmus', `yağma biter: ${b}`);
    // Seyirle gelen gemi seçili yerde durur, içinden geçip gitmez
    const eh = evrenKur(92), ph = giris(eh, 'h', 'H', () => ({ ...yeniKayit('H'), hikaye: adimNo('yagma') })), sh = eh.sistemler['Sultanhanı'], gh = sh.gemiler.h;
    const yer = hikayeKonumu(sh.sys, 'Sultanhanı/yagma'), hn = sh.sys.hanPos!, uz = hipot(yer.x - hn.x, yer.z - hn.z);
    gh.olumsuz = true; gh.x = hn.x + (yer.x - hn.x) * 3_000 / uz; gh.z = hn.z + (yer.z - hn.z) * 3_000 / uz;
    evrenNiyet(eh, 'h', { t: 'gaz', seyir: true, hedef: 'Sultanhanı/yagma' });
    ok(gh.hedefPoi === 'Sultanhanı/yagma', 'hedef seçildi');
    let enHiz = 0, enYakin = Infinity;
    for (let i = 0; i < 12 * D.TICK_HZ; i++) { evrenAdim(eh, dt); enHiz = Math.max(enHiz, gh.hiz); enYakin = Math.min(enYakin, hipot(yer.x - gh.x, yer.z - gh.z)); if (enHiz > 5_000 && gh.hiz < 200) break; }
    for (let i = 0; i < 3 * D.TICK_HZ; i++) evrenAdim(eh, dt);
    ok(enHiz > 5_000 && gh.scGaz === 0 && enYakin > 200 && hipot(yer.x - gh.x, yer.z - gh.z) < 2_500, `yağma yerine varınca durur (${Math.round(hipot(yer.x - gh.x, yer.z - gh.z))} br)`);
    ok(gh.hedefPoi === null, 'varılan hedef rotadan kalkar');
    const ilk = aktifBolge(sh, ph)!.sahne!.dekor[0];
    gh.x = ilk.x; gh.z = ilk.z; gh.hiz = 9_000; evrenAdim(eh, dt);
    ok(ilk.isik === 0, 'yanından hızla geçen kaydı okumaz');

    const w = sistemKur({ tohum: 3, seviye: 5, tur: 'savas', bos: true, boss: 'Nergal' }), g = gemiEkle(w, 'k', 'K', yapiOf(donanimli('K')));
    const s = sahneKur('VN-83-2/kervan', w, 0)!, sk = s.dekor.filter(q => q.tur === 'kervan');
    g.olumsuz = true;
    const git = (q: { x: number; z: number }, sn: number) => { g.x = q.x; g.z = q.z; for (let i = 0; i < sn * D.TICK_HZ; i++) { adim(w, dt); yerAdim(s, w, 'iz', 'yen', dt, ['k']); } };
    const boss = () => w.dusmanlar.find(q => q.tur === 'boss'), sesler = () => w.olaylar.filter(o => o[0] === 't').map(o => o[1]).join();
    ok(sk.length === 3 && sk.every(q => q.isik === 0), 'karanlık konvoy: üç gemi');
    git(sk[2], 0.3); ok(!boss(), 'sızıntı kapanmadan Nergal bulunmaz');
    git(sk[0], 1); ok(!sk[0].isik && s.hk?.[0] === 'topla' && s.hk[2] === 0, 'sızıntı üç saniyede kapanır');
    git(sk[0], 2.2); ok(sk[0].isik === 1 && w.dusmanlar.length > 3, 'kapanan sızıntı sürü çeker');
    git(sk[1], 3.2); ok(sk[1].isik === 1 && boss()?.uyuyor === true && sesler() === 'kervan_0,kervan_1,kervan_2', 'iki kayıt da okunur');
    git(sk[2], 0.3); ok(boss()?.uyuyor === false, 'yaklaşınca Nergal uyanır');
    const normal = objDusmanDogur(sistemKur({ tohum: 3, seviye: 5, tur: 'savas', bos: true }), 'boss', 0, 0, null).maxCan;
    ok(boss()!.maxCan === normal * 1.2, 'Nergal ölçülü canında');

    // İlk kaçış: Topçu menzil dışından gelir ve ilk alanını hemen atar, roketle vurulmadan önce
    const wt = sistemKur({ tohum: 4, seviye: 1, tur: 'savas', bos: true }), gt = gemiEkle(wt, 'k', 'K', yapiOf(donanimli('K'))), st = sahneKur('acilis', wt, 0)!;
    gt.olumsuz = true; gt.x = st.dekor[0].x; gt.z = st.dekor[0].z - 120;
    const yurut = (sn: number) => { for (let i = 0; i < sn * D.TICK_HZ; i++) { adim(wt, dt); sahneAdim(st, wt, 'taktik', dt); } };
    yurut(0.1);
    const topcu = wt.dusmanlar.find(q => q.tur === 'topcu')!, roketR = Math.max(...gt.yapi.silahlar.map(q => q.menzil));
    ok(hipot(topcu.x - gt.x, topcu.z - gt.z) > roketR + 60, 'Topçu silah menzilinin dışında belirir');
    let ilkAlan = -1;
    for (let sn = 0; sn < 5 && ilkAlan < 0; sn += 0.1) { yurut(0.1); if (wt.alanlar.some(q => q.sahip === topcu.id)) ilkAlan = sn; }
    ok(ilkAlan >= 0 && ilkAlan < 3, `ilk tehlike alanı hemen gelir (${ilkAlan.toFixed(1)} sn)`);
}

// ---------------------------------------------------------------- yuva: doğru kare güçlendirir, yanlış kare zayıflatır
for (const g of GEMILER) {
    const yuvali = new Set<string>();
    g.maske.forEach((s, y) => [...s].forEach((_, x) => { if (kareYuvasi(g.id, x, y)) yuvali.add(adaOf(x, y)); }));
    ok([...yuvali].sort().join() === (g.hanedan ? 'bicak,govde' : 'bicak'), `${g.ad}: özel yuva yalnız sonradan takılan parçalarda (${[...yuvali]})`);
}
{
    const cp = (g: number, t: 'kalkan' | 'motor', kare: [number, number][]) => yuvaCarpani(g, t, kare);
    ok(cp(4, 'kalkan', [[0, 1], [1, 1]]) === 1.4 && cp(4, 'motor', [[3, 8]]) === 1.2 && cp(4, 'kalkan', [[3, 8]]) === 0.8, 'Karkas affedici: her kare %20');
    ok(cp(2, 'motor', [[3, 8], [4, 8]]) === 1.6 && cp(2, 'kalkan', [[0, 1], [1, 1]]) === 1.6 && cp(2, 'kalkan', [[3, 8]]) === 0.7, 'Zemheri keskin: her kare %30');
}

// ---------------------------------------------------------------- pilot seçme ekranı
{
    const k = { ...yeniKayit('Özüm'), gemi: 2, han: 'Alay Han', hikaye: adimNo('sir'), kredi: 1234 };
    ok(JSON.stringify(pilotOzeti(k)) === JSON.stringify({ ad: 'Özüm', gemi: 2, seviye: 1, han: 'Alay Han', hikaye: adimNo('sir'), kredi: 1234 }), 'özet yalnız ekranda görüneni taşır');
    ok(adTemizle('  <b>Ali "Veli"</b> ') === 'bAli Veli/b' && adTemizle('a'.repeat(30)).length === 16 && adTemizle(' <> ') === '', 'addan işaret karakterleri ve fazlası atılır');
}

// ---------------------------------------------------------------- karşılaşmanın yer kodu
for (const s of [...HANLAR, ...komsular(HANLAR[0])]) {
    const l = sistemObjektifleriKur(sistemUret(s), s, OBJ_TURLERI).map(o => o.id);
    ok(new Set(l).size === OBJ_TURLERI.length && l.every(id => sistemKodu(id) === s.kod && olayTuru(id) && !hikayeYeri(id)), `${s.kod}: karşılaşma kodu sistemini söyler`);
}

// ---------------------------------------------------------------- varış: sistemin dış sınırı
{
    let enYakin = Infinity, enUzak = 0, disarida = 0;
    for (const s of galaksi().filter((_, i) => i % 200 === 0)) for (let i = 0; i < 5; i++) {
        const sys = sistemUret(s), v = varisNoktasi(sys, i), r = hipot(v.x, v.z);
        enUzak = Math.max(enUzak, r);
        for (const c of [...sys.planets, ...sys.moons]) { enYakin = Math.min(enYakin, hipot(c.pos.x - v.x, c.pos.z - v.z)); if (hipot(c.pos.x, c.pos.z) > r) disarida++; }
    }
    ok(enYakin > 4_000 && !disarida && enUzak < SISTEM_YARICAPI * 1.12, `varış en dış cismin de dışında (en yakın ${Math.round(enYakin)} br)`);
}

// ---------------------------------------------------------------- uçuş modülü
{
    const ACIK: UcusOrtam = { scHiz: 1, direnc: 0, kavga: false, hedef: null, bak: null };
    const ug = (o: Partial<UcusGemi> = {}): UcusGemi => ({ x: 150_000, z: -200_000, yon: 0, scYon: 0, hiz: 0, vx: 0, vz: 0, cekim: 0, olu: false, hizCarpani: 1, scGaz: 0, seyir: 0, surus: null, hedef: null, yapi: { hiz: 181, ivme: 6, donus: 8 }, ...o });
    const sure = (g: UcusGemi, kl: readonly Kuyu[], o: UcusOrtam, bitti: () => boolean, a = dt) => { let t = 0; while (!bitti() && t < 90) { ucusAdimi(kl, g, a, o); t += a; } return t; };
    { const g = ug({ scGaz: 1, hiz: 181, vz: 181 }), t = sure(g, [], ACIK, () => g.hiz >= UC.ISIK); ok(t > 1.7 && t < 2.4, `açık uzayda 1c ~2 sn (${t.toFixed(2)})`); }
    ok(UC.V_MAX === 24_000 && hizYaz(UC.V_MAX) === '12,0c', 'en yüksek hız 12c');
    { const g = ug({ hiz: 10_000, vz: 10_000 }), z = g.z, t = sure(g, [], ACIK, () => g.hiz <= 187); ok(t < 2.2 && g.z - z < 4_500, 'bırakınca ~2 sn\'de normale iner'); sure(g, [], ACIK, () => g.hiz === 0); ok(g.hiz === 0, 'süzülüp durur'); }
    for (const s of [...HANLAR, ...komsular(HANLAR[0])]) { const kl = kuyular(sistemUret(s), s); for (const k of kl) { const g = ug({ x: k.x + 30, z: k.z, scGaz: 1 }); for (let i = 0; i < 10; i++) ucusAdimi(kl, g, dt, ACIK); ok(g.hiz > 181 * 1.9, `${k.kod}: Shift yarım saniyede karşılık verir`); } }
    { const g = ug({ scGaz: 1 }); sure(g, [], { ...ACIK, kavga: true }, () => false, 0.5); ok(g.hiz === 0, 'kavgada Shift işlemez'); }
    {   // seyir 1c altına düşünce biter; kuyunun içinde başlayan seyir 1c'ye çıkmadan bitmez
        const k: Kuyu = { x: 150_000, z: -200_000, r: 1_800, kod: 'k' }, uzak = { ...ACIK, hedef: { x: 150_000, z: 0, r: 1_000 } }, g = ug({ x: k.x + 30, scGaz: 1, seyir: 1 });
        for (let i = 0; i < 10; i++) ucusAdimi([k], g, dt, uzak);
        ok(g.seyir === 1 && g.hiz > 181, 'kuyunun içinde başlayan seyir sürer');
        sure(g, [k], uzak, () => g.hiz >= UC.ISIK * 1.5);
        g.x = k.x + 2_000; g.z = k.z;
        sure(g, [k], uzak, () => g.hiz < UC.ISIK);
        ok(g.seyir === 0 && g.scGaz === 0, 'seyir 1c altına düşünce biter');
    }
    for (const c of [0.9, 1, 1.15, 1.45]) { const son = (a: number) => { const g = ug({ scGaz: 1 }); for (let i = 0; i < Math.round(7 / a); i++) ucusAdimi([], g, a, { ...ACIK, scHiz: c }); return g; }, x = son(1 / 20), y = son(1 / 144); ok(hipot(x.x - y.x, x.z - y.z) < 150 && Math.abs(x.hiz - UC.V_MAX * c) < 1, `20 Hz ile 144 Hz aynı yerde (Halka ×${c})`); }
    {   // seyir: varıştan her gezegene; yıldızın içinden geçmez, hedefi aşmaz, 1c altında biter ve önünde durur
        let enUzun = 0, enKalan = 0;
        for (const s of [HANLAR[0], HANLAR[1], ...komsular(HANLAR[0]).slice(0, 8)]) { const sys = sistemUret(s), kl = kuyular(sys, s), yol = sistemPoiListesi(sys, s).filter(p => p.tur === 'gezegen' || p.tur === 'han');
            for (const p of yol) { const h = { x: p.x, z: p.z, r: varisR(p) }, g = ug({ ...varisNoktasi(sys), scGaz: 1, seyir: 1 }); let yakin = Infinity; const t = sure(g, kl, { ...ACIK, hedef: h }, () => { yakin = Math.min(yakin, hipot(g.x - sys.star.pos.x, g.z - sys.star.pos.z)); return !g.seyir && g.hiz === 0; });
                const kalan = hipot(g.x - h.x, g.z - h.z) - h.r; enUzun = Math.max(enUzun, t); enKalan = Math.max(enKalan, kalan);
                ok(t < 45 && yakin > sys.star.exR && kalan > 0 && kalan < 2_500, `${s.kod} → ${p.ad}: ${t.toFixed(0)} sn, önünde ${Math.round(kalan)} br`); } }
        console.log(`seyir: en uzun ${enUzun.toFixed(0)} sn, en çok ${Math.round(enKalan)} br önde durur`); }
    ok(Math.abs(hizOrani(181) - 0.23) < 0.01 && Math.abs(hizOrani(UC.ISIK) - 0.59) < 0.01 && hizOrani(UC.V_MAX) === 1 && hizOrani(0) === 0, 'normal uçuş barda görünür');
    ok(hizYaz(181) === '1,8 km/sn' && hizYaz(0) === '0 km/sn' && hizYaz(3) === '0 km/sn' && hizYaz(2_000) === '1,0c' && hizYaz(14_356) === '7,2c', 'hız okunur birimde');
    ok(hizliOran(UC.ISIK, UC.ISIK) === 0 && hizliOran(UC.V_MAX, UC.ISIK) === 1 && hizliOran(1_900, UC.ISIK) === 0, 'hilal 1c\'den önce yok');
    ok(kameraZoomOrani(0) === 0 && kameraZoomOrani(1_800) === 0 && kameraZoomOrani(UC.ISIK) > 0 && kameraZoomOrani(UC.V_MAX) === 1, 'kamera zoom-out yalnız 1c çizgisinde başlar');
}

// ---------------------------------------------------------------- itki: kavgada işlemez, hızlanınca hedef durur
{
    const e = evrenKur(31), p = giris(e, 'a', 'A', () => deneyimli('A')), su = e.sistemler['Sultanhanı'], g = su.gemiler.a, av = hanAvPoi(su)!;
    let atis = 0;
    const kos = (sn: number) => { atis = 0; for (let i = 0; i < Math.round(sn * D.TICK_HZ); i++) { for (const b of su.bolgeler.values()) b.dunya.olaylar.length = 0; evrenAdim(e, dt); for (const b of su.bolgeler.values()) atis += b.dunya.olaylar.filter(o => o[0] === 'a' && o[1] === 'a').length; } };
    Object.assign(g, { x: av.x, z: av.z, olumsuz: true }); kos(0.2);
    const w = aktifBolge(su, p)!.dunya; w.dusmanlar.length = 0;
    const d = koy(w, 'suru', g.x + 300, g.z, 1e9); d.ofke = 'a'; d.inatci = true;
    evrenNiyet(e, 'a', { t: 'kilit', id: d.id }); evrenNiyet(e, 'a', { t: 'saldir', ac: true }); kos(1);
    ok(atis > 0, 'önce ateş ediyor');
    evrenNiyet(e, 'a', { t: 'gaz', itki: true }); kos(1.5);
    ok(g.kilit === d.id && atis > 0 && g.kavga === 1 && g.scGaz === 0 && g.hiz <= g.anlikHiz + 1, `kavgada Shift işlemez: hız artmaz, ateş sürer (${Math.round(g.hiz)})`);
    evrenNiyet(e, 'a', { t: 'gaz', itki: false }); d.x = g.x + 300; d.z = g.z; kos(1.5);
    ok(atis > 0, 'bırakınca ateş kaldığı yerden sürer');
    w.dusmanlar.length = 0; g.kilit = null;
    evrenNiyet(e, 'a', { t: 'gaz', itki: true }); kos(1.5);
    ok(g.kavga === 0 && g.hiz > SC.FTL_ESIK, 'kavga bitince hızlanır');
    const hizli = g.hiz, takip = koy(w, 'suru', g.x + 300, g.z, 1e9); takip.ofke = 'a'; takip.inatci = true; kos(0.1);
    ok(g.hiz > hizli, `hızlanmış gemiyi sonradan öfkelenen düşman geri çekmez (${Math.round(hizli)} → ${Math.round(g.hiz)})`);
    w.dusmanlar.length = 0;
    for (const i of [1, 'x', null, {}]) evrenNiyet(e, 'a', { t: 'gaz', itki: i } as unknown as Niyet);
    ok(g.scGaz === 1, 'bozuk itki niyeti yok sayılır');
    evrenNiyet(e, 'a', { t: 'gaz', seyir: true, hedef: 'Sultanhanı/2' }); ok(g.seyir === 1 && g.hedefPoi === 'Sultanhanı/2', 'seyir seçili yere');
    kos(40); ok(g.seyir === 0 && g.scGaz === 0 && aktifBolge(su, p)?.kod === 'Sultanhanı/2' && p.kayit.yakit === HALKALAR.kervan.kap, 'seyir varınca kapanır, Öz yakmaz');
}

// ---------------------------------------------------------------- klavyeyle uçuş (sunucu)
{
    const e = evrenKur(7);
    giris(e, 'a', 'A', () => deneyimli('A'));
    const gm = e.sistemler['Sultanhanı'].gemiler.a;
    for (const [x, z] of [[NaN, 1], [Infinity, 0], ['1', 0]]) evrenNiyet(e, 'a', { t: 'yon', x, z } as unknown as Niyet);
    ok(gm.surus === null, 'bozuk yön yok sayılır');
    gm.hedef = { x: 1, z: 1 };
    evrenNiyet(e, 'a', { t: 'yon', x: 300, z: 400 });
    ok(Math.abs(hipot(gm.surus!.x, gm.surus!.z) - 1) < 1e-9 && gm.hedef === null, 'yön birim vektöre iner: hız hilesi olmaz');
    evrenNiyet(e, 'a', { t: 'git', x: gm.x, z: gm.z });
    ok(gm.surus === null, 'tıklayınca tuş yönü biter');
    evrenNiyet(e, 'a', { t: 'yon', x: 1, z: 0 }); evrenNiyet(e, 'a', { t: 'yon', x: 0, z: 0 });
    ok(gm.surus === null, 'sıfır yön bırakmaktır');
}

// ---------------------------------------------------------------- ölüm: eşya kalır, çekme ücreti
{
    ok(galaksi().filter((_, i) => i % 97 === 0).every(s => { const c = cekmeBedeli(s, HANLAR[0]); return c.kredi > 1.9 * yakitBedeli(uzaklik(s, HANLAR[0])) * c.fiyat; }), 'ölmek her uzaklıkta uçarak dönmekten pahalı');
    ok(cekmeBedeli(sistemBul('YL-28-6')!, HANLAR[0]).kredi === 30, 'YL-28-6\'dan Sultanhanı\'na çekme 30 Kredi');
    { const k = { ...yeniKayit(), kredi: 10 }; yakitAyarla(k, 50); const a = bedelAl(k, { kredi: 40, fiyat: 1.5 }); ok(a.kredi === 10 && a.oz === 20 && k.kredi === 0 && k.yakit === 30, 'yetmeyen Kredi Öz\'den tamamlanır'); }
    { const k = { ...yeniKayit(), kredi: 0 }; yakitAyarla(k, 0); const a = bedelAl(k, { kredi: 40, fiyat: 1.5 }); ok(!a.kredi && !a.oz, 'ikisi de boşsa çekici yine getirir'); }

    const e = evrenKur(62), p = giris(e, 'o', 'O', () => ({ ...deneyimli('O'), kredi: 500 }));
    const kos = (sn: number) => { for (let i = 0; i < Math.round(sn * D.TICK_HZ); i++) evrenAdim(e, dt); };
    evrenNiyet(e, 'o', { t: 'sicra', kod: 'YL-28-6' }); kos(SICRAMA_HAZIRLIK + SICRAMA_YOLU + 1);
    ok(p.sistem === 'YL-28-6' && !p.hanIcinde, 'YL-28-6\'ya vardı');
    p.kayit.kredi = 500; yakitAyarla(p.kayit, HALKALAR.kervan.kap);
    parcaEkle(p.kayit, 'zincir', 2); halkaEkle(p.kayit, 'derin'); p.kayit.maden.yakut += 7;
    const esya = (k: Kayit) => JSON.stringify([k.parcalar.map(q => q.id).sort(), k.halkalar.map(q => q.id).sort(), k.maden]), once = esya(p.kayit);
    ok(galaksiDurumu(e, p).bd === 30, 'ölürse ödeyeceği ekranda');
    evrenNiyet(e, 'o', { t: 'god', k: 'kaybet' }); kos(D.DOGUS_SURESI + 0.3);
    ok(p.hanIcinde && p.sistem === 'Sultanhanı' && esya(p.kayit) === once && p.kayit.kredi === 470, `ölünce hiçbir şey kaybolmaz, çekme ücreti ödenir (${p.kayit.kredi})`);
    evrenNiyet(e, 'o', { t: 'sicra', kod: 'YL-28-6' }); kos(SICRAMA_HAZIRLIK + SICRAMA_YOLU + 1);
    p.kayit.kredi = 500; yakitAyarla(p.kayit, HALKALAR.kervan.kap);
    evrenNiyet(e, 'o', { t: 'god', k: 'kaybet' }); kos(0.1); cikis(e, 'o');
    ok(p.kayit.kredi === 470, 'ölüyken çıkmak ücretten kaçırmaz');

    const k6 = deneyimli('E');
    const eski = kayitDuzelt({ ...k6, dusen: { sistem: 'Sultanhanı', yer: 'Sultanhanı', x: 0, z: 0, gemi: 1, parcalar: [{ id: 'p90', tur: 'zincir', n: 2 }], halkalar: [{ id: 'h91', tur: 'derin', dolu: 40 }], maden: { yakut: 7 } } });
    ok(eski.parcalar.some(q => q.id === 'p90') && eski.halkalar.some(q => q.id === 'h91') && eski.maden.yakut === k6.maden.yakut + 7 && !('dusen' in eski) && new Set(eski.parcalar.map(q => q.id)).size === eski.parcalar.length, 'eski enkaz ambara döner');
}

// ---------------------------------------------------------------- Halka darbesi: varışta ve hızlı uçuştan çıkışta kendiliğinden
{
    const e = evrenKur(63), p = giris(e, 'a', 'A', () => deneyimli('A'));
    const s = komsular(HANLAR[0]).find(q => {
        if (q.han) return false;
        const sys = sistemUret(q), v = varisNoktasi(sys);
        return sistemObjektifleriKur(sys, q, sistemKarsilasmalari(q)).some(o => o.gizli && hipot(o.x - v.x, o.z - v.z) > 100_000);
    })!;
    const olaylar: unknown[][] = [];
    const kos = (sn: number) => {
        for (let i = 0; i < Math.round(sn * D.TICK_HZ); i++) {
            evrenAdim(e, dt);
            const su = e.sistemler[p.sistem];
            if (su) { for (const o of su.olaylar) if (o[0] === 'tarama') olaylar.push(o); su.olaylar.length = 0; }
        }
    };
    evrenNiyet(e, 'a', { t: 'sicra', kod: s.kod }); kos(SICRAMA_HAZIRLIK + SICRAMA_YOLU + 1);
    ok(e.kesif.get(s.kod)?.[0] === 'A' && p.kayit.atlas.includes(s.yildiz), 'varınca yıldız keşfe ve atlasa yazılır');
    const su = e.sistemler[s.kod], g = su.gemiler.a, gizli = su.objektifler.find(o => o.gizli)!;
    olaylar.length = 0;
    kos(10.5);   // varış darbesinin beklemesi dolsun
    Object.assign(g, { x: gizli.x + 60_000, z: gizli.z, hiz: UC.ISIK * 1.5, ftlGordu: true, scGaz: 0, seyir: 0 });
    kos(3);
    ok(gizli.gizli === false && olaylar.length === 1, 'hızlı uçuştan çıkınca yakındaki gizli yer açılır');
    Object.assign(g, { hiz: UC.ISIK * 1.5, ftlGordu: true, scGaz: 0, seyir: 0 });
    kos(3);
    ok(olaylar.length === 1, '10 sn dolmadan ikinci darbe yok');
}

// ---------------------------------------------------------------- özel oda: her yeni pilot kendi başlangıç yıldızında
{
    const e = evrenKur(70), kos = (sn: number) => { for (let i = 0; i < Math.round(sn * D.TICK_HZ); i++) evrenAdim(e, dt); };
    const a = giris(e, 'a', 'A', () => yeniKayit('A')), b = giris(e, 'b', 'B', () => yeniKayit('B'));
    const c = giris(e, 'c', 'C', () => deneyimli('C'));
    evrenNiyet(e, 'c', { t: 'sicra', kod: BASLANGIC }); kos(SICRAMA_HAZIRLIK + SICRAMA_YOLU + 1);
    ok(a.oda === `${BASLANGIC}@a` && b.oda === `${BASLANGIC}@b` && c.oda === BASLANGIC && a.sistem === c.sistem && ozelMi(e.sistemler[a.oda]) && !ozelMi(e.sistemler[c.oda]), 'iki yeni pilot ayrı odada, gelen ortak yıldızda');
    const sa = e.sistemler[a.oda];
    ok(sistemGemileri(sa).length === 1 && !sa.objektifler.length && !sa.sinyal && !e.kesif.get(BASLANGIC)?.includes('A'), 'özel odada başkası, karşılaşma, sinyal ve keşif yok');
    Object.assign(sa.gemiler.a, { x: sa.sys.planets[0].pos.x + 900, z: sa.sys.planets[0].pos.z }); kos(1);
    const gzBolge = sa.bolgeler.get(`${BASLANGIC}/1`);
    ok(!!gzBolge && gzBolge.dunya.dusmanlar.length >= 3 && gzBolge.dunya.dusmanlar.length <= 5 && gzBolge.dunya.dusmanlar.every(q => q.tur === 'suru' && !q.saldirgan), 'özel odada gök cisimlerinde seyrek pasif basit düşmanlar var (boss/avcı yok)');
    cikis(e, 'a'); kos(YER_OMRU + 1);
    ok(!e.sistemler[`${BASLANGIC}@a`] && !!e.sistemler[BASLANGIC], 'boşalan özel oda kapanır');
}

// ---------------------------------------------------------------- parti çekirdeği (Task 19)
{
    const e = evrenKur(71);
    const kos = (sn: number) => { for (let i = 0; i < Math.round(sn * D.TICK_HZ); i++) evrenAdim(e, dt); };
    const gir = (id: string) => giris(e, id, id.toUpperCase(), () => deneyimli(id.toUpperCase()));
    const a = gir('a'), b = gir('b'), c = gir('c');
    const yeni = giris(e, 'yeni', 'Yeni', () => yeniKayit('Yeni'));
    const davet = (kim: string, kime: string) => evrenNiyet(e, kim, { t: 'parti', is: 'davet', id: kime });
    const pn = (kim: string, is: 'red' | 'at' | 'lider', id: string) => evrenNiyet(e, kim, { t: 'parti', is, id });

    davet('a', 'b');
    ok(!partiBul(e.partiler, 'a') && galaksiDurumu(e, b).ist?.parti?.[0] === 'a', 'davet gider, parti henüz yok');
    davet('b', 'a');
    ok(partiBul(e.partiler, 'b')!.uye.join() === 'a,b' && !a.istek && !b.istek, 'kabul edince kurulur, davet eden lider');
    davet('b', 'c');
    ok(galaksiDurumu(e, c).ist?.parti === undefined, 'yalnız lider davet eder');
    davet('a', 'c'); pn('c', 'red', 'a'); kos(0.1);
    ok(!galaksiDurumu(e, c).ist?.parti, 'red daveti siler');
    davet('a', 'yeni');
    ok(!yeni.istek && !galaksiDurumu(e, yeni).ist, 'başlangıçtaki pilot davet edilemez');
    pn('b', 'at', 'a');
    ok(partiBul(e.partiler, 'a')!.uye.length === 2, 'lider olmayan atamaz');
    pn('a', 'lider', 'b');
    ok(partiBul(e.partiler, 'a')!.uye[0] === 'b', 'liderlik devredilir');
    cikis(e, 'b');
    ok(partiBul(e.partiler, 'a')!.uye[0] === 'a' && galaksiDurumu(e, a).pt!.find(q => q[0] === 'b')![2] === 0, 'lider koparsa sıradaki lider olur, kopan listede kalır');
    gir('b');
    ok(partiBul(e.partiler, 'b')!.uye.includes('b'), 'yenileyen partiden düşmez');
    cikis(e, 'b'); kos(PARTI_BEKLE + 1);
    ok(!partiBul(e.partiler, 'a'), '5 dakika dönmeyen çıkar, tek kişi kalan parti dağılır');
    for (const id of ['constructor', '', null, 7]) evrenNiyet(e, 'a', { t: 'parti', is: 'davet', id } as unknown as Niyet);
    ok(!a.istek, 'uydurma kimlik yok sayılır');
}

// ---------------------------------------------------------------- parti birlikte uçma, dövüş ve görev (Task 20)
{
    const e = evrenKur(72);
    const kos = (sn: number) => { for (let i = 0; i < Math.round(sn * D.TICK_HZ); i++) evrenAdim(e, dt); };
    const [s, baska] = komsular(HANLAR[0]).filter(q => !q.han);
    const a = giris(e, 'a', 'A', () => ({ ...deneyimli('A'), hikaye: adimNo('muhur') }));
    const b = giris(e, 'b', 'B', () => ({ ...deneyimli('B'), hikaye: adimNo('yagma') }));
    const uzakta = giris(e, 'u', 'U', () => deneyimli('U'));
    evrenNiyet(e, 'a', { t: 'parti', is: 'davet', id: 'b' }); evrenNiyet(e, 'b', { t: 'parti', is: 'davet', id: 'a' });
    evrenNiyet(e, 'a', { t: 'parti', is: 'davet', id: 'u' }); evrenNiyet(e, 'u', { t: 'parti', is: 'davet', id: 'a' });
    gotur(e, 'u', baska.kod);
    const su = e.sistemler['Sultanhanı'];
    // hikâye yeri ve karşılaşma partiye görünür
    ok(pilotPoiListesi(su, a).some(q => q.kod === 'Sultanhanı/yagma') && karsilasmaAcik(b, su), 'üyenin hikâye yeri ve karşılaşmaları partiye görünür');
    // yağma bitince adım yalnız o adımdakinde ilerler
    const hPoi = pilotPoiListesi(su, b).find(q => q.kod === 'Sultanhanı/yagma')!;
    const onceA = a.kayit.hikaye;
    Object.assign(su.gemiler.a, { x: hPoi.x + 150, z: hPoi.z, olumsuz: true });
    Object.assign(su.gemiler.b, { x: hPoi.x - 150, z: hPoi.z, olumsuz: true });
    kos(0.2);
    const yh = su.bolgeler.get('Sultanhanı/yagma')!;
    if (yh.sahne) { for (const q of yh.sahne.dekor) q.isik = 1; yh.sahne.asama = 2; }
    bossuCagir(yh.dunya);
    for (let i = 0; i < 12 * D.TICK_HZ && yh.dunya.faz !== 'boss'; i++) evrenAdim(e, dt);
    hepsiniOldur(yh.dunya);
    yh.dunya.dusenler.length = 0;
    kos(0.2);
    ok(ADIMLAR[b.kayit.hikaye].kod === 'sonmus' && a.kayit.hikaye === onceA, 'adım yalnız o adımdakinde ilerler');

    // lider sıçraması: aynı sistemdekiler hazırlanır, uzaktaki değil, istemeyen keser, üyenin sıçraması çekmez, kopan kalır
    evrenNiyet(e, 'a', { t: 'sicra', kod: s.kod });
    ok(a.sicrama === s.kod && b.sicrama === s.kod && !uzakta.sicrama, 'lider hazırlanınca aynı sistemdekiler de hazırlanır');
    evrenNiyet(e, 'b', { t: 'sicra', kod: null });
    ok(!b.sicrama && a.sicrama === s.kod, 'istemeyen keser, lider sürer');
    evrenNiyet(e, 'b', { t: 'sicra', kod: baska.kod });
    ok(a.sicrama === s.kod, 'üyenin sıçraması ötekileri çekmez');
    cikis(e, 'b');
    evrenNiyet(e, 'a', { t: 'sicra', kod: null });
    evrenNiyet(e, 'a', { t: 'sicra', kod: s.kod });
    kos(SICRAMA_HAZIRLIK + SICRAMA_YOLU + 1);
    ok(a.sistem === s.kod && b.sistem === su.kod && !b.sicrama, 'kopan üye olduğu yerde kalır');

    // sistem içi yer işareti
    evrenNiyet(e, 'a', { t: 'isaret', kod: 'Sultanhanı/olay_kule' });
    ok(a.isaret === 'Sultanhanı/olay_kule', 'sistem içindeki yer de gösterilir');
    evrenNiyet(e, 'a', { t: 'isaret', kod: 'yok/1' });
    ok(a.isaret === 'Sultanhanı/olay_kule', 'olmayan yer gösterilmez');

    // 40 sistem, Kara Borsa dışı her karşılaşma, 6 konum: ayrı düşme <= 1
    let ayri = 0;
    for (const sis of komsular(HANLAR[0]).slice(0, 40)) {
        const eo = evrenKur(5, true, 1_797_000_000), suo = sistemAc(eo, sis);
        suo.objektifler = sistemObjektifleriKur(suo.sys, sis);
        const pa = giris(eo, 'a', 'A', () => ({ ...yeniKayit('A'), hikaye: adimNo('muhur') }));
        const pb = giris(eo, 'b', 'B', () => ({ ...yeniKayit('B'), hikaye: adimNo('muhur') }));
        evrenNiyet(eo, 'a', { t: 'parti', is: 'davet', id: 'b' }); evrenNiyet(eo, 'b', { t: 'parti', is: 'davet', id: 'a' });
        for (const p of [pa, pb]) {
            const eski = eo.sistemler[p.oda];
            delete eski.gemiler[p.id]; delete eski.katilimcilar[p.id];
            for (const q of eski.bolgeler.values()) delete q.dunya.gemiler[p.id];
            p.sistem = p.oda = sis.kod;
            suo.katilimcilar[p.id] = p;
            suo.gemiler[p.id] = gemiOlustur(p.id, p.ad, p.yapi, 0, 0);
            p.hanIcinde = false;
        }
        for (const o of suo.objektifler) {
            if (o.tur === 'karaborsa') continue;
            for (let i = 0; i < 6; i++) {
                for (const q of suo.objektifler) if (q !== o && q.durum !== 'bekliyor') q.durum = 'basarisiz';
                if (o.durum !== 'bekliyor') { Object.assign(o, sistemObjektifleriKur(suo.sys, sis, [o.tur])[0]); suo.bolgeler.delete(o.id); }
                const u = [200, 600, 1000][i % 3], aci = i * 1.05;
                Object.assign(suo.gemiler.a, { x: o.x + 60, z: o.z, hiz: 0, vx: 0, vz: 0, hedef: null, scGaz: 0, olumsuz: true, olu: false });
                Object.assign(suo.gemiler.b, { x: o.x + Math.cos(aci) * u, z: o.z + Math.sin(aci) * u, hiz: 0, vx: 0, vz: 0, hedef: null, scGaz: 0, olumsuz: true, olu: false });
                for (let t = 0; t < 6; t++) evrenAdim(eo, 0.05);
                if (aktifBolge(suo, pa)?.kod !== aktifBolge(suo, pb)?.kod) ayri++;
            }
        }
    }
    ok(ayri <= 1, `partide iki üye aynı karşılaşmada aynı dünyada (ayrı: ${ayri})`);
}

// ---------------------------------------------------------------- Shift otopilotu ve yıldız üstünden geçiş (Faz 2)
{
    const sis = HANLAR[0], sys = sistemUret(sis);
    sistemKonumlari(sys, 0);
    const kl = kuyular(sys, sis);
    // 1) Yıldız merkezinde çarpışma/itme yok: üstünden kesintisiz geçer
    const gs: UcusGemi = { x: -4_000, z: 0, yon: Math.PI / 2, scYon: Math.PI / 2, hiz: 180, vx: 180, vz: 0, cekim: 0, olu: false, hizCarpani: 1, scGaz: 0, seyir: 0, surus: { x: 1, z: 0 }, hedef: null, yapi: { hiz: 180 } };
    for (let i = 0; i < 60 * 20; i++) ucusAdimi(kl, gs, 0.05, { scHiz: 1, direnc: 0, kavga: false, hedef: null, bak: null });
    ok(gs.x > 2_000, `yıldızın merkezinden kesintisiz geçer (x=${Math.round(gs.x)})`);

    // 2) Seçili boş uzay hedefine yalnız Shift basılı tutarak otopilot gider ve varınca otomatik yavaşlayıp durur
    const hedef = { x: 45_000, z: 25_000, r: 1_000 };
    const go: UcusGemi = { x: 0, z: 25_000, yon: 0, scYon: 0, hiz: 0, vx: 0, vz: 0, cekim: 0, olu: false, hizCarpani: 1, scGaz: 1, seyir: 0, surus: null, hedef: null, yapi: { hiz: 180 } };
    for (let i = 0; i < 30 * 20; i++) ucusAdimi(kl, go, 0.05, { scHiz: 1, direnc: 0, kavga: false, hedef, bak: null });
    const dist = Math.hypot(go.x - hedef.x, go.z - hedef.z);
    ok(dist <= hedef.r + 120 && go.scGaz === 0 && go.hiz < 25, `Shift otopilotu boş uzay hedefine varıp otomatik durur (dist=${Math.round(dist)}, hiz=${Math.round(go.hiz)})`);

    // 3) Oyuncu başka yön verince otopilot hemen kontrolü bırakır
    const gm: UcusGemi = { x: 0, z: 25_000, yon: 0, scYon: 0, hiz: 0, vx: 0, vz: 0, cekim: 0, olu: false, hizCarpani: 1, scGaz: 1, seyir: 0, surus: { x: -1, z: 0 }, hedef: null, yapi: { hiz: 180 } };
    for (let i = 0; i < 2 * 20; i++) ucusAdimi(kl, gm, 0.05, { scHiz: 1, direnc: 0, kavga: false, hedef, bak: null });
    ok(gm.x < -100, 'hareket tuşu basılıyken otopilot oyuncuyu zorlamaz');
}

// ---------------------------------------------------------------- yıldızlar gerçek oranda, rota tek yolculuk, istasyon seferi
{
    const l = galaksi(), top = Object.values(GERCEK_PAY).reduce((a, b) => a + b, 0), say: Record<string, number> = {};
    for (const s of l) say[s.yildiz] = (say[s.yildiz] ?? 0) + 1;
    for (const [tur, p] of Object.entries(GERCEK_PAY)) ok(Math.abs(say[tur] / l.length - p / top) < 0.005, `${tur} payı gerçeğe yakın (%${(say[tur] / l.length * 100).toFixed(2)} / %${(p / top * 100).toFixed(2)})`);
    ok(sonukYildizlar.length / 3 > 30_000 && sonukYildizlar.length % 3 === 0, `çıkarılanlar haritada toz olur (${sonukYildizlar.length / 3})`);
    for (let i = 0; i + 1 < HANLAR.length; i++) ok(rota(HANLAR[i], HANLAR[i + 1]), `${HANLAR[i].ad} → ${HANLAR[i + 1].ad} yolu var`);
    for (const k of [BASLANGIC, 'VN-83-2', ...GOREVLER.map(q => q.sistem)]) ok(sistemBul(k)?.kod === k, `${k} yerinde`);
    console.log(`galaksi: ${l.length} sistem, ${sonukYildizlar.length / 3} sönük; kara delik ${say.karadelik}`);

    const dt = 1 / D.TICK_HZ, e = evrenKur(77, true, 1_000_000), p = giris(e, 's', 'S', () => ({ ...deneyimli('S'), kredi: 5_000 })), kos = (sn: number) => { for (let i = 0; i < sn / dt; i++) evrenAdim(e, dt); };
    const r = rota(HANLAR[0], HANLAR[1])!, yol = r.slice(1).map(s => s.kod), gerek = r.slice(1).reduce((n, s, i) => n + yakitBedeli(uzaklik(r[i], s)), 0);
    ok(yol.length >= 2 && r.slice(1, -1).every(s => !pusuVar(s, e.zaman)), `Otrar → Suyab ${yol.length} durak, ilk yol güvenli`);
    const oz0 = p.kayit.yakit;
    evrenNiyet(e, 's', { t: 'sicra', kod: yol[yol.length - 1], yol: ['DC-37-1', yol[yol.length - 1]] });
    ok(p.sicrama === null, 'menzil dışı durak içeren rota reddedilir');
    evrenNiyet(e, 's', { t: 'sicra', kod: yol[yol.length - 1], yol }); kos(SICRAMA_HAZIRLIK + SICRAMA_YOLU + 0.3);
    ok(p.sistem === HANLAR[1].kod && p.yolda === 0, 'bütün rota tek yolculukta biter');
    ok(Math.abs(oz0 - p.kayit.yakit - gerek) < 0.5, `Öz bedeli durak durak gidince ödenenle aynı (${(oz0 - p.kayit.yakit).toFixed(1)} / ${gerek})`);
    ok(p.kayit.sicramaSayaci === yol.length, 'istasyon stoğu her durağı sayar');

    // Sefer: yalnız yanaşılmış istasyona, istasyondayken, Krediyle
    const g = () => e.sistemler[p.oda].gemiler.s, su = () => e.sistemler[p.oda];
    evrenNiyet(e, 's', { t: 'sefer', kod: HANLAR[0].kod }); ok(p.yolda === 0, 'istasyonda değilken sefer yok');
    Object.assign(g(), { x: su().sys.hanPos!.x, z: su().sys.hanPos!.z + 200, hiz: 0 }); kos(0.2);
    ok(p.hanIcinde, 'Suyab\'a yanaştı');
    evrenNiyet(e, 's', { t: 'sefer', kod: HANLAR[2].kod }); ok(p.yolda === 0, 'yanaşılmamış istasyona sefer yok');
    const kr = p.kayit.kredi, oz = p.kayit.yakit, bedel = seferBedeli(HANLAR[1], HANLAR[0]);
    evrenNiyet(e, 's', { t: 'sefer', kod: HANLAR[0].kod }); kos(SICRAMA_YOLU + 0.3);
    ok(p.sistem === HANLAR[0].kod && p.hanIcinde && p.kayit.kredi <= kr - bedel && p.kayit.yakit >= oz, `sefer istasyona yanaştırır, ${bedel} Kredi`);
    ok(seferBedeli(HANLAR[1], HANLAR[18]) > 0 && !acikHan(HANLAR[18]), 'düşmüş istasyon kapalı');
    p.kayit.istasyonlar![HANLAR[18].kod] = { donem: 0, alinan: [], satilan: [], sicrama: 0 };
    evrenNiyet(e, 's', { t: 'sefer', kod: HANLAR[18].kod }); ok(p.yolda === 0, 'düşmüş istasyona sefer yok');

    // Pusu: tehlikeli durakta yol kesilir; peşinde düşman varken sıçranmaz
    ok(l.filter(s => s.tehlike < 1.2).every(s => !pusuVar(s, 5)), 'güvenli yıldızda pusu yok');
    const oran = (a: number, b: number) => { const q = l.filter(s => s.tehlike >= a && s.tehlike < b); return q.filter(s => pusuVar(s, 5)).length / q.length; };
    ok(oran(4.5, 5.1) > oran(2, 2.5) && oran(4.5, 5.1) < 0.25, `pusu tehlikeyle artar (${oran(2, 2.5).toFixed(2)} → ${oran(4.5, 5.1).toFixed(2)})`);
    const orta = l.find(s => s.tehlike > 3 && pusuVar(s, e.zaman + SICRAMA_HAZIRLIK) && pusuVar(s, e.zaman + SICRAMA_HAZIRLIK + 1) && komsular(s).length > 2)!, [bas, son] = komsular(orta).filter(s => !s.han);
    const q = giris(e, 'q', 'Q', () => ({ ...deneyimli('Q'), han: bas.kod })), sq = () => e.sistemler[q.oda];
    const sic = (yol: string[]) => evrenNiyet(e, 'q', { t: 'sicra', kod: yol[yol.length - 1], yol });
    sic([orta.kod, son.kod]); kos(SICRAMA_HAZIRLIK + SICRAMA_YOLU + 0.3);
    ok(q.sistem === orta.kod && !!aktifBolge(sq(), q)?.dunya.dusmanlar.length, `yol ${orta.kod} durağında kesildi, pusu kuruldu`);
    sq().gemiler.q.olumsuz = true; evrenNiyet(e, 'q', { t: 'god', k: 'yakit' });
    sic([son.kod]); ok(q.sicrama === null, 'pusudayken sıçranmaz');
    hepsiniOldur(aktifBolge(sq(), q)!.dunya); kos(0.2);
    sic([son.kod]); ok(q.sicrama === son.kod, 'pusu temizlenince yol açılır');
}

// ---------------------------------------------------------------- yerdeki parça tıklanınca alınır
{
    const e = evrenKur(41), p = giris(e, 't', 'T', () => deneyimli('T')), su = e.sistemler[p.sistem], g = su.gemiler.t, dt = 1 / D.TICK_HZ;
    const av = [...su.bolgeler.values()].find(b => b.dunya.tur === 'savas') ?? null;
    g.x += 30_000; g.hiz = 0; evrenAdim(e, dt);
    const poi = pilotPoiListesi(su, p).find(q => q.tur === 'gezegen')!;
    Object.assign(g, { x: poi.x + poi.r * 1.3, z: poi.z, hiz: 0, olumsuz: true }); evrenAdim(e, dt);
    const w = aktifBolge(su, p)!.dunya, n0 = p.kayit.parcalar.length;
    void av;
    const birak = (id: number, uzak: number) => w.dusenler.push({ id, x: g.x + uzak, z: g.z, parca: { tur: 'lazer', n: 2 }, sahip: 't', bayrak: 0 });
    birak(90_001, 10); birak(90_002, 400);
    for (let i = 0; i < 20; i++) evrenAdim(e, dt);
    ok(p.kayit.parcalar.length === n0, 'tıklanmayan parça üstünden geçerken alınmaz');
    evrenNiyet(e, 't', { t: 'topla', id: 90_001 }); evrenAdim(e, dt);
    ok(p.kayit.parcalar.length === n0 + 1 && !w.dusenler.some(q => q.id === 90_001), 'yanındaki parça tıklanınca hemen alınır');
    evrenNiyet(e, 't', { t: 'topla', id: 90_002 });
    evrenNiyet(e, 't', { t: 'yon', x: -1, z: 0 }); evrenNiyet(e, 't', { t: 'yon', x: 0, z: 0 });
    for (let i = 0; i < 100; i++) evrenAdim(e, dt);
    ok(p.kayit.parcalar.length === n0 + 1, 'yön vermek toplamaktan vazgeçirir');
    evrenNiyet(e, 't', { t: 'topla', id: 90_002 });
    for (let i = 0; i < 200 && p.kayit.parcalar.length === n0 + 1; i++) evrenAdim(e, dt);
    ok(p.kayit.parcalar.length === n0 + 2, 'uzaktaki parçaya gemi gider ve alır');
    evrenNiyet(e, 't', { t: 'topla', id: 123 }); evrenNiyet(e, 't', { t: 'topla', id: 'x' as unknown as number });
    ok(!g.topla, 'olmayan parça istenemez');
}

// ---------------------------------------------------------------- savaş kuralları (Faz 1)
{
    // Aynı destek bir silaha bir kez sayılır; en güçlüsü geçer, sayılmayanın bağı yoktur
    const k = yeniKayit();
    k.parcalar = []; k.izgara = [];
    const l = parcaEkle(k, 'lazer', 0), kur = (y: { p: string; x: number; y: number; r: number }) => ok(yerlestir(k, y), `yerleşti (${y.x},${y.y})`);
    l.zar = 100; l.taslar = [];
    kur({ p: l.id, x: 3, y: 2, r: 0 });
    const yalin = saniyelikHasar(yapiOf(k)), c1 = parcaEkle(k, 'coklu', 0), c2 = parcaEkle(k, 'coklu', 2), g1 = parcaEkle(k, 'guclu', 0);
    const bos: [number, number][] = [];
    for (let y = 0; y < 8; y++) for (let x = 0; x < 9; x++) {
        const s = kopya(k); if (yerlestir(s, { p: c1.id, x, y, r: 0 }) && s.izgara.length === 2 && yapiOf(s).silahlar[0].coklu > 0) bos.push([x, y]);
    }
    ok(bos.length >= 3, `lazerin yanında üç boş kare var (${bos.length})`);
    kur({ p: c1.id, x: bos[0][0], y: bos[0][1], r: 0 });
    const tekGri = saniyelikHasar(yapiOf(k));
    kur({ p: c2.id, x: bos[1][0], y: bos[1][1], r: 0 });
    const y2 = yapiOf(k), ikisi = saniyelikHasar(y2);
    kaldir(k, c1.id);
    ok(tekGri > yalin && ikisi === saniyelikHasar(yapiOf(k)) && y2.silahlar[0].destekler.join() === c2.id && !y2.baglar.some(([a]) => a === c1.id), 'iki Çoğaltıcıdan güçlüsü sayılır, öbürünün ışığı söner');
    kur({ p: g1.id, x: bos[0][0], y: bos[0][1], r: 0 });
    ok(saniyelikHasar(yapiOf(k)) > ikisi, 'farklı destek eklemek aynısını eklemekten iyidir');
}
{
    // Düşman merdiveni: her seviyede yalnız açılmış türler doğar, her seviyede en az bir uzman vardır
    const gorulen = (seviye: number) => {
        const t = new Set<string>();
        for (let i = 0; i < 24; i++) for (const d of sistemKur({ tohum: 900 + i, seviye, tur: 'savas' }).dusmanlar) t.add(d.tur);
        return t;
    };
    const s1 = gorulen(1), s8 = gorulen(8);
    ok([...s1].every(t => dusmanAcik(t as DusmanTur, 1)) && s1.has('kalkanli') && !s1.has('kapan') && !s1.has('yansitici'), `seviye 1'de yalnız temel türler (${[...s1].join()})`);
    ok(s8.has('kapan') || s8.has('tasiyici'), `seviye 8'de yeni türler gelir (${[...s8].join()})`);
}
{
    // Sersemletme: Roket denge çubuğunu doldurur, Lazer doldurmaz; dolunca düşman durur ve %50 fazla hasar alır
    const kurS = (tur: DusmanTur) => {
        const w = sistemKur({ tohum: 77, seviye: 1, tur: 'savas', bos: true }), k = yeniKayit('S'), g = gemiEkle(w, 's', 'S', yapiOf(k));
        const d = objDusmanDogur(w, tur, g.x + 200, g.z, 's');
        d.can = d.maxCan = 1e9;
        return { w, g, d, vur: (t: 'roket' | 'lazer') => { const s = g.yapi.silahlar.find(q => q.tur === t)!; dusmanaHasar(w, d, s.hasar, g, s); } };
    };
    const a = kurS('elit');
    for (let i = 0; i < 20; i++) a.vur('lazer');
    ok(!a.d.denge && !a.d.sersem, 'Lazer sersemletmez');
    a.vur('roket');
    ok(a.d.denge === 0.5 && !a.d.sersem, 'bir Roket Elit\'in çubuğunu yarılar');
    a.vur('roket');
    ok(a.d.sersem === 2 && a.w.olaylar.some(o => o[0] === 'b' && o[4] === ALAN_KODU.sersem), 'ikincisi sersemletir');
    const once = a.d.can, s = a.g.yapi.silahlar.find(q => q.tur === 'lazer')!;
    dusmanaHasar(a.w, a.d, 1000, a.g, s);
    ok(Math.round(once - a.d.can) === 1500, 'sersemken %50 fazla hasar alır');
    const x0 = a.d.x, z0 = a.d.z;
    for (let i = 0; i < 20; i++) adim(a.w, 0.05);
    ok(a.d.x === x0 && a.d.z === z0, 'sersem düşman kıpırdamaz');
    for (let i = 0; i < 30; i++) adim(a.w, 0.05);
    a.vur('roket');
    ok(!a.d.denge && !(a.d.sersem! > 0), 'sersemlik bitince 3 sn yeniden dolmaz');
    const b = kurS('boss');
    for (let i = 0; i < 4; i++) b.vur('roket');
    ok(b.d.sersem === 2 && b.d.dengeKat === 1.5, 'muhafız dört Rokette sersemler, sonra daha dayanıklıdır');
    ok(dusmanBayragi(b.d) & DUSMAN_BAYRAK.sersem, 'sersemlik ağda görünür');
}
{
    // Ölüm satırı: kavgada en çok hasarı veren ve nedeni; kavga bitince silinir
    const w = sistemKur({ tohum: 78, seviye: 1, tur: 'savas', bos: true }), g = gemiEkle(w, 'o', 'O', yapiOf(donanimli('O')));
    const t = objDusmanDogur(w, 'topcu', g.x + 900, g.z);
    g.kalkan = 0;
    gemiyeHasar(w, 'o', 50, t.id); gemiyeHasar(w, 'o', 300, -1, undefined, 'alan', 'topcu'); gemiyeHasar(w, 'o', 200, -1, undefined, 'alan', 'topcu');
    ok(enCokYara(g)!.join() === 'topcu,500,alan', 'aynı kaynağın hasarı toplanır');
    g.kalkanBekle = 0; gemiyeHasar(w, 'o', 10, -1, undefined, 'isi');
    ok(enCokYara(g)!.join() === ',10,isi', 'kalkan dolmaya başlayınca eski kavga unutulur');
    gemiyeHasar(w, 'o', 1e7, t.id);
    ok(g.olu && enCokYara(g)![0] === 'topcu', 'ölen gemide satır durur');
}

// ---------------------------------------------------------------- Çoğaltıcı: ek atışlar zayıf vurur
{
    const at = (tur: SilahTur, coklu: number, dusmanlar: number, sn: number) => {
        const w = sistemKur({ tohum: 81, seviye: 1, tur: 'savas', bos: true }), y = yapiOf(donanimli('C'));
        const s: SilahYapi = { ...y.silahlar[0], ...SILAH[tur], pid: 'x', tur, coklu, cokluPay: 0.35, kritik: 0, destekler: [], gomuluTaslar: [] };
        const g = gemiEkle(w, 'c', 'C', { ...y, silahlar: [s], cubuk: tur === 'lazer' ? ['x', null, null, null, null] : [null, 'x', null, null, null] });
        const l = Array.from({ length: dusmanlar }, (_, i) => objDusmanDogur(w, 'avci', g.x + 150, g.z + i * 120));
        const vurulan = new Map<number, number>(l.map(d => [d.id, 0]));
        for (const d of l) { d.can = d.maxCan = 1e9; d.hiz = 0; }
        kilitle(w, g, l[0].id);
        g.olumsuz = true;
        if (tur === 'lazer') saldir(w, g, true); else beceri(w, g, 1);
        for (const m of w.mayinlar) { m.x = l[0].x; m.z = l[0].z; }
        for (let t = 0; t < sn; t += 0.05) {
            adim(w, 0.05);
            for (const [i, d] of l.entries()) { d.x = g.x + 150; d.z = g.z + i * 120; }   // Şok iter
            for (const o of w.olaylar) if (o[0] === 'v' && vurulan.has(o[1] as number)) vurulan.set(o[1] as number, vurulan.get(o[1] as number)! + o[2]);
            w.olaylar.length = 0;
            g.saldiri = false; g.cd.x = 99;   // tek atış
        }
        return { ana: vurulan.get(l[0].id)!, hepsi: [...vurulan.values()].reduce((a, b) => a + b, 0), denge: l[0].denge ?? 0 };
    };
    const kat = (a: number, b: number, k: number) => Math.abs(a / b - k) < 0.01;
    for (const [tur, sn] of [['lazer', 1.5], ['roket', 3], ['sok', 2], ['mayin', 2]] as [SilahTur, number][])
        ok(kat(at(tur, 2, 1, sn).ana, at(tur, 0, 1, sn).ana, 1.7), `${tur}: iki ek atış %35'er vurur (×${(at(tur, 2, 1, sn).ana / at(tur, 0, 1, sn).ana).toFixed(2)})`);
    ok(kat(at('yildirim', 1, 2, 1).hepsi, at('yildirim', 0, 2, 1).hepsi, 1.35), 'yandaki düşmana giden şimşek zayıftır');
    ok(kat(at('dron', 1, 1, 1.6).ana, 180 * 2.35, 1), 'iki ana dron tam, üçüncüsü %35 vurur');
    ok(Math.abs(at('roket', 1, 1, 3).denge - 1.35 / 2) < 0.01, 'zayıf atış denge çubuğunu da az doldurur');

    const kur = (tur: DestekTur | null, n: Nadirlik) => { const k = donanimli('C'); if (tur) yerlestir(k, { p: parcaEkle(k, tur, n).id, x: 4, y: 0, r: 0 }); return yapiOf(k); };
    const taban = saniyelikHasar(kur(null, 0)), kati = (tur: DestekTur, n: Nadirlik) => saniyelikHasar(kur(tur, n)) / taban;
    ok(([1.35, 1.5, 1.7, 2.05, 2.4] as const).every((k, n) => Math.abs(kati('coklu', n as Nadirlik) - k) < 0.01), 'ızgaradaki sayı aynı hesabı yazar; yeşil Çoğaltıcı griden iyidir');
    ok(([0, 1, 2, 3, 4] as Nadirlik[]).every(n => kati('coklu', n) > kati('guclu', n) && kati('coklu', n) < kati('guclu', n) * 1.4), 'Çoğaltıcı en güçlü destek ama ezip geçmez');
    const dy = { ...kur(null, 0) }, ds: SilahYapi = { ...dy.silahlar[0], ...SILAH.dron, tur: 'dron', coklu: 0, kritik: 0 };
    ok(saniyelikHasar({ ...dy, silahlar: [ds] }) === 180, 'Dron: iki dron, on saniye, yirmi saniyede bir');
}

console.log(`kontrol tamam: ${sayac} denetim geçti${SURE > 1 ? ' (süre sınırları 5 kat gevşek)' : ''}`);
