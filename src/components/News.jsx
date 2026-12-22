import { useEffect, useRef, useState } from 'react';
import { gsap, prefersReduced } from '../lib/motion';
import meetHumo from '../assets/news/meet-humo-racing.jpg';
import imola from '../assets/news/imola-wec.jpg';
import firstMeeting from '../assets/news/first-meeting.jpg';
import squadraCorse from '../assets/news/squadra-corse.jpg';
import scholarship from '../assets/news/scholarship.jpg';

// Everything here happened, and carries the date it happened on. Taken from
// the team's own channel rather than written to fill a layout.
const LEAD = {
  date: '5 June 2026',
  kicker: 'The team',
  title: "Uzbekistan's first Formula Student EV team",
  body:
    'Humo Racing introduced itself as the official Formula Student team of Turin Polytechnic University in Tashkent, and the first Formula Student EV team in Uzbekistan — a competition that draws more than 600 universities.',
  image: meetHumo,
  alt: 'Humo Racing team poster showing the car and the wings emblem',
};

const ITEMS = [
  {
    date: '30 June 2026',
    kicker: 'Turin',
    title: 'At the Squadra Corse roll-out',
    body:
      "Seeing Turin's new car revealed is a masterclass in design integration — how one technical group holds aerodynamics, powertrain and packaging together at once. We left with notes for our own roadmap.",
    image: squadraCorse,
    alt: 'The Squadra Corse PoliTO formula car surrounded by people at its roll-out',
  },
  {
    date: '18–19 April 2026',
    kicker: 'Imola',
    title: 'Two days at the WEC round',
    body:
      'Studying how a major racing event is actually run, trading engineering solutions with other Formula Student teams, and meeting people from Ferrari, Mercedes and Cadillac in the paddock.',
    image: imola,
    alt: 'Two Humo Racing members in the grandstand at the Imola circuit',
  },
  {
    date: '8 June 2026',
    kicker: 'Team spotlight',
    title: 'An international scholarship',
    body:
      'Enrike Nurullayev was awarded a €15,000 scholarship to the Arsutoria School in Milan — tuition, accommodation and flights — and spent eleven weeks there from 31 August. A member of this team, representing TTPU abroad.',
    image: scholarship,
    alt: 'Team spotlight announcement for Enrike Nurullayev',
  },
  {
    date: '27 April 2026',
    kicker: 'Beginnings',
    title: 'The first meeting',
    body:
      'The team met offline for the first time: the fundamentals, how a Formula Student team is run, division leaders introduced, and a working schedule everyone could build around.',
    image: firstMeeting,
    alt: 'A division leader presenting the plan to the team in a lecture hall',
  },
];

// Newest first.
const ORDER = ['30 June 2026', '8 June 2026', '27 April 2026', '18–19 April 2026'];
const ROWS = [...ITEMS].sort((a, b) => ORDER.indexOf(a.date) - ORDER.indexOf(b.date));

/**
 * Desktop: an index of headlines; the photograph follows the cursor over
 * whichever row it is on, tilting with its speed. Touch: each row carries its
 * photograph inline, since there is no hover to reveal it.
 */
