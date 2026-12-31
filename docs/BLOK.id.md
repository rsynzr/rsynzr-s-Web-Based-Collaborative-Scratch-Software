# Tutorial blok Arduino

Penjelasan tiap blok di editor Arduino. Tulisan blok dibiarkan bahasa Inggris supaya sama dengan di layar. (…) adalah lubang isian, […] adalah menu pilihan.

Blok dari library tambahan ada di [BLOK-LIBRARY.md](BLOK-LIBRARY.md).

## Mulai: program pertama

1. Pilih papan di bagian atas.
2. Tarik "when Arduino starts" atau "repeat forever".
3. Sambungkan blok di bawahnya.
4. Tekan Check untuk memeriksa, atau Simulator untuk mencoba tanpa papan.
5. Tekan Upload to board.

## Events: kapan program jalan

Semua program dimulai dari blok bertopi di sini. Tarik "when Arduino starts", lalu sambung blok lain di bawahnya.

| Blok | Fungsi |
|---|---|
| when Arduino starts | Titik mulai program. Blok di bawahnya jalan sekali saat papan dinyalakan atau di-reset. Taruh pengaturan awal di sini. |
| repeat forever | Blok di bawahnya diulang terus selama papan menyala. |
| every (…) [seconds / milliseconds / minutes] | Jalan berkala tiap selang waktu, tanpa menghentikan tumpukan lain. Pakai ini (bukan wait) kalau mau beberapa hal jalan bersamaan. |
| when button on pin (…) is [pressed / released] | Jalan saat tombol ditekan atau dilepas. Pasang tombol antara pin dan GND, tanpa resistor. |
| when (…) becomes true | Jalan sekali setiap kondisi berubah dari salah menjadi benar. |
| when serial message arrives | Jalan saat ada satu baris teks dikirim dari tab Serial. |
| serial message | Isi pesan Serial terakhir yang diterima. |
| when pin (…) [rises / falls / changes], right away | Langsung memotong program saat pin berubah. Isi harus pendek dan jangan pakai wait. |

## Control: urutan dan keputusan

Coba: "repeat forever" lalu "turn LED on", "wait 1", "turn LED off", "wait 1". Hasilnya LED berkedip.

| Blok | Fungsi |
|---|---|
| wait (…) seconds | Berhenti sejenak (detik). |
| wait (…) milliseconds | Berhenti sejenak (milidetik; 1000 = 1 detik). |
| repeat (…) {…} | Mengulang isinya sebanyak N kali. |
| forever {…} | Mengulang isinya tanpa henti. Blok setelahnya tidak akan jalan. |
| count (…) from (…) to (…) by (…) {…} | Mengulang sambil menghitung dari A ke B dengan langkah tertentu; angkanya ada di variabel. |
| if (…) then {…} | Menjalankan isi hanya jika kondisi benar. |
| if (…) then {…} else {…} | Jika benar jalankan bagian atas, jika salah jalankan bagian else. |
| wait until (…) | Menunggu sampai kondisi benar. |
| repeat until (…) {…} | Mengulang sampai kondisi menjadi benar. |
| while (…) {…} | Mengulang selama kondisi masih benar. |
| leave this loop | Keluar dari pengulangan terdekat (di luar pengulangan: keluar dari tumpukan). |
| stop the program | Menghentikan program sampai papan di-reset. |
| restart the board | Menyalakan ulang papan. |

## Pins: baca dan tulis pin

Untuk komponen yang tidak punya blok khusus.

| Blok | Fungsi |
|---|---|
| set pin (…) to [HIGH / LOW] | Membuat pin HIGH (nyala) atau LOW (mati). |
| flip pin (…) | Membalik keadaan pin: nyala jadi mati dan sebaliknya. |
| set PWM pin (…) to (…) | Memberi daya bertingkat 0 (mati) sampai 255 (penuh). |
| pin (…) is HIGH? | Benar jika pin terbaca HIGH. |
| analog pin (…) | Membaca nilai analog, 0 sampai 1023. |
| use pin (…) as [input with pull-up / input / output] | Mengatur mode pin secara manual. Biasanya tidak perlu. |
| length of [HIGH / LOW] pulse on pin (…) (µs) | Mengukur lama pulsa pada pin, dalam mikrodetik. |

