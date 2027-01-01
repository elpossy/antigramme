import { Routes, Route, Navigate, Outlet } from 'react-router';
import { useSession } from './lib/auth-client';
import { AuthPage } from './routes/auth/AuthPage';
import { FeedPage } from './routes/feed/FeedPage';
import { ProfilePage } from './routes/profile/ProfilePage';
import { FriendRequestsPage } from './routes/profile/FriendRequestsPage';
import { ConversationsListPage } from './routes/messages/ConversationsListPage';
import { ConversationPage } from './routes/messages/ConversationPage';
import { useRealtime } from './routes/messages/useRealtime';
import { NavBar } from './components/NavBar';
import { Loader } from './components/Loader';

function AuthenticatedLayout({ userId }: { userId: string }) {
  useRealtime(userId);
  return (
    <>
      <NavBar userId={userId} />
      <Outlet />
    </>
  );
}

function RequireAuth() {
  const { data: session, isPending } = useSession();

  if (isPending) return <Loader label="Ouverture d'Antigramme…" />;
  if (!session) return <Navigate to="/login" replace />;
  return <AuthenticatedLayout userId={session.user.id} />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage />} />
      <Route element={<RequireAuth />}>
        <Route path="/" element={<FeedPage />} />
        <Route path="/profile/:userId" element={<ProfilePage />} />
        <Route path="/friend-requests" element={<FriendRequestsPage />} />
        <Route path="/messages" element={<ConversationsListPage />} />
        <Route path="/messages/:conversationId" element={<ConversationPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
