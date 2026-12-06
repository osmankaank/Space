// Yeni modun kendi kendine denetimi. Çalıştır:
//   cd server && npx tsx ../shared/oyun/kontrol.ts
// Hata varsa atar; sonda süre ölçümleri yazar.

import { suruCoz, suruKodla, durumOrtak, durumKisisel } from './ag';
import { D } from './denge';
import { adim, gemiEkle, sistemKur, suruYagdir } from './dunya';
import { haritaUret, oylamaSonucu, zarci } from './harita';
import { birlestir, kayitDuzelt, parcaEkle, yeniKayit, yerlestir } from './kayit';
import { yapiHesapla } from './parca';
import { katil, niyet, seferAdim, seferKur, type Sefer } from './sefer';

let sayac = 0;
function ok(kosul: unknown, mesaj: string): void {
    sayac++;
    if (!kosul) throw new Error('KONTROL BAŞARISIZ: ' + mesaj);
}

// ---------------------------------------------------------------- ızgara ve bağlantılar
{
    const k = yeniKayit('Deneme');
    const y = yapiHesapla(k.gemi, k.parcalar, k.izgara);
    ok(k.izgara.length === 7, 'başlangıçta 7 parça takılı');
    ok(y.silahlar.length === 2, 'iki silah');
    ok(y.maxCan === 3640 && y.maxKalkan === 1650 && y.hiz === 240, `gövde toplamları ${y.maxCan}/${y.maxKalkan}/${y.hiz}`);
    ok(y.baglar.length === 0, 'destek yokken ışık yok');

    const c = parcaEkle(k, 'coklu', 0);
    ok(yerlestir(k, { p: c.id, x: 2, y: 1, r: 0 }), 'Çoklu (2,1)e sığar');
    const y2 = yapiHesapla(k.gemi, k.parcalar, k.izgara);
    const lazer = y2.silahlar.find(s => s.tur === 'lazer')!;
    const roket = y2.silahlar.find(s => s.tur === 'roket')!;
    ok(lazer.coklu === 1 && roket.coklu === 1, 'Çoklu iki silaha birden bağlanır');
    ok(y2.baglar.length === 2, 'iki ışık');

    // Patlama Lazer'e alan verir, Geniş ancak o zaman etkiler.
    const k2 = yeniKayit();
    const g = parcaEkle(k2, 'genis', 0);
    ok(yerlestir(k2, { p: g.id, x: 2, y: 1, r: 0 }), 'Geniş sığar');
    const y3 = yapiHesapla(k2.gemi, k2.parcalar, k2.izgara);
    ok(y3.silahlar.find(s => s.tur === 'lazer')!.alan === 0, 'Patlamasız Lazer\'de Geniş boşa');
    ok(y3.baglar.length === 1 && y3.baglar[0][1] === y3.silahlar.find(s => s.tur === 'roket')!.pid, 'Geniş yalnızca Roket\'e ışık yakar');

    // Çakışma ve maske dışı reddedilir.
    const z = parcaEkle(k, 'zirh', 0);
    ok(!yerlestir(k, { p: z.id, x: 2, y: 1, r: 0 }), 'dolu kareye konmaz');
    ok(!yerlestir(k, { p: z.id, x: 0, y: 0, r: 0 }), 'maske dışına konmaz');
    ok(yerlestir(k, { p: z.id, x: 3, y: 1, r: 0 }), 'boş kareye konur');

    // Bozuk kayıt onarılır.
    const bozuk = kayitDuzelt({ ad: 'x', kredi: -5, parcalar: [{ id: 'p1', tur: 'yok', n: 9 }, { id: 'p2', tur: 'lazer', n: 9 }], izgara: [{ p: 'p2', x: 99, y: 0, r: 0 }] });
    ok(bozuk.kredi === 0 && bozuk.parcalar.length === 1 && bozuk.parcalar[0].n === 4 && bozuk.izgara.length === 0, 'kayitDuzelt onarır');
}

