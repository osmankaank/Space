// Kare ölçümü: GPU süresi ve karenin parlaklık özeti. Yalnız ölçer, çizime karışmaz.

export interface ParlaklikOzeti {
    /** Doğrusal ortalama parlaklık (0..1). */
    ort: number;
    /** Patlamış (neredeyse beyaz) piksel oranı. */
    patlak: number;
}

const dogrusal = (v: number) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
};

export function parlaklikOzeti(rgba: Uint8ClampedArray): ParlaklikOzeti {
    let top = 0, patlak = 0;
    for (let i = 0; i < rgba.length; i += 4) {
        const y = 0.2126 * dogrusal(rgba[i]) + 0.7152 * dogrusal(rgba[i + 1]) + 0.0722 * dogrusal(rgba[i + 2]);
        top += y;
        if (y > 0.98) patlak++;
    }
    const n = Math.max(1, rgba.length / 4);
    return { ort: top / n, patlak: patlak / n };
}

/** Tuvalin küçük kopyasından özet. Yalnız çizimin hemen ardından çağrılır (arka tampon saklanmıyor). */
export function tuvalOzeti(tuval: HTMLCanvasElement): ParlaklikOzeti {
    const k = document.createElement('canvas');
    k.width = 64; k.height = 36;
    const c = k.getContext('2d', { willReadFrequently: true })!;
    c.drawImage(tuval, 0, 0, 64, 36);
    return parlaklikOzeti(c.getImageData(0, 0, 64, 36).data);
}

interface ZamanUzantisi { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number }

/** Karenin GPU süresi (ms, yumuşatılmış). Uzantı yoksa 0 kalır. */
export class KareOlcer {
    gpuMs = 0;
    private ext: ZamanUzantisi | null;
    private sorgu: WebGLQuery | null = null;
    private acik = false;

    constructor(private gl: WebGL2RenderingContext) {
        this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2') as ZamanUzantisi | null;
    }

    basla(): void {
        if (!this.ext || this.sorgu) return;
        this.sorgu = this.gl.createQuery();
        if (!this.sorgu) return;
        this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, this.sorgu);
        this.acik = true;
    }

    bitir(): void {
        const { gl, ext, sorgu } = this;
        if (!ext || !sorgu) return;
        if (this.acik) { gl.endQuery(ext.TIME_ELAPSED_EXT); this.acik = false; return; }
        if (!gl.getQueryParameter(sorgu, gl.QUERY_RESULT_AVAILABLE)) return;
        if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) {
            const ms = (gl.getQueryParameter(sorgu, gl.QUERY_RESULT) as number) / 1e6;
            this.gpuMs += (ms - this.gpuMs) * 0.2;
        }
        gl.deleteQuery(sorgu);
        this.sorgu = null;
    }
}
