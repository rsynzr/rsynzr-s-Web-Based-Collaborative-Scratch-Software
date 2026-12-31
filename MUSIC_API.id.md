# Menghubungkan pemutar musik sendiri

Aplikasi apa pun bisa jadi sumber lagu. Cukup sediakan dua endpoint HTTP.

## Kontrak

Setiap permintaan membawa header `x-api-key`. Tolak dengan 401 kalau kuncinya salah.

| Endpoint | Balasan |
|---|---|
| `GET {BASE}/tracks` | `{ "tracks": [{ "id": "abc", "title": "Judul", "artist": "Nama" }] }` dalam 5 detik |
| `GET {BASE}/tracks/{id}/stream` | File audio dengan `Content-Type` yang benar |

- `id` hanya huruf, angka, `_` atau `-`, maksimal 64 karakter. Lagu dengan id lain dilewati.
- Dukung header `Range` (balas 206) supaya orang yang baru masuk voice bisa mulai di tengah lagu.
- Pakai format yang bisa diputar browser, misalnya MP3.

## Daftarkan di server Scratch

```
MUSIC_PROVIDERS=punyaku|http://10.0.0.5:5000|kunci-rahasia,lain|https://musik.example.com/api|kunci-lain
```

Format: `nama|BASE|kunci`, dipisah koma. Nama maksimal 20 karakter (huruf, angka, `_`, `-`). Di mode mirror, isi sama di kedua server. Kunci tidak pernah dikirim ke browser.

Resonance lama tetap jalan lewat `RESONANCE_URL` dan `RESONANCE_KEY`.

## Contoh penyedia (Node 18+, Express)

Simpan lagu `*.mp3` di folder `songs/`, dengan nama file sesuai aturan `id`.

```js
import express from 'express';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const app = express();
const dir = resolve('songs');
app.use((req, res, next) => (process.env.API_KEY && req.get('x-api-key') === process.env.API_KEY ? next() : res.sendStatus(401)));
app.get('/tracks', (req, res) => res.json({
  tracks: readdirSync(dir).filter((f) => f.endsWith('.mp3')).map((f) => ({ id: f.slice(0, -4), title: f.slice(0, -4), artist: '' }))
}));
app.get('/tracks/:id/stream', (req, res) => {
  if (!/^[\w-]{1,64}$/.test(req.params.id)) return res.sendStatus(404);
  res.sendFile(`${req.params.id}.mp3`, { root: dir }); // Range sudah ditangani
});
app.listen(5000);
```

Tes: `curl -H "x-api-key: KUNCI" http://localhost:5000/tracks`

## Perilaku di Scratch

- **Play for me**: hanya kamu yang dengar, tidak perlu masuk voice.
- **Play for voice**: semua orang di voice workspace itu mendengar. Lagu pribadi dijeda, lalu lanjut setelah musik voice berhenti.
- **Mute voice music**: musik voice dibisukan untukmu saja dan kamu bisa memutar lagu sendiri.

Semua pengguna server bisa melihat dan memutar semua lagu dari semua penyedia. Sediakan hanya lagu yang boleh dibagikan.
