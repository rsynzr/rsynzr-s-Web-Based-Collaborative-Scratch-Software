# Arduino ブロック解説

(…) は入力欄、[…] はメニューです。追加ライブラリは [BLOK-LIBRARY.md](BLOK-LIBRARY.md)。

## Start: はじめてのプログラム

1. 上部でボードを選びます。
2. "when Arduino starts" か "repeat forever" をドラッグします。
3. その下にブロックをつなげます。
4. Check を押します。ボードなしで試すなら Simulator です。
5. Upload to board を押します。

## Events: イベント

| Block | 説明 |
|---|---|
| when Arduino starts | 起動時に一度実行 |
| repeat forever | 電源がある間繰り返す |
| every (…) [seconds / milliseconds / minutes] | 一定間隔で実行（他の処理を止めない） |
| when button on pin (…) is [pressed / released] | ボタンを押す・離すと実行（ピンと GND に接続） |
| when (…) becomes true | 条件が真になった時に一度実行 |
| when serial message arrives | シリアルに一行届くと実行 |
| serial message | 最後の受信文 |
| when pin (…) [rises / falls / changes], right away | ピン変化ですぐ割り込む（短くし、待たない） |

## Control: 制御

| Block | 説明 |
|---|---|
| wait (…) seconds | 秒だけ待つ |
| wait (…) milliseconds | ミリ秒だけ待つ |
| repeat (…) {…} | N 回繰り返す |
| forever {…} | ずっと繰り返す |
| count (…) from (…) to (…) by (…) {…} | A から B まで数える |
| if (…) then {…} | 真なら実行 |
| if (…) then {…} else {…} | 真偽で分岐 |
| wait until (…) | 真になるまで待つ |
| repeat until (…) {…} | 真になるまで繰り返す |
| while (…) {…} | 真の間繰り返す |
| leave this loop | ループを抜ける |
| stop the program | 停止する |
| restart the board | 再起動する |

## Pins: ピン

| Block | 説明 |
|---|---|
| set pin (…) to [HIGH / LOW] | HIGH か LOW にする |
| flip pin (…) | 状態を反転 |
| set PWM pin (…) to (…) | 出力 0〜255 |
| pin (…) is HIGH? | HIGH なら真 |
| analog pin (…) | アナログ値 0〜1023 |
| use pin (…) as [input with pull-up / input / output] | ピンのモード設定 |
| length of [HIGH / LOW] pulse on pin (…) (µs) | パルス幅（µs） |

## Lights: ライト

| Block | 説明 |
|---|---|
| turn LED on pin (…) [on / off] | LED を点灯・消灯 |
| blink LED on pin (…) (…) times | N 回点滅 |
| set LED on pin (…) to (…) % brightness | 明るさ 0〜100% |
| fade LED on pin (…) from (…) to (…) % in (…) seconds | 明るさを徐々に変える |
| set RGB LED (…) (…) (…) to (…) | RGB LED の色 |
| NeoPixel strip on pin (…) with (…) lights | テープのピンと数 |
| set light (…) to (…) | 一つの色（1 から） |
| set all lights to (…) | 全部の色 |
| show a rainbow, shifted by (…) | 虹を表示 |
| set strip brightness to (…) % | テープの明るさ |
| turn all lights off | 全消灯 |
| (…) | 色を選ぶ |
| red (…) green (…) blue (…) | 赤緑青で色を作る |
| rainbow colour (…) | 虹の N 番目の色 |

## Displays: 画面

| Block | 説明 |
|---|---|
| LCD [16x2 / 20x4] at address [0x27 / 0x3F] | 20x4 か 0x3F の LCD 用 |
| LCD show (…) at column (…) row (…) | 指定位置に文字表示 |
| LCD clear | LCD を消去 |
| turn LCD light [on / off] | バックライト切替 |
| OLED at address [0x3C / 0x3D] | 0x3D の OLED 用 |
| OLED write (…) at x (…) y (…) size [small / medium / large] | 文字を書く（更新後に表示） |
| OLED draw [box / filled box / circle / line] at x (…) y (…) width (…) height (…) | 図形を描く |
| OLED update the screen | 画面を更新 |
| OLED clear | 描画を消去 |
| 4-digit display CLK (…) DIO (…) | CLK と DIO の指定 |
| show number (…) | 数を表示 |
| show time (…) : (…) | 時刻を表示 |
| clear 4-digit display | 4桁表示を消去 |
| 8×8 matrix DIN (…) CS (…) CLK (…) | マトリクスのピン |
| 8×8 matrix show (…) | 描いた絵を表示 |
| 8×8 matrix turn dot (…) , (…) [on / off] | 点を点灯・消灯 |
| 8×8 matrix clear | 全消灯 |

