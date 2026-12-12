/*
  entities/helpers.js
  Friendly characters in the level:
    Checkpoint - the triceratops; touching him saves your place (respawn point)
    BabyDino   - the lost baby dino (T. rex, compsognathus...); touching it makes it follow you
    Timi       - the big orange T. rex at the finish; bring him the baby and the eggs
    EndSign    - the „КРАЙ“ sign at the end of the training level
    Glachka    - the little red T. rex; gives hints (one or several bubbles) when the hero comes close
    Humdinger  - the mayor holding a big stolen egg (short scene in level 2)
    SpinoMom   - the happy mama Spinosaurus who gets her eggs back (level 5 ending)

  All of them stand on the ground of the map block they were placed in.
  They face left, toward the hero who comes from the left.
*/

Game.helpers = (function () {
  const T = () => Game.config.TILE;

  /** Draws a helper picture with its feet at (footX, footY), facing left. */
  function drawStanding(ctx, image, footX, footY, size, faceLeft) {
    ctx.save();
    ctx.translate(footX, footY);
    if (faceLeft) ctx.scale(-1, 1);
    Game.assets.drawImage(ctx, image, -size / 2, -size, size, size, false);
    ctx.restore();
  }

  // ---------- Triceratops checkpoint ----------

  /** The triceratops checkpoint, standing on block (col,row). */
  function Checkpoint(col, row) {
    this.footX = col * T() + T() / 2;
    this.footY = (row + 1) * T();
    // touch zone (a bit wider than the block)
    this.x = this.footX - 50;
    this.y = this.footY - 90;
    this.w = 100;
    this.h = 90;
    this.active = false;
    this.flag = 0;          // 0..1 how high the flag is raised
    this.hop = 0;           // happy hop when activated
  }

  /** Respawn position for the hero (top-left of a block, like level.start). */
  Checkpoint.prototype.respawnPoint = function () {
    return { x: this.footX - T() / 2, y: this.footY - T() };
  };

  Checkpoint.prototype.activate = function () {
    this.active = true;
    this.hop = 0.5;
  };

  Checkpoint.prototype.update = function (dt) {
    if (this.active) this.flag = Math.min(1, this.flag + dt * 2);
    this.hop = Math.max(0, this.hop - dt);
  };

  Checkpoint.prototype.draw = function (ctx, cam) {
    const fx = this.footX - cam.x;
    const fy = this.footY - cam.y;

    // Flag pole behind him; the PAW flag rises when the checkpoint is active.
    const poleX = fx + 46;
    ctx.fillStyle = '#6d4520';
    ctx.fillRect(poleX, fy - 110, 5, 110);
    const flagY = fy - 30 - this.flag * 76;
    ctx.fillStyle = this.active ? '#3f9e4a' : '#9a9a9a';
    ctx.beginPath();
    ctx.moveTo(poleX + 5, flagY);
    ctx.lineTo(poleX + 41, flagY + 12);
    ctx.lineTo(poleX + 5, flagY + 24);
    ctx.fill();
    Game.draw.pawPrint(ctx, poleX + 18, flagY + 13, 12, '#ffffff');

    const hop = this.hop > 0 ? -Math.sin((this.hop / 0.5) * Math.PI) * 14 : 0;
    drawStanding(ctx, 'triceratops', fx, fy + hop, 120, true);
  };

  // ---------- Lost baby dino ----------

  /**
   * The lost baby dino, waiting on block (col,row) until the hero finds it.
   * image = picture name in assets.js (default the baby T. rex; levels can choose another baby).
   */
  function BabyDino(col, row, image) {
    this.image = image || 'babyTrex';
    this.footX = col * T() + T() / 2;
    this.footY = (row + 1) * T();
    this.x = this.footX - 26;
    this.y = this.footY - 50;
    this.w = 52;
    this.h = 50;
    this.following = false;
    this.facingLeft = true;
    this.time = 0;
  }

  /**
   * Moves the baby while it follows the hero.
   * target = an older position of the hero's feet (from the trail in game.js),
   * so the baby walks the same path a little behind.
   */
  BabyDino.prototype.follow = function (target) {
    if (Math.abs(target.x - this.footX) > 1) this.facingLeft = target.x < this.footX;
    this.footX = target.x;
    this.footY = target.y;
    this.x = this.footX - 26;
    this.y = this.footY - 50;
  };

  BabyDino.prototype.update = function (dt) {
    this.time += dt;
  };

  BabyDino.prototype.draw = function (ctx, cam) {
    const fx = this.footX - cam.x;
    const fy = this.footY - cam.y;
    // little hops: excited while waiting, walking while following
    const hop = -Math.abs(Math.sin(this.time * (this.following ? 10 : 4))) * (this.following ? 4 : 6);
    drawStanding(ctx, this.image, fx, fy + hop, 72, this.facingLeft);

    // "!" bubble while waiting to be found
    if (!this.following) {
      Game.draw.panel(ctx, fx - 12, fy - 92, 24, 26, '#ffffff', '#2c3e70', 2, 6);
      Game.draw.text(ctx, '!', fx, fy - 78, { size: 16, align: 'center', baseline: 'middle', color: '#d8402f' });
    }
  };

  // ---------- Timi at the finish ----------

  /** Timi, the big orange T. rex, waiting at the finish on block (col,row). */
  function Timi(col, row) {
    this.footX = col * T() + T() / 2;
    this.footY = (row + 1) * T();
    this.x = this.footX - 90;      // zone starts in front of him
    this.y = this.footY - 160;
    this.w = 140;
    this.h = 160;
    this.time = 0;
    this.happy = 0;                // happy dance when the mission is done
  }

  Timi.prototype.update = function (dt) {
    this.time += dt;
    this.happy = Math.max(0, this.happy - dt);
  };

  Timi.prototype.draw = function (ctx, cam) {
    const fx = this.footX - cam.x;
    const fy = this.footY - cam.y;
    const hop = this.happy > 0 ? -Math.abs(Math.sin(this.time * 8)) * 16 : -Math.abs(Math.sin(this.time * 1.5)) * 3;
    drawStanding(ctx, 'timi', fx, fy + hop, 170, true);
  };

  // ---------- End sign (training level) ----------

  /** The wooden end sign „КРАЙ“ on block (col,row). Passing it ends the training. */
  function EndSign(col, row) {
    this.x = col * T();
    this.y = row * T();
  }

  EndSign.prototype.draw = function (ctx, cam) {
    const t = T();
    const x = Math.round(this.x - cam.x);
    const y = Math.round(this.y - cam.y);
    ctx.fillStyle = '#6d4520';                       // post
    ctx.fillRect(x + t / 2 - 4, y + 8, 8, t - 8);
    Game.draw.panel(ctx, x - 14, y - 10, t + 28, 28, '#c8904f', '#5a3712', 3, 4);  // board
    Game.draw.text(ctx, Game.texts.trainingEnd, x + t / 2, y + 4,
      { size: 8, align: 'center', baseline: 'middle', color: '#3a1f04' });
  };

  // ---------- Glachka with a hint ----------

  const HINT_SHOW_TIME = 3.5;   // seconds each bubble stays when Glachka has more than one hint

  /**
   * Glachka (the little red T. rex) on block (col,row).
   * text = one hint, or a list of hints: she says them one after the other
   * (and again from the start) while the hero is near.
   */
  function Glachka(col, row, text) {
    this.footX = col * T() + T() / 2;
    this.footY = (row + 1) * T();
    this.texts = Array.isArray(text) ? text : [text];
    this.near = false;      // set by update() every frame
    this.talkTime = 0;      // how long she has been talking (picks the bubble)
    this.time = Math.random() * 2;
  }

  Glachka.prototype.update = function (dt, player) {
    this.time += dt;
    const dx = (player.x + player.w / 2) - this.footX;
    this.near = Math.abs(dx) < Game.config.HINT_DISTANCE && Math.abs(player.y + player.h - this.footY) < 150;
    this.facingLeft = dx < 0;
    // start from the first hint every time the hero comes back
    this.talkTime = this.near ? this.talkTime + dt : 0;
  };

  /** The hint she is saying now. */
  Glachka.prototype.currentText = function () {
    return this.texts[Math.floor(this.talkTime / HINT_SHOW_TIME) % this.texts.length];
  };

  Glachka.prototype.draw = function (ctx, cam) {
    const fx = this.footX - cam.x;
    const fy = this.footY - cam.y;
    const hop = -Math.abs(Math.sin(this.time * (this.near ? 6 : 2))) * (this.near ? 6 : 2);
    drawStanding(ctx, 'glachka', fx, fy + hop, 80, this.facingLeft);

    if (this.near) {
      // speech bubble above her
      const text = this.currentText();
      const w = 300;
      const lines = Math.ceil(text.length / 30);
      const h = 34 + lines * 14;
      const bx = Math.max(10, Math.min(Game.config.WIDTH - w - 10, fx - w / 2));
      const by = fy - 96 - h;
      Game.draw.panel(ctx, bx, by, w, h, '#fffaf0', '#d8402f', 3, 10);
      ctx.fillStyle = '#fffaf0';
      ctx.beginPath();                     // little tail pointing at her
      ctx.moveTo(fx - 8, by + h - 2);
      ctx.lineTo(fx + 8, by + h - 2);
      ctx.lineTo(fx, by + h + 12);
      ctx.fill();
      Game.draw.text(ctx, Game.texts.glachkaName, bx + 12, by + 10, { size: 8, color: '#d8402f' });
      // "1/2" in the corner when she has more than one hint
      if (this.texts.length > 1) {
        const n = Math.floor(this.talkTime / HINT_SHOW_TIME) % this.texts.length + 1;
        Game.draw.text(ctx, n + '/' + this.texts.length, bx + w - 12, by + 10,
          { size: 8, align: 'right', color: '#9a9a9a' });
      }
      Game.draw.wrapText(ctx, text, bx + 12, by + 26, w - 24, 14, { size: 8, color: '#2c3e70' });
    } else {
      // a small "?" shows she has something to say
      Game.draw.text(ctx, '?', fx, fy - 96 + Math.sin(this.time * 3) * 3,
        { size: 16, align: 'center', baseline: 'middle', color: '#ffd23f', outlineWidth: 2 });
    }
  };

  // ---------- Mayor Humdinger (level 2 scene) ----------

  /**
   * Humdinger stands on block (col,row) holding a big stolen dino egg.
   * When the scene starts he laughs, then runs away to the right.
   */
  function Humdinger(col, row) {
    this.footX = col * T() + T() / 2;
    this.footY = (row + 1) * T();
    this.state = 'wait';    // 'wait' | 'laugh' | 'run' | 'gone'
    this.time = 0;
  }

  Humdinger.prototype.update = function (dt) {
    this.time += dt;
    if (this.state === 'laugh' && this.time > 2.2) this.state = 'run';
    if (this.state === 'run') {
      this.footX += 360 * dt;
      if (this.time > Game.config.SCENE_TIME) this.state = 'gone';
    }
  };

  /** Starts the scene (laugh, then run away). */
  Humdinger.prototype.start = function () {
    this.state = 'laugh';
    this.time = 0;
  };

  Humdinger.prototype.draw = function (ctx, cam) {
    if (this.state === 'gone') return;
    const fx = this.footX - cam.x;
    const fy = this.footY - cam.y;
    const bob = this.state === 'run' ? -Math.abs(Math.sin(this.time * 14)) * 8 : 0;

    // He looks at the hero (left) and turns right to run away.
    const faceLeft = this.state !== 'run';
    drawStanding(ctx, 'humdinger', fx, fy + bob, 170, faceLeft);

    // one big stolen dino egg held in his hands (in front of him, at hand height)
    Game.items.drawIcon(ctx, 'egg', fx + (faceLeft ? 4 : -4), fy - 78 + bob, 46);

    if (this.state === 'laugh') {
      const w = 260;
      const bx = Math.max(10, Math.min(Game.config.WIDTH - w - 10, fx - w / 2)); // stay on screen
      const by = fy - 230;
      Game.draw.panel(ctx, bx, by, w, 46, '#f3e9ff', '#5b3e9e', 3, 10);
      Game.draw.wrapText(ctx, Game.texts.humdingerLine, bx + 12, by + 10, w - 24, 14,
        { size: 8, color: '#3b2a6e'});
    }
  };

  // ---------- Mama Spinosaurus (level 5 ending) ----------

  /**
   * The happy mama Spinosaurus who comes for her eggs at the end of level 5.
   * She walks in from fromX (right, off screen) to toX, with her feet at footY.
   */
  function SpinoMom(fromX, toX, footY) {
    this.footX = fromX;
    this.toX = toX;
    this.footY = footY;
    this.arrived = false;
    this.time = 0;
  }

  SpinoMom.prototype.update = function (dt) {
    this.time += dt;
    if (!this.arrived) {
      this.footX = Math.max(this.toX, this.footX - 160 * dt);
      if (this.footX <= this.toX) this.arrived = true;
    }
  };

  SpinoMom.prototype.draw = function (ctx, cam) {
    const fx = this.footX - cam.x;
    const fy = this.footY - cam.y;
    const bob = this.arrived ? 0 : -Math.abs(Math.sin(this.time * 6)) * 6;
    drawStanding(ctx, 'spinosaurus', fx, fy + 6 + bob, 230, true);
    if (this.arrived) {
      // hearts float up: she has her eggs back
      for (let i = 0; i < 3; i++) {
        const k = (this.time * 0.6 + i / 3) % 1;
        ctx.save();
        ctx.globalAlpha = 1 - k;
        Game.items.drawIcon(ctx, 'heart', fx - 90 + i * 20, fy - 190 - k * 70, 16);
        ctx.restore();
      }
    }
  };

  return { Checkpoint, BabyDino, Timi, EndSign, Glachka, Humdinger, SpinoMom };
})();
