import meetHumo from '../assets/news/meet-humo-racing.jpg';
import imola from '../assets/news/imola-wec.jpg';
import firstMeeting from '../assets/news/first-meeting.jpg';

// Four things the team actually did, taken from its own channel. Each one
// carries the date it happened, because a dateless update reads as filler.
const ITEMS = [
  {
    date: '5 June 2026',
    title: "Meet Humo Racing",
    body: "The official Formula Student team of Turin Polytechnic University in Tashkent, and Uzbekistan's first Formula Student EV team. We design formula-style race cars from scratch for a competition over 600 universities enter each year.",
    image: meetHumo,
    alt: 'Humo Racing team poster showing the car and the wings emblem',
  },
  {
    date: '30 June 2026',
    title: 'At the Squadra Corse PoliTO roll-out',
    body: "Seeing Turin's latest car up close is a masterclass in design integration and manufacturing — how their technical teams manage everything from aerodynamics to powertrain. We came back with notes for our own roadmap.",
  },
  {
    date: '18–19 April 2026',
    title: 'WEC at Imola',
    body: 'Two days at the World Endurance Championship round at Imola: studying how a major racing event is organised, trading engineering solutions with other Formula Student teams, and meeting people from Ferrari, Mercedes and Cadillac in the paddock.',
    image: imola,
    alt: 'Two Humo Racing members in the grandstand at the Imola circuit',
  },
  {
    date: '27 April 2026',
    title: 'The first meeting',
    body: 'The team met offline for the first time: the fundamentals, how a Formula Student team is actually run, division leaders introduced, and a working schedule everyone could build around.',
    image: firstMeeting,
    alt: 'A division leader presenting the plan to the team in a lecture hall',
  },
];

export default function News() {
  return (
    <section id="news" className="section-obsidian relative overflow-hidden py-24 sm:py-32">
      <div className="blueprint-grid absolute inset-0" />

      <div className="relative mx-auto max-w-6xl px-6">
        <p className="section-eyebrow text-aether">From the team</p>
        <h2 className="section-heading mt-3">UPDATES</h2>
        <div className="mt-6 h-px w-40 bg-gradient-to-r from-gold via-gold/40 to-transparent" />

        <div className="mt-14 grid gap-8 sm:grid-cols-2">
          {ITEMS.map((item) => (
            <article
              key={item.title}
              className="holographic-border group flex flex-col overflow-hidden rounded-lg bg-white/[0.02]"
            >
              {item.image && (
                <div className="aspect-[16/10] overflow-hidden">
                  <img
                    src={item.image}
                    alt={item.alt}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                </div>
              )}
              <div className="flex flex-1 flex-col p-6">
                <time className="font-mono text-xs uppercase tracking-[0.2em] text-aether">
                  {item.date}
                </time>
                <h3 className="mt-3 text-lg font-semibold text-white">{item.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-white/60">{item.body}</p>
              </div>
            </article>
          ))}
        </div>

        <a
          href="https://t.me/formulastudentuz"
          target="_blank"
          rel="noreferrer"
          className="mt-12 inline-block font-mono text-xs uppercase tracking-[0.2em] text-white/50 transition hover:text-gold"
        >
          More on the team channel &rarr;
        </a>
      </div>
    </section>
  );
}
