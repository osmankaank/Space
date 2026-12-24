// Denge ölçümleri, aynı bot ile: dümdüz vuran ya da tehlikeli alanlardan kaçan oyuncu, 60'ar deneme.
//   cd server && npx tsx ../tools/denge.mts damar [maden]   yedi madenin damarı × üç gemi
//   cd server && npx tsx ../tools/denge.mts ek              on ek: mavi lider (seviye 1) ve mor lider (seviye 6)
//   cd server && npx tsx ../tools/denge.mts hanedan [sv] [demirkor|ayaz|surgun]    aynı parça yığınından her hanedanın en iyi dizilimi, dengi olan yerin muhafızına karşı
// Kabul, damar: kaçınan 60'ta en çok 2 ölür ve 7-11 maden alır; dümdüz oynayan başlangıç gemisiyle Yakut, Kobalt, İridyum ve Oniks'te en az 25 ölür.
// Kabul, ek: kaçınan 60'ta en az 50 kazanır; lider, eki görülecek kadar (2 sn) yaşar, 9 sn'yi geçmez. Üçüncü sayı: geminin kalan canı.
// Kabul, hanedan: süreler birbirinin ±%15'i, yenen can payı en çok %25 farklı. V yetenekleri ölçülmez (evren.ts'te).
import { damarKur } from '../shared/oyun/damar';
import { adim, beceri, gemiEkle, kilitle, objDusmanDogur, saldir, sistemKur, type Dunya, type Dusman, type Gemi } from '../shared/oyun/dunya';
import { EKLER, EK_SIRA, nadirYap, type EkId } from '../shared/oyun/ekler';
import { HANEDANLAR, HANEDAN_SIRA } from '../shared/oyun/hanedan';
import { acikKareler, kayitDuzelt, parcaEkle, yeniKayit, yerlestir, type Kayit } from '../shared/oyun/kayit';
import { MADENLER, MADEN_TURLERI, type MadenTur } from '../shared/oyun/maden';
import { acilabilirKareler, saniyelikHasar, sigarMi, yapiHesapla, yerlesimHucreleri, type Nadirlik, type TurId } from '../shared/oyun/parca';
import { zarci, type StarType } from '../shared/oyun/sistem';
import { KIMLIK } from '../shared/oyun/yildiz';

type Nokta = { x: number; z: number };
const dt = 1 / 20, N = 60, uz = (a: Nokta, b: Nokta) => Math.hypot(a.x - b.x, a.z - b.z);
/** Ambardaki her şey: üç hanedan aynı yığından seçer. */
const YIGIN: TurId[] = ['lazer', 'roket', 'yildirim', 'kalkan', 'kalkan', 'kalkan', 'kalkan', 'kalkan', 'motor', 'motor', 'motor', 'zirh', 'zirh', 'zirh', 'zirh', 'zirh', 'zirh',
    ...(['coklu', 'guclu', 'hizli', 'patlama', 'genis', 'nisangah', 'zincir', 'kanliGuc'] as TurId[]).flatMap(t => [t, t])];
