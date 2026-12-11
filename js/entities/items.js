/*
  entities/items.js
  Things the hero collects: paw coins, lost dino eggs and the PAW Patrol badge.
  Also draws their icons (used on the map, in the HUD and in effects).

    Game.items.Item       - an item lying in the level ('coin' or 'egg')
    Game.items.drawIcon   - draws an icon by type, centered at (x, y)
*/

Game.items = (function () {
  /** Paw coin: gold circle with a white paw print. squeeze (0..1) fakes spinning. */
  function drawCoin(ctx, x, y, size, squeeze) {
    const r = size / 2;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(squeeze === undefined ? 1 : Math.max(0.15, squeeze), 1);
    ctx.fillStyle = '#c98a12';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(0, 0, r - 3, 0, Math.PI * 2);
    ctx.fill();
    Game.draw.pawPrint(ctx, 0, 1, size * 0.55, '#fff6dc');
    ctx.restore();
  }

  /** Dino egg: cream oval with green spots and a brown outline. */
  function drawEgg(ctx, x, y, size) {
    const rx = size * 0.36;
    const ry = size * 0.46;
    ctx.save();
    ctx.fillStyle = '#fff3d6';
    ctx.strokeStyle = '#6b4a1f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7ab55c';
    [[-0.3, -0.35, 0.12], [0.25, -0.1, 0.1], [-0.1, 0.25, 0.13], [0.3, 0.4, 0.07]].forEach(([dx, dy, s]) => {
      ctx.beginPath();
      ctx.arc(x + dx * size * 0.7, y + dy * size * 0.7, s * size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  /** PAW Patrol badge: grey shield with a red center and a white paw print. */
  function drawBadge(ctx, x, y, size) {
    const s = size / 2;
    ctx.save();
    ctx.translate(x, y);
    // shield outline
    ctx.fillStyle = '#c9ced6';
    ctx.strokeStyle = '#2c3e70';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-s, -s * 0.8);
    ctx.lineTo(0, -s);
    ctx.lineTo(s, -s * 0.8);
    ctx.lineTo(s * 0.8, s * 0.3);
    ctx.lineTo(0, s);
    ctx.lineTo(-s * 0.8, s * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // red center
    ctx.fillStyle = '#d8402f';
    ctx.beginPath();
    ctx.moveTo(-s * 0.65, -s * 0.55);
    ctx.lineTo(0, -s * 0.7);
    ctx.lineTo(s * 0.65, -s * 0.55);
    ctx.lineTo(s * 0.5, s * 0.2);
    ctx.lineTo(0, s * 0.7);
    ctx.lineTo(-s * 0.5, s * 0.2);
    ctx.closePath();
    ctx.fill();
    Game.draw.pawPrint(ctx, 0, 0, size * 0.45, '#ffffff');
    ctx.restore();
  }

  /** Heart for the lives counter. */
  function drawHeart(ctx, x, y, size) {
    const s = size / 2;
    ctx.save();
    ctx.fillStyle = '#e53935';
    ctx.strokeStyle = '#7a0d0d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.8);
    ctx.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.6, y - s * 1.2, x, y - s * 0.4);
    ctx.bezierCurveTo(x + s * 0.6, y - s * 1.2, x + s * 1.4, y - s * 0.1, x, y + s * 0.8);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  /** Draws an icon by type ('coin', 'egg', 'badge', 'heart'), centered at (x, y). */
  function drawIcon(ctx, type, x, y, size, spin) {
    if (type === 'coin') drawCoin(ctx, x, y, size, spin);
    else if (type === 'egg') drawEgg(ctx, x, y, size);
    else if (type === 'badge') drawBadge(ctx, x, y, size);
    else if (type === 'heart') drawHeart(ctx, x, y, size);
  }

  /**
   * An item lying in the level. col/row = the map block it was placed in.
   * Coins spin, eggs wobble a little.
   */
  function Item(type, col, row) {
    const T = Game.config.TILE;
    this.type = type;
    this.w = 30;
    this.h = 30;
    this.x = col * T + (T - this.w) / 2;
    // eggs sit on the ground, coins float in the middle of the block
    this.y = type === 'egg' ? (row + 1) * T - this.h - 2 : row * T + (T - this.h) / 2;
    this.time = Math.random() * 3;   // so items do not all move in step
    this.collected = false;
  }

  Item.prototype.update = function (dt) {
    this.time += dt;
  };

  Item.prototype.draw = function (ctx, cam) {
    const cx = this.x + this.w / 2 - cam.x;
    const cy = this.y + this.h / 2 - cam.y;
    if (this.type === 'coin') {
      drawCoin(ctx, cx, cy + Math.sin(this.time * 3) * 2, 28, Math.abs(Math.cos(this.time * 3)));
    } else if (this.type === 'egg') {
      ctx.save();
      ctx.translate(cx, cy + 4);
      ctx.rotate(Math.sin(this.time * 5) * 0.12);
      drawEgg(ctx, 0, -2, 30);
      ctx.restore();
    }
  };

  return { Item, drawIcon };
})();
