import { useLang } from './contexts/LanguageContext';

const T = {
  nav: {
    items: {
      pt: ['Sobre', 'Trabalhos', 'Serviços', 'Experiência'],
      en: ['About', 'Work', 'Services', 'Experience'],
    },
    cta: { pt: 'Fale comigo', en: 'Contact me' },
  },
  hero: {
    badge: { pt: 'Disponível para projetos', en: 'Available for projects' },
    heading: {
      pt: 'Cuido do produto inteiro, do back-end aos agentes de IA, e entrego funcionando em produção.',
      en: 'I take care of the whole product, from the back-end to the AI agents, and deliver it running in production.',
    },
    sub: {
      pt: 'Full-stack e IA aplicada: construo desde APIs na AWS até pipelines de RAG que já estão rodando em produção.',
      en: 'Full-stack and applied AI: I build everything from AWS APIs to RAG pipelines already running in production.',
    },
  },
  sobre: {
    lede: {
      pt: 'Prefiro ver o produto funcionar de verdade a parecer sofisticado no papel. É isso que me move, do back-end aos agentes de IA.',
      en: "I'd rather see the product actually work than look sophisticated on paper. That's what drives me, from the back-end to the AI agents.",
    },
    bio: {
      pt: 'Sou desenvolvedor full-stack com foco em engenharia de IA. Trabalho com TypeScript, Python, React e infraestrutura AWS, construindo desde APIs serverless até pipelines de RAG e agentes que realmente entram em produção.',
      en: "I'm a full-stack developer focused on AI engineering. I work with TypeScript, Python, React and AWS infrastructure, building everything from serverless APIs to RAG pipelines and agents that actually make it into production.",
    },
    yearsSuffix:    { pt: 'anos de experiência', en: 'years of experience' },
    languages:      { pt: 'Português · Inglês · Espanhol', en: 'Portuguese · English · Spanish' },
    factRole:       { pt: 'Papel', en: 'Role' },
    factFocus:      { pt: 'Foco', en: 'Focus' },
    factExperience: { pt: 'Experiência', en: 'Experience' },
    factLanguages:  { pt: 'Idiomas', en: 'Languages' },
    factBase:       { pt: 'Base', en: 'Based in' },
    downloadCV:    { pt: 'Baixar currículo', en: 'Download resume' },
    shakeAsk:      { pt: 'Ativar e sacudir o celular', en: 'Turn on and shake your phone' },
    shakeHint:     { pt: 'Sacuda o celular', en: 'Shake your phone' },
    city:          { pt: 'Rio de Janeiro, Brasil', en: 'Rio de Janeiro, Brazil' },
  },
  projects: {
    label:    { pt: 'O que já construí',    en: "What I've built" },
    heading:  { pt: 'Projetos em destaque', en: 'Featured projects' },
    count:    { pt: 'projetos',             en: 'projects' },
    open:     { pt: 'Ver projeto ↗',        en: 'View project ↗' },
    details:  { pt: 'Ver detalhes',         en: 'View details' },
    close:    { pt: 'Fechar',               en: 'Close' },
    screen:   { pt: 'Tela do projeto',      en: 'Screenshot of' },
    ghost:    { pt: 'Projetos',             en: 'Projects' },
    viewAll:  { pt: 'Todos os projetos ↗',  en: 'All projects ↗' },
  },
  services: {
    label:         { pt: 'O que faço', en: 'What I do' },
    headingNormal: { pt: 'Construo o produto inteiro: do back-end aos agentes de IA que fazem a diferença de verdade.', en: 'I build the whole product: from back-end to the AI agents that make the real difference.' },
    available:     { pt: 'Disponível para projetos', en: 'Available for projects' },
  },
  experience: {
    label:   { pt: 'Experiência', en: 'Experience' },
    heading: { pt: 'Onde apliquei o que sei, do atendimento multilíngue a pipelines de IA em produção.', en: 'Where I put my skills, from multilingual service to AI pipelines in production.' },
    current: { pt: 'atual',       en: 'current' },
  },
  footer: {
    label:    { pt: 'Tem um projeto em movimento?',           en: 'Got a project in motion?' },
    ctaLine1: { pt: 'Vamos conversar,',       en: "Let's talk," },
    ctaLine2: { pt: 'e eu cuido do resto.',   en: "I'll handle the rest." },
    contactStart: { pt: 'Comece uma conversa', en: 'Start a conversation' },
    contactBased: { pt: 'Onde estou',          en: 'Based in' },
    formName:        { pt: 'Nome completo', en: 'Full name' },
    formNamePh:      { pt: 'Seu nome',      en: 'Your name' },
    formEmail:       { pt: 'E-mail',        en: 'Email address' },
    formEmailPh:     { pt: 'voce@email.com', en: 'you@email.com' },
    formMessage:     { pt: 'Como posso ajudar?', en: 'How can I help?' },
    formMessagePh:   { pt: 'Conte um pouco sobre o projeto…', en: 'Tell me about your project…' },
    formSubmit:      { pt: 'Enviar mensagem', en: 'Send message' },
    formSending:     { pt: 'Enviando…',      en: 'Sending…' },
    formSuccess:     { pt: 'Mensagem enviada. Respondo em breve!', en: 'Message sent. I’ll get back to you soon!' },
    formError:       { pt: 'Não consegui enviar. Tente de novo ou use o e-mail direto.', en: 'Couldn’t send it. Please try again or use the direct email.' },
    formThanks:      { pt: 'Obrigado pelo contato!', en: 'Thanks for reaching out!' },
    formSendAnother: { pt: 'Enviar outra mensagem', en: 'Send another message' },
    navItems: {
      pt: ['Sobre', 'Trabalhos', 'Serviços', 'Experiência'],
      en: ['About', 'Work', 'Services', 'Experience'],
    },
    copyright: { pt: 'Rio de Janeiro, Brasil', en: 'Rio de Janeiro, Brazil' },
  },
};

