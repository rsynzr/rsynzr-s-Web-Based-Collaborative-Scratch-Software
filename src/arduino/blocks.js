import * as Blockly from 'blockly/core';
// Every Arduino block: what it says, what it accepts and the C++ it becomes.
import { ORDER } from './generator.js';
import { suggestPin } from '../../shared/boards.js';
import { BLOCKS, block, body, bool, category, colour, field, menu, num, pin, pinIn, txt, variable, write } from './define.js';
import { clean } from './dashboard-widgets.js';

const { ATOMIC, UNARY, MULTIPLY, ADD, RELATION, EQUALITY, AND, OR, NONE } = ORDER;
const call = (code) => [code, ATOMIC];
const ON_OFF = menu(['on', 'HIGH'], ['off', 'LOW']);
const decimal = (code) => (/^-?\d+$/.test(code) ? `${code}.0` : code);

// ---- Events -------------------------------------------------------------------------------
category('event', 'Events', '#FFBF00', [
  block('event_start', 'when Arduino starts', {}, 'hat', null, { tip: 'Runs once when the board is powered on or reset.' }),
  block('event_loop', 'repeat forever', {}, 'hat', (b, g, _, code) => code, { tip: 'Runs again and again for as long as the board is on.' }),
  block('event_every', 'every %N %UNIT', { N: num(1), UNIT: menu(['seconds', '1000'], ['milliseconds', '1'], ['minutes', '60000']) }, 'hat', (b, g, code) => {
    const name = g.unique('every');
    const interval = g.millis(b, 'N', Number(b.getFieldValue('UNIT')));
    return `static unsigned long ${name} = 0;\nif (millis() - ${name} >= ${interval}${g.isLiteral(interval) ? 'UL' : ''}) {\n  ${name} = millis();\n${code}}\n`;
  }, { tip: 'Runs on a timer without blocking your other stacks. Use it instead of wait to do several things at once.' }),
  block('event_button', 'when button on pin %PIN is %STATE', { PIN: pin('digital', '2'), STATE: menu(['pressed', 'LOW'], ['released', 'HIGH']) }, 'hat', (b, g, code) => {
    const p = b.getFieldValue('PIN');
    const name = g.unique('button');
    g.input(p, true);
    g.part('button', { pin: p });
    return `static bool ${name} = HIGH;\nif (digitalRead(${p}) != ${name}) {\n  delay(20);  // let the contact settle\n  ${name} = !${name};\n` +
      `  if (${name} == ${b.getFieldValue('STATE')}) {\n${g.prefixLines(code, g.INDENT)}  }\n}\n`;
  }, { tip: 'Connect the button between the pin and GND. No resistor needed.' }),
  block('event_when', 'when %COND becomes true', { COND: bool() }, 'hat', (b, g, code) => {
    const name = g.unique('was');
    return `static bool ${name} = false;\nbool ${name}Now = ${g.value(b, 'COND', NONE, 'false')};\nif (${name}Now && !${name}) {\n${code}}\n${name} = ${name}Now;\n`;
  }, { tip: 'Runs once each time the condition changes from false to true.' }),
  block('event_serial', 'when serial message arrives', {}, 'hat', (b, g, code) => {
    g.serial();
    g.global('serialMessage', 'String serialMessage;');
    g.setup('serial timeout', 'Serial.setTimeout(50);');
    return `if (Serial.available()) {\n  serialMessage = Serial.readStringUntil('\\n');\n  serialMessage.trim();\n${code}}\n`;
  }, { tip: 'Runs when a line is sent from the Serial tab.' }),
  block('event_message', 'serial message', {}, 'String', (b, g) => {
    g.serial();
    g.global('serialMessage', 'String serialMessage;');
    return call('serialMessage');
  }),
  block('event_interrupt', 'when pin %PIN %EDGE, right away', { PIN: pin('interrupt', '2'), EDGE: menu(['rises', 'RISING'], ['falls', 'FALLING'], ['changes', 'CHANGE']) }, 'hat', (b, g, code) => {
    const p = b.getFieldValue('PIN');
    const name = g.unique('onInterrupt');
    g.input(p, true);
    g.setup(name, `attachInterrupt(digitalPinToInterrupt(${p}), ${name}, ${b.getFieldValue('EDGE')});`);
    g.helper(name, `${g.esp ? 'IRAM_ATTR ' : ''}void ${name}() {\n${code}}`);
    return '';
  }, { tip: 'Interrupts whatever is running. Keep the stack short, and do not use wait inside it.' })
]);

// ---- Control --------------------------------------------------------------------------------
category('control', 'Control', '#FFAB19', [
  block('control_wait', 'wait %N seconds', { N: num(1) }, 'do', (b, g) => `delay(${g.millis(b, 'N')});\n`),
  block('control_wait_ms', 'wait %N milliseconds', { N: num(100) }, 'do', (b, g) => `delay(${g.value(b, 'N')});\n`),
  '-',
  block('control_repeat', 'repeat %N\n%DO', { N: num(10), DO: body() }, 'do', (b, g) => {
    const i = g.unique('i');
    return `for (int ${i} = 0; ${i} < ${g.value(b, 'N', RELATION)}; ${i}++) {\n${g.statementToCode(b, 'DO')}}\n`;
  }),
  block('control_forever', 'forever\n%DO', { DO: body() }, 'end', (b, g) => `while (true) {\n${g.statementToCode(b, 'DO')}}\n`),
  block('control_for', 'count %VAR from %A to %B by %STEP\n%DO', { VAR: variable('Number', 'counter'), A: num(1), B: num(10), STEP: num(1), DO: body() }, 'do', (b, g) => {
    const name = g.variable(b.getFieldValue('VAR'));
    const step = g.value(b, 'STEP', MULTIPLY, '1');
    const to = g.value(b, 'B', RELATION);
    const test = !g.isLiteral(step) ? `(${step} >= 0) ? ${name} <= ${to} : ${name} >= ${to}` : Number(step) < 0 ? `${name} >= ${to}` : `${name} <= ${to}`;
    return `for (${name} = ${g.value(b, 'A')}; ${test}; ${name} += ${Number(step) === 0 ? '1' : step}) {\n${g.statementToCode(b, 'DO')}}\n`;
  }),
  '-',
  block('control_if', 'if %COND then\n%DO', { COND: bool(), DO: body() }, 'do', (b, g) =>
    `if (${g.value(b, 'COND', NONE, 'false')}) {\n${g.statementToCode(b, 'DO')}}\n`),
  block('control_if_else', 'if %COND then\n%DO\nelse\n%ELSE', { COND: bool(), DO: body(), ELSE: body() }, 'do', (b, g) =>
    `if (${g.value(b, 'COND', NONE, 'false')}) {\n${g.statementToCode(b, 'DO')}} else {\n${g.statementToCode(b, 'ELSE')}}\n`),
  '-',
  block('control_wait_until', 'wait until %COND', { COND: bool() }, 'do', (b, g) => `while (!(${g.value(b, 'COND', NONE, 'true')})) {\n  delay(1);\n}\n`),
  block('control_until', 'repeat until %COND\n%DO', { COND: bool(), DO: body() }, 'do', (b, g) =>
    `while (!(${g.value(b, 'COND', NONE, 'false')})) {\n${g.statementToCode(b, 'DO')}}\n`),
  block('control_while', 'while %COND\n%DO', { COND: bool(), DO: body() }, 'do', (b, g) =>
    `while (${g.value(b, 'COND', NONE, 'false')}) {\n${g.statementToCode(b, 'DO')}}\n`),
  '-',
  block('control_break', 'leave this loop', {}, 'end', (b, g) => (g.insideLoop(b) ? 'break;\n' : 'return;\n'), { tip: 'Stops the closest repeat block around it.' }),
  block('control_stop', 'stop the program', {}, 'end', () => 'while (true) {\n  delay(1000);\n}\n'),
  block('control_restart', 'restart the board', {}, 'end', (b, g) => {
    if (g.esp) return 'ESP.restart();\n';
    if (g.family === 'rp2040') return 'rp2040.reboot();\n';
    if (!g.small) return 'NVIC_SystemReset();\n';
    g.include('avr/wdt.h');
    g.setup('watchdog', 'wdt_disable();');
    return 'wdt_enable(WDTO_15MS);\nwhile (true) {\n}\n';
  })
]);

// ---- Pins -----------------------------------------------------------------------------------
category('pins', 'Pins', '#3584E4', [
  block('pin_write', 'set pin %PIN to %STATE', { PIN: pinIn('output', '13'), STATE: menu(['HIGH', 'HIGH'], ['LOW', 'LOW']) }, 'do', (b, g) => {
    const p = g.pin(b, 'PIN', 'OUTPUT');
    if (p.fixed) g.part('led', { pin: p.code });
    return `${p.before}digitalWrite(${p.code}, ${b.getFieldValue('STATE')});\n`;
  }),
  block('pin_toggle', 'flip pin %PIN', { PIN: pinIn('output', '13') }, 'do', (b, g) => {
    const p = g.pin(b, 'PIN', 'OUTPUT');
    if (p.fixed) g.part('led', { pin: p.code });
    return `${p.before}digitalWrite(${p.code}, !digitalRead(${p.code}));\n`;
  }, { tip: 'Turns the pin on if it is off, and off if it is on.' }),
  block('pin_pwm', 'set PWM pin %PIN to %VALUE', { PIN: pinIn('pwmout', '9'), VALUE: num(128) }, 'do', (b, g) => {
    const p = g.pin(b, 'PIN', 'OUTPUT');
    if (p.fixed) g.part('led', { pin: p.code });
    return `${p.before}analogWrite(${p.code}, ${g.value(b, 'VALUE')});\n`;
  }, { tip: 'From 0 (off) to 255 (fully on).' }),
  '-',
  block('pin_read', 'pin %PIN is HIGH?', { PIN: pinIn('digital', '2') }, 'Boolean', (b, g) => {
    const p = g.pin(b, 'PIN', 'INPUT');
    if (p.fixed) g.part('switch', { pin: p.code });
    return [`digitalRead(${p.code}) == HIGH`, EQUALITY];
  }),
  block('pin_analog_read', 'analog pin %PIN', { PIN: pinIn('analog', 'A0') }, 'Number', (b, g) => {
    const p = g.value(b, 'PIN', NONE, 'A0');
    g.analogReady();
    g.part('analog', { pin: p, label: 'Analog' });
    return call(`analogRead(${p})`);
  }, { tip: 'A number from 0 to 1023.' }),
  block('pin_mode', 'use pin %PIN as %MODE', { PIN: pinIn('digital', '2'), MODE: menu(['input with pull-up', 'INPUT_PULLUP'], ['input', 'INPUT'], ['output', 'OUTPUT']) }, 'do', (b, g) =>
    `pinMode(${g.value(b, 'PIN')}, ${b.getFieldValue('MODE')});\n`, { tip: 'Pins are set up for you. Use this only when you need something special.' }),
  block('pin_pulse', 'length of %STATE pulse on pin %PIN (µs)', { STATE: menu('HIGH', 'LOW'), PIN: pinIn('digital', '7') }, 'Number', (b, g) => {
    const p = g.pin(b, 'PIN', 'INPUT');
    return call(`pulseIn(${p.code}, ${b.getFieldValue('STATE')})`);
  }),
  '-',
  block('pin_digital', '%PIN', { PIN: pin('digital', '13') }, 'Number', (b) => call(b.getFieldValue('PIN')), { hidden: true }),
  block('pin_output', '%PIN', { PIN: pin('output', '13') }, 'Number', (b) => call(b.getFieldValue('PIN')), { hidden: true }),
  block('pin_analog', '%PIN', { PIN: pin('analog', 'A0') }, 'Number', (b) => call(b.getFieldValue('PIN')), { hidden: true }),
  block('pin_pwmout', '%PIN', { PIN: pin('pwm', '9') }, 'Number', (b) => call(b.getFieldValue('PIN')), { hidden: true })
]);

