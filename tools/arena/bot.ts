// Bot ölçümü: tsx tools/arena/bot.ts [mac] — seviye başına dövüş süresi, ganimet ve tema dengesi.
import { Savas, SURE_TAVAN, seviyeCan } from '../../shared/arena/savas';
import { Pilot } from '../../shared/arena/pilot';
import { TEMA, rakipUret, yerUret, type Rakip } from '../../shared/arena/uretec';

export function oyna(a: Rakip, b: Rakip, tohum: number, sev: number): { kazanan: number; t: number; gan: number; kopma: number; adim: number } {
    const kc = seviyeCan(sev), s = new Savas({ gemiler: [{ plan: a.plan, takim: 0, canCarpan: kc }, { plan: b.plan, takim: 1, canCarpan: kc }], tohum, kayalar: yerUret(sev, tohum) });
    const p = [new Pilot(a.huy, tohum + 1), new Pilot(b.huy, tohum + 2)];
    let kopma = 0, adim = 0;
    while (s.kazanan < 0) { s.gemiler.forEach((g, i) => { if (!g.olu) g.girdi = { ...p[i].karar(s, g) }; }); s.adim(); adim++; for (const o of s.olay) if (o.t === 'koptu') kopma++; }
    return { kazanan: s.kazanan, t: s.t, gan: s.ganimet(s.kazanan).length, kopma, adim };
}
const N = Number(process.argv[2] ?? 60), bas = Date.now();
if (process.argv[1].replace(/\\/g, '/').endsWith('tools/arena/bot.ts')) {
    console.log('sev  sure(ort/med/%90)  tavan%  kopma  ganimet');
    for (const sev of [1, 2, 3, 4, 6, 8, 10]) {
        const S: number[] = []; let ta = 0, ko = 0, ga = 0;
        for (let i = 0; i < N; i++) { const q = oyna(rakipUret(sev, 0, i * 31 + sev), rakipUret(sev, 0, i * 57 + sev * 7 + 3), i * 101 + 9, sev); S.push(q.t); ta += +(q.t >= SURE_TAVAN); ko += q.kopma; ga += q.gan; }
        S.sort((a, b) => a - b);
        console.log(String(sev).padStart(3), (S.reduce((a, b) => a + b) / N).toFixed(0).padStart(5), S[N >> 1].toFixed(0).padStart(4), S[Math.floor(N * 0.9)].toFixed(0).padStart(4), `${(100 * ta / N).toFixed(0)}%`.padStart(9), (ko / N).toFixed(1).padStart(6), (ga / N).toFixed(1).padStart(7));
    }
    const say: Record<string, [number, number]> = {};
    for (let i = 0; i < N * 6; i++) { const sev = 5 + (i % 5), a = rakipUret(sev, 0, i * 13 + 5), b = rakipUret(sev, 0, i * 17 + 11), q = oyna(a, b, i * 7 + 1, sev); for (const [x, t] of [[a, 0], [b, 1]] as const) { const k = say[x.tema] ??= [0, 0]; k[0] += +(q.kazanan === t); k[1]++; } }
    console.log('\ntema kazanma (sev 5-9):'); for (const [t, [k, n]] of Object.entries(say).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1])) console.log(' ', TEMA[t].ad.padEnd(10), `${(100 * k / n).toFixed(0)}%`.padStart(4), n);
    console.log(((Date.now() - bas) / 1000).toFixed(1), 'sn');
}
