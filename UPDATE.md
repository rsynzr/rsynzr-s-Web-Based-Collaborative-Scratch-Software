# Cara update tanpa mengganti data

## Yang WAJIB dipertahankan dari versi lama

| File / folder | Isinya |
|---|---|
| `data/` (atau folder di `DATA_DIR`) | Akun, proyek, pengumpulan tugas, dan compiler Arduino (`data/arduino/`) |
| `.env` | Pengaturan server (port, `DATA_DIR`, kode sekolah, dll.) |
| Folder di `ARDUINO_DIR` | Hanya jika kamu mengisinya di `.env` |

Kalau kamu pernah mengubah kode sendiri, simpan juga file itu dan gabungkan manual, karena versi baru akan berbeda.

**Tidak perlu disalin:** `node_modules/` dan `dist/` (dibuat ulang), serta semua file kode lainnya (`src/`, `server/`, `shared/`, `public/`, `tw/`, `server.js`, dst.) yang memang diganti versi baru.

## Langkah update
1. Hentikan server (Ctrl+C, atau `sudo systemctl stop collab`).
2. **Backup** `data/` dan `.env`. `data/arduino/` boleh dilewati karena bisa diunduh ulang.
3. Ekstrak zip baru ke **folder baru**. Jangan hapus folder lama dulu.
4. Salin `data/` dan `.env` dari folder lama ke folder baru.
5. Di folder baru jalankan `npm install` (Node 22.12 sampai 24), lalu `npm start` (atau `npm run dev`).
6. Cek: bisa login, proyek lama muncul, dan compile Arduino jalan. Kalau compiler atau library tidak ditemukan, jalankan `npm run arduino:setup`.
7. Izinkan port 4173 dan **1883** (baru, untuk dashboard) di firewall. Kalau Mosquitto sudah memakai 1883, matikan dulu.

Jika memakai systemd, arahkan service ke folder baru (atau ganti isi folder lama tanpa menyentuh `data/` dan `.env`).

## Supaya update berikutnya tidak perlu memindahkan data
Pindahkan `data/` ke luar folder proyek, lalu tulis alamat lengkapnya di `.env`:

```
DATA_DIR=C:/collab-data
# Linux: DATA_DIR=/srv/collab-data
```

Setelah dipindah, jalankan `npm run arduino:setup` sekali agar alamat compiler diperbarui. Untuk update selanjutnya cukup salin `.env`.

Jika memakai git: `data/` dan `.env` sudah ada di `.gitignore`, jadi `git pull` tidak menimpanya.

## Kalau mau kembali ke versi lama
Pakai folder lama **dan backup data dari langkah 2**. Versi lama tidak mengenal blok dashboard, jadi proyek yang sudah memakainya bisa gagal dibuka.

## Catatan dashboard
Blok `dashboard online` dari percobaan sebelumnya harus dihapus, lalu klik **Deploy link** lagi dan upload ulang ke board.
