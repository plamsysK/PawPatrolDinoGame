/*
  assets.js
  Loads all images before the game starts.
  Image links get the game version (?v=N, see index.html) so browsers load new pictures.
  If an image is missing or fails to load, the game keeps working:
  drawImage() draws a simple colored placeholder instead.

  Public API (Game.assets):
    loadAll()                              loads every image in MANIFEST, returns a Promise
    progress                               share loaded so far (0..1)
    get(name)                              the loaded HTMLImageElement or null
    drawImage(ctx, name, x, y, w, h, flip) draws an image (or a placeholder box)

  How it is used:
    js/main.js calls loadAll() at start-up and shows "progress" as a loading bar.
    Screens, the HUD, player.js and the entities draw pictures by name with
    drawImage(). Names come from MANIFEST below (e.g. hero.image in characters.js).

  Config constants read: VERSION (cache-busting), FONT_FAMILY (placeholder letter).
*/

Game.assets = (function () {
  // Game version (see config.js). It is added to every image link,
  // so a new release never shows old cached pictures.
  const VERSION = Game.config.VERSION === 'dev' ? '' : Game.config.VERSION;

  // Name -> file path. Add new images here.
  const MANIFEST = {
    // Playable heroes
    marshall: 'images/characters/marshall.png',
    chase: 'images/characters/chase.png',
    rubble: 'images/characters/rubble.png',
    skye: 'images/characters/skye.png',
    rex: 'images/characters/rex.png',

    // Helpers
    ryder: 'images/helpers/ryder.png',
    timi: 'images/helpers/timi.png',
    glachka: 'images/helpers/glachka.png',
    babyTrex: 'images/helpers/baby-trex.png',
    babyCompy: 'images/helpers/baby-compy.png',   // level 2: baby compsognathus
    babyStego: 'images/helpers/baby-stego.png',   // level 3: baby stegosaurus
    triceratops: 'images/helpers/triceratops.png',
    humdinger: 'images/enemies/humdinger.png',
    spinosaurus: 'images/enemies/spinosaurus.png',

    // Backgrounds
    menu: 'images/backgrounds/menu.jpg'
  };

  const images = {};   // loaded images by name (null if missing)

  /**
   * Loads one image. Always resolves: a failed image is stored as null.
   * @param {string} name  key in MANIFEST
   * @param {string} src   file path relative to index.html
   * @returns {Promise<void>} resolves when the image loaded or failed
   * Side effects: writes images[name]; logs a warning if the file is missing.
   */
  function loadOne(name, src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => { images[name] = img; resolve(); };
      img.onerror = () => {
        console.warn('Missing image:', src);
        images[name] = null;
        resolve();
      };
      img.src = VERSION ? src + '?v=' + VERSION : src;
    });
  }

  /**
   * Draws a simple grey box with the first letter, used when an image is missing.
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} name  image name (its first letter is shown)
   * @param {number} x, y, w, h  box in screen pixels
   * Canvas state is saved and restored. Returns nothing.
   */
  function drawPlaceholder(ctx, name, x, y, w, h) {
    ctx.save();
    ctx.fillStyle = '#8a8a8a';
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 2;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#fff';
    ctx.font = Math.floor(Math.min(w, h) / 3) + 'px ' + Game.config.FONT_FAMILY;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name.charAt(0).toUpperCase(), x + w / 2, y + h / 2);
    ctx.restore();
  }

  return {
    /** Share of images loaded so far (0..1), for the loading screen. */
    progress: 0,

    /**
     * Loads every image in the manifest at the same time.
     * Updates this.progress after each image.
     * @returns {Promise} resolves when all images are done (never rejects)
     */
    loadAll() {
      const names = Object.keys(MANIFEST);
      let done = 0;
      return Promise.all(names.map((name) =>
        loadOne(name, MANIFEST[name]).then(() => {
          done += 1;
          this.progress = done / names.length;
        })
      ));
    },

    /**
     * Returns the loaded image or null (missing, failed or not loaded yet).
     * @param {string} name  key in MANIFEST
     * @returns {HTMLImageElement|null}
     */
    get(name) {
      return images[name] || null;
    },

    /**
     * Draws an image by name. Uses a placeholder if the image is missing.
     * flip = true mirrors the image horizontally (to face left).
     * @param {CanvasRenderingContext2D} ctx
     * @param {string} name   key in MANIFEST
     * @param {number} x, y   top-left corner (pixels in the current transform)
     * @param {number} w, h   drawn size
     * @param {boolean} flip  mirror left-right inside the same box
     * Returns nothing.
     */
    drawImage(ctx, name, x, y, w, h, flip) {
      const img = images[name];
      if (!img) {
        drawPlaceholder(ctx, name, x, y, w, h);
        return;
      }
      if (flip) {
        // Move to the right edge and scale X by -1: the image is drawn
        // from right to left and fills the same box (x..x+w).
        ctx.save();
        ctx.translate(x + w, y);
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, 0, w, h);
        ctx.restore();
      } else {
        ctx.drawImage(img, x, y, w, h);
      }
    }
  };
})();
