# Arduino block tutorial

What each block in the Arduino editor does. (…) is an input and […] is a menu.

Blocks from extra libraries are in [BLOK-LIBRARY.md](BLOK-LIBRARY.md).

## Start: your first program

1. Pick a board at the top.
2. Drag "when Arduino starts" or "repeat forever".
3. Snap blocks below it.
4. Press Check, or Simulator to try without a board.
5. Press Upload to board.

## Events: when the program runs

Every program starts with a hat block from here. Drag "when Arduino starts", then attach other blocks below it.

| Block | What it does |
|---|---|
| when Arduino starts | Program start. Runs once at power-on or reset; put setup here. |
| repeat forever | Repeats the blocks below while the board is on. |
| every (…) [seconds / milliseconds / minutes] | Runs at an interval without stopping other stacks. Use instead of wait to do several things at once. |
| when button on pin (…) is [pressed / released] | Runs on press or release. Wire the button between the pin and GND, no resistor. |
| when (…) becomes true | Runs once each time the condition turns true. |
| when serial message arrives | Runs when a line is sent from the Serial tab. |
| serial message | The last Serial message received. |
| when pin (…) [rises / falls / changes], right away | Interrupts the program when the pin changes. Keep it short, without wait. |

## Control: order and decisions

Try "repeat forever" with "turn LED on", "wait 1", "turn LED off", "wait 1" to blink an LED.

| Block | What it does |
|---|---|
| wait (…) seconds | Pauses, in seconds. |
| wait (…) milliseconds | Pauses, in milliseconds (1000 = 1 second). |
| repeat (…) {…} | Repeats N times. |
| forever {…} | Repeats endlessly; nothing after it runs. |
| count (…) from (…) to (…) by (…) {…} | Counts from A to B by a step, keeping the number in a variable. |
| if (…) then {…} | Runs the contents only if true. |
| if (…) then {…} else {…} | Runs the first part if true, otherwise the else part. |
| wait until (…) | Waits until true. |
| repeat until (…) {…} | Repeats until the condition is true. |
| while (…) {…} | Repeats while the condition is true. |
| leave this loop | Leaves the nearest loop (outside a loop: the stack). |
| stop the program | Halts until the board is reset. |
| restart the board | Reboots the board. |

## Pins: reading and writing pins

For parts without their own blocks.

| Block | What it does |
|---|---|
| set pin (…) to [HIGH / LOW] | Sets a pin HIGH (on) or LOW (off). |
| flip pin (…) | Toggles the pin. |
| set PWM pin (…) to (…) | Sets power from 0 (off) to 255 (full). |
| pin (…) is HIGH? | True if the pin reads HIGH. |
| analog pin (…) | Analog reading, 0 to 1023. |
| use pin (…) as [input with pull-up / input / output] | Sets the pin mode by hand; usually not needed. |
| length of [HIGH / LOW] pulse on pin (…) (µs) | Pulse length on the pin, in microseconds. |

## Lights: LEDs and NeoPixels

For strips, add "NeoPixel strip on pin" before the colour blocks.

| Block | What it does |
|---|---|
| turn LED on pin (…) [on / off] | Turns an LED on or off. |
| blink LED on pin (…) (…) times | Blinks an LED N times. |
| set LED on pin (…) to (…) % brightness | Brightness 0-100% (PWM pin). |
| fade LED on pin (…) from (…) to (…) % in (…) seconds | Fades from A% to B% over N seconds. |
| set RGB LED (…) (…) (…) to (…) | Colours a common-cathode RGB LED (longest leg to GND). |
| NeoPixel strip on pin (…) with (…) lights | Sets the strip's pin and light count, once. |
| set light (…) to (…) | Colours one light; the first is 1. |
| set all lights to (…) | Colours every light. |
| show a rainbow, shifted by (…) | Shows a rainbow; change the shift (0-100) to rotate it. |
| set strip brightness to (…) % | Brightness of the whole strip. |
| turn all lights off | Turns the strip off. |
| (…) | Picks a colour. |
| red (…) green (…) blue (…) | Mixes a colour from red, green, blue (0-255). |
| rainbow colour (…) | Rainbow colour number N (0-100). |

## Displays: screens

LCD and OLED use I2C wires (SDA, SCL). On OLED, always finish with "update the screen".

| Block | What it does |
|---|---|
| LCD [16x2 / 20x4] at address [0x27 / 0x3F] | Only needed for a 20x4 LCD or address 0x3F. |
| LCD show (…) at column (…) row (…) | Writes text at a column and row (from 1). |
| LCD clear | Clears the LCD. |
| turn LCD light [on / off] | Turns the backlight on or off. |
| OLED at address [0x3C / 0x3D] | Only needed for an OLED at 0x3D. |
| OLED write (…) at x (…) y (…) size [small / medium / large] | Writes text; appears after update. |
| OLED draw [box / filled box / circle / line] at x (…) y (…) width (…) height (…) | Draws a shape; appears after update. |
| OLED update the screen | Shows what you wrote and drew. |
| OLED clear | Clears the OLED drawing. |
| 4-digit display CLK (…) DIO (…) | Sets the CLK and DIO pins. |
| show number (…) | Shows a number. |
| show time (…) : (…) | Shows hours and minutes with a colon. |
| clear 4-digit display | Clears the 4-digit display. |
| 8×8 matrix DIN (…) CS (…) CLK (…) | Sets the LED matrix pins. |
| 8×8 matrix show (…) | Shows the picture you painted in the 8x8 grid. |
| 8×8 matrix turn dot (…) , (…) [on / off] | Turns one dot on or off (column, row 1-8). |
| 8×8 matrix clear | Turns all dots off. |

