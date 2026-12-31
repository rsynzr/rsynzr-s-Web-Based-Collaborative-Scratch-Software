// The to-do list: add, tick, edit, delete; viewers only look.
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { test } from 'node:test';
import { todoRoutes } from '../server/todos.js';

test('tasks are added, ticked, changed and removed', async () => {
  const room = { id: 'r' };
  const sent = [];
  const routes = todoRoutes({ projects: { save: async () => {} }, broadcast: (_, message) => sent.push(message) });
  const call = (route, { body = {}, item, viewer } = {}) => routes[route]({
    request: Object.assign(Readable.from([Buffer.from(JSON.stringify(body))]), { headers: {} }),
    response: { writeHead() {}, end() {}, setHeader() {} }, room, item, user: { username: 'ana' },
    editor: () => { if (viewer) throw Object.assign(new Error('view only'), { status: 403 }); }
  });
  await call('POST todos', { body: { title: ' Wire the LED ', description: 'pin 2\nthen test' } });
  const [{ id }] = room.todos;
  assert.deepEqual([room.todos[0].title, room.todos[0].description, room.todos[0].done], ['Wire the LED', 'pin 2\nthen test', false]);
  await call('PATCH todos', { item: id, body: { done: true } });
  assert.deepEqual([room.todos[0].done, room.todos[0].doneBy, room.todos[0].description], [true, 'ana', 'pin 2\nthen test']);
  await assert.rejects(call('PATCH todos', { item: id, body: { title: '  ' } }), { status: 400 });
  await assert.rejects(call('DELETE todos', { item: id, viewer: true }), { status: 403 });
  await assert.rejects(call('PATCH todos', { item: 'nope' }), { status: 404 });
  await call('DELETE todos', { item: id });
  assert.deepEqual(room.todos, []);
  assert.equal(sent.at(-1).type, 'project:todos');
});
