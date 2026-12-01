# Game Specification: TriLaser (Working Title)

## 1. Overview

**TriLaser** is a fast-paced, local 3-player top-down arcade survival demo played simultaneously on a **single PC**. The three players act as the movable vertices of a **laser triangle**, cooperating in an open rectangular arena to slice incoming waves of enemies with their connecting laser beams while protecting all three vertices from a single fatal hit.

### Design Goals for the Demo
- **Immediate playability**: Zero art or audio asset files required—rendered entirely with clean geometric primitives and high-contrast colors.
- **Tactical positioning**: Players must move as a cohesive unit rather than scattering or standing still.
- **Clean, modular codebase**: Strict separation between pure game simulation and browser I/O, built around small single-responsibility modules.

---

## 2. Tech Stack Selection

| Layer | Choice | Rationale |
|---|---|---|
| **Language** | **TypeScript** (strict mode) | Enforces interfaces, contracts, and SOLID boundaries at compile time while staying lightweight. |
| **Rendering** | **HTML5 Canvas 2D** | Built into every browser; renders lines, glows, polygons, and particle bursts cleanly at 60 FPS with zero engine boilerplate. |
| **Bundler / Dev Server** | **Vite** | Instant hot-reload for tuning gameplay feel, minimal config. |
| **Testing** | **Vitest** | Fast unit testing for pure domain logic (geometry, spawning, beam state, enemy AI, game-over rules). |
| **Audio (Optional)** | **Web Audio API** (procedural) | Simple synthesized tones (laser zap, hit, game over) behind a toggleable interface; no audio assets needed. |

> **Why not a heavy game engine (Phaser/Unity) or Python/Pygame?**
> For a geometric demo without sprites or physics-engine ragdolls, a full engine obscures simple math and encourages tight coupling to engine base classes. A browser-based TypeScript + Canvas stack runs cross-platform with zero binary dependency issues, natively supports physical keyboard scan codes, and keeps the simulation 100% framework-independent.

---

## 3. Controls & 3-Player Keyboard Layout

Playing 3 players simultaneously on one keyboard introduces real hardware constraints (**key rollover / ghosting**, physical crowding, OS shortcuts, and regional layouts like QWERTY vs. QWERTZ).

### 3.1 Input Presets

#### Preset A — Universal (Default: Works on Laptops, TKL, and Full-Size Keyboards)
Spreads players across left, center-right, and far-right zones without touching `Y`/`Z` (immune to QWERTY/QWERTZ differences) or modifier keys (`Shift`/`Ctrl`/`Alt`).

| Player | Color | Up | Left | Down | Right |
|---|---|---|---|---|---|
| **Player 1** | Cyan (`#22d3ee`) | `W` | `A` | `S` | `D` |
| **Player 2** | Magenta (`#f472b6`) | `I` | `J` | `K` | `L` |
| **Player 3** | Lime-Yellow (`#a3e635`) | `ArrowUp` | `ArrowLeft` | `ArrowDown` | `ArrowRight` |

#### Preset B — Full-Size Extended (Optional Toggle for Extra Elbow Room)
For players on a full-size 104-key keyboard who prefer extra spacing for Player 3:
- **Player 1**: `W / A / S / D`
- **Player 2**: `I / J / K / L`
- **Player 3**: `Numpad 8 / 4 / 5 / 6` (with `Arrow` fallback or toggleable preset in Lobby)

#### System Controls
- **`Space`**: Start game (in Lobby) / Restart run (on Game Over, after brief guard delay)
- **`P` or `Escape`**: Pause / Resume
- **`M`**: Mute / Unmute procedural audio

### 3.2 Critical Input Engineering Rules
1. **Use Physical Scan Codes (`KeyboardEvent.code`)**: Never bind to `event.key`. Using `KeyW`, `KeyI`, `ArrowUp`, etc. guarantees controls still work with Caps Lock on or under non-US keyboard layouts.
2. **Diagonal Vector Normalization**: Each player has 4 cardinal keys producing 8-way movement. If two orthogonal keys are held (e.g., `W + D`), normalize the resulting `(dx, dy)` vector to length `1.0` so diagonal movement is not $\sqrt{2}\times$ faster than cardinal movement.
3. **Opposite Key Cancellation**: Holding `A + D` simultaneously produces `dx = 0` rather than favoring one key.
4. **Prevent Browser Scrolling**: Call `preventDefault()` on Arrow keys and `Space` during gameplay.
5. **Focus-Loss Stuck-Key Guard**: On `window.blur` or `document.visibilitychange` (`hidden`), immediately clear all held-key states and automatically transition `PLAYING -> PAUSED` so players never drift uncontrollably after an accidental `Alt+Tab` or Windows-key press.
6. **Built-in Lobby Rollover Check**: Standard cheap keyboards can suffer from 2–3 key rollover blocking when 3 people hold 6 movement keys at once. The Lobby screen displays 12 live key indicator pads so all 3 players can hold their keys together *before* starting to confirm their hardware registers simultaneous inputs (and switch presets if needed).

