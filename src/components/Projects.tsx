import { useEffect, useRef, useState } from 'react';
import { useLang } from '../contexts/LanguageContext';
import { useT } from '../i18n';
import { projects, GITHUB } from '../data';
import { useGhostParallax } from '../hooks/useGhostParallax';
import SplitHeading from './SplitHeading';

type Project = (typeof projects)['pt'][number];

const REDUCED = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const STACKED = '(max-width: 1024px)'; /* mesma medida do index.css */

/* Imagem do projeto com o vídeo por cima. O vídeo só carrega quando o painel abre. */
function Media({ p, active, alt }: { p: Project; active: boolean; alt: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [lit, setLit] = useState(false); /* o fogo só baixa na primeira vez que o painel abre */
  useEffect(() => { if (active) setLit(true); }, [active]);
  const src = p.scene ?? p.video;
  useEffect(() => {
    const v = ref.current;
    if (!v || !src || REDUCED) return;
    v.muted = true;
    if (active) { if (!v.src) v.src = src; v.play().catch(() => {}); }
    else v.pause();
  }, [active, src]);
  return (
    <div className="proj-media" data-align={p.align}>
      <img src={p.img} alt={alt} loading="lazy" decoding="async" />
      <video ref={ref} data-ready={ready ? '' : undefined} muted loop playsInline preload="none" aria-hidden="true" onPlaying={() => setReady(true)} />
      {p.fx === 'fire' && lit && <img className="proj-fire" src={REDUCED ? '/fx/fogo-faixa-parado.webp' : '/fx/fogo-faixa.webp'} alt="" aria-hidden="true" />}
    </div>
  );
}

function Tags({ p }: { p: Project }) {
  return <ul className="proj-tags">{p.tags.map(tag => <li key={tag}>{tag}</li>)}</ul>;
}

export default function Projects() {
  const { lang } = useLang();
  const t = useT().projects;
  const items = projects[lang];
  const [open, setOpen] = useState(0);
  const [inView, setInView] = useState(false);
  const [detail, setDetail] = useState<Project | null>(null);
  const panels = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const hover = useRef(0);
  const ghostRef = useGhostParallax<HTMLParagraphElement>('right');

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.1 });
    if (panels.current) io.observe(panels.current);
    return () => { io.disconnect(); clearTimeout(hover.current); };
  }, []);

  useEffect(() => { if (detail && !dialog.current?.open) dialog.current?.showModal(); }, [detail]);

  const stacked = () => window.matchMedia(STACKED).matches;

  const choose = (i: number) => {
    clearTimeout(hover.current);
    setOpen(i);
    const el = panels.current;
    if (!el || !stacked()) return;
    /* A faixa aberta acima vai fechar e puxar a página: leva a rolagem para onde a nova vai ficar */
    const tab = el.querySelector<HTMLElement>('.proj-tab')!.offsetHeight;
    const top = el.getBoundingClientRect().top + window.scrollY + i * (tab + 6) - 84;
    window.scrollTo({ top, behavior: REDUCED ? 'auto' : 'smooth' });
  };

  /* pequena espera para não abrir todos os painéis no caminho do mouse */
  const onEnter = (i: number) => (e: React.PointerEvent) => {
    clearTimeout(hover.current);
    if (e.pointerType !== 'mouse' || stacked()) return;
    hover.current = window.setTimeout(() => setOpen(i), 90);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!(e.target as HTMLElement).matches('.proj-tab')) return;
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const i = (open + step + items.length) % items.length;
    panels.current?.querySelectorAll<HTMLElement>('.proj-tab')[i].focus({ preventScroll: true });
    choose(i);
  };

  return (
    <section id="trabalho" className="proj">
      <header className="proj-head">
        <div>
          <span className="proj-mono">{t.label}</span>
          <SplitHeading key={lang} text={t.heading} />
        </div>
        <span className="proj-mono">{String(items.length).padStart(2, '0')} {t.count}</span>
      </header>

      <div className="proj-wrap">
        <div
          ref={panels} className="proj-panels" style={{ '--n': items.length } as React.CSSProperties}
          onKeyDown={onKeyDown} onPointerLeave={() => clearTimeout(hover.current)}
        >
          {items.map((p, i) => {
            const on = open === i;
            return (
              <article key={p.n} className="proj-item" data-on={on ? '' : undefined} onPointerEnter={onEnter(i)}>
                <button type="button" className="proj-tab" aria-expanded={on} aria-controls={`proj-${p.n}`} onClick={() => choose(i)}>
                  <span>{p.n}</span><strong>{p.name}</strong>
                </button>
                <div className="proj-body" id={`proj-${p.n}`}>
                  <Media p={p} active={inView && on} alt={`${t.screen} ${p.name}`} />
                  <div className="proj-info">
                    <h3>{p.name}</h3>
                    <div><p>{p.curto}</p><Tags p={p} /></div>
                    <div className="proj-actions">
                      <a href={p.href} target="_blank" rel="noopener">{t.open}</a>
                      <button type="button" onClick={() => setDetail(p)}>{t.details}</button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      <p className="proj-all"><a href={GITHUB} target="_blank" rel="noopener">{t.viewAll}</a></p>

      <p ref={ghostRef} aria-hidden="true" className="proj-ghost">{t.ghost}</p>

      <dialog
        ref={dialog} className="proj-dialog" aria-label={detail?.name} onClose={() => setDetail(null)}
        onClick={e => { if (e.target === dialog.current) dialog.current?.close(); }}
      >
        {detail && (
          <div>
            <button type="button" className="proj-close" aria-label={t.close} onClick={() => dialog.current?.close()}>×</button>
            <span className="proj-mono">{detail.n}</span>
            <h3>{detail.name}</h3>
            <Tags p={detail} />
            <p>{detail.desc}</p>
            <a href={detail.href} target="_blank" rel="noopener">{detail.site} ↗</a>
          </div>
        )}
      </dialog>
    </section>
  );
}
