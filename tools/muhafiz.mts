// Muhafız ölçümü: dengi olan gemiyle, kaçan ve yerinde duran pilot. cd server && npx tsx ../tools/muhafiz.mts [deneme]
import { dovusturet } from '../shared/oyun/deneme';
import { muhafizKodu } from '../shared/oyun/muhafiz';

const N = Number(process.argv[2] ?? 20);
for (const [ad, yer, sv] of [['Namtar', 1, 4], ['Nergal', 5, 8], ['Ninurta', 3, 6], ['Erra', 3, 6], ['Teşup', 3, 6], ['Enkidu', 3, 6], ['Ninurta', 8, 17], ['Erra', 8, 17], ['Teşup', 8, 17], ['Enkidu', 8, 17], ['Anzu', 6, 13], ['Labarna', 14, 28]] as const) {
    const s = [true, false].map(kacan => { const l = Array.from({ length: N }, (_, i) => dovusturet(ad, yer, sv, kacan, 100 + i)), k = l.filter(q => q.kazandi); return `${kacan ? 'kaçan' : 'duran'} ${k.length}/${N} ${(l.reduce((n, q) => n + q.sure, 0) / N).toFixed(0)} sn can %${Math.round(k.reduce((n, q) => n + q.can, 0) / Math.max(1, k.length) * 100)}`; });
    console.log(`${ad.padEnd(8)} ${muhafizKodu(ad).padEnd(8)} yer ${yer} pilot ${sv}: ${s.join('   ')}`);
}
