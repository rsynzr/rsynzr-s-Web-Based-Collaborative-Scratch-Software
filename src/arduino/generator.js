// Turns the block workspace into a readable Arduino sketch.
import * as Blockly from 'blockly/core';
import { DEFAULT_BOARD, getBoard, PIN_NAME, suggestPin } from '../../shared/boards.js';
import { pinFields } from './define.js';

export const ORDER = { ATOMIC: 0, UNARY: 3, MULTIPLY: 5, ADD: 6, RELATION: 8, EQUALITY: 9, AND: 14, OR: 15, NONE: 99 };

const RESERVED = 'setup,loop,if,else,for,while,do,switch,case,default,break,continue,return,goto,void,bool,boolean,char,byte,int,word,long,' +
  'short,float,double,signed,unsigned,const,static,volatile,struct,class,enum,union,public,private,protected,virtual,template,typename,this,new,' +
  'delete,true,false,NULL,nullptr,auto,register,extern,inline,sizeof,typedef,operator,namespace,using,try,catch,throw,String,string,array,' +
  'HIGH,LOW,INPUT,OUTPUT,INPUT_PULLUP,LED_BUILTIN,PI,HALF_PI,TWO_PI,EULER,DEC,HEX,OCT,BIN,LSBFIRST,MSBFIRST,CHANGE,FALLING,RISING,' +
  'pinMode,digitalWrite,digitalRead,analogRead,analogWrite,analogReference,tone,noTone,pulseIn,shiftOut,shiftIn,millis,micros,delay,' +
  'delayMicroseconds,min,max,abs,constrain,map,pow,sqrt,sq,sin,cos,tan,random,randomSeed,bit,lowByte,highByte,bitRead,bitWrite,bitSet,bitClear,' +
  'attachInterrupt,detachInterrupt,interrupts,noInterrupts,Serial,Serial1,Wire,SPI,EEPROM,Servo,Stepper,DHT,WiFi,main,yield,round,floor,ceil,log,' +
  'exp,index,time,signal,stdin,stdout,stderr,F,B0,B1,PORTB,PORTC,PORTD,DDRB,DDRC,DDRD,PINB,PINC,PIND,SS,MOSI,MISO,SCK,SDA,SCL,RX,TX,' +
  'toText,distanceCm,lcd,oled,strip,bluetooth,digits,matrix,robot,stepper,keypad,rfid,rtc,scale,mpu,bmp,mqtt,timerStart,serialMessage';

const START = '\u0001';
const END = '\u0002';
const CLOSE = '\u0003';
const LOOPS = new Set(['control_repeat', 'control_forever', 'control_until', 'control_while', 'control_for']);

export class ArduinoGenerator extends Blockly.CodeGenerator {
  constructor() {
    super('Arduino');
    this.INDENT = '  ';
    this.addReservedWords(RESERVED);
    for (let n = 0; n < 16; n += 1) this.addReservedWords(`A${n},D${n}`);
  }

  // ---- what blocks use while generating -------------------------------------------------
  include(header) { this.includes.add(header); }
  global(key, code) { if (!this.globals.has(key)) this.globals.set(key, code); }
  setup(key, code) { if (!this.setups.has(key)) this.setups.set(key, code); }
  helper(key, code) { if (!this.helpers.has(key)) this.helpers.set(key, code.trim()); }
  background(key, code) { if (!this.backgrounds.has(key)) this.backgrounds.set(key, code); }
  part(type, props) { this.parts.set(`${type}:${Object.values(props).join(',')}`, { type, ...props }); }
  warn(block, message) { this.warnings.push({ blockId: block?.id, message }); }
  unique(name) {
    const count = (this.uniques.get(name) || 0) + 1;
    this.uniques.set(name, count);
    return `${name}${count}`;
  }
  get family() { return this.board.family; }
  /** Small 8-bit chips: little memory, and no real double. */
  get small() { return ['avr', 'megaavr', 'attiny'].includes(this.family); }
  get esp() { return this.family.startsWith('esp'); }
  get number() { return this.small ? 'float' : 'double'; }
  /** The usual pin of a part, or its replacement on a board that lacks it. */
  usual(kind, pin) { return suggestPin(this.board, kind, pin); }

