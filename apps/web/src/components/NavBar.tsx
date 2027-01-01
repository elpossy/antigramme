import { NavLink, Link } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { authClient } from '../lib/auth-client';
import { useConversations } from '../routes/messages/useConversations';

export function NavBar({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const unread = useConversations().data?.reduce((sum, c) => sum + c.unreadCount, 0) ?? 0;

  const signOut = async () => {
    await authClient.signOut();
    queryClient.clear(); // aucune donnée de ce compte ne doit rester en cache
  };

  return (
    <header className="topbar">
      <Link to="/" className="brand">
        Antigramme
      </Link>
      <nav className="nav">
        <NavLink to="/" end>
          Fil
        </NavLink>
        <NavLink to="/messages">
          Messages
          {unread > 0 && (
            <span className="badge" aria-label={`${unread} non lus`}>
              {unread > 99 ? '99+' : unread}
            </span>
          )}
        </NavLink>
        <NavLink to="/friend-requests">Demandes</NavLink>
        <NavLink to={`/profile/${userId}`}>Profil</NavLink>
      </nav>
      <button className="signout" onClick={signOut}>
        Déconnexion
      </button>
    </header>
  );
}
