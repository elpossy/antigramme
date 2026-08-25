import { useState, type CSSProperties } from 'react';
import { SignupWizard } from './SignupWizard';
import { LoginForm } from './LoginForm';

export function AuthPage() {
  const [mode, setMode] = useState<'signup' | 'login'>('signup');

  return (
    <div style={{ maxWidth: 400, margin: '4rem auto', padding: 'var(--space-4)' }}>
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', marginBottom: 'var(--space-6)' }}>
        Antigramme
      </h1>

      <div style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-6)' }}>
        <button onClick={() => setMode('signup')} style={tabStyle(mode === 'signup')}>
          Créer un compte
        </button>
        <button onClick={() => setMode('login')} style={tabStyle(mode === 'login')}>
          Se connecter
        </button>
      </div>

      {mode === 'signup' ? <SignupWizard /> : <LoginForm />}
    </div>
  );
}

function tabStyle(active: boolean): CSSProperties {
  return {
    flex: 1,
    padding: 'var(--space-3)',
    border: 'none',
    borderBottom: active ? '2px solid var(--color-pine)' : '2px solid var(--color-line)',
    background: 'transparent',
    color: active ? 'var(--color-ink)' : 'var(--color-muted)',
    fontWeight: active ? 600 : 400,
    cursor: 'pointer',
  };
}
