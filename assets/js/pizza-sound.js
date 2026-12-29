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
      osc.connect(filter); filter.connect(gain); gain.connect(ac.destination);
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
      src.connect(filter); filter.connect(gain); gain.connect(ac.destination);
      src.start(at); src.stop(at + long);
    }
    function kick(at) {
      var osc = ac.createOscillator(), gain = ac.createGain();
      osc.frequency.setValueAtTime(140, at);
      osc.frequency.exponentialRampToValueAtTime(45, at + 0.12);
      gain.gain.setValueAtTime(0.5, at);
      gain.gain.exponentialRampToValueAtTime(0.0005, at + 0.18);
      osc.connect(gain); gain.connect(ac.destination);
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

  function load(name) {
    if (buffers[name]) return buffers[name];
    var file = name === 'main' ? SET.mainMusic : SET.miniGameMusic;
    var own = file
      ? fetch(file).then(function (r) {
        if (!r.ok) throw new Error(file + ' not found');
        return r.arrayBuffer();
      }).then(function (data) {
        return new Promise(function (ok, no) { ctx.decodeAudioData(data, ok, no); });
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
    if (!on.music) { fadeOut(); return; }
    var name = wanted;
    if (playing && playing.name === name) return;
    fadeOut();
    load(name).then(function (buffer) {
      if (!on.music || wanted !== name || playing) return;    // changed while it was loading
      var src = ctx.createBufferSource(), gain = ctx.createGain();
      src.buffer = buffer;
      src.loop = true;
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.setTargetAtTime(drone ? 0 : SET.musicVolume, ctx.currentTime, 0.25);
      src.connect(gain); gain.connect(ctx.destination);
      src.start();
      playing = { name: name, src: src, gain: gain };
      if (name === 'main') load('mini').catch(function () { /* tried again when it's needed */ });   // ready before a mini game opens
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
  function burst(type, from, to, vol, at, long, pitch) {
    var src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    src.buffer = hiss;
    src.playbackRate.value = pitch;
    filter.type = type;
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + long);
    gain.gain.setValueAtTime(vol, at);
    gain.gain.exponentialRampToValueAtTime(0.0005, at + long);
    src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
    src.start(at); src.stop(at + long);
  }

  /* Helpers baking. Slow: one pop for every pizza. Faster than ONE_EACH a second, the pops
     only speed up a little for every 10x more pizzas, up to SET.mostPops, and get softer,
     so a huge pizzeria sounds like popcorn instead of static.
     onPop(wait, pizzas) is called for each one, muted or not, so the page can move along
     with it. pizzas is how many that pop stands for. */
  var ONE_EACH = 3, due = 0;
  function baking(perSecond, seconds, onPop) {
    if (wanted === 'mini') { due = 0; return; }        // the mini game covers the pizza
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
  function breath(at, long, vol, mouth) {
    var src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    src.buffer = hiss;
    src.loop = true;
    filter.type = 'bandpass';
    filter.frequency.value = mouth;
    filter.Q.value = 2.5;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(vol, at + long * 0.4);
    gain.gain.linearRampToValueAtTime(0, at + long);
    src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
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
  function tone(type, from, to, vol, at, long) {
    var osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + long * 0.6);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(vol, at + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0005, at + long);
    osc.connect(gain); gain.connect(ctx.destination);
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
    baking: baking,
    click: click,
    controls: controls,
    reward: reward,
    crunch: crunch,
    hit: hit,
    creepy: creepy,
    dread: dread,
    music: function (name) { wanted = name; update(); }
  };
})();
