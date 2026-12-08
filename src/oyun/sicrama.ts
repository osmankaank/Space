// Işık hızı (G2): sıçrama hazırlığının son anlarında yıldızlar çizgiye döner, kalkışta
// beyaz parlama, yolculukta tünel (ucunda varılacak sistemin yıldızı), varışta parlama.
// Üstten kameraya uyarlanmış Elite hiperuzayı: gemi ekrana doğru dalar, tünel merkezde.
// Oyunun çiziminin üstüne, aynı renderer'la tek bir tam ekran üçgeniyle çizilir.

import * as THREE from 'three';

const VS = `void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const FS = `
uniform vec2 uCoz;
uniform float uZaman;
uniform float uYol;
uniform float uCizgi;
uniform float uParla;
uniform float uIlerle;
uniform vec3 uRenk;

float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float h31(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float gurultu(vec3 x) {
    vec3 i = floor(x), f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h31(i), h31(i + vec3(1.0, 0.0, 0.0)), f.x), mix(h31(i + vec3(0.0, 1.0, 0.0)), h31(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
               mix(mix(h31(i + vec3(0.0, 0.0, 1.0)), h31(i + vec3(1.0, 0.0, 1.0)), f.x), mix(h31(i + vec3(0.0, 1.0, 1.0)), h31(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
}
float fbm(vec3 p) {
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { s += a * gurultu(p); p = p * 2.03 + vec3(17.1, 9.2, 4.7); a *= 0.5; }
    return s;
}

void main() {
    vec2 p = (gl_FragCoord.xy - 0.5 * uCoz) / uCoz.y;
    float r = length(p);
    float a = atan(p.y, p.x);
    vec3 renk = vec3(0.0);
    float alfa = 0.0;

    if (uYol > 0.001) {
        // Tünel: derinlik 1/r; duvar bulutları ileri akar, derinlikle burulur.
        float z = 0.3 / max(r, 0.015);
        float don = z * 0.35 + uZaman * 0.4;
        vec3 q = vec3(cos(a + don) * 1.6, sin(a + don) * 1.6, z * 0.9 - uZaman * 4.0);
        float b1 = fbm(q);
        float b2 = fbm(q * 2.3 + vec3(3.1, 7.7, -uZaman * 2.0));
        float tel = pow(smoothstep(0.45, 0.95, b2), 3.0);
        vec3 duvar = mix(vec3(0.02, 0.05, 0.22), vec3(0.32, 0.12, 0.62), smoothstep(0.3, 0.75, b1));
        duvar = mix(duvar, vec3(0.18, 0.55, 1.0), smoothstep(0.55, 0.9, b1) * 0.8);
        duvar += vec3(0.6, 0.85, 1.0) * tel * 1.2;
        duvar *= mix(0.15, 1.0, smoothstep(0.0, 0.45, r));
        // Varılacak yıldız tünelin ucunda, yaklaştıkça büyür.
        float boy = mix(0.025, 0.09, uIlerle);
        float cek = exp(-r / boy);
        vec3 yildiz = uRenk * (cek * 2.2 + exp(-r / (boy * 5.0)) * 0.35) + vec3(1.0) * pow(cek, 3.0) * 1.5;
        renk = (duvar + yildiz) * (1.0 - 0.4 * smoothstep(0.55, 1.1, r)) * uYol;
        alfa = uYol;
    }

    // Yıldız çizgileri: ışınsal, merkezden dışa hızlanarak akar; eni her yerde ~1 piksel.
    float c = 0.0;
    float guc = max(uCizgi, uYol);
    if (guc > 0.001) {
        float u0 = a / 6.2831853 + 0.5;
        for (int L = 0; L < 3; L++) {
            float fl = float(L);
            float n = 70.0 + fl * 55.0;
            float u = u0 * n;
            float sek = floor(u);
            float vr = step(0.45, h21(vec2(sek, fl * 3.1 + 1.0)));
            float hh = h21(vec2(sek, fl * 13.7));
            float merkez = 0.25 + 0.5 * h21(vec2(sek, fl * 7.3 + 5.0));
            float faz = fract(hh * 9.17 + uZaman * mix(0.25, 0.6, hh) * (1.0 + fl * 0.35));
            float rc = faz * faz * 1.5;
            float uz = (0.02 + 0.6 * faz * faz) * (0.35 + 0.65 * guc);
            float ic = smoothstep(rc - uz, rc, r) * (1.0 - smoothstep(rc, rc + 0.006, r));
            float en = 1.3 * n / (6.2831853 * max(r, 0.02) * uCoz.y);
            c += vr * ic * (1.0 - smoothstep(0.0, en, abs(fract(u) - merkez))) * (0.35 + 0.65 * hh);
        }
    }
    vec3 ck = mix(vec3(0.75, 0.88, 1.0), uRenk, 0.25) * c * guc * 1.4;
    renk += ck;
    alfa = max(alfa, min(1.0, max(ck.r, max(ck.g, ck.b))));

    renk = mix(renk, vec3(1.0), uParla);
    alfa = max(alfa, uParla);
    gl_FragColor = vec4(renk, alfa);
}`;

type Faz = 'yok' | 'hazirlik' | 'yol' | 'cikis';

export class Sicrama {
    private sahne = new THREE.Scene();
    private kamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    private u = {
        uCoz: { value: new THREE.Vector2(1, 1) }, uZaman: { value: 0 }, uYol: { value: 0 }, uCizgi: { value: 0 },
        uParla: { value: 0 }, uIlerle: { value: 0 }, uRenk: { value: new THREE.Color(0xffd48a) },
    };
    private faz: Faz = 'yok';
    private t = 0;
    private yolBoy = 1;
    /** Sunucunun hazırlık sayacı 0,1 sn adımlı ve 20/sn gelir; parlama yumuşak aksın diye yerelde sayılır. */
    private sj = 0;
    private hedefRenk = new THREE.Color();

    constructor() {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
            vertexShader: VS, fragmentShader: FS, uniforms: this.u, depthTest: false, depthWrite: false, transparent: true,
            // Önceden çarpılmış alfa: çizgiler sahneye eklenir, tünel sahneyi örter.
            blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
        }));
        m.frustumCulled = false;
        this.sahne.add(m);
    }

    /** Ekranı tamamen örtüyor mu (altındaki sahne görünmez). */
    get ortuyor(): boolean {
        return this.faz === 'yol' && this.u.uYol.value >= 1;
    }

    /**
     * Her kare. sarj: gemimin kalan sıçrama hazırlığı (0: yok); yolda: yolculuğa kalan sn
     * (0: yolda değil); renk: varılacak sistemin yıldızı.
     */
    guncelle(dt: number, sarj: number, yolda: number, renk: number): void {
        const u = this.u;
        this.sj = sarj <= 0 ? 0 : Math.abs(sarj - this.sj) > 0.2 ? sarj : Math.max(0.01, this.sj - dt);
        sarj = this.sj;
        if (yolda > 0 && this.faz !== 'yol') { this.faz = 'yol'; this.t = 0; this.yolBoy = Math.max(yolda, 0.5); }
        else if (yolda <= 0 && this.faz === 'yol') { this.faz = 'cikis'; this.t = 0; }
        else if (sarj > 0 && this.faz === 'yok') this.faz = 'hazirlik';
        this.t += dt;
        u.uRenk.value.lerp(this.hedefRenk.setHex(renk), Math.min(1, dt * 4));
        const ss = THREE.MathUtils.smoothstep;
        switch (this.faz) {
            case 'hazirlik': {
                // Son 1,6 sn yıldızlar çizgiye döner; son anda beyaza çıkar.
                const k = THREE.MathUtils.clamp((1.6 - sarj) / 1.6, 0, 1);
                u.uCizgi.value = sarj > 0 ? k * k : Math.max(0, u.uCizgi.value - dt * 2);
                u.uYol.value = 0;
                u.uParla.value = sarj > 0 ? ss(0.3 - sarj, 0, 0.3) * 0.85 : 0;
                u.uZaman.value += dt * (0.4 + 1.6 * k);
                if (sarj <= 0 && u.uCizgi.value <= 0) this.faz = 'yok';
                break;
            }
            case 'yol':
                u.uYol.value = 1;
                u.uCizgi.value = 1;
                u.uIlerle.value = THREE.MathUtils.clamp(this.t / this.yolBoy, 0, 1);
                // Kalkışın parlaması söner; varışa doğru yeniden beyaza çıkar.
                u.uParla.value = Math.max(1 - ss(this.t, 0, 0.45), ss(0.45 - (this.yolBoy - this.t), 0, 0.45) * 0.9);
                u.uZaman.value += dt * 2.2;
                break;
            case 'cikis':
                u.uYol.value = 1 - ss(this.t, 0.12, 0.7);
                u.uCizgi.value = u.uYol.value;
                u.uParla.value = this.t < 0.12 ? 1 : 1 - ss(this.t, 0.12, 0.65);
                u.uZaman.value += dt * 2.2;
                if (this.t > 0.75) { this.faz = 'yok'; u.uYol.value = u.uCizgi.value = u.uParla.value = 0; }
                break;
            case 'yok':
                u.uCizgi.value = u.uYol.value = u.uParla.value = 0;
                break;
        }
    }

    ciz(r: THREE.WebGLRenderer): void {
        const u = this.u;
        if (u.uYol.value <= 0 && u.uCizgi.value <= 0 && u.uParla.value <= 0) return;
        r.getDrawingBufferSize(u.uCoz.value);
        r.render(this.sahne, this.kamera);
    }
}
