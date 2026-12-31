# شرح مكعبات المكتبات

مكعبات المكتبات المرفقة مع التطبيق، تُقرأ بقارئ المكتبات نفسه الذي يستخدمه المحرر. قد يختلف الإصدار على خادمك قليلًا.

## طريقة الاستخدام

1. اضغط **Libraries**، وابحث، ثم اضغط **Add**. تظهر المكعبات في آخر قائمة المكعبات.
2. ضع مكعب **new … called …** تحت **when Arduino starts**. الكائنات الجاهزة (مثل IrReceiver) لا تحتاج إليه.
3. شغّل مكعب التهيئة (**begin** أو **init**) مرة واحدة.
4. استخدم باقي المكعبات. المكعبات المستديرة تعطي قيمة، والسداسية تعطي صحيح أو خطأ.

المكعبات المعلّمة بكلمة "متقدم" مخصصة لمن قرأ توثيق المكتبة.

## Adafruit GFX Library

### Adafruit_GFX

| Block | الوظيفة |
|---|---|
| new Adafruit_GFX called gfx w (…) h (…) | ينشئ كائن Adafruit_GFX بالمنافذ أو الإعدادات التي تدخلها |
| gfx draw pixel x (…) y (…) color (…) | يرسم نقطة واحدة |
| gfx start write | يبدأ دفعة رسم |
| gfx write pixel x (…) y (…) color (…) | نقطة (ضمن دفعة رسم) |
| gfx write fill rect x (…) y (…) w (…) h (…) color (…) | مستطيل مملوء (ضمن دفعة رسم) |
| gfx write fastVLine x (…) y (…) h (…) color (…) | خط رأسي (ضمن دفعة رسم) |
| gfx write fastHLine x (…) y (…) w (…) color (…) | خط أفقي (ضمن دفعة رسم) |
| gfx write line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | خط (ضمن دفعة رسم) |
| gfx end write | ينهي دفعة الرسم |
| gfx clear display | يمسح الصورة من ذاكرة الشاشة |
| gfx display | يعرض المحتوى على الشاشة (في LCD: يشغّل إظهار النص) |
| gfx set rotation r (…) | يدوّر الشاشة (0-3) |
| gfx invert display i (…) | يعكس ألوان الشاشة |
| gfx draw fastVLine x (…) y (…) h (…) color (…) | يرسم خطًا رأسيًا |
| gfx draw fastHLine x (…) y (…) w (…) color (…) | يرسم خطًا أفقيًا |
| gfx fill rect x (…) y (…) w (…) h (…) color (…) | مستطيل مملوء |
| gfx fill screen color (…) | يلوّن الشاشة كلها |
| gfx draw line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | يرسم خطًا |
| gfx draw rect x (…) y (…) w (…) h (…) color (…) | يرسم مستطيلًا |
| gfx draw circle x0 (…) y0 (…) r (…) color (…) | يرسم دائرة |
| gfx draw circle helper x0 (…) y0 (…) r (…) cornername (…) color (…) | يرسم قوس ربع دائرة (مساعد) |
| gfx fill circle x0 (…) y0 (…) r (…) color (…) | دائرة مملوءة |
| gfx fill circle helper x0 (…) y0 (…) r (…) cornername (…) delta (…) color (…) | يملأ جزءًا من دائرة (مساعد) |
| gfx fill quarter circle x0 (…) y0 (…) r (…) corners (…) color (…) | ربع دائرة مملوء |
| gfx draw ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | يرسم قطعًا ناقصًا |
| gfx fill ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | قطع ناقص مملوء |
| gfx draw triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | يرسم مثلثًا |
| gfx fill triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | مثلث مملوء |
| gfx draw round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | يرسم مستطيلًا بزوايا مستديرة |
| gfx fill round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | مستطيل مستدير مملوء |
| gfx draw rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | يرسم مستطيلًا مائلًا |
| gfx fill rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | مستطيل مائل مملوء |
| gfx draw char x (…) y (…) c (…) color (…) bg (…) size (…) | يرسم حرفًا واحدًا |
| gfx set text size sx (…) sy (…) | حجم النص |
| gfx set font | يختار نوع الخط |
| gfx decodeUTF8 c (…) | يفك ترميز بايت من نص UTF-8 (يرجع قيمة) |
| gfx get text size x | تكبير النص أفقيًا (يرجع قيمة) |
| gfx get text size y | تكبير النص رأسيًا (يرجع قيمة) |
| gfx set cursor x (…) y (…) | ينقل موضع الكتابة (العمود/x، السطر/y) |
| gfx set cursor x x (…) | موضع الكتابة الأفقي |
| gfx set cursor y y (…) | موضع الكتابة الرأسي |

### Adafruit_GFX_Button

| Block | الوظيفة |
|---|---|
| new Adafruit_GFX_Button called gFX_Button | ينشئ كائن Adafruit_GFX_Button |
| gFX_Button draw button inverted (…) | يرسم الزر على الشاشة |
| gFX_Button contains x (…) y (…) | صحيح إذا كانت النقطة (x,y) داخل الزر (يرجع قيمة) |
| gFX_Button contains x (…) y (…) | صحيح إذا كانت النقطة (x,y) داخل الزر |
| gFX_Button press p (…) | يخبر الزر هل هو مضغوط الآن |
| gFX_Button just pressed | صحيح لحظة بدء الضغط على الزر (يرجع قيمة) |
| gFX_Button just released | صحيح لحظة ترك الزر (يرجع قيمة) |
| gFX_Button is pressed | صحيح إذا كان زر الشاشة مضغوطًا (يرجع قيمة) |
| gFX_Button get label | النص المكتوب على الزر (يرجع قيمة) |
| gFX_Button set label label (…) | يغيّر نص الزر |

### GFXcanvas1

| Block | الوظيفة |
|---|---|
| new GFXcanvas1 called gfXcanvas1 w (…) h (…) | ينشئ كائن GFXcanvas1 بالمنافذ أو الإعدادات التي تدخلها |
| gfXcanvas1 draw pixel x (…) y (…) color (…) | يرسم نقطة واحدة |
| gfXcanvas1 fill screen color (…) | يلوّن الشاشة كلها |
| gfXcanvas1 draw fastVLine x (…) y (…) h (…) color (…) | يرسم خطًا رأسيًا |
| gfXcanvas1 draw fastHLine x (…) y (…) w (…) color (…) | يرسم خطًا أفقيًا |
| gfXcanvas1 get pixel x (…) y (…) | يقرأ النقطة في الموضع (x,y) (يرجع قيمة) |
| gfXcanvas1 start write | يبدأ دفعة رسم |
| gfXcanvas1 write pixel x (…) y (…) color (…) | نقطة (ضمن دفعة رسم) |
| gfXcanvas1 write fill rect x (…) y (…) w (…) h (…) color (…) | مستطيل مملوء (ضمن دفعة رسم) |
| gfXcanvas1 write fastVLine x (…) y (…) h (…) color (…) | خط رأسي (ضمن دفعة رسم) |
| gfXcanvas1 write fastHLine x (…) y (…) w (…) color (…) | خط أفقي (ضمن دفعة رسم) |
| gfXcanvas1 write line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | خط (ضمن دفعة رسم) |
| gfXcanvas1 end write | ينهي دفعة الرسم |
| gfXcanvas1 clear display | يمسح الصورة من ذاكرة الشاشة |
| gfXcanvas1 display | يعرض المحتوى على الشاشة (في LCD: يشغّل إظهار النص) |
| gfXcanvas1 set rotation r (…) | يدوّر الشاشة (0-3) |
| gfXcanvas1 invert display i (…) | يعكس ألوان الشاشة |
| gfXcanvas1 fill rect x (…) y (…) w (…) h (…) color (…) | مستطيل مملوء |
| gfXcanvas1 draw line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | يرسم خطًا |
| gfXcanvas1 draw rect x (…) y (…) w (…) h (…) color (…) | يرسم مستطيلًا |
| gfXcanvas1 draw circle x0 (…) y0 (…) r (…) color (…) | يرسم دائرة |
| gfXcanvas1 draw circle helper x0 (…) y0 (…) r (…) cornername (…) color (…) | يرسم قوس ربع دائرة (مساعد) |
| gfXcanvas1 fill circle x0 (…) y0 (…) r (…) color (…) | دائرة مملوءة |
| gfXcanvas1 fill circle helper x0 (…) y0 (…) r (…) cornername (…) delta (…) color (…) | يملأ جزءًا من دائرة (مساعد) |
| gfXcanvas1 fill quarter circle x0 (…) y0 (…) r (…) corners (…) color (…) | ربع دائرة مملوء |
| gfXcanvas1 draw ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | يرسم قطعًا ناقصًا |
| gfXcanvas1 fill ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | قطع ناقص مملوء |
| gfXcanvas1 draw triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | يرسم مثلثًا |
| gfXcanvas1 fill triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | مثلث مملوء |
| gfXcanvas1 draw round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | يرسم مستطيلًا بزوايا مستديرة |
| gfXcanvas1 fill round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | مستطيل مستدير مملوء |
| gfXcanvas1 draw rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | يرسم مستطيلًا مائلًا |
| gfXcanvas1 fill rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | مستطيل مائل مملوء |
| gfXcanvas1 draw char x (…) y (…) c (…) color (…) bg (…) size (…) | يرسم حرفًا واحدًا |
| gfXcanvas1 set text size sx (…) sy (…) | حجم النص |
| gfXcanvas1 set font | يختار نوع الخط |
| gfXcanvas1 decodeUTF8 c (…) | يفك ترميز بايت من نص UTF-8 (يرجع قيمة) |
| gfXcanvas1 get text size x | تكبير النص أفقيًا (يرجع قيمة) |
| gfXcanvas1 get text size y | تكبير النص رأسيًا (يرجع قيمة) |
| gfXcanvas1 set cursor x (…) y (…) | ينقل موضع الكتابة (العمود/x، السطر/y) |
| gfXcanvas1 set cursor x x (…) | موضع الكتابة الأفقي |

### GFXcanvas8

