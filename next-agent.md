# Handoff for the next agent

## Current implementation

- Node.js + Vite, official Scratch GUI and VM, with English UI.
- The project editor mounts the official Scratch GUI as the main workspace, including its native stage, sprite list, code/costume/sound tabs, toolbox, and run controls. Only collaboration controls and chat are custom; do not reintroduce a substitute stage or visible Blockly mock editor.
- Separate accounts (scrypt password hashes and HttpOnly session cookies), project membership/invites, and access checks on APIs and WebSocket connections.
- Accounts, membership/invites, chat, and peer-to-peer voice signaling are implemented.
- The dashboard lists multiple workspaces and an invitation inbox. Invitations are addressed to registered usernames, can grant editor/viewer roles, and are accepted/declined by the invitee. Owners can change member roles and remove members.
- Owner/editor/viewer permissions are enforced in project mutation HTTP routes and workspace-edit/lock WebSocket handlers. Viewer Blockly workspace is read-only; chat and project download remain available.
- Imported `.sb3` archives are retained as the baseline/media source in `DATA_DIR`; upload validation bounds archive size, expanded size, file count, and paths. Full `.sb3` import/export remains supported.
- Workspace block operations (create/delete/change/move, variables, and block comments) are sent over WebSocket and applied in sequence order. Drag positions stream live and a server-side target/stack lock prevents simultaneous drags of the same stack.
- Project `project.json` checkpoints are saved separately about every five seconds. Accepted operations are buffered to a separate JSONL journal and flushed every five seconds; checkpoints prune only journal operations they include. Both checkpoint and journal recover on server restart.
- Pterodactyl Node.js egg and Cloudflare Tunnel setup are documented in [`deploy.md`](./deploy.md); the existing generic Node.js egg is sufficient.

## Important product limitations

Collaboration covers workspace block operations, not the whole Scratch editor state. Different blocks can be edited simultaneously and their operations are ordered by the server, but there is no OT/CRDT merge for same-block/field edits; those races can be order-dependent. Edits for non-selected sprites update their VM block data without forcing a target switch. Sprite add/delete/reorder is not synchronized live; adding or deleting sprites is rejected by draft validation. Costume, sound, stage, and project-setting changes are not live operations and may be overwritten by another draft checkpoint. Rejected edits pause autosave and require downloading the local project before reloading. TURN is also not configured; voice may fail on restrictive networks.

The official GUI package is AGPL-3.0-only. The installed dependency tree has unresolved npm audit findings including a critical `hull.js` advisory; resolve and retest this before claiming the deployment is hardened.

## Verification completed

- Confirm Node 22.12+ builds and runs the official GUI bundle; Node 18 is unsupported by the installed GUI dependency tree.
- Verify the GUI's end-to-end remote Blockly event application in two real browser sessions, especially edits applied to non-selected targets and reconnect during drag.
- Headless Scratch Blocks round-trips passed for generated `.sb3` files, block stacks, and inline numeric/text shadow inputs.
- Two-client API/WebSocket integration passed for multiple workspaces, username inbox invitations, role management and access revocation, viewer write denial, live chat, sequenced disjoint edits, `.sb3` upload/download, same-stack lock denial, drag relay, five-second journal flush, checkpointing, and recovery after restart.
- Production build and JavaScript syntax checks pass. The build still reports upstream `eval` and large-chunk warnings from the official Scratch GUI dependency.
- The visible editor layout was changed to give the official Scratch GUI the primary canvas; a real-browser visual check is still outstanding.

## Useful follow-up work

1. Add automated tests to the repository for the manual auth, lock, malformed ZIP, `.sb3` round-trip, and reconnect scenarios.
2. Test the full browser drag-lock behavior with two real browser clients (especially disconnect during drag and simultaneous lock attempts).
3. Implement OT/CRDT or explicit conflict handling for simultaneous edits to the same blocks and fields.
4. Add live operations and persistence for costumes, sounds, stage/project settings, and other non-workspace Scratch changes.
5. Resolve all audit advisories in the official GUI dependency tree without breaking Scratch compatibility.
6. Configure a separately hosted TURN service for voice reliability on restrictive networks.

Keep persistent backups of `DATA_DIR`. Do not remove the membership checks on the HTTP routes or WebSocket upgrade.
