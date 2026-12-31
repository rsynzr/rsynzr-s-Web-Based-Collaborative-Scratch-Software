# Tutorial blok library

Daftar ini untuk library bawaan aplikasi, dibaca dengan pembaca library yang sama dengan editor, dari kode terbaru tiap library di GitHub. Versi yang terpasang di server bisa sedikit berbeda.

## Cara memakai

1. Tekan **Libraries**, cari, lalu **Add**. Blok library muncul di akhir daftar blok.
2. Taruh blok **new … called …** di bawah **when Arduino starts**. Ini membuat objek yang dipakai blok lain. Objek yang sudah siap (misalnya IrReceiver) tidak perlu dibuat.
3. Jalankan blok persiapan (**begin** atau **init**) sekali.
4. Pakai blok lainnya. Blok bulat menghasilkan nilai, segi enam menghasilkan benar/salah.

Blok bertanda "lanjutan" untuk pengguna yang sudah membaca dokumentasi library. Library lain yang kamu tambah sendiri mengikuti pola yang sama.

## Adafruit GFX Library

### Adafruit_GFX

| Blok | Fungsi |
|---|---|
| new Adafruit_GFX called gfx w (…) h (…) | Membuat objek Adafruit_GFX dengan pin atau setelan yang diisikan |
| gfx draw pixel x (…) y (…) color (…) | Menggambar satu titik |
| gfx start write | Membuka rangkaian penggambaran |
| gfx write pixel x (…) y (…) color (…) | Titik (dalam rangkaian gambar) |
| gfx write fill rect x (…) y (…) w (…) h (…) color (…) | Kotak berisi (dalam rangkaian gambar) |
| gfx write fastVLine x (…) y (…) h (…) color (…) | Garis tegak (dalam rangkaian gambar) |
| gfx write fastHLine x (…) y (…) w (…) color (…) | Garis mendatar (dalam rangkaian gambar) |
| gfx write line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | Garis (dalam rangkaian gambar) |
| gfx end write | Menutup rangkaian penggambaran |
| gfx clear display | Mengosongkan gambar di memori layar |
| gfx display | Menampilkan isi ke layar (pada LCD: menyalakan tulisan) |
| gfx set rotation r (…) | Memutar layar (0-3) |
| gfx invert display i (…) | Membalik warna layar |
| gfx draw fastVLine x (…) y (…) h (…) color (…) | Menggambar garis tegak |
| gfx draw fastHLine x (…) y (…) w (…) color (…) | Menggambar garis mendatar |
| gfx fill rect x (…) y (…) w (…) h (…) color (…) | Kotak berisi |
| gfx fill screen color (…) | Mewarnai seluruh layar |
| gfx draw line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | Menggambar garis |
| gfx draw rect x (…) y (…) w (…) h (…) color (…) | Menggambar kotak |
| gfx draw circle x0 (…) y0 (…) r (…) color (…) | Menggambar lingkaran |
| gfx draw circle helper x0 (…) y0 (…) r (…) cornername (…) color (…) | Menggambar busur seperempat lingkaran (pembantu) |
| gfx fill circle x0 (…) y0 (…) r (…) color (…) | Lingkaran berisi |
| gfx fill circle helper x0 (…) y0 (…) r (…) cornername (…) delta (…) color (…) | Mengisi sebagian lingkaran (pembantu) |
| gfx fill quarter circle x0 (…) y0 (…) r (…) corners (…) color (…) | Seperempat lingkaran berisi |
| gfx draw ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | Menggambar elips |
| gfx fill ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | Elips berisi |
| gfx draw triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | Menggambar segitiga |
| gfx fill triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | Segitiga berisi |
| gfx draw round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | Menggambar kotak bersudut tumpul |
| gfx fill round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | Kotak tumpul berisi |
| gfx draw rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | Menggambar kotak miring |
| gfx fill rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | Kotak miring berisi |
| gfx draw char x (…) y (…) c (…) color (…) bg (…) size (…) | Menggambar satu huruf |
| gfx set text size sx (…) sy (…) | Ukuran teks |
| gfx set font | Memilih jenis huruf |
| gfx decodeUTF8 c (…) | Menerjemahkan byte teks UTF-8 (menghasilkan nilai) |
| gfx get text size x | Pembesaran teks mendatar (menghasilkan nilai) |
| gfx get text size y | Pembesaran teks tegak (menghasilkan nilai) |
| gfx set cursor x (…) y (…) | Memindahkan posisi tulis (kolom/x, baris/y) |
| gfx set cursor x x (…) | Posisi tulis mendatar |
| gfx set cursor y y (…) | Posisi tulis tegak |

### Adafruit_GFX_Button

| Blok | Fungsi |
|---|---|
| new Adafruit_GFX_Button called gFX_Button | Membuat objek Adafruit_GFX_Button |
| gFX_Button draw button inverted (…) | Menggambar tombol di layar |
| gFX_Button contains x (…) y (…) | Benar jika titik (x,y) ada di dalam tombol (menghasilkan nilai) |
| gFX_Button contains x (…) y (…) | Benar jika titik (x,y) ada di dalam tombol |
| gFX_Button press p (…) | Memberi tahu tombol apakah sedang ditekan |
| gFX_Button just pressed | Benar tepat saat tombol mulai ditekan (menghasilkan nilai) |
| gFX_Button just released | Benar tepat saat tombol dilepas (menghasilkan nilai) |
| gFX_Button is pressed | Benar jika tombol layar sedang ditekan (menghasilkan nilai) |
| gFX_Button get label | Tulisan pada tombol (menghasilkan nilai) |
| gFX_Button set label label (…) | Mengubah tulisan tombol |

### GFXcanvas1

| Blok | Fungsi |
|---|---|
| new GFXcanvas1 called gfXcanvas1 w (…) h (…) | Membuat objek GFXcanvas1 dengan pin atau setelan yang diisikan |
| gfXcanvas1 draw pixel x (…) y (…) color (…) | Menggambar satu titik |
| gfXcanvas1 fill screen color (…) | Mewarnai seluruh layar |
| gfXcanvas1 draw fastVLine x (…) y (…) h (…) color (…) | Menggambar garis tegak |
| gfXcanvas1 draw fastHLine x (…) y (…) w (…) color (…) | Menggambar garis mendatar |
| gfXcanvas1 get pixel x (…) y (…) | Membaca titik pada posisi (x,y) (menghasilkan nilai) |
| gfXcanvas1 start write | Membuka rangkaian penggambaran |
| gfXcanvas1 write pixel x (…) y (…) color (…) | Titik (dalam rangkaian gambar) |
| gfXcanvas1 write fill rect x (…) y (…) w (…) h (…) color (…) | Kotak berisi (dalam rangkaian gambar) |
| gfXcanvas1 write fastVLine x (…) y (…) h (…) color (…) | Garis tegak (dalam rangkaian gambar) |
| gfXcanvas1 write fastHLine x (…) y (…) w (…) color (…) | Garis mendatar (dalam rangkaian gambar) |
| gfXcanvas1 write line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | Garis (dalam rangkaian gambar) |
| gfXcanvas1 end write | Menutup rangkaian penggambaran |
| gfXcanvas1 clear display | Mengosongkan gambar di memori layar |
| gfXcanvas1 display | Menampilkan isi ke layar (pada LCD: menyalakan tulisan) |
| gfXcanvas1 set rotation r (…) | Memutar layar (0-3) |
| gfXcanvas1 invert display i (…) | Membalik warna layar |
| gfXcanvas1 fill rect x (…) y (…) w (…) h (…) color (…) | Kotak berisi |
| gfXcanvas1 draw line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | Menggambar garis |
| gfXcanvas1 draw rect x (…) y (…) w (…) h (…) color (…) | Menggambar kotak |
| gfXcanvas1 draw circle x0 (…) y0 (…) r (…) color (…) | Menggambar lingkaran |
| gfXcanvas1 draw circle helper x0 (…) y0 (…) r (…) cornername (…) color (…) | Menggambar busur seperempat lingkaran (pembantu) |
| gfXcanvas1 fill circle x0 (…) y0 (…) r (…) color (…) | Lingkaran berisi |
| gfXcanvas1 fill circle helper x0 (…) y0 (…) r (…) cornername (…) delta (…) color (…) | Mengisi sebagian lingkaran (pembantu) |
| gfXcanvas1 fill quarter circle x0 (…) y0 (…) r (…) corners (…) color (…) | Seperempat lingkaran berisi |
| gfXcanvas1 draw ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | Menggambar elips |
| gfXcanvas1 fill ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | Elips berisi |
| gfXcanvas1 draw triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | Menggambar segitiga |
| gfXcanvas1 fill triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | Segitiga berisi |
| gfXcanvas1 draw round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | Menggambar kotak bersudut tumpul |
| gfXcanvas1 fill round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | Kotak tumpul berisi |
| gfXcanvas1 draw rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | Menggambar kotak miring |
| gfXcanvas1 fill rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | Kotak miring berisi |
| gfXcanvas1 draw char x (…) y (…) c (…) color (…) bg (…) size (…) | Menggambar satu huruf |
| gfXcanvas1 set text size sx (…) sy (…) | Ukuran teks |
| gfXcanvas1 set font | Memilih jenis huruf |
| gfXcanvas1 decodeUTF8 c (…) | Menerjemahkan byte teks UTF-8 (menghasilkan nilai) |
| gfXcanvas1 get text size x | Pembesaran teks mendatar (menghasilkan nilai) |
| gfXcanvas1 get text size y | Pembesaran teks tegak (menghasilkan nilai) |
| gfXcanvas1 set cursor x (…) y (…) | Memindahkan posisi tulis (kolom/x, baris/y) |
| gfXcanvas1 set cursor x x (…) | Posisi tulis mendatar |

### GFXcanvas8

