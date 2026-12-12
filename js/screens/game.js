/*
  screens/game.js
  The gameplay screen. Runs one level:
   - the hero, the map, items (coins, eggs), paw blocks and the badge,
   - helpers: triceratops checkpoint, the lost baby dino, Timi at the finish,
   - dangers (lava, sea water, falling out), lives, timer and score,
   - Ryder's radio messages, the "mission complete" and "game over" panels.
   - the training level: no timer, no lives lost, the „КРАЙ“ sign opens level 1.
   - moving platforms, falling rocks, Glachka's hints, the Humdinger scene,
   - saving records and unlocking the next level (js/save.js).
   - the volcano (level 4): fire jets, the egg gate and the Spinosaurus boss fight.
   - the valley (level 5): the Humdinger chase, the Humdinger boss fight, mama Spinosaurus
     gets her eggs back, then the win screen (js/screens/win.js).
     Both bosses share the same functions (see js/entities/boss.js and humdinger.js).

  Opened with: Game.changeScreen('game', { level: 'level1' })
  Lives, coins and score live in Game.session (they carry over between levels).

  ---- Flow of a level ----
  enter() builds the world from the level definition, then the screen runs a small
  state machine kept in the variable `mode`:

    'play'         normal play: hero, helpers, dangers, timer, gate and boss.
    'scene'        level 2 only: Humdinger laughs and runs away, the hero waits.
                   Goes back to 'play' when Humdinger is gone.
    'bossEnd'      levels 4 and 5: the boss is calm (or caught). Timi or Ryder talks
                   for def.endTime seconds (or until Enter), then 'complete'.
    'complete'     "Mission complete" panel with the points. Enter opens the next
                   mission, the win screen (def.final) or the level list.
    'gameover'     no lives left. Enter starts a new session on the same level.
    'trainingDone' training only: the hero passed the „КРАЙ“ sign; after a short
                   celebration Ryder gives level 1 (the 'mission' screen).

  Typical paths:
    normal level:  play -> (Timi with the baby and all eggs) -> complete
    boss level:    play -> gate opens -> boss fight -> bossEnd -> complete
    any level:     play -> last life lost -> gameover
  The pause menu (variable `paused`) sits on top of 'play', 'scene' and 'bossEnd'
  and freezes the world while it is open.

  ---- Modules used ----
    Game.Level (js/tiles.js)  map, tiles, spawns, paw blocks, the boss gate
    Game.Player, Game.Camera (js/camera.js), Game.physics (js/physics.js)
                    the hero, scrolling and collisions
    Game.boss       the Spinosaurus boss (level 4)
    Game.humdinger  Humdinger Runner (level 5 chase) and Humdinger Boss (level 5)
    Game.helpers    Timi, BabyDino, Checkpoint, Glachka, EndSign, Humdinger (scene), SpinoMom
    Game.hazards    MovingPlatform, FallingRock, FireJet
    Game.items      coins and eggs
    Game.effects    particles, float texts, item pops, flying eggs
    Game.hud        the top bar, the radio box and the boss bar
    Game.help       the "How to play" page in the pause menu
    Game.save       best scores and unlocked levels
    Game.texts      all Bulgarian texts shown on screen
    Game.session    hero, lives, coins and score of the current game

  ---- Level definition fields (js/levels/*.js) read here ----
    number, next, training, final  level number, next level id, training flag,
                                   last level (opens the win screen)
    radio, hints, babyName, babyImage  start radio text, Glachka's hints, the lost baby
    movers, sceneCol               moving platforms, column of the Humdinger scene
    boss ('spinosaurus'|'humdinger'), arena { from, to, groundRow }  the boss fight
    chase                          settings of Humdinger's run (level 5)
    texts                          level-specific texts that replace Game.texts keys
    endTime                        seconds of the 'bossEnd' talk (default C.BOSS_END_TIME)
    bossIcon                       icon of the boss bar in the HUD

  ---- Public API (Game.screens.game) ----
    enter(data)  start the level data.level
    update(dt)   game logic for one frame
    draw(ctx)    draw the world, the HUD and the panels
    onBlur()     the window lost focus: open the pause menu
    getWorld()   the world object (for tests and debugging)
*/

Game.screens = Game.screens || {};

