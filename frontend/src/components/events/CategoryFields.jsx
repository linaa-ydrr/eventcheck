import { CATEGORIES } from '../../lib/labels';
import Field from '../ui/Field';
import Message from '../ui/Message';

export default function CategoryFields({ categories, errors, onChange }) {
  const update = (name, changes) =>
    onChange({ ...categories, [name]: { ...categories[name], ...changes } });

  return (
    <div className="space-y-3">
      {Object.entries(CATEGORIES).map(([name, { label, rule }]) => {
        const category = categories[name];
        const isLocked = category.booked > 0;
        return (
          <div key={name} className="rounded-lg border border-line p-4">
            <label className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={category.enabled}
                disabled={isLocked}
                onChange={(event) => update(name, { enabled: event.target.checked })}
                className="mt-0.5 size-5 shrink-0 accent-brand"
              />
              <span>
                <span className="font-semibold">Billets {label}</span>
                <span className="block text-sm text-muted">
                  {isLocked ? `${category.booked} déjà réservés : à conserver.` : rule}
                </span>
              </span>
            </label>
            {category.enabled && (
              <Field
                label="Nombre de places"
                type="number"
                inputMode="numeric"
                min={Math.max(1, category.booked)}
                max={10000}
                value={category.quota}
                error={errors[`quota_${name}`]}
                onChange={(event) => update(name, { quota: event.target.value })}
                className="mt-3 max-w-60"
              />
            )}
          </div>
        );
      })}
      {errors.categories && <Message>{errors.categories}</Message>}
    </div>
  );
}
