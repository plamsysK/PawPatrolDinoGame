/*
  entities/humdinger.js
  Mayor Humdinger, the egg thief – the final boss of level 5 („Долината“).
  Child-friendly: nobody gets hurt. The pups CATCH him, and he gives the eggs back.

    Runner - the chase: he runs away with a bag of eggs and drops one now and then.
             He waits at every stop (level.chase.stops) until the hero comes close,
             laughs, and runs to the next stop. At the last stop (inside the arena) he is gone
             and the Boss takes his place.
    Boss   - the arena fight. He hops between the platforms (arena.perches) and throws
             mud balls at the pup. A mud ball costs a life (it is very sticky!).
             Catch him BOSS hits (HUMDINGER_HITS):
               - jump on him while he is tired (after every few hops he sits down
                 on the ground to rest) or dizzy (Chase's net, Marshall's water, Rex's dino call),
               - or roll into him with Rubble's wrecking ball (always counts).
             Touching him is safe; only the mud is dangerous.

  The Boss has the same functions as the Spinosaurus (js/entities/boss.js), so the
  game screen (js/screens/game.js) runs both fights with the same code:
    wake, isActive, isHarmful, isStunned, isCalm, stun, calmHit, backToStart, dangerBoxes,
    and the fields x, y, w, h, footY, calm (catches so far) and max (catches needed).

  Exported (Game.humdinger):
    Runner(col, row, chase)        - the level 5 chase: isGone(), dropEgg(), update(dt, world), draw(ctx, cam)
    Boss(col, row, arena, hidden)  - the arena fight (shared boss interface, plus appear())
  Not exported:
    MudBall(x, y, vx, vy, floorY)  - one thrown mud ball; it falls through platforms and
                                     splats only on the arena floor (Boss keeps them in this.mud)
    drawMayor, drawBag, drawBubble, drawCaughtNet - drawing helpers
    groundY(level, col)            - the ground height Runner follows

  Shared boss interface (the same in the Spinosaurus, js/entities/boss.js):
    wake()          - the fight begins (he laughs first)
    isActive()      - true while the fight is on (not 'sleep', not 'caught')
    isHarmful()     - always false: touching Humdinger is safe
    isStunned()     - true while 'tired' or 'dizzy' (jumping on him is a catch)
    isCalm()        - true when he is caught (the fight is won)
    stun()          - ability hit: he gets dizzy; returns true if it counted
    calmHit()       - one catch; returns true if it counted
    backToStart()   - the hero lost a life: back to the first perch
    dangerBoxes()   - the boxes of his mud balls
    update(dt, world), draw(ctx, cam)
    Fields: x, y, w, h (body hit box), footY (arena floor), calm (catches so far), max (catches needed).

  Runner state machine (this.state):
    wait  -> laugh   the pup comes closer than CHASE_NEAR (from the left)
    laugh -> run     after CHASE_LAUGH_TIME (says the next chase line)
    run   -> oops    CHASE_DROP_AFTER blocks into the run an egg falls out (only over ground,
                     and only while eggs are left)
    oops  -> run     after CHASE_OOPS_TIME (he says "ОПА!" and looks back at the egg)
    run   -> wait    he reaches the next stop
    run   -> gone    he reaches the last stop (then game.js calls boss.appear())

  Boss state machine (this.state; this.timer counts down the time in the state):
    sleep -> laugh       wake() (1.4 s)
    laugh -> idle        timer over
    idle  -> throw       timer over and throws are left (0.6 s wind-up, a warning)
    throw -> idle        throws one mud ball, then 0.7 s rest
    idle  -> hop         timer over and no throws left (hopAway)
    hop   -> tired       landed on a ground spot (every HUMDINGER_REST_EVERY-th hop), HUMDINGER_TIRED_TIME
    hop   -> idle        landed on a perch (throws refilled)
    tired -> hop         timer over (hops back up)
    dizzy -> idle        after HUMDINGER_DIZZY_TIME
    hurt  -> hop         after BOSS_SAFE_TIME (he wriggles free and hops away)
    idle|throw|tired|dizzy -> dizzy   stun() (tired and dizzy keep their state)
    idle|throw|tired|dizzy -> hurt|caught   calmHit() (caught when calm >= max)
    any active -> idle   backToStart()

  Config constants used: TILE, WIDTH, CHASE_NEAR, CHASE_SPEED, CHASE_LAUGH_TIME, CHASE_DROP_AFTER,
    CHASE_OOPS_TIME, HUMDINGER_HITS, HUMDINGER_THROWS, HUMDINGER_HOP_TIME, HUMDINGER_REST_EVERY,
    HUMDINGER_TIRED_TIME, HUMDINGER_DIZZY_TIME, BOSS_SAFE_TIME, MUD_GRAVITY, MUD_LOB_SPEED.

  How js/screens/game.js uses it:
    - a 'humdinger' spawn in a level with def.chase makes a Runner (world.runner);
      a 'boss' spawn in level 5 makes a Boss (world.boss), hidden while there is a chase;
    - every frame it updates the Runner; when runner.isGone() it calls boss.appear();
    - the fight itself runs through the shared boss interface (same code as the Spinosaurus):
      wake() at the arena gate, stomp on top while isStunned() -> calmHit(),
      Rubble's ball -> calmHit(), water / net / dino call -> stun(),
      dangerBoxes() (mud balls) cost a life, backToStart() after a lost life;
    - isCalm(), calm and max drive the ending (mama Spinosaurus) and the HUD bar.
*/

