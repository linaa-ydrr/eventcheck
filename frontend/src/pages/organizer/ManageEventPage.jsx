import { ArrowLeft, Eye, KeyRound, Pencil, ScanLine, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ParticipantTable from '../../components/events/ParticipantTable';
import { PageContainer } from '../../components/layout/Layout';
import Button from '../../components/ui/Button';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { ErrorState } from '../../components/ui/Message';
import SeatBar from '../../components/ui/SeatBar';
import { SkeletonList } from '../../components/ui/Skeleton';
import { PageLoader } from '../../components/ui/Spinner';
import { useApi } from '../../hooks/useApi';
import { usePageTitle } from '../../hooks/usePageTitle';
import { api } from '../../lib/api';
import { formatLongDate, formatTimeRange, plural } from '../../lib/format';
import { CATEGORIES } from '../../lib/labels';
import { totals } from '../../lib/seats';
import { toast } from '../../stores/toasts';

export default function ManageEventPage() {
  const { eventId } = useParams();
  const id = encodeURIComponent(eventId);
  const navigate = useNavigate();
  const { data: event, error, reload } = useApi(`/organizer/events/${id}`);
  const participants = useApi(event ? `/events/${id}/participants` : null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  usePageTitle(event?.title ?? 'Mon événement');

  if (error) {
    return (
      <PageContainer narrow>
        <ErrorState error={error} onRetry={reload} />
        <Button to="/organisateur" variant="ghost" icon={ArrowLeft}>
          Mes événements
        </Button>
      </PageContainer>
    );
  }
  if (!event) return <PageLoader label="Chargement de l’événement…" />;

  const { booked } = totals(event);

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await api.delete(`/events/${event.id}`);
      toast.success('Événement supprimé.');
      navigate('/organisateur');
    } catch (requestError) {
      toast.error(requestError.message);
      setIsDeleting(false);
      setIsConfirming(false);
      reload();
    }
  };

  return (
    <PageContainer>
      <Button to="/organisateur" variant="ghost" icon={ArrowLeft}>
        Mes événements
      </Button>
      <header className="mt-3 flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="text-4xl">{event.title}</h1>
          <p className="mt-2 text-lg text-muted">
            {formatLongDate(event.start_at)}. {formatTimeRange(event.start_at, event.end_at)}.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button to={`/organisateur/evenements/${event.id}/scanner`} icon={ScanLine}>
            Scanner les billets
          </Button>
          <Button
            to={`/organisateur/evenements/${event.id}/modifier`}
            variant="outline"
            icon={Pencil}
          >
            Modifier
          </Button>
          <Button to={`/evenements/${event.id}`} variant="outline" icon={Eye}>
            Voir la page publique
          </Button>
        </div>
      </header>

      <section
        aria-label="Remplissage"
        className="mt-8 grid gap-6 rounded-2xl border border-line bg-white p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4"
      >
        {event.categories.map((category) => (
          <SeatBar
            key={category.id}
            label={CATEGORIES[category.name].label}
            value={category.booked_count}
            max={category.quota}
          />
        ))}
        <SeatBar
          label="Entrées"
          value={event.used_count}
          max={booked}
          caption={`${event.used_count} sur ${plural(booked, 'billet')}`}
        />
      </section>

      {event.staff_code && (
        <p className="mt-4 flex flex-wrap items-center gap-2">
          <KeyRound aria-hidden className="size-5 text-brand" />
          Code à donner à votre équipe pour les billets Staff :
          <strong className="rounded bg-brand-soft px-2 py-0.5">{event.staff_code}</strong>
        </p>
      )}

      <section className="mt-10">
        <h2 className="mb-4 text-2xl">Participants</h2>
        {participants.error && (
          <ErrorState error={participants.error} onRetry={participants.reload} />
        )}
        {participants.loading && !participants.data && <SkeletonList itemClassName="h-16" />}
        {participants.data && <ParticipantTable participants={participants.data} />}
      </section>

      <section className="mt-12 border-t border-line pt-6">
        <Button
          variant="outline"
          icon={Trash2}
          disabled={booked > 0}
          onClick={() => setIsConfirming(true)}
        >
          Supprimer l’événement
        </Button>
        {booked > 0 && (
          <p className="mt-2 text-sm text-muted">
            Suppression impossible : des participants ont déjà un billet.
          </p>
        )}
      </section>

      {isConfirming && (
        <ConfirmDialog
          title="Supprimer cet événement ?"
          confirmLabel="Supprimer l’événement"
          loading={isDeleting}
          onConfirm={handleDelete}
          onClose={() => setIsConfirming(false)}
        >
          « {event.title} » disparaîtra définitivement du site.
        </ConfirmDialog>
      )}
    </PageContainer>
  );
}
