import { CalendarPlus, ScanLine } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageContainer } from '../../components/layout/Layout';
import Button from '../../components/ui/Button';
import { EmptyState, ErrorState } from '../../components/ui/Message';
import { SkeletonList } from '../../components/ui/Skeleton';
import { useApi } from '../../hooks/useApi';
import { usePageTitle } from '../../hooks/usePageTitle';
import { formatDateTime } from '../../lib/format';

export default function ScannerHomePage() {
  usePageTitle('Scanner');
  const [openedAt] = useState(() => Date.now());
  const { data, error, loading, reload } = useApi('/organizer/events');
  const events = data?.filter((event) => new Date(event.end_at).getTime() >= openedAt).reverse();

  return (
    <PageContainer narrow>
      <h1 className="text-4xl">Scanner</h1>
      <p className="mt-2 mb-8 text-lg text-muted">Quel événement contrôlez-vous ?</p>
      {loading && !data && <SkeletonList itemClassName="h-20" />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {events?.length === 0 && (
        <EmptyState
          icon={CalendarPlus}
          title="Aucun événement à contrôler"
          action={<Button to="/organisateur/evenements/nouveau">Créer un événement</Button>}
        >
          Vos événements à venir apparaîtront ici.
        </EmptyState>
      )}
      <ul className="space-y-3">
        {events?.map((event) => (
          <li key={event.id}>
            <Link
              to={`/organisateur/evenements/${event.id}/scanner`}
              className="flex items-center gap-4 rounded-xl border border-line bg-white p-4 hover:border-brand"
            >
              <ScanLine aria-hidden className="size-8 shrink-0 text-brand" />
              <span>
                <span className="block font-display text-lg font-bold">{event.title}</span>
                <span className="text-muted">{formatDateTime(event.start_at)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </PageContainer>
  );
}
