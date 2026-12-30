# Notes for whoever works on this next

## Map

| Where | What |
|---|---|
| `server.js` | Puts the parts together: HTTP, live connections, start and stop |
| `server/storage.js` | Files on disk: journal, versions, assets, moving version 1 data |
| `server/projects.js` | Rooms in memory: loading, recording edits, saving, replacing, restoring |
| `server/saving.js` | When a project becomes a new version |
| `server/live.js` | WebSocket: members, chat, voice signals, passing edits on |
| `server/scratch-rooms.js`, `server/arduino-rooms.js` | Checks for the messages of each kind of workspace |
| `server/project-api.js`, `accounts.js`, `school-routes.js`, `arduino-routes.js` | HTTP routes |
| `server/arduino-compiler.js` | Queue, sandbox and results of `arduino-cli` |
| `server/arduino-packages.js`, `library-reader.js` | Library search and installation; turning C++ headers into blocks |
| `shared/` | Used by server and browser: boards, the rules for Scratch edits |
| `src/scratch/` | The TurboWarp frame, live edits, sprites, variables |
| `src/arduino/` | Block definitions, C++ generator, sync, simulator, upload |
| `tw/` | A build of the TurboWarp editor. Not changed by hand |

## Rules that keep it working

- **Block ids must be the same for everyone.** `vm.toJSON()` shortens ids unless `allowOptimization: false` is passed, and saved projects leave out the ids of default values. Always use `readProject()` and `readSprite()` from `src/scratch/project.js`.
- **Sprite changes** carry only the fields that changed (`src/scratch/target-sync.js`). What someone changed and has not sent yet is kept when another change arrives, because it gets a later number. Costumes and sounds are sent with the list they were based on, and the server puts both lists together (`mergeLists`). Everyone knows a sprite by the name in the last numbered change, not by the name on the screen.
- **`shared/scratch-model.js` must never depend on time, chance or the order of keys.** Server and browsers run it separately and have to get the same result. An edit that no longer fits does nothing.
- An edit is confirmed only after it is in the journal. A version counts only once `project.json` lists it.
- Arduino blocks are merged by Blockly in the browser, so for those the server asks a browser for the finished program (`project:save-please`).
- Default values in Arduino blocks have a different id in every browser. `src/arduino/sync.js` addresses them by parent and input.
- Scratch's comment events do not survive `toJson()` and `fromJson()`. `applyEdit()` in `src/scratch/session.js` fills in what is missing.
- Everything a user sends to the compiler goes through `server/sketch-check.js`. The compiler runs in `bwrap` with the data folder hidden.

## Known limits

- The order of sprites in the list and in front of each other is not shared live.
- Variables shown on the stage appear for others after they open the project again.
- Voice has no TURN server.
- The simulator behaves like an Uno. Other boards can only be compiled and uploaded.

## After changing something

Run `npm test`. For live editing, also open one project in two browsers, edit the same stack in both, and check that both show the same result. After changing `shared/boards.js` or a block, compile every block: `test/samples.js` makes a program for each of them.

`node scripts/update-boards.mjs <folder>` rebuilds the list of boards from clones of the Arduino cores.
