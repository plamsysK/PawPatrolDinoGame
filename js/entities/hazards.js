/*
  entities/hazards.js
  Moving things in the level:
    MovingPlatform - a platform that slides left-right or up-down and carries the hero
    FallingRock    - a rock under the cave ceiling; shakes, falls, breaks, hangs again
    FireJet        - a flame that shoots up from a vent (volcano); water puts it out

  Moving platforms are listed in the level definition (not in the map):
    movers: [{ col, row, w, dx, dy, speed }]
      col, row = top-left block where the platform starts (its top is the top of that block)
      w        = width in blocks (default 2)
      dx, dy   = how far it travels in blocks (e.g. dx: 4 = four blocks to the right,
                 dy: -4 = four blocks up); it goes there and back again
      speed    = pixels per second (default 90)
      wait     = seconds it stops at each end (default 1)

  Falling rocks are placed in the map with the letter K, fire jets with J.

  Exported (Game.hazards):
    MovingPlatform(def, theme) - update(dt), draw(ctx, cam); fields x, y, w, h, moveX, moveY
    FallingRock(col, row)      - reset(), isDangerous(), update(dt, world), draw(ctx, cam)
    FireJet(col, row)          - phase(), isDangerous(), douse(x, y), update(dt), draw(ctx, cam, levelTime)

  State machines:
    MovingPlatform (a loop of 4 parts, driven by time, not by a state field):
      wait at start (waitTime) -> move to end (moveTime) -> wait at end (waitTime) -> move back (moveTime) -> ...
    FallingRock:
      wait  -> shake  when the hero is below it and within 90 px sideways
      shake -> fall   after ROCK_SHAKE_TIME
      fall  -> gone   when it hits a solid block or falls out of the level (dust burst)
      gone  -> wait   after ROCK_RESPAWN_TIME (reset(): hangs again and fades in)
    FireJet (a loop driven by time; every jet starts at a different point of the loop):
      off (FIRE_OFF_TIME) -> warn = smoke (FIRE_WARN_TIME) -> on = flame (FIRE_ON_TIME) -> off ...
      While doused (FIRE_DOUSED_TIME after Marshall's water) the phase is always 'off'.

  Config constants used: TILE, GRAVITY, MAX_FALL_SPEED, ROCK_SHAKE_TIME, ROCK_RESPAWN_TIME,
    FIRE_OFF_TIME, FIRE_WARN_TIME, FIRE_ON_TIME, FIRE_DOUSED_TIME.

  How js/screens/game.js uses this module:
    - builds world.movers from level.movers, world.rocks from 'rock' spawns (K)
      and world.fires from 'fire' spawns (J);
    - moves the hero together with a platform he stands on (adds moveX / moveY);
    - hurts the hero when he overlaps a rock or a jet while isDangerous() is true;
    - calls douse(x, y) for every drop of Marshall's water.
*/

