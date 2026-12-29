# rsynzr's Scratch Collab: User and Administrator Guide

A self-hosted, Scratch-compatible block editor with live collaboration, classes and assignments. It is independent and not affiliated with the Scratch Foundation.

## 1. Installation

Requires Node.js 22.12 or newer (below 25).

```bash
cp .env.example .env
npm install
npm start
```

| Variable | Purpose |
|---|---|
| `PORT` | Port to listen on (default 4173). |
| `DATA_DIR` | Where accounts, projects and submissions are stored. |
| `COOKIE_SECURE` | `true` when served over HTTPS. |
| `TRUST_CF_HEADERS` | `true` only if the server is reachable through Cloudflare alone. |
| `SCHOOL_SIGNUP_CODE` | Optional. If set, registering a school administrator requires it. |

See [deploy.md](../deploy.md) for Pterodactyl and Cloudflare Tunnel. Back up all of `DATA_DIR` before upgrading.

## 2. Account types

| Type | Created by | Can do |
|---|---|---|
| Personal or student | Self-registration, teacher or school admin | Workspaces, collaboration, join a class, submit work |
| Teacher | Self-registration or school admin | Classes, students, assignments, grading |
| School administrator | Self-registration | Everything within their own school |

Anyone can still register a personal account without belonging to a school. Each school only sees its own teachers and classes. Usernames are unique across the whole server, so a prefix such as `north_amy` helps.

## 3. School administrators

Open **Classes & assignments**.

- **Teacher invite code:** give it to teachers who registered themselves. Change it at any time with a random or custom code (6–20 letters or numbers).
- **Create teacher or personal accounts:** see section 5.
- **Classes:** create, rename, reassign to another teacher, or delete.
- **Accounts:** reset passwords and disable or enable accounts created by your school. Self-registered accounts can only be removed from your school or classes.

## 4. Teachers

- Join a school with its code (optional; teachers can work independently).
- Create as many classes as needed (up to 50). Share the class code, or create student accounts directly.
- Release one student, or everyone when a class graduates.
- Give assignments with instructions and an optional due date.
- Download submitted `.sb3` files, then give a score from 0 to 100 and feedback.
- Reset or disable student accounts in your classes that you or your school created.

## 5. Bulk account creation

Enter one account per line, up to 500 at a time:

```
north_amy, Amy Wong
north_ben, Ben Ortiz
```

Usernames are 3–24 letters, numbers or underscores (saved in lowercase). If any line is invalid or taken, nothing is created. Passwords are generated and **shown once**: copy them or download the CSV, store it safely, and ask users to change their password under **Change my password**.

## 6. Students

1. Sign in, open **Classes & assignments** and enter the class code if you are not already in a class. A student belongs to one class at a time.
2. Create a workspace and open it once so it saves.
3. Choose the workspace under the assignment and press **Submit**. A copy is taken at that moment, so wait a few seconds after your last edit. Submitting again replaces it and clears the grade.

## 7. Collaboration

Invite others to a workspace as editor or viewer. Block edits appear live, with chat and voice. Voice needs HTTPS and may fail on restrictive networks because no TURN relay is configured.

## 8. Security and limitations

- Passwords are stored as scrypt hashes; login attempts are rate limited.
- Projects using custom extensions from outside `extensions.turbowarp.org` are refused.
- The editor page needs `unsafe-eval`, which TurboWarp requires.
- There is no permanent account deletion and no email password recovery.
- Simultaneous edits to the same block are not merged.
- The license terms of the bundled components apply; see `LICENSE`.
