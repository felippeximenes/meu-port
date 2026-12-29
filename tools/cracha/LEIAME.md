# Crachá 3D da seção Sobre

- `modelo.py`: modela o crachá no Blender (cartão, moldura, clipe) e exporta `cracha.glb`.
  `blender -b --python modelo.py`
- `arte.py`: desenha a frente, o verso (com QR do site) e a estampa do cordão.
  Precisa de `pip install playwright pillow` e `npm i @fontsource/anton @fontsource/ibm-plex-mono @fontsource/inter qrcode` nesta pasta.

Os arquivos gerados vão para `public/cracha/`. A física e a interação ficam em `src/components/badgeScene.ts`.
Para trocar a foto, basta trocar a imagem usada em `arte.py` e gerar `frente.webp` de novo.
`node_modules` desta pasta não deve ir para o repositório.
