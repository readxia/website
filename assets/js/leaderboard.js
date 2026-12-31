/* rojo — the pizza clicker leaderboard
   Scores live in a Google Sheet. tools/leaderboard.gs is the other half, and says how to
   set it up. Nothing is sent until someone chooses to upload their stats, and then only their
   pizzeria's name, what's in the table and a random id that lets them update their own row.
*/
(function () {
  'use strict';

  var SET = (window.PIZZA_SETTINGS || {}).leaderboard, game = window.PIZZA_GAME;
  var open = document.querySelector('.ck-rank');
  if (!SET || !SET.url || !game || !open) return;       // no sheet yet: no leaderboard

  var WORDS = SET.words, KEY = 'rojo-pizza-leaderboard', ALL = KEY + '-all';     // ALL: they said yes to every stat, not just the pizzas and mini games
  var board = null, box = null, note = '', busy = false, again = false;
  // the columns. The first one decides who's on top, and pizzas decide when that's the same. Click another to sort by it
  var FIRST = 'stars', sort = FIRST, heads = {};
  var COLUMNS = [{ id: 'stars', name: WORDS.stars }, { id: 'pizzas', name: WORDS.pizzas }]
    .concat(window.PIZZA_SETTINGS.miniGames.map(function (g) { return { id: g.id, name: g.name }; }))
    .concat([{ id: 'golden', name: WORDS.golden }, { id: 'people', name: WORDS.people }]);

  function saidAll() { try { return !!localStorage.getItem(ALL); } catch (e) { return false; } }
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
    var mine = { id: id, name: name, score: game.score(), best: game.best() };
    if (saidAll()) mine.stats = game.stats();
    ask(id && name ? mine : null).then(function (got) {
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
    try {
      if (!myId()) localStorage.setItem(KEY, crypto.randomUUID ? crypto.randomUUID() : randomId());
      localStorage.setItem(ALL, '1');
    } catch (e) { note = WORDS.offline; draw(); return; }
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
      localStorage.removeItem(ALL);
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
  // the players sorted by one column. An older script in the sheet only knows pizzas and mini games
  function sorted(by) {
    if (!board) return null;
    if (board.sorts) return board.sorts[by] || null;
    var old = board.games && board.games[by], from = old || board;
    function fix(r) { return r && Object.assign({ stats: old ? { [by]: r.score } : { pizzas: r.score } }, r); }
    return { players: from.players, top: from.top.map(fix), you: fix(from.you) };
  }
  function row(r) {
    var tr = make('tr', r.you ? 'is-you' : '');
    tr.append(make('td', 'ck-place', r.rank), make('th', 'ck-who', r.name));
    tr.lastChild.scope = 'row';
    COLUMNS.forEach(function (c) {
      var n = r.stats[c.id];
      tr.append(make('td', c.id === sort ? 'is-sorted' : '', n === null || n === undefined ? '\u2013' : c.id === 'stars' && n ? '\u2605 ' + n : game.fmt(n)));
    });
    return tr;
  }
  function draw() {
    var main = sorted(FIRST), you = main && myId() && main.you;
    open.hidden = false;
    open.textContent = you ? WORDS.rank.replace('{n}', you.rank).replace('{all}', main.players) : WORDS.title;
    if (!box) return;

    var body = box.querySelector('tbody'), shown = sorted(sort), me = shown && myId() && shown.you;
    COLUMNS.forEach(function (c) {
      if (c.id === sort) heads[c.id].setAttribute('aria-sort', 'descending'); else heads[c.id].removeAttribute('aria-sort');
    });
    body.textContent = '';
    if (shown) {
      shown.top.forEach(function (r) { body.appendChild(row(r)); });
      if (me && me.rank > shown.top.length) {
        var gap = make('tr', 'ck-gap'), dots = make('td', '', '\u22ef');
        dots.colSpan = COLUMNS.length + 2;
        gap.append(dots);
        body.append(gap, row(me));
      }
    }
    box.querySelector('table').hidden = !shown || !shown.top.length;
    box.querySelector('.ck-board-note').textContent = note ||
      (!shown ? WORDS.loading : !shown.top.length ? WORDS.empty : sort !== FIRST && myId() && !me ? WORDS.notRanked : '');
    // also for who joined back when it was only pizzas and mini games
    box.querySelector('form').hidden = !!myId() && saidAll();
    box.querySelector('.ck-leave').hidden = !myId();
  }

  open.addEventListener('click', function () {
    sort = FIRST;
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
    var scroll = make('div', 'ck-table'), table = make('table'), head = make('tr');
    scroll.tabIndex = 0;
    scroll.setAttribute('role', 'region');
    scroll.setAttribute('aria-labelledby', 'ck-board-title');
    head.append(make('th', 'ck-place', '#'), make('th', 'ck-who', WORDS.who));
    COLUMNS.forEach(function (c) {
      var th = heads[c.id] = make('th'), btn = make('button', '', c.name);
      btn.type = 'button';
      btn.addEventListener('click', function () { sort = c.id; draw(); });
      th.append(btn);
      head.append(th);
    });
    head.querySelectorAll('th').forEach(function (th) { th.scope = 'col'; });
    table.append(make('thead'), make('tbody'));
    table.tHead.append(head);
    scroll.append(table);
    inside.append(title, make('p', 'ck-board-about', WORDS.about), scroll, note1, form, close, bye);
    box.appendChild(inside);
    box.addEventListener('click', function (e) { if (e.target === this || e.target === close) this.close(); });
    box.addEventListener('close', function () { this.remove(); if (box === this) box = null; });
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
