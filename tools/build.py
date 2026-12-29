#!/usr/bin/env python3
"""Copy src/ to app/, draw the icons, write the manifest and service worker, zip it."""
import hashlib, json, shutil, zipfile
from pathlib import Path
from PIL import Image, ImageDraw
R = Path(__file__).resolve().parent.parent
SRC, APP = R / 'src', R / 'app'
shutil.rmtree(APP, ignore_errors=True)
shutil.copytree(SRC, APP)

def icon(size, mask=False):
    S = 1024
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, S - 1, S - 1], 0 if mask else 220, fill=(22, 104, 214, 255))
    k = .78 if mask else .98
    def p(x, y): return (512 + (x - 512) * k, 512 + (y - 512) * k)
    w = (255, 255, 255, 255)
    d.polygon([p(120, 470), p(512, 140), p(904, 470), p(840, 540), p(512, 270), p(184, 540)], fill=w)
    d.rounded_rectangle([*p(230, 440), *p(794, 870)], 60 * k, fill=w)
    d.polygon([p(565, 400), p(385, 660), p(500, 660), p(440, 850), p(655, 565), p(535, 565), p(615, 400)], fill=(255, 190, 20, 255))
    return im.resize((size, size), Image.LANCZOS)

icon(192).save(APP / 'icon-192.png')
icon(512).save(APP / 'icon-512.png')
icon(512, True).save(APP / 'icon-mask-512.png')
icon(180, True).convert('RGB').save(APP / 'apple-touch-icon.png')
(APP / 'manifest.webmanifest').write_text(json.dumps({
    "id": "./", "name": "家电 360 · Home Electrics 360", "short_name": "家电360", "start_url": "./", "scope": "./",
    "display": "standalone", "background_color": "#f4f7fb", "theme_color": "#1668d6",
    "icons": [{"src": "icon-192.png", "sizes": "192x192", "type": "image/png"},
              {"src": "icon-512.png", "sizes": "512x512", "type": "image/png"},
              {"src": "icon-mask-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]}, ensure_ascii=False))
(APP / '.nojekyll').write_text('')
files = sorted(str(p.relative_to(APP)) for p in APP.rglob('*') if p.is_file() and p.name != '.nojekyll')
v = hashlib.sha1(b''.join((APP / f).read_bytes() for f in files)).hexdigest()[:8]
(APP / 'sw.js').write_text("""const C='he360-%s',F=%s;
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('he360-')&&n!==C).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c));}return r;}).catch(()=>caches.match(e.request,{ignoreSearch:true})));});
""" % (v, json.dumps(['./'] + files)))
with zipfile.ZipFile(R / 'home-electrics-360-app.zip', 'w', zipfile.ZIP_DEFLATED) as z:
    for p in sorted(APP.rglob('*')):
        if p.is_file():
            z.write(p, str(p.relative_to(APP)))
print('built', v, len(files) + 1, 'files', sum((APP / f).stat().st_size for f in files) // 1024, 'KB')
