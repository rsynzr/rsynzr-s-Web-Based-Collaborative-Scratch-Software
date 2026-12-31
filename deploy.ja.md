# サーバーへの設置

Node.js 22.12 以上 25 未満の Linux サーバーを使います。Scratch のみなら 1GB、Arduino は 2GB（ESP32 は 4GB）のメモリが必要です。

## 1. VPS の場合

```bash
sudo apt install -y git bubblewrap python3
git clone https://github.com/rsynzr/rsynzr-s-Web-Based-Collaborative-Scratch-Software.git collab
cd collab
cp .env.example .env
npm install
npm run arduino:setup
npm start
```

- `bubblewrap` はコンパイラを隔離します。ない場合、利用者は独自ライブラリをアップロードできません。
- `python3` は ESP32 と ESP8266 に必要です。

常時起動するには `/etc/systemd/system/collab.service` を作成します。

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

## 2. ボードと容量

| 名前 | ボード | 容量 |
|---|---|---|
| `avr` | Uno, Nano, Mega, Leonardo, Micro | 250 MB |
| `esp8266` | NodeMCU, D1 mini, ESP8266 | 700 MB |
| `esp32` | ESP32, S2, S3, C3, C5, C6, H2, P4 | 6 GB |
| `rp2040` | Raspberry Pi Pico, Pico W, Pico 2 | 2.5 GB |
| `renesas`, `megaavr`, `samd`, `mbed`, `sam` | Uno R4, Nano Every, Zero, MKR, Nano 33 BLE, Due | 250 MB – 1.5 GB |
| `stm32`, `teensy`, `attiny` | Blue Pill, Nucleo, Teensy, ATtiny85 | 300 MB – 3.5 GB |

`npm run arduino:setup -- --boards=rp2040,stm32` で追加するか、所有者（最初のアカウントか `ADMIN_USERS`）がサイト上で選びます。容量不足なら中止されます。初回コンパイルは1〜3分です。

## 3. HTTPS

通話とボードへの書き込みには HTTPS が必要です。`COOKIE_SECURE=true` を設定します。

**Cloudflare Tunnel** の場合：

`cloudflared` はアプリのポートに届く場所で実行します。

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

アプリのポートに Cloudflare 経由でしか届かない場合のみ `TRUST_CF_HEADERS=true` にします。

**nginx** の場合：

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

1. ポートを割り当て `PORT` に設定します。
2. `node_modules` 以外をアップロードし、起動コマンドは `npm start`。
3. `DATA_DIR` は永続ストレージに置きます。
4. Arduino は `ARDUINO_AUTO_SETUP=true`。`python3` がないと ESP は使えません。

## 5. 更新とバックアップ

1. `DATA_DIR` をバックアップします（`arduino` は省略可）。 `DATA_DIR/arduino` は再ダウンロードできます。
2. `git pull` の後 `npm install`。
3. 再起動します。旧ファイルは `DATA_DIR/old-format` に残ります。

通話は公開 STUN 経由です。遮断する環境では TURN サーバーが必要ですが、付属しません。

## 6. 複数サーバー

サーバー間の移動や予備運用は次を参照： [SERVERS.md](./SERVERS.md).
