/*
  player.js
  The hero the player controls: running, jumping, animation and abilities.

  Movement feel:
   - smooth speed-up / slow-down (ACCELERATION / FRICTION in config.js),
   - hold jump for a high jump, tap for a small hop (JUMP_CUT),
   - "coyote time": you can still jump just after running off a ledge,
   - "jump buffer": a jump pressed just before landing still happens.

  Movement model in detail (all in update()):
   - Running: vx moves toward dir * runSpeed by ACCELERATION px/s² per second.
     With no direction held, vx slows by FRICTION px/s² on the ground and
     by only 30% of it in the air (jumps keep their speed).
     While Rubble charges, the target speed is 25% of runSpeed.
   - Coyote time: while on the ground "coyote" is refilled to COYOTE_TIME;
     in the air it counts down. A jump is allowed while coyote > 0.
   - Jump buffer: pressing jump (or up) sets "jumpBuffer" to JUMP_BUFFER; it
     counts down. A jump happens when jumpBuffer > 0 and coyote > 0, so a press
     slightly before landing still jumps on the first frame on the ground.
   - Variable jump height: a jump sets vy = -jumpSpeed. When jump/up is not
     held while moving up, vy is multiplied by JUMP_CUT once (jumpCut flag).
     Note: this also cuts other upward pushes (e.g. the wall bump of the
     wrecking ball) if jump is not held and the cut was not used yet.
   - Double jump (Skye only): maxAirJumps = 1. In the air, with no coyote
     time left, a buffered jump uses one air jump at 85% of jumpSpeed.
     Air jumps refill whenever the hero is on the ground.
   - Gravity and collisions come from js/physics.js (GRAVITY, MAX_FALL_SPEED).
     Moving platforms are passed in as world.movers.

  Speed and jump height come from the hero's stats (characters.js):
    runSpeed  = RUN_SPEED_BASE  + stats.speed * RUN_SPEED_PER_POINT
    jumpSpeed = JUMP_SPEED_BASE + stats.jump  * JUMP_SPEED_PER_POINT

  Abilities (X = input action 'ability'; type and cooldown come from
  hero.ability in characters.js):
   water - Marshall sprays water drops that cool lava
           (10 WaterDrops per press; also put out fire jets, daze bosses)
   net   - Chase throws a net
           (one Net; it picks up coins/eggs it passes and catches bosses)
   wreck - Rubble: HOLD X to charge up, RELEASE to curl into a spinning
           wrecking ball that rolls forward, smashes cracked rocks
           (and later hits bosses really hard)
           Charge takes WRECK_CHARGE_TIME; releasing early loses the charge.
           The roll lasts WRECK_ROLL_TIME at WRECK_ROLL_SPEED; input is ignored
           while rolling. A solid wall ends the roll with a small bounce back.
           The cooldown starts when the roll ends.
   glide - Skye: double jump + hold X or jump while falling to glide
           (falling speed capped at GLIDE_FALL_SPEED; no cooldown)
   call  - Rex sends out a dino-call wave that breaks cracked rocks
           (one DinoCall around Rex; also dazes bosses)
  water, net and call are one-press abilities (useAbility) with a cooldown.
  The effects themselves live in js/effects.js.

  Hurt and invincibility:
   The player has no health. js/screens/game.js decides what hurts (lava, sea,
   thorns, fire, rocks, bosses). It then either respawns the hero with reset()
   and sets invincible = 1.2 s, or (with the badge) bounces him up and sets
   invincible = BADGE_SAFE_TIME. While invincible > 0 game.js skips the danger
   checks, draw() blinks the picture, and update() counts it down.

  Fields:
   hero            entry from Game.characters (stats, ability, image)
   x, y, w, h      collision box in world pixels (top-left; PLAYER_W x PLAYER_H)
   vx, vy          speed in px/s (down is positive)
   runSpeed, jumpSpeed   from the stats (see above)
   facing          1 = right, -1 = left
   onGround        set by physics.moveAndCollide (also hitWall, bumped, riding)
   coyote, jumpBuffer    jump timers in seconds
   jumpCut         true once the current jump was cut (reset by each new jump)
   airJumps, maxAirJumps double jumps left / allowed (Skye: 1)
   gliding         Skye is gliding this frame
   cooldown        seconds until the ability works again
   charge, rolling, spin  Rubble's wrecking ball (see reset())
   squash          landing squash 0..1 (drawing only)
   runTime         running animation clock
   invincible      seconds of safety left (set by game.js)

  Public API (Game.Player):
   new Game.Player(hero, start)   create on the start block
   reset(start)                   back to a start block, timers cleared
   update(dt, world)              input, movement, abilities (once per frame)
   draw(ctx, camera)              draw the hero
   abilityBar()                   { value 0..1, charging } for the HUD
   isWreckingBall()               true while Rubble rolls
   useAbility, updateCharge, startRoll, updateRoll, stopRoll, smashAhead
                                  internal helpers of update()

  How it is used:
   js/screens/game.js creates the player, calls update() and draw() every
   frame, reads onGround / bumped / riding / rolling, and sets invincible.
   js/hud.js calls abilityBar().
   "world" must have: level, movers, addEffect().

  Input: Game.input.isDown / wasPressed with actions left, right, jump, up, ability.
  Config constants read: TILE, PLAYER_W, PLAYER_H, PLAYER_DRAW, RUN_SPEED_*,
  JUMP_SPEED_*, ACCELERATION, FRICTION, JUMP_CUT, COYOTE_TIME, JUMP_BUFFER,
  GLIDE_FALL_SPEED, WRECK_CHARGE_TIME, WRECK_ROLL_SPEED, WRECK_ROLL_TIME.
*/

