import { ArrowLeft, Copy } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { PageContainer } from '../components/layout/Layout';
import TicketStub from '../components/tickets/TicketStub';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import { ErrorState } from '../components/ui/Message';
import { PageLoader } from '../components/ui/Spinner';
import { useApi } from '../hooks/useApi';
import { usePageTitle } from '../hooks/usePageTitle';
import { formatDateTime } from '../lib/format';
import { TICKET_STATUS } from '../lib/labels';
import { toast } from '../stores/toasts';
import NotFoundPage from './NotFoundPage';

export default function TicketPage() {
  usePageTitle('Mon billet');
  const { publicId } = useParams();
  const { data: ticket, error, reload } = useApi(`/tickets/${encodeURIComponent(publicId)}`);

  if (error?.status === 404 || error?.status === 422) return <NotFoundPage />;
  if (error) {
    return (
      <PageContainer narrow>
        <ErrorState error={error} onRetry={reload} />
      </PageContainer>
    );
  }
  if (!ticket) return <PageLoader label="Chargement du billet…" />;

  const isUsed = ticket.status === 'UTILISE';
  const status = TICKET_STATUS[ticket.status];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(ticket.qr_token);
      toast.success('Code du billet copié.');
    } catch {
      toast.error('La copie est bloquée par le navigateur. Montrez le QR code.');
    }
  };

  return (
    <PageContainer narrow>
      <Button to="/mes-billets" variant="ghost" icon={ArrowLeft}>
        Mes billets
      </Button>
      <div className="mt-4 flex flex-col items-center gap-6">
        <h1 className="sr-only">Mon billet</h1>
        <div className="flex w-full max-w-sm justify-center rounded-2xl shadow-[0_18px_40px_-20px_rgb(16_32_74/0.45)]">
          <TicketStub ticket={ticket}>
            <div className="mt-2 flex flex-col items-center gap-2 text-center">
              <Badge tone={status.tone}>{status.label}</Badge>
              <p className="text-sm text-muted">
                {isUsed
                  ? `Entrée validée : ${formatDateTime(ticket.used_at)}`
                  : 'Montrez ce code à l’entrée. Il ne fonctionne qu’une fois.'}
              </p>
            </div>
          </TicketStub>
        </div>
        {!isUsed && (
          <div className="max-w-sm text-center">
            <Button variant="outline" icon={Copy} onClick={handleCopy}>
              Copier le code du billet
            </Button>
            <p className="mt-2 text-sm text-muted">
              Utile si la caméra du contrôle ne marche pas. Ne le partagez pas : la première
              personne qui l’utilise entre à votre place.
            </p>
          </div>
        )}
      </div>
    </PageContainer>
  );
}
