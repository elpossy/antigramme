import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { db, friendships, user } from '@mon-app/db';
import { publicUserColumns } from '../users/public-user';
import { and, desc, eq, inArray, lt, or, type SQL } from 'drizzle-orm';
import type { PaginationQuery } from '@mon-app/shared';

@Injectable()
export class FriendshipsService {
  private async findPair(userA: string, userB: string) {
    const [row] = await db
      .select()
      .from(friendships)
      .where(
        or(
          and(eq(friendships.requesterId, userA), eq(friendships.addresseeId, userB)),
          and(eq(friendships.requesterId, userB), eq(friendships.addresseeId, userA)),
        ),
      );
    return row;
  }

  async getStatus(meId: string, otherId: string): Promise<'none' | 'pending-sent' | 'pending-received' | 'accepted'> {
    if (meId === otherId) return 'none';
    const pair = await this.findPair(meId, otherId);
    if (!pair) return 'none';
    if (pair.status === 'accepted') return 'accepted';
    return pair.requesterId === meId ? 'pending-sent' : 'pending-received';
  }

  async sendRequest(meId: string, targetId: string) {
    if (meId === targetId) {
      throw new BadRequestException("Tu ne peux pas t'ajouter toi-même");
    }

    const existing = await this.findPair(meId, targetId);

    if (!existing) {
      await db.insert(friendships).values({ requesterId: meId, addresseeId: targetId });
      return { status: 'pending' as const };
    }
    if (existing.status === 'accepted') {
      return { status: 'accepted' as const };
    }
    // Demande déjà en attente : si c'est targetId qui m'avait demandé en
    // premier, ma demande vaut acceptation immédiate (demande mutuelle).
    if (existing.requesterId === targetId) {
      return this.acceptFrom(meId, targetId);
    }
    return { status: 'pending' as const };
  }

  async acceptFrom(meId: string, requesterId: string) {
    const [updated] = await db
      .update(friendships)
      .set({ status: 'accepted' })
      .where(
        and(
          eq(friendships.requesterId, requesterId),
          eq(friendships.addresseeId, meId),
          eq(friendships.status, 'pending'),
        ),
      )
      .returning();

    if (!updated) {
      throw new NotFoundException('Aucune demande en attente de cette personne');
    }
    return { status: 'accepted' as const };
  }

  async remove(meId: string, otherId: string) {
    // Sert à la fois pour annuler ma propre demande envoyée, refuser une
    // demande reçue, et se désamis (peu importe le status actuel).
    await db
      .delete(friendships)
      .where(
        or(
          and(eq(friendships.requesterId, meId), eq(friendships.addresseeId, otherId)),
          and(eq(friendships.requesterId, otherId), eq(friendships.addresseeId, meId)),
        ),
      );
    return { status: 'none' as const };
  }

  async listFriends(userId: string, { cursor, limit }: PaginationQuery) {
    const baseWhere = and(
      eq(friendships.status, 'accepted'),
      or(eq(friendships.requesterId, userId), eq(friendships.addresseeId, userId)),
    ) as SQL;

    const rows = await db
      .select()
      .from(friendships)
      .where(cursor ? and(baseWhere, lt(friendships.createdAt, new Date(cursor))) : baseWhere)
      .orderBy(desc(friendships.createdAt))
      .limit(limit + 1);

    const hasMore = rows.length > limit;
    const page = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore ? page[page.length - 1]!.createdAt.toISOString() : null;

    const items = page.map((row) => ({
      friendId: row.requesterId === userId ? row.addresseeId : row.requesterId,
      since: row.createdAt,
    }));

    return { items, nextCursor };
  }

  listPendingReceived(userId: string) {
    return db
      .select({ from: friendships.requesterId, since: friendships.createdAt, user: publicUserColumns })
      .from(friendships)
      .innerJoin(user, eq(user.id, friendships.requesterId))
      .where(and(eq(friendships.addresseeId, userId), eq(friendships.status, 'pending')))
      .orderBy(desc(friendships.createdAt));
  }

  async suggestions(userId: string, limit = 10) {
    // 1. Mes amis actuels
    const myFriendships = await db
      .select()
      .from(friendships)
      .where(
        and(
          eq(friendships.status, 'accepted'),
          or(eq(friendships.requesterId, userId), eq(friendships.addresseeId, userId)),
        ),
      );
    const myFriendIds = new Set(
      myFriendships.map((r) => (r.requesterId === userId ? r.addresseeId : r.requesterId)),
    );
    if (myFriendIds.size === 0) return { items: [] };

    // 2. Toutes les amitiés impliquant au moins un de mes amis
    const idList = [...myFriendIds];
    const foafRows = await db
      .select()
      .from(friendships)
      .where(
        and(
          eq(friendships.status, 'accepted'),
          or(inArray(friendships.requesterId, idList), inArray(friendships.addresseeId, idList)),
        ),
      );

    // 3. Compte les amis-en-commun par candidat, en excluant moi-même et mes amis déjà existants
    const excluded = new Set([userId, ...myFriendIds]);
    const mutualCount = new Map<string, number>();

    for (const { requesterId: a, addresseeId: b } of foafRows) {
      if (myFriendIds.has(a) && !excluded.has(b)) {
        mutualCount.set(b, (mutualCount.get(b) ?? 0) + 1);
      }
      if (myFriendIds.has(b) && !excluded.has(a)) {
        mutualCount.set(a, (mutualCount.get(a) ?? 0) + 1);
      }
    }

    const top = [...mutualCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit);
    if (top.length === 0) return { items: [] };

    // Tous les profils en une seule requête.
    const profiles = await db
      .select(publicUserColumns)
      .from(user)
      .where(inArray(user.id, top.map(([id]) => id)));
    const byId = new Map(profiles.map((p) => [p.id, p]));

    const items = top.map(([suggestedId, mutualFriends]) => ({
      userId: suggestedId,
      mutualFriends,
      user: byId.get(suggestedId)!,
    }));
    return { items };
  }
}
