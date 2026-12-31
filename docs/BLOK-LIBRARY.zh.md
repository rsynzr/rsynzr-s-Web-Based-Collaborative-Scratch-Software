# 扩展库积木教程

应用自带库的积木，由与编辑器相同的库解析器读取。你服务器上的版本可能略有不同。

## 使用方法

1. 点击 **Libraries**，搜索后点 **Add**。积木会出现在积木列表末尾。
2. 把 **new … called …** 积木放在 **when Arduino starts** 下面。现成的对象（如 IrReceiver）不需要。
3. 运行一次初始化积木（**begin** 或 **init**）。
4. 使用其他积木。圆形积木返回一个值，六边形积木返回真或假。

标有“进阶”的积木适合读过库文档的人。

## Adafruit GFX Library

### Adafruit_GFX

| Block | 功能 |
|---|---|
| new Adafruit_GFX called gfx w (…) h (…) | 用填写的引脚或设置创建 Adafruit_GFX 对象 |
| gfx draw pixel x (…) y (…) color (…) | 画一个点 |
| gfx start write | 开始一组绘图 |
| gfx write pixel x (…) y (…) color (…) | 点（绘图组内） |
| gfx write fill rect x (…) y (…) w (…) h (…) color (…) | 实心矩形（绘图组内） |
| gfx write fastVLine x (…) y (…) h (…) color (…) | 竖线（绘图组内） |
| gfx write fastHLine x (…) y (…) w (…) color (…) | 横线（绘图组内） |
| gfx write line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | 直线（绘图组内） |
| gfx end write | 结束绘图组 |
| gfx clear display | 清空显存中的画面 |
| gfx display | 把内容显示到屏幕（LCD：打开文字显示） |
| gfx set rotation r (…) | 旋转屏幕（0-3） |
| gfx invert display i (…) | 反转屏幕颜色 |
| gfx draw fastVLine x (…) y (…) h (…) color (…) | 画竖线 |
| gfx draw fastHLine x (…) y (…) w (…) color (…) | 画横线 |
| gfx fill rect x (…) y (…) w (…) h (…) color (…) | 实心矩形 |
| gfx fill screen color (…) | 填充整个屏幕 |
| gfx draw line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | 画直线 |
| gfx draw rect x (…) y (…) w (…) h (…) color (…) | 画矩形 |
| gfx draw circle x0 (…) y0 (…) r (…) color (…) | 画圆 |
| gfx draw circle helper x0 (…) y0 (…) r (…) cornername (…) color (…) | 画四分之一圆弧（辅助） |
| gfx fill circle x0 (…) y0 (…) r (…) color (…) | 实心圆 |
| gfx fill circle helper x0 (…) y0 (…) r (…) cornername (…) delta (…) color (…) | 填充圆的一部分（辅助） |
| gfx fill quarter circle x0 (…) y0 (…) r (…) corners (…) color (…) | 实心四分之一圆 |
| gfx draw ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | 画椭圆 |
| gfx fill ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | 实心椭圆 |
| gfx draw triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | 画三角形 |
| gfx fill triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | 实心三角形 |
| gfx draw round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | 画圆角矩形 |
| gfx fill round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | 实心圆角矩形 |
| gfx draw rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | 画旋转矩形 |
| gfx fill rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | 实心旋转矩形 |
| gfx draw char x (…) y (…) c (…) color (…) bg (…) size (…) | 画一个字符 |
| gfx set text size sx (…) sy (…) | 文字大小 |
| gfx set font | 选择字体 |
| gfx decodeUTF8 c (…) | 解码一个 UTF-8 文本字节（返回值） |
| gfx get text size x | 文字横向放大倍数（返回值） |
| gfx get text size y | 文字纵向放大倍数（返回值） |
| gfx set cursor x (…) y (…) | 移动书写位置（列/x，行/y） |
| gfx set cursor x x (…) | 书写位置横坐标 |
| gfx set cursor y y (…) | 书写位置纵坐标 |

### Adafruit_GFX_Button

| Block | 功能 |
|---|---|
| new Adafruit_GFX_Button called gFX_Button | 创建 Adafruit_GFX_Button 对象 |
| gFX_Button draw button inverted (…) | 在屏幕上画按钮 |
| gFX_Button contains x (…) y (…) | 点 (x,y) 在按钮内则为真（返回值） |
| gFX_Button contains x (…) y (…) | 点 (x,y) 在按钮内则为真 |
| gFX_Button press p (…) | 告诉按钮它是否正被按下 |
| gFX_Button just pressed | 按钮刚按下时为真（返回值） |
| gFX_Button just released | 按钮刚松开时为真（返回值） |
| gFX_Button is pressed | 屏幕按钮正被按下则为真（返回值） |
| gFX_Button get label | 按钮上的文字（返回值） |
| gFX_Button set label label (…) | 修改按钮文字 |

### GFXcanvas1

| Block | 功能 |
|---|---|
| new GFXcanvas1 called gfXcanvas1 w (…) h (…) | 用填写的引脚或设置创建 GFXcanvas1 对象 |
| gfXcanvas1 draw pixel x (…) y (…) color (…) | 画一个点 |
| gfXcanvas1 fill screen color (…) | 填充整个屏幕 |
| gfXcanvas1 draw fastVLine x (…) y (…) h (…) color (…) | 画竖线 |
| gfXcanvas1 draw fastHLine x (…) y (…) w (…) color (…) | 画横线 |
| gfXcanvas1 get pixel x (…) y (…) | 读取位置 (x,y) 的点（返回值） |
| gfXcanvas1 start write | 开始一组绘图 |
| gfXcanvas1 write pixel x (…) y (…) color (…) | 点（绘图组内） |
| gfXcanvas1 write fill rect x (…) y (…) w (…) h (…) color (…) | 实心矩形（绘图组内） |
| gfXcanvas1 write fastVLine x (…) y (…) h (…) color (…) | 竖线（绘图组内） |
| gfXcanvas1 write fastHLine x (…) y (…) w (…) color (…) | 横线（绘图组内） |
| gfXcanvas1 write line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | 直线（绘图组内） |
| gfXcanvas1 end write | 结束绘图组 |
| gfXcanvas1 clear display | 清空显存中的画面 |
| gfXcanvas1 display | 把内容显示到屏幕（LCD：打开文字显示） |
| gfXcanvas1 set rotation r (…) | 旋转屏幕（0-3） |
| gfXcanvas1 invert display i (…) | 反转屏幕颜色 |
| gfXcanvas1 fill rect x (…) y (…) w (…) h (…) color (…) | 实心矩形 |
| gfXcanvas1 draw line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | 画直线 |
| gfXcanvas1 draw rect x (…) y (…) w (…) h (…) color (…) | 画矩形 |
| gfXcanvas1 draw circle x0 (…) y0 (…) r (…) color (…) | 画圆 |
| gfXcanvas1 draw circle helper x0 (…) y0 (…) r (…) cornername (…) color (…) | 画四分之一圆弧（辅助） |
| gfXcanvas1 fill circle x0 (…) y0 (…) r (…) color (…) | 实心圆 |
| gfXcanvas1 fill circle helper x0 (…) y0 (…) r (…) cornername (…) delta (…) color (…) | 填充圆的一部分（辅助） |
| gfXcanvas1 fill quarter circle x0 (…) y0 (…) r (…) corners (…) color (…) | 实心四分之一圆 |
| gfXcanvas1 draw ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | 画椭圆 |
| gfXcanvas1 fill ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | 实心椭圆 |
| gfXcanvas1 draw triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | 画三角形 |
| gfXcanvas1 fill triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | 实心三角形 |
| gfXcanvas1 draw round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | 画圆角矩形 |
| gfXcanvas1 fill round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | 实心圆角矩形 |
| gfXcanvas1 draw rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | 画旋转矩形 |
| gfXcanvas1 fill rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | 实心旋转矩形 |
| gfXcanvas1 draw char x (…) y (…) c (…) color (…) bg (…) size (…) | 画一个字符 |
| gfXcanvas1 set text size sx (…) sy (…) | 文字大小 |
| gfXcanvas1 set font | 选择字体 |
| gfXcanvas1 decodeUTF8 c (…) | 解码一个 UTF-8 文本字节（返回值） |
| gfXcanvas1 get text size x | 文字横向放大倍数（返回值） |
| gfXcanvas1 get text size y | 文字纵向放大倍数（返回值） |
| gfXcanvas1 set cursor x (…) y (…) | 移动书写位置（列/x，行/y） |
| gfXcanvas1 set cursor x x (…) | 书写位置横坐标 |

### GFXcanvas8

