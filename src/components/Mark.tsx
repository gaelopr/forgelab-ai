/**
 * The OPENLEARN mark: an open gate on a path.
 * Two posts and a node — the same shape as a milestone on a trail.
 */
export function Mark() {
  return (
    <svg
      className="brand-mark"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M3 20V7.5L9 4v16" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M9 10l6-3v13" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" opacity="0.45" />
      <circle cx="18.5" cy="6.5" r="2" fill="currentColor" />
    </svg>
  );
}
