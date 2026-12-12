/*
  physics.js
  Gravity and collisions between moving bodies and the level blocks.
  A "body" is any object with: x, y (top-left), w, h, vx, vy (pixels, px/s).
  Movement is done one axis at a time (first X, then Y), which keeps
  collisions simple and stable for a tile-based game.

  Public API (Game.physics):
    applyGravity(body, dt)                       pulls the body down (adds to vy)
    moveAndCollide(body, level, dt, platforms)   moves the body, stops it at solid
                                                 blocks, lands it on moving platforms
    touchesHazard(body, level)                   'L', 'W', 'X' or null
    overlaps(a, b)                               rectangle overlap test

  How it is used:
    js/player.js calls applyGravity() and moveAndCollide() every frame.
    Enemies and helpers in js/entities/ use the same calls for their own bodies.
    js/screens/game.js uses touchesHazard() to find lava / sea / thorns,
    overlaps() for every "touch" test (items, rocks, bosses...), and reads
    the flags moveAndCollide() leaves on the body (onGround, bumped, riding).

  Solid blocks are decided by level.isSolid() (see the legend in js/tiles.js).
  Note: the collision only checks the block row/column at the leading edge of
  the body. Speeds are capped (MAX_FALL_SPEED, MAX_DT in main.js), so a body
  never moves more than one tile per step and cannot tunnel through a block.

  Config constants read: TILE, GRAVITY, MAX_FALL_SPEED.
*/

Game.physics = {
  /**
   * Adds gravity to the body's vertical speed, up to the max falling speed.
   * @param {object} body  any object with vy (px/s, down is positive)
   * @param {number} dt    seconds since the last frame
   * Side effects: changes body.vy. Returns nothing.
   */
  applyGravity(body, dt) {
    const C = Game.config;
    body.vy = Math.min(body.vy + C.GRAVITY * dt, C.MAX_FALL_SPEED);
  },

  /**
   * Moves the body by its speed and stops it at solid blocks.
   * Sets body.onGround (standing on something), body.hitWall (bumped a side)
   * and body.bumped = { col, row } of a block hit from below with the head (or null).
   * platforms (optional) = moving platforms [{ x, y, w }]; standing on one sets body.riding.
   * @param {object} body       x, y, w, h, vx, vy; changed in place
   * @param {Game.Level} level  the map with isSolid(col, row)
   * @param {number} dt         seconds since the last frame
   * @param {Array} [platforms] moving platforms (one-way: land on them from above only)
   * Side effects: changes x, y, vx, vy and sets onGround, hitWall, bumped, riding.
   * Speed on the blocked axis is set to 0. Returns nothing.
   */
  moveAndCollide(body, level, dt, platforms) {
    const T = Game.config.TILE;
    body.hitWall = false;
    body.onGround = false;
    body.bumped = null;
    body.riding = null;

    // ---- Horizontal move ----
    // Rows touched by the body. "- 1" because the bottom edge (y + h) already
    // belongs to the next pixel row; without it a body standing exactly on a
    // block would also test the row of that block.
    body.x += body.vx * dt;
    let top = Math.floor(body.y / T);
    let bottom = Math.floor((body.y + body.h - 1) / T);
    if (body.vx > 0) {
      const col = Math.floor((body.x + body.w - 1) / T);
      for (let row = top; row <= bottom; row++) {
        if (level.isSolid(col, row)) {
          body.x = col * T - body.w;   // stop at the left side of the block
          body.vx = 0;
          body.hitWall = true;
          break;
        }
      }
    } else if (body.vx < 0) {
      const col = Math.floor(body.x / T);
      for (let row = top; row <= bottom; row++) {
        if (level.isSolid(col, row)) {
          body.x = (col + 1) * T;      // stop at the right side of the block
          body.vx = 0;
          body.hitWall = true;
          break;
        }
      }
    }

    // ---- Vertical move ----
    const oldY = body.y;
    body.y += body.vy * dt;
    const left = Math.floor(body.x / T);
    const right = Math.floor((body.x + body.w - 1) / T);
    if (body.vy > 0) {
      const row = Math.floor((body.y + body.h - 1) / T);
      for (let col = left; col <= right; col++) {
        if (level.isSolid(col, row)) {
          body.y = row * T - body.h;   // land on top of the block
          body.vy = 0;
          body.onGround = true;
          break;
        }
      }
    } else if (body.vy < 0) {
      const row = Math.floor(body.y / T);
      // Check the block above the middle of the head first, then the others.
      const mid = Math.floor((body.x + body.w / 2) / T);
      const cols = [mid];
      for (let col = left; col <= right; col++) if (col !== mid) cols.push(col);
      for (const col of cols) {
        if (level.isSolid(col, row)) {
          body.y = (row + 1) * T;      // bump the head under the block
          body.bumped = { col, row };
          body.vy = 0;
          break;
        }
      }
    }

    // Standing on the ground: gravity moves the body less than a pixel per frame,
    // so it may not reach the block below yet. Check 1 pixel below and snap
    // onto it, so onGround does not flicker between frames.
    if (!body.onGround && body.vy >= 0) {
      const row = Math.floor((body.y + body.h + 1) / T);
      for (let col = left; col <= right; col++) {
        if (level.isSolid(col, row)) {
          body.y = row * T - body.h;
          body.vy = 0;
          body.onGround = true;
          break;
        }
      }
    }

    // ---- Moving platforms (one-way: you can jump up through them) ----
    // Land on a platform only when the feet were above its top before this move.
    if (platforms && !body.onGround && body.vy >= 0) {
      const oldFeet = oldY + body.h;
      const feet = body.y + body.h;
      for (const p of platforms) {
        const overX = body.x + body.w > p.x + 4 && body.x < p.x + p.w - 4;
        if (overX && oldFeet <= p.y + 2 && feet >= p.y - 1) {
          body.y = p.y - body.h;
          body.vy = 0;
          body.onGround = true;
          body.riding = p;   // game.js moves the body together with the platform
          break;
        }
      }
    }
  },

  /**
   * Returns the danger the body touches: lava (L), sea water (W) or a thorn bush (X), else null.
   * Only the lower part of the block counts, so the very top of the wave is safe.
   * (The feet must reach more than 16 px into the block row.)
   * @param {object} body       x, y, w, h
   * @param {Game.Level} level  the map
   * @returns {string|null} 'L', 'W', 'X' or null. No side effects.
   */
  touchesHazard(body, level) {
    const T = Game.config.TILE;
    const c0 = Math.floor(body.x / T);
    const c1 = Math.floor((body.x + body.w - 1) / T);
    const r0 = Math.floor(body.y / T);
    const r1 = Math.floor((body.y + body.h - 1) / T);
    for (let row = r0; row <= r1; row++) {
      for (let col = c0; col <= c1; col++) {
        const ch = level.get(col, row);
        if ((ch === 'L' || ch === 'W' || ch === 'X') && body.y + body.h > row * T + 16) return ch;
      }
    }
    return null;
  },

  /**
   * True if two rectangles overlap. Touching edges do not count.
   * @param {object} a  x, y, w, h
   * @param {object} b  x, y, w, h
   * @returns {boolean} No side effects.
   */
  overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }
};
