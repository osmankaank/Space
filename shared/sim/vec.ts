// XZ düzleminde 2D vektör. Three.js YOK — sunucuda da koşar.

export interface V2 { x: number; z: number; }

export const v = (x: number, z: number): V2 => ({ x, z });
export const clone = (a: V2): V2 => ({ x: a.x, z: a.z });
export const add = (a: V2, b: V2): V2 => ({ x: a.x + b.x, z: a.z + b.z });
export const sub = (a: V2, b: V2): V2 => ({ x: a.x - b.x, z: a.z - b.z });
export const scale = (a: V2, s: number): V2 => ({ x: a.x * s, z: a.z * s });
export const len = (a: V2): number => Math.hypot(a.x, a.z);
export const dist = (a: V2, b: V2): number => Math.hypot(a.x - b.x, a.z - b.z);

export function norm(a: V2): V2 {
    const l = len(a);
    return l > 1e-6 ? { x: a.x / l, z: a.z / l } : { x: 0, z: 0 };
}

/** +Z ekseninden saat yönünde açı (Three.js rotation.y ile uyumlu). */
export const bearing = (from: V2, to: V2): number => Math.atan2(to.x - from.x, to.z - from.z);

/** Açıyı (-PI, PI] aralığına sarar — sınırsız büyüyen heading sayılarını önler. */
export function wrapAngle(a: number): number {
    let x = (a + Math.PI) % (Math.PI * 2);
    if (x < 0) x += Math.PI * 2;
    return x - Math.PI;
}

/** İki açı arasındaki en kısa fark, [-PI, PI]. */
export function angleDiff(from: number, to: number): number {
    let d = (to - from) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
}

/** `from` açısını `to` yönüne en fazla `maxStep` kadar döndürür. */
export function turnToward(from: number, to: number, maxStep: number): number {
    const d = angleDiff(from, to);
    return Math.abs(d) <= maxStep ? to : from + Math.sign(d) * maxStep;
}
