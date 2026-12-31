# شرح مكعبات Arduino

(…) خانة إدخال و […] قائمة. مكعبات المكتبات في [BLOK-LIBRARY.md](BLOK-LIBRARY.md).

## Start: برنامجك الأول

1. اختر لوحة في الأعلى.
2. اسحب "when Arduino starts" أو "repeat forever".
3. ركّب المكعبات تحته.
4. اضغط Check، أو Simulator للتجربة دون لوحة.
5. اضغط Upload to board.

## Events: الأحداث

| Block | الوظيفة |
|---|---|
| when Arduino starts | يعمل مرة عند التشغيل |
| repeat forever | يتكرر دائماً |
| every (…) [seconds / milliseconds / minutes] | يعمل كل فترة دون إيقاف غيره |
| when button on pin (…) is [pressed / released] | عند ضغط الزر أو تركه |
| when (…) becomes true | عندما يصبح الشرط صحيحاً |
| when serial message arrives | عند وصول سطر تسلسلي |
| serial message | آخر رسالة |
| when pin (…) [rises / falls / changes], right away | يقاطع فوراً عند تغير المنفذ |

## Control: التحكم

| Block | الوظيفة |
|---|---|
| wait (…) seconds | انتظار بالثواني |
| wait (…) milliseconds | انتظار بالملي ثانية |
| repeat (…) {…} | تكرار N مرة |
| forever {…} | تكرار دائم |
| count (…) from (…) to (…) by (…) {…} | العد من A إلى B |
| if (…) then {…} | ينفذ إذا صح الشرط |
| if (…) then {…} else {…} | تنفيذ أحد الفرعين |
| wait until (…) | انتظار حتى يصح |
| repeat until (…) {…} | تكرار حتى يصح |
| while (…) {…} | تكرار ما دام صحيحاً |
| leave this loop | الخروج من الحلقة |
| stop the program | إيقاف البرنامج |
| restart the board | إعادة تشغيل اللوحة |

## Pins: المنافذ

| Block | الوظيفة |
|---|---|
| set pin (…) to [HIGH / LOW] | ضبط المنفذ HIGH أو LOW |
| flip pin (…) | عكس حالته |
| set PWM pin (…) to (…) | قدرة من 0 إلى 255 |
| pin (…) is HIGH? | صحيح إذا كان HIGH |
| analog pin (…) | قراءة تناظرية 0-1023 |
| use pin (…) as [input with pull-up / input / output] | ضبط وضع المنفذ |
| length of [HIGH / LOW] pulse on pin (…) (µs) | طول النبضة بالميكروثانية |

## Lights: الأضواء

| Block | الوظيفة |
|---|---|
| turn LED on pin (…) [on / off] | تشغيل أو إطفاء LED |
| blink LED on pin (…) (…) times | وميض N مرة |
| set LED on pin (…) to (…) % brightness | السطوع 0-100% |
| fade LED on pin (…) from (…) to (…) % in (…) seconds | تغيير السطوع تدريجياً |
| set RGB LED (…) (…) (…) to (…) | لون LED ثلاثي |
| NeoPixel strip on pin (…) with (…) lights | منفذ الشريط وعدد أضوائه |
| set light (…) to (…) | لون ضوء واحد (يبدأ من 1) |
| set all lights to (…) | لون كل الأضواء |
| show a rainbow, shifted by (…) | عرض قوس قزح |
| set strip brightness to (…) % | سطوع الشريط |
| turn all lights off | إطفاء الكل |
| (…) | اختيار لون |
| red (…) green (…) blue (…) | لون من الأحمر والأخضر والأزرق |
| rainbow colour (…) | لون قوس قزح رقم N |

## Displays: الشاشات

| Block | الوظيفة |
|---|---|
| LCD [16x2 / 20x4] at address [0x27 / 0x3F] | لشاشة 20x4 أو العنوان 0x3F |
| LCD show (…) at column (…) row (…) | كتابة نص في موضع |
| LCD clear | مسح LCD |
| turn LCD light [on / off] | الإضاءة الخلفية |
| OLED at address [0x3C / 0x3D] | لشاشة OLED بعنوان 0x3D |
| OLED write (…) at x (…) y (…) size [small / medium / large] | كتابة نص (يظهر بعد التحديث) |
| OLED draw [box / filled box / circle / line] at x (…) y (…) width (…) height (…) | رسم شكل |
| OLED update the screen | تحديث الشاشة |
| OLED clear | مسح الرسم |
| 4-digit display CLK (…) DIO (…) | منفذا CLK و DIO |
| show number (…) | عرض رقم |
| show time (…) : (…) | عرض الوقت |
| clear 4-digit display | مسح الشاشة الرباعية |
| 8×8 matrix DIN (…) CS (…) CLK (…) | منافذ المصفوفة |
| 8×8 matrix show (…) | عرض الرسمة |
| 8×8 matrix turn dot (…) , (…) [on / off] | تشغيل أو إطفاء نقطة |
| 8×8 matrix clear | إطفاء كل النقاط |

