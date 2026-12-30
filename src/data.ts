type Lang = 'pt' | 'en';

interface Project {
  n: string; name: string; tags: string[]; href: string;
  curto: string; /* resumo do painel; o desc completo abre em "Ver detalhes" */
  desc: string; img: string; site: string; video?: string;
  fx?: 'fire'; /* chamas baixas na base da mídia */
  align?: 'left' | 'bottom'; /* parte da imagem que não pode ser cortada */
  scene?: string; /* cena em loop que toca no painel no lugar do video */
}
interface Service  { title: string; desc: string; chips: string[]; }
interface Experience {
  company: string; role: string; period: string;
  current?: boolean; year: string; chips: string[]; highlights: string[];
}

export const EMAIL     = 'felippelpximenes@outlook.com';
export const LINKEDIN  = 'https://www.linkedin.com/in/felippeximenes/';
export const GITHUB    = 'https://github.com/felippeximenes';
export const INSTAGRAM = 'https://www.instagram.com/felippidios/';

export const RESUME: Record<Lang, string> = {
  pt: '/cv/felippe-ximenes-cv-pt.pdf',
  en: '/cv/felippe-ximenes-resume-en.pdf',
};

/* ─── Projects ─────────────────────────────────────────────────────────── */
export const projects: Record<Lang, Project[]> = {
  pt: [
    {
      n: '01', name: 'Shadow',
      tags: ['Tauri 2 · Rust', 'OpenAI Realtime · LLM', 'Node · Postgres · Stripe'],
      href: 'https://useshadowai.com/',
      curto: 'Copiloto de IA para reuniões no Windows. Ouve a chamada, transcreve ao vivo e sugere a resposta em cerca de um segundo.',
      desc: 'Copiloto de IA para reuniões e treino de entrevista, no Windows. App desktop em Tauri 2 + Rust que captura o áudio da chamada (WASAPI loopback + microfone), transcreve em tempo real pela Realtime API da OpenAI e, quando detecta uma pergunta, mostra em cerca de um segundo tópicos de resposta tirados das notas do próprio usuário (currículo, vaga, histórias). Tem painel protegido contra captura de tela, teleprompter, leitura de tela por visão, relatório pós-chamada e modo Treino com nota de 0 a 10. Back-end em Node + Postgres no Railway com login por código no e-mail, saldo de fala medido no proxy WebSocket e pagamentos via Stripe. Site em React + three.js com shaders próprios, publicado no Cloudflare Pages.',
      img: '/projects/shadow.webp', site: 'useshadowai.com', video: '/video/shadow.mp4', align: 'left',
    },
    {
      n: '02', name: 'Fire After Ashes',
      tags: ['three.js · GLSL', 'GSAP · ScrollTrigger', 'Blender · React'],
      href: 'https://fireafterashes.com/',
      curto: 'Landing page de fã que conta na rolagem o retorno do K/DA, com fogo em WebGL e modelos 3D feitos no Blender.',
      desc: 'Landing page de fã que conta, na rolagem, o retorno do K/DA em 2026, do velório em chamas ao palco sob chuva de confete. Cada efeito nasce de um momento do clipe: o velório pega fogo e o título se condensa a partir da fumaça, a lâmina da Akali rasga a página, um caixão 3D se abre para revelar a Kai\'Sa e o coração do Encanto da Ahri é empurrado contra a tela. São 11 seções, 7 cenas WebGL com shaders GLSL escritos à mão (fogo com ruído fbm, neon, metal cromado), 5 modelos 3D criados por script Python no Blender, vídeo controlado pela rolagem com quadros all-intra e um mapa 3D de Runeterra montado num Web Worker. Os efeitos são pré-compilados atrás da tela de carregamento, o que reduziu as travadas de 8 a 16 para 1 a 4 por passada. Em português e inglês, com versão parada para quem prefere menos movimento. Projeto de fã, não oficial.',
      img: '/projects/kdalp.webp', site: 'fireafterashes.com', video: '/video/kdalp.mp4', scene: '/video/kdalp-cena.mp4', align: 'bottom', fx: 'fire',
    },
    {
      n: '03', name: 'Lumi',
      tags: ['n8n · AI Agent', 'OpenAI GPT · Áudio', 'Google Calendar · Sheets'],
      href: 'https://github.com/felippeximenes/lumi-agente-clinica',
      curto: 'Agente que marca consultas de clínica pelo Telegram, por texto e áudio, sem nunca duplicar um horário.',
      desc: 'Agente de IA que atende clínicas de estética pelo Telegram, por texto e áudio. Construído no n8n com AI Agent da OpenAI (GPT com memória por cliente) e transcrição automática de áudio, ele consulta a agenda real no Google Calendar, oferece exatamente dois horários livres e faz uma reserva segura: grava o evento, confere a agenda logo em seguida e desfaz sozinho se outra cliente pegou o mesmo horário, então nunca há horário duplicado. Depois registra o agendamento no Google Sheets, envia o pino de localização da clínica, encaminha à recepção por e-mail o que não é papel de robô (dúvidas de saúde, remarcação, reclamação) e manda um lembrete automático um dia antes. Canal WhatsApp oficial a caminho.',
      img: '/projects/lumi.webp', site: 'lumi-agente-clinica', video: '/video/lumi.mp4',
    },
    {
      n: '04', name: 'Certara',
      tags: ['React · TypeScript', 'AWS Lambda · SAM', 'Stripe · RAG'],
      href: 'https://www.certara.com.br/',
      curto: 'Plataforma para certificações AWS com questões geradas por IA a partir da documentação oficial.',
      desc: 'Plataforma SaaS para quem prepara as certificações AWS (CLF-C02, SAA-C03 e DVA-C02). As questões são geradas em tempo real por um pipeline RAG: a resposta sempre vem da documentação oficial mais recente, nunca de dados estáticos. Inclui simulado de 65 questões, flashcards que se adaptam ao histórico do usuário, plano de estudos por IA e compartilhamento de resultado. Back-end em 13 Lambdas Python (AWS SAM), Cognito + Google OAuth, assinaturas via Stripe e proteção anti-abuso com FingerprintJS.',
      img: '/projects/certara.webp', site: 'certara.com.br', video: '/video/certara-aws.mp4',
    },
    {
      n: '05', name: 'Certara Agent',
      tags: ['LangGraph · Agentic', 'AWS Lambda · SAM', 'RAG · Qdrant'],
      href: 'https://github.com/felippeximenes/certara-agent',
      curto: 'Assistente de estudos que planeja os passos, busca a teoria e consulta preços reais da AWS.',
      desc: 'Assistente de estudos conversacional com arquitetura agentic via LangGraph. Para cada pergunta sobre certificação AWS, ele planeja os passos necessários (busca de teoria no Qdrant via RAG e consulta de preços reais na AWS Price List API) e os executa em sequência. Um segundo modelo com saída estruturada só entra quando a rota determinística falha, mantendo o custo baixo. Estado por sessão com Postgres (Neon), deploy serverless no AWS SAM e cobertura E2E com Playwright.',
      img: '/projects/certara-agent.webp', site: 'certara-agent', video: '/video/agent.mp4',
    },
    {
      n: '06', name: 'EduTrack',
      tags: ['Node.js · Prisma · MySQL', 'React 19 · TypeScript', 'Playwright · PDF'],
      href: 'https://edu-track-blond-eta.vercel.app',
      curto: 'Plataforma de cursos com três perfis de acesso e certificado em PDF verificável por QR code.',
      desc: 'Plataforma de ensino online com três perfis de acesso (aluno, instrutor e admin), com permissões verificadas em duas camadas: middleware de rota e checagem direta nas queries do Prisma. Ao concluir 100% do curso, o sistema emite automaticamente um certificado em PDF com QR code para verificação pública sem precisar de login. Deploy multi-plataforma (Vercel + Railway) com proxy reverso, contratos de API com Zod e autenticação JWT.',
      img: '/projects/edutrack.webp', site: 'edu-track-blond-eta.vercel.app', video: '/video/edutrack.mp4',
    },
    {
      n: '07', name: 'Moldz3D',
      tags: ['FastAPI · MongoDB', 'MercadoPago · Pix', 'React · Tailwind · Motion'],
      href: 'https://moldz3d.com.br',
      curto: 'Loja de peças 3D com checkout próprio em Pix, boleto e cartão, e frete real por CEP.',
      desc: 'E-commerce para peças de impressão 3D com checkout 100% nativo (Pix, boleto e cartão com tokenização PCI) sem redirecionar o cliente para outra página. Calcula frete real por CEP (Melhor Envio), envia e-mails transacionais, processa estornos automaticamente e tem painel admin com analytics via PostHog. Visual editorial "camada por camada" com as peças flutuando no hero, SEO técnico (JSON-LD de produto, pré-render das páginas e blog), proteção antibot com Cloudflare Turnstile e conformidade LGPD. Stack: FastAPI + MongoDB Atlas no Railway, React no Vercel.',
      img: '/projects/moldz3d.webp', site: 'moldz3d.com.br', video: '/video/moldz3d.mp4',
    },
    {
      n: '08', name: 'Caminhos',
      tags: ['React · TypeScript', 'Framer Motion', 'Tailwind CSS v4'],
      href: 'https://quiet-bienenstitch-a8a314.netlify.app/',
      curto: 'Landing page de viagens com carrossel 3D e movimento que reage ao mouse e ao toque.',
      desc: 'Landing page de agência de viagens reescrita do zero em React + TypeScript + Tailwind CSS v4, com foco em motion design: carrossel 3D com perspectiva CSS e springs do Framer Motion, tilt 3D no hero que reage ao mouse e micro-interações de toque. Acessibilidade como padrão: prefers-reduced-motion em todos os hooks, ARIA completo e navegação por teclado no carrossel. Rastreamento de leads via Google Tag Manager e deploy contínuo no Netlify.',
      img: '/projects/caminhos.webp', site: 'netlify.app', video: '/video/caminhos.mp4',
    },
  ],
  en: [
    {
      n: '01', name: 'Shadow',
      tags: ['Tauri 2 · Rust', 'OpenAI Realtime · LLM', 'Node · Postgres · Stripe'],
      href: 'https://useshadowai.com/',
      curto: 'AI copilot for meetings on Windows. It listens to the call, transcribes it live and suggests an answer in about a second.',
      desc: "AI copilot for meetings and interview practice on Windows. A Tauri 2 + Rust desktop app that captures the call's audio (WASAPI loopback + microphone), transcribes it in real time through OpenAI's Realtime API and, when it detects a question, shows talking points drawn from the user's own notes (resume, job description, stories) in about a second. It includes a panel hidden from screen capture, a teleprompter, screen reading via vision, a post-call report, and a Practice mode scored from 0 to 10. Back end in Node + Postgres on Railway with email-code login, talk-time balance metered in the WebSocket proxy, and payments through Stripe. Marketing site in React + three.js with custom shaders, deployed on Cloudflare Pages.",
      img: '/projects/shadow.webp', site: 'useshadowai.com', video: '/video/shadow.mp4', align: 'left',
    },
    {
      n: '02', name: 'Fire After Ashes',
      tags: ['three.js · GLSL', 'GSAP · ScrollTrigger', 'Blender · React'],
      href: 'https://fireafterashes.com/',
      curto: 'Fan landing page that tells the K/DA comeback through scrolling, with WebGL fire and 3D models made in Blender.',
      desc: "Fan landing page that tells K/DA's 2026 comeback through scrolling, from a funeral in flames to a stage under falling confetti. Every effect comes from a moment in the music video: the funeral catches fire and the title condenses out of the smoke, Akali's blade tears the page open, a 3D coffin opens to reveal Kai'Sa, and Ahri's Charm heart is pushed against the screen. It has 11 sections, 7 WebGL scenes with hand-written GLSL shaders (fbm-noise fire, neon, chrome), 5 3D models built with Python scripts in Blender, scroll-driven video encoded all-intra, and a 3D map of Runeterra built in a Web Worker. Effects are precompiled behind the loading screen, which cut stutters from 8 to 16 down to 1 to 4 per pass. Available in Portuguese and English, with a still version for reduced motion. Unofficial fan project.",
      img: '/projects/kdalp.webp', site: 'fireafterashes.com', video: '/video/kdalp.mp4', scene: '/video/kdalp-cena.mp4', align: 'bottom', fx: 'fire',
    },
    {
      n: '03', name: 'Lumi',
      tags: ['n8n · AI Agent', 'OpenAI GPT · Audio', 'Google Calendar · Sheets'],
      href: 'https://github.com/felippeximenes/lumi-agente-clinica',
      curto: 'Agent that books clinic appointments over Telegram, by text and voice, without ever double booking a slot.',
      desc: 'AI agent that handles bookings for aesthetic clinics over Telegram, by text and voice. Built in n8n with an OpenAI AI Agent (GPT with per-client memory) and automatic audio transcription, it checks the real schedule in Google Calendar, offers exactly two open slots and books safely: it writes the event, checks the calendar right after, and undoes its own booking if another client took the same slot, so there is never a double booking. It then logs the appointment in Google Sheets, sends the clinic location pin, forwards to the front desk by email what a bot should not handle (health questions, rescheduling, complaints), and sends an automatic reminder the day before. Official WhatsApp channel on the way.',
      img: '/projects/lumi.webp', site: 'lumi-agente-clinica', video: '/video/lumi.mp4',
    },
    {
      n: '04', name: 'Certara',
      tags: ['React · TypeScript', 'AWS Lambda · SAM', 'Stripe · RAG'],
      href: 'https://www.certara.com.br/',
      curto: 'AWS certification platform with questions generated by AI from the official documentation.',
      desc: 'SaaS platform for engineers preparing for AWS certifications (CLF-C02, SAA-C03, DVA-C02). Questions are generated in real time through a RAG pipeline: answers always come from the latest official documentation, never from static data. Features a full 65-question exam, user-history-adaptive flashcards, an AI-generated study plan, and shareable results. Back-end on 13 Python Lambdas (AWS SAM), Cognito + Google OAuth auth, Stripe subscriptions, and FingerprintJS anti-abuse protection.',
      img: '/projects/certara.webp', site: 'certara.com.br', video: '/video/certara-aws.mp4',
    },
    {
      n: '05', name: 'Certara Agent',
      tags: ['LangGraph · Agentic', 'AWS Lambda · SAM', 'RAG · Qdrant'],
      href: 'https://github.com/felippeximenes/certara-agent',
      curto: 'Study assistant that plans the steps, searches the theory and checks real AWS prices.',
      desc: 'Conversational study assistant with agentic architecture built on LangGraph. For each AWS certification question, it plans the necessary steps (searching theory in Qdrant via RAG and querying real prices from the AWS Price List API) and executes them in sequence. A second structured-output model only activates when the deterministic path fails, keeping costs low. Per-session state via Postgres (Neon), serverless deploy on AWS SAM, and E2E coverage with Playwright.',
      img: '/projects/certara-agent.webp', site: 'certara-agent', video: '/video/agent.mp4',
    },
    {
      n: '06', name: 'EduTrack',
      tags: ['Node.js · Prisma · MySQL', 'React 19 · TypeScript', 'Playwright · PDF'],
      href: 'https://edu-track-blond-eta.vercel.app',
      curto: 'Course platform with three access profiles and PDF certificates anyone can verify by QR code.',
      desc: 'Online learning platform with three access profiles (student, instructor, and admin) with permissions enforced in two layers: route middleware and direct Prisma query checks. Upon 100% course completion, the system automatically issues a PDF certificate with a QR code for public third-party verification without login. Multi-platform deploy (Vercel + Railway) with reverse proxy, Zod-validated API contracts, and JWT auth.',
      img: '/projects/edutrack.webp', site: 'edu-track-blond-eta.vercel.app', video: '/video/edutrack.mp4',
    },
    {
      n: '07', name: 'Moldz3D',
      tags: ['FastAPI · MongoDB', 'MercadoPago · Pix', 'React · Tailwind · Motion'],
      href: 'https://moldz3d.com.br',
      curto: '3D printed parts store with its own checkout for Pix, boleto and cards, and real shipping rates.',
      desc: 'E-commerce for 3D printing parts with a fully native checkout (Pix, boleto, and PCI-compliant card tokenization) and no external redirect. Real shipping rates by ZIP code (Melhor Envio), transactional emails, automatic refund processing, and an admin panel with PostHog analytics. An editorial "layer by layer" look with floating pieces in the hero, technical SEO (product JSON-LD, prerendered pages, and a blog), Cloudflare Turnstile antibot protection, and data compliance. Stack: FastAPI + MongoDB Atlas on Railway, React on Vercel.',
      img: '/projects/moldz3d.webp', site: 'moldz3d.com.br', video: '/video/moldz3d.mp4',
    },
    {
      n: '08', name: 'Caminhos',
      tags: ['React · TypeScript', 'Framer Motion', 'Tailwind CSS v4'],
      href: 'https://quiet-bienenstitch-a8a314.netlify.app/',
      curto: 'Travel landing page with a 3D carousel and motion that reacts to mouse and touch.',
      desc: 'Travel agency landing page rebuilt from scratch in React + TypeScript + Tailwind CSS v4, with a focus on motion design: 3D carousel with real CSS perspective and Framer Motion springs, a hero 3D tilt that reacts to mouse position, and touch micro-interactions. Accessibility as standard: prefers-reduced-motion on all hooks, full ARIA, and keyboard navigation in the carousel. Lead tracking via Google Tag Manager and continuous deploy on Netlify.',
      img: '/projects/caminhos.webp', site: 'netlify.app', video: '/video/caminhos.mp4',
    },
  ],
};

