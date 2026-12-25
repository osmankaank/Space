// Galaksi haritasının gölgelendiricileri. `uMesafe`: kameranın odağa uzaklığı (birim = 1000 ışık yılı); uzaktan renkli
// ışıma ve toz, yaklaştıkça tek tek yıldızlar. `uTaban`: düzlemin yüksekliği, yakında odağınki olur ki saplar kısa kalsın.

/** Uzaktan yıldızların yalnız %20'si görünür; yaklaştıkça sira'sı küçükten büyüğe hepsi belirir. */
const GORUNUR = /* glsl */ `
    float yak = 1.0 - smoothstep(12.0, 95.0, uMesafe);
    float kesir = mix(0.2, 1.0, yak);
    float a = 1.0 - smoothstep(kesir * 0.7, kesir, sira);`;

/** Keskin yıldız: uzaktan tek piksel ve bölge renginde; yaklaştıkça kendi rengine döner, parlaklar hale ve dört ışın kazanır.
 *  sira: yıldızın rastgele sırası (kaçıncı belireceği). */
export const YILDIZ_VS = /* glsl */ `
attribute vec3 renk;
attribute vec3 tonu;
attribute vec3 trenk;
attribute float boy;
attribute float parlak;
attribute float sira;
attribute float uyar;
attribute float komsu;
attribute float bilinen;
uniform float uKesif;
uniform float uTehlike;
uniform float uPiksel;
uniform float uMesafe;
uniform float uPr;
uniform float uSuz;
varying vec3 vRenk;
varying float vBoy;
varying float vParlak;
void main() {${GORUNUR}
#ifdef SONUK
    a *= smoothstep(14.0, 34.0, uMesafe);   // kırmızı cüceler: yalnız uzaktan, tıklanacak yıldızların arasına karışmaz
#endif
    // Keşif: gidilen yıldız her uzaklıktan parlar, komşuları yarı aydınlıktır, gerisi karanlıkta durur ve yaklaştıkça biraz açılır
    float gez = step(0.75, bilinen) * uKesif, cev = step(0.25, bilinen) * (1.0 - step(0.75, bilinen)) * uKesif;
    float isik = mix(mix(0.09, 0.36, 1.0 - smoothstep(4.0, 60.0, uMesafe)), mix(0.55, 0.85, yak), cev);
    float uy = max(uSuz * step(0.5, uyar), gez);
    a = max(max(a, uy * 0.95), cev * smoothstep(60.0, 20.0, uMesafe) * 0.8);
    if (a <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float px = boy * uPiksel / -mv.z;
    isik *= mix(1.0, 0.3, smoothstep(6.0, 34.0, -mv.z) * (1.0 - cev) * yak);   // ufuktaki yıldız yığını karanlıkta kalsın
#ifdef SONUK
    isik *= 0.5;
#endif
    gl_PointSize = max(clamp(px, 1.0, 30.0), uy * 3.8 * uPr);
    vBoy = gl_PointSize;
    vRenk = mix(mix(tonu, renk, max(yak, uy)), trenk, uTehlike);
    vRenk = mix(vRenk, vec3(0.42, 0.52, 0.72) * (0.5 + 0.5 * dot(vRenk, vec3(0.33))), (1.0 - max(max(gez, cev), uSuz * step(0.5, uyar))) * 0.45);
    // uyar: süzgece uyuyor mu; uymayan belirgin söner, uyan her uzaklıktan görünür
    vParlak = parlak * a * clamp(px * 2.5, 0.45, 1.0) * mix(0.9, 1.25, yak) * mix(1.0, uyar > 0.5 ? 2.1 : 0.08, uSuz);
    vParlak = mix(vParlak * mix(isik, 1.0, uSuz * step(0.5, uyar)), max(vParlak, 1.5), gez);
    // Yakında: menzildekiler (komsu) büyük ve parlak
    float cok = 1.0 - smoothstep(3.0, 14.0, uMesafe);
    gl_PointSize = mix(gl_PointSize, clamp(px * mix(0.5, 1.15, komsu), mix(5.0, 17.0, komsu), 44.0) * (uSuz > 0.5 && uyar < 0.5 ? 0.42 : 1.0), cok);
    vBoy = gl_PointSize;
    vParlak = mix(vParlak, mix(0.5, 1.15, komsu) * (0.75 + 0.25 * parlak) * (uSuz > 0.5 && uyar < 0.5 ? 0.14 : 1.0) * (gez > 0.5 ? 1.35 : uSuz > 0.5 && uyar > 0.5 ? 1.0 : isik), cok);
}`;
export const YILDIZ_FS = /* glsl */ `
varying vec3 vRenk;
varying float vBoy;
varying float vParlak;
void main() {
    vec2 p = (gl_PointCoord - 0.5) * vBoy;
    float r = length(p);
    float kenar = 1.0 - smoothstep(0.3, 0.5, max(abs(p.x), abs(p.y)) / vBoy);   // karenin kenarında iz kalmasın
    float cekirdek = 1.0 - smoothstep(0.4, 1.3, r);
    float hale = exp(-r * 6.0 / vBoy) * 0.35 * smoothstep(3.0, 9.0, vBoy);
    float isin = (exp(-abs(p.x) * 1.3) * exp(-abs(p.y) * 6.0 / vBoy) + exp(-abs(p.y) * 1.3) * exp(-abs(p.x) * 6.0 / vBoy))
        * 0.5 * smoothstep(12.0, 24.0, vBoy);
    float a = (cekirdek + (hale + isin) * kenar) * vParlak;
    if (a < 0.004) discard;
    gl_FragColor = vec4(mix(vRenk, vec3(1.0), cekirdek * 0.45 * smoothstep(2.0, 6.0, vBoy)) * a, 1.0);
}`;

