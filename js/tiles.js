/*
  tiles.js
  The level map (Game.Level) and the drawing of every block type.
  Blocks are drawn in code with a retro pixel look, so no tile images are needed.

  Map characters (used in js/levels/*.js):
  (Solid = in the SOLID table below; physics.js cannot pass through it.
   Danger = physics.touchesHazard() reports it: L, W, X.)
    Blocks
      .  empty air
      #  ground (grass or sand on top, depending on the level theme)
      S  stone block (solid)
      C  cracked rock (solid; Rubble's wrecking ball and Rex's dino call break it)
      L  lava (danger; Marshall's water turns it into stone for a while)
      W  sea water (danger)
      X  thorn bush (danger; not solid)
      P  paw block with a coin   (hit it from below)
      Y  paw block with an egg   (hit it from below)
      B  paw block with a badge  (hit it from below)
    Things placed on the map (become air; see level.spawns)
    The word in [brackets] is the spawn "type" that js/screens/game.js reads.
      @  start position of the hero (sets level.start, not a spawn)
      o  paw coin                                              [coin]
      e  lost dino egg (counts in totalEggs)                   [egg]
      T  triceratops checkpoint                                [checkpoint]
      b  lost baby dino (the level's babyImage and babyName say which one)   [baby]
      F  Timi at the finish                                    [timi]
      E  end sign „КРАЙ“ (training level)                      [sign]
      G  Glachka with a hint (texts in the level's hints list, left to right)  [hint]
      K  falling rock hanging from the ceiling                 [rock]
      H  Mayor Humdinger (short scene in level 2; in level 5 he runs away with the eggs – the level's chase)  [humdinger]
      Z  the boss: the grumpy Spinosaurus (level 4) or Humdinger (level 5); the arena is set in the level's arena  [boss]
    Special
      J  fire jet: a vent in the ground that shoots fire up now and then.
         Adds a [fire] spawn AND stays in the map as V (solid vent block).
      D  boss gate: a solid gate (wooden bars) that opens when all eggs are gathered
         (stays in the map; openGate() turns it into Q).
    Moving platforms are listed in the level's movers list (see js/entities/hazards.js).
    Any other character is kept in the grid but acts like air (not solid, not drawn).
    Short rows are padded with "." on the right.
    Outside the map: left and right of it count as stone (invisible walls),
    above and below it count as air (so the hero can fall out of the bottom).

  Internal only:
    R  cooled lava (solid, turns back into lava after LAVA_COOL_TIME seconds)
    U  used paw block (solid, empty)
    V  fire vent (solid; the flame itself is a FireJet in js/entities/hazards.js)
    Q  open boss gate (air; becomes D again when the boss fight starts)

  Level object fields (new Game.Level(def)):
    def        the level definition object it was built from (js/levels/*.js)
    name       def.name
    theme      'jungle' (default), 'beach', 'cave' or 'volcano' (ground colors)
    rows, cols map size in blocks (cols = longest row)
    width, height  map size in pixels (cols * TILE, rows * TILE)
    grid       grid[row][col] = map character (changes while playing)
    cooled     { "row,col": seconds } cooled lava (R) left before it melts
    bumps      { "row,col": seconds } paw blocks that are bouncing after a hit
    spawns     [{ type, col, row }] things for game.js to create (see legend)
    start      { x, y } top-left pixel of the "@" block (default: one tile in)
    totalEggs  "e" eggs + "Y" egg paw blocks + def.chase.drops (level 5)
    time       seconds since the level started (animations)

  Public API:
    new Game.Level(def)            parse the map
    get(col, row) / set(col, row, ch)   read / write one map character
    isSolid(col, row)              true for solid blocks
    hitPawBlock(col, row)          'coin' | 'egg' | 'badge' | null
    coolLava(col, row)             Marshall's water: lava -> stone (R)
    breakRock(col, row)            Rubble / Rex: removes a C block
    openGate() / closeGate() / hasClosedGate() / gateCol()   the boss gate
    replaceAll(from, to)           swap every block of one kind
    update(dt)                     timers (cooled lava, paw bounces, time)
    draw(ctx, camera)              draws the visible blocks

  How it is used:
    js/screens/game.js builds a Level when a mission starts, creates the
    entities from level.spawns, and calls update() and draw() each frame.
    js/physics.js asks isSolid() / get(). The abilities (js/effects.js,
    js/player.js) call coolLava() and breakRock().

  Config constants read: TILE, WIDTH, HEIGHT, LAVA_COOL_TIME.
  Also calls Game.draw.pawPrint() for paw blocks.
*/

