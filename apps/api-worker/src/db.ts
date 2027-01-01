import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import type { Env } from './env';

export type Db = PostgresJsDatabase;

/**
 * Connexion Postgres pour Workers :
 * - en production : connectionString Hyperdrive (pooling mondial vers Neon)
 * - en dev local (wrangler dev sans Hyperdrive) : DATABASE_URL (.env)
 * Un client léger par requête : Hyperdrive garde le pool côté Cloudflare.
 */
export function getDb(env: Env): Db {
  const url = env.HYPERDRIVE?.connectionString ?? env.DATABASE_URL;
  if (!url) {
    throw new Error(
      'Aucune connexion Postgres : binding HYPERDRIVE absent et DATABASE_URL non renseignée.',
    );
  }
  const client = postgres(url, { max: 1, prepare: false });
  return drizzle(client);
}

export function databaseUrl(env: Env): string {
  const url = env.HYPERDRIVE?.connectionString ?? env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL manquant');
  return url;
}