export function useT() {
  const { lang } = useLang();
  const p = <V,>(o: { pt: V; en: V }): V => o[lang];
  return {
    nav:        { items: T.nav.items[lang], cta: p(T.nav.cta) },
    hero:       { badge: p(T.hero.badge), heading: p(T.hero.heading), sub: p(T.hero.sub) },
    sobre:      {
      lede: p(T.sobre.lede), bio: p(T.sobre.bio), yearsSuffix: p(T.sobre.yearsSuffix),
      languages: p(T.sobre.languages),
      factRole: p(T.sobre.factRole), factFocus: p(T.sobre.factFocus), factExperience: p(T.sobre.factExperience),
      factLanguages: p(T.sobre.factLanguages), factBase: p(T.sobre.factBase),
      downloadCV: p(T.sobre.downloadCV), shakeAsk: p(T.sobre.shakeAsk), shakeHint: p(T.sobre.shakeHint), city: p(T.sobre.city),
    },
    projects:   { label: p(T.projects.label), heading: p(T.projects.heading), count: p(T.projects.count), open: p(T.projects.open), details: p(T.projects.details), close: p(T.projects.close), screen: p(T.projects.screen), ghost: p(T.projects.ghost), viewAll: p(T.projects.viewAll) },
    services:   { label: p(T.services.label), headingNormal: p(T.services.headingNormal), available: p(T.services.available) },
    experience: { label: p(T.experience.label), heading: p(T.experience.heading), current: p(T.experience.current) },
    footer:     {
      label: p(T.footer.label), ctaLine1: p(T.footer.ctaLine1), ctaLine2: p(T.footer.ctaLine2),
      navItems: T.footer.navItems[lang], copyright: p(T.footer.copyright),
      contactStart: p(T.footer.contactStart), contactBased: p(T.footer.contactBased),
      formName: p(T.footer.formName), formNamePh: p(T.footer.formNamePh),
      formEmail: p(T.footer.formEmail), formEmailPh: p(T.footer.formEmailPh), formMessage: p(T.footer.formMessage),
      formMessagePh: p(T.footer.formMessagePh), formSubmit: p(T.footer.formSubmit), formSending: p(T.footer.formSending),
      formSuccess: p(T.footer.formSuccess), formError: p(T.footer.formError),
      formThanks: p(T.footer.formThanks), formSendAnother: p(T.footer.formSendAnother),
    },
  };
}
