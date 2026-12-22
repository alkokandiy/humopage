import { useEffect, useRef } from 'react';
import { DIVISIONS } from '../data';
import { gsap, prefersReduced, useReveal } from '../lib/motion';
import trackRender from '../assets/images/humo-01-track-action-1280.webp';

const STATEMENT =
  'Humo Racing was the Formula Student team of Turin Polytechnic University in Tashkent, and the first in Uzbekistan to take on the electric class. Ten divisions of students designed a single-seater from nothing in 2026.';

/** Each word brightens as it crosses the middle of the screen. */
function Statement() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReduced()) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el.querySelectorAll('[data-w]'),
        { opacity: 0.16 },
        {
          opacity: 1,
          stagger: 0.06,
          ease: 'none',
          scrollTrigger: { trigger: el, start: 'top 78%', end: 'bottom 45%', scrub: true },
        },
      );
    }, el);
    return () => ctx.revert();
  }, []);
  return (
    <p ref={ref} className="max-w-[22ch] text-[8.6vw] font-semibold leading-[1.02] tracking-[-0.03em] sm:text-[5.4vw] lg:max-w-[26ch] lg:text-[3.9vw]" style={{ fontStretch: '110%' }}>
      {STATEMENT.split(' ').map((w, i) => (
        // eslint-disable-next-line react/no-array-index-key
        <span key={i} data-w className="inline-block pr-[0.24em]">{w}</span>
      ))}
    </p>
  );
}

export default function About() {
  const photo = useRef(null);
  const list = useReveal({ y: 18, stagger: 0.05, start: 'top 85%' });

  useEffect(() => {
    const el = photo.current;
    if (!el || prefersReduced()) return undefined;
    const ctx = gsap.context(() => {
      // The frame opens from a slit as it arrives, and the image drifts
      // inside it.
      gsap.fromTo(el, { clipPath: 'inset(18% 8% 18% 8%)' }, {
        clipPath: 'inset(0% 0% 0% 0%)', ease: 'none',
        scrollTrigger: { trigger: el, start: 'top 90%', end: 'top 30%', scrub: true },
      });
      gsap.fromTo(el.querySelector('img'), { scale: 1.18, yPercent: -6 }, {
        scale: 1.02, yPercent: 6, ease: 'none',
        scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section id="team" className="relative bg-night pb-28 pt-28 sm:pb-36 sm:pt-40">
      <div className="frame">
        <p className="label mb-10">01 / The team</p>
        <Statement />
      </div>

      <figure className="frame mt-24 sm:mt-32">
        <div ref={photo} className="relative aspect-[16/9] overflow-hidden bg-night-2 sm:aspect-[21/9]">
          <img src={trackRender} alt="HUMO-01 on a wet circuit, rendered" className="h-full w-full object-cover" loading="lazy" />
        </div>
        <figcaption className="label mt-4">HUMO-01 on a wet circuit &mdash; a render. The car was never built.</figcaption>
      </figure>

      <div className="frame mt-28 sm:mt-36">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 className="display text-[13vw] sm:text-[8vw] lg:text-[5.6vw]">Ten divisions</h2>
          <p className="max-w-sm pb-2 text-[15px] leading-relaxed text-paper-60">
            Each owned one part of the car and had its own lead. Every division answered
            to the same design.
          </p>
        </div>

        <ol ref={list} className="mt-14">
          {DIVISIONS.map((d, i) => (
            <li
              key={d.name}
              data-reveal
              className="group grid grid-cols-[2.5rem_1fr] gap-x-4 gap-y-1 border-t border-paper-12 py-5 transition-colors duration-300 last:border-b hover:bg-paper-6 sm:grid-cols-[3.5rem_1.1fr_0.8fr_1.4fr] sm:items-baseline sm:px-3"
            >
              <span className="font-mono text-xs text-paper-40">{String(i + 1).padStart(2, '0')}</span>
              <span className="text-xl font-semibold tracking-[-0.01em] sm:text-2xl" style={{ fontStretch: '112%' }}>
                {d.name}
              </span>
              <span className="col-start-2 font-mono text-xs uppercase tracking-[0.1em] text-paper-60 sm:col-start-auto">
                {d.lead}
              </span>
              <span className="col-start-2 text-[15px] text-paper-60 sm:col-start-auto">{d.desc}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
