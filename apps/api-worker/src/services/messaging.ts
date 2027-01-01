import { and, desc, eq, inArray, lt, ne, sql } from 'drizzle-orm';
import type { Db } from '../db';
import { conversations, conversationParticipants, messages, user } from '../schema';
import { Forbidden } from '../errors';
import { publicUserColumns } from './public-user';

export class MessagingService {
  constructor(private db: Db) {}

  async isParticipant(conversationId: string, userId: string) {
    const [row] = await this.db
      .select()
      .from(conversationParticipants)
      .where(
        and(
          eq(conversationParticipants.conversationId, conversationId),
          eq(conversationParticipants.userId, userId),
        ),
      );
    return !!row;
  }

  private async assertParticipant(conversationId: string, userId: string) {
    if (!(await this.isParticipant(conversationId, userId))) {
      throw Forbidden('Tu ne fais pas partie de cette conversation');
    }
  }

  async createConversation(creatorId: string, participantIds: string[]) {
    const allParticipants = [...new Set([creatorId, ...participantIds])];
    if (allParticipants.length < 2) {
      throw Forbidden('Une conversation nécessite au moins 2 participants');
    }

    // Pour un 1:1, réutilise la conversation existante plutôt que d'en
    // recréer une nouvelle vide à chaque clic sur "Message".
    if (allParticipants.length === 2) {
      const existing = await this.findDirectConversation(allParticipants[0]!, allParticipants[1]!);
      if (existing) return existing;
    }

    const [conversation] = await this.db
      .insert(conversations)
      .values({ isGroup: allParticipants.length > 2 })
      .returning();
    await this.db
      .insert(conversationParticipants)
      .values(allParticipants.map((userId) => ({ conversationId: conversation!.id, userId })));
    return conversation;
  }

  private async findDirectConversation(userA: string, userB: string) {
    // Conversations non-groupe où userA et userB sont tous les deux participants.
    // isGroup=false garantit (par construction, voir ci-dessus) exactement 2
    // participants, donc pas besoin de vérifier qu'il n'y en a pas un 3e.
    const rows = await this.db
      .select({ conversationId: conversationParticipants.conversationId })
      .from(conversationParticipants)
      .innerJoin(conversations, eq(conversations.id, conversationParticipants.conversationId))
      .where(and(eq(conversations.isGroup, false), inArray(conversationParticipants.userId, [userA, userB])));

    const counts = new Map<string, number>();
    for (const row of rows) {
      counts.set(row.conversationId, (counts.get(row.conversationId) ?? 0) + 1);
    }
    const matchId = [...counts.entries()].find(([, count]) => count === 2)?.[0];
    if (!matchId) return undefined;

    const [conversation] = await this.db.select().from(conversations).where(eq(conversations.id, matchId));
    return conversation;
  }

  // Conversations avec les correspondants et le nombre de non-lus (2 requêtes au total).
  async listMyConversations(userId: string) {
    const lastActivity = sql`coalesce(max(${messages.createdAt}), ${conversations.createdAt})`;
    const rows = await this.db
      .select({
        id: conversations.id,
        isGroup: conversations.isGroup,
        createdAt: conversations.createdAt,
        unreadCount: sql<number>`count(${messages.id}) filter (where ${messages.senderId} <> ${userId} and ${messages.createdAt} > ${conversationParticipants.lastReadAt})`.mapWith(Number),
      })
      .from(conversationParticipants)
      .innerJoin(conversations, eq(conversations.id, conversationParticipants.conversationId))
      .leftJoin(messages, eq(messages.conversationId, conversations.id))
      .where(eq(conversationParticipants.userId, userId))
      .groupBy(conversations.id, conversationParticipants.lastReadAt)
      .orderBy(desc(lastActivity));

    if (rows.length === 0) return [];

    const others = await this.db
      .select({ conversationId: conversationParticipants.conversationId, ...publicUserColumns })
      .from(conversationParticipants)
      .innerJoin(user, eq(user.id, conversationParticipants.userId))
      .where(
        and(
          inArray(conversationParticipants.conversationId, rows.map((r) => r.id)),
          ne(conversationParticipants.userId, userId),
        ),
      );

    return rows.map((row) => ({
      ...row,
      participants: others
        .filter((o) => o.conversationId === row.id)
        .map(({ conversationId: _, ...participant }) => participant),
    }));
  }

  async markRead(conversationId: string, userId: string) {
    await this.assertParticipant(conversationId, userId);
    await this.db
      .update(conversationParticipants)
      .set({ lastReadAt: sql`now()` })
      .where(
        and(
          eq(conversationParticipants.conversationId, conversationId),
          eq(conversationParticipants.userId, userId),
        ),
      );
    return { read: true };
  }

  async participantIds(conversationId: string) {
    const rows = await this.db
      .select({ userId: conversationParticipants.userId })
      .from(conversationParticipants)
      .where(eq(conversationParticipants.conversationId, conversationId));
    return rows.map((r) => r.userId);
  }

  async listMessages(conversationId: string, userId: string, cursor?: string, limit = 30) {
    await this.assertParticipant(conversationId, userId);
    const baseWhere = eq(messages.conversationId, conversationId);
    const rows = await this.db
      .select()
      .from(messages)
      .where(cursor ? and(baseWhere, lt(messages.createdAt, new Date(cursor))) : baseWhere)
      .orderBy(desc(messages.createdAt))
      .limit(limit + 1);
    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore ? items[items.length - 1]!.createdAt.toISOString() : null;
    return { items, nextCursor };
  }

  async sendMessage(conversationId: string, senderId: string, content: string) {
    await this.assertParticipant(conversationId, senderId);
    const [message] = await this.db
      .insert(messages)
      .values({ conversationId, senderId, content })
      .returning();
    return message;
  }
}
