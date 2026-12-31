# ライブラリブロック解説

アプリに同梱されているライブラリのブロックです。エディターと同じライブラリ読み取り機能で読み込んでいます。サーバーのバージョンは少し異なる場合があります。

## 使い方

1. **Libraries** を押して検索し、**Add** を押します。ブロックはブロック一覧の最後に表示されます。
2. **new … called …** ブロックを **when Arduino starts** の下に置きます。用意済みのオブジェクト（IrReceiver など）には不要です。
3. 準備ブロック（**begin** または **init**）を一度実行します。
4. ほかのブロックを使います。丸いブロックは値を、六角形のブロックは真か偽を返します。

「上級」と書かれたブロックは、ライブラリのドキュメントを読んだ人向けです。

## Adafruit GFX Library

### Adafruit_GFX

| Block | 説明 |
|---|---|
| new Adafruit_GFX called gfx w (…) h (…) | 指定したピンや設定で Adafruit_GFX オブジェクトを作成 |
| gfx draw pixel x (…) y (…) color (…) | 点を1つ描く |
| gfx start write | 描画シーケンスを開始 |
| gfx write pixel x (…) y (…) color (…) | 点（描画シーケンス内） |
| gfx write fill rect x (…) y (…) w (…) h (…) color (…) | 塗りつぶし四角形（描画シーケンス内） |
| gfx write fastVLine x (…) y (…) h (…) color (…) | 縦線（描画シーケンス内） |
| gfx write fastHLine x (…) y (…) w (…) color (…) | 横線（描画シーケンス内） |
| gfx write line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | 直線（描画シーケンス内） |
| gfx end write | 描画シーケンスを終了 |
| gfx clear display | 画面メモリの絵を消去 |
| gfx display | 内容を画面に表示（LCD では文字表示をオン） |
| gfx set rotation r (…) | 画面を回転（0-3） |
| gfx invert display i (…) | 画面の色を反転 |
| gfx draw fastVLine x (…) y (…) h (…) color (…) | 縦線を描く |
| gfx draw fastHLine x (…) y (…) w (…) color (…) | 横線を描く |
| gfx fill rect x (…) y (…) w (…) h (…) color (…) | 塗りつぶし四角形 |
| gfx fill screen color (…) | 画面全体を塗る |
| gfx draw line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | 直線を描く |
| gfx draw rect x (…) y (…) w (…) h (…) color (…) | 四角形を描く |
| gfx draw circle x0 (…) y0 (…) r (…) color (…) | 円を描く |
| gfx draw circle helper x0 (…) y0 (…) r (…) cornername (…) color (…) | 四分円の弧を描く（補助） |
| gfx fill circle x0 (…) y0 (…) r (…) color (…) | 塗りつぶし円 |
| gfx fill circle helper x0 (…) y0 (…) r (…) cornername (…) delta (…) color (…) | 円の一部を塗る（補助） |
| gfx fill quarter circle x0 (…) y0 (…) r (…) corners (…) color (…) | 塗りつぶし四分円 |
| gfx draw ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | 楕円を描く |
| gfx fill ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | 塗りつぶし楕円 |
| gfx draw triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | 三角形を描く |
| gfx fill triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | 塗りつぶし三角形 |
| gfx draw round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | 角丸四角形を描く |
| gfx fill round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | 塗りつぶし角丸四角形 |
| gfx draw rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | 傾いた四角形を描く |
| gfx fill rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | 傾いた塗りつぶし四角形 |
| gfx draw char x (…) y (…) c (…) color (…) bg (…) size (…) | 1文字を描く |
| gfx set text size sx (…) sy (…) | 文字サイズ |
| gfx set font | フォントを選ぶ |
| gfx decodeUTF8 c (…) | UTF-8 テキストの1バイトを解読（値を返す） |
| gfx get text size x | 横方向の文字倍率（値を返す） |
| gfx get text size y | 縦方向の文字倍率（値を返す） |
| gfx set cursor x (…) y (…) | 書き込み位置を移動（列/x、行/y） |
| gfx set cursor x x (…) | 横の書き込み位置 |
| gfx set cursor y y (…) | 縦の書き込み位置 |

### Adafruit_GFX_Button

| Block | 説明 |
|---|---|
| new Adafruit_GFX_Button called gFX_Button | Adafruit_GFX_Button オブジェクトを作成 |
| gFX_Button draw button inverted (…) | ボタンを画面に描く |
| gFX_Button contains x (…) y (…) | 点 (x,y) がボタン内なら真（値を返す） |
| gFX_Button contains x (…) y (…) | 点 (x,y) がボタン内なら真 |
| gFX_Button press p (…) | 押されているかをボタンに伝える |
| gFX_Button just pressed | ボタンが押された瞬間に真（値を返す） |
| gFX_Button just released | ボタンが離された瞬間に真（値を返す） |
| gFX_Button is pressed | 画面上のボタンが押されていれば真（値を返す） |
| gFX_Button get label | ボタンの文字（値を返す） |
| gFX_Button set label label (…) | ボタンの文字を変える |

### GFXcanvas1

| Block | 説明 |
|---|---|
| new GFXcanvas1 called gfXcanvas1 w (…) h (…) | 指定したピンや設定で GFXcanvas1 オブジェクトを作成 |
| gfXcanvas1 draw pixel x (…) y (…) color (…) | 点を1つ描く |
| gfXcanvas1 fill screen color (…) | 画面全体を塗る |
| gfXcanvas1 draw fastVLine x (…) y (…) h (…) color (…) | 縦線を描く |
| gfXcanvas1 draw fastHLine x (…) y (…) w (…) color (…) | 横線を描く |
| gfXcanvas1 get pixel x (…) y (…) | 位置 (x,y) の点を読む（値を返す） |
| gfXcanvas1 start write | 描画シーケンスを開始 |
| gfXcanvas1 write pixel x (…) y (…) color (…) | 点（描画シーケンス内） |
| gfXcanvas1 write fill rect x (…) y (…) w (…) h (…) color (…) | 塗りつぶし四角形（描画シーケンス内） |
| gfXcanvas1 write fastVLine x (…) y (…) h (…) color (…) | 縦線（描画シーケンス内） |
| gfXcanvas1 write fastHLine x (…) y (…) w (…) color (…) | 横線（描画シーケンス内） |
| gfXcanvas1 write line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | 直線（描画シーケンス内） |
| gfXcanvas1 end write | 描画シーケンスを終了 |
| gfXcanvas1 clear display | 画面メモリの絵を消去 |
| gfXcanvas1 display | 内容を画面に表示（LCD では文字表示をオン） |
| gfXcanvas1 set rotation r (…) | 画面を回転（0-3） |
| gfXcanvas1 invert display i (…) | 画面の色を反転 |
| gfXcanvas1 fill rect x (…) y (…) w (…) h (…) color (…) | 塗りつぶし四角形 |
| gfXcanvas1 draw line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | 直線を描く |
| gfXcanvas1 draw rect x (…) y (…) w (…) h (…) color (…) | 四角形を描く |
| gfXcanvas1 draw circle x0 (…) y0 (…) r (…) color (…) | 円を描く |
| gfXcanvas1 draw circle helper x0 (…) y0 (…) r (…) cornername (…) color (…) | 四分円の弧を描く（補助） |
| gfXcanvas1 fill circle x0 (…) y0 (…) r (…) color (…) | 塗りつぶし円 |
| gfXcanvas1 fill circle helper x0 (…) y0 (…) r (…) cornername (…) delta (…) color (…) | 円の一部を塗る（補助） |
| gfXcanvas1 fill quarter circle x0 (…) y0 (…) r (…) corners (…) color (…) | 塗りつぶし四分円 |
| gfXcanvas1 draw ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | 楕円を描く |
| gfXcanvas1 fill ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | 塗りつぶし楕円 |
| gfXcanvas1 draw triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | 三角形を描く |
| gfXcanvas1 fill triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | 塗りつぶし三角形 |
| gfXcanvas1 draw round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | 角丸四角形を描く |
| gfXcanvas1 fill round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | 塗りつぶし角丸四角形 |
| gfXcanvas1 draw rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | 傾いた四角形を描く |
| gfXcanvas1 fill rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | 傾いた塗りつぶし四角形 |
| gfXcanvas1 draw char x (…) y (…) c (…) color (…) bg (…) size (…) | 1文字を描く |
| gfXcanvas1 set text size sx (…) sy (…) | 文字サイズ |
| gfXcanvas1 set font | フォントを選ぶ |
| gfXcanvas1 decodeUTF8 c (…) | UTF-8 テキストの1バイトを解読（値を返す） |
| gfXcanvas1 get text size x | 横方向の文字倍率（値を返す） |
| gfXcanvas1 get text size y | 縦方向の文字倍率（値を返す） |
| gfXcanvas1 set cursor x (…) y (…) | 書き込み位置を移動（列/x、行/y） |
| gfXcanvas1 set cursor x x (…) | 横の書き込み位置 |

### GFXcanvas8

