// Ses motoru (Web Audio): sesler hatlarına, hatlar ana sese, o da yalnız emniyet için duran sınırlayıcıya gider.
// Uzaktaki ses kısılır, yana kayar ve boğulur; yankı ses başına gönderilir. Dönen yalnız motorun iki sesi (DONGULER); sekme gizlenince hepsi susar.
// Dosyalar ilk tıklamadan sonra yüklenir; eksik dosya o katmanı susturur, oyunu bozmaz.

import { DONGULER, SESLER, type DonguAd, type Hat, type Katman, type SesAd, type SesTanim } from './tablo';

const ANAHTAR = 'oyun.ses', KOK = '/assets/ses/';
const HATLAR: Hat[] = ['savas', 'arayuz', 'ortam', 'telsiz'];
/** Telsiz konuşurken öteki seslerin payı (−9 dB). */
const KISMA = 0.355;

export interface SesAyar { ana: number; savas: number; arayuz: number; ortam: number; telsiz: number; sessiz: boolean }

const kis = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

/** Sürgü → kazanç: karesi, sürgünün her yerinde benzer duyulur değişim verir. */
export const kaydirici = (v: number): number => v * v;
export const konumKazanci = (d: number): number => 1 / (1 + (d / 420) ** 2);
export const konumPan = (dx: number): number => kis(dx / 700, -0.85, 0.85);

/** Kayıtlı ayar; eskisinin doğrusal `vol`u aynı yükseklikte `ana`ya taşınır. */
export function ayarOku(ham: string | null): SesAyar {
    const a: SesAyar = { ana: 0.7, savas: 1, arayuz: 1, ortam: 1, telsiz: 1, sessiz: false };
    let k: Record<string, unknown> = {};
    try { k = JSON.parse(ham ?? '{}') ?? {}; } catch { /* bozuk kayıt: varsayılan */ }
    if (typeof k.vol === 'number' && Number.isFinite(k.vol)) a.ana = Math.sqrt(kis(k.vol, 0, 1));
    for (const ad of ['ana', ...HATLAR] as const) {
        const v = k[ad];
        if (typeof v === 'number' && Number.isFinite(v)) a[ad] = kis(v, 0, 1);
    }
    a.sessiz = k.sessiz === true;
    return a;
}

/** 300 patlama aynı karede tek ses: aynı ad için en az ara ve aynı anda en çok sayı. */
export class SesSinir {
    private son = new Map<string, number>();
    private calan = new Map<string, number>();

    izin(ad: string, t: SesTanim, simdi: number): boolean {
        if (simdi - (this.son.get(ad) ?? -Infinity) < t.enAzAra || (this.calan.get(ad) ?? 0) >= t.enCok) return false;
        this.son.set(ad, simdi);
        this.calan.set(ad, (this.calan.get(ad) ?? 0) + 1);
        return true;
    }

    birak(ad: string): void {
        this.calan.set(ad, Math.max(0, (this.calan.get(ad) ?? 0) - 1));
    }
}

interface Cizge { ctx: AudioContext; ana: GainNode; hat: Record<Hat, GainNode>; kisma: GainNode; yanki: GainNode; gurultu: AudioBuffer }

export class SesMotoru {
    ayar: SesAyar = ayarOku((() => { try { return localStorage.getItem(ANAHTAR); } catch { return null; } })());
    private c: Cizge | null = null;
    private tampon = new Map<string, AudioBuffer>();
    private sonCesit = new Map<string, number>();
    private sinir = new SesSinir();
    private kulak = { x: 0, z: 0 };
    private donen = new Map<DonguAd, { kaynak: AudioBufferSourceNode; kazanc: GainNode }>();

    /** İlk kullanıcı hareketinde çağrılır: tarayıcı sesi ancak o zaman açar. */
    ac(): void {
        if (typeof AudioContext === 'undefined') return;
        if (!this.c) {
            try { this.c = this.kur(new AudioContext()); } catch { return; }
            void this.yukle();
            document.addEventListener('visibilitychange', () => { void (document.hidden ? this.c!.ctx.suspend() : this.c!.ctx.resume()).catch(() => { /* sonraki tıklamada */ }); });
        }
        if (this.c.ctx.state === 'suspended') void this.c.ctx.resume().catch(() => { /* sonraki tıklamada yeniden */ });
    }

    /** Dinleyen: kendi gemim. */
    dinleyici(x: number, z: number): void {
        this.kulak.x = x; this.kulak.z = z;
    }