## Motors: モーター

| Block | 説明 |
|---|---|
| set servo on pin (…) to (…) ° | サーボを 0〜180 度に |
| turn servo on pin (…) to (…) ° in (…) seconds | ゆっくり回す |
| angle of servo on pin (…) | 現在の角度 |
| wheels, left: EN (…) IN1 (…) IN2 (…) right: EN (…) IN1 (…) IN2 (…) | L298N のピン設定 |
| drive [forward ↑ / backward ↓ / left ← / right →] at (…) % speed | 指定速度で走行 |
| run [left / right] wheel at (…) % | 片輪を回す（負は後退） |
| stop driving | 停止 |
| stepper on pins (…) (…) (…) (…) | ステッパーのピン |
| turn stepper (…) [degrees / steps] | 角度かステップで回す |
| turn relay on pin (…) [on / off] | リレー切替 |

## Sound: ブザー

| Block | 説明 |
|---|---|
| play [C4 / D4 / E4 / F4 / G4 / A4 / B4 / C5 / D5 / E5 / F5 / G5 / A5 / B5 / C6] for (…) seconds on pin (…) | 音を鳴らす |
| play (…) Hz for (…) seconds on pin (…) | 周波数で鳴らす |
| start sound (…) Hz on pin (…) | 鳴らし続ける |
| stop sound on pin (…) | 音を止める |
| play sound effect [success / error / alarm / coin / start up] on pin (…) | 効果音 |

## Sensors: センサー

| Block | 説明 |
|---|---|
| button on pin (…) pressed? | 押されていれば真 |
| distance in cm, trig (…) echo (…) | 距離 cm（400 は物なし） |
| [temperature °C / humidity %] from [DHT11 / DHT22] pin (…) | 温度か湿度 |
| [light / soil moisture / gas / sound / water / potentiometer / flame] level on pin (…) (%) | アナログ値 0〜100 |
| motion seen on pin (…)? | 動きを検知で真 |
| joystick [left/right / up/down] on pin (…) | スティック位置 -100〜100 |
| temperature °C from LM35 on pin (…) | LM35 の温度 |
| temperature °C from DS18B20 on pin (…) | DS18B20 の温度（4.7k 抵抗） |
| new IR remote button on pin (…)? | リモコン入力で真 |
| IR button number | ボタン番号 |
| RFID card held up? | カードがあれば真 |
| RFID card number | カード番号 |
| key pressed on 4×4 keypad | 押されたキー |
| tilt angle [X / Y / Z] from MPU6050 | 傾き角度 |
| [air pressure hPa / temperature °C / altitude m] from BMP280 | 気圧・温度・高度 |
| weight from HX711 DT (…) SCK (…) factor (…) | 重さ（factor を調整） |
| touch on pin (…)? | 触れると真 |

## Operators: 演算

| Block | 説明 |
|---|---|
| (…) + (…) | 足す |
| (…) − (…) | 引く |
| (…) × (…) | 掛ける |
| (…) ÷ (…) | 割る |
| pick random (…) to (…) | 乱数 |
| (…) < (…) | より小さい |
| (…) = (…) | 等しい |
| (…) > (…) | より大きい |
| (…) is between (…) and (…) | 範囲内 |
| (…) and (…) | 両方真 |
| (…) or (…) | どちらか真 |
| not (…) | 否定 |
| map (…) : (…) – (…) to (…) – (…) | 値の範囲変換 |
| keep (…) between (…) and (…) | 範囲に収める |
| (…) mod (…) | 余り |
| round (…) | 四捨五入 |
| [smaller / larger] of (…) and (…) | 小さい方・大きい方 |
| [abs / square root / floor / ceiling / sin / cos / tan / ln / log / e ^] of (…) | 数学関数 |
| join (…) (…) | 文字を結合 |
| text (…) is (…) ? | 同じ文字 |
| (…) contains (…) ? | 含む |
| letter (…) of (…) | N 番目の文字 |
| length of (…) | 長さ |
| number in text (…) | 文字から数 |
| (…) with (…) decimals | 小数桁を指定 |

