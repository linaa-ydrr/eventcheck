import { QrCode, Ticket } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import EventPattern from '../components/events/EventPattern';
import { PageContainer } from '../components/layout/Layout';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import { EmptyState, ErrorState } from '../components/ui/Message';
import { SkeletonList } from '../components/ui/Skeleton';
import { useApi } from '../hooks/useApi';
import { usePageTitle } from '../hooks/usePageTitle';
import { formatDateTime } from '../lib/format';
import { CATEGORIES, TICKET_STATUS } from '../lib/labels';

function TicketRow({ ticket }) {
  const { event } = ticket;
  const status = TICKET_STATUS[ticket.status];
  return (
    <li className="relative flex overflow-hidden rounded-xl border border-line bg-white hover:border-brand">
      <div className="w-16 shrink-0 sm:w-36">
        <EventPattern seed={event.id} type={event.event_type} className="h-full" />
      </div>
      <div className="flex grow flex-wrap items-center justify-between gap-3 border-l-2 border-dashed border-line p-4">
        <div>
          <h3 className="text-lg">
            <Link to={`/mes-billets/${ticket.public_id}`} className="after:absolute after:inset-0">
              {event.title}
            </Link>
          </h3>
          <p className="text-muted">
            {formatDateTime(event.start_at)}, {event.city}
          </p>
          <p className="text-muted">Billet {CATEGORIES[ticket.category].label}</p>
        </div>
        <Badge tone={status.tone} icon={QrCode}>
          {status.label}
        </Badge>
      </div>
    </li>
  );
}

function TicketList({ title, tickets }) {
  if (tickets.length === 0) return null;
  return (
    <section className="mt-8">
      <h2 className="mb-4 text-2xl">{title}</h2>
      <ul className="space-y-4">
        {tickets.map((ticket) => (
          <TicketRow key={ticket.public_id} ticket={ticket} />
        ))}
      </ul>
    </section>
  );
}

export default function MyTicketsPage() {
  usePageTitle('Mes billets');
  const [openedAt] = useState(() => Date.now());
  const { data, error, loading, reload } = useApi('/tickets');
  const isUpcoming = (ticket) => new Date(ticket.event.end_at).getTime() >= openedAt;

  return (
    <PageContainer narrow>
      <h1 className="text-4xl">Mes billets</h1>
      {loading && !data && <SkeletonList className="mt-8 space-y-4" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data?.length === 0 && (
        <div className="mt-8">
          <EmptyState
            icon={Ticket}
            title="Vous n’avez pas encore de billet"
            action={<Button to="/evenements">Voir les événements</Button>}
          >
            Réservez une place : votre QR code apparaîtra ici.
          </EmptyState>
        </div>
      )}
      {data && (
        <>
          <TicketList title="À venir" tickets={data.filter(isUpcoming)} />
          <TicketList title="Passés" tickets={data.filter((ticket) => !isUpcoming(ticket))} />
        </>
      )}
    </PageContainer>
  );
}
