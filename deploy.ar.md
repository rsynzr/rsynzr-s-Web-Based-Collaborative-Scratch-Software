# التثبيت على خادم

استخدم خادم Linux مع Node.js 22.12 أو أحدث وأقل من 25. يكفي 1 غيغابايت لـ Scratch، ويلزم 2 لـ Arduino (و4 لـ ESP32).

## 1. على VPS

```bash
sudo apt install -y git bubblewrap python3
git clone https://github.com/rsynzr/rsynzr-s-Web-Based-Collaborative-Scratch-Software.git collab
cd collab
cp .env.example .env
npm install
npm run arduino:setup
npm start
```

- يعزل `bubblewrap` المترجم، وبدونه لا يستطيع المستخدمون رفع مكتباتهم.
- تحتاج حزم ESP32 و ESP8266 إلى `python3`.

ليبقى يعمل أنشئ `/etc/systemd/system/collab.service`:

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

## 2. اللوحات ومساحة القرص

| الاسم | اللوحات | الحجم |
|---|---|---|
| `avr` | Uno, Nano, Mega, Leonardo, Micro | 250 MB |
| `esp8266` | NodeMCU, D1 mini, ESP8266 | 700 MB |
| `esp32` | ESP32, S2, S3, C3, C5, C6, H2, P4 | 6 GB |
| `rp2040` | Raspberry Pi Pico, Pico W, Pico 2 | 2.5 GB |
| `renesas`, `megaavr`, `samd`, `mbed`, `sam` | Uno R4, Nano Every, Zero, MKR, Nano 33 BLE, Due | 250 MB – 1.5 GB |
| `stm32`, `teensy`, `attiny` | Blue Pill, Nucleo, Teensy, ATtiny85 | 300 MB – 3.5 GB |

أضف بالأمر `npm run arduino:setup -- --boards=rp2040,stm32` أو من الموقع بحساب المالك (الأول أو `ADMIN_USERS`). يُتخطى التثبيت إذا امتلأ القرص. أول ترجمة تستغرق من دقيقة إلى ثلاث.

## 3. HTTPS

الصوت ورفع البرامج يحتاجان HTTPS. اضبط `COOKIE_SECURE=true`.

مع **Cloudflare Tunnel**:

شغّل `cloudflared` حيث يمكنه الوصول إلى منفذ التطبيق.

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

اضبط `TRUST_CF_HEADERS=true` فقط إذا كان المنفذ لا يُبلغ إلا عبر Cloudflare.

مع **nginx**:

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

1. خصص منفذاً واضبط `PORT`.
2. ارفع الملفات دون `node_modules`، وأمر التشغيل `npm start`.
3. ضع `DATA_DIR` في تخزين دائم.
4. لـ Arduino اضبط `ARDUINO_AUTO_SETUP=true`. دون `python3` لا تعمل لوحات ESP.

## 5. الترقية والنسخ الاحتياطي

1. انسخ `DATA_DIR` احتياطياً (يمكن دون `arduino`). يمكن تنزيل `DATA_DIR/arduino` من جديد.
2. `git pull` ثم `npm install`.
3. أعد التشغيل. تبقى الملفات القديمة في `DATA_DIR/old-format`.

يمر الصوت مباشرة عبر STUN عام، والشبكات التي تمنعه تحتاج خادم TURN غير مضمن.

## 6. أكثر من خادم

للزيارة والنقل والاحتياط انظر [SERVERS.md](./SERVERS.md).
