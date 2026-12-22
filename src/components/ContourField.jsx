import { useEffect, useRef } from 'react';
import { prefersReduced } from '../lib/motion';

/**
 * The background the whole site sits on: slow topographic contours that
 * drift, bend around the pointer, and never repeat.
 *
 * Each line is a sum of three sine waves at incommensurable frequencies, so
 * the pattern has no visible period -- a single sine reads as wallpaper
 * within a few seconds. The pointer adds a gaussian bulge, which is what
 * makes the page feel like it notices you rather than merely playing a
 * loop behind the text.
 *
 * Drawn on one canvas at a capped device pixel ratio. At rest it costs
 * about a millisecond a frame on a laptop, and it stops entirely when the
 * section scrolls out of view or the tab is hidden.
 */
export default function ContourField({ className = '', lines = 26, opacity = 0.5 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    const still = prefersReduced();
    const state = { w: 0, h: 0, dpr: 1, t: 0, px: 0.5, py: 0.5, tx: 0.5, ty: 0.5 };

    // Fixed per-line character, generated once. Regenerating these per frame
    // would make the field shimmer instead of drift.
    const seeds = Array.from({ length: lines }, (_, i) => ({
      a1: 18 + ((i * 37) % 26),
      a2: 9 + ((i * 53) % 15),
      a3: 5 + ((i * 29) % 9),
      f1: 0.0013 + ((i % 7) * 0.00021),
      f2: 0.0031 + ((i % 5) * 0.00043),
      f3: 0.0062 + ((i % 11) * 0.00017),
      p1: i * 0.7,
      p2: i * 1.9,
      p3: i * 0.37,
      s1: 0.00013 + (i % 4) * 0.000037,
      s2: -0.00021 + (i % 3) * 0.000041,
    }));

    const size = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(rect.width * dpr));
      const h = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      state.w = w;
      state.h = h;
      state.dpr = dpr;
    };

    const draw = (time) => {
      const { w, h } = state;
      if (!w || !h) return;

      state.px += (state.tx - state.px) * 0.05;
      state.py += (state.ty - state.py) * 0.05;

      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = Math.max(1, state.dpr * 0.75);

      const mx = state.px * w;
      const my = state.py * h;
      const reach = Math.min(w, h) * 0.42;
      const step = Math.max(6, Math.round(w / 180));

      for (let i = 0; i < lines; i += 1) {
        const s = seeds[i];
        const baseY = ((i + 0.5) / lines) * h * 1.12 - h * 0.06;

        // Lines fade toward the edges so the field has a centre of gravity
        // and does not read as a flat grid.
        const edge = 1 - Math.abs((i / (lines - 1)) * 2 - 1);
        ctx.strokeStyle = `rgba(126, 178, 230, ${(0.07 + edge * 0.11) * opacity})`;
        ctx.beginPath();

        for (let x = -step; x <= w + step; x += step) {
          const y =
            baseY +
            s.a1 * state.dpr * Math.sin(x * s.f1 + s.p1 + time * s.s1) +
            s.a2 * state.dpr * Math.sin(x * s.f2 + s.p2 + time * s.s2) +
            s.a3 * state.dpr * Math.sin(x * s.f3 + s.p3);

          // Gaussian bulge toward the pointer, strongest where it is.
          const dx = x - mx;
          const dy = y - my;
          const d2 = (dx * dx + dy * dy) / (reach * reach);
          const bulge = Math.exp(-d2) * 34 * state.dpr;
          const push = dy === 0 ? 0 : (dy / Math.abs(dy)) * bulge;

          if (x <= 0) ctx.moveTo(x, y + push);
          else ctx.lineTo(x, y + push);
        }
        ctx.stroke();
      }
    };

    let raf = 0;
    let running = true;
    const loop = (time) => {
      if (running) draw(time);
      raf = requestAnimationFrame(loop);
    };

    const onMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      state.tx = (e.clientX - rect.left) / Math.max(1, rect.width);
      state.ty = (e.clientY - rect.top) / Math.max(1, rect.height);
    };

    size();

    if (still) {
      draw(0);
      return undefined;
    }

    const ro = new ResizeObserver(size);
    ro.observe(canvas);
    window.addEventListener('pointermove', onMove, { passive: true });

    // Off-screen and hidden tabs stop costing anything.
    const io = new IntersectionObserver(
      ([entry]) => { running = entry.isIntersecting && !document.hidden; },
      { threshold: 0 },
    );
    io.observe(canvas);
    const onVis = () => { running = !document.hidden; };
    document.addEventListener('visibilitychange', onVis);

    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [lines, opacity]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}