// ---- Lights ---------------------------------------------------------------------------------
const strip = (g, b) => {
  const setup = g.config('neo_setup');
  const p = setup?.getFieldValue('PIN') || g.usual('output', '6');
  const count = Math.max(1, Math.min(600, Number(setup?.getFieldValue('COUNT')) || 8));
  if (!setup) g.warn(b, 'Add “NeoPixel strip on pin…” to say where the strip is connected. Using 8 lights on the usual pin.');
  g.include('Adafruit_NeoPixel.h');
  g.global('strip', `Adafruit_NeoPixel strip(${count}, ${p}, NEO_GRB + NEO_KHZ800);`);
  g.setup('strip', 'strip.begin();\nstrip.show();');
  g.part('neopixel', { pin: p, count });
};
category('lights', 'Lights', '#9966FF', [
  block('led_set', 'turn LED on pin %PIN %STATE', { PIN: pin('output', 'LED_BUILTIN'), STATE: ON_OFF }, 'do', (b, g) => {
    const p = b.getFieldValue('PIN');
    g.output(p);
    g.part('led', { pin: p });
    const flip = g.board.ledInverted && (p === 'LED_BUILTIN' || p === g.board.led);
    const state = b.getFieldValue('STATE');
    return `digitalWrite(${p}, ${flip ? (state === 'HIGH' ? 'LOW' : 'HIGH') : state});${flip ? '  // this built-in LED is wired the other way round' : ''}\n`;
  }),
  block('led_blink', 'blink LED on pin %PIN %N times', { PIN: pin('output', 'LED_BUILTIN'), N: num(3) }, 'do', (b, g) => {
    const p = b.getFieldValue('PIN');
    g.output(p);
    g.part('led', { pin: p });
    g.helper('blink', `void blink(int pin, int times) {\n  for (int i = 0; i < times; i++) {\n    digitalWrite(pin, HIGH);\n    delay(200);\n    digitalWrite(pin, LOW);\n    delay(200);\n  }\n}`);
    return `blink(${p}, ${g.value(b, 'N')});\n`;
  }),
  block('led_brightness', 'set LED on pin %PIN to %N % brightness', { PIN: pin('pwm', '9'), N: num(50) }, 'do', (b, g) => {
    const p = b.getFieldValue('PIN');
    const code = g.value(b, 'N', MULTIPLY);
    g.output(p);
    g.part('led', { pin: p });
    return `analogWrite(${p}, ${g.isLiteral(code) ? Math.round(Math.max(0, Math.min(100, Number(code))) * 2.55) : `constrain(${code} * 2.55, 0, 255)`});\n`;
  }),
  block('led_fade', 'fade LED on pin %PIN %BR from %A to %B % in %N seconds', { PIN: pin('pwm', '9'), A: num(0), B: num(100), N: num(1) }, 'do', (b, g) => {
    const p = b.getFieldValue('PIN');
    g.output(p);
    g.part('led', { pin: p });
    g.helper('fade', `void fade(int pin, float from, float to, unsigned long duration) {\n  for (int step = 0; step <= 100; step++) {\n    analogWrite(pin, (from + (to - from) * step / 100) * 2.55);\n    delay(duration / 100);\n  }\n}`);
    return `fade(${p}, ${g.value(b, 'A')}, ${g.value(b, 'B')}, ${g.millis(b, 'N')});\n`;
  }),
  block('led_rgb', 'set RGB LED %R %G %B to %COLOUR', { R: pin('pwm', '9'), G: pin('pwm', '10'), B: pin('pwm', '11'), COLOUR: colour('#ff0000') }, 'do', (b, g) => {
    const pins = ['R', 'G', 'B'].map((name) => b.getFieldValue(name));
    pins.forEach((p) => g.output(p));
    g.part('rgb', { r: pins[0], g: pins[1], b: pins[2] });
    g.helper('setRgb', `void setRgb(int red, int green, int blue, uint32_t colour) {\n  analogWrite(red, (colour >> 16) & 255);\n  analogWrite(green, (colour >> 8) & 255);\n  analogWrite(blue, colour & 255);\n}`);
    return `setRgb(${pins.join(', ')}, ${g.value(b, 'COLOUR')});\n`;
  }, { tip: 'For a common-cathode RGB LED: the longest leg goes to GND.' }),
  'NeoPixel strip',
  block('neo_setup', 'NeoPixel strip on pin %PIN with %COUNT lights', { PIN: pin('output', '6'), COUNT: field({ type: 'field_number', value: 8, min: 1, max: 600, precision: 1 }) }, 'do', (b, g) => {
    strip(g, b);
    return '';
  }, { tip: 'Say once where the strip is connected.' }),
  block('neo_set', 'set light %N to %COLOUR', { N: num(1), COLOUR: colour('#00c2a8') }, 'do', (b, g) => {
    strip(g, b);
    const n = g.value(b, 'N', ADD, '1');
    return `strip.setPixelColor(${g.isLiteral(n) ? Math.max(0, Number(n) - 1) : `${n} - 1`}, ${g.value(b, 'COLOUR')});\nstrip.show();\n`;
  }, { tip: 'The first light is number 1.' }),
  block('neo_fill', 'set all lights to %COLOUR', { COLOUR: colour('#ff4c4c') }, 'do', (b, g) => {
    strip(g, b);
    return `strip.fill(${g.value(b, 'COLOUR')});\nstrip.show();\n`;
  }),
  block('neo_rainbow', 'show a rainbow, shifted by %N', { N: num(0) }, 'do', (b, g) => {
    strip(g, b);
    return `strip.rainbow((long)(${g.value(b, 'N')}) * 655);\nstrip.show();\n`;
  }, { tip: 'Count the shift from 0 to 100 to make the rainbow move once around.' }),
  block('neo_brightness', 'set strip brightness to %N %', { N: num(40) }, 'do', (b, g) => {
    strip(g, b);
    return `strip.setBrightness(constrain(${g.value(b, 'N', MULTIPLY)} * 2.55, 0, 255));\nstrip.show();\n`;
  }),
  block('neo_clear', 'turn all lights off', {}, 'do', (b, g) => {
    strip(g, b);
    return 'strip.clear();\nstrip.show();\n';
  }),
  'Colours',
  block('colour_pick', '%COLOUR', { COLOUR: field({ type: 'field_colour', colour: '#ff0000' }) }, 'Colour', (b) => call(`0x${b.getFieldValue('COLOUR').slice(1).toUpperCase()}`)),
  block('colour_rgb', 'red %R green %G blue %B', { R: num(255), G: num(120), B: num(0) }, 'Colour', (b, g) => {
    g.helper('rgb', 'uint32_t rgb(int red, int green, int blue) {\n  return ((uint32_t)constrain(red, 0, 255) << 16) | ((uint32_t)constrain(green, 0, 255) << 8) | constrain(blue, 0, 255);\n}');
    return call(`rgb(${g.value(b, 'R')}, ${g.value(b, 'G')}, ${g.value(b, 'B')})`);
  }, { tip: 'Each part goes from 0 to 255.' }),
  block('colour_wheel', 'rainbow colour %N', { N: num(50) }, 'Colour', (b, g) => {
    g.helper('wheel', `uint32_t wheel(int position) {\n  position = ((position % 100) + 100) % 100;\n  int part = position % 33 * 7.7;\n  if (position < 33) return ((uint32_t)(255 - part) << 16) | ((uint32_t)part << 8);\n  if (position < 66) return ((uint32_t)(255 - part) << 8) | part;\n  return ((uint32_t)part << 16) | (255 - part);\n}`);
    return call(`wheel(${g.value(b, 'N')})`);
  }, { tip: 'From 0 to 100, once around the colour wheel.' })
]);

