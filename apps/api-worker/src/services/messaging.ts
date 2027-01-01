import { and, desc, eq, inArray, lt } from 'drizzle-orm';
import type { Db } from '../db';
import { conversations, conversationParticipants, messages } from '../schema';
import { Forbidden } from '../errors';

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
    const [conversation] = await this.db
      .insert(conversations)
      .values({ isGroup: allParticipants.length > 2 })
      .returning();
    await this.db
      .insert(conversationParticipants)
      .values(allParticipants.map((userId) => ({ conversationId: conversation!.id, userId })));
    return conversation;
  }

  async listMyConversations(userId: string) {
    const rows = await this.db
      .select({ conversationId: conversationParticipants.conversationId })
      .from(conversationParticipants)
      .where(eq(conversationParticipants.userId, userId));
    const ids = rows.map((r) => r.conversationId);
    if (ids.length === 0) return [];
    return this.db
      .select()
      .from(conversations)
      .where(inArray(conversations.id, ids))
      .orderBy(desc(conversations.createdAt));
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
