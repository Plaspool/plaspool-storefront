/** Our own kraft box, for packaging the shop has not photographed. */
export function PackageArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 56 56" aria-hidden="true" className={className}>
      <rect width="56" height="56" rx="10" fill="#ece9f8" />
      <ellipse cx="28" cy="45.5" rx="17" ry="2.6" fill="#231c50" opacity="0.14" />
      <path d="M11 20.5 28 28v17.5L11 38z" fill="#c99a63" />
      <path d="M45 20.5 28 28v17.5L45 38z" fill="#b5844c" />
      <path d="M11 20.5 28 13l17 7.5L28 28z" fill="#e2bd8c" />
      <path d="m17.2 17.8 17 7.5 4.4-2-17-7.4z" fill="#231c50" />
      <path d="M34.2 25.3v6.2l4.4-2v-6.2z" fill="#231c50" />
      <circle cx="19" cy="33.5" r="3.6" fill="none" stroke="#fff" strokeWidth="1.6" transform="skewY(8) translate(0 -2.6)" />
    </svg>
  );
}
