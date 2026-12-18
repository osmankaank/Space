// Arkadaş kapısının kendi kendine denetimi: sayfa, davet adresleri, bağlantı. Gerçek sunucu geçici klasörlerle açılır.
//   cd server && npx tsx src/kontrol.ts

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { WebSocket } from 'ws';
import type { BenPaketi, SunucuMesaji } from '../../shared/oyun/ag.js';
import { darbe } from '../../shared/oyun/evren.js';
import { adimNo } from '../../shared/oyun/hikaye.js';
import { halkaEkle, yeniKayit } from '../../shared/oyun/kayit.js';
import { adresler, yerelMi } from './adres.js';
import { OyunServer } from './OyunServer.js';
import { MesajSinir, girisIzni } from './sinir.js';
import { dosyaYolu } from './statik.js';

let sayac = 0;
function ok(kosul: unknown, mesaj: string): void {
    sayac++;
    if (!kosul) throw new Error('KONTROL BAŞARISIZ: ' + mesaj);
}

const KOK = mkdtempSync(join(tmpdir(), 'cokus-sayfa-')), KAYIT = mkdtempSync(join(tmpdir(), 'cokus-kayit-'));
writeFileSync(join(KOK, 'cokus.html'), '<!doctype html>ÇÖKÜŞ');

/** Bağlanır, verilen mesajı yollar, ilk metin cevabını döner. */
function ilkMesaj(m: object, host = 'localhost', port = 4011): Promise<SunucuMesaji> {
    return new Promise((coz, hata) => {
        const ws = new WebSocket(`ws://127.0.0.1:${port}`, { headers: { host } });
        ws.on('open', () => ws.send(JSON.stringify(m)));
        ws.on('message', (v, ikili) => { if (!ikili) { ws.close(); coz(JSON.parse(v.toString())); } });
        ws.on('error', hata);
    });
}

// ---------------------------------------------------------------- adresler
{
    const ag = (address: string) => [{ address, family: 'IPv4', internal: false }] as never;
    const l = adresler({ 'Wi-Fi': ag('192.168.1.20'), Tailscale: ag('100.90.1.2'), Hamachi: ag('25.3.4.5'), Kopuk: ag('169.254.8.1'), 'vEthernet (WSL)': ag('172.29.64.1') }, 3003);
    ok(l.map(q => q.ad).join() === 'Tailscale,Hamachi,Ev ağı' && l[0].url === 'http://100.90.1.2:3003', 'davet adresleri: önce sanal ağlar, kopuk ve sanal makine ağı yok');
    ok(yerelMi('::ffff:127.0.0.1', 'localhost:3003') && yerelMi('::1', '[::1]:3003') && !yerelMi('100.90.1.2', 'localhost:3003') && !yerelMi('127.0.0.1', 'oyun.example.com') && !yerelMi('127.0.0.1', undefined),
        'tünelden gelen, adresi bu bilgisayar görünse de yerel sayılmaz');
}

// ---------------------------------------------------------------- sayfa ve oyun aynı kapıdan
const oyun = new OyunServer({ port: 4011, kayitlar: KAYIT, statik: KOK });
try {
    ok(dosyaYolu(KOK, '/') === join(KOK, 'cokus.html') && dosyaYolu(KOK, '/assets/a%20b.glb?v=1') === join(KOK, 'assets', 'a b.glb'), 'adres dosyaya çevrilir');
    ok(['/../package.json', '/%2e%2e/x', '/a%00b', '/%', '/..%5cx'].every(u => dosyaYolu(KOK, u) === null), 'klasörün dışına çıkılmaz');
    await oyun.start();
    const al = (yol: string, secim?: RequestInit) => fetch(`http://127.0.0.1:4011${yol}`, secim);
    const sayfa = await al('/');
    ok(sayfa.status === 200 && sayfa.headers.get('content-type') === 'text/html; charset=utf-8' && (await sayfa.text()).includes('ÇÖKÜŞ'), 'sayfa gelir');
    ok((await al('/yok.js')).status === 404 && (await al('/', { method: 'POST' })).status === 405, 'olmayan dosya 404, yazma isteği 405');
    const hos = await ilkMesaj({ t: 'ad', ad: 'Kapı' });
    ok(hos.t === 'hos' && Array.isArray(hos.davet) && hos.davet.every(d => d.url.endsWith(':4011')), 'oyun aynı kapıdan, davet adresleriyle');
} finally {
    oyun.stop();
}

