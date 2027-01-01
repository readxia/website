/* rojo — pizza clicker (pizza-clicker.html)
   Progress is saved in the visitor's own browser with localStorage, no database.
   Every name, joke and number is in pizza-settings.js. This file is how the game works.
*/
(function () {
  'use strict';

  var game = document.querySelector('.clicker');
  if (!game) return;

  var SET = window.PIZZA_SETTINGS;
  if (!SET) {   // a typo stops the settings file from loading at all
    game.querySelector('.ck-msg').textContent = 'The game can\'t start: pizza-settings.js has a typo in it.';
    return;
  }
  var WORDS = SET.words, HELPERS = SET.helpers, CLICK_UPGRADES = SET.clickUpgrades;
  // the ones whose script is on the page
  var GAMES = SET.miniGames.filter(function (g) { return (window.PIZZA_MINIGAMES || {})[g.type]; });

  var SAVE_KEY = 'rojo-pizza-clicker';
  var SAVE_EVERY = 5000;                        // ms

  var UPGRADES = CLICK_UPGRADES.slice();
  CLICK_UPGRADES.forEach(function (u) { u.effect = describe(u, ''); });
  HELPERS.forEach(function (h) {
    h.upgrades.forEach(function (u, i) {
      u.id = h.id + '-' + (i + 1);
      u.helper = h.id;
      u.name = u.name || h.name + ' upgrade ' + (i + 1);
      u.effect = describe(u, h.name);
      UPGRADES.push(u);
    });
    // the same ones for every helper, for owning 10, 20, 30...
    h.milestones = SET.milestones.map(function (m) {
      var u = {
        id: h.id + '-at-' + m.own, helper: h.id, own: m.own, times: m.times, joke: m.joke, tag: String(m.own), picture: pictureOf(h),
        name: m.name + ' ' + h.name.toLowerCase(), cost: Math.ceil(listPrice(h, m.own) * SET.milestoneCost)
      };
      if (h.clickMilestones) u.clickBoost = h.clickMilestones;
      u.effect = describe(u, h.name);
      UPGRADES.push(u);
      return u;
    });
  });
  // the arcade's own, once a mini game is bought
  GAMES.forEach(function (g) {
    (g.upgrades || []).forEach(function (u, i) {
      u.id = g.id + '-game-' + (i + 1);
      u.game = g;
      u.picture = pictureOf(g);
      u.effect = describe(u, g.name);
      UPGRADES.push(u);
    });
  });
  // what a helper costs when you have n of them, before discounts. Slower after SET.slowAfter
  function listPrice(h, n) {
    return h.cost * Math.pow(SET.priceGrowth, Math.min(n, SET.slowAfter)) * Math.pow(SET.slowGrowth, Math.max(0, n - SET.slowAfter));
  }
  var VAULT = SET.treasury, COMPACTOR = VAULT.compactor;
  var ALL_UPGRADES = UPGRADES.concat(COMPACTOR);
  // the rules of deliverer.js. Missing if one of its settings has a typo, and then that part stays closed
  var TRIPS = window.PIZZA_DELIVERY;
  // everyone who can come out of a chest
  var PEOPLE = [];
  function addPeople(list, chest) {
    list.forEach(function (who) {
      who.chest = chest;
      who.stats = Object.assign({ accuracy: 80, health: 50, dexterity: 20, luck: 20 }, who.stats);
      who.best = Object.assign({}, who.stats, who.best);
      PEOPLE.push(who);
    });
  }
  VAULT.chests.forEach(function (chest) { addPeople([chest.limited], chest); });
  addPeople(VAULT.standard, null);

  // the line under an upgrade's name saying what it does. Bonuses of the same kind add up before they count, so those
  // say +25%. Whatever really multiplies says 2\u00d7, and only discounts take their % off what's left
  function describe(u, name) {
    var out = [];
    if (u.times) out.push(name + ' bakes ' + u.times + '\u00d7 as fast');
    if (u.times && !name) out[0] = 'Clicks are worth ' + u.times + '\u00d7 as much, apart from what they earn from your per second';
    if (u.percent) out.push('Clicks also earn ' + u.percent + '% of your per second, before click bonuses');
    if (u.clickBoost) out.push('Click bonus: +' + u.clickBoost + '%');
    if (u.combo) out.push('Clicking fast builds a combo, up to +' + u.combo + '% after ' + SET.comboClicks + ' clicks');
    if (u.pays) out.push(name + ' pays +' + u.pays + '%');
    if (u.golden) out.push(u.golden + ' golden pizzas for every ' + SET.treasury.goldenHits + ' hits in ' + name);
    if (u.clickAdd) out.push('Each ' + name + ' adds ' + u.clickAdd + ' to every click, before click bonuses');
    if (u.clickPercent) out.push('Each ' + name + ' adds ' + u.clickPercent + '% of your per second to every click, before click bonuses');
    if (u.selfBoost) out.push('Each ' + name + ' gives all of them +' + u.selfBoost + '% speed');
    if (u.boostAll) out.push('Each ' + name + ' gives every helper +' + u.boostAll + '% speed');
    if (u.packBoost) out.push(name + ' gets +' + u.packBoost + '% speed for every 10 helpers you own, of any kind');
    if (u.discount) out.push('Every helper costs ' + u.discount + '% less');
    if (u.awayHours) out.push('Helpers keep baking ' + u.awayHours + ' hours longer while you\'re away');
    if (u.awaySpeed) out.push('Helpers get +' + u.awaySpeed + '% speed while you\'re away, or after ' + SET.idleAfter + ' seconds without a click');
    if (u.deliverySeconds) out.push('Deliveries while the game is open bring ' + u.deliverySeconds + ' more seconds of baking');
    if (u.deliverySooner) out.push('Deliveries come ' + u.deliverySooner + ' seconds sooner');
    if (u.mentor) out.push('Each ' + name + ' gives every helper above it +' + u.mentor + '% speed');
    if (u.gamePercent) out.push('Mini games pay +' + u.gamePercent + '%');
    if (u.mascotBoost) out.push('Each ' + name + ' makes the baking bonus of your mascots ' + u.mascotBoost + '% bigger');
    if (u.luckyChance) out.push('+' + u.luckyChance + '% chance for a click to be lucky');
    if (u.luckyTimes) out.push('Adds ' + u.luckyTimes + '\u00d7 to what lucky clicks are worth');
    return out.join('. ');
  }

  /* ---------------- saving ---------------- */
  function fresh() {
    return {
      name: '', pizzas: 0, total: 0, owned: {}, upgrades: {}, games: {}, best: {},
      // where every pizza of total came from. baked: by each helper. early: from before this was counted
      baked: {}, from: { clicks: 0, deliveries: 0, games: 0, early: 0 }, clicks: 0, lucky: 0, rounds: 0, opened: Date.now(),
      ready: {},                          // when each mini game can be played again
      keys: 0, goldenPizzas: 0, goldenPart: 0, people: {}, pity: {},
      press: { queue: 0, done: 0 },       // keys being made, seconds into this one
      keysMade: 0,                        // keys paid for so far, which sets the next one's price
      slowFrom: null,                     // keysMade when prices started rising slower
      deliverer: TRIPS ? TRIPS.fresh() : null,
      // beating the game. stars: how many times. wins: when, and what it took. won: this pizzeria already did it.
      // before: pizzas baked in earlier pizzerias. All but won stay after starting over
      stars: 0, wins: [], won: 0, before: 0,
      time: Date.now()
    };
  }
  function cleanName(v) {
    return typeof v === 'string' ? Array.from(v.replace(/\s+/g, ' ').trim()).slice(0, 24).join('') : '';
  }
  function num(v) { return typeof v === 'number' && isFinite(v) && v > 0 ? v : 0; }

  var retired = 0;      // golden pizzas just given for mascots that left, until the player is told
  // null when there's no save, or the browser blocks storage
  function read() {
    try { return clean(JSON.parse(localStorage.getItem(SAVE_KEY))); } catch (e) { return null; }
  }
  // a save with anything odd in it fixed. null when it isn't one
  function clean(raw) {
    try {
      if (!raw || typeof raw !== 'object') return null;
      var s = fresh();
      s.name = cleanName(raw.name);
      s.pizzas = num(raw.pizzas);
      s.total = Math.max(num(raw.total), s.pizzas);
      HELPERS.forEach(function (h) { s.baked[h.id] = num(raw.baked && raw.baked[h.id]); });
      if (raw.from) Object.keys(s.from).forEach(function (k) { s.from[k] = num(raw.from[k]); });
      else s.from.early = s.total;
      ['clicks', 'lucky', 'rounds'].forEach(function (k) { s[k] = Math.floor(num(raw[k])); });
      s.opened = num(raw.opened);           // 0: nobody knows anymore
      s.keys = Math.floor(num(raw.keys));
      s.goldenPizzas = Math.floor(num(raw.goldenPizzas));
      s.goldenPart = Math.min(1, num(raw.goldenPart));
      if (raw.press) s.press = {
        queue: Math.floor(num(raw.press.queue)), done: num(raw.press.done)
      };
      s.keysMade = Math.floor(num(raw.keysMade));
      if (typeof raw.slowFrom === 'number') s.slowFrom = Math.floor(num(raw.slowFrom));
      PEOPLE.forEach(function (p) {
        var copies = Math.min(VAULT.maxCopies, Math.floor(num(raw.people && raw.people[p.id])));
        if (copies) s.people[p.id] = copies;
      });
      // copies of mascots that are no longer in the game turn into golden pizzas
      var gone = Object.keys(raw.people || {}).reduce(function (sum, id) {
        return sum + (PEOPLE.some(function (p) { return p.id === id; }) ? 0 : Math.min(VAULT.maxCopies, Math.floor(num(raw.people[id]))));
      }, 0) * VAULT.retiredGolden;
      s.goldenPizzas += gone;
      if (gone) retired = gone;
      ['all'].concat(VAULT.chests.concat(VAULT.finalChest).map(function (c) { return c.id; })).forEach(function (id) {
        var was = raw.pity && raw.pity[id];
        // five is what older saves call it
        if (was) s.pity[id] = { count: Math.floor(num(was.count) || num(was.five)) };
      });
      // without the rules it's kept as it is, so nothing is lost while a typo gets fixed
      s.deliverer = TRIPS ? TRIPS.clean(raw.deliverer, function (id) { return !!s.people[id]; }) : raw.deliverer || null;
      s.time = num(raw.time) || s.time;
      s.stars = Math.floor(num(raw.stars));
      s.wins = (Array.isArray(raw.wins) ? raw.wins : []).filter(function (w) { return w && num(w.at); }).slice(-50)
        .map(function (w) { return { at: num(w.at), total: num(w.total), seconds: num(w.seconds) }; });
      s.won = raw.won ? 1 : 0;
      s.before = num(raw.before);
      HELPERS.forEach(function (h) { s.owned[h.id] = Math.floor(num(raw.owned && raw.owned[h.id])); });
      ALL_UPGRADES.forEach(function (u) { if (raw.upgrades && raw.upgrades[u.id]) s.upgrades[u.id] = 1; });
      GAMES.forEach(function (g) {
        if (raw.games && raw.games[g.id]) s.games[g.id] = 1;
        s.best[g.id] = Math.floor(num(raw.best && raw.best[g.id]));
        if (raw.ready && num(raw.ready[g.id]) > Date.now()) s.ready[g.id] = num(raw.ready[g.id]);
      });
      return slowKeys(s);
    } catch (e) { return null; }
  }

  var canSave = true;
  function save() {
    state.time = Date.now();
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
      canSave = true;
    } catch (e) {
      if (canSave) say('This browser is blocking saves, so progress will be lost when you leave.');
      canSave = false;
    }
  }

  /* ---------------- the maths ---------------- */
  var state = fresh();

  function owned(id) { return state.owned[id] || 0; }
  // what beating the game is worth
  function starTimes() { return 1 + state.stars * SET.starBoost / 100; }
  function has(u) { return !!state.upgrades[u.id]; }
  function named(h) { return h.upgrades.filter(has); }
  function bought(h) { return named(h).concat(h.milestones.filter(has)); }

  // everything the bought helper upgrades add up to, apart from a helper's own speed
  function bonuses() {
    var b = {
      clickAdd: 0, clickShare: 0, boostAll: 1, price: 1, packs: 0,
      awayHours: SET.awayHours, awaySpeed: SET.awaySpeed,
      deliverySeconds: 0, deliveryEvery: SET.deliveryEvery, luckyChance: SET.luckyChance / 100, luckyTimes: SET.luckyTimes,
      mentor: {}, gamePay: 1, mascots: 1,
      clickBoost: 1, combo: 0
    };
    CLICK_UPGRADES.filter(has).forEach(function (u) {
      b.clickBoost += (u.clickBoost || 0) / 100;
      b.combo += (u.combo || 0) / 100;
      b.luckyChance += (u.luckyChance || 0) / 100;
      b.luckyTimes += u.luckyTimes || 0;
    });
    HELPERS.forEach(function (h, i) {
      var n = owned(h.id);
      b.packs += n;
      bought(h).forEach(function (u) {
        b.clickAdd += (u.clickAdd || 0) * n;
        b.clickBoost += (u.clickBoost || 0) / 100;
        b.clickShare += (u.clickPercent || 0) * n / 100;
        b.boostAll += (u.boostAll || 0) * n / 100;
        b.price *= 1 - (u.discount || 0) / 100;
        b.awayHours += u.awayHours || 0;
        b.awaySpeed += (u.awaySpeed || 0) / 100;
        b.deliverySeconds += u.deliverySeconds || 0;
        b.deliveryEvery -= u.deliverySooner || 0;
        b.luckyChance += (u.luckyChance || 0) / 100;
        b.luckyTimes += u.luckyTimes || 0;
        if (u.mentor) HELPERS.slice(0, i).forEach(function (above) {
          b.mentor[above.id] = (b.mentor[above.id] || 1) + u.mentor * n / 100;
        });
        b.gamePay += (u.gamePercent || 0) / 100;
        b.mascots += (u.mascotBoost || 0) * n / 100;
      });
    });
    b.packs = Math.floor(b.packs / 10);
    // the powers of every mascot the player has
    b.power = powers();
    b.price *= 1 - b.power.cheaper / 100;
    b.awaySpeed += b.power.night / 100;
    b.deliverySeconds += b.power.freight;
    b.luckyTimes += b.power.lucky;
    b.gamePay += b.power.arcade / 100;
    b.deliveryEvery = Math.max(5, b.deliveryEvery);
    return b;
  }
  // what the next n cost together
  function price(h, b, n) {
    var sum = 0;
    for (var i = 0; i < (n || 1); i++) sum += Math.ceil(listPrice(h, owned(h.id) + i) * b.price);
    return sum;
  }
  function rateOf(h, b) {
    var times = 1, self = 1, pack = 1;
    bought(h).forEach(function (u) {
      times *= u.times || 1;
      self += (u.selfBoost || 0) * owned(h.id) / 100;
      pack += (u.packBoost || 0) * b.packs / 100;
    });
    return h.perSecond * times * self * pack * b.boostAll * (b.mentor[h.id] || 1);
  }
  function helpersBake(b) {
    return HELPERS.reduce(function (sum, h) { return sum + owned(h.id) * rateOf(h, b); }, 0);
  }
  // each mascot adds this % of the helpers' speed at a level
  function bakesAt(p, level, b) { return level ? VAULT.bakes[p.chest ? 'limited' : 'standard'][level - 1] * b.mascots : 0; }
  function abilityOf(p, b) { return bakesAt(p, state.people[p.id], b); }
  // how strong a mascot's own power is at a level. The last level is a big jump
  function powerOf(p, level) {
    if (level >= VAULT.maxCopies) return p.power.max;
    return +(p.power.start + p.power.level * (Math.max(1, level || 1) - 1)).toFixed(2);
  }
  // everything the mascots' powers add up to, by kind
  function powers() {
    var all = { chests: 0, hits: 0, grows: 0, jackpot: 0, keyback: 0, rounds: 0, delivery: 0, drops: 0, dreams: 0, keys: 0,
      clicks: 0, arcade: 0, night: 0, freight: 0, cheaper: 0, ovens: 0, lucky: 0 };
    mascots().forEach(function (p) { all[p.power.kind] += powerOf(p, state.people[p.id]); });
    return all;
  }
  // everyone the player has found. They all help, all the time
  function mascots() { return PEOPLE.filter(function (p) { return state.people[p.id]; }); }
  // what mascots and stars multiply every helper by
  function everyone(b) {
    return mascots().reduce(function (sum, p) { return sum + abilityOf(p, b) / 100; }, 1) * (1 + b.power.ovens / 100) * starTimes();
  }
  function perSecond(b) { return helpersBake(b) * everyone(b); }
  function perClick(b) {
    var times = 1, share = b.clickShare;
    CLICK_UPGRADES.forEach(function (u) {
      if (!state.upgrades[u.id]) return;
      times *= u.times || 1;
      share += (u.percent || 0) / 100;
    });
    return ((SET.pizzasPerClick + b.clickAdd) * times * starTimes() + share * perSecond(b)) * (1 + b.power.clicks / 100) * b.clickBoost;
  }
  // an average round pays g.rewardMinutes of the helpers' baking plus nonstop clicking, lucky clicks included
  function perHit(g, b) {
    var click = perClick(b) * (1 + b.luckyChance * (b.luckyTimes - 1)) * (1 + b.combo * SET.comboInGames);
    var extra = (g.upgrades || []).filter(has).reduce(function (sum, u) { return sum + (u.pays || 0) / 100; }, 1);
    return g.rewardMinutes * 60 * (perSecond(b) + SET.focusedClicks * click) / g.averageHits * b.gamePay * extra;
  }
  // every limited mascot speeds it up, and it's instant with all of them
  function secondsPerKey() {
    var limited = mascots().filter(function (p) { return p.chest; }).length;
    if (limited === VAULT.chests.length) return 0;
    return VAULT.secondsPerKey * (1 - Math.min(90, limited * VAULT.limitedFaster + powers().keys) / 100);
  }
  // with every limited mascot maxed, key prices rise slower from the next key on, so everyone can be maxed
  function slowKeys(s) {
    if (s.slowFrom === null && VAULT.chests.every(function (c) { return s.people[c.limited.id] >= VAULT.maxCopies; })) s.slowFrom = s.keysMade;
    return s;
  }
  // what a number of keys cost together, after this many have been made
  function keysCost(count, after) {
    var slow = state.slowFrom === null ? Infinity : state.slowFrom, end = after + count;
    // n keys, each costing g times the one before it
    function run(n, g) { return n <= 0 ? 0 : g === 1 ? n : (Math.pow(g, n) - 1) / (g - 1); }
    var flat = Math.min(end, 0) - Math.min(after, 0);           // below 0: keys from saves before prices went up
    var from = Math.max(after, 0), later = Math.max(from, slow);
    return Math.ceil(VAULT.pizzasPerKey * (flat +
      (from < slow ? Math.pow(VAULT.keyGrowth, from) * run(Math.min(end, slow) - from, VAULT.keyGrowth) : 0) +
      (end > slow ? Math.pow(VAULT.keyGrowth, slow) * Math.pow(VAULT.finalKeyGrowth, later - slow) * run(end - later, VAULT.finalKeyGrowth) : 0)));
  }
  function affordableKeys() {
    function can(n) { return keysCost(n, state.keysMade) <= state.pizzas; }
    var low = 0, high = 1;
    while (can(high)) { low = high; high *= 2; }
    while (high - low > 1) {
      var mid = Math.floor((low + high) / 2);
      if (can(mid)) low = mid; else high = mid;
    }
    return low;
  }
  // the compactor works through its queue. Returns how many keys came out
  function crush(seconds) {
    var p = state.press, each = secondsPerKey();
    if (!p.queue) return 0;
    p.done += seconds;
    var made = each ? Math.min(p.queue, Math.floor(p.done / each + 1e-9)) : p.queue;
    p.queue -= made;
    p.done = p.queue ? Math.max(0, p.done - made * each) : 0;
    state.keys += made;
    return made;
  }
  // from: one of the ones in state.from
  function earn(n, from) {
    state.pizzas += n;
    state.total += n;
    if (from) state.from[from] += n;
  }
  // the helpers bake for this many seconds, and everyone's part is written down. Returns how many pizzas
  function bake(seconds, b) {
    var all = everyone(b), sum = 0;
    if (!(seconds > 0)) return 0;
    HELPERS.forEach(function (h) {
      var n = owned(h.id) * rateOf(h, b) * all * seconds;
      if (!n) return;
      state.baked[h.id] = (state.baked[h.id] || 0) + n;
      sum += n;
    });
    earn(sum);
    return sum;
  }
  // golden pizzas can come in parts, like 10 a minute. Only whole ones are given. Returns how many
  function earnGolden(n) {
    var all = state.goldenPart + n, whole = Math.floor(all + 1e-9);
    state.goldenPart = Math.max(0, all - whole);
    state.goldenPizzas += whole;
    return whole;
  }
  function goldenText(n) { return fmt(n) + ' ' + (n === 1 ? VAULT.words.goldenOne : VAULT.words.golden); }
  // what the mascots add to a mini game round
  function gameSum(g, what) { return (g.upgrades || []).filter(has).reduce(function (sum, u) { return sum + (u[what] || 0); }, 0); }
  function goldenRound(g, hits) {
    var p = powers();
    return Math.floor(hits / VAULT.goldenHits) * (p.hits + gameSum(g, 'golden')) + (hits >= VAULT.goldenHits ? p.rounds : 0);
  }
  function isOffered(u) {
    if (has(u)) return false;
    if (u.game) return !!state.games[u.game.id] && state.total >= u.cost * SET.revealAt;
    return u.helper ? owned(u.helper) >= u.own : state.total >= u.cost * SET.revealAt;
  }

  var UNITS = ['million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion', 'septillion', 'octillion',
    'nonillion', 'decillion', 'undecillion', 'duodecillion', 'tredecillion', 'quattuordecillion', 'quindecillion', 'sexdecillion',
    'septendecillion', 'octodecillion', 'novemdecillion', 'vigintillion'];
  function fmt(n, decimals) {
    if (n < 1e6) {
      return n < 1000 && decimals
        ? (Math.floor(n * 10 + 1e-6) / 10).toLocaleString('en-US')
        : Math.floor(n + 1e-6).toLocaleString('en-US');
    }
    var i = Math.floor(Math.log10(n) / 3 + 1e-9) - 2;
    if (i >= UNITS.length) return n.toExponential(2).replace('e+', 'e');
    return (Math.floor(n / Math.pow(1000, i + 2) * 100 + 1e-6) / 100).toFixed(2) + ' ' + UNITS[i];
  }

  /* ---------------- drawing ---------------- */
  var $ = function (sel) { return game.querySelector(sel); };
  var countEl = $('.ck-count b'), rateEl = $('.ck-rate'), pizza = $('.ck-pizza'), stage = $('.ck-stage');
  var helpersEl = $('.ck-helpers'), upgradesEl = $('.ck-upgrades');
  var msgEl = $('.ck-msg'), resetBtn = $('.ck-reset');
  $('.ck-unit').textContent = WORDS.unit;
  $('.ck-games-title').textContent = WORDS.miniGamesTitle;
  $('.ck-upgrades-title').textContent = WORDS.upgradesTitle;
  $('.ck-helpers-title').textContent = WORDS.helpersTitle;
  document.querySelector('.ck-bought-title').textContent = WORDS.boughtTitle;
  $('.ck-saves').textContent = WORDS.savesNote;
  resetBtn.textContent = WORDS.startOver;
  if (window.PIZZA_SOUND) $('.ck-main').appendChild(PIZZA_SOUND.controls());

  var msgTimer;
  function say(text) {
    msgEl.textContent = text;
    clearTimeout(msgTimer);
    msgTimer = setTimeout(function () { msgEl.textContent = ''; }, 8000);
  }

  function setText(el, text) { if (el.textContent !== text) el.textContent = text; }
  // a number with what it counts, like 24 owned
  function setAmount(el, number, unit) {
    if (el.textContent === number + ' ' + unit) return;
    var small = document.createElement('small');
    small.textContent = unit;
    el.textContent = number + ' ';
    el.appendChild(small);
  }
  function setPrice(el, n) { setAmount(el, fmt(n), n === 1 ? WORDS.unitOne : WORDS.unit); }

  function pictureOf(thing) { return thing.picture || 'assets/pizza/' + thing.id + '.svg'; }

  // a helper looks like the furthest upgrade you've bought for it
  function lookOf(h) {
    var level = 0;
    h.upgrades.forEach(function (u, i) { if (state.upgrades[u.id]) level = i + 1; });
    return level && !h.picture ? 'assets/pizza/' + h.id + '-look-' + level + '.svg' : pictureOf(h);
  }
  function setLook(pic, h, src) {
    pic.onerror = function () {                    // no picture made for that upgrade
      pic.onerror = function () { pic.style.visibility = 'hidden'; };
      pic.src = pictureOf(h);
    };
    pic.src = src;
  }

  function makeItem(thing, onBuy) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ck-item';
    btn.innerHTML = '<img class="ck-pic" alt="" width="48" height="48" draggable="false"><span class="ck-name"></span><span class="ck-owned"></span>' +
      '<span class="ck-about"><span class="ck-effect"></span><span class="ck-note"></span></span><span class="ck-price"></span>';
    var pic = btn.querySelector('.ck-pic');
    pic.onerror = function () { pic.style.visibility = 'hidden'; };    // no picture made for it yet
    pic.src = pictureOf(thing);
    btn.addEventListener('click', onBuy);
    return {
      btn: btn, pic: pic, name: btn.querySelector('.ck-name'), owned: btn.querySelector('.ck-owned'),
      effect: btn.querySelector('.ck-effect'), note: btn.querySelector('.ck-note'), price: btn.querySelector('.ck-price')
    };
  }
  // aria-disabled rather than disabled, so keyboard focus isn't lost after buying
  function setAffordable(btn, yes) { btn.setAttribute('aria-disabled', yes ? 'false' : 'true'); }

  function pay(cost) {
    if (state.pizzas < cost) return false;
    state.pizzas -= cost;
    return true;
  }

  // how many helpers one click buys
  var buying = 1, amounts = $('.ck-amounts');
  amounts.setAttribute('aria-label', WORDS.buyAmount);
  SET.buyAmounts.forEach(function (n) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = '\u00d7' + n;
    b.setAttribute('aria-pressed', n === buying);
    b.addEventListener('click', function () {
      buying = n;
      [].forEach.call(amounts.children, function (other) { other.setAttribute('aria-pressed', other === b); });
      draw();
    });
    amounts.appendChild(b);
  });
  var helperItems = HELPERS.map(function (h) {
    var item = makeItem(h, function () {
      if (!pay(price(h, bonuses(), buying))) return;
      state.owned[h.id] = owned(h.id) + buying;
      save();
      draw();
    });
    // the upgrades bought for it, on a strip under its button
    item.box = document.createElement('div');
    item.box.className = 'ck-helper';
    item.badges = document.createElement('div');
    item.badges.className = 'ck-badges';
    item.pics = document.createElement('span');
    item.next = document.createElement('small');
    item.badges.append(item.pics, item.next);
    item.box.append(item.btn, item.badges);
    item.baked = document.createElement('span');
    item.baked.className = 'ck-baked';
    item.making = document.createElement('span');
    item.making.className = 'ck-making';
    item.btn.querySelector('.ck-about').prepend(item.making);
    item.btn.querySelector('.ck-about').append(item.baked);
    helpersEl.appendChild(item.box);
    return item;
  });
  function drawBadges(h, item) {
    var mine = named(h), steps = h.milestones.filter(has), key = mine.concat(steps).map(function (u) { return u.id; }).join();
    // always there, so nothing below it moves when the first upgrade is bought
    var next = h.milestones.find(function (u) { return u.own > owned(h.id); });
    setText(item.next, next ? WORDS.nextUpgrade.replace('{n}', next.own) : WORDS.allUpgrades);
    if (key === item.shown) return;
    item.shown = key;
    setLook(item.pic, h, lookOf(h));
    item.pics.textContent = '';
    mine.forEach(function (u) { item.pics.appendChild(makeBadge(u)); });
    if (steps.length) {            // all of these together in one badge
      var times = steps.reduce(function (all, u) { return all * u.times; }, 1), shown = times < 100 ? +times.toFixed(2) : fmt(times), last = steps[steps.length - 1];
      var all = makeBadge({ picture: last.picture, name: last.name, joke: last.joke,
        effect: WORDS.milestones.replace('{n}', steps.length).replace('{all}', h.milestones.length).replace('{x}', shown) });
      all.appendChild(document.createElement('em')).textContent = '\u00d7' + shown;
      item.pics.appendChild(all);
    }
  }
  function makeBadge(u) {
    var badge = document.createElement('button'), pic = document.createElement('img'), tip = document.createElement('span');
    badge.type = 'button';
    badge.className = 'ck-badge';
    pic.alt = '';
    pic.draggable = false;
    pic.src = pictureOf(u);
    tip.className = 'ck-tip';
    [['b', u.name], ['span', u.effect], ['i', u.joke]].forEach(function (line) {
      var el = document.createElement(line[0]);
      el.textContent = line[1] || '';
      tip.append(el, ' ');
    });
    badge.append(pic, tip);
    return badge;
  }
  // by the title: the upgrades bought so far that don't belong to a helper, which show their own in the shop
  var GENERAL = ALL_UPGRADES.filter(function (u) { return !u.helper; });
  var boughtShown = '';
  function drawBought() {
    var mine = GENERAL.filter(has);
    var key = mine.map(function (u) { return u.id; }).join();
    if (key === boughtShown) return;
    boughtShown = key;
    document.querySelector('.ck-bought-box').hidden = !mine.length;
    document.querySelector('.ck-bought-count').textContent = WORDS.boughtCount.replace('{n}', mine.length).replace('{all}', GENERAL.length);
    var list = document.querySelector('.ck-bought');
    list.replaceChildren.apply(list, mine.map(makeBadge));
  }
  // hovering a badge says what it is. On a phone, tap it, then tap anywhere to close it
  document.addEventListener('click', function (e) {
    var badge = e.target.closest('.ck-badge');
    document.querySelectorAll('.ck-badge.is-open').forEach(function (el) { if (el !== badge) el.classList.remove('is-open'); });
    if (badge) badge.classList.toggle('is-open');
  });

  /* ---------------- mini games: buy once, then play ---------------- */
  // seconds until a game can be played again. Never more than a whole break, even if the clock was changed
  function gameWait(g) { return Math.min(SET.gameCooldown, Math.max(0, ((state.ready[g.id] || 0) - Date.now()) / 1000)); }
  var gameItems = GAMES.map(function (g) {
    var script = window.PIZZA_MINIGAMES[g.type];
    var item = makeItem(g, function () {
      if (!script.canPlay()) return;
      if (!state.games[g.id]) {
        if (!pay(g.cost)) return;
        state.games[g.id] = 1;
        save();
        draw();
        return;
      }
      if (gameWait(g)) return;
      script.play(g, function (hits) {
        state.ready[g.id] = Date.now() + SET.gameCooldown * 1000;
        var won = hits * perHit(g, bonuses());
        earn(won, 'games');
        state.rounds++;
        var gold = earnGolden(goldenRound(g, hits));
        var record = hits > (state.best[g.id] || 0);
        if (record) state.best[g.id] = hits;
        save();
        if (record) document.dispatchEvent(new Event('pizza-record'));
        draw();
        return WORDS.miniGamePaid.replace('{n}', fmt(won)) + (gold ? ' ' + VAULT.words.gamePaid.replace('{n}', goldenText(gold)) : '');
      }, function () { item.btn.focus({ preventScroll: true }); });
    });
    $('.ck-games').appendChild(item.btn);
    return item;
  });
  function drawGames(b) {
    var mystery = false;            // only the next one, like the helpers
    GAMES.forEach(function (g, i) {
      var item = gameItems[i], mine = !!state.games[g.id];
      var ready = window.PIZZA_MINIGAMES[g.type].canPlay();
      var known = mine || state.total >= g.cost * SET.revealAt;
      item.btn.hidden = !known && mystery;
      if (!known) mystery = true;
      item.btn.classList.toggle('is-game', mine);
      item.btn.classList.toggle('is-mystery', !known);
      setText(item.name, known ? g.name : WORDS.mysteryName);
      setText(item.effect, !known ? '' : ready ? g.pays.replace('{n}', fmt(perHit(g, b), true)) : WORDS.needsMouse);
      setText(item.note, !known ? WORDS.mysteryJoke : state.best[g.id] ? 'Best round: ' + state.best[g.id] + ' hit' : g.joke);
      var wait = mine ? Math.ceil(gameWait(g)) : 0;
      if (wait) setText(item.price, WORDS.playSoon.replace('{time}', Math.floor(wait / 60) + ':' + String(wait % 60).padStart(2, '0')));
      else if (mine) setText(item.price, WORDS.play);
      else setPrice(item.price, g.cost);
      setAffordable(item.btn, ready && !wait && (mine || state.pizzas >= g.cost));
    });
  }

  /* ---------------- the helpers you own, around and under the pizza ---------------- */
  var stillness = window.matchMedia('(prefers-reduced-motion: reduce)');
  function move(el, frames, ms) {
    if (!stillness.matches && el.animate) el.animate(frames, { duration: ms, easing: 'ease-out' });
  }
  var ring = document.createElement('div'), crew = document.createElement('div');
  ring.className = 'ck-ring';
  crew.className = 'ck-crew';
  ring.setAttribute('aria-hidden', 'true');       // the shop already says how many you own
  crew.setAttribute('aria-hidden', 'true');
  pizza.after(ring);
  stage.after(crew);
  var teams = HELPERS.map(function (h) {
    var box = h.aroundPizza ? ring : document.createElement('div');
    if (box !== ring) { box.hidden = true; crew.appendChild(box); }
    return { helper: h, box: box, pics: [] };
  });
  function drawTeams() {
    teams.forEach(function (t) {
      var around = t.box === ring;
      var n = Math.min(owned(t.helper.id), around ? SET.fingersShown : SET.helpersShown);
      var look = lookOf(t.helper), changed = t.look && look !== t.look;
      t.look = look;
      if (changed) {                               // just upgraded: everyone transforms
        t.pics.forEach(function (pic) {
          setLook(pic, t.helper, look);
          move(pic, [{ transform: 'scale(0.4)' }, { transform: 'scale(1.35)' }, { transform: 'none' }], 450);
        });
      }
      if (n === t.pics.length) return;
      while (t.pics.length > n) t.pics.pop().parentNode.remove();
      while (t.pics.length < n) {
        var spot = document.createElement('span'), pic = document.createElement('img');
        pic.alt = '';
        pic.draggable = false;
        setLook(pic, t.helper, look);
        spot.appendChild(pic);
        t.box.appendChild(spot);
        t.pics.push(pic);
        move(pic, [{ transform: 'scale(0)' }, { transform: 'scale(1.25)' }, { transform: 'none' }], 300);
      }
      if (around) {
        t.pics.forEach(function (pic, i) { pic.parentNode.style.transform = 'rotate(' + (i * 360 / n) + 'deg)'; });
      } else t.box.hidden = !n;
    });
  }
  // a random helper or mascot on the page. Nothing if there's nobody yet
  function someone() {
    var busy = teams.concat({ pics: dancers }).filter(function (t) { return t.pics.length; });
    if (!busy.length) return null;
    var pics = busy[Math.floor(Math.random() * busy.length)].pics;
    return pics[Math.floor(Math.random() * pics.length)];
  }
  // a helper made a pizza: one of them hops (or pokes the pizza) and the pizza bounces
  var lastBounce = 0;
  function helperBaked(wait, pizzas) {
    setTimeout(function () {
      var who = someone();
      if (!who) return;
      var at = who.getBoundingClientRect(), box = stage.getBoundingClientRect();
      float('+' + fmt(pizzas, pizzas < 10), at.left + at.width / 2 - box.left, at.top + at.height / 2 - box.top, 'is-helper');
      move(who,
        [{ transform: 'none' }, { transform: 'translateY(-0.5rem)' }, { transform: 'none' }], 260);
      var now = performance.now();
      if (now - lastBounce < 220) return;         // let one bounce finish, so it never jitters
      lastBounce = now;
      move(pizza.querySelector('img'),
        [{ transform: 'none' }, { transform: 'scale(' + (1 + SET.bounce) + ')' }, { transform: 'none' }], 200);
    }, wait * 1000);
  }

  // the upgrades: small pictures, cheapest first. Pointing at one says what it is and what it costs
  function buyUpgrade(u) {
    if (!isOffered(u) || !pay(u.cost)) return false;
    state.upgrades[u.id] = 1;
    return true;
  }
  var FOR_SALE = UPGRADES.concat(COMPACTOR);
  var spots = [];
  function makeSpot() {
    var btn = document.createElement('button'), pic = document.createElement('img'), tag = document.createElement('em'), tip = document.createElement('span');
    var spot = { u: null, btn: btn, pic: pic, tag: tag, tip: tip }, pressed = null;
    btn.type = 'button';
    btn.className = 'ck-upgrade';
    pic.alt = '';
    pic.draggable = false;
    pic.onerror = function () { pic.style.visibility = 'hidden'; };
    tip.className = 'ck-tip';
    btn.append(pic, tag, tip);
    btn.addEventListener('pointerdown', function () { pressed = spot.u; });
    btn.addEventListener('click', function (e) {
      var u = spot.u, was = pressed;
      pressed = null;
      if (!u || e.detail && was && was !== u) return;          // the list moved in the middle of the click
      // no hovering on a touch screen: a tap only says what it is, and there's a button to buy it.
      // Some phones say a tap is a mouse click, so this goes by what was seen of the finger itself
      if (touched || e.pointerType === 'touch' || e.detail && noHover.matches) return openSheet(u);
      take(u);
    });
    upgradesEl.appendChild(btn);
    return spot;
  }
  function take(u) {
    if (!buyUpgrade(u)) return;
    save();
    draw();
    if (u === COMPACTOR) { say(VAULT.words.opened); tabs.treasury.focus({ preventScroll: true }); }
  }
  var noHover = window.matchMedia('(hover: none)'), touched = false;       // touched: the last press was a finger
  document.addEventListener('pointerdown', function (e) { touch(e.pointerType !== 'mouse'); }, true);
  document.addEventListener('touchstart', function () { touch(true); }, { capture: true, passive: true });
  document.addEventListener('keydown', function () { touch(false); }, true);
  function touch(yes) { touched = yes; upgradesEl.classList.toggle('is-touch', yes); }

  // what an upgrade does, at the bottom of the screen on a phone. It stays open while looking at other ones
  var sheet = null;
  function openSheet(u) {
    if (!sheet) {
      sheet = document.createElement('section');
      sheet.className = 'ck-sheet';
      sheet.innerHTML = '<img alt="" width="56" height="56"><div role="status"><b></b><span></span><i></i></div>' +
        '<div class="ck-sheet-buttons"><button class="ck-sheet-buy" type="button"></button><button class="ck-sheet-close" type="button"></button></div>';
      sheet.setAttribute('aria-label', WORDS.upgradesTitle);
      sheet.querySelector('.ck-sheet-close').textContent = WORDS.close;
      sheet.querySelector('.ck-sheet-close').addEventListener('click', closeSheet);
      sheet.querySelector('.ck-sheet-buy').addEventListener('click', function () { take(sheet.u); });
      game.appendChild(sheet);
    }
    sheet.u = u;
    var pic = sheet.querySelector('img');
    pic.src = pictureOf(u);
    sheet.querySelector('b').textContent = u.name;
    sheet.querySelector('span').textContent = u.effect;
    sheet.querySelector('i').textContent = u.joke || '';
    drawSheet();
  }
  function closeSheet() {
    if (!sheet) return;
    sheet.remove();
    sheet = null;
    drawSheet();
  }
  function drawSheet() {
    if (sheet && !isOffered(sheet.u)) { sheet.remove(); sheet = null; }        // bought
    spots.forEach(function (s) { s.btn.classList.toggle('is-open', !!sheet && s.u === sheet.u); });
    if (!sheet) return;
    var buy = sheet.querySelector('.ck-sheet-buy');
    setText(buy, WORDS.buyFor.replace('{n}', fmt(sheet.u.cost)));
    setAffordable(buy, state.pizzas >= sheet.u.cost);
  }
  document.addEventListener('click', function (e) {
    if (sheet && !sheet.contains(e.target) && !e.target.closest('.ck-upgrade, .ck-pizza')) closeSheet();
  });
  function fillSpot(spot, u) {
    if (spot.u === u) return;
    spot.u = u;
    spot.btn.classList.toggle('is-compactor', u === COMPACTOR);
    spot.btn.setAttribute('aria-label', u.name + '. ' + u.effect + '. ' + fmt(u.cost) + ' ' + WORDS.unit);
    spot.tag.textContent = u.tag || '';
    spot.pic.style.visibility = '';
    spot.pic.src = pictureOf(u);
    spot.tip.textContent = '';
    [['b', u.name], ['span', u.effect], ['i', u.joke], ['strong', fmt(u.cost) + ' ' + WORDS.unit]].forEach(function (line) {
      var el = document.createElement(line[0]);
      el.textContent = line[1] || '';
      spot.tip.append(el);
    });
  }
  var buyAll = $('.ck-buy-all');
  function cheapest() { return FOR_SALE.filter(isOffered).sort(function (a, b) { return a.cost - b.cost; }); }
  buyAll.addEventListener('click', function () {
    var got = cheapest().filter(function (u) { return u !== COMPACTOR && buyUpgrade(u); }).length;
    if (!got) return;
    save();
    draw();
  });
  function drawUpgrades() {
    var offered = cheapest(), left = state.pizzas;
    while (spots.length < offered.length) spots.push(makeSpot());
    while (spots.length > offered.length) spots.pop().btn.remove();
    spots.forEach(function (s, i) {
      fillSpot(s, offered[i]);
      setAffordable(s.btn, state.pizzas >= s.u.cost);
    });
    var can = offered.filter(function (u) { return u !== COMPACTOR && (left -= u.cost) >= 0; }).length;
    setText($('.ck-more'), offered.length ? '' : WORDS.noUpgrades);
    setText(buyAll, WORDS.buyAll + (can ? ' (' + can + ')' : ''));
    setAffordable(buyAll, can > 0);
    drawSheet();
  }

  /* ---------------- every mascot the player has, dancing by the pizza ---------------- */
  var floor = document.createElement('div'), dancers = [], dancing = '';
  floor.className = 'ck-dancers';
  floor.setAttribute('role', 'group');
  floor.setAttribute('aria-label', VAULT.words.crew);
  floor.hidden = true;
  stage.after(floor);
  // styles.css moves the whole picture, which the graphics card does for almost nothing. A picture that moves by
  // itself has to be drawn again for every frame
  function dance(pic, id) {
    pic.src = 'assets/pizza/mascots/' + id + '.svg';
    pic.alt = '';
    pic.draggable = false;
    pic.classList.add('is-dancing');
    pic.style.animationDelay = -0.17 * PEOPLE.findIndex(function (p) { return p.id === id; }) + 's';        // not all at once
    return pic;
  }
  function drawDancers() {
    var here = mascots(), words = VAULT.words;
    var key = here.map(function (p) { return p.id + state.people[p.id]; }).join();
    if (key === dancing) return;
    dancing = key;
    floor.hidden = !here.length;
    floor.classList.toggle('is-many', here.length > 5);       // two rows
    floor.textContent = '';
    dancers = here.map(function (p) {
      var spot = document.createElement('button'), pic = document.createElement('img');
      spot.type = 'button';
      spot.innerHTML = '<span class="ck-dancer"></span><b></b><small></small>';
      dance(pic, p.id);
      spot.firstChild.appendChild(pic);
      spot.children[1].textContent = p.name;
      spot.children[2].textContent = words.level.replace('{n}', state.people[p.id]);
      // treasury.js shows who they are
      spot.addEventListener('click', function () { document.dispatchEvent(new CustomEvent('pizza-mascot', { detail: p.id })); });
      floor.appendChild(spot);
      return pic;
    });
  }

  /* ---------------- the tabs at the top. Each one shows up once it's unlocked ---------------- */
  var TABS = {
    pizzeria: function () { return true; },
    treasury: function () { return has(COMPACTOR); },
    deliverer: function () { return !!TRIPS && !!state.deliverer.machine; }
  };
  var tabBar = document.querySelector('.ck-rooms'), tabs = {}, tab = 'pizzeria';
  Object.keys(TABS).forEach(function (id) {
    var btn = tabs[id] = tabBar.querySelector('[data-tab="' + id + '"]');
    btn.textContent = WORDS.tabs[id];
    btn.addEventListener('click', function () { openTab(id); });
  });
  function openTab(id) {
    if (id === tab) return;
    tab = id;
    closeSheet();
    document.querySelectorAll('[data-room]').forEach(function (room) { room.hidden = room.dataset.room !== id; });
    document.dispatchEvent(new Event('pizza-tab'));         // treasury.js and deliverer.js fill in their own
    window.scrollTo({ top: 0, behavior: 'instant' });
    draw();
    showWelcome();
  }
  function drawTabs() {
    var open = 0;
    Object.keys(TABS).forEach(function (id) {
      var unlocked = TABS[id]();
      if (unlocked) open++;
      tabs[id].hidden = !unlocked;
      tabs[id].setAttribute('aria-current', id === tab);
    });
    tabBar.hidden = open < 2;       // nothing to switch to yet
    if (!TABS[tab]()) openTab('pizzeria');      // started over in another window
  }
  function drawVault() {
    drawTabs();
    drawDancers();
    document.dispatchEvent(new Event('pizza-drawn'));       // treasury.js draws the rest
  }

  function draw() {
    // on another tab nobody sees the pizzeria, so only the tab that's open is drawn. openTab draws everything again
    if (tab !== 'pizzeria') {
      drawTabs();
      document.dispatchEvent(new Event('pizza-drawn'));
      return;
    }
    var b = bonuses();
    var idle = idleSpeed(b), rate = perSecond(b) * idle;
    setText(countEl, fmt(state.pizzas));
    setText(rateEl, fmt(rate, true) + ' ' + WORDS.perSecond +
      ' \u00b7 ' + (idle > 1 ? WORDS.idleNow.replace('{n}', +idle.toFixed(2)) : WORDS.luckyNow.replace('{n}', Math.round(b.luckyChance * 100))));

    // show what you've reached, plus the next one as a mystery
    var mystery = false, boost = everyone(b) * idle;       // with this, all the helpers add up to the number at the top
    HELPERS.forEach(function (h, i) {
      var cost = price(h, b, buying);
      var item = helperItems[i];
      var known = owned(h.id) > 0 || state.total >= h.cost * SET.revealAt;
      item.box.hidden = !known && mystery;
      drawBadges(h, item);
      if (!known) mystery = true;
      item.btn.classList.toggle('is-mystery', !known);
      setText(item.name, known ? h.name : WORDS.mysteryName);
      var each = rateOf(h, b) * boost;
      setText(item.making, owned(h.id) ? WORDS.making.replace('{n}', fmt(owned(h.id) * each, true)) : '');
      setText(item.effect, known ? '+' + fmt(each, true) + (owned(h.id) ? '' : ' ' + WORDS.perSecond) + ' each' : '');
      setText(item.note, known ? h.joke : WORDS.mysteryJoke);
      setText(item.baked, owned(h.id) ? WORDS.bakedSoFar.replace('{n}', fmt(state.baked[h.id] || 0)) : '');
      if (owned(h.id)) setAmount(item.owned, String(owned(h.id)), WORDS.owned); else setText(item.owned, '');
      item.badges.hidden = !known;
      setPrice(item.price, cost);
      setAffordable(item.btn, state.pizzas >= cost);
    });
    drawName();
    drawTeams();
    drawUpgrades();
    drawVault();
    drawBought();
    drawGames(b);
    drawCombo(b);
    if (statsBox) statsBox.fill(b);
  }

  /* ---------------- clicking the pizza ---------------- */
  pizza.addEventListener('keydown', function (e) {
    if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();   // no holding Enter
  });
  // a number that floats up from the pizza
  function float(text, x, y, special) {
    if (tab !== 'pizzeria' || !stage.clientWidth) return;
    if (!special && stage.querySelectorAll('.ck-plus').length > 25) return;
    var plus = document.createElement('span');
    plus.className = 'ck-plus ' + (special || '');
    plus.setAttribute('aria-hidden', 'true');
    plus.textContent = text;
    plus.style.left = x + 'px';
    plus.style.top = y + 'px';
    plus.addEventListener('animationend', function () { plus.remove(); });
    stage.appendChild(plus);
  }
  // clicking fast makes every click worth more, until you stop
  var combo = 0, lastClick = 0, comboEl = document.createElement('span');
  comboEl.className = 'ck-combo';
  comboEl.setAttribute('aria-hidden', 'true');
  stage.appendChild(comboEl);
  function comboNow(b, clicked) {
    var now = Date.now();
    if (now - lastClick > SET.comboLasts * 1000) combo = 0;
    if (clicked) { lastClick = now; if (b.combo) combo = Math.min(SET.comboClicks, combo + 1); }
    return 1 + b.combo * combo / SET.comboClicks;
  }
  // what makes helpers faster while the player's away also counts with the page open, once they stop clicking for
  // a bit. So leaving is never better than staying
  function idleSpeed(b) {
    return Date.now() - lastClick < SET.idleAfter * 1000 ? 1 : Math.max(1, b.awaySpeed);
  }
  function drawCombo(b) {
    var x = comboNow(b);
    comboEl.classList.toggle('is-on', x > 1);
    if (x > 1) setText(comboEl, WORDS.combo.replace('{n}', x.toFixed(2)));
  }
  pizza.addEventListener('click', function (e) {
    var b = bonuses();
    var lucky = Math.random() < b.luckyChance;
    var n = perClick(b) * (lucky ? b.luckyTimes : 1) * comboNow(b, true);
    earn(n, 'clicks');
    state.clicks++;
    if (lucky) state.lucky++;
    var dropped = Math.random() * 100 < b.power.drops ? earnGolden(1) : 0;
    draw();
    if (window.PIZZA_SOUND) PIZZA_SOUND.click(lucky || dropped > 0);

    var box = stage.getBoundingClientRect();
    var byKey = e.detail === 0;
    float(lucky ? WORDS.lucky.replace('{n}', fmt(n, true)) : '+' + fmt(n, true),
      (byKey ? box.width / 2 : e.clientX - box.left) + (Math.random() * 24 - 12),
      byKey ? box.height / 2 : e.clientY - box.top, lucky ? 'is-special' : '');
    if (dropped) float('+' + goldenText(dropped), box.width / 2, box.height * 0.2, 'is-special is-golden');
  });

  /* ---------------- deliveries (only while the page is open) ---------------- */
  var sinceDelivery = 0;
  function deliver(seconds, b) {
    if (!b.deliverySeconds && !b.power.delivery) { sinceDelivery = 0; return; }
    sinceDelivery += seconds;
    if (sinceDelivery < b.deliveryEvery) return;
    sinceDelivery = 0;
    var n = b.deliverySeconds * perSecond(b) * idleSpeed(b);
    earn(n, 'deliveries');
    if (n) float(WORDS.delivery.replace('{n}', fmt(n, true)), stage.clientWidth / 2, stage.clientHeight * 0.3, 'is-special');
    var gold = earnGolden(b.power.delivery);
    if (gold) float(WORDS.delivery.replace('{n}', goldenText(gold)), stage.clientWidth / 2, stage.clientHeight * 0.15, 'is-special is-golden');
  }

  // a new pizzeria with the same sign. What comes from beating the game stays
  function startOver() {
    var old = state;
    state = fresh();
    state.name = old.name;
    state.stars = old.stars;
    state.wins = old.wins;
    state.before = old.before;
    if (old.won) {              // they finished: the leaderboard still counts all of it
      state.before += old.total;
      state.best = old.best;
    }
    save();
    openTab('pizzeria');
    draw();
    say(WORDS.startedOver);
    pizza.scrollIntoView({ block: 'center' });
  }
  // they beat the game: a star, once for every pizzeria. Returns whether this one is new
  function win(seconds) {
    if (state.won) return false;
    state.won = 1;
    state.stars++;
    state.wins.push({ at: Date.now(), total: state.total, seconds: Math.round(seconds) });
    save();
    draw();
    return true;
  }

  /* ---------------- windows on top of the game ---------------- */
  function popUp(className, title) {
    var box = document.createElement('dialog'), inside = document.createElement('div'), head = document.createElement('h2');
    box.className = 'ck-welcome ' + className;
    box.setAttribute('aria-label', title);
    head.textContent = title;
    inside.append(head);
    box.append(inside);
    // the inner div fills the box, so a click on the dialog itself is outside it
    box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
    box.addEventListener('close', function () { box.remove(); });
    document.body.appendChild(box);
    box.showModal();
    return { box: box, inside: inside };
  }
  function make(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function makeButton(className, text, onClick) {
    var b = make('button', className, text);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  }
  var footEl = $('.ck-foot'), footButtons = make('span', 'ck-foot-buttons');
  footButtons.append(makeButton('', WORDS.stats.title, openStats), makeButton('', WORDS.move.title, openMove));
  footEl.append(footButtons);

  /* ---------------- statistics: who baked what ---------------- */
  var statsBox = null;        // keeps counting while it's open
  function openStats() {
    var words = WORDS.stats, pop = popUp('ck-stats', words.title), facts = make('dl'), lines = {}, rows = {};
    ['total', 'ever', 'opened', 'clicks', 'lucky', 'rounds'].forEach(function (id) {
      var box = make('div');
      lines[id] = make('dd');
      box.append(make('dt', '', words[id]), lines[id]);
      facts.append(box);
    });
    var wrap = make('div', 'ck-table'), table = make('table'), head = make('tr'), top = make('thead'), body = make('tbody');
    words.columns.forEach(function (text, i) {
      var cell = make('th', i ? '' : 'ck-who', text);
      cell.scope = 'col';
      head.append(cell);
    });
    top.append(head);
    function row(id, name, src) {
      var tr = make('tr'), who = make('th', 'ck-who'), cells = [make('td'), make('td'), make('td'), make('td')];
      who.scope = 'row';
      if (src) { var pic = make('img'); pic.src = src; pic.alt = ''; who.append(pic); }
      who.append(name);
      tr.append(who);
      tr.append.apply(tr, cells);
      body.append(tr);
      rows[id] = { tr: tr, cells: cells };
    }
    HELPERS.forEach(function (h) { row(h.id, h.name, lookOf(h)); });
    Object.keys(state.from).forEach(function (k) { row('from-' + k, words.from[k]); });
    table.append(top, body);
    wrap.append(table);
    pop.inside.append(facts, wrap, makeButton('', WORDS.close, function () { pop.box.close(); }));
    function part(n) { return state.total ? (n / state.total * 100).toFixed(1) + '%' : '0%'; }
    statsBox = { fill: function (b) {
      setText(lines.total, fmt(state.total));
      setText(lines.ever, fmt(state.before + state.total));
      setText(lines.opened, state.opened ? new Date(state.opened).toLocaleDateString() : words.longAgo);
      setText(lines.clicks, fmt(state.clicks));
      setText(lines.lucky, fmt(state.lucky));
      setText(lines.rounds, fmt(state.rounds));
      var all = everyone(b) * idleSpeed(b);
      HELPERS.forEach(function (h) {
        var r = rows[h.id], n = state.baked[h.id] || 0;
        r.tr.hidden = !owned(h.id) && !n;
        [fmt(owned(h.id)), fmt(owned(h.id) * rateOf(h, b) * all, true), fmt(n), part(n)].forEach(function (text, i) { setText(r.cells[i], text); });
      });
      Object.keys(state.from).forEach(function (k) {
        var r = rows['from-' + k], n = state.from[k];
        r.tr.hidden = !n;
        ['', '', fmt(n), part(n)].forEach(function (text, i) { setText(r.cells[i], text); });
      });
    } };
    pop.box.addEventListener('close', function () { statsBox = null; });
    statsBox.fill(bonuses());
  }

  /* ---------------- taking the game to another device: the whole save as text ----------------
     A code is PIZZA1, then z when it's squeezed smaller or j when it isn't, then the save */
  function toText(bytes) {
    var out = '';
    bytes.forEach(function (n) { out += String.fromCharCode(n); });
    return btoa(out).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function toBytes(text) { return Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), function (c) { return c.charCodeAt(0); }); }
  function through(bytes, squeezer) {
    return new Response(new Blob([bytes]).stream().pipeThrough(squeezer)).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }
  function writeCode() {
    if (running) { tick(); save(); }
    var bytes = new TextEncoder().encode(JSON.stringify(state)), plain = 'PIZZA1j' + toText(bytes);
    try {
      return through(bytes, new CompressionStream('deflate')).then(function (small) { return 'PIZZA1z' + toText(small); }).catch(function () { return plain; });
    } catch (e) { return Promise.resolve(plain); }        // an older browser
  }
  // gives { raw, state }, or null when it isn't a code
  function readCode(text) {
    var found = /^PIZZA1([jz])([\w-]+)$/.exec(text.replace(/\s+/g, ''));
    return Promise.resolve().then(function () {
      var bytes = toBytes(found[2]);
      return found[1] === 'z' ? through(bytes, new DecompressionStream('deflate')) : bytes;
    }).then(function (bytes) {
      var raw = JSON.parse(new TextDecoder().decode(bytes)), was = retired, s = raw && raw.owned && typeof raw.total === 'number' ? clean(raw) : null;
      retired = was;              // only looking at it for now
      return s && { raw: raw, state: s };
    }).catch(function () { return null; });
  }
  function useSave(got) {
    running = false;
    state = got.state;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(got.raw)); } catch (e) { /* it's in state, at least */ }
    lastClick = combo = sinceDelivery = 0;
    openTab('pizzeria');
    resume();                     // the helpers were baking since it was copied
    document.dispatchEvent(new Event('pizza-renamed'));
    say(WORDS.move.done);
  }
  function openMove() {
    var words = WORDS.move, pop = popUp('ck-move', words.title), code = make('textarea'), paste = make('textarea'), note = make('p', 'ck-move-note');
    var file = make('input'), out = make('div', 'ck-move-buttons'), into = make('div', 'ck-move-buttons');
    code.readOnly = true;
    code.rows = paste.rows = 3;
    code.spellcheck = paste.spellcheck = false;
    code.setAttribute('aria-label', words.codeLabel);
    paste.setAttribute('aria-label', words.pasteLabel);
    paste.placeholder = words.pasteLabel;
    paste.autocomplete = 'off';
    note.setAttribute('role', 'status');
    code.addEventListener('focus', function () { code.select(); });
    var copy = makeButton('', words.copy, function () {
      function byHand() { code.focus(); code.select(); note.textContent = document.execCommand('copy') ? words.copied : words.copyYourself; }
      if (!navigator.clipboard) return byHand();
      navigator.clipboard.writeText(code.value).then(function () { note.textContent = words.copied; }, byHand);
    });
    var keep = makeButton('is-plain', words.saveFile, function () {
      var a = make('a');
      a.href = URL.createObjectURL(new Blob([code.value], { type: 'text/plain' }));
      a.download = words.fileName;
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
    });
    copy.disabled = keep.disabled = true;
    writeCode().then(function (text) { code.value = text; copy.disabled = keep.disabled = false; });
    out.append(copy, keep);
    file.type = 'file';
    file.accept = '.txt,text/plain';
    file.hidden = true;
    file.addEventListener('change', function () {
      if (file.files[0]) file.files[0].text().then(function (text) { paste.value = text.trim(); check(); });
      file.value = '';
    });
    into.append(makeButton('', words.load, check), makeButton('is-plain', words.loadFile, function () { file.click(); }), file);
    pop.inside.append(make('h3', '', words.outTitle), make('p', '', words.outAbout), code, out,
      make('h3', '', words.inTitle), make('p', '', words.inAbout), paste, into, note, makeButton('is-plain ck-move-close', WORDS.close, function () { pop.box.close(); }));
    function check() {
      if (!paste.value.trim()) { note.textContent = words.empty; return; }
      readCode(paste.value).then(function (got) {
        if (!got) { note.textContent = words.bad; return; }
        if (pop.box.open) ask(got);
      });
    }
    // asks first, because what's on this device is gone after
    function ask(got) {
      var s = got.state;
      pop.inside.replaceChildren(make('h2', '', words.sureTitle),
        make('p', '', words.sure.replace('{name}', s.name || WORDS.title).replace('{when}', new Date(s.time).toLocaleString()).replace('{n}', fmt(s.total))),
        make('p', '', words.sureHere.replace('{n}', fmt(state.total))),
        makeButton('', words.yes, function () { pop.box.close(); useSave(got); }),
        makeButton('is-plain ck-move-close', words.no, function () { pop.box.close(); }));
    }
  }

  /* ---------------- start over (at the bottom of the page, and asks first) ---------------- */
  resetBtn.addEventListener('click', function () {
    var box = document.createElement('dialog');
    box.className = 'ck-welcome';
    box.setAttribute('aria-labelledby', 'ck-reset-title');
    box.innerHTML = '<div><h2 id="ck-reset-title"></h2><p></p><button type="button" autofocus></button>' +
      '<button class="ck-erase" type="button"></button></div>';
    var buttons = box.querySelectorAll('button');
    box.querySelector('h2').textContent = WORDS.startOverTitle;
    box.querySelector('p').textContent = WORDS.startOverSure.replace('{n}', fmt(state.pizzas));
    buttons[0].textContent = WORDS.startOverNo;
    buttons[1].textContent = WORDS.startOverYes;
    box.addEventListener('click', function (e) {
      if (e.target === buttons[1]) {
        startOver();
      }
      if (e.target === box || e.target.tagName === 'BUTTON') box.close();
    });
    box.addEventListener('close', function () { box.remove(); });
    document.body.appendChild(box);
    box.showModal();
  });

  /* ---------------- the pizzeria's name is the page title: click it to change it ---------------- */
  var titleEl = document.querySelector('.ck-title'), nameInput = document.querySelector('.ck-name-input');
  var starsEl = document.querySelector('.ck-stars');
  var renameBtn = titleEl.querySelector('button'), nameEl = titleEl.querySelector('span');
  titleEl.querySelector('small').textContent = WORDS.nameButton;
  nameInput.placeholder = WORDS.nameHint;
  nameInput.setAttribute('aria-label', WORDS.nameHint);
  function drawName() {
    setText(nameEl, state.name || WORDS.title);
    renameBtn.classList.toggle('is-blank', !state.name);
    starsEl.hidden = !state.stars;
    if (state.stars) setText(starsEl, WORDS.stars.replace('{stars}', '\u2605'.repeat(Math.min(10, state.stars)))
      .replace('{times}', state.stars === 1 ? WORDS.starsOnce : WORDS.starsTimes.replace('{n}', state.stars)).replace('{n}', Math.round(starTimes() * 100 - 100)));
  }
  function setName(name) {
    name = cleanName(name);
    if (name === state.name) return;
    state.name = name;
    save();
    drawName();
    document.dispatchEvent(new Event('pizza-renamed'));
  }
  function closeName(keep, refocus) {
    if (nameInput.hidden) return;
    if (keep) setName(nameInput.value);
    nameInput.hidden = true;        // also fires blur, which the check above ignores
    titleEl.hidden = false;
    drawName();
    if (refocus) renameBtn.focus({ preventScroll: true });
  }
  renameBtn.addEventListener('click', function () {
    nameInput.value = state.name;
    titleEl.hidden = true;
    nameInput.hidden = false;
    nameInput.focus();
    nameInput.select();
  });
  nameInput.addEventListener('keydown', function (e) {
    if (e.isComposing) return;      // still picking a character, like in Japanese
    if (e.key === 'Enter') {
      e.preventDefault();           // or the same press clicks the title and opens this again
      closeName(true, true);
    }
    if (e.key === 'Escape') closeName(false, true);
  });
  nameInput.addEventListener('blur', function () { closeName(true); });

  /* ---------------- running, pausing, coming back ---------------- */
  var running = false, last = 0, lastSave = 0;

  var welcome = null, welcomeTotal = 0, welcomeKeys = 0, welcomeGolden = 0;
  function welcomeBack(baked, keys, gold) {
    welcomeTotal += baked;          // left again without seeing or closing it: add them together
    welcomeKeys += keys;
    welcomeGolden += gold;
    showWelcome();
  }
  // covers the game until it's closed with the button, Esc or a click outside it.
  // Only in the pizzeria: on the other tabs it waits until they're back there
  function showWelcome() {
    if (tab !== 'pizzeria' || !welcomeTotal) return;
    if (!welcome) {
      welcome = document.createElement('dialog');
      welcome.className = 'ck-welcome';
      welcome.setAttribute('aria-labelledby', 'ck-welcome-title');
      welcome.innerHTML = '<div><img src="assets/pizza.svg" alt="" width="96" height="96">' +
        '<h2 id="ck-welcome-title"></h2><p></p><button type="button"></button></div>';
      welcome.querySelector('h2').textContent = WORDS.welcomeTitle;
      welcome.querySelector('button').textContent = WORDS.welcomeButton;
      welcome.addEventListener('click', function (e) {
        // the inner div fills the box, so a click on the dialog itself is outside it
        if (e.target === welcome || e.target.tagName === 'BUTTON') welcome.close();
      });
      welcome.addEventListener('close', function () {
        welcome.remove();
        welcome = null;
        welcomeTotal = welcomeKeys = welcomeGolden = 0;
        tellRetired();
      });
      document.body.appendChild(welcome);
      welcome.showModal();
    }
    // the number stands out
    var parts = WORDS.welcomeBack.split('{n}'), text = welcome.querySelector('p'), number = document.createElement('b');
    number.textContent = fmt(welcomeTotal);
    text.textContent = parts[0];
    text.append(number, parts.slice(1).join(''));
    if (welcomeKeys) {
      text.append(' ' + VAULT.words.awayKeys.replace('{n}', fmt(welcomeKeys) + ' ' + (welcomeKeys === 1 ? VAULT.words.key : VAULT.words.keys)));
    }
    if (welcomeGolden) text.append(' ' + VAULT.words.awayGolden.replace('{n}', goldenText(welcomeGolden)));
  }

  function tellRetired() {
    if (!retired || welcome) return;
    say(VAULT.words.retired.replace('{n}', goldenText(retired)));
    retired = 0;
  }

  // The game stops while the tab is hidden, then pays out the missed time here
  function resume() {
    if (running) return;
    state = read() || state;
    var now = Date.now();
    var b = bonuses();
    var away = Math.min(b.awayHours * 3600, Math.max(0, (now - state.time) / 1000));
    var baked = bake(away * b.awaySpeed, b);
    var made = crush(Math.max(0, (now - state.time) / 1000));       // no limit: the queue is one already
    var gold = earnGolden(away / 60 * (b.power.grows + b.power.dreams));
    if (away > 60 && baked >= 1) welcomeBack(baked, made, gold);
    running = true;
    last = lastSave = now;
    save();
    draw();
    tellRetired();
  }
  function pause() {
    if (!running) return;
    tick();
    save();
    running = false;
  }
  function tick() {
    if (!running) return;
    var now = Date.now();
    // the limit covers a laptop going to sleep with the page open
    var b = bonuses();
    var seconds = Math.min(b.awayHours * 3600, Math.max(0, (now - last) / 1000));
    var idle = idleSpeed(b), rate = perSecond(b) * idle;
    bake(seconds * idle, b);
    if (window.PIZZA_SOUND && tab === 'pizzeria') PIZZA_SOUND.baking(rate, seconds, helperBaked);
    earnGolden(seconds / 60 * b.power.grows);
    deliver(seconds, b);
    crush(Math.max(0, (now - last) / 1000));
    last = now;
    if (Math.abs(now - lastSave) >= SAVE_EVERY) { save(); lastSave = now; }
  }

  // ten times a second, but once is enough while a delivery, a mini game or the Explorer covers the whole page
  setInterval(function () {
    if (!running || document.documentElement.classList.contains('aim-open') && Date.now() - last < 1000) return;
    tick();
    draw();
  }, 100);
  document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); else resume(); });
  window.addEventListener('pagehide', pause);
  window.addEventListener('pageshow', function () { if (!document.hidden) resume(); });

  // open in two windows: follow whichever one saved last
  window.addEventListener('storage', function (e) {
    if (e.key !== SAVE_KEY && e.key !== null) return;
    state = read() || fresh();
    last = Date.now();
    draw();
  });

  // what treasury.js and deliverer.js need. state is replaced now and then, so always ask for it
  window.PIZZA_VAULT = {
    people: PEOPLE,
    dance: dance,
    button: tabs.treasury,
    tab: function () { return tab; },
    open: openTab,
    state: function () { return state; },
    pay: pay,
    bakes: function (p, level) { return +bakesAt(p, level, bonuses()).toFixed(2); },
    ability: function (p) { return +abilityOf(p, bonuses()).toFixed(2); },
    power: powerOf,
    powers: powers,
    secondsPerKey: secondsPerKey,
    keysCost: keysCost,
    affordableKeys: affordableKeys,
    crush: crush,
    win: win,
    startOver: startOver,
    changed: function () { slowKeys(state); save(); draw(); },
    // for small things that happen all the time, like a step: saved within a second, and always before the page closes
    saveSoon: function () { if (Date.now() - state.time >= 1000) save(); else lastSave = Math.min(lastSave, Date.now() - SAVE_EVERY); }
  };

  // what leaderboard.js needs. To rank players by something else, change score
  window.PIZZA_GAME = {
    score: function () { return Math.floor(state.before + state.total); },
    best: function () { return state.best; },
    stats: function () { return { stars: state.stars, golden: state.goldenPizzas, people: PEOPLE.filter(function (p) { return state.people[p.id]; }).length }; },
    name: function () { return state.name; },
    setName: setName,
    fmt: fmt
  };

  draw();
  if (!document.hidden) resume();
})();