---

## 4. Arena & Core Gameplay Rules

### 4.1 Logical Arena & Viewport Scaling
- **Fixed Logical World Size**: `1280 × 720` virtual units (`16:9`), open arena with **no obstacles** in v1.
- **Responsive Scaling**: The Canvas scales uniformly (preserving `16:9` aspect ratio with dark letterboxing) so every screen size plays the exact same arena proportions.
- **Boundary Clamping**: Players clamp smoothly at `margin = 16` units from all four arena edges so their hitboxes remain fully inside the playable area.

### 4.2 Players (Triangle Vertices)
- **Initial Formation**: At round start, the 3 players spawn in an equilateral triangle centered at `(640, 360)` with circumradius `110` units.
- **Movement Speed**: Constant `260 units/sec` (instant responsive acceleration in v1; tunable in config).
- **Hitbox**: Circle of `radius = 14` units.
- **Player-to-Player Soft Separation**: Players do not hard-block each other, but apply a gentle circle-separation impulse if closer than `2 * playerRadius` (`28` units) so vertices cannot stack invisibly on the exact same pixel.

### 4.3 Health & One-Touch Defeat Rule
- **v1 Rule (One-Touch Team Defeat)**: Because a triangle requires all 3 vertices, if **any single player** touches an enemy or an enemy projectile, the team immediately loses the run.
- **Architectural Readiness for Health**: Each player still owns a `HealthComponent { current: 1, max: 1, invulnerableRemaining: 0 }`. Upgrading later to 3 HP with hit invulnerability, individual player death, or a downed-revive mechanic only requires changing configuration/health systems—not rewriting player entities.

### 4.4 Laser Triangle Edges (The Weapon)
Three independent laser segments connect the vertices:
- `Edge 12`: Player 1 ↔ Player 2
- `Edge 23`: Player 2 ↔ Player 3
- `Edge 31`: Player 3 ↔ Player 1

#### Rules & Edge Cases
1. **Edges Damage, Interior Does Not**: Enemies are damaged only when touching an **active laser segment** (`shortestDistance(enemy.pos, segment) <= enemy.radius + beamHalfWidth`, with `beamHalfWidth = 5` units). The empty interior of the triangle deals **no damage**—players cannot sit still inside a giant triangle and act as passive turrets.
2. **Anti-Corner-Camping Rule (Max Beam Length)**:
   Without a max beam length, 3 players could stand near 3 corners of the map and cover ~80% of the arena passively. Each edge is evaluated independently against `maxBeamLength = 460` units:
   - **`0% – 79%` of `maxBeamLength`**: **Active (Solid)** — neon core + glow, deals full laser damage (`100 DPS`).
   - **`80% – 100%` of `maxBeamLength`**: **Warning (Strained)** — turns flickering amber/orange, still deals full damage, signaling players to tighten formation.
   - **`> 100%` of `maxBeamLength`**: **Broken (Overstretched)** — thin dashed gray line, deals **0 damage**; enemies cross freely until the two players move back within range.
3. **Multi-Beam Pinching**: If an enemy touches two active beams near a vertex simultaneously, each active beam contributes damage independently (rewarding skillful vertex-pinch maneuvers).
4. **Frame-Rate Independence & Tunneling Guard**: Simulation runs at a fixed timestep (`dt = 1/60s`). Damage uses continuous DPS (`damage = beamDps * dt`) or instant kill (`hp <= 0`), so TTK is identical regardless of monitor refresh rate (`60 Hz`, `144 Hz`, etc.).

---

## 5. Opponents (3 Archetypes) & Spawning System

### 5.1 Enemy Archetypes

| Archetype | Visual Silhouette | Radius | Speed | HP | Laser Behavior | Tactical Role |
|---|---|---|---|---|---|---|
| **1. Swarmer** | Small Red Diamond / Dart (`#ef4444`) | `11` | `145 u/s` | `1` | Instant-kill on touching any active beam | Fast swarm pressure; punishes exposed outer backs and broken edges. |
| **2. Brute** | Large Orange Square / Hexagon (`#f97316`) + HP ring | `24` | `78 u/s` | `100` | Takes `100 DPS` (`1.0s` sustained beam contact); slowed to `0.6x` speed and flashes white while burning | Tank that can push *through* a laser beam into the triangle unless players saw/kite across it. |
| **3. Ranger** | Medium Violet Pentagon (`#a855f7`) | `15` | `105 u/s` | `40` | Takes `100 DPS` (`0.4s` sustained beam contact) | Anti-camp unit that stops at range and fires bolts through laser beams. |