## Motors: servos, wheels, steppers, relays

Large motors need their own power supply; connect its GND to the board's GND.

| Block | What it does |
|---|---|
| set servo on pin (…) to (…) ° | Turns a servo to 0-180 degrees. |
| turn servo on pin (…) to (…) ° in (…) seconds | Turns a servo slowly to the target angle. |
| angle of servo on pin (…) | Current servo angle. |
| wheels, left: EN (…) IN1 (…) IN2 (…) right: EN (…) IN1 (…) IN2 (…) | Sets L298N driver pins if not the defaults. |
| drive [forward ↑ / backward ↓ / left ← / right →] at (…) % speed | Drives or turns the robot at 0-100% speed. |
| run [left / right] wheel at (…) % | Runs one wheel; negative is backward. |
| stop driving | Stops both wheels. |
| stepper on pins (…) (…) (…) (…) | Sets the 4 stepper pins. |
| turn stepper (…) [degrees / steps] | Turns by degrees or steps; negative reverses. |
| turn relay on pin (…) [on / off] | Switches a relay. |

## Sound: buzzers

Connect the buzzer to a pin and GND.

| Block | What it does |
|---|---|
| play [C4 / D4 / E4 / F4 / G4 / A4 / B4 / C5 / D5 / E5 / F5 / G5 / A5 / B5 / C6] for (…) seconds on pin (…) | Plays a note for some seconds. |
| play (…) Hz for (…) seconds on pin (…) | Plays a frequency (Hz) for some seconds. |
| start sound (…) Hz on pin (…) | Starts a continuous tone. |
| stop sound on pin (…) | Stops the tone. |
| play sound effect [success / error / alarm / coin / start up] on pin (…) | Plays a ready-made sound effect. |

## Sensors: reading sensors

Put round or six-sided blocks into the holes of other blocks, such as "print" or "if".

| Block | What it does |
|---|---|
| button on pin (…) pressed? | True while the button is pressed. |
| distance in cm, trig (…) echo (…) | HC-SR04 distance in cm; 400 means nothing there. |
| [temperature °C / humidity %] from [DHT11 / DHT22] pin (…) | Temperature or humidity from a DHT11/DHT22. |
| [light / soil moisture / gas / sound / water / potentiometer / flame] level on pin (…) (%) | Any analog sensor on a 0-100 scale. |
| motion seen on pin (…)? | True if the PIR sensor sees movement. |
| joystick [left/right / up/down] on pin (…) | Joystick position, -100 to 100 (centre about 0). |
| temperature °C from LM35 on pin (…) | LM35 temperature. |
| temperature °C from DS18B20 on pin (…) | DS18B20 temperature (4.7k resistor between data and 5V). |
| new IR remote button on pin (…)? | True when a new remote button is pressed. |
| IR button number | Last remote button number; print it to identify buttons. |
| RFID card held up? | True when a card touches the RC522 reader. |
| RFID card number | Number of the last card read. |
| key pressed on 4×4 keypad | Pressed 4x4 keypad key; empty if none. |
| tilt angle [X / Y / Z] from MPU6050 | MPU6050 tilt angle. Keep it still at start. |
| [air pressure hPa / temperature °C / altitude m] from BMP280 | BMP280 pressure, temperature or altitude. |
| weight from HX711 DT (…) SCK (…) factor (…) | HX711 weight; tune factor with a known load. |
| touch on pin (…)? | True if touched (ESP32 touch pin, otherwise TTP223). |

## Operators: maths, logic, text

Used inside other blocks.

| Block | What it does |
|---|---|
| (…) + (…) | Adds. |
| (…) − (…) | Subtracts. |
| (…) × (…) | Multiplies. |
| (…) ÷ (…) | Divides. |
| pick random (…) to (…) | Random number between A and B. |
| (…) < (…) | True if A is less than B. |
| (…) = (…) | True if A equals B. |
| (…) > (…) | True if A is greater than B. |
| (…) is between (…) and (…) | True if N is between A and B. |
| (…) and (…) | True if both are true. |
| (…) or (…) | True if either is true. |
| not (…) | Swaps true and false. |
| map (…) : (…) – (…) to (…) – (…) | Rescales a number, such as 0-1023 to 0-100. |
| keep (…) between (…) and (…) | Keeps a number within limits. |
| (…) mod (…) | Remainder of a division. |
| round (…) | Rounds. |
| [smaller / larger] of (…) and (…) | The smaller or larger value. |
| [abs / square root / floor / ceiling / sin / cos / tan / ln / log / e ^] of (…) | Maths function: absolute, root, rounding, trigonometry, log, power. |
| join (…) (…) | Joins two texts. |
| text (…) is (…) ? | True if the texts match. |
| (…) contains (…) ? | True if A contains B. |
| letter (…) of (…) | Letter number N. |
| length of (…) | Text length. |
| number in text (…) | Reads a number from text. |
| (…) with (…) decimals | Formats a number with D decimals. |