Game.hazards = (function () {
  const T = () => Game.config.TILE;

  // ---------- Moving platform ----------

  /**
   * A platform that moves back and forth between two points.
   * @constructor
   * @param {{col:number, row:number, w?:number, dx?:number, dy?:number, speed?:number, wait?:number}} def
   *   one entry of level.movers (see the header of this file)
   * @param {string} theme - level theme ('cave' and 'volcano' draw stone, others wood)
   */
  function MovingPlatform(def, theme) {
    // start point (top-left, world px)
    this.startX = def.col * T();
    this.startY = def.row * T();
    // how far it travels from the start point (px; may be negative)
    this.travelX = (def.dx || 0) * T();
    this.travelY = (def.dy || 0) * T();
    // width in px
    this.w = (def.w || 2) * T();
    this.h = 20;                        // only the top counts for standing
    this.x = this.startX;
    this.y = this.startY;
    this.moveX = 0;                     // how far it moved in the last frame
    this.moveY = 0;
    this.theme = theme;
    // length of one trip; "|| 1" avoids a division by zero for a platform that does not move
    const distance = Math.hypot(this.travelX, this.travelY) || 1;
    this.moveTime = distance / (def.speed || 90);   // seconds for one way
    this.waitTime = def.wait === undefined ? 1 : def.wait;  // seconds it stops at each end
    // clock of the movement loop (seconds)
    this.time = 0;
  }

  /**
   * Moves the platform: waits at the start, moves there, waits at the end, moves back.
   * The waits let the hero simply walk on; the moves slow down at both ends.
   * @param {number} dt - frame time (seconds)
   * @returns {void} Updates x, y and moveX, moveY (the step of this frame,
   *   which game.js adds to the hero standing on it).
   */
  MovingPlatform.prototype.update = function (dt) {
    this.time += dt;
    // time inside one full loop: wait + move + wait + move back
    const t = this.time % (this.moveTime * 2 + this.waitTime * 2);
    let k;                                   // 0 = start point, 1 = end point
    if (t < this.waitTime) k = 0;
    else if (t < this.waitTime + this.moveTime) k = (t - this.waitTime) / this.moveTime;
    else if (t < this.waitTime * 2 + this.moveTime) k = 1;
    else k = 1 - (t - this.waitTime * 2 - this.moveTime) / this.moveTime;
    // cosine ease-in-out: k goes 0..1 slowly at both ends and fast in the middle
    k = 0.5 - 0.5 * Math.cos(k * Math.PI);   // smooth start and stop
    const nx = this.startX + this.travelX * k;
    const ny = this.startY + this.travelY * k;
    this.moveX = nx - this.x;
    this.moveY = ny - this.y;
    this.x = nx;
    this.y = ny;
  };

  /**
   * Draws the platform: a grey stone slab in caves and on the volcano,
   * otherwise wooden planks tied with green vines.
   * @param {CanvasRenderingContext2D} ctx - canvas to draw on
   * @param {{x:number, y:number}} cam - camera (top-left of the view in world px)
   * @returns {void}
   */
  MovingPlatform.prototype.draw = function (ctx, cam) {
    const x = Math.round(this.x - cam.x);
    const y = Math.round(this.y - cam.y);
    if (this.theme === 'cave' || this.theme === 'volcano') {
      // grey stone slab
      ctx.fillStyle = '#8a8a8a';
      ctx.fillRect(x, y, this.w, this.h);
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.fillRect(x, y, this.w, 4);
      ctx.strokeStyle = '#3c3c3c';
    } else {
      // wooden planks tied with vines
      ctx.fillStyle = '#a8723c';
      ctx.fillRect(x, y, this.w, this.h);
      ctx.fillStyle = '#c8904f';
      ctx.fillRect(x, y, this.w, 5);
      ctx.fillStyle = '#6d4520';
      // dark lines between the planks, every 24 px
      for (let px = x + 22; px < x + this.w; px += 24) ctx.fillRect(px, y + 5, 2, this.h - 5);
      ctx.fillStyle = '#3e8e3e';
      // two green vines near the ends
      ctx.fillRect(x + 8, y, 6, this.h);
      ctx.fillRect(x + this.w - 14, y, 6, this.h);
      ctx.strokeStyle = '#4e3012';
    }
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, this.w - 2, this.h - 2);
  };

  // ---------- Falling rock ----------

  /**
   * A rock hanging under the ceiling at block (col,row).
   * @constructor
   * @param {number} col - map column of the K block
   * @param {number} row - map row of the K block
   */
  function FallingRock(col, row) {
    // where it hangs (top-left, world px): a little inside the block
    this.homeX = col * T() + 4;
    this.homeY = row * T() + 2;
    // hit box size (px)
    this.w = 40;
    this.h = 38;
    this.state = 'wait';    // 'wait' | 'shake' | 'fall' | 'gone'
    // seconds left in 'shake' or 'gone'
    this.timer = 0;
    this.reset();
  }

  /**
   * Hangs the rock back in its place (state 'wait', speed 0) and starts the fade-in.
   * Called by the constructor and when the 'gone' time is over.
   * @returns {void}
   */
  FallingRock.prototype.reset = function () {
    this.x = this.homeX;
    this.y = this.homeY;
    this.vy = 0;
    this.state = 'wait';
    this.appear = 1;        // fades in after coming back
  };

  /**
   * True while the rock can hurt the hero (only while it falls).
   * @returns {boolean}
   */
  FallingRock.prototype.isDangerous = function () {
    return this.state === 'fall';
  };

  /**
   * Updates the rock. It starts to shake when the hero comes close below it,
   * then falls and breaks on the ground (with rock pieces).
   * @param {number} dt - frame time (seconds)
   * @param {object} world - the game world (uses world.player and world.level;
   *   adds rock pieces through Game.effects.burst)
   * @returns {void}
   */
  FallingRock.prototype.update = function (dt, world) {
    const C = Game.config;
    const p = world.player;
    this.appear = Math.max(0, this.appear - dt * 2);

    if (this.state === 'wait') {
      // hero center within 90 px sideways and lower than the rock
      const dx = (p.x + p.w / 2) - (this.x + this.w / 2);
      if (Math.abs(dx) < 90 && p.y > this.y) {
        this.state = 'shake';
        this.timer = C.ROCK_SHAKE_TIME;
      }
    } else if (this.state === 'shake') {
      this.timer -= dt;
      if (this.timer <= 0) this.state = 'fall';
    } else if (this.state === 'fall') {
      this.vy = Math.min(this.vy + C.GRAVITY * dt, C.MAX_FALL_SPEED);
      this.y += this.vy * dt;
      // the block under the bottom center of the rock
      const col = Math.floor((this.x + this.w / 2) / T());
      const row = Math.floor((this.y + this.h) / T());
      if (world.level.isSolid(col, row) || this.y > world.level.height) {
        // Breaks into pieces on the ground.
        Game.effects.burst(world, this.x + this.w / 2, row * T(), '#8d7b68', 14,
          { speed: 180, size: 6, life: 0.6, up: 120 });
        this.state = 'gone';
        this.timer = C.ROCK_RESPAWN_TIME;
      }
    } else if (this.state === 'gone') {
      this.timer -= dt;
      if (this.timer <= 0) this.reset();
    }
  };

  /**
   * Draws the rock (shaking before it falls, fading in after it hangs again)
   * and a few dust bits under it while it shakes. Draws nothing while 'gone'.
   * @param {CanvasRenderingContext2D} ctx - canvas to draw on
   * @param {{x:number, y:number}} cam - camera (top-left of the view in world px)
   * @returns {void}
   */
  FallingRock.prototype.draw = function (ctx, cam) {
    if (this.state === 'gone') return;
    const shake = this.state === 'shake' ? Math.sin(this.timer * 60) * 3 : 0;
    const x = this.x - cam.x + shake;
    const y = this.y - cam.y;
    ctx.save();
    ctx.globalAlpha = 1 - this.appear;
    // a lumpy grey-brown rock
    ctx.fillStyle = '#8d7b68';
    ctx.strokeStyle = '#3d2f24';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 8, y);
    ctx.lineTo(x + 32, y + 2);
    ctx.lineTo(x + 40, y + 16);
    ctx.lineTo(x + 30, y + this.h);
    ctx.lineTo(x + 10, y + this.h);
    ctx.lineTo(x, y + 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(x + 10, y + 6, 10, 5);
    ctx.restore();

    // little dust falling while it shakes (a warning)
    if (this.state === 'shake') {
      ctx.fillStyle = '#c9b8a3';
      for (let i = 0; i < 3; i++) {
        ctx.fillRect(x + 8 + i * 12, y + this.h + 6 + ((this.timer * 200 + i * 17) % 40), 3, 3);
      }
    }
  };

  // ---------- Fire jet ----------

  /**
   * A flame that shoots up out of a vent block at (col,row), 2 blocks high.
   * It repeats: off -> smoke (a warning) -> flame. Jets next to each other take turns.
   * Marshall's water puts it out for FIRE_DOUSED_TIME seconds.
   * @constructor
   * @param {number} col - map column of the J (vent) block
   * @param {number} row - map row of the J (vent) block
   */
  function FireJet(col, row) {
    const C = Game.config;
    this.col = col;
    // top of the vent block = bottom of the flame (world px)
    this.ventY = row * T();
    // danger zone of the flame (a little thinner than the block, so it feels fair)
    this.x = col * T() + 8;
    this.w = T() - 16;
    this.h = T() * 2;
    this.y = this.ventY - this.h;
    // length of one off -> warn -> on loop (seconds)
    this.cycle = C.FIRE_OFF_TIME + C.FIRE_WARN_TIME + C.FIRE_ON_TIME;
    // 0.9 s shift per column, so jets next to each other take turns
    this.time = (col * 0.9) % this.cycle;   // different start for every jet
    this.doused = 0;                         // seconds left with the fire out
  }

  /**
   * The current part of the loop: 'off', 'warn' (smoke) or 'on' (flame).
   * Always 'off' while the jet is doused.
   * @returns {string} 'off' | 'warn' | 'on'
   */
  FireJet.prototype.phase = function () {
    const C = Game.config;
    if (this.doused > 0) return 'off';
    const t = this.time % this.cycle;
    if (t < C.FIRE_OFF_TIME) return 'off';
    if (t < C.FIRE_OFF_TIME + C.FIRE_WARN_TIME) return 'warn';
    return 'on';
  };

  /**
   * True while the flame can hurt the hero (phase 'on'). The smoke is only a warning.
   * @returns {boolean}
   */
  FireJet.prototype.isDangerous = function () {
    return this.phase() === 'on';
  };

  /**
   * Marshall's water hits (x, y): puts the fire out if it is near the vent.
   * The hit zone is the flame box, 6 px wider on each side and 8 px into the vent.
   * Any hit in the zone restarts the doused time, even when the jet is off.
   * @param {number} x - water drop x (world px)
   * @param {number} y - water drop y (world px)
   * @returns {boolean} true only if the jet was smoking or burning (so game.js can react);
   *   false when the drop missed or the jet was already off / doused.
   */
  FireJet.prototype.douse = function (x, y) {
    if (x < this.x - 6 || x > this.x + this.w + 6 || y < this.y || y > this.ventY + 8) return false;
    const wasBurning = this.doused <= 0 && this.phase() !== 'off';
    this.doused = Game.config.FIRE_DOUSED_TIME;
    return wasBurning;
  };

  /**
   * Advances the loop clock and counts down the doused time.
   * @param {number} dt - frame time (seconds)
   * @returns {void}
   */
  FireJet.prototype.update = function (dt) {
    this.time += dt;
    this.doused = Math.max(0, this.doused - dt);
  };

  /**
   * Draws the jet: steam when doused, smoke puffs in 'warn', a flickering flame in 'on',
   * nothing in 'off' (the vent itself is a map block).
   * @param {CanvasRenderingContext2D} ctx - canvas to draw on
   * @param {{x:number, y:number}} cam - camera (top-left of the view in world px)
   * @param {number} levelTime - seconds since the level started (drives the animation)
   * @returns {void}
   */
  FireJet.prototype.draw = function (ctx, cam, levelTime) {
    const phase = this.phase();
    const cx = this.x + this.w / 2 - cam.x;
    const base = this.ventY - cam.y;
    if (this.doused > 0) {
      // a little white steam: the fire is out
      ctx.fillStyle = 'rgba(230,230,230,0.6)';
      for (let i = 0; i < 3; i++) {
        const k = (levelTime * 0.8 + i / 3) % 1;
        ctx.fillRect(cx - 6 + i * 4, base - 10 - k * 50, 8, 8);
      }
      return;
    }
    if (phase === 'warn') {
      // grey smoke puffs: the flame is coming
      ctx.fillStyle = 'rgba(90,80,80,0.75)';
      for (let i = 0; i < 4; i++) {
        const k = (levelTime * 2 + i / 4) % 1;
        ctx.fillRect(cx - 8 + Math.sin(i * 2 + levelTime * 6) * 6, base - 8 - k * 40, 12, 10);
      }
    } else if (phase === 'on') {
      // flickering flame: red outside, orange, yellow inside
      const flick = Math.sin(levelTime * 30) * 4;
      // each layer: [color, half width at the base, height]; drawn as a teardrop of two curves
      const layers = [['#e8430c', this.w / 2 + 6, this.h + flick], ['#ff9b1c', this.w / 2, this.h * 0.8 + flick], ['#ffe066', this.w / 4, this.h * 0.5]];
      layers.forEach(([color, half, height]) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(cx - half, base);
        ctx.quadraticCurveTo(cx - half * 1.1, base - height * 0.5, cx, base - height);
        ctx.quadraticCurveTo(cx + half * 1.1, base - height * 0.5, cx + half, base);
        ctx.closePath();
        ctx.fill();
      });
    }
  };

  return { MovingPlatform, FallingRock, FireJet };
})();
