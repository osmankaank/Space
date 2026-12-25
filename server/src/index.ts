// ÇÖKÜŞ sunucusu: ws://localhost:3003 (OYUN_PORT ortam değişkeniyle değişir).
// Derlenmiş oyunu da aynı kapıdan verir: `arkadas` (GOD kapalı, davet adreslerini yazar), `yerel` (tek kişilik). tools/ac.mjs çağırır.

import { fileURLToPath } from 'node:url';
import { OYUN_PORT } from '../../shared/oyun/ag.js';
import { OyunServer } from './OyunServer.js';

const arkadas = process.argv.includes('arkadas');
const oyun = new OyunServer({
    port: parseInt(process.env.OYUN_PORT || String(OYUN_PORT), 10),
    ...(arkadas || process.argv.includes('yerel') ? { statik: fileURLToPath(new URL('../../dist', import.meta.url)) } : {}),
    ...(arkadas ? { god: false } : {}),
});
oyun.start().then(() => {
    if (!arkadas) return;
    const l = oyun.davet();
    console.log(l.length ? '  Arkadaşına şu adreslerden birini yolla:' : '  Bu bilgisayar bir ağa bağlı değil: arkadaşın gelemez.');
    for (const d of l) console.log(`    ${d.url}   (${d.ad})`);
    console.log('');
});

const kapat = () => {
    console.log('\n[Sunucu] Kapanıyor...');
    oyun.stop();
    process.exit(0);
};

process.on('SIGINT', kapat);
process.on('SIGTERM', kapat);
process.on('SIGHUP', kapat);   // Windows'ta pencere kapatılınca
