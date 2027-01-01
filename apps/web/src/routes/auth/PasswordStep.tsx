import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api, ApiError } from '../../lib/api-client';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { ErrorBanner } from '../../components/ui/ErrorBanner';

const passwordSchema = z.object({
  password: z.string().min(8, '8 caractères minimum'),
});
type PasswordForm = z.infer<typeof passwordSchema>;

interface PasswordStepProps {
  onDone: () => void;
}

export function PasswordStep({ onDone }: PasswordStepProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PasswordForm>({ resolver: zodResolver(passwordSchema) });

  const onSubmit = async ({ password }: PasswordForm) => {
    setServerError(null);
    setSubmitting(true);
    try {
      await api.post('/users/me/password', { newPassword: password });
    } catch (err) {
      // 409 : ce numéro avait déjà un compte avec mot de passe, on continue.
      if (!(err instanceof ApiError && err.status === 409)) {
        setServerError(err instanceof Error ? err.message : 'Impossible de définir le mot de passe');
        return;
      }
    } finally {
      setSubmitting(false);
    }
    onDone();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      {serverError && <ErrorBanner message={serverError} />}
      <p style={{ color: 'var(--color-muted)', fontSize: '0.875rem', marginBottom: 'var(--space-4)' }}>
        Dernière étape obligatoire : choisis un mot de passe pour tes prochaines connexions.
      </p>
      <Input label="Mot de passe" type="password" error={errors.password?.message} {...register('password')} />
      <Button type="submit" disabled={submitting}>
        {submitting ? 'Enregistrement…' : 'Continuer'}
      </Button>
    </form>
  );
}
