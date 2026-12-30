// Decides when a project becomes a new saved version: after the group pauses, or when enough has changed.
// Every edit is already in the journal by then, so nothing depends on this moment. It keeps the journal short and gives people
// something to go back to.
const PAUSE = 4_000; // nobody changed anything for this long
const SOONEST = 15_000; // but not more often than this
const LATEST = 60_000; // and at least this often while people keep building
const LARGE = 400_000; // or when the journal has this many bytes
const PATIENCE = 12_000; // then another browser is asked

/**
 * @param {{save: (id: string) => boolean, people: (id: string) => string[], ask: (id: string, connectionId: string) => void}} hooks
 *   `save` stores a project that the server can finish by itself, and returns false for one that needs a browser
 */
export function createSaving({ save, people, ask }) {
  const rooms = new Map(); // project -> { first, last, bytes, authors, tried, askedAt }

  const saving = {
    changed(id, connectionId, bytes = 0) {
      const now = Date.now();
      const room = rooms.get(id) || { first: now, bytes: 0, authors: new Set(), tried: new Set() };
      room.last = now;
      room.bytes += bytes;
      room.authors.delete(connectionId);
      if (connectionId) room.authors.add(connectionId);
      rooms.set(id, room);
    },
    /** @param {boolean} again whether newer edits are waiting already */
    saved(id, again) {
      rooms.delete(id);
      if (again) saving.changed(id, null);
    },
    waiting: (id) => rooms.has(id),
    /** The last person left. */
    left(id) { if (rooms.has(id) && save(id)) rooms.delete(id); },
    tick(now = Date.now()) {
      for (const [id, room] of rooms) {
        const due = now - room.first >= LATEST || room.bytes > LARGE || (now - room.last >= PAUSE && now - room.first >= SOONEST);
        if (!due || (room.askedAt && now - room.askedAt < PATIENCE)) continue;
        room.askedAt = now;
        if (save(id)) continue;
        const here = people(id); // connections that may edit
        // The journal keeps the edits until someone opens the project again.
        if (!here.length) { rooms.delete(id); continue; }
        // Whoever changed something last is asked first.
        const order = [...[...room.authors].reverse().filter((connectionId) => here.includes(connectionId)), ...here];
        const chosen = order.find((connectionId) => !room.tried.has(connectionId));
        if (!chosen) { room.tried.clear(); continue; }
        room.tried.add(chosen);
        ask(id, chosen);
      }
    }
  };
  return saving;
}
