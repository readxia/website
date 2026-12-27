/* Pizza Clicker settings: every name, joke and number in the game.
   Change something, save this file, then refresh the game page to see it.

   - Keep the "quotes" around words and the comma at the end of each line.
   - No commas inside numbers: write 14000 or 14_000, never 14,000.
   - Don't change an id, and keep upgrades in the same order. Saved games use both to
     remember what someone bought.
   - To add a helper or a click upgrade, copy a whole { ... } block and give it a new id.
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
  luckyTimes: 10,          // what a lucky click multiplies by, once an upgrade starts them

  /* ---------------- words around the game ---------------- */

  words: {
    unit: "pizzas",
    perSecond: "per second",
    miniGamesTitle: "Mini games",
    upgradesTitle: "Upgrades",
    helpersTitle: "Helpers",
    mysteryName: "???",
    mysteryJoke: "Keep baking",
    welcomeBack: "Welcome back! Your helpers baked {n} pizzas while you were gone.",   // {n} is the number
    delivery: "Delivery! +{n}",
    lucky: "Lucky! +{n}",
    play: "Play",
    needsMouse: "Needs a computer and a mouse",
    miniGamePaid: "You earned {n} pizzas!",
    savesNote: "Saves by itself in this browser.",
    startOver: "start over",
    startOverSure: "erase everything? click again",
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
     An average round pays miniGameReward times what someone would earn by clicking the
     pizza nonstop for the same amount of time. A better round pays more, a worse one less.

     averageHits: how many hits count as an average round. Lower it to pay more per hit. */

  miniGameReward: 2,       // 2 = twice as much as clicking
  focusedClicks: 6,        // clicks per second from someone clicking nonstop

  miniGames: [
    {
      id: "aim",
      type: "aim",
      mode: "grid",        // three pizzas on a grid, like Gridshot
      name: "Aim trainer",
      joke: "Warm up before you queue",
      cost: 10_000,
      pays: "Every pizza you hit pays {n}",
      averageHits: 45,
      seconds: 30,         // length of a round
      targets: 3,          // pizzas on screen at once
      columns: 5,          // size of the grid they pop up in
      rows: 5,
      targetSize: 1        // 1.5 = 50% bigger, 0.5 = half the size
    },

    {
      id: "heads",
      type: "aim",
      mode: "random",      // head-sized pizzas anywhere on the wall
      name: "Headshots only",
      joke: "Personal pan pizzas",
      cost: 100_000,
      pays: "Every pizza you hit pays {n}",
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
      name: "Pizza tracking",
      joke: "I've got you in my slices",
      cost: 1_000_000,
      pays: "Every shot that lands pays {n}",
      averageHits: 54,     // out of 270 shots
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