| Blok | Fungsi |
|---|---|
| new GFXcanvas8 called gfXcanvas8 w (…) h (…) | Membuat objek GFXcanvas8 dengan pin atau setelan yang diisikan |
| gfXcanvas8 draw pixel x (…) y (…) color (…) | Menggambar satu titik |
| gfXcanvas8 fill screen color (…) | Mewarnai seluruh layar |
| gfXcanvas8 draw fastVLine x (…) y (…) h (…) color (…) | Menggambar garis tegak |
| gfXcanvas8 draw fastHLine x (…) y (…) w (…) color (…) | Menggambar garis mendatar |
| gfXcanvas8 get pixel x (…) y (…) | Membaca titik pada posisi (x,y) (menghasilkan nilai) |
| gfXcanvas8 start write | Membuka rangkaian penggambaran |
| gfXcanvas8 write pixel x (…) y (…) color (…) | Titik (dalam rangkaian gambar) |
| gfXcanvas8 write fill rect x (…) y (…) w (…) h (…) color (…) | Kotak berisi (dalam rangkaian gambar) |
| gfXcanvas8 write fastVLine x (…) y (…) h (…) color (…) | Garis tegak (dalam rangkaian gambar) |
| gfXcanvas8 write fastHLine x (…) y (…) w (…) color (…) | Garis mendatar (dalam rangkaian gambar) |
| gfXcanvas8 write line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | Garis (dalam rangkaian gambar) |
| gfXcanvas8 end write | Menutup rangkaian penggambaran |
| gfXcanvas8 clear display | Mengosongkan gambar di memori layar |
| gfXcanvas8 display | Menampilkan isi ke layar (pada LCD: menyalakan tulisan) |
| gfXcanvas8 set rotation r (…) | Memutar layar (0-3) |
| gfXcanvas8 invert display i (…) | Membalik warna layar |
| gfXcanvas8 fill rect x (…) y (…) w (…) h (…) color (…) | Kotak berisi |
| gfXcanvas8 draw line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | Menggambar garis |
| gfXcanvas8 draw rect x (…) y (…) w (…) h (…) color (…) | Menggambar kotak |
| gfXcanvas8 draw circle x0 (…) y0 (…) r (…) color (…) | Menggambar lingkaran |
| gfXcanvas8 draw circle helper x0 (…) y0 (…) r (…) cornername (…) color (…) | Menggambar busur seperempat lingkaran (pembantu) |
| gfXcanvas8 fill circle x0 (…) y0 (…) r (…) color (…) | Lingkaran berisi |
| gfXcanvas8 fill circle helper x0 (…) y0 (…) r (…) cornername (…) delta (…) color (…) | Mengisi sebagian lingkaran (pembantu) |
| gfXcanvas8 fill quarter circle x0 (…) y0 (…) r (…) corners (…) color (…) | Seperempat lingkaran berisi |
| gfXcanvas8 draw ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | Menggambar elips |
| gfXcanvas8 fill ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | Elips berisi |
| gfXcanvas8 draw triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | Menggambar segitiga |
| gfXcanvas8 fill triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | Segitiga berisi |
| gfXcanvas8 draw round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | Menggambar kotak bersudut tumpul |
| gfXcanvas8 fill round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | Kotak tumpul berisi |
| gfXcanvas8 draw rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | Menggambar kotak miring |
| gfXcanvas8 fill rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | Kotak miring berisi |
| gfXcanvas8 draw char x (…) y (…) c (…) color (…) bg (…) size (…) | Menggambar satu huruf |
| gfXcanvas8 set text size sx (…) sy (…) | Ukuran teks |
| gfXcanvas8 set font | Memilih jenis huruf |
| gfXcanvas8 decodeUTF8 c (…) | Menerjemahkan byte teks UTF-8 (menghasilkan nilai) |
| gfXcanvas8 get text size x | Pembesaran teks mendatar (menghasilkan nilai) |
| gfXcanvas8 get text size y | Pembesaran teks tegak (menghasilkan nilai) |
| gfXcanvas8 set cursor x (…) y (…) | Memindahkan posisi tulis (kolom/x, baris/y) |
| gfXcanvas8 set cursor x x (…) | Posisi tulis mendatar |

### GFXcanvas16

| Blok | Fungsi |
|---|---|
| new GFXcanvas16 called gfXcanvas16 w (…) h (…) | Membuat objek GFXcanvas16 dengan pin atau setelan yang diisikan |
| gfXcanvas16 draw pixel x (…) y (…) color (…) | Menggambar satu titik |
| gfXcanvas16 fill screen color (…) | Mewarnai seluruh layar |
| gfXcanvas16 byte swap | Menukar urutan byte warna |
| gfXcanvas16 draw fastVLine x (…) y (…) h (…) color (…) | Menggambar garis tegak |
| gfXcanvas16 draw fastHLine x (…) y (…) w (…) color (…) | Menggambar garis mendatar |
| gfXcanvas16 get pixel x (…) y (…) | Membaca titik pada posisi (x,y) (menghasilkan nilai) |
| gfXcanvas16 start write | Membuka rangkaian penggambaran |
| gfXcanvas16 write pixel x (…) y (…) color (…) | Titik (dalam rangkaian gambar) |
| gfXcanvas16 write fill rect x (…) y (…) w (…) h (…) color (…) | Kotak berisi (dalam rangkaian gambar) |
| gfXcanvas16 write fastVLine x (…) y (…) h (…) color (…) | Garis tegak (dalam rangkaian gambar) |
| gfXcanvas16 write fastHLine x (…) y (…) w (…) color (…) | Garis mendatar (dalam rangkaian gambar) |
| gfXcanvas16 write line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | Garis (dalam rangkaian gambar) |
| gfXcanvas16 end write | Menutup rangkaian penggambaran |
| gfXcanvas16 clear display | Mengosongkan gambar di memori layar |
| gfXcanvas16 display | Menampilkan isi ke layar (pada LCD: menyalakan tulisan) |
| gfXcanvas16 set rotation r (…) | Memutar layar (0-3) |
| gfXcanvas16 invert display i (…) | Membalik warna layar |
| gfXcanvas16 fill rect x (…) y (…) w (…) h (…) color (…) | Kotak berisi |
| gfXcanvas16 draw line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | Menggambar garis |
| gfXcanvas16 draw rect x (…) y (…) w (…) h (…) color (…) | Menggambar kotak |
| gfXcanvas16 draw circle x0 (…) y0 (…) r (…) color (…) | Menggambar lingkaran |
| gfXcanvas16 draw circle helper x0 (…) y0 (…) r (…) cornername (…) color (…) | Menggambar busur seperempat lingkaran (pembantu) |
| gfXcanvas16 fill circle x0 (…) y0 (…) r (…) color (…) | Lingkaran berisi |
| gfXcanvas16 fill circle helper x0 (…) y0 (…) r (…) cornername (…) delta (…) color (…) | Mengisi sebagian lingkaran (pembantu) |
| gfXcanvas16 fill quarter circle x0 (…) y0 (…) r (…) corners (…) color (…) | Seperempat lingkaran berisi |
| gfXcanvas16 draw ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | Menggambar elips |
| gfXcanvas16 fill ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | Elips berisi |
| gfXcanvas16 draw triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | Menggambar segitiga |
| gfXcanvas16 fill triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | Segitiga berisi |
| gfXcanvas16 draw round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | Menggambar kotak bersudut tumpul |
| gfXcanvas16 fill round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | Kotak tumpul berisi |
| gfXcanvas16 draw rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | Menggambar kotak miring |
| gfXcanvas16 fill rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | Kotak miring berisi |
| gfXcanvas16 draw char x (…) y (…) c (…) color (…) bg (…) size (…) | Menggambar satu huruf |
| gfXcanvas16 set text size sx (…) sy (…) | Ukuran teks |
| gfXcanvas16 set font | Memilih jenis huruf |
| gfXcanvas16 decodeUTF8 c (…) | Menerjemahkan byte teks UTF-8 (menghasilkan nilai) |
| gfXcanvas16 get text size x | Pembesaran teks mendatar (menghasilkan nilai) |
| gfXcanvas16 get text size y | Pembesaran teks tegak (menghasilkan nilai) |
| gfXcanvas16 set cursor x (…) y (…) | Memindahkan posisi tulis (kolom/x, baris/y) |

### Adafruit_GrayOLED

| Blok | Fungsi |
|---|---|
| new Adafruit_GrayOLED called grayOLED bpp (…) w (…) h (…) | Membuat objek Adafruit_GrayOLED dengan pin atau setelan yang diisikan |
| grayOLED display | Menampilkan isi ke layar (pada LCD: menyalakan tulisan) |
| grayOLED clear display | Mengosongkan gambar di memori layar |
| grayOLED invert display i (…) | Membalik warna layar |
| grayOLED set contrast contrastlevel (…) | Mengatur kontras |
| grayOLED draw pixel x (…) y (…) color (…) | Menggambar satu titik |
| grayOLED get pixel x (…) y (…) | Membaca titik pada posisi (x,y) (menghasilkan nilai) |
| grayOLED oled command c (…) | Mengirim perintah mentah ke layar (lanjutan) |
| grayOLED start write | Membuka rangkaian penggambaran |
| grayOLED write pixel x (…) y (…) color (…) | Titik (dalam rangkaian gambar) |
| grayOLED write fill rect x (…) y (…) w (…) h (…) color (…) | Kotak berisi (dalam rangkaian gambar) |
| grayOLED write fastVLine x (…) y (…) h (…) color (…) | Garis tegak (dalam rangkaian gambar) |
| grayOLED write fastHLine x (…) y (…) w (…) color (…) | Garis mendatar (dalam rangkaian gambar) |
| grayOLED write line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | Garis (dalam rangkaian gambar) |
| grayOLED end write | Menutup rangkaian penggambaran |
| grayOLED set rotation r (…) | Memutar layar (0-3) |
| grayOLED draw fastVLine x (…) y (…) h (…) color (…) | Menggambar garis tegak |
| grayOLED draw fastHLine x (…) y (…) w (…) color (…) | Menggambar garis mendatar |
| grayOLED fill rect x (…) y (…) w (…) h (…) color (…) | Kotak berisi |
| grayOLED fill screen color (…) | Mewarnai seluruh layar |
| grayOLED draw line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | Menggambar garis |
| grayOLED draw rect x (…) y (…) w (…) h (…) color (…) | Menggambar kotak |
| grayOLED draw circle x0 (…) y0 (…) r (…) color (…) | Menggambar lingkaran |
| grayOLED draw circle helper x0 (…) y0 (…) r (…) cornername (…) color (…) | Menggambar busur seperempat lingkaran (pembantu) |
| grayOLED fill circle x0 (…) y0 (…) r (…) color (…) | Lingkaran berisi |
| grayOLED fill circle helper x0 (…) y0 (…) r (…) cornername (…) delta (…) color (…) | Mengisi sebagian lingkaran (pembantu) |
| grayOLED fill quarter circle x0 (…) y0 (…) r (…) corners (…) color (…) | Seperempat lingkaran berisi |
| grayOLED draw ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | Menggambar elips |
| grayOLED fill ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | Elips berisi |
| grayOLED draw triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | Menggambar segitiga |
| grayOLED fill triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | Segitiga berisi |
| grayOLED draw round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | Menggambar kotak bersudut tumpul |
| grayOLED fill round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | Kotak tumpul berisi |
| grayOLED draw rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | Menggambar kotak miring |
| grayOLED fill rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | Kotak miring berisi |
| grayOLED draw char x (…) y (…) c (…) color (…) bg (…) size (…) | Menggambar satu huruf |
| grayOLED set text size sx (…) sy (…) | Ukuran teks |
| grayOLED set font | Memilih jenis huruf |
| grayOLED decodeUTF8 c (…) | Menerjemahkan byte teks UTF-8 (menghasilkan nilai) |
| grayOLED get text size x | Pembesaran teks mendatar (menghasilkan nilai) |
| grayOLED get text size y | Pembesaran teks tegak (menghasilkan nilai) |

