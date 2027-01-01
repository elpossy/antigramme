import { Link } from 'react-router';
import { useSession, authClient } from '../lib/auth-client';

export function NavBar() {
  const { data: session } = useSession();

  return (
    <nav
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 'var(--space-3) var(--space-4)',
        borderBottom: '1px solid var(--color-line)',
        maxWidth: 600,
        margin: '0 auto',
      }}
    >
      <Link
        to="/"
        style={{ fontFamily: 'var(--font-display)', fontWeight: 600, color: 'var(--color-ink)', textDecoration: 'none' }}
      >
        Antigramme
      </Link>
      <div style={{ display: 'flex', gap: 'var(--space-4)', alignItems: 'center' }}>
        <Link to="/messages" style={{ color: 'var(--color-muted)', fontSize: '0.875rem' }}>
          Messages
        </Link>
        <Link to="/friend-requests" style={{ color: 'var(--color-muted)', fontSize: '0.875rem' }}>
          Demandes
        </Link>
        {session && (
          <Link to={`/profile/${session.user.id}`} style={{ color: 'var(--color-muted)', fontSize: '0.875rem' }}>
            Mon profil
          </Link>
        )}
        <button
          onClick={() => authClient.signOut()}
          style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--color-muted)', fontSize: '0.875rem' }}
        >
          Déconnexion
        </button>
      </div>
    </nav>
  );
}
