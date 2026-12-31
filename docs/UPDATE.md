# Updating without losing data

## You MUST keep

| File or folder | Contents |
|---|---|
| `data/` (or `DATA_DIR`) | Accounts, projects, submissions and the Arduino compiler (`data/arduino/`) |
| `.env` | Server settings (port, `DATA_DIR`, school code and so on) |
| `ARDUINO_DIR` folder | Only if you set it in `.env` |

If you changed code yourself, keep those files and merge them by hand. Do not copy `node_modules/`, `dist/` or other code folders.

## Steps
1. Stop the server (Ctrl+C, or `sudo systemctl stop collab`).
2. **Back up** `data/` and `.env`. `data/arduino/` can be skipped; it can be downloaded again.
3. Extract the new zip into a **new folder**. Keep the old one for now.
4. Copy `data/` and `.env` into the new folder.
5. There, run `npm install` (Node 22.12 to 24), then `npm start` (or `npm run dev`).
6. Check login, old projects and Arduino compiling. If the compiler or a library is missing, run `npm run arduino:setup`.
7. Allow ports 4173 and **1883** (new, for the dashboard) in the firewall. If Mosquitto uses 1883, stop it first.

With systemd, point the service at the new folder.

## Making the next update easier
Move `data/` outside the project and give its full path in `.env`:

```
DATA_DIR=C:/collab-data
# Linux: DATA_DIR=/srv/collab-data
```

Run `npm run arduino:setup` once afterwards. Later updates only need `.env` copied. With git, `data/` and `.env` are in `.gitignore`, so `git pull` leaves them.

## Going back
Use the old folder **and the backup from step 2**. Old versions do not know the dashboard blocks, so projects using them may not open.

## Dashboard note
Remove any `dashboard online` block from an earlier trial, click **Deploy link** again and upload to the board again.
