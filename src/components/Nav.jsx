import { useEffect, useState } from 'react';
import Mark from './Mark';

const LINKS = [
  ['The team', '#team'],
  ['The car', '#car'],
  ['Updates', '#news'],
];

/**
 * Hides on the way down, returns on the way up, and only gains a backdrop
 * once it is over content -- so it is never a bar sitting on top of the car.
 */
export default function Nav() {
  const [hidden, setHidden] = useState(false);
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setSolid(y > window.innerHeight * 0.6);
      setHidden(y > 120 && y > last);
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.documentElement.style.overflow = open ? 'hidden' : '';
  }, [open]);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-[transform,background-color] duration-500 ${
          hidden && !open ? '-translate-y-full' : 'translate-y-0'
        } ${solid && !open ? 'bg-night/80 backdrop-blur-md' : 'bg-transparent'}`}
        style={{ transitionTimingFunction: 'cubic-bezier(0.65,0,0.35,1)' }}
      >
        <div className="frame flex h-16 items-center justify-between sm:h-20">
          <a href="#top" className="flex items-center gap-3 text-paper" onClick={() => setOpen(false)}>
            <Mark className="h-5 w-auto text-signal" />
            <span className="text-[13px] font-bold uppercase tracking-[0.02em]" style={{ fontStretch: '125%' }}>
              Humo Racing
            </span>
          </a>
          <nav className="hidden items-center gap-10 md:flex">
            {LINKS.map(([label, href]) => (
              <a key={href} href={href} className="link-arrow text-paper-80 hover:text-paper">{label}</a>
            ))}
          </nav>
          <button
            type="button"
            className="label text-paper md:hidden"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? 'Close' : 'Menu'}
          </button>
        </div>
      </header>

      <div
        className={`fixed inset-0 z-40 flex flex-col justify-end bg-night px-5 pb-12 transition-[clip-path] duration-700 md:hidden ${
          open ? '[clip-path:inset(0_0_0_0)]' : 'pointer-events-none [clip-path:inset(0_0_100%_0)]'
        }`}
        style={{ transitionTimingFunction: 'cubic-bezier(0.65,0,0.35,1)' }}
      >
        <ul className="space-y-2">
          {LINKS.map(([label, href]) => (
            <li key={href}>
              <a href={href} onClick={() => setOpen(false)} className="display block text-[15vw]">{label}</a>
            </li>
          ))}
        </ul>
        <p className="label mt-10">Formula Student · Tashkent · 2026</p>
      </div>
    </>
  );
}
