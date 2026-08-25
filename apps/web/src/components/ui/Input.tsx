import { forwardRef, type InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(({ label, error, id, ...props }, ref) => {
  const inputId = id ?? props.name;
  return (
    <div style={{ marginBottom: 'var(--space-4)' }}>
      <label
        htmlFor={inputId}
        style={{ display: 'block', marginBottom: 'var(--space-1)', fontSize: '0.875rem', color: 'var(--color-muted)' }}
      >
        {label}
      </label>
      <input
        id={inputId}
        ref={ref}
        {...props}
        style={{
          width: '100%',
          padding: 'var(--space-3)',
          border: `1px solid ${error ? 'var(--color-danger)' : 'var(--color-line)'}`,
          borderRadius: 'var(--radius)',
          fontFamily: 'var(--font-body)',
          fontSize: '1rem',
          background: 'white',
          color: 'var(--color-ink)',
        }}
      />
      {error && <p style={{ color: 'var(--color-danger)', fontSize: '0.8rem', marginTop: 'var(--space-1)' }}>{error}</p>}
    </div>
  );
});
Input.displayName = 'Input';
