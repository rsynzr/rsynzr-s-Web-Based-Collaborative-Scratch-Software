# Arduino 积木教程

(…) 是填写位置，[…] 是菜单。扩展库积木见 [BLOK-LIBRARY.md](BLOK-LIBRARY.md)。

## Start：你的第一个程序

1. 在顶部选择开发板。
2. 拖出 "when Arduino starts" 或 "repeat forever"。
3. 把积木接在它下面。
4. 点击 Check；没有开发板可用 Simulator 试运行。
5. 点击 Upload to board。

## Events：事件：程序何时运行

所有程序都从这里的帽子积木开始。

| Block | 功能 |
|---|---|
| when Arduino starts | 程序起点，上电或复位后运行一次，适合放初始设置 |
| repeat forever | 开发板通电期间一直重复 |
| every (…) [seconds / milliseconds / minutes] | 按间隔运行，不阻塞其他积木组；需要同时做几件事时用它代替等待 |
| when button on pin (…) is [pressed / released] | 按下或松开按钮时运行；按钮接在引脚和 GND 之间，无需电阻 |
| when (…) becomes true | 条件每次由假变真时运行一次 |
| when serial message arrives | 串口标签页发来一行文字时运行 |
| serial message | 最近收到的串口消息 |
| when pin (…) [rises / falls / changes], right away | 引脚变化时立即打断程序；内容要短，不能用等待 |

## Control：控制：顺序与判断

试试用“repeat forever”让 LED 闪烁。

| Block | 功能 |
|---|---|
| wait (…) seconds | 暂停（秒） |
| wait (…) milliseconds | 暂停（毫秒，1000 = 1 秒） |
| repeat (…) {…} | 重复 N 次 |
| forever {…} | 无限重复，之后的积木不会运行 |
| count (…) from (…) to (…) by (…) {…} | 按步长从 A 数到 B，数值存入变量 |
| if (…) then {…} | 条件为真才执行 |
| if (…) then {…} else {…} | 为真执行上半部分，否则执行 else |
| wait until (…) | 等待直到条件为真 |
| repeat until (…) {…} | 重复直到条件为真 |
| while (…) {…} | 条件为真时重复 |
| leave this loop | 跳出最近的循环（不在循环中则跳出积木组） |
| stop the program | 停止程序直到复位 |
| restart the board | 重启开发板 |

## Pins：引脚读写

用于没有专用积木的元件。

| Block | 功能 |
|---|---|
| set pin (…) to [HIGH / LOW] | 将引脚设为高电平或低电平 |
| flip pin (…) | 翻转引脚状态 |
| set PWM pin (…) to (…) | 设置输出强度 0 到 255 |
| pin (…) is HIGH? | 引脚为高电平时为真 |
| analog pin (…) | 读取模拟值 0 到 1023 |
| use pin (…) as [input with pull-up / input / output] | 手动设置引脚模式，通常不需要 |
| length of [HIGH / LOW] pulse on pin (…) (µs) | 测量脉冲长度（微秒） |

## Lights：灯：LED 与 NeoPixel

使用灯带时先放“NeoPixel strip on pin”。

| Block | 功能 |
|---|---|
| turn LED on pin (…) [on / off] | 打开或关闭 LED |
| blink LED on pin (…) (…) times | 让 LED 闪烁 N 次 |
| set LED on pin (…) to (…) % brightness | 设置亮度 0-100%（需 PWM 引脚） |
| fade LED on pin (…) from (…) to (…) % in (…) seconds | 在 N 秒内渐变亮度 |
| set RGB LED (…) (…) (…) to (…) | 设置共阴 RGB LED 颜色（长脚接 GND） |
| NeoPixel strip on pin (…) with (…) lights | 设置灯带引脚和灯数，一次即可 |
| set light (…) to (…) | 设置一颗灯，第一颗为 1 |
| set all lights to (…) | 设置所有灯 |
| show a rainbow, shifted by (…) | 显示彩虹，偏移 0-100 可旋转 |
| set strip brightness to (…) % | 设置整条亮度 |
| turn all lights off | 关闭所有灯 |
| (…) | 选择颜色 |
| red (…) green (…) blue (…) | 用红绿蓝 (0-255) 调色 |
| rainbow colour (…) | 第 N 个彩虹色 (0-100) |

## Displays：屏幕

LCD 和 OLED 使用 I2C (SDA, SCL)。OLED 最后要更新屏幕。

