// npm run takeover -- b     Opens the standby copy of server b on this server. Stop this server first.
import { randomBytes, randomUUID, scryptSync } from 'node:crypto';
import { cpSync, existsSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
await import('dotenv/config').catch(() => {});

const from = process.argv[2], own = process.env.SERVER_NAME;
const data = resolve(process.env.DATA_DIR || join(import.meta.dirname, '..', 'data'));
const mirror = join(data, 'mirror', String(from));
const stop = (text) => { console.error(text); process.exit(1); };
if (!/^[a-z0-9]{1,10}$/.test(from || '') || !existsSync(join(mirror, 'users.json'))) stop('No copy of that server. Use: npm run takeover -- <name>');
if (await fetch(`http://localhost:${process.env.PORT || 4173}/api/health`).then((r) => r.ok, () => false)) stop('Stop this server first, then run the command again.');

const accountsFile = join(data, 'accounts.json');
const accounts = existsSync(accountsFile) ? JSON.parse(readFileSync(accountsFile, 'utf8')) : { users: {}, sessions: {} };
const theirs = new Map(JSON.parse(readFileSync(join(mirror, 'users.json'), 'utf8')).map((u) => [u.id, u]));
const passwords = [];
const local = (id) => {
  const user = theirs.get(id) || { username: `user_${String(id).slice(0, 8)}` };
  // Someone from this server who was visiting gets their own account back.
  const [name, home] = user.username.split('.');
  const username = home === own ? name : home ? user.username : `${name}.${from}`;
  let mine = Object.values(accounts.users).find((u) => u.username === username);
  if (!mine) {
    mine = { id: randomUUID(), username, from: home || from, displayName: user.displayName || name, type: 'personal', createdAt: Date.now() };
    accounts.users[mine.id] = mine;
  }
  if (mine.from && !mine.passwordHash) {
    const password = randomBytes(9).toString('base64url');
    mine.salt = randomBytes(16).toString('hex');
    mine.passwordHash = scryptSync(password, mine.salt, 64).toString('hex');
    passwords.push(`${username}  ${password}`);
  }
  return mine.id;
};

let moved = 0;
for (const id of readdirSync(mirror)) {
  const meta = join(mirror, id, 'project.json');
  const target = join(data, 'projects', id);
  if (!existsSync(meta) || existsSync(target)) continue;
  const project = JSON.parse(readFileSync(meta, 'utf8'));
  project.ownerId = local(project.ownerId);
  project.memberRoles = Object.fromEntries(project.memberIds.map((m) => [local(m), project.memberRoles[m] || 'editor']));
  project.memberIds = Object.keys(project.memberRoles);
  Object.assign(project, { invitations: [], inviteHash: null });
  cpSync(join(mirror, id), target, { recursive: true });
  writeFileSync(join(target, 'project.json'), JSON.stringify(project));
  moved++;
}
writeFileSync(`${accountsFile}.part`, JSON.stringify(accounts), { mode: 0o600 });
renameSync(`${accountsFile}.part`, accountsFile);
console.log(`${moved} project(s) moved. Temporary passwords (shown once):\n${passwords.join('\n') || 'none needed'}`);
