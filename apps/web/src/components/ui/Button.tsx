import type { ButtonHTMLAttributes, CSSProperties } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost';
}

export function Button({ variant = 'primary', style, disabled, ...props }: ButtonProps) {
  const base: CSSProperties = {
    width: '100%',
    padding: 'var(--space-3)',
    borderRadius: 'var(--radius)',
    fontFamily: 'var(--font-body)',
    fontSize: '1rem',
    fontWeight: 600,
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.6 : 1,
    border: variant === 'primary' ? 'none' : '1px solid var(--color-line)',
    background: variant === 'primary' ? 'var(--color-pine)' : 'transparent',
    color: variant === 'primary' ? 'white' : 'var(--color-ink)',
  };

  return <button {...props} disabled={disabled} style={{ ...base, ...style }} />;
}