// ---- Displays -------------------------------------------------------------------------------
const lcd = (g) => {
  const setup = g.config('lcd_setup');
  const address = setup?.getFieldValue('ADDRESS') || '0x27';
  const [columns, rows] = (setup?.getFieldValue('SIZE') || '16x2').split('x');
  g.include('Wire.h');
  g.include('LiquidCrystal_I2C.h');
  g.global('lcd', `LiquidCrystal_I2C lcd(${address}, ${columns}, ${rows});`);
  g.setup('lcd', 'lcd.init();\nlcd.backlight();');
  g.part('lcd', { address: Number(address), columns: Number(columns), rows: Number(rows) });
};
const oled = (g) => {
  const address = g.config('oled_setup')?.getFieldValue('ADDRESS') || '0x3C';
  g.include('Wire.h');
  g.include('Adafruit_GFX.h');
  g.include('Adafruit_SSD1306.h');
  g.global('oled', 'Adafruit_SSD1306 oled(128, 64, &Wire, -1);');
  g.setup('oled', `oled.begin(SSD1306_SWITCHCAPVCC, ${address});\noled.clearDisplay();\noled.setTextColor(SSD1306_WHITE, SSD1306_BLACK);`);
  g.part('oled', { address: Number(address) });
};
const digits = (g) => {
  const setup = g.config('digits_setup');
  const clk = setup?.getFieldValue('CLK') || g.usual('output', '2');
  const dio = setup?.getFieldValue('DIO') || g.usual('output', '3');
  g.include('TM1637Display.h');
  g.global('digits', `TM1637Display digits(${clk}, ${dio});`);
  g.setup('digits', 'digits.setBrightness(5);\ndigits.clear();');
  g.part('digits', { clk, dio });
};
const matrix = (g) => {
  const setup = g.config('matrix_setup');
  const [din, cs, clk] = ['DIN', 'CS', 'CLK'].map((name, i) => setup?.getFieldValue(name) || g.usual('output', ['11', '10', '13'][i]));
  [din, cs, clk].forEach((p) => g.output(p));
  g.global('matrix', 'byte matrixRows[8];');
  g.setup('matrix', 'startMatrix();');
  g.helper('matrix', `// MAX7219 8x8 LED matrix
void matrixSend(byte address, byte value) {
  digitalWrite(${cs}, LOW);
  shiftOut(${din}, ${clk}, MSBFIRST, address);
  shiftOut(${din}, ${clk}, MSBFIRST, value);
  digitalWrite(${cs}, HIGH);
}
void matrixRow(int row, byte dots) {
  if (row < 0 || row > 7) return;
  matrixRows[row] = dots;
  matrixSend(row + 1, dots);
}
void startMatrix() {
  matrixSend(0x0F, 0);  // normal mode
  matrixSend(0x09, 0);  // plain dots
  matrixSend(0x0B, 7);  // use all 8 rows
  matrixSend(0x0A, 4);  // brightness 0 to 15
  matrixSend(0x0C, 1);  // on
  for (int row = 0; row < 8; row++) matrixRow(row, 0);
}`);
  g.part('matrix', { din, cs, clk });
};
const FACE = [[0, 0, 0, 0, 0, 0, 0, 0], [0, 1, 1, 0, 0, 1, 1, 0], [0, 1, 1, 0, 0, 1, 1, 0], [0, 0, 0, 0, 0, 0, 0, 0], [1, 0, 0, 0, 0, 0, 0, 1], [0, 1, 0, 0, 0, 0, 1, 0], [0, 0, 1, 1, 1, 1, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0]];
category('display', 'Displays', '#7C5CFC', [
  'LCD (I2C)',
  block('lcd_setup', 'LCD %SIZE at address %ADDRESS', { SIZE: menu('16x2', '20x4'), ADDRESS: menu('0x27', '0x3F') }, 'do', (b, g) => { lcd(g); return ''; },
    { tip: 'Only needed for a 20x4 display or address 0x3F.' }),
  block('lcd_print', 'LCD show %TEXT at column %X row %Y', { TEXT: txt('Hello!'), X: num(1), Y: num(1) }, 'do', (b, g) => {
    lcd(g);
    const at = (name) => { const v = g.value(b, name, ADD, '1'); return g.isLiteral(v) ? String(Math.max(0, Number(v) - 1)) : `${v} - 1`; };
    return `lcd.setCursor(${at('X')}, ${at('Y')});\nlcd.print(${g.printable(b, 'TEXT')});\n`;
  }, { tip: 'Column 1, row 1 is the top left corner.' }),
  block('lcd_clear', 'LCD clear', {}, 'do', (b, g) => { lcd(g); return 'lcd.clear();\n'; }),
  block('lcd_light', 'turn LCD light %STATE', { STATE: menu(['on', 'backlight'], ['off', 'noBacklight']) }, 'do', (b, g) => { lcd(g); return `lcd.${b.getFieldValue('STATE')}();\n`; }),
  'OLED 128×64 (I2C)',
  block('oled_setup', 'OLED at address %ADDRESS', { ADDRESS: menu('0x3C', '0x3D') }, 'do', (b, g) => { oled(g); return ''; }, { tip: 'Only needed for address 0x3D.' }),
  block('oled_print', 'OLED write %TEXT %BR at x %X y %Y size %SIZE', { TEXT: txt('Hello!'), X: num(0), Y: num(0), SIZE: menu(['small', '1'], ['medium', '2'], ['large', '3']) }, 'do', (b, g) => {
    oled(g);
    return `oled.setTextSize(${b.getFieldValue('SIZE')});\noled.setCursor(${g.value(b, 'X')}, ${g.value(b, 'Y')});\noled.print(${g.printable(b, 'TEXT')});\n`;
  }),
  block('oled_shape', 'OLED draw %SHAPE at x %X y %Y %BR width %W height %H', { SHAPE: menu(['box', 'drawRect'], ['filled box', 'fillRect'], ['circle', 'circle'], ['line', 'line']), X: num(10), Y: num(20), W: num(40), H: num(20) }, 'do', (b, g) => {
    oled(g);
    const [x, y, w, h] = ['X', 'Y', 'W', 'H'].map((name) => g.value(b, name, ADD));
    const shape = b.getFieldValue('SHAPE');
    if (shape === 'circle') return `oled.drawCircle(${x}, ${y}, (${w}) / 2, SSD1306_WHITE);\n`;
    if (shape === 'line') return `oled.drawLine(${x}, ${y}, ${x} + ${w}, ${y} + ${h}, SSD1306_WHITE);\n`;
    return `oled.${shape}(${x}, ${y}, ${w}, ${h}, SSD1306_WHITE);\n`;
  }),
  block('oled_show', 'OLED update the screen', {}, 'do', (b, g) => { oled(g); return 'oled.display();\n'; }, { tip: 'Drawing appears only after this block.' }),
  block('oled_clear', 'OLED clear', {}, 'do', (b, g) => { oled(g); return 'oled.clearDisplay();\n'; }),
  '4-digit display (TM1637)',
  block('digits_setup', '4-digit display CLK %CLK DIO %DIO', { CLK: pin('output', '2'), DIO: pin('output', '3') }, 'do', (b, g) => { digits(g); return ''; }),
  block('digits_show', 'show number %N', { N: num(1234) }, 'do', (b, g) => { digits(g); return `digits.showNumberDec(${g.value(b, 'N')});\n`; }),
  block('digits_time', 'show time %H : %M', { H: num(12), M: num(30) }, 'do', (b, g) => {
    digits(g);
    return `digits.showNumberDecEx((int)(${g.value(b, 'H')}) * 100 + (int)(${g.value(b, 'M')}), 0b01000000, true);\n`;
  }),
  block('digits_clear', 'clear 4-digit display', {}, 'do', (b, g) => { digits(g); return 'digits.clear();\n'; }),
  '8×8 matrix (MAX7219)',
  block('matrix_setup', '8×8 matrix DIN %DIN CS %CS CLK %CLK', { DIN: pin('output', '11'), CS: pin('output', '10'), CLK: pin('output', '13') }, 'do', (b, g) => { matrix(g); return ''; }),
  block('matrix_show', '8×8 matrix show %IMAGE', { IMAGE: field({ type: 'field_bitmap', width: 8, height: 8, value: FACE }) }, 'do', (b, g) => {
    matrix(g);
    const rows = b.getFieldValue('IMAGE').map((row) => `B${row.map((cell) => (cell ? 1 : 0)).join('')}`);
    g.helper('showImage', 'void showImage(const byte (&rows)[8]) {\n  for (int row = 0; row < 8; row++) matrixRow(row, rows[row]);\n}');
    return `{\n  const byte image[8] = {${rows.join(', ')}};\n  showImage(image);\n}\n`;
  }),
  block('matrix_dot', '8×8 matrix turn dot %X , %Y %STATE', { X: num(1), Y: num(1), STATE: menu(['on', 'true'], ['off', 'false']) }, 'do', (b, g) => {
    matrix(g);
    g.helper('matrixDot', `void matrixDot(int x, int y, bool on) {
  if (x < 1 || x > 8 || y < 1 || y > 8) return;
  matrixRow(y - 1, on ? matrixRows[y - 1] | (128 >> (x - 1)) : matrixRows[y - 1] & ~(128 >> (x - 1)));
}`);
    return `matrixDot(${g.value(b, 'X')}, ${g.value(b, 'Y')}, ${b.getFieldValue('STATE')});\n`;
  }),
  block('matrix_clear', '8×8 matrix clear', {}, 'do', (b, g) => { matrix(g); return 'for (int row = 0; row < 8; row++) matrixRow(row, 0);\n'; })
]);