| Block | الوظيفة |
|---|---|
| new GFXcanvas8 called gfXcanvas8 w (…) h (…) | ينشئ كائن GFXcanvas8 بالمنافذ أو الإعدادات التي تدخلها |
| gfXcanvas8 draw pixel x (…) y (…) color (…) | يرسم نقطة واحدة |
| gfXcanvas8 fill screen color (…) | يلوّن الشاشة كلها |
| gfXcanvas8 draw fastVLine x (…) y (…) h (…) color (…) | يرسم خطًا رأسيًا |
| gfXcanvas8 draw fastHLine x (…) y (…) w (…) color (…) | يرسم خطًا أفقيًا |
| gfXcanvas8 get pixel x (…) y (…) | يقرأ النقطة في الموضع (x,y) (يرجع قيمة) |
| gfXcanvas8 start write | يبدأ دفعة رسم |
| gfXcanvas8 write pixel x (…) y (…) color (…) | نقطة (ضمن دفعة رسم) |
| gfXcanvas8 write fill rect x (…) y (…) w (…) h (…) color (…) | مستطيل مملوء (ضمن دفعة رسم) |
| gfXcanvas8 write fastVLine x (…) y (…) h (…) color (…) | خط رأسي (ضمن دفعة رسم) |
| gfXcanvas8 write fastHLine x (…) y (…) w (…) color (…) | خط أفقي (ضمن دفعة رسم) |
| gfXcanvas8 write line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | خط (ضمن دفعة رسم) |
| gfXcanvas8 end write | ينهي دفعة الرسم |
| gfXcanvas8 clear display | يمسح الصورة من ذاكرة الشاشة |
| gfXcanvas8 display | يعرض المحتوى على الشاشة (في LCD: يشغّل إظهار النص) |
| gfXcanvas8 set rotation r (…) | يدوّر الشاشة (0-3) |
| gfXcanvas8 invert display i (…) | يعكس ألوان الشاشة |
| gfXcanvas8 fill rect x (…) y (…) w (…) h (…) color (…) | مستطيل مملوء |
| gfXcanvas8 draw line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | يرسم خطًا |
| gfXcanvas8 draw rect x (…) y (…) w (…) h (…) color (…) | يرسم مستطيلًا |
| gfXcanvas8 draw circle x0 (…) y0 (…) r (…) color (…) | يرسم دائرة |
| gfXcanvas8 draw circle helper x0 (…) y0 (…) r (…) cornername (…) color (…) | يرسم قوس ربع دائرة (مساعد) |
| gfXcanvas8 fill circle x0 (…) y0 (…) r (…) color (…) | دائرة مملوءة |
| gfXcanvas8 fill circle helper x0 (…) y0 (…) r (…) cornername (…) delta (…) color (…) | يملأ جزءًا من دائرة (مساعد) |
| gfXcanvas8 fill quarter circle x0 (…) y0 (…) r (…) corners (…) color (…) | ربع دائرة مملوء |
| gfXcanvas8 draw ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | يرسم قطعًا ناقصًا |
| gfXcanvas8 fill ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | قطع ناقص مملوء |
| gfXcanvas8 draw triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | يرسم مثلثًا |
| gfXcanvas8 fill triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | مثلث مملوء |
| gfXcanvas8 draw round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | يرسم مستطيلًا بزوايا مستديرة |
| gfXcanvas8 fill round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | مستطيل مستدير مملوء |
| gfXcanvas8 draw rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | يرسم مستطيلًا مائلًا |
| gfXcanvas8 fill rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | مستطيل مائل مملوء |
| gfXcanvas8 draw char x (…) y (…) c (…) color (…) bg (…) size (…) | يرسم حرفًا واحدًا |
| gfXcanvas8 set text size sx (…) sy (…) | حجم النص |
| gfXcanvas8 set font | يختار نوع الخط |
| gfXcanvas8 decodeUTF8 c (…) | يفك ترميز بايت من نص UTF-8 (يرجع قيمة) |
| gfXcanvas8 get text size x | تكبير النص أفقيًا (يرجع قيمة) |
| gfXcanvas8 get text size y | تكبير النص رأسيًا (يرجع قيمة) |
| gfXcanvas8 set cursor x (…) y (…) | ينقل موضع الكتابة (العمود/x، السطر/y) |
| gfXcanvas8 set cursor x x (…) | موضع الكتابة الأفقي |

### GFXcanvas16

| Block | الوظيفة |
|---|---|
| new GFXcanvas16 called gfXcanvas16 w (…) h (…) | ينشئ كائن GFXcanvas16 بالمنافذ أو الإعدادات التي تدخلها |
| gfXcanvas16 draw pixel x (…) y (…) color (…) | يرسم نقطة واحدة |
| gfXcanvas16 fill screen color (…) | يلوّن الشاشة كلها |
| gfXcanvas16 byte swap | يبدّل ترتيب بايتات الألوان |
| gfXcanvas16 draw fastVLine x (…) y (…) h (…) color (…) | يرسم خطًا رأسيًا |
| gfXcanvas16 draw fastHLine x (…) y (…) w (…) color (…) | يرسم خطًا أفقيًا |
| gfXcanvas16 get pixel x (…) y (…) | يقرأ النقطة في الموضع (x,y) (يرجع قيمة) |
| gfXcanvas16 start write | يبدأ دفعة رسم |
| gfXcanvas16 write pixel x (…) y (…) color (…) | نقطة (ضمن دفعة رسم) |
| gfXcanvas16 write fill rect x (…) y (…) w (…) h (…) color (…) | مستطيل مملوء (ضمن دفعة رسم) |
| gfXcanvas16 write fastVLine x (…) y (…) h (…) color (…) | خط رأسي (ضمن دفعة رسم) |
| gfXcanvas16 write fastHLine x (…) y (…) w (…) color (…) | خط أفقي (ضمن دفعة رسم) |
| gfXcanvas16 write line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | خط (ضمن دفعة رسم) |
| gfXcanvas16 end write | ينهي دفعة الرسم |
| gfXcanvas16 clear display | يمسح الصورة من ذاكرة الشاشة |
| gfXcanvas16 display | يعرض المحتوى على الشاشة (في LCD: يشغّل إظهار النص) |
| gfXcanvas16 set rotation r (…) | يدوّر الشاشة (0-3) |
| gfXcanvas16 invert display i (…) | يعكس ألوان الشاشة |
| gfXcanvas16 fill rect x (…) y (…) w (…) h (…) color (…) | مستطيل مملوء |
| gfXcanvas16 draw line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | يرسم خطًا |
| gfXcanvas16 draw rect x (…) y (…) w (…) h (…) color (…) | يرسم مستطيلًا |
| gfXcanvas16 draw circle x0 (…) y0 (…) r (…) color (…) | يرسم دائرة |
| gfXcanvas16 draw circle helper x0 (…) y0 (…) r (…) cornername (…) color (…) | يرسم قوس ربع دائرة (مساعد) |
| gfXcanvas16 fill circle x0 (…) y0 (…) r (…) color (…) | دائرة مملوءة |
| gfXcanvas16 fill circle helper x0 (…) y0 (…) r (…) cornername (…) delta (…) color (…) | يملأ جزءًا من دائرة (مساعد) |
| gfXcanvas16 fill quarter circle x0 (…) y0 (…) r (…) corners (…) color (…) | ربع دائرة مملوء |
| gfXcanvas16 draw ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | يرسم قطعًا ناقصًا |
| gfXcanvas16 fill ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | قطع ناقص مملوء |
| gfXcanvas16 draw triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | يرسم مثلثًا |
| gfXcanvas16 fill triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | مثلث مملوء |
| gfXcanvas16 draw round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | يرسم مستطيلًا بزوايا مستديرة |
| gfXcanvas16 fill round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | مستطيل مستدير مملوء |
| gfXcanvas16 draw rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | يرسم مستطيلًا مائلًا |
| gfXcanvas16 fill rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | مستطيل مائل مملوء |
| gfXcanvas16 draw char x (…) y (…) c (…) color (…) bg (…) size (…) | يرسم حرفًا واحدًا |
| gfXcanvas16 set text size sx (…) sy (…) | حجم النص |
| gfXcanvas16 set font | يختار نوع الخط |
| gfXcanvas16 decodeUTF8 c (…) | يفك ترميز بايت من نص UTF-8 (يرجع قيمة) |
| gfXcanvas16 get text size x | تكبير النص أفقيًا (يرجع قيمة) |
| gfXcanvas16 get text size y | تكبير النص رأسيًا (يرجع قيمة) |
| gfXcanvas16 set cursor x (…) y (…) | ينقل موضع الكتابة (العمود/x، السطر/y) |

### Adafruit_GrayOLED

| Block | الوظيفة |
|---|---|
| new Adafruit_GrayOLED called grayOLED bpp (…) w (…) h (…) | ينشئ كائن Adafruit_GrayOLED بالمنافذ أو الإعدادات التي تدخلها |
| grayOLED display | يعرض المحتوى على الشاشة (في LCD: يشغّل إظهار النص) |
| grayOLED clear display | يمسح الصورة من ذاكرة الشاشة |
| grayOLED invert display i (…) | يعكس ألوان الشاشة |
| grayOLED set contrast contrastlevel (…) | يضبط التباين |
| grayOLED draw pixel x (…) y (…) color (…) | يرسم نقطة واحدة |
| grayOLED get pixel x (…) y (…) | يقرأ النقطة في الموضع (x,y) (يرجع قيمة) |
| grayOLED oled command c (…) | يرسل أمرًا خامًا إلى الشاشة (متقدم) |
| grayOLED start write | يبدأ دفعة رسم |
| grayOLED write pixel x (…) y (…) color (…) | نقطة (ضمن دفعة رسم) |
| grayOLED write fill rect x (…) y (…) w (…) h (…) color (…) | مستطيل مملوء (ضمن دفعة رسم) |
| grayOLED write fastVLine x (…) y (…) h (…) color (…) | خط رأسي (ضمن دفعة رسم) |
| grayOLED write fastHLine x (…) y (…) w (…) color (…) | خط أفقي (ضمن دفعة رسم) |
| grayOLED write line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | خط (ضمن دفعة رسم) |
| grayOLED end write | ينهي دفعة الرسم |
| grayOLED set rotation r (…) | يدوّر الشاشة (0-3) |
| grayOLED draw fastVLine x (…) y (…) h (…) color (…) | يرسم خطًا رأسيًا |
| grayOLED draw fastHLine x (…) y (…) w (…) color (…) | يرسم خطًا أفقيًا |
| grayOLED fill rect x (…) y (…) w (…) h (…) color (…) | مستطيل مملوء |
| grayOLED fill screen color (…) | يلوّن الشاشة كلها |
| grayOLED draw line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | يرسم خطًا |
| grayOLED draw rect x (…) y (…) w (…) h (…) color (…) | يرسم مستطيلًا |
| grayOLED draw circle x0 (…) y0 (…) r (…) color (…) | يرسم دائرة |
| grayOLED draw circle helper x0 (…) y0 (…) r (…) cornername (…) color (…) | يرسم قوس ربع دائرة (مساعد) |
| grayOLED fill circle x0 (…) y0 (…) r (…) color (…) | دائرة مملوءة |
| grayOLED fill circle helper x0 (…) y0 (…) r (…) cornername (…) delta (…) color (…) | يملأ جزءًا من دائرة (مساعد) |
| grayOLED fill quarter circle x0 (…) y0 (…) r (…) corners (…) color (…) | ربع دائرة مملوء |
| grayOLED draw ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | يرسم قطعًا ناقصًا |
| grayOLED fill ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | قطع ناقص مملوء |
| grayOLED draw triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | يرسم مثلثًا |
| grayOLED fill triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | مثلث مملوء |
| grayOLED draw round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | يرسم مستطيلًا بزوايا مستديرة |
| grayOLED fill round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | مستطيل مستدير مملوء |
| grayOLED draw rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | يرسم مستطيلًا مائلًا |
| grayOLED fill rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | مستطيل مائل مملوء |
| grayOLED draw char x (…) y (…) c (…) color (…) bg (…) size (…) | يرسم حرفًا واحدًا |
| grayOLED set text size sx (…) sy (…) | حجم النص |
| grayOLED set font | يختار نوع الخط |
| grayOLED decodeUTF8 c (…) | يفك ترميز بايت من نص UTF-8 (يرجع قيمة) |
| grayOLED get text size x | تكبير النص أفقيًا (يرجع قيمة) |
| grayOLED get text size y | تكبير النص رأسيًا (يرجع قيمة) |

