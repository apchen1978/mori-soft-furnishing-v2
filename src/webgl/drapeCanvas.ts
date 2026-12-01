// Interactive Architectural Curtain Pleat Wave & Ceiling Track Wireframe Canvas
// Renders a tactile S-fold curtain geometry diagram that gently responds to pointer movement,
// pauses offscreen, and renders a crisp static frame under prefers-reduced-motion.
export function initDrapeCanvas(canvas: HTMLCanvasElement | null): () => void {
  if (!canvas) return () => {};
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const prefersReduced = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  let phase = 0.6;
  let pointerBias = 0;
  let targetBias = 0;
  let rafId = 0;
  let isVisible = true;
  let disposed = false;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  };

  const parent = canvas.parentElement;
  const onPointerMove = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    targetBias = ((e.clientX - rect.left) / rect.width - 0.5) * 1.4;
  };
  const onPointerLeave = () => {
    targetBias = 0;
  };

  const drawFrame = () => {
    resize();
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const isDark =
      document.documentElement.getAttribute('data-theme') === 'dark';
    const strokeTrack = isDark
      ? 'rgba(239, 243, 241, 0.34)'
      : 'rgba(17, 22, 20, 0.28)';
    const strokeMain = isDark
      ? 'rgba(239, 243, 241, 0.22)'
      : 'rgba(17, 22, 20, 0.2)';
    const strokeAccent = isDark
      ? 'rgba(116, 160, 124, 0.78)'
      : 'rgba(61, 87, 64, 0.75)';

    if (!prefersReduced) {
      phase += 0.011;
      pointerBias += (targetBias - pointerBias) * 0.06;
    }

    const lineW = Math.max(1, w / 460);
    const startX = w * 0.1;
    const endX = w * 0.92;
    const trackYTop = h * 0.22;
    const trackYSlope = -h * 0.09;
    const drapeHeight = h * 0.44;
    const folds = 6;
    const steps = 84;

    // Recessed architectural double ceiling track
    ctx.lineWidth = lineW * 1.15;
    ctx.strokeStyle = strokeTrack;
    for (let rail = 0; rail < 2; rail++) {
      const yOff = rail * (h * 0.022);
      ctx.beginPath();
      ctx.moveTo(startX - w * 0.04, trackYTop + yOff);
      ctx.lineTo(endX + w * 0.04, trackYTop + trackYSlope + yOff);
      ctx.stroke();
    }

    // Horizontal translucent S-fold contour ribbons (back sheer + front linen drape)
    const layers = [
      { depth: 0.72, amp: h * 0.036, yShift: h * 0.02, color: strokeMain, rows: 5 },
      { depth: 1.0, amp: h * 0.055, yShift: 0, color: strokeAccent, rows: 7 },
    ];

    for (const layer of layers) {
      ctx.lineWidth = lineW;
      ctx.strokeStyle = layer.color;

      for (let r = 0; r < layer.rows; r++) {
        const vRatio = r / (layer.rows - 1);
        ctx.beginPath();
        for (let s = 0; s <= steps; s++) {
          const u = s / steps;
          const baseX = startX + (endX - startX) * u;
          const baseY = trackYTop + trackYSlope * u + layer.yShift;
          const sway =
            Math.sin(u * Math.PI * folds + phase * layer.depth + vRatio * 0.6) *
            layer.amp *
            (0.65 + vRatio * 0.55);
          const drift =
            Math.sin(phase * 0.7 + u * 2.2) *
            (w * 0.014) *
            vRatio +
            pointerBias * (w * 0.028) * vRatio;
          const px = baseX + drift;
          const py = baseY + vRatio * drapeHeight + sway;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    }

    // Vertical structural pleat drop lines on front linen layer
    ctx.lineWidth = lineW * 0.9;
    const verticals = 19;
    for (let v = 0; v <= verticals; v++) {
      const u = v / verticals;
      ctx.strokeStyle = v % 3 === 0 ? strokeAccent : strokeMain;
      ctx.beginPath();
      for (let r = 0; r <= 12; r++) {
        const vRatio = r / 12;
        const baseX = startX + (endX - startX) * u;
        const baseY = trackYTop + trackYSlope * u;
        const sway =
          Math.sin(u * Math.PI * folds + phase + vRatio * 0.6) *
          (h * 0.055) *
          (0.65 + vRatio * 0.55);
        const drift =
          Math.sin(phase * 0.7 + u * 2.2) * (w * 0.014) * vRatio +
          pointerBias * (w * 0.028) * vRatio;
        const px = baseX + drift;
        const py = baseY + vRatio * drapeHeight + sway;
        if (r === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  };

  const loop = () => {
    if (disposed) return;
    if (!isVisible || document.hidden) {
      rafId = 0;
      return;
    }
    drawFrame();
    if (!prefersReduced) {
      rafId = requestAnimationFrame(loop);
    } else {
      rafId = 0;
    }
  };

  const schedule = () => {
    if (!disposed && !rafId && isVisible && !document.hidden) {
      rafId = requestAnimationFrame(loop);
    }
  };

  const onVisibility = () => {
    if (!document.hidden) schedule();
  };

  // Re-render static frame on theme attribute changes when reduced motion is enabled
  const themeObserver = new MutationObserver(() => {
    if (prefersReduced) drawFrame();
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });

  let io: IntersectionObserver | null = null;
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
        if (isVisible) schedule();
      },
      { threshold: 0.01 }
    );
    io.observe(canvas);
  }

  parent?.addEventListener('pointermove', onPointerMove, { passive: true });
  parent?.addEventListener('pointerleave', onPointerLeave, { passive: true });
  window.addEventListener('resize', () => {
    resize();
    if (prefersReduced) drawFrame();
  });
  document.addEventListener('visibilitychange', onVisibility);
  resize();
  schedule();

  return () => {
    disposed = true;
    if (rafId) cancelAnimationFrame(rafId);
    io?.disconnect();
    themeObserver.disconnect();
    parent?.removeEventListener('pointermove', onPointerMove);
    parent?.removeEventListener('pointerleave', onPointerLeave);
    document.removeEventListener('visibilitychange', onVisibility);
  };
}
