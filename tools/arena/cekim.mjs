// Görünmez Chrome'da sayfayı açar, adımları çalıştırır, görüntü alır.
// node tools/arena/cekim.mjs <url> <cikti-klasoru> <adimlar.json | '[...]'>
// {dongu: n, dek: 'bitince true', adim: [...]} | {jsfare: '[x,y]'} | {solBas: '[x,y]'} | {solBirak: 1} | {jsSurukle: '[x1,y1,x2,y2]'} | {tusBas: 'KeyD'} | {tusBirak: 'KeyD'}
// Adım: {bekle: ms} | {js: 'ifade'} | {cek: 'ad'} | {tus: 'KeyW', sure: ms} | {fare: [x, y]} | {bas: [x, y]} | {surukle: [x1,y1,x2,y2]}
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
const WebSocket = createRequire(new URL('../../server/package.json', import.meta.url))('ws');

const [url, cikti, ham] = process.argv.slice(2), adimlar = JSON.parse(existsSync(ham) ? readFileSync(ham, 'utf8') : ham);
const [EN, BOY] = (process.env.BOYUT ?? '1600x900').split('x').map(Number);
const profil = mkdtempSync(join(tmpdir(), 'kopus-')), port = 9300 + Math.floor(Math.random() * 600);
const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const p = spawn(chrome, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profil}`, `--window-size=${EN},${BOY}`, '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', process.env.GPU === 'intel' ? '--force_low_power_gpu' : '--force_high_performance_gpu', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', 'about:blank'], { stdio: 'ignore' });
const bekle = ms => new Promise(r => setTimeout(r, ms));
mkdirSync(cikti, { recursive: true });
let kod = 0;
try {
    let hedef;
    for (let i = 0; i < 60 && !hedef; i++) { await bekle(150); try { hedef = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'); } catch { /* açılıyor */ } }
    const ws = new WebSocket(hedef.webSocketDebuggerUrl, { perMessageDeflate: false, maxPayload: 1 << 28 }), bek = new Map();
    let id = 0;
    await new Promise(r => ws.on('open', r));
    const cagir = (method, params = {}) => new Promise((r, j) => { const n = ++id; bek.set(n, m => (m.error ? j(new Error(m.error.message)) : r(m.result))); ws.send(JSON.stringify({ id: n, method, params })); });
    ws.on('message', d => {
        const m = JSON.parse(d);
        if (m.id) { bek.get(m.id)?.(m); bek.delete(m.id); return; }
        if (m.method === 'Runtime.exceptionThrown') { console.log('HATA', m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text); kod = 1; }
        if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) console.log(m.params.type, m.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 600));
    });
    await cagir('Runtime.enable'); await cagir('Page.enable');
    await cagir('Emulation.setDeviceMetricsOverride', { width: EN, height: BOY, deviceScaleFactor: 1, mobile: false });
    await cagir('Page.navigate', { url });
    const js = async s => { const r = await cagir('Runtime.evaluate', { expression: s, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
    const fare = (type, x, y, ek = {}) => cagir('Input.dispatchMouseEvent', { type, x, y, ...ek });
    const sol = { button: 'left', clickCount: 1 };
    const tus = (type, code) => { const key = { Space: ' ', ShiftLeft: 'Shift', Escape: 'Escape', Enter: 'Enter' }[code] ?? code.replace(/^(Key|Digit)/, '').toLowerCase(); return cagir('Input.dispatchKeyEvent', { type, code, key, windowsVirtualKeyCode: code.startsWith('Key') ? code.charCodeAt(3) : code.startsWith('Digit') ? code.charCodeAt(5) : code === 'Space' ? 32 : 0 }); };
    const basili = new Set();
    const yurut = async liste => { for (const a of liste) {
        if (a.dongu) { for (let i = 0; i < a.dongu; i++) { if (a.dek && await js(a.dek)) break; await yurut(a.adim); } continue; }
        if (a.jsfare) { const q = await js(a.jsfare); if (q) await fare('mouseMoved', q[0], q[1], basili.has('sol') ? { button: 'left', buttons: 1 } : {}); }
        if (a.solBas) { basili.add('sol'); await fare('mousePressed', ...(await js(a.solBas)), sol); }
        if (a.solBirak) { basili.delete('sol'); await fare('mouseReleased', 0, 0, sol); }
        if (a.jsSurukle) { const q = await js(a.jsSurukle); if (q) await yurut([{ surukle: q }]); }
        if (a.tusBas && !basili.has(a.tusBas)) { basili.add(a.tusBas); await tus('keyDown', a.tusBas); }
        if (a.tusBirak) { basili.delete(a.tusBirak); await tus('keyUp', a.tusBirak); }
        if (a.bekle) await bekle(a.bekle);
        if (a.dosyaYaz) writeFileSync(join(cikti, a.dosyaYaz), String(await js(a.deger)));
        if (a.dosyaBekle) { const d = join(cikti, a.dosyaBekle); for (let i = 0; i < 100 && !existsSync(d); i++) await bekle(100); await js(a.sonra.replace('$D', readFileSync(d, 'utf8'))); }
        if (a.js) { const v = await js(a.js); if (v !== undefined && v !== null) console.log(typeof v === 'string' ? v : JSON.stringify(v)); }
        if (a.fare) await fare('mouseMoved', ...a.fare);
        if (a.bas) { await fare('mouseMoved', ...a.bas); await fare('mousePressed', ...a.bas, sol); await bekle(40); await fare('mouseReleased', ...a.bas, sol); }
        if (a.surukle) { const [x1, y1, x2, y2] = a.surukle; await fare('mouseMoved', x1, y1); await fare('mousePressed', x1, y1, sol); for (let i = 1; i <= 8; i++) { await fare('mouseMoved', x1 + (x2 - x1) * i / 8, y1 + (y2 - y1) * i / 8, { button: 'left', buttons: 1 }); await bekle(25); } await fare('mouseReleased', x2, y2, sol); }
        if (a.tus) { await tus('keyDown', a.tus); await bekle(a.sure ?? 60); await tus('keyUp', a.tus); }
        if (a.kayit) {
            // Ekran kaydı: kareler gerçek zamanlarıyla birleştirilir (ffmpeg gerekir)
            const kare = [], d = join(cikti, `${a.kayit}_kare`);
            mkdirSync(d, { recursive: true });
            const al = m => { const q = JSON.parse(m); if (q.method !== 'Page.screencastFrame') return; kare.push({ t: q.params.metadata.timestamp, d: q.params.data }); void cagir('Page.screencastFrameAck', { sessionId: q.params.sessionId }); };
            ws.on('message', al);
            await cagir('Page.startScreencast', { format: 'jpeg', quality: 82, maxWidth: a.en ?? 1280, maxHeight: 900, everyNthFrame: a.atla ?? 2 });
            await bekle(a.sure);
            await cagir('Page.stopScreencast');
            ws.off('message', al);
            let l = '';
            kare.forEach((k, i) => { const f = `${String(i).padStart(5, '0')}.jpg`; writeFileSync(join(d, f), Buffer.from(k.d, 'base64')); l += `file '${f}'\nduration ${Math.max(0.005, (kare[i + 1]?.t ?? k.t + 0.03) - k.t).toFixed(4)}\n`; });
            writeFileSync(join(d, 'liste.txt'), l);
            console.log(`${kare.length} kare, ${(kare.at(-1).t - kare[0].t).toFixed(1)} sn`);
        }
        if (a.cek) { const r = await cagir('Page.captureScreenshot', { format: 'jpeg', quality: 88 }); writeFileSync(join(cikti, `${a.cek}.jpg`), Buffer.from(r.data, 'base64')); }
    } };
    await yurut(adimlar);
    ws.close();
} catch (e) { console.log('ARAÇ HATASI', e.message); kod = 1; }
p.kill();
await bekle(400);
try { rmSync(profil, { recursive: true, force: true }); } catch { /* Windows kilidi: geçici klasörde kalır */ }
process.exit(kod);
