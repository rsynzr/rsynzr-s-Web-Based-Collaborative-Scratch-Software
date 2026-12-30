// A small vocabulary for declaring blocks: label, inputs, defaults and generated C++ in one place.
import * as Blockly from 'blockly/core';
import { DEFAULT_BOARD, getBoard, PIN_NAME, suggestPin } from '../../shared/boards.js';

export const boardOf = (block) => {
  const workspace = block?.workspace;
  return getBoard((workspace?.targetWorkspace || workspace)?.boardId) || getBoard(DEFAULT_BOARD);
};

/** Pin menu that follows the selected board and never loses a pin chosen for another board. */
export class FieldPin extends Blockly.FieldDropdown {
  constructor(value, kind) {
    super(function options() { return this.pinOptions(); });
    this.pinKind = kind;
    this.wanted = value;
    this.setValue(value);
  }
  pinOptions() {
    if (!this.pinKind) return [['0', '0']]; // Blockly asks once before this class is set up
    const board = boardOf(this.getSourceBlock());
    const options = board[this.pinKind].map((pin) => [pin, pin]);
    if (board.led && ['digital', 'output'].includes(this.pinKind)) options.unshift(['built-in LED', 'LED_BUILTIN']);
    if (this.wanted && !options.some(([, pin]) => pin === this.wanted)) options.push([`${this.wanted} (not on this board)`, this.wanted]);
    return options;
  }
  /** Whether the chosen pin exists on the selected board. */
  get fits() {
    const board = boardOf(this.getSourceBlock());
    return this.getValue() === 'LED_BUILTIN' ? Boolean(board.led) : board[this.pinKind].includes(this.getValue());
  }
  doClassValidation_(value) {
    if (typeof value !== 'string' || !PIN_NAME.test(value)) return null;
    this.wanted = value;
    this.getOptions(false);
    return value;
  }
  getText_() { return this.getValue() === 'LED_BUILTIN' ? 'built-in LED' : this.getValue() || ''; }
  static fromJson(options) { return new this(options.value, options.kind); }
}

function registerField(name, field) {
  Blockly.registry.register(Blockly.registry.Type.FIELD, name, field, true);
}

// ---- argument kinds ---------------------------------------------------------------------
export const num = (value) => ({ input: 'Number', shadow: { type: 'number', fields: { NUM: value } } });
export const txt = (value) => ({ input: null, shadow: { type: 'words', fields: { TEXT: value } } });
export const bool = () => ({ input: 'Boolean' });
export const colour = (value) => ({ input: 'Colour', shadow: { type: 'colour_pick', fields: { COLOUR: value } } });
export const pinIn = (kind, value) => ({ input: 'Number', shadow: { type: `pin_${kind}`, fields: { PIN: value } } });
export const pin = (kind, value) => ({ field: { type: 'field_pin', kind, value } });
export const menu = (...options) => ({ field: { type: 'field_dropdown', options: options.map((o) => (Array.isArray(o) ? o : [o, o])) } });
export const field = (json) => ({ field: json });
export const write = (value) => ({ field: { type: 'field_input', text: value } });
export const body = () => ({ statement: true });
export const variable = (type, name) => ({ field: { type: 'field_variable', variable: name, variableTypes: [].concat(type), defaultType: [].concat(type)[0] } });

export const CATEGORIES = [];
export const BLOCKS = {}; // type -> { json, gen, shadows, hidden }
const generators = {};

export function category(id, name, colour, blocks, extra = {}) {
  const contents = [];
  for (const block of blocks) {
    if (typeof block === 'string') {
      contents.push(block === '-' ? { kind: 'sep', gap: 28 } : { kind: 'label', text: block });
      continue;
    }
    block.json.style = `${id}_blocks`;
    BLOCKS[block.json.type] = block;
    generators[block.json.type] = block.gen;
    if (!block.hidden) contents.push({ kind: 'block', type: block.json.type });
  }
  CATEGORIES.push({ id, name, colour, contents, ...extra });
}

