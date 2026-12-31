# Library block tutorial

Blocks of the libraries bundled with the app, read by the same library reader as the editor. The version on your server may differ slightly.

## How to use

1. Press **Libraries**, search, then **Add**. The blocks appear at the end of the block list.
2. Put the **new … called …** block under **when Arduino starts**. Ready-made objects (such as IrReceiver) need none.
3. Run the setup block (**begin** or **init**) once.
4. Use the other blocks. Round blocks give a value, six-sided ones give true or false.

Blocks marked "advanced" are for people who have read the library documentation.

## Adafruit GFX Library

### Adafruit_GFX

| Block | What it does |
|---|---|
| new Adafruit_GFX called gfx w (…) h (…) | Creates an Adafruit_GFX object with the given pins or settings |
| gfx draw pixel x (…) y (…) color (…) | Draws one pixel |
| gfx start write | Starts a drawing batch |
| gfx write pixel x (…) y (…) color (…) | Pixel (in a batch) |
| gfx write fill rect x (…) y (…) w (…) h (…) color (…) | Filled box (in a batch) |
| gfx write fastVLine x (…) y (…) h (…) color (…) | Vertical line (in a batch) |
| gfx write fastHLine x (…) y (…) w (…) color (…) | Horizontal line (in a batch) |
| gfx write line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | Line (in a batch) |
| gfx end write | Ends the drawing batch |
| gfx clear display | Clears the screen buffer |
| gfx display | Shows the content (LCD: turns text on) |
| gfx set rotation r (…) | Rotates the screen (0-3) |
| gfx invert display i (…) | Inverts colours |
| gfx draw fastVLine x (…) y (…) h (…) color (…) | Draws a vertical line |
| gfx draw fastHLine x (…) y (…) w (…) color (…) | Draws a horizontal line |
| gfx fill rect x (…) y (…) w (…) h (…) color (…) | Filled box |
| gfx fill screen color (…) | Fills the whole screen |
| gfx draw line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | Draws a line |
| gfx draw rect x (…) y (…) w (…) h (…) color (…) | Draws a box |
| gfx draw circle x0 (…) y0 (…) r (…) color (…) | Draws a circle |
| gfx draw circle helper x0 (…) y0 (…) r (…) cornername (…) color (…) | Draws a quarter-circle arc (helper) |
| gfx fill circle x0 (…) y0 (…) r (…) color (…) | Filled circle |
| gfx fill circle helper x0 (…) y0 (…) r (…) cornername (…) delta (…) color (…) | Fills part of a circle (helper) |
| gfx fill quarter circle x0 (…) y0 (…) r (…) corners (…) color (…) | Filled quarter circle |
| gfx draw ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | Draws an ellipse |
| gfx fill ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | Filled ellipse |
| gfx draw triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | Draws a triangle |
| gfx fill triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | Filled triangle |
| gfx draw round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | Draws a rounded box |
| gfx fill round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | Filled rounded box |
| gfx draw rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | Draws a rotated box |
| gfx fill rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | Filled rotated box |
| gfx draw char x (…) y (…) c (…) color (…) bg (…) size (…) | Draws one character |
| gfx set text size sx (…) sy (…) | Text size |
| gfx set font | Chooses a font |
| gfx decodeUTF8 c (…) | Decodes a UTF-8 text byte (returns a value) |
| gfx get text size x | Horizontal text scale (returns a value) |
| gfx get text size y | Vertical text scale (returns a value) |
| gfx set cursor x (…) y (…) | Moves the cursor (column/x, row/y) |
| gfx set cursor x x (…) | Cursor x |
| gfx set cursor y y (…) | Cursor y |

### Adafruit_GFX_Button

| Block | What it does |
|---|---|
| new Adafruit_GFX_Button called gFX_Button | Creates an Adafruit_GFX_Button object |
| gFX_Button draw button inverted (…) | Draws the button |
| gFX_Button contains x (…) y (…) | True if point (x,y) is inside the button (returns a value) |
| gFX_Button contains x (…) y (…) | True if point (x,y) is inside the button |
| gFX_Button press p (…) | Tells the button whether it is pressed |
| gFX_Button just pressed | True just as the press starts (returns a value) |
| gFX_Button just released | True just as it is released (returns a value) |
| gFX_Button is pressed | True while the screen button is pressed (returns a value) |
| gFX_Button get label | Button label (returns a value) |
| gFX_Button set label label (…) | Changes the label |

### GFXcanvas1

| Block | What it does |
|---|---|
| new GFXcanvas1 called gfXcanvas1 w (…) h (…) | Creates a GFXcanvas1 object with the given pins or settings |
| gfXcanvas1 draw pixel x (…) y (…) color (…) | Draws one pixel |
| gfXcanvas1 fill screen color (…) | Fills the whole screen |
| gfXcanvas1 draw fastVLine x (…) y (…) h (…) color (…) | Draws a vertical line |
| gfXcanvas1 draw fastHLine x (…) y (…) w (…) color (…) | Draws a horizontal line |
| gfXcanvas1 get pixel x (…) y (…) | Reads the pixel at (x,y) (returns a value) |
| gfXcanvas1 start write | Starts a drawing batch |
| gfXcanvas1 write pixel x (…) y (…) color (…) | Pixel (in a batch) |
| gfXcanvas1 write fill rect x (…) y (…) w (…) h (…) color (…) | Filled box (in a batch) |
| gfXcanvas1 write fastVLine x (…) y (…) h (…) color (…) | Vertical line (in a batch) |
| gfXcanvas1 write fastHLine x (…) y (…) w (…) color (…) | Horizontal line (in a batch) |
| gfXcanvas1 write line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | Line (in a batch) |
| gfXcanvas1 end write | Ends the drawing batch |
| gfXcanvas1 clear display | Clears the screen buffer |
| gfXcanvas1 display | Shows the content (LCD: turns text on) |
| gfXcanvas1 set rotation r (…) | Rotates the screen (0-3) |
| gfXcanvas1 invert display i (…) | Inverts colours |
| gfXcanvas1 fill rect x (…) y (…) w (…) h (…) color (…) | Filled box |
| gfXcanvas1 draw line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | Draws a line |
| gfXcanvas1 draw rect x (…) y (…) w (…) h (…) color (…) | Draws a box |
| gfXcanvas1 draw circle x0 (…) y0 (…) r (…) color (…) | Draws a circle |
| gfXcanvas1 draw circle helper x0 (…) y0 (…) r (…) cornername (…) color (…) | Draws a quarter-circle arc (helper) |
| gfXcanvas1 fill circle x0 (…) y0 (…) r (…) color (…) | Filled circle |
| gfXcanvas1 fill circle helper x0 (…) y0 (…) r (…) cornername (…) delta (…) color (…) | Fills part of a circle (helper) |
| gfXcanvas1 fill quarter circle x0 (…) y0 (…) r (…) corners (…) color (…) | Filled quarter circle |
| gfXcanvas1 draw ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | Draws an ellipse |
| gfXcanvas1 fill ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | Filled ellipse |
| gfXcanvas1 draw triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | Draws a triangle |
| gfXcanvas1 fill triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | Filled triangle |
| gfXcanvas1 draw round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | Draws a rounded box |
| gfXcanvas1 fill round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | Filled rounded box |
| gfXcanvas1 draw rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | Draws a rotated box |
| gfXcanvas1 fill rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | Filled rotated box |
| gfXcanvas1 draw char x (…) y (…) c (…) color (…) bg (…) size (…) | Draws one character |
| gfXcanvas1 set text size sx (…) sy (…) | Text size |
| gfXcanvas1 set font | Chooses a font |
| gfXcanvas1 decodeUTF8 c (…) | Decodes a UTF-8 text byte (returns a value) |
| gfXcanvas1 get text size x | Horizontal text scale (returns a value) |
| gfXcanvas1 get text size y | Vertical text scale (returns a value) |
| gfXcanvas1 set cursor x (…) y (…) | Moves the cursor (column/x, row/y) |
| gfXcanvas1 set cursor x x (…) | Cursor x |

### GFXcanvas8