// ---- Motors ---------------------------------------------------------------------------------
const servo = (g, p) => {
  const name = `servo${p}`;
  g.include(g.family === 'esp32' ? 'ESP32Servo.h' : 'Servo.h');
  g.global(name, `Servo ${name};`);
  g.setup(name, `${name}.attach(${p});`);
  g.part('servo', { pin: p });
  return name;
};
const wheels = (g) => {
  const setup = g.config('motor_setup');
  const pins = ['LEN', 'LA', 'LB', 'REN', 'RA', 'RB'].map((name, i) => setup?.getFieldValue(name) || g.usual(i % 3 ? 'output' : 'pwm', ['5', '7', '8', '6', '9', '10'][i]));
  pins.forEach((p) => g.output(p));
  g.part('motor', { name: 'Left', en: pins[0], a: pins[1], b: pins[2] });
  g.part('motor', { name: 'Right', en: pins[3], a: pins[4], b: pins[5] });
  g.helper('runMotor', `// Speed from -100 (full backward) to 100 (full forward).\nvoid runMotor(int enable, int in1, int in2, int speed) {\n  digitalWrite(in1, speed > 0);\n  digitalWrite(in2, speed < 0);\n  analogWrite(enable, constrain(abs(speed), 0, 100) * 2.55);\n}`);
  g.helper('robot', `void leftMotor(int speed) { runMotor(${pins.slice(0, 3).join(', ')}, speed); }\nvoid rightMotor(int speed) { runMotor(${pins.slice(3).join(', ')}, speed); }`);
};
const stepper = (g) => {
  const setup = g.config('stepper_setup');
  const p = ['A', 'B', 'C', 'D'].map((name, i) => setup?.getFieldValue(name) || g.usual('output', ['8', '9', '10', '11'][i]));
  g.include('Stepper.h');
  g.global('stepper', `Stepper stepper(2048, ${p[0]}, ${p[2]}, ${p[1]}, ${p[3]});  // 28BYJ-48: 2048 steps per turn`);
  g.setup('stepper', 'stepper.setSpeed(10);');
};
category('motors', 'Motors', '#4C97FF', [
  block('servo_write', 'set servo on pin %PIN to %ANGLE °', { PIN: pin('pwm', '9'), ANGLE: num(90) }, 'do', (b, g) =>
    `${servo(g, b.getFieldValue('PIN'))}.write(${g.value(b, 'ANGLE')});\n`, { tip: 'From 0 to 180 degrees.' }),
  block('servo_glide', 'turn servo on pin %PIN %BR to %ANGLE ° in %N seconds', { PIN: pin('pwm', '9'), ANGLE: num(180), N: num(1) }, 'do', (b, g) => {
    const name = servo(g, b.getFieldValue('PIN'));
    g.helper('glide', `void glide(Servo &servo, int target, unsigned long duration) {\n  int from = servo.read();\n  int steps = max(1, abs(target - from));\n  for (int step = 1; step <= steps; step++) {\n    servo.write(from + (long)(target - from) * step / steps);\n    delay(duration / steps);\n  }\n}`);
    return `glide(${name}, ${g.value(b, 'ANGLE')}, ${g.millis(b, 'N')});\n`;
  }),
  block('servo_read', 'angle of servo on pin %PIN', { PIN: pin('pwm', '9') }, 'Number', (b, g) => call(`${servo(g, b.getFieldValue('PIN'))}.read()`)),
  'Robot wheels (L298N)',
  block('motor_setup', 'wheels, left: EN %LEN IN1 %LA IN2 %LB %BR right: EN %REN IN1 %RA IN2 %RB', { LEN: pin('pwm', '5'), LA: pin('output', '7'), LB: pin('output', '8'), REN: pin('pwm', '6'), RA: pin('output', '9'), RB: pin('output', '10') }, 'do',
    (b, g) => { wheels(g); return ''; }, { tip: 'Only needed when your motor driver uses other pins.' }),
  block('robot_drive', 'drive %DIR at %N % speed', { DIR: menu(['forward ↑', '1,1'], ['backward ↓', '-1,-1'], ['left ←', '-1,1'], ['right →', '1,-1']), N: num(70) }, 'do', (b, g) => {
    wheels(g);
    const speed = g.value(b, 'N', UNARY);
    const [left, right] = b.getFieldValue('DIR').split(',').map((sign) => (sign === '-1' ? `-${speed}` : speed));
    return `leftMotor(${left});\nrightMotor(${right});\n`;
  }),
  block('robot_wheel', 'run %SIDE wheel at %N %', { SIDE: menu(['left', 'leftMotor'], ['right', 'rightMotor']), N: num(70) }, 'do', (b, g) => {
    wheels(g);
    return `${b.getFieldValue('SIDE')}(${g.value(b, 'N')});\n`;
  }, { tip: 'A negative number turns the wheel backward.' }),
  block('robot_stop', 'stop driving', {}, 'do', (b, g) => { wheels(g); return 'leftMotor(0);\nrightMotor(0);\n'; }),
  'Stepper and relay',
  block('stepper_setup', 'stepper on pins %A %B %C %D', { A: pin('output', '8'), B: pin('output', '9'), C: pin('output', '10'), D: pin('output', '11') }, 'do', (b, g) => { stepper(g); return ''; }),
  block('stepper_turn', 'turn stepper %N %UNIT', { N: num(90), UNIT: menu(['degrees', 'deg'], ['steps', 'step']) }, 'do', (b, g) => {
    stepper(g);
    const n = g.value(b, 'N', MULTIPLY);
    return `stepper.step(${b.getFieldValue('UNIT') === 'deg' ? `${decimal(n)} * 2048 / 360` : n});\n`;
  }, { tip: 'A negative number turns the other way.' }),
  block('relay_set', 'turn relay on pin %PIN %STATE', { PIN: pin('output', '7'), STATE: ON_OFF }, 'do', (b, g) => {
    const p = b.getFieldValue('PIN');
    g.output(p);
    g.part('led', { pin: p });
    return `digitalWrite(${p}, ${b.getFieldValue('STATE')});\n`;
  })
]);

// ---- Sound ----------------------------------------------------------------------------------
const NOTES = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5', 'A5', 'B5', 'C6'];
const HERTZ = [262, 294, 330, 349, 392, 440, 494, 523, 587, 659, 698, 784, 880, 988, 1047];
const buzzer = (g, b) => {
  const p = b.getFieldValue('PIN');
  g.output(p);
  g.part('buzzer', { pin: p });
  return p;
};
category('sound', 'Sound', '#CF63CF', [
  block('sound_note', 'play %NOTE for %N seconds on pin %PIN', { NOTE: menu(...NOTES.map((name, i) => [name, String(HERTZ[i])])), N: num(0.5), PIN: pin('output', '8') }, 'do', (b, g) => {
    const p = buzzer(g, b);
    return `tone(${p}, ${b.getFieldValue('NOTE')});\ndelay(${g.millis(b, 'N')});\nnoTone(${p});\n`;
  }),
  block('sound_tone', 'play %HZ Hz for %N seconds on pin %PIN', { HZ: num(440), N: num(0.5), PIN: pin('output', '8') }, 'do', (b, g) => {
    const p = buzzer(g, b);
    return `tone(${p}, ${g.value(b, 'HZ')});\ndelay(${g.millis(b, 'N')});\nnoTone(${p});\n`;
  }),
  block('sound_start', 'start sound %HZ Hz on pin %PIN', { HZ: num(440), PIN: pin('output', '8') }, 'do', (b, g) => `tone(${buzzer(g, b)}, ${g.value(b, 'HZ')});\n`),
  block('sound_stop', 'stop sound on pin %PIN', { PIN: pin('output', '8') }, 'do', (b, g) => `noTone(${buzzer(g, b)});\n`),
  block('sound_effect', 'play sound effect %KIND on pin %PIN', { KIND: menu(['success', '523,659,784,1047'], ['error', '330,262,196'], ['alarm', '988,740,988,740,988,740'], ['coin', '988,1319'], ['start up', '262,392,523,784']), PIN: pin('output', '8') }, 'do', (b, g) => {
    const p = buzzer(g, b);
    g.helper('playNotes', 'void playNotes(int pin, const int *notes, int count) {\n  for (int i = 0; i < count; i++) {\n    tone(pin, notes[i]);\n    delay(120);\n  }\n  noTone(pin);\n}');
    const notes = b.getFieldValue('KIND').split(',');
    return `{\n  const int notes[] = {${notes.join(', ')}};\n  playNotes(${p}, notes, ${notes.length});\n}\n`;
  })
]);

