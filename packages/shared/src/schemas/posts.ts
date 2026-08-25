import { z } from 'zod';

export const createPostSchema = z.object({
  content: z.string().min(1).max(5000),
  imageUrl: z.string().url().optional(),
});

export const updatePostSchema = createPostSchema.partial();

// Pagination par curseur (createdAt du dernier post reçu), pas par offset —
// reste rapide même avec beaucoup d'écritures, contrairement à OFFSET qui se
// dégrade à mesure que le feed grandit.
export const listPostsQuerySchema = z.object({
  cursor: z.string().datetime().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type CreatePostInput = z.infer<typeof createPostSchema>;
export type UpdatePostInput = z.infer<typeof updatePostSchema>;
export type ListPostsQuery = z.infer<typeof listPostsQuerySchema>;