| Block | What it does |
|---|---|
| new GFXcanvas8 called gfXcanvas8 w (…) h (…) | Creates a GFXcanvas8 object with the given pins or settings |
| gfXcanvas8 draw pixel x (…) y (…) color (…) | Draws one pixel |
| gfXcanvas8 fill screen color (…) | Fills the whole screen |
| gfXcanvas8 draw fastVLine x (…) y (…) h (…) color (…) | Draws a vertical line |
| gfXcanvas8 draw fastHLine x (…) y (…) w (…) color (…) | Draws a horizontal line |
| gfXcanvas8 get pixel x (…) y (…) | Reads the pixel at (x,y) (returns a value) |
| gfXcanvas8 start write | Starts a drawing batch |
| gfXcanvas8 write pixel x (…) y (…) color (…) | Pixel (in a batch) |
| gfXcanvas8 write fill rect x (…) y (…) w (…) h (…) color (…) | Filled box (in a batch) |
| gfXcanvas8 write fastVLine x (…) y (…) h (…) color (…) | Vertical line (in a batch) |
| gfXcanvas8 write fastHLine x (…) y (…) w (…) color (…) | Horizontal line (in a batch) |
| gfXcanvas8 write line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | Line (in a batch) |
| gfXcanvas8 end write | Ends the drawing batch |
| gfXcanvas8 clear display | Clears the screen buffer |
| gfXcanvas8 display | Shows the content (LCD: turns text on) |
| gfXcanvas8 set rotation r (…) | Rotates the screen (0-3) |
| gfXcanvas8 invert display i (…) | Inverts colours |
| gfXcanvas8 fill rect x (…) y (…) w (…) h (…) color (…) | Filled box |
| gfXcanvas8 draw line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | Draws a line |
| gfXcanvas8 draw rect x (…) y (…) w (…) h (…) color (…) | Draws a box |
| gfXcanvas8 draw circle x0 (…) y0 (…) r (…) color (…) | Draws a circle |
| gfXcanvas8 draw circle helper x0 (…) y0 (…) r (…) cornername (…) color (…) | Draws a quarter-circle arc (helper) |
| gfXcanvas8 fill circle x0 (…) y0 (…) r (…) color (…) | Filled circle |
| gfXcanvas8 fill circle helper x0 (…) y0 (…) r (…) cornername (…) delta (…) color (…) | Fills part of a circle (helper) |
| gfXcanvas8 fill quarter circle x0 (…) y0 (…) r (…) corners (…) color (…) | Filled quarter circle |
| gfXcanvas8 draw ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | Draws an ellipse |
| gfXcanvas8 fill ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | Filled ellipse |
| gfXcanvas8 draw triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | Draws a triangle |
| gfXcanvas8 fill triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | Filled triangle |
| gfXcanvas8 draw round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | Draws a rounded box |
| gfXcanvas8 fill round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | Filled rounded box |
| gfXcanvas8 draw rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | Draws a rotated box |
| gfXcanvas8 fill rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | Filled rotated box |
| gfXcanvas8 draw char x (…) y (…) c (…) color (…) bg (…) size (…) | Draws one character |
| gfXcanvas8 set text size sx (…) sy (…) | Text size |
| gfXcanvas8 set font | Chooses a font |
| gfXcanvas8 decodeUTF8 c (…) | Decodes a UTF-8 text byte (returns a value) |
| gfXcanvas8 get text size x | Horizontal text scale (returns a value) |
| gfXcanvas8 get text size y | Vertical text scale (returns a value) |
| gfXcanvas8 set cursor x (…) y (…) | Moves the cursor (column/x, row/y) |
| gfXcanvas8 set cursor x x (…) | Cursor x |

### GFXcanvas16

| Block | What it does |
|---|---|
| new GFXcanvas16 called gfXcanvas16 w (…) h (…) | Creates a GFXcanvas16 object with the given pins or settings |
| gfXcanvas16 draw pixel x (…) y (…) color (…) | Draws one pixel |
| gfXcanvas16 fill screen color (…) | Fills the whole screen |
| gfXcanvas16 byte swap | Swaps colour byte order |
| gfXcanvas16 draw fastVLine x (…) y (…) h (…) color (…) | Draws a vertical line |
| gfXcanvas16 draw fastHLine x (…) y (…) w (…) color (…) | Draws a horizontal line |
| gfXcanvas16 get pixel x (…) y (…) | Reads the pixel at (x,y) (returns a value) |
| gfXcanvas16 start write | Starts a drawing batch |
| gfXcanvas16 write pixel x (…) y (…) color (…) | Pixel (in a batch) |
| gfXcanvas16 write fill rect x (…) y (…) w (…) h (…) color (…) | Filled box (in a batch) |
| gfXcanvas16 write fastVLine x (…) y (…) h (…) color (…) | Vertical line (in a batch) |
| gfXcanvas16 write fastHLine x (…) y (…) w (…) color (…) | Horizontal line (in a batch) |
| gfXcanvas16 write line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | Line (in a batch) |
| gfXcanvas16 end write | Ends the drawing batch |
| gfXcanvas16 clear display | Clears the screen buffer |
| gfXcanvas16 display | Shows the content (LCD: turns text on) |
| gfXcanvas16 set rotation r (…) | Rotates the screen (0-3) |
| gfXcanvas16 invert display i (…) | Inverts colours |
| gfXcanvas16 fill rect x (…) y (…) w (…) h (…) color (…) | Filled box |
| gfXcanvas16 draw line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | Draws a line |
| gfXcanvas16 draw rect x (…) y (…) w (…) h (…) color (…) | Draws a box |
| gfXcanvas16 draw circle x0 (…) y0 (…) r (…) color (…) | Draws a circle |
| gfXcanvas16 draw circle helper x0 (…) y0 (…) r (…) cornername (…) color (…) | Draws a quarter-circle arc (helper) |
| gfXcanvas16 fill circle x0 (…) y0 (…) r (…) color (…) | Filled circle |
| gfXcanvas16 fill circle helper x0 (…) y0 (…) r (…) cornername (…) delta (…) color (…) | Fills part of a circle (helper) |
| gfXcanvas16 fill quarter circle x0 (…) y0 (…) r (…) corners (…) color (…) | Filled quarter circle |
| gfXcanvas16 draw ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | Draws an ellipse |
| gfXcanvas16 fill ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | Filled ellipse |
| gfXcanvas16 draw triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | Draws a triangle |
| gfXcanvas16 fill triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | Filled triangle |
| gfXcanvas16 draw round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | Draws a rounded box |
| gfXcanvas16 fill round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | Filled rounded box |
| gfXcanvas16 draw rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | Draws a rotated box |
| gfXcanvas16 fill rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | Filled rotated box |
| gfXcanvas16 draw char x (…) y (…) c (…) color (…) bg (…) size (…) | Draws one character |
| gfXcanvas16 set text size sx (…) sy (…) | Text size |
| gfXcanvas16 set font | Chooses a font |
| gfXcanvas16 decodeUTF8 c (…) | Decodes a UTF-8 text byte (returns a value) |
| gfXcanvas16 get text size x | Horizontal text scale (returns a value) |
| gfXcanvas16 get text size y | Vertical text scale (returns a value) |
| gfXcanvas16 set cursor x (…) y (…) | Moves the cursor (column/x, row/y) |

### Adafruit_GrayOLED

