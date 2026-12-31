# 接入你自己的音乐播放器

任何应用只要提供两个 HTTP 端点，就能作为歌曲来源。

## 约定

每个请求都带有 `x-api-key` 请求头。密钥错误时返回 401。

| Endpoint | 响应 |
|---|---|
| `GET {BASE}/tracks` | 在 5 秒内返回 `{ "tracks": [{ "id": "abc", "title": "Title", "artist": "Name" }] }` |
| `GET {BASE}/tracks/{id}/stream` | 带正确 `Content-Type` 的音频文件 |

- `id`：字母、数字、`_` 或 `-`，最多 64 个字符。其他的会被跳过。
- 支持 `Range` 请求头（返回 206），让后加入的人能从歌曲中途开始。
- 使用浏览器可播放的格式，例如 MP3。

## 在 Scratch 服务器上登记

```
MUSIC_PROVIDERS=mine|http://10.0.0.5:5000|secret-key,other|https://music.example.com/api|other-key
```

格式：`name|BASE|key`，用逗号分隔。名称最多 20 个字符（字母、数字、`_`、`-`）。mirror 模式下两台服务器使用相同的值。密钥从不发送给浏览器。旧的 `RESONANCE_URL` 和 `RESONANCE_KEY` 仍然有效。

## 来源示例（Node 18+，Express）

把 `*.mp3` 文件放进 `songs/`，按 `id` 规则命名。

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

测试：`curl -H "x-api-key: KEY" http://localhost:5000/tracks`

## 在 Scratch 中

- **Play for me**：只有你能听到，无需加入语音。
- **Play for voice**：工作区语音中的所有人都能听到。个人歌曲会暂停，之后继续。
- **Mute voice music**：只对你静音，这样你可以播放自己的歌。

服务器上的每个用户都能看到并播放所有来源的所有歌曲。只提供你有权分享的歌曲。
