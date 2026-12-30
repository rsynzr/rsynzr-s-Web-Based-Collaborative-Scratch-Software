# Lebih dari satu server

Setiap pasangan server punya satu **mode**, ditulis di akhir entri `PEERS`. Kedua sisi harus memakai mode dan secret yang sama.

| Mode | Kunjungi server lain | Pindah workspace | Sinkron data | Pindah otomatis saat mati |
|---|---|---|---|---|
| `collab` (default) | ya | tidak | tidak | tidak |
| `migrate` | ya | ya | workspace yang dipindah, library dan board | tidak |
| `mirror` | tidak perlu (datanya sama) | tidak perlu | semuanya, digabung | ya |

Buat secret dengan `npm run secret`. Jam kedua server harus cocok (selisih di bawah 1 menit).

## collab

```
# server a                                   # server b
SERVER_NAME=a                                SERVER_NAME=b
PEERS=b|http://IP-B:4173|SECRET|collab       PEERS=a|http://IP-A:4173|SECRET|collab
```

Menu akun menampilkan **Go to server b**. Di sana kamu masuk sebagai `nama.a`.

## migrate

Sama seperti di atas dengan `|migrate`. Di menu workspace (titik tiga), pemilik melihat **Move to server b**.

- Riwayat versi, kostum, suara, chat, library milik proyek, dan anggota ikut pindah.
- Di server tujuan anggota menjadi `nama.a`. Password ikut, jadi mereka bisa login langsung sebagai `nama.a` walaupun server lama sudah dimatikan.
- Salinan lama tidak dihapus, hanya dipindah ke `DATA_DIR/moved/`.
- Undangan yang belum dijawab, kelas, dan tugas tidak ikut.

## mirror (server utama + backup stabil)

```
# server a (utama)                           # server b (backup)
SERVER_NAME=a                                SERVER_NAME=b
SERVER_PRIORITY=1                            SERVER_PRIORITY=2
PUBLIC_URL=https://a.example.com             PUBLIC_URL=https://b.example.com
PEERS=b|http://IP-B:4173|SECRET|mirror       PEERS=a|http://IP-A:4173|SECRET|mirror
```

Kedua server boleh sudah berisi data yang berbeda: hasilnya digabung.

Cara kerjanya:

1. Hanya satu server yang **memimpin** (menerima login dan perubahan). Tiap 2 detik server lain mengunduh datanya, dan pemimpin mengambil data yang hanya ada di server lain.
2. Pemimpin diam sekitar 6 detik: backup dengan prioritas terbaik mengambil alih. Tab yang terbuka pindah sendiri.
3. Server utama hidup lagi: ia menyalin data terbaru dulu, baru mengambil alih kembali.

Cek siapa yang memimpin: `/api/cluster/leader` menjawab 200 di pemimpin dan 503 di standby.

### Aturan penggabungan

- **Tidak ada file yang dihapus oleh sinkronisasi.** Tiap server mengunduh yang belum dimilikinya.
- **Data yang sama tapi berbeda isi** (workspace yang sama diubah di dua server): versi pemimpin yang dipakai, file versi lainnya disimpan di `DATA_DIR/conflicts/`. Isi proyek tidak digabung blok per blok. Folder ini tidak dibersihkan otomatis.
- **Username sama di dua server** (misalnya dua akun `ana` yang dibuat terpisah): yang datang dari server lain menjadi `ana.b`, password tetap. Akun itu tidak menjadi admin.
- **Workspace, kelas, atau tugas yang sengaja dihapus** pengguna tidak dimunculkan lagi. File workspace-nya tetap ada di server yang sudah sempat menyalin. Catatannya ada di `DATA_DIR/merge.json`.

## Board dan library Arduino (mode `mirror` dan `migrate`)

Sekitar tiap 1 menit, tiap server memasang board package dan library yang ada di server pasangannya tapi belum ada di dirinya (`SYNC_INSTALLED_MS`).

- Compiler harus sudah ada di kedua server: jalankan `npm run arduino:setup` sekali di masing-masing.
- Yang diunduh hanya yang belum ada. Versi yang berbeda tidak diubah.
- File diunduh dari sumber resmi Arduino, jadi server butuh internet. Library yang tidak ada di daftar resmi dilewati.
- Karena tidak ada penghapusan, library yang di-uninstall di satu server akan terpasang lagi selama masih ada di server lain.

### Satu alamat untuk semua (disarankan)

Tanpa ini, orang yang **belum pernah** login tidak bisa membuka situs lewat alamat utama saat server utama mati (mereka harus membuka alamat backup). Dengan Caddy di mesin ketiga:

```
studio.example.com {
  reverse_proxy IP-A:4173 IP-B:4173 {
    health_uri /api/cluster/leader
    health_interval 2s
  }
}
```

Lalu isi `PUBLIC_URL=https://studio.example.com` di kedua server.

### Batasan yang perlu diketahui

- **Perubahan beberapa detik terakhir** sebelum server mati mungkin belum tersalin. Saat server itu kembali, perubahan yang hanya ada di sana diambil, dan file yang bentrok disimpan di `DATA_DIR/conflicts/`.
- **Dua server, tanpa saksi:** kalau hanya jaringan antar server yang putus, keduanya bisa memimpin. Saat tersambung lagi, yang baru dibuat digabung, sedangkan untuk file yang bentrok satu versi menang dan yang lain disimpan di `conflicts/`.
- Backup yang baru dinyalakan tidak mengambil alih kalau salinannya lebih tua dari 10 menit (`MIRROR_MAX_STALE_MS`).
- **Board dashboard (MQTT) tidak ikut pindah**, karena alamat server tertanam di program yang di-upload.
- Pindah otomatis saat halaman baru dibuka (service worker) butuh HTTPS atau `localhost`.
- Hash password dan sesi ikut disalin ke server mirror (terenkripsi saat dikirim). Pasang mirror hanya di server milikmu sendiri.

### Memindahkan seluruh server

Pasang server baru sebagai mirror dengan `SERVER_PRIORITY=2`, tunggu tersalin, matikan server lama, lalu ubah prioritas server baru menjadi `1`.
