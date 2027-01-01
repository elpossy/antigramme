import { and, desc, eq, getTableColumns, lt } from 'drizzle-orm';
import type { Db } from '../db';
import { comments, posts, user } from '../schema';
import { Forbidden, NotFound } from '../errors';
import { publicUserColumns } from './public-user';
import type { CreateCommentInput, ListCommentsQuery } from '@mon-app/shared';

export class CommentsService {
  constructor(private db: Db) {}

  async create(postId: string, authorId: string, input: CreateCommentInput) {
    const [post] = await this.db.select({ id: posts.id }).from(posts).where(eq(posts.id, postId));
    if (!post) throw NotFound('Post introuvable');
    const [comment] = await this.db
      .insert(comments)
      .values({ postId, authorId, ...input })
      .returning();
    return comment;
  }

  async list(postId: string, { cursor, limit }: ListCommentsQuery) {
    const rows = await this.db
      .select({ ...getTableColumns(comments), author: publicUserColumns })
      .from(comments)
      .innerJoin(user, eq(user.id, comments.authorId))
      .where(
        cursor
          ? and(eq(comments.postId, postId), lt(comments.createdAt, new Date(cursor)))
          : eq(comments.postId, postId),
      )
      .orderBy(desc(comments.createdAt))
      .limit(limit + 1);
    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, limit) : rows;
    const nextCursor = hasMore ? items[items.length - 1]!.createdAt.toISOString() : null;
    return { items, nextCursor };
  }

  async remove(id: string, userId: string) {
    const [comment] = await this.db.select().from(comments).where(eq(comments.id, id));
    if (!comment) throw NotFound('Commentaire introuvable');
    if (comment.authorId !== userId) {
      throw Forbidden('Tu ne peux supprimer que tes propres commentaires');
    }
    await this.db.delete(comments).where(eq(comments.id, id));
    return { deleted: true };
  }
}
