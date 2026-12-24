// KOPUŞ kural testleri: tsx tools/arena/test.ts
import assert from 'node:assert/strict';
import { KODLAR, type GemiPlani } from '../../shared/arena/tanim';
import { bagliYerler, kopanlar, modullereCevir, ozet, sigar } from '../../shared/arena/izgara';
import { gemiOku, gemiYaz, planOku } from '../../shared/arena/paylas';
import { Pilot, HUY } from '../../shared/arena/pilot';
import { Savas } from '../../shared/arena/savas';
import { devUret, ekipUret, rakipUret, yeniEsya, yerUret } from '../../shared/arena/uretec';
import { ambaraBirles, avlar, donustur, kendinDiz, koy, sonucla, turOku, yeniTur } from '../../shared/arena/tur';

const testler: Record<string, () => void> = {
    'kiriş gidince ucundaki silah sağlam kopar, kokpit tarafı kalır'() {
        const p: GemiPlani = { ad: 'x', yerler: [{ esya: yeniEsya('kokpit'), x: 0, z: 0, d: 0 }, { esya: yeniEsya('kiris'), x: 1, z: 0, d: 1 }, { esya: yeniEsya('lazer'), x: 3, z: 0, d: 0 }] };
        const m = modullereCevir(p), k = m.find(q => q.kod === 'kiris' && q.yan === 1)!;
        assert.deepEqual(kopanlar(m, k).flat().map(q => [q.kod, q.yan]), [['lazer', 1]]);
    },
    'dövüşte kiriş vurulunca lazer enkaz olur, üstünden geçen takar'() {
        const r = avlar(yeniTur('a', 5)).find(q => q.plan.yerler.some(y => y.esya.kod === 'lazer'))!, s = new Savas({ gemiler: [{ plan: yeniTur('a', 1).gemi, takim: 0 }, { plan: r.plan, takim: 1 }], tohum: 1 });
        const h = s.gemiler[1], b = s.gemiler[0], k = h.m.find(m => m.kod === 'kiris')!, once = b.m.length;
        s.vur(h, k, 9999, 0, 0, 'deneme', 0); s.adim();
        assert.equal(s.enkazlar.length, 1);
        for (let i = 0; i < 240 && s.enkazlar.length; i++) { b.x = s.enkazlar[0].x; b.z = s.enkazlar[0].z; s.adim(); }
        assert.ok(b.m.length > once);
        assert.ok(s.ganimet(0).some(g => g.kod === 'lazer'));
    },
    'yana konan parça iki yana çıkar, omurgadaki tek'() {
        const o = ozet({ ad: 'x', yerler: [{ esya: yeniEsya('kokpit'), x: 0, z: 0, d: 0 }] }).guc;
        const g = (x: number, z: number) => modullereCevir({ ad: 'x', yerler: [{ esya: yeniEsya('kokpit'), x: 0, z: 0, d: 0 }, { esya: yeniEsya('lazer'), x, z, d: 0 }] }).filter(m => m.kod === 'lazer').length;
        assert.equal(g(0, 2), 1); assert.equal(g(1, 0), 2); assert.ok(o > 0);
    },
    'destek yalnız değdiği silahı değiştirir'() {
        const m = modullereCevir({ ad: 'x', yerler: [{ esya: yeniEsya('kokpit'), x: 0, z: 0, d: 0 }, { esya: yeniEsya('lazer'), x: 0, z: 2, d: 0 }, { esya: yeniEsya('cogaltici'), x: 1, z: 2, d: 0 }, { esya: yeniEsya('lazer'), x: 1, z: 0, d: 0 }] });
        const l = m.filter(q => q.kod === 'lazer');
        assert.equal(l.find(q => q.yan === 0)!.silah!.adet, 5, 'iki yandan iki çoğaltıcı değer');
        assert.equal(l.find(q => q.yan === 1)!.silah!.adet, 3);
    },
    'aynı tohum aynı dövüş'() {
        const kos = () => { const a = rakipUret(6, 0, 11), b = rakipUret(6, 0, 12), s = new Savas({ gemiler: [{ plan: a.plan, takim: 0 }, { plan: b.plan, takim: 1 }], tohum: 3, kayalar: yerUret(6, 3) }), p = [new Pilot(a.huy, 1), new Pilot(b.huy, 2)]; for (let i = 0; i < 900; i++) { s.gemiler.forEach((g, k) => { if (!g.olu) g.girdi = { ...p[k].karar(s, g) }; }); s.adim(); } return s.imza(); };
        assert.equal(kos(), kos());
    },
    'durum taşınınca iki hesap aynı yürür'() {
        const a = rakipUret(7, 0, 21), b = rakipUret(7, 0, 22), kur = () => new Savas({ gemiler: [{ plan: planOku(JSON.parse(JSON.stringify(a.plan)))!, takim: 0 }, { plan: planOku(JSON.parse(JSON.stringify(b.plan)))!, takim: 1 }], tohum: 4 }), s = kur(), k = kur(), p = [new Pilot(a.huy, 1), new Pilot(b.huy, 2)];
        const adim = (iki: boolean) => { s.gemiler.forEach((g, i) => { if (!g.olu) g.girdi = { ...p[i].karar(s, g) }; }); if (iki) k.gemiler.forEach((g, i) => { g.girdi = { ...s.gemiler[i].girdi }; }); s.adim(); if (iki) k.adim(); };
        for (let i = 0; i < 700; i++) adim(false);
        assert.notEqual(s.imza(), k.imza());
        k.al(s.ver());
        for (let i = 0; i < 700; i++) { adim(true); assert.equal(k.imza(), s.imza(), `adım ${i}`); }
    },
    'paylaşılan gemi aynen döner, bozuk olan okunmaz'() {
        const p = rakipUret(8, 0, 5).plan; p.ad = 'Çağrı';
        const q = gemiOku(gemiYaz(p))!, b = bagliYerler(p);
        assert.equal(q.ad, 'Çağrı');
        assert.deepEqual(q.yerler.map(y => [y.esya.kod, y.esya.renk, y.x, y.z, y.d]), p.yerler.filter(y => b.has(y)).map(y => [y.esya.kod, y.esya.renk, y.x, y.z, y.d]));
        assert.equal(gemiOku('bozuk'), null);
        assert.equal(gemiOku(btoa(JSON.stringify([1, 'x', [[1, 0, 0, 0, 0]]]))), null, 'kokpitsiz');
        const h = gemiOku(btoa(JSON.stringify([1, '<b>a</b>', [[0, 9, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [999, 0, 1, 1, 0]]])))!;
        assert.equal(h.yerler.length, 1); assert.ok(!h.ad.includes('<'));
    },
    'birleşme ve dönüştürücü bir üst renk verir, parça sayısı korunur'() {
        const t = yeniTur('a', 1), [a, b] = [yeniEsya('lazer', 1), yeniEsya('lazer', 1)]; t.ambar = [a, b];
        assert.ok(ambaraBirles(t, a, b)); assert.equal(b.renk, 2); assert.equal(t.ambar.length, 1);
        const u = [yeniEsya('zirh', 1), yeniEsya('kiris', 2), yeniEsya('motor', 1)]; t.ambar.push(...u);
        assert.equal(donustur(t, u)!.renk, 2); assert.equal(t.ambar.length, 2);
        assert.equal(koy(t, b, 0, 0, 0), 'sigmaz');
    },
    'tur: kazanınca ilerler, üç yenilgide biter, kayıt geri okunur'() {
        const t = yeniTur('a', 9);
        sonucla(t, true, [{ kod: 'sacma', renk: 0 }], [], 10); assert.equal(t.dovus, 2); assert.equal(t.secim!.length, 3);
        assert.equal(turOku(JSON.stringify(t))!.dovus, 2); assert.equal(turOku('{'), null);
        t.secim = null; for (let i = 0; i < 3; i++) sonucla(t, false, [], [], 5);
        assert.equal(t.bitti, 'kayip');
    },
    'her düzeyde üretilen gemiler geçerli; devin özel parçası koparılabilir'() {
        for (let i = 0; i < 60; i++) for (const p of [rakipUret(1 + (i % 10), (i % 3) - 1, i).plan, ...(i % 2 ? [ekipUret(4 + (i % 6), i)].flatMap(r => [r.plan, ...r.ekip!]) : [])]) { const q: GemiPlani = { ad: '', yerler: [] }; for (const y of p.yerler) { assert.ok(sigar(q, y), `${i} ${y.esya.kod}`); q.yerler.push(y); } }
        for (const k of KODLAR.filter(x => ['kasirga', 'karadelik', 'kiskac', 'yutankalkan', 'ikizleyici'].includes(x))) for (const sev of [5, 10]) for (let i = 0; i < 6; i++) assert.ok(devUret(sev, k, i * 7).plan.yerler.some(y => y.esya.kod === k), `${k} ${sev} ${i}`);
    },
    'dövüş her zaman biter'() {
        for (let i = 0; i < 12; i++) { const a = rakipUret(1 + (i % 10), 0, i), s = new Savas({ gemiler: [{ plan: a.plan, takim: 0 }, { plan: rakipUret(1 + (i % 10), 0, i + 50).plan, takim: 1 }], tohum: i }); let n = 0; while (s.kazanan < 0 && n++ < 60 * 160) s.adim(); assert.ok(s.kazanan >= 0); }
    },
    'kendin diz gemiyi bağlı bırakır'() { const t = yeniTur('a', 3); t.ambar.push(yeniEsya('roket'), yeniEsya('cogaltici'), yeniEsya('kalkan')); kendinDiz(t); assert.equal(bagliYerler(t.gemi).size, t.gemi.yerler.length); void HUY; },
};
let kaldi = 0;
for (const [ad, f] of Object.entries(testler)) try { f(); console.log('  tamam', ad); } catch (e) { kaldi++; console.log('  KALDI', ad, '\n   ', (e as Error).message.split('\n').slice(0, 6).join('\n    ')); }
console.log(kaldi ? `${kaldi} test kaldı` : 'hepsi geçti');
process.exit(kaldi ? 1 : 0);
