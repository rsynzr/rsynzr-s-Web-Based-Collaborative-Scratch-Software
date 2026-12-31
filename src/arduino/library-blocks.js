// Blocks for any Arduino library. The server reads the library's classes and functions; each block carries what it needs to
// know, so it also works on the screen of someone who just arrived, and in a copy of the project.
import * as Blockly from 'blockly/core';
import { ORDER } from './generator.js';

export const LIBRARY_COLOUR = '#3F6B8A';
const NAME = /^[A-Za-z_]\w{0,40}$/;
const objectFor = (cls) => { const short = cls.replace(/^(?:Adafruit|SparkFun|Seeed|DFRobot|Grove)_?(?=\w)/, '').replace(/\W/g, ''); return short.replace(/^[A-Z0-9]+(?=[A-Z][a-z]|$)|^[A-Z]/, (start) => start.toLowerCase()) || 'thing'; };
const words = (name) => name.replace(/_+/g, ' ').replace(/([a-z0-9])([A-Z])(?=[a-z]|$)/g, (_, end, start) => `${end} ${start.toLowerCase()}`).trim();

/** The objects made in this program. A name from elsewhere stays, so nothing changes by itself on another screen. */
class FieldObject extends Blockly.FieldDropdown {
  constructor(value) {
    super(function options() { return this.objects(); });
    this.wanted = value;
    this.setValue(value);
  }
  objects() {
    const block = this.getSourceBlock();
    const made = block ? block.workspace.getBlocksByType('lib_new', false).filter((other) => other.state?.cls === block.state?.cls).map((other) => other.getFieldValue('NAME')) : [];
    const names = [...new Set([...made, ...(this.wanted ? [this.wanted] : [])])];
    return names.length ? names.map((name) => [name, name]) : [['?', '?']];
  }
  doClassValidation_(value) {
    if (!NAME.test(value || '')) return null;
    this.wanted = value;
    this.getOptions(false);
    return value;
  }
  getText_() { return this.getValue() || ''; }
}

/** Builds the block from what the server read in the library. */
function shape(block, state) {
  block.state = state;
  const row = block.appendDummyInput('HEAD');
  const { cls, object, method, args } = state;
  if (block.type === 'lib_new') row.appendField(`new ${cls} called`).appendField(new Blockly.FieldTextInput(objectFor(cls), (value) => (NAME.test(value.trim()) ? value.trim() : null)), 'NAME');
  else if (object) row.appendField(`${object} ${words(method)}`);
  else row.appendField(new FieldObject(objectFor(cls)), 'NAME').appendField(words(method));
  let shown = 0;
  args.forEach((arg, i) => {
    if (arg.kind === 'fixed') return;
    // Long blocks continue on a new line, so that all of them can be seen in the list.
    if (shown > 0 && shown % 2 === 0) block.appendEndRowInput();
    shown += 1;
    const label = /^value\d+$/.test(arg.name) ? '' : words(arg.name);
    if (arg.kind === 'choice' && arg.options.length) {
      const field = new Blockly.FieldDropdown(arg.options.map((option) => [option, option]));
      block.appendDummyInput(`ROW${i}`).appendField(label).appendField(field, `A${i}`);
      if (arg.options.includes(arg.value)) field.setValue(arg.value);
    } else if (arg.kind === 'object' || arg.kind === 'choice') block.appendDummyInput(`ROW${i}`).appendField(label).appendField(new Blockly.FieldTextInput(arg.value || ''), `A${i}`);
    else block.appendValueInput(`A${i}`).setCheck(arg.kind === 'number' ? ['Number', 'Boolean'] : arg.kind === 'bool' ? 'Boolean' : null).appendField(label);
  });
  block.setInputsInline(true);
  if (block.type === 'lib_value') block.setOutput(true, { number: 'Number', bool: 'Boolean', text: 'String' }[state.returns] || null);
  else { block.setPreviousStatement(true); block.setNextStatement(true); }
  block.setStyle('library_blocks');
  block.setTooltip(`From the library ${state.lib}`);
}

