import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ORGANIZER } from '../../lib/labels';
import { useAuth } from '../../stores/auth';
import { ErrorState } from '../ui/Message';
import { PageLoader } from '../ui/Spinner';
import { PageContainer } from './Layout';

/** Confort de navigation seulement : la vraie autorisation est vérifiée par l'API. */
export default function ProtectedRoute({ role }) {
  const { user, status, restoreSession } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <PageLoader label="Vérification de votre session…" />;
  if (status === 'error') {
    return (
      <PageContainer narrow>
        <ErrorState
          error={{ message: 'Impossible de vérifier votre session : le serveur ne répond pas.' }}
          onRetry={restoreSession}
        />
      </PageContainer>
    );
  }
  if (!user) {
    return (
      <Navigate to="/connexion" replace state={{ from: location.pathname + location.search }} />
    );
  }
  if (role && user.role !== role) {
    return <Navigate to={user.role === ORGANIZER ? '/organisateur' : '/mes-billets'} replace />;
  }
  return <Outlet />;
}