| Block | 説明 |
|---|---|
| new GFXcanvas8 called gfXcanvas8 w (…) h (…) | 指定したピンや設定で GFXcanvas8 オブジェクトを作成 |
| gfXcanvas8 draw pixel x (…) y (…) color (…) | 点を1つ描く |
| gfXcanvas8 fill screen color (…) | 画面全体を塗る |
| gfXcanvas8 draw fastVLine x (…) y (…) h (…) color (…) | 縦線を描く |
| gfXcanvas8 draw fastHLine x (…) y (…) w (…) color (…) | 横線を描く |
| gfXcanvas8 get pixel x (…) y (…) | 位置 (x,y) の点を読む（値を返す） |
| gfXcanvas8 start write | 描画シーケンスを開始 |
| gfXcanvas8 write pixel x (…) y (…) color (…) | 点（描画シーケンス内） |
| gfXcanvas8 write fill rect x (…) y (…) w (…) h (…) color (…) | 塗りつぶし四角形（描画シーケンス内） |
| gfXcanvas8 write fastVLine x (…) y (…) h (…) color (…) | 縦線（描画シーケンス内） |
| gfXcanvas8 write fastHLine x (…) y (…) w (…) color (…) | 横線（描画シーケンス内） |
| gfXcanvas8 write line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | 直線（描画シーケンス内） |
| gfXcanvas8 end write | 描画シーケンスを終了 |
| gfXcanvas8 clear display | 画面メモリの絵を消去 |
| gfXcanvas8 display | 内容を画面に表示（LCD では文字表示をオン） |
| gfXcanvas8 set rotation r (…) | 画面を回転（0-3） |
| gfXcanvas8 invert display i (…) | 画面の色を反転 |
| gfXcanvas8 fill rect x (…) y (…) w (…) h (…) color (…) | 塗りつぶし四角形 |
| gfXcanvas8 draw line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | 直線を描く |
| gfXcanvas8 draw rect x (…) y (…) w (…) h (…) color (…) | 四角形を描く |
| gfXcanvas8 draw circle x0 (…) y0 (…) r (…) color (…) | 円を描く |
| gfXcanvas8 draw circle helper x0 (…) y0 (…) r (…) cornername (…) color (…) | 四分円の弧を描く（補助） |
| gfXcanvas8 fill circle x0 (…) y0 (…) r (…) color (…) | 塗りつぶし円 |
| gfXcanvas8 fill circle helper x0 (…) y0 (…) r (…) cornername (…) delta (…) color (…) | 円の一部を塗る（補助） |
| gfXcanvas8 fill quarter circle x0 (…) y0 (…) r (…) corners (…) color (…) | 塗りつぶし四分円 |
| gfXcanvas8 draw ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | 楕円を描く |
| gfXcanvas8 fill ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | 塗りつぶし楕円 |
| gfXcanvas8 draw triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | 三角形を描く |
| gfXcanvas8 fill triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | 塗りつぶし三角形 |
| gfXcanvas8 draw round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | 角丸四角形を描く |
| gfXcanvas8 fill round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | 塗りつぶし角丸四角形 |
| gfXcanvas8 draw rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | 傾いた四角形を描く |
| gfXcanvas8 fill rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | 傾いた塗りつぶし四角形 |
| gfXcanvas8 draw char x (…) y (…) c (…) color (…) bg (…) size (…) | 1文字を描く |
| gfXcanvas8 set text size sx (…) sy (…) | 文字サイズ |
| gfXcanvas8 set font | フォントを選ぶ |
| gfXcanvas8 decodeUTF8 c (…) | UTF-8 テキストの1バイトを解読（値を返す） |
| gfXcanvas8 get text size x | 横方向の文字倍率（値を返す） |
| gfXcanvas8 get text size y | 縦方向の文字倍率（値を返す） |
| gfXcanvas8 set cursor x (…) y (…) | 書き込み位置を移動（列/x、行/y） |
| gfXcanvas8 set cursor x x (…) | 横の書き込み位置 |

### GFXcanvas16

| Block | 説明 |
|---|---|
| new GFXcanvas16 called gfXcanvas16 w (…) h (…) | 指定したピンや設定で GFXcanvas16 オブジェクトを作成 |
| gfXcanvas16 draw pixel x (…) y (…) color (…) | 点を1つ描く |
| gfXcanvas16 fill screen color (…) | 画面全体を塗る |
| gfXcanvas16 byte swap | 色のバイト順を入れ替える |
| gfXcanvas16 draw fastVLine x (…) y (…) h (…) color (…) | 縦線を描く |
| gfXcanvas16 draw fastHLine x (…) y (…) w (…) color (…) | 横線を描く |
| gfXcanvas16 get pixel x (…) y (…) | 位置 (x,y) の点を読む（値を返す） |
| gfXcanvas16 start write | 描画シーケンスを開始 |
| gfXcanvas16 write pixel x (…) y (…) color (…) | 点（描画シーケンス内） |
| gfXcanvas16 write fill rect x (…) y (…) w (…) h (…) color (…) | 塗りつぶし四角形（描画シーケンス内） |
| gfXcanvas16 write fastVLine x (…) y (…) h (…) color (…) | 縦線（描画シーケンス内） |
| gfXcanvas16 write fastHLine x (…) y (…) w (…) color (…) | 横線（描画シーケンス内） |
| gfXcanvas16 write line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | 直線（描画シーケンス内） |
| gfXcanvas16 end write | 描画シーケンスを終了 |
| gfXcanvas16 clear display | 画面メモリの絵を消去 |
| gfXcanvas16 display | 内容を画面に表示（LCD では文字表示をオン） |
| gfXcanvas16 set rotation r (…) | 画面を回転（0-3） |
| gfXcanvas16 invert display i (…) | 画面の色を反転 |
| gfXcanvas16 fill rect x (…) y (…) w (…) h (…) color (…) | 塗りつぶし四角形 |
| gfXcanvas16 draw line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | 直線を描く |
| gfXcanvas16 draw rect x (…) y (…) w (…) h (…) color (…) | 四角形を描く |
| gfXcanvas16 draw circle x0 (…) y0 (…) r (…) color (…) | 円を描く |
| gfXcanvas16 draw circle helper x0 (…) y0 (…) r (…) cornername (…) color (…) | 四分円の弧を描く（補助） |
| gfXcanvas16 fill circle x0 (…) y0 (…) r (…) color (…) | 塗りつぶし円 |
| gfXcanvas16 fill circle helper x0 (…) y0 (…) r (…) cornername (…) delta (…) color (…) | 円の一部を塗る（補助） |
| gfXcanvas16 fill quarter circle x0 (…) y0 (…) r (…) corners (…) color (…) | 塗りつぶし四分円 |
| gfXcanvas16 draw ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | 楕円を描く |
| gfXcanvas16 fill ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | 塗りつぶし楕円 |
| gfXcanvas16 draw triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | 三角形を描く |
| gfXcanvas16 fill triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | 塗りつぶし三角形 |
| gfXcanvas16 draw round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | 角丸四角形を描く |
| gfXcanvas16 fill round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | 塗りつぶし角丸四角形 |
| gfXcanvas16 draw rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | 傾いた四角形を描く |
| gfXcanvas16 fill rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | 傾いた塗りつぶし四角形 |
| gfXcanvas16 draw char x (…) y (…) c (…) color (…) bg (…) size (…) | 1文字を描く |
| gfXcanvas16 set text size sx (…) sy (…) | 文字サイズ |
| gfXcanvas16 set font | フォントを選ぶ |
| gfXcanvas16 decodeUTF8 c (…) | UTF-8 テキストの1バイトを解読（値を返す） |
| gfXcanvas16 get text size x | 横方向の文字倍率（値を返す） |
| gfXcanvas16 get text size y | 縦方向の文字倍率（値を返す） |
| gfXcanvas16 set cursor x (…) y (…) | 書き込み位置を移動（列/x、行/y） |

### Adafruit_GrayOLED

