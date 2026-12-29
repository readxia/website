/* The Deliverer's settings: every item, place, enemy, joke and number in that part of Pizza Clicker.
   Change something, save this file, then refresh the game page to see it.

   - The same rules as pizza-settings.js: keep the "quotes" and the commas, and never change an id.
   - Each mascot's accuracy, health, dexterity and luck are next to their name in pizza-settings.js.
   - The map itself is in deliverer-map.js, drawn with letters. You can edit it by hand.
   - Pictures are in assets/pizza/deliverer, named after the id: gas-bucket.svg, suburb.svg and so on.
*/
if (window.PIZZA_SETTINGS) window.PIZZA_SETTINGS.deliverer = {

  machineCost: 1000,       // golden pizzas for the golden pizza machine, which opens the tab

  /* ---------------- the trip ---------------- */
  gas: 10,                 // how much a mascot carries without any buckets or bags. A step uses 1 of each
  pizzas: 10,
  sight: 2,                // how many squares around the mascot are revealed
  stepEvery: 130,          // ms between steps while an arrow key is held

  /* ---------------- what the stats do (each is 0 to 10) ---------------- */
  baseHealth: 40,          // health with a health stat of 0...
  healthEach: 8,           // ...and this much more for each point
  baseAccuracy: 68,        // % of attacks that hit with an accuracy stat of 0, before the enemy dodges...
  accuracyEach: 3,         // ...and this much more for each point
  dexterityEach: 4,        // % of enemy attacks dodged for each point
  luckGolden: 6,           // % more golden pizzas found for each point
  luckItems: 4,            // % more chance of finding an item for each point

  /* ---------------- fighting ---------------- */
  eatHeals: 20,            // health from eating a pizza
  eatEvery: 5,             // seconds before you can eat again
  fists: { id: "fists", name: "Bare hands", damage: 1, every: 2 },     // always there, so nobody is ever stuck

  itemChance: 35,          // % chance of finding an item after a battle that isn't the last one
  goodItems: 2,            // items at the very end of a place. Luck can add one more

  // How tough a place is depends on how many steps it is from home.
  // hp and damage are what a normal enemy has there, golden is what a battle pays (3x for the last one)
  tiers: [
    { upTo: 14, hp: 20, damage: 5, golden: [5, 12] },
    { upTo: 32, hp: 48, damage: 7, golden: [10, 25] },
    { upTo: 54, hp: 95, damage: 10, golden: [20, 50] },
    { upTo: 999, hp: 150, damage: 13, golden: [40, 90] }
  ],
  deeper: 15,              // % more health for enemies with every battle deeper into a place
  dungeonTier: { hp: 230, damage: 16, golden: [120, 220] },

  /* ---------------- backpacks: how much weight you can carry. Kept forever, even if you don't make it ---------------- */
  backpacks: [
    { name: "Just pockets", carries: 10, cost: 0 },
    { name: "School backpack", carries: 16, cost: 150 },
    { name: "Hiking backpack", carries: 24, cost: 450 },
    { name: "Delivery backpack", carries: 34, cost: 1100 },
    { name: "Bigger on the inside", carries: 48, cost: 2600 }
  ],

  /* ---------------- items ----------------
     cost:   golden pizzas in the machine. Without one it can only be found
     sells:  what the machine pays for it. Without one it's half the cost
     weight: how much of the backpack it takes up
     from:   found from this tier of place on (1 to 4)

     gas / pizzas:    carries this many more
     damage + every:  a weapon. Damage per hit, and seconds until it can be used again. One of each per trip
     wear + health:   armor. Extra health. Only the best one on your "hands", "head" and "body" counts
     heals / throws:  used up in one go. Health back, or damage that never misses
     cooldown:        seconds before the next one of those */
  items: [
    { id: "gas-bucket", name: "Gas bucket", joke: "Technically a bucket", cost: 40, weight: 3, gas: 10, from: 1 },
    { id: "jerry-can", name: "Jerry can", joke: "Jerry would like it back", cost: 160, weight: 6, gas: 25, from: 2 },
    { id: "pizza-bag", name: "Pizza bag", joke: "Smells like every pizza before", cost: 40, weight: 2, pizzas: 10, from: 1 },
    { id: "thermal-bag", name: "Thermal bag", joke: "Keeps them hot, keeps you sweaty", cost: 160, weight: 5, pizzas: 25, from: 2 },

    { id: "water-bottle", name: "Water bottle", joke: "Hydration is a weapon. Not a good one", cost: 15, weight: 1, heals: 30, cooldown: 8, from: 1 },
    { id: "first-aid", name: "First aid kit", joke: "Mostly stickers", cost: 60, weight: 2, heals: 90, cooldown: 12, from: 2 },
    { id: "hot-sauce", name: "Hot sauce", joke: "Aim for the eyes", cost: 30, weight: 1, throws: 25, cooldown: 6, from: 1 },

    { id: "plastic-knife", name: "Plastic knife", joke: "Free with any order", cost: 20, weight: 1, damage: 2, every: 2, from: 1 },
    { id: "metal-fork", name: "Metal fork", joke: "The dishwasher is missing one", cost: 45, weight: 2, damage: 4, every: 3, from: 1 },
    { id: "pizza-cutter", name: "Pizza cutter", joke: "Rolls for damage", cost: 120, weight: 3, damage: 7, every: 4, from: 2 },
    { id: "frying-pan", name: "Frying pan", joke: "Makes the sound you're thinking of", cost: 240, weight: 5, damage: 11, every: 5, from: 2 },
    { id: "rolling-pin", name: "Rolling pin", joke: "Grandma's favorite", cost: 380, weight: 5, damage: 16, every: 6, from: 3 },
    { id: "pizza-peel", name: "Pizza peel", joke: "It's basically an oar", cost: 600, weight: 6, damage: 23, every: 7, from: 3 },
    { id: "mezzaluna", name: "Mezzaluna", joke: "Two handles, no regrets", sells: 250, weight: 3, damage: 8, every: 2.5, from: 3 },
    { id: "meteor-stone", name: "Meteor pizza stone", joke: "Still warm from space", sells: 500, weight: 7, damage: 45, every: 10, from: 4 },

    { id: "oven-mitts", name: "Oven mitts", joke: "Now you're untouchable, briefly", cost: 50, weight: 1, wear: "hands", health: 12, from: 1 },
    { id: "colander", name: "Colander helmet", joke: "Breathable", cost: 90, weight: 2, wear: "head", health: 20, from: 1 },
    { id: "apron", name: "Leather apron", joke: "Wipes clean", cost: 130, weight: 3, wear: "body", health: 35, from: 2 },
    { id: "box-armor", name: "Pizza box armor", joke: "Corrugated for your safety", cost: 350, weight: 5, wear: "body", health: 65, from: 3 },
    { id: "iron-apron", name: "Cast iron apron", joke: "Do not swim", sells: 450, weight: 8, wear: "body", health: 120, from: 4 },

    // only good for selling
    { id: "silver-spoon", name: "Silver spoon", joke: "Somebody was born with this", sells: 25, weight: 1, from: 1 },
    { id: "garden-gnome", name: "Garden gnome", joke: "He saw everything", sells: 60, weight: 3, from: 1 },
    { id: "briefcase", name: "Locked briefcase", joke: "Ticking is probably normal", sells: 140, weight: 4, from: 2 },
    { id: "oil-painting", name: "Oil painting", joke: "The eyes follow the pizza", sells: 280, weight: 6, from: 3 }
  ],

  /* ---------------- places ----------------
     letter:  what it is on the map in deliverer-map.js
     battles: how many, 3 at most
     loot:    what can be found inside. Good is for the end
     enemies: hp and damage multiply the tier's numbers. every: seconds between attacks. dodge: % of your attacks they dodge */
  places: [
    {
      id: "suburb", letter: "s", name: "Suburb house", color: "#6fae5c", battles: 2,
      story: "The lawn is perfect. The lights are off. The doorbell plays a song you half remember.",
      loot: ["silver-spoon", "water-bottle", "plastic-knife", "metal-fork", "oven-mitts", "pizza-bag"],
      good: ["garden-gnome", "gas-bucket", "pizza-bag", "colander", "metal-fork", "pizza-cutter"],
      enemies: [
        { id: "neighbor", name: "Way too friendly neighbor", attack: "firm handshake", hp: 1, damage: 1, every: 3, dodge: 5 },
        { id: "grandma", name: "Somebody's grandma", attack: "slipper", hp: 0.8, damage: 0.6, every: 1.8, dodge: 15 }
      ]
    },
    {
      id: "apartment", letter: "a", name: "Apartments", color: "#c98a4a", battles: 3,
      story: "Every buzzer has the same name on it. The elevator only goes down.",
      loot: ["water-bottle", "hot-sauce", "plastic-knife", "metal-fork", "silver-spoon"],
      good: ["pizza-bag", "gas-bucket", "colander", "pizza-cutter", "frying-pan", "thermal-bag"],
      enemies: [
        { id: "landlord", name: "The landlord", attack: "late fee", hp: 1.2, damage: 1.2, every: 3.6, dodge: 0 },
        { id: "roommate", name: "Roommate nobody invited", attack: "thrown dishes", hp: 0.9, damage: 0.8, every: 2.4, dodge: 10 },
        { id: "neighbor", name: "Upstairs neighbor", attack: "stomp", hp: 1, damage: 1, every: 3, dodge: 5 }
      ]
    },
    {
      id: "mansion", letter: "m", name: "Mansion", color: "#9a7bd0", battles: 3,
      story: "Forty bedrooms, one pizza. The butler already knows your name.",
      loot: ["silver-spoon", "silver-spoon", "first-aid", "briefcase", "hot-sauce"],
      good: ["oil-painting", "briefcase", "mezzaluna", "box-armor", "rolling-pin", "iron-apron"],
      enemies: [
        { id: "butler", name: "The butler", attack: "silver tray", hp: 1, damage: 1.1, every: 2.6, dodge: 20 },
        { id: "heir", name: "Ninth in line", attack: "polo mallet", hp: 1.1, damage: 1.3, every: 3.4, dodge: 5 },
        { id: "guard", name: "Private security", attack: "flashlight", hp: 1.4, damage: 1, every: 3, dodge: 0 }
      ]
    },
    {
      id: "crack", letter: "c", name: "Crack house", color: "#8d8a72", battles: 2,
      story: "The windows are boarded up from the inside. They ordered eleven pizzas.",
      loot: ["hot-sauce", "gas-bucket", "plastic-knife", "metal-fork", "water-bottle"],
      good: ["jerry-can", "pizza-cutter", "briefcase", "frying-pan", "garden-gnome"],
      enemies: [
        { id: "lookout", name: "The lookout", attack: "sucker punch", hp: 0.9, damage: 0.9, every: 2, dodge: 20 },
        { id: "bigdoor", name: "Guy who is also the door", attack: "slam", hp: 1.6, damage: 1.7, every: 4.5, dodge: 0 }
      ]
    },
    {
      id: "school", letter: "S", name: "School", color: "#d8a23a", battles: 3,
      story: "It's Sunday. Every light is on and the bell won't stop.",
      loot: ["water-bottle", "plastic-knife", "metal-fork", "pizza-bag", "hot-sauce"],
      good: ["thermal-bag", "colander", "apron", "rolling-pin", "frying-pan"],
      enemies: [
        { id: "janitor", name: "The janitor", attack: "wet mop", hp: 1.1, damage: 1, every: 2.8, dodge: 10 },
        { id: "lunchlady", name: "Lunch lady", attack: "mystery meat", hp: 1.2, damage: 1.2, every: 3.4, dodge: 0 },
        { id: "principal", name: "The principal", attack: "detention", hp: 1, damage: 1.5, every: 4, dodge: 5 }
      ]
    },
    {
      id: "hospital", letter: "h", name: "Hospital", color: "#5fb8c4", battles: 3,
      story: "The waiting room is full of mannequins. One of them blinked.",
      loot: ["water-bottle", "first-aid", "first-aid", "oven-mitts"],
      good: ["first-aid", "apron", "thermal-bag", "box-armor", "mezzaluna"],
      enemies: [
        { id: "surgeon", name: "Unlicensed surgeon", attack: "second opinion", hp: 0.9, damage: 1.4, every: 3, dodge: 10 },
        { id: "nurse", name: "Night nurse", attack: "clipboard", hp: 1, damage: 0.7, every: 1.8, dodge: 15 },
        { id: "patient", name: "Patient zero", attack: "sneeze", hp: 1.4, damage: 1, every: 3.2, dodge: 0 }
      ]
    },
    {
      id: "office", letter: "o", name: "Office building", color: "#7f93b8", battles: 3,
      story: "Floor 13 ordered a pizza. The building has twelve floors.",
      loot: ["water-bottle", "briefcase", "metal-fork", "hot-sauce"],
      good: ["briefcase", "jerry-can", "pizza-peel", "box-armor", "rolling-pin", "meteor-stone"],
      enemies: [
        { id: "intern", name: "The intern", attack: "hot coffee", hp: 0.8, damage: 0.7, every: 1.6, dodge: 15 },
        { id: "manager", name: "Middle manager", attack: "quick sync", hp: 1.2, damage: 1.1, every: 3, dodge: 5 },
        { id: "guard", name: "Lobby security", attack: "lanyard", hp: 1.4, damage: 1, every: 3, dodge: 0 }
      ]
    }
  ],

  /* ---------------- the mystery dungeons ----------------
     Four battles each, in this order. harder multiplies the enemies' health and damage.
     The number is its place on the map */
  dungeons: [
    {
      letter: "1", name: "The Grease Trap", harder: 0.85, color: "#6b8f2f",
      story: "A drain cover in the middle of a field. Something down there is still hungry.",
      enemies: [
        { id: "ratking", name: "Rat in a tiny crown", attack: "royal bite", hp: 0.8, damage: 0.6, every: 1.8, dodge: 15 },
        { id: "sludge", name: "Sludge cook", attack: "ladle", hp: 1.2, damage: 1.1, every: 3.2, dodge: 0 },
        { id: "bigdoor", name: "The plunger", attack: "plunge", hp: 1.1, damage: 1.3, every: 3.4, dodge: 5 },
        { id: "greaselord", name: "The Grease Lord", attack: "deep fry", hp: 1.7, damage: 1.4, every: 3, dodge: 5 }
      ]
    },
    {
      letter: "2", name: "The Frozen Aisle", harder: 0.95, color: "#58a9d6",
      story: "A freezer door standing alone in the trees. The hum gets louder when you look at it.",
      enemies: [
        { id: "frostclerk", name: "Frostbitten clerk", attack: "price check", hp: 1, damage: 0.9, every: 2.4, dodge: 10 },
        { id: "sludge", name: "Freezer burn", attack: "cold shoulder", hp: 1.2, damage: 1.1, every: 3, dodge: 0 },
        { id: "guard", name: "Loss prevention", attack: "receipt check", hp: 1.4, damage: 1.1, every: 2.8, dodge: 5 },
        { id: "icequeen", name: "Queen of the Frozen Pizzas", attack: "best before", hp: 1.7, damage: 1.5, every: 3, dodge: 10 }
      ]
    },
    {
      letter: "3", name: "The Burnt Basement", harder: 1.05, color: "#e0632b",
      story: "Stairs going down, warm to the touch. Somebody forgot a pizza in 1987.",
      enemies: [
        { id: "charred", name: "Charred line cook", attack: "hot pan", hp: 1, damage: 1, every: 2.4, dodge: 10 },
        { id: "surgeon", name: "Health inspector", attack: "violation", hp: 1, damage: 1.5, every: 3.4, dodge: 15 },
        { id: "charred", name: "Smoke detector", attack: "beep", hp: 0.9, damage: 0.5, every: 1.2, dodge: 0 },
        { id: "ovenking", name: "The Oven That Never Cooled", attack: "preheat", hp: 1.9, damage: 1.7, every: 3.4, dodge: 0 }
      ]
    },
    {
      letter: "4", name: "The Last Topping", harder: 1.15, color: "#a04be0",
      story: "A pizza box the size of a house. It's open a crack. It's breathing.",
      enemies: [
        { id: "olive", name: "Olive nobody wanted", attack: "pit", hp: 1, damage: 0.8, every: 1.8, dodge: 20 },
        { id: "butler", name: "The waiter from before", attack: "the check", hp: 1.1, damage: 1.2, every: 2.6, dodge: 15 },
        { id: "sludge", name: "Living dough", attack: "rise", hp: 1.6, damage: 1.2, every: 3.2, dodge: 0 },
        { id: "darkchef", name: "The First Pizza Chef", attack: "secret recipe", hp: 2, damage: 1.7, every: 3, dodge: 10 }
      ]
    }
  ],

  words: {
    // on the treasury
    machineName: "Golden pizza machine",
    machineAbout: "A vending machine that only takes golden pizzas. It opens The Deliverer: send a mascot out into the world and see if they come back",
    machineOwned: "Plugged in and humming. It's on The Deliverer tab.",
    machineBuy: "Buy \u00b7 {n}",
    machineOpen: "Open The Deliverer",
    machineShort: "You need {n} more golden pizzas for the machine.",
    // the tab
    title: "The Deliverer",
    who: "1. Who's delivering?",
    whoNone: "You need a mascot first. Open some chests in the treasury.",
    pack: "2. Pack their bag",
    packAbout: "Tap an item to pack it, tap it in the bag to take it out. Whatever goes along is lost if they don't come back.",
    empty: "Nothing here yet. The golden pizza machine is right below.",
    bagEmpty: "Nothing packed. Brave.",
    shop: "Golden pizza machine",
    shopAbout: "Gas and pizzas are filled up for free. Everything else costs golden pizzas.",
    inventory: "Your inventory",
    deliver: "Deliver",
    resume: "Continue the delivery",
    tooHeavy: "That doesn't fit. Get a bigger backpack or leave something at home.",
    onePerTrip: "One of each weapon per trip.",
    cantAfford: "Not enough golden pizzas for that.",
    progress: "{map}% of the map explored \u00b7 {safe}",
    black: "Black matter pizzas",
    blackAbout: "Four mystery dungeons are hidden out there. Each one has a black matter pizza at the bottom.",
    blackAll: "All four black matter pizzas are yours. Something opened: look at the tabs.",
    // the trip
    home: "Home",
    welcomeHome: "{who} made it home!",
    homeNothing: "{who} went for a nice walk.",
    died: "{who} didn't make it.",
    starvedGas: "Out of gas, in the middle of nowhere.",
    starvedPizza: "No more pizzas. The hunger won.",
    beaten: "{enemy} was too much.",
    gaveUp: "{who} sat down and didn't get up again.",
    lostAll: "Everything they carried is gone, and so is what they found.",
    haven: "Safe haven: {place}. Gas, pizzas and health are full again.",
    lowSteps: "The nearest safe place you know is {n} steps away. You have {left}.",
    enter: "Ring the doorbell",
    enterDungeon: "Go down",
    enterAgain: "Go back in",
    beat: "{enemy} is out cold.",
    deeper: "Go deeper",
    leave: "Leave with the loot",
    leaveHungry: "You're out of gas or pizzas. Leaving now means not making it.",
    cleared: "{place} is clear! It's a safe haven from now on.",
    foundBlack: "You found a black matter pizza. Get it home!",
    tooFull: "{n} over what the backpack holds. Drop something."
  }
};
