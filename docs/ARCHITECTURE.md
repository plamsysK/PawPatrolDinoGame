# Developer guide / Ръководство за разработчици

How the game is built, and how to change or extend it.
Read this first, then the header comment at the top of each file: every file
explains its purpose, its public functions and how other files use it.

- Player-facing description: [README](../README.md)
- Plan and progress: [Development plan](DEVELOPMENT_PLAN.md)
- Images: [Images guide](../images/README.md)

---

## 1. Big picture

- **Plain JavaScript, no build.** `index.html` loads every file with a classic
  `<script>` tag. The game works from GitHub Pages and when `index.html` is
  opened straight from disk (no server, no modules, no npm).
- **One global namespace: `Game`.** Every file adds one part to it, for example
  `Game.config`, `Game.input`, `Game.screens.menu`, `Game.levels.level3`.
- **One `<canvas>`.** All drawing uses **960×540 game coordinates**.
  `main.js` scales them to the real screen size (and `devicePixelRatio`), so
  text and images stay sharp. Never use real screen pixels in game code.
- **Tiles are 48 px.** Level maps are text rows: one character = one tile.
- **Everything is in Bulgarian** for the player. Code, comments and docs are in English.
- **Child-friendly rules:** no robots, no small enemies, nobody gets hurt.
  Bosses are *calmed* (Spinosaurus) or *caught* (Humdinger), never defeated.

## 2. Files and load order

The order of the `<script>` tags in `index.html` matters: a file may only use
what was loaded before it **at load time**. (Inside functions that run later,
any module can be used.)

| Order | File | Gives | What it does |
|---|---|---|---|
| 1 | `js/config.js` | `Game.config` | All numbers: sizes, physics, speeds, timers, colors, `VERSION`. |
| 2 | `js/texts.js` | `Game.texts` | Every Bulgarian text of the game. |
| 3 | `js/characters.js` | `Game.characters` | The 5 pups: stats, colors, image, ability. |
| 4 | `js/input.js` | `Game.input` | Keyboard, mouse and touch → actions. |
| 5 | `js/touch.js` | `Game.touch` | Big HTML touch buttons beside the game on phones/tablets. |
| 6 | `js/assets.js` | `Game.assets` | Image loading, placeholders for missing images. |
| 7 | `js/draw.js` | `Game.draw` | Outlined pixel text, word wrap, panels, paw prints. |
| 8 | `js/save.js` | `Game.save` | Per-pup progress in `sessionStorage`. |
| 9 | `js/tiles.js` | `Game.Level` | Parses a level map; draws every block type. |
| 10 | `js/physics.js` | `Game.physics` | Gravity and tile collisions. |
| 11 | `js/camera.js` | `Game.Camera` | Side-scrolling camera. |
| 12 | `js/effects.js` | `Game.effects` | Particles, water, net, dino-call wave, flying eggs. |
| 13 | `js/player.js` | `Game.Player` | The pup: running, jumping, abilities, getting hurt. |
| 14 | `js/entities/*.js` | `Game.items`, `Game.helpers`, `Game.hazards`, `Game.boss`, `Game.humdinger` | Things in a level. |
| 15 | `js/hud.js` | `Game.hud` | Top bar, radio box, boss bar, key hints. |
| 16 | `js/levels/*.js` | `Game.levels.*` | Level definitions (data only). |
| 17 | `js/screens/*.js` | `Game.screens.*`, `Game.help` | The screens. |
| 18 | `js/main.js` | – | Starts everything and runs the game loop. Always last. |

## 3. The game loop and screens (`js/main.js`)

- `requestAnimationFrame` calls `frame()` about 60 times per second.
  `dt` (seconds since the last frame) is capped by `MAX_DT`, so a lag spike
  never breaks the physics.
- Every frame: `screen.update(dt)` (logic), then `render()` (drawing only),
  then `Game.input.endFrame()` (clears one-frame events such as `wasPressed`).
- **Safety net:** `update` and `render` are wrapped in `try/catch`. An error
  never freezes the game: it is shown as a red bar
  „ГРЕШКА: … (ESC - НАЗАД)“ at the bottom, and Esc leaves the broken screen.
  If a player reports a bug, ask for the text in that red bar.