| Block | 説明 |
|---|---|
| new Adafruit_GrayOLED called grayOLED bpp (…) w (…) h (…) | 指定したピンや設定で Adafruit_GrayOLED オブジェクトを作成 |
| grayOLED display | 内容を画面に表示（LCD では文字表示をオン） |
| grayOLED clear display | 画面メモリの絵を消去 |
| grayOLED invert display i (…) | 画面の色を反転 |
| grayOLED set contrast contrastlevel (…) | コントラストを設定 |
| grayOLED draw pixel x (…) y (…) color (…) | 点を1つ描く |
| grayOLED get pixel x (…) y (…) | 位置 (x,y) の点を読む（値を返す） |
| grayOLED oled command c (…) | 画面に生のコマンドを送る（上級） |
| grayOLED start write | 描画シーケンスを開始 |
| grayOLED write pixel x (…) y (…) color (…) | 点（描画シーケンス内） |
| grayOLED write fill rect x (…) y (…) w (…) h (…) color (…) | 塗りつぶし四角形（描画シーケンス内） |
| grayOLED write fastVLine x (…) y (…) h (…) color (…) | 縦線（描画シーケンス内） |
| grayOLED write fastHLine x (…) y (…) w (…) color (…) | 横線（描画シーケンス内） |
| grayOLED write line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | 直線（描画シーケンス内） |
| grayOLED end write | 描画シーケンスを終了 |
| grayOLED set rotation r (…) | 画面を回転（0-3） |
| grayOLED draw fastVLine x (…) y (…) h (…) color (…) | 縦線を描く |
| grayOLED draw fastHLine x (…) y (…) w (…) color (…) | 横線を描く |
| grayOLED fill rect x (…) y (…) w (…) h (…) color (…) | 塗りつぶし四角形 |
| grayOLED fill screen color (…) | 画面全体を塗る |
| grayOLED draw line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | 直線を描く |
| grayOLED draw rect x (…) y (…) w (…) h (…) color (…) | 四角形を描く |
| grayOLED draw circle x0 (…) y0 (…) r (…) color (…) | 円を描く |
| grayOLED draw circle helper x0 (…) y0 (…) r (…) cornername (…) color (…) | 四分円の弧を描く（補助） |
| grayOLED fill circle x0 (…) y0 (…) r (…) color (…) | 塗りつぶし円 |
| grayOLED fill circle helper x0 (…) y0 (…) r (…) cornername (…) delta (…) color (…) | 円の一部を塗る（補助） |
| grayOLED fill quarter circle x0 (…) y0 (…) r (…) corners (…) color (…) | 塗りつぶし四分円 |
| grayOLED draw ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | 楕円を描く |
| grayOLED fill ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | 塗りつぶし楕円 |
| grayOLED draw triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | 三角形を描く |
| grayOLED fill triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | 塗りつぶし三角形 |
| grayOLED draw round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | 角丸四角形を描く |
| grayOLED fill round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | 塗りつぶし角丸四角形 |
| grayOLED draw rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | 傾いた四角形を描く |
| grayOLED fill rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | 傾いた塗りつぶし四角形 |
| grayOLED draw char x (…) y (…) c (…) color (…) bg (…) size (…) | 1文字を描く |
| grayOLED set text size sx (…) sy (…) | 文字サイズ |
| grayOLED set font | フォントを選ぶ |
| grayOLED decodeUTF8 c (…) | UTF-8 テキストの1バイトを解読（値を返す） |
| grayOLED get text size x | 横方向の文字倍率（値を返す） |
| grayOLED get text size y | 縦方向の文字倍率（値を返す） |

## Adafruit BMP280 Library

### Adafruit_BMP280

| Block | 説明 |
|---|---|
| new Adafruit_BMP280 called bmp280 | Adafruit_BMP280 オブジェクトを作成 |
| new Adafruit_BMP280 called bmp280 cspin (…) | 指定したピンや設定で Adafruit_BMP280 オブジェクトを作成 |
| new Adafruit_BMP280 called bmp280 cspin (…) mosipin (…) misopin (…) sckpin (…) | 指定したピンや設定で Adafruit_BMP280 オブジェクトを作成 |
| bmp280 begin addr (…) chipid (…) | デバイスを準備。最初に一度実行（値を返す） |
| bmp280 begin addr (…) chipid (…) | デバイスを準備。最初に一度実行 |
| bmp280 reset | デバイスをリセット |
| bmp280 get status | センサーの状態（値を返す） |
| bmp280 sensorID | センサーチップの ID（値を返す） |
| bmp280 read temperature | 温度（値を返す） |
| bmp280 read pressure | 気圧（パスカル）（値を返す） |
| bmp280 read altitude sea levelh pa (…) | 推定高度（メートル）（値を返す） |
| bmp280 sea level for altitude altitude (…) atmospheric (…) | 海面相当の気圧（値を返す） |
| bmp280 water boiling point pressure (…) | その気圧での水の沸点（値を返す） |
| bmp280 take forced measurement | 測定を1回要求（値を返す） |
| bmp280 set sampling mode (…) temp sampling (…) | センサーの測定方法を設定 |

## Adafruit BusIO

### Adafruit_BusIO_Register

| Block | 説明 |
|---|---|
| new Adafruit_BusIO_Register called busIO_Register genericdevice (…) reg addr (…) | 指定したピンや設定で Adafruit_BusIO_Register オブジェクトを作成 |
| new Adafruit_BusIO_Register called busIO_Register spidevice (…) reg addr (…) type (…) | 指定したピンや設定で Adafruit_BusIO_Register オブジェクトを作成 |
| new Adafruit_BusIO_Register called busIO_Register i2cdevice (…) spidevice (…) type (…) reg addr (…) | 指定したピンや設定で Adafruit_BusIO_Register オブジェクトを作成 |
| busIO_Register read | データを読む（値を返す） |
| busIO_Register read cached | 最後に読んだ値（値を返す） |
| busIO_Register write value (…) numbytes (…) | 値を書き込む、または送る（値を返す） |
| busIO_Register write value (…) numbytes (…) | 値を書き込む、または送る |
| busIO_Register width | レジスタ幅（バイト）（値を返す） |
| busIO_Register set width width (…) | レジスタ幅（バイト） |
| busIO_Register set address address (…) | アドレスを変更 |
| busIO_Register set address width address width (…) | レジスタアドレスの幅 |
| busIO_Register print s (…) | テキストを書く |
| busIO_Register println s (…) | テキストを書いて改行 |

### Adafruit_BusIO_RegisterBits

| Block | 説明 |
|---|---|
| new Adafruit_BusIO_RegisterBits called busIO_RegisterBits reg (…) bits (…) shift (…) | 指定したピンや設定で Adafruit_BusIO_RegisterBits オブジェクトを作成 |
| busIO_RegisterBits write value (…) | 値を書き込む、または送る（値を返す） |
| busIO_RegisterBits write value (…) | 値を書き込む、または送る |
| busIO_RegisterBits read | データを読む（値を返す） |

### Adafruit_I2CDevice

| Block | 説明 |
|---|---|
| new Adafruit_I2CDevice called i2cDevice addr (…) | 指定したピンや設定で Adafruit_I2CDevice オブジェクトを作成 |
| i2cDevice address | デバイスの I2C アドレス（値を返す） |
| i2cDevice begin addr detect (…) | デバイスを準備。最初に一度実行（値を返す） |
| i2cDevice begin addr detect (…) | デバイスを準備。最初に一度実行 |
| i2cDevice end | デバイスまたは通信を停止 |
| i2cDevice detected | デバイスが検出されれば真（値を返す） |
| i2cDevice set speed desiredclk (…) | 速度を設定（値を返す） |
| i2cDevice set speed desiredclk (…) | 速度を設定 |
| i2cDevice max buffer size | I2C バッファのサイズ（値を返す） |

### Adafruit_SPIDevice

| Block | 説明 |
|---|---|
| new Adafruit_SPIDevice called spiDevice cspin (…) freq (…) | 指定したピンや設定で Adafruit_SPIDevice オブジェクトを作成 |
| new Adafruit_SPIDevice called spiDevice cspin (…) sck (…) miso (…) mosi (…) | 指定したピンや設定で Adafruit_SPIDevice オブジェクトを作成 |
| spiDevice begin | デバイスを準備。最初に一度実行（値を返す） |
| spiDevice begin | デバイスを準備。最初に一度実行 |
| spiDevice transfer send (…) | SPI で1バイト送受信（値を返す） |
| spiDevice begin transaction | SPI トランザクションを開始 |
| spiDevice end transaction | SPI トランザクションを終了 |
| spiDevice begin transaction with assertingCS | SPI トランザクションを開始して CS を有効化 |
| spiDevice end transaction with deassertingCS | SPI トランザクションを終了して CS を解放 |

## Adafruit NeoPixel

### Adafruit_NeoPixel

| Block | 説明 |
|---|---|
| new Adafruit_NeoPixel called neoPixel | Adafruit_NeoPixel オブジェクトを作成 |
| new Adafruit_NeoPixel called neoPixel n (…) pin (…) | 指定したピンや設定で Adafruit_NeoPixel オブジェクトを作成 |
| neoPixel begin | デバイスを準備。最初に一度実行（値を返す） |
| neoPixel begin | デバイスを準備。最初に一度実行 |
| neoPixel show | 色をテープに送る。色を変えた後は必須 |
| neoPixel set pin p (…) | テープのピンを変更 |
| neoPixel set pixel color n (…) r (…) g (…) b (…) | ライト1個に色を付ける（0から数える） |
| neoPixel fill c (…) first (…) | 複数のライトを1色にする |
| neoPixel set brightness (…) | 明るさを設定 |
| neoPixel clear | 表示を消去 |
| neoPixel update length n (…) | ライトの数を変更 |
| neoPixel can show | テープが次の表示を受け付けられれば真（値を返す） |
| neoPixel get brightness | 現在の明るさ（値を返す） |
| neoPixel get pin | テープが使うピン（値を返す） |
| neoPixel num pixels | テープのライト数（値を返す） |
| neoPixel get pixel color n (…) | n 番目のライトの色（値を返す） |
| neoPixel sine8 x (…) | 正弦波の値 0-255（値を返す） |
| neoPixel gamma8 x (…) | 明るさ1つ分のガンマ補正（値を返す） |
| neoPixel Color r (…) g (…) b (…) w (…) | R, G, B から色コードを作る（値を返す） |
| neoPixel ColorHSV hue (…) sat (…) | 色相・彩度・明度から色を作る（値を返す） |
| neoPixel gamma32 x (…) | 自然に見えるよう色をガンマ補正（値を返す） |

## Adafruit SSD1306

### Adafruit_SSD1306

