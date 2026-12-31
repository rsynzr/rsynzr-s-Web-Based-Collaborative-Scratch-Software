# 部署到服务器

使用装有 Node.js 22.12 以上、25 以下的 Linux 服务器。仅 Scratch 需 1 GB 内存；Arduino 需 2 GB（ESP32 需 4 GB）。

## 1. VPS 部署

```bash
sudo apt install -y git bubblewrap python3
git clone https://github.com/rsynzr/rsynzr-s-Web-Based-Collaborative-Scratch-Software.git collab
cd collab
cp .env.example .env
npm install
npm run arduino:setup
npm start
```

- `bubblewrap` 用于隔离编译器；没有它，用户无法上传自己的库。
- ESP32 和 ESP8266 需要 `python3`。

要保持运行，创建 `/etc/systemd/system/collab.service`：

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

## 2. 开发板与磁盘空间

| 名称 | 开发板 | 大小 |
|---|---|---|
| `avr` | Uno, Nano, Mega, Leonardo, Micro | 250 MB |
| `esp8266` | NodeMCU, D1 mini, ESP8266 | 700 MB |
| `esp32` | ESP32, S2, S3, C3, C5, C6, H2, P4 | 6 GB |
| `rp2040` | Raspberry Pi Pico, Pico W, Pico 2 | 2.5 GB |
| `renesas`, `megaavr`, `samd`, `mbed`, `sam` | Uno R4, Nano Every, Zero, MKR, Nano 33 BLE, Due | 250 MB – 1.5 GB |
| `stm32`, `teensy`, `attiny` | Blue Pill, Nucleo, Teensy, ATtiny85 | 300 MB – 3.5 GB |

用 `npm run arduino:setup -- --boards=rp2040,stm32` 安装，或由所有者（第一个账号或 `ADMIN_USERS`）在网页中选择。磁盘不足时会跳过。首次编译需 1 到 3 分钟。

## 3. HTTPS

语音和上传开发板需要 HTTPS，并设置 `COOKIE_SECURE=true`。

使用 **Cloudflare Tunnel**：

请在能访问应用端口的地方运行 `cloudflared`。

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

只有当应用端口仅能经 Cloudflare 访问时，才设置 `TRUST_CF_HEADERS=true`。

使用 **nginx**：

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

1. 分配端口并设置 `PORT`。
2. 上传文件（不含 `node_modules`），启动命令为 `npm start`。
3. 将 `DATA_DIR` 放在持久存储上。
4. Arduino 设置 `ARDUINO_AUTO_SETUP=true`；没有 `python3` 时 ESP 板不可用。

## 5. 升级与备份

1. 备份 `DATA_DIR`（可不含 `arduino`）。 `DATA_DIR/arduino` 可以重新下载。
2. `git pull`，再 `npm install`。
3. 重启。旧文件保留在 `DATA_DIR/old-format`。

语音经公共 STUN 直连；受限网络需要 TURN 服务器，本应用不含。

## 6. 多台服务器

服务器互访、迁移和备份见 [SERVERS.md](./SERVERS.md).
