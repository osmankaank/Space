// Yeni modun kendi kendine denetimi. Çalıştır:
//   cd server && npx tsx ../shared/oyun/kontrol.ts
// Hata varsa atar; sonda süre ölçümleri yazar.

import { DUSMAN_BAYRAK, suruCoz, suruKodla, durumOrtak, durumKisisel } from './ag';
import { D, kalabalik } from './denge';
import { GK, HANLAR, HUCRE_SAYISI, galaksi, hucreSistemleri, komsular, rota, rotaYakiti, sistemBul, sistemKodu, sistemYerleri, tehlike, uzaklik, yakitBedeli, yerCoz, yogunluk, yolMesafesi, zenginlik, type Sistem } from './galaksi';
import { SEYIR_YOLU, SICRAMA_HAZIRLIK, SICRAMA_YOLU, YER_OMRU, cikis, evrenAdim, evrenKur, evrenNiyet, galaksiDurumu, giris, pilotListesi, tehlikeSeviyesi, type Evren } from './evren';
import { adim, beceri, bossuCagir, gemiEkle, git, hepsiniOldur, kilitle, saldir, sistemKur, suruYagdir, type Dunya, type Dusman, type Gemi } from './dunya';
import { haritaUret, oylamaSonucu, zarci } from './harita';
import { acikKareler, birlestir, cubukDegistir, kaldir, kayitDuzelt, lazerSec, parcaEkle, plakaAc, yeniKayit, yerlestir, type Kayit } from './kayit';
import { yapiHesapla, type TurId } from './parca';
import { katil, niyet, seferAdim, seferKur, type Sefer } from './sefer';

let sayac = 0;
function ok(kosul: unknown, mesaj: string): void {
    sayac++;
    if (!kosul) throw new Error('KONTROL BAŞARISIZ: ' + mesaj);
}
const yapiOf = (k: Kayit) => yapiHesapla(k.gemi, k.parcalar, k.izgara, acikKareler(k), k.cubuk);
const hipot = Math.hypot;
const TURLER_GOVDE: TurId[] = ['kalkan', 'motor', 'zirh'];
const dt = 1 / D.TICK_HZ;

