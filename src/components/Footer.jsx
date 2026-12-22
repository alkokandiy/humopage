import Mark from './Mark';

export default function Footer() {
  return (
    <footer className="overflow-hidden bg-night pt-20">
      <div className="frame flex flex-wrap items-end justify-between gap-6 pb-8">
        <div className="flex items-center gap-3">
          <Mark className="h-5 w-auto text-signal" />
          <span className="label text-paper-60">Humo Racing · Turin Polytechnic University in Tashkent</span>
        </div>
        <span className="label">2026</span>
      </div>
      {/* The name once more, cut off by the bottom of the page. */}
      <p aria-hidden="true" className="display -mb-[3.2vw] select-none whitespace-nowrap text-center text-[23vw] text-paper-6">
        HUMO
      </p>
    </footer>
  );
}
