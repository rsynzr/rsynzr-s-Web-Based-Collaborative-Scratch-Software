/** Reads an Intel HEX file into one block of bytes that starts at address 0. */
export function parseHex(text) {
  const chunks = [];
  let base = 0;
  let size = 0;
  for (const line of text.split(/\r?\n/)) {
    if (!line.startsWith(':')) continue;
    const bytes = Uint8Array.from(line.slice(1).match(/../g) || [], (pair) => parseInt(pair, 16));
    if (bytes.length < 5 || bytes.length !== bytes[0] + 5 || (bytes.reduce((sum, byte) => sum + byte, 0) & 255) !== 0) throw new Error('The compiled program file is damaged.');
    const address = (bytes[1] << 8) | bytes[2];
    const data = bytes.subarray(4, 4 + bytes[0]);
    if (bytes[3] === 0) {
      chunks.push([base + address, data]);
      size = Math.max(size, base + address + data.length);
    } else if (bytes[3] === 1) break;
    else if (bytes[3] === 2) base = ((data[0] << 8) | data[1]) << 4;
    else if (bytes[3] === 4) base = ((data[0] << 8) | data[1]) * 65536;
  }
  if (!size || size > 1024 * 1024) throw new Error('The compiled program file is empty or too large.');
  const image = new Uint8Array(size).fill(0xff);
  for (const [address, data] of chunks) image.set(data, address);
  return image;
}

/** Splits an image into full pages, padded with 0xFF. */
export function pages(image, pageSize) {
  return Array.from({ length: Math.ceil(image.length / pageSize) }, (_, index) => {
    const page = new Uint8Array(pageSize).fill(0xff);
    page.set(image.subarray(index * pageSize, (index + 1) * pageSize));
    return { address: index * pageSize, data: page };
  });
}
