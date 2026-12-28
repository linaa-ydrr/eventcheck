import { Ticket } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApi } from '../../hooks/useApi';
import { api } from '../../lib/api';
import { plural } from '../../lib/format';
import { CATEGORIES, ORGANIZER, PARTICIPANT } from '../../lib/labels';
import { useAuth } from '../../stores/auth';
import { toast } from '../../stores/toasts';
import Button from '../ui/Button';
import Field from '../ui/Field';
import Message from '../ui/Message';

function CategoryChoice({ category, isSelected, isDisabled, onSelect }) {
  const { label, rule } = CATEGORIES[category.name];
  const isFull = category.remaining === 0;
  return (
    <label
      className={`flex gap-3 rounded-lg border-2 p-3 ${isSelected ? 'border-brand bg-brand-soft' : 'border-line'} ${isFull || isDisabled ? 'opacity-60' : 'cursor-pointer hover:border-brand'}`}
    >
      <input
        type="radio"
        name="category"
        checked={isSelected}
        disabled={isFull || isDisabled}
        onChange={onSelect}
        className="mt-1 size-5 shrink-0 accent-brand"
      />
      <span className="grow">
        <span className="flex flex-wrap justify-between gap-x-3">
          <span className="font-semibold">{label}</span>
          <span className={`text-sm font-medium ${isFull ? 'text-stop' : 'text-ok'}`}>
            {isFull ? 'Complet' : plural(category.remaining, 'place')}
          </span>
        </span>
        <span className="block text-sm text-muted">{rule}</span>
      </span>
    </label>
  );
}

export default function BookingPanel({ event, onStale }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [categoryId, setCategoryId] = useState(null);
  const [staffCode, setStaffCode] = useState('');
  const [error, setError] = useState(null);
  const [isBooking, setIsBooking] = useState(false);
  const [openedAt] = useState(() => Date.now());
  const myTickets = useApi(user?.role === PARTICIPANT ? '/tickets' : null);

  const ownTicket = myTickets.data?.find((ticket) => ticket.event.id === event.id);
  const isClosed = new Date(event.start_at).getTime() <= openedAt;
  const isSoldOut = event.categories.every((category) => category.remaining === 0);
  const selected = event.categories.find((category) => category.id === categoryId);
  const needsStudentCard = selected?.name === 'ETUDIANT' && user && !user.student_card_number;

  const handleSubmit = async (submitEvent) => {
    submitEvent.preventDefault();
    setError(null);
    if (!selected) {
      setError({ message: 'Choisissez une catégorie de billet.' });
      return;
    }
    setIsBooking(true);
    try {
      const ticket = await api.post(`/events/${event.id}/tickets`, {
        category_id: selected.id,
        staff_code: selected.name === 'STAFF' ? staffCode : null,
      });
      toast.success('Billet réservé.');
      navigate(`/mes-billets/${ticket.public_id}`);
    } catch (requestError) {
      setError(requestError);
      setIsBooking(false);
      if (requestError.status === 409) {
        setCategoryId(null);
        myTickets.reload();
        onStale();
      }
    }
  };

  let content;
  if (ownTicket) {
    content = (
      <>
        <Message tone="ok">Vous avez déjà votre billet pour cet événement.</Message>
        <Button to={`/mes-billets/${ownTicket.public_id}`} icon={Ticket} className="w-full">
          Afficher mon billet
        </Button>
      </>
    );
  } else if (isClosed) {
    content = (
      <Message tone="info">Les réservations sont fermées : l’événement a déjà commencé.</Message>
    );
  } else {
    content = (
      <form onSubmit={handleSubmit} className="space-y-4">
        <fieldset className="space-y-3">
          <legend className="sr-only">Catégorie de billet</legend>
          {event.categories.map((category) => (
            <CategoryChoice
              key={category.id}
              category={category}
              isSelected={category.id === categoryId}
              isDisabled={user?.role === ORGANIZER}
              onSelect={() => {
                setCategoryId(category.id);
                setError(null);
              }}
            />
          ))}
        </fieldset>
        {selected?.name === 'STAFF' && user && (
          <Field
            label="Code staff"
            value={staffCode}
            maxLength={40}
            autoComplete="off"
            required
            onChange={(change) => setStaffCode(change.target.value)}
          />
        )}
        {needsStudentCard && (
          <Message tone="info">
            Il manque votre numéro de carte étudiant.{' '}
            <Link to="/profil" className="font-semibold underline">
              L’ajouter à mon profil
            </Link>
          </Message>
        )}
        {error && <Message>{error.message}</Message>}
        {!user && (
          <Button
            to="/connexion"
            state={{ from: `/evenements/${event.id}` }}
            className="w-full"
            icon={Ticket}
          >
            Se connecter pour réserver
          </Button>
        )}
        {user?.role === PARTICIPANT && (
          <Button
            type="submit"
            icon={Ticket}
            loading={isBooking}
            disabled={isSoldOut || needsStudentCard}
            className="w-full"
          >
            {isSoldOut ? 'Complet' : 'Réserver mon billet'}
          </Button>
        )}
        {user?.role === ORGANIZER && (
          <Message tone="info">
            Votre compte est organisateur. Utilisez un compte participant pour réserver.
          </Message>
        )}
      </form>
    );
  }

  return (
    <section className="space-y-4 rounded-2xl border border-line bg-white p-5">
      <div>
        <h2 className="text-xl">Réserver un billet</h2>
        <p className="text-muted">Gratuit, un seul billet par personne.</p>
      </div>
      {content}
    </section>
  );
}