// ---------------------------------------------------------------- keşif sunucu kapanınca da durur
{
    const dosya = join(KAYIT, 'kesif.json'), kur = () => new OyunServer({ port: 4013, kayitlar: KAYIT, galaksi: dosya });
    writeFileSync(join(KAYIT, 'k_şif.json'), JSON.stringify({ ...yeniKayit('Kâşif'), hikaye: adimNo('yagma') }));
    /** Girer, istenirse darbe atar, keşif listesini döner. */
    const gir = (srv: OyunServer, ad: string, tara: boolean) => new Promise<[string, string[]][]>((coz, hata) => {
        const ws = new WebSocket('ws://127.0.0.1:4013', { headers: { host: 'localhost' } }), l: [string, string[]][] = [];
        ws.on('open', () => ws.send(JSON.stringify({ t: 'ad', ad })));
        ws.on('message', (v, ikili) => {
            if (ikili) return;
            const m = JSON.parse(v.toString()) as SunucuMesaji;
            if (m.t === 'hos' && tara) { const p = srv.evren.pilotlar[m.id]; if (p) darbe(srv.evren, srv.evren.sistemler[p.oda], p); }
            if (m.t === 'kesif') l.push(...m.k);
        });
        ws.on('error', hata);
        setTimeout(() => { ws.close(); coz(l); }, 1500);
    });
    let s = kur();
    await s.start();
    ok((await gir(s, 'Kâşif', true)).some(([k, adlar]) => k === 'Sultanhanı' && adlar.join() === 'Kâşif'), 'tarayan keşfi görür');
    s.stop();
    s = kur(); await s.start();
    ok(JSON.stringify(await gir(s, 'Gezgin', false)) === '[["Sultanhanı",["Kâşif"]]]', 'sunucu kapanıp açılınca keşif durur, girişte gelir');
    s.stop();
    writeFileSync(dosya, '{bozuk');
    s = kur(); await s.start();
    ok((await gir(s, 'Kâşif', false)).length === 0, 'bozuk keşif dosyası sunucuyu düşürmez');
    s.stop();
}

// ---------------------------------------------------------------- takas: sunucu o an düşse de iki kayıt takas sonrasını gösterir
{
    const s = new OyunServer({ port: 4014, kayitlar: KAYIT }), oku = (ad: string) => JSON.parse(readFileSync(join(KAYIT, `${ad}.json`), 'utf8')) as { kredi: number };
    for (const ad of ['alan', 'veren']) writeFileSync(join(KAYIT, `${ad}.json`), JSON.stringify({ ...yeniKayit(ad), hikaye: adimNo('sonmus'), kredi: 1_000 }));
    await s.start();
    const bagla = (ad: string) => new Promise<{ yolla: (n: object) => void; paket: () => Extract<SunucuMesaji, { t: 'takas' }> | null; id: string }>((coz, hata) => {
        const ws = new WebSocket('ws://127.0.0.1:4014', { headers: { host: 'localhost' } });
        let son: Extract<SunucuMesaji, { t: 'takas' }> | null = null;
        ws.on('open', () => ws.send(JSON.stringify({ t: 'ad', ad })));
        ws.on('error', hata);
        ws.on('message', (v, ikili) => {
            if (ikili) return;
            const m = JSON.parse(v.toString()) as SunucuMesaji;
            if (m.t === 'takas') son = m;
            if (m.t === 'hos') coz({ yolla: n => ws.send(JSON.stringify({ t: 'n', n: { t: 'takas', ...n } })), paket: () => son, id: m.id });
        });
    });
    const bekle = (ms: number) => new Promise(r => setTimeout(r, ms)), a = await bagla('alan'), b = await bagla('veren');
    await bekle(300);
    a.yolla({ is: 'iste', id: b.id }); await bekle(100); b.yolla({ is: 'iste', id: a.id }); await bekle(200);
    ok(a.paket()?.k?.[0].ad === 'alan' && b.paket()?.k?.[0].ad === 'veren', 'takas penceresi iki tarafta açılır');
    b.yolla({ is: 'teklif', teklif: { parcalar: [], halkalar: [], maden: {}, kredi: 400 } }); await bekle(2_300);
    const surum = a.paket()!.surum;
    a.yolla({ is: 'onay', surum }); b.yolla({ is: 'onay', surum }); await bekle(150);
    ok(oku('alan').kredi === 1_400 && oku('veren').kredi === 600, 'takas biter bitmez iki kayıt da diskte');
    s.stop();
}

