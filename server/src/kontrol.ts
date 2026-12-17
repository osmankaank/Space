// Arkadaş kapısının kendi kendine denetimi: sayfa, davet adresleri, bağlantı. Gerçek sunucu geçici klasörlerle açılır.
//   cd server && npx tsx src/kontrol.ts

import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { WebSocket } from 'ws';
import type { SunucuMesaji } from '../../shared/oyun/ag.js';
import { adresler, yerelMi } from './adres.js';
import { OyunServer } from './OyunServer.js';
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
    rmSync(KOK, { recursive: true, force: true });
    rmSync(KAYIT, { recursive: true, force: true });
}

console.log(`kapı kontrol tamam: ${sayac} denetim geçti`);
process.exit(0);