// ---- Sensors --------------------------------------------------------------------------------
category('sensors', 'Sensors', '#3FA3CF', [
  block('button_pressed', 'button on pin %PIN pressed?', { PIN: pin('digital', '2') }, 'Boolean', (b, g) => {
    const p = b.getFieldValue('PIN');
    g.input(p, true);
    g.part('button', { pin: p });
    return [`digitalRead(${p}) == LOW`, EQUALITY];
  }, { tip: 'Connect the button between the pin and GND. No resistor needed.' }),
  block('ultrasonic', 'distance in cm, trig %TRIG echo %ECHO', { TRIG: pin('output', '9'), ECHO: pin('digital', '10') }, 'Number', (b, g) => {
    const [trig, echo] = [b.getFieldValue('TRIG'), b.getFieldValue('ECHO')];
    g.output(trig);
    g.input(echo);
    g.part('ultrasonic', { trig, echo });
    g.helper('distanceCm', `// HC-SR04: returns 400 when nothing is in range.\nfloat distanceCm(int trig, int echo) {\n  digitalWrite(trig, LOW);\n  delayMicroseconds(2);\n  digitalWrite(trig, HIGH);\n  delayMicroseconds(10);\n  digitalWrite(trig, LOW);\n  unsigned long time = pulseIn(echo, HIGH, 30000UL);\n  return time == 0 ? 400 : time / 58.0;\n}`);
    return call(`distanceCm(${trig}, ${echo})`);
  }),
  block('dht_read', '%WHAT from %MODEL pin %PIN', { WHAT: menu(['temperature °C', 'readTemperature'], ['humidity %', 'readHumidity']), MODEL: menu('DHT11', 'DHT22'), PIN: pin('digital', '4') }, 'Number', (b, g) => {
    const p = b.getFieldValue('PIN');
    g.include('DHT.h');
    g.global(`dht${p}`, `DHT dht${p}(${p}, ${b.getFieldValue('MODEL')});`);
    g.setup(`dht${p}`, `dht${p}.begin();`);
    g.part('dht', { pin: p, model: b.getFieldValue('MODEL') });
    return call(`dht${p}.${b.getFieldValue('WHAT')}()`);
  }),
  block('sensor_level', '%KIND level on pin %PIN (%)', { KIND: menu('light', 'soil moisture', 'gas', 'sound', 'water', 'potentiometer', 'flame'), PIN: pin('analog', 'A0') }, 'Number', (b, g) => {
    const p = b.getFieldValue('PIN');
    g.analogReady();
    g.part('analog', { pin: p, label: b.getFieldValue('KIND') });
    return [`map(analogRead(${p}), 0, 1023, 0, 100)`, ATOMIC];
  }, { tip: 'Any analog sensor, as a number from 0 to 100. Some sensors give a lower number for more light or water.' }),
  block('motion_seen', 'motion seen on pin %PIN?', { PIN: pin('digital', '7') }, 'Boolean', (b, g) => {
    const p = b.getFieldValue('PIN');
    g.input(p);
    g.part('switch', { pin: p, label: 'Motion' });
    return [`digitalRead(${p}) == HIGH`, EQUALITY];
  }, { tip: 'For a PIR motion sensor.' }),
  block('joystick', 'joystick %AXIS on pin %PIN', { AXIS: menu(['left/right', 'x'], ['up/down', 'y']), PIN: pin('analog', 'A0') }, 'Number', (b, g) => {
    const p = b.getFieldValue('PIN');
    g.analogReady();
    g.part('analog', { pin: p, label: 'Joystick' });
    return call(`map(analogRead(${p}), 0, 1023, -100, 100)`);
  }, { tip: 'From -100 to 100. The middle is about 0.' }),
  block('lm35', 'temperature °C from LM35 on pin %PIN', { PIN: pin('analog', 'A0') }, 'Number', (b, g) => {
    const p = b.getFieldValue('PIN');
    g.analogReady();
    g.part('analog', { pin: p, label: 'LM35' });
    return [`analogRead(${p}) * ${g.small || g.family === 'renesas' ? '500.0' : '330.0'} / 1023.0`, MULTIPLY];
  }),
  block('ds18b20', 'temperature °C from DS18B20 on pin %PIN', { PIN: pin('digital', '5') }, 'Number', (b, g) => {
    const p = b.getFieldValue('PIN');
    g.include('OneWire.h');
    g.include('DallasTemperature.h');
    g.global(`probe${p}`, `OneWire wire${p}(${p});\nDallasTemperature probe${p}(&wire${p});`);
    g.setup(`probe${p}`, `probe${p}.begin();`);
    g.helper('probeCelsius', 'float probeCelsius(DallasTemperature &probe) {\n  probe.requestTemperatures();\n  return probe.getTempCByIndex(0);\n}');
    return call(`probeCelsius(probe${p})`);
  }, { tip: 'Needs a 4.7k resistor between the data pin and 5V.' }),
  '-',
  block('ir_received', 'new IR remote button on pin %PIN?', { PIN: pin('digital', '11') }, 'Boolean', (b, g) => {
    const p = b.getFieldValue('PIN');
    g.include('IRremote.hpp');
    g.global('irCode', 'int irCode = 0;');
    g.setup('ir', `IrReceiver.begin(${p});`);
    g.helper('irReceived', `bool irReceived() {\n  if (!IrReceiver.decode()) return false;\n  bool repeated = IrReceiver.decodedIRData.flags & IRDATA_FLAGS_IS_REPEAT;\n  if (!repeated) irCode = IrReceiver.decodedIRData.command;\n  IrReceiver.resume();\n  return !repeated;\n}`);
    return call('irReceived()');
  }),
  block('ir_code', 'IR button number', {}, 'Number', (b, g) => { g.global('irCode', 'int irCode = 0;'); return call('irCode'); }, { tip: 'Print it once to learn the number of each button on your remote.' }),
  block('rfid_seen', 'RFID card held up?', {}, 'Boolean', (b, g) => {
    g.include('SPI.h');
    g.include('MFRC522.h');
    g.global('rfid', g.small ? 'MFRC522 rfid(SS, 9);  // reader: SDA to the SS pin (10 on an Uno), RST to 9'
      : 'MFRC522 rfid(SS, UINT8_MAX);  // reader: SDA to the SS pin, RST to 3.3V');
    g.global('cardId', 'String cardId;');
    g.setup('rfid', 'SPI.begin();\nrfid.PCD_Init();');
    g.helper('cardSeen', `bool cardSeen() {\n  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) return false;\n  cardId = "";\n  for (byte i = 0; i < rfid.uid.size; i++) {\n    if (rfid.uid.uidByte[i] < 16) cardId += "0";\n    cardId += String(rfid.uid.uidByte[i], HEX);\n  }\n  cardId.toUpperCase();\n  rfid.PICC_HaltA();\n  return true;\n}`);
    return call('cardSeen()');
  }, { tip: 'For the RC522 reader. On an Uno: SDA 10, SCK 13, MOSI 11, MISO 12, RST 9, 3.3V.' }),
  block('rfid_id', 'RFID card number', {}, 'String', (b, g) => { g.global('cardId', 'String cardId;'); return call('cardId'); }),
  block('keypad_key', 'key pressed on 4×4 keypad', {}, 'String', (b, g) => {
    const taken = new Set();
    const pins = ['9', '8', '7', '6', '5', '4', '3', '2'].map((wanted) => { const p = suggestPin(g.board, 'output', wanted, taken); taken.add(p); return p; });
    const [rows, columns] = [pins.slice(0, 4), pins.slice(4)];
    g.include('Keypad.h');
    g.global('keypad', `const char keys[4][4] = {{'1', '2', '3', 'A'}, {'4', '5', '6', 'B'}, {'7', '8', '9', 'C'}, {'*', '0', '#', 'D'}};\nbyte rowPins[4] = {${rows.join(', ')}};\nbyte columnPins[4] = {${columns.join(', ')}};\nKeypad keypad((char *)keys, rowPins, columnPins, 4, 4);`);
    g.helper('readKey', 'String readKey() {\n  char key = keypad.getKey();\n  return key ? String(key) : String("");\n}');
    return call('readKey()');
  }, { tip: 'Rows on pins 9, 8, 7, 6 and columns on 5, 4, 3, 2 of an Uno; the code shows the pins for other boards. Empty when no key is pressed.' }),
  '-',
  block('mpu_angle', 'tilt angle %AXIS from MPU6050', { AXIS: menu('X', 'Y', 'Z') }, 'Number', (b, g) => {
    g.include('Wire.h');
    g.include('MPU6050_light.h');
    g.global('mpu', 'MPU6050 mpu(Wire);');
    g.setup('mpu', 'Wire.begin();\nmpu.begin();\nmpu.calcOffsets();  // keep the sensor still while starting');
    g.background('mpu', 'mpu.update();');
    return call(`mpu.getAngle${b.getFieldValue('AXIS')}()`);
  }),
  block('bmp_read', '%WHAT from BMP280', { WHAT: menu(['air pressure hPa', 'readPressure'], ['temperature °C', 'readTemperature'], ['altitude m', 'readAltitude']) }, 'Number', (b, g) => {
    g.include('Adafruit_BMP280.h');
    g.global('bmp', 'Adafruit_BMP280 bmp;');
    g.setup('bmp', 'if (!bmp.begin(0x76)) bmp.begin(0x77);');
    const what = b.getFieldValue('WHAT');
    return what === 'readPressure' ? ['bmp.readPressure() / 100.0', MULTIPLY] : call(`bmp.${what}()`);
  }),
  block('scale_read', 'weight from HX711 %BR DT %DT SCK %SCK factor %FACTOR', { DT: pin('digital', '3'), SCK: pin('output', '2'), FACTOR: num(420) }, 'Number', (b, g) => {
    g.include('HX711.h');
    g.global('scale', 'HX711 scale;');
    g.setup('scale', `scale.begin(${b.getFieldValue('DT')}, ${b.getFieldValue('SCK')});\nscale.set_scale(${decimal(g.value(b, 'FACTOR'))});\nscale.tare();`);
    return call('scale.get_units(5)');
  }, { tip: 'Change the factor until a known weight shows the right number.' }),
  block('touch_read', 'touch on pin %PIN?', { PIN: pin('digital', '4') }, 'Boolean', (b, g) => {
    const p = b.getFieldValue('PIN');
    if (!g.board.touch) {
      g.input(p);
      g.part('switch', { pin: p, label: 'Touch' });
      return [`digitalRead(${p}) == HIGH`, EQUALITY];
    }
    g.helper('touched', '// Compares with the first reading, when nothing touched the pin.\nbool touched(int pin) {\n  static uint32_t rest[64];\n  uint32_t now = touchRead(pin);\n  if (!rest[pin]) rest[pin] = now;\n  return now > rest[pin] * 1.3 || now < rest[pin] * 0.7;\n}');
    return call(`touched(${p})`);
  }, { tip: 'Uses the built-in touch pins on an ESP32, and a TTP223 touch sensor on other boards.' })
]);

// ---- Operators ------------------------------------------------------------------------------
const maths = (type, label, sign, order) => block(type, `%A ${label} %B`, { A: num(0), B: num(0) }, 'Number', (b, g) => {
  let [a, c] = [g.value(b, 'A', order), g.value(b, 'B', order === ADD ? MULTIPLY : UNARY)];
  // Plain Arduino integers overflow at 32767 and drop decimals, so multiply and divide use decimals.
  if (order === MULTIPLY) {
    if (g.isLiteral(c)) c = decimal(c);
    else if (g.isLiteral(a)) a = decimal(a);
    else a = `(${g.number})${a}`;
  }
  return [`${a} ${sign} ${c}`, order];
});
const compare = (type, sign) => block(type, `%A ${sign === '==' ? '=' : sign} %B`, { A: num(0), B: num(50) }, 'Boolean', (b, g) =>
  [`${g.value(b, 'A', RELATION)} ${sign} ${g.value(b, 'B', RELATION)}`, sign === '==' ? EQUALITY : RELATION]);
category('operator', 'Operators', '#59C059', [
  maths('op_add', '+', '+', ADD), maths('op_subtract', '−', '-', ADD), maths('op_multiply', '×', '*', MULTIPLY), maths('op_divide', '÷', '/', MULTIPLY),
  block('op_random', 'pick random %A to %B', { A: num(1), B: num(10) }, 'Number', (b, g) => {
    // ESP boards already start from real random numbers.
    if (!g.esp) g.setup('random', `randomSeed(analogRead(${g.board.analog.at(-1)}) + micros());`);
    const to = g.value(b, 'B', ADD);
    return call(`random(${g.value(b, 'A')}, ${g.isLiteral(to) ? Number(to) + 1 : `${to} + 1`})`);
  }),
  '-',
  compare('op_lt', '<'), compare('op_equals', '=='), compare('op_gt', '>'),
  block('op_between', '%N is between %A and %B', { N: num(5), A: num(1), B: num(10) }, 'Boolean', (b, g) => {
    g.helper('between', 'bool between(double value, double low, double high) { return value >= low && value <= high; }');
    return call(`between(${g.value(b, 'N')}, ${g.value(b, 'A')}, ${g.value(b, 'B')})`);
  }),
  block('op_and', '%A and %B', { A: bool(), B: bool() }, 'Boolean', (b, g) => [`${g.value(b, 'A', EQUALITY, 'false')} && ${g.value(b, 'B', EQUALITY, 'false')}`, AND]),
  block('op_or', '%A or %B', { A: bool(), B: bool() }, 'Boolean', (b, g) => [`${g.value(b, 'A', EQUALITY, 'false')} || ${g.value(b, 'B', EQUALITY, 'false')}`, OR]),
  block('op_not', 'not %A', { A: bool() }, 'Boolean', (b, g) => [`!${g.value(b, 'A', UNARY, 'false')}`, UNARY]),
  '-',
  block('op_map', 'map %N : %A – %B to %C – %D', { N: num(512), A: num(0), B: num(1023), C: num(0), D: num(100) }, 'Number', (b, g) => {
    g.helper('scaled', 'float scaled(float value, float fromLow, float fromHigh, float toLow, float toHigh) {\n  return (value - fromLow) * (toHigh - toLow) / (fromHigh - fromLow) + toLow;\n}');
    return call(`scaled(${['N', 'A', 'B', 'C', 'D'].map((name) => g.value(b, name)).join(', ')})`);
  }, { tip: 'Changes a number from one range to another. Handy for sensors.' }),
  block('op_constrain', 'keep %N between %A and %B', { N: num(120), A: num(0), B: num(100) }, 'Number', (b, g) =>
    call(`constrain(${g.value(b, 'N')}, ${g.value(b, 'A')}, ${g.value(b, 'B')})`)),
  block('op_mod', '%A mod %B', { A: num(10), B: num(3) }, 'Number', (b, g) => [`(long)${g.value(b, 'A', UNARY)} % (long)${g.value(b, 'B', UNARY, '1')}`, MULTIPLY]),
  block('op_round', 'round %N', { N: num(3.6) }, 'Number', (b, g) => call(`round(${g.value(b, 'N')})`)),
  block('op_minmax', '%KIND of %A and %B', { KIND: menu(['smaller', 'min'], ['larger', 'max']), A: num(3), B: num(8) }, 'Number', (b, g) =>
    call(`${b.getFieldValue('KIND')}((${g.number})${g.value(b, 'A', UNARY)}, (${g.number})${g.value(b, 'B', UNARY)})`)),
  block('op_math', '%OP of %N', { OP: menu(['abs', 'fabs'], ['square root', 'sqrt'], ['floor', 'floor'], ['ceiling', 'ceil'], ['sin', 'sin'], ['cos', 'cos'], ['tan', 'tan'], ['ln', 'log'], ['log', 'log10'], ['e ^', 'exp']), N: num(9) }, 'Number', (b, g) => {
    const op = b.getFieldValue('OP');
    const n = g.value(b, 'N', ['sin', 'cos', 'tan'].includes(op) ? UNARY : NONE);
    return call(['sin', 'cos', 'tan'].includes(op) ? `${op}(${n} * DEG_TO_RAD)` : `${op}(${n})`);
  }),
  'Text',
  block('str_join', 'join %A %B', { A: txt('apple '), B: txt('banana') }, 'String', (b, g) => [`${g.string(b, 'A', ADD)} + ${g.text(b, 'B', ADD)}`, ADD]),
  block('str_equals', 'text %A is %B ?', { A: txt('on'), B: txt('on') }, 'Boolean', (b, g) => [`${g.string(b, 'A', EQUALITY)} == ${g.text(b, 'B', EQUALITY)}`, EQUALITY]),
  block('str_contains', '%A contains %B ?', { A: txt('apple'), B: txt('a') }, 'Boolean', (b, g) => [`${g.string(b, 'A', ATOMIC)}.indexOf(${g.text(b, 'B')}) >= 0`, RELATION]),
  block('str_letter', 'letter %N of %A', { N: num(1), A: txt('apple') }, 'String', (b, g) => {
    g.helper('letterOf', 'String letterOf(const String &text, int position) {\n  return position >= 1 && position <= (int)text.length() ? String(text[position - 1]) : String("");\n}');
    return call(`letterOf(${g.text(b, 'A')}, ${g.value(b, 'N')})`);
  }),
  block('str_length', 'length of %A', { A: txt('apple') }, 'Number', (b, g) => call(`${g.string(b, 'A', ATOMIC)}.length()`)),
  block('str_number', 'number in text %A', { A: txt('42') }, 'Number', (b, g) => call(`${g.string(b, 'A', ATOMIC)}.toFloat()`)),
  block('str_decimals', '%N with %D decimals', { N: num(3.14159), D: num(1) }, 'String', (b, g) => call(`String((double)${g.value(b, 'N', UNARY)}, (unsigned int)${g.value(b, 'D', UNARY)})`)),
  block('number', '%NUM', { NUM: field({ type: 'field_number', value: 0 }) }, 'Number', (b) => {
    const n = Number(b.getFieldValue('NUM')) || 0;
    const code = Number.isInteger(n) ? (Math.abs(n) > 32767 ? `${n}L` : String(n)) : String(n);
    return [code, n < 0 ? UNARY : ATOMIC];
  }, { hidden: true }),
  block('words', '%TEXT', { TEXT: write('') }, 'String', (b, g) => call(g.quote(b.getFieldValue('TEXT'))), { hidden: true })
]);