| Block | 功能 |
|---|---|
| new GFXcanvas8 called gfXcanvas8 w (…) h (…) | 用填写的引脚或设置创建 GFXcanvas8 对象 |
| gfXcanvas8 draw pixel x (…) y (…) color (…) | 画一个点 |
| gfXcanvas8 fill screen color (…) | 填充整个屏幕 |
| gfXcanvas8 draw fastVLine x (…) y (…) h (…) color (…) | 画竖线 |
| gfXcanvas8 draw fastHLine x (…) y (…) w (…) color (…) | 画横线 |
| gfXcanvas8 get pixel x (…) y (…) | 读取位置 (x,y) 的点（返回值） |
| gfXcanvas8 start write | 开始一组绘图 |
| gfXcanvas8 write pixel x (…) y (…) color (…) | 点（绘图组内） |
| gfXcanvas8 write fill rect x (…) y (…) w (…) h (…) color (…) | 实心矩形（绘图组内） |
| gfXcanvas8 write fastVLine x (…) y (…) h (…) color (…) | 竖线（绘图组内） |
| gfXcanvas8 write fastHLine x (…) y (…) w (…) color (…) | 横线（绘图组内） |
| gfXcanvas8 write line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | 直线（绘图组内） |
| gfXcanvas8 end write | 结束绘图组 |
| gfXcanvas8 clear display | 清空显存中的画面 |
| gfXcanvas8 display | 把内容显示到屏幕（LCD：打开文字显示） |
| gfXcanvas8 set rotation r (…) | 旋转屏幕（0-3） |
| gfXcanvas8 invert display i (…) | 反转屏幕颜色 |
| gfXcanvas8 fill rect x (…) y (…) w (…) h (…) color (…) | 实心矩形 |
| gfXcanvas8 draw line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | 画直线 |
| gfXcanvas8 draw rect x (…) y (…) w (…) h (…) color (…) | 画矩形 |
| gfXcanvas8 draw circle x0 (…) y0 (…) r (…) color (…) | 画圆 |
| gfXcanvas8 draw circle helper x0 (…) y0 (…) r (…) cornername (…) color (…) | 画四分之一圆弧（辅助） |
| gfXcanvas8 fill circle x0 (…) y0 (…) r (…) color (…) | 实心圆 |
| gfXcanvas8 fill circle helper x0 (…) y0 (…) r (…) cornername (…) delta (…) color (…) | 填充圆的一部分（辅助） |
| gfXcanvas8 fill quarter circle x0 (…) y0 (…) r (…) corners (…) color (…) | 实心四分之一圆 |
| gfXcanvas8 draw ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | 画椭圆 |
| gfXcanvas8 fill ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | 实心椭圆 |
| gfXcanvas8 draw triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | 画三角形 |
| gfXcanvas8 fill triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | 实心三角形 |
| gfXcanvas8 draw round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | 画圆角矩形 |
| gfXcanvas8 fill round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | 实心圆角矩形 |
| gfXcanvas8 draw rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | 画旋转矩形 |
| gfXcanvas8 fill rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | 实心旋转矩形 |
| gfXcanvas8 draw char x (…) y (…) c (…) color (…) bg (…) size (…) | 画一个字符 |
| gfXcanvas8 set text size sx (…) sy (…) | 文字大小 |
| gfXcanvas8 set font | 选择字体 |
| gfXcanvas8 decodeUTF8 c (…) | 解码一个 UTF-8 文本字节（返回值） |
| gfXcanvas8 get text size x | 文字横向放大倍数（返回值） |
| gfXcanvas8 get text size y | 文字纵向放大倍数（返回值） |
| gfXcanvas8 set cursor x (…) y (…) | 移动书写位置（列/x，行/y） |
| gfXcanvas8 set cursor x x (…) | 书写位置横坐标 |

### GFXcanvas16

| Block | 功能 |
|---|---|
| new GFXcanvas16 called gfXcanvas16 w (…) h (…) | 用填写的引脚或设置创建 GFXcanvas16 对象 |
| gfXcanvas16 draw pixel x (…) y (…) color (…) | 画一个点 |
| gfXcanvas16 fill screen color (…) | 填充整个屏幕 |
| gfXcanvas16 byte swap | 交换颜色的字节顺序 |
| gfXcanvas16 draw fastVLine x (…) y (…) h (…) color (…) | 画竖线 |
| gfXcanvas16 draw fastHLine x (…) y (…) w (…) color (…) | 画横线 |
| gfXcanvas16 get pixel x (…) y (…) | 读取位置 (x,y) 的点（返回值） |
| gfXcanvas16 start write | 开始一组绘图 |
| gfXcanvas16 write pixel x (…) y (…) color (…) | 点（绘图组内） |
| gfXcanvas16 write fill rect x (…) y (…) w (…) h (…) color (…) | 实心矩形（绘图组内） |
| gfXcanvas16 write fastVLine x (…) y (…) h (…) color (…) | 竖线（绘图组内） |
| gfXcanvas16 write fastHLine x (…) y (…) w (…) color (…) | 横线（绘图组内） |
| gfXcanvas16 write line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | 直线（绘图组内） |
| gfXcanvas16 end write | 结束绘图组 |
| gfXcanvas16 clear display | 清空显存中的画面 |
| gfXcanvas16 display | 把内容显示到屏幕（LCD：打开文字显示） |
| gfXcanvas16 set rotation r (…) | 旋转屏幕（0-3） |
| gfXcanvas16 invert display i (…) | 反转屏幕颜色 |
| gfXcanvas16 fill rect x (…) y (…) w (…) h (…) color (…) | 实心矩形 |
| gfXcanvas16 draw line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | 画直线 |
| gfXcanvas16 draw rect x (…) y (…) w (…) h (…) color (…) | 画矩形 |
| gfXcanvas16 draw circle x0 (…) y0 (…) r (…) color (…) | 画圆 |
| gfXcanvas16 draw circle helper x0 (…) y0 (…) r (…) cornername (…) color (…) | 画四分之一圆弧（辅助） |
| gfXcanvas16 fill circle x0 (…) y0 (…) r (…) color (…) | 实心圆 |
| gfXcanvas16 fill circle helper x0 (…) y0 (…) r (…) cornername (…) delta (…) color (…) | 填充圆的一部分（辅助） |
| gfXcanvas16 fill quarter circle x0 (…) y0 (…) r (…) corners (…) color (…) | 实心四分之一圆 |
| gfXcanvas16 draw ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | 画椭圆 |
| gfXcanvas16 fill ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | 实心椭圆 |
| gfXcanvas16 draw triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | 画三角形 |
| gfXcanvas16 fill triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | 实心三角形 |
| gfXcanvas16 draw round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | 画圆角矩形 |
| gfXcanvas16 fill round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | 实心圆角矩形 |
| gfXcanvas16 draw rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | 画旋转矩形 |
| gfXcanvas16 fill rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | 实心旋转矩形 |
| gfXcanvas16 draw char x (…) y (…) c (…) color (…) bg (…) size (…) | 画一个字符 |
| gfXcanvas16 set text size sx (…) sy (…) | 文字大小 |
| gfXcanvas16 set font | 选择字体 |
| gfXcanvas16 decodeUTF8 c (…) | 解码一个 UTF-8 文本字节（返回值） |
| gfXcanvas16 get text size x | 文字横向放大倍数（返回值） |
| gfXcanvas16 get text size y | 文字纵向放大倍数（返回值） |
| gfXcanvas16 set cursor x (…) y (…) | 移动书写位置（列/x，行/y） |

### Adafruit_GrayOLED

