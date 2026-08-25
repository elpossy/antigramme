import { useState } from 'react';
import { useNavigate } from 'react-router';
import { PhoneStep } from './PhoneStep';
import { OtpStep } from './OtpStep';
import { PasswordStep } from './PasswordStep';
import { ProfileStep } from './ProfileStep';

type Step = 'phone' | 'otp' | 'password' | 'profile';

export function SignupWizard() {
  const [step, setStep] = useState<Step>('phone');
  const [phoneNumber, setPhoneNumber] = useState('');
  const navigate = useNavigate();

  if (step === 'phone') {
    return (
      <PhoneStep
        onSent={(phone) => {
          setPhoneNumber(phone);
          setStep('otp');
        }}
      />
    );
  }

  if (step === 'otp') {
    return <OtpStep phoneNumber={phoneNumber} onVerified={() => setStep('password')} />;
  }

  if (step === 'password') {
    return <PasswordStep onDone={() => setStep('profile')} />;
  }

  return <ProfileStep onDone={() => navigate('/', { replace: true })} />;
}