    ayarla(v: Partial<SesAyar>): void {
        Object.assign(this.ayar, v);
        try { localStorage.setItem(ANAHTAR, JSON.stringify(this.ayar)); } catch { /* özel pencere: yalnız bu oturum */ }
        if (!this.c) return;
        const t = this.c.ctx.currentTime;
        this.c.ana.gain.setTargetAtTime(this.ayar.sessiz ? 0 : kaydirici(this.ayar.ana), t, 0.02);
        for (const h of HATLAR) this.c.hat[h].gain.setTargetAtTime(kaydirici(this.ayar[h]), t, 0.02);
    }

    /** Telsiz konuşurken savaş ve ortam kısılır, bitince 300 ms'de döner. */
    telsizKonus(acik: boolean): void {
        this.c?.kisma.gain.setTargetAtTime(acik ? KISMA : 1, this.c.ctx.currentTime, acik ? 0.05 : 0.1);
    }

    cal(ad: SesAd, yer?: { x: number; z: number }, guc = 1): void {
        const c = this.c, t: SesTanim = SESLER[ad];
        if (!c || c.ctx.state !== 'running' || this.ayar.sessiz) return;
        const dx = yer ? yer.x - this.kulak.x : 0, d = yer ? Math.hypot(dx, yer.z - this.kulak.z) : 0, k = guc * konumKazanci(d);
        if (k < 0.02 || !this.sinir.izin(ad, t, performance.now())) return;

        const cikis = new GainNode(c.ctx, { gain: k });
        let son: AudioNode = cikis;
        if (yer && d > 40) {
            son = son.connect(new BiquadFilterNode(c.ctx, { type: 'lowpass', frequency: Math.max(700, 18_000 * Math.exp(-d / 900)) }));
            son = son.connect(new StereoPannerNode(c.ctx, { pan: konumPan(dx) }));
        }
        son.connect(c.hat[t.hat]);
        if (t.yanki > 0) son.connect(new GainNode(c.ctx, { gain: t.yanki })).connect(c.yanki);

        let bekleyen = 0;
        const bitti = () => { if (--bekleyen === 0) { this.sinir.birak(ad); cikis.disconnect(); } };
        for (const kt of t.katman) {
            const kaynak = kt.dosya ? this.dosya(c, kt, t.perdeOyna) : this.sentez(c, kt);
            if (!kaynak) continue;
            bekleyen++;
            kaynak.ilk.onended = bitti;
            kaynak.son.connect(cikis);
        }
        if (!bekleyen) this.sinir.birak(ad);
    }

    /** Motorun dönen sesleri, her karede: gürlük ve perde yumuşak izler. Dosya yüklenince kendiliğinden başlar. */
    motor(g: Record<DonguAd | 'perde', number>): void {
        const c = this.c;
        if (!c || c.ctx.state !== 'running') return;
        const t = c.ctx.currentTime;
        for (const ad of Object.keys(DONGULER) as DonguAd[]) {
            let q = this.donen.get(ad);
            if (!q) {
                const buffer = this.tampon.get(`${ad}_1`);
                if (!buffer) continue;
                q = { kaynak: new AudioBufferSourceNode(c.ctx, { buffer, loop: true }), kazanc: new GainNode(c.ctx, { gain: 0 }) };
                q.kaynak.connect(q.kazanc).connect(c.hat.ortam);
                q.kaynak.start();
                this.donen.set(ad, q);
            }
            q.kazanc.gain.setTargetAtTime(g[ad] * DONGULER[ad].kazanc, t, 0.25);
            q.kaynak.playbackRate.setTargetAtTime(g.perde, t, 0.35);
        }
    }

    // ---------------------------------------------------------------- katmanlar

    private dosya(c: Cizge, k: Katman, oyna: number): { ilk: AudioScheduledSourceNode; son: AudioNode } | null {
        // Aynı çeşit art arda çalmaz
        const n = k.cesit ?? 1, once = this.sonCesit.get(k.dosya!) ?? 0;
        const i = n === 1 ? 1 : (once + Math.floor(Math.random() * (n - 1))) % n + 1;
        this.sonCesit.set(k.dosya!, i);
        const buffer = this.tampon.get(`${k.dosya}_${i}`);
        if (!buffer) return null;
        const s = new AudioBufferSourceNode(c.ctx, { buffer, playbackRate: (k.perde ?? 1) * (1 + (Math.random() * 2 - 1) * oyna) });
        s.start(c.ctx.currentTime + (k.gecikme ?? 0));
        return { ilk: s, son: s.connect(new GainNode(c.ctx, { gain: k.kazanc })) };
    }

