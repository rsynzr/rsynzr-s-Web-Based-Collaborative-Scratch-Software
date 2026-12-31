# More than one server

Each pair of servers has one **mode**, written at the end of a `PEERS` entry. Both sides need the same mode and secret.

| Mode | Visit the other server | Move a workspace | Sync data | Automatic failover |
|---|---|---|---|---|
| `collab` (default) | yes | no | no | no |
| `migrate` | yes | yes | moved workspaces, libraries and boards | no |
| `mirror` | not needed (same data) | not needed | everything, merged | yes |

Create a secret with `npm run secret`. The two clocks must agree to within 1 minute.

## collab

```
# server a                                   # server b
SERVER_NAME=a                                SERVER_NAME=b
PEERS=b|http://IP-B:4173|SECRET|collab       PEERS=a|http://IP-A:4173|SECRET|collab
```

The account menu shows **Go to server b**. There you are `name.a`.

## migrate

As above with `|migrate`. The owner sees **Move to server b** in the workspace menu.

- Version history, costumes, sounds, chat, project libraries and members move too.
- Members become `name.a` and keep their passwords, so they can log in even if the old server is off.
- The old copy is not deleted, only moved to `DATA_DIR/moved/`.
- Unanswered invitations, classes and assignments do not move.

## mirror (main server and backup)

```
# server a (utama)                           # server b (backup)
SERVER_NAME=a                                SERVER_NAME=b
SERVER_PRIORITY=1                            SERVER_PRIORITY=2
PUBLIC_URL=https://a.example.com             PUBLIC_URL=https://b.example.com
PEERS=b|http://IP-B:4173|SECRET|mirror       PEERS=a|http://IP-A:4173|SECRET|mirror
```

Both servers may already hold different data; it is merged.

1. Only one server **leads** (takes logins and changes). Every 2 seconds the other downloads its data, and the leader fetches anything only the other has.
2. If the leader is silent for about 6 seconds, the best-priority backup takes over. Open tabs move by themselves.
3. When the main server returns, it copies the newest data first, then leads again.

`/api/cluster/leader` answers 200 on the leader and 503 on a standby.

### Merge rules

- **Sync never deletes files.** Each server downloads what it lacks.
- **Same item changed on both:** the leader's version wins and the other file is kept in `DATA_DIR/conflicts/`. Projects are not merged block by block. The folder is not cleaned automatically.
- **Same username on both:** the incoming one becomes `ana.b`, with the same password and no admin rights.
- **Deliberately deleted workspaces, classes or assignments** do not come back. Workspace files stay on a server that already copied them. The record is in `DATA_DIR/merge.json`.

## Arduino boards and libraries (`mirror` and `migrate`)

About every minute, each server installs packages its peer has and it lacks (`SYNC_INSTALLED_MS`).

- Run `npm run arduino:setup` once on each server.
- Only missing items are downloaded; different versions are left alone.
- Downloads come from official Arduino sources, so internet is needed. Unlisted libraries are skipped.
- A library uninstalled on one server comes back while the other still has it.

### One address for both (recommended)

Without this, people who have **never** logged in cannot use the main address while the main server is down. With Caddy on a third machine:

```
studio.example.com {
  reverse_proxy IP-A:4173 IP-B:4173 {
    health_uri /api/cluster/leader
    health_interval 2s
  }
}
```

Then set `PUBLIC_URL=https://studio.example.com` on both.

### Limits

- The last few seconds of changes before a crash may not be copied. They are fetched when the server returns, with clashes kept in `conflicts/`.
- **Two servers, no witness:** if only the link between them fails, both may lead. After reconnecting, new items merge and one version of each clashing file wins.
- A freshly started backup will not take over if its copy is over 10 minutes old (`MIRROR_MAX_STALE_MS`).
- **MQTT dashboard boards do not move**, because the server address is inside the uploaded program.
- Automatic failover when opening a new page (service worker) needs HTTPS or `localhost`.
- Password hashes and sessions are copied to the mirror (encrypted in transit). Only mirror to servers you own.

### Moving a whole server

Add the new server as a mirror with `SERVER_PRIORITY=2`, wait for the copy, stop the old one, then set the new priority to `1`.
