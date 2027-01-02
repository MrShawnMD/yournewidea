/* Music & AI Creations — player, cart, checkout, in-section navigation.
   Nothing plays until the visitor presses play. Only preview clips are ever public. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const money = n => '$' + (Math.round(n * 100) / 100).toFixed(2);
const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};

let CAT = null;          // catalog
let API = '';            // backend base URL
const bySlug = s => CAT && CAT.songs.find(x => x.slug === s);

/* ---------- analytics (lightweight, no cookies) ---------- */
function track(ev, slug, extra) {
  if (!API) return;
  const body = JSON.stringify(Object.assign({ ev, slug: slug || '', ref: document.referrer || '', path: location.pathname,
    utm: new URLSearchParams(location.search).get('utm_source') || '' }, extra || {}));
  try { navigator.sendBeacon(API + '/api/event', new Blob([body], { type: 'text/plain' })); } catch {}
}

/* ---------- audio ---------- */
const audio = new Audio();
audio.preload = 'none';
let current = null;      // slug playing
let sentComplete = {};
audio.volume = store.get('yni-vol', 0.9);

function setPressed() {
  $$('[data-play]').forEach(b => {
    const on = b.dataset.play === current && !audio.paused;
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.setAttribute('aria-label', (on ? 'Pause preview of ' : 'Play preview of ') + (bySlug(b.dataset.play)?.title || 'song'));
  });
  const mp = $('#miniPlay');
  if (mp) { mp.setAttribute('aria-pressed', audio.paused ? 'false' : 'true'); mp.setAttribute('aria-label', audio.paused ? 'Play' : 'Pause'); }
}
function play(slug) {
  const s = bySlug(slug); if (!s) return;
  if (current === slug) { audio.paused ? audio.play() : audio.pause(); return; }
  current = slug;
  audio.src = s.preview;
  audio.currentTime = 0;
  audio.play().catch(() => {});
  track('preview_start', slug);
  const m = $('#mini');
  m.classList.add('show');
  $('#miniArt').src = s.art; $('#miniArt').alt = s.title + ' artwork';
  $('#miniTitle').textContent = s.title;
  $('#miniLink').href = '/music/' + s.slug + '/';
  $('#miniSub').textContent = 'Preview';
}
audio.addEventListener('play', setPressed);
audio.addEventListener('pause', setPressed);
audio.addEventListener('ended', () => { setPressed(); });
audio.addEventListener('timeupdate', () => {
  const d = audio.duration || 0, t = audio.currentTime || 0;
  const r = $('#miniSeek'); if (r && d) { r.max = d; r.value = t; }
  const a = $('#miniCur'), b = $('#miniDur'); if (a) a.textContent = fmt(t); if (b) b.textContent = fmt(d);
  paintWave(d ? t / d : 0);
  if (current && d && t / d > 0.9 && !sentComplete[current]) { sentComplete[current] = 1; track('preview_complete', current); }
});
function seekTo(frac) { if (audio.duration) audio.currentTime = Math.max(0, Math.min(1, frac)) * audio.duration; }

/* waveform on the song page doubles as the seek bar */
function paintWave(frac) {
  const w = $('.wave .bars'); if (!w) return;
  if (w.dataset.slug !== current) frac = 0;
  const clip = w.querySelector('.on');
  if (clip) clip.style.clipPath = `inset(0 ${100 - frac * 100}% 0 0)`;
  const c = $('.wave .cur'); if (c) c.textContent = fmt(w.dataset.slug === current ? audio.currentTime : 0);
}
function bindWave() {
  const w = $('.wave .bars'); if (!w) return;
  const at = e => { const r = w.getBoundingClientRect(); return (e.clientX - r.left) / r.width; };
  let drag = false;
  w.addEventListener('pointerdown', e => {
    if (current !== w.dataset.slug) play(w.dataset.slug);
    drag = true; w.setPointerCapture(e.pointerId);
    const f = at(e); const go = () => seekTo(f); audio.duration ? go() : audio.addEventListener('loadedmetadata', go, { once: true });
  });
  w.addEventListener('pointermove', e => { if (drag) seekTo(at(e)); });
  w.addEventListener('pointerup', () => drag = false);
  w.addEventListener('keydown', e => {
    if (current !== w.dataset.slug) return;
    if (e.key === 'ArrowRight') { audio.currentTime += 5; e.preventDefault(); }
    if (e.key === 'ArrowLeft') { audio.currentTime -= 5; e.preventDefault(); }
  });
  paintWave(audio.duration ? audio.currentTime / audio.duration : 0);
}

