# Hlavák: Sanitation Squad 3D — Agent Specification (v1.0)

> **Target audience:** Autonomous coding agent (Gemini Carbon).  
> **Goal:** Re-imagine the 2D top-down 3-player game *Hlavák: Sanitation Squad* as a **3D First-Person singleplayer game** in the browser, where the human controls Janitor 1 and two intelligent allied bots control Janitors 2 and 3.  
> **Priorities:** (1) Playability, spatial clarity, and game feel in first-person; (2) faithful preservation of the original game concept and rules; (3) clean, modular, strictly typed, well-tested, and performance-optimized code.

---

## 1. Core Concept & Design Pillars

You are **Janitor 1**, part of a 3-janitor sanitation crew in the main hall of **Praha hlavní nádraží**. The three janitors are connected pairwise by pressurized **streams of sanitizer**, forming a glowing triangle.

- **Offense:** Any visitor (enemy) touching an active sanitizer stream is soaked and washed away in a burst of cartoon foam.
- **Vulnerability:** The janitors themselves are the weak points. One touch on **any** janitor (player or bot) ends the shift for the entire crew (unless protected by a Bubble Shield).
- **The Tactical Loop:** Because an enemy approaching a janitor from outside the triangle reaches the janitor before any stream, the team must continuously rotate, stretch, and reposition the triangle so an active stream intercepts every threat — without stretching streams until they snap, letting station furniture cut them, or standing on an active train track.
- **Tone:** Cartoon, readable, lively — never grim. Nobody is hurt on screen; people get soaked and vanish in soap bubbles.
- **No external asset files:** All 3D geometry, procedural textures, UI, and sound effects are generated in code.

### Theme & Vocabulary

Keep simulation code (`world/`, `enemies/`, `systems/`, `ai/`) theme-neutral so rules stay decoupled from presentation. Only `render3d/`, `hud/`, and `audio/` know the Prague station theme.

| Simulation term    | In-game presentation                                                                 |
| ------------------ | ------------------------------------------------------------------------------------ |
| Arena              | Main hall of Praha hlavní nádraží (vaulted roof, daylight shafts, 4 named entrances) |
| Player 1           | Human player in first-person view (blue hi-vis/cap, dual-nozzle sanitizer sprayer)   |
| Player 2 & 3       | Allied bots (yellow `#2` and pink `#3` caps/tanks, hi-vis vests, mops)               |
| Laser              | Pressurized stream of mint sanitizer with moving foam bubbles between two janitors   |
| Chaser             | Homeless man: coat, beanie, plastic bag. Walks straight toward nearest janitor       |
| Dasher             | Drug addict: hoodie; shakes in place with a bright telegraph, then sprints           |
| Brute              | Riot cop: shield, baton, tall silhouette, floating "dryness" bar. Slow and tough     |
| Obstacle (pillar)  | Station furniture: recycling bin (small), palm planter (medium), coffee kiosk (large)|
| Kill               | "Washed away": enemy bursts into 3D soap foam particles                              |
| Run / Game over    | Shift / Shift over                                                                   |

---

## 2. Preserved Game Rules & Tunable Numbers

All core rules and starting numbers from the 2D version are preserved inside a single `src/config/` directory. **Simulation runs in the original 2D logical coordinate space (`1600 × 900`) at a fixed 60 Hz step**, and the 3D renderer maps `(x, y)` to the 3D XZ ground plane (see §4.1).

### 2.1 Arena & Obstacles

- **Logical arena:** `1600 × 900` units. Players are clamped inside; enemies spawn `40` units outside along active walls.
- **Obstacles:** Up to `7` random round pillars per shift, radius `28` to `64`.
  - Solid to players and enemies (circle push-out / sliding).
  - **Cuts any stream passing through it** (cut stream deals 0 damage until line of sight clears).
  - Placement rules (up to 400 attempts; fewer pillars if attempts run out):
    - Clear center radius: `240` units from arena center (start triangle is always unobstructed).
    - Edge margin: `70` units from arena walls.
    - Minimum gap between pillars: `90` units (wide enough for Brutes and janitors).
    - Train track clearance: `12` units outside `laneHalfWidth` (`46`) of both tracks (`x = 480` and `x = 1120`).

