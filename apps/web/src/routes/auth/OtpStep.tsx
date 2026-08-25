import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { authClient } from '../../../lib/auth-client';
import { api } from '../../../lib/api-client';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { ErrorBanner } from '../../../components/ui/ErrorBanner';

const otpSchema = z.object({
  code: z.string().length(6, '6 chiffres').regex(/^\d+$/, 'Chiffres uniquement'),
});
type OtpForm = z.infer<typeof otpSchema>;

interface OtpStepProps {
  phoneNumber: string;
  onVerified: () => void;
}

export function OtpStep({ phoneNumber, onVerified }: OtpStepProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [debugCode, setDebugCode] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<OtpForm>({ resolver: zodResolver(otpSchema) });

  // Utile seulement si AUTH_MODE=debug côté apps/api (voir README) — l'endpoint
  // renvoie 404 sinon.
  const revealDebugCode = async () => {
    try {
      const { code } = await api.get<{ code: string }>(`/auth/debug/otp?phone=${encodeURIComponent(phoneNumber)}`);
      setDebugCode(code);
    } catch {
      setDebugCode('indisponible (AUTH_MODE ≠ debug ?)');
    }
  };

  const onSubmit = async ({ code }: OtpForm) => {
    setServerError(null);
    setSubmitting(true);
    const { error } = await authClient.phoneNumber.verify({ phoneNumber, code });
    setSubmitting(false);
    if (error) {
      setServerError(error.message ?? 'Code invalide');
      return;
    }
    onVerified();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      {serverError && <ErrorBanner message={serverError} />}
      <p style={{ color: 'var(--color-muted)', fontSize: '0.875rem', marginBottom: 'var(--space-4)' }}>
        Code envoyé au {phoneNumber}
      </p>
      <Input label="Code à 6 chiffres" inputMode="numeric" maxLength={6} error={errors.code?.message} {...register('code')} />
      <Button type="submit" disabled={submitting} style={{ marginBottom: 'var(--space-3)' }}>
        {submitting ? 'Vérification…' : 'Vérifier'}
      </Button>
      <Button type="button" variant="ghost" onClick={revealDebugCode}>
        Voir le code (dev)
      </Button>
      {debugCode && (
        <p style={{ fontFamily: 'var(--font-mono)', textAlign: 'center', marginTop: 'var(--space-2)' }}>{debugCode}</p>
      )}
    </form>
  );
}