#### Archetype Details
- **Swarmer**: Moves directly toward the nearest player, plus soft separation steering away from nearby Swarmers so packs fan out visibly instead of merging into a single overlapping dot.
- **Brute**: Moves steadily toward the nearest player. Because it survives brief beam passes, players must coordinate—either dragging a single edge along its path or pinning it near two beams.
- **Ranger**: Approaches until within standoff range (`260–340` units) of the nearest player, stops, shows a **`0.75s` targeting telegraph line** locked to that player's position at lock-on start, then fires an **Energy Bolt** (`radius = 6`, `speed = 290 u/s`, lifetime `3.5s`) followed by a `2.0s` cooldown.
  - **Crucial Mechanic**: **Laser beams do NOT block Energy Bolts.** Players must actively dodge projectiles or stretch out to slice the Ranger before it saturates the arena with fire.

### 5.2 Spawning & Difficulty Escalation

#### Edge Spawning Rules
1. **Off-Edge Entry**: Enemies spawn `24` units **outside** the arena perimeter along a randomly chosen edge (Top, Right, Bottom, Left) and move inward.
2. **Spawn Telegraph**: A pulsing warning marker appears on the exact border point `0.6s` before the enemy enters the playable arena.
3. **Unfair Spawn Protection**: Candidate perimeter spawn points within `220` units of *any* player are rejected and rerolled (up to `10` attempts, picking the farthest candidate if all fail). Players hugging a wall will never have an enemy appear directly on top of them.
4. **Active Cap**: Hard cap of `75` concurrent enemies (`maxActiveEnemies = 75`) to preserve framerate and readability.

#### Escalating Spawn Probability Over Time
Spawn cadence accelerates smoothly with elapsed survival time $t$ (in seconds) using a bounded hyperbolic curve:

$$\text{spawnInterval}(t) = \max\left(0.35\text{s},\ \frac{2.0\text{s}}{1 + 0.035 \cdot t}\right)$$

- **$t = 0\text{s}$**: `2.00s` between spawns (`0.50 enemies/sec`)
- **$t = 30\text{s}$**: `0.98s` between spawns (`1.02 enemies/sec`)
- **$t = 60\text{s}$**: `0.65s` between spawns (`1.55 enemies/sec`)
- **$t = 120\text{s}$**: `0.38s` between spawns (`2.60 enemies/sec`)
- **Cap**: `0.35s` (`~2.85 enemies/sec`)

#### Enemy Type Probability Shift Over Time
- **`0s – 15s` (Onboarding)**: `100%` Swarmer
- **`15s – 40s` (Introduction of Tanks)**: `70%` Swarmer, `30%` Brute
- **`40s – 80s` (Full Roster)**: `50%` Swarmer, `25%` Brute, `25%` Ranger
- **`80s+` (High Intensity)**: `40%` Swarmer, `30%` Brute, `30%` Ranger

---

## 6. Game Flow, Scoring & Minimal UI

### 6.1 State Machine
1. **`LOBBY`**:
   - Displays the 3-player triangle preview, active key preset (`Universal` / `Full-Size`), and live **12-key rollover monitor**.
   - Pressing `Space` starts the run.
2. **`COUNTDOWN` (`1.0s`)**:
   - Brief `"READY..."` overlay so Player 1/2/3 can place hands back from `Space` onto movement keys before enemies begin spawning.
3. **`PLAYING`**:
   - Top HUD bar (semi-transparent, non-intrusive): **Elapsed Time (`MM:SS.d`)**, **Score**, **Intensity Level / Spawn Rate indicator**, and **`Esc/P: Pause`**.
4. **`PAUSED`**:
   - Triggered manually (`P`/`Esc`) or automatically on window focus loss (`blur`). Displays controls reminder with Resume / Restart / Return to Lobby.
5. **`GAME_OVER`**:
   - **Death Freeze (`0.6s`)**: Immediately highlights the impacted player and fatal enemy/projectile with a bright ring so everyone sees *exactly* what ended the run.
   - **Summary Overlay**: Shows survival time, total score, kills broken down by enemy type, and local Best Score (`localStorage`).
   - **Input Guard (`0.6s`)**: `Space` to restart is ignored for the first `0.6s` so a player mid-motion doesn't accidentally dismiss the scoreboard.

