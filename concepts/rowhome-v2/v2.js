/* RowHome v2 — interactions. Works without GSAP; motion only when allowed. */
(function () {
  var doc = document.documentElement;
  var RM = doc.classList.contains('rm');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var hasG = !!(window.gsap && window.ScrollTrigger);
  if (!hasG) doc.classList.add('rm'), RM = true; // no library: show the static version
  if (hasG) gsap.registerPlugin(ScrollTrigger);

  /* ——— contents overlay ——— */
  var toc = $('#toc'), lastFocus = null;
  function openToc() { if (!toc) return; lastFocus = document.activeElement; toc.classList.add('open'); $$('[data-toc]').forEach(function (b) { b.setAttribute('aria-expanded', 'true'); }); document.body.style.overflow = 'hidden'; var a = $('a', toc); a && a.focus(); }
  function closeToc() { if (!toc) return; toc.classList.remove('open'); $$('[data-toc]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); }); document.body.style.overflow = ''; lastFocus && lastFocus.focus && lastFocus.focus(); }
  $$('[data-toc]').forEach(function (b) { b.addEventListener('click', openToc); });
  $$('[data-toc-close]').forEach(function (b) { b.addEventListener('click', closeToc); });
  if (toc) $$('a', toc).forEach(function (a) { a.addEventListener('click', function () { closeToc(); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeToc(); closePop(); } });

  /* ——— video dialog (TikTok player loads only on tap) ——— */
  var dlg = $('#vid');
  function openVid(id, title) {
    if (!dlg) { window.open('https://www.tiktok.com/@rowhome.co/video/' + id, '_blank', 'noopener'); return; }
    $('.frame', dlg).innerHTML = '<iframe src="https://www.tiktok.com/player/v1/' + id + '?autoplay=1&description=1&music_info=0&rel=0" allow="autoplay; fullscreen; encrypted-media" title="' + title.replace(/"/g, '&quot;') + '"></iframe>';
    $('.t', dlg).innerHTML = title + '<a href="https://www.tiktok.com/@rowhome.co/video/' + id + '" target="_blank" rel="noopener">Open on TikTok</a>';
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }
  function closeVid() { if (!dlg) return; $('.frame', dlg).innerHTML = ''; dlg.close ? dlg.close() : dlg.removeAttribute('open'); }
  $$('[data-vid]').forEach(function (b) { b.addEventListener('click', function () { openVid(b.dataset.vid, b.dataset.title); }); });
  if (dlg) {
    $('[data-close]', dlg).addEventListener('click', closeVid);
    dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.classList.contains('in')) closeVid(); });
    dlg.addEventListener('close', function () { $('.frame', dlg).innerHTML = ''; });
  }

  /* ——— concept forms ——— */
  $$('form[data-concept]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var n = f.querySelector('.note') || (f.nextElementSibling && f.nextElementSibling.classList.contains('note') ? f.nextElementSibling : null);
      if (n) n.textContent = f.dataset.concept;
    });
  });

  /* ——— tabs (materials + comparisons) ——— */
  function tabs(list) {
    var ts = $$('[role=tab]', list);
    function sel(t, focus) {
      ts.forEach(function (x) {
        var on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
        var p = document.getElementById(x.getAttribute('aria-controls')); if (p) p.hidden = !on;
      });
      if (focus) t.focus();
    }
    ts.forEach(function (t, i) {
      t.addEventListener('click', function () { sel(t); });
      t.addEventListener('keydown', function (e) {
        var k = e.key, j = i;
        if (k === 'ArrowRight' || k === 'ArrowDown') j = (i + 1) % ts.length;
        else if (k === 'ArrowLeft' || k === 'ArrowUp') j = (i - 1 + ts.length) % ts.length;
        else if (k === 'Home') j = 0; else if (k === 'End') j = ts.length - 1; else return;
        e.preventDefault(); sel(ts[j], true);
      });
    });
  }
  $$('[role=tablist]').forEach(tabs);

  /* ——— before / after ——— */
  $$('.cmp').forEach(function (c) {
    var r = $('input', c);
    function set() { c.style.setProperty('--pos', r.value + '%'); }
    r.addEventListener('input', set); set();
  });

  /* ——— hotspots (placed from drawing coordinates, so they follow the camera) ——— */
  var pop = $('#pop'), board = $('#board'), openBtn = null;
  var plan = board ? $('svg.plan', board) : null;
  function placeHS() {
    if (!plan || !plan.getScreenCTM) return;
    var m = plan.getScreenCTM(), br = board.getBoundingClientRect(); if (!m) return;
    $$('#hs button').forEach(function (b) {
      var pt = plan.createSVGPoint(); pt.x = +b.dataset.x; pt.y = +b.dataset.y;
      var q = pt.matrixTransform(m);
      b.style.left = (q.x - br.left) + 'px'; b.style.top = (q.y - br.top) + 'px';
    });
  }
  placeHS(); addEventListener('resize', placeHS); addEventListener('load', placeHS);
  function closePop() { if (!pop || pop.hidden) return; pop.hidden = true; if (openBtn) { openBtn.setAttribute('aria-expanded', 'false'); openBtn = null; } }
  $$('#hs button').forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      if (openBtn === b) { closePop(); return; }
      closePop(); openBtn = b; b.setAttribute('aria-expanded', 'true');
      $('.lbl', pop).textContent = 'Detail ' + b.textContent;
      $('h4', pop).textContent = b.dataset.h;
      $('p', pop).textContent = b.dataset.b;
      $('.src', pop).textContent = b.dataset.s;
      pop.hidden = false;
      var bw = board.clientWidth, bh = board.clientHeight, pw = pop.offsetWidth, ph = pop.offsetHeight;
      var x = parseFloat(b.style.left), y = parseFloat(b.style.top);
      var left = Math.max(0, Math.min(bw - pw, x - pw / 2));
      var top = y + 26; if (top + ph > bh) top = Math.max(-40, y - ph - 26);
      pop.style.left = left + 'px'; pop.style.top = top + 'px';
    });
  });
  if (pop) { $('.x', pop).addEventListener('click', closePop); document.addEventListener('click', function (e) { if (!pop.contains(e.target)) closePop(); }); }

  /* ——— compact bar (shows after the cover) ——— */
  var bar = $('#bar'), cover = $('#cover');
  if (bar && cover && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { bar.classList.toggle('on', !es[0].isIntersecting); }, { rootMargin: '-60px 0px 0px 0px' }).observe(cover);
  } else if (bar) bar.classList.add('on');

  /* chapter name in the bar + active nav */
  var where = $('#where'), navA = $$('.bar nav a');
  if (where && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        where.textContent = e.target.dataset.chap || '';
        navA.forEach(function (a) { a.classList.toggle('cur', a.getAttribute('href') === '#' + e.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('[data-chap]').forEach(function (s) { io.observe(s); });
  }

  /* reading progress on the story page */
  var prog = $('#progress');
  if (prog) {
    var upd = function () { var h = document.documentElement; var p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight); prog.style.transform = 'scaleX(' + p.toFixed(4) + ')'; };
    addEventListener('scroll', upd, { passive: true }); upd();
  }

  if (RM || !hasG) return;   /* everything below is motion */

  /* ——— masthead: shrinks and lifts away as the bar arrives ——— */
  if (cover) {
    gsap.to('#masthead', { scale: .55, yPercent: -30, autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: cover, start: 'top top', end: '60% top', scrub: .6 } });
    gsap.to('#cover .bg img', { yPercent: 12, scale: 1.06, ease: 'none', scrollTrigger: { trigger: cover, start: 'top top', end: 'bottom top', scrub: true } });
    gsap.from('#masthead h1', { yPercent: 18, autoAlpha: 0, duration: 1.6, ease: 'expo.out', delay: .1 });
    gsap.from('#cover .body > *', { y: 24, autoAlpha: 0, duration: 1.3, ease: 'power3.out', stagger: .12, delay: .45 });
    gsap.from('#cover .stamp', { rotate: -40, autoAlpha: 0, duration: 1.4, ease: 'power3.out', delay: .9 });
  }

  /* ——— reveals ——— */
  ScrollTrigger.batch('.rv', {
    start: 'top 88%', once: true,
    onEnter: function (els) { gsap.to(els, { autoAlpha: 1, y: 0, duration: 1.2, ease: 'power3.out', stagger: .08, overwrite: true }); }
  });

  /* ——— gentle parallax on placeholder photographs ——— */
  $$('.px').forEach(function (im) {
    gsap.fromTo(im, { yPercent: -6, scale: 1.12 }, { yPercent: 6, scale: 1.12, ease: 'none', scrollTrigger: { trigger: im.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* ——— signature: the lot, drawn and built as you scroll ——— */
  var stage = $('#stage');
  if (stage) {
    var house = $('#house'), caps = $$('#caps .c'), stageN = $('#stage-n'), rail = $('#rail');
    var houseLines = $$('#house .ln');
    var g = function (id) { return document.getElementById(id); };

    // set the start state (markup holds the finished state for no-JS / reduced motion)
    gsap.set(house, { attr: { transform: 'matrix(1 0 0 1 0 0)' } });
    gsap.set(houseLines, { strokeDasharray: 1, strokeDashoffset: 1 });
    gsap.set('#house .f', { fillOpacity: 0 }); gsap.set('#house .hb', { opacity: 0 });
    var mob = matchMedia('(max-width: 899px)').matches;
    var CAM = mob ? { H: '330 120 540 560', L: '0 250 1200 520', G: '690 370 450 400' }
                  : { H: '158 110 885 560', L: '0 250 1200 520', G: '560 340 640 405' };
    gsap.set(plan, { attr: { viewBox: CAM.H } });
    gsap.set(['#lot', '#fdn', '#prep', '#slab', '#walls', '#steel', '#deck', '#hs-garage'], { autoAlpha: 0 });
    gsap.set('#hs-house', { autoAlpha: 0 });
    gsap.set('#wallclipr', { attr: { y: 616, height: 0 } });
    gsap.set($$('#fdn .ln, #slab .ln, #walls .ln, #steel .ln'), { strokeDasharray: 1, strokeDashoffset: 1 });
    gsap.set('#deck .olive', { autoAlpha: 0 });

    var tl = gsap.timeline({ defaults: { ease: 'none' }, onUpdate: placeHS });
    var step = function (i) {
      return function () {
        caps.forEach(function (c, j) { gsap.to(c, { autoAlpha: j === i ? 1 : 0, duration: .35, overwrite: true }); });
        if (stageN) stageN.textContent = 'Stage ' + (i + 1) + ' of ' + caps.length;
      };
    };
    // 0 · the house draws itself
    tl.to(houseLines, { strokeDashoffset: 0, duration: 1.2, stagger: { each: .012 } }, 0)
      .to('#house .f', { fillOpacity: 1, duration: .4 }, .9)
      .to('#house .hb', { opacity: .5, duration: .4 }, .9)
      .to('#hs-house', { autoAlpha: 1, duration: .25 }, 1.15)
      .to({}, { duration: .5 })
    // 1 · step back to see the lot
      .add('s1').to('#hs-house', { autoAlpha: 0, duration: .2 }, 's1')
      .to(house, { attr: { transform: 'matrix(.55 0 0 .55 -151.4 288)' }, duration: 1, ease: 'power2.inOut' }, 's1')
      .to(plan, { attr: { viewBox: CAM.L }, duration: 1, ease: 'power2.inOut' }, 's1')
      .to('#lot', { autoAlpha: 1, duration: .5 }, 's1+=.5')
      .to('#old', { autoAlpha: 1, duration: .5 }, 's1+=.7')
    // 2 · 156 days, then piece by piece
      .add('s2', '+=.3').to('#days', { autoAlpha: 1, duration: .3 }, 's2')
      .to('#days', { autoAlpha: 0, duration: .3 }, 's2+=.7')
      .to($$('#old .p'), { autoAlpha: 0, y: 26, rotation: function (i) { return (i % 2 ? 4 : -5); }, transformOrigin: '50% 50%', duration: .45, stagger: .07 }, 's2+=.75')
      .to('#old text', { autoAlpha: 0, duration: .2 }, 's2+=.8')
    // 3 · under the garage
      .add('s3', '+=.2').to('#under', { autoAlpha: 1, duration: .4 }, 's3')
    // 4 · foundation + slab
      .add('s4', '+=.4').to('#under', { autoAlpha: 0, duration: .3 }, 's4')
      .to(plan, { attr: { viewBox: CAM.G }, duration: .8, ease: 'power2.inOut' }, 's4')
      .to('#alleypour', { autoAlpha: 1, duration: .3 }, 's4')
      .to('#fdn', { autoAlpha: 1, duration: .01 }, 's4')
      .to('#fdn .ln', { strokeDashoffset: 0, duration: .5, stagger: .06 }, 's4+=.1')
      .to('#prep', { autoAlpha: 1, duration: .35 }, 's4+=.6')
      .to('#slab', { autoAlpha: 1, duration: .01 }, 's4+=.95')
      .to('#slab .ln', { strokeDashoffset: 0, duration: .4 }, 's4+=.95')
      .to('#alleypour', { autoAlpha: 0, duration: .3 }, 's4+=1.2')
    // 5 · masonry walls, course by course
      .add('s5', '+=.2').to('#walls', { autoAlpha: 1, duration: .01 }, 's5')
      .to('#walls .ln', { strokeDashoffset: 0, duration: .5, stagger: .1 }, 's5')
      .to('#wallclipr', { attr: { y: 470, height: 146 }, duration: 1.1, ease: 'steps(9)' }, 's5+=.15')
    // 6 · steel
      .add('s6', '+=.2').to('#steel', { autoAlpha: 1, duration: .01 }, 's6')
      .to('#steel .ln', { strokeDashoffset: 0, duration: .6, stagger: .15 }, 's6')
    // 7 · next: the deck (planned)
      .add('s7', '+=.2').to('#deck', { autoAlpha: 1, duration: .01 }, 's7')
      .to('#deck .olive', { autoAlpha: 1, duration: .6, stagger: .03 }, 's7')
      .to('#hs-garage', { autoAlpha: 1, duration: .3 }, 's7+=.5')
      .to({}, { duration: .6 });

    // caption changes at each label (both scroll directions)
    ['s1', 's2', 's3', 's4', 's5', 's6', 's7'].forEach(function (l, i) {
      tl.call(step(i + 1), null, l); tl.call(step(i), null, tl.labels[l] - .001);
    });

    ScrollTrigger.matchMedia({
      all: function () {
        ScrollTrigger.create({
          trigger: stage, start: 'top top', end: function () { return '+=' + Math.round(innerHeight * 4.2); },
          pin: true, scrub: .7, animation: tl, anticipatePin: 1,
          onUpdate: function (s) { if (rail) rail.style.transform = 'scaleX(' + s.progress.toFixed(4) + ')'; if (s.getVelocity() !== 0) closePop(); }
        });
      }
    });
  }
})();