## Lights: LED dan NeoPixel

Untuk strip, pasang dulu "NeoPixel strip on pin", baru blok warnanya.

| Blok | Fungsi |
|---|---|
| turn LED on pin (…) [on / off] | Menyalakan atau mematikan LED. |
| blink LED on pin (…) (…) times | Mengedipkan LED sebanyak N kali. |
| set LED on pin (…) to (…) % brightness | Mengatur terang LED 0-100% (perlu pin PWM). |
| fade LED on pin (…) from (…) to (…) % in (…) seconds | Mengubah terang LED pelan-pelan dari A% ke B% selama N detik. |
| set RGB LED (…) (…) (…) to (…) | Memberi warna pada LED RGB common cathode (kaki terpanjang ke GND). |
| NeoPixel strip on pin (…) with (…) lights | Memberi tahu pin dan jumlah lampu strip NeoPixel. Cukup sekali. |
| set light (…) to (…) | Mewarnai satu lampu; lampu pertama nomor 1. |
| set all lights to (…) | Mewarnai semua lampu. |
| show a rainbow, shifted by (…) | Menampilkan pelangi. Ubah geserannya 0-100 agar berputar. |
| set strip brightness to (…) % | Mengatur terang seluruh strip. |
| turn all lights off | Mematikan semua lampu strip. |
| (…) | Memilih warna. |
| red (…) green (…) blue (…) | Membuat warna dari merah, hijau, biru (0-255). |
| rainbow colour (…) | Warna pelangi ke-N (0-100). |

## Displays: layar

LCD dan OLED memakai kabel I2C (SDA, SCL). Di OLED selalu akhiri dengan "update the screen".

| Blok | Fungsi |
|---|---|
| LCD [16x2 / 20x4] at address [0x27 / 0x3F] | Hanya perlu untuk LCD 20x4 atau alamat 0x3F. |
| LCD show (…) at column (…) row (…) | Menulis teks di LCD pada kolom dan baris tertentu (mulai dari 1). |
| LCD clear | Menghapus layar LCD. |
| turn LCD light [on / off] | Menyalakan atau mematikan lampu latar LCD. |
| OLED at address [0x3C / 0x3D] | Hanya perlu untuk OLED beralamat 0x3D. |
| OLED write (…) at x (…) y (…) size [small / medium / large] | Menulis teks di OLED. Tampil setelah blok update. |
| OLED draw [box / filled box / circle / line] at x (…) y (…) width (…) height (…) | Menggambar kotak, lingkaran, atau garis. Tampil setelah blok update. |
| OLED update the screen | Menampilkan hasil tulisan dan gambar ke layar. |
| OLED clear | Mengosongkan gambar OLED. |
| 4-digit display CLK (…) DIO (…) | Menentukan pin CLK dan DIO layar 4 digit. |
| show number (…) | Menampilkan angka. |
| show time (…) : (…) | Menampilkan jam dan menit dengan titik dua. |
| clear 4-digit display | Mengosongkan layar 4 digit. |
| 8×8 matrix DIN (…) CS (…) CLK (…) | Menentukan pin matriks LED 8x8. |
| 8×8 matrix show (…) | Menampilkan gambar yang kamu lukis di kotak 8x8. |
| 8×8 matrix turn dot (…) , (…) [on / off] | Menyalakan atau mematikan satu titik (kolom, baris 1-8). |
| 8×8 matrix clear | Mematikan semua titik. |

## Motors: servo, roda, stepper, relay

Motor besar perlu catu daya sendiri; sambungkan GND-nya ke GND papan.

