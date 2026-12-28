/* Pizza Clicker settings: every name, joke and number in the game.
   Change something, save this file, then refresh the game page to see it.

   - Keep the "quotes" around words and the comma at the end of each line.
   - No commas inside numbers: write 14000 or 14_000, never 14,000.
   - Don't change an id, and keep upgrades in the same order. Saved games use both to
     remember what someone bought.
   - To add a helper or a click upgrade, copy a whole { ... } block and give it a new id.
   - Pictures are in assets/pizza, named after the id: finger.svg is the Extra finger, and
     finger-1.svg to finger-4.svg are its upgrades in order. Replace a file to change one,
     or add picture: "assets/my-photo.webp" to anything to use a different file.
   - finger-look-1.svg to finger-look-4.svg are what an Extra finger turns into once each of
     its upgrades is bought. The latest one shows. A helper with its own picture keeps it.
*/
window.PIZZA_SETTINGS = {

  /* ---------------- pace of the whole game ---------------- */

  pizzasPerClick: 1,       // what a click is worth at the very start
  priceGrowth: 1.15,       // each helper costs this much more than the last one (1.15 = 15% more)
  revealAt: 0.5,           // things show up once you've baked this much of their cost (0.5 = half)
  upgradesShown: 4,        // most upgrades listed at once, cheapest first
  awayHours: 8,            // helpers keep baking this long after someone leaves
  awaySpeed: 1,            // how fast they bake while away (1 = full speed, 0.5 = half, 0 = not at all)
  deliveryEvery: 120,      // seconds between deliveries, once an upgrade starts them
  fingersShown: 30,        // most Extra fingers drawn around the pizza
  helpersShown: 10,        // most of each other helper drawn under it
  bounce: 0.04,            // how much the pizza bounces when helpers bake (0.04 = 4%, 0 = never)
  luckyTimes: 10,          // what a lucky click multiplies by, once an upgrade starts them

  /* ---------------- music and sounds ----------------
     While a music line is blank "", the game plays its own built-in tune.
     To use your own file, put it in the assets folder and write where it is, like
     "assets/music/dinner.mp3". Everyone who visits will hear it, so use music that's
     yours or that you have permission to use. */

  sound: {
    mainMusic: "",
    miniGameMusic: "",
    musicVolume: 0.35,     // 0 = silent, 1 = full
    effectsVolume: 0.5,    // the ding
    gunVolume: 0.4,        // each shot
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
      pizzasTab: "Pizzas",
      about: "Most pizzas baked, all time",
      aboutGame: "Most hits in one round",
      rank: "#{n} of {all} on the leaderboard",
      join: "Join",
      joinNote: "Everyone can see your pizzeria's name and score, so don't use your real name.",
      nameHint: "Pizzeria name",
      leave: "leave the leaderboard",
      close: "Close",
      empty: "Nobody's here yet. First place is yours.",
      notRanked: "Play a round to get on this one.",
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
    tabs: { pizzeria: "Pizzeria", treasury: "Treasury", explorer: "Explorer" },
    unit: "pizzas",
    unitOne: "pizza",
    owned: "owned",
    perSecond: "per second",
    miniGamesTitle: "Pizza Arcade",
    upgradesTitle: "Upgrades",
    helpersTitle: "Helpers",
    boughtTitle: "Upgrades you own",
    boughtCount: "{n} of {all}",
    mysteryName: "???",
    mysteryJoke: "Keep baking",
    welcomeTitle: "Welcome back!",
    welcomeBack: "Your helpers baked {n} pizzas while you were gone.",   // {n} is the number
    welcomeButton: "Back to work",
    delivery: "Delivery! +{n}",
    lucky: "Lucky! +{n}",
    play: "Play",
    needsMouse: "Needs a mouse or a touch screen",
    miniGamePaid: "You earned {n} pizzas!",
    savesNote: "Saves by itself in this browser.",
    startOver: "start over",
    startOverTitle: "Close the pizzeria?",
    startOverSure: "This erases your {n} pizzas and everything else you have, except your pizzeria's name. It can't be undone.",   // {n} is the number
    startOverYes: "Erase everything",
    startOverNo: "Keep baking",
    startedOver: "Back to zero."
  },

  /* ---------------- click upgrades ----------------
     Each can be bought once.
     times:   multiplies what a click is worth (2 = double)
     percent: each click also earns this % of your pizzas per second
     Use either one, or both. */

  clickUpgrades: [
    { id: "click1", name: "PRO X3 SUPERSTRIKE", joke: "Clicks are worth twice as much", cost: 100, times: 2 },
    { id: "click2", name: "Artisan Mousepad", joke: "Clicks are worth twice as much", cost: 1500, times: 2 },
    { id: "click3", name: "140ms reaction speed", joke: "Clicks also earn 2% of your per second", cost: 30_000, percent: 2 },
    { id: "click4", name: "Gamer reflexes", joke: "Clicks earn another 3% of your per second", cost: 2_000_000, percent: 3 },
    { id: "click5", name: "Pure aura", joke: "Clicks earn another 5% of your per second", cost: 100_000_000, percent: 5 },
  ],

  /* ---------------- mini games ----------------
     Bought once, then played as often as you like.
     Rounds pay in minutes of baking: everything the helpers make, plus clicking nonstop.
     So they stay worth playing however big the pizzeria gets. Every hit pays the same.

     rewardMinutes: minutes of baking an average round pays. Pricier games pay more.
     averageHits:   how many hits count as an average round. Someone who gets 2.5 times
                    that (125, 75 and 130, a top 5% player) earns 2.5 times as much. */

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
      rewardMinutes: 1,
      averageHits: 50,
      seconds: 30,         // length of a round
      targets: 3,          // pizzas on screen at once
      columns: 5,          // size of the grid they pop up in
      rows: 5,
      targetSize: 1.2      // 1.5 = 50% bigger, 0.5 = half the size
    },

    {
      id: "heads",
      type: "aim",
      mode: "random",      // head-sized pizzas anywhere on the wall
      name: "Headshots Only",
      joke: "Test your pizza accuracy!",
      cost: 100_000,
      pays: "Every pizza you hit pays {n}",
      rewardMinutes: 1.5,
      averageHits: 30,
      seconds: 30,
      targets: 5,
      width: 10,           // the part of the wall they show up on, in meters
      height: 4.5,
      targetSize: 0.35
    },

    {
      id: "track",
      type: "aim",
      mode: "track",       // hold to shoot, and follow a strafing head
      name: "Pizza Tracking",
      joke: "Tactical visor for pizzas!",
      cost: 1_000_000,
      pays: "Every shot that lands pays {n}",
      rewardMinutes: 2.5,
      averageHits: 52,     // out of 270 shots
      seconds: 30,
      shotsPerSecond: 9,
      moveSpeed: 5.5,      // meters per second
      turnTime: 0.1,       // seconds to get up to full speed
      jumpEvery: 3.5,      // seconds between jumps, on average
      jumpHeight: 1,       // meters
      jumpTime: 0.8,       // seconds in the air
      headHeight: 1.65,    // meters off the ground, like the head of someone standing
      targetSize: 0.6
    },
  ],

  /* ---------------- pizza compactor and treasury ----------------
     Buying the compactor once opens the treasury. It turns pizzas into keys, one at a
     time, and keys open chests. A chest holds a character or some golden pizzas.
     Chances are in %. Every chest shares the same counts towards a guaranteed character, so
     nothing is lost by switching chests. sharedPity: false gives each chest its own count.

     The player picks a team. Only the team dances by the pizza and uses its abilities.
     bakes is how much of your helpers' speed each level adds. A 5 star at level 10 adds 50%.
     Every 5 star also has a power of their own. start is how strong it is at level 1, and
     level is what each level after that adds. The kinds, all in % unless it says otherwise:
       games     mini games pay more (100 = twice as much)
       clicks    clicks are worth more (400 = 5 times as much). Doesn't change what mini games pay
       bakes     helpers bake more, on top of bakes below
       lucky     more clicks are lucky
       away      helpers bake more while the player's away
       delivery  more seconds of baking in every delivery
       keys      the compactor takes less time (keep it under 90)
     Two of the same kind add up.
     A level is one copy of the character.

     Pictures are assets/pizza/characters/<id>.svg, drawn by tools/draw-characters.py.
     Don't change an id: saved games use it to remember who someone has. */

  treasury: {
    compactor: {
      id: "compactor",
      name: "Pizza compactor",
      joke: "Please keep fingers clear, extra ones included",
      effect: "Opens the treasury. Crushes pizzas into keys",
      cost: 250_000_000
    },
    pizzasPerKey: 10_000_000,
    secondsPerKey: 10,         // how long the compactor takes for each key

    fiveStar: 0.6,             // % chance of a 5 star from any chest
    fiveStarBy: 100,           // a 5 star is certain by this many chests
    risesFrom: 84,             // from this chest on, the 5 star chance climbs...
    risesBy: 6,                // ...by this many % with every chest
    fourStar: 5.1,             // % chance of a 4 star
    fourStarBy: 10,            // a 4 star or better is certain by this many chests
    limitedChance: 50,         // % chance it's the chest's own character. After a miss, the next one is certain
    sharedPity: true,

    goldenFrom: 1,             // golden pizzas when it isn't a character
    goldenTo: 10,
    maxCopies: 10,             // copies of a character you can have
    extraCopyGolden: 100,      // golden pizzas for a copy after that

    bakes: { 5: 5, 4: 1 },     // % of your helpers' speed each level adds, by stars
    teamSize: 4,               // how many characters can be on the team

    // in every chest. These are who you get when the 50/50 is lost
    standard: {
      five: [
        { id: "diavola", name: "Diavola", about: "Extra spicy, zero apologies", power: { kind: "lucky", start: 2, level: 0.2 } },
        { id: "quattro", name: "Quattro", about: "Four cheeses, one spotlight", power: { kind: "games", start: 25, level: 3 } },
        { id: "burrata", name: "Burrata", about: "Soft on the inside, softer on the outside", power: { kind: "away", start: 50, level: 10 } },
        { id: "napoli", name: "Captain Napoli", about: "Has never once been lost at sea, officially", power: { kind: "delivery", start: 10, level: 2 } },
        { id: "calzone", name: "Don Calzone", about: "Knows how to fold, never does", power: { kind: "keys", start: 20, level: 3 } },
      ],
      four: [
        { id: "pepper", name: "Pepper Rooney", about: "Everyone's first choice" },
        { id: "bianca", name: "Bianca", about: "No red sauce, no regrets" },
        { id: "marinara", name: "Marinara", about: "Goes with everything, answers to no one" },
        { id: "anchovy", name: "Anchovy", about: "You didn't order her. She came anyway" },
        { id: "ricotta", name: "Ricotta", about: "Light, fluffy, sold out" },
        { id: "pina", name: "Piña", about: "Has heard your opinion about pineapple" },
        { id: "capri", name: "Capri", about: "Always just back from vacation" },
        { id: "calabria", name: "Calabria", about: "Leaves a burn, sends a rose" },
        { id: "focaccia", name: "Focaccia", about: "Was here before pizza was cool" },
        { id: "zola", name: "Zola", about: "An acquired taste, and she knows it" },
        { id: "romano", name: "Romano", about: "Aged to perfection" },
        { id: "sal", name: "Chef Sal", about: "Taste tests the taste tests" },
        { id: "stromboli", name: "Stromboli", about: "Could erupt at any moment" },
        { id: "oregano", name: "Oregano", about: "Sprinkles in, says nothing, leaves" },
        { id: "chicago", name: "Chicago", about: "Three inches deep, emotionally" },
      ]
    },

    // each chest's own characters
    chests: [
      {
        id: "royal",
        name: "Royal Crust Chest",
        color: "#d3202c",
        five: { id: "margherita", name: "Queen Margherita", about: "The first slice is always hers", power: { kind: "games", start: 100, level: 10 } },
        four: [
          { id: "mozza", name: "Mozza", about: "Stretches before every shift" },
          { id: "pomodora", name: "Pomodora", about: "Ripe, ready and a little saucy" },
          { id: "olivia", name: "Olivia", about: "The pit is a personality trait" },
          { id: "sircrust", name: "Sir Crust", about: "Sworn to protect the edge pieces" },
        ]
      },
      {
        id: "midnight",
        name: "Midnight Truffle Chest",
        color: "#8a5cf0",
        five: { id: "truffle", name: "Lady Truffle", about: "Found underground. Priced accordingly", power: { kind: "clicks", start: 400, level: 20 } },
        four: [
          { id: "porcini", name: "Porcini", about: "Only comes out after the rain" },
          { id: "balsamica", name: "Balsamica", about: "Dark, sweet and reduced" },
          { id: "fig", name: "Fig", about: "Runs the numbers and the room" },
          { id: "ristretto", name: "Ristretto", about: "Short, strong and up all night" },
        ]
      },
      {
        id: "garden",
        name: "Secret Garden Chest",
        color: "#35a566",
        five: { id: "basil", name: "Prince Basil", about: "Fresh every single morning", power: { kind: "bakes", start: 50, level: 5 } },
        four: [
          { id: "rosemary", name: "Rosemary", about: "Remembers your birthday and your order" },
          { id: "saffron", name: "Saffron", about: "Worth more than the whole menu" },
          { id: "rucola", name: "Rucola", about: "Peppery, and that's before coffee" },
          { id: "thyme", name: "Thyme", about: "Never on time" },
        ]
      },
    ],

    words: {
      opened: "The compactor is running. The treasury is open! Its tab is at the top of the page.",
      title: "The treasury",
      key: "key",
      keys: "keys",
      golden: "golden pizzas",
      goldenOne: "golden pizza",
      machine: "{n} pizzas make 1 key. Takes {time} each",
      make: "Make {n}",
      makeAll: "Make all",
      openChest: "Open {n}",
      needKeys: "You're {n} short.",                      // {n} is like "3 keys"
      needPizzas: "Not enough pizzas for that yet.",
      madeKeys: "Clunk. {n} on the way.",               // {n} is like "3 keys"
      queue: "{n} on the way. Next in {next}, all done in {all}",
      idle: "The compactor is empty. It keeps working while you're away.",
      takeBack: "Take back {n} pizzas",
      tookBack: "You got {n} pizzas back.",
      awayKeys: "The compactor finished {n}.",
      limited: "Limited",
      fiveIn: "5 star guaranteed within {n}",             // {n} is like "40 chests"
      fourIn: "4 star or better within {n}",
      chest: "chest",
      chests: "chests",
      even: "The next 5 star has a {chance}% chance to be {name}.",
      sure: "The next 5 star is guaranteed to be {name}.",
      info: "Characters and odds",
      crew: "Your characters",
      crewCount: "{n} of {all}",
      level: "Level {n}",
      notYet: "Not found yet",
      ability: "+{n}% baking",
      power: "Power: {power}",
      powers: {                                           // {n} is the number, {x} is how many times as much
        games: "mini games pay {x}\u00d7",
        clicks: "clicks are worth {x}\u00d7",
        bakes: "another +{n}% baking",
        lucky: "{n}% more clicks are lucky",
        away: "+{n}% baking while you're away",
        delivery: "deliveries bring {n} more seconds of baking",
        keys: "keys take {n}% less time",
      },
      // clicking a character
      perLevel: "Totals at each level (one copy = one level)",
      columns: ["Level", "Baking", "Power"],
      powerShort: { games: "{x}\u00d7", clicks: "{x}\u00d7", bakes: "+{n}%", lucky: "{n}%", away: "+{n}%", delivery: "{n}s", keys: "-{n}%" },
      atOne: "At level 1:",
      atNow: "Right now, at level {n}:",
      copies: "{n} of {max} copies found",
      everyChest: "Found in every chest",
      afterMax: "Every copy after level {max} turns into {n}.",       // {n} is like "100 golden pizzas"
      close: "Close",
      team: "Your team",
      pickTeam: "Choose your team",
      teamNote: "Only your team dances by the pizza and uses its abilities. Tap someone to add or remove them.",
      teamFull: "Your team is full. Take someone out first.",
      onTeam: "On your team",
      emptySpot: "Empty spot",
      nobody: "Open a chest to find your first character.",
      isNew: "New!",
      levelUp: "Level {n}!",
      maxed: "Already level {max}: +{n}",                 // {n} is like "100 golden pizzas"
      skip: "Tap to skip",
      results: "You got",
      again: "Open {n} more",
      done: "Done",
      standardFive: "Standard 5 stars, in every chest",
      standardFour: "Standard 4 stars, in every chest",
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
       awaySpeed: 25         helpers bake 25% faster while someone's away
       deliverySeconds: 15   each delivery brings 15 more seconds' worth of pizzas
       deliverySooner: 40    40 seconds less between deliveries
       luckyChance: 3        3% more clicks are lucky
       luckyTimes: 10        lucky clicks are worth 10x more than before (10x becomes 20x) */

  helpers: [
    {
      id: "finger",
      aroundPizza: true,   // drawn in a ring around the pizza instead of under it
      name: "Extra finger",
      joke: "Clicks so you don't have to",
      cost: 15,
      perSecond: 0.1,
      // makes your clicks stronger. More fingers, better clicks
      upgrades: [
        { own: 5, name: "Finger guns", joke: "Pew pew", cost: 200, clickAdd: 0.1 },
        { own: 20, name: "Double jointed", joke: "Please stop showing people", cost: 6000, clickAdd: 0.2 },
        { own: 50, name: "Piano lessons", joke: "Mom was right", cost: 400_000, clickPercent: 0.03 },
        { own: 100, name: "High five", joke: "It takes 100 fingers to do it properly", cost: 250_000_000, clickPercent: 0.05 },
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
        { own: 5, name: "Extra boba", joke: "Chewing builds character", cost: 25_000, boostAll: 0.2 },
        { own: 15, name: "100% sugar", joke: "No regrets until 3am", cost: 250_000, boostAll: 0.3 },
        { own: 30, name: "Liter size", joke: "It comes with a handle", cost: 8_000_000, boostAll: 0.4 },
        { own: 60, name: "Buy one get one", joke: "So you bought sixty", cost: 900_000_000, boostAll: 0.5 },
      ]
    },

    {
      id: "konbini",
      name: "Konbini",
      joke: "Open 24 hours, always stocked",
      cost: 14_000,
      perSecond: 55,
      // works the night shift. Best if you leave and come back
      upgrades: [
        { own: 10, name: "Night shift", joke: "The door jingle never stops", cost: 350_000, times: 1.5, awayHours: 4 },
        { own: 20, name: "Hot snacks", joke: "You know the ones", cost: 2_000_000, times: 1.5, awaySpeed: 25 },
        { own: 35, name: "One on every corner", joke: "And one across from that one", cost: 30_000_000, times: 4, awayHours: 8 },
        { own: 60, name: "Never closes", joke: "Nobody remembers where the key is", cost: 2_000_000_000, times: 8, awaySpeed: 75 },
      ]
    },

    {
      id: "factory",
      name: "Pizza factory",
      joke: "Smells incredible for miles",
      cost: 160_000,
      perSecond: 300,
      // buys in bulk. Makes every helper cheaper
      upgrades: [
        { own: 5, name: "Coupon drawer", joke: "Most of them expired in 2009", cost: 3_000_000, discount: 3 },
        { own: 15, name: "Wholesale cheese", joke: "Sold by the pallet", cost: 20_000_000, discount: 4 },
        { own: 30, name: "Knows a guy", joke: "Don't ask about the pepperoni", cost: 250_000_000, discount: 5 },
        { own: 50, name: "Owns the tomatoes", joke: "All of them", cost: 8_000_000_000, discount: 8 },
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
        { own: 5, name: "First departure", joke: "Leaves on the dot", cost: 25_000_000, deliverySeconds: 15 },
        { own: 15, name: "Dining car", joke: "The whole car is ovens", cost: 150_000_000, deliverySeconds: 20 },
        { own: 30, name: "Express line", joke: "Skips all the small stations", cost: 1_500_000_000, deliverySooner: 40 },
        { own: 50, name: "Zero delays", joke: "They still apologize", cost: 40_000_000_000, deliverySeconds: 40, deliverySooner: 20 },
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
        { own: 5, name: "Membership card", joke: "The photo is terrible", cost: 300_000_000, packBoost: 2 },
        { own: 10, name: "Free samples", joke: "Going around twice is allowed", cost: 900_000_000, packBoost: 2 },
        { own: 25, name: "Giant parking lot", joke: "At least 5 times the size of the store", cost: 9_000_000_000, packBoost: 2 },
        { own: 50, name: "Executive member", joke: "2% back, 100% power", cost: 350_000_000_000, packBoost: 3 },
      ]
    },

    {
      id: "doormat",
      name: "Sick doormat",
      joke: "Nobody knows how it makes pizzas",
      cost: 400_000_000,
      perSecond: 60_000,
      // is just lucky. Some of your clicks are suddenly worth a lot more
      upgrades: [
        { own: 1, name: "Wipe your feet", joke: "Something happened when you did", cost: 2_000_000_000, luckyChance: 3 },
        { own: 5, name: "Ancient barrel", joke: "It was under the mat the whole time", cost: 6_000_000_000, luckyTimes: 10 },
        { own: 15, name: "Welcome home", joke: "The mat means it", cost: 30_000_000_000, luckyChance: 2 },
        { own: 30, name: "Bonus stage", joke: "Nobody knows how you got here", cost: 300_000_000_000, luckyTimes: 20 },
      ]
    },
  ]
};