### 2.2 Janitors (Player 1 + Bots 2 & 3)

| Property            | Value                                                               |
| ------------------- | ------------------------------------------------------------------- |
| Radius              | `14` logical units                                                  |
| Max speed           | `260` units/s                                                       |
| Acceleration        | `2600` units/s² (reaches full speed in ~0.1 s, smooth deceleration) |
| Health              | 1 touch (ends shift unless crew has a Bubble Shield)                |
| Start formation     | Equilateral triangle centered in arena, side `300`                  |
| Overlap             | Janitors can pass through each other and streams freely             |

### 2.3 Sanitizer Streams (Lasers)

Three streams connect pairs `(0,1)`, `(1,2)`, `(2,0)`:

- **Max length:** `520` units.
- **Half-width (hit padding):** `3` units (enemy hit when distance to segment `≤ enemy.radius + halfWidth`).
- **Damage:** `120` HP/s while touching (Chasers & Dashers die instantly; Brute takes ~1.25 s).
- **Strain & Grace Mechanic:**
  - `length / maxLength ≥ 0.70`: continuous strain warning (stream thins, shifts mint → orange).
  - `length > maxLength`: overstretched (turns red, blinks faster as grace runs out, **still deals damage**). Snaps after `1.0 s` of accumulated overstretch.
  - Overstretch timer drains at `2×` speed once back in range (hovering at the limit does not instantly reset it).
  - `length > 1.4 × maxLength`: snaps immediately.
  - A snapped stream deals 0 damage and recovers as soon as the pair is back within `maxLength`.
- **Blocked by obstacle:** Any circle-segment intersection with a pillar disables damage until clear; visually distinct (moving amber dashes) from snapped (grey drips).

### 2.4 Enemies

All enemies target the **nearest janitor** (human or bot) and end the shift on contact.

| Enemy  | Behavior | Radius | HP  | Speed | Special                                                                 |
| ------ | -------- | ------ | --- | ----- | ----------------------------------------------------------------------- |
| Chaser | `seek`   | `12`   | `1` | `90`  | Steers smoothly around pillars toward nearest janitor                   |
| Dasher | `dash`   | `12`   | `1` | `120` | Within `300` units: stops for `0.7 s` (telegraph line), dashes `750` u/s for `0.45 s` |
| Brute  | `seek`   | `26`   | `150` | `50` | Slow, large shield-bearer; must be tracked with a stream or double-teamed |

### 2.5 Waves

Waves have a quiet break between them (`4 s` before Wave 1, `6 s` between subsequent waves). A wave ends only after every enemy in its queue has spawned and been washed away.

| Wave | Enemies                                    | Active Entrances | Spawn Interval | Trains | Power-up at Start | What's New           |
| ---- | ------------------------------------------ | ---------------- | -------------- | ------ | ----------------- | -------------------- |
| 1    | 4 Chasers                                  | 1                | `1.8 s`        | 0      | No                | Basics: sweep stream |
| 2    | 7 Chasers                                  | 1                | `1.4 s`        | 0      | Yes               | Power-ups            |
| 3    | 6 Chasers, 2 Dashers                       | 2                | `1.3 s`        | 0      | Yes               | Dashers              |
| 4    | 8 Chasers, 3 Dashers                       | 2                | `1.2 s`        | 1      | Yes               | Trains               |
| 5    | 8 Chasers, 3 Dashers, 1 Brute              | 3                | `1.1 s`        | 1      | Yes               | Brutes               |
| 6+   | `10/3/1`, then `+2 / +1 / +0.5` per wave   | 4                | `1.0 s` → `0.4 s` (`-0.06/wave`) | `1` (`2` from wave 10) | Yes | Endless escalation |

### 2.6 Power-Ups (Shared by Whole Crew)

Floor token radius `20`, lifetime `14 s` (blinks during last `4 s`), max `3` on floor, `6%` drop chance on enemy wash-away (starting Wave 2). Picking up an active timed power-up refreshes its duration (no stacking).