| Block | 功能 |
|---|---|
| LCD [16x2 / 20x4] at address [0x27 / 0x3F] | 仅 20x4 LCD 或地址 0x3F 需要 |
| LCD show (…) at column (…) row (…) | 在指定列和行显示文字（从 1 开始） |
| LCD clear | 清除 LCD |
| turn LCD light [on / off] | 开关背光 |
| OLED at address [0x3C / 0x3D] | 仅地址 0x3D 的 OLED 需要 |
| OLED write (…) at x (…) y (…) size [small / medium / large] | 写文字，更新后显示 |
| OLED draw [box / filled box / circle / line] at x (…) y (…) width (…) height (…) | 画图形，更新后显示 |
| OLED update the screen | 把内容显示到屏幕 |
| OLED clear | 清除 OLED 内容 |
| 4-digit display CLK (…) DIO (…) | 设置 CLK 和 DIO 引脚 |
| show number (…) | 显示数字 |
| show time (…) : (…) | 显示时和分 |
| clear 4-digit display | 清除四位数码管 |
| 8×8 matrix DIN (…) CS (…) CLK (…) | 设置点阵引脚 |
| 8×8 matrix show (…) | 显示在 8x8 格中画的图案 |
| 8×8 matrix turn dot (…) , (…) [on / off] | 开关一个点（列、行 1-8） |
| 8×8 matrix clear | 关闭所有点 |

## Motors：电机与继电器

大电机需要独立电源，并与开发板共地。

| Block | 功能 |
|---|---|
| set servo on pin (…) to (…) ° | 舵机转到 0-180 度 |
| turn servo on pin (…) to (…) ° in (…) seconds | 舵机缓慢转到目标角度 |
| angle of servo on pin (…) | 舵机当前角度 |
| wheels, left: EN (…) IN1 (…) IN2 (…) right: EN (…) IN1 (…) IN2 (…) | 设置 L298N 驱动引脚（与默认不同时） |
| drive [forward ↑ / backward ↓ / left ← / right →] at (…) % speed | 按 0-100% 速度行驶或转向 |
| run [left / right] wheel at (…) % | 单轮运行，负数为后退 |
| stop driving | 停止两个轮子 |
| stepper on pins (…) (…) (…) (…) | 设置步进电机的 4 个引脚 |
| turn stepper (…) [degrees / steps] | 按角度或步数转动，负数反向 |
| turn relay on pin (…) [on / off] | 开关继电器 |

## Sound：蜂鸣器

蜂鸣器接引脚和 GND。

| Block | 功能 |
|---|---|
| play [C4 / D4 / E4 / F4 / G4 / A4 / B4 / C5 / D5 / E5 / F5 / G5 / A5 / B5 / C6] for (…) seconds on pin (…) | 播放音符若干秒 |
| play (…) Hz for (…) seconds on pin (…) | 播放指定频率若干秒 |
| start sound (…) Hz on pin (…) | 开始持续发声 |
| stop sound on pin (…) | 停止发声 |
| play sound effect [success / error / alarm / coin / start up] on pin (…) | 播放内置音效 |

## Sensors：传感器

圆形或六边形积木放进其他积木的空位。

| Block | 功能 |
|---|---|
| button on pin (…) pressed? | 按钮按下时为真 |
| distance in cm, trig (…) echo (…) | 超声波距离（厘米），400 表示无物体 |
| [temperature °C / humidity %] from [DHT11 / DHT22] pin (…) | DHT11/DHT22 的温度或湿度 |
| [light / soil moisture / gas / sound / water / potentiometer / flame] level on pin (…) (%) | 模拟传感器读数 0-100 |
| motion seen on pin (…)? | 人体传感器检测到运动时为真 |
| joystick [left/right / up/down] on pin (…) | 摇杆位置 -100 到 100 |
| temperature °C from LM35 on pin (…) | LM35 温度 |
| temperature °C from DS18B20 on pin (…) | DS18B20 温度（数据与 5V 间接 4.7k 电阻） |
| new IR remote button on pin (…)? | 收到新的红外按键时为真 |
| IR button number | 最后的遥控按键编号 |
| RFID card held up? | RFID 卡靠近时为真 |
| RFID card number | 最后读到的卡号 |
| key pressed on 4×4 keypad | 按下的键，无则为空 |
| tilt angle [X / Y / Z] from MPU6050 | MPU6050 倾角，启动时保持静止 |
| [air pressure hPa / temperature °C / altitude m] from BMP280 | BMP280 气压、温度或海拔 |
| weight from HX711 DT (…) SCK (…) factor (…) | HX711 重量，用已知重物校准系数 |
| touch on pin (…)? | 被触摸时为真 |

## Operators：运算

用于其他积木内部。

| Block | 功能 |
|---|---|
| (…) + (…) | 加 |
| (…) − (…) | 减 |
| (…) × (…) | 乘 |
| (…) ÷ (…) | 除 |
| pick random (…) to (…) | A 到 B 的随机数 |
| (…) < (…) | A 小于 B |
| (…) = (…) | A 等于 B |
| (…) > (…) | A 大于 B |
| (…) is between (…) and (…) | N 在 A 与 B 之间 |
| (…) and (…) | 两者都为真 |
| (…) or (…) | 任一为真 |
| not (…) | 取反 |
| map (…) : (…) – (…) to (…) – (…) | 按比例换算数值 |
| keep (…) between (…) and (…) | 把数值限制在范围内 |
| (…) mod (…) | 取余数 |
| round (…) | 四舍五入 |
| [smaller / larger] of (…) and (…) | 较小或较大值 |
| [abs / square root / floor / ceiling / sin / cos / tan / ln / log / e ^] of (…) | 数学函数 |
| join (…) (…) | 连接两段文字 |
| text (…) is (…) ? | 两段文字相同 |
| (…) contains (…) ? | A 包含 B |
| letter (…) of (…) | 第 N 个字符 |
| length of (…) | 文字长度 |
| number in text (…) | 从文字中提取数字 |
| (…) with (…) decimals | 按 D 位小数转成文字 |

