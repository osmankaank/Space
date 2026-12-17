// ÇÖKÜŞ sunucusu: ws://localhost:3003 (OYUN_PORT ortam değişkeniyle değişir).
// `arkadas` argümanıyla derlenmiş oyunu da aynı kapıdan verir ve davet adreslerini yazar (npm run arkadas).

import { exec } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { OYUN_PORT } from '../../shared/oyun/ag.js';
import { OyunServer } from './OyunServer.js';

const arkadas = process.argv.includes('arkadas');
const oyun = new OyunServer({
    port: parseInt(process.env.OYUN_PORT || String(OYUN_PORT), 10),
    ...(arkadas ? { statik: fileURLToPath(new URL('../../dist', import.meta.url)), god: false } : {}),
});
oyun.start().then(() => {
    if (!arkadas) return;
    const l = oyun.davet();
    console.log(l.length ? '  Arkadaşına şu adreslerden birini yolla:' : '  Bu bilgisayar bir ağa bağlı değil: arkadaşın gelemez.');
    for (const d of l) console.log(`    ${d.url}   (${d.ad})`);
    console.log('');
    if (process.env.COKUS_AC) exec(`start http://localhost:${process.env.OYUN_PORT || OYUN_PORT}`);   // start-game.bat: sayfa hazır olunca açılır
});

const kapat = () => {
    console.log('\n[Sunucu] Kapanıyor...');
    oyun.stop();
    process.exit(0);
};

process.on('SIGINT', kapat);
process.on('SIGTERM', kapat);