| Block | 説明 |
|---|---|
| new Adafruit_SSD1306 called ssd1306 rst pin (…) | 指定したピンや設定で Adafruit_SSD1306 オブジェクトを作成 |
| new Adafruit_SSD1306 called ssd1306 w (…) h (…) | 指定したピンや設定で Adafruit_SSD1306 オブジェクトを作成 |
| new Adafruit_SSD1306 called ssd1306 dc pin (…) rst pin (…) cs pin (…) | 指定したピンや設定で Adafruit_SSD1306 オブジェクトを作成 |
| ssd1306 begin switchvcc (…) i2caddr (…) | デバイスを準備。最初に一度実行（値を返す） |
| ssd1306 begin switchvcc (…) i2caddr (…) | デバイスを準備。最初に一度実行 |
| ssd1306 display | 内容を画面に表示（LCD では文字表示をオン） |
| ssd1306 clear display | 画面メモリの絵を消去 |
| ssd1306 invert display i (…) | 画面の色を反転 |
| ssd1306 dim dim (…) | 画面を暗くする |
| ssd1306 draw pixel x (…) y (…) color (…) | 点を1つ描く |
| ssd1306 draw fastHLine x (…) y (…) w (…) color (…) | 横線を描く |
| ssd1306 draw fastVLine x (…) y (…) h (…) color (…) | 縦線を描く |
| ssd1306 startscrollright start (…) stop (…) | 右へスクロール |
| ssd1306 startscrollleft start (…) stop (…) | 左へスクロール |
| ssd1306 startscrolldiagright start (…) stop (…) | 右斜めへスクロール |
| ssd1306 startscrolldiagleft start (…) stop (…) | 左斜めへスクロール |
| ssd1306 stopscroll | スクロールを停止 |
| ssd1306 ssd1306 command c (…) | OLED に生のコマンドを送る（上級） |
| ssd1306 get pixel x (…) y (…) | 位置 (x,y) の点を読む（値を返す） |

## Adafruit Unified Sensor

### Adafruit_Sensor

| Block | 説明 |
|---|---|
| new Adafruit_Sensor called sensor | Adafruit_Sensor オブジェクトを作成 |
| sensor enable auto range enabled (…) | センサーの自動レンジを設定 |
| sensor print sensor details | センサーの詳細を出力 |

## IRremote

### IRrecv

| Block | 説明 |
|---|---|
| IrReceiver available | データが届いていれば真（値を返す） |
| IrReceiver begin a receive pin (…) a feedbackLEDPin (…) a enableLEDFeedback (…) | デバイスを準備。最初に一度実行 |
| IrReceiver decode | IR 信号を解読。信号があれば真（値を返す） |
| IrReceiver is idle | IR 受信機が待機中なら真（値を返す） |
| IrReceiver print activeIRProtocols a serial (…) | 有効な IR プロトコルを出力 |
| IrReceiver printIRResult minimal a serial (…) | IR の結果を簡潔に出力 |
| IrReceiver printIRResult raw formatted a serial (…) a output microseconds instead of ticks (…) | IR の生データを出力 |
| IrReceiver printIRResult short a serial (…) a check for record gaps micros (…) | IR の短い結果を出力（値を返す） |
| IrReceiver printIRResult short a serial (…) a check for record gaps micros (…) | IR の短い結果を出力 |
| IrReceiver printIRSend usage a serial (…) | 信号を再送するコード例を出力 |
| IrReceiver restart after send | 送信後に受信を再開 |
| IrReceiver restart timer a microseconds to add to gap counter (…) | 受信タイマーを再起動 |
| IrReceiver restart timer with ticks to add a ticks to add to gap counter (…) | ティック補正してタイマーを再起動 |
| IrReceiver resume | 次の IR 信号を受信する準備 |
| IrReceiver set receive pin a receive pin (…) | IR 受信ピンを変更 |
| IrReceiver start | 信号の受信を開始 |
| IrReceiver stop | 信号の受信を停止 |
| IrReceiver end | デバイスまたは通信を停止 |

### IRsend

| Block | 説明 |
|---|---|
| IrSender begin a send pin (…) a feedbackLEDPin (…) | デバイスを準備。最初に一度実行 |
| IrSender set send pin a send pin (…) | IR 送信ピンを変更 |
| IrSender write a protocol (…) a address (…) a command (…) a number of repeats (…) | 値を書き込む、または送る（値を返す） |
| IrSender write a protocol (…) a address (…) a command (…) a number of repeats (…) | 値を書き込む、または送る |
| IrSender send apple a address (…) a command (…) a number of repeats (…) | Apple リモコンのコードを送信 |
| IrSender sendFAST a command (…) a number of repeats (…) | FAST プロトコルのコードを送信 |
| IrSender sendJVC a address (…) a command (…) a number of repeats (…) | JVC リモコンのコードを送信 |
| IrSender send lego power functions a channel (…) a command (…) a do send5 times (…) | LEGO Power Functions のコマンドを送信 |
| IrSender sendLG a address (…) a command (…) a number of repeats (…) | LG リモコンのコードを送信 |
| IrSender sendLGRepeat | LG のリピートコードを送信 |
| IrSender sendLGRaw a raw data (…) a number of repeats (…) | LG の生データを送信 |
| IrSender send magi quest a wand id (…) a magnitude (…) | MagiQuest の杖のコードを送信 |
| IrSender sendNEC a address (…) a command (…) a number of repeats (…) | NEC リモコンのコードを送信 |
| IrSender sendNEC2 a address (…) a command (…) a number of repeats (…) | NEC2 のコードを送信 |
| IrSender sendNECRepeat | NEC のリピートコードを送信 |
| IrSender sendNECRaw a raw data (…) a number of repeats (…) | NEC の生データを送信 |
| IrSender send onkyo a address (…) a command (…) a number of repeats (…) | Onkyo のコードを送信 |
| IrSender send panasonic a address (…) a command (…) a number of repeats (…) | Panasonic のコードを送信 |
| IrSender send pronto a pronto hex string (…) a number of repeats (…) | Pronto 形式のコードを送信 |
| IrSender send kaseikyo a address (…) a command (…) a number of repeats (…) a vendor code (…) | Kaseikyo のコードを送信 |
| IrSender send kaseikyo Denon a address (…) a command (…) a number of repeats (…) | Denon（Kaseikyo）のコードを送信 |
| IrSender send kaseikyo Sharp a address (…) a command (…) a number of repeats (…) | Sharp（Kaseikyo）のコードを送信 |
| IrSender send kaseikyo JVC a address (…) a command (…) a number of repeats (…) | JVC（Kaseikyo）のコードを送信 |
| IrSender send kaseikyo Mitsubishi a address (…) a command (…) a number of repeats (…) | Mitsubishi（Kaseikyo）のコードを送信 |
| IrSender sendRC5 a address (…) a command (…) a number of repeats (…) | RC5（Philips）のコードを送信 |
| IrSender sendRC5 marantz a address (…) a command (…) a number of repeats (…) a marantz extension (…) | RC5 Marantz のコードを送信 |
| IrSender sendRC6 a address (…) a command (…) a number of repeats (…) | RC6 のコードを送信 |
| IrSender send samsung a address (…) a command (…) a number of repeats (…) | Samsung のコードを送信 |
| IrSender send sharp a address (…) a command (…) a number of repeats (…) | Sharp のコードを送信 |
| IrSender send sony a address (…) a command (…) a number of repeats (…) | Sony のコードを送信 |
| IrSender send velux a raw data (…) a number of repeats (…) | Velux のコードを送信 |
| IrSender send openLASIR a address (…) a command (…) a number of repeats (…) | OpenLASIR のコードを送信 |

### IRCommandDispatcher

| Block | 説明 |
|---|---|
| IRDispatcher init | デバイスを準備。最初に一度実行 |
| IRDispatcher printIRInfo a serial (…) | 最後の IR コマンドの情報を出力 |
| IRDispatcher check and run suspended blocking commands | 保留中の IR コマンドを実行（値を返す） |
| IRDispatcher delay and check for stop a delay millis (…) | リモコンの停止指示を確認しながら待つ（値を返す） |
| IRDispatcher delay and check for stop a delay millis (…) | リモコンの停止指示を確認しながら待つ |
| IRDispatcher check and call command a call blocking command immediately (…) | IR コマンドを確認して動作を実行 |
| IRDispatcher printIRCommand string for array index a serial (…) a mapping array index (…) | n 番目の IR コマンド名を出力 |
| IRDispatcher set request to stop received a request to stop received (…) | 停止要求があったことを記録 |

### Aircondition_LG

| Block | 説明 |
|---|---|
| new Aircondition_LG called aircondition_LG | Aircondition_LG オブジェクトを作成 |
| aircondition_LG send command and parameter a command (…) a parameter (…) | エアコンのコマンドと値を送信（値を返す） |
| aircondition_LG send command and parameter a command (…) a parameter (…) | エアコンのコマンドと値を送信 |
| aircondition_LG set type a is wall type (…) | エアコンの種類を選ぶ（壁掛けかどうか） |
| aircondition_LG print menu a serial (…) | エアコンのコマンドメニューを出力 |
| aircondition_LG sendIRCommand a command (…) | エアコンのコマンドを送信 |
| aircondition_LG send temperature fan speed and mode | エアコンの温度・風量・モードをまとめて送信 |

