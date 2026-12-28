import { useState } from 'react';
import { PageContainer } from '../components/layout/Layout';
import Button from '../components/ui/Button';
import Field from '../components/ui/Field';
import Message from '../components/ui/Message';
import { usePageTitle } from '../hooks/usePageTitle';
import { api } from '../lib/api';
import { ORGANIZER } from '../lib/labels';
import { checkName, checkStudentCard, compact } from '../lib/validation';
import { useAuth } from '../stores/auth';
import { toast } from '../stores/toasts';

export default function ProfilePage() {
  usePageTitle('Mon profil');
  const { user, setUser } = useAuth();
  const isOrganizer = user.role === ORGANIZER;
  const [name, setName] = useState(user.full_name);
  const [card, setCard] = useState(user.student_card_number ?? '');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError(null);
    const found = compact({ name: checkName(name), card: checkStudentCard(card) });
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setIsSaving(true);
    try {
      const updated = await api.patch('/auth/me', {
        full_name: name.trim(),
        ...(!isOrganizer && { student_card_number: card.trim() || null }),
      });
      setUser(updated);
      toast.success('Profil enregistré.');
    } catch (error) {
      setFormError(error.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <PageContainer narrow>
      <h1 className="text-4xl">Mon profil</h1>
      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-8 space-y-5 rounded-2xl border border-line bg-white p-5 sm:p-6"
      >
        <Field label="Adresse e-mail" value={user.email} disabled readOnly />
        <Field
          label={isOrganizer ? 'Nom du club ou de l’association' : 'Nom complet'}
          value={name}
          maxLength={120}
          error={errors.name}
          onChange={(event) => setName(event.target.value)}
        />
        {!isOrganizer && (
          <Field
            label="Numéro de carte étudiant"
            value={card}
            maxLength={30}
            error={errors.card}
            hint="Nécessaire pour les billets Étudiant. L’organisateur le vérifie à l’entrée."
            onChange={(event) => setCard(event.target.value)}
          />
        )}
        {formError && <Message>{formError}</Message>}
        <Button type="submit" loading={isSaving}>
          Enregistrer
        </Button>
      </form>
    </PageContainer>
  );
}
