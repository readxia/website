/* rojo — the Explorer, the end of pizza clicker
   A first person shooter on an alien spaceship: rooms in a straight line, and a boss in the last one.
   Names, numbers and rooms are in explorer-settings.js. deliverer.js opens this once all four dungeons
   are beaten. Everything is drawn with plain WebGL, out of boxes, balls and tubes made here.

   x is right, y is up and z is forward, deeper into the ship. Meters and seconds.
*/
(function () {
  'use strict';

  var SET = window.PIZZA_SETTINGS && window.PIZZA_SETTINGS.explorer;
  if (!SET) return;
  var WORDS = SET.words, BOSS = SET.boss, sound = window.PIZZA_SOUND;
  var RAD = Math.PI / 180, TURN = 0.07 * RAD;               // the same as the aim trainer, and so the same sensitivity
  var TAN = Math.tan(103 / 2 * RAD) * 9 / 16;               // half the view's height
  var EYE = 1.65, STEP = 0.3, DOOR = 1.4, DOOR_HIGH = 3.1, HALL = 4, HIGH = 5, BOSS_HIGH = 13;
  var SENS_KEY = 'rojo-aim-sensitivity';
  var atBoss = false;            // they got to the last door since the page was opened

  function touchOnly() { return navigator.maxTouchPoints > 0 && window.matchMedia('(pointer: coarse)').matches; }
  function between(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rgb(hex) { return [1, 3, 5].map(function (i) { return parseInt(hex.substr(i, 2), 16) / 255; }); }
  function fill(text, values) {
    return Object.keys(values).reduce(function (t, k) { return t.split('{' + k + '}').join(values[k]); }, text);
  }

  /* ================ the ship: where everything is ================ */
  // solid things are boxes: { x0, x1, z0, z1, high }
  function buildShip() {
    var ship = { rooms: [], solid: [], lights: [], look: [] }, z = 0;
    var list = SET.rooms.concat({ name: BOSS.room, wide: BOSS.wide, long: BOSS.long, color: '#ff4a6a', things: 'boss', waves: [], boss: true });
    function solid(x0, x1, z0, z1, high) { ship.solid.push({ x0: x0, x1: x1, z0: z0, z1: z1, high: high }); }
    // something to look at. shape: box, ball or tube. x, y, z is its middle
    function add(shape, x, y, z, w, h, d, color, glow) { ship.look.push([shape, x, y, z, w, h, d, color, glow || 0]); }
    list.forEach(function (r, i) {
      var high = r.boss ? BOSS_HIGH : HIGH, half = r.wide / 2, room = {
        i: i, name: r.name, z0: z, z1: z + r.long, half: half, high: high, waves: r.waves, strong: r.strong || [], small: r.small || [], boss: !!r.boss, color: rgb(r.color), wave: 0, state: i ? 'waiting' : 'clear'
      };
      // walls. The way in and the way out are gaps in the middle
      solid(-half - 1, -half, room.z0, room.z1, 99);
      solid(half, half + 1, room.z0, room.z1, 99);
      [room.z0, room.z1].forEach(function (at, end) {
        if (!i && !end || r.boss && end) return solid(-half, half, end ? at : at - 1, end ? at + 1 : at, 99);
        var a = end ? at : at - 0.4, b = end ? at + 0.4 : at;
        solid(-half, -DOOR, a, b, 99);
        solid(DOOR, half, a, b, 99);
      });
      furnish(r.things, room, solid, add);
      for (var l = 0, n = r.boss ? 4 : Math.max(1, Math.round(r.long / 11)); l < n; l++) {
        ship.lights.push({ x: r.boss ? (l % 2 ? 9 : -9) : 0, y: high - 0.6, z: z + r.long * (r.boss ? (l < 2 ? 0.25 : 0.7) : (l + 0.5) / n), color: room.color, far: r.boss ? 26 : 15 });
        if (!r.boss) add('box', 0, high - 0.06, z + r.long * (l + 0.5) / n, Math.min(6, half), 0.1, 0.5, room.color, 1);
      }
      if (!r.boss) {
        // the hall to the next room
        solid(-DOOR - 1, -DOOR, room.z1, room.z1 + HALL, 99);
        solid(DOOR, DOOR + 1, room.z1, room.z1 + HALL, 99);
        ship.lights.push({ x: 0, y: 2.6, z: room.z1 + HALL / 2, color: [0.5, 0.6, 0.8], far: 6 });
        room.door = { x0: -DOOR, x1: DOOR, z0: room.z1, z1: room.z1 + 0.4, high: 99, open: 0, opening: false, shut: true };
      }
      ship.rooms.push(room);
      z += r.long + HALL;
    });
    return ship;
  }
  function furnish(kind, room, solid, add) {
    var h = room.half, z = room.z0, long = room.z1 - room.z0;
    // a solid box with a colored edge
    function crate(x, at, w, d, high, color) {
      solid(x - w / 2, x + w / 2, z + at - d / 2, z + at + d / 2, high);
      add('box', x, high / 2, z + at, w, high, d, color);
      add('box', x, high - 0.12, z + at, w + 0.05, 0.1, d + 0.05, [0.12, 0.12, 0.15]);
    }
    var side, n;
    if (kind === 'crates') {
      [[-4.5, 7, 2.2, 2.2, 1.7], [4, 9, 2.4, 1.8, 1.2], [-1.5, 14, 2, 2, 1.6], [5.5, 17, 2.2, 2.6, 1.7], [-5.8, 18, 1.8, 1.8, 1.2]].forEach(function (c, i) {
        crate(c[0], c[1], c[2], c[3], c[4], i % 2 ? [0.42, 0.3, 0.18] : [0.24, 0.33, 0.38]);
        add('box', c[0], c[4] / 2, z + c[1], c[2] + 0.04, 0.25, c[3] + 0.04, [0.75, 0.55, 0.15]);
      });
    } else if (kind === 'pods') {
      for (side = -1; side <= 1; side += 2) for (n = 0; n < 5; n++) {
        var pz = 4 + n * 5;
        solid(side > 0 ? h - 1.6 : -h, side > 0 ? h : -h + 1.6, z + pz - 0.9, z + pz + 0.9, 3);
        add('tube', side * (h - 0.85), 1.5, z + pz, 1.7, 3, 1.7, [0.2, 0.24, 0.3]);
        add('tube', side * (h - 0.9), 1.5, z + pz, 1.74, 1.9, 1.74, (n + side) % 3 ? [0.2, 0.6, 0.8] : [0.7, 0.15, 0.15], 0.55);
      }
      crate(0, 11, 1.6, 4, 1.1, [0.26, 0.28, 0.34]);
      crate(0, 20, 1.6, 4, 1.1, [0.26, 0.28, 0.34]);
    } else if (kind === 'tables') {
      [[-4, 8], [4, 8], [-4, 16.5], [4, 16.5]].forEach(function (t) {
        solid(t[0] - 1.1, t[0] + 1.1, z + t[1] - 2.3, z + t[1] + 2.3, 0.95);
        add('box', t[0], 0.88, z + t[1], 2.2, 0.14, 4.6, [0.5, 0.5, 0.55]);
        [-1.9, 1.9].forEach(function (d) { add('box', t[0], 0.4, z + t[1] + d, 1.4, 0.8, 0.2, [0.2, 0.2, 0.24]); });
        // somebody ordered here too
        [-1.2, 0.9].forEach(function (d, i) {
          add('tube', t[0] + (i ? 0.4 : -0.35), 0.98, z + t[1] + d, 0.85, 0.05, 0.85, [0.8, 0.52, 0.22]);
          add('tube', t[0] + (i ? 0.4 : -0.35), 1.0, z + t[1] + d, 0.7, 0.05, 0.7, [0.45, 0.75, 0.2], 0.3);
        });
      });
      add('box', 0, 1.1, room.z0 + 0.6 + 21, 0.01, 0.01, 0.01, [0, 0, 0]);
    } else if (kind === 'tanks') {
      [[-5, 7], [5, 7], [0, 13], [-5, 20], [5, 20]].forEach(function (t, i) {
        solid(t[0] - 0.95, t[0] + 0.95, z + t[1] - 0.95, z + t[1] + 0.95, HIGH);
        add('tube', t[0], 0.35, z + t[1], 2.2, 0.7, 2.2, [0.2, 0.22, 0.26]);
        add('tube', t[0], HIGH - 0.5, z + t[1], 2.2, 1, 2.2, [0.2, 0.22, 0.26]);
        add('tube', t[0], 2.35, z + t[1], 1.8, 3.4, 1.8, i % 2 ? [0.15, 0.6, 0.25] : [0.2, 0.75, 0.35], 0.6);
        add('ball', t[0], 2.2, z + t[1], 1.95, 1.2, 1.95, [0.05, 0.2, 0.1], 0.2);
      });
      crate(-7.6, 13.5, 1.6, 5, 1.05, [0.45, 0.48, 0.5]);
      crate(7.6, 13.5, 1.6, 5, 1.05, [0.45, 0.48, 0.5]);
    } else if (kind === 'eggs') {
      [[-6, 6], [5, 8], [-3, 13], [6.5, 16], [0.5, 19.5], [-7, 20], [5, 25], [-4, 26]].forEach(function (e, i) {
        solid(e[0] - 0.75, e[0] + 0.75, z + e[1] - 0.75, z + e[1] + 0.75, 1.65);
        add('ball', e[0], 0.8, z + e[1], 1.7, 1.95, 1.7, [0.5, 0.25, 0.5], 0.12);
        add('ball', e[0], 1.08, z + e[1], 1.25, 1.45, 1.25, i % 2 ? [0.9, 0.4, 0.8] : [0.75, 0.9, 0.3], 0.5);
        add('ball', e[0] + 0.3, 0.02, z + e[1], 3.6, 0.08, 3.2, [0.35, 0.12, 0.35], 0.2);
      });
    } else if (kind === 'engines') {
      [[-5.5, 11], [5.5, 11], [-5.5, 23], [5.5, 23]].forEach(function (t) {
        solid(t[0] - 1.7, t[0] + 1.7, z + t[1] - 2.6, z + t[1] + 2.6, HIGH);
        add('box', t[0], 1.1, z + t[1], 3.4, 2.2, 5.2, [0.25, 0.24, 0.27]);
        add('box', t[0], 2.6, z + t[1], 2.6, 0.9, 4.4, [1, 0.42, 0.12], 0.9);
        add('box', t[0], 4, z + t[1], 3.4, 2, 5.2, [0.25, 0.24, 0.27]);
      });
      crate(0, 17, 2, 2, 1.2, [0.5, 0.35, 0.15]);
    } else if (kind === 'boss') {
      // floor to ceiling, so nothing gets over them
      room.pillars = [[-10, 9], [10, 9], [-4, 14], [4, 14], [-11, 20], [11, 20]].map(function (p) {
        solid(p[0] - 1.15, p[0] + 1.15, z + p[1] - 1.15, z + p[1] + 1.15, 99);
        add('box', p[0], BOSS_HIGH / 2, z + p[1], 2.3, BOSS_HIGH, 2.3, [0.34, 0.36, 0.42]);
        [0.3, 3.4, 9].forEach(function (y) { add('box', p[0], y, z + p[1], 2.6, 0.5, 2.6, [0.16, 0.17, 0.2]); });
        add('box', p[0], 2, z + p[1], 2.36, 0.18, 2.36, [0.3, 0.9, 1], 0.9);
        return { x: p[0], z: z + p[1] };
      });
      for (n = 0; n < 26; n++) {
        var a = n * 2.4, far = 5 + n % 5 * 1.4;
        add('ball', Math.sin(a) * far, 0, z + long - 6 + Math.cos(a) * far * 0.5, 3 + n % 3, 0.5 + n % 4 * 0.35, 2.6 + n % 2, [0.32, 0.1, 0.2], 0.1);
      }
    }
    // pipes along both walls
    if (kind !== 'boss') for (side = -1; side <= 1; side += 2) {
      add('box', side * (h - 0.12), room.high - 0.7, z + long / 2, 0.24, 0.24, long, [0.32, 0.22, 0.14]);
      add('box', side * (h - 0.05), 0.15, z + long / 2, 0.1, 0.3, long, [0.1, 0.1, 0.12]);
      add('box', side * (h - 0.02), 1.5, z + long / 2, 0.06, 0.07, long, room.color, 0.8);
    }
  }

  /* ================ the fight. Knows nothing about drawing or keys ================ */
  /* input: { x, z: -1 to 1, sprint, jump, use, reload }. on(what, data) says when something happens:
     shot, hit, kill, hurt, die, reload, reloaded, room, wave, clear, door, charge, beam, tiny, dig, burst, pack, heal, step, win */
  function newGame(on, fromBoss) {
    var ship = buildShip(), last = ship.rooms[ship.rooms.length - 1];
    var G = {
      ship: ship, room: 0, x: 0, y: 0, z: 3, up: 0, grounded: true, yaw: 0, pitch: 0, bob: 0, moving: 0, ammo: SET.magazine, reloading: 0, cooldown: 0, sinceShot: 9,
      lives: SET.lives, spot: { x: 0, z: 3 }, still: 0, safe: 0, time: 0, aliens: [], over: '', boss: null, stats: { shots: 0, heads: 0, landed: 0, kills: 0 }, drops: []
    };
    if (fromBoss) {
      G.room = last.i - 1;
      G.x = 0;
      G.z = ship.rooms[G.room].z1 - 3;
      ship.rooms.forEach(function (r) { if (!r.boss) { r.state = 'clear'; r.wave = r.waves.length; } });
    }

    function walls() {
      return ship.solid.concat(ship.rooms.filter(function (r) { return r.door && r.door.shut; }).map(function (r) { return r.door; }));
    }
    var solid = walls();
    // y is how high the feet are, and up is how fast they're going up. This is what's under them
    function ground(p, size) {
      return solid.reduce(function (top, b) {
        if (b.high > 50 || b.high > p.y + STEP || b.high < top) return top;
        var dx = p.x - clamp(p.x, b.x0, b.x1), dz = p.z - clamp(p.z, b.z0, b.z1);
        return dx * dx + dz * dz < size * size ? b.high : top;
      }, 0);
    }
    // one step of jumping or falling. Returns whether they're standing on something
    function fall(p, dt, size) {
      var floor = ground(p, size);
      p.up -= SET.gravity * dt;
      p.y += p.up * dt;
      if (p.y > floor) return false;
      p.y = Math.min(floor, p.y - p.up * dt + 7 * dt);        // the last bit onto something goes smoothly
      p.up = 0;
      return true;
    }
    function leap(high) { return Math.sqrt(2 * SET.gravity * high); }
    // keeps a circle out of everything solid that it isn't on top of
    function push(p, size) {
      for (var i = 0; i < solid.length; i++) {
        var b = solid[i], nx = clamp(p.x, b.x0, b.x1), nz = clamp(p.z, b.z0, b.z1), dx = p.x - nx, dz = p.z - nz, d = dx * dx + dz * dz;
        if (d >= size * size || p.y >= b.high - STEP) continue;
        if (d > 1e-9) { d = Math.sqrt(d); p.x = nx + dx / d * size; p.z = nz + dz / d * size; continue; }
        var out = [p.x - b.x0, b.x1 - p.x, p.z - b.z0, b.z1 - p.z], least = out.indexOf(Math.min.apply(null, out));
        if (least === 0) p.x = b.x0 - size; else if (least === 1) p.x = b.x1 + size; else if (least === 2) p.z = b.z0 - size; else p.z = b.z1 + size;
      }
    }
    // how far along a line something solid is, or Infinity. from and dir have x, y, z. grow makes everything thicker
    function wallAt(from, dir, grow, only) {
      var best = Infinity;
      (only || solid).forEach(function (b) {
        var g = grow || 0, a = 0, z = Infinity;
        var ok = [[from.x, dir.x, b.x0 - g, b.x1 + g], [from.y, dir.y, -1, b.high], [from.z, dir.z, b.z0 - g, b.z1 + g]].every(function (s) {
          if (Math.abs(s[1]) < 1e-9) return s[0] > s[2] && s[0] < s[3];
          var t1 = (s[2] - s[0]) / s[1], t2 = (s[3] - s[0]) / s[1];
          a = Math.max(a, Math.min(t1, t2));
          z = Math.min(z, Math.max(t1, t2));
          return a < z;
        });
        if (ok && a < best) { best = a; wallAt.hit = b; }
      });
      return best;
    }
    function ballAt(from, dir, c, size) {
      var x = c.x - from.x, y = c.y - from.y, z = c.z - from.z, along = x * dir.x + y * dir.y + z * dir.z;
      if (along < 0) return Infinity;
      var off = x * x + y * y + z * z - along * along;
      return off > size * size ? Infinity : along - Math.sqrt(size * size - off);
    }
    function aim() { return { x: Math.sin(G.yaw) * Math.cos(G.pitch), y: Math.sin(G.pitch), z: Math.cos(G.yaw) * Math.cos(G.pitch) }; }
    G.aim = aim;

    /* ---------------- aliens ---------------- */
    // type: alien, small, strong or tiny (the boss's little ones). drop: how high it falls from. dig: seconds until it comes up through the floor
    function alien(x, z, type, drop, dig) {
      var kind = SET[type], tiny = type === 'tiny' || type === 'small';
      return {
        x: x, z: z, y: drop || 0, up: 0, yaw: Math.PI, tiny: tiny, strong: type === 'strong', size: tiny ? kind.size : (kind.size || 1) * between(0.95, 1.08), kind: kind, health: kind.health,
        speed: between(kind.speed[0], kind.speed[1]), state: dig ? 'digging' : drop ? 'falling' : 'asleep', wait: dig || 0, step: Math.random() * 6, flash: 0, dead: 0, tint: Math.random()
      };
    }
    // where its head is. The drawing uses it too, so what you see is what you hit
    G.headOf = function (a) {
      var lean = 0.42 * a.size;
      return { x: a.x + Math.sin(a.yaw) * lean, y: a.y + 1.62 * a.size, z: a.z + Math.cos(a.yaw) * lean, size: 0.27 * a.size * (a.kind.head || 1) };
    };
    function free(x, z) { return !solid.some(function (b) { return x > b.x0 - 0.7 && x < b.x1 + 0.7 && z > b.z0 - 0.7 && z < b.z1 + 0.7; }); }
    // a free place in a room, some meters away from a point. far: [closest, farthest]
    function spot(room, from, far) {
      for (var i = 0, p; i < 200; i++) {
        var turn = Math.random() * Math.PI * 2, d = between(far[0], far[1] + i * 0.05);
        p = { x: from.x + Math.sin(turn) * d, z: from.z + Math.cos(turn) * d };
        if (Math.abs(p.x) > room.half - 1.2 || p.z < room.z0 + 0.9 || p.z > room.z1 - 1.5) continue;
        if (G.boss && Math.hypot(p.x - G.boss.x, p.z - G.boss.z) < 6) continue;
        if (free(p.x, p.z) && Math.hypot(p.x - from.x, p.z - from.z) >= far[0] * 0.9 && !G.aliens.some(function (a) { return !a.dead && Math.hypot(a.x - p.x, a.z - p.z) < 1.4; })) return p;
      }
      return { x: 0, z: (room.z0 + room.z1) / 2 };
    }
    function fillRoom(room) {
      if (room.boss) { G.boss = newBoss(room); return; }
      wave(room).forEach(function (type) { var p = spot(room, { x: 0, z: room.z0 }, SET.firstWave); G.aliens.push(alien(p.x, p.z, type)); });
    }
    // who's in this wave
    function wave(room) {
      var all = [];
      for (var n = 0; n < room.waves[room.wave]; n++) all.push(n < (room.small[room.wave] || 0) ? 'small' : 'alien');
      for (n = 0; n < (room.strong[room.wave] || 0); n++) all.push('strong');
      return all;
    }
    // staying in one place: they come up right under the player
    function camping(room, dt) {
      var C = SET.camping;
      if (Math.hypot(G.x - G.spot.x, G.z - G.spot.z) > C.meters || room.state !== 'fighting' || G.boss && G.boss.dead) { G.spot = { x: G.x, z: G.z }; G.still = 0; return; }
      G.still += dt;
      if (G.still < C.seconds) return;
      G.still = C.seconds - C.again;
      if (alive() >= C.most) return;
      var p = free(G.x, G.z) ? G : spot(room, G, [0.4, 1.8]);
      G.aliens.push(alien(p.x, p.z, 'alien', 0, C.warning));
      on('dig', true);
    }
    function alive() { return G.aliens.filter(function (a) { return !a.dead; }).length; }
    G.alive = alive;
    function count(type) { return G.aliens.filter(function (a) { return !a.dead && a[type]; }).length; }
    G.left = function () {
      var r = ship.rooms[G.room];
      return alive() + r.waves.concat(r.strong).reduce(function (all, much, n) { return all + (n % r.waves.length > r.wave ? much : 0); }, 0);
    };

    function moveAlien(a, dt) {
      a.flash = Math.max(0, a.flash - dt * 6);
      // still under the floor, and then up
      if (a.state === 'digging') {
        a.y = -2.2 * a.size;
        a.wait -= dt;
        if (a.wait > 0) return;
        a.state = 'rising';
        on('burst', a);
        if (Math.hypot(G.x - a.x, G.z - a.z) < SET.camping.hitsWithin && G.y < 0.8) hurt(a);
      }
      if (a.state === 'rising' && !a.dead) {
        a.y = Math.min(0, a.y + dt * 7);
        a.yaw = Math.atan2(G.x - a.x, G.z - a.z);
        if (a.y === 0) { a.state = 'chasing'; a.up = 0; }
        return;
      }
      var size = a.tiny ? 0.25 : 0.38, standing = fall(a, dt, size * 0.7);
      if (a.dead) { a.dead += dt; return; }
      if (a.state === 'falling') { if (standing) a.state = 'chasing'; return; }
      if (a.state === 'asleep') { a.step += dt * 1.5; return; }
      if (Math.hypot(G.x - a.x, G.z - a.z) < 0.01) a.z += 0.02;          // it came up exactly under the player
      var dx = G.x - a.x, dz = G.z - a.z, d = Math.hypot(dx, dz) || 1e-6, reach = a.kind.reach, above = G.y - a.y, level = Math.abs(above) < 1.5;
      if (a.state === 'swinging') {
        a.wait -= dt;
        if (a.wait <= 0) {
          if (d < reach + 0.35 && level) hurt(a);
          a.state = 'resting';
          a.wait = a.kind.rest;
        }
      } else if (a.state === 'resting') {
        a.wait -= dt;
        if (a.wait <= 0) a.state = 'chasing';
      } else if (d < reach && level) { a.state = 'swinging'; a.wait = a.kind.windUp; }
      // up there isn't safe: they jump after the player
      if (a.state === 'chasing' && standing && above > 0.6 && d < 3 && G.grounded) a.up = leap(above + 0.4);
      // a little step forward while it swings
      var speed = a.state === 'chasing' ? a.speed : a.state === 'swinging' ? 1.2 : 0;
      var to = { x: dx / d, z: dz / d };
      if (a.state === 'chasing' && d > 1.5 && a.y < 0.3) {
        // something in the way: head for the corner that's the shortest way around
        var from = { x: a.x, y: 0.4, z: a.z }, block = wallAt(from, { x: to.x, y: 0, z: to.z }, 0.35);
        if (block < d - 0.8) {
          var b = wallAt.hit, best = Infinity, g = 0.75;
          var corners = [[b.x0 - g, b.z0 - g], [b.x1 + g, b.z0 - g], [b.x1 + g, b.z1 + g], [b.x0 - g, b.z1 + g]].map(function (c) {
            return { x: c[0], z: c[1], ok: free2(c[0], c[1]), left: clear(c[0], c[1], G.x, G.z, b) ? Math.hypot(G.x - c[0], G.z - c[1]) : Infinity };
          });
          // from a corner that can't see the player: on along the box to the next one that can
          for (var turns = 0; turns < 2; turns++) corners.forEach(function (c, n) {
            [corners[(n + 1) % 4], corners[(n + 3) % 4]].forEach(function (o) { if (o.ok) c.left = Math.min(c.left, o.left + Math.hypot(c.x - o.x, c.z - o.z)); });
          });
          corners.forEach(function (c) {
            var cd = Math.hypot(c.x - a.x, c.z - a.z);
            if (cd < 0.3 || !c.ok || !clear(a.x, a.z, c.x, c.z, b)) return;
            if (cd + c.left < best) { best = cd + c.left; to = { x: (c.x - a.x) / cd, z: (c.z - a.z) / cd }; }
          });
        }
      }
      // not all in one pile
      G.aliens.forEach(function (o) {
        if (o === a || o.dead || Math.abs(o.y - a.y) > 1.5) return;
        var ox = a.x - o.x, oz = a.z - o.z, od = Math.hypot(ox, oz) || 0.01, room = (a.tiny || o.tiny) ? 0.7 : 1.05;
        if (od < room) { a.x += ox / od * (room - od) * 0.3; a.z += oz / od * (room - od) * 0.3; }
      });
      a.x += to.x * speed * dt;
      a.z += to.z * speed * dt;
      if (d < 0.75 && level) { a.x -= dx / d * (0.75 - d); a.z -= dz / d * (0.75 - d); }
      push(a, size);
      a.step += speed * dt * 2.4 / a.size;
      var want = Math.atan2(speed && a.state === 'chasing' ? to.x : dx, speed && a.state === 'chasing' ? to.z : dz);
      var turn = Math.atan2(Math.sin(want - a.yaw), Math.cos(want - a.yaw));
      a.yaw += clamp(turn, -9 * dt, 9 * dt);
    }
    // whether b isn't in between
    function clear(x, z, x2, z2, b) {
      var d = Math.hypot(x2 - x, z2 - z) || 1e-6;
      return wallAt({ x: x, y: 0.4, z: z }, { x: (x2 - x) / d, y: 0, z: (z2 - z) / d }, 0.3, [b]) >= d - 0.05;
    }
    function free2(x, z) { return !solid.some(function (b) { return x > b.x0 - 0.2 && x < b.x1 + 0.2 && z > b.z0 - 0.2 && z < b.z1 + 0.2; }); }

    function hurt(from, much) {
      if (G.safe > 0 || G.over) return;
      G.safe = SET.safeAfterHit;
      G.lives = Math.max(0, G.lives - (much || 1));
      on('hurt', from);
      if (!G.lives) { G.over = 'dead'; on('die'); }
    }

    /* ---------------- the boss ---------------- */
    function newBoss(room) {
      return { room: room, x: 0, z: room.z1 - 7, health: BOSS.health, awake: false, sway: 0, beam: BOSS.firstBeam, mode: 'calm', left: 0, tiny: 4, births: 0, kills: 0, floor: BOSS.floorEvery, flash: 0, dead: 0, target: { x: 0, y: 1, z: 0 }, end: null, open: 0 };
    }
    G.bossHead = function () {
      var b = G.boss, calm = b.mode === 'calm' ? 1 : 0.35;
      return { x: b.x + Math.sin(b.sway * 0.8) * 2.2 * calm, y: 6.6 + Math.sin(b.sway * 1.3) * 0.5 - Math.min(6, b.dead * b.dead * 1.6), z: b.z - 2.6, size: 1.45 };
    };
    function moveBoss(b, dt) {
      b.flash = Math.max(0, b.flash - dt * 7);
      if (b.dead) { b.dead += dt; if (b.dead > 4.5 && !G.over) { G.over = 'won'; on('win'); } return; }
      if (!b.awake) return;
      b.sway += dt;
      b.open = Math.max(0, b.open - dt * 3);
      var hurry = 1 + 0.35 * (1 - b.health / BOSS.health);
      // the little ones
      b.tiny -= dt * hurry;
      if (b.tiny <= 0) {
        b.tiny = BOSS.tinyEvery;
        b.open = 1;
        var room = BOSS.mostTinies - count('tiny');
        for (var n = 0; n < Math.min(BOSS.tinies, room); n++) G.aliens.push(alien(between(-6, 6), b.z - between(4, 6), 'tiny', 2.5));
        if (++b.births % BOSS.strongEvery === 0 && count('strong') < BOSS.mostStrong) G.aliens.push(alien(between(-3, 3), b.z - 6, 'strong', 2.5));
        if (room > 0) on('tiny');
      }
      // and through the floor, around the player
      b.floor -= dt * hurry;
      if (b.floor <= 0) {
        b.floor = BOSS.floorEvery;
        for (n = 0; n < BOSS.floor && alive() < SET.camping.most; n++) { var p = spot(b.room, G, [2.5, 5]); G.aliens.push(alien(p.x, p.z, 'alien', 0, SET.camping.warning)); }
        if (n) on('dig');
      }
      var head = G.bossHead();
      if (b.mode === 'calm') {
        b.beam -= dt * hurry;
        if (b.beam <= 0) { b.mode = 'charging'; b.left = BOSS.charge; b.target = { x: G.x, y: 1.1, z: G.z }; on('charge'); }
        return;
      }
      b.left -= dt;
      var dx = G.x - b.target.x, dz = G.z - b.target.z, d = Math.hypot(dx, dz), move = (b.mode === 'charging' ? 14 : BOSS.beamSpeed) * dt;
      if (d > move) { b.target.x += dx / d * move; b.target.z += dz / d * move; } else { b.target.x = G.x; b.target.z = G.z; }
      var to = { x: b.target.x - head.x, y: 0.1 - head.y, z: b.target.z - head.z }, len = Math.hypot(to.x, to.y, to.z);
      to = { x: to.x / len, y: to.y / len, z: to.z / len };
      var stop = Math.min(len, wallAt(head, to, 0));
      b.end = { x: head.x + to.x * stop, y: head.y + to.y * stop, z: head.z + to.z * stop };
      if (b.mode === 'charging') {
        if (b.left <= 0) { b.mode = 'beam'; b.left = BOSS.beamLasts; b.burned = false; on('beam'); }
      } else {
        if (!b.burned && !G.safe && stop > len - 0.05 && d < 1.1 && G.seen()) { b.burned = true; hurt(b, BOSS.beamHit); }     // once for every beam
        if (b.left <= 0) { b.mode = 'calm'; b.beam = BOSS.beamEvery; b.end = null; }
      }
    }
    // whether the boss can see the player, or a pillar is in between
    G.seen = function () {
      var h = G.bossHead(), x = G.x - h.x, y = G.y + 1.1 - h.y, z = G.z - h.z, len = Math.hypot(x, y, z);
      return wallAt(h, { x: x / len, y: y / len, z: z / len }, 0) > len;
    };

    /* ---------------- shooting ---------------- */
    G.shoot = function () {
      if (G.over || G.cooldown > 0 || G.reloading > 0) return false;
      if (!G.ammo) { G.reload(); return false; }
      G.ammo--;
      G.cooldown = 1 / SET.shotsPerSecond;
      G.sinceShot = 0;
      G.stats.shots++;
      var from = { x: G.x, y: G.y + EYE, z: G.z }, dir = aim(), far = wallAt(from, dir, 0), got = null, head = false;
      if (dir.y < 0) far = Math.min(far, -from.y / dir.y);
      if (dir.y > 0) far = Math.min(far, (ship.rooms[G.room].high - from.y) / dir.y);
      G.aliens.forEach(function (a) {
        if (a.dead || a.state === 'digging') return;
        var h = G.headOf(a), t = ballAt(from, dir, h, h.size);
        if (t < far) { far = t; got = a; head = true; }
        [[0.62, 0.36], [1.12, 0.38]].forEach(function (b) {
          t = ballAt(from, dir, { x: a.x + Math.sin(a.yaw) * 0.1, y: a.y + b[0] * a.size, z: a.z + Math.cos(a.yaw) * 0.1 }, b[1] * a.size);
          if (t < far) { far = t; got = a; head = false; }
        });
      });
      var b = G.boss, armor = false;
      if (b && !b.dead) {
        var bh = G.bossHead(), t = ballAt(from, dir, bh, bh.size);
        if (t < far) { far = t; got = b; head = true; }
        [[3, 3.1], [1, 3.6]].forEach(function (p) {
          t = ballAt(from, dir, { x: b.x, y: p[0], z: b.z }, p[1]);
          if (t < far) { far = t; got = null; armor = true; }
        });
      }
      var end = { x: from.x + dir.x * far, y: from.y + dir.y * far, z: from.z + dir.z * far };
      on('shot', { end: end, got: got, head: head, armor: armor && !got });
      if (got) {
        G.stats.landed++;
        if (head) G.stats.heads++;
        got.flash = 1;
        if (got === b) {
          if (!b.awake) wake();
          b.health = Math.max(0, b.health - 1);
          on('hit', { head: true, boss: true });
          if (!b.health) {
            b.dead = 0.001;
            b.mode = 'calm';
            b.end = null;
            G.aliens = G.aliens.filter(function (a) { return a.state !== 'digging'; });
            G.aliens.forEach(function (a) { if (!a.dead) a.dead = 0.001; });
            on('bossdead');
          }
        } else {
          got.health -= head ? SET.headShot : got.kind.bodyShot || SET.bodyShot;
          wake();
          on('hit', { head: head });
          if (got.health <= 0) { got.dead = 0.001; got.fell = head; G.stats.kills++; on('kill', got); bossPack(got); }
        }
      }
      if (!G.ammo) G.reload();
      return true;
    };
    G.reload = function () {
      if (G.reloading > 0 || G.ammo === SET.magazine || G.over) return;
      G.reloading = SET.reloadSeconds;
      on('reload');
    };
    function wake() {
      G.aliens.forEach(function (a) { if (a.state === 'asleep') a.state = 'chasing'; });
      if (G.boss) G.boss.awake = true;
    }

    /* ---------------- doors and rooms ---------------- */
    // the door they could open right now
    G.door = function () {
      var r = ship.rooms[G.room];
      return r.door && r.state === 'clear' && !r.door.opening && G.z > r.z1 - 2.6 && Math.abs(G.x) < 2.6 ? r.door : null;
    };
    function rooms() {
      var r = ship.rooms[G.room], next = ship.rooms[G.room + 1];
      // stepping into the next one shuts the door behind them
      if (next && G.z > next.z0 + 1.2) {
        G.room++;
        r.door.shut = true;
        r.door.opening = false;
        r = next;
        G.drops = [];
        r.state = 'fighting';
        solid = walls().concat({ x0: -DOOR, x1: DOOR, z0: r.z0 - 0.4, z1: r.z0, high: 99 });
        r.shut = true;
        wake();
        on('room', r);
      }
      if (r.state !== 'fighting' || r.boss || alive() > (r.wave < r.waves.length - 1 ? SET.nextWaveAt : 0)) return;
      r.wave++;
      if (r.wave < r.waves.length) {
        wave(r).forEach(function (type, n) {
          var p = spot(r, G, SET.laterWaves);
          G.aliens.push(n % 2 ? alien(p.x, p.z, type, 0, SET.camping.warning + n * 0.15) : alien(p.x, p.z, type, r.high + n * 0.9));
        });
        on('wave');
      } else {
        r.state = 'clear';
        // the last one to die drops a health pack
        var fell = G.aliens.reduce(function (a, b) { return b.dead && (!a || b.dead < a.dead) ? b : a; }, null);
        if (fell) drop(fell);
        on('clear', r);
      }
    }
    function drop(a) { if (SET.pack.heals) G.drops.push({ x: a.x, y: Math.max(0, a.y) + 0.5, z: a.z, up: 0 }); }
    // in the boss fight every so many of them drop one too
    function bossPack(a) {
      var b = G.boss;
      if (!b || b.dead || !BOSS.packEvery || ++b.kills % BOSS.packEvery) return;
      // never so close to her that they can't get to it
      var x = a.x - b.x, z = a.z - b.z, d = Math.hypot(x, z) || 1, far = Math.max(d, 5.5);
      drop({ x: b.x + x / d * far, y: a.y, z: b.z + z / d * far });
      if (SET.pack.heals) on('pack');
    }
    // health packs: walk over one to take it. With all their lives they leave it lying there
    function packs(dt) {
      G.fullPack = false;
      G.drops = G.drops.filter(function (p) {
        fall(p, dt, 0.2);
        if (Math.hypot(G.x - p.x, G.z - p.z) > SET.pack.reach || Math.abs(G.y - p.y) > 1.9) return true;
        if (G.lives >= SET.lives) { G.fullPack = true; return true; }
        G.lives = Math.min(SET.lives, G.lives + SET.pack.heals);
        on('heal', p);
        return false;
      });
    }

    /* ---------------- one small step in time ---------------- */
    G.step = function (dt, input) {
      G.time += dt;
      G.cooldown = Math.max(0, G.cooldown - dt);
      G.sinceShot += dt;
      G.safe = Math.max(0, G.safe - dt);
      if (G.reloading > 0) {
        G.reloading -= dt;
        if (G.reloading <= 0) { G.reloading = 0; G.ammo = SET.magazine; on('reloaded'); }
      }
      if (!G.over) {
        if (input.reload) G.reload();
        var x = input.x, z = input.z, much = Math.hypot(x, z);
        if (much > 1) { x /= much; z /= much; much = 1; }
        // no sprinting while shooting
        var speed = input.sprint && z > -0.1 && G.sinceShot > 0.3 ? SET.sprint : SET.walk;
        G.moving += (much * speed - G.moving) * Math.min(1, dt * 12);
        G.sprinting = much > 0.1 && speed === SET.sprint;
        G.x += (x * Math.cos(G.yaw) + z * Math.sin(G.yaw)) * speed * dt;
        G.z += (z * Math.cos(G.yaw) - x * Math.sin(G.yaw)) * speed * dt;
        if (G.grounded) {
          var stride = Math.floor(G.bob / Math.PI);
          G.bob += G.moving * dt * 1.9;
          // a foot comes down every time the view is at its lowest
          if (Math.floor(G.bob / Math.PI) > stride && much > 0.1) on('step', stride % 2);
        }
        if (G.boss && !G.boss.dead) {      // not through her
          var bx = G.x - G.boss.x, bz = G.z - G.boss.z, bd = Math.hypot(bx, bz);
          if (bd < 5) { G.x = G.boss.x + bx / bd * 5; G.z = G.boss.z + bz / bd * 5; }
        }
        if (input.jump && G.grounded) { G.up = leap(SET.jump); on('jump'); }
        var before = G.up, was = G.grounded;
        G.grounded = fall(G, dt, 0.25);
        if (G.grounded && !was && before < -3) on('land');
        // not through the ceiling. It's lower in a doorway and in the halls
        var here = ship.rooms[G.room], top = (Math.abs(G.x) < DOOR && (G.z > here.z1 - 0.3 || G.z < here.z0 + 0.3) ? DOOR_HIGH : here.high) - EYE - 0.2;
        if (G.y > top) { G.y = top; G.up = Math.min(0, G.up); }
        push(G, 0.35);
        var door = G.door();
        if (door && input.use) {
          door.opening = true;
          fillRoom(ship.rooms[G.room + 1]);
          on('door');
        }
        rooms();
        packs(dt);
        camping(ship.rooms[G.room], dt);
      }
      ship.rooms.forEach(function (r) {
        var d = r.door;
        if (!d) return;
        d.open = clamp(d.open + (d.opening ? dt * 1.8 : -dt * 4), 0, 1);
        if (d.opening && d.shut && d.open > 0.7) { d.shut = false; solid = walls().concat(ship.rooms.filter(function (o) { return o.shut; }).map(function (o) { return { x0: -DOOR, x1: DOOR, z0: o.z0 - 0.4, z1: o.z0, high: 99 }; })); }
      });
      if (G.over !== 'dead') {
        G.aliens.forEach(function (a) { moveAlien(a, dt); });
        G.aliens = G.aliens.filter(function (a) { return a.dead < 6; });
        if (G.boss) moveBoss(G.boss, dt);
      }
    };
    return G;
  }

  /* ================ drawing: a small WebGL engine ================ */
  /* matrices are 16 numbers, column by column */
  function mul(a, b) {
    var o = [], x, y, z, w;
    for (var c = 0; c < 16; c += 4) {
      x = b[c]; y = b[c + 1]; z = b[c + 2]; w = b[c + 3];
      o.push(a[0] * x + a[4] * y + a[8] * z + a[12] * w, a[1] * x + a[5] * y + a[9] * z + a[13] * w, a[2] * x + a[6] * y + a[10] * z + a[14] * w, a[3] * x + a[7] * y + a[11] * z + a[15] * w);
    }
    return o;
  }
  // moved to x, y, z, then turned: around y first, then x, then z
  function place(x, y, z, ry, rx, rz) {
    var a = Math.cos(ry || 0), b = Math.sin(ry || 0), c = Math.cos(rx || 0), d = Math.sin(rx || 0), e = Math.cos(rz || 0), f = Math.sin(rz || 0);
    return [
      a * e + b * d * f, c * f, -b * e + a * d * f, 0,
      -a * f + b * d * e, c * e, b * f + a * d * e, 0,
      b * c, -d, a * c, 0,
      x, y, z, 1
    ];
  }
  // aX, aY, aZ are the three directions of a part with its place in their last numbers, aSize is its size and how white it is
  var VERTEX = 'attribute vec3 aPos,aNor;attribute vec4 aCol,aX,aY,aZ,aSize;uniform mat4 uView;varying vec3 vPos,vNor;varying vec4 vCol;varying float vWhite;' +
    'void main(){mat3 m=mat3(aX.xyz,aY.xyz,aZ.xyz);vPos=m*(aPos*aSize.xyz)+vec3(aX.w,aY.w,aZ.w);vNor=m*(aNor/aSize.xyz);vCol=aCol;vWhite=aSize.w;gl_Position=uView*vec4(vPos,1.);}';
  var FRAGMENT = 'precision highp float;varying vec3 vPos,vNor;varying vec4 vCol;varying float vWhite;uniform vec3 uEye,uAim;uniform float uFlash,uAlpha,uPanels;' +
    'uniform vec4 uLight[6];uniform vec3 uTint[6];' +
    'float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}' +
    'void main(){vec3 n=normalize(vNor),base=vCol.rgb,to=uEye-vPos;float far=length(to);vec3 v=to/far;if(dot(n,v)<0.)n=-n;float shine=.25;' +
    'if(uPanels>.5&&vCol.a<.05){vec3 a=abs(n);vec2 q=a.y>.5?vPos.xz:a.x>.5?vPos.zy:vPos.xy;vec2 cell=floor(q/2.),f=fract(q/2.);' +
    'float line=min(min(f.x,1.-f.x),min(f.y,1.-f.y));base*=.78+.35*hash(cell+floor(n.xy*3.));base*=mix(.35,1.,smoothstep(.0,.022,line));' +
    'float dirt=hash(floor(q*9.));base*=.93+.1*dirt;vec2 b=abs(f-.5);if(length(b-vec2(.44))<.018)base*=1.8;shine=.5;}' +
    'vec3 c=base*vec3(.13,.13,.17);' +
    'for(int i=0;i<6;i++){vec3 l=uLight[i].xyz-vPos;float d=length(l),k=1.-d/uLight[i].w;if(k<=0.)continue;l/=d;float s=pow(max(0.,dot(reflect(-l,n),v)),18.)*shine;c+=uTint[i]*k*k*(base*max(0.,dot(n,l)*.8+.2)*1.5+s);}' +
    'float spot=smoothstep(.82,.97,dot(-v,uAim));c+=base*vec3(1.,.96,.86)*max(0.,dot(n,v))*spot*1.15/(1.+far*far*.012);' +
    'c+=base*vec3(1.,.75,.4)*uFlash*max(0.,dot(n,v))*3./(1.+far*far*.25);' +
    'c+=base*pow(1.-max(0.,dot(n,v)),3.)*.25*(1.-uPanels);' +
    'c=mix(c,vCol.rgb*1.25,vCol.a);c=mix(c,vec3(1.),vWhite);c=mix(c,vec3(.03,.025,.05),(1.-exp(-far*far*.0009))*(1.-vCol.a*.5));gl_FragColor=vec4(pow(c,vec3(.85)),uAlpha);}';

  function shapes() {
    var out = {}, v;
    function tri(a, b, c, na, nb, nc) { [[a, na], [b, nb], [c, nc]].forEach(function (p) { v.push(p[0][0], p[0][1], p[0][2], p[1][0], p[1][1], p[1][2]); }); }
    v = [];
    [[0, 1, 2], [1, 2, 0], [2, 0, 1]].forEach(function (ax) {
      [-1, 1].forEach(function (s) {
        function p(a, b) { var q = [0, 0, 0]; q[ax[0]] = s / 2; q[ax[1]] = a / 2; q[ax[2]] = b / 2; return q; }
        var n = [0, 0, 0];
        n[ax[0]] = s;
        tri(p(-1, -1), p(1, -1), p(1, 1), n, n, n);
        tri(p(-1, -1), p(1, 1), p(-1, 1), n, n, n);
      });
    });
    out.box = v;
    v = [];
    // a ball, and one with fewer sides for far away
    var A, B, i, j;
    function s(i, j) { var a = i / A * 2 * Math.PI, b = j / B * Math.PI; return [Math.sin(b) * Math.cos(a) / 2, Math.cos(b) / 2, Math.sin(b) * Math.sin(a) / 2]; }
    [['ball', 16, 10], ['far', 10, 7]].forEach(function (k) {
      v = [];
      A = k[1];
      B = k[2];
      for (i = 0; i < A; i++) for (j = 0; j < B; j++) {
        var a = s(i, j), b = s(i + 1, j), c = s(i + 1, j + 1), d = s(i, j + 1);
        if (j) tri(a, b, c, a, b, c);               // at the top and the bottom one of the two is flat
        if (j < B - 1) tri(a, c, d, a, c, d);
      }
      out[k[0]] = v;
    });
    // a tube, and a cone with its point up
    [['tube', 0.5], ['cone', 0]].forEach(function (k) {
      v = [];
      for (i = 0; i < 18; i++) {
        var a0 = i / 18 * 2 * Math.PI, a1 = (i + 1) / 18 * 2 * Math.PI, t = k[1];
        function r(a, y, w) { return [Math.cos(a) * w, y, Math.sin(a) * w]; }
        var n0 = r(a0, 0.5 - t, 1), n1 = r(a1, 0.5 - t, 1), up = [0, 1, 0], dn = [0, -1, 0];
        tri(r(a0, -0.5, 0.5), r(a1, -0.5, 0.5), r(a1, 0.5, t), n0, n1, n1);
        tri(r(a0, -0.5, 0.5), r(a1, 0.5, t), r(a0, 0.5, t), n0, n1, n0);
        tri([0, 0.5, 0], r(a0, 0.5, t), r(a1, 0.5, t), up, up, up);
        tri([0, -0.5, 0], r(a0, -0.5, 0.5), r(a1, -0.5, 0.5), dn, dn, dn);
      }
      out[k[0]] = v;
    });
    return out;
  }

  function painter(canvas) {
    var gl = canvas.getContext('webgl', { alpha: false, antialias: true, powerPreference: 'high-performance' });
    if (!gl) return null;
    function shader(kind, code) {
      var s = gl.createShader(kind);
      gl.shaderSource(s, code);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }
    var prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAGMENT));
    ['aPos', 'aNor', 'aCol', 'aX', 'aY', 'aZ', 'aSize'].forEach(function (n, i) { gl.bindAttribLocation(prog, i, n); });
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    var u = {};
    ['uView', 'uEye', 'uAim', 'uFlash', 'uAlpha', 'uPanels', 'uLight', 'uTint'].forEach(function (n) { u[n] = gl.getUniformLocation(prog, n); });
    gl.enable(gl.DEPTH_TEST);
    gl.uniform1f(u.uAlpha, 1);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.enableVertexAttribArray(0);
    gl.enableVertexAttribArray(1);
    var meshes = {}, raw = shapes(), many = gl.getExtension('ANGLE_instanced_arrays'), dynamic = gl.createBuffer(), alpha = 1, white = 0, waiting = '';
    Object.keys(raw).forEach(function (k) { meshes[k] = { buffer: buffer(raw[k]), n: raw[k].length / 6, list: new Float32Array(20 * 64), used: 0 }; });
    function buffer(data) {
      var b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      return b;
    }
    function bind(m, stride) {
      gl.bindBuffer(gl.ARRAY_BUFFER, m.buffer);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 12);
    }
    // parts aren't drawn one by one: they wait in a list for each shape, and a whole list is drawn at once.
    // That's a few calls for a room full of aliens instead of hundreds
    function flush() { for (var k in meshes) if (meshes[k].used) drawList(meshes[k]); waiting = ''; }
    function drawList(m) {
      var i, n = m.used / 20, l = m.list;
      bind(m, 24);
      if (many) {
        gl.bindBuffer(gl.ARRAY_BUFFER, dynamic);
        gl.bufferData(gl.ARRAY_BUFFER, l.subarray(0, m.used), gl.STREAM_DRAW);
        for (i = 0; i < 5; i++) {
          gl.enableVertexAttribArray(2 + i);
          gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, 80, i * 16);
          many.vertexAttribDivisorANGLE(2 + i, 1);
        }
        many.drawArraysInstancedANGLE(gl.TRIANGLES, 0, m.n, n);
        for (i = 0; i < 5; i++) { many.vertexAttribDivisorANGLE(2 + i, 0); gl.disableVertexAttribArray(2 + i); }
      } else for (var at = 0; at < m.used; at += 20) {
        for (i = 0; i < 5; i++) gl.vertexAttrib4f(2 + i, l[at + i * 4], l[at + i * 4 + 1], l[at + i * 4 + 2], l[at + i * 4 + 3]);
        gl.drawArrays(gl.TRIANGLES, 0, m.n);
      }
      m.used = 0;
    }
    // everything that never moves goes into one mesh per room
    function bake(list) {
      var v = [];
      list.forEach(function (p) {
        var m = raw[p[0]], c = p[7], size = [p[4], p[5], p[6]];
        for (var i = 0; i < m.length; i += 6) {
          v.push(m[i] * size[0] + p[1], m[i + 1] * size[1] + p[2], m[i + 2] * size[2] + p[3],
            m[i + 3] / Math.max(0.01, size[0]), m[i + 4] / Math.max(0.01, size[1]), m[i + 5] / Math.max(0.01, size[2]), c[0], c[1], c[2], p[8]);
        }
      });
      return { buffer: buffer(v), n: v.length / 10 };
    }
    var P = {
      bake: bake, flush: flush,
      coarse: false,           // far away: rounder than anybody can see isn't needed
      begin: function (view, eye, aim, flash, lights) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0.02, 0.015, 0.035, 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniformMatrix4fv(u.uView, false, view);
        gl.uniform3f(u.uEye, eye.x, eye.y, eye.z);
        gl.uniform3f(u.uAim, aim.x, aim.y, aim.z);
        gl.uniform1f(u.uFlash, flash);
        var a = new Float32Array(24), b = new Float32Array(18);
        for (var i = 0; i < 6; i++) {
          var l = lights[i] || { x: 0, y: -99, z: 0, far: 1, color: [0, 0, 0] };
          a.set([l.x, l.y, l.z, l.far], i * 4);
          b.set(l.color, i * 3);
        }
        gl.uniform4fv(u.uLight, a);
        gl.uniform3fv(u.uTint, b);
        P.coarse = false;
        P.look(1, 0);
      },
      look: function (see, pale) {
        white = pale;
        if (see === alpha) return;
        flush();
        alpha = see;
        gl.uniform1f(u.uAlpha, alpha);
        if (alpha < 1) gl.enable(gl.BLEND); else gl.disable(gl.BLEND);
        gl.depthMask(alpha >= 1);
      },
      still: function (mesh) {
        flush();
        bind(mesh, 40);
        gl.enableVertexAttribArray(2);
        gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 40, 24);
        gl.vertexAttrib4f(3, 1, 0, 0, 0);
        gl.vertexAttrib4f(4, 0, 1, 0, 0);
        gl.vertexAttrib4f(5, 0, 0, 1, 0);
        gl.vertexAttrib4f(6, 1, 1, 1, 0);
        gl.uniform1f(u.uPanels, 1);
        gl.drawArrays(gl.TRIANGLES, 0, mesh.n);
        gl.uniform1f(u.uPanels, 0);
        gl.disableVertexAttribArray(2);
      },
      part: function (shape, m, w, h, d, c, glow) {
        if (P.coarse && shape === 'ball') shape = 'far';
        if (alpha < 1 && waiting !== shape) { flush(); waiting = shape; }          // see-through things have to stay in order
        var mesh = meshes[shape], l = mesh.list, i = mesh.used;
        if (i === l.length) { l = new Float32Array(i * 2); l.set(mesh.list); mesh.list = l; }
        l[i] = c[0]; l[i + 1] = c[1]; l[i + 2] = c[2]; l[i + 3] = glow || 0;
        l[i + 4] = m[0]; l[i + 5] = m[1]; l[i + 6] = m[2]; l[i + 7] = m[12];
        l[i + 8] = m[4]; l[i + 9] = m[5]; l[i + 10] = m[6]; l[i + 11] = m[13];
        l[i + 12] = m[8]; l[i + 13] = m[9]; l[i + 14] = m[10]; l[i + 15] = m[14];
        l[i + 16] = w; l[i + 17] = h; l[i + 18] = d; l[i + 19] = white;
        mesh.used = i + 20;
      },
      // from one point to another
      line: function (shape, a, b, w, c, glow) {
        var x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, len = Math.hypot(x, y, z);
        if (len < 0.01) return;
        P.part(shape, place((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, Math.atan2(x, z), -Math.asin(y / len)), w, w, len, c, glow);
      },
      nearer: function () { flush(); gl.clear(gl.DEPTH_BUFFER_BIT); },
      free: function () { var x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
    };
    return P;
  }

  // floors, ceilings and walls, one list for each room with the hall behind it
  function shell(ship, r) {
    var out = [], h = r.half, long = r.z1 - r.z0, mid = (r.z0 + r.z1) / 2, wall = r.boss ? [0.3, 0.2, 0.26] : [0.36, 0.38, 0.44], floor = r.boss ? [0.2, 0.13, 0.17] : [0.26, 0.27, 0.31];
    function box(x, y, z, w, hh, d, c, g) { out.push(['box', x, y, z, w, hh, d, c, g || 0]); }
    box(0, -0.25, mid, h * 2, 0.5, long, floor);
    box(0, r.high + 0.25, mid, h * 2, 0.5, long, [0.2, 0.2, 0.24]);
    box(-h - 0.5, r.high / 2, mid, 1, r.high, long, wall);
    box(h + 0.5, r.high / 2, mid, 1, r.high, long, wall);
    [[r.z0 - 0.2, !r.i], [r.z1 + 0.2, r.boss]].forEach(function (e) {
      if (e[1]) return box(0, r.high / 2, e[0], h * 2, r.high, 0.4, wall);
      box(-(h + DOOR) / 2, r.high / 2, e[0], h - DOOR, r.high, 0.4, wall);
      box((h + DOOR) / 2, r.high / 2, e[0], h - DOOR, r.high, 0.4, wall);
      box(0, (r.high + DOOR_HIGH) / 2, e[0], DOOR * 2, r.high - DOOR_HIGH, 0.4, wall);
      [-1, 1].forEach(function (s) { box(s * (DOOR + 0.12), DOOR_HIGH / 2, e[0], 0.24, DOOR_HIGH + 0.2, 0.6, [0.55, 0.42, 0.12]); });
      box(0, DOOR_HIGH + 0.12, e[0], DOOR * 2 + 0.5, 0.24, 0.6, [0.55, 0.42, 0.12]);
    });
    if (!r.boss) {
      var hz = r.z1 + HALL / 2, l = HALL - 0.8;
      box(0, -0.25, hz, DOOR * 2, 0.5, HALL, floor);
      box(0, DOOR_HIGH + 0.25, hz, DOOR * 2 + 1, 0.5, l, [0.2, 0.2, 0.24]);
      box(-DOOR - 0.25, DOOR_HIGH / 2, hz, 0.5, DOOR_HIGH, l, wall);
      box(DOOR + 0.25, DOOR_HIGH / 2, hz, 0.5, DOOR_HIGH, l, wall);
      box(0, 0.01, hz, 0.12, 0.04, l, [0.4, 0.8, 1], 0.8);
    }
    // ribs, so a long room doesn't look like a box
    for (var z = r.z0 + 3; z < r.z1 - 1; z += r.boss ? 6 : 4) [-1, 1].forEach(function (s) {
      box(s * (h - 0.15), r.high / 2, z, 0.3, r.high, 0.45, [0.24, 0.25, 0.3]);
    });
    ship.look.forEach(function (p) { if (p[3] >= r.z0 - 0.1 && p[3] < r.z1 + 0.1) out.push(p); });
    return out;
  }

  var SKIN = [[0.35, 0.5, 0.32], [0.42, 0.33, 0.52], [0.3, 0.46, 0.5]];
  function drawAlien(P, G, a) {
    var s = a.size, skin = SKIN[Math.floor(a.tint * 3)], dark = skin.map(function (c) { return c * 0.55; }), asleep = a.state === 'asleep';
    if (a.tiny) { skin = [0.75, 0.35, 0.45]; dark = [0.4, 0.15, 0.22]; }
    if (a.strong) { skin = [0.72, 0.16, 0.1]; dark = [0.3, 0.06, 0.06]; }
    var fall = a.dead ? Math.min(1, a.dead * 3.2) : 0, sink = Math.max(0, a.dead - 3.5) * 0.4;
    var root = mul(place(a.x, a.y - sink, a.z, a.yaw), place(0, fall * 0.2 * s, 0, 0, -fall * 1.45));
    var swing = Math.sin(a.step) * (a.state === 'chasing' && !a.dead ? 0.75 : 0.06), hit = a.state === 'swinging' ? 1 - a.wait / a.kind.windUp : 0;
    P.look(1, a.flash * 0.6);
    function part(shape, parent, x, y, z, w, h, d, c, g, rx, rz) { P.part(shape, mul(parent, place(x * s, y * s, z * s, 0, rx, rz)), w * s, h * s, d * s, c, g); }
    // legs that bend backwards
    [-1, 1].forEach(function (k) {
      var leg = mul(root, place(k * 0.17 * s, 0.82 * s, 0, 0, swing * k));
      part('ball', leg, 0, -0.2, 0.05, 0.19, 0.5, 0.21, skin, 0, -0.35);
      part('ball', leg, 0, -0.55, 0.02, 0.12, 0.52, 0.13, dark, 0, 0.4);
      part('box', leg, 0, -0.79, 0.06, 0.16, 0.06, 0.32, dark);
    });
    var top = mul(root, place(0, (0.85 + Math.abs(Math.sin(a.step)) * 0.03) * s, 0, 0, asleep ? 0.75 : 0.38));
    part('ball', top, 0, 0.05, 0, 0.42, 0.42, 0.34, dark);
    part('ball', top, 0, 0.38, 0, 0.58, 0.68, 0.44, skin);
    for (var i = 0; i < 4; i++) part('cone', top, 0, 0.12 + i * 0.17, -0.24, 0.09, 0.26, 0.09, dark, 0, -1.9);     // spikes on its back
    part('ball', top, 0, 0.36, 0.17, 0.26, 0.4, 0.14, a.strong ? [1, 0.6, 0.1] : [0.6, 0.85, 0.3], a.strong ? 0.9 : 0.35);
    [-1, 1].forEach(function (k) {
      var up = a.dead ? 0.4 : asleep ? 0 : -1.05 - Math.sin(a.step + k) * 0.2 - hit * 1.4 + (hit > 0.75 ? 2 : 0);
      var arm = mul(top, place(k * 0.33 * s, 0.58 * s, 0.02, 0, up, k * 0.18));
      part('ball', arm, 0, -0.22, 0, 0.14, 0.55, 0.15, skin);
      var low = mul(arm, place(0, -0.45 * s, 0, 0, -0.55));
      part('ball', low, 0, -0.22, 0, 0.11, 0.55, 0.12, dark);
      for (var c = -1; c <= 1; c++) part('cone', low, c * 0.06, -0.54, 0.02, 0.05, 0.26, 0.05, [0.9, 0.88, 0.7], 0.1, Math.PI, c * 0.25);
    });
    // the head is exactly where the bullets think it is
    var h = G.headOf(a), r = h.size * 2 / s, head;
    if (a.dead) head = mul(root, place(0, 1.62 * s, 0.42 * s)); else head = place(h.x, h.y - (asleep ? 0.08 : 0), h.z, a.yaw, asleep ? 0.6 : 0.05, Math.sin(a.step * 0.5) * 0.08);
    part('ball', head, 0, 0.02, -0.08, r * 0.92, r * 0.95, r * 1.35, skin);
    part('ball', head, 0, -0.13, 0.1, r * 0.6, r * 0.42, r * 0.7, dark);
    [-1, 1].forEach(function (k) {
      part('ball', head, k * r * 0.26, r * 0.08, r * 0.38, r * 0.3, r * 0.22, r * 0.2, asleep || a.dead ? [0.15, 0.1, 0.1] : a.tiny || a.strong ? [1, 0.9, 0.2] : [1, 0.25, 0.15], asleep || a.dead ? 0 : 1, 0, k * 0.4);
      part('cone', head, k * 0.05, -0.2, 0.22, 0.03, 0.1, 0.03, [0.95, 0.95, 0.8], 0.3, Math.PI);
    });
  }

  function drawBoss(P, G, time) {
    var b = G.boss, skin = [0.5, 0.2, 0.34], dark = [0.26, 0.09, 0.18], h = G.bossHead(), hot = b.mode === 'calm' ? 0 : b.mode === 'beam' ? 1 : 1 - b.left / BOSS.charge;
    var drop = Math.min(1, b.dead / 2.2), breath = 1 + Math.sin(time * 1.6) * 0.025;
    P.look(1, 0);
    var y = -drop * 1.6;
    P.part('ball', place(b.x, 0.8 + y, b.z), 8.4, 4.4, 7.4, dark);
    P.part('ball', place(b.x, 3 + y, b.z), 6 * breath, 5.6, 5.2 * breath, skin);
    P.part('ball', place(b.x, 2.4 + y, b.z - 1.5), 3.8, 3.8 + b.open * 0.6, 3, [0.85, 0.65, 0.25], 0.18 + b.open * 0.5);       // the belly they come out of
    for (var i = 0; i < 9; i++) P.part('ball', place(b.x + Math.sin(i * 2.3) * 1.5, 2.3 + Math.cos(i * 1.7) * 1.2 + y, b.z - 2.75), 0.5, 0.5, 0.35, [0.8, 0.16, 0.1], 0.25);     // toppings
    P.part('ball', place(b.x, 5.2 + y, b.z - 0.4), 3.4, 2.8, 2.8, skin);
    // neck
    for (i = 0; i <= 5; i++) {
      var k = i / 5;
      P.part('ball', place(b.x + (h.x - b.x) * k, 5.6 + y + (h.y - 5.6 - y) * k, b.z - 0.6 + (h.z + 0.5 - b.z + 0.6) * k), 1.7 - k * 0.4, 1.5, 1.4, i % 2 ? dark : skin);
    }
    // four arms, and tentacles on the floor
    [[-1, 5, 1], [1, 5, 1], [-1, 3.6, 0.75], [1, 3.6, 0.75]].forEach(function (a, n) {
      var wave = Math.sin(time * 1.4 + n * 1.3) * 0.35, sx = b.x + a[0] * 2.3, from = { x: sx, y: a[1] + y, z: b.z - 0.6 };
      var elbow = { x: sx + a[0] * 2.3 * a[2], y: Math.max(0.3, a[1] + (0.8 + wave + hot) * (1 - drop) - drop * 3), z: b.z - 1.8 };
      var hand = { x: elbow.x + a[0] * (0.2 + wave * 0.6), y: Math.max(0.2, elbow.y - 1.6 + wave), z: elbow.z - 2.3 * a[2] };
      P.line('ball', from, { x: elbow.x + a[0] * 0.2, y: elbow.y, z: elbow.z - 0.1 }, 0.95 * a[2], skin);
      P.line('ball', elbow, hand, 0.7 * a[2], dark);
      for (var c = -1; c <= 1; c++) P.part('cone', place(hand.x + c * 0.22, hand.y - 0.35, hand.z - 0.35, 0, Math.PI + 0.7, c * 0.25), 0.2, 1.1, 0.2, [0.92, 0.88, 0.7], 0.1);
    });
    for (i = 0; i < 8; i++) {
      var ang = i / 8 * Math.PI * 2, prev = { x: b.x + Math.sin(ang) * 3.4, y: 0.6, z: b.z + Math.cos(ang) * 3 };
      for (var t = 1; t <= 4; t++) {
        var bend = Math.sin(time * 1.2 * (1 - drop) + i + t * 0.8) * 0.35, next = { x: prev.x + Math.sin(ang + bend) * 0.85, y: 0.55 - t * 0.09, z: prev.z + Math.cos(ang + bend) * 0.85 };
        P.line('ball', prev, next, 0.85 - t * 0.14, t % 2 ? dark : skin);
        prev = next;
      }
    }
    // the head: the only part that hurts
    var to = b.mode === 'calm' ? { x: G.x, z: G.z } : b.target, yaw = Math.atan2(to.x - h.x, to.z - h.z), head = place(h.x, h.y, h.z, yaw, 0.35 + drop * 0.5, drop * 0.7);
    P.look(1, b.flash * 0.7);
    function part(shape, x, yy, z, w, hh, d, c, g, rx, rz) { P.part(shape, mul(head, place(x, yy, z, 0, rx, rz)), w, hh, d, c, g); }
    part('ball', 0, 0, 0, 2.75, 2.6, 2.8, [0.66, 0.28, 0.42], 0.08);
    part('ball', 0, 0.75, -0.7, 2.1, 1.7, 2.8, skin);
    for (i = -2; i <= 2; i++) part('cone', i * 0.5, 1.35 - Math.abs(i) * 0.12, -0.3, 0.32, 1.5 - Math.abs(i) * 0.25, 0.32, [0.9, 0.7, 0.3], 0.15, -0.5, -i * 0.25);     // a crown
    var eye = b.dead ? [0.2, 0.1, 0.1] : hot ? [1, 0.55 + hot * 0.4, 0.3 + hot * 0.6] : [1, 0.8, 0.1];
    [[-0.62, 0.2, 0.62], [0.62, 0.2, 0.62], [0, 0.62, 0.55]].forEach(function (e) {
      part('ball', e[0], e[1], 1.12, e[2] + hot * 0.15, e[2] * 0.75 + hot * 0.15, 0.4, eye, b.dead ? 0 : 1);
      if (!hot) part('ball', e[0], e[1], 1.32, 0.12, 0.34, 0.12, [0, 0, 0], 0.9);
    });
    part('ball', 0, -0.62, 1.0, 1.5, 0.5 + hot * 0.4, 0.7, [0.1, 0.02, 0.04]);
    for (i = -3; i <= 3; i++) part('cone', i * 0.2, -0.5, 1.32, 0.13, 0.4, 0.13, [0.96, 0.94, 0.8], 0.3, Math.PI);
    P.look(1, 0);
  }

  /* ================ on the screen: keys, sounds and everything around the fight ================ */
  /* done(result): called when it's over and closed. result is null, or { seconds, shots, heads } after winning.
     won(result): called the moment they win. Returns the text for the last screen */
  function play(won, done) {
    var touch = touchOnly(), el = document.createElement('div');
    el.className = 'aim ex' + (touch ? ' is-touch' : '');
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', WORDS.title);
    el.innerHTML = '<canvas></canvas><div class="ex-hurt"></div><div class="ex-mark"></div><div class="ex-cross"></div>' +
      '<div class="ex-hud"><p class="ex-room"><b></b><span></span></p><p class="ex-tip" role="status"></p><p class="ex-reloading" hidden><b></b><span><i></i></span></p><p class="ex-ammo"><b></b> <small>/ \u221e</small></p><div class="ex-lives"></div>' +
      '<div class="ex-boss"><b></b><span><i></i></span></div></div>' +
      '<div class="ex-stick"><i></i></div><button type="button" class="ex-reload ex-jump">Jump</button><button type="button" class="ex-reload">Reload</button><button type="button" class="aim-shoot">Shoot</button><button type="button" class="aim-pause" aria-label="Pause"></button>' +
      '<div class="ex-black"></div>' +
      '<div class="aim-panel"><h2></h2><p class="aim-text" role="status"></p><p class="ex-more"></p>' +
      '<label for="ex-sens">Valorant sensitivity (use the same number as in Valorant)</label><div class="aim-sens"><input type="range" min="0.05" max="1.5" step="0.005" aria-label="Sensitivity slider"><input id="ex-sens" type="number" min="0.01" max="10" step="any" inputmode="decimal"></div>' +
      '<p class="aim-warn" role="alert"></p><div class="aim-buttons"><button type="button" class="aim-go"></button><button type="button" class="aim-leave"></button></div></div>';
    var $ = function (s) { return el.querySelector(s); };
    var canvas = $('canvas'), panel = $('.aim-panel'), title = $('h2'), text = $('.aim-text'), more = $('.ex-more'), warn = $('.aim-warn'), go = $('.aim-go'), leave = $('.aim-leave');
    var tip = $('.ex-tip'), lives = $('.ex-lives'), slider = $('[type="range"]'), number = $('#ex-sens'), mark = $('.ex-mark'), hurtEl = $('.ex-hurt'), black = $('.ex-black');
    var others = Array.prototype.filter.call(document.body.children, function (c) { return !c.inert; });
    others.forEach(function (c) { c.inert = true; });
    document.body.appendChild(el);
    document.documentElement.classList.add('aim-open');
    if (sound) { panel.appendChild(sound.controls()); sound.music('ship'); sound.dread(false); }
    for (var i = 0; i < SET.lives; i++) lives.appendChild(document.createElement('i'));
    $('.ex-boss b').textContent = BOSS.name;

    var quality = 1, settled = false, pace = { time: 0, frames: 0, before: 0, quality: 1 };          // see keepUp
    var P = null, G, meshes, mode = 'setup', keys = {}, trigger = 0, jump = 0, closed = false, last = 0, frame = 0, drag = false, lockedAt = 0;
    var dip = 0, kick = 0, flash = 0, shake = 0, tipFor = 0, bits = [], tracers = [], result = null, endWait = 0, use = false, blackness = 0, voice = 2, stick = null, look = null, stickAt = { x: 0, z: 0 };
    try { P = painter(canvas); } catch (e) { console.warn('The Explorer can\'t draw:', e); }

    /* ---------------- sensitivity, shared with the aim trainer ---------------- */
    var sens = 0.4;
    try { sens = parseFloat(localStorage.getItem(SENS_KEY)) || 0.4; } catch (e) { /* the normal one */ }
    function setSens(v, from) {
      v = parseFloat(v);
      if (!(v >= 0.01 && v <= 10)) return;
      sens = v;
      if (from !== slider) slider.value = v;
      if (from !== number) number.value = +v.toFixed(3);
      try { localStorage.setItem(SENS_KEY, String(v)); } catch (e) { /* just not remembered */ }
    }
    setSens(sens);
    slider.addEventListener('input', function () { setSens(slider.value, slider); });
    number.addEventListener('input', function () { setSens(number.value, number); });
    if (touch) { $('.aim-sens').hidden = true; $('label').hidden = true; }

    /* ---------------- what happens in the fight, seen and heard ---------------- */
    function say(words, seconds, loud) { tip.textContent = words; tip.classList.toggle('is-loud', !!loud); tipFor = seconds; }
    function splat(at, color, n, fast) {
      for (var k = 0; k < n && bits.length < 220; k++) bits.push({ x: at.x, y: at.y, z: at.z, vx: between(-1, 1) * fast, vy: between(-0.2, 1.3) * fast, vz: between(-1, 1) * fast, size: between(0.04, 0.12), life: between(0.3, 0.8), color: color });
    }
    var on = {
      shot: function (d) {
        kick = 1;
        flash = 1;
        if (sound) sound.pistol();
        tracers.push({ to: d.end, life: 0.05 });
        splat(d.end, d.got ? [0.5, 0.95, 0.25] : d.armor ? [0.9, 0.5, 0.6] : [1, 0.8, 0.4], d.got ? 9 : 4, d.got ? 2.6 : 2);
      },
      hit: function (d) {
        mark.classList.toggle('is-head', d.head);
        mark.style.opacity = 1;
        if (sound) sound.ding(!d.head);
      },
      kill: function (a) {
        splat({ x: a.x, y: a.y + 1.1, z: a.z }, [0.45, 0.9, 0.2], 22, 3.4);
        if (sound) sound.creepy('screech', 0.35);
      },
      hurt: function () {
        shake = 1;
        hurtEl.style.opacity = 1;
        if (sound) sound.hit('you', true);
      },
      die: function () {
        say(WORDS.dead, 9, true);
        endWait = 3;
        if (sound) sound.music('none');
        if (sound) sound.creepy('screech', 1);
      },
      step: function (left) { if (sound) sound.footstep(G.sprinting, left); },
      jump: function () { if (sound) sound.boots(false); },
      land: function () { dip = 1; if (sound) sound.boots(true); },
      reload: function () { if (sound) sound.reload(SET.reloadSeconds); },
      door: function () { if (sound) sound.clank(); },
      dig: function (under) {
        if (under && !(tipFor > 0 && tip.classList.contains('is-loud'))) say(WORDS.below, SET.camping.warning, true);
        if (sound) sound.rumble(SET.camping.warning);
      },
      burst: function (a) { splat({ x: a.x, y: 0.2, z: a.z }, [0.35, 0.3, 0.3], 14, 3.5); if (sound) sound.crunch(); },
      room: function (r) {
        say(r.name, 2.2);
        if (r.boss) { atBoss = true; if (sound) { sound.music('boss'); sound.creepy('growl', 3); } }
        else if (sound) sound.creepy('screech', 0.7);
      },
      wave: function () { say(WORDS.waveComing, 2, true); if (sound) sound.creepy('growl', 1.5); },
      clear: function () { say(G.drops.length ? WORDS.clearPack : WORDS.clear, 3); if (sound) sound.reward(false); },
      pack: function () { if (!(tipFor > 0 && tip.classList.contains('is-loud'))) say(WORDS.pack, 2.5); if (sound) sound.reward(false); },
      heal: function (p) {
        say(WORDS.healed, 1.5);
        splat({ x: p.x, y: p.y + 0.5, z: p.z }, [0.37, 0.96, 0.54], 18, 2.4);
        if (sound) sound.ding();
      },
      charge: function () { say(WORDS.hide, BOSS.charge + BOSS.beamLasts, true); if (sound) sound.beam(BOSS.charge, true); },
      beam: function () { if (sound) sound.beam(BOSS.beamLasts); },
      tiny: function () { if (sound) sound.creepy('giggle', 1); },
      bossdead: function () { say('', 0); shake = 2; if (sound) { sound.music('none'); sound.creepy('screech', 1.6); sound.creepy('growl', 3); sound.shatter(); } }
    };
    function tell(what, data) { if (on[what]) on[what](data); }
    on.win = function () { finish(); };

    function newRun() {
      G = newGame(tell, atBoss);
      if (sound) sound.music('ship');
      meshes = P && G.ship.rooms.map(function (r) { return P.bake(shell(G.ship, r)); });
      bits = [];
      tracers = [];
      endWait = blackness = 0;
      black.style.opacity = 0;
      say('', 0);
    }

    /* ---------------- the panel ---------------- */
    function show(to) {
      mode = to;
      var open = mode !== 'playing';
      panel.hidden = !open;
      el.classList.toggle('is-end', mode === 'won');
      $('.ex-hud').hidden = $('.ex-cross').hidden = mark.hidden = mode === 'setup' || mode === 'won';
      ['.ex-stick', '.ex-reload:not(.ex-jump)', '.ex-jump', '.aim-shoot', '.aim-pause'].forEach(function (s) { $(s).hidden = open || !touch; });
      if (!open) return;
      keys = {};
      drag = false;
      trigger = jump = 0;
      warn.textContent = P ? '' : WORDS.noScreen;
      go.hidden = !P;
      $('.aim-sens').hidden = $('label').hidden = touch || mode === 'won';
      if (mode === 'setup') {
        title.textContent = WORDS.title;
        text.textContent = touch ? WORDS.howTouch : WORDS.how;
        more.textContent = WORDS.tips;
        go.textContent = WORDS.start;
        leave.textContent = WORDS.leave;
      } else if (mode === 'paused') {
        title.textContent = WORDS.paused;
        text.textContent = touch ? WORDS.howTouch : WORDS.how;
        more.textContent = atBoss ? WORDS.leaveBoss : WORDS.leaveAbout;
        go.textContent = WORDS.resume;
        leave.textContent = WORDS.leave;
      }
      if (P) go.focus({ preventScroll: true }); else leave.focus({ preventScroll: true });
    }
    function finish() {
      var s = G.stats, secs = Math.round(G.time);
      result = { seconds: G.time, shots: s.shots, heads: s.heads };
      atBoss = false;
      unlock();
      if (sound) { sound.dread(false); sound.music('main'); sound.reward(true); }
      show('won');
      title.textContent = WORDS.over;
      text.textContent = WORDS.won + ' ' + fill(WORDS.wonAbout, {
        time: Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0'), shots: s.shots, heads: Math.round(s.heads / Math.max(1, s.shots) * 100)
      });
      more.textContent = won(result) + ' ' + WORDS.ask;
      go.textContent = WORDS.startOver;
      leave.textContent = WORDS.keep;
      leave.focus({ preventScroll: true });
    }

    /* ---------------- the mouse ---------------- */
    function start() {
      if (!P || closed) return;
      if (!G || mode === 'setup') newRun();
      warn.textContent = '';
      show('playing');
      last = 0;
      if (touch) return;
      lockedAt = performance.now();
      var ask;
      try { ask = canvas.requestPointerLock({ unadjustedMovement: true }); } catch (e) { return noMouse(); }
      Promise.resolve(ask).catch(function (e) {
        if (e && e.name === 'NotSupportedError') return canvas.requestPointerLock();
        throw e;
      }).catch(noMouse);
    }
    // still playable: hold a button and drag
    function noMouse() { if (!closed && mode === 'playing' && document.pointerLockElement !== canvas) { drag = true; say(WORDS.noMouse, 6); } }
    function unlock() { if (document.pointerLockElement === canvas) document.exitPointerLock(); }
    function lockChanged() { if (document.pointerLockElement !== canvas && mode === 'playing' && !drag && !touch) pause(); else if (document.pointerLockElement === canvas) drag = false; }
    function pause() { if (mode === 'playing' && !G.over) { unlock(); show('paused'); } }
    function turn(x, y, amount) {
      if (!G || G.over) return;
      G.yaw += x * amount;
      G.pitch = clamp(G.pitch - y * amount, -1.5, 1.5);
    }
    function moved(e) {
      if (mode !== 'playing' || touch) return;
      if (document.pointerLockElement === canvas ? performance.now() - lockedAt > 50 : drag && e.buttons) turn(e.movementX, e.movementY, TURN * sens * (drag ? 3 : 1));
    }
    // the trigger: one shot for every pull. One that comes a bit too early still counts, right after
    function pull() { if (!G.shoot() && G.cooldown > 0 && !G.reloading) trigger = 0.15; }
    function pressed(e) {
      if (e.button !== 0 || mode !== 'playing' || touch || !(drag || document.pointerLockElement === canvas)) return;
      pull();
    }

    /* ---------------- the keyboard ---------------- */
    var CODES = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', ArrowUp: 'w', ArrowDown: 's', ArrowLeft: 'a', ArrowRight: 'd', ShiftLeft: 'shift', ShiftRight: 'shift' };
    function keyDown(e) {
      e.stopPropagation();
      if (e.key === 'Escape') {
        if (mode === 'setup') { e.preventDefault(); close(); } else if (mode === 'playing' && drag) pause();
        return;
      }
      if (mode !== 'playing') return;
      if (CODES[e.code]) { keys[CODES[e.code]] = true; e.preventDefault(); }
      else if (e.code === 'KeyR' && !e.ctrlKey && !e.metaKey) { G.reload(); e.preventDefault(); }
      else if ((e.code === 'KeyE' || e.code === 'KeyF') && !e.repeat) { use = true; e.preventDefault(); }
      else if (e.code === 'Space') { if (!e.repeat) jump = 0.15; e.preventDefault(); }
      else if (e.code === 'Tab') e.preventDefault();
    }
    function keyUp(e) { if (CODES[e.code]) keys[CODES[e.code]] = false; }
    function lost() { keys = {}; if (mode === 'playing' && !touch) pause(); }
    function hidden() { if (document.hidden) pause(); }

    /* ---------------- fingers: left half walks, right half looks ---------------- */
    function fingerDown(e) {
      if (mode !== 'playing' || e.target === $('.aim-pause')) return;
      e.preventDefault();
      if (e.target === $('.ex-jump')) { jump = 0.15; return; }
      if (e.target === $('.ex-reload:not(.ex-jump)')) { G.reload(); return; }
      if (e.target === $('.aim-shoot')) { pull(); look = { id: e.pointerId, x: e.clientX, y: e.clientY }; return; }
      if (e.clientX < window.innerWidth / 2) stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; else look = { id: e.pointerId, x: e.clientX, y: e.clientY };
    }
    function fingerMove(e) {
      if (stick && e.pointerId === stick.id) {
        var x = (e.clientX - stick.x) / 50, y = (e.clientY - stick.y) / 50, far = Math.max(1, Math.hypot(x, y));
        stickAt = { x: x / far, z: -y / far };
        $('.ex-stick i').style.transform = 'translate(' + stickAt.x * 45 + 'px,' + -stickAt.z * 45 + 'px)';
      } else if (look && e.pointerId === look.id) {
        turn(e.clientX - look.x, e.clientY - look.y, 0.006);
        look.x = e.clientX;
        look.y = e.clientY;
      }
    }
    function fingerUp(e) {
      if (stick && e.pointerId === stick.id) { stick = null; stickAt = { x: 0, z: 0 }; $('.ex-stick i').style.transform = ''; }
      if (look && e.pointerId === look.id) look = null;
    }

    /* ---------------- drawing one picture ---------------- */
    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, touch ? 1.25 : 1.5) * quality;
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
    }
    // a computer that can't keep up gets a less sharp picture, in steps. Only if that really makes it quicker
    function keepUp(dt) {
      if (settled || mode !== 'playing' || !dt || dt >= 0.1) return;
      pace.time += dt;
      if (++pace.frames < 50) return;
      var each = pace.time / pace.frames;
      pace.time = pace.frames = 0;
      if (pace.before) {
        if (each > pace.before * 0.92) { quality = pace.quality; settled = true; resize(); return; }        // it was something else
        pace.before = 0;
      }
      if (each < 1 / 52) return;
      if (quality < 0.6) { settled = true; return; }
      pace.before = each;
      pace.quality = quality;
      quality *= 0.82;
      resize();
    }
    function camera() {
      var bob = G.moving > 0.3 ? Math.min(1, G.moving / 5) : 0, s = shake * 0.05, fallen = G.over === 'dead' ? Math.min(1, (3 - endWait) * 1.6) : 0;
      var eye = { x: G.x + between(-s, s), y: G.y + EYE + Math.abs(Math.sin(G.bob)) * 0.05 * bob - Math.sin(dip * Math.PI) * 0.1 - fallen * 1.35 + between(-s, s), z: G.z };
      var roll = fallen * 1.1, m = place(eye.x, eye.y, eye.z, G.yaw, -G.pitch, roll);        // from the camera to the ship
      // the other way around, then flattened onto the screen
      var inv = new Float32Array([m[0], m[4], m[8], 0, m[1], m[5], m[9], 0, m[2], m[6], m[10], 0, 0, 0, 0, 1]);
      for (var k = 0; k < 3; k++) inv[12 + k] = -(m[k * 4] * eye.x + m[k * 4 + 1] * eye.y + m[k * 4 + 2] * eye.z);
      var f = 1 / TAN, near = 0.04, far = 120, wide = canvas.width / canvas.height;
      var flat = new Float32Array([f / wide, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (far - near), 1, 0, 0, -2 * far * near / (far - near), 0]);
      return { eye: eye, view: mul(flat, inv), world: m };
    }
    function draw() {
      if (!P || !G) return;
      var c = camera(), r = G.room, time = G.time, here = G.ship.rooms[r], to = G.aim();
      var lights = G.ship.lights.slice().sort(function (a, b) { return Math.abs(a.z - G.z) - Math.abs(b.z - G.z); }).slice(0, 5);
      if (G.boss && G.boss.mode === 'beam' && G.boss.end) lights.unshift({ x: G.boss.end.x, y: 1, z: G.boss.end.z - 0.4, color: [2, 0.5, 0.4], far: 11 });
      P.begin(c.view, c.eye, G.aim(), flash * 0.8, lights);
      // the doors slide up. Red means there's still something alive in here
      G.ship.rooms.forEach(function (room, n) {
        var d = room.door;
        if (!d || Math.abs(n - r) > 1) return;
        var ok = room.state === 'clear' && n >= r, up = d.open * (DOOR_HIGH - 0.1), color = ok ? [0.2, 1, 0.45] : [1, 0.15, 0.12];
        P.part('box', place(0, DOOR_HIGH / 2 + up, room.z1 + 0.2), DOOR * 2, DOOR_HIGH, 0.22, [0.3, 0.32, 0.38]);
        [-1, 1].forEach(function (s) { P.part('box', place(s * 0.68, DOOR_HIGH / 2 + up, room.z1 + 0.2), 1.1, DOOR_HIGH - 0.5, 0.28, [0.22, 0.24, 0.29]); });
        P.part('box', place(0, 1.55 + up, room.z1 + 0.2), 2.3, 0.12, 0.32, color, 1);
        P.part('box', place(0, DOOR_HIGH + 0.45, room.z1 - 0.05), 1.2, 0.2, 0.1, color, 1);
      });
      if (here.shut) P.part('box', place(0, DOOR_HIGH / 2, here.z0 - 0.2), DOOR * 2, DOOR_HIGH, 0.25, [0.25, 0.12, 0.12]);
      G.aliens.forEach(function (a) {
        var x = a.x - c.eye.x, y = a.y + a.size - c.eye.y, z = a.z - c.eye.z;
        if (a.state === 'digging' || here.shut && a.z < here.z0 - 1 || x * to.x + y * to.y + z * to.z < -2.5 * a.size) return;      // behind a door, or behind them
        P.coarse = x * x + y * y + z * z > 120;
        drawAlien(P, G, a);
      });
      P.coarse = false;
      if (G.boss) drawBoss(P, G, time);
      P.look(1, 0);
      // health packs: a white box with a green cross on every side
      G.drops.forEach(function (p) {
        var box = place(p.x, p.y + 0.55 + Math.sin(time * 2.5) * 0.08, p.z, time * 1.5), green = [0.2, 1, 0.45];
        P.part('box', box, 0.5, 0.4, 0.5, [0.92, 0.94, 0.95], 0.25);
        P.part('box', box, 0.3, 0.1, 0.52, green, 0.9);
        P.part('box', box, 0.1, 0.3, 0.52, green, 0.9);
        P.part('box', box, 0.52, 0.1, 0.3, green, 0.9);
        P.part('box', box, 0.52, 0.3, 0.1, green, 0.9);
        P.part('box', box, 0.3, 0.42, 0.1, green, 0.9);
        P.part('box', box, 0.1, 0.42, 0.3, green, 0.9);
      });
      bits.forEach(function (b) { P.part('box', place(b.x, b.y, b.z, b.life * 9, b.life * 7), b.size, b.size, b.size, b.color, 0.75); });

      // the ship itself, from close to far. A room behind a shut door isn't there
      P.still(meshes[r]);
      if (meshes[r + 1] && here.door.open) P.still(meshes[r + 1]);
      if (r && !here.shut) P.still(meshes[r - 1]);

      // see-through things last: shadows, beams, the flash
      P.look(0.35 + 0.1 * Math.sin(time * 4), 0);
      G.drops.forEach(function (p) { P.part('tube', place(p.x, p.y + 0.03, p.z), 1.3, 0.03, 1.3, [0.2, 1, 0.45], 1); });
      P.look(0.45, 0);
      G.aliens.forEach(function (a) { if (a.dead < 1 && a.y >= 0 && a.state !== 'digging') P.part('ball', place(a.x, a.state === 'falling' ? 0.02 : a.y + 0.02, a.z), 1.1 * a.size, 0.02, 1.1 * a.size, [0, 0, 0], 1); });
      // the floor glows where one is about to come up
      G.aliens.forEach(function (a) {
        if (a.state !== 'digging' || a.wait > SET.camping.warning) return;
        var near = 1 - a.wait / SET.camping.warning, wide = SET.camping.hitsWithin * 2;
        P.look(0.3 + 0.2 * Math.sin(time * 25), 0);
        P.part('tube', place(a.x, 0.03, a.z), wide, 0.03, wide, [1, 0.3, 0.05], 1);
        P.look(0.75, 0);
        P.part('tube', place(a.x, 0.05, a.z), wide * near, 0.04, wide * near, [1, 0.6, 0.1], 1);
      });
      var b = G.boss;
      if (b && b.end) {
        var h = G.bossHead(), side = Math.atan2(b.end.x - h.x, b.end.z - h.z);
        [-0.6, 0.6].forEach(function (s) {
          var from = { x: h.x + Math.cos(side) * s + Math.sin(side) * 1.2, y: h.y + 0.1, z: h.z - Math.sin(side) * s + Math.cos(side) * 1.2 };
          if (b.mode === 'charging') { P.look(0.35 + 0.25 * Math.sin(time * 30), 0); P.line('box', from, b.end, 0.035, [1, 0.2, 0.2], 1); return; }
          P.look(0.4, 0);
          P.line('tube', from, b.end, 0.01, [1, 0.2, 0.2], 1);
          P.line('box', from, b.end, 0.55 + Math.sin(time * 50) * 0.08, [1, 0.25, 0.2], 1);
          P.look(0.9, 0);
          P.line('box', from, b.end, 0.2, [1, 0.9, 0.8], 1);
        });
        if (b.mode === 'beam') { P.look(0.5, 0); P.part('ball', place(b.end.x, b.end.y, b.end.z), 1.7, 1.7, 1.7, [1, 0.5, 0.25], 1); }
        else { P.look(0.35, 0); P.part('tube', place(b.end.x, Math.max(0.03, b.end.y), b.end.z), 2, 0.03, 2, [1, 0.15, 0.1], 1); }
      }
      var away = G.sprinting ? 0.16 : 0, busy = G.reloading > 0 ? Math.sin(Math.min(1, G.reloading / SET.reloadSeconds) * Math.PI) : 0, sway = Math.sin(G.bob) * 0.008 * Math.min(1, G.moving / 4);
      var gun = mul(c.world, place(0.18 + sway, -0.185 - busy * 0.13 - away * 0.35 + Math.abs(sway), 0.52 - kick * 0.05, -0.05 - away * 2, -kick * 0.16 + busy * 0.9 + away * 1.8, busy * 0.5));
      var muzzle = mul(gun, place(0, 0.045, 0.25)), mz = { x: muzzle[12], y: muzzle[13], z: muzzle[14] };
      P.look(0.6, 0);
      tracers.forEach(function (t) { P.line('box', mz, t.to, 0.02, [1, 0.9, 0.5], 1); });
      if (G.over === 'dead') return P.flush();

      P.nearer();
      P.look(1, 0);
      function part(shape, x, y, z, w, h, d, color, glow, rx) { P.part(shape, mul(gun, place(x, y, z, 0, rx)), w, h, d, color, glow); }
      part('box', 0, 0.045, 0.07, 0.036, 0.042, 0.27, [0.32, 0.33, 0.38]);                          // slide
      part('box', 0, 0.015, 0.06, 0.032, 0.03, 0.22, [0.16, 0.16, 0.19]);
      part('box', 0, -0.045, -0.03, 0.032, 0.12, 0.055, [0.12, 0.12, 0.14], 0, -0.25);              // grip
      part('box', 0, 0.071, 0.19, 0.006, 0.014, 0.012, [1, 0.2, 0.15], 1);                          // sights
      part('box', -0.011, 0.071, -0.05, 0.006, 0.012, 0.012, [0.3, 1, 0.6], 0.9);
      part('box', 0.011, 0.071, -0.05, 0.006, 0.012, 0.012, [0.3, 1, 0.6], 0.9);
      part('box', 0, 0.045, 0.207, 0.02, 0.02, 0.01, [0.02, 0.02, 0.02]);
      part('box', 0.0185, 0.045, 0.05, 0.002, 0.012, 0.12, [0.9, 0.15, 0.1], 0.6);                  // a red stripe, for rojo
      if (busy < 0.75) part('box', 0, -0.075 - busy * 0.2, -0.04, 0.026, 0.1, 0.042, [0.4, 0.4, 0.44], 0, -0.25);      // the magazine drops out
      part('ball', 0.004, -0.055, -0.025, 0.074, 0.105, 0.1, [0.62, 0.42, 0.3]);                   // hand and sleeve
      part('ball', 0.02, -0.1, -0.14, 0.085, 0.085, 0.3, [0.55, 0.1, 0.09], 0, 0.45);
      if (flash > 0.35) { P.look(flash * 0.9, 0); P.part('ball', muzzle, 0.09 * flash, 0.09 * flash, 0.16 * flash, [1, 0.85, 0.4], 1); }
      P.look(1, 0);
      P.flush();
    }

    /* ---------------- the loop ---------------- */
    var stillDrawn = '';
    function loop(now) {
      if (closed) return;
      frame = requestAnimationFrame(loop);
      var dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      if (mode === 'playing') advance(dt);
      keepUp(dt);
      // nothing moves behind the menu, so one picture is enough until something changes
      var still = mode + canvas.width + 'x' + canvas.height;
      if (mode === 'playing' || still !== stillDrawn) { stillDrawn = mode === 'playing' ? '' : still; if (G && mode !== 'won') draw(); }
    }
    function advance(dt) {
      var input = {
        x: (keys.d ? 1 : 0) - (keys.a ? 1 : 0) + stickAt.x, z: (keys.w ? 1 : 0) - (keys.s ? 1 : 0) + stickAt.z,
        sprint: !!keys.shift || touch && stickAt.z > 0.9, use: use || touch && !!G.door(), jump: jump > 0
      };
      use = false;
      // small steps, so it's the same fight at any frame rate
      for (var t = dt; t > 1e-6 && mode === 'playing'; t -= 1 / 90) { G.step(Math.min(t, 1 / 90), input); input.use = false; if (!G.grounded) input.jump = jump = 0; }
      if (mode !== 'playing') return;
      jump = Math.max(0, jump - dt);
      if (trigger > 0) { trigger -= dt; if (G.shoot()) trigger = 0; }
      dip = Math.max(0, dip - dt * 5);
      kick = Math.max(0, kick - dt * 8);
      flash = Math.max(0, flash - dt * 16);
      shake = Math.max(0, shake - dt * 2.5);
      if (G.boss && G.boss.dead && Math.random() < dt * 14) {
        var h = G.bossHead();
        splat({ x: h.x + between(-3, 3), y: between(0.5, 6), z: h.z + between(-1, 3) }, Math.random() < 0.5 ? [1, 0.5, 0.15] : [0.5, 0.95, 0.25], 14, 5);
        shake = Math.max(shake, 0.7);
        if (sound) sound.crunch();
      }
      bits = bits.filter(function (b) {
        b.life -= dt;
        b.vy -= 9 * dt;
        b.x += b.vx * dt;
        b.y = Math.max(0.03, b.y + b.vy * dt);
        b.z += b.vz * dt;
        return b.life > 0;
      });
      tracers = tracers.filter(function (t) { t.life -= dt; return t.life > 0; });
      voice -= dt;
      if (voice <= 0) { voice = between(2.5, 6); if (sound && G.alive() && !G.over) sound.creepy(Math.random() < 0.5 ? 'growl' : 'moan', 0.7); }
      hud(dt);
      if (G.over === 'dead') {
        endWait -= dt;
        blackness = clamp(1 - (endWait - 0.4) / 1.4, 0, 1);
        black.style.opacity = blackness;
        if (endWait <= 0) close();
      }
    }
    var parts = {}, seen = new Map();
    function piece(s) { return parts[s] || (parts[s] = $(s)); }
    // only touches the page when something is different from the last picture
    function set(e, what, value) {
      var was = seen.get(e);
      if (!was) seen.set(e, was = {});
      if (was[what] === value) return;
      was[what] = value;
      if (what === 'text') e.textContent = value; else if (what === 'hidden') e.hidden = value; else e.style[what] = value;
    }
    function fade(e, least, by) { var now = +e.style.opacity; if (now !== least) e.style.opacity = Math.max(least, now - by); }
    function hud(dt) {
      var r = G.ship.rooms[G.room], left = G.left(), all = G.ship.rooms.length;
      set(piece('.ex-room b'), 'text', r.name);
      set(piece('.ex-room span'), 'text', 'Room ' + (G.room + 1) + ' of ' + all + (r.state === 'fighting' && !r.boss ? ' \u00b7 ' + fill(WORDS.left, { n: left }) : ''));
      set(piece('.ex-ammo b'), 'text', G.reloading > 0 ? '\u2026' : G.ammo);
      // right under the crosshair, whatever else is being said
      set(piece('.ex-reloading'), 'hidden', !(G.reloading > 0) || !!G.over);
      set(piece('.ex-reloading b'), 'text', WORDS.reloading);
      set(piece('.ex-reloading i'), 'transform', 'scaleX(' + clamp(1 - G.reloading / SET.reloadSeconds, 0, 1) + ')');
      piece('.ex-ammo').classList.toggle('is-low', G.ammo < 6);
      Array.prototype.forEach.call(lives.children, function (l, n) { l.classList.toggle('is-gone', n >= G.lives); });
      fade(hurtEl, G.lives < 2 ? 0.35 : 0, dt * 1.5);
      fade(mark, 0, dt * 6);
      var b = G.boss, bar = piece('.ex-boss');
      set(bar, 'hidden', !b || !b.awake);
      if (b) set(piece('.ex-boss i'), 'transform', 'scaleX(' + b.health / BOSS.health + ')');
      tipFor -= dt;
      if (tipFor > 0 || G.over) return;
      tip.classList.remove('is-loud');
      var words = G.door() ? (touch ? WORDS.openDoorTouch : WORDS.openDoor) : G.fullPack ? WORDS.packFull : drag ? WORDS.noMouse : G.ammo < 6 && !touch && !G.reloading ? WORDS.reload : '';
      if (tip.textContent !== words) tip.textContent = words;
    }

    /* ---------------- leaving ---------------- */
    function close(again) {
      if (closed) return;
      closed = true;
      cancelAnimationFrame(frame);
      unlock();
      listen('removeEventListener');
      if (sound) { sound.dread(false); sound.music('main'); }
      others.forEach(function (c) { c.inert = false; });
      document.documentElement.classList.remove('aim-open');
      if (P) P.free();
      el.remove();
      done(result, again === true);
    }
    function listen(how) {
      document[how]('pointerlockchange', lockChanged);
      document[how]('mousemove', moved);
      document[how]('mousedown', pressed);
      document[how]('keydown', keyDown, true);
      document[how]('keyup', keyUp, true);
      document[how]('visibilitychange', hidden);
      window[how]('blur', lost);
      window[how]('resize', resize);
      if (!touch) return;
      document[how]('pointermove', fingerMove);
      document[how]('pointerup', fingerUp);
      document[how]('pointercancel', fingerUp);
    }
    listen('addEventListener');
    if (touch) { el.addEventListener('pointerdown', fingerDown); $('.aim-pause').addEventListener('click', pause); }
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    go.addEventListener('click', function () { if (mode === 'won') close(true); else start(); });
    leave.addEventListener('click', function () { close(); });
    resize();
    show('setup');
    frame = requestAnimationFrame(loop);
    // for testing: the fight itself, and a way to move it along by hand
    return { game: function () { return G; }, start: start, advance: advance, draw: draw, keys: function (k) { keys = k; }, use: function () { use = true; } };
  }

  window.PIZZA_EXPLORER = { play: play, touchOnly: touchOnly, newGame: newGame };
})();
