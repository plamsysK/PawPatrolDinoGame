/*
  levels/level1.js
  Level 1 – „Плажът“ (the beach). An easy start that teaches the game.
  See js/tiles.js for the meaning of every map character.

  Mission: gather all 10 lost eggs and bring the lost baby T. rex to Timi.
    - 5 eggs lie on the sand, 2 on stone platforms,
      3 are hidden in paw blocks (Y) – jump and hit them from below.
    - The badge is in the paw block B (it saves you from one hit).
    - Sea water gaps (W) must be jumped over.
    - The triceratops (T) in the middle saves your place.
    - Glachka (G) at the start gives 2 hints, one bubble after the other.
    - The baby T. rex (b) waits on a platform near the end.
    - Floating platforms are 2 blocks above the sand, so pups can walk
      underneath; a small stone step before each one lets every pup climb up.
  Every egg can be reached by every pup (no ability needed).
  The cracked rock (C) is just an obstacle: jump over it or smash it.

  Texts: {hero} is replaced by the hero's name, {eggs} by the number of eggs,
  {baby} by babyName (the lost baby of this level).

  Definition fields used here (read by js/screens/game.js and js/tiles.js):
    number   - level number shown in the HUD and on the mission screen
    name     - title shown on the level cards and the mission screen
    theme    - background and ground look ('beach' = sand on top, sea in the back)
    babyName - Bulgarian name of the lost baby, used for {baby} in the texts
               (no babyImage here, so the default baby T. rex picture is used)
    next     - key in Game.levels of the level that is unlocked and played next
    mission  - text on the mission screen before the level
    radio    - Ryder's radio message when the level starts
    hints    - Glachka's hints, one entry per G on the map, left to right;
               an entry is one text or a list of texts (bubbles shown one after the other)
    map      - the level, one text row per line of blocks (48 px each, top row first)

  Map legend (short; the full list is in js/tiles.js):
    . air   # sand   S stone   C cracked rock   W sea water   P/Y/B paw blocks (coin/egg/badge)
    @ hero start   o coin   e egg   T checkpoint   G Glachka   b baby dino   F Timi (finish)
*/

// Every level file adds itself to the shared Game.levels table.
Game.levels = Game.levels || {};

/** Level 1 definition (key 'level1'). */
Game.levels.level1 = {
  number: 1,
  name: 'ПЛАЖЪТ',
  theme: 'beach',
  babyName: 'бебето T-рекс',  // used for {baby} in the texts
  next: 'level2',
  mission: '{hero}, бурята разпиля динозавърските яйца по плажа! ' +
           'Събери всички {eggs} яйца и намери {baby}. Заведи го при Тими!',
  radio: 'Събери {eggs} яйца и намери {baby}!',
  hints: [
    [  // one Glachka, two bubbles
      'Удари лапичките отдолу - в някои има яйца!',
      'Морската вода е опасна. Прескочи я!'
    ]
  ],
  // 12 rows x 156 columns. The two bottom rows are the sand; W gaps in them are the sea.
  map: [
    '............................................................................................................................................................',
    '............................................................................................................................................................',
    '............................................................................................................................................................',
    '............................................................................................................................................................',
    '...................................................................................e........................................................................',
    '..................................................................................SSS.......................................................................',
    '........................PYP....e....B.................PYP.................................................PYP......b........................ooo.............',
    '..................ooo.........SSSS......ooo...................ooo.............SSS...............oooo..............SSSS..ooo.................................',
    '......ooo.....................................................................................................................ooo...........................',
    '...@.G....e.................S..................e......................T....eS...........C........S......e.......S.................e...................F.....',
    '##################WWW###################WWW###################WWW###############################WWWW####################WWW#################################',
    '##################WWW###################WWW###################WWW###############################WWWW####################WWW#################################'
  ]
};
