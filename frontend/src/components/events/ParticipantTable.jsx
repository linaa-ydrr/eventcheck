import { Search, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { formatDateTime } from '../../lib/format';
import { CATEGORIES, TICKET_STATUS } from '../../lib/labels';
import Badge from '../ui/Badge';
import Field from '../ui/Field';
import { EmptyState } from '../ui/Message';

const normalize = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export default function ParticipantTable({ participants }) {
  const [search, setSearch] = useState('');
  const wanted = normalize(search.trim());
  const rows = participants.filter((person) =>
    normalize(`${person.full_name} ${person.email}`).includes(wanted),
  );

  if (participants.length === 0) {
    return (
      <EmptyState icon={UsersRound} title="Aucun participant pour le moment">
        Partagez la page de l’événement : chaque réservation apparaîtra ici.
      </EmptyState>
    );
  }
  return (
    <>
      <Field
        label="Rechercher par nom ou e-mail"
        type="search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        className="mb-4 max-w-md"
      />
      {rows.length === 0 ? (
        <p className="flex items-center gap-2 py-6 text-muted">
          <Search aria-hidden className="size-5" />
          Personne ne correspond à « {search} ».
        </p>
      ) : (
        <ul className="divide-y divide-line rounded-xl border border-line bg-white">
          {rows.map((person) => (
            <li
              key={person.public_id}
              className="grid gap-x-4 gap-y-1 p-4 sm:grid-cols-[1.4fr_1fr_1fr] sm:items-center"
            >
              <div className="min-w-0">
                <p className="font-semibold">{person.full_name}</p>
                <p className="truncate text-sm text-muted">{person.email}</p>
              </div>
              <div>
                <p>{CATEGORIES[person.category].label}</p>
                {person.category === 'ETUDIANT' && (
                  <p className="text-sm text-muted">Carte {person.student_card_number}</p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                {person.used_at && (
                  <span className="text-sm text-muted">{formatDateTime(person.used_at)}</span>
                )}
                <Badge tone={TICKET_STATUS[person.status].tone}>
                  {TICKET_STATUS[person.status].label}
                </Badge>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
