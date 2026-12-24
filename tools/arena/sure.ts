// Dövüş sürelerinin dağılımı (ortalama uzayanları gizler): tsx tools/arena/sure.ts <ilk> <son>, satır başına bir dövüş (JSON)
import { Savas, seviyeCan } from '../../shared/arena/savas'; import { Pilot } from '../../shared/arena/pilot'; import { yerUret } from '../../shared/arena/uretec';
import { avlar, kendinDiz, sonucla, secimAl, yeniTur, sahipsizler, katCan } from '../../shared/arena/tur';
const ilk = Number(process.argv[2]), son = Number(process.argv[3]);
for (let i = ilk; i < son; i++) { const t = yeniTur('b', 500 + i * 91, [], i % 2 ? 0 : 99);
  while (!t.bitti && t.dovus <= 7) { if (t.secim) secimAl(t, 0); kendinDiz(t); const d = t.dovus, av = avlar(t)[i % 3];
    const s = new Savas({ gemiler: [{ plan: t.gemi, takim: 0, canCarpan: seviyeCan(d), kacis: 1 }, ...[av.plan, ...(av.ekip ?? [])].map(plan => ({ plan, takim: 1, canCarpan: seviyeCan(d) * (av.ekip ? (av.ekip.length > 2 ? 0.45 : 0.62) : 1), kacis: av.dev ? 1 : 0, yanar: true }))], tohum: av.tohum, kayalar: av.yer === 'gunes' ? [] : yerUret(d, av.tohum), yer: av.yer, sahipsiz: av.yer === 'mezarlik' ? sahipsizler(t) : undefined });
    const p = [new Pilot({ beceri: 0.6, toplar: true, mesafe: 0.9, kokpit: 0.15 }, i), ...[av.plan, ...(av.ekip ?? [])].map((_, q) => new Pilot(av.huy, i + 7 + q))];
    let silahsiz = 0; while (s.kazanan < 0) { s.gemiler.forEach((g, k) => { if (!g.olu) g.girdi = { ...p[k].karar(s, g) }; }); s.adim(); if (!s.gemiler[0].m.some(m => m.silah) || !s.gemiler.slice(1).some(g => !g.olu && g.m.some(m => m.silah))) silahsiz++; }
    console.log(JSON.stringify({ d, t: Math.round(s.t), k: +(s.kazanan === 0), tema: av.tema, yer: av.yer ?? '-', ekip: av.ekip?.length ?? 0, sil: Math.round(silahsiz / 60), acik: t.acik }));
    sonucla(t, s.kazanan === 0, s.ganimet(0), [av.plan, ...(av.ekip ?? [])].flatMap(q => q.yerler.map(y => y.esya)), s.t); } }
