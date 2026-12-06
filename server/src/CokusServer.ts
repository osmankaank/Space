// ================================================
// ÇÖKÜŞ — Faz 0 Sunucusu (otoriteli, niyet tabanlı)
// GDD §16.5: istemci niyet gönderir, sunucu sim'i 20 Hz koşturur.
// ================================================

import { WebSocketServer, WebSocket } from 'ws';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { addFighter, applyIntent, createWorld, removeFighter, step } from '../../shared/sim/world.js';
import { kayitDuzelt, type KovanKaydi } from '../../shared/sim/meta.js';
import type { Intent, StarType, World } from '../../shared/sim/types.js';

const TICK_HZ = 20;
const DT = 1 / TICK_HZ;

interface Crew { id: string; name: string; ws: WebSocket; alive: boolean; }

/** Kopan soket her zaman 'close' vermiyor; ping'e yanıt vermeyen düşürülür,
 *  yoksa hayalet mürettebat bir postu ömür boyu tutar. */
const PING_ARALIGI = 10_000;

/** Kovan'ın kalıcı kaydı (GDD §16.6: Faz 2'de mürettebat başına bir JSON). */
const KAYIT = fileURLToPath(new URL('../../data/crews/kovan.json', import.meta.url));

function kayitOku(): KovanKaydi {
    try {
        return kayitDuzelt(JSON.parse(readFileSync(KAYIT, 'utf8')));
    } catch {
        return kayitDuzelt(null);   // ilk açılış ya da bozuk dosya: yeni Kovan
    }
}

export class CokusServer {
    private wss: WebSocketServer | null = null;
    private crew = new Map<string, Crew>();
    private world: World = createWorld(undefined, undefined, kayitOku());
    /** Son yazılan kayıt — yalnızca değişince diske gider. */
    private sonKayit = JSON.stringify(this.world.meta);
    private timer: ReturnType<typeof setInterval> | null = null;
    private ping: ReturnType<typeof setInterval> | null = null;
    private ids = 0;

    constructor(private port = 3002) {}

    start(): void {
        this.wss = new WebSocketServer({ port: this.port });

        this.wss.on('error', (e: NodeJS.ErrnoException) => {
            console.error(e.code === 'EADDRINUSE'
                ? `[Çöküş] Port ${this.port} dolu — başka bir sunucu zaten çalışıyor. Onu kapatın.`
                : `[Çöküş] Sunucu hatası: ${e.message}`);
        });

        this.wss.on('connection', (ws) => {
            const id = `f${++this.ids}`;
            const name = `Pilot-${this.ids}`;
            this.crew.set(id, { id, name, ws, alive: true });
            ws.on('pong', () => { const c = this.crew.get(id); if (c) c.alive = true; });
            addFighter(this.world, id, name);

            ws.send(JSON.stringify({ t: 'welcome', id, name }));
            console.log(`[Çöküş] + ${name} (${this.crew.size} mürettebat)`);

            ws.on('message', (data) => {
                let msg: any;
                try { msg = JSON.parse(data.toString()); } catch { return; }

                if (msg.t === 'intent') {
                    applyIntent(this.world, id, msg.i as Intent);
                } else if (msg.t === 'name' && typeof msg.name === 'string') {
                    const clean = msg.name.trim().slice(0, 16) || name;
                    const c = this.crew.get(id);
                    if (c) c.name = clean;
                    const f = this.world.fighters[id];
                    if (f) f.name = clean;
                } else if (msg.t === 'restart') {
                    this.reset(msg.yildiz);
                }
            });

            ws.on('close', () => {
                removeFighter(this.world, id);
                this.crew.delete(id);
                console.log(`[Çöküş] - ${name} (${this.crew.size} mürettebat)`);
                if (this.crew.size === 0) this.reset();
            });

            ws.on('error', (e) => console.error(`[Çöküş] ${name}:`, e.message));
        });

        this.timer = setInterval(() => this.tick(), 1000 / TICK_HZ);

        this.ping = setInterval(() => {
            for (const c of this.crew.values()) {
                if (!c.alive) { console.log(`[Çöküş] ! ${c.name} yanıt vermiyor`); c.ws.terminate(); continue; }
                c.alive = false;
                c.ws.ping();
            }
        }, PING_ARALIGI);

        console.log(`\n  ◈ ÇÖKÜŞ — FAZ 0 ◈`);
        console.log(`  ws://localhost:${this.port}  (${TICK_HZ} Hz otoriteli sim)\n`);
    }

    /**
     * Kayıt değiştiyse diske yaz. Önce geçici dosya, sonra yeniden adlandırma:
     * yazarken çökerse eski kayıt sağlam kalır — haftaların emeği tek dosya.
     */
    private kaydet(): void {
        const m = JSON.stringify(this.world.meta);
        if (m === this.sonKayit) return;
        try {
            mkdirSync(dirname(KAYIT), { recursive: true });
            writeFileSync(KAYIT + '.tmp', m);
            renameSync(KAYIT + '.tmp', KAYIT);
            this.sonKayit = m;
        } catch (e) {
            // Bir sonraki tick yeniden dener; oyun durmaz.
            console.error('[Çöküş] Kayıt yazılamadı:', (e as Error).message);
        }
    }

    stop(): void {
        if (this.timer) clearInterval(this.timer);
        if (this.ping) clearInterval(this.ping);
        this.timer = null;
        this.ping = null;
        this.wss?.close();
    }

    /** Yeni sefer: dünya sıfırlanır, bağlı herkes yeniden avcı olur. */
    private reset(yildiz?: StarType): void {
        // Her sefer yeni tohum: sistem prosedürel (§13.1). `yildiz` yalnızca
        // test panelinden geliyor — merkezdeki yıldızı zorla seçmek için.
        const tohum = (Math.random() * 0xffffffff) >>> 0;
        // Kalıcı kayıt seferler arasında taşınır; yeni dünya hangarda doğar.
        this.world = createWorld(tohum, yildiz, this.world.meta);
        for (const c of this.crew.values()) addFighter(this.world, c.id, c.name);
        console.log(`[Çöküş] Yeni sefer — tohum ${tohum}, ${this.world.beds.length} yatak: `
            + this.world.beds.map(b => b.name).join(', '));
    }

    private tick(): void {
        step(this.world, DT);
        this.kaydet();

        // ponytail: tam anlık görüntü, delta yok. ~6 oyuncuda paket 2-3 KB —
        // 20 Hz'de sorun değil. Delta/binary, paket 8 KB'ı geçince (Faz 1, rakip
        // mürettebatlarla) gelir.
        const payload = JSON.stringify({ t: 'snap', w: this.world });
        for (const c of this.crew.values()) {
            if (c.ws.readyState === WebSocket.OPEN) c.ws.send(payload);
        }
    }
}
