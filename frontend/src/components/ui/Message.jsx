import { CircleAlert, CircleCheck, Info } from 'lucide-react';
import Button from './Button';

const TONES = {
  stop: { icon: CircleAlert, className: 'bg-stop-soft text-stop' },
  ok: { icon: CircleCheck, className: 'bg-ok-soft text-ok' },
  info: { icon: Info, className: 'bg-brand-soft text-ink' },
};

/** Bandeau d'information ou d'erreur dans une page ou un formulaire. */
export default function Message({ tone = 'stop', children }) {
  const { icon: Icon, className } = TONES[tone];
  return (
    <div
      role={tone === 'stop' ? 'alert' : 'status'}
      className={`flex gap-3 rounded-lg px-4 py-3 ${className}`}
    >
      <Icon aria-hidden className="mt-0.5 size-5 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="space-y-4 py-6">
      <Message>{error.message}</Message>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          Réessayer
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-line px-6 py-14 text-center">
      <Icon aria-hidden className="size-10 text-brand" strokeWidth={1.5} />
      <h2 className="mt-4 text-xl">{title}</h2>
      <p className="mt-2 max-w-md text-muted">{children}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
