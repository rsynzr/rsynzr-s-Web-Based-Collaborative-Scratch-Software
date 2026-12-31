# Connecting your own music player

Any app can be a song source by providing two HTTP endpoints.

## Contract

Every request carries an `x-api-key` header. Reply 401 if the key is wrong.

| Endpoint | Reply |
|---|---|
| `GET {BASE}/tracks` | `{ "tracks": [{ "id": "abc", "title": "Title", "artist": "Name" }] }` within 5 seconds |
| `GET {BASE}/tracks/{id}/stream` | The audio file with the correct `Content-Type` |

- `id`: letters, digits, `_` or `-`, up to 64 characters. Others are skipped.
- Support the `Range` header (reply 206) so late joiners can start mid-song.
- Use a browser-playable format such as MP3.

## Register it on the Scratch server

```
MUSIC_PROVIDERS=mine|http://10.0.0.5:5000|secret-key,other|https://music.example.com/api|other-key
```

Format: `name|BASE|key`, comma-separated. Names have up to 20 characters (letters, digits, `_`, `-`). In mirror mode use the same value on both servers. Keys are never sent to the browser. The older `RESONANCE_URL` and `RESONANCE_KEY` still work.

## Example provider (Node 18+, Express)

Put `*.mp3` files in `songs/`, named by the `id` rules.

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
  res.sendFile(`${req.params.id}.mp3`, { root: dir }); // Range is already handled
});
app.listen(5000);
```

Test: `curl -H "x-api-key: KEY" http://localhost:5000/tracks`

## In Scratch

- **Play for me**: only you hear it; no need to join voice.
- **Play for voice**: everyone in the workspace's voice hears it. Private songs pause and resume afterwards.
- **Mute voice music**: mutes it for you only, so you can play your own song.

Every user of the server can see and play every song from every provider. Only offer songs you may share.
