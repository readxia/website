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
    if (u.luckyChance) out.push(u.luckyChance + '% more of your clicks are lucky');
    if (u.luckyTimes) out.push('Adds ' + u.luckyTimes + '\u00d7 to lucky clicks');
    return out.join('. ');
  }

  /* ---------------- saving ---------------- */
  function fresh() {
    return { pizzas: 0, total: 0, owned: {}, upgrades: {}, games: {}, best: {}, time: Date.now() };
  }
  function num(v) { return typeof v === 'number' && isFinite(v) && v > 0 ? v : 0; }

  // null when there's no save, or the browser blocks storage
  function read() {
    try {
      var raw = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (!raw || typeof raw !== 'object') return null;
      var s = fresh();
      s.pizzas = num(raw.pizzas);
      s.total = Math.max(num(raw.total), s.pizzas);
      s.time = num(raw.time) || s.time;
      HELPERS.forEach(function (h) { s.owned[h.id] = Math.floor(num(raw.owned && raw.owned[h.id])); });
      UPGRADES.forEach(function (u) { if (raw.upgrades && raw.upgrades[u.id]) s.upgrades[u.id] = 1; });
      GAMES.forEach(function (g) {
        if (raw.games && raw.games[g.id]) s.games[g.id] = 1;
        s.best[g.id] = Math.floor(num(raw.best && raw.best[g.id]));
      });
      return s;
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
  function bought(h) { return h.upgrades.filter(function (u) { return state.upgrades[u.id]; }); }

  // everything the bought helper upgrades add up to, apart from a helper's own speed
  function bonuses() {
    var b = {
      clickAdd: 0, clickShare: 0, boostAll: 1, price: 1, packs: 0,
      awayHours: SET.awayHours, awaySpeed: SET.awaySpeed,
      deliverySeconds: 0, deliveryEvery: SET.deliveryEvery, luckyChance: 0, luckyTimes: SET.luckyTimes
    };
    HELPERS.forEach(function (h) {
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
      });
    });
    b.packs = Math.floor(b.packs / 10);
    b.deliveryEvery = Math.max(5, b.deliveryEvery);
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
    return h.perSecond * times * self * pack * b.boostAll;
  }
  function perSecond(b) {
    return HELPERS.reduce(function (sum, h) { return sum + owned(h.id) * rateOf(h, b); }, 0);
  }
  function perClick(b) {
    var times = 1, share = b.clickShare;
    CLICK_UPGRADES.forEach(function (u) {
      if (!state.upgrades[u.id]) return;
      times *= u.times || 1;
      share += (u.percent || 0) / 100;
    });
    return (SET.pizzasPerClick + b.clickAdd) * times + share * perSecond(b);
  }
  // an average round pays SET.miniGameReward times what nonstop clicking would, lucky clicks included
  function perHit(g, b) {
    var click = perClick(b) * (1 + b.luckyChance * (b.luckyTimes - 1));
    return SET.miniGameReward * SET.focusedClicks * g.seconds * click / g.averageHits;
  }
  function earn(n) { state.pizzas += n; state.total += n; }
  function isOffered(u) {
    if (state.upgrades[u.id]) return false;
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
  $('.ck-saves').textContent = WORDS.savesNote;
  resetBtn.textContent = WORDS.startOver;

  var msgTimer;
  function say(text) {
    msgEl.textContent = text;
    clearTimeout(msgTimer);
    msgTimer = setTimeout(function () { msgEl.textContent = ''; }, 8000);
  }

  function setText(el, text) { if (el.textContent !== text) el.textContent = text; }

  function makeItem(onBuy) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ck-item';
    btn.innerHTML = '<span class="ck-name"></span><span class="ck-owned"></span>' +
      '<span class="ck-about"><span class="ck-effect"></span><span class="ck-note"></span></span><span class="ck-price"></span>';
    btn.addEventListener('click', onBuy);
    return {
      btn: btn, name: btn.children[0], owned: btn.children[1],
      effect: btn.querySelector('.ck-effect'), note: btn.querySelector('.ck-note'), price: btn.children[3]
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
    var item = makeItem(function () {
      if (!pay(price(h, bonuses()))) return;
      state.owned[h.id] = owned(h.id) + 1;
      save();
      draw();
    });
    helpersEl.appendChild(item.btn);
    return item;
  });

  /* ---------------- mini games: buy once, then play ---------------- */
  var gameItems = GAMES.map(function (g) {
    var script = window.PIZZA_MINIGAMES[g.type];
    var item = makeItem(function () {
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
        state.best[g.id] = Math.max(state.best[g.id] || 0, hits);
        save();
        draw();
        return WORDS.miniGamePaid.replace('{n}', fmt(won));
      }, function () { item.btn.focus({ preventScroll: true }); });
    });
    $('.ck-games').appendChild(item.btn);
    return item;
  });
  function drawGames(b) {
    var any = false;
    GAMES.forEach(function (g, i) {
      var item = gameItems[i], has = !!state.games[g.id];
      var ready = window.PIZZA_MINIGAMES[g.type].canPlay();
      var known = has || state.total >= g.cost * SET.revealAt;
      any = any || known;
      item.btn.hidden = !known;
      item.btn.classList.toggle('is-game', has);
      setText(item.name, g.name);
      setText(item.effect, ready ? g.pays.replace('{n}', fmt(perHit(g, b), true)) : WORDS.needsMouse);
      setText(item.note, state.best[g.id] ? 'Best round: ' + state.best[g.id] + ' hit' : g.joke);
      setText(item.price, has ? WORDS.play : fmt(g.cost));
      setAffordable(item.btn, ready && (has || state.pizzas >= g.cost));
    });
    $('.ck-games-box').hidden = !any;
  }

  var shownUpgrades = null;
  var upgradeItems = [];
  function drawUpgrades() {
    var offered = UPGRADES.filter(isOffered).sort(function (a, b) { return a.cost - b.cost; }).slice(0, SET.upgradesShown);
    var key = offered.map(function (u) { return u.id; }).join();
    // only rebuilt when the list changes, so a button never vanishes mid-click
    if (key !== shownUpgrades) {
      shownUpgrades = key;
      var focused = upgradesEl.contains(document.activeElement);
      upgradesEl.textContent = '';
      upgradeItems = offered.map(function (u) {
        var item = makeItem(function () {
          if (state.upgrades[u.id] || !pay(u.cost)) return;
          state.upgrades[u.id] = 1;
          save();
          draw();
        });
        item.name.textContent = u.name;
        item.effect.textContent = u.effect || '';
        item.note.textContent = u.joke;
        item.price.textContent = fmt(u.cost);
        item.cost = u.cost;
        upgradesEl.appendChild(item.btn);
        return item;
      });
      upgradesBox.hidden = !offered.length;
      if (focused) (upgradesEl.firstChild || pizza).focus({ preventScroll: true });
    }
    upgradeItems.forEach(function (it) { setAffordable(it.btn, state.pizzas >= it.cost); });
  }

  function draw() {
    var b = bonuses();
    var rate = perSecond(b);
    setText(countEl, fmt(state.pizzas));
    setText(rateEl, fmt(rate, true) + ' ' + WORDS.perSecond);

    // show what you've reached, plus the next one as a mystery
    var mystery = false;
    HELPERS.forEach(function (h, i) {
      var item = helperItems[i];
      var known = owned(h.id) > 0 || state.total >= h.cost * SET.revealAt;
      item.btn.hidden = !known && mystery;
      if (!known) mystery = true;
      setText(item.name, known ? h.name : WORDS.mysteryName);
      setText(item.effect, known ? '+' + fmt(rateOf(h, b), true) + ' ' + WORDS.perSecond + ' each' : '');
      setText(item.note, known ? h.joke : WORDS.mysteryJoke);
      setText(item.owned, owned(h.id) ? String(owned(h.id)) : '');
      setText(item.price, fmt(price(h, b)));
      setAffordable(item.btn, state.pizzas >= price(h, b));
    });
    drawUpgrades();
    drawGames(b);
  }

  /* ---------------- clicking the pizza ---------------- */
  pizza.addEventListener('keydown', function (e) {
    if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();   // no holding Enter
  });
  // a number that floats up from the pizza
  function float(text, x, y, special) {
    if (!special && stage.querySelectorAll('.ck-plus').length > 25) return;
    var plus = document.createElement('span');
    plus.className = 'ck-plus' + (special ? ' is-special' : '');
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
    draw();

    var box = stage.getBoundingClientRect();
    var byKey = e.detail === 0;
    float(lucky ? WORDS.lucky.replace('{n}', fmt(n, true)) : '+' + fmt(n, true),
      (byKey ? box.width / 2 : e.clientX - box.left) + (Math.random() * 24 - 12),
      byKey ? box.height / 2 : e.clientY - box.top, lucky);
  });

  /* ---------------- deliveries (only while the page is open) ---------------- */
  var sinceDelivery = 0;
  function deliver(seconds, b) {
    if (!b.deliverySeconds) { sinceDelivery = 0; return; }
    sinceDelivery += seconds;
    if (sinceDelivery < b.deliveryEvery) return;
    sinceDelivery = 0;
    var n = b.deliverySeconds * perSecond(b);
    earn(n);
    float(WORDS.delivery.replace('{n}', fmt(n, true)), stage.clientWidth / 2, stage.clientHeight * 0.3, true);
  }

  /* ---------------- start over (asks for a second click) ---------------- */
  var resetTimer;
  function disarm() {
    clearTimeout(resetTimer);
    resetBtn.classList.remove('is-armed');
    resetBtn.textContent = WORDS.startOver;
  }
  resetBtn.addEventListener('click', function () {
    if (!resetBtn.classList.contains('is-armed')) {
      resetBtn.classList.add('is-armed');
      resetBtn.textContent = WORDS.startOverSure;
      resetTimer = setTimeout(disarm, 4000);
      return;
    }
    disarm();
    state = fresh();
    save();
    draw();
    say(WORDS.startedOver);
  });

  /* ---------------- running, pausing, coming back ---------------- */
  var running = false, last = 0, lastSave = 0;

  // The game stops while the tab is hidden, then pays out the missed time here
  function resume() {
    if (running) return;
    state = read() || state;
    var now = Date.now();
    var b = bonuses();
    var away = Math.min(b.awayHours * 3600, Math.max(0, (now - state.time) / 1000));
    var baked = away * perSecond(b) * b.awaySpeed;
    earn(baked);
    if (away > 60 && baked >= 1) say(WORDS.welcomeBack.replace('{n}', fmt(baked)));
    running = true;
    last = lastSave = now;
    save();
    draw();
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
    earn(perSecond(b) * seconds);
    deliver(seconds, b);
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

  draw();
  if (!document.hidden) resume();
})();
