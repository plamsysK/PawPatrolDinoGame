/*
  effects.js
  Short-lived things that fly or grow on screen:
    Particle  - small square (dust, steam, rock pieces, sparkles)
    WaterDrop - Marshall's water; cools lava into stone, puts out fire jets, makes the Spinosaurus dizzy
    Net       - Chase's net; flies forward, catches eggs, catches the Spinosaurus (dizzy)
    DinoCall  - Rex's dino call; a growing wave that breaks cracked rocks and makes the Spinosaurus dizzy
    FloatText - short text like "+10" that floats up
    ItemPop   - a coin/egg/badge jumping out of a paw block
    EggFly    - an egg flying back to mama Spinosaurus (level 5 ending)

  Every effect has:
    update(dt, world) -> returns false when the effect is finished
    draw(ctx, camera)
  "world" is the game screen state: { level, player, addEffect, collectAt, abilityHit }.

  Public API (Game.effects):
    new Particle(x, y, vx, vy, color, size, life, gravity)
    new WaterDrop(x, y, vx, vy)
    new Net(x, y, dir)
    new DinoCall(x, y)
    new FloatText(x, y, text, color)
    new ItemPop(x, y, type)
    new EggFly(x0, y0, x1, y1, delay, { arc, time, onLand })
    burst(world, x, y, color, count, options)   adds many Particles at once

  How it is used:
    Create an effect and hand it to world.addEffect(effect) (js/screens/game.js).
    The game screen calls update() on every effect each frame, removes the ones
    that return false, and calls draw() after the level is drawn.
    player.js creates WaterDrop / Net / DinoCall (abilities) and Particles.
    The abilities talk back to the game through world.abilityHit() (fire jets,
    bosses) and world.collectAt() (the net picks up items).

  All positions are world pixels; speeds are px/s; times are seconds.
  Config constants read: TILE.
*/

