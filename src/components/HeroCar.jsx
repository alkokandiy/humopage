import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import ContourField from './ContourField';
import { gsap, prefersReduced } from '../lib/motion';
import renderPng from '../assets/images/humo-01-render-1280.webp';

// three.js is the heaviest thing on the page, so it arrives in its own chunk
// while the loader is up.
const Car3D = lazy(() => import('./Car3D'));

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/**
 * Opening screen. The car is the subject; the name sits behind it the way a
 * driver's name sits behind a helmet. Copy is kept to what is true: the car
 * was designed in full and never built, and the programme ran from early
 * 2026 to October 2026.
 */
export default function HeroCar() {
  const rootRef = useRef(null);
  const [webgl] = useState(() => typeof window !== 'undefined' && hasWebGL());

  useEffect(() => {
    const root = rootRef.current;
    if (!root || prefersReduced()) return undefined;
    const ctx = gsap.context(() => {
      gsap.from('[data-hero-word]', {
        yPercent: 110, duration: 1.4, ease: 'power4.out', stagger: 0.08, delay: 0.35,
      });
      gsap.from('[data-hero-fade]', {
        autoAlpha: 0, y: 16, duration: 1, ease: 'power3.out', stagger: 0.08, delay: 1.1,
      });
      // The name drifts up and apart as the page scrolls on.
      gsap.to('[data-hero-name]', {
        yPercent: -18, letterSpacing: '0.02em', ease: 'none',
        scrollTrigger: { trigger: root, start: 'top top', end: 'bottom top', scrub: true },
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={rootRef} id="top" className="relative h-[100svh] min-h-[620px] overflow-hidden bg-night">
      <ContourField className="absolute inset-0" lines={24} opacity={0.32} />

      {/* The name, behind the car. */}
      <div className="pointer-events-none absolute inset-x-0 top-[14%] flex justify-center sm:top-[12%]">
        <h1
          data-hero-name
          className="display select-none overflow-hidden whitespace-nowrap text-[27vw] text-paper/[0.07] sm:text-[23vw]"
        >
          <span data-hero-word className="inline-block">HUMO</span>
        </h1>
      </div>

      <div className="absolute inset-0">
        {webgl ? (
          <Suspense fallback={null}>
            <Car3D />
          </Suspense>
        ) : (
          <img
            src={renderPng}
            alt="HUMO-01, rendered"
            className="absolute left-1/2 top-1/2 w-[min(1100px,92vw)] -translate-x-1/2 -translate-y-1/2"
          />
        )}
      </div>

      {/* Copy */}
      <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
        <div className="frame pt-28 sm:pt-32">
          <div className="flex items-center justify-between">
            <p data-hero-fade className="label">Formula Student · Tashkent · 2026</p>
            <p data-hero-fade className="label hidden md:block">Move the cursor to steer</p>
          </div>
        </div>

        <div className="frame pb-8 sm:pb-10">
          <div className="grid items-end gap-8 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <h2 className="display overflow-hidden text-[13vw] leading-[0.86] sm:text-[8.5vw] lg:text-[6.4vw]">
                <span data-hero-word className="block">HUMO-01</span>
              </h2>
              <p data-hero-fade className="mt-5 max-w-md text-[15px] leading-relaxed text-paper-60">
                Uzbekistan&apos;s first Formula Student electric car, designed in full by a
                student team at Turin Polytechnic University in Tashkent.
              </p>
            </div>

            <dl data-hero-fade className="grid grid-cols-3 gap-6 border-t border-paper-12 pt-4 font-mono text-[11px] uppercase tracking-[0.12em]">
              <div>
                <dt className="text-paper-40">Class</dt>
                <dd className="mt-1.5 text-paper">Electric</dd>
              </div>
              <div>
                <dt className="text-paper-40">Programme</dt>
                <dd className="mt-1.5 text-paper">2026</dd>
              </div>
              <div>
                <dt className="text-paper-40">Divisions</dt>
                <dd className="mt-1.5 text-paper">10</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

    </section>
  );
}