## Adafruit BMP280 Library

### Adafruit_BMP280

| Blok | Fungsi |
|---|---|
| new Adafruit_BMP280 called bmp280 | Membuat objek Adafruit_BMP280 |
| new Adafruit_BMP280 called bmp280 cspin (…) | Membuat objek Adafruit_BMP280 dengan pin atau setelan yang diisikan |
| new Adafruit_BMP280 called bmp280 cspin (…) mosipin (…) misopin (…) sckpin (…) | Membuat objek Adafruit_BMP280 dengan pin atau setelan yang diisikan |
| bmp280 begin addr (…) chipid (…) | Menyiapkan perangkat; jalankan sekali di awal (menghasilkan nilai) |
| bmp280 begin addr (…) chipid (…) | Menyiapkan perangkat; jalankan sekali di awal |
| bmp280 reset | Me-reset perangkat |
| bmp280 get status | Status sensor (menghasilkan nilai) |
| bmp280 sensorID | Kode pengenal chip sensor (menghasilkan nilai) |
| bmp280 read temperature | Suhu (menghasilkan nilai) |
| bmp280 read pressure | Tekanan udara (pascal) (menghasilkan nilai) |
| bmp280 read altitude sea levelh pa (…) | Perkiraan ketinggian (meter) (menghasilkan nilai) |
| bmp280 sea level for altitude altitude (…) atmospheric (…) | Tekanan setara permukaan laut (menghasilkan nilai) |
| bmp280 water boiling point pressure (…) | Titik didih air pada tekanan itu (menghasilkan nilai) |
| bmp280 take forced measurement | Meminta satu kali pengukuran (menghasilkan nilai) |
| bmp280 set sampling mode (…) temp sampling (…) | Mengatur cara sensor mengukur |

## Adafruit BusIO

### Adafruit_BusIO_Register

| Blok | Fungsi |
|---|---|
| new Adafruit_BusIO_Register called busIO_Register genericdevice (…) reg addr (…) | Membuat objek Adafruit_BusIO_Register dengan pin atau setelan yang diisikan |
| new Adafruit_BusIO_Register called busIO_Register spidevice (…) reg addr (…) type (…) | Membuat objek Adafruit_BusIO_Register dengan pin atau setelan yang diisikan |
| new Adafruit_BusIO_Register called busIO_Register i2cdevice (…) spidevice (…) type (…) reg addr (…) | Membuat objek Adafruit_BusIO_Register dengan pin atau setelan yang diisikan |
| busIO_Register read | Membaca data (menghasilkan nilai) |
| busIO_Register read cached | Nilai terakhir yang sudah dibaca (menghasilkan nilai) |
| busIO_Register write value (…) numbytes (…) | Menulis atau mengirim nilai (menghasilkan nilai) |
| busIO_Register write value (…) numbytes (…) | Menulis atau mengirim nilai |
| busIO_Register width | Lebar register (byte) (menghasilkan nilai) |
| busIO_Register set width width (…) | Lebar register (byte) |
| busIO_Register set address address (…) | Mengubah alamat |
| busIO_Register set address width address width (…) | Lebar alamat register |
| busIO_Register print s (…) | Menulis teks |
| busIO_Register println s (…) | Menulis teks lalu pindah baris |

### Adafruit_BusIO_RegisterBits

| Blok | Fungsi |
|---|---|
| new Adafruit_BusIO_RegisterBits called busIO_RegisterBits reg (…) bits (…) shift (…) | Membuat objek Adafruit_BusIO_RegisterBits dengan pin atau setelan yang diisikan |
| busIO_RegisterBits write value (…) | Menulis atau mengirim nilai (menghasilkan nilai) |
| busIO_RegisterBits write value (…) | Menulis atau mengirim nilai |
| busIO_RegisterBits read | Membaca data (menghasilkan nilai) |

### Adafruit_I2CDevice

| Blok | Fungsi |
|---|---|
| new Adafruit_I2CDevice called i2cDevice addr (…) | Membuat objek Adafruit_I2CDevice dengan pin atau setelan yang diisikan |
| i2cDevice address | Alamat I2C perangkat (menghasilkan nilai) |
| i2cDevice begin addr detect (…) | Menyiapkan perangkat; jalankan sekali di awal (menghasilkan nilai) |
| i2cDevice begin addr detect (…) | Menyiapkan perangkat; jalankan sekali di awal |
| i2cDevice end | Menghentikan perangkat atau komunikasi |
| i2cDevice detected | Benar jika perangkat terdeteksi (menghasilkan nilai) |
| i2cDevice set speed desiredclk (…) | Mengatur kecepatan (menghasilkan nilai) |
| i2cDevice set speed desiredclk (…) | Mengatur kecepatan |
| i2cDevice max buffer size | Ukuran penyangga I2C (menghasilkan nilai) |

### Adafruit_SPIDevice

| Blok | Fungsi |
|---|---|
| new Adafruit_SPIDevice called spiDevice cspin (…) freq (…) | Membuat objek Adafruit_SPIDevice dengan pin atau setelan yang diisikan |
| new Adafruit_SPIDevice called spiDevice cspin (…) sck (…) miso (…) mosi (…) | Membuat objek Adafruit_SPIDevice dengan pin atau setelan yang diisikan |
| spiDevice begin | Menyiapkan perangkat; jalankan sekali di awal (menghasilkan nilai) |
| spiDevice begin | Menyiapkan perangkat; jalankan sekali di awal |
| spiDevice transfer send (…) | Kirim dan terima satu byte SPI (menghasilkan nilai) |
| spiDevice begin transaction | Memulai transaksi SPI |
| spiDevice end transaction | Mengakhiri transaksi SPI |
| spiDevice begin transaction with assertingCS | Memulai transaksi SPI sekaligus mengaktifkan CS |
| spiDevice end transaction with deassertingCS | Mengakhiri transaksi SPI dan melepas CS |

## Adafruit NeoPixel

### Adafruit_NeoPixel

| Blok | Fungsi |
|---|---|
| new Adafruit_NeoPixel called neoPixel | Membuat objek Adafruit_NeoPixel |
| new Adafruit_NeoPixel called neoPixel n (…) pin (…) | Membuat objek Adafruit_NeoPixel dengan pin atau setelan yang diisikan |
| neoPixel begin | Menyiapkan perangkat; jalankan sekali di awal (menghasilkan nilai) |
| neoPixel begin | Menyiapkan perangkat; jalankan sekali di awal |
| neoPixel show | Mengirim warna ke strip; wajib setelah mengubah warna |
| neoPixel set pin p (…) | Mengganti pin strip |
| neoPixel set pixel color n (…) r (…) g (…) b (…) | Mewarnai satu lampu (mulai dari 0) |
| neoPixel fill c (…) first (…) | Mengisi banyak lampu dengan satu warna |
| neoPixel set brightness (…) | Mengatur terang |
| neoPixel clear | Mengosongkan tampilan |
| neoPixel update length n (…) | Mengubah jumlah lampu |
| neoPixel can show | Benar jika strip siap menerima tampilan baru (menghasilkan nilai) |
| neoPixel get brightness | Tingkat terang saat ini (menghasilkan nilai) |
| neoPixel get pin | Pin yang dipakai strip (menghasilkan nilai) |
| neoPixel num pixels | Jumlah lampu strip (menghasilkan nilai) |
| neoPixel get pixel color n (…) | Warna lampu ke-n (menghasilkan nilai) |
| neoPixel sine8 x (…) | Nilai gelombang sinus 0-255 (menghasilkan nilai) |
| neoPixel gamma8 x (…) | Koreksi gamma satu nilai terang (menghasilkan nilai) |
| neoPixel Color r (…) g (…) b (…) w (…) | Membuat kode warna dari R, G, B (menghasilkan nilai) |
| neoPixel ColorHSV hue (…) sat (…) | Membuat warna dari rona, kejenuhan, terang (menghasilkan nilai) |
| neoPixel gamma32 x (…) | Koreksi gamma warna agar terlihat alami (menghasilkan nilai) |

## Adafruit SSD1306

### Adafruit_SSD1306

