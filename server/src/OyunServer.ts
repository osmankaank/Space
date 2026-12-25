// ================================================
// ÇÖKÜŞ — oyun sunucusu (docs/TASARIM.md)
// :3003, 20 Hz. İstemci niyet gönderir; sunucu evreni koşturur (G2, §5): her
// dolu sistem ayrı bir dünya, oyuncu yalnızca kendi yerinin paketini alır.
// Kayıtlar oyuncu başına data/oyun/<ad>.json. Handan ayrılınca diske yazılmaz:
// sunucu çökerse yoldaki kazanç kaybolur, son yanaşılan handaki kayıt sağlam kalır.
// ================================================

import { kaptanlariHazirla } from '../../shared/oyun/kaptan';
import { piyasaOku } from '../../shared/oyun/piyasa';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer, type IncomingMessage, type Server } from 'node:http';
import { networkInterfaces } from 'node:os';
import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { D } from '../../shared/oyun/denge.js';
import { kayitDuzelt, pilotOzeti, type Kayit, type PilotOzeti } from '../../shared/oyun/kayit.js';
import {
    aktifBolge, bitenler, cikis, evrenAdim, evrenKur, evrenNiyet, galaksiDurumu, giris, pilotListesi, type Pilot,
} from '../../shared/oyun/evren.js';
import {
    LISTE_ARALIK, SURU_ARALIK, adTemizle, benPaketi, bosSuruKaresi, sistemDurumPaketi, sistemGemileri, suruKodla,
    type DurumPaketi, type IstemciMesaji, type SunucuMesaji,
} from '../../shared/oyun/ag.js';
import { adresler, ayniSayfa, yerelMi } from './adres.js';
import { MesajSinir, anahtarOzeti, girisIzni } from './sinir.js';
import { statikSunucu } from './statik.js';

const DT = 1 / D.TICK_HZ;
const PING_ARALIGI = 10_000;
/** Yavaş istemci: tampon bunu aşarsa o tick ona paket atlanır. */
const TAMPON_SINIRI = 1 << 20;
const KLASOR = fileURLToPath(new URL('../../data/oyun/', import.meta.url));

export interface SunucuAyari {
    port?: number;
    /** Pilot kayıtlarının klasörü. */
    kayitlar?: string;
    /** Keşif dosyası; pilot kayıtlarının klasöründe değil ki bir pilot adı onu ezemesin. */
    galaksi?: string;
    /** Derlenmiş oyunun klasörü: verilirse aynı kapıdan sayfa da gider. */
    statik?: string;
    god?: boolean;
}

interface Baglanti {
    id: string | null;
    ws: WebSocket;
    alive: boolean;
    sistemNo: number;
    bolgeKod: string | null;
    /** Bu bilgisayardan mı bağlandı. */
    yerel: boolean;
    sinir: MesajSinir;
}

/** Ad → oyuncu kimliği ve dosya adı. Türkçe harfler kalır, gerisi '_'. */
export function kimlik(ad: string): string {
    const id = ad.trim().toLocaleLowerCase('tr').replace(/[^a-z0-9çğıöşü_-]/g, '_').slice(0, 16) || 'pilot';
    return id in {} ? `${id}_` : id;   // `constructor` gibi adlar her nesnede zaten var
}

export class OyunServer {
    private http: Server | null = null;
    private wss: WebSocketServer | null = null;
    private baglantilar = new Set<Baglanti>();
    /** Kimlik → etkin bağlantı (aynı adla ikinci sekme eskisini düşürür). */
    private aktif = new Map<string, Baglanti>();
    readonly evren;
    /** Son yazılan kayıt (JSON): geri bağlanan, disk yazımını beklemeden bunu okur. */
    private yazilan = new Map<string, string>();
    private tickNo = 0;
    /** Gerçek zamanda geçen, henüz adımlanmamış süre (sn). */
    private birikim = 0;
    private sonTick = performance.now();
    private timer: ReturnType<typeof setInterval> | null = null;
    private ping: ReturnType<typeof setInterval> | null = null;

    private port: number;
    private kayitlar: string;
    private kesifDosya: string;
    private kesifKirli = false;
    private piyasaDosya: string;
    private statik?: string;