| Kind            | Effect                                                          | Duration   |
| --------------- | --------------------------------------------------------------- | ---------- |
| Coffee          | Crew movement speed `× 1.4`                                     | `10 s`     |
| Long hose       | Stream max length `× 1.5`                                       | `12 s`     |
| Pressure washer | Stream hit width `× 4`, damage `× 3`                            | `10 s`     |
| Wet floor       | Enemy movement speed `× 0.5`                                    | `8 s`      |
| Bubble shield   | Crew survives 1 enemy touch (attacker is washed away). Max `2`  | Until used |
| Foam bomb       | Immediately deals `200` damage to all enemies within `260` u    | Instant    |

### 2.7 Trains

Two vertical tracks at `x = 480` and `x = 1120`, sweep half-width `46` (full width `92`).

1. **Warning (`2.5 s`):** Track flashes red with directional arrows, overhead "Pozor, vlak!" alert + horn/bell sound. Harmless during warning.
2. **Transit:** 3-car train, length `760`, crosses at `1500` units/s in a random direction (north→south or south→north).
3. **Impact:** Instantly washes away all enemies on the track (including Brutes, counted as kills). **Kills any janitor on the track — Bubble Shields do NOT save from trains.**

### 2.8 Fixed-Step Simulation Order (Tie-Breaking Rule)

Every 60 Hz step MUST execute in this exact order so same-step ties favor the crew:
1. Advance clock & tick timed power-up effects
2. Compute Bot 2 & Bot 3 movement directions (pure deterministic AI)
3. Move all 3 janitors (eased velocity, obstacle push-out, arena clamp)
4. Update enemies (seek/dash + steer around obstacles)
5. Collect power-ups (Foam Bomb damages enemies here)
6. Update streams (strain, grace, snap, obstacle blocking, damage enemies)
7. Update trains (warning → transit; hits enemies first, then janitors)
8. Check enemy–janitor contact (ignores enemies with `hp ≤ 0`; consumes shield or ends shift)
9. Remove enemies with `hp ≤ 0` (increment kills, spawn foam splash, roll power-up drop)
10. Advance wave state machine (breaks, spawns, train scheduling)
11. Clean up expired splashes and floor power-ups

---

## 3. First-Person Playability & UX (Critical Focus)

Converting a top-down triangle game to First-Person 3D introduces a core challenge: **limited field of view**. The player cannot naturally see behind them, see the exact triangle geometry, or see a teammate getting cornered off-screen. Every UX element below exists to make the game feel **fair, readable, responsive, and fun**.

### 3.1 Controls & Feel

