import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initHeroCanvas } from './webgl/heroCanvas';
import DemoContact from './components/DemoContact';
import { initDrapeCanvas } from './webgl/drapeCanvas';
import {
  assetPath,
  BRIEF_ROOMS,
  FABRIC_TONES,
  PROCESS_STEPS,
  SHOWCASE_STAGES,
  TRADE_PRINCIPLES,
  type ToneId,
} from './data/moriContent';
import { SpaceBriefDrawer } from './components/SpaceBriefDrawer';

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [tone, setTone] = useState<ToneId>('moss');
  const [webglActive, setWebglActive] = useState<boolean>(false);
  const [activeStage, setActiveStage] = useState<number>(0);
  const [captionTransitioning, setCaptionTransitioning] =
    useState<boolean>(false);
  const [splitPct, setSplitPct] = useState<number>(52);
  const [splitAnimate, setSplitAnimate] = useState<boolean>(false);
  const [briefOpen, setBriefOpen] = useState<boolean>(false);
  const [briefRoom, setBriefRoom] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const heroCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drapeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroStageRef = useRef<HTMLDivElement | null>(null);
  const tiltWrapRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const showcaseRef = useRef<HTMLElement | null>(null);
  const frameRefs = useRef<(HTMLElement | null)[]>([]);
  const bentoGridRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef<boolean>(false);
  const stageIdxRef = useRef<number>(0);
  const stageTimerRef = useRef<number | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;
    const isDesktop = window.matchMedia('(min-width: 769px)').matches;
    const hasFinePointer = window.matchMedia(
      '(hover: hover) and (pointer: fine)'
    ).matches;

    const heroGl = initHeroCanvas(heroCanvasRef.current);
    setWebglActive(heroGl.active);
    const cleanupDrape = initDrapeCanvas(drapeCanvasRef.current);

    let lenis: InstanceType<typeof Lenis> | null = null;
    let lenisTicker: ((time: number) => void) | null = null;

    // Smooth wheel scrolling only on desktop without reduced-motion so mobile keeps native momentum
    if (!prefersReduced && isDesktop) {
      lenis = new Lenis({
        duration: 1.0,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });
      lenis.on('scroll', ScrollTrigger.update);
      lenisTicker = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(lenisTicker);
      gsap.ticker.lagSmoothing(0);
    }

    // Subtle tactile spring tilt on Hero visual stage (desktop fine pointer only)
    let targetRotX = 0;
    let targetRotY = 0;
    let curRotX = 0;
    let curRotY = 0;
    let velX = 0;
    let velY = 0;
    let tiltTicker: (() => void) | null = null;

    const heroStage = heroStageRef.current;
    const onHeroMove = (e: PointerEvent) => {
      if (!heroStage) return;
      const rect = heroStage.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      targetRotY = nx * 7;
      targetRotX = -ny * 5;
    };
    const onHeroLeave = () => {
      targetRotX = 0;
      targetRotY = 0;
    };

    if (heroStage && tiltWrapRef.current && !prefersReduced && hasFinePointer) {
      heroStage.addEventListener('pointermove', onHeroMove);
      heroStage.addEventListener('pointerleave', onHeroLeave);
      tiltTicker = () => {
        const ax = (targetRotX - curRotX) * 0.08;
        const ay = (targetRotY - curRotY) * 0.08;
        velX = (velX + ax) * 0.82;
        velY = (velY + ay) * 0.82;
        curRotX += velX;
        curRotY += velY;
        if (tiltWrapRef.current) {
          tiltWrapRef.current.style.transform = `rotateX(${curRotX.toFixed(2)}deg) rotateY(${curRotY.toFixed(2)}deg)`;
        }
        if (shadowRef.current) {
          shadowRef.current.style.transform = `translateX(${(-curRotY * 1.6).toFixed(1)}px)`;
        }
      };
      gsap.ticker.add(tiltTicker);
    }

    const gsapCtx = gsap.context(() => {
      if (prefersReduced) return;

      const frames = frameRefs.current.filter(
        (el): el is HTMLElement => el !== null
      );

      // Desktop pinned full-bleed wipe showcase; mobile stays swipe/tap friendly with zero scroll trap
      if (isDesktop && showcaseRef.current && frames.length === 4) {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: showcaseRef.current,
            start: 'top top',
            end: '+=260%',
            pin: true,
            scrub: 0.6,
            onUpdate: (self: { progress: number }) => {
              const t = self.progress * 3.5;
              let nextIdx = 0;
              if (t >= 3.02) nextIdx = 3;
              else if (t >= 2.0) nextIdx = 2;
              else if (t >= 0.96) nextIdx = 1;

              if (nextIdx !== stageIdxRef.current) {
                stageIdxRef.current = nextIdx;
                setCaptionTransitioning(true);
                if (stageTimerRef.current !== null) {
                  window.clearTimeout(stageTimerRef.current);
                }
                stageTimerRef.current = window.setTimeout(() => {
                  stageTimerRef.current = null;
                  setActiveStage(nextIdx);
                  setCaptionTransitioning(false);
                }, 90);
              }
            },
          },
        });

        const wipeStarts = [0.25, 1.3, 2.35];
        frames.forEach((frame, i) => {
          if (i === 0) return;
          tl.fromTo(
            frame,
            { clipPath: 'inset(0 0 0 100%)' },
            { clipPath: 'inset(0 0 0 0%)', ease: 'none', duration: 0.8 },
            wipeStarts[i - 1]
          );
        });
        tl.set({}, {}, 3.5);
      }

      if (bentoGridRef.current) {
        gsap.from('.reveal-tile', {
          y: 22,
          opacity: 0,
          duration: 0.6,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: bentoGridRef.current,
            start: 'top 84%',
            once: true,
          },
        });
      }
    });

    return () => {
      if (stageTimerRef.current !== null) {
        window.clearTimeout(stageTimerRef.current);
        stageTimerRef.current = null;
      }
      heroGl.cleanup();
      cleanupDrape();
      gsapCtx.revert();
      if (tiltTicker) gsap.ticker.remove(tiltTicker);
      if (lenisTicker) gsap.ticker.remove(lenisTicker);
      lenis?.destroy();
      heroStage?.removeEventListener('pointermove', onHeroMove);
      heroStage?.removeEventListener('pointerleave', onHeroLeave);
    };
  }, []);

  const selectStage = (idx: number) => {
    stageIdxRef.current = idx;
    setCaptionTransitioning(true);
    if (stageTimerRef.current !== null) {
      window.clearTimeout(stageTimerRef.current);
    }
    stageTimerRef.current = window.setTimeout(() => {
      stageTimerRef.current = null;
      setActiveStage(idx);
      setCaptionTransitioning(false);
    }, 90);

    frameRefs.current.forEach((frame, i) => {
      if (!frame) return;
      frame.style.clipPath =
        i <= idx ? 'inset(0 0 0 0%)' : 'inset(0 0 0 100%)';
    });
  };

  const updateSplit = (pct: number, animate: boolean) => {
    const clamped = Math.max(0, Math.min(100, pct));
    setSplitAnimate(animate);
    setSplitPct(clamped);
  };

  const handleCompPointerDown = (e: {
    currentTarget: HTMLDivElement;
    pointerId: number;
    clientX: number;
  }) => {
    isDraggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    updateSplit(((e.clientX - rect.left) / rect.width) * 100, false);
  };

  const handleCompPointerMove = (e: {
    currentTarget: HTMLDivElement;
    clientX: number;
  }) => {
    if (!isDraggingRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    updateSplit(((e.clientX - rect.left) / rect.width) * 100, false);
  };

  const handleCompPointerUp = () => {
    isDraggingRef.current = false;
  };

  const openBrief = (room?: string) => {
    setBriefRoom(room ?? null);
    setBriefOpen(true);
    setMobileMenuOpen(false);
  };

  const activeToneMeta =
    FABRIC_TONES.find((t) => t.id === tone) ?? FABRIC_TONES[0];

  const lightModeState =
    splitPct >= 82 ? 'day' : splitPct <= 18 ? 'night' : 'balanced';

  return (
    <>
      <div className="grain-overlay" aria-hidden="true" />

      {/* Top Bar Contract: Brand wordmark — 4 concise single-line nav links — Theme + 1 primary CTA */}
      <header className="site-header">
        <div className="container header-inner">
          <a href="#hero" className="brand-lockup" aria-label="MORI 首頁">
            <svg
              className="brand-mark"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M4 5H20M6.5 5V18.5M12 5V18.5M17.5 5V18.5"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path
                d="M6.5 18.5C8 17.2 10.5 17.2 12 18.5C13.5 19.8 16 19.8 17.5 18.5"
                stroke="var(--accent)"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
            <span className="brand-wordmark">MORI</span>
          </a>

          <nav className="header-nav" aria-label="主導覽">
            <a href="#showcase" className="nav-link">
              空間
            </a>
            <a href="#light" className="nav-link">
              光影
            </a>
            <a href="#craft" className="nav-link">
              工藝
            </a>
            <a href="#principles" className="nav-link">
              觀點
            </a>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="icon-btn"
              aria-label={theme === 'light' ? '切換深色模式' : '切換淺色模式'}
              title={theme === 'light' ? '切換深色模式' : '切換淺色模式'}
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            >
              {theme === 'light' ? (
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              ) : (
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle
                    cx="12"
                    cy="12"
                    r="4.5"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M12 2.5V4.5M12 19.5V21.5M2.5 12H4.5M19.5 12H21.5M5.3 5.3L6.7 6.7M17.3 17.3L18.7 18.7M5.3 18.7L6.7 17.3M17.3 6.7L18.7 5.3"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              )}
            </button>

            <button
              type="button"
              className="btn btn-primary btn-header"
              onClick={() => openBrief()}
            >
              空間需求
            </button>

            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              aria-label="開啟導覽選單"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                {mobileMenuOpen ? (
                  <path
                    d="M18 6L6 18M6 6L18 18"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                  />
                ) : (
                  <path
                    d="M4 8H20M4 16H20"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                  />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile concise drop-down navigation */}
        <nav
          className="mobile-nav-drawer"
          aria-label="行動版導覽"
          hidden={!mobileMenuOpen}
        >
          <a
            href="#showcase"
            className="mobile-nav-link"
            onClick={() => setMobileMenuOpen(false)}
          >
            空間光影
          </a>
          <a
            href="#light"
            className="mobile-nav-link"
            onClick={() => setMobileMenuOpen(false)}
          >
            日夜遮光對比
          </a>
          <a
            href="#craft"
            className="mobile-nav-link"
            onClick={() => setMobileMenuOpen(false)}
          >
            服務與織品工藝
          </a>
          <a
            href="#principles"
            className="mobile-nav-link"
            onClick={() => setMobileMenuOpen(false)}
          >
            流程與貿易觀點
          </a>
        </nav>
      </header>

      <main>
        {/* SECTION 1: Asymmetric Split Hero with WebGL Textile Contour + Graceful CSS Fallback */}
        <section
          id="hero"
          className={`hero${webglActive ? ' has-webgl' : ' is-fallback'}`}
        >
          <div className="hero-fallback-bg" aria-hidden="true" />
          <canvas
            ref={heroCanvasRef}
            className="hero-canvas"
            aria-hidden="true"
            hidden={!webglActive}
          />

          <div className="container hero-grid">
            <div className="hero-copy">
              <p className="journey-pill">第 1 步 · 客人看到</p>
              <p className="meta-line">窗簾與軟裝規劃 · 虛構品牌概念示範</p>
              <h1 className="hero-title">
                讓光，成為家的
                <br />
                第一層軟裝。
              </h1>
              <p className="hero-sub">
                從窗邊開始，為你的生活留下一種剛好的安靜。我們以採光、動線與居住習慣為起點，整合窗簾與日常織品配置。
              </p>

              <div className="hero-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => openBrief()}
                >
                  整理空間需求
                </button>
                <a href="#showcase" className="btn btn-ghost">
                  探索空間光影
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M7 7L17 17M17 17H9M17 17V9"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </a>
              </div>
            </div>

            <div className="hero-stage" ref={heroStageRef}>
              <div className="stage-tilt-wrap" ref={tiltWrapRef}>
                <figure className="hero-frame">
                  <img
                    src={assetPath('assets/mori/hero-living-room.webp')}
                    alt="深綠亞麻窗簾與白紗簾搭配的現代住宅客廳"
                    className="hero-photo"
                    data-tone={tone}
                    width={1600}
                    height={900}
                    decoding="async"
                  />
                </figure>
              </div>
              <div className="stage-shadow" ref={shadowRef} aria-hidden="true" />

              <div
                className="tone-bar"
                role="radiogroup"
                aria-label="切換布料色調氛圍"
              >
                {FABRIC_TONES.map((item) => {
                  const isActive = tone === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      className={`tone-btn${isActive ? ' is-active' : ''}`}
                      onClick={() => setTone(item.id)}
                    >
                      <span
                        className="tone-dot"
                        style={{ backgroundColor: item.swatch }}
                        aria-hidden="true"
                      />
                      <span>{item.name}</span>
                    </button>
                  );
                })}
              </div>
              <p className="tone-caption" aria-live="polite">
                {activeToneMeta.note}
              </p>
            </div>
          </div>
        </section>

        {/* SECTION 2: Pinned Full-Bleed 4-Stage Environmental Showcase */}
        <section id="showcase" ref={showcaseRef} className="showcase-pin">
          <div className="showcase-viewport">
            <div className="showcase-frames">
              {SHOWCASE_STAGES.map((stage, i) => (
                <figure
                  key={stage.src}
                  ref={(el) => {
                    frameRefs.current[i] = el;
                  }}
                  className={`showcase-frame${i === 0 ? ' is-active' : ''}`}
                >
                  <img
                    src={stage.src}
                    alt={stage.alt}
                    className="showcase-img"
                    loading={i === 0 ? 'eager' : 'lazy'}
                    decoding="async"
                  />
                </figure>
              ))}
            </div>

            <div className="showcase-hud">
              <div
                className={`showcase-caption${
                  captionTransitioning ? ' is-transitioning' : ''
                }`}
              >
                <p className="showcase-meta">
                  {SHOWCASE_STAGES[activeStage].label} · 情境示意
                </p>
                <h2 className="caption-title">
                  {SHOWCASE_STAGES[activeStage].title}
                </h2>
                <p className="caption-sub">
                  {SHOWCASE_STAGES[activeStage].sub}
                </p>
              </div>

              <div
                className="showcase-controls"
                role="tablist"
                aria-label="切換空間光影情境"
              >
                {SHOWCASE_STAGES.map((stage, i) => (
                  <button
                    key={stage.label}
                    type="button"
                    role="tab"
                    aria-selected={activeStage === i}
                    aria-label={stage.title}
                    className={`stage-dot${activeStage === i ? ' is-active' : ''}`}
                    onClick={() => selectStage(i)}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: Interactive Daylight Sheer vs. Blackout Comparison Slider */}
        <section id="light" className="light-section">
          <div className="container light-grid">
            <div
              className="comparison-wrap"
              onPointerDown={handleCompPointerDown}
              onPointerMove={handleCompPointerMove}
              onPointerUp={handleCompPointerUp}
              onPointerCancel={handleCompPointerUp}
            >
              {/* Underlying layer: Night / Blackout tranquility */}
              <div className="comparison-layer comparison-night">
                <img
                  src={assetPath('assets/mori/bedroom-curtains.webp')}
                  alt="夜間遮光狀態下的臥室深色布簾氛圍"
                  className="comparison-img"
                  loading="lazy"
                  decoding="async"
                />
              </div>

              {/* Clipped overlay: Daylight Sheer softness */}
              <div
                className="comparison-layer comparison-day"
                style={{
                  clipPath: `inset(0 ${100 - splitPct}% 0 0)`,
                  transition: splitAnimate
                    ? 'clip-path 360ms var(--ease-out)'
                    : 'none',
                }}
              >
                <img
                  src={assetPath('assets/mori/bedroom-curtains.webp')}
                  alt="晨光透過白紗簾柔和漫射的臥室採光氛圍"
                  className="comparison-img"
                  loading="lazy"
                  decoding="async"
                />
              </div>

              <div className="comparison-corner-labels" aria-hidden="true">
                <span>日照白紗</span>
                <span>夜間遮光</span>
              </div>

              <div
                className={`comparison-handle${
                  splitPct <= 3 || splitPct >= 97 ? ' is-edge' : ''
                }`}
                role="slider"
                tabIndex={0}
                aria-label="拖曳比較日照白紗與夜間遮光效果"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(splitPct)}
                style={{
                  left: `clamp(24px, ${splitPct}%, calc(100% - 24px))`,
                  transition: splitAnimate
                    ? 'left 360ms var(--ease-out)'
                    : 'none',
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft') updateSplit(splitPct - 10, true);
                  if (e.key === 'ArrowRight') updateSplit(splitPct + 10, true);
                }}
              >
                <div className="handle-line" />
                <div className="handle-knob">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M9 7L4 12L9 17M15 7L20 12L15 17"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
              </div>
            </div>

            <div className="light-copy">
              <p className="meta-line">光線層次互動 · 左右拖曳或點選切換</p>
              <h2 className="section-title">晨光微透，入夜全遮。</h2>
              <p className="section-sub">
                透過紗簾與遮光布的雙層比例，讓白天的窗景保留柔和漫射，夜晚則回到安靜不受干擾的睡眠節奏。
              </p>

              <div
                className="segmented-control"
                role="tablist"
                aria-label="快速切換採光狀態"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={lightModeState === 'day'}
                  className={`seg-btn${lightModeState === 'day' ? ' is-active' : ''}`}
                  onClick={() => updateSplit(100, true)}
                >
                  日照柔光
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={lightModeState === 'balanced'}
                  className={`seg-btn${
                    lightModeState === 'balanced' ? ' is-active' : ''
                  }`}
                  onClick={() => updateSplit(50, true)}
                >
                  雙層過渡
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={lightModeState === 'night'}
                  className={`seg-btn${
                    lightModeState === 'night' ? ' is-active' : ''
                  }`}
                  onClick={() => updateSplit(0, true)}
                >
                  夜間遮光
                </button>
              </div>

              <div className="light-notes">
                <div className="light-note-item">
                  <span className="note-heading">白紗濾光</span>
                  <span className="note-body">柔化直曬與眩光，維持隱私</span>
                </div>
                <div className="light-note-item">
                  <span className="note-heading">布簾收光</span>
                  <span className="note-body">貼合軌道與牆距，安定睡眠光線</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4: Asymmetric 3-Tile Editorial Bento + Architectural Drape Wireframe */}
        <section id="craft" className="bento-section">
          <div className="container">
            <div className="section-header-stack">
              <p className="meta-line">服務與材質邏輯</p>
              <h2 className="section-title">
                窗簾不是最後一道工序，
                <br />
                它決定空間如何呼吸。
              </h2>
            </div>

            <div className="bento-grid" ref={bentoGridRef}>
              <article className="bento-tile bento-tall reveal-tile">
                <img
                  src={assetPath('assets/mori/linen-detail.webp')}
                  alt="深綠、灰與白色亞麻窗簾布料細節"
                  className="bento-img"
                  loading="lazy"
                  decoding="async"
                />
                <div className="bento-footer">
                  <p className="bento-index">01 · 光線規劃</p>
                  <h3 className="bento-title">依朝向與日照選擇織法</h3>
                  <p className="bento-sub">
                    整合紗簾、遮光布與軌道系統，讓每個時段的光線落點都舒服。
                  </p>
                </div>
              </article>

              <article className="bento-tile bento-top reveal-tile">
                <img
                  src={assetPath('assets/mori/mori-interior.webp')}
                  alt="柔和採光下的現代居家窗簾空間"
                  className="bento-img"
                  loading="lazy"
                  decoding="async"
                />
                <div className="bento-footer">
                  <p className="bento-index">02 · 織品配置</p>
                  <h3 className="bento-title">可長久生活的觸感層次</h3>
                  <p className="bento-sub">
                    從窗簾延伸至地毯、抱枕與面料，不費力維護日常秩序。
                  </p>
                </div>
              </article>

              <article className="bento-tile bento-bottom reveal-tile">
                <canvas
                  ref={drapeCanvasRef}
                  className="drape-canvas"
                  aria-hidden="true"
                />
                <div className="bento-footer bento-footer-wireframe">
                  <div>
                    <p className="bento-index-dark">03 · 垂墜與軌道幾何</p>
                    <h3 className="bento-title">蛇形折度與隱藏軌道</h3>
                    <p className="bento-sub">
                      從布料墜度到窗盒留空，每處細節都在成就空間的安定感。
                    </p>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* SECTION 5: Process + Evidence-First Trade Intelligence Architecture */}
        <section id="process" className="editorial-band">
          <div className="container split-ledger">
            <div className="ledger-intro">
              <p className="meta-line">服務流程</p>
              <h2 className="section-title">
                一個舒服的家，
                <br />
                從理解生活開始。
              </h2>
              <p className="section-sub">
                不是套用風格模板，而是先找出你想保留的光線、收納動線與休息方式。
              </p>
            </div>

            <ol className="ledger-list">
              {PROCESS_STEPS.map((step) => (
                <li key={step.num} className="ledger-row">
                  <span className="ledger-num">{step.num}</span>
                  <div className="ledger-content">
                    <h3>{step.title}</h3>
                    <p>{step.desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="principles" className="principles-band">
          <div className="container">
            <div className="principles-head">
              <div>
                <p className="meta-line">
                  貿易觀點 · 內部架構預覽（示範用途）
                </p>
                <h2 className="section-title">
                  好的選擇，值得留下
                  <br />
                  可追溯的理由。
                </h2>
              </div>
              <div className="principles-lead">
                <p>
                  從材質來源、產品資料到提案版本，MORI
                  以 evidence-first 的作業思維整理跨境採購與本地空間需求。
                </p>
                <p className="principles-boundary">
                  本區僅為架構展示，不提供線上報價、下單、付款、表單送出或外部資料傳送；任何商業承諾皆須經人工現場確認。
                </p>
              </div>
            </div>

            <div className="principles-rows">
              {TRADE_PRINCIPLES.map((item) => (
                <article key={item.num} className="principle-item">
                  <span className="ledger-num">{item.num}</span>
                  <h3 className="principle-title">{item.title}</h3>
                  <p className="principle-desc">{item.desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 6: Interactive Space Brief Entry Band (Replaces Dummy Form & Fake Contact) */}
        <section id="brief" className="brief-band">
          <div className="container brief-band-grid">
            <div>
              <p className="meta-line">
                諮詢前整理 · 約 2 分鐘 · 不蒐集或傳送資料
              </p>
              <h2 className="section-title">
                先把你想要的光，
                <br />
                整理成一份可談的需求。
              </h2>
              <p className="section-sub">
                從下方直接點選你想規劃的空間，開啟需求整理面板並複製摘要。此站為虛構品牌教學示範，未啟用線上收件與通訊連結。
              </p>
            </div>

            <div className="brief-quick-panel">
              <span className="brief-quick-label">選擇空間快速開始</span>
              <div className="brief-quick-grid">
                {BRIEF_ROOMS.map((rm) => (
                  <button
                    key={rm}
                    type="button"
                    className="quick-room-btn"
                    onClick={() => openBrief(rm)}
                  >
                    <span>{rm}</span>
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M7 17L17 7M17 7H9M17 7V15"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="btn btn-primary btn-full"
                onClick={() => openBrief()}
              >
                開啟完整空間需求 Brief
              </button>
              <DemoContact
                label="加 LINE 聯絡我們"
                note="示範：這裡可接店家的 LINE 官方帳號或智慧客服；按鈕不會真的送出任何東西。"
              />
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span className="footer-brand">MORI</span>
          <span className="footer-tag">
            窗簾與軟裝規劃 · 虛構品牌教學示範頁
          </span>
          <span className="footer-note">
            無外部表單送出 · 無聯絡帳號綁定
          </span>
        </div>
      </footer>

      <SpaceBriefDrawer
        open={briefOpen}
        initialRoom={briefRoom}
        onClose={() => setBriefOpen(false)}
      />
    </>
  );
}