/* ─── Services ──────────────────────────────────────────────────────────── */
export const services: Record<Lang, Service[]> = {
  pt: [
    {
      title: 'Back-end & Cloud',
      desc: 'Construo a base técnica do seu produto: APIs sólidas, arquitetura serverless na AWS (Lambda, DynamoDB, API Gateway) e infraestrutura declarada como código com SAM. Do endpoint à política de acesso, tudo versionado, testado e reproduzível com um único deploy.',
      chips: ['Node.js · NestJS', 'FastAPI · Python', 'AWS SAM · DynamoDB'],
    },
    {
      title: 'Engenharia de IA & LLM',
      desc: 'IA que vai além do chatbot. Pipelines RAG com busca vetorial (Qdrant, PGVector), agentes que tomam decisões com LangGraph e integração ao Amazon Bedrock com fallback para quando o modelo falha. O objetivo é que o produto funcione, não que pareça usar IA.',
      chips: ['LangGraph · Agentic', 'Amazon Bedrock', 'Qdrant · PGVector'],
    },
    {
      title: 'Produtos completos',
      desc: 'Da conversa inicial ao produto publicado: front-end em React, back-end sólido, pagamentos reais (Stripe, MercadoPago), painel admin com analytics e conformidade com a LGPD. Você fica com o repositório, a infraestrutura e tudo que precisa para continuar o projeto com autonomia.',
      chips: ['React · TypeScript', 'Stripe · MercadoPago', 'Angular · Next.js'],
    },
  ],
  en: [
    {
      title: 'Back-end & Cloud',
      desc: 'I build the technical foundation of your product: solid APIs, serverless architecture on AWS (Lambda, DynamoDB, API Gateway), and infrastructure as code with SAM. From the endpoint to the access policy, everything versioned, tested, and reproducible with a single deploy.',
      chips: ['Node.js · NestJS', 'FastAPI · Python', 'AWS SAM · DynamoDB'],
    },
    {
      title: 'AI & LLM Engineering',
      desc: "AI that goes beyond the chatbot. RAG pipelines with vector search (Qdrant, PGVector), decision-making agents with LangGraph, and Amazon Bedrock integration with a fallback for when the model fails. The goal is for the product to work, not just to look like it uses AI.",
      chips: ['LangGraph · Agentic', 'Amazon Bedrock', 'Qdrant · PGVector'],
    },
    {
      title: 'Full products',
      desc: 'From the initial conversation to the live product: React front-end, solid back-end, real payments (Stripe, MercadoPago), admin panel with analytics, and data compliance. You walk away with the repository, the infrastructure, and everything you need to keep the project running independently.',
      chips: ['React · TypeScript', 'Stripe · MercadoPago', 'Angular · Next.js'],
    },
  ],
};

