// Oyunu açar (sunucu.bat ve oyun.bat bunu çağırır):
//   node tools/ac.mjs sunucu : derler, sunucuyu ve Cloudflare tünelini açar, arkadaş adresini panoya koyar. GOD kapalı.
//   node tools/ac.mjs oyun   : sunucu açıksa yalnız sayfayı açar; değilse tek kişilik başlatır. GOD açık, tünel yok.
import { exec, spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const KOK = fileURLToPath(new URL('..', import.meta.url)), PORT = process.env.OYUN_PORT || '3003', SAYFA = `http://localhost:${PORT}/`;
const sunucu = process.argv[2] === 'sunucu';
const durum = () => fetch(SAYFA).then(r => r.status, () => 0);   // 0 kapalı, 200 oyun, başkası sayfasız geliştirme sunucusu
const sayfaAc = () => { if (!process.env.SAYFA_ACMA) exec(`start "" ${SAYFA}`); };
const bitir = (m) => { console.log(`\n  ${m}\n`); process.exit(1); };

const d = await durum();
if (d === 200 && !sunucu) { sayfaAc(); process.exit(0); }
if (d) bitir(`${PORT} kapısı dolu: oyun başka bir pencerede açık. Önce o pencereyi kapat.`);

for (const k of ['.', 'server']) if (!existsSync(`${KOK}/${k}/node_modules`)) spawnSync('npm install', { cwd: `${KOK}/${k}`, stdio: 'inherit', shell: true });
if (spawnSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--logLevel', 'warn'], { cwd: KOK, stdio: 'inherit' }).status) bitir('Oyun derlenemedi, hata yukarıda.');

const oyun = spawn(process.execPath, ['node_modules/tsx/dist/cli.mjs', 'src/index.ts', sunucu ? 'arkadas' : 'yerel'], { cwd: `${KOK}/server`, stdio: 'inherit' });
let tunel;
oyun.on('exit', kod => { tunel?.kill(); process.exit(kod ?? 0); });
process.on('SIGINT', () => {});   // sunucu kaydedip kapanır, biz onun ardından çıkarız
while (await durum() !== 200) await new Promise(r => setTimeout(r, 300));

if (!sunucu) {
    console.log('  Oyun açık. Kapatmak için bu pencereyi kapat.\n');
    sayfaAc();
} else {
    let metin = '', yazildi = false;
    tunel = spawn('cloudflared', ['tunnel', '--no-autoupdate', '--url', SAYFA], { stdio: ['ignore', 'ignore', 'pipe'] });
    tunel.on('error', () => console.log('  cloudflared bulunamadı: arkadaşların yalnız aynı ağdan, yukarıdaki adresle gelebilir.\n'));
    tunel.on('exit', () => console.log('  Cloudflare bağlantısı kapandı. Yeni adres için bu pencereyi kapatıp yeniden aç.\n'));
    tunel.stderr.on('data', b => {
        if (yazildi) return;
        metin += b;
        const adres = /https:\/\/[a-z0-9-]+\.trycloudflare\.com/.exec(metin)?.[0];
        if (!adres || !metin.includes('Registered tunnel connection')) return;
        yazildi = true;
        spawnSync('clip', { input: adres, shell: true });
        console.log(`\n  ==============================================================\n   ARKADAŞLARINA YOLLA (panoya kopyalandı, yapıştırman yeter):\n\n   ${adres}\n  ==============================================================\n\n   Sen kendi bilgisayarında: ${SAYFA}\n   Bu pencere açık kaldıkça çalışır. Adres her açılışta değişir.\n`);
    });
}