## Adafruit BMP280 Library

### Adafruit_BMP280

| Block | الوظيفة |
|---|---|
| new Adafruit_BMP280 called bmp280 | ينشئ كائن Adafruit_BMP280 |
| new Adafruit_BMP280 called bmp280 cspin (…) | ينشئ كائن Adafruit_BMP280 بالمنافذ أو الإعدادات التي تدخلها |
| new Adafruit_BMP280 called bmp280 cspin (…) mosipin (…) misopin (…) sckpin (…) | ينشئ كائن Adafruit_BMP280 بالمنافذ أو الإعدادات التي تدخلها |
| bmp280 begin addr (…) chipid (…) | يهيّئ الجهاز؛ شغّله مرة في البداية (يرجع قيمة) |
| bmp280 begin addr (…) chipid (…) | يهيّئ الجهاز؛ شغّله مرة في البداية |
| bmp280 reset | يعيد ضبط الجهاز |
| bmp280 get status | حالة الحساس (يرجع قيمة) |
| bmp280 sensorID | رمز تعريف شريحة الحساس (يرجع قيمة) |
| bmp280 read temperature | درجة الحرارة (يرجع قيمة) |
| bmp280 read pressure | ضغط الهواء (باسكال) (يرجع قيمة) |
| bmp280 read altitude sea levelh pa (…) | الارتفاع التقديري (متر) (يرجع قيمة) |
| bmp280 sea level for altitude altitude (…) atmospheric (…) | الضغط المكافئ عند مستوى البحر (يرجع قيمة) |
| bmp280 water boiling point pressure (…) | درجة غليان الماء عند ذلك الضغط (يرجع قيمة) |
| bmp280 take forced measurement | يطلب قياسًا واحدًا (يرجع قيمة) |
| bmp280 set sampling mode (…) temp sampling (…) | يضبط طريقة قياس الحساس |

## Adafruit BusIO

### Adafruit_BusIO_Register

| Block | الوظيفة |
|---|---|
| new Adafruit_BusIO_Register called busIO_Register genericdevice (…) reg addr (…) | ينشئ كائن Adafruit_BusIO_Register بالمنافذ أو الإعدادات التي تدخلها |
| new Adafruit_BusIO_Register called busIO_Register spidevice (…) reg addr (…) type (…) | ينشئ كائن Adafruit_BusIO_Register بالمنافذ أو الإعدادات التي تدخلها |
| new Adafruit_BusIO_Register called busIO_Register i2cdevice (…) spidevice (…) type (…) reg addr (…) | ينشئ كائن Adafruit_BusIO_Register بالمنافذ أو الإعدادات التي تدخلها |
| busIO_Register read | يقرأ البيانات (يرجع قيمة) |
| busIO_Register read cached | آخر قيمة تمت قراءتها (يرجع قيمة) |
| busIO_Register write value (…) numbytes (…) | يكتب قيمة أو يرسلها (يرجع قيمة) |
| busIO_Register write value (…) numbytes (…) | يكتب قيمة أو يرسلها |
| busIO_Register width | عرض المسجل (بالبايت) (يرجع قيمة) |
| busIO_Register set width width (…) | عرض المسجل (بالبايت) |
| busIO_Register set address address (…) | يغيّر العنوان |
| busIO_Register set address width address width (…) | عرض عنوان المسجل |
| busIO_Register print s (…) | يكتب نصًا |
| busIO_Register println s (…) | يكتب نصًا ثم ينتقل إلى سطر جديد |

### Adafruit_BusIO_RegisterBits

| Block | الوظيفة |
|---|---|
| new Adafruit_BusIO_RegisterBits called busIO_RegisterBits reg (…) bits (…) shift (…) | ينشئ كائن Adafruit_BusIO_RegisterBits بالمنافذ أو الإعدادات التي تدخلها |
| busIO_RegisterBits write value (…) | يكتب قيمة أو يرسلها (يرجع قيمة) |
| busIO_RegisterBits write value (…) | يكتب قيمة أو يرسلها |
| busIO_RegisterBits read | يقرأ البيانات (يرجع قيمة) |

### Adafruit_I2CDevice

| Block | الوظيفة |
|---|---|
| new Adafruit_I2CDevice called i2cDevice addr (…) | ينشئ كائن Adafruit_I2CDevice بالمنافذ أو الإعدادات التي تدخلها |
| i2cDevice address | عنوان I2C للجهاز (يرجع قيمة) |
| i2cDevice begin addr detect (…) | يهيّئ الجهاز؛ شغّله مرة في البداية (يرجع قيمة) |
| i2cDevice begin addr detect (…) | يهيّئ الجهاز؛ شغّله مرة في البداية |
| i2cDevice end | يوقف الجهاز أو الاتصال |
| i2cDevice detected | صحيح إذا اكتُشف الجهاز (يرجع قيمة) |
| i2cDevice set speed desiredclk (…) | يضبط السرعة (يرجع قيمة) |
| i2cDevice set speed desiredclk (…) | يضبط السرعة |
| i2cDevice max buffer size | حجم مخزن I2C المؤقت (يرجع قيمة) |

### Adafruit_SPIDevice

| Block | الوظيفة |
|---|---|
| new Adafruit_SPIDevice called spiDevice cspin (…) freq (…) | ينشئ كائن Adafruit_SPIDevice بالمنافذ أو الإعدادات التي تدخلها |
| new Adafruit_SPIDevice called spiDevice cspin (…) sck (…) miso (…) mosi (…) | ينشئ كائن Adafruit_SPIDevice بالمنافذ أو الإعدادات التي تدخلها |
| spiDevice begin | يهيّئ الجهاز؛ شغّله مرة في البداية (يرجع قيمة) |
| spiDevice begin | يهيّئ الجهاز؛ شغّله مرة في البداية |
| spiDevice transfer send (…) | يرسل ويستقبل بايتًا واحدًا عبر SPI (يرجع قيمة) |
| spiDevice begin transaction | يبدأ معاملة SPI |
| spiDevice end transaction | ينهي معاملة SPI |
| spiDevice begin transaction with assertingCS | يبدأ معاملة SPI ويفعّل CS |
| spiDevice end transaction with deassertingCS | ينهي معاملة SPI ويحرر CS |

## Adafruit NeoPixel

### Adafruit_NeoPixel

| Block | الوظيفة |
|---|---|
| new Adafruit_NeoPixel called neoPixel | ينشئ كائن Adafruit_NeoPixel |
| new Adafruit_NeoPixel called neoPixel n (…) pin (…) | ينشئ كائن Adafruit_NeoPixel بالمنافذ أو الإعدادات التي تدخلها |
| neoPixel begin | يهيّئ الجهاز؛ شغّله مرة في البداية (يرجع قيمة) |
| neoPixel begin | يهيّئ الجهاز؛ شغّله مرة في البداية |
| neoPixel show | يرسل الألوان إلى الشريط؛ ضروري بعد تغيير الألوان |
| neoPixel set pin p (…) | يغيّر منفذ الشريط |
| neoPixel set pixel color n (…) r (…) g (…) b (…) | يلوّن مصباحًا واحدًا (العد من 0) |
| neoPixel fill c (…) first (…) | يملأ عدة مصابيح بلون واحد |
| neoPixel set brightness (…) | يضبط السطوع |
| neoPixel clear | يمسح العرض |
| neoPixel update length n (…) | يغيّر عدد المصابيح |
| neoPixel can show | صحيح إذا كان الشريط جاهزًا لعرض جديد (يرجع قيمة) |
| neoPixel get brightness | مستوى السطوع الحالي (يرجع قيمة) |
| neoPixel get pin | المنفذ الذي يستخدمه الشريط (يرجع قيمة) |
| neoPixel num pixels | عدد مصابيح الشريط (يرجع قيمة) |
| neoPixel get pixel color n (…) | لون المصباح رقم n (يرجع قيمة) |
| neoPixel sine8 x (…) | قيمة موجة الجيب 0-255 (يرجع قيمة) |
| neoPixel gamma8 x (…) | تصحيح غاما لقيمة سطوع واحدة (يرجع قيمة) |
| neoPixel Color r (…) g (…) b (…) w (…) | يكوّن رمز لون من R و G و B (يرجع قيمة) |
| neoPixel ColorHSV hue (…) sat (…) | يكوّن لونًا من الصبغة والتشبع والسطوع (يرجع قيمة) |
| neoPixel gamma32 x (…) | يصحح غاما اللون ليبدو طبيعيًا (يرجع قيمة) |

## Adafruit SSD1306

### Adafruit_SSD1306