Game.Player = (function () {
  const C = Game.config;

  /**
   * Creates the hero standing on the start block.
   * start = { x, y } top-left of the start block (pixels).
   * @constructor
   * @param {object} hero   entry from Game.characters
   * @param {{x:number,y:number}} start  top-left of the start block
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

  /**
   * Puts the hero back on the start block with all timers cleared.
   * The box is centered on the block, feet on the block's bottom edge.
   * Used by the constructor and by game.js on respawn (at a checkpoint).
   * @param {{x:number,y:number}} start  top-left of the block in world pixels
   */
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
    this.charge = 0;                    // Rubble: seconds X has been held (charging)
    this.rolling = 0;                   // Rubble: seconds of wrecking-ball roll left
    this.spin = 0;                      // Rubble: rotation angle of the ball
    this.squash = 0;                    // landing squash (1 = just landed)
    this.runTime = 0;                   // drives the running bounce
    this.invincible = 0;                // blinking time after a respawn
  };

  /**
   * True while any jump key is held (action 'jump' or 'up').
   * @param {object} input  Game.input
   * @returns {boolean}
   */
  function jumpHeld(input) {
    return input.isDown('jump') || input.isDown('up');
  }

  /**
   * True while Rubble is rolling as a wrecking ball (meant for bosses).
   * Note: game.js currently reads player.rolling directly.
   * @returns {boolean}
   */
  Player.prototype.isWreckingBall = function () {
    return this.rolling > 0;
  };

  /**
   * Value for the ability bar in the HUD (0..1) and whether it is charging.
   * Charging (Rubble) fills the bar; otherwise it shows the cooldown.
   * value 1 = ready (also for abilities without a cooldown, like Skye's glide).
   * @returns {{value:number, charging:boolean}}
   */
  Player.prototype.abilityBar = function () {
    if (this.charge > 0) return { value: Math.min(1, this.charge / C.WRECK_CHARGE_TIME), charging: true };
    const cd = this.hero.ability.cooldown;
    return { value: cd > 0 ? 1 - this.cooldown / cd : 1, charging: false };
  };

  /**
   * Reads input, moves the hero and uses the ability (see the movement model
   * at the top of the file). Called once per frame while the level is playing.
   * Order: cooldown -> roll or (run, jump timers, jump, jump cut, ability)
   * -> gravity and glide -> smash rocks ahead -> move and collide -> landing.
   * @param {number} dt     seconds since the last frame
   * @param {object} world  game screen state: level, movers, addEffect()
   * Side effects: changes position, speed and timers; may add effects and
   * change the map (broken rocks).
   */
  Player.prototype.update = function (dt, world) {
    const input = Game.input;
    const wasOnGround = this.onGround;
    const type = this.hero.ability.type;

    this.cooldown = Math.max(0, this.cooldown - dt);

    if (this.rolling > 0) {
      // ---- Rubble's wrecking ball: rolls forward on its own ----
      this.updateRoll(dt, world);
    } else {
      // ---- Left / right ----
      let dir = 0;
      if (input.isDown('left')) dir -= 1;
      if (input.isDown('right')) dir += 1;
      // Charging the wrecking ball makes Rubble move slowly.
      const speed = this.charge > 0 ? this.runSpeed * 0.25 : this.runSpeed;
      if (dir !== 0) {
        this.facing = dir;
        const target = dir * speed;
        const step = C.ACCELERATION * dt;
        // Move vx toward the target by at most "step", without overshooting it.
        this.vx = this.vx < target ? Math.min(this.vx + step, target) : Math.max(this.vx - step, target);
      } else {
        // Slow down (less in the air, so jumps keep their speed).
        const step = C.FRICTION * dt * (this.onGround ? 1 : 0.3);
        this.vx = Math.abs(this.vx) <= step ? 0 : this.vx - Math.sign(this.vx) * step;
      }

      // ---- Jump timers ----
      // onGround is still the value from the last frame's collision here.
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

      // ---- Ability ----
      if (type === 'wreck') this.updateCharge(dt, world);
      else if (input.wasPressed('ability') && this.cooldown <= 0) this.useAbility(world);
    }

    // ---- Gravity and Skye's glide ----
    Game.physics.applyGravity(this, dt);
    this.gliding = type === 'glide' && !this.onGround && this.vy > 0 &&
      (input.isDown('ability') || jumpHeld(input));
    if (this.gliding) {
      this.vy = Math.min(this.vy, C.GLIDE_FALL_SPEED);
      // About 20 pink sparkles per second behind Skye (chance dt * 20 per frame).
      if (Math.random() < dt * 20) {
        world.addEffect(new Game.effects.Particle(this.x + this.w / 2 - this.facing * 30,
          this.y + 20 + Math.random() * 20, -this.facing * 60, 0, '#ffd6ec', 4, 0.4, 0));
      }
    }

    // ---- Move and collide ----
    if (this.rolling > 0) this.smashAhead(dt, world); // break rocks before bumping into them
    Game.physics.moveAndCollide(this, world.level, dt, world.movers);

    // The wrecking ball bounces back from walls it cannot break.
    if (this.rolling > 0 && this.hitWall) this.stopRoll(world, true);

    // Landing: squash + a little dust, refill the double jump.
    if (this.onGround && !wasOnGround) {
      this.squash = 1;
      this.airJumps = this.maxAirJumps;
      Game.effects.burst(world, this.x + this.w / 2, this.y + this.h, '#d9c29b', 6,
        { speed: 100, size: 5, life: 0.35, up: 40 });
    }
    if (this.onGround) this.airJumps = this.maxAirJumps;

    // ---- Animation timers ----
    this.squash = Math.max(0, this.squash - dt * 6);
    this.invincible = Math.max(0, this.invincible - dt);
    // The run clock ticks faster when running faster (1 per second at full speed).
    this.runTime += dt * Math.abs(this.vx) / this.runSpeed;
  };

  /**
   * Runs a one-press ability (see the list at the top of the file).
   * Called by update() when X is pressed and the cooldown is over.
   * Effects start at the front edge of the hero, in the facing direction.
   * @param {object} world  needs addEffect()
   * Side effects: starts the cooldown, adds WaterDrop / Net / DinoCall effects.
   */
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
    } else if (type === 'call') {
      world.addEffect(new Game.effects.DinoCall(cx, this.y + this.h / 2));
    }
    // 'glide' has no button action: it works while X or jump is held (see update).
  };

  // ---------- Rubble: wrecking ball ----------

  /**
   * Hold X to charge. Release when fully charged to start rolling.
   * Releasing before the charge is full loses it (no roll, no cooldown).
   * Called every frame for Rubble instead of useAbility().
   * @param {number} dt     seconds since the last frame
   * @param {object} world  needs addEffect()
   * Side effects: changes this.charge; may call startRoll(); adds sparks.
   */
  Player.prototype.updateCharge = function (dt, world) {
    const input = Game.input;
    if (input.isDown('ability') && this.cooldown <= 0) {
      const wasFull = this.charge >= C.WRECK_CHARGE_TIME;
      this.charge = Math.min(this.charge + dt, C.WRECK_CHARGE_TIME);
      // Yellow sparks while charging; a bigger flash when fully charged.
      if (Math.random() < dt * 25) {
        world.addEffect(new Game.effects.Particle(this.x + Math.random() * this.w, this.y + this.h,
          (Math.random() - 0.5) * 60, -80 - Math.random() * 80, '#ffd23f', 4, 0.4, 200));
      }
      if (!wasFull && this.charge >= C.WRECK_CHARGE_TIME) {
        Game.effects.burst(world, this.x + this.w / 2, this.y + this.h / 2, '#ffd23f', 14, { speed: 180, gravity: 0, up: 0 });
      }
    } else if (this.charge > 0) {
      // Released: roll only if fully charged, otherwise the charge is lost.
      if (this.charge >= C.WRECK_CHARGE_TIME) this.startRoll(world);
      this.charge = 0;
    }
  };

  /**
   * Curls up into a ball and starts rolling forward (in the facing direction).
   * @param {object} world  needs addEffect() (dust burst)
   * Side effects: sets rolling = WRECK_ROLL_TIME and vx to the roll speed.
   */
  Player.prototype.startRoll = function (world) {
    this.rolling = C.WRECK_ROLL_TIME;
    this.vx = this.facing * C.WRECK_ROLL_SPEED;
    Game.effects.burst(world, this.x + this.w / 2, this.y + this.h, '#d9c29b', 10, { speed: 160, up: 60 });
  };

  /**
   * Keeps the ball rolling at full speed and spinning.
   * Used by update() instead of the normal run/jump code while rolling.
   * Spin: 18 radians per second (about 3 turns a second).
   * @param {number} dt     seconds since the last frame
   * @param {object} world  needs addEffect() (dust trail)
   * Side effects: counts down this.rolling; calls stopRoll() when it ends.
   */
  Player.prototype.updateRoll = function (dt, world) {
    this.vx = this.facing * C.WRECK_ROLL_SPEED;
    this.spin += this.facing * dt * 18;
    this.rolling -= dt;
    // Dust trail behind the ball
    if (this.onGround && Math.random() < dt * 30) {
      world.addEffect(new Game.effects.Particle(this.x + this.w / 2 - this.facing * 20, this.y + this.h - 4,
        -this.facing * 80, -40, '#d9c29b', 5, 0.35, 200));
    }
    if (this.rolling <= 0) this.stopRoll(world, false);
  };

  /**
   * Ends the roll. bump = true means it hit a wall and bounces back a little.
   * @param {object} world  needs addEffect()
   * @param {boolean} bump  true = hit a wall (bounce back and up, white puff);
   *                        false = time is over (keep 30% of the speed)
   * Side effects: clears rolling and spin, starts the ability cooldown.
   */
  Player.prototype.stopRoll = function (world, bump) {
    this.rolling = 0;
    this.spin = 0;
    this.cooldown = this.hero.ability.cooldown;
    if (bump) {
      this.vx = -this.facing * 160;
      this.vy = -260;
      Game.effects.burst(world, this.facing > 0 ? this.x + this.w : this.x, this.y + this.h / 2,
        '#ffffff', 8, { speed: 140, gravity: 0, up: 0 });
    } else {
      this.vx *= 0.3;
    }
  };

  /**
   * Breaks every cracked rock the ball is about to roll into.
   * Looks at the column just past the front edge after this frame's move
   * (+/- 4 px), for every row the hero's box covers. Runs before
   * moveAndCollide(), so the ball rolls on instead of hitting the rock.
   * @param {number} dt     seconds since the last frame
   * @param {object} world  needs level and addEffect()
   * Side effects: removes C blocks from the map, adds rock pieces.
   */
  Player.prototype.smashAhead = function (dt, world) {
    const T = C.TILE;
    const front = this.facing > 0 ? this.x + this.w + this.vx * dt + 4 : this.x + this.vx * dt - 4;
    const col = Math.floor(front / T);
    const top = Math.floor(this.y / T);
    const bottom = Math.floor((this.y + this.h - 1) / T);
    for (let row = top; row <= bottom; row++) {
      if (world.level.breakRock(col, row)) {
        Game.effects.burst(world, col * T + T / 2, row * T + T / 2, '#a08a6e', 14, { speed: 260 });
      }
    }
  };

  /**
   * Draws Rubble curled up as a spinning ball with a yellow rim.
   * The hero picture is clipped to a circle (radius 34) and rotated by spin;
   * three white motion lines trail behind.
   * @param {CanvasRenderingContext2D} ctx
   * @param {Game.Player} player
   * @param {number} cx, cy  center of the ball on screen
   */
  function drawBall(ctx, player, cx, cy) {
    const R = 34;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(player.spin);
    // the pup picture, squeezed into a round shape
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#c98a3c';
    ctx.fillRect(-R, -R, R * 2, R * 2);
    Game.assets.drawImage(ctx, player.hero.image, -R * 1.2, -R * 1.25, R * 2.4, R * 2.4, false);
    ctx.restore();
    // rim + motion lines
    ctx.save();
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const y = cy - 16 + i * 16;
      ctx.beginPath();
      ctx.moveTo(cx - player.facing * (R + 8), y);
      ctx.lineTo(cx - player.facing * (R + 28), y);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Draws the hero with bounce, squash/stretch and facing direction.
   * The picture (PLAYER_DRAW px) is bigger than the collision box and is
   * anchored at the middle of the feet, so scaling and tilting happen
   * around the paws.
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number,y:number}} cam  camera (world -> screen offset)
   */
  Player.prototype.draw = function (ctx, cam) {
    // Blink while invincible after a respawn: hidden in every other 1/12 s.
    if (this.invincible > 0 && Math.floor(this.invincible * 12) % 2 === 0) return;

    const D = C.PLAYER_DRAW;
    const footX = Math.round(this.x + this.w / 2 - cam.x);
    const footY = Math.round(this.y + this.h - cam.y); // pup pictures end at the paws (no empty space below)

    // Rubble's wrecking ball replaces the normal picture while rolling.
    if (this.rolling > 0) {
      drawBall(ctx, this, footX, footY - 34);
      return;
    }

    let sx = 1, sy = 1, bob = 0, tilt = 0, shake = 0;
    if (this.onGround && Math.abs(this.vx) > 20) {
      // Running: small hop and rock back and forth.
      bob = -Math.abs(Math.sin(this.runTime * 9)) * 6;
      tilt = Math.sin(this.runTime * 9) * 0.06;
    } else if (!this.onGround) {
      // In the air: stretch when going up, lean when gliding.
      if (this.vy < 0) { sx = 0.94; sy = 1.06; }
      tilt = this.gliding ? 0.1 * this.facing : 0;
    }
    if (this.squash > 0) {
      sx += 0.14 * this.squash;
      sy -= 0.14 * this.squash;
    }
    if (this.charge > 0) {
      // Charging: crouch down and shake, more as the charge grows.
      const k = Math.min(1, this.charge / C.WRECK_CHARGE_TIME);
      sx += 0.12 * k;
      sy -= 0.18 * k;
      shake = (Math.random() - 0.5) * 4 * k;
    }

    ctx.save();
    ctx.translate(footX + shake, footY + bob);
    ctx.rotate(tilt);
    ctx.scale(sx * this.facing, sy);               // negative X scale = face left
    Game.assets.drawImage(ctx, this.hero.image, -D / 2, -D, D, D, false);
    ctx.restore();

    // Glowing ring when the wrecking ball is fully charged.
    if (this.charge >= C.WRECK_CHARGE_TIME) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,210,63,' + (0.5 + Math.random() * 0.5) + ')';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(footX, footY - 34, 42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  };

  return Player;
})();