Game.humdinger = (function () {
  const C = Game.config;
  const T = () => C.TILE;

  const DRAW_SIZE = 150;   // picture size (px)
  const BODY_W = 64;       // hit box (smaller than the picture)
  const BODY_H = 100;
  const MUD_R = 11;        // radius of a mud ball

  /**
   * Draws Humdinger with his feet at (fx, fy). The picture faces right.
   * @param {CanvasRenderingContext2D} ctx - canvas to draw on
   * @param {number} fx - feet x (screen px)
   * @param {number} fy - feet y (screen px)
   * @param {boolean} faceLeft - true to mirror the picture so he looks left
   * @param {number} [alpha] - opacity 0..1 (used for the blink while 'hurt')
   * @returns {void}
   */
  function drawMayor(ctx, fx, fy, faceLeft, alpha) {
    ctx.save();
    if (alpha !== undefined) ctx.globalAlpha = alpha;
    ctx.translate(fx, fy);
    if (faceLeft) ctx.scale(-1, 1);
    Game.assets.drawImage(ctx, 'humdinger', -DRAW_SIZE / 2, -DRAW_SIZE, DRAW_SIZE, DRAW_SIZE, false);
    ctx.restore();
  }

  /**
   * The bag of stolen eggs (brown sack with two eggs on top), centered at (x, y).
   * The eggs are drawn first, so the sack covers their lower half.
   * @param {CanvasRenderingContext2D} ctx - canvas to draw on
   * @param {number} x - center x (screen px)
   * @param {number} y - center y (screen px)
   * @returns {void}
   */
  function drawBag(ctx, x, y) {
    Game.items.drawIcon(ctx, 'egg', x - 8, y - 22, 18);
    Game.items.drawIcon(ctx, 'egg', x + 8, y - 24, 18);
    ctx.fillStyle = '#8b5a2b';
    ctx.strokeStyle = '#4e3012';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y, 22, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c8904f';      // the rope around the neck of the bag
    ctx.fillRect(x - 14, y - 22, 28, 5);
  }

  /**
   * A light purple speech bubble above (fx, fy) that stays on the screen.
   * It is clamped 10 px from the left and right edges and never above y = 80 (the HUD).
   * @param {CanvasRenderingContext2D} ctx - canvas to draw on
   * @param {number} fx - x the bubble is centered on (screen px)
   * @param {number} fy - y of the bubble bottom (screen px)
   * @param {string} text - the line to say (wrapped inside the bubble)
   * @returns {void}
   */
  function drawBubble(ctx, fx, fy, text) {
    const w = 250;
    const h = 46;
    const bx = Math.max(10, Math.min(C.WIDTH - w - 10, fx - w / 2));
    const by = Math.max(80, fy - h);
    Game.draw.panel(ctx, bx, by, w, h, '#f3e9ff', '#5b3e9e', 3, 10);
    Game.draw.wrapText(ctx, text, bx + 12, by + 10, w - 24, 14, { size: 8, color: '#3b2a6e' });
  }

  /**
   * Height (y in px) of the ground Humdinger runs on in column col, or null over a gap or lava.
   * Starts looking from row 7, so high blocks (paw blocks) do not count.
   * @param {object} level - the level (uses rows, get(col, row), isSolid(col, row))
   * @param {number} col - map column
   * @returns {?number} top y of the first solid block from row 7 down (world px),
   *   or null when the column has lava ('L'), water ('W') or no ground
   */
  function groundY(level, col) {
    for (let row = 7; row < level.rows; row++) {
      const ch = level.get(col, row);
      if (ch === 'L' || ch === 'W') return null;
      if (level.isSolid(col, row)) return row * T();
    }
    return null;
  }

  // ---------- The chase ----------

  /**
   * Humdinger at block (col,row) at the start of the chase. He carries the bag of eggs. chase = level.chase:
   *   stops = columns where he waits for the pup, drops = how many eggs fall out of his bag.
   * One egg falls out on each of the first runs, CHASE_DROP_AFTER blocks after he leaves a stop,
   * so the pup is close and sees it happen.
   * @constructor
   * @param {number} col - map column of the 'humdinger' spawn
   * @param {number} row - map row of the 'humdinger' spawn
   * @param {{stops:number[], drops:number}} chase - level.chase
   */
  function Runner(col, row, chase) {
    // feet position (world px): center of the spawn block, on its floor
    this.footX = col * T() + T() / 2;
    this.footY = (row + 1) * T();
    // the stops as feet x positions (world px, block centers)
    this.stops = chase.stops.map((c) => c * T() + T() / 2);
    this.eggsLeft = chase.drops;        // eggs that still have to fall out of the bag
    this.stop = 0;                      // index of the stop he runs to next
    this.state = 'wait';                // wait | laugh | run | oops | gone
    // seconds left in 'laugh' or 'oops'
    this.timer = 0;
    // animation clock (seconds)
    this.time = 0;
    this.line = 0;                      // which chase line he says when he laughs
    this.runStartX = this.footX;        // where the current run started
    this.dropped = false;               // true once this run's egg has fallen out
  }

  /**
   * True once he has run into the arena (the chase is over).
   * @returns {boolean}
   */
  Runner.prototype.isGone = function () {
    return this.state === 'gone';
  };

  /**
   * An egg falls out of the bag: it flies in a small arc and lands on the ground
   * in column col (ground top y); then it is a real egg the pup can pick up.
   * @param {object} world - the game world (gets a new EggFly effect; on landing a new Item in world.items)
   * @param {number} col - map column where the egg lands
   * @param {number} y - top of the ground there (world px, from groundY)
   * @returns {void}
   */
  Runner.prototype.dropEgg = function (world, col, y) {
    // the block row just above the ground, where the new egg Item sits
    const row = y / T() - 1;
    const landX = col * T() + T() / 2;
    // pushed straight into the effects list (not addEffect), so the egg can never get lost
    // It starts at the bag (34 px behind him, 70 px up) and lands 17 px above the ground
    // (the egg's center), with a 70 px high arc in 0.6 s.
    world.effects.push(new Game.effects.EggFly(this.footX - 34, this.footY - 70, landX, y - 17, 0, {
      arc: 70,
      time: 0.6,
      onLand: (w) => { w.items.push(new Game.items.Item('egg', col, row)); }
    }));
  };

  /**
   * One frame of the chase: runs the state machine (see the header),
   * drops eggs, and keeps his feet on the ground.
   * @param {number} dt - frame time (seconds)
   * @param {object} world - the game world (uses world.player and world.level; dropEgg adds effects)
   * @returns {void} Does nothing once he is 'gone'.
   */
  Runner.prototype.update = function (dt, world) {
    if (this.state === 'gone') return;
    this.time += dt;
    const p = world.player;
    const heroX = p.x + p.w / 2;

    if (this.state === 'wait') {
      // he waits until the pup comes close
      // (one-sided check: a pup already past him also counts)
      if (this.footX - heroX < C.CHASE_NEAR) {
        this.state = 'laugh';
        this.timer = C.CHASE_LAUGH_TIME;
      }
    } else if (this.state === 'laugh') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.state = 'run';
        this.runStartX = this.footX;
        this.dropped = false;
      }
    } else if (this.state === 'run') {
      const target = this.stops[this.stop];
      this.footX = Math.min(target, this.footX + C.CHASE_SPEED * dt);
      // a little after he starts running, an egg falls out (only where there is ground)
      if (!this.dropped && this.eggsLeft > 0 && this.footX - this.runStartX >= C.CHASE_DROP_AFTER * T()) {
        const col = Math.floor(this.footX / T());
        const y = groundY(world.level, col);
        if (y !== null) {
          this.dropped = true;
          this.eggsLeft -= 1;
          this.dropEgg(world, col, y);
          this.state = 'oops';
          this.timer = C.CHASE_OOPS_TIME;
        }
      }
      if (this.state === 'run' && this.footX >= target) {
        this.stop += 1;
        this.line += 1;
        this.state = this.stop >= this.stops.length ? 'gone' : 'wait';
      }
    } else if (this.state === 'oops') {
      // he stops for a moment and looks back at the egg, then runs on
      this.timer -= dt;
      if (this.timer <= 0) this.state = 'run';
    }

    // follow the ground (he simply leaps over gaps and lava)
    // Over a gap (null) he keeps his height. Otherwise his feet move toward the ground
    // at up to 600 px/s, so steps up and down look smooth instead of jumping.
    const y = groundY(world.level, Math.floor(this.footX / T()));
    if (y !== null) {
      const step = 600 * dt;
      this.footY = Math.abs(y - this.footY) <= step ? y : this.footY + Math.sign(y - this.footY) * step;
    }
  };

  /**
   * Draws the bag and the mayor (bobbing while he runs, shaking in 'oops'),
   * a speech bubble while he laughs and "ОПА!" while he looks back at a lost egg.
   * Draws nothing once he is 'gone'.
   * @param {CanvasRenderingContext2D} ctx - canvas to draw on
   * @param {{x:number, y:number}} cam - camera (top-left of the view in world px)
   * @returns {void}
   */
  Runner.prototype.draw = function (ctx, cam) {
    if (this.state === 'gone') return;
    const fx = this.footX - cam.x;
    const fy = this.footY - cam.y;
    const running = this.state === 'run';
    const bob = running ? -Math.abs(Math.sin(this.time * 16)) * 10 : 0;
    const shake = this.state === 'oops' ? Math.sin(this.time * 40) * 3 : 0;
    // he looks back at the pup while waiting (and at the lost egg), and runs to the right
    const faceLeft = !running;
    drawBag(ctx, fx + (faceLeft ? 34 : -34), fy - 60 + bob);
    drawMayor(ctx, fx + shake, fy + bob, faceLeft);
    if (this.state === 'laugh') {
      const lines = Game.texts.chaseLines;
      drawBubble(ctx, fx, fy - DRAW_SIZE - 10, lines[this.line % lines.length]);
    } else if (this.state === 'oops') {
      Game.draw.text(ctx, Game.texts.humdingerOops, fx, fy - DRAW_SIZE - 14,
        { size: 16, align: 'center', baseline: 'middle', color: '#ffd23f', outlineWidth: 2 });
    }
  };

  // ---------- Mud ball ----------

  /**
   * A mud ball thrown from (x,y) with speed (vx,vy).
   * It falls through the platforms and splats only on the arena floor (floorY).
   * @constructor
   * @param {number} x - start center x (world px)
   * @param {number} y - start center y (world px)
   * @param {number} vx - speed to the side (px/s)
   * @param {number} vy - vertical speed (px/s, negative = up)
   * @param {number} floorY - y of the arena floor where it splats (world px)
   */
  function MudBall(x, y, vx, vy, floorY) {
    this.x = x; this.y = y;
    this.vx = vx; this.vy = vy;
    this.floorY = floorY;
  }

  /**
   * Moves the ball under MUD_GRAVITY (simple Euler steps).
   * Returns false when it splats on the floor or leaves the level sideways;
   * then it also makes a brown splat burst on the floor.
   * @param {number} dt - frame time (seconds)
   * @param {object} world - the game world (uses world.level.width; adds the splat with Game.effects.burst)
   * @returns {boolean} true while the ball still flies (Boss keeps it), false when it is done
   */
  MudBall.prototype.update = function (dt, world) {
    this.vy += C.MUD_GRAVITY * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    const level = world.level;
    if (this.y >= this.floorY || this.x < 0 || this.x > level.width) {
      this.y = Math.min(this.y, this.floorY);
      Game.effects.burst(world, this.x, this.y, '#6d4520', 10, { speed: 140, size: 5 });
      return false;
    }
    return true;
  };

  /**
   * Draws the ball: a dark brown circle (radius MUD_R) with a lighter spot.
   * @param {CanvasRenderingContext2D} ctx - canvas to draw on
   * @param {{x:number, y:number}} cam - camera (top-left of the view in world px)
   * @returns {void}
   */
  MudBall.prototype.draw = function (ctx, cam) {
    const x = this.x - cam.x;
    const y = this.y - cam.y;
    ctx.fillStyle = '#6d4520';
    ctx.beginPath();
    ctx.arc(x, y, MUD_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8b5a2b';     // a lighter spot, so it looks round
    ctx.beginPath();
    ctx.arc(x - 3, y - 3, 4, 0, Math.PI * 2);
    ctx.fill();
  };

  // ---------- The boss ----------

  /**
   * Humdinger in the arena. arena = level.arena (perches, ground spots, groundRow).
   * He starts on the first perch, hidden until the chase is over (appear()).
   * col and row are not used: his spots come from the arena.
   * @constructor
   * @param {number} col - map column of the 'boss' spawn (unused)
   * @param {number} row - map row of the 'boss' spawn (unused)
   * @param {{perches:Array<{col:number, row:number}>, ground:number[], groundRow:number}} arena - level.arena
   * @param {boolean} hidden - true when there is a chase first (he is invisible until appear() or wake())
   */
  function Boss(col, row, arena, hidden) {
    const t = T();
    // spots he can stand on, as feet positions (world px): platforms up high ...
    this.perches = arena.perches.map((pr) => ({ x: pr.col * t + t / 2, y: pr.row * t, ground: false }));
    // ... and spots on the arena floor where he rests ('tired')
    this.grounds = arena.ground.map((c) => ({ x: c * t + t / 2, y: arena.groundRow * t, ground: true }));
    // footY is the fixed arena floor (also where mud balls splat); his feet are fx, fy
    this.footY = arena.groundRow * t;   // floor of the arena (used for the gate effect)
    // body hit box size; x and y follow his feet (updateBox)
    this.w = BODY_W;
    this.h = BODY_H;
    this.max = C.HUMDINGER_HITS;        // catches needed
    this.calm = 0;                      // catches so far (the HUD shows them)
    // false while hidden behind the chase: draw() skips him
    this.visible = !hidden;
    // mud balls in the air (MudBall objects)
    this.mud = [];
    this.state = 'sleep';               // sleep | laugh | idle | throw | hop | tired | dizzy | hurt | caught
    // seconds left in the current state
    this.timer = 0;
    // animation clock (seconds)
    this.time = 0;
    // -1 = looks left, 1 = looks right
    this.facing = -1;
    this.hops = 0;                      // every HUMDINGER_REST_EVERY-th hop goes down to rest
    // mud balls he still throws from this spot before he hops away
    this.throwsLeft = C.HUMDINGER_THROWS;
    this.hop = null;                    // { from, to, k } while hopping
    this.placeAt(this.perches[0]);
  }

  /**
   * Puts him on a spot { x, y } (feet position) and remembers it as his current spot
   * (hopAway never picks the same spot again).
   * @param {{x:number, y:number, ground:boolean}} spot - a perch or a ground spot
   * @returns {void} Sets spot, fx, fy and the hit box.
   */
  Boss.prototype.placeAt = function (spot) {
    this.spot = spot;
    this.fx = spot.x;
    this.fy = spot.y;
    this.updateBox();
  };

  /**
   * Hit box from the feet position: BODY_W wide, centered on fx, BODY_H tall above fy.
   * @returns {void} Sets x and y.
   */
  Boss.prototype.updateBox = function () {
    this.x = this.fx - BODY_W / 2;
    this.y = this.fy - BODY_H;
  };

  /**
   * Switches to a new state and sets its timer.
   * @param {string} state - the new state (see the list in the header)
   * @param {number} [time] - seconds for this.timer (default 0)
   * @returns {void}
   */
  Boss.prototype.setState = function (state, time) {
    this.state = state;
    this.timer = time || 0;
  };

  /**
   * He shows up in the arena (the chase is over). He stays asleep until wake().
   * Called by game.js when runner.isGone() becomes true. Not part of the shared interface.
   * @returns {void}
   */
  Boss.prototype.appear = function () {
    this.visible = true;
  };

  /**
   * The fight begins: a laugh first (1.4 s, with a speech bubble). Shared boss interface.
   * Also makes him visible, in case appear() was not called.
   * @returns {void}
   */
  Boss.prototype.wake = function () {
    this.visible = true;
    this.setState('laugh', 1.4);
  };

  /**
   * True while the fight is on (not 'sleep', not 'caught'). Shared boss interface.
   * @returns {boolean}
   */
  Boss.prototype.isActive = function () {
    return this.state !== 'sleep' && this.state !== 'caught';
  };

  /**
   * Touching Humdinger is always safe (only his mud is dangerous). Shared boss interface.
   * @returns {boolean} always false
   */
  Boss.prototype.isHarmful = function () {
    return false;
  };

  /**
   * True while jumping on him counts as a catch ('tired' or 'dizzy'). Shared boss interface.
   * @returns {boolean}
   */
  Boss.prototype.isStunned = function () {
    return this.state === 'tired' || this.state === 'dizzy';
  };

  /**
   * True when he is caught (the fight is won). Shared boss interface.
   * @returns {boolean}
   */
  Boss.prototype.isCalm = function () {
    return this.state === 'caught';
  };

  /**
   * Danger boxes: his mud balls (a square around each ball). Shared boss interface.
   * @returns {Array<{x:number, y:number, w:number, h:number}>} world px
   */
  Boss.prototype.dangerBoxes = function () {
    return this.mud.map((m) => ({ x: m.x - MUD_R, y: m.y - MUD_R, w: MUD_R * 2, h: MUD_R * 2 }));
  };

  /**
   * Ability hit (net, water, dino call): he gets dizzy for HUMDINGER_DIZZY_TIME.
   * Shared boss interface. If he is already tired or dizzy, the hit counts but
   * his state and timer stay the same.
   * @returns {boolean} true if he was hit; false when the fight is not on
   *   or he is 'hurt', 'hop' (in the air) or 'laugh'
   */
  Boss.prototype.stun = function () {
    if (!this.isActive() || this.state === 'hurt' || this.state === 'hop' || this.state === 'laugh') return false;
    if (this.state !== 'tired' && this.state !== 'dizzy') this.setState('dizzy', C.HUMDINGER_DIZZY_TIME);
    return true;
  };

  /**
   * One catch. Shared boss interface (game.js passes the hero x, which is not needed here).
   * Clears his mud balls. The last catch makes him 'caught' (Chase's net over him);
   * otherwise he is 'hurt' for BOSS_SAFE_TIME and then hops away.
   * @returns {boolean} true if it counted; false when the fight is not on
   *   or he is 'hurt', 'hop' or 'laugh'
   */
  Boss.prototype.calmHit = function () {
    if (!this.isActive() || this.state === 'hurt' || this.state === 'hop' || this.state === 'laugh') return false;
    this.calm += 1;
    this.mud = [];
    if (this.calm >= this.max) {
      this.setState('caught');
      return true;
    }
    this.setState('hurt', C.BOSS_SAFE_TIME);   // he wriggles free, then hops away
    return true;
  };

  /**
   * The hero lost a life: he goes back to the first perch, so the restart is fair.
   * Shared boss interface. Clears mud and any hop, refills his throws, keeps the catches,
   * and rests 1.5 s ('idle'). Does nothing if the fight is not on.
   * @returns {void}
   */
  Boss.prototype.backToStart = function () {
    if (!this.isActive()) return;
    this.mud = [];
    this.hop = null;
    this.placeAt(this.perches[0]);
    this.throwsLeft = C.HUMDINGER_THROWS;
    this.setState('idle', 1.5);
  };

  /**
   * Starts a hop: to a ground spot to rest (every few hops), otherwise to another perch.
   * Every HUMDINGER_REST_EVERY-th hop goes to the ground spot farthest from the pup;
   * other hops go to a random perch. He never picks the spot he stands on.
   * @param {{x:number, y:number, w:number, h:number}} hero - the player
   * @returns {void} Sets this.hop, this.facing and the state 'hop'.
   */
  Boss.prototype.hopAway = function (hero) {
    this.hops += 1;
    let spots = this.hops % C.HUMDINGER_REST_EVERY === 0 ? this.grounds : this.perches;
    spots = spots.filter((s) => s !== this.spot);
    // rest on the ground spot farther from the pup, otherwise pick any other perch
    let to;
    if (spots[0] && spots[0].ground) {
      const heroX = hero.x + hero.w / 2;
      to = spots.reduce((a, b) => (Math.abs(b.x - heroX) > Math.abs(a.x - heroX) ? b : a));
    } else {
      to = spots[Math.floor(Math.random() * spots.length)];
    }
    this.hop = { from: { x: this.fx, y: this.fy }, to, k: 0 };
    this.facing = to.x < this.fx ? -1 : 1;
    this.setState('hop');
  };

  /**
   * Throws one mud ball at the pup. It is a high lob: it goes up first, then drops
   * on the pup (slow enough to run away). It falls through the platforms.
   *
   * The math (G = MUD_GRAVITY, dy = how far the pup is below the hand, down is +):
   *   - start with the upward speed vy = -MUD_LOB_SPEED;
   *   - the top of the lob must be at least 40 px above the pup, so the ball must rise
   *     40 - dy px (more when the pup is higher up). A ball thrown up with speed v
   *     rises v^2 / (2G), so the needed speed is sqrt(2G * (40 - dy));
   *     the stronger of the two speeds is used;
   *   - flight time t solves dy = vy*t + G*t^2/2 (the later, falling root):
   *     t = (-vy + sqrt(vy^2 + 2G*dy)) / G;
   *   - the side speed dx / t makes the ball reach the pup's x at that time.
   * It aims at where the pup is now, so a moving pup can run away.
   * @param {{x:number, y:number, w:number, h:number}} hero - the player (aims at its center)
   * @returns {void} Adds a MudBall to this.mud.
   */
  Boss.prototype.throwMud = function (hero) {
    const G = C.MUD_GRAVITY;
    // the ball leaves his raised hand: 20 px in front, 10 px under the top of his box
    const sx = this.fx + this.facing * 20;
    const sy = this.fy - BODY_H + 10;
    const dx = hero.x + hero.w / 2 - sx;
    const dy = hero.y + hero.h / 2 - sy;            // > 0 when the pup is lower
    let vy = -C.MUD_LOB_SPEED;                       // upward speed of the lob
    const needed = -Math.sqrt(2 * G * Math.max(0, 40 - dy));   // a pup higher up needs a stronger throw
    if (needed < vy) vy = needed;
    const t = (-vy + Math.sqrt(vy * vy + 2 * G * dy)) / G;     // flight time until it reaches the pup
    this.mud.push(new MudBall(sx, sy, dx / t, vy, this.footY));
  };

  /**
   * One frame of the fight: moves the mud balls (drops the finished ones),
   * runs the state machine (see the header) and updates the hit box.
   * @param {number} dt - frame time (seconds)
   * @param {object} world - the game world (uses world.player; mud splats use Game.effects)
   * @returns {void}
   */
  Boss.prototype.update = function (dt, world) {
    const hero = world.player;
    this.time += dt;
    this.timer -= dt;
    this.mud = this.mud.filter((m) => m.update(dt, world));
    const heroX = hero.x + hero.w / 2;

    switch (this.state) {
      case 'laugh':
        this.facing = heroX < this.fx ? -1 : 1;
        if (this.timer <= 0) this.setState('idle', 0.8);
        break;

      case 'idle':
        this.facing = heroX < this.fx ? -1 : 1;
        if (this.timer <= 0) {
          if (this.throwsLeft > 0) this.setState('throw', 0.6);   // wind up (a warning)
          else this.hopAway(hero);
        }
        break;

      case 'throw':
        this.facing = heroX < this.fx ? -1 : 1;
        if (this.timer <= 0) {
          this.throwMud(hero);
          this.throwsLeft -= 1;
          this.setState('idle', 0.7);
        }
        break;

      case 'hop': {
        const h = this.hop;
        // k goes 0..1 over HUMDINGER_HOP_TIME. x moves in a straight line; y moves in a line
        // too, minus a sin(k * PI) bump: the arc is 90 px plus half the height difference.
        h.k = Math.min(1, h.k + dt / C.HUMDINGER_HOP_TIME);
        const arc = 90 + Math.abs(h.to.y - h.from.y) * 0.5;
        this.fx = h.from.x + (h.to.x - h.from.x) * h.k;
        this.fy = h.from.y + (h.to.y - h.from.y) * h.k - Math.sin(h.k * Math.PI) * arc;
        if (h.k >= 1) {
          this.placeAt(h.to);
          this.hop = null;
          // one more mud ball per throw round after 3 catches (a little harder at the end)
          this.throwsLeft = C.HUMDINGER_THROWS + (this.calm >= 3 ? 1 : 0);
          if (h.to.ground) this.setState('tired', C.HUMDINGER_TIRED_TIME);
          else this.setState('idle', 0.5);
        }
        break;
      }

      case 'tired':
      case 'hurt':
        if (this.timer <= 0) this.hopAway(hero);
        break;

      case 'dizzy':
        if (this.timer <= 0) this.setState('idle', 0.4);
        break;

      default:
        break;
    }
    this.updateBox();
  };

  /**
   * Draws his mud balls, the bag and the mayor, and the signs of his state:
   * a mud ball in his hand and "!" (throw), stars (dizzy), sweat and "УФ!" (tired),
   * a speech bubble (laugh), Chase's net and a bubble (caught). Blinks while 'hurt'.
   * Draws nothing while he is hidden.
   * @param {CanvasRenderingContext2D} ctx - canvas to draw on
   * @param {{x:number, y:number}} cam - camera (top-left of the view in world px)
   * @returns {void}
   */
  Boss.prototype.draw = function (ctx, cam) {
    if (!this.visible) return;
    this.mud.forEach((m) => m.draw(ctx, cam));

    const fx = this.fx - cam.x;
    const fy = this.fy - cam.y;
    const faceLeft = this.facing < 0;
    const blink = this.state === 'hurt' && Math.floor(this.time * 12) % 2 === 0;
    const shake = this.state === 'throw' ? Math.sin(this.time * 50) * 2 : 0;
    // tired: he sits lower and breathes heavily
    const sink = this.state === 'tired' ? 10 + Math.sin(this.time * 6) * 3 : 0;

    drawBag(ctx, fx + (faceLeft ? 34 : -34), fy - 60 + sink);
    drawMayor(ctx, fx + shake, fy + sink, faceLeft, blink ? 0.45 : 1);

    // rough head position in the picture (30 px below its top)
    const headX = fx;
    const headY = fy - DRAW_SIZE + 30;

    if (this.state === 'throw') {
      // a mud ball in his raised hand
      ctx.fillStyle = '#6d4520';
      ctx.beginPath();
      ctx.arc(fx + this.facing * 30, fy - BODY_H - 10, MUD_R, 0, Math.PI * 2);
      ctx.fill();
      Game.draw.text(ctx, '!', headX, headY - 20,
        { size: 24, align: 'center', baseline: 'middle', color: '#ff5a4f', outlineWidth: 3 });
    }
    if (this.state === 'dizzy') {
      for (let i = 0; i < 3; i++) {
        const a = this.time * 5 + (i * Math.PI * 2) / 3;
        Game.boss.drawStar(ctx, headX + Math.cos(a) * 30, headY - 6 + Math.sin(a) * 8, 9);
      }
    }
    if (this.state === 'tired') {
      // sweat drops and a big "УФ!"
      ctx.fillStyle = '#7fd3ff';
      for (let i = 0; i < 2; i++) {
        const k = (this.time * 1.5 + i / 2) % 1;
        ctx.fillRect(headX + (i ? 26 : -30), headY + 10 + k * 30, 5, 8);
      }
      Game.draw.text(ctx, Game.texts.humdingerTired, headX, headY - 24,
        { size: 16, align: 'center', baseline: 'middle', color: '#ffd23f', outlineWidth: 2 });
    }
    if (this.state === 'laugh') drawBubble(ctx, fx, headY - 20, Game.texts.humdingerBossLine);
    if (this.state === 'caught') {
      drawCaughtNet(ctx, fx, fy);
      drawBubble(ctx, fx, headY - 20, Game.texts.humdingerCaught);
    }
  };

  /**
   * Chase's big net over the caught mayor: a 110 x 130 px grid of light ropes
   * (14 px apart) with a blue rim, standing on his feet.
   * @param {CanvasRenderingContext2D} ctx - canvas to draw on
   * @param {number} fx - feet x (screen px)
   * @param {number} fy - feet y (screen px)
   * @returns {void}
   */
  function drawCaughtNet(ctx, fx, fy) {
    const w = 110, h = 130;
    const x = fx - w / 2;
    const y = fy - h;
    ctx.save();
    ctx.strokeStyle = '#f2e6c9';
    ctx.lineWidth = 2;
    for (let i = 0; i <= w; i += 14) {
      ctx.beginPath(); ctx.moveTo(x + i, y); ctx.lineTo(x + i, fy); ctx.stroke();
    }
    for (let j = 0; j <= h; j += 14) {
      ctx.beginPath(); ctx.moveTo(x, y + j); ctx.lineTo(x + w, y + j); ctx.stroke();
    }
    ctx.strokeStyle = '#2f6fd0';     // blue rim
    ctx.lineWidth = 4;
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
  }

  return { Runner, Boss };
})();