| Blok | Fungsi |
|---|---|
| new Adafruit_SSD1306 called ssd1306 rst pin (…) | Membuat objek Adafruit_SSD1306 dengan pin atau setelan yang diisikan |
| new Adafruit_SSD1306 called ssd1306 w (…) h (…) | Membuat objek Adafruit_SSD1306 dengan pin atau setelan yang diisikan |
| new Adafruit_SSD1306 called ssd1306 dc pin (…) rst pin (…) cs pin (…) | Membuat objek Adafruit_SSD1306 dengan pin atau setelan yang diisikan |
| ssd1306 begin switchvcc (…) i2caddr (…) | Menyiapkan perangkat; jalankan sekali di awal (menghasilkan nilai) |
| ssd1306 begin switchvcc (…) i2caddr (…) | Menyiapkan perangkat; jalankan sekali di awal |
| ssd1306 display | Menampilkan isi ke layar (pada LCD: menyalakan tulisan) |
| ssd1306 clear display | Mengosongkan gambar di memori layar |
| ssd1306 invert display i (…) | Membalik warna layar |
| ssd1306 dim dim (…) | Meredupkan layar |
| ssd1306 draw pixel x (…) y (…) color (…) | Menggambar satu titik |
| ssd1306 draw fastHLine x (…) y (…) w (…) color (…) | Menggambar garis mendatar |
| ssd1306 draw fastVLine x (…) y (…) h (…) color (…) | Menggambar garis tegak |
| ssd1306 startscrollright start (…) stop (…) | Gulir ke kanan |
| ssd1306 startscrollleft start (…) stop (…) | Gulir ke kiri |
| ssd1306 startscrolldiagright start (…) stop (…) | Gulir diagonal kanan |
| ssd1306 startscrolldiagleft start (…) stop (…) | Gulir diagonal kiri |
| ssd1306 stopscroll | Menghentikan gulir |
| ssd1306 ssd1306 command c (…) | Mengirim perintah mentah ke OLED (lanjutan) |
| ssd1306 get pixel x (…) y (…) | Membaca titik pada posisi (x,y) (menghasilkan nilai) |

## Adafruit Unified Sensor

### Adafruit_Sensor

| Blok | Fungsi |
|---|---|
| new Adafruit_Sensor called sensor | Membuat objek Adafruit_Sensor |
| sensor enable auto range enabled (…) | Mengatur jangkauan sensor otomatis |
| sensor print sensor details | Mencetak detail sensor |

## IRremote

### IRrecv

| Blok | Fungsi |
|---|---|
| IrReceiver available | Benar jika ada data masuk (menghasilkan nilai) |
| IrReceiver begin a receive pin (…) a feedbackLEDPin (…) a enableLEDFeedback (…) | Menyiapkan perangkat; jalankan sekali di awal |
| IrReceiver decode | Menerjemahkan sinyal IR; benar jika ada (menghasilkan nilai) |
| IrReceiver is idle | Benar jika penerima IR sedang menganggur (menghasilkan nilai) |
| IrReceiver print activeIRProtocols a serial (…) | Mencetak protokol IR yang aktif |
| IrReceiver printIRResult minimal a serial (…) | Mencetak hasil IR ringkas |
| IrReceiver printIRResult raw formatted a serial (…) a output microseconds instead of ticks (…) | Mencetak data mentah IR |
| IrReceiver printIRResult short a serial (…) a check for record gaps micros (…) | Mencetak hasil IR singkat (menghasilkan nilai) |
| IrReceiver printIRResult short a serial (…) a check for record gaps micros (…) | Mencetak hasil IR singkat |
| IrReceiver printIRSend usage a serial (…) | Mencetak contoh kode untuk mengirim ulang sinyal |
| IrReceiver restart after send | Menyalakan lagi penerima setelah mengirim |
| IrReceiver restart timer a microseconds to add to gap counter (…) | Menyalakan ulang timer penerima |
| IrReceiver restart timer with ticks to add a ticks to add to gap counter (…) | Menyalakan ulang timer dengan koreksi tick |
| IrReceiver resume | Siap menerima sinyal IR berikutnya |
| IrReceiver set receive pin a receive pin (…) | Mengganti pin penerima IR |
| IrReceiver start | Mulai menerima sinyal |
| IrReceiver stop | Berhenti menerima sinyal |
| IrReceiver end | Menghentikan perangkat atau komunikasi |

### IRsend

| Blok | Fungsi |
|---|---|
| IrSender begin a send pin (…) a feedbackLEDPin (…) | Menyiapkan perangkat; jalankan sekali di awal |
| IrSender set send pin a send pin (…) | Mengganti pin pengirim IR |
| IrSender write a protocol (…) a address (…) a command (…) a number of repeats (…) | Menulis atau mengirim nilai (menghasilkan nilai) |
| IrSender write a protocol (…) a address (…) a command (…) a number of repeats (…) | Menulis atau mengirim nilai |
| IrSender send apple a address (…) a command (…) a number of repeats (…) | Mengirim kode remote Apple |
| IrSender sendFAST a command (…) a number of repeats (…) | Mengirim kode protokol FAST |
| IrSender sendJVC a address (…) a command (…) a number of repeats (…) | Mengirim kode remote JVC |
| IrSender send lego power functions a channel (…) a command (…) a do send5 times (…) | Mengirim perintah LEGO Power Functions |
| IrSender sendLG a address (…) a command (…) a number of repeats (…) | Mengirim kode remote LG |
| IrSender sendLGRepeat | Mengirim kode ulang LG |
| IrSender sendLGRaw a raw data (…) a number of repeats (…) | Mengirim data mentah LG |
| IrSender send magi quest a wand id (…) a magnitude (…) | Mengirim kode tongkat MagiQuest |
| IrSender sendNEC a address (…) a command (…) a number of repeats (…) | Mengirim kode remote NEC |
| IrSender sendNEC2 a address (…) a command (…) a number of repeats (…) | Mengirim kode NEC2 |
| IrSender sendNECRepeat | Mengirim kode ulang NEC |
| IrSender sendNECRaw a raw data (…) a number of repeats (…) | Mengirim data mentah NEC |
| IrSender send onkyo a address (…) a command (…) a number of repeats (…) | Mengirim kode Onkyo |
| IrSender send panasonic a address (…) a command (…) a number of repeats (…) | Mengirim kode Panasonic |
| IrSender send pronto a pronto hex string (…) a number of repeats (…) | Mengirim kode format Pronto |
| IrSender send kaseikyo a address (…) a command (…) a number of repeats (…) a vendor code (…) | Mengirim kode Kaseikyo |
| IrSender send kaseikyo Denon a address (…) a command (…) a number of repeats (…) | Mengirim kode Denon (Kaseikyo) |
| IrSender send kaseikyo Sharp a address (…) a command (…) a number of repeats (…) | Mengirim kode Sharp (Kaseikyo) |
| IrSender send kaseikyo JVC a address (…) a command (…) a number of repeats (…) | Mengirim kode JVC (Kaseikyo) |
| IrSender send kaseikyo Mitsubishi a address (…) a command (…) a number of repeats (…) | Mengirim kode Mitsubishi (Kaseikyo) |
| IrSender sendRC5 a address (…) a command (…) a number of repeats (…) | Mengirim kode RC5 (Philips) |
| IrSender sendRC5 marantz a address (…) a command (…) a number of repeats (…) a marantz extension (…) | Mengirim kode RC5 Marantz |
| IrSender sendRC6 a address (…) a command (…) a number of repeats (…) | Mengirim kode RC6 |
| IrSender send samsung a address (…) a command (…) a number of repeats (…) | Mengirim kode Samsung |
| IrSender send sharp a address (…) a command (…) a number of repeats (…) | Mengirim kode Sharp |
| IrSender send sony a address (…) a command (…) a number of repeats (…) | Mengirim kode Sony |
| IrSender send velux a raw data (…) a number of repeats (…) | Mengirim kode Velux |
| IrSender send openLASIR a address (…) a command (…) a number of repeats (…) | Mengirim kode OpenLASIR |

### IRCommandDispatcher

| Blok | Fungsi |
|---|---|
| IRDispatcher init | Menyiapkan perangkat; jalankan sekali di awal |
| IRDispatcher printIRInfo a serial (…) | Mencetak info perintah IR terakhir |
| IRDispatcher check and run suspended blocking commands | Menjalankan perintah IR yang tertunda (menghasilkan nilai) |
| IRDispatcher delay and check for stop a delay millis (…) | Menunggu sambil memeriksa perintah stop dari remote (menghasilkan nilai) |
| IRDispatcher delay and check for stop a delay millis (…) | Menunggu sambil memeriksa perintah stop dari remote |
| IRDispatcher check and call command a call blocking command immediately (…) | Memeriksa perintah IR lalu menjalankan aksinya |
| IRDispatcher printIRCommand string for array index a serial (…) a mapping array index (…) | Mencetak nama perintah IR ke-n |
| IRDispatcher set request to stop received a request to stop received (…) | Menandai ada permintaan berhenti |

### Aircondition_LG

| Blok | Fungsi |
|---|---|
| new Aircondition_LG called aircondition_LG | Membuat objek Aircondition_LG |
| aircondition_LG send command and parameter a command (…) a parameter (…) | Mengirim perintah AC beserta nilainya (menghasilkan nilai) |
| aircondition_LG send command and parameter a command (…) a parameter (…) | Mengirim perintah AC beserta nilainya |
| aircondition_LG set type a is wall type (…) | Memilih jenis AC (dinding atau bukan) |
| aircondition_LG print menu a serial (…) | Mencetak menu perintah AC |
| aircondition_LG sendIRCommand a command (…) | Mengirim perintah AC |
| aircondition_LG send temperature fan speed and mode | Mengirim suhu, kipas, dan mode AC sekaligus |

## DallasTemperature

### DallasTemperature

