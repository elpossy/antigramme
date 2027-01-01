import { and, desc, eq, lt, type SQL } from 'drizzle-orm';
import type { Db } from '../db';
import { follows } from '../schema';
import { BadRequest } from '../errors';
import type { PaginationQuery } from '@mon-app/shared';

export class FollowsService {
  constructor(private db: Db) {}

  async follow(followerId: string, followeeId: string) {
    if (followerId === followeeId) throw BadRequest('Tu ne peux pas te suivre toi-même');
    await this.db.insert(follows).values({ followerId, followeeId }).onConflictDoNothing();
    return { following: true };
  }

  async unfollow(followerId: string, followeeId: string) {
    await this.db
      .delete(follows)
      .where(and(eq(follows.followerId, followerId), eq(follows.followeeId, followeeId)));
    return { following: false };
  }

  listFollowers(userId: string, page: PaginationQuery) {
    return this.paginate(eq(follows.followeeId, userId), page);
  }

  listFollowing(userId: string, page: PaginationQuery) {
    return this.paginate(eq(follows.followerId, userId), page);
  }

  async isFollowing(followerId: string, followeeId: string) {
    const [row] = await this.db
      .select({ followerId: follows.followerId })
      .from(follows)
      .where(and(eq(follows.followerId, followerId), eq(follows.followeeId, followeeId)));
    return !!row;
  }

  private async paginate(baseWhere: SQL, { cursor, limit }: PaginationQuery) {
    const rows = await this.db
      .select()
      .from(follows)
      .where(cursor ? and(baseWhere, lt(follows.createdAt, new Date(cursor))) : baseWhere)
      .orderBy(desc(follows.createdAt))
      .limit(limit + 1);
    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore ? items[items.length - 1]!.createdAt.toISOString() : null;
    return { items, nextCursor };
  }
}
