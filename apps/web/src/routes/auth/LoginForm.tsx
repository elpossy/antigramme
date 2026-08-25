import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router';
import { authClient } from '../../../lib/auth-client';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { ErrorBanner } from '../../../components/ui/ErrorBanner';

const loginSchema = z.object({
  phoneNumber: z.string().min(8, 'Numéro trop court'),
  password: z.string().min(1, 'Mot de passe requis'),
});
type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginForm() {
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async ({ phoneNumber, password }: LoginFormValues) => {
    setServerError(null);
    setSubmitting(true);
    const { error } = await authClient.signIn.phoneNumber({ phoneNumber, password });
    setSubmitting(false);
    if (error) {
      setServerError(error.message ?? 'Numéro ou mot de passe incorrect');
      return;
    }
    navigate('/', { replace: true });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      {serverError && <ErrorBanner message={serverError} />}
      <Input
        label="Numéro de téléphone"
        type="tel"
        placeholder="+237600000000"
        error={errors.phoneNumber?.message}
        {...register('phoneNumber')}
      />
      <Input label="Mot de passe" type="password" error={errors.password?.message} {...register('password')} />
      <Button type="submit" disabled={submitting}>
        {submitting ? 'Connexion…' : 'Se connecter'}
      </Button>
    </form>
  );
}
