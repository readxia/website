/**
 * Pizza Clicker leaderboard. This runs in your Google account, attached to a Google Sheet.
 * The game sends scores here, and this sends back the top players.
 *
 * Setting it up (once):
 *   1. Make a new Google Sheet, then open Extensions > Apps Script.
 *   2. Delete what's there, paste in this whole file, and save.
 *   3. Deploy > New deployment > gear icon > Web app.
 *      Execute as: Me. Who has access: Anyone. Then Deploy, and allow it.
 *   4. Copy the web app URL (it ends in /exec) into leaderboard.url in pizza-settings.js.
 * After changing this file later: Deploy > Manage deployments > edit > New version.
 *
 * In the sheet:
 *   - Tick Hide to take someone off the leaderboard (they could still rejoin as someone
 *     new, by leaving first). Deleting their row works
 *     only until their game sends its next score.
 *
 * The next line limits this script to this one sheet, not the rest of your Google Drive.
 * @OnlyCurrentDoc
 */

var SHOWN = 10;            // players on the leaderboard
var MAX_SCORE = 1e60;      // anything higher is treated as cheating
var MAX_PLAYERS = 5000;    // stops someone filling the sheet with junk
// what else players can upload: its id in the game, its title in the sheet, and the most anyone could really have.
// grows: it never goes down, even if the player starts over. The mini games' ids are the ones in pizza-settings.js.
// Only ever add new ones at the end, so they keep their columns
var EXTRAS = [
  { id: 'aim', title: 'Best: aim', most: 250, grows: true },
  { id: 'heads', title: 'Best: heads', most: 200, grows: true },
  { id: 'track', title: 'Best: track', most: 270, grows: true },
  { id: 'stars', title: 'Prestige', most: 1000, grows: true },
  { id: 'golden', title: 'Golden pizzas', most: 1e12 },
  { id: 'people', title: 'Characters', most: 200 }
];
var COLUMNS = ['Name', 'Score', 'Last seen', 'Hide', 'Joined', 'Player ID (keep private)']
  .concat(EXTRAS.map(function (x) { return x.title; }));
var NAME = 0, SCORE = 1, SEEN = 2, HIDE = 3, ID = 5, EXTRA = 6;
var STARS = EXTRA + 3;     // where Prestige is

function doGet() {
  return reply(board(rows(), null));
}

function doPost(e) {
  var sent;
  try { sent = JSON.parse(e.postData.contents); } catch (err) { return reply({ error: 'bad' }); }
  var id = String(sent.id || '');
  if (!/^[a-z0-9-]{20,40}$/i.test(id)) return reply({ error: 'bad' });

  var lock = LockService.getScriptLock();      // one at a time, so two players can't collide
  if (!lock.tryLock(10000)) return reply({ error: 'busy' });
  try {
    var sheet = players(), all = rows(), at = -1;
    all.forEach(function (r, i) { if (r[ID] === id) at = i; });

    if (sent.leave) {
      if (at >= 0 && all[at][HIDE] !== true) { sheet.deleteRow(at + 2); all.splice(at, 1); }
      return reply(board(all, null));
    }

    var name = cleanName(sent.name), score = Number(sent.score);
    if (!name || typeof sent.score !== 'number' || !(score >= 0 && score <= MAX_SCORE)) return reply({ error: 'bad' });
    if (at >= 0 && all[at][HIDE] === true) return withError('hidden', all);
    // the mini games come in best, and the rest in stats, once the player chose to upload everything
    var given = Object.assign({}, sent.best, sent.stats);
    var extras = EXTRAS.map(function (x, i) {
      var old = at >= 0 ? all[at][EXTRA + i] : '', n = given[x.id];
      if (old === undefined) old = '';
      if (typeof n !== 'number' || !(n >= 0 && n <= x.most)) return old;
      return x.grows ? Math.max(Math.floor(n), Number(old) || 0) : Math.floor(n);
    });

    // the ' keeps a name like =SUM(1) as plain text instead of a formula
    if (at >= 0) {
      sheet.getRange(at + 2, 1, 1, 3).setValues([["'" + name, score, new Date()]]);
      sheet.getRange(at + 2, EXTRA + 1, 1, extras.length).setValues([extras]);
      all[at][NAME] = name;
      all[at][SCORE] = score;
      extras.forEach(function (n, i) { all[at][EXTRA + i] = n; });
    } else {
      if (all.length >= MAX_PLAYERS) return withError('full', all);
      sheet.appendRow(["'" + name, score, new Date(), false, new Date(), id].concat(extras));
      sheet.getRange(all.length + 2, HIDE + 1).insertCheckboxes();
      all.push([name, score, null, false, null, id].concat(extras));
    }
    return reply(board(all, id));
  } finally {
    SpreadsheetApp.flush();
    lock.releaseLock();
  }
}

// sorts: the same players, sorted by every column. The rest is what older versions of the game ask for
function board(all, id) {
  var out = ranking(all, id, SCORE, [SCORE]);
  out.games = {};
  out.sorts = { pizzas: ranking(all, id, SCORE, [SCORE, STARS]) };
  EXTRAS.forEach(function (x, i) {
    var column = EXTRA + i;
    // prestige is the real leaderboard, so everyone is on it. The others only show who has any
    var who = column === STARS ? all : all.filter(function (r) { return Number(r[column]) > 0; });
    out.sorts[x.id] = ranking(who, id, column, [column, STARS, SCORE]);
    if (i < 3) out.games[x.id] = ranking(who, id, column, [column]);
  });
  return out;
}
// the top players, plus where this one ranks. order: the columns that decide, the most important first.
// Player IDs are never sent out
function ranking(all, id, column, order) {
  var list = all.filter(function (r) { return r[HIDE] !== true && r[ID]; }).sort(function (a, b) {
    for (var i = 0; i < order.length; i++) {
      var more = (Number(b[order[i]]) || 0) - (Number(a[order[i]]) || 0);
      if (more) return more;
    }
    return 0;
  });
  var out = { players: list.length, top: [], you: null };
  list.forEach(function (r, i) {
    var mine = id && r[ID] === id;
    if (!mine && i >= SHOWN) return;
    var row = { rank: i + 1, name: String(r[NAME]), score: Number(r[column]) || 0, stats: { pizzas: Number(r[SCORE]) || 0 } };
    // null: they never uploaded it
    EXTRAS.forEach(function (x, n) { var v = r[EXTRA + n]; row.stats[x.id] = v === '' || v === undefined || v === null ? null : Number(v) || 0; });
    if (mine) { row.you = true; out.you = row; }
    if (i < SHOWN) out.top.push(row);
  });
  return out;
}
function withError(error, all) {
  var out = board(all, null);
  out.error = error;
  return reply(out);
}
function reply(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

function cleanName(v) {
  return typeof v === 'string'
    ? Array.from(v.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim()).slice(0, 24).join('')
    : '';
}

function players() {
  var sheet = tab('Players', function (s) { s.appendRow(COLUMNS); s.setFrozenRows(1); });
  if (sheet.getLastColumn() < COLUMNS.length) {      // made before a column was added
    sheet.getRange(1, 1, 1, COLUMNS.length).setValues([COLUMNS]);
  }
  return sheet;
}
function rows() { return players().getDataRange().getValues().slice(1); }
function tab(name, fill) {
  var book = SpreadsheetApp.getActiveSpreadsheet(), sheet = book.getSheetByName(name);
  if (!sheet) { sheet = book.insertSheet(name); fill(sheet); }
  return sheet;
}