## DallasTemperature

### DallasTemperature

| Block | 説明 |
|---|---|
| new DallasTemperature called dallasTemperature | DallasTemperature オブジェクトを作成 |
| new DallasTemperature called dallasTemperature One wire (…) | 指定したピンや設定で DallasTemperature オブジェクトを作成 |
| new DallasTemperature called dallasTemperature One wire (…) (…) | 指定したピンや設定で DallasTemperature オブジェクトを作成 |
| dallasTemperature set one wire One wire (…) | 1-Wire のバスを選ぶ |
| dallasTemperature set pullup pin (…) | プルアップ補助ピン |
| dallasTemperature set resolution (…) | センサーの分解能を設定 |
| dallasTemperature get resolution | センサーの分解能（ビット）（値を返す） |
| dallasTemperature to fahrenheit (…) | 摂氏から華氏へ（値を返す） |
| dallasTemperature get tempCBy index (…) | n 番目のセンサーの温度（摂氏、0始まり）（値を返す） |
| dallasTemperature get tempFBy index (…) | n 番目のセンサーの温度（華氏）（値を返す） |
| dallasTemperature raw to celsius (…) | 生の値を摂氏へ（値を返す） |
| dallasTemperature raw to fahrenheit (…) | 生の値を華氏へ（値を返す） |
| dallasTemperature set wait for conversion (…) | 測定完了を待つかどうか |
| dallasTemperature get wait for conversion | プログラムが測定完了を待つなら真（値を返す） |
| dallasTemperature request temperatures by index (…) | n 番目のセンサーに測定を要求 |
| dallasTemperature set check for conversion (…) | 測定完了チェックを有効化 |
| dallasTemperature get check for conversion | 測定完了チェックが有効なら真（値を返す） |
| dallasTemperature is conversion complete | 温度測定が完了していれば真（値を返す） |
| dallasTemperature millis to wait for conversion (…) | 指定分解能での測定時間（値を返す） |
| dallasTemperature is parasite power mode | センサーが寄生電源なら真（値を返す） |
| dallasTemperature begin | デバイスを準備。最初に一度実行 |
| dallasTemperature get device count | バス上のセンサー数（値を返す） |
| dallasTemperature getDS18 count | DS18 系センサーの数（値を返す） |
| dallasTemperature read power supply | センサーの電源方式を確認（値を返す） |
| dallasTemperature save scratch pad by index (…) | n 番目のセンサーの設定を保存（値を返す） |
| dallasTemperature save scratch pad by index (…) | n 番目のセンサーの設定を保存 |
| dallasTemperature save scratch pad | 設定をセンサーのメモリに保存（値を返す） |
| dallasTemperature recall scratch pad by index (…) | n 番目のセンサーの設定を読み込む（値を返す） |
| dallasTemperature recall scratch pad by index (…) | n 番目のセンサーの設定を読み込む |
| dallasTemperature recall scratch pad | センサーのメモリから設定を読み込む（値を返す） |
| dallasTemperature set auto save scratch pad (…) | 設定を自動保存するかどうか |
| dallasTemperature get auto save scratch pad | 設定が自動保存されるなら真（値を返す） |
| dallasTemperature reset alarm search | アラーム検索を最初からやり直す |
| dallasTemperature has alarm | アラーム中のセンサーがあれば真（値を返す） |
| dallasTemperature to celsius (…) | 華氏から摂氏へ（値を返す） |
| dallasTemperature process alarms | 全センサーのアラームを処理 |
| dallasTemperature set alarm handler Alarm handler (…) | アラーム時に呼ぶ関数を設定 |
| dallasTemperature has alarm handler | アラーム処理が設定済みなら真（値を返す） |
| dallasTemperature set user data by index (…) (…) | ユーザーデータをセンサーに保存 |
| dallasTemperature get user data by index (…) | センサーに保存されたユーザーデータ（値を返す） |

## ArduinoJson

専用ブロックはありません。**C++** ブロックから使います（`#include` は用意済みです）。JSON を読むには、組み込みの **value (…) in JSON (…)** ブロックがあります。

## DHT sensor library

### DHT

| Block | 説明 |
|---|---|
| new DHT called dht pin (…) type (…) | 指定したピンや設定で DHT オブジェクトを作成 |
| dht begin usec (…) | デバイスを準備。最初に一度実行 |
| dht read temperature S (…) force (…) | 温度（値を返す） |
| dht convert cto f (…) | 摂氏から華氏へ（値を返す） |
| dht convert fto c (…) | 華氏から摂氏へ（値を返す） |
| dht compute heat index temperature (…) percent humidity (…) | 温度と湿度から体感温度を計算（値を返す） |
| dht read humidity force (…) | 湿度（%）（値を返す） |
| dht read force (…) | データを読む（値を返す） |

### DHT_Unified

| Block | 説明 |
|---|---|
| new DHT_Unified called dHT_Unified pin (…) type (…) | 指定したピンや設定で DHT_Unified オブジェクトを作成 |
| dHT_Unified begin | デバイスを準備。最初に一度実行 |

## ESP32Servo

### Servo

| Block | 説明 |
|---|---|
| new Servo called servo | Servo オブジェクトを作成 |
| servo attach pin (…) min (…) max (…) | サーボをピンに接続（値を返す） |
| servo attach pin (…) min (…) max (…) | サーボをピンに接続 |
| servo detach | サーボをピンから切り離す |
| servo write value (…) | 値を書き込む、または送る |
| servo read | データを読む（値を返す） |
| servo attached | ピンに接続されていれば真（値を返す） |
| servo attached | ピンに接続されていれば真 |
| servo write microseconds value (…) | パルス幅でサーボを設定 |
| servo read microseconds | 現在のサーボのパルス幅（値を返す） |
| servo set timer width value (…) | PWM タイマーの分解能 |
| servo read timer width | PWM タイマーの分解能（値を返す） |

### ESP32PWM

| Block | 説明 |
|---|---|
| new ESP32PWM called esp32pwm variable frequency (…) | 指定したピンや設定で ESP32PWM オブジェクトを作成 |
| esp32pwm write duty (…) | 値を書き込む、または送る |
| esp32pwm read | データを読む（値を返す） |
| esp32pwm attached | ピンに接続されていれば真（値を返す） |
| esp32pwm attached | ピンに接続されていれば真 |

## HX711 Arduino Library

### HX711

| Block | 説明 |
|---|---|
| new HX711 called hx711 | HX711 オブジェクトを作成 |
| hx711 is ready | はかりが読み取り可能なら真（値を返す） |
| hx711 set gain gain (…) | はかりの信号ゲイン |
| hx711 read average times (…) | 生の値の平均（値を返す） |
| hx711 get value times (…) | 生の値からオフセットを引いた値（値を返す） |
| hx711 get units times (…) | 校正済みの重さ（平均）（値を返す） |
| hx711 tare times (…) | はかりをゼロにする |
| hx711 set scale scale (…) | 校正係数を設定 |
| hx711 get scale | はかりの校正係数（値を返す） |
| hx711 set offset offset (…) | ゼロ値を設定 |
| hx711 get offset | はかりのゼロ値（オフセット）（値を返す） |
| hx711 power down | はかりモジュールをスリープ |
| hx711 power up | はかりモジュールを起こす |

## Keypad

### Key

| Block | 説明 |
|---|---|
| new Key called key | Key オブジェクトを作成 |
| new Key called key user key char (…) | 指定したピンや設定で Key オブジェクトを作成 |
| key key update user key char (…) user state (…) user status (…) | キーパッドのキー1つの状態を更新 |

## LiquidCrystal

### LiquidCrystal

| Block | 説明 |
|---|---|
| new LiquidCrystal called liquidCrystal rs (…) enable (…) d0 (…) d1 (…) d2 (…) d3 (…) | 指定したピンや設定で LiquidCrystal オブジェクトを作成 |
| liquidCrystal begin cols (…) rows (…) | デバイスを準備。最初に一度実行 |
| liquidCrystal clear | 表示を消去 |
| liquidCrystal home | カーソルを左上へ |
| liquidCrystal print text (…) | テキストを書く |
| liquidCrystal set cursor (…) (…) | 書き込み位置を移動（列/x、行/y） |
| liquidCrystal cursor | カーソルを表示 |
| liquidCrystal no cursor | カーソルを隠す |
| liquidCrystal blink | カーソルを点滅 |
| liquidCrystal no blink | カーソルの点滅を止める |
| liquidCrystal display | 内容を画面に表示（LCD では文字表示をオン） |
| liquidCrystal no display | 文字を隠す（内容は保持） |
| liquidCrystal autoscroll | 書き込み時に自動スクロール |
| liquidCrystal no autoscroll | 自動スクロールをオフ |
| liquidCrystal left to right | 文字を左から右へ書く |
| liquidCrystal right to left | 文字を右から左へ書く |
| liquidCrystal scroll display left | 表示を左へずらす |
| liquidCrystal scroll display right | 表示を右へずらす |
| liquidCrystal set row offsets row1 (…) row2 (…) row3 (…) row4 (…) | LCD の各行の開始アドレス（上級） |

