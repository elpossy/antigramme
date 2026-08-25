import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { db, posts } from '@mon-app/db';
import { desc, eq, lt } from 'drizzle-orm';
import type { CreatePostInput, UpdatePostInput, ListPostsQuery } from '@mon-app/shared';

@Injectable()
export class PostsService {
  async create(authorId: string, input: CreatePostInput) {
    const [post] = await db.insert(posts).values({ authorId, ...input }).returning();
    return post;
  }

  async list({ cursor, limit }: ListPostsQuery) {
    const rows = await db
      .select()
      .from(posts)
      .where(cursor ? lt(posts.createdAt, new Date(cursor)) : undefined)
      .orderBy(desc(posts.createdAt))
      .limit(limit + 1); // +1 pour savoir s'il reste une page derrière

    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore ? items[items.length - 1]!.createdAt.toISOString() : null;

    return { items, nextCursor };
  }

  async findOne(id: string) {
    const [post] = await db.select().from(posts).where(eq(posts.id, id));
    if (!post) throw new NotFoundException('Post introuvable');
    return post;
  }

  async update(id: string, userId: string, input: UpdatePostInput) {
    const post = await this.findOne(id);
    if (post.authorId !== userId) {
      throw new ForbiddenException('Tu ne peux modifier que tes propres posts');
    }
    const [updated] = await db
      .update(posts)
      .set({ ...input, updatedAt: new Date() })
      .where(eq(posts.id, id))
      .returning();
    return updated;
  }

  async remove(id: string, userId: string) {
    const post = await this.findOne(id);
    if (post.authorId !== userId) {
      throw new ForbiddenException('Tu ne peux supprimer que tes propres posts');
    }
    await db.delete(posts).where(eq(posts.id, id));
    return { deleted: true };
  }
}
