import { BadRequestException, Injectable } from '@nestjs/common';
import { db, follows } from '@mon-app/db';
import { and, desc, eq, lt, type SQL } from 'drizzle-orm';
import type { PaginationQuery } from '@mon-app/shared';

@Injectable()
export class FollowsService {
  async follow(followerId: string, followeeId: string) {
    if (followerId === followeeId) {
      throw new BadRequestException('Tu ne peux pas te suivre toi-même');
    }
    await db.insert(follows).values({ followerId, followeeId }).onConflictDoNothing();
    return { following: true };
  }

  async unfollow(followerId: string, followeeId: string) {
    await db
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
    const [row] = await db
      .select({ followerId: follows.followerId })
      .from(follows)
      .where(and(eq(follows.followerId, followerId), eq(follows.followeeId, followeeId)));
    return !!row;
  }

  private async paginate(baseWhere: SQL, { cursor, limit }: PaginationQuery) {
    const rows = await db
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
