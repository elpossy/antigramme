/// <reference types="@cloudflare/workers-types" />

/**
 * Bindings + variables du Worker `antigramme-api`.
 * - Secrets (wrangler secret put) : BETTER_AUTH_SECRET, DATABASE_URL (secours local/dev)
 * - Vars publiques (wrangler.toml) : CORS_ORIGINS, AUTH_MODE, TERMII_*
 * - Bindings : HYPERDRIVE (Neon), CONVERSATIONS (Durable Object temps réel)
 */
export interface Env {
  HYPERDRIVE: Hyperdrive;
  CONVERSATIONS: DurableObjectNamespace;
  BETTER_AUTH_SECRET?: string;
  DATABASE_URL?: string;
  CORS_ORIGINS?: string;
  BETTER_AUTH_URL?: string;
  AUTH_MODE?: string;
  TERMII_API_KEY?: string;
  TERMII_BASE_URL?: string;
  TERMII_SENDER_ID?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  APPLE_CLIENT_ID?: string;
  APPLE_CLIENT_SECRET?: string;
  APPLE_APP_BUNDLE_ID?: string;
}

export function corsOrigins(env: Env): string[] {
  return (env.CORS_ORIGINS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
}

/** URL publique du Worker, dérivée de la requête (BETTER_AUTH_URL en priorité). */
export function publicBaseUrl(request: Request, env: Env): string {
  if (env.BETTER_AUTH_URL) return env.BETTER_AUTH_URL.replace(/\/$/, '');
  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}
