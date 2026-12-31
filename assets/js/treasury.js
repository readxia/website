/* rojo — the treasury in pizza clicker (pizza-clicker.html)
   The compactor turns pizzas into keys, keys open chests, chests hold legendary mascots.
   Names, odds and prices are in pizza-settings.js. clicker.js keeps the save and does the baking.
*/
(function () {
  'use strict';

  var SET = window.PIZZA_SETTINGS && window.PIZZA_SETTINGS.treasury;
  if (!SET) return;
  var TRIP = window.PIZZA_SETTINGS.deliverer;

  /* ---------------- what's in a chest ----------------
     pity:   { count, sure }   chests opened since the last legendary, and whether the last one
                               wasn't limited, so the next one will be
     random: gives a number from 0 up to 1, like Math.random
     power:  what the mascots add, from powers() in clicker.js
     first:  true until the player has a mascot. Their first one comes sooner
     left:   the mascots who aren't maxed out yet, which is what the final chest picks from
     Changes pity, and returns { who } or { golden, jackpot }. */
  function draw(chest, pity, random, power, first, left) {
    pity.count++;
    if (random() * 100 < (first && pity.count >= SET.firstBy ? 100 : chanceAt(pity.count))) {
      if (chest === SET.finalChest) {           // nobody's limited here, so no 50/50
        var from = left.length ? left : SET.standard;
        pity.count = 0;
        return { who: from[Math.floor(random() * from.length)] };
      }
      var limited = pity.sure || random() * 100 < SET.limitedChance;      // the 50/50
      pity.count = 0;
      pity.sure = !limited;
      return { who: limited ? chest.limited : SET.standard[Math.floor(random() * SET.standard.length)] };
    }
    var golden = SET.goldenFrom + Math.floor(random() * (SET.goldenTo - SET.goldenFrom + 1));
    var jackpot = random() * 100 < power.jackpot;
    return { golden: Math.round(golden * (jackpot ? SET.jackpotTimes : 1) * (1 + power.chests / 100)), jackpot: jackpot };
  }
  // % chance of a legendary from the nth chest since the last one
  function chanceAt(n) {
    if (n >= SET.legendaryBy) return 100;
    return Math.min(100, SET.legendary + Math.max(0, n - SET.risesFrom + 1) * SET.risesBy);
  }
  window.PIZZA_CHEST = { draw: draw, chanceAt: chanceAt };

  var VAULT = window.PIZZA_VAULT;
  if (!VAULT) return;
  var WORDS = SET.words, fmt = window.PIZZA_GAME.fmt, sound = window.PIZZA_SOUND;

  function pityOf(chest) {
    var all = VAULT.state().pity, id = SET.sharedPity ? 'all' : chest.id;
    return all[id] || (all[id] = { count: 0, sure: false });
  }

  function maxed(who) { return (VAULT.state().people[who.id] || 0) >= SET.maxCopies; }
  function notMaxed() { return VAULT.people.filter(function (who) { return !maxed(who); }); }
  // a chest is gone once its limited mascot is maxed. When they're all gone, there's the final one
  function chestsNow() {
    var open = SET.chests.filter(function (chest) { return !maxed(chest.limited); });
    return open.length ? open : [SET.finalChest];
  }

  // everything is given and saved before any animation, so closing the page never loses it
  function openChests(chest, count) {
    var state = VAULT.state();
    if (state.keys < count || chestsNow().indexOf(chest) < 0) return null;
    state.keys -= count;
    var pity = pityOf(chest), got = [], power = VAULT.powers();       // someone new only helps from the next opening
    got.keysBack = 0;
    for (var i = 0; i < count; i++) {
      var prize = draw(chest, pity, Math.random, power, !VAULT.people.some(function (p) { return state.people[p.id]; }), notMaxed());
      if (Math.random() * 100 < power.keyback) got.keysBack++;
      if (prize.who) {
        var copies = state.people[prize.who.id] || 0;
        if (copies >= SET.maxCopies) prize.extra = SET.extraCopyGolden;
        else prize.level = state.people[prize.who.id] = copies + 1;
      }
      state.goldenPizzas += prize.golden || prize.extra || 0;
      got.push(prize);
    }
    state.keys += got.keysBack;
    VAULT.changed();
    return got;
  }

  // paid for now, made one at a time by crush() in clicker.js
  function queueKeys(count) {
    var state = VAULT.state();
    if (count < 1 || !VAULT.pay(VAULT.keysCost(count, state.keysMade))) return false;
    state.keysMade += count;
    state.press.queue += count;
    VAULT.crush(0);               // done already if keys are instant
    VAULT.changed();
    return true;
  }
  // keys that haven't been started can be turned back into pizzas
  function waiting() { return Math.max(0, VAULT.state().press.queue - 1); }
  function takeBackPays() { return VAULT.keysCost(waiting(), VAULT.state().keysMade - waiting()); }
  function takeBack() {
    var state = VAULT.state(), n = waiting(), pizzas = takeBackPays();
    if (!n) return;
    state.press.queue -= n;
    state.keysMade = Math.max(0, state.keysMade - n);
    state.pizzas += pizzas;
    VAULT.changed();
    say(WORDS.tookBack.replace('{n}', fmt(pizzas)));
  }
  function time(s) {
    s = Math.ceil(s - 1e-6);
    if (s < 60) return s + 's';
    if (s < 3600) return Math.floor(s / 60) + 'm' + (s % 60 ? ' ' + s % 60 + 's' : '');
    return fmt(Math.floor(s / 3600)) + 'h ' + Math.floor(s % 3600 / 60) + 'm';
  }

  /* ---------------- small helpers for drawing ---------------- */
  function el(tag, className, text) {
    var e = document.createElement(tag);
    if (className) e.className = className;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function button(className, text, onClick) {
    var b = el('button', className, text);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  }
  function pic(src, alt) {
    var i = el('img');
    i.src = 'assets/pizza/' + src;
    i.alt = alt || '';
    i.draggable = false;
    return i;
  }
  // #still stops the dance, so a page full of people stays quick
  function portrait(who, dancing) { return pic('mascots/' + who.id + '.svg' + (dancing ? '' : '#still')); }
  function setText(e, text) { if (e.textContent !== text) e.textContent = text; }
  function amount(n, one, many) { return fmt(n) + ' ' + (n === 1 ? one : many); }
  function keys(n) { return amount(n, WORDS.key, WORDS.keys); }
  function golden(n) { return amount(n, WORDS.goldenOne, WORDS.golden); }
  function chests(n) { return amount(n, WORDS.chest, WORDS.chests); }
  function rarity() { return el('span', 'tr-rarity', WORDS.legendary); }
  function abilityText(who) { return WORDS.ability.replace('{n}', VAULT.ability(who)); }
  // what a mascot's power does at a level, like "2x golden pizzas in chests", or "2x" when short
  function powerAt(who, level, short) {
    var n = VAULT.power(who, level);
    return (short ? WORDS.powerShort : WORDS.powers)[who.power.kind].replace('{n}', n).replace('{x}', +(1 + n / 100).toFixed(2))
      .replace('{hits}', SET.goldenHits).replace('{jackpot}', SET.jackpotTimes);
  }
  function powerText(who, level) { return WORDS.power.replace('{power}', powerAt(who, level)); }
  function fasterText() { return WORDS.faster.replace('{n}', SET.limitedFaster).replace('{all}', SET.chests.length); }
  function popUp(className, label) {
    var box = el('dialog', className);
    box.setAttribute('aria-label', label);
    box.addEventListener('close', function () { box.remove(); });
    // the inner div fills the box, so a click on the dialog itself is outside it
    box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
    document.body.appendChild(box);
    return box;
  }

  /* ---------------- its tab, with how many keys are ready ---------------- */
  var badge = el('span', 'ck-tab-count');
  VAULT.button.append(badge);
  function drawButton() {
    var n = VAULT.state().keys;
    badge.hidden = !n;
    setText(badge, fmt(n));
    badge.title = keys(n);
  }

  /* ---------------- the treasury ---------------- */
  // room is null while another tab is open
  var place = document.querySelector('.tr'), room = null, chosen = null, ui = {};
  document.addEventListener('pizza-tab', function () {
    if (VAULT.tab() === 'treasury') enter();
    else { room = null; place.replaceChildren(); }
  });
  function enter() {
    if (room) return;
    room = place;
    var page = el('div', 'tr-in'), top = el('header', 'tr-top'), money = el('div', 'tr-money');
    ui = { crew: {} };
    function purse(src) {
      var s = el('span'), n = el('span');
      s.append(pic(src), n);
      money.append(s);
      return n;
    }
    ui.pizzas = purse('../pizza.svg');
    ui.keys = purse('key.svg');
    ui.golden = purse('golden.svg');
    top.append(el('h2', '', WORDS.title), money);

    // the compactor
    var machine = el('section', 'tr-machine'), about = el('p'), makers = el('div', 'tr-buttons');
    ui.about = el('span');
    about.append(el('b', '', SET.compactor.name), ui.about);
    ui.make = [1, 10, 0].map(function (n) {        // 0 is as many as possible
      var b = button('tr-gold', n ? WORDS.make.replace('{n}', n) : WORDS.makeAll, function () {
        var count = n || affordable();
        if (!queueKeys(count)) return say(WORDS.needPizzas);
        if (sound) sound.crunch();
        say(WORDS.madeKeys.replace('{n}', keys(count)));
      });
      makers.append(b);
      return { btn: b, count: n };
    });
    var work = el('div', 'tr-work'), bar = el('div', 'tr-bar'), extras = el('div', 'tr-buttons');
    ui.machine = machine;
    ui.bar = el('i');
    ui.queue = el('p');
    bar.append(ui.bar);
    ui.back = button('tr-info', '', takeBack);
    extras.append(ui.back);
    work.append(bar, ui.queue, extras);
    machine.append(pic('compactor.svg'), about, makers, work);
    ui.say = el('p', 'tr-say');
    ui.say.setAttribute('role', 'status');

    // the golden pizza machine, which opens The Deliverer (deliverer.js)
    if (TRIP && window.PIZZA_DELIVERY) {
      var golden = el('section', 'tr-machine tr-golden'), what = el('p');
      ui.goldenAbout = el('span');
      what.append(el('b', '', TRIP.words.machineName), ui.goldenAbout);
      ui.goldenBox = golden;                                  // gone once it's bought
      ui.goldenBuy = button('tr-gold', '', buyMachine);
      golden.append(pic('deliverer/machine.svg'), what, ui.goldenBuy);
    }

    // picking a chest
    var row = el('div', 'tr-chests');
    ui.row = row;
    ui.banner = el('section', 'tr-banner');

    var head = el('h3', 'tr-crew-head', WORDS.crew + ' '), list = el('div', 'tr-crew');
    ui.found = el('span');
    head.append(ui.found);
    VAULT.people.forEach(function (who) {
      var card = whoCard(who), level = el('span'), ability = el('span', 'tr-quiet'), power = el('span', 'tr-power');
      card.title = who.about;
      card.append(portrait(who), el('b', '', who.name), level, ability, power);
      list.append(card);
      ui.crew[who.id] = { card: card, level: level, ability: ability, power: power };
    });

    page.append(top, machine);
    if (golden) page.append(golden);
    page.append(ui.say, row, ui.banner, head, list);
    room.replaceChildren(page);
    drawRoom();
  }
  function say(text) { ui.say.textContent = text; }
  function buyMachine() {
    var state = VAULT.state(), missing = TRIP.machineCost - state.goldenPizzas;
    if (!state.deliverer.machine) {
      if (missing > 0) return say(TRIP.words.machineShort.replace('{n}', fmt(missing)));
      state.goldenPizzas -= TRIP.machineCost;
      state.deliverer.machine = 1;
      if (sound) sound.reward(true);
      VAULT.changed();
    }
    VAULT.open('deliverer');
  }
  function affordable() { return VAULT.affordableKeys(); }

  // the chests to pick from. Only made again when one is gone or a mascot is maxed
  function drawChests() {
    var open = chestsNow(), key = notMaxed().map(function (who) { return who.id; }).join() || 'none';
    if (key === ui.left) return;
    ui.left = key;
    if (open.indexOf(chosen) < 0) chosen = open[0];
    ui.tabs = open.map(function (chest) {
      var b = button('', '', function () { chosen = chest; drawBanner(); drawRoom(); });
      b.style.setProperty('--c', chest.color);
      b.append(pic('chest-' + chest.id + '.svg'), chest.name);
      return { btn: b, chest: chest };
    });
    ui.row.replaceChildren.apply(ui.row, ui.tabs.map(function (t) { return t.btn; }));
    drawBanner();
  }
  // the chosen chest's own mascot, and how close the next guaranteed one is
  function drawBanner() {
    var side = el('div'), opens = el('div', 'tr-buttons'), final = chosen === SET.finalChest, star;
    ui.tabs.forEach(function (t) { t.btn.setAttribute('aria-pressed', t.chest === chosen); });
    ui.banner.style.setProperty('--c', chosen.color);
    function face(who, className) {
      var b = button('tr-who', '', function () { showWho(who); }), art = portrait(who, true);
      if (className) art.className = className;
      art.alt = who.name;
      b.append(art);
      return b;
    }
    if (final) {              // everyone who can still come out of it
      star = el('div', 'tr-left');
      (notMaxed().length ? notMaxed() : VAULT.people).forEach(function (who) { star.append(face(who)); });
    } else star = face(chosen.limited, 'tr-star');
    ui.power = el('p', 'tr-power');
    ui.pity = el('p');
    ui.next = el('p', 'tr-quiet');
    ui.open = [1, 10].map(function (n) {
      var b = openButton(n, WORDS.openChest.replace('{n}', n));
      opens.append(b);
      return { btn: b, needs: n };
    });
    if (final) side.append(el('span', 'tr-tag', WORDS.finalTag), el('h3', '', chosen.name), el('p', '', notMaxed().length ? WORDS.finalAbout : ''));
    else side.append(el('span', 'tr-tag', WORDS.limited), el('h3', '', chosen.limited.name), rarity(), el('p', '', chosen.limited.about),
      ui.power, el('p', 'tr-power', fasterText()));
    side.append(ui.pity, ui.next, opens, button('tr-info', '\u24d8 ' + WORDS.info, showInfo));
    ui.banner.replaceChildren(star, side);
  }
  function openButton(n, text) {
    var b = button('tr-gold', text + ' \u00b7 ' + n, function () { tryOpen(n); });
    b.append(pic('key.svg', n === 1 ? WORDS.key : WORDS.keys));
    return b;
  }
  function tryOpen(n) {
    var missing = n - VAULT.state().keys;
    if (missing > 0) { say(WORDS.needKeys.replace('{n}', keys(missing))); return false; }
    var chest = chosen, got = openChests(chest, n);         // chosen changes if this was the chest's last mascot
    if (!got) return false;
    say('');
    showPrizes(got, n, chest);
    return true;
  }

  function drawRoom() {
    if (!room) return;
    drawChests();
    var state = VAULT.state(), pity = pityOf(chosen), can = affordable();
    setText(ui.pizzas, fmt(state.pizzas));
    setText(ui.keys, keys(state.keys));
    setText(ui.golden, golden(state.goldenPizzas));
    if (ui.goldenBuy) {
      ui.goldenBox.hidden = !!state.deliverer.machine;
      setText(ui.goldenAbout, TRIP.words.machineAbout);
      setText(ui.goldenBuy, TRIP.words.machineBuy.replace('{n}', golden(TRIP.machineCost)));
      ui.goldenBuy.setAttribute('aria-disabled', state.goldenPizzas < TRIP.machineCost);
    }
    ui.make.forEach(function (m) {
      var n = m.count || can;
      m.btn.setAttribute('aria-disabled', !can || can < n);
      setText(m.btn, (m.count ? WORDS.make.replace('{n}', n) : WORDS.makeAll + (can ? ' (' + fmt(can) + ')' : '')) +
        (n ? ' \u00b7 ' + fmt(VAULT.keysCost(n, state.keysMade)) : ''));
    });
    var press = state.press, each = VAULT.secondsPerKey();
    var left = Math.max(0, each - press.done);
    setText(ui.about, (each ? WORDS.machine : WORDS.machineInstant).replace('{n}', fmt(VAULT.keysCost(1, state.keysMade))).replace('{time}', time(each)));
    ui.machine.classList.toggle('is-busy', press.queue > 0);
    ui.bar.style.transform = 'scaleX(' + (press.queue && each ? Math.min(1, press.done / each) : 0) + ')';
    setText(ui.queue, press.queue ? WORDS.queue.replace('{n}', keys(press.queue)).replace('{next}', time(left))
      .replace('{all}', time(left + (press.queue - 1) * each)) : each ? WORDS.idle : WORDS.idleInstant);
    ui.back.hidden = !waiting();
    setText(ui.back, WORDS.takeBack.replace('{n}', fmt(takeBackPays())));
    ui.open.forEach(function (o) { o.btn.setAttribute('aria-disabled', state.keys < o.needs); });
    setText(ui.pity, WORDS.sureIn.replace('{n}', chests(Math.max(1, SET.legendaryBy - pity.count))));
    if (chosen === SET.finalChest) {
      var left = notMaxed().length;
      setText(ui.next, left ? WORDS.finalLeft.replace('{n}', left).replace('{all}', VAULT.people.length) :
        WORDS.finalDone.replace('{n}', golden(SET.extraCopyGolden)));
    } else {
      setText(ui.next, (pity.sure ? WORDS.sure : WORDS.even).replace('{name}', chosen.limited.name).replace('{chance}', SET.limitedChance));
      setText(ui.power, powerText(chosen.limited, state.people[chosen.limited.id]));
    }
    var found = 0;
    VAULT.people.forEach(function (who) {
      var c = ui.crew[who.id], level = state.people[who.id] || 0;
      if (level) found++;
      c.card.classList.toggle('is-missing', !level);
      setText(c.level, level ? WORDS.level.replace('{n}', level) : WORDS.notYet);
      setText(c.ability, level ? abilityText(who) : '');
      setText(c.power, level ? powerText(who, level) : '');
    });
    setText(ui.found, WORDS.crewCount.replace('{n}', found).replace('{all}', VAULT.people.length));
  }

  /* ---------------- opening: the chest shakes, then everything in it ---------------- */
  function showPrizes(got, count, chest) {
    var lucky = got.some(function (p) { return p.who; });
    var box = popUp('tr-box', WORDS.results), inside = el('div'), timer;
    var shake = button('tr-shake', '', reveal);
    shake.style.setProperty('--glow', lucky ? '#ffd23f' : '#7fb4ff');
    var lid = pic('chest-' + chest.id + '.svg');
    shake.append(lid, el('span', '', WORDS.skip));
    inside.append(shake);
    box.append(inside);
    box.addEventListener('close', function () { clearTimeout(timer); });
    box.showModal();
    timer = setTimeout(function () {
      lid.src = 'assets/pizza/chest-' + chest.id + '-open.svg';
      timer = setTimeout(reveal, 350);
    }, 1200);

    function reveal() {
      clearTimeout(timer);
      if (!shake.isConnected) return;
      if (sound) sound.reward(lucky);
      var grid = el('div', 'tr-prizes' + (got.length === 1 ? ' is-one' : '')), foot = el('div', 'tr-foot');
      got.forEach(function (prize, i) {
        var who = prize.who, card = who ? whoCard(who) : el('div', 'tr-card is-golden');
        card.style.setProperty('--i', i);
        if (who) {
          card.append(portrait(who, true), rarity(), el('b', '', who.name),
            el('span', '', prize.extra ? WORDS.maxed.replace('{max}', SET.maxCopies).replace('{n}', golden(prize.extra)) :
              prize.level === 1 ? WORDS.isNew : WORDS.levelUp.replace('{n}', prize.level)));
        } else {
          card.append(pic('golden.svg'), el('b', '', golden(prize.golden)));
          if (prize.jackpot) { card.classList.add('is-jackpot'); card.append(el('span', 'tr-rarity', WORDS.jackpot)); }
        }
        grid.append(card);
      });
      var done = button('tr-gold', WORDS.done, function () { box.close(); });
      foot.append(done);
      var gone = chestsNow().indexOf(chest) < 0;
      if (VAULT.state().keys >= count && !gone) {
        foot.append(button('tr-gold', WORDS.again.replace('{n}', count), function () { box.close(); tryOpen(count); }));
      }
      inside.replaceChildren(el('h2', '', WORDS.results), grid);
      if (got.keysBack) inside.append(el('p', 'tr-say', WORDS.keysBack.replace('{n}', keys(got.keysBack))));
      if (gone) {
        inside.append(el('p', 'tr-say', WORDS.chestGone.replace('{name}', chest.limited.name).replace('{max}', SET.maxCopies).replace('{chest}', chest.name) +
          (chestsNow()[0] === SET.finalChest ? ' ' + WORDS.finalOpened.replace('{chest}', SET.finalChest.name) : '')));
      }
      inside.append(foot);
      done.focus({ preventScroll: true });
    }
  }

  /* ---------------- who's in which chest, and the odds ---------------- */
  function showInfo() {
    var box = popUp('tr-box', WORDS.info), inside = el('div'), rules = el('ul'), foot = el('div', 'tr-foot');
    function group(title, people) {
      var grid = el('div', 'tr-crew');
      people.forEach(function (who) {
        var card = whoCard(who);
        card.append(portrait(who), el('b', '', who.name), el('span', 'tr-quiet', who.about), el('span', 'tr-power', powerText(who, 1)));
        if (who.chest) card.append(el('span', 'tr-quiet', WORDS.onlyIn.replace('{chest}', who.chest.name)));
        grid.append(card);
      });
      inside.append(el('h3', '', title), grid);
    }
    [
      'Legendary mascot: ' + SET.legendary + '% per chest. From chest ' + SET.risesFrom + ' without one, the chance goes up by ' + SET.risesBy + '% each time, and chest ' + SET.legendaryBy + ' is guaranteed.',
      chosen === SET.finalChest ? 'A legendary is always a mascot who isn\'t at level ' + SET.maxCopies + ' yet, each as likely as the others.' :
      'A legendary has a ' + SET.limitedChance + '% chance to be the chest\'s limited mascot. If it isn\'t, it\'s one of the ' + SET.standard.length + ' standard mascots, and your next legendary is guaranteed to be limited.',
      SET.sharedPity ? 'All chests share this count and guarantee, so switching chests loses nothing.' : 'Each chest keeps its own count and guarantee.',
      'Once a limited mascot is at level ' + SET.maxCopies + ', their chest is gone. When all ' + SET.chests.length + ' are gone, the ' + SET.finalChest.name + ' takes over, and only has mascots with levels to go.',
      'Any other chest has ' + SET.goldenFrom + ' to ' + SET.goldenTo + ' golden pizzas.',
      'Every copy of a mascot is a level, up to level ' + SET.maxCopies + '. Copies after that turn into ' + golden(SET.extraCopyGolden) + '.',
      'Every mascot you have helps all the time. They make your helpers bake faster, more with every level.',
      fasterText(),
      'Every mascot also has a power of their own. It grows with every level, and level ' + SET.maxCopies + ' is a big jump. Limited mascots are best for golden pizzas, standard ones for baking.'
    ].forEach(function (text) { rules.append(el('li', '', text)); });
    inside.append(el('h2', '', WORDS.info), rules);
    // the chest you're looking at comes first
    group(WORDS.limitedOnes, SET.chests.slice().sort(function (a, b) { return (b === chosen) - (a === chosen); }).map(function (c) { return c.limited; }));
    group(WORDS.standardOnes, SET.standard);
    foot.append(button('tr-gold', WORDS.done, function () { box.close(); }));
    inside.append(foot);
    box.append(inside);
    box.showModal();
    box.scrollTop = 0;
  }

  /* ---------------- one mascot: who they are, and what every level gives ---------------- */
  function whoCard(who) { return button('tr-card', '', function () { showWho(who); }); }
  function showWho(who) {
    var level = VAULT.state().people[who.id] || 0, now = Math.max(1, level);
    var box = popUp('tr-box tr-about', who.name), inside = el('div'), side = el('div'), foot = el('div', 'tr-foot');
    var art = portrait(who, true), list = el('ul'), table = el('table'), head = el('tr'), body = el('tbody');
    function bakes(n) { return fmt(VAULT.bakes(who, n), true); }
    art.alt = who.name;
    art.className = 'tr-star';
    list.append(el('li', '', WORDS.ability.replace('{n}', bakes(now))));
    list.append(el('li', 'tr-power', powerText(who, now)));
    if (who.chest) list.append(el('li', 'tr-power', fasterText()));
    WORDS.columns.forEach(function (text) {
      var cell = el('th', '', text);
      cell.scope = 'col';
      head.append(cell);
    });
    for (var n = 1; n <= SET.maxCopies; n++) {
      var row = el('tr', n === level ? 'is-now' : n < level ? 'is-had' : '');
      if (n === level) row.setAttribute('aria-current', 'true');
      row.append(el('td', '', n), el('td', '', WORDS.ability.replace('{n}', bakes(n))), el('td', '', powerAt(who, n, true)));
      body.append(row);
    }
    var top = el('thead');
    top.append(head);
    table.append(top, body);
    side.append(el('h2', '', who.name), rarity(), el('p', '', who.about),
      el('p', 'tr-quiet', (level ? WORDS.copies.replace('{n}', level).replace('{max}', SET.maxCopies) : WORDS.notYet) + ' \u00b7 ' +
        (who.chest ? WORDS.onlyIn.replace('{chest}', who.chest.name) : WORDS.everyChest)));
    if (window.PIZZA_DELIVERY) {
      // the same kind of table for deliveries: every mascot gets better at different things
      var names = TRIP.words.statNames, stats = Object.keys(who.stats), better = el('table', 'tr-levels'), titles = el('tr'), rows = el('tbody'), over = el('thead');
      [WORDS.columns[0]].concat(stats.map(function (s) { return names[s][0].toUpperCase() + names[s].slice(1); })).forEach(function (text) {
        var cell = el('th', '', text);
        cell.scope = 'col';
        titles.append(cell);
      });
      for (var l = 1; l <= SET.maxCopies; l++) {
        var at = PIZZA_DELIVERY.leveled(who, l), line = el('tr', l === level ? 'is-now' : l < level ? 'is-had' : '');
        if (l === level) line.setAttribute('aria-current', 'true');
        line.append(el('td', '', l));
        stats.forEach(function (s) { line.append(el('td', '', PIZZA_DELIVERY.stat(at, s))); });
        rows.append(line);
      }
      over.append(titles);
      better.append(over, rows);
    }
    side.append(el('h3', '', level ? WORDS.atNow.replace('{n}', level) : WORDS.atOne), list, el('h3', '', WORDS.perLevel), table);
    if (better) side.append(el('h3', '', WORDS.onDeliveries), better);
    side.append(el('p', 'tr-quiet', WORDS.afterMax.replace('{max}', SET.maxCopies).replace('{n}', golden(SET.extraCopyGolden))));
    var both = el('div', 'tr-about-in');
    both.append(art, side);
    foot.append(button('tr-gold', WORDS.close, function () { box.close(); }));
    inside.append(both, foot);
    box.append(inside);
    box.showModal();
    box.scrollTop = 0;
  }

  // clicking a mascot by the pizza
  document.addEventListener('pizza-mascot', function (e) {
    showWho(VAULT.people.find(function (who) { return who.id === e.detail; }));
  });

  document.addEventListener('pizza-drawn', function () { drawButton(); drawRoom(); });
  drawButton();
})();
