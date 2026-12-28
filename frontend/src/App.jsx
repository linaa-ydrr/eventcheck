import { lazy, useEffect } from 'react';
import { Route, Routes } from 'react-router-dom';
import Layout from './components/layout/Layout';
import ProtectedRoute from './components/layout/ProtectedRoute';
import { ORGANIZER, PARTICIPANT } from './lib/labels';
import EventDetailPage from './pages/EventDetailPage';
import EventsPage from './pages/EventsPage';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import NotFoundPage from './pages/NotFoundPage';
import RegisterPage from './pages/RegisterPage';
import { useAuth } from './stores/auth';

// Pages chargées à la demande : un visiteur ne télécharge pas le scanner.
const MyTicketsPage = lazy(() => import('./pages/MyTicketsPage'));
const TicketPage = lazy(() => import('./pages/TicketPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const DashboardPage = lazy(() => import('./pages/organizer/DashboardPage'));
const EventFormPage = lazy(() => import('./pages/organizer/EventFormPage'));
const ManageEventPage = lazy(() => import('./pages/organizer/ManageEventPage'));
const ScannerPage = lazy(() => import('./pages/organizer/ScannerPage'));
const ScannerHomePage = lazy(() => import('./pages/organizer/ScannerHomePage'));

export default function App() {
  const restoreSession = useAuth((state) => state.restoreSession);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="evenements" element={<EventsPage />} />
        <Route path="evenements/:eventId" element={<EventDetailPage />} />
        <Route path="connexion" element={<LoginPage />} />
        <Route path="inscription" element={<RegisterPage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="profil" element={<ProfilePage />} />
        </Route>
        <Route element={<ProtectedRoute role={PARTICIPANT} />}>
          <Route path="mes-billets" element={<MyTicketsPage />} />
          <Route path="mes-billets/:publicId" element={<TicketPage />} />
        </Route>
        <Route path="organisateur" element={<ProtectedRoute role={ORGANIZER} />}>
          <Route index element={<DashboardPage />} />
          <Route path="scanner" element={<ScannerHomePage />} />
          <Route path="evenements/nouveau" element={<EventFormPage />} />
          <Route path="evenements/:eventId" element={<ManageEventPage />} />
          <Route path="evenements/:eventId/modifier" element={<EventFormPage />} />
          <Route path="evenements/:eventId/scanner" element={<ScannerPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