### 6.2 Scoring
- **Survival**: `+5 pts/sec`
- **Kills**: Swarmer `+10`, Ranger `+25`, Brute `+40`
- **Persistence**: Best Score + Best Survival Time stored under a single versioned key in `localStorage` via `IScoreRepository`.

### 6.3 Minimal Visual Feedback (Asset-Free)
- **Background**: Deep slate (`#0d1117`) with subtle `64×64` grid lines (`#161b22`) so players can judge movement speed effortlessly.
- **Visual Clarity**: Subtle `P1` / `P2` / `P3` tags beside each vertex; brief white flash on Brutes/Rangers while taking laser burn; small 6–10 dot geometric burst particles on enemy destruction.

---

## 7. Software Architecture & Coding Standards (SOLID)

### 7.1 Architectural Principles
- **Pure Domain Core (`domain/`)**: Zero imports from `window`, `document`, Canvas, or DOM. All simulation logic is deterministic given `dt` and an injected `IRandom` interface, enabling fast headless unit tests.
- **Small Files & Single Responsibility**: Target **30–120 lines per file** (hard guideline: keep files under ~150 lines) and small cohesive functions with shallow nesting.
- **SOLID Breakdown**:
  - **S (Single Responsibility)**: Separate geometry math, laser beam evaluation, movement, enemy AI, spawn directing, collision, input, and rendering.
  - **O (Open/Closed)**: Enemy behaviors implement `IEnemyBehavior` registered in a `Map<EnemyType, IEnemyBehavior>`. Adding a 4th enemy (e.g., Dasher or Splitter) adds one file + registry entry without editing the simulation loop.
  - **L (Liskov Substitution)**: Any `IInputProvider` (`KeyboardInputProvider`, future `GamepadInputProvider`, `StubInputProvider` in tests) supplies normalized `PlayerInputState`; any `IRenderer` (`Canvas2DRenderer`, `NullRenderer`) consumes read-only `GameSnapshot`.
  - **I (Interface Segregation)**: Small focused interfaces (`IRenderer`, `IInputProvider`, `IEnemyBehavior`, `IRandom`, `IScoreRepository`, `IAudioService`) instead of a monolithic context object.
  - **D (Dependency Inversion)**: `GameEngine` and `Simulation` depend only on abstractions; `src/main.ts` acts as the thin composition root wiring concrete implementations.

### 7.2 Proposed Project Structure

```text
triangle_hydrogen/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── SPECIFICATION.md
├── src/
│   ├── main.ts                          # Composition root (wires concrete adapters -> engine)
│   ├── config/
│   │   ├── gameConfig.ts                # Tunable constants (arena, speeds, beam limits, spawns)
│   │   └── keyBindings.ts               # Preset A (Universal) & Preset B (Full-size) scan codes
│   ├── domain/
│   │   ├── math/
│   │   │   ├── vec2.ts                  # Immutable/pure 2D vector helpers (add, sub, normalize, dist)
│   │   │   └── geometry.ts              # Point-to-segment distance, clamping, triangle helpers
│   │   ├── model/
│   │   │   ├── types.ts                 # PlayerId, EnemyType, GamePhase, LaserState enums/types
│   │   │   ├── entities.ts              # PlayerState, EnemyState, ProjectileState, ParticleState
│   │   │   └── gameState.ts             # Mutable simulation state + read-only GameSnapshot projection
│   │   ├── ports/
│   │   │   ├── random.ts                # IRandom interface (+ MathRandom implementation)
│   │   │   └── enemyBehavior.ts         # IEnemyBehavior strategy interface
│   │   ├── enemies/
│   │   │   ├── swarmerBehavior.ts       # Direct chase + separation steering
│   │   │   ├── bruteBehavior.ts         # Slow tank chase + burn slow reaction
│   │   │   ├── rangerBehavior.ts        # Standoff distance + telegraph + projectile fire
│   │   │   └── behaviorRegistry.ts      # Maps EnemyType -> IEnemyBehavior
│   │   └── systems/
│   │       ├── movementSystem.ts        # Player movement, clamping, soft player separation
│   │       ├── laserSystem.ts           # Computes 3 edge lengths & Active/Warning/Broken states
│   │       ├── enemySystem.ts           # Runs IEnemyBehavior updates + enemy separation + projectiles
│   │       ├── collisionSystem.ts       # Laser-vs-enemy DPS, enemy/bolt-vs-player defeat check
│   │       ├── spawnDirector.ts         # Escalation curve, type weights, safe perimeter picking
│   │       └── simulation.ts            # Pure tick(dt) orchestrator + state machine transitions
│   ├── engine/
│   │   ├── ports.ts                     # IInputProvider, IRenderer, IScoreRepository, IAudioService
│   │   ├── fixedLoop.ts                 # Fixed-timestep accumulator loop (60 Hz step, dt clamp)
│   │   └── gameController.ts            # Bridges FixedLoop, Input, Simulation, Renderer, Audio, Storage
│   ├── input/
│   │   └── keyboardInputProvider.ts     # Scan-code tracking, blur reset, preset switching, raw held keys
│   ├── rendering/
│   │   ├── palette.ts                   # Central colors & visual constants
│   │   ├── arenaRenderer.ts             # Background grid, border, spawn warnings
│   │   ├── entityRenderer.ts            # Players, laser edges, enemies, projectiles, particles
│   │   ├── hudRenderer.ts               # HUD bar, Lobby rollover tester, Pause & Game Over overlays
│   │   └── canvas2DRenderer.ts          # Composes sub-renderers + responsive 16:9 viewport scaling
│   ├── storage/
│   │   └── localScoreRepository.ts      # Safe localStorage best score / survival time persistence
│   └── audio/
│       └── webAudioService.ts           # Optional lightweight synthesized SFX + mute toggle
└── tests/
    ├── math/geometry.test.ts            # Segment distance, diagonal vector normalization
    ├── systems/laserSystem.test.ts      # Active vs Warning vs Broken edge length thresholds
    ├── systems/collisionSystem.test.ts  # One-touch defeat, beam DPS, projectile bypasses beams
    ├── systems/spawnDirector.test.ts    # Escalation curve bounds & safe player distance rejection
    └── simulation.test.ts               # End-to-end deterministic tick & state transitions
```

