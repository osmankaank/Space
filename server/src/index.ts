// ================================================
// Sunucu Giriş Noktası
//   :3001 Orbital Command relay (eski oyun)
//   :3002 ÇÖKÜŞ Faz 0 otoriteli sim (Çöküş modu, uyuyor)
//   :3003 ÇÖKÜŞ yeni mod (YENIDEN_TASARIM)
// ================================================

import { OrbitalServer } from './OrbitalServer.js';
import { CokusServer } from './CokusServer.js';
import { OyunServer } from './OyunServer.js';

const orbital = new OrbitalServer(parseInt(process.env.PORT || '3001', 10));
const cokus = new CokusServer(parseInt(process.env.COKUS_PORT || '3002', 10));
const oyun = new OyunServer(parseInt(process.env.OYUN_PORT || '3003', 10));

orbital.start();
cokus.start();
oyun.start();

const shutdown = () => {
    console.log('\n[Server] Shutting down...');
    orbital.stop();
    cokus.stop();
    oyun.stop();
    process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
