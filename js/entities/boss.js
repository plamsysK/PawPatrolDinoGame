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
   */
  function Spinosaurus(col, row, arena) {
    this.footY = (row + 1) * T();
    this.minX = arena.from * T();               // left edge of the arena (inside)
    this.maxX = (arena.to + 1) * T() - BODY_W;  // right-most x of her body
    this.w = BODY_W;
    this.h = BODY_H;
    this.homeX = Math.min(this.maxX, col * T() + T() / 2 - BODY_W / 2);
    this.x = this.homeX;
    this.y = this.footY - BODY_H;
    this.facing = -1;            // -1 = looks left (picture faces right, so it is mirrored)
    this.state = 'sleep';        // sleep | idle | stomp | roar | charge | swipe | dizzy | hurt | calm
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

  /** The fight begins. */
  Spinosaurus.prototype.wake = function () {
    this.setState('roar', 1.0);
    this.next = 'idle';
  };

  Spinosaurus.prototype.setState = function (state, time) {
    this.state = state;
    this.timer = time || 0;
    this.tailActive = false;
  };

  /** True while touching her body costs a life. */
  Spinosaurus.prototype.isHarmful = function () {
    return ['idle', 'stomp', 'roar', 'charge', 'swipe'].indexOf(this.state) >= 0;
  };

  /** True while the fight is on (she can be stunned or calmed). */
  Spinosaurus.prototype.isActive = function () {
    return this.state !== 'sleep' && this.state !== 'calm';
  };

  /** True when she is calm (the fight is won). */
  Spinosaurus.prototype.isCalm = function () {
    return this.state === 'calm';
  };

  /** Danger box of the tail swipe (behind her), or null. */
  Spinosaurus.prototype.tailBox = function () {
    if (!this.tailActive) return null;
    const w = 120;
    const x = this.facing > 0 ? this.x - w + 30 : this.x + this.w - 30;
    return { x, y: this.footY - 60, w, h: 60 };
  };

  /** Danger boxes of the shockwaves. */
  Spinosaurus.prototype.waveBoxes = function () {
    return this.waves.map((wv) => ({ x: wv.x - 18, y: this.footY - 30, w: 36, h: 30 }));
  };

  /** Every danger box besides her body: the shockwaves and the tail swipe (shared boss interface). */
  Spinosaurus.prototype.dangerBoxes = function () {
    const boxes = this.waveBoxes();
    const tail = this.tailBox();
    if (tail) boxes.push(tail);
    return boxes;
  };

  /** True while landing on her back counts as a calming hit (she is dizzy). */
  Spinosaurus.prototype.isStunned = function () {
    return this.state === 'dizzy';
  };

  /** Ability hit (water, net, dino call): she gets dizzy. Returns true if she was hit. */
  Spinosaurus.prototype.stun = function () {
    if (!this.isActive() || this.state === 'hurt') return false;
    if (this.state !== 'dizzy') this.setState('dizzy', DIZZY_TIME);
    return true;
  };

  /** One calming hit: a heart fills. Returns true if it counted. */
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

  /** The hero lost a life: she goes back to her corner, so the restart is fair. */
  Spinosaurus.prototype.backToStart = function () {
    if (!this.isActive()) return;
    this.x = this.homeX;
    this.facing = -1;
    this.waves = [];
    this.lift = 0;
    this.setState('idle', 1.5);
  };

  /** Picks her next move. */
  Spinosaurus.prototype.chooseMove = function (hero) {
    const heroX = hero.x + hero.w / 2;
    const myX = this.x + this.w / 2;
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
        const k = 1 - Math.max(0, this.timer) / 0.8;
        this.lift = Math.sin(Math.min(1, k) * Math.PI) * 30;
        if (this.timer <= 0) {
          this.lift = 0;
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
    this.h = this.state === 'charge' ? CHARGE_H : BODY_H;
    this.y = this.footY - this.h - this.lift;
  };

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

    const headX = footX + this.facing * 70;
    const headY = footY - DRAW_SIZE + 60;

    // dizzy: stars circle over her head
    if (this.state === 'dizzy') {
      for (let i = 0; i < 3; i++) {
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
        const k = (this.time * 0.6 + i / 3) % 1;
        ctx.save();
        ctx.globalAlpha = 1 - k;
        Game.items.drawIcon(ctx, 'heart', headX - 20 + i * 20, headY - k * 70, 16);
        ctx.restore();
      }
    }
  };

  /** Small yellow star (dizzy). */
  function drawStar(ctx, x, y, r) {
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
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