| Block | What it does |
|---|---|
| new Adafruit_GrayOLED called grayOLED bpp (…) w (…) h (…) | Creates an Adafruit_GrayOLED object with the given pins or settings |
| grayOLED display | Shows the content (LCD: turns text on) |
| grayOLED clear display | Clears the screen buffer |
| grayOLED invert display i (…) | Inverts colours |
| grayOLED set contrast contrastlevel (…) | Sets contrast |
| grayOLED draw pixel x (…) y (…) color (…) | Draws one pixel |
| grayOLED get pixel x (…) y (…) | Reads the pixel at (x,y) (returns a value) |
| grayOLED oled command c (…) | Sends a raw screen command (advanced) |
| grayOLED start write | Starts a drawing batch |
| grayOLED write pixel x (…) y (…) color (…) | Pixel (in a batch) |
| grayOLED write fill rect x (…) y (…) w (…) h (…) color (…) | Filled box (in a batch) |
| grayOLED write fastVLine x (…) y (…) h (…) color (…) | Vertical line (in a batch) |
| grayOLED write fastHLine x (…) y (…) w (…) color (…) | Horizontal line (in a batch) |
| grayOLED write line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | Line (in a batch) |
| grayOLED end write | Ends the drawing batch |
| grayOLED set rotation r (…) | Rotates the screen (0-3) |
| grayOLED draw fastVLine x (…) y (…) h (…) color (…) | Draws a vertical line |
| grayOLED draw fastHLine x (…) y (…) w (…) color (…) | Draws a horizontal line |
| grayOLED fill rect x (…) y (…) w (…) h (…) color (…) | Filled box |
| grayOLED fill screen color (…) | Fills the whole screen |
| grayOLED draw line x0 (…) y0 (…) x1 (…) y1 (…) color (…) | Draws a line |
| grayOLED draw rect x (…) y (…) w (…) h (…) color (…) | Draws a box |
| grayOLED draw circle x0 (…) y0 (…) r (…) color (…) | Draws a circle |
| grayOLED draw circle helper x0 (…) y0 (…) r (…) cornername (…) color (…) | Draws a quarter-circle arc (helper) |
| grayOLED fill circle x0 (…) y0 (…) r (…) color (…) | Filled circle |
| grayOLED fill circle helper x0 (…) y0 (…) r (…) cornername (…) delta (…) color (…) | Fills part of a circle (helper) |
| grayOLED fill quarter circle x0 (…) y0 (…) r (…) corners (…) color (…) | Filled quarter circle |
| grayOLED draw ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | Draws an ellipse |
| grayOLED fill ellipse x0 (…) y0 (…) rw (…) rh (…) color (…) | Filled ellipse |
| grayOLED draw triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | Draws a triangle |
| grayOLED fill triangle x0 (…) y0 (…) x1 (…) y1 (…) x2 (…) y2 (…) color (…) | Filled triangle |
| grayOLED draw round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | Draws a rounded box |
| grayOLED fill round rect x0 (…) y0 (…) w (…) h (…) radius (…) color (…) | Filled rounded box |
| grayOLED draw rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | Draws a rotated box |
| grayOLED fill rotated rect cen x (…) cen y (…) w (…) h (…) angle deg (…) color (…) | Filled rotated box |
| grayOLED draw char x (…) y (…) c (…) color (…) bg (…) size (…) | Draws one character |
| grayOLED set text size sx (…) sy (…) | Text size |
| grayOLED set font | Chooses a font |
| grayOLED decodeUTF8 c (…) | Decodes a UTF-8 text byte (returns a value) |
| grayOLED get text size x | Horizontal text scale (returns a value) |
| grayOLED get text size y | Vertical text scale (returns a value) |

## Adafruit BMP280 Library

### Adafruit_BMP280

| Block | What it does |
|---|---|
| new Adafruit_BMP280 called bmp280 | Creates an Adafruit_BMP280 object |
| new Adafruit_BMP280 called bmp280 cspin (…) | Creates an Adafruit_BMP280 object with the given pins or settings |
| new Adafruit_BMP280 called bmp280 cspin (…) mosipin (…) misopin (…) sckpin (…) | Creates an Adafruit_BMP280 object with the given pins or settings |
| bmp280 begin addr (…) chipid (…) | Sets up the device; run once at the start (returns a value) |
| bmp280 begin addr (…) chipid (…) | Sets up the device; run once at the start |
| bmp280 reset | Resets the device |
| bmp280 get status | Sensor status (returns a value) |
| bmp280 sensorID | Sensor chip ID (returns a value) |
| bmp280 read temperature | Temperature (returns a value) |
| bmp280 read pressure | Air pressure (pascal) (returns a value) |
| bmp280 read altitude sea levelh pa (…) | Estimated altitude (metres) (returns a value) |
| bmp280 sea level for altitude altitude (…) atmospheric (…) | Sea-level equivalent pressure (returns a value) |
| bmp280 water boiling point pressure (…) | Boiling point of water at that pressure (returns a value) |
| bmp280 take forced measurement | Requests one measurement (returns a value) |
| bmp280 set sampling mode (…) temp sampling (…) | Sets how the sensor measures |

## Adafruit BusIO

### Adafruit_BusIO_Register

| Block | What it does |
|---|---|
| new Adafruit_BusIO_Register called busIO_Register genericdevice (…) reg addr (…) | Creates an Adafruit_BusIO_Register object with the given pins or settings |
| new Adafruit_BusIO_Register called busIO_Register spidevice (…) reg addr (…) type (…) | Creates an Adafruit_BusIO_Register object with the given pins or settings |
| new Adafruit_BusIO_Register called busIO_Register i2cdevice (…) spidevice (…) type (…) reg addr (…) | Creates an Adafruit_BusIO_Register object with the given pins or settings |
| busIO_Register read | Reads data (returns a value) |
| busIO_Register read cached | Last value read (returns a value) |
| busIO_Register write value (…) numbytes (…) | Writes or sends a value (returns a value) |
| busIO_Register write value (…) numbytes (…) | Writes or sends a value |
| busIO_Register width | Register width (bytes) (returns a value) |
| busIO_Register set width width (…) | Register width (bytes) |
| busIO_Register set address address (…) | Changes the address |
| busIO_Register set address width address width (…) | Register address width |
| busIO_Register print s (…) | Writes text |
| busIO_Register println s (…) | Writes text and a new line |

### Adafruit_BusIO_RegisterBits

| Block | What it does |
|---|---|
| new Adafruit_BusIO_RegisterBits called busIO_RegisterBits reg (…) bits (…) shift (…) | Creates an Adafruit_BusIO_RegisterBits object with the given pins or settings |
| busIO_RegisterBits write value (…) | Writes or sends a value (returns a value) |
| busIO_RegisterBits write value (…) | Writes or sends a value |
| busIO_RegisterBits read | Reads data (returns a value) |

### Adafruit_I2CDevice

| Block | What it does |
|---|---|
| new Adafruit_I2CDevice called i2cDevice addr (…) | Creates an Adafruit_I2CDevice object with the given pins or settings |
| i2cDevice address | Device I2C address (returns a value) |
| i2cDevice begin addr detect (…) | Sets up the device; run once at the start (returns a value) |
| i2cDevice begin addr detect (…) | Sets up the device; run once at the start |
| i2cDevice end | Stops the device or communication |
| i2cDevice detected | True if the device is detected (returns a value) |
| i2cDevice set speed desiredclk (…) | Sets the speed (returns a value) |
| i2cDevice set speed desiredclk (…) | Sets the speed |
| i2cDevice max buffer size | I2C buffer size (returns a value) |

### Adafruit_SPIDevice

| Block | What it does |
|---|---|
| new Adafruit_SPIDevice called spiDevice cspin (…) freq (…) | Creates an Adafruit_SPIDevice object with the given pins or settings |
| new Adafruit_SPIDevice called spiDevice cspin (…) sck (…) miso (…) mosi (…) | Creates an Adafruit_SPIDevice object with the given pins or settings |
| spiDevice begin | Sets up the device; run once at the start (returns a value) |
| spiDevice begin | Sets up the device; run once at the start |
| spiDevice transfer send (…) | Transfers one SPI byte (returns a value) |
| spiDevice begin transaction | Begins an SPI transaction |
| spiDevice end transaction | Ends the SPI transaction |
| spiDevice begin transaction with assertingCS | Begins a transaction and asserts CS |
| spiDevice end transaction with deassertingCS | Ends the transaction and releases CS |

## Adafruit NeoPixel

### Adafruit_NeoPixel

| Block | What it does |
|---|---|
| new Adafruit_NeoPixel called neoPixel | Creates an Adafruit_NeoPixel object |
| new Adafruit_NeoPixel called neoPixel n (…) pin (…) | Creates an Adafruit_NeoPixel object with the given pins or settings |
| neoPixel begin | Sets up the device; run once at the start (returns a value) |
| neoPixel begin | Sets up the device; run once at the start |
| neoPixel show | Sends colours to the strip; needed after changes |
| neoPixel set pin p (…) | Changes the strip pin |
| neoPixel set pixel color n (…) r (…) g (…) b (…) | Colours one light (from 0) |
| neoPixel fill c (…) first (…) | Fills many lights with one colour |
| neoPixel set brightness (…) | Sets brightness |
| neoPixel clear | Clears the display |
| neoPixel update length n (…) | Changes the number of lights |
| neoPixel can show | True if the strip is ready to show again (returns a value) |
| neoPixel get brightness | Current brightness (returns a value) |
| neoPixel get pin | Pin used by the strip (returns a value) |
| neoPixel num pixels | Number of lights (returns a value) |
| neoPixel get pixel color n (…) | Colour of light n (returns a value) |
| neoPixel sine8 x (…) | Sine wave value 0-255 (returns a value) |
| neoPixel gamma8 x (…) | Gamma-corrects a brightness value (returns a value) |
| neoPixel Color r (…) g (…) b (…) w (…) | Makes a colour code from R, G, B (returns a value) |
| neoPixel ColorHSV hue (…) sat (…) | Makes a colour from hue, saturation, value (returns a value) |
| neoPixel gamma32 x (…) | Gamma-corrects a colour to look natural (returns a value) |