### Screen interface

Every screen is an object in `Game.screens`:

```js
Game.screens.example = {
  enter(data) {},   // called once when the screen opens (data from changeScreen)
  update(dt) {},    // game logic; read Game.input here
  draw(ctx) {},     // drawing only, in 960x540 coordinates
  onBlur() {}       // optional: the window lost focus (game.js pauses)
};
```

Switch screens with `Game.changeScreen('name', data)` (short fade-in).

### Screen flow

```
menu ──H──> help ──Esc──> menu
 │
 └─СТАРТ─> select (choose a pup)
             ├─ new pup ─────────> game {level:'test'} (training) ─> mission level1
             └─ has progress ────> levels (level select)
                                      └─> mission {level} ─> game {level}
game: complete ─> mission {next level} | levels | win (after the final level)
      game over ─> try again (new session) | Esc ─> Game.backFromLevel()
win ──Enter──> menu   ──Esc──> levels
```

`Game.backFromLevel()` goes to the level select, or to the hero selection when
the pup has no unlocked levels yet.

### Global helpers in main.js

| Function | Use |
|---|---|
| `Game.changeScreen(name, data)` | Open another screen. Also sets `Game.currentScreenName`. |
| `Game.backFromLevel()` | One step back out of a level / mission. |
| `Game.newSession(hero)` | New game: `Game.session = { hero, lives, coins, score }`. |
| `Game.setCursor('pointer' \| 'default')` | Mouse cursor over the canvas. |

## 4. Input (`js/input.js`, `js/touch.js`)

Screens never read raw keys. Keys become **actions**:

| Action | Keys | Touch button |
|---|---|---|
| `left` / `right` | ← → / A D | ◀ ▶ |
| `up` / `down` | ↑ ↓ / W S (↑/W also jump) | – |
| `jump` | Space | СКОК |
| `ability` | X / K | УМЕНИЕ |
| `confirm` | Enter | ENTER |
| `back` | Esc / Backspace | ESC |
| `pause` | P | – (ESC opens the pause menu) |
| `help` | H | – |

