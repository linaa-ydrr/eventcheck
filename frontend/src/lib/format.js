const TIME_ZONE = 'Africa/Algiers';
// L'Algérie reste à UTC+1 toute l'année.
const ALGIERS_OFFSET = '+01:00';

const formatter = (options) =>
  new Intl.DateTimeFormat('fr-FR', { timeZone: TIME_ZONE, ...options });

const longDate = formatter({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const shortDate = formatter({ weekday: 'short', day: 'numeric', month: 'short' });
const hourMinute = formatter({ hour: '2-digit', minute: '2-digit' });
const isoLike = new Intl.DateTimeFormat('sv-SE', {
  timeZone: TIME_ZONE,
  dateStyle: 'short',
  timeStyle: 'short',
});

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

export const formatLongDate = (iso) => capitalize(longDate.format(new Date(iso)));
export const formatShortDate = (iso) => capitalize(shortDate.format(new Date(iso)));
export const formatTime = (iso) => hourMinute.format(new Date(iso));
export const formatDateTime = (iso) => `${formatShortDate(iso)} à ${formatTime(iso)}`;

export function formatTimeRange(startIso, endIso) {
  const sameDay = formatLongDate(startIso) === formatLongDate(endIso);
  return sameDay
    ? `De ${formatTime(startIso)} à ${formatTime(endIso)}`
    : `De ${formatTime(startIso)} au ${formatDateTime(endIso)}`;
}

/** Date ISO de l'API vers la valeur d'un champ datetime-local, en heure d'Alger. */
export const toInputValue = (iso) => isoLike.format(new Date(iso)).replace(' ', 'T');

/** Valeur d'un champ datetime-local, saisie en heure d'Alger, vers une date avec fuseau. */
export const fromInputValue = (value) => `${value}:00${ALGIERS_OFFSET}`;

export const plural = (count, singular, many = `${singular}s`) =>
  `${count} ${count > 1 ? many : singular}`;
