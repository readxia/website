/* The Deliverer's settings: every item, place, enemy, joke and number in that part of Pizza Clicker.
   Change something, save this file, then refresh the game page to see it.

   - The same rules as pizza-settings.js: keep the "quotes" and the commas, and never change an id.
   - Each mascot's accuracy, health, dexterity and luck are next to their name in pizza-settings.js.
   - Deliveries are meant to be where most golden pizzas come from. Chests only pay enough to get started, so
     when prices here change, change what battles pay (tiers) and what things sell for along with them.
   - The map itself is in deliverer-map.js, drawn with letters. You can edit it by hand.
   - Pictures are in assets/pizza/deliverer, named after the id: gas-bucket.svg, suburb.svg and so on.
*/
if (window.PIZZA_SETTINGS) window.PIZZA_SETTINGS.deliverer = {

  machineCost: 1000,       // golden pizzas for the golden pizza machine, which opens the tab

  /* ---------------- the trip ---------------- */
  gas: 10,                 // how much a mascot carries without any buckets or bags. A step uses 1 of each
  pizzas: 10,
  pathSaves: 50,           // % less gas and pizzas that walking on a safe path takes
  sight: 2,                // how many squares around the mascot are revealed
  stepEvery: 130,          // ms between steps while an arrow key is held
  mapSharpness: 80,        // % of the screen's own sharpness the map is drawn in. Lower is quicker and blurrier

  /* ---------------- fighting ---------------- */
  eatHeals: 10,            // health from eating a pizza. Living yeast (below) makes it more
  walkHeals: 50,           // % of that for every pizza that's used up by walking
  eatEvery: 6,             // seconds before you can eat again
  weaponsUsed: 4,          // only this many of the strongest weapons in the bag are used in a battle
  fists: { id: "fists", name: "Bare hands", damage: 1, every: 2, accuracy: 95, crit: 3 },     // always used, on top of those

  // Hitting: the mascot's attack x the weapon's accuracy, plus a bit of luck, minus the enemy's dexterity (dodge).
  // Critical hits: the weapon's crit plus the mascot's luck. They always land, whatever the enemy's dexterity
  luckHits: 0.1,           // % more chance to hit for every point of luck
  luckCrits: 0.4,          // % more chance of a critical hit for every point of luck
  critTimes: 2,            // a critical hit does this many times the damage
  enemyCrit: 8,            // % of enemy hits that are critical. An enemy can have its own: crit: 20
  enemyCritTimes: 1.5,

  itemChance: 35,          // % chance of finding an item after a battle that isn't the last one
  goodItems: 2,            // items at the very end of a place. Luck can add one more
  oldItems: 2,             // things from more than this many tiers closer to home aren't found anymore, unless there's nothing else

  // How tough it is out there: the further from home, the worse it gets. away is in steps from home, and in
  // between two lines it grows little by little. hp and damage are what a normal enemy has there, golden is
  // what a battle pays (endTimes that for the last one). An item's "from" is one of these lines, counted from 1
  tiers: [
    { away: 5, hp: 20, damage: 9, golden: [90, 220] },
    { away: 20, hp: 50, damage: 11, golden: [220, 520] },
    { away: 35, hp: 130, damage: 16, golden: [850, 2000] },
    { away: 50, hp: 300, damage: 25, golden: [2500, 5500] },
    { away: 65, hp: 640, damage: 32, golden: [6500, 14_000] },
    { away: 90, hp: 1250, damage: 39, golden: [13_000, 28_000] }
  ],
  deeper: 15,              // % more health for enemies with every battle deeper into a place
  endTimes: 6,             // finishing a place pays this many times what a battle there does
  dungeonGolden: 4,        // the dungeons pay this many times more
  restGives: 50,           // % of the most gas and pizzas you can carry that a finished place gives, once per delivery
  restSeconds: 1.8,        // how long resting stays on screen. A click skips it

  /* ---------------- the moment before a battle ----------------
     The line about what happened stays for a bit, then it fades into the battle by itself.
     A click or the Enter key skips ahead */
  introSeconds: 1.4,       // this long...
  introPerLetter: 0.04,    // ...and this much more for every letter there is to read

  // what each enemy sounds like: screech, giggle, whisper, growl or moan. Anybody not in here moans.
  // If the line before the battle has a scream in it, there's a screech whoever it is
  noises: {
    screamer: "screech", twitcher: "screech", icequeen: "screech", ratking: "screech",
    neighbor: "giggle", grandma: "giggle", heir: "giggle", intern: "giggle", manager: "giggle",
    butler: "whisper", nurse: "whisper", surgeon: "whisper", landlord: "whisper", olive: "whisper", collector: "whisper",
    bigdoor: "growl", guard: "growl", janitor: "growl", lookout: "growl", greaselord: "growl", ovenking: "growl", charred: "growl"
  },

  /* ---------------- walking around ----------------
     Clearing a place draws a safe path to it from the nearest safe path, or from home. Nobody bothers you
     on one. Anywhere else, somebody might come out of the dark */
  wildChance: 5,         // % chance of that with every step...
  wildQuiet: 6,            // ...but never this many steps after the last time
  wildFrom: 4,             // and never this close to home
  wildStrength: 75,        // % of the health and damage that enemies in a house there have

  /* ---------------- backpacks: how much weight you can carry. Kept forever, even if you don't make it ---------------- */
  backpacks: [
    { name: "Just pockets", carries: 13, cost: 0 },
    { name: "School backpack", carries: 21, cost: 6000 },
    { name: "Hiking backpack", carries: 30, cost: 35_000 },
    { name: "Delivery backpack", carries: 40, cost: 100_000 },
    { name: "Bigger on the inside", carries: 52, cost: 240_000 },
    { name: "Stolen shopping cart", carries: 65, cost: 500_000 },
    { name: "Somebody else's van", carries: 78, cost: 1_000_000 }
  ],

  /* ---------------- items ----------------
     cost:   golden pizzas in the machine. Without one it can only be found
             Things kept forever cost the most. Weapons and armor can be lost on a delivery, so they cost less
     jewel:  rare, and worth a lot for how little it weighs. Anywhere, see "finds"
     sells:  what the machine pays for it. Only for things that aren't in the machine: those can't be sold back
     weight: how much of the backpack it takes up
     from:   found this far from home and further (1 to 6, see tiers)

     gas / pizzas:    carries this many more than the gas and pizzas at the top. The machine shows both together. These aren't in the backpack and weigh nothing: only the best one
                      counts, it always comes along, and it's kept forever
     damage + every:  a weapon. Damage per hit, and seconds until it can be used again. One of each per trip
                      (see weaponsUsed for how many work in a battle)
     accuracy + crit: a weapon's ratings, in %. See "Hitting" at the top
     flip:            its picture has the handle on the right, so it's mirrored in the mascot's hand on the map
     health:          body armor. Extra health. Only the best one in the bag counts
     fists:           what bare hands turn into. Weighs nothing, can't be lost, and always helps in a battle,
                      on top of the weapons. Each one replaces the one before. The number is only its place in line
     after:           only shows up in the machine once this other item was bought
     eats:            how many pizzas can be eaten at once in a battle, each with its own timer. Kept forever, like gas
     flare:           one use, out on the map. Takes the mascot home with everything
     perk:            a permanent upgrade. Has to be brought home and used there, then it counts for every mascot
                      forever. stat: accuracy is the one shown as attack. adds: how much each one adds.
                      most: how many there are. stat: heals is health from every pizza.
                      wild: only the people out in the dark have it
     alien:           can only be found, never bought or sold. See "finds" for where */
  items: [
    { id: "gas-bucket", name: "Gas bucket", joke: "Technically a bucket", cost: 1500, gas: 15 },
    { id: "milk-jugs", name: "Milk jugs of gas", joke: "Do not put in cereal", cost: 5500, gas: 25 },
    { id: "jerry-can", name: "Jerry can", joke: "Jerry would like it back", cost: 14_000, gas: 35 },
    { id: "mower-tank", name: "Lawnmower tank", joke: "The lawn won this time", cost: 32_000, gas: 50 },
    { id: "fuel-drum", name: "Fuel drum", joke: "Roll it, don't carry it", cost: 60_000, gas: 70 },
    { id: "gas-bathtub", name: "Bathtub of gas", joke: "No candles, please", cost: 115_000, gas: 95 },
    { id: "gas-pump", name: "Whole gas pump", joke: "The station won't miss it. The station is gone", cost: 200_000, gas: 130 },
    { id: "pizza-bag", name: "Pizza bag", joke: "Smells like every pizza before", cost: 1500, pizzas: 20 },
    { id: "box-tower", name: "Tower of pizza boxes", joke: "Don't sneeze", cost: 5500, pizzas: 32 },
    { id: "thermal-bag", name: "Thermal bag", joke: "Keeps them hot, keeps you sweaty", cost: 14_000, pizzas: 45 },
    { id: "picnic-cooler", name: "Picnic cooler", joke: "It keeps things warm if you believe in it", cost: 32_000, pizzas: 65 },
    { id: "heated-trunk", name: "Heated trunk", joke: "Somewhere, a car is missing one", cost: 60_000, pizzas: 90 },
    { id: "tea-cart", name: "Hotel room service cart", joke: "Room 237 is still waiting", cost: 115_000, pizzas: 120 },
    { id: "rolling-oven", name: "Oven on wheels", joke: "One wheel screams", cost: 200_000, pizzas: 160 },

    { id: "taped-knuckles", name: "Taped knuckles", joke: "It's the good tape", cost: 3000, fists: 1, damage: 2, every: 1.8, accuracy: 95, crit: 5 },
    { id: "dough-fists", name: "Frozen dough fists", joke: "Thaw before shaking hands", cost: 11_000, fists: 2, damage: 3, every: 1.8, accuracy: 95, crit: 6 },
    { id: "brass-knuckles", name: "Pepperoni knuckles", joke: "Cured, smoked and cast in brass", cost: 28_000, fists: 3, damage: 4, every: 1.7, accuracy: 95, crit: 7 },
    { id: "can-fists", name: "Tomato can fists", joke: "Crushed, peeled or whole", cost: 60_000, fists: 4, damage: 5, every: 1.6, accuracy: 95, crit: 8 },
    { id: "iron-fists", name: "Cast iron fists", joke: "Season them after every use", cost: 110_000, fists: 5, damage: 7, every: 1.6, accuracy: 95, crit: 9 },
    { id: "waffle-fists", name: "Waffle iron fists", joke: "They leave a pattern", cost: 190_000, fists: 6, damage: 9, every: 1.6, accuracy: 95, crit: 10 },
    { id: "piston-fists", name: "Dough press fists", joke: "Four hundred pizzas an hour, or one face", cost: 300_000, fists: 7, damage: 11, every: 1.5, accuracy: 95, crit: 11 },
    { id: "stone-fists", name: "Pizza stone fists", joke: "Cracked once. So did the other guy", cost: 460_000, fists: 8, damage: 13, every: 1.4, accuracy: 95, crit: 12 },
    { id: "oven-fists", name: "Fists of the first oven", joke: "They were warm before there was fire", cost: 700_000, fists: 9, damage: 16, every: 1.4, accuracy: 96, crit: 14 },

    { id: "second-stomach", name: "Second stomach", joke: "The first one is on break", cost: 150_000, eats: 2 },
    { id: "third-stomach", name: "Third stomach", joke: "The doctor stopped counting", cost: 400_000, eats: 3 },
    { id: "bottomless-stomach", name: "Bottomless stomach", joke: "Something in there says thank you", cost: 900_000, eats: 4 },

    { id: "plastic-knife", name: "Plastic knife", joke: "Free with any order", cost: 300, weight: 1, damage: 2, every: 2, accuracy: 95, crit: 8, from: 1 },
    { id: "metal-fork", name: "Metal fork", joke: "The dishwasher is missing one", cost: 1200, weight: 2, damage: 4, every: 3, accuracy: 92, crit: 8, from: 1 },
    { id: "pizza-cutter", name: "Pizza cutter", joke: "Rolls for damage", cost: 5000, weight: 3, damage: 7, every: 4, accuracy: 90, crit: 12, flip: true, from: 2 },
    { id: "frying-pan", name: "Frying pan", joke: "Makes the sound you're thinking of", cost: 12_000, weight: 5, damage: 11, every: 5, accuracy: 88, crit: 8, flip: true, from: 2 },
    { id: "cheese-grater", name: "Cheese grater", joke: "Knuckles are a topping too", cost: 17_000, weight: 3, damage: 4, every: 1.5, accuracy: 92, crit: 10, from: 2 },
    { id: "rolling-pin", name: "Rolling pin", joke: "Grandma's favorite", cost: 23_000, weight: 5, damage: 16, every: 6, accuracy: 88, crit: 10, from: 3 },
    { id: "pizza-peel", name: "Pizza peel", joke: "It's basically an oar", cost: 40_000, weight: 6, damage: 23, every: 7, accuracy: 85, crit: 10, from: 3 },
    { id: "meat-hammer", name: "Meat hammer", joke: "There's hair on it", cost: 64_000, weight: 6, damage: 36, every: 7, accuracy: 85, crit: 14, from: 4 },
    { id: "steak-knives", name: "Pair of steak knives", joke: "Left, right, left, right", cost: 86_000, weight: 4, damage: 12, every: 1.6, accuracy: 93, crit: 14, from: 4 },
    { id: "cleaver", name: "Butcher's cleaver", joke: "It hums when somebody's near", cost: 100_000, weight: 6, damage: 52, every: 7, accuracy: 88, crit: 18, flip: true, from: 5 },
    { id: "pizza-saw", name: "Pizza chainsaw", joke: "Sixteen slices a second", cost: 160_000, weight: 8, damage: 80, every: 8, accuracy: 85, crit: 15, flip: true, from: 6 },
    { id: "dough-mixer", name: "Angry dough mixer", joke: "It has three settings and they're all fast", cost: 220_000, weight: 7, damage: 21, every: 1.5, accuracy: 90, crit: 12, from: 6 },
    { id: "flamethrower", name: "Wood-fired flamethrower", joke: "900 degrees, crispy crust", cost: 290_000, weight: 9, damage: 125, every: 9, accuracy: 92, crit: 10, from: 6 },
    // buying the flamethrower shows both of these: one hits hard, one hits often
    { id: "church-bell", name: "Church bell on a chain", joke: "It rings once. That's usually enough", cost: 450_000, weight: 11, damage: 200, every: 12, accuracy: 88, crit: 14, from: 6, after: "flamethrower" },
    { id: "pepperoni-gun", name: "Pepperoni minigun", joke: "Sliced thin, served fast", cost: 420_000, weight: 8, damage: 22, every: 1.2, accuracy: 90, crit: 12, from: 6, after: "flamethrower" },
    { id: "mezzaluna", name: "Mezzaluna", joke: "Two handles, no regrets", sells: 8000, weight: 3, damage: 8, every: 2.5, accuracy: 95, crit: 20, from: 3 },
    { id: "meteor-stone", name: "Meteor pizza stone", joke: "Still warm from space", sells: 25_000, weight: 7, damage: 45, every: 10, accuracy: 75, crit: 25, from: 4 },

    // not from around here. Nobody sells these
    { id: "energy-whip", name: "Energy whip", joke: "It cracks before you swing it", alien: true, weight: 4, damage: 22, every: 1.5, accuracy: 95, crit: 20, from: 3 },
    { id: "energy-spear", name: "Energy spear", joke: "The handle was made for more fingers", alien: true, weight: 5, damage: 58, every: 4, accuracy: 94, crit: 15, from: 3 },
    { id: "laser-gun", name: "Laser gun", joke: "The label isn't in any language", alien: true, weight: 5, damage: 38, every: 2.4, accuracy: 98, crit: 12, from: 4 },
    { id: "tesla-rifle", name: "Tesla rifle", joke: "Your fillings hum when you hold it", alien: true, weight: 7, damage: 104, every: 6, accuracy: 92, crit: 18, from: 5 },
    { id: "rail-beam", name: "Rail beam", joke: "It was pointed at us", alien: true, weight: 9, damage: 172, every: 9, accuracy: 90, crit: 25, from: 5 },

    { id: "flare-gun", name: "Flare gun", joke: "Somebody will come. Probably the right somebody", flare: true, sells: 1500, weight: 2, from: 1 },

    { id: "recipe-page", name: "Family recipe page", joke: "The secret ingredient is crossed out", perk: true, weight: 1, stat: "health", adds: 2, most: 10 },
    { id: "lucky-wishbone", name: "Lucky wishbone", joke: "It was already broken. You got the big half", perk: true, weight: 1, stat: "luck", adds: 1, most: 10 },
    { id: "boxing-glove", name: "Old boxing glove", joke: "There's still a hand in it. It's teaching you", perk: true, weight: 1, stat: "accuracy", adds: 1, most: 10 },
    { id: "ballet-shoe", name: "Bloody ballet shoe", joke: "Your feet know the steps now", perk: true, weight: 1, stat: "dexterity", adds: 1, most: 10 },
    { id: "living-yeast", name: "Living yeast", joke: "It rises when you say its name", perk: true, wild: true, weight: 1, stat: "heals", adds: 2, most: 5 },

    { id: "apron", name: "Leather apron", joke: "Wipes clean", cost: 5000, weight: 2, health: 20, from: 2 },
    { id: "phone-books", name: "Phone book vest", joke: "Everybody in it has moved away", cost: 13_000, weight: 3, health: 32, from: 2 },
    { id: "box-armor", name: "Pizza box armor", joke: "Corrugated for your safety", cost: 27_000, weight: 4, health: 45, from: 3 },
    { id: "tray-mail", name: "Baking tray mail", joke: "Nonstick, mostly", cost: 48_000, weight: 5, health: 62, from: 3 },
    { id: "steel-jacket", name: "Steel delivery jacket", joke: "Thirty minutes or it's dented", cost: 80_000, weight: 6, health: 80, from: 4 },
    { id: "manhole-cover", name: "Manhole cover", joke: "Something down there wants it back", cost: 120_000, weight: 6, health: 105, from: 4 },
    { id: "freezer-door", name: "Freezer door", joke: "Something is scratching on it", cost: 180_000, weight: 7, health: 130, from: 5 },
    { id: "vault-door", name: "Bank vault door", joke: "The bank is open now", cost: 260_000, weight: 8, health: 165, from: 5 },
    { id: "oven-suit", name: "Walking oven", joke: "Preheated. You are the pizza", cost: 370_000, weight: 9, health: 200, from: 6 },
    { id: "iron-apron", name: "Cast iron apron", joke: "Do not swim", sells: 22_000, weight: 6, health: 95, from: 4 },
    { id: "alien-shell", name: "Alien exoskeleton", joke: "Somebody grew this. It's growing on you", alien: true, weight: 10, health: 300, from: 4 },

    // only good for selling. The further out, the more they're worth. Of the ones from the same distance, a heavier one is
    // always worth more for every bit of weight: 3 weight is worth at least 3 times what 1 weight is
    { id: "silver-spoon", name: "Silver spoon", joke: "Somebody was born with this", sells: 400, weight: 1, from: 1 },
    { id: "coin-jar", name: "Jar of coins", joke: "Mostly buttons", sells: 1000, weight: 2, from: 1 },
    { id: "garden-gnome", name: "Garden gnome", joke: "He saw everything", sells: 1700, weight: 3, from: 1 },
    { id: "candlesticks", name: "Silver candlesticks", joke: "One of them was the murder weapon", sells: 2200, weight: 2, from: 2 },
    { id: "briefcase", name: "Locked briefcase", joke: "Ticking is probably normal", sells: 5200, weight: 4, from: 2 },
    { id: "music-box", name: "Music box", joke: "It plays when you're not looking", sells: 8000, weight: 3, from: 3 },
    { id: "oil-painting", name: "Oil painting", joke: "The eyes follow the pizza", sells: 18_500, weight: 6, from: 3 },
    { id: "grandfather-clock", name: "Grandfather clock", joke: "Grandfather is still inside", sells: 30_000, weight: 9, from: 3 },
    { id: "jar-of-eyes", name: "Jar of eyes", joke: "They all blink at once", sells: 18_000, weight: 3, from: 4 },
    { id: "cash-register", name: "Cash register", joke: "It screams when it opens", sells: 32_000, weight: 5, from: 4 },
    { id: "wax-head", name: "Wax head", joke: "It looks a little more like you every day", sells: 48_000, weight: 5, from: 5 },
    { id: "gold-brick", name: "Solid gold pizza", joke: "Somebody took a bite. Somebody lost a tooth", sells: 38_000, weight: 4, from: 5 },
    { id: "breathing-box", name: "Breathing pizza box", joke: "Don't open it. Don't close it either", sells: 75_000, weight: 6, from: 5 },
    { id: "stuffed-driver", name: "Stuffed delivery man", joke: "He was never late again", sells: 120_000, weight: 9, from: 5 },
    { id: "old-safe", name: "Safe nobody could open", joke: "Something inside is knocking", sells: 140_000, weight: 10, from: 5 },

    // jewel: small and worth far more than they weigh. See "finds" for how rare they are
    { id: "gold-tooth", name: "Gold tooth", joke: "Still attached to a bit of somebody", jewel: true, sells: 1200, weight: 1, from: 1 },
    { id: "wedding-ring", name: "Wedding ring", joke: "The finger was optional", jewel: true, sells: 3500, weight: 1, from: 2 },
    { id: "pocket-watch", name: "Gold pocket watch", joke: "It's counting down", jewel: true, sells: 10_000, weight: 1, from: 3 },
    { id: "pearl-necklace", name: "Pearl necklace", joke: "One of the pearls is a molar", jewel: true, sells: 25_000, weight: 1, from: 4 },
    { id: "diamond-ring", name: "Diamond ring", joke: "She said yes. Then she said nothing", jewel: true, sells: 60_000, weight: 1, from: 5 },
    { id: "tiny-crown", name: "Crown of the last customer", joke: "The customer was always right", jewel: true, sells: 130_000, weight: 2, from: 5 }
  ],

  // % chance of finding the special things after a battle, on top of the normal items. Luck adds to it.
  // end: the last battle of a place. dungeon: the last battle of a mystery dungeon. wild: out in the dark
  finds: {
    perks: { battle: 2, wild: 4, end: 11, dungeon: 50 },
    yeast: { battle: 0, wild: 8,  end: 0, dungeon: 0 },         // makes pizzas heal more. Only out in the dark
    aliens: { battle: 0, wild: 10, end: 20, dungeon: 100 },     // one they don't have yet, if there is one
    flares: { battle: 0, wild: 1.5, end: 3, dungeon: 0 },
    jewels: { battle: 3, wild: 5, end: 14, dungeon: 100 }       // one of the two best ones from that far out
  },

  // items that used to be in the game, and what they cost. Anybody who still had one gets this back
  removed: {
    "hot-sauce": 30, "flour-bomb": 85, "ghost-pepper": 220, "pressure-cooker": 550, "propane-tank": 1200,
    "oven-mitts": 50, "steel-gloves": 210, "oven-gauntlets": 650, "chain-gloves": 1500, "borrowed-hands": 3600,
    "water-bottle": 15, "first-aid": 60, "grandma-soup": 180, "blue-lasagna": 480, "bone-broth": 1100,
    "colander": 90, "stock-pot": 270, "oven-helmet": 800, "welding-mask": 1900, "pig-head": 4200
  },

  /* ---------------- the shelves of the golden pizza machine ----------------
     Each one starts with only its cheapest item. Buying that shows the next one, and so on.
     what: which items go on it, by what they do.
     kept: bought once and kept forever, so only the next one is shown */
  shelves: [
    { name: "Backpacks", about: "Carry more. Yours forever", backpacks: true, kept: true },
    { name: "Gas", about: "Walk further. Each one replaces the one before. Yours forever", what: "gas", kept: true },
    { name: "Pizzas", about: "Walk further, eat more. Each one replaces the one before. Yours forever", what: "pizzas", kept: true },
    { name: "Weapons", about: "Your 4 strongest are used in a battle", what: "damage" },
    { name: "Fists", about: "Always used, on top of your weapons. Each one replaces the one before. Yours forever", what: "fists", kept: true },
    { name: "Stomachs", about: "Eat more pizzas at once in a battle. Yours forever", what: "eats", kept: true },
    { name: "Body armor", about: "More health. Only your best one counts", what: "health" }
  ],

  /* ---------------- places ----------------
     letter:  what it is on the map in deliverer-map.js
     battles: how many, 3 at most
     loot:    what can be found inside. Good is for the end
     enemies: hp and damage multiply the tier's numbers. every: seconds between attacks. dodge: % of your attacks they dodge.
              intro: what happened right before the battle, one of them at random */
  places: [
    {
      id: "suburb", letter: "s", name: "Suburb house", color: "#6fae5c", battles: 2,
      story: "The lawn is perfect. The lights are off. The doorbell plays a song you half remember.",
      loot: ["silver-spoon", "coin-jar", "candlesticks", "metal-fork", "music-box"],
      good: ["garden-gnome", "coin-jar", "music-box", "grandfather-clock", "cash-register", "wax-head", "pizza-cutter", "cleaver"],
      enemies: [
        { id: "neighbor", name: "The smiling neighbor", hp: 1, damage: 1, every: 3, dodge: 5, intro: [
          "The man next door is standing in the dark kitchen. He has been smiling so long that his lips have split.",
          "\"You're the new pizza,\" he whispers, and locks the door behind you. He hasn't blinked yet.",
          "He runs at you across the lawn on bare feet, laughing without making a sound."
        ] },
        { id: "grandma", name: "Somebody's grandma", hp: 0.8, damage: 0.6, every: 1.8, dodge: 15, intro: [
          "An old woman pats the couch next to her. The needle marks go all the way up her neck. Then she lunges.",
          "She calls you by her dead son's name. When you say no, she starts to growl.",
          "Something crawls down the stairs on all fours. It's wearing a nightgown."
        ] }
      ]
    },
    {
      id: "apartment", letter: "a", name: "Apartments", color: "#c98a4a", battles: 3,
      story: "Every buzzer has the same name on it. The elevator only goes down.",
      loot: ["silver-spoon", "coin-jar", "metal-fork", "candlesticks", "music-box"],
      good: ["garden-gnome", "coin-jar", "briefcase", "jar-of-eyes", "cash-register", "stuffed-driver", "pizza-cutter", "frying-pan", "meat-hammer"],
      enemies: [
        { id: "landlord", name: "The landlord", hp: 1.2, damage: 1.2, every: 3.6, dodge: 0, intro: [
          "The landlord is chewing on something. He says you owe him eleven years of rent, and he's taking it out of you.",
          "He comes out of the wall, not the door. There are keys sewn into his skin."
        ] },
        { id: "roommate", name: "Roommate nobody invited", hp: 0.9, damage: 0.8, every: 2.4, dodge: 10, intro: [
          "A man unfolds himself from under the sink. He has been living there. He wants your shoes.",
          "Somebody in the bathtub is scratching his arms open. He sees the pizza box and stands up."
        ] },
        { id: "neighbor", name: "Man from down the hall", hp: 1, damage: 1, every: 3, dodge: 5, intro: [
          "A creepy man from down the hall runs you down and screams gibberish. You smell alcohol on his breath.",
          "Every door in the hallway opens a crack. One of them opens all the way.",
          "He's knocking on the wall with his forehead. He stops when he hears you breathe."
        ] }
      ]
    },
    {
      id: "mansion", letter: "m", name: "Mansion", color: "#9a7bd0", battles: 3,
      story: "Forty bedrooms, one pizza. The butler already knows your name.",
      loot: ["silver-spoon", "candlesticks", "briefcase", "music-box"],
      good: ["candlesticks", "music-box", "wax-head", "oil-painting", "grandfather-clock", "gold-brick", "old-safe", "mezzaluna", "box-armor", "iron-apron", "cleaver"],
      enemies: [
        { id: "butler", name: "The butler", hp: 1, damage: 1.1, every: 2.6, dodge: 20, intro: [
          "The butler takes your coat, then your wrist. His pupils are the size of coins.",
          "\"Dinner is here,\" the butler calls up the stairs. He's looking at you."
        ] },
        { id: "heir", name: "Ninth in line", hp: 1.1, damage: 1.3, every: 3.4, dodge: 5, intro: [
          "A barefoot man in a robe says the other eight are in the basement. White powder is running out of his nose.",
          "He has been awake for nine days and he wants to show you his collection. It's teeth."
        ] },
        { id: "guard", name: "Private security", hp: 1.4, damage: 1, every: 3, dodge: 0, intro: [
          "The guard has no idea who he works for anymore. He only remembers the part about hurting people.",
          "A flashlight turns on right behind you. Whoever holds it is breathing through his teeth."
        ] }
      ]
    },
    {
      id: "crack", letter: "c", name: "Crack house", color: "#8d8a72", battles: 2,
      story: "The windows are boarded up from the inside. They ordered eleven pizzas.",
      loot: ["coin-jar", "silver-spoon", "metal-fork", "briefcase", "jar-of-eyes"],
      good: ["garden-gnome", "briefcase", "jar-of-eyes", "breathing-box", "stuffed-driver", "pizza-cutter", "frying-pan", "meat-hammer", "pizza-saw"],
      enemies: [
        { id: "lookout", name: "The lookout", hp: 0.9, damage: 0.9, every: 2, dodge: 20, intro: [
          "\"You a cop? You a cop? You a cop?\" He keeps asking after you answer. He's holding something sharp.",
          "A kid's bike squeaks around the house. The man on it is at least fifty, and he's coming right at you."
        ] },
        { id: "bigdoor", name: "Guy who is also the door", hp: 1.6, damage: 1.7, every: 4.5, dodge: 0, intro: [
          "You knock. The door knocks back, then stands up.",
          "He hasn't slept since spring. He says there are bugs under your skin and he can get them out."
        ] },
        { id: "twitcher", name: "The twitcher", hp: 0.8, damage: 0.8, every: 1.6, dodge: 15, intro: [
          "She's shaking so fast that her edges are blurry. She smells the pizza and her jaw drops open. Too far open.",
          "Someone is digging through your bag. You didn't feel them walk up. They bite."
        ] }
      ]
    },
    {
      id: "school", letter: "S", name: "School", color: "#d8a23a", battles: 3,
      story: "It's Sunday. Every light is on and the bell won't stop.",
      loot: ["coin-jar", "silver-spoon", "metal-fork", "music-box"],
      good: ["garden-gnome", "coin-jar", "music-box", "cash-register", "wax-head", "apron", "frying-pan", "meat-hammer", "stuffed-driver"],
      enemies: [
        { id: "janitor", name: "The janitor", hp: 1.1, damage: 1, every: 2.8, dodge: 10, intro: [
          "The janitor is mopping the same red spot over and over. You stepped on it.",
          "\"No running,\" the janitor mumbles, and starts running."
        ] },
        { id: "lunchlady", name: "Lunch lady", hp: 1.2, damage: 1.2, every: 3.4, dodge: 0, intro: [
          "The lunch lady is stirring an empty pot with her whole arm. She says you look tender.",
          "She licks the ladle, then the counter, then looks at your hand."
        ] },
        { id: "principal", name: "The principal", hp: 1, damage: 1.5, every: 4, dodge: 5, intro: [
          "Detention started in 1998. The principal never let anybody leave. His suit has grown into him.",
          "The speakers crackle: \"There is food in the building.\" Footsteps start on every floor."
        ] }
      ]
    },
    {
      id: "hospital", letter: "h", name: "Hospital", color: "#5fb8c4", battles: 3,
      story: "The waiting room is full of mannequins. One of them blinked.",
      loot: ["coin-jar", "candlesticks", "jar-of-eyes"],
      good: ["candlesticks", "jar-of-eyes", "breathing-box", "wax-head", "apron", "box-armor", "mezzaluna", "cleaver"],
      enemies: [
        { id: "surgeon", name: "Unlicensed surgeon", hp: 0.9, damage: 1.4, every: 3, dodge: 10, intro: [
          "He found the scrubs in a bin and the scalpel in a patient. He says you're next, and that it won't hurt him at all.",
          "\"I only need one of them,\" he says, pointing at your eyes."
        ] },
        { id: "nurse", name: "Night nurse", hp: 1, damage: 0.7, every: 1.8, dodge: 15, intro: [
          "The night nurse has been taking the patients' pills for them. All of them. She's walking on the sides of her feet.",
          "A cold hand checks your pulse from behind. \"Too fast,\" she says. \"I'll fix it.\""
        ] },
        { id: "patient", name: "Patient zero", hp: 1.4, damage: 1, every: 3.2, dodge: 0, intro: [
          "The body on the bed sits up. The tag on its toe has your name on it.",
          "He pulls the tubes out of his arms one by one, and doesn't stop when he runs out of tubes."
        ] }
      ]
    },
    {
      id: "office", letter: "o", name: "Office building", color: "#7f93b8", battles: 3,
      story: "Floor 13 ordered a pizza. The building has twelve floors.",
      loot: ["coin-jar", "briefcase", "metal-fork", "cash-register"],
      good: ["briefcase", "cash-register", "wax-head", "breathing-box", "old-safe", "steel-jacket", "pizza-peel", "box-armor", "meteor-stone", "freezer-door"],
      enemies: [
        { id: "intern", name: "The intern", hp: 0.8, damage: 0.7, every: 1.6, dodge: 15, intro: [
          "The intern has had nothing but coffee and somebody's pills for six weeks. He's vibrating. He wants to impress you.",
          "Something runs over the desks on its hands. It still has a name tag on."
        ] },
        { id: "manager", name: "Middle manager", hp: 1.2, damage: 1.1, every: 3, dodge: 5, intro: [
          "\"Do you have a minute?\" he asks. There's foam at the corners of his mouth. The elevator closes.",
          "He has stapled his smile in place. He'd like some feedback."
        ] },
        { id: "guard", name: "Lobby security", hp: 1.4, damage: 1, every: 3, dodge: 0, intro: [
          "He asks you to sign in. The book is full of the same name, written in something brown.",
          "The guard has been staring at the turned-off screens for days. You're the first thing that moved."
        ] }
      ]
    }
  ],

  /* ---------------- who comes out of the dark between places ---------------- */
  wild: {
    name: "The dark", color: "#3d4a3a",
    loot: ["silver-spoon", "garden-gnome", "coin-jar", "candlesticks", "music-box", "jar-of-eyes", "breathing-box", "gold-brick"],
    enemies: [
      { id: "drifter", name: "The drifter", hp: 1.1, damage: 1, every: 3.2, dodge: 0, intro: [
        "Something under a wet blanket has been following you for a while. It's faster now.",
        "A man is standing in the field with his back to you. He's still facing away when he starts running at you.",
        "\"Got a slice? Got a slice? Got a slice?\" He's already pulling at your sleeve. He has too many teeth for one mouth."
      ] },
      { id: "screamer", name: "The screamer", hp: 0.9, damage: 0.9, every: 2.2, dodge: 10, intro: [
        "You hear a baby crying in the trees. It's not a baby.",
        "She opens her mouth to say something and just keeps opening it.",
        "A scream, far away. Then the same scream, right behind you."
      ] },
      { id: "twitcher", name: "The twitcher", hp: 0.8, damage: 0.8, every: 1.6, dodge: 20, intro: [
        "Somebody is lying in the road, shaking. You get closer. It was waiting for that.",
        "She's picking invisible things out of the air and eating them. Then she sees you."
      ] },
      { id: "tallman", name: "The tall man", hp: 1.4, damage: 1.4, every: 4, dodge: 0, intro: [
        "You thought it was a dead tree. It bends down to look at you.",
        "Long fingers close around your head from above. He whispers that he hasn't eaten since Tuesday."
      ] },
      { id: "collector", name: "The collector", hp: 1.2, damage: 1.1, every: 3, dodge: 5, intro: [
        "He's wearing nine coats, one from each delivery driver before you.",
        "A shopping cart rolls out of the dark on its own. Then its owner comes to get it, crawling."
      ] }
    ]
  },

  /* ---------------- the mystery dungeons ----------------
     Four battles each, in this order. harder multiplies the enemies' health and damage. They're set so that the best
     alien weapons, the alien exoskeleton, the best fists, all the living yeast and all the stomachs win about 9 times out of 10,
     and nobody gets far without stomachs.
     The letter is its place on the map */
  dungeons: [
    {
      letter: "1", name: "The Grease Trap", harder: 1.92, color: "#6b8f2f",
      story: "A drain cover in the middle of a field. Something down there is still hungry.",
      good: ["cash-register", "jar-of-eyes", "stuffed-driver"],          // what the last battle leaves behind
      enemies: [
        { id: "ratking", name: "Man who says he is a rat", hp: 0.8, damage: 0.6, every: 1.8, dodge: 15, intro: [
          "A naked man with a tin crown drops from a pipe. He tells you his real name, and it's just squeaking."
        ] },
        { id: "sludge", name: "Sludge cook", hp: 1.2, damage: 1.1, every: 3.2, dodge: 0, intro: [
          "He eats the grease off the walls with his hands. He offers you some. It isn't a question."
        ] },
        { id: "bigdoor", name: "The thing in the drain", hp: 1.1, damage: 1.3, every: 3.4, dodge: 5, intro: [
          "You see an arm in the drain, reaching. Then another one. Then a third one."
        ] },
        { id: "greaselord", name: "The Grease Lord", hp: 1.7, damage: 1.4, every: 3, dodge: 5, intro: [
          "They all stop chewing and kneel. Something very large slides out of the dark, crying with joy that you came."
        ] }
      ]
    },
    {
      letter: "2", name: "The Frozen Aisle", harder: 1.4, color: "#58a9d6",
      story: "A freezer door standing alone in the trees. The hum gets louder when you look at it.",
      good: ["cash-register", "wax-head", "stuffed-driver", "gold-brick"],          // what the last battle leaves behind
      enemies: [
        { id: "frostclerk", name: "Frostbitten clerk", hp: 1, damage: 0.9, every: 2.4, dodge: 10, intro: [
          "The clerk's fingers broke off years ago. He still tries to scan you."
        ] },
        { id: "sludge", name: "Shopper who never left", hp: 1.2, damage: 1.1, every: 3, dodge: 0, intro: [
          "She's licking the freezer window, stuck to it by the tongue. She tears herself loose when she sees you."
        ] },
        { id: "guard", name: "Loss prevention", hp: 1.4, damage: 1.1, every: 2.8, dodge: 5, intro: [
          "\"Nobody leaves with anything,\" he says. His coat is full of frozen hands."
        ] },
        { id: "icequeen", name: "Queen of the Frozen Pizzas", hp: 1.7, damage: 1.5, every: 3, dodge: 10, intro: [
          "All the freezer lights go out, one after another. Somebody barefoot is walking on the ice, humming your ringtone."
        ] }
      ]
    },
    {
      letter: "3", name: "The Burnt Basement", harder: 1.25, color: "#e0632b",
      story: "Stairs going down, warm to the touch. Somebody forgot a pizza in 1987.",
      good: ["gold-brick", "breathing-box", "old-safe"],          // what the last battle leaves behind
      enemies: [
        { id: "charred", name: "Burnt line cook", hp: 1, damage: 1, every: 2.4, dodge: 10, intro: [
          "He's still on fire. He says he can't feel it, he can't feel anything, isn't that great?"
        ] },
        { id: "surgeon", name: "Health inspector", hp: 1, damage: 1.5, every: 3.4, dodge: 15, intro: [
          "He came to inspect the place in 1987. He has been eating the evidence."
        ] },
        { id: "twitcher", name: "The beeping woman", hp: 0.9, damage: 0.5, every: 1.2, dodge: 0, intro: [
          "A smoke alarm is beeping. You follow the sound to a woman in the corner. It's coming out of her mouth."
        ] },
        { id: "ovenking", name: "The Oven That Never Cooled", hp: 1.9, damage: 1.7, every: 3.4, dodge: 0, intro: [
          "The oven door opens by itself. There are people inside, and they've all grown together."
        ] }
      ]
    },
    {
      letter: "4", name: "The Last Topping", harder: 1.03, color: "#a04be0",
      story: "A pizza box the size of a house. It's open a crack. It's breathing.",
      good: ["breathing-box", "stuffed-driver", "old-safe"],          // what the last battle leaves behind
      enemies: [
        { id: "olive", name: "The olive man", hp: 1, damage: 0.8, every: 1.8, dodge: 20, intro: [
          "He painted himself green so somebody would finally want him. He smells like paint thinner. He's sobbing and he's fast."
        ] },
        { id: "butler", name: "The waiter from before", hp: 1.1, damage: 1.2, every: 2.6, dodge: 15, intro: [
          "You've never met him. He remembers everything you ordered, in your voice."
        ] },
        { id: "sludge", name: "Used to be a baker", hp: 1.6, damage: 1.2, every: 3.2, dodge: 0, intro: [
          "The dough on the floor has fingers. It breathes in, and gets bigger, and moans for help."
        ] },
        { id: "darkchef", name: "The First Pizza Chef", hp: 2, damage: 1.7, every: 3, dodge: 10, intro: [
          "\"Do you know what the first topping was?\" he asks, and unbuttons his apron."
        ] }
      ]
    }
  ],

  words: {
    // on the treasury
    machineName: "Golden pizza machine",
    machineAbout: "A vending machine that only takes golden pizzas. It opens The Deliverer: send a mascot out into the world and see if they come back",
    machineBuy: "Buy \u00b7 {n}",
    machineShort: "You need {n} more golden pizzas for the machine.",
    // the tab
    title: "The Deliverer",
    stats: {                  // shown when the mouse rests on one
      accuracy: "How good they are at hitting. The weapon's accuracy and the enemy's dexterity count too",
      health: "What they start with, before armor",
      dexterity: "How many enemy attacks they dodge. Never more than 75%",
      luck: "More critical hits, more golden pizzas from battles, and a better chance of finding items"
    },
    statNames: { accuracy: "attack", health: "health", dexterity: "dexterity", luck: "luck", heals: "health from every pizza you eat" },
    holds: "carry {n} {what} in total",        // with what everybody carries already
    swing: "{n} dmg / {s} s",
    missed: "missed",
    dodged: "dodged",
    critical: "Critical! ",
    who: "Who's delivering?",
    whoNone: "You need a mascot first. Open some chests in the treasury.",
    out: "{who} is still out there, {n} from home.",
    packAbout: "Tap to pack, unpack or use. What goes along is lost if they don't come back.",
    empty: "Nothing here. The machine has things.",
    bagEmpty: "Nothing packed. Brave.",
    shop: "Golden pizza machine",
    shopAbout: "Buy something to see what comes after it",
    inventory: "At home",
    viewPack: "Pack",         // on a phone these two switch between the halves of the page
    viewShop: "Shop",
    deliver: "Deliver",
    resume: "Continue",
    tooHeavy: "That doesn't fit. Get a bigger backpack or leave something at home.",
    onePerTrip: "One of each weapon per trip.",
    traded: "Some of your items aren't in the game anymore. You got {n} golden pizzas back for them.",
    allBought: "You have the best one",
    cantAfford: "Not enough golden pizzas for that.",
    progress: "{map}% of the map explored \u00b7 {safe}",
    world: "The map so far",
    black: "???",             // a black matter pizza. Nothing mentions them until one is found
    blackAbout: "???",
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
    haven: "+{gas} gas and +{pizzas} pizzas. They won't let you in again this delivery.",
    resting: "Resting...",
    restingAbout: "The lights are on and it smells normal in here.",
    havenUsed: "Nobody opens the door again this delivery.",
    pathAbout: "Walking on safe paths takes {n}% less gas and pizzas.",
    havenLater: "They need a while to clean up. You can rest here from your next delivery on.",
    lowSteps: "The nearest place to rest is {n} steps away. You have {left}.",
    enter: "Ring the doorbell",
    walkOn: "Get out of here",
    enterDungeon: "Go down",
    enterAgain: "Go back in",
    beat: "{enemy} is out cold.",
    deeper: "Go deeper",
    leave: "Leave with the loot",
    leaveHungry: "You're out of gas or pizzas. Leaving now means not making it.",
    cleared: "{place} is clear! There's a safe path to it now.",
    foundBlack: "You found... ???",
    perk: "+{n} {stat} forever, once used at home",
    perks: "Permanent upgrades",
    perksAbout: "Found on deliveries. Use one at home and every mascot has it forever",
    perkEach: "+{n} {stat} each",
    perkNow: "{have} / {all} \u00b7 +{n} now",
    perkWild: "Only people out in the dark have it",
    perkUse: "use",
    perkUsed: "{name}: every mascot has +{n} {stat} now, forever.",
    perkFull: "You already used all {all} of those.",
    eat: "Eat a pizza",
    eatOne: "Eat a pizza \u00b7 +{n} (E)",
    eatFull: "Eat until full \u00b7 {n} pizzas",
    flare: "one use. Takes you home with everything",
    fire: "fire",
    tooFull: "{n} over what the backpack holds. Drop something."
  }
};
