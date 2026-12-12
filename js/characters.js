/*
  characters.js
  Data for the 5 playable heroes: name, image, card color, stats and ability.
  Stats go from 1 to 4 and are shown as bones on the selection screen.
  player.js turns speed/jump into real movement values (see config.js)
  and uses ability.type to run the right special ability.

  Public API:
    Game.characters - list of hero objects, in the order shown on the selection screen.
  The chosen hero is stored as Game.session.hero (set by js/screens/select.js) and read by
  player.js, hud.js, save.js (per-pup progress), help.js and the game screen.

  Hero object fields:
    id          - unique key (used in saved progress and to remember the last pup)
    name        - name shown on screen (Bulgarian, ALL CAPS); also used for {hero} in texts
    image       - picture name in js/assets.js
    female      - true for a girl pup (kept for wording; not read by the code at the moment)
    color       - main card color (border on the selection screen)
    colorLight  - light card color (card fill, ability names on the help page)
    stats       - { speed, jump, skill }, each 1..4 (bones on the selection screen);
                  speed and jump change the movement (RUN_SPEED_*, JUMP_SPEED_* in config.js),
                  skill is only shown
    ability     - the special ability (key X):
      type        - 'water' | 'net' | 'wreck' | 'glide' | 'call' (handled in player.js)
      cooldown    - seconds before the ability can be used again
      name        - ability name shown in the HUD, on the selection screen and on the help page
      description - one sentence shown on the selection screen
*/

Game.characters = [
  // Marshall: water jet (cools lava, puts out fire jets, makes Humdinger dizzy)
  {
    id: 'marshall',
    name: 'МАРШАЛ',
    image: 'marshall',
    female: false,
    color: '#d8402f',        // card color (red)
    colorLight: '#f6c3b9',
    stats: { speed: 3, jump: 3, skill: 3 },
    ability: {
      type: 'water',   // handled in player.js
      cooldown: 0.6,   // seconds between uses
      name: 'ВОДНА СТРУЯ',
      description: 'Охлажда лавата и я превръща в камък за малко. Гаси огън.'
    }
  },
  // Chase: the fastest pup; throws a net (slows bosses, catches far eggs)
  {
    id: 'chase',
    name: 'ЧЕЙС',
    image: 'chase',
    female: false,
    color: '#2f6fd0',        // blue
    colorLight: '#bcd4f6',
    stats: { speed: 4, jump: 3, skill: 3 },
    ability: {
      type: 'net',
      cooldown: 0.8,
      name: 'МРЕЖА',
      description: 'Хвърля мрежа, която забавя босовете и хваща далечни яйца.'
    }
  },
  // Rubble: the lowest jumper; the wrecking ball breaks cracked rocks
  {
    id: 'rubble',
    name: 'РЪБЪЛ',
    image: 'rubble',
    female: false,
    color: '#e0a400',        // yellow
    colorLight: '#f8e7a6',
    stats: { speed: 2, jump: 2, skill: 4 },
    ability: {
      type: 'wreck',   // hold X to charge, release to roll as a wrecking ball
      cooldown: 0.5,
      name: 'ТОПКА-ЧУК',
      description: 'Задръж X, пусни и се търкаляй като топка-чук: чупи скали и удря силно.'
    }
  },
  // Skye: the best jumper; double jump and glide over lava
  {
    id: 'skye',
    name: 'СКАЙ',
    image: 'skye',
    female: true,
    color: '#e06aa8',        // pink
    colorLight: '#f8cde3',
    stats: { speed: 3, jump: 4, skill: 3 },
    ability: {
      type: 'glide',   // hold X (or jump) while falling to glide
      cooldown: 0,
      name: 'ПОЛЕТ',
      description: 'Двоен скок и бавно плъзгане във въздуха над лавата.'
    }
  },
  // Rex: the dino call breaks cracked rocks and stuns bosses
  {
    id: 'rex',
    name: 'РЕКС',
    image: 'rex',
    female: false,
    color: '#3f9e4a',        // green (his dino-rescue suit)
    colorLight: '#c4e8c2',
    stats: { speed: 3, jump: 2, skill: 4 },
    ability: {
      type: 'call',
      cooldown: 1.5,
      name: 'ДИНО ЗОВ',
      description: 'Вика динозаврите на помощ: чупи напукани скали и зашеметява босовете.'
    }
  }
];