/* ---------- cart ---------- */
let cart = store.get('yni-cart', []).filter(Boolean);
let tip = 0;
function saveCart() { store.set('yni-cart', cart); renderCart(); }
function add(slug) { if (!cart.includes(slug)) cart.push(slug); saveCart(); openCart(); track('add_to_cart', slug); }
function remove(slug) { cart = cart.filter(x => x !== slug); saveCart(); }
function priceOf(items) {
  const songs = items.map(bySlug).filter(Boolean);
  const full = songs.reduce((a, s) => a + s.price, 0);
  // best available collection price for the number of songs in the cart
  let best = full, used = null;
  (CAT.bundles || []).forEach(b => {
    if (songs.length >= b.size) {
      const rest = songs.slice().sort((a, c) => a.price - c.price).slice(0, songs.length - b.size).reduce((a, s) => a + s.price, 0);
      if (b.price + rest < best) { best = b.price + rest; used = b; }
    }
  });
  return { full, best, used };
}
function renderCart() {
  const n = $('#cartN'); if (n) { n.textContent = cart.length; n.hidden = !cart.length; }
  const box = $('#cartItems'); if (!box || !CAT) return;
  cart = cart.filter(bySlug);
  if (!cart.length) { box.innerHTML = '<p class="empty">Your cart is empty.</p>'; $('#cartFoot').hidden = true; return; }
  $('#cartFoot').hidden = false;
  box.innerHTML = cart.map(s => { const x = bySlug(s); return `<div class="citem"><img src="${x.art}" alt=""><div><b>${x.title}</b><span class="small">MP3 download</span></div><div style="text-align:right">${money(x.price)}<br><button type="button" data-remove="${x.slug}">Remove</button></div></div>`; }).join('');
  const p = priceOf(cart);
  $('#cartTotal').textContent = money(p.best + tip);
  $('#cartSave').textContent = p.used ? `${p.used.title} price applied. You save ${money(p.full - p.best)}.` : '';
  const next = (CAT.bundles || []).filter(b => b.size > cart.length && CAT.songs.filter(s => s.published).length >= b.size).sort((a, b) => a.size - b.size)[0];
  $('#cartHint').textContent = next ? `Add ${next.size - cart.length} more for the ${next.title.toLowerCase()} price, ${money(next.price)} total.` : '';
}
function openCart() { $('#drawer').classList.add('open'); $('#drawer .x').focus(); document.body.style.overflow = 'hidden'; }
function closeCart() { $('#drawer').classList.remove('open'); document.body.style.overflow = ''; }

async function checkout(items, btn) {
  const msg = $('#cartMsg'); if (msg) msg.textContent = '';
  if (!API) { if (msg) msg.textContent = 'Checkout is not switched on yet. Check back soon.'; openCart(); return; }
  btn && (btn.disabled = true);
  track('buy_click', items.join(','));
  try {
    const r = await fetch(API + '/api/checkout', { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ items, tip, ref: store.get('yni-ref', '') }) });
    const j = await r.json();
    if (j.url) { location.href = j.url; return; }
    throw new Error(j.error || 'Checkout failed');
  } catch (e) {
    if (msg) { msg.textContent = 'Checkout could not start. Please try again in a moment.'; openCart(); }
  } finally { btn && (btn.disabled = false); }
}

/* ---------- thanks page: show download buttons ---------- */
async function loadOrder() {
  const box = $('#dl'); if (!box) return;
  const sid = new URLSearchParams(location.search).get('session_id');
  if (!sid || !API) { box.innerHTML = '<p class="small">We could not find your order. Check your email for your download link.</p>'; return; }
  for (let i = 0; i < 6; i++) {
    try {
      const r = await fetch(API + '/api/order?session_id=' + encodeURIComponent(sid));
      const j = await r.json();
      if (j.paid) {
        cart = []; saveCart();
        box.innerHTML = j.items.map(it => `<div class="dlrow"><img src="${it.art}" alt=""><div><b>${it.title}</b><br><span class="small">MP3</span></div><a class="btn buy" href="${it.url}">Download</a></div>`).join('') +
          `<p class="small">We also emailed these links to ${j.email || 'you'}. Each link works ${j.limit} times and expires after ${j.days} days.</p>`;
        return;
      }
      if (j.error === 'not_paid') box.innerHTML = '<p class="small">Your payment did not go through, so no download is available. You have not been charged.</p>';
    } catch {}
    await new Promise(r => setTimeout(r, 1500));
  }
}