| Blok | Fungsi |
|---|---|
| set servo on pin (…) to (…) ° | Memutar servo ke sudut 0-180 derajat. |
| turn servo on pin (…) to (…) ° in (…) seconds | Memutar servo pelan-pelan ke sudut tujuan. |
| angle of servo on pin (…) | Sudut servo saat ini. |
| wheels, left: EN (…) IN1 (…) IN2 (…) right: EN (…) IN1 (…) IN2 (…) | Mengatur pin driver L298N bila berbeda dari bawaan. |
| drive [forward ↑ / backward ↓ / left ← / right →] at (…) % speed | Menggerakkan robot maju, mundur, atau belok dengan kecepatan 0-100%. |
| run [left / right] wheel at (…) % | Menjalankan satu roda; angka negatif berarti mundur. |
| stop driving | Menghentikan kedua roda. |
| stepper on pins (…) (…) (…) (…) | Menentukan 4 pin motor stepper. |
| turn stepper (…) [degrees / steps] | Memutar stepper sekian derajat atau langkah; negatif berarti arah balik. |
| turn relay on pin (…) [on / off] | Menghidupkan atau mematikan relay. |

## Sound: buzzer

Sambungkan buzzer ke pin dan GND.

| Blok | Fungsi |
|---|---|
| play [C4 / D4 / E4 / F4 / G4 / A4 / B4 / C5 / D5 / E5 / F5 / G5 / A5 / B5 / C6] for (…) seconds on pin (…) | Memainkan nada pada buzzer selama beberapa detik. |
| play (…) Hz for (…) seconds on pin (…) | Memainkan frekuensi (Hz) selama beberapa detik. |
| start sound (…) Hz on pin (…) | Mulai bunyi terus sampai dihentikan. |
| stop sound on pin (…) | Menghentikan bunyi. |
| play sound effect [success / error / alarm / coin / start up] on pin (…) | Memainkan efek suara siap pakai. |

## Sensors: membaca sensor

Blok bulat atau segi enam dimasukkan ke lubang blok lain, misalnya ke "print" atau "if".

| Blok | Fungsi |
|---|---|
| button on pin (…) pressed? | Benar jika tombol sedang ditekan. |
| distance in cm, trig (…) echo (…) | Jarak (cm) dari sensor HC-SR04; 400 berarti tidak ada benda. |
| [temperature °C / humidity %] from [DHT11 / DHT22] pin (…) | Suhu atau kelembapan dari DHT11/DHT22. |
| [light / soil moisture / gas / sound / water / potentiometer / flame] level on pin (…) (%) | Nilai sensor analog apa pun dalam skala 0-100. |
| motion seen on pin (…)? | Benar jika sensor gerak PIR mendeteksi gerakan. |
| joystick [left/right / up/down] on pin (…) | Posisi joystick, -100 sampai 100 (tengah sekitar 0). |
| temperature °C from LM35 on pin (…) | Suhu dari sensor LM35. |
| temperature °C from DS18B20 on pin (…) | Suhu dari DS18B20 (perlu resistor 4,7k antara data dan 5V). |
| new IR remote button on pin (…)? | Benar jika ada tombol remote IR baru ditekan. |
| IR button number | Nomor tombol remote terakhir. Cetak dulu untuk mengenali tiap tombol. |
| RFID card held up? | Benar jika kartu RFID ditempelkan ke pembaca RC522. |
| RFID card number | Nomor kartu yang terakhir terbaca. |
| key pressed on 4×4 keypad | Tombol keypad 4x4 yang ditekan; kosong jika tidak ada. |
| tilt angle [X / Y / Z] from MPU6050 | Sudut kemiringan dari MPU6050. Diamkan sensor saat mulai. |
| [air pressure hPa / temperature °C / altitude m] from BMP280 | Tekanan udara, suhu, atau ketinggian dari BMP280. |
| weight from HX711 DT (…) SCK (…) factor (…) | Berat dari HX711. Sesuaikan factor dengan beban yang sudah diketahui. |
| touch on pin (…)? | Benar jika pin disentuh (ESP32: pin sentuh bawaan; lainnya: TTP223). |

