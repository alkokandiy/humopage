import { useEffect, useRef } from 'react';
import { gsap, prefersReduced, useReveal } from '../lib/motion';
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
    'Humo Racing is the official Formula Student team of Turin Polytechnic University in Tashkent. Every year the competition draws over 600 universities, and every year each of them arrives with a car designed from nothing. This is the first one from Uzbekistan.',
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

function Card({ item, index }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReduced()) return undefined;

    const ctx = gsap.context(() => {
      // Cards arrive from alternating sides with a slight rotation, so the
      // list assembles rather than fading in as one block.
      gsap.from(el, {
        y: 70,
        autoAlpha: 0,
        rotateZ: index % 2 ? -1.4 : 1.4,
        duration: 1,
        ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      });

      // The image drifts inside its frame as the card passes, which gives
      // each one depth without any of them moving relative to the page.
      const img = el.querySelector('img');
      if (img) {
        gsap.fromTo(
          img,
          { yPercent: -7 },
          {
            yPercent: 7,
            ease: 'none',
            scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true },
          },
        );
      }
    }, el);

    return () => ctx.revert();
  }, [index]);

  return (
    <article
      ref={ref}
      className={`group relative flex flex-col overflow-hidden rounded-xl border border-white/10 bg-white/[0.02] transition-colors duration-500 hover:border-aether/40 ${
        index % 2 ? 'sm:mt-16' : ''
      }`}
    >
      {item.image && (
        <div className="relative aspect-[16/10] overflow-hidden">
          <img
            src={item.image}
            alt={item.alt}
            loading="lazy"
            className="h-[114%] w-full scale-105 object-cover transition-transform duration-[1.2s] group-hover:scale-110"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian-deep/70 via-transparent to-transparent" />
        </div>
      )}
      <div className="flex flex-1 flex-col p-6 sm:p-7">
        <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.24em]">
          <span className="text-gold">{item.kicker}</span>
          <span className="h-px flex-1 bg-white/10" />
          <time className="text-white/35">{item.date}</time>
        </div>
        <h3 className="mt-4 font-display text-xl font-semibold leading-snug text-white">
          {item.title}
        </h3>
        <p className="mt-3 text-sm leading-relaxed text-white/55">{item.body}</p>
      </div>
    </article>
  );
}

export default function News() {
  const headRef = useReveal({ stagger: 0.1 });
  const leadRef = useRef(null);

  useEffect(() => {
    const el = leadRef.current;
    if (!el || prefersReduced()) return undefined;
    const ctx = gsap.context(() => {
      gsap.from(el.querySelectorAll('[data-lead]'), {
        y: 44,
        autoAlpha: 0,
        duration: 1,
        stagger: 0.1,
        ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 80%', once: true },
      });
      const img = el.querySelector('img');
      if (img) {
        gsap.fromTo(
          img,
          { scale: 1.16 },
          {
            scale: 1,
            duration: 1.6,
            ease: 'power2.out',
            scrollTrigger: { trigger: el, start: 'top 85%', once: true },
          },
        );
      }
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section id="news" className="relative overflow-hidden bg-obsidian-deep py-24 sm:py-32">
      <div className="blueprint-grid absolute inset-0 opacity-50" />

      <div className="relative mx-auto max-w-6xl px-6">
        <div ref={headRef}>
          <p data-reveal className="font-mono text-[11px] uppercase tracking-[0.32em] text-aether">
            From the team
          </p>
          <h2
            data-reveal
            className="mt-4 font-display text-[clamp(2.5rem,6vw,4.5rem)] font-bold leading-none tracking-tight text-white"
          >
            UPDATES
          </h2>
          <div data-reveal className="mt-6 h-px w-40 bg-gradient-to-r from-gold via-gold/40 to-transparent" />
        </div>

        {/* Lead story. */}
        <div
          ref={leadRef}
          className="mt-16 grid gap-10 overflow-hidden rounded-xl border border-white/10 bg-white/[0.02] lg:grid-cols-5 lg:gap-0"
        >
          <div className="relative aspect-[4/3] overflow-hidden lg:col-span-3 lg:aspect-auto">
            <img
              src={LEAD.image}
              alt={LEAD.alt}
              loading="lazy"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-2">
            <div data-lead className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.24em]">
              <span className="text-gold">{LEAD.kicker}</span>
              <span className="h-px flex-1 bg-white/10" />
              <time className="text-white/35">{LEAD.date}</time>
            </div>
            <h3
              data-lead
              className="mt-5 font-display text-2xl font-bold leading-tight text-white sm:text-3xl"
            >
              {LEAD.title}
            </h3>
            <p data-lead className="mt-4 text-sm leading-relaxed text-white/60">
              {LEAD.body}
            </p>
          </div>
        </div>

        <div className="mt-8 grid gap-8 sm:grid-cols-2">
          {ITEMS.map((item, i) => (
            <Card key={item.title} item={item} index={i} />
          ))}
        </div>

        <a
          href="https://t.me/formulastudentuz"
          target="_blank"
          rel="noreferrer"
          className="mt-14 inline-flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.22em] text-white/45 transition hover:text-gold"
        >
          More on the team channel
          <span aria-hidden="true">&rarr;</span>
        </a>
      </div>
    </section>
  );
}
