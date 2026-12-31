// The Arduino side of a workspace: block editor, live sync, C++ view, compiling, uploading and the simulator.
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { DANGER, uploadWith, withOptions } from '../../shared/board-options.js';
import { DEFAULT_BOARD, getBoard } from '../../shared/boards.js';
import { api } from '../lib/api.js';
import { ask, el, fileName, icon, personColour, save as saveFile, toast } from '../lib/ui.js';
import { boardName, chooseBoard, isInstalled, offerCompiler, offerInstall, serverStatus } from './board-picker.js';
import { chooseSettings, syncSettings } from './board-settings.js';
import { fitPins, pinFields } from './define.js';
import { createEditor, previewOf } from './editor.js';
import { codeLines } from './highlight.js';
import { generate } from './program.js';
import { createDashboard } from './dashboard-tab.js';
import { createMonitor, createSerialPort, serialSupported } from './serial.js';
import { createSimulatorView } from './simulator/view.js';
import { createFiles } from './files.js';
import kitScript from './encrypt-kit/encrypt_flash.py?raw';
import kitReadme from './encrypt-kit/BACA-DULU.txt?raw';
import { createLibraries } from './libraries.js';
import { WorkspaceSync, digest } from './sync.js';

const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const pageGet = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const pageSet = (key, value) => { try { localStorage.setItem(key, value); } catch { /* private mode */ } };