| Block | 功能 |
|---|---|
| new Adafruit_GrayOLED called grayOLED bpp (…) w (…) h (…) | 用填写的引脚或设置创建 Adafruit_GrayOLED 对象 |
| grayOLED display | 把内容显示到屏幕（LCD：打开文字显示） |
| grayOLED clear display | 清空显存中的画面 |
| grayOLED invert display i (…) | 反转屏幕颜色 |
| grayOLED set contrast contrastlevel (…) | 设置对比度 |
| grayOLED draw pixel x (…) y (…) color (…) | 画一个点 |
| grayOLED get pixel x (…) y (…) | 读取位置 (x,y) 的点（返回值） |
| grayOLED oled command c (…) | 向屏幕发送原始命令（进阶） |
| grayOLED start write | 开始一组绘图 |
| grayOLED write pixel x (…) y (…) color (…) | 点（绘图组内） |
| grayOLED write fill rect x (…) y (…) w (…) h (…) color (…) | 实心矩形（绘图组内） |
| grayOLED write fastVLine x (…) y (…) h (…) color (…) | 竖线（绘图组内） |
| grayOLED write fastHLine x (…) y (…) w (…) color (…) | 横线（绘图组内） |
| grayOLED write line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | 直线（绘图组内） |
| grayOLED end write | 结束绘图组 |
| grayOLED set rotation r (…) | 旋转屏幕（0-3） |
| grayOLED draw fastVLine x (…) y (…) h (…) color (…) | 画竖线 |
| grayOLED draw fastHLine x (…) y (…) w (…) color (…) | 画横线 |
| grayOLED fill rect x (…) y (…) w (…) h (…) color (…) | 实心矩形 |
| grayOLED fill screen color (…) | 填充整个屏幕 |
| grayOLED draw line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | 画直线 |
| grayOLED draw rect x (…) y (…) w (…) h (…) color (…) | 画矩形 |
| grayOLED draw circle x0 (…) y0 (…) r (…) color (…) | 画圆 |
| grayOLED draw circle helper x0 (…) y0 (…) r (…) cornername (…) color (…) | 画四分之一圆弧（辅助） |
| grayOLED fill circle x0 (…) y0 (…) r (…) color (…) | 实心圆 |
| grayOLED fill circle helper x0 (…) y0 (…) r (…) cornername (…) delta (…) color (…) | 填充圆的一部分（辅助） |
| grayOLED fill quarter circle x0 (…) y0 (…) r (…) corners (…) color (…) | 实心四分之一圆 |
| grayOLED draw ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | 画椭圆 |
| grayOLED fill ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | 实心椭圆 |
| grayOLED draw triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | 画三角形 |
| grayOLED fill triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | 实心三角形 |
| grayOLED draw round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | 画圆角矩形 |
| grayOLED fill round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | 实心圆角矩形 |
| grayOLED draw rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | 画旋转矩形 |
| grayOLED fill rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | 实心旋转矩形 |
| grayOLED draw char x (…) y (…) c (…) color (…) bg (…) size (…) | 画一个字符 |
| grayOLED set text size sx (…) sy (…) | 文字大小 |
| grayOLED set font | 选择字体 |
| grayOLED decodeUTF8 c (…) | 解码一个 UTF-8 文本字节（返回值） |
| grayOLED get text size x | 文字横向放大倍数（返回值） |
| grayOLED get text size y | 文字纵向放大倍数（返回值） |

## Adafruit BMP280 Library

### Adafruit_BMP280

| Block | 功能 |
|---|---|
| new Adafruit_BMP280 called bmp280 | 创建 Adafruit_BMP280 对象 |
| new Adafruit_BMP280 called bmp280 cspin (…) | 用填写的引脚或设置创建 Adafruit_BMP280 对象 |
| new Adafruit_BMP280 called bmp280 cspin (…) mosipin (…) misopin (…) sckpin (…) | 用填写的引脚或设置创建 Adafruit_BMP280 对象 |
| bmp280 begin addr (…) chipid (…) | 初始化设备；开头运行一次（返回值） |
| bmp280 begin addr (…) chipid (…) | 初始化设备；开头运行一次 |
| bmp280 reset | 复位设备 |
| bmp280 get status | 传感器状态（返回值） |
| bmp280 sensorID | 传感器芯片识别码（返回值） |
| bmp280 read temperature | 温度（返回值） |
| bmp280 read pressure | 气压（帕）（返回值） |
| bmp280 read altitude sea levelh pa (…) | 估算海拔（米）（返回值） |
| bmp280 sea level for altitude altitude (…) atmospheric (…) | 等效海平面气压（返回值） |
| bmp280 water boiling point pressure (…) | 该气压下水的沸点（返回值） |
| bmp280 take forced measurement | 请求测量一次（返回值） |
| bmp280 set sampling mode (…) temp sampling (…) | 设置传感器的测量方式 |

## Adafruit BusIO

### Adafruit_BusIO_Register

| Block | 功能 |
|---|---|
| new Adafruit_BusIO_Register called busIO_Register genericdevice (…) reg addr (…) | 用填写的引脚或设置创建 Adafruit_BusIO_Register 对象 |
| new Adafruit_BusIO_Register called busIO_Register spidevice (…) reg addr (…) type (…) | 用填写的引脚或设置创建 Adafruit_BusIO_Register 对象 |
| new Adafruit_BusIO_Register called busIO_Register i2cdevice (…) spidevice (…) type (…) reg addr (…) | 用填写的引脚或设置创建 Adafruit_BusIO_Register 对象 |
| busIO_Register read | 读取数据（返回值） |
| busIO_Register read cached | 上次读到的值（返回值） |
| busIO_Register write value (…) numbytes (…) | 写入或发送数值（返回值） |
| busIO_Register write value (…) numbytes (…) | 写入或发送数值 |
| busIO_Register width | 寄存器宽度（字节）（返回值） |
| busIO_Register set width width (…) | 寄存器宽度（字节） |
| busIO_Register set address address (…) | 修改地址 |
| busIO_Register set address width address width (…) | 寄存器地址宽度 |
| busIO_Register print s (…) | 写入文本 |
| busIO_Register println s (…) | 写入文本并换行 |

### Adafruit_BusIO_RegisterBits

| Block | 功能 |
|---|---|
| new Adafruit_BusIO_RegisterBits called busIO_RegisterBits reg (…) bits (…) shift (…) | 用填写的引脚或设置创建 Adafruit_BusIO_RegisterBits 对象 |
| busIO_RegisterBits write value (…) | 写入或发送数值（返回值） |
| busIO_RegisterBits write value (…) | 写入或发送数值 |
| busIO_RegisterBits read | 读取数据（返回值） |

### Adafruit_I2CDevice

| Block | 功能 |
|---|---|
| new Adafruit_I2CDevice called i2cDevice addr (…) | 用填写的引脚或设置创建 Adafruit_I2CDevice 对象 |
| i2cDevice address | 设备的 I2C 地址（返回值） |
| i2cDevice begin addr detect (…) | 初始化设备；开头运行一次（返回值） |
| i2cDevice begin addr detect (…) | 初始化设备；开头运行一次 |
| i2cDevice end | 停止设备或通信 |
| i2cDevice detected | 检测到设备则为真（返回值） |
| i2cDevice set speed desiredclk (…) | 设置速度（返回值） |
| i2cDevice set speed desiredclk (…) | 设置速度 |
| i2cDevice max buffer size | I2C 缓冲区大小（返回值） |

### Adafruit_SPIDevice

| Block | 功能 |
|---|---|
| new Adafruit_SPIDevice called spiDevice cspin (…) freq (…) | 用填写的引脚或设置创建 Adafruit_SPIDevice 对象 |
| new Adafruit_SPIDevice called spiDevice cspin (…) sck (…) miso (…) mosi (…) | 用填写的引脚或设置创建 Adafruit_SPIDevice 对象 |
| spiDevice begin | 初始化设备；开头运行一次（返回值） |
| spiDevice begin | 初始化设备；开头运行一次 |
| spiDevice transfer send (…) | 通过 SPI 收发一个字节（返回值） |
| spiDevice begin transaction | 开始 SPI 事务 |
| spiDevice end transaction | 结束 SPI 事务 |
| spiDevice begin transaction with assertingCS | 开始 SPI 事务并启用 CS |
| spiDevice end transaction with deassertingCS | 结束 SPI 事务并释放 CS |

## Adafruit NeoPixel

### Adafruit_NeoPixel

| Block | 功能 |
|---|---|
| new Adafruit_NeoPixel called neoPixel | 创建 Adafruit_NeoPixel 对象 |
| new Adafruit_NeoPixel called neoPixel n (…) pin (…) | 用填写的引脚或设置创建 Adafruit_NeoPixel 对象 |
| neoPixel begin | 初始化设备；开头运行一次（返回值） |
| neoPixel begin | 初始化设备；开头运行一次 |
| neoPixel show | 把颜色发送到灯带；改色后必须执行 |
| neoPixel set pin p (…) | 更换灯带引脚 |
| neoPixel set pixel color n (…) r (…) g (…) b (…) | 给一颗灯上色（从 0 开始） |
| neoPixel fill c (…) first (…) | 用一种颜色填充多颗灯 |
| neoPixel set brightness (…) | 设置亮度 |
| neoPixel clear | 清空显示 |
| neoPixel update length n (…) | 修改灯的数量 |
| neoPixel can show | 灯带可接收新画面则为真（返回值） |
| neoPixel get brightness | 当前亮度（返回值） |
| neoPixel get pin | 灯带使用的引脚（返回值） |
| neoPixel num pixels | 灯带的灯数（返回值） |
| neoPixel get pixel color n (…) | 第 n 颗灯的颜色（返回值） |
| neoPixel sine8 x (…) | 正弦波值 0-255（返回值） |
| neoPixel gamma8 x (…) | 对一个亮度值做伽马校正（返回值） |
| neoPixel Color r (…) g (…) b (…) w (…) | 用 R、G、B 生成颜色码（返回值） |
| neoPixel ColorHSV hue (…) sat (…) | 用色相、饱和度、亮度生成颜色（返回值） |
| neoPixel gamma32 x (…) | 对颜色做伽马校正使其更自然（返回值） |

## Adafruit SSD1306

### Adafruit_SSD1306

