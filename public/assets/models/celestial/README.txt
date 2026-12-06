ÇÖKÜŞ — Gök cisimleri için kendi modellerin
===========================================

Bu klasöre .glb koy, oyun prosedürel görsel yerine onu kullanır. Dosya yoksa
prosedürel görsel kalır; başka bir ayar gerekmez. Oyunu yenilemen yeterli.

Yıldızlar (merkezdeki yıldızın türüne göre):
  star_sari.glb        Sarı Cüce
  star_turuncu.glb     Turuncu Cüce
  star_kizil_dev.glb   Kızıl Dev
  star_beyaz.glb       Beyaz Cüce
  star_mavi.glb        Mavi Dev
  star_notron.glb      Nötron Yıldızı
  star_karadelik.glb   Kara Delik

Gezegenler (türe göre):
  planet_kayalik.glb   planet_corak.glb     planet_volkanik.glb
  planet_buzul.glb     planet_okyanus.glb   planet_gaz.glb

Notlar:
- Boyut önemli değil: model merkezlenir ve gezegenin yarıçapına sığdırılır.
  Halkalı bir model verirsen halka da bu yarıçapa dahil edilir (gövde küçülür).
- Gezegen modelinin temel rengi/dokusu (baseColor map) kullanılır; ışık ve
  atmosfer kenarı oyunun kendi gölgelendiricisinden gelir, yani güneşe bakan
  yüz aydınlık, arkası karanlık olur.
- Yıldız modelinin çevresine oyunun ışık halesi yine eklenir.
