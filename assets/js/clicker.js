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
  HELPERS.forEach(function (h) {
    h.upgrades.forEach(function (u, i) {
      u.id = h.id + '-' + (i + 1);
      u.helper = h.id;
      u.name = u.name || h.name + ' upgrade ' + (i + 1);
      u.effect = describe(u, h.name);
      UPGRADES.push(u);
    });
  });
  var VAULT = SET.treasury, COMPACTOR = VAULT.compactor;
  var ALL_UPGRADES = UPGRADES.concat(COMPACTOR);
  // the rules of deliverer.js. Missing if one of its settings has a typo, and then that part stays closed
  var TRIPS = window.PIZZA_DELIVERY;
  // everyone who can come out of a chest
  var PEOPLE = [];
  function addPeople(list, chest) {
    list.forEach(function (who) {
      who.chest = chest;
      who.stats = Object.assign({ accuracy: 5, health: 5, dexterity: 5, luck: 5 }, who.stats);
      PEOPLE.push(who);
    });
  }
  VAULT.chests.forEach(function (chest) { addPeople([chest.limited], chest); });
  addPeople(VAULT.standard, null);

  // the line under an upgrade's name saying what it does
  function describe(u, name) {
    var out = [];
    if (u.times) out.push(name + ' bakes ' + u.times + '\u00d7 as fast');
    if (u.clickAdd) out.push('Each ' + name + ' adds ' + u.clickAdd + ' to every click');
    if (u.clickPercent) out.push('Each ' + name + ' adds ' + u.clickPercent + '% of your per second to every click');
    if (u.selfBoost) out.push('Each ' + name + ' makes all of them ' + u.selfBoost + '% faster');
    if (u.boostAll) out.push('Each ' + name + ' makes every helper ' + u.boostAll + '% faster');
    if (u.packBoost) out.push(name + ' gets ' + u.packBoost + '% faster for every 10 helpers you own');
    if (u.discount) out.push('Every helper costs ' + u.discount + '% less');
    if (u.awayHours) out.push('Helpers bake ' + u.awayHours + ' hours longer while you\'re away');
    if (u.awaySpeed) out.push('Helpers bake ' + u.awaySpeed + '% faster while you\'re away');
    if (u.deliverySeconds) out.push('Regular deliveries bring ' + u.deliverySeconds + ' more seconds of baking');
    if (u.deliverySooner) out.push('Deliveries come ' + u.deliverySooner + ' seconds sooner');
    if (u.mentor) out.push('Each ' + name + ' makes every helper above it ' + u.mentor + '% faster');
    if (u.eruptSeconds) out.push('Regular eruptions speed up every helper for ' + u.eruptSeconds + ' more seconds');
    if (u.eruptTimes) out.push('Adds ' + u.eruptTimes + '\u00d7 to eruptions');
    if (u.eruptSooner) out.push('Eruptions come ' + u.eruptSooner + ' seconds sooner');
    if (u.gamePercent) out.push('Mini games pay ' + u.gamePercent + '% more');
    if (u.mascotBoost) out.push('Each ' + name + ' makes your mascots bake ' + u.mascotBoost + '% more');
    if (u.luckyChance) out.push(u.luckyChance + '% more of your clicks are lucky');
    if (u.luckyTimes) out.push('Adds ' + u.luckyTimes + '\u00d7 to lucky clicks');
    return out.join('. ');
  }

  /* ---------------- saving ---------------- */
  function fresh() {
    return {
      name: '', pizzas: 0, total: 0, owned: {}, upgrades: {}, games: {}, best: {},
      keys: 0, goldenPizzas: 0, goldenPart: 0, people: {}, pity: {},
      press: { queue: 0, done: 0 },       // keys being made, seconds into this one
      keysMade: 0,                        // keys paid for so far, which sets the next one's price
      slowFrom: null,                     // keysMade when prices started rising slower
      deliverer: TRIPS ? TRIPS.fresh() : null,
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
    try {
      var raw = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!raw || typeof raw !== 'object') return null;
      var s = fresh();
      s.name = cleanName(raw.name);
      s.pizzas = num(raw.pizzas);
      s.total = Math.max(num(raw.total), s.pizzas);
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
        // five and sureFive are what older saves call them
        if (was) s.pity[id] = { count: Math.floor(num(was.count) || num(was.five)), sure: !!(was.sure || was.sureFive) };
      });
      // without the rules it's kept as it is, so nothing is lost while a typo gets fixed
      s.deliverer = TRIPS ? TRIPS.clean(raw.deliverer, function (id) { return !!s.people[id]; }) : raw.deliverer || null;
      s.time = num(raw.time) || s.time;
      HELPERS.forEach(function (h) { s.owned[h.id] = Math.floor(num(raw.owned && raw.owned[h.id])); });
      ALL_UPGRADES.forEach(function (u) { if (raw.upgrades && raw.upgrades[u.id]) s.upgrades[u.id] = 1; });
      GAMES.forEach(function (g) {
        if (raw.games && raw.games[g.id]) s.games[g.id] = 1;
        s.best[g.id] = Math.floor(num(raw.best && raw.best[g.id]));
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
  var rushLeft = 0;             // seconds left of an eruption

  function owned(id) { return state.owned[id] || 0; }
  function has(u) { return !!state.upgrades[u.id]; }
  function bought(h) { return h.upgrades.filter(has); }

  // everything the bought helper upgrades add up to, apart from a helper's own speed
  function bonuses() {
    var b = {
      clickAdd: 0, clickShare: 0, boostAll: 1, price: 1, packs: 0,
      awayHours: SET.awayHours, awaySpeed: SET.awaySpeed,
      deliverySeconds: 0, deliveryEvery: SET.deliveryEvery, luckyChance: 0, luckyTimes: SET.luckyTimes,
      mentor: {}, eruptSeconds: 0, eruptEvery: SET.eruptEvery, eruptTimes: SET.eruptTimes, gamePay: 1, mascots: 1
    };
    HELPERS.forEach(function (h, i) {
      var n = owned(h.id);
      b.packs += n;
      bought(h).forEach(function (u) {
        b.clickAdd += (u.clickAdd || 0) * n;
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
        b.eruptSeconds += u.eruptSeconds || 0;
        b.eruptEvery -= u.eruptSooner || 0;
        b.eruptTimes += u.eruptTimes || 0;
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
    b.eruptSeconds += b.power.rumble;
    b.gamePay += b.power.arcade / 100;
    b.deliveryEvery = Math.max(5, b.deliveryEvery);
    b.eruptEvery = Math.max(30, b.eruptEvery);
    b.rush = rushLeft > 0 && b.eruptSeconds ? b.eruptTimes : 1;
    return b;
  }
  function price(h, b) { return Math.ceil(h.cost * Math.pow(SET.priceGrowth, owned(h.id)) * b.price); }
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
      clicks: 0, arcade: 0, night: 0, freight: 0, cheaper: 0, ovens: 0, rumble: 0 };
    mascots().forEach(function (p) { all[p.power.kind] += powerOf(p, state.people[p.id]); });
    return all;
  }
  // everyone the player has found. They all help, all the time
  function mascots() { return PEOPLE.filter(function (p) { return state.people[p.id]; }); }
  // without an eruption
  function steadyRate(b) {
    return helpersBake(b) * mascots().reduce(function (sum, p) { return sum + abilityOf(p, b) / 100; }, 1) * (1 + b.power.ovens / 100);
  }
  function perSecond(b) { return steadyRate(b) * b.rush; }
  function perClick(b) {
    var times = 1, share = b.clickShare;
    CLICK_UPGRADES.forEach(function (u) {
      if (!state.upgrades[u.id]) return;
      times *= u.times || 1;
      share += (u.percent || 0) / 100;
    });
    return ((SET.pizzasPerClick + b.clickAdd) * times + share * perSecond(b)) * (1 + b.power.clicks / 100);
  }
  // an average round pays g.rewardMinutes of the helpers' baking plus nonstop clicking, lucky clicks included
  function perHit(g, b) {
    b = Object.assign({}, b, { rush: 1 });        // eruptions don't count, or everyone would wait for one to play
    var click = perClick(b) * (1 + b.luckyChance * (b.luckyTimes - 1));
    return g.rewardMinutes * 60 * (perSecond(b) + SET.focusedClicks * click) / g.averageHits * b.gamePay;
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
  function earn(n) { state.pizzas += n; state.total += n; }
  // golden pizzas can come in parts, like 10 a minute. Only whole ones are given. Returns how many
  function earnGolden(n) {
    var all = state.goldenPart + n, whole = Math.floor(all + 1e-9);
    state.goldenPart = Math.max(0, all - whole);
    state.goldenPizzas += whole;
    return whole;
  }
  function goldenText(n) { return fmt(n) + ' ' + (n === 1 ? VAULT.words.goldenOne : VAULT.words.golden); }
  // what the mascots add to a mini game round
  function goldenRound(hits) {
    var p = powers();
    return Math.floor(hits / VAULT.goldenHits) * p.hits + (hits >= VAULT.goldenHits ? p.rounds : 0);
  }
  function isOffered(u) {
    if (has(u)) return false;
    return u.helper ? owned(u.helper) >= u.own : state.total >= u.cost * SET.revealAt;
  }

  var UNITS = ['million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion', 'septillion', 'octillion'];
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
  var helpersEl = $('.ck-helpers'), upgradesEl = $('.ck-upgrades'), upgradesBox = $('.ck-upgrades-box');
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

  var helperItems = HELPERS.map(function (h) {
    var item = makeItem(h, function () {
      if (!pay(price(h, bonuses()))) return;
      state.owned[h.id] = owned(h.id) + 1;
      save();
      draw();
    });
    // the upgrades bought for it, on a strip under its button
    item.box = document.createElement('div');
    item.box.className = 'ck-helper';
    item.badges = document.createElement('div');
    item.badges.className = 'ck-badges';
    item.badges.hidden = true;
    item.box.append(item.btn, item.badges);
    helpersEl.appendChild(item.box);
    return item;
  });
  function drawBadges(h, item) {
    var mine = bought(h), key = mine.map(function (u) { return u.id; }).join();
    if (key === item.shown) return;
    item.shown = key;
    setLook(item.pic, h, lookOf(h));
    item.badges.textContent = '';
    item.badges.hidden = !mine.length;
    mine.forEach(function (u) { item.badges.appendChild(makeBadge(u)); });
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
      script.play(g, function (hits) {
        var won = hits * perHit(g, bonuses());
        earn(won);
        var gold = earnGolden(goldenRound(hits));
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
      if (mine) setText(item.price, WORDS.play); else setPrice(item.price, g.cost);
      setAffordable(item.btn, ready && (mine || state.pizzas >= g.cost));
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

  // a list of upgrades to buy. Returns the function that draws it
  function upgradeList(upgradesEl, all, most) {
    var shownUpgrades = null;
    var upgradeItems = [];
    return function () {
      var offered = all.filter(isOffered).sort(function (a, b) { return a.cost - b.cost; }).slice(0, most);
      var key = offered.map(function (u) { return u.id; }).join();
      // only rebuilt when the list changes, so a button never vanishes mid-click
      if (key !== shownUpgrades) {
        shownUpgrades = key;
        var focused = upgradesEl.contains(document.activeElement);
        upgradesEl.textContent = '';
        upgradeItems = offered.map(function (u) {
          var item = makeItem(u, function () {
            if (state.upgrades[u.id] || !pay(u.cost)) return;
            state.upgrades[u.id] = 1;
            save();
            draw();
            if (u === COMPACTOR) { say(VAULT.words.opened); tabs.treasury.focus({ preventScroll: true }); }
          });
          item.name.textContent = u.name;
          item.effect.textContent = u.effect || '';
          item.note.textContent = u.joke;
          setPrice(item.price, u.cost);
          item.cost = u.cost;
          upgradesEl.appendChild(item.btn);
          return item;
        });
        if (focused) (upgradesEl.firstChild || pizza).focus({ preventScroll: true });
      }
      upgradeItems.forEach(function (it) { setAffordable(it.btn, state.pizzas >= it.cost); });
      return offered.length;
    };
  }
  var drawUpgrades = upgradeList(upgradesEl, UPGRADES, SET.upgradesShown);
  var drawCompactor = upgradeList($('.ck-compactor'), [COMPACTOR], 1);

  /* ---------------- every mascot the player has, dancing by the pizza ---------------- */
  var floor = document.createElement('div'), dancers = [], dancing = '';
  floor.className = 'ck-dancers';
  floor.setAttribute('role', 'group');
  floor.setAttribute('aria-label', VAULT.words.crew);
  floor.hidden = true;
  stage.after(floor);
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
      pic.src = 'assets/pizza/mascots/' + p.id + '.svg';
      pic.alt = '';
      pic.draggable = false;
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
    deliverer: function () { return !!TRIPS && !!state.deliverer.machine; },
    // all four black matter pizzas from the mystery dungeons
    explorer: function () { return !!TRIPS && Object.keys(state.deliverer.black).length >= SET.deliverer.dungeons.length; }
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
    document.querySelectorAll('[data-room]').forEach(function (room) { room.hidden = room.dataset.room !== id; });
    document.dispatchEvent(new Event('pizza-tab'));         // treasury.js and deliverer.js fill in their own
    window.scrollTo({ top: 0, behavior: 'instant' });
    draw();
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
    $('.ck-compactor').hidden = !drawCompactor();
    drawTabs();
    drawDancers();
    document.dispatchEvent(new Event('pizza-drawn'));       // treasury.js draws the rest
  }

  function draw() {
    var b = bonuses();
    var rate = perSecond(b);
    setText(countEl, fmt(state.pizzas));
    setText(rateEl, fmt(rate, true) + ' ' + WORDS.perSecond +
      (b.rush > 1 ? ' \u00b7 ' + WORDS.erupting.replace('{n}', b.rush).replace('{time}', Math.ceil(rushLeft)) : ''));
    rateEl.classList.toggle('is-erupting', b.rush > 1);

    // show what you've reached, plus the next one as a mystery
    var mystery = false;
    HELPERS.forEach(function (h, i) {
      var item = helperItems[i];
      var known = owned(h.id) > 0 || state.total >= h.cost * SET.revealAt;
      item.box.hidden = !known && mystery;
      drawBadges(h, item);
      if (!known) mystery = true;
      item.btn.classList.toggle('is-mystery', !known);
      setText(item.name, known ? h.name : WORDS.mysteryName);
      setText(item.effect, known ? '+' + fmt(rateOf(h, b), true) + ' ' + WORDS.perSecond + ' each' : '');
      setText(item.note, known ? h.joke : WORDS.mysteryJoke);
      if (owned(h.id)) setAmount(item.owned, String(owned(h.id)), WORDS.owned); else setText(item.owned, '');
      setPrice(item.price, price(h, b));
      setAffordable(item.btn, state.pizzas >= price(h, b));
    });
    drawName();
    drawTeams();
    upgradesBox.hidden = !drawUpgrades();
    drawVault();
    drawBought();
    drawGames(b);
  }

  /* ---------------- clicking the pizza ---------------- */
  pizza.addEventListener('keydown', function (e) {
    if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();   // no holding Enter
  });
  // a number that floats up from the pizza
  function float(text, x, y, special) {
    if (!stage.clientWidth) return;       // on another tab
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
  pizza.addEventListener('click', function (e) {
    var b = bonuses();
    var lucky = Math.random() < b.luckyChance;
    var n = perClick(b) * (lucky ? b.luckyTimes : 1);
    earn(n);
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
    var n = b.deliverySeconds * perSecond(b);
    earn(n);
    if (n) float(WORDS.delivery.replace('{n}', fmt(n, true)), stage.clientWidth / 2, stage.clientHeight * 0.3, 'is-special');
    var gold = earnGolden(b.power.delivery);
    if (gold) float(WORDS.delivery.replace('{n}', goldenText(gold)), stage.clientWidth / 2, stage.clientHeight * 0.15, 'is-special is-golden');
  }

  /* ---------------- eruptions (also only while the page is open) ---------------- */
  var sinceEruption = 0;
  function erupt(seconds, b) {
    if (!b.eruptSeconds) { sinceEruption = rushLeft = 0; return; }
    rushLeft = Math.max(0, rushLeft - seconds);
    sinceEruption += seconds;
    if (sinceEruption < b.eruptEvery) return;
    sinceEruption = 0;
    rushLeft = b.eruptSeconds;
    float(WORDS.eruption.replace('{n}', b.eruptTimes), stage.clientWidth / 2, stage.clientHeight * 0.45, 'is-special is-eruption');
    var volcano = teams.find(function (t) { return t.helper.upgrades.some(function (u) { return u.eruptSeconds; }); });
    volcano.pics.forEach(function (pic) {
      move(pic, [{ transform: 'none' }, { transform: 'translateY(-0.7rem) scale(1.4)' }, { transform: 'none' }], 600);
    });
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
        var name = state.name;
        state = fresh();
        state.name = name;          // new pizzeria, same sign
        save();
        draw();
        say(WORDS.startedOver);
        pizza.scrollIntoView({ block: 'center' });
      }
      if (e.target === box || e.target.tagName === 'BUTTON') box.close();
    });
    box.addEventListener('close', function () { box.remove(); });
    document.body.appendChild(box);
    box.showModal();
  });

  /* ---------------- the pizzeria's name is the page title: click it to change it ---------------- */
  var titleEl = document.querySelector('.ck-title'), nameInput = document.querySelector('.ck-name-input');
  var renameBtn = titleEl.querySelector('button'), nameEl = titleEl.querySelector('span');
  titleEl.querySelector('small').textContent = WORDS.nameButton;
  nameInput.placeholder = WORDS.nameHint;
  nameInput.setAttribute('aria-label', WORDS.nameHint);
  function drawName() {
    setText(nameEl, state.name || WORDS.title);
    renameBtn.classList.toggle('is-blank', !state.name);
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

  // covers the game until it's closed with the button, Esc or a click outside it
  var welcome = null, welcomeTotal = 0, welcomeKeys = 0, welcomeGolden = 0;
  function welcomeBack(baked, keys, gold) {
    welcomeTotal += baked;          // left again without closing it: add the two together
    welcomeKeys += keys;
    welcomeGolden += gold;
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
    var baked = away * steadyRate(b) * b.awaySpeed;
    earn(baked);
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
    // only the part of that time an eruption covered is sped up
    earn(steadyRate(b) * (seconds + Math.min(seconds, rushLeft) * (b.rush - 1)));
    if (window.PIZZA_SOUND) PIZZA_SOUND.baking(perSecond(b), seconds, helperBaked);
    earnGolden(seconds / 60 * b.power.grows);
    deliver(seconds, b);
    erupt(seconds, b);
    crush(Math.max(0, (now - last) / 1000));
    last = now;
    if (Math.abs(now - lastSave) >= SAVE_EVERY) { save(); lastSave = now; }
  }

  setInterval(function () { if (running) { tick(); draw(); } }, 100);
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
    changed: function () { slowKeys(state); save(); draw(); }
  };

  // what leaderboard.js needs. To rank players by something else, change score
  window.PIZZA_GAME = {
    score: function () { return Math.floor(state.total); },
    best: function () { return state.best; },
    name: function () { return state.name; },
    setName: setName,
    fmt: fmt
  };

  /* TESTING: free pizzas. Only shows on localhost. Delete this block when done */
  if (location.hostname === 'localhost') {
    var freeBtn = document.createElement('button');
    freeBtn.type = 'button';
    freeBtn.textContent = 'TEST: +25 million pizzas';
    freeBtn.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:50;padding:10px 14px;border:0;border-radius:8px;background:#ffd23f;color:#111;font:600 14px Inter,sans-serif;cursor:pointer';
    freeBtn.addEventListener('click', function () { earn(25000000); save(); draw(); });
    document.body.appendChild(freeBtn);
    var goldBtn = freeBtn.cloneNode();
    goldBtn.textContent = 'TEST: +1000 golden pizzas';
    goldBtn.style.bottom = '64px';
    goldBtn.addEventListener('click', function () { earnGolden(1000); save(); draw(); });
    document.body.appendChild(goldBtn);
  }

  draw();
  if (!document.hidden) resume();
})();
