// Damarın denge ölçümü: yedi maden × üç gemi × iki oyuncu (dümdüz vuran, alanlardan kaçan), 60'ar deneme.
//   cd server && npx tsx ../tools/denge.mts [maden]
// Kabul: kaçınan 60'ta en çok 2 ölür ve 7-11 maden alır; dümdüz oynayan başlangıç gemisiyle Yakut, Kobalt, İridyum ve Oniks'te en az 25 ölür.
import { damarKur } from '../shared/oyun/damar';
import { adim, beceri, gemiEkle, kilitle, saldir, sistemKur, type Dunya, type Dusman } from '../shared/oyun/dunya';
import { acikKareler, parcaEkle, yeniKayit, yerlestir, type Kayit } from '../shared/oyun/kayit';
import { MADENLER, MADEN_TURLERI, type MadenTur } from '../shared/oyun/maden';
import { yapiHesapla, type Nadirlik, type TurId } from '../shared/oyun/parca';
import { KIMLIK } from '../shared/oyun/yildiz';

const dt = 1 / 20, N = 60, uz = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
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

for (const tur of process.argv[2] ? [process.argv[2] as MadenTur] : MADEN_TURLERI) for (const [ad, seviye, kur] of GEMI) for (const kacinan of [false, true]) {
    let olum = 0, maden = 0, oz = 0, sure = 0, kirik = 0;
    for (let n = 0; n < N; n++) {
        const k = kur(), w = sistemKur({ tohum: 300 + n, seviye, tur: 'savas', bos: true, merkezX: 5000, merkezZ: 5000, yariCap: 4800 });
        const g = gemiEkle(w, 'a', 'A', yapiHesapla(k.gemi, k.parcalar, k.izgara, acikKareler(k), k.cubuk));
        const uzman = Object.values(KIMLIK).find(q => q.maden === tur)!.dusman, d = damarKur(w, 77 + n, tur, 1, uzman);
        Object.assign(g, { x: w.dusmanlar[0].x, z: w.dusmanlar[0].z + 350 });
        let t = 0, yan = 1;
        for (; t < 120 && !g.olu && d.kristal.some(id => id); t += dt) {
            const yakin = (l: Dusman[]) => l.sort((p, q) => uz(p, g) - uz(q, g))[0];
            const kristal = w.dusmanlar.filter(q => q.tur === 'kristal'), parlak = kristal.filter(q => q.parlak), gelen = w.dusmanlar.filter(q => q.ofke === 'a');
            // Kaçınan: üçten çok düşman birikince önce onları temizler; Yansıtıcı'ya önden vurmaz
            const vurulur = gelen.filter(q => q.tur !== 'yansitici');
            const hedef = kacinan && vurulur.length > 2 ? yakin(vurulur) : yakin(parlak.length ? parlak : kristal);
            if (g.kilit !== hedef.id) kilitle(w, g, hedef.id);
            if (!g.saldiri) saldir(w, g, true);
            beceri(w, g, 1);
            const u = uz(hedef, g) || 1;
            if (Math.floor(t * 20) % 24 === 0) yan = -yan;
            // Kaçınan: vuracak alandaysa en yakın güvenli noktaya gider
            if (kacinan && tehlikede(w, g)) g.hedef = guvenli(w, g);
            else if (u > 330) g.hedef = { x: hedef.x, z: hedef.z };
            else g.hedef = kacinan ? { x: g.x - (hedef.z - g.z) / u * 130 * yan, z: g.z + (hedef.x - g.x) / u * 130 * yan } : null;
            w.olaylar.length = 0;
            adim(w, dt);
        }
        if (g.olu) olum++;
        else maden += (w.kazanc.maden[tur] ?? 0) + w.krediler.filter(q => q.m).reduce((s, q) => s + q.deger, 0);
        oz += w.kazanc.oz.a ?? 0;
        sure += t;
        kirik += d.kristal.filter(id => !id).length;
    }
    const sag = Math.max(1, N - olum);
    console.log(`${MADENLER[tur].ad.padEnd(8)} ${ad.padEnd(20)} ${kacinan ? 'kaçınan' : 'dümdüz '}  ölüm ${String(olum).padStart(2)}/${N}  maden ${(maden / sag).toFixed(1).padStart(4)}  kırılan ${(kirik / N).toFixed(1)}/7  Öz ${(oz / N).toFixed(1)}  ${(sure / N).toFixed(0)} sn`);
}

type Nokta = { x: number; z: number };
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
