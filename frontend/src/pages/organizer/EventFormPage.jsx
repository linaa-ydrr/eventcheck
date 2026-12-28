import { useNavigate, useParams } from 'react-router-dom';
import EventForm from '../../components/events/EventForm';
import { PageContainer } from '../../components/layout/Layout';
import { ErrorState } from '../../components/ui/Message';
import { PageLoader } from '../../components/ui/Spinner';
import { useApi } from '../../hooks/useApi';
import { usePageTitle } from '../../hooks/usePageTitle';
import { api } from '../../lib/api';
import { toast } from '../../stores/toasts';

/** Sert à la création et à la modification, selon la présence d'un identifiant dans l'adresse. */
export default function EventFormPage() {
  const { eventId } = useParams();
  const isNew = !eventId;
  const title = isNew ? 'Créer un événement' : 'Modifier l’événement';
  usePageTitle(title);
  const navigate = useNavigate();
  const {
    data: event,
    error,
    reload,
  } = useApi(isNew ? null : `/organizer/events/${encodeURIComponent(eventId)}`);

  const handleSubmit = async (body) => {
    const saved = isNew
      ? await api.post('/events', body)
      : await api.patch(`/events/${event.id}`, body);
    toast.success(isNew ? 'Événement créé.' : 'Modifications enregistrées.');
    navigate(`/organisateur/evenements/${saved.id}`);
  };

  if (!isNew && !event && !error) return <PageLoader />;
  return (
    <PageContainer narrow>
      <h1 className="mb-8 text-4xl">{title}</h1>
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (
        <EventForm
          event={event}
          submitLabel={isNew ? 'Créer l’événement' : 'Enregistrer'}
          cancelTo={isNew ? '/organisateur' : `/organisateur/evenements/${eventId}`}
          onSubmit={handleSubmit}
        />
      )}
    </PageContainer>
  );
}
