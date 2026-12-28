import { MapPinOff } from 'lucide-react';
import { PageContainer } from '../components/layout/Layout';
import Button from '../components/ui/Button';
import { EmptyState } from '../components/ui/Message';
import { usePageTitle } from '../hooks/usePageTitle';

export default function NotFoundPage() {
  usePageTitle('Page introuvable');
  return (
    <PageContainer narrow>
      <EmptyState
        icon={MapPinOff}
        title="Cette page n’existe pas"
        action={<Button to="/evenements">Voir les événements</Button>}
      >
        L’adresse est incorrecte, ou l’événement a été supprimé.
      </EmptyState>
    </PageContainer>
  );
}