| Block | 功能 |
|---|---|
| new Adafruit_SSD1306 called ssd1306 rst pin (…) | 用填写的引脚或设置创建 Adafruit_SSD1306 对象 |
| new Adafruit_SSD1306 called ssd1306 w (…) h (…) | 用填写的引脚或设置创建 Adafruit_SSD1306 对象 |
| new Adafruit_SSD1306 called ssd1306 dc pin (…) rst pin (…) cs pin (…) | 用填写的引脚或设置创建 Adafruit_SSD1306 对象 |
| ssd1306 begin switchvcc (…) i2caddr (…) | 初始化设备；开头运行一次（返回值） |
| ssd1306 begin switchvcc (…) i2caddr (…) | 初始化设备；开头运行一次 |
| ssd1306 display | 把内容显示到屏幕（LCD：打开文字显示） |
| ssd1306 clear display | 清空显存中的画面 |
| ssd1306 invert display i (…) | 反转屏幕颜色 |
| ssd1306 dim dim (…) | 调暗屏幕 |
| ssd1306 draw pixel x (…) y (…) color (…) | 画一个点 |
| ssd1306 draw fastHLine x (…) y (…) w (…) color (…) | 画横线 |
| ssd1306 draw fastVLine x (…) y (…) h (…) color (…) | 画竖线 |
| ssd1306 startscrollright start (…) stop (…) | 向右滚动 |
| ssd1306 startscrollleft start (…) stop (…) | 向左滚动 |
| ssd1306 startscrolldiagright start (…) stop (…) | 向右斜向滚动 |
| ssd1306 startscrolldiagleft start (…) stop (…) | 向左斜向滚动 |
| ssd1306 stopscroll | 停止滚动 |
| ssd1306 ssd1306 command c (…) | 向 OLED 发送原始命令（进阶） |
| ssd1306 get pixel x (…) y (…) | 读取位置 (x,y) 的点（返回值） |

## Adafruit Unified Sensor

### Adafruit_Sensor

| Block | 功能 |
|---|---|
| new Adafruit_Sensor called sensor | 创建 Adafruit_Sensor 对象 |
| sensor enable auto range enabled (…) | 设置传感器自动量程 |
| sensor print sensor details | 打印传感器详情 |

## IRremote

### IRrecv

| Block | 功能 |
|---|---|
| IrReceiver available | 有数据到达则为真（返回值） |
| IrReceiver begin a receive pin (…) a feedbackLEDPin (…) a enableLEDFeedback (…) | 初始化设备；开头运行一次 |
| IrReceiver decode | 解码红外信号；有信号则为真（返回值） |
| IrReceiver is idle | 红外接收器空闲则为真（返回值） |
| IrReceiver print activeIRProtocols a serial (…) | 打印启用的红外协议 |
| IrReceiver printIRResult minimal a serial (…) | 打印精简的红外结果 |
| IrReceiver printIRResult raw formatted a serial (…) a output microseconds instead of ticks (…) | 打印红外原始数据 |
| IrReceiver printIRResult short a serial (…) a check for record gaps micros (…) | 打印简短的红外结果（返回值） |
| IrReceiver printIRResult short a serial (…) a check for record gaps micros (…) | 打印简短的红外结果 |
| IrReceiver printIRSend usage a serial (…) | 打印重发该信号的示例代码 |
| IrReceiver restart after send | 发送后重新开启接收 |
| IrReceiver restart timer a microseconds to add to gap counter (…) | 重启接收定时器 |
| IrReceiver restart timer with ticks to add a ticks to add to gap counter (…) | 带节拍校正重启定时器 |
| IrReceiver resume | 准备接收下一个红外信号 |
| IrReceiver set receive pin a receive pin (…) | 更换红外接收引脚 |
| IrReceiver start | 开始接收信号 |
| IrReceiver stop | 停止接收信号 |
| IrReceiver end | 停止设备或通信 |

### IRsend

| Block | 功能 |
|---|---|
| IrSender begin a send pin (…) a feedbackLEDPin (…) | 初始化设备；开头运行一次 |
| IrSender set send pin a send pin (…) | 更换红外发送引脚 |
| IrSender write a protocol (…) a address (…) a command (…) a number of repeats (…) | 写入或发送数值（返回值） |
| IrSender write a protocol (…) a address (…) a command (…) a number of repeats (…) | 写入或发送数值 |
| IrSender send apple a address (…) a command (…) a number of repeats (…) | 发送 Apple 遥控码 |
| IrSender sendFAST a command (…) a number of repeats (…) | 发送 FAST 协议码 |
| IrSender sendJVC a address (…) a command (…) a number of repeats (…) | 发送 JVC 遥控码 |
| IrSender send lego power functions a channel (…) a command (…) a do send5 times (…) | 发送 LEGO Power Functions 命令 |
| IrSender sendLG a address (…) a command (…) a number of repeats (…) | 发送 LG 遥控码 |
| IrSender sendLGRepeat | 发送 LG 重复码 |
| IrSender sendLGRaw a raw data (…) a number of repeats (…) | 发送 LG 原始数据 |
| IrSender send magi quest a wand id (…) a magnitude (…) | 发送 MagiQuest 魔杖码 |
| IrSender sendNEC a address (…) a command (…) a number of repeats (…) | 发送 NEC 遥控码 |
| IrSender sendNEC2 a address (…) a command (…) a number of repeats (…) | 发送 NEC2 码 |
| IrSender sendNECRepeat | 发送 NEC 重复码 |
| IrSender sendNECRaw a raw data (…) a number of repeats (…) | 发送 NEC 原始数据 |
| IrSender send onkyo a address (…) a command (…) a number of repeats (…) | 发送 Onkyo 码 |
| IrSender send panasonic a address (…) a command (…) a number of repeats (…) | 发送 Panasonic 码 |
| IrSender send pronto a pronto hex string (…) a number of repeats (…) | 发送 Pronto 格式码 |
| IrSender send kaseikyo a address (…) a command (…) a number of repeats (…) a vendor code (…) | 发送 Kaseikyo 码 |
| IrSender send kaseikyo Denon a address (…) a command (…) a number of repeats (…) | 发送 Denon（Kaseikyo）码 |
| IrSender send kaseikyo Sharp a address (…) a command (…) a number of repeats (…) | 发送 Sharp（Kaseikyo）码 |
| IrSender send kaseikyo JVC a address (…) a command (…) a number of repeats (…) | 发送 JVC（Kaseikyo）码 |
| IrSender send kaseikyo Mitsubishi a address (…) a command (…) a number of repeats (…) | 发送 Mitsubishi（Kaseikyo）码 |
| IrSender sendRC5 a address (…) a command (…) a number of repeats (…) | 发送 RC5（Philips）码 |
| IrSender sendRC5 marantz a address (…) a command (…) a number of repeats (…) a marantz extension (…) | 发送 RC5 Marantz 码 |
| IrSender sendRC6 a address (…) a command (…) a number of repeats (…) | 发送 RC6 码 |
| IrSender send samsung a address (…) a command (…) a number of repeats (…) | 发送 Samsung 码 |
| IrSender send sharp a address (…) a command (…) a number of repeats (…) | 发送 Sharp 码 |
| IrSender send sony a address (…) a command (…) a number of repeats (…) | 发送 Sony 码 |
| IrSender send velux a raw data (…) a number of repeats (…) | 发送 Velux 码 |
| IrSender send openLASIR a address (…) a command (…) a number of repeats (…) | 发送 OpenLASIR 码 |

### IRCommandDispatcher

| Block | 功能 |
|---|---|
| IRDispatcher init | 初始化设备；开头运行一次 |
| IRDispatcher printIRInfo a serial (…) | 打印上一条红外命令的信息 |
| IRDispatcher check and run suspended blocking commands | 执行待处理的红外命令（返回值） |
| IRDispatcher delay and check for stop a delay millis (…) | 等待期间检查遥控器的停止指令（返回值） |
| IRDispatcher delay and check for stop a delay millis (…) | 等待期间检查遥控器的停止指令 |
| IRDispatcher check and call command a call blocking command immediately (…) | 检查红外命令并执行对应动作 |
| IRDispatcher printIRCommand string for array index a serial (…) a mapping array index (…) | 打印第 n 个红外命令的名称 |
| IRDispatcher set request to stop received a request to stop received (…) | 标记已请求停止 |

### Aircondition_LG

| Block | 功能 |
|---|---|
| new Aircondition_LG called aircondition_LG | 创建 Aircondition_LG 对象 |
| aircondition_LG send command and parameter a command (…) a parameter (…) | 发送空调命令及其数值（返回值） |
| aircondition_LG send command and parameter a command (…) a parameter (…) | 发送空调命令及其数值 |
| aircondition_LG set type a is wall type (…) | 选择空调类型（是否壁挂式） |
| aircondition_LG print menu a serial (…) | 打印空调命令菜单 |
| aircondition_LG sendIRCommand a command (…) | 发送空调命令 |
| aircondition_LG send temperature fan speed and mode | 同时发送空调温度、风速和模式 |