// ---- Variables ------------------------------------------------------------------------------
category('variable', 'Variables', '#FF8C1A', [
  block('var_get', '%VAR', { VAR: variable(['Number', ''], 'my variable') }, 'Number', (b, g) => call(g.variable(b.getFieldValue('VAR')))),
  block('var_set', 'set %VAR to %VALUE', { VAR: variable(['Number', ''], 'my variable'), VALUE: num(0) }, 'do', (b, g) => `${g.variable(b.getFieldValue('VAR'))} = ${g.value(b, 'VALUE')};\n`),
  block('var_change', 'change %VAR by %VALUE', { VAR: variable(['Number', ''], 'my variable'), VALUE: num(1) }, 'do', (b, g) => `${g.variable(b.getFieldValue('VAR'))} += ${g.value(b, 'VALUE', NONE, '1')};\n`),
  block('textvar_get', '%VAR', { VAR: variable('String', 'message') }, 'String', (b, g) => call(g.variable(b.getFieldValue('VAR')))),
  block('textvar_set', 'set text %VAR to %VALUE', { VAR: variable('String', 'message'), VALUE: txt('hello') }, 'do', (b, g) => `${g.variable(b.getFieldValue('VAR'))} = ${g.text(b, 'VALUE')};\n`)
], { custom: 'ARDUINO_VARIABLES' });

const LIST = variable('List', 'readings');
const list = (b, g) => { g.listType(); return g.variable(b.getFieldValue('LIST')); };
category('list', 'Lists', '#FF661A', [
  block('list_add', 'add %VALUE to %LIST', { VALUE: num(1), LIST }, 'do', (b, g) => `${list(b, g)}.add(${g.value(b, 'VALUE')});\n`, { tip: 'Holds 32 numbers on an Uno and 256 on an ESP. When it is full, the oldest number is removed.' }),
  block('list_clear', 'delete all of %LIST', { LIST }, 'do', (b, g) => `${list(b, g)}.count = 0;\n`),
  block('list_set', 'replace item %N of %LIST with %VALUE', { N: num(1), LIST, VALUE: num(0) }, 'do', (b, g) => `${list(b, g)}.set(${g.value(b, 'N')}, ${g.value(b, 'VALUE')});\n`),
  block('list_get', 'item %N of %LIST', { N: num(1), LIST }, 'Number', (b, g) => call(`${list(b, g)}.get(${g.value(b, 'N')})`)),
  block('list_length', 'length of %LIST', { LIST }, 'Number', (b, g) => call(`${list(b, g)}.count`)),
  block('list_average', 'average of %LIST', { LIST }, 'Number', (b, g) => call(`${list(b, g)}.average()`), { tip: 'Smooths out a jumpy sensor.' }),
  block('list_contains', '%LIST contains %VALUE ?', { LIST, VALUE: num(1) }, 'Boolean', (b, g) => call(`${list(b, g)}.contains(${g.value(b, 'VALUE')})`))
], { custom: 'ARDUINO_LISTS' });

// "My Blocks" uses Blockly's own procedure blocks; see procedures.js.
category('procedure', 'My Blocks', '#FF6680', [], { custom: 'PROCEDURE' });

// ---- Serial ---------------------------------------------------------------------------------
category('serial', 'Serial', '#5B6B7B', [
  block('serial_print', 'print %TEXT', { TEXT: txt('Hello!') }, 'do', (b, g) => { g.serial(); return `Serial.println(${g.printable(b, 'TEXT')});\n`; }, { tip: 'Shows a line in the Serial tab.' }),
  block('serial_print_same', 'print %TEXT on the same line', { TEXT: txt('Hello ') }, 'do', (b, g) => { g.serial(); return `Serial.print(${g.printable(b, 'TEXT')});\n`; }),
  block('serial_plot', 'plot %NAME = %VALUE', { NAME: write('light'), VALUE: num(50) }, 'do', (b, g) => {
    g.serial();
    const name = b.getFieldValue('NAME').replace(/[:,\t\r\n]/g, ' ').trim() || 'value';
    return `Serial.print(F(${g.quote(`${name}:`)}));\nSerial.println(${g.value(b, 'VALUE')});\n`;
  }, { tip: 'Draws a live line in the chart on the Serial tab.' }),
  block('serial_available', 'serial message waiting?', {}, 'Boolean', (b, g) => { g.serial(); return ['Serial.available() > 0', RELATION]; }),
  block('serial_read', 'read serial message', {}, 'String', (b, g) => {
    g.serial();
    g.helper('readLine', 'String readLine() {\n  String line = Serial.readStringUntil(\'\\n\');\n  line.trim();\n  return line;\n}');
    return call('readLine()');
  }),
  block('serial_begin', 'use serial speed %BAUD', { BAUD: menu('9600', '19200', '38400', '57600', '115200') }, 'do', (b, g) => { g.serial(); return ''; }, { tip: 'Serial starts by itself at 9600. Choose the same speed in the Serial tab.' })
]);

