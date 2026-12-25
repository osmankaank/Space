// Gelir ve maç ölçümü. cd server && npx tsx ../tools/gelir.mts kuyu | gelir [seviye]
//   kuyu: kaptanların kendi aralarında oynadığı Kör Kuyu maçları kaç saniye sürüyor
//   gelir: gezegenden gezegene avlanan (alandan kaçan) pilot, dengi yerde 10 dakikada kaç Kredi, maden ve seviye kazanıyor
import { aktifBolge, evrenAdim, evrenKur, evrenNiyet, giris, pilotPoiListesi, type Niyet } from '../shared/oyun/evren';
import { HANLAR, komsular, tehlikeSeviyesi } from '../shared/oyun/galaksi';
import { adimNo } from '../shared/oyun/hikaye';
import { KAPTANLAR, beyinKur, dovus, kaptanKaydi, type KaptanCevre } from '../shared/oyun/kaptan';
import { MADEN_TURLERI } from '../shared/oyun/maden';
import { zarci } from '../shared/oyun/sistem';

const dt = 1 / 20, [is, sv] = process.argv.slice(2);
if (is === 'kuyu') {
    const l: string[] = [];
    for (let i = 0; i < 6; i++) {
        const e = evrenKur(100 + i), p = giris(e, 'a', 'a', () => Object.assign(kaptanKaydi(KAPTANLAR[i], 12), { ad: 'a', han: 'Sultanhanı' }));
        evrenAdim(e, dt); evrenNiyet(e, 'a', { t: 'kuyu', is: 'gir' });
        const s = e.sistemler[p.oda], k = s.kuyu!; let t = 0;
        for (; t < 900 && k.faz !== 'bitti'; t += dt) { evrenAdim(e, dt); s.olaylar.length = 0; for (const q of s.bolgeler.values()) q.dunya.olaylar.length = 0; }
        l.push(`${Math.round(t)} sn (${Object.values(k.puan).join('-')}, ${Object.values(k.oyuncu).reduce((n, o) => n + o.olum, 0)} düşme)`);
    }
    console.log(l.join('\n'));
} else for (const seviye of sv ? [Number(sv)] : [3, 6, 10, 16]) {
    const yer = Math.max(1, Math.round(seviye * 0.45)), e = evrenKur(7, true, 1_000), zar = zarci(5);
    const sis = [HANLAR[0], ...HANLAR.flatMap(h => komsular(h))].filter(s => !s.han && tehlikeSeviyesi(s.tehlike) === yer)[0];
    if (!sis) { console.log(`${seviye}: ${yer}. seviye yıldız yok`); continue; }
    const k0 = kaptanKaydi(KAPTANLAR[0], seviye), p = giris(e, 'a', 'a', () => Object.assign(k0, { ad: 'a', hikaye: adimNo('muhur'), tecrube: 0 })), b = beyinKur(KAPTANLAR[0], zar);
    evrenNiyet(e, 'a', { t: 'god', k: 'git', a: [sis.kod] });
    for (let i = 0; i < 200; i++) evrenAdim(e, dt);
    const su = e.sistemler[p.oda], once = { kredi: p.kayit.kredi, sv: p.kayit.seviye, m: MADEN_TURLERI.reduce((n, m) => n + p.kayit.maden[m], 0), parca: p.kayit.parcalar.length };
    let yerNo = 0, bos = 0, dusme = 0;
    for (let t = 0; t < 600; t += dt) {
        const g = su.gemiler.a, w = g && aktifBolge(su, p)?.dunya;
        if (!g || g.olu) { if (p.olum >= 0 && g?.olu && bos >= 0) { dusme++; bos = -1e9; } evrenAdim(e, dt); if (p.sistem !== sis.kod && p.yolda <= 0 && p.olum < 0) { evrenNiyet(e, 'a', { t: 'god', k: 'git', a: [sis.kod] }); bos = 0; } continue; }
        const l = w ? w.dusmanlar.filter(d => !d.olu && d.tur !== 'kristal').sort((q, r) => Math.hypot(q.x - g.x, q.z - g.z) - Math.hypot(r.x - g.x, r.z - g.z)) : [];
        if (!l.length || bos > 25) {   // yer bitti: sıradaki gezegene (yol 12 sn sayılır)
            const pl = pilotPoiListesi(su, p).filter(q => q.tur === 'gezegen' || q.tur === 'ay'), q = pl[yerNo++ % pl.length];
            for (let i = 0; i < 240; i++) { evrenAdim(e, dt); t += dt; }
            if (su.gemiler.a) Object.assign(su.gemiler.a, { x: q.x + q.r + 900, z: q.z, hiz: 0, hedef: null, scGaz: 0 });
            bos = 0; evrenAdim(e, dt); continue;
        }
        if (Math.round(t * 20) % 4 === 0) {
            if ((b.donT -= 0.2) <= 0) { b.donT = 2 + zar() * 3; b.don = b.don === 1 ? -1 : 1; }
            dovus(b, { g, w: w!, zar, niyet: (n: Niyet) => evrenNiyet(e, 'a', n) } as unknown as KaptanCevre, l[0]);
        }
        bos = Math.hypot(l[0].x - g.x, l[0].z - g.z) > 600 ? bos + dt : 0;
        su.olaylar.length = 0; if (w) w.olaylar.length = 0;
        evrenAdim(e, dt);
    }
    const m = MADEN_TURLERI.reduce((n, q) => n + p.kayit.maden[q], 0) - once.m;
    console.log(`${seviye}. seviye pilot, ${yer}. seviye yer (${sis.kod}): 10 dk'da +${Math.round(p.kayit.kredi - once.kredi)} Kredi, +${m} maden, +${(p.kayit.seviye - once.sv + p.kayit.tecrube / 1).toFixed(0)} (seviye ${once.sv}→${p.kayit.seviye}), +${p.kayit.parcalar.length - once.parca} parça, ${dusme} düşme, ${p.kayit.istatistik.kesilen} kesim`);
}
