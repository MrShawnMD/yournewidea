#!/usr/bin/env python3
"""Builds the Music & AI Creations pages on yournewidea.com from music/catalog.json.

    python3 music/build.py            # pages only
    python3 music/build.py --media    # also refresh waveform peaks, accent color and image sizes
                                      # (needs ffmpeg + Pillow; the admin page does this in the browser)

Writes /music/index.html, /music/<slug>/index.html, /music/thanks/index.html and /sitemap.xml.
"""
import json, os, sys, html, subprocess, struct, colorsys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MUSIC = os.path.join(ROOT, 'music')
SITE = 'https://yournewidea.com'
REVIEW = True   # while Shawn reviews: hidden from Google, no sitemap entry. Set False to launch.
E = html.escape


def mmss(s):
    s = int(s or 0)
    return f"{s // 60}:{s % 60:02d}"


def iso_dur(s):
    s = int(s or 0)
    return f"PT{s // 60}M{s % 60}S"


# ---------- media prep (optional) ----------
def media(song):
    d = os.path.join(MUSIC, 'media', song['slug'])
    prev = os.path.join(d, 'preview.mp3')
    art = os.path.join(d, 'art.jpg')
    if os.path.exists(prev):
        raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', prev, '-ac', '1', '-ar', '8000', '-f', 's16le', '-'],
                             capture_output=True).stdout
        n = len(raw) // 2
        vals = struct.unpack(f'<{n}h', raw[:n * 2]) if n else []
        bars = 90
        step = max(1, len(vals) // bars)
        peaks = []
        for i in range(bars):
            chunk = vals[i * step:(i + 1) * step]
            peaks.append(max((abs(v) for v in chunk), default=0))
        top = max(peaks) or 1
        song['peaks'] = [round(max(.08, p / top), 2) for p in peaks]
    if os.path.exists(art):
        from PIL import Image
        im = Image.open(art).convert('RGB')
        small = im.resize((64, 64))
        best, score = (201, 138, 75), -1
        px = small.tobytes()
        for r, g, b in zip(px[0::3], px[1::3], px[2::3]):
            h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
            sc = s * (1 - abs(l - .5) * 2)
            if sc > score:
                best, score = (r, g, b), sc
        h, l, s = colorsys.rgb_to_hls(*(c / 255 for c in best))
        r, g, b = colorsys.hls_to_rgb(h, min(max(l, .5), .62), min(max(s, .45), .8))
        song['accent'] = '#%02X%02X%02X' % (int(r * 255), int(g * 255), int(b * 255))
        for name, size in (('art-600.jpg', 600), ('art-160.jpg', 160)):
            im.resize((size, size), Image.LANCZOS).save(os.path.join(d, name), quality=86, optimize=True)
        og = Image.new('RGB', (1200, 630), (10, 11, 16))
        sq = im.resize((630, 630), Image.LANCZOS)
        blur = im.resize((1200, 1200)).crop((0, 285, 1200, 915))
        from PIL import ImageFilter, ImageEnhance
        blur = ImageEnhance.Brightness(blur.filter(ImageFilter.GaussianBlur(40))).enhance(.45)
        og.paste(blur, (0, 0))
        og.paste(sq, (285, 0))
        og.save(os.path.join(d, 'og.jpg'), quality=86)


def full(u):
    return u if u.startswith('http') else SITE + u


def img(song, size):
    """Prefer a resized copy when one exists."""
    base = song['art']
    if base.startswith('http'):  # uploaded through admin: sized copies sit next to it
        return base.replace('/art.jpg', f'/art-{size}.jpg')
    if base.endswith('/art.jpg'):
        cand = base.replace('/art.jpg', f'/art-{size}.jpg')
        if os.path.exists(os.path.join(ROOT, cand.lstrip('/'))):
            return cand
    return base


def og_img(song):
    if song['art'].startswith('http'):
        return song['art'].replace('/art.jpg', '/og.jpg')
    cand = song['art'].replace('/art.jpg', '/og.jpg')
    return cand if os.path.exists(os.path.join(ROOT, cand.lstrip('/'))) else song['art']


# ---------- shared page parts ----------
ICON_PLAY = '<svg class="go" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg><svg class="pause" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>'
LOGO = '<svg viewBox="0 0 28 28" aria-hidden="true"><defs><radialGradient id="lg" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#C9C8FF"/><stop offset=".55" stop-color="#6E6BFF"/><stop offset="1" stop-color="#3B38C9"/></radialGradient></defs><circle cx="14" cy="14" r="12" fill="url(#lg)"/><path d="M10.5 15.5L14 11l3.5 4.5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'


def shell(title, desc, canon, image, body, accent, jsonld=None, song_slug='', robots=''):
    ld = f'<script type="application/ld+json">{json.dumps(jsonld, ensure_ascii=False)}</script>' if jsonld else ''
    robots = robots or ('noindex' if REVIEW else '')
    rob = f'<meta name="robots" content="{robots}">' if robots else ''
    return f'''<!doctype html>
<html lang="en" style="--accent:{accent}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
{rob}
<link rel="canonical" href="{canon}">
<meta property="og:type" content="{'music.song' if song_slug else 'website'}">
<meta property="og:site_name" content="Your New Idea">
<meta property="og:title" content="{E(title)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:url" content="{canon}">
<meta property="og:image" content="{full(image)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0A0B10">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@500;600;700&family=Fraunces:opsz,wght@9..144,400;9..144,500&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/music/assets/music.css">
{ld}
</head>
<body>
<a class="sr" href="#main">Skip to content</a>
<header><div class="wrap hbar">
  <a class="logo" href="/">{LOGO}Your New Idea</a>
  <nav class="hnav" aria-label="Main">
    <a class="hide-sm" href="/">Websites</a>
    <a href="/music/" aria-current="page"><span class="long">Music &amp; AI Creations</span><span class="short">Music</span></a>
    <button class="cartbtn" id="cartOpen" type="button" aria-label="Open cart"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 7h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>Cart <span class="n" id="cartN" hidden>0</span></button>
  </nav>
</div></header>
{body}
<footer><div class="wrap">
  <span>© 2027 Your New Idea, Sarasota, Florida</span>
  <span><a href="/music/">Music</a> &nbsp; <a href="/privacy/">Privacy</a> &nbsp; <a href="mailto:shawn@globalwheelsource.com">Contact</a></span>
</div></footer>

<div class="mini" id="mini" role="region" aria-label="Now playing">
  <div class="in">
    <button class="play" id="miniPlay" type="button" aria-pressed="false" aria-label="Play">{ICON_PLAY}</button>
    <a class="now" id="miniLink" href="/music/"><img id="miniArt" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt=""><span><b id="miniTitle"></b><small id="miniSub">Preview</small></span></a>
    <div class="seek"><span id="miniCur">0:00</span><input id="miniSeek" type="range" min="0" max="1" step="0.1" value="0" aria-label="Seek within preview"><span id="miniDur">0:00</span></div>
    <label class="vol"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/></svg><span class="sr">Volume</span><input id="miniVol" type="range" min="0" max="1" step="0.05" value="0.9"></label>
  </div>
</div>

<div class="drawer" id="drawer" role="dialog" aria-modal="true" aria-labelledby="cartH">
  <div class="scrim"></div>
  <div class="panel">
    <div class="top"><h2 id="cartH">Your cart</h2><button class="x" type="button" aria-label="Close cart"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="items" id="cartItems"></div>
    <div class="foot" id="cartFoot" hidden>
      <p class="small">Want to add a little extra to support the music? Totally optional.</p>
      <div class="tips">{''.join(f'<button type="button" data-tip="{t}" aria-pressed="false">+${t}</button>' for t in CAT.get("tips", []))}</div>
      <div class="tot"><span>Total</span><span id="cartTotal">$0.00</span></div>
      <p class="saving" id="cartSave"></p>
      <p class="small" id="cartHint"></p>
      <button class="btn buy" id="cartCheckout" type="button">Checkout</button>
      <p class="small" style="margin-top:10px">No account needed. Pay with card, Apple Pay or Google Pay. Your download starts right after payment.</p>
      <p class="msg" id="cartMsg" role="status"></p>
    </div>
  </div>
</div>
<script src="/music/assets/music.js" defer></script>
</body>
</html>
'''


def wave_svg(song):
    peaks = song.get('peaks') or [0.35 + 0.3 * ((i * 37) % 11) / 10 for i in range(90)]
    n = len(peaks)
    w = 4
    gap = 2
    total = n * (w + gap)
    rects = ''.join(f'<rect x="{i * (w + gap)}" y="{(1 - p) * 32:.1f}" width="{w}" height="{max(2, p * 64):.1f}" rx="2"/>' for i, p in enumerate(peaks))
    svg = f'<svg viewBox="0 0 {total} 64" preserveAspectRatio="none" aria-hidden="true">{rects}</svg>'
    return f'{svg}<div class="on" style="position:absolute;inset:0;clip-path:inset(0 100% 0 0)">{svg}</div>'


def track_row(s):
    return f'''<li class="track">
  <button class="play ghost" type="button" data-play="{s['slug']}" aria-pressed="false" aria-label="Play preview of {E(s['title'])}">{ICON_PLAY}</button>
  <a class="thumb" href="/music/{s['slug']}/" tabindex="-1" aria-hidden="true"><img src="{img(s, 160)}" alt="" width="64" height="64" loading="lazy"></a>
  <div><a class="t" href="/music/{s['slug']}/">{E(s['title'])}</a>
    <div class="meta"><span>{E(s['genre'])}</span><span>{mmss(s['duration'])}</span></div>
    <p class="desc">{E(s['short'])}</p></div>
  <span class="price" data-price-of="{s['slug']}">${s['price']:.2f}</span>
  <button class="btn buy" type="button" data-buy="{s['slug']}">Buy &amp; Download</button>
</li>'''


AI_NOTE = ('Songs here are written by Shawn Durrant and produced with AI-assisted music tools ({tool}). '
           'Each one is sold under that tool\'s commercial-use license for songs made on a paid plan.')


def build_index(songs):
    pub = [s for s in songs if s.get('published')]
    pub.sort(key=lambda s: s.get('released', ''), reverse=True)
    feat = pub[0] if pub else None
    fhtml = ''
    if feat:
        fhtml = f'''<section class="feature" style="--accent:{feat['accent']}" aria-labelledby="f-{feat['slug']}">
    <a class="art" href="/music/{feat['slug']}/"><img src="{img(feat, 600)}" alt="{E(feat['title'])} album artwork" width="600" height="600"></a>
    <div>
      <p class="new">Latest release</p>
      <h2 id="f-{feat['slug']}"><a href="/music/{feat['slug']}/">{E(feat['title'])}</a></h2>
      <p class="short">{E(feat['short'])}</p>
      <div class="acts">
        <button class="play big" type="button" data-play="{feat['slug']}" aria-pressed="false" aria-label="Play preview of {E(feat['title'])}">{ICON_PLAY}</button>
        <button class="btn buy" type="button" data-buy="{feat['slug']}">Buy &amp; Download — <span data-price-of="{feat['slug']}">${feat['price']:.2f}</span></button>
      </div>
    </div>
  </section>'''
    rows = ''.join(track_row(s) for s in pub) or '<li class="empty">New songs are on the way.</li>'
    bundles = [b for b in CAT.get('bundles', []) if len(pub) >= b['size']]
    bhtml = ''
    if bundles:
        txt = ' or '.join(f"any {b['size']} songs for ${b['price']:.2f}" for b in bundles)
        bhtml = f'<div class="bundle"><div><strong>Build your own collection</strong><br><span>Pick {txt}. The discount applies in your cart automatically.</span></div></div>'
    body = f'''<main id="main" data-song="">
<div class="wrap">
  <section class="intro">
    <h1>Music &amp; AI Creations</h1>
    <p>Original songs about the people and moments that matter, written by Shawn Durrant. Listen to any preview free, then buy the full song for instant download.</p>
    <p class="ai">{E(AI_NOTE.format(tool=CAT.get('aiTool', 'AI')))}</p>
  </section>
  {fhtml}
  <section class="list" aria-labelledby="all">
    <h2 id="all">All songs</h2>
    <ul class="tracks">{rows}</ul>
    {bhtml}
  </section>
</div>
</main>'''
    ld = {"@context": "https://schema.org", "@type": "MusicPlaylist", "name": "Music & AI Creations",
          "url": f"{SITE}/music/", "numTracks": len(pub),
          "track": [{"@type": "MusicRecording", "name": s['title'], "url": f"{SITE}/music/{s['slug']}/"} for s in pub]}
    return shell('Music & AI Creations — Original Songs by Shawn Durrant | Your New Idea',
                 'Original songs written by Shawn Durrant with AI-assisted production. Listen free, then buy and download instantly.',
                 f'{SITE}/music/', og_img(feat) if feat else '/img/buildpro.jpg', body, feat['accent'] if feat else '#6E6BFF', ld)


def build_song(s, songs):
    pub = [x for x in songs if x.get('published') and x['slug'] != s['slug']]
    related = ''.join(track_row(x) for x in pub[:4])
    rel = f'<section class="more" aria-labelledby="more"><h2 id="more">More songs</h2><ul class="tracks">{related}</ul></section>' if related else ''
    story = ''.join(f'<p>{E(p)}</p>' for p in s.get('story', []))
    url = f"{SITE}/music/{s['slug']}/"
    share_txt = f"{s['title']} by {s['songwriter']}"
    body = f'''<main id="main" data-song="{s['slug']}">
<article class="song">
 <div class="wrap">
  <div class="grid">
    <div class="art"><img src="{img(s, 600)}" alt="{E(s['title'])} album artwork" width="600" height="600" fetchpriority="high"></div>
    <div>
      <p class="kind"><a href="/music/" style="color:var(--text2)">Music &amp; AI Creations</a></p>
      <h1>{E(s['title'])}</h1>
      <p class="by">Written by <strong>{E(s['songwriter'])}</strong></p>
      <div class="meta"><span>{E(s['genre'])}</span><span>{mmss(s['duration'])}</span><span>MP3</span></div>
      <div class="wave">
        <button class="play big" type="button" data-play="{s['slug']}" aria-pressed="false" aria-label="Play preview of {E(s['title'])}">{ICON_PLAY}</button>
        <div class="wcol">
          <div class="bars" data-slug="{s['slug']}" role="slider" tabindex="0" aria-label="Preview position" aria-valuemin="0" aria-valuemax="100">{wave_svg(s)}</div>
          <div class="time"><span class="cur">0:00</span><span>Free {int(s.get('previewLength', 50))}-second preview</span></div>
        </div>
      </div>
      <div class="buyrow">
        <button class="btn buy" type="button" data-buy="{s['slug']}">Buy &amp; Download — <span data-price-of="{s['slug']}">${s['price']:.2f}</span></button>
        <button class="btn quiet" type="button" data-add="{s['slug']}">Add to cart</button>
        <p class="note">Full song, {mmss(s['duration'])}. No account needed. Apple Pay and Google Pay accepted.</p>
      </div>
    </div>
  </div>

  <section class="story" aria-labelledby="story">
    <h2 id="story">The story</h2>
    {story}
    <dl class="credits">
      <dt>Songwriter</dt><dd>{E(s['songwriter'])}</dd>
      <dt>Production</dt><dd>AI-assisted music production ({E(CAT.get('aiTool', 'AI'))})</dd>
      <dt>Format</dt><dd>MP3 download</dd>
    </dl>
    <div class="share">
      <button type="button" data-share="{s['slug']}">Share this song</button>
      <a href="https://www.facebook.com/sharer/sharer.php?u={url}" target="_blank" rel="noopener">Facebook</a>
      <a href="https://twitter.com/intent/tweet?url={url}&amp;text={E(share_txt)}" target="_blank" rel="noopener">X</a>
    </div>
  </section>
  {rel}
 </div>
</article>
</main>'''
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "MusicRecording", "name": s['title'], "url": url, "duration": iso_dur(s['duration']),
         "genre": s['genre'], "image": full(s['art']), "datePublished": s.get('released', ''),
         "byArtist": {"@type": "Person", "name": s['songwriter']},
         "recordingOf": {"@type": "MusicComposition", "name": s['title'], "composer": {"@type": "Person", "name": s['songwriter']}},
         "audio": {"@type": "AudioObject", "contentUrl": full(s['preview']), "encodingFormat": "audio/mpeg", "description": "Preview clip"}},
        {"@type": "Product", "name": f"{s['title']} (MP3 download)", "image": full(s['art']), "description": s['short'],
         "brand": {"@type": "Brand", "name": "Your New Idea"},
         "offers": {"@type": "Offer", "price": f"{s['price']:.2f}", "priceCurrency": "USD", "availability": "https://schema.org/InStock", "url": url}}]}
    title = s.get('seoTitle') or f"{s['title']} — Original AI-Assisted Song | Your New Idea"
    desc = s.get('seoDescription') or (s['story'][0] if s.get('story') else s['short'])
    if len(desc) > 158:
        desc = desc[:155].rsplit(' ', 1)[0] + '…'
    return shell(title, desc, url, og_img(s), body, s['accent'], ld, s['slug'])


