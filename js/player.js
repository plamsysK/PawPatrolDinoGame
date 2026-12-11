/*
  player.js
  The hero the player controls: running, jumping, animation and abilities.

  Movement feel:
   - smooth speed-up / slow-down (ACCELERATION / FRICTION in config.js),
   - hold jump for a high jump, tap for a small hop (JUMP_CUT),
   - "coyote time": you can still jump just after running off a ledge,
   - "jump buffer": a jump pressed just before landing still happens.

  Speed and jump height come from the hero's stats (characters.js).

  Abilities (X):
   water  - Marshall sprays water drops that cool lava
   net    - Chase throws a net
   shovel - Rubble swings his shovel and breaks cracked rocks in front
   glide  - Skye: double jump + hold X or jump while falling to glide
   call   - Rex sends out a dino-call wave that breaks cracked rocks
*/

Game.Player = (function () {
  const C = Game.config;

  /**
   * Creates the hero standing on the start block.
   * start = { x, y } top-left of the start block (pixels).
   */
  function Player(hero, start) {
    this.hero = hero;
    this.w = C.PLAYER_W;
    this.h = C.PLAYER_H;
    this.runSpeed = C.RUN_SPEED_BASE + hero.stats.speed * C.RUN_SPEED_PER_POINT;
    this.jumpSpeed = C.JUMP_SPEED_BASE + hero.stats.jump * C.JUMP_SPEED_PER_POINT;
    this.maxAirJumps = hero.ability.type === 'glide' ? 1 : 0; // Skye's double jump
    this.reset(start);
  }

  /** Puts the hero back on the start block with all timers cleared. */
  Player.prototype.reset = function (start) {
    const T = C.TILE;
    this.x = start.x + (T - this.w) / 2;
    this.y = start.y + T - this.h;      // feet on the bottom of the start block
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;                    // 1 = right, -1 = left
    this.onGround = false;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumpCut = false;
    this.airJumps = 0;
    this.gliding = false;
    this.cooldown = 0;                  // seconds until the ability can be used again
    this.swing = 0;                     // shovel swing animation time left
    this.squash = 0;                    // landing squash (1 = just landed)
    this.runTime = 0;                   // drives the running bounce
    this.invincible = 0;                // blinking time after a respawn
  };

  /** True while any jump key is held. */
  function jumpHeld(input) {
    return input.isDown('jump') || input.isDown('up');
  }

  /** Reads input, moves the hero and uses the ability. */
  Player.prototype.update = function (dt, world) {
    const input = Game.input;
    const wasOnGround = this.onGround;

    // ---- Left / right ----
    let dir = 0;
    if (input.isDown('left')) dir -= 1;
    if (input.isDown('right')) dir += 1;
    if (dir !== 0) {
      this.facing = dir;
      const target = dir * this.runSpeed;
      const step = C.ACCELERATION * dt;
      this.vx = this.vx < target ? Math.min(this.vx + step, target) : Math.max(this.vx - step, target);
    } else {
      // Slow down (less in the air, so jumps keep their speed).
      const step = C.FRICTION * dt * (this.onGround ? 1 : 0.3);
      this.vx = Math.abs(this.vx) <= step ? 0 : this.vx - Math.sign(this.vx) * step;
    }

    // ---- Jump timers ----
    this.coyote = this.onGround ? C.COYOTE_TIME : this.coyote - dt;
    if (input.wasPressed('jump') || input.wasPressed('up')) this.jumpBuffer = C.JUMP_BUFFER;
    else this.jumpBuffer -= dt;

    // ---- Jump / double jump ----
    if (this.jumpBuffer > 0 && this.coyote > 0) {
      this.vy = -this.jumpSpeed;
      this.coyote = 0;
      this.jumpBuffer = 0;
      this.jumpCut = false;
    } else if (this.jumpBuffer > 0 && !this.onGround && this.airJumps > 0) {
      this.vy = -this.jumpSpeed * 0.85;
      this.airJumps -= 1;
      this.jumpBuffer = 0;
      this.jumpCut = false;
      Game.effects.burst(world, this.x + this.w / 2, this.y + this.h, '#ffffff', 8, { speed: 120, gravity: 0, up: 0 });
    }

    // Releasing jump early makes a lower jump.
    if (!jumpHeld(input) && this.vy < 0 && !this.jumpCut) {
      this.vy *= C.JUMP_CUT;
      this.jumpCut = true;
    }

    // ---- Gravity and Skye's glide ----
    Game.physics.applyGravity(this, dt);
    this.gliding = this.hero.ability.type === 'glide' && !this.onGround && this.vy > 0 &&
      (input.isDown('ability') || jumpHeld(input));
    if (this.gliding) {
      this.vy = Math.min(this.vy, C.GLIDE_FALL_SPEED);
      if (Math.random() < dt * 20) {
        world.addEffect(new Game.effects.Particle(this.x + this.w / 2 - this.facing * 30,
          this.y + 20 + Math.random() * 20, -this.facing * 60, 0, '#ffd6ec', 4, 0.4, 0));
      }
    }

    // ---- Move and collide ----
    Game.physics.moveAndCollide(this, world.level, dt);

    // Landing: squash + a little dust, refill the double jump.
    if (this.onGround && !wasOnGround) {
      this.squash = 1;
      this.airJumps = this.maxAirJumps;
      Game.effects.burst(world, this.x + this.w / 2, this.y + this.h, '#d9c29b', 6,
        { speed: 100, size: 5, life: 0.35, up: 40 });
    }
    if (this.onGround) this.airJumps = this.maxAirJumps;

    // ---- Ability ----
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (input.wasPressed('ability') && this.cooldown <= 0) this.useAbility(world);

    // ---- Animation timers ----
    this.swing = Math.max(0, this.swing - dt);
    this.squash = Math.max(0, this.squash - dt * 6);
    this.invincible = Math.max(0, this.invincible - dt);
    this.runTime += dt * Math.abs(this.vx) / this.runSpeed;
  };

  /** Runs the hero's special ability (see the list at the top of the file). */
  Player.prototype.useAbility = function (world) {
    const type = this.hero.ability.type;
    const cx = this.x + this.w / 2;
    const front = this.facing > 0 ? this.x + this.w : this.x;
    this.cooldown = this.hero.ability.cooldown;

    if (type === 'water') {
      // A spray of drops from the water cannon, spreading a little.
      for (let i = 0; i < 10; i++) {
        world.addEffect(new Game.effects.WaterDrop(front, this.y + 22,
          this.facing * (300 + Math.random() * 220), -160 + Math.random() * 140));
      }
    } else if (type === 'net') {
      world.addEffect(new Game.effects.Net(front, this.y + 24, this.facing));
    } else if (type === 'shovel') {
      this.swing = 0.25;
      this.dig(world);
    } else if (type === 'call') {
      world.addEffect(new Game.effects.DinoCall(cx, this.y + this.h / 2));
    }
    // 'glide' has no button action: it works while X or jump is held (see update).
  };

  /** Rubble's shovel: breaks cracked rocks right in front (and in front of the feet). */
  Player.prototype.dig = function (world) {
    const T = C.TILE;
    const reachX = this.facing > 0 ? this.x + this.w + 20 : this.x - 20;
    const col = Math.floor(reachX / T);
    const rows = [
      Math.floor(this.y / T),
      Math.floor((this.y + this.h - 1) / T),
      Math.floor((this.y + this.h + 4) / T)   // the block below-in-front
    ];
    rows.forEach((row) => {
      if (world.level.breakRock(col, row)) {
        Game.effects.burst(world, col * T + T / 2, row * T + T / 2, '#a08a6e', 12, { speed: 220 });
      }
    });
  };

  /** Draws the shovel swinging in front of Rubble. */
  function drawShovel(ctx, player, x, y) {
    const t = 1 - player.swing / 0.25;              // 0 -> 1 during the swing
    const angle = (-1.4 + t * 2.2) * player.facing;
    ctx.save();
    ctx.translate(x + player.facing * 18, y - 34);
    ctx.rotate(angle);
    ctx.fillStyle = '#7a4a1c';                      // handle
    ctx.fillRect(-2, -36, 5, 36);
    ctx.fillStyle = '#b0b7bf';                      // blade
    ctx.fillRect(-7, -48, 15, 14);
    ctx.restore();
  }

  /** Draws the hero with bounce, squash/stretch and facing direction. */
  Player.prototype.draw = function (ctx, cam) {
    // Blink while invincible after a respawn.
    if (this.invincible > 0 && Math.floor(this.invincible * 12) % 2 === 0) return;

    const D = C.PLAYER_DRAW;
    const footX = Math.round(this.x + this.w / 2 - cam.x);
    const footY = Math.round(this.y + this.h - cam.y); // pup pictures end at the paws (no empty space below)

    let sx = 1, sy = 1, bob = 0, tilt = 0;
    if (this.onGround && Math.abs(this.vx) > 20) {
      // Running: small hop and rock back and forth.
      bob = -Math.abs(Math.sin(this.runTime * 9)) * 6;
      tilt = Math.sin(this.runTime * 9) * 0.06;
    } else if (!this.onGround) {
      // In the air: stretch when going up, lean when falling.
      if (this.vy < 0) { sx = 0.94; sy = 1.06; }
      tilt = this.gliding ? 0.1 * this.facing : 0;
    }
    if (this.squash > 0) {
      sx += 0.14 * this.squash;
      sy -= 0.14 * this.squash;
    }

    ctx.save();
    ctx.translate(footX, footY + bob);
    ctx.rotate(tilt);
    ctx.scale(sx * this.facing, sy);               // negative X scale = face left
    Game.assets.drawImage(ctx, this.hero.image, -D / 2, -D, D, D, false);
    ctx.restore();

    if (this.swing > 0) drawShovel(ctx, this, footX, footY);
  };

  return Player;
})();
