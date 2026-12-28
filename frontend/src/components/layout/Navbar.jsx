import { LogOut, Menu, UserRound, X } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ORGANIZER, PARTICIPANT } from '../../lib/labels';
import { useAuth } from '../../stores/auth';
import { toast } from '../../stores/toasts';
import Button from '../ui/Button';
import Logo from './Logo';

const LINKS = {
  [ORGANIZER]: [
    { to: '/organisateur', label: 'Mes événements', end: true },
    { to: '/organisateur/scanner', label: 'Scanner' },
  ],
  [PARTICIPANT]: [{ to: '/mes-billets', label: 'Mes billets' }],
};

const linkClass = ({ isActive }) =>
  `flex min-h-11 items-center rounded-lg px-3 font-medium ${isActive ? 'bg-brand-soft text-brand-dark' : 'hover:bg-ink/5'}`;

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const { user, status, logout } = useAuth();
  const navigate = useNavigate();
  const close = () => setIsOpen(false);
  const links = [{ to: '/evenements', label: 'Événements' }, ...(LINKS[user?.role] ?? [])];

  const handleLogout = () => {
    close();
    navigate('/');
    logout();
    toast.success('Vous êtes déconnecté.');
  };

  return (
    <header className="border-b border-line bg-white">
      <nav
        aria-label="Navigation principale"
        className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 px-4 py-2.5"
      >
        <Link to="/" onClick={close} className="rounded-lg">
          <Logo />
        </Link>
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          aria-expanded={isOpen}
          aria-controls="menu"
          aria-label={isOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
          className="flex size-11 items-center justify-center rounded-lg hover:bg-ink/5 md:hidden"
        >
          {isOpen ? <X /> : <Menu />}
        </button>
        <div
          id="menu"
          className={`${isOpen ? 'flex' : 'hidden'} w-full flex-col gap-1 py-3 md:flex md:w-auto md:grow md:flex-row md:items-center md:py-0`}
        >
          {links.map(({ label, ...link }) => (
            <NavLink key={link.to} {...link} onClick={close} className={linkClass}>
              {label}
            </NavLink>
          ))}
          <div className="mt-2 flex flex-col gap-2 border-t border-line pt-3 md:mt-0 md:ml-auto md:flex-row md:border-0 md:pt-0">
            {user && (
              <>
                <NavLink to="/profil" onClick={close} className={linkClass}>
                  <UserRound aria-hidden className="mr-2 size-5" />
                  {user.full_name}
                </NavLink>
                <Button variant="ghost" icon={LogOut} onClick={handleLogout}>
                  Se déconnecter
                </Button>
              </>
            )}
            {!user && status !== 'loading' && (
              <>
                <Button to="/connexion" variant="outline" onClick={close}>
                  Se connecter
                </Button>
                <Button to="/inscription" onClick={close}>
                  Créer un compte
                </Button>
              </>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
}
