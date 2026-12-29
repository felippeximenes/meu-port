# Computador 3D do hero

`modelo.py` modela o computador no Blender (painel, tela e suporte) e exporta `public/computador/computador.glb`:
`blender -b --python tools/computador/modelo.py`

Com `PARADO=1` no ambiente, gera também `computador.webp`, a imagem usada quando o navegador não tem WebGL.

A cena, a câmera e o vídeo na tela ficam em `src/components/heroScene.ts`. Para trocar o vídeo, basta trocar
`public/video/projetos.mp4` e a capa `public/video/projetos-capa.jpg`.