## Operators: hitung, logika, teks

Dipakai di dalam blok lain.

| Blok | Fungsi |
|---|---|
| (…) + (…) | Penjumlahan. |
| (…) − (…) | Pengurangan. |
| (…) × (…) | Perkalian. |
| (…) ÷ (…) | Pembagian. |
| pick random (…) to (…) | Angka acak di antara A dan B. |
| (…) < (…) | Benar jika A lebih kecil dari B. |
| (…) = (…) | Benar jika A sama dengan B. |
| (…) > (…) | Benar jika A lebih besar dari B. |
| (…) is between (…) and (…) | Benar jika N berada di antara A dan B. |
| (…) and (…) | Benar jika keduanya benar. |
| (…) or (…) | Benar jika salah satu benar. |
| not (…) | Membalik benar menjadi salah. |
| map (…) : (…) – (…) to (…) – (…) | Mengubah skala angka, misalnya 0-1023 menjadi 0-100. |
| keep (…) between (…) and (…) | Menjaga angka tetap dalam batas. |
| (…) mod (…) | Sisa hasil bagi. |
| round (…) | Membulatkan. |
| [smaller / larger] of (…) and (…) | Mengambil yang terkecil atau terbesar. |
| [abs / square root / floor / ceiling / sin / cos / tan / ln / log / e ^] of (…) | Fungsi matematika: nilai mutlak, akar, pembulatan, trigonometri, log, pangkat. |
| join (…) (…) | Menggabungkan dua teks. |
| text (…) is (…) ? | Benar jika kedua teks sama. |
| (…) contains (…) ? | Benar jika teks A memuat B. |
| letter (…) of (…) | Mengambil huruf ke-N. |
| length of (…) | Panjang teks. |
| number in text (…) | Mengambil angka dari teks. |
| (…) with (…) decimals | Mengubah angka jadi teks dengan D angka desimal. |

## Variables

Tekan tombol pembuat variabel di kategori ini, lalu pakai bloknya.

| Blok | Fungsi |
|---|---|
| (…) | Nilai variabel angka. |
| set (…) to (…) | Mengisi variabel. |
| change (…) by (…) | Menambah (atau mengurangi, bila negatif) variabel. |
| (…) | Isi variabel teks. |
| set text (…) to (…) | Mengisi variabel teks. |

## Lists: daftar nilai

Buat daftar dulu dengan tombol di kategori ini.

| Blok | Fungsi |
|---|---|
| add (…) to (…) | Menambah nilai ke akhir daftar. |
| delete all of (…) | Mengosongkan daftar. |
| replace item (…) of (…) with (…) | Mengganti isi urutan ke-N. |
| item (…) of (…) | Isi urutan ke-N. |
| length of (…) | Jumlah isi daftar. |
| average of (…) | Rata-rata isi daftar. |
| (…) contains (…) ? | Benar jika daftar memuat nilai itu. |

## My Blocks: blok buatan sendiri

Kumpulkan perintah yang sering dipakai menjadi satu blok.

| Blok | Fungsi |
|---|---|
| define my block | Membuat blok perintah sendiri. Tambah input lewat ikon gerigi. |
| define my reporter … answer with | Membuat blok yang menghasilkan nilai. |
| my block (panggil) | Menjalankan blok yang sudah dibuat. |
| my reporter (panggil) | Memakai hasil blok buatanmu. |
| if … return | Keluar lebih awal dari blok buatan jika kondisi benar. |

## Serial: komunikasi dengan komputer

Buka tab Serial untuk melihat hasilnya.