- **Pointer Lock FPS:** Clicking "Start Shift" (or the canvas while playing) engages Pointer Lock.
  - `W A S D` (physical `KeyboardEvent.code`): camera-relative movement on the horizontal XZ plane.
  - **Mouse Move:** Smooth, lag-free yaw (360°) and pitch (clamped to `[-65°, +70°]`). Adjustable sensitivity in pause menu/config.
  - `Right-Click` or `Space`: **Formation Toggle / Tactical Ping** — toggles bots between **Balanced Triangle** (default) and **Tight Regroup** (bots pull closer to Player 1 to quickly close gaps or rescue a snapped stream). Provide brief visual + audio confirmation ("REGROUP" / "SPREAD").
  - `P` or `Escape`: Pause shift (releases Pointer Lock cleanly; clicking Resume re-locks). Window `blur` auto-pauses and clears held keys.
  - `M`: Toggle audio mute.
  - `` ` `` (Backquote): Toggle debug overlay (FPS, draw calls, active enemies, wave state, bot states/intents).
- **Camera feel:**
  - Eye height: `1.65 m` (matches a cartoon janitor standing in the hall).
  - Subtle, smooth view-bobbing when moving (tunable/gentle so it never causes motion sickness).
  - Subtle FOV kick (`+5°`) when **Coffee** power-up is active; subtle screen-edge blue-tint frost/bubble sheen when **Bubble Shield** is active.

### 3.2 Spatial Awareness Suite (Solving the 1st-Person Blind Spot)

1. **Tactical Station Minimap (Top-Right HUD):**
   - Styled as a clean, high-contrast Praha hlavní nádraží floor radar (semi-transparent dark departure-board panel).
   - Rotates with Player 1's facing direction (player is always facing UP at the center/relative position) OR north-up (player-facing-up is strongly recommended for instant left/right spatial mapping).
   - Displays: arena walls, 2 train tracks (flashing red during warning), obstacles, all 3 janitors (P1 arrow + colored dots `2` and `3`), all 3 streams color-coded by live state (mint / orange strain / blinking red / amber blocked / grey snapped), enemies (red dots, larger icon for Brutes, dashed telegraph line for Dashers), and power-ups.
2. **Through-Wall Teammate Markers:**
   - Bots 2 (yellow) and 3 (pink) display clean diegetic floating badges (`2`, `3`) with distance indicators when far or occluded behind a coffee kiosk/planter, so the player always knows where their triangle vertices are in 3D space.
3. **First-Person Viewmodel & Stream Feedback:**
   - The player holds a stylized **dual-nozzle sanitizer sprayer** at the bottom of the screen.
   - The two streams connected to Player 1 visibly originate from the left/right nozzles and arc cleanly to Bot 2 and Bot 3.
   - Stream state is immediately readable in 3D: thick glowing mint with rushing foam bubbles → thinning orange under strain → pulsing bright red with warning audio hum when overstretched → flickering amber dashes when blocked by furniture → grey sputtering drips when snapped.
4. **Off-Screen Threat & Event Indicators:**
   - Subtle directional red chevrons around the screen perimeter when an enemy is close (`< 220` logical units) outside the player's FOV, and a high-priority amber/red chevron when a Dasher locks onto the player.
   - Prominent departure-board banner + directional warning when a train is incoming (`POZOR, VLAK! — KOLEJ 1 / 2`) plus glowing red floor lights along the threatened track in 3D.
5. **Death Cam (1.4 s Freeze-Frame Reveal):**
   - In first-person, if Bot 2 gets touched behind you, a static freeze would be confusing.
   - Upon shift-ending contact, freeze simulation for `1.4 s` and smoothly pull/pivot the camera into an **elevated 3rd-person orbit** focused directly on the caught janitor (highlighted with a bright red ground ring and spotlight) and the enemy/train that caused the loss, before showing the Shift Over departure board.

### 3.3 Procedural Spatial Audio (Web Audio API)

Zero audio files — synthesize clean, pleasant, cartoon-styled sounds using Web Audio API (initialized on first user gesture, gracefully no-ops if unavailable):
- **Sanitizer stream hum:** Subtle soft hiss; rises in pitch/tension when a stream enters orange/red strain; crisp rubbery "snap" sound when broken.
- **Enemy washed away:** Satisfying bubbly foam *pop/splash* (higher pitch combo feel when washing multiple enemies quickly).
- **Dasher telegraph:** Distinct rising rattle/whistle during the `0.7 s` wind-up, followed by a whoosh on sprint.
- **Train warning & pass:** Authentic Czech-inspired station chime/bell + horn during the `2.5 s` warning, deep rumble doppler swoosh as the 3-car train rockets past.
- **Power-up pickup & shield break:** Bright chime on pickup; soapy *boing/pop* when a Bubble Shield absorbs a hit.
- **Wave start / Shift over:** Station announcement chime.

---

## 4. 3D World, Scale & Visual Direction

### 4.1 Coordinate Mapping

Keep all simulation math in 2D logical units (`[0..1600] × [0..900]`). Convert to 3D meters in the render layer with a single constant:

- `WORLD_SCALE = 0.04` (`1 meter = 25 logical units`):
  - Hall dimensions: `64 m × 36 m`, vaulted ceiling height `~13 m`.
  - Janitor radius: `0.56 m`, height `~1.75 m`, eye height `1.65 m`.
  - Start triangle side: `12 m`. Max stream length: `20.8 m`.
  - Chaser / Dasher: radius `0.48 m`, height `~1.7 m`.
  - Brute: radius `1.04 m`, height `~2.15 m` (imposing wide shield silhouette).
  - Train lane width: `3.68 m`, train length: `30.4 m`, car height `~3.8 m`.
- Mapping: `worldX = simX * WORLD_SCALE`, `worldZ = simY * WORLD_SCALE`, `worldY = height`.

### 4.2 Stylized 3D Environment (Praha hlavní nádraží)

Built procedurally with Three.js primitives, grouped meshes, and startup-generated `CanvasTexture`s:
- **Floor:** Single large mesh with a high-resolution procedural `CanvasTexture` combining alternating stone tiles, the central red/cream/gold **compass mosaic**, **yellow tactile guide strips** leading to each entrance, subtle grime/gum dots, and the **two recessed train tracks** with yellow safety lines.
- **Hall Architecture:** Surrounding station walls with the 4 iconic labeled entrances (blue signs for *Nástupiště 1–7*, glass doors to *Vrchlického sady / "Sherwood"*, *Metro C* red-lined sign, *Taxi / Wilsonova*), arched steel roof trusses, and angled translucent daylight shafts streaming from skylights.
- **Station Furniture (Height-Varied Obstacles):**
  - Small (`r < 38`): **Three-colour recycling bin cluster** (`~1.15 m` tall) — players can see *over* them in first-person while they still physically block movement and waist-high streams!
  - Medium (`38 ≤ r < 52`): **Palm planter** (stone base + swaying low-poly palm fronds up to `~3.8 m`).
  - Large (`r ≥ 52`): **Coffee kiosk** (`~3.2 m` tall cylindrical booth with red-and-white striped awning).
- **Characters & Enemies (Distinct Silhouettes & Animation):**
  - **Allied Janitors (Bots 2 & 3):** Expressive cartoon capsule/box figures with hi-vis neon vest, colored cap & backpack tank (yellow for #2, pink for #3), mop, animated walking sway, and a glowing colored ring at their feet.
  - **Chaser:** Slouched coat, beanie, swinging plastic bag, shuffling walk animation.
  - **Dasher:** Hunched hoodie; visibly vibrates/glows during `0.7 s` wind-up while projecting a bright glowing floor laser/chevron path showing its exact sprint trajectory.
  - **Brute:** Broad riot cop in dark armor with a large translucent-visor riot shield, baton, heavy march, and a floating world-space dryness/HP bar above his head that visibly drains + foams up as he is soaked.
- **Sanitizer Streams:** 3D cylindrical/ribbon beams connecting waist/nozzle height (`~1.05 m`) between janitors, surrounded by pooled animated foam spheres traveling along the beam.
- **Power-Ups:** Rotating, gently bobbing 3D glowing floor tokens with floating icon billboards and a vertical light pillar so they are easy to spot across the hall.
- **Trains:** 3-car stylized Czech commuter train (blue/white/yellow stripe livery) with bright headlights and red tail lights, tearing across the hall along the track.

### 4.3 Screens & HUD (Departure Board Aesthetic)

Every UI overlay (Title, HUD corner panel, Wave announcements, Train alert, Pause, Shift Over, Debug) shares the **station departure board** visual language: matte black panel, glowing amber monospace text, and a blue header strip reading `PRAHA HLAVNÍ NÁDRAŽÍ`.

- **Title Screen:** Rendered over the live 3D hall (slowly orbiting camera around the 3 janitors standing on the compass mosaic with active streams). Shows controls, brief 3-enemy guide, and `Enter` / Click to start.
- **In-Game HUD:**
  - Top-left: Compact departure board (Shift time, Washed away count, Current wave, Active power-up countdown bars, Bubble Shield icons).
  - Top-right: Tactical Minimap (§3.2).
  - Top-center (transient): Wave announcement board & "POZOR, VLAK!" warning.
  - Bottom-center: Subtle formation indicator (`TRIANGLE` / `REGROUP [RMB/Space]`) and 3 tiny stream-health bars (`1–2`, `2–3`, `3–1`).

---

## 5. Allied Bot AI Specification

Bots 2 and 3 are the heart of singleplayer playability. They must feel like **smart, reliable, readable teammates** — never suiciding into trains or enemies, actively helping sweep threats, and responding naturally to Player 1's positioning.

### 5.1 Design Constraints

- **Pure & Deterministic:** Lives in `src/ai/` with zero Three.js or DOM imports. Signature: `computeBotDirection(botIndex, world, formationMode) => Vec2`.
- **Fair Rules:** Bots output only a normalized movement direction `Vec2` and go through the exact same `movePlayers` physics, speed, acceleration, obstacle collisions, and contact rules as Player 1.
- **No Jitter:** Use smooth steering weights + light direction damping so bots glide naturally rather than vibrating between competing objectives.

### 5.2 Priority-Weighted Steering Architecture

Each bot computes a steering vector by blending prioritized behaviors (higher priorities dominate when active):

1. **P0 — Train Evasion (Absolute Override):**
   - If a train is in `warning` or `moving` phase and the bot is within `laneHalfWidth + player.radius + 55` of that track's `x`, strongly steer horizontally away from the track (choosing the safer side away from arena walls and enemies).
   - Never cross an active/warning train track unless already on it and exiting.
2. **P1 — Immediate Threat Avoidance:**
   - **Dasher Telegraph Dodge:** If any Dasher is winding up or dashing and its trajectory ray passes within `player.radius + enemy.radius + 35` of the bot, apply a strong perpendicular sidestep away from the dash line.
   - **Enemy Repulsion:** Repel from any enemy within danger radius (`150` u for Chasers/Dashers, `190` u for Brutes), scaled quadratically as distance shrinks. Bias repulsion tangentially so the bot circles *around* threats rather than backing into a corner.
   - **Wall & Pillar Clearance:** Gentle repulsion from arena borders (`margin 55`) and pillars so bots don't trap themselves.
3. **P2 — Triangle Integrity & Formation Anchor:**
   - Compute a dynamic ideal anchor point for Bot 2 (left flank) and Bot 3 (right flank) relative to Player 1's position and facing/movement direction (or relative to the centroid of nearby threats):
     - Target side length: `~0.58 × maxLength` in **Balanced** mode, `~0.35 × maxLength` in **Regroup** mode.
   - **Strain Rescue:** If any stream attached to this bot is over `0.78 × maxLength` or snapped, strongly pull toward the paired janitor to prevent snapping or restore the stream immediately.
   - **Line-of-Sight Clearance:** If a stream attached to this bot is blocked by an obstacle, add a lateral sidestep around the blocking pillar to restore line of sight.
4. **P3 — Tactical Sweeping (Offense):**
   - Identify the highest-priority threat (nearest enemy threatening a janitor, or an active Brute).
   - Bias the bot's anchor position so the stream between `Player 1 ↔ Bot` or `Bot 2 ↔ Bot 3` sweeps *across* the approaching enemy's path (positioning on the opposite flank of the threat relative to the teammate).
   - Against Brutes: maintain stream contact by strafing alongside the Brute at safe distance (`~140–220` u) until washed away.
5. **P4 — Opportunistic Power-Up Pickup:**
   - If a floor power-up is within `240` u, no enemy is blocking the path, it is not on a warning train track, and grabbing it won't overstretch any stream beyond `0.85 × maxLength`, steer to collect it.

---

## 6. Technical Architecture & Optimization

### 6.1 Tech Stack

- **TypeScript** (`strict: true`, `noUncheckedIndexedAccess: true`, zero `any`).
- **Three.js** (3D WebGL renderer — the only runtime dependency).
- **Vite** (dev server & production bundler).
- **Vitest** (unit tests for simulation, geometry, waves, power-ups, trains, and bot AI).
- **ESLint + Prettier** (consistent formatting and lint rules).
- Scripts: `npm run dev`, `npm run build`, `npm test`, `npm run lint`.

### 6.2 Module Architecture (Strict One-Way Dependencies)

```
  input (Pointer Lock + WASD)  ──┐
                                 ├──▶  simulation (pure TS, 60 Hz)  ──▶  render3d (Three.js)
  ai (Bot 2 & Bot 3 steering)  ──┘                                   ├──▶ hud (HTML/Canvas2D minimap)
                                                                     └──▶ audio (Web Audio synth)
