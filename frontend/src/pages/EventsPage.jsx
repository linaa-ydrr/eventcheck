import { CalendarSearch, Search } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import EventCard, { EVENT_GRID } from '../components/events/EventCard';
import { PageContainer } from '../components/layout/Layout';
import Button from '../components/ui/Button';
import Field from '../components/ui/Field';
import { EmptyState, ErrorState } from '../components/ui/Message';
import { SkeletonList } from '../components/ui/Skeleton';
import { useApi } from '../hooks/useApi';
import { usePageTitle } from '../hooks/usePageTitle';
import { plural } from '../lib/format';
import { EVENT_TYPES } from '../lib/labels';

const PAGE_SIZE = 9;
const FILTERS = ['q', 'event_type', 'is_outdoor'];

export default function EventsPage() {
  usePageTitle('Événements');
  const [params, setParams] = useSearchParams();
  const [text, setText] = useState(params.get('q') ?? '');
  const page = Math.max(1, Number.parseInt(params.get('page'), 10) || 1);

  const query = new URLSearchParams({ page, page_size: PAGE_SIZE });
  FILTERS.forEach((name) => params.get(name) && query.set(name, params.get(name)));
  const { data, error, loading, reload } = useApi(`/events?${query}`);
  const pageCount = data ? Math.ceil(data.total / PAGE_SIZE) : 0;
  const hasFilters = FILTERS.some((name) => params.get(name));

  const change = (changes) => {
    const next = new URLSearchParams(params);
    for (const [name, value] of Object.entries({ page: '', ...changes })) {
      if (value) next.set(name, value);
      else next.delete(name);
    }
    setParams(next);
  };

  const clear = () => {
    setText('');
    setParams({});
  };

  return (
    <PageContainer>
      <h1 className="text-4xl">Événements à venir</h1>
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          change({ q: text.trim() });
        }}
        className="mt-6 mb-8 grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto]"
      >
        <Field
          label="Titre ou ville"
          type="search"
          maxLength={100}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <Field
          label="Type"
          as="select"
          value={params.get('event_type') ?? ''}
          onChange={(event) => change({ event_type: event.target.value })}
        >
          <option value="">Tous</option>
          {Object.entries(EVENT_TYPES).map(([value, { label }]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Field>
        <Field
          label="Cadre"
          as="select"
          value={params.get('is_outdoor') ?? ''}
          onChange={(event) => change({ is_outdoor: event.target.value })}
        >
          <option value="">Tous</option>
          <option value="false">En intérieur</option>
          <option value="true">En extérieur</option>
        </Field>
        <Button type="submit" icon={Search}>
          Rechercher
        </Button>
      </form>

      {loading && !data && <SkeletonList count={6} itemClassName="h-80" className={EVENT_GRID} />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data?.items.length === 0 && (
        <EmptyState
          icon={CalendarSearch}
          title={hasFilters ? 'Aucun événement ne correspond' : 'Aucun événement annoncé'}
          action={hasFilters && <Button onClick={clear}>Effacer les filtres</Button>}
        >
          {hasFilters
            ? 'Essayez un autre mot, ou retirez un filtre.'
            : 'Les prochains événements des clubs apparaîtront ici.'}
        </EmptyState>
      )}
      {data?.items.length > 0 && (
        <>
          <p className="mb-4 text-muted" aria-live="polite">
            {plural(data.total, 'événement')}
          </p>
          <div className={EVENT_GRID}>
            {data.items.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </>
      )}
      {pageCount > 1 && (
        <nav aria-label="Pages" className="mt-8 flex items-center justify-center gap-4">
          <Button
            variant="outline"
            disabled={page <= 1}
            onClick={() => change({ page: String(page - 1) })}
          >
            Précédent
          </Button>
          <span className="tabular-nums">
            Page {page} sur {pageCount}
          </span>
          <Button
            variant="outline"
            disabled={page >= pageCount}
            onClick={() => change({ page: String(page + 1) })}
          >
            Suivant
          </Button>
        </nav>
      )}
    </PageContainer>
  );
}
