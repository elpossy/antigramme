import { desc, eq, getTableColumns, lt } from 'drizzle-orm';
import type { Db } from '../db';
import { posts, user } from '../schema';
import { Forbidden, NotFound } from '../errors';
import { publicUserColumns } from './public-user';
import type { CreatePostInput, UpdatePostInput, ListPostsQuery } from '@mon-app/shared';

export class PostsService {
  constructor(private db: Db) {}

  async create(authorId: string, input: CreatePostInput) {
    const [post] = await this.db.insert(posts).values({ authorId, ...input }).returning();
    return post;
  }

  async list({ cursor, limit }: ListPostsQuery) {
    const rows = await this.db
      .select({ ...getTableColumns(posts), author: publicUserColumns })
      .from(posts)
      .innerJoin(user, eq(user.id, posts.authorId))
      .where(cursor ? lt(posts.createdAt, new Date(cursor)) : undefined)
      .orderBy(desc(posts.createdAt))
      .limit(limit + 1);
    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore ? items[items.length - 1]!.createdAt.toISOString() : null;
    return { items, nextCursor };
  }

  async findOne(id: string) {
    const [post] = await this.db.select().from(posts).where(eq(posts.id, id));
    if (!post) throw NotFound('Post introuvable');
    return post;
  }

  async update(id: string, userId: string, input: UpdatePostInput) {
    const post = await this.findOne(id);
    if (post.authorId !== userId) throw Forbidden('Tu ne peux modifier que tes propres posts');
    const [updated] = await this.db
      .update(posts)
      .set({ ...input, updatedAt: new Date() })
      .where(eq(posts.id, id))
      .returning();
    return updated;
  }

  async remove(id: string, userId: string) {
    const post = await this.findOne(id);
    if (post.authorId !== userId) throw Forbidden('Tu ne peux supprimer que tes propres posts');
    await this.db.delete(posts).where(eq(posts.id, id));
    return { deleted: true };
  }
}