| Blok | Fungsi |
|---|---|
| new DallasTemperature called dallasTemperature | Membuat objek DallasTemperature |
| new DallasTemperature called dallasTemperature One wire (…) | Membuat objek DallasTemperature dengan pin atau setelan yang diisikan |
| new DallasTemperature called dallasTemperature One wire (…) (…) | Membuat objek DallasTemperature dengan pin atau setelan yang diisikan |
| dallasTemperature set one wire One wire (…) | Memilih jalur 1-Wire |
| dallasTemperature set pullup pin (…) | Pin pembantu pull-up |
| dallasTemperature set resolution (…) | Mengatur ketelitian sensor |
| dallasTemperature get resolution | Ketelitian sensor (bit) (menghasilkan nilai) |
| dallasTemperature to fahrenheit (…) | Celsius ke Fahrenheit (menghasilkan nilai) |
| dallasTemperature get tempCBy index (…) | Suhu (Celsius) sensor ke-n, mulai 0 (menghasilkan nilai) |
| dallasTemperature get tempFBy index (…) | Suhu (Fahrenheit) sensor ke-n (menghasilkan nilai) |
| dallasTemperature raw to celsius (…) | Nilai mentah ke Celsius (menghasilkan nilai) |
| dallasTemperature raw to fahrenheit (…) | Nilai mentah ke Fahrenheit (menghasilkan nilai) |
| dallasTemperature set wait for conversion (…) | Tunggu pengukuran selesai atau tidak |
| dallasTemperature get wait for conversion | Benar jika program menunggu pengukuran selesai (menghasilkan nilai) |
| dallasTemperature request temperatures by index (…) | Meminta sensor ke-n mengukur |
| dallasTemperature set check for conversion (…) | Aktifkan pemeriksaan selesai-ukur |
| dallasTemperature get check for conversion | Benar jika pemeriksaan selesai-ukur aktif (menghasilkan nilai) |
| dallasTemperature is conversion complete | Benar jika pengukuran suhu selesai (menghasilkan nilai) |
| dallasTemperature millis to wait for conversion (…) | Lama pengukuran untuk ketelitian tertentu (menghasilkan nilai) |
| dallasTemperature is parasite power mode | Benar jika sensor memakai daya parasit (menghasilkan nilai) |
| dallasTemperature begin | Menyiapkan perangkat; jalankan sekali di awal |
| dallasTemperature get device count | Jumlah sensor di jalur (menghasilkan nilai) |
| dallasTemperature getDS18 count | Jumlah sensor keluarga DS18 (menghasilkan nilai) |
| dallasTemperature read power supply | Memeriksa jenis daya sensor (menghasilkan nilai) |
| dallasTemperature save scratch pad by index (…) | Menyimpan setelan sensor ke-n (menghasilkan nilai) |
| dallasTemperature save scratch pad by index (…) | Menyimpan setelan sensor ke-n |
| dallasTemperature save scratch pad | Menyimpan setelan ke memori sensor (menghasilkan nilai) |
| dallasTemperature recall scratch pad by index (…) | Memuat setelan sensor ke-n (menghasilkan nilai) |
| dallasTemperature recall scratch pad by index (…) | Memuat setelan sensor ke-n |
| dallasTemperature recall scratch pad | Memuat setelan dari memori sensor (menghasilkan nilai) |
| dallasTemperature set auto save scratch pad (…) | Simpan setelan otomatis atau tidak |
| dallasTemperature get auto save scratch pad | Benar jika setelan disimpan otomatis (menghasilkan nilai) |
| dallasTemperature reset alarm search | Mengulang pencarian alarm dari awal |
| dallasTemperature has alarm | Benar jika ada sensor yang alarm (menghasilkan nilai) |
| dallasTemperature to celsius (…) | Fahrenheit ke Celsius (menghasilkan nilai) |
| dallasTemperature process alarms | Memproses semua alarm sensor |
| dallasTemperature set alarm handler Alarm handler (…) | Memasang fungsi yang dipanggil saat alarm |
| dallasTemperature has alarm handler | Benar jika penangan alarm sudah dipasang (menghasilkan nilai) |
| dallasTemperature set user data by index (…) (…) | Menyimpan data pengguna di sensor |
| dallasTemperature get user data by index (…) | Data pengguna yang tersimpan di sensor (menghasilkan nilai) |

## ArduinoJson

Tidak ada blok khusus. Pakai lewat blok **C++** (`#include` sudah disediakan). Untuk membaca JSON, ada blok bawaan **value (…) in JSON (…)**.

## DHT sensor library

### DHT

| Blok | Fungsi |
|---|---|
| new DHT called dht pin (…) type (…) | Membuat objek DHT dengan pin atau setelan yang diisikan |
| dht begin usec (…) | Menyiapkan perangkat; jalankan sekali di awal |
| dht read temperature S (…) force (…) | Suhu (menghasilkan nilai) |
| dht convert cto f (…) | Celsius ke Fahrenheit (menghasilkan nilai) |
| dht convert fto c (…) | Fahrenheit ke Celsius (menghasilkan nilai) |
| dht compute heat index temperature (…) percent humidity (…) | Menghitung suhu yang terasa dari suhu dan kelembapan (menghasilkan nilai) |
| dht read humidity force (…) | Kelembapan (%) (menghasilkan nilai) |
| dht read force (…) | Membaca data (menghasilkan nilai) |

### DHT_Unified

| Blok | Fungsi |
|---|---|
| new DHT_Unified called dHT_Unified pin (…) type (…) | Membuat objek DHT_Unified dengan pin atau setelan yang diisikan |
| dHT_Unified begin | Menyiapkan perangkat; jalankan sekali di awal |

## ESP32Servo

### Servo

| Blok | Fungsi |
|---|---|
| new Servo called servo | Membuat objek Servo |
| servo attach pin (…) min (…) max (…) | Menghubungkan servo ke pin (menghasilkan nilai) |
| servo attach pin (…) min (…) max (…) | Menghubungkan servo ke pin |
| servo detach | Melepas servo dari pin |
| servo write value (…) | Menulis atau mengirim nilai |
| servo read | Membaca data (menghasilkan nilai) |
| servo attached | Benar jika sudah terhubung ke pin (menghasilkan nilai) |
| servo attached | Benar jika sudah terhubung ke pin |
| servo write microseconds value (…) | Mengatur servo dengan lebar pulsa |
| servo read microseconds | Lebar pulsa servo saat ini (menghasilkan nilai) |
| servo set timer width value (…) | Resolusi timer PWM |
| servo read timer width | Resolusi timer PWM (menghasilkan nilai) |

### ESP32PWM

| Blok | Fungsi |
|---|---|
| new ESP32PWM called esp32pwm variable frequency (…) | Membuat objek ESP32PWM dengan pin atau setelan yang diisikan |
| esp32pwm write duty (…) | Menulis atau mengirim nilai |
| esp32pwm read | Membaca data (menghasilkan nilai) |
| esp32pwm attached | Benar jika sudah terhubung ke pin (menghasilkan nilai) |
| esp32pwm attached | Benar jika sudah terhubung ke pin |

## HX711 Arduino Library

### HX711

| Blok | Fungsi |
|---|---|
| new HX711 called hx711 | Membuat objek HX711 |
| hx711 is ready | Benar jika timbangan siap dibaca (menghasilkan nilai) |
| hx711 set gain gain (…) | Penguatan sinyal timbangan |
| hx711 read average times (…) | Rata-rata nilai mentah (menghasilkan nilai) |
| hx711 get value times (…) | Nilai mentah dikurangi offset (menghasilkan nilai) |
| hx711 get units times (…) | Berat terkalibrasi (rata-rata) (menghasilkan nilai) |
| hx711 tare times (…) | Menolkan timbangan |
| hx711 set scale scale (…) | Mengisi faktor kalibrasi |
| hx711 get scale | Faktor kalibrasi timbangan (menghasilkan nilai) |
| hx711 set offset offset (…) | Mengisi nilai nol |
| hx711 get offset | Nilai nol (offset) timbangan (menghasilkan nilai) |
| hx711 power down | Menidurkan modul timbangan |
| hx711 power up | Membangunkan modul timbangan |

## Keypad

### Key

| Blok | Fungsi |
|---|---|
| new Key called key | Membuat objek Key |
| new Key called key user key char (…) | Membuat objek Key dengan pin atau setelan yang diisikan |
| key key update user key char (…) user state (…) user status (…) | Memperbarui keadaan sebuah tombol keypad |

## LiquidCrystal

### LiquidCrystal

| Blok | Fungsi |
|---|---|
| new LiquidCrystal called liquidCrystal rs (…) enable (…) d0 (…) d1 (…) d2 (…) d3 (…) | Membuat objek LiquidCrystal dengan pin atau setelan yang diisikan |
| liquidCrystal begin cols (…) rows (…) | Menyiapkan perangkat; jalankan sekali di awal |
| liquidCrystal clear | Mengosongkan tampilan |
| liquidCrystal home | Kursor ke pojok kiri atas |
| liquidCrystal print text (…) | Menulis teks |
| liquidCrystal set cursor (…) (…) | Memindahkan posisi tulis (kolom/x, baris/y) |
| liquidCrystal cursor | Menampilkan kursor |
| liquidCrystal no cursor | Menyembunyikan kursor |
| liquidCrystal blink | Kursor berkedip |
| liquidCrystal no blink | Mematikan kedip kursor |
| liquidCrystal display | Menampilkan isi ke layar (pada LCD: menyalakan tulisan) |
| liquidCrystal no display | Menyembunyikan tulisan (isi tetap tersimpan) |
| liquidCrystal autoscroll | Teks bergeser otomatis saat ditulis |
| liquidCrystal no autoscroll | Mematikan geser otomatis |
| liquidCrystal left to right | Teks ditulis dari kiri ke kanan |
| liquidCrystal right to left | Teks ditulis dari kanan ke kiri |
| liquidCrystal scroll display left | Menggeser tampilan ke kiri |
| liquidCrystal scroll display right | Menggeser tampilan ke kanan |
| liquidCrystal set row offsets row1 (…) row2 (…) row3 (…) row4 (…) | Alamat awal tiap baris LCD (lanjutan) |

## LiquidCrystal_I2C

### LiquidCrystal_I2C

