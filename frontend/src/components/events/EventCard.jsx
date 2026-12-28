import { CalendarDays, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDateTime, plural } from '../../lib/format';
import { EVENT_TYPES } from '../../lib/labels';
import Badge from '../ui/Badge';
import EventPattern from './EventPattern';

export default function EventCard({ event }) {
  const remaining = event.categories.reduce((sum, category) => sum + category.remaining, 0);
  const type = EVENT_TYPES[event.event_type];
  return (
    <article className="relative flex flex-col overflow-hidden rounded-xl border border-line bg-white focus-within:border-brand hover:border-brand">
      <EventPattern seed={event.id} type={event.event_type} className="h-24" />
      <div className="flex grow flex-col p-5">
        <div className="flex items-center gap-2 text-sm font-medium text-muted">
          <type.icon aria-hidden className="size-4" />
          {type.label}
        </div>
        <h3 className="mt-1.5 text-xl leading-snug">
          <Link
            to={`/evenements/${event.id}`}
            className="outline-none after:absolute after:inset-0"
          >
            {event.title}
          </Link>
        </h3>
        <dl className="mt-3 mb-5 space-y-1.5 text-muted">
          <div className="flex gap-2">
            <dt className="pt-0.5">
              <CalendarDays aria-hidden className="size-5" />
              <span className="sr-only">Date</span>
            </dt>
            <dd>{formatDateTime(event.start_at)}</dd>
          </div>
          <div className="flex gap-2">
            <dt className="pt-0.5">
              <MapPin aria-hidden className="size-5" />
              <span className="sr-only">Lieu</span>
            </dt>
            <dd>
              {event.venue}, {event.city}
            </dd>
          </div>
        </dl>
        <div className="mt-auto">
          {remaining > 0 ? (
            <Badge tone={remaining <= 10 ? 'warn' : 'ok'}>
              {plural(remaining, 'place restante', 'places restantes')}
            </Badge>
          ) : (
            <Badge tone="stop">Complet</Badge>
          )}
        </div>
      </div>
    </article>
  );
}

export const EVENT_GRID = 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3';