/* ─── Experiences ───────────────────────────────────────────────────────── */
export const experiences: Record<Lang, Experience[]> = {
  pt: [
    {
      company: 'Neocoder', role: 'Desenvolvedor Web',
      period: 'Desde Abr 2026', current: true, year: '2026',
      chips: ['n8n', 'Make.com', 'Pipedrive', 'Meta Lead Ads', 'GA4', 'WordPress · Oxygen', 'Uptime'],
      highlights: [
        'Integração do Meta Lead Ads com o Pipedrive via Make.com: captura de leads dos anúncios de 0% para 100%, com campanha e anúncio atribuídos',
        'Edição de páginas em WordPress com Oxygen e leads das landing pages direto no CRM, com UTM, GA4, validação de CNPJ e teste A/B',
        'Automações com agentes de IA via n8n nos fluxos internos da empresa, dashboards em tempo real no Notion, monitoramento de uptime e alertas proativos',
      ],
    },
    {
      company: 'Zosia AI', role: 'Desenvolvedor Full Stack Jr',
      period: 'Desde Out 2025', current: true, year: '2025',
      chips: ['FastAPI', 'RAG', 'PGVector', 'NestJS', 'Angular 17', 'Playwright'],
      highlights: [
        'Pipeline RAG em produção com embeddings e busca semântica via PGVector para respostas contextualizadas',
        'Arquitetura de fallback garantindo continuidade do serviço mesmo em caso de falha no LLM',
        'Cobertura E2E do pipeline completo de IA com Playwright, validando comportamento real em produção',
      ],
    },
    {
      company: 'Freelancer', role: 'Desenvolvedor Full Stack',
      period: 'Jun 2024 a Nov 2025', year: '2024',
      chips: ['React', 'Cloudflare · DNS', 'Pipedrive', 'GTM · GA4'],
      highlights: [
        'Criação de sites e aplicações responsivas do zero para clientes de pequenas empresas',
        'Integração com o CRM Pipedrive: leads do site criados automaticamente como negócios no CRM',
        'Deploy na Cloudflare, com configuração de domínios e de todos os registros DNS, variáveis de ambiente e estratégia de branches',
      ],
    },
    {
      company: 'Trem do Corcovado', role: 'Agente de Bilheteria e Pagamentos',
      period: 'Dez 2022 a Jul 2024', year: '2022',
      chips: ['Trilíngue', 'Banco de Dados', 'Pagamentos'],
      highlights: [
        'Operação do sistema de bilheteria e banco de dados de pagamentos, garantindo a integridade das transações em ambiente de alto fluxo no Corcovado',
        'Comunicação trilíngue (português, inglês e espanhol) e boa relação em equipe em um ambiente internacional de alto volume',
      ],
    },
  ],
  en: [
    {
      company: 'Neocoder', role: 'Web Developer',
      period: 'Since Apr 2026', current: true, year: '2026',
      chips: ['n8n', 'Make.com', 'Pipedrive', 'Meta Lead Ads', 'GA4', 'WordPress · Oxygen', 'Uptime'],
      highlights: [
        'Connected Meta Lead Ads to Pipedrive via Make.com: ad-form lead capture from 0% to 100%, with campaign and ad attribution',
        'WordPress page editing with Oxygen and landing-page leads routed straight to the CRM, with UTM, GA4, CNPJ validation and A/B testing',
        'AI agent automations via n8n in internal company workflows, real-time Notion dashboards, uptime monitoring and proactive alerts',
      ],
    },
    {
      company: 'Zosia AI', role: 'Full Stack Developer Jr',
      period: 'Since Oct 2025', current: true, year: '2025',
      chips: ['FastAPI', 'RAG', 'PGVector', 'NestJS', 'Angular 17', 'Playwright'],
      highlights: [
        'Production RAG pipeline with embeddings and semantic search via PGVector for contextualized responses',
        'Fallback architecture ensuring service continuity even on LLM failure',
        'Full E2E coverage of the AI pipeline with Playwright, validating real production behavior',
      ],
    },
    {
      company: 'Freelancer', role: 'Full Stack Developer',
      period: 'Jun 2024 to Nov 2025', year: '2024',
      chips: ['React', 'Cloudflare · DNS', 'Pipedrive', 'GTM · GA4'],
      highlights: [
        'Built responsive sites and applications from scratch for small business clients',
        'Pipedrive CRM integration: site leads automatically created as CRM deals',
        'Deploys on Cloudflare, including domain setup and all DNS records, environment variables, and branching strategy',
      ],
    },
    {
      company: 'Trem do Corcovado', role: 'Box Office & Payments Agent',
      period: 'Dec 2022 to Jul 2024', year: '2022',
      chips: ['Trilingual', 'Database', 'Payments'],
      highlights: [
        'Operated the box office system and payments database, ensuring transaction integrity in a high-volume environment at Corcovado',
        'Trilingual communication (Portuguese, English, and Spanish) and strong teamwork in a high-volume international environment',
      ],
    },
  ],
};
