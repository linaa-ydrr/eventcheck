import { FlaskConical, Mic, Mountain, Wrench } from 'lucide-react';

export const ORGANIZER = 'ORGANISATEUR';
export const PARTICIPANT = 'PARTICIPANT';

export const EVENT_TYPES = {
  CONFERENCE: { label: 'Conférence', icon: Mic },
  HACKATHON: { label: 'Hackathon', icon: FlaskConical },
  ATELIER: { label: 'Atelier', icon: Wrench },
  SORTIE: { label: 'Sortie', icon: Mountain },
};

export const CATEGORIES = {
  STANDARD: { label: 'Standard', rule: 'Ouvert à tous les participants.' },
  ETUDIANT: { label: 'Étudiant', rule: 'Numéro de carte étudiant demandé dans le profil.' },
  STAFF: { label: 'Staff', rule: "Code d'équipe fourni par l'organisateur." },
};

export const TICKET_STATUS = {
  VALIDE: { label: 'VALIDE', tone: 'ok' },
  UTILISE: { label: 'UTILISE', tone: 'neutral' },
};
