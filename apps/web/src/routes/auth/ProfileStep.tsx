import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { completeProfileSchema, type CompleteProfileInput } from '@mon-app/shared';
import { authClient, useSession } from '../../../lib/auth-client';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { ErrorBanner } from '../../../components/ui/ErrorBanner';

interface ProfileStepProps {
  onDone: () => void;
}

// Facultatif de bout en bout : le compte est déjà utilisable (username
// auto-généré côté serveur). Les valeurs actuelles sont pré-remplies pour
// que "soumettre sans rien changer" ne casse jamais la validation.
export function ProfileStep({ onDone }: ProfileStepProps) {
  const { data: session } = useSession();
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const user = session?.user as
    | { firstName?: string; lastName?: string; username?: string }
    | undefined;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CompleteProfileInput>({
    resolver: zodResolver(completeProfileSchema),
    values: {
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? '',
      username: user?.username ?? '',
    },
  });

  const onSubmit = async (data: CompleteProfileInput) => {
    setServerError(null);
    setSubmitting(true);
    const { error } = await authClient.updateUser(data);
    setSubmitting(false);
    if (error) {
      setServerError(error.message ?? 'Impossible de mettre à jour le profil');
      return;
    }
    onDone();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      {serverError && <ErrorBanner message={serverError} />}
      <p style={{ color: 'var(--color-muted)', fontSize: '0.875rem', marginBottom: 'var(--space-4)' }}>
        Facultatif — modifiable à tout moment depuis ton profil.
      </p>
      <Input label="Prénom" error={errors.firstName?.message} {...register('firstName')} />
      <Input label="Nom" error={errors.lastName?.message} {...register('lastName')} />
      <Input label="Nom d'utilisateur" error={errors.username?.message} {...register('username')} />
      <Button type="submit" disabled={submitting} style={{ marginBottom: 'var(--space-3)' }}>
        {submitting ? 'Enregistrement…' : 'Enregistrer'}
      </Button>
      <Button type="button" variant="ghost" onClick={onDone}>
        Passer
      </Button>
    </form>
  );
}
