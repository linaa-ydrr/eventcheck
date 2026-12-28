import { CalendarX, CircleCheck, CircleX, ShieldAlert, WifiOff } from 'lucide-react';

/** Un écran bien distinct par résultat : couleur, icône et titre changent tous les trois. */
export const OUTCOMES = {
  ACCEPTE: {
    title: 'Entrée autorisée',
    icon: CircleCheck,
    className: 'bg-ok text-white',
    advice: null,
    vibration: 120,
  },
  DEJA_SCANNE: {
    title: null, // le titre est le message du serveur : « Déjà scanné à HH:MM »
    icon: CircleX,
    className: 'bg-stop text-white',
    advice: 'Ce billet a déjà servi. Ne laissez pas entrer sans vérification.',
    vibration: [200, 100, 200],
  },
  BILLET_INVALIDE: {
    title: 'Billet invalide ou falsifié',
    icon: ShieldAlert,
    className: 'bg-ink text-white',
    advice: 'La signature ne correspond à aucun billet EventCheck. Refusez l’entrée.',
    vibration: [200, 100, 200, 100, 200],
  },
  MAUVAIS_EVENEMENT: {
    title: 'Billet d’un autre événement',
    icon: CalendarX,
    className: 'bg-sun text-ink',
    advice: 'Le billet est authentique, mais pas pour cet événement.',
    vibration: [200, 100, 200],
  },
  ERREUR: {
    title: 'Le contrôle n’a pas abouti',
    icon: WifiOff,
    className: 'bg-white text-ink',
    advice: 'Vérifiez le réseau, puis scannez de nouveau.',
    vibration: 60,
  },
};

export function outcomeFromError(error) {
  const kind = error.code in OUTCOMES ? error.code : 'ERREUR';
  return { kind, message: error.message, details: error.details ?? {} };
}