---

## 8. Things Often Overlooked (Solved in This Spec)

| Potential Pitfall | How This Spec Solves It |
|---|---|
| **Keyboard Ghosting / 3-Player Key Conflicts** | Non-overlapping horizontal layout (`WASD` / `IJKL` / `Arrows`), no modifier keys, optional Numpad preset, and live **Lobby Key-Rollover Tester**. |
| **QWERTZ / Czech / Caps Lock Input Bugs** | Uses `KeyboardEvent.code` physical scan codes and avoids `Y`/`Z` keys. |
| **Stuck Keys on `Alt+Tab` / Focus Loss** | `blur` / `visibilitychange` clears all active inputs and auto-pauses the run. |
| **Diagonal Speed Advantage** | Normalizes player movement vectors so diagonals equal cardinal speed. |
| **Corner Camping Exploit** | Independent **Max Beam Length** breaks overstretched edges into harmless gray dashed lines. |
| **Passive Interior Camping** | Triangle interior deals no damage, and **Rangers** shoot projectiles that pass through laser beams. |
| **Unfair Wall Spawn-Kills** | Enemies spawn off-screen with a `0.6s` edge telegraph and reject points within `220` units of any player. |
| **Overlapping Swarmers Becoming Invisible** | Soft separation steering keeps clustered Swarmers fanned out cleanly. |
| **Frame-Rate Dependent Difficulty/DPS** | Fixed `60 Hz` simulation accumulator (`dt` clamped to prevent spiral-of-death on tab switches). |
| **Accidental Scoreboard Skip on Death** | `0.6s` death freeze-frame highlighting the fatal hit + `0.6s` restart input guard before `Space` triggers replay. |

---

## 9. Future Extension Roadmap (Post-Demo v2+)

Because domain logic is modular and decoupled from rendering, future features plug in cleanly:
1. **Multi-HP & Revive Mechanic**: Toggle `HealthComponent.max = 3` with brief hit-invulnerability, or turn a downed player into a stationary beacon revived by teammates holding a beam/proximity on them.
2. **Additional Enemy Types**:
   - *Dasher*: Telegraphs a charge vector and lunges rapidly across the arena.
   - *Splitter*: Splits into 2 fast mini-swarmers when sliced by a laser.
3. **Triangle Area Mechanic**: Holding all 3 players tight and pressing a shared trigger (or charging via kills) emits a brief shockwave inside the triangle.
4. **Arena Obstacles & Modifiers**: Pillared arenas (lasers blocked by pillars via ray/segment-vs-circle intersection!) or pickup orbs.
5. **Gamepad Support**: Add a `GamepadInputProvider` implementing `IInputProvider` so any mix of keyboard + controllers works seamlessly.
