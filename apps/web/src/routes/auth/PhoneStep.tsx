import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { authClient } from '../../../lib/auth-client';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { ErrorBanner } from '../../../components/ui/ErrorBanner';

const phoneSchema = z.object({
  phoneNumber: z
    .string()
    .min(8, 'Numéro trop court')
    .regex(/^\+?[0-9]+$/, 'Chiffres uniquement (avec + pour l’indicatif)'),
});
type PhoneForm = z.infer<typeof phoneSchema>;

interface PhoneStepProps {
  onSent: (phoneNumber: string) => void;
}

export function PhoneStep({ onSent }: PhoneStepProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<PhoneForm>({ resolver: zodResolver(phoneSchema) });

  const onSubmit = async ({ phoneNumber }: PhoneForm) => {
    setServerError(null);
    setSubmitting(true);
    const { error } = await authClient.phoneNumber.sendOtp({ phoneNumber });
    setSubmitting(false);
    if (error) {
      setServerError(error.message ?? "Impossible d'envoyer le code");
      return;
    }
    onSent(phoneNumber);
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
      <Button type="submit" disabled={submitting}>
        {submitting ? 'Envoi…' : 'Recevoir le code'}
      </Button>
    </form>
  );
}