```

- `simulation` (`config/`, `math/`, `world/`, `enemies/`, `systems/`) and `ai/` MUST NEVER import `three`, `window`, `document`, or call `Math.random()` directly (inject `Random` for deterministic tests).
- `render3d/` only reads `World`, `Game` phase, and player camera yaw/pitch; it never mutates game state.

### 6.3 Proposed File Layout

Keep files focused, single-responsibility, and concise (target `< 180` lines per file, functions `< 35` lines):

```
src/
  main.ts                     bootstraps app, binds loop, input, 3D renderer, HUD, audio
  Game.ts                     phase state machine (title / playing / paused / gameOver), death-cam delay
  GameLoop.ts                 fixed 60 Hz simulation accumulator + rAF render + FPS tracker
  config/
    index.ts                  core tunables (arena, player, laser, obstacles, train, 3D scale, camera)
    enemies.ts                enemy stats & dash timings
    waves.ts                  5 scripted onboarding waves + endless formula
    powerups.ts               power-up durations, factors, drop rules
    ai.ts                     bot steering weights, safety margins, formation distances
  math/
    vec2.ts                   2D vector math
    geometry.ts               point-to-segment distance, circle overlap, segment-circle intersection
    angles.ts                 angle helpers & shortest-arc turning
    random.ts                 Random type + deterministic seeded PRNG
  world/
    World.ts, Player.ts, Enemy.ts, Laser.ts, Obstacle.ts, Powerup.ts, Splash.ts, Train.ts, Wave.ts
    generateObstacles.ts      fair pillar placement with track & center clearance
  enemies/
    EnemyBehavior.ts, SeekBehavior.ts, DashBehavior.ts, nearestPlayer.ts, steerAround.ts, createEnemy.ts
  ai/
    botController.ts          orchestrates Bot 2 & Bot 3 decisions, exposes debug intent
    avoidance.ts              train evasion, dasher dodge, enemy/wall/pillar repulsion
    formation.ts              triangle anchor calculation, strain rescue, LOS clearance
    tactics.ts                threat sweeping, brute soaking, safe power-up pickup
  systems/
    step.ts                   ordered 11-step simulation tick (§2.8)
    modifiers.ts, movePlayers.ts, updateEnemies.ts, buildLasers.ts, updateLasers.ts
    updateTrain.ts, checkContacts.ts, removeWashedEnemies.ts, keepOutOfObstacles.ts, tidyUp.ts
    powerups/                 collectPowerups.ts, applyPowerup.ts, placePowerups.ts
    waves/                    planWave.ts, runWaves.ts, spawnPoint.ts
  input/
    FpsInput.ts               Pointer Lock, camera yaw/pitch, camera-relative WASD, blur handling
  render3d/
    SceneManager.ts           WebGLRenderer, camera, lighting, resize, quality/DPR cap
    coord.ts                  2D logical ↔ 3D meter conversion helpers
    HallBuilder.ts            procedural Hlavák hall: floor texture, walls, entrances, vaulted roof, light shafts
    ObstacleMeshes.ts         recycling bin, palm planter, coffee kiosk meshes (pooled/rebuilt per run)
    CharacterMeshes.ts        procedural janitors (bots) & 3 enemy types with animations + Brute HP bar
    StreamMeshes.ts           3D sanitizer beams + InstancedMesh foam bubbles + strain/cut/snap visuals
    PowerupMeshes.ts          3D floor tokens with icons & light pillars
    TrainMesh.ts              3-car train + animated red track warning lights
    SplashPool.ts             pooled 3D foam burst particles (InstancedMesh)
    Viewmodel.ts              first-person dual-nozzle sanitizer sprayer with walk bob & nozzle glow
    DeathCam.ts               smooth transition to elevated 3rd-person view on caught janitor
  hud/
    HudController.ts          manages DOM departure-board overlays (title, HUD, pause, shift over, announcements, debug)
    MinimapRenderer.ts        Canvas2D tactical radar rotating with player facing
    ThreatIndicators.ts       off-screen threat chevrons & 3D-projected teammate markers
  audio/
    SoundEngine.ts            Web Audio API procedural synthesizer + event diffing from World state