Game.Level = (function () {
  // Map characters that block movement (see physics.js).
  // Spawn characters -> spawn type names (these become air in the grid).
  const SOLID = { '#': true, S: true, C: true, R: true, P: true, Y: true, B: true, U: true, V: true, D: true };
  const SPAWN_CHARS = { o: 'coin', e: 'egg', T: 'checkpoint', b: 'baby', F: 'timi', E: 'sign', G: 'hint', K: 'rock', H: 'humdinger', Z: 'boss' };

  /**
   * Creates a level from a definition (see js/levels/level1.js).
   * Short rows are padded with air so all rows have the same length.
   * @constructor
   * @param {object} def  level definition: name, theme, map (array of strings),
   *                      and optional fields such as chase (with drops), movers, arena, hints
   * Side effects: none outside the new object (def is not changed).
   */
  function Level(def) {
    const T = Game.config.TILE;
    this.def = def;
    this.name = def.name;
    this.theme = def.theme || 'jungle';
    this.rows = def.map.length;
    this.cols = Math.max.apply(null, def.map.map((r) => r.length));
    this.width = this.cols * T;
    this.height = this.rows * T;
    this.grid = [];          // grid[row][col] = map character
    this.cooled = {};        // "row,col" -> seconds left as cooled lava
    this.bumps = {};         // "row,col" -> seconds left of the paw block bounce
    this.spawns = [];        // things to create: { type, col, row }
    this.start = { x: T, y: T };
    this.totalEggs = 0;      // eggs on the map + eggs in paw blocks
    this.time = 0;           // used for animations

    for (let r = 0; r < this.rows; r++) {
      const line = def.map[r].padEnd(this.cols, '.');
      const row = [];
      for (let c = 0; c < this.cols; c++) {
        let ch = line[c];
        if (ch === '@') { this.start = { x: c * T, y: r * T }; ch = '.'; }
        if (SPAWN_CHARS[ch]) {
          this.spawns.push({ type: SPAWN_CHARS[ch], col: c, row: r });
          if (ch === 'e') this.totalEggs += 1;
          ch = '.';
        }
        if (ch === 'J') {   // fire jet: the vent block stays, the flame is created by the game screen
          this.spawns.push({ type: 'fire', col: c, row: r });
          ch = 'V';
        }
        if (ch === 'Y') this.totalEggs += 1;
        row.push(ch);
      }
      this.grid.push(row);
    }
    // level 5: eggs that Humdinger drops during the chase count too
    if (def.chase) this.totalEggs += def.chase.drops;
  }

  /**
   * Returns the map character at (col,row). Sides count as walls, above and below as air.
   * @param {number} col  column (x / TILE)
   * @param {number} row  row (y / TILE)
   * @returns {string} one map character
   */
  Level.prototype.get = function (col, row) {
    if (col < 0 || col >= this.cols) return 'S'; // invisible walls left/right
    if (row < 0 || row >= this.rows) return '.';
    return this.grid[row][col];
  };

  /**
   * Changes the map character at (col,row). Positions outside the map are ignored.
   * @param {number} col
   * @param {number} row
   * @param {string} ch  new map character
   */
  Level.prototype.set = function (col, row, ch) {
    if (row >= 0 && row < this.rows && col >= 0 && col < this.cols) this.grid[row][col] = ch;
  };

  /**
   * True if the block at (col,row) cannot be walked through.
   * Outside the map: true on the left/right, false above/below (see get()).
   * @param {number} col
   * @param {number} row
   * @returns {boolean}
   */
  Level.prototype.isSolid = function (col, row) {
    return SOLID[this.get(col, row)] === true;
  };

  /**
   * Hits a paw block from below. Returns what was inside
   * ('coin', 'egg', 'badge') or null if it was not a full paw block.
   * Side effects: the block becomes U (used) and starts a 0.2 s bounce.
   * @param {number} col
   * @param {number} row
   * @returns {string|null}
   */
  Level.prototype.hitPawBlock = function (col, row) {
    const contents = { P: 'coin', Y: 'egg', B: 'badge' }[this.get(col, row)];
    if (!contents) return null;
    this.set(col, row, 'U');
    this.bumps[row + ',' + col] = 0.2;
    return contents;
  };

  /**
   * Turns the lava block at (col,row) and its left/right neighbors into stone.
   * If the hit block is deep inside the pool, the surface block above is used.
   * Stone that is already cooled (R) in that row gets its timer reset to
   * LAVA_COOL_TIME, so spraying keeps a bridge solid.
   * @param {number} col
   * @param {number} row
   * @returns {boolean} true if at least one lava block turned into stone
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

  /**
   * Removes a cracked rock at (col,row). Returns true if one was broken.
   * The caller adds the rock pieces (particles).
   * @param {number} col
   * @param {number} row
   * @returns {boolean}
   */
  Level.prototype.breakRock = function (col, row) {
    if (this.get(col, row) !== 'C') return false;
    this.set(col, row, '.');
    return true;
  };

  /** Opens the boss gate: every D block becomes Q (air). */
  Level.prototype.openGate = function () {
    this.replaceAll('D', 'Q');
  };

  /** Closes the boss gate again (Q -> D), e.g. when the boss fight starts. */
  Level.prototype.closeGate = function () {
    this.replaceAll('Q', 'D');
  };

  /** True while at least one closed gate block is in the map. */
  Level.prototype.hasClosedGate = function () {
    return this.grid.some((row) => row.indexOf('D') >= 0);
  };

  /**
   * Column of the first gate block (open or closed), or -1.
   * Searches row by row from the top, so it returns the column of the topmost gate block.
   * @returns {number}
   */
  Level.prototype.gateCol = function () {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        if (this.grid[r][c] === 'D' || this.grid[r][c] === 'Q') return c;
      }
    }
    return -1;
  };

  /**
   * Replaces every block "from" with "to" in the whole map.
   * @param {string} from  map character to find
   * @param {string} to    map character to put in its place
   */
  Level.prototype.replaceAll = function (from, to) {
    this.grid.forEach((row) => {
      for (let c = 0; c < row.length; c++) if (row[c] === from) row[c] = to;
    });
  };

  /**
   * Advances timers: cooled lava melts again, paw block bounces end.
   * Called once per frame by the game screen (not while paused).
   * @param {number} dt  seconds since the last frame
   */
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
    Object.keys(this.bumps).forEach((key) => {
      this.bumps[key] -= dt;
      if (this.bumps[key] <= 0) delete this.bumps[key];
    });
  };

  // ---------- Drawing ----------

  /**
   * Small fixed "random" number for a block, so dots stay in the same place.
   * Classic shader trick: sin() of a mixed-up input, scaled by a big number;
   * the fraction part looks random but is always the same for the same input.
   * @param {number} col, row  block position
   * @param {number} n         index, to get several different numbers per block
   * @returns {number} 0 <= value < 1
   */
  function hash(col, row, n) {
    const v = Math.sin(col * 127.1 + row * 311.7 + n * 74.7) * 43758.5453;
    return v - Math.floor(v);
  }

  /**
   * Ground: dirt (jungle), sand (beach), dark rock (cave) or black volcano rock,
   * with grass / light sand / moss / glowing cracks on top if open above.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x, y      screen position of the block
   * @param {number} T         tile size
   * @param {number} col, row  map position (for hash() and the block above)
   * @param {Game.Level} level for the theme and the block above
   */
  function drawGround(ctx, x, y, T, col, row, level) {
    const beach = level.theme === 'beach';
    const cave = level.theme === 'cave';
    const volcano = level.theme === 'volcano';
    ctx.fillStyle = volcano ? '#3b302e' : cave ? '#5b4a3f' : beach ? '#e8c77a' : '#b5793c';
    ctx.fillRect(x, y, T + 1, T + 1); // +1 overlap hides seams when the screen is scaled
    // pebbles / sand grains
    ctx.fillStyle = volcano ? '#2a201f' : cave ? '#45362c' : beach ? '#d4ad5e' : '#8f5a26';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(x + Math.floor(hash(col, row, i) * (T - 8)), y + Math.floor(hash(col, row, i + 9) * (T - 8)), 6, 4);
    }
    const above = level.get(col, row - 1);
    if (above !== '#') {
      if (volcano) {
        ctx.fillStyle = '#5a4a45';   // ash-grey top
        ctx.fillRect(x, y, T + 1, 8);
        ctx.fillStyle = '#ff7b1c';   // glowing cracks
        for (let i = 0; i < 2; i++) ctx.fillRect(x + Math.floor(hash(col, row, i + 30) * (T - 14)), y + 8, 12, 3);
      } else if (cave) {
        ctx.fillStyle = '#7c6a58';
        ctx.fillRect(x, y, T + 1, 8);
        ctx.fillStyle = '#5f8f5a';   // a little moss
        for (let i = 0; i < 3; i++) ctx.fillRect(x + Math.floor(hash(col, row, i + 20) * (T - 10)), y, 10, 4);
      } else if (beach) {
        ctx.fillStyle = '#f7e2a8';
        ctx.fillRect(x, y, T + 1, 8);
        ctx.fillStyle = '#fff3cf';
        ctx.fillRect(x, y, T + 1, 3);
      } else {
        ctx.fillStyle = '#4caf3c';
        ctx.fillRect(x, y, T + 1, 12);
        ctx.fillStyle = '#7ad957';
        ctx.fillRect(x, y, T + 1, 4);
        // little grass blades hanging down
        ctx.fillStyle = '#4caf3c';
        for (let i = 0; i < 4; i++) ctx.fillRect(x + 4 + i * 12, y + 12, 4, 4);
      }
    }
  }

  /**
   * Stone block with light top/left and dark bottom/right edges (bevel).
   * Also used as the base of cracked rock, paw blocks, cooled lava and vents.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x, y     screen position
   * @param {number} T        tile size
   * @param {string} [base]   main color (default grey)
   */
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

  /**
   * Cracked rock: brownish stone with dark zig-zag cracks.
   * The crack points are fixed pixel offsets made for T = 48.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x, y  screen position
   * @param {number} T     tile size
   */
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

  /**
   * Paw block: golden block with a paw print. Used blocks are plain brown.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x, y      screen position
   * @param {number} T         tile size
   * @param {boolean} used     true for U (already opened)
   * @param {number} time      level time, drives the glow of the paw print
   */
  function drawPawBlock(ctx, x, y, T, used, time) {
    if (used) {
      drawStone(ctx, x, y, T, '#a4733d');
      return;
    }
    drawStone(ctx, x, y, T, '#f2b632');
    // the paw print gently glows so players notice the block
    const glow = 0.75 + Math.sin(time * 4) * 0.25;
    Game.draw.pawPrint(ctx, x + T / 2, y + T / 2 + 2, 26, 'rgba(255,255,255,' + glow + ')');
  }

  /**
   * Liquid (lava or sea water) with moving waves on the surface.
   * colors = [deep, middle, wave, bubble]
   * A block is a "surface" block when the block above is not the same liquid
   * (and not cooled lava). Only surface blocks get the wave and the bubble.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x, y      screen position
   * @param {number} T         tile size
   * @param {number} col, row  map position
   * @param {Game.Level} level for the time and the block above
   * @param {string[]} colors  four colors (LAVA_COLORS or WATER_COLORS)
   */
  function drawLiquid(ctx, x, y, T, col, row, level, colors) {
    const t = level.time;
    const ch = level.get(col, row);
    const above = level.get(col, row - 1);
    const surface = above !== ch && above !== 'R';
    const top = surface ? 12 : 0;
    ctx.fillStyle = colors[0];
    ctx.fillRect(x, y + top, T + 1, T - top + 1); // +1 overlap hides seams
    ctx.fillStyle = colors[1];
    ctx.fillRect(x, y + top + 6, T + 1, T - top - 12);
    if (surface) {
      // wave on top: 6 px columns, height 1..7 px from a sine of time and world x,
      // so the wave moves and neighbor blocks join without a seam
      ctx.fillStyle = colors[2];
      for (let i = 0; i < T; i += 6) {
        const h = 4 + Math.sin(t * 4 + (x + i) * 0.15) * 3;
        ctx.fillRect(x + i, y + top - h + 4, 6, h);
      }
      // bubble that rises and pops: phase goes 0..1 and repeats every 1.25 s;
      // hash() gives each block its own start time and x position
      const phase = (t * 0.8 + hash(col, row, 1)) % 1;
      ctx.fillStyle = colors[3];
      ctx.fillRect(x + 10 + hash(col, row, 2) * 26, y + T - 8 - phase * (T - 16), 6, 6);
    }
  }

  // [deep, middle, wave, bubble] colors for drawLiquid()
  const LAVA_COLORS = ['#e8430c', '#ff7b1c', '#ffb300', '#ffd54f'];
  const WATER_COLORS = ['#1f6fb5', '#2f8fd8', '#bfe9ff', '#e6f7ff'];

  /**
   * Cooled lava: dark stone; glows orange shortly before it melts again.
   * In the last 1.5 s it blinks (4 times a second) as a warning.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x, y      screen position
   * @param {number} T         tile size
   * @param {number} col, row  map position (key into level.cooled)
   * @param {Game.Level} level
   */
  function drawCooled(ctx, x, y, T, col, row, level) {
    drawStone(ctx, x, y, T, '#4a4f5c');
    const left = level.cooled[row + ',' + col] || 0;
    if (left < 1.5 && Math.floor(level.time * 8) % 2 === 0) {
      ctx.fillStyle = 'rgba(255,120,0,0.45)';
      ctx.fillRect(x, y, T, T);
    }
  }

  /**
   * Thorn bush: a round green bush with sharp red thorns (a danger).
   * Thorns are 9 triangles on the upper half circle: each one has its base
   * on a circle of radius r1 and its tip on a circle of radius r2.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x, y      screen position
   * @param {number} T         tile size
   * @param {number} col, row  map position (for hash())
   */
  function drawThorns(ctx, x, y, T, col, row) {
    const cx = x + T / 2;
    const base = y + T;
    // thorns sticking out around the bush
    ctx.fillStyle = '#b3261e';
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + (i / 8) * Math.PI;           // upper half circle
      const r1 = 18;
      const r2 = 28;
      const bx = cx + Math.cos(a) * r1;
      const by = base - 14 + Math.sin(a) * r1;
      ctx.beginPath();
      ctx.moveTo(bx + Math.cos(a + 1.57) * 4, by + Math.sin(a + 1.57) * 4);
      ctx.lineTo(cx + Math.cos(a) * r2, base - 14 + Math.sin(a) * r2);
      ctx.lineTo(bx - Math.cos(a + 1.57) * 4, by - Math.sin(a + 1.57) * 4);
      ctx.fill();
    }
    // the bush (three dark green balls and light spots)
    ctx.fillStyle = '#2f6b2f';
    [[-10, -12, 13], [10, -12, 13], [0, -20, 14]].forEach(([dx, dy, r]) => {
      ctx.beginPath();
      ctx.arc(cx + dx, base + dy, r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = '#4f9a3f';
    ctx.beginPath();
    ctx.arc(cx - 4 + hash(col, row, 3) * 6, base - 24, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x + 4, base - 4, T - 8, 4);
  }

  /**
   * Fire vent: a dark stone block with a glowing hole on top (the flame comes out of it).
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x, y  screen position
   * @param {number} T     tile size
   */
  function drawVent(ctx, x, y, T) {
    drawStone(ctx, x, y, T, '#4a3c3a');
    ctx.fillStyle = '#1a1212';
    ctx.fillRect(x + 10, y, T - 20, 10);
    ctx.fillStyle = '#ff7b1c';
    ctx.fillRect(x + 14, y + 4, T - 28, 4);
  }

  /**
   * Boss gate: big wooden bars with a cross beam and iron bolts.
   * It opens when all eggs are gathered (the open gate Q is not drawn).
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x, y  screen position
   * @param {number} T     tile size
   */
  function drawGate(ctx, x, y, T) {
    ctx.fillStyle = '#5a3712';
    ctx.fillRect(x, y, T, T);
    ctx.fillStyle = '#8b5a2b';
    for (let i = 0; i < 3; i++) ctx.fillRect(x + 4 + i * 15, y, 10, T);
    ctx.fillStyle = '#3d2b18';
    ctx.fillRect(x, y + T / 2 - 4, T, 8);
    ctx.fillStyle = '#c9ced6';      // iron bolts
    for (let i = 0; i < 3; i++) ctx.fillRect(x + 7 + i * 15, y + T / 2 - 2, 4, 4);
  }

  /**
   * Draws all visible blocks. camera = { x, y }.
   * Only blocks inside the screen (c0..c1, r0..r1) are drawn, which keeps big
   * levels fast. Air (.) and the open gate (Q) are not drawn.
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number,y:number}} camera  top-left of the view in world pixels
   */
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
        // paw blocks jump up a little when hit:
        // b goes 0.2 -> 0, so sin(b / 0.2 * PI) rises to 1 and back (up to 8 px up)
        const b = this.bumps[row + ',' + col];
        const bump = b ? -8 * Math.sin((b / 0.2) * Math.PI) : 0;
        const y = Math.round(row * T - camera.y + bump);
        if (ch === '#') drawGround(ctx, x, y, T, col, row, this);
        else if (ch === 'S') drawStone(ctx, x, y, T);
        else if (ch === 'C') drawCracked(ctx, x, y, T);
        else if (ch === 'L') drawLiquid(ctx, x, y, T, col, row, this, LAVA_COLORS);
        else if (ch === 'W') drawLiquid(ctx, x, y, T, col, row, this, WATER_COLORS);
        else if (ch === 'R') drawCooled(ctx, x, y, T, col, row, this);
        else if (ch === 'P' || ch === 'Y' || ch === 'B') drawPawBlock(ctx, x, y, T, false, this.time);
        else if (ch === 'U') drawPawBlock(ctx, x, y, T, true, this.time);
        else if (ch === 'X') drawThorns(ctx, x, y, T, col, row);
        else if (ch === 'V') drawVent(ctx, x, y, T);
        else if (ch === 'D') drawGate(ctx, x, y, T);
      }
    }
  };

  return Level;
})();
