# 次に作業する人へのメモ

## 構成

| 場所 | 内容 |
|---|---|
| `server.js` | 各部をまとめる：HTTP、ライブ接続、起動と停止 |
| `server/storage.js` | ディスク上のファイル：ジャーナル、版、アセット、バージョン1データの移行 |
| `server/projects.js` | メモリ上のルーム：読み込み、編集の記録、保存、置き換え、復元 |
| `server/saving.js` | プロジェクトが新しい版になるタイミング |
| `server/live.js` | WebSocket：メンバー、チャット、音声シグナル、編集の中継 |
| `server/scratch-rooms.js`, `server/arduino-rooms.js` | ワークスペースの種類ごとのメッセージ検査 |
| `server/project-api.js`, `accounts.js`, `school-routes.js`, `arduino-routes.js` | HTTP ルート |
| `server/arduino-compiler.js` | `arduino-cli` のキュー、サンドボックス、結果 |
| `server/arduino-packages.js`, `library-reader.js` | ライブラリの検索と導入、C++ ヘッダーからブロックを生成 |
| `shared/` | サーバーとブラウザで共用：ボード、Scratch 編集のルール |
| `src/scratch/` | TurboWarp のフレーム、ライブ編集、スプライト、変数 |
| `src/arduino/` | ブロック定義、C++ 生成、同期、シミュレーター、書き込み |
| `tw/` | TurboWarp エディターのビルド。手作業で変更しない |

## 動作を保つためのルール

- **ブロック ID は全員で同じでなければならない。** `vm.toJSON()` は `allowOptimization: false` を渡さないと ID を短縮し、保存済みプロジェクトは既定値の ID を省略する。必ず `src/scratch/project.js` の `readProject()` と `readSprite()` を使う。
- **スプライトの変更**は変わった項目だけを送る（`src/scratch/target-sync.js`）。未送信の自分の変更は、後の番号が付くため、他の変更が届いても保持される。コスチュームと音は元にしたリストと一緒に送り、サーバーが両方のリストを統合する（`mergeLists`）。スプライトは画面上の名前ではなく、最後の番号付き変更の名前で全員に識別される。
- **`shared/scratch-model.js` は時刻、乱数、キーの順序に依存してはならない。** サーバーとブラウザが別々に実行し、同じ結果になる必要がある。適合しなくなった編集は何もしない。
- 編集はジャーナルに記録されてから確定する。版は `project.json` に載って初めて有効になる。
- Arduino のブロックはブラウザ内の Blockly が統合するため、完成したプログラムはサーバーがブラウザに要求する（`project:save-please`）。
- Arduino ブロックの既定値はブラウザごとに ID が異なる。`src/arduino/sync.js` は親と入力で指定する。
- Scratch のコメントイベントは `toJson()` と `fromJson()` を通すと失われる。`src/scratch/session.js` の `applyEdit()` が不足分を補う。
- ユーザーがコンパイラに送るものはすべて `server/sketch-check.js` を通る。コンパイラはデータフォルダーを隠した `bwrap` 内で動く。

## 既知の制限

- 一覧でのスプライトの順序と重なり順はリアルタイムで共有されない。
- ステージに表示した変数は、他の人がプロジェクトを開き直すと表示される。
- 音声用の TURN サーバーはない。
- シミュレーターは Uno と同じ動作をする。他のボードはコンパイルと書き込みのみ。

## 何かを変更した後

`npm test` を実行する。ライブ編集については、1つのプロジェクトを2つのブラウザで開き、同じブロックの列を両方で編集して、結果が一致することも確認する。`shared/boards.js` やブロックを変更したら全ブロックをコンパイルする：`test/samples.js` がブロックごとのプログラムを作る。

`node scripts/update-boards.mjs <folder>` は Arduino コアのクローンからボード一覧を作り直す。