| Block | الوظيفة |
|---|---|
| new Adafruit_SSD1306 called ssd1306 rst pin (…) | ينشئ كائن Adafruit_SSD1306 بالمنافذ أو الإعدادات التي تدخلها |
| new Adafruit_SSD1306 called ssd1306 w (…) h (…) | ينشئ كائن Adafruit_SSD1306 بالمنافذ أو الإعدادات التي تدخلها |
| new Adafruit_SSD1306 called ssd1306 dc pin (…) rst pin (…) cs pin (…) | ينشئ كائن Adafruit_SSD1306 بالمنافذ أو الإعدادات التي تدخلها |
| ssd1306 begin switchvcc (…) i2caddr (…) | يهيّئ الجهاز؛ شغّله مرة في البداية (يرجع قيمة) |
| ssd1306 begin switchvcc (…) i2caddr (…) | يهيّئ الجهاز؛ شغّله مرة في البداية |
| ssd1306 display | يعرض المحتوى على الشاشة (في LCD: يشغّل إظهار النص) |
| ssd1306 clear display | يمسح الصورة من ذاكرة الشاشة |
| ssd1306 invert display i (…) | يعكس ألوان الشاشة |
| ssd1306 dim dim (…) | يخفت الشاشة |
| ssd1306 draw pixel x (…) y (…) color (…) | يرسم نقطة واحدة |
| ssd1306 draw fastHLine x (…) y (…) w (…) color (…) | يرسم خطًا أفقيًا |
| ssd1306 draw fastVLine x (…) y (…) h (…) color (…) | يرسم خطًا رأسيًا |
| ssd1306 startscrollright start (…) stop (…) | تمرير إلى اليمين |
| ssd1306 startscrollleft start (…) stop (…) | تمرير إلى اليسار |
| ssd1306 startscrolldiagright start (…) stop (…) | تمرير مائل إلى اليمين |
| ssd1306 startscrolldiagleft start (…) stop (…) | تمرير مائل إلى اليسار |
| ssd1306 stopscroll | يوقف التمرير |
| ssd1306 ssd1306 command c (…) | يرسل أمرًا خامًا إلى OLED (متقدم) |
| ssd1306 get pixel x (…) y (…) | يقرأ النقطة في الموضع (x,y) (يرجع قيمة) |

## Adafruit Unified Sensor

### Adafruit_Sensor

| Block | الوظيفة |
|---|---|
| new Adafruit_Sensor called sensor | ينشئ كائن Adafruit_Sensor |
| sensor enable auto range enabled (…) | يضبط المدى التلقائي للحساس |
| sensor print sensor details | يطبع تفاصيل الحساس |

## IRremote

### IRrecv

| Block | الوظيفة |
|---|---|
| IrReceiver available | صحيح إذا وصلت بيانات (يرجع قيمة) |
| IrReceiver begin a receive pin (…) a feedbackLEDPin (…) a enableLEDFeedback (…) | يهيّئ الجهاز؛ شغّله مرة في البداية |
| IrReceiver decode | يفك ترميز إشارة IR؛ صحيح إذا وُجدت (يرجع قيمة) |
| IrReceiver is idle | صحيح إذا كان مستقبل IR خاملًا (يرجع قيمة) |
| IrReceiver print activeIRProtocols a serial (…) | يطبع بروتوكولات IR المفعّلة |
| IrReceiver printIRResult minimal a serial (…) | يطبع نتيجة IR موجزة |
| IrReceiver printIRResult raw formatted a serial (…) a output microseconds instead of ticks (…) | يطبع بيانات IR الخام |
| IrReceiver printIRResult short a serial (…) a check for record gaps micros (…) | يطبع نتيجة IR قصيرة (يرجع قيمة) |
| IrReceiver printIRResult short a serial (…) a check for record gaps micros (…) | يطبع نتيجة IR قصيرة |
| IrReceiver printIRSend usage a serial (…) | يطبع مثالًا برمجيًا لإعادة إرسال الإشارة |
| IrReceiver restart after send | يعيد تشغيل المستقبل بعد الإرسال |
| IrReceiver restart timer a microseconds to add to gap counter (…) | يعيد تشغيل مؤقت المستقبل |
| IrReceiver restart timer with ticks to add a ticks to add to gap counter (…) | يعيد تشغيل المؤقت مع تصحيح النبضات |
| IrReceiver resume | جاهز لاستقبال إشارة IR التالية |
| IrReceiver set receive pin a receive pin (…) | يغيّر منفذ مستقبل IR |
| IrReceiver start | يبدأ استقبال الإشارات |
| IrReceiver stop | يتوقف عن استقبال الإشارات |
| IrReceiver end | يوقف الجهاز أو الاتصال |

### IRsend

| Block | الوظيفة |
|---|---|
| IrSender begin a send pin (…) a feedbackLEDPin (…) | يهيّئ الجهاز؛ شغّله مرة في البداية |
| IrSender set send pin a send pin (…) | يغيّر منفذ مرسل IR |
| IrSender write a protocol (…) a address (…) a command (…) a number of repeats (…) | يكتب قيمة أو يرسلها (يرجع قيمة) |
| IrSender write a protocol (…) a address (…) a command (…) a number of repeats (…) | يكتب قيمة أو يرسلها |
| IrSender send apple a address (…) a command (…) a number of repeats (…) | يرسل رمز جهاز تحكم Apple |
| IrSender sendFAST a command (…) a number of repeats (…) | يرسل رمز بروتوكول FAST |
| IrSender sendJVC a address (…) a command (…) a number of repeats (…) | يرسل رمز جهاز تحكم JVC |
| IrSender send lego power functions a channel (…) a command (…) a do send5 times (…) | يرسل أمر LEGO Power Functions |
| IrSender sendLG a address (…) a command (…) a number of repeats (…) | يرسل رمز جهاز تحكم LG |
| IrSender sendLGRepeat | يرسل رمز تكرار LG |
| IrSender sendLGRaw a raw data (…) a number of repeats (…) | يرسل بيانات LG خام |
| IrSender send magi quest a wand id (…) a magnitude (…) | يرسل رمز عصا MagiQuest |
| IrSender sendNEC a address (…) a command (…) a number of repeats (…) | يرسل رمز جهاز تحكم NEC |
| IrSender sendNEC2 a address (…) a command (…) a number of repeats (…) | يرسل رمز NEC2 |
| IrSender sendNECRepeat | يرسل رمز تكرار NEC |
| IrSender sendNECRaw a raw data (…) a number of repeats (…) | يرسل بيانات NEC خام |
| IrSender send onkyo a address (…) a command (…) a number of repeats (…) | يرسل رمز Onkyo |
| IrSender send panasonic a address (…) a command (…) a number of repeats (…) | يرسل رمز Panasonic |
| IrSender send pronto a pronto hex string (…) a number of repeats (…) | يرسل رمزًا بصيغة Pronto |
| IrSender send kaseikyo a address (…) a command (…) a number of repeats (…) a vendor code (…) | يرسل رمز Kaseikyo |
| IrSender send kaseikyo Denon a address (…) a command (…) a number of repeats (…) | يرسل رمز Denon (Kaseikyo) |
| IrSender send kaseikyo Sharp a address (…) a command (…) a number of repeats (…) | يرسل رمز Sharp (Kaseikyo) |
| IrSender send kaseikyo JVC a address (…) a command (…) a number of repeats (…) | يرسل رمز JVC (Kaseikyo) |
| IrSender send kaseikyo Mitsubishi a address (…) a command (…) a number of repeats (…) | يرسل رمز Mitsubishi (Kaseikyo) |
| IrSender sendRC5 a address (…) a command (…) a number of repeats (…) | يرسل رمز RC5 (Philips) |
| IrSender sendRC5 marantz a address (…) a command (…) a number of repeats (…) a marantz extension (…) | يرسل رمز RC5 Marantz |
| IrSender sendRC6 a address (…) a command (…) a number of repeats (…) | يرسل رمز RC6 |
| IrSender send samsung a address (…) a command (…) a number of repeats (…) | يرسل رمز Samsung |
| IrSender send sharp a address (…) a command (…) a number of repeats (…) | يرسل رمز Sharp |
| IrSender send sony a address (…) a command (…) a number of repeats (…) | يرسل رمز Sony |
| IrSender send velux a raw data (…) a number of repeats (…) | يرسل رمز Velux |
| IrSender send openLASIR a address (…) a command (…) a number of repeats (…) | يرسل رمز OpenLASIR |

### IRCommandDispatcher

| Block | الوظيفة |
|---|---|
| IRDispatcher init | يهيّئ الجهاز؛ شغّله مرة في البداية |
| IRDispatcher printIRInfo a serial (…) | يطبع معلومات آخر أمر IR |
| IRDispatcher check and run suspended blocking commands | ينفذ أمر IR المعلّق (يرجع قيمة) |
| IRDispatcher delay and check for stop a delay millis (…) | ينتظر مع التحقق من أمر الإيقاف من جهاز التحكم (يرجع قيمة) |
| IRDispatcher delay and check for stop a delay millis (…) | ينتظر مع التحقق من أمر الإيقاف من جهاز التحكم |
| IRDispatcher check and call command a call blocking command immediately (…) | يتحقق من أمر IR ثم ينفذ إجراءه |
| IRDispatcher printIRCommand string for array index a serial (…) a mapping array index (…) | يطبع اسم أمر IR رقم n |
| IRDispatcher set request to stop received a request to stop received (…) | يسجل أن هناك طلب إيقاف |

### Aircondition_LG

| Block | الوظيفة |
|---|---|
| new Aircondition_LG called aircondition_LG | ينشئ كائن Aircondition_LG |
| aircondition_LG send command and parameter a command (…) a parameter (…) | يرسل أمر المكيف مع قيمته (يرجع قيمة) |
| aircondition_LG send command and parameter a command (…) a parameter (…) | يرسل أمر المكيف مع قيمته |
| aircondition_LG set type a is wall type (…) | يختار نوع المكيف (جداري أم لا) |
| aircondition_LG print menu a serial (…) | يطبع قائمة أوامر المكيف |
| aircondition_LG sendIRCommand a command (…) | يرسل أمر المكيف |
| aircondition_LG send temperature fan speed and mode | يرسل حرارة المكيف وسرعة المروحة والوضع معًا |

## DallasTemperature

### DallasTemperature

