"""Chuẩn bị chất liệu CC0 cho game. python3 -I tools/assets.py <thư mục tải thô> (Poly Haven 1k + ambientCG 1K-JPG đã giải nén)"""
import sys, numpy as np
from PIL import Image, ImageFilter
Image.MAX_IMAGE_PIXELS = None; R = sys.argv[1]; O = 'public/tex/'
ph = lambda k, m='Diffuse': Image.open(f'{R}/raw/{k}_{m}.jpg').convert('RGB'); ac = lambda k, m='Color': Image.open(f'{R}/acg/{k}/{k}_1K-JPG_{m}.jpg').convert('RGB')
def tone(im, mean, contrast=1.0, sat=1.0, flat=0):
    a = np.asarray(im, float)
    if flat:  # bỏ mảng sáng tối lớn để khi lặp không lộ ô
        big = np.asarray(im.resize((8, 8), Image.BOX).resize(im.size, Image.BICUBIC), float); w = np.asarray(im.filter(ImageFilter.GaussianBlur(60)), float); a = a - flat * (w - w.mean((0, 1)))
    m = a.mean((0, 1)); g = a.mean(2, keepdims=True); a = g + (a - g) * sat; m = a.mean((0, 1)); return Image.fromarray(np.clip((a - m) * contrast * (np.mean(mean) / m.mean()) ** .8 + np.array(mean), 0, 255).astype('uint8'))
def put(im, n, q=86, s=1024): im.resize((s, s), Image.LANCZOS).save(O + n + '.jpg', quality=q)
put(tone(ac('Road012A'), (101, 100, 97), 1.1, .35, .8), 'road'); put(ac('Road012A', 'NormalGL'), 'road_n', 88)
put(tone(ph('granite_tile'), (150, 147, 140), 1.0, .6, .6), 'walk'); put(ph('granite_tile', 'nor_gl'), 'walk_n', 88)
g1, g4 = ac('Grass001'), ac('Grass004'); put(tone(Image.blend(g1, g4, .5), (92, 108, 54), 1.25, .9, .7), 'grass'); put(ac('Grass001', 'NormalGL'), 'grass_n', 82, 512)
r = np.asarray(tone(g4, (134, 150, 66), 1.0, .9, .7), float); y = np.arange(1024); row = .80 + .2 * np.cos(y / 1024 * 2 * np.pi * 32); put(Image.fromarray((r * row[:, None, None] * 1.1).clip(0, 255).astype('uint8')), 'rice')
w = np.asarray(tone(ph('painted_plaster_wall'), (232, 230, 224), 1.3, .5), float); s = np.asarray(tone(ph('grey_plaster_02'), (255, 253, 248), .5, .6), float) / 255; put(Image.fromarray((w * (.55 + .45 * s)).clip(0, 255).astype('uint8')), 'wall'); put(ph('painted_plaster_wall', 'nor_gl'), 'wall_n', 84, 512)
put(tone(ph('clay_roof_tiles_03'), (168, 88, 62), 1, .85), 'roof'); put(ph('clay_roof_tiles_03', 'nor_gl'), 'roof_n', 86)
put(tone(ph('japanese_camphor_bark'), (200, 196, 190), 1.35, .4), 'bark', 84, 512); put(ph('japanese_camphor_bark', 'nor_gl'), 'bark_n', 86, 512); put(ph('fabric_leather_02', 'nor_gl'), 'leather_n', 88, 512)
put(tone(ph('painted_metal_shutter'), (190, 192, 192), 1.1, .3), 'shutter', 84, 512)
for k in ['001', '005', '006', '018A', '020A']: put(ac('Facade' + k), 'fc_' + k.lower(), 86)
for k in ['001', '006', '018A', '020A']:
    try: put(ac('Facade' + k, 'Roughness'), 'fr_' + k.lower(), 80, 512)
    except Exception as e: print(e)
