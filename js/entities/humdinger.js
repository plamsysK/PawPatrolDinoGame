/*
  entities/humdinger.js
  Mayor Humdinger, the egg thief – the final boss of level 5 („Долината“).
  Child-friendly: nobody gets hurt. The pups CATCH him, and he gives the eggs back.

    Runner - the chase: he runs away with a bag of eggs and drops one now and then.
             He waits at every stop (level.chase.stops) until the hero comes close,
             laughs, and runs to the next stop. At the last stop (inside the arena) he is gone
             and the Boss takes his place.
    Boss   - the arena fight. He hops between the platforms (arena.perches) and throws
             mud balls at the pup. A mud ball costs a life (it is very sticky!).
             Catch him BOSS hits (HUMDINGER_HITS):
               - jump on him while he is tired (after every few hops he sits down
                 on the ground to rest) or dizzy (Chase's net, Marshall's water, Rex's dino call),
               - or roll into him with Rubble's wrecking ball (always counts).
             Touching him is safe; only the mud is dangerous.

  The Boss has the same functions as the Spinosaurus (js/entities/boss.js), so the
  game screen (js/screens/game.js) runs both fights with the same code:
    wake, isActive, isHarmful, isStunned, isCalm, stun, calmHit, backToStart, dangerBoxes,
    and the fields x, y, w, h, footY, calm (catches so far) and max (catches needed).
*/

