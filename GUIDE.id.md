# Panduan

## Workspace

Tekan **New workspace** dan pilih Scratch atau Arduino. Semua yang kamu kerjakan tersimpan sendiri.

- **Share** mengundang seseorang lewat username, atau memberimu tautan. Editor bisa mengubah; viewer hanya melihat, chat, dan mengunduh.
- Kamu melihat ke mana orang lain menunjuk. Tumpukan blok yang sedang diangkat orang lain terkunci sampai dilepas.
- **Chat** dan **Voice** ada di atas. Voice butuh https, dan mungkin tidak jalan di jaringan yang memblokir koneksi langsung.
- Menu di kanan atas untuk membuka file dari komputer, menyimpan proyek ke komputer, dan melihat **version history** (riwayat versi).

Kembali ke versi lama tidak pernah menghilangkan apa pun: yang ada sebelumnya tetap di daftar. Beri nama sebuah versi sebelum mencoba hal berisiko, maka versi itu disimpan selamanya.

## Scratch

Ini editor TurboWarp lengkap. Kamu bisa membuka file .sb3, .sb2, dan .sb, serta menyimpan file .sb3 yang jalan di situs Scratch. Pen, music, dan ekstensi bawaan lain berfungsi untuk semua orang di workspace. Ekstensi dari situs tak dikenal ditolak, karena bisa membaca apa yang dilakukan orang lain di sini.

## Arduino

1. Pilih **papan** di atas. Jika pinnya berbeda dari yang ada di blokmu, editor menawarkan untuk memindahkannya.
2. Tarik blok. **C++ code** di kanan menampilkan program yang dihasilkan.
3. **Check** mengompilasi program. Jika ada kesalahan, bloknya ditunjukkan.
4. **Upload to board** mengirimnya lewat USB. Ini butuh Chrome atau Edge di komputer. Pilih port papanmu di daftar yang muncul.
5. **Serial** menampilkan cetakan program, sebagai teks atau grafik.

Tidak punya papan? **Simulator** menjalankan program asli untuk Uno atau Nano, dengan LED, tombol, sensor, motor, dan layar dari blokmu.

Sebagian papan tidak bisa dijangkau dari browser. Untuk itu, unduh programnya, dan editor memberi tahu cara memasangnya ke papan. Pico, misalnya, muncul sebagai drive tempat kamu menyalin satu file.

### Library

Tekan **Libraries** lalu cari berdasarkan nama, sensor, atau chip. **Add** memasang library di server jika perlu dan menaruh fungsinya di akhir daftar blok.

- Mulai dengan blok **new … called …** di bawah **when Arduino starts**. Blok ini membuat objek yang dipakai blok lain.
- **Examples** menampilkan program bawaan library. Contoh itu menunjukkan urutan pemakaian fungsinya.
- Kamu juga bisa menempel tautan proyek GitHub, atau memakai file .zip. Library seperti itu hanya untuk workspace tersebut.
- Fungsi yang tidak bisa menjadi blok masih bisa dipakai di blok C++.

### Jika upload tidak jalan

- Pakai kabel USB yang bisa membawa data. Banyak kabel pengisi daya tidak bisa.
- Tutup program lain yang memakai papan, seperti Arduino IDE.
- Cabut kabel dari pin 0 dan 1 saat mengunggah ke Uno, Nano, atau Mega.
- Pada sebagian papan ESP32, tombol BOOT harus ditahan sampai upload mulai.

## Siswa

1. Buka **Classes** dan masukkan kode dari gurumu. Kamu hanya bisa berada di satu kelas pada satu waktu.
2. Pilih workspace di bawah tugas dan tekan **Hand in**. Gurumu mendapat salinan saat itu.
3. Kamu bisa mengumpulkan lagi. Salinan baru menggantikan yang lama dan menghapus nilainya.

## Guru

- Buat kelas lalu berikan kodenya ke siswa, atau buatkan akun untuk mereka: satu per baris, `username, Full name`, sampai 500 sekaligus. Password hanya ditampilkan sekali. Salin atau unduh.
- Beri tugas, dengan petunjuk dan batas hari jika mau. Unduh yang dikumpulkan, lalu beri skor 0 sampai 100 dan umpan balik.
- Kamu bisa mengatur password baru untuk siswa di kelasmu, atau menonaktifkan akunnya, jika kamu atau sekolahmu yang membuat akun itu.
- Dengan kode sekolah kamu bisa bergabung ke sekolahmu. Kamu juga bisa bekerja tanpanya.

## Admin sekolah

Kamu hanya melihat guru dan kelas sekolahmu sendiri. Berikan kodemu ke guru, atau buatkan akun untuk mereka. Kamu bisa memindahkan kelas ke guru lain, dan mengurus akun yang dibuat sekolahmu. Di sebagian server kamu perlu kode pendaftaran dari pemilik untuk mendaftar sebagai admin sekolah.

## Pemilik server

Akun pertama mengurus server, atau username di `ADMIN_USERS`. Saat orang itu memilih papan yang belum terpasang, situs menawarkan untuk memasangnya. File `README.md` dan `deploy.md` yang disertakan menjelaskan pemasangan, pengaturan, dan backup.

## Keamanan

- Password disimpan sebagai hash scrypt. Setelah beberapa kali salah, login diblokir selama satu menit.
- Program dari pengguna hanya dikompilasi di server dan tidak pernah dijalankan di sana. Kompiler bekerja di ruang tertutup tanpa akses jaringan.
- Akun tidak bisa dihapus, dan tidak ada pemulihan password lewat email. Tanyakan ke guru, sekolah, atau pemilik server.
