// Mega 2560 bootloader.
import { pages } from './hex.js';

export async function flashStk500v2(link, image, { pageSize, progress }) {
  let sequence = 0;
  const command = async (body, timeout = 2000) => {
    sequence = (sequence + 1) & 255;
    const message = [0x1b, sequence, body.length >> 8, body.length & 255, 0x0e, ...body];
    await link.write([...message, message.reduce((sum, byte) => sum ^ byte, 0)]);
    let head = await link.read(5, timeout);
    // Skip anything the running sketch printed before the bootloader took over.
    while (head[0] !== 0x1b || head[4] !== 0x0e) head = [...head.slice(1), ...await link.read(1, timeout)];
    const answer = await link.read(((head[2] << 8) | head[3]) + 1, timeout);
    const check = [...head, ...answer].reduce((sum, byte) => sum ^ byte, 0);
    if (check !== 0 || answer[0] !== body[0] || answer[1] !== 0) throw new Error('The board gave an unexpected answer.');
    return answer.slice(2, -1);
  };

  await link.reset();
  let signedOn = false;
  for (let attempt = 0; attempt < 8 && !signedOn; attempt += 1) {
    link.clear();
    try {
      await command([0x01], 400);
      signedOn = true;
    } catch (error) {
      if (!error.timeout && !/unexpected/.test(error.message)) throw error;
    }
  }
  if (!signedOn) throw Object.assign(new Error('The board did not answer.'), { timeout: true });

  await command([0x10, 200, 100, 25, 32, 0, 0x53, 3, 0xac, 0x53, 0, 0]); // enter programming mode
  const all = pages(image, pageSize);
  const seek = (address) => { const word = address / 2; return command([0x06, 0x80 | ((word >> 24) & 127), (word >> 16) & 255, (word >> 8) & 255, word & 255]); };
  for (const [index, { address, data }] of all.entries()) {
    await seek(address);
    await command([0x13, pageSize >> 8, pageSize & 255, 0xc1, 10, 0x40, 0x4c, 0x20, 0, 0, ...data], 3000);
    progress(0.75 * (index + 1) / all.length, 'Uploading');
  }
  for (const [index, { address, data }] of all.entries()) {
    await seek(address);
    const back = await command([0x14, pageSize >> 8, pageSize & 255, 0x20], 3000);
    if (data.some((byte, i) => byte !== back[i])) throw new Error('The board did not store the program correctly. Try again.');
    progress(0.75 + 0.25 * (index + 1) / all.length, 'Checking');
  }
  await command([0x11, 1, 1]); // leave programming mode
}