// ---------------------------------------------------------------- ızgara, yuvalar, bağlantılar
{
    const k = yeniKayit('Deneme');
    const y = yapiOf(k);
    ok(k.izgara.length === 8, 'başlangıçta 8 parça takılı');
    ok(y.silahlar.length === 2, 'iki silah');
    ok(y.maxCan === 2860 && y.maxKalkan === 1400 && y.hiz === 168 && y.yenileme === 30, `gövde toplamları ${y.maxCan}/${y.maxKalkan}/${y.hiz}/${y.yenileme}`);
    ok(y.baglar.length === 0, 'destek yokken ışık yok');
    const lazerId = k.parcalar.find(p => p.tur === 'lazer')!.id, roketId = k.parcalar.find(p => p.tur === 'roket')!.id;
    ok(y.cubuk[0] === lazerId && y.cubuk[1] === roketId && y.cubuk[2] === null, 'Boşluk Lazer, Q Roket');
    ok(y.yuva[k.parcalar.find(p => p.tur === 'kalkan')!.id] === 1.4 && Object.keys(y.yuva).length === 4, 'iki Kalkan ve iki Motor kendi yuvasında ▲ (2 kare: +%40)');

    const c = parcaEkle(k, 'coklu', 0);
    ok(yerlestir(k, { p: c.id, x: 3, y: 1, r: 0 }), 'Çoğaltıcı (3,1)e sığar');
    const y2 = yapiOf(k);
    ok(y2.silahlar.every(s => s.coklu === 1), 'Çoğaltıcı iki silaha birden bağlanır');
    ok(y2.baglar.length === 2, 'iki ışık');

    // Patlatıcı yokken Genişletici Lazer'e bir şey yapmaz, Roket'e yapar.
    const k2 = yeniKayit();
    const g = parcaEkle(k2, 'genis', 0);
    ok(yerlestir(k2, { p: g.id, x: 3, y: 1, r: 0 }), 'Genişletici sığar');
    const y3 = yapiOf(k2);
    ok(y3.silahlar.find(s => s.tur === 'lazer')!.alan === 0, 'Patlamasız Lazer\'de Genişletici boşa');
    ok(y3.baglar.length === 1 && y3.baglar[0][1] === y3.silahlar.find(s => s.tur === 'roket')!.pid, 'Genişletici yalnızca Roket\'e ışık yakar');

    // Gemi dışı ve kilitli kare reddedilir; iki parçanın üstüne konmaz.
    const z = parcaEkle(k, 'zirh', 0);
    ok(!yerlestir(k, { p: z.id, x: 0, y: 0, r: 0 }), 'gemi dışına konmaz');
    ok(!yerlestir(k, { p: z.id, x: 0, y: 4, r: 0 }), 'kilitli kareye konmaz');
    const m = parcaEkle(k, 'motor', 0);
    ok(!yerlestir(k, { p: m.id, x: 4, y: 3, r: 0 }), 'iki parçanın (iki Zırh) üstüne konmaz');
    ok(yerlestir(k, { p: z.id, x: 6, y: 1, r: 0 }), 'boş kareye konur');

    // Yer değiştirme (§12): tek parçanın üstüne bırakılan parça onun yerine geçer, o ambara iner.
    const eskiZirh = k.izgara.find(q => q.x === 4 && q.y === 3)!.p;
    const z2 = parcaEkle(k, 'zirh', 2);
    ok(yerlestir(k, { p: z2.id, x: 4, y: 3, r: 0 }), 'üstüne bırakınca yer değiştirir');
    ok(!k.izgara.some(q => q.p === eskiZirh) && k.izgara.some(q => q.p === z2.id), 'eski parça ambarda, yenisi takılı');

    // Gövde Plakası kilitli kareyi açar, plaka harcanır.
    const pl = parcaEkle(k, 'plaka', 0);
    ok(!yerlestir(k, { p: pl.id, x: 2, y: 1, r: 0 }), 'plaka ızgaraya takılmaz');
    ok(!plakaAc(k, pl.id, 2, 1), 'açık kare plakayla açılmaz');
    ok(plakaAc(k, pl.id, 0, 4) && !k.parcalar.some(p => p.id === pl.id), 'plaka (0,4)ü açtı, harcandı');
    ok(yerlestir(k, { p: eskiZirh, x: 0, y: 4, r: 0 }), 'açılan kareye parça konur');
    ok(yapiOf(k).yuva[eskiZirh] === 0.8, 'Zırh Kalkan yuvasının bir karesinde ▼ %20');

    // Silah bir yuvaya değerse zayıflar (silahın yuvası yok).
    const k3 = yeniKayit();
    const roket3 = k3.parcalar.find(p => p.tur === 'roket')!;
    const kalkan3 = k3.izgara.find(q => k3.parcalar.find(p => p.id === q.p)!.tur === 'kalkan')!;
    kalkan3.y = 1; kalkan3.x = 3;   // bir Kalkan düz karelere: (3..4, 1)
    ok(yapiOf(k3).maxKalkan === 500 + 700, `yuvasız Kalkan tam değer, yuvadaki +%40 (${yapiOf(k3).maxKalkan})`);
    ok(yerlestir(k3, { p: roket3.id, x: 0, y: 3, r: 0 }), 'Roket Kalkan yuvasına konabilir');
    ok(Math.round(yapiOf(k3).silahlar.find(s => s.tur === 'roket')!.hasar) === 900, 'Roket yuvanın 2 karesinde ×0,6');
    // Kare başına (v6): tek kendi karesi +%20.
    const k6 = yeniKayit();
    const kal6 = k6.izgara.find(q => k6.parcalar.find(p => p.id === q.p)!.tur === 'kalkan')!;
    kal6.x = 1;   // (1,3) yuva + (2,3) düz
    ok(yapiOf(k6).yuva[kal6.p] === 1.2 && yapiOf(k6).maxKalkan === 600 + 700, 'tek yuva karesi +%20');

    // Motor, Kalkan, Zırh yoksa: hız, kalkan, can yenileme 0; Motorsuz gemi gidemez.
    const k7 = yeniKayit();
    for (const q of [...k7.izgara]) if (TURLER_GOVDE.includes(k7.parcalar.find(p => p.id === q.p)!.tur)) kaldir(k7, q.p);
    const y7 = yapiOf(k7);
    ok(y7.hiz === 0 && y7.maxKalkan === 0 && y7.yenileme === 0 && y7.maxCan === 2500, 'gövde parçası yoksa hız, kalkan, yenileme 0');
    const w7 = sistemKur({ tohum: 1, seviye: 1, tur: 'hangar', yedek: 3 });
    const g7 = gemiEkle(w7, 'a', 'A', y7);
    const x7 = g7.x;
    git(w7, g7, g7.x + 400, g7.z);
    for (let i = 0; i < 40; i++) adim(w7, dt);
    ok(g7.x === x7, 'Motorsuz gemi yerinden kımıldamaz');

    // Eylem çubuğu (v6): [0] seçili lazer, Q-R yer değiştirir; yeni silah ilk boş Q-R tuşuna.
    const k4 = yeniKayit();
    const roket4 = k4.parcalar.find(p => p.tur === 'roket')!.id;
    ok(!cubukDegistir(k4, 0, 1), 'Boşluk kutusu Q-R ile yer değiştirmez');
    ok(cubukDegistir(k4, 1, 3) && yapiOf(k4).cubuk[3] === roket4 && k4.cubuk[1] === null, 'Q-R kutuları yer değiştirir');
    const mayin = parcaEkle(k4, 'mayin', 0);
    ok(yerlestir(k4, { p: mayin.id, x: 3, y: 1, r: 0 }) && k4.cubuk[1] === mayin.id, 'yeni silah ilk boş tuşa (Q)');
    const k5 = yeniKayit();
    const ilk5 = k5.cubuk[0]!, lz5 = parcaEkle(k5, 'lazer', 1);
    ok(yerlestir(k5, { p: lz5.id, x: 4, y: 1, r: 1 }) && k5.cubuk[0] === ilk5 && !k5.cubuk.includes(lz5.id), 'ikinci lazer tuş almaz, Boşluk ilk lazerde');
    ok(lazerSec(k5, lz5.id) && yapiOf(k5).cubuk[0] === lz5.id, 'tıklanan lazer Boşluk\'un lazeri');
    ok(!lazerSec(k5, k5.cubuk[1]!) && !lazerSec(k5, lz5.id), 'lazer olmayan ya da zaten seçili seçilmez');
    ok(kaldir(k5, lz5.id) && k5.cubuk[0] === ilk5, 'seçili lazer sökülünce ilk lazer');

    // Eski kayıt (surum 1) taşınır: parçalar kalır, başlangıç düzeni en iyi parçalarla kurulur.
    const eski = kayitDuzelt({ ad: 'x', kredi: 50, gemi: 1, sonrakiId: 9, parcalar: [
        { id: 'p1', tur: 'lazer', n: 0 }, { id: 'p2', tur: 'lazer', n: 2 }, { id: 'p3', tur: 'roket', n: 0 }, { id: 'p4', tur: 'coklu', n: 1 },
    ], izgara: [{ p: 'p1', x: 1, y: 0, r: 0 }, { p: 'p4', x: 2, y: 1, r: 0 }] });
    ok(eski.surum === 3 && eski.parcalar.length === 4 && eski.kredi === 50, 'eski kayıt: parçalar ve Kredi kaldı');
    ok(eski.izgara.some(q => q.p === 'p2' && q.x === 2 && q.y === 0) && !eski.izgara.some(q => q.p === 'p1'), 'en iyi Lazer başlangıç yerine');
    ok(eski.cubuk[0] === 'p2' && eski.cubuk[1] === 'p3', 'eski kayıtta çubuk kuruldu');

    // v6 göçü (surum 2): 4 karelik Kalkan yuvaya en çok değen 2 karesine iner; eksik ikinci Kalkan verilir.
    const v5 = kayitDuzelt({ surum: 2, ad: 'x', sonrakiId: 5, parcalar: [{ id: 'p1', tur: 'kalkan', n: 0 }, { id: 'p2', tur: 'lazer', n: 0 }],
        izgara: [{ p: 'p1', x: 4, y: 3, r: 0 }, { p: 'p2', x: 2, y: 0, r: 0 }], cubuk: ['p2'] });
    ok(v5.surum === 3 && v5.izgara.some(q => q.p === 'p1' && q.x === 6 && q.y === 3) && yapiOf(v5).yuva.p1 === 1.4, 'eski Kalkan yuvadaki 2 karesine indi');
    ok(v5.parcalar.filter(p => p.tur === 'kalkan').length === 2 && v5.izgara.length === 2, 'eksik Kalkan verildi; yeri doluysa ambarda');
    const v5b = kayitDuzelt({ surum: 2, ad: 'x', parcalar: [{ id: 'p1', tur: 'kalkan', n: 0 }], izgara: [{ p: 'p1', x: 0, y: 3, r: 0 }] });
    ok(v5b.izgara.length === 2 && yapiOf(v5b).maxKalkan === 1400, 'ikinci Kalkan boş yuvaya takıldı');

    // Bozuk kayıt onarılır.
    const bozuk = kayitDuzelt({ surum: 3, ad: 'x', kredi: -5, acilan: { 1: ['0,4', '3,3', 'yok'] }, parcalar: [{ id: 'p1', tur: 'yok', n: 9 }, { id: 'p2', tur: 'lazer', n: 9 }], izgara: [{ p: 'p2', x: 99, y: 0, r: 0 }], cubuk: ['p2', 5] });
    ok(bozuk.kredi === 0 && bozuk.parcalar.length === 1 && bozuk.parcalar[0].n === 4 && bozuk.izgara.length === 0, 'kayitDuzelt onarır');
    ok(acikKareler(bozuk).join() === '0,4' && bozuk.cubuk.every(x => x === null), 'açılan kareler ve çubuk süzülür');
}

