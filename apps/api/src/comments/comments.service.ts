import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { db, comments, posts } from '@mon-app/db';
import { and, desc, eq, lt } from 'drizzle-orm';
import type { CreateCommentInput, ListCommentsQuery } from '@mon-app/shared';

@Injectable()
export class CommentsService {
  async create(postId: string, authorId: string, input: CreateCommentInput) {
    const [post] = await db.select({ id: posts.id }).from(posts).where(eq(posts.id, postId));
    if (!post) throw new NotFoundException('Post introuvable');

    const [comment] = await db
      .insert(comments)
      .values({ postId, authorId, ...input })
      .returning();
    return comment;
  }

  async list(postId: string, { cursor, limit }: ListCommentsQuery) {
    const rows = await db
      .select()
      .from(comments)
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
    const [comment] = await db.select().from(comments).where(eq(comments.id, id));
    if (!comment) throw new NotFoundException('Commentaire introuvable');
    if (comment.authorId !== userId) {
      throw new ForbiddenException('Tu ne peux supprimer que tes propres commentaires');
    }
    await db.delete(comments).where(eq(comments.id, id));
    return { deleted: true };
  }
}
