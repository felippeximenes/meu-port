<div align="center">

# Felippe Ximenes · Portfolio

Portfolio pessoal de desenvolvedor full-stack focado em engenharia de IA. Construído do zero em React + TypeScript, sem nenhum template ou UI kit: cada seção, animação e interação foi feita à mão, incluindo um computador 3D no Hero com vídeo rodando na tela e um crachá 3D com física que dá para puxar com o mouse!!

**[▸ ver o site no ar](https://www.felippeximenes.com/)**

</div>

![Hero](docs/readme/hero-rest.png)

## Sobre o projeto

Esse é o meu portfolio pessoal. Além de mostrar os projetos, ele também é uma vitrine de front-end na prática: scroll storytelling, modelos 3D feitos no Blender, física e vídeo em tempo real no navegador, tudo em cima de React puro, sem framework de animação genérico segurando a mão.

O site é bilíngue (PT/EN), 100% responsivo, e roda em produção na Vercel.

## O efeito principal: o Hero

<img src="docs/readme/hero-scroll.gif" alt="Efeito de scroll do Hero" width="760" />

A primeira coisa que aparece no site é um computador em cima de uma mesa. Conforme a página rola, a câmera dá a volta e se aproxima até a tela ficar de frente, com um motion dos projetos rodando dentro dela.

1. O computador é um modelo 3D feito no Blender por script Python (`tools/computador/modelo.py`) e exportado em glTF, com 250 KB.
2. O vídeo é a textura da tela no Three.js. Uma área clicável em HTML acompanha os quatro cantos da tela com `matrix3d`, e o clique abre o vídeo em tela cheia.
3. O enquadramento não é fixo: a área livre entre o título e os textos é medida, e a distância da câmera é calculada para o computador caber ali. O mesmo código atende monitor, tablet e celular.
4. O monitor gira de leve na articulação acompanhando o cursor.

## Destaques

### Logo 3D interativa no rodapé

<img src="docs/readme/logo-hover.gif" alt="Logo 3D reagindo ao mouse" width="280" />

O "FX" do rodapé não é uma imagem estática: é um modelo 3D de verdade, renderizado com Three.js, que reage à posição do cursor com um leve giro e um aumento de escala. Para isso, tracei o contorno (silhueta) do logo original a partir do canal alfa do PNG, gerei um path vetorial offline (Python + scikit-image) e extrudei esse path em uma geometria 3D real (`ExtrudeGeometry`), nada de sprite giratório ou distorção 2D fingindo profundidade. O material é propositalmente "sem luz" (`MeshBasicMaterial`), então a cor da marca nunca muda de tom conforme o ângulo, só o volume.

### Projetos com preview em vídeo

<img src="docs/readme/projects.png" alt="Seção de projetos" width="760" />

O grid de projetos tem uma legenda "Ver case" que segue o cursor com um efeito magnético, um wipe direcional (a imagem "abre" a partir do lado por onde o mouse entrou) e troca a capa estática por um preview em vídeo do projeto ao passar o mouse. Tudo isso só em telas com mouse de verdade (`pointer: fine`); no touch, cai graciosamente para o comportamento padrão de link.

### Seção Sobre

<img src="docs/readme/sobre.png" alt="Seção Sobre" width="760" />

O crachá é outro modelo do Blender, pendurado num cordão com simulação de física própria (integração de Verlet). Passar o mouse empurra, segurar e arrastar puxa, clicar vira para o verso, e rolar a página balança o crachá. O canvas cobre a seção inteira, então ele se move sem ser cortado.

### Rodapé e formulário de contato

<img src="docs/readme/footer.png" alt="Rodapé" width="760" />

Formulário de contato funcional (sem backend próprio, envia direto por um serviço de e-mail), com estado de sucesso/erro tratado.

### Responsivo de verdade

<img src="docs/readme/mobile-hero.png" alt="Hero no mobile" width="280" />

No celular o Hero é a mesma cena 3D do desktop, com a câmera reenquadrada para a tela vertical. O computador fica sempre entre o título e os textos, sem cobrir nenhum dos dois.

## Stack

| Categoria | Tecnologias |
|---|---|
| Core | React 18, TypeScript, Vite |
| 3D | Three.js, modelos glTF feitos no Blender (Python) |
| Animação de scroll | GSAP + ScrollTrigger (timeline da seção Experience) |
| Física do crachá | Simulação de Verlet própria, sem lib |
| i18n | Context de React feito na mão (PT/EN), sem biblioteca de i18n |
| Observability | Vercel Analytics + Speed Insights |
| Deploy | Vercel |

Sem Tailwind, sem styled-components, sem UI kit: os estilos são feitos com objetos de estilo inline, mais algumas classes utilitárias pontuais em `index.css` para o que precisa de media query, hover ou `@keyframes`.

## Estrutura

```
src/
├── components/
│   ├── Hero.tsx, heroScene.ts   # computador 3D com vídeo na tela, câmera ligada ao scroll
│   ├── LogoGL.tsx          # logo 3D interativa do rodapé (Three.js)
│   ├── Nav.tsx, Footer.tsx, Preloader.tsx
│   ├── SobreSection.tsx, Projects.tsx, Services.tsx
│   ├── Experience.tsx, badgeScene.ts   # linha do tempo; crachá 3D da seção Sobre
│   └── SplitHeading.tsx, TextType.tsx   # utilitários de tipografia animada
├── hooks/
│   ├── useReveal.ts        # reveal por IntersectionObserver com stagger
│   ├── useMagnetic.ts      # atração de botões em direção ao cursor
│   └── useGhostParallax.ts # parallax horizontal ligado ao scroll
├── contexts/LanguageContext.tsx  # PT/EN
├── data/logoPath.json      # contorno vetorial do logo, gerado offline
├── data.ts                 # projetos, skills, experiências, links
└── i18n.ts                 # todas as strings PT/EN do site

public/
├── computador/              # modelo 3D do Hero
├── cracha/                  # modelo 3D e artes do crachá
└── video/                   # motion do Hero e previews dos projetos

tools/                       # scripts do Blender (computador, crachá e fogo)
```

## Maiores desafios

**Um computador só para todas as telas.** A primeira versão do Hero usava 337 fotos de um monitor filmado em fundo verde, com uma gravação para desktop e outra para celular, e o vídeo encaixado por cima quadro a quadro. Funcionava, mas eram duas cenas para manter e o encaixe exigia ajuste fino em cada formato. Trocar as fotos por um modelo 3D resolveu os dois problemas: existe uma cena só, e quem se adapta à tela é a câmera.

**Física que parece de verdade.** O crachá é formado por pontos ligados por distâncias fixas: duas fitas, um clipe e quatro cantos do cartão. O difícil foi acertar os detalhes, como a fita que só puxa e nunca empurra, a torção distribuída ao longo do cordão e a força que devolve o cartão para a frente sem travar o movimento.

**Fazer o logo 3D parecer de marca, não um efeito genérico.** O requisito era: cor nunca pode mudar de tom (então nada de luz/sombra no material) e tem que ser volume real, não um truque 2D. Isso significou extrair a silhueta exata da logo (via canal alfa), transformar esse contorno num path vetorial fiel, inclusive o buraco interno do "F", e só então extrudar. No caminho, o primeiro ajuste de rotação era exagerado demais: em ângulos extremos do cursor a logo virava de perfil e ficava irreconhecível, foi preciso reduzir e testar especificamente os cantos mais extremos do hover antes de considerar pronto.

**Testar um site sem test runner tradicional.** Boa parte da validação de UI aqui não é do tipo que um teste de unidade pega, é "esse pixel específico está da cor certa depois de rolar até 63% da seção?". Isso empurrou o fluxo de trabalho pra automação de navegador sob demanda (Playwright): abrir a página, simular o scroll ou o hover exato, e inspecionar tanto o DOM/CSS computado quanto os pixels renderizados, em vez de confiar só na inspeção visual.

## Rodando localmente

```bash
npm install
npm run dev
```

Build de produção:

```bash
npm run build
npm run preview
```

## Contato

- [LinkedIn](https://www.linkedin.com/in/felippeximenes/)
- [GitHub](https://github.com/felippeximenes)
- [Instagram](https://www.instagram.com/felippidios/)
