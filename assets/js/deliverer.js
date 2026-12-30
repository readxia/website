/* rojo — The Deliverer in pizza clicker (pizza-clicker.html)
   Its own tab: pick a mascot, pack a bag, then explore a big map and fight whoever ordered the pizza.
   Names and numbers are in deliverer-settings.js, the map is deliverer-map.js, the rules are in
   deliverer-rules.js. clicker.js keeps the save. A delivery is saved too, so closing the page only pauses it.
*/
(function () {
  'use strict';

  var SET = window.PIZZA_SETTINGS && window.PIZZA_SETTINGS.deliverer;
  var RULES = window.PIZZA_DELIVERY, VAULT = window.PIZZA_VAULT;
  if (!SET || !RULES || !VAULT) return;
  var WORDS = SET.words, ITEMS = RULES.items, SIZE = RULES.SIZE;
  var fmt = window.PIZZA_GAME.fmt, sound = window.PIZZA_SOUND;
  var STATS = ['accuracy', 'health', 'dexterity', 'luck'];

  // the save is replaced now and then, so always ask for it
  function D() { return VAULT.state().deliverer; }
  // with the permanent upgrades counted in
  function person(id) { return RULES.boosted(D(), VAULT.people.find(function (p) { return p.id === id; })); }
  function mine() { return VAULT.people.filter(function (p) { return VAULT.state().people[p.id]; }); }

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
  function pic(name, className) {
    var i = el('img', className);
    i.src = 'assets/pizza/' + name + '.svg';
    i.alt = '';
    i.draggable = false;
    return i;
  }
  function art(id) { return pic('deliverer/' + id); }
  function setText(e, text) { if (e.textContent !== String(text)) e.textContent = text; }
  function fill(text, values) {
    return Object.keys(values).reduce(function (t, k) { return t.split('{' + k + '}').join(values[k]); }, text);
  }
  // what an item does, in a few words
  function does(item) {
    var out = [];
    if (item.damage) return fill(WORDS.swing, { n: item.damage });
    if (item.gas) out.push('+' + item.gas + ' gas');
    if (item.pizzas) out.push('+' + item.pizzas + ' pizzas');
    if (item.health) out.push('+' + item.health + ' health');
    if (item.eats) out.push('eat ' + item.eats + ' pizzas at once');
    if (item.flare) out.push(WORDS.flare);
    if (item.perk) out.push(fill(WORDS.perk, { n: item.adds, stat: WORDS.statNames[item.stat] }));
    if (!out.length) out.push('worth ' + RULES.sells(item) + ' golden pizzas');
    return out.join(', ');
  }
  function itemCard(item, count, onClick) {
    var b = button('dl-item', '', onClick), text = el('span');
    text.append(el('b', '', item.name + (count > 1 ? ' \u00d7' + count : '')), el('span', 'dl-does', does(item)), el('small', '', 'weight ' + item.weight));
    b.title = item.joke;
    b.classList.toggle('is-alien', !!item.alien);
    b.classList.toggle('is-perk', !!item.perk);
    b.append(art(item.id), text);
    return b;
  }

  /* ---------------- the tab ---------------- */
  var place = document.querySelector('.dl'), ui = null, drawn = '', message = '';
  var shelfOpen = 0, view = 'pack';        // what's open in the machine, and which half shows on a phone

  function capacity() { return SET.backpacks[D().pack].carries; }
  // what was packed last time, as far as it's still there
  function tidy() {
    var d = D(), who = mine();
    if (!who.some(function (p) { return p.id === d.mascot; })) d.mascot = who.length ? who[0].id : '';
    if (d.run) return;            // it's all out there, so remember it for when they're back
    Object.keys(d.kit).forEach(function (id) {
      d.kit[id] = Math.min(d.kit[id], d.items[id] || 0);
      if (ITEMS[id].damage) d.kit[id] = Math.min(1, d.kit[id]);
      if (!d.kit[id]) delete d.kit[id];
    });
    while (RULES.weight(d.kit) > capacity()) RULES.add(d.kit, Object.keys(d.kit)[0], -1);
  }
  function say(text) { message = text; if (ui) setText(ui.say, text); }

  function drawTab() {
    if (T) return;                  // covered by a delivery
    if (VAULT.tab() !== 'deliverer') { ui = null; drawn = ''; if (place.firstChild) place.replaceChildren(); return; }
    var d = D();
    tidy();
    // only made again when something on it changes, so a button never vanishes mid-click
    var sign = JSON.stringify([d.items, d.gear, d.perks, d.bought, d.pack, d.places, d.black, d.mascot, d.kit, d.run && [d.run.x, d.run.y], d.map, d.paths, VAULT.state().people]);
    if (sign !== drawn || !ui) { drawn = sign; build(); }
    if (d.refund) {                 // see tradeGear and payBack in deliverer-rules.js
      VAULT.state().goldenPizzas += d.refund;
      say(fill(WORDS.traded, { n: fmt(d.refund) }));
      d.refund = 0;
      setTimeout(VAULT.changed);
    }
    var golden = VAULT.state().goldenPizzas;
    setText(ui.golden, fmt(golden) + ' golden pizzas');
    ui.buys.forEach(function (b) { b.btn.setAttribute('aria-disabled', golden < b.cost); });
    ui.shelves.forEach(function (s) { s.btn.classList.toggle('has-new', golden >= s.cost); });
  }

  function build() {
    var d = D(), who = person(d.mascot), kit = d.kit, load = RULES.weight(kit);
    var focused = place.contains(document.activeElement) && document.activeElement.dataset.k;
    var scrolled = {};
    place.querySelectorAll('[data-scroll]').forEach(function (e) { scrolled[e.dataset.scroll] = e.scrollTop; });
    ui = { buys: [], shelves: [] };
    // always on screen: the money. The button that starts it all goes under the bag and the inventory
    var page = el('div', 'tr-in dl-page'), top = el('header', 'tr-top'), money = el('div', 'tr-money'), purse = el('span');
    page.dataset.view = view;
    ui.golden = el('span');
    purse.append(pic('golden'), ui.golden);
    money.append(purse);
    var go = button('tr-gold dl-go', d.run ? WORDS.resume : WORDS.deliver, deliver);
    go.dataset.k = 'go';
    go.setAttribute('aria-disabled', !who && !d.run);
    var views = el('div', 'dl-views');
    [['pack', WORDS.viewPack], ['shop', WORDS.viewShop]].forEach(function (v) {
      var b = button('', v[1], function () { view = v[0]; again(); });
      b.dataset.k = 'view-' + v[0];
      b.setAttribute('aria-pressed', view === v[0]);
      views.append(b);
    });
    ui.say = el('p', 'tr-say', message);
    ui.say.setAttribute('role', 'status');
    top.append(el('h2', '', WORDS.title), ui.say, money, views);

    // the left half: who goes, and what comes along
    var left = el('div', 'dl-left');
    if (d.run) {
      var on = person(d.run.who), away = RULES.steps(d.run, RULES.home), out = el('div', 'dl-panel dl-out');
      out.append(pic('mascots/' + on.id), el('p', '', fill(WORDS.out, { who: on.name, n: away + (away === 1 ? ' step' : ' steps') })));
      left.append(out);
    } else {
      var crew = el('div', 'dl-panel'), row = el('div', 'dl-crew');
      mine().forEach(function (p) {
        var b = button('dl-who', '', function () { D().mascot = p.id; VAULT.changed(); });
        b.dataset.k = 'who-' + p.id;
        b.title = p.name;
        b.setAttribute('aria-label', p.name);
        b.setAttribute('aria-pressed', !!who && p.id === who.id);
        b.append(pic('mascots/' + p.id));
        row.append(b);
      });
      crew.append(el('h3', '', who ? WORDS.who + ' ' + who.name : WORDS.who), row);
      var perks = perkRow(d);
      if (perks.firstChild) crew.append(perks);
      if (who) crew.append(statBars(who)); else crew.append(el('p', 'tr-quiet', WORDS.whoNone));

      var bag = el('div', 'dl-panel dl-bag'), home = el('div', 'dl-panel'), inBag = el('div', 'dl-rows'), atHome = el('div', 'dl-rows');
      inBag.dataset.scroll = 'bag';
      atHome.dataset.scroll = 'home';
      SET.items.forEach(function (item) {
        var n = (d.items[item.id] || 0) - (kit[item.id] || 0), sells = RULES.sells(item);
        if (kit[item.id]) inBag.append(slim(item, kit[item.id], 'kit-', function () { RULES.add(D().kit, item.id, -1); say(''); VAULT.changed(); }));
        if (n < 1) return;
        var line = el('div', 'dl-row');
        line.append(slim(item, n, 'inv-', function () { if (item.perk) usePerk(item); else packItem(item); }));
        if (item.perk) {
          var use = button('dl-small dl-use', WORDS.perkUse, function () { usePerk(item); });
          use.dataset.k = 'use-' + item.id;
          use.setAttribute('aria-label', 'Use one ' + item.name);
          line.append(use);
        }
        if (sells) {
          var sell = button('dl-small', 'sell \u00b7 ' + sells, function () { sellItem(item); });
          sell.dataset.k = 'sell-' + item.id;
          sell.setAttribute('aria-label', 'Sell one ' + item.name + ' for ' + sells + ' golden pizzas');
          line.append(sell);
        }
        atHome.append(line);
      });
      if (!atHome.firstChild) atHome.append(el('p', 'tr-quiet', WORDS.empty));
      if (!inBag.firstChild) inBag.append(el('p', 'tr-quiet', WORDS.bagEmpty));
      bag.append(el('h3', '', SET.backpacks[d.pack].name + ' \u00b7 ' + load + ' / ' + capacity()), meter(load / capacity(), 'dl-load'), inBag);
      if (who) {
        // what they set off with. The same pictures as on the map
        var supplies = el('div', 'dl-supplies');
        [['gas-bucket', RULES.maxGas(d), 'gas'], ['pizza-bag', RULES.maxPizzas(d), 'pizzas'], ['first-aid', RULES.maxHealth(who, kit), 'health']].forEach(function (s) {
          var box = el('div', 'is-' + s[2]), text = el('span');
          text.append(el('b', '', fmt(s[1])), ' ', el('small', '', s[2]));
          box.append(art(s[0]), text);
          supplies.append(box);
        });
        bag.append(supplies,
          el('p', 'tr-quiet', 'Attack with: ' + RULES.weapons(kit).map(function (w) { return w.name.toLowerCase(); }).join(', ')));
      }
      home.append(el('h3', '', WORDS.inventory), atHome, el('p', 'tr-quiet', WORDS.packAbout));
      var pack = el('div', 'dl-pack');
      pack.append(bag, home);
      left.append(crew, pack);
    }
    left.append(go);

    // the right half: the machine, one shelf at a time
    var shop = el('div', 'dl-panel dl-shop'), shelves = el('div', 'dl-shelves'), wares = el('div', 'dl-rows');
    wares.dataset.scroll = 'shelf-' + shelfOpen;
    SET.shelves.forEach(function (shelf, i) {
      var list = onShelf(d, shelf), newest = list[0], b = button('dl-shelf', '', function () { shelfOpen = i; again(); });
      b.dataset.k = 'shelf-' + i;
      b.setAttribute('aria-pressed', i === shelfOpen);
      b.append(art(newest.id), el('span', '', shelf.name));
      shelves.append(b);
      // a dot when there's enough for something they never had
      if (newest.buy && !(newest.item && d.bought[newest.id])) ui.shelves.push({ btn: b, cost: newest.cost });
      if (i === shelfOpen) list.forEach(function (w) { wares.append(ware(w)); });
    });
    shop.append(el('h3', '', WORDS.shop), shelves, el('p', 'tr-quiet', SET.shelves[shelfOpen].about), wares);
    if (wares.children.length === 1 && !SET.shelves[shelfOpen].kept) wares.append(el('p', 'tr-quiet', WORDS.shopAbout));

    // how far they've come
    var map = el('canvas', 'dl-map'), seen = RULES.readMap(d.map), black = el('div', 'dl-black'), about = el('div');
    drawSmall(map, seen, d.places, RULES.home, RULES.readMap(d.paths));
    map.setAttribute('role', 'img');
    map.setAttribute('aria-label', 'The map so far');
    var count = 0;
    seen.forEach(function (s) { count += s; });
    var safe = Object.keys(d.places).filter(function (k) { return RULES.isSafe(d, RULES.places[k]); }).length;
    // a secret until the first one is home, and even then only the ones they have
    SET.dungeons.forEach(function (dungeon) {
      if (!d.black[dungeon.letter]) return;
      var slot = el('span', 'is-found');
      slot.append(art('black-matter'), el('small', '', WORDS.black));
      slot.title = WORDS.blackAbout;
      black.append(slot);
    });
    about.append(el('h3', '', WORDS.world), el('p', 'tr-quiet', fill(WORDS.progress, { map: +(count / seen.length * 100).toFixed(1), safe: safe === 1 ? '1 safe haven' : safe + ' safe havens' })));
    if (black.firstChild) about.append(black);
    var world = el('section', 'dl-panel dl-world'), right = el('div', 'dl-right'), desk = el('div', 'dl-desk');
    world.append(map, about);
    right.append(shop, world);
    desk.append(left, right);
    page.append(top, desk);
    place.replaceChildren(page);
    place.querySelectorAll('[data-scroll]').forEach(function (e) { e.scrollTop = scrolled[e.dataset.scroll] || 0; });
    if (focused) {
      var same = place.querySelector('[data-k="' + focused + '"]');
      if (same) same.focus({ preventScroll: true });
    }
  }
  function again() { drawn = ''; drawTab(); }

  // what a shelf of the machine shows, the newest first: { id, name, does, cost, buy, item }
  function onShelf(d, shelf) {
    if (shelf.kept) {
      // bought once: only what's next, or the best one when there's nothing left
      var all = shelf.backpacks ? SET.backpacks.slice(1) : RULES.gear[shelf.what], level = shelf.backpacks ? d.pack : d.gear[shelf.what];
      var next = all[level], show = next || all[level - 1];
      return [{
        id: shelf.backpacks ? 'backpack' : show.id, name: show.name, joke: show.joke, cost: show.cost,
        does: (shelf.backpacks ? 'carries ' + show.carries : does(show)) + (next ? '' : '. ' + WORDS.allBought),
        buy: next && function () { if (shelf.backpacks) D().pack++; else D().gear[shelf.what]++; }
      }];
    }
    var out = [];
    RULES.wares(shelf).every(function (item) {
      out.unshift({
        id: item.id, name: item.name, joke: item.joke, cost: item.cost, does: does(item), item: item,
        buy: function () { RULES.add(D().items, item.id, 1); D().bought[item.id] = 1; }
      });
      return d.bought[item.id];             // the next one is a secret until then
    });
    return out;
  }
  function ware(w) {
    var row = el('div', 'dl-ware'), text = el('span'), have = w.item && D().items[w.id];
    if (w.joke) row.title = w.joke;
    text.append(el('b', '', w.name), el('span', 'dl-does', w.does));
    if (w.item) text.append(el('small', '', 'weight ' + w.item.weight + (have ? ' \u00b7 you have ' + have : '')));
    row.append(art(w.id), text, w.buy ? buyButton(w.id, w.cost, w.buy) : el('b', 'dl-have', 'Yours'));
    return row;
  }
  // an item in one short row, to pack or unpack
  function slim(item, count, key, onClick) {
    var b = button('dl-item', '', onClick), text = el('span');
    text.append(el('b', '', item.name + (count > 1 ? ' \u00d7' + count : '')), el('span', 'dl-does', does(item)));
    b.title = item.joke;
    b.classList.toggle('is-alien', !!item.alien);
    b.classList.toggle('is-perk', !!item.perk);
    b.dataset.k = key + item.id;
    b.append(art(item.id), text);
    if (!item.perk) b.append(el('small', '', 'weight ' + item.weight));
    return b;
  }
  // the permanent upgrades, once any were used
  function perkWords(text, p, have) { return fill(text, { name: p.name, have: have, all: p.most, n: have * p.adds, stat: WORDS.statNames[p.stat] }); }
  function usePerk(p) {
    if (!RULES.usePerk(D(), p)) return say(perkWords(WORDS.perkFull, p, p.most));
    say(perkWords(WORDS.perkUsed, p, D().perks[p.id]));
    if (sound) sound.reward(false);
    VAULT.changed();
  }
  function perkRow(d) {
    var row = el('div', 'dl-perks');
    RULES.perks.forEach(function (p) {
      var have = d.perks[p.id], chip = el('span');
      if (!have) return;
      chip.title = perkWords(WORDS.perkTitle, p, have);
      chip.append(art(p.id), el('b', '', have + ' / ' + p.most));
      row.append(chip);
    });
    return row;
  }
  function statBars(p) {
    var box = el('span', 'dl-stats'), healthiest = Math.max.apply(null, VAULT.people.map(function (o) { return o.stats.health; }));
    STATS.forEach(function (s) {
      var row = el('span');
      row.title = WORDS.stats[s];
      row.append(el('small', '', WORDS.statNames[s]), meter(p.stats[s] / (s === 'health' ? healthiest : 100)), el('b', '', RULES.stat(p, s)));
      box.append(row);
    });
    return box;
  }
  function meter(share, className) {
    var bar = el('span', 'dl-meter ' + (className || '')), inner = el('i');
    inner.style.transform = 'scaleX(' + Math.max(0, Math.min(1, share)) + ')';
    bar.append(inner);
    return bar;
  }
  function buyButton(id, cost, give) {
    var b = button('tr-gold', fmt(cost), function () {
      var state = VAULT.state();
      if (state.goldenPizzas < cost) return say(WORDS.cantAfford);
      state.goldenPizzas -= cost;
      give();
      say('');
      if (sound) sound.crunch();
      VAULT.changed();
    });
    b.dataset.k = 'buy-' + id;
    b.append(pic('golden'));
    ui.buys.push({ btn: b, cost: cost });
    return b;
  }
  function packItem(item) {
    var kit = D().kit;
    if (item.damage && kit[item.id]) return say(WORDS.onePerTrip);
    if (RULES.weight(kit) + item.weight > capacity()) return say(WORDS.tooHeavy);
    RULES.add(kit, item.id, 1);
    say('');
    VAULT.changed();
  }
  function sellItem(item) {
    var d = D();
    if ((d.items[item.id] || 0) - (d.kit[item.id] || 0) < 1) return;
    RULES.add(d.items, item.id, -1);
    VAULT.state().goldenPizzas += RULES.sells(item);
    VAULT.changed();
  }
  function deliver() {
    var d = D(), who = person(d.mascot);
    if (!d.run) {
      if (!who) return say(WORDS.whoNone);
      RULES.embark(d, who, d.kit);
      VAULT.changed();
    }
    say('');
    openTrip();
  }

  /* ---------------- the map, small: one dot per square ---------------- */
  var GROUND = { '#': '#6d655c', t: '#24482c', f: '#4a7340', '.': '#35603a' };
  function drawSmall(canvas, seen, places, at, paths) {
    canvas.width = canvas.height = SIZE;
    var g = canvas.getContext('2d');
    g.fillStyle = '#0d0b12';
    g.fillRect(0, 0, SIZE, SIZE);
    for (var i = 0; i < seen.length; i++) {
      if (!seen[i]) continue;
      var letter = RULES.tile(i % SIZE, Math.floor(i / SIZE));
      g.fillStyle = paths[i] ? '#a9d8a0' : GROUND[letter] || GROUND['#'];
      g.fillRect(i % SIZE, Math.floor(i / SIZE), 1, 1);
    }
    Object.keys(RULES.places).forEach(function (k) {
      var p = RULES.places[k];
      if (!seen[p.y * SIZE + p.x]) return;
      g.fillStyle = RULES.isSafe({ places: places }, p) ? '#5ff58a' : p.dungeon ? '#c46bff' : '#ff6a4d';
      g.fillRect(p.x - 0.5, p.y - 0.5, 2, 2);
    });
    g.fillStyle = '#ffd23f';
    g.fillRect(RULES.home.x - 1, RULES.home.y - 1, 3, 3);
    if (at !== RULES.home) {
      g.fillStyle = '#fff';
      g.fillRect(at.x - 1, at.y - 1, 3, 3);
    }
  }

  /* ---------------- a delivery: covers the whole window ---------------- */
  var T = null;             // everything on screen during one
  var MOVES = {
    ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
    w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0]
  };
  var pictures = {};
  function picture(id) {
    if (!pictures[id]) { pictures[id] = new Image(); pictures[id].src = 'assets/pizza/deliverer/' + id + '.svg'; }
    return pictures[id];
  }

  function openTrip() {
    if (T) return;
    var run = D().run, box = el('dialog', 'dl-trip');
    box.setAttribute('aria-label', WORDS.title);
    T = {
      box: box, canvas: el('canvas', 'dl-field'), seen: RULES.readMap(run.map), paths: RULES.readMap(run.paths), cam: { x: run.x, y: run.y },
      held: [], wait: 0, last: performance.now(), scene: null, over: false
    };
    T.hero = pic('mascots/' + run.who, 'dl-hero');
    var hud = el('div', 'dl-hud');
    T.gauges = {};
    [['gas', 'gas-bucket'], ['pizzas', 'pizza-bag'], ['health', 'first-aid'], ['golden', '']].forEach(function (g) {
      var s = el('span', 'dl-gauge'), text = el('b');
      s.title = g[0];
      s.append(g[1] ? art(g[1]) : pic('golden'), text);
      hud.append(s);
      T.gauges[g[0]] = text;
    });
    T.small = el('canvas', 'dl-mini');
    T.small.title = 'Click for a bigger map';
    T.small.addEventListener('click', function () { T.small.classList.toggle('is-big'); });
    T.note = el('p', 'dl-note');
    T.note.setAttribute('role', 'status');
    var tools = el('div', 'dl-tools');
    T.eat = button('', 'Eat a pizza (E)', eatOutside);
    tools.append(T.eat, button('', 'Bag (B)', openBag), button('', 'Pause', closeTrip));
    var pad = el('div', 'dl-pad');
    [['ArrowUp', '\u25b2', 'up'], ['ArrowLeft', '\u25c0', 'left'], ['ArrowRight', '\u25b6', 'right'], ['ArrowDown', '\u25bc', 'down']].forEach(function (a) {
      var b = button('is-' + a[2], a[1], function (e) { if (e.detail === 0) step(MOVES[a[0]]); });
      b.setAttribute('aria-label', a[2]);
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); hold(a[0]); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (n) { b.addEventListener(n, function () { letGo(a[0]); }); });
      pad.append(b);
    });
    box.append(T.canvas, T.hero, hud, T.small, T.note, tools, pad);
    box.addEventListener('keydown', onKey);
    box.addEventListener('keyup', function (e) { letGo(e.key.length === 1 ? e.key.toLowerCase() : e.key); });
    // however it closes, the delivery itself is saved
    box.addEventListener('close', function () { if (T && T.box === box) closeTrip(); });     // this can come late, after the next one started
    document.body.append(box);
    document.documentElement.classList.add('aim-open');
    box.tabIndex = -1;
    box.showModal();
    box.focus();
    window.addEventListener('blur', letGoAll);
    if (sound) sound.music('mini');
    refresh();
    T.frame = requestAnimationFrame(frame);
    if (run.at || run.wild) enterPlace();
  }
  function closeTrip() {
    if (!T) return;
    var t = T;
    T = null;
    cancelAnimationFrame(t.frame);
    clearTimeout(t.timer);
    window.removeEventListener('blur', letGoAll);
    document.documentElement.classList.remove('aim-open');
    if (t.box.open) t.box.close();
    t.box.remove();
    if (sound) { sound.dread(false); sound.music('main'); }
    VAULT.changed();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  function letGoAll() { if (T) { T.held = []; T.tapped = null; } }
  function letGo(key) { if (T) T.held = T.held.filter(function (k) { return k !== key; }); }
  function hold(key) {
    if (!T || T.held.indexOf(key) >= 0) return;
    T.held.push(key);
    if (T.wait <= 0) step(MOVES[key]); else T.tapped = key;       // a quick tap still counts
  }
  function onKey(e) {
    var key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (key === 'Escape') {
      e.preventDefault();             // or it closes the whole delivery
      if (T.scene && T.scene.closes) closeScene();
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (T.scene) {
      if (T.scene.keys && T.scene.keys[key] && !e.repeat) { e.preventDefault(); T.scene.keys[key](); }
      return;
    }
    if (MOVES[key]) { e.preventDefault(); if (!e.repeat) hold(key); }
    else if (key === 'e' && !e.repeat) eatOutside();
    else if (key === 'b' && !e.repeat) openBag();
  }
  function note(text) {
    if (!T) return;
    setText(T.note, text);
    T.noted = !!text;
  }

  function step(by) {
    var run = D().run;
    if (!T || T.scene || T.over || !run) return;
    var x = run.x + by[0], y = run.y + by[1];
    if (!RULES.tile(x, y)) return;
    T.wait = SET.stepEvery;
    run.x = x;
    run.y = y;
    run.steps++;
    run.quiet++;
    run.gas = Math.max(0, run.gas - 1);
    run.pizzas = Math.max(0, run.pizzas - 1);
    run.map = RULES.writeMap(RULES.look(T.seen, x, y));
    if (by[0]) T.hero.classList.toggle('is-left', by[0] < 0);
    note('');
    var place = RULES.places[RULES.key(x, y)];
    if (x === RULES.home.x && y === RULES.home.y) return comeHome();
    if (place && RULES.isSafe(run, place)) {
      if (!run.used[place.key]) run.at = place.key;           // asks first, because it only works once
      else if (!run.gas || !run.pizzas) return die(run.gas ? WORDS.starvedPizza : WORDS.starvedGas);
      else note(WORDS.havenUsed);
    } else if (place) {
      run.at = place.key;
      run.found = [];
    } else if (!run.gas) return die(WORDS.starvedGas);
    else if (!run.pizzas) return die(WORDS.starvedPizza);
    else if (RULES.meets(run, T.paths, Math.random)) {
      run.wild = { who: Math.floor(Math.random() * SET.wild.enemies.length), won: 0 };
      run.quiet = 0;
      run.found = [];
      if (sound) sound.crunch();
    }
    VAULT.changed();
    refresh();
    if (run.at || run.wild) enterPlace();
  }
  // how far the nearest place to rest is, that they know about and didn't use yet
  function toSafety(run) {
    return Object.keys(run.places).reduce(function (least, k) {
      var p = RULES.places[k];
      return RULES.isSafe(run, p) && !run.used[k] ? Math.min(least, RULES.steps(run, p)) : least;
    }, RULES.steps(run, RULES.home));
  }
  function refresh() {
    var run = D().run;
    if (!T || !run) return;
    var who = person(run.who), left = Math.min(run.gas, run.pizzas), far = toSafety(run);
    run.hp = Math.min(run.hp, RULES.maxHealth(who, run.bag));
    setText(T.gauges.gas, run.gas + ' / ' + RULES.maxGas(D()));
    setText(T.gauges.pizzas, run.pizzas + ' / ' + RULES.maxPizzas(D()));
    setText(T.gauges.health, run.hp + ' / ' + RULES.maxHealth(who, run.bag));
    setText(T.gauges.golden, fmt(run.golden));
    var worry = left <= far + 1 && far > 0;
    T.gauges.gas.parentNode.classList.toggle('is-low', run.gas <= far + 1 && far > 0);
    T.gauges.pizzas.parentNode.classList.toggle('is-low', run.pizzas <= far + 1 && far > 0);
    if (worry && !T.noted) { setText(T.note, fill(WORDS.lowSteps, { n: far, left: left })); }
    T.note.classList.toggle('is-low', worry && !T.noted);
    T.eat.setAttribute('aria-disabled', run.pizzas < 2 || run.hp >= RULES.maxHealth(who, run.bag));
    drawSmall(T.small, T.seen, run.places, run, T.paths);
  }
  function eatOutside() {
    var run = D().run, most = run && RULES.maxHealth(person(run.who), run.bag);
    if (!run || T.over || T.scene || run.pizzas < 2 || run.hp >= most) return;     // the last one is for walking
    run.pizzas--;
    run.hp = Math.min(most, run.hp + RULES.eatHeals(most));
    if (sound) sound.click();
    VAULT.changed();
    note('');
    refresh();
  }

  function frame(now) {
    if (!T) return;
    T.frame = requestAnimationFrame(frame);
    var ms = Math.min(100, now - T.last), run = D().run;        // a hidden page doesn't count
    T.last = now;
    if (!run && !T.over) return closeTrip();                    // ended in another window
    if (T.over) return;
    if (T.scene) { if (T.scene.tick) T.scene.tick(ms / 1000); return; }
    T.wait -= ms;
    var going = T.held[T.held.length - 1] || T.tapped;
    if (going && T.wait <= 0) {
      T.tapped = null;
      step(MOVES[going]);
      run = D().run;
      if (!T || T.over || !run) return;
    }
    var ease = 1 - Math.exp(-ms / 55);
    T.cam.x += (run.x - T.cam.x) * ease;
    T.cam.y += (run.y - T.cam.y) * ease;
    drawField(run);
  }

  function drawField(run) {
    var c = T.canvas, w = c.clientWidth, h = c.clientHeight, dpr = window.devicePixelRatio || 1;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    var g = c.getContext('2d'), size = Math.max(36, Math.min(64, Math.round(Math.min(w, h) / 11)));
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#0d0b12';
    g.fillRect(0, 0, w, h);
    T.hero.style.height = size * 1.5 + 'px';
    // the mascot stays in the middle and the world moves
    var left = Math.round(w / 2 - (T.cam.x + 0.5) * size), top = Math.round(h / 2 - (T.cam.y + 0.5) * size);
    var x0 = Math.floor(-left / size), y0 = Math.floor(-top / size), here = [];
    for (var y = y0; y <= y0 + h / size + 1; y++) for (var x = x0; x <= x0 + w / size + 1; x++) {
      var letter = RULES.tile(x, y), px = left + x * size, py = top + y * size;
      if (!letter) continue;
      if (!T.seen[y * SIZE + x]) {
        g.fillStyle = (x + y) % 2 ? '#15121c' : '#181521';
        g.fillRect(px, py, size, size);
        continue;
      }
      g.fillStyle = GROUND[letter] || GROUND['#'];
      g.fillRect(px, py, size, size);
      if ((x + y) % 2) { g.fillStyle = 'rgba(255,255,255,0.025)'; g.fillRect(px, py, size, size); }
      var odd = (x * 7 + y * 13) % 5;
      if (letter === 't') {
        g.fillStyle = '#5a3d22';
        g.fillRect(px + size * 0.45, py + size * 0.65, size * 0.1, size * 0.22);
        g.fillStyle = odd % 2 ? '#3c7a45' : '#336b3e';
        g.beginPath();
        g.moveTo(px + size * 0.5, py + size * (0.08 + odd * 0.02));
        g.lineTo(px + size * 0.85, py + size * 0.7);
        g.lineTo(px + size * 0.15, py + size * 0.7);
        g.fill();
      } else if (letter === 'f') {
        for (var n = 0; n < 3; n++) {
          g.fillStyle = ['#ffd23f', '#f4f1ea', '#e98fb0'][(odd + n) % 3];
          g.beginPath();
          g.arc(px + size * (0.2 + (odd * 0.13 + n * 0.31) % 0.65), py + size * (0.25 + (n * 0.27 + odd * 0.09) % 0.6), size * 0.055, 0, 7);
          g.fill();
        }
      }
      if (T.paths[y * SIZE + x]) {        // a safe path: joins up with the ones next to it
        g.fillStyle = 'rgba(190, 240, 178, 0.75)';
        var a = size * 0.36, b = size * 0.28;
        g.fillRect(px + a, py + a, b, b);
        if (T.paths[y * SIZE + x + 1] && x < SIZE - 1) g.fillRect(px + a + b, py + a, size - a - b, b);
        if (T.paths[y * SIZE + x - 1] && x) g.fillRect(px, py + a, a, b);
        if (T.paths[(y + 1) * SIZE + x]) g.fillRect(px + a, py + a + b, b, size - a - b);
        if (T.paths[(y - 1) * SIZE + x]) g.fillRect(px + a, py, b, a);
      }
      if (letter === 'H' || RULES.places[RULES.key(x, y)]) here.push([x, y, px, py]);
    }
    here.forEach(function (p) {
      var spot = RULES.places[RULES.key(p[0], p[1])], safe = !spot || RULES.isSafe(run, spot), used = spot && run.used[spot.key];
      var img = picture(!spot ? 'home' : spot.dungeon ? 'dungeon' : spot.kind.id), big = size * 1.35;
      if (img.complete && img.naturalWidth) g.drawImage(img, p[2] + (size - big) / 2, p[3] + size - big, big, big);
      var label = !spot ? WORDS.home : spot.kind.name;
      g.font = '600 ' + Math.max(11, size * 0.24) + 'px Inter, sans-serif';
      g.textAlign = 'center';
      g.lineWidth = 3;
      g.strokeStyle = '#0d0b12';
      g.fillStyle = used ? '#a9a3b8' : safe ? '#8dffb0' : '#ffb3a6';
      g.strokeText(label, p[2] + size / 2, p[3] + size * 1.25);
      g.fillText(label, p[2] + size / 2, p[3] + size * 1.25);
    });
  }

  /* ---------------- how it ends ---------------- */
  function comeHome() {
    var run = RULES.bank(D()), who = person(run.who);
    VAULT.state().goldenPizzas += run.golden;
    T.over = true;
    VAULT.changed();
    message = fill(WORDS.welcomeHome, { who: who.name });
    var got = run.golden || Object.keys(run.bag).length;
    if (sound) sound.reward(true);
    var scene = openScene('dl-home');
    scene.box.append(art('home'), el('h2', '', fill(got ? WORDS.welcomeHome : WORDS.homeNothing, { who: who.name })),
      el('p', '', run.steps + ' steps \u00b7 ' + fmt(run.golden) + ' golden pizzas brought back'));
    var list = el('div', 'dl-list');
    Object.keys(run.bag).forEach(function (id) { list.append(itemCard(ITEMS[id], run.bag[id], function () {})); });
    scene.box.append(list, focusOn(button('tr-gold', 'Unpack', closeTrip)));
    scene.show();
  }
  function die(why) {
    var run = D().run;
    if (!run || T.over) return;
    D().run = null;               // gone before the animation, so closing the page doesn't save them
    T.over = true;
    VAULT.changed();
    say(fill(WORDS.died, { who: person(run.who).name }) + ' ' + why + ' ' + WORDS.lostAll);
    if (sound) { sound.dread(false); sound.crunch(); }
    var white = el('div', 'dl-white');
    white.append(el('h2', '', fill(WORDS.died, { who: person(run.who).name })), el('p', '', why), el('p', '', WORDS.lostAll));
    T.box.append(white);
    T.timer = setTimeout(closeTrip, 4200);
  }

  /* ---------------- scenes: whatever is on top of the map ---------------- */
  function openScene(className) {
    closeScene();
    letGoAll();
    var back = el('div', 'dl-scene ' + (className || '')), inside = el('div', 'dl-scene-in');
    back.append(inside);
    T.scene = { back: back, box: inside };
    T.scene.show = function () {
      T.box.append(back);
      var first = back.querySelector('[data-first]');
      if (first) first.focus({ preventScroll: true });
    };
    return T.scene;
  }
  function closeScene() {
    if (!T || !T.scene) return;
    T.scene.back.remove();
    T.scene = null;
    T.box.focus();
    refresh();
  }
  function focusOn(b) { b.dataset.first = ''; return b; }

  // what they're carrying, with buttons to drop it. changed runs after anything is.
  // fire: what a flare gun does, where it can be used
  function bagList(run, changed, fire) {
    var box = el('div', 'dl-list'), who = person(run.who);
    Object.keys(run.bag).forEach(function (id) {
      var item = ITEMS[id], row = el('div', 'dl-row'), card = itemCard(item, run.bag[id], function () {});
      row.append(card);
      if (item.flare && fire) row.append(button('tr-gold', WORDS.fire, function () { RULES.add(run.bag, id, -1); fire(); }));
      row.append(button('dl-small', 'drop', function () {
        RULES.add(run.bag, id, -1);
        run.hp = Math.min(run.hp, RULES.maxHealth(who, run.bag));
        changed();
      }));
      box.append(row);
    });
    if (!box.firstChild) box.append(el('p', 'tr-quiet', WORDS.bagEmpty));
    return box;
  }
  function loadText(run) { return 'Your bag \u00b7 ' + RULES.weight(run.bag) + ' / ' + capacity(); }

  function openBag() {
    var run = D().run;
    if (!run || T.scene || T.over) return;
    var scene = openScene(), sure = false;
    scene.closes = true;
    scene.keys = { b: closeScene };
    function draw() {
      var up = button('dl-small', sure ? 'Really give up? Everything is lost' : 'Give up', function () {
        if (sure) { closeScene(); die(fill(WORDS.gaveUp, { who: person(run.who).name })); } else { sure = true; draw(); }
      });
      scene.box.replaceChildren(el('h2', '', loadText(run)), bagList(run, function () { VAULT.changed(); draw(); }, comeHome),
        focusOn(button('tr-gold', 'Close', closeScene)), up);
    }
    draw();
    scene.show();
  }

  /* ---------------- at the door ---------------- */
  // where they are right now: a place, or somewhere in the dark
  function where(run) { return run.wild ? RULES.wildAt(run) : RULES.places[run.at]; }
  function enterPlace() {
    var run = D().run, place = where(run);
    if (run.found.length || run.wild && run.wild.won) return spoils('');       // the page was closed while picking things up
    if (run.wild) return meet();
    var scene = openScene(), won = run.places[place.key] || 0, safe = RULES.isSafe(run, place), house = art(place.kind.id);
    scene.back.style.setProperty('--c', place.kind.color);
    house.className = 'dl-house';
    scene.box.append(house, el('h2', '', place.kind.name), el('p', '', safe ? WORDS.havenDoor : place.kind.story));
    if (safe) {
      scene.box.append(focusOn(button('tr-gold', WORDS.havenRest, function () { leaveHaven(place, true); })));
      if (run.gas && run.pizzas) scene.box.append(button('dl-small', WORDS.havenPass, function () { leaveHaven(place, false); }));
    } else scene.box.append(focusOn(button('tr-gold', won ? WORDS.enterAgain : place.dungeon ? WORDS.enterDungeon : WORDS.enter, meet)));
    scene.show();
  }
  function leaveHaven(place, rested) {
    var run = D().run;
    run.at = null;
    if (rested) {
      RULES.rest(D(), place);
      if (sound) sound.ding(true);
    }
    VAULT.changed();
    closeScene();
    if (rested) note(WORDS.haven);
  }
  // what happened right before the battle
  function meet() {
    var run = D().run, place = where(run), enemy = RULES.enemyAt(place, run.places[place.key] || 0);
    var scene = openScene('dl-meet'), who = pic('deliverer/enemy-' + enemy.id);
    var line = enemy.intro[Math.floor(Math.random() * enemy.intro.length)], shown = 0;
    var story = el('p', 'dl-story', line);
    story.setAttribute('role', 'status');
    scene.back.style.setProperty('--c', place.kind.color);
    scene.box.append(who, story);
    // goes on by itself, from wherever they're standing right now
    function start() { if (T && T.scene === scene) fight(who.getBoundingClientRect()); }
    function skip() { if (shown > 0.6) start(); }          // not with the click that got them here
    scene.back.addEventListener('click', skip);
    scene.keys = { Enter: skip, ' ': skip };
    scene.tick = function (seconds) {
      shown += seconds;
      if (shown > SET.introSeconds + line.length * SET.introPerLetter) start();
    };
    scene.show();
    if (sound) {
      sound.dread(true);
      sound.creepy(/scream|screech|shriek/i.test(line) ? 'screech' : SET.noises[enemy.id], 1);
    }
  }

  /* ---------------- a battle ---------------- */
  // from: where the enemy was standing on the screen before this
  function fight(from) {
    var run = D().run, place = where(run), n = run.places[place.key] || 0, who = person(run.who);
    var enemy = RULES.enemyAt(place, n), hp = enemy.hp, next = enemy.every, done = false, most = RULES.maxHealth(who, run.bag);
    var scene = openScene('dl-fight'), wait = 1, noise = SET.noises[enemy.id];       // wait: seconds until it really starts
    scene.back.style.setProperty('--c', place.kind.color);

    function side(className, name, src) {
      var box = el('div', className), bar = meter(1, 'dl-hp'), text = el('b', '', '\u00a0'), img = pic(src);
      box.append(el('h3', '', name), bar, text, img);
      return { box: box, bar: bar.firstChild, text: text, img: img };
    }
    var you = side('dl-you', who.name, 'mascots/' + who.id), them = side('dl-them', enemy.name, 'deliverer/enemy-' + enemy.id);
    var arena = el('div', 'dl-arena');
    arena.append(you.box, them.box);

    var acts = el('div', 'dl-acts'), moves = [];
    scene.keys = {};
    function move(id, name, every, use, left, about) {
      var key = String(moves.length + 1), m = { wait: 0, every: every, left: left };
      m.go = function () {
        if (done || wait > 0 || m.wait > 0 || (left && !left())) return;
        m.wait = every;
        use();
        draw();
      };
      m.btn = button('dl-act', '', m.go);
      m.shade = el('i');
      m.count = el('em');
      if (id === 'fists') m.btn.append(el('span', 'dl-fist', '\u270a')); else m.btn.append(id === 'pizza' ? pic('../pizza') : art(id));
      var text = el('b', '', name);
      if (about) text.append(el('small', '', about));
      m.btn.append(text, m.count, m.shade);
      if (moves.length < 9) { m.btn.append(el('kbd', '', key)); scene.keys[key] = m.go; }
      moves.push(m);
      acts.append(m.btn);
      return m;
    }
    RULES.weapons(run.bag).forEach(function (w) {
      move(w.id, w.name, w.every, function () {
        lunge(you.img, 1);
        var hit = RULES.strike(who, w, enemy, Math.random);
        if (sound) sound.hit(hit.damage ? 'them' : 'miss', hit.crit);
        if (hit.damage) hurt(hit); else pop(them, WORDS.missed, 'is-miss');
      }, null, fill(WORDS.swing, { n: w.damage }));
    });
    // one for every stomach, each with its own timer
    for (var s = 0; s < RULES.maxEats(D()); s++) {
      move('pizza', WORDS.eat, SET.eatEvery, function () { run.pizzas--; heal(RULES.eatHeals(most)); }, function () { return run.pizzas; });
    }

    function pop(who, text, className) {
      var p = el('span', 'dl-pop ' + className, text);
      p.style.left = 35 + Math.random() * 30 + '%';
      p.addEventListener('animationend', function () { p.remove(); });
      who.box.append(p);
    }
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function lunge(img, way) {
      if (!still) img.animate([{ transform: 'none' }, { transform: 'translateX(' + way * 2.5 + 'rem)' }, { transform: 'none' }], { duration: 220 });
    }
    function heal(n) {
      run.hp = Math.min(most, run.hp + n);
      pop(you, '+' + n, 'is-heal');
      if (sound) sound.click();
    }
    function popHit(who, hit) { pop(who, (hit.crit ? WORDS.critical : '') + '-' + hit.damage, hit.crit ? 'is-hit is-crit' : 'is-hit'); }
    function hurt(hit) {
      hp = Math.max(0, hp - hit.damage);
      popHit(them, hit);
      if (!hp) win();
    }
    function win() {
      done = true;
      if (sound) sound.creepy(noise, 0.8);
      var got = RULES.loot(place, n, who, Math.random);
      if (run.wild) run.wild.won = 1; else run.places[place.key] = n + 1;
      run.golden += got.golden;
      run.found = RULES.finds(D(), place, n, who, Math.random).concat(got.items);
      if (place.dungeon && RULES.isSafe(run, place)) run.black[place.dungeon] = 1;
      if (RULES.isSafe(run, place)) {
        T.seen = RULES.readMap(run.map);
        run.paths = RULES.writeMap(T.paths = RULES.pave(run.places, RULES.readMap(run.paths), T.seen));
        run.map = RULES.writeMap(T.seen);
      }
      VAULT.changed();
      if (!still) them.img.animate([{ opacity: 1 }, { opacity: 0, transform: 'rotate(80deg) translateY(2rem)' }], { duration: 600, fill: 'forwards' });
      T.timer = setTimeout(function () { if (T) spoils(fill(WORDS.beat, { enemy: enemy.name }), got.golden); }, 750);
    }
    function draw() {
      you.bar.style.transform = 'scaleX(' + run.hp / most + ')';
      them.bar.style.transform = 'scaleX(' + hp / enemy.hp + ')';
      setText(you.text, run.hp + ' / ' + most);
      setText(them.text, fmt(hp) + ' / ' + fmt(enemy.hp));
      moves.forEach(function (m) {
        m.shade.style.transform = 'scaleY(' + Math.max(0, m.wait) / m.every + ')';
        if (m.left) setText(m.count, '\u00d7' + m.left());
        var off = String(m.wait > 0 || (!!m.left && !m.left()));
        if (m.btn.getAttribute('aria-disabled') !== off) m.btn.setAttribute('aria-disabled', off);
      });
    }
    scene.tick = function (seconds) {
      if (done) return;
      var now = D().run;
      if (now !== run) {              // the save was read again, like after switching tabs
        if (!now) return;
        run = now;
      }
      if (wait > 0) { wait -= seconds; return; }
      moves.forEach(function (m) { m.wait = Math.max(0, m.wait - seconds); });
      next -= seconds;
      if (next <= 0) {
        next += enemy.every;
        lunge(them.img, -1);
        if (sound && Math.random() < 0.5) sound.creepy(noise, 0.55);
        var hit = RULES.strikeBack(who, enemy, Math.random);
        if (sound) sound.hit(hit.damage ? 'you' : 'miss', hit.crit);
        if (!hit.damage) pop(you, WORDS.dodged, 'is-miss');
        else {
          run.hp = Math.max(0, run.hp - hit.damage);
          popHit(you, hit);
          if (!run.hp) { done = true; draw(); return die(fill(WORDS.beaten, { enemy: enemy.name })); }
        }
      }
      draw();
    };
    scene.box.append(el('p', 'tr-quiet', place.kind.name), arena, acts);
    draw();
    scene.show();
    // steps out of the dark, to their side
    var to = them.img.getBoundingClientRect();
    if (from && to.height && !still) {
      them.img.animate([{
        transform: 'translate(' + (from.left + from.width / 2 - to.left - to.width / 2) + 'px,' + (from.top + from.height / 2 - to.top - to.height / 2) + 'px) scale(' + from.height / to.height + ')',
        filter: 'brightness(0.32) contrast(1.3)'
      }, { transform: 'none', filter: 'brightness(1) contrast(1)' }], { duration: 1000, easing: 'ease-in-out' });
    }
  }

  /* ---------------- after a battle: what to take, and whether to go on ---------------- */
  function spoils(title, golden) {
    var run = D().run, place = where(run), wild = place.wild, safe = RULES.isSafe(run, place), who = person(run.who);
    var scene = openScene(), warn = '';
    scene.back.style.setProperty('--c', place.kind.color);
    if (sound) { sound.dread(false); sound.reward(safe); }
    function draw() {
      run = D().run;
      var box = scene.box, found = el('div', 'dl-list');
      box.replaceChildren(el('h2', '', safe ? fill(WORDS.cleared, { place: place.kind.name }) : title || place.kind.name));
      if (safe && place.dungeon) box.append(art('black-matter'), el('p', 'tr-power', WORDS.foundBlack));
      if (golden) box.append(el('p', 'tr-power', '+' + fmt(golden) + ' golden pizzas'));
      run.found.forEach(function (id, i) {
        var item = ITEMS[id], row = el('div', 'dl-row'), take = function () {
          var over = RULES.weight(run.bag) + item.weight - capacity();
          if (over > 0) { warn = fill(WORDS.tooFull, { n: over }); return draw(); }
          warn = '';
          run.found.splice(i, 1);
          RULES.add(run.bag, id, 1);
          VAULT.changed();
          draw();
        };
        row.append(itemCard(item, 1, take), button('tr-gold', 'Take', take));
        found.append(row);
      });
      if (run.found.length) box.append(el('h3', '', 'You found'), found);
      box.append(el('p', 'tr-say', warn));
      box.append(el('p', 'dl-sum', run.hp + ' / ' + RULES.maxHealth(who, run.bag) + ' health \u00b7 ' + run.gas + ' gas \u00b7 ' + run.pizzas + ' pizzas'));
      box.append(el('h3', '', loadText(run)), bagList(run, function () { warn = ''; VAULT.changed(); draw(); }));
      var foot = el('div', 'tr-buttons dl-foot'), hungry = !safe && !wild && (!run.gas || !run.pizzas);
      if (!safe && !wild) foot.append(focusOn(button('tr-gold', WORDS.deeper, function () { run.found = []; meet(); })));
      var out = button(safe || wild ? 'tr-gold' : 'dl-small', wild ? WORDS.walkOn : WORDS.leave, leave);
      foot.append(safe || wild ? focusOn(out) : out);
      if (hungry) box.append(el('p', 'dl-warn', WORDS.leaveHungry));
      box.append(foot);
    }
    function leave() {
      run = D().run;
      run.at = run.wild = null;
      run.found = [];
      run.quiet = 0;
      if (safe) RULES.rest(D(), place);
      VAULT.changed();
      closeScene();
      if (safe) note(WORDS.haven);
      else if (!run.gas) return die(WORDS.starvedGas);
      else if (!run.pizzas) return die(WORDS.starvedPizza);
      refresh();
    }
    draw();
    scene.show();
  }

  /* ---------------- what the four black matter pizzas open. The next part of the game goes here ---------------- */
  var beyond = document.querySelector('.ck-explorer');
  function drawBeyond() {
    if (VAULT.tab() !== 'explorer' || beyond.firstChild) return;
    var ring = el('div', 'dl-portal');
    SET.dungeons.forEach(function () { ring.append(art('black-matter')); });
    beyond.append(ring, el('h2', '', WORDS.beyond), el('p', 'tr-quiet', WORDS.beyondAbout));
  }

  document.addEventListener('pizza-drawn', function () { drawTab(); drawBeyond(); });
  document.addEventListener('pizza-tab', function () { message = ''; });
  drawTab();
})();
