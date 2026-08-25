import { pgTable, text, timestamp, primaryKey, pgEnum } from 'drizzle-orm/pg-core';
import { user } from './auth-refs';

export const friendshipStatus = pgEnum('friendship_status', ['pending', 'accepted']);

// Symétrique : requesterId envoie la demande à addresseeId. status='pending'
// tant que ce n'est pas accepté, 'accepted' une fois que ça l'est — à ce
// moment-là les deux se considèrent "amis", peu importe qui a demandé.
// Les suggestions d'amis (amis en commun, etc.) seront une requête, pas une table.
export const friendships = pgTable(
  'friendships',
  {
    requesterId: text('requester_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    addresseeId: text('addressee_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    status: friendshipStatus('status').notNull().default('pending'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.requesterId, table.addresseeId] })],
);