## LiquidCrystal_I2C

### LiquidCrystal_I2C

| Block | 説明 |
|---|---|
| new LiquidCrystal_I2C called liquidCrystal_I2C lcd Addr (…) lcd cols (…) lcd rows (…) | 指定したピンや設定で LiquidCrystal_I2C オブジェクトを作成 |
| liquidCrystal_I2C init | デバイスを準備。最初に一度実行 |
| liquidCrystal_I2C begin cols (…) rows (…) | デバイスを準備。最初に一度実行 |
| liquidCrystal_I2C clear | 表示を消去 |
| liquidCrystal_I2C home | カーソルを左上へ |
| liquidCrystal_I2C no display | 文字を隠す（内容は保持） |
| liquidCrystal_I2C display | 内容を画面に表示（LCD では文字表示をオン） |
| liquidCrystal_I2C no blink | カーソルの点滅を止める |
| liquidCrystal_I2C blink | カーソルを点滅 |
| liquidCrystal_I2C no cursor | カーソルを隠す |
| liquidCrystal_I2C cursor | カーソルを表示 |
| liquidCrystal_I2C scroll display left | 表示を左へずらす |
| liquidCrystal_I2C scroll display right | 表示を右へずらす |
| liquidCrystal_I2C left to right | 文字を左から右へ書く |
| liquidCrystal_I2C right to left | 文字を右から左へ書く |
| liquidCrystal_I2C shift increment | 書くとカーソルが前へ進む |
| liquidCrystal_I2C shift decrement | 書くとカーソルが後ろへ進む |
| liquidCrystal_I2C no backlight | バックライトを消す |
| liquidCrystal_I2C backlight | バックライトを点ける |
| liquidCrystal_I2C autoscroll | 書き込み時に自動スクロール |
| liquidCrystal_I2C no autoscroll | 自動スクロールをオフ |
| liquidCrystal_I2C create char location (…) charmap (…) | LCD 用のオリジナル文字を作る |
| liquidCrystal_I2C set cursor (…) (…) | 書き込み位置を移動（列/x、行/y） |
| liquidCrystal_I2C print text (…) | テキストを書く |
| liquidCrystal_I2C blink on | カーソルの点滅をオン |
| liquidCrystal_I2C blink off | カーソルの点滅を止める |
| liquidCrystal_I2C cursor on | カーソルを表示 |
| liquidCrystal_I2C cursor off | カーソルを隠す |
| liquidCrystal_I2C set backlight new val (…) | 数値でバックライトをオン・オフ |

## MPU6050_light

### MPU6050

| Block | 説明 |
|---|---|
| new MPU6050 called mpu6050 | MPU6050 オブジェクトを作成 |
| mpu6050 begin gyro config num (…) acc config num (…) | デバイスを準備。最初に一度実行（値を返す） |
| mpu6050 begin gyro config num (…) acc config num (…) | デバイスを準備。最初に一度実行 |
| mpu6050 write data reg (…) data (…) | センサーのレジスタに書き込む（上級）（値を返す） |
| mpu6050 write data reg (…) data (…) | センサーのレジスタに書き込む（上級） |
| mpu6050 read data reg (…) | センサーのレジスタを読む（上級）（値を返す） |
| mpu6050 calc offsets is calc gyro (…) is calc acc (…) | センサーを校正（静止させ水平に） |
| mpu6050 calc gyro offsets | ジャイロを校正（静止させる） |
| mpu6050 calc acc offsets | 加速度計を校正（静止させる） |
| mpu6050 set address addr (…) | アドレスを変更 |
| mpu6050 get address | センサーの I2C アドレス（値を返す） |
| mpu6050 set gyro config config num (…) | ジャイロの測定範囲を設定（値を返す） |
| mpu6050 set gyro config config num (…) | ジャイロの測定範囲を設定 |
| mpu6050 set acc config config num (…) | 加速度計の測定範囲を設定（値を返す） |
| mpu6050 set acc config config num (…) | 加速度計の測定範囲を設定 |
| mpu6050 set gyro offsets x (…) y (…) z (…) | ジャイロの補正値を設定 |
| mpu6050 set acc offsets x (…) y (…) z (…) | 加速度計の補正値を設定 |
| mpu6050 set filter gyro coef gyro coeff (…) | ジャイロのフィルター重みを設定 |
| mpu6050 set filter acc coef acc coeff (…) | 加速度計のフィルター重みを設定 |
| mpu6050 get gyro xoffset | ジャイロの補正値 X（値を返す） |
| mpu6050 get gyro yoffset | ジャイロの補正値 Y（値を返す） |
| mpu6050 get gyro zoffset | ジャイロの補正値 Z（値を返す） |
| mpu6050 get acc xoffset | 加速度計の補正値 X（値を返す） |
| mpu6050 get acc yoffset | 加速度計の補正値 Y（値を返す） |
| mpu6050 get acc zoffset | 加速度計の補正値 Z（値を返す） |
| mpu6050 get filter gyro coef | ジャイロのフィルター重み（値を返す） |
| mpu6050 get filter acc coef | 加速度計のフィルター重み（値を返す） |
| mpu6050 get temp | センサーの温度（値を返す） |
| mpu6050 get acc x | X 軸の加速度（値を返す） |
| mpu6050 get acc y | Y 軸の加速度（値を返す） |
| mpu6050 get acc z | Z 軸の加速度（値を返す） |
| mpu6050 get gyro x | X 軸の回転速度（値を返す） |
| mpu6050 get gyro y | Y 軸の回転速度（値を返す） |
| mpu6050 get gyro z | Z 軸の回転速度（値を返す） |
| mpu6050 get acc angle x | 加速度計による X の角度（値を返す） |
| mpu6050 get acc angle y | 加速度計による Y の角度（値を返す） |
| mpu6050 get angle x | 傾き角 X（値を返す） |
| mpu6050 get angle y | 傾き角 Y（値を返す） |
| mpu6050 get angle z | 回転角 Z（値を返す） |
| mpu6050 fetch data | センサーから最新の生データを取得 |
| mpu6050 update | 読み取り値を更新。repeat forever 内で呼び続ける |

## OneWire

### OneWire

| Block | 説明 |
|---|---|
| new OneWire called oneWire | OneWire オブジェクトを作成 |
| new OneWire called oneWire pin (…) | 指定したピンや設定で OneWire オブジェクトを作成 |
| oneWire reset | デバイスをリセット（値を返す） |
| oneWire write bit v (…) | 1ビット書き込む |
| oneWire read bit | 1ビット読む（値を返す） |
| oneWire write v (…) power (…) | 値を書き込む、または送る |
| oneWire read | データを読む（値を返す） |
| oneWire skip | すべての 1-Wire デバイスに話しかける |
| oneWire depower | 1-Wire バスの電源を切る |
| oneWire reset search | デバイス検索を最初からやり直す |

## RTClib

### DateTime

| Block | 説明 |
|---|---|
| new DateTime called dateTime iso8601date (…) | 指定したピンや設定で DateTime オブジェクトを作成 |
| new DateTime called dateTime date (…) time (…) | 指定したピンや設定で DateTime オブジェクトを作成 |
| new DateTime called dateTime year (…) month (…) day (…) | 指定したピンや設定で DateTime オブジェクトを作成 |
| dateTime is valid | 日付と時刻が正しければ真（値を返す） |
| dateTime year | 年（値を返す） |
| dateTime month | 月（値を返す） |
| dateTime day | 日（値を返す） |
| dateTime hour | 時（0-23）（値を返す） |
| dateTime twelve hour | 12時間表記の時（値を返す） |
| dateTime isPM | 正午を過ぎていれば真（値を返す） |
| dateTime minute | 分（値を返す） |
| dateTime second | 秒（値を返す） |
| dateTime day of the week | 曜日（0 = 日曜）（値を返す） |
| dateTime secondstime | 2000年からの秒数（値を返す） |
| dateTime unixtime | 1970年からの秒数（値を返す） |
| dateTime timestamp opt (…) | 時刻の文字列（値を返す） |

### TimeSpan

| Block | 説明 |
|---|---|
| new TimeSpan called timeSpan copy (…) | 指定したピンや設定で TimeSpan オブジェクトを作成 |
| new TimeSpan called timeSpan days (…) hours (…) minutes (…) seconds (…) | 指定したピンや設定で TimeSpan オブジェクトを作成 |
| timeSpan days | 期間の日数（値を返す） |
| timeSpan hours | 期間の時間数（値を返す） |
| timeSpan minutes | 期間の分数（値を返す） |
| timeSpan seconds | 期間の秒数（値を返す） |
| timeSpan totalseconds | 期間の合計秒数（値を返す） |

### RTC_DS1307

| Block | 説明 |
|---|---|
| new RTC_DS1307 called rTC_DS1307 | RTC_DS1307 オブジェクトを作成 |
| rTC_DS1307 begin | デバイスを準備。最初に一度実行（値を返す） |
| rTC_DS1307 begin | デバイスを準備。最初に一度実行 |
| rTC_DS1307 adjust dt (…) | 時計の時刻を合わせる |
| rTC_DS1307 isrunning | 時計が動いていれば真（0 以外）（値を返す） |
| rTC_DS1307 read sqw pin mode | 矩形波ピンのモード（値を返す） |
| rTC_DS1307 write sqw pin mode mode (…) | 矩形波ピンを設定 |
| rTC_DS1307 readnvram address (…) | 時計のバックアップメモリを読む（値を返す） |
| rTC_DS1307 writenvram address (…) data (…) | 時計のバックアップメモリに書く |

