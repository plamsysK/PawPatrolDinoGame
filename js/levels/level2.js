/*
  levels/level2.js
  Level 2 – „Джунглата“ (the jungle).
  See js/tiles.js for the map characters and js/entities/hazards.js for movers.

  Mission: gather all 15 eggs and bring the lost baby compsognathus to Timi.
  New here:
    - thorn bushes (X): jump over them,
    - moving platforms: two slide over pits, one lifts you up a cliff,
    - Mayor Humdinger (H) is seen with a big stolen egg (short scene
      when the hero reaches column sceneCol), then he runs away.
  Glachka (G) gives 3 hints. The triceratops (T) is the checkpoint.
  Every egg can be reached by every pup (tested with Rubble, the lowest jumper).

  Definition fields used here (read by js/screens/game.js and js/tiles.js):
    number    - level number shown in the HUD and on the mission screen
    name      - title shown on the level cards and the mission screen
    theme     - background and ground look ('jungle')
    babyImage - picture name in js/assets.js for the lost baby (default 'babyTrex')
    babyName  - Bulgarian name of the lost baby, used for {baby} in the texts
    next      - key in Game.levels of the level that is unlocked and played next
    mission   - text on the mission screen before the level
    radio     - Ryder's radio message when the level starts
    hints     - Glachka's hints, one entry per G on the map, left to right
                (an entry can also be a list of texts, shown one after the other)
    sceneCol  - map column where Humdinger's short scene starts (the H on the map)
    movers    - moving platforms (see below and js/entities/hazards.js)
    map       - the level, one text row per line of blocks (48 px each, top row first)

  Map legend (short; the full list is in js/tiles.js):
    . air   # ground   S stone   X thorn bush   P/Y/B paw blocks (coin/egg/badge)
    @ hero start   o coin   e egg   T checkpoint   G Glachka   H Humdinger (scene)
    b baby dino   F Timi (finish)
*/

// Every level file adds itself to the shared Game.levels table.
Game.levels = Game.levels || {};

/** Level 2 definition (key 'level2'). */
Game.levels.level2 = {
  number: 2,
  name: 'ДЖУНГЛАТА',
  theme: 'jungle',
  babyImage: 'babyCompy',   // the lost baby here is a little compsognathus
  babyName: 'бебето компсогнатус',  // used for {baby} in the texts
  next: 'level3',
  mission: '{hero}, Кмета Хъмдингър е в джунглата и краде яйца! ' +
           'Събери всички {eggs} яйца преди него и заведи {baby} при Тими.',
  radio: 'Събери {eggs} яйца и намери {baby}! Пази се от бодливите храсти!',
  // One hint per Glachka (3 G on the map), left to right.
  hints: [
    'Пази се от бодливите храсти! Прескачай ги.',
    'Скочи на дървената платформа - тя ще те превози!',
    'Изчакай платформата в дупката - тя ще те качи горе!'
  ],
  sceneCol: 61,   // Humdinger's scene starts here
  // Moving platforms: col/row = start block (top-left), w = width in blocks,
  // dx/dy = travel in blocks (there and back), speed = pixels per second.
  movers: [
    { col: 42, row: 10, w: 2, dx: 4, dy: 0, speed: 80 },    // over pit 1
    { col: 86, row: 10, w: 2, dx: 0, dy: -4, speed: 70 },   // lift up the cliff
    { col: 106, row: 10, w: 2, dx: 4, dy: 0, speed: 110 }   // over pit 2 (faster)
  ],
  // 12 rows x 170 columns. The two bottom rows are the ground; gaps in them are pits.
  // The tall # block in the middle is the cliff (use the lift platform to get up).
  map: [
    '..........................................................................................................................................................................',
    '..........................................................................................................................................................................',
    '..........................................................................................................................................................................',
    '..........................................................................................................................................................................',
    '..................................................................e.......................................................................................................',
    '...............................................................SSSSS......................ooo..e.X..e.....................................................................',
    '.......................PYP.B........e...................................................#############.................PYP..............e..................................',
    '..........ooo.....................SSSS......................SS..........................#############................................SSSS.....................ooo.........',
    '...........................................oooo.........................................#############......oooo...........................................................',
    '...@...G....e...X...e........XX.S......G..........e.......S..........H.XX..e....T..G....#############.............e.........X.e.X..S..............b...e..X..e.......F.....',
    '##########################################......######################################..##################......############################..############################',
    '##########################################......##########################################################......############################..############################'
  ]
};
