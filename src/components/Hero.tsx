import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLang } from '../contexts/LanguageContext';
import { useT } from '../i18n';
import { createHeroScene, type Frame, type HeroScene } from './heroScene';

const POSTER = '/video/projetos-capa.jpg';
const FADE_START = 0.82;
const FADE_END = 0.98;
const HEADLINE_RISE_END = 0.45;
const HEADLINE_MAX_RISE = 64;
const COMPACT = '(max-width: 768px), (max-height: 500px), (max-width: 1100px) and (orientation: portrait)';

/* ── Corner-pin math  ────────────────────── */
function adj(m: number[]): number[] {
  return [
    m[4]*m[8]-m[5]*m[7], m[2]*m[7]-m[1]*m[8], m[1]*m[5]-m[2]*m[4],
    m[5]*m[6]-m[3]*m[8], m[0]*m[8]-m[2]*m[6], m[2]*m[3]-m[0]*m[5],
    m[3]*m[7]-m[4]*m[6], m[1]*m[6]-m[0]*m[7], m[0]*m[4]-m[1]*m[3],
  ];
}
function multmm(a: number[], b: number[]): number[] {
  const c = new Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    let v = 0;
    for (let k = 0; k < 3; k++) v += a[3*i+k] * b[3*k+j];
    c[3*i+j] = v;
  }
  return c;
}
function multmv(m: number[], v: number[]): number[] {
  return [m[0]*v[0]+m[1]*v[1]+m[2]*v[2], m[3]*v[0]+m[4]*v[1]+m[5]*v[2], m[6]*v[0]+m[7]*v[1]+m[8]*v[2]];
}
function basisToPoints(x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, x4: number, y4: number): number[] {
  const m = [x1, x2, x3, y1, y2, y3, 1, 1, 1];
  const v = multmv(adj(m), [x4, y4, 1]);
  return multmm(m, [v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]]);
}
function cornerPin(srcW: number, srcH: number, dst: [number, number][]): string {
  const [tl, tr, br, bl] = dst;
  const s = basisToPoints(0, 0, srcW, 0, srcW, srcH, 0, srcH);
  const d = basisToPoints(tl[0], tl[1], tr[0], tr[1], br[0], br[1], bl[0], bl[1]);
  const h = multmm(d, adj(s));
  const scale = h[8] !== 0 ? h[8] : 1;
  const n = h.map(v => v / scale);
  const mat = [n[0], n[3], 0, n[6], n[1], n[4], 0, n[7], 0, 0, 1, 0, n[2], n[5], 0, n[8]];
  return 'matrix3d(' + mat.map(v => v.toFixed(8)).join(',') + ')';
}

const clamp01 = (v: number) => Math.min(Math.max(v, 0), 1);
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Hero preso à tela enquanto a rolagem move a câmera em volta do computador 3D
 * (heroScene.ts). Um layout só: a área livre entre o título e os textos de baixo
 * é medida, e a câmera enquadra o computador dentro dela em qualquer tela. */