| Block | الوظيفة |
|---|---|
| new DallasTemperature called dallasTemperature | ينشئ كائن DallasTemperature |
| new DallasTemperature called dallasTemperature One wire (…) | ينشئ كائن DallasTemperature بالمنافذ أو الإعدادات التي تدخلها |
| new DallasTemperature called dallasTemperature One wire (…) (…) | ينشئ كائن DallasTemperature بالمنافذ أو الإعدادات التي تدخلها |
| dallasTemperature set one wire One wire (…) | يختار ناقل 1-Wire |
| dallasTemperature set pullup pin (…) | منفذ مساعد للرفع (pull-up) |
| dallasTemperature set resolution (…) | يضبط دقة الحساس |
| dallasTemperature get resolution | دقة الحساس (بت) (يرجع قيمة) |
| dallasTemperature to fahrenheit (…) | من مئوية إلى فهرنهايت (يرجع قيمة) |
| dallasTemperature get tempCBy index (…) | حرارة (مئوية) الحساس رقم n بدءًا من 0 (يرجع قيمة) |
| dallasTemperature get tempFBy index (…) | حرارة (فهرنهايت) الحساس رقم n (يرجع قيمة) |
| dallasTemperature raw to celsius (…) | من القيمة الخام إلى مئوية (يرجع قيمة) |
| dallasTemperature raw to fahrenheit (…) | من القيمة الخام إلى فهرنهايت (يرجع قيمة) |
| dallasTemperature set wait for conversion (…) | هل ينتظر انتهاء القياس |
| dallasTemperature get wait for conversion | صحيح إذا كان البرنامج ينتظر انتهاء القياس (يرجع قيمة) |
| dallasTemperature request temperatures by index (…) | يطلب من الحساس رقم n أن يقيس |
| dallasTemperature set check for conversion (…) | يفعّل فحص اكتمال القياس |
| dallasTemperature get check for conversion | صحيح إذا كان فحص اكتمال القياس مفعّلًا (يرجع قيمة) |
| dallasTemperature is conversion complete | صحيح إذا اكتمل قياس الحرارة (يرجع قيمة) |
| dallasTemperature millis to wait for conversion (…) | مدة القياس عند دقة معينة (يرجع قيمة) |
| dallasTemperature is parasite power mode | صحيح إذا كان الحساس يستخدم التغذية الطفيلية (يرجع قيمة) |
| dallasTemperature begin | يهيّئ الجهاز؛ شغّله مرة في البداية |
| dallasTemperature get device count | عدد الحساسات على الناقل (يرجع قيمة) |
| dallasTemperature getDS18 count | عدد حساسات عائلة DS18 (يرجع قيمة) |
| dallasTemperature read power supply | يفحص نوع تغذية الحساس (يرجع قيمة) |
| dallasTemperature save scratch pad by index (…) | يحفظ إعدادات الحساس رقم n (يرجع قيمة) |
| dallasTemperature save scratch pad by index (…) | يحفظ إعدادات الحساس رقم n |
| dallasTemperature save scratch pad | يحفظ الإعدادات في ذاكرة الحساس (يرجع قيمة) |
| dallasTemperature recall scratch pad by index (…) | يحمّل إعدادات الحساس رقم n (يرجع قيمة) |
| dallasTemperature recall scratch pad by index (…) | يحمّل إعدادات الحساس رقم n |
| dallasTemperature recall scratch pad | يحمّل الإعدادات من ذاكرة الحساس (يرجع قيمة) |
| dallasTemperature set auto save scratch pad (…) | هل تُحفظ الإعدادات تلقائيًا |
| dallasTemperature get auto save scratch pad | صحيح إذا كانت الإعدادات تُحفظ تلقائيًا (يرجع قيمة) |
| dallasTemperature reset alarm search | يعيد البحث عن الإنذارات من البداية |
| dallasTemperature has alarm | صحيح إذا كان هناك حساس في حالة إنذار (يرجع قيمة) |
| dallasTemperature to celsius (…) | من فهرنهايت إلى مئوية (يرجع قيمة) |
| dallasTemperature process alarms | يعالج كل إنذارات الحساسات |
| dallasTemperature set alarm handler Alarm handler (…) | يحدد الدالة التي تُستدعى عند الإنذار |
| dallasTemperature has alarm handler | صحيح إذا عُيّن معالج للإنذار (يرجع قيمة) |
| dallasTemperature set user data by index (…) (…) | يخزن بيانات المستخدم في الحساس |
| dallasTemperature get user data by index (…) | بيانات المستخدم المخزنة في الحساس (يرجع قيمة) |

## ArduinoJson

لا توجد مكعبات خاصة. استخدمها عبر مكعبات **C++** (سطر `#include` موجود مسبقًا). لقراءة JSON يوجد المكعب المدمج **value (…) in JSON (…)**.

## DHT sensor library

### DHT

| Block | الوظيفة |
|---|---|
| new DHT called dht pin (…) type (…) | ينشئ كائن DHT بالمنافذ أو الإعدادات التي تدخلها |
| dht begin usec (…) | يهيّئ الجهاز؛ شغّله مرة في البداية |
| dht read temperature S (…) force (…) | درجة الحرارة (يرجع قيمة) |
| dht convert cto f (…) | من مئوية إلى فهرنهايت (يرجع قيمة) |
| dht convert fto c (…) | من فهرنهايت إلى مئوية (يرجع قيمة) |
| dht compute heat index temperature (…) percent humidity (…) | يحسب الحرارة المحسوسة من الحرارة والرطوبة (يرجع قيمة) |
| dht read humidity force (…) | الرطوبة (%) (يرجع قيمة) |
| dht read force (…) | يقرأ البيانات (يرجع قيمة) |

### DHT_Unified

| Block | الوظيفة |
|---|---|
| new DHT_Unified called dHT_Unified pin (…) type (…) | ينشئ كائن DHT_Unified بالمنافذ أو الإعدادات التي تدخلها |
| dHT_Unified begin | يهيّئ الجهاز؛ شغّله مرة في البداية |

## ESP32Servo

### Servo

| Block | الوظيفة |
|---|---|
| new Servo called servo | ينشئ كائن Servo |
| servo attach pin (…) min (…) max (…) | يوصل محرك السيرفو بالمنفذ (يرجع قيمة) |
| servo attach pin (…) min (…) max (…) | يوصل محرك السيرفو بالمنفذ |
| servo detach | يفصل السيرفو عن المنفذ |
| servo write value (…) | يكتب قيمة أو يرسلها |
| servo read | يقرأ البيانات (يرجع قيمة) |
| servo attached | صحيح إذا كان موصولًا بمنفذ (يرجع قيمة) |
| servo attached | صحيح إذا كان موصولًا بمنفذ |
| servo write microseconds value (…) | يضبط السيرفو بعرض النبضة |
| servo read microseconds | عرض نبضة السيرفو الحالي (يرجع قيمة) |
| servo set timer width value (…) | دقة مؤقت PWM |
| servo read timer width | دقة مؤقت PWM (يرجع قيمة) |

### ESP32PWM

| Block | الوظيفة |
|---|---|
| new ESP32PWM called esp32pwm variable frequency (…) | ينشئ كائن ESP32PWM بالمنافذ أو الإعدادات التي تدخلها |
| esp32pwm write duty (…) | يكتب قيمة أو يرسلها |
| esp32pwm read | يقرأ البيانات (يرجع قيمة) |
| esp32pwm attached | صحيح إذا كان موصولًا بمنفذ (يرجع قيمة) |
| esp32pwm attached | صحيح إذا كان موصولًا بمنفذ |

## HX711 Arduino Library

### HX711

| Block | الوظيفة |
|---|---|
| new HX711 called hx711 | ينشئ كائن HX711 |
| hx711 is ready | صحيح إذا كان الميزان جاهزًا للقراءة (يرجع قيمة) |
| hx711 set gain gain (…) | كسب إشارة الميزان |
| hx711 read average times (…) | متوسط القيم الخام (يرجع قيمة) |
| hx711 get value times (…) | القيمة الخام مطروحًا منها الإزاحة (يرجع قيمة) |
| hx711 get units times (…) | الوزن المعاير (المتوسط) (يرجع قيمة) |
| hx711 tare times (…) | يصفّر الميزان |
| hx711 set scale scale (…) | يضبط معامل المعايرة |
| hx711 get scale | معامل معايرة الميزان (يرجع قيمة) |
| hx711 set offset offset (…) | يضبط قيمة الصفر |
| hx711 get offset | قيمة صفر الميزان (الإزاحة) (يرجع قيمة) |
| hx711 power down | يضع وحدة الميزان في وضع السكون |
| hx711 power up | يوقظ وحدة الميزان |

## Keypad

### Key

| Block | الوظيفة |
|---|---|
| new Key called key | ينشئ كائن Key |
| new Key called key user key char (…) | ينشئ كائن Key بالمنافذ أو الإعدادات التي تدخلها |
| key key update user key char (…) user state (…) user status (…) | يحدّث حالة مفتاح واحد في لوحة المفاتيح |

## LiquidCrystal

### LiquidCrystal

| Block | الوظيفة |
|---|---|
| new LiquidCrystal called liquidCrystal rs (…) enable (…) d0 (…) d1 (…) d2 (…) d3 (…) | ينشئ كائن LiquidCrystal بالمنافذ أو الإعدادات التي تدخلها |
| liquidCrystal begin cols (…) rows (…) | يهيّئ الجهاز؛ شغّله مرة في البداية |
| liquidCrystal clear | يمسح العرض |
| liquidCrystal home | المؤشر إلى الزاوية العلوية اليسرى |
| liquidCrystal print text (…) | يكتب نصًا |
| liquidCrystal set cursor (…) (…) | ينقل موضع الكتابة (العمود/x، السطر/y) |
| liquidCrystal cursor | يُظهر المؤشر |
| liquidCrystal no cursor | يخفي المؤشر |
| liquidCrystal blink | مؤشر وامض |
| liquidCrystal no blink | يوقف وميض المؤشر |
| liquidCrystal display | يعرض المحتوى على الشاشة (في LCD: يشغّل إظهار النص) |
| liquidCrystal no display | يخفي النص (المحتوى يبقى محفوظًا) |
| liquidCrystal autoscroll | يتمرر النص تلقائيًا أثناء الكتابة |
| liquidCrystal no autoscroll | يوقف التمرير التلقائي |
| liquidCrystal left to right | يُكتب النص من اليسار إلى اليمين |
| liquidCrystal right to left | يُكتب النص من اليمين إلى اليسار |
| liquidCrystal scroll display left | يزيح العرض إلى اليسار |
| liquidCrystal scroll display right | يزيح العرض إلى اليمين |
| liquidCrystal set row offsets row1 (…) row2 (…) row3 (…) row4 (…) | عنوان بداية كل سطر في LCD (متقدم) |

## LiquidCrystal_I2C

### LiquidCrystal_I2C

