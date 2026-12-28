import { useEffect, useRef } from 'react';
import { formatLongDate } from '../../lib/format';
import { CATEGORIES } from '../../lib/labels';
import Button from '../ui/Button';
import { OUTCOMES } from './scanOutcomes';

/** Résultat en plein écran, lisible à bout de bras. */
export default function ScanResult({ outcome, onNext }) {
  const { title, icon: Icon, className, advice, vibration } = OUTCOMES[outcome.kind];
  const {
    holder_name: holder,
    category,
    student_card_number: card,
    used_at: usedAt,
  } = outcome.details;
  const buttonRef = useRef(null);

  useEffect(() => {
    navigator.vibrate?.(vibration);
    buttonRef.current?.querySelector('button').focus({ preventScroll: true });
  }, [vibration]);

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="scan-title"
      data-outcome={outcome.kind}
      className={`fixed inset-0 z-40 flex flex-col items-center justify-center gap-5 overflow-y-auto p-6 text-center ${className}`}
    >
      <Icon aria-hidden className="size-28 shrink-0 sm:size-36" strokeWidth={1.5} />
      <h2 id="scan-title" className="text-4xl sm:text-5xl">
        {title ?? outcome.message}
      </h2>
      {holder && (
        <div className="text-xl">
          <p className="font-semibold">{holder}</p>
          <p>Billet {CATEGORIES[category].label}</p>
          {category === 'ETUDIANT' && card && <p>Carte étudiant à vérifier : {card}</p>}
          {outcome.kind === 'DEJA_SCANNE' && <p>{formatLongDate(usedAt)}</p>}
        </div>
      )}
      {advice && <p className="max-w-md text-lg">{advice}</p>}
      {outcome.kind === 'ERREUR' && <p className="max-w-md">{outcome.message}</p>}
      <div ref={buttonRef} className="mt-4 w-full max-w-xs">
        <Button variant="outline" onClick={onNext} className="min-h-14 w-full text-lg">
          Scanner le billet suivant
        </Button>
      </div>
    </div>
  );
}
