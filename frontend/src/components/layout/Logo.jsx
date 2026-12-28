export default function Logo({ inverted = false }) {
  return (
    <span className="flex items-center gap-2 font-display text-xl font-extrabold tracking-tight">
      <svg viewBox="0 0 32 32" aria-hidden className="size-8">
        <path
          className={inverted ? 'fill-white' : 'fill-brand'}
          d="M4 5h24a2 2 0 0 1 2 2v5a4 4 0 0 0 0 8v5a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-5a4 4 0 0 0 0-8V7a2 2 0 0 1 2-2Z"
        />
        <path
          className={inverted ? 'stroke-brand' : 'stroke-sun'}
          fill="none"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="m10.5 16.5 4 4 7.5-8.5"
        />
      </svg>
      EventCheck
    </span>
  );
}
