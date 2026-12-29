"""Chạy sau proj.py cho xe ek: chừa mâm, đèn, lưới tản nhiệt, ống xả và mặt gương khỏi lớp nhuộm màu sơn."""
from PIL import Image, ImageDraw
P = 'public/models/p_ek.webp'
im = Image.open(P).convert('RGBA'); r, g, b, a = im.split(); d = ImageDraw.Draw(a)
for x, y in ((414, 407), (1142, 407)): d.ellipse((x - 79, y - 79, x + 79, y + 79), fill=128)
for q in ((262, 235, 330, 293), (240, 330, 264, 392), (1228, 180, 1272, 290), (168, 744, 265, 812), (500, 744, 599, 812), (256, 744, 512, 810), (360, 838, 510, 898), (930, 694, 972, 802), (1334, 694, 1372, 802), (1272, 900, 1310, 935), (888, 650, 944, 706), (1360, 650, 1416, 706)): d.rectangle(q, fill=128)
Image.merge('RGBA', (r, g, b, a)).save(P, quality=88, alpha_quality=90, exact=True, method=6)