Game.screens.game = (function () {
  const C = Game.config;
  const MAX_EFFECTS = 400;   // safety limit for particles and effects
  const TRAIL_DELAY = 18;    // the baby walks this many hero steps behind

  // The world shared with the player and the effects.
  // It is one object for the whole game; enter() refills it for every level.
  // Entities get it in their update(dt, world) calls.
  const world = {
    level: null,
    player: null,
    effects: [],
    items: [],
    checkpoints: [],
    baby: null,
    timi: null,
    sign: null,          // end sign „КРАЙ“ (training level only)
    movers: [],          // moving platforms
    rocks: [],           // falling rocks (caves)
    hints: [],           // Glachka with her hints
    humdinger: null,     // Humdinger for the short scene (level 2)
    fires: [],           // fire jets (volcano)
    boss: null,          // the boss: Spinosaurus (level 4) or Humdinger (level 5)
    runner: null,        // Humdinger running away with the eggs (level 5 chase)
    mama: null,          // mama Spinosaurus at the level 5 ending
    /**
     * Adds an effect (particle, water drop, net, wave...).
     * Effects past MAX_EFFECTS are dropped, so the game never slows down.
     * @param {object} effect  any object with update(dt, world) and draw(ctx, camera)
     */
    addEffect(effect) {
      if (this.effects.length < MAX_EFFECTS) this.effects.push(effect);
    },
    /**
     * An ability (water drop, net, dino call) reached point (x, y) with radius r.
     * Water puts out fire jets; every ability makes the boss dizzy.
     * Returns true if it hit something (then a water drop disappears).
     * @param {string} type  'water', 'net', 'call'... (only 'water' douses fires)
     * @param {number} x     world x of the ability
     * @param {number} y     world y of the ability
     * @param {number} r     radius of the ability in pixels
     * @returns {boolean}
     */
    abilityHit(type, x, y, r) {
      let hit = false;
      if (type === 'water') {
        this.fires.forEach((f) => {
          if (f.douse(x, y)) {
            hit = true;
            Game.effects.burst(this, x, y, '#e8e8e8', 6, { speed: 70, gravity: -200, life: 0.6, up: 30 });
          }
        });
      }
      const b = this.boss;
      if (b && b.isActive() && x + r > b.x && x - r < b.x + b.w && y + r > b.y && y - r < b.y + b.h) {
        if (b.stun()) hit = true;
      }
      return hit;
    },
    /**
     * Collects every item within radius r of (x, y) – used by Chase's net.
     * @param {number} x  world x of the net centre
     * @param {number} y  world y of the net centre
     * @param {number} r  net radius in pixels
     */
    collectAt(x, y, r) {
      this.items.forEach((item) => {
        if (!item.collected && Math.hypot(item.x + item.w / 2 - x, item.y + item.h / 2 - y) < r + item.w / 2) {
          collect(item);
        }
      });
    }
  };

  // ---- Level state (reset in enter()) ----
  let levelId = null;        // id of the level, e.g. 'level1'
  let def = null;            // level definition (js/levels/*.js)
  let camera = null;         // Game.Camera that scrolls the view (made in enter())
  let mode = 'play';         // 'play' | 'scene' | 'bossEnd' | 'complete' | 'gameover' | 'trainingDone' (see the file header)
  let levelStartScore = 0;   // session score when the level started (for the record)
  let finishTimer = 0;       // seconds until level 1 opens after the training
  let eggs = 0;              // eggs gathered in this level
  let levelCoins = 0;        // coins gathered in this level (for the summary)
  let hasBadge = false;      // PAW Patrol badge: saves from one hit
  let timeLeft = 0;          // seconds left on the level timer
  let respawnPoint = null;   // last checkpoint (or the level start)
  let trail = [];            // recent hero foot positions (the baby follows them)
  let timiTalking = false;   // true while the hero stands next to Timi
  let message = null;        // { text, time } big message in the middle
  let radio = null;          // { text, time } Ryder's radio message
  let summary = null;        // numbers for the "mission complete" panel
  let screenTime = 0;        // for blinking texts
  let radioSpeaker = null;   // who talks in the radio box: null = Ryder, 'timi' = Timi
  let gateTalking = false;   // true while the hero stands at the closed boss gate
  let bossFight = false;     // true once the boss fight has started
  let bossEndTimer = 0;      // seconds of Timi's talk after the boss is calm

  // ---- Pause menu (Phase 7) ----
  // P or Esc opens it while playing; it also opens by itself when the window loses focus.
  let paused = null;         // null = playing, 'menu' = pause menu, 'help' = "How to play" page
  let pauseChoice = 0;       // selected line of the pause menu
  const PAUSE_ITEMS = ['pauseResume', 'pauseHelp', 'pauseExit'];   // keys in Game.texts
  const PAUSE_BOX = { x: 300, y: 130, w: 360, h: 290 };            // pause panel, in screen pixels

  /**
   * Screen rectangle of one line of the pause menu (for drawing and mouse clicks).
   * @param {number} i  index in PAUSE_ITEMS
   * @returns {{x:number, y:number, w:number, h:number}}
   */
  function pauseItemRect(i) {
    return { x: PAUSE_BOX.x + 40, y: PAUSE_BOX.y + 80 + i * 52, w: PAUSE_BOX.w - 80, h: 40 };
  }

  /**
   * The game can only be paused while the level is running (not on the end panels).
   * @returns {boolean} true in 'play', 'scene' and 'bossEnd'
   */
  function canPause() {
    return mode === 'play' || mode === 'scene' || mode === 'bossEnd';
  }

  /** Closes the pause menu and goes back to the game. Also resets the mouse cursor. */
  function resume() {
    paused = null;
    Game.setCursor('default');
  }

  /**
   * Runs the selected line of the pause menu:
   * resume, open the "How to play" page, or leave the level (Game.backFromLevel).
   * @param {number} i  index in PAUSE_ITEMS
   */
  function choosePause(i) {
    const item = PAUSE_ITEMS[i];
    if (item === 'pauseResume') resume();
    else if (item === 'pauseHelp') paused = 'help';
    else if (item === 'pauseExit') {
      resume();
      Game.backFromLevel();
    }
  }

  /**
   * Input while the game is paused. The world does not move.
   * Keys: up/down choose a line, confirm/jump run it, pause/back resume.
   * Mouse/touch: hover selects a line, click runs it.
   * @param {object} input  Game.input
   */
  function updatePause(input) {
    if (paused === 'help') {
      // any of these closes the help page and shows the pause menu again
      if (input.wasPressed('back') || input.wasPressed('confirm') || input.wasPressed('jump') ||
          input.wasPressed('pause') || input.wasPressed('help') || input.pointer.clicked) {
        paused = 'menu';
      }
      return;
    }
    if (input.wasPressed('pause') || input.wasPressed('back')) {
      resume();
      return;
    }
    // keyboard: move the selection, wrapping around at both ends
    if (input.wasPressed('up')) pauseChoice = (pauseChoice + PAUSE_ITEMS.length - 1) % PAUSE_ITEMS.length;
    if (input.wasPressed('down')) pauseChoice = (pauseChoice + 1) % PAUSE_ITEMS.length;

    // mouse: hover selects a line, click runs it
    let over = false;
    PAUSE_ITEMS.forEach((_, i) => {
      const r = pauseItemRect(i);
      if (input.pointerIn(r.x, r.y, r.w, r.h)) {
        over = true;
        if (input.pointer.moved) pauseChoice = i;
        if (input.pointer.clicked) choosePause(i);
      }
    });
    // a click may have closed the menu already, so check `paused` again
    if (paused) Game.setCursor(over ? 'pointer' : 'default');

    if (paused && (input.wasPressed('confirm') || input.wasPressed('jump'))) choosePause(pauseChoice);
  }

  /**
   * Draws the pause menu (or the help page) over the frozen game.
   * @param {CanvasRenderingContext2D} ctx
   */
  function drawPause(ctx) {
    const C = Game.config;
    const T = Game.texts;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, C.WIDTH, C.HEIGHT);
    if (paused === 'help') {
      Game.help.draw(ctx);
      Game.draw.text(ctx, T.helpBack, C.WIDTH / 2, 506,
        { size: 8, align: 'center', color: C.COLORS.yellow, outlineWidth: 1 });
      return;
    }
    // the menu: title, one button per line (the selected one is yellow), hint at the bottom
    const b = PAUSE_BOX;
    Game.draw.panel(ctx, b.x, b.y, b.w, b.h, 'rgba(16,26,60,0.96)', '#7fb2ff', 4, 14);
    Game.draw.text(ctx, T.pauseTitle, C.WIDTH / 2, b.y + 42,
      { size: 24, align: 'center', baseline: 'middle', color: C.COLORS.yellow, outlineWidth: 3 });
    PAUSE_ITEMS.forEach((key, i) => {
      const r = pauseItemRect(i);
      const selected = i === pauseChoice;
      Game.draw.panel(ctx, r.x, r.y, r.w, r.h, selected ? '#2c5aa0' : 'rgba(255,255,255,0.08)',
        selected ? C.COLORS.yellow : 'rgba(255,255,255,0.3)', selected ? 3 : 2, 10);
      Game.draw.text(ctx, T[key], C.WIDTH / 2, r.y + r.h / 2 + 1,
        { size: 12, align: 'center', baseline: 'middle', color: selected ? C.COLORS.yellow : C.COLORS.white });
    });
    Game.draw.text(ctx, T.pauseHint, C.WIDTH / 2, b.y + b.h - 26,
      { size: 8, align: 'center', color: C.COLORS.white, outlineWidth: 1 });
  }

  // ---------- Small helpers ----------

  /**
   * Replaces {hero}, {eggs} and {baby} (the level's lost baby) in a level text.
   * Note: {hero} is replaced only once; {eggs} and {baby} everywhere.
   * @param {string} text  text with placeholders
   * @returns {string}
   */
  function fillText(text) {
    return text.replace('{hero}', Game.session.hero.name).replace(/\{eggs\}/g, world.level.totalEggs)
      .replace(/\{baby\}/g, def.babyName || 'бебето');
  }

  /**
   * A game text; a level can replace it with its own (def.texts, e.g. Humdinger texts in level 5).
   * @param {string} key  key in Game.texts / def.texts
   * @returns {string}
   */
  function levelText(key) {
    return (def.texts && def.texts[key]) || Game.texts[key];
  }

  /**
   * Shows a big message in the middle of the screen (replaces the current one).
   * @param {string} text
   * @param {number} [seconds=2]  how long it stays
   */
  function showMessage(text, seconds) {
    message = { text, time: seconds || 2 };
  }

  /**
   * Radio message from Ryder (or from speaker 'timi'), drawn by the HUD.
   * @param {string} text
   * @param {string|null} [speaker]  null = Ryder, 'timi' = Timi
   * @param {number} [seconds=C.RADIO_TIME]  how long it stays
   */
  function showRadio(text, speaker, seconds) {
    radio = { text, time: seconds || C.RADIO_TIME };
    radioSpeaker = speaker || null;
  }

  /**
   * Floating "+points" text that rises from (x, y) and fades.
   * @param {number} x  world x
   * @param {number} y  world y
   * @param {string} text
   * @param {string} color  CSS color
   */
  function floatText(x, y, text, color) {
    world.addEffect(new Game.effects.FloatText(x, y, text, color));
  }

  /**
   * Adds paw coins and their points; every COINS_FOR_LIFE coins give an extra life.
   * Changes Game.session (coins, score, lives) and levelCoins.
   * @param {number} n  number of coins
   * @param {number} x  world x for the "+points" text
   * @param {number} y  world y for the "+points" text
   */
  function addCoins(n, x, y) {
    const s = Game.session;
    s.coins += n;
    s.score += n * C.SCORE.coin;
    levelCoins += n;
    floatText(x, y, '+' + n * C.SCORE.coin, '#ffd23f');
    if (s.coins >= C.COINS_FOR_LIFE) {
      s.coins -= C.COINS_FOR_LIFE;
      s.lives += 1;
      showMessage(Game.texts.extraLife, 1.5);
    }
  }

  /**
   * Counts one more egg and its points; tells the player (radio) when all eggs are found.
   * @param {number} x  world x for the effects
   * @param {number} y  world y for the effects
   */
  function addEgg(x, y) {
    eggs += 1;
    Game.session.score += C.SCORE.egg;
    floatText(x, y, '+' + C.SCORE.egg, '#ffffff');
    Game.effects.burst(world, x, y, '#fff3d6', 10, { speed: 160, gravity: 200 });
    if (eggs === world.level.totalEggs) showRadio(Game.texts.allEggs);
  }

  /**
   * Picks up an item lying in the level (a coin or an egg). Does nothing twice.
   * The item is removed from world.items later, in updateHelpers().
   * @param {object} item  a Game.items.Item
   */
  function collect(item) {
    if (item.collected) return;
    item.collected = true;
    const x = item.x + item.w / 2;
    const y = item.y + item.h / 2;
    if (item.type === 'coin') addCoins(1, x, y);
    else if (item.type === 'egg') addEgg(x, y);
  }

  /**
   * The hero hit a paw block from below: let out what is inside
   * (a coin, an egg or the PAW Patrol badge). Empty blocks do nothing.
   * @param {number} col  tile column of the block
   * @param {number} row  tile row of the block
   */
  function openPawBlock(col, row) {
    const contents = world.level.hitPawBlock(col, row);
    if (!contents) return;
    const x = col * C.TILE + C.TILE / 2;
    const y = row * C.TILE - 10;
    world.addEffect(new Game.effects.ItemPop(x, y, contents));
    if (contents === 'coin') addCoins(1, x, y - 20);
    else if (contents === 'egg') addEgg(x, y - 20);
    else if (contents === 'badge') {
      hasBadge = true;
      showMessage(Game.texts.badgeGot, 2);
    }
  }

  /**
   * Fills the trail with one position (default: the hero's feet).
   * The baby then walks from there along the hero's new steps.
   * @param {{x:number, y:number}} [from]  start position in world pixels
   */
  function resetTrail(from) {
    const p = world.player;
    trail = [];
    const pos = from || { x: p.x + p.w / 2, y: p.y + p.h };
    for (let i = 0; i <= TRAIL_DELAY; i++) trail.push({ x: pos.x, y: pos.y });
  }

  /**
   * What the camera follows: the hero, or during the boss fight a fixed point,
   * so the whole arena (from the gate to Timi) stays on screen.
   * @returns {object} the player, or a fake box with x, y, w, h, facing
   */
  function cameraTarget() {
    const p = world.player;
    if (!bossFight) return p;
    const centerX = (def.arena.from - 1 + def.arena.to + 5) * C.TILE / 2;
    return { x: centerX - p.w / 2, y: p.y, w: p.w, h: p.h, facing: 0 };
  }

  /**
   * Puts the hero back at the last checkpoint, with a short time of safety.
   * Also brings a following baby along, resets the boss and snaps the camera.
   * @param {string} text  message shown in the middle
   */
  function respawn(text) {
    const p = world.player;
    p.reset(respawnPoint);
    p.riding = null;
    p.invincible = 1.2;
    resetTrail();
    if (world.baby && world.baby.following) world.baby.follow(trail[0]);
    if (world.boss) world.boss.backToStart();   // a fair restart of the boss fight
    camera.follow(cameraTarget(), world.level, 0, true);
    showMessage(text, 1.5);
  }

  /**
   * Loses a life (or the game, when no lives are left: mode becomes 'gameover').
   * In the training no life is lost, the hero only respawns.
   * @param {string} text  message shown after the respawn
   */
  function loseLife(text) {
    const p = world.player;
    Game.effects.burst(world, p.x + p.w / 2, p.y + p.h / 2, '#ff9b3d', 16, { speed: 200 });
    // In the training nothing is lost: just start again.
    if (def.training) { respawn(text); return; }
    Game.session.lives -= 1;
    if (Game.session.lives <= 0) {
      mode = 'gameover';
      screenTime = 0;
      return;
    }
    respawn(text);
  }

  /**
   * The hero was hurt (lava, sea water, a rock, a fire jet or the boss):
   * the badge bounces you out and is used up, otherwise a life is lost.
   */
  function hitDanger() {
    const p = world.player;
    if (hasBadge) {
      hasBadge = false;
      p.vy = -p.jumpSpeed * 1.15;
      p.invincible = C.BADGE_SAFE_TIME;
      Game.effects.burst(world, p.x + p.w / 2, p.y + p.h, '#c9ced6', 14, { speed: 200 });
      showMessage(Game.texts.badgeSaved, 1.5);
    } else {
      loseLife(Game.texts.ouch);
    }
  }

  /** Fell out of the level: the badge takes you to the checkpoint without losing a life. */
  function fellOut() {
    if (hasBadge) {
      hasBadge = false;
      respawn(Game.texts.badgeSaved);
    } else {
      loseLife(Game.texts.ouch);
    }
  }

  /**
   * True if the next level exists (is already made).
   * @returns {boolean}
   */
  function hasNextLevel() {
    return !!(def.next && Game.levels[def.next]);
  }

  /**
   * Mission done: add the bonus points, save the record, unlock the next level.
   * Switches mode to 'complete' and fills `summary` for drawComplete().
   * The record is the score earned in this level only (score - levelStartScore).
   */
  function completeLevel() {
    mode = 'complete';
    screenTime = 0;
    world.timi.happy = 99;
    const timeBonus = Math.ceil(timeLeft) * C.SCORE.timeBonus;
    // Boss level: points for calming the boss instead of the baby.
    const bonus = def.boss ? C.SCORE.boss : C.SCORE.baby;
    Game.session.score += bonus + timeBonus;
    const record = Game.save.setBest(levelId, Game.session.score - levelStartScore);
    if (def.next) Game.save.unlock(def.next);
    summary = { eggs, coins: levelCoins, baby: bonus, timeBonus, total: Game.session.score, record };
    Game.effects.burst(world, world.timi.footX, world.timi.footY - 120, '#ffd23f', 40, { speed: 300 });
  }

  // ---------- Update parts ----------

  /**
   * Checks items, checkpoints, the baby and Timi against the hero.
   * May call completeLevel() (mode becomes 'complete') when Timi is reached
   * with the baby and all eggs.
   * @param {number} dt  frame time in seconds
   */
  function updateHelpers(dt) {
    const p = world.player;
    const overlaps = Game.physics.overlaps;

    // Coins and eggs: touch to collect, then drop them from the list.
    world.items.forEach((item) => {
      item.update(dt);
      if (!item.collected && overlaps(p, item)) collect(item);
    });
    world.items = world.items.filter((item) => !item.collected);

    // Triceratops checkpoints: the first touch sets the new respawn point.
    world.checkpoints.forEach((cp) => {
      cp.update(dt);
      if (!cp.active && overlaps(p, cp)) {
        cp.activate();
        respawnPoint = cp.respawnPoint();
        showMessage(Game.texts.checkpoint, 2);
        Game.effects.burst(world, cp.footX, cp.footY - 60, '#7ad957', 20, { speed: 220 });
      }
    });

    // The baby follows the hero's path, TRAIL_DELAY steps behind.
    const baby = world.baby;
    if (baby) {
      baby.update(dt);
      if (!baby.following && overlaps(p, baby)) {
        baby.following = true;
        resetTrail({ x: baby.footX, y: baby.footY }); // the baby starts walking from its spot
        showRadio(fillText(Game.texts.babyFound));
        Game.effects.burst(world, baby.footX, baby.footY - 40, '#ffd23f', 16, { speed: 180 });
      }
      if (baby.following) {
        // Add a trail point only when the hero really moved (> 2 px), so the baby
        // stops when the hero stands still. trail[0] is the oldest point.
        const last = trail[trail.length - 1];
        const feet = { x: p.x + p.w / 2, y: p.y + p.h };
        if (Math.hypot(feet.x - last.x, feet.y - last.y) > 2) {
          trail.push(feet);
          if (trail.length > TRAIL_DELAY + 1) trail.shift();
        }
        baby.follow(trail[0]);
      }
    }

    // Timi at the finish checks the mission (in the boss level he only watches and cheers).
    const timi = world.timi;
    if (timi) {
      timi.update(dt);
      if (!def.boss && overlaps(p, timi)) {
        if (baby && baby.following && eggs >= world.level.totalEggs) {
          completeLevel();
        } else if (!timiTalking) {
          // Tell what is still missing, only once per visit (timiTalking).
          const missing = world.level.totalEggs - eggs;
          showMessage(baby && !baby.following ? fillText(Game.texts.timiNeedBaby) : Game.texts.timiNeedEggs + missing, 2.5);
        }
        timiTalking = true;
      } else {
        timiTalking = false;
      }
    }
  }

  /**
   * Moves the platforms. A hero standing on one moves together with it
   * (physics.moveAndCollide sets player.riding when the hero lands on a platform).
   * @param {number} dt  frame time in seconds
   */
  function updateMovers(dt) {
    const p = world.player;
    world.movers.forEach((m) => {
      m.update(dt);
      if (p.riding === m) {
        p.x += m.moveX;
        p.y += m.moveY;
      }
    });
  }

  /**
   * Fire jets: the flame costs a life (Marshall's water puts it out, see world.abilityHit).
   * @param {number} dt  frame time in seconds
   * @returns {boolean} true if a burning jet touched the hero (and he is not invincible)
   */
  function updateFires(dt) {
    const p = world.player;
    let burned = false;
    world.fires.forEach((f) => {
      f.update(dt);
      if (f.isDangerous() && p.invincible <= 0 && Game.physics.overlaps(p, f)) burned = true;
    });
    return burned;
  }

  /**
   * The boss gate: it opens when every egg is gathered.
   * At the closed gate a message tells how many eggs are still missing.
   * Does nothing once the fight has started (then the gate is closed behind the hero).
   */
  function updateGate() {
    const level = world.level;
    if (!level.hasClosedGate() || bossFight) return;
    if (eggs >= level.totalEggs) {
      level.openGate();
      showRadio(levelText('gateOpen'));
      const gx = level.gateCol() * C.TILE + C.TILE / 2;
      Game.effects.burst(world, gx, world.boss.footY - 70, '#ffd23f', 30, { speed: 260 });
      return;
    }
    // Still closed: talk once each time the hero walks up to the gate.
    const p = world.player;
    const atGate = p.x + p.w >= level.gateCol() * C.TILE - 6;
    if (atGate && !gateTalking) showMessage(levelText('gateClosed') + (level.totalEggs - eggs), 2.5);
    gateTalking = atGate;
  }

  /**
   * Who talks in the radio during the boss fight: Timi (Spinosaurus) or Ryder (Humdinger).
   * @returns {string|null} 'timi', or null for Ryder (see showRadio)
   */
  function bossSpeaker() {
    return def.boss === 'humdinger' ? null : 'timi';
  }

  /**
   * The boss fight: starts when the hero walks into the arena (the gate closes behind),
   * then checks the boss body and its dangers (shockwaves, tail, mud balls) against the hero.
   * Returns true if the hero was hurt.
   * A calming hit may call onCalmHit(), which can switch mode to 'bossEnd'.
   * @param {number} dt  frame time in seconds
   * @returns {boolean}
   */
  function updateBoss(dt) {
    const b = world.boss;
    const p = world.player;
    const overlaps = Game.physics.overlaps;

    // ---- Before the fight ----
    // The fight starts a little inside the arena (only after the gate was opened).
    // From then on the hero respawns at the arena entrance.
    if (!bossFight) {
      if (!world.level.hasClosedGate() && p.x > (def.arena.from + 1.5) * C.TILE) {
        bossFight = true;
        world.level.closeGate();
        respawnPoint = { x: def.arena.from * C.TILE, y: (world.level.rows - 3) * C.TILE };
        b.wake();
        showRadio(levelText('bossStart'), bossSpeaker());
      }
      b.update(dt, world);
      return false;
    }

    // ---- During the fight ----
    b.update(dt, world);
    if (!b.isActive()) return false;

    // Rubble's wrecking ball hits really hard: one hit, and the ball bounces back.
    if (p.rolling > 0 && overlaps(p, b)) {
      if (b.calmHit(p.x + p.w / 2)) onCalmHit();
      p.stopRoll(world, true);
      return false;
    }

    if (overlaps(p, b)) {
      const falling = p.vy > 0 && p.y + p.h - b.y < 30;
      if (falling) {
        // Landed on top: a hit when the boss is dizzy (or Humdinger is tired), otherwise just a bounce.
        p.vy = -p.jumpSpeed * 0.85;
        if (b.isStunned() && b.calmHit(p.x + p.w / 2)) onCalmHit();
        return false;
      }
      if (b.isHarmful() && p.invincible <= 0) return true;
    }

    // The boss's attacks (shockwaves, tail, mud balls) as boxes.
    if (p.invincible > 0) return false;
    return b.dangerBoxes().some((box) => overlaps(p, box));
  }

  /**
   * One icon of the boss bar is filled. When all are full the ending starts:
   * Timi explains (level 4), or mama Spinosaurus comes for her eggs (level 5).
   * Side effects: mode becomes 'bossEnd', bossEndTimer starts (def.endTime or
   * C.BOSS_END_TIME), and in level 5 world.mama is created off screen.
   */
  function onCalmHit() {
    const b = world.boss;
    const x = b.x + b.w / 2;
    floatText(x, b.y - 40, levelText('calmPlus'), '#ff8fb0');
    Game.effects.burst(world, x, b.y, '#ff8fb0', 16, { speed: 200 });
    if (world.timi) world.timi.happy = 1.2;
    if (b.isCalm()) {
      const endTime = def.endTime || C.BOSS_END_TIME;
      mode = 'bossEnd';
      bossEndTimer = endTime;
      message = null;
      showRadio(levelText('bossCalm'), bossSpeaker(), endTime);
      if (def.boss === 'humdinger') {
        // mama Spinosaurus walks in from the right side of the arena
        const t = C.TILE;
        world.mama = new Game.helpers.SpinoMom(world.level.width + 150, (def.arena.to - 3) * t, def.arena.groundRow * t);
      }
    }
  }

  /**
   * Level 5 ending: when mama Spinosaurus arrives, every egg flies from Humdinger's bag to her.
   * The eggs start one after the other (0.15 s apart) and land in rows of 5.
   * @param {number} dt  frame time in seconds
   */
  function updateMama(dt) {
    const mama = world.mama;
    if (!mama) return;
    const wasHere = mama.arrived;
    mama.update(dt);
    if (mama.arrived && !wasHere) {
      const b = world.boss;
      const fromX = b.x + b.w / 2;
      const fromY = b.y + 30;
      for (let i = 0; i < world.level.totalEggs; i++) {
        world.addEffect(new Game.effects.EggFly(fromX, fromY, mama.footX - 40 + (i % 5) * 18, mama.footY - 20, i * 0.15));
      }
    }
  }

  // ---------- Drawing ----------
  // Backgrounds are drawn in screen pixels. Parallax: far layers move by a small
  // part of camera.x (e.g. 0.05), near layers by a bigger part (e.g. 0.5).

  /**
   * Beach background: sky, sun, sea with waves, a far volcano island and palm trees.
   * @param {CanvasRenderingContext2D} ctx
   */
  function drawBeach(ctx) {
    const W = C.WIDTH;
    const H = C.HEIGHT;
    const sky = ctx.createLinearGradient(0, 0, 0, 340);
    sky.addColorStop(0, '#6ec3f2');
    sky.addColorStop(1, '#cdeefe');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Sun
    ctx.fillStyle = '#ffe680';
    ctx.beginPath();
    ctx.arc(820, 120, 40, 0, Math.PI * 2);
    ctx.fill();

    drawClouds(ctx);

    // Far island with a volcano on the horizon
    const ix = 700 - camera.x * 0.08;
    ctx.fillStyle = '#6f8f6a';
    ctx.beginPath();
    ctx.moveTo(ix - 220, 335);
    ctx.lineTo(ix - 60, 230);
    ctx.lineTo(ix + 10, 230);
    ctx.lineTo(ix + 200, 335);
    ctx.fill();
    ctx.fillStyle = '#ff7b1c';
    ctx.fillRect(ix - 60, 226, 70, 6);

    // Sea with moving wave lines
    ctx.fillStyle = '#2f8fd8';
    ctx.fillRect(0, 335, W, H - 335);
    ctx.fillStyle = '#5fb0ea';
    for (let row = 0; row < 5; row++) {
      const y = 350 + row * 22;
      const off = (camera.x * (0.15 + row * 0.05) + row * 40) % 80;
      for (let x = -off; x < W; x += 80) ctx.fillRect(x, y, 36, 4);
    }

    // Palm trees (closer, move faster)
    const spacing = 420;
    const off = (camera.x * 0.5) % spacing;
    for (let x = -off - 100; x < W + spacing; x += spacing) drawPalm(ctx, x, 455);
  }

  /**
   * One palm tree with its foot at (x, y): a bent trunk, five leaves and coconuts.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x  screen x of the trunk foot
   * @param {number} y  screen y of the trunk foot
   */
  function drawPalm(ctx, x, y) {
    ctx.fillStyle = '#8b5a2b';
    for (let i = 0; i < 8; i++) ctx.fillRect(x + i * 3, y - 20 - i * 18, 14, 20); // bent trunk
    const tx = x + 24;
    const ty = y - 160;
    ctx.fillStyle = '#3e8e3e';
    [[-70, 10], [70, 14], [-50, 40], [55, 42], [0, -12]].forEach(([dx, dy]) => {
      ctx.beginPath();
      ctx.ellipse(tx + dx / 2, ty + dy / 2, 44, 12, Math.atan2(dy, dx), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#6d4520';
    ctx.beginPath();
    ctx.arc(tx - 6, ty + 10, 6, 0, Math.PI * 2);
    ctx.arc(tx + 8, ty + 12, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  /**
   * Five blocky clouds that move slowly and wrap around the screen edges.
   * @param {CanvasRenderingContext2D} ctx
   */
  function drawClouds(ctx) {
    const W = C.WIDTH;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 5; i++) {
      const x = ((i * 260 - camera.x * 0.1) % (W + 200) + W + 200) % (W + 200) - 100;
      const y = 90 + (i % 3) * 40;
      ctx.fillRect(x, y, 90, 18);
      ctx.fillRect(x + 18, y - 12, 54, 14);
    }
  }

  /**
   * A row of repeating triangle hills (parallax), used by several backgrounds.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} offset  scroll offset in pixels (camera.x times the parallax factor)
   * @param {number} baseY   screen y of the hill feet
   * @param {number} height  hill height in pixels
   * @param {number} width   width of one hill in pixels
   * @param {string} color   fill color
   */
  function drawHills(ctx, offset, baseY, height, width, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, C.HEIGHT);
    const start = -((offset % width) + width) % width - width;
    for (let x = start; x < C.WIDTH + width; x += width) {
      ctx.lineTo(x, baseY);
      ctx.lineTo(x + width * 0.5, baseY - height);
      ctx.lineTo(x + width, baseY);
    }
    ctx.lineTo(C.WIDTH, C.HEIGHT);
    ctx.closePath();
    ctx.fill();
  }

  /**
   * Jungle background: sky, clouds and two rows of green hills.
   * The default for themes without their own background.
   * @param {CanvasRenderingContext2D} ctx
   */
  function drawJungle(ctx) {
    const sky = ctx.createLinearGradient(0, 0, 0, C.HEIGHT);
    sky.addColorStop(0, '#6ec3f2');
    sky.addColorStop(1, '#d8f1ff');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, C.WIDTH, C.HEIGHT);
    drawClouds(ctx);
    drawHills(ctx, camera.x * 0.3, 400, 110, 320, '#8fbf7a');
    drawHills(ctx, camera.x * 0.5, 440, 70, 220, '#5e9e4e');
  }

  /**
   * Valley at sunset (level 5): orange-pink sky, a big low sun, purple and green hills.
   * @param {CanvasRenderingContext2D} ctx
   */
  function drawSunset(ctx) {
    const sky = ctx.createLinearGradient(0, 0, 0, C.HEIGHT);
    sky.addColorStop(0, '#5b3e9e');
    sky.addColorStop(0.5, '#f08a5d');
    sky.addColorStop(1, '#ffd38a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, C.WIDTH, C.HEIGHT);
    // the setting sun (moves very slowly)
    ctx.fillStyle = '#ffe680';
    ctx.beginPath();
    ctx.arc(640 - camera.x * 0.03, 330, 70, 0, Math.PI * 2);
    ctx.fill();
    drawClouds(ctx);
    drawHills(ctx, camera.x * 0.3, 410, 120, 340, '#8a5a8f');
    drawHills(ctx, camera.x * 0.5, 450, 70, 230, '#4f8a4a');
  }

  /**
   * Cave background: dark rock walls, stalactites and glowing crystals (parallax).
   * The crystals twinkle with screenTime.
   * @param {CanvasRenderingContext2D} ctx
   */
  function drawCave(ctx) {
    const W = C.WIDTH;
    const H = C.HEIGHT;
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#2b2030');
    bg.addColorStop(1, '#16101a');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // far rock pillars
    const spacing = 260;
    const off = (camera.x * 0.2) % spacing;
    ctx.fillStyle = '#3a2d3c';
    for (let x = -off - spacing; x < W + spacing; x += spacing) {
      ctx.fillRect(x + 40, 0, 50, H);
      ctx.fillRect(x + 30, H - 60, 70, 60);
    }

    // stalactites hanging from the top (closer, move faster)
    const s2 = 140;
    const off2 = (camera.x * 0.4) % s2;
    ctx.fillStyle = '#4a3a48';
    for (let x = -off2 - s2; x < W + s2; x += s2) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 30, 0);
      ctx.lineTo(x + 15, 90 + ((x / s2) % 3) * 10);
      ctx.fill();
    }

    // glowing crystals that twinkle
    const s3 = 330;
    const off3 = (camera.x * 0.3) % s3;
    for (let x = -off3 - s3, i = 0; x < W + s3; x += s3, i++) {
      const glow = 0.5 + 0.5 * Math.sin(screenTime * 2 + i);
      ctx.fillStyle = 'rgba(120,220,255,' + (0.25 + glow * 0.35) + ')';
      ctx.beginPath();
      ctx.moveTo(x + 100, 330);
      ctx.lineTo(x + 112, 300);
      ctx.lineTo(x + 124, 330);
      ctx.fill();
      ctx.fillStyle = 'rgba(200,140,255,' + (0.25 + (1 - glow) * 0.35) + ')';
      ctx.fillRect(x + 220, 220, 8, 16);
    }
  }

  /**
   * Volcano background: a red evening sky, a big smoking volcano and glowing embers (parallax).
   * Smoke and embers are animated with screenTime.
   * @param {CanvasRenderingContext2D} ctx
   */
  function drawVolcano(ctx) {
    const W = C.WIDTH;
    const H = C.HEIGHT;
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#3a1d2b');
    sky.addColorStop(0.6, '#a8402a');
    sky.addColorStop(1, '#e27a3a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // the big volcano far away (moves very slowly)
    const vx = 560 - camera.x * 0.05;
    ctx.fillStyle = '#4a2a2a';
    ctx.beginPath();
    ctx.moveTo(vx - 380, H);
    ctx.lineTo(vx - 70, 170);
    ctx.lineTo(vx + 70, 170);
    ctx.lineTo(vx + 380, H);
    ctx.closePath();
    ctx.fill();
    // glowing lava at the top and a lava river down its side
    ctx.fillStyle = '#ff7b1c';
    ctx.fillRect(vx - 70, 164, 140, 8);
    ctx.fillStyle = 'rgba(255,123,28,0.8)';
    ctx.beginPath();
    ctx.moveTo(vx - 10, 172);
    ctx.lineTo(vx + 10, 172);
    ctx.lineTo(vx + 60, 330);
    ctx.lineTo(vx + 40, 330);
    ctx.closePath();
    ctx.fill();
    // smoke puffs rising from the top
    ctx.fillStyle = 'rgba(70,55,60,0.7)';
    for (let i = 0; i < 4; i++) {
      const k = (screenTime * 0.15 + i / 4) % 1;
      const r = 24 + k * 40;
      ctx.beginPath();
      ctx.arc(vx + Math.sin(i * 2 + k * 3) * 30, 150 - k * 140, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // closer dark hills
    drawHills(ctx, camera.x * 0.4, 470, 90, 300, '#2e1c1f');

    // embers floating up
    ctx.fillStyle = '#ffb300';
    for (let i = 0; i < 18; i++) {
      const k = (screenTime * (0.08 + (i % 5) * 0.02) + i * 0.37) % 1;
      const x = ((i * 157 - camera.x * 0.3) % W + W) % W;
      ctx.fillRect(x + Math.sin(k * 6 + i) * 10, H - k * H, 3, 3);
    }
  }

  /**
   * Cave darkness: the screen is darker away from the hero (like a lamp around the pup).
   * Clear up to 150 px from the hero, then darker up to 60% at 480 px.
   * @param {CanvasRenderingContext2D} ctx
   */
  function drawDarkness(ctx) {
    const p = world.player;
    const x = p.x + p.w / 2 - camera.x;
    const y = p.y + p.h / 2 - camera.y;
    const g = ctx.createRadialGradient(x, y, 150, x, y, 480);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.6)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, C.WIDTH, C.HEIGHT);
  }

  /**
   * Big message in the middle of the screen (see showMessage).
   * The panel width fits the text.
   * @param {CanvasRenderingContext2D} ctx
   */
  function drawMessage(ctx) {
    if (!message) return;
    // measure the text with the same font Game.draw.text uses
    ctx.save();
    ctx.font = '16px ' + C.FONT_FAMILY;
    const w = ctx.measureText(message.text).width + 48;
    ctx.restore();
    Game.draw.panel(ctx, (C.WIDTH - w) / 2, 170, w, 50, 'rgba(29,43,83,0.9)', C.COLORS.yellow, 3, 10);
    Game.draw.text(ctx, message.text, C.WIDTH / 2, 196,
      { size: 16, align: 'center', baseline: 'middle', color: C.COLORS.yellow, outlineWidth: 2 });
  }

  /**
   * "Mission complete" panel with the points from `summary`
   * (eggs, coins, baby or boss bonus, time bonus, total), a "new record" line,
   * a "coming soon" line when there is no next level yet, and a blinking hint.
   * @param {CanvasRenderingContext2D} ctx
   */
  function drawComplete(ctx) {
    const s = summary;
    const px = 230, py = 120, pw = 500, ph = 330;
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(0, 0, C.WIDTH, C.HEIGHT);
    Game.draw.panel(ctx, px, py, pw, ph, 'rgba(29,43,83,0.95)', C.COLORS.yellow, 4, 14);
    Game.draw.text(ctx, Game.texts.completeTitle, C.WIDTH / 2, py + 36,
      { size: 16, align: 'center', baseline: 'middle', color: C.COLORS.yellow, outlineWidth: 2 });
    const rows = [
      [Game.texts.completeEggs, s.eggs + ' x ' + C.SCORE.egg],
      [Game.texts.completeCoins, s.coins + ' x ' + C.SCORE.coin],
      [def.boss ? levelText('completeBoss') : Game.texts.completeBaby, '+' + s.baby],
      [Game.texts.completeTime, '+' + s.timeBonus],
      [Game.texts.completeTotal, String(s.total)]
    ];
    rows.forEach(([label, value], i) => {
      const y = py + 84 + i * 34;
      const last = i === rows.length - 1;
      Game.draw.text(ctx, label, px + 40, y, { size: last ? 16 : 8, color: last ? C.COLORS.yellow : C.COLORS.white });
      Game.draw.text(ctx, value, px + pw - 40, y, { size: last ? 16 : 8, align: 'right', color: last ? C.COLORS.yellow : C.COLORS.white });
    });
    if (s.record) {
      Game.draw.text(ctx, Game.texts.newRecord, C.WIDTH / 2, py + ph - 84,
        { size: 8, align: 'center', color: '#7ad957' });
    }
    if (!hasNextLevel() && !def.final) {
      Game.draw.text(ctx, Game.texts.comingSoon, C.WIDTH / 2, py + ph - 60,
        { size: 8, align: 'center', color: '#7fb2ff' });
    }
    if (Math.floor(screenTime * 2) % 2 === 0) {
      Game.draw.text(ctx, Game.texts.completeNext, C.WIDTH / 2, py + ph - 32,
        { size: 8, align: 'center', color: C.COLORS.yellow });
    }
  }

  /**
   * "Game over" panel: title, the hero's picture, a text and a blinking hint.
   * @param {CanvasRenderingContext2D} ctx
   */
  function drawGameOver(ctx) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, C.WIDTH, C.HEIGHT);
    Game.draw.text(ctx, Game.texts.gameOverTitle, C.WIDTH / 2, 190,
      { size: 32, align: 'center', baseline: 'middle', color: '#ff5a4f', outlineWidth: 3 });
    Game.assets.drawImage(ctx, Game.session.hero.image, C.WIDTH / 2 - 60, 230, 120, 120);
    Game.draw.text(ctx, Game.texts.gameOverText, C.WIDTH / 2, 380,
      { size: 8, align: 'center', outlineWidth: 1 });
    if (Math.floor(screenTime * 2) % 2 === 0) {
      Game.draw.text(ctx, Game.texts.gameOverHint, C.WIDTH / 2, 430,
        { size: 8, align: 'center', color: C.COLORS.yellow, outlineWidth: 1 });
    }
  }

  // ---------- Public API (called by Game.changeScreen and the main loop) ----------
  return {
    /**
     * Gives access to the world (used by tests and for debugging in the console).
     * @returns {object} the shared world object
     */
    getWorld() {
      return world;
    },

    /**
     * Starts a level: builds the map, the hero and everything placed on the map,
     * then resets all level state and plays Ryder's start radio (def.radio).
     * @param {{level?: string}} [data]  data.level = id of the level in Game.levels (default 'level1')
     */
    enter(data) {
      levelId = (data && data.level) || 'level1';
      def = Game.levels[levelId];
      world.level = new Game.Level(def);
      world.player = new Game.Player(Game.session.hero, world.level.start);
      // Empty everything left over from the previous level.
      world.effects = [];
      world.items = [];
      world.checkpoints = [];
      world.baby = null;
      world.timi = null;
      world.sign = null;
      world.rocks = [];
      world.hints = [];
      world.humdinger = null;
      world.fires = [];
      world.boss = null;
      world.runner = null;
      world.mama = null;
      world.movers = (def.movers || []).map((m) => new Game.hazards.MovingPlatform(m, world.level.theme));

      // Create the things placed on the map.
      // Glachka's hints are given out left to right from the level's hints list
      // (one entry per Glachka: a text, or a list of texts shown one after the other).
      const hintSpawns = world.level.spawns.filter((s) => s.type === 'hint').sort((a, b) => a.col - b.col);
      hintSpawns.forEach((s, i) => {
        world.hints.push(new Game.helpers.Glachka(s.col, s.row, (def.hints || [])[i] || ''));
      });
      // Every other spawn becomes its entity. A 'humdinger' spawn is the runner
      // in a chase level (def.chase), otherwise the short scene Humdinger (level 2).
      world.level.spawns.forEach((s) => {
        if (s.type === 'coin' || s.type === 'egg') world.items.push(new Game.items.Item(s.type, s.col, s.row));
        else if (s.type === 'checkpoint') world.checkpoints.push(new Game.helpers.Checkpoint(s.col, s.row));
        else if (s.type === 'baby') world.baby = new Game.helpers.BabyDino(s.col, s.row, def.babyImage);
        else if (s.type === 'timi') world.timi = new Game.helpers.Timi(s.col, s.row);
        else if (s.type === 'sign') world.sign = new Game.helpers.EndSign(s.col, s.row);
        else if (s.type === 'rock') world.rocks.push(new Game.hazards.FallingRock(s.col, s.row));
        else if (s.type === 'humdinger' && def.chase) world.runner = new Game.humdinger.Runner(s.col, s.row, def.chase);
        else if (s.type === 'humdinger') world.humdinger = new Game.helpers.Humdinger(s.col, s.row);
        else if (s.type === 'fire') world.fires.push(new Game.hazards.FireJet(s.col, s.row));
        else if (s.type === 'boss' && def.boss === 'humdinger') {
          // hidden while he is still running away with the eggs (the chase)
          world.boss = new Game.humdinger.Boss(s.col, s.row, def.arena, !!def.chase);
        } else if (s.type === 'boss') world.boss = new Game.boss.Spinosaurus(s.col, s.row, def.arena);
      });

      // Reset the level state and snap the camera to the hero.
      levelStartScore = Game.session.score;
      camera = new Game.Camera();
      camera.follow(world.player, world.level, 0, true);
      mode = 'play';
      eggs = 0;
      levelCoins = 0;
      hasBadge = false;
      timeLeft = C.LEVEL_TIME;
      respawnPoint = world.level.start;
      timiTalking = false;
      gateTalking = false;
      bossFight = false;
      bossEndTimer = 0;
      paused = null;
      pauseChoice = 0;
      message = null;
      summary = null;
      screenTime = 0;
      resetTrail();
      showRadio(fillText(def.radio));
    },

    /**
     * Game logic for one frame. First the pause menu, then the end modes
     * ('complete', 'trainingDone', 'gameover', 'bossEnd', 'scene'), each of which
     * returns early. The rest of the function is the normal 'play' frame.
     * @param {number} dt  frame time in seconds
     */
    update(dt) {
      const input = Game.input;

      // Paused: only the pause menu reacts, the world stands still (timer too).
      if (paused) {
        updatePause(input);
        return;
      }
      // P or Esc opens the pause menu (on the end panels 'back' means "leave" instead).
      if (canPause() && (input.wasPressed('pause') || input.wasPressed('back'))) {
        paused = 'menu';
        pauseChoice = 0;
        return;
      }

      // These run in every mode: the clock for blinking texts, tile animations, effects.
      screenTime += dt;
      world.level.update(dt);
      world.effects = world.effects.filter((e) => e.update(dt, world));

      // ---- Mode 'complete': the panel waits for Enter (next) or Esc (back) ----
      if (mode === 'complete') {
        world.timi.update(dt);
        if (input.wasPressed('confirm') || input.wasPressed('jump')) {
          if (hasNextLevel()) Game.changeScreen('mission', { level: def.next });
          else if (def.final) Game.changeScreen('win');   // the whole game is done!
          else Game.changeScreen('levels');
        } else if (input.wasPressed('back')) {
          Game.backFromLevel();   // one step back
        }
        return;
      }
      // ---- Mode 'trainingDone' ----
      if (mode === 'trainingDone') {
        // Short celebration, then Ryder gives the first real mission.
        camera.follow(world.player, world.level, dt, false);
        if (message && (message.time -= dt) <= 0) message = null;
        finishTimer -= dt;
        if (finishTimer <= 0 || input.wasPressed('confirm')) {
          finishTimer = Infinity;   // change the screen only once
          Game.changeScreen('mission', { level: def.next });
        }
        return;
      }
      // ---- Mode 'gameover': Enter starts a new session (full lives) on this level ----
      if (mode === 'gameover') {
        if (input.wasPressed('confirm') || input.wasPressed('jump')) {
          Game.newSession(Game.session.hero);
          Game.changeScreen('mission', { level: levelId });  // try the same level again
        } else if (input.wasPressed('back')) {
          Game.backFromLevel();
        }
        return;
      }

      // ---- Mode 'bossEnd' ----
      if (mode === 'bossEnd') {
        // The boss is calm (or caught). Timi or Ryder talks, the hero can walk around,
        // then the mission is complete.
        world.player.update(dt, world);
        world.boss.update(dt, world);
        if (world.timi) world.timi.update(dt);
        updateMama(dt);
        camera.follow(cameraTarget(), world.level, dt, false);
        bossEndTimer -= dt;
        if (radio && (radio.time -= dt) <= 0) radio = null;
        if (bossEndTimer <= 0 || input.wasPressed('confirm')) completeLevel();
        return;
      }

      // Moving platforms always move (also during the Humdinger scene).
      updateMovers(dt);

      // ---- Mode 'scene' (level 2) ----
      if (mode === 'scene') {
        // Humdinger laughs and runs away; the hero waits.
        const hd = world.humdinger;
        hd.update(dt);
        world.player.vx = 0;
        if (hd.state === 'gone') {
          mode = 'play';
          showRadio(Game.texts.humdingerRadio);
        }
        return;
      }

      // ---- Mode 'play' ----

      // Timer (not in the training). Time up costs a life and restarts the timer.
      if (!def.training) timeLeft -= dt;
      if (timeLeft <= 0) {
        timeLeft = C.LEVEL_TIME;
        loseLife(Game.texts.timeUp);
        // not 'play' any more means that was the last life: game over
        if (mode !== 'play') return;
      }

      // Hero (p.bumped is set when the head hit a paw block this frame)
      const p = world.player;
      p.update(dt, world);
      if (p.bumped) openPawBlock(p.bumped.col, p.bumped.row);

      updateHelpers(dt);
      // not 'play' any more means Timi completed the mission
      if (mode !== 'play') return;

      // Training: passing the end sign finishes it.
      if (world.sign && p.x + p.w / 2 >= world.sign.x) {
        mode = 'trainingDone';
        finishTimer = 2.5;
        showMessage(Game.texts.trainingDone, 3);
        Game.effects.burst(world, world.sign.x + C.TILE / 2, world.sign.y, '#ffd23f', 30, { speed: 260 });
        return;
      }

      // Humdinger's scene starts when the hero (standing on the ground) reaches its spot.
      const hd = world.humdinger;
      if (hd && hd.state === 'wait' && p.onGround && p.x + p.w / 2 >= def.sceneCol * C.TILE) {
        mode = 'scene';
        hd.start();
        radio = null;
        message = null;
        return;
      }

      // Glachka's hints
      world.hints.forEach((g) => g.update(dt, p));

      // Level 5 chase: Humdinger runs away; when he reaches the arena, the boss shows up there.
      const runner = world.runner;
      if (runner && !runner.isGone()) {
        runner.update(dt, world);
        if (runner.isGone()) world.boss.appear();
      }

      // Falling rocks: a hit breaks the rock, it comes back after ROCK_RESPAWN_TIME.
      let hitByRock = false;
      world.rocks.forEach((rock) => {
        rock.update(dt, world);
        if (rock.isDangerous() && p.invincible <= 0 && Game.physics.overlaps(p, rock)) {
          hitByRock = true;
          Game.effects.burst(world, rock.x + rock.w / 2, rock.y + rock.h / 2, '#8d7b68', 12, { speed: 200 });
          rock.state = 'gone';
          rock.timer = C.ROCK_RESPAWN_TIME;
        }
      });

      // Fire jets, the egg gate and the boss (levels 4 and 5)
      const burned = updateFires(dt);
      let bossHurt = false;
      if (world.boss) {
        updateGate();
        bossHurt = updateBoss(dt);
        if (mode !== 'play') return;   // the boss is calm: Timi talks now
      }

      // Dangers: one hit per frame at most (rock/fire/boss, then tile hazards, then falling out).
      if (hitByRock || burned || bossHurt) hitDanger();
      else if (p.invincible <= 0 && Game.physics.touchesHazard(p, world.level)) hitDanger();
      else if (p.y > world.level.height + 100) fellOut();

      // Message timers
      if (message && (message.time -= dt) <= 0) message = null;
      if (radio && (radio.time -= dt) <= 0) radio = null;

      camera.follow(cameraTarget(), world.level, dt, false);
    },

    /**
     * Draws the world, the HUD and the panels.
     * Order (back to front): background by theme, tiles, entities, the hero,
     * effects, rocks, cave darkness, Glachka's hints, HUD, message/end panels, pause menu.
     * @param {CanvasRenderingContext2D} ctx
     */
    draw(ctx) {
      if (world.level.theme === 'beach') drawBeach(ctx);
      else if (world.level.theme === 'cave') drawCave(ctx);
      else if (world.level.theme === 'volcano') drawVolcano(ctx);
      else if (world.level.theme === 'sunset') drawSunset(ctx);
      else drawJungle(ctx);

      // The map and everything on it (world coordinates, shifted by the camera)
      world.level.draw(ctx, camera);
      world.movers.forEach((m) => m.draw(ctx, camera));
      world.fires.forEach((f) => f.draw(ctx, camera, world.level.time));
      if (world.humdinger) world.humdinger.draw(ctx, camera);
      if (world.timi) world.timi.draw(ctx, camera);
      if (world.sign) world.sign.draw(ctx, camera);
      world.checkpoints.forEach((cp) => cp.draw(ctx, camera));
      world.items.forEach((item) => item.draw(ctx, camera));
      if (world.baby) world.baby.draw(ctx, camera);
      if (world.mama) world.mama.draw(ctx, camera);
      if (world.boss) world.boss.draw(ctx, camera);
      if (world.runner) world.runner.draw(ctx, camera);
      if (mode !== 'gameover') world.player.draw(ctx, camera);
      world.effects.forEach((e) => e.draw(ctx, camera));
      world.rocks.forEach((r) => r.draw(ctx, camera));
      if (world.level.theme === 'cave') drawDarkness(ctx);
      world.hints.forEach((g) => g.draw(ctx, camera));   // after the darkness, so hints are easy to read

      // HUD: the radio shows only in 'play' and 'bossEnd'; the boss bar only during the fight.
      Game.hud.draw(ctx, {
        player: world.player,
        lives: Game.session.lives,
        coins: Game.session.coins,
        eggs,
        totalEggs: world.level.totalEggs,
        hasBadge,
        levelNumber: def.number,
        training: !!def.training,
        timeLeft,
        radio: (mode === 'play' || mode === 'bossEnd') && radio ? radio.text : null,
        radioSpeaker,
        boss: bossFight ? { calm: world.boss.calm, max: world.boss.max, name: levelText('bossName'), icon: def.bossIcon } : null
      });
      if (mode === 'play' || mode === 'trainingDone') drawMessage(ctx);
      if (mode === 'complete') drawComplete(ctx);
      if (mode === 'gameover') drawGameOver(ctx);
      if (paused) drawPause(ctx);
    },

    /**
     * The window lost focus (another tab or app): pause, so the pup doesn't get hurt meanwhile.
     * Does nothing if already paused or on an end panel.
     */
    onBlur() {
      if (!paused && canPause()) {
        paused = 'menu';
        pauseChoice = 0;
      }
    }
  };
})();
