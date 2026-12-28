import { ArrowLeft } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { outcomeFromError } from '../../components/scanner/scanOutcomes';
import QrCamera from '../../components/scanner/QrCamera';
import ScanResult from '../../components/scanner/ScanResult';
import Button from '../../components/ui/Button';
import Field from '../../components/ui/Field';
import { ErrorState } from '../../components/ui/Message';
import Spinner, { PageLoader } from '../../components/ui/Spinner';
import { useApi } from '../../hooks/useApi';
import { usePageTitle } from '../../hooks/usePageTitle';
import { api } from '../../lib/api';
import { totals } from '../../lib/seats';

export default function ScannerPage() {
  usePageTitle('Scanner');
  const { eventId } = useParams();
  const { data: event, error, reload } = useApi(`/organizer/events/${encodeURIComponent(eventId)}`);
  const [outcome, setOutcome] = useState(null);
  const [code, setCode] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  // La caméra lit le même QR code plusieurs fois par seconde : un seul contrôle à la fois.
  const isBusy = useRef(false);

  const checkToken = useCallback(
    async (token) => {
      if (isBusy.current) return;
      isBusy.current = true;
      setIsChecking(true);
      try {
        const details = await api.post(`/events/${encodeURIComponent(eventId)}/scans`, { token });
        setOutcome({ kind: 'ACCEPTE', message: details.message, details });
      } catch (requestError) {
        setOutcome(outcomeFromError(requestError));
      } finally {
        setIsChecking(false);
      }
    },
    [eventId],
  );

  const handleNext = () => {
    setOutcome(null);
    setCode('');
    isBusy.current = false;
    reload();
  };

  const handleSubmit = (submitEvent) => {
    submitEvent.preventDefault();
    if (code.trim()) checkToken(code.trim());
  };

  if (error && !event) {
    return (
      <div className="mx-auto max-w-md px-4 py-8">
        <ErrorState error={error} onRetry={reload} />
        <Button to="/organisateur" variant="ghost" icon={ArrowLeft}>
          Mes événements
        </Button>
      </div>
    );
  }
  if (!event) return <PageLoader />;

  return (
    <div className="mx-auto max-w-md px-4 py-5">
      <div className="mb-4 flex items-center gap-2">
        <Button
          to={`/organisateur/evenements/${event.id}`}
          variant="ghost"
          icon={ArrowLeft}
          aria-label="Revenir à l’événement"
          className="-ml-3"
        />
        <div className="min-w-0">
          <h1 className="truncate text-xl">{event.title}</h1>
          <p className="text-muted tabular-nums" aria-live="polite">
            {event.used_count} entrées sur {totals(event).booked} billets
          </p>
        </div>
      </div>

      <QrCamera onDecode={checkToken} />
      <p role="status" className="mt-3 flex min-h-6 items-center justify-center gap-2">
        {isChecking && (
          <>
            <Spinner /> Vérification du billet…
          </>
        )}
      </p>

      <form onSubmit={handleSubmit} className="mt-3 space-y-3 border-t border-line pt-5">
        <Field
          label="Saisir le code du billet"
          hint="Si la caméra ne marche pas : le participant copie ce code depuis son billet."
          value={code}
          maxLength={512}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          onChange={(change) => setCode(change.target.value)}
        />
        <Button
          type="submit"
          variant="outline"
          loading={isChecking}
          disabled={!code.trim()}
          className="w-full"
        >
          Vérifier ce code
        </Button>
      </form>

      {outcome && <ScanResult outcome={outcome} onNext={handleNext} />}
    </div>
  );
}
