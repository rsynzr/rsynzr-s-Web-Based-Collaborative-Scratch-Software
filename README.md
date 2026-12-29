# rsynzr's Scratch Collab

See the [user and administrator guide](./docs/GUIDE.md) for schools, classes, assignments and accounts.

A self-hosted Scratch editor using the open-source [TurboWarp](https://turbowarp.org/) editor. The application UI is in English. Each collaborator has an individual account; the project owner can invite other accounts to a room.

## Features

- Individual username/password accounts, project membership checks, and seven-day owner-created invitations.
- A multi-workspace dashboard lists projects shared with your account and an invitation inbox accepts or declines username-based invitations.
- Owners can invite accounts as editors or viewers, change a member's role, and remove access. Editors can modify and import projects; viewers can run/read projects and chat but cannot edit or import.
- The project editor is the TurboWarp editor, with its native stage, sprite list, code/costume/sound tabs, toolbox, and run controls. Collaboration controls and chat sit outside the editor; there is no replacement stage or hand-built Scratch-like block toolbox in the visible editor.
- Account-based project rooms, invitations, presence, chat, and WebRTC voice chat.
- Scratch project drafts autosave to the server about every five seconds. **Download .sb3** saves a local copy; **Upload .sb3** imports/replaces the shared project. Uploads are limited to 25 MB compressed, 100 MB expanded, and 2,000 files.
- Workspace block operations (create, delete, change, move, variables, and block comments) are sent to collaborators live and applied in server sequence order. Dragging streams positions and holds a per-target stack lock until release; drag movement updates are coalesced so only the final position needs to enter the durable edit journal.
- Autosave checkpoints the Scratch `project.json` draft about every five seconds. Accepted operations are journaled separately and flushed to disk every five seconds; checkpoints retain later journal entries. The original `.sb3` archive remains the media/baseline source, while import and export use full `.sb3` files.
- GitHub Actions validates the build and JavaScript syntax on Node.js 22 and 24.
- WebRTC peer-to-peer voice chat. Microphone access requires HTTPS; some networks need a separately hosted TURN relay.

## Run locally

```bash
npm install
npm run dev
```

Use Node.js 22.12 or newer (up to Node 24). Open the address printed by the server (default `http://localhost:4173`) and create an account. Use **Invite** to copy a room link for another account.

For production:

```bash
npm run build
npm start
```

Copy [.env.example](./.env.example) to `.env` and set `PORT`, `DATA_DIR`, and secure-cookie/proxy options for your environment. Pterodactyl and Cloudflare Tunnel instructions are in [deploy.md](./deploy.md).

## Storage and project compatibility

- `DATA_DIR` contains account hashes/sessions, room metadata, the separate `*.draft.json` project checkpoints, `*.draft-events.jsonl` operation journals, chat history, and the original uploaded `.sb3` archive. Back up this directory and restrict filesystem access.
- The `.sb3` upload limit is 25 MB compressed; draft checkpoints and event journals have separate size limits.
- Collaboration uses the TurboWarp editor. The editor served from `tw/` is TurboWarp.
- Live operation sync does not use OT/CRDT. Concurrent edits to the same block or field can be order-dependent. Edits to non-selected sprites are applied directly to their VM block data, so they do not wait for the collaborator to select that sprite. Adding, deleting, or reordering sprites is not synchronized as a live operation; adding or deleting sprites is rejected by draft validation. Costume, sound, stage, and project-setting changes are not live operations and may be overwritten by a later draft checkpoint.
- Block edits from different collaborators are accepted independently and serialized by the server. Separate blocks can be edited at the same time; a lock blocks edits to its stack while leaving unrelated blocks editable. Operations on the same block/field outside that lock remain last-writer/order-dependent rather than CRDT-merged.
- If an edit is rejected (for example, because a drag lock expired or the journal reached its limit), autosave pauses and the local project remains available to download for recovery; reload only after saving a local copy.
- The GUI package is licensed under AGPL-3.0-only. Review its license and source-distribution obligations before deployment.
- The official Scratch GUI dependency tree currently reports unresolved npm audit advisories, including a critical `hull.js` code-injection advisory. Do not treat this dependency set as fully hardened until upstream fixes are available and verified.
- Voice signaling uses the room WebSocket, but audio is peer-to-peer and does not pass through Cloudflare Tunnel. Cloudflare Tunnel is not a TURN relay. Restrictive networks may require an independently configured TURN service.

## License

Copyright (C) 2026 the project contributors.

This program is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License, version 3, as published by the Free Software Foundation. It is distributed WITHOUT ANY WARRANTY. See [LICENSE](LICENSE).

The editor is based on [TurboWarp](https://github.com/TurboWarp), which is GPL-3.0. TurboWarp and Scratch are not affiliated with this project.

## Testing collaboration after a change

1. Open the same project in two browsers.
2. User A stays on the Costumes or Sounds tab.
3. User B edits blocks, adds and deletes costumes, and switches costumes on the same sprite.
4. User A should keep the same costume selected, see no error, and see B's blocks on returning to Code.

## Accounts, schools and classes

- **Personal**: the default. Joins one class with a class code and then counts as a student. Only the teacher or school administrator can release them.
- **Teacher**: creates any number of classes and can join one school with its invite code.
- **School administrator**: sees its teachers, their classes and students, and can release students or remove teachers.

Open `/school.html` after logging in. School accounts are not verified yet; anyone can register one. Run tests with `node --test school-api.test.js`.
