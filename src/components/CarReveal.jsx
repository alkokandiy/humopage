import { useEffect, useRef, useState } from 'react';

/**
 * The car under covers, revealed by the cursor.
 *
 * A render of a car the team actually built deserves more than sitting in a
 * box. It is shown dulled, as though under a dust sheet, and the pointer
 * wipes the sheet away: a soft brush with a tail, which heals shut behind
 * you the way water closes over a stone.
 *
 * Everything is one 2D canvas and a CSS filter, so there is no WebGL, no
 * shader and no library in the bundle. The reveal is an alpha mask: the
 * colour image is drawn, then composited down to wherever the mask is
 * opaque. Each frame the mask is faded a little, which is what makes the
 * trail close again.
 *
 * Anyone who cannot or does not want to chase it with a pointer -- a touch
 * screen, a keyboard, reduced motion -- gets the full car instead, and the
 * button turns it on for everyone else.
 */
export default function CarReveal({ src, fallback, alt, className = '' }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const [shown, setShown] = useState(false);
  const [ready, setReady] = useState(false);
  const [interactive, setInteractive] = useState(true);
  const state = useRef({
    pointer: null, last: null, openness: 0, raf: 0,
  });
  // Read inside the animation loop. If the effect depended on these, every
  // click would tear the whole thing down and build it again: a new mask
  // canvas, the image loaded afresh, and a visible stutter for a state
  // change that the loop can simply read.
  const shownRef = useRef(shown);
  const interactiveRef = useRef(interactive);
  useEffect(() => { shownRef.current = shown; }, [shown]);
  useEffect(() => { interactiveRef.current = interactive; }, [interactive]);

  // A pointer that cannot hover, or a stated preference for less motion,
  // should not be made to hunt for the picture.
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const coarse = window.matchMedia('(hover: none), (pointer: coarse)');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    const settle = () => {
      const off = coarse.matches || still.matches;
      setInteractive(!off);
      if (off) setShown(true);
    };
    settle();
    coarse.addEventListener?.('change', settle);
    still.addEventListener?.('change', settle);
    return () => {
      coarse.removeEventListener?.('change', settle);
      still.removeEventListener?.('change', settle);
    };
  }, []);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const ctx = canvas.getContext('2d');
    const mask = document.createElement('canvas');
    const mctx = mask.getContext('2d');
    const img = new Image();
    img.decoding = 'async';
    let alive = true;

    const size = () => {
      const r = wrap.getBoundingClientRect();
      // Two device pixels is already past what the eye resolves here, and
      // a 3x canvas on a phone costs more than the effect is worth.
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(r.width * dpr));
      const h = Math.max(1, Math.round(r.height * dpr));
      // Both canvases, every time either is wrong. Checking only the
      // visible one left a freshly created mask at its default 300x150, so
      // the reveal came out as a hard rectangle in the top left corner.
      if (canvas.width !== w || canvas.height !== h
          || mask.width !== w || mask.height !== h) {
        canvas.width = mask.width = w;
        canvas.height = mask.height = h;
      }
      return dpr;
    };

    let dpr = size();
    const ro = new ResizeObserver(() => { dpr = size(); });
    ro.observe(wrap);

    img.onload = () => { if (alive) setReady(true); };
    img.onerror = () => { if (alive && fallback) img.src = fallback; };
    img.src = src;

    const onMove = (e) => {
      const r = wrap.getBoundingClientRect();
      state.current.pointer = {
        x: (e.clientX - r.left) * dpr,
        y: (e.clientY - r.top) * dpr,
      };
    };
    const onLeave = () => { state.current.pointer = null; state.current.last = null; };
    wrap.addEventListener('pointermove', onMove);
    wrap.addEventListener('pointerleave', onLeave);

    const frame = () => {
      if (!alive) return;
      state.current.raf = requestAnimationFrame(frame);
      const s = state.current;
      const W = canvas.width, H = canvas.height;
      if (!W || !H) return;

      // The whole mask dims slightly every frame, so a wiped patch closes
      // over a second or so instead of staying scratched open for good.
      mctx.globalCompositeOperation = 'destination-out';
      mctx.fillStyle = 'rgba(0,0,0,0.045)';
      mctx.fillRect(0, 0, W, H);
      mctx.globalCompositeOperation = 'source-over';

      const want = shownRef.current ? 1 : 0;
      s.openness += (want - s.openness) * 0.08;
      if (s.openness > 0.002) {
        mctx.fillStyle = `rgba(255,255,255,${Math.min(1, s.openness)})`;
        mctx.fillRect(0, 0, W, H);
      }

      if (interactiveRef.current && s.pointer) {
        const p = s.pointer;
        const q = s.last || p;
        const dx = p.x - q.x, dy = p.y - q.y;
        const dist = Math.hypot(dx, dy);
        // Moving fast leaves a wider wake, and the path is filled in so a
        // quick flick does not come out as a dotted line.
        const base = Math.min(W, H) * 0.16;
        const r = base * (1 + Math.min(1.1, dist / (base * 2)) * 0.5);
        const steps = Math.max(1, Math.ceil(dist / (r * 0.28)));
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const x = q.x + dx * t, y = q.y + dy * t;
          const wobble = Math.sin((Date.now() / 420) + i) * r * 0.06;
          const g = mctx.createRadialGradient(x, y, 0, x, y, r + wobble);
          g.addColorStop(0, 'rgba(255,255,255,0.55)');
          g.addColorStop(0.45, 'rgba(255,255,255,0.28)');
          g.addColorStop(1, 'rgba(255,255,255,0)');
          mctx.fillStyle = g;
          mctx.beginPath();
          mctx.arc(x, y, r + wobble, 0, Math.PI * 2);
          mctx.fill();
        }
        s.last = p;
      }

      ctx.clearRect(0, 0, W, H);
      if (img.complete && img.naturalWidth) {
        // cover, so the car fills the frame at any aspect ratio
        const ir = img.naturalWidth / img.naturalHeight;
        const cr = W / H;
        let dw = W, dh = H, ox = 0, oy = 0;
        if (ir > cr) { dw = H * ir; ox = (W - dw) / 2; }
        else { dh = W / ir; oy = (H - dh) / 2; }
        ctx.drawImage(img, ox, oy, dw, dh);
        ctx.globalCompositeOperation = 'destination-in';
        ctx.drawImage(mask, 0, 0);
        ctx.globalCompositeOperation = 'source-over';
      }
    };
    state.current.raf = requestAnimationFrame(frame);

    return () => {
      alive = false;
      cancelAnimationFrame(state.current.raf);
      ro.disconnect();
      wrap.removeEventListener('pointermove', onMove);
      wrap.removeEventListener('pointerleave', onLeave);
    };
  }, [src, fallback]);

  return (
    <div className={`relative ${className}`}>
      <div
        ref={wrapRef}
        className="relative w-full overflow-hidden rounded-lg bg-ink/50"
        style={{ aspectRatio: '16 / 9', touchAction: 'pan-y' }}
      >
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover"
          style={{ filter: 'grayscale(1) brightness(0.32) contrast(1.15)' }}
        />
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 h-full w-full"
          style={{ pointerEvents: 'none' }}
        />
        {interactive && !shown && ready && (
          <span className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-[11px] uppercase tracking-[0.2em] text-white/35">
            move to uncover
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={() => setShown((v) => !v)}
        aria-pressed={shown}
        className="btn-gold mt-5 w-full sm:w-auto"
      >
        {shown ? 'COVER IT AGAIN' : 'SHOW THE FULL CAR'}
      </button>
    </div>
  );
}
