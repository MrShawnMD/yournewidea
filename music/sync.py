#!/usr/bin/env python3
"""Pull the live catalog from the music backend, then rebuild the pages. Run by .github/workflows/music-sync.yml."""
import json, os, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__))
path = os.path.join(HERE, 'catalog.json')
cat = json.load(open(path))
api = cat.get('api')
if not api:
    raise SystemExit('backend not configured yet; nothing to sync')
live = json.load(urllib.request.urlopen(api + '/api/catalog', timeout=30))
for k in ('artist', 'aiTool', 'songs', 'bundles', 'tips'):
    if k in live:
        cat[k] = live[k]
json.dump(cat, open(path, 'w'), indent=2)
print('synced', len(cat['songs']), 'songs')
