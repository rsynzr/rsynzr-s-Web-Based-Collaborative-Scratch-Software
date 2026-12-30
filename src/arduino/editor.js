// The block editor for Arduino: Blockly dressed like Scratch, with its own toolbox, search and variable dialogs.
import * as Blockly from 'blockly/core';
import { FieldColour } from '@blockly/field-colour';
import { FieldBitmap } from '@blockly/field-bitmap';
import { ContinuousCategory, ContinuousFlyout, ContinuousMetrics, ContinuousToolbox, registerContinuousToolbox } from '@blockly/continuous-toolbox';
import { ask, askText } from '../lib/ui.js';
import { boardOf, freshBlock } from './define.js';
import { LIBRARY_COLOUR, libraryCategory, renameObject } from './library-blocks.js';
import { BLOCKS, CATEGORIES, prepare } from './program.js';

const shade = (hex, amount) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * amount).toString(16).padStart(2, '0')).join('')}`;
const styleOf = (colour) => ({ colourPrimary: colour, colourSecondary: shade(colour, 0.88), colourTertiary: shade(colour, 0.76) });

class Category extends ContinuousCategory {
  createIconDom_() {
    const icon = super.createIconDom_();
    icon.style.borderColor = shade(this.colour_, 0.8);
    return icon;
  }
  setSelected(selected) {
    super.setSelected(selected);
    this.rowDiv_.style.backgroundColor = '';
  }
}

/** On a phone the list of blocks is smaller, so that some of the program stays visible. */
const isNarrow = (workspace) => workspace.getInjectionDiv().clientWidth < 600;
class Flyout extends ContinuousFlyout {
  /** While search results are shown, the toolbox refreshing itself must not replace them. */
  show(contents) { if (!this.results || contents === this.results) super.show(contents); }
  getFlyoutScale() { return isNarrow(this.targetWorkspace) ? 0.55 : 0.74; }
  reflowInternal_() {
    super.reflowInternal_();
    const width = isNarrow(this.targetWorkspace) ? 180 : 320;
    if (this.width_ === width) return;
    this.width_ = width; // always the same, so the program does not jump sideways while searching
    this.position();
    this.targetWorkspace.resizeContents();
    this.targetWorkspace.recordDragTargets();
  }
}
/** Lists that are filled while running leave a marker of their own kind behind, which needs no picture. */
class NoPicture {
  load() { return new Blockly.FlyoutItem(new Blockly.FlyoutSeparator(0, 'y'), 'category'); }
  gapForItem() { return 0; }
  disposeItem() {}
  getType() { return 'category'; }
}

let started = false;
function start() {
  if (started) return;
  started = true;
  prepare({ FieldColour, FieldBitmap });
  registerContinuousToolbox();
  Blockly.registry.register(Blockly.registry.Type.TOOLBOX_ITEM, Blockly.ToolboxCategory.registrationName, Category, true);
  Blockly.registry.register(Blockly.registry.Type.FLYOUT_INFLATER, 'category', NoPicture, true);
  Object.assign(Blockly.Msg, { DELETE_VARIABLE: 'Delete “%1”', RENAME_VARIABLE: 'Rename…', DELETE_VARIABLE_CONFIRMATION: 'Delete the variable “%2” and the %1 blocks that use it?' });
  Blockly.dialog.setAlert((message, done) => { void ask({ title: message, action: 'OK', cancel: null }).then(() => done?.()); });
  Blockly.dialog.setConfirm((message, done) => { void ask({ title: message, action: 'Delete', danger: true }).then(done); });
  Blockly.dialog.setPrompt((message, value, done) => { void askText({ title: message.replace(/:$/, ''), label: 'Name', value, action: 'OK' }).then(done); });
}

const theme = () => Blockly.Theme.defineTheme('workbench', {
  name: 'workbench',
  base: Blockly.Themes.Zelos,
  blockStyles: Object.fromEntries([...CATEGORIES.map(({ id, colour }) => [`${id}_blocks`, styleOf(colour)]), ['procedure_blocks', styleOf('#FF6680')], ['library_blocks', styleOf(LIBRARY_COLOUR)]]),
  categoryStyles: {},
  componentStyles: {
    workspaceBackgroundColour: '#ffffff', toolboxBackgroundColour: '#ffffff', toolboxForegroundColour: '#1b2430', flyoutBackgroundColour: '#f7f8f9',
    flyoutForegroundColour: '#1b2430', flyoutOpacity: 1, scrollbarColour: '#b4bcc6', scrollbarOpacity: 0.6, insertionMarkerColour: '#1b2430', insertionMarkerOpacity: 0.25
  },
  fontStyle: { family: "'Atkinson Hyperlegible Next Variable', system-ui, sans-serif", weight: '600', size: 11.5 }
});

const forBoard = (contents, board) => contents.map((item) => (item.kind === 'block' && !item.extraState ? freshBlock(item.type, board) : item));
const toolbox = (categories, board) => ({
  kind: 'categoryToolbox',
  contents: categories.map(({ id, name, colour, contents, custom }) => ({ kind: 'category', name, colour, toolboxitemid: id, ...(custom ? { custom } : { contents: forBoard(contents, board) }) }))
});

/** Words a search should also find, because people call things by other names. */
const ALSO = {
  ultrasonic: 'hc-sr04 jarak distance sonar', dht_read: 'suhu kelembaban temperature humidity', button_pressed: 'tombol push', event_button: 'tombol push', led_set: 'lampu light',
  servo_write: 'motor', control_wait: 'delay jeda tunggu', serial_print: 'console log monitor', sound_note: 'buzzer speaker music', sensor_level: 'ldr cahaya tanah potensio pot',
  motion_seen: 'pir gerak', relay_set: 'saklar', lcd_print: 'layar screen', oled_print: 'layar screen', ds18b20: 'suhu', event_every: 'timer millis', control_repeat: 'loop ulang', event_loop: 'loop ulang'
};

export function createEditor(container, { readOnly = false } = {}) {
  start();
  const workspace = Blockly.inject(container, {
    renderer: 'zelos', theme: theme(), toolbox: toolbox(CATEGORIES.slice(0, 1), boardOf(null)), readOnly, media: '/blockly/', sounds: false,
    plugins: { toolbox: ContinuousToolbox, flyoutsVerticalToolbox: Flyout, metricsManager: ContinuousMetrics },
    grid: { spacing: 32, length: 2, colour: '#d9dee4', snap: false },
    zoom: { controls: true, wheel: true, startScale: container.clientWidth < 600 ? 0.6 : 0.8, minScale: 0.3, maxScale: 2, scaleSpeed: 1.15 },
    move: { scrollbars: true, drag: true, wheel: true }, trashcan: false
  });

  const isTaken = (name) => workspace.getVariableMap().getAllVariables().some((variable) => variable.getName().toLowerCase() === name.toLowerCase());
  const check = (name) => (isTaken(name) ? 'That name is already used.' : '');

  workspace.registerButtonCallback('new-variable', async () => {
    const answer = await askText({
      title: 'New variable', label: 'Name', action: 'Create', check, maxLength: 32,
      choices: { label: 'It holds', options: [['Number', 'A number', 'A score, a distance, a temperature'], ['String', 'Text', 'A name, a message, a card number']] }
    });
    if (answer) { workspace.getVariableMap().createVariable(answer.text, answer.choice); workspace.getToolbox()?.refreshSelection(); }
  });
  workspace.registerButtonCallback('new-list', async () => {
    const name = await askText({ title: 'New list', label: 'Name', action: 'Create', check, maxLength: 32 });
    if (name) { workspace.getVariableMap().createVariable(name, 'List'); workspace.getToolbox()?.refreshSelection(); }
  });
  const reporter = (type, field, variable) => freshBlock(type, boardOf({ workspace }), { [field]: { id: variable.getId() } });
  workspace.registerToolboxCategoryCallback('ARDUINO_VARIABLES', () => {
    const all = workspace.getVariableMap().getAllVariables();
    const numbers = all.filter((variable) => ['Number', ''].includes(variable.getType()));
    const texts = all.filter((variable) => variable.getType() === 'String');
    return [
      { kind: 'button', text: 'Make a variable', callbackkey: 'new-variable' },
      ...numbers.map((variable) => reporter('var_get', 'VAR', variable)),
      ...(numbers.length ? ['var_set', 'var_change'].map((type) => reporter(type, 'VAR', numbers.at(-1))) : []),
      ...texts.map((variable) => reporter('textvar_get', 'VAR', variable)),
      ...(texts.length ? [reporter('textvar_set', 'VAR', texts.at(-1))] : [])
    ];
  });
  workspace.registerToolboxCategoryCallback('ARDUINO_LISTS', () => {
    const lists = workspace.getVariableMap().getAllVariables().filter((variable) => variable.getType() === 'List');
    const blocks = lists.length ? CATEGORIES.find(({ id }) => id === 'list').contents.map(({ type }) => reporter(type, 'LIST', lists.at(-1))) : [];
    return [{ kind: 'button', text: 'Make a list', callbackkey: 'new-list' }, ...blocks];
  });
  // Variables and lists are filled by the functions above, so the full toolbox can only be shown now.
  let shown = '';
  let libraries = [];
  /** Fills the toolbox with blocks whose pins exist on the selected board, and with the blocks of added libraries. */
  function showBoard() {
    const board = boardOf({ workspace });
    const now = `${board.id} ${libraries.map(({ name, version }) => `${name}@${version}`)}`;
    if (readOnly || shown === now) return;
    shown = now;
    const all = toolbox(CATEGORIES, board);
    all.contents.push(...libraries.map(libraryCategory));
    workspace.updateToolbox(all);
    workspace.getToolbox().refreshSelection();
  }
  function setLibraries(list) {
    libraries = list;
    showBoard();
  }
  workspace.addChangeListener((event) => renameObject(workspace, event));

  const builtIn = CATEGORIES.flatMap(({ name, contents }) => contents.filter((item) => item.kind === 'block').map((item) => ({
    item, label: BLOCKS[item.type].json.message0.toLowerCase(), text: `${name} ${BLOCKS[item.type].json.message0} ${BLOCKS[item.type].json.tooltip} ${ALSO[item.type] || ''} ${JSON.stringify(BLOCKS[item.type].json.args0 || '').replace(/[^A-Za-z0-9 ]+/g, ' ')}`.toLowerCase()
  })));
  const fromLibraries = () => libraries.map(libraryCategory).flatMap(({ name, contents }) => contents.filter((item) => item.kind === 'block' && item.extraState).map((item) => {
    const label = `${item.extraState.method || 'new'} ${item.extraState.cls}`.toLowerCase();
    return { item, label, text: `${name} ${label} ${item.extraState.args.map((arg) => arg.name).join(' ')}`.toLowerCase() };
  }));
  /** Shows only matching blocks. An empty text brings back the whole toolbox. */
  function search(text) {
    const words = text.toLowerCase().split(/\s+/).filter(Boolean);
    const flyout = workspace.getFlyout();
    if (!flyout) return;
    if (!words.length) {
      if (!flyout.results) return;
      flyout.results = null;
      workspace.getToolbox().refreshSelection();
      return;
    }
    const inLabel = (entry) => Number(words.every((word) => entry.label.includes(word)));
    const found = [...builtIn, ...fromLibraries()].filter((entry) => words.every((word) => entry.text.includes(word))).sort((a, b) => inLabel(b) - inLabel(a)).slice(0, 25);
    flyout.results = found.length ? forBoard(found.map(({ item }) => item), boardOf({ workspace })) : [{ kind: 'label', text: 'No block found' }];
    flyout.show(flyout.results);
    flyout.getWorkspace().scrollbar?.setY(0);
  }

  const resize = new ResizeObserver(() => Blockly.svgResize(workspace));
  resize.observe(container);
  return { workspace, search, showBoard, setLibraries, Blockly };
}

/** The first blocks of the longest stack, for the project card. */
export function previewOf(workspace) {
  const colours = Object.fromEntries(CATEGORIES.map(({ id, colour }) => [`${id}_blocks`, colour]));
  let best = [];
  for (const top of workspace.getTopBlocks(false)) {
    if (top.outputConnection) continue;
    const rows = [];
    const walk = (first, depth) => {
      for (let block = first; block && rows.length < 7; block = block.getNextBlock()) {
        rows.push({ c: colours[block.getStyleName()] || '#FF6680', w: Math.min(6, 1 + Math.round(block.toString().length / 9)), d: Math.min(3, depth) });
        for (const input of block.inputList) if (input.connection?.type === Blockly.ConnectionType.NEXT_STATEMENT) walk(input.connection.targetBlock(), depth + 1);
      }
    };
    walk(top, 0);
    if (rows.length > best.length) best = rows;
  }
  return best;
}
