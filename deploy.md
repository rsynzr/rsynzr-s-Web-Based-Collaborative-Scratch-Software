# Put it on a server

Use a Linux server with Node.js 22.12 or newer, below 25. For Scratch alone, 1 GB of memory is enough. To compile Arduino programs, plan 2 GB of memory (4 GB for ESP32) and the disk space below.

## 1. On a VPS

```bash
sudo apt install -y git bubblewrap python3
git clone https://github.com/rsynzr/rsynzr-s-Web-Based-Collaborative-Scratch-Software.git collab
cd collab
cp .env.example .env
npm install
npm run arduino:setup
npm start
```

- `bubblewrap` locks the compiler in: it can read the compiler and its libraries, and nothing else on the server. Without it the site still compiles, but people cannot upload their own library files.
- `python3` is needed by the ESP32 and ESP8266 packages.

To keep it running, make `/etc/systemd/system/collab.service`:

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

Then run `sudo systemctl enable --now collab`. `https://your-host/api/health` answers `{"ok":true}`.

## 2. Boards and disk space

| Name | Boards | About |
|---|---|---|
| `avr` | Uno, Nano, Mega, Leonardo, Micro | 250 MB |
| `esp8266` | NodeMCU, D1 mini and every other ESP8266 | 700 MB |
| `esp32` | Every ESP32, S2, S3, C3, C5, C6, H2 and P4 | 6 GB |
| `rp2040` | Raspberry Pi Pico, Pico W, Pico 2 | 2.5 GB |
| `renesas`, `megaavr`, `samd`, `mbed`, `sam` | Uno R4, Nano Every, Zero and MKR, Nano 33 BLE, Due | 250 MB to 1.5 GB each |
| `stm32`, `teensy`, `attiny` | Blue Pill and Nucleo, Teensy, ATtiny85 | 300 MB to 3.5 GB each |

Install more with `npm run arduino:setup -- --boards=rp2040,stm32`, or on the site: choose a board that is not installed yet while you are logged in as the owner. The owner is the first account, or the names in `ADMIN_USERS`. An installation is skipped when the disk would become too full.

The first program for a board takes one to three minutes, because the whole core is compiled. After that it takes seconds.

## 3. HTTPS

Voice chat and uploading to a board only work over HTTPS. Set `COOKIE_SECURE=true` when the site has it.

With **Cloudflare Tunnel**, run `cloudflared` where it can reach the port of the app:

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

Set `TRUST_CF_HEADERS=true` only when nobody can reach the port of the app except through Cloudflare.

With **nginx**, pass the live connection along and allow larger uploads:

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

## 4. On Pterodactyl

The generic Node.js egg works, with a Node 22.12+ image.

1. Allocate a port and set `PORT` to it.
2. Upload the files without `node_modules`. Set the startup command to `npm start`.
3. Put `DATA_DIR` on persistent storage. Reinstalling the server deletes the other files.
4. For Arduino, set `ARDUINO_AUTO_SETUP=true` and give the server enough disk space. Containers usually have no `bubblewrap` and no `python3`: Uno, Nano and Mega work, ESP boards need an image with Python, and people cannot upload their own library files.

## 5. Upgrade and back up

1. Back up `DATA_DIR`. You can leave out `DATA_DIR/arduino`, which can be downloaded again.
2. `git pull`, then `npm install`.
3. Restart. Projects from version 1 are moved to the new layout at the first start; their old files stay in `DATA_DIR/old-format`.

Voice goes directly between browsers through a public STUN server. In networks that block this, such as some schools, voice needs a TURN server, which this app does not include.

## 6. More than one server

Servers can visit each other, move workspaces, or stand in for each other when one fails. See [docs/SERVERS.md](./docs/SERVERS.md) (in Indonesian).
