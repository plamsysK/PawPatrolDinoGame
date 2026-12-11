/*
  screens/game.js
  The gameplay screen. Phase 2: the training level with one hero.
  It owns the "world" (level, player, effects), checks dangers,
  moves the camera and draws everything plus a small HUD.

  Opened with: Game.changeScreen('game', { hero })
*/

Game.screens = Game.screens || {};

Game.screens.game = (function () {
  const MAX_EFFECTS = 400; // safety limit for particles and effects

  // The world shared with the player and the effects.
  const world = {
    level: null,
    player: null,
    effects: [],
    /** Adds an effect (particle, water drop, net, wave...). */
    addEffect(effect) {
      if (this.effects.length < MAX_EFFECTS) this.effects.push(effect);
    }
  };

  let camera = null;
  let message = null;      // { text, time } shown in the middle of the screen
  let finished = false;    // true after reaching the end sign
  let finishTimer = 0;     // seconds until we go back after finishing

  /** Shows a big message for a few seconds. */
  function showMessage(text, seconds) {
    message = { text, time: seconds };
  }

  /** Puts the hero back at the start after touching lava or falling. */
  function respawn() {
    const p = world.player;
    Game.effects.burst(world, p.x + p.w / 2, p.y + p.h / 2, '#ff9b3d', 16, { speed: 200 });
    p.reset(world.level.start);
    p.invincible = 1.2;
    camera.follow(p, world.level, 0, true);
    showMessage(Game.texts.ouch, 1.2);
  }

  // ---------- Background ----------

  /** Draws a repeating row of hills/mountains for the parallax background. */
  function drawHills(ctx, offset, baseY, height, width, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, Game.config.HEIGHT);
    const start = -((offset % width) + width) % width - width;
    for (let x = start; x < Game.config.WIDTH + width; x += width) {
      ctx.lineTo(x, baseY);
      ctx.lineTo(x + width * 0.5, baseY - height);
      ctx.lineTo(x + width, baseY);
    }
    ctx.lineTo(Game.config.WIDTH, Game.config.HEIGHT);
    ctx.closePath();
    ctx.fill();
  }

  /** Sky, clouds, a far volcano and green hills that move slower than the level. */
  function drawBackground(ctx) {
    const W = Game.config.WIDTH;
    const H = Game.config.HEIGHT;
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#6ec3f2');
    sky.addColorStop(1, '#d8f1ff');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Clouds (move very slowly)
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 5; i++) {
      const x = ((i * 260 - camera.x * 0.1) % (W + 200) + W + 200) % (W + 200) - 100;
      const y = 50 + (i % 3) * 40;
      ctx.fillRect(x, y, 90, 18);
      ctx.fillRect(x + 18, y - 12, 54, 14);
    }

    // Far volcano with a lava top
    const vx = 620 - camera.x * 0.15;
    ctx.fillStyle = '#7d6a8c';
    ctx.beginPath();
    ctx.moveTo(vx - 200, 380);
    ctx.lineTo(vx - 40, 180);
    ctx.lineTo(vx + 40, 180);
    ctx.lineTo(vx + 200, 380);
    ctx.fill();
    ctx.fillStyle = '#ff7b1c';
    ctx.fillRect(vx - 40, 176, 80, 8);

    drawHills(ctx, camera.x * 0.3, 400, 110, 320, '#8fbf7a');
    drawHills(ctx, camera.x * 0.5, 440, 70, 220, '#5e9e4e');
  }

  // ---------- HUD ----------

  /** Hero panel (top-left), ability panel (top-right) and controls hint. */
  function drawHud(ctx) {
    const C = Game.config;
    const p = world.player;
    const hero = p.hero;

    // Hero portrait, name and level name
    Game.draw.panel(ctx, 12, 10, 250, 56, 'rgba(0,0,0,0.45)', hero.color, 3, 8);
    Game.assets.drawImage(ctx, hero.image, 16, 12, 52, 52);
    Game.draw.text(ctx, hero.name, 74, 20, { size: 16, outlineWidth: 2 });
    Game.draw.text(ctx, world.level.name, 74, 44, { size: 8, color: C.COLORS.yellow });

    // Ability name and a bar: recharge time, or charge level while Rubble charges
    const bx = C.WIDTH - 262;
    Game.draw.panel(ctx, bx, 10, 250, 56, 'rgba(0,0,0,0.45)', hero.color, 3, 8);
    Game.draw.text(ctx, 'X: ' + hero.ability.name, bx + 12, 20, { size: 8, color: C.COLORS.yellow });
    const bar = p.abilityBar();
    const ready = bar.value;
    ctx.fillStyle = '#222';
    ctx.fillRect(bx + 12, 38, 226, 14);
    ctx.fillStyle = bar.charging ? (ready >= 1 ? '#ffd23f' : '#ff9b3d') : (ready >= 1 ? '#7ad957' : '#ffb300');
    ctx.fillRect(bx + 12, 38, 226 * ready, 14);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx + 12, 38, 226, 14);

    // Controls hint
    Game.draw.text(ctx, Game.texts.gameHint, C.WIDTH / 2, C.HEIGHT - 20,
      { size: 8, align: 'center', outlineWidth: 2 });
  }

  /** Big message in the middle of the screen. */
  function drawMessage(ctx) {
    if (!message) return;
    const C = Game.config;
    ctx.save();
    ctx.font = '16px ' + C.FONT_FAMILY;
    const w = ctx.measureText(message.text).width + 48;
    ctx.restore();
    Game.draw.panel(ctx, (C.WIDTH - w) / 2, 150, w, 50, 'rgba(29,43,83,0.9)', C.COLORS.yellow, 3, 10);
    Game.draw.text(ctx, message.text, C.WIDTH / 2, 176,
      { size: 16, align: 'center', baseline: 'middle', color: C.COLORS.yellow, outlineWidth: 2 });
  }

  return {
    /** Gives access to the world (used by tests and for debugging in the console). */
    getWorld() {
      return world;
    },

    /** data.hero = the chosen hero; data.level = level id (default: 'test'). */
    enter(data) {
      const hero = (data && data.hero) || Game.characters[0];
      const levelDef = Game.levels[(data && data.level) || 'test'];
      world.level = new Game.Level(levelDef);
      world.player = new Game.Player(hero, world.level.start);
      world.effects = [];
      camera = new Game.Camera();
      camera.follow(world.player, world.level, 0, true);
      message = null;
      finished = false;
      finishTimer = 0;
    },

    /** Game logic for one frame. */
    update(dt) {
      if (Game.input.wasPressed('back')) {
        Game.changeScreen('select');
        return;
      }

      const p = world.player;
      world.level.update(dt);
      p.update(dt, world);

      // Update effects and drop the finished ones.
      world.effects = world.effects.filter((e) => e.update(dt, world));

      // Dangers: lava or falling out of the level.
      if (p.invincible <= 0 && Game.physics.touchesLava(p, world.level)) respawn();
      else if (p.y > world.level.height + 100) respawn();

      // Reaching the end sign finishes the training.
      const end = world.level.end;
      if (end && !finished && p.x + p.w / 2 >= end.x) {
        finished = true;
        finishTimer = 3;
        showMessage(Game.texts.testDone, 3);
        Game.effects.burst(world, end.x + 24, end.y, '#ffd23f', 30, { speed: 260 });
      }
      if (finished) {
        finishTimer -= dt;
        if (finishTimer <= 0) { Game.changeScreen('select'); return; }
      }

      if (message) {
        message.time -= dt;
        if (message.time <= 0) message = null;
      }

      camera.follow(p, world.level, dt, false);
    },

    /** Draws the world and the HUD. */
    draw(ctx) {
      drawBackground(ctx);
      world.level.draw(ctx, camera);
      world.player.draw(ctx, camera);
      world.effects.forEach((e) => e.draw(ctx, camera));
      drawHud(ctx);
      drawMessage(ctx);
    }
  };
})();
