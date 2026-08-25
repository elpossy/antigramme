export function ErrorBanner({ message }: { message: string }) {
  return (
    <div
      role="alert"
      style={{
        background: '#FBEAE5',
        color: 'var(--color-danger)',
        padding: 'var(--space-3)',
        borderRadius: 'var(--radius)',
        fontSize: '0.875rem',
        marginBottom: 'var(--space-4)',
      }}
    >
      {message}
    </div>
  );
}
