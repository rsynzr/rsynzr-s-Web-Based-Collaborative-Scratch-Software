// The to-do list of a workspace, Scratch or Arduino. It is part of project.json.
import { randomUUID } from 'node:crypto';
import { fail, readJson, sendJson } from './http.js';

const MAX_TODOS = 200;
const line = (value) => (typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 120) : '');
const text = (value) => (typeof value === 'string' ? value.replace(/\r/g, '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, 2000) : '');

/** Routes for /api/projects/<id>/todos[/<todo>]. */
export function todoRoutes({ projects, broadcast }) {
  const list = (room) => room.todos || [];
  const find = (room, id) => list(room).find((todo) => todo.id === id) || fail(404, 'That task no longer exists.');
  async function store(room, todos, response) {
    room.todos = todos;
    room.updatedAt = Date.now();
    await projects.save(room);
    broadcast(room.id, { type: 'project:todos', todos: room.todos });
    sendJson(response, 200, { todos: room.todos });
  }
  return {
    'GET todos': ({ response, room }) => sendJson(response, 200, { todos: list(room) }),
    async 'POST todos'({ request, response, room, user, editor }) {
      editor();
      const body = await readJson(request);
      const title = line(body.title) || fail(400, 'Give the task a name.');
      if (list(room).length >= MAX_TODOS) fail(409, `A workspace can have at most ${MAX_TODOS} tasks.`);
      await store(room, [...list(room), { id: randomUUID(), title, description: text(body.description), done: false, by: user.username }], response);
    },
    /** Only the fields that are sent change, so ticking a task does not undo someone's new description. */
    async 'PATCH todos'({ request, response, room, user, item, editor }) {
      editor();
      const body = await readJson(request);
      const old = find(room, item);
      const todo = {
        ...old,
        ...(body.title !== undefined && { title: line(body.title) || fail(400, 'Give the task a name.') }),
        ...(body.description !== undefined && { description: text(body.description) }),
        ...(typeof body.done === 'boolean' && { done: body.done, doneBy: body.done ? user.username : undefined })
      };
      await store(room, list(room).map((other) => (other === old ? todo : other)), response);
    },
    async 'DELETE todos'({ response, room, item, editor }) {
      editor();
      const old = find(room, item);
      await store(room, list(room).filter((todo) => todo !== old), response);
    }
  };
}
