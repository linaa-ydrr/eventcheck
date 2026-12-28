/** Mêmes règles que les schémas Pydantic du backend, pour un retour immédiat. */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const STUDENT_CARD = /^[A-Za-z0-9/-]{6,30}$/;

export const checkEmail = (value) =>
  EMAIL.test(value.trim()) ? null : 'Entrez une adresse e-mail valide, par exemple nom@univ.dz.';

export const checkName = (value) =>
  value.trim().length >= 2 ? null : 'Entrez au moins 2 caractères.';

export function checkPassword(value) {
  if (value.length < 8) return 'Choisissez au moins 8 caractères.';
  if (!/\p{L}/u.test(value) || !/\d/.test(value))
    return 'Ajoutez au moins une lettre et un chiffre.';
  return null;
}

export const checkStudentCard = (value) =>
  !value.trim() || STUDENT_CARD.test(value.trim())
    ? null
    : 'Entre 6 et 30 caractères : lettres, chiffres, tiret ou barre oblique.';

/** Retire les champs sans erreur : un objet vide signifie que tout est valide. */
export const compact = (errors) =>
  Object.fromEntries(Object.entries(errors).filter(([, message]) => message));

const inRange = (value, limit) => value !== '' && Math.abs(Number(value)) <= limit;

export function validateEvent(form, isNew) {
  const errors = {
    title: form.title.trim().length < 4 && 'Entrez un titre de 4 caractères ou plus.',
    description:
      form.description.trim().length < 10 && 'Décrivez l’événement en 10 caractères ou plus.',
    venue: form.venue.trim().length < 2 && 'Indiquez le lieu.',
    city: form.city.trim().length < 2 && 'Indiquez la ville.',
    start_at: !form.start_at && 'Choisissez la date et l’heure de début.',
    end_at: !form.end_at && 'Choisissez la date et l’heure de fin.',
  };
  if (form.start_at && isNew && new Date(`${form.start_at}:00+01:00`) <= new Date()) {
    errors.start_at = 'La date de début doit être dans le futur.';
  }
  if (form.start_at && form.end_at && form.end_at <= form.start_at) {
    errors.end_at = 'La fin doit être après le début.';
  }
  const hasPosition = form.latitude !== '' || form.longitude !== '';
  if (form.is_outdoor || hasPosition) {
    if (!inRange(form.latitude, 90)) errors.latitude = 'Latitude entre -90 et 90.';
    if (!inRange(form.longitude, 180)) errors.longitude = 'Longitude entre -180 et 180.';
  }
  const enabled = Object.entries(form.categories).filter(([, category]) => category.enabled);
  if (enabled.length === 0) errors.categories = 'Activez au moins une catégorie de billets.';
  for (const [name, category] of enabled) {
    const quota = Number(category.quota);
    if (!Number.isInteger(quota) || quota < 1 || quota > 10000) {
      errors[`quota_${name}`] = 'Entre 1 et 10 000 places.';
    } else if (quota < category.booked) {
      errors[`quota_${name}`] = `${category.booked} déjà réservés : gardez au moins ce nombre.`;
    }
  }
  if (form.categories.STAFF.enabled && form.staff_code.trim().length < 6) {
    errors.staff_code = 'Choisissez un code de 6 caractères ou plus.';
  }
  return compact(errors);
}