const SAFE = /^[\w.&:|+*()\- <>"']{0,80}$/;
/** Blocks come from other people too, so a description that is not one is refused. */
function cleanState(state) {
  const name = (value) => (NAME.test(value || '') ? value : null);
  const header = /^[\w./+-]{1,80}$/.test(state?.header || '') ? state.header : null;
  if (!name(state?.cls) || !Array.isArray(state.args)) throw new Error('This library block is not valid.');
  return {
    lib: String(state.lib || '').slice(0, 100), header, cls: state.cls, ...(name(state.object) && { object: state.object }), ...(name(state.method) && { method: state.method }),
    returns: ['number', 'bool', 'text'].includes(state.returns) ? state.returns : null, ...(state.chars && { chars: true }),
    args: state.args.slice(0, 10).map((arg) => ({
      name: String(arg.name || '').replace(/\W/g, '').slice(0, 40), kind: ['number', 'bool', 'text', 'choice', 'object', 'fixed'].includes(arg.kind) ? arg.kind : 'number',
      ...(arg.chars && { chars: true }), ...(SAFE.test(arg.value ?? '\n') && { value: arg.value }), ...(arg.kind === 'choice' && { options: (arg.options || []).filter((option) => NAME.test(option)).slice(0, 40) })
    }))
  };
}

export function setupLibraryBlocks(generator) {
  for (const type of ['lib_new', 'lib_call', 'lib_value']) {
    Blockly.Blocks[type] = {
      init() { this.setStyle('library_blocks'); },
      saveExtraState() { return this.state; },
      loadExtraState(state) { if (!this.state) shape(this, cleanState(state)); }
    };
  }
  // A constant of the library, such as SSD1306_SWITCHCAPVCC.
  Blockly.common.defineBlocksWithJsonArray([{ type: 'lib_word', message0: '%1', args0: [{ type: 'field_input', name: 'TEXT', text: '0', spellcheck: false }], output: 'Number', style: 'code_blocks' }]);
  generator.forBlock.lib_word = (block) => [block.getFieldValue('TEXT').replace(/[;{}\n]/g, '').trim() || '0', ORDER.NONE];

  function valuesOf(block, g) {
    const text = (i, arg) => {
      const value = g.value(block, `A${i}`, ORDER.NONE, '""');
      return arg.chars && !/^"(?:[^"\\]|\\.)*"$/.test(value) ? `String(${value}).c_str()` : value;
    };
    return block.state.args.map((arg, i) => {
      if (arg.kind === 'fixed') return arg.value || '0';
      if (arg.kind === 'choice' || arg.kind === 'object') return (block.getFieldValue(`A${i}`) || '0').replace(/[;{}\n]/g, '');
      return arg.kind === 'text' ? text(i, arg) : g.value(block, `A${i}`, ORDER.NONE, arg.value || (arg.kind === 'bool' ? 'false' : '0'));
    }).join(', ');
  }
  const include = ({ state }, g) => {
    if (state.args.some((arg) => arg.kind === 'fixed' && /Wire/.test(arg.value))) { g.include('Wire.h'); g.setup('wire', 'Wire.begin();'); }
    if (state.header) g.include(state.header);
  };
  generator.forBlock.lib_new = (block, g) => {
    if (!block.state) return '';
    include(block, g);
    const values = valuesOf(block, g);
    const name = block.getFieldValue('NAME');
    g.global(`object ${name}`, `${block.state.cls} ${name}${values ? `(${values})` : ''};`);
    return '';
  };
  const call = (block, g) => {
    include(block, g);
    const name = block.state.object || block.getFieldValue('NAME');
    if (!block.state.object && !block.workspace.getBlocksByType('lib_new', false).some((other) => other.getFieldValue('NAME') === name && other.isEnabled())) {
      g.warn(block, `There is no “${name}” yet. Put a “new ${block.state.cls}” block under “when Arduino starts”.`);
    }
    return `${name}.${block.state.method}(${valuesOf(block, g)})`;
  };
  generator.forBlock.lib_call = (block, g) => (block.state ? `${call(block, g)};\n` : '');
  generator.forBlock.lib_value = (block, g) => (block.state ? [block.state.chars ? `String(${call(block, g)})` : call(block, g), ORDER.ATOMIC] : ['0', ORDER.ATOMIC]);
}

/** Giving an object another name also changes the blocks that use it. */
export function renameObject(workspace, event) {
  if (event.type !== Blockly.Events.BLOCK_CHANGE || event.element !== 'field' || event.name !== 'NAME') return;
  const block = workspace.getBlockById(event.blockId);
  if (block?.type !== 'lib_new') return;
  const stillThere = workspace.getBlocksByType('lib_new', false).some((other) => other.getFieldValue('NAME') === event.oldValue);
  if (stillThere) return;
  Blockly.Events.setGroup(event.group || true);
  for (const type of ['lib_call', 'lib_value']) {
    for (const user of workspace.getBlocksByType(type, false)) if (user.state?.cls === block.state?.cls && user.getFieldValue('NAME') === event.oldValue) user.setFieldValue(event.newValue, 'NAME');
  }
  Blockly.Events.setGroup(false);
}

const ALSO_AS_COMMAND = /^(begin|init|connect|start|attach|loop|update|send|publish|subscribe|write|set|play|show|draw)/i;
function item(type, library, entry, method, args) {
  const state = { lib: library.name, header: library.headers[0], cls: entry.name, args, ...(entry.objects[0] && { object: entry.objects[0] }), ...(method && { method: method.name, returns: method.returns, chars: method.chars }) };
  const inputs = {};
  args.forEach((arg, i) => {
    if (arg.kind === 'number') inputs[`A${i}`] = { shadow: arg.value === undefined || /^-?[\d.]+f?$/i.test(arg.value) ? { type: 'number', fields: { NUM: parseFloat(arg.value ?? '0') } } : { type: 'lib_word', fields: { TEXT: arg.value } } };
    if (arg.kind === 'text') inputs[`A${i}`] = { shadow: { type: 'words', fields: { TEXT: (arg.value || '').replace(/^"|"$/g, '') } } };
  });
  return { kind: 'block', type, extraState: state, inputs };
}

/** The toolbox category of one library. */
export function libraryCategory(library) {
  const contents = [];
  for (const entry of library.classes) {
    if (library.classes.length > 1 || entry.name !== library.name) contents.push({ kind: 'label', text: entry.name });
    if (!entry.objects.length) for (const args of entry.constructors) contents.push(item('lib_new', library, entry, null, args));
    for (const method of entry.methods) {
      if (method.returns) contents.push(item('lib_value', library, entry, method, method.args));
      // Many functions that do something answer whether it worked. Those are useful both ways.
      if (!method.returns || ALSO_AS_COMMAND.test(method.name) || (method.returns === 'bool' && method.args.length && !/^(is|has|can|get|read|check)/i.test(method.name))) contents.push(item('lib_call', library, entry, method, method.args));
    }
  }
  if (!library.classes.length) {
    contents.push({ kind: 'label', text: 'Use this library in C++ blocks' }, { kind: 'block', type: 'code_global', fields: { CODE: library.headers.map((header) => `#include <${header}>`)[0] || '' } }, { kind: 'block', type: 'code_do', fields: { CODE: '' } });
  }
  return { kind: 'category', name: library.name, colour: LIBRARY_COLOUR, toolboxitemid: `lib-${library.name.replace(/\W+/g, '-')}`, contents };
}