### RTC_DS3231

| Block | 説明 |
|---|---|
| new RTC_DS3231 called rTC_DS3231 | RTC_DS3231 オブジェクトを作成 |
| rTC_DS3231 begin | デバイスを準備。最初に一度実行（値を返す） |
| rTC_DS3231 begin | デバイスを準備。最初に一度実行 |
| rTC_DS3231 adjust dt (…) | 時計の時刻を合わせる |
| rTC_DS3231 read sqw pin mode | 矩形波ピンのモード（値を返す） |
| rTC_DS3231 write sqw pin mode mode (…) | 矩形波ピンを設定 |
| rTC_DS3231 set alarm1 dt (…) alarm mode (…) | アラーム1を設定（値を返す） |
| rTC_DS3231 set alarm1 dt (…) alarm mode (…) | アラーム1を設定 |
| rTC_DS3231 set alarm2 dt (…) alarm mode (…) | アラーム2を設定（値を返す） |
| rTC_DS3231 set alarm2 dt (…) alarm mode (…) | アラーム2を設定 |
| rTC_DS3231 disable alarm alarm num (…) | アラームを無効化 |
| rTC_DS3231 clear alarm alarm num (…) | アラームのフラグを消去 |
| rTC_DS3231 alarm fired alarm num (…) | アラームが鳴っていれば真（値を返す） |
| rTC_DS3231 alarm fired alarm num (…) | アラームが鳴っていれば真 |
| rTC_DS3231 get temperature | 時計チップの温度（値を返す） |
| rTC_DS3231 lost power | 時計の電源が一度切れていれば真（再設定が必要）（値を返す） |
| rTC_DS3231 enable32 k | 32 kHz 出力をオン |
| rTC_DS3231 disable32 k | 32 kHz 出力をオフ |
| rTC_DS3231 is enabled32 k | 32 kHz 出力が有効なら真（値を返す） |

### RTC_PCF8523

| Block | 説明 |
|---|---|
| new RTC_PCF8523 called rTC_PCF8523 | RTC_PCF8523 オブジェクトを作成 |
| rTC_PCF8523 begin | デバイスを準備。最初に一度実行（値を返す） |
| rTC_PCF8523 begin | デバイスを準備。最初に一度実行 |
| rTC_PCF8523 adjust dt (…) | 時計の時刻を合わせる |
| rTC_PCF8523 isrunning | 時計が動いていれば真（0 以外）（値を返す） |
| rTC_PCF8523 read sqw pin mode | 矩形波ピンのモード（値を返す） |
| rTC_PCF8523 write sqw pin mode mode (…) | 矩形波ピンを設定 |
| rTC_PCF8523 lost power | 時計の電源が一度切れていれば真（再設定が必要）（値を返す） |
| rTC_PCF8523 initialized | 時計が設定済みなら真（値を返す） |
| rTC_PCF8523 initialized | 時計が設定済みなら真 |
| rTC_PCF8523 enable second timer | 毎秒タイマーをオン |
| rTC_PCF8523 disable second timer | 毎秒タイマーをオフ |
| rTC_PCF8523 enable countdown timer clk freq (…) num periods (…) low pulse width (…) | カウントダウンタイマーをオン |
| rTC_PCF8523 disable countdown timer | カウントダウンタイマーをオフ |
| rTC_PCF8523 deconfigure all timers | 時計の全タイマーをオフ |
| rTC_PCF8523 calibrate mode (…) offset (…) | 時計の精度を補正 |

### RTC_PCF8563

| Block | 説明 |
|---|---|
| new RTC_PCF8563 called rTC_PCF8563 | RTC_PCF8563 オブジェクトを作成 |
| rTC_PCF8563 begin | デバイスを準備。最初に一度実行（値を返す） |
| rTC_PCF8563 begin | デバイスを準備。最初に一度実行 |
| rTC_PCF8563 adjust dt (…) | 時計の時刻を合わせる |
| rTC_PCF8563 isrunning | 時計が動いていれば真（0 以外）（値を返す） |
| rTC_PCF8563 read sqw pin mode | 矩形波ピンのモード（値を返す） |
| rTC_PCF8563 write sqw pin mode mode (…) | 矩形波ピンを設定 |
| rTC_PCF8563 lost power | 時計の電源が一度切れていれば真（再設定が必要）（値を返す） |

## Servo

### Servo

| Block | 説明 |
|---|---|
| new Servo called servo | Servo オブジェクトを作成 |
| servo attach pin (…) min (…) max (…) | サーボをピンに接続（値を返す） |
| servo attach pin (…) min (…) max (…) | サーボをピンに接続 |
| servo detach | サーボをピンから切り離す |
| servo write value (…) | 値を書き込む、または送る |
| servo read | データを読む（値を返す） |
| servo attached | ピンに接続されていれば真（値を返す） |
| servo attached | ピンに接続されていれば真 |
| servo write microseconds value (…) | パルス幅でサーボを設定 |
| servo read microseconds | 現在のサーボのパルス幅（値を返す） |

## Stepper

### Stepper

| Block | 説明 |
|---|---|
| new Stepper called stepper number of steps (…) motor pin 1 (…) motor pin 2 (…) | 指定したピンや設定で Stepper オブジェクトを作成 |
| new Stepper called stepper number of steps (…) motor pin 1 (…) motor pin 2 (…) motor pin 3 (…) motor pin 4 (…) | 指定したピンや設定で Stepper オブジェクトを作成 |
| new Stepper called stepper number of steps (…) motor pin 1 (…) motor pin 2 (…) motor pin 3 (…) motor pin 4 (…) motor pin 5 (…) | 指定したピンや設定で Stepper オブジェクトを作成 |
| stepper step number of steps (…) | 指定ステップ数だけ回す（負の値は逆回転） |
| stepper set speed what speed (…) | 速度を設定 |
| stepper version | ライブラリのバージョン（値を返す） |

## TM1637

### TM1637Display

| Block | 説明 |
|---|---|
| new TM1637Display called tm1637Display pin clk (…) pinDIO (…) | 指定したピンや設定で TM1637Display オブジェクトを作成 |
| tm1637Display set brightness brightness (…) on (…) | 明るさを設定 |
| tm1637Display clear | 表示を消去 |
| tm1637Display show number dec num (…) leading zero (…) | 10進数を表示 |
| tm1637Display show number dec ex num (…) dots (…) | ドットやコロン付きで数値を表示 |
| tm1637Display show number hex ex num (…) dots (…) | 16進数を表示 |
| tm1637Display encode digit digit (…) | 数字1桁のセグメントパターン（値を返す） |

## PubSubClient

### PubSubClient

| Block | 説明 |
|---|---|
| new PubSubClient called pubSubClient | PubSubClient オブジェクトを作成 |
| new PubSubClient called pubSubClient client (…) | 指定したピンや設定で PubSubClient オブジェクトを作成 |
| new PubSubClient called pubSubClient (…) (…) client (…) | 指定したピンや設定で PubSubClient オブジェクトを作成 |
| pubSubClient connect id (…) user (…) pass (…) | MQTT サーバーに接続（値を返す） |
| pubSubClient connect id (…) user (…) pass (…) | MQTT サーバーに接続 |
| pubSubClient disconnect | 接続を切る |
| pubSubClient publish topic (…) payload (…) retained (…) | MQTT メッセージを送る（値を返す） |
| pubSubClient publish topic (…) payload (…) retained (…) | MQTT メッセージを送る |
| pubSubClient publish P topic (…) payload (…) retained (…) | プログラムメモリから MQTT メッセージを送る（値を返す） |
| pubSubClient publish P topic (…) payload (…) retained (…) | プログラムメモリから MQTT メッセージを送る |
| pubSubClient begin publish topic (…) plength (…) retained (…) | 長い MQTT メッセージの送信を開始（値を返す） |
| pubSubClient begin publish topic (…) plength (…) retained (…) | 長い MQTT メッセージの送信を開始 |
| pubSubClient end publish | 長いメッセージの送信を完了（値を返す） |
| pubSubClient subscribe topic (…) qos (…) | MQTT トピックを購読（値を返す） |
| pubSubClient subscribe topic (…) qos (…) | MQTT トピックを購読 |
| pubSubClient unsubscribe topic (…) | トピックの購読を解除（値を返す） |
| pubSubClient unsubscribe topic (…) | トピックの購読を解除 |
| pubSubClient loop | MQTT 接続を維持。repeat forever 内で呼び続ける（値を返す） |
| pubSubClient loop | MQTT 接続を維持。repeat forever 内で呼び続ける |
| pubSubClient connected | まだ接続中なら真（値を返す） |
| pubSubClient connected | まだ接続中なら真 |
| pubSubClient set server domain (…) port (…) | MQTT サーバーのアドレスとポート |
| pubSubClient set client client (…) | MQTT 用のネットワーク接続を設定 |
| pubSubClient set stream stream (…) | 受信メッセージ本文の出力先ストリーム |
| pubSubClient set keep alive keep alive (…) | MQTT のキープアライブ間隔 |
| pubSubClient set buffer size size (…) | MQTT メッセージバッファのサイズ（値を返す） |
| pubSubClient set buffer size size (…) | MQTT メッセージバッファのサイズ |
| pubSubClient set socket timeout timeout (…) | ネットワークの待ち時間制限 |