## Adafruit SSD1306

### Adafruit_SSD1306

| Block | What it does |
|---|---|
| new Adafruit_SSD1306 called ssd1306 rst pin (…) | Creates an Adafruit_SSD1306 object with the given pins or settings |
| new Adafruit_SSD1306 called ssd1306 w (…) h (…) | Creates an Adafruit_SSD1306 object with the given pins or settings |
| new Adafruit_SSD1306 called ssd1306 dc pin (…) rst pin (…) cs pin (…) | Creates an Adafruit_SSD1306 object with the given pins or settings |
| ssd1306 begin switchvcc (…) i2caddr (…) | Sets up the device; run once at the start (returns a value) |
| ssd1306 begin switchvcc (…) i2caddr (…) | Sets up the device; run once at the start |
| ssd1306 display | Shows the content (LCD: turns text on) |
| ssd1306 clear display | Clears the screen buffer |
| ssd1306 invert display i (…) | Inverts colours |
| ssd1306 dim dim (…) | Dims the screen |
| ssd1306 draw pixel x (…) y (…) color (…) | Draws one pixel |
| ssd1306 draw fastHLine x (…) y (…) w (…) color (…) | Draws a horizontal line |
| ssd1306 draw fastVLine x (…) y (…) h (…) color (…) | Draws a vertical line |
| ssd1306 startscrollright start (…) stop (…) | Scrolls right |
| ssd1306 startscrollleft start (…) stop (…) | Scrolls left |
| ssd1306 startscrolldiagright start (…) stop (…) | Scrolls diagonally right |
| ssd1306 startscrolldiagleft start (…) stop (…) | Scrolls diagonally left |
| ssd1306 stopscroll | Stops scrolling |
| ssd1306 ssd1306 command c (…) | Sends a raw OLED command (advanced) |
| ssd1306 get pixel x (…) y (…) | Reads the pixel at (x,y) (returns a value) |

## Adafruit Unified Sensor

### Adafruit_Sensor

| Block | What it does |
|---|---|
| new Adafruit_Sensor called sensor | Creates an Adafruit_Sensor object |
| sensor enable auto range enabled (…) | Sets sensor auto-range |
| sensor print sensor details | Prints sensor details |

## IRremote

### IRrecv

| Block | What it does |
|---|---|
| IrReceiver available | True if data has arrived (returns a value) |
| IrReceiver begin a receive pin (…) a feedbackLEDPin (…) a enableLEDFeedback (…) | Sets up the device; run once at the start |
| IrReceiver decode | Decodes an IR signal; true if any (returns a value) |
| IrReceiver is idle | True if the IR receiver is idle (returns a value) |
| IrReceiver print activeIRProtocols a serial (…) | Prints the active IR protocols |
| IrReceiver printIRResult minimal a serial (…) | Prints a compact IR result |
| IrReceiver printIRResult raw formatted a serial (…) a output microseconds instead of ticks (…) | Prints raw IR data |
| IrReceiver printIRResult short a serial (…) a check for record gaps micros (…) | Prints a short IR result (returns a value) |
| IrReceiver printIRResult short a serial (…) a check for record gaps micros (…) | Prints a short IR result |
| IrReceiver printIRSend usage a serial (…) | Prints sample code to resend the signal |
| IrReceiver restart after send | Restarts the receiver after sending |
| IrReceiver restart timer a microseconds to add to gap counter (…) | Restarts the receiver timer |
| IrReceiver restart timer with ticks to add a ticks to add to gap counter (…) | Restarts the timer with tick correction |
| IrReceiver resume | Ready for the next IR signal |
| IrReceiver set receive pin a receive pin (…) | Changes the IR receive pin |
| IrReceiver start | Starts receiving |
| IrReceiver stop | Stops receiving |
| IrReceiver end | Stops the device or communication |

### IRsend

| Block | What it does |
|---|---|
| IrSender begin a send pin (…) a feedbackLEDPin (…) | Sets up the device; run once at the start |
| IrSender set send pin a send pin (…) | Changes the IR send pin |
| IrSender write a protocol (…) a address (…) a command (…) a number of repeats (…) | Writes or sends a value (returns a value) |
| IrSender write a protocol (…) a address (…) a command (…) a number of repeats (…) | Writes or sends a value |
| IrSender send apple a address (…) a command (…) a number of repeats (…) | Sends an Apple remote code |
| IrSender sendFAST a command (…) a number of repeats (…) | Sends a FAST code |
| IrSender sendJVC a address (…) a command (…) a number of repeats (…) | Sends a JVC code |
| IrSender send lego power functions a channel (…) a command (…) a do send5 times (…) | Sends a LEGO Power Functions command |
| IrSender sendLG a address (…) a command (…) a number of repeats (…) | Sends an LG code |
| IrSender sendLGRepeat | Sends an LG repeat code |
| IrSender sendLGRaw a raw data (…) a number of repeats (…) | Sends raw LG data |
| IrSender send magi quest a wand id (…) a magnitude (…) | Sends a MagiQuest wand code |
| IrSender sendNEC a address (…) a command (…) a number of repeats (…) | Sends an NEC code |
| IrSender sendNEC2 a address (…) a command (…) a number of repeats (…) | Sends an NEC2 code |
| IrSender sendNECRepeat | Sends an NEC repeat code |
| IrSender sendNECRaw a raw data (…) a number of repeats (…) | Sends raw NEC data |
| IrSender send onkyo a address (…) a command (…) a number of repeats (…) | Sends an Onkyo code |
| IrSender send panasonic a address (…) a command (…) a number of repeats (…) | Sends a Panasonic code |
| IrSender send pronto a pronto hex string (…) a number of repeats (…) | Sends a Pronto code |
| IrSender send kaseikyo a address (…) a command (…) a number of repeats (…) a vendor code (…) | Sends a Kaseikyo code |
| IrSender send kaseikyo Denon a address (…) a command (…) a number of repeats (…) | Sends a Denon (Kaseikyo) code |
| IrSender send kaseikyo Sharp a address (…) a command (…) a number of repeats (…) | Sends a Sharp (Kaseikyo) code |
| IrSender send kaseikyo JVC a address (…) a command (…) a number of repeats (…) | Sends a JVC (Kaseikyo) code |
| IrSender send kaseikyo Mitsubishi a address (…) a command (…) a number of repeats (…) | Sends a Mitsubishi (Kaseikyo) code |
| IrSender sendRC5 a address (…) a command (…) a number of repeats (…) | Sends an RC5 (Philips) code |
| IrSender sendRC5 marantz a address (…) a command (…) a number of repeats (…) a marantz extension (…) | Sends an RC5 Marantz code |
| IrSender sendRC6 a address (…) a command (…) a number of repeats (…) | Sends an RC6 code |
| IrSender send samsung a address (…) a command (…) a number of repeats (…) | Sends a Samsung code |
| IrSender send sharp a address (…) a command (…) a number of repeats (…) | Sends a Sharp code |
| IrSender send sony a address (…) a command (…) a number of repeats (…) | Sends a Sony code |
| IrSender send velux a raw data (…) a number of repeats (…) | Sends a Velux code |
| IrSender send openLASIR a address (…) a command (…) a number of repeats (…) | Sends an OpenLASIR code |

### IRCommandDispatcher

| Block | What it does |
|---|---|
| IRDispatcher init | Sets up the device; run once at the start |
| IRDispatcher printIRInfo a serial (…) | Prints the last IR command info |
| IRDispatcher check and run suspended blocking commands | Runs the pending IR command (returns a value) |
| IRDispatcher delay and check for stop a delay millis (…) | Waits while checking for a remote stop command (returns a value) |
| IRDispatcher delay and check for stop a delay millis (…) | Waits while checking for a remote stop command |
| IRDispatcher check and call command a call blocking command immediately (…) | Checks for an IR command and runs its action |
| IRDispatcher printIRCommand string for array index a serial (…) a mapping array index (…) | Prints the name of IR command n |
| IRDispatcher set request to stop received a request to stop received (…) | Flags a stop request |

### Aircondition_LG