## Variables：变量

先用本分类的按钮创建变量。

| Block | 功能 |
|---|---|
| (…) | 数字变量的值 |
| set (…) to (…) | 给变量赋值 |
| change (…) by (…) | 增加（负数为减少） |
| (…) | 文字变量的值 |
| set text (…) to (…) | 设置文字变量 |

## Lists：列表

先用按钮创建列表。

| Block | 功能 |
|---|---|
| add (…) to (…) | 添加到末尾 |
| delete all of (…) | 清空列表 |
| replace item (…) of (…) with (…) | 替换第 N 项 |
| item (…) of (…) | 第 N 项 |
| length of (…) | 项目数量 |
| average of (…) | 平均值 |
| (…) contains (…) ? | 列表包含该值时为真 |

## My Blocks：自定义积木

把常用指令组合成一个积木。

| Block | 功能 |
|---|---|
| define my block | 创建指令积木，齿轮图标添加输入 |
| define my reporter … answer with | 创建返回值的积木 |
| my block (call) | 运行自定义积木 |
| my reporter (call) | 使用返回值 |
| if … return | 条件为真时提前退出 |

## Serial：串口通信

打开 Serial 标签页查看结果。

| Block | 功能 |
|---|---|
| print (…) | 发送一行到串口 |
| print (…) on the same line | 发送但不换行 |
| plot (…) = (…) | 发送带名称的数据用于绘图 |
| serial message waiting? | 有消息等待时为真 |
| read serial message | 读取消息 |
| use serial speed [9600 / 19200 / 38400 / 57600 / 115200] | 修改串口速率 |

## Wireless：无线通信

Wi-Fi 和 MQTT 需要带 Wi-Fi 的开发板。

| Block | 功能 |
|---|---|
| Bluetooth RX (…) TX (…) speed [9600 / 38400 / 115200] | 设置蓝牙模块引脚和速率 |
| Bluetooth send (…) | 通过蓝牙发送文字 |
| Bluetooth message waiting? | 收到蓝牙消息时为真 |
| read Bluetooth message | 读取蓝牙消息 |
| connect to Wi-Fi (…) password (…) | 连接 Wi-Fi |
| Wi-Fi connected? | Wi-Fi 已连接时为真 |
| IP address | 开发板 IP 地址 |
| text from web address (…) | 读取网址内容 |
| value (…) in JSON (…) | 按键名取 JSON 值 |
| connect to MQTT server (…) as (…) | 连接 MQTT 服务器 |
| MQTT send (…) to topic (…) | 向主题发送消息 |
| MQTT listen to topic (…) | 订阅主题 |
| when MQTT message arrives | 收到 MQTT 消息时运行 |
| MQTT [message / topic] | 最后的消息或主题 |

## Dashboard：控制面板

在 Dashboard 标签页布局。

| Block | 功能 |
|---|---|
| dashboard title (…) background (…) | 设置标题和背景 |
| dashboard online: Wi-Fi (…) password (…) server (…) id (…) secret (…) PIN (…) | 让面板可在线访问 |
| dashboard [number / gauge / lamp] (…) shows (…) (…) | 以数字、仪表或灯显示值 |
| dashboard variable (…) is (…) (…) | 把控件绑定到变量 |
| dashboard [switch / button / slider] (…) (…) | 读取开关、按钮或滑块 |

## Time & memory：时间与存储

时钟积木需要 DS3231 模块。

| Block | 功能 |
|---|---|
| timer (seconds) | 距上次复位的秒数 |
| reset timer | 计时器归零 |
| milliseconds since start | 开机后的毫秒数 |
| clock [hour / minute / second / day / month / year / day of the week (0 = Sunday)] | 读取时钟的日期或时间项 |
| clock as text [14:05 / 14:05:09 / 31/12/2026] | 时间或日期文本 |
| set clock to (…) : (…) | 设置时钟 |
| remember (…) in slot (…) | 断电保存数字 |
| number in slot (…) | 读取保存的数字 |

## C++ code：C++ 代码

适合会一点 C++ 的人。

| Block | 功能 |
|---|---|
| C++ (…) | 插入一条 C++ 语句 |
| C++ number (…) | 返回数字的表达式 |
| C++ text (…) | 返回文字的表达式 |
| C++ at the top (…) | 放在程序顶部的代码 |
| note: (…) | 注释，不执行任何操作 |