## MFRC522

### MFRC522

| Block | 説明 |
|---|---|
| new MFRC522 called mfrc522 | MFRC522 オブジェクトを作成 |
| new MFRC522 called mfrc522 reset power down pin (…) | 指定したピンや設定で MFRC522 オブジェクトを作成 |
| new MFRC522 called mfrc522 chip select pin (…) reset power down pin (…) | 指定したピンや設定で MFRC522 オブジェクトを作成 |
| mfrc522 PCD Write register reg (…) value (…) | リーダーのレジスタに書き込む（上級） |
| mfrc522 PCD Read register reg (…) | リーダーのレジスタを読む（上級）（値を返す） |
| mfrc522 PCD Set register bit mask reg (…) mask (…) | リーダーのレジスタのビットを立てる（上級） |
| mfrc522 PCD Clear register bit mask reg (…) mask (…) | リーダーのレジスタのビットを下ろす（上級） |
| mfrc522 PCD Init chip select pin (…) reset power down pin (…) | リーダーを準備。最初に一度実行 |
| mfrc522 PCD Reset | リーダーをリセット |
| mfrc522 PCD Antenna on | リーダーのアンテナをオン |
| mfrc522 PCD Antenna off | リーダーのアンテナをオフ |
| mfrc522 PCD Get antenna gain | アンテナのゲインを読む（値を返す） |
| mfrc522 PCD Set antenna gain mask (…) | アンテナのゲインを設定 |
| mfrc522 PCD Perform self test | リーダーの自己診断。合格なら真（値を返す） |
| mfrc522 PCD Soft power down | リーダーをスリープ |
| mfrc522 PCD Soft power up | リーダーを起こす |
| mfrc522 PICC Select uid (…) valid bits (…) | 通信するカードを選ぶ（値を返す） |
| mfrc522 PICC Halt a | 読み終えたカードをスリープ（値を返す） |
| mfrc522 PCD Authenticate command (…) block addr (…) key (…) uid (…) | 鍵でカードのセクターにログイン（値を返す） |
| mfrc522 PCD Stop crypto1 | ログイン後の暗号化セッションを終了 |
| mfrc522 MIFARE Increment block addr (…) delta (…) | カードのブロックの保存値に加算（値を返す） |
| mfrc522 MIFARE Set value block addr (…) value (…) | カードのブロックに数値を書き込む（値を返す） |
| mfrc522 Get status code name code (…) | 状態コードの名前 |
| mfrc522 PICC Get type sak (…) | カードの種類（番号）（値を返す） |
| mfrc522 PICC Get type name type (…) | カードの種類名 |
| mfrc522 PCD Dump version to serial | リーダーチップの版を Serial に出力 |
| mfrc522 PICC Dump to serial uid (…) | カードの情報と内容を出力 |
| mfrc522 PICC Dump details to serial uid (…) | カード情報を Serial に出力 |
| mfrc522 PICC Dump mifare classic to serial uid (…) picc type (…) key (…) | MIFARE Classic の全内容を出力 |
| mfrc522 PICC Dump mifare classic sector to serial uid (…) key (…) sector (…) | MIFARE Classic の1セクターを出力 |
| mfrc522 PICC Dump mifare ultralight to serial | MIFARE Ultralight の内容を出力 |
| mfrc522 MIFARE Open uid backdoor log errors (…) | UID 変更のため複製カードの特殊アクセスを開く（上級、カード破損の恐れ）（値を返す） |
| mfrc522 MIFARE Open uid backdoor log errors (…) | UID 変更のため複製カードの特殊アクセスを開く（上級、カード破損の恐れ） |
| mfrc522 MIFARE Unbrick uid sector log errors (…) | 複製カードの壊れた UID セクターを修復（上級）（値を返す） |
| mfrc522 MIFARE Unbrick uid sector log errors (…) | 複製カードの壊れた UID セクターを修復（上級） |
| mfrc522 PICC Is new card present | 新しいカードがかざされれば真（値を返す） |
| mfrc522 PICC Read card serial | カードの UID を読む。成功なら真（値を返す） |

### MFRC522Extended

| Block | 説明 |
|---|---|
| new MFRC522Extended called mfrc522Extended | MFRC522Extended オブジェクトを作成 |
| new MFRC522Extended called mfrc522Extended rst (…) | 指定したピンや設定で MFRC522Extended オブジェクトを作成 |
| new MFRC522Extended called mfrc522Extended ss (…) rst (…) | 指定したピンや設定で MFRC522Extended オブジェクトを作成 |
| mfrc522Extended PCD Write register reg (…) value (…) | リーダーのレジスタに書き込む（上級） |
| mfrc522Extended PCD Read register reg (…) | リーダーのレジスタを読む（上級）（値を返す） |
| mfrc522Extended PCD Set register bit mask reg (…) mask (…) | リーダーのレジスタのビットを立てる（上級） |
| mfrc522Extended PCD Clear register bit mask reg (…) mask (…) | リーダーのレジスタのビットを下ろす（上級） |
| mfrc522Extended PCD Init chip select pin (…) reset power down pin (…) | リーダーを準備。最初に一度実行 |
| mfrc522Extended PCD Reset | リーダーをリセット |
| mfrc522Extended PCD Antenna on | リーダーのアンテナをオン |
| mfrc522Extended PCD Antenna off | リーダーのアンテナをオフ |
| mfrc522Extended PCD Get antenna gain | アンテナのゲインを読む（値を返す） |
| mfrc522Extended PCD Set antenna gain mask (…) | アンテナのゲインを設定 |
| mfrc522Extended PCD Perform self test | リーダーの自己診断。合格なら真（値を返す） |
| mfrc522Extended PCD Soft power down | リーダーをスリープ |
| mfrc522Extended PCD Soft power up | リーダーを起こす |
| mfrc522Extended PICC Select uid (…) valid bits (…) | 通信するカードを選ぶ（値を返す） |
| mfrc522Extended PICC Halt a | 読み終えたカードをスリープ（値を返す） |
| mfrc522Extended PICC PPS send bit rate (…) receive bit rate (…) | カードと通信速度を取り決める（値を返す） |
| mfrc522Extended TCL Transceive send (…) back (…) | ISO 14443-4 のデータを送受信（値を返す） |
| mfrc522Extended TCL TransceiveRBlock tag (…) ack (…) | ISO 14443-4 の確認ブロックを送る（値を返す） |
| mfrc522Extended TCL Deselect tag (…) | ISO 14443-4 カードを解放（値を返す） |
| mfrc522Extended PCD Authenticate command (…) block addr (…) key (…) uid (…) | 鍵でカードのセクターにログイン（値を返す） |
| mfrc522Extended PCD Stop crypto1 | ログイン後の暗号化セッションを終了 |
| mfrc522Extended MIFARE Increment block addr (…) delta (…) | カードのブロックの保存値に加算（値を返す） |
| mfrc522Extended MIFARE Set value block addr (…) value (…) | カードのブロックに数値を書き込む（値を返す） |
| mfrc522Extended Get status code name code (…) | 状態コードの名前 |
| mfrc522Extended PICC Get type tag (…) | カードの種類（番号）（値を返す） |
| mfrc522Extended PICC Get type name type (…) | カードの種類名 |
| mfrc522Extended PCD Dump version to serial | リーダーチップの版を Serial に出力 |
| mfrc522Extended PICC Dump to serial tag (…) | カードの情報と内容を出力 |
| mfrc522Extended PICC Dump details to serial tag (…) | カード情報を Serial に出力 |
| mfrc522Extended PICC Dump mifare classic to serial uid (…) picc type (…) key (…) | MIFARE Classic の全内容を出力 |
| mfrc522Extended PICC Dump mifare classic sector to serial uid (…) key (…) sector (…) | MIFARE Classic の1セクターを出力 |
| mfrc522Extended PICC Dump mifare ultralight to serial | MIFARE Ultralight の内容を出力 |
| mfrc522Extended PICC DumpISO14443 4 tag (…) | ISO 14443-4 カードの情報を出力 |
| mfrc522Extended MIFARE Open uid backdoor log errors (…) | UID 変更のため複製カードの特殊アクセスを開く（上級、カード破損の恐れ）（値を返す） |
| mfrc522Extended MIFARE Open uid backdoor log errors (…) | UID 変更のため複製カードの特殊アクセスを開く（上級、カード破損の恐れ） |
| mfrc522Extended MIFARE Unbrick uid sector log errors (…) | 複製カードの壊れた UID セクターを修復（上級）（値を返す） |
| mfrc522Extended MIFARE Unbrick uid sector log errors (…) | 複製カードの壊れた UID セクターを修復（上級） |
| mfrc522Extended PICC Is new card present | 新しいカードがかざされれば真（値を返す） |
| mfrc522Extended PICC Read card serial | カードの UID を読む。成功なら真（値を返す） |