| Blok | Fungsi |
|---|---|
| new LiquidCrystal_I2C called liquidCrystal_I2C lcd Addr (…) lcd cols (…) lcd rows (…) | Membuat objek LiquidCrystal_I2C dengan pin atau setelan yang diisikan |
| liquidCrystal_I2C init | Menyiapkan perangkat; jalankan sekali di awal |
| liquidCrystal_I2C begin cols (…) rows (…) | Menyiapkan perangkat; jalankan sekali di awal |
| liquidCrystal_I2C clear | Mengosongkan tampilan |
| liquidCrystal_I2C home | Kursor ke pojok kiri atas |
| liquidCrystal_I2C no display | Menyembunyikan tulisan (isi tetap tersimpan) |
| liquidCrystal_I2C display | Menampilkan isi ke layar (pada LCD: menyalakan tulisan) |
| liquidCrystal_I2C no blink | Mematikan kedip kursor |
| liquidCrystal_I2C blink | Kursor berkedip |
| liquidCrystal_I2C no cursor | Menyembunyikan kursor |
| liquidCrystal_I2C cursor | Menampilkan kursor |
| liquidCrystal_I2C scroll display left | Menggeser tampilan ke kiri |
| liquidCrystal_I2C scroll display right | Menggeser tampilan ke kanan |
| liquidCrystal_I2C left to right | Teks ditulis dari kiri ke kanan |
| liquidCrystal_I2C right to left | Teks ditulis dari kanan ke kiri |
| liquidCrystal_I2C shift increment | Kursor bergerak maju saat menulis |
| liquidCrystal_I2C shift decrement | Kursor bergerak mundur saat menulis |
| liquidCrystal_I2C no backlight | Mematikan lampu latar |
| liquidCrystal_I2C backlight | Menyalakan lampu latar |
| liquidCrystal_I2C autoscroll | Teks bergeser otomatis saat ditulis |
| liquidCrystal_I2C no autoscroll | Mematikan geser otomatis |
| liquidCrystal_I2C create char location (…) charmap (…) | Membuat karakter sendiri untuk LCD |
| liquidCrystal_I2C set cursor (…) (…) | Memindahkan posisi tulis (kolom/x, baris/y) |
| liquidCrystal_I2C print text (…) | Menulis teks |
| liquidCrystal_I2C blink on | Menyalakan kedip kursor |
| liquidCrystal_I2C blink off | Mematikan kedip kursor |
| liquidCrystal_I2C cursor on | Menampilkan kursor |
| liquidCrystal_I2C cursor off | Menyembunyikan kursor |
| liquidCrystal_I2C set backlight new val (…) | Lampu latar hidup atau mati lewat angka |

## MPU6050_light

### MPU6050

| Blok | Fungsi |
|---|---|
| new MPU6050 called mpu6050 | Membuat objek MPU6050 |
| mpu6050 begin gyro config num (…) acc config num (…) | Menyiapkan perangkat; jalankan sekali di awal (menghasilkan nilai) |
| mpu6050 begin gyro config num (…) acc config num (…) | Menyiapkan perangkat; jalankan sekali di awal |
| mpu6050 write data reg (…) data (…) | Menulis register sensor (lanjutan) (menghasilkan nilai) |
| mpu6050 write data reg (…) data (…) | Menulis register sensor (lanjutan) |
| mpu6050 read data reg (…) | Membaca register sensor (lanjutan) (menghasilkan nilai) |
| mpu6050 calc offsets is calc gyro (…) is calc acc (…) | Kalibrasi sensor (harus diam dan datar) |
| mpu6050 calc gyro offsets | Kalibrasi gyro (sensor harus diam) |
| mpu6050 calc acc offsets | Kalibrasi akselerometer (sensor harus diam) |
| mpu6050 set address addr (…) | Mengubah alamat |
| mpu6050 get address | Alamat I2C sensor (menghasilkan nilai) |
| mpu6050 set gyro config config num (…) | Mengatur jangkauan gyro (menghasilkan nilai) |
| mpu6050 set gyro config config num (…) | Mengatur jangkauan gyro |
| mpu6050 set acc config config num (…) | Mengatur jangkauan akselerometer (menghasilkan nilai) |
| mpu6050 set acc config config num (…) | Mengatur jangkauan akselerometer |
| mpu6050 set gyro offsets x (…) y (…) z (…) | Mengisi koreksi gyro |
| mpu6050 set acc offsets x (…) y (…) z (…) | Mengisi koreksi akselerometer |
| mpu6050 set filter gyro coef gyro coeff (…) | Mengatur bobot filter gyro |
| mpu6050 set filter acc coef acc coeff (…) | Mengatur bobot filter akselerometer |
| mpu6050 get gyro xoffset | Koreksi gyro X (menghasilkan nilai) |
| mpu6050 get gyro yoffset | Koreksi gyro Y (menghasilkan nilai) |
| mpu6050 get gyro zoffset | Koreksi gyro Z (menghasilkan nilai) |
| mpu6050 get acc xoffset | Koreksi akselerometer X (menghasilkan nilai) |
| mpu6050 get acc yoffset | Koreksi akselerometer Y (menghasilkan nilai) |
| mpu6050 get acc zoffset | Koreksi akselerometer Z (menghasilkan nilai) |
| mpu6050 get filter gyro coef | Bobot filter gyro (menghasilkan nilai) |
| mpu6050 get filter acc coef | Bobot filter akselerometer (menghasilkan nilai) |
| mpu6050 get temp | Suhu dari sensor (menghasilkan nilai) |
| mpu6050 get acc x | Percepatan sumbu X (menghasilkan nilai) |
| mpu6050 get acc y | Percepatan sumbu Y (menghasilkan nilai) |
| mpu6050 get acc z | Percepatan sumbu Z (menghasilkan nilai) |
| mpu6050 get gyro x | Kecepatan putar sumbu X (menghasilkan nilai) |
| mpu6050 get gyro y | Kecepatan putar sumbu Y (menghasilkan nilai) |
| mpu6050 get gyro z | Kecepatan putar sumbu Z (menghasilkan nilai) |
| mpu6050 get acc angle x | Sudut X dari akselerometer (menghasilkan nilai) |
| mpu6050 get acc angle y | Sudut Y dari akselerometer (menghasilkan nilai) |
| mpu6050 get angle x | Sudut kemiringan X (menghasilkan nilai) |
| mpu6050 get angle y | Sudut kemiringan Y (menghasilkan nilai) |
| mpu6050 get angle z | Sudut putar Z (menghasilkan nilai) |
| mpu6050 fetch data | Mengambil data mentah terbaru dari sensor |
| mpu6050 update | Memperbarui pembacaan; panggil terus di repeat forever |

## OneWire

### OneWire

| Blok | Fungsi |
|---|---|
| new OneWire called oneWire | Membuat objek OneWire |
| new OneWire called oneWire pin (…) | Membuat objek OneWire dengan pin atau setelan yang diisikan |
| oneWire reset | Me-reset perangkat (menghasilkan nilai) |
| oneWire write bit v (…) | Menulis satu bit |
| oneWire read bit | Membaca satu bit (menghasilkan nilai) |
| oneWire write v (…) power (…) | Menulis atau mengirim nilai |
| oneWire read | Membaca data (menghasilkan nilai) |
| oneWire skip | Berbicara ke semua perangkat 1-Wire |
| oneWire depower | Mematikan daya jalur 1-Wire |
| oneWire reset search | Mengulang pencarian perangkat dari awal |

## RTClib

### DateTime

| Blok | Fungsi |
|---|---|
| new DateTime called dateTime iso8601date (…) | Membuat objek DateTime dengan pin atau setelan yang diisikan |
| new DateTime called dateTime date (…) time (…) | Membuat objek DateTime dengan pin atau setelan yang diisikan |
| new DateTime called dateTime year (…) month (…) day (…) | Membuat objek DateTime dengan pin atau setelan yang diisikan |
| dateTime is valid | Benar jika tanggal dan jam masuk akal (menghasilkan nilai) |
| dateTime year | Tahun (menghasilkan nilai) |
| dateTime month | Bulan (menghasilkan nilai) |
| dateTime day | Tanggal (hari dalam bulan) (menghasilkan nilai) |
| dateTime hour | Jam (0-23) (menghasilkan nilai) |
| dateTime twelve hour | Jam format 12 (menghasilkan nilai) |
| dateTime isPM | Benar jika sudah lewat tengah hari (menghasilkan nilai) |
| dateTime minute | Menit (menghasilkan nilai) |
| dateTime second | Detik (menghasilkan nilai) |
| dateTime day of the week | Hari dalam minggu (0 = Minggu) (menghasilkan nilai) |
| dateTime secondstime | Detik sejak tahun 2000 (menghasilkan nilai) |
| dateTime unixtime | Detik sejak 1970 (menghasilkan nilai) |
| dateTime timestamp opt (…) | Waktu sebagai teks (menghasilkan nilai) |

### TimeSpan

| Blok | Fungsi |
|---|---|
| new TimeSpan called timeSpan copy (…) | Membuat objek TimeSpan dengan pin atau setelan yang diisikan |
| new TimeSpan called timeSpan days (…) hours (…) minutes (…) seconds (…) | Membuat objek TimeSpan dengan pin atau setelan yang diisikan |
| timeSpan days | Jumlah hari dalam selang waktu (menghasilkan nilai) |
| timeSpan hours | Jumlah jam dalam selang waktu (menghasilkan nilai) |
| timeSpan minutes | Jumlah menit dalam selang waktu (menghasilkan nilai) |
| timeSpan seconds | Jumlah detik dalam selang waktu (menghasilkan nilai) |
| timeSpan totalseconds | Selang waktu total dalam detik (menghasilkan nilai) |

### RTC_DS1307

| Blok | Fungsi |
|---|---|
| new RTC_DS1307 called rTC_DS1307 | Membuat objek RTC_DS1307 |
| rTC_DS1307 begin | Menyiapkan perangkat; jalankan sekali di awal (menghasilkan nilai) |
| rTC_DS1307 begin | Menyiapkan perangkat; jalankan sekali di awal |
| rTC_DS1307 adjust dt (…) | Menyetel waktu jam |
| rTC_DS1307 isrunning | Benar (bukan 0) jika jam berjalan (menghasilkan nilai) |
| rTC_DS1307 read sqw pin mode | Mode pin gelombang kotak (menghasilkan nilai) |
| rTC_DS1307 write sqw pin mode mode (…) | Mengatur pin gelombang kotak |
| rTC_DS1307 readnvram address (…) | Membaca memori cadangan jam (menghasilkan nilai) |
| rTC_DS1307 writenvram address (…) data (…) | Menulis memori cadangan jam |

