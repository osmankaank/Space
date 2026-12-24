// Bu modun ek sesleri: motorun hattına bağlı küçük sentezler (yankısız). Dosyalı sesler ses.ts'ten çalar.

import { ses } from '../oyun/ses';

interface Ic { c: { ctx: AudioContext; hat: Record<string, GainNode>; gurultu: AudioBuffer } | null }
const ic = (): Ic['c'] => { const c = (ses as unknown as Ic).c; return c && c.ctx.state === 'running' && !ses.ayar.sessiz ? c : null; };

/** Süzülmüş gürültü vuruşu: metal yırtılması, şalter, buhar. */
function gurultu(f1: number, f2: number, q: number, sure: number, guc: number, gec = 0, tip: BiquadFilterType = 'bandpass'): void {
    const c = ic(); if (!c) return;
    const t = c.ctx.currentTime + gec, s = new AudioBufferSourceNode(c.ctx, { buffer: c.gurultu, loop: true }), f = new BiquadFilterNode(c.ctx, { type: tip, Q: q, frequency: f1 }), g = new GainNode(c.ctx, { gain: 0 });
    f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(f2, t + sure);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(guc, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0006, t + sure);
    s.connect(f).connect(g).connect(c.hat.savas); s.start(t, Math.random()); s.stop(t + sure + 0.05);
}
function ton(tip: OscillatorType, f1: number, f2: number, sure: number, guc: number, gec = 0, hat = 'savas'): void {
    const c = ic(); if (!c) return;
    const t = c.ctx.currentTime + gec, o = new OscillatorNode(c.ctx, { type: tip, frequency: f1 }), g = new GainNode(c.ctx, { gain: 0 });
    o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + sure);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(guc, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0006, t + sure);
    o.connect(g).connect(c.hat[hat]); o.start(t); o.stop(t + sure + 0.05);
}

export const sesEk = {
    /** Gövde yırtılıp koptu. */
    kopma(guc: number): void { gurultu(2600, 260, 3.5, 0.34, 0.75 * guc); gurultu(900, 120, 1.2, 0.5, 0.6 * guc, 0.03); ton('sine', 120, 38, 0.42, 0.7 * guc); ton('triangle', 640, 150, 0.16, 0.3 * guc, 0.02); },
    /** Parça gemiye oturdu: iki vuruş ve yükselen ton. */
    takma(i: number): void { gurultu(1800, 500, 5, 0.07, 0.8); ton('sine', 170, 70, 0.14, 0.8); gurultu(3200, 1500, 7, 0.05, 0.55, 0.08); const f = [392, 494, 587, 740, 880][Math.min(4, i)]; ton('triangle', f, f, 0.26, 0.22, 0.07, 'arayuz'); ton('sine', f * 2, f * 2, 0.34, 0.1, 0.07, 'arayuz'); },
    dolum(sure: number): void { ton('sawtooth', 90, 760, sure, 0.1); ton('sine', 180, 1500, sure, 0.12); },
    ray(): void { gurultu(5200, 300, 0.8, 0.3, 0.9, 0, 'lowpass'); ton('square', 260, 32, 0.22, 0.35); ton('sine', 90, 30, 0.45, 0.9); },
    sacma(): void { gurultu(2400, 160, 0.7, 0.24, 1, 0, 'lowpass'); ton('sine', 150, 42, 0.2, 0.8); },
    plazma(): void { ton('sine', 420, 90, 0.26, 0.5); gurultu(700, 200, 2, 0.24, 0.5); },
    testere(): void { gurultu(3800, 2600, 6, 0.09, 0.4); ton('sawtooth', 310, 240, 0.08, 0.12); },
    kanca(): void { gurultu(3000, 900, 4, 0.12, 0.6); ton('triangle', 300, 520, 0.1, 0.3); },
    atilma(): void { gurultu(500, 2400, 0.9, 0.3, 0.8); ton('sine', 80, 40, 0.3, 0.6); },
    delik(): void { ton('sine', 110, 26, 2.2, 0.9); gurultu(1600, 60, 1.1, 2.1, 0.5, 0, 'lowpass'); },
    zafer(): void { [392, 494, 587, 784].forEach((f, i) => { ton('triangle', f, f, 0.5, 0.2, i * 0.09, 'arayuz'); ton('sine', f / 2, f / 2, 0.6, 0.16, i * 0.09, 'arayuz'); }); },
    yenilgi(): void { [330, 277, 220, 165].forEach((f, i) => ton('triangle', f, f * 0.98, 0.6, 0.2, i * 0.16, 'arayuz')); },
};

/** Sürekli sesler: ışın vızıltısı ve testere dönüşü. Güç her karede verilir. */
class Surekli {
    private g: GainNode | null = null; private o: OscillatorNode[] = [];
    constructor(private f: number, private tip: OscillatorType, private suz: number) {}
    ver(v: number, perde = 1): void {
        const c = ic(); if (!c) return;
        if (!this.g) {
            if (v <= 0) return;
            this.g = new GainNode(c.ctx, { gain: 0 });
            const s = new BiquadFilterNode(c.ctx, { type: 'lowpass', frequency: this.suz, Q: 1.5 });
            for (const k of [1, 1.007, 2.01]) { const o = new OscillatorNode(c.ctx, { type: this.tip, frequency: this.f * k }); o.connect(s); o.start(); this.o.push(o); }
            s.connect(this.g).connect(c.hat.savas);
        }
        const t = c.ctx.currentTime;
        this.g.gain.setTargetAtTime(v, t, 0.04);
        this.o.forEach((o, i) => o.frequency.setTargetAtTime(this.f * [1, 1.007, 2.01][i] * perde, t, 0.05));
    }
}
export const isinSesi = new Surekli(118, 'sawtooth', 1300);
export const testereSesi = new Surekli(74, 'sawtooth', 900);