// ---------------------------------------------------------------- birleştirme
{
    const k = yeniKayit();
    k.kredi = 1000;
    const a = parcaEkle(k, 'coklu', 0);
    parcaEkle(k, 'coklu', 0);
    ok(!birlestir(k, a.id).tamam, '2 parça yetmez');
    parcaEkle(k, 'coklu', 0);
    yerlestir(k, { p: a.id, x: 3, y: 1, r: 0 });
    const r = birlestir(k, a.id);
    ok(r.tamam && r.bedel === 120 && r.yeni!.n === 1, '3 Gri Çoğaltıcı → Yeşil');
    ok(k.parcalar.filter(p => p.tur === 'coklu').length === 1, 'üçü gitti, biri geldi');
    ok(k.izgara.some(z => z.p === r.yeni!.id && z.x === 3 && z.y === 1), 'yeni parça takılının yerine oturdu');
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
}

// ---------------------------------------------------------------- harita ve oylama
{
    for (let t = 1; t <= 300; t++) {
        const h = haritaUret(t * 7919, 1 + (t % 5));
        const son = Math.max(...h.dugumler.map(d => d.sutun));
        ok(h.dugumler.some(d => d.tur === 'istasyon'), `İstasyon garanti (tohum ${t})`);
        ok(h.dugumler.filter(d => d.tur === 'final').length === 1, 'tek Final');
        for (const d of h.dugumler) {
            if (d.sutun < son) ok(d.baglar.length >= 1, `${d.id} çıkışsız`);
            if (d.sutun > 0) ok(h.dugumler.some(o => o.baglar.includes(d.id)), `${d.id} girişsiz`);
        }
        // Başlangıçtan Final'e yol var.
        const gorulen = new Set([h.baslangic]);
        const sira = [h.baslangic];
        while (sira.length) {
            const id = sira.pop()!;
            const d = h.dugumler.find(x => x.id === id)!;
            for (const b of d.baglar) if (!gorulen.has(b)) { gorulen.add(b); sira.push(b); }
        }
        ok(h.dugumler.filter(d => d.tur === 'final').every(d => gorulen.has(d.id)), 'Final\'e yol');
    }
    const zar = zarci(1);
    ok(oylamaSonucu({ a: 'x', b: 'x', c: 'y' }, ['x', 'y'], zar) === 'x', 'çoğunluk kazanır');
    ok(oylamaSonucu({}, ['x', 'y'], zar) === null, 'oy yoksa null');
    const esit = new Set<string>();
    for (let i = 0; i < 50; i++) esit.add(oylamaSonucu({ a: 'x', b: 'y' }, ['x', 'y', 'ev'], zar)!);
    ok(esit.size === 2 && !esit.has('ev'), 'eşitlikte eşitler arasından rastgele');
}

// ---------------------------------------------------------------- av: kalabalık, huylar, radar (§4)
function bosSistem(seviye = 1): { w: Dunya; g: Gemi; k: Kayit } {
    const w = sistemKur({ tohum: 11, seviye, tur: 'savas', yedek: 3 });
    w.dusmanlar = [];
    w.enkazlar = [];
    const k = yeniKayit();
    const g = gemiEkle(w, 'a', 'A', yapiOf(k));
    return { w, g, k };
}
/** Düşmanı elle koy (dusmanYap dışa açık değil): başka bir sistemin Gezgin'ini kalıp olarak al, değerleri türe göre yaz. */
function koy(w: Dunya, tur: Dusman['tur'], x: number, z: number, can?: number): Dusman {
    const kaynak = sistemKur({ tohum: 99, seviye: 1, tur: 'savas', yedek: 0 }).dusmanlar[0];
    const s = tur === 'elit' ? D.ELIT : tur === 'avci' ? D.AVCI : D.GEZGIN;
    const d: Dusman = {
        ...kaynak, id: 1000 + w.dusmanlar.length, tur, x, z, evX: x, evZ: z, gezX: x, gezZ: z,
        can: can ?? s.can, maxCan: can ?? s.can, hiz: s.hiz, hasar: s.hasar, yaricap: s.yaricap, cd: 0.5,
        saldirgan: tur === 'avci', ofke: null, donus: false, uzak: 0, grup: 0, tekrar: false, enkaz: null,
    };
    w.dusmanlar.push(d);
    return d;
}
function don(w: Dunya, sn: number, her?: () => void): void {
    for (let i = 0; i < sn * D.TICK_HZ; i++) { her?.(); w.olaylar.length = 0; adim(w, dt); }
}
{
    // Kalabalık eğrisi: seviye 1'de ~9, en çok ~12 düşman; girişin çevresi boş.
    for (const tohum of [1, 2, 3, 4, 5]) {
        const w = sistemKur({ tohum, seviye: 1, tur: 'savas', yedek: 3 });
        ok(w.dusmanlar.length >= 6 && w.dusmanlar.length <= 12, `seviye 1'de ${w.dusmanlar.length} düşman`);
        ok(w.dusmanlar.every(d => d.tur === 'suru' && !d.saldirgan), 'seviye 1: hepsi pasif Gezgin');
        ok(w.dusmanlar.every(d => hipot(d.x - D.GIRIS.x, d.z - D.GIRIS.z) > D.GIRIS_BOS - 200), 'girişin çevresinde düşman yok');
    }
    ok(kalabalik(1).grup === 6 && kalabalik(25).boy[1] === 14 && kalabalik(3).grup === 7, 'kalabalık eğrisi');
    const og = sistemKur({ tohum: 3, seviye: 1, tur: 'savas', yedek: 3, ogretici: 1 });
    ok(og.dusmanlar.length === 4 && og.enkazlar.length === 0 && og.gereken === 4, 'öğretici: 4 tek Gezgin, 4 puanla boss');
    const s5 = sistemKur({ tohum: 3, seviye: 5, tur: 'savas', yedek: 3 });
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
    ok(!h1.donus && h1.can === h1.maxCan && hipot(h1.x - h1.evX, h1.z - h1.evZ) < 30, 'yerine döndü, canı doldu');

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
    ok(yerlestir(l.k, { p: cl.id, x: 3, y: 1, r: 0 }), 'Çoğaltıcı sığar');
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
    ok(yerlestir(c.k, { p: kt.id, x: 3, y: 1, r: 0 }), 'Kritik Tetikleyici sığar');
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
    yerlestir(d.k, { p: ht.id, x: 4, y: 1, r: 0 });   // yalnızca Roket'e değer
    d.g.yapi = yapiOf(d.k);
    ok(d.g.yapi.silahlar.find(s => s.tur === 'roket')!.tHasar === 1 && d.g.yapi.silahlar.find(s => s.tur === 'lazer')!.tHasar === 0, 'Hasar Tetikleyici yalnızca Roket\'te (Turuncu %100)');
    const vuran = koy(d.w, 'avci', d.g.x + 250, d.g.z);
    let tetik = 0;
    don(d.w, 25, () => { tetik += d.w.olaylar.filter(o => o[0] === 'a' && o[1] === 'a' && o[2] === vuran.id && o[3] === 1).length; });
    ok(tetik >= 1, `hasar alınca Roket kendiliğinden vurana (${tetik})`);

    // Otomatik Ateşleyici pasif düşmana ateş etmez; bize saldırana eder.
    const e = bosSistem();
    const ot = parcaEkle(e.k, 'otomatik', 0);
    yerlestir(e.k, { p: ot.id, x: 3, y: 1, r: 0 });
    e.g.yapi = yapiOf(e.k);
    const p1 = koy(e.w, 'suru', e.g.x + 250, e.g.z);
    let oto = 0;
    don(e.w, 3, () => { oto += e.w.olaylar.filter(o => o[0] === 'a' && o[1] === 'a').length; });
    ok(oto === 0 && p1.ofke === null, 'Otomatik Ateşleyici pasife ateş etmez');
    p1.ofke = 'a';
    don(e.w, 3, () => { oto += e.w.olaylar.filter(o => o[0] === 'a' && o[1] === 'a').length; });
    ok(oto >= 2, `Otomatik Ateşleyici bize saldırana ateşler (${oto})`);
}