for n, k in dict(morning='kloppenheim_06', noon='kloofendal_48d_partly_cloudy', sunset='belfast_sunset', overcast='kloofendal_overcast', rain='overcast_soil', fog='kloofendal_misty_morning').items():
    im = Image.open(f'{R}/raw/sky_{k}.jpg').convert('RGB').resize((4096, 2048), Image.LANCZOS); a = np.asarray(im.filter(ImageFilter.GaussianBlur(12)), float); l = a[:1024].sum(2); j, i = np.unravel_index(l.argmax(), l.shape); hor = a[980:1010].mean((0, 1)); mid = a[640:800].mean((0, 1)); top = a[:260].mean((0, 1)); hx = lambda c: '#%02x%02x%02x' % tuple(int(v) for v in c)
    im.crop((0, 0, 4096, 1040)).save(O + 'sky_' + n + '.jpg', quality=86); print(n, 'sunU=%.3f el=%.1f' % (i / 4096, 90 - j / 2048 * 180), 'hor', hx(hor), 'mid', hx(mid), 'top', hx(top))
# ---- cây: ảnh cụm lá nền trong suốt (kéo màu ra mép để không viền đen) ----
import json, os
def dilate(im, n=24):
    a = np.asarray(im.convert('RGBA'), float); rgb, al = a[..., :3].copy(), a[..., 3]; m = al > 200; out = np.where(m[..., None], rgb, 0); w = m.astype(float)
    for r in (2, 5, 12, 40, 160):
        f = lambda x: np.asarray(Image.fromarray(x.astype('float32')).filter(ImageFilter.BoxBlur(r)), float) if False else None
        W = np.asarray(Image.fromarray((w * 255).astype('uint8')).filter(ImageFilter.BoxBlur(r)), float) / 255; B = np.asarray(Image.fromarray(out.clip(0, 255).astype('uint8')).filter(ImageFilter.BoxBlur(r)), float); ok = (W > .02) & (w < .5); out[ok] = B[ok] / W[ok][:, None]; w[ok] = 1
    return out.clip(0, 255), al
def leaf(src, name, gain, sat=1.0, red=False, size=1024):
    rgb, al = dilate(src); g = rgb.mean(2, keepdims=True); rgb = (g + (rgb - g) * sat) * np.array(gain)
    if red:
        l = g / max(1, g[al > 200].mean()); f = np.array([206, 62, 34]) * (.45 + .6 * l); H = rgb.shape[0] // 2; k = np.zeros(rgb.shape[:2]); k[:H] = .92; k[H:, :H] = .75; k[H:, H:] = .15; rgb = rgb * (1 - k[..., None]) + f * k[..., None]
    Image.fromarray(np.dstack([rgb.clip(0, 255), al]).astype('uint8')).resize((size, size), Image.LANCZOS).save(O + name + '.webp', quality=88, alpha_quality=92, exact=True)
def grid(fs, bottom=False):
    im = Image.new('RGBA', (1024, 1024)); [im.paste(Image.open(f).resize((512, 512), Image.LANCZOS), (i % 2 * 512, i // 2 * 512)) for i, f in enumerate(fs)]; return im
T = f'{R}/tr/'; leaf(Image.open(T + 'jacaranda_tree.png'), 'leaf_jac', (1.35, 1.5, 1.1), 1.25); leaf(Image.open(T + 'jacaranda_tree.png'), 'leaf_red', (1.3, 1.45, 1.1), 1.2, True); leaf(Image.open(T + 'tree_small_02.png'), 'leaf_small', (1.25, 1.2, .95), 1.1); 
leaf(grid([f'{R}/bk/sea{i}.png' for i in range(4)]), 'leaf_bush', (1.0, 1.12, .9), 1.15); leaf(grid([f'{R}/bk/g{i}.png' for i in range(4)]), 'leaf_grass', (1.5, 1.6, 1.3), 1.0)
J = {}
for k, n, h in (('jacaranda_tree', 'jac', 10.2), ('tree_small_02', 'small', 8.6)):
    d = json.load(open(T + k + '.json')); P = np.concatenate([np.array(w[0]).reshape(-1, 3) for w in d['wood']]); C = np.array(d['C']); y0 = P[:, 1].min(); H = max(P[:, 1].max(), C[:, 1].max()) - y0; s = h / H; base = P[P[:, 1] < y0 + H * .04]; cx, cz = base[:, 0].mean(), base[:, 2].mean(); o = np.array([cx, y0 + .02 * H, cz]); off = 0; I = []
    for w in d['wood']: I += [i + off for i in w[1]]; off += len(w[0]) // 3
    J[n] = dict(r=round(d['PR'] * s, 3), c=[[round(float(v), 2) for v in [*((c[:3] - o) * s), c[3] * s, c[4] / C[:, 4].max()]] for c in C])
json.dump(J, open(O + 'trees.json', 'w'), separators=(',', ':'))