## DallasTemperature

### DallasTemperature

| Block | 功能 |
|---|---|
| new DallasTemperature called dallasTemperature | 创建 DallasTemperature 对象 |
| new DallasTemperature called dallasTemperature One wire (…) | 用填写的引脚或设置创建 DallasTemperature 对象 |
| new DallasTemperature called dallasTemperature One wire (…) (…) | 用填写的引脚或设置创建 DallasTemperature 对象 |
| dallasTemperature set one wire One wire (…) | 选择 1-Wire 总线 |
| dallasTemperature set pullup pin (…) | 上拉辅助引脚 |
| dallasTemperature set resolution (…) | 设置传感器分辨率 |
| dallasTemperature get resolution | 传感器分辨率（位）（返回值） |
| dallasTemperature to fahrenheit (…) | 摄氏度转华氏度（返回值） |
| dallasTemperature get tempCBy index (…) | 第 n 个传感器的温度（摄氏，从 0 开始）（返回值） |
| dallasTemperature get tempFBy index (…) | 第 n 个传感器的温度（华氏）（返回值） |
| dallasTemperature raw to celsius (…) | 原始值转摄氏度（返回值） |
| dallasTemperature raw to fahrenheit (…) | 原始值转华氏度（返回值） |
| dallasTemperature set wait for conversion (…) | 是否等待测量完成 |
| dallasTemperature get wait for conversion | 程序会等待测量完成则为真（返回值） |
| dallasTemperature request temperatures by index (…) | 让第 n 个传感器测量 |
| dallasTemperature set check for conversion (…) | 开启测量完成检查 |
| dallasTemperature get check for conversion | 测量完成检查已开启则为真（返回值） |
| dallasTemperature is conversion complete | 温度测量完成则为真（返回值） |
| dallasTemperature millis to wait for conversion (…) | 指定分辨率所需的测量时间（返回值） |
| dallasTemperature is parasite power mode | 传感器使用寄生供电则为真（返回值） |
| dallasTemperature begin | 初始化设备；开头运行一次 |
| dallasTemperature get device count | 总线上的传感器数量（返回值） |
| dallasTemperature getDS18 count | DS18 系列传感器数量（返回值） |
| dallasTemperature read power supply | 检查传感器供电方式（返回值） |
| dallasTemperature save scratch pad by index (…) | 保存第 n 个传感器的设置（返回值） |
| dallasTemperature save scratch pad by index (…) | 保存第 n 个传感器的设置 |
| dallasTemperature save scratch pad | 把设置保存到传感器存储器（返回值） |
| dallasTemperature recall scratch pad by index (…) | 载入第 n 个传感器的设置（返回值） |
| dallasTemperature recall scratch pad by index (…) | 载入第 n 个传感器的设置 |
| dallasTemperature recall scratch pad | 从传感器存储器载入设置（返回值） |
| dallasTemperature set auto save scratch pad (…) | 是否自动保存设置 |
| dallasTemperature get auto save scratch pad | 设置会自动保存则为真（返回值） |
| dallasTemperature reset alarm search | 从头重新搜索报警 |
| dallasTemperature has alarm | 有传感器报警则为真（返回值） |
| dallasTemperature to celsius (…) | 华氏度转摄氏度（返回值） |
| dallasTemperature process alarms | 处理所有传感器报警 |
| dallasTemperature set alarm handler Alarm handler (…) | 设置报警时调用的函数 |
| dallasTemperature has alarm handler | 已设置报警处理函数则为真（返回值） |
| dallasTemperature set user data by index (…) (…) | 在传感器中存储用户数据 |
| dallasTemperature get user data by index (…) | 传感器中存储的用户数据（返回值） |

## ArduinoJson

没有专用积木。请通过 **C++** 积木使用（已提供 `#include`）。读取 JSON 可用内置积木 **value (…) in JSON (…)**。

## DHT sensor library

### DHT

| Block | 功能 |
|---|---|
| new DHT called dht pin (…) type (…) | 用填写的引脚或设置创建 DHT 对象 |
| dht begin usec (…) | 初始化设备；开头运行一次 |
| dht read temperature S (…) force (…) | 温度（返回值） |
| dht convert cto f (…) | 摄氏度转华氏度（返回值） |
| dht convert fto c (…) | 华氏度转摄氏度（返回值） |
| dht compute heat index temperature (…) percent humidity (…) | 根据温度和湿度计算体感温度（返回值） |
| dht read humidity force (…) | 湿度（%）（返回值） |
| dht read force (…) | 读取数据（返回值） |

### DHT_Unified

| Block | 功能 |
|---|---|
| new DHT_Unified called dHT_Unified pin (…) type (…) | 用填写的引脚或设置创建 DHT_Unified 对象 |
| dHT_Unified begin | 初始化设备；开头运行一次 |

## ESP32Servo

### Servo

| Block | 功能 |
|---|---|
| new Servo called servo | 创建 Servo 对象 |
| servo attach pin (…) min (…) max (…) | 把舵机连接到引脚（返回值） |
| servo attach pin (…) min (…) max (…) | 把舵机连接到引脚 |
| servo detach | 从引脚断开舵机 |
| servo write value (…) | 写入或发送数值 |
| servo read | 读取数据（返回值） |
| servo attached | 已连接到引脚则为真（返回值） |
| servo attached | 已连接到引脚则为真 |
| servo write microseconds value (…) | 按脉宽控制舵机 |
| servo read microseconds | 当前舵机脉宽（返回值） |
| servo set timer width value (…) | PWM 定时器分辨率 |
| servo read timer width | PWM 定时器分辨率（返回值） |

### ESP32PWM

| Block | 功能 |
|---|---|
| new ESP32PWM called esp32pwm variable frequency (…) | 用填写的引脚或设置创建 ESP32PWM 对象 |
| esp32pwm write duty (…) | 写入或发送数值 |
| esp32pwm read | 读取数据（返回值） |
| esp32pwm attached | 已连接到引脚则为真（返回值） |
| esp32pwm attached | 已连接到引脚则为真 |

## HX711 Arduino Library

### HX711

| Block | 功能 |
|---|---|
| new HX711 called hx711 | 创建 HX711 对象 |
| hx711 is ready | 秤可读取则为真（返回值） |
| hx711 set gain gain (…) | 秤的信号增益 |
| hx711 read average times (…) | 原始值的平均值（返回值） |
| hx711 get value times (…) | 原始值减去偏移量（返回值） |
| hx711 get units times (…) | 校准后的重量（平均）（返回值） |
| hx711 tare times (…) | 秤归零 |
| hx711 set scale scale (…) | 设置校准系数 |
| hx711 get scale | 秤的校准系数（返回值） |
| hx711 set offset offset (…) | 设置零点值 |
| hx711 get offset | 秤的零点值（偏移）（返回值） |
| hx711 power down | 让称重模块休眠 |
| hx711 power up | 唤醒称重模块 |

## Keypad

### Key

| Block | 功能 |
|---|---|
| new Key called key | 创建 Key 对象 |
| new Key called key user key char (…) | 用填写的引脚或设置创建 Key 对象 |
| key key update user key char (…) user state (…) user status (…) | 更新键盘上一个按键的状态 |

## LiquidCrystal

### LiquidCrystal

| Block | 功能 |
|---|---|
| new LiquidCrystal called liquidCrystal rs (…) enable (…) d0 (…) d1 (…) d2 (…) d3 (…) | 用填写的引脚或设置创建 LiquidCrystal 对象 |
| liquidCrystal begin cols (…) rows (…) | 初始化设备；开头运行一次 |
| liquidCrystal clear | 清空显示 |
| liquidCrystal home | 光标移到左上角 |
| liquidCrystal print text (…) | 写入文本 |
| liquidCrystal set cursor (…) (…) | 移动书写位置（列/x，行/y） |
| liquidCrystal cursor | 显示光标 |
| liquidCrystal no cursor | 隐藏光标 |
| liquidCrystal blink | 光标闪烁 |
| liquidCrystal no blink | 停止光标闪烁 |
| liquidCrystal display | 把内容显示到屏幕（LCD：打开文字显示） |
| liquidCrystal no display | 隐藏文字（内容保留） |
| liquidCrystal autoscroll | 写入时文字自动滚动 |
| liquidCrystal no autoscroll | 关闭自动滚动 |
| liquidCrystal left to right | 文字从左向右写 |
| liquidCrystal right to left | 文字从右向左写 |
| liquidCrystal scroll display left | 画面左移 |
| liquidCrystal scroll display right | 画面右移 |
| liquidCrystal set row offsets row1 (…) row2 (…) row3 (…) row4 (…) | LCD 各行起始地址（进阶） |

## LiquidCrystal_I2C