    constructor(a: SunucuAyari = {}) {
        this.port = a.port ?? 3003;
        this.kayitlar = a.kayitlar ?? KLASOR;
        this.kesifDosya = a.galaksi ?? join(this.kayitlar, '..', 'galaksi', 'kesif.json');
        this.statik = a.statik;
        this.piyasaDosya = join(dirname(this.kesifDosya), 'piyasa.json');
        kaptanlariHazirla();
        this.evren = evrenKur(Date.now() >>> 0, a.god ?? process.env.OYUN_GOD !== '0', Date.now() / 1000);
        try {
            const l: unknown = JSON.parse(readFileSync(this.kesifDosya, 'utf8'));
            if (Array.isArray(l)) for (const [k, adlar] of l) if (typeof k === 'string' && Array.isArray(adlar)) this.evren.kesif.set(k, adlar.filter(q => typeof q === 'string'));
        } catch { /* ilk açılış ya da bozuk dosya: keşif boş başlar */ }
        try { this.evren.piyasa = piyasaOku(JSON.parse(readFileSync(this.piyasaDosya, 'utf8')), this.evren.zar); } catch { /* ilk açılış: olağan fiyatlar */ }
    }

    /** Kapı açılınca çözülür. */
    start(): Promise<void> {
        const http = this.http = createServer(this.statik ? statikSunucu(this.statik) : (_istek, cevap) => { cevap.writeHead(426).end(); });
        this.wss = new WebSocketServer({ server: http, maxPayload: 16_384 });
        // Sunucunun hatası ws üzerinden de gelir: tek yerde yazılır
        this.wss.on('error', (e: NodeJS.ErrnoException) => {
            console.error(e.code === 'EADDRINUSE'
                ? `[Oyun] Port ${this.port} dolu — başka bir sunucu çalışıyor. Onu kapatın.`
                : `[Oyun] Sunucu hatası: ${e.message}`);
        });
        this.wss.on('connection', (ws, istek) => this.baglan(ws, istek));
        this.timer = setInterval(() => this.tick(), 1000 / D.TICK_HZ);
        this.ping = setInterval(() => {
            for (const b of this.baglantilar) {
                if (!b.alive) { b.ws.terminate(); continue; }
                b.alive = false;
                b.ws.ping();
            }
        }, PING_ARALIGI);
        console.log(`\n  ◈ ÇÖKÜŞ ◈`);
        console.log(`  ws://localhost:${this.port}  (${D.TICK_HZ} Hz, kayıtlar ${this.kayitlar})\n`);
        return new Promise(coz => http.listen(this.port, coz));
    }

    /** Arkadaşın tıklayacağı adresler; sayfa vermeyen sunucuda boş. */
    davet() {
        return this.statik ? adresler(networkInterfaces(), this.port) : [];
    }

    stop(): void {
        if (this.timer) clearInterval(this.timer);
        if (this.ping) clearInterval(this.ping);
        this.timer = this.ping = null;
        this.hemenYaz();
        for (const k of Object.values(this.evren.pilotlar)) if (k.kaydet) this.kaydet(k);
        this.kesifKirli ||= this.evren.yeniKesif.length > 0;
        this.kesifYaz();
        this.piyasaYaz();
        this.wss?.close();
        this.http?.close();
    }

    // ---------------------------------------------------------------- bağlantı

    private baglan(ws: WebSocket, istek: IncomingMessage): void {
        ws.on('error', (e) => console.error('[Oyun] soket:', e.message));
        if (!ayniSayfa(istek.headers.origin, istek.headers.host)) { ws.close(1008); return; }
        ws.binaryType = 'nodebuffer';
        const b: Baglanti = { id: null, ws, alive: true, sistemNo: -1, bolgeKod: null, yerel: yerelMi(istek.socket.remoteAddress, istek.headers.host), sinir: new MesajSinir() };
        this.baglantilar.add(b);
        ws.on('pong', () => { b.alive = true; });
        ws.on('message', (veri, ikili) => {
            if (ikili || !b.sinir.izin(performance.now())) return;
            let m: IstemciMesaji;
            try { m = JSON.parse(veri.toString()); } catch { return; }
            if (!m || typeof m !== 'object') return;
            // Tek bir pilotun mesajı herkesin oyununu düşürmesin
            try { this.mesaj(b, m); } catch (e) { console.error(`[Oyun] mesaj (${b.id ?? 'girişsiz'}):`, e); }
        });
        ws.on('close', () => {
            this.baglantilar.delete(b);
            if (!b.id || this.aktif.get(b.id) !== b) return;
            this.aktif.delete(b.id);
            cikis(this.evren, b.id);
            this.cikanlariYaz();
            console.log(`[Oyun] - ${b.id} (${this.aktif.size} çevrimiçi)`);
        });
    }

