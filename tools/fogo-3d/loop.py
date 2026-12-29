import sys, os, numpy as np, cv2
from multiprocessing import Pool
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from raymarch import render
# Uso: python loop.py <grades.npz> <saida> [largura] [ms por quadro]
# Loop sem emenda em duas camadas: fogo.webp (atrás do card) e fogo-frente.webp (por cima da borda).
src, outdir = sys.argv[1], sys.argv[2]
W = int(sys.argv[3]) if len(sys.argv) > 3 else 700
MS = int(sys.argv[4]) if len(sys.argv) > 4 else 50
SW = 780                       # largura do render
L = int(os.environ.get('L', 40))
LOOK = dict(k=1.7, soft=0.25, pot=0.8, thr=0.08, hot=1.5)
LX, LZ, ZTOP = 1.24, 1.23, 0.80   # domínio em metros; card 1 x 0,75 centrado em 0
G = np.load(src)['dens']
ZZ = np.linspace(ZTOP - LZ, ZTOP, G.shape[1])[:, None, None]
XX = np.linspace(-LX / 2, LX / 2, G.shape[3])[None, None, :]
def consumo(i):
    # a chama se consome com a altura; o limite varia em x e no tempo: línguas altas e vales, sem corte reto
    t = i / 24
    o = np.sin(9.0 * XX + .55 * t) * .5 + np.sin(17.3 * XX - .8 * t + 1.7) * .32 + np.sin(31 * XX + 1.1 * t + .6) * .18
    z0 = .55 + .05 * o
    return (.70 * np.clip((ZZ - z0) / .22, 0, 1) ** 1.3).astype(np.float32)
def um(i): return render(np.clip(G[i].astype(np.float32) / 255 - consumo(i), 0, 1), SW, **LOOK).astype(np.float16)
def brasas(H, n, i):
    """fagulhas lentas; cada uma repete um número inteiro de vezes no loop"""
    r = np.random.default_rng(7); lay = np.zeros((H, SW, 4), np.float32); px = SW / LX
    for _ in range(26):
        x0, f0, v, amp, sz = r.uniform(-.52, .52), r.random(), r.uniform(.30, .44), r.uniform(.01, .035), r.uniform(1.3, 2.6)
        rep = int(r.integers(1, 3)); w = r.integers(1, 3); t = (i / n * rep + f0) % 1
        x = x0 + amp * np.sin(2 * np.pi * (w * t + f0)); z = .33 + v * t
        a = min(t / .15, 1) * (1 - t) ** 1.2
        c = np.array((1, .45 + .25 * (1 - t), .15), np.float32)
        X, Y = (x + LX / 2) * px, (ZTOP - z) * px; R = 8
        xi, yi = int(X), int(Y)
        if yi < R or yi >= H - R or xi < R or xi >= SW - R: continue
        yy, xx = np.mgrid[yi - R:yi + R + 1, xi - R:xi + R + 1]
        g = np.exp(-((xx - X) ** 2 + (yy - Y) ** 2) / (2 * sz ** 2)) * a
        p = lay[yi - R:yi + R + 1, xi - R:xi + R + 1]; p[:] = np.dstack([c * g[..., None], g]) + p * (1 - g[..., None])
    return lay
def main():
    with Pool() as P: F = P.map(um, range(len(G)), 4)
    n = len(F) - L
    def quadro(i):
        if i < n - L: return F[i + L].astype(np.float32)
        w = (i - (n - L) + 1) / (L + 1); w = w * w * (3 - 2 * w)
        return (1 - w) * F[i + L].astype(np.float32) + w * F[i + L - n].astype(np.float32)
    H = F[0].shape[0]; px = SW / LX
    cx0, cx1 = round((LX - 1) / 2 * px), round((LX + 1) / 2 * px); cy0 = round((ZTOP - .375) * px); cy1 = cy0 + round(.75 * px)
    ch, cw = cy1 - cy0, cx1 - cx0
    yy, xx = np.mgrid[0:H, 0:SW].astype(np.float32); z = ZTOP - yy / px; x = xx / px - LX / 2
    st = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
    topo = 1 - st(.66, .74, z); lados = 1 - st(.57, .615, np.abs(x)); base = st(-.375, -.33, z)
    vin = (topo * lados * base)[..., None]
    by, bx = np.mgrid[0:ch, 0:cw].astype(np.float32)
    d = np.minimum(by / (ch * .085), np.minimum(bx, cw - 1 - bx) / (cw * .03))
    borda = (np.clip(1 - d, 0, 1) ** 1.3)[..., None]
    def img(o, w):
        o = cv2.resize(o, (w, round(o.shape[0] * w / o.shape[1])), interpolation=cv2.INTER_AREA)
        a = o[..., 3:]; rgb = np.where(a > .03, o[..., :3] / np.maximum(a, 1e-4), 0); a = np.where(a > .03, a, 0)
        return Image.fromarray((np.clip(np.dstack([rgb, a]), 0, 1) * 255 + .5).astype(np.uint8), 'RGBA')
    A, B = [], []
    for i in range(n):
        o = quadro(i) * vin; b = brasas(H, n, i); o = b + o * (1 - b[..., 3:])
        luz = cv2.GaussianBlur(o[..., 3], (0, 0), 34)[cy0:cy1, cx0:cx1] * np.clip(1 - by / (ch * .32), 0, 1) ** 1.5 * .30
        f = o[cy0:cy1, cx0:cx1] * borda
        f = f + np.dstack([luz * 1.0, luz * .48, luz * .18, luz]) * (1 - f[..., 3:])
        B.append(img(f, round(W * cw / SW)))
        o = o.copy(); o[cy0 + 6:cy1 - 6, cx0 + 6:cx1 - 6] = 0; A.append(img(o, W))
    os.makedirs(outdir, exist_ok=True); q, aq = int(os.environ.get('Q', 58)), int(os.environ.get('AQ', 70))
    for nome, fr in (('fogo', A), ('fogo-frente', B)):
        fr[0].save(f'{outdir}/{nome}.webp', save_all=True, append_images=fr[1:], duration=MS, loop=0, quality=q, alpha_quality=aq, method=4)
        fr[n // 2].save(f'{outdir}/{nome}-parado.webp', quality=82, alpha_quality=90)
    print('quadros', n, 'seg', n * MS / 1000, 'css: left %.2f top %.2f width %.2f height %.2f clip %.2f' % (-cx0 / cw * 100, -cy0 / ch * 100, SW / cw * 100, H / ch * 100, (H - cy1) / H * 100))
if __name__ == '__main__': main()
