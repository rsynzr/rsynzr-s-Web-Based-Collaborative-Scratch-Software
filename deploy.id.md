# Memasang di server

Pakai server Linux dengan Node.js 22.12 sampai sebelum 25. Scratch saja cukup RAM 1 GB; Arduino perlu 2 GB (4 GB untuk ESP32).

## 1. Di VPS

```bash
sudo apt install -y git bubblewrap python3
git clone https://github.com/rsynzr/rsynzr-s-Web-Based-Collaborative-Scratch-Software.git collab
cd collab
cp .env.example .env
npm install
npm run arduino:setup
npm start
```

- `bubblewrap` mengurung compiler. Tanpanya situs tetap bisa compile, tetapi pengguna tidak bisa mengunggah library sendiri.
- `python3` dibutuhkan paket ESP32 dan ESP8266.

Agar terus berjalan, buat `/etc/systemd/system/collab.service`:

```ini
[Unit]
Description=Scratch Collab
After=network.target

[Service]
User=collab
WorkingDirectory=/home/collab/collab
Environment=NODE_ENV=production
ExecStart=/usr/bin/node server.js
Restart=always

[Install]
WantedBy=multi-user.target
```

`sudo systemctl enable --now collab` → `https://your-host/api/health` = `{"ok":true}`

## 2. Papan dan ruang disk

| Nama | Papan | Ukuran |
|---|---|---|
| `avr` | Uno, Nano, Mega, Leonardo, Micro | 250 MB |
| `esp8266` | NodeMCU, D1 mini, ESP8266 | 700 MB |
| `esp32` | ESP32, S2, S3, C3, C5, C6, H2, P4 | 6 GB |
| `rp2040` | Raspberry Pi Pico, Pico W, Pico 2 | 2.5 GB |
| `renesas`, `megaavr`, `samd`, `mbed`, `sam` | Uno R4, Nano Every, Zero, MKR, Nano 33 BLE, Due | 250 MB – 1.5 GB |
| `stm32`, `teensy`, `attiny` | Blue Pill, Nucleo, Teensy, ATtiny85 | 300 MB – 3.5 GB |

Tambah dengan `npm run arduino:setup -- --boards=rp2040,stm32`, atau pilih papannya di situs sebagai pemilik (akun pertama atau `ADMIN_USERS`). Pemasangan dilewati jika disk terlalu penuh. Program pertama tiap papan butuh 1 sampai 3 menit.

## 3. HTTPS

Voice dan upload papan hanya jalan lewat HTTPS. Set `COOKIE_SECURE=true`.

Dengan **Cloudflare Tunnel**:

Jalankan `cloudflared` di tempat yang bisa menjangkau port aplikasi.

```yaml
tunnel: <TUNNEL-UUID>
credentials-file: /etc/cloudflared/<TUNNEL-UUID>.json

ingress:
  - hostname: studio.example.com
    service: http://127.0.0.1:4173
  - service: http_status:404
```

```bash
cloudflared tunnel route dns <TUNNEL-NAME> studio.example.com
cloudflared tunnel run <TUNNEL-NAME>
```

Set `TRUST_CF_HEADERS=true` hanya jika port aplikasi cuma bisa dicapai lewat Cloudflare.

Dengan **nginx**:

```nginx
location / {
  proxy_pass http://127.0.0.1:4173;
  proxy_http_version 1.1;
  proxy_set_header Host $host;
  proxy_set_header Upgrade $http_upgrade;
  proxy_set_header Connection "upgrade";
  proxy_read_timeout 1h;
  client_max_body_size 30m;
}
```

## 4. Pterodactyl

1. Alokasikan port dan isi `PORT`.
2. Unggah file tanpa `node_modules`; perintah startup `npm start`.
3. Taruh `DATA_DIR` di penyimpanan permanen.
4. Untuk Arduino set `ARDUINO_AUTO_SETUP=true`. Tanpa `python3`, papan ESP tidak jalan.

## 5. Upgrade dan backup

1. Backup `DATA_DIR` (boleh tanpa `DATA_DIR/arduino`). `DATA_DIR/arduino` bisa diunduh lagi.
2. `git pull`, lalu `npm install`.
3. Restart. File proyek lama tetap di `DATA_DIR/old-format`.

Voice langsung antar browser lewat STUN publik. Jaringan yang memblokirnya perlu server TURN, yang tidak disertakan.

## 6. Lebih dari satu server

Server bisa saling dikunjungi, memindahkan workspace, atau jadi cadangan. Lihat [SERVERS.md](./SERVERS.md).