export function createArduinoSession({ roomId, user, root, collab, role, setStatus, projectName, renamed }) {
  let board = DEFAULT_BOARD;
  let boardOptions = {}; // board id -> the settings that differ from the defaults
  const settingsNow = () => boardOptions[board] || {};
  const encrypting = () => settingsNow().FlashEncryption === 'on' && getBoard(board).chip === 'ESP32';
  let sync = null;
  let editor = null;
  let program = { code: '', parts: [], warnings: [], lines: new Map(), ranges: new Map() };
  let online = false;
  let busy = false;
  const viewing = () => role() === 'viewer';

  // ---- layout -------------------------------------------------------------------------------
  const search = el('input', { type: 'search', name: 'filter-q', autocomplete: 'off', 'data-lpignore': 'true', 'data-1p-ignore': '', placeholder: 'Find a block', 'aria-label': 'Find a block', autocomplete: 'off' });
  const undo = el('button', { type: 'button', class: 'button quiet square', title: 'Undo', 'aria-label': 'Undo', onclick: () => editor.workspace.undo(false) }, icon('undo'));
  const redo = el('button', { type: 'button', class: 'button quiet square', title: 'Redo', 'aria-label': 'Redo', onclick: () => editor.workspace.undo(true) }, icon('redo'));
  const boardButton = el('button', { type: 'button', class: 'button slot', title: 'Choose a board', onclick: async () => {
    const id = await chooseBoard(board);
    if (!id) return;
    if (!isInstalled(id)) await offerInstall(id);
    if (id === board) { showBoard(); return; }
    setBoard(id);
    if (!collab.send({ type: 'arduino:board', board })) toast('You are offline. The board choice is not shared yet.', 'bad');
    const wrong = new Set(pinFields(editor.workspace).filter((field) => !field.fits).map((field) => field.getValue())).size;
    if (wrong && await ask({ title: `${boardName(id)} has other pins`, text: `${wrong === 1 ? 'One pin' : `${wrong} pins`} in your blocks ${wrong === 1 ? 'does' : 'do'} not exist on this board. They can move to pins that do. Check your wiring afterwards.`, action: 'Move the pins', cancel: 'Leave them' })) {
      const group = editor.Blockly.Events.getGroup();
      editor.Blockly.Events.setGroup(true);
      fitPins(editor.workspace);
      editor.Blockly.Events.setGroup(group);
    }
  } });
  const settingsButton = el('button', { type: 'button', class: 'button quiet square', title: 'Board settings', 'aria-label': 'Board settings', onclick: async () => {
    if (!isInstalled(board)) { await offerInstall(board); showBoard(); if (!isInstalled(board)) return; }
    if (await offerCompiler()) return;
    const target = board;
    const options = await chooseSettings(target, settingsNow());
    if (!options) return;
    if (options.FlashEncryption === 'on' && boardOptions[target]?.FlashEncryption !== 'on' && !(await ask({ title: 'Aktifkan mode enkripsi?', text: DANGER, action: 'Saya paham, aktifkan', cancel: 'Batal', danger: true }))) return;
    boardOptions[target] = options;
    showBoard();
    if (!collab.send({ type: 'arduino:board-options', board: target, options })) toast('You are offline. The board settings are not shared yet.', 'bad');
  } }, icon('sliders', 16));
  const checkButton = el('button', { type: 'button', class: 'button', title: 'Compile without uploading', onclick: () => void check() }, icon('check', 16), el('span', { text: 'Check' }));
  const uploadButton = el('button', { type: 'button', class: 'button primary', onclick: () => void upload() }, icon('upload', 16), el('span', { text: 'Upload to board' }));
  const canvas = el('div', { class: 'blocks' });
  const report = el('div', { class: 'report', hidden: true, role: 'status' });
  const serial = createSerialPort();
  const simulator = createSimulatorView({
    async compile() {
      if (!getBoard(board).simulate) throw new Error('The simulator works like an Arduino Uno. Choose Uno or Nano to use it.');
      const result = await compile();
      return result?.ok ? { hex: atob(result.files[0].data), parts: result.parts } : null;
    },
    serialText: (text) => monitor.fromSimulator(text),
    started: () => monitor.fromSimulator(''),
    stopped: () => monitor.simulatorStopped()
  });
  const libraries = createLibraries({ roomId, viewing, changed: (list) => editor.setLibraries(list) });
  const files = createFiles({ roomId, viewing });
  const monitor = createMonitor({ serial, simulatorSend: (text) => simulator.send(text) });
  const code = el('pre', { class: 'code', tabIndex: 0, 'aria-label': 'C++ made from your blocks' });
  const codePanel = el('div', { class: 'code-panel' }, el('div', { class: 'panel-bar' },
    el('span', { class: 'panel-note grow', text: 'Updates as you build' }),
    el('button', { type: 'button', class: 'button quiet', onclick: () => navigator.clipboard.writeText(program.code).then(() => toast('Code copied.'), () => toast('The browser did not allow copying.', 'bad')) }, icon('copy', 16), 'Copy'),
    el('button', { type: 'button', class: 'button quiet', onclick: () => saveFile(fileName(projectName(), 'ino'), program.code, 'text/plain') }, icon('download', 16), '.ino')), code);
  const dashboard = createDashboard({ workspace: () => editor.workspace, serial, baud: () => monitor.baud(), readOnly: () => viewing(), title: () => projectName() });
  const pages = { code: ['C++', codePanel], serial: ['Serial', monitor.node], dashboard: ['Dashboard', dashboard.node], simulator: ['Simulator', simulator.node] };
  const tabs = Object.entries(pages).map(([id, [name]]) => el('button', { type: 'button', role: 'tab', id: `tab-${id}`, 'aria-controls': `panel-${id}`, onclick: () => show(id) }, name));
  const side = el('aside', { class: 'side', 'aria-label': 'Simulator, code and serial' }, el('div', { class: 'tabs', role: 'tablist' }, tabs),
    Object.entries(pages).map(([id, [, node]]) => el('div', { class: 'tab-page', id: `panel-${id}`, role: 'tabpanel', 'aria-labelledby': `tab-${id}` }, node)));
  const sideButton = el('button', { type: 'button', class: 'button quiet square', title: 'Show or hide the side panel', 'aria-label': 'Side panel', 'aria-pressed': 'true', onclick: () => {
    side.hidden = !side.hidden;
    sideButton.setAttribute('aria-pressed', String(!side.hidden));
  } }, icon('panel'));
  root.replaceChildren(el('div', { class: 'bench' },
    el('div', { class: 'toolbar' }, el('label', { class: 'search' }, icon('search', 16), search), undo, redo, el('button', { type: 'button', class: 'button quiet', title: 'Add a library from the internet', onclick: () => void libraries.open() }, icon('library', 16), el('span', { text: 'Libraries' })), el('button', { type: 'button', class: 'button quiet', title: 'Files that go onto the board with the program', onclick: () => void files.open() }, icon('folder', 16), el('span', { text: 'Files' })), el('span', { class: 'grow' }), boardButton, settingsButton, checkButton, uploadButton, sideButton),
    el('div', { class: 'arduino-main' }, el('div', { class: 'blocks-area' }, canvas, report), side)));

  function show(id) {
    tabs.forEach((tab) => tab.setAttribute('aria-selected', String(tab.id === `tab-${id}`)));
    for (const page of side.querySelectorAll('.tab-page')) page.hidden = page.id !== `panel-${id}`;
    if (side.hidden) sideButton.click();
    if (id === 'serial') monitor.draw();
    if (id === 'dashboard') dashboard.update();
    pageSet('arduino-tab', id);
  }

  // ---- blocks to code -----------------------------------------------------------------------
  let drawTimer = null;
  function changed() {
    if (!drawTimer) drawTimer = setTimeout(() => { drawTimer = null; showProgram(); }, 120);
    updateStatus();
  }

  function showProgram() {
    try { program = generate(editor.workspace, board); } catch (error) { console.error('Could not write the code:', error); return; }
    dashboard.update();
    const keep = code.scrollTop;
    code.replaceChildren(...codeLines(program.code));
    code.scrollTop = keep;
    monitor.setBaud(editor.workspace.getBlocksByType('serial_begin', false)[0]?.getFieldValue('BAUD') || 9600);
    markSelection();
    showWarnings();
  }

  function markSelection() {
    const selected = editor.Blockly.getSelected();
    let block = selected?.workspace === editor.workspace && selected instanceof editor.Blockly.BlockSvg ? selected : null;
    while (block && !program.ranges.has(block.id)) block = block.getParent();
    const [from, to] = program.ranges.get(block?.id) || [0, -1];
    for (const line of code.children) line.classList.toggle('marked', Number(line.dataset.line) >= from && Number(line.dataset.line) <= to);
    if (block && !code.closest('.tab-page').hidden) code.children[from - 1]?.scrollIntoView({ block: 'nearest' });
  }

  let warned = new Set();
  function showWarnings() {
    const now = new Set();
    for (const { blockId, message } of program.warnings) {
      const block = blockId && editor.workspace.getBlockById(blockId);
      if (!block) continue;
      block.setWarningText(message, 'program');
      now.add(blockId);
    }
    for (const id of warned) if (!now.has(id)) editor.workspace.getBlockById(id)?.setWarningText(null, 'program');
    warned = now;
  }

  function goTo(blockId) {
    const block = editor.workspace.getBlockById(blockId);
    if (!block) return;
    editor.workspace.centerOnBlock(blockId);
    editor.Blockly.common.setSelected(block);
  }

  // ---- saving -------------------------------------------------------------------------------
  function updateStatus() {
    if (!sync?.ready) return;
    if (!online) setStatus('offline');
    else if (viewing()) setStatus('viewing');
    else setStatus(sync.safe ? 'saved' : 'saving');
  }

  /** The server asks one browser for the finished project, which then replaces the list of changes. */
  async function saveVersion(note) {
    if (!sync?.ready || !online || viewing()) return false;
    sync.flush();
    for (let i = 0; i < 40 && !sync.clean; i += 1) await wait(100);
    if (!sync.clean) return false;
    showProgram();
    const { sequence, state } = sync.save();
    try {
      await api(`/api/projects/${roomId}/versions`, { body: { project: state, revision: sync.revision, sequence, code: program.code, preview: previewOf(editor.workspace), digest: digest(sync.shared), note } });
      return true;
    } catch (error) {
      if (error.status === 413) toast(error.message, 'bad');
      else if (error.status !== 409) console.error('Could not save a version:', error);
      return false;
    }
  }

  // ---- compiling ----------------------------------------------------------------------------
  function showReport(kind, title, ...details) {
    if (kind === 'good') hideLater();
    report.hidden = false;
    report.className = `report ${kind}`;
    report.replaceChildren(el('div', { class: 'report-head' }, kind === 'working' ? el('span', { class: 'spinner' }) : icon(kind === 'good' ? 'check' : 'warning', 18), el('b', { text: title }),
      kind !== 'working' && el('button', { type: 'button', class: 'button quiet square', 'aria-label': 'Close', onclick: () => { report.hidden = true; } }, icon('close', 16))), ...details.filter(Boolean));
  }
  let hideTimer = null;
  function hideLater() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => { if (report.matches('.good') && !report.matches(':hover') && !report.querySelector('details[open]')) report.hidden = true; }, 7000);
  }
  const fullOutput = (log) => log.trim() && el('details', {}, el('summary', { text: 'Full compiler output' }), el('pre', { text: log.trim() }));

  async function compile() {
    if (busy || await offerCompiler()) return null;
    if (!isInstalled(board)) { await offerInstall(board); if (!isInstalled(board)) return null; showBoard(); }
    showProgram();
    const { code: source, parts, lines } = program;
    const setBusy = (on) => { busy = on; for (const button of [checkButton, uploadButton]) button.disabled = on; };
    setBusy(true);
    showReport('working', 'Compiling…');
    try {
      let job = await api('/api/arduino/compile', { body: { projectId: roomId, board, options: settingsNow(), code: source } });
      while (job.state !== 'done') {
        showReport('working', job.state === 'waiting' && job.position > 0 ? `Waiting for the compiler, ${job.position} ahead of you…` : 'Compiling…');
        await wait(600);
        job = await api(`/api/arduino/jobs/${job.id}`);
      }
      const { result } = job;
      if (result.cancelled) { report.hidden = true; return null; }
      if (!result.ok) {
        const list = el('ul', {}, result.errors.map((error) => {
          const blockId = lines.get(error.line);
          return el('li', {}, el('span', { text: error.message }), error.hint && el('small', { text: error.hint }),
            blockId && editor.workspace.getBlockById(blockId) && el('button', { type: 'button', class: 'link', onclick: () => goTo(blockId) }, 'Show the block'),
            !blockId && error.line && el('button', { type: 'button', class: 'link', onclick: () => { show('code'); code.children[error.line - 1]?.scrollIntoView({ block: 'center' }); } }, `Show line ${error.line}`));
        }));
        showReport('bad', 'The program has a problem', list, fullOutput(result.log));
        return { ...result, parts };
      }
      const { flashPercent, ramPercent } = result.sizes;
      const meter = (name, percent) => percent !== undefined && el('span', { class: 'meter' }, `${name} ${percent}%`, el('i', { style: `--part:${Math.min(100, percent)}%` }));
      const loose = program.warnings.map(({ message }) => el('p', { class: 'report-note', text: message }));
      showReport('good', 'Ready for the board', el('div', { class: 'meters' }, meter('Program space', flashPercent), meter('Memory', ramPercent)), ...new Set(loose), fullOutput(result.log));
      return { ...result, parts };
    } catch (error) {
      showReport('bad', 'Could not compile', el('p', { text: error.message }));
      return null;
    } finally { setBusy(false); }
  }
  const check = () => compile();

  // ---- uploading ----------------------------------------------------------------------------
  const TROUBLE = ['Is the USB cable a data cable, and is it plugged in?', 'Is the right board chosen in the list above?', 'Close other programs that use the board, such as the Arduino IDE.', 'Unplug anything connected to pins 0 and 1 while uploading.'];

  async function upload() {
    // A browser cannot burn eFuses, and a normal upload would not start on an encrypted board.
    if (encrypting()) { await encryptionKit(); return; }
    const { upload: way } = getBoard(board);
    const name = boardName(board);
    if (['uf2', 'file'].includes(way.protocol)) { await uploadFile(); return; }
    if (!serialSupported()) {
      if (await ask({ title: 'This browser cannot upload', text: 'Uploading over USB works in Chrome and Edge on a computer. You can download the compiled program and upload it with another tool.', action: 'Download the program' })) await uploadFile();
      return;
    }
    let port;
    try {
      // The browser only shows its list of ports right after a click, so this comes before compiling.
      if (serial.open) await serial.stop();
      port = await serial.choose();
    } catch (error) {
      if (error.name !== 'NotFoundError') toast(error.message, 'bad');
      return;
    }
    const result = await compile();
    if (!result?.ok) return;
    busy = true;
    checkButton.disabled = uploadButton.disabled = true;
    const bar = el('progress', { max: 1, value: 0 });
    showReport('working', 'Connecting…', bar);
    const title = report.querySelector('b');
    try {
      const { flash } = await import('./flash/index.js');
      await flash({
        port, upload: uploadWith(way, settingsNow()), file: result.files[0], data: result.files[1],
        progress: (part, step) => { bar.value = part; title.textContent = `${step}… ${part ? `${Math.round(part * 100)}%` : ''}`; },
        choosePort: async () => {
          await ask({ title: 'Choose the board once more', text: `${name} restarts under another name to receive a program. Press the button and pick it from the list again.`, action: 'Choose board', cancel: null });
          return navigator.serial.requestPort();
        }
      });
      showReport('good', `Uploaded to ${name}`, el('p', { class: 'report-note', text: result.files[1] ? 'Your program is running on the board, and its files are stored there.' : 'Your program is running on the board.' }));
      if (way.protocol !== 'avr109' && /Serial\.begin/.test(program.code)) await wait(300).then(() => serial.start(monitor.baud())).catch(() => {});
    } catch (error) {
      console.error('Upload failed:', error);
      const again = el('button', { type: 'button', class: 'button', onclick: async () => { try { await serial.choose(true); void upload(); } catch { /* closed the list */ } } }, 'Choose another port');
      showReport('bad', error.name === 'NetworkError' || error.name === 'InvalidStateError' ? 'The port is in use' : 'The upload did not work', el('p', { text: error.message }), el('ul', {}, TROUBLE.map((text) => el('li', { text }))), again);
    } finally {
      busy = false;
      checkButton.disabled = uploadButton.disabled = false;
    }
  }

  async function encryptionKit() {
    if (!(await ask({ title: 'BERBAHAYA: kit enkripsi', text: DANGER, action: 'Download kit', cancel: 'Batal', danger: true }))) return;
    const result = await compile();
    if (!result?.ok) return;
    const bytes = (file) => Uint8Array.from(atob(file.data), (char) => char.charCodeAt(0));
    const [firmware, image] = result.files;
    const kit = {
      'firmware.merged.bin': bytes(firmware), 'encrypt_flash.py': strToU8(kitScript), 'BACA-DULU.txt': strToU8(kitReadme), 'sketch.ino': strToU8(program.code),
      'manifest.json': strToU8(JSON.stringify({ chip: 'esp32', ...(image && { files: { name: image.name, address: image.address } }) })), ...(image && { [image.name]: bytes(image) })
    };
    saveFile(fileName(`${projectName()} enkripsi`, 'zip'), zipSync(kit), 'application/zip');
    showReport('bad', 'BERBAHAYA: baca BACA-DULU.txt sebelum menjalankan kit', el('p', { class: 'report-note', text: DANGER }));
  }

  async function uploadFile() {
    if (encrypting()) { await encryptionKit(); return; }
    const result = await compile();
    if (!result?.ok) return;
    // With files in the project, everything travels in one zip.
    if ((await files.list()).files.length) {
      await files.bundle({ result, name: fileName(projectName(), 'zip'), code: program.code });
      showReport('good', 'Program and files downloaded', el('p', { class: 'report-note', text: result.files[1] ? 'Flash flash-all.bin at address 0x0. FLASH.txt in the zip shows the command.' : 'The files are in the data folder. No image was made for them, either because this board has no supported file system or because uploading files is switched off.' }));
      return;
    }
    const file = result.files[0];
    const extension = file.name.split('.').at(-1);
    saveFile(fileName(projectName(), extension), Uint8Array.from(atob(file.data), (char) => char.charCodeAt(0)));
    const { upload: way, fqbn } = getBoard(board);
    if (way.protocol === 'uf2') showReport('good', 'Program downloaded', el('p', { class: 'report-note', text: 'Hold the BOOTSEL (or BOOT) button while plugging in the board, then drag the file onto the drive that appears.' }));
    else if (way.protocol === 'file') showReport('good', 'Program downloaded', el('p', { class: 'report-note', text: 'This board cannot be reached from a browser. With arduino-cli on your computer, upload the file like this:' }), el('pre', { text: `arduino-cli upload -p PORT --fqbn ${withOptions(fqbn, settingsNow())} --input-file ${fileName(projectName(), extension)}` }), el('p', { class: 'report-note', text: 'Or download the C++ code from the menu and open it in the Arduino IDE.' }));
  }

  function showBoard() {
    const { upload: way } = getBoard(board);
    boardButton.replaceChildren(icon('chip', 16), el('span', { text: boardName(board) + (isInstalled(board) ? '' : ' (not installed)') }));
    uploadButton.lastChild.textContent = encrypting() ? 'Kit enkripsi (BERBAHAYA)' : ['uf2', 'file'].includes(way.protocol) ? 'Get the program' : 'Upload to board';
  }

  async function askServer() {
    const status = await serverStatus().catch(() => null);
    showBoard();
    if (status?.installing) { toast('The server is still installing the Arduino compiler. You can build blocks meanwhile.'); setTimeout(askServer, 30_000); }
    return status;
  }

  // ---- presence -----------------------------------------------------------------------------
  const people = new Map(); // connection -> { selected, outline }
  let lastSent = 0;
  let selectedId = null;
  let dragging = null;
  function sendPresence(event) {
    if (!sync?.ready) return;
    if (event && Date.now() - lastSent < 50) return;
    const place = event && editor.Blockly.utils.svgMath.screenToWsCoordinates(editor.workspace, new editor.Blockly.utils.Coordinate(event.clientX, event.clientY));
    const block = dragging && editor.workspace.getBlockById(dragging);
    const at = block?.getRelativeToSurfaceXY();
    lastSent = Date.now();
    collab.send({ type: 'arduino:presence', ...(place && { x: place.x, y: place.y }), selected: selectedId, ...(at && { drag: { id: dragging, x: at.x, y: at.y } }) });
  }
  function toScreen({ x, y }) {
    if (!editor) return null;
    const at = editor.Blockly.utils.svgMath.wsToScreenCoordinates(editor.workspace, new editor.Blockly.utils.Coordinate(x, y));
    const area = canvas.getBoundingClientRect();
    const frame = root.getBoundingClientRect();
    const left = area.left + (editor.workspace.getToolbox()?.getWidth() || 0) + (editor.workspace.getFlyout()?.getWidth() || 0);
    return at.x < left || at.x > area.right || at.y < area.top || at.y > area.bottom ? null : { x: at.x - frame.left, y: at.y - frame.top };
  }
  function showPerson(message) {
    if (Number.isFinite(message.x)) collab.moveCursor(message.userId, message.username, { x: message.x, y: message.y });
    const known = people.get(message.userId) || {};
    if (known.selected !== message.selected) {
      known.block?.getSvgRoot().classList.remove('held');
      const block = message.selected && editor.workspace.getBlockById(message.selected);
      if (block) { block.getSvgRoot().classList.add('held'); block.getSvgRoot().style.setProperty('--person', personColour(message.username)); }
      people.set(message.userId, { selected: message.selected, block });
    }
    // Follow a stack while someone drags it. The real move arrives when they let go.
    const block = message.drag && editor.workspace.getBlockById(message.drag.id);
    if (block && !block.getParent() && !editor.workspace.isDragging()) {
      sync.quietly(() => { const now = block.getRelativeToSurfaceXY(); block.moveBy(message.drag.x - now.x, message.drag.y - now.y); });
      sync.compare = true;
    }
  }

  // ---- messages from the server -------------------------------------------------------------
  function open(document) {
    board = getBoard(document.board) ? document.board : DEFAULT_BOARD;
    boardOptions = document.boardOptions || {};
    editor.workspace.boardId = board;
    editor.showBoard();
    showBoard();
    const first = !sync.ready;
    sync.shared.boardId = board;
    sync.load(document);
    if (first) requestAnimationFrame(() => { const [top] = editor.workspace.getTopBlocks(true); if (top) showCorner(top); });
    // A starting program is written for an Uno. On its first opening it moves to the pins of the chosen board.
    if (document.fresh && !viewing()) { fitPins(editor.workspace); setTimeout(() => void saveVersion(), 1500); }
    libraries.set(document.libraries);
  }
  function showCorner(block) {
    const { x, y } = block.getRelativeToSurfaceXY();
    const { scale } = editor.workspace;
    editor.workspace.scroll(40 - x * scale, 40 - y * scale);
  }

  const handlers = {
    'arduino:op': (message) => sync.receive(message),
    'arduino:state'(message) {
      open(message.document);
      if (message.name) renamed(message.name);
      if (message.replacedBy) toast(`@${message.replacedBy} opened another project here.`);
    },
    'arduino:stored'(message) { sync.stored = Math.max(sync.stored, message.sequence); updateStatus(); },
    'arduino:libraries'(message) {
      libraries.set(message.libraries);
      if (message.username !== user.username) toast(`@${message.username} ${message.text}.`);
    },
    'project:save-please'() { void saveVersion(); },
    'project:saved'(message) {
      // A last check that this copy is equal to the saved one. One that differs is replaced, so mistakes cannot spread.
      if (message.digest && message.revision === sync.revision && sync.sequence === message.sequence && digest(sync.shared) !== message.digest) collab.send({ type: 'arduino:sync' });
    },
    'arduino:board'(message) {
      if (message.board === board) return;
      setBoard(message.board);
      toast(`@${message.username} changed the board to ${boardName(board)}.`);
    },
    'arduino:board-options'(message) {
      syncSettings(message.board, message.options);
      boardOptions[message.board] = message.options;
      showBoard();
      if (message.username !== user.username) toast(`@${message.username} changed the settings of ${boardName(message.board)}.`);
    },
    'arduino:files'() { files.changed(); },
    'arduino:rejected'(message) {
      toast(message.message, 'bad');
      sync.pending = [];
      collab.send({ type: 'arduino:sync' });
    },
    'arduino:presence': showPerson
  };

  function setBoard(id) {
    board = id;
    editor.workspace.boardId = sync.shared.boardId = id;
    editor.showBoard();
    showBoard();
    if (simulator.running && !getBoard(board).simulate) simulator.stop();
    showProgram();
  }

  function build() {
    const old = sync;
    editor?.workspace.dispose();
    editor = createEditor(canvas, { readOnly: viewing() });
    editor.workspace.boardId = board;
    editor.showBoard();
    sync = new WorkspaceSync(editor.workspace, { send: (message) => collab.send(message), changed, busy: () => editor.workspace.isDragging() });
    if (old?.ready) {
      const { sequence, state } = old.save();
      sync.load({ revision: old.revision, state, ops: [], sequence });
    }
    let picked = null; // remembered, because typing in the chat drops the selection
    editor.workspace.addChangeListener((event) => { if (event.type === 'selected' && event.newElementId) picked = event.newElementId; });
    window.addEventListener('chat:pick-block', ({ detail }) => {
      const block = picked && editor.workspace.getBlockById(picked);
      // Blockly ids can hold | or ], which would break the tag.
      if (block && !/[|\]]/.test(block.id)) Object.assign(detail, { id: block.id, label: block.toString(40).replace(/[[\]|]/g, '') });
    });
    window.addEventListener('chat:show-block', ({ detail }) => {
      const block = editor.workspace.getBlockById(detail);
      if (block) { editor.workspace.centerOnBlock(detail); editor.workspace.highlightBlock(detail); setTimeout(() => editor.workspace.highlightBlock(null), 2000); }
    });
    editor.workspace.addChangeListener((event) => {
      if (event.type === editor.Blockly.Events.SELECTED) { selectedId = event.newElementId || null; markSelection(); sendPresence(); }
      if (event.type === editor.Blockly.Events.BLOCK_DRAG) { dragging = event.isStart ? event.blockId : null; }
    });
    for (const button of [undo, redo]) button.hidden = viewing();
    search.parentElement.hidden = viewing();
    boardButton.disabled = settingsButton.disabled = viewing();
  }

  return {
    async mount() {
      build();
      show(pageGet('arduino-tab') in pages ? pageGet('arduino-tab') : 'simulator');
      if (innerWidth <= 860) sideButton.click();
      search.addEventListener('input', () => editor.search(search.value));
      search.addEventListener('keydown', (event) => { if (event.key === 'Escape') { search.value = ''; editor.search(''); } });
      canvas.addEventListener('pointermove', sendPresence, { passive: true });
      setInterval(() => collab.drawCursors(toScreen), 80);
      void askServer();
    },
    opened(message) { online = true; people.clear(); open(message.document); },
    lost() { online = false; updateStatus(); },
    message(message) { handlers[message.type]?.(message); },
    roleChanged() { build(); updateStatus(); },
    async importFile(file) {
      if (file.size > 20 * 1024 * 1024) throw new Error('This file is too large to be an Arduino project.');
      let text;
      let attached = [];
      if (/\.zip$/i.test(file.name)) {
        const files = unzipSync(new Uint8Array(await file.arrayBuffer()), { filter: (entry) => (entry.name === 'blocks.json' && entry.originalSize < 2_000_000) || (/^data\/.*[^/]$/.test(entry.name) && entry.originalSize <= 4 * 1024 * 1024) });
        attached = Object.entries(files).filter(([name]) => name.startsWith('data/'));
        if (!files['blocks.json']) throw new Error('This zip does not contain an Arduino project.');
        text = strFromU8(files['blocks.json']);
      } else text = await file.text();
      let data;
      try { data = JSON.parse(text); } catch { data = null; }
      if (data?.app !== 'rsynzr-arduino' || !data.state) throw new Error('This is not an Arduino project from this app.');
      await api(`/api/projects/${roomId}/replace`, { body: { project: data.state, board: data.board, options: data.options, name: data.name } });
      // Files in the zip are added to the project. A file of the same name is replaced.
      for (const [name, bytes] of attached) await files.write(name.slice(5), bytes);
    },
    async download() {
      const data = { app: 'rsynzr-arduino', version: 1, name: projectName(), board, options: settingsNow(), state: sync.save().state };
      const json = JSON.stringify(data, null, 1);
      const extra = await files.contents();
      if (!Object.keys(extra).length) { saveFile(fileName(projectName(), 'arduino.json'), json, 'application/json'); return; }
      saveFile(fileName(projectName(), 'zip'), zipSync({ ...extra, 'blocks.json': strToU8(json), 'sketch.ino': strToU8(program.code) }), 'application/zip');
    },
    accept: '.json,.zip',
    menu: () => [
      { label: 'Download C++ (.ino)', icon: 'download', run: () => saveFile(fileName(projectName(), 'ino'), program.code, 'text/plain') },
      { label: 'Download compiled program', icon: 'chip', run: () => void uploadFile().catch((error) => toast(error.message, 'bad')) },
      { label: 'Libraries', icon: 'library', run: () => void libraries.open() },
      { label: 'Project files', icon: 'folder', run: () => void files.open() }
    ],
    saveVersion,
    get unsaved() { return !viewing() && Boolean(sync) && !sync.safe; },
    async flush() {
      sync.flush();
      for (let i = 0; i < 30 && !sync.safe; i += 1) await wait(100);
      return sync.safe;
    }
  };
}
