// İstemcinin saf mantık denetimi (shared/oyun/kontrol.ts biçeminde). Tarayıcı gerektiren hiçbir şey burada çalışmaz.
// Çalıştır: cd server && npx tsx ../src/oyun/kontrol.ts

import * as THREE from 'three';
import { BOLGE_ADI, type Bolge } from '../../shared/oyun/galaksi';
import { TELSIZ } from '../../shared/oyun/hikaye';
import { YILDIZLAR } from '../../shared/oyun/sistem';
import type { ScPoi } from '../../shared/oyun/supercruise';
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
import { Takilma, ipucuSec } from './arayuz/ipucu';
import { etiketSec, gorunurPencereler } from './arayuz/kademe';
import { adEkle, adOku } from './arayuz/pilotSec';
import { anahtarOku, anahtarYaz, wsAdresi } from './baglanti';
import { TelsizKuyruk, satirSuresi } from './arayuz/telsiz';
import { titrek } from './dekorCizim';
import { BUYUK, catlakGucu } from './dusmanCizim';
import { anahtarYon } from './isik';
import { VurusParlamasi } from './mermiCizim';
import { MODEL, modelKur, type ModelAd } from './modeller';
import { uzayPaleti } from './uzayArka';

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
    ok(tk.ekle('uyanis') && !tk.ekle('uyanis') && !tk.ekle('yok'), 'aynı kayıt iki kez çalmaz, bilinmeyen kod yok sayılır');
    ok(tk.adim(0)?.soz === TELSIZ.uyanis[0].soz && !tk.ekle('uyanis') && tk.adim(60)?.soz === TELSIZ.uyanis[1].soz, 'gizli sekmeden dönüşte satır atlanmaz');
    ok(tk.dolu && tk.adim(60) === null && !tk.dolu, 'kuyruk biter');
    ok(tk.ekle('uyanis') && tk.adim(0)?.soz === TELSIZ.uyanis[0].soz, 'bitmiş kayıt yeniden dinlenebilir');
    tk.kirp();
    tk.ekle('enkaz');
    ok(tk.adim(0)?.soz === TELSIZ.uyanis[0].soz && tk.adim(60)?.soz === TELSIZ.enkaz[0].soz, 'yeni adım gelince söylenen satır biter, söylenmemiş eski satır atlanır');

    const ip = { adim: 'uyanis', gecen: 1, yapti: false, menzilde: false };
    ok(ipucuSec(ip) === null && ipucuSec({ ...ip, gecen: 3, yapti: true }) === null, 'takılmayan oyuncu ipucu görmez');
    ok(JSON.stringify(ipucuSec({ ...ip, gecen: 3 })) === '{"tus":"Sol tık","is":"uç"}', 'takılana tek tuş, tek fiil');
    const tm = { ...ip, adim: 'temas', gecen: 3 };
    ok(ipucuSec(tm)?.is === 'seç' && ipucuSec({ ...tm, menzilde: true })?.is === 'ateş', 'önce hedef seçmeyi, sonra ateşi öğretir');
    ok(ipucuSec({ ...ip, adim: 'yagma', gecen: 99 }) === null, 'açılıştan sonra ipucu yok');
    const tl = new Takilma();
    ok(tl.adim(2, 'uyanis', false) === 0 && tl.adim(2, 'uyanis', false) === 2 && tl.adim(2, 'uyanis', true) === 0 && tl.adim(5, 'enkaz', false) === 0, 'takılma süresi iş yapınca ve adım değişince sıfırlanır');
}

// ---------------------------------------------------------------- aşamalı ekran ve uzaydaki yazılar
{
    const acik = (k: string) => { const s = gorunurPencereler(k); return s ? [...s].sort().join() : 'hepsi'; };
    ok(acik('uyanis') === '' && acik('enkaz') === '' && acik('bagla') === 'durum,gemi', 'boş ekranla başlar, önce Gemi penceresi gelir');
    ok(acik('temas') === 'durum,eylem,gemi,hedef' && acik('isik') === 'durum,eylem,gemi,gorev,hedef,mini,yildiz' && acik('yagma') === 'hepsi', 'gerisi ihtiyaç doğdukça');
    ok(gorunurPencereler('temas') === gorunurPencereler('temas'), 'aynı adım aynı küme: her karede yeniden çizilmez');
    const yer = (kod: string, x: number, tur: ScPoi['tur'] = 'gezegen'): ScPoi => ({ kod, ad: kod, tur, x, z: 0, localR: 0, exR: 0, kutleR: 0, r: 1 });
    const yerler = [yer('kusak', 500, 'kusak'), yer('a', 1_000), yer('b', 2_000), yer('c', 3_000), yer('uzak', 90_000), yer('d', 14_000)];
    const sec = (o: object) => etiketSec(yerler, { x: 0, z: 0, hedef: 'uzak', ftl: false, savasta: false, ...o }).join();
    ok(sec({}) === 'uzak,a,b' && sec({ ftl: true }) === 'uzak,a,b,c', 'hedef + en yakın 2, hızlı uçuşta 3');
    ok(sec({ hedef: 'a' }) === 'a,b,c', 'hedef iki kez sayılmaz');
    ok(sec({ savasta: true }) === 'uzak' && sec({ hedef: null, savasta: true }) === '' && sec({ hedef: null, x: 60_000 }) === '', 'savaşta yalnız hedef, 12.000 br ötesi yazılmaz');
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
    const k = modelKur('demirkor');
    ok(k.g.children.length === 0 && k.soket.motor.length > 0 && k.soket.namlu.length > 0 && k.isik === null, 'model dosyası gelmeyince istisna yok, oyun sürer');
    ok([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].every(t => BUYUK[t] && BUYUK[t].model in MODEL), 'her büyük düşman türünün gövdesi var');
    const g0 = (ofkeli: boolean, can: number) => { let en = 9, cok = 0; for (let t = 0; t < 20; t += 0.05) { const v = catlakGucu(ofkeli, can, t, 3, false); en = Math.min(en, v); cok = Math.max(cok, v); } return [en, cok]; };
    ok(g0(false, 1)[1] < g0(true, 1)[0] && g0(true, 1)[0] === g0(true, 1)[1] && g0(true, 0.1)[0] < 0.6 && g0(true, 0.1)[1] > 1, 'öfkeli parlar; canı azalan titrer, sağlam olan titremez');
    ok((Object.keys(MODEL) as ModelAd[]).length === new Set(Object.values(MODEL).map(m => m.yol)).size, 'her model ayrı dosya');
}

// ---------------------------------------------------------------- pilot seçme ekranı
{
    ok(adEkle(['a', 'b'], 'c').join() === 'c,a,b' && adEkle(['a', 'b'], 'b').join() === 'b,a', 'son oynanan pilot başa gelir');
    ok(adEkle(['IŞIK', 'b'], 'ışık').join() === 'ışık,b', 'aynı kayda giden ad iki kez yazılmaz');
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

console.log(`istemci kontrol tamam: ${sayac} denetim geçti`);
