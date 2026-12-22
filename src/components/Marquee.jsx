/**
 * The divisions, moving. Content is rendered twice and the track travels
 * half its width, so the loop closes at any viewport. Alternate entries are
 * outlined, so the band has rhythm rather than reading as one long string.
 */
export default function Marquee({ items, className = '' }) {
  const run = [...items, ...items];
  return (
    <div className={`marquee relative overflow-hidden border-y border-paper-12 py-6 sm:py-8 ${className}`} aria-hidden="true">
      <div className="marquee-track">
        {run.map((item, i) => (
          <span
            // eslint-disable-next-line react/no-array-index-key
            key={`${item}-${i}`}
            className={`display shrink-0 whitespace-nowrap px-6 text-[9vw] sm:px-10 sm:text-[5.2vw] ${i % 2 ? 'outline-text' : 'text-paper'}`}
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}
