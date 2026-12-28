import { CircleAlert, CircleCheck, X } from 'lucide-react';
import { useToasts } from '../../stores/toasts';

export default function Toasts() {
  const { toasts, dismiss } = useToasts();
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-center gap-2 sm:left-auto sm:items-end"
    >
      {toasts.map(({ id, message, tone }) => {
        const Icon = tone === 'ok' ? CircleCheck : CircleAlert;
        return (
          <div
            key={id}
            className={`pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-lg py-2 pr-2 pl-4 text-white shadow-lg ${tone === 'ok' ? 'bg-ok' : 'bg-stop'}`}
          >
            <Icon aria-hidden className="size-5 shrink-0" />
            <p className="grow">{message}</p>
            <button
              type="button"
              onClick={() => dismiss(id)}
              aria-label="Fermer la notification"
              className="flex size-10 shrink-0 items-center justify-center rounded hover:bg-white/15"
            >
              <X className="size-5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
