import { z } from 'zod';

export const createConversationSchema = z.object({
  // Ids Better Auth (text, pas forcément des uuid) — pas de .uuid() ici.
  participantIds: z.array(z.string()).min(1),
});

export const sendMessageSchema = z.object({
  conversationId: z.string().uuid(),
  content: z.string().min(1).max(4000),
});

export type CreateConversationInput = z.infer<typeof createConversationSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
