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
  var PERKS = SET.items.filter(function (item) { return item.perk; });
  // what each shelf of the machine sells, from the cheapest to the strongest
  function wares(shelf) {
    return SET.items.filter(function (item) { return item.cost && item[shelf.what] && (shelf.what === 'fists' || !item.fists); })
      .sort(function (a, b) { return a.cost - b.cost; });
  }
  // gas tanks, pizza bags, stomachs and fists. They aren't in the backpack: d.gear says how far up each list they are
  var GEAR = { gas: wares({ what: 'gas' }), pizzas: wares({ what: 'pizzas' }), eats: wares({ what: 'eats' }), fists: wares({ what: 'fists' }) };
  function isGear(item) { return !!(item.gas || item.pizzas || item.eats || item.fists); }

  /* ---------------- the map ---------------- */
  function tile(x, y) { return x < 0 || y < 0 || x >= SIZE || y >= SIZE ? '' : (ROWS[y] || '')[x] || '.'; }
  function key(x, y) { return x + ',' + y; }
  function steps(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
  // the same place always has the same people in it
  function pick(list, x, y, n) { return list[(x * 31 + y * 17 + n * 7 + x * y) % list.length]; }

  // how tough it is this many steps from home: somewhere between two of SET.tiers
  function tierAt(away) {
    var all = SET.tiers, n = 0;
    while (n < all.length - 1 && away >= all[n + 1].away) n++;
    var a = all[n], b = all[n + 1] || a, part = b === a ? 0 : Math.max(0, (away - a.away) / (b.away - a.away));
    function mix(from, to) { return from + (to - from) * part; }
    return {
      level: n + 1, hp: mix(a.hp, b.hp), damage: mix(a.damage, b.damage),
      golden: [mix(a.golden[0], b.golden[0]), mix(a.golden[1], b.golden[1])]
    };
  }

  for (var y = 0; y < SIZE; y++) for (var x = 0; x < SIZE; x++) if (tile(x, y) === 'H') home = { x: x, y: y };
  for (y = 0; y < SIZE; y++) for (x = 0; x < SIZE; x++) addPlace(x, y, tile(x, y));
  function addPlace(x, y, letter) {
    var kind = SET.places.find(function (p) { return p.letter === letter; });
    var dungeon = SET.dungeons.find(function (d) { return d.letter === letter; });
    if (!kind && !dungeon) return;
    var place = { x: x, y: y, key: key(x, y), away: steps({ x: x, y: y }, home), dungeon: dungeon ? letter : null };
    if (dungeon) {
      place.kind = { id: 'dungeon', name: dungeon.name, color: dungeon.color, story: dungeon.story, loot: [], good: dungeon.good };
      place.enemies = dungeon.enemies;
    } else {
      place.kind = kind;
      place.enemies = [];
      for (var n = 0; n < kind.battles; n++) place.enemies.push(pick(kind.enemies, x, y, n));
    }
    place.tier = tierAt(place.away);
    place.level = place.tier.level;
    place.harder = dungeon ? dungeon.harder : 1;
    place.pays = dungeon ? SET.dungeonGolden : 1;
    PLACES[place.key] = place;
  }
  // who's in the nth battle of a place, counting from 0
  function enemyAt(place, n) {
    var e = place.enemies[n];
    return {
      id: e.id, name: e.name, intro: e.intro, every: e.every, dodge: e.dodge,
      crit: e.crit === undefined ? SET.enemyCrit : e.crit,
      hp: Math.round(place.tier.hp * e.hp * place.harder * (1 + n * SET.deeper / 100)),
      damage: Math.max(1, Math.round(place.tier.damage * e.damage * place.harder))
    };
  }

  /* ---------------- between places ---------------- */
  // whether the step to where they are now uses up gas and a pizza. On a safe path only some do: run.tired counts up to 100
  function costly(run, paths) {
    run.tired += paths[run.y * SIZE + run.x] ? 100 - SET.pathSaves : 100;
    if (run.tired < 100) return false;
    run.tired -= 100;
    return true;
  }
  // whether somebody comes out of the dark with this step
  function meets(run, paths, random) {
    var away = steps(run, home);
    if (paths[run.y * SIZE + run.x] || away < SET.wildFrom || run.quiet < SET.wildQuiet) return false;
    return random() * 100 < SET.wildChance;
  }
  // a battle out there works like a place with one enemy. It's where the mascot is standing
  function wildAt(run) {
    var away = steps(run, home), tier = tierAt(away);
    return {
      x: run.x, y: run.y, key: 'wild', wild: true, away: away, tier: tier, level: tier.level, dungeon: null,
      harder: SET.wildStrength / 100, pays: 1, enemies: [SET.wild.enemies[run.wild.who] || SET.wild.enemies[0]],
      kind: { id: 'wild', name: SET.wild.name, color: SET.wild.color, loot: SET.wild.loot, good: SET.wild.loot }
    };
  }
  // draws safe paths to every finished place that has none, the closest to home first. Likes roads, and goes
  // around places that aren't finished. seen is optional: the path is revealed on it
  function pave(places, paths, seen) {
    function at(p) { return p.y * SIZE + p.x; }
    paths[at(home)] = 1;
    Object.keys(places).map(function (k) { return PLACES[k]; }).filter(function (p) { return isSafe({ places: places }, p) && !paths[at(p)]; })
      .sort(function (a, b) { return a.away - b.away; }).forEach(function (goal) {
        // spreads out from the place until it touches a path. Buckets: a road costs 4, anything else 5
        var cost = new Float64Array(SIZE * SIZE).fill(Infinity), from = new Int32Array(SIZE * SIZE).fill(-1), buckets = [[at(goal)]], found = -1;
        cost[at(goal)] = 0;
        for (var c = 0; c < buckets.length && found < 0; c++) (buckets[c] || []).some(function (i) {
          if (cost[i] < c) return false;
          if (paths[i]) { found = i; return true; }
          var x = i % SIZE, y = Math.floor(i / SIZE);
          [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
            var letter = tile(x + d[0], y + d[1]), j = i + d[0] + d[1] * SIZE, house = PLACES[key(x + d[0], y + d[1])];
            if (!letter || house && !isSafe({ places: places }, house)) return;
            var next = c + (letter === '#' ? 4 : 5);
            if (next < cost[j]) { cost[j] = next; from[j] = i; (buckets[next] = buckets[next] || []).push(j); }
          });
          return false;
        });
        for (var i = found; i >= 0; i = from[i]) { paths[i] = 1; if (seen) seen[i] = 1; }
      });
    return paths;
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
    for (var i = 0; i < seen.length; i += 4) out += '0123456789abcdef'[seen[i] | seen[i + 1] << 1 | seen[i + 2] << 2 | seen[i + 3] << 3];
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
  // d: the whole save of this part, because of its gear
  function carries(d, what) { return SET[what] + (d.gear[what] ? GEAR[what][d.gear[what] - 1][what] : 0); }
  function maxGas(d) { return carries(d, 'gas'); }
  function maxPizzas(d) { return carries(d, 'pizzas'); }
  // how many pizzas can be eaten at once
  function maxEats(d) { return d.gear.eats ? GEAR.eats[d.gear.eats - 1].eats : 1; }
  function having(bag, what) { return SET.items.filter(function (item) { return bag[item.id] && item[what]; }); }
  // the strongest ones, going by damage per second with their own accuracy and crit
  function power(w) { return w.damage / w.every * (w.accuracy + (SET.critTimes - 1) * w.crit); }
  // ...and the fists, always last
  function weapons(bag, d) {
    return having(bag, 'damage').sort(function (a, b) { return power(b) - power(a); }).slice(0, SET.weaponsUsed).concat(fists(d));
  }
  function fists(d) { return d.gear.fists ? GEAR.fists[d.gear.fists - 1] : SET.fists; }
  // health from eating a pizza, and from one that's used up by walking
  function eatHeals(d) {
    return PERKS.reduce(function (n, p) { return p.stat === 'heals' ? n + p.adds * (d.perks[p.id] || 0) : n; }, SET.eatHeals);
  }
  function walkHeals(d) { return Math.round(eatHeals(d) * SET.walkHeals / 100); }
  // a mascot with the stats they have at a level: from stats at level 1 to best at the last one
  function leveled(who, level) {
    var last = window.PIZZA_SETTINGS.treasury.maxCopies, part = Math.max(0, Math.min(1, ((level || 1) - 1) / (last - 1))), stats = {};
    Object.keys(who.stats).forEach(function (s) { stats[s] = Math.round(who.stats[s] + (who.best[s] - who.stats[s]) * part); });
    return Object.assign({}, who, { stats: stats });
  }
  // a mascot with every permanent upgrade that was used
  function boosted(d, who) {
    if (!who) return who;
    var stats = Object.assign({}, who.stats);
    PERKS.forEach(function (p) { if (p.stat in stats) stats[p.stat] += p.adds * (d.perks[p.id] || 0); });
    return Object.assign({}, who, { stats: stats });
  }
  function maxHealth(who, bag) {
    // only the best armor counts
    return who.stats.health + having(bag, 'health').reduce(function (most, a) { return Math.max(most, a.health); }, 0);
  }
  // a stat the way it's shown: health is a number, the rest are percentages
  function stat(who, name) { return (name === 'dexterity' ? dodgeChance(who) : who.stats[name]) + (name === 'health' ? '' : '%'); }
  function add(bag, id, n) {
    bag[id] = (bag[id] || 0) + n;
    if (bag[id] <= 0) delete bag[id];
  }
  function sells(item) { return item.cost ? 0 : item.sells || 0; }       // 0: the machine won't take it

  /* ---------------- fighting. Chances are in % ---------------- */
  function critChance(who, weapon) { return Math.min(100, weapon.crit + who.stats.luck * SET.luckCrits); }
  // critical hits always land, so they count too
  function hitChance(who, weapon, enemy) {
    var hit = who.stats.accuracy * weapon.accuracy / 100 + who.stats.luck * SET.luckHits - enemy.dodge;
    return Math.max(10, critChance(who, weapon), Math.min(100, hit));
  }
  // one attack: { damage, crit }. 0 damage is a miss
  function strike(who, weapon, enemy, random) {
    var roll = random() * 100, crit = roll < critChance(who, weapon);
    if (roll >= hitChance(who, weapon, enemy)) return { damage: 0, crit: false };
    return { damage: Math.round(weapon.damage * (crit ? SET.critTimes : 1)), crit: crit };
  }
  // the same for an attack on the mascot. These can always be dodged
  function strikeBack(who, enemy, random) {
    if (random() * 100 < dodgeChance(who)) return { damage: 0, crit: false };
    var crit = random() * 100 < enemy.crit;
    return { damage: Math.round(enemy.damage * (crit ? SET.enemyCritTimes : 1)), crit: crit };
  }
  function dodgeChance(who) { return Math.min(75, who.stats.dexterity); }

  // what's found after the nth battle: { golden, items: [ids] }
  function loot(place, n, who, random) {
    var luck = who.stats.luck, last = !place.wild && n === place.enemies.length - 1, range = place.tier.golden;
    var golden = (range[0] + random() * (range[1] - range[0])) * (last ? SET.endTimes : 1) * place.pays * (1 + luck / 100);
    var from = (last ? place.kind.good : place.kind.loot).filter(function (id) { return ITEMS[id].from <= place.level; });
    var better = from.filter(function (id) { return ITEMS[id].from >= place.level - SET.oldItems; });
    if (better.length) from = better;                      // no silver spoons at the end of the world
    var chance = SET.itemChance + luck, items = [];
    var count = last ? SET.goodItems + (random() * 100 < luck ? 1 : 0) : random() * 100 < chance ? 1 : 0;
    while (from.length && items.length < count) items.push(from[Math.floor(random() * from.length)]);
    return { golden: Math.round(golden), items: items };
  }

  // uses up a permanent upgrade that's at home. False when there's none, or enough of them already
  function usePerk(d, item) {
    if (!item.perk || !d.items[item.id] || (d.perks[item.id] || 0) >= item.most) return false;
    add(d.items, item.id, -1);
    d.perks[item.id] = (d.perks[item.id] || 0) + 1;
    return true;
  }
  // the special things after the nth battle, as ids
  function finds(d, place, n, who, random) {
    var last = !place.wild && n === place.enemies.length - 1;
    var spot = place.wild ? 'wild' : !last ? 'battle' : place.dungeon ? 'dungeon' : 'end';
    function one(chances, list) {
      if (random() * 100 >= chances[spot] * (1 + who.stats.luck / 100) || !list.length) return null;
      return list[Math.floor(random() * list.length)].id;
    }
    var aliens = SET.items.filter(function (i) { return i.alien && i.from <= place.level; });
    function have(id) { return (d.items[id] || 0) + (d.run && d.run.bag[id] || 0); }
    var missing = aliens.filter(function (i) { return !have(i.id); });
    function wanted(wild) { return PERKS.filter(function (p) { return !!p.wild === wild && (d.perks[p.id] || 0) + have(p.id) < p.most; }); }
    var jewels = SET.items.filter(function (i) { return i.jewel && i.from <= place.level; }).slice(-2);
    return [
      one(SET.finds.jewels, jewels),
      one(SET.finds.aliens, missing.length ? missing : aliens),
      one(SET.finds.perks, wanted(false)),
      one(SET.finds.yeast, wanted(true)),
      one(SET.finds.flares, SET.items.filter(function (i) { return i.flare; }))
    ].filter(Boolean);
  }

  /* ---------------- the save ---------------- */
  function fresh() {
    return {
      machine: 0, items: {}, pack: 0,       // pack: which backpack
      gear: { gas: 0, pizzas: 0, eats: 0, fists: 0 },     // which gas tank, pizza bag, stomach and fists, counted from 1
      gearLine: 2,                          // which version of those lists the numbers are for, see clean
      perks: {},                            // how many of each permanent upgrade were used
      bought: {},                           // what was ever bought in the machine. It unlocks what comes after
      map: '', paths: '',                   // what's been seen, and the safe paths
      places: {}, black: {},                // places: battles won in each. black: the dungeons' pizzas
      broken: 0,                            // all four broke the screen, and the Explorer is open
      mascot: '', kit: {},                  // who and what was picked last
      run: null                             // the delivery going on right now
    };
  }
  function whole(v, most) { return typeof v === 'number' && isFinite(v) && v > 0 ? Math.min(most, Math.floor(v)) : 0; }
  function cleanBag(raw) {
    var bag = {};
    SET.items.forEach(function (item) {
      var n = whole(raw && raw[item.id], 9999);
      if (n && !isGear(item)) bag[item.id] = n;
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
  function allBlack(d) { return SET.dungeons.every(function (x) { return d.black[x.letter]; }); }
  // what the machine shows of a shelf: everything they ever bought, whatever is cheaper, and the next one.
  // Things that come after another one show up once that was bought
  function shown(d, shelf) {
    var all = wares(shelf), line = all.filter(function (i) { return !i.after; }), best = -1;
    line.forEach(function (i, n) { if (d.bought[i.id]) best = n; });
    return line.slice(0, best + 2).concat(all.filter(function (i) { return i.after && d.bought[i.after]; }));
  }
  // a save from when gas tanks and pizza bags went in the backpack: keeps the best ones and pays back the rest
  function tradeGear(d, raw) {
    d.refund = 0;
    ['gas', 'pizzas'].forEach(function (what) {
      GEAR[what].forEach(function (item, i) {
        var n = whole(raw.items && raw.items[item.id], 9999) + whole(raw.run && raw.run.bag && raw.run.bag[item.id], 9999);
        if (!n) return;
        if (d.gear[what]) d.refund += GEAR[what][d.gear[what] - 1].cost;      // there's a better one
        d.refund += (n - 1) * item.cost;
        d.gear[what] = i + 1;
      });
    });
  }
  // what's owed for items that aren't in the game anymore
  function payBack(bag) {
    return Object.keys(SET.removed).reduce(function (all, id) { return all + whole(bag && bag[id], 9999) * SET.removed[id]; }, 0);
  }
  function cleanBought(raw) {
    var out = {};
    if (raw.bought) {
      SET.items.forEach(function (item) { if (item.cost && raw.bought[item.id]) out[item.id] = 1; });
      return out;
    }
    // from before things had to be unlocked: whatever they have counts, and everything below it
    SET.shelves.forEach(function (shelf) {
      if (shelf.kept) return;
      var list = wares(shelf), best = -1;
      list.forEach(function (item, i) { if (raw.items && raw.items[item.id] || raw.run && raw.run.bag && raw.run.bag[item.id]) best = i; });
      list.slice(0, best + 1).forEach(function (item) { out[item.id] = 1; });
    });
    return out;
  }
  // a save from before the safe paths gets them now
  function cleanPaths(raw, places) { return writeMap(pave(places, readMap(raw))); }
  // has: says whether the player has a mascot
  function clean(raw, has) {
    var d = fresh();
    if (!raw || typeof raw !== 'object') return d;
    d.machine = raw.machine ? 1 : 0;
    d.items = cleanBag(raw.items);
    d.pack = whole(raw.pack, SET.backpacks.length - 1);
    if (raw.gear) {
      Object.keys(GEAR).forEach(function (what) {
        var n = whole(raw.gear[what], 99);
        // a save from before there was something new in between every two of these: still the same one they bought
        if (n && raw.gearLine !== 2 && what !== 'eats') n = n * 2 - 1;
        d.gear[what] = Math.min(n, GEAR[what].length);
      });
      d.refund = whole(raw.refund, 1e9);
    } else tradeGear(d, raw);
    d.refund += payBack(raw.items) + payBack(raw.run && raw.run.bag);
    d.bought = cleanBought(raw);
    PERKS.forEach(function (p) {
      var n = whole(raw.perks && raw.perks[p.id], p.most);
      if (n) d.perks[p.id] = n;
    });
    d.map = writeMap(readMap(raw.map));
    d.places = cleanPlaces(raw.places);
    d.paths = cleanPaths(raw.paths, d.places);
    d.black = cleanBlack(raw.black);
    d.broken = raw.broken && allBlack(d) ? 1 : 0;
    d.mascot = has(raw.mascot) ? raw.mascot : '';
    d.kit = cleanBag(raw.kit);
    var r = raw.run;
    if (r && typeof r === 'object' && has(r.who)) {
      var bag = cleanBag(r.bag), at = PLACES[r.at] ? r.at : null;
      d.run = {
        who: r.who, x: whole(r.x, SIZE - 1), y: whole(r.y, SIZE - 1), steps: whole(r.steps, 1e9), bag: bag,
        gas: whole(r.gas, maxGas(d)), pizzas: whole(r.pizzas, maxPizzas(d)), hp: Math.max(1, whole(r.hp, 9999)),
        golden: whole(r.golden, 1e9), map: writeMap(readMap(r.map)), places: cleanPlaces(r.places), black: cleanBlack(r.black),
        at: at, paths: '', used: {}, quiet: whole(r.quiet, 1e9), tired: whole(r.tired, 99), wild: null,
        // found, but not picked up yet
        found: (Array.isArray(r.found) ? r.found : []).filter(function (id) { return ITEMS[id]; })
      };
      d.run.paths = cleanPaths(r.paths, d.run.places);
      Object.keys(r.used || {}).forEach(function (k) { if (PLACES[k]) d.run.used[k] = 1; });
      if (r.wild && !at) d.run.wild = { who: whole(r.wild.who, SET.wild.enemies.length - 1), won: r.wild.won ? 1 : 0 };
    }
    return d;
  }

  // leaving home. Takes what's packed out of the inventory
  function embark(d, who, bag) {
    Object.keys(bag).forEach(function (id) { add(d.items, id, -bag[id]); });
    d.run = {
      who: who.id, x: home.x, y: home.y, steps: 0, bag: Object.assign({}, bag),
      gas: maxGas(d), pizzas: maxPizzas(d), hp: maxHealth(who, bag),
      golden: 0, map: writeMap(look(readMap(d.map), home.x, home.y)), places: Object.assign({}, d.places), black: Object.assign({}, d.black),
      at: null, found: [],                  // at: the place they're at the door of, or in
      paths: writeMap(pave(d.places, readMap(d.paths))),
      used: {},                             // the safe havens they already rested in
      tired: 0,                             // see costly
      quiet: 0, wild: null                  // steps since somebody came out of the dark, and who's there now
    };
    return d.run;
  }
  // back home: everything counts from now on. Returns the run
  function bank(d) {
    var run = d.run;
    Object.keys(run.bag).forEach(function (id) { add(d.items, id, run.bag[id]); });
    d.map = run.map;
    d.paths = run.paths;
    d.places = run.places;
    d.black = run.black;
    d.run = null;
    return run;
  }
  function isSafe(run, place) { return (run.places[place.key] || 0) >= place.enemies.length; }
  // place: the haven, which can't be used again on this delivery. Only pizzas give health back.
  // Returns how much there was: { gas, pizzas }
  function rest(d, place) {
    var run = d.run, gas = run.gas, pizzas = run.pizzas;
    function more(now, most) { return Math.min(most, now + Math.round(most * SET.restGives / 100)); }
    run.used[place.key] = 1;
    run.gas = more(gas, maxGas(d));
    run.pizzas = more(pizzas, maxPizzas(d));
    return { gas: run.gas - gas, pizzas: run.pizzas - pizzas };
  }

  window.PIZZA_DELIVERY = {
    SIZE: SIZE, home: home, items: ITEMS, places: PLACES,
    tile: tile, key: key, steps: steps, enemyAt: enemyAt, tierAt: tierAt,
    meets: meets, costly: costly, wildAt: wildAt, pave: pave, eatHeals: eatHeals, walkHeals: walkHeals, fists: fists, shown: shown,
    readMap: readMap, writeMap: writeMap, look: look,
    weight: weight, maxGas: maxGas, maxPizzas: maxPizzas, maxEats: maxEats, leveled: leveled, boosted: boosted, finds: finds, perks: PERKS, usePerk: usePerk, weapons: weapons, having: having, maxHealth: maxHealth,
    wares: wares, gear: GEAR,
    stat: stat, add: add, sells: sells, hitChance: hitChance, critChance: critChance, strike: strike, strikeBack: strikeBack, loot: loot,
    fresh: fresh, clean: clean, embark: embark, bank: bank, isSafe: isSafe, rest: rest, allBlack: allBlack
  };
})();