def build_thanks():
    body = '''<main id="main" data-song="">
<div class="wrap thanks">
  <h1>Thank you. Your music is ready.</h1>
  <p>Your download buttons are below. We also sent them to your email, so you can come back to them later.</p>
  <div class="dl" id="dl"><p class="small">Confirming your payment…</p></div>
  <p style="margin-top:32px"><a href="/music/">Back to all songs</a></p>
</div>
</main>'''
    return shell('Thank you — Your download | Your New Idea', 'Download your music.', f'{SITE}/music/thanks/',
                 '/img/buildpro.jpg', body, '#6E6BFF', robots='noindex')


def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w') as f:
        f.write(text)


def sitemap(songs):
    urls = [f'{SITE}/', f'{SITE}/music/'] + [f"{SITE}/music/{s['slug']}/" for s in songs if s.get('published')]
    body = ''.join(f'<url><loc>{u}</loc></url>' for u in urls)
    write(os.path.join(ROOT, 'sitemap.xml'),
          f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{body}</urlset>\n')


if __name__ == '__main__':
    with open(os.path.join(MUSIC, 'catalog.json')) as f:
        CAT = json.load(f)
    songs = CAT['songs']
    if '--media' in sys.argv:
        for s in songs:
            media(s)
        with open(os.path.join(MUSIC, 'catalog.json'), 'w') as f:
            json.dump(CAT, f, indent=2)
    write(os.path.join(MUSIC, 'index.html'), build_index(songs))
    for s in songs:
        p = os.path.join(MUSIC, s['slug'], 'index.html')
        if s.get('published'):
            write(p, build_song(s, songs))
        elif os.path.exists(p):
            os.remove(p)
    write(os.path.join(MUSIC, 'thanks', 'index.html'), build_thanks())
    if not REVIEW:
        sitemap(songs)
    print('built', len([s for s in songs if s.get('published')]), 'song pages')
