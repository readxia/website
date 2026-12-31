/* rojo — music and sounds for pizza clicker and its mini games
   The two tunes are original, written as notes below and played by the browser, so there
   are no audio files. To use your own music instead, see "sound" in pizza-settings.js.
   Browsers only allow sound after someone clicks or taps, so it starts on the first one.
*/
(function () {
  'use strict';

  var SET = (window.PIZZA_SETTINGS || {}).sound;
  var Ctx = window.AudioContext || window.webkitAudioContext;
  var KEY = 'rojo-pizza-sound';
  var on = { music: true, effects: true, pops: true };
  try {
    var saved = JSON.parse(localStorage.getItem(KEY)) || {};
    if (saved.music === false) on.music = false;
    if (saved.effects === false) on.effects = false;
    if (saved.pops === false) on.pops = false;
  } catch (e) { /* start with both on */ }

  /* ---------------- the tunes ----------------
     melody: a note and how many beats it lasts, bars split by |. r is a rest.
     chords: one per bar */
  var TUNES = {
    // a slow evening at a pizzeria: accordion waltz
    main: {
      bpm: 138, beats: 3, style: 'waltz',
      chords: 'F F Dm Dm Gm Gm C7 C7 F F7 Bb Bbm F C7 F C7 ' +
        'Dm A7 Dm Dm Gm D7 Gm Gm Bb C7 Am Dm Gm C7 F C7',
      melody: 'A4 1.5 C5 .5 F5 1 | E5 2 C5 1 | D5 1.5 F5 .5 A5 1 | G5 2 F5 1 | ' +
        'Bb4 1 D5 1 G5 1 | F5 1.5 E5 .5 D5 1 | E5 1 G4 1 Bb4 1 | C5 2 r 1 | ' +
        'A4 1.5 C5 .5 F5 1 | Eb5 2 C5 1 | D5 1 Bb4 1 F5 1 | Db5 2 F5 1 | ' +
        'C5 1 A5 1 G5 1 | E5 1.5 F5 .5 G5 1 | F5 3 | r 1 G4 1 Bb4 1 | ' +
        'D5 1 F5 .5 E5 .5 D5 1 | C#5 2 A4 1 | D5 1 E5 .5 F5 .5 A5 1 | D5 3 | ' +
        'G5 1 Bb5 .5 A5 .5 G5 1 | F#5 2 D5 1 | G5 1 A5 .5 Bb5 .5 D6 1 | G5 3 | ' +
        'D6 1 Bb5 1 F5 1 | E5 1 G5 1 C6 1 | C6 1.5 A5 .5 E5 1 | F5 1 E5 1 D5 1 | ' +
        'Bb4 1 D5 1 G5 1 | E5 1 C5 1 Bb4 1 | A4 2 C5 1 | C5 1 D5 1 E5 1'
    },
    // the dinner rush: quick and bouncy, like an arcade machine
    mini: {
      bpm: 160, beats: 4, style: 'arcade',
      chords: 'Em Em C D Em G Am B7 C D Bm Em Am D B7 B7',
      melody: 'E5 .5 G5 .5 B5 1 A5 .5 G5 .5 E5 1 | E5 .5 F#5 .5 G5 .5 E5 .5 B4 2 | ' +
        'C5 .5 E5 .5 G5 1 F#5 .5 E5 .5 C5 1 | D5 .5 F#5 .5 A5 .5 F#5 .5 D5 2 | ' +
        'E5 .5 G5 .5 B5 1 D6 .5 B5 .5 G5 1 | B5 .5 A5 .5 G5 .5 A5 .5 D5 2 | ' +
        'C5 .5 E5 .5 A5 1 G5 .5 E5 .5 C5 1 | B4 .5 D#5 .5 F#5 .5 A5 .5 B5 2 | ' +
        'G5 1 E5 .5 G5 .5 C6 1 B5 1 | A5 1 F#5 .5 A5 .5 D6 2 | ' +
        'B5 .5 F#5 .5 D5 .5 F#5 .5 B5 1 A5 1 | G5 .5 F#5 .5 E5 1 B4 2 | ' +
        'A4 .5 C5 .5 E5 .5 A5 .5 C6 1 A5 1 | F#5 .5 A5 .5 D6 .5 A5 .5 F#5 2 | ' +
        'B5 .5 A5 .5 F#5 .5 D#5 .5 B4 1 D#5 1 | F#5 1 A5 1 B5 1 r 1'
    },
    // the Explorer: a pulse in the dark, and a few lonely bells
    ship: {
      bpm: 104, beats: 4, style: 'ship',
      chords: 'Dm Dm Bb Bb Gm Gm A7 A7 Dm Dm Eb Eb Gm Bb A7 A7',
      melody: 'r 2 A5 2 | F5 1.5 E5 .5 D5 2 | r 2 D6 2 | C#6 1 A5 3 | r 1 Bb5 1 A5 1 G5 1 | D5 4 | r 2 E5 1 G5 1 | C#5 4 | ' +
        'A5 1.5 D6 .5 A5 2 | G#5 1 A5 3 | r 1 Bb5 1 G5 2 | Eb5 4 | D6 1 Bb5 1 G5 2 | F5 1 D5 1 Bb4 2 | A4 1 C#5 1 E5 1 G5 1 | Bb5 1 A5 3'
    },
    // the Mother Topping: fast, low and wrong
    boss: {
      bpm: 158, beats: 4, style: 'boss',
      chords: 'Cm Cm Db Db Cm Cm F#m G7 Cm Cm Db Db Abm Abm G7 G7 Fm Fm Cm Cm Db Db F#m G7',
      melody: 'r 4 | r 4 | r 4 | r 4 | C5 1.5 Db5 .5 C5 1 G4 1 | C5 1.5 Eb5 .5 F#5 2 | A5 1 F#5 1 C#5 2 | B4 1 D5 1 F5 1 Ab5 1 | ' +
        'G5 2 F#5 1 Eb5 1 | C5 1.5 Db5 .5 C5 2 | Ab5 2 F5 1 Db5 1 | F5 1 E5 1 Db5 2 | Eb5 1 B4 1 Ab4 2 | Ab5 1 G5 1 Eb5 2 | D5 .5 F5 .5 D5 .5 F5 .5 Ab5 2 | B5 2 G5 2 | ' +
        'C6 2 Ab5 1 F5 1 | C6 1 B5 1 C6 2 | G5 1 F#5 1 G5 1 Eb5 1 | C5 4 | Db6 1 C6 1 Db6 1 Ab5 1 | F5 1 Ab5 1 Db6 2 | C#6 1 A5 1 F#5 2 | G5 .5 Ab5 .5 G5 .5 Ab5 .5 B5 2'
    }
  };

  var STEPS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function step(name) { return STEPS[name[0]] + (name[1] === '#' ? 1 : name[1] === 'b' ? -1 : 0); }
  function midi(note) { return step(note) + 12 * (parseInt(note.slice(-1), 10) + 1); }
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function chord(name) {
    var root = step(name), kind = name.replace(/^[A-G][#b]?/, '');
    return { root: root, notes: [0, kind === 'm' ? 3 : 4, 7].concat(kind === '7' ? 10 : []) };
  }

  // Plays a tune into memory once, then it loops from there without any work during the game
  function render(tune) {
    var RATE = 22050, TAIL = 1.5;     // plenty for these soft sounds, and twice as quick to prepare
    var beat = 60 / tune.bpm, chords = tune.chords.split(' ');
    var length = chords.length * tune.beats * beat;
    var Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    var ac = new Offline(1, Math.ceil((length + TAIL) * RATE), RATE);

    var into = ac.destination;
    if (tune.style === 'boss') {        // everything a little broken
      into = ac.createWaveShaper();
      into.curve = new Float32Array(257).map(function (v, n) { return Math.tanh((n - 128) / 128 * 2.2) * 0.6; });
      into.connect(ac.destination);
    }
    function note(type, freq, at, long, vol, cutoff, soft) {
      var osc = ac.createOscillator(), gain = ac.createGain(), filter = ac.createBiquadFilter();
      osc.type = type;
      osc.frequency.value = freq;
      filter.type = 'lowpass';
      filter.frequency.value = cutoff;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(vol, at + (soft ? 0.04 : 0.006));
      if (soft) {
        gain.gain.setValueAtTime(vol, at + Math.max(0.05, long - 0.06));
        gain.gain.linearRampToValueAtTime(0, at + long + 0.05);
      } else {
        gain.gain.exponentialRampToValueAtTime(0.0005, at + long);
        gain.gain.linearRampToValueAtTime(0, at + long + 0.02);
      }
      osc.connect(filter); filter.connect(gain); gain.connect(into);
      osc.start(at); osc.stop(at + long + 0.1);
    }
    var hiss = ac.createBuffer(1, RATE / 4, RATE), h = hiss.getChannelData(0);
    for (var i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1;
    function noise(at, long, vol, above) {
      var src = ac.createBufferSource(), gain = ac.createGain(), filter = ac.createBiquadFilter();
      src.buffer = hiss;
      filter.type = 'highpass';
      filter.frequency.value = above;
      gain.gain.setValueAtTime(vol, at);
      gain.gain.exponentialRampToValueAtTime(0.0005, at + long);
      src.connect(filter); filter.connect(gain); gain.connect(into);
      src.start(at); src.stop(at + long);
    }
    function kick(at) {
      var osc = ac.createOscillator(), gain = ac.createGain();
      osc.frequency.setValueAtTime(140, at);
      osc.frequency.exponentialRampToValueAtTime(45, at + 0.12);
      gain.gain.setValueAtTime(0.5, at);
      gain.gain.exponentialRampToValueAtTime(0.0005, at + 0.18);
      osc.connect(gain); gain.connect(into);
      osc.start(at); osc.stop(at + 0.2);
    }

    var waltz = tune.style === 'waltz';
    chords.forEach(function (name, bar) {
      var c = chord(name), start = bar * tune.beats * beat, b;
      var low = 36 + c.root, mid = 48 + c.root + (c.root < 5 ? 12 : 0);
      if (waltz) {
        // oom-pah-pah
        note('triangle', hz(bar % 2 ? low + 7 : low + 12), start, beat * 1.3, 0.34, 900);
        for (b = 1; b < 3; b++) {
          c.notes.forEach(function (n) { note('triangle', hz(mid + n), start + b * beat, beat * 0.55, 0.075, 2200); });
          noise(start + b * beat, 0.06, 0.03, 6000);
        }
      } else if (tune.style === 'ship') {
        // a cold chord that breathes in, over a pulse that never stops
        c.notes.forEach(function (n) { [0.996, 1.004].forEach(function (off) { note('sawtooth', hz(mid + n) * off, start, beat * 3.8, 0.035, 650, true); }); });
        for (b = 0; b < 8; b++) {
          note('sawtooth', hz(low + (b % 4 === 3 ? 12 : 0)), start + b * beat / 2, beat * 0.45, b % 2 ? 0.16 : 0.26, 380);
          noise(start + b * beat / 2 + beat / 4, 0.03, 0.035, 8000);
        }
        kick(start); kick(start + beat * 0.5); kick(start + beat * 2.5);
        noise(start + beat * 2, 0.2, 0.07, 1500);
        if (bar % 4 === 3) [0, 1, 2].forEach(function (n) { note('sine', hz(93), start + beat * (2.5 + n * 0.5), 0.5, 0.05 - n * 0.015, 9000); });       // something answers
      } else if (tune.style === 'boss') {
        // galloping bass, big drums, and horns that hit on the wrong beats
        for (b = 0; b < 16; b++) if (b % 4 !== 1) note('sawtooth', hz(low - (low > 41 ? 12 : 0) + (b % 8 === 7 ? 13 : b % 8 === 6 ? 12 : 0)), start + b * beat / 4, beat * 0.24, 0.34, 700);
        [0, 0.75, 1.5, 2, 2.75, 3.5].forEach(function (n) { kick(start + n * beat); });
        [1, 3].forEach(function (n) { noise(start + n * beat, 0.18, 0.3, 1200); note('triangle', 190, start + n * beat, 0.12, 0.25, 2000); });
        for (b = 0; b < 8; b++) noise(start + b * beat / 2, 0.04, 0.07, 7500);
        if (bar % 8 === 7) for (b = 8; b < 16; b++) noise(start + b * beat / 4, 0.1, 0.1 + (b - 8) * 0.025, 1500);         // a drum roll into the next part
        [0, 1.5].forEach(function (n) { c.notes.forEach(function (o) { note('sawtooth', hz(mid - 12 + o), start + n * beat, beat * 0.9, 0.09, 1300); }); });
        c.notes.forEach(function (o) { [0.994, 1.006].forEach(function (off) { note('sawtooth', hz(mid + 12 + o) * off, start, beat * 3.9, 0.018, 1100, true); }); });      // a choir, far away
        if (bar % 4 === 3) [0, 1, 6].forEach(function (o) { note('sawtooth', hz(84 + o), start + beat * 3, beat * 0.9, 0.05, 5000); });      // a shriek
      } else {
        for (b = 0; b < 8; b++) {
          note('triangle', hz(low + (b % 2 ? 12 : 0)), start + b * beat / 2, beat * 0.42, 0.36, 1200);
          note('square', hz(mid + 12 + c.notes[b % 3]), start + b * beat / 2, beat * 0.25, 0.035, 3000);
          noise(start + b * beat / 2, 0.04, b % 2 ? 0.07 : 0.035, 7000);
        }
        kick(start); kick(start + 2 * beat);
        noise(start + beat, 0.13, 0.14, 1800); noise(start + 3 * beat, 0.13, 0.14, 1800);
      }
    });

    var at = 0;
    tune.melody.split('|').forEach(function (bar) {
      var parts = bar.trim().split(/\s+/);
      for (var k = 0; k < parts.length; k += 2) {
        var long = parseFloat(parts[k + 1]) * beat;
        if (parts[k] !== 'r') {
          var f = hz(midi(parts[k]));
          if (waltz) {
            // two slightly out of tune reeds, like an accordion
            note('sawtooth', f * 1.003, at, long * 0.94, 0.07, 1900, true);
            note('sawtooth', f * 0.997, at, long * 0.94, 0.07, 1900, true);
            note('square', f / 2, at, long * 0.94, 0.025, 1200, true);
          } else if (tune.style === 'ship') {
            // a bell, and its echo
            [[0, 1], [0.75, 0.4], [1.5, 0.18]].forEach(function (e) { note('sine', f, at + e[0] * beat, 1.6, 0.13 * e[1], 9000); note('sine', f * 2.76, at + e[0] * beat, 0.5, 0.03 * e[1], 9000); });
          } else if (tune.style === 'boss') {
            [0.995, 1.005].forEach(function (off) { note('sawtooth', f * off, at, long * 0.95, 0.085, 2600, true); });
            note('square', f / 2, at, long * 0.95, 0.06, 1500, true);
          } else {
            note('square', f, at, Math.max(0.16, long * 0.9), 0.12, 3600);
            note('triangle', f * 2, at, long * 0.5, 0.05, 6000);
          }
        }
        at += long;
      }
    });

    var done = new Promise(function (resolve, reject) {
      ac.oncomplete = function (e) { resolve(e.renderedBuffer); };
      var p = ac.startRendering();
      if (p && p.catch) p.catch(reject);
    });
    return done.then(function (full) {
      // notes still ringing at the end carry over into the start, so the loop has no gap
      var data = full.getChannelData(0), n = Math.round(length * RATE);
      var loop = ctx.createBuffer(1, n, RATE), out = loop.getChannelData(0);
      out.set(data.subarray(0, n));
      for (var j = n; j < data.length; j++) out[j - n] += data[j];
      return loop;
    });
  }

  /* ---------------- playing ---------------- */
  var ctx = null, wanted = 'main', playing = null, buffers = {};

  // takes the start of a fade out away again, and makes the very end soft so the jump back doesn't click
  function lift(buffer, how) {
    var end = (buffer.part || [])[1];
    if (!how || !(how[0] < end) || !(end <= buffer.duration)) return;
    var rate = buffer.sampleRate, from = Math.round(how[0] * rate), to = Math.round(end * rate), soft = Math.round(0.03 * rate);
    for (var c = 0; c < buffer.numberOfChannels; c++) {
      var d = buffer.getChannelData(c);
      for (var i = from; i < to; i++) d[i] *= (1 + (how[1] - 1) * (i - from) / (to - from)) * Math.min(1, (to - i) / soft);
    }
  }
  function load(name) {
    if (buffers[name]) return buffers[name];
    // the same song twice only has to be loaded once
    if (name === 'ship' && SET.explorerMusic && SET.explorerMusic === SET.miniGameMusic && String(SET.explorerLoop) === String(SET.miniGameLoop)) return load('mini');
    var file = { main: SET.mainMusic, mini: SET.miniGameMusic, ship: SET.explorerMusic, boss: SET.bossMusic }[name];
    var own = file
      ? fetch(file).then(function (r) {
        if (!r.ok) throw new Error(file + ' not found');
        return r.arrayBuffer();
      }).then(function (data) {
        return new Promise(function (ok, no) { ctx.decodeAudioData(data, ok, no); });
      }).then(function (buffer) {
        buffer.part = { main: SET.mainLoop, mini: SET.miniGameLoop, ship: SET.explorerLoop, boss: SET.bossLoop }[name];       // see pizza-settings.js
        if (name === 'boss') lift(buffer, SET.bossLift);
        return buffer;
      }).catch(function (e) {
        console.warn('Playing the built-in tune instead:', e);
        return render(TUNES[name]);
      })
      : render(TUNES[name]);
    own.catch(function () { delete buffers[name]; });
    return (buffers[name] = own);
  }

  function fadeOut() {
    if (!playing) return;
    var p = playing;
    playing = null;
    p.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
    p.src.stop(ctx.currentTime + 0.8);
  }
  function update() {
    if (!ctx) return;
    if (!on.music || wanted === 'none') { fadeOut(); return; }
    var name = wanted;
    if (playing && playing.name === name) return;
    fadeOut();
    load(name).then(function (buffer) {
      if (!on.music || wanted !== name || playing) return;    // changed while it was loading
      var src = ctx.createBufferSource(), gain = ctx.createGain();
      src.buffer = buffer;
      src.loop = true;
      var part = buffer.part || [];
      if (part[1] > part[0] && part[1] <= buffer.duration) { src.loopStart = part[0]; src.loopEnd = part[1]; }
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.setTargetAtTime(drone ? 0 : SET.musicVolume, ctx.currentTime, 0.25);
      src.connect(gain); gain.connect(ctx.destination);
      src.start();
      playing = { name: name, src: src, gain: gain };
      if (name === 'main') load('mini').catch(function () { /* tried again when it's needed */ });   // ready before a mini game opens
      if (name === 'ship') load('boss').catch(function () { /* the same */ });
    }).catch(function (e) { console.warn('No music:', e); });
  }

  function wake() {
    if (!Ctx || !SET) return;
    if (!ctx) { ctx = new Ctx(); update(); }
    if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(function () { /* next click */ });
  }
  document.addEventListener('click', wake, true);
  document.addEventListener('keydown', wake, true);
  document.addEventListener('visibilitychange', function () {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else ctx.resume().catch(function () { /* next click */ });
  });

  // a little bell. short: for rapid fire, so the dings don't pile up
  function ding(short) {
    if (!ctx || !on.effects || ctx.state !== 'running') return;
    var now = ctx.currentTime;
    [[1568, 0.5, 0.5], [2349, 0.32, 0.38], [4699, 0.1, 0.12]].forEach(function (p) {
      var osc = ctx.createOscillator(), gain = ctx.createGain();
      var long = short ? p[2] * 0.3 : p[2];
      osc.frequency.value = p[0];
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(p[1] * SET.effectsVolume * (short ? 0.5 : 1), now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + long);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(now); osc.stop(now + long + 0.01);
    });
  }

  // a gunshot in three layers: a sharp crack, a burst of air and a low punch.
  // rapid: shorter and lighter, for the rifle
  var hiss = null;
  function makeHiss() {
    if (hiss) return;
    hiss = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.4), ctx.sampleRate);
    var d = hiss.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function shot(rapid) {
    if (!ctx || !on.effects || ctx.state !== 'running') return;
    var now = ctx.currentTime, vol = SET.gunVolume * (rapid ? 0.6 : 1);
    var pitch = 0.94 + Math.random() * 0.12;                  // no two shots quite the same
    makeHiss();
    burst('highpass', 2200, 2200, vol * 0.7, now, 0.03, pitch);
    burst('lowpass', 5000, 500, vol, now, rapid ? 0.09 : 0.2, pitch);

    var punch = ctx.createOscillator(), gain = ctx.createGain(), long = rapid ? 0.07 : 0.14;
    punch.frequency.setValueAtTime(240 * pitch, now);
    punch.frequency.exponentialRampToValueAtTime(55, now + long);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + long);
    punch.connect(gain); gain.connect(ctx.destination);
    punch.start(now); punch.stop(now + long);
  }
  // the Explorer's guns go through this, so they can be loud without crackling
  var limit = null;
  function limiter() {
    if (limit) return limit;
    limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -3;
    limit.knee.value = 2;
    limit.ratio.value = 14;
    limit.attack.value = 0.001;
    limit.release.value = 0.09;
    var louder = ctx.createGain();
    louder.gain.value = 1.75;
    limit.connect(louder); louder.connect(ctx.destination);
    return limit;
  }
  // the Explorer's pistol: a crack, a heavy punch, and the echo off all that metal
  function pistol() {
    if (!ctx || !on.effects || ctx.state !== 'running') return;
    makeHiss();
    var now = ctx.currentTime, vol = SET.pistolVolume, to = limiter(), pitch = 0.95 + Math.random() * 0.1;
    burst('highpass', 1800, 1400, vol * 1.1, now, 0.05, pitch, to);
    burst('lowpass', 7000, 350, vol * 1.5, now, 0.26, pitch, to);
    tone('sine', 210 * pitch, 44, vol * 1.5, now, 0.24, to);
    tone('square', 420 * pitch, 90, vol * 0.3, now, 0.06, to);
    [[0.09, 0.28], [0.17, 0.16], [0.27, 0.08]].forEach(function (e) { burst('bandpass', 1500, 500, vol * e[1], now + e[0], 0.2, pitch, to); });
    tone('triangle', 3100 * pitch, 2700, vol * 0.05, now + 0.16, 0.12, to);       // the shell hits the floor
  }
  function burst(type, from, to, vol, at, long, pitch, into) {
    var src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    src.buffer = hiss;
    src.playbackRate.value = pitch;
    filter.type = type;
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + long);
    gain.gain.setValueAtTime(vol, at);
    gain.gain.exponentialRampToValueAtTime(0.0005, at + long);
    src.connect(filter); filter.connect(gain); gain.connect(into || ctx.destination);
    src.start(at); src.stop(at + long);
  }

  /* Helpers baking. Slow: one pop for every pizza. Faster than ONE_EACH a second, the pops
     only speed up a little for every 10x more pizzas, up to SET.mostPops, and get softer,
     so a huge pizzeria sounds like popcorn instead of static.
     onPop(wait, pizzas) is called for each one, muted or not, so the page can move along
     with it. pizzas is how many that pop stands for. */
  var ONE_EACH = 3, due = 0;
  function baking(perSecond, seconds, onPop) {
    if (wanted !== 'main') { due = 0; return; }        // the mini game covers the pizza
    var heard = ctx && on.pops && ctx.state === 'running';
    var slow = perSecond <= ONE_EACH;
    var rate = slow ? perSecond : Math.min(SET.mostPops, ONE_EACH + Math.log10(perSecond / ONE_EACH));
    due += rate * Math.min(seconds, 0.5);
    for (; due >= 1; due--) {
      // uneven timing once it's quick, like popcorn
      var wait = slow ? 0 : Math.random() * 0.25;
      if (heard) pop(SET.popVolume * Math.min(1, ONE_EACH / rate), wait);
      onPop(wait, perSecond / rate);
    }
  }
  var NOTES = [1, 1.125, 1.25, 1.5, 1.667];      // notes that sound nice in any order
  function pop(vol, wait) {
    var at = ctx.currentTime + wait, osc = ctx.createOscillator(), gain = ctx.createGain();
    var f = 420 * NOTES[Math.floor(Math.random() * NOTES.length)];
    osc.frequency.setValueAtTime(f, at);
    osc.frequency.exponentialRampToValueAtTime(f * 2.2, at + 0.05);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(vol, at + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0005, at + 0.07);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(at); osc.stop(at + 0.08);
  }

  // the player's own click: a deep, juicy pop with a little sparkle on top, so it stands
  // out from the helpers. lucky: three sparkles going up
  function click(lucky) {
    if (!ctx || !on.effects) return;
    var now = ctx.currentTime, vol = SET.clickVolume, wobble = 0.94 + Math.random() * 0.12;
    tone('sine', 190 * wobble, 620 * wobble, vol, now, 0.11);
    (lucky ? [1320, 1760, 2640] : [1320]).forEach(function (f, i) {
      tone('triangle', f * wobble, f * wobble, vol * 0.3, now + 0.035 + i * 0.07, lucky ? 0.22 : 0.09);
    });
  }
  // opening a chest: a legendary mascot gets a longer shimmer
  function reward(legendary) {
    if (!ctx || !on.effects || ctx.state !== 'running') return;
    [1047, 1319, 1568, 2093, 2637, 3136, 4186].slice(0, legendary ? 7 : 2).forEach(function (f, i) {
      tone('triangle', f, f, SET.effectsVolume * 0.4, ctx.currentTime + i * 0.08, legendary ? 0.7 : 0.4);
    });
  }
  // the compactor crushing pizzas
  function crunch() {
    if (!ctx || !on.effects || ctx.state !== 'running') return;
    tone('square', 90, 40, SET.effectsVolume * 0.25, ctx.currentTime, 0.18);
    tone('triangle', 1568, 1568, SET.effectsVolume * 0.35, ctx.currentTime + 0.16, 0.25);
  }
  // a hit in a battle. who got hit: 'them', 'you', or 'miss' for nobody. crit: a much bigger one
  function hit(who, crit) {
    if (!ctx || !on.effects || ctx.state !== 'running') return;
    makeHiss();
    var now = ctx.currentTime, vol = SET.effectsVolume, wobble = 0.9 + Math.random() * 0.2;
    if (who === 'miss') return breath(now, 0.2, vol * 0.5, 1100 * wobble);        // a swoosh
    var you = who === 'you', long = crit ? 0.3 : 0.16;
    tone('sine', (you ? 130 : 230) * wobble, you ? 38 : 65, vol * (crit ? 1 : 0.7), now, long);    // the thud
    breath(now, crit ? 0.14 : 0.07, vol * (crit ? 1.3 : 0.8), (you ? 650 : 1700) * wobble);       // the smack
    if (!crit) return;
    if (you) tone('sawtooth', 95, 32, vol * 0.4, now + 0.03, 0.4);
    else [1760, 2637].forEach(function (f, i) { tone('triangle', f, f, vol * 0.35, now + 0.04 + i * 0.06, 0.3); });
  }
  // the Explorer. Reloading: the magazine slides out, a new one clicks in, and the slide snaps back
  function reload(seconds) {
    if (!ctx || !on.effects || ctx.state !== 'running') return;
    makeHiss();
    var now = ctx.currentTime, vol = SET.reloadVolume, to = limiter();
    // at: how far into the reload. high: how bright. thump: how heavy
    [[0, 3200, 0.5, 300], [0.07, 1500, 0.4, 0], [0.5, 1800, 0.8, 190], [0.56, 3800, 0.6, 420], [0.82, 2600, 0.8, 340], [0.92, 4200, 1, 520]].forEach(function (c) {
      var at = now + c[0] * seconds;
      burst('highpass', c[1], c[1] * 0.7, vol * c[2], at, 0.06, 1, to);
      if (c[3]) { tone('square', c[3], c[3] * 0.45, vol * c[2] * 0.4, at, 0.08, to); tone('sine', c[3] * 0.6, 60, vol * c[2] * 0.7, at, 0.1, to); }
    });
    breath(now + 0.03 * seconds, 0.16, vol, 1900, to);        // sliding out
    breath(now + 0.4 * seconds, 0.14, vol, 1300, to);         // and in
  }
  // a door slides open
  function clank() {
    if (!ctx || !on.effects || ctx.state !== 'running') return;
    makeHiss();
    var now = ctx.currentTime, vol = SET.effectsVolume;
    breath(now, 0.6, vol * 1.2, 700);
    tone('sawtooth', 70, 130, vol * 0.25, now, 0.5);
  }
  // one step on the ship's metal floor: the heel, the floor ringing a little, and the toes.
  // running: heavier, and it follows quicker. left: the two feet don't sound the same
  function footstep(running, left) {
    if (!ctx || !on.effects || ctx.state !== 'running') return;
    makeHiss();
    var now = ctx.currentTime, wobble = (left ? 0.93 : 1.05) * (0.95 + Math.random() * 0.1), vol = SET.stepVolume * (running ? 1 : 0.6) * (0.85 + Math.random() * 0.3);
    tone('sine', (running ? 125 : 105) * wobble, 48, vol, now, running ? 0.12 : 0.1);
    burst('lowpass', running ? 1900 : 1200, 300, vol * 0.9, now, 0.06, wobble);
    tone('triangle', 410 * wobble, 385 * wobble, vol * 0.13, now, 0.14);
    tone('triangle', 1130 * wobble, 1100 * wobble, vol * 0.05, now, 0.09);
    burst('bandpass', running ? 2600 : 2000, 1200, vol * 0.45, now + (running ? 0.045 : 0.08), 0.05, wobble);
  }
  // boots: jumping, or landing
  function boots(landing) {
    if (!ctx || !on.effects || ctx.state !== 'running') return;
    makeHiss();
    var now = ctx.currentTime, vol = SET.effectsVolume;
    breath(now, landing ? 0.09 : 0.06, vol * (landing ? 1 : 0.5), landing ? 500 : 900);
    if (landing) tone('sine', 110, 50, vol * 0.5, now, 0.1);
  }
  // charging: it gets higher until it comes
  function beam(long, charging) {
    if (!ctx || !on.effects || ctx.state !== 'running') return;
    makeHiss();
    if (charging) return throat('sawtooth', [90, 130, 210, 380, 760], long, SET.effectsVolume * 0.5, 900, 0.7, 20, 14);
    throat('sawtooth', [130, 118, 124, 116, 90], long, SET.effectsVolume * 0.9, 500, 0.5, 26, 47);
    throat('square', [520, 505, 512, 498, 400], long, SET.effectsVolume * 0.25, 1400, 0.8, 40, 61);
    breath(ctx.currentTime, long, SET.effectsVolume * 0.7, 2400);
  }
  // glass, and a lot of it
  function shatter() {
    if (!ctx || !on.effects || ctx.state !== 'running') return;
    makeHiss();
    var now = ctx.currentTime, vol = SET.effectsVolume;
    burst('highpass', 1800, 3500, vol, now, 0.5, 1);
    tone('sine', 120, 35, vol, now, 0.5);
    for (var i = 0; i < 16; i++) { var f = 1800 + Math.random() * 4200; tone('triangle', f, f * 0.96, vol * 0.18, now + Math.random() * 0.7, 0.25); }
  }
  // the screen before it breaks
  function rumble(long) {
    if (!ctx || !on.effects || ctx.state !== 'running') return;
    makeHiss();
    throat('sawtooth', [30, 38, 46, 58, 80], long, SET.effectsVolume * 1.6, 160, 0.5, 9, 13);
    breath(ctx.currentTime, long, SET.effectsVolume, 220);
  }
  /* ---------------- the four ??? pizzas breaking the screen ----------------
     Everything goes through one big echo, and through one volume, so it can be cut short */
  var hall = null;
  function stage(vol) {
    var now = ctx.currentTime, out = ctx.createGain(), wet = ctx.createGain(), echo = ctx.createConvolver(), limit = ctx.createDynamicsCompressor();
    if (!hall) {
      hall = ctx.createBuffer(2, Math.round(ctx.sampleRate * 3.5), ctx.sampleRate);
      for (var c = 0; c < 2; c++) for (var i = 0, d = hall.getChannelData(c); i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
    }
    echo.buffer = hall;
    out.gain.value = vol;
    wet.gain.value = 0.55;
    out.connect(limit); out.connect(echo); echo.connect(wet); wet.connect(limit); limit.connect(ctx.destination);
    // one note that fades in and out. slide: the pitch it ends on. soft: how much of the highs gets through
    function note(type, from, slide, at, long, loud, fadeIn, soft) {
      var osc = ctx.createOscillator(), gain = ctx.createGain(), dull = ctx.createBiquadFilter();
      osc.type = type;
      osc.frequency.setValueAtTime(from, now + at);
      osc.frequency.exponentialRampToValueAtTime(slide, now + at + long);
      dull.type = 'lowpass';
      dull.frequency.value = soft || 9000;
      gain.gain.setValueAtTime(0.0001, now + at);
      gain.gain.linearRampToValueAtTime(loud, now + at + fadeIn);
      gain.gain.exponentialRampToValueAtTime(0.0004, now + at + long);
      osc.connect(dull); dull.connect(gain); gain.connect(out);
      osc.start(now + at); osc.stop(now + at + long + 0.02);
    }
    // air: loud goes up to the end when it's a gust, and down when it's a snap
    function air(from, to, at, long, loud, gust) {
      var src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
      src.buffer = hiss;
      src.loop = true;
      filter.type = 'bandpass';
      filter.Q.value = gust ? 1.5 : 0.7;
      filter.frequency.setValueAtTime(from, now + at);
      filter.frequency.exponentialRampToValueAtTime(to, now + at + long);
      gain.gain.setValueAtTime(gust ? 0.0005 : loud, now + at);
      gain.gain.exponentialRampToValueAtTime(gust ? loud : 0.0005, now + at + long);
      src.connect(filter); filter.connect(gain); gain.connect(out);
      src.start(now + at); src.stop(now + at + long + 0.02);
    }
    // a bell: its overtones don't quite fit together
    function bell(f, at, loud) { [[1, 1, 3], [2.01, 0.5, 2.2], [2.76, 0.4, 1.6], [5.4, 0.18, 0.8]].forEach(function (p) { note('sine', f * p[0], f * p[0], at, p[2], loud * p[1], 0.004); }); }
    // voices without words: two for every note, a little out of tune
    function choir(notes, at, long, loud) {
      notes.forEach(function (f) { [0.996, 1.005].forEach(function (off) { note('sawtooth', f * off, f * off * 1.004, at, long, loud, long * 0.45, 750); }); });
    }
    return { out: out, wet: wet, note: note, air: air, bell: bell, choir: choir };
  }
  // when: { bells, cracks, eye, hush } in seconds. Returns a way to stop it early
  function summon(when) {
    if (!ctx || !on.effects || ctx.state !== 'running') return function () { /* nothing to stop */ };
    makeHiss();
    var s = stage(SET.breakVolume), end = when.hush, i, at;
    // the hum: three low notes that rub against each other, and slowly climb
    [[41.2, 49], [43.7, 51.6], [61.7, 77.8]].forEach(function (f) { s.note('sawtooth', f[0], f[1], 0, end, 0.16, end * 0.8, 170); });
    // a bell for every pizza. The last one is the wrong note
    [659.3, 523.3, 440, 311.1].forEach(function (f, n) { if (when.bells[n] !== undefined) { s.bell(f, when.bells[n], 0.16); s.note('sine', 55, 41, when.bells[n], 1.2, 0.3, 0.01); } });
    // the choir: sad, then wrong
    s.choir([220, 261.6, 329.6], when.bells[1], end * 0.42, 0.05);
    s.choir([207.7, 261.6, 311.1, 370], end * 0.48, end * 0.5, 0.06);
    // stardust, more and more of it
    for (at = when.bells[0] + 0.3; at < end - 0.2; at += 0.34 - 0.25 * at / end) {
      var f = [1318.5, 1480, 1661.2, 1864.7, 2093, 2349.3][Math.floor(Math.random() * 6)] * (Math.random() < 0.35 ? 2 : 1);
      s.note('sine', f, f, at, 0.9, 0.012 + 0.02 * at / end, 0.005);
    }
    // a heart, faster and faster
    for (at = end * 0.34; at < end - 0.25; at += 0.95 - 0.55 * at / end) { s.note('sine', 62, 36, at, 0.22, 0.5, 0.008); s.note('sine', 54, 34, at + 0.17, 0.2, 0.32, 0.008); }
    when.cracks.forEach(function (c, n) {
      s.air(5200, 1500, c, 0.12, 0.7 + n * 0.12);
      s.note('square', 130, 38, c, 0.3, 0.14, 0.003, 700);
      for (i = 0; i < 4 + n * 2; i++) { var g = 2200 + Math.random() * 3800; s.note('triangle', g, g * 0.97, c + 0.03 + Math.random() * 0.35, 0.22, 0.05, 0.003); }
    });
    // the eye opens: a groan, and whispers around it
    s.note('sawtooth', 74, 39, when.eye, 1.6, 0.34, 0.4, 330);
    for (i = 0; i < 12; i++) s.air(1800 + Math.random() * 2400, 1500, when.eye + i * 0.13 + Math.random() * 0.06, 0.09 + Math.random() * 0.08, 0.13);
    // everything gets sucked in, and then nothing
    s.air(180, 4200, end * 0.72, end * 0.28, 0.5, true);
    s.note('sine', 110, 880, end * 0.72, end * 0.28, 0.07, end * 0.26);
    s.wet.gain.setValueAtTime(0.55, ctx.currentTime + end);
    s.wet.gain.linearRampToValueAtTime(0.12, ctx.currentTime + end + 0.08);
    return function () { s.out.gain.setTargetAtTime(0, ctx.currentTime, 0.03); s.wet.gain.cancelScheduledValues(ctx.currentTime); s.wet.gain.setTargetAtTime(0, ctx.currentTime, 0.05); };
  }
  // the screen falls out: a deep boom, glass everywhere, and then something beautiful behind it
  function breakOpen() {
    if (!ctx || !on.effects || ctx.state !== 'running') return;
    makeHiss();
    var s = stage(SET.breakVolume * 2), i;           // the loudest moment
    s.note('sine', 95, 24, 0, 2.6, 0.9, 0.005);
    s.air(900, 90, 0, 1.4, 0.9);
    s.air(6500, 2600, 0, 0.6, 0.8);
    for (i = 0; i < 34; i++) { var g = 1700 + Math.random() * 4600, at = Math.pow(Math.random(), 1.6) * 1.8; s.note('triangle', g, g * 0.95, at, 0.3, 0.06, 0.003); }
    s.choir([110, 220, 277.2, 329.6, 415.3], 0.35, 4.6, 0.045);
    [880, 987.8, 1108.7, 1244.5, 1318.5, 1661.2, 1760, 2217.5].forEach(function (f, n) { s.bell(f, 0.7 + n * 0.14, 0.035); });
    s.note('sawtooth', 55, 41.2, 1.6, 3.2, 0.16, 1.4, 190);       // it's still down there
  }

  /* ---------------- the people out there in The Deliverer ----------------
     Each noise is a throat (a buzzing sound that slides through the pitches) and a mouth (a filter) */
  function throat(type, pitches, long, vol, mouth, narrow, shake, shakes, late) {
    var at = ctx.currentTime + (late || 0), osc = ctx.createOscillator(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    var lfo = ctx.createOscillator(), depth = ctx.createGain(), off = 0.92 + Math.random() * 0.16;       // never quite the same
    osc.type = type;
    osc.frequency.setValueCurveAtTime(new Float32Array(pitches.map(function (p) { return p * off; })), at, long);
    lfo.frequency.value = shakes;
    depth.gain.value = shake;
    lfo.connect(depth); depth.connect(osc.frequency);
    filter.type = 'bandpass';
    filter.frequency.value = mouth;
    filter.Q.value = narrow;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(vol, at + long * 0.15);
    gain.gain.setValueAtTime(vol, at + long * 0.6);
    gain.gain.linearRampToValueAtTime(0, at + long);
    osc.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
    [osc, lfo].forEach(function (o) { o.start(at); o.stop(at + long + 0.02); });
  }
  function breath(at, long, vol, mouth, into) {
    var src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    src.buffer = hiss;
    src.loop = true;
    filter.type = 'bandpass';
    filter.frequency.value = mouth;
    filter.Q.value = 2.5;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(vol, at + long * 0.4);
    gain.gain.linearRampToValueAtTime(0, at + long);
    src.connect(filter); filter.connect(gain); gain.connect(into || ctx.destination);
    src.start(at, Math.random() * 0.3); src.stop(at + long + 0.02);
  }
  var NOISES = {
    screech: function (v) {
      throat('sawtooth', [700, 1500, 1900, 1750, 2100, 1300, 600], 1.1, v * 0.55, 2100, 1.2, 130, 37);
      throat('sawtooth', [760, 1420, 2050, 1650, 1980, 1200, 500], 1.0, v * 0.4, 2900, 1.5, 170, 53);
      breath(ctx.currentTime + 0.05, 0.95, v * 0.5, 3200);
    },
    growl: function (v) {
      throat('sawtooth', [75, 92, 80, 62], 1.2, v * 2, 330, 1, 22, 26);
      throat('square', [112, 130, 118, 90], 1.1, v * 0.8, 620, 2, 30, 31);
    },
    moan: function (v) {
      throat('sawtooth', [150, 190, 172, 120, 98], 1.7, v * 1.8, 520, 2.5, 7, 5);
      breath(ctx.currentTime + 0.3, 1.3, v * 0.35, 900);
    },
    whisper: function (v) {
      for (var i = 0, at = ctx.currentTime; i < 8; i++) {
        var long = 0.07 + Math.random() * 0.13;
        breath(at, long, v * (0.9 + Math.random() * 0.6), 1500 + Math.random() * 2600);
        at += long + Math.random() * 0.07;
      }
    },
    giggle: function (v) {
      for (var i = 0; i < 6; i++) {
        var p = 620 - i * 38 + Math.random() * 60;
        throat('triangle', [p, p * 1.25, p * 0.85], 0.11, v * 1.3, 900, 1, 12, 30, i * 0.15 + Math.random() * 0.03);
      }
    }
  };
  function creepy(kind, loud) {
    if (!ctx || !on.effects || ctx.state !== 'running') return;
    makeHiss();
    (NOISES[kind] || NOISES.moan)(SET.creepyVolume * (loud || 1));
  }
  // something low and out of tune under a battle, instead of the music
  var drone = null;
  function dread(start) {
    if (!ctx || !start === !drone || start && !on.effects) return;
    var now = ctx.currentTime;
    if (start) {
      var all = ctx.createGain(), slow = ctx.createOscillator(), swell = ctx.createGain();
      all.gain.setValueAtTime(0, now);
      all.gain.linearRampToValueAtTime(SET.creepyVolume * 0.25, now + 2);
      slow.frequency.value = 0.13;
      swell.gain.value = SET.creepyVolume * 0.09;
      slow.connect(swell); swell.connect(all.gain);
      all.connect(ctx.destination);
      drone = { all: all, parts: [slow] };
      [[55, 'triangle', 1], [58.6, 'triangle', 0.8], [110, 'sine', 0.6], [155.9, 'sine', 0.35], [1244, 'sine', 0.025], [1251, 'sine', 0.025]].forEach(function (p) {
        var osc = ctx.createOscillator(), gain = ctx.createGain();
        osc.type = p[1];
        osc.frequency.value = p[0];
        gain.gain.value = p[2];
        osc.connect(gain); gain.connect(all);
        drone.parts.push(osc);
      });
      drone.parts.forEach(function (o) { o.start(now); });
    } else {
      var old = drone;
      drone = null;
      old.all.gain.cancelScheduledValues(now);
      old.all.gain.setTargetAtTime(0, now, 0.25);
      old.parts.forEach(function (o) { o.stop(now + 1.5); });
    }
    if (playing) playing.gain.gain.setTargetAtTime(start ? 0 : SET.musicVolume, now, 0.5);
  }
  function tone(type, from, to, vol, at, long, into) {
    var osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + long * 0.6);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(vol, at + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0005, at + long);
    osc.connect(gain); gain.connect(into || ctx.destination);
    osc.start(at); osc.stop(at + long + 0.01);
  }

  /* ---------------- the on/off buttons ---------------- */
  var buttons = [];
  function label(b) {
    b.el.textContent = b.kind === 'effects' ? 'sounds' : b.kind;
    b.el.setAttribute('aria-pressed', String(on[b.kind]));
  }
  function controls() {
    var box = document.createElement('span');
    box.className = 'ck-sound';
    if (!Ctx || !SET) return box;
    ['music', 'effects', 'pops'].forEach(function (kind) {
      var b = { el: document.createElement('button'), kind: kind };
      b.el.type = 'button';
      b.el.addEventListener('click', function () {
        on[kind] = !on[kind];
        try { localStorage.setItem(KEY, JSON.stringify(on)); } catch (e) { /* just not remembered */ }
        buttons = buttons.filter(function (x) { return x.el.isConnected; });
        buttons.forEach(label);
        update();
        if (kind === 'effects') ding();
      });
      label(b);
      buttons.push(b);
      box.appendChild(b.el);
    });
    return box;
  }

  window.PIZZA_SOUND = {
    ding: ding,
    shot: shot,
    pistol: pistol,
    baking: baking,
    click: click,
    controls: controls,
    reward: reward,
    crunch: crunch,
    hit: hit,
    creepy: creepy,
    dread: dread,
    clank: clank,
    reload: reload,
    boots: boots,
    footstep: footstep,
    beam: beam,
    shatter: shatter,
    rumble: rumble,
    summon: summon,
    breakOpen: breakOpen,
    music: function (name) { wanted = name; update(); }
  };
})();
