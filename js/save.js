/*
  save.js
  Remembers progress while the game is open:
    - which levels are unlocked - separately for every pup,
    - the best score (record) of every level - separately for every pup,
    - the last chosen hero.
  Every pup starts from the training: finishing a level with Chase unlocks the next
  level only for Chase. The pup is the one of the current game (Game.session.hero).

  Progress is NOT kept forever. It is cleaned up when:
    - the browser tab (or the browser) is closed: it lives in sessionStorage,
      which the browser deletes when the tab closes (also when the cache is cleared);
    - the game is updated: every save carries the game version (Game.config.VERSION),
      and a save from another version is thrown away.
  A page refresh (F5) keeps the progress, because the tab stays open.

  Saved object: { version: '4', hero: 'marshall',
                  pups: { marshall: { unlocked: 2, best: { level1: 2720 } }, chase: { ... } } }
  If storage is blocked (private mode), the game still works, it just forgets.

  Public API (Game.save):
    ORDER                    - the real level ids in play order
    unlockedCount()          - how many levels the current pup has unlocked (1..5)
    isUnlocked(levelId)      - can the current pup play this level?
    unlock(levelId)          - opens a level (game screen, when the level before is done)
    best(levelId)            - the current pup's record of a level (level select cards)
    setBest(levelId, score)  - saves a record; true if it was a new one (complete panel)
    lastHero() / setLastHero(id) - the pup chosen last time (hero select screen)
  Used by js/screens/game.js, levels.js, select.js and main.js (Game.backFromLevel).
  "unlocked: 1" means only level 1 is open; the training is always played first.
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

  /** Id of the pup playing now (the progress belongs to this pup). */
  function currentPup() {
    return (Game.session && Game.session.hero && Game.session.hero.id) || 'none';
  }

  /** The progress of the current pup inside the saved object (created if missing). */
  function pupData(data) {
    data.pups = data.pups || {};
    const id = currentPup();
    data.pups[id] = data.pups[id] || {};
    return data.pups[id];
  }

  return {
    // Level ids in play order (also used by the level select screen).
    ORDER,

    /** Number of levels the current pup has unlocked (at least 1). */
    unlockedCount() {
      return Math.max(1, pupData(load()).unlocked || 1);
    },

    /** True if the current pup can play the level (e.g. 'level2'). */
    isUnlocked(levelId) {
      return ORDER.indexOf(levelId) < this.unlockedCount();
    },

    /** Unlocks the level (and all levels before it) for the current pup. */
    unlock(levelId) {
      const n = ORDER.indexOf(levelId) + 1;
      const data = load();
      const pup = pupData(data);
      if (n > (pup.unlocked || 1)) {
        pup.unlocked = n;
        store(data);
      }
    },

    /** The current pup's best score of a level (0 if never finished). */
    best(levelId) {
      return (pupData(load()).best || {})[levelId] || 0;
    },

    /** Saves the current pup's score if it is a new record. Returns true when it was a record. */
    setBest(levelId, score) {
      const data = load();
      const pup = pupData(data);
      pup.best = pup.best || {};
      if (score <= (pup.best[levelId] || 0)) return false;
      pup.best[levelId] = score;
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