/** Işıma: sistemlerin %40'ının ~2200 ışık yıllık yumuşak parıltısı; üst üste binince galaksinin renkli bulutu olur. */
export const ISIMA_VS = /* glsl */ `
attribute vec3 tonu;
attribute vec3 trenk;
attribute float sira;
attribute float bilinen;
uniform float uKesif;
uniform float uTehlike;
uniform float uPiksel;
uniform float uIsima;
uniform float uMesafe;
uniform float uSuz;
varying vec3 vRenk;
void main() {
    if (sira > 0.4 && bilinen < 0.75) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = min(2.2 * uPiksel / -mv.z, 200.0);
    float l = dot(tonu, vec3(0.3, 0.59, 0.11));
    // Yatay bakışta üst üste binip beyaza yanmasın; yakındayken yalnız ufukta kalsın
    float dik = mix(0.10, 1.0, pow(abs(normalize(position - cameraPosition).y), 1.2));
    float ufuk = mix(smoothstep(7.0, 26.0, -mv.z), 1.0, smoothstep(14.0, 60.0, uMesafe));
    vRenk = mix(max(mix(vec3(l), tonu, 1.7), 0.0), trenk, uTehlike) * uIsima * dik * ufuk * mix(1.0, 0.22, uSuz) * mix(0.17, bilinen > 0.75 ? 4.5 : 1.5, step(0.25, bilinen) * uKesif);   // bulut süzgeçte kısılsın ki uyan yıldızlar parlasın
}`;
export const ISIMA_FS = /* glsl */ `
varying vec3 vRenk;
void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float d = dot(p, p);
    if (d > 1.0) discard;
    gl_FragColor = vec4(vRenk * exp(-d * 3.0), 1.0);
}`;

/** Toz: kolların iç kenarında koyu, kesik şeritler (normal karıştırma: altındaki ışımayı ve yıldızları karartır).
 *  Yandan bakınca çok bulut üst üste biner: kara şerit olmasın diye eğik bakışta incelir. */
export const TOZ_VS = /* glsl */ `
attribute float koyu;
uniform float uPiksel;
uniform float uToz;
varying float vA;
void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = min(2.0 * uPiksel / -mv.z, 220.0);
    float dik = abs(normalize(position - cameraPosition).y);
    vA = koyu * uToz * mix(0.25, 1.0, dik * dik);
}`;
export const TOZ_FS = /* glsl */ `
varying float vA;
void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float d = dot(p, p);
    if (d > 1.0) discard;
    gl_FragColor = vec4(0.06, 0.03, 0.015, vA * exp(-d * 3.5));
}`;

