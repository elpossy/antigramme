import { z } from 'zod';

// Pagination par curseur, réutilisable par toute liste future (follows,
// friends, messages...). posts.ts et comments.ts ont leur propre schéma
// dupliqué pour l'instant (écrits avant celui-ci) — à consolider plus tard
// si ça vaut le coup.
export const paginationQuerySchema = z.object({
  cursor: z.string().datetime().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
