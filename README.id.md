# rsynzr's Scratch Collab

Buat game Scratch dan alat Arduino dengan blok, bersama-sama dan secara langsung. Dijalankan di servermu sendiri.

- **Workspace Scratch** memakai editor [TurboWarp](https://turbowarp.org/) lengkap. Blok, sprite, kostum, suara, variabel, dan komentar sampai ke semua orang sekaligus.
- **Workspace Arduino** punya editor blok sendiri dengan sekitar 160 blok. Blok menjadi C++, server mengompilasinya, dan browser mengirimnya ke papan lewat USB. Ada simulator bagi yang tidak punya papan.
- **Sekitar 850 papan**, diambil dari core resmi Arduino: Uno, Nano, Mega, Leonardo, Uno R4, semua ESP32 dan ESP8266, Raspberry Pi Pico, STM32, dan lainnya.
- **Library Arduino apa pun.** Cari daftar resmi dari editor dan server memasangnya. File .zip atau tautan GitHub juga bisa. Fungsinya muncul sebagai blok.
- **Riwayat versi.** Setiap perubahan langsung disimpan. Kamu bisa memberi nama suatu momen dan kembali ke sana.
- **Orang.** Undangan, viewer dan editor, chat, voice, kursor, serta kelas dengan tugas.

[Panduan](docs/GUIDE.md) menjelaskan cara memakainya. [deploy.md](docs/deploy.md) menjelaskan cara memasangnya di server.

## Menjalankan

Butuh Node.js 22.12 atau lebih baru, di bawah 25.

```bash
cp .env.example .env
npm install
npm start
```

Buka `http://localhost:4173` dan buat akun. Akun pertama mengurus server: ia bisa memasang papan.

Untuk mengompilasi program Arduino, tekan **Check** di workspace Arduino sebagai pengguna pertama itu, atau jalankan:

```bash
npm run arduino:setup
```

Ini mengunduh `arduino-cli`, papan, dan library ke `DATA_DIR/arduino`. Butuh sekitar 8 GB untuk Uno, ESP8266, dan ESP32 sekaligus. `npm run arduino:setup -- --boards=avr` butuh kurang dari 1 GB.

Untuk pengembangan, `npm run dev` memuat ulang halaman saat kamu mengubahnya.

## Cara proyek disimpan

Tiap proyek punya satu folder di `DATA_DIR/projects`:

| File | Isinya |
|---|---|
| `project.json` | Nama, anggota, pengaturan, dan daftar versi |
| `journal.jsonl` | Perubahan sejak versi terakhir, satu per baris |
| `versions/` | Seluruh proyek pada momen sebelumnya, terkompresi |
| `assets/` | Kostum dan suara, masing-masing disimpan sekali |
| `chat.json`, `sketch.ino` | Pesan terakhir, dan C++ proyek Arduino |

Sebuah perubahan dikonfirmasi ke browser setelah masuk jurnal. Setelah jeda, server mengubah jurnal menjadi versi baru. Versi yang dekat dengan saat ini disimpan tiap beberapa menit, yang lebih lama tiap beberapa jam atau sekali sehari, dan yang diberi nama tetap ada. Crash kapan pun menyisakan proyek seperti pada perubahan terakhir yang dikonfirmasi.

Proyek dari versi 1 dipindah ke susunan ini saat pertama kali dijalankan. File lama tetap di `DATA_DIR/old-format`; hapus folder itu setelah semuanya terlihat benar.

## Cara penyuntingan langsung bekerja

Server menomori setiap perubahan. Semua orang menerapkannya dalam urutan itu dengan aturan yang sama (`shared/scratch-model.js` untuk Scratch, Blockly sendiri untuk Arduino), sehingga semua berakhir dengan proyek yang sama. Perubahanmu sendiri langsung terlihat. Jika dua orang mengubah blok yang sama pada saat yang sama, perubahan bernomor lebih tinggi menang dan kedua layar menampilkan hasil yang sama.

## Tes

```bash
npm test
```

Tes menjalankan server asli di folder sementara. Tes yang mengompilasi dan menyimulasikan program Arduino berjalan jika `ARDUINO_CLI` menunjuk ke `arduino-cli` yang berfungsi.

## Lisensi

Hak cipta (C) 2026 para kontributor proyek.

Program ini perangkat lunak bebas: kamu boleh mendistribusikan ulang dan/atau mengubahnya menurut ketentuan GNU General Public License versi 3 yang diterbitkan Free Software Foundation. Didistribusikan TANPA JAMINAN APA PUN. Lihat [LICENSE](LICENSE).

Editor Scratch adalah [TurboWarp](https://github.com/TurboWarp) (GPL-3.0). Editor Arduino memakai [Blockly](https://github.com/google/blockly) (Apache-2.0), [avr8js](https://github.com/wokwi/avr8js) (MIT), dan [esptool-js](https://github.com/espressif/esptool-js) (Apache-2.0). Proyek ini tidak berafiliasi dengan TurboWarp, Scratch Foundation, atau Arduino.