export default function Hero() {
  const { lang } = useLang();
  const t = useT();

  const trackRef    = useRef<HTMLDivElement>(null);
  const stageRef    = useRef<HTMLDivElement>(null);
  const canvasRef   = useRef<HTMLCanvasElement>(null);
  const pinRef      = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLDivElement>(null);
  const infoRef     = useRef<HTMLDivElement>(null);
  const barRef      = useRef<HTMLDivElement>(null);
  const clockRef    = useRef<HTMLSpanElement>(null);
  const videoRef    = useRef<HTMLVideoElement>(null);

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');

  /* ── Full-video lightbox: Esc to close, lock background scroll ────────── */
  useEffect(() => {
    if (!lightboxOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setLightboxOpen(false); };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [lightboxOpen]);

  /* ── Clock ──────────────────────────────────────────────────────────────── */
  useEffect(() => {
    const el = clockRef.current;
    if (!el) return;
    const tick = () => {
      el.textContent = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  /* ── Cena 3D ────────────────────────────────────────────────────────────── */
  useEffect(() => {
    const track = trackRef.current, stage = stageRef.current, canvas = canvasRef.current, video = videoRef.current;
    const pin = pinRef.current, headline = headlineRef.current, info = infoRef.current, bar = barRef.current;
    if (!track || !stage || !canvas || !video || !pin || !headline || !info) return;

    // play() logo de início: no iOS é isso que faz o vídeo baixar. Se o navegador
    // bloquear (modo de economia), a capa continua na tela do computador.
    video.defaultMuted = true; video.muted = true;
    video.src = '/video/projetos.mp4';
    video.play().catch(() => {});

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let scene: HeroScene;
    try {
      scene = createHeroScene({ canvas, video, poster: POSTER, reduced, onReady: () => setState('ready'), onFail: () => setState('failed') });
    } catch { setState('failed'); return; }

    const compactMq = window.matchMedia(COMPACT);
    let W = 0, H = 0, compact = false, start: Frame, end: Frame;
    const measure = () => {
      W = stage.clientWidth; H = stage.clientHeight; compact = compactMq.matches;
      const title = headline.offsetTop + headline.offsetHeight, foot = info.offsetTop;
      const top = Math.min(title - H * 0.012, H * 0.6), bottom = compact ? foot - 6 : H * 0.985;
      const area = Math.max(bottom - top, H * 0.28);
      start = { cx: W / 2, cy: bottom - area / 2, w: W * (compact ? 0.92 : 0.6), h: area };
      end = compact
        ? { cx: W / 2, cy: bottom - area / 2 - area * 0.04, w: W * 0.97, h: area * 0.8 }
        : { cx: W / 2, cy: H * 0.46, w: W * 0.8, h: H * 0.7 };
      scene.resize(W, H);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage); ro.observe(headline); ro.observe(info);

    let raf = 0, last = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = (now - (last || now)) / 1000; last = now;
      const span = track.offsetHeight - H;
      const progress = span <= 0 ? 0 : clamp01(-track.getBoundingClientRect().top / span);
      const corners = scene.render(progress, start, end, dt);
      if (corners) pin.style.transform = cornerPin(1920, 1080, corners);
      if (bar) bar.style.width = progress * 100 + '%';
      // no celular o computador nunca passa por cima dos textos, então eles ficam
      const fade = compact ? 1 : 1 - clamp01((progress - FADE_START) / (FADE_END - FADE_START));
      headline.style.opacity = info.style.opacity = String(fade);
      headline.style.transform = compact ? '' : `translateY(${(-easeInOutCubic(Math.min(progress / HEADLINE_RISE_END, 1)) * HEADLINE_MAX_RISE).toFixed(1)}px)`;
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } video.play().catch(() => {}); }
      else { cancelAnimationFrame(raf); raf = 0; video.pause(); }
    });
    io.observe(track);

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') scene.point((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    };
    const onOut = () => scene.point(0, 0);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onOut);
    return () => {
      cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); scene.dispose();
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onOut);
    };
  }, []);

  const lightbox = lightboxOpen ? createPortal(
    <div className="hero-lightbox-backdrop" onClick={() => setLightboxOpen(false)}>
      <button
        type="button"
        className="hero-lightbox-close"
        onClick={() => setLightboxOpen(false)}
        aria-label={lang === 'pt' ? 'Fechar vídeo' : 'Close video'}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
        </svg>
      </button>
      <video
        className="hero-lightbox-video"
        src="/video/projetos.mp4"
        controls
        autoPlay
        playsInline
        onClick={e => e.stopPropagation()}
      />
    </div>,
    document.body
  ) : null;

  return (
    <>
      <div ref={trackRef} id="hero-track" className="hero-track">
        <div ref={stageRef} className="hero-stage">
          <div ref={headlineRef} className="hero-headline">
            <h1>
              <span>{lang === 'pt' ? 'Sistemas que' : 'Systems that'}</span>
              <span>{lang === 'pt' ? 'se resolvem' : 'run themselves'}</span>
            </h1>
          </div>

          <canvas ref={canvasRef} className="hero-canvas" aria-hidden="true" style={{ opacity: state === 'ready' ? 1 : 0 }} />
          {state === 'failed' && <img className="hero-fallback" src="/computador/computador.webp" alt="" />}

          {/* Área clicável exatamente em cima da tela do computador */}
          <div
            ref={pinRef}
            className="hero-video-trigger"
            style={state === 'failed' ? { width: '100%', height: '100%' } : undefined}
            role="button"
            tabIndex={0}
            aria-label={lang === 'pt' ? 'Assistir ao vídeo completo' : 'Watch the full video'}
            onClick={() => setLightboxOpen(true)}
            onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setLightboxOpen(true); } }}
          >
            {/* fica transparente: quem mostra o vídeo é a tela do modelo 3D */}
            <video ref={videoRef} preload="auto" muted loop playsInline aria-hidden="true" />
            <span className="hero-play-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
            </span>
          </div>

          <div ref={infoRef} className="hero-info">
            <div className="hero-hud">
              <span>Felippe Ximenes</span>
              <span>Rio de Janeiro, BR · <span ref={clockRef}>--:--</span> BRT</span>
              <span className="hero-badge">{t.hero.badge}</span>
            </div>
            <p className="hero-tagline">{t.hero.sub}</p>
          </div>

          <div ref={barRef} className="hero-bar" />
        </div>
      </div>
      {lightbox}
    </>
  );
}
