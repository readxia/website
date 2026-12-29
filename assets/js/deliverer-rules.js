/* rojo — the rules of The Deliverer in pizza clicker: the map, what a mascot can carry, fights and loot.
   Nothing here draws anything. deliverer.js does that, and clicker.js keeps the save.
   Names and numbers are in deliverer-settings.js.
*/
(function () {
  'use strict';

  var SET = window.PIZZA_SETTINGS && window.PIZZA_SETTINGS.deliverer, ROWS = window.PIZZA_MAP;
  if (!SET || !ROWS) return;         // a typo in either: the rest of the game still works

  var SIZE = 100, HEX = SIZE * SIZE / 4;
  var ITEMS = {}, PLACES = {}, home = { x: 50, y: 50 };
  SET.items.forEach(function (item) { ITEMS[item.id] = item; });

  /* ---------------- the map ---------------- */
  function tile(x, y) { return x < 0 || y < 0 || x >= SIZE || y >= SIZE ? '' : (ROWS[y] || '')[x] || '.'; }
  function key(x, y) { return x + ',' + y; }
  function steps(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
  // the same place always has the same people in it
  function pick(list, x, y, n) { return list[(x * 31 + y * 17 + n * 7 + x * y) % list.length]; }

  for (var y = 0; y < SIZE; y++) for (var x = 0; x < SIZE; x++) if (tile(x, y) === 'H') home = { x: x, y: y };
  for (y = 0; y < SIZE; y++) for (x = 0; x < SIZE; x++) addPlace(x, y, tile(x, y));
  function addPlace(x, y, letter) {
    var kind = SET.places.find(function (p) { return p.letter === letter; });
    var dungeon = SET.dungeons.find(function (d) { return d.letter === letter; });
    if (!kind && !dungeon) return;
    var place = { x: x, y: y, key: key(x, y), away: steps({ x: x, y: y }, home), dungeon: dungeon ? letter : null };
    if (dungeon) {
      place.tier = SET.dungeonTier;
      place.level = SET.tiers.length;
      place.kind = { id: 'dungeon', name: dungeon.name, color: dungeon.color, story: dungeon.story, loot: [], good: [] };
      place.enemies = dungeon.enemies;
    } else {
      place.level = SET.tiers.findIndex(function (t) { return place.away <= t.upTo; }) + 1;
      place.tier = SET.tiers[place.level - 1];
      place.kind = kind;
      place.enemies = [];
      for (var n = 0; n < kind.battles; n++) place.enemies.push(pick(kind.enemies, x, y, n));
    }
    place.harder = dungeon ? dungeon.harder : 1;
    PLACES[place.key] = place;
  }
  // who's in the nth battle of a place, counting from 0
  function enemyAt(place, n) {
    var e = place.enemies[n];
    return {
      id: e.id, name: e.name, attack: e.attack, every: e.every, dodge: e.dodge,
      hp: Math.round(place.tier.hp * e.hp * place.harder * (1 + n * SET.deeper / 100)),
      damage: Math.max(1, Math.round(place.tier.damage * e.damage * place.harder))
    };
  }

  /* ---------------- what's been explored: one bit per square, saved as hex ---------------- */
  function readMap(hex) {
    var seen = new Uint8Array(SIZE * SIZE);
    if (typeof hex !== 'string' || hex.length !== HEX) return seen;
    for (var i = 0; i < HEX; i++) {
      var four = parseInt(hex[i], 16) || 0;
      for (var b = 0; b < 4; b++) seen[i * 4 + b] = four >> b & 1;
    }
    return seen;
  }
  function writeMap(seen) {
    var out = '';
    for (var i = 0; i < seen.length; i += 4) out += (seen[i] | seen[i + 1] << 1 | seen[i + 2] << 2 | seen[i + 3] << 3).toString(16);
    return out;
  }
  function look(seen, x, y) {
    for (var dy = -SET.sight; dy <= SET.sight; dy++) for (var dx = -SET.sight; dx <= SET.sight; dx++) {
      if (tile(x + dx, y + dy)) seen[(y + dy) * SIZE + x + dx] = 1;
    }
    return seen;
  }

  /* ---------------- what's in a bag: { id: how many } ---------------- */
  function sum(bag, what) {
    return Object.keys(bag).reduce(function (all, id) { return all + (ITEMS[id][what] || 0) * bag[id]; }, 0);
  }
  function weight(bag) { return sum(bag, 'weight'); }
  function maxGas(bag) { return SET.gas + sum(bag, 'gas'); }
  function maxPizzas(bag) { return SET.pizzas + sum(bag, 'pizzas'); }
  function having(bag, what) { return SET.items.filter(function (item) { return bag[item.id] && item[what]; }); }
  function weapons(bag) { return [SET.fists].concat(having(bag, 'damage')); }
  // the best one for each part of the body
  function worn(bag) {
    var best = {};
    having(bag, 'wear').forEach(function (a) { if (!best[a.wear] || a.health > best[a.wear].health) best[a.wear] = a; });
    return Object.keys(best).map(function (part) { return best[part]; });
  }
  function maxHealth(who, bag) {
    return worn(bag).reduce(function (all, a) { return all + a.health; }, SET.baseHealth + SET.healthEach * who.stats.health);
  }
  function add(bag, id, n) {
    bag[id] = (bag[id] || 0) + n;
    if (bag[id] <= 0) delete bag[id];
  }
  function sells(item) { return item.sells || Math.floor((item.cost || 0) / 2); }

  /* ---------------- fighting. Chances are in % ---------------- */
  function hitChance(who, enemy) {
    return Math.max(10, Math.min(100, SET.baseAccuracy + SET.accuracyEach * who.stats.accuracy - enemy.dodge));
  }
  function dodgeChance(who) { return Math.min(75, SET.dexterityEach * who.stats.dexterity); }

  // what's found after the nth battle: { golden, items: [ids] }
  function loot(place, n, who, random) {
    var luck = who.stats.luck, last = n === place.enemies.length - 1, range = place.tier.golden;
    var golden = (range[0] + random() * (range[1] - range[0])) * (last ? 3 : 1) * (1 + luck * SET.luckGolden / 100);
    var from = (last ? place.kind.good : place.kind.loot).filter(function (id) { return ITEMS[id].from <= place.level; });
    var chance = SET.itemChance + luck * SET.luckItems, items = [];
    var count = last ? SET.goodItems + (random() * 100 < luck * SET.luckItems ? 1 : 0) : random() * 100 < chance ? 1 : 0;
    while (from.length && items.length < count) items.push(from[Math.floor(random() * from.length)]);
    return { golden: Math.round(golden), items: items };
  }

  /* ---------------- the save ---------------- */
  function fresh() {
    return {
      machine: 0, items: {}, pack: 0,       // pack: which backpack
      map: '', places: {}, black: {},       // places: battles won in each. black: the dungeons' pizzas
      mascot: '', kit: {},                  // who and what was picked last
      run: null                             // the delivery going on right now
    };
  }
  function whole(v, most) { return typeof v === 'number' && isFinite(v) && v > 0 ? Math.min(most, Math.floor(v)) : 0; }
  function cleanBag(raw) {
    var bag = {};
    SET.items.forEach(function (item) {
      var n = whole(raw && raw[item.id], 9999);
      if (n) bag[item.id] = n;
    });
    return bag;
  }
  function cleanPlaces(raw) {
    var out = {};
    Object.keys(raw || {}).forEach(function (k) {
      var n = PLACES[k] && whole(raw[k], PLACES[k].enemies.length);
      if (n) out[k] = n;
    });
    return out;
  }
  function cleanBlack(raw) {
    var out = {};
    SET.dungeons.forEach(function (d) { if (raw && raw[d.letter]) out[d.letter] = 1; });
    return out;
  }
  // has: says whether the player has a mascot
  function clean(raw, has) {
    var d = fresh();
    if (!raw || typeof raw !== 'object') return d;
    d.machine = raw.machine ? 1 : 0;
    d.items = cleanBag(raw.items);
    d.pack = whole(raw.pack, SET.backpacks.length - 1);
    d.map = writeMap(readMap(raw.map));
    d.places = cleanPlaces(raw.places);
    d.black = cleanBlack(raw.black);
    d.mascot = has(raw.mascot) ? raw.mascot : '';
    d.kit = cleanBag(raw.kit);
    var r = raw.run;
    if (r && typeof r === 'object' && has(r.who)) {
      var bag = cleanBag(r.bag), at = PLACES[r.at] ? r.at : null;
      d.run = {
        who: r.who, x: whole(r.x, SIZE - 1), y: whole(r.y, SIZE - 1), steps: whole(r.steps, 1e9), bag: bag,
        gas: whole(r.gas, maxGas(bag)), pizzas: whole(r.pizzas, maxPizzas(bag)), hp: Math.max(1, whole(r.hp, 9999)),
        golden: whole(r.golden, 1e9), map: writeMap(readMap(r.map)), places: cleanPlaces(r.places), black: cleanBlack(r.black),
        at: at,
        // found, but not picked up yet
        found: (Array.isArray(r.found) ? r.found : []).filter(function (id) { return ITEMS[id]; })
      };
    }
    return d;
  }

  // leaving home. Takes what's packed out of the inventory
  function embark(d, who, bag) {
    Object.keys(bag).forEach(function (id) { add(d.items, id, -bag[id]); });
    d.run = {
      who: who.id, x: home.x, y: home.y, steps: 0, bag: Object.assign({}, bag),
      gas: maxGas(bag), pizzas: maxPizzas(bag), hp: maxHealth(who, bag),
      golden: 0, map: writeMap(look(readMap(d.map), home.x, home.y)), places: Object.assign({}, d.places), black: Object.assign({}, d.black),
      at: null, found: []
    };
    return d.run;
  }
  // back home: everything counts from now on. Returns the run
  function bank(d) {
    var run = d.run;
    Object.keys(run.bag).forEach(function (id) { add(d.items, id, run.bag[id]); });
    d.map = run.map;
    d.places = run.places;
    d.black = run.black;
    d.run = null;
    return run;
  }
  function isSafe(run, place) { return (run.places[place.key] || 0) >= place.enemies.length; }
  function rest(run, who) {
    run.gas = maxGas(run.bag);
    run.pizzas = maxPizzas(run.bag);
    run.hp = maxHealth(who, run.bag);
  }

  window.PIZZA_DELIVERY = {
    SIZE: SIZE, home: home, items: ITEMS, places: PLACES,
    tile: tile, key: key, steps: steps, enemyAt: enemyAt,
    readMap: readMap, writeMap: writeMap, look: look,
    weight: weight, maxGas: maxGas, maxPizzas: maxPizzas, weapons: weapons, having: having, worn: worn, maxHealth: maxHealth,
    add: add, sells: sells, hitChance: hitChance, dodgeChance: dodgeChance, loot: loot,
    fresh: fresh, clean: clean, embark: embark, bank: bank, isSafe: isSafe, rest: rest
  };
})();
