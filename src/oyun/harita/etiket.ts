// Haritadaki yazıların yeri: önemli olan önce yerleşir, sığmayan yazılmaz. Saf.

export const ETIKET_BOY = 15;

/**
 * `x`, `y`: yıldızın ekrandaki yeri; `en`: yazının eni. `dolu`: panellerin kutuları [x, y, en, boy].
 * Küçük `oncelik` önce yer bulur. Sonuç aday sırasıyla: yazının sol üst köşesi ya da null.
 */
export function etiketYerlestir(
    adaylar: readonly { x: number; y: number; en: number; oncelik: number }[], dolu: readonly (readonly [number, number, number, number])[], enCok: number,
): ({ x: number; y: number } | null)[] {
    const kutular = [...dolu], out: ({ x: number; y: number } | null)[] = adaylar.map(() => null);
    const sigar = (x: number, y: number, en: number) => !kutular.some(([a, b, c, d]) => x < a + c && x + en > a && y < b + d && y + ETIKET_BOY > b);
    let yazilan = 0;
    for (const i of adaylar.map((_, k) => k).sort((a, b) => adaylar[a].oncelik - adaylar[b].oncelik)) {
        if (yazilan >= enCok) break;
        const { x, y, en } = adaylar[i];
        // Sağ, sol, üst, alt
        const yer = [[x + 11, y - 8], [x - en - 11, y - 8], [x - en / 2, y - 26], [x - en / 2, y + 10]].find(([a, b]) => sigar(a, b, en));
        if (!yer) continue;
        kutular.push([yer[0], yer[1], en, ETIKET_BOY]);
        out[i] = { x: yer[0], y: yer[1] };
        yazilan++;
    }
    return out;
}

/** Tıklanabilir kutu: (x, y) sol üst köşe. */
export interface Kutu { kod: string; x: number; y: number; en: number; boy: number; simge: boolean }

/** Tıklanan yerin kodu: önce simge (ortası en yakın olan), sonra yazı. */
export function isabet(l: readonly Kutu[], x: number, y: number): string | null {
    let en: Kutu | null = null, enD = Infinity;
    for (const k of l) {
        if (x < k.x || x > k.x + k.en || y < k.y || y > k.y + k.boy) continue;
        const d = k.simge ? Math.hypot(k.x + k.en / 2 - x, k.y + k.boy / 2 - y) : 1e6;
        if (d < enD) { enD = d; en = k; }
    }
    return en?.kod ?? null;
}
