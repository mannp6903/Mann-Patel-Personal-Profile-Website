"""Lifts Mann out of the background of their own photo, on this machine; the person is not changed.
    python tools/film/cutout.py <isnet-general-use.onnx> <out dir for a look>     (onnxruntime, pymatting, scipy, pillow)"""
import sys
from pathlib import Path
import numpy as np, onnxruntime as ort
from PIL import Image
from pymatting import estimate_alpha_cf, estimate_foreground_ml
from scipy import ndimage as nd
A = Path(__file__).resolve().parents[2] / 'src' / 'assets'
im = Image.open(A / 'mann-patel-hero.jpg').convert('RGB')
o = ort.SessionOptions(); o.intra_op_num_threads = 3
s = ort.InferenceSession(sys.argv[1], o)
x = np.asarray(im.resize((1024, 1024), Image.LANCZOS), np.float32) / 255 - .5
m = s.run(None, {s.get_inputs()[0].name: x[None].transpose(0, 3, 1, 2).astype(np.float32)})[0][0, 0]
m = (m - m.min()) / (m.max() - m.min()); W = 1080
a = nd.gaussian_filter(np.asarray(Image.fromarray((m * 65535).astype(np.uint16)).resize((W, W), Image.BICUBIC), float) / 65535, 1.6)
img = np.asarray(im.resize((W, W), Image.LANCZOS), float) / 255
tri = np.full(a.shape, .5); tri[nd.binary_erosion(a > .9, iterations=9, border_value=1)] = 1; tri[nd.binary_erosion(a < .06, iterations=8, border_value=1)] = 0
al = np.clip((estimate_alpha_cf(img, tri) - .07) / .86, 0, 1); f = estimate_foreground_ml(img, al)
lab, _ = nd.label(al > .3); keep = lab == np.argmax(np.bincount(lab.ravel())[1:]) + 1; al = nd.gaussian_filter(al * nd.binary_dilation(keep, iterations=6), .7)
out = Image.fromarray((np.clip(np.dstack([f, al]), 0, 1) * 255).astype(np.uint8)).resize((820, 820), Image.LANCZOS)
out = out.crop((0, 80, 820, 820)); out.save(A / 'film' / 'mann.webp', quality=84, alpha_quality=90, method=6); print(out.size, (A / 'film' / 'mann.webp').stat().st_size // 1024, 'KB')
b = Image.new('RGBA', out.size, '#f2f1ec'); b.alpha_composite(out); b.convert('RGB').save(f'{sys.argv[2]}/cut.jpg', quality=90)
