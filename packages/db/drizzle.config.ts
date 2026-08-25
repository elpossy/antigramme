import { defineConfig } from 'drizzle-kit';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL manquant (voir .env.example à la racine)');
}

export default defineConfig({
  schema: './src/schema/*.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
  // user/session/account/verification sont créées et migrées par Better Auth
  // (packages/auth, `auth:migrate`) — Drizzle Kit ne doit jamais y toucher,
  // même si auth-refs.ts les référence pour le typage des foreign keys.
  tablesFilter: ['!user', '!session', '!account', '!verification', '*'],
});
