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
  Positions use the feet point (footX = block center, footY = block floor, world px).

  Exported (Game.helpers), with their methods:
    Checkpoint(col, row)        - respawnPoint(), activate(), update(dt), draw(ctx, cam)
    BabyDino(col, row, image)   - follow(target), update(dt), draw(ctx, cam)
    Timi(col, row)              - update(dt), draw(ctx, cam); game.js sets timi.happy
    EndSign(col, row)           - draw(ctx, cam); game.js ends the training when the hero passes x
    Glachka(col, row, text)     - update(dt, player), currentText(), draw(ctx, cam)
    Humdinger(col, row)         - start(), update(dt), draw(ctx, cam)
    SpinoMom(fromX, toX, footY) - update(dt), draw(ctx, cam); game.js watches mom.arrived
  Private: drawStanding() draws any helper picture standing on its feet.

  Small state machines:
    Checkpoint: inactive -> active (activate(); the flag rises, he hops once)
    BabyDino:   waiting ("!" bubble) -> following (game.js sets following = true and calls follow())
    Glachka:    far ("?") <-> near (speech bubble; with several hints they change every HINT_SHOW_TIME s)
    Humdinger:  wait -> laugh (start()) -> run (after 2.2 s) -> gone (after SCENE_TIME from start())
    SpinoMom:   walking in -> arrived (hearts float up)

  Config constants used: TILE, WIDTH, HINT_DISTANCE, SCENE_TIME.

  How js/screens/game.js uses this module:
    - creates the helpers from map spawns ('checkpoint', 'baby', 'timi', 'sign', 'hint',
      'humdinger' without a chase); Glachka gets the level's hints in left-to-right order;
    - activates a checkpoint on touch and uses respawnPoint() after a lost life;
    - makes the baby follow an older point of the hero's trail;
    - starts the Humdinger scene in level 2;
    - creates SpinoMom when Humdinger is caught in level 5 and flies the eggs to her on arrival.
*/