## Variables

Create a variable with the button in this category, then use its blocks.

| Block | What it does |
|---|---|
| (…) | The number variable's value. |
| set (…) to (…) | Sets a variable. |
| change (…) by (…) | Adds to it (subtracts if negative). |
| (…) | The text variable's value. |
| set text (…) to (…) | Sets a text variable. |

## Lists: lists of values

First make a list with the button in this category.

| Block | What it does |
|---|---|
| add (…) to (…) | Adds to the end. |
| delete all of (…) | Empties the list. |
| replace item (…) of (…) with (…) | Replaces item N. |
| item (…) of (…) | Item N. |
| length of (…) | Number of items. |
| average of (…) | Average of the items. |
| (…) contains (…) ? | True if the list holds the value. |

## My Blocks: your own blocks

Group commands you use often into one block.

| Block | What it does |
|---|---|
| define my block | Makes your own command block; add inputs with the gear icon. |
| define my reporter … answer with | Makes a block that returns a value. |
| my block (call) | Runs your block. |
| my reporter (call) | Uses your block's result. |
| if … return | Leaves your block early if true. |

## Serial: talking to the computer

Open the Serial tab to see the results.

| Block | What it does |
|---|---|
| print (…) | Sends one line to the Serial tab. |
| print (…) on the same line | Sends without a new line. |
| plot (…) = (…) | Sends named data to plot. |
| serial message waiting? | True if a message is waiting. |
| read serial message | Reads the message. |
| use serial speed [9600 / 19200 / 38400 / 57600 / 115200] | Changes the Serial speed. |

## Wireless: Bluetooth, Wi-Fi, MQTT

Wi-Fi and MQTT blocks need a board with Wi-Fi.

| Block | What it does |
|---|---|
| Bluetooth RX (…) TX (…) speed [9600 / 38400 / 115200] | Sets the HC-05/HC-06 pins and speed. |
| Bluetooth send (…) | Sends text over Bluetooth. |
| Bluetooth message waiting? | True if a Bluetooth message arrived. |
| read Bluetooth message | Reads it. |
| connect to Wi-Fi (…) password (…) | Joins Wi-Fi (ESP32, ESP8266, Pico W). |
| Wi-Fi connected? | True if connected. |
| IP address | The board's IP address. |
| text from web address (…) | Fetches text from a web address. |
| value (…) in JSON (…) | Gets one value from JSON by key. |
| connect to MQTT server (…) as (…) | Connects to an MQTT server under a device name. |
| MQTT send (…) to topic (…) | Publishes to a topic. |
| MQTT listen to topic (…) | Subscribes to a topic. |
| when MQTT message arrives | Runs when an MQTT message arrives. |
| MQTT [message / topic] | Last message or topic. |

## Dashboard: control panel

Arrange it in the Dashboard tab.

| Block | What it does |
|---|---|
| dashboard title (…) background (…) | Sets the page title and background. |
| dashboard online: Wi-Fi (…) password (…) server (…) id (…) secret (…) PIN (…) | Puts the dashboard online using Wi-Fi, MQTT server, id, secret and PIN. |
| dashboard [number / gauge / lamp] (…) shows (…) (…) | Shows a value as a number, gauge or lamp. |
| dashboard variable (…) is (…) (…) | Links a widget to a variable. |
| dashboard [switch / button / slider] (…) (…) | Reads a dashboard switch, button or slider. |

## Time & memory

Clock blocks need a DS3231 module.

| Block | What it does |
|---|---|
| timer (seconds) | Seconds since the last timer reset. |
| reset timer | Restarts the timer. |
| milliseconds since start | Milliseconds since power-on. |
| clock [hour / minute / second / day / month / year / day of the week (0 = Sunday)] | Date or time parts from the DS3231. |
| clock as text [14:05 / 14:05:09 / 31/12/2026] | Time or date as text. |
| set clock to (…) : (…) | Sets the DS3231 clock. |
| remember (…) in slot (…) | Saves a number that survives power off. |
| number in slot (…) | Reads a saved number. |

## C++ code

For people who know a little C++.

| Block | What it does |
|---|---|
| C++ (…) | Inserts one line of your own C++. |
| C++ number (…) | C++ expression giving a number. |
| C++ text (…) | C++ expression giving text. |
| C++ at the top (…) | C++ at the top, such as #include. |
| note: (…) | A comment; does nothing. |

