import { Link } from 'react-router-dom';
import Logo from './Logo';

export default function Footer() {
  return (
    <footer className="mt-auto bg-ink text-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:flex-row sm:justify-between">
        <div className="max-w-sm">
          <Logo inverted />
          <p className="mt-3 text-white/75">
            Billets à QR code signé et contrôle d’entrée pour les clubs et associations étudiantes.
          </p>
        </div>
        <ul className="space-y-2">
          <li>
            <Link className="underline-offset-4 hover:underline" to="/evenements">
              Voir les événements
            </Link>
          </li>
          <li>
            <Link className="underline-offset-4 hover:underline" to="/inscription">
              Créer un compte
            </Link>
          </li>
          <li>
            <a
              className="underline-offset-4 hover:underline"
              href="https://open-meteo.com/"
              target="_blank"
              rel="noreferrer"
            >
              Météo fournie par Open-Meteo
            </a>
          </li>
        </ul>
        <p className="text-white/75">
          Projet de génie logiciel
          <br />
          Année 2025/2026
        </p>
      </div>
    </footer>
  );
}
