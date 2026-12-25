// Muhafız ölçümü: dengi olan gemiyle, kaçan ve yerinde duran pilot. cd server && npx tsx ../tools/muhafiz.mts [deneme]
import { dovusturet } from '../shared/oyun/deneme';
import { muhafizKodu } from '../shared/oyun/muhafiz';
import { LABARNA_VURUS } from '../shared/oyun/sahneler';

const N = Number(process.argv[2] ?? 20);
for (const [ad, yer, sv, kat = 1] of [['Namtar', 1, 4, 1.2], ['Nergal', 5, 8, 1.2], ['Adapa', 5, 10, 2.6], ['Anzu', 6, 13, 5], ['Labarna', 21, 30, 9], ['Ninurta', 3, 6], ['Erra', 3, 6], ['Teşup', 3, 6], ['Enkidu', 3, 6], ['Ninurta', 8, 17], ['Erra', 8, 17], ['Teşup', 8, 17], ['Enkidu', 8, 17]] as const) {
    for (const [gad, gemi] of [['Karkas', 4], ['Zemheri', 2], ['Sürgün', 5]] as const) {
    const s = [true, false].map(kacan => { const l = Array.from({ length: N }, (_, i) => dovusturet(ad, yer, sv, kacan, 100 + i, kat, gemi, ad === 'Labarna' ? LABARNA_VURUS : 1)), k = l.filter(q => q.kazandi); return `${kacan ? 'kaçan' : 'duran'} ${k.length}/${N} ${(l.reduce((n, q) => n + q.sure, 0) / N).toFixed(0)} sn can %${Math.round(k.reduce((n, q) => n + q.can, 0) / Math.max(1, k.length) * 100)}`; });
    console.log(`${ad.padEnd(8)} ${muhafizKodu(ad).padEnd(8)} yer ${yer} pilot ${sv} ${gad.padEnd(8)}: ${s.join('   ')}`);
    }
}