// ---------------------------------------------------------------- sefer: baştan sona
/** Basit pilot: en yakın düşmanı seç, yanına uç, Boşluk. */
function pilot(s: Sefer, id: string): void {
    const w = s.dunya, g = w.gemiler[id];
    if (!g || g.olu || s.durum !== 'sistem') return;
    let d = w.dusmanlar.find(x => x.id === g.kilit && !x.olu);
    if (!d) {
        d = w.dusmanlar.filter(x => !x.olu).sort((a, b) => hipot(a.x - g.x, a.z - g.z) - hipot(b.x - g.x, b.z - g.z))[0];
        if (!d) return;
        niyet(s, id, { t: 'kilit', id: d.id });
    }
    if (hipot(d.x - g.x, d.z - g.z) > 330) niyet(s, id, { t: 'git', x: d.x, z: d.z });
    if (!g.saldiri) niyet(s, id, { t: 'saldir', ac: true });
}
function kos(s: Sefer, sn: number, kosul?: () => boolean, ucan?: string): void {
    for (let i = 0; i < sn * D.TICK_HZ; i++) {
        if (ucan) pilot(s, ucan);
        s.dunya.olaylar.length = 0;   // sunucu gibi: olaylar gönderilmiş say
        seferAdim(s, dt);
        if (kosul?.()) return;
    }
}
{
    const s = seferKur(42);
    const k = katil(s, 'ali', 'Ali', yeniKayit('Ali'));
    ok(s.dunya.gemiler.ali && s.durum === 'hangar', 'hangarda gemi var');
    niyet(s, 'ali', { t: 'hazir', ac: true });
    kos(s, 0.2);
    ok(s.durum === 'sistem' && s.ogretici && s.harita!.dugumler.length === 3, 'öğretici sefer başladı');
    ok(s.dunya.yedek === 3, 'tek kişide 3 yedek');
    ok(k.yedekKayit !== null, 'sefer başı kaydı alındı');
    ok(s.dunya.dusmanlar.length === 4 && s.dunya.ogretici === 1, 'öğretici ilk sistem: 4 Gezgin');

    // Ölümsüz pilot: 4 Gezgin kesilir, boss çubuğu dolar, boss gelir.
    const g = s.dunya.gemiler.ali;
    niyet(s, 'ali', { t: 'god', k: 'olumsuz' });
    kos(s, 240, () => s.dunya.faz === 'boss', 'ali');
    ok(k.kayit.istatistik.kesilen >= 4, `Gezginler kesildi (${k.kayit.istatistik.kesilen})`);
    ok(s.dunya.faz === 'boss' && s.dunya.dusmanlar.some(d => d.tur === 'boss'), 'boss geldi');
    ok(g.can === g.yapi.maxCan || g.olumsuz, 'ölümsüz');
    const boss = s.dunya.dusmanlar.find(d => d.tur === 'boss')!;
    ok(boss.maxCan < D.BOSS.can * 0.5, 'öğreticinin ilk boss\'u küçük');

    niyet(s, 'ali', { t: 'god', k: 'oldur' });
    kos(s, 0.1);
    ok(s.dunya.faz === 'sandik', 'boss yenildi: kart seçimi yok, düşenler toplanır');
    kos(s, D.SANDIK_SURESI + 1, () => !!s.oylama);
    ok(s.oylama && s.oylama.secenekler.includes('ev'), 'oylama açıldı');

    // Tek kişi: ilk oy hemen geçerli. Sıradaki sisteme sıçra.
    const sonraki = s.oylama!.secenekler[0];
    niyet(s, 'ali', { t: 'oy', s: sonraki });
    ok(s.durum === 'gecis', 'sıçrama başladı');
    kos(s, D.GECIS_SURESI + 0.2);
    ok(s.durum === 'sistem' && s.dugum === sonraki && s.dunya.ilkDusus === 'coklu', 'ikinci sistem, Çoğaltıcı düşecek');
    ok(s.dunya.ogretici === 2 && s.dunya.dusmanlar.length >= 6, 'öğretici ikinci sistem: gruplar');

    // Destekli kurulum (seferde bulunmuş gibi), sonra eve dön → taşıma gemisi → sıçrar.
    for (const [tur, x, y] of [['coklu', 3, 1], ['patlama', 4, 1], ['hizli', 1, 1]] as const) {
        niyet(s, 'ali', { t: 'god', k: 'parca', a: [tur, '3'] });
        niyet(s, 'ali', { t: 'yerlestir', p: k.kayit.parcalar[k.kayit.parcalar.length - 1].id, x, y, r: 0 });
    }
    ok(s.dunya.gemiler.ali.yapi.silahlar.find(x => x.tur === 'lazer')!.coklu === 3, 'seferde takılan parça hemen geçerli');
    niyet(s, 'ali', { t: 'god', k: 'olumsuz' });   // yeni sistem = yeni gemi
    niyet(s, 'ali', { t: 'god', k: 'gec' });
    kos(s, 0.2, () => !!s.oylama);
    niyet(s, 'ali', { t: 'oy', s: 'ev' });
    ok(s.dunya.faz === 'tahliye' && s.dunya.tasima, 'taşıma gemisi geldi');
    const kredi = k.kayit.kredi;
    let dalgaDusman = 0;
    kos(s, D.TAHLIYE_SURESI + 1, () => {
        dalgaDusman = Math.max(dalgaDusman, s.dunya.dusmanlar.filter(d => d.ofke === 'T').length);
        return s.durum === 'sonuc';
    }, 'ali');
    ok(dalgaDusman >= 2, `tahliye dalgası taşıma gemisine saldırdı (${dalgaDusman})`);
    ok(s.durum === 'sonuc' && s.kazandi === true, `sefer kazanıldı (taşıma canı ${s.dunya.tasima?.can})`);
    ok(k.sonuc?.kazandi && k.kayit.kredi >= kredi && k.kayit.ogretici, 'kazanç kaldı, öğretici bitti');
    ok(k.kaydet, 'kayıt diske yazılacak');
    niyet(s, 'ali', { t: 'tamam' });
    kos(s, 0.1);
    ok(s.durum === 'hangar' && s.dunya.gemiler.ali, 'hangara dönüldü');

    // İkinci sefer (öğretici değil) ve kayıp: kayıt geri döner, Kredi'nin yarısı kalır.
    const yedekParca = k.kayit.parcalar.length;
    const yedekKredi = k.kayit.kredi;
    niyet(s, 'ali', { t: 'hazir', ac: true });
    kos(s, 0.1);
    ok(s.durum === 'sistem' && !s.ogretici && s.harita!.dugumler.length > 3, 'dallanan harita');
    niyet(s, 'ali', { t: 'god', k: 'parca', a: ['zincir', '2'] });
    k.kazanilan = 101;   // seferde 101 Kredi toplanmış say
    k.kayit.kredi += 101;
    niyet(s, 'ali', { t: 'god', k: 'kaybet' });
    kos(s, 0.1);
    ok(s.durum === 'sonuc' && s.kazandi === false, 'sefer kaybedildi');
    ok(k.kayit.parcalar.length === yedekParca, 'bulunan parça kayboldu');
    ok(k.kayit.kredi === yedekKredi + 50, `Kredi'nin yarısı kaldı (${k.kayit.kredi - yedekKredi})`);
    ok(k.sonuc!.parcalar.length === 1 && k.sonuc!.kredi === 50, 'sonuç ekranı kaybı gösterir');
}

