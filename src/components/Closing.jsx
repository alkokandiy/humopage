import { useEffect, useRef } from 'react';
import { gsap, prefersReduced } from '../lib/motion';
import { SOCIALS } from '../data';

/**
 * Where the application form used to be. That form saved each application
 * into the applicant's own browser and told them it had been sent; nobody
 * ever received one. The team has closed, so the honest end of the page is
 * to say so.
 */
export default function Closing() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReduced()) return undefined;
    const ctx = gsap.context(() => {
      gsap.from(el.querySelectorAll('[data-line]'), {
        yPercent: 105, duration: 1.3, stagger: 0.1, ease: 'power4.out',
        scrollTrigger: { trigger: el, start: 'top 75%', once: true },
      });
      gsap.from(el.querySelectorAll('[data-fade]'), {
        autoAlpha: 0, y: 20, duration: 1, stagger: 0.08, delay: 0.5, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 75%', once: true },
      });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={ref} id="closed" className="relative overflow-hidden border-t border-paper-12 bg-night py-28 sm:py-40">
      <div className="frame">
        <p data-fade className="label mb-10">04 / October 2026</p>
        <h2 className="display text-[14vw] sm:text-[9.5vw] lg:text-[7.2vw]">
          <span className="block overflow-hidden"><span data-line className="block">The programme</span></span>
          <span className="block overflow-hidden"><span data-line className="block text-paper-40">has closed.</span></span>
        </h2>
        <div className="mt-14 grid gap-10 lg:grid-cols-[1fr_1fr]">
          <p data-fade className="max-w-lg text-[17px] leading-[1.65] text-paper-80">
            Humo Racing ran from early 2026 until October 2026. The team is no longer
            recruiting, and HUMO-01 was not built. This site stays up as the record of
            what ten divisions of students in Tashkent designed.
          </p>
          <ul data-fade className="flex flex-col gap-4 lg:items-end">
            {SOCIALS.map((s) => (
              <li key={s.name}>
                <a href={s.href} target="_blank" rel="noreferrer" className="link-arrow">
                  {s.name} <span className="arr" aria-hidden="true">↗</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
