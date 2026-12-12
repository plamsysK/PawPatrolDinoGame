# Development Plan

## 1. Goals

- A simple, retro 2D platformer in Bulgarian.
- 1 player, 5 playable heroes, 5 levels, 2 bosses (Spinosaurus, then Humdinger).
- Runs on GitHub Pages with no build step.
- Clean, commented code that is easy to change.
- Child‑friendly: no robots, no one gets hurt.

## 2. Technology

| Choice | Reason |
|--------|--------|
| HTML5 Canvas 2D | Simple, fast, works in every browser. |
| Plain JavaScript (classic `<script>` tags) | No build tools. Works on GitHub Pages and when `index.html` is opened directly. |
| Game coordinates **960×540**, canvas drawn at full screen resolution (devicePixelRatio), 80% of the window | Sharp text and images on any monitor; `DISPLAY_SCALE` in config.js sets the size. |
| Tile size **48 px** | Fits the 256 px sprites when drawn at ~72–96 px. |
| Levels as text maps | Easy to read and edit by hand. |
| sessionStorage | Keeps unlocked levels and best scores (per pup) while the tab is open; a new game version starts fresh. |

## 3. Code structure

```
index.html
css/style.css
js/
  main.js            Game loop (update + draw), screen manager
  config.js          Constants: sizes, gravity, speeds
  input.js           Keyboard + mouse/touch input (actions: left, right, jump, ability, confirm, back, pause, help)
  touch.js           Big touch buttons in two columns beside the game (phones and tablets)
  assets.js          Image loading + fallback placeholders
  draw.js            Drawing helpers: outlined pixel text, panels, bones, paw prints
  texts.js           All Bulgarian texts in one place
  characters.js      Hero stats and abilities
  tiles.js           Level map (Game.Level) + drawing of blocks: ground, stone, cracked rock, lava
  physics.js         Gravity and tile collisions
  camera.js          Side-scrolling camera
  player.js          Player movement, jump, abilities
  effects.js         Particles, water drops, net, dino-call wave
  entities/
    hazards.js       Moving platforms, falling rocks, fire jets (thorns/lava/water are map blocks)
    items.js         Paw coin, egg, badge (items + icons)
    helpers.js       Triceratops checkpoint, baby dino, Timi finish, end sign, Glachka hints, Humdinger scene, mama Spinosaurus
    boss.js          Boss 1: the grumpy Spinosaurus (level 4)
    humdinger.js     Humdinger: the chase (runs away, drops eggs) and boss 2 – final boss (level 5)
  levels/
    test.js          Training level (after choosing a pup; leads to level 1)
    level1.js        Level 1 Плажът (done)
    level2.js        Level 2 Джунглата (done)
    level3.js        Level 3 Пещерите (done)
    level4.js        Level 4 Вулканът + Spinosaurus arena (done)
    level5.js        Level 5 Долината: chase + Humdinger arena (done)
  screens/
    menu.js          Main menu (uses backgrounds/menu.jpg)
    select.js        Hero selection (5 cards with stats)
    mission.js       Ryder gives the mission (before every level)
    levels.js        Level select (unlocked levels + records)
    game.js          Gameplay: lives, timer, dangers, mission check, pause menu, complete / game over panels
    win.js           Win screen after level 5 (Ryder, all pups, final score)
    help.js          „Как се играе“ page (from the main menu and the pause menu)
  hud.js             Lives, coins, eggs, level, timer, radio box (Ryder or Timi), boss calm bar
  save.js            Unlocked levels and records per pup, last pup (sessionStorage + game version)
```

Every file starts with a header comment (purpose, public API, how it is used).
Every function has a `/** … */` comment. The full developer guide is in [ARCHITECTURE.md](ARCHITECTURE.md).

## 4. Phases

### Phase 1 – Engine and menus ✔ done
- [x] `index.html`, canvas scaling, game loop.
- [x] Image loader with placeholder drawings for missing images.
- [x] Keyboard input.
- [x] Main menu with the main screen image and a clickable „СТАРТ“.
- [x] Hero selection screen with 5 cards (name, speed, jump, ability).
- [x] Retro pixel font.

### Phase 2 – Player and physics ✔ done
- [x] Running, jumping, gravity, tile collisions.
- [x] Bounce/squash animation (only one pose per hero).
- [x] Flip the sprite left/right.
- [x] Side-scrolling camera.
- [x] 5 special abilities (water, net, wrecking ball, glide, dino call).
- [x] Training level with gaps, platforms, lava and cracked rocks.

