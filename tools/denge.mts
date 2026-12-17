// Denge ölçümleri, aynı bot ile: dümdüz vuran ya da tehlikeli alanlardan kaçan oyuncu, 60'ar deneme.
//   cd server && npx tsx ../tools/denge.mts damar [maden]   yedi madenin damarı × üç gemi
//   cd server && npx tsx ../tools/denge.mts ek              on ek: mavi lider (seviye 1) ve mor lider (seviye 6)
// Kabul, damar: kaçınan 60'ta en çok 2 ölür ve 7-11 maden alır; dümdüz oynayan başlangıç gemisiyle Yakut, Kobalt, İridyum ve Oniks'te en az 25 ölür.
// Kabul, ek: kaçınan 60'ta en az 50 kazanır; lider, eki görülecek kadar (2 sn) yaşar, 9 sn'yi geçmez. Üçüncü sayı: geminin kalan canı.
import { damarKur } from '../shared/oyun/damar';
import { adim, beceri, gemiEkle, kilitle, objDusmanDogur, saldir, sistemKur, type Dunya, type Dusman, type Gemi } from '../shared/oyun/dunya';
import { EKLER, EK_SIRA, nadirYap, type EkId } from '../shared/oyun/ekler';
import { acikKareler, parcaEkle, yeniKayit, yerlestir, type Kayit } from '../shared/oyun/kayit';
import { MADENLER, MADEN_TURLERI, type MadenTur } from '../shared/oyun/maden';
import { yapiHesapla, type Nadirlik, type TurId } from '../shared/oyun/parca';
import type { StarType } from '../shared/oyun/sistem';
import { KIMLIK } from '../shared/oyun/yildiz';

type Nokta = { x: number; z: number };
const dt = 1 / 20, N = 60, uz = (a: Nokta, b: Nokta) => Math.hypot(a.x - b.x, a.z - b.z);
const gemi = (renk: Nadirlik, destekRenk: Nadirlik, destek: [TurId, number, number][]) => (): Kayit => {
    const k = yeniKayit();
    for (const p of k.parcalar) p.n = renk;
    for (const [tur, x, y] of destek) yerlestir(k, { p: parcaEkle(k, tur, destekRenk).id, x, y, r: 0 });
    return k;
};
const GEMI: [string, number, () => Kayit][] = [
    ['başlangıç, seviye 1', 1, gemi(0, 0, [['coklu', 3, 1]])],
    ['mavi, seviye 6', 6, gemi(2, 1, [['coklu', 3, 1], ['guclu', 4, 1], ['hizli', 1, 1]])],
    ['mor, seviye 12', 12, gemi(3, 2, [['coklu', 3, 1], ['guclu', 4, 1], ['hizli', 1, 1], ['nisangah', 1, 2]])],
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

const [is, tur] = process.argv.slice(2);
if (is === 'ek') ekler(); else damarlar(tur ? [tur as MadenTur] : MADEN_TURLERI);
