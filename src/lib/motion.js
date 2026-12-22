// Motion infrastructure. Everything that makes the page feel alive rather
// than painted hangs off this file: inertial scrolling, scroll-driven
// reveals, and a single honest escape hatch for people who have asked their
// system not to animate things.
import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

export const prefersReduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Inertial scrolling, driven from GSAP's ticker so that scroll-linked
 * animation and the scroll position are computed in the same frame. Running
 * Lenis on its own rAF loop puts them one frame apart, which reads as a
 * faint lag between the page and anything pinned to it.
 */
export function useSmoothScroll() {
  useEffect(() => {
    if (prefersReduced()) return undefined;

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.6,
    });

    lenis.on('scroll', ScrollTrigger.update);
    const tick = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // Anchor links have to go through Lenis, or the browser's own jump
    // fights the inertia and lands somewhere neither of them intended.
    const onClick = (e) => {
      const a = e.target.closest?.('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute('href');
      if (!id || id === '#') return;
      const el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      lenis.scrollTo(el, { offset: -72, duration: 1.3 });
    };
    document.addEventListener('click', onClick);

    return () => {
      document.removeEventListener('click', onClick);
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);
}

/**
 * The reveal every section uses. Children marked [data-reveal] come up in
 * sequence as the section enters; without any marked children the element
 * itself animates. Elements start hidden in CSS, so a failed animation
 * would be obvious rather than silent -- which is why the reduced-motion
 * path explicitly clears that class instead of doing nothing.
 */
export function useReveal(options = {}) {
  const ref = useRef(null);
  const { y = 28, stagger = 0.08, start = 'top 82%', duration = 0.9 } = options;

  useEffect(() => {
    const root = ref.current;
    if (!root) return undefined;

    const targets = root.querySelectorAll('[data-reveal]');
    const items = targets.length ? targets : [root];

    if (prefersReduced()) {
      items.forEach((el) => el.classList.add('is-revealed'));
      return undefined;
    }

    const ctx = gsap.context(() => {
      gsap.set(items, { autoAlpha: 0, y });
      gsap.to(items, {
        autoAlpha: 1,
        y: 0,
        duration,
        stagger,
        ease: 'power3.out',
        scrollTrigger: { trigger: root, start, once: true },
        onStart: () => items.forEach((el) => el.classList.add('is-revealed')),
      });
    }, root);

    return () => ctx.revert();
  }, [y, stagger, start, duration]);

  return ref;
}

/** Parallax: moves an element against the scroll as its section passes. */
export function useParallax(distance = 80) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReduced()) return undefined;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { y: -distance / 2 },
        {
          y: distance / 2,
          ease: 'none',
          scrollTrigger: {
            trigger: el.parentElement || el,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        },
      );
    }, el);

    return () => ctx.revert();
  }, [distance]);

  return ref;
}

/**
 * Pointer position in -1..1, lerped. Returns a ref holding {x, y} rather
 * than state: a pointer this smooth updates every frame, and putting that
 * through React would re-render the tree sixty times a second.
 */
export function usePointer() {
  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0 });

  useEffect(() => {
    if (prefersReduced()) return undefined;
    const p = pointer.current;

    const onMove = (e) => {
      p.tx = (e.clientX / window.innerWidth) * 2 - 1;
      p.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const onLeave = () => { p.tx = 0; p.ty = 0; };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);

    let raf = 0;
    const loop = () => {
      p.x += (p.tx - p.x) * 0.06;
      p.y += (p.ty - p.y) * 0.06;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return pointer;
}

export { gsap, ScrollTrigger };
