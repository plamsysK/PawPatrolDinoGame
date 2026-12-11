# Development Plan

## 1. Goals

- A simple, retro 2D platformer in Bulgarian.
- 1 player, 5 playable heroes, 5 levels, final boss.
- Runs on GitHub Pages with no build step.
- Clean, commented code that is easy to change.

## 2. Technology

| Choice | Reason |
|--------|--------|
| HTML5 Canvas 2D | Simple, fast, works in every browser. |
| Plain JavaScript (classic `<script>` tags) | No build tools. Works on GitHub Pages and when `index.html` is opened directly. |
| Fixed internal resolution **960×540**, scaled to the window | Crisp pixel look on any screen. |
| Tile size **48 px** | Fits the 256 px sprites when drawn at ~72–96 px. |
| Levels as text maps | Easy to read and edit by hand. |
| localStorage | Saves unlocked levels and best score. |

## 3. Code structure

```
index.html
css/style.css
js/
  main.js            Game loop (update + draw), screen manager
  config.js          Constants: sizes, gravity, speeds
  input.js           Keyboard input
  assets.js          Image loading + fallback placeholders
  texts.js           All Bulgarian texts in one place
  characters.js      Hero stats and abilities
  physics.js         Gravity and tile collisions
  camera.js          Side-scrolling camera
  player.js          Player movement, jump, abilities
  entities/
    enemies.js       Triceratops, pterodactyl, falling rocks, fire
    items.js         Paw coin, egg, badge, paw block
    helpers.js       Ryder radio, Timi checkpoint, Rex finish, baby dino
    boss.js          Spinosaurus
  levels/
    level1.js … level5.js   Text maps + level settings
  screens/
    menu.js          Main menu (uses backgrounds/menu.jpg)
    select.js        Hero selection (5 cards with stats)
    mission.js       Ryder gives the mission
    game.js          Gameplay + HUD
    pause.js, win.js, gameover.js
  hud.js             Lives, coins, level, timer, Ryder radio box
```

Every file starts with a header comment. Every function has a short comment.

## 4. Phases

### Phase 1 – Engine and menus
- [ ] `index.html`, canvas scaling, game loop.
- [ ] Image loader with placeholder boxes for missing images.
- [ ] Keyboard input.
- [ ] Main menu with the main screen image and a clickable „СТАРТ“.
- [ ] Hero selection screen with 5 cards (name, speed, jump, ability).
- [ ] Retro pixel font.

### Phase 2 – Player and physics
- [ ] Running, jumping, gravity, tile collisions.
- [ ] Bounce/squash animation (only one pose per hero).
- [ ] Flip the sprite left/right.
- [ ] Side-scrolling camera.
- [ ] 5 special abilities (water, net, shovel, glide, roar).

### Phase 3 – Level 1 (Плажът)
- [ ] Tiles drawn in code: grass ground, stone, breakable block, paw block.
- [ ] Paw coins, eggs, PAW Patrol badge.
- [ ] Triceratops enemy (sleeps when stomped).
- [ ] Baby T. rex to rescue, Rex at the finish.
- [ ] HUD and Ryder's radio message.
- [ ] Lives, timer, game over, level complete.

### Phase 4 – Helpers and levels 2–4
- [ ] Timi checkpoints with hints.
- [ ] Level 2 Джунглата: moving platforms, pterodactyls.
- [ ] Level 3 Пещерите: darker look, hidden paths, more stone blocks.
- [ ] Level 4 Вулканът: lava, fire, falling rocks.
- [ ] Level select of unlocked levels + save progress.

### Phase 5 – Boss (Level 5)
- [ ] Spinosaurus: walks, charges, roar shockwave to jump over.
- [ ] Health bar with 5 hits.
- [ ] Ending: the Spinosaurus calms down and swims away.
- [ ] Win screen with Ryder: „Браво, кученца!“

### Phase 6 – Polish and release
- [ ] Pause menu, "How to play" screen.
- [ ] Balance speeds, jumps and difficulty.
- [ ] Test in Chrome, Edge, Firefox.
- [ ] Enable GitHub Pages (Settings → Pages → branch `main`, folder `/`).
- [ ] Sound and music (later, optional).
- [ ] Touch controls for tablets (later, optional).

## 5. Gameplay rules

- **Lives:** 3. A hit without a badge = lose a life and restart from the last checkpoint.
- **Badge:** absorbs one hit.
- **Coins:** 100 coins = +1 life.
- **Timer:** 300 seconds per level.
- **Score:** coin 10, egg 50, sleeping dino 100, rescued baby dino 500, time bonus.
- **Enemies:** jump on a dino or use your ability → it falls asleep for 5 seconds.

## 6. Images

### Ready
| File | Used for |
|------|----------|
| characters/marshall.png, chase.png, rubble.png, skye.png, glachka.png | Playable heroes |
| helpers/ryder.png, timi.png, rex.png | Helpers |
| helpers/baby-trex.png | Lost baby dino |
| enemies/triceratops.png | Enemy |
| backgrounds/menu.jpg | Main menu |

All sprites are 256×256, transparent, facing right.
Original 1024 px images stay in `images/` as a backup.

### Still needed (placeholders drawn in code until then)
| File | Size | Priority |
|------|------|----------|
| enemies/spinosaurus.png | 512×512 | High |
| backgrounds/level1.png … level5.png | 1344×756, empty landscape | High |
| enemies/pterodactyl.png | 256×256 | Medium |
| tiles, items | 64×64 | Low (drawn in code) |

## 7. Git workflow

- Repository: https://github.com/plamsysK/PawPatrolDinoGame
- Branch: `main`.
- One commit per finished step, with a clear message.
- Commit and push only after approval.
