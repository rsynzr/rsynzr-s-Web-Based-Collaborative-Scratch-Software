// The settings of the Tools menu in the Arduino IDE (flash mode, partition scheme, upload speed …), for server and browser.
// The list of settings of a board comes from arduino-cli, so nothing about them is typed in here.
const KEY = /^\w{1,40}$/;
const VALUE = /^[\w.-]{1,60}$/;
const SPEED_KEYS = ['UploadSpeed', 'baud'];

// A setting of this app, not of arduino-cli: the program is flashed with the kit in src/arduino/encrypt-kit.
export const ENCRYPTION = {
  key: 'FlashEncryption', label: 'Flash Encryption (BERBAHAYA, permanen)', default: '',
  values: [{ value: '', label: 'Mati' }, { value: 'on', label: 'Aktif (membakar eFuse)' }]
};
export const DANGER = 'BERBAHAYA. Flash Encryption membakar eFuse di chip ESP32 secara PERMANEN. Fitur ini eksperimental untuk program Arduino: board bisa boot loop atau rusak. Selama aktif, upload dari browser dan Arduino IDE tidak bisa dipakai. Coba dulu di board cadangan.';

/** Only well formed pairs are kept. Anything else is dropped. */
export function cleanOptions(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter(([key, item]) => KEY.test(key) && typeof item === 'string' && VALUE.test(item)).slice(0, 40).sort(([a], [b]) => (a < b ? -1 : 1)));
}

const pairsOf = (fqbn) => Object.fromEntries((fqbn.split(':')[3] || '').split(',').filter(Boolean).map((pair) => pair.split('=')));

/** "esp32:esp32:esp32" and { FlashMode: 'dio' } become "esp32:esp32:esp32:FlashMode=dio". */
export function withOptions(fqbn, options) {
  // What the board itself fixes (such as cpu= of a Nano) stays, because pins and uploading depend on it.
  const { [ENCRYPTION.key]: own, ...chosen } = cleanOptions(options);
  const all = { ...chosen, ...pairsOf(fqbn) };
  const list = Object.entries(all).map((pair) => pair.join('=')).join(',');
  return `${fqbn.split(':').slice(0, 3).join(':')}${list && `:${list}`}`;
}

/** Turns "config_options" of `arduino-cli board details` into the settings that can be changed here. */
export function readOptions(details, fqbn) {
  const fixed = pairsOf(fqbn);
  return (details?.config_options || []).filter(({ option }) => KEY.test(option || '') && !(option in fixed)).map((entry) => {
    const speed = SPEED_KEYS.includes(entry.option);
    // "sdk" erases one region only, which uploading from a browser cannot do.
    const values = (entry.values || []).filter(({ value }) => VALUE.test(value || '') && !(entry.option === 'wipe' && value === 'sdk'));
    return {
      key: entry.option,
      label: String(entry.option_label || entry.option).slice(0, 80),
      // Without a choice the browser picks a speed that most cables and boards can do.
      default: speed ? '' : (values.find((item) => item.selected) || values[0])?.value || '',
      values: [...(speed ? [{ value: '', label: 'Automatic (460800)' }] : []), ...values.map((item) => ({ value: item.value, label: String(item.value_label || item.value).slice(0, 120) }))]
    };
  }).filter((entry) => entry.values.length > 1);
}

/** The upload settings are used by the browser, not by the compiler. */
export function uploadWith(upload, options = {}) {
  if (upload.protocol !== 'esptool') return upload;
  const speed = Number(SPEED_KEYS.map((key) => options[key]).find(Boolean));
  return { ...upload, ...(speed && { bauds: [speed] }), eraseAll: options.EraseFlash === 'all' || options.wipe === 'all' };
}
