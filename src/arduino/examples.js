// Starting points offered when a workspace is created. Each one is a complete, working program.
const number = (value) => ({ shadow: { type: 'number', fields: { NUM: value } } });
const words = (value) => ({ shadow: { type: 'words', fields: { TEXT: value } } });
const over = (shadow, block) => ({ ...shadow, block });
const pinShadow = (type, value) => ({ shadow: { type, fields: { PIN: value } } });
const b = (type, fields = {}, inputs = {}) => ({ type, fields, inputs });
const chain = (first, ...rest) => (rest.length ? { ...first, next: { block: chain(...rest) } } : first);
const at = (x, y, block) => ({ ...block, x, y });
const wait = (seconds) => b('control_wait', {}, { N: number(seconds) });
const led = (pin, state) => b('led_set', { PIN: pin, STATE: state });
const forever = (...blocks) => b('control_forever', {}, { DO: { block: chain(...blocks) } });
const start = (...blocks) => at(40, 40, chain(b('event_start'), ...blocks));
const program = (blocks, variables = []) => ({ blocks: { languageVersion: 0, blocks }, ...(variables.length && { variables }) });

export const EXAMPLES = [
  { id: 'blank', name: 'Empty', about: 'Just the start block', state: program([start()]) },
  { id: 'blink', name: 'Blink', about: 'The built-in LED, no wiring needed', state: program([start(forever(led('LED_BUILTIN', 'HIGH'), wait(0.5), led('LED_BUILTIN', 'LOW'), wait(0.5)))]) },
  { id: 'button', name: 'Button and light', about: 'A button switches an LED', state: program([
    at(40, 40, chain(b('event_button', { PIN: '2', STATE: 'LOW' }), b('pin_toggle', {}, { PIN: pinShadow('pin_output', 'LED_BUILTIN') }), b('serial_print', {}, { TEXT: words('Click!') })))
  ]) },
  { id: 'traffic', name: 'Traffic light', about: 'Three LEDs in turn', state: program([start(forever(
    led('10', 'HIGH'), wait(3), led('10', 'LOW'), led('9', 'HIGH'), wait(1), led('9', 'LOW'), led('8', 'HIGH'), wait(3), led('8', 'LOW')))]) },
  { id: 'parking', name: 'Parking sensor', about: 'Beeps faster as something gets close', state: program([start(forever(
    b('var_set', { VAR: { id: 'distance' } }, { VALUE: over(number(0), b('ultrasonic', { TRIG: '9', ECHO: '10' })) }),
    b('serial_plot', { NAME: 'distance' }, { VALUE: over(number(0), b('var_get', { VAR: { id: 'distance' } })) }),
    b('control_if_else', {}, {
      COND: { block: b('op_lt', {}, { A: over(number(0), b('var_get', { VAR: { id: 'distance' } })), B: number(50) }) },
      DO: { block: chain(b('sound_tone', { PIN: '8' }, { HZ: number(880), N: number(0.05) }),
        b('control_wait_ms', {}, { N: over(number(100), b('op_multiply', {}, { A: over(number(0), b('var_get', { VAR: { id: 'distance' } })), B: number(8) })) })) },
      ELSE: { block: wait(0.2) }
    })))], [{ name: 'distance', id: 'distance', type: 'Number' }]) },
  { id: 'servo', name: 'Servo and knob', about: 'A potentiometer turns a servo', state: program([start(forever(
    b('servo_write', { PIN: '9' }, { ANGLE: over(number(90), b('op_map', {}, { N: over(number(0), b('pin_analog_read', {}, { PIN: pinShadow('pin_analog', 'A0') })), A: number(0), B: number(1023), C: number(0), D: number(180) })) }),
    b('control_wait_ms', {}, { N: number(20) })))]) },
  { id: 'weather', name: 'Weather station', about: 'Temperature and humidity on an LCD', state: program([
    at(40, 40, chain(b('event_every', { UNIT: '1000' }, { N: number(2) }),
      ...[['readTemperature', 'Temp ', 1], ['readHumidity', 'Humid ', 2]].map(([what, label, row]) =>
        b('lcd_print', {}, { TEXT: over(words(''), b('str_join', {}, { A: words(label), B: over(words(''), b('dht_read', { WHAT: what, MODEL: 'DHT11', PIN: '4' })) })), X: number(1), Y: number(row) }))))
  ]) },
  { id: 'rainbow', name: 'Rainbow strip', about: '8 NeoPixels that never stop', state: program([start(
    b('neo_setup', { PIN: '6', COUNT: 8 }), b('neo_brightness', {}, { N: number(40) }),
    forever(b('control_for', { VAR: { id: 'shift' } }, { A: number(0), B: number(100), STEP: number(2), DO: { block: chain(b('neo_rainbow', {}, { N: over(number(0), b('var_get', { VAR: { id: 'shift' } })) }), b('control_wait_ms', {}, { N: number(20) })) } })))],
  [{ name: 'shift', id: 'shift', type: 'Number' }]) }
];
