# Hlavák: Sanitation Squad 3D

A 3D first-person singleplayer survival game set in the main hall of **Praha hlavní nádraží**, faithfully adapted from the 2D 3-player co-op original.

You play as **Janitor #1** in first-person view while two intelligent allied bots (**Janitor #2** in yellow and **Janitor #3** in pink) hold the other two corners of your pressurized sanitizer triangle. Sweep your sanitizer streams through incoming waves of visitors — one touch on any janitor ends the shift!

See [SPEC.md](SPEC.md) for the complete game design and technical architecture.

## Quick Start

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

## Controls

| Input                   | Action                                                    |
| ----------------------- | --------------------------------------------------------- |
| `W A S D` / Arrow keys  | Move Janitor #1 (camera-relative)                         |
| `Mouse` or `Q / E`      | Look around & steer the sanitizer triangle                |
| `Space` or `Right-Click`| Toggle bot formation (`Triangle` ↔ `Tight Regroup`)       |
| `Enter` / `Click`       | Start or restart shift                                    |
| `P` / `Esc`             | Pause shift & adjust mouse sensitivity                    |
| `M`                     | Mute / unmute procedural Web Audio                        |
| `` ` ``                 | Toggle debug overlay (FPS, draw calls, bot AI intents)    |

## Verification Commands

```bash
npm test
npm run lint
npm run build
```
