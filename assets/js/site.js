/* rojo — site script
   - hides the nav while scrolling down, shows it when scrolling up
   - opens collapsed sections when you follow a link to them
   - turns Spotify playlist links on the art consumer page into players
   - shuffles the pics gallery and lays it out in full rows
   - photo viewer: click a photo to open it, then scroll / pinch / double-tap to
     zoom, drag to move around, arrows or swipe for the next photo
*/
(function () {
  'use strict';

  var root = document.documentElement;
  var $$ = function (sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); };
  var clamp = function (v, lo, hi) { return Math.min(hi, Math.max(lo, v)); };

  /* ---------------- nav: hide on scroll down ---------------- */
  var nav = document.querySelector('.site-nav');
  if (nav) {
    var lastY = window.scrollY;
    window.addEventListener('scroll', function () {
      if (root.classList.contains('lb-open')) return;
      var y = window.scrollY;
      if (Math.abs(y - lastY) < 6) return;
      nav.classList.toggle('is-hidden', y > lastY && y > 200);
      lastY = y;
    }, { passive: true });
    nav.addEventListener('focusin', function () { nav.classList.remove('is-hidden'); });
  }

  /* ---------------- playlists: turn each link into a Spotify player ---------------- */
  $$('.playlist > a.player').forEach(function (a) {
    var m = /playlist\/([A-Za-z0-9]+)/.exec(a.href);
    if (!m) return;
    var box = a.parentNode;
    var title = box.querySelector('summary');

    var frame = document.createElement('iframe');
    frame.title = (title ? title.textContent.trim() + ' ' : '') + 'playlist on Spotify';
    frame.loading = 'lazy';
    frame.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
    frame.src = 'https://open.spotify.com/embed/playlist/' + m[1] + '?theme=0';

    a.replaceWith(frame);
  });

  /* ---------------- back to the city buttons (or the top if there are none) ---------------- */
  $$('a.to-top').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var target = document.querySelector('.day-index');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      else window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  /* ---------------- sections: the city buttons show one section at a time ---------------- */
  var sections = $$('details.day');
  var chips = $$('.day-index a');
  function showSection(d) {
    if (!d) return;
    sections.forEach(function (x) {
      var hiding = x.open && x !== d;
      x.open = (x === d);
      // stop the music in a playlist once it's hidden
      if (hiding) $$('iframe', x).forEach(function (fr) {
        fr.contentWindow.postMessage({ command: 'pause' }, 'https://open.spotify.com');
      });
    });
    chips.forEach(function (a) {
      if (a.getAttribute('href') === '#' + d.id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }
  function sectionFromHash() {
    var id = decodeURIComponent(location.hash.slice(1));
    var el = id && document.getElementById(id);
    return el && (el.tagName === 'DETAILS' ? el : el.closest('details.day'));
  }
  if (sections.length) {
    // section headers are hidden: only the buttons open sections
    $$('details.day > summary').forEach(function (sm) {
      sm.setAttribute('tabindex', '-1');
      sm.addEventListener('click', function (e) { e.preventDefault(); });
    });
    chips.forEach(function (a) {
      a.addEventListener('click', function (e) {
        var d = document.getElementById(a.getAttribute('href').slice(1));
        if (!d) return;
        e.preventDefault();
        showSection(d);
        history.replaceState(null, '', '#' + d.id);
      });
    });
    var start = sectionFromHash();
    showSection(start || sections[0]);
    window.addEventListener('hashchange', function () { showSection(sectionFromHash()); });
  }

  /* ---------------- photos: fix shape for photos without --ar ---------------- */
  var photoSel = 'figure.photo img, .gallery img';
  $$(photoSel).forEach(function (img) {
    if (img.style.getPropertyValue('--ar')) return;
    var set = function () {
      if (img.naturalWidth) img.style.setProperty('--ar', (img.naturalWidth / img.naturalHeight).toFixed(4));
    };
    if (img.complete) set(); else img.addEventListener('load', set, { once: true });
  });

  /* ---------------- pics: shuffled gallery in full rows ---------------- */
  // Every page load shuffles the photos. The vertical ones are spread out over the
  // rows, each in a random spot that differs from the vertical photo above it.
  function shuffled(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var x = a[i]; a[i] = a[j]; a[j] = x;
    }
    return a;
  }
  $$('.gallery').forEach(function (gal) {
    var photos = shuffled($$('figure', gal)).map(function (fig) {
      // --ar is set on the img by tools/photos.py; the figure needs it too
      var ar = parseFloat(fig.querySelector('img').style.getPropertyValue('--ar')) || 1.5;
      fig.style.setProperty('--ar', ar);
      return { fig: fig, ar: ar };
    });
    if (!photos.length) return;
    var tall = photos.filter(function (p) { return p.ar < 1; });
    var wide = photos.filter(function (p) { return p.ar >= 1; });
    // rolled once per page load, so resizing the window doesn't reshuffle
    var dice = photos.map(function () { return Math.random(); });
    var lastW = 0, lastCount = 0;

    function sumOf(row) { return row.reduce(function (s, p) { return s + p.ar; }, 0); }

    // deal the photos into n rows of about the same width
    function deal(n) {
      var rows = [];
      for (var i = 0; i < n; i++) rows.push([]);
      var order = rows.map(function (r, i) { return i; })
        .sort(function (x, y) { return dice[x] - dice[y]; });
      tall.forEach(function (p, i) { rows[order[i % n]].push(p); });
      wide.forEach(function (p) {
        var to = order[0];
        order.forEach(function (r) { if (sumOf(rows[r]) < sumOf(rows[to]) - 0.001) to = r; });
        rows[to].push(p);
      });
      return rows;
    }

    // put each row's vertical photos in a random spot, never the one used just above
    function placeTall(rows) {
      var prev = -1;
      return rows.map(function (row, r) {
        var out = row.filter(function (p) { return p.ar >= 1; });
        row.filter(function (p) { return p.ar < 1; }).forEach(function (p, i) {
          var spots = [];
          for (var k = 0; k <= out.length; k++) if (k !== prev || !out.length) spots.push(k);
          var at = spots[Math.floor(dice[(r + i) % dice.length] * spots.length)];
          out.splice(at, 0, p);
          prev = at;
        });
        return out;
      });
    }

    function arrange() {
      var W = gal.clientWidth;
      if (!W) return;
      lastW = W;
      var gap = parseFloat(getComputedStyle(gal).columnGap) || 0;
      // measure the target height off the CSS so it only lives in one place
      var probe = document.createElement('div');
      probe.style.cssText = 'position:absolute;visibility:hidden;height:var(--row-h)';
      gal.appendChild(probe);
      var target = probe.offsetHeight || 300;
      probe.remove();

      // pick the number of rows whose heights come closest to the target
      var guess = sumOf(photos) * target / W;
      var most = Math.min(photos.length, Math.ceil(guess * 1.4));
      var best = null, bestCost = Infinity;
      for (var n = Math.min(most, Math.max(1, Math.floor(guess * 0.6))); n <= most; n++) {
        var rows = deal(n);
        var cost = rows.reduce(function (c, row) {
          if (!row.length) return Infinity;
          var h = (W - gap * (row.length - 1)) / sumOf(row);
          return c + Math.pow(Math.log(h / target), 2);
        }, 0) / n;
        if (!best || cost < bestCost) { bestCost = cost; best = rows; }
      }
      if (best.length === lastCount) return;   // same rows: the CSS scales them
      lastCount = best.length;

      placeTall(best).forEach(function (row) {
        var total = sumOf(row);
        row.forEach(function (p) {
          // a hair under the exact share, so rounding never wraps a row early
          p.fig.style.setProperty('--w',
            'calc((100% - ' + (row.length - 1) + ' * var(--gap)) * ' + (p.ar / total * 0.9995).toFixed(6) + ')');
          gal.appendChild(p.fig);   // real order, so the viewer's next/previous matches
        });
      });
    }
    arrange();
    window.addEventListener('resize', function () { if (gal.clientWidth !== lastW) arrange(); });
  });

  /* ================= photo viewer ================= */

  var ICON = {
    close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    prev: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
    zoomIn: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2M11 8v6M8 11h6"/></svg>',
    zoomOut: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2M8 11h6"/></svg>'
  };

  var lb, stage, view, capBox, countEl, prevBtn, nextBtn, zoomBtn, closeBtn;
  var list = [], idx = 0, opener = null, historyPushed = false;
  // geometry: the photo is fitted into the free area, then moved by (tx,ty) and scaled by s
  var s = 1, tx = 0, ty = 0, fitW = 0, fitH = 0, cx = 0, cy = 0, ratio = 1.5;
  var MAX_SCALE = 6, ZOOM_STEP = 2.5;
  var fullLoaded = {};

  function build() {
    lb = document.createElement('div');
    lb.className = 'lb';
    lb.hidden = true;
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', 'Photo viewer');
    lb.innerHTML =
      '<div class="lb-stage"><img class="lb-img" alt="" draggable="false"></div>' +
      '<div class="lb-top"><span class="lb-count" aria-live="polite"></span><div class="lb-actions">' +
        '<button class="lb-btn lb-zoom" type="button" aria-label="Zoom in">' + ICON.zoomIn + '</button>' +
        '<button class="lb-btn lb-close" type="button" aria-label="Close">' + ICON.close + '</button>' +
      '</div></div>' +
      '<button class="lb-btn lb-nav lb-prev" type="button" aria-label="Previous photo">' + ICON.prev + '</button>' +
      '<button class="lb-btn lb-nav lb-next" type="button" aria-label="Next photo">' + ICON.next + '</button>' +
      '<div class="lb-cap"></div>' +
      '<div class="lb-spin"></div>';
    document.body.appendChild(lb);

    stage = lb.querySelector('.lb-stage');
    view = lb.querySelector('.lb-img');
    capBox = lb.querySelector('.lb-cap');
    countEl = lb.querySelector('.lb-count');
    prevBtn = lb.querySelector('.lb-prev');
    nextBtn = lb.querySelector('.lb-next');
    zoomBtn = lb.querySelector('.lb-zoom');
    closeBtn = lb.querySelector('.lb-close');

    closeBtn.addEventListener('click', requestClose);
    prevBtn.addEventListener('click', function () { go(-1); });
    nextBtn.addEventListener('click', function () { go(1); });
    zoomBtn.addEventListener('click', function () {
      if (s > 1.01) reset(true); else zoomTo(ZOOM_STEP, cx, cy, true);
    });

    stage.addEventListener('pointerdown', onDown);
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerup', onUp);
    stage.addEventListener('pointercancel', onUp);
    stage.addEventListener('wheel', onWheel, { passive: false });
    // Safari trackpad pinch
    stage.addEventListener('gesturestart', function (e) { e.preventDefault(); });

    window.addEventListener('resize', function () { if (isOpen()) { layout(); apply(); } });
    window.addEventListener('popstate', function () { if (isOpen()) { historyPushed = false; close(); } });
    document.addEventListener('keydown', onKey);
  }

  function isOpen() { return lb && !lb.hidden; }

  /* ---------- open / close ---------- */

  function visiblePhotos() {
    // only photos you can currently see on the page (skip collapsed sections)
    return $$(photoSel).filter(function (img) { return !img.closest('details:not([open])'); });
  }

  function open(img) {
    if (!lb) build();
    list = visiblePhotos();
    idx = Math.max(0, list.indexOf(img));
    opener = img;
    lb.hidden = false;
    root.classList.add('lb-open');
    lb.classList.remove('ui-hidden');
    show(idx);
    requestAnimationFrame(function () { lb.classList.add('is-open'); });
    try { history.pushState({ lb: true }, ''); historyPushed = true; } catch (e) { historyPushed = false; }
    closeBtn.focus({ preventScroll: true });
  }

  function requestClose() {
    if (historyPushed) history.back(); // popstate closes it
    else close();
  }

  function close() {
    if (!isOpen()) return;
    lb.classList.remove('is-open', 'is-zoomed', 'is-loading', 'anim');
    lb.hidden = true;
    root.classList.remove('lb-open');
    view.removeAttribute('src');
    if (opener) opener.focus && opener.focus({ preventScroll: true });
  }

  /* ---------- show a photo ---------- */

  function show(i) {
    idx = clamp(i, 0, list.length - 1);
    var img = list[idx];
    var w = +img.getAttribute('width') || img.naturalWidth || 3;
    var h = +img.getAttribute('height') || img.naturalHeight || 2;
    ratio = w / h;

    var full = img.getAttribute('data-full');
    var src = img.currentSrc || img.src;
    view.src = fullLoaded[full] ? full : src;
    view.alt = img.alt || '';

    var fig = img.closest('figure');
    var cap = fig && fig.querySelector('figcaption');
    capBox.innerHTML = cap && cap.innerHTML.trim() ? '<div>' + cap.innerHTML + '</div>' : '';

    countEl.textContent = list.length > 1 ? (idx + 1) + ' / ' + list.length : '';
    prevBtn.disabled = idx === 0;
    nextBtn.disabled = idx === list.length - 1;

    lb.classList.remove('anim', 'is-loading');
    s = 1; tx = 0; ty = 0;
    layout();
    apply();
    loadFull();

    // warm up neighbours
    [idx - 1, idx + 1].forEach(function (j) {
      if (list[j]) { var p = new Image(); p.src = list[j].currentSrc || list[j].src; }
    });
  }

  function go(dir) {
    if (!list[idx + dir]) { bounce(); return; }
    show(idx + dir);
  }

  function bounce() {
    lb.classList.add('anim');
    tx = 0; ty = 0;
    apply();
  }

  // the page's lighter copy shows first, then the original replaces it once loaded
  function loadFull() {
    var img = list[idx];
    var full = img && img.getAttribute('data-full');
    if (!full || view.getAttribute('src') === full) return;
    lb.classList.add('is-loading');
    var hi = new Image();
    hi.decoding = 'async';
    hi.onload = function () {
      fullLoaded[full] = true;
      var done = function () {
        if (!isOpen() || list[idx] !== img) return;   // moved on to another photo
        view.src = full;
        lb.classList.remove('is-loading');
      };
      if (hi.decode) hi.decode().then(done, done); else done();
    };
    hi.onerror = function () { if (list[idx] === img) lb.classList.remove('is-loading'); };
    hi.src = full;
  }

  /* ---------- geometry ---------- */

  function layout() {
    var vw = window.innerWidth, vh = window.innerHeight;
    var phone = vw <= 640;
    var padX = phone ? 0 : 72;
    var padTop = phone ? 56 : 64;
    var capH = capBox.innerHTML ? Math.min(capBox.offsetHeight, vh * 0.3) : 0;
    var padBottom = Math.max(phone ? 16 : 32, capH + 8);
    var aw = Math.max(50, vw - padX * 2);
    var ah = Math.max(50, vh - padTop - padBottom);
    if (aw / ah > ratio) { fitH = ah; fitW = ah * ratio; } else { fitW = aw; fitH = aw / ratio; }
    cx = vw / 2;
    cy = padTop + ah / 2;
    view.style.width = fitW + 'px';
    view.style.height = fitH + 'px';
  }

  function bounds(scale) {
    var vw = window.innerWidth, vh = window.innerHeight;
    var W = fitW * scale, H = fitH * scale;
    return {
      minX: W <= vw ? 0 : vw - W / 2 - cx, maxX: W <= vw ? 0 : W / 2 - cx,
      minY: H <= vh ? 0 : vh - H / 2 - cy, maxY: H <= vh ? 0 : H / 2 - cy
    };
  }

  function clampPan() {
    var b = bounds(s);
    tx = clamp(tx, b.minX, b.maxX);
    ty = clamp(ty, b.minY, b.maxY);
  }

  function apply() {
    view.style.transform =
      'translate3d(' + (cx - fitW / 2 + tx) + 'px,' + (cy - fitH / 2 + ty) + 'px,0) scale(' + s + ')';
    var zoomed = s > 1.01;
    if (zoomed === lb.classList.contains('is-zoomed')) return;
    lb.classList.toggle('is-zoomed', zoomed);
    zoomBtn.innerHTML = zoomed ? ICON.zoomOut : ICON.zoomIn;
    zoomBtn.setAttribute('aria-label', zoomed ? 'Zoom out' : 'Zoom in');
  }

  // zoom so that the screen point (px,py) stays put
  function zoomTo(next, px, py, animate) {
    next = clamp(next, 1, MAX_SCALE);
    var ox = cx + tx, oy = cy + ty;
    tx += (px - ox) * (1 - next / s);
    ty += (py - oy) * (1 - next / s);
    s = next;
    if (s <= 1.001) { s = 1; tx = 0; ty = 0; }
    clampPan();
    lb.classList.toggle('anim', !!animate);
    apply();
  }

  function reset(animate) {
    s = 1; tx = 0; ty = 0;
    lb.classList.toggle('anim', !!animate);
    apply();
  }

  /* ---------- input ---------- */

  var pts = new Map();
  var g = null;               // current gesture
  var lastTap = { t: 0, x: 0, y: 0 };
  var tapTimer = null;

  function pinchInfo() {
    var p = Array.from(pts.values());
    return {
      x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2,
      d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1
    };
  }

  function onDown(e) {
    if (e.button && e.button !== 0) return;
    try { stage.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    lb.classList.remove('anim');

    if (pts.size === 1) {
      g = { type: 'drag', x0: e.clientX, y0: e.clientY, tx0: tx, ty0: ty, t0: Date.now(),
            moved: false, onImg: e.target === view, pointer: e.pointerType };
    } else if (pts.size === 2) {
      var p = pinchInfo();
      g = { type: 'pinch', s0: s, d0: p.d,
            ux: (p.x - (cx + tx)) / s, uy: (p.y - (cy + ty)) / s, moved: true };
    }
  }

  function onMove(e) {
    if (!pts.has(e.pointerId) || !g) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (g.type === 'pinch' && pts.size >= 2) {
      var p = pinchInfo();
      var next = clamp(g.s0 * p.d / g.d0, 0.85, MAX_SCALE * 1.1);
      s = next;
      tx = p.x - cx - next * g.ux;
      ty = p.y - cy - next * g.uy;
      apply();
      return;
    }

    if (g.type !== 'drag') return;
    var dx = e.clientX - g.x0, dy = e.clientY - g.y0;
    if (!g.moved && Math.hypot(dx, dy) > 6) g.moved = true;
    if (!g.moved) return;

    if (s > 1.01) {
      lb.classList.add('is-dragging');
      tx = g.tx0 + dx;
      ty = g.ty0 + dy;
      // a little give past the edge
      var b = bounds(s);
      tx = tx < b.minX ? b.minX + (tx - b.minX) / 3 : tx > b.maxX ? b.maxX + (tx - b.maxX) / 3 : tx;
      ty = ty < b.minY ? b.minY + (ty - b.minY) / 3 : ty > b.maxY ? b.maxY + (ty - b.maxY) / 3 : ty;
      apply();
    } else {
      // not zoomed: follow the finger to hint at swipe-to-change / swipe-down-to-close
      if (!g.axis) g.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (g.axis === 'x') { tx = dx; ty = 0; } else { tx = 0; ty = Math.max(0, dy); }
      lb.style.backgroundColor = g.axis === 'y' ? 'rgba(8,7,7,' + (1 - Math.min(0.5, ty / 600)) + ')' : '';
      apply();
    }
  }

  function onUp(e) {
    if (!pts.has(e.pointerId)) return;
    pts.delete(e.pointerId);
    lb.classList.remove('is-dragging');
    lb.style.backgroundColor = '';
    var gest = g;

    if (gest && gest.type === 'pinch') {
      if (pts.size === 1) {
        // continue as a drag with the remaining finger
        var rest = Array.from(pts.values())[0];
        g = { type: 'drag', x0: rest.x, y0: rest.y, tx0: tx, ty0: ty, t0: Date.now(), moved: true };
      } else { g = null; }
      settle();
      return;
    }
    g = null;
    if (!gest || e.type === 'pointercancel') { settle(); return; }

    var dx = e.clientX - gest.x0, dy = e.clientY - gest.y0;

    if (gest.moved) {
      if (s <= 1.01) {
        if (gest.axis === 'x' && Math.abs(dx) > 60) { go(dx < 0 ? 1 : -1); return; }
        if (gest.axis === 'y' && dy > 90) { requestClose(); return; }
      }
      settle();
      return;
    }

    // it was a tap / click
    if (gest.pointer === 'mouse') {
      if (!gest.onImg && s <= 1.01) { requestClose(); return; }
      if (s > 1.01) reset(true); else zoomTo(ZOOM_STEP, e.clientX, e.clientY, true);
      return;
    }

    var now = Date.now();
    var isDouble = now - lastTap.t < 300 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 40;
    clearTimeout(tapTimer);
    if (isDouble) {
      lastTap.t = 0;
      if (s > 1.01) reset(true); else zoomTo(ZOOM_STEP, e.clientX, e.clientY, true);
      return;
    }
    lastTap = { t: now, x: e.clientX, y: e.clientY };
    var onImg = gest.onImg;
    tapTimer = setTimeout(function () {
      if (!onImg && s <= 1.01) requestClose();
      else lb.classList.toggle('ui-hidden');
    }, 300);
  }

  // after a gesture: snap back inside the edges / back to normal size
  function settle() {
    if (s < 1.02) { reset(true); return; }
    if (s > MAX_SCALE) zoomTo(MAX_SCALE, cx + tx, cy + ty, true);
    var bx = tx, by = ty;
    clampPan();
    if (bx !== tx || by !== ty) { lb.classList.add('anim'); apply(); }
  }

  function onWheel(e) {
    e.preventDefault();
    var dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
    var k = e.ctrlKey ? 0.01 : 0.0022; // ctrlKey = trackpad pinch
    zoomTo(s * Math.exp(-dy * k), e.clientX, e.clientY, false);
    clearTimeout(onWheel.t);
    onWheel.t = setTimeout(settle, 180);
  }

  function onKey(e) {
    if (!isOpen()) return;
    switch (e.key) {
      case 'Escape': requestClose(); break;
      case 'ArrowLeft': if (s <= 1.01) go(-1); else { tx += 80; clampPan(); lb.classList.add('anim'); apply(); } break;
      case 'ArrowRight': if (s <= 1.01) go(1); else { tx -= 80; clampPan(); lb.classList.add('anim'); apply(); } break;
      case 'ArrowUp': if (s > 1.01) { ty += 80; clampPan(); lb.classList.add('anim'); apply(); } break;
      case 'ArrowDown': if (s > 1.01) { ty -= 80; clampPan(); lb.classList.add('anim'); apply(); } break;
      case '+': case '=': zoomTo(s * 1.5, cx + tx, cy + ty, true); break;
      case '-': case '_': zoomTo(s / 1.5, cx + tx, cy + ty, true); break;
      case '0': reset(true); break;
      case 'Tab': {
        var f = $$('button:not([disabled])', lb).filter(function (b) { return b.offsetParent !== null; });
        var i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
        return;
      }
      default: return;
    }
    e.preventDefault();
  }

  /* ---------- hook up the photos ---------- */

  document.addEventListener('click', function (e) {
    var img = e.target.closest && e.target.closest(photoSel);
    if (!img || e.button !== 0 || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    open(img);
  });

  $$(photoSel).forEach(function (img) {
    img.setAttribute('tabindex', '0');
    img.setAttribute('role', 'button');
    if (!img.getAttribute('aria-label')) img.setAttribute('aria-label', 'Open photo' + (img.alt ? ': ' + img.alt : ''));
  });
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches(photoSel) && !isOpen()) {
      e.preventDefault();
      open(e.target);
    }
  });
})();