### Phase 3 – Level 1 (Плажът) ✔ done
- [x] Tiles drawn in code: grass ground, stone, cracked rock, paw block.
- [x] Paw coins, lost eggs, PAW Patrol badge.
- [x] Egg counter and mission check (all eggs + baby dino → level done).
- [x] Triceratops checkpoint.
- [x] Baby T. rex to rescue, Timi at the finish.
- [x] HUD and Ryder's radio message.
- [x] Lives, timer, game over, level complete.
- [x] Training level kept: played after choosing a pup (no timer, no lives lost), then level 1.
- [x] Ryder's mission screen before the level.
- [x] Sea water gaps (beach theme drawn in code).
- [x] Chase's net grabs far-away coins and eggs.

### Phase 4 – Levels 2–3 and helpers ✔ done
- [x] Glachka hint points.
- [x] Level 2 Джунглата: moving platforms, thorn bushes, short Humdinger scene stealing eggs.
- [x] Level 3 Пещерите: darker look, hidden eggs, falling rocks.
- [x] Level select of unlocked levels + save progress.
- [x] Glachka hints also in level 1; moving platforms stop 1 s at each end.
- [x] Records (best score per level) shown on the level select.

### Phase 5 – Level 4 and the grumpy Spinosaurus ✔ done
- [x] Lava pools (Marshall's water turns them to stone for a few seconds), fire jets (water puts them out).
- [x] Egg gate: all 12 eggs open the gate to the arena; the camera holds the arena in view.
- [x] Spinosaurus boss: stomps (shockwave to jump over), charges (bumps the wall and gets dizzy), tail swipe.
- [x] Calm bar with 3 hearts: jump on her back while she is dizzy, or hit her with Rubble's wrecking ball.
      Water, net and dino call make her dizzy.
- [x] Ending: she calms down; Timi explains Humdinger took her eggs (+1000 points).

### Phase 6 – Level 5 and Humdinger (final boss) ✔ done
- [x] Chase section: Humdinger runs away with an egg bag (he waits until the pup comes close).
      Right after he starts running, an egg falls out of his bag in front of the pup ("ОПА!").
- [x] Boss arena: he hops between 2 small platforms and throws mud balls (high lobs that fall through the platforms).
- [x] 5 catches: jump on him when he is tired (every 2nd hop he rests on the ground) or dizzy
      (net, water, dino call). Rubble's wrecking ball catches him at once. Boss bar at the bottom of the screen.
- [x] Ending: mama Spinosaurus walks in and all eggs fly back to her. Win screen with Ryder: „Браво, кученца!“

### Phase 7 – Polish and release (in progress)
- [x] Pause menu (P or Esc): Continue, How to play, Exit. The game also pauses when the window loses focus.
- [x] "How to play" screen: from the main menu (H or the button) and from the pause menu.
- [ ] Balance speeds, jumps and difficulty.
- [ ] Test in Chrome, Edge, Firefox.
- [x] GitHub Pages is on: https://plamsysk.github.io/PawPatrolDinoGame/
- [ ] Sound and music (later, optional).
- [x] Touch controls for phones and tablets (js/touch.js): big buttons in two columns beside the game, several fingers at once, "ЗАВЪРТИ ТЕЛЕФОНА" in portrait.
- [x] Every pup keeps its own progress (unlocked levels and records).
- [x] Text drawn 5% taller for easier reading (`TEXT_STRETCH_Y`).
- [x] Developer guide (docs/ARCHITECTURE.md) and thorough code comments.

## 5. Gameplay rules

- **Lives:** 3. A hit without a badge = lose a life and restart from the last checkpoint.
- **Dangers:** lava, fire, falling rocks, thorn bushes, boss attacks. No robots, no small enemies.
- **Badge:** absorbs one hit.
- **Coins:** 100 coins = +1 life.
- **Eggs:** each level needs a set number of eggs (shown as `🥚 3/10` in the HUD).
- **Timer:** 300 seconds per level.
- **Score:** coin 10, egg 50, rescued baby dino 500, boss calmed/caught 1000, time bonus.

## 6. Images

All images and their rules are listed in [images/README.md](../images/README.md).

- Ready: the 5 pups, Ryder, Timi, Glachka, the triceratops, the 3 baby dinos,
  Humdinger, the Spinosaurus and the main menu picture.
- Drawn in code (no image files): tiles, coins, eggs, the badge, level backgrounds
  (each level theme draws its own sky, hills and sun), effects.
- All sprites are 256×256, transparent, facing right. The originals stay in `images/` as a backup.

## 7. Git workflow

- Repository: https://github.com/plamsysK/PawPatrolDinoGame
- Branch: `main`.
- One commit per finished step, with a clear message.
- Commit and push only after approval.
- Before each push, raise the game version `?v=N` in `index.html` (all lines).
  Browsers then load the new files instead of old cached ones (images too, via `js/assets.js`).