/** How a block looks when it comes out of the toolbox: default values, and pins that exist on the board. */
export function freshBlock(type, board, extra = {}) {
  const { shadows, pins } = BLOCKS[type];
  const fields = { ...Object.fromEntries((pins || []).map(({ name, kind, value }) => [name, suggestPin(board, kind, value)])), ...extra };
  const inputs = shadows && Object.fromEntries(Object.entries(shadows).map(([name, { shadow }]) => {
    const [own] = BLOCKS[shadow.type]?.pins || [];
    return [name, { shadow: { ...shadow, fields: own ? { PIN: suggestPin(board, own.kind, shadow.fields.PIN) } : { ...shadow.fields } } }];
  }));
  return { kind: 'block', type, ...(Object.keys(fields).length && { fields }), ...(inputs && { inputs }) };
}

/** Every pin menu in a program. */
export const pinFields = (workspace) => workspace.getAllBlocks(false).flatMap((block) => block.inputList).flatMap((input) => input.fieldRow).filter((field) => field instanceof FieldPin);

/** Moves pins that the board does not have to pins that it has. The same pin always moves to the same place. */
export function fitPins(workspace) {
  const all = pinFields(workspace);
  const wrong = all.filter((field) => !field.fits);
  if (!wrong.length) return 0;
  const board = boardOf(wrong[0].getSourceBlock());
  const taken = new Set(all.filter((field) => field.fits).map((field) => field.getValue()));
  const moved = new Map();
  for (const kind of ['analog', 'pwm', 'interrupt', 'output', 'digital']) {
    for (const field of wrong) {
      const old = field.getValue();
      if (field.pinKind !== kind || moved.has(old)) continue;
      const pin = suggestPin(board, kind, old, taken);
      moved.set(old, pin);
      taken.add(pin);
    }
  }
  for (const field of wrong) field.setValue(moved.get(field.getValue()));
  return wrong.length;
}

/**
 * @param {string} type block type
 * @param {string} label text with %NAME placeholders
 * @param {object} args placeholder name -> argument kind
 * @param {'do'|'hat'|'end'|'Number'|'String'|'Boolean'|'Colour'} shape
 * @param {Function} gen (block, g) => code
 */
export function block(type, label, args, shape, gen, { tip = '', hidden = false } = {}) {
  const json = { type, inputsInline: true, tooltip: tip };
  const shadows = {};
  const pins = Object.entries(args).filter(([, spec]) => spec.field?.type === 'field_pin').map(([name, spec]) => ({ name, kind: spec.field.kind, value: spec.field.value }));
  let message = 0;
  // A statement input starts a new row, so the label is split around it.
  for (const segment of label.split('\n')) {
    const list = [];
    json[`message${message}`] = segment.trim().replace(/%([A-Z][A-Z0-9_]*)/g, (_, name) => {
      if (name === 'BR') { list.push({ type: 'input_end_row' }); return `%${list.length}`; } // continue on a new line
      const spec = args[name];
      if (!spec) throw new Error(`${type}: %${name} is not declared.`);
      if (spec.field) list.push({ ...spec.field, name });
      else if (spec.statement) list.push({ type: 'input_statement', name });
      else {
        list.push({ type: 'input_value', name, ...(spec.input && { check: spec.input === 'Number' ? ['Number', 'Boolean'] : spec.input }) });
        if (spec.shadow) shadows[name] = { shadow: spec.shadow };
      }
      return `%${list.length}`;
    });
    if (list.length) json[`args${message}`] = list;
    message += 1;
  }
  if (shape === 'do') Object.assign(json, { previousStatement: null, nextStatement: null });
  else if (shape === 'end') json.previousStatement = null;
  else if (shape === 'hat') json.nextStatement = null;
  else json.output = shape;
  return { json, gen, hidden, hat: shape === 'hat', shadows: Object.keys(shadows).length ? shadows : null, pins };
}

export function defineBlocks(generator, { FieldColour, FieldBitmap }) {
  registerField('field_pin', FieldPin);
  registerField('field_colour', FieldColour);
  registerField('field_bitmap', FieldBitmap);
  Blockly.common.defineBlocksWithJsonArray(Object.values(BLOCKS).map(({ json }) => json));
  for (const { json, hat } of Object.values(BLOCKS)) {
    if (!hat) continue;
    const definition = Blockly.Blocks[json.type];
    const init = definition.init;
    definition.init = function () { init.call(this); this.hat = 'cap'; };
  }
  Object.assign(generator.forBlock, generators);
}
