/*
  texts.js
  All Bulgarian texts of the game in one place.
  To change any wording, edit it here only.

  Public API:
    Game.texts.<key> - a string, or a list (chaseLines, helpKeys, helpMission).
  Used by every screen, the HUD and the game screen, e.g. Game.texts.selectTitle.
  Level files read Game.texts too (e.g. trainingName), so this file loads before them.

  Placeholders (replaced by the game screen, js/screens/game.js, function fillText):
    {hero}  - the chosen pup's name (Game.session.hero.name)
    {eggs}  - the number of eggs in the level
    {baby}  - the level's babyName (default „бебето“)
  Texts that end with ": " (e.g. timiNeedEggs, gateClosed) get a number added after them.

  Level overrides: a level can replace any text here for itself with its "texts" field
  (level 5 replaces the Spinosaurus texts with Humdinger texts; see levelText in game.js).

  Style: short sentences for children; ALL CAPS for titles, labels and big messages,
  normal case for sentences in speech bubbles and radio messages.
*/

Game.texts = {
  // Name of the game (the same as the <title> in index.html) and the loading screen text (js/main.js)
  gameTitle: 'Пес Патрул: Дино филмът – Играта',
  loading: 'ЗАРЕЖДАНЕ...',

  // Hero selection screen (js/screens/select.js): title, pup card labels, Ryder's bubble,
  // key hint line at the bottom. ryderName and back are also used on other screens.
  selectTitle: 'ИЗБЕРИ СВОЯ ГЕРОЙ!',
  selected: 'ИЗБРАН',
  statSpeed: 'БЪРЗИНА',
  statJump: 'СКОК',
  statSkill: 'УМЕНИЕ',
  abilityLabel: 'СПЕЦИАЛНО УМЕНИЕ (X):',
  ryderName: 'РАЙДЪР:',
  ryderSelect: 'Избери кученце и тръгвай на мисия!',
  selectHint: '< > ИЗБОР   ENTER ПОТВЪРДИ   ESC НАЗАД',
  back: '< НАЗАД',

  // Mission screen (Ryder gives the mission), js/screens/mission.js.
  // missionLevel is followed by " N: <level name>"; the mission text itself is in the level file.
  missionTitle: 'НОВА МИСИЯ!',
  missionLevel: 'НИВО',
  missionMotto: 'Нито една мисия не е твърде голяма, нито едно кученце не е твърде малко!',
  missionStart: 'ENTER - ТРЪГВАМЕ!',

  // HUD, the bar at the top during play (js/hud.js). trainingName is also the training
  // level's name, trainingEnd is written on the end sign, trainingDone is shown when it is reached.
  // gameHint is the key line at the bottom (hidden on touch devices).
  hudLevel: 'НИВО',
  hudTime: 'ВРЕМЕ',
  trainingName: 'ТРЕНИРОВКА',
  trainingEnd: 'КРАЙ',
  trainingDone: 'БРАВО! ТРЕНИРОВКАТА Е ГОТОВА!',
  gameHint: '< > ХОДИ   SPACE СКОК   X УМЕНИЕ   P / ESC ПАУЗА',

  // Messages during play: big messages in the middle of the screen and radio messages
  // (js/screens/game.js). timiNeedEggs gets the number of missing eggs added after it.
  ouch: 'ОХ! ОПИТАЙ ПАК!',
  timeUp: 'ВРЕМЕТО СВЪРШИ!',
  badgeSaved: 'ЗНАЧКАТА ТЕ СПАСИ!',
  badgeGot: 'ЗНАЧКА! ПАЗИ ТЕ ОТ 1 УДАР',
  extraLife: '+1 ЖИВОТ!',
  checkpoint: 'ТРИЦЕРАТОПСЪТ ЗАПАЗИ МЯСТОТО ТИ!',
  babyFound: 'Браво! Намери {baby}. Заведи го при Тими!',  // {baby} = babyName of the level
  allEggs: 'Всички яйца са събрани! Към Тими!',
  timiNeedBaby: 'ТИМИ: Доведи {baby}!',
  timiNeedEggs: 'ТИМИ: Още яйца: ',

  // Level complete panel (js/screens/game.js): the score lines and the button hint.
  // comingSoon is shown when no next level exists yet (and the level is not the final one).
  completeTitle: 'МИСИЯТА Е ИЗПЪЛНЕНА!',
  completeEggs: 'ЯЙЦА',
  completeCoins: 'МОНЕТИ',
  completeBaby: 'СПАСЕНО БЕБЕ',
  completeTime: 'БОНУС ВРЕМЕ',
  completeTotal: 'ТОЧКИ',
  completeNext: 'ENTER - НАПРЕД',
  comingSoon: 'СЛЕДВАЩОТО НИВО ИДВА СКОРО!',

  // Game over panel (js/screens/game.js), shown when the last life is lost.
  gameOverTitle: 'КРАЙ НА ИГРАТА',
  gameOverText: 'Не се отказвай! Кученцата винаги опитват пак.',
  gameOverHint: 'ENTER - ОПИТАЙ ПАК   ESC - НАЗАД',

  // Helpers and Humdinger (Phase 4): Glachka's bubble label, Humdinger's line and Ryder's
  // radio in the level 2 scene, and the "new record" line on the level complete panel.
  glachkaName: 'ГЛЪЧКА:',
  humdingerLine: 'Ха-ха! Тези яйца ще са мои! Хъмдингър винаги печели!',
  humdingerRadio: 'Хъмдингър краде яйца! Събери ги преди него!',
  newRecord: 'НОВ РЕКОРД!',

  // Level select (Phase 4), js/screens/levels.js: title, card labels and the key hint line.
  levelsTitle: 'ИЗБЕРИ НИВО',
  levelsBest: 'РЕКОРД',
  levelsLocked: 'ЗАКЛЮЧЕНО',
  levelsSoon: 'СКОРО',
  levelsHint: '< > ИЗБОР   ENTER ИГРАЙ   ESC НАЗАД',
  levelsAllDone: 'БРАВО! ОЩЕ НИВА ИДВАТ СКОРО!',

  // Volcano and the Spinosaurus (Phase 5): boss bar name, gate and fight messages.
  // These keys can be replaced by a level's "texts" field (level 5 does it).
  // gateClosed gets the number of missing eggs added after it.
  timiName: 'ТИМИ:',
  bossName: 'СПИНОЗАВЪР',
  completeBoss: 'СПОКОЕН СПИНОЗАВЪР',
  gateOpen: 'Браво! Имаш всички яйца. Портата към Спинозавъра е отворена!',
  gateClosed: 'ТИМИ: Портата е затворена. Още яйца: ',
  bossStart: 'Внимавай, тя е много ядосана! Когато се замае, скочи на гърба ѝ!',
  bossCalm: 'Тя не е лоша! Хъмдингър ѝ открадна яйцата - затова беше ядосана. Да го хванем!',
  calmPlus: 'СПОКОЙНО!',

  // Level 5 and Humdinger (Phase 6). Level 5 replaces some texts above with its own (see level5.js "texts").
  // chaseLines: what Humdinger shouts when he laughs at a chase stop, one after the other
  // (js/entities/humdinger.js). The other lines are short bubbles during the fight.
  chaseLines: [
    'Ха-ха! Не можеш да ме хванеш!',
    'Хвани ме, ако можеш!',
    'Тези яйца са мои! Хъмдингър винаги печели!',
    'Чао-чао, кученце!',
    'Хайде в моята арена!'
  ],
  humdingerOops: 'ОПА!',
  humdingerBossLine: 'Ха-ха! Пази се от калта ми!',
  humdingerTired: 'УФ!',
  humdingerCaught: 'Добре, добре! Ще върна яйцата!',

  // Win screen (after level 5), js/screens/win.js. winScore is followed by the total score.
  winTitle: 'БРАВО, КУЧЕНЦА!',
  winText: 'Хъмдингър е хванат и всички яйца са при мама Спинозавър. Дино островът е спасен!',
  winScore: 'ТОЧКИ:',
  winHint: 'ENTER - КЪМ МЕНЮТО   ESC - НИВАТА',

  // Pause menu (Phase 7), drawn by js/screens/game.js: title, the three buttons and the key hint.
  pauseTitle: 'ПАУЗА',
  pauseResume: 'ПРОДЪЛЖИ',
  pauseHelp: 'КАК СЕ ИГРАЕ',
  pauseExit: 'ИЗХОД',
  pauseHint: '^ v ИЗБОР   ENTER ОК   P / ESC ПРОДЪЛЖИ',

  // "How to play" page (Phase 7), see js/screens/help.js.
  // menuHelp is the button on the main menu. helpKeys = rows of [keys, what they do];
  // helpMission = one line per list item. The pups' abilities come from js/characters.js.
  menuHelp: 'H - КАК СЕ ИГРАЕ',
  helpTitle: 'КАК СЕ ИГРАЕ',
  helpControls: 'УПРАВЛЕНИЕ',
  helpKeys: [
    ['< > / A D', 'ходи'],
    ['SPACE / W', 'скок (задръж = по-висок)'],
    ['X / K', 'специално умение'],
    ['P / ESC', 'пауза (в паузата: изход)'],
    ['ESC', 'назад в менютата'],
    ['ENTER', 'избор в менютата']
  ],
  helpMissionTitle: 'МИСИЯТА',
  helpMission: [
    'Събери всички изгубени яйца.',
    'Намери бебетата динозаври и ги заведи при Тими.',
    'Удари лапите-блокчета отдолу: монета, яйце или значка.',
    'Трицератопсът пази мястото ти. 100 монети = +1 живот.'
  ],
  helpDangersTitle: 'ОПАСНОСТИ',
  helpDangers: 'Лава, огън, бодливи храсти, падащи камъни, морска вода и кал. ' +
               'Значката те пази от един удар. Глъчка дава съвети - иди при нея!',
  helpPupsTitle: 'КУЧЕНЦАТА И ТЕХНИТЕ УМЕНИЯ',
  helpBack: 'ESC / ENTER - НАЗАД',

  // Phones and tablets (js/touch.js, js/main.js): shown while a phone is held upright.
  rotatePhone: 'ЗАВЪРТИ ТЕЛЕФОНА'
};