/** Yıldızdan düzleme inen ince çizgi: yalnızca yakından, bakılan yerin çevresinde, görünen yıldızlarda. */
export const CIZGI_VS = /* glsl */ `
attribute float uc;
attribute float sira;
uniform vec3 uOdak;
uniform float uMesafe;
uniform float uTaban;
varying float vA;
void main() {${GORUNUR}
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x, mix(uTaban, position.y, uc), position.z, 1.0);
    float yaricap = 0.3 * uMesafe;
    float d = distance(position.xz, uOdak.xz);
    vA = a * (1.0 - smoothstep(0.4 * yaricap, yaricap, d)) * (1.0 - smoothstep(25.0, 50.0, uMesafe)) * smoothstep(7.0, 12.0, uMesafe) * mix(0.05, 0.3, uc);
}`;
export const CIZGI_FS = /* glsl */ `
uniform vec3 uRenk;
varying float vA;
void main() { gl_FragColor = vec4(uRenk * vA, 1.0); }`;

/** Galaksi düzleminde ızgara: kalın çizgi bir sektör (5000 ışık yılı), yaklaşınca ince çizgi bir hücre (500). */
export const IZGARA_VS = /* glsl */ `
varying vec2 vXZ;
void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vXZ = w.xz;
    gl_Position = projectionMatrix * viewMatrix * w;
}`;
export const IZGARA_FS = /* glsl */ `
uniform float uMesafe;
uniform vec3 uRenk;
uniform vec3 uOdak;
varying vec2 vXZ;
float cizgi(vec2 p, float s) {
    vec2 q = p / s;
    vec2 g = abs(fract(q - 0.5) - 0.5) / fwidth(q);
    return 1.0 - min(min(g.x, g.y), 1.0);
}
void main() {
    float kenar = 1.0 - smoothstep(44.0, 64.0, length(vXZ));
    float ana = cizgi(vXZ, 5.0) * 0.14;
    float ince = cizgi(vXZ, 0.5) * 0.12 * (1.0 - smoothstep(6.0, 24.0, uMesafe));
    float cok = 1.0 - smoothstep(3.0, 14.0, uMesafe);
    float sis = mix(1.0, 1.0 - smoothstep(1.2, 4.6, distance(vXZ, uOdak.xz)), cok);
    float mini = cizgi(vXZ, 0.1) * 0.045 * cok;
    gl_FragColor = vec4(uRenk * (ana + ince * (1.0 + cok) + mini) * kenar * sis, 1.0);
}`;

/** Yakın katmanın sapları: yıldızdan düzleme, her köşede kendi rengi. */
export const SAP_VS = /* glsl */ `
attribute float uc;
attribute vec3 renk;
uniform float uTaban;
uniform float uMesafe;
varying vec3 vRenk;
void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x, mix(uTaban, position.y, uc), position.z, 1.0);
    vRenk = renk * mix(0.45, 1.0, uc) * (1.0 - smoothstep(8.0, 13.0, uMesafe));
}`;
export const SAP_FS = /* glsl */ `
varying vec3 vRenk;
void main() { gl_FragColor = vec4(vRenk, 1.0); }`;

/** Uzak gökyüzünün yıldızları: kameraya göre sabit piksel boyu. */
export const GOK_VS = /* glsl */ `
attribute float boy;
attribute vec3 renk;
uniform float uPr;
varying vec3 vRenk;
varying float vBoy;
void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = boy * uPr;
    vBoy = gl_PointSize;
    vRenk = renk;
}`;
export const GOK_FS = /* glsl */ `
varying vec3 vRenk;
varying float vBoy;
void main() {
    float r = length((gl_PointCoord - 0.5) * vBoy);
    gl_FragColor = vec4(vRenk * (1.0 - smoothstep(0.3, 1.1, r) + exp(-r * 2.0) * 0.2), 1.0);
}`;
