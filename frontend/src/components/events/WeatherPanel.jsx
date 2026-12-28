import { CloudOff, Droplets, Thermometer, Wind } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { describeWeather } from '../../lib/weather';
import Skeleton from '../ui/Skeleton';

/** La météo est un complément : si elle échoue, le reste de la page n'est pas touché. */
export default function WeatherPanel({ event }) {
  const { data, error, loading } = useApi(event.is_outdoor ? `/events/${event.id}/weather` : null);
  if (!event.is_outdoor) return null;
  if (loading) return <Skeleton className="h-28" />;
  if (error || data?.status === 'UNAVAILABLE') {
    return (
      <p className="flex items-center gap-3 rounded-xl border border-line bg-white p-4 text-muted">
        <CloudOff aria-hidden className="size-6 shrink-0" />
        La météo n’est pas disponible pour le moment. La réservation fonctionne normalement.
      </p>
    );
  }
  if (data?.status !== 'AVAILABLE') return null;

  const { forecast } = data;
  const { label, icon: Icon } = describeWeather(forecast.weather_code);
  return (
    <section aria-label="Météo prévue" className="rounded-xl bg-sky p-5">
      <div className="flex items-center gap-4">
        <Icon aria-hidden className="size-12 shrink-0" strokeWidth={1.5} />
        <div>
          <h2 className="text-lg">Météo prévue : {label.toLowerCase()}</h2>
          <p>Activité en extérieur : pensez à vous équiper.</p>
        </div>
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 font-medium">
        <li className="flex items-center gap-2">
          <Thermometer aria-hidden className="size-5" />
          {Math.round(forecast.temperature_min)} à {Math.round(forecast.temperature_max)} °C
        </li>
        {forecast.precipitation_probability !== null && (
          <li className="flex items-center gap-2">
            <Droplets aria-hidden className="size-5" />
            {forecast.precipitation_probability} % de risque de pluie
          </li>
        )}
        {forecast.wind_speed_max !== null && (
          <li className="flex items-center gap-2">
            <Wind aria-hidden className="size-5" />
            Vent jusqu’à {Math.round(forecast.wind_speed_max)} km/h
          </li>
        )}
      </ul>
    </section>
  );
}
