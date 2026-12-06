// ================================================
// ÇÖKÜŞ — yeni mod sunucusu (docs/YENIDEN_TASARIM.md)
// :3003, 20 Hz. İstemci niyet gönderir; sunucu seferi koşturur.
// Kayıtlar oyuncu başına data/oyun/<ad>.json. Seferdeyken diske yazılmaz:
// sunucu çökerse sefer kaybolur, sefer başındaki kayıt sağlam kalır (§2).
// ================================================

import { WebSocketServer, WebSocket } from 'ws';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { D } from '../../shared/oyun/denge.js';
import { kayitDuzelt, type Kayit } from '../../shared/oyun/kayit.js';
import { ayril, katil, niyet, seferAdim, seferKur, type Katilimci } from '../../shared/oyun/sefer.js';
import {
    LISTE_ARALIK, SURU_ARALIK, benPaketi, durumKisisel, durumOrtak, suruKodla,
    type IstemciMesaji, type SunucuMesaji,
} from '../../shared/oyun/ag.js';

const DT = 1 / D.TICK_HZ;
const PING_ARALIGI = 10_000;
/** Yavaş istemci: tampon bunu aşarsa o tick ona paket atlanır. */
const TAMPON_SINIRI = 1 << 20;
const KLASOR = fileURLToPath(new URL('../../data/oyun/', import.meta.url));

interface Baglanti {
    id: string | null;
    ws: WebSocket;
    alive: boolean;
    haritaSurum: number;
    sistemNo: number;
}

/** Ad → oyuncu kimliği ve dosya adı. Türkçe harfler kalır, gerisi '_'. */
export function kimlik(ad: string): string {
    return ad.trim().toLocaleLowerCase('tr').replace(/[^a-z0-9çğıöşü_-]/g, '_').slice(0, 16) || 'pilot';
}

export class OyunServer {
    private wss: WebSocketServer | null = null;
    private baglantilar = new Set<Baglanti>();
    /** Kimlik → etkin bağlantı (aynı adla ikinci sekme eskisini düşürür). */
    private aktif = new Map<string, Baglanti>();
    private sefer = seferKur(Date.now() >>> 0, process.env.OYUN_GOD !== '0');
    /** Son yazılan kayıt (JSON): geri bağlanan, disk yazımını beklemeden bunu okur. */
    private yazilan = new Map<string, string>();
    private tickNo = 0;
    private timer: ReturnType<typeof setInterval> | null = null;
    private ping: ReturnType<typeof setInterval> | null = null;

    constructor(private port = 3003) {}

    start(): void {
        this.wss = new WebSocketServer({ port: this.port });
        this.wss.on('error', (e: NodeJS.ErrnoException) => {
            console.error(e.code === 'EADDRINUSE'
                ? `[Oyun] Port ${this.port} dolu — başka bir sunucu çalışıyor. Onu kapatın.`
                : `[Oyun] Sunucu hatası: ${e.message}`);
        });
        this.wss.on('connection', (ws) => this.baglan(ws));
        this.timer = setInterval(() => this.tick(), 1000 / D.TICK_HZ);
        this.ping = setInterval(() => {
            for (const b of this.baglantilar) {
                if (!b.alive) { b.ws.terminate(); continue; }
                b.alive = false;
                b.ws.ping();
            }
        }, PING_ARALIGI);
        console.log(`\n  ◈ ÇÖKÜŞ — yeni mod ◈`);
        console.log(`  ws://localhost:${this.port}  (${D.TICK_HZ} Hz, kayıtlar ${KLASOR})\n`);
    }

    stop(): void {
        if (this.timer) clearInterval(this.timer);
        if (this.ping) clearInterval(this.ping);
        this.timer = this.ping = null;
        for (const k of Object.values(this.sefer.katilimcilar)) if (k.kaydet && !k.yedekKayit) this.kaydet(k);
        this.wss?.close();
    }

    // ---------------------------------------------------------------- bağlantı

    private baglan(ws: WebSocket): void {
        ws.binaryType = 'nodebuffer';
        const b: Baglanti = { id: null, ws, alive: true, haritaSurum: -1, sistemNo: -1 };
        this.baglantilar.add(b);
        ws.on('pong', () => { b.alive = true; });
        ws.on('message', (veri, ikili) => {
            if (ikili) return;
            let m: IstemciMesaji;
            try { m = JSON.parse(veri.toString()); } catch { return; }
            if (!m || typeof m !== 'object') return;
            if (m.t === 'ad' && typeof m.ad === 'string' && !b.id) this.giris(b, m.ad);
            else if (m.t === 'n' && b.id) niyet(this.sefer, b.id, m.n);
            else if (m.t === 'ping' && typeof m.c === 'number') this.gonder(b, { t: 'pong', c: m.c });
        });
        ws.on('close', () => {
            this.baglantilar.delete(b);
            if (!b.id || this.aktif.get(b.id) !== b) return;
            this.aktif.delete(b.id);
            ayril(this.sefer, b.id);
            this.cikanlariYaz();
            console.log(`[Oyun] - ${b.id} (${this.aktif.size} çevrimiçi)`);
        });
        ws.on('error', (e) => console.error('[Oyun] soket:', e.message));
    }