| Block | What it does |
|---|---|
| new Aircondition_LG called aircondition_LG | Creates an Aircondition_LG object |
| aircondition_LG send command and parameter a command (…) a parameter (…) | Sends an AC command with its value (returns a value) |
| aircondition_LG send command and parameter a command (…) a parameter (…) | Sends an AC command with its value |
| aircondition_LG set type a is wall type (…) | Chooses the AC type (wall or not) |
| aircondition_LG print menu a serial (…) | Prints the AC command menu |
| aircondition_LG sendIRCommand a command (…) | Sends an AC command |
| aircondition_LG send temperature fan speed and mode | Sends AC temperature, fan and mode together |

## DallasTemperature

### DallasTemperature

| Block | What it does |
|---|---|
| new DallasTemperature called dallasTemperature | Creates a DallasTemperature object |
| new DallasTemperature called dallasTemperature One wire (…) | Creates a DallasTemperature object with the given pins or settings |
| new DallasTemperature called dallasTemperature One wire (…) (…) | Creates a DallasTemperature object with the given pins or settings |
| dallasTemperature set one wire One wire (…) | Chooses the 1-Wire bus |
| dallasTemperature set pullup pin (…) | Pull-up helper pin |
| dallasTemperature set resolution (…) | Sets sensor resolution |
| dallasTemperature get resolution | Sensor resolution (bits) (returns a value) |
| dallasTemperature to fahrenheit (…) | Celsius to Fahrenheit (returns a value) |
| dallasTemperature get tempCBy index (…) | Temperature (Celsius) of sensor n, from 0 (returns a value) |
| dallasTemperature get tempFBy index (…) | Temperature (Fahrenheit) of sensor n (returns a value) |
| dallasTemperature raw to celsius (…) | Raw value to Celsius (returns a value) |
| dallasTemperature raw to fahrenheit (…) | Raw value to Fahrenheit (returns a value) |
| dallasTemperature set wait for conversion (…) | Wait for conversion or not |
| dallasTemperature get wait for conversion | True if the program waits for conversion (returns a value) |
| dallasTemperature request temperatures by index (…) | Asks sensor n to measure |
| dallasTemperature set check for conversion (…) | Enables conversion-complete checking |
| dallasTemperature get check for conversion | True if that checking is on (returns a value) |
| dallasTemperature is conversion complete | True if the temperature conversion is done (returns a value) |
| dallasTemperature millis to wait for conversion (…) | Conversion time for a resolution (returns a value) |
| dallasTemperature is parasite power mode | True if the sensor uses parasite power (returns a value) |
| dallasTemperature begin | Sets up the device; run once at the start |
| dallasTemperature get device count | Number of devices on the bus (returns a value) |
| dallasTemperature getDS18 count | Number of DS18 sensors (returns a value) |
| dallasTemperature read power supply | Checks the sensor power type (returns a value) |
| dallasTemperature save scratch pad by index (…) | Saves settings of sensor n (returns a value) |
| dallasTemperature save scratch pad by index (…) | Saves settings of sensor n |
| dallasTemperature save scratch pad | Saves settings to sensor memory (returns a value) |
| dallasTemperature recall scratch pad by index (…) | Recalls settings of sensor n (returns a value) |
| dallasTemperature recall scratch pad by index (…) | Recalls settings of sensor n |
| dallasTemperature recall scratch pad | Recalls settings from sensor memory (returns a value) |
| dallasTemperature set auto save scratch pad (…) | Autosave settings or not |
| dallasTemperature get auto save scratch pad | True if settings autosave (returns a value) |
| dallasTemperature reset alarm search | Restarts the alarm search |
| dallasTemperature has alarm | True if a sensor has an alarm (returns a value) |
| dallasTemperature to celsius (…) | Fahrenheit to Celsius (returns a value) |
| dallasTemperature process alarms | Processes all sensor alarms |
| dallasTemperature set alarm handler Alarm handler (…) | Sets the alarm handler function |
| dallasTemperature has alarm handler | True if an alarm handler is set (returns a value) |
| dallasTemperature set user data by index (…) (…) | Stores user data in the sensor |
| dallasTemperature get user data by index (…) | User data stored in the sensor (returns a value) |

## ArduinoJson

No dedicated blocks. Use it through the **C++** blocks (`#include` is already provided). To read JSON there is the built-in block **value (…) in JSON (…)**.

## DHT sensor library

### DHT

| Block | What it does |
|---|---|
| new DHT called dht pin (…) type (…) | Creates a DHT object with the given pins or settings |
| dht begin usec (…) | Sets up the device; run once at the start |
| dht read temperature S (…) force (…) | Temperature (returns a value) |
| dht convert cto f (…) | Celsius to Fahrenheit (returns a value) |
| dht convert fto c (…) | Fahrenheit to Celsius (returns a value) |
| dht compute heat index temperature (…) percent humidity (…) | Computes the heat index from temperature and humidity (returns a value) |
| dht read humidity force (…) | Humidity (%) (returns a value) |
| dht read force (…) | Reads data (returns a value) |

### DHT_Unified

| Block | What it does |
|---|---|
| new DHT_Unified called dHT_Unified pin (…) type (…) | Creates a DHT_Unified object with the given pins or settings |
| dHT_Unified begin | Sets up the device; run once at the start |

## ESP32Servo

### Servo

| Block | What it does |
|---|---|
| new Servo called servo | Creates a Servo object |
| servo attach pin (…) min (…) max (…) | Attaches the servo to a pin (returns a value) |
| servo attach pin (…) min (…) max (…) | Attaches the servo to a pin |
| servo detach | Detaches the servo |
| servo write value (…) | Writes or sends a value |
| servo read | Reads data (returns a value) |
| servo attached | True if attached to a pin (returns a value) |
| servo attached | True if attached to a pin |
| servo write microseconds value (…) | Sets the servo by pulse width |
| servo read microseconds | Current pulse width (returns a value) |
| servo set timer width value (…) | PWM timer resolution |
| servo read timer width | PWM timer resolution (returns a value) |

### ESP32PWM

| Block | What it does |
|---|---|
| new ESP32PWM called esp32pwm variable frequency (…) | Creates an ESP32PWM object with the given pins or settings |
| esp32pwm write duty (…) | Writes or sends a value |
| esp32pwm read | Reads data (returns a value) |
| esp32pwm attached | True if attached to a pin (returns a value) |
| esp32pwm attached | True if attached to a pin |

## HX711 Arduino Library

### HX711

| Block | What it does |
|---|---|
| new HX711 called hx711 | Creates an HX711 object |
| hx711 is ready | True if the scale is ready (returns a value) |
| hx711 set gain gain (…) | Scale signal gain |
| hx711 read average times (…) | Average raw value (returns a value) |
| hx711 get value times (…) | Raw value minus offset (returns a value) |
| hx711 get units times (…) | Calibrated weight (average) (returns a value) |
| hx711 tare times (…) | Zeroes the scale |
| hx711 set scale scale (…) | Sets the calibration factor |
| hx711 get scale | Calibration factor (returns a value) |
| hx711 set offset offset (…) | Sets the zero value |
| hx711 get offset | Zero value (offset) (returns a value) |
| hx711 power down | Puts the scale module to sleep |
| hx711 power up | Wakes the scale module |

## Keypad

### Key

| Block | What it does |
|---|---|
| new Key called key | Creates a Key object |
| new Key called key user key char (…) | Creates a Key object with the given pins or settings |
| key key update user key char (…) user state (…) user status (…) | Updates the state of one keypad key |

## LiquidCrystal

### LiquidCrystal

| Block | What it does |
|---|---|
| new LiquidCrystal called liquidCrystal rs (…) enable (…) d0 (…) d1 (…) d2 (…) d3 (…) | Creates a LiquidCrystal object with the given pins or settings |
| liquidCrystal begin cols (…) rows (…) | Sets up the device; run once at the start |
| liquidCrystal clear | Clears the display |
| liquidCrystal home | Cursor to top left |
| liquidCrystal print text (…) | Writes text |
| liquidCrystal set cursor (…) (…) | Moves the cursor (column/x, row/y) |
| liquidCrystal cursor | Shows the cursor |
| liquidCrystal no cursor | Hides the cursor |
| liquidCrystal blink | Blinks the cursor |
| liquidCrystal no blink | Stops blinking |
| liquidCrystal display | Shows the content (LCD: turns text on) |
| liquidCrystal no display | Hides the text (content is kept) |
| liquidCrystal autoscroll | Autoscrolls text while writing |
| liquidCrystal no autoscroll | Turns autoscroll off |
| liquidCrystal left to right | Writes left to right |
| liquidCrystal right to left | Writes right to left |
| liquidCrystal scroll display left | Scrolls the display left |
| liquidCrystal scroll display right | Scrolls the display right |
| liquidCrystal set row offsets row1 (…) row2 (…) row3 (…) row4 (…) | Start address of each LCD row (advanced) |

