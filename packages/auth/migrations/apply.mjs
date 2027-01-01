// Applique la contrainte d'unicité sur username (relançable sans erreur).
import pg from 'pg';

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
const { rowCount } = await client.query("select 1 from pg_constraint where conname = 'user_username_unique'");
if (!rowCount) await client.query('alter table "user" add constraint user_username_unique unique (username)');
await client.end();
console.log('username unique : OK');