Game.helpers = (function () {
  // block size (read at call time, so it always matches the config)
  const T = () => Game.config.TILE;

  /**
   * Draws a helper picture with its feet at (footX, footY), facing left when faceLeft is true.
   * The pictures face right, so facing left mirrors them.
   * @param {CanvasRenderingContext2D} ctx - canvas to draw on
   * @param {string} image - picture name in assets.js
   * @param {number} footX - feet x (screen px)
   * @param {number} footY - feet y (screen px)
   * @param {number} size - width and height of the picture (px)
   * @param {boolean} faceLeft - true to mirror the picture
   * @returns {void}
   */
  function drawStanding(ctx, image, footX, footY, size, faceLeft) {
    ctx.save();
    ctx.translate(footX, footY);
    if (faceLeft) ctx.scale(-1, 1);
    Game.assets.drawImage(ctx, image, -size / 2, -size, size, size, false);
    ctx.restore();
  }

  // ---------- Triceratops checkpoint ----------

  /**
   * The triceratops checkpoint, standing on block (col,row).
   * @constructor
   * @param {number} col - map column of the spawn
   * @param {number} row - map row of the spawn
   */
  function Checkpoint(col, row) {
    // feet position (world px)
    this.footX = col * T() + T() / 2;
    this.footY = (row + 1) * T();
    // touch zone (a bit wider than the block)
    this.x = this.footX - 50;
    this.y = this.footY - 90;
    this.w = 100;
    this.h = 90;
    // true once the hero has touched him
    this.active = false;
    this.flag = 0;          // 0..1 how high the flag is raised
    this.hop = 0;           // happy hop when activated
  }

  /**
   * Respawn position for the hero (top-left of a block, like level.start).
   * @returns {{x:number, y:number}} the top-left of the checkpoint's own block (world px)
   */
  Checkpoint.prototype.respawnPoint = function () {
    return { x: this.footX - T() / 2, y: this.footY - T() };
  };

  /**
   * Marks the checkpoint as reached: the flag starts to rise and he hops for 0.5 s.
   * game.js calls it on touch and then stores respawnPoint().
   * @returns {void}
   */
  Checkpoint.prototype.activate = function () {
    this.active = true;
    this.hop = 0.5;
  };

  /**
   * Raises the flag (takes 0.5 s) once active and counts down the hop.
   * @param {number} dt - frame time (seconds)
   * @returns {void}
   */
  Checkpoint.prototype.update = function (dt) {
    if (this.active) this.flag = Math.min(1, this.flag + dt * 2);
    this.hop = Math.max(0, this.hop - dt);
  };

  /**
   * Draws the flag pole with the PAW flag (grey, green once active) and the triceratops.
   * @param {CanvasRenderingContext2D} ctx - canvas to draw on
   * @param {{x:number, y:number}} cam - camera (top-left of the view in world px)
   * @returns {void}
   */
  Checkpoint.prototype.draw = function (ctx, cam) {
    const fx = this.footX - cam.x;
    const fy = this.footY - cam.y;

    // Flag pole behind him; the PAW flag rises when the checkpoint is active.
    const poleX = fx + 46;
    ctx.fillStyle = '#6d4520';
    ctx.fillRect(poleX, fy - 110, 5, 110);
    // the flag top moves from 30 px to 106 px above the ground as flag goes 0..1
    const flagY = fy - 30 - this.flag * 76;
    ctx.fillStyle = this.active ? '#3f9e4a' : '#9a9a9a';
    ctx.beginPath();
    ctx.moveTo(poleX + 5, flagY);
    ctx.lineTo(poleX + 41, flagY + 12);
    ctx.lineTo(poleX + 5, flagY + 24);
    ctx.fill();
    Game.draw.pawPrint(ctx, poleX + 18, flagY + 13, 12, '#ffffff');

    // one 14 px hop: hop counts 0.5..0, so sin goes up and back down once
    const hop = this.hop > 0 ? -Math.sin((this.hop / 0.5) * Math.PI) * 14 : 0;
    drawStanding(ctx, 'triceratops', fx, fy + hop, 120, true);
  };

  // ---------- Lost baby dino ----------

  /**
   * The lost baby dino, waiting on block (col,row) until the hero finds it.
   * image = picture name in assets.js (default the baby T. rex; levels can choose another baby).
   * @constructor
   * @param {number} col - map column of the spawn
   * @param {number} row - map row of the spawn
   * @param {string} [image] - picture name (level def.babyImage)
   */
  function BabyDino(col, row, image) {
    this.image = image || 'babyTrex';
    // feet position (world px)
    this.footX = col * T() + T() / 2;
    this.footY = (row + 1) * T();
    // touch box (52 x 50 px) standing on the feet
    this.x = this.footX - 26;
    this.y = this.footY - 50;
    this.w = 52;
    this.h = 50;
    // set to true by game.js when the hero finds the baby
    this.following = false;
    this.facingLeft = true;
    // animation clock (seconds)
    this.time = 0;
  }

  /**
   * Moves the baby while it follows the hero.
   * target = an older position of the hero's feet (from the trail in game.js),
   * so the baby walks the same path a little behind.
   * @param {{x:number, y:number}} target - feet point to stand on (world px)
   * @returns {void} Moves the feet and the touch box.
   */
  BabyDino.prototype.follow = function (target) {
    // turn only on a real move (> 1 px), so the baby does not flicker while standing
    if (Math.abs(target.x - this.footX) > 1) this.facingLeft = target.x < this.footX;
    this.footX = target.x;
    this.footY = target.y;
    this.x = this.footX - 26;
    this.y = this.footY - 50;
  };

  /**
   * Advances the animation clock.
   * @param {number} dt - frame time (seconds)
   * @returns {void}
   */
  BabyDino.prototype.update = function (dt) {
    this.time += dt;
  };

  /**
   * Draws the hopping baby, with a "!" bubble while it waits to be found.
   * @param {CanvasRenderingContext2D} ctx - canvas to draw on
   * @param {{x:number, y:number}} cam - camera (top-left of the view in world px)
   * @returns {void}
   */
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

  /**
   * Timi, the big orange T. rex, waiting at the finish on block (col,row).
   * The hero finishes the level by reaching his zone with the baby and the eggs.
   * @constructor
   * @param {number} col - map column of the spawn
   * @param {number} row - map row of the spawn
   */
  function Timi(col, row) {
    // feet position (world px)
    this.footX = col * T() + T() / 2;
    this.footY = (row + 1) * T();
    // touch zone (140 x 160 px), shifted to the left of his feet
    this.x = this.footX - 90;      // zone starts in front of him
    this.y = this.footY - 160;
    this.w = 140;
    this.h = 160;
    // animation clock (seconds)
    this.time = 0;
    // seconds of dancing left; game.js sets it (99 = dance until the level ends)
    this.happy = 0;                // happy dance when the mission is done
  }

  /**
   * Advances the animation clock and counts down the happy dance.
   * @param {number} dt - frame time (seconds)
   * @returns {void}
   */
  Timi.prototype.update = function (dt) {
    this.time += dt;
    this.happy = Math.max(0, this.happy - dt);
  };

  /**
   * Draws Timi: big fast hops while happy, a slow gentle breathing bob otherwise.
   * @param {CanvasRenderingContext2D} ctx - canvas to draw on
   * @param {{x:number, y:number}} cam - camera (top-left of the view in world px)
   * @returns {void}
   */
  Timi.prototype.draw = function (ctx, cam) {
    const fx = this.footX - cam.x;
    const fy = this.footY - cam.y;
    // happy: up to 16 px hops; calm: up to 3 px
    const hop = this.happy > 0 ? -Math.abs(Math.sin(this.time * 8)) * 16 : -Math.abs(Math.sin(this.time * 1.5)) * 3;
    drawStanding(ctx, 'timi', fx, fy + hop, 170, true);
  };

  // ---------- End sign (training level) ----------

  /**
   * The wooden end sign „КРАЙ“ on block (col,row). Passing it ends the training.
   * game.js ends the training when the hero center passes this.x.
   * @constructor
   * @param {number} col - map column of the spawn
   * @param {number} row - map row of the spawn
   */
  function EndSign(col, row) {
    // top-left of its block (world px)
    this.x = col * T();
    this.y = row * T();
  }

  /**
   * Draws the post and the board with the text Game.texts.trainingEnd.
   * @param {CanvasRenderingContext2D} ctx - canvas to draw on
   * @param {{x:number, y:number}} cam - camera (top-left of the view in world px)
   * @returns {void}
   */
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
   * @constructor
   * @param {number} col - map column of the 'hint' spawn
   * @param {number} row - map row of the 'hint' spawn
   * @param {string|string[]} text - the hint (or hints) from the level's hints list
   */
  function Glachka(col, row, text) {
    // feet position (world px)
    this.footX = col * T() + T() / 2;
    this.footY = (row + 1) * T();
    this.texts = Array.isArray(text) ? text : [text];
    this.near = false;      // set by update() every frame
    this.talkTime = 0;      // how long she has been talking (picks the bubble)
    // animation clock; a random start so several Glachkas do not hop in step
    this.time = Math.random() * 2;
  }

  /**
   * Checks if the hero is near and turns her toward him.
   * Near = within HINT_DISTANCE sideways and within 150 px up or down (feet to feet).
   * @param {number} dt - frame time (seconds)
   * @param {{x:number, y:number, w:number, h:number}} player - the hero
   * @returns {void} Sets near, facingLeft and talkTime (reset to 0 when the hero walks away).
   */
  Glachka.prototype.update = function (dt, player) {
    this.time += dt;
    const dx = (player.x + player.w / 2) - this.footX;
    this.near = Math.abs(dx) < Game.config.HINT_DISTANCE && Math.abs(player.y + player.h - this.footY) < 150;
    this.facingLeft = dx < 0;
    // start from the first hint every time the hero comes back
    this.talkTime = this.near ? this.talkTime + dt : 0;
  };

  /**
   * The hint she is saying now: a new one every HINT_SHOW_TIME seconds, then from the start.
   * @returns {string}
   */
  Glachka.prototype.currentText = function () {
    return this.texts[Math.floor(this.talkTime / HINT_SHOW_TIME) % this.texts.length];
  };

  /**
   * Draws Glachka and, when the hero is near, her speech bubble (name, "n/total"
   * when she has several hints, the wrapped hint). Otherwise a floating "?".
   * @param {CanvasRenderingContext2D} ctx - canvas to draw on
   * @param {{x:number, y:number}} cam - camera (top-left of the view in world px)
   * @returns {void}
   */
  Glachka.prototype.draw = function (ctx, cam) {
    const fx = this.footX - cam.x;
    const fy = this.footY - cam.y;
    const hop = -Math.abs(Math.sin(this.time * (this.near ? 6 : 2))) * (this.near ? 6 : 2);
    drawStanding(ctx, 'glachka', fx, fy + hop, 80, this.facingLeft);

    if (this.near) {
      // speech bubble above her
      const text = this.currentText();
      const w = 300;
      // bubble height: about 30 characters fit in one 14 px line, plus 34 px for the name and margins
      const lines = Math.ceil(text.length / 30);
      const h = 34 + lines * 14;
      // centered on her, but kept 10 px inside the screen edges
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
   * (Not the level 5 chase: that one is Game.humdinger.Runner.)
   * @constructor
   * @param {number} col - map column of the 'humdinger' spawn
   * @param {number} row - map row of the 'humdinger' spawn
   */
  function Humdinger(col, row) {
    // feet position (world px)
    this.footX = col * T() + T() / 2;
    this.footY = (row + 1) * T();
    this.state = 'wait';    // 'wait' | 'laugh' | 'run' | 'gone'
    // seconds since start() (the scene clock)
    this.time = 0;
  }

  /**
   * Runs the scene: 'laugh' for 2.2 s, then 'run' to the right at 360 px/s,
   * then 'gone' once SCENE_TIME seconds have passed since start().
   * @param {number} dt - frame time (seconds)
   * @returns {void}
   */
  Humdinger.prototype.update = function (dt) {
    this.time += dt;
    if (this.state === 'laugh' && this.time > 2.2) this.state = 'run';
    if (this.state === 'run') {
      this.footX += 360 * dt;
      if (this.time > Game.config.SCENE_TIME) this.state = 'gone';
    }
  };

  /**
   * Starts the scene (laugh, then run away). Resets the scene clock.
   * @returns {void}
   */
  Humdinger.prototype.start = function () {
    this.state = 'laugh';
    this.time = 0;
  };

  /**
   * Draws the mayor with the big egg in his hands, and his speech bubble while he laughs.
   * Draws nothing once he is 'gone'.
   * @param {CanvasRenderingContext2D} ctx - canvas to draw on
   * @param {{x:number, y:number}} cam - camera (top-left of the view in world px)
   * @returns {void}
   */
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
   * @constructor
   * @param {number} fromX - start feet x (world px)
   * @param {number} toX - feet x where she stops (world px)
   * @param {number} footY - ground line (world px)
   */
  function SpinoMom(fromX, toX, footY) {
    this.footX = fromX;
    this.toX = toX;
    this.footY = footY;
    // true once she reached toX (game.js then flies the eggs to her)
    this.arrived = false;
    // animation clock (seconds)
    this.time = 0;
  }

  /**
   * Walks her left at 160 px/s until she reaches toX, then sets arrived.
   * @param {number} dt - frame time (seconds)
   * @returns {void}
   */
  SpinoMom.prototype.update = function (dt) {
    this.time += dt;
    if (!this.arrived) {
      this.footX = Math.max(this.toX, this.footX - 160 * dt);
      if (this.footX <= this.toX) this.arrived = true;
    }
  };

  /**
   * Draws mama Spinosaurus (bobbing while she walks) and, once she has arrived,
   * three hearts that rise and fade in a loop.
   * @param {CanvasRenderingContext2D} ctx - canvas to draw on
   * @param {{x:number, y:number}} cam - camera (top-left of the view in world px)
   * @returns {void}
   */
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
