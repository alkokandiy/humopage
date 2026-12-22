import { useCallback, useEffect, useRef, useState } from 'react';
import { gsap, prefersReduced } from '../lib/motion';

/**
 * HUMO-01 under a car cover.
 *
 * The cover is not a grey rectangle. It is computed from the render itself:
 *
 *   1. The car is found by colour. The render's backdrop is a saturated blue
 *      grid; the car is dark, desaturated, or silver.
 *   2. That silhouette is blurred and re-thresholded into a looser, rounder
 *      blob -- the shape a fitted cover takes, bigger than the bodywork and
 *      softened over the thin parts.
 *   3. Blurs of the silhouette at two scales become a height field, so the
 *      fabric bulges where the car is and falls away at the edges.
 *   4. Hanging folds are added where the fabric drops to the floor, and
 *      fine creases across the top, then the whole field is lit as cloth.
 *
 * The cursor lifts the fabric back: soft, slightly lobed openings that
 * stretch in the direction of travel and settle shut again. The lifted edge
 * casts a shadow onto the car and catches the light along its rim. The
 * button pulls the whole cover off, nose first, with the fabric bunching at
 * the line where it is being drawn back.
 */

/* ---------------------------------------------------------- field maths */

function boxBlur(src, w, h, r, passes = 2) {
  if (r < 1) return src.slice();
  let a = src.slice();
  let b = new Float32Array(a.length);
  const norm = 1 / (2 * r + 1);
  for (let p = 0; p < passes; p += 1) {
    for (let y = 0; y < h; y += 1) {
      const row = y * w;
      let acc = 0;
      for (let x = -r; x <= r; x += 1) acc += a[row + Math.min(w - 1, Math.max(0, x))];
      for (let x = 0; x < w; x += 1) {
        b[row + x] = acc * norm;
        acc += a[row + Math.min(w - 1, x + r + 1)] - a[row + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < w; x += 1) {
      let acc = 0;
      for (let y = -r; y <= r; y += 1) acc += b[Math.min(h - 1, Math.max(0, y)) * w + x];
      for (let y = 0; y < h; y += 1) {
        a[y * w + x] = acc * norm;
        acc += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x];
      }
    }
  }
  return a;
}

const smooth = (e0, e1, x) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

function hash(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function vnoise(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function drawWings(x, cx, cy, s) {
  // The team mark, printed on the cover.
  x.save();
  x.translate(cx, cy);
  x.scale(s, s);
  x.translate(-60, -27);
  [
    'M60 6c-9 0-17 5-22 12 7-4 15-6 22-6s15 2 22 6c-5-7-13-12-22-12Z',
    'M60 20c-12 0-23 5-31 13 9-5 20-8 31-8s22 3 31 8c-8-8-19-13-31-13Z',
    'M60 34c-14 0-27 5-37 13 11-5 24-8 37-8s26 3 37 8c-10-8-23-13-37-13Z',
  ].forEach((d) => x.fill(new Path2D(d)));
  x.restore();
}

/** Build the cover image (RGBA, alpha = fabric) for a canvas of w x h. */
function buildCover(img, w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0, w, h);
  const src = x.getImageData(0, 0, w, h).data;
  const N = w * h;

  // 1. Where the car is.
  const car = new Float32Array(N);
  for (let i = 0; i < N; i += 1) {
    const r = src[i * 4] / 255;
    const g = src[i * 4 + 1] / 255;
    const b = src[i * 4 + 2] / 255;
    // By hue, not brightness. Sampled from the render: the floor and wall
    // sit at 211-218 degrees whether lit or in shadow; the teal bodywork at
    // 189-194; tyres, carbon, silver and the gold livery are neutral or warm.
    const mx = Math.max(r, g, b);
    const mn = Math.min(r, g, b);
    const chroma = mx - mn;
    let hue = 0;
    if (chroma > 1e-4) {
      if (mx === r) hue = 60 * (((g - b) / chroma) % 6);
      else if (mx === g) hue = 60 * ((b - r) / chroma + 2);
      else hue = 60 * ((r - g) / chroma + 4);
      if (hue < 0) hue += 360;
    }
    const neutral = 1 - smooth(0.06, 0.12, chroma);
    const notBlue = hue < 200 || hue > 250 ? 1 : 1 - smooth(200, 207, hue);
    car[i] = Math.max(neutral, notBlue);
  }
  const k = w / 1000;
  const core = boxBlur(car, w, h, Math.round(6 * k)).map((v) => smooth(0.42, 0.66, v));

  // 2. The cover's outline: looser than the car, softened over thin parts.
  const blob = boxBlur(core, w, h, Math.round(26 * k));
  let mask = blob.map((v) => smooth(0.06, 0.24, v));

  // A cover has no holes in it. The blue rims read as backdrop by colour, so
  // small enclosed pockets are filled. Large ones are floor showing between
  // the wheels and are left alone.
  {
    const label = new Int32Array(N).fill(-1);
    const solid = new Float32Array(N);
    const limit = N * 0.012;
    const stack = [];
    for (let s0 = 0; s0 < N; s0 += 1) {
      if (label[s0] !== -1 || mask[s0] >= 0.5) continue; // eslint-disable-line no-continue
      const members = [];
      let border = false;
      label[s0] = s0;
      stack.push(s0);
      while (stack.length) {
        const i = stack.pop();
        members.push(i);
        const xx = i % w;
        const y = (i - xx) / w;
        if (xx === 0 || y === 0 || xx === w - 1 || y === h - 1) border = true;
        const nb = [xx > 0 ? i - 1 : -1, xx < w - 1 ? i + 1 : -1, i >= w ? i - w : -1, i < N - w ? i + w : -1];
        for (const j of nb) {
          if (j >= 0 && label[j] === -1 && mask[j] < 0.5) { label[j] = s0; stack.push(j); }
        }
      }
      if (!border && members.length < limit) members.forEach((i) => { solid[i] = 1; });
    }
    const soft = boxBlur(solid, w, h, Math.round(3 * k));
    mask = mask.map((v, i) => Math.max(v, Math.min(1, soft[i] * 1.6)));
    for (let i = 0; i < N; i += 1) core[i] = Math.max(core[i], solid[i] * 0.6);
  }

  // 3. Height: big soft mass plus the main features.
  const hL = boxBlur(core, w, h, Math.round(58 * k));
  const hS = boxBlur(core, w, h, Math.round(18 * k));

  // 4. Folds, then light it.
  const hp = new Float32Array(N);
  for (let y = 0; y < h; y += 1) {
    for (let xx = 0; xx < w; xx += 1) {
      const i = y * w + xx;
      const height = 0.66 * hL[i] + 0.34 * hS[i];
      const nx = xx / w;
      const ny = y / h;
      // Hanging folds: near-vertical, strongest where the fabric falls
      // toward the floor.
      const hang = Math.max(0, 1 - height * 1.6) * mask[i];
      const wob = vnoise(nx * 5, ny * 3) * 5.5;
      const s = Math.sin(nx * 62 + wob);
      const vfold = Math.sign(s) * Math.abs(s) ** 0.55;
      // Creases across the top: thin ridges of a warped noise field.
      const cr = 1 - Math.abs(2 * vnoise(nx * 7 + ny * 2.5, ny * 11 - nx * 3) - 1);
      const crease = cr ** 9;
      hp[i] = (height * 0.95 + vfold * hang * 0.07 + crease * 0.01 * height) * w * 0.06;
    }
  }

  const out = x.createImageData(w, h);
  const o = out.data;
  const L = [-0.42, -0.62, 0.66];
  const ll = Math.hypot(...L);
  L[0] /= ll; L[1] /= ll; L[2] /= ll;
  const Hh = [L[0], L[1], L[2] + 1];
  const hl = Math.hypot(...Hh);
  Hh[0] /= hl; Hh[1] /= hl; Hh[2] /= hl;
  for (let y = 0; y < h; y += 1) {
    for (let xx = 0; xx < w; xx += 1) {
      const i = y * w + xx;
      const m = mask[i];
      if (m < 0.004) { o[i * 4 + 3] = 0; continue; } // eslint-disable-line no-continue
      const xl = hp[y * w + Math.max(0, xx - 1)];
      const xr = hp[y * w + Math.min(w - 1, xx + 1)];
      const yu = hp[Math.max(0, y - 1) * w + xx];
      const yd = hp[Math.min(h - 1, y + 1) * w + xx];
      let nx = -(xr - xl) * 0.5;
      let ny = -(yd - yu) * 0.5;
      let nz = 1;
      const nl = Math.hypot(nx, ny, nz);
      nx /= nl; ny /= nl; nz /= nl;
      const diff = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
      const spec = Math.max(0, nx * Hh[0] + ny * Hh[1] + nz * Hh[2]) ** 24;
      const height = 0.66 * hL[i] + 0.34 * hS[i];
      const ao = 0.78 + 0.22 * Math.min(1, height * 1.4);
      const grain = (hash(xx, y) - 0.5) * 0.035;
      const v = Math.min(1, (0.3 + 0.72 * diff) * ao + spec * 0.12 + grain);
      // Cool light grey, like a polyester cover in daylight.
      o[i * 4] = 70 + v * 160;
      o[i * 4 + 1] = 73 + v * 161;
      o[i * 4 + 2] = 78 + v * 162;
      // The hem: a touch darker right at the edge.
      const hem = smooth(0.0, 0.5, m);
      o[i * 4] *= 0.8 + 0.2 * hem;
      o[i * 4 + 1] *= 0.8 + 0.2 * hem;
      o[i * 4 + 2] *= 0.8 + 0.2 * hem;
      o[i * 4 + 3] = Math.round(255 * smooth(0, 0.35, m));
    }
  }
  x.clearRect(0, 0, w, h);
  x.putImageData(out, 0, 0);

  // Branding printed on the fabric, over the sidepod, only where there is
  // fabric.
  x.save();
  x.globalCompositeOperation = 'source-atop';
  x.fillStyle = 'rgba(32,36,44,0.62)';
  x.translate(w * 0.56, h * 0.52);
  x.rotate(-0.12);
  drawWings(x, -w * 0.075, 0, w / 2600);
  x.font = `italic 800 ${Math.round(w * 0.024)}px Archivo, Arial Black, sans-serif`;
  x.textBaseline = 'middle';
  x.fillText('HUMO RACING', -w * 0.048, 0);
  x.restore();

  return c;
}

/* ------------------------------------------------------------ component */

export default function CarCover({ src, alt }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const [ratio, setRatio] = useState(1280 / 704);
  const [shown, setShown] = useState(false);
  const shownRef = useRef(false);
  const api = useRef({ pull: () => {} });

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return undefined;
    const reduced = prefersReduced();
    const ctx = canvas.getContext('2d');
    const canFilter = typeof ctx.filter === 'string';

    const img = new Image();
    img.decoding = 'async';
    img.src = src;

    let W = 0;
    let H = 0;
    let cover = null; // precomputed fabric
    const holes = document.createElement('canvas'); // white = lifted
    const hx = holes.getContext('2d');
    const layer = document.createElement('canvas'); // fabric minus holes
    const lx = layer.getContext('2d');
    const fx = document.createElement('canvas'); // shadow / rim scratch
    const fxx = fx.getContext('2d');

    const st = {
      x: -1, y: -1, px: -1, py: -1, inside: false,
      lastMove: 0, seed: 1.3, sweep: reduced ? 1 : 0, raf: 0, alive: true,
    };

    const build = () => {
      const r = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.round(Math.min(r.width * dpr, 1400));
      const h = Math.round(w / (img.naturalWidth / img.naturalHeight));
      if (!w || !h || (w === W && h === H && cover)) return;
      W = w; H = h;
      canvas.width = W; canvas.height = H;
      [layer, fx].forEach((c) => { c.width = W; c.height = H; });
      holes.width = Math.round(W / 2); holes.height = Math.round(H / 2);
      cover = buildCover(img, W, H);
      draw(0); // eslint-disable-line no-use-before-define
    };

    // Each opening is kept as an object and redrawn every frame at its
    // current size. Fading them out would leave the fabric half-transparent
    // while it healed -- which reads as glass. Cloth is opaque: an opening
    // closes from its edges as the fabric falls back.
    const openings = [];
    const HOLD = 0.45;
    const FALL = 1.3;
    const stamp = (x0, y0, x1, y1) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const dist = Math.hypot(dx, dy);
      const base = holes.width * 0.075;
      const speed = Math.min(1.4, dist / (base * 0.9));
      const steps = Math.max(1, Math.ceil(dist / (base * 0.35)));
      const ang = Math.atan2(dy, dx);
      const now = performance.now() / 1000;
      for (let s = 1; s <= steps; s += 1) {
        const t = s / steps;
        st.seed += 0.37;
        openings.push({
          x: x0 + dx * t, y: y0 + dy * t, r: base * (1 + speed * 0.4),
          ang, stretch: 1 + speed * 0.6, seed: st.seed, born: now,
        });
      }
      if (openings.length > 420) openings.splice(0, openings.length - 420);
    };

    const paintOpenings = () => {
      hx.clearRect(0, 0, holes.width, holes.height);
      const now = performance.now() / 1000;
      let w = 0;
      for (let i = 0; i < openings.length; i += 1) {
        const o = openings[i];
        const age = now - o.born;
        const f = age < HOLD ? 1 : 1 - Math.min(1, (age - HOLD) / FALL) ** 1.7;
        if (f <= 0.02) continue; // eslint-disable-line no-continue
        openings[w] = o; w += 1;
        const r = o.r * f;
        hx.save();
        hx.translate(o.x, o.y);
        hx.rotate(o.ang);
        hx.scale(o.stretch, 1);
        const g = hx.createRadialGradient(0, 0, r * 0.7, 0, 0, r);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        hx.fillStyle = g;
        hx.beginPath();
        for (let k = 0; k <= 36; k += 1) {
          const a = (k / 36) * Math.PI * 2;
          const rr = r * (1 + 0.08 * Math.sin(a * 3 + o.seed) + 0.05 * Math.sin(a * 5 - o.seed * 1.4));
          if (k === 0) hx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
          else hx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        hx.fill();
        hx.restore();
      }
      openings.length = w;
      return w;
    };

    let last = performance.now();
    const draw = (dt) => {
      if (!cover) return;
      if (!shownRef.current) paintOpenings();

      // Fabric with the openings cut out, and the pull-off sweep.
      lx.globalCompositeOperation = 'source-over';
      lx.clearRect(0, 0, W, H);
      lx.drawImage(cover, 0, 0);
      lx.globalCompositeOperation = 'destination-out';
      lx.drawImage(holes, 0, 0, W, H);
      const sw = st.sweep;
      if (sw > 0) {
        // The line the cover is being drawn back to: nose (left) first.
        const front = (y) => (sw * 1.35 - 0.2) * W + Math.sin(y / H * 5 + sw * 6) * W * 0.03;
        lx.beginPath();
        lx.moveTo(0, 0);
        for (let y = 0; y <= H; y += H / 24) lx.lineTo(front(y), y);
        lx.lineTo(0, H);
        lx.closePath();
        lx.fillStyle = '#000';
        lx.fill();
        if (sw < 1) {
          // Bunched fabric just behind the line: bands that compress
          // toward it.
          lx.globalCompositeOperation = 'source-atop';
          for (let b = 0; b < 7; b += 1) {
            const off = (b + 1) ** 1.35 * W * 0.012;
            lx.beginPath();
            for (let y = 0; y <= H; y += H / 24) {
              const fxp = front(y) + off;
              if (y === 0) lx.moveTo(fxp, y); else lx.lineTo(fxp, y);
            }
            lx.lineWidth = W * 0.007 * (1 - b / 8);
            lx.strokeStyle = b % 2 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.28)';
            lx.stroke();
          }
        }
      }

      ctx.globalCompositeOperation = 'source-over';
      ctx.filter = 'none';
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(img, 0, 0, W, H);

      // The fabric's shadow: on the floor round the hem, and on the car
      // where an edge has been lifted.
      if (canFilter) {
        fxx.globalCompositeOperation = 'source-over';
        fxx.clearRect(0, 0, W, H);
        fxx.drawImage(layer, 0, 0);
        fxx.globalCompositeOperation = 'source-in';
        fxx.fillStyle = '#000';
        fxx.fillRect(0, 0, W, H);
        ctx.save();
        ctx.filter = `blur(${Math.round(W * 0.012)}px)`;
        ctx.globalAlpha = 0.62;
        ctx.drawImage(fx, W * 0.004, H * 0.014);
        ctx.restore();
      }

      ctx.drawImage(layer, 0, 0);

      // Lifted edges catch the light.
      if (canFilter) {
        fxx.globalCompositeOperation = 'source-over';
        fxx.clearRect(0, 0, W, H);
        fxx.filter = `blur(${Math.round(W * 0.006)}px)`;
        fxx.drawImage(holes, 0, 0, W, H);
        fxx.filter = 'none';
        fxx.globalCompositeOperation = 'destination-in';
        fxx.drawImage(layer, 0, 0);
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = 0.5;
        ctx.drawImage(fx, 0, 0);
        ctx.restore();
      }
    };

    const loop = (now) => {
      if (!st.alive) return;
      st.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (st.inside && st.px >= 0) {
        stamp(st.px, st.py, st.x, st.y);
        st.px = st.x; st.py = st.y;
      }
      // Draw only while something is changing.
      if (openings.length || now - st.lastMove < 400 || (st.sweep > 0 && st.sweep < 1)) draw(dt);
    };

    const toHoles = (e) => {
      const r = canvas.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * holes.width, ((e.clientY - r.top) / r.height) * holes.height];
    };
    const onMove = (e) => {
      if (shownRef.current) return;
      const [x, y] = toHoles(e);
      if (!st.inside) { st.px = x; st.py = y; }
      st.x = x; st.y = y; st.inside = true; st.lastMove = performance.now();
    };
    const onLeave = () => { st.inside = false; st.px = -1; };
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerdown', onMove);
    canvas.addEventListener('pointerleave', onLeave);

    api.current.pull = (show) => {
      shownRef.current = show;
      gsap.to(st, {
        sweep: show ? 1 : 0,
        duration: reduced ? 0 : 1.5,
        ease: show ? 'power2.inOut' : 'power3.inOut',
        onStart: () => { st.lastMove = performance.now(); },
        onUpdate: () => { st.lastMove = performance.now(); },
        onComplete: () => {
          if (!show) { openings.length = 0; hx.clearRect(0, 0, holes.width, holes.height); }
          draw(0);
        },
      });
    };

    const ro = new ResizeObserver(() => build());
    img.onload = () => {
      setRatio(img.naturalWidth / img.naturalHeight);
      build();
      ro.observe(wrap);
      if (reduced) { shownRef.current = true; setShown(true); }
      st.raf = requestAnimationFrame(loop);
    };

    return () => {
      st.alive = false;
      cancelAnimationFrame(st.raf);
      ro.disconnect();
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      gsap.killTweensOf(st);
    };
  }, [src]);

  const toggle = useCallback(() => {
    const next = !shownRef.current;
    setShown(next);
    api.current.pull(next);
  }, []);

  return (
    <figure className="w-full">
      <div ref={wrapRef} className="relative w-full overflow-hidden bg-night-2" style={{ aspectRatio: ratio }}>
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={alt}
          className="absolute inset-0 h-full w-full touch-none"
          style={{ cursor: shown ? 'default' : 'grab' }}
        />
      </div>
      <figcaption className="mt-4 flex items-center justify-between gap-6">
        <span className="label">{shown ? 'HUMO-01 · render' : 'Move across the cover to lift it'}</span>
        <button type="button" onClick={toggle} className="link-arrow">
          {shown ? 'Put the cover back' : 'Pull the cover off'}
          <span className="arr" aria-hidden="true">→</span>
        </button>
      </figcaption>
    </figure>
  );
}