// ---------------------------------------------------------------- verilen Halka o an iki kayıtta da; tuhaf adlar ve yabancı sayfa
{
    const s = new OyunServer({ port: 4015, kayitlar: KAYIT }), oku = (ad: string) => (JSON.parse(readFileSync(join(KAYIT, `${ad}.json`), 'utf8')) as { halkalar: unknown[] }).halkalar.length;
    const cift = yeniKayit('cift');
    halkaEkle(cift, 'derin');
    writeFileSync(join(KAYIT, 'cift.json'), JSON.stringify({ ...cift, hikaye: adimNo('sonmus') })); writeFileSync(join(KAYIT, 'tek.json'), JSON.stringify({ ...yeniKayit('tek'), hikaye: adimNo('sonmus') }));
    await s.start();
    const ac = (origin?: string) => new WebSocket('ws://127.0.0.1:4015', { headers: { host: 'localhost:4015', ...(origin ? { origin } : {}) } });
    const bekle = (ms: number) => new Promise(r => setTimeout(r, ms));
    const gir = async (ad: string) => { const ws = ac(); await new Promise(r => ws.on('open', r)); ws.send(JSON.stringify({ t: 'ad', ad })); return ws; };
    const a = await gir('cift'); await gir('tek'); await bekle(300);
    a.send(JSON.stringify({ t: 'n', n: { t: 'halkaAktar', hedefId: 'tek', halkaId: cift.halkalar[1].id } })); await bekle(200);
    ok(oku('cift') === 1 && oku('tek') === 2, 'verilen Halka o an iki kayıtta da yazılı');

    const ham = ac(); await new Promise(r => ham.on('open', r));
    ham.send(JSON.stringify({ t: 'pilotlar', adlar: ['constructor', '__proto__', 'toString'] })); await bekle(150);
    ok((await ilkMesaj({ t: 'ad', ad: 'constructor' }, 'localhost', 4015)).t === 'hos' && (await ilkMesaj({ t: 'ad', ad: '__proto__' }, 'localhost', 4015)).t === 'hos', 'tuhaf adlar sunucuyu düşürmez');
    const kapandi = (ws: WebSocket) => new Promise<boolean>(r => { ws.on('close', () => r(true)); ws.on('error', () => r(true)); setTimeout(() => r(false), 600); });
    ok(await kapandi(ac('http://kotu.example')) && !await kapandi(ac('http://localhost:3000')), 'başka bir sitenin sayfası oyuna bağlanamaz');
    s.stop();
}

// ---------------------------------------------------------------- uzayda bulunan da hemen diske yazılır
{
    const s = new OyunServer({ port: 4016, kayitlar: KAYIT }), oku = () => JSON.parse(readFileSync(join(KAYIT, 'gezen.json'), 'utf8')) as { parcalar: unknown[] };
    writeFileSync(join(KAYIT, 'gezen.json'), JSON.stringify({ ...yeniKayit('gezen'), hikaye: adimNo('sonmus') }));
    await s.start();
    const bekle = (ms: number) => new Promise(r => setTimeout(r, ms)), once = oku().parcalar.length;
    const ws = new WebSocket('ws://127.0.0.1:4016', { headers: { host: 'localhost' } }), n = (x: object) => ws.send(JSON.stringify({ t: 'n', n: x }));
    await new Promise(r => ws.on('open', r));
    ws.send(JSON.stringify({ t: 'ad', ad: 'gezen' })); await bekle(300);
    n({ t: 'god', k: 'isinla', a: ['Sultanhanı/1'] }); await bekle(300);
    n({ t: 'god', k: 'parca', a: ['lazer', '1'] });
    const diskte = async (f: (k: { parcalar: unknown[] }) => boolean, ms: number) => { for (let t = 0; t < ms; t += 100) { if (f(oku())) return true; await bekle(100); } return false; };
    ok(await diskte(k => k.parcalar.length === once + 1, 2_000), 'uzayda bulunan parça iki saniyede diske yazılır');
    ws.close(); s.stop();
}

