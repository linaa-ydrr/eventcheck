import { LocateFixed } from 'lucide-react';
import { useState } from 'react';
import { CITIES } from '../../lib/cities';
import { fromInputValue, toInputValue } from '../../lib/format';
import { EVENT_TYPES } from '../../lib/labels';
import { validateEvent } from '../../lib/validation';
import Button from '../ui/Button';
import Field from '../ui/Field';
import Message from '../ui/Message';
import CategoryFields from './CategoryFields';

function toFormValues(event) {
  const byName = Object.fromEntries((event?.categories ?? []).map((item) => [item.name, item]));
  const category = (name, enabledByDefault) => ({
    enabled: event ? Boolean(byName[name]) : enabledByDefault,
    quota: String(byName[name]?.quota ?? 50),
    booked: byName[name]?.booked_count ?? 0,
  });
  return {
    title: event?.title ?? '',
    description: event?.description ?? '',
    event_type: event?.event_type ?? 'CONFERENCE',
    start_at: event ? toInputValue(event.start_at) : '',
    end_at: event ? toInputValue(event.end_at) : '',
    venue: event?.venue ?? '',
    city: event?.city ?? '',
    is_outdoor: event?.is_outdoor ?? false,
    latitude: String(event?.latitude ?? ''),
    longitude: String(event?.longitude ?? ''),
    staff_code: event?.staff_code ?? '',
    categories: {
      STANDARD: category('STANDARD', true),
      ETUDIANT: category('ETUDIANT', true),
      STAFF: category('STAFF', false),
    },
  };
}

function toRequestBody(form) {
  return {
    title: form.title.trim(),
    description: form.description.trim(),
    event_type: form.event_type,
    start_at: fromInputValue(form.start_at),
    end_at: fromInputValue(form.end_at),
    venue: form.venue.trim(),
    city: form.city.trim(),
    is_outdoor: form.is_outdoor,
    latitude: form.latitude === '' ? null : Number(form.latitude),
    longitude: form.longitude === '' ? null : Number(form.longitude),
    staff_code: form.categories.STAFF.enabled ? form.staff_code.trim() : null,
    categories: Object.entries(form.categories)
      .filter(([, category]) => category.enabled)
      .map(([name, category]) => ({ name, quota: Number(category.quota) })),
  };
}

function Section({ title, children }) {
  return (
    <fieldset className="space-y-5 rounded-2xl border border-line bg-white p-5 sm:p-6">
      <legend className="float-left mb-5 w-full font-display text-xl font-bold">{title}</legend>
      <div className="clear-both space-y-5">{children}</div>
    </fieldset>
  );
}

export default function EventForm({ event, submitLabel, cancelTo, onSubmit }) {
  const [form, setForm] = useState(() => toFormValues(event));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const update = (changes) => setForm((current) => ({ ...current, ...changes }));
  const bind = (name) => ({
    value: form[name],
    error: errors[name],
    onChange: (change) => update({ [name]: change.target.value }),
  });

  const handlePreset = (change) => {
    const city = CITIES.find((item) => item.name === change.target.value);
    if (!city) return;
    update({
      city: city.name,
      latitude: String(city.latitude),
      longitude: String(city.longitude),
    });
  };

  const handleLocate = () => {
    setFormError(null);
    if (!navigator.geolocation) {
      setFormError('Votre navigateur ne donne pas la position. Choisissez une ville.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        update({ latitude: coords.latitude.toFixed(4), longitude: coords.longitude.toFixed(4) }),
      () => setFormError('Position refusée ou introuvable. Choisissez une ville dans la liste.'),
      { timeout: 10000 },
    );
  };

  const handleSubmit = async (submitEvent) => {
    submitEvent.preventDefault();
    setFormError(null);
    const found = validateEvent(form, !event);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setFormError('Corrigez les champs signalés en rouge avant de continuer.');
      return;
    }
    setIsSaving(true);
    try {
      await onSubmit(toRequestBody(form));
    } catch (error) {
      setErrors(error.details?.fields ?? {});
      setFormError(error.message);
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <Section title="Présentation">
        <Field label="Titre" maxLength={140} {...bind('title')} />
        <Field label="Type" as="select" {...bind('event_type')}>
          {Object.entries(EVENT_TYPES).map(([value, { label }]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Field>
        <Field
          label="Description"
          as="textarea"
          rows={5}
          maxLength={4000}
          hint="Programme, intervenants, matériel à apporter."
          {...bind('description')}
        />
      </Section>

      <Section title="Date et heure">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            label="Début"
            type="datetime-local"
            hint="Heure d’Alger. Les réservations ferment à ce moment."
            {...bind('start_at')}
          />
          <Field label="Fin" type="datetime-local" {...bind('end_at')} />
        </div>
      </Section>

      <Section title="Lieu">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Nom du lieu" maxLength={160} {...bind('venue')} />
          <Field label="Ville" maxLength={80} {...bind('city')} />
        </div>
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            checked={form.is_outdoor}
            onChange={(change) => update({ is_outdoor: change.target.checked })}
            className="mt-0.5 size-5 shrink-0 accent-brand"
          />
          <span>
            <span className="font-semibold">L’événement a lieu en extérieur</span>
            <span className="block text-sm text-muted">
              La météo s’affichera automatiquement pendant les 7 jours qui précèdent.
            </span>
          </span>
        </label>
        {form.is_outdoor && (
          <div className="space-y-5 rounded-lg bg-paper p-4">
            <div className="flex flex-wrap items-end gap-3">
              <Field
                label="Remplir avec une ville"
                as="select"
                value=""
                onChange={handlePreset}
                className="grow"
              >
                <option value="">Choisir…</option>
                {CITIES.map((city) => (
                  <option key={city.name}>{city.name}</option>
                ))}
              </Field>
              <Button variant="outline" icon={LocateFixed} onClick={handleLocate}>
                Utiliser ma position
              </Button>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Latitude" type="number" step="any" {...bind('latitude')} />
              <Field label="Longitude" type="number" step="any" {...bind('longitude')} />
            </div>
          </div>
        )}
      </Section>

      <Section title="Billets">
        <CategoryFields
          categories={form.categories}
          errors={errors}
          onChange={(categories) => update({ categories })}
        />
        {form.categories.STAFF.enabled && (
          <Field
            label="Code staff"
            maxLength={40}
            autoComplete="off"
            hint="À transmettre à votre équipe. Il est demandé pour réserver un billet Staff."
            {...bind('staff_code')}
          />
        )}
      </Section>

      {formError && <Message>{formError}</Message>}
      <div className="flex flex-wrap justify-end gap-3">
        <Button to={cancelTo} variant="outline">
          Annuler
        </Button>
        <Button type="submit" loading={isSaving}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
