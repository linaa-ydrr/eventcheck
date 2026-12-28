import { plural } from '../../lib/format';

/** Remplissage d'une catégorie : la barre pleine signifie « complet ». */
export default function SeatBar({ label, value, max, caption }) {
  const percent = max ? Math.round((value / max) * 100) : 0;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-semibold">{label}</span>
        <span className="text-sm text-muted tabular-nums">
          {caption ?? `${value} sur ${plural(max, 'place')}`}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={max}
        className="mt-2 h-2 overflow-hidden rounded-full bg-ink/10"
      >
        <div className="h-full bg-brand" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
