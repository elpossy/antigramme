-- À exécuter une fois, après `pnpm --filter @mon-app/auth auth:migrate`
-- (qui crée la colonne username via additionalFields, mais sans contrainte
-- d'unicité — Better Auth ne le fait pas nativement pour les additionalFields,
-- voir l'issue ouverte better-auth/better-auth#1248).
--
-- Exécution : psql "$DATABASE_URL" -f packages/auth/migrations/001_username_unique.sql

ALTER TABLE "user" ADD CONSTRAINT user_username_unique UNIQUE (username);