| Block | الوظيفة |
|---|---|
| new LiquidCrystal_I2C called liquidCrystal_I2C lcd Addr (…) lcd cols (…) lcd rows (…) | ينشئ كائن LiquidCrystal_I2C بالمنافذ أو الإعدادات التي تدخلها |
| liquidCrystal_I2C init | يهيّئ الجهاز؛ شغّله مرة في البداية |
| liquidCrystal_I2C begin cols (…) rows (…) | يهيّئ الجهاز؛ شغّله مرة في البداية |
| liquidCrystal_I2C clear | يمسح العرض |
| liquidCrystal_I2C home | المؤشر إلى الزاوية العلوية اليسرى |
| liquidCrystal_I2C no display | يخفي النص (المحتوى يبقى محفوظًا) |
| liquidCrystal_I2C display | يعرض المحتوى على الشاشة (في LCD: يشغّل إظهار النص) |
| liquidCrystal_I2C no blink | يوقف وميض المؤشر |
| liquidCrystal_I2C blink | مؤشر وامض |
| liquidCrystal_I2C no cursor | يخفي المؤشر |
| liquidCrystal_I2C cursor | يُظهر المؤشر |
| liquidCrystal_I2C scroll display left | يزيح العرض إلى اليسار |
| liquidCrystal_I2C scroll display right | يزيح العرض إلى اليمين |
| liquidCrystal_I2C left to right | يُكتب النص من اليسار إلى اليمين |
| liquidCrystal_I2C right to left | يُكتب النص من اليمين إلى اليسار |
| liquidCrystal_I2C shift increment | يتقدم المؤشر أثناء الكتابة |
| liquidCrystal_I2C shift decrement | يتراجع المؤشر أثناء الكتابة |
| liquidCrystal_I2C no backlight | يطفئ الإضاءة الخلفية |
| liquidCrystal_I2C backlight | يشغّل الإضاءة الخلفية |
| liquidCrystal_I2C autoscroll | يتمرر النص تلقائيًا أثناء الكتابة |
| liquidCrystal_I2C no autoscroll | يوقف التمرير التلقائي |
| liquidCrystal_I2C create char location (…) charmap (…) | يصنع حرفًا خاصًا لشاشة LCD |
| liquidCrystal_I2C set cursor (…) (…) | ينقل موضع الكتابة (العمود/x، السطر/y) |
| liquidCrystal_I2C print text (…) | يكتب نصًا |
| liquidCrystal_I2C blink on | يشغّل وميض المؤشر |
| liquidCrystal_I2C blink off | يوقف وميض المؤشر |
| liquidCrystal_I2C cursor on | يُظهر المؤشر |
| liquidCrystal_I2C cursor off | يخفي المؤشر |
| liquidCrystal_I2C set backlight new val (…) | تشغيل الإضاءة الخلفية أو إطفاؤها برقم |

## MPU6050_light

### MPU6050

| Block | الوظيفة |
|---|---|
| new MPU6050 called mpu6050 | ينشئ كائن MPU6050 |
| mpu6050 begin gyro config num (…) acc config num (…) | يهيّئ الجهاز؛ شغّله مرة في البداية (يرجع قيمة) |
| mpu6050 begin gyro config num (…) acc config num (…) | يهيّئ الجهاز؛ شغّله مرة في البداية |
| mpu6050 write data reg (…) data (…) | يكتب في مسجل الحساس (متقدم) (يرجع قيمة) |
| mpu6050 write data reg (…) data (…) | يكتب في مسجل الحساس (متقدم) |
| mpu6050 read data reg (…) | يقرأ مسجل الحساس (متقدم) (يرجع قيمة) |
| mpu6050 calc offsets is calc gyro (…) is calc acc (…) | يعاير الحساس (يجب أن يكون ثابتًا ومستويًا) |
| mpu6050 calc gyro offsets | يعاير الجيروسكوب (يجب أن يكون الحساس ثابتًا) |
| mpu6050 calc acc offsets | يعاير مقياس التسارع (يجب أن يكون الحساس ثابتًا) |
| mpu6050 set address addr (…) | يغيّر العنوان |
| mpu6050 get address | عنوان I2C للحساس (يرجع قيمة) |
| mpu6050 set gyro config config num (…) | يضبط مدى الجيروسكوب (يرجع قيمة) |
| mpu6050 set gyro config config num (…) | يضبط مدى الجيروسكوب |
| mpu6050 set acc config config num (…) | يضبط مدى مقياس التسارع (يرجع قيمة) |
| mpu6050 set acc config config num (…) | يضبط مدى مقياس التسارع |
| mpu6050 set gyro offsets x (…) y (…) z (…) | يضبط تصحيح الجيروسكوب |
| mpu6050 set acc offsets x (…) y (…) z (…) | يضبط تصحيح مقياس التسارع |
| mpu6050 set filter gyro coef gyro coeff (…) | يضبط وزن مرشح الجيروسكوب |
| mpu6050 set filter acc coef acc coeff (…) | يضبط وزن مرشح مقياس التسارع |
| mpu6050 get gyro xoffset | تصحيح الجيروسكوب X (يرجع قيمة) |
| mpu6050 get gyro yoffset | تصحيح الجيروسكوب Y (يرجع قيمة) |
| mpu6050 get gyro zoffset | تصحيح الجيروسكوب Z (يرجع قيمة) |
| mpu6050 get acc xoffset | تصحيح مقياس التسارع X (يرجع قيمة) |
| mpu6050 get acc yoffset | تصحيح مقياس التسارع Y (يرجع قيمة) |
| mpu6050 get acc zoffset | تصحيح مقياس التسارع Z (يرجع قيمة) |
| mpu6050 get filter gyro coef | وزن مرشح الجيروسكوب (يرجع قيمة) |
| mpu6050 get filter acc coef | وزن مرشح مقياس التسارع (يرجع قيمة) |
| mpu6050 get temp | الحرارة من الحساس (يرجع قيمة) |
| mpu6050 get acc x | التسارع على المحور X (يرجع قيمة) |
| mpu6050 get acc y | التسارع على المحور Y (يرجع قيمة) |
| mpu6050 get acc z | التسارع على المحور Z (يرجع قيمة) |
| mpu6050 get gyro x | سرعة الدوران حول المحور X (يرجع قيمة) |
| mpu6050 get gyro y | سرعة الدوران حول المحور Y (يرجع قيمة) |
| mpu6050 get gyro z | سرعة الدوران حول المحور Z (يرجع قيمة) |
| mpu6050 get acc angle x | الزاوية X من مقياس التسارع (يرجع قيمة) |
| mpu6050 get acc angle y | الزاوية Y من مقياس التسارع (يرجع قيمة) |
| mpu6050 get angle x | زاوية الميل X (يرجع قيمة) |
| mpu6050 get angle y | زاوية الميل Y (يرجع قيمة) |
| mpu6050 get angle z | زاوية الدوران Z (يرجع قيمة) |
| mpu6050 fetch data | يجلب أحدث البيانات الخام من الحساس |
| mpu6050 update | يحدّث القراءات؛ استدعه باستمرار داخل repeat forever |

## OneWire

### OneWire

| Block | الوظيفة |
|---|---|
| new OneWire called oneWire | ينشئ كائن OneWire |
| new OneWire called oneWire pin (…) | ينشئ كائن OneWire بالمنافذ أو الإعدادات التي تدخلها |
| oneWire reset | يعيد ضبط الأجهزة (يرجع قيمة) |
| oneWire write bit v (…) | يكتب بتًا واحدًا |
| oneWire read bit | يقرأ بتًا واحدًا (يرجع قيمة) |
| oneWire write v (…) power (…) | يكتب قيمة أو يرسلها |
| oneWire read | يقرأ البيانات (يرجع قيمة) |
| oneWire skip | يخاطب كل أجهزة 1-Wire |
| oneWire depower | يقطع تغذية ناقل 1-Wire |
| oneWire reset search | يعيد البحث عن الأجهزة من البداية |

## RTClib

### DateTime

| Block | الوظيفة |
|---|---|
| new DateTime called dateTime iso8601date (…) | ينشئ كائن DateTime بالمنافذ أو الإعدادات التي تدخلها |
| new DateTime called dateTime date (…) time (…) | ينشئ كائن DateTime بالمنافذ أو الإعدادات التي تدخلها |
| new DateTime called dateTime year (…) month (…) day (…) | ينشئ كائن DateTime بالمنافذ أو الإعدادات التي تدخلها |
| dateTime is valid | صحيح إذا كان التاريخ والوقت صالحين (يرجع قيمة) |
| dateTime year | السنة (يرجع قيمة) |
| dateTime month | الشهر (يرجع قيمة) |
| dateTime day | اليوم من الشهر (يرجع قيمة) |
| dateTime hour | الساعة (0-23) (يرجع قيمة) |
| dateTime twelve hour | الساعة بنظام 12 (يرجع قيمة) |
| dateTime isPM | صحيح إذا كان الوقت بعد الظهر (يرجع قيمة) |
| dateTime minute | الدقيقة (يرجع قيمة) |
| dateTime second | الثانية (يرجع قيمة) |
| dateTime day of the week | يوم الأسبوع (0 = الأحد) (يرجع قيمة) |
| dateTime secondstime | الثواني منذ سنة 2000 (يرجع قيمة) |
| dateTime unixtime | الثواني منذ 1970 (يرجع قيمة) |
| dateTime timestamp opt (…) | الوقت كنص (يرجع قيمة) |

### TimeSpan

| Block | الوظيفة |
|---|---|
| new TimeSpan called timeSpan copy (…) | ينشئ كائن TimeSpan بالمنافذ أو الإعدادات التي تدخلها |
| new TimeSpan called timeSpan days (…) hours (…) minutes (…) seconds (…) | ينشئ كائن TimeSpan بالمنافذ أو الإعدادات التي تدخلها |
| timeSpan days | عدد الأيام في المدة (يرجع قيمة) |
| timeSpan hours | عدد الساعات في المدة (يرجع قيمة) |
| timeSpan minutes | عدد الدقائق في المدة (يرجع قيمة) |
| timeSpan seconds | عدد الثواني في المدة (يرجع قيمة) |
| timeSpan totalseconds | المدة الكلية بالثواني (يرجع قيمة) |

### RTC_DS1307

| Block | الوظيفة |
|---|---|
| new RTC_DS1307 called rTC_DS1307 | ينشئ كائن RTC_DS1307 |
| rTC_DS1307 begin | يهيّئ الجهاز؛ شغّله مرة في البداية (يرجع قيمة) |
| rTC_DS1307 begin | يهيّئ الجهاز؛ شغّله مرة في البداية |
| rTC_DS1307 adjust dt (…) | يضبط وقت الساعة |
| rTC_DS1307 isrunning | صحيح (ليس 0) إذا كانت الساعة تعمل (يرجع قيمة) |
| rTC_DS1307 read sqw pin mode | وضع منفذ الموجة المربعة (يرجع قيمة) |
| rTC_DS1307 write sqw pin mode mode (…) | يضبط منفذ الموجة المربعة |
| rTC_DS1307 readnvram address (…) | يقرأ الذاكرة الاحتياطية للساعة (يرجع قيمة) |
| rTC_DS1307 writenvram address (…) data (…) | يكتب في الذاكرة الاحتياطية للساعة |