## LiquidCrystal_I2C

### LiquidCrystal_I2C

| Block | What it does |
|---|---|
| new LiquidCrystal_I2C called liquidCrystal_I2C lcd Addr (…) lcd cols (…) lcd rows (…) | Creates a LiquidCrystal_I2C object with the given pins or settings |
| liquidCrystal_I2C init | Sets up the device; run once at the start |
| liquidCrystal_I2C begin cols (…) rows (…) | Sets up the device; run once at the start |
| liquidCrystal_I2C clear | Clears the display |
| liquidCrystal_I2C home | Cursor to top left |
| liquidCrystal_I2C no display | Hides the text (content is kept) |
| liquidCrystal_I2C display | Shows the content (LCD: turns text on) |
| liquidCrystal_I2C no blink | Stops blinking |
| liquidCrystal_I2C blink | Blinks the cursor |
| liquidCrystal_I2C no cursor | Hides the cursor |
| liquidCrystal_I2C cursor | Shows the cursor |
| liquidCrystal_I2C scroll display left | Scrolls the display left |
| liquidCrystal_I2C scroll display right | Scrolls the display right |
| liquidCrystal_I2C left to right | Writes left to right |
| liquidCrystal_I2C right to left | Writes right to left |
| liquidCrystal_I2C shift increment | Cursor moves forward when writing |
| liquidCrystal_I2C shift decrement | Cursor moves backward when writing |
| liquidCrystal_I2C no backlight | Turns the backlight off |
| liquidCrystal_I2C backlight | Turns the backlight on |
| liquidCrystal_I2C autoscroll | Autoscrolls text while writing |
| liquidCrystal_I2C no autoscroll | Turns autoscroll off |
| liquidCrystal_I2C create char location (…) charmap (…) | Makes a custom LCD character |
| liquidCrystal_I2C set cursor (…) (…) | Moves the cursor (column/x, row/y) |
| liquidCrystal_I2C print text (…) | Writes text |
| liquidCrystal_I2C blink on | Turns cursor blink on |
| liquidCrystal_I2C blink off | Stops blinking |
| liquidCrystal_I2C cursor on | Shows the cursor |
| liquidCrystal_I2C cursor off | Hides the cursor |
| liquidCrystal_I2C set backlight new val (…) | Backlight on or off by number |

## MPU6050_light

### MPU6050

| Block | What it does |
|---|---|
| new MPU6050 called mpu6050 | Creates an MPU6050 object |
| mpu6050 begin gyro config num (…) acc config num (…) | Sets up the device; run once at the start (returns a value) |
| mpu6050 begin gyro config num (…) acc config num (…) | Sets up the device; run once at the start |
| mpu6050 write data reg (…) data (…) | Writes a sensor register (advanced) (returns a value) |
| mpu6050 write data reg (…) data (…) | Writes a sensor register (advanced) |
| mpu6050 read data reg (…) | Reads a sensor register (advanced) (returns a value) |
| mpu6050 calc offsets is calc gyro (…) is calc acc (…) | Calibrates the sensor (keep still and level) |
| mpu6050 calc gyro offsets | Calibrates the gyro (keep still) |
| mpu6050 calc acc offsets | Calibrates the accelerometer (keep still) |
| mpu6050 set address addr (…) | Changes the address |
| mpu6050 get address | Sensor I2C address (returns a value) |
| mpu6050 set gyro config config num (…) | Sets gyro range (returns a value) |
| mpu6050 set gyro config config num (…) | Sets gyro range |
| mpu6050 set acc config config num (…) | Sets accelerometer range (returns a value) |
| mpu6050 set acc config config num (…) | Sets accelerometer range |
| mpu6050 set gyro offsets x (…) y (…) z (…) | Sets gyro offsets |
| mpu6050 set acc offsets x (…) y (…) z (…) | Sets accelerometer offsets |
| mpu6050 set filter gyro coef gyro coeff (…) | Sets gyro filter weight |
| mpu6050 set filter acc coef acc coeff (…) | Sets accelerometer filter weight |
| mpu6050 get gyro xoffset | Gyro X offset (returns a value) |
| mpu6050 get gyro yoffset | Gyro Y offset (returns a value) |
| mpu6050 get gyro zoffset | Gyro Z offset (returns a value) |
| mpu6050 get acc xoffset | Accelerometer X offset (returns a value) |
| mpu6050 get acc yoffset | Accelerometer Y offset (returns a value) |
| mpu6050 get acc zoffset | Accelerometer Z offset (returns a value) |
| mpu6050 get filter gyro coef | Gyro filter weight (returns a value) |
| mpu6050 get filter acc coef | Accelerometer filter weight (returns a value) |
| mpu6050 get temp | Sensor temperature (returns a value) |
| mpu6050 get acc x | X acceleration (returns a value) |
| mpu6050 get acc y | Y acceleration (returns a value) |
| mpu6050 get acc z | Z acceleration (returns a value) |
| mpu6050 get gyro x | X rotation rate (returns a value) |
| mpu6050 get gyro y | Y rotation rate (returns a value) |
| mpu6050 get gyro z | Z rotation rate (returns a value) |
| mpu6050 get acc angle x | X angle from accelerometer (returns a value) |
| mpu6050 get acc angle y | Y angle from accelerometer (returns a value) |
| mpu6050 get angle x | X tilt angle (returns a value) |
| mpu6050 get angle y | Y tilt angle (returns a value) |
| mpu6050 get angle z | Z rotation angle (returns a value) |
| mpu6050 fetch data | Fetches the latest raw data |
| mpu6050 update | Updates readings; call inside repeat forever |

## OneWire

### OneWire

| Block | What it does |
|---|---|
| new OneWire called oneWire | Creates a OneWire object |
| new OneWire called oneWire pin (…) | Creates a OneWire object with the given pins or settings |
| oneWire reset | Resets the device (returns a value) |
| oneWire write bit v (…) | Writes one bit |
| oneWire read bit | Reads one bit (returns a value) |
| oneWire write v (…) power (…) | Writes or sends a value |
| oneWire read | Reads data (returns a value) |
| oneWire skip | Addresses all 1-Wire devices |
| oneWire depower | Turns 1-Wire bus power off |
| oneWire reset search | Restarts the device search |

## RTClib

### DateTime

| Block | What it does |
|---|---|
| new DateTime called dateTime iso8601date (…) | Creates a DateTime object with the given pins or settings |
| new DateTime called dateTime date (…) time (…) | Creates a DateTime object with the given pins or settings |
| new DateTime called dateTime year (…) month (…) day (…) | Creates a DateTime object with the given pins or settings |
| dateTime is valid | True if the date and time are valid (returns a value) |
| dateTime year | Year (returns a value) |
| dateTime month | Month (returns a value) |
| dateTime day | Day of month (returns a value) |
| dateTime hour | Hour (0-23) (returns a value) |
| dateTime twelve hour | Hour in 12-hour format (returns a value) |
| dateTime isPM | True if after noon (returns a value) |
| dateTime minute | Minute (returns a value) |
| dateTime second | Second (returns a value) |
| dateTime day of the week | Day of week (0 = Sunday) (returns a value) |
| dateTime secondstime | Seconds since 2000 (returns a value) |
| dateTime unixtime | Seconds since 1970 (returns a value) |
| dateTime timestamp opt (…) | Time as text (returns a value) |

### TimeSpan

| Block | What it does |
|---|---|
| new TimeSpan called timeSpan copy (…) | Creates a TimeSpan object with the given pins or settings |
| new TimeSpan called timeSpan days (…) hours (…) minutes (…) seconds (…) | Creates a TimeSpan object with the given pins or settings |
| timeSpan days | Days in the span (returns a value) |
| timeSpan hours | Hours in the span (returns a value) |
| timeSpan minutes | Minutes in the span (returns a value) |
| timeSpan seconds | Seconds in the span (returns a value) |
| timeSpan totalseconds | Total span in seconds (returns a value) |

### RTC_DS1307