Game.humdinger = (function () {
  const C = Game.config;
  const T = () => C.TILE;

  const DRAW_SIZE = 150;   // picture size (px)
  const BODY_W = 64;       // hit box (smaller than the picture)
  const BODY_H = 100;
  const MUD_R = 11;        // radius of a mud ball

  /** Draws Humdinger with his feet at (fx, fy). The picture faces right. */
  function drawMayor(ctx, fx, fy, faceLeft, alpha) {
    ctx.save();
    if (alpha !== undefined) ctx.globalAlpha = alpha;
    ctx.translate(fx, fy);
    if (faceLeft) ctx.scale(-1, 1);
    Game.assets.drawImage(ctx, 'humdinger', -DRAW_SIZE / 2, -DRAW_SIZE, DRAW_SIZE, DRAW_SIZE, false);
    ctx.restore();
  }

  /** The bag of stolen eggs (brown sack with two eggs on top), centered at (x, y). */
  function drawBag(ctx, x, y) {
    Game.items.drawIcon(ctx, 'egg', x - 8, y - 22, 18);
    Game.items.drawIcon(ctx, 'egg', x + 8, y - 24, 18);
    ctx.fillStyle = '#8b5a2b';
    ctx.strokeStyle = '#4e3012';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y, 22, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c8904f';      // the rope around the neck of the bag
    ctx.fillRect(x - 14, y - 22, 28, 5);
  }

  /** A white speech bubble above (fx, fy) that stays on the screen. */
  function drawBubble(ctx, fx, fy, text) {
    const w = 250;
    const h = 46;
    const bx = Math.max(10, Math.min(C.WIDTH - w - 10, fx - w / 2));
    const by = Math.max(80, fy - h);
    Game.draw.panel(ctx, bx, by, w, h, '#f3e9ff', '#5b3e9e', 3, 10);
    Game.draw.wrapText(ctx, text, bx + 12, by + 10, w - 24, 14, { size: 8, color: '#3b2a6e' });
  }

  /**
   * Height (y in px) of the ground Humdinger runs on in column col, or null over a gap or lava.
   * Starts looking from row 7, so high blocks (paw blocks) do not count.
   */
  function groundY(level, col) {
    for (let row = 7; row < level.rows; row++) {
      const ch = level.get(col, row);
      if (ch === 'L' || ch === 'W') return null;
      if (level.isSolid(col, row)) return row * T();
    }
    return null;
  }

  // ---------- The chase ----------

  /**
   * Humdinger at block (col,row) at the start of the chase. chase = level.chase:
   *   stops = columns where he waits for the pup, drops = how many eggs fall out of his bag.
   * One egg falls out on each of the first runs, CHASE_DROP_AFTER blocks after he leaves a stop,
   * so the pup is close and sees it happen.
   */
  function Runner(col, row, chase) {
    this.footX = col * T() + T() / 2;
    this.footY = (row + 1) * T();
    this.stops = chase.stops.map((c) => c * T() + T() / 2);
    this.eggsLeft = chase.drops;        // eggs that still have to fall out of the bag
    this.stop = 0;                      // index of the stop he runs to next
    this.state = 'wait';                // wait | laugh | run | oops | gone
    this.timer = 0;
    this.time = 0;
    this.line = 0;                      // which chase line he says when he laughs
    this.runStartX = this.footX;        // where the current run started
    this.dropped = false;               // true once this run's egg has fallen out
  }

  /** True once he has run into the arena. */
  Runner.prototype.isGone = function () {
    return this.state === 'gone';
  };

  /**
   * An egg falls out of the bag: it flies in a small arc and lands on the ground
   * in column col (ground top y); then it is a real egg the pup can pick up.
   */
  Runner.prototype.dropEgg = function (world, col, y) {
    const row = y / T() - 1;
    const landX = col * T() + T() / 2;
    // pushed straight into the effects list (not addEffect), so the egg can never get lost
    world.effects.push(new Game.effects.EggFly(this.footX - 34, this.footY - 70, landX, y - 17, 0, {
      arc: 70,
      time: 0.6,
      onLand: (w) => { w.items.push(new Game.items.Item('egg', col, row)); }
    }));
  };

  Runner.prototype.update = function (dt, world) {
    if (this.state === 'gone') return;
    this.time += dt;
    const p = world.player;
    const heroX = p.x + p.w / 2;

    if (this.state === 'wait') {
      // he waits until the pup comes close
      if (this.footX - heroX < C.CHASE_NEAR) {
        this.state = 'laugh';
        this.timer = C.CHASE_LAUGH_TIME;
      }
    } else if (this.state === 'laugh') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'run';
        this.runStartX = this.footX;
        this.dropped = false;
      }
    } else if (this.state === 'run') {
      const target = this.stops[this.stop];
      this.footX = Math.min(target, this.footX + C.CHASE_SPEED * dt);
      // a little after he starts running, an egg falls out (only where there is ground)
      if (!this.dropped && this.eggsLeft > 0 && this.footX - this.runStartX >= C.CHASE_DROP_AFTER * T()) {
        const col = Math.floor(this.footX / T());
        const y = groundY(world.level, col);
        if (y !== null) {
          this.dropped = true;
          this.eggsLeft -= 1;
          this.dropEgg(world, col, y);
          this.state = 'oops';
          this.timer = C.CHASE_OOPS_TIME;
        }
      }
      if (this.state === 'run' && this.footX >= target) {
        this.stop += 1;
        this.line += 1;
        this.state = this.stop >= this.stops.length ? 'gone' : 'wait';
      }
    } else if (this.state === 'oops') {
      // he stops for a moment and looks back at the egg, then runs on
      this.timer -= dt;
      if (this.timer <= 0) this.state = 'run';
    }

    // follow the ground (he simply leaps over gaps and lava)
    const y = groundY(world.level, Math.floor(this.footX / T()));
    if (y !== null) {
      const step = 600 * dt;
      this.footY = Math.abs(y - this.footY) <= step ? y : this.footY + Math.sign(y - this.footY) * step;
    }
  };

  Runner.prototype.draw = function (ctx, cam) {
    if (this.state === 'gone') return;
    const fx = this.footX - cam.x;
    const fy = this.footY - cam.y;
    const running = this.state === 'run';
    const bob = running ? -Math.abs(Math.sin(this.time * 16)) * 10 : 0;
    const shake = this.state === 'oops' ? Math.sin(this.time * 40) * 3 : 0;
    // he looks back at the pup while waiting (and at the lost egg), and runs to the right
    const faceLeft = !running;
    drawBag(ctx, fx + (faceLeft ? 34 : -34), fy - 60 + bob);
    drawMayor(ctx, fx + shake, fy + bob, faceLeft);
    if (this.state === 'laugh') {
      const lines = Game.texts.chaseLines;
      drawBubble(ctx, fx, fy - DRAW_SIZE - 10, lines[this.line % lines.length]);
    } else if (this.state === 'oops') {
      Game.draw.text(ctx, Game.texts.humdingerOops, fx, fy - DRAW_SIZE - 14,
        { size: 16, align: 'center', baseline: 'middle', color: '#ffd23f', outlineWidth: 2 });
    }
  };

  // ---------- Mud ball ----------

  /**
   * A mud ball thrown from (x,y) with speed (vx,vy).
   * It falls through the platforms and splats only on the arena floor (floorY).
   */
  function MudBall(x, y, vx, vy, floorY) {
    this.x = x; this.y = y;
    this.vx = vx; this.vy = vy;
    this.floorY = floorY;
  }

  /** Moves the ball. Returns false when it splats on the floor or leaves the level. */
  MudBall.prototype.update = function (dt, world) {
    this.vy += C.MUD_GRAVITY * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    const level = world.level;
    if (this.y >= this.floorY || this.x < 0 || this.x > level.width) {
      this.y = Math.min(this.y, this.floorY);
      Game.effects.burst(world, this.x, this.y, '#6d4520', 10, { speed: 140, size: 5 });
      return false;
    }
    return true;
  };

  MudBall.prototype.draw = function (ctx, cam) {
    const x = this.x - cam.x;
    const y = this.y - cam.y;
    ctx.fillStyle = '#6d4520';
    ctx.beginPath();
    ctx.arc(x, y, MUD_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8b5a2b';     // a lighter spot, so it looks round
    ctx.beginPath();
    ctx.arc(x - 3, y - 3, 4, 0, Math.PI * 2);
    ctx.fill();
  };

  // ---------- The boss ----------

  /**
   * Humdinger in the arena. arena = level.arena (perches, ground spots, groundRow).
   * He starts on the first perch, hidden until the chase is over (appear()).
   */
  function Boss(col, row, arena, hidden) {
    const t = T();
    this.perches = arena.perches.map((pr) => ({ x: pr.col * t + t / 2, y: pr.row * t, ground: false }));
    this.grounds = arena.ground.map((c) => ({ x: c * t + t / 2, y: arena.groundRow * t, ground: true }));
    this.footY = arena.groundRow * t;   // floor of the arena (used for the gate effect)
    this.w = BODY_W;
    this.h = BODY_H;
    this.max = C.HUMDINGER_HITS;        // catches needed
    this.calm = 0;                      // catches so far (the HUD shows them)
    this.visible = !hidden;
    this.mud = [];
    this.state = 'sleep';               // sleep | laugh | idle | throw | hop | tired | dizzy | hurt | caught
    this.timer = 0;
    this.time = 0;
    this.facing = -1;
    this.hops = 0;                      // every HUMDINGER_REST_EVERY-th hop goes down to rest
    this.throwsLeft = C.HUMDINGER_THROWS;
    this.hop = null;                    // { from, to, k } while hopping
    this.placeAt(this.perches[0]);
  }

  /** Puts him on a spot { x, y } (feet position). */
  Boss.prototype.placeAt = function (spot) {
    this.spot = spot;
    this.fx = spot.x;
    this.fy = spot.y;
    this.updateBox();
  };

  /** Hit box from the feet position. */
  Boss.prototype.updateBox = function () {
    this.x = this.fx - BODY_W / 2;
    this.y = this.fy - BODY_H;
  };

  Boss.prototype.setState = function (state, time) {
    this.state = state;
    this.timer = time || 0;
  };

  /** He shows up in the arena (the chase is over). */
  Boss.prototype.appear = function () {
    this.visible = true;
  };

  /** The fight begins: a laugh first. */
  Boss.prototype.wake = function () {
    this.visible = true;
    this.setState('laugh', 1.4);
  };

  Boss.prototype.isActive = function () {
    return this.state !== 'sleep' && this.state !== 'caught';
  };

  /** Touching Humdinger is always safe (only his mud is dangerous). */
  Boss.prototype.isHarmful = function () {
    return false;
  };

  /** True while jumping on him counts as a catch. */
  Boss.prototype.isStunned = function () {
    return this.state === 'tired' || this.state === 'dizzy';
  };

  /** True when he is caught (the fight is won). */
  Boss.prototype.isCalm = function () {
    return this.state === 'caught';
  };

  /** Danger boxes: his mud balls. */
  Boss.prototype.dangerBoxes = function () {
    return this.mud.map((m) => ({ x: m.x - MUD_R, y: m.y - MUD_R, w: MUD_R * 2, h: MUD_R * 2 }));
  };

  /** Ability hit (net, water, dino call): he gets dizzy. Returns true if he was hit. */
  Boss.prototype.stun = function () {
    if (!this.isActive() || this.state === 'hurt' || this.state === 'hop' || this.state === 'laugh') return false;
    if (this.state !== 'tired' && this.state !== 'dizzy') this.setState('dizzy', C.HUMDINGER_DIZZY_TIME);
    return true;
  };

  /** One catch. Returns true if it counted. */
  Boss.prototype.calmHit = function () {
    if (!this.isActive() || this.state === 'hurt' || this.state === 'hop' || this.state === 'laugh') return false;
    this.calm += 1;
    this.mud = [];
    if (this.calm >= this.max) {
      this.setState('caught');
      return true;
    }
    this.setState('hurt', C.BOSS_SAFE_TIME);   // he wriggles free, then hops away
    return true;
  };

  /** The hero lost a life: he goes back to the first perch, so the restart is fair. */
  Boss.prototype.backToStart = function () {
    if (!this.isActive()) return;
    this.mud = [];
    this.hop = null;
    this.placeAt(this.perches[0]);
    this.throwsLeft = C.HUMDINGER_THROWS;
    this.setState('idle', 1.5);
  };

  /** Starts a hop: to a ground spot to rest (every few hops), otherwise to another perch. */
  Boss.prototype.hopAway = function (hero) {
    this.hops += 1;
    let spots = this.hops % C.HUMDINGER_REST_EVERY === 0 ? this.grounds : this.perches;
    spots = spots.filter((s) => s !== this.spot);
    // rest on the ground spot farther from the pup, otherwise pick any other perch
    let to;
    if (spots[0] && spots[0].ground) {
      const heroX = hero.x + hero.w / 2;
      to = spots.reduce((a, b) => (Math.abs(b.x - heroX) > Math.abs(a.x - heroX) ? b : a));
    } else {
      to = spots[Math.floor(Math.random() * spots.length)];
    }
    this.hop = { from: { x: this.fx, y: this.fy }, to, k: 0 };
    this.facing = to.x < this.fx ? -1 : 1;
    this.setState('hop');
  };

  /**
   * Throws one mud ball at the pup. It is a high lob: it goes up first, then drops
   * on the pup (slow enough to run away). It falls through the platforms.
   */
  Boss.prototype.throwMud = function (hero) {
    const G = C.MUD_GRAVITY;
    const sx = this.fx + this.facing * 20;
    const sy = this.fy - BODY_H + 10;
    const dx = hero.x + hero.w / 2 - sx;
    const dy = hero.y + hero.h / 2 - sy;            // > 0 when the pup is lower
    let vy = -C.MUD_LOB_SPEED;                       // upward speed of the lob
    const needed = -Math.sqrt(2 * G * Math.max(0, 40 - dy));   // a pup higher up needs a stronger throw
    if (needed < vy) vy = needed;
    const t = (-vy + Math.sqrt(vy * vy + 2 * G * dy)) / G;     // flight time until it reaches the pup
    this.mud.push(new MudBall(sx, sy, dx / t, vy, this.footY));
  };

  Boss.prototype.update = function (dt, world) {
    const hero = world.player;
    this.time += dt;
    this.timer -= dt;
    this.mud = this.mud.filter((m) => m.update(dt, world));
    const heroX = hero.x + hero.w / 2;

    switch (this.state) {
      case 'laugh':
        this.facing = heroX < this.fx ? -1 : 1;
        if (this.timer <= 0) this.setState('idle', 0.8);
        break;

      case 'idle':
        this.facing = heroX < this.fx ? -1 : 1;
        if (this.timer <= 0) {
          if (this.throwsLeft > 0) this.setState('throw', 0.6);   // wind up (a warning)
          else this.hopAway(hero);
        }
        break;

      case 'throw':
        this.facing = heroX < this.fx ? -1 : 1;
        if (this.timer <= 0) {
          this.throwMud(hero);
          this.throwsLeft -= 1;
          this.setState('idle', 0.7);
        }
        break;

      case 'hop': {
        const h = this.hop;
        h.k = Math.min(1, h.k + dt / C.HUMDINGER_HOP_TIME);
        const arc = 90 + Math.abs(h.to.y - h.from.y) * 0.5;
        this.fx = h.from.x + (h.to.x - h.from.x) * h.k;
        this.fy = h.from.y + (h.to.y - h.from.y) * h.k - Math.sin(h.k * Math.PI) * arc;
        if (h.k >= 1) {
          this.placeAt(h.to);
          this.hop = null;
          // one more mud ball per throw round after 3 catches (a little harder at the end)
          this.throwsLeft = C.HUMDINGER_THROWS + (this.calm >= 3 ? 1 : 0);
          if (h.to.ground) this.setState('tired', C.HUMDINGER_TIRED_TIME);
          else this.setState('idle', 0.5);
        }
        break;
      }

      case 'tired':
      case 'hurt':
        if (this.timer <= 0) this.hopAway(hero);
        break;

      case 'dizzy':
        if (this.timer <= 0) this.setState('idle', 0.4);
        break;

      default:
        break;
    }
    this.updateBox();
  };

  Boss.prototype.draw = function (ctx, cam) {
    if (!this.visible) return;
    this.mud.forEach((m) => m.draw(ctx, cam));

    const fx = this.fx - cam.x;
    const fy = this.fy - cam.y;
    const faceLeft = this.facing < 0;
    const blink = this.state === 'hurt' && Math.floor(this.time * 12) % 2 === 0;
    const shake = this.state === 'throw' ? Math.sin(this.time * 50) * 2 : 0;
    // tired: he sits lower and breathes heavily
    const sink = this.state === 'tired' ? 10 + Math.sin(this.time * 6) * 3 : 0;

    drawBag(ctx, fx + (faceLeft ? 34 : -34), fy - 60 + sink);
    drawMayor(ctx, fx + shake, fy + sink, faceLeft, blink ? 0.45 : 1);

    const headX = fx;
    const headY = fy - DRAW_SIZE + 30;

    if (this.state === 'throw') {
      // a mud ball in his raised hand
      ctx.fillStyle = '#6d4520';
      ctx.beginPath();
      ctx.arc(fx + this.facing * 30, fy - BODY_H - 10, MUD_R, 0, Math.PI * 2);
      ctx.fill();
      Game.draw.text(ctx, '!', headX, headY - 20,
        { size: 24, align: 'center', baseline: 'middle', color: '#ff5a4f', outlineWidth: 3 });
    }
    if (this.state === 'dizzy') {
      for (let i = 0; i < 3; i++) {
        const a = this.time * 5 + (i * Math.PI * 2) / 3;
        Game.boss.drawStar(ctx, headX + Math.cos(a) * 30, headY - 6 + Math.sin(a) * 8, 9);
      }
    }
    if (this.state === 'tired') {
      // sweat drops and a big "УФ!"
      ctx.fillStyle = '#7fd3ff';
      for (let i = 0; i < 2; i++) {
        const k = (this.time * 1.5 + i / 2) % 1;
        ctx.fillRect(headX + (i ? 26 : -30), headY + 10 + k * 30, 5, 8);
      }
      Game.draw.text(ctx, Game.texts.humdingerTired, headX, headY - 24,
        { size: 16, align: 'center', baseline: 'middle', color: '#ffd23f', outlineWidth: 2 });
    }
    if (this.state === 'laugh') drawBubble(ctx, fx, headY - 20, Game.texts.humdingerBossLine);
    if (this.state === 'caught') {
      drawCaughtNet(ctx, fx, fy);
      drawBubble(ctx, fx, headY - 20, Game.texts.humdingerCaught);
    }
  };

  /** Chase's big net over the caught mayor. */
  function drawCaughtNet(ctx, fx, fy) {
    const w = 110, h = 130;
    const x = fx - w / 2;
    const y = fy - h;
    ctx.save();
    ctx.strokeStyle = '#f2e6c9';
    ctx.lineWidth = 2;
    for (let i = 0; i <= w; i += 14) {
      ctx.beginPath(); ctx.moveTo(x + i, y); ctx.lineTo(x + i, fy); ctx.stroke();
    }
    for (let j = 0; j <= h; j += 14) {
      ctx.beginPath(); ctx.moveTo(x, y + j); ctx.lineTo(x + w, y + j); ctx.stroke();
    }
    ctx.strokeStyle = '#2f6fd0';     // blue rim
    ctx.lineWidth = 4;
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
  }

  return { Runner, Boss };
})();
