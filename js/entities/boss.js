/*
  entities/boss.js
  The grumpy Spinosaurus (boss of level 4, „Вулканът“).

  She is not bad – she is angry because someone took her eggs.
  The pup does not fight her: it CALMS her down. The calm bar has
  BOSS_CALM_MAX hearts; every heart is one calming hit:
    - jump on her back while she is dizzy (stars over her head),
    - or hit her with Rubble's wrecking ball (always counts, it hits really hard).
  She gets dizzy when:
    - she charges and bumps into the arena wall,
    - Marshall's water, Chase's net or Rex's dino call hits her.
  Skye just jumps on her back (her double jump makes it easy).

  Her moves (she picks the next one after a short rest):
    stomp  - she rears up and stomps: a shockwave runs along the ground both ways (jump over it!)
    charge - she roars, then runs head-down across the arena (jump over her or land on her back!)
    swipe  - when the pup is close behind her, she swipes her tail
  Landing on her back is always safe (the pup bounces). Touching her body
  from the side while she is not dizzy costs a life.

  The game screen (js/screens/game.js) checks the hero against her,
  her shockwaves and her tail, and tells her about ability hits.

  Exported (Game.boss):
    Spinosaurus(col, row, arena) - the level 4 boss
    drawStar(ctx, x, y, r)       - small yellow star (dizzy); also used by js/entities/humdinger.js

  Shared boss interface (the same in Humdinger's Boss, js/entities/humdinger.js):
    wake()          - the fight begins
    isActive()      - true while the fight is on (not asleep, not yet calm)
    isHarmful()     - true while touching the body costs a life
    isStunned()     - true while landing on top counts as a calming hit
    isCalm()        - true when the fight is won
    stun()          - ability hit (water, net, dino call); returns true if it counted
    calmHit(heroX)  - one calming hit (a heart fills); returns true if it counted
    backToStart()   - the hero lost a life: go back to the start position
    dangerBoxes()   - list of { x, y, w, h } boxes (besides the body) that cost a life
    update(dt, world), draw(ctx, cam)
    Fields: x, y, w, h (body hit box), footY (ground line), calm (hearts filled), max (hearts needed).

  State machine (this.state; this.timer counts down the time left in the state):
    sleep  -> roar          wake() (a 1 s roar, then idle)
    idle   -> swipe         timer over and the pup is close behind her (< 190 px)
    idle   -> roar          timer over, odd move: roar 0.8 s, then charge (this.next = 'charge')
    idle   -> stomp         timer over, even move
    roar   -> charge|idle   timer over (charge if this.next says so)
    charge -> dizzy         she reaches an arena wall (BONK)
    stomp  -> idle          after 0.8 s: two shockwaves start, one each way
    swipe  -> idle          0.6 s wiggle, then the tail hits for 0.3 s
    dizzy  -> idle          after DIZZY_TIME
    hurt   -> idle          after BOSS_SAFE_TIME (a calming hit that did not finish the fight)
    any active -> dizzy     stun() (not while 'hurt')
    any active -> hurt|calm calmHit() (calm when calm >= max)
    any active -> idle      backToStart()

  Config constants used: TILE, BOSS_CALM_MAX, BOSS_SAFE_TIME.
  Tuning constants that only matter here are at the top of the module (DRAW_SIZE ... DIZZY_TIME).

  How js/screens/game.js uses it:
    - creates it from the 'boss' spawn with level.arena ({ from, to, groundRow });
    - calls wake() when the hero walks into the arena (and closes the gate);
    - every frame: update(dt, world), then checks the hero against the body
      (stomp on top while isStunned() -> calmHit; touch while isHarmful() -> lose a life)
      and against dangerBoxes();
    - Rubble's wrecking ball calls calmHit() directly; water, net and dino call call stun();
    - backToStart() after the hero loses a life; isCalm() / calm / max drive the ending and the HUD bar.
*/

