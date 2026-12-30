// Values of variables and lists, and which of them are shown on the stage. No block edit describes these, so what changed
// here is sent now and then. Only my own changes are sent: otherwise an old copy could wipe out someone's list.
import { keyOf, originals } from './project.js';

const MAX_LIST = 200_000;
const text = (value) => JSON.stringify(value);

export function createExtras(vm, send) {
  let values = new Map(); // "sprite variable" -> value as text
  let monitors = new Map();
  let kept = '';
  let dirty = false;
  const touch = () => { dirty = true; };
  for (const event of ['PROJECT_CHANGED', 'PROJECT_RUN_STOP', 'MONITORS_UPDATE']) vm.on(event, touch);

  function read() {
    const now = { values: new Map(), monitors: new Map(), kept: '' };
    for (const target of originals(vm)) {
      for (const variable of Object.values(target.variables)) {
        if (variable.type === 'broadcast_msg' || (variable.type === 'list' && variable.value.length > MAX_LIST)) continue;
        now.values.set(`${variable.id} ${keyOf(target)}`, { sprite: keyOf(target), id: variable.id, text: text(variable.value) });
      }
    }
    for (const monitor of vm.runtime.getMonitorState().valueSeq()) {
      const { id, mode, opcode, params, spriteName, width, height, x, y, visible, sliderMin, sliderMax, isDiscrete } = monitor;
      if (visible) now.monitors.set(id, text({ mode, opcode, params, spriteName, value: mode === 'list' ? [] : 0, width, height, x, y, visible, ...(mode !== 'list' && { sliderMin, sliderMax, isDiscrete }) }));
    }
    now.kept = text({ extensionStorage: vm.runtime.extensionStorage, customFonts: vm.runtime.fontManager?.serializeJSON() ?? undefined });
    return now;
  }
  function remember(now) {
    values = new Map([...now.values].map(([key, entry]) => [key, entry.text]));
    ({ monitors, kept } = now);
    dirty = false;
  }

  return {
    reset() { remember(read()); },
    async share() {
      // While scripts run the values change all the time.
      if (!dirty || vm.runtime.threads.length) return;
      const now = read();
      const changes = { values: {}, monitors: {} };
      let any = false;
      for (const [key, entry] of now.values) {
        if (values.get(key) === entry.text) continue;
        (changes.values[entry.sprite] ||= {})[entry.id] = JSON.parse(entry.text);
        any = true;
      }
      for (const [id, entry] of now.monitors) if (monitors.get(id) !== entry) { changes.monitors[id] = JSON.parse(entry); any = true; }
      for (const id of monitors.keys()) if (!now.monitors.has(id)) { changes.monitors[id] = null; any = true; }
      if (now.kept !== kept) { changes.storage = JSON.parse(now.kept); any = true; }
      if (any) await send(changes);
      remember(now);
    }
  };
}