// ---- Wireless -------------------------------------------------------------------------------
const bluetooth = (g) => {
  const setup = g.config('bt_setup');
  const [rx, tx, baud] = ['RX', 'TX', 'BAUD'].map((name, i) => setup?.getFieldValue(name) || (i < 2 ? g.usual(i ? 'output' : 'digital', ['10', '11'][i]) : '9600'));
  if (['samd', 'mbed', 'sam', 'teensy'].includes(g.family)) {
    g.global('bluetooth', '#define bluetooth Serial1  // the RX and TX pins of the board');
    g.setup('bluetooth', `bluetooth.begin(${baud});`);
  } else if (g.family === 'esp32') {
    g.global('bluetooth', 'HardwareSerial &bluetooth = Serial1;');
    g.setup('bluetooth', `bluetooth.begin(${baud}, SERIAL_8N1, ${rx}, ${tx});`);
  } else {
    g.include('SoftwareSerial.h');
    g.global('bluetooth', `SoftwareSerial bluetooth(${rx}, ${tx});`);
    g.setup('bluetooth', `bluetooth.begin(${baud});`);
  }
};
const wifi = (g) => {
  g.include(g.family === 'esp8266' ? 'ESP8266WiFi.h' : 'WiFi.h');
};
const mqtt = (g) => {
  wifi(g);
  g.include('PubSubClient.h');
  g.global('mqtt', 'WiFiClient mqttClient;\nPubSubClient mqtt(mqttClient);\nString mqttMessage;\nString mqttTopic;');
  g.background('mqtt', 'if (WiFi.status() == WL_CONNECTED) mqtt.loop();');
};
const espnow = (g, b) => {
  if (!g.board.wifi || !['esp32', 'esp8266'].includes(g.family)) { g.warn(b, `${g.board.name} has no ESP-NOW. Choose an ESP32 or ESP8266.`); return false; }
  const old = g.family === 'esp8266';
  wifi(g);
  g.include(old ? 'espnow.h' : 'esp_now.h');
  g.global('espnow', 'char espNowData[251];\nvolatile bool espNowNew = false;');
  const args = old ? 'uint8_t *mac, uint8_t *data, uint8_t len' : '#if ESP_ARDUINO_VERSION_MAJOR >= 3\nconst esp_now_recv_info_t *info,\n#else\nconst uint8_t *mac,\n#endif\nconst uint8_t *data, int len';
  g.helper('espNowReceive', `void espNowReceive(\n${args}) {\n  int size = len > 250 ? 250 : len;\n  memcpy(espNowData, data, size);\n  espNowData[size] = 0;\n  espNowNew = true;\n}`);
  g.helper('espNowBegin', `void espNowBegin() {\n  WiFi.mode(WIFI_STA);\n  ${old ? 'if (esp_now_init() != 0) return;\n  esp_now_set_self_role(ESP_NOW_ROLE_COMBO);' : 'if (esp_now_init() != ESP_OK) return;'}\n  esp_now_register_recv_cb(espNowReceive);\n}`);
  g.setup('espnow', 'espNowBegin();');
  return true;
};
category('wireless', 'Wireless', '#2E6FD8', [
  'ESP-NOW (ESP32, ESP8266)',
  block('espnow_send', 'ESP-NOW send %TEXT to %MAC', { TEXT: txt('hello'), MAC: txt('FF:FF:FF:FF:FF:FF') }, 'do', (b, g) => {
    if (!espnow(g, b)) return '// ESP-NOW needs an ESP32 or ESP8266\n';
    const add = g.family === 'esp8266'
      ? 'if (!esp_now_is_peer_exist(mac)) esp_now_add_peer(mac, ESP_NOW_ROLE_COMBO, 0, NULL, 0);'
      : 'if (!esp_now_is_peer_exist(mac)) {\n    esp_now_peer_info_t peer = {};\n    memcpy(peer.peer_addr, mac, 6);\n    esp_now_add_peer(&peer);\n  }';
    g.helper('espNowSend', `void espNowSend(const String &to, const String &text) {\n  uint8_t mac[6];\n  if (sscanf(to.c_str(), "%hhx:%hhx:%hhx:%hhx:%hhx:%hhx", &mac[0], &mac[1], &mac[2], &mac[3], &mac[4], &mac[5]) != 6) return;\n  ${add}\n  esp_now_send(mac, (uint8_t *)text.c_str(), text.length() > 250 ? 250 : text.length());\n}`);
    return `espNowSend(${g.text(b, 'MAC')}, ${g.text(b, 'TEXT')});\n`;
  }, { tip: 'FF:FF:FF:FF:FF:FF sends to every board nearby. Up to 250 characters.' }),
  block('espnow_available', 'ESP-NOW message waiting?', {}, 'Boolean', (b, g) => (espnow(g, b) ? call('espNowNew') : call('false'))),
  block('espnow_read', 'read ESP-NOW message', {}, 'String', (b, g) => {
    if (!espnow(g, b)) return call('String("")');
    g.helper('espNowRead', 'String espNowRead() {\n  espNowNew = false;\n  return String(espNowData);\n}');
    return call('espNowRead()');
  }),
  block('espnow_mac', 'my MAC address', {}, 'String', (b, g) => (espnow(g, b) ? call('WiFi.macAddress()') : call('String("")'))),
  'Bluetooth (HC-05, HC-06)',
  block('bt_setup', 'Bluetooth RX %RX TX %TX speed %BAUD', { RX: pin('digital', '10'), TX: pin('output', '11'), BAUD: menu('9600', '38400', '115200') }, 'do', (b, g) => { bluetooth(g); return ''; }, { tip: 'Connect the module’s TX to the RX pin here, and its RX to the TX pin.' }),
  block('bt_send', 'Bluetooth send %TEXT', { TEXT: txt('hello') }, 'do', (b, g) => { bluetooth(g); return `bluetooth.println(${g.printable(b, 'TEXT')});\n`; }),
  block('bt_available', 'Bluetooth message waiting?', {}, 'Boolean', (b, g) => { bluetooth(g); return ['bluetooth.available() > 0', RELATION]; }),
  block('bt_read', 'read Bluetooth message', {}, 'String', (b, g) => {
    bluetooth(g);
    g.helper('readBluetooth', 'String readBluetooth() {\n  String line = bluetooth.readStringUntil(\'\\n\');\n  line.trim();\n  return line;\n}');
    return call('readBluetooth()');
  }),
  'Wi-Fi (ESP32, ESP8266, Pico W)',
  block('wifi_connect', 'connect to Wi-Fi %SSID password %PASS', { SSID: txt('my wifi'), PASS: txt('password') }, 'do', (b, g) => {
    if (!g.needsWifi(b)) return '// Wi-Fi needs an ESP32, ESP8266 or Pico W\n';
    wifi(g);
    g.helper('connectWifi', `void connectWifi(const String &name, const String &password) {\n  WiFi.mode(WIFI_STA);\n  WiFi.begin(name.c_str(), password.c_str());\n  for (int i = 0; i < 60 && WiFi.status() != WL_CONNECTED; i++) delay(500);\n}`);
    return `connectWifi(${g.text(b, 'SSID')}, ${g.text(b, 'PASS')});\n`;
  }, { tip: 'Everyone in this workspace can see the password you type here.' }),
  block('wifi_connected', 'Wi-Fi connected?', {}, 'Boolean', (b, g) => {
    if (!g.needsWifi(b)) return call('false');
    wifi(g);
    return ['WiFi.status() == WL_CONNECTED', EQUALITY];
  }),
  block('wifi_ip', 'IP address', {}, 'String', (b, g) => {
    if (!g.needsWifi(b)) return call('String("")');
    wifi(g);
    return call('WiFi.localIP().toString()');
  }),
  block('http_get', 'text from web address %URL', { URL: txt('https://example.com') }, 'String', (b, g) => {
    if (!g.needsWifi(b)) return call('String("")');
    wifi(g);
    g.include(g.family === 'esp8266' ? 'ESP8266HTTPClient.h' : 'HTTPClient.h');
    g.include('WiFiClientSecure.h');
    g.helper('httpGet', `String httpGet(const String &url) {\n  if (WiFi.status() != WL_CONNECTED) return "";\n  WiFiClientSecure secure;\n  WiFiClient plain;\n  HTTPClient http;\n  secure.setInsecure();  // accepts any certificate\n  if (url.startsWith("https")) http.begin(secure, url);\n  else http.begin(plain, url);\n  String body = http.GET() > 0 ? http.getString() : String("");\n  http.end();\n  return body;\n}`);
    return call(`httpGet(${g.text(b, 'URL')})`);
  }),
  block('json_get', 'value %KEY in JSON %JSON', { KEY: txt('temp'), JSON: txt('{"temp":29.5}') }, 'String', (b, g) => {
    g.include('ArduinoJson.h');
    g.helper('jsonValue', `// Follows a path such as "main.temp" inside a JSON text.\nString jsonValue(const String &json, String path) {\n  JsonDocument document;\n  if (deserializeJson(document, json)) return "";\n  JsonVariant value = document.as<JsonVariant>();\n  while (path.length()) {\n    int dot = path.indexOf('.');\n    String key = dot < 0 ? path : path.substring(0, dot);\n    path = dot < 0 ? String("") : path.substring(dot + 1);\n    if (value.is<JsonArray>()) value = value[key.toInt()];\n    else value = value[key];\n  }\n  return value.as<String>();\n}`);
    return call(`jsonValue(${g.text(b, 'JSON')}, ${g.text(b, 'KEY')})`);
  }, { tip: 'Use a dot to go inside, for example main.temp, and a number for a list, for example items.0.name.' }),
  'MQTT messages',
  block('mqtt_connect', 'connect to MQTT server %HOST %BR as %ID', { HOST: txt('broker.hivemq.com'), ID: txt('my-board') }, 'do', (b, g) => {
    if (!g.needsWifi(b)) return '// MQTT needs an ESP32, ESP8266 or Pico W\n';
    mqtt(g);
    return `{\n  static String host = ${g.text(b, 'HOST')};\n  mqtt.setServer(host.c_str(), 1883);\n  mqtt.connect(${g.string(b, 'ID', ATOMIC)}.c_str());\n}\n`;
  }),
  block('mqtt_publish', 'MQTT send %TEXT to topic %TOPIC', { TEXT: txt('hello'), TOPIC: txt('my-class/light') }, 'do', (b, g) => {
    if (!g.needsWifi(b)) return '// MQTT needs an ESP32, ESP8266 or Pico W\n';
    mqtt(g);
    const wrap = (name) => g.string(b, name, ATOMIC);
    return `mqtt.publish(${wrap('TOPIC')}.c_str(), ${wrap('TEXT')}.c_str());\n`;
  }),
  block('mqtt_subscribe', 'MQTT listen to topic %TOPIC', { TOPIC: txt('my-class/light') }, 'do', (b, g) => {
    if (!g.needsWifi(b)) return '// MQTT needs an ESP32, ESP8266 or Pico W\n';
    mqtt(g);
    return `mqtt.subscribe(${g.string(b, 'TOPIC', ATOMIC)}.c_str());\n`;
  }),
  block('mqtt_when', 'when MQTT message arrives', {}, 'hat', (b, g, code) => {
    if (!g.needsWifi(b)) return '';
    mqtt(g);
    g.helper('onMqttMessage', `void onMqttMessage(char *topic, byte *payload, unsigned int length) {\n  mqttTopic = topic;\n  mqttMessage = "";\n  for (unsigned int i = 0; i < length; i++) mqttMessage += (char)payload[i];\n${code}}`);
    g.setup('mqtt callback', 'mqtt.setCallback(onMqttMessage);');
    return '';
  }),
  block('mqtt_message', 'MQTT %WHAT', { WHAT: menu(['message', 'mqttMessage'], ['topic', 'mqttTopic']) }, 'String', (b, g) => {
    if (!g.needsWifi(b)) return call('String("")');
    mqtt(g);
    return call(b.getFieldValue('WHAT'));
  })
]);

