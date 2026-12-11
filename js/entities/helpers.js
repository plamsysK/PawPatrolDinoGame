/*
  entities/helpers.js
  Friendly characters in the level:
    Checkpoint - the triceratops; touching him saves your place (respawn point)
    BabyDino   - the lost baby T. rex; touching it makes it follow you
    Timi       - the big orange T. rex at the finish; bring him the baby and the eggs
    EndSign    - the „КРАЙ“ sign at the end of the training level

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

  // ---------- Lost baby T. rex ----------

  /** The lost baby dino, waiting on block (col,row) until the hero finds it. */
  function BabyDino(col, row) {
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
    drawStanding(ctx, 'babyTrex', fx, fy + hop, 72, this.facingLeft);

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

  return { Checkpoint, BabyDino, Timi, EndSign };
})();