    private giris(b: Baglanti, hamAd: string): void {
        const ad = hamAd.trim().slice(0, 16) || 'Pilot';
        const id = kimlik(ad);
        const eski = this.aktif.get(id);
        if (eski) {
            // Aynı ad başka sekmede: eskisi düşer (sayfayı yenileyen de buraya düşer).
            this.gonder(eski, { t: 'red', neden: 'Bu adla başka bir yerden girildi.' });
            this.aktif.delete(id);
            eski.ws.close();
        }
        b.id = id;
        this.aktif.set(id, b);
        const k = this.sefer.katilimcilar[id] ?? null;
        katil(this.sefer, id, ad, k ? k.kayit : this.kayitOku(id, ad));
        this.gonder(b, { t: 'hos', id, ad, god: this.sefer.god });
        console.log(`[Oyun] + ${ad} (${this.aktif.size} çevrimiçi)`);
    }

    private gonder(b: Baglanti, m: SunucuMesaji | string | Uint8Array): void {
        if (b.ws.readyState !== WebSocket.OPEN) return;
        b.ws.send(typeof m === 'string' || m instanceof Uint8Array ? m : JSON.stringify(m));
    }

    // ---------------------------------------------------------------- kayıt

    private dosya = (id: string) => join(KLASOR, `${id}.json`);

    private kayitOku(id: string, ad: string): Kayit {
        try {
            return kayitDuzelt(JSON.parse(this.yazilan.get(id) ?? readFileSync(this.dosya(id), 'utf8')), ad);
        } catch {
            return kayitDuzelt(null, ad);   // ilk giriş ya da bozuk dosya: yeni gemi
        }
    }

    /** Önce geçici dosya, sonra yeniden adlandırma: yazarken çökerse eski kayıt sağlam kalır. */
    private kaydet(k: Katilimci): void {
        const j = JSON.stringify(k.kayit);
        k.kaydet = false;
        if (this.yazilan.get(k.id) === j) return;
        try {
            mkdirSync(KLASOR, { recursive: true });
            const d = this.dosya(k.id);
            writeFileSync(d + '.tmp', j);
            renameSync(d + '.tmp', d);
            this.yazilan.set(k.id, j);
        } catch (e) {
            k.kaydet = true;   // sonra yeniden dener
            console.error('[Oyun] Kayıt yazılamadı:', (e as Error).message);
        }
    }

    private cikanlariYaz(): void {
        for (const k of this.sefer.cikanlar) if (k.kaydet) this.kaydet(k);
        this.sefer.cikanlar.length = 0;
    }

    // ---------------------------------------------------------------- tick

    private tick(): void {
        const s = this.sefer;
        const onceki = s.durum;
        seferAdim(s, DT);
        this.tickNo++;
        if (s.durum !== onceki) console.log(`[Oyun] sefer: ${onceki} → ${s.durum}${s.dugum ? ` (${s.dugum})` : ''}`);

        this.cikanlariYaz();
        if (this.tickNo % D.TICK_HZ === 0) {
            for (const k of Object.values(s.katilimcilar)) if (k.kaydet && !k.yedekKayit) this.kaydet(k);
        }
        if (!this.aktif.size) { s.dunya.olaylar.length = 0; return; }

        const w = s.dunya;
        const yeniSistem = [...this.aktif.values()].some(b => b.sistemNo !== s.sistemNo);
        const ortak = durumOrtak(s, yeniSistem || this.tickNo % LISTE_ARALIK === 0);
        // Radar ortak (§4): küçük düşman karesi bir kez kodlanır, herkese aynısı gider.
        const suru = this.tickNo % SURU_ARALIK === 0 ? suruKodla(w) : null;
        for (const [id, b] of this.aktif) {
            if (b.ws.bufferedAmount > TAMPON_SINIRI) continue;
            const k = s.katilimcilar[id];
            if (!k) continue;
            if (k.degisti) { this.gonder(b, benPaketi(k)); k.degisti = false; }
            if (b.haritaSurum !== s.haritaSurum) {
                this.gonder(b, { t: 'h', harita: s.harita, surum: s.haritaSurum });
                b.haritaSurum = s.haritaSurum;
            }
            this.gonder(b, durumKisisel(ortak, w, id));
            b.sistemNo = s.sistemNo;
            if (suru && w.gemiler[id]) this.gonder(b, suru);
        }
        w.olaylar.length = 0;   // gönderildi (adim silmez: niyetlerin olayları da gitsin)
    }
}