### LiquidCrystal_I2C

| Block | 功能 |
|---|---|
| new LiquidCrystal_I2C called liquidCrystal_I2C lcd Addr (…) lcd cols (…) lcd rows (…) | 用填写的引脚或设置创建 LiquidCrystal_I2C 对象 |
| liquidCrystal_I2C init | 初始化设备；开头运行一次 |
| liquidCrystal_I2C begin cols (…) rows (…) | 初始化设备；开头运行一次 |
| liquidCrystal_I2C clear | 清空显示 |
| liquidCrystal_I2C home | 光标移到左上角 |
| liquidCrystal_I2C no display | 隐藏文字（内容保留） |
| liquidCrystal_I2C display | 把内容显示到屏幕（LCD：打开文字显示） |
| liquidCrystal_I2C no blink | 停止光标闪烁 |
| liquidCrystal_I2C blink | 光标闪烁 |
| liquidCrystal_I2C no cursor | 隐藏光标 |
| liquidCrystal_I2C cursor | 显示光标 |
| liquidCrystal_I2C scroll display left | 画面左移 |
| liquidCrystal_I2C scroll display right | 画面右移 |
| liquidCrystal_I2C left to right | 文字从左向右写 |
| liquidCrystal_I2C right to left | 文字从右向左写 |
| liquidCrystal_I2C shift increment | 写入时光标向前移动 |
| liquidCrystal_I2C shift decrement | 写入时光标向后移动 |
| liquidCrystal_I2C no backlight | 关闭背光 |
| liquidCrystal_I2C backlight | 打开背光 |
| liquidCrystal_I2C autoscroll | 写入时文字自动滚动 |
| liquidCrystal_I2C no autoscroll | 关闭自动滚动 |
| liquidCrystal_I2C create char location (…) charmap (…) | 为 LCD 制作自定义字符 |
| liquidCrystal_I2C set cursor (…) (…) | 移动书写位置（列/x，行/y） |
| liquidCrystal_I2C print text (…) | 写入文本 |
| liquidCrystal_I2C blink on | 开启光标闪烁 |
| liquidCrystal_I2C blink off | 停止光标闪烁 |
| liquidCrystal_I2C cursor on | 显示光标 |
| liquidCrystal_I2C cursor off | 隐藏光标 |
| liquidCrystal_I2C set backlight new val (…) | 用数字开关背光 |

## MPU6050_light

### MPU6050

| Block | 功能 |
|---|---|
| new MPU6050 called mpu6050 | 创建 MPU6050 对象 |
| mpu6050 begin gyro config num (…) acc config num (…) | 初始化设备；开头运行一次（返回值） |
| mpu6050 begin gyro config num (…) acc config num (…) | 初始化设备；开头运行一次 |
| mpu6050 write data reg (…) data (…) | 写传感器寄存器（进阶）（返回值） |
| mpu6050 write data reg (…) data (…) | 写传感器寄存器（进阶） |
| mpu6050 read data reg (…) | 读传感器寄存器（进阶）（返回值） |
| mpu6050 calc offsets is calc gyro (…) is calc acc (…) | 校准传感器（须静止放平） |
| mpu6050 calc gyro offsets | 校准陀螺仪（传感器须静止） |
| mpu6050 calc acc offsets | 校准加速度计（传感器须静止） |
| mpu6050 set address addr (…) | 修改地址 |
| mpu6050 get address | 传感器的 I2C 地址（返回值） |
| mpu6050 set gyro config config num (…) | 设置陀螺仪量程（返回值） |
| mpu6050 set gyro config config num (…) | 设置陀螺仪量程 |
| mpu6050 set acc config config num (…) | 设置加速度计量程（返回值） |
| mpu6050 set acc config config num (…) | 设置加速度计量程 |
| mpu6050 set gyro offsets x (…) y (…) z (…) | 设置陀螺仪偏移 |
| mpu6050 set acc offsets x (…) y (…) z (…) | 设置加速度计偏移 |
| mpu6050 set filter gyro coef gyro coeff (…) | 设置陀螺仪滤波权重 |
| mpu6050 set filter acc coef acc coeff (…) | 设置加速度计滤波权重 |
| mpu6050 get gyro xoffset | 陀螺仪偏移 X（返回值） |
| mpu6050 get gyro yoffset | 陀螺仪偏移 Y（返回值） |
| mpu6050 get gyro zoffset | 陀螺仪偏移 Z（返回值） |
| mpu6050 get acc xoffset | 加速度计偏移 X（返回值） |
| mpu6050 get acc yoffset | 加速度计偏移 Y（返回值） |
| mpu6050 get acc zoffset | 加速度计偏移 Z（返回值） |
| mpu6050 get filter gyro coef | 陀螺仪滤波权重（返回值） |
| mpu6050 get filter acc coef | 加速度计滤波权重（返回值） |
| mpu6050 get temp | 传感器温度（返回值） |
| mpu6050 get acc x | X 轴加速度（返回值） |
| mpu6050 get acc y | Y 轴加速度（返回值） |
| mpu6050 get acc z | Z 轴加速度（返回值） |
| mpu6050 get gyro x | X 轴角速度（返回值） |
| mpu6050 get gyro y | Y 轴角速度（返回值） |
| mpu6050 get gyro z | Z 轴角速度（返回值） |
| mpu6050 get acc angle x | 由加速度计得出的 X 角度（返回值） |
| mpu6050 get acc angle y | 由加速度计得出的 Y 角度（返回值） |
| mpu6050 get angle x | 倾斜角 X（返回值） |
| mpu6050 get angle y | 倾斜角 Y（返回值） |
| mpu6050 get angle z | 旋转角 Z（返回值） |
| mpu6050 fetch data | 从传感器获取最新原始数据 |
| mpu6050 update | 更新读数；在 repeat forever 中持续调用 |

## OneWire

### OneWire

| Block | 功能 |
|---|---|
| new OneWire called oneWire | 创建 OneWire 对象 |
| new OneWire called oneWire pin (…) | 用填写的引脚或设置创建 OneWire 对象 |
| oneWire reset | 复位设备（返回值） |
| oneWire write bit v (…) | 写一位 |
| oneWire read bit | 读一位（返回值） |
| oneWire write v (…) power (…) | 写入或发送数值 |
| oneWire read | 读取数据（返回值） |
| oneWire skip | 向所有 1-Wire 设备发话 |
| oneWire depower | 关闭 1-Wire 总线供电 |
| oneWire reset search | 从头重新搜索设备 |

## RTClib

### DateTime

| Block | 功能 |
|---|---|
| new DateTime called dateTime iso8601date (…) | 用填写的引脚或设置创建 DateTime 对象 |
| new DateTime called dateTime date (…) time (…) | 用填写的引脚或设置创建 DateTime 对象 |
| new DateTime called dateTime year (…) month (…) day (…) | 用填写的引脚或设置创建 DateTime 对象 |
| dateTime is valid | 日期和时间有效则为真（返回值） |
| dateTime year | 年（返回值） |
| dateTime month | 月（返回值） |
| dateTime day | 日（当月第几天）（返回值） |
| dateTime hour | 时（0-23）（返回值） |
| dateTime twelve hour | 12 小时制的时（返回值） |
| dateTime isPM | 已过中午则为真（返回值） |
| dateTime minute | 分（返回值） |
| dateTime second | 秒（返回值） |
| dateTime day of the week | 星期几（0 = 星期日）（返回值） |
| dateTime secondstime | 自 2000 年起的秒数（返回值） |
| dateTime unixtime | 自 1970 年起的秒数（返回值） |
| dateTime timestamp opt (…) | 文本形式的时间（返回值） |

### TimeSpan

| Block | 功能 |
|---|---|
| new TimeSpan called timeSpan copy (…) | 用填写的引脚或设置创建 TimeSpan 对象 |
| new TimeSpan called timeSpan days (…) hours (…) minutes (…) seconds (…) | 用填写的引脚或设置创建 TimeSpan 对象 |
| timeSpan days | 时间段的天数（返回值） |
| timeSpan hours | 时间段的小时数（返回值） |
| timeSpan minutes | 时间段的分钟数（返回值） |
| timeSpan seconds | 时间段的秒数（返回值） |
| timeSpan totalseconds | 时间段的总秒数（返回值） |

### RTC_DS1307

| Block | 功能 |
|---|---|
| new RTC_DS1307 called rTC_DS1307 | 创建 RTC_DS1307 对象 |
| rTC_DS1307 begin | 初始化设备；开头运行一次（返回值） |
| rTC_DS1307 begin | 初始化设备；开头运行一次 |
| rTC_DS1307 adjust dt (…) | 设置时钟时间 |
| rTC_DS1307 isrunning | 时钟在运行则为真（非 0）（返回值） |
| rTC_DS1307 read sqw pin mode | 方波引脚模式（返回值） |
| rTC_DS1307 write sqw pin mode mode (…) | 设置方波引脚 |
| rTC_DS1307 readnvram address (…) | 读取时钟的备份存储器（返回值） |
| rTC_DS1307 writenvram address (…) data (…) | 写入时钟的备份存储器 |

