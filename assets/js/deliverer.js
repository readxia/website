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
  function person(id) { return VAULT.people.find(function (p) { return p.id === id; }); }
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
    if (item.gas) out.push('+' + item.gas + ' gas');
    if (item.pizzas) out.push('+' + item.pizzas + ' pizzas');
    if (item.damage) out.push(item.damage + ' damage every ' + item.every + 's');
    if (item.wear) out.push('+' + item.health + ' health (' + item.wear + ')');
    if (item.heals) out.push('heals ' + item.heals + ', one use');
    if (item.throws) out.push(item.throws + ' damage, one use');
    if (!out.length) out.push('worth ' + RULES.sells(item) + ' golden pizzas');
    return out.join(', ');
  }
  function itemCard(item, count, onClick) {
    var b = button('dl-item', '', onClick), text = el('span');
    text.append(el('b', '', item.name + (count > 1 ? ' \u00d7' + count : '')), el('span', 'dl-does', does(item)), el('small', '', 'weight ' + item.weight));
    b.title = item.joke;
    b.append(art(item.id), text);
    return b;
  }

  /* ---------------- the tab ---------------- */
  var place = document.querySelector('.dl'), ui = null, drawn = '', message = '';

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
    var sign = JSON.stringify([d.items, d.pack, d.places, d.black, d.mascot, d.kit, d.run && [d.run.x, d.run.y], d.map, VAULT.state().people]);
    if (sign !== drawn || !ui) { drawn = sign; build(); }
    var golden = VAULT.state().goldenPizzas;
    setText(ui.golden, fmt(golden) + ' golden pizzas');
    ui.buys.forEach(function (b) { b.btn.setAttribute('aria-disabled', golden < b.cost); });
  }

  function build() {
    var d = D(), who = person(d.mascot), kit = d.kit, load = RULES.weight(kit);
    var focused = place.contains(document.activeElement) && document.activeElement.dataset.k;
    ui = { buys: [] };
    var page = el('div', 'tr-in'), top = el('header', 'tr-top'), money = el('div', 'tr-money'), purse = el('span');
    ui.golden = el('span');
    purse.append(pic('golden'), ui.golden);
    money.append(purse);
    top.append(el('h2', '', WORDS.title), money);

    // 1. who goes
    var crew = el('div', 'dl-crew');
    mine().forEach(function (p) {
      var card = button('dl-who', '', function () { D().mascot = p.id; VAULT.changed(); });
      card.dataset.k = 'who-' + p.id;
      card.setAttribute('aria-pressed', p === who);
      card.append(pic('mascots/' + p.id), el('b', '', p.name), statBars(p));
      crew.append(card);
    });
    if (!who) crew.append(el('p', 'tr-quiet', WORDS.whoNone));

    // 2. what comes along
    var pack = el('div', 'dl-pack'), left = el('div', 'dl-shelf'), right = el('div', 'dl-shelf dl-bag');
    left.append(el('h4', '', WORDS.inventory));
    right.append(el('h4', '', SET.backpacks[d.pack].name + ' \u00b7 ' + load + ' / ' + capacity()));
    right.append(meter(load / capacity(), 'dl-load'));
    var any = false;
    SET.items.forEach(function (item) {
      var home = (d.items[item.id] || 0) - (kit[item.id] || 0);
      if (home > 0) {
        any = true;
        var row = el('div', 'dl-row'), card = itemCard(item, home, function () { packItem(item); });
        card.dataset.k = 'inv-' + item.id;
        var sell = button('dl-small', 'sell \u00b7 ' + RULES.sells(item), function () { sellItem(item); });
        sell.dataset.k = 'sell-' + item.id;
        sell.setAttribute('aria-label', 'Sell one ' + item.name + ' for ' + RULES.sells(item) + ' golden pizzas');
        row.append(card, sell);
        left.append(row);
      }
      if (kit[item.id]) {
        var packed = itemCard(item, kit[item.id], function () { RULES.add(D().kit, item.id, -1); VAULT.changed(); });
        packed.dataset.k = 'kit-' + item.id;
        right.append(packed);
      }
    });
    if (!any) left.append(el('p', 'tr-quiet', WORDS.empty));
    if (!Object.keys(kit).length) right.append(el('p', 'tr-quiet', WORDS.bagEmpty));
    if (who) {
      right.append(el('p', 'dl-sum', RULES.maxGas(kit) + ' gas \u00b7 ' + RULES.maxPizzas(kit) + ' pizzas \u00b7 ' + RULES.maxHealth(who, kit) + ' health'));
      right.append(el('p', 'tr-quiet', 'Attack with: ' + RULES.weapons(kit).map(function (w) { return w.name.toLowerCase(); }).join(', ')));
    }
    var go = button('tr-gold dl-go', d.run ? WORDS.resume : WORDS.deliver, deliver);
    go.dataset.k = 'go';
    go.setAttribute('aria-disabled', !who);
    pack.append(left, right);

    // the machine
    var shop = el('div', 'dl-shop');
    var next = SET.backpacks[d.pack + 1];
    if (next) {
      var bag = el('div', 'dl-ware');
      bag.append(art('pizza-bag'), el('b', '', next.name), el('span', 'dl-does', 'carries ' + next.carries + ' instead of ' + capacity()), el('small', '', 'Yours forever'),
        buyButton('pack', next.cost, function () { D().pack++; }));
      shop.append(bag);
    }
    SET.items.forEach(function (item) {
      if (!item.cost) return;
      var ware = el('div', 'dl-ware');
      ware.append(art(item.id), el('b', '', item.name), el('span', 'dl-does', does(item)), el('small', '', 'weight ' + item.weight + ' \u00b7 ' + item.joke),
        buyButton(item.id, item.cost, function () { RULES.add(D().items, item.id, 1); }));
      shop.append(ware);
    });
    var machineHead = el('div', 'dl-machine');
    machineHead.append(art('machine'), el('p', 'tr-quiet', WORDS.shopAbout));

    // how far they've come
    var map = el('canvas', 'dl-map'), seen = RULES.readMap(d.map), black = el('div', 'dl-black'), about = el('div');
    drawSmall(map, seen, d.places, RULES.home);
    map.setAttribute('role', 'img');
    map.setAttribute('aria-label', 'The map so far');
    var count = 0;
    seen.forEach(function (s) { count += s; });
    var safe = Object.keys(d.places).filter(function (k) { return RULES.isSafe(d, RULES.places[k]); }).length;
    SET.dungeons.forEach(function (dungeon) {
      var slot = el('span', d.black[dungeon.letter] ? 'is-found' : '');
      slot.append(art('black-matter'), el('small', '', d.black[dungeon.letter] ? dungeon.name : '???'));
      black.append(slot);
    });
    var all = Object.keys(d.black).length >= SET.dungeons.length;
    about.append(el('h3', '', WORDS.black), el('p', 'tr-quiet', all ? WORDS.blackAll : WORDS.blackAbout), black,
      el('p', 'tr-quiet', fill(WORDS.progress, { map: +(count / seen.length * 100).toFixed(1), safe: safe === 1 ? '1 safe haven' : safe + ' safe havens' })));
    var world = el('section', 'dl-world');
    world.append(map, about);

    ui.say = el('p', 'tr-say', message);
    ui.say.setAttribute('role', 'status');
    page.append(top, ui.say);
    if (d.run) {
      var on = person(d.run.who), away = RULES.steps(d.run, RULES.home);
      page.append(el('p', 'dl-out', on.name + ' is still out there, ' + away + (away === 1 ? ' step' : ' steps') + ' from home.'), go);
    } else {
      page.append(el('h3', '', WORDS.who), crew, el('h3', '', WORDS.pack), el('p', 'tr-quiet', WORDS.packAbout), pack, go);
    }
    page.append(world, el('h3', '', WORDS.shop), machineHead, shop);
    place.replaceChildren(page);
    if (focused) {
      var again = place.querySelector('[data-k="' + focused + '"]');
      if (again) again.focus({ preventScroll: true });
    }
  }
  function statBars(p) {
    var box = el('span', 'dl-stats');
    STATS.forEach(function (s) {
      var row = el('span');
      row.append(el('small', '', s), meter(p.stats[s] / 10), el('small', '', p.stats[s]));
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
  function drawSmall(canvas, seen, places, at) {
    canvas.width = canvas.height = SIZE;
    var g = canvas.getContext('2d');
    g.fillStyle = '#0d0b12';
    g.fillRect(0, 0, SIZE, SIZE);
    for (var i = 0; i < seen.length; i++) {
      if (!seen[i]) continue;
      var letter = RULES.tile(i % SIZE, Math.floor(i / SIZE));
      g.fillStyle = GROUND[letter] || GROUND['#'];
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
      box: box, canvas: el('canvas', 'dl-field'), seen: RULES.readMap(run.map), cam: { x: run.x, y: run.y },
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
    if (run.at) enterPlace();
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
    if (sound) sound.music('main');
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
    run.gas = Math.max(0, run.gas - 1);
    run.pizzas = Math.max(0, run.pizzas - 1);
    run.map = RULES.writeMap(RULES.look(T.seen, x, y));
    if (by[0]) T.hero.classList.toggle('is-left', by[0] < 0);
    note('');
    var place = RULES.places[RULES.key(x, y)];
    if (x === RULES.home.x && y === RULES.home.y) return comeHome();
    if (place && RULES.isSafe(run, place)) {
      RULES.rest(run, person(run.who));
      note(fill(WORDS.haven, { place: place.kind.name }));
      if (sound) sound.ding(true);
    } else if (place) {
      run.at = place.key;
      run.found = [];
    } else if (!run.gas) return die(WORDS.starvedGas);
    else if (!run.pizzas) return die(WORDS.starvedPizza);
    VAULT.changed();
    refresh();
    if (run.at) enterPlace();
  }
  // how far the nearest safe place that they know about is
  function toSafety(run) {
    return Object.keys(run.places).reduce(function (least, k) {
      var p = RULES.places[k];
      return RULES.isSafe(run, p) ? Math.min(least, RULES.steps(run, p)) : least;
    }, RULES.steps(run, RULES.home));
  }
  function refresh() {
    var run = D().run;
    if (!T || !run) return;
    var who = person(run.who), left = Math.min(run.gas, run.pizzas), far = toSafety(run);
    run.hp = Math.min(run.hp, RULES.maxHealth(who, run.bag));
    setText(T.gauges.gas, run.gas + ' / ' + RULES.maxGas(run.bag));
    setText(T.gauges.pizzas, run.pizzas + ' / ' + RULES.maxPizzas(run.bag));
    setText(T.gauges.health, run.hp + ' / ' + RULES.maxHealth(who, run.bag));
    setText(T.gauges.golden, fmt(run.golden));
    var worry = left <= far + 1 && far > 0;
    T.gauges.gas.parentNode.classList.toggle('is-low', run.gas <= far + 1 && far > 0);
    T.gauges.pizzas.parentNode.classList.toggle('is-low', run.pizzas <= far + 1 && far > 0);
    if (worry && !T.noted) { setText(T.note, fill(WORDS.lowSteps, { n: far, left: left })); }
    T.note.classList.toggle('is-low', worry && !T.noted);
    T.eat.setAttribute('aria-disabled', run.pizzas < 2 || run.hp >= RULES.maxHealth(who, run.bag));
    drawSmall(T.small, T.seen, run.places, run);
  }
  function eatOutside() {
    var run = D().run, most = run && RULES.maxHealth(person(run.who), run.bag);
    if (!run || T.over || T.scene || run.pizzas < 2 || run.hp >= most) return;     // the last one is for walking
    run.pizzas--;
    run.hp = Math.min(most, run.hp + SET.eatHeals);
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
      if (letter === 'H' || RULES.places[RULES.key(x, y)]) here.push([x, y, px, py]);
    }
    here.forEach(function (p) {
      var spot = RULES.places[RULES.key(p[0], p[1])], safe = !spot || RULES.isSafe(run, spot);
      var img = picture(!spot ? 'home' : spot.dungeon ? 'dungeon' : spot.kind.id), big = size * 1.35;
      if (img.complete && img.naturalWidth) g.drawImage(img, p[2] + (size - big) / 2, p[3] + size - big, big, big);
      var label = !spot ? WORDS.home : spot.kind.name;
      g.font = '600 ' + Math.max(11, size * 0.24) + 'px Inter, sans-serif';
      g.textAlign = 'center';
      g.lineWidth = 3;
      g.strokeStyle = '#0d0b12';
      g.fillStyle = safe ? '#8dffb0' : '#ffb3a6';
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
    if (sound) sound.crunch();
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

  // what they're carrying, with buttons to drop it. changed runs after anything is
  function bagList(run, changed) {
    var box = el('div', 'dl-list'), who = person(run.who);
    Object.keys(run.bag).forEach(function (id) {
      var item = ITEMS[id], row = el('div', 'dl-row'), card = itemCard(item, run.bag[id], function () { if (item.heals) drink(); });
      function drink() {
        var most = RULES.maxHealth(who, run.bag);
        if (run.hp >= most) return;
        RULES.add(run.bag, id, -1);
        run.hp = Math.min(most, run.hp + item.heals);
        changed();
      }
      row.append(card);
      if (item.heals) row.append(button('dl-small', 'use', drink));
      row.append(button('dl-small', 'drop', function () {
        RULES.add(run.bag, id, -1);
        run.gas = Math.min(run.gas, RULES.maxGas(run.bag));
        run.pizzas = Math.min(run.pizzas, RULES.maxPizzas(run.bag));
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
      scene.box.replaceChildren(el('h2', '', loadText(run)), bagList(run, function () { VAULT.changed(); draw(); }),
        focusOn(button('tr-gold', 'Close', closeScene)), up);
    }
    draw();
    scene.show();
  }

  /* ---------------- at the door ---------------- */
  function enterPlace() {
    var run = D().run, place = RULES.places[run.at];
    if (run.found.length || RULES.isSafe(run, place)) return spoils('');       // the page was closed while picking things up
    var scene = openScene(), won = run.places[place.key] || 0;
    scene.back.style.setProperty('--c', place.kind.color);
    var house = art(place.kind.id);
    house.className = 'dl-house';
    scene.box.append(house, el('h2', '', place.kind.name), el('p', '', place.kind.story),
      el('p', 'tr-quiet', (place.enemies.length - won) + (place.enemies.length - won === 1 ? ' battle' : ' battles') + ' inside'),
      focusOn(button('tr-gold', won ? WORDS.enterAgain : place.dungeon ? WORDS.enterDungeon : WORDS.enter, fight)));
    scene.show();
  }

  /* ---------------- a battle ---------------- */
  function fight() {
    var run = D().run, place = RULES.places[run.at], n = run.places[place.key] || 0, who = person(run.who);
    var enemy = RULES.enemyAt(place, n), hp = enemy.hp, next = enemy.every, done = false, most = RULES.maxHealth(who, run.bag);
    var scene = openScene('dl-fight');
    scene.back.style.setProperty('--c', place.kind.color);

    function side(className, name, src) {
      var box = el('div', className), bar = meter(1, 'dl-hp'), text = el('b'), img = pic(src);
      box.append(el('h3', '', name), bar, text, img);
      return { box: box, bar: bar.firstChild, text: text, img: img };
    }
    var you = side('dl-you', who.name, 'mascots/' + who.id), them = side('dl-them', enemy.name, 'deliverer/enemy-' + enemy.id);
    var timer = meter(0, 'dl-timer'), arena = el('div', 'dl-arena');
    them.box.insertBefore(timer, them.img);
    them.box.insertBefore(el('small', '', enemy.attack + ' \u00b7 ' + enemy.damage + ' damage every ' + enemy.every + 's'), them.img);
    arena.append(you.box, them.box);

    var acts = el('div', 'dl-acts'), moves = [];
    scene.keys = {};
    function move(id, name, about, every, use, left) {
      var key = String(moves.length + 1), m = { wait: 0, every: every, left: left };
      m.go = function () {
        if (done || m.wait > 0 || (left && !left())) return;
        m.wait = every;
        use();
        draw();
      };
      m.btn = button('dl-act', '', m.go);
      m.shade = el('i');
      m.count = el('em');
      var words = el('span');
      words.append(el('b', '', name), el('small', '', about));
      if (id === 'fists') m.btn.append(el('span', 'dl-fist', '\u270a')); else m.btn.append(id === 'pizza' ? pic('../pizza') : art(id));
      m.btn.append(words, m.count, m.shade);
      if (moves.length < 9) { m.btn.append(el('kbd', '', key)); scene.keys[key] = m.go; }
      moves.push(m);
      acts.append(m.btn);
      return m;
    }
    RULES.weapons(run.bag).forEach(function (w) {
      move(w.id, w.name, '-' + w.damage + ' \u00b7 ' + w.every + 's', w.every, function () {
        lunge(you.img, 1);
        if (Math.random() * 100 < RULES.hitChance(who, enemy)) hurt(w.damage); else pop(them, 'dodged', 'is-miss');
      });
    });
    RULES.having(run.bag, 'throws').forEach(function (t) {
      move(t.id, t.name, '-' + t.throws + ' \u00b7 never misses', t.cooldown, function () { RULES.add(run.bag, t.id, -1); hurt(t.throws); },
        function () { return run.bag[t.id] || 0; });
    });
    move('pizza', 'Eat a pizza', '+' + SET.eatHeals + ' health', SET.eatEvery, function () { run.pizzas--; heal(SET.eatHeals); }, function () { return run.pizzas; });
    RULES.having(run.bag, 'heals').forEach(function (h) {
      move(h.id, h.name, '+' + h.heals + ' health', h.cooldown, function () { RULES.add(run.bag, h.id, -1); heal(h.heals); },
        function () { return run.bag[h.id] || 0; });
    });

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
    function hurt(n) {
      hp = Math.max(0, hp - n);
      pop(them, '-' + n, 'is-hit');
      if (sound) sound.click();
      if (!hp) win();
    }
    function win() {
      done = true;
      var got = RULES.loot(place, n, who, Math.random);
      run.places[place.key] = n + 1;
      run.golden += got.golden;
      run.found = got.items;
      if (place.dungeon && RULES.isSafe(run, place)) run.black[place.dungeon] = 1;
      VAULT.changed();
      if (!still) them.img.animate([{ opacity: 1 }, { opacity: 0, transform: 'rotate(80deg) translateY(2rem)' }], { duration: 600, fill: 'forwards' });
      T.timer = setTimeout(function () { if (T) spoils(fill(WORDS.beat, { enemy: enemy.name }), got.golden); }, 750);
    }
    function draw() {
      you.bar.style.transform = 'scaleX(' + run.hp / most + ')';
      them.bar.style.transform = 'scaleX(' + hp / enemy.hp + ')';
      setText(you.text, run.hp + ' / ' + most);
      setText(them.text, hp + ' / ' + enemy.hp);
      timer.firstChild.style.transform = 'scaleX(' + (1 - Math.max(0, next) / enemy.every) + ')';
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
      moves.forEach(function (m) { m.wait = Math.max(0, m.wait - seconds); });
      next -= seconds;
      if (next <= 0) {
        next += enemy.every;
        lunge(them.img, -1);
        if (Math.random() * 100 < RULES.dodgeChance(who)) pop(you, 'dodged', 'is-miss');
        else {
          run.hp = Math.max(0, run.hp - enemy.damage);
          pop(you, '-' + enemy.damage, 'is-hit');
          if (sound) sound.crunch();
          if (!run.hp) { done = true; draw(); return die(fill(WORDS.beaten, { enemy: enemy.name })); }
        }
      }
      draw();
    };
    scene.box.append(el('p', 'tr-quiet', place.kind.name + ' \u00b7 battle ' + (n + 1) + ' of ' + place.enemies.length), arena, acts);
    draw();
    scene.show();
  }

  /* ---------------- after a battle: what to take, and whether to go on ---------------- */
  function spoils(title, golden) {
    var run = D().run, place = RULES.places[run.at], safe = RULES.isSafe(run, place), who = person(run.who);
    var scene = openScene(), warn = '';
    scene.back.style.setProperty('--c', place.kind.color);
    if (sound) sound.reward(safe);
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
      var foot = el('div', 'tr-buttons dl-foot'), hungry = !safe && (!run.gas || !run.pizzas);
      if (!safe) foot.append(focusOn(button('tr-gold', WORDS.deeper, function () { run.found = []; fight(); })));
      var out = button(safe ? 'tr-gold' : 'dl-small', WORDS.leave, leave);
      foot.append(safe ? focusOn(out) : out);
      if (hungry) box.append(el('p', 'dl-warn', WORDS.leaveHungry));
      box.append(foot);
    }
    function leave() {
      run = D().run;
      run.at = null;
      run.found = [];
      if (safe) RULES.rest(run, who);
      VAULT.changed();
      closeScene();
      if (safe) note(fill(WORDS.haven, { place: place.kind.name }));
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
    beyond.append(ring, el('h2', '', 'The four pizzas are pulling at each other'), el('p', 'tr-quiet', 'Something is opening on the other side. Coming soon.'));
  }

  document.addEventListener('pizza-drawn', function () { drawTab(); drawBeyond(); });
  document.addEventListener('pizza-tab', function () { message = ''; });
  drawTab();
})();
