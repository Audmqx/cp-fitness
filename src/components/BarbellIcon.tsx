/** Barre d'haltérophilie vue de face, dans le même trait fin que les autres icônes. */
export function BarbellIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d="M1.5 12H4M8.5 12h7M20 12h2.5" />
      <rect x="4" y="8.5" width="2" height="7" rx="0.8" />
      <rect x="6" y="5.5" width="2.5" height="13" rx="1" />
      <rect x="15.5" y="5.5" width="2.5" height="13" rx="1" />
      <rect x="18" y="8.5" width="2" height="7" rx="0.8" />
    </svg>
  )
}
