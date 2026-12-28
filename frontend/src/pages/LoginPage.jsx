import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import AuthLayout from '../components/layout/AuthLayout';
import Button from '../components/ui/Button';
import Field from '../components/ui/Field';
import Message from '../components/ui/Message';
import { usePageTitle } from '../hooks/usePageTitle';
import { ORGANIZER } from '../lib/labels';
import { checkEmail, compact } from '../lib/validation';
import { useAuth } from '../stores/auth';

export default function LoginPage() {
  usePageTitle('Connexion');
  const { user, login } = useAuth();
  const { state } = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [isSending, setIsSending] = useState(false);

  if (user) {
    const home = user.role === ORGANIZER ? '/organisateur' : '/evenements';
    return <Navigate to={state?.from ?? home} replace />;
  }

  const bind = (name) => ({
    value: form[name],
    error: errors[name],
    onChange: (event) => setForm({ ...form, [name]: event.target.value }),
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError(null);
    const found = compact({
      email: checkEmail(form.email),
      password: !form.password && 'Entrez votre mot de passe.',
    });
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setIsSending(true);
    try {
      await login({ email: form.email.trim(), password: form.password });
    } catch (error) {
      setFormError(error.message);
      setIsSending(false);
    }
  };

  return (
    <AuthLayout title="Se connecter" subtitle="Retrouvez vos billets ou gérez vos événements.">
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <Field label="Adresse e-mail" type="email" autoComplete="email" {...bind('email')} />
        <Field
          label="Mot de passe"
          type="password"
          autoComplete="current-password"
          {...bind('password')}
        />
        {formError && <Message>{formError}</Message>}
        <Button type="submit" loading={isSending} className="w-full">
          Se connecter
        </Button>
      </form>
      <p className="mt-6">
        Pas encore de compte ?{' '}
        <Link to="/inscription" state={state} className="font-semibold text-brand underline">
          Créer un compte
        </Link>
      </p>
    </AuthLayout>
  );
}