Game.effects = (function () {
  // A function (not a value) so it reads the config when called.
  const T = () => Game.config.TILE;

  // ---------- Particle ----------

  /**
   * A small square that flies, falls and fades out.
   * @constructor
   * @param {number} x, y      start position (top-left of the square)
   * @param {number} vx, vy    start speed in px/s
   * @param {string} color     fill color
   * @param {number} size      side of the square in pixels
   * @param {number} life      seconds until it disappears (it fades over this time)
   * @param {number} gravity   downward acceleration in px/s² (negative = rises, like steam)
   */
  function Particle(x, y, vx, vy, color, size, life, gravity) {
    this.x = x; this.y = y;
    this.vx = vx; this.vy = vy;
    this.color = color;
    this.size = size;
    this.life = life;
    this.maxLife = life;
    this.gravity = gravity;
  }

  /**
   * Moves the particle and counts down its life.
   * @param {number} dt  seconds since the last frame
   * @returns {boolean} false when the life is over
   */
  Particle.prototype.update = function (dt) {
    this.vy += this.gravity * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
    return this.life > 0;
  };

  /**
   * Draws the square; its opacity falls with the life left.
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number,y:number}} cam  camera (world -> screen offset)
   */
  Particle.prototype.draw = function (ctx, cam) {
    ctx.globalAlpha = Math.max(0, this.life / this.maxLife);
    ctx.fillStyle = this.color;
    ctx.fillRect(Math.round(this.x - cam.x), Math.round(this.y - cam.y), this.size, this.size);
    ctx.globalAlpha = 1;
  };

  /**
   * Creates "count" particles flying out from (x,y).
   * options: speed, size, life, gravity, up (extra upward push)
   * Defaults: speed 150, size 6, life 0.5, gravity 600, up 80.
   * Each particle gets a random direction, 40-100% of the speed
   * and 60-100% of the life, so the burst looks natural.
   * @param {object} world   needs addEffect()
   * @param {number} x, y    center of the burst (world pixels)
   * @param {string} color   particle color
   * @param {number} count   how many particles
   * @param {object} [options]
   * Side effects: adds particles to the world. Returns nothing.
   */
  function burst(world, x, y, color, count, options) {
    const o = Object.assign({ speed: 150, size: 6, life: 0.5, gravity: 600, up: 80 }, options);
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = o.speed * (0.4 + Math.random() * 0.6);
      world.addEffect(new Particle(x, y,
        Math.cos(angle) * speed, Math.sin(angle) * speed - o.up,
        color, o.size, o.life * (0.6 + Math.random() * 0.4), o.gravity));
    }
  }

  // ---------- Marshall: water drop ----------

  /**
   * One drop of water. Cools lava it touches; splashes on solid blocks.
   * Lives at most 0.9 s and falls with its own gravity (900 px/s²).
   * @constructor
   * @param {number} x, y    start position (center of the drop)
   * @param {number} vx, vy  start speed in px/s
   */
  function WaterDrop(x, y, vx, vy) {
    this.x = x; this.y = y;
    this.vx = vx; this.vy = vy;
    this.life = 0.9;
  }

  /**
   * Moves the drop and checks what it hits, in this order:
   * fire jet / boss (world.abilityHit), sea water, lava (cools it), solid block.
   * @param {number} dt     seconds since the last frame
   * @param {object} world  needs level, addEffect and (optional) abilityHit
   * @returns {boolean} false when the drop hit something or its life is over
   * Side effects: may turn lava into stone (level.coolLava) and add particles.
   */
  WaterDrop.prototype.update = function (dt, world) {
    this.vy += 900 * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;

    const col = Math.floor(this.x / T());
    const row = Math.floor(this.y / T());
    const tile = world.level.get(col, row);

    // Puts out a fire jet or cools down the Spinosaurus (see game.js abilityHit).
    if (world.abilityHit && world.abilityHit('water', this.x, this.y, 4)) return false;
    if (tile === 'W') return false; // falls into the sea: just disappears
    if (tile === 'L') {
      // Hiss! Lava turns into stone, with a puff of steam.
      if (world.level.coolLava(col, row)) {
        burst(world, this.x, row * T(), '#e8e8e8', 8, { speed: 80, gravity: -200, life: 0.7, up: 40 });
      }
      return false;
    }
    if (world.level.isSolid(col, row)) {
      burst(world, this.x, this.y, '#7fd3ff', 3, { speed: 90, size: 4, life: 0.3 });
      return false;
    }
    return this.life > 0;
  };

  /**
   * Draws an 8x8 blue square with a small light shine.
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number,y:number}} cam  camera
   */
  WaterDrop.prototype.draw = function (ctx, cam) {
    ctx.fillStyle = '#4fb3ff';
    ctx.fillRect(Math.round(this.x - cam.x) - 4, Math.round(this.y - cam.y) - 4, 8, 8);
    ctx.fillStyle = '#d6f0ff';
    ctx.fillRect(Math.round(this.x - cam.x) - 2, Math.round(this.y - cam.y) - 3, 3, 3);
  };

  // ---------- Chase: net ----------

  /**
   * A spinning net that flies forward and drops when it hits a wall.
   * Flies at 520 px/s for at most 0.8 s.
   * @constructor
   * @param {number} x, y  start position (center of the net)
   * @param {number} dir   1 = right, -1 = left
   */
  function Net(x, y, dir) {
    this.x = x; this.y = y;
    this.vx = dir * 520;
    this.vy = -60;
    this.angle = 0;
    this.life = 0.8;
    this.dropped = false;
  }

  /**
   * Moves and spins the net. While flying it collects items (radius 22 px)
   * and can catch a boss (radius 16 px). After a wall or a boss it "drops":
   * it stops flying, falls and fades out quickly.
   * @param {number} dt     seconds since the last frame
   * @param {object} world  needs level and (optional) collectAt, abilityHit
   * @returns {boolean} false when the net is gone
   */
  Net.prototype.update = function (dt, world) {
    this.life -= dt;
    this.angle += dt * 10;
    if (this.dropped) this.vy += 1200 * dt;    // falls after hitting something
    else this.vy += 150 * dt;                  // flies almost straight
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // The net grabs coins and eggs it flies through (Chase can reach far items).
    if (!this.dropped && world.collectAt) world.collectAt(this.x, this.y, 22);
    // The net catches the Spinosaurus for a moment (she gets dizzy).
    if (!this.dropped && world.abilityHit && world.abilityHit('net', this.x, this.y, 16)) {
      this.dropped = true;
      this.vx = 0;
      this.life = Math.min(this.life, 0.5);
    }

    const col = Math.floor(this.x / T());
    const row = Math.floor(this.y / T());
    if (!this.dropped && world.level.isSolid(col, row)) {
      this.dropped = true;
      this.vx = -this.vx * 0.2;
      this.life = Math.min(this.life, 0.4);
    }
    return this.life > 0;
  };

  /**
   * Draws a 30x30 rope grid with a blue rim, rotated by this.angle.
   * Fades out during the last quarter second of its life.
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number,y:number}} cam  camera
   */
  Net.prototype.draw = function (ctx, cam) {
    const x = this.x - cam.x;
    const y = this.y - cam.y;
    ctx.save();
    ctx.globalAlpha = Math.min(1, this.life * 4);
    ctx.translate(x, y);
    ctx.rotate(this.angle);
    // rope grid
    ctx.strokeStyle = '#f2e6c9';
    ctx.lineWidth = 2;
    for (let i = -12; i <= 12; i += 6) {
      ctx.beginPath(); ctx.moveTo(i, -14); ctx.lineTo(i, 14); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-14, i); ctx.lineTo(14, i); ctx.stroke();
    }
    // blue rim
    ctx.strokeStyle = '#2f6fd0';
    ctx.lineWidth = 4;
    ctx.strokeRect(-15, -15, 30, 30);
    ctx.restore();
  };

  // ---------- Rex: dino call ----------

  /**
   * A growing wave around Rex. Breaks cracked rocks that it reaches.
   * The radius grows from 10 to 170 px at 340 px/s (about half a second).
   * The wave stays where it started; it does not follow Rex.
   * @constructor
   * @param {number} x, y  center of the wave (world pixels)
   */
  function DinoCall(x, y) {
    this.x = x; this.y = y;
    this.radius = 10;
    this.maxRadius = 170;
    this.time = 0;
  }

  /**
   * Grows the wave, breaks cracked rocks inside it and hits a boss once.
   * @param {number} dt     seconds since the last frame
   * @param {object} world  needs level, addEffect and (optional) abilityHit
   * @returns {boolean} false when the wave reached its full size
   * Side effects: removes C blocks (level.breakRock), sets this.hitBoss.
   */
  DinoCall.prototype.update = function (dt, world) {
    this.time += dt;
    this.radius += 340 * dt;

    // Break every cracked rock whose center is inside the wave.
    // Only the blocks in the square around the circle are checked (c0..c1, r0..r1).
    const size = T();
    const c0 = Math.floor((this.x - this.radius) / size);
    const c1 = Math.floor((this.x + this.radius) / size);
    const r0 = Math.floor((this.y - this.radius) / size);
    const r1 = Math.floor((this.y + this.radius) / size);
    for (let row = r0; row <= r1; row++) {
      for (let col = c0; col <= c1; col++) {
        const cx = col * size + size / 2;
        const cy = row * size + size / 2;
        if (Math.hypot(cx - this.x, cy - this.y) <= this.radius && world.level.breakRock(col, row)) {
          burst(world, cx, cy, '#a08a6e', 12, { speed: 220 });
        }
      }
    }
    // The call reaches the Spinosaurus: she gets dizzy (only once per wave).
    if (!this.hitBoss && world.abilityHit && world.abilityHit('call', this.x, this.y, this.radius)) this.hitBoss = true;
    return this.radius < this.maxRadius;
  };

  /**
   * Draws two rings (green outside, yellow inside) that fade as they grow.
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number,y:number}} cam  camera
   */
  DinoCall.prototype.draw = function (ctx, cam) {
    const fade = 1 - this.radius / this.maxRadius;
    ctx.save();
    ctx.globalAlpha = Math.max(0, fade);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#7ad957';
    ctx.beginPath();
    ctx.arc(this.x - cam.x, this.y - cam.y, this.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(this.x - cam.x, this.y - cam.y, this.radius * 0.7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };

  // ---------- Floating text and item pop ----------

  /**
   * Short text (e.g. "+10") that floats up and fades out.
   * Rises at 50 px/s and lives 0.9 s.
   * @constructor
   * @param {number} x, y     center of the text (world pixels)
   * @param {string} text     text to show
   * @param {string} [color]  text color (default white)
   */
  function FloatText(x, y, text, color) {
    this.x = x; this.y = y;
    this.text = text;
    this.color = color || '#ffffff';
    this.life = 0.9;
  }

  /**
   * Moves the text up and counts down its life.
   * @param {number} dt  seconds since the last frame
   * @returns {boolean} false when the life is over
   */
  FloatText.prototype.update = function (dt) {
    this.y -= 50 * dt;
    this.life -= dt;
    return this.life > 0;
  };

  /**
   * Draws the text (size 8, outlined); fades during the last half second.
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number,y:number}} cam  camera
   */
  FloatText.prototype.draw = function (ctx, cam) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, this.life * 2);
    Game.draw.text(ctx, this.text, this.x - cam.x, this.y - cam.y,
      { size: 8, align: 'center', baseline: 'middle', color: this.color, outlineWidth: 2 });
    ctx.restore();
  };

  /**
   * An item (coin, egg, badge) that jumps out of a paw block and fades.
   * Only a picture: the item itself is counted by game.js.
   * @constructor
   * @param {number} x, y   center of the icon at the start (world pixels)
   * @param {string} type   'coin', 'egg' or 'badge' (see Game.items.drawIcon)
   */
  function ItemPop(x, y, type) {
    this.x = x; this.y = y;
    this.vy = -420;
    this.type = type;
    this.life = 0.6;
  }

  /**
   * Moves the icon up and lets it fall back (gravity 1200 px/s²).
   * @param {number} dt  seconds since the last frame
   * @returns {boolean} false after 0.6 s
   */
  ItemPop.prototype.update = function (dt) {
    this.vy += 1200 * dt;
    this.y += this.vy * dt;
    this.life -= dt;
    return this.life > 0;
  };

  /**
   * Draws the item icon (32 px); fades during the last third of a second.
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number,y:number}} cam  camera
   */
  ItemPop.prototype.draw = function (ctx, cam) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, this.life * 3);
    Game.items.drawIcon(ctx, this.type, this.x - cam.x, this.y - cam.y, 32);
    ctx.restore();
  };

  // ---------- Egg flying home (level 5 ending) ----------

  /**
   * An egg that flies in an arc from (x0,y0) to (x1,y1) after "delay" seconds.
   * Used for the eggs going back to mama Spinosaurus (level 5 ending) and for the eggs
   * that fall out of Humdinger's bag during the chase.
   * options: arc (height of the arc in px, default 140), time (flight seconds, default 0.9),
   *          onLand(world) (called when the egg lands, e.g. to put a real egg on the ground).
   * @constructor
   * @param {number} x0, y0     start point (world pixels)
   * @param {number} x1, y1     landing point (world pixels)
   * @param {number} [delay=0]  seconds to wait (invisible) before the flight starts
   * @param {object} [options]  { arc, time, onLand } as described above
   */
  function EggFly(x0, y0, x1, y1, delay, options) {
    const o = options || {};
    this.x0 = x0; this.y0 = y0;
    this.x1 = x1; this.y1 = y1;
    this.delay = delay || 0;
    this.arc = o.arc === undefined ? 140 : o.arc;
    this.time = o.time || 0.9;
    this.onLand = o.onLand || null;
    this.k = 0;     // 0..1 progress of the flight
  }

  /**
   * Waits for the delay, then moves the flight progress k from 0 to 1.
   * On landing it makes a small yellow burst and calls onLand(world).
   * @param {number} dt     seconds since the last frame
   * @param {object} world  passed to onLand and burst
   * @returns {boolean} false when the egg has landed
   */
  EggFly.prototype.update = function (dt, world) {
    if (this.delay > 0) {
      this.delay -= dt;
      return true;
    }
    this.k += dt / this.time;
    if (this.k >= 1) {
      burst(world, this.x1, this.y1, '#ffd23f', 6, { speed: 120 });
      if (this.onLand) this.onLand(world);
      return false;
    }
    return true;
  };

  /**
   * Draws the egg icon (24 px) on its arc. Nothing is drawn during the delay.
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number,y:number}} cam  camera
   */
  EggFly.prototype.draw = function (ctx, cam) {
    if (this.delay > 0) return;
    // Straight line from start to end, lifted by sin(k * PI) * arc:
    // 0 at both ends, the full arc height at the middle of the flight.
    const x = this.x0 + (this.x1 - this.x0) * this.k;
    const y = this.y0 + (this.y1 - this.y0) * this.k - Math.sin(this.k * Math.PI) * this.arc;
    Game.items.drawIcon(ctx, 'egg', x - cam.x, y - cam.y, 24);
  };

  return { Particle, WaterDrop, Net, DinoCall, FloatText, ItemPop, EggFly, burst };
})();