/* ---------- navigation inside /music/ keeps the player alive ---------- */
async function go(url, push) {
  try {
    const r = await fetch(url, { headers: { 'x-partial': '1' } });
    if (!r.ok) throw 0;
    const doc = new DOMParser().parseFromString(await r.text(), 'text/html');
    const nm = doc.querySelector('main'); if (!nm) throw 0;
    $('main').replaceWith(nm);
    document.title = doc.title;
    ['description', 'og:title', 'og:description', 'og:image', 'og:url'].forEach(k => {
      const sel = k.startsWith('og:') ? `meta[property="${k}"]` : `meta[name="${k}"]`;
      const a = $(sel), b = doc.querySelector(sel); if (a && b) a.content = b.content;
    });
    const c = $('link[rel=canonical]'), c2 = doc.querySelector('link[rel=canonical]'); if (c && c2) c.href = c2.href;
    document.documentElement.style.setProperty('--accent', doc.documentElement.style.getPropertyValue('--accent') || '');
    if (push) history.pushState({}, '', url);
    window.scrollTo(0, 0);
    page();
  } catch { location.href = url; }
}
document.addEventListener('click', e => {
  const a = e.target.closest('a'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target) return;
  const u = new URL(a.href, location.href);
  if (u.origin === location.origin && u.pathname.startsWith('/music/') && !u.pathname.startsWith('/music/media/') && !u.hash && u.pathname !== location.pathname) {
    e.preventDefault(); go(u.pathname + u.search, true);
  }
});
window.addEventListener('popstate', () => go(location.pathname + location.search, false));

/* ---------- delegated controls ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-play],[data-add],[data-buy],[data-remove],[data-tip],#cartOpen,#drawer .x,#drawer .scrim,#cartCheckout,#miniPlay,[data-share]');
  if (!t) return;
  if (t.dataset.play) play(t.dataset.play);
  else if (t.dataset.add) add(t.dataset.add);
  else if (t.dataset.buy) checkout([t.dataset.buy], t);
  else if (t.dataset.remove) remove(t.dataset.remove);
  else if (t.dataset.tip !== undefined) { tip = tip === +t.dataset.tip ? 0 : +t.dataset.tip; $$('[data-tip]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.tip === tip ? 'true' : 'false')); renderCart(); }
  else if (t.id === 'cartOpen') openCart();
  else if (t.id === 'cartCheckout') checkout(cart.slice(), t);
  else if (t.id === 'miniPlay') { if (current) audio.paused ? audio.play() : audio.pause(); }
  else if (t.dataset.share) share(t);
  else closeCart();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeCart(); });

async function share(btn) {
  const url = location.origin + location.pathname, title = document.title;
  if (navigator.share) { try { await navigator.share({ title, url }); track('share', btn.dataset.share); } catch {} return; }
  try { await navigator.clipboard.writeText(url); btn.textContent = 'Link copied'; track('share', btn.dataset.share); } catch {}
}

/* ---------- per-page setup ---------- */
function page() {
  const slug = $('main')?.dataset.song || '';
  track('page_view', slug);
  $$('[data-price-of]').forEach(el => { const x = bySlug(el.dataset.priceOf); if (x) el.textContent = money(x.price); });
  bindWave(); setPressed(); renderCart(); loadOrder();
}

async function init() {
  // remember where the visitor came from (TikTok etc.) for sales reports
  const src = new URLSearchParams(location.search).get('utm_source') || (document.referrer && new URL(document.referrer).hostname) || '';
  if (src && !src.includes(location.hostname)) store.set('yni-ref', src);
  try { CAT = await (await fetch('/music/catalog.json', { cache: 'no-cache' })).json(); } catch { CAT = { songs: [], bundles: [] }; }
  API = CAT.api || '';
  if (API) { // live prices from the backend, so admin price changes show right away
    try { const live = await (await fetch(API + '/api/catalog')).json(); if (live && live.songs) { CAT.songs = live.songs; CAT.bundles = live.bundles; } } catch {}
  }
  $('#miniSeek')?.addEventListener('input', e => audio.currentTime = +e.target.value);
  const vol = $('#miniVol'); if (vol) { vol.value = audio.volume; vol.addEventListener('input', () => { audio.volume = +vol.value; store.set('yni-vol', audio.volume); }); }
  page();
}
init();
})();
