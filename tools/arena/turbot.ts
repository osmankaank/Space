// Botla tam tur: tsx tools/arena/turbot.ts [tur] [beceri] [ilk tohum]; JSON=1 ham sayıları yazar (parça parça koşup toplamak için) — dövüş başına kazanma, süre, ganimet, gemi büyüklüğü.
import { Savas, seviyeCan } from '../../shared/arena/savas';
import { Pilot, parcaDegeri } from '../../shared/arena/pilot';
import { yerUret } from '../../shared/arena/uretec';
import { avlar, birlesir, ambaraBirles, kendinDiz, koy, sahipsizler, secimAl, sonucla, yeniTur } from '../../shared/arena/tur';
import { ozet } from '../../shared/arena/izgara';
const N = Number(process.argv[2] ?? 20), us = Number(process.argv[3] ?? 0.6), ILK = Number(process.argv[4] ?? 0), bas = Date.now();
const S = Array.from({ length: 11 }, () => ({ n: 0, k: 0, t: 0, g: 0, p: 0, can: 0, guc: 0, rp: 0, rguc: 0 })); let samp = 0, topT = 0; const son: number[] = [];
for (let i = ILK; i < ILK + N && Date.now() - bas < 55000; i++) {
    const t = yeniTur('bot', 1000 + i * 37);
    while (!t.bitti) {
        if (t.secim) secimAl(t, t.secim.map((e, j) => [parcaDegeri({ ...e, yan: 0 }), j]).sort((a, b) => b[0] - a[0])[0][1]);
        for (let q = 0; q < 6; q++) for (const a of [...t.ambar]) { if (!t.ambar.includes(a)) continue; const y = t.gemi.yerler.find(z => birlesir(z.esya, a)); if (y) { koy(t, a, 0, 0, 0, y); continue; } const b = t.ambar.find(z => birlesir(z, a)); if (b) ambaraBirles(t, a, b); }
        kendinDiz(t);
        const d = t.dovus, av = avlar(t)[Math.min(2, i % 3)], s = new Savas({ gemiler: [{ plan: t.gemi, takim: 0, canCarpan: seviyeCan(d), kacis: 1 }, ...[av.plan, ...(av.ekip ?? [])].map(plan => ({ plan, takim: 1, canCarpan: seviyeCan(d) * (av.ekip ? (av.ekip.length > 2 ? 0.45 : 0.62) : 1), kacis: av.dev || av.konuk ? 1 : 0, yanar: true }))], tohum: av.tohum, kayalar: av.yer === 'gunes' ? [] : yerUret(d, av.tohum), yer: av.yer, sahipsiz: av.yer === 'mezarlik' ? sahipsizler(t) : undefined });
        const p = [new Pilot({ beceri: us, toplar: true, mesafe: 0.9, kokpit: 0.15 }, i), ...[av.plan, ...(av.ekip ?? [])].map((_, q) => new Pilot(av.huy, i + 7 + q))];
        while (s.kazanan < 0) { s.gemiler.forEach((g, k) => { if (!g.olu) g.girdi = { ...p[k].karar(s, g) }; }); s.adim(); }
        const g = s.ganimet(0), o = ozet(t.gemi), ro = ozet(av.plan), r = S[d];
        r.n++; r.k += +(s.kazanan === 0); r.t += s.t; r.g += s.kazanan === 0 ? g.length : 0; r.p += t.gemi.yerler.length; r.can += o.can; r.guc += o.guc; r.rp += av.plan.yerler.length; r.rguc += ro.guc; topT += s.t;
        sonucla(t, s.kazanan === 0, g, [av.plan, ...(av.ekip ?? [])].flatMap(p => p.yerler.map(y => y.esya)), s.t);
    }
    samp += +(t.bitti === 'sampiyon'); son.push(t.dovus);
}
if (process.env.JSON) { console.log(JSON.stringify({ S, samp, son })); process.exit(0); }
console.log(`beceri ${us}: ${son.length} tur, sonuna varan ${samp}, ort son ${(son.reduce((a, b) => a + b, 0) / son.length).toFixed(1)}, tur basina dovus suresi ${(topT / son.length / 60).toFixed(1)} dk`);
console.log('dov  kaz%   sure  ganimet  benParca  rakParca  benCan  benGuc  rakGuc');
S.forEach((r, d) => { if (r.n) console.log(String(d).padStart(3), `${(100 * r.k / r.n).toFixed(0)}%`.padStart(5), (r.t / r.n).toFixed(0).padStart(6), (r.g / Math.max(1, r.k)).toFixed(1).padStart(7), (r.p / r.n).toFixed(1).padStart(9), (r.rp / r.n).toFixed(1).padStart(9), (r.can / r.n).toFixed(0).padStart(8), (r.guc / r.n).toFixed(0).padStart(7), (r.rguc / r.n).toFixed(0).padStart(7)); });