## Motors: المحركات

| Block | الوظيفة |
|---|---|
| set servo on pin (…) to (…) ° | تدوير السيرفو 0-180 |
| turn servo on pin (…) to (…) ° in (…) seconds | تدوير ببطء |
| angle of servo on pin (…) | الزاوية الحالية |
| wheels, left: EN (…) IN1 (…) IN2 (…) right: EN (…) IN1 (…) IN2 (…) | منافذ L298N |
| drive [forward ↑ / backward ↓ / left ← / right →] at (…) % speed | قيادة بسرعة محددة |
| run [left / right] wheel at (…) % | تشغيل عجلة واحدة |
| stop driving | إيقاف العجلتين |
| stepper on pins (…) (…) (…) (…) | منافذ محرك الخطوة |
| turn stepper (…) [degrees / steps] | تدوير بالدرجات أو الخطوات |
| turn relay on pin (…) [on / off] | تشغيل المرحل |

## Sound: الصوت

| Block | الوظيفة |
|---|---|
| play [C4 / D4 / E4 / F4 / G4 / A4 / B4 / C5 / D5 / E5 / F5 / G5 / A5 / B5 / C6] for (…) seconds on pin (…) | عزف نغمة |
| play (…) Hz for (…) seconds on pin (…) | عزف تردد |
| start sound (…) Hz on pin (…) | بدء صوت مستمر |
| stop sound on pin (…) | إيقاف الصوت |
| play sound effect [success / error / alarm / coin / start up] on pin (…) | مؤثر صوتي |

## Sensors: الحساسات

| Block | الوظيفة |
|---|---|
| button on pin (…) pressed? | صحيح عند ضغط الزر |
| distance in cm, trig (…) echo (…) | المسافة بالسنتيمتر |
| [temperature °C / humidity %] from [DHT11 / DHT22] pin (…) | الحرارة أو الرطوبة |
| [light / soil moisture / gas / sound / water / potentiometer / flame] level on pin (…) (%) | قيمة تناظرية 0-100 |
| motion seen on pin (…)? | صحيح عند الحركة |
| joystick [left/right / up/down] on pin (…) | موضع العصا -100 إلى 100 |
| temperature °C from LM35 on pin (…) | حرارة LM35 |
| temperature °C from DS18B20 on pin (…) | حرارة DS18B20 (مع مقاومة 4.7k) |
| new IR remote button on pin (…)? | صحيح عند ضغط الريموت |
| IR button number | رقم الزر |
| RFID card held up? | صحيح عند تقريب البطاقة |
| RFID card number | رقم البطاقة |
| key pressed on 4×4 keypad | المفتاح المضغوط |
| tilt angle [X / Y / Z] from MPU6050 | زاوية الميل |
| [air pressure hPa / temperature °C / altitude m] from BMP280 | الضغط أو الحرارة أو الارتفاع |
| weight from HX711 DT (…) SCK (…) factor (…) | الوزن |
| touch on pin (…)? | صحيح عند اللمس |

## Operators: العمليات

| Block | الوظيفة |
|---|---|
| (…) + (…) | جمع |
| (…) − (…) | طرح |
| (…) × (…) | ضرب |
| (…) ÷ (…) | قسمة |
| pick random (…) to (…) | رقم عشوائي |
| (…) < (…) | أصغر من |
| (…) = (…) | يساوي |
| (…) > (…) | أكبر من |
| (…) is between (…) and (…) | بين قيمتين |
| (…) and (…) | كلاهما صحيح |
| (…) or (…) | أحدهما صحيح |
| not (…) | نفي |
| map (…) : (…) – (…) to (…) – (…) | تغيير المقياس |
| keep (…) between (…) and (…) | حصر القيمة |
| (…) mod (…) | باقي القسمة |
| round (…) | تقريب |
| [smaller / larger] of (…) and (…) | الأصغر أو الأكبر |
| [abs / square root / floor / ceiling / sin / cos / tan / ln / log / e ^] of (…) | دوال رياضية |
| join (…) (…) | دمج نصين |
| text (…) is (…) ? | النصان متطابقان |
| (…) contains (…) ? | يحتوي على |
| letter (…) of (…) | الحرف رقم N |
| length of (…) | طول النص |
| number in text (…) | استخراج رقم |
| (…) with (…) decimals | تحديد المنازل العشرية |

