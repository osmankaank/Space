// İstemcinin saf mantık denetimi (shared/oyun/kontrol.ts biçeminde). Tarayıcı gerektiren hiçbir şey burada çalışmaz.
// Çalıştır: cd server && npx tsx ../src/oyun/kontrol.ts

import { parlaklikOzeti } from '../vfx/kareOlcer';

let sayac = 0;
function ok(kosul: unknown, mesaj: string): void {
    sayac++;
    if (!kosul) throw new Error('KONTROL BAŞARISIZ: ' + mesaj);
}

// ---------------------------------------------------------------- kare ölçümü
{
    const dolu = (v: number) => new Uint8ClampedArray(64).fill(v);
    ok(parlaklikOzeti(dolu(0)).ort === 0, 'siyah kare 0');
    ok(Math.abs(parlaklikOzeti(dolu(128)).ort - 0.2159) < 0.001, 'sRGB doğrusal parlaklığa çevrilir');
    ok(parlaklikOzeti(dolu(255)).patlak === 1, 'patlamış piksel oranı');
}

console.log(`istemci kontrol tamam: ${sayac} denetim geçti`);