### RTC_DS3231

| Blok | Fungsi |
|---|---|
| new RTC_DS3231 called rTC_DS3231 | Membuat objek RTC_DS3231 |
| rTC_DS3231 begin | Menyiapkan perangkat; jalankan sekali di awal (menghasilkan nilai) |
| rTC_DS3231 begin | Menyiapkan perangkat; jalankan sekali di awal |
| rTC_DS3231 adjust dt (…) | Menyetel waktu jam |
| rTC_DS3231 read sqw pin mode | Mode pin gelombang kotak (menghasilkan nilai) |
| rTC_DS3231 write sqw pin mode mode (…) | Mengatur pin gelombang kotak |
| rTC_DS3231 set alarm1 dt (…) alarm mode (…) | Menyetel alarm 1 (menghasilkan nilai) |
| rTC_DS3231 set alarm1 dt (…) alarm mode (…) | Menyetel alarm 1 |
| rTC_DS3231 set alarm2 dt (…) alarm mode (…) | Menyetel alarm 2 (menghasilkan nilai) |
| rTC_DS3231 set alarm2 dt (…) alarm mode (…) | Menyetel alarm 2 |
| rTC_DS3231 disable alarm alarm num (…) | Mematikan alarm |
| rTC_DS3231 clear alarm alarm num (…) | Menghapus tanda alarm |
| rTC_DS3231 alarm fired alarm num (…) | Benar jika alarm sudah berbunyi (menghasilkan nilai) |
| rTC_DS3231 alarm fired alarm num (…) | Benar jika alarm sudah berbunyi |
| rTC_DS3231 get temperature | Suhu chip jam (menghasilkan nilai) |
| rTC_DS3231 lost power | Benar jika jam sempat kehilangan daya (perlu disetel ulang) (menghasilkan nilai) |
| rTC_DS3231 enable32 k | Menyalakan keluaran 32 kHz |
| rTC_DS3231 disable32 k | Mematikan keluaran 32 kHz |
| rTC_DS3231 is enabled32 k | Benar jika keluaran 32 kHz aktif (menghasilkan nilai) |

### RTC_PCF8523

| Blok | Fungsi |
|---|---|
| new RTC_PCF8523 called rTC_PCF8523 | Membuat objek RTC_PCF8523 |
| rTC_PCF8523 begin | Menyiapkan perangkat; jalankan sekali di awal (menghasilkan nilai) |
| rTC_PCF8523 begin | Menyiapkan perangkat; jalankan sekali di awal |
| rTC_PCF8523 adjust dt (…) | Menyetel waktu jam |
| rTC_PCF8523 isrunning | Benar (bukan 0) jika jam berjalan (menghasilkan nilai) |
| rTC_PCF8523 read sqw pin mode | Mode pin gelombang kotak (menghasilkan nilai) |
| rTC_PCF8523 write sqw pin mode mode (…) | Mengatur pin gelombang kotak |
| rTC_PCF8523 lost power | Benar jika jam sempat kehilangan daya (perlu disetel ulang) (menghasilkan nilai) |
| rTC_PCF8523 initialized | Benar jika jam sudah pernah disetel (menghasilkan nilai) |
| rTC_PCF8523 initialized | Benar jika jam sudah pernah disetel |
| rTC_PCF8523 enable second timer | Menyalakan timer per detik |
| rTC_PCF8523 disable second timer | Mematikan timer per detik |
| rTC_PCF8523 enable countdown timer clk freq (…) num periods (…) low pulse width (…) | Menyalakan timer hitung mundur |
| rTC_PCF8523 disable countdown timer | Mematikan timer hitung mundur |
| rTC_PCF8523 deconfigure all timers | Mematikan semua timer jam |
| rTC_PCF8523 calibrate mode (…) offset (…) | Mengoreksi ketepatan jam |

### RTC_PCF8563

| Blok | Fungsi |
|---|---|
| new RTC_PCF8563 called rTC_PCF8563 | Membuat objek RTC_PCF8563 |
| rTC_PCF8563 begin | Menyiapkan perangkat; jalankan sekali di awal (menghasilkan nilai) |
| rTC_PCF8563 begin | Menyiapkan perangkat; jalankan sekali di awal |
| rTC_PCF8563 adjust dt (…) | Menyetel waktu jam |
| rTC_PCF8563 isrunning | Benar (bukan 0) jika jam berjalan (menghasilkan nilai) |
| rTC_PCF8563 read sqw pin mode | Mode pin gelombang kotak (menghasilkan nilai) |
| rTC_PCF8563 write sqw pin mode mode (…) | Mengatur pin gelombang kotak |
| rTC_PCF8563 lost power | Benar jika jam sempat kehilangan daya (perlu disetel ulang) (menghasilkan nilai) |

## Servo

### Servo

| Blok | Fungsi |
|---|---|
| new Servo called servo | Membuat objek Servo |
| servo attach pin (…) min (…) max (…) | Menghubungkan servo ke pin (menghasilkan nilai) |
| servo attach pin (…) min (…) max (…) | Menghubungkan servo ke pin |
| servo detach | Melepas servo dari pin |
| servo write value (…) | Menulis atau mengirim nilai |
| servo read | Membaca data (menghasilkan nilai) |
| servo attached | Benar jika sudah terhubung ke pin (menghasilkan nilai) |
| servo attached | Benar jika sudah terhubung ke pin |
| servo write microseconds value (…) | Mengatur servo dengan lebar pulsa |
| servo read microseconds | Lebar pulsa servo saat ini (menghasilkan nilai) |

## Stepper

### Stepper

| Blok | Fungsi |
|---|---|
| new Stepper called stepper number of steps (…) motor pin 1 (…) motor pin 2 (…) | Membuat objek Stepper dengan pin atau setelan yang diisikan |
| new Stepper called stepper number of steps (…) motor pin 1 (…) motor pin 2 (…) motor pin 3 (…) motor pin 4 (…) | Membuat objek Stepper dengan pin atau setelan yang diisikan |
| new Stepper called stepper number of steps (…) motor pin 1 (…) motor pin 2 (…) motor pin 3 (…) motor pin 4 (…) motor pin 5 (…) | Membuat objek Stepper dengan pin atau setelan yang diisikan |
| stepper step number of steps (…) | Memutar sekian langkah (negatif = balik) |
| stepper set speed what speed (…) | Mengatur kecepatan |
| stepper version | Versi library (menghasilkan nilai) |

## TM1637

### TM1637Display

| Blok | Fungsi |
|---|---|
| new TM1637Display called tm1637Display pin clk (…) pinDIO (…) | Membuat objek TM1637Display dengan pin atau setelan yang diisikan |
| tm1637Display set brightness brightness (…) on (…) | Mengatur terang |
| tm1637Display clear | Mengosongkan tampilan |
| tm1637Display show number dec num (…) leading zero (…) | Menampilkan angka desimal |
| tm1637Display show number dec ex num (…) dots (…) | Menampilkan angka dengan titik atau titik dua |
| tm1637Display show number hex ex num (…) dots (…) | Menampilkan angka heksadesimal |
| tm1637Display encode digit digit (…) | Pola segmen untuk satu angka (menghasilkan nilai) |

## PubSubClient

### PubSubClient

| Blok | Fungsi |
|---|---|
| new PubSubClient called pubSubClient | Membuat objek PubSubClient |
| new PubSubClient called pubSubClient client (…) | Membuat objek PubSubClient dengan pin atau setelan yang diisikan |
| new PubSubClient called pubSubClient (…) (…) client (…) | Membuat objek PubSubClient dengan pin atau setelan yang diisikan |
| pubSubClient connect id (…) user (…) pass (…) | Menyambung ke server MQTT (menghasilkan nilai) |
| pubSubClient connect id (…) user (…) pass (…) | Menyambung ke server MQTT |
| pubSubClient disconnect | Memutus sambungan |
| pubSubClient publish topic (…) payload (…) retained (…) | Mengirim pesan MQTT (menghasilkan nilai) |
| pubSubClient publish topic (…) payload (…) retained (…) | Mengirim pesan MQTT |
| pubSubClient publish P topic (…) payload (…) retained (…) | Mengirim pesan MQTT dari memori program (menghasilkan nilai) |
| pubSubClient publish P topic (…) payload (…) retained (…) | Mengirim pesan MQTT dari memori program |
| pubSubClient begin publish topic (…) plength (…) retained (…) | Memulai pengiriman pesan MQTT panjang (menghasilkan nilai) |
| pubSubClient begin publish topic (…) plength (…) retained (…) | Memulai pengiriman pesan MQTT panjang |
| pubSubClient end publish | Menyelesaikan pengiriman pesan panjang (menghasilkan nilai) |
| pubSubClient subscribe topic (…) qos (…) | Berlangganan topik MQTT (menghasilkan nilai) |
| pubSubClient subscribe topic (…) qos (…) | Berlangganan topik MQTT |
| pubSubClient unsubscribe topic (…) | Berhenti berlangganan topik (menghasilkan nilai) |
| pubSubClient unsubscribe topic (…) | Berhenti berlangganan topik |
| pubSubClient loop | Menjaga sambungan MQTT; panggil terus di repeat forever (menghasilkan nilai) |
| pubSubClient loop | Menjaga sambungan MQTT; panggil terus di repeat forever |
| pubSubClient connected | Benar jika masih tersambung (menghasilkan nilai) |
| pubSubClient connected | Benar jika masih tersambung |
| pubSubClient set server domain (…) port (…) | Alamat dan port server MQTT |
| pubSubClient set client client (…) | Memasang koneksi jaringan untuk MQTT |
| pubSubClient set stream stream (…) | Aliran tujuan isi pesan masuk |
| pubSubClient set keep alive keep alive (…) | Selang detak sambungan MQTT |
| pubSubClient set buffer size size (…) | Ukuran penyangga pesan MQTT (menghasilkan nilai) |
| pubSubClient set buffer size size (…) | Ukuran penyangga pesan MQTT |
| pubSubClient set socket timeout timeout (…) | Batas waktu tunggu jaringan |

