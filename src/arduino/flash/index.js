// Puts a compiled program on a board that is plugged into this computer.
import { parseHex } from './hex.js';
import { SerialLink, sleep } from './link.js';
import { flashStk500v1 } from './stk500v1.js';
import { flashStk500v2 } from './stk500v2.js';
import { flashAvr109 } from './avr109.js';

const bytesOf = (base64) => Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));

async function withLink(port, baud, action) {
  const link = new SerialLink(port);
  await link.open(baud);
  try { return await action(link); } finally { await link.close(); }
}

async function flashEsp(port, images, { bauds, eraseAll = false }, progress) {
  const { ESPLoader, Transport } = await import('esptool-js');
  const transport = new Transport(port, false);
  const terminal = { clean() {}, write() {}, writeLine() {} };
  const loader = new ESPLoader({ transport, baudrate: bauds[0], romBaudrate: 115200, terminal });
  try {
    progress(0, 'Connecting');
    await loader.main();
    await loader.writeFlash({
      fileArray: images, flashMode: 'keep', flashFreq: 'keep', flashSize: 'keep', eraseAll, compress: true,
      reportProgress: (index, written, total) => progress(written / total, index ? 'Uploading the files' : 'Uploading')
    });
    await loader.after('hard_reset');
  } catch (error) {
    if (/connect|sync/i.test(error.message)) throw Object.assign(new Error('The board did not answer.'), { timeout: true });
    throw error;
  } finally {
    try { await transport.disconnect(); } catch { /* the port is already gone */ }
  }
}

/**
 * @param {{port: SerialPort, upload: object, file: {data: string}, progress: (part: number, step: string) => void, choosePort: () => Promise<SerialPort>}} job
 */
export async function flash({ port, upload, file, data, progress, choosePort }) {
  const bytes = bytesOf(file.data);
  if (upload.protocol === 'esptool') {
    const images = [{ data: bytes, address: upload.address }, ...(data ? [{ data: bytesOf(data.data), address: data.address }] : [])];
    return flashEsp(port, images, upload, progress);
  }
  const image = parseHex(new TextDecoder().decode(bytes));
  const options = { pageSize: upload.pageSize, progress };
  if (upload.protocol === 'avr109') {
    // Opening at 1200 baud restarts the board as a different USB device, which the browser has to be allowed to use.
    progress(0, 'Restarting the board');
    await port.open({ baudRate: 1200 });
    await port.setSignals({ dataTerminalReady: false });
    await port.close();
    await sleep(1500);
    const bootloader = await choosePort();
    return withLink(bootloader, upload.bauds[0], (link) => flashAvr109(link, image, options));
  }
  const run = upload.protocol === 'stk500v2' ? flashStk500v2 : flashStk500v1;
  for (const [index, baud] of upload.bauds.entries()) {
    try {
      progress(0, 'Connecting');
      return await withLink(port, baud, (link) => run(link, image, options));
    } catch (error) {
      if (!error.timeout || index === upload.bauds.length - 1) throw error;
    }
  }
  return undefined;
}
