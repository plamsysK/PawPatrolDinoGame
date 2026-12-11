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
*/

Game.levels = Game.levels || {};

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
