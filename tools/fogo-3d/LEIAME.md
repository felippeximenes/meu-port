# Moldura de fogo do card Fire After Ashes

Fogo simulado no Blender (Mantaflow) em volta de uma moldura do tamanho do card, no estilo do clipe:
massas largas e lentas, miolo amarelo, corpo laranja e pontas vermelhas.

1. Simular e exportar as grades:
   `blender -b --factory-startup --python sim.py -- base=<pasta> res=152 frames=320 f0=120 beta=1.0 vort=0.2 ts=0.19 diss=26 ns=0.18 toff=0.96`
2. Render em camadas, loop sem emenda e WebP (precisa de numpy, opencv-python e pillow):
   `Q=50 AQ=80 python loop.py <pasta>/grades.npz <saida> 680 42`
   Gera `fogo.webp` (atrás do card), `fogo-frente.webp` (por cima da borda) e as versões paradas, para `public/fx/`.

Ajustes: `ts` é a velocidade, `diss` é quanto a chama dura (altura) e as cores ficam em `RAMP`, no `raymarch.py`.

## Faixa do painel (em uso)

A seção de projetos usa só as chamas de cima, baixas, na base da cena:
`python faixa.py fogo.webp <saida>` gera `fogo-faixa.webp` e `fogo-faixa-parado.webp`.
O `fogo.webp` original saiu do site e está no histórico do Git (commit 394f8e5), ou pode ser refeito com os passos acima.
