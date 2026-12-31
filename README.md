# rsynzr's Scratch Collab

Build Scratch games and Arduino gadgets with blocks, together and live. You run it on your own server.

- **Scratch workspaces** use the full [TurboWarp](https://turbowarp.org/) editor. Blocks, sprites, costumes, sounds, variables and comments reach everyone at once.
- **Arduino workspaces** have their own block editor with about 160 blocks. The blocks become C++, the server compiles it, and the browser sends it to the board over USB. There is a simulator for people without a board.
- **About 850 boards**, taken from the official Arduino cores: Uno, Nano, Mega, Leonardo, Uno R4, every ESP32 and ESP8266, Raspberry Pi Pico, STM32 and more.
- **Any Arduino library.** Search the official list from the editor and the server installs it. A .zip file or a GitHub link works too. Its functions appear as blocks.
- **Version history.** Every edit is stored at once. You can name a moment and go back to it.
- **People.** Invitations, viewers and editors, chat, voice, cursors, and classes with assignments.

The [guide](docs/GUIDE.md) explains how to use it. [deploy.md](docs/deploy.md) explains how to put it on a server.

## Run it

You need Node.js 22.12 or newer, below 25.

```bash
cp .env.example .env
npm install
npm start
```

Open `http://localhost:4173` and make an account. The first account looks after the server: it can install boards.

To compile Arduino programs, press **Check** in an Arduino workspace as that first user, or run:

```bash
npm run arduino:setup
```

This downloads `arduino-cli`, the boards and the libraries into `DATA_DIR/arduino`. It needs about 8 GB for Uno, ESP8266 and ESP32 together. `npm run arduino:setup -- --boards=avr` needs less than 1 GB.

For development, `npm run dev` reloads the pages when you change them.

## How projects are saved

Each project has one folder in `DATA_DIR/projects`:

| File | What it is |
|---|---|
| `project.json` | Name, members and settings, and the list of versions |
| `journal.jsonl` | Edits since the last version, one on each line |
| `versions/` | The whole project at earlier moments, compressed |
| `assets/` | Costumes and sounds, each stored once |
| `chat.json`, `sketch.ino` | The last messages, and the C++ of an Arduino project |

An edit is confirmed to the browser once it is in the journal. After a pause the server turns the journal into a new version. Versions close to now are kept every few minutes, older ones every few hours or once a day, and named ones stay. A crash at any moment leaves the project as it was at the last confirmed edit.

Projects from version 1 are moved to this layout at the first start. The old files stay in `DATA_DIR/old-format`; delete that folder when everything looks right.

## How live editing works

The server numbers every edit. Everyone applies the edits in that order with the same rules (`shared/scratch-model.js` for Scratch, Blockly itself for Arduino), so everyone ends up with the same project. What you do yourself is visible at once. When two people change the same blocks in the same moment, the edit with the higher number wins and both screens show the same result.

## Tests

```bash
npm test
```

The tests start the real server on a temporary folder. The tests that compile and simulate Arduino programs run when `ARDUINO_CLI` points to a working `arduino-cli`.

## License

Copyright (C) 2026 the project contributors.

This program is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License, version 3, as published by the Free Software Foundation. It is distributed WITHOUT ANY WARRANTY. See [LICENSE](LICENSE).

The Scratch editor is [TurboWarp](https://github.com/TurboWarp) (GPL-3.0). The Arduino editor uses [Blockly](https://github.com/google/blockly) (Apache-2.0), [avr8js](https://github.com/wokwi/avr8js) (MIT) and [esptool-js](https://github.com/espressif/esptool-js) (Apache-2.0). This project is not affiliated with TurboWarp, the Scratch Foundation or Arduino.
