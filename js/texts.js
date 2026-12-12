/*
  texts.js
  All Bulgarian texts of the game in one place.
  To change any wording, edit it here only.
*/

Game.texts = {
  gameTitle: 'Пес Патрул: Дино филмът – Играта',
  loading: 'ЗАРЕЖДАНЕ...',

  // Hero selection screen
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

  // Mission screen (Ryder gives the mission)
  missionTitle: 'НОВА МИСИЯ!',
  missionLevel: 'НИВО',
  missionMotto: 'Нито една мисия не е твърде голяма, нито едно кученце не е твърде малко!',
  missionStart: 'ENTER - ТРЪГВАМЕ!',

  // HUD
  hudLevel: 'НИВО',
  hudTime: 'ВРЕМЕ',
  trainingName: 'ТРЕНИРОВКА',
  trainingEnd: 'КРАЙ',
  trainingDone: 'БРАВО! ТРЕНИРОВКАТА Е ГОТОВА!',
  gameHint: '< > ХОДИ   SPACE СКОК   X УМЕНИЕ   ESC НАЗАД',

  // Messages during play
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

  // Level complete
  completeTitle: 'МИСИЯТА Е ИЗПЪЛНЕНА!',
  completeEggs: 'ЯЙЦА',
  completeCoins: 'МОНЕТИ',
  completeBaby: 'СПАСЕНО БЕБЕ',
  completeTime: 'БОНУС ВРЕМЕ',
  completeTotal: 'ТОЧКИ',
  completeNext: 'ENTER - НАПРЕД',
  comingSoon: 'СЛЕДВАЩОТО НИВО ИДВА СКОРО!',

  // Game over
  gameOverTitle: 'КРАЙ НА ИГРАТА',
  gameOverText: 'Не се отказвай! Кученцата винаги опитват пак.',
  gameOverHint: 'ENTER - ОПИТАЙ ПАК   ESC - НАЗАД',

  // Helpers and Humdinger (Phase 4)
  glachkaName: 'ГЛЪЧКА:',
  humdingerLine: 'Ха-ха! Тези яйца ще са мои! Хъмдингър винаги печели!',
  humdingerRadio: 'Хъмдингър краде яйца! Събери ги преди него!',
  newRecord: 'НОВ РЕКОРД!',

  // Level select (Phase 4)
  levelsTitle: 'ИЗБЕРИ НИВО',
  levelsBest: 'РЕКОРД',
  levelsLocked: 'ЗАКЛЮЧЕНО',
  levelsSoon: 'СКОРО',
  levelsHint: '< > ИЗБОР   ENTER ИГРАЙ   ESC НАЗАД',
  levelsAllDone: 'БРАВО! ОЩЕ НИВА ИДВАТ СКОРО!',

  // Volcano and the Spinosaurus (Phase 5)
  timiName: 'ТИМИ:',
  bossName: 'СПИНОЗАВЪР',
  completeBoss: 'СПОКОЕН СПИНОЗАВЪР',
  gateOpen: 'Браво! Имаш всички яйца. Портата към Спинозавъра е отворена!',
  gateClosed: 'ТИМИ: Портата е затворена. Още яйца: ',
  bossStart: 'Внимавай, тя е много ядосана! Когато се замае, скочи на гърба ѝ!',
  bossCalm: 'Тя не е лоша! Хъмдингър ѝ открадна яйцата - затова беше ядосана. Да го хванем!',
  calmPlus: 'СПОКОЙНО!',

  // Level 5 and Humdinger (Phase 6). Level 5 replaces some texts above with its own (see level5.js "texts").
  chaseLines: [
    'Ха-ха! Не можеш да ме хванеш!',
    'Опа! Изпуснах едно яйце!',
    'Тези яйца са мои! Хъмдингър винаги печели!',
    'Чао-чао, кученце!',
    'Хайде в моята арена!'
  ],
  humdingerOops: 'ОПА!',
  humdingerBossLine: 'Ха-ха! Пази се от калта ми!',
  humdingerTired: 'УФ!',
  humdingerCaught: 'Добре, добре! Ще върна яйцата!',

  // Win screen (after level 5)
  winTitle: 'БРАВО, КУЧЕНЦА!',
  winText: 'Хъмдингър е хванат и всички яйца са при мама Спинозавър. Дино островът е спасен!',
  winScore: 'ТОЧКИ:',
  winHint: 'ENTER - КЪМ МЕНЮТО   ESC - НИВАТА'
};
