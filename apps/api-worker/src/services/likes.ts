import { and, eq } from 'drizzle-orm';
import type { Db } from '../db';
import { likes, posts } from '../schema';
import { NotFound } from '../errors';

export class LikesService {
  constructor(private db: Db) {}

  private async assertPostExists(postId: string) {
    const [post] = await this.db.select({ id: posts.id }).from(posts).where(eq(posts.id, postId));
    if (!post) throw NotFound('Post introuvable');
  }

  async like(postId: string, userId: string) {
    await this.assertPostExists(postId);
    await this.db.insert(likes).values({ postId, userId }).onConflictDoNothing();
    return this.summary(postId, userId);
  }

  async unlike(postId: string, userId: string) {
    await this.db.delete(likes).where(and(eq(likes.postId, postId), eq(likes.userId, userId)));
    return this.summary(postId, userId);
  }

  async summary(postId: string, userId?: string) {
    const total = await this.db.$count(likes, eq(likes.postId, postId));
    let likedByMe = false;
    if (userId) {
      const [row] = await this.db
        .select({ postId: likes.postId })
        .from(likes)
        .where(and(eq(likes.postId, postId), eq(likes.userId, userId)));
      likedByMe = !!row;
    }
    return { count: total, likedByMe };
  }
}
