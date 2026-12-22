/**
 * A band of text that keeps moving. Content is rendered twice and the track
 * travels exactly half its own width, so the loop closes seamlessly at any
 * viewport without measuring anything in JavaScript.
 */
export default function Marquee({ items, className = '' }) {
  const run = [...items, ...items];
  return (
    <div
      className={`relative overflow-hidden border-y border-white/10 bg-white/[0.015] py-5 ${className}`}
      aria-hidden="true"
    >
      <div className="marquee-track">
        {run.map((item, i) => (
          <span
            key={`${item}-${i}`}
            className="flex shrink-0 items-center gap-6 whitespace-nowrap px-6 font-display text-sm font-medium uppercase tracking-[0.18em] text-white/35"
          >
            {item}
            <span className="inline-block h-1 w-1 rounded-full bg-gold/70" />
          </span>
        ))}
      </div>
      {/* Edges fade so the band reads as continuing past the viewport. */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-obsidian-deep to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-obsidian-deep to-transparent" />
    </div>
  );
}
