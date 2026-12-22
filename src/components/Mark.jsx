/** The wings, as drawn on the team poster. */
export default function Mark({ className = 'h-6 w-auto' }) {
  return (
    <svg viewBox="0 0 120 54" className={className} aria-hidden="true" fill="currentColor">
      <path d="M60 6c-9 0-17 5-22 12 7-4 15-6 22-6s15 2 22 6c-5-7-13-12-22-12Z" />
      <path d="M60 20c-12 0-23 5-31 13 9-5 20-8 31-8s22 3 31 8c-8-8-19-13-31-13Z" opacity=".7" />
      <path d="M60 34c-14 0-27 5-37 13 11-5 24-8 37-8s26 3 37 8c-10-8-23-13-37-13Z" opacity=".4" />
    </svg>
  );
}