| Block | What it does |
|---|---|
| new RTC_DS1307 called rTC_DS1307 | Creates an RTC_DS1307 object |
| rTC_DS1307 begin | Sets up the device; run once at the start (returns a value) |
| rTC_DS1307 begin | Sets up the device; run once at the start |
| rTC_DS1307 adjust dt (…) | Sets the clock time |
| rTC_DS1307 isrunning | True (not 0) if the clock is running (returns a value) |
| rTC_DS1307 read sqw pin mode | Square-wave pin mode (returns a value) |
| rTC_DS1307 write sqw pin mode mode (…) | Sets the square-wave pin |
| rTC_DS1307 readnvram address (…) | Reads clock backup memory (returns a value) |
| rTC_DS1307 writenvram address (…) data (…) | Writes clock backup memory |

### RTC_DS3231

| Block | What it does |
|---|---|
| new RTC_DS3231 called rTC_DS3231 | Creates an RTC_DS3231 object |
| rTC_DS3231 begin | Sets up the device; run once at the start (returns a value) |
| rTC_DS3231 begin | Sets up the device; run once at the start |
| rTC_DS3231 adjust dt (…) | Sets the clock time |
| rTC_DS3231 read sqw pin mode | Square-wave pin mode (returns a value) |
| rTC_DS3231 write sqw pin mode mode (…) | Sets the square-wave pin |
| rTC_DS3231 set alarm1 dt (…) alarm mode (…) | Sets alarm 1 (returns a value) |
| rTC_DS3231 set alarm1 dt (…) alarm mode (…) | Sets alarm 1 |
| rTC_DS3231 set alarm2 dt (…) alarm mode (…) | Sets alarm 2 (returns a value) |
| rTC_DS3231 set alarm2 dt (…) alarm mode (…) | Sets alarm 2 |
| rTC_DS3231 disable alarm alarm num (…) | Disables an alarm |
| rTC_DS3231 clear alarm alarm num (…) | Clears an alarm flag |
| rTC_DS3231 alarm fired alarm num (…) | True if the alarm has fired (returns a value) |
| rTC_DS3231 alarm fired alarm num (…) | True if the alarm has fired |
| rTC_DS3231 get temperature | Clock chip temperature (returns a value) |
| rTC_DS3231 lost power | True if the clock lost power (set it again) (returns a value) |
| rTC_DS3231 enable32 k | Turns the 32 kHz output on |
| rTC_DS3231 disable32 k | Turns the 32 kHz output off |
| rTC_DS3231 is enabled32 k | True if the 32 kHz output is on (returns a value) |

### RTC_PCF8523

| Block | What it does |
|---|---|
| new RTC_PCF8523 called rTC_PCF8523 | Creates an RTC_PCF8523 object |
| rTC_PCF8523 begin | Sets up the device; run once at the start (returns a value) |
| rTC_PCF8523 begin | Sets up the device; run once at the start |
| rTC_PCF8523 adjust dt (…) | Sets the clock time |
| rTC_PCF8523 isrunning | True (not 0) if the clock is running (returns a value) |
| rTC_PCF8523 read sqw pin mode | Square-wave pin mode (returns a value) |
| rTC_PCF8523 write sqw pin mode mode (…) | Sets the square-wave pin |
| rTC_PCF8523 lost power | True if the clock lost power (set it again) (returns a value) |
| rTC_PCF8523 initialized | True if the clock has been set (returns a value) |
| rTC_PCF8523 initialized | True if the clock has been set |
| rTC_PCF8523 enable second timer | Turns the per-second timer on |
| rTC_PCF8523 disable second timer | Turns the per-second timer off |
| rTC_PCF8523 enable countdown timer clk freq (…) num periods (…) low pulse width (…) | Starts the countdown timer |
| rTC_PCF8523 disable countdown timer | Stops the countdown timer |
| rTC_PCF8523 deconfigure all timers | Turns all clock timers off |
| rTC_PCF8523 calibrate mode (…) offset (…) | Corrects clock accuracy |

### RTC_PCF8563

| Block | What it does |
|---|---|
| new RTC_PCF8563 called rTC_PCF8563 | Creates an RTC_PCF8563 object |
| rTC_PCF8563 begin | Sets up the device; run once at the start (returns a value) |
| rTC_PCF8563 begin | Sets up the device; run once at the start |
| rTC_PCF8563 adjust dt (…) | Sets the clock time |
| rTC_PCF8563 isrunning | True (not 0) if the clock is running (returns a value) |
| rTC_PCF8563 read sqw pin mode | Square-wave pin mode (returns a value) |
| rTC_PCF8563 write sqw pin mode mode (…) | Sets the square-wave pin |
| rTC_PCF8563 lost power | True if the clock lost power (set it again) (returns a value) |

## Servo

### Servo

| Block | What it does |
|---|---|
| new Servo called servo | Creates a Servo object |
| servo attach pin (…) min (…) max (…) | Attaches the servo to a pin (returns a value) |
| servo attach pin (…) min (…) max (…) | Attaches the servo to a pin |
| servo detach | Detaches the servo |
| servo write value (…) | Writes or sends a value |
| servo read | Reads data (returns a value) |
| servo attached | True if attached to a pin (returns a value) |
| servo attached | True if attached to a pin |
| servo write microseconds value (…) | Sets the servo by pulse width |
| servo read microseconds | Current pulse width (returns a value) |

## Stepper

### Stepper

| Block | What it does |
|---|---|
| new Stepper called stepper number of steps (…) motor pin 1 (…) motor pin 2 (…) | Creates a Stepper object with the given pins or settings |
| new Stepper called stepper number of steps (…) motor pin 1 (…) motor pin 2 (…) motor pin 3 (…) motor pin 4 (…) | Creates a Stepper object with the given pins or settings |
| new Stepper called stepper number of steps (…) motor pin 1 (…) motor pin 2 (…) motor pin 3 (…) motor pin 4 (…) motor pin 5 (…) | Creates a Stepper object with the given pins or settings |
| stepper step number of steps (…) | Turns a number of steps (negative = reverse) |
| stepper set speed what speed (…) | Sets the speed |
| stepper version | Library version (returns a value) |

## TM1637

### TM1637Display

| Block | What it does |
|---|---|
| new TM1637Display called tm1637Display pin clk (…) pinDIO (…) | Creates a TM1637Display object with the given pins or settings |
| tm1637Display set brightness brightness (…) on (…) | Sets brightness |
| tm1637Display clear | Clears the display |
| tm1637Display show number dec num (…) leading zero (…) | Shows a decimal number |
| tm1637Display show number dec ex num (…) dots (…) | Shows a number with dots or a colon |
| tm1637Display show number hex ex num (…) dots (…) | Shows a hexadecimal number |
| tm1637Display encode digit digit (…) | Segment pattern for one digit (returns a value) |

## PubSubClient

### PubSubClient

| Block | What it does |
|---|---|
| new PubSubClient called pubSubClient | Creates a PubSubClient object |
| new PubSubClient called pubSubClient client (…) | Creates a PubSubClient object with the given pins or settings |
| new PubSubClient called pubSubClient (…) (…) client (…) | Creates a PubSubClient object with the given pins or settings |
| pubSubClient connect id (…) user (…) pass (…) | Connects to an MQTT server (returns a value) |
| pubSubClient connect id (…) user (…) pass (…) | Connects to an MQTT server |
| pubSubClient disconnect | Disconnects |
| pubSubClient publish topic (…) payload (…) retained (…) | Publishes an MQTT message (returns a value) |
| pubSubClient publish topic (…) payload (…) retained (…) | Publishes an MQTT message |
| pubSubClient publish P topic (…) payload (…) retained (…) | Publishes an MQTT message from program memory (returns a value) |
| pubSubClient publish P topic (…) payload (…) retained (…) | Publishes an MQTT message from program memory |
| pubSubClient begin publish topic (…) plength (…) retained (…) | Starts publishing a long message (returns a value) |
| pubSubClient begin publish topic (…) plength (…) retained (…) | Starts publishing a long message |
| pubSubClient end publish | Finishes the long message (returns a value) |
| pubSubClient subscribe topic (…) qos (…) | Subscribes to a topic (returns a value) |
| pubSubClient subscribe topic (…) qos (…) | Subscribes to a topic |
| pubSubClient unsubscribe topic (…) | Unsubscribes from a topic (returns a value) |
| pubSubClient unsubscribe topic (…) | Unsubscribes from a topic |
| pubSubClient loop | Keeps MQTT alive; call inside repeat forever (returns a value) |
| pubSubClient loop | Keeps MQTT alive; call inside repeat forever |
| pubSubClient connected | True if still connected (returns a value) |
| pubSubClient connected | True if still connected |
| pubSubClient set server domain (…) port (…) | MQTT server address and port |
| pubSubClient set client client (…) | Sets the network client for MQTT |
| pubSubClient set stream stream (…) | Stream that receives message contents |
| pubSubClient set keep alive keep alive (…) | MQTT keep-alive interval |
| pubSubClient set buffer size size (…) | MQTT message buffer size (returns a value) |
| pubSubClient set buffer size size (…) | MQTT message buffer size |
| pubSubClient set socket timeout timeout (…) | Network timeout |