### RTC_DS3231

| Block | 功能 |
|---|---|
| new RTC_DS3231 called rTC_DS3231 | 创建 RTC_DS3231 对象 |
| rTC_DS3231 begin | 初始化设备；开头运行一次（返回值） |
| rTC_DS3231 begin | 初始化设备；开头运行一次 |
| rTC_DS3231 adjust dt (…) | 设置时钟时间 |
| rTC_DS3231 read sqw pin mode | 方波引脚模式（返回值） |
| rTC_DS3231 write sqw pin mode mode (…) | 设置方波引脚 |
| rTC_DS3231 set alarm1 dt (…) alarm mode (…) | 设置闹钟 1（返回值） |
| rTC_DS3231 set alarm1 dt (…) alarm mode (…) | 设置闹钟 1 |
| rTC_DS3231 set alarm2 dt (…) alarm mode (…) | 设置闹钟 2（返回值） |
| rTC_DS3231 set alarm2 dt (…) alarm mode (…) | 设置闹钟 2 |
| rTC_DS3231 disable alarm alarm num (…) | 关闭闹钟 |
| rTC_DS3231 clear alarm alarm num (…) | 清除闹钟标志 |
| rTC_DS3231 alarm fired alarm num (…) | 闹钟已响则为真（返回值） |
| rTC_DS3231 alarm fired alarm num (…) | 闹钟已响则为真 |
| rTC_DS3231 get temperature | 时钟芯片温度（返回值） |
| rTC_DS3231 lost power | 时钟断过电则为真（需重新设置）（返回值） |
| rTC_DS3231 enable32 k | 开启 32 kHz 输出 |
| rTC_DS3231 disable32 k | 关闭 32 kHz 输出 |
| rTC_DS3231 is enabled32 k | 32 kHz 输出开启则为真（返回值） |

### RTC_PCF8523

| Block | 功能 |
|---|---|
| new RTC_PCF8523 called rTC_PCF8523 | 创建 RTC_PCF8523 对象 |
| rTC_PCF8523 begin | 初始化设备；开头运行一次（返回值） |
| rTC_PCF8523 begin | 初始化设备；开头运行一次 |
| rTC_PCF8523 adjust dt (…) | 设置时钟时间 |
| rTC_PCF8523 isrunning | 时钟在运行则为真（非 0）（返回值） |
| rTC_PCF8523 read sqw pin mode | 方波引脚模式（返回值） |
| rTC_PCF8523 write sqw pin mode mode (…) | 设置方波引脚 |
| rTC_PCF8523 lost power | 时钟断过电则为真（需重新设置）（返回值） |
| rTC_PCF8523 initialized | 时钟曾设置过则为真（返回值） |
| rTC_PCF8523 initialized | 时钟曾设置过则为真 |
| rTC_PCF8523 enable second timer | 开启每秒定时器 |
| rTC_PCF8523 disable second timer | 关闭每秒定时器 |
| rTC_PCF8523 enable countdown timer clk freq (…) num periods (…) low pulse width (…) | 开启倒计时定时器 |
| rTC_PCF8523 disable countdown timer | 关闭倒计时定时器 |
| rTC_PCF8523 deconfigure all timers | 关闭时钟的所有定时器 |
| rTC_PCF8523 calibrate mode (…) offset (…) | 校正时钟精度 |

### RTC_PCF8563

| Block | 功能 |
|---|---|
| new RTC_PCF8563 called rTC_PCF8563 | 创建 RTC_PCF8563 对象 |
| rTC_PCF8563 begin | 初始化设备；开头运行一次（返回值） |
| rTC_PCF8563 begin | 初始化设备；开头运行一次 |
| rTC_PCF8563 adjust dt (…) | 设置时钟时间 |
| rTC_PCF8563 isrunning | 时钟在运行则为真（非 0）（返回值） |
| rTC_PCF8563 read sqw pin mode | 方波引脚模式（返回值） |
| rTC_PCF8563 write sqw pin mode mode (…) | 设置方波引脚 |
| rTC_PCF8563 lost power | 时钟断过电则为真（需重新设置）（返回值） |

## Servo

### Servo

| Block | 功能 |
|---|---|
| new Servo called servo | 创建 Servo 对象 |
| servo attach pin (…) min (…) max (…) | 把舵机连接到引脚（返回值） |
| servo attach pin (…) min (…) max (…) | 把舵机连接到引脚 |
| servo detach | 从引脚断开舵机 |
| servo write value (…) | 写入或发送数值 |
| servo read | 读取数据（返回值） |
| servo attached | 已连接到引脚则为真（返回值） |
| servo attached | 已连接到引脚则为真 |
| servo write microseconds value (…) | 按脉宽控制舵机 |
| servo read microseconds | 当前舵机脉宽（返回值） |

## Stepper

### Stepper

| Block | 功能 |
|---|---|
| new Stepper called stepper number of steps (…) motor pin 1 (…) motor pin 2 (…) | 用填写的引脚或设置创建 Stepper 对象 |
| new Stepper called stepper number of steps (…) motor pin 1 (…) motor pin 2 (…) motor pin 3 (…) motor pin 4 (…) | 用填写的引脚或设置创建 Stepper 对象 |
| new Stepper called stepper number of steps (…) motor pin 1 (…) motor pin 2 (…) motor pin 3 (…) motor pin 4 (…) motor pin 5 (…) | 用填写的引脚或设置创建 Stepper 对象 |
| stepper step number of steps (…) | 转动指定步数（负数为反转） |
| stepper set speed what speed (…) | 设置速度 |
| stepper version | 库版本（返回值） |

## TM1637

### TM1637Display

| Block | 功能 |
|---|---|
| new TM1637Display called tm1637Display pin clk (…) pinDIO (…) | 用填写的引脚或设置创建 TM1637Display 对象 |
| tm1637Display set brightness brightness (…) on (…) | 设置亮度 |
| tm1637Display clear | 清空显示 |
| tm1637Display show number dec num (…) leading zero (…) | 显示十进制数 |
| tm1637Display show number dec ex num (…) dots (…) | 显示带小数点或冒号的数字 |
| tm1637Display show number hex ex num (…) dots (…) | 显示十六进制数 |
| tm1637Display encode digit digit (…) | 单个数字的段码（返回值） |

## PubSubClient

### PubSubClient

| Block | 功能 |
|---|---|
| new PubSubClient called pubSubClient | 创建 PubSubClient 对象 |
| new PubSubClient called pubSubClient client (…) | 用填写的引脚或设置创建 PubSubClient 对象 |
| new PubSubClient called pubSubClient (…) (…) client (…) | 用填写的引脚或设置创建 PubSubClient 对象 |
| pubSubClient connect id (…) user (…) pass (…) | 连接 MQTT 服务器（返回值） |
| pubSubClient connect id (…) user (…) pass (…) | 连接 MQTT 服务器 |
| pubSubClient disconnect | 断开连接 |
| pubSubClient publish topic (…) payload (…) retained (…) | 发送 MQTT 消息（返回值） |
| pubSubClient publish topic (…) payload (…) retained (…) | 发送 MQTT 消息 |
| pubSubClient publish P topic (…) payload (…) retained (…) | 从程序存储器发送 MQTT 消息（返回值） |
| pubSubClient publish P topic (…) payload (…) retained (…) | 从程序存储器发送 MQTT 消息 |
| pubSubClient begin publish topic (…) plength (…) retained (…) | 开始发送长 MQTT 消息（返回值） |
| pubSubClient begin publish topic (…) plength (…) retained (…) | 开始发送长 MQTT 消息 |
| pubSubClient end publish | 完成长消息发送（返回值） |
| pubSubClient subscribe topic (…) qos (…) | 订阅 MQTT 主题（返回值） |
| pubSubClient subscribe topic (…) qos (…) | 订阅 MQTT 主题 |
| pubSubClient unsubscribe topic (…) | 取消订阅主题（返回值） |
| pubSubClient unsubscribe topic (…) | 取消订阅主题 |
| pubSubClient loop | 保持 MQTT 连接；在 repeat forever 中持续调用（返回值） |
| pubSubClient loop | 保持 MQTT 连接；在 repeat forever 中持续调用 |
| pubSubClient connected | 仍在连接则为真（返回值） |
| pubSubClient connected | 仍在连接则为真 |
| pubSubClient set server domain (…) port (…) | MQTT 服务器地址和端口 |
| pubSubClient set client client (…) | 设置 MQTT 使用的网络连接 |
| pubSubClient set stream stream (…) | 接收消息内容的目标流 |
| pubSubClient set keep alive keep alive (…) | MQTT 心跳间隔 |
| pubSubClient set buffer size size (…) | MQTT 消息缓冲区大小（返回值） |
| pubSubClient set buffer size size (…) | MQTT 消息缓冲区大小 |
| pubSubClient set socket timeout timeout (…) | 网络超时时间 |

