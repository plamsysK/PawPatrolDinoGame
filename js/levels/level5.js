/*
  levels/level5.js
  Level 5 – „Долината“ (the valley at sunset). The final level.
  See js/tiles.js for the map characters.

  Mission: chase Mayor Humdinger, gather all 10 eggs, then catch him.
    1. The chase: Humdinger (H) runs away with a bag of stolen eggs.
       He waits at every stop in chase.stops until the hero comes close, laughs and runs on.
       On each of the first chase.drops runs, an egg falls out of his bag right after he starts
       running, close to the pup (they count as level eggs).
    2. The eggs open the gate (D). Behind it is the arena (see js/entities/humdinger.js):
       Humdinger (Z) hops between the platforms in arena.perches and throws mud balls.
       Jump on him when he is tired (sitting on the ground) or dizzy (Chase's net,
       Marshall's water, Rex's dino call). Rubble's wrecking ball catches him any time.
       5 catches and he gives up.
    3. The ending: mama Spinosaurus comes for her eggs, then the win screen.
  Glachka (G) gives hints. The triceratops (T) is the checkpoint. Timi (F) watches the fight.
  Every egg can be reached by every pup (the weakest jump is about 2.5 blocks).

  Definition fields used here (read by js/screens/game.js and js/tiles.js):
    number   - level number shown in the HUD and on the mission screen
    name     - title shown on the level cards and the mission screen
    theme    - background and ground look ('sunset')
    boss     - which boss lives in the arena: 'humdinger' (js/entities/humdinger.js)
    final    - true: the last level; the win screen comes after it (there is no next)
    bossIcon - icon used in the HUD bar of the boss (here the catch bar shows badges)
    endTime  - seconds of the ending after the boss is caught (default BOSS_END_TIME)
    arena    - the boss arena: columns, floor row, platforms and ground spots (see below)
    chase    - Humdinger's run before the fight: stops and egg drops (see below)
    movers   - moving platforms (see below and js/entities/hazards.js)
    mission  - text on the mission screen before the level
    radio    - Ryder's radio message when the level starts
    texts    - texts that replace the shared ones in Game.texts for this level only
    hints    - Glachka's hints, one entry per G on the map, left to right;
               an entry is one text or a list of texts (bubbles shown one after the other)
    map      - the level, one text row per line of blocks (48 px each, top row first)
  There is no babyName here, so {baby} in shared texts falls back to „бебето“.

  Map legend (short; the full list is in js/tiles.js):
    . air   # ground   S stone   X thorn bush   L lava   J fire jet   D boss gate
    P/Y/B paw blocks (coin/egg/badge)   @ hero start   e egg   o coin   T checkpoint
    G Glachka   H Humdinger at the start of the chase   Z Humdinger in the arena   F Timi
*/

// Every level file adds itself to the shared Game.levels table.
Game.levels = Game.levels || {};

/** Level 5 definition (key 'level5'), the final level. */
Game.levels.level5 = {
  number: 5,
  name: 'ДОЛИНАТА',
  theme: 'sunset',
  boss: 'humdinger',
  final: true,               // the last level: the win screen comes after it
  bossIcon: 'badge',         // icons of the catch bar in the HUD
  endTime: 8,                // seconds of the ending (mama Spinosaurus gets her eggs)
  // free columns of the arena (between the gate and the low wall)
  // from/to   = first and last free column (the fight starts 1.5 blocks after from;
  //             the camera then stays fixed and mama Spinosaurus walks in near to)
  // groundRow = map row whose top is the arena floor
  // perches   = platforms he hops between; ground = columns where he sits down to rest
  arena: {
    from: 85,
    to: 100,
    groundRow: 10,                                            // Humdinger sits here when he is tired
    // the 2 small platforms he hops between (col x.5 = the middle of a 2-block platform); he starts on the right one
    perches: [{ col: 95.5, row: 7 }, { col: 89.5, row: 7 }],
    ground: [91, 94]                                          // ground spots (between the platforms)
  },
  // the chase: where Humdinger waits (map columns) and how many eggs fall out of his bag
  chase: {
    stops: [30, 44, 57, 76, 88],   // the last stop is inside the arena: there he becomes the boss
    drops: 4                       // eggs land at columns 14, 32, 46 and 59 (2 blocks after a stop)
  },
  // Moving platforms: col/row = start block, w = width in blocks,
  // dx = travel in blocks (there and back), speed = pixels per second.
  movers: [
    { col: 49, row: 10, w: 2, dx: 4, speed: 90 }   // over the big gap
  ],
  mission: '{hero}, Кмета Хъмдингър бяга с торба яйца на мама Спинозавър! ' +
           'Гони го, събери всички {eggs} яйца и го хвани!',
  radio: 'Гони Хъмдингър! Докато бяга, той изпуска яйца!',
  // texts that replace the Spinosaurus texts of level 4 (see Game.texts)
  texts: {
    bossName: 'ХЪМДИНГЪР',
    gateOpen: 'Всички яйца са събрани! Портата е отворена - хвани Хъмдингър!',
    bossStart: 'Хъмдингър хвърля кал! Когато се умори или замае, скочи върху него!',
    bossCalm: 'Браво, кученца! Хъмдингър е хванат. Яйцата се връщат при мама Спинозавър!',
    calmPlus: 'ХВАНИ ГО!',
    completeBoss: 'ХВАНАТ ХЪМДИНГЪР'
  },
  // One entry per Glachka (2 G on the map), left to right; each one has several bubbles.
  hints: [
    // the first Glachka, at the start: the chase
    [
      'Хъмдингър бяга с торба яйца. Гони го!',
      'Всеки път, когато бяга, изпуска по едно яйце!'
    ],
    // the second Glachka, just before the gate: the fight
    [
      'Хъмдингър хвърля кал. Тя пада през платформите - тичай!',
      'Когато се умори и седне долу, скочи върху него!',
      'Мрежата, водата и дино зовът го замайват!'
    ]
  ],
  // 12 rows x 106 columns. The two bottom rows are the ground; gaps in them are pits.
  // On the right: the tall S wall with the gate D in it (column 84), the arena
  // (columns 85-100) with its two platforms, the low wall, Timi (F) and the end wall.
  map: [
    '....................................................................................S....................S',
    '....................................................................................S....................S',
    '....................................................................................S....................S',
    '....................................................................................S....................S',
    '....................................................................................S....................S',
    '....................................................................................S....................S',
    '.........PYP................B..............e........................................S..........Z.........S',
    '..............ooo.........................SSS..............................ooo......D....SS....SS........S',
    '..................................................oooo..............................D................S...S',
    '...@..G.....H....X.e...........e........S.................T.e.XX.............e.G....D..S..........S..S.F.S',
    '########################LL#########J#############......###########LL###J##################################',
    '########################LL#######################......###########LL######################################'
  ]
};
