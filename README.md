# Hardwood League

A basketball game that runs in the browser. It's a plain static site (HTML, CSS and JavaScript files) with no build step. Nothing needs installing to play it; Node is only needed for the optional tests.

Modes: Quick Play, Franchise (seasons, playoffs, All-Star weekend, draft and free agency, career records), 3v3 park (day, sunset or night; winner's or loser's ball), a roster and logo editor, a trophy case, and Online play. There is a tutorial on the Controls page, instant replay in the pause menu, highlights after each game (saveable as a video clip), a shot chart on the final screen, and on-screen touch controls on phones and tablets.

Coins & challenges: every game against the CPU earns coins, with more for wins, daily challenges (including a 1v1 to 11 with a random player against another random player), a weekly scenario game and an 8-squad 3v3 tournament. Coins buy ball designs, arena floors and shot trails. Difficulty can be set to Adaptive, which gets tougher while you lead and easier while you trail. The Controls page has a colorblind-friendly mode and lets you change player 1's keys.

## Run it locally

You only need a browser. A local web server is recommended so the page behaves the way it does when hosted.

### Option 1: local server (recommended)

From the project folder:

```sh
cd ~/Hardwood-League
python3 -m http.server 8000
```

Then open <http://localhost:8000> in your browser. Press `Ctrl+C` in the terminal to stop the server.

Python 3 ships with macOS. If you have Node and have run `npm install` (see below), `npm start` serves the site at the same address.

### Option 2: open the file directly

Double-click `index.html`, or run:

```sh
open index.html
```

Everything except a couple of hosted-only features works this way (see below).

## Testing changes

1. Edit the files in `js/`, `css/` or `index.html`.
2. Reload the page in the browser (`Cmd+R`, or `Cmd+Shift+R` to skip the cache).

Nothing is deployed until you push, so you can test as much as you like locally.

### Automated tests

The `tests/` folder has checks that run the real game in headless Chrome: every screen opens, CPU games finish with sensible scores, and specific rules work (3-second calls, fouled misses, winner's ball, replay, save files, touch controls, the tutorial and more). They need Node 18+ and Google Chrome installed.

```sh
npm install          # once: downloads the test tools into node_modules/
npm test             # run everything (about 30 seconds)
npm test -- replay   # run only tests whose name contains "replay"
```

If Chrome lives somewhere unusual, point the tests at it with `CHROME_PATH=/path/to/chrome npm test`. `npm run format` re-formats the JavaScript with Prettier.

### Franchise save files

The Franchise page has **Download save** and **Load save…** buttons at the bottom. The file holds everything the game keeps in the browser (franchise, rosters, settings and trophies), so you can back it up or move it to another computer or address. Loading a save replaces what is there.

### Before you commit: restamp

`index.html` links each file with a version stamp, like `js/engine.js?v=3f9a1c2e`. The stamp is a hash of the file, so when a file changes its URL changes and players' browsers download the new copy instead of mixing cached old files with new ones. After editing anything in `js/` or `css/`, run:

```sh
node tools/stamp.mjs
```

To have git do this for you on every commit, turn on the included hook once:

```sh
git config core.hooksPath .githooks
```

When you run through the local server, the "A new version of Hardwood League is out" banner checks `index.html` on the server every 60 seconds, so restamping while the page is open makes that banner appear. That is expected; click "Update now" or reload.

## What needs the internet

- **Fonts** (Oswald and Inter) load from Google Fonts. Offline, the page falls back to system fonts.
- **Online play** loads PeerJS from jsDelivr and connects through the public PeerJS server. Players connect to each other directly over WebRTC.
  - The public lobby and private party codes are shared with anyone running the same version of the site, including your local copy. Testing Online locally can match you with real players.
  - To test a match by yourself, open the site in two browser windows (or two browsers) and queue in both.

## Differences between local and hosted

| Feature | Local server | Opened as a file |
| --- | --- | --- |
| Game, Franchise, editor, trophies | Yes | Yes |
| Saved progress | Yes, per address | Yes, kept separate from the server copy |
| Online play | Yes | Yes |
| "Copy invite link" for parties | Copies a `localhost` link (only works on your machine) | Copies the 5-letter code instead |
| New-version banner | Yes | Off |

Saves live in the browser's `localStorage`, keyed by the page's address. Progress made at `localhost:8000` will not show up on the hosted site, or in the file version, and the other way round. Clearing site data for that address resets it.

## Project layout

```
index.html            page markup; loads the CSS and scripts below
css/style.css         all styles
js/party.js           online networking: PeerJS lobby and private parties
js/update-check.js    the "new version is out" banner
js/util.js            small helpers ($, clamp, storage, toast)
js/league.js          teams, players, ratings
js/sim.js             simulated games (no graphics)
js/court.js           2D court drawing
js/engine.js          the playable game: physics, AI, rules
js/feel.js            game feel: screen shake, zoom, controller rumble, posterizers
js/input.js           keyboard, gamepad, and the touch hook for player 1
js/loop.js            frame loop and 2D rendering
js/render3d.js        3D broadcast camera renderer
js/park.js            3v3 blacktop mode
js/boxscore.js        box scores and the play-by-play sim screen
js/quick.js           Quick Play setup screen
js/franchise.js       seasons, offseason, draft, trades
js/allstar.js         All-Star weekend: dunk and 3-point contests
js/online.js          online matchmaking and match sync
js/rosters.js         roster and logo editor
js/achievements.js    trophy case
js/tutorial.js        guided practice on the Controls page
js/touch.js           on-screen joystick and buttons for touch screens
js/replay.js          instant replay and end-of-game highlights
js/records.js         franchise career stats and records
js/saves.js           franchise save file download and upload
js/main.js            navigation and startup
js/shotchart.js       shot charts on the final screen
js/coins.js           coins, daily and weekly challenges, the shop
js/tourney.js         3v3 tournament bracket
js/a11y.js            colorblind mode and key remapping
tools/stamp.mjs       version-stamps the links in index.html
tests/                headless browser tests (npm test); serve.mjs is the dev server (npm start)
```

The game scripts are regular (non-module) scripts that share one global scope, loaded in the order listed in `index.html`. A file can freely call functions from any other file inside event handlers and the game loop. Code that runs immediately when a file loads should only use things from files above it. Startup work belongs in `js/main.js` or a file after it (`js/shotchart.js`, `js/coins.js`, `js/tourney.js` and `js/a11y.js` load after it). Keeping them as regular scripts is also why double-clicking `index.html` still works.
