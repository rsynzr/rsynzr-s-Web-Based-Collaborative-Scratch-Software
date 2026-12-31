# rsynzr's Scratch Collab

ブロックで Scratch のゲームや Arduino の作品を、みんなで同時にリアルタイムで作れます。自分のサーバーで動かします。

- **Scratch ワークスペース**は完全な [TurboWarp](https://turbowarp.org/) エディターを使います。ブロック、スプライト、コスチューム、音、変数、コメントが全員に同時に届きます。
- **Arduino ワークスペース**には約160個のブロックを持つ専用エディターがあります。ブロックは C++ になり、サーバーがコンパイルし、ブラウザが USB でボードに送ります。ボードがない人向けのシミュレーターもあります。
- **約850種類のボード**（公式の Arduino コアより）：Uno、Nano、Mega、Leonardo、Uno R4、すべての ESP32 と ESP8266、Raspberry Pi Pico、STM32 など。
- **あらゆる Arduino ライブラリ。** エディターから公式一覧を検索するとサーバーが導入します。.zip ファイルや GitHub のリンクも使えます。関数はブロックとして現れます。
- **版の履歴。** すべての編集はすぐに保存されます。時点に名前を付けて戻れます。
- **人。** 招待、閲覧者と編集者、チャット、音声、カーソル、課題付きのクラス。

使い方は[ガイド](docs/GUIDE.md)、サーバーへの設置は [deploy.md](docs/deploy.md) で説明しています。

## 実行

Node.js 22.12 以上 25 未満が必要です。

```bash
cp .env.example .env
npm install
npm start
```

`http://localhost:4173` を開いてアカウントを作成します。最初のアカウントがサーバーを管理し、ボードを導入できます。

Arduino のプログラムをコンパイルするには、その最初のユーザーで Arduino ワークスペースの **Check** を押すか、次を実行します：

```bash
npm run arduino:setup
```

`arduino-cli`、ボード、ライブラリが `DATA_DIR/arduino` にダウンロードされます。Uno、ESP8266、ESP32 を合わせて約 8 GB 必要です。`npm run arduino:setup -- --boards=avr` なら 1 GB 未満です。

開発時は `npm run dev` を使うと、変更時にページが再読み込みされます。

## プロジェクトの保存方法

各プロジェクトは `DATA_DIR/projects` に1つのフォルダーを持ちます：

| ファイル | 内容 |
|---|---|
| `project.json` | 名前、メンバー、設定、版の一覧 |
| `journal.jsonl` | 最新版以降の編集（1行に1件） |
| `versions/` | 過去の時点のプロジェクト全体（圧縮） |
| `assets/` | コスチュームと音（それぞれ1回だけ保存） |
| `chat.json`, `sketch.ino` | 直近のメッセージと、Arduino プロジェクトの C++ |

編集はジャーナルに記録されてからブラウザに確定が返ります。操作が途切れると、サーバーはジャーナルを新しい版にします。現在に近い版は数分ごと、古い版は数時間ごとか1日1回の間隔で残り、名前付きの版はずっと残ります。いつクラッシュしても、最後に確定した編集の状態が残ります。

バージョン1のプロジェクトは初回起動時にこの構成へ移されます。古いファイルは `DATA_DIR/old-format` に残るので、問題がなければそのフォルダーを削除してください。

## リアルタイム編集の仕組み

サーバーはすべての編集に番号を付けます。全員が同じ順番で同じルール（Scratch は `shared/scratch-model.js`、Arduino は Blockly）で適用するため、全員が同じプロジェクトになります。自分の操作はすぐに表示されます。2人が同じブロックを同時に変更した場合は番号の大きい編集が優先され、両方の画面が同じ結果になります。

## テスト

```bash
npm test
```

テストは一時フォルダーで実際のサーバーを起動します。Arduino プログラムのコンパイルとシミュレーションのテストは、`ARDUINO_CLI` が動作する `arduino-cli` を指すときに実行されます。

## ライセンス

Copyright (C) 2026 プロジェクト貢献者。

本プログラムはフリーソフトウェアです。Free Software Foundation が公開する GNU General Public License バージョン3の条件で再配布・改変できます。一切の保証なしで配布されます。[LICENSE](LICENSE) を参照してください。

Scratch エディターは [TurboWarp](https://github.com/TurboWarp)（GPL-3.0）です。Arduino エディターは [Blockly](https://github.com/google/blockly)（Apache-2.0）、[avr8js](https://github.com/wokwi/avr8js)（MIT）、[esptool-js](https://github.com/espressif/esptool-js)（Apache-2.0）を使用しています。本プロジェクトは TurboWarp、Scratch Foundation、Arduino とは無関係です。
