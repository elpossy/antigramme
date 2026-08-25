import { pgTable, text, boolean } from 'drizzle-orm/pg-core';

// Stub de la table "user" générée par Better Auth (packages/auth, via
// `auth:migrate`). id + additionalFields qu'on doit pouvoir lire/écrire
// nous-mêmes (profil). La vraie définition (contraintes, index) vit dans
// Better Auth — exclue de la migration Drizzle via tablesFilter.
//
// id en `text` : c'est le type par défaut généré par Better Auth (pas uuid,
// sauf configuration explicite qu'on n'a pas activée dans packages/auth).
export const user = pgTable('user', {
  id: text('id').primaryKey(),
  firstName: text('firstName'),
  lastName: text('lastName'),
  username: text('username'),
  phoneNumber: text('phoneNumber'),
  phoneNumberVerified: boolean('phoneNumberVerified'),
});