## Variables: 変数

| Block | 説明 |
|---|---|
| (…) | 数値変数の値 |
| set (…) to (…) | 代入する |
| change (…) by (…) | 増減する |
| (…) | 文字変数の値 |
| set text (…) to (…) | 文字を代入 |

## Lists: リスト

| Block | 説明 |
|---|---|
| add (…) to (…) | 末尾に追加 |
| delete all of (…) | 全削除 |
| replace item (…) of (…) with (…) | N 番目を置換 |
| item (…) of (…) | N 番目の値 |
| length of (…) | 個数 |
| average of (…) | 平均 |
| (…) contains (…) ? | 含むなら真 |

## My Blocks: 自作ブロック

| Block | 説明 |
|---|---|
| define my block | 命令ブロックを作る |
| define my reporter … answer with | 値を返すブロックを作る |
| my block (call) | 自作ブロックを実行 |
| my reporter (call) | 結果を使う |
| if … return | 条件で途中終了 |

## Serial: シリアル

| Block | 説明 |
|---|---|
| print (…) | 一行送信 |
| print (…) on the same line | 改行せず送信 |
| plot (…) = (…) | グラフ用に送信 |
| serial message waiting? | 受信待ちがあれば真 |
| read serial message | 受信文を読む |
| use serial speed [9600 / 19200 / 38400 / 57600 / 115200] | 通信速度変更 |

## Wireless: 無線

| Block | 説明 |
|---|---|
| Bluetooth RX (…) TX (…) speed [9600 / 38400 / 115200] | Bluetooth の設定 |
| Bluetooth send (…) | 送信 |
| Bluetooth message waiting? | 受信があれば真 |
| read Bluetooth message | 読む |
| connect to Wi-Fi (…) password (…) | Wi-Fi 接続 |
| Wi-Fi connected? | 接続中なら真 |
| IP address | IP アドレス |
| text from web address (…) | Web の文章を取得 |
| value (…) in JSON (…) | JSON の値を取得 |
| connect to MQTT server (…) as (…) | MQTT に接続 |
| MQTT send (…) to topic (…) | トピックに送信 |
| MQTT listen to topic (…) | トピックを購読 |
| when MQTT message arrives | 受信時に実行 |
| MQTT [message / topic] | 最後の受信内容 |

## Dashboard: ダッシュボード

| Block | 説明 |
|---|---|
| dashboard title (…) background (…) | 題名と背景 |
| dashboard online: Wi-Fi (…) password (…) server (…) id (…) secret (…) PIN (…) | オンライン公開 |
| dashboard [number / gauge / lamp] (…) shows (…) (…) | 数値・ゲージ・ランプ表示 |
| dashboard variable (…) is (…) (…) | 変数と連携 |
| dashboard [switch / button / slider] (…) (…) | 操作部品を読む |

## Time & memory: 時間と記憶

| Block | 説明 |
|---|---|
| timer (seconds) | タイマーの秒数 |
| reset timer | タイマーを戻す |
| milliseconds since start | 起動からのミリ秒 |
| clock [hour / minute / second / day / month / year / day of the week (0 = Sunday)] | 時計の値 |
| clock as text [14:05 / 14:05:09 / 31/12/2026] | 時刻の文字列 |
| set clock to (…) : (…) | 時計を合わせる |
| remember (…) in slot (…) | 電源を切っても保存 |
| number in slot (…) | 保存値を読む |

## C++ code: C++ コード

| Block | 説明 |
|---|---|
| C++ (…) | C++ を一行挿入 |
| C++ number (…) | 数値の式 |
| C++ text (…) | 文字の式 |
| C++ at the top (…) | 先頭に置くコード |
| note: (…) | メモ（何もしない） |

