import { CalendarPlus, Plus, ScanLine } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageContainer } from '../../components/layout/Layout';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { EmptyState, ErrorState } from '../../components/ui/Message';
import SeatBar from '../../components/ui/SeatBar';
import { SkeletonList } from '../../components/ui/Skeleton';
import { useApi } from '../../hooks/useApi';
import { usePageTitle } from '../../hooks/usePageTitle';
import { formatDateTime, plural } from '../../lib/format';
import { totals } from '../../lib/seats';

function EventRow({ event, isPast }) {
  const { booked, quota } = totals(event);
  return (
    <li className="grid items-center gap-4 rounded-xl border border-line bg-white p-5 md:grid-cols-[1.6fr_1fr_auto]">
      <div>
        <h3 className="text-xl">
          <Link to={`/organisateur/evenements/${event.id}`} className="hover:underline">
            {event.title}
          </Link>
        </h3>
        <p className="text-muted">
          {formatDateTime(event.start_at)}, {event.city}
        </p>
        {isPast && (
          <div className="mt-2">
            <Badge>Terminé</Badge>
          </div>
        )}
      </div>
      {isPast ? (
        <SeatBar
          label="Présence"
          value={event.used_count}
          max={booked}
          caption={`${event.used_count} sur ${plural(booked, 'inscrit')}`}
        />
      ) : (
        <SeatBar label="Réservations" value={booked} max={quota} />
      )}
      <div className="flex gap-2">
        <Button to={`/organisateur/evenements/${event.id}`} variant="outline">
          Gérer
        </Button>
        {!isPast && (
          <Button to={`/organisateur/evenements/${event.id}/scanner`} icon={ScanLine}>
            Scanner
          </Button>
        )}
      </div>
    </li>
  );
}

function EventList({ title, events, isPast }) {
  if (events.length === 0) return null;
  return (
    <section className="mt-10">
      <h2 className="mb-4 text-2xl">{title}</h2>
      <ul className="space-y-4">
        {events.map((event) => (
          <EventRow key={event.id} event={event} isPast={isPast} />
        ))}
      </ul>
    </section>
  );
}

export default function DashboardPage() {
  usePageTitle('Mes événements');
  const [openedAt] = useState(() => Date.now());
  const { data, error, loading, reload } = useApi('/organizer/events');
  const isPast = (event) => new Date(event.end_at).getTime() < openedAt;
  // L'API trie du plus récent au plus ancien : on inverse pour voir d'abord le prochain événement.
  const upcoming = data?.filter((event) => !isPast(event)).reverse() ?? [];
  const past = data?.filter(isPast) ?? [];

  return (
    <PageContainer>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl">Mes événements</h1>
        <Button to="/organisateur/evenements/nouveau" icon={Plus}>
          Créer un événement
        </Button>
      </div>
      {loading && !data && <SkeletonList className="mt-8 space-y-4" itemClassName="h-28" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data?.length === 0 && (
        <div className="mt-8">
          <EmptyState icon={CalendarPlus} title="Vous n’avez pas encore d’événement">
            Créez le premier : choisissez une date, un lieu et le nombre de places.
          </EmptyState>
        </div>
      )}
      <EventList title="À venir" events={upcoming} isPast={false} />
      <EventList title="Passés" events={past} isPast />
    </PageContainer>
  );
}
