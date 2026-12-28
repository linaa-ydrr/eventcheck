import { Eye, EyeOff } from 'lucide-react';
import { useId, useState } from 'react';

const CONTROL =
  'w-full rounded-lg border bg-white px-3 py-2.5 text-base text-ink placeholder:text-muted/70 disabled:bg-paper';

/** Champ de formulaire avec étiquette, aide et message d'erreur reliés pour l'accessibilité. */
export default function Field({
  label,
  hint,
  error,
  as: Control = 'input',
  className = '',
  children,
  ...props
}) {
  const id = useId();
  const [isVisible, setIsVisible] = useState(false);
  const isPassword = props.type === 'password';
  const describedBy = error || hint ? `${id}-help` : undefined;

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-medium">
        {label}
      </label>
      <div className="relative">
        <Control
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          {...props}
          type={isPassword && isVisible ? 'text' : props.type}
          className={`${CONTROL} ${error ? 'border-stop' : 'border-ink/25'} ${isPassword ? 'pr-12' : ''}`}
        >
          {children}
        </Control>
        {isPassword && (
          <button
            type="button"
            onClick={() => setIsVisible(!isVisible)}
            aria-label={isVisible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted hover:text-ink"
          >
            {isVisible ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
          </button>
        )}
      </div>
      {(error || hint) && (
        <p id={describedBy} className={`mt-1.5 text-sm ${error ? 'text-stop' : 'text-muted'}`}>
          {error || hint}
        </p>
      )}
    </div>
  );
}
