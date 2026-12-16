// İstemcinin saf mantık denetimi (shared/oyun/kontrol.ts biçeminde). Tarayıcı gerektiren hiçbir şey burada çalışmaz.
// Çalıştır: cd server && npx tsx ../src/oyun/kontrol.ts

import { SokDalgalari } from '../vfx/BozulmaEffect';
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

// ---------------------------------------------------------------- şok dalgaları
{
    const sd = new SokDalgalari();
    ok(!sd.etkin, 'başta dalga yok');
    for (let i = 0; i < 5; i++) sd.ekle(0.1 * (i + 1), 0.5, 1, 0.5);
    ok(sd.yuva.length === 4 && !sd.yuva.some(y => y.u === 0.1) && sd.yuva.some(y => y.u === 0.5), 'beşinci dalga en eskisinin yerine geçer');
    sd.adim(0.25);
    ok(sd.etkin, 'süresi dolmayan dalga sürer');
    sd.adim(5);
    ok(!sd.etkin, 'sekme gizliyken biriken dt şok dalgasını takılı bırakmaz');
}

console.log(`istemci kontrol tamam: ${sayac} denetim geçti`);
