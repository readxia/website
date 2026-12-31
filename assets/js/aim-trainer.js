/* rojo — aim trainer, the shooting mini games inside pizza clicker
   A first person room with three modes:
     grid    pizzas pop up in a grid, like Gridshot
     random  small pizzas pop up anywhere on the wall
     track   hold to shoot, and follow one pizza that strafes and jumps
   Prices, sizes, speeds and payouts are in pizza-settings.js under miniGames.

   Aim matches Valorant: 0.07 degrees of turn per mouse count at sensitivity 1, and a
   103 degree wide view on a 16:9 screen. The mouse is locked with unadjustedMovement,
   which skips the mouse acceleration in the computer's settings (Chrome and Edge).

   On a touch screen you drag to look around and press a shoot button, like a mobile shooter.
*/
(function () {
  'use strict';

  var COUNTDOWN = 1.5;           // seconds before a round starts, or goes on after a pause. Shown as 3, 2, 1
  var DEGREES_PER_COUNT = 0.07;
  var RAD = Math.PI / 180;
  var TAN_HALF_HEIGHT = Math.tan(103 / 2 * RAD) * 9 / 16;   // half the view's height, from 103 wide at 16:9
  // mouse: a Valorant sensitivity. touch: 1 means the room moves exactly as far as your finger
  var MOUSE = { key: 'rojo-aim-sensitivity', label: 'Valorant sensitivity', start: 0.4, min: 0.01, max: 10, from: 0.05, to: 1.5, step: 0.005 };
  var TOUCH = { key: 'rojo-aim-touch-sensitivity', label: 'Drag sensitivity', start: 1.5, min: 0.1, max: 10, from: 0.5, to: 4, step: 0.05 };

  // the room, in meters, with your eyes at 0,0,0 looking along z
  var ROOM = { left: -9, right: 9, floor: -3, top: 6, back: -6, front: 10 };
  var WALL_Z = 9, SPACING = 1.35, RADIUS = 0.48, GRID_Y = 0.6;

  var HOW = {
    grid: 'Shoot as many pizzas as you can in {s} seconds.',
    random: 'Shoot as many small pizzas as you can in {s} seconds.',
    track: 'Hold down left click and stay on the pizza for {s} seconds.'
  };
  var HOW_TOUCH = {
    grid: 'Drag to aim, and tap Shoot to hit as many pizzas as you can in {s} seconds.',
    random: 'Drag to aim, and tap Shoot to hit as many small pizzas as you can in {s} seconds.',
    track: 'Hold Shoot and drag to stay on the pizza for {s} seconds.'
  };

  function canPlay() {
    return usesTouch() || ('requestPointerLock' in Element.prototype && window.matchMedia('(any-pointer: fine)').matches);
  }

  // phones and tablets, where a finger is the main way to point
  function usesTouch() { return navigator.maxTouchPoints > 0 && window.matchMedia('(pointer: coarse)').matches; }

  function loadSens(kind) {
    try { return validSens(localStorage.getItem(kind.key), kind) || kind.start; } catch (e) { return kind.start; }
  }
  function validSens(v, kind) {
    v = parseFloat(v);
    return v >= kind.min && v <= kind.max ? v : 0;
  }

  /* onDone(hits) pays the player and returns the text to show. onClose runs when they leave. */
  function play(cfg, onDone, onClose) {
    var touch = usesTouch(), kind = touch ? TOUCH : MOUSE;
    var sound = window.PIZZA_SOUND;
    var el = document.createElement('div');
    el.className = 'aim' + (touch ? ' is-touch' : '');
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', cfg.name);
    el.innerHTML =
      '<canvas></canvas>' +
      '<div class="aim-hud"><span class="aim-time"></span><span class="aim-hits"></span></div>' +
      '<div class="aim-count"></div>' +
      '<button type="button" class="aim-pause" aria-label="Pause"></button>' +
      '<button type="button" class="aim-shoot">Shoot</button>' +
      '<div class="aim-panel">' +
        '<h2></h2><p class="aim-text" role="status"></p>' +
        '<label for="aim-sens">' + kind.label + '</label>' +
        '<div class="aim-sens"><input type="range" min="' + kind.from + '" max="' + kind.to + '" step="' + kind.step + '" aria-label="' + kind.label + ' slider">' +
        '<input id="aim-sens" type="number" min="' + kind.min + '" max="' + kind.max + '" step="any" inputmode="decimal"></div>' +
        '<p class="aim-warn" role="alert"></p>' +
        '<div class="aim-buttons"><button type="button" class="aim-go"></button><button type="button" class="aim-leave"></button></div>' +
      '</div>';
    var $ = function (s) { return el.querySelector(s); };
    var tracking = cfg.mode === 'track';
    // tracking happens on the ground, with your eyes at a normal height above it
    var room = tracking ? Object.assign({}, ROOM, { floor: -1.7, top: 5.8 }) : ROOM;
    var radius = RADIUS * cfg.targetSize;
    var canvas = $('canvas'), ctx = canvas.getContext('2d', { alpha: false });
    var panel = $('.aim-panel'), title = $('h2'), text = $('.aim-text'), warn = $('.aim-warn');
    var go = $('.aim-go'), leave = $('.aim-leave');
    var slider = $('.aim-sens [type="range"]'), number = $('#aim-sens');
    var shootBtn = $('.aim-shoot'), pauseBtn = $('.aim-pause');
    if (sound) { panel.appendChild(sound.controls()); sound.music('mini'); }
    var timeEl = $('.aim-time'), hitsEl = $('.aim-hits'), countEl = $('.aim-count');

    var others = Array.prototype.filter.call(document.body.children, function (c) { return !c.inert; });
    others.forEach(function (c) { c.inert = true; });
    document.body.appendChild(el);
    document.documentElement.classList.add('aim-open');

    // drawn once up front, since drawing an svg every frame is slow
    var pizza = document.createElement('canvas');
    pizza.width = pizza.height = 512;
    var img = new Image();
    img.onload = function () { pizza.getContext('2d').drawImage(img, 0, 0, 512, 512); };
    img.src = 'assets/pizza.svg';

    var mode = 'setup';          // setup, countdown, playing, paused, done
    var sens = loadSens(kind);
    var yaw = 0, pitch = 0;
    var left, hits, shots, count, targets, pops = [];
    var kick = 0, flash = 0, lockedAt = 0, last = 0, frame = 0, closed = false;
    var held = false, cooldown = 0, marker = 0;      // tracking: trigger, time to the next shot, hit marker
    var noRawOk = false;         // they chose to play without raw input

    /* ---------------- sensitivity ---------------- */
    function setSens(v, from) {
      v = validSens(v, kind);
      if (!v) return;
      sens = v;
      if (from !== slider) slider.value = v;
      if (from !== number) number.value = +v.toFixed(3);
      try { localStorage.setItem(kind.key, String(v)); } catch (e) { /* just not remembered */ }
    }
    slider.addEventListener('input', function () { setSens(slider.value, slider); });
    number.addEventListener('input', function () { setSens(number.value, number); });
    number.addEventListener('change', function () { number.value = +sens.toFixed(3); });
    number.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); start(); } });
    setSens(sens);

    /* ---------------- targets ---------------- */
    function spawnRandom(old) {
      var spot, tries = 0;
      do {
        spot = {
          x: (Math.random() - 0.5) * cfg.width,
          y: GRID_Y + (Math.random() - 0.5) * cfg.height,
          z: WALL_Z, age: 0
        };
        // not touching another one, and not right where the last one was
      } while (++tries < 100 && targets.concat(old || []).some(function (t) {
        return Math.hypot(t.x - spot.x, t.y - spot.y) < (t === old ? 1.5 : radius * 3);
      }));
      targets.push(spot);
    }

    /* A pizza that moves like an Overwatch player strafing. On the ground it can turn
       around quickly. In the air it keeps the speed it jumped with until it lands. */
    var EDGE = 6;
    function spawnRunner() {
      targets.push({
        x: 0, y: room.floor + cfg.headHeight, z: WALL_Z, age: 1,
        vx: 0, up: 0, air: false, dir: Math.random() < 0.5 ? -1 : 1,
        turnIn: between(0.4, 0.9), jumpIn: between(0.5, 1.5) * cfg.jumpEvery, quick: 0
      });
    }
    function between(a, b) { return a + Math.random() * (b - a); }
    function nextTurn(t) {
      // mostly steady strafes, now and then a few quick ones in a row
      var r = Math.random();
      if (t.quick < 3 && r < (t.quick ? 0.45 : 0.18)) { t.quick++; return between(0.16, 0.3); }
      t.quick = 0;
      return r < 0.82 ? between(0.4, 0.95) : between(0.95, 1.5);
    }
    function moveRunner(t, dt) {
      var ground = room.floor + cfg.headHeight;     // where the head is while standing
      t.turnIn -= dt;
      t.jumpIn -= dt;
      if (t.air) {
        t.up -= 8 * cfg.jumpHeight / (cfg.jumpTime * cfg.jumpTime) * dt;
        t.y += t.up * dt;
        if (t.y <= ground) { t.y = ground; t.air = false; }
      } else {
        if (t.x * t.dir > EDGE) { t.dir = -t.dir; t.turnIn = between(0.5, 1); }
        else if (t.turnIn <= 0) { t.dir = -t.dir; t.turnIn = nextTurn(t); }
        var step = cfg.moveSpeed / cfg.turnTime * dt, want = t.dir * cfg.moveSpeed;
        t.vx += Math.max(-step, Math.min(step, want - t.vx));
        // it can't steer in the air, so it only jumps when there's room to land
        if (t.jumpIn <= 0 && Math.abs(t.x + t.vx * cfg.jumpTime) < EDGE + 1) {
          t.air = true;
          t.up = 4 * cfg.jumpHeight / cfg.jumpTime;
          t.jumpIn = cfg.jumpTime + between(0.5, 1.5) * cfg.jumpEvery;
        }
      }
      t.x += t.vx * dt;
    }

    function spawn(old) {
      if (tracking) { spawnRunner(); return; }
      if (cfg.mode === 'random') { spawnRandom(old); return; }
      var avoid = old ? old.cell : -1;
      var free = [];
      for (var i = 0; i < cfg.columns * cfg.rows; i++) {
        if (i !== avoid && !targets.some(function (t) { return t.cell === i; })) free.push(i);
      }
      if (!free.length) return;
      var cell = free[Math.floor(Math.random() * free.length)];
      targets.push({
        cell: cell, age: 0,
        x: (cell % cfg.columns - (cfg.columns - 1) / 2) * SPACING,
        y: GRID_Y + ((cfg.rows - 1) / 2 - Math.floor(cell / cfg.columns)) * SPACING,
        z: WALL_Z
      });
    }
    function newRun() {
      left = cfg.seconds; hits = 0; shots = 0;
      targets = []; pops = [];
      cooldown = 0;
      yaw = pitch = 0;
      for (var i = 0; i < (tracking ? 1 : cfg.targets); i++) spawn();
    }

    /* ---------------- screens ---------------- */
    function show(newMode) {
      mode = newMode;
      var open = mode === 'setup' || mode === 'paused' || mode === 'done';
      panel.hidden = !open;
      $('.aim-hud').hidden = mode === 'setup' || mode === 'done';
      countEl.hidden = mode !== 'countdown';
      shootBtn.hidden = pauseBtn.hidden = open || !touch;
      if (!open) return;
      held = false;
      go.hidden = mode === 'done';          // one round, and then the game needs a break (see gameCooldown)
      if (mode === 'setup') {
        title.textContent = cfg.name;
        text.textContent = (touch ? HOW_TOUCH : HOW)[cfg.mode].replace('{s}', cfg.seconds) +
          (!touch ? ' Press Esc to pause.' : window.innerHeight > window.innerWidth ? ' Turn your phone sideways to see more of the room.' : '');
        go.textContent = 'Start';
        leave.textContent = 'Leave';
      } else if (mode === 'paused') {
        title.textContent = 'Paused';
        text.textContent = Math.ceil(left) + ' seconds left, ' + hits + ' hit so far.';
        go.textContent = 'Keep going';
        leave.textContent = 'Stop and get paid';
      } else {
        title.textContent = hits + (tracking ? ' shot' : ' pizza') + (hits === 1 ? '' : 's') + ' hit';
        leave.textContent = 'Leave';
      }
      (go.hidden ? leave : go).focus();
    }
    function finish() {
      var reward = onDone(hits);
      show('done');
      text.textContent = reward + (shots ? ' ' + Math.round(hits / shots * 100) + '% accuracy.' : '');
      if (document.pointerLockElement === canvas) document.exitPointerLock();
    }

    /* ---------------- locking the mouse ---------------- */
    var asking = false;
    function start() {
      if (asking || closed || mode === 'done') return;
      if (touch) { begin(); return; }
      asking = true;
      warn.textContent = '';
      lock().then(function () { asking = false; }, function (err) {
        asking = false;
        warn.textContent = err && err.noRaw
          ? 'This browser can\'t turn off mouse acceleration, so your aim won\'t match Valorant. Use Chrome or Edge on a computer, or press Start again to play anyway.'
          : err && err.name === 'WrongDocumentError'
            ? 'The mouse couldn\'t be locked. Try again, and if it keeps happening, open this page in Chrome or Edge.'
            : 'The mouse couldn\'t be locked. Wait a second, then try again.';
      });
    }
    function lock() {
      if (noRawOk) return Promise.resolve(canvas.requestPointerLock());
      // browsers that don't know the option never look at it, which gives them away
      var looked = false;
      var options = { get unadjustedMovement() { looked = true; return true; } };
      var noRaw = function () {
        noRawOk = true;
        if (document.pointerLockElement === canvas) document.exitPointerLock();
        return Promise.reject({ noRaw: true });
      };
      return Promise.resolve(canvas.requestPointerLock(options)).then(function () {
        return looked ? undefined : noRaw();
      }, function (err) {
        return err && err.name === 'NotSupportedError' ? noRaw() : Promise.reject(err);
      }).then(begin);
    }
    function begin() {
      if (closed) { if (!touch) document.exitPointerLock(); return; }
      if ((!touch && document.pointerLockElement !== canvas) || mode === 'countdown' || mode === 'playing') return;
      if (mode !== 'paused') newRun();
      lockedAt = performance.now();
      count = COUNTDOWN;
      show('countdown');
    }
    function lockChanged() {
      if (document.pointerLockElement === canvas) {
        if (noRawOk) begin();
      } else if (!touch) {
        pause();
      }
    }
    function pause() { if (mode === 'countdown' || mode === 'playing') show('paused'); }

    /* ---------------- aiming and shooting ---------------- */
    function moved(e) {
      if (document.pointerLockElement !== canvas) return;
      if (performance.now() - lockedAt < 50) return;   // browsers can report a jump right after locking
      turn(e.movementX, e.movementY, DEGREES_PER_COUNT * sens * RAD);
    }
    function turn(x, y, amount) {
      yaw += x * amount;
      pitch = Math.max(-89 * RAD, Math.min(89 * RAD, pitch - y * amount));
    }

    // Touch: any finger that moves turns the view, even the one holding Shoot, so you can
    // aim with one thumb and shoot with the other, or do both with one.
    var fingers = {}, trigger = null;
    function fingerDown(e) {
      if (!panel.hidden || e.target === pauseBtn) return;
      e.preventDefault();
      fingers[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (e.target !== shootBtn) return;
      trigger = e.pointerId;
      held = true;
      shootBtn.classList.add('is-down');
      if (mode === 'playing' && !tracking) shoot();
    }
    function fingerMove(e) {
      var f = fingers[e.pointerId];
      if (!f) return;
      if (panel.hidden) {
        // dragging pulls your aim along, so moving right looks right
        turn(e.clientX - f.x, e.clientY - f.y, sens * Math.atan(TAN_HALF_HEIGHT * 2 / window.innerHeight));
      }
      f.x = e.clientX;
      f.y = e.clientY;
    }
    function fingerUp(e) {
      delete fingers[e.pointerId];
      if (e.pointerId !== trigger) return;
      trigger = null;
      held = false;
      shootBtn.classList.remove('is-down');
    }
    function hiddenTab() { if (document.hidden) pause(); }
    function pressed(e) {
      if (e.button !== 0 || document.pointerLockElement !== canvas) return;
      held = true;
      if (mode === 'playing' && !tracking) shoot();
    }
    function released(e) { if (e.button === 0) held = false; }
    function shoot() {
      shots++;
      if (sound) sound.shot(tracking);
      kick = tracking ? 0.35 : 1;
      flash = 1;
      for (var i = 0; i < targets.length; i++) {
        var p = view(targets[i]);
        // the same maths as the drawing, so what you see is what you hit
        if (p.z > 0 && Math.hypot(p.x, p.y) <= radius) {
          if (sound) sound.ding(tracking);
          if (tracking) { hits++; marker = 1; return; }
          var t = targets.splice(i, 1)[0];
          hits++;
          pops.push({ x: t.x, y: t.y, z: t.z, age: 0 });
          spawn(t);
          return;
        }
      }
    }

    /* ---------------- drawing ---------------- */
    var W, H, focal;
    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.width = Math.round(window.innerWidth * dpr);
      H = canvas.height = Math.round(window.innerHeight * dpr);
      focal = H / 2 / TAN_HALF_HEIGHT;
    }
    // where a point in the room is, as seen from the current aim
    function view(p) {
      var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      var x = p.x * cy - p.z * sy, z = p.x * sy + p.z * cy;
      return { x: x, y: p.y * cp - z * sp, z: p.y * sp + z * cp };
    }
    var NEAR = 0.05;
    function trace(points, close) {
      var v = points.map(view), out = [];
      for (var i = 0; i < v.length; i++) {
        var a = v[i], b = v[(i + 1) % v.length];
        if (a.z >= NEAR) out.push(a);
        if ((close || i < v.length - 1) && (a.z >= NEAR) !== (b.z >= NEAR)) {
          var k = (NEAR - a.z) / (b.z - a.z);
          out.push({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: NEAR });
        }
      }
      out.forEach(function (p, i) {
        ctx[i ? 'lineTo' : 'moveTo'](W / 2 + p.x / p.z * focal, H / 2 - p.y / p.z * focal);
      });
    }
    function pt(x, y, z) { return { x: x, y: y, z: z }; }
    function face(color, points) {
      ctx.fillStyle = color;
      ctx.beginPath();
      trace(points, true);
      ctx.fill();
    }
    function drawRoom() {
      var r = room, i;
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(0, 0, W, H);
      face('#2b2622', [pt(r.left, r.floor, r.back), pt(r.right, r.floor, r.back), pt(r.right, r.floor, r.front), pt(r.left, r.floor, r.front)]);
      face('#191614', [pt(r.left, r.top, r.back), pt(r.right, r.top, r.back), pt(r.right, r.top, r.front), pt(r.left, r.top, r.front)]);
      face('#3b3530', [pt(r.left, r.floor, r.front), pt(r.right, r.floor, r.front), pt(r.right, r.top, r.front), pt(r.left, r.top, r.front)]);
      face('#322d28', [pt(r.left, r.floor, r.back), pt(r.left, r.floor, r.front), pt(r.left, r.top, r.front), pt(r.left, r.top, r.back)]);
      face('#322d28', [pt(r.right, r.floor, r.back), pt(r.right, r.floor, r.front), pt(r.right, r.top, r.front), pt(r.right, r.top, r.back)]);
      face('#322d28', [pt(r.left, r.floor, r.back), pt(r.right, r.floor, r.back), pt(r.right, r.top, r.back), pt(r.left, r.top, r.back)]);
      ctx.strokeStyle = 'rgba(243, 220, 174, 0.09)';
      ctx.lineWidth = H / 700;
      ctx.beginPath();
      for (i = r.left; i <= r.right; i += 1.5) {
        trace([pt(i, r.floor, r.back), pt(i, r.floor, r.front), pt(i, r.top, r.front)]);
      }
      for (i = r.back; i <= r.front; i += 1.6) {
        trace([pt(r.left, r.top, i), pt(r.left, r.floor, i), pt(r.right, r.floor, i), pt(r.right, r.top, i)]);
      }
      for (i = r.floor; i <= r.top; i += 1.5) {
        trace([pt(r.left, i, r.back), pt(r.left, i, r.front), pt(r.right, i, r.front), pt(r.right, i, r.back)]);
      }
      ctx.stroke();
    }
    function drawPizza(t, scale, alpha) {
      var p = view(t);
      if (p.z < NEAR) return;
      // the crust fills 96% of the drawing
      var size = radius / 0.96 * scale * focal / p.z;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(W / 2 + p.x / p.z * focal, H / 2 - p.y / p.z * focal);
      ctx.drawImage(pizza, -size, -size, size * 2, size * 2);
      ctx.restore();
    }
    function drawShadow(t) {
      var ring = [], high = t.y - cfg.headHeight - room.floor;
      for (var i = 0; i < 20; i++) {
        var a = i / 20 * Math.PI * 2;
        ring.push(pt(t.x + Math.cos(a) * 0.45, room.floor, t.z + Math.sin(a) * 0.25));
      }
      face('rgba(0, 0, 0, ' + (0.5 - Math.min(0.3, high * 0.25)) + ')', ring);
    }
    function shape(color, points) {
      ctx.fillStyle = color;
      ctx.beginPath();
      points.forEach(function (p, i) { ctx[i ? 'lineTo' : 'moveTo'](p[0], p[1]); });
      ctx.closePath();
      ctx.fill();
    }
    // held at the bottom right, pointing at the middle: a rifle for tracking, else a pistol
    function drawGun() {
      var u = H / 100;
      ctx.save();
      ctx.translate(W / 2 + (30 + kick * 1.5) * u, H + (4 + kick * 3) * u);
      ctx.rotate(-kick * 0.05);
      ctx.scale(u, u);
      if (flash > 0.3) {
        var glow = ctx.createRadialGradient(-14.5, -29, 0, -14.5, -29, 8);
        glow.addColorStop(0, 'rgba(255, 236, 170, ' + flash + ')');
        glow.addColorStop(1, 'rgba(255, 150, 40, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(-23, -38, 17, 17);
      }
      if (tracking) {
        shape('#1c1f26', [[-16.8, -28], [-14, -28.4], [-6, -22.5], [-9, -19.5]]);           // barrel
        shape('#8a5a3c', [[-1, 0], [1, -10], [9, -12], [17, -6], [24, 8], [2, 8]]);         // hand
        shape('#14161b', [[-6, -13], [0, -10], [1, 2], [-6, 2]]);                           // magazine
        shape('#272b34', [[-11, -23], [4, -10], [4, 0], [-11, -16.5]]);                     // left side
        shape('#39404d', [[-11, -23], [-5.5, -24.5], [18, -14], [18, 2], [4, 0], [4, -10]]); // body
        shape('#4c5565', [[-11, -23], [-5.5, -24.5], [18, -14], [4, -10]]);                 // top
        shape('#5fc8ff', [[-9.5, -20.3], [2.6, -9.6], [2.6, -7.8], [-9.5, -18.6]]);         // light strip
        shape('#14161b', [[-4, -23.5], [-1.5, -24.5], [7, -20.5], [7, -14.5], [3.5, -14], [-4, -19.5]]); // sight
        ctx.restore();
        return;
      }
      shape('#8a5a3c', [[-1, 0], [1, -12], [9, -14], [17, -8], [24, 6], [2, 6]]);        // hand
      shape('#17171a', [[-3, 0], [-1, -14], [8, -14], [9, 2]]);                          // grip
      shape('#26262b', [[-16.5, -27], [-13, -24.5], [1, -10], [-2.5, -9.5], [-16.5, -24.5]]); // side
      shape('#3a3a42', [[-16.5, -29], [-12.5, -29], [9, -19], [9, -11], [1, -10], [-16.5, -25]]); // slide
      shape('#55555f', [[-16.5, -29], [-12.5, -29], [9, -19], [2, -18.5]]);              // top
      shape('#e0261b', [[-15.2, -30.2], [-14, -30.2], [-13.6, -28.8], [-15.4, -28.8]]);  // front sight
      shape('#17171a', [[2, -20.6], [4, -20.6], [4.6, -18.4], [2, -18.4]]);              // rear sight
      shape('#17171a', [[6, -20.6], [8, -20.6], [9, -18.6], [6.4, -18.4]]);
      ctx.restore();
    }
    function drawCrosshair() {
      var u = Math.max(1, Math.round(H / 540)), gap = 3 * u, len = 6 * u, w = 2 * u;
      var x = Math.round(W / 2), y = Math.round(H / 2);
      [['#000', u], ['#5ff5e4', 0]].forEach(function (pass) {
        var o = pass[1];
        ctx.fillStyle = pass[0];
        [[x - gap - len, y - w / 2, len, w], [x + gap, y - w / 2, len, w],
          [x - w / 2, y - gap - len, w, len], [x - w / 2, y + gap, w, len]].forEach(function (b) {
          ctx.fillRect(b[0] - o, b[1] - o, b[2] + 2 * o, b[3] + 2 * o);
        });
      });
    }

    // four short ticks around the crosshair when a shot lands
    function drawMarker() {
      var u = H / 540;
      ctx.strokeStyle = 'rgba(255, 255, 255, ' + marker + ')';
      ctx.lineWidth = 2 * u;
      ctx.beginPath();
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (d) {
        ctx.moveTo(W / 2 + d[0] * 8 * u, H / 2 + d[1] * 8 * u);
        ctx.lineTo(W / 2 + d[0] * 13 * u, H / 2 + d[1] * 13 * u);
      });
      ctx.stroke();
    }

    /* ---------------- the loop ---------------- */
    function loop(now) {
      if (closed) return;
      frame = requestAnimationFrame(loop);
      // capped, so a freeze on a busy computer doesn't eat up the round
      var dt = last ? Math.min(0.25, (now - last) / 1000) : 0;
      last = now;
      if (mode === 'countdown') {
        count -= dt;
        if (count <= 0) show('playing');
      } else if (mode === 'playing') {
        left -= dt;
        if (tracking) {
          // small steps, so it moves the same at any frame rate
          for (var t = dt; t > 0; t -= 1 / 240) moveRunner(targets[0], Math.min(t, 1 / 240));
          cooldown -= dt;
          if (!held) cooldown = Math.max(0, cooldown);
          // += keeps a steady rate whatever the frame rate
          if (held && cooldown <= 0 && left > 0) { shoot(); cooldown += 1 / cfg.shotsPerSecond; }
        }
        if (left <= 0) { left = 0; finish(); }
      }
      kick = Math.max(0, kick - dt * 9);
      flash = Math.max(0, flash - dt * 14);
      marker = Math.max(0, marker - dt * 8);

      drawRoom();
      if (mode !== 'setup' && mode !== 'done') {
        targets.forEach(function (t) {
          t.age += dt;
          if (tracking) drawShadow(t);
          drawPizza(t, Math.min(1, 0.6 + t.age * 5), 1);
        });
      }
      pops = pops.filter(function (p) { p.age += dt; return p.age < 0.18; });
      pops.forEach(function (p) { drawPizza(p, 1 + p.age * 3, 0.6 * (1 - p.age / 0.18)); });
      drawGun();
      if (panel.hidden) { drawCrosshair(); if (marker) drawMarker(); }

      if (left !== undefined) {
        timeEl.textContent = left.toFixed(1);
        hitsEl.textContent = hits + ' hit';
        countEl.textContent = Math.ceil(count / COUNTDOWN * 3);
      }
    }

    /* ---------------- leaving ---------------- */
    function close() {
      closed = true;
      cancelAnimationFrame(frame);
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      document.removeEventListener('pointerlockchange', lockChanged);
      document.removeEventListener('mousemove', moved);
      document.removeEventListener('mousedown', pressed);
      document.removeEventListener('mouseup', released);
      window.removeEventListener('resize', resize);
      document.removeEventListener('pointermove', fingerMove);
      document.removeEventListener('pointerup', fingerUp);
      document.removeEventListener('pointercancel', fingerUp);
      document.removeEventListener('visibilitychange', hiddenTab);
      if (sound) sound.music('main');
      others.forEach(function (c) { c.inert = false; });
      document.documentElement.classList.remove('aim-open');
      el.remove();
      onClose();
    }
    go.addEventListener('click', start);
    leave.addEventListener('click', function () { if (mode === 'paused') finish(); else close(); });
    el.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && (mode === 'setup' || mode === 'done')) close();
      e.stopPropagation();
    });
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    document.addEventListener('pointerlockchange', lockChanged);
    document.addEventListener('mousemove', moved);
    document.addEventListener('mousedown', pressed);
    document.addEventListener('mouseup', released);
    window.addEventListener('resize', resize);
    if (touch) {
      el.addEventListener('pointerdown', fingerDown);
      document.addEventListener('pointermove', fingerMove);
      document.addEventListener('pointerup', fingerUp);
      document.addEventListener('pointercancel', fingerUp);
      document.addEventListener('visibilitychange', hiddenTab);
      pauseBtn.addEventListener('click', pause);
    }

    resize();
    show('setup');
    frame = requestAnimationFrame(loop);
  }

  window.PIZZA_MINIGAMES = window.PIZZA_MINIGAMES || {};
  window.PIZZA_MINIGAMES.aim = { canPlay: canPlay, play: play };
})();
