// ================================================
// Orbital Command — Server Entry Point
// ================================================

import { OrbitalServer } from './OrbitalServer.js';

const PORT = parseInt(process.env.PORT || '3001', 10);
const server = new OrbitalServer(PORT);

server.start();

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n[Server] Shutting down...');
    server.stop();
    process.exit(0);
});

process.on('SIGTERM', () => {
    server.stop();
    process.exit(0);
});
