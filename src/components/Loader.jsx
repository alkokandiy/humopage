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
    // Ready means the page has loaded AND the 3D car has drawn its first
    // frame, so the loader never lifts onto an empty hero. Without WebGL there
    // is no car to wait for.
    let pageLoaded = document.readyState === 'complete';
    let carReady = (() => {
      try {
        const c = document.createElement('canvas');
        return !(c.getContext('webgl2') || c.getContext('webgl'));
      } catch { return true; }
    })();
    let loaded = pageLoaded && carReady;
    const onLoad = () => { pageLoaded = true; loaded = pageLoaded && carReady; };
    const onCar = () => { carReady = true; loaded = pageLoaded && carReady; };
    window.addEventListener('load', onLoad);
    window.addEventListener('humo:car-ready', onCar);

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
      let done = false;
      const end = () => { if (done) return; done = true; setGone(true); onDone?.(); };
      gsap.to(root, { yPercent: -100, duration: 0.9, ease: 'power4.inOut', onComplete: end });
      // A loader must never be able to trap the page. If animation frames
      // stall -- a background tab, a throttled embed -- the tween never
      // finishes, so a plain timer removes the loader regardless.
      window.setTimeout(end, 1400);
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
        window.clearTimeout(failsafe);
        window.setTimeout(finish, 160);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    // The progress loop runs on animation frames too; if they never come,
    // finish on a timer.
    const failsafe = window.setTimeout(() => { cancelAnimationFrame(raf); finish(); }, MAX + 2500);

    return () => {
      window.clearTimeout(failsafe);
      cancelAnimationFrame(raf);
      window.removeEventListener('load', onLoad);
      window.removeEventListener('humo:car-ready', onCar);
    };
  }, [onDone]);

  if (gone) return null;

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-[200] flex flex-col justify-between bg-night p-5 sm:p-8 lg:p-12"
      role="status"
      aria-live="polite"
      aria-label="Loading"
    >
      <div className="flex items-center justify-between">
        <svg viewBox="0 0 120 54" className="h-6 w-auto text-signal" aria-hidden="true" fill="currentColor">
          <path d="M60 6c-9 0-17 5-22 12 7-4 15-6 22-6s15 2 22 6c-5-7-13-12-22-12Z" />
          <path d="M60 20c-12 0-23 5-31 13 9-5 20-8 31-8s22 3 31 8c-8-8-19-13-31-13Z" opacity=".7" />
          <path d="M60 34c-14 0-27 5-37 13 11-5 24-8 37-8s26 3 37 8c-10-8-23-13-37-13Z" opacity=".4" />
        </svg>
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-paper-40">HUMO-01</span>
      </div>

      <div>
        <div className="flex items-end justify-between">
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-paper-40">Bringing the car out</span>
          <span className="display tabular-nums text-[22vw] leading-[0.78] text-paper sm:text-[13vw]">
            {String(count).padStart(3, '0')}
          </span>
        </div>
        <div className="mt-6 h-px w-full overflow-hidden bg-paper-12">
          <div ref={barRef} className="h-full w-full origin-left bg-paper" style={{ transform: 'scaleX(0)' }} />
        </div>
      </div>
    </div>
  );
}
