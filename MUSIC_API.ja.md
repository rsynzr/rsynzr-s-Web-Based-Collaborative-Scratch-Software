# 自分の音楽プレーヤーをつなぐ

2つの HTTP エンドポイントを用意すれば、どんなアプリでも曲の提供元になれます。

## 仕様

すべてのリクエストに `x-api-key` ヘッダーが付きます。キーが違う場合は 401 を返します。

| Endpoint | 応答 |
|---|---|
| `GET {BASE}/tracks` | `{ "tracks": [{ "id": "abc", "title": "Title", "artist": "Name" }] }` を5秒以内に返す |
| `GET {BASE}/tracks/{id}/stream` | 正しい `Content-Type` の音声ファイル |

- `id`：英字、数字、`_`、`-` で最大64文字。それ以外は無視されます。
- 途中から参加する人が曲の途中で再生できるよう、`Range` ヘッダーに対応します（206 を返す）。
- MP3 などブラウザで再生できる形式を使います。

## Scratch サーバーに登録する

```
MUSIC_PROVIDERS=mine|http://10.0.0.5:5000|secret-key,other|https://music.example.com/api|other-key
```

形式は `name|BASE|key` で、カンマで区切ります。名前は20文字まで（英字、数字、`_`、`-`）。mirror モードでは両サーバーで同じ値にします。キーはブラウザに送られません。以前の `RESONANCE_URL` と `RESONANCE_KEY` も使えます。

## 提供元の例（Node 18+、Express）

`*.mp3` ファイルを `songs/` に置き、`id` のルールに沿った名前を付けます。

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

テスト：`curl -H "x-api-key: KEY" http://localhost:5000/tracks`

## Scratch での動作

- **Play for me**：自分だけに聞こえます。ボイスに参加する必要はありません。
- **Play for voice**：ワークスペースのボイスにいる全員に聞こえます。個人の曲は一時停止し、終わると再開します。
- **Mute voice music**：自分の側だけミュートするので、自分の曲を再生できます。

サーバーのすべてのユーザーが、すべての提供元のすべての曲を閲覧・再生できます。共有してよい曲だけを提供してください。