Game.boss = (function () {
  const T = () => Game.config.TILE;

  const DRAW_SIZE = 250;        // picture size (px)
  const BODY_W = 170;           // hit box (smaller than the picture)
  const BODY_H = 130;           // (her sail counts: landing on it is landing on her back)
  const CHARGE_H = 80;          // lower hit box while she charges head-down, so every pup can jump over her
  const WALK_SPEED = 70;        // px/s while she walks to the pup
  const CHARGE_SPEED = 400;     // px/s while she charges
  const WAVE_SPEED = 300;       // px/s of a stomp shockwave
  const DIZZY_TIME = 2.8;       // seconds she stays dizzy

  /**
   * The Spinosaurus standing on block (col,row).
   * arena = { from, to }: first and last free column of her arena (she stays between them).
   * She starts asleep ('sleep') until wake() is called.
   * @constructor
   * @param {number} col - map column of the 'boss' spawn
   * @param {number} row - map row of the 'boss' spawn
   * @param {{from:number, to:number}} arena - level.arena (columns)
   */
  function Spinosaurus(col, row, arena) {
    // ground line under her feet (world px)
    this.footY = (row + 1) * T();
    this.minX = arena.from * T();               // left edge of the arena (inside)
    this.maxX = (arena.to + 1) * T() - BODY_W;  // right-most x of her body
    // body hit box size (h gets lower while she charges, see update())
    this.w = BODY_W;
    this.h = BODY_H;
    // start x (left of the body box): centered on the spawn block, but inside the arena
    this.homeX = Math.min(this.maxX, col * T() + T() / 2 - BODY_W / 2);
    this.x = this.homeX;
    this.y = this.footY - BODY_H;
    this.facing = -1;            // -1 = looks left (picture faces right, so it is mirrored)
    this.state = 'sleep';        // sleep | idle | stomp | roar | charge | swipe | dizzy | hurt | calm
    // seconds left in the current state (may go below 0, e.g. during the swipe)
    this.timer = 0;
    this.time = 0;               // for animations
    this.calm = 0;               // hearts filled (0..max)
    this.max = Game.config.BOSS_CALM_MAX;   // hearts needed (the HUD reads it)
    this.waves = [];             // stomp shockwaves { x, dir }
    this.lift = 0;               // how high she rears up for a stomp (px)
    this.moveCount = 0;          // used to take turns between stomp and charge
    this.tailActive = false;     // true while her tail swipe can hit
    this.happy = 0;              // hearts floating up when she is calm
  }

  /**
   * The fight begins: she roars for 1 s, then goes to 'idle'.
   * Shared boss interface. Sets this.next (the state after the roar).
   * @returns {void}
   */
  Spinosaurus.prototype.wake = function () {
    this.setState('roar', 1.0);
    this.next = 'idle';
  };

  /**
   * Switches to a new state and sets its timer. Always turns the tail swipe off.
   * @param {string} state - the new state (see the list in the header)
   * @param {number} [time] - seconds for this.timer (default 0)
   * @returns {void}
   */
  Spinosaurus.prototype.setState = function (state, time) {
    this.state = state;
    this.timer = time || 0;
    this.tailActive = false;
  };

  /**
   * True while touching her body costs a life (shared boss interface).
   * Safe states: sleep, dizzy, hurt, calm.
   * @returns {boolean}
   */
  Spinosaurus.prototype.isHarmful = function () {
    return ['idle', 'stomp', 'roar', 'charge', 'swipe'].indexOf(this.state) >= 0;
  };

  /**
   * True while the fight is on (she can be stunned or calmed). Shared boss interface.
   * @returns {boolean}
   */
  Spinosaurus.prototype.isActive = function () {
    return this.state !== 'sleep' && this.state !== 'calm';
  };

  /**
   * True when she is calm (the fight is won). Shared boss interface.
   * @returns {boolean}
   */
  Spinosaurus.prototype.isCalm = function () {
    return this.state === 'calm';
  };

  /**
   * Danger box of the tail swipe (behind her), or null.
   * The box is 120 px wide and 60 px high on the ground. It overlaps her body by 30 px
   * on the back side: left of her when she faces right, right of her when she faces left.
   * @returns {?{x:number, y:number, w:number, h:number}} world px, or null when the tail is not hitting
   */
  Spinosaurus.prototype.tailBox = function () {
    if (!this.tailActive) return null;
    const w = 120;
    const x = this.facing > 0 ? this.x - w + 30 : this.x + this.w - 30;
    return { x, y: this.footY - 60, w, h: 60 };
  };

  /**
   * Danger boxes of the shockwaves: 36 x 30 px on the ground, centered on each wave x.
   * @returns {Array<{x:number, y:number, w:number, h:number}>} a new array (world px)
   */
  Spinosaurus.prototype.waveBoxes = function () {
    return this.waves.map((wv) => ({ x: wv.x - 18, y: this.footY - 30, w: 36, h: 30 }));
  };

  /**
   * Every danger box besides her body: the shockwaves and the tail swipe (shared boss interface).
   * game.js costs the hero a life when he overlaps any of them (unless he is invincible).
   * @returns {Array<{x:number, y:number, w:number, h:number}>} world px
   */
  Spinosaurus.prototype.dangerBoxes = function () {
    const boxes = this.waveBoxes();
    const tail = this.tailBox();
    if (tail) boxes.push(tail);
    return boxes;
  };

  /**
   * True while landing on her back counts as a calming hit (she is dizzy). Shared boss interface.
   * @returns {boolean}
   */
  Spinosaurus.prototype.isStunned = function () {
    return this.state === 'dizzy';
  };

  /**
   * Ability hit (water, net, dino call): she gets dizzy for DIZZY_TIME. Shared boss interface.
   * A hit while she is already dizzy counts but does not restart the dizzy time.
   * @returns {boolean} true if she was hit; false when the fight is not on or she is 'hurt'
   */
  Spinosaurus.prototype.stun = function () {
    if (!this.isActive() || this.state === 'hurt') return false;
    if (this.state !== 'dizzy') this.setState('dizzy', DIZZY_TIME);
    return true;
  };

  /**
   * One calming hit: a heart fills. Shared boss interface.
   * Clears her shockwaves. The last heart makes her calm (state 'calm', hearts float up);
   * otherwise she goes 'hurt' for BOSS_SAFE_TIME (no second hit in that time)
   * and turns toward the side of the pup.
   * @param {number} heroX - center x of the hero (world px)
   * @returns {boolean} true if it counted; false when the fight is not on or she is 'hurt'
   */
  Spinosaurus.prototype.calmHit = function (heroX) {
    if (!this.isActive() || this.state === 'hurt') return false;
    this.calm += 1;
    this.waves = [];
    if (this.calm >= this.max) {
      this.setState('calm');
      this.happy = 99;
      return true;
    }
    // She shakes it off and steps away from the pup.
    this.setState('hurt', Game.config.BOSS_SAFE_TIME);
    this.facing = heroX < this.x + this.w / 2 ? -1 : 1;
    return true;
  };

  /**
   * The hero lost a life: she goes back to her corner, so the restart is fair.
   * Shared boss interface. Clears the shockwaves, keeps the hearts already filled,
   * and rests 1.5 s ('idle') before the next move. Does nothing if the fight is not on.
   * @returns {void}
   */
  Spinosaurus.prototype.backToStart = function () {
    if (!this.isActive()) return;
    this.x = this.homeX;
    this.facing = -1;
    this.waves = [];
    this.lift = 0;
    this.setState('idle', 1.5);
  };

  /**
   * Picks her next move (called from 'idle' when its timer is over):
   * a tail swipe if the pup is close behind her, otherwise charge and stomp take turns
   * (odd moves: roar then charge; even moves: stomp). She turns to the pup first.
   * @param {{x:number, y:number, w:number, h:number}} hero - the player
   * @returns {void} Changes the state (and this.facing, this.moveCount, this.next).
   */
  Spinosaurus.prototype.chooseMove = function (hero) {
    const heroX = hero.x + hero.w / 2;
    const myX = this.x + this.w / 2;
    // the pup is behind her when its side is opposite to the way she faces
    const behind = (heroX - myX) * this.facing < 0;
    if (behind && Math.abs(heroX - myX) < 190) {
      this.setState('swipe', 0.6);      // 0.6 s wiggle (warning), then the swipe
      return;
    }
    this.moveCount += 1;
    this.facing = heroX < myX ? -1 : 1;
    if (this.moveCount % 2 === 1) {
      this.setState('roar', 0.8);   // roar first (a warning), then charge
      this.next = 'charge';
    } else {
      this.setState('stomp', 0.8);
    }
  };

  /**
   * One frame of the fight: moves the shockwaves, runs the state machine
   * (see the header), keeps her inside the arena and updates her hit box.
   * Also runs while she sleeps (nothing happens then besides the clocks).
   * @param {number} dt - frame time (seconds)
   * @param {object} world - the game world (uses world.player; adds dust with Game.effects.burst)
   * @returns {void}
   */
  Spinosaurus.prototype.update = function (dt, world) {
    const hero = world.player;
    this.time += dt;
    this.timer -= dt;
    this.happy = Math.max(0, this.happy - dt);

    // shockwaves run along the ground and stop at the arena walls
    this.waves.forEach((wv) => { wv.x += wv.dir * WAVE_SPEED * dt; });
    this.waves = this.waves.filter((wv) => wv.x > this.minX && wv.x < this.maxX + this.w);

    const heroX = hero.x + hero.w / 2;
    const myX = this.x + this.w / 2;

    switch (this.state) {
      case 'idle':
        // turn to the pup and walk slowly towards it
        this.facing = heroX < myX ? -1 : 1;
        if (Math.abs(heroX - myX) > 150) this.x += this.facing * WALK_SPEED * dt;
        if (this.timer <= 0) this.chooseMove(hero);
        break;

      case 'roar':
        if (this.timer <= 0) {
          if (this.next === 'charge') this.setState('charge');
          else this.setState('idle', 1.0);
          this.next = null;
        }
        break;

      case 'charge':
        this.x += this.facing * CHARGE_SPEED * dt;
        if (this.x <= this.minX || this.x >= this.maxX) {
          // BONK! She bumps into the wall and gets dizzy.
          this.x = Math.max(this.minX, Math.min(this.maxX, this.x));
          Game.effects.burst(world, this.facing > 0 ? this.x + this.w : this.x, this.footY - 80,
            '#8d7b68', 16, { speed: 240 });
          this.setState('dizzy', DIZZY_TIME);
        }
        break;

      case 'stomp': {
        // rear up, then come down hard
        // k goes 0..1 over the 0.8 s stomp; sin(k * PI) lifts her up to 30 px and back down
        const k = 1 - Math.max(0, this.timer) / 0.8;
        this.lift = Math.sin(Math.min(1, k) * Math.PI) * 30;
        if (this.timer <= 0) {
          this.lift = 0;
          // two waves start 60 px from her center and run away from her
          this.waves.push({ x: myX - 60, dir: -1 }, { x: myX + 60, dir: 1 });
          Game.effects.burst(world, myX, this.footY, '#a08a6e', 18, { speed: 220, up: 80 });
          this.setState('idle', 1.4);
        }
        break;
      }

      case 'swipe':
        // 0.6 s warning, then the tail hits for 0.3 s
        this.tailActive = this.timer <= 0 && this.timer > -0.3;
        if (this.timer <= -0.3) this.setState('idle', 1.0);
        break;

      case 'dizzy':
      case 'hurt':
        if (this.timer <= 0) this.setState('idle', 1.0);
        break;

      default:
        break;
    }

    // keep her inside the arena
    this.x = Math.max(this.minX, Math.min(this.maxX, this.x));
    // the hit box stands on footY; it is lower while charging and rises with the stomp lift
    this.h = this.state === 'charge' ? CHARGE_H : BODY_H;
    this.y = this.footY - this.h - this.lift;
  };

  /**
   * Draws the shockwaves, her picture (mirrored when she faces left, tilted while
   * swiping or charging, blinking while 'hurt') and the signs over her head:
   * stars (dizzy), "!" (roar or swipe warning), hearts (calm).
   * @param {CanvasRenderingContext2D} ctx - canvas to draw on
   * @param {{x:number, y:number}} cam - camera (top-left of the view in world px)
   * @returns {void}
   */
  Spinosaurus.prototype.draw = function (ctx, cam) {
    const footX = this.x + this.w / 2 - cam.x;
    const footY = this.footY - this.lift - cam.y;

    // shockwaves: dusty rings running along the ground
    this.waves.forEach((wv) => {
      const x = wv.x - cam.x;
      const y = this.footY - cam.y;
      ctx.fillStyle = '#c9a77a';
      ctx.beginPath();
      ctx.ellipse(x, y - 12, 18, 16, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff9b3d';
      ctx.fillRect(x - 14, y - 4, 28, 4);
    });

    // body (blinks while she shakes off a calming hit)
    const blink = this.state === 'hurt' && Math.floor(this.time * 12) % 2 === 0;
    const shake = this.state === 'roar' ? Math.sin(this.time * 60) * 3 : 0;
    const wiggle = this.state === 'swipe' && this.timer > 0 ? Math.sin(this.time * 30) * 4 : 0;
    // lean: tail swipe, or head-down while charging
    const tilt = this.tailActive ? this.facing * 0.12 : this.state === 'charge' ? this.facing * 0.1 : 0;
    ctx.save();
    if (blink) ctx.globalAlpha = 0.45;
    ctx.translate(footX + shake + wiggle, footY + 6);
    ctx.rotate(tilt);
    if (this.facing < 0) ctx.scale(-1, 1);
    Game.assets.drawImage(ctx, 'spinosaurus', -DRAW_SIZE / 2, -DRAW_SIZE, DRAW_SIZE, DRAW_SIZE, false);
    ctx.restore();

    // rough head position in the picture (70 px forward, 60 px below the top)
    const headX = footX + this.facing * 70;
    const headY = footY - DRAW_SIZE + 60;

    // dizzy: stars circle over her head
    if (this.state === 'dizzy') {
      for (let i = 0; i < 3; i++) {
        // three stars 120 degrees apart on a flat ellipse, turning over time
        const a = this.time * 5 + (i * Math.PI * 2) / 3;
        drawStar(ctx, headX + Math.cos(a) * 34, headY - 10 + Math.sin(a) * 10, 9);
      }
    }
    // roar: a big "!" (watch out)
    if (this.state === 'roar' || (this.state === 'swipe' && this.timer > 0)) {
      Game.draw.text(ctx, '!', headX, headY - 26,
        { size: 24, align: 'center', baseline: 'middle', color: '#ff5a4f', outlineWidth: 3 });
    }
    // calm: hearts float up
    if (this.state === 'calm') {
      for (let i = 0; i < 3; i++) {
        // k = 0..1 rise progress, offset per heart; they fade out as they rise 70 px
        const k = (this.time * 0.6 + i / 3) % 1;
        ctx.save();
        ctx.globalAlpha = 1 - k;
        Game.items.drawIcon(ctx, 'heart', headX - 20 + i * 20, headY - k * 70, 16);
        ctx.restore();
      }
    }
  };

  /**
   * Small yellow five-pointed star (dizzy). Exported: Humdinger uses it too.
   * @param {CanvasRenderingContext2D} ctx - canvas to draw on
   * @param {number} x - center x (screen px)
   * @param {number} y - center y (screen px)
   * @param {number} r - outer radius (px); the inner points are at 0.45 * r
   * @returns {void}
   */
  function drawStar(ctx, x, y, r) {
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    // 10 points, 36 degrees apart, starting at the top: even = tip, odd = inner corner
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 === 0 ? r : r * 0.45;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
  }

  // drawStar is shared with Humdinger (js/entities/humdinger.js)
  return { Spinosaurus, drawStar };
})();
