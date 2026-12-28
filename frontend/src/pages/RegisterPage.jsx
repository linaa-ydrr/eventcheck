import { Megaphone, Ticket } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import AuthLayout from '../components/layout/AuthLayout';
import Button from '../components/ui/Button';
import Field from '../components/ui/Field';
import Message from '../components/ui/Message';
import { usePageTitle } from '../hooks/usePageTitle';
import { ORGANIZER, PARTICIPANT } from '../lib/labels';
import { checkEmail, checkName, checkPassword, checkStudentCard, compact } from '../lib/validation';
import { useAuth } from '../stores/auth';
import { toast } from '../stores/toasts';

const ROLES = [
  { value: PARTICIPANT, icon: Ticket, label: 'Participant', text: 'Je réserve des billets.' },
  { value: ORGANIZER, icon: Megaphone, label: 'Organisateur', text: 'Je crée des événements.' },
];

export default function RegisterPage() {
  usePageTitle('Créer un compte');
  const { user, register } = useAuth();
  const { state } = useLocation();
  const [form, setForm] = useState({
    role: PARTICIPANT,
    full_name: '',
    email: '',
    password: '',
    student_card_number: '',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [isSending, setIsSending] = useState(false);

  if (user) {
    const home = user.role === ORGANIZER ? '/organisateur' : '/evenements';
    return <Navigate to={state?.from ?? home} replace />;
  }

  const isParticipant = form.role === PARTICIPANT;
  const bind = (name) => ({
    value: form[name],
    error: errors[name],
    onChange: (event) => setForm({ ...form, [name]: event.target.value }),
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError(null);
    const found = compact({
      full_name: checkName(form.full_name),
      email: checkEmail(form.email),
      password: checkPassword(form.password),
      student_card_number: isParticipant && checkStudentCard(form.student_card_number),
    });
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setIsSending(true);
    try {
      const card = isParticipant ? form.student_card_number.trim() : '';
      await register({
        role: form.role,
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        password: form.password,
        student_card_number: card || null,
      });
      toast.success('Compte créé.');
    } catch (error) {
      setFormError(error.message);
      setIsSending(false);
    }
  };

  return (
    <AuthLayout title="Créer un compte" subtitle="Gratuit, et prêt en une minute.">
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <fieldset>
          <legend className="mb-1.5 font-medium">Je suis</legend>
          <div className="grid grid-cols-2 gap-3">
            {ROLES.map(({ value, icon: Icon, label, text }) => (
              <label
                key={value}
                className={`cursor-pointer rounded-lg border-2 p-3 has-focus-visible:outline-3 has-focus-visible:outline-sun ${form.role === value ? 'border-brand bg-brand-soft' : 'border-line bg-white hover:border-brand'}`}
              >
                <input
                  type="radio"
                  name="role"
                  className="sr-only"
                  checked={form.role === value}
                  onChange={() => setForm({ ...form, role: value })}
                />
                <Icon aria-hidden className="size-6 text-brand" />
                <span className="mt-2 block font-semibold">{label}</span>
                <span className="block text-sm text-muted">{text}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <Field
          label={isParticipant ? 'Nom complet' : 'Nom du club ou de l’association'}
          autoComplete={isParticipant ? 'name' : 'organization'}
          maxLength={120}
          {...bind('full_name')}
        />
        <Field label="Adresse e-mail" type="email" autoComplete="email" {...bind('email')} />
        <Field
          label="Mot de passe"
          type="password"
          autoComplete="new-password"
          maxLength={128}
          hint="8 caractères ou plus, avec une lettre et un chiffre."
          {...bind('password')}
        />
        {isParticipant && (
          <Field
            label="Numéro de carte étudiant (facultatif)"
            autoComplete="off"
            maxLength={30}
            hint="Nécessaire pour réserver un billet Étudiant."
            {...bind('student_card_number')}
          />
        )}
        {formError && <Message>{formError}</Message>}
        <Button type="submit" loading={isSending} className="w-full">
          Créer mon compte
        </Button>
      </form>
      <p className="mt-6">
        Déjà inscrit ?{' '}
        <Link to="/connexion" state={state} className="font-semibold text-brand underline">
          Se connecter
        </Link>
      </p>
    </AuthLayout>
  );
}
