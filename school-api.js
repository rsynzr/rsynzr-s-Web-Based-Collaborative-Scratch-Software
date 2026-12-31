// Account types, schools, classes and assignments. SPDX-License-Identifier: GPL-3.0-only
import { randomBytes, randomUUID } from 'node:crypto';

export const ACCOUNT_TYPES = ['personal', 'teacher', 'school'];
const newCode = () => randomBytes(5).toString('hex').toUpperCase();
const typeOf = (user) => user.type || 'personal';
const own = (map, key) => (typeof key === 'string' && Object.hasOwn(map, key) ? map[key] : undefined);
const text = (value, max) => String(value ?? '').trim().slice(0, max);
const canManage = (users, user, room) => Boolean(room) && (room.teacherId === user.id ||
  (typeOf(user) === 'school' && users[room.teacherId]?.schoolId === user.id));

export function submissionKey(accounts, user, assignmentId, studentId) {
  const task = own(accounts.assignments || {}, assignmentId);
  if (!task || !own(task.submissions, studentId)) return null;
  const allowed = studentId === user.id || canManage(accounts.users, user, accounts.classes[task.classId]);
  return allowed ? `${task.id}-${studentId}` : null;
}

export function handleSchool({ accounts, user, method, path, body, store }) {
  const classes = (accounts.classes ||= {});
  const tasks = (accounts.assignments ||= {});
  const users = accounts.users;
  const type = typeOf(user);
  const fail = (status, error) => ({ status, data: { error } });
  const ok = { status: 200, data: { ok: true } };
  const person = (id) => ({ id, username: users[id].username, displayName: users[id].displayName });
  const classOf = (id) => Object.values(classes).find((c) => c.studentIds.includes(id));
  const manages = (c) => canManage(users, user, c);
  const myTeacher = (id) => type === 'school' && users[id]?.schoolId === user.id;
  // Staff control only accounts their school (or they themselves) created.
  const controls = (u) => Boolean(u) && typeOf(u) !== 'school' && (
    (type === 'school' && u.managedBy === user.id) ||
    (type === 'teacher' && typeOf(u) === 'personal' && classOf(u.id)?.teacherId === user.id &&
      (u.managedBy === user.id || (Boolean(user.schoolId) && u.managedBy === user.schoolId))));
  const codeTaken = (value) => Object.values(classes).some((c) => c.code === value) || Object.values(users).some((u) => u.code === value);
  const tasksOf = (c) => Object.values(tasks).filter((t) => t.classId === c.id);
  const info = ({ id, title, instructions, due }) => ({ id, title, instructions, due });
  const view = (c) => ({ id: c.id, name: c.name, code: c.code, teacher: person(c.teacherId), students: c.studentIds.map(person),
    assignments: tasksOf(c).map((t) => ({ ...info(t),
      submissions: Object.entries(t.submissions).map(([id, s]) => ({ ...person(id), ...s })) })) });
  const dropTask = (t) => {
    Object.keys(t.submissions).forEach((id) => store?.remove(`${t.id}-${id}`));
    delete tasks[t.id];
  };

  if (method === 'GET' && path === '/api/school') {
    if (type === 'school') user.code ||= newCode();
    const own = classOf(user.id);
    return { status: 200, data: {
      type,
      code: type === 'school' ? user.code : undefined,
      school: users[user.schoolId]?.displayName,
      teachers: Object.values(users).filter((u) => myTeacher(u.id)).map((u) => person(u.id)),
      classes: Object.values(classes).filter(manages).map(view),
      accounts: Object.values(users).filter(controls)
        .map((u) => ({ ...person(u.id), type: typeOf(u), disabled: Boolean(u.disabledBy) })),
      myClass: own && { name: own.name, teacher: users[own.teacherId].displayName,
        assignments: tasksOf(own).map((t) => ({ ...info(t), submission: t.submissions[user.id] })) }
    } };
  }
  if (method !== 'POST') return fail(404, 'Not found.');
  const code = text(body.code, 20).toUpperCase();
  const route = path.slice('/api/school/'.length);
  const room = own(classes, body.classId);

  if (route === 'classes') {
    const teacherId = type === 'teacher' ? user.id : body.teacherId;
    if (type !== 'teacher' && !myTeacher(teacherId)) return fail(403, 'Only teachers and school admins can create classes.');
    const name = text(body.name, 48);
    if (!name) return fail(400, 'Enter a class name.');
    if (Object.values(classes).filter((c) => c.teacherId === teacherId).length >= 50) return fail(409, 'Class limit reached.');
    const id = randomUUID();
    classes[id] = { id, name, teacherId, code: newCode(), studentIds: [] };
  } else if (route === 'join') {
    if (type === 'teacher') {
      const school = Object.values(users).find((u) => typeOf(u) === 'school' && u.code === code);
      if (!school) return fail(404, 'School code not found.');
      if (user.schoolId) return fail(409, 'You already belong to a school.');
      user.schoolId = school.id;
    } else if (type === 'personal') {
      const target = Object.values(classes).find((c) => c.code === code);
      if (!target) return fail(404, 'Class code not found.');
      const host = users[target.teacherId];
      if (user.managedBy && user.managedBy !== host.id && user.managedBy !== host.schoolId) return fail(403, 'This account can only join classes from its own school.');
      if (classOf(user.id)) return fail(409, 'You already belong to a class. Ask your teacher to release you.');
      target.studentIds.push(user.id);
    } else return fail(403, 'School accounts cannot join.');
  } else if (route === 'remove-teacher') {
    if (!myTeacher(body.userId)) return fail(403, 'Not allowed.');
    delete users[body.userId].schoolId;
    for (const c of Object.values(classes)) {
      if (c.teacherId === body.userId) c.studentIds = c.studentIds.filter((id) => users[id].managedBy !== user.id);
    }
  } else if (route === 'users') {
    // Admins create teachers; teachers and admins create students inside a class.
    const student = Boolean(body.classId);
    if (student ? !manages(room) : type !== 'school') return fail(403, 'Not allowed.');
    const rows = String(body.list || '').split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
      const [name, ...rest] = line.split(',');
      return { username: name.trim().toLowerCase(), displayName: text(rest.join(','), 32) };
    });
    if (!rows.length || rows.length > 500) return fail(400, 'Enter 1 to 500 accounts, one per line.');
    const taken = new Set(Object.values(users).map((u) => u.username));
    for (const row of rows) {
      if (!/^[a-z0-9_]{3,24}$/.test(row.username)) return fail(400, `Invalid username: ${row.username}`);
      if (taken.has(row.username)) return fail(409, `Username already taken: ${row.username}`);
      taken.add(row.username);
    }
    const teacher = student ? users[room.teacherId] : null;
    const managedBy = type === 'school' ? user.id : teacher.schoolId || teacher.id;
    const created = rows.map(({ username, displayName }) => {
      const account = { id: randomUUID(), username, displayName: displayName || username, type: student || body.kind === 'personal' ? 'personal' : 'teacher',
        managedBy, createdAt: Date.now(), ...(!student && body.kind !== 'personal' && { schoolId: user.id }) };
      const password = `rs${randomBytes(9).toString('base64url')}`;
      store.setPassword(account, password);
      users[account.id] = account;
      if (student) room.studentIds.push(account.id);
      return { username, password };
    });
    return { status: 200, data: { created } };
  } else if (route === 'code') {
    if (body.classId ? !manages(room) : type !== 'school') return fail(403, 'Not allowed.');
    const value = code || newCode();
    if (!/^[A-Z0-9]{6,20}$/.test(value)) return fail(400, 'Codes are 6 to 20 letters or numbers.');
    if (codeTaken(value)) return fail(409, 'That code is already in use.');
    (body.classId ? room : user).code = value;
  } else if (route === 'account') {
    const target = own(users, body.userId);
    if (!controls(target)) return fail(403, 'Not allowed.');
    if (body.action === 'enable' && type === 'teacher' && target.disabledBy !== user.id) return fail(403, 'Ask your school admin.');
    if (body.action === 'reset') {
      const password = String(body.password || '');
      if (password.length < 10 || password.length > 128) return fail(400, 'Password must be 10–128 characters long.');
      store.setPassword(target, password);
      store.signOut(target.id);
    } else if (body.action === 'disable') {
      target.disabledBy = user.id;
      store.signOut(target.id);
    } else if (body.action === 'enable') delete target.disabledBy;
    else return fail(400, 'Unknown action.');
  } else if (route === 'grade') {
    const task = own(tasks, body.assignmentId);
    const submission = task && own(task.submissions, body.studentId);
    if (!submission || !manages(classes[task.classId])) return fail(403, 'Not allowed.');
    const score = Number(body.score);
    if (text(body.score, 6) === '' || !(score >= 0 && score <= 100)) return fail(400, 'Enter a score from 0 to 100.');
    Object.assign(submission, { score, feedback: text(body.feedback, 1000) });
  } else if (route === 'submit') {
    const task = own(tasks, body.assignmentId);
    if (!task || classOf(user.id)?.id !== task.classId) return fail(403, 'Not allowed.');
    const result = store.submit(String(body.projectId), `${task.id}-${user.id}`);
    if (result.error) return fail(400, result.error);
    task.submissions[user.id] = { project: result.name, ...(result.kind && { kind: result.kind }), at: Date.now() };
  } else if (['release', 'classes/update', 'classes/delete', 'assignments'].includes(route)) {
    if (!manages(room)) return fail(403, 'Not allowed.');
    if (route === 'release') {
      room.studentIds = body.all ? [] : room.studentIds.filter((id) => id !== body.userId);
    } else if (route === 'classes/update') {
      room.name = text(body.name, 48) || room.name;
      if (myTeacher(body.teacherId)) room.teacherId = body.teacherId;
    } else if (route === 'classes/delete') {
      tasksOf(room).forEach(dropTask);
      delete classes[room.id];
    } else {
      const title = text(body.title, 80);
      if (!title) return fail(400, 'Enter an assignment title.');
      if (tasksOf(room).length >= 100) return fail(409, 'Assignment limit reached.');
      const id = randomUUID();
      tasks[id] = { id, classId: room.id, title, instructions: text(body.instructions, 2000),
        due: /^\d{4}-\d{2}-\d{2}$/.test(body.due) ? body.due : '', submissions: {} };
    }
  } else if (route === 'assignments/delete') {
    const task = own(tasks, body.id);
    if (!task || !manages(classes[task.classId])) return fail(403, 'Not allowed.');
    dropTask(task);
  } else return fail(404, 'Not found.');
  return ok;
}