/** Eski ölçümlerin takımı: iki Kalkan, iki Motor, iki Zırh, iki silah ve bir renk aşağı destekler. */
const takim = (renk: Nadirlik, destekRenk: Nadirlik, destek: TurId[]) => [...(['lazer', 'roket', 'kalkan', 'kalkan', 'motor', 'motor', 'zirh', 'zirh'] as TurId[]).map(t => [t, renk] as const), ...destek.map(t => [t, destekRenk] as const)];
/** Yığından en iyi dizilimi arar (tavlama): saniyelik hasar × dayanıklılık, en az 190 hızla. */
function enIyi(gemi: number, sv: number, yigin: readonly (readonly [TurId, Nadirlik])[], tohum = 1, adim = 12_000): Kayit {
    const k: Kayit = { ...yeniKayit(), gemi, seviye: sv, parcalar: [], izgara: [], acilan: [] }, zar = zarci(tohum), sec = <T>(l: readonly T[]) => l[Math.floor(zar() * l.length)];
    for (const [t, n] of yigin) parcaEkle(k, t, n);
    const puan = () => {
        const y = yapiHesapla(gemi, k.parcalar, k.izgara, k.acilan), kanli = y.silahlar.reduce((n, s) => n + s.kanliBedel, 0);
        return Math.log(saniyelikHasar(y) + 1) + 0.8 * Math.log(y.maxCan + y.maxKalkan * Math.max(0, 1 - 4 * kanli)) - Math.max(0, 190 - y.hiz) * 0.05;
    };
    let simdi = puan(), en = simdi, enk = JSON.stringify([k.izgara, k.acilan]);
    for (let i = 0; i < adim; i++) {
        const izgara = k.izgara, acilan = k.acilan;
        if (zar() < 0.3 || acilan.length < sv - 1) {
            // Bir kareyi kapat, başka birini aç: kapanınca kopan kareler de düşer
            const kalan = acilan.length < sv - 1 ? acilan : acilan.filter(q => q !== sec(acilan)), yeni: string[] = [];
            for (let n = -1; n !== yeni.length;) { n = yeni.length; for (const q of kalan) if (!yeni.includes(q) && acilabilirKareler(gemi, yeni).includes(q)) yeni.push(q); }
            while (yeni.length < sv - 1) { const l = acilabilirKareler(gemi, yeni); if (!l.length) break; yeni.push(sec(l)); }
            k.acilan = yeni;
            k.izgara = [];
            for (const y of izgara) if (sigarMi(gemi, k.parcalar, k.izgara, y, yeni)) k.izgara = [...k.izgara, y];
        } else {
            const p = sec(k.parcalar), y = { p: p.id, x: Math.floor(zar() * 10), y: Math.floor(zar() * 10), r: Math.floor(zar() * 4) }, h = new Set(yerlesimHucreleri(p, y).map(String));
            k.izgara = izgara.filter(q => q.p !== p.id && !yerlesimHucreleri(k.parcalar.find(o => o.id === q.p)!, q).some(c => h.has(String(c))));
            if (zar() < 0.95) { if (!sigarMi(gemi, k.parcalar, k.izgara, y, k.acilan)) { k.izgara = izgara; continue; } k.izgara = [...k.izgara, y]; }
        }
        const yeni = puan();
        if (yeni >= simdi || zar() < Math.exp((yeni - simdi) / (0.12 * (1 - i / adim) + 0.002))) { simdi = yeni; if (yeni > en) { en = yeni; enk = JSON.stringify([k.izgara, k.acilan]); } }
        else { k.izgara = izgara; k.acilan = acilan; }
    }
    [k.izgara, k.acilan] = JSON.parse(enk);
    return kayitDuzelt({ ...k, hikaye: 99 });
}
const bir = (f: () => Kayit) => { let k: Kayit | undefined; return () => k ??= f(); };
const GEMI: [string, number, () => Kayit][] = [
    // Açılıştan çıkan pilot: verilen Kalkanlar, Zırhlar ve Çoğaltıcı takılı
    ['başlangıç, seviye 1', 1, bir(() => {
        const k = yeniKayit();
        for (const [t, x, y, r] of [['kalkan', 6, 2, 1], ['kalkan', 3, 2, 1], ['zirh', 5, 0, 0], ['zirh', 3, 4, 0], ['coklu', 5, 1, 0]] as [TurId, number, number, number][]) yerlestir(k, { p: parcaEkle(k, t, 0).id, x, y, r });
        return k;
    })],
    ['mavi, seviye 6', 6, bir(() => enIyi(4, 12, takim(2, 1, ['coklu', 'guclu', 'hizli'])))],
    ['mor, seviye 12', 12, bir(() => enIyi(4, 25, takim(3, 2, ['coklu', 'guclu', 'hizli', 'nisangah'])))],
];