tests/
  geometry.test.ts
  lasers.test.ts
  waves.test.ts
  powerups.test.ts
  trains.test.ts
  botAi.test.ts               verifies train evasion, dash dodge, triangle maintenance, obstacle avoidance
  gameFlow.test.ts            same-step tie-breaker, death delay, restart
```

### 6.4 Performance & Optimization Requirements

Target a rock-solid **60+ FPS** on integrated GPUs with zero garbage-collection hitches:

1. **Zero Per-Frame Allocations in Hot Paths:** Reuse pre-allocated `THREE.Vector3`, `THREE.Matrix4`, `THREE.Quaternion`, and `THREE.Color` instances inside `render3d/` update loops. Never call `new THREE.Mesh()` or `new THREE.Geometry()` inside `render()`.
2. **Object Pooling & Instancing:**
   - Use `THREE.InstancedMesh` for stream foam bubbles and foam wash-away splash particles.
   - Pool enemy meshes by `EnemyKind` (deactivate/hide instead of creating/destroying on every spawn/kill).
   - Reuse the static hall geometry and procedural `CanvasTexture`s across restarts; only reposition/swap the `≤ 7` obstacle meshes on a new shift so restarts are instantaneous.
3. **Renderer Hygiene:**
   - Cap pixel ratio: `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))`.
   - Use lightweight shadows (1 directional skylight shadow map at `1024×1024` or cheap ground contact shadow discs under characters/furniture) and simple matte/toon materials (`MeshStandardMaterial` with low roughness/metalness or `MeshLambertMaterial`) to minimize fragment shader cost.
   - Share geometries and materials across identical entities.
   - Pause rendering/simulation cleanly when tab is hidden (`visibilitychange`) or game is paused.

---

## 7. Milestones & Verification Gates

Implement incrementally. At the end of each milestone, **`npm test`, `npm run lint`, and `npm run build` must all pass cleanly**.

| #  | Milestone                        | Done When                                                                                              |
| -- | -------------------------------- | ------------------------------------------------------------------------------------------------------ |
| M1 | Project setup & Core Simulation  | Vite + TS + Three.js + Vitest + ESLint configured; pure 2D-plane simulation (`world/`, `systems/`, `enemies/`, `waves/`, `powerups/`, `trains/`) complete and passing unit tests. |
| M2 | 3D Hall, FPS Controls & Viewmodel| Procedural Praha hlavní nádraží hall renders at 60 FPS; Pointer Lock WASD + mouse look feels smooth; player moves with collision against pillars and arena walls; dual-nozzle viewmodel visible. |
| M3 | Allied Bot AI & 3D Streams       | Bots 2 & 3 maintain the triangle, avoid obstacles/enemies/trains, and respond to Regroup toggle; 3D streams render all 4 states (working, strained, cut, snapped) with animated foam; `botAi.test.ts` passes. |
| M4 | Enemies, Waves, Power-ups, Trains| All 3 enemy types with distinct 3D models, animations, Dasher telegraph, and Brute dryness bar; 3D power-ups; 3-car train with track warning lights; pooled 3D foam bursts. |
| M5 | Spatial UX, HUD & Audio          | Rotating tactical minimap, through-wall teammate badges, off-screen threat chevrons, departure-board screens (Title, HUD, Pause, Shift Over, Debug), 1.4 s elevated Death Cam, and procedural Web Audio. |
| M6 | Polish, Playability & Profiling  | Playtest verification of waves 1–6+; tune bot responsiveness, camera feel, and visual readability; verify zero console errors, zero hot-path leaks, instant restarts, and passing lint/test/build. |

---

## 8. Agent Engineering Guidelines

1. **No magic numbers:** Every speed, distance, weight, duration, and color palette constant belongs in `src/config/` or a dedicated palette module.
2. **Keep simulation pure:** Never leak Three.js types or DOM globals into `src/systems/`, `src/world/`, `src/enemies/`, or `src/ai/`.
3. **Favor readability over cleverness:** Small functions, clear naming, explicit interfaces, zero `any`, zero silent `catch` blocks.
4. **Verify visually and programmatically:** Run `npm test`, `npm run lint`, and `npm run build` after major changes, and test the live game in a browser (checking title screen, pointer lock, bot movement, wave 1–4 progression, minimap, pause, and restart).
