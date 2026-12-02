// "Buddy": a small glossy orb that follows the visitor and circles the things we want noticed.
// Add data-orbit to any element to make it a spotlight target.
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var fine = matchMedia('(hover:hover) and (pointer:fine)').matches;

  // ---- build the creature ----
  var css = document.createElement('style');
  css.textContent =
    '.buddy,.buddy-trail{position:fixed;left:0;top:0;pointer-events:none;z-index:60;will-change:transform}' +
    '.buddy{width:26px;height:26px;margin:-13px 0 0 -13px;opacity:0;transition:opacity .6s}' +
    '.buddy.on{opacity:1}.buddy.calm{opacity:.35}' +
    '.buddy-body{position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 34% 30%,#fff 0,#D9D8FF 12%,#8C89FF 38%,#5552FF 62%,#2B28B8 100%);box-shadow:0 0 18px 4px rgba(110,107,255,.55),0 0 46px 10px rgba(110,107,255,.22),inset -3px -4px 6px rgba(10,8,60,.45)}' +
    '.buddy-eye{position:absolute;width:5px;height:5px;border-radius:50%;background:#fff;top:8px;left:10.5px;box-shadow:0 0 4px #fff;transition:transform .15s}' +
    '.buddy.blink .buddy-eye{transform:scaleY(.15)}' +
    '.buddy-trail{border-radius:50%;background:#A9A7FF;box-shadow:0 0 10px rgba(110,107,255,.7);opacity:0;transition:opacity .6s}' +
    '.buddy-trail.on{opacity:var(--o)}' +
    '.buddy-ring{position:fixed;pointer-events:none;z-index:59;border-radius:999px;box-shadow:0 0 0 1.5px rgba(169,167,255,.0),0 0 24px rgba(110,107,255,0);transition:box-shadow .5s,opacity .5s;opacity:0}' +
    '.buddy-ring.on{opacity:1;box-shadow:0 0 0 1.5px rgba(169,167,255,.55),0 0 30px rgba(110,107,255,.35)}';
  document.head.appendChild(css);

  var el = document.createElement('div');
  el.className = 'buddy';
  el.innerHTML = '<div class="buddy-body"></div><div class="buddy-eye"></div>';
  var eye = el.querySelector('.buddy-eye');
  var trail = [];
  for (var i = 0; i < 5; i++) {
    var t = document.createElement('div');
    var s = 7 - i * 1.1;
    t.className = 'buddy-trail';
    t.style.cssText = 'width:' + s + 'px;height:' + s + 'px;margin:' + (-s / 2) + 'px 0 0 ' + (-s / 2) + 'px;--o:' + (0.55 - i * 0.1);
    document.body.appendChild(t);
    trail.push({ el: t, x: 0, y: 0 });
  }
  var ring = document.createElement('div');
  ring.className = 'buddy-ring';
  document.body.appendChild(ring);
  document.body.appendChild(el);

  // ---- state ----
  var W = innerWidth, H = innerHeight;
  var x = W * 0.72, y = H * 0.45, vx = 0, vy = 0;
  var mx = null, my = null;          // cursor
  var mode = 'follow';               // follow | orbit
  var tgt = null, t0 = 0, done = new Set(), lastOrbit = 0, typing = false;
  var start = performance.now();

  addEventListener('resize', function () { W = innerWidth; H = innerHeight; });
  if (fine) addEventListener('pointermove', function (e) { mx = e.clientX; my = e.clientY; }, { passive: true });

  // calm down while someone is typing in a form
  document.addEventListener('focusin', function (e) { if (e.target.matches('input,select,textarea')) { typing = true; el.classList.add('calm'); } });
  document.addEventListener('focusout', function () { typing = false; el.classList.remove('calm'); });

  // ---- spotlight targets ----
  var targets = [].slice.call(document.querySelectorAll('[data-orbit]'));
  function visible(n) {
    if (!n.offsetParent && getComputedStyle(n).position !== 'fixed') return false;
    var r = n.getBoundingClientRect();
    return r.width > 0 && r.top > H * 0.12 && r.bottom < H * 0.88;
  }
  function orbit(n) {
    if (mode === 'orbit' || typing) return;
    tgt = n; mode = 'orbit'; t0 = performance.now(); lastOrbit = t0; done.add(n);
  }
  // first time each target is in view and the visitor pauses, circle it
  var dwell = new Map();
  setInterval(function () {
    if (mode !== 'follow' || typing || performance.now() - start < 1800) return;
    var now = performance.now();
    targets.forEach(function (n) {
      if (done.has(n) || !visible(n)) { dwell.delete(n); return; }
      if (!dwell.has(n)) dwell.set(n, now);
      else if (now - dwell.get(n) > 900) orbit(n);
    });
  }, 250);
  // hovering near a target sends it over again (with a cooldown)
  if (fine) targets.forEach(function (n) {
    n.addEventListener('pointerenter', function () { if (performance.now() - lastOrbit > 9000) orbit(n); });
  });

  // blink now and then
  (function blink() { setTimeout(function () { el.classList.add('blink'); setTimeout(function () { el.classList.remove('blink'); blink(); }, 140); }, 2600 + Math.random() * 3500); })();

  // ---- motion ----
  var ORBIT_MS = 1900;
  function home(t) {
    var bob = Math.sin(t / 520) * 5, sway = Math.cos(t / 830) * 4;
    if (fine && mx !== null) {
      // trail the cursor up and to the right, never on top of it
      var ox = mx + 34 > W - 20 ? -34 : 34;
      return [mx + ox + sway, my - 30 + bob];
    }
    // touch screens: rest near the right edge, mid screen
    return [W - 22 + sway * 0.5, H * 0.5 + bob];
  }

  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    var gx, gy, k, d;
    if (mode === 'orbit' && tgt) {
      var r = tgt.getBoundingClientRect();
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var rx = r.width / 2 + 22, ry = r.height / 2 + 20;
      var p = (now - t0) / ORBIT_MS;
      ring.style.cssText = 'left:' + (r.left - 6) + 'px;top:' + (r.top - 6) + 'px;width:' + (r.width + 12) + 'px;height:' + (r.height + 12) + 'px';
      ring.classList.add('on');
      if (p < 0.18) {               // zip to the starting point of the loop
        gx = cx - rx; gy = cy; k = 220; d = 26;
      } else if (p < 1) {           // two loops, easing out
        var q = (p - 0.18) / 0.82, e = 1 - Math.pow(1 - q, 2);
        var a = Math.PI + e * Math.PI * 4;
        gx = cx + Math.cos(a) * rx; gy = cy + Math.sin(a) * ry; k = 900; d = 60;
      } else {
        mode = 'follow'; tgt = null; ring.classList.remove('on');
        var h = home(now); gx = h[0]; gy = h[1]; k = 60; d = 14;
      }
    } else {
      var h2 = home(now); gx = h2[0]; gy = h2[1]; k = 60; d = 14;
    }
    // spring toward the goal
    vx += ((gx - x) * k - vx * d) * dt;
    vy += ((gy - y) * k - vy * d) * dt;
    x += vx * dt; y += vy * dt;

    // squash and stretch along the direction of travel
    var sp = Math.min(1, Math.hypot(vx, vy) / 1400), ang = Math.atan2(vy, vx);
    el.style.transform = 'translate(' + x + 'px,' + y + 'px) rotate(' + ang + 'rad) scale(' + (1 + sp * 0.35) + ',' + (1 - sp * 0.22) + ')';
    // eye looks where it's going (or at the cursor when resting)
    eye.style.translate = (Math.min(1, sp * 3) * 3).toFixed(2) + 'px 0';

    // trail
    var px = x, py = y;
    for (var j = 0; j < trail.length; j++) {
      var tr = trail[j];
      tr.x += (px - tr.x) * 0.38; tr.y += (py - tr.y) * 0.38;
      tr.el.style.transform = 'translate(' + tr.x + 'px,' + tr.y + 'px)';
      tr.el.classList.toggle('on', sp > 0.08);
      px = tr.x; py = tr.y;
    }
    requestAnimationFrame(frame);
  }

  // appear after the page settles, rising out of the hero
  setTimeout(function () {
    var stage = document.querySelector('.stage');
    if (stage) { var r = stage.getBoundingClientRect(); x = r.left + r.width * 0.6; y = r.top + r.height * 0.4; }
    trail.forEach(function (t) { t.x = x; t.y = y; });
    el.classList.add('on');
    requestAnimationFrame(frame);
  }, 900);
})();
