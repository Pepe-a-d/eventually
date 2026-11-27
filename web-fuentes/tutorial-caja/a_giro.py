# Eventually: pasa los PNG del expositor (render5.mjs ... giro) a lo que usa la web.
#   python3 a_giro.py <png> <sitio>     Escribe <sitio>/frames/giro/g_001.webp ... y manifest.json
# Recorta todos los fotogramas con el mismo cuadrado (el que abarca la caja y su sombra en todas las vueltas), para que no baile.
import json, os, sys, glob, time
import numpy as np
from PIL import Image

def main(png, sitio, lado=720, calidad=72):
    fs = sorted(glob.glob(os.path.join(png, 'g_*.png')))
    x0 = y0 = 10 ** 9; x1 = y1 = 0
    for f in fs:
        a = np.asarray(Image.open(f).split()[-1]); ys, xs = np.where(a > 12)
        x0, x1, y0, y1 = min(x0, xs.min()), max(x1, xs.max()), min(y0, ys.min()), max(y1, ys.max())
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; m = max(x1 - x0, y1 - y0) * 1.08 / 2
    caja = (int(cx - m), int(cy - m), int(cx + m), int(cy + m))
    d = os.path.join(sitio, 'frames', 'giro'); os.makedirs(d, exist_ok=True); total = 0
    for i, f in enumerate(fs):
        im = Image.open(f).convert('RGBA')
        lona = Image.new('RGBA', (caja[2] - caja[0], caja[3] - caja[1]), (0, 0, 0, 0))
        lona.alpha_composite(im.crop((max(0, caja[0]), max(0, caja[1]), min(im.size[0], caja[2]), min(im.size[1], caja[3]))), (max(0, -caja[0]), max(0, -caja[1])))
        sal = os.path.join(d, 'g_%03d.webp' % (i + 1)); lona.resize((lado, lado), Image.LANCZOS).save(sal, 'WEBP', quality=calidad, method=6, alpha_quality=85)
        total += os.path.getsize(sal)
    json.dump({'version': int(time.time()), 'frameCount': len(fs), 'path': 'frames/giro', 'pattern': 'g_%03d.webp', 'size': lado, 'bytes': total}, open(os.path.join(d, 'manifest.json'), 'w'), indent=2)
    print(len(fs), 'fotogramas,', round(total / 1e6, 2), 'MB, recorte', caja)

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