    private mesaj(b: Baglanti, m: IstemciMesaji): void {
        if (m.t === 'ad' && typeof m.ad === 'string' && !b.id) this.giris(b, m.ad, m.a);
        else if (m.t === 'pilotlar' && Array.isArray(m.adlar) && !b.id) {
            this.gonder(b, { t: 'pilotlar', p: m.adlar.slice(0, 50).map(a => typeof a === 'string' ? this.ozet(a) : null) });
        }
        else if (m.t === 'pilotSil' && typeof m.ad === 'string' && !b.id) this.pilotSil(b, m.ad, m.a);
        else if (m.t === 'n' && b.id) evrenNiyet(this.evren, b.id, m.n);
        else if (m.t === 'ping' && typeof m.c === 'number') this.gonder(b, { t: 'pong', c: m.c });
    }

    private giris(b: Baglanti, hamAd: string, a: unknown): void {
        const ad = adTemizle(hamAd) || 'Pilot';
        const id = kimlik(ad);
        const ozet = anahtarOzeti(a), var_ = this.evren.pilotlar[id]?.kayit ?? (this.yazilan.has(id) || existsSync(this.dosya(id)) ? this.kayitOku(id, ad) : null);
        if (!girisIzni(var_, ozet, b.yerel)) {
            this.gonder(b, { t: 'red', neden: 'Bu pilot başka bir tarayıcının.', kod: 'anahtar' });
            return;
        }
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
        const sahipsiz = !!ozet && !p.kayit.anahtar;
        if (sahipsiz) p.kayit.anahtar = ozet;
        // Yeni pilot sunucu kapanınca listeden kaybolmasın; sahiplenme de hemen yazılır.
        if (sahipsiz || !existsSync(this.dosya(id))) this.yaz(id, p.kayit);
        this.gonder(b, { t: 'hos', id, ad, god: this.evren.god, davet: this.davet() });
        this.gonder(b, { t: 'kesif', k: [...this.evren.kesif] });
        console.log(`[Oyun]   ${ad}: ${p.yer}`);
        console.log(`[Oyun] + ${ad} (${this.aktif.size} çevrimiçi)`);
    }

    private pilotSil(b: Baglanti, hamAd: string, a: unknown): void {
        const ad = adTemizle(hamAd);
        if (!ad) { this.gonder(b, { t: 'pilotSilindi', ad: hamAd, ok: false, neden: 'Geçersiz ad.' }); return; }
        const id = kimlik(ad);
        if (this.aktif.has(id)) {
            this.gonder(b, { t: 'pilotSilindi', ad, ok: false, neden: 'Bu pilot şu an oyunda.' });
            return;
        }
        const ozet = anahtarOzeti(a);
        const var_ = this.evren.pilotlar[id]?.kayit ?? (this.yazilan.has(id) || existsSync(this.dosya(id)) ? this.kayitOku(id, ad) : null);
        if (var_ && !girisIzni(var_, ozet, b.yerel)) {
            this.gonder(b, { t: 'pilotSilindi', ad, ok: false, neden: 'Bu pilot başka bir tarayıcının.' });
            return;
        }
        this.yazilan.delete(id);
        delete this.evren.pilotlar[id];
        const yol = this.dosya(id);
        try { if (existsSync(yol)) unlinkSync(yol); } catch (e) {
            console.error(`[Oyun] sil (${id}):`, e);
            this.gonder(b, { t: 'pilotSilindi', ad, ok: false, neden: 'Kayıt dosyası silinemedi.' });
            return;
        }
        console.log(`[Oyun] × ${ad} silindi`);
        this.gonder(b, { t: 'pilotSilindi', ad, ok: true });
    }