    private sentez(c: Cizge, k: Katman): { ilk: AudioScheduledSourceNode; son: AudioNode } {
        const t = c.ctx.currentTime + (k.gecikme ?? 0), p = k.perde ?? 1, g = new GainNode(c.ctx, { gain: 0 });
        if (k.sentez === 'alt') {
            // Derin vuruş: 90'dan 45 Hz'e düşen sinüs, 4 ms'de tepeye çıkar
            const sure = 0.30 / p, o = new OscillatorNode(c.ctx, { frequency: 90 * p });
            o.frequency.setValueAtTime(90 * p, t);
            o.frequency.exponentialRampToValueAtTime(45 * p, t + sure * 0.6);
            g.gain.setValueAtTime(0, t);
            g.gain.linearRampToValueAtTime(k.kazanc, t + 0.004);
            g.gain.exponentialRampToValueAtTime(0.0005, t + sure);
            o.start(t); o.stop(t + sure + 0.02);
            return { ilk: o, son: o.connect(g) };
        }
        const s = new AudioBufferSourceNode(c.ctx, { buffer: c.gurultu }), f = new BiquadFilterNode(c.ctx, { type: 'bandpass', Q: 0.8, frequency: 240 });
        f.frequency.setValueAtTime(240, t);
        f.frequency.exponentialRampToValueAtTime(1400, t + 1.1);
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(k.kazanc, t + 0.5);
        g.gain.linearRampToValueAtTime(0, t + 1.5);
        s.start(t); s.stop(t + 1.5);
        return { ilk: s, son: s.connect(f).connect(g) };
    }

    // ---------------------------------------------------------------- kurulum

    private kur(ctx: AudioContext): Cizge {
        const ana = new GainNode(ctx, { gain: this.ayar.sessiz ? 0 : kaydirici(this.ayar.ana) });
        ana.connect(new DynamicsCompressorNode(ctx, { threshold: -3, ratio: 20, attack: 0.003, release: 0.25, knee: 0 })).connect(ctx.destination);
        const kisma = new GainNode(ctx);
        kisma.connect(ana);
        const hat = {} as Record<Hat, GainNode>;
        for (const h of HATLAR) {
            hat[h] = new GainNode(ctx, { gain: kaydirici(this.ayar[h]) });
            hat[h].connect(h === 'savas' || h === 'ortam' ? kisma : ana);
        }
        const beyaz = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), b = beyaz.getChannelData(0);
        for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1;
        // Koyu uzay yankısı: 2,8 sn'de sönen, gittikçe boğulan gürültü
        const boy = Math.floor(ctx.sampleRate * 2.8), tepki = ctx.createBuffer(2, boy, ctx.sampleRate);
        for (let kanal = 0; kanal < 2; kanal++) {
            const v = tepki.getChannelData(kanal);
            let alc = 0;
            for (let i = 0; i < boy; i++) {
                const k = i / boy, a = 0.30 * Math.exp(-k * 4) + 0.02;
                alc += ((Math.random() * 2 - 1) - alc) * a;
                v[i] = alc * Math.exp(-k * 5.5) * Math.min(1, i / (ctx.sampleRate * 0.012));
            }
        }
        const yanki = new GainNode(ctx, { gain: 1.6 });
        yanki.connect(new ConvolverNode(ctx, { buffer: tepki })).connect(kisma);
        return { ctx, ana, hat, kisma, yanki, gurultu: beyaz };
    }

    private async yukle(): Promise<void> {
        const c = this.c!, adlar = new Set<string>(), eksik: string[] = [];
        for (const k of [...(Object.values(SESLER) as SesTanim[]).flatMap(t => t.katman), ...Object.values(DONGULER)]) if (k.dosya) for (let i = 1; i <= (k.cesit ?? 1); i++) adlar.add(`${k.dosya}_${i}`);
        await Promise.all([...adlar].map(async ad => {
            try {
                const r = await fetch(`${KOK}${ad}.ogg`);
                if (!r.ok) throw new Error(String(r.status));
                this.tampon.set(ad, await c.ctx.decodeAudioData(await r.arrayBuffer()));
            } catch { eksik.push(ad); }
        }));
        if (eksik.length) console.warn(`Ses dosyası eksik (${eksik.length}/${adlar.size}), bu katmanlar susar: ${eksik.slice(0, 5).join(', ')}${eksik.length > 5 ? '…' : ''}`);
    }
}