### RTC_DS3231

| Block | الوظيفة |
|---|---|
| new RTC_DS3231 called rTC_DS3231 | ينشئ كائن RTC_DS3231 |
| rTC_DS3231 begin | يهيّئ الجهاز؛ شغّله مرة في البداية (يرجع قيمة) |
| rTC_DS3231 begin | يهيّئ الجهاز؛ شغّله مرة في البداية |
| rTC_DS3231 adjust dt (…) | يضبط وقت الساعة |
| rTC_DS3231 read sqw pin mode | وضع منفذ الموجة المربعة (يرجع قيمة) |
| rTC_DS3231 write sqw pin mode mode (…) | يضبط منفذ الموجة المربعة |
| rTC_DS3231 set alarm1 dt (…) alarm mode (…) | يضبط المنبه 1 (يرجع قيمة) |
| rTC_DS3231 set alarm1 dt (…) alarm mode (…) | يضبط المنبه 1 |
| rTC_DS3231 set alarm2 dt (…) alarm mode (…) | يضبط المنبه 2 (يرجع قيمة) |
| rTC_DS3231 set alarm2 dt (…) alarm mode (…) | يضبط المنبه 2 |
| rTC_DS3231 disable alarm alarm num (…) | يعطّل منبهًا |
| rTC_DS3231 clear alarm alarm num (…) | يمسح علامة المنبه |
| rTC_DS3231 alarm fired alarm num (…) | صحيح إذا رنّ المنبه (يرجع قيمة) |
| rTC_DS3231 alarm fired alarm num (…) | صحيح إذا رنّ المنبه |
| rTC_DS3231 get temperature | حرارة شريحة الساعة (يرجع قيمة) |
| rTC_DS3231 lost power | صحيح إذا انقطعت الطاقة عن الساعة (يجب ضبطها من جديد) (يرجع قيمة) |
| rTC_DS3231 enable32 k | يشغّل خرج 32 kHz |
| rTC_DS3231 disable32 k | يطفئ خرج 32 kHz |
| rTC_DS3231 is enabled32 k | صحيح إذا كان خرج 32 kHz مفعّلًا (يرجع قيمة) |

### RTC_PCF8523

| Block | الوظيفة |
|---|---|
| new RTC_PCF8523 called rTC_PCF8523 | ينشئ كائن RTC_PCF8523 |
| rTC_PCF8523 begin | يهيّئ الجهاز؛ شغّله مرة في البداية (يرجع قيمة) |
| rTC_PCF8523 begin | يهيّئ الجهاز؛ شغّله مرة في البداية |
| rTC_PCF8523 adjust dt (…) | يضبط وقت الساعة |
| rTC_PCF8523 isrunning | صحيح (ليس 0) إذا كانت الساعة تعمل (يرجع قيمة) |
| rTC_PCF8523 read sqw pin mode | وضع منفذ الموجة المربعة (يرجع قيمة) |
| rTC_PCF8523 write sqw pin mode mode (…) | يضبط منفذ الموجة المربعة |
| rTC_PCF8523 lost power | صحيح إذا انقطعت الطاقة عن الساعة (يجب ضبطها من جديد) (يرجع قيمة) |
| rTC_PCF8523 initialized | صحيح إذا سبق ضبط الساعة (يرجع قيمة) |
| rTC_PCF8523 initialized | صحيح إذا سبق ضبط الساعة |
| rTC_PCF8523 enable second timer | يشغّل مؤقت كل ثانية |
| rTC_PCF8523 disable second timer | يوقف مؤقت كل ثانية |
| rTC_PCF8523 enable countdown timer clk freq (…) num periods (…) low pulse width (…) | يشغّل مؤقت العد التنازلي |
| rTC_PCF8523 disable countdown timer | يوقف مؤقت العد التنازلي |
| rTC_PCF8523 deconfigure all timers | يوقف كل مؤقتات الساعة |
| rTC_PCF8523 calibrate mode (…) offset (…) | يصحح دقة الساعة |

### RTC_PCF8563

| Block | الوظيفة |
|---|---|
| new RTC_PCF8563 called rTC_PCF8563 | ينشئ كائن RTC_PCF8563 |
| rTC_PCF8563 begin | يهيّئ الجهاز؛ شغّله مرة في البداية (يرجع قيمة) |
| rTC_PCF8563 begin | يهيّئ الجهاز؛ شغّله مرة في البداية |
| rTC_PCF8563 adjust dt (…) | يضبط وقت الساعة |
| rTC_PCF8563 isrunning | صحيح (ليس 0) إذا كانت الساعة تعمل (يرجع قيمة) |
| rTC_PCF8563 read sqw pin mode | وضع منفذ الموجة المربعة (يرجع قيمة) |
| rTC_PCF8563 write sqw pin mode mode (…) | يضبط منفذ الموجة المربعة |
| rTC_PCF8563 lost power | صحيح إذا انقطعت الطاقة عن الساعة (يجب ضبطها من جديد) (يرجع قيمة) |

## Servo

### Servo

| Block | الوظيفة |
|---|---|
| new Servo called servo | ينشئ كائن Servo |
| servo attach pin (…) min (…) max (…) | يوصل محرك السيرفو بالمنفذ (يرجع قيمة) |
| servo attach pin (…) min (…) max (…) | يوصل محرك السيرفو بالمنفذ |
| servo detach | يفصل السيرفو عن المنفذ |
| servo write value (…) | يكتب قيمة أو يرسلها |
| servo read | يقرأ البيانات (يرجع قيمة) |
| servo attached | صحيح إذا كان موصولًا بمنفذ (يرجع قيمة) |
| servo attached | صحيح إذا كان موصولًا بمنفذ |
| servo write microseconds value (…) | يضبط السيرفو بعرض النبضة |
| servo read microseconds | عرض نبضة السيرفو الحالي (يرجع قيمة) |

## Stepper

### Stepper

| Block | الوظيفة |
|---|---|
| new Stepper called stepper number of steps (…) motor pin 1 (…) motor pin 2 (…) | ينشئ كائن Stepper بالمنافذ أو الإعدادات التي تدخلها |
| new Stepper called stepper number of steps (…) motor pin 1 (…) motor pin 2 (…) motor pin 3 (…) motor pin 4 (…) | ينشئ كائن Stepper بالمنافذ أو الإعدادات التي تدخلها |
| new Stepper called stepper number of steps (…) motor pin 1 (…) motor pin 2 (…) motor pin 3 (…) motor pin 4 (…) motor pin 5 (…) | ينشئ كائن Stepper بالمنافذ أو الإعدادات التي تدخلها |
| stepper step number of steps (…) | يدور بعدد من الخطوات (السالب = عكسي) |
| stepper set speed what speed (…) | يضبط السرعة |
| stepper version | إصدار المكتبة (يرجع قيمة) |

## TM1637

### TM1637Display

| Block | الوظيفة |
|---|---|
| new TM1637Display called tm1637Display pin clk (…) pinDIO (…) | ينشئ كائن TM1637Display بالمنافذ أو الإعدادات التي تدخلها |
| tm1637Display set brightness brightness (…) on (…) | يضبط السطوع |
| tm1637Display clear | يمسح العرض |
| tm1637Display show number dec num (…) leading zero (…) | يعرض عددًا عشريًا |
| tm1637Display show number dec ex num (…) dots (…) | يعرض عددًا مع نقاط أو نقطتين رأسيتين |
| tm1637Display show number hex ex num (…) dots (…) | يعرض عددًا ست عشريًا |
| tm1637Display encode digit digit (…) | نمط المقاطع لرقم واحد (يرجع قيمة) |

## PubSubClient

### PubSubClient

| Block | الوظيفة |
|---|---|
| new PubSubClient called pubSubClient | ينشئ كائن PubSubClient |
| new PubSubClient called pubSubClient client (…) | ينشئ كائن PubSubClient بالمنافذ أو الإعدادات التي تدخلها |
| new PubSubClient called pubSubClient (…) (…) client (…) | ينشئ كائن PubSubClient بالمنافذ أو الإعدادات التي تدخلها |
| pubSubClient connect id (…) user (…) pass (…) | يتصل بخادم MQTT (يرجع قيمة) |
| pubSubClient connect id (…) user (…) pass (…) | يتصل بخادم MQTT |
| pubSubClient disconnect | يقطع الاتصال |
| pubSubClient publish topic (…) payload (…) retained (…) | يرسل رسالة MQTT (يرجع قيمة) |
| pubSubClient publish topic (…) payload (…) retained (…) | يرسل رسالة MQTT |
| pubSubClient publish P topic (…) payload (…) retained (…) | يرسل رسالة MQTT من ذاكرة البرنامج (يرجع قيمة) |
| pubSubClient publish P topic (…) payload (…) retained (…) | يرسل رسالة MQTT من ذاكرة البرنامج |
| pubSubClient begin publish topic (…) plength (…) retained (…) | يبدأ إرسال رسالة MQTT طويلة (يرجع قيمة) |
| pubSubClient begin publish topic (…) plength (…) retained (…) | يبدأ إرسال رسالة MQTT طويلة |
| pubSubClient end publish | ينهي إرسال رسالة طويلة (يرجع قيمة) |
| pubSubClient subscribe topic (…) qos (…) | يشترك في موضوع MQTT (يرجع قيمة) |
| pubSubClient subscribe topic (…) qos (…) | يشترك في موضوع MQTT |
| pubSubClient unsubscribe topic (…) | يلغي الاشتراك في موضوع (يرجع قيمة) |
| pubSubClient unsubscribe topic (…) | يلغي الاشتراك في موضوع |
| pubSubClient loop | يحافظ على اتصال MQTT؛ استدعه باستمرار داخل repeat forever (يرجع قيمة) |
| pubSubClient loop | يحافظ على اتصال MQTT؛ استدعه باستمرار داخل repeat forever |
| pubSubClient connected | صحيح إذا كان الاتصال قائمًا (يرجع قيمة) |
| pubSubClient connected | صحيح إذا كان الاتصال قائمًا |
| pubSubClient set server domain (…) port (…) | عنوان خادم MQTT ومنفذه |
| pubSubClient set client client (…) | يحدد اتصال الشبكة المستخدم لـ MQTT |
| pubSubClient set stream stream (…) | مجرى وجهة محتوى الرسائل الواردة |
| pubSubClient set keep alive keep alive (…) | فاصل نبض اتصال MQTT |
| pubSubClient set buffer size size (…) | حجم مخزن رسائل MQTT (يرجع قيمة) |
| pubSubClient set buffer size size (…) | حجم مخزن رسائل MQTT |
| pubSubClient set socket timeout timeout (…) | مهلة انتظار الشبكة |

