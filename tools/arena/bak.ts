import { Savas } from '../../shared/arena/savas';
import { Pilot } from '../../shared/arena/pilot';
import { rakipUret, yerUret } from '../../shared/arena/uretec';
const sev = Number(process.argv[2] ?? 1), i = Number(process.argv[3] ?? 0);
const a = rakipUret(sev, 0, i * 31 + sev), b = rakipUret(sev, 0, i * 57 + sev * 7 + 3);
const s = new Savas({ gemiler: [{ plan: a.plan, takim: 0 }, { plan: b.plan, takim: 1 }], tohum: 9, kayalar: yerUret(sev, 9) }), p = [new Pilot(a.huy, 1), new Pilot(b.huy, 2)];
const ciz = (g: typeof s.gemiler[0]) => { const r: string[] = []; for (let z = 7; z >= -7; z--) { let q = ''; for (let x = -7; x <= 7; x++) { const m = g.h.get((x + 12) * 25 + z + 12); q += m ? m.kod[0].toUpperCase() + m.kod[1] : '· '; } if (/[a-zA-Z]/.test(q)) r.push(q); } return r.join('\n'); };
for (const g of s.gemiler) console.log(g.ad, 'hiz', g.u.hiz.toFixed(0), 'don', g.u.donus.toFixed(1), 'kutle', g.u.kutle.toFixed(0), '\n' + ciz(g));
let is = [0, 0], at = [0, 0], son = 0;
while (s.kazanan < 0) { s.gemiler.forEach((g, k) => { if (!g.olu) g.girdi = { ...p[k].karar(s, g) }; }); s.adim(); for (const o of s.olay) { if (o.t === 'isabet') is[1 - s.gemiler[o.g].takim]++; if (o.t === 'ates') at[s.gemiler[o.g].takim]++; }
    if (s.t - son > 10) { son = s.t; console.log(s.t.toFixed(0), 'mesafe', Math.hypot(s.gemiler[0].x - s.gemiler[1].x, s.gemiler[0].z - s.gemiler[1].z).toFixed(0), 'R', s.yaricap.toFixed(0), 'kokpit', s.gemiler.map(g => g.kokpit.can.toFixed(0) + '/' + g.m.length).join(' '), 'atis', at.join(' '), 'isabet', is.join(' ')); } }
console.log('kazanan', s.kazanan, s.t.toFixed(1));
