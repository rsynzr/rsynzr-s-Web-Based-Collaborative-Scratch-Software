export const sleep = (ms) => new Promise((done) => { setTimeout(done, ms); });

/** Reads and writes exact numbers of bytes on a Web Serial port. */
export class SerialLink {
  constructor(port) {
    this.port = port;
    this.buffer = [];
    this.waiting = null;
  }

  async open(baudRate) {
    await this.port.open({ baudRate, bufferSize: 4096 });
    this.closed = false;
    this.reader = this.port.readable.getReader();
    this.writer = this.port.writable.getWriter();
    this.pump = this.listen();
  }

  async listen() {
    try {
      while (!this.closed) {
        const { value, done } = await this.reader.read();
        if (done) break;
        for (const byte of value) this.buffer.push(byte);
        this.waiting?.();
      }
    } catch (error) {
      this.failure = error;
      this.waiting?.();
    }
  }

  write(bytes) { return this.writer.write(Uint8Array.from(bytes)); }
  clear() { this.buffer.length = 0; }

  async read(count, timeout = 1000) {
    const deadline = Date.now() + timeout;
    while (this.buffer.length < count) {
      if (this.failure) throw new Error('The board was disconnected.');
      const left = deadline - Date.now();
      if (left <= 0) throw Object.assign(new Error('The board did not answer.'), { timeout: true });
      await new Promise((done) => {
        const timer = setTimeout(done, left);
        this.waiting = () => { clearTimeout(timer); done(); };
      });
      this.waiting = null;
    }
    return this.buffer.splice(0, count);
  }

  /** Pulses DTR and RTS, which resets most boards into their bootloader. */
  async reset() {
    await this.port.setSignals({ dataTerminalReady: false, requestToSend: false });
    await sleep(250);
    await this.port.setSignals({ dataTerminalReady: true, requestToSend: true });
    await sleep(60);
  }

  async close() {
    if (this.closed) return;
    this.closed = true;
    try { await this.reader?.cancel(); } catch { /* the port is already gone */ }
    await this.pump;
    try { this.reader?.releaseLock(); } catch { /* already released */ }
    try { await this.writer?.close(); } catch { /* the port is already gone */ }
    try { this.writer?.releaseLock(); } catch { /* already released */ }
    try { await this.port.close(); } catch { /* the port is already gone */ }
  }
}
