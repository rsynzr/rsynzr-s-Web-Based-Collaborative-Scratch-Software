import assert from 'node:assert/strict';
import { test } from 'node:test';
import { handleSchool, submissionKey } from './school-api.js';

test('join, release and permissions', () => {
  const make = (id, type) => ({ id, type, username: id, displayName: id });
  const accounts = { users: { s: make('s', 'school'), t: make('t', 'teacher'), p: make('p') }, sessions: {} };
  const call = (id, path, body = {}, method = 'POST') => handleSchool({ accounts, user: accounts.users[id], method, path: `/api/school${path}`, body });
  const school = call('s', '', {}, 'GET').data;
  assert.equal(call('t', '/join', { code: school.code }).status, 200);
  assert.equal(call('p', '/classes', { name: 'X' }).status, 403);
  call('t', '/classes', { name: '9A' });
  const [room] = call('t', '', {}, 'GET').data.classes;
  assert.equal(call('p', '/join', { code: room.code }).status, 200);
  assert.equal(call('p', '/release', { classId: room.id, userId: 'p' }).status, 403);
  assert.equal(call('s', '', {}, 'GET').data.classes[0].students.length, 1);
  assert.equal(call('s', '/release', { classId: room.id, userId: 'p' }).status, 200);
  assert.equal(call('p', '', {}, 'GET').data.myClass, undefined);
});

test('assignments, submissions and admin control', () => {
  const make = (id, type, schoolId) => ({ id, type, schoolId, username: id, displayName: id });
  const accounts = { users: { s: make('s', 'school'), t: make('t', 'teacher', 's'), p: make('p'), x: make('x', 'teacher') } };
  const store = { submit: () => ({ name: 'Game' }), remove() {} };
  const call = (id, path, body = {}, method = 'POST') => handleSchool({ accounts, store, user: accounts.users[id], method, path: `/api/school${path}`, body });
  assert.equal(call('s', '/classes', { name: '9A', teacherId: 't' }).status, 200);
  const room = Object.values(accounts.classes)[0];
  call('p', '/join', { code: room.code });
  assert.equal(call('x', '/assignments', { classId: room.id, title: 'no' }).status, 403);
  assert.equal(call('s', '/assignments', { classId: room.id, title: 'Maze' }).status, 200);
  const [task] = Object.values(accounts.assignments);
  assert.equal(call('p', '/submit', { assignmentId: task.id, projectId: 'a' }).status, 200);
  assert.ok(submissionKey(accounts, accounts.users.t, task.id, 'p'));
  assert.equal(submissionKey(accounts, accounts.users.x, task.id, 'p'), null);
  assert.equal(call('t', '/release', { classId: room.id, all: true }).status, 200);
  assert.equal(room.studentIds.length, 0);
});

test('schools are isolated and teachers only create students', () => {
  const make = (id, type) => ({ id, type, username: id, displayName: id });
  const accounts = { users: { aaa: make('aaa', 'school'), bbb: make('bbb', 'school') } };
  const store = { setPassword() {}, signOut() {} };
  const call = (id, route, body) => handleSchool({ accounts, store, user: accounts.users[id], method: 'POST', path: `/api/school/${route}`, body });
  const find = (name) => Object.values(accounts.users).find((u) => u.username === name).id;
  assert.equal(call('aaa', 'users', { list: 'guru, Bu Guru' }).status, 200);
  const teacher = find('guru');
  assert.equal(call(teacher, 'users', { list: 'other' }).status, 403);
  call(teacher, 'classes', { name: '7A' });
  const [room] = Object.values(accounts.classes);
  assert.equal(call(teacher, 'users', { classId: room.id, list: 'siswa' }).status, 200);
  const userId = find('siswa');
  assert.equal(call('bbb', 'account', { userId, action: 'disable' }).status, 403);
  assert.equal(call('bbb', 'users', { classId: room.id, list: 'x_1' }).status, 403);
  assert.equal(call(teacher, 'account', { userId, action: 'disable' }).status, 200);
  assert.equal(call('aaa', 'account', { userId, action: 'enable' }).status, 200);
});
