// Klavye ve fare. Basılan beceri kısa süre bekletilir: bekleme bitmeden basılan tuş boşa gitmesin.

export class Girdiler {
    readonly tus = new Set<string>();
    fx = innerWidth / 2; fy = innerHeight / 3;
    sol = false;
    /** Bu karede tıklandı. */
    tik = false; sagTik = false;
    private beklet = new Map<number, number>();
    private birak: (() => void)[] = [];
    onTus: (kod: string) => void = () => { /* ekran bağlar */ };

    constructor(tuval: HTMLElement) {
        const ek = <K extends keyof WindowEventMap>(ad: K, f: (e: WindowEventMap[K]) => void, h: Window | HTMLElement = window) => { h.addEventListener(ad, f as EventListener); this.birak.push(() => h.removeEventListener(ad, f as EventListener)); };
        ek('keydown', e => {
            if (e.repeat) return;
            if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
            if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
            this.tus.add(e.code);
            const n = /^Digit([1-6])$/.exec(e.code);
            if (n) this.beklet.set(Number(n[1]) - 1, performance.now());
            if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.beklet.set(99, performance.now());
            this.onTus(e.code);
        });
        ek('keyup', e => { this.tus.delete(e.code); });
        ek('blur', () => { this.tus.clear(); this.sol = false; });
        ek('pointermove', e => { this.fx = e.clientX; this.fy = e.clientY; });
        ek('pointerdown', e => { if (e.button === 0) { this.sol = true; this.tik = true; } if (e.button === 2) this.sagTik = true; this.fx = e.clientX; this.fy = e.clientY; }, tuval);
        ek('pointerup', e => { if (e.button === 0) this.sol = false; });
        ek('contextmenu', e => e.preventDefault(), tuval);
    }
    yon(): { x: number; z: number } {
        const t = this.tus, v = (a: string, b: string) => +(t.has(a) || t.has(b));
        return { x: v('KeyD', 'ArrowRight') - v('KeyA', 'ArrowLeft'), z: v('KeyS', 'ArrowDown') - v('KeyW', 'ArrowUp') };
    }
    get ates(): boolean { return this.sol || this.tus.has('Space'); }
    /** Beceri kutuları; 99 atılmanın kısayolu. */
    beceri(atilma: number): number {
        let b = 0;
        const s = performance.now();
        for (const [i, t] of this.beklet) { if (s - t > 260) { this.beklet.delete(i); continue; } const k = i === 99 ? atilma : i; if (k >= 0) b |= 1 << k; }
        return b;
    }
    kullanildi(i: number, atilma: number): void { this.beklet.delete(i); if (i === atilma) this.beklet.delete(99); }
    kareSonu(): void { this.tik = false; this.sagTik = false; }
    sok(): void { for (const b of this.birak) b(); }
}
