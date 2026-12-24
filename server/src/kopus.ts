// KOPUŞ sunucusu: derlenmiş sayfayı verir ve iki oyuncunun iletilerini birbirine aktarır. Oyunun hesabını bilmez.
// npm run kopus (kök klasörde). Kapı: KOPUS_PORT, yoksa 3010.

import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { exec } from 'node:child_process';
import { WebSocketServer, type WebSocket } from 'ws';
import { adresler } from './adres.js';

const PORT = Number(process.env.KOPUS_PORT ?? 3010), KOK = fileURLToPath(new URL('../../dist-kopus', import.meta.url));
const TUR: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.ogg': 'audio/ogg', '.json': 'application/json' };

const http = createServer((q, y) => {
    // Sayfa localhost'tan açıldıysa kopyalanan bağlantı arkadaşta açılmaz: ağdaki adres buradan alınır
    if (q.url === '/adres') { y.writeHead(200, { 'content-type': TUR['.json'], 'cache-control': 'no-store' }).end(JSON.stringify(adresler(networkInterfaces(), PORT).map(d => d.url))); return; }
    const yol = decodeURIComponent((q.url ?? '/').split('?')[0]), d = normalize(join(KOK, yol === '/' ? 'arena.html' : yol));
    if (!d.startsWith(KOK + sep) || !existsSync(d) || !statSync(d).isFile()) { y.writeHead(404).end('Bulunamadı'); return; }
    y.writeHead(200, { 'content-type': TUR[extname(d)] ?? 'application/octet-stream', 'cache-control': yol.includes('/assets/') ? 'max-age=86400' : 'no-cache' });
    createReadStream(d).pipe(y);
});

interface Oda { uye: (WebSocket | null)[]; t: number }
const odalar = new Map<string, Oda>();
const HARF = 'ABCDEFGHJKLMNPRSTUVYZ23456789';
const kod = (): string => { for (;;) { const k = Array.from({ length: 4 }, () => HARF[Math.floor(Math.random() * HARF.length)]).join(''); if (!odalar.has(k)) return k; } };
/** Deneme için yapay gecikme (ms). */
const GECIKME = Number(process.env.KOPUS_GECIKME ?? 0);
const yolla = (s: WebSocket | null | undefined, m: unknown): void => {
    const v = typeof m === 'string' ? m : JSON.stringify(m), at = (): void => { if (s?.readyState === 1) s.send(v); };
    if (GECIKME) setTimeout(at, GECIKME); else at();
};

const wss = new WebSocketServer({ server: http, path: '/oda', maxPayload: 1 << 20 });
wss.on('connection', s => {
    let oda: Oda | null = null, ad = '', yer = -1, son = Date.now(), say = 0;
    s.on('message', (ham, ikili) => {
        if (ikili) return;
        const m = String(ham);
        if (Date.now() - son > 1000) { son = Date.now(); say = 0; }
        if (++say > 400) return;   // saniyede 400 iletiden fazlası oyun değildir
        if (oda) { yolla(oda.uye[1 - yer], m); oda.t = Date.now(); return; }
        let q: { t?: string; kod?: string };
        try { q = JSON.parse(m); } catch { return; }
        if (q.t === 'kur') { ad = kod(); oda = { uye: [s, null], t: Date.now() }; yer = 0; odalar.set(ad, oda); yolla(s, { t: 'oda', kod: ad, yer }); }
        else if (q.t === 'gir') {
            const o = odalar.get(String(q.kod ?? '').toUpperCase());
            if (!o || o.uye[1]) { yolla(s, { t: 'yok', neden: o ? 'dolu' : 'yok' }); return; }
            ad = String(q.kod).toUpperCase(); oda = o; yer = 1; o.uye[1] = s;
            yolla(s, { t: 'oda', kod: ad, yer }); yolla(o.uye[0], { t: 'geldi' });
        }
    });
    s.on('close', () => { if (!oda) return; yolla(oda.uye[1 - yer], { t: 'gitti' }); odalar.delete(ad); });
    s.on('error', () => s.close());
});
setInterval(() => { for (const [k, o] of odalar) if (Date.now() - o.t > 30 * 60_000) { for (const u of o.uye) u?.close(); odalar.delete(k); } }, 60_000).unref();

// Hatayı ws de yayar: ikisi aynı yere bağlanır
const kapiHatasi = (h: NodeJS.ErrnoException): void => {
    if (h.code !== 'EADDRINUSE') throw h;
    console.log(`\n  KOPUŞ zaten açık (kapı ${PORT}). Öbür pencereyi kapatma: http://localhost:${PORT}\n`);
    if (process.env.KOPUS_AC) exec(`start http://localhost:${PORT}`);
    setTimeout(() => process.exit(0), 500);
};
let soylendi = false;
for (const q of [http, wss]) q.on('error', h => { if (!soylendi) { soylendi = true; kapiHatasi(h); } });
http.listen(PORT, () => {
    console.log(`\n  KOPUŞ açık: http://localhost:${PORT}\n`);
    for (const a of adresler(networkInterfaces(), PORT)) console.log(`  Arkadaşın için (${a.ad}): ${a.url}`);
    console.log('');
    if (process.env.KOPUS_AC) exec(`start http://localhost:${PORT}`);
});
