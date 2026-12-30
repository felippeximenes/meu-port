import { useEffect, useRef, useState } from 'react';
import { useLang } from '../contexts/LanguageContext';
import { useT } from '../i18n';
import { RESUME, experiences, services } from '../data';
import { useReveal } from '../hooks/useReveal';
import { useGhostParallax } from '../hooks/useGhostParallax';
import { useMagnetic } from '../hooks/useMagnetic';
import SplitHeading from './SplitHeading';
import type { Badge as BadgeScene } from './badgeScene';

function DownloadIcon() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" style={{ flexShrink: 0 }}>
      <path d="M12 4v11m0 0 4-4m-4 4-4-4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 18v1.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V18" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

type MotionAsk = { requestPermission?: () => Promise<'granted' | 'denied'> };

function ShakeIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <rect x="8" y="4" width="8" height="16" rx="2" />
      <path d="M4.5 9v6M1.5 10.5v3M19.5 9v6M22.5 10.5v3" />
    </svg>
  );
}

/* Crachá 3D: canvas do tamanho da seção inteira, por cima do texto mas sem
   bloquear cliques. A imagem da arte só aparece se o navegador não tiver WebGL. */
function Badge({ section }: { section: React.RefObject<HTMLElement> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  /* Sacudir, só em tela de toque. Se o sensor já responde (Android), aparece só a
     dica ("hint"); se está bloqueado (iPhone), a permissão é pedida quando a pessoa
     toca no crachá ("ask"), porque o sistema exige um toque. */
  const [shake, setShake] = useState<'off' | 'ask' | 'hint'>('off');
  const t = useT().sobre;

  useEffect(() => {
    const sec = section.current, canvas = canvasRef.current, slot = slotRef.current;
    if (!sec || !canvas || !slot) return;
    let dispose: (() => void) | undefined, dead = false;
    let scene: BadgeScene | undefined;
    const ask = async (e: MouseEvent) => {
      const el = e.target as Element;
      if (el.closest('a, button') || !(scene?.tapped(e) || el.closest('.sobre-shake'))) return;
      sec.removeEventListener('click', ask);
      try {
        await (DeviceMotionEvent as unknown as MotionAsk).requestPermission?.();
      } catch { /* recusado: o crachá segue funcionando no toque */ }
      /* com a permissão, o sensor começa a responder e a dica muda para "sacuda" */
      if (!dead) setShake(s => (s === 'ask' ? 'off' : s));
    };
    // carrega logo depois da página, para já estar pendurado quando a seção aparecer
    const start = () => {
      if (dead) return;
      import('./badgeScene').then(({ createBadge }) => {
        if (dead) return;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        scene = createBadge({ canvas, section: sec, slot, reduced, onReady: () => setState('ready'), onFail: () => setState('failed') });
        dispose = scene.dispose;
        const touch = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
        if (!touch || reduced || typeof DeviceMotionEvent === 'undefined') return;
        let live = false;
        scene.listenMotion(() => { live = true; setShake('hint'); }, () => { window.setTimeout(() => setShake('off'), 900); });
        if ((DeviceMotionEvent as unknown as MotionAsk).requestPermission) window.setTimeout(() => {
          if (live || dead) return;
          setShake('ask');
          sec.addEventListener('click', ask);
        }, 1500);
      }).catch(() => { if (!dead) setState('failed'); });
    };
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });
    return () => { dead = true; window.removeEventListener('load', start); sec.removeEventListener('click', ask); dispose?.(); };
  }, [section]);

  return (
    <>
      <div ref={slotRef} className="sobre-badge-slot" role="img" aria-label="Felippe Ximenes, Full-Stack & AI Engineer">
        {state === 'failed' && <img src="/cracha/frente.webp" alt="" />}
      </div>
      {state === 'ready' && shake !== 'off' && <p className="sobre-shake"><ShakeIcon />{shake === 'ask' ? t.shakeAsk : t.shakeHint}</p>}
      <canvas ref={canvasRef} className="sobre-badge-canvas" aria-hidden="true" style={{ visibility: state === 'ready' ? 'visible' : 'hidden' }} />
    </>
  );
}

export default function SobreSection() {
  const { lang } = useLang();
  const t = useT();
  const sectionRef = useRef<HTMLElement>(null);
  const revealRef = useReveal<HTMLDivElement>();
  const ghostRef = useGhostParallax<HTMLParagraphElement>('left');
  const { ref: cvRef, onMouseMove: handleCvMove, onMouseLeave: handleCvLeave } = useMagnetic<HTMLAnchorElement>();

  const expList = experiences[lang];
  const startYear = Number(expList[expList.length - 1].year);
  const yearsActive = new Date().getFullYear() - startYear;
  const currentCompany = expList[0].company;
  const focusAreas = services[lang].map(s => s.title).join(' · ');
  const roleConnector = lang === 'pt' ? 'na' : 'at';

  const facts = [
    { label: t.sobre.factRole, value: `Full-Stack & AI Engineer ${roleConnector} ${currentCompany}` },
    { label: t.sobre.factFocus, value: focusAreas },
    { label: t.sobre.factExperience, value: `${yearsActive}+ ${t.sobre.yearsSuffix}` },
    { label: t.sobre.factLanguages, value: t.sobre.languages },
    { label: t.sobre.factBase, value: t.sobre.city },
  ];

  return (
    <section id="sobre" ref={sectionRef} className="sobre">
      <div ref={revealRef} className="sobre-stage">
        <div className="sobre-main">
          <SplitHeading key={lang} text={t.hero.heading} className="sobre-heading" />
          <div data-reveal="" className="sobre-lede">
            <span aria-hidden="true" />
            <SplitHeading key={lang + '-lede'} as="p" text={t.sobre.lede} />
          </div>
          <div data-reveal="" className="sobre-bio">
            <p>{t.sobre.bio}</p>
            <a
              ref={cvRef}
              href={RESUME[lang]}
              target="_blank"
              rel="noopener"
              data-cta=""
              className="magnetic-cta sobre-cv"
              onMouseMove={handleCvMove}
              onMouseLeave={handleCvLeave}
            >
              <DownloadIcon />
              {t.sobre.downloadCV}
            </a>
          </div>
        </div>

        <Badge section={sectionRef} />

        {/* Ficha: valores reais vindos de data.ts */}
        <dl data-reveal="" className="sobre-facts">
          {facts.map(f => (
            <div key={f.label}>
              <dt>{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Palavra fantasma: desliza de leve com a rolagem */}
      <p ref={ghostRef} aria-hidden="true" className="sobre-ghost">Sobre</p>
    </section>
  );
}