function Rows() {
  const wrap = useRef(null);
  const preview = useRef(null);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    const el = wrap.current;
    const pv = preview.current;
    if (!el || !pv || prefersReduced()) return undefined;
    const xTo = gsap.quickTo(pv, 'x', { duration: 0.55, ease: 'power3.out' });
    const yTo = gsap.quickTo(pv, 'y', { duration: 0.55, ease: 'power3.out' });
    const rTo = gsap.quickTo(pv, 'rotation', { duration: 0.8, ease: 'power3.out' });
    let lastX = 0;
    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left;
      xTo(x);
      yTo(e.clientY - r.top);
      rTo(Math.max(-9, Math.min(9, (x - lastX) * 0.5)));
      lastX = x;
    };
    el.addEventListener('pointermove', onMove);
    const ctx = gsap.context(() => {
      gsap.from(el.querySelectorAll('[data-row]'), {
        yPercent: 60, autoAlpha: 0, duration: 1, stagger: 0.09, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 82%', once: true },
      });
    }, el);
    return () => { el.removeEventListener('pointermove', onMove); ctx.revert(); };
  }, []);

  return (
    <div ref={wrap} className="relative mt-20" onPointerLeave={() => setActive(-1)}>
      <ul>
        {ROWS.map((it, i) => (
          <li
            key={it.title}
            data-row
            onPointerEnter={() => setActive(i)}
            className="group border-t border-paper-12 py-7 last:border-b sm:py-9"
          >
            <div className="grid gap-4 sm:grid-cols-[11rem_1fr_minmax(0,22rem)] sm:items-baseline sm:gap-8">
              <div className="flex items-baseline gap-4 sm:block">
                <time className="label block text-paper-60">{it.date}</time>
                <span className="label mt-1 block">{it.kicker}</span>
              </div>
              <h3
                className="text-[7vw] font-semibold leading-[1.02] tracking-[-0.025em] transition-transform duration-500 ease-out group-hover:translate-x-3 sm:text-[3.4vw] lg:text-[2.6vw]"
                style={{ fontStretch: '112%' }}
              >
                {it.title}
              </h3>
              <p className="text-[15px] leading-relaxed text-paper-60">{it.body}</p>
            </div>
            <img src={it.image} alt={it.alt} loading="lazy" className="mt-6 aspect-[16/10] w-full object-cover sm:hidden" />
          </li>
        ))}
      </ul>

      <div
        ref={preview}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 z-10 hidden w-[22rem] -translate-x-1/2 -translate-y-1/2 sm:block"
      >
        {ROWS.map((it, i) => (
          <img
            key={it.title}
            src={it.image}
            alt=""
            className="absolute inset-0 aspect-[4/3] w-full object-cover transition-[opacity,clip-path] duration-500 ease-out"
            style={{
              opacity: active === i ? 1 : 0,
              clipPath: active === i ? 'inset(0% 0% 0% 0%)' : 'inset(50% 0% 50% 0%)',
            }}
          />
        ))}
        <div className="aspect-[4/3] w-full" />
      </div>
    </div>
  );
}

export default function News() {
  const leadRef = useRef(null);

  useEffect(() => {
    const el = leadRef.current;
    if (!el || prefersReduced()) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(el.querySelector('[data-lead-img]'), { clipPath: 'inset(0% 0% 100% 0%)' }, {
        clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'power4.inOut',
        scrollTrigger: { trigger: el, start: 'top 78%', once: true },
      });
      gsap.fromTo(el.querySelector('img'), { scale: 1.25 }, {
        scale: 1, duration: 2, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 78%', once: true },
      });
      gsap.from(el.querySelectorAll('[data-lead]'), {
        y: 30, autoAlpha: 0, duration: 1, stagger: 0.1, delay: 0.5, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 78%', once: true },
      });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section id="news" className="relative bg-night py-28 sm:py-36">
      <div className="frame">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 className="display text-[15vw] sm:text-[10vw] lg:text-[7.5vw]">Updates</h2>
          <p className="label pb-3">03 / From the team</p>
        </div>

        <article ref={leadRef} className="mt-14 grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-16">
          <div data-lead-img className="relative aspect-[4/3] overflow-hidden bg-night-2">
            <img src={LEAD.image} alt={LEAD.alt} loading="lazy" className="h-full w-full object-cover" />
          </div>
          <div className="flex flex-col justify-end">
            <div data-lead className="flex gap-4">
              <time className="label text-paper-60">{LEAD.date}</time>
              <span className="label">{LEAD.kicker}</span>
            </div>
            <h3
              data-lead
              className="mt-5 text-[8vw] font-semibold leading-[1] tracking-[-0.03em] sm:text-[5vw] lg:text-[3.2vw]"
              style={{ fontStretch: '115%' }}
            >
              {LEAD.title}
            </h3>
            <p data-lead className="mt-6 max-w-md text-[16px] leading-relaxed text-paper-60">{LEAD.body}</p>
          </div>
        </article>

        <Rows />

        <a href="https://t.me/humoracinguz" target="_blank" rel="noreferrer" className="link-arrow mt-14">
          The team&apos;s channel <span className="arr" aria-hidden="true">→</span>
        </a>
      </div>
    </section>
  );
}
