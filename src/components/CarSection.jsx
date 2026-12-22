import CarCover from './CarCover';
import { useReveal } from '../lib/motion';
import render from '../assets/images/humo-01-render-1280.webp';

// Only what is known. The previous sheet listed a combustion powertrain and
// a tubular steel chassis for a car the team described as electric, and a
// weight nobody measured.
const SHEET = [
  ['Car', 'HUMO-01'],
  ['Class', 'Formula Student, electric'],
  ['Team', 'Turin Polytechnic University in Tashkent'],
  ['Designed', 'Early 2026 – October 2026'],
  ['Status', 'Designed in CAD; not manufactured'],
];

export default function CarSection() {
  const head = useReveal();
  const body = useReveal({ y: 30 });

  return (
    <section id="car" className="relative bg-night py-28 sm:py-36">
      <div className="frame">
        <div ref={head} className="flex flex-wrap items-end justify-between gap-6">
          <h2 className="display text-[15vw] sm:text-[10vw] lg:text-[7.5vw]">The car</h2>
          <p className="label pb-3">02 / HUMO-01</p>
        </div>

        <div className="mt-12 sm:mt-16">
          <CarCover src={render} alt="HUMO-01 under a grey car cover; move across it to lift the fabric" />
        </div>

        <div ref={body} className="mt-16 grid gap-14 lg:grid-cols-[1fr_1fr] lg:gap-24">
          <div className="space-y-5 text-[17px] leading-[1.65] text-paper-80">
            <p>
              HUMO-01 was designed from a clean sheet to the Formula Student electric-vehicle
              rules. Each system had a division behind it: the chassis and suspension, the
              aerodynamic package, cooling for the motors and battery, the electronics, and
              the production data that would have taken it from screen to workshop.
            </p>
            <p className="text-paper-60">
              The programme closed in October 2026, before manufacturing began. HUMO-01
              exists as CAD and renders.
            </p>
          </div>

          <dl className="self-start">
            {SHEET.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[8.5rem_1fr] gap-4 border-t border-paper-12 py-4 last:border-b">
                <dt className="label pt-0.5">{k}</dt>
                <dd className="text-[15px] text-paper">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
