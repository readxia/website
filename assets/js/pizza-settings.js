/* Pizza Clicker settings: every name, joke and number in the game.
   Change something, save this file, then refresh the game page to see it.

   - Keep the "quotes" around words and the comma at the end of each line.
   - No commas inside numbers: write 14000 or 14_000, never 14,000.
   - Don't change an id, and keep upgrades in the same order. Saved games use both to
     remember what someone bought.
   - To add a helper or a click upgrade, copy a whole { ... } block and give it a new id.
   - Pictures are in assets/pizza, named after the id: finger.svg is the Extra finger, and
     finger-1.svg to finger-5.svg are its upgrades in order. Replace a file to change one,
     or add picture: "assets/my-photo.webp" to anything to use a different file.
   - finger-look-1.svg to finger-look-5.svg are what an Extra finger turns into once each of
     its upgrades is bought. The latest one shows. A helper with its own picture keeps it.
*/
window.PIZZA_SETTINGS = {

  /* ---------------- pace of the whole game ---------------- */

  pizzasPerClick: 1,       // what a click is worth at the very start
  priceGrowth: 1.15,       // each helper costs this much more than the last one (1.15 = 15% more)
  slowAfter: 100,          // from this many of a helper on, the next ones get...
  slowGrowth: 1.08,        // ...only 8% more expensive each, so having 500 is possible
  buyAmounts: [1, 10, 50], // how many helpers one click can buy
  comboClicks: 40,         // clicks in a row for a full combo, once an upgrade starts them
  comboInGames: 1 / 3,     // how much of the combo counts in what mini games pay, so a big combo is for clicking the pizza
  comboLasts: 1.5,         // seconds without a click before it's gone
  revealAt: 0.5,           // things show up once you've baked this much of their cost (0.5 = half)
  starBoost: 50,           // every time someone beats the game, everything they bake is worth this % more, forever
  awayHours: 8,            // helpers keep baking this long after someone leaves
  awaySpeed: 1,            // how fast they bake while away (1 = full speed, 0.5 = half, 0 = not at all)
  idleAfter: 30,           // after this many seconds without a click, whatever makes them faster while away counts here too
  deliveryEvery: 120,      // seconds between deliveries, once an upgrade starts them
  fingersShown: 30,        // most Extra fingers drawn around the pizza
  helpersShown: 10,        // most of each other helper drawn under it
  bounce: 0.04,            // how much the pizza bounces when helpers bake (0.04 = 4%, 0 = never)
  luckyChance: 3,          // % of clicks that are lucky at the very start. All the upgrades together make it 55
  luckyTimes: 10,          // what a lucky click multiplies by

  /* ---------------- music and sounds ----------------
     While a music line is blank "", the game plays its own built-in tune.
     To use your own file, put it in the assets folder and write where it is, like
     "assets/music/dinner.mp3". Everyone who visits will hear it, so use music that's
     yours or that you have permission to use. */

  sound: {
    mainMusic: "assets/music/main.mp3",          // not there? Then the built-in tune plays
    miniGameMusic: "assets/music/minigame.mp3",
    // when a file reaches the second number (in seconds), it jumps back to the first. That skips the silence at the end of
    // the main one, and the fade out of the mini game one. Only right for these exact files: with another one, make it []
    mainLoop: [0, 162.279751],
    miniGameLoop: [34.407710, 94.287120],
    explorerMusic: "assets/music/minigame.mp3",        // the rooms before the boss
    explorerLoop: [34.407710, 94.287120],
    bossMusic: "assets/music/boss.mp3",                // the boss fight at the end of the Explorer
    // it starts over on the last loud beat before it fades away. It already gets quieter a little earlier,
    // so from bossLift's first number on, it slowly gets louder again, up to the second number times as loud
    bossLoop: [0, 71.658],
    bossLift: [70.95, 1.3],
    musicVolume: 0.35,     // 0 = silent, 1 = full
    effectsVolume: 0.5,    // the ding
    creepyVolume: 0.12,    // the people in The Deliverer: growls, whispers, screeches
    gunVolume: 0.4,        // each shot
    stepVolume: 0.3,       // footsteps in the Explorer. Walking is softer than running
    pistolVolume: 0.55,    // the pistol in the Explorer
    reloadVolume: 0.22,    // and reloading it
    breakVolume: 0.6,      // the four ??? pizzas breaking the screen
    clickVolume: 0.35,     // clicking the pizza yourself
    popVolume: 0.15,       // helpers baking a pizza
    mostPops: 8            // most pops per second, however many pizzas they bake
  },

  /* ---------------- leaderboard ----------------
     Hidden until there's a url. tools/leaderboard.gs says how to get one. */

  leaderboard: {
    url: "https://script.google.com/macros/s/AKfycbzf8ZisRSWX-kYR7xgfaP8hxGU2UkGy2Y1L310M_z-MbhbaBRHc8ewNI9O-AtLnP-0gSg/exec",
    refreshMinutes: 2,     // how often scores are sent and the leaderboard updates
    words: {
      title: "Leaderboard",
      about: "Prestige decides who's on top, and then pizzas. Click a column to sort by it instead.",
      // the columns. The mini games use their own names
      who: "Pizzeria",
      stars: "Prestige",         // how many times they beat the game
      pizzas: "Pizzas baked",    // of all time, also from before starting over
      golden: "Golden pizzas",   // what they have right now
      people: "Characters",      // how many different ones they have right now
      rank: "#{n} of {all} on the leaderboard",
      join: "Upload my stats",
      joinNote: "Puts every column of this table on the leaderboard and keeps it up to date while you play. Everyone can see it and your pizzeria's name, so don't use your real name. You can leave whenever you want.",
      nameHint: "Pizzeria name",
      leave: "leave the leaderboard",
      close: "Close",
      empty: "Nobody's here yet. First place is yours.",
      notRanked: "You don't have any of these yet, so you're not on this one.",
      loading: "Loading...",
      offline: "Can't reach the leaderboard right now. Try again in a bit.",
      busy: "The leaderboard is busy. Try again in a bit.",
      hidden: "This pizzeria was taken off the leaderboard.",
      full: "The leaderboard is full.",
      bad: "That score didn't go through."
    }
  },

  /* ---------------- words around the game ---------------- */

  words: {
    title: "Pizza Clicker",              // the big title, until someone names their pizzeria
    nameButton: "name your pizzeria",
    nameHint: "Pizzeria name",
    tabs: { pizzeria: "Pizzeria", treasury: "Treasury", deliverer: "The Deliverer" },
    unit: "pizzas",
    unitOne: "pizza",
    owned: "owned",
    perSecond: "per second",
    miniGamesTitle: "Pizza Arcade",
    upgradesTitle: "Upgrades",
    helpersTitle: "Helpers",
    buyAll: "Buy all",
    buyAmount: "How many helpers to buy at once",
    buyFor: "Buy \u00b7 {n} pizzas",      // on a phone, tapping an upgrade shows what it does with this under it
    close: "Close",
    making: "+{n} per second",      // what all of one helper make together
    bakedSoFar: "{n} baked so far",
    noUpgrades: "Buy helpers to get some",
    nextUpgrade: "Next upgrade at {n}",
    allUpgrades: "Every upgrade reached",
    milestones: "{n} of {all} quantity upgrades. {x}\u00d7 as fast together",
    combo: "Combo {n}\u00d7",
    boughtTitle: "Upgrades you own",
    boughtCount: "{n} of {all}",
    mysteryName: "???",
    mysteryJoke: "Keep baking",
    welcomeTitle: "Welcome back!",
    welcomeBack: "Your helpers baked {n} pizzas while you were gone.",   // {n} is the number
    welcomeButton: "Back to work",
    delivery: "Delivery! +{n}",
    lucky: "Lucky! +{n}",
    luckyNow: "{n}% lucky clicks",
    idleNow: "{n}\u00d7 idle bonus",   // shown instead of the line above after a break
    play: "Play",
    playSoon: "Ready in {time}",       // {time} is like 1:59
    needsMouse: "Needs a mouse or a touch screen",
    miniGamePaid: "You earned {n} pizzas!",
    savesNote: "Saves by itself in this browser.",
    startOver: "start over",
    startOverTitle: "Close the pizzeria?",
    startOverSure: "This erases your {n} pizzas and everything else you have, except your pizzeria's name and any stars. It can't be undone.",   // {n} is the number
    startOverYes: "Erase everything",
    startOverNo: "Keep baking",
    startedOver: "Back to zero.",
    stars: "{stars} Beat the game {times}. Everything bakes {n}% more",   // under the title, once someone has
    starsOnce: "once",
    starsTimes: "{n} times",

    // who baked what
    stats: {
      title: "Statistics",
      total: "Baked in this pizzeria",
      ever: "Baked of all time",
      opened: "Opened on",
      longAgo: "a long time ago",
      clicks: "Clicks on the pizza",
      lucky: "Lucky clicks",
      rounds: "Mini game rounds",
      columns: ["Baked by", "Owned", "Per second", "Baked so far", "Share"],
      from: { clicks: "Your own clicks", deliveries: "Deliveries", games: "Pizza Arcade", early: "Before this was counted" }
    },

    // playing on with another device
    move: {
      title: "Move to another device",
      outTitle: "1. On the device with your game",
      outAbout: "Copy this code and send it to yourself, or save it as a file. Your whole game is in it.",
      codeLabel: "Your code",
      copy: "Copy the code",
      copied: "Copied! Now paste it on your other device.",
      copyYourself: "Your browser won't let the button copy. Select the code and copy it yourself.",
      saveFile: "Save as a file",
      fileName: "pizza-clicker-save.txt",
      inTitle: "2. On the other device",
      inAbout: "Open this same window there and paste the code. Your helpers keep baking in between.",
      pasteLabel: "Paste a code here",
      load: "Load this game",
      loadFile: "Open a file",
      empty: "Paste a code first.",
      bad: "That isn't a whole Pizza Clicker code. Copy it again, all of it.",
      sureTitle: "Load this game?",
      sure: "{name}, with {n} pizzas baked. Copied {when}.",
      sureHere: "It replaces the game on this device, which has {n} pizzas baked. That can't be undone.",
      yes: "Load it",
      no: "Keep this one",
      done: "Your game is here. Keep baking!"
    }
  },

  /* ---------------- click upgrades ----------------
     Each can be bought once. The game writes the line saying what they do.
     times:       multiplies what a click is worth (2 = double)
     percent:     each click also earns this % of your pizzas per second
     clickBoost:  every click is worth this % more in total
     combo:       clicking fast builds up to this % more
     luckyChance: this % more of your clicks are lucky, worth luckyTimes as much
     luckyTimes:  this is added to what lucky clicks multiply by */

  clickUpgrades: [
    { id: "click1", name: "PRO X3 SUPERSTRIKE", joke: "The box says it's 3% lighter", cost: 100, times: 2 },
    { id: "click2", name: "Artisan Mousepad", joke: "Hand stretched, stone baked", cost: 1000, times: 3 },
    { id: "click3", name: "140ms reaction speed", joke: "On a good day", cost: 25_000, percent: 3 },
    { id: "click4", name: "Gamer reflexes", joke: "Caught the falling slice", cost: 1_500_000, percent: 4 },
    { id: "click5", name: "Pure aura", joke: "The pizza clicks itself out of respect", cost: 75_000_000, percent: 5 },
    { id: "click6", name: "Zero ping", joke: "You live inside the server now", cost: 20_000_000_000, percent: 5 },
    { id: "click7", name: "Aimbot (legal)", joke: "We asked", cost: 8_000_000_000_000, percent: 6 },
    { id: "click8", name: "Final boss fingers", joke: "They have a health bar", cost: 4_000_000_000_000_000, percent: 7 },
    { id: "click9", name: "Finger warm-up", joke: "Stretch first, champions do", cost: 5000, combo: 150 },
    { id: "click10", name: "Energy drink", joke: "Pepperoni flavor", cost: 250_000, clickBoost: 25 },
    { id: "click11", name: "Drum solo", joke: "The neighbors love it", cost: 12_000_000, combo: 150 },
    { id: "click12", name: "Four-leaf basil", joke: "Found in the garden, obviously", cost: 1_000_000_000, luckyChance: 5 },
    { id: "click13", name: "Mechanical switches", joke: "Clicky. So very clicky", cost: 400_000_000_000, clickBoost: 25 },
    { id: "click14", name: "Lucky slice", joke: "Never eat it", cost: 100_000_000_000_000, luckyTimes: 5 },
    { id: "click15", name: "Both hands", joke: "The other one was right there", cost: 200_000_000_000_000_000, clickBoost: 50 },
    { id: "click16", name: "One with the pizza", joke: "It was clicking you the whole time", cost: 1e21, percent: 10 },
    // these make more and more of your clicks lucky
    { id: "click17", name: "Lucky penny", joke: "Found it in your own tip jar", cost: 400, luckyChance: 2 },
    { id: "click18", name: "Wishbone", joke: "From the chicken pizza", cost: 60_000, luckyChance: 3 },
    { id: "click19", name: "Horseshoe", joke: "The horse still delivers on time", cost: 6_000_000, luckyChance: 4 },
    { id: "click20", name: "Fortune cookie", joke: "It says: click again", cost: 3_000_000_000_000, luckyChance: 6 },
    { id: "click21", name: "Loaded dice", joke: "Every side is pepperoni", cost: 20_000_000_000_000_000, luckyChance: 7 },
    { id: "click22", name: "Golden cat", joke: "It waves every time you click", cost: 5e19, luckyChance: 8 },
  ],

  /* ---------------- quantity upgrades ----------------
     Every helper gets one of these at each number owned.
     times: how much faster that helper gets. The price is what the next helper costs, times milestoneCost */

  milestoneCost: 12,
  milestones: [
    { own: 10, times: 2, name: "Fresh", joke: "Still warm" },
    { own: 20, times: 1.5, name: "Extra crispy", joke: "You can hear it from here" },
    { own: 30, times: 1.5, name: "Family size", joke: "For a family of one" },
    { own: 40, times: 1.5, name: "Stuffed crust", joke: "Stuffed with what? Don't worry" },
    { own: 50, times: 1.5, name: "Wood fired", joke: "The smoke alarm agrees" },
    { own: 60, times: 1.5, name: "Double cheese", joke: "Then double it again" },
    { own: 70, times: 1.5, name: "Deep dish", joke: "Bring a spoon" },
    { own: 80, times: 1.5, name: "Truffle", joke: "Costs more, smells like it" },
    { own: 90, times: 1.5, name: "Award winning", joke: "You printed the award" },
    { own: 100, times: 2.5, name: "Legendary", joke: "Songs will be sung about lunch" },
    { own: 150, times: 2.5, name: "Golden", joke: "Please don't bite it" },
    { own: 200, times: 2.5, name: "Diamond", joke: "Bad for the oven, great for business" },
    { own: 250, times: 2.5, name: "Cosmic", joke: "Topped with stardust" },
    { own: 300, times: 2.5, name: "Forbidden", joke: "Contains pineapple" },
    { own: 350, times: 2.5, name: "Infinite", joke: "You counted twice" },
    { own: 400, times: 2.5, name: "Interdimensional", joke: "Delivered before it's ordered" },
    { own: 450, times: 2.5, name: "Mythical", joke: "Nobody will believe you" },
    { own: 500, times: 10, name: "Final form", joke: "This was only the warm-up" },
  ],

  /* ---------------- mini games ----------------
     Bought once, then played as often as you like, with a break after every round (gameCooldown).
     Rounds pay in minutes of baking: everything the helpers make, plus clicking nonstop.
     So they stay worth playing however big the pizzeria gets. Every hit pays the same.

     rewardMinutes: minutes of baking an average round pays. Pricier games pay a little more.
     upgrades:      bought once each, after the game itself. pays: this % more. golden: golden
                    pizzas for every 10 hits
     averageHits:   how many hits count as an average round. Someone who gets 2.5 times
                    that (125, 75 and 130, a top 5% player) earns 2.5 times as much. */

  gameCooldown: 120,       // seconds before a mini game can be played again after a round. Each has its own
  focusedClicks: 6,        // clicks per second from someone clicking nonstop

  miniGames: [
    {
      id: "aim",
      type: "aim",
      mode: "grid",        // three pizzas on a grid, like Gridshot
      name: "Pizza Grid-shot",
      joke: "Shoot the pizzas!",
      cost: 10_000,
      pays: "Every pizza you hit pays {n}",
      rewardMinutes: 1.125,
      averageHits: 50,
      seconds: 30,         // length of a round
      targets: 3,          // pizzas on screen at once
      columns: 5,          // size of the grid they pop up in
      rows: 5,
      targetSize: 1.2,     // 1.5 = 50% bigger, 0.5 = half the size
      upgrades: [
        { name: "Bigger prize wall", joke: "The top shelf is still fake", cost: 150_000, pays: 25 },
        { name: "Hot streak", joke: "The helpers were watching", cost: 50_000_000, pays: 15 },
        { name: "Ticket machine", joke: "It only prints gold", cost: 1_000_000_000, golden: 2 },
        { name: "Grid master", joke: "You see it when you close your eyes", cost: 100_000_000_000_000, pays: 35 }
      ]
    },

    {
      id: "heads",
      type: "aim",
      mode: "random",      // head-sized pizzas anywhere on the wall
      name: "Headshots Only",
      joke: "Test your pizza accuracy!",
      cost: 100_000,
      pays: "Every pizza you hit pays {n}",
      rewardMinutes: 1.3125,
      averageHits: 30,
      seconds: 30,
      targets: 5,
      width: 10,           // the part of the wall they show up on, in meters
      height: 4.5,
      targetSize: 0.35,
      upgrades: [
        { name: "Sharper pepperoni", joke: "Aim for the middle one", cost: 1_500_000, pays: 25 },
        { name: "Crowd goes wild", joke: "The crowd is ten toasters", cost: 150_000_000, pays: 15 },
        { name: "Golden bullets", joke: "Terrible for the budget", cost: 3_000_000_000, golden: 3 },
        { name: "One tap", joke: "They call it a hobby", cost: 500_000_000_000_000, pays: 35 }
      ]
    },

    {
      id: "track",
      type: "aim",
      mode: "track",       // hold to shoot, and follow a strafing head
      name: "Pizza Tracking",
      joke: "Tactical visor for pizzas!",
      cost: 1_000_000,
      pays: "Every shot that lands pays {n}",
      rewardMinutes: 1.5,
      averageHits: 52,     // out of 270 shots
      seconds: 30,
      shotsPerSecond: 9,
      moveSpeed: 5.5,      // meters per second
      turnTime: 0.1,       // seconds to get up to full speed
      jumpEvery: 3.5,      // seconds between jumps, on average
      jumpHeight: 1,       // meters
      jumpTime: 0.8,       // seconds in the air
      headHeight: 1.65,    // meters off the ground, like the head of someone standing
      targetSize: 0.6,
      upgrades: [
        { name: "Smooth wrist", joke: "Buttered, even", cost: 15_000_000, pays: 25 },
        { name: "Victory lap", joke: "Everybody jogs", cost: 500_000_000, pays: 15 },
        { name: "Gold tracer rounds", joke: "You can see where the money went", cost: 10_000_000_000, golden: 3 },
        { name: "Locked in", joke: "Hasn't blinked since Tuesday", cost: 2_000_000_000_000_000, pays: 35 }
      ]
    },
  ],

  /* ---------------- pizza compactor and treasury ----------------
     Buying the compactor once opens the treasury. It turns pizzas into keys, one at a
     time, and keys open chests. A chest holds a legendary mascot or some golden pizzas.
     Chances are in %. Every chest shares the same count towards a guaranteed legendary, so
     nothing is lost by switching chests. sharedPity: false gives each chest its own count.

     Every key costs a little more than the last one (keyGrowth), so a bigger pizzeria
     always means more keys.

     Every mascot the player has dances by the pizza and helps all the time.
     bakes is how much of your helpers' speed a mascot adds in total at each level, 1 to 10.
     Every mascot also has a power of their own. start is how strong it is at level 1, level is
     what each level after that adds, and max is what the last level gives instead.
     Two of the same kind add up.

     Kinds that help bake pizzas, for the standard mascots:
       clicks    % more from every click on the pizza
       arcade    % more from mini games
       night     % faster baking while the player's away, or here but not clicking (see idleAfter)
       freight   seconds of baking in every delivery. Deliveries come even without the bullet train's upgrades
       cheaper   every helper costs this % less (keep it well under 100)
       ovens     % more baking, multiplied on top of everything else
       lucky     lucky clicks are worth this many times more (2 turns 10x into 12x)
     Kinds that give golden pizzas, for the limited mascots:
       chests    % more golden pizzas in chests (100 = twice as many)
       hits      golden pizzas for every goldenHits hits in a mini game round
       grows     golden pizzas a minute, whether the player is here or away
     Kinds nobody has right now:
       jackpot   % chance for the golden pizzas in a chest to be a jackpot, worth jackpotTimes as many
       keyback   % chance a chest gives its key back
       rounds    golden pizzas for a mini game round with at least goldenHits hits
       delivery  golden pizzas in every delivery
       drops     % chance a click on the pizza drops a golden pizza
       dreams    golden pizzas a minute, only while the player's away
       keys      the compactor takes this % less time

     Each limited mascot also makes keys limitedFaster % faster. Having all of them makes keys instant.
     While away, golden pizzas stop after as many hours as the helpers do.
     A level is one copy of the mascot.

     Pictures are assets/pizza/mascots/<id>.svg, drawn by tools/draw-mascots.py.
     Don't change an id: saved games use it to remember who someone has. */

  treasury: {
    compactor: {
      id: "compactor",
      name: "Pizza compactor",
      joke: "Please keep fingers clear, extra ones included",
      effect: "Opens the treasury. Crushes pizzas into keys",
      cost: 250_000_000
    },
    pizzasPerKey: 10_000_000,  // price of the first key
    keyGrowth: 1.006,          // each key costs this much more than the last one (1.006 = 0.6% more)
    finalKeyGrowth: 1.0005,    // the same, once every limited mascot is maxed (0.05% more), so everyone can be
    secondsPerKey: 10,         // how long the compactor takes for each key
    limitedFaster: 33,         // % less time per key for each limited mascot. Instant with all of them

    legendary: 0.6,            // % chance of a legendary mascot from any chest
    legendaryBy: 100,          // a legendary is certain by this many chests
    firstBy: 20,               // the very first mascot comes by this many chests. The game never says so
    risesFrom: 84,             // from this chest on, the chance climbs...
    risesBy: 6,                // ...by this many % with every chest
    limitedChance: 50,         // % chance it's the chest's own mascot. The same every time, also after a miss
    sharedPity: true,

    goldenFrom: 1,             // golden pizzas when it isn't a mascot
    goldenTo: 10,
    goldenHits: 10,            // mini game hits needed for the hits and rounds powers
    jackpotTimes: 10,          // what a jackpot multiplies by
    maxCopies: 10,             // copies of a mascot you can have
    extraCopyGolden: 100,      // golden pizzas for a copy after that

    retiredGolden: 20,         // golden pizzas for each copy a saved game has of a mascot that's no longer here

    // % of your helpers' speed a mascot adds in total at level 1, 2, 3... up to maxCopies
    bakes: {
      standard: [25, 55, 90, 130, 180, 240, 310, 390, 480, 1000],
      limited: [10, 20, 35, 50, 70, 95, 125, 160, 200, 500]
    },

    // in every chest. These are who you get when the 50/50 is lost
    // stats count on deliveries. stats is what they have at level 1, best at the last level, and every level in
    // between gets them a bit closer. Everybody is good at something else, and gets better at that the most:
    //   accuracy    shown as "attack": how good they are at hitting. Weapons and enemies count too
    //   health      what they start with, before any armor
    //   dexterity   % of enemy attacks they dodge (75 at most)
    //   luck        more critical hits, % more golden pizzas from battles, and that much more chance of finding an item
    standard: [
      { id: "diavola", name: "Orange", about: "Character coming soon", stats: { accuracy: 97, health: 42, dexterity: 10, luck: 2 }, best: { accuracy: 115, health: 68, dexterity: 18, luck: 8 }, power: { kind: "clicks", start: 25, level: 10, max: 200 } },
      { id: "quattro", name: "Yellow", about: "Character coming soon", stats: { accuracy: 75, health: 36, dexterity: 14, luck: 46 }, best: { accuracy: 86, health: 60, dexterity: 22, luck: 88 }, power: { kind: "arcade", start: 25, level: 15, max: 300 } },
      { id: "burrata", name: "Light Blue", about: "Character coming soon", stats: { accuracy: 82, health: 80, dexterity: 4, luck: 4 }, best: { accuracy: 96, health: 160, dexterity: 8, luck: 10 }, power: { kind: "night", start: 50, level: 25, max: 500 } },
      { id: "napoli", name: "Blue", about: "Character coming soon", stats: { accuracy: 77, health: 38, dexterity: 44, luck: 4 }, best: { accuracy: 90, health: 62, dexterity: 72, luck: 12 }, power: { kind: "freight", start: 15, level: 5, max: 120 } },
      { id: "calzone", name: "Teal", about: "Character coming soon", stats: { accuracy: 68, health: 112, dexterity: 0, luck: 18 }, best: { accuracy: 80, health: 220, dexterity: 4, luck: 36 }, power: { kind: "cheaper", start: 5, level: 2, max: 40 } },
      { id: "honey", name: "White", about: "Character coming soon", stats: { accuracy: 80, health: 52, dexterity: 20, luck: 20 }, best: { accuracy: 93, health: 86, dexterity: 36, luck: 42 }, power: { kind: "ovens", start: 10, level: 10, max: 200 } },
      { id: "prosciutta", name: "Pink", about: "Character coming soon", stats: { accuracy: 72, health: 28, dexterity: 32, luck: 38 }, best: { accuracy: 84, health: 46, dexterity: 54, luck: 68 }, power: { kind: "lucky", start: 2, level: 1, max: 20 } },
    ],

    // each chest's own limited mascot
    chests: [
      {
        id: "royal",
        name: "Royal Crust Chest",
        color: "#d3202c",
        limited: { id: "margherita", name: "Red", about: "Character coming soon", stats: { accuracy: 86, health: 62, dexterity: 20, luck: 18 }, best: { accuracy: 102, health: 104, dexterity: 40, luck: 36 }, power: { kind: "chests", start: 100, level: 25, max: 900 } }
      },
      {
        id: "midnight",
        name: "Midnight Truffle Chest",
        color: "#8a5cf0",
        limited: { id: "truffle", name: "Purple", about: "Character coming soon", stats: { accuracy: 78, health: 34, dexterity: 40, luck: 24 }, best: { accuracy: 92, health: 54, dexterity: 64, luck: 50 }, power: { kind: "hits", start: 10, level: 3, max: 100 } }
      },
      {
        id: "garden",
        name: "Secret Garden Chest",
        color: "#35a566",
        limited: { id: "basil", name: "Green", about: "Character coming soon", stats: { accuracy: 70, health: 44, dexterity: 12, luck: 60 }, best: { accuracy: 86, health: 72, dexterity: 22, luck: 115 }, power: { kind: "grows", start: 30, level: 10, max: 300 } }
      },
    ],

    // Once a limited mascot is at the last level, their chest is gone. This one shows up when all
    // of those chests are gone. Its legendaries are only ever mascots who still have levels to go
    finalChest: { id: "final", name: "Last Slice Chest", color: "#2f7fd1" },

    words: {
      opened: "The compactor is running. The treasury is open! Its tab is at the top of the page.",
      title: "The treasury",
      key: "key",
      keys: "keys",
      golden: "golden pizzas",
      goldenOne: "golden pizza",
      machine: "The next key takes {n} pizzas and {time}. Each one costs a bit more than the last",
      machineInstant: "The next key takes {n} pizzas and no time at all. Each one costs a bit more than the last",
      faster: "Keys take {n}% less time. Own all {all} limited mascots and they're instant",
      make: "Make {n}",
      makeAll: "Make all",
      openChest: "Open {n}",
      needKeys: "You're {n} short.",                      // {n} is like "3 keys"
      needPizzas: "Not enough pizzas for that yet.",
      madeKeys: "Clunk. {n} on the way.",               // {n} is like "3 keys"
      queue: "{n} on the way. Next in {next}, all done in {all}",
      idle: "The compactor is empty. It keeps working while you're away.",
      idleInstant: "All three limited mascots are on it. Keys are instant!",
      takeBack: "Take back {n} pizzas",
      tookBack: "You got {n} pizzas back.",
      awayKeys: "The compactor finished {n}.",
      awayGolden: "Your mascots made {n}.",                // {n} is like "40 golden pizzas"
      gamePaid: "And {n}!",
      jackpot: "Jackpot!",
      keysBack: "{n} came back out of the chests.",       // {n} is like "2 keys"
      limited: "Limited",
      legendary: "Legendary",
      chestGone: "{name} is level {max}! The {chest} has nothing left to give, so it's gone.",
      finalOpened: "A new chest has arrived: the {chest}. Key prices barely go up from now on.",
      finalTag: "Final chest",
      finalAbout: "Every legendary in here is a mascot you haven't maxed out yet.",
      finalLeft: "{n} of {all} mascots still have levels to go",
      finalDone: "Every mascot is maxed out! Legendaries now turn into {n}.",      // {n} is like "100 golden pizzas"
      sureIn: "Legendary guaranteed within {n}",          // {n} is like "40 chests"
      chest: "chest",
      chests: "chests",
      even: "The next legendary has a {chance}% chance to be {name}.",
      info: "Mascots and odds",
      crew: "Your mascots",
      crewCount: "{n} of {all}",
      level: "Level {n}",
      notYet: "Not found yet",
      ability: "+{n}% baking",
      power: "Power: {power}",
      powers: {                                           // {n} is the number, {x} is how many times as much
        chests: "{x}\u00d7 golden pizzas in chests",
        hits: "{n} golden pizzas for every {hits} mini game hits",
        grows: "grows {n} golden pizzas a minute, even while you're away",
        jackpot: "{n}% of golden chests are a {jackpot}\u00d7 jackpot",
        keyback: "{n}% chance a chest gives its key back",
        rounds: "{n} golden pizzas for every mini game round with {hits}+ hits",
        delivery: "{n} golden pizzas in every delivery",
        drops: "{n}% of clicks drop a golden pizza",
        dreams: "dreams up {n} golden pizzas a minute while you're away",
        keys: "keys take {n}% less time",
        clicks: "clicks are worth {n}% more",
        arcade: "mini games pay +{n}%",
        night: "helpers get +{n}% speed while you're away or not clicking",
        freight: "deliveries while the game is open bring {n} more seconds of baking",
        cheaper: "every helper costs {n}% less",
        ovens: "helpers bake {x}\u00d7 as fast",
        lucky: "adds {n}\u00d7 to what lucky clicks are worth",
      },
      // clicking a mascot
      perLevel: "Totals at each level (one copy = one level)",
      onDeliveries: "On deliveries at each level",
      columns: ["Level", "Baking", "Power"],
      powerShort: { chests: "{x}\u00d7", hits: "{n}", grows: "{n}/min", jackpot: "{n}%", keyback: "{n}%", rounds: "{n}", delivery: "{n}", drops: "{n}%", dreams: "{n}/min", keys: "-{n}%",
        clicks: "+{n}%", arcade: "+{n}%", night: "+{n}%", freight: "+{n}s", cheaper: "-{n}%", ovens: "{x}\u00d7", lucky: "+{n}\u00d7" },
      atOne: "At level 1:",
      atNow: "Right now, at level {n}:",
      copies: "{n} of {max} copies found",
      everyChest: "Found in every chest",
      afterMax: "Every copy after level {max} turns into {n}.",       // {n} is like "100 golden pizzas"
      close: "Close",
      isNew: "New!",
      levelUp: "Level {n}!",
      maxed: "Already level {max}: +{n}",                 // {n} is like "100 golden pizzas"
      skip: "Tap to skip",
      results: "You got",
      again: "Open {n} more",
      done: "Done",
      retired: "Some mascots have left the treasury. You got {n} for your copies.",   // {n} is like "40 golden pizzas"
      limitedOnes: "Limited mascots, each in one chest",
      standardOnes: "Standard mascots, in every chest",
      onlyIn: "Only in the {chest}"
    }
  },

  /* ---------------- helpers ----------------
     cost:      price of the first one
     perSecond: pizzas each one bakes per second
     upgrades:  each can be bought once, after owning (own) that many of the helper.
                The game writes the line saying what it does, so the joke can be anything.

     What an upgrade can do. Any upgrade can use any of these, or several at once:
       times: 2              these helpers bake 2x as fast
       clickAdd: 0.5         every one you own adds 0.5 pizzas to each click
       clickPercent: 0.03    every one you own adds 0.03% of your pizzas per second to each click
       selfBoost: 5          every one you own makes all of this helper 5% faster
       boostAll: 0.2         every one you own makes ALL helpers 0.2% faster
       packBoost: 3          this helper gets 3% faster for every 10 helpers you own in total
       discount: 3           all helpers cost 3% less
       awayHours: 4          helpers keep baking 4 more hours while someone's away
       awaySpeed: 25         helpers bake 25% faster while someone's away, or here but not clicking (see idleAfter)
       deliverySeconds: 15   each delivery brings 15 more seconds' worth of pizzas
       deliverySooner: 40    40 seconds less between deliveries
       luckyChance: 3        3% more clicks are lucky
       luckyTimes: 5         lucky clicks are worth 5x more than before (10x becomes 15x)
       mentor: 1             every one you own makes all the helpers above it in the shop 1% faster
       gamePercent: 25       mini games pay 25% more
       mascotBoost: 1        every one you own makes mascots bake 1% more */

  helpers: [
    {
      id: "finger",
      clickMilestones: 5,  // each of its quantity upgrades also makes clicks worth 5% more
      aroundPizza: true,   // drawn in a ring around the pizza instead of under it
      name: "Extra finger",
      joke: "Clicks so you don't have to",
      cost: 15,
      perSecond: 0.2,
      // makes your clicks stronger. More fingers, better clicks
      upgrades: [
        { own: 5, name: "Finger guns", joke: "Pew pew", cost: 200, times: 2, clickAdd: 0.1 },
        { own: 20, name: "Double jointed", joke: "Please stop showing people", cost: 6000, times: 2.5, clickAdd: 0.2 },
        { own: 50, name: "Piano lessons", joke: "Mom was right", cost: 400_000, times: 8, clickPercent: 0.03 },
        { own: 100, name: "High five", joke: "It takes 100 fingers to do it properly", cost: 250_000_000, times: 8, clickPercent: 0.05 },
        { own: 150, name: "Hand model contract", joke: "Insured for more than the pizzeria", cost: 1_500_000_000_000, times: 300, clickPercent: 0.04 },
      ]
    },

    {
      id: "toaster",
      name: "Toaster oven",
      joke: "Fits a whole pizza if you believe",
      cost: 120,
      perSecond: 1,
      // snowballs. The more toaster ovens you own, the faster every one of them gets
      upgrades: [
        { own: 10, name: "Stacked toasters", joke: "The landlord can't know", cost: 2000, selfBoost: 10 },
        { own: 20, name: "One power strip", joke: "This is fine", cost: 12_000, selfBoost: 20 },
        { own: 35, name: "Industrial breaker", joke: "The lights dim when it's lunchtime", cost: 150_000, selfBoost: 50 },
        { own: 60, name: "Toaster hivemind", joke: "They have started making decisions", cost: 8_000_000, selfBoost: 100 },
        { own: 120, name: "Toaster singularity", joke: "Everything is toast now", cost: 400_000_000_000, times: 100, selfBoost: 100 },
      ]
    },

    {
      id: "tea",
      name: "Milk tea run",
      joke: "Morale is up, so is output",
      cost: 1300,
      perSecond: 9,
      // keeps everyone going. Each one speeds up every helper you have
      upgrades: [
        { own: 5, name: "Extra boba", joke: "Chewing builds character", cost: 25_000, times: 3, boostAll: 0.2 },
        { own: 15, name: "100% sugar", joke: "No regrets until 3am", cost: 250_000, times: 3, boostAll: 0.3 },
        { own: 30, name: "Liter size", joke: "It comes with a handle", cost: 8_000_000, times: 3, boostAll: 0.4 },
        { own: 60, name: "Buy one get one", joke: "So you bought sixty", cost: 900_000_000, times: 3, boostAll: 0.5 },
        { own: 110, name: "Boba reservoir", joke: "The whole city runs on tapioca", cost: 2_000_000_000_000, times: 150, boostAll: 0.6 },
      ]
    },

    {
      id: "konbini",
      name: "Konbini",
      joke: "Open 24 hours, always stocked",
      cost: 14_000,
      perSecond: 110,
      // works the night shift. Best if you leave and come back
      upgrades: [
        { own: 10, name: "Night shift", joke: "The door jingle never stops", cost: 350_000, times: 1.5, awayHours: 4 },
        { own: 20, name: "Hot snacks", joke: "You know the ones", cost: 2_000_000, times: 1.5, awaySpeed: 25 },
        { own: 35, name: "One on every corner", joke: "And one across from that one", cost: 30_000_000, times: 4, awayHours: 8 },
        { own: 60, name: "Never closes", joke: "Nobody remembers where the key is", cost: 2_000_000_000, times: 8, awaySpeed: 75 },
        { own: 100, name: "Konbini inside a konbini", joke: "The small one is cheaper", cost: 3_000_000_000_000, times: 40, awayHours: 8 },
      ]
    },

    {
      id: "factory",
      name: "Pizza factory",
      joke: "Smells incredible for miles",
      cost: 160_000,
      perSecond: 750,
      // buys in bulk. Makes every helper cheaper
      upgrades: [
        { own: 5, name: "Coupon drawer", joke: "Most of them expired in 2009", cost: 3_000_000, times: 3, discount: 3 },
        { own: 15, name: "Wholesale cheese", joke: "Sold by the pallet", cost: 20_000_000, times: 1.5, discount: 4 },
        { own: 30, name: "Knows a guy", joke: "Don't ask about the pepperoni", cost: 250_000_000, times: 1.5, discount: 5 },
        { own: 50, name: "Owns the tomatoes", joke: "All of them", cost: 8_000_000_000, times: 3, discount: 8 },
        { own: 85, name: "Bought the farm", joke: "The cows report to you now", cost: 5_000_000_000_000, times: 60, discount: 10 },
      ]
    },

    {
      id: "train",
      name: "Bullet train",
      joke: "Delivery at 200 mph",
      cost: 1_800_000,
      perSecond: 1_700,
      // makes timed deliveries. A big batch shows up every so often
      upgrades: [
        { own: 5, name: "First departure", joke: "Leaves on the dot", cost: 25_000_000, times: 3, deliverySeconds: 15 },
        { own: 15, name: "Dining car", joke: "The whole car is ovens", cost: 150_000_000, times: 2.5, deliverySeconds: 20 },
        { own: 30, name: "Express line", joke: "Skips all the small stations", cost: 1_500_000_000, times: 2.5, deliverySooner: 40 },
        { own: 50, name: "Zero delays", joke: "They still apologize", cost: 40_000_000_000, times: 8, deliverySeconds: 40, deliverySooner: 20 },
        { own: 80, name: "Arrives yesterday", joke: "Please order tomorrow", cost: 40_000_000_000_000, times: 10, deliverySeconds: 45 },
      ]
    },

    {
      id: "costco",
      name: "4-story Costco",
      joke: "The food court never closes",
      cost: 24_000_000,
      perSecond: 10_000,
      // loves quantity. Gets faster for every 10 helpers you own, of any kind
      upgrades: [
        { own: 5, name: "Membership card", joke: "The photo is terrible", cost: 300_000_000, times: 1.5, packBoost: 2 },
        { own: 10, name: "Free samples", joke: "Going around twice is allowed", cost: 900_000_000, packBoost: 2 },
        { own: 25, name: "Giant parking lot", joke: "At least 5 times the size of the store", cost: 9_000_000_000, times: 2, packBoost: 2 },
        { own: 50, name: "Executive member", joke: "2% back, 100% power", cost: 350_000_000_000, times: 2, packBoost: 3 },
        { own: 75, name: "The fifth story", joke: "It isn't on the map", cost: 150_000_000_000_000, times: 3, packBoost: 5 },
      ]
    },

    {
      id: "doormat",
      name: "Sick doormat",
      joke: "Nobody knows how it makes pizzas",
      cost: 400_000_000,
      perSecond: 150_000,
      // is just lucky. More of your clicks are lucky, and lucky clicks are worth more
      upgrades: [
        { own: 1, name: "Wipe your feet", joke: "Something happened when you did", cost: 2_000_000_000, times: 2.5, luckyChance: 5 },
        { own: 5, name: "Ancient barrel", joke: "It was under the mat the whole time", cost: 6_000_000_000, times: 1.5, luckyTimes: 5 },
        { own: 15, name: "Welcome home", joke: "The mat means it", cost: 30_000_000_000, times: 2, luckyChance: 5 },
        { own: 30, name: "Bonus stage", joke: "Nobody knows how you got here", cost: 300_000_000_000, times: 5, luckyTimes: 10 },
        { own: 60, name: "A mat for the mat", joke: "It was getting dirty", cost: 400_000_000_000_000, times: 5, luckyChance: 7 },
      ]
    },

    {
      id: "university",
      name: "Pizza university",
      joke: "Majoring in cheese, minoring in crust",
      cost: 7_000_000_000,
      perSecond: 400_000,
      // teaches. Each one speeds up all the cheaper helpers, the ones above it
      upgrades: [
        { own: 1, name: "Dough 101", joke: "Attendance is mandatory, so is seconds", cost: 30_000_000_000, times: 10, mentor: 2 },
        { own: 10, name: "Group project", joke: "The doormat did all the work", cost: 200_000_000_000, times: 8, mentor: 3 },
        { own: 25, name: "Unpaid internships", joke: "They get experience and one slice", cost: 3_000_000_000_000, times: 5, mentor: 5 },
        { own: 50, name: "PhD in pepperoni", joke: "Nine years, and still not a real doctor", cost: 150_000_000_000_000, times: 4, mentor: 10 },
      ]
    },

    {
      id: "volcano",
      name: "Pizza volcano",
      joke: "The neighbors signed a waiver",
      cost: 130_000_000_000,
      perSecond: 3_000_000,
      // its heat makes every helper bake faster
      upgrades: [
        { own: 1, name: "Small rumble", joke: "Probably fine", cost: 500_000_000_000, times: 6, boostAll: 1 },
        { own: 10, name: "Mozzarella magma", joke: "Do not touch the cheese pull", cost: 4_000_000_000_000, times: 6, boostAll: 1 },
        { own: 25, name: "Active again", joke: "The scientists have stopped picking up", cost: 60_000_000_000_000, times: 5, boostAll: 1.5 },
        { own: 50, name: "Ring of fire", joke: "The other volcanoes wanted in", cost: 3_000_000_000_000_000, times: 5, boostAll: 2.5 },
      ]
    },

    {
      id: "moon",
      name: "Moon base",
      joke: "It was cheese the whole time",
      cost: 2_500_000_000_000,
      perSecond: 25_000_000,
      // has an arcade up there. Mini games pay more
      upgrades: [
        { own: 1, name: "One small slice", joke: "One giant leap for lunch", cost: 10_000_000_000_000, times: 5, gamePercent: 10 },
        { own: 10, name: "Zero gravity toppings", joke: "The olives are up there somewhere", cost: 80_000_000_000_000, times: 5, gamePercent: 10 },
        { own: 25, name: "Dark side kitchen", joke: "Extra crispy", cost: 1_200_000_000_000_000, times: 4, gamePercent: 20 },
        { own: 50, name: "Owns the high tide", joke: "The beach has asked you to stop", cost: 60_000_000_000_000_000, times: 6, gamePercent: 35 },
      ]
    },

    {
      id: "parallel",
      name: "Parallel pizzeria",
      joke: "It's you, but with a better oven",
      cost: 50_000_000_000_000,
      perSecond: 250_000_000,
      // brings in more of everyone. Each one makes your mascots bake more
      upgrades: [
        { own: 1, name: "Portal in the pantry", joke: "It was behind the flour", cost: 200_000_000_000_000, times: 6, mascotBoost: 1 },
        { own: 10, name: "Evil twin", joke: "Puts pineapple on everything", cost: 1_600_000_000_000_000, times: 3, mascotBoost: 1 },
        { own: 25, name: "Infinite menu", joke: "The waiter is still reading it", cost: 25_000_000_000_000_000, times: 3, mascotBoost: 2 },
        { own: 50, name: "Every pizza at once", joke: "Past, present and pepperoni", cost: 400_000_000_000_000_000, times: 4, mascotBoost: 2 },
      ]
    },
  ]
};
