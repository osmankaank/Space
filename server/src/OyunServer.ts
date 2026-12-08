// ================================================
// ÇÖKÜŞ — yeni mod sunucusu (docs/YENIDEN_TASARIM.md)
// :3003, 20 Hz. İstemci niyet gönderir; sunucu evreni koşturur (G2, §17): her
// dolu sistem ayrı bir dünya, oyuncu yalnızca kendi yerinin paketini alır.
// Kayıtlar oyuncu başına data/oyun/<ad>.json. Handan ayrılınca diske yazılmaz:
// sunucu çökerse yoldaki kazanç kaybolur, son yanaşılan handaki kayıt sağlam kalır.
// ================================================

import { WebSocketServer, WebSocket } from 'ws';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { D } from '../../shared/oyun/denge.js';
import { kayitDuzelt, type Kayit } from '../../shared/oyun/kayit.js';
import type { Katilimci } from '../../shared/oyun/sefer.js';
import { cikis, evrenAdim, evrenKur, evrenNiyet, galaksiDurumu, giris, pilotListesi, type Pilot } from '../../shared/oyun/evren.js';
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
    private evren = evrenKur(Date.now() >>> 0, process.env.OYUN_GOD !== '0');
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
        for (const k of Object.values(this.evren.pilotlar)) if (k.kaydet && !k.yedekKayit) this.kaydet(k);
        this.wss?.close();
    }

    // ---------------------------------------------------------------- bağlantı

    private baglan(ws: WebSocket): void {
        ws.binaryType = 'nodebuffer';
        const b: Baglanti = { id: null, ws, alive: true, sistemNo: -1 };
        this.baglantilar.add(b);
        ws.on('pong', () => { b.alive = true; });
        ws.on('message', (veri, ikili) => {
            if (ikili) return;
            let m: IstemciMesaji;
            try { m = JSON.parse(veri.toString()); } catch { return; }
            if (!m || typeof m !== 'object') return;
            if (m.t === 'ad' && typeof m.ad === 'string' && !b.id) this.giris(b, m.ad);
            else if (m.t === 'n' && b.id) evrenNiyet(this.evren, b.id, m.n);
            else if (m.t === 'ping' && typeof m.c === 'number') this.gonder(b, { t: 'pong', c: m.c });
        });
        ws.on('close', () => {
            this.baglantilar.delete(b);
            if (!b.id || this.aktif.get(b.id) !== b) return;
            this.aktif.delete(b.id);
            cikis(this.evren, b.id);
            this.cikanlariYaz();
            console.log(`[Oyun] - ${b.id} (${this.aktif.size} çevrimiçi)`);
        });
        ws.on('error', (e) => console.error('[Oyun] soket:', e.message));
    }

    private giris(b: Baglanti, hamAd: string): void {
        // Ad başka oyunculara HTML içinde gösterilir: işaret karakterleri atılır.
        const ad = hamAd.replace(/[<>&"'`]/g, '').trim().slice(0, 16) || 'Pilot';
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
        const p = giris(this.evren, id, ad, () => this.kayitOku(id, ad));
        this.gonder(b, { t: 'hos', id, ad, god: this.evren.god });
        console.log(`[Oyun]   ${ad}: ${p.yer}${p.yedekKayit ? ' (riskte)' : ''}`);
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
        for (const k of this.evren.cikanlar) if (k.kaydet) this.kaydet(k);
        this.evren.cikanlar.length = 0;
    }

    // ---------------------------------------------------------------- tick

    private tick(): void {
        const e = this.evren;
        evrenAdim(e, DT);
        this.tickNo++;
        this.cikanlariYaz();
        if (this.tickNo % D.TICK_HZ === 0) {
            for (const k of Object.values(e.pilotlar)) if (k.kaydet && !k.yedekKayit) this.kaydet(k);
        }
        const liste = this.tickNo % LISTE_ARALIK === 0;
        const suruAni = this.tickNo % SURU_ARALIK === 0;
        // Her yerin ortak kısmı bir kez kodlanır, yalnızca o yerdekilere gider.
        for (const y of Object.values(e.yerler)) {
            const w = y.dunya;
            const alicilar: [Pilot, Baglanti][] = [];
            for (const p of Object.values(y.katilimcilar)) {
                const b = this.aktif.get(p.id);
                if (b && p.cevrimici) alicilar.push([p, b]);
            }
            if (alicilar.length) {
                const ortak = durumOrtak(y, liste || alicilar.some(([, b]) => b.sistemNo !== y.sistemNo));
                // Radar ortak (§4): küçük düşman karesi bir kez kodlanır, yerdeki herkese aynısı gider.
                const suru = suruAni ? suruKodla(w) : null;
                for (const [p, b] of alicilar) {
                    if (b.ws.bufferedAmount > TAMPON_SINIRI) continue;
                    if (p.degisti) { this.gonder(b, benPaketi(p)); p.degisti = false; }
                    this.gonder(b, durumKisisel(ortak, w, p.id, galaksiDurumu(p)));
                    b.sistemNo = y.sistemNo;
                    if (suru && w.gemiler[p.id]) this.gonder(b, suru);
                }
            }
            w.olaylar.length = 0;   // gönderildi (adim silmez: niyetlerin olayları da gitsin)
        }
        // Kim nerede (galaksi haritası, Ekip): saniyede bir, herkese aynı liste.
        if (this.tickNo % D.TICK_HZ === 0) {
            const pl = JSON.stringify({ t: 'pl', p: pilotListesi(e) } satisfies SunucuMesaji);
            for (const b of this.aktif.values()) this.gonder(b, pl);
        }
    }
}