## Variables: المتغيرات

| Block | الوظيفة |
|---|---|
| (…) | قيمة المتغير |
| set (…) to (…) | تعيين قيمة |
| change (…) by (…) | زيادة أو نقصان |
| (…) | قيمة المتغير النصي |
| set text (…) to (…) | تعيين نص |

## Lists: القوائم

| Block | الوظيفة |
|---|---|
| add (…) to (…) | إضافة للنهاية |
| delete all of (…) | حذف الكل |
| replace item (…) of (…) with (…) | استبدال العنصر N |
| item (…) of (…) | العنصر N |
| length of (…) | عدد العناصر |
| average of (…) | المتوسط |
| (…) contains (…) ? | صحيح إذا احتوت القيمة |

## My Blocks: مكعباتي

| Block | الوظيفة |
|---|---|
| define my block | إنشاء مكعب أوامر |
| define my reporter … answer with | إنشاء مكعب يعيد قيمة |
| my block (call) | تشغيل المكعب |
| my reporter (call) | استخدام نتيجته |
| if … return | خروج مبكر |

## Serial: الاتصال التسلسلي

| Block | الوظيفة |
|---|---|
| print (…) | إرسال سطر |
| print (…) on the same line | إرسال دون سطر جديد |
| plot (…) = (…) | إرسال بيانات للرسم |
| serial message waiting? | صحيح إذا وجدت رسالة |
| read serial message | قراءة الرسالة |
| use serial speed [9600 / 19200 / 38400 / 57600 / 115200] | تغيير السرعة |

## Wireless: اللاسلكي

| Block | الوظيفة |
|---|---|
| Bluetooth RX (…) TX (…) speed [9600 / 38400 / 115200] | إعداد البلوتوث |
| Bluetooth send (…) | إرسال |
| Bluetooth message waiting? | صحيح عند وصول رسالة |
| read Bluetooth message | قراءة الرسالة |
| connect to Wi-Fi (…) password (…) | الاتصال بالشبكة |
| Wi-Fi connected? | صحيح إذا اتصلت |
| IP address | عنوان IP |
| text from web address (…) | جلب نص من الويب |
| value (…) in JSON (…) | قيمة من JSON |
| connect to MQTT server (…) as (…) | الاتصال بخادم MQTT |
| MQTT send (…) to topic (…) | إرسال إلى موضوع |
| MQTT listen to topic (…) | الاشتراك في موضوع |
| when MQTT message arrives | عند وصول رسالة |
| MQTT [message / topic] | آخر رسالة أو موضوع |

## Dashboard: لوحة التحكم

| Block | الوظيفة |
|---|---|
| dashboard title (…) background (…) | العنوان والخلفية |
| dashboard online: Wi-Fi (…) password (…) server (…) id (…) secret (…) PIN (…) | إتاحتها عبر الإنترنت |
| dashboard [number / gauge / lamp] (…) shows (…) (…) | عرض قيمة |
| dashboard variable (…) is (…) (…) | ربطها بمتغير |
| dashboard [switch / button / slider] (…) (…) | قراءة أدوات التحكم |

## Time & memory: الوقت والذاكرة

| Block | الوظيفة |
|---|---|
| timer (seconds) | ثواني المؤقت |
| reset timer | تصفير المؤقت |
| milliseconds since start | الملي ثانية منذ التشغيل |
| clock [hour / minute / second / day / month / year / day of the week (0 = Sunday)] | قيم الساعة |
| clock as text [14:05 / 14:05:09 / 31/12/2026] | الوقت كنص |
| set clock to (…) : (…) | ضبط الساعة |
| remember (…) in slot (…) | حفظ رقم دائم |
| number in slot (…) | قراءة الرقم المحفوظ |

## C++ code: شيفرة C++

| Block | الوظيفة |
|---|---|
| C++ (…) | إدراج سطر C++ |
| C++ number (…) | تعبير رقمي |
| C++ text (…) | تعبير نصي |
| C++ at the top (…) | شيفرة في أعلى الملف |
| note: (…) | ملاحظة لا تنفذ شيئاً |

