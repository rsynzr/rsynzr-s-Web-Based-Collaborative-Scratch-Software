# Catatan untuk yang melanjutkan pekerjaan ini

## Peta

| Di mana | Apa |
|---|---|
| `server.js` | Menyatukan semua bagian: HTTP, koneksi langsung, mulai dan berhenti |
| `server/storage.js` | Berkas di disk: jurnal, versi, aset, pemindahan data versi 1 |
| `server/projects.js` | Ruang di memori: memuat, mencatat perubahan, menyimpan, mengganti, memulihkan |
| `server/saving.js` | Kapan proyek menjadi versi baru |
| `server/live.js` | WebSocket: anggota, chat, sinyal suara, meneruskan perubahan |
| `server/scratch-rooms.js`, `server/arduino-rooms.js` | Pemeriksaan pesan tiap jenis workspace |
| `server/project-api.js`, `accounts.js`, `school-routes.js`, `arduino-routes.js` | Rute HTTP |
| `server/arduino-compiler.js` | Antrean, sandbox, dan hasil `arduino-cli` |
| `server/arduino-packages.js`, `library-reader.js` | Pencarian dan pemasangan library; mengubah header C++ menjadi blok |
| `shared/` | Dipakai server dan browser: papan, aturan perubahan Scratch |
| `src/scratch/` | Bingkai TurboWarp, perubahan langsung, sprite, variabel |
| `src/arduino/` | Definisi blok, pembuat C++, sinkronisasi, simulator, upload |
| `tw/` | Hasil build editor TurboWarp. Tidak diubah dengan tangan |

## Aturan yang menjaganya tetap berjalan

- **ID blok harus sama untuk semua orang.** `vm.toJSON()` memendekkan ID kecuali `allowOptimization: false` diberikan, dan proyek tersimpan tidak menyertakan ID nilai bawaan. Selalu gunakan `readProject()` dan `readSprite()` dari `src/scratch/project.js`.
- **Perubahan sprite** hanya membawa bidang yang berubah (`src/scratch/target-sync.js`). Perubahan milik seseorang yang belum terkirim tetap disimpan saat perubahan lain datang, karena mendapat nomor yang lebih akhir. Kostum dan suara dikirim bersama daftar asalnya, lalu server menggabungkan kedua daftar (`mergeLists`). Semua orang mengenali sprite dari nama pada perubahan bernomor terakhir, bukan dari nama di layar.
- **`shared/scratch-model.js` tidak boleh bergantung pada waktu, keacakan, atau urutan kunci.** Server dan browser menjalankannya terpisah dan harus mendapat hasil yang sama. Perubahan yang tidak lagi cocok tidak melakukan apa pun.
- Perubahan baru dikonfirmasi setelah masuk jurnal. Versi baru dihitung setelah tercantum di `project.json`.
- Blok Arduino digabungkan oleh Blockly di browser, jadi untuk itu server meminta program jadi dari sebuah browser (`project:save-please`).
- Nilai bawaan pada blok Arduino punya ID berbeda di tiap browser. `src/arduino/sync.js` menunjuknya lewat induk dan input.
- Event komentar Scratch tidak bertahan melewati `toJson()` dan `fromJson()`. `applyEdit()` di `src/scratch/session.js` mengisi yang hilang.
- Semua yang dikirim pengguna ke kompiler melewati `server/sketch-check.js`. Kompiler berjalan di `bwrap` dengan folder data disembunyikan.

## Keterbatasan yang diketahui

- Urutan sprite di daftar dan tumpukan depan-belakangnya tidak dibagikan secara langsung.
- Variabel yang ditampilkan di panggung baru terlihat oleh orang lain setelah mereka membuka proyek lagi.
- Suara belum punya server TURN.
- Simulator berperilaku seperti Uno. Papan lain hanya bisa dikompilasi dan diunggah.

## Setelah mengubah sesuatu

Jalankan `npm test`. Untuk penyuntingan langsung, buka juga satu proyek di dua browser, sunting tumpukan yang sama di keduanya, dan periksa apakah hasilnya sama. Setelah mengubah `shared/boards.js` atau sebuah blok, kompilasi semua blok: `test/samples.js` membuat program untuk masing-masing.

`node scripts/update-boards.mjs <folder>` menyusun ulang daftar papan dari clone core Arduino.
