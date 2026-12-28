import { Cloud, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Sun } from 'lucide-react';

/** Codes météo WMO renvoyés par Open-Meteo. */
export function describeWeather(code) {
  if (code === 0) return { label: 'Ciel dégagé', icon: Sun };
  if (code <= 2) return { label: 'Éclaircies', icon: CloudSun };
  if (code === 3) return { label: 'Ciel couvert', icon: Cloud };
  if (code <= 48) return { label: 'Brouillard', icon: CloudFog };
  if (code <= 67) return { label: 'Pluie', icon: CloudRain };
  if (code <= 77) return { label: 'Neige', icon: CloudSnow };
  if (code <= 82) return { label: 'Averses', icon: CloudRain };
  if (code <= 86) return { label: 'Averses de neige', icon: CloudSnow };
  return { label: 'Orage', icon: CloudLightning };
}
