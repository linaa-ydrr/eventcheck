import { CalendarDays, MapPin, Settings2, Trees, UsersRound } from 'lucide-react';
import { useParams } from 'react-router-dom';
import BookingPanel from '../components/events/BookingPanel';
import EventPattern from '../components/events/EventPattern';
import WeatherPanel from '../components/events/WeatherPanel';
import { PageContainer } from '../components/layout/Layout';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import { ErrorState } from '../components/ui/Message';
import { PageLoader } from '../components/ui/Spinner';
import { useApi } from '../hooks/useApi';
import { usePageTitle } from '../hooks/usePageTitle';
import { formatLongDate, formatTimeRange } from '../lib/format';
import { EVENT_TYPES } from '../lib/labels';
import { useAuth } from '../stores/auth';
import NotFoundPage from './NotFoundPage';

function Info({ icon: Icon, children }) {
  return (
    <li className="flex gap-3">
      <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-brand" />
      <div>{children}</div>
    </li>
  );
}

export default function EventDetailPage() {
  const { eventId } = useParams();
  const user = useAuth((state) => state.user);
  const { data: event, error, reload } = useApi(`/events/${encodeURIComponent(eventId)}`);
  usePageTitle(event?.title ?? 'Événement');

  if (error?.status === 404 || error?.status === 422) return <NotFoundPage />;
  if (error) {
    return (
      <PageContainer narrow>
        <ErrorState error={error} onRetry={reload} />
      </PageContainer>
    );
  }
  if (!event) return <PageLoader label="Chargement de l’événement…" />;

  const type = EVENT_TYPES[event.event_type];
  return (
    <>
      <EventPattern seed={event.id} type={event.event_type} className="h-28 sm:h-40" />
      <PageContainer>
        <div className="grid gap-10 lg:grid-cols-[1fr_24rem]">
          <div className="space-y-8">
            <header>
              <Badge tone="brand" icon={type.icon}>
                {type.label}
              </Badge>
              <h1 className="mt-3 text-4xl leading-tight sm:text-5xl">{event.title}</h1>
              {user?.id === event.organizer_id && (
                <Button
                  to={`/organisateur/evenements/${event.id}`}
                  variant="outline"
                  icon={Settings2}
                  className="mt-4"
                >
                  Gérer cet événement
                </Button>
              )}
            </header>
            <ul className="space-y-3 text-lg">
              <Info icon={CalendarDays}>
                <p className="font-semibold">{formatLongDate(event.start_at)}</p>
                <p className="text-muted">
                  {formatTimeRange(event.start_at, event.end_at)} (heure d’Alger)
                </p>
              </Info>
              <Info icon={MapPin}>
                <p className="font-semibold">{event.venue}</p>
                <p className="text-muted">{event.city}</p>
              </Info>
              {event.is_outdoor && <Info icon={Trees}>Activité en extérieur</Info>}
              <Info icon={UsersRound}>Organisé par {event.organizer_name}</Info>
            </ul>
            <WeatherPanel event={event} />
            <section>
              <h2 className="text-2xl">À propos</h2>
              <p className="mt-3 max-w-prose leading-relaxed whitespace-pre-line">
                {event.description}
              </p>
            </section>
          </div>
          <aside className="lg:sticky lg:top-6 lg:self-start">
            <BookingPanel event={event} onStale={reload} />
          </aside>
        </div>
      </PageContainer>
    </>
  );
}
