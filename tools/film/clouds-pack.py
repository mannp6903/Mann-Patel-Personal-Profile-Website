"""Joins the clouds into one picture: three sheets stacked (light from left, right, above; from below, front, back; cover),
each two clouds wide and four deep.    python tools/film/clouds-pack.py <dir from clouds.py>"""
import sys; from pathlib import Path; import numpy as np; from PIL import Image
d = sys.argv[1]; W, H = 384, 192; out = Path(__file__).resolve().parents[2] / 'src' / 'assets' / 'film' / 'clouds.webp'; a = np.zeros((H * 12, W * 2, 3), np.uint8)
for i in range(8):
    for s, t in enumerate('abc'):
        im = np.array(Image.open(f'{d}/cloud{i}-{t}.png').convert('RGB'))
        a[(s * 4 + i // 2) * H:(s * 4 + i // 2 + 1) * H, (i % 2) * W:(i % 2 + 1) * W] = im
Image.fromarray(a).save(out, quality=78, method=6); print(out.name, out.stat().st_size // 1024, 'KB', a.shape)