  /** First block of a type anywhere in the program: holds the settings of a single device. */
  config(type) { return this.workspace.getBlocksByType(type, false).find((block) => !block.isInFlyout) || null; }

  value(block, name, order = ORDER.NONE, fallback = '0') { return this.valueToCode(block, name, order) || fallback; }
  kind(block, name) {
    const target = block.getInputTargetBlock(name);
    if (target?.type === 'procedures_callreturn') {
      const definition = Blockly.Procedures.getDefinition(target.getFieldValue('NAME'), this.workspace);
      return definition && !this.resolving.has(definition.id) ? this.returnKind(definition) : 'Number';
    }
    return target?.outputConnection?.getCheck()?.[0] || 'Number';
  }
  returnKind(definition) {
    this.resolving.add(definition.id);
    const kind = this.kind(definition, 'RETURN');
    this.resolving.delete(definition.id);
    return kind;
  }
  isLiteral(code) { return /^-?\d+(\.\d+)?$/.test(code); }
  /** Any value as an Arduino String expression, or a plain "literal". */
  text(block, name, order = ORDER.NONE) {
    const code = this.value(block, name, order, '""');
    if (/^"(?:[^"\\]|\\.)*"$/.test(code) || this.kind(block, name) === 'String') return code;
    if (/^-?\d+$/.test(code)) return `"${code}"`;
    return `${this.toText()}(${code})`;
  }
  /** Text for print(): literals stay in flash memory. */
  printable(block, name) {
    const code = this.text(block, name);
    return code.startsWith('"') ? `F(${code})` : code;
  }
  /** A String object, for places where a literal is not enough. */
  string(block, name, order = ORDER.NONE) {
    const code = this.text(block, name, order);
    return code.startsWith('"') ? `String(${code})` : code;
  }
  /** Milliseconds from an input in seconds. */
  millis(block, name, scale = 1000) {
    const code = this.value(block, name, ORDER.MULTIPLY);
    return this.isLiteral(code) ? String(Math.max(0, Math.round(Number(code) * scale))) : `(unsigned long)(${code} * ${scale}.0)`;
  }
  toText() {
    this.helper('toText', `
String toText(const String &value) { return value; }
String toText(const char *value) { return String(value); }
String toText(bool value) { return value ? "true" : "false"; }
String toText(int value) { return String(value); }
String toText(unsigned int value) { return String(value); }
String toText(long value) { return String(value); }
String toText(unsigned long value) { return String(value); }
String toText(double value) {
  if (isnan(value)) return "?";
  if (value == (long)value) return String((long)value);
  return String(value, 2);
}`);
    return 'toText';
  }
  serial() {
    const baud = this.config('serial_begin')?.getFieldValue('BAUD') || '9600';
    this.setup('serial', `Serial.begin(${baud});`);
  }
  output(pin) { this.setup(`pin ${pin}`, `pinMode(${pin}, OUTPUT);`); }
  input(pin, pullup = false) { this.setup(`pin ${pin}`, `pinMode(${pin}, ${pullup ? 'INPUT_PULLUP' : 'INPUT'});`); }
  /** pinMode for a pin input: once in setup() for a fixed pin, inline when the pin is computed. */
  pin(block, name, mode) {
    const code = this.value(block, name, ORDER.NONE, this.board.led || '13');
    if (!PIN_NAME.test(code)) return { code, before: `pinMode(${code}, ${mode});\n`, fixed: false };
    this.setup(`pin ${code}`, `pinMode(${code}, ${mode});`);
    return { code, before: '', fixed: true };
  }
  analogReady() { if (this.family === 'esp32') this.setup('analog', 'analogReadResolution(10);  // read 0 to 1023, like an Uno'); }
  needsWifi(block) {
    if (this.board.wifi) return true;
    this.warn(block, `${this.board.name} has no Wi-Fi. Choose an ESP32, ESP8266 or Pico W to use this block.`);
    return false;
  }
  insideLoop(block) {
    for (let parent = block.getSurroundParent(); parent; parent = parent.getSurroundParent()) {
      if (LOOPS.has(parent.type)) return !this.hoisted.has(parent.id);
    }
    return false;
  }

  // ---- Blockly plumbing -----------------------------------------------------------------
  init(workspace) {
    super.init(workspace);
    this.nameDB_ ||= new Blockly.Names(this.RESERVED_WORDS_);
    this.nameDB_.reset();
    this.nameDB_.setVariableMap(workspace.getVariableMap());
    this.nameDB_.populateVariables(workspace);
    this.nameDB_.populateProcedures(workspace);
    this.isInitialized = true;
  }

  scrub_(block, code, thisOnly) {
    if (!block.outputConnection && code) {
      const comment = block.getCommentText?.();
      const note = comment ? comment.trim().split('\n').map((line) => `// ${line}\n`).join('') : '';
      code = this.mark(block, note + code);
    }
    const next = !thisOnly && block.getNextBlock();
    return next ? code + this.blockToCode(next) : code;
  }

  /** Wraps the code of a block in markers that finishSketch() turns into line numbers. */
  mark(block, code) {
    const text = code.trimEnd();
    if (!text) return code;
    return `${START}${this.blockIds.push(block.id) - 1}${END}${text}${CLOSE}${code.slice(text.length)}`;
  }

  stack(block) {
    const code = block ? this.blockToCode(block) : '';
    return Array.isArray(code) ? '' : code || '';
  }

  quote(text) {
    return `"${String(text).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, '\\n').replace(/\?\?/g, '?\\?')}"`;
  }

  variable(id) { return this.getVariableName(id); }

  /** @returns {{code: string, parts: object[], warnings: object[], lines: Map<number, string>, ranges: Map<string, [number, number]>}} */
  generate(workspace, boardId) {
    this.board = getBoard(boardId) || getBoard(DEFAULT_BOARD);
    this.workspace = workspace;
    this.includes = new Set();
    for (const name of ['globals', 'setups', 'helpers', 'backgrounds', 'parts', 'uniques']) this[name] = new Map();
    this.warnings = [];
    this.blockIds = [];
    this.hoisted = new Set();
    this.resolving = new Set();
    this.procedures = [];
    this.starts = [];
    this.loops = [];
    this.init(workspace);

    let loose = 0;
    for (const block of workspace.getTopBlocks(true)) {
      if (block.isInsertionMarker?.() || !block.isEnabled()) continue;
      if (block.type === 'event_start') this.generateStart(block);
      else if (block.type.startsWith('event_') && !block.outputConnection || block.type === 'mqtt_when') this.loops.push(this.hat(block));
      else if (block.type.startsWith('procedures_def')) this.stack(block);
      else if (!block.outputConnection && block.type !== 'code_note') loose += 1;
    }
    for (const field of pinFields(workspace)) {
      if (!field.fits) this.warn(field.getSourceBlock().getRootBlock().isInFlyout ? null : this.owner(field.getSourceBlock()), `${this.board.name} has no ${field.getValue() === 'LED_BUILTIN' ? 'built-in LED' : `pin ${field.getValue()} for this`}. Choose another pin.`);
    }
    if (loose) this.warn(null, `${loose} stack${loose === 1 ? ' is' : 's are'} not under an event block, so ${loose === 1 ? 'it' : 'they'} will not run.`);

    const inputs = new Set(workspace.getBlocksByType('procedures_defnoreturn', false)
      .concat(workspace.getBlocksByType('procedures_defreturn', false)).flatMap((block) => block.getVarModels().map((model) => model.getName())));
    for (const variable of workspace.getVariableMap().getAllVariables()) {
      const name = this.variable(variable.getId());
      const type = variable.getType();
      if (type === 'List') this.global(`var ${name}`, `${this.listType()} ${name};`);
      else if (type === 'String') this.global(`var ${name}`, `String ${name} = "";`);
      else if (type === 'Number' || !inputs.has(variable.getName())) this.global(`var ${name}`, `${this.number} ${name} = 0;`);
    }

    const join = (values) => [...values].filter(Boolean).join('\n');
    const body = (...parts) => {
      const code = parts.filter(Boolean).map((part) => part.trimEnd()).join('\n');
      return code ? `${this.prefixLines(code, this.INDENT)}\n` : '';
    };
    const helpers = [...this.helpers.values()];
    const sections = [
      `// ${this.board.name}${this.includes.has('Wire.h') && this.board.i2c ? `\n// Connect I2C parts to ${this.board.i2c.replace(', ', ' and ')}.` : ''}`,
      join([...this.includes].sort().map((header) => `#include <${header}>`)),
      join(this.globals.values()),
      helpers.join('\n\n'),
      this.procedures.map((procedure) => procedure.prototype).join('\n'),
      `void setup() {\n${body(join(this.setups.values()), this.starts.join(''))}}`,
      `void loop() {\n${body(join(this.backgrounds.values()), this.loops.filter(Boolean).join('\n'))}}`,
      this.procedures.map((procedure) => procedure.code).join('\n\n')
    ];
    const sketch = sections.filter((section) => section.trim()).join('\n\n');
    // Some cores do not know the light on the board, so the number is written instead.
    return this.finishSketch(this.board.led === 'LED_BUILTIN' ? sketch : sketch.replace(/\bLED_BUILTIN\b/g, this.board.led || '13'));
  }

  /** Warnings cannot sit on a default value, so they go on the block around it. */
  owner(block) { return block.isShadow() ? block.getParent() : block; }

  /** "when Arduino starts … forever" becomes setup() plus loop(), the way sketches are normally written. */
  generateStart(hat) {
    let code = '';
    for (let block = hat.getNextBlock(); block; block = block.getNextBlock()) {
      if (block.type === 'control_forever' && block.isEnabled()) {
        this.hoisted.add(block.id);
        this.loops.push(this.mark(block, this.stack(block.getInputTargetBlock('DO'))));
        break;
      }
      const part = this.blockToCode(block, true);
      code += part;
    }
    if (code) this.starts.push(code);
  }

  hat(block) {
    const body = this.stack(block.getNextBlock());
    const code = this.forBlock[block.type](block, this, this.prefixLines(body, this.INDENT), body);
    return this.mark(block, code);
  }

  /** Strips the block markers and remembers which lines came from which block. */
  finishSketch(marked) {
    const lines = new Map();
    const ranges = new Map();
    const open = [];
    let line = 1;
    let code = '';
    for (let i = 0; i < marked.length; i += 1) {
      const char = marked[i];
      if (char === START) {
        const end = marked.indexOf(END, i);
        const id = this.blockIds[Number(marked.slice(i + 1, end))];
        open.push([id, line]);
        i = end;
      } else if (char === CLOSE) {
        const [id, from] = open.pop() || [];
        if (id) ranges.set(id, [from, line]);
      } else {
        if (char === '\n') line += 1;
        else if (char !== ' ' && open.length && !lines.has(line)) lines.set(line, open.at(-1)[0]);
        code += char;
      }
    }
    return {
      code: `${code.split('\n').map((text) => text.trimEnd()).join('\n')}\n`,
      parts: [...this.parts.values()], warnings: this.warnings, lines, ranges
    };
  }

  listType() {
    const size = this.small ? 32 : 256;
    this.global('type NumberList', `// A list of up to ${size} numbers. When it is full, adding one removes the oldest.
struct NumberList {
  ${this.number} items[${size}];
  int count = 0;
  void add(${this.number} value) {
    if (count == ${size}) { for (int i = 1; i < count; i++) items[i - 1] = items[i]; count--; }
    items[count++] = value;
  }
  ${this.number} get(int position) { return position >= 1 && position <= count ? items[position - 1] : 0; }
  void set(int position, ${this.number} value) { if (position >= 1 && position <= count) items[position - 1] = value; }
  bool contains(${this.number} value) { for (int i = 0; i < count; i++) if (items[i] == value) return true; return false; }
  ${this.number} total() { ${this.number} sum = 0; for (int i = 0; i < count; i++) sum += items[i]; return sum; }
  ${this.number} average() { return count ? total() / count : 0; }
};`);
    return 'NumberList';
  }
}
