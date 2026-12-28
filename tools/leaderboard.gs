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
var MAX_SCORE = 1e18;      // anything higher is treated as cheating
var MAX_PLAYERS = 5000;    // stops someone filling the sheet with junk
// each mini game's id in pizza-settings.js, and the most hits anyone could really get.
// Only ever add new ones at the end, so they keep their columns
var GAMES = [['aim', 250], ['heads', 200], ['track', 270]];
var COLUMNS = ['Name', 'Score', 'Last seen', 'Hide', 'Joined', 'Player ID (keep private)']
  .concat(GAMES.map(function (g) { return 'Best: ' + g[0]; }));
var NAME = 0, SCORE = 1, SEEN = 2, HIDE = 3, ID = 5, BEST = 6;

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
    // high scores only go up, even if the player starts over
    var best = GAMES.map(function (g, i) {
      var hits = Number((sent.best || {})[g[0]]), old = at >= 0 ? Number(all[at][BEST + i]) || 0 : 0;
      return hits > old && hits <= g[1] ? Math.floor(hits) : old;
    });

    // the ' keeps a name like =SUM(1) as plain text instead of a formula
    if (at >= 0) {
      sheet.getRange(at + 2, 1, 1, 3).setValues([["'" + name, score, new Date()]]);
      sheet.getRange(at + 2, BEST + 1, 1, best.length).setValues([best]);
      all[at][NAME] = name;
      all[at][SCORE] = score;
      best.forEach(function (hits, i) { all[at][BEST + i] = hits; });
    } else {
      if (all.length >= MAX_PLAYERS) return withError('full', all);
      sheet.appendRow(["'" + name, score, new Date(), false, new Date(), id].concat(best));
      sheet.getRange(all.length + 2, HIDE + 1).insertCheckboxes();
      all.push([name, score, null, false, null, id].concat(best));
    }
    return reply(board(all, id));
  } finally {
    SpreadsheetApp.flush();
    lock.releaseLock();
  }
}

// the leaderboard for pizzas, and one for each mini game
function board(all, id) {
  var out = ranking(all, id, SCORE);
  out.games = {};
  GAMES.forEach(function (g, i) {
    out.games[g[0]] = ranking(all.filter(function (r) { return Number(r[BEST + i]) > 0; }), id, BEST + i);
  });
  return out;
}
// the top players, plus where this one ranks. Player IDs are never sent out
function ranking(all, id, column) {
  var list = all.filter(function (r) { return r[HIDE] !== true && r[ID]; })
    .sort(function (a, b) { return Number(b[column]) - Number(a[column]); });
  var out = { players: list.length, top: [], you: null };
  list.forEach(function (r, i) {
    var row = { rank: i + 1, name: String(r[NAME]), score: Number(r[column]) || 0 };
    if (id && r[ID] === id) { row.you = true; out.you = row; }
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
  if (sheet.getLastColumn() < COLUMNS.length) {      // made before a mini game was added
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
