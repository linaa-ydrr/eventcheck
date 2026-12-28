import { CalendarSearch, CircleCheck, CircleX, ShieldAlert } from 'lucide-react';
import EventCard, { EVENT_GRID } from '../components/events/EventCard';
import TicketStub from '../components/tickets/TicketStub';
import Button from '../components/ui/Button';
import { EmptyState, ErrorState } from '../components/ui/Message';
import { SkeletonList } from '../components/ui/Skeleton';
import { useApi } from '../hooks/useApi';
import { usePageTitle } from '../hooks/usePageTitle';
import { ORGANIZER } from '../lib/labels';
import { useAuth } from '../stores/auth';

const SAMPLE_TICKET = {
  status: 'VALIDE',
  category: 'ETUDIANT',
  holder_name: 'Yasmine Belkacem',
  qr_token: 'Billet d’exemple EventCheck : ce code ne donne accès à aucun événement.',
  event: {
    id: 4,
    title: 'Hackathon Smart Campus',
    event_type: 'HACKATHON',
    start_at: '2026-05-16T08:00:00Z',
    end_at: '2026-05-16T17:00:00Z',
    venue: 'Bibliothèque universitaire',
    city: 'Bab Ezzouar',
  },
};

const DOOR_SCREENS = [
  {
    icon: CircleCheck,
    className: 'bg-ok text-white',
    title: 'Entrée autorisée',
    text: 'Premier passage. Le billet est marqué comme utilisé à cet instant précis.',
  },
  {
    icon: CircleX,
    className: 'bg-stop text-white',
    title: 'Déjà scanné à 09:12',
    text: 'Une capture d’écran partagée avec un ami ne permet pas d’entrer deux fois.',
  },
  {
    icon: ShieldAlert,
    className: 'bg-ink text-white',
    title: 'Billet invalide ou falsifié',
    text: 'Un QR code fabriqué ou modifié n’a pas la bonne signature : il est refusé.',
  },
];

export default function HomePage() {
  usePageTitle();
  const user = useAuth((state) => state.user);
  const { data, error, loading, reload } = useApi('/events?page_size=3');
  const isOrganizer = user?.role === ORGANIZER;

  return (
    <>
      <section className="overflow-hidden bg-brand text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 lg:grid-cols-[1.2fr_1fr] lg:py-20">
          <div>
            <h1 className="text-5xl leading-[1.02] font-extrabold sm:text-6xl lg:text-7xl">
              Un billet, une place, une entrée.
            </h1>
            <p className="mt-6 max-w-lg text-lg sm:text-xl">
              EventCheck gère les inscriptions aux conférences et hackathons de votre club, puis
              contrôle les billets à la porte avec un simple téléphone.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button to="/evenements" variant="sun">
                Voir les événements
              </Button>
              <Button
                to={isOrganizer ? '/organisateur/evenements/nouveau' : '/inscription'}
                className="border border-white/60"
              >
                {isOrganizer ? 'Créer un événement' : 'Créer un compte'}
              </Button>
            </div>
          </div>
          <div
            className="flex justify-center lg:rotate-3"
            aria-label="Exemple de billet"
            role="img"
          >
            <TicketStub ticket={SAMPLE_TICKET} around="var(--color-brand)" />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-3xl">Prochains événements</h2>
          <Button to="/evenements" variant="outline">
            Tout afficher
          </Button>
        </div>
        {loading && !data && <SkeletonList itemClassName="h-80" className={EVENT_GRID} />}
        {error && <ErrorState error={error} onRetry={reload} />}
        {data?.items.length === 0 && (
          <EmptyState icon={CalendarSearch} title="Aucun événement annoncé">
            Les prochains événements des clubs apparaîtront ici.
          </EmptyState>
        )}
        {data?.items.length > 0 && (
          <div className={EVENT_GRID}>
            {data.items.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </section>

      <section className="border-t border-line bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <h2 className="max-w-2xl text-3xl">Ce que voit l’équipe à l’entrée</h2>
          <p className="mt-3 max-w-2xl text-lg text-muted">
            Chaque scan donne une réponse en plein écran. Pas besoin de lire une liste de noms.
          </p>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {DOOR_SCREENS.map(({ icon: Icon, className, title, text }) => (
              <div key={title}>
                <div
                  className={`flex h-52 flex-col items-center justify-center gap-3 rounded-3xl p-4 text-center ${className}`}
                >
                  <Icon aria-hidden className="size-16" strokeWidth={1.5} />
                  <h3 className="text-2xl">{title}</h3>
                </div>
                <p className="mt-4">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
