import { Injectable, NotFoundException } from '@nestjs/common';
import { db, likes, posts } from '@mon-app/db';
import { and, eq } from 'drizzle-orm';

@Injectable()
export class LikesService {
  private async assertPostExists(postId: string) {
    const [post] = await db.select({ id: posts.id }).from(posts).where(eq(posts.id, postId));
    if (!post) throw new NotFoundException('Post introuvable');
  }

  async like(postId: string, userId: string) {
    await this.assertPostExists(postId);
    // onConflictDoNothing : idempotent — la clé composite (post_id, user_id)
    // empêche déjà le doublon au niveau DB (packages/db/src/schema/likes.ts).
    await db.insert(likes).values({ postId, userId }).onConflictDoNothing();
    return this.summary(postId, userId);
  }

  async unlike(postId: string, userId: string) {
    await db.delete(likes).where(and(eq(likes.postId, postId), eq(likes.userId, userId)));
    return this.summary(postId, userId);
  }

  async summary(postId: string, userId?: string) {
    const total = await db.$count(likes, eq(likes.postId, postId));

    let likedByMe = false;
    if (userId) {
      const [row] = await db
        .select({ postId: likes.postId })
        .from(likes)
        .where(and(eq(likes.postId, postId), eq(likes.userId, userId)));
      likedByMe = !!row;
    }

    return { count: total, likedByMe };
  }
}
