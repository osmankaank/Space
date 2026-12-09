// ÇÖKÜŞ sunucusu: ws://localhost:3003 (OYUN_PORT ortam değişkeniyle değişir).

import { OYUN_PORT } from '../../shared/oyun/ag.js';
import { OyunServer } from './OyunServer.js';

const oyun = new OyunServer(parseInt(process.env.OYUN_PORT || String(OYUN_PORT), 10));
oyun.start();

const kapat = () => {
    console.log('\n[Sunucu] Kapanıyor...');
    oyun.stop();
    process.exit(0);
};

process.on('SIGINT', kapat);
process.on('SIGTERM', kapat);
