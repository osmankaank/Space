// ================================================
// Sunucu Giriş Noktası
//   :3001 Orbital Command relay (eski oyun)
//   :3002 ÇÖKÜŞ Faz 0 otoriteli sim
// ================================================

import { OrbitalServer } from './OrbitalServer.js';
import { CokusServer } from './CokusServer.js';

const orbital = new OrbitalServer(parseInt(process.env.PORT || '3001', 10));
const cokus = new CokusServer(parseInt(process.env.COKUS_PORT || '3002', 10));

orbital.start();
cokus.start();

const shutdown = () => {
    console.log('\n[Server] Shutting down...');
    orbital.stop();
    cokus.stop();
    process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
