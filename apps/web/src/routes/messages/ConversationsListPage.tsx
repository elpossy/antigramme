import { Link } from 'react-router';
import { Loader } from '../../components/Loader';
import { conversationTitle, useConversations } from './useConversations';

export function ConversationsListPage() {
  const { data, isLoading, isError } = useConversations();

  return (
    <main className="page">
      <h1 className="page-title">Messages</h1>
      {isLoading && <Loader />}
      {isError && <p role="alert">Impossible de charger les conversations.</p>}
      {data?.length === 0 && <p className="muted">Aucune conversation pour l'instant</p>}
      {data?.map((conversation) => (
        <Link
          key={conversation.id}
          to={`/messages/${conversation.id}`}
          className={conversation.unreadCount ? 'row unread' : 'row'}
        >
          <span>{conversationTitle(conversation)}</span>
          {conversation.unreadCount > 0 && (
            <span className="badge" aria-label={`${conversation.unreadCount} non lus`}>
              {conversation.unreadCount}
            </span>
          )}
        </Link>
      ))}
    </main>
  );
}