## MFRC522

### MFRC522

| Block | 功能 |
|---|---|
| new MFRC522 called mfrc522 | 创建 MFRC522 对象 |
| new MFRC522 called mfrc522 reset power down pin (…) | 用填写的引脚或设置创建 MFRC522 对象 |
| new MFRC522 called mfrc522 chip select pin (…) reset power down pin (…) | 用填写的引脚或设置创建 MFRC522 对象 |
| mfrc522 PCD Write register reg (…) value (…) | 写读卡器寄存器（进阶） |
| mfrc522 PCD Read register reg (…) | 读读卡器寄存器（进阶）（返回值） |
| mfrc522 PCD Set register bit mask reg (…) mask (…) | 置位读卡器寄存器的位（进阶） |
| mfrc522 PCD Clear register bit mask reg (…) mask (…) | 清除读卡器寄存器的位（进阶） |
| mfrc522 PCD Init chip select pin (…) reset power down pin (…) | 初始化读卡器；开头运行一次 |
| mfrc522 PCD Reset | 复位读卡器 |
| mfrc522 PCD Antenna on | 打开读卡器天线 |
| mfrc522 PCD Antenna off | 关闭读卡器天线 |
| mfrc522 PCD Get antenna gain | 读取天线增益（返回值） |
| mfrc522 PCD Set antenna gain mask (…) | 设置天线增益 |
| mfrc522 PCD Perform self test | 读卡器自检；通过则为真（返回值） |
| mfrc522 PCD Soft power down | 让读卡器休眠 |
| mfrc522 PCD Soft power up | 唤醒读卡器 |
| mfrc522 PICC Select uid (…) valid bits (…) | 选择要通信的卡（返回值） |
| mfrc522 PICC Halt a | 读完后让卡休眠（返回值） |
| mfrc522 PCD Authenticate command (…) block addr (…) key (…) uid (…) | 用密钥登录卡的扇区（返回值） |
| mfrc522 PCD Stop crypto1 | 结束登录后的加密会话 |
| mfrc522 MIFARE Increment block addr (…) delta (…) | 给卡数据块中的存值做加法（返回值） |
| mfrc522 MIFARE Set value block addr (…) value (…) | 向卡数据块写入数值（返回值） |
| mfrc522 Get status code name code (…) | 状态码的文字名称 |
| mfrc522 PICC Get type sak (…) | 卡类型（编号）（返回值） |
| mfrc522 PICC Get type name type (…) | 卡类型名称 |
| mfrc522 PCD Dump version to serial | 把读卡器芯片版本打印到 Serial |
| mfrc522 PICC Dump to serial uid (…) | 打印卡的信息和内容 |
| mfrc522 PICC Dump details to serial uid (…) | 把卡信息打印到 Serial |
| mfrc522 PICC Dump mifare classic to serial uid (…) picc type (…) key (…) | 打印 MIFARE Classic 全部内容 |
| mfrc522 PICC Dump mifare classic sector to serial uid (…) key (…) sector (…) | 打印 MIFARE Classic 的一个扇区 |
| mfrc522 PICC Dump mifare ultralight to serial | 打印 MIFARE Ultralight 的内容 |
| mfrc522 MIFARE Open uid backdoor log errors (…) | 打开复制卡的特殊访问以修改 UID（进阶，可能损坏卡）（返回值） |
| mfrc522 MIFARE Open uid backdoor log errors (…) | 打开复制卡的特殊访问以修改 UID（进阶，可能损坏卡） |
| mfrc522 MIFARE Unbrick uid sector log errors (…) | 修复复制卡损坏的 UID 扇区（进阶）（返回值） |
| mfrc522 MIFARE Unbrick uid sector log errors (…) | 修复复制卡损坏的 UID 扇区（进阶） |
| mfrc522 PICC Is new card present | 有新卡靠近则为真（返回值） |
| mfrc522 PICC Read card serial | 读取卡的 UID；成功则为真（返回值） |

### MFRC522Extended

| Block | 功能 |
|---|---|
| new MFRC522Extended called mfrc522Extended | 创建 MFRC522Extended 对象 |
| new MFRC522Extended called mfrc522Extended rst (…) | 用填写的引脚或设置创建 MFRC522Extended 对象 |
| new MFRC522Extended called mfrc522Extended ss (…) rst (…) | 用填写的引脚或设置创建 MFRC522Extended 对象 |
| mfrc522Extended PCD Write register reg (…) value (…) | 写读卡器寄存器（进阶） |
| mfrc522Extended PCD Read register reg (…) | 读读卡器寄存器（进阶）（返回值） |
| mfrc522Extended PCD Set register bit mask reg (…) mask (…) | 置位读卡器寄存器的位（进阶） |
| mfrc522Extended PCD Clear register bit mask reg (…) mask (…) | 清除读卡器寄存器的位（进阶） |
| mfrc522Extended PCD Init chip select pin (…) reset power down pin (…) | 初始化读卡器；开头运行一次 |
| mfrc522Extended PCD Reset | 复位读卡器 |
| mfrc522Extended PCD Antenna on | 打开读卡器天线 |
| mfrc522Extended PCD Antenna off | 关闭读卡器天线 |
| mfrc522Extended PCD Get antenna gain | 读取天线增益（返回值） |
| mfrc522Extended PCD Set antenna gain mask (…) | 设置天线增益 |
| mfrc522Extended PCD Perform self test | 读卡器自检；通过则为真（返回值） |
| mfrc522Extended PCD Soft power down | 让读卡器休眠 |
| mfrc522Extended PCD Soft power up | 唤醒读卡器 |
| mfrc522Extended PICC Select uid (…) valid bits (…) | 选择要通信的卡（返回值） |
| mfrc522Extended PICC Halt a | 读完后让卡休眠（返回值） |
| mfrc522Extended PICC PPS send bit rate (…) receive bit rate (…) | 与卡协商通信速度（返回值） |
| mfrc522Extended TCL Transceive send (…) back (…) | 收发 ISO 14443-4 数据（返回值） |
| mfrc522Extended TCL TransceiveRBlock tag (…) ack (…) | 发送 ISO 14443-4 确认块（返回值） |
| mfrc522Extended TCL Deselect tag (…) | 释放 ISO 14443-4 卡（返回值） |
| mfrc522Extended PCD Authenticate command (…) block addr (…) key (…) uid (…) | 用密钥登录卡的扇区（返回值） |
| mfrc522Extended PCD Stop crypto1 | 结束登录后的加密会话 |
| mfrc522Extended MIFARE Increment block addr (…) delta (…) | 给卡数据块中的存值做加法（返回值） |
| mfrc522Extended MIFARE Set value block addr (…) value (…) | 向卡数据块写入数值（返回值） |
| mfrc522Extended Get status code name code (…) | 状态码的文字名称 |
| mfrc522Extended PICC Get type tag (…) | 卡类型（编号）（返回值） |
| mfrc522Extended PICC Get type name type (…) | 卡类型名称 |
| mfrc522Extended PCD Dump version to serial | 把读卡器芯片版本打印到 Serial |
| mfrc522Extended PICC Dump to serial tag (…) | 打印卡的信息和内容 |
| mfrc522Extended PICC Dump details to serial tag (…) | 把卡信息打印到 Serial |
| mfrc522Extended PICC Dump mifare classic to serial uid (…) picc type (…) key (…) | 打印 MIFARE Classic 全部内容 |
| mfrc522Extended PICC Dump mifare classic sector to serial uid (…) key (…) sector (…) | 打印 MIFARE Classic 的一个扇区 |
| mfrc522Extended PICC Dump mifare ultralight to serial | 打印 MIFARE Ultralight 的内容 |
| mfrc522Extended PICC DumpISO14443 4 tag (…) | 打印 ISO 14443-4 卡信息 |
| mfrc522Extended MIFARE Open uid backdoor log errors (…) | 打开复制卡的特殊访问以修改 UID（进阶，可能损坏卡）（返回值） |
| mfrc522Extended MIFARE Open uid backdoor log errors (…) | 打开复制卡的特殊访问以修改 UID（进阶，可能损坏卡） |
| mfrc522Extended MIFARE Unbrick uid sector log errors (…) | 修复复制卡损坏的 UID 扇区（进阶）（返回值） |
| mfrc522Extended MIFARE Unbrick uid sector log errors (…) | 修复复制卡损坏的 UID 扇区（进阶） |
| mfrc522Extended PICC Is new card present | 有新卡靠近则为真（返回值） |
| mfrc522Extended PICC Read card serial | 读取卡的 UID；成功则为真（返回值） |
