/* The Explorer's settings: the last part of Pizza Clicker, a first person shooter on an alien spaceship.
   It opens once all four mystery dungeons in The Deliverer are beaten. Beating it is the end of the game.
   Change something, save this file, then refresh the game page to see it.

   - The same rules as pizza-settings.js: keep the "quotes" and the commas.
   - Distances are in meters, times in seconds. */
if (window.PIZZA_SETTINGS) window.PIZZA_SETTINGS.explorer = {

  breakSeconds: 8,         // how long the four ??? pizzas take to break the screen, every time The Deliverer's tab is opened

  /* ---------------- you ---------------- */
  walk: 4.6,               // meters a second
  sprint: 7.4,             // with Shift
  jump: 1.5,               // how high you jump. Tables are about 1 meter, and the tallest crates and the eggs 1.7
  gravity: 16,             // how fast you come back down
  magazine: 20,            // bullets before you have to reload. There's no end to the magazines
  reloadSeconds: 1.3,
  shotsPerSecond: 7,       // one shot for every click, and never faster than this
  lives: 5,                // for the whole ship. Every hit takes one, and only health packs give them back
  // the last alien in every room drops a health pack. heals: how many lives (0 is no packs), never above the number above. reach: how close you have to walk
  pack: { heals: 1, reach: 1.3 },
  safeAfterHit: 1,         // nothing can hit you for this long after a hit

  /* ---------------- the aliens ----------------
     health is counted in points. A body shot takes 2, a headshot takes 5 */
  bodyShot: 2,
  headShot: 5,
  alien: {
    health: 10,            // 5 body shots or 2 headshots
    speed: [3.7, 4.8],     // each one is somewhere in between. You walk at 4.6
    reach: 1.7,            // how close they have to be to hit you
    windUp: 0.45,          // how long they swing first. Step back in time and they miss
    rest: 0.9              // and how long they wait after it
  },
  // the juiced up ones: bigger, faster than you can walk, and much harder to kill. size: 1 is a normal one
  strong: { health: 20, speed: [5, 5.8], reach: 2, windUp: 0.45, rest: 0.8, size: 1.4 },
  // the small ones in the rooms: 1 headshot, or 5 body shots because a body shot only takes 1. head: 1 is a head that fits its size.
  // the slowest small one is as fast as the fastest normal one
  small: { health: 5, bodyShot: 1, speed: [4.8, 5.3], reach: 1.4, windUp: 0.4, rest: 1, size: 0.55, head: 0.9 },
  tiny: { health: 2, speed: [4.8, 5.3], reach: 1.4, windUp: 0.4, rest: 1, size: 0.55, head: 0.9 },     // the little ones the boss makes. Any hit kills them

  /* ---------------- where they come from ----------------
     the numbers are meters from you, closest and farthest */
  firstWave: [7, 16],      // from the door you come in through
  laterWaves: [5, 10],     // out of the ceiling and up through the floor
  nextWaveAt: 2,           // the next ones come when only this many are left
  // staying in one place: they dig up right under you
  camping: {
    meters: 4.5,           // you have to get this far away from where you were...
    seconds: 5,            // ...within this many seconds
    again: 3.5,            // and as long as you don't, more come this often
    warning: 1.1,          // how long the floor glows first
    hitsWithin: 1.2,       // standing this close when they come up costs a life
    most: 14               // none of these when there are already this many aliens
  },

  /* ---------------- the rooms, in a straight line ----------------
     wide and long: how big. waves: how many aliens. The first ones are waiting, the next ones come from the ceiling and the floor.
     small: how many of the ones in each wave are small.
     strong: how many juiced up ones come along with each wave.
     color: the lights. things: what's in there (crates, pods, tables, tanks, eggs or engines) */
  rooms: [
    { name: "Airlock", wide: 9, long: 11, color: "#6fb7ff", things: "", waves: [], strong: [] },
    { name: "Cargo hold", wide: 16, long: 24, color: "#ffc27a", things: "crates", waves: [5, 4], small: [2, 2], strong: [0, 1] },
    { name: "Sleeping pods", wide: 14, long: 28, color: "#7ad7ff", things: "pods", waves: [6, 6], small: [2, 3], strong: [0, 1] },
    { name: "Space kitchen", wide: 18, long: 24, color: "#ffe0a0", things: "tables", waves: [7, 6], small: [3, 3], strong: [1, 1] },
    { name: "Laboratory", wide: 18, long: 28, color: "#8dff9a", things: "tanks", waves: [7, 7], small: [3, 3], strong: [1, 1] },
    { name: "The nursery", wide: 20, long: 30, color: "#e07aff", things: "eggs", waves: [8, 8], small: [4, 4], strong: [1, 2] },
    { name: "Engine room", wide: 22, long: 34, color: "#ff8a5c", things: "engines", waves: [8, 9], small: [3, 4], strong: [2, 2] }
  ],

  /* ---------------- the last room ---------------- */
  boss: {
    room: "Something is breathing",
    name: "The Mother Topping",
    health: 180,           // headshots. Anywhere else doesn't hurt it
    wide: 34, long: 38,
    firstBeam: 7,          // seconds until the first beams
    beamEvery: 8,          // and between them after that. A little faster the less health it has
    charge: 2.4,           // how long its eyes glow before they come. Time to get behind a pillar
    beamLasts: 1.5,        // how long you have to stay behind it
    beamHit: 1,            // how many lives a beam takes
    beamSpeed: 8,          // how fast the beams follow you
    tinyEvery: 7,          // seconds between new tiny aliens
    tinies: 4,             // how many at once...
    mostTinies: 9,         // ...and never more than this
    strongEvery: 3,        // every third time, a juiced up one comes along...
    mostStrong: 2,         // ...but never more than this
    floorEvery: 11,        // seconds between normal ones coming up through the floor around you
    floor: 2,              // how many at once
    packEvery: 30          // every 30th alien you kill in here drops a health pack. 0 is never
  },

  words: {
    // on The Deliverer's tab
    title: "The Explorer",
    skip: "Click to skip",       // while the screen is breaking, from the second time on
    broke: "The four ??? pizzas hum in the same key. Then the screen breaks.",
    about: "Behind it is a spaceship. It isn't empty.",
    enter: "ENTER THE EXPLORER",
    again: "Go back in",
    back: "Back to The Deliverer",
    phone: "Please don't play this on a phone. It's made for a keyboard and a mouse, so open the game on a computer if you can.",
    phoneAnyway: "Play on a phone anyway",
    // the ship
    how: "W A S D to move, Shift to sprint, Space to jump, click to shoot, R to reload, E to open doors, Esc to pause.",
    howTouch: "Left thumb moves, right thumb looks around. Doors open by themselves.",
    tips: "You'll probably need a mouse and keyboard for this, above all for the boss fight at the end. Clear every room to open the next door. You have five lives for the whole ship. The last alien in every room drops a health pack that gives one back. Aim for the head, above all on the small ones. Keep moving: if you stay in one place, they dig up right under you.",
    start: "Go in",
    resume: "Keep going",
    leave: "Leave the ship",
    paused: "Paused",
    leaveAbout: "Leaving means starting over from the airlock.",
    leaveBoss: "You found the last door, so you'd start there next time.",
    openDoor: "E  open the door",
    openDoorTouch: "Walk into the door",
    left: "{n} left",
    clear: "Clear. The next door is open to you",
    clearPack: "Clear. The last one dropped a health pack",
    pack: "One of them dropped a health pack",
    healed: "+1 life",
    packFull: "You already have all your lives",
    waveComing: "More of them: above and below you",
    below: "UNDER YOU. MOVE",
    hide: "HIDE BEHIND A PILLAR",
    reload: "R  reload",
    reloading: "RELOADING",
    dead: "They got you",
    deadAbout: "The ship spits you back out.",
    noMouse: "Mouse stuck? Press Esc for the pause menu, wait a second, then click \"Keep going\". That should fix it. Until then, hold the right button to look around.",
    noScreen: "This needs WebGL, and this browser has it turned off.",
    // the end
    over: "GAME OVER",
    won: "You beat Pizza Clicker!",
    wonAbout: "The Mother Topping is dead, and she was delicious. It took you {time} and {shots} shots, {heads}% of them to the head.",
    star: "\u2605 This pizzeria earned a star. From now on everything you bake is worth {n}% more, forever.",
    noStar: "This pizzeria already had its star. Start over to earn another one.",
    ask: "Do you want to start over with a new pizzeria? You keep your name, your stars and your place on the leaderboard. Everything else is gone.",
    startOver: "Start over",
    keep: "Keep this pizzeria"
  }
};
