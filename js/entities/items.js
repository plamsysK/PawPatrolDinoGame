/*
  entities/items.js
  Things the hero collects: paw coins, lost dino eggs and the PAW Patrol badge.
  Also draws their icons (used on the map, in the HUD and in effects).

  Exported (Game.items):
    Item       - an item lying in the level ('coin' or 'egg'); has a hit box and update/draw
    drawIcon   - draws an icon by type ('coin', 'egg', 'badge', 'heart'), centered at (x, y)

  Private helpers (used through drawIcon or Item.draw):
    drawCoin   - gold paw coin; can be squeezed sideways to fake a spin
    drawEgg    - cream dino egg with green spots
    drawBadge  - PAW Patrol shield badge
    drawHeart  - red heart (lives, boss bar, happy hearts)

  Config constants used: TILE (block size in px, 48).

  How the game uses it:
    - js/screens/game.js creates an Item for every 'coin' and 'egg' spawn in the map,
      calls item.update(dt) / item.draw(ctx, camera) every frame, checks the hero
      against the item box (x, y, w, h) and sets item.collected = true when picked up.
      Collected items are removed from world.items.
    - drawIcon is used by the HUD, by effects (flying eggs) and by other entities
      (Humdinger's egg bag, the hearts over the calm bosses).
    - Humdinger's Runner (js/entities/humdinger.js) adds a new egg Item when a dropped egg lands.
*/

Game.items = (function () {
  /**
   * Paw coin: gold circle with a white paw print. squeeze (0..1) fakes spinning.
   * @param {CanvasRenderingContext2D} ctx - canvas to draw on
   * @param {number} x - center x (screen px)
   * @param {number} y - center y (screen px)
   * @param {number} size - diameter (px)
   * @param {number} [squeeze] - horizontal scale 0..1 (default 1); clamped to at least 0.15
   *   so the coin never disappears when it is seen edge-on
   * @returns {void} Saves and restores the canvas state.
   */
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

  /**
   * Dino egg: cream oval with green spots and a brown outline.
   * @param {CanvasRenderingContext2D} ctx - canvas to draw on
   * @param {number} x - center x (screen px)
   * @param {number} y - center y (screen px)
   * @param {number} size - overall height of the icon (px)
   * @returns {void}
   */
  function drawEgg(ctx, x, y, size) {
    // the egg is taller than wide (radii as parts of the size)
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
    // green spots: [dx, dy, radius] as parts of the size (offsets scaled by 0.7 to stay inside)
    [[-0.3, -0.35, 0.12], [0.25, -0.1, 0.1], [-0.1, 0.25, 0.13], [0.3, 0.4, 0.07]].forEach(([dx, dy, s]) => {
      ctx.beginPath();
      ctx.arc(x + dx * size * 0.7, y + dy * size * 0.7, s * size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  /**
   * PAW Patrol badge: grey shield with a red center and a white paw print.
   * @param {CanvasRenderingContext2D} ctx - canvas to draw on
   * @param {number} x - center x (screen px)
   * @param {number} y - center y (screen px)
   * @param {number} size - width and height of the badge (px)
   * @returns {void}
   */
  function drawBadge(ctx, x, y, size) {
    // half size: the shield points below are given as parts of it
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

  /**
   * Red heart for the lives counter (also the boss bar and the happy hearts).
   * Made of two bezier curves that meet at the bottom tip and the top dip.
   * @param {CanvasRenderingContext2D} ctx - canvas to draw on
   * @param {number} x - center x (screen px)
   * @param {number} y - center y (screen px)
   * @param {number} size - width of the heart (px)
   * @returns {void}
   */
  function drawHeart(ctx, x, y, size) {
    // half size: the curve points below are given as parts of it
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

  /**
   * Draws an icon by type ('coin', 'egg', 'badge', 'heart'), centered at (x, y).
   * Unknown types draw nothing.
   * @param {CanvasRenderingContext2D} ctx - canvas to draw on
   * @param {string} type - 'coin' | 'egg' | 'badge' | 'heart'
   * @param {number} x - center x (screen px)
   * @param {number} y - center y (screen px)
   * @param {number} size - icon size (px)
   * @param {number} [spin] - only for coins: horizontal squeeze 0..1 (see drawCoin)
   * @returns {void}
   */
  function drawIcon(ctx, type, x, y, size, spin) {
    if (type === 'coin') drawCoin(ctx, x, y, size, spin);
    else if (type === 'egg') drawEgg(ctx, x, y, size);
    else if (type === 'badge') drawBadge(ctx, x, y, size);
    else if (type === 'heart') drawHeart(ctx, x, y, size);
  }

  /**
   * An item lying in the level. col/row = the map block it was placed in.
   * Coins spin, eggs wobble a little.
   * @constructor
   * @param {string} type - 'coin' or 'egg'
   * @param {number} col - map column of the block
   * @param {number} row - map row of the block
   */
  function Item(type, col, row) {
    const T = Game.config.TILE;
    this.type = type;
    // pick-up box (world px), centered in the block horizontally
    this.w = 30;
    this.h = 30;
    this.x = col * T + (T - this.w) / 2;
    // eggs sit on the ground, coins float in the middle of the block
    this.y = type === 'egg' ? (row + 1) * T - this.h - 2 : row * T + (T - this.h) / 2;
    this.time = Math.random() * 3;   // so items do not all move in step
    // set to true by game.js when the hero picks it up
    this.collected = false;
  }

  /**
   * Advances the animation clock (spin / wobble).
   * @param {number} dt - frame time (seconds)
   * @returns {void}
   */
  Item.prototype.update = function (dt) {
    this.time += dt;
  };

  /**
   * Draws the item: a spinning, bobbing coin or a wobbling egg.
   * @param {CanvasRenderingContext2D} ctx - canvas to draw on
   * @param {{x:number, y:number}} cam - camera (top-left of the view in world px)
   * @returns {void}
   */
  Item.prototype.draw = function (ctx, cam) {
    const cx = this.x + this.w / 2 - cam.x;
    const cy = this.y + this.h / 2 - cam.y;
    if (this.type === 'coin') {
      // bob up and down 2 px; |cos| as squeeze makes it look like it turns around
      drawCoin(ctx, cx, cy + Math.sin(this.time * 3) * 2, 28, Math.abs(Math.cos(this.time * 3)));
    } else if (this.type === 'egg') {
      // rock left-right a little (about ±7 degrees) around a point near its bottom
      ctx.save();
      ctx.translate(cx, cy + 4);
      ctx.rotate(Math.sin(this.time * 5) * 0.12);
      drawEgg(ctx, 0, -2, 30);
      ctx.restore();
    }
  };

  return { Item, drawIcon };
})();
