import { useEffect, useRef, useState } from 'react';
import { gsap, prefersReduced } from '../lib/motion';

/**
 * The first thing anyone sees. It exists to cover the moment where the hero
 * image, the fonts and the canvas are all still arriving, and to make that
 * moment feel deliberate.
 *
 * The counter is tied to real progress -- it waits on window load -- but it
 * is floored at a minimum duration and ceilinged at a maximum. A loader
 * that blinks past in 80ms looks broken, and one that waits on a slow
 * third-party asset looks worse.
 */
export default function Loader({ onDone }) {
  const rootRef = useRef(null);
  const barRef = useRef(null);
  const [count, setCount] = useState(0);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const MIN = 900;
    const MAX = 4200;
    const started = performance.now();
    let loaded = document.readyState === 'complete';
    const onLoad = () => { loaded = true; };
    window.addEventListener('load', onLoad);

    let raf = 0;
    let shown = 0;
    let lastFrame = started;

    const finish = () => {
      const root = rootRef.current;
      if (!root) { setGone(true); onDone?.(); return; }

      if (prefersReduced()) {
        setGone(true);
        onDone?.();
        return;
      }

      // Lift away as a panel rather than a fade: a fade reveals a page that
      // was always there, a wipe reads as the page arriving.
      gsap.to(root, {
        yPercent: -100,
        duration: 0.9,
        ease: 'power4.inOut',
        onComplete: () => { setGone(true); onDone?.(); },
      });
    };

    const tick = (now) => {
      const t = now ?? performance.now();
      const elapsed = t - started;
      // Progress eases toward 100 and only crosses it once the page is
      // genuinely loaded or we have waited long enough.
      const allowed = loaded || elapsed > MAX ? 100 : 92;
      const target = Math.min(allowed, (elapsed / MIN) * 100);

      // Eased in real time, not per frame. A per-frame lerp looks right at
      // 60fps and stalls at 2 -- which is exactly what a background tab or
      // a machine in low-power mode gives you, and the loader would then
      // sit there counting while the page behind it was long since ready.
      const dt = Math.min(0.25, Math.max(0, (t - lastFrame) / 1000));
      lastFrame = t;
      shown += (target - shown) * (1 - Math.exp(-dt * 7));

      setCount(Math.round(shown));
      if (barRef.current) barRef.current.style.transform = `scaleX(${shown / 100})`;

      if ((shown > 99.4 && elapsed > MIN) || elapsed > MAX + 800) {
        setCount(100);
        if (barRef.current) barRef.current.style.transform = 'scaleX(1)';
        window.setTimeout(finish, 160);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('load', onLoad);
    };
  }, [onDone]);

  if (gone) return null;

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-obsidian-deep"
      role="status"
      aria-live="polite"
      aria-label="Loading"
    >
      <div className="flex flex-col items-center gap-10 px-6">
        <svg viewBox="0 0 120 54" className="h-12 w-auto text-aether" aria-hidden="true">
          <g fill="currentColor">
            <path d="M60 6c-9 0-17 5-22 12 7-4 15-6 22-6s15 2 22 6c-5-7-13-12-22-12Z" opacity=".95" />
            <path d="M60 20c-12 0-23 5-31 13 9-5 20-8 31-8s22 3 31 8c-8-8-19-13-31-13Z" opacity=".65" />
            <path d="M60 34c-14 0-27 5-37 13 11-5 24-8 37-8s26 3 37 8c-10-8-23-13-37-13Z" opacity=".35" />
          </g>
        </svg>

        <div className="w-56 sm:w-72">
          <div className="h-px w-full overflow-hidden bg-white/10">
            <div
              ref={barRef}
              className="h-full w-full origin-left bg-gold"
              style={{ transform: 'scaleX(0)' }}
            />
          </div>
          <div className="mt-4 flex items-baseline justify-between font-mono text-[11px] uppercase tracking-[0.3em] text-white/40">
            <span>Humo Racing</span>
            <span className="tabular-nums text-white/70">{String(count).padStart(3, '0')}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
