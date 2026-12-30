"""Faixa de chamas do painel do Fire After Ashes.

Recorta só o topo de fogo.webp (a moldura antiga, no histórico do Git até 394f8e5)
e soma três cópias, em momentos diferentes do loop, para cobrir um painel largo.
Uso: python faixa.py fogo.webp saida/
"""
import sys
from PIL import Image, ImageChops

origem, saida = sys.argv[1], sys.argv[2]
im = Image.open(origem)
N = im.n_frames
quadros, tempos = [], []
for i in range(N):
    im.seek(i)
    im.load()
    tempos.append(im.info.get('duration') or 50)
    quadros.append(im.convert('RGBA').crop((66, 62, 618, 236)))
L, A = 1272, quadros[0].height
# x, espelhado, atraso no loop
COPIAS = ((-60, False, 0), (360, True, N // 3), (780, False, 2 * N // 3))
# as laterais de cada cópia somem aos poucos, para não aparecer a emenda
RAMPA = 130
borda = Image.new('L', (quadros[0].width, 1))
borda.putdata([int(255 * (3 * t * t - 2 * t ** 3)) for t in (min(1, x / RAMPA, (borda.width - 1 - x) / RAMPA) for x in range(borda.width))])
borda = borda.resize(quadros[0].size)
for f in quadros:
    f.putalpha(ImageChops.multiply(f.getchannel('A'), borda))

def montar(i):
    q = Image.new('RGBA', (L, A))
    for x, vira, atraso in COPIAS:
        f = quadros[(i + atraso) % N]
        q.alpha_composite(f.transpose(Image.FLIP_LEFT_RIGHT) if vira else f, (max(x, 0), 0), (max(-x, 0), 0))
    return q

faixa = [montar(i) for i in range(0, N - 1, 2)]
passo = round(sum(tempos) / len(faixa))
faixa[0].save(f'{saida}/fogo-faixa.webp', save_all=True, append_images=faixa[1:], duration=passo, loop=0, quality=58, alpha_quality=70, method=6)
faixa[0].save(f'{saida}/fogo-faixa-parado.webp', quality=70, method=6)
print(len(faixa), 'quadros,', passo, 'ms cada')
