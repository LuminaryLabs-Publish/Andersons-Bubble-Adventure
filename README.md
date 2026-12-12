# Bubbly Platformer · Sky Lagoon

Guide Pip across six islands. Collect the three golden stars, touch the flag and enter the ring before four minutes expire. The orange shuttle carries you between the flag and the final star. Falling returns you to the latest checkpoint with your stars. You can go back for missed stars.

Use **A/D** or **←/→** to move, **Space**, **W** or **↑** to jump, **P** to pause and **R** to restart. Click to make bubbles. Touch controls appear on coarse pointers. Tap the board to resume after losing focus.

## Build and play

Use Node 24, npm, Git with read access to LuminaryLabs-Dev/NexusEngine and Python 3. From the repository root run

```sh
npm ci
npm run setup
npm test
npm start
```

Open [localhost:8080](http://localhost:8080). The setup command fetches the exact engine commit recorded in [.agent/spine.jsonl](.agent/spine.jsonl) and links it into node_modules. After changing that pin repeat the clean install. The engine branch is under active development and its package version alone does not identify this build.

`npm run build` produces a self-contained dist/index.html and a DOM-free dist/simulation.js for host testing. Only the HTML is needed to play offline. Keep the game and its bundled dependencies private.

## Reproduce M01

- Run `node tools/profile.js` for idle snapshot growth and simulation timings.
- Run `CHROMIUM=/path/to/chromium sh tools/record.sh` with Python 3 and FFmpeg installed. The local test substitutes a controlled animation clock, sends keyboard and pointer events and records alternate canvas frames at 30 fps. Output is .tmp/Sky-Lagoon.mp4. Use ISOLATED_SANDBOX=1 only inside a disposable sandbox where Chromium cannot start with nested isolation.
- Optional historical comparison requires Experiments read access. Run `sh tools/recover.sh` then `python3 tools/reference.py` before recording. The test also renders .tmp/legacy.png from the old browser drawing routine with a static layout fixture. The recovered Android project stays under .tmp/history and never enters the game build.
- See [XR integration](hosts/openxr/README.md) and [evidence](docs/M01.md).

## Ownership

The game owns its course, presentation and input mapping. NexusEngine owns tick state, jump buffering, platform motion, contact resolution, pickups, checkpoints and completion. Keep reusable fixes on the Engine development branch and verify them in this game before moving the pin. Experiments and the retired Kits repository are historical sources only. Begin with the first line of the project spine. Each line is a separate JSON record. Update related records together and preserve one source.engine pin.