// ---------------------------------------------------------------- birleştirme
{
    const k = yeniKayit();
    k.kredi = 1000;
    const a = parcaEkle(k, 'coklu', 0);
    parcaEkle(k, 'coklu', 0);
    ok(!birlestir(k, a.id).tamam, '2 parça yetmez');
    parcaEkle(k, 'coklu', 0);
    yerlestir(k, { p: a.id, x: 2, y: 1, r: 0 });
    const r = birlestir(k, a.id);
    ok(r.tamam && r.bedel === 120 && r.yeni!.n === 1, '3 Gri Çoklu → Yeşil');
    ok(k.parcalar.filter(p => p.tur === 'coklu').length === 1, 'üçü gitti, biri geldi');
    ok(k.izgara.some(z => z.p === r.yeni!.id && z.x === 2 && z.y === 1), 'yeni parça takılının yerine oturdu');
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

// ---------------------------------------------------------------- ikili kare
{
    const w = sistemKur({ tohum: 5, seviye: 1, tur: 'savas', yedek: 3 });
    const g = gemiEkle(w, 'a', 'A', yapiHesapla(1, yeniKayit().parcalar, yeniKayit().izgara));
    suruYagdir(w, g, 50);
    const k = suruCoz(suruKodla(w, g.x, g.z).buffer as ArrayBuffer)!;
    ok(k.n === 50, `50 Sürü kodlandı (${k.n})`);
    const d = w.dusmanlar[7];
    const i = Array.from(k.id).indexOf(d.id);
    ok(i >= 0 && k.x[i] === Math.round(d.x) && k.z[i] === Math.round(d.z) && k.can[i] === 255, 'gidiş-dönüş aynı');
}

// ---------------------------------------------------------------- sefer: baştan sona
function kos(s: Sefer, sn: number, kosul?: () => boolean): void {
    const dt = 1 / D.TICK_HZ;
    for (let i = 0; i < sn * D.TICK_HZ; i++) {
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

    // Ölümsüz + hızlı ateş: sürü gelsin, kesilsin, Kredi toplansın.
    const g = s.dunya.gemiler.ali;
    niyet(s, 'ali', { t: 'god', k: 'olumsuz' });
    niyet(s, 'ali', { t: 'saldir', ac: true });
    kos(s, 40);
    ok(k.kayit.istatistik.kesilen > 5, `sürü kesildi (${k.kayit.istatistik.kesilen})`);
    ok(s.dunya.bar > 0, 'boss çubuğu doldu');
    ok(g.can === g.yapi.maxCan || g.olumsuz, 'ölümsüz');

    // Boss'u çağır, öldür → sandık → oylama.
    niyet(s, 'ali', { t: 'god', k: 'boss' });
    kos(s, 5, () => s.dunya.faz === 'boss');
    ok(s.dunya.faz === 'boss' && s.dunya.dusmanlar.some(d => d.tur === 'boss'), 'boss geldi');
    niyet(s, 'ali', { t: 'god', k: 'oldur' });
    kos(s, 0.1);
    ok(s.dunya.faz === 'sandik' && k.sandik?.length === 3, 'sandık açıldı, 3 seçenek');
    ok(new Set(k.sandik!.map(p => `${p.tur}${p.n}`)).size === 3, 'sandık seçenekleri farklı');
    const once = k.kayit.parcalar.length;
    niyet(s, 'ali', { t: 'sandik', i: 1 });
    ok(k.kayit.parcalar.length === once + 1 && !k.sandik, 'sandıktan parça alındı');
    kos(s, D.SANDIK_SURESI + 1, () => !!s.oylama);
    ok(s.oylama && s.oylama.secenekler.includes('ev'), 'oylama açıldı');

    // Tek kişi: ilk oy hemen geçerli. Sıradaki sisteme sıçra.
    const sonraki = s.oylama!.secenekler[0];
    niyet(s, 'ali', { t: 'oy', s: sonraki });
    ok(s.durum === 'gecis', 'sıçrama başladı');
    kos(s, D.GECIS_SURESI + 0.2);
    ok(s.durum === 'sistem' && s.dugum === sonraki && s.dunya.ilkDusus === 'coklu', 'ikinci sistem, Çoklu düşecek');

    // Destekli kurulum (seferde bulunmuş gibi), sonra eve dön → taşıma gemisi → sıçrar.
    for (const [tur, x] of [['coklu', 2], ['patlama', 3], ['hizli', 4]] as const) {
        niyet(s, 'ali', { t: 'god', k: 'parca', a: [tur, '3'] });
        niyet(s, 'ali', { t: 'yerlestir', p: k.kayit.parcalar[k.kayit.parcalar.length - 1].id, x, y: 1, r: 0 });
    }
    ok(s.dunya.gemiler.ali.yapi.silahlar.find(x => x.tur === 'lazer')!.coklu === 3, 'seferde takılan parça hemen geçerli');
    niyet(s, 'ali', { t: 'god', k: 'olumsuz' });   // yeni sistem = yeni gemi
    niyet(s, 'ali', { t: 'saldir', ac: true });
    niyet(s, 'ali', { t: 'god', k: 'gec' });
    kos(s, 0.2, () => !!s.oylama);
    niyet(s, 'ali', { t: 'oy', s: 'ev' });
    ok(s.dunya.faz === 'tahliye' && s.dunya.tasima, 'taşıma gemisi geldi');
    const kredi = k.kayit.kredi;
    kos(s, D.TAHLIYE_SURESI + 1, () => s.durum === 'sonuc');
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
    niyet(s, 'a', { t: 'god', k: 'gec' });
    kos(s, 0.2, () => !!s.oylama);
    ok(s.oylama && s.oylama.kalan < 0, 'süre ilk oya kadar başlamaz');
    niyet(s, 'a', { t: 'oy', s: s.oylama!.secenekler[0] });
    ok(s.oylama && s.oylama.kalan === D.OYLAMA_SURESI, 'ilk oyla 15 sn başlar');
    kos(s, D.OYLAMA_SURESI + 0.2, () => s.durum === 'gecis');
    ok(s.durum === 'gecis', 'süre bitince tek oy kazanır');
}

// ---------------------------------------------------------------- performans: 500 Sürü
{
    const w = sistemKur({ tohum: 9, seviye: 5, tur: 'savas', yedek: 3 });
    const k = yeniKayit();
    for (const [tur, x, y] of [['coklu', 2, 1], ['patlama', 3, 1]] as const) {
        const p = parcaEkle(k, tur, 3);
        yerlestir(k, { p: p.id, x, y, r: 0 });
    }
    const g = gemiEkle(w, 'a', 'A', yapiHesapla(k.gemi, k.parcalar, k.izgara));
    g.olumsuz = true;
    g.saldiri = true;
    suruYagdir(w, g, 500);
    const dt = 1 / D.TICK_HZ;
    let enKotu = 0, toplam = 0, bayt = 0, json = 0;
    const N = 200;
    for (let i = 0; i < N; i++) {
        if (w.dusmanlar.length < 450) suruYagdir(w, g, 500 - w.dusmanlar.length);
        const t0 = performance.now();
        adim(w, dt);
        const ms = performance.now() - t0;
        toplam += ms;
        enKotu = Math.max(enKotu, ms);
        bayt += suruKodla(w, g.x, g.z).byteLength / 2;   // 10 Hz
        const s = { dunya: w, katilimcilar: {}, durum: 'sistem', bolge: 1, ogretici: false, dugum: null, gecilen: [], haritaSurum: 0, sistemNo: 1, oylama: null, gecisKalan: 0, hedefDugum: null, sonucKalan: 0, kazandi: null } as unknown as Sefer;
        json += durumKisisel(durumOrtak(s, i % 40 === 0), w, 'a').length;
    }
    console.log(`500 Sürü: tick ort ${(toplam / N).toFixed(2)} ms, en kötü ${enKotu.toFixed(2)} ms (bütçe 50 ms)`);
    console.log(`ağ: Sürü ${(bayt / N * D.TICK_HZ / 1024).toFixed(1)} KB/s + durum ${(json / N * D.TICK_HZ / 1024).toFixed(1)} KB/s`);
    ok(toplam / N < 15, 'tick bütçesi');
}

console.log(`kontrol tamam: ${sayac} denetim geçti`);
