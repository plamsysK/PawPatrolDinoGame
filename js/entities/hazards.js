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
*/

Game.hazards = (function () {
  const T = () => Game.config.TILE;

  // ---------- Moving platform ----------

  /** A platform that moves back and forth between two points. */
  function MovingPlatform(def, theme) {
    this.startX = def.col * T();
    this.startY = def.row * T();
    this.travelX = (def.dx || 0) * T();
    this.travelY = (def.dy || 0) * T();
    this.w = (def.w || 2) * T();
    this.h = 20;                        // only the top counts for standing
    this.x = this.startX;
    this.y = this.startY;
    this.moveX = 0;                     // how far it moved in the last frame
    this.moveY = 0;
    this.theme = theme;
    const distance = Math.hypot(this.travelX, this.travelY) || 1;
    this.moveTime = distance / (def.speed || 90);   // seconds for one way
    this.waitTime = def.wait === undefined ? 1 : def.wait;  // seconds it stops at each end
    this.time = 0;
  }

  /**
   * Moves the platform: waits at the start, moves there, waits at the end, moves back.
   * The waits let the hero simply walk on; the moves slow down at both ends.
   */
  MovingPlatform.prototype.update = function (dt) {
    this.time += dt;
    const t = this.time % (this.moveTime * 2 + this.waitTime * 2);
    let k;                                   // 0 = start point, 1 = end point
    if (t < this.waitTime) k = 0;
    else if (t < this.waitTime + this.moveTime) k = (t - this.waitTime) / this.moveTime;
    else if (t < this.waitTime * 2 + this.moveTime) k = 1;
    else k = 1 - (t - this.waitTime * 2 - this.moveTime) / this.moveTime;
    k = 0.5 - 0.5 * Math.cos(k * Math.PI);   // smooth start and stop
    const nx = this.startX + this.travelX * k;
    const ny = this.startY + this.travelY * k;
    this.moveX = nx - this.x;
    this.moveY = ny - this.y;
    this.x = nx;
    this.y = ny;
  };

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
      for (let px = x + 22; px < x + this.w; px += 24) ctx.fillRect(px, y + 5, 2, this.h - 5);
      ctx.fillStyle = '#3e8e3e';
      ctx.fillRect(x + 8, y, 6, this.h);
      ctx.fillRect(x + this.w - 14, y, 6, this.h);
      ctx.strokeStyle = '#4e3012';
    }
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, this.w - 2, this.h - 2);
  };

  // ---------- Falling rock ----------

  /** A rock hanging under the ceiling at block (col,row). */
  function FallingRock(col, row) {
    this.homeX = col * T() + 4;
    this.homeY = row * T() + 2;
    this.w = 40;
    this.h = 38;
    this.state = 'wait';    // 'wait' | 'shake' | 'fall' | 'gone'
    this.timer = 0;
    this.reset();
  }

  /** Hangs the rock back in its place. */
  FallingRock.prototype.reset = function () {
    this.x = this.homeX;
    this.y = this.homeY;
    this.vy = 0;
    this.state = 'wait';
    this.appear = 1;        // fades in after coming back
  };

  /** True while the rock can hurt the hero. */
  FallingRock.prototype.isDangerous = function () {
    return this.state === 'fall';
  };

  /**
   * Updates the rock. It starts to shake when the hero comes close below it,
   * then falls and breaks on the ground (with rock pieces).
   */
  FallingRock.prototype.update = function (dt, world) {
    const C = Game.config;
    const p = world.player;
    this.appear = Math.max(0, this.appear - dt * 2);

    if (this.state === 'wait') {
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
   */
  function FireJet(col, row) {
    const C = Game.config;
    this.col = col;
    this.ventY = row * T();
    // danger zone of the flame (a little thinner than the block, so it feels fair)
    this.x = col * T() + 8;
    this.w = T() - 16;
    this.h = T() * 2;
    this.y = this.ventY - this.h;
    this.cycle = C.FIRE_OFF_TIME + C.FIRE_WARN_TIME + C.FIRE_ON_TIME;
    this.time = (col * 0.9) % this.cycle;   // different start for every jet
    this.doused = 0;                         // seconds left with the fire out
  }

  /** 'off', 'warn' (smoke) or 'on' (flame). */
  FireJet.prototype.phase = function () {
    const C = Game.config;
    if (this.doused > 0) return 'off';
    const t = this.time % this.cycle;
    if (t < C.FIRE_OFF_TIME) return 'off';
    if (t < C.FIRE_OFF_TIME + C.FIRE_WARN_TIME) return 'warn';
    return 'on';
  };

  /** True while the flame can hurt the hero. */
  FireJet.prototype.isDangerous = function () {
    return this.phase() === 'on';
  };

  /** Marshall's water hits (x, y): puts the fire out if it is near the vent. Returns true on a hit. */
  FireJet.prototype.douse = function (x, y) {
    if (x < this.x - 6 || x > this.x + this.w + 6 || y < this.y || y > this.ventY + 8) return false;
    const wasBurning = this.doused <= 0 && this.phase() !== 'off';
    this.doused = Game.config.FIRE_DOUSED_TIME;
    return wasBurning;
  };

  FireJet.prototype.update = function (dt) {
    this.time += dt;
    this.doused = Math.max(0, this.doused - dt);
  };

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