## MFRC522

### MFRC522

| Block | الوظيفة |
|---|---|
| new MFRC522 called mfrc522 | ينشئ كائن MFRC522 |
| new MFRC522 called mfrc522 reset power down pin (…) | ينشئ كائن MFRC522 بالمنافذ أو الإعدادات التي تدخلها |
| new MFRC522 called mfrc522 chip select pin (…) reset power down pin (…) | ينشئ كائن MFRC522 بالمنافذ أو الإعدادات التي تدخلها |
| mfrc522 PCD Write register reg (…) value (…) | يكتب في مسجل القارئ (متقدم) |
| mfrc522 PCD Read register reg (…) | يقرأ مسجل القارئ (متقدم) (يرجع قيمة) |
| mfrc522 PCD Set register bit mask reg (…) mask (…) | يشغّل بتات في مسجل القارئ (متقدم) |
| mfrc522 PCD Clear register bit mask reg (…) mask (…) | يطفئ بتات في مسجل القارئ (متقدم) |
| mfrc522 PCD Init chip select pin (…) reset power down pin (…) | يهيّئ القارئ؛ شغّله مرة في البداية |
| mfrc522 PCD Reset | يعيد ضبط القارئ |
| mfrc522 PCD Antenna on | يشغّل هوائي القارئ |
| mfrc522 PCD Antenna off | يطفئ هوائي القارئ |
| mfrc522 PCD Get antenna gain | يقرأ كسب الهوائي (يرجع قيمة) |
| mfrc522 PCD Set antenna gain mask (…) | يضبط كسب الهوائي |
| mfrc522 PCD Perform self test | فحص ذاتي للقارئ؛ صحيح إذا نجح (يرجع قيمة) |
| mfrc522 PCD Soft power down | يضع القارئ في وضع السكون |
| mfrc522 PCD Soft power up | يوقظ القارئ |
| mfrc522 PICC Select uid (…) valid bits (…) | يختار بطاقة للتخاطب معها (يرجع قيمة) |
| mfrc522 PICC Halt a | يضع البطاقة في السكون بعد قراءتها (يرجع قيمة) |
| mfrc522 PCD Authenticate command (…) block addr (…) key (…) uid (…) | يسجل الدخول إلى قطاع البطاقة بمفتاح (يرجع قيمة) |
| mfrc522 PCD Stop crypto1 | ينهي الجلسة المشفرة بعد تسجيل الدخول |
| mfrc522 MIFARE Increment block addr (…) delta (…) | يضيف إلى القيمة المخزنة في كتلة البطاقة (يرجع قيمة) |
| mfrc522 MIFARE Set value block addr (…) value (…) | يكتب عددًا في كتلة البطاقة (يرجع قيمة) |
| mfrc522 Get status code name code (…) | الاسم النصي لرمز الحالة |
| mfrc522 PICC Get type sak (…) | نوع البطاقة (رقم) (يرجع قيمة) |
| mfrc522 PICC Get type name type (…) | اسم نوع البطاقة |
| mfrc522 PCD Dump version to serial | يطبع إصدار شريحة القارئ في Serial |
| mfrc522 PICC Dump to serial uid (…) | يطبع معلومات البطاقة ومحتواها |
| mfrc522 PICC Dump details to serial uid (…) | يطبع معلومات البطاقة في Serial |
| mfrc522 PICC Dump mifare classic to serial uid (…) picc type (…) key (…) | يطبع كامل محتوى MIFARE Classic |
| mfrc522 PICC Dump mifare classic sector to serial uid (…) key (…) sector (…) | يطبع قطاعًا واحدًا من بطاقة MIFARE Classic |
| mfrc522 PICC Dump mifare ultralight to serial | يطبع محتوى MIFARE Ultralight |
| mfrc522 MIFARE Open uid backdoor log errors (…) | يفتح وصولًا خاصًا في البطاقة المنسوخة لتغيير UID (متقدم، قد يتلف البطاقة) (يرجع قيمة) |
| mfrc522 MIFARE Open uid backdoor log errors (…) | يفتح وصولًا خاصًا في البطاقة المنسوخة لتغيير UID (متقدم، قد يتلف البطاقة) |
| mfrc522 MIFARE Unbrick uid sector log errors (…) | يصلح قطاع UID التالف في بطاقة منسوخة (متقدم) (يرجع قيمة) |
| mfrc522 MIFARE Unbrick uid sector log errors (…) | يصلح قطاع UID التالف في بطاقة منسوخة (متقدم) |
| mfrc522 PICC Is new card present | صحيح إذا قُرِّبت بطاقة جديدة (يرجع قيمة) |
| mfrc522 PICC Read card serial | يقرأ UID البطاقة؛ صحيح إذا نجح (يرجع قيمة) |

### MFRC522Extended

| Block | الوظيفة |
|---|---|
| new MFRC522Extended called mfrc522Extended | ينشئ كائن MFRC522Extended |
| new MFRC522Extended called mfrc522Extended rst (…) | ينشئ كائن MFRC522Extended بالمنافذ أو الإعدادات التي تدخلها |
| new MFRC522Extended called mfrc522Extended ss (…) rst (…) | ينشئ كائن MFRC522Extended بالمنافذ أو الإعدادات التي تدخلها |
| mfrc522Extended PCD Write register reg (…) value (…) | يكتب في مسجل القارئ (متقدم) |
| mfrc522Extended PCD Read register reg (…) | يقرأ مسجل القارئ (متقدم) (يرجع قيمة) |
| mfrc522Extended PCD Set register bit mask reg (…) mask (…) | يشغّل بتات في مسجل القارئ (متقدم) |
| mfrc522Extended PCD Clear register bit mask reg (…) mask (…) | يطفئ بتات في مسجل القارئ (متقدم) |
| mfrc522Extended PCD Init chip select pin (…) reset power down pin (…) | يهيّئ القارئ؛ شغّله مرة في البداية |
| mfrc522Extended PCD Reset | يعيد ضبط القارئ |
| mfrc522Extended PCD Antenna on | يشغّل هوائي القارئ |
| mfrc522Extended PCD Antenna off | يطفئ هوائي القارئ |
| mfrc522Extended PCD Get antenna gain | يقرأ كسب الهوائي (يرجع قيمة) |
| mfrc522Extended PCD Set antenna gain mask (…) | يضبط كسب الهوائي |
| mfrc522Extended PCD Perform self test | فحص ذاتي للقارئ؛ صحيح إذا نجح (يرجع قيمة) |
| mfrc522Extended PCD Soft power down | يضع القارئ في وضع السكون |
| mfrc522Extended PCD Soft power up | يوقظ القارئ |
| mfrc522Extended PICC Select uid (…) valid bits (…) | يختار بطاقة للتخاطب معها (يرجع قيمة) |
| mfrc522Extended PICC Halt a | يضع البطاقة في السكون بعد قراءتها (يرجع قيمة) |
| mfrc522Extended PICC PPS send bit rate (…) receive bit rate (…) | يتفق مع البطاقة على سرعة الاتصال (يرجع قيمة) |
| mfrc522Extended TCL Transceive send (…) back (…) | يرسل ويستقبل بيانات ISO 14443-4 (يرجع قيمة) |
| mfrc522Extended TCL TransceiveRBlock tag (…) ack (…) | يرسل كتلة تأكيد ISO 14443-4 (يرجع قيمة) |
| mfrc522Extended TCL Deselect tag (…) | يحرر بطاقة ISO 14443-4 (يرجع قيمة) |
| mfrc522Extended PCD Authenticate command (…) block addr (…) key (…) uid (…) | يسجل الدخول إلى قطاع البطاقة بمفتاح (يرجع قيمة) |
| mfrc522Extended PCD Stop crypto1 | ينهي الجلسة المشفرة بعد تسجيل الدخول |
| mfrc522Extended MIFARE Increment block addr (…) delta (…) | يضيف إلى القيمة المخزنة في كتلة البطاقة (يرجع قيمة) |
| mfrc522Extended MIFARE Set value block addr (…) value (…) | يكتب عددًا في كتلة البطاقة (يرجع قيمة) |
| mfrc522Extended Get status code name code (…) | الاسم النصي لرمز الحالة |
| mfrc522Extended PICC Get type tag (…) | نوع البطاقة (رقم) (يرجع قيمة) |
| mfrc522Extended PICC Get type name type (…) | اسم نوع البطاقة |
| mfrc522Extended PCD Dump version to serial | يطبع إصدار شريحة القارئ في Serial |
| mfrc522Extended PICC Dump to serial tag (…) | يطبع معلومات البطاقة ومحتواها |
| mfrc522Extended PICC Dump details to serial tag (…) | يطبع معلومات البطاقة في Serial |
| mfrc522Extended PICC Dump mifare classic to serial uid (…) picc type (…) key (…) | يطبع كامل محتوى MIFARE Classic |
| mfrc522Extended PICC Dump mifare classic sector to serial uid (…) key (…) sector (…) | يطبع قطاعًا واحدًا من بطاقة MIFARE Classic |
| mfrc522Extended PICC Dump mifare ultralight to serial | يطبع محتوى MIFARE Ultralight |
| mfrc522Extended PICC DumpISO14443 4 tag (…) | يطبع معلومات بطاقة ISO 14443-4 |
| mfrc522Extended MIFARE Open uid backdoor log errors (…) | يفتح وصولًا خاصًا في البطاقة المنسوخة لتغيير UID (متقدم، قد يتلف البطاقة) (يرجع قيمة) |
| mfrc522Extended MIFARE Open uid backdoor log errors (…) | يفتح وصولًا خاصًا في البطاقة المنسوخة لتغيير UID (متقدم، قد يتلف البطاقة) |
| mfrc522Extended MIFARE Unbrick uid sector log errors (…) | يصلح قطاع UID التالف في بطاقة منسوخة (متقدم) (يرجع قيمة) |
| mfrc522Extended MIFARE Unbrick uid sector log errors (…) | يصلح قطاع UID التالف في بطاقة منسوخة (متقدم) |
| mfrc522Extended PICC Is new card present | صحيح إذا قُرِّبت بطاقة جديدة (يرجع قيمة) |
| mfrc522Extended PICC Read card serial | يقرأ UID البطاقة؛ صحيح إذا نجح (يرجع قيمة) |
