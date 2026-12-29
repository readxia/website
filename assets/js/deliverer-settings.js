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

  /* ---------------- fighting ---------------- */
  eatHeals: 20,            // health from eating a pizza...
  eatShare: 8,             // ...or this % of all your health, if that's more
  eatEvery: 5,             // seconds before you can eat again
  weaponsUsed: 4,          // only this many of the strongest weapons in the bag are used in a battle
  fists: { id: "fists", name: "Bare hands", damage: 1, every: 2 },     // fills in when there are fewer than that

  itemChance: 35,          // % chance of finding an item after a battle that isn't the last one
  goodItems: 2,            // items at the very end of a place. Luck can add one more

  // How tough it is out there: the further from home, the worse it gets. away is in steps from home, and in
  // between two lines it grows little by little. hp and damage are what a normal enemy has there, golden is
  // what a battle pays (3x for the last one). An item's "from" is one of these lines, counted from 1
  tiers: [
    { away: 5, hp: 20, damage: 9, golden: [5, 12] },
    { away: 20, hp: 50, damage: 13, golden: [12, 28] },
    { away: 35, hp: 110, damage: 21, golden: [25, 60] },
    { away: 50, hp: 230, damage: 32, golden: [50, 110] },
    { away: 65, hp: 460, damage: 46, golden: [90, 200] },
    { away: 90, hp: 900, damage: 68, golden: [170, 360] }
  ],
  deeper: 15,              // % more health for enemies with every battle deeper into a place
  dungeonGolden: 2,        // the dungeons pay this many times more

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
  wildChance: 2.5,         // % chance of that with every step...
  wildQuiet: 12,           // ...but never this many steps after the last time
  wildFrom: 4,             // and never this close to home
  wildStrength: 75,        // % of the health and damage that enemies in a house there have

  /* ---------------- backpacks: how much weight you can carry. Kept forever, even if you don't make it ---------------- */
  backpacks: [
    { name: "Just pockets", carries: 10, cost: 0 },
    { name: "School backpack", carries: 16, cost: 150 },
    { name: "Hiking backpack", carries: 24, cost: 450 },
    { name: "Delivery backpack", carries: 34, cost: 1100 },
    { name: "Bigger on the inside", carries: 48, cost: 2600 },
    { name: "Stolen shopping cart", carries: 66, cost: 6000 },
    { name: "Somebody else's van", carries: 90, cost: 14000 }
  ],

  /* ---------------- items ----------------
     cost:   golden pizzas in the machine. Without one it can only be found
     sells:  what the machine pays for it. Only for things that aren't in the machine: those can't be sold back
     weight: how much of the backpack it takes up
     from:   found this far from home and further (1 to 6, see tiers)

     gas / pizzas:    carries this many more. These aren't in the backpack and weigh nothing: only the best one
                      counts, it always comes along, and it's kept forever
     damage + every:  a weapon. Damage per hit, and seconds until it can be used again. One of each per trip
                      (see weaponsUsed for how many work in a battle)
     health:          body armor. Extra health. Only the best one in the bag counts
     heals:           used up in one go. Health back
     cooldown:        seconds before the next one of those */
  items: [
    { id: "gas-bucket", name: "Gas bucket", joke: "Technically a bucket", cost: 40, gas: 15 },
    { id: "jerry-can", name: "Jerry can", joke: "Jerry would like it back", cost: 160, gas: 35 },
    { id: "fuel-drum", name: "Fuel drum", joke: "Roll it, don't carry it", cost: 600, gas: 70 },
    { id: "gas-pump", name: "Whole gas pump", joke: "The station won't miss it. The station is gone", cost: 1800, gas: 130 },
    { id: "pizza-bag", name: "Pizza bag", joke: "Smells like every pizza before", cost: 40, pizzas: 20 },
    { id: "thermal-bag", name: "Thermal bag", joke: "Keeps them hot, keeps you sweaty", cost: 160, pizzas: 45 },
    { id: "heated-trunk", name: "Heated trunk", joke: "Somewhere, a car is missing one", cost: 600, pizzas: 90 },
    { id: "rolling-oven", name: "Oven on wheels", joke: "One wheel screams", cost: 1800, pizzas: 160 },

    { id: "water-bottle", name: "Water bottle", joke: "Hydration is a weapon. Not a good one", cost: 15, weight: 1, heals: 30, cooldown: 8, from: 1 },
    { id: "first-aid", name: "First aid kit", joke: "Mostly stickers", cost: 60, weight: 2, heals: 90, cooldown: 12, from: 2 },
    { id: "grandma-soup", name: "Grandma's soup", joke: "Cures everything. Nobody asks why", cost: 180, weight: 3, heals: 220, cooldown: 16, from: 4 },
    { id: "blue-lasagna", name: "Blue lasagna", joke: "It wasn't blue yesterday", cost: 480, weight: 4, heals: 450, cooldown: 18, from: 5 },
    { id: "bone-broth", name: "Bone broth", joke: "Don't ask whose", cost: 1100, weight: 5, heals: 900, cooldown: 22, from: 6 },

    { id: "plastic-knife", name: "Plastic knife", joke: "Free with any order", cost: 20, weight: 1, damage: 2, every: 2, from: 1 },
    { id: "metal-fork", name: "Metal fork", joke: "The dishwasher is missing one", cost: 45, weight: 2, damage: 4, every: 3, from: 1 },
    { id: "pizza-cutter", name: "Pizza cutter", joke: "Rolls for damage", cost: 120, weight: 3, damage: 7, every: 4, from: 2 },
    { id: "frying-pan", name: "Frying pan", joke: "Makes the sound you're thinking of", cost: 240, weight: 5, damage: 11, every: 5, from: 2 },
    { id: "rolling-pin", name: "Rolling pin", joke: "Grandma's favorite", cost: 380, weight: 5, damage: 16, every: 6, from: 3 },
    { id: "pizza-peel", name: "Pizza peel", joke: "It's basically an oar", cost: 600, weight: 6, damage: 23, every: 7, from: 3 },
    { id: "meat-hammer", name: "Meat hammer", joke: "There's hair on it", cost: 1000, weight: 6, damage: 36, every: 7, from: 4 },
    { id: "cleaver", name: "Butcher's cleaver", joke: "It hums when somebody's near", cost: 1800, weight: 6, damage: 52, every: 7, from: 5 },
    { id: "pizza-saw", name: "Pizza chainsaw", joke: "Sixteen slices a second", cost: 3400, weight: 8, damage: 80, every: 8, from: 6 },
    { id: "flamethrower", name: "Wood-fired flamethrower", joke: "900 degrees, crispy crust", cost: 7000, weight: 9, damage: 125, every: 9, from: 6 },
    { id: "mezzaluna", name: "Mezzaluna", joke: "Two handles, no regrets", sells: 250, weight: 3, damage: 8, every: 2.5, from: 3 },
    { id: "meteor-stone", name: "Meteor pizza stone", joke: "Still warm from space", sells: 500, weight: 7, damage: 45, every: 10, from: 4 },

    { id: "apron", name: "Leather apron", joke: "Wipes clean", cost: 130, weight: 3, health: 65, from: 2 },
    { id: "box-armor", name: "Pizza box armor", joke: "Corrugated for your safety", cost: 500, weight: 5, health: 135, from: 3 },
    { id: "steel-jacket", name: "Steel delivery jacket", joke: "Thirty minutes or it's dented", cost: 1500, weight: 7, health: 220, from: 4 },
    { id: "freezer-door", name: "Freezer door", joke: "Something is scratching on it", cost: 4000, weight: 9, health: 370, from: 5 },
    { id: "oven-suit", name: "Walking oven", joke: "Preheated. You are the pizza", cost: 9500, weight: 11, health: 600, from: 6 },
    { id: "iron-apron", name: "Cast iron apron", joke: "Do not swim", sells: 450, weight: 8, health: 270, from: 4 },

    // only good for selling
    { id: "silver-spoon", name: "Silver spoon", joke: "Somebody was born with this", sells: 25, weight: 1, from: 1 },
    { id: "garden-gnome", name: "Garden gnome", joke: "He saw everything", sells: 60, weight: 3, from: 1 },
    { id: "briefcase", name: "Locked briefcase", joke: "Ticking is probably normal", sells: 140, weight: 4, from: 2 },
    { id: "oil-painting", name: "Oil painting", joke: "The eyes follow the pizza", sells: 280, weight: 6, from: 3 },
    { id: "gold-tooth", name: "Gold tooth", joke: "Still attached to a bit of somebody", sells: 45, weight: 1, from: 1 },
    { id: "wedding-ring", name: "Wedding ring", joke: "The finger was optional", sells: 95, weight: 1, from: 2 },
    { id: "music-box", name: "Music box", joke: "It plays when you're not looking", sells: 190, weight: 3, from: 3 },
    { id: "jar-of-eyes", name: "Jar of eyes", joke: "They all blink at once", sells: 330, weight: 3, from: 4 },
    { id: "wax-head", name: "Wax head", joke: "It looks a little more like you every day", sells: 560, weight: 5, from: 5 },
    { id: "breathing-box", name: "Breathing pizza box", joke: "Don't open it. Don't close it either", sells: 950, weight: 6, from: 6 }
  ],

  // items that used to be in the game, and what they cost. Anybody who still had one gets this back
  removed: {
    "hot-sauce": 30, "flour-bomb": 85, "ghost-pepper": 220, "pressure-cooker": 550, "propane-tank": 1200,
    "oven-mitts": 50, "steel-gloves": 210, "oven-gauntlets": 650, "chain-gloves": 1500, "borrowed-hands": 3600,
    "colander": 90, "stock-pot": 270, "oven-helmet": 800, "welding-mask": 1900, "pig-head": 4200
  },

  /* ---------------- the shelves of the golden pizza machine ----------------
     Each one starts with only its cheapest item. Buying that shows the next one, and so on.
     what: which items go on it, by what they do.
     kept: bought once and kept forever, so only the next one is shown */
  shelves: [
    { name: "Backpacks", about: "Carry more. Yours forever", backpacks: true, kept: true },
    { name: "Gas", about: "Walk further. Yours forever", what: "gas", kept: true },
    { name: "Pizzas", about: "Walk further, eat more. Yours forever", what: "pizzas", kept: true },
    { name: "Weapons", about: "Your 4 strongest are used in a battle", what: "damage" },
    { name: "Healing", about: "One use, in a fight or on the road", what: "heals" },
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
      loot: ["gold-tooth", "silver-spoon", "water-bottle", "plastic-knife", "metal-fork"],
      good: ["wedding-ring", "music-box", "garden-gnome", "metal-fork", "pizza-cutter", "cleaver"],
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
      loot: ["gold-tooth", "water-bottle", "plastic-knife", "metal-fork", "silver-spoon"],
      good: ["wedding-ring", "jar-of-eyes", "pizza-cutter", "frying-pan", "blue-lasagna", "meat-hammer"],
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
      loot: ["wedding-ring", "silver-spoon", "silver-spoon", "first-aid", "briefcase"],
      good: ["music-box", "wax-head", "oil-painting", "briefcase", "mezzaluna", "box-armor", "rolling-pin", "iron-apron", "cleaver"],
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
      loot: ["gold-tooth", "plastic-knife", "metal-fork", "water-bottle"],
      good: ["wedding-ring", "jar-of-eyes", "breathing-box", "pizza-cutter", "briefcase", "frying-pan", "garden-gnome", "meat-hammer", "pizza-saw"],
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
      loot: ["gold-tooth", "water-bottle", "plastic-knife", "metal-fork"],
      good: ["music-box", "wax-head", "apron", "rolling-pin", "frying-pan", "meat-hammer"],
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
      loot: ["gold-tooth", "water-bottle", "first-aid", "first-aid"],
      good: ["jar-of-eyes", "breathing-box", "first-aid", "grandma-soup", "apron", "box-armor", "mezzaluna", "blue-lasagna", "bone-broth", "cleaver"],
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
      loot: ["wedding-ring", "water-bottle", "briefcase", "metal-fork"],
      good: ["wax-head", "breathing-box", "briefcase", "steel-jacket", "pizza-peel", "box-armor", "rolling-pin", "meteor-stone", "freezer-door"],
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
    loot: ["gold-tooth", "wedding-ring", "music-box", "jar-of-eyes", "silver-spoon", "water-bottle", "first-aid", "garden-gnome", "grandma-soup", "blue-lasagna"],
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
     Four battles each, in this order. harder multiplies the enemies' health and damage.
     The letter is its place on the map */
  dungeons: [
    {
      letter: "1", name: "The Grease Trap", harder: 1, color: "#6b8f2f",
      story: "A drain cover in the middle of a field. Something down there is still hungry.",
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
      letter: "2", name: "The Frozen Aisle", harder: 1, color: "#58a9d6",
      story: "A freezer door standing alone in the trees. The hum gets louder when you look at it.",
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
      letter: "3", name: "The Burnt Basement", harder: 0.95, color: "#e0632b",
      story: "Stairs going down, warm to the touch. Somebody forgot a pizza in 1987.",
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
      letter: "4", name: "The Last Topping", harder: 0.85, color: "#a04be0",
      story: "A pizza box the size of a house. It's open a crack. It's breathing.",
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
    machineOwned: "Plugged in and humming. It's on The Deliverer tab.",
    machineBuy: "Buy \u00b7 {n}",
    machineOpen: "Open The Deliverer",
    machineShort: "You need {n} more golden pizzas for the machine.",
    // the tab
    title: "The Deliverer",
    stats: {                  // shown when the mouse rests on one
      accuracy: "How many of their attacks hit. Quick enemies are harder to hit",
      health: "What they start with, before armor",
      dexterity: "How many enemy attacks they dodge",
      luck: "This much more golden pizzas from battles, and a better chance of finding items"
    },
    who: "Who's delivering?",
    whoNone: "You need a mascot first. Open some chests in the treasury.",
    out: "{who} is still out there, {n} from home.",
    packAbout: "Tap to pack or unpack. What goes along is lost if they don't come back.",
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
    beyond: "???",            // the tab that all four open
    beyondAbout: "?????",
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
    haven: "Gas, pizzas and health are full again. They won't let you in twice.",
    havenDoor: "The lights are on and it smells normal in here. They'll let you rest, but only once per delivery.",
    havenRest: "Go in and rest",
    havenPass: "Keep walking",
    havenUsed: "You already rested here. Nobody opens the door this time.",
    lowSteps: "The nearest place to rest is {n} steps away. You have {left}.",
    enter: "Ring the doorbell",
    walkOn: "Get out of here",
    enterDungeon: "Go down",
    enterAgain: "Go back in",
    beat: "{enemy} is out cold.",
    deeper: "Go deeper",
    leave: "Leave with the loot",
    leaveHungry: "You're out of gas or pizzas. Leaving now means not making it.",
    cleared: "{place} is clear! It's a safe haven now, and there's a safe path to it.",
    foundBlack: "You found... ???",
    tooFull: "{n} over what the backpack holds. Drop something."
  }
};