function tehlikede(w: Dunya, g: Nokta, pay = 20): boolean {
    return w.alanlar.some(a => {
        if (a.sekil === 0) return uz(a, g) < a.r + pay;
        if (a.sekil === 1) return uz(a, g) > a.r - pay && uz(a, g) < a.r2 + pay;
        const dx = a.x2 - a.x, dz = a.z2 - a.z, t = Math.max(0, Math.min(1, ((g.x - a.x) * dx + (g.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
        return Math.hypot(g.x - a.x - dx * t, g.z - a.z - dz * t) < a.r + pay;
    });
}
function guvenli(w: Dunya, g: Nokta): Nokta {
    for (let r = 40; r <= 480; r += 40) for (let i = 0; i < 16; i++) {
        const n = { x: g.x + Math.sin(i * Math.PI / 8) * r, z: g.z + Math.cos(i * Math.PI / 8) * r };
        if (!tehlikede(w, n, 35)) return n;
    }
    return { x: g.x, z: g.z };
}
const kur = (k: Kayit, tohum: number, seviye: number): { w: Dunya; g: Gemi } => {
    const w = sistemKur({ tohum, seviye, tur: 'savas', bos: true, merkezX: 5000, merkezZ: 5000, yariCap: 4800 });
    return { w, g: gemiEkle(w, 'a', 'A', yapiHesapla(k.gemi, k.parcalar, k.izgara, acikKareler(k), k.cubuk)) };
};
/** Biri bitene ya da gemi ölene dek oynar; geçen saniye. */
function oyna(w: Dunya, g: Gemi, kacinan: boolean, sec: (yakin: (l: Dusman[]) => Dusman | undefined) => Dusman | undefined): number {
    let t = 0, yan = 1;
    for (; t < 120 && !g.olu; t += dt) {
        const hedef = sec(l => l.sort((p, q) => uz(p, g) - uz(q, g))[0]);
        if (!hedef) break;
        if (g.kilit !== hedef.id) kilitle(w, g, hedef.id);
        if (!g.saldiri) saldir(w, g, true);
        beceri(w, g, 1);
        const u = uz(hedef, g) || 1;
        if (Math.floor(t * 20) % 24 === 0) yan = -yan;
        // Kaçınan: vuracak alandaysa en yakın güvenli noktaya gider, değilse sağa sola kayarak dövüşür
        if (kacinan && tehlikede(w, g)) g.hedef = guvenli(w, g);
        else if (u > 330) g.hedef = { x: hedef.x, z: hedef.z };
        else g.hedef = kacinan ? { x: g.x - (hedef.z - g.z) / u * 130 * yan, z: g.z + (hedef.x - g.x) / u * 130 * yan } : null;
        w.olaylar.length = 0;
        adim(w, dt);
    }
    return t;
}

function damarlar(turler: readonly MadenTur[]): void {
    for (const tur of turler) for (const [ad, seviye, kayit] of GEMI) for (const kacinan of [false, true]) {
        let olum = 0, maden = 0, oz = 0, sure = 0, kirik = 0;
        for (let n = 0; n < N; n++) {
            const { w, g } = kur(kayit(), 300 + n, seviye);
            w.sinif = (Object.keys(KIMLIK) as StarType[]).find(q => KIMLIK[q].maden === tur)!;
            const d = damarKur(w, 77 + n, tur, 1, KIMLIK[w.sinif].dusman);
            Object.assign(g, { x: w.dusmanlar[0].x, z: w.dusmanlar[0].z + 350 });
            sure += oyna(w, g, kacinan, yakin => {
                // Kaçınan: ikiden çok düşman birikince önce onları temizler; Yansıtıcı'ya önden vurmaz
                const kristal = w.dusmanlar.filter(q => q.tur === 'kristal'), parlak = kristal.filter(q => q.parlak), gelen = w.dusmanlar.filter(q => q.ofke === 'a' && q.tur !== 'yansitici');
                return !kristal.length ? undefined : kacinan && gelen.length > 2 ? yakin(gelen) : yakin(parlak.length ? parlak : kristal);
            });
            if (g.olu) olum++;
            else maden += (w.kazanc.maden[tur] ?? 0) + w.krediler.filter(q => q.m).reduce((s, q) => s + q.deger, 0);
            oz += w.kazanc.oz.a ?? 0;
            kirik += d.kristal.filter(id => !id).length;
        }
        console.log(`${MADENLER[tur].ad.padEnd(8)} ${ad.padEnd(20)} ${kacinan ? 'kaçınan' : 'dümdüz '}  ölüm ${String(olum).padStart(2)}/${N}  maden ${(maden / Math.max(1, N - olum)).toFixed(1).padStart(4)}  kırılan ${(kirik / N).toFixed(1)}/7  Öz ${(oz / N).toFixed(1)}  ${(sure / N).toFixed(0)} sn`);
    }
}

function ekler(): void {
    const olc = ([, seviye, kayit]: typeof GEMI[number], ek: EkId[]): [number, number, number] => {
        let kazanan = 0, sure = 0, can = 0;
        for (let n = 0; n < N; n++) {
            const { w, g } = kur(kayit(), 500 + n, seviye), d = objDusmanDogur(w, 'avci', g.x + 420, g.z, 'a'), dost = objDusmanDogur(w, 'suru', g.x + 470, g.z + 60, 'a');
            void dost;   // lider yalnız değil: Önder ve Patlayan ancak böyle ölçülür
            if (ek.length) nadirYap(d, ek.length as 1 | 2, ek);
            const t = oyna(w, g, true, yakin => yakin(w.dusmanlar.filter(q => !q.olu)));
            if (!g.olu && !w.dusmanlar.length) { kazanan++; sure += t; can += (g.can + g.kalkan) / (g.yapi.maxCan + g.yapi.maxKalkan); }
        }
        return [kazanan, sure / Math.max(1, kazanan), can / Math.max(1, kazanan)];
    };
    for (const [g, adet] of [[GEMI[0], 1], [GEMI[1], 2]] as const) {
        const [yalin, t0, c0] = olc(g, []);
        console.log(`\n${g[0]}, ${adet} ekli Avcı ve bir Gezgin — eksiz: kazanma ${yalin}/${N}, ${t0.toFixed(1)} sn, can %${Math.round(c0 * 100)}`);
        for (const [i, ek] of EK_SIRA.entries()) {
            const l = adet === 1 ? [ek] : [ek, EK_SIRA[(i + 3) % EK_SIRA.length]], [k, t, c] = olc(g, l);
            console.log(`${l.map(q => EKLER[q].ad).join(' ').padEnd(22)} kazanma ${String(k).padStart(2)}/${N}  ${t.toFixed(1).padStart(5)} sn  can %${Math.round(c * 100)}${k < 50 || t < 2 || t > 9 ? '   <--' : ''}`);
        }
    }
}

function hanedanlar(svler: readonly number[], yalniz?: string): void {
    for (const sv of svler) {
        const yer = Math.round(1 + (sv - 1) * 13 / 29), renk = (sv < 8 ? 1 : sv < 16 ? 2 : sv < 26 ? 3 : 4) as Nadirlik;
        console.log(`\n${sv}. seviye, ${yer}. seviye yerin muhafızı`);
        for (const h of HANEDAN_SIRA) {
            if (yalniz && h !== yalniz) continue;
            // İki uzun aramanın iyisi: kısa arama yerel tepede kalıp hanedanları %40 farklı gösteriyordu
            const dps = (k: Kayit) => { const y = yapiHesapla(k.gemi, k.parcalar, k.izgara, k.acilan, k.cubuk); return Math.log(saniyelikHasar(y)) + 0.8 * Math.log(y.maxCan + y.maxKalkan); };
            const k = [1, 2].map(t => enIyi(HANEDANLAR[h].gemi, sv, YIGIN.map(q => [q, renk] as const), t, 30_000)).sort((a, b) => dps(b) - dps(a))[0], y = yapiHesapla(k.gemi, k.parcalar, k.izgara, k.acilan, k.cubuk);
            let sure = 0, yenen = 0;
            for (let n = 0; n < 6; n++) {
                const { w, g } = kur(k, 700 + n, yer), d = objDusmanDogur(w, 'boss', g.x + 300, g.z, 'a');
                d.can = d.maxCan *= 10;   // ilk salvo sonucu belirlemesin: hanedanların sürekli gücü karşılaştırılıyor
                let t = 0, yan = 1;
                for (; t < 240 && !d.olu; t += dt) {
                    g.can = 1e9; g.kalkan = 0;
                    kilitle(w, g, d.id); if (!g.saldiri) saldir(w, g, true);
                    for (let i = 1; i < 5; i++) beceri(w, g, i);
                    if (Math.floor(t * 20) % 24 === 0) yan = -yan;
                    const u = uz(d, g) || 1;
                    g.hedef = tehlikede(w, g) ? guvenli(w, g) : u > 300 ? { x: d.x, z: d.z } : { x: g.x + (d.z - g.z) / u * 130 * yan, z: g.z - (d.x - g.x) / u * 130 * yan };
                    const can = g.can; w.olaylar.length = 0; adim(w, dt); yenen += Math.max(0, can - g.can);
                }
                sure += t;
            }
            const say = (t: TurId) => k.izgara.filter(q => k.parcalar.find(p => p.id === q.p)!.tur === t).length;
            console.log(`${HANEDANLAR[h].ad.padEnd(8)} ${(sure / 6).toFixed(1).padStart(5)} sn  saniyede yenen can payı %${(yenen / sure / (y.maxCan + y.maxKalkan) * 100).toFixed(2)}  hasar/sn ${Math.round(saniyelikHasar(y))}  can ${y.maxCan} kalkan ${y.maxKalkan} hız ${y.hiz} dron ${y.kaliciDron}  | ${[...new Set(YIGIN)].filter(say).map(t => `${t}×${say(t)}`).join(' ')}`);
        }
    }
}

const [is, tur, ek] = process.argv.slice(2);
if (is === 'hanedan') hanedanlar(tur ? [Number(tur)] : [10, 20, 30], ek);
else if (is === 'ek') ekler(); else damarlar(tur ? [tur as MadenTur] : MADEN_TURLERI);
