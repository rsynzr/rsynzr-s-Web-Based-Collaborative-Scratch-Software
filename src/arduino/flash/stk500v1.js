// Uno and Nano bootloaders (Optiboot and the older ATmegaBOOT).
import { pages } from './hex.js';

const OK = 0x10;
const IN_SYNC = 0x14;
const END = 0x20;

export async function flashStk500v1(link, image, { pageSize, progress }) {
  const command = async (bytes, answerLength = 0, timeout = 1000) => {
    await link.write([...bytes, END]);
    const answer = await link.read(answerLength + 2, timeout);
    if (answer[0] !== IN_SYNC || answer.at(-1) !== OK) throw new Error('The board gave an unexpected answer.');
    return answer.slice(1, -1);
  };

  await link.reset();
  link.clear();
  let synced = false;
  for (let attempt = 0; attempt < 12 && !synced; attempt += 1) {
    try {
      link.clear();
      await command([0x30], 0, 250);
      synced = true;
    } catch (error) {
      if (!error.timeout && !/unexpected/.test(error.message)) throw error;
    }
  }
  if (!synced) throw Object.assign(new Error('The board did not answer.'), { timeout: true });
  // Answers to earlier attempts may still be on their way.
  await new Promise((done) => { setTimeout(done, 60); });
  link.clear();

  await command([0x50]); // enter programming mode
  const all = pages(image, pageSize);
  const seek = (address) => command([0x55, (address >> 1) & 255, (address >> 9) & 255]);
  for (const [index, { address, data }] of all.entries()) {
    await seek(address);
    await command([0x64, pageSize >> 8, pageSize & 255, 0x46, ...data], 0, 3000);
    progress(0.75 * (index + 1) / all.length, 'Uploading');
  }
  for (const [index, { address, data }] of all.entries()) {
    await seek(address);
    const back = await command([0x74, pageSize >> 8, pageSize & 255, 0x46], pageSize, 3000);
    if (back.some((byte, i) => byte !== data[i])) throw new Error('The board did not store the program correctly. Try again.');
    progress(0.75 + 0.25 * (index + 1) / all.length, 'Checking');
  }
  await command([0x51]); // leave programming mode, which starts the sketch
}