## MFRC522

### MFRC522

| Block | What it does |
|---|---|
| new MFRC522 called mfrc522 | Creates an MFRC522 object |
| new MFRC522 called mfrc522 reset power down pin (…) | Creates an MFRC522 object with the given pins or settings |
| new MFRC522 called mfrc522 chip select pin (…) reset power down pin (…) | Creates an MFRC522 object with the given pins or settings |
| mfrc522 PCD Write register reg (…) value (…) | Writes a reader register (advanced) |
| mfrc522 PCD Read register reg (…) | Reads a reader register (advanced) (returns a value) |
| mfrc522 PCD Set register bit mask reg (…) mask (…) | Sets reader register bits (advanced) |
| mfrc522 PCD Clear register bit mask reg (…) mask (…) | Clears reader register bits (advanced) |
| mfrc522 PCD Init chip select pin (…) reset power down pin (…) | Sets up the reader; run once at the start |
| mfrc522 PCD Reset | Resets the reader |
| mfrc522 PCD Antenna on | Turns the antenna on |
| mfrc522 PCD Antenna off | Turns the antenna off |
| mfrc522 PCD Get antenna gain | Reads antenna gain (returns a value) |
| mfrc522 PCD Set antenna gain mask (…) | Sets antenna gain |
| mfrc522 PCD Perform self test | Reader self-test; true if it passes (returns a value) |
| mfrc522 PCD Soft power down | Puts the reader to sleep |
| mfrc522 PCD Soft power up | Wakes the reader |
| mfrc522 PICC Select uid (…) valid bits (…) | Selects the card to talk to (returns a value) |
| mfrc522 PICC Halt a | Halts the card after reading (returns a value) |
| mfrc522 PCD Authenticate command (…) block addr (…) key (…) uid (…) | Authenticates a card sector with a key (returns a value) |
| mfrc522 PCD Stop crypto1 | Ends the encrypted session |
| mfrc522 MIFARE Increment block addr (…) delta (…) | Increments a value stored in a card block (returns a value) |
| mfrc522 MIFARE Set value block addr (…) value (…) | Writes a number to a card block (returns a value) |
| mfrc522 Get status code name code (…) | Text name of a status code |
| mfrc522 PICC Get type sak (…) | Card type (number) (returns a value) |
| mfrc522 PICC Get type name type (…) | Card type name |
| mfrc522 PCD Dump version to serial | Prints the reader chip version to Serial |
| mfrc522 PICC Dump to serial uid (…) | Prints card info and contents |
| mfrc522 PICC Dump details to serial uid (…) | Prints card info to Serial |
| mfrc522 PICC Dump mifare classic to serial uid (…) picc type (…) key (…) | Dumps a whole MIFARE Classic |
| mfrc522 PICC Dump mifare classic sector to serial uid (…) key (…) sector (…) | Dumps one MIFARE Classic sector |
| mfrc522 PICC Dump mifare ultralight to serial | Dumps a MIFARE Ultralight |
| mfrc522 MIFARE Open uid backdoor log errors (…) | Opens clone-card access to change the UID (advanced, may damage the card) (returns a value) |
| mfrc522 MIFARE Open uid backdoor log errors (…) | Opens clone-card access to change the UID (advanced, may damage the card) |
| mfrc522 MIFARE Unbrick uid sector log errors (…) | Repairs a broken UID sector on a clone card (advanced) (returns a value) |
| mfrc522 MIFARE Unbrick uid sector log errors (…) | Repairs a broken UID sector on a clone card (advanced) |
| mfrc522 PICC Is new card present | True if a new card is present (returns a value) |
| mfrc522 PICC Read card serial | Reads the card UID; true on success (returns a value) |

### MFRC522Extended

| Block | What it does |
|---|---|
| new MFRC522Extended called mfrc522Extended | Creates an MFRC522Extended object |
| new MFRC522Extended called mfrc522Extended rst (…) | Creates an MFRC522Extended object with the given pins or settings |
| new MFRC522Extended called mfrc522Extended ss (…) rst (…) | Creates an MFRC522Extended object with the given pins or settings |
| mfrc522Extended PCD Write register reg (…) value (…) | Writes a reader register (advanced) |
| mfrc522Extended PCD Read register reg (…) | Reads a reader register (advanced) (returns a value) |
| mfrc522Extended PCD Set register bit mask reg (…) mask (…) | Sets reader register bits (advanced) |
| mfrc522Extended PCD Clear register bit mask reg (…) mask (…) | Clears reader register bits (advanced) |
| mfrc522Extended PCD Init chip select pin (…) reset power down pin (…) | Sets up the reader; run once at the start |
| mfrc522Extended PCD Reset | Resets the reader |
| mfrc522Extended PCD Antenna on | Turns the antenna on |
| mfrc522Extended PCD Antenna off | Turns the antenna off |
| mfrc522Extended PCD Get antenna gain | Reads antenna gain (returns a value) |
| mfrc522Extended PCD Set antenna gain mask (…) | Sets antenna gain |
| mfrc522Extended PCD Perform self test | Reader self-test; true if it passes (returns a value) |
| mfrc522Extended PCD Soft power down | Puts the reader to sleep |
| mfrc522Extended PCD Soft power up | Wakes the reader |
| mfrc522Extended PICC Select uid (…) valid bits (…) | Selects the card to talk to (returns a value) |
| mfrc522Extended PICC Halt a | Halts the card after reading (returns a value) |
| mfrc522Extended PICC PPS send bit rate (…) receive bit rate (…) | Negotiates the card communication speed (returns a value) |
| mfrc522Extended TCL Transceive send (…) back (…) | Transfers ISO 14443-4 data (returns a value) |
| mfrc522Extended TCL TransceiveRBlock tag (…) ack (…) | Sends an ISO 14443-4 acknowledge block (returns a value) |
| mfrc522Extended TCL Deselect tag (…) | Releases an ISO 14443-4 card (returns a value) |
| mfrc522Extended PCD Authenticate command (…) block addr (…) key (…) uid (…) | Authenticates a card sector with a key (returns a value) |
| mfrc522Extended PCD Stop crypto1 | Ends the encrypted session |
| mfrc522Extended MIFARE Increment block addr (…) delta (…) | Increments a value stored in a card block (returns a value) |
| mfrc522Extended MIFARE Set value block addr (…) value (…) | Writes a number to a card block (returns a value) |
| mfrc522Extended Get status code name code (…) | Text name of a status code |
| mfrc522Extended PICC Get type tag (…) | Card type (number) (returns a value) |
| mfrc522Extended PICC Get type name type (…) | Card type name |
| mfrc522Extended PCD Dump version to serial | Prints the reader chip version to Serial |
| mfrc522Extended PICC Dump to serial tag (…) | Prints card info and contents |
| mfrc522Extended PICC Dump details to serial tag (…) | Prints card info to Serial |
| mfrc522Extended PICC Dump mifare classic to serial uid (…) picc type (…) key (…) | Dumps a whole MIFARE Classic |
| mfrc522Extended PICC Dump mifare classic sector to serial uid (…) key (…) sector (…) | Dumps one MIFARE Classic sector |
| mfrc522Extended PICC Dump mifare ultralight to serial | Dumps a MIFARE Ultralight |
| mfrc522Extended PICC DumpISO14443 4 tag (…) | Prints ISO 14443-4 card info |
| mfrc522Extended MIFARE Open uid backdoor log errors (…) | Opens clone-card access to change the UID (advanced, may damage the card) (returns a value) |
| mfrc522Extended MIFARE Open uid backdoor log errors (…) | Opens clone-card access to change the UID (advanced, may damage the card) |
| mfrc522Extended MIFARE Unbrick uid sector log errors (…) | Repairs a broken UID sector on a clone card (advanced) (returns a value) |
| mfrc522Extended MIFARE Unbrick uid sector log errors (…) | Repairs a broken UID sector on a clone card (advanced) |
| mfrc522Extended PICC Is new card present | True if a new card is present (returns a value) |
| mfrc522Extended PICC Read card serial | Reads the card UID; true on success (returns a value) |
