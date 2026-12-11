/*
  screens/game.js
  The gameplay screen. Runs one level:
   - the hero, the map, items (coins, eggs), paw blocks and the badge,
   - helpers: triceratops checkpoint, lost baby T. rex, Timi at the finish,
   - dangers (lava, sea water, falling out), lives, timer and score,
   - Ryder's radio messages, the "mission complete" and "game over" panels.
   - the training level: no timer, no lives lost, the „КРАЙ“ sign opens level 1.

  Opened with: Game.changeScreen('game', { level: 'level1' })
  Lives, coins and score live in Game.session (they carry over between levels).
*/

Game.screens = Game.screens || {};

Game.screens.game = (function () {
  const C = Game.config;
  const MAX_EFFECTS = 400;   // safety limit for particles and effects
  const TRAIL_DELAY = 18;    // the baby walks this many hero steps behind

  // The world shared with the player and the effects.
  const world = {
    level: null,
    player: null,
    effects: [],
    items: [],
    checkpoints: [],
    baby: null,
    timi: null,
    sign: null,          // end sign „КРАЙ“ (training level only)
    /** Adds an effect (particle, water drop, net, wave...). */
    addEffect(effect) {
      if (this.effects.length < MAX_EFFECTS) this.effects.push(effect);
    },
    /** Collects every item within radius r of (x, y) – used by Chase's net. */
    collectAt(x, y, r) {
      this.items.forEach((item) => {
        if (!item.collected && Math.hypot(item.x + item.w / 2 - x, item.y + item.h / 2 - y) < r + item.w / 2) {
          collect(item);
        }
      });
    }
  };

  let def = null;            // level definition (js/levels/*.js)
  let camera = null;
  let mode = 'play';         // 'play' | 'complete' | 'gameover' | 'trainingDone'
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

  // ---------- Small helpers ----------

  /** Replaces {hero} and {eggs} in a level text. */
  function fillText(text) {
    return text.replace('{hero}', Game.session.hero.name).replace(/\{eggs\}/g, world.level.totalEggs);
  }

  function showMessage(text, seconds) {
    message = { text, time: seconds || 2 };
  }

  function showRadio(text) {
    radio = { text, time: C.RADIO_TIME };
  }

  /** Floating "+points" text. */
  function floatText(x, y, text, color) {
    world.addEffect(new Game.effects.FloatText(x, y, text, color));
  }

  /** Adds paw coins; every COINS_FOR_LIFE coins give an extra life. */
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

  /** Counts one more egg; tells the player when all eggs are found. */
  function addEgg(x, y) {
    eggs += 1;
    Game.session.score += C.SCORE.egg;
    floatText(x, y, '+' + C.SCORE.egg, '#ffffff');
    Game.effects.burst(world, x, y, '#fff3d6', 10, { speed: 160, gravity: 200 });
    if (eggs === world.level.totalEggs) showRadio(Game.texts.allEggs);
  }

  /** Picks up an item lying in the level. */
  function collect(item) {
    if (item.collected) return;
    item.collected = true;
    const x = item.x + item.w / 2;
    const y = item.y + item.h / 2;
    if (item.type === 'coin') addCoins(1, x, y);
    else if (item.type === 'egg') addEgg(x, y);
  }

  /** The hero hit a paw block from below: let out what is inside. */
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
   */
  function resetTrail(from) {
    const p = world.player;
    trail = [];
    const pos = from || { x: p.x + p.w / 2, y: p.y + p.h };
    for (let i = 0; i <= TRAIL_DELAY; i++) trail.push({ x: pos.x, y: pos.y });
  }

  /** Puts the hero back at the last checkpoint. */
  function respawn(text) {
    const p = world.player;
    p.reset(respawnPoint);
    p.invincible = 1.2;
    resetTrail();
    if (world.baby && world.baby.following) world.baby.follow(trail[0]);
    camera.follow(p, world.level, 0, true);
    showMessage(text, 1.5);
  }

  /** Loses a life (or the game, when no lives are left). */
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

  /** Lava or sea water touched: the badge bounces you out, otherwise a life is lost. */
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

  /** Mission done: add the bonus points and show the summary. */
  function completeLevel() {
    mode = 'complete';
    screenTime = 0;
    world.timi.happy = 99;
    const timeBonus = Math.ceil(timeLeft) * C.SCORE.timeBonus;
    Game.session.score += C.SCORE.baby + timeBonus;
    summary = { eggs, coins: levelCoins, baby: C.SCORE.baby, timeBonus, total: Game.session.score };
    Game.effects.burst(world, world.timi.footX, world.timi.footY - 120, '#ffd23f', 40, { speed: 300 });
  }

  // ---------- Update parts ----------

  /** Checks items, checkpoints, the baby and Timi against the hero. */
  function updateHelpers(dt) {
    const p = world.player;
    const overlaps = Game.physics.overlaps;

    world.items.forEach((item) => {
      item.update(dt);
      if (!item.collected && overlaps(p, item)) collect(item);
    });
    world.items = world.items.filter((item) => !item.collected);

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
        showRadio(Game.texts.babyFound);
        Game.effects.burst(world, baby.footX, baby.footY - 40, '#ffd23f', 16, { speed: 180 });
      }
      if (baby.following) {
        const last = trail[trail.length - 1];
        const feet = { x: p.x + p.w / 2, y: p.y + p.h };
        if (Math.hypot(feet.x - last.x, feet.y - last.y) > 2) {
          trail.push(feet);
          if (trail.length > TRAIL_DELAY + 1) trail.shift();
        }
        baby.follow(trail[0]);
      }
    }

    // Timi at the finish checks the mission.
    const timi = world.timi;
    if (timi) {
      timi.update(dt);
      if (overlaps(p, timi)) {
        if (baby && baby.following && eggs >= world.level.totalEggs) {
          completeLevel();
        } else if (!timiTalking) {
          const missing = world.level.totalEggs - eggs;
          showMessage(baby && !baby.following ? Game.texts.timiNeedBaby : Game.texts.timiNeedEggs + missing, 2.5);
        }
        timiTalking = true;
      } else {
        timiTalking = false;
      }
    }
  }

  // ---------- Drawing ----------

  /** Beach background: sky, sun, sea with waves, a far volcano island and palm trees. */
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

  /** One palm tree with its foot at (x, y). */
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

  /** Clouds that move slowly. */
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

  /** Repeating hills for the jungle background (parallax). */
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

  /** Jungle background (used by levels without the beach theme). */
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

  /** Big message in the middle of the screen. */
  function drawMessage(ctx) {
    if (!message) return;
    ctx.save();
    ctx.font = '16px ' + C.FONT_FAMILY;
    const w = ctx.measureText(message.text).width + 48;
    ctx.restore();
    Game.draw.panel(ctx, (C.WIDTH - w) / 2, 170, w, 50, 'rgba(29,43,83,0.9)', C.COLORS.yellow, 3, 10);
    Game.draw.text(ctx, message.text, C.WIDTH / 2, 196,
      { size: 16, align: 'center', baseline: 'middle', color: C.COLORS.yellow, outlineWidth: 2 });
  }

  /** "Mission complete" panel with the points. */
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
      [Game.texts.completeBaby, '+' + s.baby],
      [Game.texts.completeTime, '+' + s.timeBonus],
      [Game.texts.completeTotal, String(s.total)]
    ];
    rows.forEach(([label, value], i) => {
      const y = py + 84 + i * 34;
      const last = i === rows.length - 1;
      Game.draw.text(ctx, label, px + 40, y, { size: last ? 16 : 8, color: last ? C.COLORS.yellow : C.COLORS.white });
      Game.draw.text(ctx, value, px + pw - 40, y, { size: last ? 16 : 8, align: 'right', color: last ? C.COLORS.yellow : C.COLORS.white });
    });
    if (!def.next) {
      Game.draw.text(ctx, Game.texts.comingSoon, C.WIDTH / 2, py + ph - 60,
        { size: 8, align: 'center', color: '#7fb2ff' });
    }
    if (Math.floor(screenTime * 2) % 2 === 0) {
      Game.draw.text(ctx, Game.texts.completeNext, C.WIDTH / 2, py + ph - 32,
        { size: 8, align: 'center', color: C.COLORS.yellow });
    }
  }

  /** "Game over" panel. */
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

  return {
    /** Gives access to the world (used by tests and for debugging in the console). */
    getWorld() {
      return world;
    },

    /** data.level = id of the level in Game.levels (default 'level1'). */
    enter(data) {
      def = Game.levels[(data && data.level) || 'level1'];
      world.level = new Game.Level(def);
      world.player = new Game.Player(Game.session.hero, world.level.start);
      world.effects = [];
      world.items = [];
      world.checkpoints = [];
      world.baby = null;
      world.timi = null;
      world.sign = null;

      // Create the things placed on the map.
      world.level.spawns.forEach((s) => {
        if (s.type === 'coin' || s.type === 'egg') world.items.push(new Game.items.Item(s.type, s.col, s.row));
        else if (s.type === 'checkpoint') world.checkpoints.push(new Game.helpers.Checkpoint(s.col, s.row));
        else if (s.type === 'baby') world.baby = new Game.helpers.BabyDino(s.col, s.row);
        else if (s.type === 'timi') world.timi = new Game.helpers.Timi(s.col, s.row);
        else if (s.type === 'sign') world.sign = new Game.helpers.EndSign(s.col, s.row);
      });

      camera = new Game.Camera();
      camera.follow(world.player, world.level, 0, true);
      mode = 'play';
      eggs = 0;
      levelCoins = 0;
      hasBadge = false;
      timeLeft = C.LEVEL_TIME;
      respawnPoint = world.level.start;
      timiTalking = false;
      message = null;
      summary = null;
      screenTime = 0;
      resetTrail();
      showRadio(fillText(def.radio));
    },

    /** Game logic for one frame. */
    update(dt) {
      const input = Game.input;
      screenTime += dt;
      world.level.update(dt);
      world.effects = world.effects.filter((e) => e.update(dt, world));

      if (mode === 'complete') {
        world.timi.update(dt);
        if (input.wasPressed('confirm') || input.wasPressed('jump')) {
          if (def.next) Game.changeScreen('mission', { level: def.next });
          else Game.changeScreen('select');
        }
        return;
      }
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
      if (mode === 'gameover') {
        if (input.wasPressed('confirm') || input.wasPressed('jump')) {
          Game.newSession(Game.session.hero);
          Game.changeScreen('mission', { level: 'level1' });
        } else if (input.wasPressed('back')) {
          Game.changeScreen('menu');
        }
        return;
      }

      if (input.wasPressed('back')) {
        Game.changeScreen('menu');
        return;
      }

      // Timer (not in the training)
      if (!def.training) timeLeft -= dt;
      if (timeLeft <= 0) {
        timeLeft = C.LEVEL_TIME;
        loseLife(Game.texts.timeUp);
        if (mode !== 'play') return;
      }

      // Hero
      const p = world.player;
      p.update(dt, world);
      if (p.bumped) openPawBlock(p.bumped.col, p.bumped.row);

      updateHelpers(dt);
      if (mode !== 'play') return;

      // Training: passing the end sign finishes it.
      if (world.sign && p.x + p.w / 2 >= world.sign.x) {
        mode = 'trainingDone';
        finishTimer = 2.5;
        showMessage(Game.texts.trainingDone, 3);
        Game.effects.burst(world, world.sign.x + C.TILE / 2, world.sign.y, '#ffd23f', 30, { speed: 260 });
        return;
      }

      // Dangers
      if (p.invincible <= 0 && Game.physics.touchesHazard(p, world.level)) hitDanger();
      else if (p.y > world.level.height + 100) fellOut();

      // Message timers
      if (message && (message.time -= dt) <= 0) message = null;
      if (radio && (radio.time -= dt) <= 0) radio = null;

      camera.follow(p, world.level, dt, false);
    },

    /** Draws the world, the HUD and the panels. */
    draw(ctx) {
      if (world.level.theme === 'beach') drawBeach(ctx);
      else drawJungle(ctx);

      world.level.draw(ctx, camera);
      if (world.timi) world.timi.draw(ctx, camera);
      if (world.sign) world.sign.draw(ctx, camera);
      world.checkpoints.forEach((cp) => cp.draw(ctx, camera));
      world.items.forEach((item) => item.draw(ctx, camera));
      if (world.baby) world.baby.draw(ctx, camera);
      if (mode !== 'gameover') world.player.draw(ctx, camera);
      world.effects.forEach((e) => e.draw(ctx, camera));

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
        radio: mode === 'play' && radio ? radio.text : null
      });
      if (mode === 'play' || mode === 'trainingDone') drawMessage(ctx);
      if (mode === 'complete') drawComplete(ctx);
      if (mode === 'gameover') drawGameOver(ctx);
    }
  };
})();
