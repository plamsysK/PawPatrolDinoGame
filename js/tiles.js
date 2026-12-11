/*
  tiles.js
  The level map (Game.Level) and the drawing of every block type.
  Blocks are drawn in code with a retro pixel look, so no tile images are needed.

  Map characters (used in js/levels/*.js):
    .  empty air
    #  ground (grass is drawn on top automatically)
    S  stone block (solid)
    C  cracked rock (solid; Rubble's wrecking ball and Rex's dino call break it)
    L  lava (danger; Marshall's water turns it into stone for a while)
    @  start position of the hero (becomes air)
    E  end sign of the level (becomes air)

  Internal only:
    R  cooled lava (solid, turns back into lava after LAVA_COOL_TIME seconds)
*/

Game.Level = (function () {
  const SOLID = { '#': true, S: true, C: true, R: true };

  /**
   * Creates a level from a definition: { name, map: [rows of text] }.
   * Short rows are padded with air so all rows have the same length.
   */
  function Level(def) {
    const T = Game.config.TILE;
    this.name = def.name;
    this.rows = def.map.length;
    this.cols = Math.max.apply(null, def.map.map((r) => r.length));
    this.width = this.cols * T;
    this.height = this.rows * T;
    this.grid = [];          // grid[row][col] = map character
    this.cooled = {};        // "row,col" -> seconds left as cooled lava
    this.start = { x: T, y: T };
    this.end = null;         // position of the end sign (pixels)
    this.time = 0;           // used for lava animation

    for (let r = 0; r < this.rows; r++) {
      const line = def.map[r].padEnd(this.cols, '.');
      const row = [];
      for (let c = 0; c < this.cols; c++) {
        let ch = line[c];
        if (ch === '@') { this.start = { x: c * T, y: r * T }; ch = '.'; }
        if (ch === 'E') { this.end = { x: c * T, y: r * T }; ch = '.'; }
        row.push(ch);
      }
      this.grid.push(row);
    }
  }

  /** Returns the map character at (col,row). Sides count as walls, below as air. */
  Level.prototype.get = function (col, row) {
    if (col < 0 || col >= this.cols) return 'S'; // invisible walls left/right
    if (row < 0 || row >= this.rows) return '.';
    return this.grid[row][col];
  };

  /** Changes the map character at (col,row). */
  Level.prototype.set = function (col, row, ch) {
    if (row >= 0 && row < this.rows && col >= 0 && col < this.cols) this.grid[row][col] = ch;
  };

  /** True if the block at (col,row) cannot be walked through. */
  Level.prototype.isSolid = function (col, row) {
    return SOLID[this.get(col, row)] === true;
  };

  /**
   * Turns the lava block at (col,row) and its left/right neighbors into stone.
   * If the hit block is deep inside the pool, the surface block above is used.
   */
  Level.prototype.coolLava = function (col, row) {
    while (this.get(col, row - 1) === 'L') row -= 1; // climb to the lava surface
    let cooledAny = false;
    for (let c = col - 1; c <= col + 1; c++) {
      if (this.get(c, row) === 'L') {
        this.set(c, row, 'R');
        cooledAny = true;
      }
      if (this.get(c, row) === 'R') this.cooled[row + ',' + c] = Game.config.LAVA_COOL_TIME;
    }
    return cooledAny;
  };

  /** Removes a cracked rock at (col,row). Returns true if one was broken. */
  Level.prototype.breakRock = function (col, row) {
    if (this.get(col, row) !== 'C') return false;
    this.set(col, row, '.');
    return true;
  };

  /** Advances timers: cooled lava turns back into lava. */
  Level.prototype.update = function (dt) {
    this.time += dt;
    Object.keys(this.cooled).forEach((key) => {
      this.cooled[key] -= dt;
      if (this.cooled[key] <= 0) {
        const [row, col] = key.split(',').map(Number);
        if (this.get(col, row) === 'R') this.set(col, row, 'L');
        delete this.cooled[key];
      }
    });
  };

  // ---------- Drawing ----------

  /** Small fixed "random" number for a block, so dots stay in the same place. */
  function hash(col, row, n) {
    const v = Math.sin(col * 127.1 + row * 311.7 + n * 74.7) * 43758.5453;
    return v - Math.floor(v);
  }

  /** Ground: brown dirt with pebbles, grass on top if the block above is open. */
  function drawGround(ctx, x, y, T, col, row, level) {
    ctx.fillStyle = '#b5793c';
    ctx.fillRect(x, y, T + 1, T + 1); // +1 overlap hides seams when the screen is scaled
    // pebbles
    ctx.fillStyle = '#8f5a26';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(x + Math.floor(hash(col, row, i) * (T - 8)), y + Math.floor(hash(col, row, i + 9) * (T - 8)), 6, 4);
    }
    const above = level.get(col, row - 1);
    if (above !== '#') {
      ctx.fillStyle = '#4caf3c';
      ctx.fillRect(x, y, T + 1, 12);
      ctx.fillStyle = '#7ad957';
      ctx.fillRect(x, y, T + 1, 4);
      // little grass blades hanging down
      ctx.fillStyle = '#4caf3c';
      for (let i = 0; i < 4; i++) ctx.fillRect(x + 4 + i * 12, y + 12, 4, 4);
    }
  }

  /** Stone block with light top/left and dark bottom/right edges (bevel). */
  function drawStone(ctx, x, y, T, base) {
    ctx.fillStyle = base || '#9a9a9a';
    ctx.fillRect(x, y, T, T);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x, y, T, 4);
    ctx.fillRect(x, y, 4, T);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(x, y + T - 4, T, 4);
    ctx.fillRect(x + T - 4, y, 4, T);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, T - 2, T - 2);
  }

  /** Cracked rock: brownish stone with dark zig-zag cracks. */
  function drawCracked(ctx, x, y, T) {
    drawStone(ctx, x, y, T, '#a08a6e');
    ctx.strokeStyle = '#3d2b18';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 6);
    ctx.lineTo(x + 20, y + 18);
    ctx.lineTo(x + 14, y + 28);
    ctx.lineTo(x + 26, y + 40);
    ctx.moveTo(x + 20, y + 18);
    ctx.lineTo(x + 36, y + 14);
    ctx.moveTo(x + 26, y + 40);
    ctx.lineTo(x + 40, y + 34);
    ctx.stroke();
  }

  /** Lava: glowing orange with moving waves on the surface and bubbles. */
  function drawLava(ctx, x, y, T, col, row, level) {
    const t = level.time;
    const surface = level.get(col, row - 1) !== 'L' && level.get(col, row - 1) !== 'R';
    const top = surface ? 12 : 0;
    ctx.fillStyle = '#e8430c';
    ctx.fillRect(x, y + top, T + 1, T - top + 1); // +1 overlap hides seams
    ctx.fillStyle = '#ff7b1c';
    ctx.fillRect(x, y + top + 6, T + 1, T - top - 12);
    if (surface) {
      // wave on top
      ctx.fillStyle = '#ffb300';
      for (let i = 0; i < T; i += 6) {
        const h = 4 + Math.sin(t * 4 + (x + i) * 0.15) * 3;
        ctx.fillRect(x + i, y + top - h + 4, 6, h);
      }
      // bubble that rises and pops
      const phase = (t * 0.8 + hash(col, row, 1)) % 1;
      ctx.fillStyle = '#ffd54f';
      ctx.fillRect(x + 10 + hash(col, row, 2) * 26, y + T - 8 - phase * (T - 16), 6, 6);
    }
  }

  /** Cooled lava: dark stone; glows orange shortly before it melts again. */
  function drawCooled(ctx, x, y, T, col, row, level) {
    drawStone(ctx, x, y, T, '#4a4f5c');
    const left = level.cooled[row + ',' + col] || 0;
    if (left < 1.5 && Math.floor(level.time * 8) % 2 === 0) {
      ctx.fillStyle = 'rgba(255,120,0,0.45)';
      ctx.fillRect(x, y, T, T);
    }
  }

  /** Draws the end sign „КРАЙ“ (a wooden board on a post). */
  function drawEndSign(ctx, x, y, T) {
    ctx.fillStyle = '#6d4520';
    ctx.fillRect(x + T / 2 - 4, y + 8, 8, T - 8);
    Game.draw.panel(ctx, x - 14, y - 10, T + 28, 28, '#c8904f', '#5a3712', 3, 4);
    Game.draw.text(ctx, Game.texts.testEnd, x + T / 2, y + 4,
      { size: 8, align: 'center', baseline: 'middle', color: '#3a1f04' });
  }

  /** Draws all visible blocks. camera = { x, y }. */
  Level.prototype.draw = function (ctx, camera) {
    const T = Game.config.TILE;
    const c0 = Math.max(0, Math.floor(camera.x / T));
    const c1 = Math.min(this.cols - 1, Math.floor((camera.x + Game.config.WIDTH) / T));
    const r0 = Math.max(0, Math.floor(camera.y / T));
    const r1 = Math.min(this.rows - 1, Math.floor((camera.y + Game.config.HEIGHT) / T));

    for (let row = r0; row <= r1; row++) {
      for (let col = c0; col <= c1; col++) {
        const ch = this.grid[row][col];
        if (ch === '.') continue;
        const x = Math.round(col * T - camera.x);
        const y = Math.round(row * T - camera.y);
        if (ch === '#') drawGround(ctx, x, y, T, col, row, this);
        else if (ch === 'S') drawStone(ctx, x, y, T);
        else if (ch === 'C') drawCracked(ctx, x, y, T);
        else if (ch === 'L') drawLava(ctx, x, y, T, col, row, this);
        else if (ch === 'R') drawCooled(ctx, x, y, T, col, row, this);
      }
    }

    if (this.end) {
      drawEndSign(ctx, Math.round(this.end.x - camera.x), Math.round(this.end.y - camera.y), T);
    }
  };

  return Level;
})();
