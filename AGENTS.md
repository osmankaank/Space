# ÇÖKÜŞ: projede çalışan yapay zekâ için kurallar

Tarayıcıda oynanan uzay oyunu: DarkOrbit savaşı, Path of Exile parçaları, Elite galaksisi. TypeScript, Three.js, Node + ws. Kullanıcıyla Türkçe konuş;
dosya, yorum ve ad da Türkçe.

## Çalıştır
- `sunucu.bat`: arkadaşlarla (Cloudflare adresi, GOD kapalı). `oyun.bat`: tek kişilik ya da açık sunucuya giriş (GOD açık, F2).
- Geliştirme: `npm --prefix server run dev` (:3003) ve `npm run dev`, sonra `http://localhost:3000/cokus.html`.
- Kullanıcı :3003'te oynuyor olabilir. Denemeyi `OYUN_PORT=4003` ile ayrı sunucuda, `?oyunport=4003` ile yap.
- **Her işin sonunda `python tools/denetim.py`.** Son satır `HEPSI GECTI` değilse iş bitmemiştir.

## Nerede ne var
| Yer | Ne |
|---|---|
| `shared/oyun/` | Oyunun kuralları, 20 Hz, sunucuda koşar; Three.js girmez. `evren.ts` pilot ve sistemler, `dunya.ts` savaş, `parca.ts` ızgara ve parçalar, `denge.ts` sayılar, `hikaye.ts` adımlar ve metin, `kayit.ts` kayıt ve göçler |
| `server/src/` | `OyunServer.ts` bağlantı ve kayıt dosyaları |
| `src/oyun/` | İstemci: `main.ts` döngü, `sahne.ts` çizim, `arayuz/` pencereler, `harita/` galaksi haritası |
| `*/kontrol.ts` | Denetimler; yeni kural yeni denetimle girer |
| `tools/` | `denetim.py`, oynayan bot `oyna.mts`, denge ölçümleri, model ve ses hazırlama, `danis.mjs` |
| `docs/` | `TASARIM.md` kararlar (koddaki § atıfları), `KITAP.md` hikâye, `HATALAR.md` açık hatalar, `SONRA.md` yapılmayacaklar |
| `docs/arsiv/`, `data/` | Git dışı: eski belgeler ve ham modeller; oyuncu kayıtları |

## Bozma
- Karanlık 3B uzay görünüşü, efektler ve çekirdek savaş beğenildi; istenmeden değiştirme.
- Oyunu kolaylaştırma: sınırlar doğal ve serttir. Düşme oranı ve Öz bedeli gevşemez, "10. seviye gerekir" kapısı konmaz.
- `data/oyun/*.json` gerçek kayıtlardır: silme, üstüne yazma. Kayıt biçimi değişirse `kayit.ts`'te sürümü artır ve göç yaz.
- Kod kimlikleri (`demirkor`, `ayaz`, `Sultanhanı`…) kayıtlarda durur, değişmez; yalnız görünen `ad` değişir.
- Çekirdekte özel yuva yoktur; yuva yalnız Gövde ve Bıçak'ta olur.
- DarkOrbit varlığı girmez. Meshy ya da Magnific kredisi sormadan harcanmaz.

## Zevk
- Oturaklı ve tutarlı: çocuksu, utandıran, ucuz görünen (düz küp, küre) hiçbir şey yok. Yeni görünüş önce tek görselle onaylanır.
- Metin: bugünün kısa Türkçesi; jargon, bilmece, şiir, ünlem, orta çağ sözü yok. Metin duvarı ve rastgele kart perk'i yok.
- Pencereler yüzen, yuvarlak köşeli, sürüklenir. Ses yankısız, kokpitin içinden.

## Çalışma biçimi
- Küçük ve cerrahi değişiklik; istenmeyen özellik, soyutlama ve "ileride lazım olur" kodu yok. Hatayı kökünden düzelt.
- Bitti demeden önce oyunda gözle bak. Ölçmediğin şeyi ölçülmüş gibi yazma, bakmadığını söyle.
- `main` hep çalışır. Her iş `is/<kısa-ad>` dalında, denetim geçince ve kullanıcı isteyince birleşir. Push'u kullanıcı ister. `kopus` ayrı bir oyundur, dokunma.

## Claude'a danışma
Claude pahalı ve sınırlıdır: karar ve inceleme içindir, uygulama sende.
1. **Plan:** yeni sistem, denge, kayıt biçimi, birden çok dosyaya yayılan iş ya da iki kez çözemediğin hata varsa, koda başlamadan `node tools/danis.mjs plan "iş, bildiğin dosyalar, denediğin şey"`. Soruyu eksiksiz yaz; işin yarısı soruyu iyi yazmaktır.
2. **Uygula:** plana uy. Plan koda uymuyorsa uydurma, `node tools/danis.mjs devam "gördüğün"`.
3. **İncele:** denetim geçtikten sonra, dal başına bir kez `node tools/danis.mjs incele "ne yapıldı"`. Çıkan sorunları düzelt; yalnız ağır sorun varsa bir kez daha incelet.

Danışma: metin, renk, tek dosyalık düzeltme, dosya arama, denetimin zaten söylediği hata. Cevabı kullanıcıya özetle, saklama.