    private gonder(b: Baglanti, m: SunucuMesaji | string | Uint8Array): void {
        if (b.ws.readyState !== WebSocket.OPEN) return;
        b.ws.send(typeof m === 'string' || m instanceof Uint8Array ? m : JSON.stringify(m));
    }

    // ---------------------------------------------------------------- kayıt

    private dosya = (id: string) => join(this.kayitlar, `${id}.json`);

    private ozet(hamAd: string): PilotOzeti | null {
        const ad = adTemizle(hamAd), id = kimlik(ad);
        if (!ad) return null;
        const p = this.evren.pilotlar[id];
        if (p) return pilotOzeti(p.kayit);
        return this.yazilan.has(id) || existsSync(this.dosya(id)) ? pilotOzeti(this.kayitOku(id, ad)) : null;
    }

    private kayitOku(id: string, ad: string): Kayit {
        try {
            return kayitDuzelt(JSON.parse(this.yazilan.get(id) ?? readFileSync(this.dosya(id), 'utf8')), ad);
        } catch {
            return kayitDuzelt(null, ad);   // ilk giriş ya da bozuk dosya: yeni gemi
        }
    }

    /** Önce geçici dosya, sonra yeniden adlandırma: yazarken çökerse eski kayıt sağlam kalır. */
    private kaydet(k: Pilot): void {
        k.kaydet = !this.yaz(k.id, k.kayit);   // yazılamadıysa sonra yeniden dener
    }

    /** Halka aktarımı gibi iki kayda birden dokunan işler beklemeden yazılır. */
    private hemenYaz(): void {
        for (const p of this.evren.hemenYaz.splice(0)) if (!this.yaz(p.id, p.kayit)) p.kaydet = true;
    }

    private yaz(id: string, kayit: Kayit): boolean {
        const j = JSON.stringify(kayit);
        if (this.yazilan.get(id) === j) return true;
        if (!this.dosyaYaz(this.dosya(id), j)) return false;
        this.yazilan.set(id, j);
        return true;
    }

    private dosyaYaz(d: string, j: string): boolean {
        try {
            mkdirSync(dirname(d), { recursive: true });
            writeFileSync(d + '.tmp', j);
            renameSync(d + '.tmp', d);
            return true;
        } catch (e) {
            console.error('[Oyun] Kayıt yazılamadı:', (e as Error).message);
            return false;
        }
    }

    private kesifYaz(): void {
        if (this.kesifKirli) this.kesifKirli = !this.dosyaYaz(this.kesifDosya, JSON.stringify([...this.evren.kesif]));
    }

    private piyasaYaz(): void { this.dosyaYaz(this.piyasaDosya, JSON.stringify(this.evren.piyasa)); }

    private cikanlariYaz(): void {
        for (const k of this.evren.cikanlar) if (k.kaydet) this.kaydet(k);
        this.evren.cikanlar.length = 0;
    }

    // ---------------------------------------------------------------- tick

