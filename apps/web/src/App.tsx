import type { ReactNode } from 'react';
import { Routes, Route, Navigate } from 'react-router';
import { useSession } from './lib/auth-client';
import { AuthPage } from './routes/auth/AuthPage';
import { FeedPage } from './routes/feed/FeedPage';
import { ProfilePage } from './routes/profile/ProfilePage';
import { FriendRequestsPage } from './routes/profile/FriendRequestsPage';
import { ConversationsListPage } from './routes/messages/ConversationsListPage';
import { ConversationPage } from './routes/messages/ConversationPage';
import { NavBar } from './components/NavBar';

function RequireAuth({ children }: { children: ReactNode }) {
  const { data: session, isPending } = useSession();

  if (isPending) return null; // écran de chargement dédié à ajouter plus tard
  if (!session) return <Navigate to="/login" replace />;

  return (
    <>
      <NavBar />
      {children}
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage />} />
      <Route
        path="/"
        element={
          <RequireAuth>
            <FeedPage />
          </RequireAuth>
        }
      />
      <Route
        path="/profile/:userId"
        element={
          <RequireAuth>
            <ProfilePage />
          </RequireAuth>
        }
      />
      <Route
        path="/friend-requests"
        element={
          <RequireAuth>
            <FriendRequestsPage />
          </RequireAuth>
        }
      />
      <Route
        path="/messages"
        element={
          <RequireAuth>
            <ConversationsListPage />
          </RequireAuth>
        }
      />
      <Route
        path="/messages/:conversationId"
        element={
          <RequireAuth>
            <ConversationPage />
          </RequireAuth>
        }
      />
    </Routes>
  );
}
