import { useEffect, useRef } from 'react';
import ContourField from './ContourField';
import { gsap, prefersReduced, usePointer } from '../lib/motion';
import render1280 from '../assets/images/humo-01-render-1280.png';
import render1280Webp from '../assets/images/humo-01-render-1280.webp';
import render960Webp from '../assets/images/humo-01-render-960.webp';

/**
 * The opening screen: the car the team designed, sitting in a field that
 * moves, tilting as you move across it.
 *
 * The depth is honest parallax rather than a drop shadow. Four planes --
 * contours, wordmark, car, foreground type -- each answer the pointer by a
 * different amount, which is what the eye reads as distance. The car also
 * takes a small perspective rotation, so its far side compresses as it
 * turns, the way a real object would.
 *
 * All of it is written to the DOM from one rAF loop, never through React
 * state: a pointer-driven transform updates every frame, and sixty renders
 * a second of this tree would cost far more than the effect is worth.
 */
export default function HeroCar() {
  const pointer = usePointer();
  const carRef = useRef(null);
  const markRef = useRef(null);
  const glowRef = useRef(null);
  const copyRef = useRef(null);

  useEffect(() => {
    if (prefersReduced()) return undefined;

    let raf = 0;
    const loop = () => {
      const { x, y } = pointer.current;

      if (carRef.current) {
        carRef.current.style.transform =
          `perspective(1400px) translate3d(${x * -34}px, ${y * -18}px, 0) ` +
          `rotateY(${x * 9}deg) rotateX(${y * -5}deg) scale(1.02)`;
      }
      if (markRef.current) {
        markRef.current.style.transform = `translate3d(${x * 16}px, ${y * 9}px, 0)`;
      }
      if (glowRef.current) {
        glowRef.current.style.transform =
          `translate3d(${x * -60}px, ${y * -28}px, 0)`;
      }
      if (copyRef.current) {
        copyRef.current.style.transform = `translate3d(${x * -8}px, ${y * -5}px, 0)`;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [pointer]);

  // Entrance. The car arrives last and from furthest away, so the screen
  // assembles front-to-back instead of everything fading in together.
  useEffect(() => {
    if (prefersReduced()) return undefined;
    const ctx = gsap.context(() => {
      gsap
        .timeline({ delay: 0.15, defaults: { ease: 'power3.out' } })
        .from('[data-hero-mark]', { scale: 1.14, autoAlpha: 0, duration: 1.4 })
        .from('[data-hero-car]', { yPercent: 8, scale: 0.94, autoAlpha: 0, duration: 1.3 }, '-=1.1')
        .from('[data-hero-line]', { yPercent: 120, autoAlpha: 0, duration: 0.95, stagger: 0.07 }, '-=1.0')
        .from('[data-hero-cta]', { y: 18, autoAlpha: 0, duration: 0.7, stagger: 0.08 }, '-=0.55')
        .from('[data-hero-stat]', { y: 14, autoAlpha: 0, duration: 0.6, stagger: 0.07 }, '-=0.5');
    });
    return () => ctx.revert();
  }, []);

  return (
    <section
      id="top"
      className="relative flex min-h-[100svh] flex-col justify-center overflow-hidden bg-obsidian-deep pt-24"
    >
      <ContourField lines={30} opacity={0.85} />

      {/* The light the car sits in. It leads the pointer, so the car always
          looks lit from where you are rather than from a fixed lamp. */}
      <div
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[70vh] w-[70vh] -translate-x-1/2 -translate-y-1/2 rounded-full bg-aether/[0.09] blur-[120px]"
      />

      {/* The wordmark, behind the car. */}
      <div
        ref={markRef}
        data-hero-mark
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-[58%] justify-center"
      >
        <span className="select-none whitespace-nowrap font-display text-[20vw] font-bold leading-none tracking-tighter text-white/[0.055]">
          HUMO
        </span>
      </div>

      <div className="relative mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 items-center gap-6 px-6 lg:grid-cols-12">
        <div ref={copyRef} className="relative z-20 lg:col-span-5">
          <div className="overflow-hidden">
            <p
              data-hero-line
              className="font-mono text-[11px] uppercase tracking-[0.32em] text-gold"
            >
              Formula Student &middot; Tashkent
            </p>
          </div>

          <h1 className="mt-5 font-display text-[clamp(2.75rem,7vw,5.25rem)] font-bold leading-[0.92] tracking-tight text-white">
            <span className="block overflow-hidden">
              <span data-hero-line className="block">DESIGNED.</span>
            </span>
            <span className="block overflow-hidden">
              <span data-hero-line className="block">BUILT.</span>
            </span>
            <span className="block overflow-hidden">
              <span data-hero-line className="block text-aether-light">RACED.</span>
            </span>
          </h1>

          <div className="overflow-hidden">
            <p data-hero-line className="mt-6 max-w-md text-[15px] leading-relaxed text-white/55">
              A student team from Tashkent designing a formula car from a clean
              sheet &mdash; every tube, every surface, every line of the control
              software &mdash; and racing it against the best.
            </p>
          </div>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <a data-hero-cta href="#car" className="btn-gold">See the car</a>
            <a data-hero-cta href="#join" className="btn-ghost">Join the team</a>
          </div>
        </div>

        {/* The car. */}
        <div className="relative z-10 lg:col-span-7">
          <div
            ref={carRef}
            data-hero-car
            className="hero-car-plate will-change-transform"
          >
            <picture>
              <source
                srcSet={`${render960Webp} 960w, ${render1280Webp} 1280w`}
                sizes="(min-width: 1024px) 58vw, 92vw"
                type="image/webp"
              />
              <img
                src={render1280}
                alt="HUMO-01, the team's formula car, in a three-quarter view"
                className="h-auto w-full select-none"
                draggable="false"
                fetchpriority="high"
              />
            </picture>
          </div>
        </div>
      </div>

      {/* Facts, not slogans. */}
      <div className="relative z-20 mx-auto w-full max-w-7xl px-6 pb-10">
        <div className="flex flex-wrap items-center gap-x-10 gap-y-4 border-t border-white/10 pt-6 font-mono text-[11px] uppercase tracking-[0.2em] text-white/40">
          <span data-hero-stat>
            <span className="text-white/80">10</span> divisions
          </span>
          <span data-hero-stat>
            <span className="text-white/80">600+</span> universities compete
          </span>
          <span data-hero-stat>
            <span className="text-white/80">2026</span> first season
          </span>
          <span data-hero-stat className="ml-auto hidden items-center gap-2 sm:flex">
            Scroll
            <span className="inline-block h-6 w-px animate-pulse bg-gold/60" />
          </span>
        </div>
      </div>
    </section>
  );
}
