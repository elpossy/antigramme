import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { completeProfileSchema, type CompleteProfileInput } from '@mon-app/shared';
import { useSession } from '../../lib/auth-client';
import { api } from '../../lib/api-client';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { ErrorBanner } from '../../components/ui/ErrorBanner';

interface ProfileStepProps {
  onDone: () => void;
}

// Facultatif de bout en bout : le compte est déjà utilisable (username
// auto-généré côté serveur). Les valeurs actuelles sont pré-remplies pour
// que "soumettre sans rien changer" ne casse jamais la validation.
export function ProfileStep({ onDone }: ProfileStepProps) {
  const { data: session, refetch } = useSession();
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const user = session?.user;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CompleteProfileInput>({
    resolver: zodResolver(completeProfileSchema),
    // Un rechargement de la session ne doit pas effacer ce qui est en cours de saisie.
    resetOptions: { keepDirtyValues: true },
    values: {
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? '',
      username: user?.username ?? '',
    },
  });

  const onSubmit = async (data: CompleteProfileInput) => {
    setServerError(null);
    setSubmitting(true);
    try {
      await api.patch('/users/me/profile', data);
      await refetch();
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Impossible de mettre à jour le profil');
      return;
    } finally {
      setSubmitting(false);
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
