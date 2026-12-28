/* rojo — the treasury in pizza clicker (pizza-clicker.html)
   The compactor turns pizzas into keys, keys open chests, chests hold characters.
   Names, odds and prices are in pizza-settings.js. clicker.js keeps the save and does the baking.
*/
(function () {
  'use strict';

  var SET = window.PIZZA_SETTINGS && window.PIZZA_SETTINGS.treasury;
  if (!SET) return;

  /* ---------------- what's in a chest ----------------
     pity:   { five, four }          chests opened since the last 5 star, and since the last 4 star or better
             { sureFive, sureFour }  the last one wasn't limited, so the next one will be
     random: gives a number from 0 up to 1, like Math.random
     Changes pity, and returns { who } or { golden }. */
  function draw(chest, pity, random) {
    function pick(list) { return list[Math.floor(random() * list.length)]; }
    function limited(sure) {                       // the 50/50
      var won = pity[sure] || random() * 100 < SET.limitedChance;
      pity[sure] = !won;
      return won;
    }
    var chance = fiveChance(pity.five + 1);
    var roll = random() * 100;
    pity.five++;
    pity.four++;
    if (roll < chance) {
      pity.five = pity.four = 0;
      return { who: limited('sureFive') ? chest.five : pick(SET.standard.five) };
    }
    if (pity.four >= SET.fourStarBy || roll < chance + SET.fourStar) {
      pity.four = 0;
      return { who: pick(limited('sureFour') ? chest.four : SET.standard.four) };
    }
    return { golden: SET.goldenFrom + Math.floor(random() * (SET.goldenTo - SET.goldenFrom + 1)) };
  }
  // % chance of a 5 star from the nth chest since the last one
  function fiveChance(n) {
    if (n >= SET.fiveStarBy) return 100;
    return Math.min(100, SET.fiveStar + Math.max(0, n - SET.risesFrom + 1) * SET.risesBy);
  }
  window.PIZZA_CHEST = { draw: draw, fiveChance: fiveChance };

  var VAULT = window.PIZZA_VAULT;
  if (!VAULT) return;
  var WORDS = SET.words, fmt = window.PIZZA_GAME.fmt, sound = window.PIZZA_SOUND;

  function pityOf(chest) {
    var all = VAULT.state().pity, id = SET.sharedPity ? 'all' : chest.id;
    return all[id] || (all[id] = { five: 0, four: 0, sureFive: false, sureFour: false });
  }

  // everything is given and saved before any animation, so closing the page never loses it
  function openChests(chest, count) {
    var state = VAULT.state();
    if (state.keys < count) return null;
    state.keys -= count;
    var pity = pityOf(chest), got = [];
    for (var i = 0; i < count; i++) {
      var prize = draw(chest, pity, Math.random);
      if (prize.who) {
        var copies = state.people[prize.who.id] || 0;
        if (copies >= SET.maxCopies) prize.extra = SET.extraCopyGolden;
        else prize.level = state.people[prize.who.id] = copies + 1;
        // someone new takes an empty spot on the team
        if (!copies && state.team.length < SET.teamSize) state.team.push(prize.who.id);
      }
      state.goldenPizzas += prize.golden || prize.extra || 0;
      got.push(prize);
    }
    VAULT.changed();
    return got;
  }

  // paid for now, made one at a time by crush() in clicker.js
  function queueKeys(count) {
    if (count < 1 || !VAULT.pay(count * SET.pizzasPerKey)) return false;
    VAULT.state().press.queue += count;
    VAULT.changed();
    return true;
  }
  // keys that haven't been started can be turned back into pizzas
  function waiting() { return Math.max(0, VAULT.state().press.queue - 1); }
  function takeBack() {
    var state = VAULT.state(), n = waiting(), pizzas = n * SET.pizzasPerKey;
    if (!n) return;
    state.press.queue -= n;
    state.pizzas += pizzas;
    VAULT.changed();
    say(WORDS.tookBack.replace('{n}', fmt(pizzas)));
  }
  function speedUp() {
    var state = VAULT.state(), next = SET.speeds[state.press.speed + 1];
    if (!next) return;
    if (state.goldenPizzas < next.golden) { say(WORDS.needGolden.replace('{n}', golden(next.golden - state.goldenPizzas))); return; }
    state.goldenPizzas -= next.golden;
    // the key being made stays as far along as it was
    state.press.done *= next.seconds / SET.speeds[state.press.speed].seconds;
    state.press.speed++;
    VAULT.changed();
    if (sound) sound.reward(4);
    say(WORDS.spedUp.replace('{time}', time(next.seconds)));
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
  function portrait(who, dancing) { return pic('characters/' + who.id + '.svg' + (dancing ? '' : '#still')); }
  function setText(e, text) { if (e.textContent !== text) e.textContent = text; }
  function amount(n, one, many) { return fmt(n) + ' ' + (n === 1 ? one : many); }
  function keys(n) { return amount(n, WORDS.key, WORDS.keys); }
  function golden(n) { return amount(n, WORDS.goldenOne, WORDS.golden); }
  function chests(n) { return amount(n, WORDS.chest, WORDS.chests); }
  function stars(n) {
    var s = el('span', 'tr-stars', '\u2605'.repeat(n));
    s.setAttribute('role', 'img');
    s.setAttribute('aria-label', n + ' stars');
    return s;
  }
  function abilityText(who) { return WORDS.ability.replace('{n}', VAULT.ability(who)); }
  function popUp(className, label) {
    var box = el('dialog', className);
    box.setAttribute('aria-label', label);
    box.addEventListener('close', function () { box.remove(); });
    // the inner div fills the box, so a click on the dialog itself is outside it
    box.addEventListener('click', function (e) { if (e.target === box && box.classList.contains('tr-box')) box.close(); });
    document.body.appendChild(box);
    return box;
  }

  /* ---------------- the button on the main page ---------------- */
  VAULT.button.addEventListener('click', enter);
  function drawButton() {
    var n = VAULT.state().keys, queue = VAULT.state().press.queue;
    setText(VAULT.button, WORDS.open + (n ? ' \u00b7 ' + keys(n) : queue ? ' \u00b7 ' + WORDS.onTheWay.replace('{n}', keys(queue)) : ''));
  }

  /* ---------------- the treasury ---------------- */
  var room = null, chosen = SET.chests[0], ui = {};
  function enter() {
    if (room) return;
    room = popUp('tr', WORDS.title);
    room.addEventListener('close', function () { room = null; VAULT.button.focus({ preventScroll: true }); });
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
    top.append(button('tr-back', '\u2190 ' + WORDS.back, function () { room.close(); }), el('h2', '', WORDS.title), money);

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
      return { btn: b, needs: n || 1 };
    });
    var work = el('div', 'tr-work'), bar = el('div', 'tr-bar'), extras = el('div', 'tr-buttons');
    ui.machine = machine;
    ui.bar = el('i');
    ui.queue = el('p');
    bar.append(ui.bar);
    ui.back = button('tr-info', '', takeBack);
    ui.speed = button('tr-gold', '', speedUp);
    ui.speedText = el('span');
    ui.speed.append(ui.speedText, pic('golden.svg', WORDS.golden));
    ui.fastest = el('span', 'tr-quiet', WORDS.fastest);
    extras.append(ui.speed, ui.fastest, ui.back);
    work.append(bar, ui.queue, extras);
    machine.append(pic('compactor.svg'), about, makers, work);
    ui.say = el('p', 'tr-say');
    ui.say.setAttribute('role', 'status');

    // picking a chest
    var row = el('div', 'tr-chests');
    ui.tabs = SET.chests.map(function (chest) {
      var b = button('', '', function () { chosen = chest; drawBanner(); });
      b.style.setProperty('--c', chest.color);
      b.append(pic('chest-' + chest.id + '.svg'), chest.name);
      row.append(b);
      return b;
    });
    ui.banner = el('section', 'tr-banner');

    var head = el('h3', 'tr-crew-head', WORDS.crew + ' '), list = el('div', 'tr-crew');
    ui.found = el('span');
    head.append(ui.found, button('tr-info', WORDS.pickTeam, pickTeam));
    VAULT.people.forEach(function (who) {
      var card = el('div', 'tr-card is-' + who.stars), level = el('span'), ability = el('span', 'tr-quiet'), tag = el('span', 'tr-on', WORDS.onTeam);
      card.title = who.about;
      card.append(portrait(who), stars(who.stars), el('b', '', who.name), level, ability, tag);
      list.append(card);
      ui.crew[who.id] = { card: card, level: level, ability: ability, tag: tag };
    });

    page.append(top, machine, ui.say, row, ui.banner, head, list);
    room.append(page);
    drawBanner();
    room.showModal();
  }
  function say(text) { ui.say.textContent = text; }
  function affordable() { return Math.floor(VAULT.state().pizzas / SET.pizzasPerKey); }

  // the chosen chest's own characters, and how close the next guaranteed one is
  function drawBanner() {
    var side = el('div'), four = el('div', 'tr-four'), opens = el('div', 'tr-buttons');
    SET.chests.forEach(function (chest, i) { ui.tabs[i].setAttribute('aria-pressed', chest === chosen); });
    ui.banner.style.setProperty('--c', chosen.color);
    var star = portrait(chosen.five, true);
    star.className = 'tr-star';
    star.alt = chosen.five.name;
    chosen.four.forEach(function (who) {
      var one = el('div');
      one.title = who.about;
      one.append(portrait(who), who.name);
      four.append(one);
    });
    ui.five = el('p');
    ui.four = el('p', 'tr-quiet');
    ui.next = el('p', 'tr-quiet');
    ui.open = [1, 10].map(function (n) {
      var b = openButton(n, WORDS.openChest.replace('{n}', n));
      opens.append(b);
      return { btn: b, needs: n };
    });
    side.append(el('span', 'tr-tag', WORDS.limited), el('h3', '', chosen.five.name), stars(5), el('p', '', chosen.five.about),
      four, ui.five, ui.four, ui.next, opens, button('tr-info', '\u24d8 ' + WORDS.info, showInfo));
    ui.banner.replaceChildren(star, side);
    drawRoom();
  }
  function openButton(n, text) {
    var b = button('tr-gold', text + ' \u00b7 ' + n, function () { tryOpen(n); });
    b.append(pic('key.svg', n === 1 ? WORDS.key : WORDS.keys));
    return b;
  }
  function tryOpen(n) {
    var missing = n - VAULT.state().keys;
    if (missing > 0) { say(WORDS.needKeys.replace('{n}', keys(missing))); return false; }
    say('');
    showPrizes(openChests(chosen, n), n);
    return true;
  }

  function drawRoom() {
    if (!room) return;
    var state = VAULT.state(), pity = pityOf(chosen), can = affordable();
    setText(ui.pizzas, fmt(state.pizzas));
    setText(ui.keys, keys(state.keys));
    setText(ui.golden, golden(state.goldenPizzas));
    ui.make.forEach(function (m) { m.btn.setAttribute('aria-disabled', can < m.needs); });
    setText(ui.make[2].btn, WORDS.makeAll + (can ? ' (' + fmt(can) + ')' : ''));
    var press = state.press, each = SET.speeds[press.speed].seconds, faster = SET.speeds[press.speed + 1];
    var left = Math.max(0, each - press.done);
    setText(ui.about, WORDS.machine.replace('{n}', SET.pizzasPerKey.toLocaleString('en-US')).replace('{time}', time(each)));
    ui.machine.classList.toggle('is-busy', press.queue > 0);
    ui.bar.style.transform = 'scaleX(' + (press.queue ? Math.min(1, press.done / each) : 0) + ')';
    setText(ui.queue, press.queue ? WORDS.queue.replace('{n}', keys(press.queue)).replace('{next}', time(left))
      .replace('{all}', time(left + (press.queue - 1) * each)) : WORDS.idle);
    ui.back.hidden = !waiting();
    setText(ui.back, WORDS.takeBack.replace('{n}', fmt(waiting() * SET.pizzasPerKey)));
    ui.speed.hidden = !faster;
    ui.fastest.hidden = !!faster;
    if (faster) {
      setText(ui.speedText, WORDS.faster.replace('{time}', time(faster.seconds)) + ' \u00b7 ' + fmt(faster.golden));
      ui.speed.setAttribute('aria-disabled', state.goldenPizzas < faster.golden);
    }
    ui.open.forEach(function (o) { o.btn.setAttribute('aria-disabled', state.keys < o.needs); });
    setText(ui.five, WORDS.fiveIn.replace('{n}', chests(Math.max(1, SET.fiveStarBy - pity.five))));
    setText(ui.four, WORDS.fourIn.replace('{n}', chests(Math.max(1, SET.fourStarBy - pity.four))));
    setText(ui.next, (pity.sureFive ? WORDS.sure : WORDS.even).replace('{name}', chosen.five.name).replace('{chance}', SET.limitedChance));
    var found = 0;
    VAULT.people.forEach(function (who) {
      var c = ui.crew[who.id], level = state.people[who.id] || 0;
      if (level) found++;
      c.card.classList.toggle('is-missing', !level);
      setText(c.level, level ? WORDS.level.replace('{n}', level) : WORDS.notYet);
      setText(c.ability, level ? abilityText(who) : '');
      c.tag.hidden = state.team.indexOf(who.id) < 0;
    });
    setText(ui.found, WORDS.crewCount.replace('{n}', found).replace('{all}', VAULT.people.length));
  }

  /* ---------------- opening: the chest shakes, then everything in it ---------------- */
  var GLOW = { 5: '#ffd23f', 4: '#b07bff', 3: '#7fb4ff' };
  function showPrizes(got, count) {
    var best = got.reduce(function (top, p) { return Math.max(top, p.who ? p.who.stars : 3); }, 3);
    var box = popUp('tr-box', WORDS.results), inside = el('div'), timer;
    var shake = button('tr-shake', '', reveal);
    shake.style.setProperty('--glow', GLOW[best]);
    var lid = pic('chest-' + chosen.id + '.svg');
    shake.append(lid, el('span', '', WORDS.skip));
    inside.append(shake);
    box.append(inside);
    box.addEventListener('close', function () { clearTimeout(timer); });
    box.showModal();
    timer = setTimeout(function () {
      lid.src = 'assets/pizza/chest-' + chosen.id + '-open.svg';
      timer = setTimeout(reveal, 350);
    }, 1200);

    function reveal() {
      clearTimeout(timer);
      if (!shake.isConnected) return;
      if (sound) sound.reward(best);
      var grid = el('div', 'tr-prizes' + (got.length === 1 ? ' is-one' : '')), foot = el('div', 'tr-foot');
      got.forEach(function (prize, i) {
        var who = prize.who, card = el('div', 'tr-card is-' + (who ? who.stars : 3));
        card.style.setProperty('--i', i);
        if (who) {
          card.append(portrait(who, who.stars === 5), stars(who.stars), el('b', '', who.name),
            el('span', '', prize.extra ? WORDS.maxed.replace('{max}', SET.maxCopies).replace('{n}', golden(prize.extra)) :
              prize.level === 1 ? WORDS.isNew : WORDS.levelUp.replace('{n}', prize.level)));
        } else card.append(pic('golden.svg'), el('b', '', golden(prize.golden)));
        grid.append(card);
      });
      var done = button('tr-gold', WORDS.done, function () { box.close(); });
      foot.append(done);
      if (VAULT.state().keys >= count) {
        foot.append(button('tr-gold', WORDS.again.replace('{n}', count), function () { box.close(); tryOpen(count); }));
      }
      inside.replaceChildren(el('h2', '', WORDS.results), grid, foot);
      done.focus({ preventScroll: true });
    }
  }

  /* ---------------- who's in which chest, and the odds ---------------- */
  function showInfo() {
    var box = popUp('tr-box', WORDS.info), inside = el('div'), rules = el('ul'), foot = el('div', 'tr-foot');
    function group(title, people) {
      var grid = el('div', 'tr-crew');
      people.forEach(function (who) {
        var card = el('div', 'tr-card is-' + who.stars);
        card.append(portrait(who), stars(who.stars), el('b', '', who.name), el('span', 'tr-quiet', who.about));
        grid.append(card);
      });
      inside.append(el('h3', '', title), grid);
    }
    [
      '5 star character: ' + SET.fiveStar + '% per chest. From chest ' + SET.risesFrom + ' without one, the chance goes up by ' + SET.risesBy + '% each time, and chest ' + SET.fiveStarBy + ' is guaranteed.',
      '4 star character: ' + SET.fourStar + '% per chest. At least one 4 star or better every ' + SET.fourStarBy + ' chests.',
      'A 5 star has a ' + SET.limitedChance + '% chance to be the chest\'s limited 5 star. If it isn\'t, your next 5 star is guaranteed to be limited.',
      '4 stars work the same way with the chest\'s ' + chosen.four.length + ' limited 4 stars.',
      SET.sharedPity ? 'All chests share these counts and guarantees, so switching chests loses nothing.' : 'Each chest keeps its own counts and guarantees.',
      'Any other chest has ' + SET.goldenFrom + ' to ' + SET.goldenTo + ' golden pizzas.',
      'Every copy of a character is a level, up to level ' + SET.maxCopies + '. Copies after that turn into ' + golden(SET.extraCopyGolden) + '.',
      'You pick a team of ' + SET.teamSize + '. Each of them bakes an extra ' + SET.bakes[5] + '% of your helpers\' speed per level for a 5 star, or ' + SET.bakes[4] + '% for a 4 star.'
    ].forEach(function (text) { rules.append(el('li', '', text)); });
    inside.append(el('h2', '', WORDS.info), rules);
    // the chest you're looking at comes first
    [chosen].concat(SET.chests.filter(function (c) { return c !== chosen; })).forEach(function (chest) {
      group(WORDS.onlyIn.replace('{chest}', chest.name), [chest.five].concat(chest.four));
    });
    group(WORDS.standardFive, SET.standard.five);
    group(WORDS.standardFour, SET.standard.four);
    foot.append(button('tr-gold', WORDS.done, function () { box.close(); }));
    inside.append(foot);
    box.append(inside);
    box.showModal();
    box.scrollTop = 0;
  }

  /* ---------------- choosing the team ---------------- */
  document.addEventListener('pizza-team', pickTeam);
  function pickTeam() {
    var from = document.activeElement;
    var box = popUp('tr-box', WORDS.pickTeam), inside = el('div'), foot = el('div', 'tr-foot');
    var spots = el('div', 'tr-team'), note = el('p', 'tr-say'), list = el('div', 'tr-crew');
    note.setAttribute('role', 'status');
    var owned = VAULT.people.filter(function (who) { return VAULT.state().people[who.id]; });
    owned.sort(function (a, b) { return VAULT.ability(b) - VAULT.ability(a) || b.stars - a.stars; });

    function toggle(who) {
      var team = VAULT.state().team, at = team.indexOf(who.id);
      note.textContent = '';
      if (at >= 0) team.splice(at, 1);
      else if (team.length < SET.teamSize) team.push(who.id);
      else { note.textContent = WORDS.teamFull; return; }
      VAULT.changed();
      var wasSpot = spots.contains(document.activeElement);      // about to be redrawn
      show();
      if (wasSpot) cards.find(function (c) { return c.who === who; }).btn.focus({ preventScroll: true });
    }
    function card(who) {
      var b = button('tr-card is-' + who.stars, '', function () { toggle(who); });
      b.append(portrait(who), stars(who.stars), el('b', '', who.name),
        el('span', '', WORDS.level.replace('{n}', VAULT.state().people[who.id])), el('span', 'tr-quiet', abilityText(who)));
      return b;
    }
    var cards = owned.map(function (who) {
      var b = card(who), tag = el('span', 'tr-on', WORDS.onTeam);
      b.append(tag);
      list.append(b);
      return { who: who, btn: b, tag: tag };
    });
    function show() {
      var team = VAULT.team(), kids = team.map(card);
      while (kids.length < SET.teamSize) {
        var empty = el('div', 'tr-card is-spot');
        empty.append(el('i', '', '+'), el('span', 'tr-quiet', WORDS.emptySpot));
        kids.push(empty);
      }
      spots.replaceChildren.apply(spots, kids);
      cards.forEach(function (c) {
        var on = team.indexOf(c.who) >= 0;
        c.btn.setAttribute('aria-pressed', on);
        c.tag.hidden = !on;
      });
    }
    show();
    foot.append(button('tr-gold', WORDS.done, function () { box.close(); }));
    inside.append(el('h2', '', WORDS.pickTeam), el('p', 'tr-quiet', WORDS.teamNote), spots, note,
      el('h3', '', WORDS.crew), owned.length ? list : el('p', 'tr-quiet', WORDS.nobody), foot);
    box.append(inside);
    box.addEventListener('close', function () {
      // the spots by the pizza are redrawn when the team changes, so go back to the new ones
      var back = from && from !== document.body && from.isConnected ? from : document.querySelector(room ? '.tr-crew-head button' : '.ck-dancers button');
      if (back) back.focus({ preventScroll: true });
    });
    box.showModal();
    box.scrollTop = 0;
  }

  document.addEventListener('pizza-drawn', function () { drawButton(); drawRoom(); });
  drawButton();
})();