| Blok | Fungsi |
|---|---|
| print (…) | Mengirim teks atau angka ke tab Serial, satu baris. |
| print (…) on the same line | Mengirim tanpa pindah baris. |
| plot (…) = (…) | Mengirim data bernama untuk digambar sebagai grafik. |
| serial message waiting? | Benar jika ada pesan masuk menunggu. |
| read serial message | Membaca pesan masuk. |
| use serial speed [9600 / 19200 / 38400 / 57600 / 115200] | Mengubah kecepatan Serial. |

## Wireless: Bluetooth, Wi-Fi, MQTT

Blok Wi-Fi dan MQTT butuh papan ber-Wi-Fi.

| Blok | Fungsi |
|---|---|
| Bluetooth RX (…) TX (…) speed [9600 / 38400 / 115200] | Menentukan pin dan kecepatan modul Bluetooth HC-05/HC-06. |
| Bluetooth send (…) | Mengirim teks lewat Bluetooth. |
| Bluetooth message waiting? | Benar jika ada pesan Bluetooth. |
| read Bluetooth message | Membaca pesan Bluetooth. |
| connect to Wi-Fi (…) password (…) | Menyambung ke Wi-Fi (ESP32, ESP8266, Pico W). |
| Wi-Fi connected? | Benar jika Wi-Fi tersambung. |
| IP address | Alamat IP papan. |
| text from web address (…) | Mengambil isi teks dari alamat web. |
| value (…) in JSON (…) | Mengambil satu nilai dari teks JSON berdasarkan nama kunci. |
| connect to MQTT server (…) as (…) | Menyambung ke server MQTT dengan nama perangkat. |
| MQTT send (…) to topic (…) | Mengirim pesan ke sebuah topik. |
| MQTT listen to topic (…) | Berlangganan sebuah topik. |
| when MQTT message arrives | Jalan saat ada pesan MQTT masuk. |
| MQTT [message / topic] | Isi atau topik pesan MQTT terakhir. |

## Dashboard: panel kendali

Atur tampilannya di tab Dashboard.

| Blok | Fungsi |
|---|---|
| dashboard title (…) background (…) | Mengatur judul dan latar halaman dashboard. |
| dashboard online: Wi-Fi (…) password (…) server (…) id (…) secret (…) PIN (…) | Membuat dashboard bisa diakses online lewat Wi-Fi, server MQTT, id, kunci rahasia, dan PIN. |
| dashboard [number / gauge / lamp] (…) shows (…) (…) | Menampilkan nilai sebagai angka, gauge, atau lampu. |
| dashboard variable (…) is (…) (…) | Menghubungkan widget dashboard dengan variabel. |
| dashboard [switch / button / slider] (…) (…) | Membaca switch, tombol, atau slider di dashboard. |

## Time & memory

Blok clock memerlukan modul DS3231.

| Blok | Fungsi |
|---|---|
| timer (seconds) | Detik sejak timer terakhir di-reset. |
| reset timer | Mengulang timer dari nol. |
| milliseconds since start | Milidetik sejak papan menyala. |
| clock [hour / minute / second / day / month / year / day of the week (0 = Sunday)] | Jam, menit, tanggal, dan lainnya dari modul DS3231. |
| clock as text [14:05 / 14:05:09 / 31/12/2026] | Jam atau tanggal sebagai teks. |
| set clock to (…) : (…) | Menyetel jam modul DS3231. |
| remember (…) in slot (…) | Menyimpan angka yang tetap ada walau listrik mati. |
| number in slot (…) | Membaca angka yang disimpan. |

## C++ code

Untuk yang sudah bisa sedikit C++.

| Blok | Fungsi |
|---|---|
| C++ (…) | Menyisipkan satu perintah C++ buatan sendiri. |
| C++ number (…) | Ekspresi C++ yang menghasilkan angka. |
| C++ text (…) | Ekspresi C++ yang menghasilkan teks. |
| C++ at the top (…) | Kode C++ di bagian paling atas, misalnya #include. |
| note: (…) | Catatan. Tidak melakukan apa-apa. |
