/* rojo — the pizza clicker leaderboard
   Scores live in a Google Sheet. tools/leaderboard.gs is the other half, and says how to
   set it up. Nothing is sent until someone joins, and then only their pizzeria's name,
   their scores and a random id that lets them update their own row.
*/
(function () {
  'use strict';

  var SET = (window.PIZZA_SETTINGS || {}).leaderboard, game = window.PIZZA_GAME;
  var open = document.querySelector('.ck-rank');
  if (!SET || !SET.url || !game || !open) return;       // no sheet yet: no leaderboard

  var WORDS = SET.words, KEY = 'rojo-pizza-leaderboard';
  var board = null, box = null, note = '', busy = false, again = false, tab = '';     // tab: a mini game's id, or '' for pizzas

  function myId() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }

  /* ---------------- talking to the sheet ---------------- */
  function ask(data) {
    var stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, 20000);
    // sent as plain text, because Google's scripts can't answer the check browsers do for JSON
    return fetch(SET.url, data ? { method: 'POST', body: JSON.stringify(data), signal: stop.signal } : { signal: stop.signal })
      .then(function (r) { return r.json(); })
      .finally(function () { clearTimeout(timer); });
  }
  // sends the score if they've joined, and gets the latest leaderboard either way
  function refresh() {
    if (busy) { again = true; return; }
    busy = true;
    var id = myId(), name = game.name();
    ask(id && name ? { id: id, name: name, score: game.score(), best: game.best() } : null).then(function (got) {
      if (got.top) board = got;
      note = got.error ? WORDS[got.error] || WORDS.offline : '';
    }).catch(function () { note = WORDS.offline; }).then(function () {
      busy = false;
      // something changed while waiting, like joining: that answer is already out of date
      if (again) { again = false; note = WORDS.loading; refresh(); }
      draw();
    });
  }
  function join(name) {
    game.setName(name);
    if (!game.name()) return;
    try { localStorage.setItem(KEY, crypto.randomUUID ? crypto.randomUUID() : randomId()); } catch (e) { note = WORDS.offline; draw(); return; }
    note = WORDS.loading;
    draw();
    refresh();
  }
  function randomId() {
    return Array.from(crypto.getRandomValues(new Uint8Array(16)), function (n) { return n.toString(16).padStart(2, '0'); }).join('');
  }
  function leave() {
    if (busy) { setTimeout(leave, 300); return; }     // a score on its way would add them back
    busy = true;
    var id = myId();
    note = WORDS.loading;
    draw();
    ask({ id: id, leave: true }).then(function (got) {
      if (!got.top) throw new Error(got.error);
      localStorage.removeItem(KEY);
      board = got;
      note = '';
    }).catch(function () { note = WORDS.offline; }).then(function () { busy = false; draw(); });
  }

  /* ---------------- drawing ---------------- */
  function make(tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function row(r) {
    var li = make('li', r.you ? 'is-you' : '');
    li.append(make('span', 'ck-place', r.rank), make('span', 'ck-who', r.name), make('span', 'ck-score', game.fmt(r.score)));
    return li;
  }
  function draw() {
    var you = board && myId() && board.you;
    open.hidden = false;
    open.textContent = you ? WORDS.rank.replace('{n}', you.rank).replace('{all}', board.players) : WORDS.title;
    if (!box) return;

    var list = box.querySelector('ol'), shown = tab ? board.games[tab] : board, me = shown && myId() && shown.you;
    drawTabs();
    box.querySelector('.ck-board-about').textContent = tab ? WORDS.aboutGame : WORDS.about;
    list.textContent = '';
    if (shown) {
      shown.top.forEach(function (r) { list.appendChild(row(r)); });
      if (me && me.rank > shown.top.length) {
        list.appendChild(make('li', 'ck-gap', '\u22ef'));
        list.appendChild(row(me));
      }
    }
    box.querySelector('.ck-board-note').textContent = note ||
      (!shown ? WORDS.loading : !shown.top.length ? WORDS.empty : tab && myId() && !me ? WORDS.notRanked : '');
    box.querySelector('form').hidden = !!myId();
    box.querySelector('.ck-leave').hidden = !myId();
  }

  // Pizzas, then each mini game the sheet keeps scores for
  function drawTabs() {
    var bar = box.querySelector('.ck-tabs');
    if (!board || !board.games) return;
    if (!bar.children.length) {
      [{ id: '', name: WORDS.pizzasTab }].concat(window.PIZZA_SETTINGS.miniGames).forEach(function (g) {
        if (g.id && !board.games[g.id]) return;
        var btn = make('button', '', g.name);
        btn.type = 'button';
        btn.dataset.tab = g.id;
        btn.addEventListener('click', function () { tab = g.id; draw(); });
        bar.appendChild(btn);
      });
    }
    Array.from(bar.children).forEach(function (btn) { btn.setAttribute('aria-pressed', String(btn.dataset.tab === tab)); });
  }

  open.addEventListener('click', function () {
    tab = '';
    box = make('dialog', 'ck-welcome ck-board');
    box.setAttribute('aria-labelledby', 'ck-board-title');
    var inside = make('div'), title = make('h2', '', WORDS.title), form = make('form'), input = make('input');
    title.id = 'ck-board-title';
    input.maxLength = 24;
    input.required = true;
    input.autocomplete = 'off';
    input.value = game.name();
    input.placeholder = WORDS.nameHint;
    input.setAttribute('aria-label', WORDS.nameHint);
    form.append(input, make('button', '', WORDS.join), make('small', '', WORDS.joinNote));
    form.addEventListener('submit', function (e) { e.preventDefault(); join(input.value); });
    var note1 = make('p', 'ck-board-note'), close = make('button', 'ck-close', WORDS.close), bye = make('button', 'ck-leave', WORDS.leave);
    note1.setAttribute('role', 'status');
    close.type = bye.type = 'button';
    bye.addEventListener('click', leave);
    inside.append(title, make('div', 'ck-tabs'), make('p', 'ck-board-about'), make('ol'), note1, form, close, bye);
    box.appendChild(inside);
    box.addEventListener('click', function (e) { if (e.target === box || e.target === close) box.close(); });
    box.addEventListener('close', function () { this.remove(); box = null; });
    document.body.appendChild(box);
    draw();
    box.showModal();
    refresh();
  });

  ['pizza-renamed', 'pizza-record'].forEach(function (what) {
    document.addEventListener(what, function () { if (myId()) refresh(); });
  });
  setInterval(function () { if (!document.hidden && (myId() || box)) refresh(); }, SET.refreshMinutes * 60000);
  draw();
  refresh();
})();
