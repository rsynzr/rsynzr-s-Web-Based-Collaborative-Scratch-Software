# Deploy to Pterodactyl with Cloudflare Tunnel

The app runs on the generic Node.js egg available in Pterodactyl; a custom egg is not required. Use Node.js 22.12 or newer (up to Node 24). Node 22 is recommended.

## 1. Configure the Pterodactyl server

1. Create a server using a Node.js egg and a Node 22.12+ image.
2. Allocate a TCP port. Set the server's `PORT` environment variable to that allocation; the app binds to `0.0.0.0`. The local default is `4173`.
3. Upload the project files, including `package.json` and `package-lock.json`. Do not upload `node_modules/`.
4. Set the startup command to `npm start`. The egg can install dependencies with `npm install`; the `postinstall` script builds the frontend.
5. Copy [.env.example](./.env.example) to `.env`. For a public HTTPS hostname, set `COOKIE_SECURE=true`. Set `TRUST_CF_HEADERS=true` only when direct access to the app port is blocked and requests can only come through Cloudflare.
6. Start the server and verify `https://your-host/api/health` returns `{"ok":true}`.

The app creates `DATA_DIR` automatically (default `./data`). The directory holds user/session data, room metadata, project drafts (`*.draft.json`), edit journals (`*.draft-events.jsonl`), chat history, and uploaded `.sb3` baseline archives. Mount it on persistent storage, back it up, and restrict access. A reinstall that removes server files will also remove data unless it is on a persistent mount.

If the egg does not run install scripts, run `npm install` in the server console once. Run `npm run build` after source changes and restart the server.

## 2. Configure Cloudflare Tunnel

Run `cloudflared` on a host that can reach the Pterodactyl allocation. Example ingress:

```yaml
tunnel: <TUNNEL-UUID>
credentials-file: /etc/cloudflared/<TUNNEL-UUID>.json

ingress:
  - hostname: studio.example.com
    service: http://127.0.0.1:<ALLOCATED-PORT>
  - service: http_status:404
```

Replace placeholders and keep Cloudflare credentials out of the repository. If `cloudflared` runs in a different container or host, `127.0.0.1` refers to that container/host; use a reachable Pterodactyl node address instead. Restrict the app port so only the trusted proxy/tunnel can reach it, especially when `TRUST_CF_HEADERS=true`.

Route the hostname to the tunnel and start it:

```bash
cloudflared tunnel route dns <TUNNEL-NAME> studio.example.com
cloudflared tunnel run <TUNNEL-NAME>
```

Cloudflare Tunnel supports the app's WebSocket connection over `wss` on the same HTTPS hostname. The browser needs HTTPS for microphone access. Do not expose the app directly to the public Internet if you rely on Cloudflare forwarded-IP headers.

## 3. Collaboration and `.sb3` data

- Users can create multiple workspaces from the dashboard. Each account sees its workspaces and its pending invitation inbox.
- The project owner invites registered accounts by username as an editor or viewer. Editors can edit/import; viewers can access the project, chat, and download but cannot edit/import. Owners can change roles or remove members from the **Access** dialog. The existing seven-day invite-link flow remains available and grants editor access.
- Workspace block operations sync live to room members; accepted operations are appended to a separate journal and flushed every five seconds. The Scratch `project.json` draft is checkpointed about every five seconds, retaining journal entries newer than the checkpoint. The uploaded `.sb3` is the baseline/media source; full `.sb3` import/export remains available to project members. Archive limits are 25 MB compressed, 100 MB expanded, and 2,000 files.
- **Download .sb3** creates a local copy from the current editor state; **Upload .sb3** imports/replaces the shared project. Back up or download a copy before importing a replacement.
- The official GUI is licensed under AGPL-3.0-only. Review the license and source-distribution obligations before deploying a modified network service.
- The official GUI dependency tree has unresolved npm audit findings, including a critical `hull.js` code-injection advisory. This app must not be described as fully hardened until that dependency risk is resolved and verified.
- Drag positions stream live, with a server-side lock per target/stack preventing another collaborator from dragging the same stack. Workspace operations are sequenced and edits to non-selected sprites are applied directly to their VM block data. Same-block/field concurrency is not merged with OT/CRDT and can be order-dependent. Sprite add/delete/reorder is not synchronized live; adding or deleting sprites is rejected by draft validation. Costume, sound, stage, and other non-workspace changes are not live operations and can be overwritten by another draft checkpoint.
- Disjoint block edits can be made concurrently and are serialized by server sequence. This is operation-based sync, not conflict-free merge; edits to the same block/field remain order-dependent. The editor uses official Scratch GUI/VM rather than TurboWarp because the current collaboration transport is coupled to Scratch Blockly and VM APIs.
- If a workspace edit is rejected (for example, due to an expired drag lock or a full journal), autosave pauses and the local project must be downloaded for recovery before reloading.
- Voice signaling uses WebSocket, but audio flows directly between browsers using WebRTC. The app uses a public STUN server; networks with restrictive NAT/firewalls may need a separately operated TURN relay. Cloudflare Tunnel is not a TURN relay.

## Upgrade

1. Back up `DATA_DIR`.
2. Update the source.
3. Run `npm install` (or `npm run build` if dependencies did not change).
4. Restart the Pterodactyl server and verify `/api/health`.
