import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL manquant — pointe vers ta DB locale ou Supabase dans .env');
}

// Client Postgres brut, zéro dépendance au SDK Supabase. Marche à l'identique :
// - en local, contre un Postgres Docker (docker-compose à venir)
// - sur Supabase, en pointant DATABASE_URL vers leur pooler Supavisor (port 6543) —
//   recommandé même si apps/api est un process persistant (pas serverless),
//   pour rester compatible si tu scales sur plusieurs instances plus tard.
const queryClient = postgres(process.env.DATABASE_URL, {
  max: Number(process.env.DB_POOL_MAX ?? 10),
});

export const db = drizzle(queryClient);
