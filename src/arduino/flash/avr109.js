// Leonardo and Pro Micro bootloader (Caterina).
import { pages } from './hex.js';

export async function flashAvr109(link, image, { pageSize, progress }) {
  const ask = async (bytes, length = 1, timeout = 1500) => { await link.write(bytes); return link.read(length, timeout); };
  const done = async (bytes) => { if ((await ask(bytes))[0] !== 13) throw new Error('The board gave an unexpected answer.'); };
  const char = (letter) => letter.charCodeAt(0);

  link.clear();
  const name = String.fromCharCode(...await ask([char('S')], 7));
  if (!/CATERIN/.test(name)) throw new Error('The board is not in upload mode. Press its reset button twice quickly and try again.');
  await done([char('P')]);
  const all = pages(image, pageSize);
  const seek = (address) => done([char('A'), (address >> 9) & 255, (address >> 1) & 255]);
  for (const [index, { address, data }] of all.entries()) {
    await seek(address);
    await done([char('B'), pageSize >> 8, pageSize & 255, char('F'), ...data]);
    progress(0.75 * (index + 1) / all.length, 'Uploading');
  }
  for (const [index, { address, data }] of all.entries()) {
    await seek(address);
    const back = await ask([char('g'), pageSize >> 8, pageSize & 255, char('F')], pageSize, 3000);
    if (back.some((byte, i) => byte !== data[i])) throw new Error('The board did not store the program correctly. Try again.');
    progress(0.75 + 0.25 * (index + 1) / all.length, 'Checking');
  }
  await done([char('L')]);
  await done([char('E')]);
}
