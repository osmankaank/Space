// İki tarayıcı aynı dövüşü ayrı ayrı hesaplar: aynı girdiyle her adımda aynı imza çıkmalı.
// tsx tools/arena/esit.ts [maç sayısı] [ilk tohum]
import type { GemiPlani } from '../../shared/arena/tanim';
import { planOku } from '../../shared/arena/paylas';
import { HUY, Pilot } from '../../shared/arena/pilot';
import { Savas, SURE_TAVAN, type YerTur } from '../../shared/arena/savas';
import { rakipUret, yeniEsya, yerUret } from '../../shared/arena/uretec';

const tel = (p: GemiPlani): GemiPlani => planOku(JSON.parse(JSON.stringify(p)))!;
const N = Number(process.argv[2] ?? 20), ILK = Number(process.argv[3] ?? 1);
let kotu = 0, adim = 0;
for (let i = ILK; i < ILK + N; i++) {
    const sev = 3 + (i % 8), yer = ([undefined, 'gunes', 'mayin'] as (YerTur | undefined)[])[i % 3], A = rakipUret(sev, 0, i * 7 + 1).plan, B = rakipUret(sev, 0, i * 7 + 2).plan;
    // Bir taraf gemileri ters sırada okur, araya başka parçalar üretir: numaralar iki tarafta farklı olur
    const kur = (ters: boolean): Savas => {
        let a: GemiPlani, b: GemiPlani;
        if (ters) { b = tel(B); for (let k = 0; k < 57; k++) yeniEsya('zirh'); a = tel(A); } else { a = tel(A); b = tel(B); }
        return new Savas({ gemiler: [{ plan: a, takim: 0, kacis: 1, yanar: true, sahip: ters ? 'x' : 'y' }, { plan: b, takim: 1, kacis: 1, yanar: true, sahip: ters ? 'y' : 'x' }], tohum: i, kayalar: yer === 'gunes' ? [] : yerUret(sev, i), yer });
    };
    const s = kur(false), t = kur(true), p = [new Pilot(HUY, i + 5), new Pilot(HUY, i + 6)];
    for (let n = 0; n < Math.min(SURE_TAVAN, 90) * 60 && s.kazanan < 0; n++) {
        for (let g = 0; g < 2; g++) if (!s.gemiler[g].olu) { const q = JSON.stringify(p[g].karar(s, s.gemiler[g])); s.gemiler[g].girdi = JSON.parse(q); t.gemiler[g].girdi = JSON.parse(q); }
        s.adim(); t.adim(); adim++;
        if (s.imza() !== t.imza()) { kotu++; console.log(`maç ${i} seviye ${sev} yer ${yer ?? '-'}: ${n}. adımda ayrıştı, olaylar: ${s.olay.map(o => o.t)} | ${t.olay.map(o => o.t)}`); break; }
    }
}
console.log(`${N} maç, ${adim} adım, ayrışan ${kotu}`);
if (kotu) process.exitCode = 1;