// ---------------------------------------------------------------- pilot anahtarı, GOD, mesaj sınırı (arkadaş sunucusu)
const arkadas = new OyunServer({ port: 4012, kayitlar: KAYIT, statik: KOK, god: false });
try {
    await arkadas.start();
    const A = 'a'.repeat(32), B = 'b'.repeat(32);
    /** Varsayılan ev sahibi adı dışarıdan gelendir. */
    const gir = async (ad: string, a: string | undefined, host = 'arkadas.test') => (await ilkMesaj({ t: 'ad', ad, a }, host, 4012)).t;
    const eski = join(KAYIT, 'eski.json'), oku = () => JSON.parse(readFileSync(eski, 'utf8'));
    ok(await gir('Ali', A) === 'hos' && await gir('Ali', B) === 'red' && await gir('Ali', A) === 'hos', 'pilota yalnız kendi anahtarı girer');
    ok(await gir('Yeni', undefined) === 'red' && await gir('Yeni', 'kısa') === 'red', 'dışarıdan anahtarsız girilmez');
    ok(await gir('Ali', B, 'localhost') === 'hos' && await gir('Ali', A) === 'hos', 'sunucunun sahibi her pilotu açar ama arkadaşınınkini kapmaz');
    writeFileSync(eski, JSON.stringify({ ...yeniKayit('Eski'), kredi: 777 }));
    ok(await gir('Eski', B) === 'red', 'anahtarsız eski pilota dışarıdan girilmez: arkadaş senin pilotunu kapamaz');
    ok(await gir('Eski', A, 'localhost') === 'hos' && await gir('Eski', A) === 'hos' && await gir('Eski', B) === 'red' && oku().kredi === 777, 'bu bilgisayardan giren sahiplenir, kayıt bozulmaz');

    const ws = new WebSocket('ws://127.0.0.1:4012', { headers: { host: 'arkadas.test' } }), benler: BenPaketi[] = [];
    ws.on('message', (v, ikili) => { if (ikili) return; const m = JSON.parse(v.toString()) as SunucuMesaji; if (m.t === 'ben') benler.push(m); });
    await new Promise(r => ws.on('open', r));
    ws.send(JSON.stringify({ t: 'ad', ad: 'Ali', a: A }));
    await new Promise(r => setTimeout(r, 300));
    ws.send(JSON.stringify({ t: 'n', n: { t: 'god', k: 'kredi', a: ['5000'] } }));
    ws.send(JSON.stringify({ t: 'n', n: { t: 'lazer', p: 'yok' } }));
    await new Promise(r => setTimeout(r, 300));
    ok(benler.length > 0 && benler.every(m => m.kayit.kredi === 0 && !('anahtar' in m.kayit)), 'arkadaş sunucusunda GOD işlemez, anahtar istemciye gitmez');
    ws.send('x'.repeat(20_000));
    ok(await new Promise(r => ws.on('close', r)) === 1009, 'dev mesaj bağlantıyı kapatır');
} finally {
    arkadas.stop();
    rmSync(KOK, { recursive: true, force: true });
    rmSync(KAYIT, { recursive: true, force: true });
}
{
    ok(girisIzni(null, 'a', false) && !girisIzni({ anahtar: 'b' }, 'a', false) && girisIzni({ anahtar: 'b' }, 'a', true), 'giriş kuralı');
    const s = new MesajSinir(); let g = 0;
    for (let i = 0; i < 1000; i++) if (s.izin(0)) g++;
    ok(g === 240 && s.izin(1000), 'taşan mesaj düşer, sonra yine kabul edilir');
}

console.log(`kapı kontrol tamam: ${sayac} denetim geçti`);
process.exit(0);
