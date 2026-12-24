// Tek stil simgeler (§9): 24×24, tek çizgi kalınlığı, renk = currentColor.
// Bir parçanın simgesi her yerde aynı: ızgarada, çubukta, ganimette.

const YOL: Record<string, string> = {
    // silahlar
    lazer: '<path d="M4 20 L19 5"/><path d="M14 4 h6 v6"/><circle cx="4" cy="20" r="1.5"/>',
    roket: '<path d="M12 3 l3.5 6 v8 h-7 v-8 z"/><path d="M8.5 13 l-3 4 v3 h3 M15.5 13 l3 4 v3 h-3"/><path d="M10.5 20 l1.5 2 l1.5 -2"/>',
    mayin: '<circle cx="12" cy="12" r="5"/><path d="M12 3 v3 M12 18 v3 M3 12 h3 M18 12 h3 M5.6 5.6 l2.1 2.1 M16.3 16.3 l2.1 2.1 M5.6 18.4 l2.1 -2.1 M16.3 7.7 l2.1 -2.1"/>',
    yildirim: '<path d="M13 2 L5 13.5 h6 l-1.5 8.5 l8.5 -12 h-6 z"/>',
    sok: '<circle cx="12" cy="12" r="2.5"/><path d="M6.3 6.3 a8 8 0 0 0 0 11.4 M17.7 6.3 a8 8 0 0 1 0 11.4"/><path d="M3.5 3.5 a12 12 0 0 0 0 17 M20.5 3.5 a12 12 0 0 1 0 17"/>',
    dron: '<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="9.5" ry="4.5"/><circle cx="21" cy="10.6" r="1.4"/><circle cx="3" cy="13.4" r="1.4"/>',
    // silah destekleri
    coklu: '<path d="M4 6 h13 M4 12 h13 M4 18 h13"/><path d="M15 4 l3 2 l-3 2 M15 10 l3 2 l-3 2 M15 16 l3 2 l-3 2"/>',
    zincir: '<rect x="2.5" y="8.5" width="10" height="7" rx="3.5"/><rect x="11.5" y="8.5" width="10" height="7" rx="3.5"/>',
    patlama: '<path d="M12 2 l1.8 5.6 l5.3 -2.7 l-2.7 5.3 l5.6 1.8 l-5.6 1.8 l2.7 5.3 l-5.3 -2.7 l-1.8 5.6 l-1.8 -5.6 l-5.3 2.7 l2.7 -5.3 l-5.6 -1.8 l5.6 -1.8 l-2.7 -5.3 l5.3 2.7 z"/>',
    hizli: '<path d="M4 5 l7 7 l-7 7 M12 5 l7 7 l-7 7"/>',
    guclu: '<path d="M12 21 V5 M5.5 11.5 L12 5 l6.5 6.5"/><path d="M5 3 h14"/>',
    genis: '<path d="M3 12 h18 M3 12 l3.5 -3.5 M3 12 l3.5 3.5 M21 12 l-3.5 -3.5 M21 12 l-3.5 3.5"/><circle cx="12" cy="12" r="2.2"/>',
    delici: '<path d="M2 12 h19 M17 8 l4 4 l-4 4"/><path d="M8 6.5 v11 M12.5 6.5 v11"/>',
    canemici: '<path d="M12 20.5 C5 15.5 3 12 3 8.6 C3 6 5 4 7.5 4 C9.4 4 11 5.2 12 6.8 C13 5.2 14.6 4 16.5 4 C19 4 21 6 21 8.6 C21 12 19 15.5 12 20.5 z"/><path d="M9 11 h6 M12 8 v6"/>',
    yavaslatan: '<path d="M7 3 h10 M7 21 h10"/><path d="M8 3 c0 6 8 6 8 9 s-8 3 -8 9 M16 3 c0 6 -8 6 -8 9 s8 3 8 9"/>',
    nisangah: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="1.3"/><path d="M12 2 v5 M12 17 v5 M2 12 h5 M17 12 h5"/>',
    // tetikleyiciler
    hasarTetik: '<path d="M12 2.8 l7.5 2.8 v5.8 c0 4.8 -3.3 7.9 -7.5 9.2 c-4.2 -1.3 -7.5 -4.4 -7.5 -9.2 v-5.8 z"/><path d="M13 6.8 l-3 5.2 h4 l-3 5.2"/>',
    kritikTetik: '<path d="M12 2.5 l2.4 5.6 l6.1 0.6 l-4.6 4 l1.4 6 L12 15.6 l-5.3 3.1 l1.4 -6 l-4.6 -4 l6.1 -0.6 z"/>',
    otomatik: '<path d="M20 12 a8 8 0 0 1 -13.6 5.7"/><path d="M4 12 a8 8 0 0 1 13.6 -5.7"/><path d="M18 2.8 v4 h-4 M6 21.2 v-4 h4"/>',
    // açılabilir kare ve kilit
    arti: '<rect x="3.5" y="3.5" width="17" height="17" rx="2.5"/><path d="M12 8 v8 M8 12 h8"/>',
    kilit: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5 v-3 a4 4 0 0 1 8 0 v3"/>',
    // evrensel destekler
    yukseltici: '<path d="M5.5 13 L12 6.5 l6.5 6.5 M5.5 19 L12 12.5 l6.5 6.5"/><path d="M12 2.5 v2"/>',
    kalite: '<path d="M6 9 l3 -5 h6 l3 5 l-6 11.5 z"/><path d="M6 9 h12 M10 9 l2 11 l2 -11"/>',
    kopru: '<path d="M2.5 16.5 h19"/><path d="M4.5 16.5 c2 -9 13 -9 15 0"/><path d="M8.5 11 v5.5 M12 9.6 v6.9 M15.5 11 v5.5"/>',
    // gövde
    kalkan: '<path d="M12 2.8 l8 3 v6 c0 5 -3.6 8.2 -8 9.4 c-4.4 -1.2 -8 -4.4 -8 -9.4 v-6 z"/>',
    motor: '<path d="M8.5 3 h7 v6 h-7 z"/><path d="M7 9 h10 l-1.5 4 h-7 z"/><path d="M10 13 l2 8 l2 -8"/>',
    zirh: '<path d="M12 2.8 l8 4.6 v9.2 l-8 4.6 l-8 -4.6 v-9.2 z"/><path d="M12 7.5 l4 2.3 v4.4 l-4 2.3 l-4 -2.3 v-4.4 z"/>',
    // pencereler
    durum: '<path d="M2.5 12 h4 l2.5 -6 l4 12 l2.5 -6 h6"/>',
    eylem: '<rect x="2.5" y="8" width="5.5" height="8" rx="1"/><rect x="9.25" y="8" width="5.5" height="8" rx="1"/><rect x="16" y="8" width="5.5" height="8" rx="1"/>',
    gorev: '<path d="M5 21.5 V3.5 M5 4 h12 l-2.5 4 l2.5 4 H5"/>',
    hikaye: '<path d="M12 6 C9.5 4.5 6 4 3 4.5 V19 C6 18.5 9.5 19 12 20.5 C14.5 19 18 18.5 21 19 V4.5 C18 4 14.5 4.5 12 6 Z M12 6 V20.5"/>',
    hedef: '<circle cx="12" cy="12" r="7"/><path d="M12 2 v5 M12 17 v5 M2 12 h5 M17 12 h5"/>',
    mini: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12 L18.4 5.6"/>',
    ganimet: '<path d="M3.5 8 L12 4 l8.5 4 v8.5 L12 20.5 l-8.5 -4 z"/><path d="M3.5 8 L12 12 l8.5 -4 M12 12 v8.5"/>',
    ekip: '<circle cx="8.5" cy="8" r="3.2"/><circle cx="16.5" cy="9.5" r="2.6"/><path d="M2.5 20 c0.6 -4 3 -6 6 -6 s5.4 2 6 6 M14.5 14.6 c3 -0.6 6 1 7 5"/>',
    gemi: '<path d="M12 2.5 l3 6.5 v7 l-3 3.5 l-3 -3.5 v-7 z"/><path d="M9 11 l-6 5 v2.5 l6 -2 M15 11 l6 5 v2.5 l-6 -2"/>',
    yildiz: '<circle cx="4.5" cy="12" r="2"/><circle cx="12" cy="6" r="2"/><circle cx="12" cy="18" r="2"/><circle cx="19.5" cy="12" r="2"/><path d="M6.2 10.8 l4 -3.6 M6.2 13.2 l4 3.6 M13.8 7.2 l4 3.6 M13.8 16.8 l4 -3.6"/>',
    galaksi: '<circle cx="12" cy="12" r="1.6"/><path d="M12 12 C16 12 18 7 14 5 S5 5 4 10 M12 12 C8 12 6 17 10 19 S19 19 20 14"/>',
    sandik: '<path d="M3 10 h18 v10 H3 z M3 10 c0 -4 2 -6 9 -6 s9 2 9 6"/><path d="M10.5 10 v4 h3 v-4"/>',
    tuccar: '<circle cx="12" cy="12" r="9"/><path d="M9 7.5 v9 M9 12 l5.5 -4.5 M10.5 11 l4.5 5.5"/>',
    ayarlar: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5 v3 M12 18.5 v3 M2.5 12 h3 M18.5 12 h3 M5.3 5.3 l2.1 2.1 M16.6 16.6 l2.1 2.1 M5.3 18.7 l2.1 -2.1 M16.6 7.4 l2.1 -2.1"/>',
    god: '<rect x="2.5" y="4" width="19" height="16" rx="2"/><path d="M6.5 9 l3 3 l-3 3 M11.5 15.5 h6"/>',
    kredi: '<circle cx="12" cy="12" r="8.5"/><path d="M14.8 8.2 a4.2 4.2 0 1 0 0 7.6"/>',
    kucult: '<path d="M5 12 h14"/>',
    raptiye: '<path d="M9 3 h6 M10 3 v6 l-3 4 h10 l-3 -4 v-6 M12 13 v8"/>',
    kapat: '<path d="M6 6 l12 12 M18 6 l-12 12"/>',
    dondur: '<path d="M19 12 a7 7 0 1 1 -2.1 -5"/><path d="M17.5 3 v4.2 h-4.2"/>',
    liste: '<path d="M9 6 h11 M9 12 h11 M9 18 h11"/><path d="M4 6 h1 M4 12 h1 M4 18 h1"/>',
    izgara: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
    kanliGuc: '<path d="M12 3 C8 9 6 12 6 15 a6 6 0 0 0 12 0 c0 -3 -2 -6 -6 -12 z"/><path d="M9.5 14.5 l5 -3"/>',
    asiriIvme: '<path d="M4 17 l6 -5 l-6 -5 M11 17 l6 -5 l-6 -5 M19 6 v12"/>',
    cokusKirigi: '<polygon points="12,2 20,9 16,22 8,22 4,9"/><path d="M12 7 v10 M8 12 h8"/>',
    halka: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/>',
    yetenek: '<polygon points="12,2 15,9 22,12 15,15 12,22 9,15 2,12 9,9"/>',
};

export function ikon(ad: string, boy = 18, ek = ''): string {
    const yol = YOL[ad] ?? '<circle cx="12" cy="12" r="6"/>';
    return `<svg class="ikon ${ek}" width="${boy}" height="${boy}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${yol}</svg>`;
}