// ---------------------------------------------------------------- boss çubuğu ve ganimet (v6)
{
    // Çubuk zamanla dolmaz; her yaratık istasyonu (enkaz) 1/sayı doldurur.
    const w = sistemKur({ tohum: 5, seviye: 1, tur: 'savas', yedek: 3 });
    const g = gemiEkle(w, 'a', 'A', yapiOf(yeniKayit()));
    g.olumsuz = true;
    don(w, 30);
    ok(w.bar === 0 && w.gereken === D.BAR_TAM, 'çubuk zamanla dolmaz');
    const e = w.enkazlar[0];
    g.x = e.x; g.z = e.z + 200;
    don(w, 0.1);
    ok(e.durum === 1, 'istasyon savunması uyandı');
    hepsiniOldur(w);
    ok(e.durum === 2 && Math.abs(w.bar - 1 / w.enkazlar.length) < 1e-9, `istasyon çubuğun 1/${w.enkazlar.length}'ini doldurdu (${w.bar})`);

    // Boss ne düşürürse o (kart yok); bazen hiçbir şey.
    let dolu = 0, bos = 0;
    for (let t = 1; t <= 200; t++) {
        const b = sistemKur({ tohum: t, seviye: 1, tur: 'savas', yedek: 3 });
        gemiEkle(b, 'a', 'A', yapiOf(yeniKayit()));
        bossuCagir(b);
        don(b, 3.2);
        ok(b.faz === 'boss', 'boss geldi');
        hepsiniOldur(b);
        ok(b.faz === 'sandik', 'boss ölünce toplama arası');
        if (b.dusenler.length) dolu++; else bos++;
        if (t === 1) {
            const top = b.krediler.reduce((n, k) => n + k.deger, 0);
            ok(top === D.BOSS.kredi && b.krediler.length === 24 && b.krediler.every(k => k.deger >= 2),
                `boss Kredi'si tam bölünür (${top} Kredi / ${b.krediler.length} parçacık)`);
        }
    }
    // Beklenen dolu: 200 × (1 − (1 − BOSS_PARCA)(1 − PLAKA_BOSS)) ≈ 56.
    ok(dolu > 30 && dolu < 90 && bos > 110, `boss bazen kutu bırakır, çoğu kez boş (${dolu} dolu / ${bos} boş)`);
}

// ---------------------------------------------------------------- co-op: oylama süresi
{
    const s = seferKur(7);
    katil(s, 'a', 'A', yeniKayit('A'));
    katil(s, 'b', 'B', yeniKayit('B'));
    niyet(s, 'a', { t: 'hazir', ac: true });
    kos(s, 0.1);
    ok(s.durum === 'hangar', 'herkes hazır olmadan başlamaz');
    niyet(s, 'b', { t: 'hazir', ac: true });
    kos(s, 0.1);
    ok(s.durum === 'sistem' && s.dunya.yedek === 4, 'iki kişide 4 yedek');
    ok(s.dunya.oyuncu === 2, 'sistem ekip büyüklüğünü bilir');
    niyet(s, 'a', { t: 'god', k: 'gec' });
    kos(s, 0.2, () => !!s.oylama);
    ok(s.oylama && s.oylama.kalan < 0, 'süre ilk oya kadar başlamaz');
    niyet(s, 'a', { t: 'oy', s: s.oylama!.secenekler[0] });
    ok(s.oylama && s.oylama.kalan === D.OYLAMA_SURESI, 'ilk oyla 15 sn başlar');
    kos(s, D.OYLAMA_SURESI + 0.2, () => s.durum === 'gecis');
    ok(s.durum === 'gecis', 'süre bitince tek oy kazanır');
}

