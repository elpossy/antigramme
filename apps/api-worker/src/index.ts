/// <reference types="@cloudflare/workers-types" />
import type { Env } from './env';
import { corsOrigins } from './env';
import { getDb } from './db';
import { createAuth } from './auth';
import { findRoute, notFoundRoute } from './router';
import { HttpError, NotFound } from './errors';
import { peekDebugOTP } from './otp';
import { ConversationRoom } from './conversation-room';

export { ConversationRoom };

function corsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('Origin') ?? '';
  const allowed = corsOrigins(env);
  const allowOrigin = allowed.includes(origin) ? origin : (allowed[0] ?? '*');
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    Vary: 'Origin',
  };
}

function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/$/, '') || '/';
    const cors = corsHeaders(request, env);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    try {
      // --- Santé -------------------------------------------------------------
      if (path === '/' || path === '/health') {
        return json(
          {
            ok: true,
            service: 'antigramme-api (Cloudflare Worker)',
            db: env.HYPERDRIVE ? 'Neon via Hyperdrive' : 'DATABASE_URL',
            authMode: env.AUTH_MODE ?? 'production',
          },
          200,
          cors,
        );
      }

      // --- Better Auth (/api/auth/*) ----------------------------------------
      if (path.startsWith('/api/auth')) {
        const auth = createAuth(env, request);
        const res = await auth.handler(request);
        const headers = new Headers(res.headers);
        for (const [k, v] of Object.entries(cors)) headers.set(k, v);
        return new Response(res.body, { status: res.status, headers });
      }

      // --- Debug OTP (dev uniquement, même garde que NestJS) ----------------
      if (path === '/auth/debug/otp' && request.method === 'GET') {
        if (env.AUTH_MODE !== 'debug') throw NotFound('');
        const phone = url.searchParams.get('phone') ?? '';
        const code = peekDebugOTP(phone);
        if (!code) throw NotFound('Aucun OTP en attente pour ce numéro');
        return json({ phone, code }, 200, cors);
      }

      // --- Temps réel : upgrade WebSocket vers le Durable Object ------------
      // URL : /ws?conversationId=<uuid> (cookie de session requis)
      if (path === '/ws') {
        const conversationId = url.searchParams.get('conversationId') ?? '';
        if (!conversationId) return json({ message: 'conversationId manquant' }, 400, cors);
        const auth = createAuth(env, request);
        const session = await auth.api.getSession({ headers: request.headers });
        if (!session?.user) return json({ message: 'Non authentifié' }, 401, cors);
        const stub = env.CONVERSATIONS.getByName(conversationId);
        const upgradeUrl = new URL(request.url);
        upgradeUrl.searchParams.set('userId', session.user.id);
        return stub.fetch(new Request(upgradeUrl.toString(), request));
      }

      // --- REST métier --------------------------------------------------------
      const found = findRoute(request.method, path);
      if (!found) throw notFoundRoute();

      const auth = createAuth(env, request);
      let userId: string | null = null;
      if (found.route.auth) {
        const session = await auth.api.getSession({ headers: request.headers });
        if (!session?.user) return json({ message: 'Non authentifié' }, 401, cors);
        userId = session.user.id;
      } else {
        // Lecture publique : on résout quand même la session si présente
        // (ex. GET /posts/:postId/likes est authentifié, mais les listes
        // publiques restent anonymes comme dans NestJS).
        try {
          const session = await auth.api.getSession({ headers: request.headers });
          userId = session?.user?.id ?? null;
        } catch {
          userId = null;
        }
      }

      let body: unknown = undefined;
      if (['POST', 'PATCH', 'PUT'].includes(request.method)) {
        const text = await request.text();
        body = text ? JSON.parse(text) : {};
      }

      const result = await found.route.handler({
        env,
        db: getDb(env),
        params: found.params,
        query: url.searchParams,
        body,
        userId,
        conversationRoom: async () => {},
      });
      return json(result ?? {}, 200, cors);
    } catch (err) {
      if (err instanceof HttpError) {
        const message = err.message || (err.status === 404 ? 'Route introuvable' : 'Erreur');
        return json({ message }, err.status, cors);
      }
      console.error(err);
      return json({ message: 'Erreur interne du serveur' }, 500, cors);
    }
  },
};