## MFRC522

### MFRC522

| Blok | Fungsi |
|---|---|
| new MFRC522 called mfrc522 | Membuat objek MFRC522 |
| new MFRC522 called mfrc522 reset power down pin (…) | Membuat objek MFRC522 dengan pin atau setelan yang diisikan |
| new MFRC522 called mfrc522 chip select pin (…) reset power down pin (…) | Membuat objek MFRC522 dengan pin atau setelan yang diisikan |
| mfrc522 PCD Write register reg (…) value (…) | Menulis register pembaca (lanjutan) |
| mfrc522 PCD Read register reg (…) | Membaca register pembaca (lanjutan) (menghasilkan nilai) |
| mfrc522 PCD Set register bit mask reg (…) mask (…) | Menyalakan bit register pembaca (lanjutan) |
| mfrc522 PCD Clear register bit mask reg (…) mask (…) | Mematikan bit register pembaca (lanjutan) |
| mfrc522 PCD Init chip select pin (…) reset power down pin (…) | Menyiapkan pembaca; jalankan sekali di awal |
| mfrc522 PCD Reset | Me-reset pembaca |
| mfrc522 PCD Antenna on | Menyalakan antena pembaca |
| mfrc522 PCD Antenna off | Mematikan antena pembaca |
| mfrc522 PCD Get antenna gain | Membaca penguatan antena (menghasilkan nilai) |
| mfrc522 PCD Set antenna gain mask (…) | Mengatur penguatan antena |
| mfrc522 PCD Perform self test | Uji diri pembaca; benar jika lolos (menghasilkan nilai) |
| mfrc522 PCD Soft power down | Menidurkan pembaca |
| mfrc522 PCD Soft power up | Membangunkan pembaca |
| mfrc522 PICC Select uid (…) valid bits (…) | Memilih kartu untuk diajak bicara (menghasilkan nilai) |
| mfrc522 PICC Halt a | Menidurkan kartu setelah selesai dibaca (menghasilkan nilai) |
| mfrc522 PCD Authenticate command (…) block addr (…) key (…) uid (…) | Login ke sektor kartu dengan kunci (menghasilkan nilai) |
| mfrc522 PCD Stop crypto1 | Mengakhiri sesi terenkripsi setelah login |
| mfrc522 MIFARE Increment block addr (…) delta (…) | Menambah nilai tersimpan di blok kartu (menghasilkan nilai) |
| mfrc522 MIFARE Set value block addr (…) value (…) | Menulis nilai angka ke blok kartu (menghasilkan nilai) |
| mfrc522 Get status code name code (…) | Nama teks dari kode status |
| mfrc522 PICC Get type sak (…) | Jenis kartu (angka) (menghasilkan nilai) |
| mfrc522 PICC Get type name type (…) | Nama jenis kartu |
| mfrc522 PCD Dump version to serial | Mencetak versi chip pembaca ke Serial |
| mfrc522 PICC Dump to serial uid (…) | Mencetak info dan isi kartu |
| mfrc522 PICC Dump details to serial uid (…) | Mencetak info kartu ke Serial |
| mfrc522 PICC Dump mifare classic to serial uid (…) picc type (…) key (…) | Mencetak seluruh isi MIFARE Classic |
| mfrc522 PICC Dump mifare classic sector to serial uid (…) key (…) sector (…) | Mencetak satu sektor kartu MIFARE Classic |
| mfrc522 PICC Dump mifare ultralight to serial | Mencetak isi MIFARE Ultralight |
| mfrc522 MIFARE Open uid backdoor log errors (…) | Membuka akses khusus kartu tiruan untuk ubah UID (lanjutan, berisiko merusak kartu) (menghasilkan nilai) |
| mfrc522 MIFARE Open uid backdoor log errors (…) | Membuka akses khusus kartu tiruan untuk ubah UID (lanjutan, berisiko merusak kartu) |
| mfrc522 MIFARE Unbrick uid sector log errors (…) | Memperbaiki sektor UID kartu tiruan yang rusak (lanjutan) (menghasilkan nilai) |
| mfrc522 MIFARE Unbrick uid sector log errors (…) | Memperbaiki sektor UID kartu tiruan yang rusak (lanjutan) |
| mfrc522 PICC Is new card present | Benar jika ada kartu baru ditempel (menghasilkan nilai) |
| mfrc522 PICC Read card serial | Membaca UID kartu; benar jika berhasil (menghasilkan nilai) |

### MFRC522Extended

| Blok | Fungsi |
|---|---|
| new MFRC522Extended called mfrc522Extended | Membuat objek MFRC522Extended |
| new MFRC522Extended called mfrc522Extended rst (…) | Membuat objek MFRC522Extended dengan pin atau setelan yang diisikan |
| new MFRC522Extended called mfrc522Extended ss (…) rst (…) | Membuat objek MFRC522Extended dengan pin atau setelan yang diisikan |
| mfrc522Extended PCD Write register reg (…) value (…) | Menulis register pembaca (lanjutan) |
| mfrc522Extended PCD Read register reg (…) | Membaca register pembaca (lanjutan) (menghasilkan nilai) |
| mfrc522Extended PCD Set register bit mask reg (…) mask (…) | Menyalakan bit register pembaca (lanjutan) |
| mfrc522Extended PCD Clear register bit mask reg (…) mask (…) | Mematikan bit register pembaca (lanjutan) |
| mfrc522Extended PCD Init chip select pin (…) reset power down pin (…) | Menyiapkan pembaca; jalankan sekali di awal |
| mfrc522Extended PCD Reset | Me-reset pembaca |
| mfrc522Extended PCD Antenna on | Menyalakan antena pembaca |
| mfrc522Extended PCD Antenna off | Mematikan antena pembaca |
| mfrc522Extended PCD Get antenna gain | Membaca penguatan antena (menghasilkan nilai) |
| mfrc522Extended PCD Set antenna gain mask (…) | Mengatur penguatan antena |
| mfrc522Extended PCD Perform self test | Uji diri pembaca; benar jika lolos (menghasilkan nilai) |
| mfrc522Extended PCD Soft power down | Menidurkan pembaca |
| mfrc522Extended PCD Soft power up | Membangunkan pembaca |
| mfrc522Extended PICC Select uid (…) valid bits (…) | Memilih kartu untuk diajak bicara (menghasilkan nilai) |
| mfrc522Extended PICC Halt a | Menidurkan kartu setelah selesai dibaca (menghasilkan nilai) |
| mfrc522Extended PICC PPS send bit rate (…) receive bit rate (…) | Menyepakati kecepatan komunikasi dengan kartu (menghasilkan nilai) |
| mfrc522Extended TCL Transceive send (…) back (…) | Kirim dan terima data ISO 14443-4 (menghasilkan nilai) |
| mfrc522Extended TCL TransceiveRBlock tag (…) ack (…) | Mengirim blok konfirmasi ISO 14443-4 (menghasilkan nilai) |
| mfrc522Extended TCL Deselect tag (…) | Melepas kartu ISO 14443-4 (menghasilkan nilai) |
| mfrc522Extended PCD Authenticate command (…) block addr (…) key (…) uid (…) | Login ke sektor kartu dengan kunci (menghasilkan nilai) |
| mfrc522Extended PCD Stop crypto1 | Mengakhiri sesi terenkripsi setelah login |
| mfrc522Extended MIFARE Increment block addr (…) delta (…) | Menambah nilai tersimpan di blok kartu (menghasilkan nilai) |
| mfrc522Extended MIFARE Set value block addr (…) value (…) | Menulis nilai angka ke blok kartu (menghasilkan nilai) |
| mfrc522Extended Get status code name code (…) | Nama teks dari kode status |
| mfrc522Extended PICC Get type tag (…) | Jenis kartu (angka) (menghasilkan nilai) |
| mfrc522Extended PICC Get type name type (…) | Nama jenis kartu |
| mfrc522Extended PCD Dump version to serial | Mencetak versi chip pembaca ke Serial |
| mfrc522Extended PICC Dump to serial tag (…) | Mencetak info dan isi kartu |
| mfrc522Extended PICC Dump details to serial tag (…) | Mencetak info kartu ke Serial |
| mfrc522Extended PICC Dump mifare classic to serial uid (…) picc type (…) key (…) | Mencetak seluruh isi MIFARE Classic |
| mfrc522Extended PICC Dump mifare classic sector to serial uid (…) key (…) sector (…) | Mencetak satu sektor kartu MIFARE Classic |
| mfrc522Extended PICC Dump mifare ultralight to serial | Mencetak isi MIFARE Ultralight |
| mfrc522Extended PICC DumpISO14443 4 tag (…) | Mencetak info kartu ISO 14443-4 |
| mfrc522Extended MIFARE Open uid backdoor log errors (…) | Membuka akses khusus kartu tiruan untuk ubah UID (lanjutan, berisiko merusak kartu) (menghasilkan nilai) |
| mfrc522Extended MIFARE Open uid backdoor log errors (…) | Membuka akses khusus kartu tiruan untuk ubah UID (lanjutan, berisiko merusak kartu) |
| mfrc522Extended MIFARE Unbrick uid sector log errors (…) | Memperbaiki sektor UID kartu tiruan yang rusak (lanjutan) (menghasilkan nilai) |
| mfrc522Extended MIFARE Unbrick uid sector log errors (…) | Memperbaiki sektor UID kartu tiruan yang rusak (lanjutan) |
| mfrc522Extended PICC Is new card present | Benar jika ada kartu baru ditempel (menghasilkan nilai) |
| mfrc522Extended PICC Read card serial | Membaca UID kartu; benar jika berhasil (menghasilkan nilai) |