// ---------------------------------------------------------------- galaksi (§17)
{
    const t0 = performance.now();
    const hepsi = galaksi();
    const ms = performance.now() - t0;
    ok(hepsi.length > 40_000 && hepsi.length < 120_000, `galaksi büyüklüğü ${hepsi.length}`);
    ok(new Set(hepsi.map(s => s.kod)).size === hepsi.length, 'her kod tek bir sistemin');
    const H = GK.HUCRE, R = GK.R, J = GK.SICRAMA, N = HUCRE_SAYISI;
    const hucre = (s: { x: number; z: number }) => [Math.floor((s.x + R) / H), Math.floor((s.z + R) / H)] as const;
    const [hx, hz] = hucre(HANLAR[5]);
    ok(hucreSistemleri(hx, hz).length > 0 && JSON.stringify(hucreSistemleri(hx, hz)) === JSON.stringify(hucreSistemleri(hx, hz)), 'aynı hücre hep aynı sistemleri verir');
    for (let i = 0; i < hepsi.length; i += 997) ok(JSON.stringify(sistemBul(hepsi[i].kod)) === JSON.stringify(hepsi[i]), `kod geri çözülür: ${hepsi[i].kod}`);
    for (const k of ['ZZ-99-1', 'XA-00-1', 'AA-00-999', 'AA-00-0', 'merhaba', '']) ok(sistemBul(k) === null, `geçersiz kod: "${k}"`);

    ok(HANLAR.length === 24 && HANLAR[0].ad === 'Sultanhanı' && HANLAR[0].tehlike < 1.25 && HANLAR.every(h => h.tehlike >= HANLAR[0].tehlike),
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

    // Her handan sonrakine 1000 ışık yılı sıçramalarla gidilebilir (açgözlü yürüyüş, 5×5 hücre komşuluk).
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
            for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (const s of izgara.get((cx + a) * N + cz + b) ?? []) {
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
    for (const [r, ad] of [[r1, 'Ağzıkara'], [r2, 'Hatun']] as const) {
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
            for (const y of Object.values(e.yerler)) y.dunya.olaylar.length = 0;
            evrenAdim(e, dt);
            if (kosul?.()) return;
        }
    };
    const p = giris(e, 'ali', 'Ali', () => yeniKayit('Ali'));
    const han = e.yerler['Sultanhanı'];
    ok(p.yer === 'Sultanhanı' && han?.han && han.dunya.gemiler.ali && !p.yedekKayit, 'yeni pilot Sultanhanı\'nda yanaşık başlar');
    ok(han.dunya.dusmanlar.length === 0 && han.dunya.istasyon && p.tuccar?.length === 3, 'handa istasyon ve tüccar var, yaratık yok');
    const komsu = komsular(HANLAR[0]).filter(s => !s.han).sort((a, b) => a.tehlike - b.tehlike)[0];
    ok(komsu && komsu.tehlike < 1.6, `Sultanhanı'nın yanında kolay bir sistem var (${komsu?.kod}, tehlike ${komsu?.tehlike.toFixed(2)})`);

    evrenNiyet(e, 'ali', { t: 'sicra', kod: HANLAR[3].kod });
    ok(!p.sicrama, 'menzil dışına sıçranmaz');
    evrenNiyet(e, 'ali', { t: 'sicra', kod: 'ZZ-99-9' });
    ok(!p.sicrama, 'olmayan sisteme sıçranmaz');
    evrenNiyet(e, 'ali', { t: 'sicra', kod: komsu.kod });
    ok(p.sicrama === komsu.kod && han.dunya.gemiler.ali.sarj === SICRAMA_HAZIRLIK, 'sıçrama hazırlığı başladı');
    evrenNiyet(e, 'ali', { t: 'sicra', kod: null });
    ok(!p.sicrama && han.dunya.gemiler.ali.sarj === 0, 'hazırlık kesilebilir');
    evrenNiyet(e, 'ali', { t: 'sicra', kod: komsu.kod });
    kos(SICRAMA_HAZIRLIK - 0.2);
    ok(p.yolda === 0 && han.dunya.gemiler.ali, 'hazırlık sürerken gemi yerinde');
    kos(0.3);
    ok(p.yolda > 0 && p.yer === komsu.kod && !han.dunya.gemiler.ali && !e.yerler[komsu.kod].dunya.gemiler.ali, 'yolculukta gemi hiçbir yerde değil');
    ok(p.yedekKayit !== null && !p.tuccar, 'handan ayrılınca kayıt yedeklendi (risk başladı)');
    kos(SICRAMA_YOLU);
    const y1 = e.yerler[komsu.kod];
    const g1 = y1.dunya.gemiler.ali;
    ok(p.yolda === 0 && g1 && !g1.olu && !y1.han, 'varıldı: gemi girişte');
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

    // Yolda bulunan parça ve Kredi; ölünce yedeğe dönülür, Kredi'nin yarısı kalır, son handa doğulur.
    const once = { kredi: p.yedekKayit!.kredi, parca: p.yedekKayit!.parcalar.length };
    evrenNiyet(e, 'ali', { t: 'god', k: 'parca', a: ['coklu', '1'] });
    y1.dunya.kazanc.kredi += 101;
    kos(0.1);
    ok(p.kayit.parcalar.length === once.parca + 1 && p.kazanilan === 101, 'yolda parça ve Kredi bulundu');
    evrenNiyet(e, 'ali', { t: 'god', k: 'kaybet' });
    kos(0.1);
    ok(g1.olu && p.olum > 0 && p.yer === komsu.kod, 'gemi düştü, doğuş sayılıyor');
    kos(D.DOGUS_SURESI);
    const hanG = e.yerler['Sultanhanı'].dunya.gemiler.ali;
    ok(p.yer === 'Sultanhanı' && hanG && !hanG.olu && p.olum < 0, 'son handa doğdu');
    ok(p.kayit.parcalar.length === once.parca && p.kayit.kredi === once.kredi + 50, `bulunan parça gitti, Kredi'nin yarısı kaldı (+${p.kayit.kredi - once.kredi})`);
    ok(!p.yedekKayit && p.kaydet, 'handa: güvende, kayıt yazılacak');

    // Bulunanla hana dönünce ambar güvende.
    const sic = (kod: string) => { evrenNiyet(e, 'ali', { t: 'sicra', kod }); kos(SICRAMA_HAZIRLIK + SICRAMA_YOLU + 0.3); };
    sic(komsu.kod);
    evrenNiyet(e, 'ali', { t: 'god', k: 'parca', a: ['zincir', '2'] });
    const parca = p.kayit.parcalar.length;
    p.kaydet = false;
    sic('Sultanhanı');
    ok(p.yer === 'Sultanhanı' && !p.yedekKayit && p.kaydet && p.kayit.parcalar.length === parca && p.kayit.han === 'Sultanhanı', 'hana yanaşınca ambar güvende, kayıt yazılır');

    // Riskteyken çıkış: pilot bellekte kalır, yer kapanır, dönünce aynı sistemde yeni gemiyle başlar.
    sic(komsu.kod);
    const no = e.yerler[komsu.kod].sistemNo;
    cikis(e, 'ali');
    ok(e.pilotlar.ali && !p.cevrimici && !e.yerler[komsu.kod].dunya.gemiler.ali, 'riskteyken çıkan pilot bellekte, gemisi saklandı');
    kos(YER_OMRU + 1);
    ok(!e.yerler[komsu.kod], 'boşalan yer kapandı');
    ok(!e.yerler['Sultanhanı'], 'boş han da kapandı');
    giris(e, 'ali', 'Ali', () => { throw new Error('bellekteki pilot diskten okunmaz'); });
    ok(p.cevrimici && e.yerler[komsu.kod]?.sistemNo !== no && e.yerler[komsu.kod].dunya.gemiler.ali && p.yedekKayit, 'dönünce aynı sistemde, risk sürüyor');

    // Yoldayken çıkış: hemen varır; hansa yanaşır ve bellekten çıkar.
    evrenNiyet(e, 'ali', { t: 'sicra', kod: 'Sultanhanı' });
    kos(SICRAMA_HAZIRLIK + 0.2);
    ok(p.yolda > 0, 'yolda');
    cikis(e, 'ali');
    ok(!e.pilotlar.ali && e.cikanlar.includes(p) && p.kayit.han === 'Sultanhanı' && !p.yedekKayit, 'yoldayken çıkan hana varır, kaydı yazılır');

    // İki pilot: aynı yerdekiler aynı dünyada; Kredi yalnızca aynı yerdekilere.
    const e2: Evren = evrenKur(5);
    const a = giris(e2, 'a', 'A', () => yeniKayit('A'));
    const b = giris(e2, 'b', 'B', () => yeniKayit('B'));
    ok(Object.keys(e2.yerler['Sultanhanı'].dunya.gemiler).length === 2, 'aynı handaki iki pilot aynı dünyada');
    evrenNiyet(e2, 'a', { t: 'sicra', kod: komsu.kod });
    for (let i = 0; i < (SICRAMA_HAZIRLIK + SICRAMA_YOLU + 0.3) * D.TICK_HZ; i++) evrenAdim(e2, dt);
    const kb = b.kayit.kredi;
    e2.yerler[komsu.kod].dunya.kazanc.kredi += 40;
    evrenAdim(e2, dt);
    ok(a.kazanilan === 40 && b.kayit.kredi === kb, 'Kredi yalnızca aynı yerdekilere');

    // Takip: lider hazırlanınca aynı yerdeki takipçiler (zincir de) hazırlanır, keserse keser; birlikte varılır.
    const e3: Evren = evrenKur(7);
    giris(e3, 'l', 'Lider', () => yeniKayit('Lider'));
    const f = giris(e3, 'f', 'Takipçi', () => yeniKayit('Takipçi'));
    const z = giris(e3, 'z', 'Zincir', () => yeniKayit('Zincir'));
    evrenNiyet(e3, 'f', { t: 'takip', id: 'f' });
    evrenNiyet(e3, 'f', { t: 'takip', id: 'yok' });
    evrenNiyet(e3, 'f', { t: 'takip', id: '__proto__' });
    ok(f.takip === null, 'kendini ya da olmayan pilotu takip edemez');
    evrenNiyet(e3, 'f', { t: 'takip', id: 'l' });
    evrenNiyet(e3, 'z', { t: 'takip', id: 'f' });
    evrenNiyet(e3, 'l', { t: 'sicra', kod: komsu.kod });
    ok(f.sicrama === komsu.kod && z.sicrama === komsu.kod, 'takipçiler (zincir de) liderle hazırlanır');
    evrenNiyet(e3, 'l', { t: 'sicra', kod: null });
    ok(!f.sicrama && !z.sicrama && e3.yerler['Sultanhanı'].dunya.gemiler.f.sarj === 0, 'lider keserse takipçiler de keser');
    evrenNiyet(e3, 'l', { t: 'sicra', kod: komsu.kod });
    for (let i = 0; i < (SICRAMA_HAZIRLIK + SICRAMA_YOLU + 0.3) * D.TICK_HZ; i++) evrenAdim(e3, dt);
    const yk = e3.yerler[komsu.kod];
    ok(yk && ['l', 'f', 'z'].every(id => yk.dunya.gemiler[id]), 'üçü birlikte vardı');
    ok(yk.dunya.oyuncu === 3, 'yaratıklar birlikte gelenlere göre zarlandı');
    const pl = pilotListesi(e3);
    ok(pl.length === 3 && pl.every(r => r[2] === komsu.kod && r[3] === 0) && pl.find(r => r[0] === 'z')?.[4] === 'f', 'pilot listesi: kim nerede, kimi takip ediyor');
    cikis(e3, 'l');
    ok(f.takip === null && pilotListesi(e3).length === 2, 'lider çıkınca takip biter, listeden düşer');
}

// ---------------------------------------------------------------- G3: sistemin içi, yakıt, ganimet
{
    // Yerler: varış (han ya da yıldız yakını) ve gezegenler; kod istemciden gelir, doğrulanır.
    const komsu = komsular(HANLAR[0]).filter(s => !s.han).sort((a, b) => a.tehlike - b.tehlike)[0];
    const yh = sistemYerleri(HANLAR[0]), ys = sistemYerleri(komsu);
    ok(yh[0].tur === 'han' && yh[0].kod === 'Sultanhanı' && yh.length > 1 && yh.slice(1).every((y, i) => y.tur === 'gezegen' && y.kod === `Sultanhanı/${i + 1}`), `hanlı sistemde varış yeri han, sonra ${yh.length - 1} gezegen`);
    ok(ys[0].tur === 'yildiz' && ys[0].kod === komsu.kod && ys.length >= 4 && ys.length <= 6, `sistemde yıldız yakını ve ${ys.length - 1} gezegen (${ys.map(y => y.ad).join(', ')})`);
    ok(JSON.stringify(sistemYerleri(komsu)) === JSON.stringify(ys), 'yerler her seferinde aynı');
    ok(yerCoz(`${komsu.kod}/1`)?.yer.sira === 1 && !yerCoz(`${komsu.kod}/0`) && !yerCoz(`${komsu.kod}/9`) && !yerCoz(`${komsu.kod}/01`)
        && !yerCoz('__proto__') && !yerCoz(7) && !yerCoz(null), 'yer kodu doğrulanır');
    ok(sistemBul(`${komsu.kod}/2`)?.kod === komsu.kod && sistemKodu(`${komsu.kod}/2`) === komsu.kod, 'yer kodundan sistem bulunur');
    ok(kayitDuzelt({ ...yeniKayit(), han: 'Sultanhanı/1' }).han === 'Sultanhanı', 'gezegen yeri doğuş yeri olamaz');

    // Yakıt: kayıtta, sınırlı; eski kayıt dolu depoyla başlar.
    ok(yeniKayit().yakit === GK.DEPO && kayitDuzelt({ ...yeniKayit(), yakit: undefined }).yakit === GK.DEPO
        && kayitDuzelt({ ...yeniKayit(), yakit: -5 }).yakit === 0 && kayitDuzelt({ ...yeniKayit(), yakit: 1e9 }).yakit === GK.DEPO, 'yakıt kayıtta, sınırlı');
    ok(yakitBedeli(1) === 1 && yakitBedeli(100) === 1 && yakitBedeli(101) === 2 && yakitBedeli(GK.SICRAMA) === 10, 'yakıt: her 100 ışık yılı 1');
    {
        // Rota yakıtı: Sultanhanı → Ağzıkara → Alay. Ağzıkara'ya tam yetecek yakıtla handa depo dolar, yol sürer.
        const r1 = rota(HANLAR[0], HANLAR[1])!, r2 = rota(HANLAR[1], HANLAR[2])!, r = [...r1, ...r2.slice(1)];
        const g1 = rotaYakiti(r1, 0).gerek, t = rotaYakiti(r, g1);
        ok(t.gerek === g1 + rotaYakiti(r2, 0).gerek && rotaYakiti(r, 0).yeter === 0, 'rota yakıtı toplanır; boş depo hiç yetmez');
        ok(t.yeter > r1.length - 1 && rotaYakiti(r, g1 - 1).yeter < r1.length - 1, `yoldaki handa depo dolar (${t.yeter}/${r.length - 1} sıçrama)`);
    }

    const e = evrenKur(21);
    const kos = (sn: number) => { for (let i = 0; i < sn * D.TICK_HZ; i++) { for (const y of Object.values(e.yerler)) y.dunya.olaylar.length = 0; evrenAdim(e, dt); } };
    const p = giris(e, 'ali', 'Ali', () => yeniKayit('Ali'));

    // Sistemin içinde: handan gezegene; hazırlık aynı, yolculuk kısa, yakıt harcanmaz.
    evrenNiyet(e, 'ali', { t: 'sicra', kod: 'Sultanhanı/1' });
    ok(p.sicrama === 'Sultanhanı/1', 'sistemin içinde bir yere hazırlanılır');
    kos(SICRAMA_HAZIRLIK + 0.1);
    ok(p.yolda > 0 && p.yolda <= SEYIR_YOLU && p.yer === 'Sultanhanı/1', 'sistemin içinde yolculuk kısa');
    kos(SEYIR_YOLU);
    const yg = e.yerler['Sultanhanı/1'];
    ok(yg?.dunya.gemiler.ali && !yg.han && yg.tanim.tur === 'gezegen' && yg.dunya.dusmanlar.length > 0, 'gezegen av yeri: yaratık var, han değil');
    ok(yg.dunya.tohum !== HANLAR[0].tohum && yg.dunya.seviye === tehlikeSeviyesi(HANLAR[0].tehlike), 'yer başına ayrı dünya, tehlike sistemin');
    ok(p.kayit.yakit === GK.DEPO && p.yedekKayit, 'sistemin içinde yakıt harcanmaz; handan ayrılınca risk başlar');

    // Başka sisteme: yalnız varış yerine; uzaklığa göre yakıt.
    evrenNiyet(e, 'ali', { t: 'sicra', kod: `${komsu.kod}/1` });
    ok(!p.sicrama, 'başka sistemin gezegenine doğrudan sıçranmaz');
    const bedel = yakitBedeli(uzaklik(HANLAR[0], komsu));
    evrenNiyet(e, 'ali', { t: 'sicra', kod: komsu.kod });
    kos(SICRAMA_HAZIRLIK + SICRAMA_YOLU + 0.3);
    const yy = e.yerler[komsu.kod];
    ok(p.yer === komsu.kod && yy.tanim.tur === 'yildiz' && p.kayit.yakit >= GK.DEPO - bedel && p.kayit.yakit < GK.DEPO - bedel + 0.6, `sıçrama ${bedel} yakıt harcadı`);
    yy.dunya.gemiler.ali.olumsuz = true;

    // Yıldız yakınında yakıt dolar; hazırlanırken dolmaz.
    const y0 = p.kayit.yakit;
    kos(2);
    ok(Math.abs(p.kayit.yakit - Math.min(GK.DEPO, y0 + 2 * GK.YAKIT_DOLUM)) < 0.01 && galaksiDurumu(p).yk === Math.floor(p.kayit.yakit), 'yıldız yakınında yakıt dolar');
    evrenNiyet(e, 'ali', { t: 'sicra', kod: 'Sultanhanı' });
    const y1 = p.kayit.yakit;
    kos(1);
    ok(p.kayit.yakit === y1, 'hazırlanırken yakıt dolmaz');
    evrenNiyet(e, 'ali', { t: 'sicra', kod: null });

    // Yakıt yetmezse sıçranmaz; takipçi de kalır, yerdeki herkes nedenini görür.
    p.kayit.yakit = bedel - 0.5;
    evrenNiyet(e, 'ali', { t: 'sicra', kod: 'Sultanhanı' });
    ok(!p.sicrama && yy.dunya.olaylar.some(o => o[0] === 's' && o[1] === 'Ali: yakıt yetmiyor'), 'yakıt yetmezse sıçranmaz');
    const v = giris(e, 'veli', 'Veli', () => yeniKayit('Veli'));
    evrenNiyet(e, 'veli', { t: 'sicra', kod: komsu.kod });
    kos(SICRAMA_HAZIRLIK + SICRAMA_YOLU + 0.3);
    yy.dunya.gemiler.veli.olumsuz = true;
    p.kayit.yakit = GK.DEPO;
    v.kayit.yakit = 0;
    evrenNiyet(e, 'veli', { t: 'takip', id: 'ali' });
    evrenNiyet(e, 'ali', { t: 'sicra', kod: 'Sultanhanı' });
    ok(p.sicrama === 'Sultanhanı' && !v.sicrama, 'yakıtı yetmeyen takipçi kalır');

    // Hana yanaşınca depo dolar.
    kos(SICRAMA_HAZIRLIK + SICRAMA_YOLU + 0.3);
    ok(p.yer === 'Sultanhanı' && p.kayit.yakit === GK.DEPO && v.yer === komsu.kod, 'hana yanaşınca depo dolar');

    // Ganimet: yolda zenginlik 0, yoldan uzakta 1. Kredi iki katı, parça bir renk iyi.
    const uzak = galaksi().find(s => yolMesafesi(s.x, s.z) > GK.YOL_UZAK)!;
    ok(zenginlik(HANLAR[0]) === 0 && zenginlik(uzak) === 1 && zenginlik(komsu) < 0.5, `ganimet zenginliği yolda 0, yoldan uzakta 1 (${komsu.kod}: ${zenginlik(komsu).toFixed(2)})`);
    const bossOldur = (zengin: number, tohum: number) => {
        const w = sistemKur({ tohum, seviye: 1, tur: 'savas', yedek: -1, zar: tohum, zengin });
        gemiEkle(w, 'a', 'A', yapiOf(yeniKayit())).olumsuz = true;
        bossuCagir(w);
        for (let i = 0; i < 5 * D.TICK_HZ && w.faz !== 'boss'; i++) adim(w, dt);
        hepsiniOldur(w);
        return { kredi: w.krediler.reduce((n, k) => n + k.deger, 0), renk: w.dusenler.map(q => q.parca.n as number) };
    };
    let k0 = 0, k1 = 0;
    const r0: number[] = [], r1: number[] = [];
    for (let t = 1; t <= 40; t++) {
        const a = bossOldur(0, t), b = bossOldur(1, t);
        k0 += a.kredi; k1 += b.kredi; r0.push(...a.renk); r1.push(...b.renk);
    }
    const ort = (l: number[]) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
    ok(k0 > 0 && Math.abs(k1 / k0 - 2) < 0.05, `yoldan uzakta Kredi iki katı (${k0} → ${k1})`);
    ok(r1.length > 5 && ort(r1) >= ort(r0) + 0.7, `yoldan uzakta parça bir renk iyi (ortalama ${ort(r0).toFixed(2)} → ${ort(r1).toFixed(2)}, ${r1.length} parça)`);
    console.log(`G3: ${komsu.kod} yerleri ${ys.map(y => y.ad).join(', ')}; yoldan uzakta Kredi ${k0} → ${k1}, parça rengi ${ort(r0).toFixed(2)} → ${ort(r1).toFixed(2)}`);
}

// ---------------------------------------------------------------- performans: 500 düşman
{
    const w = sistemKur({ tohum: 9, seviye: 5, tur: 'savas', yedek: 3 });
    const k = yeniKayit();
    const ekle = (tur: TurId, x: number, y: number) => { const p = parcaEkle(k, tur, 3); yerlestir(k, { p: p.id, x, y, r: 0 }); };
    ekle('coklu', 3, 1);
    ekle('patlama', 1, 1);
    ekle('otomatik', 1, 2);
    const g = gemiEkle(w, 'a', 'A', yapiOf(k));
    g.olumsuz = true;
    suruYagdir(w, g, 500);
    let enKotu = 0, toplam = 0, bayt = 0, json = 0;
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
        const s = { dunya: w, katilimcilar: {}, durum: 'sistem', bolge: 1, ogretici: false, dugum: null, gecilen: [], haritaSurum: 0, sistemNo: 1, oylama: null, gecisKalan: 0, hedefDugum: null, sonucKalan: 0, kazandi: null } as unknown as Sefer;
        json += durumKisisel(durumOrtak(s, i % 40 === 0), w, 'a').length;
    }
    console.log(`500 düşman: tick ort ${(toplam / N).toFixed(2)} ms, en kötü ${enKotu.toFixed(2)} ms (bütçe 50 ms)`);
    console.log(`ağ: küçük düşman ${(bayt / N * D.TICK_HZ / 1024).toFixed(1)} KB/s + durum ${(json / N * D.TICK_HZ / 1024).toFixed(1)} KB/s`);
    ok(toplam / N < 15, 'tick bütçesi');
}

console.log(`kontrol tamam: ${sayac} denetim geçti`);