- `Game.input.isDown(action)` – held now (movement, variable jump height, Rubble's charge).
- `Game.input.wasPressed(action)` – pressed in this frame only (menus, jump start).
- `Game.input.pointer`, `pointerIn(x,y,w,h)`, `clickedIn(x,y,w,h)` – mouse or tap, in game coordinates.
- `Game.input.press(action)` / `release(action)` – used by the touch buttons, so a
  button behaves exactly like a key.

**Touch devices** (`pointer: coarse` or `maxTouchPoints > 0`, or the first finger
tap) get two columns of HTML buttons beside the game (`main.js resize()` makes
room for them). In-level buttons hide outside the game screen. A phone held
upright shows „ЗАВЪРТИ ТЕЛЕФОНА“.

## 5. A level: the `game` screen (`js/screens/game.js`)

`enter({ level })` builds a **world** from the level definition:
`world.level` (`Game.Level`), `world.player`, items, helpers, hazards, the boss,
effects. `update(dt)` runs one **mode** at a time:

| Mode | What happens |
|---|---|
| `play` | Normal play: timer, hero, helpers, items, dangers, boss fight. |
| `scene` | Level 2: Humdinger's short scene (the hero waits). |
| `bossEnd` | The boss is calm/caught: Timi or Ryder talks, then `complete`. |
| `complete` | Mission complete panel; records and unlocks are saved. |
| `gameover` | No lives left. |
| `trainingDone` | End of the training, then level 1. |

On top of the mode, `paused` shows the pause menu (P / Esc) or the help page.
The world stands still while paused. The game also pauses when the window loses focus.

**Mission check:** all eggs (`level.totalEggs`) + the baby dino brought to Timi
(levels 1–3), or the boss calmed/caught (levels 4–5).

## 6. Level definitions (`js/levels/*.js`)

A level is plain data in `Game.levels.<id>`. All fields:

| Field | Type | Meaning |
|---|---|---|
| `number` | number | Level number in the HUD (0 for training). |
| `name` | string | Bulgarian name in capitals, e.g. `'ПЛАЖЪТ'`. |
| `theme` | string | Look of the level: `beach`, `jungle`, `cave` (dark), `volcano`, `sunset`. |
| `map` | string[] | The text map (see below). Rows are padded with air. |
| `next` | string | Id of the next level (unlocked when this one is done). |
| `training` | bool | Training level: no timer, no lives lost, ends at the `E` sign. |
| `mission` | string | Ryder's mission text on the mission screen. |
| `radio` | string | Short radio message when the level starts. |
| `hints` | array | Glachka's hints, left to right: a string or a list of strings per `G`. |
| `babyImage`, `babyName` | string | Which lost baby (image name in assets.js; text for `{baby}`). |
| `movers` | array | Moving platforms `{ col, row, w, dx, dy, speed, wait }` (see hazards.js). |
| `sceneCol` | number | Level 2: column where Humdinger's scene starts. |
| `boss` | string | `'spinosaurus'` or `'humdinger'`. |
| `arena` | object | Boss arena: `from`, `to` (free columns); Humdinger also `groundRow`, `perches`, `ground`. |
| `chase` | object | Level 5: `stops` (columns where Humdinger waits), `drops` (eggs he drops). |
| `texts` | object | Overrides of `Game.texts` keys for this level (`bossName`, `gateOpen`, `gateClosed`, `bossStart`, `bossCalm`, `calmPlus`, `completeBoss`). |
| `bossIcon` | string | Icon of the boss bar (`'heart'` default, `'badge'` for Humdinger). |
| `endTime` | number | Seconds of the boss ending before the mission complete panel. |
| `final` | bool | The last level: the win screen comes after it. |

Text placeholders: `{hero}` (pup name), `{eggs}` (number of eggs), `{baby}` (`babyName`).

### Map characters

The full, authoritative legend is at the top of `js/tiles.js`. Short version:

```
.  air          #  ground        S  stone         C  cracked rock (breakable)
L  lava         W  sea water     X  thorn bush    P/Y/B  paw block: coin / egg / badge
@  hero start   o  coin          e  egg           T  triceratops checkpoint
b  lost baby    F  Timi (finish) E  end sign      G  Glachka hint
K  falling rock H  Humdinger     J  fire jet      Z  boss          D  boss gate
```

### Level design rules

- Every egg must be reachable by **every** pup without an ability
  (the weakest jump is about 2.5 blocks; Rubble/Rex jump about 121 px).
- Floating platforms need **at least 2 blocks of room underneath**, so pups can walk under them.
- Reach high platforms with **1-block steps**.
- Test every new level with **Rubble** (the weakest jumper).

### How to add a level

1. Copy a level file, e.g. `js/levels/level3.js` → `level6.js`; set `Game.levels.level6`.
2. Draw the map, set `number`, `name`, `theme`, `mission`, `radio`, `hints`.
3. Set `next: 'level6'` in the level before it (and move `final` if needed).
4. Add `'level6'` to `ORDER` in `js/save.js` (the level select reads it).
5. Add the `<script>` tag in `index.html` (before the screens), raise `?v=N`.

## 7. Characters and abilities

`js/characters.js` holds the 5 pups. Each has `id`, `name`, `image` (asset name),
`color`/`colorLight` (card and HUD colors), `female` (not used by the code yet), `stats` (`speed`, `jump`, `skill`, 1–4) and
`ability` (`type`, `cooldown`, `name`, `description`). The behaviour of each ability type is in
`js/player.js` (and its effects in `js/effects.js`):

| Pup | Ability | Effect |
|---|---|---|
| Маршал | ВОДНА СТРУЯ | Cools lava to stone for a while, puts out fire, makes a boss dizzy. |
| Чейс | МРЕЖА | Net: grabs far coins/eggs, slows/stuns a boss. |
| Ръбъл | ТОПКА-ЧУК | Hold X to charge, release: rolling wrecking ball breaks rocks, hits bosses hard. |
| Скай | ПОЛЕТ | Double jump and slow glide. |
| Рекс | ДИНО ЗОВ | Wave: breaks cracked rocks, stuns a boss. |

## 8. Bosses

Both bosses share one interface, so `game.js` treats them the same way:

| Member | Meaning |
|---|---|
| `wake()` | Start the fight (the hero entered the arena). |
| `isActive()`, `isHarmful()`, `isStunned()`, `isCalm()` | State checks. |
| `stun()` | Ability hit: dizzy for a while. |
| `calmHit(amount)` | Jump on the back / wrecking ball: one more heart / catch. |
| `backToStart()` | Reset after the hero loses a life. |
| `dangerBoxes()` | Rectangles that hurt the hero (waves, tail, mud balls…). |
| `x, y, w, h, footY, calm, max` | Position, size, progress (`calm` of `max`). |

- **Spinosaurus** (`js/entities/boss.js`, level 4): stomps (ground wave), charges,
  swipes her tail; dizzy after hitting the wall. 3 hearts calm her.
- **Humdinger** (`js/entities/humdinger.js`, level 5): `Runner` is the chase
  (waits, laughs, runs, drops eggs with „ОПА!“); `Boss` hops between 2 platforms,
  throws mud balls (`MudBall` falls through platforms), rests on the ground every
  few hops. 5 catches. Afterwards mama Spinosaurus (`SpinoMom` in helpers.js) gets her eggs.

## 9. Saving and versions

- `js/save.js` keeps, **per pup**: unlocked levels and the best score of every level,
  plus the last chosen pup. It uses `sessionStorage`: progress is gone when the tab closes.
- Every save carries `Game.config.VERSION`, read from the `?v=N` of `config.js`'s
  script tag. A save from another version is thrown away.
- **Before every release raise `?v=N` in every line of `index.html`.** Browsers then
  load the new files instead of cached ones (images too, see `assets.js`).

## 10. Texts

All player texts live in `js/texts.js` (never write Bulgarian text in game code).
Levels can override some keys with their `texts` field. Use capital letters for
short labels and buttons (easy for children to read). The pixel font is
„Press Start 2P“ (Google Fonts); all text is drawn through `Game.draw.text`,
which also stretches letters 5% taller (`TEXT_STRETCH_Y` in config.js).

## 11. Images

See [images/README.md](../images/README.md). Sprites are 256×256 PNG, transparent,
facing right. Register a new image in `js/assets.js` (`name: 'path'`) and draw it
with `Game.assets.drawImage(ctx, name, x, y, w, h, flip)`. A missing image is
replaced by a placeholder, so the game never breaks. Tiles, items and level
backgrounds are drawn in code.

## 12. Testing

There is no test framework (and no Node/Python on the dev machine). Tests are
small HTML pages run in **headless Edge**:

```
msedge --headless=new --disable-gpu --allow-file-access-from-files ^
       --virtual-time-budget=15000 --dump-dom file:///C:/path/test.html
```

- A test page sets `<base href="file:///…/DinoGame/">`, loads the game scripts
  (without `main.js`), stubs `Game.changeScreen`, `Game.newSession`,
  `Game.backFromLevel`, `Game.setCursor`, fakes `Game.input.isDown/wasPressed`,
  then calls `Game.screens.game.enter/update/draw` frame by frame and writes
  results into a `<pre>`.
- `--screenshot=out.png --window-size=960,540` (run with `Start-Process -Wait`)
  gives a picture; `--dump-dom` prints the results.
- In `--dump-dom` mode the browser draws almost no animation frames: drive
  `update(dt)` yourself instead of waiting for the game loop.
- For touch, fake `navigator.maxTouchPoints` and send `PointerEvent`s with
  `pointerType: 'touch'`.

Manual checks before a release: play each level with Rubble; try the pause menu;
check a phone in the browser's device mode (F12 → Ctrl+Shift+M, landscape).

## 13. Conventions

- Every file starts with a header comment; every function has a `/** … */` comment.
- Comments and docs: English, short sentences.
- Numbers go in `config.js`, texts in `texts.js`, level data in `js/levels/`.
- Keep the game child-friendly (see section 1).
- Git: one commit per finished step, clear message, push to `main`;
  raise `?v=N` before each push. GitHub Pages serves `main` automatically:
  https://plamsysk.github.io/PawPatrolDinoGame/
