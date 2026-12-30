import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Blockly } from './blockly.js';
import { samplePrograms } from './samples.js';
import { WorkspaceSync, describe, digest } from '../src/arduino/sync.js';

const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
function random(seed) {
  let state = seed;
  return (limit) => { state = (Math.imul(state, 1103515245) + 12345) >>> 0; return (state >>> 8) % limit; };
}

/** A stand-in for the server: numbers the changes and delivers them late, in order, to everyone. */
function network(count, pick) {
  const server = { sequence: 0, ops: [] };
  const clients = Array.from({ length: count }, () => {
    const workspace = new Blockly.Workspace();
    const client = { workspace, inbox: [], outbox: [] };
    client.sync = new WorkspaceSync(workspace, { send: (op) => { client.outbox.push(structuredClone(op)); return true; }, changed() {} });
    client.sync.load({ revision: 'r', state: {}, ops: [], sequence: 0 });
    return client;
  });
  const step = () => {
    const client = clients[pick(count)];
    if (pick(2) && client.outbox.length) {
      const op = { ...client.outbox.shift(), sequence: ++server.sequence };
      server.ops.push(op);
      clients.forEach((other) => other.inbox.push(structuredClone(op)));
    } else if (client.inbox.length) client.sync.receive(client.inbox.shift());
  };
  const settle = async () => {
    for (const client of clients) client.sync.flush();
    await wait(5);
    while (clients.some((client) => client.outbox.length || client.inbox.length || client.sync.batch.length)) { clients.forEach((c) => c.sync.flush()); step(); }
  };
  return { server, clients, step, settle };
}

const programs = Object.values(samplePrograms());
function edit(workspace, pick) {
  const blocks = workspace.getAllBlocks(false).filter((block) => !block.isShadow());
  const action = pick(10);
  if (action < 3 || !blocks.length) {
    const state = programs[pick(programs.length)].blocks.blocks[0];
    const inner = pick(2) && state.next ? state.next.block : state;
    Blockly.serialization.blocks.append({ ...inner, x: pick(500), y: pick(500) }, workspace, { recordUndo: true });
    return;
  }
  const block = blocks[pick(blocks.length)];
  if (action < 5) {
    const other = blocks[pick(blocks.length)];
    block.unplug(pick(2) === 1);
    if (other === block || other.getRootBlock() === block.getRootBlock()) block.moveBy(pick(100), pick(100));
    else if (block.previousConnection && other.nextConnection) other.nextConnection.connect(block.previousConnection);
    else if (block.outputConnection) {
      const input = other.inputList.find((row) => row.type === 1);
      if (input && workspace.connectionChecker.canConnect(input.connection, block.outputConnection, false)) input.connection.connect(block.outputConnection);
    }
  } else if (action < 8) {
    const fields = workspace.getAllBlocks(false).flatMap((b) => b.inputList).flatMap((row) => row.fieldRow).filter((field) => field.name);
    const field = fields[pick(fields.length)];
    if (field instanceof Blockly.FieldNumber) field.setValue(pick(100));
    else if (field instanceof Blockly.FieldTextInput) field.setValue(`text ${pick(100)}`);
    else if (field instanceof Blockly.FieldVariable) return;
    else if (field instanceof Blockly.FieldDropdown) { const options = field.getOptions(false); field.setValue(options[pick(options.length)][1]); }
  } else if (action === 8) block.dispose(pick(2) === 1);
  else if (pick(3)) workspace.undo(false);
  else workspace.getVariableMap().createVariable(`v${pick(6)}`, 'Number');
}

for (const people of [2, 4]) {
  test(`${people} people editing the same blocks end up with the same program`, async () => {
    const warn = console.warn;
    console.warn = () => {};
    let checked = 0;
    try {
      for (let seed = 1; seed <= 150; seed += 1) {
        const pick = random(seed * 7919 + people);
        const { clients, server, step, settle } = network(people, pick);
        for (let i = 0; i < 60; i += 1) {
          edit(clients[pick(people)].workspace, pick);
          if (pick(3) === 0) await wait(0);
          for (let n = pick(4); n > 0; n -= 1) step();
        }
        await wait(30);
        await settle();
        const [first, ...others] = clients.map((client) => describe(client.workspace));
        for (const other of others) assert.deepEqual(other, first, `seed ${seed}`);
        // Someone who joins later replays the same changes.
        const late = new Blockly.Workspace();
        new WorkspaceSync(late, { send: () => true, changed() {} }).load({ revision: 'r', state: {}, ops: server.ops, sequence: server.sequence });
        assert.equal(digest(late), digest(clients[0].workspace), `seed ${seed}: late joiner`);
        checked += 1;
      }
    } finally { console.warn = warn; }
    assert.equal(checked, 150);
  });
}
