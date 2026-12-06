// Mod anahtarı (YENIDEN_TASARIM §14, Dilim 0): yeni mod varsayılan, eski
// Çöküş modu ?mod=cokus ile açılır. Eski mod uyur, silinmez.

if (new URLSearchParams(location.search).get('mod') === 'cokus') {
    // Eski arayüzün yazı tipleri (Google Fonts) yalnızca eski modda yüklenir.
    for (const [rel, href] of [
        ['preconnect', 'https://fonts.googleapis.com'],
        ['stylesheet', 'https://fonts.googleapis.com/css2?family=Exo+2:wght@300;400;500;600;700&family=Orbitron:wght@400;500;600;700&display=swap'],
    ]) {
        const l = document.createElement('link');
        l.rel = rel;
        l.href = href;
        document.head.appendChild(l);
    }
    document.title = 'ÇÖKÜŞ — Çöküş modu';
    import('../cokus/main');
} else {
    import('./main');
}
