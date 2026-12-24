// Tarz ve silah dengesi. Parça parça koşar: tsx tools/arena/denge.ts <ilk> <son> > x.json ; sonra: tsx tools/arena/denge.ts topla x.json y.json …
import { readFileSync } from 'node:fs';
import { tanim, type ParcaKod } from '../../shared/arena/tanim';
import { TEMA, rakipUret, type Rakip, type TemaAd } from '../../shared/arena/uretec';
import { oyna } from './bot';

type Say = Record<string, [number, number]>;
const tema: Say = {}, silah: Say = {}, yaz = (s: Say, k: string, v: number): void => { const q = s[k] ??= [0, 0]; q[0] += v; q[1]++; };
if (process.argv[2] === 'topla') {
    let mac = 0, sure = 0;
    for (const f of process.argv.slice(3)) { const d = JSON.parse(readFileSync(f, 'utf8')) as { tema: Say; silah: Say; mac: number; sure: number }; mac += d.mac; sure += d.sure; for (const [h, k] of [[tema, d.tema], [silah, d.silah]] as const) for (const [a, [x, y]] of Object.entries(k)) { const q = h[a] ??= [0, 0]; q[0] += x; q[1] += y; } }
    console.log(`${mac} maç, ortalama ${(sure / mac).toFixed(0)} sn`);
    for (const [ad, h] of [['tarz', tema], ['silah (yalnız bir tarafta olduğu maçlar)', silah]] as const) { console.log(ad); for (const [k, [x, n]] of Object.entries(h).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1])) console.log(`  ${(ad === 'tarz' ? TEMA[k as TemaAd].ad : tanim(k as ParcaKod).ad).padEnd(14)} %${(100 * x / n).toFixed(0).padStart(3)} ±${(196 * Math.sqrt(x / n * (1 - x / n) / n)).toFixed(0)}  (${n})`); }
} else {
    const bas = Number(process.argv[2]), son = Number(process.argv[3]);
    let sure = 0;
    for (let i = bas; i < son; i++) {
        const sev = 3 + (i % 7), a = rakipUret(sev, 0, i * 13 + 5), b = rakipUret(sev, 0, i * 17 + 11), q = oyna(a, b, i * 7 + 1, sev), v = q.kazanan === 0 ? 1 : 0;
        sure += q.t;
        if (a.tema !== b.tema) { yaz(tema, a.tema, v); yaz(tema, b.tema, 1 - v); }
        const k = (r: Rakip) => new Set(r.plan.yerler.map(y => y.esya.kod).filter(c => tanim(c).tur === 'silah')), A = k(a), B = k(b);
        for (const c of A) if (!B.has(c)) yaz(silah, c, v);
        for (const c of B) if (!A.has(c)) yaz(silah, c, 1 - v);
    }
    console.log(JSON.stringify({ tema, silah, mac: son - bas, sure }));
}
