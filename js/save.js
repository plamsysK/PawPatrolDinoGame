/*
  save.js
  Remembers progress while the game is open:
    - which levels are unlocked,
    - the best score (record) of every level,
    - the last chosen hero.

  Progress is NOT kept forever. It is cleaned up when:
    - the browser tab (or the browser) is closed: it lives in sessionStorage,
      which the browser deletes when the tab closes (also when the cache is cleared);
    - the game is updated: every save carries the game version (Game.config.VERSION),
      and a save from another version is thrown away.
  A page refresh (F5) keeps the progress, because the tab stays open.

  Saved object: { version: '4', hero: 'marshall', unlocked: 2, best: { level1: 2720 } }
  If storage is blocked (private mode), the game still works, it just forgets.
*/

Game.save = (function () {
  /** All real levels in order. Levels that are not made yet are simply missing in Game.levels. */
  const ORDER = ['level1', 'level2', 'level3', 'level4', 'level5'];

  // Older versions of the game kept progress forever in localStorage: remove it once.
  try {
    localStorage.removeItem(Game.config.STORAGE_KEY);
  } catch (e) {
    // storage blocked: nothing to remove
  }

  /** Reads the saved object (or an empty one if it is missing or from another game version). */
  function load() {
    try {
      const data = JSON.parse(sessionStorage.getItem(Game.config.STORAGE_KEY) || '{}');
      return data.version === Game.config.VERSION ? data : {};
    } catch (e) {
      return {};
    }
  }

  /** Writes the saved object (always with the current game version). */
  function store(data) {
    try {
      data.version = Game.config.VERSION;
      sessionStorage.setItem(Game.config.STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      // storage blocked: ignore
    }
  }

  return {
    ORDER,

    /** Number of unlocked levels (at least 1). */
    unlockedCount() {
      return Math.max(1, load().unlocked || 1);
    },

    /** True if the level (e.g. 'level2') can be played. */
    isUnlocked(levelId) {
      return ORDER.indexOf(levelId) < this.unlockedCount();
    },

    /** Unlocks the level (and all levels before it). */
    unlock(levelId) {
      const n = ORDER.indexOf(levelId) + 1;
      const data = load();
      if (n > (data.unlocked || 1)) {
        data.unlocked = n;
        store(data);
      }
    },

    /** Best score of a level (0 if never finished). */
    best(levelId) {
      return (load().best || {})[levelId] || 0;
    },

    /** Saves a score if it is a new record. Returns true when it was a record. */
    setBest(levelId, score) {
      const data = load();
      data.best = data.best || {};
      if (score <= (data.best[levelId] || 0)) return false;
      data.best[levelId] = score;
      store(data);
      return true;
    },

    /** Id of the last chosen hero (or null). */
    lastHero() {
      return load().hero || null;
    },

    /** Remembers the chosen hero. */
    setLastHero(heroId) {
      const data = load();
      data.hero = heroId;
      store(data);
    }
  };
})();
