# ربط مشغّل الموسيقى الخاص بك

يمكن لأي تطبيق أن يكون مصدرًا للأغاني بتوفير نقطتي HTTP.

## العقد

يحمل كل طلب الترويسة `x-api-key`. ردّ بالرمز 401 إذا كان المفتاح خاطئًا.

| Endpoint | الرد |
|---|---|
| `GET {BASE}/tracks` | `{ "tracks": [{ "id": "abc", "title": "Title", "artist": "Name" }] }` خلال 5 ثوانٍ |
| `GET {BASE}/tracks/{id}/stream` | ملف الصوت مع `Content-Type` الصحيح |

- `id`: حروف وأرقام و `_` أو `-`، حتى 64 حرفًا. ما عدا ذلك يُتخطى.
- ادعم الترويسة `Range` (بالرد 206) حتى يبدأ المنضمون متأخرين من وسط الأغنية.
- استخدم صيغة يشغّلها المتصفح مثل MP3.

## سجّله في خادم Scratch

```
MUSIC_PROVIDERS=mine|http://10.0.0.5:5000|secret-key,other|https://music.example.com/api|other-key
```

الصيغة: `name|BASE|key` مفصولة بفواصل. الاسم حتى 20 حرفًا (حروف وأرقام و `_` و `-`). في وضع mirror استخدم القيمة نفسها على الخادمين. لا تُرسل المفاتيح إلى المتصفح أبدًا. لا يزال `RESONANCE_URL` و `RESONANCE_KEY` القديمان يعملان.

## مثال لمزوّد (Node 18+، Express)

ضع ملفات `*.mp3` في `songs/` وسمّها حسب قواعد `id`.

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

الاختبار: `curl -H "x-api-key: KEY" http://localhost:5000/tracks`

## في Scratch

- **Play for me**: تسمعه أنت وحدك، ولا حاجة للانضمام إلى الصوت.
- **Play for voice**: يسمعه كل من في صوت مساحة العمل. تتوقف الأغاني الخاصة مؤقتًا ثم تُستأنف.
- **Mute voice music**: يكتمه عندك فقط، فيمكنك تشغيل أغنيتك.

يستطيع كل مستخدم للخادم رؤية وتشغيل كل أغنية من كل مزوّد. لا تقدّم إلا الأغاني التي يحق لك مشاركتها.
