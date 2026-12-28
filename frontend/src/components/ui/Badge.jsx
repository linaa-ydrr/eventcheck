const TONES = {
  ok: 'bg-ok-soft text-ok',
  stop: 'bg-stop-soft text-stop',
  warn: 'bg-warn-soft text-warn',
  brand: 'bg-brand-soft text-brand-dark',
  neutral: 'bg-ink/10 text-ink',
};

export default function Badge({ tone = 'neutral', icon: Icon, children }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-sm font-semibold whitespace-nowrap ${TONES[tone]}`}
    >
      {Icon && <Icon aria-hidden className="size-4" />}
      {children}
    </span>
  );
}