// ---- Time and memory ------------------------------------------------------------------------
const clock = (g) => {
  g.include('RTClib.h');
  g.global('rtc', 'RTC_DS3231 rtc;');
  g.setup('rtc', 'rtc.begin();\nif (rtc.lostPower()) rtc.adjust(DateTime(F(__DATE__), F(__TIME__)));  // start from the compile time');
};
const memory = (g, b) => {
  if (['samd', 'mbed', 'sam'].includes(g.family)) g.warn(b, `${g.board.name} has no memory that survives power off.`);
  // On these chips the memory is a copy in RAM that has to be written back.
  const copied = g.esp || g.family === 'rp2040';
  g.include('EEPROM.h');
  if (copied) g.setup('eeprom', 'EEPROM.begin(512);');
  g.helper('memory', `void remember(int slot, float value) {\n  EEPROM.put((slot - 1) * (int)sizeof(float), value);\n${copied ? '  EEPROM.commit();\n' : ''}}\nfloat recall(int slot) {\n  float value = 0;\n  EEPROM.get((slot - 1) * (int)sizeof(float), value);\n  return isnan(value) ? 0 : value;\n}`);
};
// ---- dashboard: the same values travel over USB ("~name=value" lines) and, once online, over MQTT.
const dashCore = (g) => {
  g.serial();
  g.global('dash', 'String dashKeys[21], dashSent[21];\nfloat dashValues[21];\nbool dashNew[21];\nunsigned long dashTimes[21];\nint dashCount = 0;\nvoid (*dashSendNet)(const String &, const String &) = nullptr;\nvoid (*dashNet)() = nullptr;');
  g.helper('dashSlot', 'int dashSlot(const String &name) {\n  for (int i = 0; i < dashCount; i++) if (dashKeys[i] == name) return i;\n  if (dashCount < 20) { dashKeys[dashCount] = name; return dashCount++; }\n  return 20;\n}');
  g.helper('dashStore', 'void dashStore(const String &name, float value) {\n  int i = dashSlot(name);\n  dashValues[i] = value;\n  dashNew[i] = true;\n}');
  g.helper('dashPoll', 'void dashPoll() {\n  while (Serial.available() && Serial.peek() == \'~\') {\n    String line = Serial.readStringUntil(\'\\n\');\n    int eq = line.indexOf(\'=\');\n    if (eq > 1) dashStore(line.substring(1, eq), line.substring(eq + 1).toFloat());\n  }\n  if (dashNet) dashNet();\n}');
  g.background('dash', 'dashPoll();');
};
const clean24 = (b, f) => b.getFieldValue(f).replace(/[^0-9a-f]/g, '');
const dashShowHelper = (g) => {
    g.helper('dashShow', 'void dashShow(const String &name, const String &value) {\n  int i = dashSlot(name);\n  unsigned long now = millis();\n  if (dashTimes[i] && now - dashTimes[i] < (value == dashSent[i] ? 2000UL : 200UL)) return;\n  dashTimes[i] = now;\n  dashSent[i] = value;\n  Serial.println("~" + name + "=" + value);\n  if (dashSendNet) dashSendNet(name, value);\n}');
};
const dashName = (b) => clean(b.getFieldValue('NAME'));
category('dashboard', 'Dashboard', '#1D5FBF', [
  block('dash_page', 'dashboard title %TITLE background %BG', { TITLE: write(''), BG: write('#ffffff') }, 'do', () => ''),
  block('dash_online', 'dashboard online: Wi-Fi %SSID password %PASS server %HOST id %KEY secret %SECRET PIN %PIN', { SSID: txt('my wifi'), PASS: txt('password'), HOST: txt('192.168.1.10'), KEY: write(''), SECRET: write(''), PIN: txt('') }, 'do', (b, g) => {
    if (!g.needsWifi(b)) return '// The wireless dashboard needs an ESP32, ESP8266 or Pico W\n';
    if (b.getFieldValue('KEY').length !== 24) g.warn(b, 'Press “Deploy link” in the Dashboard tab to make a key.');
    dashCore(g);
    wifi(g);
    g.include('PubSubClient.h');
    g.global('dashNet', 'WiFiClient dashWifi;\nPubSubClient dashMqtt(dashWifi);\nString dashTopic, dashUser, dashSecret;');
    g.helper('dashMessage', 'void dashMessage(char *topic, byte *payload, unsigned int length) {\n  String path = topic, value;\n  for (unsigned int i = 0; i < length; i++) value += (char)payload[i];\n  dashStore(path.substring(path.lastIndexOf(\'/\') + 1), value.toFloat());\n}');
    g.helper('dashPublish', 'void dashPublish(const String &name, const String &value) {\n  if (dashMqtt.connected()) dashMqtt.publish((dashTopic + "/up/" + name).c_str(), value.c_str(), true);\n}');
    g.helper('dashKeepOnline', 'void dashKeepOnline() {\n  static unsigned long last = 0;\n  if (WiFi.status() != WL_CONNECTED) return;\n  if (!dashMqtt.connected()) {\n    if (last && millis() - last < 5000) return;\n    last = millis();\n    String status = dashTopic + "/status";\n    String id = "board-" + WiFi.macAddress();\n    if (!dashMqtt.connect(id.c_str(), dashUser.c_str(), dashSecret.c_str(), status.c_str(), 0, true, "0")) return;\n    dashMqtt.publish(status.c_str(), "1", true);\n    dashMqtt.subscribe((dashTopic + "/down/#").c_str());\n  }\n  dashMqtt.loop();\n}');
    g.helper('dashOnline', 'void dashOnline(const String &ssid, const String &password, const String &host, const String &key, const String &secret, const String &pin) {\n  dashUser = "board:" + pin;\n  dashSecret = secret;\n  static String server;\n  server = host;\n  dashTopic = "scs-dash/" + key;\n  WiFi.mode(WIFI_STA);\n  WiFi.begin(ssid.c_str(), password.c_str());\n  dashMqtt.setServer(server.c_str(), 1883);\n  dashMqtt.setCallback(dashMessage);\n  dashSendNet = dashPublish;\n  dashNet = dashKeepOnline;\n}');
    return `dashOnline(${g.text(b, 'SSID')}, ${g.text(b, 'PASS')}, ${g.text(b, 'HOST')}, "${clean24(b, 'KEY')}", "${clean24(b, 'SECRET')}", ${g.text(b, 'PIN')});\n`;
  }, { tip: 'Anyone with the dashboard link can control this board.' }),
  block('dash_show', 'dashboard %KIND %NAME shows %VALUE %STYLE', { STYLE: write(''), KIND: menu(['number', 'number'], ['gauge', 'gauge'], ['lamp', 'lamp']), NAME: write('temp'), VALUE: txt('0') }, 'do', (b, g) => {
    dashCore(g);
    dashShowHelper(g);
    return `dashShow("${dashName(b)}", ${g.string(b, 'VALUE', ATOMIC)});\n`;
  }),
  block('dash_var', 'dashboard variable %NAME is %VAR %STYLE', { STYLE: write(''), NAME: write('counter'), VAR: variable('Number', 'counter') }, 'do', (b, g) => {
    dashCore(g);
    dashShowHelper(g);
    const own = g.variable(b.getFieldValue('VAR')), slot = `dashSlot("${dashName(b)}")`;
    return `if (dashNew[${slot}]) {\n  dashNew[${slot}] = false;\n  ${own} = dashValues[${slot}];\n}\ndashShow("${dashName(b)}", String(${own}));\n`;
  }),
  block('dash_get', 'dashboard %KIND %NAME %STYLE', { STYLE: write(''), KIND: menu(['switch', 'switch'], ['button', 'button'], ['slider', 'slider']), NAME: write('lamp') }, 'Number', (b, g) => {
    dashCore(g);
    return call(`dashValues[dashSlot("${dashName(b)}")]`);
  })
]);
// The box title and colour travel with the block, but are edited in the Dashboard tab.
Blockly.Extensions.register('dash_style_hidden', function () { this.getField('STYLE').setVisible(false); });
for (const type of ['dash_show', 'dash_get', 'dash_var']) BLOCKS[type].json.extensions = [...(BLOCKS[type].json.extensions || []), 'dash_style_hidden'];
category('time', 'Time & memory', '#B07C2A', [
  block('timer_read', 'timer (seconds)', {}, 'Number', (b, g) => { g.global('timerStart', 'unsigned long timerStart = 0;'); return ['(millis() - timerStart) / 1000.0', MULTIPLY]; }),
  block('timer_reset', 'reset timer', {}, 'do', (b, g) => { g.global('timerStart', 'unsigned long timerStart = 0;'); return 'timerStart = millis();\n'; }),
  block('time_millis', 'milliseconds since start', {}, 'Number', () => call('millis()')),
  'Clock (DS3231)',
  block('rtc_part', 'clock %PART', { PART: menu(['hour', 'hour'], ['minute', 'minute'], ['second', 'second'], ['day', 'day'], ['month', 'month'], ['year', 'year'], ['day of the week (0 = Sunday)', 'dayOfTheWeek']) }, 'Number', (b, g) => { clock(g); return call(`rtc.now().${b.getFieldValue('PART')}()`); }),
  block('rtc_text', 'clock as text %FORMAT', { FORMAT: menu(['14:05', 'hh:mm'], ['14:05:09', 'hh:mm:ss'], ['31/12/2026', 'DD/MM/YYYY']) }, 'String', (b, g) => {
    clock(g);
    g.helper('clockText', 'String clockText(const char *format) {\n  char text[24];\n  strncpy(text, format, sizeof(text) - 1);\n  text[sizeof(text) - 1] = 0;\n  return String(rtc.now().toString(text));\n}');
    return call(`clockText("${b.getFieldValue('FORMAT')}")`);
  }),
  block('rtc_set', 'set clock to %H : %M', { H: num(7), M: num(0) }, 'do', (b, g) => {
    clock(g);
    return `{\n  DateTime now = rtc.now();\n  rtc.adjust(DateTime(now.year(), now.month(), now.day(), ${g.value(b, 'H')}, ${g.value(b, 'M')}, 0));\n}\n`;
  }),
  'Memory that survives power off',
  block('memory_save', 'remember %VALUE in slot %N', { VALUE: num(1), N: num(1) }, 'do', (b, g) => { memory(g, b); return `remember(${g.value(b, 'N')}, ${g.value(b, 'VALUE')});\n`; }, { tip: 'Do not use this over and over in a fast loop: memory cells wear out after about 100,000 writes.' }),
  block('memory_load', 'number in slot %N', { N: num(1) }, 'Number', (b, g) => { memory(g, b); return call(`recall(${g.value(b, 'N')})`); })
]);

// ---- C++ ------------------------------------------------------------------------------------
const lines = (value) => ({ field: { type: 'field_input', text: value, spellcheck: false } });
const headers = (g, code) => code.replace(/#include\s*[<"]([\w./-]+)[>"]/g, (_, header) => { g.include(header); return ''; });
category('code', 'C++ code', '#4B5563', [
  block('code_do', 'C++ %CODE', { CODE: lines('digitalWrite(13, HIGH);') }, 'do', (b, g) => `${headers(g, b.getFieldValue('CODE')).trim()}\n`, { tip: 'Runs your own line of C++.' }),
  block('code_number', 'C++ number %CODE', { CODE: lines('analogRead(A0)') }, 'Number', (b) => call(`(${b.getFieldValue('CODE').trim() || '0'})`)),
  block('code_text', 'C++ text %CODE', { CODE: lines('String(millis())') }, 'String', (b) => call(`String(${b.getFieldValue('CODE').trim() || '""'})`)),
  block('code_global', 'C++ at the top %CODE', { CODE: lines('#include <Servo.h>') }, 'do', (b, g) => {
    const code = headers(g, b.getFieldValue('CODE')).trim();
    if (code) g.global(`code ${code}`, code);
    return '';
  }, { tip: 'For #include lines, global variables and your own functions.' }),
  block('code_note', 'note: %TEXT', { TEXT: write('what this part does') }, 'do', (b) => `// ${b.getFieldValue('TEXT').replace(/[\r\n\\]+/g, ' ')}\n`)
]);