    private tick(): void {
        const e = this.evren;
        // Windows'ta zamanlayıcı 15,6 ms'lik dilimlerle uyanabilir: 50 ms'lik setInterval 62,5 ms'de bir gelir ve
        // dünya gerçek zamanın %80'iyle akardı; istemci tahmini gerçek zamanla gittiği için gemi geri çekiştirilirdi.
        // Adım hep DT; geçen gerçek süre kadar adım atılır. 4 ms pay: zamanlayıcı biraz erken gelirse atlanmasın.
        // Uzun duraklama (en çok 4 adım) telafi edilmez.
        const simdi = performance.now();
        this.birikim = Math.min(this.birikim + (simdi - this.sonTick) / 1000, 4 * DT);
        this.sonTick = simdi;
        if (this.birikim < DT - 0.004) return;
        while (this.birikim >= DT - 0.004) { evrenAdim(e, DT); this.birikim -= DT; }
        this.tickNo++;
        this.cikanlariYaz();
        // shortcut: iki dosya arka arkaya yazılır; tam arada elektrik giderse takas tek tarafta kalabilir. Sık olursa tek dosyalı günlük eklenir.
        this.hemenYaz();
        if (this.tickNo % D.TICK_HZ === 0) {
            for (const k of Object.values(e.pilotlar)) if (k.kaydet) this.kaydet(k);
        }
        const liste = this.tickNo % LISTE_ARALIK === 0;
        const suruAni = this.tickNo % SURU_ARALIK === 0;
        // Tek birleşik sistem odaları (20 Hz durum + 10 Hz göreli ikili sürü)
        for (const su of Object.values(e.sistemler)) {
            const gemiler = sistemGemileri(su);
            const suruCache = new Map<string, Uint8Array>();
            const bosSuru = suruAni ? bosSuruKaresi(su.t) : null;
            for (const p of Object.values(su.katilimcilar)) {
                const b = this.aktif.get(p.id);
                if (!b || !p.cevrimici || p.yolda > 0 || b.ws.bufferedAmount > TAMPON_SINIRI) continue;
                if (p.degisti) { this.gonder(b, benPaketi(p, this.evren.piyasa)); p.degisti = false; }
                if (p.incele) { this.gonder(b, p.incele); p.incele = null; }
                if (p.takasPaketi) { this.gonder(b, p.takasPaketi); p.takasPaketi = null; }
                const bolge = aktifBolge(su, p);
                const bolgeKod = bolge?.kod ?? null;
                const tamListe = liste || b.sistemNo !== su.sistemNo || b.bolgeKod !== bolgeKod;
                this.gonder(b, sistemDurumPaketi(su, gemiler, p, galaksiDurumu(e, p), tamListe));
                b.sistemNo = su.sistemNo;
                b.bolgeKod = bolgeKod;
                if (suruAni) {
                    if (bolge) {
                        let buf = suruCache.get(bolge.kod);
                        if (!buf) { buf = suruKodla(bolge.dunya); suruCache.set(bolge.kod, buf); }
                        this.gonder(b, buf);
                    } else if (bosSuru) {
                        this.gonder(b, bosSuru);
                    }
                }
            }
            su.olaylar.length = 0;
            for (const bolge of su.bolgeler.values()) bolge.dunya.olaylar.length = 0;
        }
        // Hyperspace Witchspace yolculuğundaki pilotlar (yolda > 0)
        for (const p of Object.values(e.pilotlar)) {
            if (!p.cevrimici || p.yolda <= 0) continue;
            const b = this.aktif.get(p.id);
            if (!b || b.ws.bufferedAmount > TAMPON_SINIRI) continue;
            if (p.degisti) { this.gonder(b, benPaketi(p, this.evren.piyasa)); p.degisti = false; }
            const pkt: DurumPaketi = {
                t: 'd',
                w: {
                    t: 0, tohum: 0, sis: p.sistem, sv: 1, tur: 'savas', f: 'savas', ft: 0,
                    bar: 0, bu: -1, ist: null, sn: b.sistemNo, yer: p.sistem, bad: null, ba: null,
                },
                g: [], poi: [], e: [], en: [], al: [], ol: [], gx: galaksiDurumu(e, p),
            };
            this.gonder(b, pkt);
        }
        // Kim nerede (galaksi haritası, Ekip): saniyede bir, herkese aynı liste.
        if (this.tickNo % D.TICK_HZ === 0) {
            e.zaman = Date.now() / 1000;   // bilgisayar uykudan uyanınca saat geri kalmasın
            const pl = JSON.stringify({ t: 'pl', p: pilotListesi(e), z: e.zaman, b: bitenler(e) } satisfies SunucuMesaji);
            const yeni = e.yeniKesif.length ? JSON.stringify({ t: 'kesif', k: e.yeniKesif.map(([k, ad]) => [k, [ad]]) } satisfies SunucuMesaji) : null;
            for (const b of this.aktif.values()) { this.gonder(b, pl); if (yeni) this.gonder(b, yeni); }
            if (yeni) { e.yeniKesif.length = 0; this.kesifKirli = true; }
            if (this.tickNo % (30 * D.TICK_HZ) === 0) { this.kesifYaz(); this.piyasaYaz(); }
        }
    }
}
