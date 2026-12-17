// Sunucunun davet adresleri ve "bu bilgisayardan mı geldi" sorusu.

import type { networkInterfaces } from 'node:os';

/** Sıra davet sırasıdır: arkadaşların çoğu sanal ağdan gelir. */
const AGLAR: { ad: string; uyar: (a: number, b: number) => boolean }[] = [
    { ad: 'Tailscale', uyar: (a, b) => a === 100 && b >= 64 && b < 128 },
    { ad: 'Radmin', uyar: a => a === 26 },
    { ad: 'Hamachi', uyar: a => a === 25 },
    { ad: 'Ev ağı', uyar: (a, b) => (a === 192 && b === 168) || a === 10 || (a === 172 && b >= 16 && b < 32) },
];

export interface Davet { ad: string; url: string }

export function adresler(ag: ReturnType<typeof networkInterfaces>, port: number): Davet[] {
    const bulunan: { sira: number; d: Davet }[] = [];
    for (const [kart, liste] of Object.entries(ag)) {
        if (kart.includes('vEthernet')) continue;   // sanal makinenin ağı: arkadaş oradan gelemez
        for (const q of liste ?? []) {
            if (q.internal || q.family !== 'IPv4') continue;
            const [a, b] = q.address.split('.').map(Number), sira = AGLAR.findIndex(g => g.uyar(a, b));
            if (sira >= 0) bulunan.push({ sira, d: { ad: AGLAR[sira].ad, url: `http://${q.address}:${port}` } });
        }
    }
    return bulunan.sort((a, b) => a.sira - b.sira).map(q => q.d);
}

/** Bağlanan sayfa bu sunucunun mu (tarayıcı `Origin` yollar): başka bir sitenin sayfası ev sahibinin pilotlarını açamasın. */
export function ayniSayfa(origin: string | undefined, host: string | undefined): boolean {
    if (!origin) return true;   // tarayıcı değil
    try { return new URL(origin).hostname === new URL(`http://${host}`).hostname; } catch { return false; }
}

/** Tünel de bu bilgisayardan bağlanır; onu `Host` başlığı ele verir. */
export function yerelMi(adres: string | undefined, host: string | undefined): boolean {
    return ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(adres ?? '') && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host ?? '');
}
